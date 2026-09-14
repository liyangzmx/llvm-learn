# 第 22 章　Vector → NVGPU → NVVM：从整块矩阵到每线程片段

第 21 章让一个线程算一个输出元素；Tensor Core 路径则让一个 warp 的线程合作完成一个矩阵乘加。这里最难理解的不是操作名称，而是**同一份矩阵数据在不同层次由谁持有、怎样表示**。本章沿着加载、乘加、写回和类型转换逐层推导。

本章以来源中的 NVIDIA/LLVM 18 路径为具体实例。完整代码用于编译转换测试，不构成可直接运行的内核；没有 GPU 执行、硬件正确性或性能测量。整数算术、TF32 与布局等目标约束不能由一次 Pass 成功推断为任意上层语义都适用。

## 22.1 先从 2×3×4 学习例切换到硬件形状

前面使用 A[2×3]、W[3×4]，是为了方便手算。硬件矩阵指令支持特定形状，不能直接把这个小例替换成任意 `mma.sync`。需要分块、填充或其他指令方案，并论证尾部与算术语义。

本章先使用来源中的整数形状 M=16、N=8、K=32：

\[
D[m,n]=C[m,n]+\sum_{k=0}^{31}A[m,k]B[n,k].
\]

这里 IR 中 B 采用 `(n,k)` 存储在向量中，形状为 8×32；数学上的右乘矩阵是 B 的转置，形状为 32×8。不要看见“右矩阵 32×8”就把 IR 类型改成 vector<32x8> 而不修改映射。

32 个线程共同持有 A 的 16×32=512 个 i8，平均每线程 16 个 i8，也就是 128 位。B 有 8×32=256 个 i8，每线程 8 个。C 有 16×8=128 个 i32，每线程 4 个 i32。这个计数解释了片段大小为什么远小于完整矩阵。

但计数只证明总量吻合，**不证明每个 lane 拿对了元素**。实际 lane→矩阵坐标映射仍必须遵循该指令的布局规则，不能任意把连续十六个字节发给一个线程。

## 22.2 一份成组转换输入

下面改写来源的完整测试输入，保留其非零 B、C 起始坐标，便于看清索引方向。两个输入位于 workgroup 地址空间，输出是普通 memref。它是转换 fixture，未提供 kernel 与协作加载逻辑。此处按有符号 i8 输入、扩展到 i32 乘加解释，并限定累加全过程不发生 i32 溢出；`i8`/`i32` 是 signless 类型写法，具体有符号解释来自操作及该转换路径的语义，不能仅从类型名称推出。

```mlir
#bt = affine_map<(d0,d1) -> (d1,d0)>
#am = affine_map<(m,n,k) -> (m,k)>
#bm = affine_map<(m,n,k) -> (n,k)>
#cm = affine_map<(m,n,k) -> (m,n)>
func.func @mma_slice(
    %a: memref<128x128xi8, #gpu.address_space<workgroup>>,
    %b: memref<128x128xi8, #gpu.address_space<workgroup>>,
    %c: memref<128x128xi32>) {
  %z = arith.constant 0 : index
  %r39 = arith.constant 39 : index
  %c40 = arith.constant 40 : index
  %r49 = arith.constant 49 : index
  %p8 = arith.constant 0 : i8
  %p32 = arith.constant 0 : i32
  %A = vector.transfer_read %a[%z, %z], %p8
    {in_bounds = [true, true]}
    : memref<128x128xi8, #gpu.address_space<workgroup>>, vector<16x32xi8>
  %B = vector.transfer_read %b[%r39, %c40], %p8
    {permutation_map = #bt, in_bounds = [true, true]}
    : memref<128x128xi8, #gpu.address_space<workgroup>>, vector<8x32xi8>
  %C = vector.transfer_read %c[%r49, %c40], %p32
    {in_bounds = [true, true]} : memref<128x128xi32>, vector<16x8xi32>
  %D = vector.contract {
    indexing_maps = [#am, #bm, #cm],
    iterator_types = ["parallel", "parallel", "reduction"]
  } %A, %B, %C : vector<16x32xi8>, vector<8x32xi8> into vector<16x8xi32>
  vector.transfer_write %D, %c[%r49, %c40]
    {in_bounds = [true, true]} : vector<16x8xi32>, memref<128x128xi32>
  return
}
```

