# 第 16 章　Linalg：把计算写成可变换的结构

前面已经能把 Toy 转成循环，再生成 LLVM IR。但如果目标是改变分块大小、把转置融合进矩阵乘、或者把内层计算交给向量指令，仅有循环还不够方便。编译器需要重新识别“哪些循环共同实现一个矩阵乘”“哪个维度是归约”。Linalg 在降低抽象之前，把这些信息明确保留下来。

本章以第 12–15 章的循环、张量值和缓冲区知识为前置，先手算运算，再把计算写成 `linalg.generic`。这里引入的矩阵乘是新的工作负载；**Toy 的 `*` 是逐元素乘法**，不能把 Toy 的 `mul` 直接当成 `linalg.matmul`。

## 16.1 先决定一次迭代究竟做什么

设 A 为 2×3，W 为 3×4，C 为 2×4：

```text
A = [[1, 2, 3],       W = [[1, 0, 2, 1],
     [4, 5, 6]]           [0, 1, 3, 1],
                          [1, 1, 0, 2]]
```

C 的一个元素来自一行和一列的点积。例如 C[1,2] 使用 A 的第二行与 W 的第三列：

```text
初值 acc = 0
k = 0：acc = 0 + A[1,0] * W[0,2] = 0 + 4 * 2 = 8
k = 1：acc = 8 + A[1,1] * W[1,2] = 8 + 5 * 3 = 23
k = 2：acc = 23 + A[1,2] * W[2,2] = 23 + 6 * 0 = 23
```

因此需要三个坐标 `(i,j,k)`，范围分别为 `[0,2)`、`[0,4)`、`[0,3)`。它们定义的是**计算的迭代空间**，不是某个张量的形状。三个操作数都是二维的，计算却是三维迭代。

对任意迭代 `(i,j,k)`，访问的位置由以下映射决定：

| 操作数 | 从迭代坐标到元素坐标 | 在 `(1,2,0)` 处的访问 |
|---|---|---|
| A | `(i,j,k) -> (i,k)` | A[1,0] |
| W | `(i,j,k) -> (k,j)` | W[0,2] |
| C | `(i,j,k) -> (i,j)` | C[1,2] |

注意 C 的映射丢掉了 k：k 改变时仍然更新同一输出元素。这正是归约维度需要特别标记的原因。i、j 不同的迭代组对应不同输出元素，可标为 `parallel`；k 标为 `reduction`。这里的 `parallel` 表示算法允许独立处理这些维度，不代表 IR 已经创建线程。

## 16.2 从公式逐项构造 generic

下面是完整实验输入，使用缓冲区形式，A、W、C 必须对应互不重叠的有效存储。调用者提供缓冲区，本函数负责把 C 置零。

```mlir
func.func @matmul(%A: memref<2x3xf32>, %W: memref<3x4xf32>,
                  %C: memref<2x4xf32>) {
  %zero = arith.constant 0.0 : f32
  linalg.fill ins(%zero : f32) outs(%C : memref<2x4xf32>)
  linalg.generic {
    indexing_maps = [affine_map<(i, j, k) -> (i, k)>,
                     affine_map<(i, j, k) -> (k, j)>,
                     affine_map<(i, j, k) -> (i, j)>],
    iterator_types = ["parallel", "parallel", "reduction"]
  } ins(%A, %W : memref<2x3xf32>, memref<3x4xf32>)
    outs(%C : memref<2x4xf32>) {
  ^bb0(%a: f32, %w: f32, %old: f32):
    %p = arith.mulf %a, %w : f32
    %sum = arith.addf %old, %p : f32
    linalg.yield %sum : f32
  }
  return
}
```

阅读顺序是：先看 `iterator_types` 有三个维度；再按 `ins`、`outs` 的顺序把三个映射分别配给 A、W、C；最后读 region。region 参数 `%a`、`%w`、`%old` 是**本次迭代选中的标量元素**，不是整个矩阵。`linalg.yield` 给出本次迭代的新输出元素。

这里没有显式写循环边界，因为形状和映射一起提供范围：A 第一维约束 i，W 第二维约束 j，A 第二维与 W 第一维共同约束 k。对于这种投影映射，恢复边界很直接。不要由此推广成“任意仿射映射和任意形状组合都能被 generic 接受”；结构化操作仍有可验证、可求迭代范围等约束。

若删去 `linalg.fill`，语义变为 `C_out = C_init + A*W`。C 原来不为零时，输出自然不是纯矩阵乘。**`outs` 既可能提供形状，也可能提供计算初值**；具体看 region 是否读取对应 block argument。

## 16.3 generic 与命名操作的关系

上面的乘加 region 和映射构成标准矩阵乘。可将整个 generic 换为：

