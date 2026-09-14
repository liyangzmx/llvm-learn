# 第 21 章　GPU：把迭代坐标映射成设备执行

`parallel` 迭代类型和 `vector` 值还没有决定谁执行每个元素。GPU lowering 需要把工作分给线程、组织协作存储，并分开宿主启动代码与设备内核。本章只引入解释这些 MLIR 操作所必需的硬件知识。

本章完整示例用于 LLVM 18.1.8 的解析与 Pass 转换。没有启动 GPU、测量性能或验证设备运行时配置；函数参数所指存储必须在实际运行时具备设备可访问性。

## 21.1 从一个线性下标推出 grid 和 block

复制 10 个元素，选择每块 4 个线程。需 `ceil(10/4)=3` 个块。线程下标为：

\[
i=blockId_x\times blockDim_x+threadId_x.
\]

| blockId.x | threadId.x | 计算出的 i | 是否复制 |
|---|---|---|---|
| 0 | 0、1、2、3 | 0、1、2、3 | 全部 |
| 1 | 0、1、2、3 | 4、5、6、7 | 全部 |
| 2 | 0、1、2、3 | 8、9、10、11 | 只取 8、9 |

为什么乘 blockDim 而不是 N？乘 N 会把第二块起点移到 10，漏掉 4…9。为什么需要 i<10？网格向上取整产生了两个多余线程，不能让它们读取 A[10]、A[11]。

这里三个块共十二个线程是启动规模，不是同时驻留数。GPU 可以按硬件资源分批调度。正确程序不能依赖“块 0 必须先于块 1 执行”。

## 21.2 用 gpu.launch 同时表达启动和设备 region

以下完整输入展示该映射。A、B 必须不发生影响复制语义的重叠；内存分配和传输由外部运行时负责，本函数不是独立 GPU 可执行程序。

```mlir
module attributes {gpu.container_module} {
  func.func @launch_copy(%A: memref<10xf32>, %B: memref<10xf32>) {
    %c1 = arith.constant 1 : index
    %c3 = arith.constant 3 : index
    %c4 = arith.constant 4 : index
    %c10 = arith.constant 10 : index
    gpu.launch blocks(%bx, %by, %bz) in (%gx = %c3, %gy = %c1, %gz = %c1)
      threads(%tx, %ty, %tz) in (%dx = %c4, %dy = %c1, %dz = %c1) {
      %base = arith.muli %bx, %dx : index
      %i = arith.addi %base, %tx : index
      %ok = arith.cmpi ult, %i, %c10 : index
      scf.if %ok {
        %v = memref.load %A[%i] : memref<10xf32>
        memref.store %v, %B[%i] : memref<10xf32>
      }
      gpu.terminator
    }
    return
  }
}
```

`blocks ... in ...` 定义网格各维块数；`threads ... in ...` 定义每块线程维度。设备 region 使用块/线程坐标计算 i。`gpu.terminator` 结束 launch 的 region，不是结束整个宿主函数。

对照第 18 章：分块把 i 分成块编号和块内编号；这里将块内编号交给线程执行。但是之前的依赖检查不能省略。若循环是原地前缀更新 A[i]=A[i−1]+1，按上述方式并发执行会读取尚未写好的值。合法的索引覆盖不等于合法的并行化。

## 21.3 Outlining 将隐式捕获变为内核参数

保存为 `gpu-copy.mlir`，运行：

```sh
mlir-opt gpu-copy.mlir --gpu-kernel-outlining
```

本地输出把设备 region 移入 `gpu.module` 中的 `gpu.func ... kernel`，宿主侧变为 `gpu.launch_func`。设备 body 中用 `gpu.block_id`、`gpu.thread_id`、`gpu.block_dim` 等查询重建坐标。

原 region 捕获了 `%c10`、A、B。提取成独立函数后，它们必须通过参数传入；本地本例内核参数就是一个 index 和两个 memref。一个 SSA 值如果只在外部定义，提取后不能凭空在设备函数里继续使用。

