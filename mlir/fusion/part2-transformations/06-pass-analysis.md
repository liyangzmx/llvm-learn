# 第 6 章 Pass 与分析：谁安排变换，谁保存推理结果

一个操作实现了形状推断接口，并不意味着框架会自动调用它。一条重写规则编译进程序，也不意味着它会运行。Pass 提供变换入口，PassManager 按结构与顺序组织它们；分析管理器则负责按需计算可供变换使用的信息。

## 6.1 从三步编译计划推导流水线

Toy 需要先把泛型函数展开到已知形状的调用点，再传播形状，最后消除多余 cast 与重复计算。因此计划是：Module 上 Inliner → 每个 toy.func 上 ShapeInference → Canonicalizer → CSE。

为什么内联放模块层？它要看调用者、被调用者和模块符号，处理范围跨函数。为什么形状推断放函数层？教学算法只沿当前函数的数据依赖传播。选择 Pass 锚点，就是选择它有权处理的结构范围，不是给命令行加一个分类标签。

```mermaid
flowchart TD
  M["builtin.module：顶层流水线"] --> I["Inliner：处理调用图"]
  I --> F["嵌套 toy.func 流水线"]
  F --> S["ShapeInference"]
  S --> C["Canonicalizer"]
  C --> E["CSE"]
```

如果存在 f、g 两个独立函数，嵌套流水线允许对每个函数依次完成 S、C、E；不要默认先给所有函数做 S，再给所有函数做 C。也不要依赖日志中 f 一定先于 g，因为可启用并行执行。

## 6.2 一个可观察的标准工具实验

保存以下完整输入为 `$TOY_LAB/pass.mlir`：

```mlir
module {
  func.func @same(%x: i32) -> i32 {
    %zero = arith.constant 0 : i32
    %a = arith.addi %x, %zero : i32
    return %a : i32
  }
}
```

```bash
"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/pass.mlir" \
  '-pass-pipeline=builtin.module(func.func(canonicalize,cse))' \
  > "$TOY_LAB/pass-after.mlir"
```

从数学和整数操作语义预期 `%x + 0` 可折叠为 `%x`，零常量若无其他使用也可清除。这里的 pass pipeline 有三层括号含义：最外层指定模块锚点，中间指定嵌套函数，最里面是该函数上的顺序。`mlir-opt` 并不根据文件名替你挑选优化方案。

把 pass 改成只支持另一种操作锚点时，应该检查调度约束，而不是认为框架会逐条跳过不适用 Pass。通用流水线只有其中所有 Pass 都支持某类操作时才能在该类上调度；指定锚点却不满足要求，会准备或运行失败。

## 6.3 Pass 的四个连接点

实现 `runOnOperation()` 执行变换；工厂创建实例；注册让工具能按名字构造；流水线真正调度执行。用 TableGen 定义 Pass 时，声明项可生成基类、选项和统计成员，但不会代写具体算法。dependentDialects 声明可能新建实体所需的方言，让框架在执行前加载；它不是允许使用方言的白名单。

使用 `signalPassFailure()` 表示当前 Pass 无法完成任务。一个局部 pattern 匹配不到只是普通候选失败，不应每次都提升为 Pass 失败。第 7 章会继续区分规则、驱动器与 Pass 的成功条件。

## 6.4 工具入口到运行入口的实际连接

根据 `mlir-compiler` 第 2 章的 `MlirOptMain` 讲解，可把一个命令拆成下面的调用关系：

```mermaid
flowchart TD
  M["MlirOptMain：选项与输入输出"] --> S["splitAndProcessBuffer：按需分割测试输入"]
  S --> P["processBuffer：SourceMgr 与 Context"]
  P --> A["performActions"]
  A --> R["parseSourceFileForTool：构造 IR"]
  R --> C["setupPassPipeline：按名称查询注册表并构造 Pass"]
  C --> E["PassManager.run：执行流水线"]
  E --> O["打印最终 IR"]
```

`--split-input-file` 才启用 `// -----` 测试片段分割；它不是把一个大程序切成独立函数优化。每个片段走自己的处理流程。SourceMgr 管输入缓冲区与诊断，Context 管共享 IR 元数据；两者不是同一个对象。

注册表中的 builder 回调创建实际 Pass 实例并解析选项。登记信息与运行实例分开，所以“工具帮助里有一个名字”只证明注册存在；观察 IR 是否改变，还须确认流水线实际添加并执行它。源代码阅读时先找到 performActions，再区分解析与运行两个先后步骤，不要误画成解析函数调用 PassManager.run。

## 6.5 分析与分析管理