```mlir
// 片段：沿用上一段的参数和零初始化。
linalg.matmul ins(%A, %W : memref<2x3xf32>, memref<3x4xf32>)
              outs(%C : memref<2x4xf32>)
```

命名操作既减少重复，也让专门的变换更容易识别运算。generic 则允许用统一接口描述不同计算。优化可以基于 `LinalgOp` 接口读取迭代类型、索引映射和 region，不必为每一个算子重新发明一套循环分析。

LLVM 18.1.8 中不要通过给命名 `linalg.matmul` 随意增加 `indexing_maps` 来改变其转置语义。本地版本的该命名操作有固定映射；需要转置命名变体或 generic。来源中的书籍版本与本地版本在这里存在差别。

## 16.4 转置、广播与滑窗其实是在改变访问

转置 B[j,i]=A[i,j]，A 为 2×3，B 为 3×2。若以输出坐标 `(j,i)` 遍历，那么读取 A 的映射必须交换坐标，写 B 的映射保持不变。下面采用 MemRef 形式，调用者必须提供有效的 A、B，且两者不能发生破坏尚未读取输入的重叠；最简单的前提是两块存储互不重叠：

```mlir
// 完整实验输入。
func.func @transpose(%A: memref<2x3xf32>, %B: memref<3x2xf32>) {
  linalg.generic {
    indexing_maps = [affine_map<(j, i) -> (i, j)>,
                     affine_map<(j, i) -> (j, i)>],
    iterator_types = ["parallel", "parallel"]
  } ins(%A : memref<2x3xf32>) outs(%B : memref<3x2xf32>) {
  ^bb0(%a: f32, %unused: f32):
    linalg.yield %a : f32
  }
  return
}
```

遍历 `(j,i)=(2,1)` 时，读取 A[1,2]，写入 B[2,1]。当前 MemRef 程序已经接收调用者提供的 B，并把转置结果写入它；这个写入可被调用者观察，不能因为消费者可以换一种读法就直接删除。这里也没有等待后续 Pass 再决定是否分配 B：存储已由函数参数提供。

若改用 Tensor 形式描述转置，其结果首先是不可变 SSA 值，后续融合与 bufferization 才有机会决定是否需要独立存储。比如消费者可以直接以交换后的索引映射读取 A，且没有其他用途要求保留转置结果，就可能避免独立物化。对已经采用 MemRef 的程序，也必须另行证明中间存储及其写入不可观察，才能做类似消除。索引映射表达的是元素对应关系，本身不授予删除可观察写入的权限。

广播也可以直接从映射理解。设一维 bias 长度 4，加到 C 的每一行：输入 C 用 `(i,j)->(i,j)`，bias 用 `(i,j)->(j)`，输出用 `(i,j)->(i,j)`。bias 映射不含 i，于是两行复用同一个 bias[j]。这里 i 仍是并行维度：**输入映射丢掉某一维不等于该维是归约**。必须检查输出是否在跨迭代累加。

一维滑窗可写成 `Y[i] += X[i+k] * K[k]`。输入映射 `(i,k)->(i+k)`、核映射 `(i,k)->(k)`、输出映射 `(i,k)->(i)`，迭代类型是 parallel、reduction。普通无填充且步长为 1 时，如果 X 长度 5、K 长度 3，则 i 只取 0、1、2，保证最大读取下标 `2+2=4`。LLVM 18 的迭代类型没有独立 `window` 枚举，滑窗由映射表达。一般卷积还涉及布局、stride、dilation、padding，不能只改名字就假装问题解决。

## 16.5 从张量语义理解 destination

缓冲区版本不产生 tensor 结果，因为它修改 C 指向的存储。张量版本则产生新 SSA 值：

```mlir
// 完整实验输入：%init 的每个元素都参与累加。
func.func @tensor_matmul(%A: tensor<2x3xf32>, %W: tensor<3x4xf32>,
                         %init: tensor<2x4xf32>) -> tensor<2x4xf32> {
  %r = linalg.matmul ins(%A, %W : tensor<2x3xf32>, tensor<3x4xf32>)
                     outs(%init : tensor<2x4xf32>) -> tensor<2x4xf32>
  return %r : tensor<2x4xf32>
}
```

`%init` 和 `%r` 在 IR 中是两个值。即使 bufferization 最终安全地让它们复用一块物理内存，也不改变张量层的值语义。若 `%init` 在运算之后还有用户要读取旧值，别名分析必须考虑它。第 13 章的冲突分析在这里正好接上。

另一个常见错误是将 `tensor.empty` 直接当作零矩阵。empty 只提供未指定的元素内容；需要纯矩阵乘时应显式 fill 为零，再把 fill 的结果作为 init。

## 16.6 降成循环后，哪些结构变得不显眼

保存第一个完整输入为 `matmul.mlir` 后可检查：

```sh
mlir-opt matmul.mlir --convert-linalg-to-affine-loops
mlir-opt matmul.mlir --convert-linalg-to-loops
```