```mermaid
flowchart TD
  H["宿主函数中的 gpu.launch"] --> O["gpu-kernel-outlining"]
  O --> L["宿主：gpu.launch_func 与参数"]
  O --> D["gpu.module 中的 gpu.func kernel"]
  L -->|"符号引用与启动配置"| D
```

`gpu-launch-sink-index-computations` 能在适当条件下把常量等无副作用计算下沉到设备，从而减少某些捕获参数。它可能复制计算，并不一定减少总指令数。也不要把它误读为把本来在 host 查询的 thread_id 搬进去；线程查询本身属于设备执行环境。

`gpu.func` 内使用 `gpu.return`。不同容器各有终止约定，把 `gpu.terminator` 当作所有 GPU 结构的万能 return 会导致错误。

## 21.4 二维矩阵乘：每个线程负责一个输出

先设计一个容易证明的实现：一线程计算一个 C[i,j]，在该线程内顺序执行 k 归约。对 C[2×4]，块选 2×2，网格选 1×2。令 x 表示行、y 表示列，则：

```text
i = blockId.x * blockDim.x + threadId.x
j = blockId.y * blockDim.y + threadId.y
```

例如块 `(0,1)` 中线程 `(1,0)` 得到 i=1、j=2，计算第 16 章的 23。k 的三个步骤都在同一线程私有累加器中，没有多个线程同时写 C[1,2]。

完整设备函数如下。调用者必须保证 C 与 A、W 没有破坏输入读取的存储重叠，最简单的做法是为输出分配独立缓冲区。启动配置必须满足 `blockDim.z = gridDim.z = 1`：程序只读取 x、y 坐标，若 z 方向有多个线程或块，它们会重复计算并并发写入相同 C 元素。仅在 x、y 方向扩大启动网格时，下面的边界判断才能屏蔽超出输出的线程；本例没有 host launcher。

```mlir
gpu.module @kernels {
  gpu.func @matmul(%A: memref<2x3xf32>, %W: memref<3x4xf32>,
                   %C: memref<2x4xf32>) kernel {
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %c2 = arith.constant 2 : index
    %c3 = arith.constant 3 : index
    %c4 = arith.constant 4 : index
    %tx = gpu.thread_id x
    %ty = gpu.thread_id y
    %bx = gpu.block_id x
    %by = gpu.block_id y
    %dx = gpu.block_dim x
    %dy = gpu.block_dim y
    %ib = arith.muli %bx, %dx : index
    %jb = arith.muli %by, %dy : index
    %i = arith.addi %ib, %tx : index
    %j = arith.addi %jb, %ty : index
    %vi = arith.cmpi ult, %i, %c2 : index
    %vj = arith.cmpi ult, %j, %c4 : index
    %valid = arith.andi %vi, %vj : i1
    scf.if %valid {
      %zero = arith.constant 0.0 : f32
      %sum = scf.for %k = %c0 to %c3 step %c1
          iter_args(%acc = %zero) -> (f32) {
        %a = memref.load %A[%i, %k] : memref<2x3xf32>
        %w = memref.load %W[%k, %j] : memref<3x4xf32>
        %p = arith.mulf %a, %w : f32
        %next = arith.addf %acc, %p : f32
        scf.yield %next : f32
      }
      memref.store %sum, %C[%i, %j] : memref<2x4xf32>
    }
    gpu.return
  }
}
```

这个函数计算纯矩阵乘并覆盖 C，和前章读取 C 初值的 matmul-add 示例有意区分。它适合解释映射，不是高性能实现：不同线程会重复读取 A 或 W，尚未利用共享内存或 Tensor Core。

本地可进行目标转换：

```sh
mlir-opt gpu-matmul.mlir \
  --pass-pipeline='builtin.module(gpu.module(convert-gpu-to-nvvm))'
```

