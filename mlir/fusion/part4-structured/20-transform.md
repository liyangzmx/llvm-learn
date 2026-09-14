# 第 20 章　Transform、PDL 与 IRDL：编译器也有自己的程序

前几章手动设计了分块、融合和向量化。若每换一个块大小就重新编译 C++ Pass，试验成本会很高。MLIR 可以把部分变换策略本身表达为 IR。但“用 IR 写编译器”包含不同层次：Transform 安排对哪些目标做哪些变换，PDL 描述匹配重写模式，IRDL 描述什么 IR 结构才合法。它们不能互相替代。

## 20.1 先分清正在执行哪个程序

原程序中 `linalg.matmul` 的目标是计算矩阵乘；Transform 程序的目标是修改这个 matmul 的表示。解释器执行 Transform 时，通常是在编译阶段改写 payload IR，还没有运行矩阵乘。

```mermaid
flowchart TD
  S["Transform IR：匹配、分块、向量化"] --> I["transform-interpreter"]
  P["Payload IR：linalg.matmul"] --> I
  I --> Q["新的 Payload IR：循环与分块 matmul"]
  Q --> C["继续编译并运行矩阵乘"]
```

可以把 payload 看成被编辑的文档，Transform 是编辑指令。两者都使用 SSA 和 Operation 等设施，但一个 SSA 值可能是矩阵，另一个则是“若干待修改操作的句柄”。类型不同，含义也不同。

Pass 也可以只选择某个操作；Transform 的优势不是“Pass 只能全局运行”，而是把目标选择、参数和编排顺序显式暴露为可组合的程序。

## 20.2 一个能观察输出的分块策略

以下完整输入经本地 LLVM 18.1.8 的 `mlir-opt --transform-interpreter` 执行。它沿用矩阵乘加语义，C 的原始内容参与累加；没有把它假定为零矩阵。

```mlir
module attributes {transform.with_named_sequence} {
  func.func @mm(%A: memref<2x3xf32>, %W: memref<3x4xf32>,
                %C: memref<2x4xf32>) {
    linalg.matmul ins(%A, %W : memref<2x3xf32>, memref<3x4xf32>)
                  outs(%C : memref<2x4xf32>)
    return
  }
  transform.named_sequence @__transform_main(
      %root: !transform.any_op {transform.readonly}) {
    %m = transform.structured.match ops{["linalg.matmul"]} in %root
      : (!transform.any_op) -> !transform.any_op
    %tiled, %loops:2 = transform.structured.tile_using_for %m[1, 2, 0]
      : (!transform.any_op) -> (!transform.any_op, !transform.any_op, !transform.any_op)
    transform.yield
  }
}
```

保存为 `transform-matmul.mlir` 后运行：

```sh
mlir-opt transform-matmul.mlir --transform-interpreter
```

第一步，入口 root 关联解释器选定的 payload 根。第二步，match 在其范围内查找 matmul，返回操作句柄 `%m`；句柄可能关联多个操作，不能因为写成一个 SSA 名就假定只有一个目标。第三步，tile_using_for 对目标执行分块。

`[1,2,0]` 对应 i、j、k：i 块长 1，j 块长 2，k 的 0 表示不对该维分块，不是创建步长为 0 的循环。因而返回两层循环句柄 `%loops#0`、`%loops#1`，以及新的分块 matmul 句柄 `%tiled`。

本地得到的 payload 骨架是：

```text
for ib = 0,1:
  for jb = 0,2:
    A_tile = A[ib:ib+1, 0:3]
    W_tile = W[0:3, jb:jb+2]
    C_tile = C[ib:ib+1, jb:jb+2]
    matmul A_tile, W_tile into C_tile
```

例如 `(ib,jb)=(1,2)`，子矩阵形状依次为 1×3、3×2、1×2，计算 C[1,2] 和 C[1,3]。输出使用 `memref.subview`，它们是原内存的视图，不是自动复制出的新缓冲区。W 子视图行步幅仍为 4，不能因为逻辑形状是 3×2 就当作连续行步幅 2。

## 20.3 句柄消费为什么不是普通 SSA 值复制

设 `%m` 和另一个句柄 `%alias` 指向同一个 payload matmul。分块可能替换、删除或重构原操作。如果后续继续使用 `%alias`，它指向的对象可能不再可用。Transform 的副作用协议让解释器追踪这种失效。

阅读变换操作时，需要区分：读取句柄关联、消费输入句柄、产生结果句柄、读取或修改 payload。消费句柄可能使其他指向同一目标及其嵌套对象的句柄失效；并不等于它必然删除了目标操作。一个 Pass 可能只大幅改变目标内部结构，也需要让旧关联失效并返回新句柄。

