# 从一条指令读到 LLVM 源码

[核查总览](README.md) · [CodeGen 逐图核查](llvm-codegen.md) · [随书实验](../../../examples/README.md)

《指南》里的寄存器分配图可以解释一件事。只要两个值不需要同时保留，就有可能共用一个位置。再追问一步，在真正的编译结果里，这一刻发生在哪里？

## 先对照同一条指令

从 [sum.c](../../../examples/sum.c) 的求和循环开始。先不读大段 C++，在 AArch64 的两份机器中间表示里找到 bb.4 的清位指令。只看操作数，暂时略去属性。

| 观察点 | 输入一 | 输入二 | 输出 | 立刻要检查的事 |
|---|---|---|---|---|
| [重写前第 163 行](../../../examples/aarch64/sum.before-ra-rewrite.mir#L163) | %17 | %17 | %18 | 前一行加载给谁，后一条加法读谁 |
| [重写后第 140 行](../../../examples/aarch64/sum.after-ra-rewrite.mir#L140) | w10 | w10 | w10 | 两次读取都取旧值，写入后才是新值 |

用手遮住输出列。假如第一个源读完就清空 w10，第二个源会读到什么？这里的 killed 表示旧值在这条指令处用完。对这条允许输入输出重叠的指令，两个源都能读到原值。再看上一行的 early-clobber，提前写入的结果要单独检查。可以对照[第 44 章](../../../07-code-generation/44.md)和[第 46 章](../../../07-code-generation/46.md)里的读写时刻。

两份快照截在 virtregrewriter 的两侧。它们证明最终用了同一只寄存器。单凭快照无法还原分配器试过哪些候选、是否曾经驱逐别的值，也不能推断每台机器都选 w10。

## 带着四个问题查版本固定的文件

[原书版本与校订基线](../../../../inside-llvm-codegen/README.md)区分了 LLVM 15 系列和 18.1.8。以下沿用[第 10 章源码入口](../../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L2412)记录的 llvmorg-18.1.8 提交。链接用于定位阅读，未在本次图表核查中重新构建编译器。

| 要查的问题 | 对应《指南》 | LLVM 18.1.8 的阅读入口 |
|---|---|---|
| φ 的来边何时变成复制？ | [第 33 章](../../../05-program-analysis/33.md) | [PHIElimination.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/PHIElimination.cpp#L269) |
| 如何表示一个值的活跃范围，试一只物理寄存器时如何检查干涉？ | [第 44 章](../../../07-code-generation/44.md) | [LiveIntervals.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/LiveIntervals.cpp#L196)、[LiveRegMatrix.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/LiveRegMatrix.cpp#L146) |
| 如果没有立即可用的位置，Greedy 还会尝试什么？ | [第 45 章](../../../07-code-generation/45.md)、[第 46 章](../../../07-code-generation/46.md) | [RegAllocGreedy.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/RegAllocGreedy.cpp#L305)、[SplitKit.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/SplitKit.cpp) |
| 何时把已选定的位置写回机器指令？ | [重写前后实验](../../../examples/README.md#L44) | [VirtRegMap.cpp](https://github.com/llvm/llvm-project/blob/3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff/llvm/lib/CodeGen/VirtRegMap.cpp#L535) |

回到[逐项核查](llvm-codegen.md)，搜索码02-016、码02-017 比较两种放置临时量的办法。再看码10-024，试着在纸上构造一种情形，每只候选寄存器都在某个时刻被占用，却从未有一刻全部占满。它能解释为什么拆分区间可能有用。
