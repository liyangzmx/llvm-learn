# 中英文术语与易混点

[全书目录](README.md) · [符号](NOTATION.md) · [按原书查找](review/coverage/README.md)

按第一次需要它的顺序排列。相同的缩写在不同篇中可能有不同对象。

## 读入与理解程序

| 中文 | 英文 | 怎么认出它 |
|---|---|---|
| 翻译单元 | translation unit | [第 4 章](01-introduction/04.md)中可分别编译的源码单元，含预处理带来的内容 |
| 词素 | lexeme | 源文件中这一次出现的实际字符，例如 sum |
| 词法单元 | token | [第 5 章](02-front-end/05.md)中交给分析器的类别与属性。虎书也用词法单词 |
| 模式 | pattern | 规定哪一类词素可以被识别的规则 |
| 正则语言 | regular language | [第 6 章](02-front-end/06.md)中能用形式正则式描述的串集合 |
| 有限自动机 | finite automaton | 有限个状态与转移。龙书也写有穷自动机 |
| NFA / DFA | nondeterministic / deterministic finite automaton | [第 7 章](02-front-end/07.md)中，同一输入可能保留多个活跃状态，或在完整转移表中只有唯一后继 |
| 闭包 | closure | [第 8 章](02-front-end/08.md)中，从集合出发反复沿规定关系扩展，直到不能再增加 |
| 上下文无关文法 | context-free grammar, CFG | [第 9 章](02-front-end/09.md)中产生式左侧是单个非终结符 |
| 二义性 | ambiguity | 同一个句子允许两棵不同的语法分析树 |
| 可空 | nullable | 能用零步或多步推导得到空串 |
| FIRST / FOLLOW | first / follow sets | [第 11 章](02-front-end/11.md)中分别问可能以什么开头、某个非终结符后面可能跟什么 |
| 句柄 | handle | [第 12 章](02-front-end/12.md)中，逆转最右推导时本步应被归约的产生式右部及其位置 |
| 项目 | LR item | [第 13 章](02-front-end/13.md)中以圆点表示一条产生式已经识别到哪里 |
| 抽象语法树 | abstract syntax tree, AST | [第 15 章](03-semantics/15.md)中突出运算和程序结构，省去部分语法细节 |
| 综合属性 / 继承属性 | synthesized / inherited attribute | [第 16 章](03-semantics/16.md)中区分从孩子汇总与从周围上下文传入的信息 |
| 绑定 | binding | [第 17 章](03-semantics/17.md)中将使用点与具体声明关联，不只比较名字 |
| 左值 | lvalue | [第 18 章](03-semantics/18.md)中涉及对象的表达式。并非所有左值都可修改 |

## 表示与分析

| 中文 | 英文 | 怎么认出它 |
|---|---|---|
| 中间表示 | intermediate representation, IR | [第 19 章](04-ir-and-runtime/19.md)中为后续分析、变换约定的程序表达 |
| 有向无环图 | directed acyclic graph, DAG | [第 20 章](04-ir-and-runtime/20.md)中共享子表达式仍可按依赖先后计算 |
| 回填 | backpatching | [第 21 章](04-ir-and-runtime/21.md)中目标尚未确定时先记下待补跳转 |
| 活动记录 | activation record | [第 23 章](04-ir-and-runtime/23.md)中一次调用所需的状态。栈帧指它在具体栈布局中的承载 |
| 静态链 | static link | [第 24 章](04-ir-and-runtime/24.md)中指向词法父环境，区别于调用者关系 |
| 控制流图 | control-flow graph, CFG | [第 25 章](05-program-analysis/25.md)中节点是基本块，边表示可能的执行转移 |
| 到达定值 | reaching definitions | [第 27 章](05-program-analysis/27.md)中能沿某条路径来到此处且中途未被覆盖的定义 |
| 活跃性 | liveness | 当前值将来可能在被覆盖前读到。虎书也写活跃分析 |
| 可用表达式 | available expression | 每条相关来路都算过，且所需值此后未被破坏 |
| 偏序 | partial order | 允许两个元素不可比较 |
| 半格与格 | semilattice / lattice | [第 28 章](05-program-analysis/28.md)中分别保证一侧、两侧的二元确界存在 |
| 不动点 | fixed point | 代入传递函数后值不变。存在性、唯一性、迭代终止是不同命题 |
| 工作表 | worklist | [第 29 章](05-program-analysis/29.md)中等待重新计算的节点集合或队列 |
| 支配 | dominance | [第 30 章](05-program-analysis/30.md)中，所有从入口到目标的路径都要经过某节点。虎书用必经 |
| 支配边界 | dominance frontier | 支配某个前驱，却不严格支配汇入块的位置 |
| 回边 | back edge | [第 31 章](05-program-analysis/31.md)的自然循环分析中，终点支配起点的边 |
| 静态单赋值形式 | static single assignment, SSA | [第 32 章](05-program-analysis/32.md)中每个值名有唯一静态定义，循环可以反复执行这个定义 |
| 别名 | alias | [第 38 章](06-optimization/38.md)中不同访问表达式可能触及同一片存储 |
| 调用图 | call graph | [第 39 章](06-optimization/39.md)中边表示可能的函数调用 |