读 B 的 map 交换两个源维度，因此 `B[n,k]=b[39+k,40+n]`。最大访问为 b[70,47]，不是 b[46,71]。C 的最大位置为 c[64,47]，A 为 a[15,31]，均处于 128×128 范围。四处 in_bounds 因此在该固定形状/起点下成立。

保存为 `mma-slice.mlir`，执行：

```sh
mlir-opt mma-slice.mlir --convert-vector-to-gpu='use-nvgpu'
```

还要单独核对整数溢出语义。本地 NVGPU→NVVM 的整数 MMA 路径默认使用 `satfinite` 饱和行为，不能直接视为普通 i32 回绕运算。构造一个反例：某个 C 元素初值为 `INT_MAX = 2147483647`，对应 32 项 A、B 都为 1，则数学和为 `2147483647 + 32 = 2147483679`。普通 32 位回绕得到 `2147483679 − 4294967296 = -2147483617`；饱和结果则保持 `2147483647`。两个结果不同，所以转换成功不能证明包含这类溢出输入时语义等价。本章无溢出前提正是为了排除这种差异，而不是用 verifier 代替证明。

该 Pass 只处理符合筛选条件的 MMA 相关操作集合，不意味着文件里所有 Vector 操作都消失。本地这个单 Pass 输出还暂留无用户的原 transfer/contract；它们需要后续清理，不能把“出现旧操作”一律判为转换失败。若 transfer 有未知边界、无法支持的布局或 contraction 形状不匹配，可能无法进入同一路径。

## 22.3 为什么需要 valueMapping

转换前，`%A` 表示完整逻辑向量；转换后，对应 SSA 值表示当前线程的片段。如果 contract 仍使用旧 `%A`，就把整块和片段两个层次混在一起。

来源中的实现先收集相关操作，再按依赖顺序处理，并维护旧值到新值的映射：

| 已处理操作 | 旧值 | 新值的含义 | 后续谁用 |
|---|---|---|---|
| A transfer_read | `%A` | 当前 lane 的 A 片段 | MMA |
| B transfer_read | `%B` | 当前 lane 的 B 片段 | MMA |
| C transfer_read | `%C` | 当前 lane 的累加器 | MMA |
| contract | `%D` | 当前 lane 的结果片段 | 写回 |

```mermaid
flowchart TD
  R["读取 A、B、C"] --> M["记录旧向量到线程片段的 valueMapping"]
  M --> C["contract 查表获得三个新操作数"]
  C --> D["创建 nvgpu.mma.sync 并记录结果"]
  D --> W["transfer_write 查表、提取片段、计算地址并 store"]
```

MemRef 形式 transfer_write 没有 SSA 结果，所以主要消费映射，不需要登记新结果；Tensor 形式 transfer_write 会产生新张量，不能把本测试的无结果性质推广到所有形式。

循环携带向量累加器时，scf.for 的参数、结果和 yield 也必须一并映射。这解释了转换框架为什么不只列 read/contract/write，还处理 for、yield、constant 和受支持的 slice。

## 22.4 ldmatrix 的结果不是完整矩阵

书中讨论的 `ldmatrix` 形式按 8×8、16 位粒度组织加载，一行 8×16=128 位，即 16 字节。x1/x2/x4 表示加载一、二、四个这种基本 tile。返回的是各线程的寄存器片段。

以 x4 为例，四个 tile 总量为 `4*8*8*16=4096` 位。32 个线程平均每线程 128 位，即四个 32 位寄存器。如果按 i8 解释，一个寄存器容纳四个 i8，于是本测试 A 的片段类型为 `vector<4x4xi8>`。

x1、x2、x4 中，提供相应行地址的 lane 组分别涉及前 8、16、32 个线程；线程束须按对应指令的参与约束共同执行。不是只让提供地址的 lane 执行，其余线程随意跳过。

