# 杨的编译原理学习指南 · 交互版

把 `llvm/fusion-html/` 整个目录保存在本地，用浏览器打开 [index.html](index.html)。正文、公式、插图、搜索和放映均可离线使用。GitHub 的代码查看页显示 HTML 源文件。原书、校勘依据与外部参考链接需要联网。

- [全书目录](index.html#contents)收录 10 篇 59 章。每一章都有独立页面、当章目录、字号选择、练习解答和逐页放映。首页会在浏览器允许本地存储时记住最近一章。
- [互动演示](demos.html)覆盖全部 59 章，提供 100 个演示、342 个预设案例，共 2,694 步。其中 64 个演示可以改输入。另可[按篇查找](demos.html#practice) 59 项章内练习和 2 项跨章推演。[图册](figures.html)收录全书 744 幅可放大的插图。点击图名可回到对应段落。
- [逐步图解](demos.html#walks)按篇列出 59 章的 657 幅图解，共 2,773 步。点每张新图下方的「一步步看」逐步放映，或选「展开讲解」对照完整过程。章首的「逐页放映」也会带你走完这些步骤。
- [学习路线](guide.html)、[术语](glossary.html)、[记号](symbols.html)和 [LLVM 实验](lab.html)各有独立页面。按 `/` 搜索章号、术语或正文片段。

## 先猜，再动手核对

- [第 1 章 · 先查还是先读](01.html#read-order)　选「一项」，走到两个版本都得出 7。再前进一步，看哪个版本试图读 4100。换成空指针，第一次分歧提前了几步？
- [第 7 章 · 亲手填 DFA 表](07.html#subsets)　勾出能从 u 沿空边到达的所有状态，再轮流做字符移动和闭包。没有落点时选 ∅。填完表后试读 `aa`。再加上 z 回到 u 的边，哪一行会消失？
- [前两篇综合实验](guide.html#s2)　找到「一枚右方括号，怎样把结果从 8 变成 6」。备好纸笔就能独立做，随书也有[两种修补的对照程序](examples/repair.c)。
- [第 15 章 · 给语法树编号](15.html#fold)　给 `(a+b)*(a+b)` 的七个节点编号。第二个加号能沿用第一个的编号吗？再把右边换成 `b+a`，看看从哪个节点开始需要新编号。
- [第 16 章 · 排出属性求值顺序](16.html#attributes)　先选一个还缺输入的属性，找出它在等谁。算完两道连减，哪道题更早出现负数？最后的差呢？
- [第 17 章 · 复制符号表路径](17.html#versions)　把 a 的绑定换掉，试着让新旧版本共用 z。再改根上的 m，这次最少要复制几张卡？
- [第 18 章 · 解类型等式](18.html#unify)　先试「解引用后加一」，再试「解引用后要求同型」。在哪一步能确定继续添加指针层数也解不出来？
- [第三篇综合实验](guide.html#s3)　先预测三处 `a[i][1]` 各自会读写哪里。对照[小程序](examples/binding.c)和 [LLVM IR](examples/aarch64/binding.ll)，找出用了两次的地址和从这个地址读出的两个数。

全书 590 道题可以在正文或逐页放映里逐题展开答案。每章 10 题，答案按钮只显示当前题的解法。章末仍可一次展开整组解答。

## 从一次读取走到递归返回

第四篇可以在纸上做，也可以在互动演示页选择对应练习。每次先选输入，再尝试下一步。遇到错误可以查看原因，改了主意可以退回上一步。

| 动手练习 | 试着改变一个条件 |
|---|---|
| [19　判断哪些结果能够复用](19.html#reuse) | 取下标 3，把中途的写入从第 3 号元素改到第 2 号。第一次读数还能用吗？ |
| [20　给运算结果编号](20.html#numbers) | 让 a 先加一再减一，观察查表时用的键。哪两个数相同，值号却不同？ |
| [21　回填并试跑跳转](21.html#patch) | 填好六个目标，取 i 等于 4，分别让 force 为 0 和 1。两次会走到取数那一行吗？ |
| [22　按字节摆放字段](22.html#layout) | 把 count 移到 value 前面，再次寻找 `a[2].value`。变化来自步长还是字段偏移？ |
| [23　逐层搭栈和拆栈](23.html#frames) | 从 n 为 3 开始，找出两个相同的返回地址。把 n 改成 0，还会给 SP 减 16 吗？ |
| [24　让闭包共用环境](24.html#closures) | 让 getA 指向副本，再改成指向 B。哪一次调用最早能看出区别？ |

读完再做[第四篇综合实验](guide.html#s7)。在[递归计数器](guide.html#visit)里点「下一步」，把各层留下的 here 和回程的返回值写成两列。把初值改成 10，或者交换首尾两张卡。两次返回值相同，哪张纸条不同？可对照随书的 [C 程序](examples/visit.c)、[优化前](examples/aarch64/visit-before.ll)和[优化后](examples/aarch64/visit.ll)的 IR、[AArch64 汇编](examples/aarch64/visit.s)。

## 追踪两个结果，再换一种筛选规则

每章开头的「动手练习」可以直接跳到题目。先选输入，点选一步观察画面变化。多选题用「核对」提交，没有满足条件的选项时留空核对。可用「提示」「上一步」「重来」试另一种走法。[按篇查找全部练习](demos.html#practice)。

| 这次只改一处 | 可以先做的练习 | 把它放回完整的程序 |
|---|---|---|
| 把最后一次成功切词延后一个字符 | [看一格算不算取走](05.html#cursor)、[选择词法规则](08.html#winner) | [亲手操作状态栈](13.html#slr)，再[试两种补括号的位置](14.html#repair-bracket) |
| 多计一个跳过的元素 | [从哪里切块](25.html#blocks)、[哪条边送来值](32.html#phi-edge) | [从错误答案 4 推回正确的 2](guide.html#s8) |
| 把一处分支消掉 | [除法放在哪](34.html#safe-div)、[选择可执行边](36.html#sccp) | [哪些数算过却没用上](guide.html#s9) |
| 让一次加载晚两个周期交货 | [逐周期发射](43.html#issue)、[延长区间](46.html#scan) | [对照汇编，填完寄存器和内存](guide.html#trace-count) |
| 给调用前面多加几个字节 | [算位移](49.html#relocate)、[找补零边界](50.html#segment) | [跟着一条调用读目标文件](guide.html#s11) |
| 让两个使用者共用一份状态 | [复制共享对象](51.html#forward)、[查方法表](52.html#dispatch)、[按需求值](53.html#demand) | [换一张记录门槛的纸](guide.html#s12) |
| 让长度从 7 变成 8，再变成 10 | [重排读写](57.html#order)、[归约与尾部](58.html#lanes)、[检查旧答案](59.html#invalidate) | [在真实 IR 里找两个四元组](guide.html#s13) |

## 用同一个式子从树走到 DFA

把 `(a|b)*abb` 写在纸上。每次前进之前，先猜下一步会添哪一条边。用浏览器打开本地文件时，可以直接点下面的链接进入放映。

| 先自己试一试 | 从这里开始 |
|---|---|
| 星号可以让哪些字母重复 | [把式子拆成树](06.html#play-06-2) |
| 输入 aabb 时，哪条路径能走到底 | [按字符排开 NFA 的分支](07.html#play-07-3) |
| 如何从空串直接走到固定尾串的入口 | [把树接成 11 个点](08.html#play-08-1-nfa) |
| 只读一个 a，为什么能亮起七个点 | [区分字符边和空边](08.html#play-08-1-closure) |
| 哪一个新集合值得单独添一行 | [填五行表](08.html#play-08-1-table) → [按行画出 DFA](08.html#play-08-1-dfa) |
| 哪两个状态从此再也分不出来 | [把五个状态合成四个](08.html#play-08-1-min) |

## 先试一次寄存器分配

打开[第 44 章的小实验](44.html#assign)，先选 R0，看看旧的 s 去了哪里。取消勾选「旧 s」，观察相同的指令为何又可用了。再把「旧 s」和「旧 v」同时勾上，试试还有没有地方写入 8。

想看真实指令，可以从[第 40 章的五条汇编](40.html#play)走到第二轮。记住 w10 从 −2 变成 0 的那一步。到[第 44 章的放映](44.html#play)切换到「LLVM · 真实指派」，再对照[实验记录](lab.html)里的两份 MIR。最后用[第 46 章的时间轴](46.html#play)比较两只和三只寄存器的分配。

下面四个实验可以接着做。每次只改一个条件，先写出预测，再点「下一步」。

| 问题 | 第一次试 | 再改一下 |
|---|---|---|
| [两只窄寄存器能否拼成一只宽的](44.html#play-lanes) | 输入 `0100 2`，剩下 R0、R3 | 改成 `0100 0`，仍剩两只，这次能选 P1 |
| [哪里的读回更贵](45.html#play-heat) | 输入 `3 2`，汇合处估计读回 48 次 | 改成 `3 0`，内层测试还在，比较却不再发生 |
| [哪种分配花费更低](46.html#play-matrix) | 输入 `1 3`，先固定两端都为 0 | 改成 `6 0`，两张边表没变，观察 B 的选择 |
| [多留一个溢出槽要不要增大栈帧](47.html#play-align) | 输入 `1 8`，找出数组前的四个空字节 | 改成 `2 8` 和 `3 8`，比较整个帧的大小 |

## 在不同屏幕上读

- 手机竖屏时，点顶栏「本章」或列表图标跳到小节。首页同一位置可以选篇。特别宽的表格、公式和代码可在各自的区域左右滑动。
- 在 iPad mini 和 11 英寸 iPad Pro 上，竖屏以单栏阅读为主，横屏空间足够时右侧常驻目录。分屏时按窗口实际宽度排版。
- 在电脑上拉宽窗口，正文、表格和代码会一起展开，右侧目录标出当前小节。插图、动手练习和章内动画保留原来的大小，居中显示。窗口变窄时，它们也会缩小到能放进正文栏。
- 章首的「字号 A」表示字号随窗口自动调整。点击可切换到固定字号，继续点击直到显示 A 就能恢复自动调整。
- 无论哪种屏幕，点插图都能放大，拖动查看局部，用「适应窗口」看回全图。

## 换一组输入

[按篇、章号或算法查找演示](demos.html#cases)。勾选「只看可改输入」可以缩小范围。有「改输入」按钮时，可以在正文或放映中输入自己的例子。点「从头推演」，再用「上一步」「下一步」回看。切回原案例后仍可选择「我的输入」，刷新页面后恢复预设。步数和案例统计只计预设。

- [双缓冲区](05.html#play)里分别输入 `abcd` 和 `abcd(`。读完第四个字符后，为什么还要再查一次？
- [正则式树](06.html#play)里比较 `ab*` 和 `(ab)*`，看空串能不能走到根。
- [逐格填 DFA](07.html#play-sets)里把后缀换成 `aba`。填完最后一个接受态，再读一次 a，应该回到哪行？
- [回边上的复制](33.html#play-edge)里输入 `3`，再输入 `0`。完全不走回边时，为什么提前更新一次仍会算错？
- [依赖和紧邻约束](42.html#play-chain)里先排 `ABDC` 和 `ACBD`，再排 `QKER` 和 `KEQR`。哪一次会算错数，哪一次只违反了分组要求？
- [倒查寄存器压力](43.html#play-pressure)先试 `8 9 10 11 12 +1`，再把头两个编号对调。哪一次三格够用？
- [线性扫描](46.html#play)里先试 `2 9 最晚`，再试 `2 9 新来`。两次都是两只寄存器、区间 c 在位置 9 结束。前者把终点在 10 的 a 放到栈里，后者让新来的 c 进栈。再试 `3 9`，检查是否仍需溢出。
- [在哪里换寄存器](46.html#play-split)里分别试 `2 5`、`4 4` 和 `6 3`。先猜哪一种只能在唯一的边界搬运，再查哪一种必须写栈。
- [逐条运行 last](47.html#play-last)里把上限设为 `3`。用[这次编译的汇编](examples/analysis/last.arm64.s)跟踪 SP 加 4 和 SP 加 12 两个位置，核对第 33 章的预测。
- [折叠跳转和合并尾部](48.html#play-fold)先试 `8 0 0`，再选「丢失写入」。返回值相同，还缺什么？
- [从目标文件找回调用](48.html#play-slots)里比较 `2 0` 和 `0 2`。两次都插入两槽，为什么只有一种改变调用的重定位位置？
- [四通道求和](58.html#play)里选「十项」和「初值为 5」。先数剩下几个元素要单独处理，再看为什么总和只增加 5。

## 跟一次调用走到机器码

打开[第 3 章演示](03.html#play)，把输入从 `3 5` 改成 `3 -2`。盯住进入 join 的边。前一次从 add 进来，φ 选到 8。后一次从 entry 直接进来，φ 取 3。换成目标指令以后，两次都只执行三条指令。差别在于算术右移得到的掩码让 w8 留下了 5 还是 0。

这个演示固定使用随书 [step.c](examples/step.c) 和教学版 [step.ll](examples/step.ll)，只改变两项实参。词法、树和控制流图保留与本例相关的部分。浏览器离线推演各步，机器码取自 LLVM 18.1.8 的一次实际编译。要复核指令，可以在 `llvm/fusion-html/` 运行下面的命令。

```sh
work=$(mktemp -d)
clang -target aarch64-unknown-linux-gnu -O2 -c examples/step.c -o "$work/c.o"
opt -S -passes='default<O2>' examples/step.ll -o "$work/step-opt.ll"
llc -mtriple=aarch64-unknown-linux-gnu -filetype=obj "$work/step-opt.ll" -o "$work/ir.o"
llvm-objdump -d "$work/c.o" "$work/ir.o"
llvm-objdump -s --section=.text "$work/c.o"
```

本次两个文件的代码段都为 `28 7c a1 0a 00 01 00 0b c0 03 5f d6`。每四字节一条指令，依次为 `bic`、`add`、`ret`。换后端、参数或编译器版本，寄存器编号和指令选择都可能变化。

## 试一次放映

打开第 7 章的 [NFA 与 DFA](07.html#play)，默认停在读入第一个字符之前。选 `aababb`，想一想第一步会激活哪些状态。点「下一步」，上方 NFA 同时停在 0、1，下方 DFA 进入 B。再换成 `abbb`，看看读到第三个字符时可以接受，为何读完整个串却要拒绝。

| 目的 | 操作 |
|---|---|
| 看一章的讲解 | 章首选「逐页放映」。正文、手算、插图和练习分开显示，遇到演示时使用第一个案例 |
| 比较不同输入 | 在正文点「交互演示」跳到对应段落，点「放映」可放大。选案例时回到第一步 |
| 前进或回退 | 放映时向左滑前进，向右滑后退。也可点「下一步」「上一步」，或用左右方向键、Page Down、Page Up |
| 直接定位 | 拖动进度条。焦点在演示区时可按 Home 或 End |
| 连续播放 | 在演示窗口按空格或点播放。可选半速、正常、双倍速。逐页讲解模式下空格前进一页 |
| 离开放映 | 点击「退出」或按 Esc。部分浏览器会先退出系统全屏 |
| 在手机上看细节 | 竖屏时推演图按步骤重新排布，横过来可边看图边读说明，旋转会保留案例和步数。点「放大」后在图上滑动只移动视野，点「全图」恢复 |

## 演示位置

| 章节 | 适合推演的问题 |
|---|---|
| [01](01.html#demo) | 只有四个元素，为什么需要做五次边界检查 |
| [03](03.html#demo) | 从同一次调用对照 C、语法树、LLVM IR 和 AArch64 机器码 |
| [05](05.html#demo)、[06](06.html#demo) | 缓冲区换批与词素边界、正则式的结合顺序和可空性 |
| [07 子集构造](07.html#demo-sets)、[07 最小化](07.html#demo-min)、[08 Thompson 构造](08.html#demo-thompson) | 沿空边扩展集合，按转移目标拆组，把正则片段接成 NFA |
| [07](07.html#demo)、[08](08.html#demo)、[13](13.html#demo) | 状态集合怎样变化，最长匹配在哪里回退，LR 的表和栈怎样配合 |
| [10](10.html#demo)、[11 集合](11.html#demo)、[11 填表](11.html#demo-table) | 递归调用与建树、FIRST 和 FOLLOW 传播、预测表冲突 |
| [12](12.html#demo)、[13 项目集](13.html#demo-items) | 同一表达式的两棵树、从闭包和 GOTO 构造 LR(0) 项目集 |
| [15](15.html#demo)、[16](16.html#demo)、[18](18.html#demo) | 语法树合成 DAG、属性求值、类型合一的成功与失败 |
| [19](19.html#demo)、[20](20.html#demo)、[22](22.html#demo)、[24](24.html#demo) | 加载复用、值编号、结构体寻址、闭包共享和独立计数 |
| [17](17.html#demo)、[21](21.html#demo)、[23](23.html#demo) | 同名声明的恢复、短路出口与递归返回 |
| [25](25.html#demo)、[26](26.html#demo)、[29](29.html#demo) | 切出基本块、合并路径事实、比较工作队列的出队次序 |
| [30](30.html#demo)、[31](31.html#demo)、[33 构造](33.html#demo)、[33 消除](33.html#demo-copies) | 在求和图上找支配点和循环，放置 φ、改名以及串行化复制 |
| [34](34.html#demo)、[35](35.html#demo)、[37](37.html#demo)、[38](38.html#demo) | 四位加法、消除部分冗余、检查外提条件、追踪重叠的写入 |
| [27](27.html#demo)、[28](28.html#demo)、[32](32.html#demo)、[36](36.html#demo) | 沿回边传播活跃性，判断迭代终止，给 φ 选值，识别可执行边 |
| [40](40.html#demo)、[43](43.html#demo) | 观察 AArch64 指令怎样读写寄存器，比较发射顺序 |
| [41](41.html#demo)、[42](42.html#demo) | 调整树模式的代价、比较两种截位和右移顺序 |
| [44](44.html#demo)、[45](45.html#demo)、[46](46.html#demo) | 比较物理指派、图着色、溢出与线性扫描 |
| [47](47.html#demo)、[48](48.html#demo)、[49](49.html#demo)、[50](50.html#demo) | 栈帧变化、指令编码与回读、重定位、装载时的文件映射与补零 |
| [53](53.html#demo)、[56](56.html#demo)、[58](58.html#demo)、[59](59.html#demo) | 延迟计算、重叠发射、向量通道与尾部、分析结果失效 |
| [51](51.html#demo)、[55](55.html#demo)、[57](57.html#demo) | 复制收集中的共享、缓存替换和更改循环顺序的影响 |

还可以按下面的路线逐次改变输入。

| 从哪儿开始 | 接着试什么 |
|---|---|
| [解释执行](01.html#play-vm)、[类型转换](02.html#play-cast) | [算一次编译的回本次数](04.html#play)，再判断你的程序是只跑一次还是反复运行 |
| [定位空白后的词](05.html#play-blank)、[识别浮点数](06.html#play-float) | [比较词法规则](08.html#play-rules)，观察同样长的匹配如何打破平局 |
| [拆括号串](09.html#play-split)、[查可空前缀](11.html#play-prefix) | [空归约](12.html#play-empty)与[遇错后的弹栈](14.html#play)都会改变栈，为什么只有一次需要报错 |
| [分桶查找](17.html#play-buckets)、[调整求值顺序](20.html#play-order) | 对照[表达式的结果](21.html#play-result)、[字段地址](22.html#play-record)和[外层声明](24.html#play-scope) |
| [找最小不动点](28.html#play-fix)、[分开两条路径的取值](29.html#play-pairs) | [从出口倒推](30.html#play-exit)，再换一个要绕开的结点 |
| [只读低半字节](35.html#play-halves)、[展开奇数轮](37.html#play-unroll) | [保留几个调用点](39.html#play-context)，留意哪里丢失了区分两次调用所需的信息 |
| [移位试减](40.html#play-divide)、[给树安排求值顺序](41.html#play-order) | [比较重复指令段](48.html#play-repeat)、[给 bl 填位移](49.html#play-call) |
| [从根集合出发](51.html#play-sweep)、[定位对象字段](52.html#play) | [交换闭包顺序](53.html#play-capture)、[给两次调用选类型](54.html#play)，观察哪些信息可以共享 |
| [改变缓存容量](55.html#play-stride) | [改变两轮之间的距离](56.html#play-names)，观察有几个值需要同时保留 |

## 从书稿重新生成

[Markdown 书稿](../fusion/README.md)是正文来源。编辑对应的章文件，在 [assets/demos](assets/demos/) 维护案例。在[演示清单](tools/demos.cjs)登记脚本名和小节编号。[构建脚本](tools/build.cjs)读取清单生成正文、放映入口、目录预览和搜索索引。同章第一个脚本沿用章号，例如 `07.js` 对应 `07.html#play`，其余脚本用后缀区分，例如 `07-sets.js` 对应 `07.html#play-sets`。构建只写入本目录，生成的页面和搜索索引随仓库保存。第 42 章的依赖图按原来的六条边绘制，构建会检查这些边。

逐步图解的绘图指令和讲解保存在 [scripts/visuals](../fusion/scripts/visuals/)。更新时先在 `llvm/fusion` 中执行 `node scripts/visuals/generate.cjs` 和 `python3 scripts/catalog.py`。生成器只替换章内成对的 walk 注释之间的内容，并更新对应 SVG。用相同的指令生成纸面末帧、横屏推演和竖屏推演。

从仓库根目录执行以下命令。直接阅读无需安装 Node.js。重建使用 Node.js 22，测试还需本地 Chrome 或 Chromium。示例使用 macOS 的 Chrome 路径。

```sh
cd llvm/fusion-html
npm ci --prefix tools --ignore-scripts
npm run --prefix tools build
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm test --prefix tools
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tools/responsive.cjs
```

将上面安装的测试依赖用于图解检查时，可在本目录执行下列命令。

```sh
NODE_PATH="$PWD/tools/node_modules" CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node ../fusion/scripts/visuals/check.cjs
```

三轮原理图与原书编号的对应关系可以用 `node ../fusion/scripts/visuals/check-atlas.cjs` 检查。单独核对演示的计算结果可运行 `node tools/check-models.cjs`。

只复测第四篇时，可以沿用上面的 CHROME 设置，运行 `node tools/test-workbench.cjs`。它检查六项动手练习和跨章推演，也随完整测试一起执行。

单独核对新增练习可运行 `node tools/test-labs.cjs`。指定 CHROME 时还会逐一在浏览器里操作。只看指定章节时可在命令后列出章号，例如 `node tools/test-labs.cjs 13 45 46 guide`。

浏览器测试覆盖 66 个页面、链接与锚点、59 章的公式和练习、演示进退及案例切换、搜索、全屏和窄屏布局。HTML 中的 1,440 段公式覆盖正文、辅助阅读页与实验。Markdown 校验总数还包括校勘文档。排版由 KaTeX 在构建时完成，字体与 [KaTeX 许可](assets/katex/LICENSE.txt) 随页面保存在本地。