这一步把设备函数、线程查询等降到 NVVM/LLVM 表示，不能据此声称已经生成 Cubin 或完成设备运行。

## 21.5 共享内存引入了新的程序步骤

第 18 章的输出块可复用 A、W 子块。若显式搬到块共享内存，逻辑顺序通常是：线程合作加载 tile，等待相关写入完成，线程读取 tile 并计算，确保旧 tile 已经用完，再覆盖它加载下一块。

```text
for each k tile:
  cooperative load A_tile and W_tile into workgroup memory
  synchronize participating threads
  compute using the shared tile
  synchronize before reusing the same storage
```

第一道同步解决“我的读取是否能看到别的线程写入”；第二道同步解决“快线程是否覆盖了慢线程还在读取的数据”。实际需要哪些屏障应从读写依赖推导，不能机械地插两道就宣布正确。

`gpu.barrier` 的范围是同一个 workgroup，不是整个 grid。将 barrier 放在只有部分线程进入的条件分支中，也不能默认安全：集体同步需要符合相应参与规则。尾块常见做法是各线程按边界选择加载真实数据或填充值，再让所有需要协作的线程按统一流程同步。

寄存器值属于线程私有；共享内存属于块内协作存储；全局内存可供更大范围访问。地址空间属性是这种语义的一部分，而不是只为了印在类型上的装饰。

## 21.6 异步复制不是省略等待

设备异步复制可以把全局内存搬到共享内存，同时让线程执行其他工作。NVGPU 的相关操作使用 token、group、wait 表达完成关系。异步 copy 的“发起已完成”不等于“数据已可读取”。

设两块缓冲区轮转：计算 tile 0 时预取 tile 1 到另一块；计算 tile 1 前等待相应 copy；覆盖 tile 0 缓冲区之前，还需保证所有消费者结束读取。双缓冲增加存储占用，能否隐藏延迟取决于计算量、复制量和硬件资源。它并不是在任意循环中加 async 就自动获得正确且更快的流水线。

host 侧异步 launch/copy 的 token 与设备内部 NVGPU 异步复制 token 处在不同层次。前者组织运行时命令，后者组织内核中的数据搬运，不应混为同一个队列。

## 21.7 设备 lowering 与宿主 lowering 是两条分支

设备分支处理 kernel body、地址空间、NVVM intrinsics 与设备目标代码；宿主分支处理二进制加载、参数封装、分配/传输、launch 和同步调用。JIT 能运行普通 LLVM 函数，不意味着无需 GPU 运行时就能执行这些宿主操作。

原书使用过 `gpu-to-cubin` / SerializeToCubin 的旧出口；LLVM 18 同时存在附加 `#nvvm.target` 后使用 `gpu-module-to-binary` 的路径。旧流程需要相应兼容构建，不能把两个版本命令混搭成一个保证可运行的脚本。

NVVM 到 LLVM IR 依赖相应翻译接口，可与 LLVM 方言操作共同翻译。并不要求先把所有 NVVM 操作改成名称以 `llvm.` 开头的操作，才能称为 LLVM IR 出口。

## 21.8 练习与解析

**练习一：** N=17，每块 8 线程，网格是多少？最后一块哪些线程有效？

解析：ceil(17/8)=3；最后一块起点 16，只有 threadId=0 有效，其余线程必须避免越界读取和写入。

**练习二：** 多块都通过 `gpu.barrier`，是否保证所有块的写入都完成？

解析：不保证，barrier 只在 workgroup 内协调。跨块需要另一种算法分解或相应全局同步机制，常见是拆成不同内核并建立运行时依赖。

**练习三：** 把 k 也分给线程，然后每个线程普通 store 到 C[i,j]，为什么不对？

解析：多个线程都只计算部分和，却写同一个位置，存在竞争与结果覆盖。需要明确的归约/组合策略，不能把并行维度的映射机械套到归约维度。