这种 16 位装载粒度与上层 i8 算术并不矛盾：加载操作按位搬运和打包。但是书中路径的转置 ldmatrix 按 16 位粒度交换，不能直接用于任意 i8 元素级转置。因此示例 A 可以使用 ldmatrix，而 B 的转置读取走其他逐片段加载/重组路径。**同为 workgroup transfer_read，不保证都变成 ldmatrix。**

运行时还要满足行地址对齐和 lane 布局。将所有 lane 地址都写成同一个常量，可能通过 IR 验证却无法实现所需矩阵加载。源书另一个偏移 10 字节的 i8 示例也只是地址转换示意，不能作为满足 16 字节对齐的运行范本。

## 22.5 用片段位置推导全局写回

逻辑输出 16×8 有 128 个 i32，32 个线程各持有 4 个。要写回，转换为每个 lane 的每个片段元素计算 `(m,n)`，再加上输出起点 `(49,40)`：

\[
row=49+m(lane,slot),\qquad col=40+n(lane,slot).
\]

本地转换结果已经给出可直接核算的布局。令 `l=laneId`，`g=l floordiv 4`，`q=l mod 4`，线程片段坐标为 `(r,c)`，其中 r、c 都取 0、1，则：

```text
m(l,r,c) = g + 8*r
n(l,r,c) = 2*q + c
全局行 = 49 + g + 8*r
全局列 = 40 + 2*q + c
```

为什么原输出里的 `2*l - (l floordiv 4)*8` 可以变成 `2*q`？把 `l=4*g+q` 代入，得到 `8*g+2*q−8*g=2*q`。这样才能看出同一个四线程小组覆盖连续八列。

| lane | g | q | 负责的逻辑行 | 负责的逻辑列 | 写回全局位置 |
|---|---:|---:|---|---|---|
| 0 | 0 | 0 | 0、8 | 0、1 | 行 49、57；列 40、41 |
| 3 | 0 | 3 | 0、8 | 6、7 | 行 49、57；列 46、47 |
| 4 | 1 | 0 | 1、9 | 0、1 | 行 50、58；列 40、41 |
| 31 | 7 | 3 | 7、15 | 6、7 | 行 56、64；列 46、47 |

覆盖证明也能逐步完成：g=0…7 且 r=0、1，行恰好覆盖 0…15；q=0…3 且 c=0、1，列恰好覆盖 0…7。对任意输出 `(m,n)`，反求 `g=m mod 8`、`r=m floordiv 8`、`q=n floordiv 2`、`c=n mod 2`，得到唯一 lane=`4*g+q` 和 slot，因此没有重复写，也没有漏写。

转换输出对每个 r 提取一个 `vector<2xi32>`，计算这一行的起点，然后一次 vector.store 写两个相邻列。只生成 extract 而没有 store，当然还没有完成写回。

B 的八个 i8 片段也可以从本地输出还原。每线程有 `vector<2x4xi8>`，令片段坐标 `(r,c)` 取 r=0、1，c=0…3，则读取源：

```text
源行 = 39 + 4*q + 16*r + c
源列 = 40 + g
```

代入 `B[n,k]=b[39+k,40+n]`，可知当前线程拿到 `n=g`、`k=4*q+16*r+c` 的 B 元素。固定 g 后四个 q 合起来覆盖 k=0…31；g=0…7 覆盖全部八个 n。这既解释了 B 为什么每线程八个元素，也验证了转置读取的方向。

A 的 ldmatrix 行地址则是 `a[l mod 16, (l floordiv 16)*16]`，如 lane 0 指 a[0,0]，lane 16 指 a[0,16]，lane 31 指 a[15,16]。这些是共同装载时提供的行地址，不能把它们直接等同于该 lane 最终持有的全部元素坐标；装载指令内部还按指定布局分发数据。

## 22.6 NVGPU 到 NVVM：先地址，再打包，再替换

