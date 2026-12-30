# LLVM CodeGen · 分节去向

[回到索引](README.md) · [校读证据](../llvm-codegen/README.md)

源节按文件内的数字标题定位，括号中为起始行。去向表示讨论这一问题的章节，可能仅提炼原理。总结、书目不重复登记。

## [LLVM CodeGen第 1 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch1.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [1.1 LLVM 设计思路分析](../../../inside-llvm-codegen/inside-llvm-codegen-ch1.md#L5)（5） | 2、4 | 取模型与约束，暂缓源码 |
| [1.2 LLVM 主要子项目](../../../inside-llvm-codegen/inside-llvm-codegen-ch1.md#L58)（58） | 2、59 | 取模型与约束，暂缓源码 |
| [1.3 LLVM 构建与调试](../../../inside-llvm-codegen/inside-llvm-codegen-ch1.md#L77)（77） | 3 | 取模型与约束，暂缓源码 |
| [1.4 LLVM 在线工具与端到端实验](../../../inside-llvm-codegen/inside-llvm-codegen-ch1.md#L154)（154） | 3 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 2 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch2.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [2.1 IR 分类](../../../inside-llvm-codegen/inside-llvm-codegen-ch2.md#L44)（44） | 19 | 主题合讲 |
| [2.2 CFG 的基本块与构建](../../../inside-llvm-codegen/inside-llvm-codegen-ch2.md#L247)（247） | 25 | 主题合讲 |
| [2.3 静态单赋值](../../../inside-llvm-codegen/inside-llvm-codegen-ch2.md#L289)（289） | 32、33 | 跨章展开 |

## [LLVM CodeGen第 3 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [3.1 半格、格与不动点](../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L31)（31） | 28 | 主题合讲 |
| [3.2 数据流分析原理及描述](../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L140)（140） | 26、29 | 跨章展开 |
| [3.3 数据流方程示例](../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L387)（387） | 27 | 主题合讲 |
| [3.4 扩展阅读：数据流的遍历性能分析](../../../inside-llvm-codegen/inside-llvm-codegen-ch3.md#L667)（667） | 29 | 主题合讲 |

## [LLVM CodeGen第 4 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch4.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [4.1 支配和逆支配](../../../inside-llvm-codegen/inside-llvm-codegen-ch4.md#L31)（31） | 30 | 主题合讲 |
| [4.2 支配树和支配边界的实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch4.md#L200)（200） | 30、33 | 取模型与约束，暂缓源码 |
| [4.3 扩展阅读：支配树相关小课堂](../../../inside-llvm-codegen/inside-llvm-codegen-ch4.md#L359)（359） | 30 | 主题合讲 |

## [LLVM CodeGen第 5 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch5.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [5.1 自然循环](../../../inside-llvm-codegen/inside-llvm-codegen-ch5.md#L57)（57） | 31 | 主题合讲 |
| [5.2 LLVM 的循环实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch5.md#L114)（114） | 31、37 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 6 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch6.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [6.1 目标描述语言](../../../inside-llvm-codegen/inside-llvm-codegen-ch6.md#L33)（33） | 41、42 | 取模型与约束，暂缓源码 |
| [6.2 TableGen 工具链](../../../inside-llvm-codegen/inside-llvm-codegen-ch6.md#L322)（322） | 42 | 取模型与约束，暂缓源码 |
| [6.3 扩展阅读：如何在 TD 文件中定义匹配](../../../inside-llvm-codegen/inside-llvm-codegen-ch6.md#L661)（661） | 42 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 7 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch7.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [7.1 指令选择的处理流程](../../../inside-llvm-codegen/inside-llvm-codegen-ch7.md#L32)（32） | 41、42 | 跨章展开 |
| [7.2 SelectionDAGISel 算法分析](../../../inside-llvm-codegen/inside-llvm-codegen-ch7.md#L74)（74） | 42 | 取模型与约束，暂缓源码 |
| [7.3 快速指令选择算法分析](../../../inside-llvm-codegen/inside-llvm-codegen-ch7.md#L678)（678） | 42 | 取模型与约束，暂缓源码 |
| [7.4 全局指令选择算法原理与实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch7.md#L787)（787） | 42 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 8 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [8.1 LLVM 指令调度](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L31)（31） | 43 | 主题合讲 |
| [8.2 Linearize 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L124)（124） | 43 | 取模型与约束，暂缓源码 |
| [8.3 Fast 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L202)（202） | 43 | 取模型与约束，暂缓源码 |
| [8.4 BURR List 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L250)（250） | 43 | 取模型与约束，暂缓源码 |
| [8.5 Source List 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L340)（340） | 43 | 取模型与约束，暂缓源码 |
| [8.6 Hybrid List 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L360)（360） | 43 | 取模型与约束，暂缓源码 |
| [8.7 Pre-RA-MISched 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L383)（383） | 43 | 取模型与约束，暂缓源码 |
| [8.8 Post-RA-TDList 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L721)（721） | 43 | 取模型与约束，暂缓源码 |
| [8.9 Post-RA-MISched 调度器](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L801)（801） | 43 | 取模型与约束，暂缓源码 |
| [8.10 循环调度](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L835)（835） | 56 | 主题合讲 |
| [8.11 扩展阅读：调度算法的影响因素](../../../inside-llvm-codegen/inside-llvm-codegen-ch8.md#L1454)（1454） | 43 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 9 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [9.1 前期尾代码重复](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L47)（47） | 48 | 主题合讲 |
| [9.2 PHI 优化](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L195)（195） | 33、36 | 跨章展开 |
| [9.3 栈着色](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L224)（224） | 47 | 主题合讲 |
| [9.4 栈槽分配](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L441)（441） | 47 | 主题合讲 |
| [9.5 死指令消除](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L453)（453） | 36 | 主题合讲 |
| [9.6 ILP 优化之 If-Conversion](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L487)（487） | 43、58 | 跨章展开 |
| [9.7 循环不变量外提](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L666)（666） | 37 | 主题合讲 |
| [9.8 公共子表达式消除](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L701)（701） | 35 | 主题合讲 |
| [9.9 代码下沉](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L776)（776） | 37 | 主题合讲 |
| [9.10 窥孔优化](../../../inside-llvm-codegen/inside-llvm-codegen-ch9.md#L808)（808） | 48 | 主题合讲 |

## [LLVM CodeGen第 10 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [10.1 寄存器分配流程解析](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L35)（35） | 44、46 | 跨章展开 |
| [10.2 寄存器分配涉及的 Pass](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L301)（301） | 33、44、46 | 跨章展开 |
| [10.3 Fast 算法实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L1114)（1114） | 46 | 取模型与约束，暂缓源码 |
| [10.4 Basic 算法实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L1236)（1236） | 46 | 取模型与约束，暂缓源码 |
| [10.5 Greedy 算法实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L1481)（1481） | 46 | 取模型与约束，暂缓源码 |
| [10.6 PBQP 算法实现](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L1944)（1944） | 46 | 取模型与约束，暂缓源码 |
| [10.7 扩展阅读：图着色分配](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L2231)（2231） | 45 | 主题合讲 |
| [10.8 4种算法对比](../../../inside-llvm-codegen/inside-llvm-codegen-ch10.md#L2309)（2309） | 46 | 取模型与约束，暂缓源码 |

## [LLVM CodeGen第 11 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [11.1 函数栈帧生成以及相关优化](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md#L49)（49） | 47 | 主题合讲 |
| [11.2 MIR 优化](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md#L267)（267） | 48 | 主题合讲 |
| [11.3 MIR 指令变换和调度](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md#L371)（371） | 43、48 | 跨章展开 |
| [11.4 MIR 信息收集及布局优化](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md#L383)（383） | 48 | 主题合讲 |
| [11.5 扩展阅读：后缀树构造和应用](../../../inside-llvm-codegen/inside-llvm-codegen-ch11.md#L787)（787） | 48 | 主题合讲 |

## [LLVM CodeGen第 12 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch12.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [12.1 MC](../../../inside-llvm-codegen/inside-llvm-codegen-ch12.md#L33)（33） | 48 | 主题合讲 |
| [12.2 机器码生成过程](../../../inside-llvm-codegen/inside-llvm-codegen-ch12.md#L99)（99） | 48、49 | 跨章展开 |

## [LLVM CodeGen第 13 章](../../../inside-llvm-codegen/inside-llvm-codegen-ch13.md)

| 原节与定位 | 新书章号 | 取舍 |
|---|---|---|
| [13.1 适配新后端的各个阶段](../../../inside-llvm-codegen/inside-llvm-codegen-ch13.md#L25)（25） | 40、59 | 取模型与约束，暂缓源码 |
| [13.2 添加新后端所需要的适配](../../../inside-llvm-codegen/inside-llvm-codegen-ch13.md#L108)（108） | 59 | 取模型与约束，暂缓源码 |