## 21.9 固定线程数时，用 grid-stride 循环覆盖更多元素

21.1 让一个线程最多复制一个元素。如果希望固定只启动八个线程，却复制十九个元素，需要让每个线程负责一串间隔固定的下标。仍然从覆盖关系推导，而不是先背公式。

设 gridDim.x=2、blockDim.x=4，总线程数 S=8。线程的初始位置 `t=blockId.x*4+threadId.x`，取值 0…7。让它继续处理 `t+S,t+2S,...`：

| 初始 t | 该线程处理的 i |
|---|---|
| 0 | 0、8、16 |
| 1 | 1、9、17 |
| 2 | 2、10、18 |
| 3 | 3、11 |
| 4 | 4、12 |
| 5 | 5、13 |
| 6 | 6、14 |
| 7 | 7、15 |

恰好十九个元素。唯一性证明是对任意 i∈[0,19)，取 `t=i mod 8`、`q=i floordiv 8`，可唯一写成 i=t+8q。这样的证明同时排除漏算与重复写。

下面是完整设备 IR，用动态 N 和动态一维 memref；调用方保证两缓冲区至少有 N 个元素、无破坏性重叠，N 非负且索引算术及循环递增不溢出。因为只使用 x 维，启动时 y、z 两维的 gridDim 和 blockDim 都必须为 1；x 维大小为正。

```mlir
gpu.module @stride_kernels {
  gpu.func @copy_stride(%A: memref<?xf32>, %B: memref<?xf32>, %N: index) kernel {
    %tx = gpu.thread_id x
    %bx = gpu.block_id x
    %block = gpu.block_dim x
    %grid = gpu.grid_dim x
    %base = arith.muli %bx, %block : index
    %first = arith.addi %base, %tx : index
    %stride = arith.muli %grid, %block : index
    scf.for %i = %first to %N step %stride {
      %v = memref.load %A[%i] : memref<?xf32>
      memref.store %v, %B[%i] : memref<?xf32>
    }
    gpu.return
  }
}
```

一个线程起点已经 ≥N 时，其循环执行零次；否则循环条件控制尾部，无需再为每次 load 另加相同的 i<N 判断。这里的 stride 是 index SSA 值，所以选择 scf.for；不能原样换成要求正整数常量步长的 affine.for。

该映射仍要求不同迭代独立。若每次迭代计算前缀和，线程各自的间隔访问会破坏依赖，覆盖证明不能代替算法证明。使用固定网格也不保证性能更好；它只是另一种合法工作的分配方式。

## 21.10 共享 tile 的生命周期：两次同步解决不同危险

把 A、W 子块搬入 workgroup memory 时，先只看两个线程即可理解同步。线程 0 写 tile 的左半部分，线程 1 写右半部分，随后两者都读取整个 tile。

若没有加载后同步，线程 0 可能在自己的半块写好后立即读取右半块，而线程 1 尚未写完。第一道同步保证参与线程完成这个生产阶段，并建立相应的可见性。

现在假设第一道同步已经正确。线程 0 计算较快，开始加载下一个 k tile，覆盖同一共享缓冲区；线程 1 仍在读取当前 tile。即使所有读地址都合法，也会混入下一块数据。第二个阶段条件应当是“所有当前消费者已经结束”，然后才能把该存储重新标为可写。

可以按状态追踪一个缓冲区：

```mermaid
flowchart LR
  F["可复用"] --> L["正在填入 tile k"]
  L --> R["生产完成，允许读取"]
  R --> C["线程正在消费 tile k"]
  C --> F
```

L→R 需要满足复制完成与协作同步；C→F 需要满足消费者不再读取。它们不是同一个事件。GPU barrier、异步复制 wait、特定 memory barrier 各解决哪些条件，要根据具体操作语义判断；一个 token 的完成不自动表达所有线程的消费结束。