NVGPU 常用 memref+索引和多维 vector 表示输入；NVVM 更靠近指针、寄存器组与 intrinsic 签名。以下完整输入是 ldmatrix 类型转换 fixture，行列参数只是接口，没有保证任何实际 lane 映射或运行时对齐：

```mlir
func.func @load_fragment(%A: memref<128x128xi8, 3>,
                         %row: index, %col: index) -> vector<4x4xi8> {
  %v = nvgpu.ldmatrix %A[%row, %col]
    {transpose = false, numTiles = 4 : i32}
    : memref<128x128xi8, 3> -> vector<4x4xi8>
  return %v : vector<4x4xi8>
}
```

编译时可运行：

```sh
mlir-opt load-fragment.mlir --convert-nvgpu-to-nvvm
```

类型与操作转换可分四步理解。

**第一步：恢复元素地址。** MemRef 描述符提供对齐指针、offset、stride。行主序静态 128×128 的元素下标是 `offset+row*128+col`。因为元素为 i8，该元素步长对应一字节；若为 f16，就不能仍把元素位移直接当字节数。LLVM GEP 的元素类型参与尺度换算。

**第二步：选择底层结果类型。** 当前线程得到四个 32 位寄存器，NVVM 结果使用 `!llvm.struct<(i32,i32,i32,i32)>`。这是 SSA 聚合值，不表示在内存分配了一个结构体。

**第三步：重建用户需要的向量表示。** 每个 i32 按位转换成 `vector<4xi8>`，四个子向量插入 LLVM 数组。最终类型对应 `!llvm.array<4 x vector<4xi8>>`，正好是二维 `vector<4x4xi8>` 的低层表示。

**第四步：替换旧结果。** 后续使用者通过转换映射看到新值，不再使用原 NVGPU 操作结果。

本地只运行 `convert-nvgpu-to-nvvm` 时，外围 `func.func` 的接口仍使用旧类型，因此输出还有 `builtin.unrealized_conversion_cast` 衔接接口。它们是尚未完成的类型转换边界，后续还需要函数与相关类型转换、清理；本命令输出不是已经可以无条件翻译的纯 LLVM 模块。

其中 bitcast 只重新解释 32 位内容，不会把一个整数数值拆成四个十进制数字，也不会执行四次算术类型转换。先理解位宽总量，再看 extractvalue/insertvalue，代码会容易很多。

## 22.7 MMA 的形状属性描述整个 warp 运算

以下 f16 fixture 保留来源的形状，避免与前面的 i8 运算混淆：

```mlir
func.func @mma_f16(%A: vector<4x2xf16>, %B: vector<2x2xf16>,
                   %C: vector<2x2xf16>) -> vector<2x2xf16> {
  %D = nvgpu.mma.sync (%A, %B, %C) {mmaShape = [16, 8, 16]}
    : (vector<4x2xf16>, vector<2x2xf16>, vector<2x2xf16>)
      -> vector<2x2xf16>
  return %D : vector<2x2xf16>
}
```

mmaShape=[16,8,16] 表示整个 warp 共同完成 M×N×K 的矩阵乘加。每线程 A 有 8 个 f16，32 线程共 256 个，对应 16×16；B、C 各有 4 个，合计 128，对应 16×8。

A 降成四个 `vector<2xf16>`，B、C 各降成两个。每个子向量都是 32 位，在 NVVM 操作中构成寄存器操作数列表。返回的多个结果再装回期望的数组表示。重复的 extractvalue 不代表从全局内存重复加载，只是在拆解 SSA 聚合。

该过程仍需检查元素类型、M/N/K 组合、布局和累加器类型；不是任意 vector 形状都能匹配。特别是 f32 乘数走某些路径时需明确允许 TF32，整数路径还有有符号解释和饱和溢出行为。不能把“形状对上了”当成严格浮点或任意整数程序的完整语义证明。

## 22.8 共享内存布局改写必须同时改变读写

来源还介绍 `nvgpu-optimize-shared-memory`。它通过特定的 XOR swizzle 改写可识别的列索引，目的是改善 bank 访问分布，不是无条件把二维形状加宽八列。

