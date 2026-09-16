# 把《虎书》、Inside LLVM CodeGen 与 LLVM 源码结合起来读

这份文档是 [两本书的原理对照](Tiger_in_Insider-LLVM-Codegen.md) 的源码导读版。目标是让你拿着一个编译原理问题，能依次找到：**虎书的理论 → Inside LLVM CodeGen 的讲解 → LLVM 的具体实现 → 可以观察的中间结果**。

优先看两书共同涉及的中后端原理：IR 与 CFG、SSA、支配和循环、数据流、指令选择、活跃性、寄存器分配、栈帧、优化和调度。机器码发射作为末尾的延伸，不把前端、GC、闭包和多态类型强行映射到这本 CodeGen 教程。

## 0. 源码基线与使用方式

本次直接检查的源码根目录为 `/opt/llvm-project`：

| 项目 | 本次核查结果 |
| --- | --- |
| Git 标签 | `llvmorg-18.1.8` |
| HEAD | `3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff` |
| 教材基线 | Inside LLVM CodeGen 原书基于 LLVM 15，本仓库校订稿对照 LLVM 18.1.8 |
| 工作区状态 | 6 个 BPF TableGen 文件存在已有修改，未改动它们 |
| 本文证据 | 直接阅读源文件中的实现和相邻注释；另执行第 13 节的 6 次编译器调用 |

已有修改涉及 `BPF.td`、`BPFCallingConv.td`、`BPFInstrFormats.td`、`BPFInstrInfo.td`、`BPFRegisterInfo.td` 和 `GISel/BPFRegisterBanks.td`。因此，本文 BPF `.td` 链接指向的是**本地工作区**，不是声称完全未修改的发行版文件。

源码链接使用相对于本文所在目录的路径，并用 `#L行号` 标记位置。例如 `../../../llvm-project/llvm/include/llvm/Support/GenericLoopInfoImpl.h#L447` 对应 `/opt/llvm-project/llvm/include/llvm/Support/GenericLoopInfoImpl.h` 的第 447 行。这样避免预览器把以 `/` 开头的路径当作仓库根路径，也避免把 `:447` 当作文件名的一部分。是否自动定位到行取决于预览器；不支持时可按函数名搜索。换版本或继续修改以后，应以函数名重新定位，行号只是当前入口。例如：

```sh
rg -n 'RAGreedy::selectOrSplitImpl' /opt/llvm-project/llvm/lib/CodeGen/RegAllocGreedy.cpp
```

每个主题先读“核心入口”，再按解释追踪相关函数；不用从整个 `.cpp` 的第一行读到最后一行。本文给出的调用链是阅读主干，省略了条件分支、调试信息维护和目标钩子；具体是否执行某个 Pass 要看目标及流水线配置。

## 1. 先建立地图：理论被放在流水线的哪个位置

书本对照：[虎书第 12 章](TigerBook-Chinese/01-编译基础/第12章-整合为一体.md)；[Insider 第 10 章 §10.1](inside-llvm-codegen/inside-llvm-codegen-ch10.md)、[附录 C](inside-llvm-codegen/inside-llvm-codegen-appendix-c.md)。这里“Insider”沿用文件命名习惯，指仓库的 `inside-llvm-codegen` 教程。

