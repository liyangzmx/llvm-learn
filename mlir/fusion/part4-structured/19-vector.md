# 第 19 章　Vector：把一个计算块变成有形状的值

Linalg 描述整个结构化计算，tiling 选择一次处理的子问题，Vector 则用有限形状的 SSA 值承载块内计算。`vector<2x4xf32>` 是有八个元素的二维向量值，不能仅凭类型认定它已经占据一条 CPU 指令或一个 GPU 线程的寄存器。目标映射还没有完成。

## 19.1 张量、向量和存储分别回答什么

张量层适合表示较大的计算结果和 shape 关系；固定长度 Vector 将本次局部计算的形状写在类型里；MemRef 描述可访问的存储。一次常见衔接如下：

```mermaid
flowchart LR
  A["Linalg 全局计算"] --> B["选择子块与归约块"]
  B --> C["transfer_read 读取向量值"]
  C --> D["vector.contract 或逐元素计算"]
  D --> E["transfer_write 写回结果"]
```

这个结构保留了两个可独立改变的选择：数据如何从内存进入向量，向量中的元素如何进行计算。例如同一 contract 可以配恒等读取，也可以配转置读取；同一 transfer_read 也可以用于逐元素算子。

## 19.2 从二维转置逐项读 permutation_map

A 是 2×3，内容为 `[[1,2,3],[4,5,6]]`。希望直接取得形状为 3×2 的转置向量。完整实验输入：

```mlir
func.func @read_transposed(%A: memref<2x3xf32>) -> vector<3x2xf32> {
  %c0 = arith.constant 0 : index
  %pad = arith.constant 0.0 : f32
  %v = vector.transfer_read %A[%c0, %c0], %pad
    {permutation_map = affine_map<(d0, d1) -> (d1, d0)>,
     in_bounds = [true, true]} : memref<2x3xf32>, vector<3x2xf32>
  return %v : vector<3x2xf32>
}
```

映射的输入维度指**源存储的维度**；第一个结果 d1 表示结果向量第一维沿源第二维变化，第二个结果 d0 则表示向量第二维沿源第一维变化。因此：

```text
v[j,i] = A[i,j]
v[0,0]=1  v[0,1]=4
v[1,0]=2  v[1,1]=5
v[2,0]=3  v[2,1]=6
```

这里 `in_bounds` 的两个 true 是有证明的：j 最大为 2，落在 A 第二维 `[0,3)`；i 最大为 1，落在 A 第一维 `[0,2)`。属性是承诺，不是自动插入的运行时检查。

不要把 transfer 的 permutation_map 与 Linalg indexing_maps 的阅读方向混淆。Linalg 的映射从统一迭代坐标给出每个操作数坐标；transfer 的 map 则用源维度列出结果向量各维对应关系。最可靠的方法是为一个具体向量元素写出其源地址。

## 19.3 广播是某个结果维度不推进源地址

考虑形状为 `vector<3x4x5xf32>` 的结果，四维源 A，起点为 `(e0,e1,e2,e3)`，映射为：

```mlir
// 语义片段：完整外围函数及参数未列出。
%v = vector.transfer_read %A[%e0, %e1, %e2, %e3], %pad
  {permutation_map = affine_map<(d0,d1,d2,d3) -> (d2,0,d0)>}
  : memref<?x?x?x?xf32>, vector<3x4x5xf32>
```

逐维对应得到 `v[i,j,k]=A[e0+k,e1,e2+i,e3]`。中间 j 不出现在源地址里，所以同一元素沿 j 重复四份。若全部在界内，结果有 60 个元素，唯一源位置只有 3×5=15 个；“结果元素数”与“不同地址数”不应混淆。

这种映射还受 transfer 操作的约束，不是任意 Affine 表达式都能塞进去。用 `d0+2` 表示任意偏移的直觉应转为修改起始索引；复杂 gather 则需要相应操作和后续目标支持。

## 19.4 尾块的填充和掩码是什么语义

长度 10 的 A，从下标 8 读取四个元素。两个有效位置为 8、9，剩余位置应使用 padding：

```mlir
// 完整实验输入。
func.func @tail(%A: memref<10xf32>) -> vector<4xf32> {
  %c8 = arith.constant 8 : index
  %zero = arith.constant 0.0 : f32
  %v = vector.transfer_read %A[%c8], %zero
    : memref<10xf32>, vector<4xf32>
  return %v : vector<4xf32>
}
```