假设一个教学布局函数是 `physical_col = logical_col XOR row_low_bits`。对固定行，XOR 是可逆的；同一个 logical_col 在写入和读取时使用相同变换，才会访问同一位置。若只改写 load 而 store 仍按原列写，读取到的会是其他元素。

实际 Pass 使用的位宽和掩码由形状与访问模式决定，本段仅说明双端一致性的必要性，不是该 Pass 的逐位算法。收益还依赖具体硬件 bank 组织和并发访问；同 bank 同地址的广播也不能一概当作冲突。

## 22.9 将调试范围缩到一个层次

如果没有得到 MMA，先检查 Vector slice：形状、映射、in_bounds、内存空间、循环携带值是否符合支持集合。如果已有 NVGPU 但无法降低，检查片段类型、shape 属性、地址空间与算术模式。如果生成了 NVVM 却无法导出 LLVM IR，再检查翻译注册与剩余操作合法性。

```mermaid
flowchart TD
  A["Vector slice：逻辑矩阵与访存"] --> B["NVGPU：线程片段与目标操作"]
  B --> C["NVVM 加 LLVM：指针、寄存器参数与 intrinsic"]
  C --> D["翻译成 LLVM IR"]
  D --> E["目标编译、序列化与运行时启动"]
```

每一步成功，只证明该步骤实现的约束满足。实际运行还需要设备支持、内存可访问性、布局、对齐、同步和正确启动。这里按层列出，是为了定位失败，而不是把未执行的 GPU 程序包装成“全链路测试通过”。

## 22.10 练习与解析

**练习一：** vector<4x4xi8> 为什么不是“每线程四行四列完整矩阵”的充分描述？

解析：它表示本地片段的分组。全局矩阵坐标还依赖 lane 和硬件布局；32 个线程共同覆盖完整 tile。

**练习二：** B 的起点 (39,40)，转置 transfer 的结果坐标 `(n,k)=(3,5)` 对应源哪里？

解析：b[39+5,40+3]=b[44,43]。先推导 `B[n,k]` 的地址，再代入，避免两次转置方向混乱。

**练习三：** 四个 i32 bitcast 成四个 vector<4xi8>，总位数有没有改变？

解析：前者 4×32=128 位，后者 4×4×8=128 位，没有改变。改变的是编译器如何分组解释这些位。

**练习四：** A 的 transfer 可变成 ldmatrix，是否证明 B 的转置 transfer 也可以？

解析：否。还要检查转置粒度、元素类型、tile 宽度、内存空间及路径支持。来源 i8 例子就需要不同的 B 加载方式。

## 22.11 从一个 lane 的地址反推整次 ldmatrix 的覆盖

22.5 得到 A 的行地址 `a[l mod 16,16*(l floordiv 16)]`。为了确认它与 16×32 个 i8 的输入相符，可以把 lane 按八个一组展开。每个基本 ldmatrix tile 为 8 行，每行 16 字节；对于 i8，这相当于 8×16 个元素。

| 提供地址的 lane | 行坐标 | 列起点 | 对应基本 tile |
|---|---|---|---|
| 0…7 | 0…7 | 0 | 左上 8×16 |
| 8…15 | 8…15 | 0 | 左下 8×16 |
| 16…23 | 0…7 | 16 | 右上 8×16 |
| 24…31 | 8…15 | 16 | 右下 8×16 |

四个 tile 共同覆盖 `[0,16)×[0,32)`，正好是 A 的逻辑区域。按行主序、每行 128 个 i8 的基础缓冲区，lane 19 提供的地址是行 3、列 16，字节位移为 `3*128+16=400`。假设基址按 16 字节对齐，400 也可被 16 整除，因此这个行地址满足该对齐尺度；类似地，128 的行跨度使其他行仍保持对齐。

但是这只验证“谁提供哪条行地址”。指令会在参与 lane 间按规定布局分发加载结果，返回给 lane 19 的四个寄存器不等于简单把源地址 400 开始的十六个字节原样交给它。把地址提供布局与结果分片布局混为一谈，会使后面的 MMA 输入排列出错。

