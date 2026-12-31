# 杨的编译原理学习指南 · 交互版

把 `llvm/fusion-html/` 整个目录保存在本地，用浏览器打开 [index.html](index.html)。正文、公式、插图、搜索和放映均可离线使用。GitHub 的代码查看页显示 HTML 源文件。原书、校勘依据与外部参考链接需要联网。

- [全书目录](index.html#contents)收录 10 篇 59 章。每一章都有独立页面、当章目录、字号选择、练习解答和逐页放映。首页会在浏览器允许本地存储时记住最近一章。
- [互动演示](demos.html)提供 20 个演示、70 个案例，共 621 步。[图册](figures.html)收录全书 221 幅可放大的插图。点击图名可回到对应段落。
- [逐步图解](demos.html#walks)按篇列出 59 章新增的 134 幅图解，共 617 步。点每张新图下方的「一步步看」逐步放映，或选「展开讲解」对照完整过程。章首的「逐页放映」也会带你走完这些步骤。
- [学习路线](guide.html)、[术语](glossary.html)、[记号](symbols.html)和 [LLVM 实验](lab.html)各有独立页面。按 `/` 搜索章号、术语或正文片段。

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

## 在不同屏幕上读

- 手机竖屏时，点顶栏「本章」或列表图标跳到小节。首页同一位置可以选篇。特别宽的表格、公式和代码可在各自的区域左右滑动。
- 在 iPad mini 和 11 英寸 iPad Pro 上，竖屏以单栏阅读为主，横屏空间足够时右侧常驻目录。分屏时按窗口实际宽度排版。
- 电脑宽屏可以在右侧目录查看当前小节。无论哪种屏幕，点插图都能放大，拖动查看局部，用「适应窗口」看回全图。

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
| [07](07.html#demo)、[08](08.html#demo)、[13](13.html#demo) | 状态集合怎样变化，最长匹配在哪里回退，LR 的表和栈怎样配合 |
| [17](17.html#demo)、[21](21.html#demo)、[23](23.html#demo) | 同名声明的恢复、短路出口与递归返回 |
| [27](27.html#demo)、[28](28.html#demo)、[32](32.html#demo)、[36](36.html#demo) | 沿回边传播活跃性，判断迭代终止，给 φ 选值，识别可执行边 |
| [40](40.html#demo)、[43](43.html#demo) | 观察 AArch64 指令怎样读写寄存器，比较发射顺序 |
| [44](44.html#demo)、[45](45.html#demo)、[46](46.html#demo) | 比较物理指派、图着色、溢出与线性扫描 |
| [49](49.html#demo) | 跨文件调用怎样算出分支位移 |
| [51](51.html#demo)、[55](55.html#demo)、[57](57.html#demo) | 复制收集中的共享、缓存替换和更改循环顺序的影响 |

## 从书稿重新生成

[Markdown 书稿](../fusion/README.md)是正文来源。编辑对应的章文件，在 [assets/demos](assets/demos/) 维护案例。新增演示时同步更新 [构建脚本](tools/build.cjs) 里的小节号。构建只写入本目录，生成的页面和搜索索引随仓库保存。第 42 章的依赖图按原来的六条边绘制，构建会检查这些边。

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

浏览器测试覆盖 66 个页面、链接与锚点、59 章的公式和练习、演示进退及案例切换、搜索、全屏和窄屏布局。HTML 中的 994 段公式覆盖正文、辅助阅读页与实验。Markdown 校验总数还包括校勘文档。排版由 KaTeX 在构建时完成，字体与 [KaTeX 许可](assets/katex/LICENSE.txt) 随页面保存在本地。