得到 `[A[8],A[9],0,0]`。这里不能添加 `in_bounds=[true]`，因为相应向量维确实跨出缓冲区。padding 给出读入向量的值，绝不表示在 A[10]、A[11] 中写入零。transfer_write 越界位置不会写；把它降低成无条件 vector.store，必须先证明全部在界内或保留正确掩码。

归约的 padding 值还必须符合运算。加法规约常用 0，乘法规约常用 1，最大值需要合适的最小初值；对浮点特殊值和具体 combining kind 仍需尊重其语义。若把乘积归约尾部补 0，所有结果会被乘成 0。

掩码提供更明确的有效 lane 信息。长度 4、有效长度 2 的布尔掩码为 `[true,true,false,false]`。maskedstore 的 false lane 不发生写入，不是写入一个备用值。maskedload 的 false lane 则可使用 pass-through 向量中的值。区分读和写的这点差异，才能正确理解 tail lowering。

## 19.5 contract 延续 Linalg 的索引逻辑

完整实验输入如下，使用有限形状向量做同一个矩阵乘加：

```mlir
func.func @contract(%A: vector<2x3xf32>, %W: vector<3x4xf32>,
                    %C: vector<2x4xf32>) -> vector<2x4xf32> {
  %r = vector.contract {
    indexing_maps = [affine_map<(i,j,k) -> (i,k)>,
                     affine_map<(i,j,k) -> (k,j)>,
                     affine_map<(i,j,k) -> (i,j)>],
    iterator_types = ["parallel", "parallel", "reduction"]
  } %A, %W, %C : vector<2x3xf32>, vector<3x4xf32> into vector<2x4xf32>
  return %r : vector<2x4xf32>
}
```

(i,j,k)=(1,2,0) 仍取 A[1,0]、W[0,2]、C[1,2]。与 Linalg 相比，输入已经是向量值，不再在这个操作内部决定 load/store 地址。默认组合是把乘积加到 C 的初值上。

对矩阵乘，i 和 j 是自由维度，k 是缩并维度。若增加 batch 维 b，映射分别为 `(b,i,j,k)->(b,i,k)`、`(b,i,j,k)->(b,k,j)`、`(b,i,j,k)->(b,i,j)`，b 同时出现在两输入与输出中，是批量维度。这类分类帮助 GPU lowering 识别哪几维构成硬件矩阵运算。

本地 contract 要求合适的 projected permutation 映射，不能把 `(i)->(i+2)` 当成合法带偏移收缩。要从较长向量中偏移读取，先提取子向量或在 transfer 起点中处理，再进行 contract。

## 19.6 逐元素乘加、FMA 和归约不是同一件事

对两个 `vector<4xf32>` 执行 `arith.mulf`，得到四个乘积，不会自动求和。`vector.reduction <add>` 才把多个元素合成一个值。contract 把输入映射、乘法和累加关系集中表达，可以继续降低为多种形式。

以点积 `[1,2,3,4]·[5,6,7,8]` 为例，乘积向量为 `[5,12,21,32]`，标量结果为 70。若累加初值为 10，contract 结果为 80，因此不能只看“另一输入全为 1”就直接替换成无初值 reduction。

浮点 FMA 是一次融合乘加；分开的 mulf、addf 通常在中间乘积处也产生舍入。归约树改变加法次序同样可能改变末位结果。硬件匹配除了形状，还要遵守浮点语义或相应允许的算术优化条件。

## 19.7 多维向量如何走向 LLVM

LLVM IR 没有通用的“向量套向量”类型。本地常见转换用数组包裹一维向量：

```text
vector<2x3x4xf32>
    -> [2 x [3 x <4 x float>]]
```

另一种策略先把 24 个元素平铺成一维向量。对坐标 `(i,j,k)`，行主序线性位置为 `(i*3+j)*4+k`；例如 `(1,2,3)` 对应 `(3+2)*4+3=23`。

嵌套数组保留部分结构，但 LLVM 的 extractvalue 聚合索引是静态的；动态外层索引可能需要选择、展开或其他表示。平铺后可用动态 extractelement，却需要计算线性索引。两者都不保证恰好落在某个物理寄存器里，最终仍受目标指令与寄存器分配影响。

形状变化也要区分：`vector.shape_cast` 主要改变同一元素序列的分组，而 transpose 改变维度排列；bitcast 按位重解释，数值转换则改变每个数的表示。把这几种操作都称为“类型转换”会掩盖算法差异。