对齐计算也说明为什么来源中的 i8 列偏移 10 不能直接作为运行时模板：在同样假设下，`row*128+10` 对 16 的余数为 10。MLIR 能计算这个指针，不表示硬件接受这样的行地址。

## 22.12 四次 insertvalue 是怎样完成一个结果的

22.6 说“从 NVVM 寄存器组重建 LLVM 数组”，现在把每一步的中间值写出来。设底层 ldmatrix 返回结构 R=(r0,r1,r2,r3)，每个 r 都为 i32。目标是四个 `vector<4xi8>` 组成的数组。

先创建未指定内容的数组 U。第 0 轮提取 r0，将它 bitcast 为 v0=`<4xi8>`，得到数组 `[v0,?, ?, ?]`；第 1 轮得到 `[v0,v1,?,?]`；第 2 轮得到 `[v0,v1,v2,?]`；第 3 轮得到 `[v0,v1,v2,v3]`。

| 轮次 | 从结构提取 | 位解释 | 新数组已定义位置 |
|---|---|---|---|
| 0 | extractvalue R[0] | i32→4×i8 | 0 |
| 1 | extractvalue R[1] | i32→4×i8 | 0、1 |
| 2 | extractvalue R[2] | i32→4×i8 | 0、1、2 |
| 3 | extractvalue R[3] | i32→4×i8 | 0、1、2、3 |

每次 insertvalue 产生一个新的 SSA 聚合值，不是在原变量 U 上就地修改。最终用最后一次结果替换原操作；若不小心返回初始 U 或第 2 次结果，仍有未定义片段。这里必须把循环里的 `result = insertvalue(...)` 理解为更新编译器保存的“当前最新 SSA 值”，而不是把 IR 的不可变 SSA 值变成可变内存。

这个推导还解释了为什么不能把中间 undef 简单列为错误：在被观察之前，所有字段都被覆盖即可完成所需值。是否真的覆盖全部字段，应由结果形状和循环界限证明；本例是四个字段、四次插入，恰好一一对应。

## 22.13 从混合边界到真实 LLVM IR：补全函数转换

只运行 convert-nvgpu-to-nvvm 时，load_fragment 的函数签名仍使用 memref、index、多维 vector，而函数内部已使用 LLVM 描述符、整数和数组。这就产生 unrealized_conversion_cast。继续转换函数接口，才能让两边真正对齐。

对 22.6 的同一份完整 `load-fragment.mlir` 输入，本地执行以下命令：

```sh
mlir-opt load-fragment.mlir \
  --convert-nvgpu-to-nvvm \
  --convert-func-to-llvm \
  --reconcile-unrealized-casts \
  -o load-fragment.llvm.mlir
mlir-translate load-fragment.llvm.mlir --mlir-to-llvmir \
  -o load-fragment.ll
```

本次已实际生成 LLVM IR。其关键形态如下；这里只摘出结果，寄存器名简化，不能独立编译：

```text
define [4 x <4 x i8>] @load_fragment(
    ptr addrspace(3) allocated, ptr addrspace(3) aligned,
    i64 offset, i64 size0, i64 size1, i64 stride0, i64 stride1,
    i64 row, i64 col)

linear = row * 128 + col
address = getelementptr i8, aligned, linear
regs = call {i32,i32,i32,i32}
       @llvm.nvvm.ldmatrix.sync.aligned.m8n8.x4.b16.p3(address)
result = extract / bitcast / insert 所构成的四项数组
return result
```

为什么传了 offset、stride，计算中却直接用 128？这个 fixture 的 memref 类型是静态标准布局 `memref<128x128xi8,3>`，offset=0、行步幅128、列步幅1 已由类型限定；降低可利用这些静态信息。若换成带动态 strided layout 的 memref，就不能仍把该公式硬编码为 row*128+col。通用描述符形态与本例可静态折叠的字段是两个层次。

`.p3` 和 `ptr addrspace(3)` 体现 shared/workgroup 指针路径。本实验只完成 IR 翻译，没有把这个普通函数作为 kernel 启动，没有检查真实 lane 调用一致性，也没有生成、加载 Cubin。它补的是“转换边界如何闭合”的证据，而不是新增 GPU 运行证明。

