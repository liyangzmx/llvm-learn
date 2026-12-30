# 龙书第 9、12 章转写图校读

[图表索引](README.md) · [龙书原图清单](dragon.md) · [语法筛查清单](mermaid.md)

清单在第 9 章列出 10 处，在第 12 章列出 1 处。逐张查看原图，核对相邻例题，另用 Mermaid 11.12.0 严格模式复现了 9 处解析错误和 2 处词法错误。下文的文件行号从 1 开始，围栏内行号从 `graph TD` 这一行开始。报错只定位到首个语法障碍。图中哪些边确实存在、哪些结论需要额外假设，另按原图和正文核对。

每项末尾链接到新书中讲同一原理的章节或配图。新书另选算例，块名和原图不必相同。这里保留原图与文字的分歧，未改写原书。

## 快速排序的四次快照

图 9-3、9-5、9-8、9-9 的基本块和箭头端点相同。按原图逐块追踪得到下表。图 9-9 的 B4 比较符另见该项。

| 出发块 | 分支成立时 | 分支不成立时 | 无条件转移或结束 |
|---|---|---|---|
| B1 | — | — | B2 |
| B2 | `t3 < v` 回到 B2 | B3 | — |
| B3 | `t5 > v` 回到 B3 | B4 | — |
| B4 | B6 | B5 | — |
| B5 | — | — | 回到 B2 |
| B6 | — | — | 图示片段结束，未画后继 |

### 图 9-3　分区循环

[原图 龙09-002](../../../compiler-loong/origin/images/53749a9e3a457a05176038af58e1b6f9d034cc6e2e41fa2b5814f9d6463f1004.jpg) · [第 9 章图片第 97 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L97) · [Mermaid 围栏第 102 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L102)

**语法。** 围栏内第 2 行的 `a[t1"]"]` 提前结束节点标签，解析器随后又读到字符串。B2、B3 中的数组下标也被引号切断。

**校读。** 第 95 行指出有三个循环。原图能逐一找到 B2、B3 的自环和 B5→B2 的回边。第 109–111 行的虚线却重复了 B2→B3、B3→B4、B4→B6，三个循环均消失。另有一处会改变结果的漏抄，B6 在取出 `t14 = a[t13]` 后还要写回 `a[t12] = t14`。漏掉这次写入就无法完成交换。

对应 [第 25 章的控制流图](../../assets/25-sum.svg)和[第 31 章的自然循环](../../05-program-analysis/31.md)。

### 图 9-5　消除公共子表达式

[原图 龙09-006](../../../compiler-loong/origin/images/632c4f131b6eaac26906c123a1a3cee9a20b92df8039ea985d8df8b682ce713b.jpg) · [第 9 章图片第 204 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L204) · [Mermaid 围栏第 209 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L209)

**语法。** 围栏内第 2 行的 `a[t1"]"]` 触发与图 9-3 相同的解析错误，第 214、215 行的存储语句也被截断。

**校读。** 两个自环都漏了。第 216 行的 E→B 对应 B5→B2，符合原图。下一行的 F→B 却会让 B6 也回到 B2。还要区分「地址相同」和「内容不变」。按第 202 行的保守分析，沿途可能执行 B5 的数组写入，尚无证据排除它和 `a[t1]` 重叠。因此 B6 复用偏移量 `t1`，仍执行 `t14 = a[t1]`。

对应 [第 35 章](../../06-optimization/35.md)和[第 38 章的别名示例](../../assets/38-alias.svg)。

### 图 9-8　从乘法改成递减

[原图 龙09-009](../../../compiler-loong/origin/images/afa124edcaeb3dc970b3a0c5b1bb6e135e6684fbc38afadc7e1362bfee9bf5c1.jpg) · [第 9 章图片第 318 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L318) · [Mermaid 围栏第 323 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L323)

**语法。** 围栏内第 2 行再次在 `a[t1"]"]` 处多出字符串。第 331 行还保留了图 9-5 转写中多出的 F→B，两个自环依然缺失。

