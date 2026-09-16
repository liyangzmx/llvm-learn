# BPF 在 Clang / LLVM 中的编译流水线

本文根据 [cc1_main.txt](cc1_main.txt) 重新整理，并对照源码修正、补充。原笔记的主线是正确的：**Clang 前端生成 LLVM IR，BPF 后端通过 SelectionDAG 选择指令，完成寄存器分配和栈布局，再经 MC 层生成 ELF 目标文件。** 主要问题是遗漏 IR 优化流水线，以及把某次调试中的条件分支、分析 Pass 和空操作混入了通用流程。

核对基准：本机 `/opt/llvm-project`，LLVM **18.1.8**，提交 [`3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff`](https://github.com/llvm/llvm-project/tree/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff)。相关 BPF TableGen 文件有本地注释修改；已比较去除注释、空白后的内容，未发现语义变化。下文的 Pass 名称和顺序以这个版本为准，不推断原笔记一定来自同一版本。

讨论范围是普通 C 输入、非 LTO、默认指令选择路径、输出 BPF ELF `.o`。分别说明 `-O0` 与 `-O2`；示例固定 `-target bpfel -mcpu=v3`，使端序和 ISA 特性明确。文中的调用树省略错误处理、插件和旁支，不是逐行调用栈。

## 1. 先看数据如何变化

```mermaid
flowchart TD
    A["C 源码 + 编译参数"] --> B["Clang Driver：组织 cc1 编译任务"]
    B --> C["预处理 / Parser / Sema：AST"]
    C --> D["Clang CodeGen：LLVM Module / Function / Instruction"]
    D --> E["New PM：LLVM IR 优化 + BPF 专用 IR Pass"]
    E --> F["Legacy PM：代码生成前的 IR lowering"]
    F --> G["SelectionDAG：构建、合法化、指令选择、调度"]
    G --> H["MachineFunction / MachineInstr：包含虚拟寄存器"]
    H --> I["机器指令优化、寄存器分配、栈帧布局、伪指令展开"]
    I --> J["BPFAsmPrinter：MachineInstr → MCInst"]
    J --> K["MCObjectStreamer / BPFMCCodeEmitter：字节与 fixup"]
    K --> L["MCAssembler / ELF Writer：布局、重定位、ELF .o"]
    L -. "编译器之外" .-> M["加载器处理对象与重定位 → 内核验证 / JIT 或解释执行"]
```

| 层次 | 核心表示 | 此时解决的问题 |
| --- | --- | --- |
| Clang 前端 | AST、类型、声明属性 | C 语法语义、类型检查、宏展开 |
| LLVM IR | `Module`、`Function`、`BasicBlock`、`Instruction` | 程序语义、SSA 优化、目标相关 IR 处理 |
| SelectionDAG | `SDNode`、`SDValue` | 将类型和操作合法化，匹配 BPF 指令 |
| Machine IR | `MachineFunction`、`MachineBasicBlock`、`MachineInstr` | 机器寄存器约束、分配、spill/reload、栈对象 |
| MC | `MCInst`、`MCSymbol`、`MCSection`、`MCFixup` | 编码、符号、section、目标文件重定位 |
| ELF 文件 | 指令字节、数据、符号表、重定位、可选 BTF/DWARF | 向加载器交付可重定位对象 |

注意：SelectionDAG 的运行本身已经依赖 `MachineFunction`。图中把 Machine IR 单列，是强调它是指令选择的输出，并不表示 `MachineFunction` 到那时才创建。

## 2. 对原笔记的核对结论

| 原笔记中的内容 | 判断与修正 |
| --- | --- |
| `cc1_main → ExecuteCompilerInvocation → EmitObjAction` | 正确；还可以在前面补上 Driver。`cc1` 可以在进程内执行，不应固定理解成新建子进程。 |
| Parser / Sema 处理 `section`，CodeGen 将属性写入 IR | 正确；`GetOrCreateLLVMFunction` 内还经过 `SetFunctionAttributes`，不只是函数名直接相连。 |
| 创建 TargetMachine 后直接进入 `RunCodegenPipeline` | 遗漏了先执行的 **`RunOptimizationPipeline`**；`-O0` 也会运行最小 IR 流水线。 |
| 构造了 `BPFInstructionSelector`，但实际走 DAGISel | 这个判断正确。构造 GlobalISel 支持对象不等于选择了 GlobalISel 流水线。 |
| `ADD Passes` 与 `RUN Passes` 分开记录 | 很有价值，应保留这种区分；加入、执行、产生修改是三个不同事件。 |
| `ExceptionHandling::ZOS → DwarfEHPrepare` | Pass 名称对，但分支标签不对：BPF 设置的是 **`DwarfCFI`**，它与 ZOS 等共用同一段代码。 |
| DAGISel 只突出 Combine 和 Select | 缺少关键的**类型合法化、向量操作合法化和操作合法化**。不支持的操作不会都自动变成合法 BPF 代码，也可能报错。 |
| DAGISel 之后才标注 `MachineFunctionPass begin` 和创建 MF | 时序不对。`BPFDAGToDAGISel` 本身就是机器函数 Pass；进入其 `runOnMachineFunction` 前，包装层已取得或创建 MF。 |
| `-O0 → RegAllocFast`，`-O1 → RAGreedy` | 默认配置下正确；`-O2/-O3` 也走优化分配路径。`-regalloc`、`-optimize-regalloc` 等选项可以改变选择。 |
| PEI 负责栈帧和序言/尾声 | 通用框架正确；但 BPF 的 `emitPrologue/emitEpilogue` 在此版本为空，不能照搬 x86 的调整 SP、压栈恢复模型。 |
| 各种 `NO-OP` / `return false` | 只能说明具体条件或修改标志。分析 Pass 返回 false 仍可生成分析结果；检查 Pass 不修改 IR 仍可能检查并报错。 |
| AsmPrinter 经 MC 层输出 `.o` | 正确；名称里的 Printer 不表示必然先写 `.s`。普通 `-c` 路径可以直接编码并输出 ELF。 |
| 最后到 `MCAssembler::Finish()` | 还应补上内部的布局、fixup 求值/修补、重定位记录及 `writeObject`。 |
| 没有 BTF / CO-RE | 对无调试信息的简单例子可以省略；作为 BPF 总览应补充，而且需要区分普通 ELF relocation 与 CO-RE relocation。 |

## 3. Driver 与 cc1：决定要做什么

例如：

```sh
clang -target bpfel -mcpu=v3 -O0 -c probe.c -o probe.o
```

Driver 解析参数、选择工具链、组织编译任务，向 cc1 传入目标 triple、CPU、优化级别及 `-emit-obj` 等参数。`-###` 可以查看生成的任务而不真正编译。

cc1 主线如下：

```text
cc1_main
  ├─ 构造 CompilerInstance / CompilerInvocation，初始化诊断与目标支持
  └─ ExecuteCompilerInvocation
      ├─ CreateFrontendAction
      │   └─ CreateFrontendBaseAction
      │       └─ EmitObjAction → CodeGenAction(Backend_EmitObj)
      └─ CompilerInstance::ExecuteAction
          ├─ PrepareToExecute
          ├─ createTarget → TargetInfo::CreateTargetInfo
          └─ 对每个输入文件
              ├─ BeginSourceFile
              ├─ Execute → CodeGenAction::ExecuteAction
              └─ EndSourceFile
```

这里有两种不同的目标对象：

- **Clang `TargetInfo`**：前端的数据类型宽度、对齐、内建宏及目标语义。
- **LLVM `BPFTargetMachine`**：后端的 DataLayout、Subtarget、指令选择、寄存器和代码生成配置。

`-S` 选择汇编文本输出；`-S -emit-llvm` 选择 LLVM IR 文本输出。这些 Action 的终点不同，不能套用完整的 `.o` 路径。

源码入口：[cc1_main.cpp][cc1]、[ExecuteCompilerInvocation.cpp][invocation]、[CompilerInstance.cpp][instance]。

## 4. 前端：预处理、AST 和 LLVM IR 生成

`BeginSourceFile` 准备 SourceManager、Preprocessor、ASTContext 和 ASTConsumer 等对象。代码生成 Action 创建 `BackendConsumer`，后者通过 `CreateLLVMCodeGen` 持有真正执行 AST → LLVM IR 的生成器。

```text
CodeGenAction::ExecuteAction
  └─ ASTFrontendAction::ExecuteAction
      └─ ParseAST
          ├─ Parser / Sema：解析并检查顶层声明和函数体
          ├─ Consumer->HandleTopLevelDecl
          │   └─ BackendConsumer → CodeGenerator
          │       └─ CodeGenModule::EmitTopLevelDecl
          │           └─ EmitGlobal → EmitGlobalDefinition
          │               └─ EmitGlobalFunctionDefinition
          │                   ├─ 创建/取得 llvm::Function，设置属性
          │                   └─ CodeGenFunction::GenerateCode
          │                       └─ EmitFunctionBody → 各种 Stmt / Expr lowering
          └─ Consumer->HandleTranslationUnit
              ├─ Gen->HandleTranslationUnit：完成延迟发射等收尾工作
              └─ EmitBackendOutput
```

这并不是“先把整个文件的 AST 全部构建完，才统一开始生成 IR”。正常路径会在顶层声明解析完成后回调 Consumer；某些声明和函数也可能延迟到翻译单元收尾时发射。

原笔记重点追到了函数和 section 属性的创建，还需补上 `CodeGenFunction::GenerateCode`：它才负责把函数体变成 LLVM IR 指令，例如 `load`、`store`、`icmp`、`br`、`call`、`ret`。

### section 属性从 C 到 ELF 的完整传递

```c
#define SEC(name) __attribute__((section(name), used))
SEC("kprobe/sys_execve")
int trace_exec(void *ctx) { return 0; }
```

```text
宏展开：__attribute__((section("kprobe/sys_execve"), used))
  → Sema::handleSectionAttr / mergeSectionAttr
  → FunctionDecl 上的 SectionAttr
  → CodeGenModule::GetOrCreateLLVMFunction / SetFunctionAttributes
  → llvm::Function::setSection("kprobe/sys_execve")
  → LLVM IR 中的 section "kprobe/sys_execve"
  → AsmPrinter::emitFunctionHeader
      → TargetLoweringObjectFile::SectionForGlobal
      → ELF 的显式 section 选择逻辑
      → MF->setSection(...)
      → OutStreamer->switchSection(MF->getSection())
  → ELF 中名为 kprobe/sys_execve 的代码 section
```

`section` 负责放置位置，`used` 用于要求保留发射；二者不是同一个属性。Clang 并不会因为这个字符串就在编译时注册 kprobe，程序类型和挂载点的解释属于加载器约定。

源码：[CodeGenAction.cpp][action]、[CodeGenModule.cpp][cgm]、[CodeGenFunction.cpp][cgf]、[SemaDeclAttr.cpp][attr]、[AsmPrinter.cpp][asm]。

## 5. IR 优化流水线：原笔记缺少的一大段

`EmitBackendOutput` 的普通编译路径进入 `EmitAssemblyHelper::EmitAssembly`：

```text
CreateTargetMachine
  → 创建 BPFTargetMachine / BPFSubtarget，确定 CPU、features 和 DataLayout
设置 Module 的 DataLayout
RunOptimizationPipeline       ← New Pass Manager，处理 LLVM IR
RunCodegenPipeline            ← Legacy Pass Manager，处理代码生成
```

此版本的中端使用 New PM，后端代码生成仍使用 Legacy PM。两个流水线都可能包含 LLVM IR Pass；所以后端 `addIRPasses()` 中列出的那些 Pass，并不等于 Clang 的全部 IR 优化。

New PM 通过 `PassBuilder` 构建优化流水线，并经 `MPM.run(*TheModule, MAM)` 执行。`BPFTargetMachine::registerPassBuilderCallbacks` 会插入 BPF 专用处理：

| 扩展位置 | BPF 加入的主要 Pass | 作用 |
| --- | --- | --- |
| Pipeline start | `BPFPreserveStaticOffsetPass(true)` | 保留需要维持的静态偏移表达 |
| Pipeline start | `BPFAbstractMemberAccessPass` | 处理用于 CO-RE 的抽象成员访问等信息 |
| Pipeline start | `BPFPreserveDITypePass` | 处理类型信息保留相关 intrinsic |
| Pipeline start | `BPFIRPeepholePass` | BPF 专用 IR 模式调整 |
| Early simplification | `BPFAdjustOptPass` | 调整优化行为，避免产生不适合 BPF 的形式 |
| Peephole | 带 `hoistCommonInsts(true)` 的 `SimplifyCFGPass` | 在对应扩展点调整 CFG |
| Scalar optimizer late | `BPFPreserveStaticOffsetPass(false)` | 后期处理之前保留的偏移表达 |

这些是插入点，不能把表格当成一份不带条件的完整执行列表。通用优化也可能多次触发扩展点；函数属性和 Pass 自身条件会影响实际执行及效果。

**`-O0` 也经过 `RunOptimizationPipeline`。** `buildO0DefaultPipeline` 包含必要处理，例如 AlwaysInliner，并调用多个扩展点。本文实测在 `-O0` 日志中也能看到上述多个 BPF IR Pass。

`-O2` 则增加常规的内联、标量、循环等优化，再进入机器代码生成。`-O0` 输出往往保留更多栈读写；不能以一次 `-O0` 调试的分支结果代表所有 BPF 编译。

源码：[BackendUtil.cpp][backend]、[PassBuilderPipelines.cpp][pipelines]、[BPFTargetMachine.cpp][tm]。

## 6. 代码生成流水线：先组装 Pass，再执行

`RunCodegenPipeline` 创建 `legacy::PassManager CodeGenPasses`：

```text
AddEmitPasses
  └─ LLVMTargetMachine::addPassesToEmitFile
      ├─ addPassesToGenerateCode
      │   ├─ 创建 BPFPassConfig / 配置 MachineModuleInfo
      │   ├─ PassConfig->addISelPasses()
      │   └─ PassConfig->addMachinePasses()
      ├─ addAsmPrinter：创建 MC Streamer，并加入 BPFAsmPrinter
      └─ 加入 FreeMachineFunction

CodeGenPasses.run(*TheModule)   ← 到这里才真正执行
```

构建阶段可能因依赖关系创建分析 Pass；运行阶段也会按需取得分析。DominatorTree、LoopInfo、AliasAnalysis、BlockFrequency 等服务于转换、检查或诊断，不应全部画成代码表示发生变化的独立阶段。

### 指令选择前的 IR lowering

主干顺序是：

```text
addISelPasses
  → 通用 pre-isel intrinsic lowering、宽整数除法/浮点转换展开等
  → BPFPassConfig::addIRPasses
      → AtomicExpand
      → BPFCheckAndAdjustIR
      → TargetPassConfig::addIRPasses
  → addCodeGenPrepare                  [受优化级别等条件影响]
  → addPassesToHandleExceptions
  → addISelPrepare
  → addCoreISelPasses
      → BPFPassConfig::addInstSelector
          → BPFDAGToDAGISel
      → FinalizeISel
```

`BPFCheckAndAdjustIR` 检查某些不合法的 CO-RE relocation global 使用，调整 min/max 等模式，并移除部分为保护优化语义而引入的 BPF builtin/intrinsic。它只是编译器中的检查和整理，**不是内核 BPF verifier**。

`BPFMCAsmInfo` 设置 `ExceptionsType = ExceptionHandling::DwarfCFI`，因此加入 `DwarfEHPrepare`。普通无异常 C 函数通常没有可处理的异常结构；加入该 Pass 也不能据此推出 BPF 支持通用 C++ 异常运行时。

源码：[LLVMTargetMachine.cpp][llvmtm]、[TargetPassConfig.cpp][tpc]、[BPFCheckAndAdjustIR.cpp][checkir]、[BPFMCAsmInfo.h][mcinfo]。

## 7. SelectionDAG：LLVM IR 变为 BPF MachineInstr

### 选择了哪一种 ISel？

本版本 BPF 默认主路径是 `BPFDAGToDAGISel`。`BPFSubtarget` 同时构造了 GlobalISel 的 CallLowering、LegalizerInfo、RegisterBankInfo 和 InstructionSelector，但默认流水线并不会因此自动运行 `IRTranslator → Legalizer → RegBankSelect → InstructionSelect`。

还有一个容易误判的细节：通用配置在 `-O0` 下可能开启 FastISel 意愿，但 BPF 没有提供目标专用 `createFastISel` 实现，基类返回空指针，所以这里仍走 DAG lowering。**FastISel 与 RegAllocFast 是两个完全不同的选择。**

### 一个函数的处理过程

```text
MachineFunctionPass::runOnFunction
  → MachineModuleInfo::getOrCreateMachineFunction
  → BPFDAGToDAGISel / SelectionDAGISel::runOnMachineFunction
      → 初始化 DAG、FunctionLoweringInfo、寄存器与基本块映射
      → SelectAllBasicBlocks
          → LowerArguments → BPFTargetLowering::LowerFormalArguments
          → 遍历基本块，SelectionDAGBuilder::visit 构建 DAG
              → call / ret 等借助目标 lowering
          → CodeGenAndEmitDAG
              → Combine(BeforeLegalizeTypes)
              → LegalizeTypes
              → 按需再次 Combine
              → LegalizeVectors，必要时再次合法化类型并 Combine
              → Legalize：操作合法化
              → Combine(AfterLegalizeDAG)
              → DoInstructionSelection
                  → BPFDAGToDAGISel::Select
                  → 自定义选择，或 SelectCode 的 TableGen 匹配表
              → CreateScheduler / Run
              → EmitSchedule / InstrEmitter：生成 MachineInstr
      → 收尾，例如 live-in copies
```

合法化决定 IR 的类型和操作如何用目标支持的形式表示：拆分、扩展、自定义 lowering，或在不支持时诊断。它发生在最终指令匹配之前，是理解后端的关键。

`LowerFormalArguments`、`LowerCall`、`LowerReturn` 结合 `BPFCallingConv.td` 处理 ABI：参数使用 `R1–R5` 或对应的 32 位视图，返回值使用 `R0/W0`；`R10` 是帧指针。这里创建 live-in 和虚拟寄存器之间的关系，之后仍需寄存器分配。此版本不支持的栈传参、可变参数函数等会在 lowering 中诊断。

TableGen 在 **LLVM 构建时** 根据 `.td` 生成 `BPFGenDAGISel.inc` 等文件。编译用户的 `probe.c` 时执行的是已经生成并编入后端的匹配代码，不会重新运行 TableGen。

这里的 DAG 调度与后面优化寄存器分配路径中的 `MachineScheduler` 不同：前者对选好的 DAG 节点排序并发射 MI，后者处理已有机器指令。原笔记中的 `createSourceListDAGScheduler` 符合默认 `-O0` 情况，但不应固定推广到所有优化级别和调度选项。

源码：[MachineFunctionPass.cpp][mfpass]、[SelectionDAGISel.cpp][dag]、[BPFISelDAGToDAG.cpp][bpfisel]、[BPFISelLowering.cpp][lowering]。

## 8. Machine IR：寄存器分配、栈布局和最终整理

`FinalizeISel` 完成指令选择收尾，随后进入 `addMachinePasses` 配置的处理。

| 阶段 | 默认 `-O0` | 默认 `-O2` |
| --- | --- | --- |
| Machine SSA 优化 | 不进入完整优化路径；加入 `LocalStackSlotPass` | BPF SimplifyPatchable、通用 Machine SSA 优化；满足 ALU32 等条件时加入 BPF MI peephole |
| 分配前准备 | `PHIElimination`、`TwoAddressInstructionPass` | 还包括活跃性分析、寄存器合并、MachineScheduler 等 |
| 分配与改写 | `RegAllocFast`，分配时直接改写并按需 spill/reload | 默认 `RAGreedy`，之后 `VirtRegRewriter` 等 |
| 栈帧 | PEI 计算栈对象位置、消除 FrameIndex | 同样需要 PEI，并有更多优化 |
| 伪指令 | `ExpandPostRA` 等 | `ExpandPostRA` 等 |
| BPF 发射前处理 | 加入 `BPFMIPreEmitChecking`；其内部可因 `optnone` 跳过 | 加入 checking，默认还加入 `BPFMIPreEmitPeephole` |

这张表提取的是阶段差异，不是完整 Pass 列表。`LocalStackSlotPass` 也不等于“全部栈布局已经完成”；最终栈位置仍由后面的帧处理确定。

**寄存器分配解决虚拟寄存器到物理寄存器的映射。** 压力过大时通过 `BPFInstrInfo::storeRegToStackSlot` / `loadRegFromStackSlot` 插入 spill/reload。`RegAllocFast` 的“Fast”指编译开销取向，不保证生成的程序更快。

**PEI 解决栈对象的具体地址。** BPF 的 FrameIndex 最终转为基于 `R10` 的偏移，必要时展开地址计算。`BPFRegisterInfo` 保留 `R10` 及伪栈指针 `R11`，不能把它们当作普通可分配寄存器。

本版本 `BPFFrameLowering::emitPrologue` / `emitEpilogue` 为空，`determineCalleeSaves` 还清除了 `R6–R9` 的通用保存集合。因此 PEI 确实运行，并不意味着会生成常规 CPU 那样的 push/pop 序言。源码中的默认栈大小诊断阈值是 512 字节；修改编译器阈值也不等于改变加载环境的限制。

`ExpandPostRA` 可以将 `COPY` 转成目标物理寄存器复制指令，以及展开目标伪指令。此阶段之后仍可能有检查、调试信息和布局相关 Pass。

原笔记中的 `BPFMIPreEmitChecking` 主要检查特定原子指令结果的非法使用；它既不是“只要运行就会修改代码”，也不是所有优化级别下都无事可做。

源码：[TargetPassConfig.cpp][tpc]、[RegAllocFast.cpp][rafast]、[RegAllocGreedy.cpp][ragreedy]、[BPFFrameLowering.cpp][frame]、[BPFRegisterInfo.cpp][regs]、[BPFMIChecking.cpp][micheck]。

## 9. AsmPrinter 与 MC：从机器指令到 ELF

`BPFAsmPrinter` 是一个机器函数 Pass。它处理函数符号、section、函数体指令，以及模块收尾的全局数据、调试信息等；不只是打印助记符。

```text
BPFAsmPrinter / AsmPrinter
  → emitFunctionHeader：选择 ELF section，发射标签等
  → emitFunctionBody
      → BPFAsmPrinter::emitInstruction
          → 如适用，BTFDebug::InstLower 处理相关指令
          → 否则 BPFMCInstLower::Lower：MachineInstr → MCInst
          → EmitToStreamer
              → MCObjectStreamer / MCELFStreamer
                  → BPFMCCodeEmitter::encodeInstruction
                      → TableGen 生成的 getBinaryCodeForInstr
                      → 指令字节 + MCFixup
  → AsmPrinter::doFinalization
      → 全局数据、元数据等收尾
      → OutStreamer->finish()
          → MCELFStreamer / MCObjectStreamer::finishImpl
              → MCAssembler::Finish
                  → layout：确定 section / fragment / symbol 的位置
                  → 求值和应用 fixup；必要时记录 relocation
                  → ELF Object Writer::writeObject
```

几个组件的职责要分清：

| 组件 | 职责 |
| --- | --- |
| `BPFMCInstLower` | 将机器操作数降为 MC 寄存器、立即数、符号表达式 |
| `BPFMCCodeEmitter` | 编码指令；位置尚未确定的符号引用产生 fixup |
| `BPFAsmBackend` | 提供 BPF fixup 的修补规则和目标对象写入器 |
| `BPFELFObjectWriter` | 提供 ELF 的 BPF 目标信息及 relocation 类型映射 |
| 通用 ELF Object Writer | 输出 ELF 头、section、符号表、重定位表等文件结构 |

**fixup 是汇编过程中的待修补项，relocation 是写入目标文件、交给后续工具处理的记录。** 两者不是一一等价：本地跳转通常可以在汇编布局后解决，全局符号地址等可能需要保留重定位。

大部分 BPF 指令占 8 字节；`LD_imm64` 等占两个指令槽，即 16 字节。编码器分别处理 opcode、寄存器位域、偏移和立即数，并考虑大小端，不能把 `CB.push_back(Value >> 56)` 理解为完整的编码算法。

普通 `clang -c` 直接走对象 streamer，不必先输出 `.s` 再调用外部汇编器。`clang -S` 则选择文本 streamer；同一套 AsmPrinter 可以服务两种输出。

源码：[BPFAsmPrinter.cpp][bpfasm]、[BPFMCInstLower.cpp][mclower]、[BPFMCCodeEmitter.cpp][emitter]、[BPFAsmBackend.cpp][asmbackend]、[BPFELFObjectWriter.cpp][elfwriter]、[MCAssembler.cpp][mcasm]。

## 10. BTF、CO-RE 与编译边界

`-g` 带来的调试信息在 BPF 中还有 BTF 用途。`BPFAsmPrinter::doInitialization` 在模块具有调试编译单元且目标支持调试信息时注册 `BTFDebug`。

- `.BTF` 保存类型、字符串及相关元数据。
- `.BTF.ext` 保存函数、行号信息，并可包含 CO-RE relocation 记录。
- `preserve_access_index` 属性或相关 builtin 使前端保留访问路径语义，BPF IR Pass、机器指令处理和 `BTFDebug` 协作生成可供加载器使用的记录。

**存在 `.BTF.ext` 不等于存在 CO-RE relocation。** 普通 `-g` 程序也可以只有函数和行号信息。本文实测普通示例的 `core_relo_len = 0`，另一个带 `preserve_access_index` 的最小示例为 `28`。

还要区分两类重定位：

| 类型 | 示例 | 后续用途 |
| --- | --- | --- |
| ELF relocation | 指令引用全局符号时的 `R_BPF_64_64` | 对象链接/加载时处理符号和地址 |
| CO-RE relocation | `.BTF.ext` 中记录字段访问路径、重定位种类等 | 加载器结合目标 BTF 调整字段偏移等信息 |

编译器输出 `.o` 后，加载器还要处理对象、数据/map、符号和 CO-RE 等信息，再将程序交给内核。内核 verifier 检查安全性；JIT 或解释器执行属于后续阶段。**LLVM IR Verifier、BPF 编译器检查 Pass、内核 verifier 是三种不同的检查。** 本文的本机验证止于目标文件，不声称已通过内核验证或实际挂载。

源码：[BPFAbstractMemberAccess.cpp][ama]、[BTFDebug.cpp][btf]。

## 11. 可复现实验：把调用链和输出对起来

以下命令对应本文核对时使用的 LLVM 18.1.8 工具。示例刻意不依赖内核头文件，只用于观察编译器；`sample_ctx` 不是实际 kprobe 上下文定义。

```sh
export LLVM_BIN=/opt/llvm-project/build/bin
mkdir -p /tmp/bpf-pipeline-demo
cd /tmp/bpf-pipeline-demo

cat > probe.c <<'EOF'
#define SEC(name) __attribute__((section(name), used))
struct sample_ctx { unsigned long value; };
volatile unsigned long threshold = 7;

SEC("kprobe/sys_execve")
int trace_exec(struct sample_ctx *ctx) {
    return ctx->value > threshold;
}

char _license[] SEC("license") = "GPL";
EOF

# 查看 Driver 组织的 cc1 参数。
"$LLVM_BIN/clang" -target bpfel -mcpu=v3 -O0 -c probe.c -o probe.o -###

# 观察 AST 中的声明属性。
"$LLVM_BIN/clang" -target bpfel -Xclang -ast-dump -fsyntax-only probe.c

# 观察 LLVM IR；O0 也经过最小 IR 流水线。
"$LLVM_BIN/clang" -target bpfel -mcpu=v3 -O0 -S -emit-llvm probe.c -o probe.ll

# 同时记录 New PM 的 IR Pass 和 Legacy PM 的代码生成 Pass。
"$LLVM_BIN/clang" -target bpfel -mcpu=v3 -O0 -c probe.c -o probe-O0.o \
  -Xclang -fdebug-pass-manager -mllvm -debug-pass=Executions 2> O0-passes.log
"$LLVM_BIN/clang" -target bpfel -mcpu=v3 -O2 -g -c probe.c -o probe-O2.o \
  -Xclang -fdebug-pass-manager -mllvm -debug-pass=Executions 2> O2-passes.log

# 在指令选择收尾之后停下，观察寄存器分配之前的 Machine IR。
"$LLVM_BIN/llc" -mtriple=bpfel -mcpu=v3 -O0 \
  -stop-after=finalize-isel probe.ll -o probe.mir

# 查看 ELF、section、重定位与实际指令编码。
"$LLVM_BIN/llvm-readelf" -h -S -r probe-O2.o
"$LLVM_BIN/llvm-objdump" -d probe-O2.o
```

本次实测结果：

| 检查项 | 观察结果 |
| --- | --- |
| `-O0` 的 New PM 日志 | 有 `BPFAbstractMemberAccessPass`、`BPFPreserveDITypePass` 等 BPF IR Pass |
| `-O0` 后端日志 | BPF DAG ISel、Fast Register Allocator、PEI、BPF Assembly Printer |
| `-O2 -g` 后端日志 | BPF DAG ISel、Greedy Register Allocator、Virtual Register Rewriter、BPF peephole |
| 指令选择后的 MIR | 可见 `%0:gpr = COPY $r1`、`LD_imm64 @threshold`、`PHI`、栈 FrameIndex 和虚拟寄存器 |
| ELF header | `ELF64`、little endian、`REL`、`EM_BPF` |
| ELF section | `kprobe/sys_execve`、`license`、`.BTF`、`.BTF.ext` 等 |
| 代码重定位 | `.relkprobe/sys_execve` 中存在针对 `threshold` 的 `R_BPF_64_64` |
| 反汇编 | `LD_imm64` 对应 16 字节；其余这里的普通指令为 8 字节；函数以 `exit` 结束 |

例如优化后的反汇编中有：

```text
0: r1 = *(u64 *)(r1 + 0x0)
1: r2 = 0x0 ll                 # 占两个槽；threshold 地址尚由 relocation 表示
3: r2 = *(u64 *)(r2 + 0x0)
4: w0 = 0x1
5: if r1 > r2 goto +0x1
6: w0 = 0x0
7: exit
```

这里的 `r2 = 0x0 ll` 不是编译器把全局变量地址错误地算成了零；需要连同 relocation 一起理解。

可另建最小 CO-RE 输入：

```c
struct task { int pid; } __attribute__((preserve_access_index));
__attribute__((section("kprobe/demo"), used))
int read_pid(struct task *p) { return p->pid; }
```

用 `-target bpfel -mcpu=v3 -O2 -g -c` 编译，检查 `.BTF.ext` 头部的 `core_relo_len`。本次为非零；这验证了编译端生成 CO-RE 记录，不代表这个示意程序可直接在实际内核挂载。

## 12. 源码阅读顺序

如果只想抓住主线，建议按下面顺序设断点或阅读；分析 Pass 的内部调度细节可以在需要时再追。

1. `cc1_main` → `ExecuteCompilerInvocation` → `CompilerInstance::ExecuteAction`。
2. `CodeGenAction::CreateASTConsumer` → `ParseAST` → `BackendConsumer::HandleTopLevelDecl`。
3. `CodeGenModule::EmitGlobalFunctionDefinition` → `CodeGenFunction::GenerateCode`。
4. `BackendConsumer::HandleTranslationUnit` → `EmitAssemblyHelper::EmitAssembly`。
5. 分开观察 `RunOptimizationPipeline` 与 `RunCodegenPipeline`。
6. `BPFPassConfig` 的 `addIRPasses`、`addInstSelector`、`addMachineSSAOptimization`、`addPreEmitPass`。
7. `SelectionDAGISel::CodeGenAndEmitDAG` → `BPFDAGToDAGISel::Select`。
8. `RegAllocFast` 或 `RAGreedy` → PEI → `BPFRegisterInfo::eliminateFrameIndex`。
9. `BPFAsmPrinter::emitInstruction` → `BPFMCCodeEmitter::encodeInstruction`。
10. `AsmPrinter::doFinalization` → `MCAssembler::Finish` → ELF writer。

阅读时始终区分三件事：**当前处理哪一种 IR、当前是在配置还是执行 Pass、某个条件是目标固定规则还是本次输入的特例。**

[cc1]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/tools/driver/cc1_main.cpp
[invocation]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/FrontendTool/ExecuteCompilerInvocation.cpp
[instance]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/Frontend/CompilerInstance.cpp
[action]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/CodeGen/CodeGenAction.cpp
[cgm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/CodeGen/CodeGenModule.cpp
[cgf]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/CodeGen/CodeGenFunction.cpp
[attr]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/Sema/SemaDeclAttr.cpp
[backend]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/clang/lib/CodeGen/BackendUtil.cpp
[pipelines]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Passes/PassBuilderPipelines.cpp
[tm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFTargetMachine.cpp
[llvmtm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/LLVMTargetMachine.cpp
[tpc]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/TargetPassConfig.cpp
[checkir]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFCheckAndAdjustIR.cpp
[mcinfo]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/MCTargetDesc/BPFMCAsmInfo.h
[mfpass]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/MachineFunctionPass.cpp
[dag]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/SelectionDAG/SelectionDAGISel.cpp
[bpfisel]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFISelDAGToDAG.cpp
[lowering]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFISelLowering.cpp
[rafast]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/RegAllocFast.cpp
[ragreedy]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/RegAllocGreedy.cpp
[frame]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFFrameLowering.cpp
[regs]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFRegisterInfo.cpp
[micheck]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFMIChecking.cpp
[asm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/CodeGen/AsmPrinter/AsmPrinter.cpp
[bpfasm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFAsmPrinter.cpp
[mclower]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFMCInstLower.cpp
[emitter]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/MCTargetDesc/BPFMCCodeEmitter.cpp
[asmbackend]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/MCTargetDesc/BPFAsmBackend.cpp
[elfwriter]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/MCTargetDesc/BPFELFObjectWriter.cpp
[mcasm]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/MC/MCAssembler.cpp
[ama]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BPFAbstractMemberAccess.cpp
[btf]: https://github.com/llvm/llvm-project/blob/llvmorg-18.1.8/llvm/lib/Target/BPF/BTFDebug.cpp