## 19.8 为什么 GPU lowering 需要成组处理

read→contract→write 构成一个计算片段。在 GPU 上，逻辑矩阵往往分布在一个 warp 的多个线程寄存器里。read 的结果表示因此发生变化，contract 和 write 必须使用一致的分布解释。只把中间 contract 换成 mma，而保持两端还是“单线程完整向量”，类型和元素归属都对不上。

《MLIR 编译器》第 4 章用 `valueMapping` 追踪旧向量值到新片段值，按依赖顺序改写相关操作。第 22 章会继续推导这种成组转换。不是每种 vector.contract 都符合 Tensor Core 指令形状，2×3×4 教学例子尤其不能直接推断为一条 mma。

## 19.9 练习与解析

**练习一：** 转置读取结果 v[2,1] 对应 A 哪个元素？

解析：map 交换维度，v[j,i]=A[i,j]，因此读取 A[1,2]，值为 6。

**练习二：** 长度 10 的输入从下标 8 取 vector<4>，能否靠 `in_bounds=true` 消掉尾部问题？

解析：不能。这是错误承诺，可能使后续转换去掉必需的边界处理。正确做法是保留边界语义，或采用可证明有效的掩码/完整块分离。

**练习三：** vector<2x3> reshape 成 vector<3x2> 是否就是转置？

解析：行主序值 `[1,2,3,4,5,6]` reshape 后为 `[[1,2],[3,4],[5,6]]`，转置则为 `[[1,4],[2,5],[3,6]]`。形状一样，元素对应关系不同。

## 19.10 把转置读取改写为连续读取加显式转置

19.2 将排列直接放在 transfer_read 的 map 中。后端若更擅长连续加载，可以把排列拆出来：先读取 A 的原布局，再用 vector.transpose 重排。两种表示应该能逐元素对照，不能仅因都出现 3×2 形状就认为等价。

```mlir
// 完整实验输入：A 的六个元素均在界内。
func.func @read_then_transpose(%A: memref<2x3xf32>) -> vector<3x2xf32> {
  %c0 = arith.constant 0 : index
  %pad = arith.constant 0.0 : f32
  %v = vector.transfer_read %A[%c0, %c0], %pad
    {in_bounds = [true, true]} : memref<2x3xf32>, vector<2x3xf32>
  %t = vector.transpose %v, [1, 0] : vector<2x3xf32> to vector<3x2xf32>
  return %t : vector<3x2xf32>
}
```

第一步 v[i,j]=A[i,j]；第二步 t[j,i]=v[i,j]，复合为 t[j,i]=A[i,j]，与原 transfer 的交换 map 相同。以 (j,i)=(2,1) 代入，两条路线都得到 A[1,2]。

如果 A 是行主序，直接枚举转置结果的内层 i 会交替跨行取值；连续读取版本先沿每一原行取得一组，再进行向量内部重排。后者暴露了较容易降低的访问，却可能引入 shuffle 等重排成本；前者也可能被目标专用加载支持。因此这是表示转换和优化机会，不是普遍的性能定理。

来源中的 `transfer_permutation_patterns` 负责类似分离，必要时还插入广播。这里的名字属于模式描述机制，不应直接假定存在同名的 mlir-opt Pass。驱动器在哪里安装这些模式，才决定它们是否实际参与流水线。

## 19.11 二维 transfer 降维：一层循环如何取代一个向量维

考虑读取动态行数、固定列数为 3 的缓冲区，从行 r、列 0 取 2×3 向量。末尾行可能不足，所以保留 padding。完整输入如下：

```mlir
func.func @two_rows(%A: memref<?x3xf32>, %r: index) -> vector<2x3xf32> {
  %c0 = arith.constant 0 : index
  %pad = arith.constant 0.0 : f32
  %v = vector.transfer_read %A[%r, %c0], %pad
    : memref<?x3xf32>, vector<2x3xf32>
  return %v : vector<2x3xf32>
}
```

这个实验约定 `0<=r<=dim(A,0)`，让例子只讨论尾部行，不引入负起点。运行 `mlir-opt two-rows.mlir --convert-vector-to-scf`，可以观察一个二维 transfer 被分解为逐行的一维处理。该 Pass 不一定把每个向量元素都标量化：默认降低到适合后续目标转换的低秩形式。

先用 A 只有 4 行、r=3 手算：