因此，分块后安排下一步时应使用 `%tiled` 等返回值，并遵守对应操作的消费约定，而不是把 `%m` 当作永远稳定的“操作 ID”。`transform.readonly` 等标记描述句柄使用协议，不是说负载程序的数据永远只读。

把错误类比到普通程序：保存了容器内部元素的引用，然后容器被重建，旧引用不再可靠。Transform 在编译器 IR 层明确管理这种关系，避免把悬空关联隐藏在策略脚本中。

## 20.4 匹配失败、变换失败与回滚的边界

假设策略要求恰好一个 matmul，但实际匹配到两个；或者目标类型不支持某种向量化。Transform 可以报告可静默失败，由外围序列选择传播或抑制。确定失败则表示当前解释不能正常继续。

**可静默失败不自动保证回滚。** 若一个自定义变换先改了一半 payload 才报告失败，能否恢复取决于它和外围机制的实现。不能把“试策略 A，失败再试 B”当成不需要考虑副作用的事务。

开发变换时，尽量先检查形状、目标种类和前置条件，再进行修改；按接口正确声明句柄消费与 payload 效果；失败时给出足够的目标位置和原因。这接上第 7 章 PatternRewriter 的纪律：匹配前提不成立与已经破坏 IR 的错误是不同性质。

## 20.5 PDL 描述一条模式，不替你证明等价

第 7 章使用 C++/DRR 消除双重转置。PDL 的思路也是描述一个目标子图、约束和替换，只是模式自身也是 IR。

以下是完整的模式定义输入，可用于解析与 PDL 转换实验；`fusion_demo.identity` 是假定具有恒等且无副作用语义的示意操作。本章没有注册这个业务方言，也没有声称该模式已经在真实 payload 上应用。

```mlir
pdl.pattern : benefit(1) {
  %t = pdl.type
  %x = pdl.operand : %t
  %op = pdl.operation "fusion_demo.identity"(%x : !pdl.value)
    -> (%t : !pdl.type)
  pdl.rewrite %op {
    pdl.replace %op with (%x : !pdl.value)
  }
}
```

`%t` 是一个类型约束，输入和结果重复使用它，要求类型相同。`%x` 表示待匹配的输入值。`%op` 表示某个具有该名称、操作数和结果类型的操作。rewrite 用 x 替换结果。

若操作名字虽然叫 identity，却还记录日志或修改内存，删除它仍然不正确。类型相等只解决 replacement 的结构要求，不解决可观察副作用。benefit(1) 也只是模式选择的优先信息，不能理解成“性能提高 1 分”。

PDL 可以调用已注册的 native constraint/rewrite，在声明式结构之外补充 C++ 检查。PDLL 则是一种更便于人工编写模式的语言，经工具生成 PDL；它不是另一个 payload 方言。

## 20.6 pdl_interp 为什么是另一层 lowering

多个 PDL 模式可能都先检查操作名、结果数或类型。分别执行会重复检查；降低为匹配控制流后，可以共享判定结构。`pdl_interp` 表达较低层的匹配器与重写器操作，冻结模式集时可进一步形成内部解释器字节码。

```mermaid
flowchart LR
  A["PDLL 模式源文件"] --> B["PDL 模式 IR"]
  B --> C["pdl_interp 判定与重写控制流"]
  C --> D["模式解释器字节码"]
  D --> E["驱动器在 Payload 上尝试模式"]
```

这里生成的是“如何找模式、如何改写”的程序，不是矩阵乘的机器码。它的字节码也不同于用于存储一般 MLIR 模块的字节码文件格式。原书提到的性能比例属于特定评测，不是任意模式改成 PDL 就能获得的保证。

Transform 和 PDL 因而可以配合：Transform 安排在哪个 payload 范围、何时运行某类变换；模式描述局部匹配重写；具体解释器/驱动器负责应用。这也不意味着只要写了 PDL 文件，标准 canonicalizer 就会自动加载它，仍需相应模式集和调用方接入。

## 20.7 IRDL 定义的是“什么操作可以存在”

ODS 用 TableGen 在构建期生成 C++ 定义；IRDL 将部分方言结构约束写成 IR，可由加载器动态注册。它解决的是操作、类型、属性的定义与验证，不负责自动提供数学实现或 lowering。

下面是来源适配到 LLVM 18 的完整 IRDL 定义：