## 后端与运行时

| 中文 | 英文 | 怎么认出它 |
|---|---|---|
| 指令选择 | instruction selection | [第 41 章](07-code-generation/41.md)中为通用操作选择可实现的目标模式 |
| 合法化 | legalization | [第 42 章](07-code-generation/42.md)中把目标不支持的类型或操作改写成支持的组合 |
| 机器级中间表示 | machine IR, MIR | 可以保有虚拟寄存器、机器基本块和目标操作数约束 |
| 延迟 / 吞吐率 | latency / throughput | [第 43 章](07-code-generation/43.md)中区分等一份结果多久与单位时间完成多少份 |
| 冲突图 | interference graph | [第 44 章](07-code-generation/44.md)中实边表示两个值不能占同一寄存器 |
| 合并 | coalescing | [第 45 章](07-code-generation/45.md)中让复制两端使用同一位置，省掉搬运 |
| 溢出与重载入 | spill / reload | 将暂时放不下的值写到栈槽、按需再读。应与整数溢出 overflow 区分 |
| 活跃区间 | live interval | [第 46 章](07-code-generation/46.md)中按程序位置描述值的存活范围，可含多个片段 |
| 应用二进制接口 | application binary interface, ABI | 调用、布局等二进制边界上各方必须遵守的约定 |
| 重定位 | relocation | [第 49 章](08-linking-and-loading/49.md)中按符号、位置和附加值修正编码 |
| 装载 | loading | [第 50 章](08-linking-and-loading/50.md)中为进程建立所需映射，安排启动 |
| 根集合 | root set | [第 51 章](09-advanced-languages/51.md)中开始追踪可达对象的直接引用 |
| 动态分派 | dynamic dispatch | [第 52 章](09-advanced-languages/52.md)中由接收者决定具体方法 |
| 函数闭包 | closure | [第 53 章](09-advanced-languages/53.md)中代码与自由变量环境的组合 |
| 合一 | unification | [第 54 章](09-advanced-languages/54.md)中求让一组类型等式成立的替换 |
| 局部性 | locality | [第 55 章](10-advanced-optimization/55.md)中近期或邻近数据被再次访问的规律 |
| 启动间隔 | initiation interval, II | [第 56 章](10-advanced-optimization/56.md)中相邻迭代开始的周期间隔 |
| 仿射变换 | affine transformation | [第 57 章](10-advanced-optimization/57.md)中线性变换加平移，用来描述迭代空间 |
| 向量化 | vectorization | [第 58 章](10-advanced-optimization/58.md)中一次操作处理多条数据通道 |
| 分析或变换步骤 | pass | [第 59 章](10-advanced-optimization/59.md)中对某个程序单位开展的工作，可能让既有分析失效 |