## 22.14 两个 builder 分别创建哪一层对象

源书详细追踪了 TableGen 生成文件，但新手容易被相近名字绕晕。可以沿着本例逐步区分。

`b.create<NVVM::LdMatrixOp>(...)` 调用生成的 MLIR op builder，把地址 operand、结果 type、num 和 layout 等信息加入 OperationState（本地固有信息也可能使用 properties）。结果是 **MLIR 中的 nvvm.ldmatrix 操作**；这时没有调用 LLVM 的 intrinsic，也没有生成设备机器指令。

后面 `mlir-translate` 的 ModuleTranslation 遍历这个操作，查找 NVVM 已注册的翻译接口。相应代码根据 shape、num、layout 和指针类型选择 intrinsic，再使用 LLVM IRBuilder 创建 LLVM IR call。这个结果才是上节打印的 `llvm.nvvm.ldmatrix...` 调用。

```mermaid
flowchart TD
  D["ODS Arguments、Results 和属性"] --> B["生成 MLIR op build 方法"]
  P["NVGPU→NVVM 转换模式"] --> B
  B --> O["MLIR nvvm.ldmatrix"]
  O --> T["NVVM 翻译接口与 ModuleTranslation"]
  L["操作定义中的 llvmBuilder 翻译逻辑"] --> T
  T --> I["LLVM IR intrinsic call"]
```

因此，第一步构造成功却翻译失败，可能是缺少翻译接口、intrinsic 类型不匹配或残留其他不支持操作；不是一定要回头把 op builder 重写一遍。第一步与第二步的输入、输出类型也不完全相同，不应把 C++ 参数整数/枚举重载与属性对象重载混抄为一个接口。

## 22.15 清理旧 Vector 操作，判断转换是否完成

对 22.2 的整数输入，单个 convert-vector-to-gpu 在构造新片段路径后，可能暂留无用户的原 read/contract。追加 canonicalize 后，本地不再有原 vector.contract 或 vector.transfer_read，而保留一条 nvgpu.mma.sync 及相关片段访问。

```sh
mlir-opt mma-slice.mlir --convert-vector-to-gpu='use-nvgpu' \
  --canonicalize
```

判断时先看写回的 operand 定义链：若 store 使用的是 MMA 的新结果，旧 contract 已经无用户，就属于等待清理；如果仍有活跃使用需要旧结果，不能仅因出现一条 MMA 就说所有用途已转换。反过来，canonicalize 删除死旧操作也不改变整数溢出语义，不能掩盖本章 satfinite 反例揭示的差别。

最后把整条数据链闭合：源内存地址由 lane 和 tile 起点计算；加载结果成为线程片段；MMA 消费一致布局的 A/B/C；输出片段按同一布局映回 C 的唯一位置；类型转换把片段拆为 intrinsic 操作数；翻译接口生成 LLVM IR。每个箭头都有一个具体对象对应关系可检查，而不是靠方言名称依次出现证明算法正确。

## 来源与衔接

- [《MLIR 编译器》第 4 章](../../mlir-compiler/mlir-ch4.md)：4.3 成组转换、i8 示例、load/contract/store；4.4 指针计算、寄存器打包与 f16 MMA。
- [《深入理解 MLIR》第 11 章](../../insider-compiler/insider-compiler-ch11.md)：11.2.5–11.2.6 的 NVGPU/NVVM 定位、异步操作和共享内存 swizzle 校订。
- [《深入理解 MLIR》第 9 章](../../insider-compiler/insider-compiler-ch9.md)：Vector 到 LLVM 聚合表示，与第 19 章衔接。

本章保留来源中真正困难的类型与地址推导，同时把完整矩阵、线程片段、底层寄存器列表分开解释。没有把编译 fixture 的解析成功误报成 GPU 运行成功。

---

[全书目录](../README.md) · [上一章](21-gpu.md) · [下一章](23-tosa-shape-sparse.md)