```mlir
irdl.dialect @cmath {
  irdl.type @complex {
    %f32 = irdl.is f32
    %f64 = irdl.is f64
    %elem = irdl.any_of(%f32, %f64)
    irdl.parameters(%elem)
  }
  irdl.operation @mul {
    %f32 = irdl.is f32
    %f64 = irdl.is f64
    %elem = irdl.any_of(%f32, %f64)
    %complex = irdl.parametric @complex<%elem>
    irdl.operands(%complex, %complex)
    irdl.results(%complex)
  }
}
```

类型 complex 的参数允许 f32 或 f64。mul 三处重复使用同一个 `%complex` 约束，所以两输入和结果必须绑定成**同一个具体类型**。它不允许第一输入 complex<f32>、第二输入 complex<f64>，再随便选一个结果类型。

分清三个步骤：解析这份定义；由加载器把定义注册到 Context；使用动态方言解析/验证 payload。第一步成功不能当作后两步已成功，更不能当作运行复数乘法已成功。本章只验证定义的解析。

## 20.8 约束选择为什么可能需要谨慎

设一个概念约束：输入是 `T` 或 `vector<T>`，结果是 T。输入 `vector<4xf32>`、结果 f32。

若先选择“输入就是 T”，T 绑定为 vector<4xf32>，随后与结果 f32 冲突；若选择“输入是 vector<T>”，T 绑定为 f32，就满足。这种有重叠的选择在一般约束求解器中可能需要回溯。

LLVM 18 的 IRDL 动态加载器限制某些重叠 any_of 形式，并不是无条件提供通用回溯。`irdl.c_pred` 也不能理解成运行时执行任意 C++ 字符串：包含这类约束的定义不适用于本地运行时加载。语言能够描述、加载器支持、验证成功，是不同问题。

## 20.9 练习与解析

**练习一：** `%m` 匹配了两个 matmul，`!transform.any_op` 的单个 SSA 值是否证明目标只有一个？

解析：否。句柄可关联一组操作，某些变换会逐个应用，某些要求更严格的数量约束。必须读目标操作的契约。

**练习二：** PDL 输入和结果类型相同，能否总是用输入替换结果？

解析：不能。加一、转置、有副作用的记录操作都可能输入输出同型而不可删除。模式作者必须证明业务语义。

**练习三：** IRDL 接受了某个复数乘操作，能否直接导出成 LLVM IR？

解析：不能。验证只说明结构与类型约束满足；仍需语义实现、重写/转换模式和目标合法化。

## 20.10 模式描述操作什么时候真正生效

看到 `transform.apply_patterns.canonicalization`，容易以为它自己立刻遍历 payload 并执行归一化。它实际上描述应加入的模式，外层 `transform.apply_patterns` 才负责建立模式集并驱动应用。用一个实际例子区分“提供规则”和“执行规则”。

```mlir
module attributes {transform.with_named_sequence} {
  func.func @first(%x: i32) -> i32 {
    %z = arith.constant 0 : i32
    %r = arith.addi %x, %z : i32
    return %r : i32
  }
  func.func @second(%x: i32) -> i32 {
    %z = arith.constant 0 : i32
    %r = arith.addi %x, %z : i32
    return %r : i32
  }
  transform.named_sequence @__transform_main(
      %root: !transform.any_op {transform.readonly}) {
    %functions = transform.structured.match ops{["func.func"]} in %root
      : (!transform.any_op) -> !transform.any_op
    transform.apply_patterns to %functions {
      transform.apply_patterns.canonicalization
    } : !transform.any_op
    transform.apply_cse to %functions : !transform.any_op
    transform.yield
  }
}
```

保存为 `apply-patterns.mlir`，运行 `mlir-opt apply-patterns.mlir --transform-interpreter`。本地输出中两个函数都直接 return 参数。解释器状态可以逐步写成：

| 步骤 | Transform 状态 | Payload 状态 |
|---|---|---|
| 入口 | root 关联 payload 根 | 两个函数均有 constant 与 addi |
| match | functions 关联 first、second 两个操作 | 尚未修改 |
| 构造模式集 | 从 descriptor 收集 canonicalization 模式 | 尚未因“声明模式”独立修改 |
| apply_patterns | 对两个关联目标运行驱动 | addi x,0 折叠；无用零常量清理 |
| apply_cse | 在相应范围再做 CSE | 本例已经没有可合并计算 |

`%functions` 一次关联两个目标；既不是先把两个函数合并，也不是给两个目标各产生一份数学数据。我们没有要求 split_handle，原因是这个调用已经能处理其目标列表。若后续步骤要求恰好一个目标，就需要明确选择、拆分或逐个遍历。

这里 CSE 没有额外删东西，这也是有意义的输出：前一步已经完成全部简化，不应为了“每个 Pass 都有成果”而错误归因。反过来，如果只把 descriptor 放在文件里，不通过接受它的执行操作接入，它不会自动改写 payload。

