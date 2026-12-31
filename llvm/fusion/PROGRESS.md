# 第一版通读稿的进度与边界

[从第 1 章开始](01-introduction/01.md) · [目录](README.md) · [计划](PLAN.md) · [验证记录](review/VALIDATION.md)

2026 年 12 月 31 日。全书 10 篇 59 章已有可连续阅读的正文。每章有独立文件、练习和折叠解答。教学案例以 C 为主，观察到 LLVM IR、MIR 和机器指令为止。按章查看[详细大纲](OUTLINE.md)或[插图索引](FIGURE-GUIDE.md)。

| 阶段 | 已完成的工作 | 核查边界 |
|---|---|---|
| 1 校勘 | [46 章扫描](review/coverage/scan.md)、[逐书校读](review/README.md)、[图表登记](review/figures/README.md) | 全章结构检查与重点语义核对。尚未逐字逐图对照全部印刷页 |
| 2 提取 | [三书分节索引](review/coverage/README.md)，244 个编号小节，加虎书第 12 章整章 | 去向按主题登记，个别历史实现和算法变体只提取代表思路 |
| 3 编排 | [章节顺序与先修](OUTLINE.md)、[学习路线](LEARNING-PATH.md) | 主线按教学依赖排列，工具实际执行可能有多轮重复 |
| 4 样章 | [自动机](02-front-end/07.md)、[不动点](05-program-analysis/28.md)、[图着色](07-code-generation/45.md) | 三篇均已并入正文章序，保留手算、证明、反例和练习 |
| 5 正文 | [59 章](README.md)、[744 幅 SVG](FIGURE-GUIDE.md)、[离线图册](figures.html)、[LLVM 实验](examples/README.md) | 书中例子有明确的输入范围或教学模型，未要求搭建编译器源码树 |
| 6 交叉审校 | [术语](GLOSSARY.md)、[记号](NOTATION.md)、[图文对照](review/figures/readback.md) | 抽查三书重合内容与跨章示例，见下表 |
| 7 验证 | [复算脚本、版本、结果](review/VALIDATION.md) | 模型与有限样本用来找反例，不能替代一般性证明或硬件基准 |
| 8 逐步图解 | [图解目录](../fusion-html/demos.html#walks)首轮增加 134 幅、617 步。第 6、7、8 章分别增加 4、7、11 幅，其余每章增加两幅 | 对照 `1c298dd`，原有文字、87 幅 SVG、20 个演示与 LLVM 实验均保留。图解按选定输入推演，换输入做对照可用原有多案例演示 |
| 9 深度扩写 | [逐章起点](review/coverage/depth.md)和[十一项审稿问题](WRITING-GUIDE.md)可回查。第 1 至 24 章新增 80 幅、414 步，第 25 至 59 章新增 140 幅、687 步。本阶段结束时两版共有 354 幅、1,718 步逐步图解和 590 题逐题解答 | 每章均有动手练习。学术证明和机器模型的取舍见本页末尾，检查范围见[记录](review/VALIDATION.md) |
| 10 互动演示 | [演示目录](../fusion-html/demos.html#cases)覆盖 59 章，100 个演示，342 个预设案例，共 2,694 步。64 个演示支持自选输入 | 逐步图解、动手练习和独立演示分开计数。第 3 章对照本机编译的 C、LLVM IR 和目标文件，其他演示的教学模型在章内说明 |
| 11 后端五个问题 | [沿着一个返回值](LEARNING-PATH.md#拿同一个-2-走过后端的五个问题)串起第 33、42 至 48 章。七项新演示均可改输入，已计入上一行 | 纸面模型与真实指令分开标明。保留 LLVM 18.1.8 随书快照，增补 Apple Clang 17.0.0 的本机观察 |
| 12 原理图第一轮 | [逐项核查](review/figures/audit/README.md)中的 18 处缺图对应新增 18 幅逐步图解，共 78 步 | 分开记录原理图、代码、公式与表项。每张图保留原图编号及可回放的步骤 |
| 13 原理图第二轮 | 三本书原判为「部分」的 237 项补入 222 幅逐步图解，共 781 步 | 同一推导的连续原图合并播放，保留各自的核查行。可从第 37 章的复制下移试起，给一条路径加上回边，再判断副本还要不要留 |
| 14 原理图第三轮 | 从原来用文字说明的 148 项中选出 71 项，新增 63 幅逐步图解，共 196 步 | 优先展现分叉、回退、搬移和约束变化。例如第 48 章沿 abcab 读完再添 x，两处停在长边中间的后缀都要分叉。另 77 项保留文字说明 |
| 15 改输入再算 | 为三轮图解增加 35 个独立演示、111 个预设、680 步，每个新演示都可以改输入。全书总计见第 10 行 | [从寄存器选择到栈帧](../fusion-html/README.md#先试一次寄存器分配)可以连着试四章。插图与演示分开统计，来源相同的图不重复计入演示 |

## 十篇怎样检验学习效果

| 章节 | 读完应能独立完成 | 可以回查的材料 |
|---|---|---|
| [01](01-introduction/01.md) 至 [04](01-introduction/04.md) | 对同一组数列出每次测试、内存读取和累计值，指出一次不合法的提前读取，沿 IR 说明分支如何汇合，再计算多花的编译时间何时能收回 | [指针版 C](examples/sum_cursor.c)、[边界检查实验](../fusion-html/01.html#read-order) |
| [05](02-front-end/05.md) 至 [08](02-front-end/08.md) | 把一个词切在两批之间，逐项检查区间。对有空边环的机器做子集构造，给出区分状态的最短串，再用压缩表重放一次扫描 | [分批扫描器](examples/scan.c)、[亲手填表](../fusion-html/07.html#subsets) |
| [09](02-front-end/09.md) 至 [11](02-front-end/11.md) | 证明括号串的分割点唯一，展开三条相互调用的产生式，逐轮传递首符和后继，找出仍有冲突的单元格 | [第 11 章的集合推演](../fusion-html/11.html#walk-11-deep-cycle) |
| [12](02-front-end/12.md) 至 [14](02-front-end/14.md) | 连做两次空归约，追踪向前看符号来自哪条边，在不改变原输入的副本上比较几种修补方案 | [第 13 章选读推演](../fusion-html/13.html#walk-13-deep-propagate)、[跨章实验](LEARNING-PATH.md) |
| [15](03-semantics/15.md) 至 [16](03-semantics/16.md) | 给一棵树中两处相同的加法编号，指出出错的是哪一处。写出两条合法的属性求值顺序，检查最终的差与中途减出负数的次数 | [给语法树编号](../fusion-html/15.html#fold)、[排出求值顺序](../fusion-html/16.html#attributes) |
| [17](03-semantics/17.md) 至 [18](03-semantics/18.md) | 修改一条绑定后还能查回旧版本。解开指针类型的等式，识别无穷展开。在三处相同的下标表达式旁写出声明、地址与读写次序 | [复制符号表路径](../fusion-html/17.html#versions)、[解类型等式](../fusion-html/18.html#unify)、[第三篇实验](LEARNING-PATH.md#三次写着-ai1为什么最后还要再读一次) |
| [19](04-ir-and-runtime/19.md) 至 [20](04-ir-and-runtime/20.md) | 在一份 IR 上分别追踪控制流和值的来源，说明为什么地址可以复用而旧读数可能失效。给连续赋值编值号，找出能合并的子表达式 | [判断能否复用](../fusion-html/19.html#reuse)、[填写值号](../fusion-html/20.html#numbers) |
| [21](04-ir-and-runtime/21.md) 至 [22](04-ir-and-runtime/22.md) | 补完六处跳转，试跑尾后下标。给结构体数组排字段，算出下一项的起点，再把二维下标和字段号译成字节地址 | [回填与试跑](../fusion-html/21.html#patch)、[字段布局](../fusion-html/22.html#layout) |
| [23](04-ir-and-runtime/23.md) 至 [24](04-ir-and-runtime/24.md) | 保存每次调用的 n 和返回地址，递归返回后还原栈。为读写同一个计数器的闭包配好环境，解释为什么两次返回 88 时总数不同 | [递归拆栈](../fusion-html/23.html#frames)、[闭包绑定](../fusion-html/24.html#closures)、[第四篇实验](LEARNING-PATH.md#计数器停在-52函数为什么返回-68) |
| [25](05-program-analysis/25.md) 至 [29](05-program-analysis/29.md) | 画出 6 块 7 边的循环图。让一个入口集合改变，决定还要通知哪几个前驱。比较不同取队顺序的结果 | [切块和连边](../fusion-html/25.html#blocks)、[运行队列](../fusion-html/29.html#worklist) |
| [30](05-program-analysis/30.md) 至 [33](05-program-analysis/33.md) | 说出 H 为什么支配回跳点。按前驱同时选择两个 φ 的输入，沿一条边交换两个值，保住将被覆盖的旧值 | [选择来路](../fusion-html/32.html#phi-edge)、[拆边计数](../fusion-html/guide.html#s8) |
| [34](06-optimization/34.md) 至 [36](06-optimization/36.md) | 先画出除法真正执行的路径，再决定哪里能补一次求和。让一条迟到的边改变常量推断 | [部分冗余](../fusion-html/35.html#partial)、[可执行边](../fusion-html/36.html#sccp) |
| [37](06-optimization/37.md) 至 [39](06-optimization/39.md) | 拿零轮和全负输入检验外提。改变读写偏移与调用点，分别解释能否复用第一次加载 | [外提反例](../fusion-html/37.html#hoist)、[重叠字节](../fusion-html/38.html#overlap)、[调用点](../fusion-html/39.html#context) |
| [40](07-code-generation/40.md) 至 [43](07-code-generation/43.md) | 从四个字节读回 −2，给寻址模式计价。说明 250 加 13 截成八位为什么得到 7，再按延迟填发射表 | [读数](../fusion-html/40.html#bytes)、[切树](../fusion-html/41.html#tiles)、[调度](../fusion-html/43.html#issue) |
| [44](07-code-generation/44.md) 至 [48](07-code-generation/48.md) | 给四环上色，再把一段区间延长。找到谁遭到驱逐，给它安排槽位。对照实际加载找到循环中的下标寄存器 | [分配](../fusion-html/44.html#assign)、[扫描](../fusion-html/46.html#scan)、[汇编逐步练习](../fusion-html/guide.html#trace-count) |
| [49](08-linking-and-loading/49.md) 至 [50](08-linking-and-loading/50.md) | 区分两种调用的基准和位移单位。解释为什么数据段的文件大小只有 4 字节，内存却需要 20 字节 | [算位移](../fusion-html/49.html#relocate)、[查地址](../fusion-html/50.html#segment)、[检查 ELF](../fusion-html/guide.html#s11) |
| [51](09-advanced-languages/51.md) 至 [54](09-advanced-languages/54.md) | 两条引用指向同一对象时只复制一次。换掉函数入口或环境地址，核对各次计数，再找出能泛化的类型变量 | [复制回收](../fusion-html/51.html#forward)、[换环境](../fusion-html/guide.html#s12)、[类型](../fusion-html/54.html#generic) |
| [55](10-advanced-optimization/55.md) 至 [59](10-advanced-optimization/59.md) | 逐次更新缓存组，证明哪一种换序保留依赖。算完向量通道与尾部后，再判断哪些旧分析结果还适用 | [交换循环](../fusion-html/57.html#order)、[向量](../fusion-html/58.html#lanes)、[失效](../fusion-html/59.html#invalidate) |

## 贯穿案例如何保持一致

| 要跟踪的量 | 跨章核对 |
|---|---|
| 数组起点 4096，int 四字节 | 第 1、19、22、40 章中，第二个元素在 4100，第三个在 4104。第 19 章的改写例明确改变了内容 |
| 3、−2、0、5 | 第 1、3、25、32 章与 LLVM 实验的累计值为 0、3、3、3、8。末次检查不读取第五个位置 |
| E、H、T、P、L、X | 25 章 6 块 7 边，30 章的 T 为 P、L 的直接支配者。32 章手写 IR 与 opt 打印树一致。工具优化后的布局可变化 |
| 值与地址 | 从第 20 章的表达式共享，到第 38 章的别名，再到第 42 章的机器访存，地址相同不能独自证明内容相同 |
| 调用与环境 | 第 23 章活动栈只保留祖先，第 24、53 章显式保留词法环境，第 51 章说明何时仍可达 |
| 时间与空间 | 第 43 章的周期是发射时刻。第 46 章的区间编号表示程序位置。两者不能直接相减比较 |

## 尚可继续深校的内容

1. [原图核查清单](review/figures/audit/follow-up.md)中，龙05-025 的属性记录与码11-012 的跳转目标各有图文矛盾，需对照清晰原版确认。优先跟进公式下标、失真的跨列关系和仅存转写的伪代码。不能借由本书模型反推原版排印。
2. 第 30 章讲到支配计算与分桶，第 35 章给出部分冗余消除的手算。路径压缩的完整摊还复杂度证明、一般控制流上的最优放置证明还未展开。第 54 章证明有限类型合一的关键结论，完整主类型定理仍指向原论文。
3. 本书没有逐行移植原书的源码、全部练习与平台专用命令。部分面向具体实现的分节只保留设计问题，原版入口仍可查阅。