**校读。** 第 316 行特意指出 B1 末尾的虚线框。框中是只执行一次的 `t4 = 4*j`，转写遗漏了整行。以 `j = 3` 为例，先得到 12，进入 B3 后 j 减到 2，t4 减到 8，再次满足 `t4 = 4*j`。若照转写从 `t4 = t4-4` 开始，第一次使用的旧值没有定义。虚线框表示新增指令，控制流仍从 B1 到 B2。

对应 [第 37 章的归纳变量递推](../../assets/37-stride.svg)。

### 图 9-9　消去循环内的 i、j

[原图 龙09-010](../../../compiler-loong/origin/images/c467fffd49c9574a6556e41dc34909a712ac19571c3168095267a024019f4a7e.jpg) · [第 9 章图片第 343 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L343) · [Mermaid 围栏第 348 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L348)

**语法。** 围栏内第 2 行在 `a[t1"]` 处提前结束标签，后面的 `t2 = 4*i`、`t4 = 4*j` 落在标签外。控制流仍漏 B2、B3 自环，并多出 B6→B2。

**原图与例题有分歧。** 原图 B4 和第 352 行都写成 `t2 > t4`。[例 9.7](../../../compiler-loong/origin/compiler-loong-ch9.md#L341) 由 `i >= j` 推出的是 `t2 >= t4`。在乘 4 不溢出且保序的前提下，取 `i = j = 2`，两个偏移量都为 8。原测试进入 B6，严格大于却进入 B5。因此按例题做等价变换应保留等号。此处差异在位图中已经存在，单修引号无法解决。

对应 [第 34 章的等价性要求](../../06-optimization/34.md)和[第 37 章](../../06-optimization/37.md)。

## 数据流方程与路径

### 图 9-19　可用表达式的初值

[原图 龙09-019](../../../compiler-loong/origin/images/5f20469dd20b69d1c47fb0d311135335cc0257c2aa21c86fa044e6babaaf993b.jpg) · [第 9 章图片第 903 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L903) · [Mermaid 围栏第 908 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L908)

**语法。** 围栏内第 3 行的 `D((" ))` 有未闭合的引号，解析器读到末尾才报第 6 行。原图只有 B1、B2 两块，可直接把表示 B2 的节点连回自身。

**校读。** 原边为 B1→B2、B2→B2。引入 D 会把自环拆成两条边，原文[第 884–898 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L884)的方程就不能原样套用。取 B2 既不生成也不杀死表达式、B1 出口只有表达式 e 的例子，B2 的迭代化为 $`O^{j+1}=\{e\}\cap O^j`$。从空集开始永远为空，从全集开始第一轮得到 $`\{e\}`$，再迭代一次仍为 $`\{e\}`$。差别来自自环的初值。

对应 [第 27 章](../../05-program-analysis/27.md)和[第 28 章](../../05-program-analysis/28.md)。

### 图 9-24　先合并还是先传递

[原图 龙09-021](../../../compiler-loong/origin/images/275507ded5dac90c6aaee25b1b579ad2d4cd5f9f3e0f2de81cf9236ce44f3ef8.jpg) · [第 9 章图片第 1439 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1439) · [Mermaid 围栏第 1444 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1444)

**语法。** 围栏内第 2 行的 `B1[""]` 是空标签，解析器期待文本却遇到右方括号。后面的 B2、C、D 也使用了空标签。

**校读。** 原图共五个节点，ENTRY 分到 B1、B2，两支汇入 B3，再由 B3 到 B4。转写把 B4 框和框外的名字拆成 D、E，平添了一步。设两支出口分别为 x、y，B3 的传递函数为 f。在 B4 入口比较的两个式子分别为 $`f(x)\wedge f(y)`$ 和 $`f(x\wedge y)`$。分配律保证二者相等。缺乏分配律时，具体输入仍可能得到相同结果。

对应 [第 29 章的路径合并示例](../../assets/29-pathloss.svg)。

### 图 9-29　未定值与常量相遇

[原图 龙09-024](../../../compiler-loong/origin/images/31da64918a6b655efea14aa99858a6c05d68f4a63616115f41f6b72d4cc9c134.jpg) · [第 9 章图片第 1625 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1625) · [Mermaid 围栏第 1630 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1630)

**语法。** 围栏内第 8 行的 `G[""]` 是空标签，原图框外标有 B7。另一个空块 B3 被第 1633 行误标为 B1，真正的 B1 是首个条件块。

**校读。** 两次分支分别从 B1、B4 发出，在 B4、B7 汇合。B2 定义 `x = 10`，B5 的 `= x` 表示使用 x，原图未给赋值左部。[例 9.27](../../../compiler-loong/origin/compiler-loong-ch9.md#L1621) 用 $`\mathrm{UNDEF}\wedge 10=10`$。若 $`Q'\Rightarrow Q`$，绕开定义却读 x 的 B1→B3→B4→B5 路径不可行。图本身没有给出这个蕴含关系，例题还讨论了使用前已定值的前提。不能把这里的分析状态直接换成 LLVM IR 的 `undef`。

对应 [第 36 章](../../06-optimization/36.md)和[可执行边示例](../../assets/36-sccp.svg)。

## 冗余与代码放置

### 图 9-30　三种优化的前后对照

[原图 龙09-025](../../../compiler-loong/origin/images/57eee8d62cb788f2125533cb0dd5b54acf00ccc57413259f8e6221c7597808e8.jpg) · [第 9 章图片第 1678 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1678) · [Mermaid 围栏第 1683 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1683)

**语法。** 围栏内第 2 行子图标题的 `a)` 中，未加引号的右括号被当成图形结束符。后两组标题也有同样写法。`Public Sub-module` 和 `Partial Circumulation` 均不能表达原图图注。

**校读。** 原图有三列，每列上下两张图。宽箭头表示一次程序变换，细箭头才是控制流。转写把多幅图串成顺序执行的节点，连第二列的自环也丢了。按原图分别读出以下关系。

| 原图位置 | 变换前 | 变换后 | 容易漏看的条件 |
|---|---|---|---|
| a 公共子表达式 | 两支都算过 `b+c`，汇合又算一次 | 两支分别保存结果到 t，B4 取 `e = t` | B3 先有 `b = 7`，两支算出的数值可以不同 |
| b 循环不变代码移动 | 自环内反复执行 `a = b+c` | 循环前算 `t = b+c`，自环内做 `a = t` | 图示循环有直接入口，仍应检查操作数和移动安全性 |
| c 部分冗余消除 | 只有 B2 提前算过 `b+c`，B3 为空 | B2 保存结果，B3 补算，B4 取 `d = t` | 走 B3 的路径原本也会在 B4 计算 |

对应 [第 35 章的两路放置示例](../../assets/35-pre.svg)和[第 37 章](../../06-optimization/37.md)。

### 图 9-35　可用和预期的方向不同

[原图 龙09-029](../../../compiler-loong/origin/images/9490801fefa11d319fed941268c3019d7b824f10566aeceb01b7e2872331e2d5.jpg) · [第 9 章图片第 1901 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1901) · [Mermaid 围栏第 1906 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1906)

**语法。** 围栏内第 2 行从空标签 `A[""]` 开始即报错，后文还有多个空标签。第 1912 行又把 B3 的块名当成旁路节点。

**校读。** 原图有 B1→B2→B3→B4 的主干。B3 还有一支向右下方离开，B4 下方也有向外的箭头，图上均未标终点。第 1912–1914 行添加的 F→G→H 没有图像依据。按[例 9.31](../../../compiler-loong/origin/compiler-loong-ch9.md#L1899)，B3 的旁路使 `b+c` 在 B3 入口不满足「所有后续路径都会计算」。到 B4 入口，当前块即将计算它，且沿来路 B2 已经计算过、此后没有改写操作数。故这里既预期执行又可用，可复用先前结果。

对应 [第 27 章](../../05-program-analysis/27.md)和[第 35 章](../../06-optimization/35.md)。

## 深度优先遍历与过程间控制流

### 图 9-44　递归搜索的执行记录

[原图 龙09-037](../../../compiler-loong/origin/images/f3821e4f75f5cfd2d7ea0f1cc556ebb9a8429e7f05846a190b38c8e5ba0f6f0f.jpg) · [第 9 章图片第 2287 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L2287) · [Mermaid 围栏第 2292 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L2292)

**语法。** 围栏内第 14 行把 `dfn[10]` 写成 `dfn[10"]`，标签外出现赋值片段，触发词法错误。后续编号也有同类问题。原图是调用、返回及其操作的双栏记录，转写中事件之间的箭头不能用作流图的边。

**原图内部有分歧。** 另读[图 9-42 原图](../../../compiler-loong/origin/images/4751d377a6d23f33dd36948f54e2dced28178ccc0f90dd76398d3390383b9977.jpg)的实线和虚线，再按[图 9-43 算法原图](../../../compiler-loong/origin/images/76355221a96237856b449b99c08df8dc9ab0d5a546f63a72fe95bdd5f4aef7f9.jpg)检查。三处分歧均已出现在图 9-44 的位图中。

| 核对位置 | 图 9-44 所写 | 交叉检查 |
|---|---|---|
| 首次调用 `search(4)` | 两个后继为 4 和 6 | 图 9-42 显示树边 4→6、4→5，另有 4→3。返回到 4 时的记录也提到 3 和 5 |
| 首次调用 `search(8)` | 两个后继为 9 和 10 | 除这两条树边，还有 8→3，返回到 8 时的记录也提到 3 |
| 完成 `search(9)` | `dfn[9] = 9`，`c = 9` | 先赋编号再减一，此时应为 `c = 8`，下一次才能给 8 编号 8 |

按这次选择后继的顺序，初次进入依次为 1、3、4、6、7、8、10、9、5、2。完成顺序则是 10、9、8、7、6、5、4、3、2、1。计数器从 10 递减到 0，编号顺序为逆后序。对照[第 29 章](../../05-program-analysis/29.md)的迭代调度时可使用后者。[第 30 章](../../05-program-analysis/30.md)定义半支配者时采用发现次序，两种编号不能混用。

### 图 12-4　同一个函数的三次调用

[原图 龙12-004](../../../compiler-loong/origin/images/7a64cbec4477ba9a47ce0d576d7cf888d85fb66e2c0cab22d11cd7fc7ad3c30f.jpg) · [第 12 章图片第 141 行](../../../compiler-loong/origin/compiler-loong-ch12.md#L141) · [Mermaid 围栏第 146 行](../../../compiler-loong/origin/compiler-loong-ch12.md#L146)

**语法。** 围栏内第 5 行把 `X[i]` 切成 `X[i"]`，后面的写入落在标签外，触发词法错误。转写又将框外的 B1 至 B7 拆成节点，丢失返回 B7 和 B7→B2 的循环关系。

**校读。** [图 12-3 的程序原图](../../../compiler-loong/origin/images/788f25e60ac26ba4026b28101bfa63a1b0d51b0c4c93c4ec7eb2377b9b653579.jpg)表明循环条件成立时执行三次调用。图 12-4 中 B1→B2，B2 的两个出口分别指向 B3 和图外，未在边上标真假。B6 是共用的函数体，图上所有调用都进入 B6，所有返回边均从 B6 发出。下表用一次真实迭代中的配对来读这些边。

| 调用点 | 调用边与实参 | 匹配的返回边 | 接收值 |
|---|---|---|---|
| c1 | B3→B6，0 | B6→B4 | `t1 = 1` |
| c2 | B4→B6，243 | B6→B5 | `t2 = 244` |
| c3 | B5→B6，243 | B6→B7 | `t3 = 244` |

B7 写入的值是 $`1+244+244=489`$，随后递增 i 并回到 B2。若忽略配对，图上就可以走 B3→B6→B7。按[第 169 行](../../../compiler-loong/origin/compiler-loong-ch12.md#L169)对三个接收值独立取 1 或 244，求和得到 3、246、489、732 四种可能，只有 489 符合三次调用的次序。图中的返回边集合没有给出匹配约束，分析时还需跟踪调用点。

对应 [第 39 章](../../06-optimization/39.md)和[调用与返回配对图](../../assets/39-context.svg)。