```text
结果行 i=0：源行 r+i=3 < 4，读取 A[3,0:3]
结果行 i=1：源行 r+i=4 不满足 <4，整行使用 padding
最终向量：[A[3,0], A[3,1], A[3,2]; 0, 0, 0]
```

生成代码需要一个可累积结果的容器，把第 i 行的一维向量写回对应位置；本地默认实现可通过临时 memref、vector type cast、SCF 循环和一维 transfer 完成，而不是把整个二维 vector 当作一个无需中间状态的原子机器加载。对每一行，条件分支控制究竟执行真实读取还是构造 padding 行。本地输出先分配 `memref<vector<2x3xf32>>`，即一个装有整个二维向量的零维容器；再用 vector.type_cast 将同一存储看成 `memref<2xvector<3xf32>>`，于是能按 i 写入一行。这个 cast 改的是访问视图，不是再复制一份结果。循环结束后从原零维视图 load，便得到完整的 2×3 SSA 向量。

注意本地逐行有效性条件是 `dim(A,0) > r+i`，而列方向从 0 读恰好三列，因此降低后的一维 transfer 可标记相应维度 in_bounds=true。原来无法承诺整个二维读取在界内，经过拆分和分支后，却可以在受保护的路径上对剩余列维作更强承诺。这展示了边界证明如何随着 IR 结构改变而逐步落实。

若选择 full-unroll，循环次数 2 已知，驱动可复制两份逐行处理，使行号变成常量。展开本身不消除边界语义：第二行能否读取仍由 r 和动态行数决定。这里可以逐步看出“拆维”“展开”“边界消除”是三件事。

## 19.12 归约下降时，保留哪一个形状最有帮助

矩阵乘的 2×3 左矩阵与 3×4 右矩阵，可以按 k 分成三次 outer product。取第 k 列 A[:,k]，长度 2；取第 k 行 W[k,:]，长度 4；二者外积生成 2×4 的部分结果，再累加到同一个输出。

对第 16 章数据，k=0 时左向量 `[1,4]`、右向量 `[1,0,2,1]`，外积为：

```text
[[1,0,2,1],
 [4,0,8,4]]
```

k=1 时 `[2,5]` 与 `[0,1,3,1]` 产生：

```text
[[0,2,6,2],
 [0,5,15,5]]
```

二者相加，C[1,2] 为 8+15=23；k=2 对该位置贡献 0。这样，contract 的 k 归约被解释成一系列 outerproduct，每一步仍保留输出二维形状。另一种策略可将每个输出位置变成点积归约；两者的算子形态与目标匹配机会不同。

来源中的 `lower_contraction`、`lower_outerproduct` 等模式按策略做这种分解。不能把它们看成“给所有输入一个固定向量宽度”那么简单；目标可能偏好一维 FMA、特定矩阵 intrinsic 或 warp MMA。选择越早丢弃哪层结构，后面就越难恢复它。

上述算例用小整数值恰好可以精确表示，不证明任意浮点输入在不同归约次序下逐位一致。做变换时仍需遵守实际允许的 FMA、重结合和精度语义。

## 19.13 一条可操作的 Vector 阅读顺序

遇到长向量 IR 时，先圈出外部访存的 base、起点、shape、map 和 mask；为一个角落元素算地址，确认边界。然后追踪向量中的 shape_cast、transpose 和 extract，画出元素序列是否变化。最后读取 contract/reduction 的归约维与初值，判断运算顺序。

只有在这三步完成后，再看类型转换器把向量装入数组、寄存器列表或目标操作。否则看到 `llvm.extractvalue` 很容易误以为发生一次访存，看到 `vector<4x4xi8>` 又可能误以为仍是完整 4×4 矩阵。这一顺序也正是后面 NVGPU 片段推导的前置。

## 来源与衔接

- [《深入理解 MLIR》第 9 章](../../insider-compiler/insider-compiler-ch9.md)：9.3 多维虚拟向量、常用操作、LLVM 类型表示和版本差异。
- [《MLIR 编译器》第 4 章](../../mlir-compiler/mlir-ch4.md)：4.3.3 transfer 映射、广播和边界；4.3.4 contract 维度分类及 projected permutation 校订。

本章新增转置的六个元素对应、尾块有效 lane 和两种 LLVM 表示的线性索引推导。后续先介绍如何用 Transform 描述变换策略，再进入 GPU 的线程与片段映射。

---

[全书目录](../README.md) · [上一章](18-tiling-fusion.md) · [下一章](20-transform.md)