**核心入口：[TargetPassConfig::addMachinePasses](../../../llvm-project/llvm/lib/CodeGen/TargetPassConfig.cpp#L1094)。** 先看它，就知道后面的算法为什么需要按特定顺序执行。

```mermaid
flowchart TD
    A["IR 分析与优化：SSA、支配、循环"] --> B["指令选择：以 SelectionDAG 路径为例"]
    B --> C["机器 SSA 优化：PHI 化简、CSE、LICM"]
    C --> D["PHI 消除、二地址变换、COPY 合并"]
    D --> E["分配前机器调度"]
    E --> F["寄存器分配与虚拟寄存器重写"]
    F --> G["栈帧生成与 FrameIndex 消除"]
    G --> H["后期优化、调度、块布局"]
    H --> I["MC 与目标文件发射"]
```

这是通用优化路径的简化导航图。A 不意味着所有 IR 优化都由 `addMachinePasses` 安排；B 内部还有 DAG 调度；目标可增加、替换或禁用阶段。

| 继续阅读 | 应当看见什么 |
| --- | --- |
| [addMachineSSAOptimization](../../../llvm-project/llvm/lib/CodeGen/TargetPassConfig.cpp#L1268) | PHI 优化、StackColoring、死指令删除、EarlyMachineLICM、MachineCSE 等机器 SSA 阶段操作 |
| [addOptimizedRegAlloc](../../../llvm-project/llvm/lib/CodeGen/TargetPassConfig.cpp#L1423) | LiveVariables → PHIElimination → 二地址变换 → 合并 → MachineScheduler → 分配/重写；其后还有栈槽复用与优化 |
| [createTargetRegisterAllocator](../../../llvm-project/llvm/lib/CodeGen/TargetPassConfig.cpp#L1342) | 通用默认：优化分配使用 Greedy，否则 Fast；不是默认调用虎书的图着色分配器 |
| [addMachineLateOptimization](../../../llvm-project/llvm/lib/CodeGen/TargetPassConfig.cpp#L1484) | 分支折叠、条件启用的尾代码重复、机器复制传播 |

**带着问题读：为什么 PHI 消除在合并之前，栈帧布局又在分配之后？** 前者产生可以继续优化的复制，后者需要知道最终的保存寄存器和 spill 槽需求。这些次序体现数据依赖，不只是 Pass 名称列表。

## 2. IR、基本块与副作用：先认识算法操作的对象

书本对照：[虎书第 7 章](TigerBook-Chinese/01-编译基础/第7章-翻译成中间代码.md)、[第 8 章](TigerBook-Chinese/01-编译基础/第8章-基本块和轨迹.md)、[第 9 章 §9.3.1](TigerBook-Chinese/01-编译基础/第9章-指令选择.md)；[Insider 第 2 章](inside-llvm-codegen/inside-llvm-codegen-ch2.md)、[第 7 章 §7.2.1](inside-llvm-codegen/inside-llvm-codegen-ch7.md)。

| 核心对象 | 源码入口 | 用虎书概念理解 |
| --- | --- | --- |
| IR 基本块 | [BasicBlock](../../../llvm-project/llvm/include/llvm/IR/BasicBlock.h#L59) | 线性指令序列与控制流边；不要把源代码的语法块直接等同于它 |
| SSA 汇合 | [PHINode](../../../llvm-project/llvm/include/llvm/IR/Instructions.h#L2717) | 来自不同前驱的值在汇合点如何选择 |
| DAG 的一个结果 | [SDValue](../../../llvm-project/llvm/include/llvm/CodeGen/SelectionDAGNodes.h#L145) | 不只是节点指针，还包含结果编号 |
| DAG 节点 | [SDNode](../../../llvm-project/llvm/include/llvm/CodeGen/SelectionDAGNodes.h#L477) | 运算、操作数、可能不止一个结果；从树推广到共享子图 |
| 抽象机器指令 | [MachineInstr](../../../llvm-project/llvm/include/llvm/CodeGen/MachineInstr.h#L66) | 类似虎书抽象汇编，但操作数、隐式状态与机器约束更丰富 |
| 机器基本块 | [MachineBasicBlock](../../../llvm-project/llvm/include/llvm/CodeGen/MachineBasicBlock.h#L101) | 后端的 CFG 节点，和 IR BasicBlock 不是同一个对象 |

**最值得实际追的一段：[SelectionDAGBuilder::visitLoad](../../../llvm-project/llvm/lib/CodeGen/SelectionDAG/SelectionDAGBuilder.cpp#L4309)，再看 [visitStore](../../../llvm-project/llvm/lib/CodeGen/SelectionDAG/SelectionDAGBuilder.cpp#L4477)。**

虎书规范化 IR 时必须保留副作用次序；这里用 load/store 的 chain 输入和结果表示必要的顺序约束。追踪节点构造、值结果与 chain 结果的不同用途，以及 DAG 的 root 如何更新。chain 不是待分配到硬件寄存器的普通数值，也不是要求所有内存操作无条件串行。

读完应能解释：为什么一次 load 可以有“数据结果”和“顺序结果”，以及为什么 Tiger Tree IR、LLVM IR、SelectionDAG 和 MIR 之间没有简单的一对一节点映射。

## 3. SSA：从“插 PHI、重命名”读到 mem2reg

书本对照：[虎书第 19 章 §19.1](TigerBook-Chinese/02-高级主题/第19章-静态单赋值形式.md)；Insider 第 2 章 §2.3、[第 4 章 §4.2](inside-llvm-codegen/inside-llvm-codegen-ch4.md)。

**核心入口：[PromoteMem2Reg::run](../../../llvm-project/llvm/lib/Transforms/Utils/PromoteMemoryToRegister.cpp#L721)。** 输入是已判断可提升的 alloca 集合，目标是用 SSA 值替代相关 load/store，而不是把任意内存都变成寄存器。

按下面的顺序读：

| 步骤 | 位置 | 理论与实现的联系 |
| --- | --- | --- |
| 1. 收集定义和使用 | `run` 中逐个处理 alloca；[ComputeLiveInBlocks](../../../llvm-project/llvm/lib/Transforms/Utils/PromoteMemoryToRegister.cpp#L977) | PHI 放置既要看定义在哪，也要看值是否活入汇合区域 |
| 2. 求 PHI 放置位置 | [IDF 设置与计算](../../../llvm-project/llvm/lib/Transforms/Utils/PromoteMemoryToRegister.cpp#L803) | `setDefiningBlocks`、`setLiveInBlocks`、`calculate`：迭代支配边界加活跃性剪枝 |
| 3. 插入 PHI | [QueuePhiNode](../../../llvm-project/llvm/lib/Transforms/Utils/PromoteMemoryToRegister.cpp#L1046) | 创建汇合处的新定义，记录它对应哪个 alloca |
| 4. 用 SSA 值替代内存访问 | [RenamePass](../../../llvm-project/llvm/lib/Transforms/Utils/PromoteMemoryToRegister.cpp#L1080) | store 更新当前值，load 的使用替换为当前值；到达有 PHI 的块时补齐前驱输入 |

这里有一个很适合两书与源码对照的差异：**虎书通常按支配树遍历和变量栈描述重命名；这份实现的 `RenamePass` 使用 CFG 后继工作表、`IncomingVals` 和 `Visited`。** 支配树用于前面的 IDF 等步骤，不能把源码中的整个重命名过程描述为逐行照搬支配树 DFS 伪代码。

还要先略过调试信息维护，抓住 `replaceAllUsesWith`、`IncomingVals` 更新、`addIncoming` 和后继遍历；理解主干以后，再回来读快路径、未初始化值、重复边与调试信息。

观察入口：[join-loop.ll](inside-llvm-codegen/experiments/ch4/join-loop.ll)。第 13 节的 `mem2reg` 命令会在 `header` 和 `join` 生成两个 PHI，展示“汇合点的新定义还会影响循环头”，而不是只在第一个分支汇合点放一个 PHI 就结束。

## 4. 支配与自然循环：把图论定义对应到判断条件

书本对照：[虎书第 18 章 §18.1](TigerBook-Chinese/02-高级主题/第18章-循环优化.md)、第 19 章 §19.1～§19.2；Insider 第 4 章、[第 5 章](inside-llvm-codegen/inside-llvm-codegen-ch5.md)。

| 核心入口 | 先读什么 | 书中概念 |
| --- | --- | --- |
| [SemiNCAInfo::runSemiNCA](../../../llvm-project/llvm/include/llvm/Support/GenericDomTreeConstruction.h#L271) | 两阶段：计算半支配信息，再确定 IDom | 必经结点/支配、半支配、直接支配 |
| [IDFCalculatorBase::calculate](../../../llvm-project/llvm/include/llvm/Support/GenericIteratedDominanceFrontier.h#L130) | 定义块进入优先队列、按支配树层级访问、检查跨边和活跃性剪枝 | 支配边界与迭代闭包，用于 PHI 放置 |
| [LoopInfoBase::analyze](../../../llvm-project/llvm/include/llvm/Support/GenericLoopInfoImpl.h#L566) | 检查潜在 header 是否支配其某个前驱 | 回边、循环头、自然循环 |
| [discoverAndMapSubloop](../../../llvm-project/llvm/include/llvm/Support/GenericLoopInfoImpl.h#L447) | 从回边来源反向收集循环块，处理已发现的子循环 | 循环体与嵌套关系 |
| [InsertPreheaderForLoop](../../../llvm-project/llvm/lib/Transforms/Utils/LoopSimplify.cpp#L118) | 创建/整理循环外的入口块，并维护相关信息 | 循环前置节点 |
| [formLCSSA](../../../llvm-project/llvm/lib/Transforms/Utils/LCSSA.cpp#L363) | 将循环定义向外的使用经由出口 PHI 表达 | 在 SSA 基础上增加便于循环变换的边界形式，属于工程扩展 |

`GenericLoopInfoImpl.h` 位于 **`llvm/include/llvm/Support/`**；不要凭旧资料只在 `Analysis/LoopInfoImpl.h` 寻找。

最容易直接认出理论的地方是 `analyze` 中的 `DomTree.dominates(DomNode, BackedgeNode)`：前驱到 header 的边，只有满足这里的支配关系，才作为自然循环回边处理。任意强连通区域不等于这里的自然循环对象。

算法差异也要保留：虎书讲 Lengauer–Tarjan，当前源码构建支配树使用 Semi-NCA。两者都计算支配关系，也都涉及半支配概念，但不能认作同一算法。先看结果的定义，再比较求解步骤。

## 5. 数据流与不动点：不要只在 LiveVariables 中寻找教材方程

书本对照：[虎书第 10 章 §10.1](TigerBook-Chinese/01-编译基础/第10章-活跃分析.md)、[第 17 章](TigerBook-Chinese/02-高级主题/第17章-数据流分析.md)、第 19 章 §19.3.3；[Insider 第 3 章](inside-llvm-codegen/inside-llvm-codegen-ch3.md)、[第 9 章 §9.3](inside-llvm-codegen/inside-llvm-codegen-ch9.md)。

### 5.1 想直接看集合方程迭代：先读栈对象生命周期

**核心入口：[StackColoring::calculateLocalLiveness](../../../llvm-project/llvm/lib/CodeGen/StackColoring.cpp#L773)。** 它篇幅较短，能清楚看到 `while (changed)`、位向量、前驱合并和单调扩张。

用该实现的生命周期含义概括：

```text
LiveIn[B]  = 所有前驱 LiveOut 的并集
LiveOut[B] = (LiveIn[B] − End[B]) ∪ Begin[B]
不断传播，直到集合不再变化
```

这是**前向的栈对象生命周期传播**。虎书第 10 章的普通变量活跃性则是后向传播，由后继需求决定当前值是否仍需保存。两者共享数据流分析框架，但方向、生成/消灭信息和集合含义不同；不能只见到 `LiveIn/LiveOut` 就套同一组方程。

再看 [StackColoring::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/StackColoring.cpp#L1177)，把 marker 收集、数据流、区间构造和互不重叠对象合并串起来。这里实际使用的合并策略是启发式的，不承诺得到最小栈帧。

### 5.2 想看 SSA 上的稀疏传播：读 SCCP

| 入口 | 应观察的状态变化 |
| --- | --- |
| [SCCPInstVisitor::solve](../../../llvm-project/llvm/lib/Transforms/Utils/SCCPSolver.cpp#L1841) | 块工作表与值/指令工作表持续处理到清空，变动再传播给使用者 |
| [markEdgeExecutable](../../../llvm-project/llvm/lib/Transforms/Utils/SCCPSolver.cpp#L1001) | 一条边新变为可执行时，如何触发后续分析 |
| [visitPHINode](../../../llvm-project/llvm/lib/Transforms/Utils/SCCPSolver.cpp#L1147) | 结合可执行输入边合并 PHI 的值状态 |

这是虎书条件常量传播在 LLVM IR 层的阅读延伸，用来把 Insider 第 3 章的格和不动点讲解接到源码。它不是第 9 章机器优化流水线中的一个 `Machine*` Pass，也不是全 LLVM 共用的唯一数据流求解器。实际值状态比“未知/常量/非常量”三格教学模型更丰富，初读先掌握传播关系。

## 6. 指令选择：从树覆盖到模式生成器与运行时匹配

书本对照：[虎书第 9 章](TigerBook-Chinese/01-编译基础/第9章-指令选择.md)；[Insider 第 6 章](inside-llvm-codegen/inside-llvm-codegen-ch6.md)、第 7 章 §7.2。

**总入口：[SelectionDAGISel::CodeGenAndEmitDAG](../../../llvm-project/llvm/lib/CodeGen/SelectionDAG/SelectionDAGISel.cpp#L778)。** 先辨认 DAG combine、类型/操作合法化、指令选择、调度与发射的先后关系，再深入 matcher。

按两条不同时间发生的链阅读：

```text
构建编译器时：
  目标 .td 模式 → DAGISelEmitter → matcher 生成/整理 → 生成的匹配表

编译用户程序时：
  LLVM IR → SelectionDAG → 合法化 → 目标 Select
          → 生成的 SelectCode → SelectCodeCommon → 选中的机器节点
```

| 位置 | 应看见什么 |
| --- | --- |
| [BPFInstrInfo.td 的 ALU 模式](../../../llvm-project/llvm/lib/Target/BPF/BPFInstrInfo.td#L384) | `_rr`、`_ri` 等模式如何对应寄存器和立即数形式；随后 `defm ADD` 实例化加法 |
| [DAGISelEmitter 的模式排序与转换](../../../llvm-project/llvm/utils/TableGen/DAGISelEmitter.cpp#L156) | 收集和排序模式，调用转换与 matcher 优化，再输出表 |
| [ConvertPatternToMatcher](../../../llvm-project/llvm/utils/TableGen/DAGISelMatcherGen.cpp#L1083) | 一条描述式匹配规则怎样转成检查/记录/发射的 matcher |
| [EmitMatcherTable](../../../llvm-project/llvm/utils/TableGen/DAGISelMatcherEmitter.cpp#L1299) | 如何把 matcher 写成供生成选择器使用的代码/表 |
| [BPFDAGToDAGISel::Select](../../../llvm-project/llvm/lib/Target/BPF/BPFISelDAGToDAG.cpp#L182) | 目标特殊处理与最后进入默认 `SelectCode` 的衔接 |
| [SelectCodeCommon](../../../llvm-project/llvm/lib/CodeGen/SelectionDAG/SelectionDAGISel.cpp#L3051) | 解释匹配表，检查 opcode/类型/谓词，记录操作数；匹配失败时回退 |

建议只追 `add(x, 7)` 这类小模式：把虎书的“树型”对应到 `.td` 中的 `(set ..., (OpNode ...))`，再看立即数谓词如何限制覆盖。换成不可编码的大常量，就必须改用其他合法方案。

**不要混淆三件事：** `.td` 是规则描述，TableGen 是构建时生成工具，`SelectCodeCommon` 是编译用户程序时运行的匹配器。模式排序也不意味着它会对整个 DAG 做全局最优指令序列搜索。

本节选择 SelectionDAG 作为共同原理的主线。FastISel 和 GlobalISel 在 Insider 中另有讲解，但不必一开始并行追完三套实现。

## 7. 活跃性与冲突：从“值还要用”到区间和寄存器单元

书本对照：虎书第 10 章、第 17 章 §17.2.4；Insider 第 3 章 §3.3.1、第 10 章 §10.2.4、§10.2.7～§10.2.8。

**先读 [LiveVariables::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/LiveVariables.cpp#L597)。** 它明确依赖机器 SSA，并按 CFG 深度优先顺序处理，利用定义支配使用这一性质；PHI 单独处理。不要期待这里出现与虎书完全相同的全图 `IN/OUT` 集合迭代。

| 接着读 | 要建立的对应 |
| --- | --- |
| [HandleVirtRegUse](../../../llvm-project/llvm/lib/CodeGen/LiveVariables.cpp#L127) | 由一次使用更新 kill 信息，向前驱传播 live-through 需求，直到定义等边界 |
| [SlotIndex 与子槽](../../../llvm-project/llvm/include/llvm/CodeGen/SlotIndexes.h#L68) | 程序位置不止指令序号，还区分 early-clobber 和普通读写位置 |
| [LiveRange::Segment](../../../llvm-project/llvm/include/llvm/CodeGen/LiveInterval.h#L162) | 半开活跃片段及其值编号；一个区间可以有多个片段 |
| [LiveIntervals::computeVirtRegInterval](../../../llvm-project/llvm/lib/CodeGen/LiveIntervals.cpp#L188) | 调用区间计算器，并处理 dead values |
| [LiveIntervalCalc::calculate](../../../llvm-project/llvm/lib/CodeGen/LiveIntervalCalc.cpp#L42) | 从定义和使用计算活跃范围；进一步才看子寄存器细节 |
| [LiveRegMatrix::checkInterference](../../../llvm-project/llvm/lib/CodeGen/LiveRegMatrix.cpp#L185) | 依次检查 regmask、固定寄存器单元、已分配虚拟区间干涉 |

虎书的冲突图说“这些值不能同色”；LLVM 还必须回答“某个具体物理寄存器是否可用，以及为何不可用”。调用破坏集合、寄存器别名、子寄存器和提前写坏使这个问题比均匀的 K 种颜色更复杂。

读完应能解释：两个区间首尾相接为什么可能复用寄存器；若输出在输入读完前被写入，为什么又可能产生干涉；为什么“变量从第一处定义到最后一处使用”不足以准确表示 CFG 上的活跃性。

## 8. PHI 消除、合并与分配：从一本书的算法走到一组协作 Pass

书本对照：[虎书第 11 章](TigerBook-Chinese/01-编译基础/第11章-寄存器分配.md)、第 19 章 §19.6；Insider 第 2 章 §2.3.3、第 10 章。

### 8.1 先看分配器接手之前发生了什么

| 阅读入口 | 要观察的内容 |
| --- | --- |
| [PHIElimination::LowerPHINode](../../../llvm-project/llvm/lib/CodeGen/PHIElimination.cpp#L269) | 为输入建立/复用虚拟寄存器，在前驱安排源复制，在汇合处建立目的复制，并更新活跃信息 |
| [TwoAddressInstructionPass::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/TwoAddressInstructionPass.cpp#L1753) | 把源/目的必须共享位置的机器约束落实到指令和复制中 |
| [RegisterCoalescer::joinCopy](../../../llvm-project/llvm/lib/CodeGen/RegisterCoalescer.cpp#L1968) | 以 COPY 为线索尝试合并，判断合法性及可能的改写 |
| [RegisterCoalescer::joinIntervals](../../../llvm-project/llvm/lib/CodeGen/RegisterCoalescer.cpp#L3782) | 更深入地看活跃区间与值编号是否能兼容 |

PHI 消除不是简单地把 `x = phi(a,b)` 翻译成汇合块里的 `x=a; x=b`。必须保留按前驱选择值的语义；机器实现中的新临时寄存器、复制位置、拆边策略和后续合并共同完成这件事。临界边也不是无条件全部拆开。

BPF 的 ALU `.td` 规则还给出 `Constraints = "$dst = $src2"`：这能把指令选择与二地址处理连起来。得到一条“正确的目标 opcode”后，仍需解决操作数位置约束。

### 8.2 Greedy 主线：从一条区间开始追

**核心入口：[RAGreedy::selectOrSplitImpl](../../../llvm-project/llvm/lib/CodeGen/RegAllocGreedy.cpp#L2410)。** 比一开始读完整个 `RegAllocGreedy.cpp` 更容易看到策略。

```text
尝试可用寄存器
  → 尝试驱逐较不值得保留的区间
  → 必要时把当前区间放回队列，等下一阶段再处理
  → 尝试拆分
  → 特殊情况下尝试最后的重着色
  → 无法保留时溢出，产生需要继续处理的新区间
```

这只是有条件分支的策略概括，并非每个区间必经的固定步骤。函数中 `Stage`、`NewVRegs` 和返回值非常关键：没有返回寄存器，可能表示要重新排队或已拆分，不一定表示立刻发生不可恢复的失败。

| 继续追踪 | 作用 |
| --- | --- |
| [RegAllocBase::allocatePhysRegs](../../../llvm-project/llvm/lib/CodeGen/RegAllocBase.cpp#L84) | 外层队列与分配循环；看拆分产生的区间如何再被处理 |
| [RAGreedy::trySplit](../../../llvm-project/llvm/lib/CodeGen/RegAllocGreedy.cpp#L1800) | 区间拆分策略的入口，初读不用立即深入区域成本算法 |
| [InlineSpiller::spill](../../../llvm-project/llvm/lib/CodeGen/InlineSpiller.cpp#L1283) | 溢出改写、重新物化等处理；再按调用深入具体访存插入 |
| [VirtRegRewriter::rewrite](../../../llvm-project/llvm/lib/CodeGen/VirtRegMap.cpp#L535) | 把分配结果落实到机器操作数，并维护相关机器状态 |

共同理论是干涉、合并、溢出、预着色/固定位置与成本权衡；**Greedy 不是虎书图着色伪代码的直接实现**。反过来，也不要说 Greedy 完全不涉及重着色——上述函数确实存在最后机会重着色等策略。

初读先走通 Greedy 主线，再回 Insider §10.3、§10.4、§10.6 对照 Fast、Basic、PBQP；它们是同一约束问题的其他解法，不必把所有实现当作入门前置知识。

## 9. 活动记录与 ABI：抽象栈对象怎样变成真实指令

书本对照：[虎书第 6 章](TigerBook-Chinese/01-编译基础/第6章-活动记录.md)、第 9 章 §9.3.3、第 11 章 §11.3；Insider 第 7 章 §7.2.2、[第 11 章 §11.1](inside-llvm-codegen/inside-llvm-codegen-ch11.md)。

### 9.1 先读参数和返回值

| 入口 | 观察点 |
| --- | --- |
| [BPFCallingConv.td](../../../llvm-project/llvm/lib/Target/BPF/BPFCallingConv.td#L21) | 64 位返回与参数的位置规则；这是本地已有修改的目标描述文件 |
| [BPFTargetLowering::LowerFormalArguments](../../../llvm-project/llvm/lib/Target/BPF/BPFISelLowering.cpp#L324) | `CCState` 分析参数位置，建立 live-in 与虚拟寄存器，从约定位置接入 DAG |
| [BPFTargetLowering::LowerCall](../../../llvm-project/llvm/lib/Target/BPF/BPFISelLowering.cpp#L404) | 调用方如何准备传出参数和调用依赖 |
| [BPFTargetLowering::LowerReturn](../../../llvm-project/llvm/lib/Target/BPF/BPFISelLowering.cpp#L534) | 返回值复制到约定位置，以 chain/glue 连接返回相关操作 |

读到这里，可以把虎书的“参数传递与返回值位置”对应到目标规则和 lowering 实现。它没有自动替源语言实现 Tiger 的静态链；词法环境表示属于另一个问题。

### 9.2 再读栈布局与 FrameIndex 消除

**核心入口：[PEI::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/PrologEpilogInserter.cpp#L221)。**

| 入口 | 从虎书问题出发 |
| --- | --- |
| [MachineFrameInfo](../../../llvm-project/llvm/include/llvm/CodeGen/MachineFrameInfo.h#L106) | 栈对象有哪些，大小和对齐是多少？抽象对象编号不等于最终机器地址 |
| [calculateFrameObjectOffsets](../../../llvm-project/llvm/lib/CodeGen/PrologEpilogInserter.cpp#L857) | 局部对象、保存区、spill 槽及对齐如何决定真实布局？ |
| [insertPrologEpilogCode](../../../llvm-project/llvm/lib/CodeGen/PrologEpilogInserter.cpp#L1172) | 通用流程怎样委托目标生成前后序？ |
| [BPFRegisterInfo::eliminateFrameIndex](../../../llvm-project/llvm/lib/Target/BPF/BPFRegisterInfo.cpp#L65) | 将对象编号替换为基址寄存器和偏移；某些伪操作还需拆成真实指令 |
| [AArch64FrameLowering::emitPrologue](../../../llvm-project/llvm/lib/Target/AArch64/AArch64FrameLowering.cpp#L1614) | 对照另一个目标，观察 SP 调整和保存区域；初读可只看主干 |
| [ShrinkWrap::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/ShrinkWrap.cpp#L924) | 扩展：是否能把保存/恢复限制在实际需要的路径上？ |

观察入口：[frame.ll](inside-llvm-codegen/experiments/ch11/frame.ll)。第 13 节的 BPF 实验把 `%stack.0.slot` 变为 `$r10, -8`。这说明 FrameIndex 消除的职责；它不意味着所有目标都有相同帧指针、偏移方向或序言序列。

## 10. 优化：分别寻找“语义合法”与“成本有利”的检查

书本对照：虎书第 17 章 §17.3、第 18 章 §18.2、第 19 章 §19.3；Insider 第 9 章、第 11 章 §11.2。

| 共同原理 | 核心入口 | 读源码时要问的问题 |
| --- | --- | --- |
| 公共子表达式消除 | [MachineCSE::PerformCSE](../../../llvm-project/llvm/lib/CodeGen/MachineCSE.cpp#L773) → [ProcessBlockCSE](../../../llvm-project/llvm/lib/CodeGen/MachineCSE.cpp#L533) | 支配树遍历和作用域表怎样保证此前的值可用？哪些指令不能按普通表达式处理？ |
| 死代码删除 | [DeadMachineInstructionElim::isDead](../../../llvm-project/llvm/lib/CodeGen/DeadMachineInstructionElim.cpp#L61) → [eliminateDeadMI](../../../llvm-project/llvm/lib/CodeGen/DeadMachineInstructionElim.cpp#L121) | 能否安全删除与结果是否仍有使用，是哪两组判断？ |
| 循环不变量外提 | [MachineLICMBase::IsLICMCandidate](../../../llvm-project/llvm/lib/CodeGen/MachineLICM.cpp#L1006) → [IsLoopInvariantInst](../../../llvm-project/llvm/lib/CodeGen/MachineLICM.cpp#L1041) | 移动安全性、执行条件和输入不变性分别在哪里检查？ |
| 外提收益 | [IsProfitableToHoist](../../../llvm-project/llvm/lib/CodeGen/MachineLICM.cpp#L1183) | 外提会扩大哪些活跃范围，是否引入 PHI 相关复制，成本值得吗？ |
| 复制传播 | [MachineCopyPropagation::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/MachineCopyPropagation.cpp#L1428) | 分配后寄存器覆盖与别名是否允许传播？ |
| 生命周期复用 | [StackColoring::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/StackColoring.cpp#L1177) 与 [StackSlotColoring::runOnMachineFunction](../../../llvm-project/llvm/lib/CodeGen/StackSlotColoring.cpp#L504) | 前者合并局部栈对象，后者复用 spill 槽；两者分析输入为什么不同？ |

建议先读 CSE 的作用域遍历，再看 LICM 的合法性与收益。这能把虎书中“支配保证可用”“不变量允许移动”“移动可能增加寄存器需求”连起来。

尤其值得停下来读 `IsProfitableToHoist` 开头的注释：外提结果可能在整个循环里活跃，增加压力；但若外提了某个操作数在循环内的最后一次使用，也可能降低该操作数的压力。这里直接体现了优化之间的相互作用。

不要把 `MachineCSE` 等同于 IR 层 GVN，也不要把机器 LICM 与 IR LICM 视为同一个 Pass。它们共享原理，但使用不同表示、分析结果和目标信息。

## 11. 调度、软件流水与块布局：区分三种“重排”

书本对照：虎书第 11 章 §11.5、[第 20 章](TigerBook-Chinese/02-高级主题/第20章-流水和调度.md)、第 8 章 §8.2；[Insider 第 8 章](inside-llvm-codegen/inside-llvm-codegen-ch8.md)、第 11 章 §11.2、§11.4。

### 11.1 块内/区域内指令调度

**核心入口：[ScheduleDAGMILive::schedule](../../../llvm-project/llvm/lib/CodeGen/MachineScheduler.cpp#L1423)。** 很容易看出“建图 → 初始化就绪集合 → 选节点 → 安排指令 → 更新集合”的 List Scheduling 骨架。

| 继续阅读 | 对应原理 |
| --- | --- |
| [ScheduleDAGInstrs::buildSchedGraph](../../../llvm-project/llvm/lib/CodeGen/ScheduleDAGInstrs.cpp#L737) | 从机器指令建立寄存器和必要的内存依赖 |
| [addPhysRegDeps](../../../llvm-project/llvm/lib/CodeGen/ScheduleDAGInstrs.cpp#L294) | 物理寄存器带来的真实、反向和输出依赖等约束 |
| [buildDAGWithRegPressure](../../../llvm-project/llvm/lib/CodeGen/MachineScheduler.cpp#L1483) | 调度图建立与寄存器压力跟踪如何结合 |
| [GenericScheduler::tryCandidate](../../../llvm-project/llvm/lib/CodeGen/MachineScheduler.cpp#L3492) | 候选优先级如何综合压力、资源、时延等因素 |
| [CalcNodeSethiUllmanNumber](../../../llvm-project/llvm/lib/CodeGen/SelectionDAG/ScheduleDAGRRList.cpp#L1952) | 虎书树表达式寄存器需求，在另一套 SelectionDAG 调度器中变成优先级启发式 |

最后一行属于 **SelectionDAG 调度**，不是 `MachineScheduler` 必然执行的子程序。两者所在阶段不同；把入口放在一起是为了比较共同原理，不是声称它们组成一条直接调用链。

### 11.2 跨迭代的软件流水

核心入口：[SwingSchedulerDAG::schedule](../../../llvm-project/llvm/lib/CodeGen/MachinePipeliner.cpp#L510)，再看 [schedulePipeline](../../../llvm-project/llvm/lib/CodeGen/MachinePipeliner.cpp#L2385)。

前者建立循环携带依赖，计算 ResMII 和 RecMII，形成下界；后者从 MII 开始尝试 II，失败时逐步增大，在上限内寻找可行安排。将虎书的依赖距离、启动间距、资源冲突逐项对应到这里，会比一开始看所有展开细节更容易。

LLVM 这里是 Swing Modulo Scheduling。满足依赖与资源下界不等于已经有可行调度；目标支持、循环形态、寄存器压力和展开后的合法性也会限制成功。它不是每个目标上每个循环都必经的普通调度步骤。

### 11.3 基本块布局与分支整理

| 入口 | 与虎书轨迹的联系 |
| --- | --- |
| [MachineBlockPlacement::buildCFGChains](../../../llvm-project/llvm/lib/CodeGen/MachineBlockPlacement.cpp#L2696) | 把块组织成链，处理必须保留的直通关系，结合循环建立整个函数的布局 |
| [buildLoopChains](../../../llvm-project/llvm/lib/CodeGen/MachineBlockPlacement.cpp#L2603) | 优先考虑循环内布局，之后再组织外围 |
| [BranchFolder::OptimizeFunction](../../../llvm-project/llvm/lib/CodeGen/BranchFolding.cpp#L182) | 尾合并、分支整理等变换反复进行到稳定，并维护或失效化相关信息 |

基本块排列决定哪条路径可以直通；指令调度决定区域内哪些操作先执行；软件流水安排不同迭代的操作。这三件事有关联，但优化对象和依赖模型不同。

虎书第 21 章的指令侧局部性可以帮助理解布局收益；不要据此把这里当作数据 cache 分块与循环交换的完整实现。

## 12. 从共同原理延伸到机器码：作为阅读终点

书本对照：虎书第 12 章的整体编译流程；[Insider 第 12 章](inside-llvm-codegen/inside-llvm-codegen-ch12.md)。这一节主要是工业后端的工程延伸，不把编码和重定位细节列为两书同等深入的共同主题。

沿 BPF 的小路径继续读：

1. [BPFAsmPrinter::emitInstruction](../../../llvm-project/llvm/lib/Target/BPF/BPFAsmPrinter.cpp#L140)：接收最终机器指令，衔接 MC lowering 和输出流。
2. [BPFMCInstLower::Lower](../../../llvm-project/llvm/lib/Target/BPF/BPFMCInstLower.cpp#L47)：机器操作数变为 MC 操作数，符号引用继续保留符号含义。
3. [BPFMCCodeEmitter::encodeInstruction](../../../llvm-project/llvm/lib/Target/BPF/MCTargetDesc/BPFMCCodeEmitter.cpp#L113)：编码指令；尚待解析的引用可产生 fixup。
4. [BPFAsmBackend::applyFixup](../../../llvm-project/llvm/lib/Target/BPF/MCTargetDesc/BPFAsmBackend.cpp#L82)：在汇编器流程中按 fixup 类型把已求得的值写回编码。

这不是“四个函数对每条指令依次无条件调用”：汇编文本输出与对象输出有不同路径，无法在本阶段解析的外部引用还涉及目标文件重定位。这里用来回答“寄存器分配完成后，为什么还没到最终字节”。

## 13. 四组可复现的小实验：把入口与中间结果连起来

以下命令已在本次使用 `/opt/llvm-project/build/bin` 的工具执行。它们复用已有教材输入，新输出写入临时目录；没有重建 LLVM，也没有改写教材输入或源码。这里验证的是 IR/MIR 结构及 verifier 检查，不是目标硬件运行或性能测量。

在同一个 Bash 会话中执行：

```bash
set -euo pipefail
LLVM_BIN=/opt/llvm-project/build/bin
BOOK_LAB=/opt/coding/mlir-toy/llvm/inside-llvm-codegen/experiments
READING_OUT=$(mktemp -d)
printf '输出目录：%s\n' "$READING_OUT"

# A. SSA：先看两个 PHI 的位置，再回看 IDF 和 RenamePass。
"$LLVM_BIN/opt" -S -passes=mem2reg,verify \
  "$BOOK_LAB/ch4/join-loop.ll" -o "$READING_OUT/ssa.ll"

# B. PHI 消除：只改变停止点，比较机器函数 body。
for point in before after; do
  "$LLVM_BIN/llc" -mtriple=bpfel -mcpu=generic -O2 \
    -verify-machineinstrs "-stop-$point=phi-node-elimination" \
    "$READING_OUT/ssa.ll" -o "$READING_OUT/phi-$point.mir"
done

# C. 单独运行机器 CSE，排除整条优化流水线的干扰。
"$LLVM_BIN/llc" -mtriple=bpfel -run-pass=machine-cse \
  -verify-machineinstrs "$BOOK_LAB/ch9/cse.mir" \
  -o "$READING_OUT/cse-after.mir"

# D. 栈帧：在 PEI 前后观察同一个抽象栈对象。
for point in before after; do
  "$LLVM_BIN/llc" -mtriple=bpfel -mcpu=generic -O2 \
    -verify-machineinstrs "-stop-$point=prologepilog" \
    "$BOOK_LAB/ch11/frame.ll" -o "$READING_OUT/frame-$point.mir"
done
```

| 实验 | 本次实际观察 | 回到源码问什么 |
| --- | --- | --- |
| A | `header` 和 `join` 共两个 IR PHI | 定义块为什么导致这两个 IDF 位置？ |
| B | 消除前的机器 body 有 PHI，消除后没有，并出现相应 COPY | 复制插在哪个前驱/汇合处，使用哪个新虚拟寄存器？ |
| C | 输入两次 `ADD_ri %0, 7`，输出机器 body 只剩一次 `ADD_ri` | 等价表达式怎样命中已有值，后续使用如何改写？ |
| D | `%stack.0.slot` 替换为 `$r10, -8` 的访存操作数 | 偏移在哪算出，目标在哪把 FrameIndex 消掉？ |

MIR 文件可能嵌入原始 LLVM IR。检查机器 PHI、COPY 和寄存器时，应看 YAML 的顶层 `body: |` 后面，不要把嵌入 IR 的 PHI 计入机器 PHI。B 的机器 CFG 还可能已被前面的 Pass 整理，因此不要求它保留 A 的两个 PHI 或全部原始块名。

需要更深入的输入时，继续用教材中的 [第 7 章实验](inside-llvm-codegen/experiments/ch7/README.md)、[第 8 章实验](inside-llvm-codegen/experiments/ch8/README.md)、[第 10 章运行器](inside-llvm-codegen/experiments/ch10/runner.py) 和 [第 11 章运行器](inside-llvm-codegen/experiments/ch11/runner.py)。这些更完整的实验本次没有整体重跑。

## 14. 推荐的第一轮源码阅读顺序

如果不想一开始跳进数千行实现，先完成这条路线：

| 顺序 | 书本准备 | 只读这些入口 | 完成标志 |
| --- | --- | --- | --- |
| 1 | 虎书 7～8、19；Insider 2、4 | `PromoteMem2Reg::run` → IDF 调用 → `RenamePass` | 能解释实验 A 的两个 PHI |
| 2 | 虎书 10、17；Insider 3、9 | `StackColoring::calculateLocalLiveness` | 能指出方向、合流、transfer 和终止条件 |
| 3 | 虎书 18～19；Insider 4～5 | `LoopInfoBase::analyze` → `runSemiNCA` | 能区分 CFG、支配树和循环树 |
| 4 | 虎书 9；Insider 6～7 | `CodeGenAndEmitDAG` → ALU `.td` → `SelectCodeCommon` | 能把一条模式与一次匹配联系起来 |
| 5 | 虎书 10～11、19.6；Insider 10 | `LowerPHINode` → 活跃区间 → `selectOrSplitImpl` | 能解释复制、冲突、拆分和 spill 的关系 |
| 6 | 虎书 6、11.3；Insider 7、11 | `LowerFormalArguments` → PEI → `eliminateFrameIndex` | 能解释实验 D 的 `R10-8` |
| 7 | 虎书 17～18；Insider 9 | `PerformCSE` → LICM 合法性与收益 | 能区分不能优化与优化不划算 |
| 8 | 虎书 20、8；Insider 8、11 | `ScheduleDAGMILive::schedule` → `schedulePipeline` → `buildCFGChains` | 能区分指令调度、循环流水和块布局 |

每读一个入口，记录四件事就够了：**输入表示是什么；依赖什么已知分析；改变了哪些指令/边/状态；谁负责维护失效的分析。** 然后用一个小输入观察前后结果，再回读两本书解释该变换的正确性与收益。