## 20.11 自定义 Transform 操作的四个接口边界

假设要添加一个策略：对选中的 matmul 按 [1,2,0] 分块，再将返回的分块操作交给后续策略。与其立刻抄一段几十行 C++，先明确输入、状态变化和输出。

输入是操作句柄，不是 A/W 张量值；state 根据句柄查到 payload 操作列表。检查每个目标是否属于支持的 Linalg 操作、迭代维是否符合预期、tile sizes 是否满足要求。通过检查后，rewriter 调用实际分块算法修改 payload，最后把新操作及循环关联放入 results。

用伪代码表达核心协议如下；这是接口流程说明，不是可独立编译的扩展实现：

```text
apply(rewriter, results, state):
  targets = state.getPayloadOps(inputHandle)
  inspect all supported targets and transformation preconditions
  for each selected target:
    tileResult = runTheTilingAlgorithm(rewriter, target, sizes)
    collect tileResult.tiledOperations and tileResult.loops
  associate transform output handles with collected payload objects
  return diagnosed success or failure
```

这里有四个不同边界。

第一，`TransformOpInterface::apply` 定义解释器如何调用变换。它不提供你的 tiling 数学正确性；具体算法仍需遵守依赖和边界。

第二，句柄类型接口检查关联对象是否满足类型约束。`!transform.any_op` 允许一般操作，若自定义更窄的句柄类型，可以在关联建立时拒绝不合适目标。它验证的是操作列表，不是矩阵里每个元素。

第三，副作用接口告诉解释器哪些句柄被读、被消费，哪些新关联被产生，以及 payload 是否被修改。若原操作可能替换，就必须遵守消费协议，不能只实现 apply 而让旧别名句柄继续看似有效。

第四，注册通过 `TransformDialectExtension` 把操作与所需方言接入 Context。未注册通常首先表现为未知操作/缺少接口，和“分块前提不成立”是两种不同错误。以 IRDL 的变换扩展为例，扩展的是 Transform 方言，并声明依赖 IRDL，不是把策略操作随意塞到 IRDL 的定义命名空间。

`TransformEachOpTrait` 可以复用逐目标调用与汇总的框架，`FunctionalStyleTransformOpTrait` 可以复用某类消费输入、产生结果及修改 payload 的效果声明；这些 trait 节省样板代码，却不会自动推断算法在半途失败时怎样恢复。

## 20.12 IRDL 共享约束是一张绑定表

20.7 的 complex 定义已经给出同一个 `%complex` 被两次 operands 和一次 results 共用。现在把验证过程按输入顺序展开。设第一个操作数类型为 complex<f32>，第二个为 complex<f64>，结果为 complex<f32>。

```text
开始：elem、complex 尚未绑定
读第一个输入：匹配 complex；参数满足 f32/f64 分支，绑定 elem=f32
               绑定 complex=complex<f32>
读第二个输入：要求复用已绑定 complex<f32>
               实际为 complex<f64>，约束失败
结果：不能因为两个输入分别落在允许集合中就接受
```

若第二个也是 complex<f32>，结果却为 complex<f64>，失败发生在结果检查。若三个都是 complex<f64>，绑定选择 f64 分支后全部成立。

这解释了为何“重复使用一个 SSA 约束”比“分别写三个独立的 any_of<f32,f64>”更强：前者表达共同选择，后者只能说明各自属于允许集合。约束系统不仅有类型集合，还有绑定之间的相等关系。

PDL 中输入和输出共用 `%t` 也有类似的匹配约束作用，但发生场景不同：PDL 在现有 payload 中寻找可重写子图；IRDL 在定义新操作的结构合法性。Transform 的句柄则关联编译器对象，不能把三者的 SSA 名当作同一层的业务变量。

## 来源与衔接

- [《深入理解 MLIR》第 12 章](../../insider-compiler/insider-compiler-ch12.md)：Transform 的句柄与失败、PDL/PDLL/pdl_interp、IRDL 定义及加载边界。
- [Toy 第 3 章](../../toy/aiversion/03-rewriting.md)：局部重写的类型、共享使用和语义约束，用来解释声明式模式并不免除正确性证明。
- [《深入理解 MLIR》第 9 章](../../insider-compiler/insider-compiler-ch9.md)：Linalg 分块作为策略的实际负载。

新增的 matmul Transform 实验把“选择目标→分块→返回句柄”落实为本地执行结果；PDL 与 IRDL 例子只作结构验证，不把加载与业务执行混为一谈。

---

[全书目录](../README.md) · [上一章](19-vector.md) · [下一章](../part5-targets/21-gpu.md)