这是两个独立实验，各自从原输入开始。前者产生 affine 循环，后者产生 scf 循环。去掉初始化循环后，核心逻辑为下列示意：

```text
for i in [0,2):
  for j in [0,4):
    for k in [0,3):
      a = load A[i,k]
      w = load W[k,j]
      old = load C[i,j]
      store old + a*w -> C[i,j]
```

现在矩阵乘的三个映射散落在 load/store 中，归约散落在重复读写 C 的行为中。信息仍能分析出来，但需要工作。因此，先在 Linalg 做结构化 tiling、fusion 或 vectorization，通常更容易表达意图；也可以选择降低到 Affine 后做内存依赖驱动的循环变换。它们是不同的入口，不是每个程序都必须经过的固定清单。

```mermaid
flowchart TD
  A["形状、索引映射、迭代类型、标量 region"] --> B["Linalg 结构化计算"]
  B --> C["保留结构：分块、融合、向量化"]
  B --> D["Affine 或 SCF 显式循环"]
  C --> D
  D --> E["显式 load、store、循环与归约依赖"]
```

## 16.7 自测与解析

**练习一：** 把 `(i,j,k)->(i,j)` 错写为输出映射 `(i,j,k)->(i,k)`，仅保持结果形状为 2×4，能否仍表示上述矩阵乘？

解析：不能。输出元素将随 k 改变而随 j 保持，已经改变哪些迭代合并；即使某个形状组合让它通过部分验证，也不是原来的数学运算。判断不能只看操作名或 verifier 成功，必须恢复一次迭代的读写位置。

**练习二：** 当 C_init[1,2]=10 时，第 16.1 节的最终值是多少？

解析：10+4×2+5×3+6×0=33。matmul 是带初值的乘加。对浮点数，后续改变归约顺序还要考虑舍入和所允许的算术变换，不能只依靠实数结合律。

**练习三：** bias 广播为什么没有 reduction？

解析：虽然不同 i 读取同一个 bias[j]，但分别写 C[i,j]。共享只读输入不造成对同一输出的累加。归约必须从完整读写与 region 语义判断。

## 16.8 真正融合两个 generic：先连接坐标，再连接 SSA

前面说“消费者直接读取原输入”时，隐藏了两个不同的计算。第一个计算决定消费者的一次迭代对应生产者的哪次迭代；第二个计算决定怎样把生产者 region 的值接进消费者 region。把它们分开，才能读懂融合实现中的仿射映射与 `IRMapping`。

先只增加一个难点：生产者转置，消费者把转置结果逐元素乘以一个矩阵。A 为 2×3，W 为 3×2，计算 `T[j,i]=A[i,j]`、`R[j,i]=T[j,i]*W[j,i]`。下面特意用 Tensor 形式：T 没有外部可观察的缓冲区写入，且唯一用户是第二个 generic。与 16.4 的 MemRef 函数不是同一副作用前提。

```mlir
// 完整实验输入：tensor 值语义，T 只有下游乘法一个用户。
func.func @transpose_then_scale(%A: tensor<2x3xf32>,
                                %W: tensor<3x2xf32>) -> tensor<3x2xf32> {
  %empty = tensor.empty() : tensor<3x2xf32>
  %T = linalg.generic {
    indexing_maps = [affine_map<(i,j) -> (i,j)>,
                     affine_map<(i,j) -> (j,i)>],
    iterator_types = ["parallel", "parallel"]
  } ins(%A : tensor<2x3xf32>) outs(%empty : tensor<3x2xf32>) {
  ^bb0(%a: f32, %unused: f32):
    linalg.yield %a : f32
  } -> tensor<3x2xf32>
  %R = linalg.generic {
    indexing_maps = [affine_map<(j,i) -> (j,i)>,
                     affine_map<(j,i) -> (j,i)>,
                     affine_map<(j,i) -> (j,i)>],
    iterator_types = ["parallel", "parallel"]
  } ins(%T, %W : tensor<3x2xf32>, tensor<3x2xf32>)
    outs(%empty : tensor<3x2xf32>) {
  ^bb0(%t: f32, %w: f32, %unused: f32):
    %p = arith.mulf %t, %w : f32
    linalg.yield %p : f32
  } -> tensor<3x2xf32>
  return %R : tensor<3x2xf32>
}
```

把输入保存为 `transpose-scale.mlir`，可用本地的 `mlir-opt transpose-scale.mlir --linalg-fuse-elementwise-ops` 检查结果。我们先不依赖工具，把融合后的 A 映射算出来。

令生产者迭代坐标为 p=(i,j)，消费者为 c=(j,i)。生产者输出映射 O(p)=(j,i)，消费者对 T 的输入映射 U(c)=c。消费者想要 T 的哪个元素，就要求 `O(p)=U(c)`，因此 `p=O⁻¹(U(c))`。生产者读取 A 的映射 I(p)=p，合起来得到：