与变换过程相仿，分析同样是一个关键概念。它在概念层面与变换过程类似，不同之处在于分析仅计算特定操作的相关信息，并不对其进行修改。

在 MLIR 中，分析并非 Pass，而是独立的类。这些分析类按需延迟计算，并对结果进行缓存，以避免不必要的重新计算。也就是说，在 MLIR 中进行分析时，需先定义一个分析类，用于描述分析过程与分析结果。在变换 Pass 中，通过 `getAnalysis<AnalysisT>()` 等接口请求分析，由管理器按需构造分析对象并调用分析过程。为方便使用，MLIR 引入了 AnalysisManager，专门负责管理分析对象。

在 MLIR 中，分析操作有明确限制，即不得对操作进行修改。当前，MLIR 框架构造分析对象的方式有两种：一是使用单一的参数 `Operation *`；二是使用参数组 `(Operation *, AnalysisManager &)`。其中，AnalysisManager 参数用于查询分析依赖。针对具体操作类型查询分析时，也支持以该操作的 C++ 包装类型作为构造参数。

此外，分析类可能会提供额外的钩子函数，以控制各类行为。例如，钩子函数 `bool isInvalidated(const AnalysisManager::PreservedAnalyses &)` 用于判断某项分析是否失效。若该分析应被视为失效，`isInvalidated()` 函数将返回 `true`。这一机制使得即使分析结果未被显式标记为保留，系统也能够按照分析自己定义的规则处理失效情况。在实际使用中，可以依据其他属性或其他分析的保留状态，动态决定当前分析的保存或失效状态。特别地，当一个分析依赖于另一个分析的结果时，那么它必须检查所依赖的分析是否仍然有效。

分析管理主要提供两种结果处理方式：查询分析结果与保存分析结果。

查询分析结果对应的 API 主要如下。

- **`getAnalysis`**：对当前操作进行分析，若有必要则构建分析对象，一般在构建分析对象的过程中会同步进行分析。
- **`getCachedAnalysis`**：获取当前操作已有的分析结果。
- **`getCachedParentAnalysis`**：获取给定父操作（祖先操作）已有的分析结果，不会触发重新计算；调用者需注意父分析可能已经过时。
- **`getCachedChildAnalysis`**：获取给定子操作已有的分析结果。
- **`getChildAnalysis`**：获取给定子操作的分析结果，若有必要则构建分析对象。

保存分析结果是指通过分析查询 API 获取结果后，将其缓存起来供后续使用，这样做是为了避免再次使用时进行不必要的计算。然而，为防止使用过时的分析结果，框架在每个 Pass 执行后依据该 Pass 声明保留的分析集合执行失效处理；没有显式保留、且没有自定义失效规则判定为有效的分析，默认会被清除。因此，若需要在后续 Pass 中复用仍然有效的分析结果，必须在当前 Pass 中明确标记出需要保留的分析项。相关 API 说明如下。

- **`markAllAnalysesPreserved`**：用于声明保留所有分析结果。
- **`markAnalysesPreserved`**：声明保留指定类型的分析结果。

