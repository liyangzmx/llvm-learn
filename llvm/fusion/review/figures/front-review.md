# 前端原图校读　从状态边到属性栈

[逐图校读](readback.md) · [语法检查](mermaid.md) · [虎书图表](tiger.md) · [龙书图表](dragon.md)

本页核对语法检查中虎书第 2、5 章的 2 处和龙书第 2、3、5 章的 10 处。逐一打开各围栏前最近的位图，再按原图题、邻近例题和规则核实配对。用 Mermaid 11.12.0 严格模式复现了 11 处语法错误和 1 处词法错误。以下“首报”取解析器最先停下的原章行号，等于围栏起始行加块内行号。引号可能早在上一行就已漏掉。

语法诊断针对仓库里的自动转写。涉及图文分歧的地方分别列出可见字样和推论，未据此判定纸本版本有误。新书链接标出同一知识点，手算中另设的输入只用来检查关系。

## 虎书　构造规则和共享的子树

### 虎02-009　图 2-6　五种 NFA 片段

[原图](../../../TigerBook-Chinese/images/7420c69ac7b4a8be28f733d59f0b3d36bdbef6193460bfe893e8869017ec2601.jpg) · [原章第 384 行](../../../TigerBook-Chinese/01-编译基础/第2章-词法分析.md#L384) · [围栏第 389 行](../../../TigerBook-Chinese/01-编译基础/第2章-词法分析.md#L389) · [首报第 392 行](../../../TigerBook-Chinese/01-编译基础/第2章-词法分析.md#L392)（块内第 3 行）

解析器在空标签 `B[""]` 的右方括号处停下，下一行的 `D[""]` 也用了相同写法。即使给它们编号，转写仍把选择的两支串成了 `M → N`，也没有从星号片段的末端走回去的路。

原图每行左边是待翻译的正则式。右边的圆和箭头构成片段，字母写在边上。用 `M = a`、`N = b` 检查五行，各行应独立读。

| 正则式 | 从入口到出口要保留的路径 | 用短串检查 |
|---|---|---|
| `a` | 一条读入 a 的边 | 接受 `a` |
| `ε` | 一条不读字符的边 | 接受空串 |
| `M ∣ N` | 从分支点任选一支，分别经空边汇合 | 接受 `a` 或 `b`，拒绝 `ab` |
| `M · N` | 走完 M 才进入 N | 接受 `ab`，拒绝 `a` |
| `M*` | 可绕过 M，也可在走完 M 后重复或退出 | 接受空串、`a`、`aa` 等 |

原图把片段画得很紧凑。[第 8 章 8.1–8.2](../../02-front-end/08.md)和[片段图](../../assets/08-thompson.svg)显式画出入口和出口。核对两种画法时，先核对消耗的字符和可达性，不能仅数圆圈。

### 虎05-002　图 5-3　插入 mouse 后有哪些旧节点仍可达

[原图](../../../TigerBook-Chinese/images/ffb7bd6de8ebb46972a775098283489cdb81b49d1bcf95a38bd978a0f096cc4c.jpg) · [原章第 190 行](../../../TigerBook-Chinese/01-编译基础/第5章-语义分析.md#L190) · [围栏第 195 行](../../../TigerBook-Chinese/01-编译基础/第5章-语义分析.md#L195) · [首报第 200 行](../../../TigerBook-Chinese/01-编译基础/第5章-语义分析.md#L200)（块内第 5 行）

最后一行 `B --> F[""]` 的空标签导致解析失败。更重要的是，新根 `C` 只连着 `mouse`，缺了从 `C` 到 `B` 的左边。图中那条从右上斜向左下的长箭头正是两版映射共享结构的证据。

| 节点 | 左孩子 | 右孩子 |
|---|---|---|
| 旧根 `dog ↦ 3` | `bat ↦ 1` | 空 |
| 新根 `dog ↦ 3` | 同一个 `bat ↦ 1` | `mouse ↦ 4` |
| 共享的 `bat ↦ 1` | 空 | `camel ↦ 2` |

从任一根查 `camel`，先向左再向右都应得到 2。查 `mouse` 则只有新根能得到 4。这次只新建根和 `mouse` 两个节点。[第 17 章 17.3](../../03-semantics/17.md)末尾的持久化环境正是这种用法。该章的[遮蔽图](../../assets/17-shadow.svg)另示按名压栈，不能把压栈当作复制树路径。

## 龙书第 2 章　树和指令怎样对应

### 龙02-002　图 2-4　先执行循环体，再检查下标所指的值

[原图](../../../compiler-loong/origin/images/9e795abb75704bacc49e398a53a0f03340916a6b99045239865cb80e9ed21cfd.jpg) · [原章第 77 行](../../../compiler-loong/origin/compiler-loong-ch2.md#L77) · [围栏第 82 行](../../../compiler-loong/origin/compiler-loong-ch2.md#L82) · [首报第 145 行](../../../compiler-loong/origin/compiler-loong-ch2.md#L145)（块内第 63 行）

报错行是 `style BA'fill:#fff,stroke-width:2px`，节点名和样式之间缺少分隔。此前实际建边的部分只画出从 `body` 到 `v` 的一条链，连根 `do-while` 和比较运算都消失了。

原图左半边的根有两支。`body` 下是 `assign(i, +(i, 1))`，条件是 `a[i] < v`，其中下标节点 `[]` 的两个孩子是 `a` 和 `i`。三个 `i` 分别出现在写入位置、加法输入和下标位置。右半边的三条指令能检查这三次出现的次序。

| 指令序号 | 操作 | 另设 `i = 0`、`a[1] = 2`、`a[2] = 5`、`v = 4` |
|---|---|---|
| 1 | `i = i + 1` | 两轮分别写 1、2 |
| 2 | `t1 = a[i]` | 分别读得 2、5 |
| 3 | `if t1 < v goto 1` | 第一轮回到 1，第二轮退出 |

原图没有先取 `a[0]` 的步骤。可对照[第 15 章的赋值树](../../assets/15-assignment.svg)辨别左右孩子，再按[第 21 章 21.4](../../04-ir-and-runtime/21.md)核对循环回边。

## 龙书第 3 章　读到什么位置，交出多少字符

### 龙03-007　图 3-13　关系运算符的六个出口

[原图](../../../compiler-loong/origin/images/1047126edf1710b4362f807731bda5affc59a2df1129c264647e6ccb228a9940.jpg) · [原章第 600 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L600) · [围栏第 605 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L605) · [首报第 608 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L608)（块内第 3 行）

这是本组唯一的词法报错。边标 `<` 后的 `=>1["1"]` 无法识别。转写还把 `0` 和 `n0`、`6` 和 `n6` 当成不同的节点标识符，另添了一条从状态 1 经 `other` 到 5 的边。按原图和例 3.9，状态 5 只能从 0 直接读 `=` 到达。

| 从 0 起读入 | 状态路径 | 返回的 relop 属性 | 已多读一字符 |
|---|---|---|---|
| `<=` | 0 → 1 → 2 | LE | 否 |
| `<>` | 0 → 1 → 3 | NE | 否 |
| `<` 后接非 `=`、非 `>` 的字符 | 0 → 1 → 4 | LT | 是 |
| `=` | 0 → 5 | EQ | 否 |
| `>=` | 0 → 6 → 7 | GE | 否 |
| `>` 后接非 `=` 的字符 | 0 → 6 → 8 | GT | 是 |

星号只标在 4、8 旁。输入 `<x` 时应退回一个字符，给下一次扫描留下 `x`。这里的不等号是原例的 `<>`，不能替换成 C 的 `!=` 再核对边。参见[第 5 章 5.2](../../02-front-end/05.md)和[第 8 章 8.4](../../02-front-end/08.md)。

### 龙03-009　图 3-15　then 的最后一条边

[原图](../../../compiler-loong/origin/images/9b7b3d37e5662121ff9e5b8da25ab7f05d25879f6f6ebb128c5e6b6601692bc7.jpg) · [原章第 652 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L652) · [围栏第 657 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L657) · [首报第 660 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L660)（块内第 3 行）

解析器在第三行读到新的字符串时停下，上一行的 `B((" ))` 已经漏了结束引号。后面还有空标签和不配对的圆括号。转写又把读入的字母和末尾的星号分别画成节点。

原图有六个未编号的状态。五条边依次检查 `t`、`h`、`e`、`n`、`nonlet/dig`。末边按原文的标识符约定，要求下一字符既非字母也非数字。双圈旁的星号要求退回这个字符。用 `then;` 测试，分号留给下一次扫描。换成原文的 `thenextvalue`，第 5 个字符仍是字母，不能提前交出关键字。若语言允许标识符包含下划线，边界测试也要随之改变。

[第 5 章 5.3](../../02-front-end/05.md)和[第 8 章 8.3](../../02-front-end/08.md)从最长匹配和同长优先级解释这两个判据。

### 龙03-047　图 3-55　确认 IF 所需的后文

[原图](../../../compiler-loong/origin/images/6583e4f2e57443216239eb7b97918f360f8e2734ff584e70664b2d7b9ab553f4.jpg) · [原章第 2049 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L2049) · [围栏第 2054 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L2054) · [首报第 2063 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L2063)（块内第 9 行）

报错行 `n3["3"] --> (["("")"] )` 的目标形状和标签引号混在一起。类似上一幅图，转写把边标当节点，还把 `4` 与 `n4` 拆开，使 `any` 回不到原状态。

原图从 0 读 `I` 到 1，读 `F` 到 2，经 `ε (/)` 到 3，读左括号到 4。状态 4 能沿 `any` 自环，也能读右括号到 5，再读一个字母到接受状态 6。按[例 3.13](../../../compiler-loong/origin/compiler-loong-ch3.md#L1066)的简化约定，输入已去空白，`any` 不匹配换行。按[例 3.30](../../../compiler-loong/origin/compiler-loong-ch3.md#L2041)，斜杠只标记词素边界，不消耗字符。

以 `IF(A)T` 为例，读到第 6 个字符才知道匹配成功，交出的词素却在第 2 个字符后结束。`(A)T` 仍留在输入中。换成 `IF(I,J)=3`，右括号后是等号，走不到 6。这个规则只检验后文，不能证明任意层括号配对。[第 8 章的回退图](../../assets/08-last-accept.svg)显示普通最长匹配如何保存最近一次接受位置。原图多了一层要求，还要记住成功路径上状态 2 对应的边界。

## 龙书第 5 章　从树的孩子到栈的相对位置

### 龙05-007　图 5-11　三种线和五个抽象语法树节点

[原图](../../../compiler-loong/origin/images/f205832cb3e23c2ff1f1775cfff32ef07cc2a708226dd6dfc07f8f73691aa979.jpg) · [原章第 460 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L460) · [围栏第 465 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L465) · [首报第 483 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L483)（块内第 18 行）

报错在块内第 18 行。前一行的 `E_node -.->|"T.node)| i` 漏了结束引号。整段反复用 `E_node` 和 `i` 这两个标识符连边，无法区分同名文法符号在树中的不同位置。

原图的点线给出分析树，虚线表示 `E.node`、`T.node` 等属性的值指向哪条记录。实线从运算记录指向孩子，两个标识符记录还各自指向 `a` 和 `c` 的符号表项。沿着实线只数抽象语法树记录，得到三个叶子 `id(a)`、`num(4)`、`id(c)` 和两个运算节点。根是加法，左孩子是减法，结果为 `Add(Sub(id(a), num(4)), id(c))`。

为什么最左边的标识符收到两条虚线？应用 `E → T` 只转交同一个节点引用。若把每条虚线都当作新建孩子，五个节点就数不对了。可对照[第 15 章 15.1](../../03-semantics/15.md)与[第 16 章 16.1 的建树规则](../../03-semantics/16.md)。

### 龙05-011　图 5-17　两层数组的顺序

[原图](../../../compiler-loong/origin/images/12fb3c68de1ab3abdfb12f77cc66def1bb5b0c6b98e00884dc7876e67e97234f.jpg) · [原章第 592 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L592) · [围栏第 597 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L597) · [首报第 601 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L601)（块内第 4 行）

转写末行在 `int [2"] [3]` 处提前结束标签，解析器读到下一组方括号时报错。转写又从 `B` 向 `T` 连边，把两层 `C` 合进同一标签。原图中 `T` 是根，`B` 与最外层 `C` 是它的两个孩子。

用[图 5-16 的规则表](../../../compiler-loong/origin/compiler-loong-ch5.md#L588)检查 `int[2][3]`。读完 `int` 得到 `B.t = integer`。三个 `C` 都继承同一个 `b`，最内层取 `t = b`，其余各层在返回时构造数组类型。下表按返回次序列出。

| 这次出现的 C 所匹配的后缀 | 继承的 b | 综合的 t |
|---|---|---|
| 空串 | `integer` | `integer` |
| `[3]` | `integer` | `array(3, integer)` |
| `[2][3]` | `integer` | `array(2, array(3, integer))` |

根取 `T.t = C.t`。按[第 16 章 16.4](../../03-semantics/16.md)另设整数宽 4 字节，各层宽度为 4、12、24。若反过来包两维，总宽仍是 24，按[第 22 章 22.2](../../04-ir-and-runtime/22.md)计算的行距却从 12 变成 8 字节。原图只标类型，字节数是用来查错的附加假设。

### 龙05-016　图 5-22　动作放在孩子之前还是之后

[原图](../../../compiler-loong/origin/images/bf00dc17ebec40a90a1990f5f7916f87502302e2aa3a2c6de1a8851126b394ec.jpg) · [原章第 765 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L765) · [围栏第 770 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L770) · [首报第 774 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L774)（块内第 4 行）

打印加号的边标在 `"{"print` 处嵌入了未转义的双引号。转写让重复出现的 `E`、`T` 连到自身，少了打印 4 的动作，还把 `n` 挪到 `E` 发出的边上。

原图最上面的 `L` 有 `E` 和 `n` 两个孩子。虚线引出的动作也是叶子。加号的打印动作在外层 `E` 的最左侧，乘号的打印动作在左侧乘法子树的最左侧。每个打印数字的动作则排在相应 `digit` 右边。前序访问时，先遇到打印加号和乘号的动作，再按次序打印三个数，得前缀式 `+ * 3 5 4`。它表示 `(3 * 5) + 4`，值为 19。若把两个运算动作都移到各自子树的末尾，输出会变成 `3 5 * 4 +`。这正好可以与[第 16 章 16.5](../../03-semantics/16.md)的后缀例子对读。

### 龙05-023　图 5-33　while 展开时要保留两个动作记录

[原图](../../../compiler-loong/origin/images/1293f4fe40d24f87fefffd2b509b701f15a5d4c4b1744b077df116bc7ffe7590.jpg) · [原章第 1266 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1266) · [围栏第 1271 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1271) · [首报第 1276 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1276)（块内第 5 行）

`stack[top - 1"].false` 中的引号和方括号提前结束节点标签。转写还把两个括号各自和相邻动作合成一格，按此数栈位置会写错记录。

图 a 的栈顶是 `S.next = x`。图 b 左边为栈顶，展开后的七格依次为 `while`、`(`、动作一、`C`、`)`、动作二、`S₁`。动作一保存了 `snext = x`。等 `while` 和左括号匹配并弹出，动作一才成为栈顶。依[例 5.23 的取值](../../../compiler-loong/origin/compiler-loong-ch5.md#L1288)设新标号 `L1 = y`、`L2 = z`。

| 相对动作一的位置 | 记录 | 动作一执行时的结果 |
|---|---|---|
| `top` | 动作一 | 生成 y、z，填写下方字段后输出 `label y` |
| `top - 1` | `C` | `false = x`，`true = z` |
| `top - 2` | `)` | 保留，稍后匹配 |
| `top - 3` | 动作二 | `al1 = y`，`al2 = z` |
| `top - 4` | `S₁` | `next` 仍未填 |

从动作一向右移动三格才到动作二，计数时必须包括右括号。栈的展开见[第 11 章 11.5](../../02-front-end/11.md)，动作的执行位置见[第 16 章 16.5](../../03-semantics/16.md)。

### 龙05-024　图 5-34　动作一弹出后的快照

[原图](../../../compiler-loong/origin/images/14d3facbf2136e6ad8d42fb4daec1d4f23720de61183429d465a8d522fe35f28.jpg) · [原章第 1294 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1294) · [围栏第 1299 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1299) · [首报第 1302 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1302)（块内第 3 行）

`C{")}"]` 用花括号开头、方括号收尾。原图该位置只是一个独立的右括号记录。转写还省略了 `C` 的两个出口值，把动作二的两个字段拆成了另外两个节点。

从上表去掉动作一，左起恰好剩下 `C(false=x, true=z)`、`)`、动作二 `(al2=z, al1=y)`、`S₁(next=?)`。此时栈顶仍为 `C`。只有处理完 `C` 并匹配右括号，动作二才在栈顶，才会写入 `stack[top - 1].next = y` 并输出 `label z`。把图中问号提早改成 `y` 就混淆了两个时刻。

[原章第 1313 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1313)说明生成代码的执行顺序。测试点为 `y`，条件真时进入 `z` 处的循环体，假时去 `x`，循环体正常完成后回到 `y`。对照[第 16 章 16.5](../../03-semantics/16.md)和[第 21 章 21.4](../../04-ir-and-runtime/21.md)，可分别检查翻译时执行动作的时机和运行时测试条件的时机。

### 龙05-025　图 5-35　综合记录改变了偏移，还有一个待核的问号

[原图](../../../compiler-loong/origin/images/f2fafe912e7c50dc769bb44e2cdcaab44aeb67a0ddfcc2ea20caca29f9efd802.jpg) · [原章第 1325 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1325) · [围栏第 1330 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1330) · [首报第 1355 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1355)（块内第 25 行）

转写在 `stack[top - 1"].true` 处再次提前结束标签。栈记录、记录内的字段和记录下方的代码框被拆成多条断开的路径，不能据转写数偏移。

**图文有一处不一致。** 图 a 给出 `S.next = x`。图 b 里 `C` 的 `false` 和 `true` 都印作 `?`。[原章第 1323 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1323)却明确说展开时已将 `S.next` 直接复制给 `C.false`。图中动作只写 `C.true`，没有再写 `C.false`，[第 1366 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1366)又要求 `C` 到达栈顶时两个继承属性都已算好。按这套规则执行，应在展开时就使 `C.false = x`。这是根据上下文复算的值，图中问号仍照录，差异的来源待核。

本例把代码存在综合记录里。记 `R(X)` 为原图中的 `Synthesize X.code`。图 a 的 `S` 下已经有 `R(S)`。展开后从左向右读图 b，九格为 `while`、`(`、动作、`C`、`R(C)`、`)`、`S₁`、`R(S₁)`、`R(S)`。下表每行都按当时的栈顶重新计数。

| 当时的栈顶 | 写往哪一格 | 写入的内容 |
|---|---|---|
| 动作 | `top - 1` 的 `C` | `true = L2` |
| 动作 | `top - 4` 的 `S₁` | `next = L1` |
| 动作 | `top - 5` 的 `R(S₁)` | `l1 = L1`、`l2 = L2` |
| `R(C)` | `top - 3` 的 `R(S₁)` | 暂存 `Ccode = C.code` |
| `R(S₁)` | `top - 1` 的 `R(S)` | 把 `label L1`、`C.code`、`label L2`、`S₁.code` 依次拼接成 `S.code` |

例如 `R(C)` 在栈顶时，先数右括号，再数 `S₁`，第三格才是 `R(S₁)`。图 5-33 边分析边输出，本图要等子句代码都齐备再拼接。循环体的正常后继由 `S₁.next = L1` 约定，图中拼接式没有单列额外跳转。可对照[第 16 章 16.3–16.5](../../03-semantics/16.md)的继承与综合顺序，以及[第 21 章 21.4](../../04-ir-and-runtime/21.md)的循环控制流。