\[
I_{fused}(c)=I\circ O^{-1}\circ U(c)=(i,j).
\]

在以 `(j,i)` 命名的消费者循环里，它就是 `(j,i)->(i,j)`。代入消费者坐标 (2,1)，先知道要 T[2,1]，再反求生产者坐标 (1,2)，最终读取 A[1,2]。不能直接把生产者原来的恒等输入 map 复制到新 generic，否则它会读取 A[2,1]，已经越界。

这一步只适用于存在相应可用逆映射和融合前提的情形。归约输出映射会丢掉 k，通常不能这样直接求逆；这也是逐元素融合算法不能无条件替代矩阵乘切片融合的原因。

接着连接 SSA。原生产者的 `%a` 来自 A，yield 直接返回它；原消费者的 `%t` 应绑定为这个 yield 值。融合后 region 的结构因此是：

```text
新 block arguments：a_new、w_new、unused_output
旧生产者 a        -> a_new
旧生产者 yield    -> a_new
旧消费者 t        -> a_new
旧消费者 w        -> w_new
克隆消费者 mulf   -> mulf a_new, w_new
新 yield           -> 新 mulf 结果
```

这是“值对应表”，与刚才计算坐标的 map 不是一回事。较复杂生产者如果先执行 addf 再 yield，融合需要先克隆 addf，登记它的新结果，再克隆使用这个结果的消费者 mulf，不能只把两个 region 文本拼起来。

本地输出的关键形态是一个 generic，输入 A、W，索引映射分别为交换、恒等，region 内只剩乘法。原 T 不再需要独立物化，但最终 R 的存储仍由后续 bufferization 等步骤决定。若把函数改成同时返回 T 和 R，融合必须保留 T 的语义：可能保留旧生产者，也可能构造保留结果的新操作，不能仅因一个消费者已经融合就删除 T 的其他 uses。

## 16.9 从结构信息到接口：变换如何不认识每个算子

假设要实现“读取全部输入和输出 map，给每个操作数计算一个 tile”的变换。若只支持 matmul，可以把 A、W、C 的规则写死；但 add、transpose、batch matmul 又会重复相似代码。结构化接口把共性暴露出来。

按这个顺序理解一个 `LinalgOp` 视图：先取得迭代器类型列表，知道有几个迭代维；再取得每个输入/输出的 indexing map；再通过 destination 的输入输出关系确定哪个张量结果对应哪个 outs；最后访问 region，知道每次迭代怎样结合元素。操作的 ODS、trait、interface 和 verifier 一起维持这些约定，不是任意带四个同名属性的未知操作都会自动成为可优化 Linalg 操作。

以 `(Tm,Tn,Tk)=(1,2,3)` 为例，对矩阵乘迭代块 `[ib,ib+1)×[jb,jb+2)×[0,3)` 应用三个 map，分别得到 A 的 1×3、W 的 3×2、C 的 1×2 切片。算法处理的是统一 map 和 range；named matmul 只让这些信息由已知语义直接提供。第 20 章的 Transform 分块结果将把这三个切片打印出来。

另一个出口是库调用。把 `linalg.matmul` 变成 `func.call` 之后，编译器仍需约定函数名称、参数布局和累加语义，且运行时要提供实现。`convert-linalg-to-std` 的历史名称不表示当前产生名为 std 的算术方言，也不是“找不到库就自动生成循环”的策略；选择库调用还是显式循环，是调用方设计流水线时必须做出的决定。

**继续自测：** 若生产者输出 map 为 `(i,j,k)->(i,j)`，想仅靠反转这个 map 得到唯一 k，会发生什么？答案是缺少信息：所有 k 都落在同一输出元素。此时需要归约语义和切片范围，不能继续套用 16.8 的置换逆映射推导。

## 来源与衔接

- [《深入理解 MLIR》第 9 章](../../insider-compiler/insider-compiler-ch9.md)：9.1 的结构化计算、destination、命名操作、索引映射与 lowering；保留其 LLVM 18 命名 matmul 的校订边界。
- [《MLIR 编译器》第 5 章](../../mlir-compiler/mlir-ch5.md)：5.1 的迭代域与访问关系，用来把映射和后面的依赖分析连起来。
- [Toy 第 5 章](../../toy/aiversion/05-progressive-lowering.md)：转置索引、张量到内存的语义区别。

本章新增统一的 2×3×4 手算、广播与归约反例，以及从标量 region 到显式循环的阅读顺序。下一章把这里的索引映射扩展成可以分析边界和依赖的整数约束。

---

[全书目录](../README.md) · [上一章](../part3-lowering/15-llvm-jit.md) · [下一章](17-affine.md)