> 校订注：原书称分析结果“经过一次使用后都被默认无效”，失效时点不准确。在同一次 Pass 执行中，重复查询通常返回缓存；但若 Pass 自己修改了 IR，也不能假设已缓存的分析自动更新。保留标记表示开发者确认结果仍然有效，不会重新计算或修复分析结果。[校订依据](../../insider-compiler/issues/ch5.md#ch5-analysis-model)

## 6.6 手算分析缓存何时失效

设分析 A 统计函数中的加法操作数量，初始有 3 个。Pass P 第一次请求 A，分析器遍历计算 3；同一 Pass 再请求 A，可复用缓存。随后 P 删除一个加法，却继续读旧分析，仍可能得到 3：管理器不会理解任意 IR 修改并自动修正统计。

当 P 结束，默认失效规则会处理未保留分析。下一个 Pass Q 请求 A，重算得到 2。若 P 错误调用 `markAllAnalysesPreserved()`，Q 可能读到旧的 3。保留声明是“我证明仍有效”，不是“请把它更新成有效”。

再设分析 B 依赖 A。只宣称 B 自己的表示没改也不够，还要检查 A 的有效性；否则 B 包装了一份过期结论。分析类的 `isInvalidated` 可以表达这种依赖。

## 6.7 并行不是给 Pass 外面套线程

函数 Pass 不应检查正在被其他线程修改的兄弟函数，也不能跨调用缓存“上一个处理函数”的可变状态。框架可能克隆 Pass、以不同顺序调度，因此同一个实例不保证看过所有函数。

需要修改两个函数时，应把变换放到拥有它们的上层操作，如 Module；不要为绕开限制用全局静态变量或偷偷修改父块。可以读取允许的祖先信息并使用适合的缓存接口，但需了解缓存可能过期的边界。重写器辅助 API 也不会扩大 Pass 合法修改范围。

### 标准插桩

Pass 插桩是 MLIR 框架中一项极为有用的功能。MLIR 社区提供了三个基于 Pass 插桩的实用实现，分别为时间统计、IR 打印以及 Pass 失败捕获与重放机制。

#### 时间统计

实际应用中常常存在统计 Pass 执行时间的需求。为此，MLIR 框架在 PassManager 类中提供了一个名为 `enableTiming()` 的函数，使开发者能够统计 Pass 的执行信息。例如，`mlir-opt` 工具便利用此函数实现了 Pass 信息统计功能。在使用时，只需给 `mlir-opt` 传递参数 `-mlir-timing` 即可。这一功能是基于 Pass 插桩功能实现的，通过定义继承自 PassInstrumentation 的 PassTiming 类，并在其中实现相应的钩子函数。具体来说，在 `runBefore*` 这类钩子函数中记录起始时间，在 `runAfter*` 这类钩子函数中获取结束时间。这样，当 PassManager 运行结束后，便可输出 Pass 的执行时间统计报告。

需要注意的是，Pass 执行信息在串行执行和并行执行时的输出有所不同。读者若想深入了解时间统计的具体格式和含义，可参考官网相关内容（本地对应文档为 `/opt/llvm-project/mlir/docs/PassManagement.md` 的 Pass Timing 部分）。

#### IR 打印

IR 打印同样基于 Pass 插桩功能实现，具体方式是定义继承自 PassInstrumentation 的 IRPrinterInstrumentation 类，通过实现 `runBeforePass()`、`runAfterPass()`、`runAfterPassFailed()` 等函数来截获执行的操作，并输出对应的 IR 内容。基于这一 Pass 插桩机制，MLIR 框架实现了与 LLVM 类似的 IR 输出功能。

为方便读者聚焦于所关注的 IR 部分，MLIR 社区提供了一系列参数来控制 IR 打印的范围。常见的命令参数如下。

- **`mlir-print-ir-before`**：在指定 Pass 运行之前打印 IR。

- **`mlir-print-ir-before-all`**：在每个 Pass 运行之前都打印 IR。
- **`mlir-print-ir-after`**：在指定 Pass 运行之后打印 IR。
- **`mlir-print-ir-after-all`**：在每个 Pass 运行之后都打印 IR。
- **`mlir-print-ir-after-change`**：若 Pass 改变了 IR，则在 Pass 执行后打印 IR。该选项需与 `mlir-print-ir-after` 或者 `mlir-print-ir-after-all` 配合使用。
- **`mlir-print-ir-after-failure`**：在 Pass 执行失败后打印 IR，用于分析 Pass 执行失败的原因。
- **`mlir-print-ir-module-scope`**：将当前操作所处的顶层操作整体打印出来。使用该参数时需要禁用 Pass 并发执行，即设置 `mlir-disable-threading`。

#### Pass 失败捕获与重放机制

Pass 执行过程中极有可能出现错误。想要精准定位错误的具体位置难度极大。这是由于编译系统的输入通常包含大量操作，并且在编译过程中会运用多种 Pass 组合方式。一旦在编译过程中有某一个 Pass 执行失败，要准确找出究竟是哪个 Pass 在处理什么操作时出错，往往十分困难。为此，MLIR 框架提供了 Pass 失败捕获机制与重放机制。

失败捕获机制的实现原理相对简单，它同样是基于 Pass 的插桩机制达成的。该机制通过定义继承自 PassInstrumentation 的 CrashReproducerInstrumentation 类，并实现 `runBeforePass()`、`runAfterPass()`、`runAfterPassFailed()` 函数来截获执行的操作。当 Pass 执行失败时，系统会调用 `runAfterPassFailed()` 函数，将 Pass 执行失败的信息记录下来。为了精确记录 Pass 执行失败的信息，还需记录 Pass 执行的上下文信息。因此，失败捕获机制还会实现 Pass 插桩中的 `runBeforePass()` 和 `runAfterPass()` 函数。`runBeforePass()` 函数会记录相关上下文信息，主要涵盖即将执行的 Pass 以及对应的操作；当 Pass 成功运行时，`runAfterPass()` 函数会删除该上下文信息。

捕获回放机制则用于在 Pass 执行失败时，将操作以及 Pass Pipeline 执行情况记录下来。在 Pass 执行过程中，可以使用不同参数来控制信息记录范围。例如，使用 `mlir-pass-pipeline-crash-reproducer=<文件名>` 可记录完整 Pass Pipeline 及用于重放的输入 IR，而额外启用 `mlir-pass-pipeline-local-reproducer` 则仅记录失败前最后一段局部 Pass Pipeline 及其输入。`mlir-pass-pipeline-local-reproducer` 要求 Pass 执行不能并行进行（可通过参数 `mlir-disable-threading` 进行设置），原因在于并行执行时，最新记录的 Pass 上下文信息可能与失败 Pass 的信息不一致；完整流水线的 crash reproducer 则支持 Pass 并发执行。

一个捕获回放机制的示例如来源清单 5-17 所示。为记录 Pass 执行失败的信息，在 Pass 执行时需传递参数 `mlir-pass-pipeline-crash-reproducer=<文件名>`。

**来源清单 5-17 捕获回放机制的示例**

```mlir
// 通过失败捕获机制得到的两个 func 操作 IR。
func.func @foo() {
  %0 = arith.constant 0 : i32
  return
}
func.func @bar() {
  return
}
// 以下为回放配置，使用 --run-reproducer 可以重新执行记录的流水线。
{-#
  external_resources: {
    mlir_reproducer: {
      verify_each: true,
      pipeline: "builtin.module(func.func(cse,canonicalize{max-iterations=1 max-num-rewrites=-1 region-simplify=false top-down=false}))",
      disable_threading: true
    }
  }
#-}
```

同时，MLIR 社区还提供了重放机制。例如，在 `mlir-opt` 工具中，通过参数 `-run-reproducer` 可以重新运行指定的操作和 Pass Pipeline。该功能的实现相对简便，只需从 `mlir_reproducer` 资源中获取 Pass Pipeline 等信息，然后针对相应的操作执行 Pass 即可。

> 校订注：该代码展示重放文件格式，不保证仅凭这两个简单函数就能重现失败；来源教材记录 LLVM 18.1.8 执行该示例成功，未使用的常量被删除。原书的选项按本地工具保留为 `region-simplify=false`，其他版本应以对应工具接受的选项为准。[实测及版本边界](../../insider-compiler/issues/ch5.md#ch5-reproducer)

## 6.8 看第一处变化，而不是只看最终失败

```bash
"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/pass.mlir" \
  '-pass-pipeline=builtin.module(func.func(canonicalize,cse))' \
  -mlir-disable-threading -mlir-print-ir-after-all \
  > "$TOY_LAB/pass-result.mlir" 2> "$TOY_LAB/pass-trace.log"
```

正常结果与跟踪日志分开保存。寻找第一个不满足预期的 Pass 输出：若进入 shape pass 前仍有调用，先查内联；若 lowering 前仍有无秩，先查形状阶段。最终 conversion failure 往往只是更早遗漏的症状。

标准 `mlir-opt` 的处理链是注册方言和 Pass、建立 Context、解析输入、构造指定流水线、运行、打印；`mlir-translate` 的职责是表示翻译，不是第二个默认优化器。把两者各自输入输出写在纸上，可以避免把 LLVM 方言和 LLVM IR 文件送错工具。

## 6.9 练习与解析

**1. 在文件里定义一个 Pass 类，为什么命令行提示未知 Pass？** 实现、链接、注册、调度是四步。类存在不足以让工具知道如何按名字创建它。

**2. 只改了一处操作属性，能保留所有分析吗？** 不能仅凭改动小判断。属性可能改变内存效果、控制流或布局；需要逐个判断分析依赖的事实是否不变。

**3. 为什么一次纯分析请求可能触发多次插桩回调？** 分析 A 可以依赖 B，管理器按需计算 B，再完成 A；回调可形成嵌套，不是工具把同一分析无理由重复运行。

**4. 关闭多线程能让越界修改的 Pass 变正确吗？** 可能暂时隐藏竞态，但不满足 Pass 契约。应选择正确锚点与状态组织，不把调试选项当设计修复。

## 6.10 两类“注册”不能放进同一张脑图

前面讲 DialectRegistry 和 Context，再看到 registerPass 很容易认为 Pass 名字也保存在 Context 内。基准中二者职责不同：方言注册信息随工具提供给 Context，用于加载 IR 的语义；文本 Pass 与 Pipeline 的名字注册在进程级注册表中，用于按名字构造变换。

| 对象 | 查找的键 | 查到后做什么 |
|---|---|---|
| 方言注册器/Context | 方言命名空间、类型标识等 | 加载方言，提供操作/类型/属性能力 |
| Pass 名字注册表 | 文本 Pass 名字 | 调用工厂创建 Pass 实例 |
| Pipeline 名字注册表 | 文本 Pipeline 名字 | 调用构造回调，向管理器加入一组 Pass |
| 当前 PassManager | 已构造的 Pass 实例与嵌套管理器 | 真正执行流水线 |

这张表解释了两个看似相反的现象。工具认识一个方言，不代表它链接并注册了该方言的所有优化；反过来，C++ 直接调用工厂并 `addPass`，可以不注册命令行名字。只有准备按文本名称选择它时，名字注册才是必需步骤。

因此“Pass 定义、注册、加入、运行缺一不可”需要限定为使用文本名字的路线。直接工厂路线仍需定义和链接实现，也需加入和运行，但不要求存在注册表名字。框架没有要求为了内部使用一个 Pass，必须先暴露公共命令行接口。

## 6.11 把 dependentDialects 放回创建新操作的时刻

设输入只有某个源方言，而 lowering 将创建 Arith 和 MemRef。解析输入时这两个目标方言未必已经加载。Pass 应声明它可能创建且不能保证预先加载的方言，框架在运行前准备好它们。

可手工追踪如下：

```text
解析输入：源方言已加载
建立 Pass：工厂创建对象，还没有执行 lowering
准备流水线：汇集依赖方言并加载
runOnOperation：现在可以创建目标操作
```

若在并行执行函数 Pass 时才临时决定加载未知方言，可能打破框架对注册和并发的安排。因此 dependentDialects 是执行前准备协议，不是编译期 include 列表，也不是运行时动态链接库列表。

它更不是白名单。已经由上游可靠加载的方言无需因为被引用一次就重复声明；已经声明的方言也不会因此自动产生任何操作。创建什么仍由算法决定。

## 6.12 锚点是结构路径：模块里面的函数仍不是顶层函数

假设文件从 `func.func @f` 开始，标准工具可能给它建立隐式 builtin.module。因此文件第一行的单词，不足以决定顶层 PassManager 锚点。

对本章 `pass.mlir`，正确结构仍是 module→func。以下负例故意使用函数作为顶层管理器：

```bash
"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/pass.mlir" \
  '-pass-pipeline=func.func(canonicalize)'
```

在本基准应报告 PassManager 的锚点与实际顶层操作不匹配。修复是把函数流水线嵌进模块流水线，而不是改变计算 IR 的语义去适应一个写错的命令。

进一步有 module→spirv.module→spirv.func 时，若想在最内层运行特定函数 Pass，嵌套路径也需要体现中间层。直接子操作的调度和更深一层的递归管理应分开理解；不要把 nest 当成“全文件无条件搜索所有同名操作”的通配选择器。

## 6.13 统计项、插桩和实际性能不是同一份证据

声明统计字段只会提供计数器与展示能力，算法还必须在对应事件发生时更新它。若目的是数被消除转置数，就在确实完成那次变换时累加；不能按“访问过一个候选”累计，然后把数字解释为成功优化数量。

插桩则观察流水线、Pass、分析的前后事件。例如注册观察者 A 再注册 B，一次成功 Pass 的概念包围顺序是 `A.before → B.before → Pass → B.after → A.after`。失败路径使用失败回调，不能假定普通成功 after 与失败 after 会同时执行。

时间统计主要反映编译器处理 IR 的耗时，不是被编译程序的运行时间。一个昂贵优化可能让编译慢、程序快，也可能两边都慢；要评价收益，还需要生成程序的执行测量。把 `mlir-timing` 中某个 Pass 从 20ms 降到 10ms 说成“模型推理加速两倍”，混淆了两个程序。

本节对应 insider 第 5 章 §5.1.2–5.1.7，并结合 mlir-compiler 第 2 章的工具入口，补足从声明到准备、嵌套调度及观察的各个时刻。

## 6.14 来源与衔接

采用 [insider 第 5 章](../../insider-compiler/insider-compiler-ch5.md) 的分析、嵌套与插桩细节，结合 [Toy 接口与形状 §11](../../toy/aiversion/04-interfaces-and-shapes.md) 和 [MLIR 编译器第 2 章](../../mlir-compiler/mlir-ch2.md) 的流水线及工具入口。补入分析失效的三操作计数手算和完整标准工具实验。

---

[全书目录](../README.md) · [上一章](../part1-foundations/05-interfaces.md) · [下一章](07-rewrite.md)