尾块时更要区分“有效数据线程”和“协作线程”。例如 tile 容量为 8，而只剩 5 个有效元素，后三个位置仍可能被计算使用。可以让相应线程填入归约单位元，所有参与者按统一阶段推进；不能让它们简单 return，而其余线程仍等待同一个需要一致参与的 barrier。

## 21.11 双缓冲的索引与状态不是同一个模运算

双缓冲给两个物理 slot 编号 0、1，tile k 使用 `slot=k mod 2`。这个公式只选择存储位置，不保证那块存储已经可覆盖。

考虑 tile 0、1、2：先把 tile 0 载入 slot 0；在消费 tile 0 时预取 tile 1 到 slot 1；开始消费 tile 1 前等待其生产完成；要预取 tile 2 到 slot 0，必须先确认 tile 0 的最后一个消费者已经结束。虽然 `2 mod 2=0` 永远成立，但线程进度可能不同，不能凭模运算就覆盖 slot 0。

| 阶段 | slot 0 | slot 1 | 关键依赖 |
|---|---|---|---|
| 初始预取 | 填充 tile 0 | 空闲 | 等 tile 0 数据可见 |
| 第一段计算 | 消费 tile 0 | 填充 tile 1 | copy 1 与 compute 0 可重叠 |
| 交换前 | tile 0 消费完毕 | tile 1 生产完毕 | 两个条件各自成立 |
| 第二段计算 | 可填充 tile 2 | 消费 tile 1 | 不覆盖仍被读取的数据 |

NVGPU 的 create_group/wait 等操作会在低层映射到相应异步组机制；host 侧的 gpu.wait 则可能协调运行时命令。读 IR 时先找依赖资源是“设备缓冲区的写完成”还是“宿主启动命令完成”，再追踪 token。把所有 async 都看成同一个等待对象，会遗漏真正的数据依赖。

## 21.12 设备函数参数为什么会膨胀

21.3 中两个 memref 参数表面上很短，降低到 LLVM 后却可能展开为指针、offset、size、stride 等字段。这个变化来自 MemRef 描述符，不是 outlining 凭空复制了矩阵数据。

以 `memref<?xf32, strided<[?], offset: ?>>` 为例，类型允许动态偏移和步幅；只有动态长度的默认连续布局 `memref<?xf32>` 仍要求 offset=0、stride=1。逻辑参数需要描述分配基址、对齐基址、偏移、一维大小、一维步幅。假设对齐基址为 P、offset=2、stride=1，线程访问 A[5] 的元素位置是 P 的第 7 个 f32，而不是第 5 个字节。设备函数、宿主参数封装和最终调用约定必须同意这种布局。

某些编译路径可选择更精简的指针约定，但需满足形状等信息能够恢复的条件；不能看到参数变多就随意删除 size/stride。尤其 subview 可能带非零 offset 或非连续 stride，即使逻辑形状相同也不能用原始连续数组 ABI 代替。

因此调试启动失败时，除了看 kernel 符号名，还要核对 host 端传参顺序和设备端签名。设备内核已经转换成功，只解决 body 的表示问题，尚未保证运行时送入了正确的地址和描述符。

## 来源与衔接

- [《深入理解 MLIR》第 11 章](../../insider-compiler/insider-compiler-ch11.md)：11.2.3–11.2.5 的执行/存储模型、gpu 容器、outlining 和设备转换。
- [《MLIR 编译器》第 4 章](../../mlir-compiler/mlir-ch4.md)：4.1 的设备方言路径、二进制出口与异步复制校订。

本章新增十二线程覆盖十元素的手算和 2×3×4 内核，把并行合法性、内核参数捕获、尾部与同步逐项说明。实际验证限于解析、outlining 和 GPU→NVVM 转换；下一章继续讨论 warp 共同持有的矩阵片段。

---

[全书目录](../README.md) · [上一章](../part4-structured/20-transform.md) · [下一章](22-nvgpu-nvvm.md)
