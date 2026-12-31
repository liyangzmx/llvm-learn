# 第一版通读稿的验证记录

[全书目录](../README.md) · [校勘](README.md) · [进度与边界](../PROGRESS.md) · [实测文件与讲解](../examples/README.md)

本轮验证日期为 2026 年 12 月 30 日，原书所在 Git 基线为 `34158c5`。下列结果区分教材检查、模型复算与真实编译。章节中的小型教学机、手算成本与历史实验不能当作本机的性能测量。

## 一、教材可以怎样读

| 检查 | 观察结果 | 覆盖范围 |
|---|---|---|
| 章节与导航 | 10 篇共 59 章，每章一份 Markdown、一组折叠解答，有目录和前后章入口 | [结构脚本](../scripts/check_book.py)检查编号、相对路径、表格列数、代码围栏、公式分隔和 46 份来源指纹 |
| 解析章节 | Markdown-it 14.1.0 识别 59 个章标题、59 组解答、170 张表和 86 处 SVG 插图 | [独立解析脚本](../scripts/check_markdown.cjs)不模拟特定阅读器的所有扩展 |
| 数学与流程图 | 教材、术语与校勘文档中的 1,058 段公式通过 KaTeX 0.16.22 排版检查。第 42 章 Mermaid 采用 11.12.0 在无头浏览器中实际渲染 | [数学与流程图检查](../scripts/render_math.cjs)，跳过代码围栏的字面记号。可排版不能证明公式正确 |
| 插图 | 86 幅正文 SVG 加 1 幅实验 SVG。全部可渲染，带标题和描述。浏览器在本机字体下检查 1,863 个文字节点，未报告相撞或越出图框 | [图形检查](../scripts/check_figures.cjs)与 librsvg 2.62.0 的窄幅渲染。另对图文含义和箭头做了视觉复查。未逐页模拟 Obsidian、GitHub 或纸质打印 |
| [离线图册](../figures.html) | 375 和 1,200 像素宽度下页面未出现横向滚动。检查所有图片和相对链接，测试按篇、按章筛选与灰度开关。Chrome 生成 A4 横向打印预览，全册 87 页，逐页提取图号与顺序相符。灰度筛选第 57 章为 2 页 | 图册和正文共用 SVG。检查的是屏幕和印前输出，尚未在实体打印机上打样 |
| 原始图表 | [1,019 处引用](figures/README.md)都可解码。原章 367 个 Mermaid 定义有 37 个未通过语法解析，已分 [12](figures/front-review.md)、[11](figures/analysis-review.md)、[14](figures/backend-review.md) 处按原图复核 | 统计包含原书截图、表格及公式裁片。未逐图做无误承诺 |
| 原始公式 | 15,637 段候选有 [13 个位置](coverage/formulas.md)未通过排版，[另列原因](README.md) | 正文分章文件，CodeGen 取校订稿。此数不包括代码块、图片文字或完全失去定界符的公式 |

## 二、计算结果从哪里来

| 范围 | 独立检查 | 本次结果 |
|---|---|---|
| 龙书校勘 | [复算脚本](dragon/recheck.py) | 12 章指纹一致。对照 2,047 个短串、2,420 组出口及 81 组循环域 |
| 虎书校勘 | [活跃性复算](tiger/recheck.py) | 表 10-1 的 84 格一致。表 10-2 前两轮 24 格一致，转写末轮缺列，3 处 OUT 有分歧。详见[重建表](tiger/README.md) |
| 前端 | [词法和分析表检查](dragon/front_check.py) | 第 8 章五子集共 15 个输入转移。第 11 章 30 个表格单元和 14 行栈轨迹。第 13 章 8 个状态、48 格 SLR 表，另枚举 9,841 个短输入。C 示例与比较 IR 在两个优化等级各对 201 次比较 |
| 运行时 | [实码与地址模型](../scripts/check_runtime.py) | 从第 22、23、24、52、53 章提取 C 片段编译执行。Item 大小 12，字段偏移 0、4、8。另验短路路径、行优先地址、复制共享和位掩码 |
| 分析与优化 | [分析复算](../scripts/check_analysis.py) | 六种工作表起始顺序、32 组区域输入、2,432 张指定入口全可达的无自环四节点图，另验冗余、常量、循环、字节范围及调用摘要 |
| 寄存器及目标机器 | [后端复算](../scripts/check_backend.py) | 指令选择、调度、分配、PBQP、对象编码、缓存、软件流水、循环优化八组通过。包括 9,841 个小输入的向量与归约检查 |
| 第 3、32 章 | [编译脚本](../scripts/llvm-lab.sh)、[分析脚本](../scripts/check_analysis.py) | 每个优化等级，单步 C 与手写 IR 比较 4,225 组，正数求和与预期值核对 19,531 组枚举和 3 组固定输入。第 32 章另将 SSA 版本与 C 和预期值三方比较 |

## 三、LLVM 工具链与实际输出

仓库此前记载的 `/opt/llvm-project/build` 在本次环境不可用。本轮以临时目录中的 conda-forge osx-arm64 包进行复测，核对下载包 SHA-256 和各工具报告的版本。未替换系统编译器，未在仓库中引入工具二进制。以下为本次临时位置，不能假设另一台机器也有相同路径。

- 目录为 `/tmp/yangbook.4rbA75/local/direct/bin`，工具为 clang、llvm-as、llvm-dis、opt、llc、llvm-objdump，均报告 18.1.8。包为 clang-18 和 libclang-cpp18.1 的 default_h5c12605_1，以及 llvm-tools 和 libllvm18 的 h5090b49_1。
- 宿主为 arm64 macOS。系统 cc 用于链接实验脚本产生的宿主对象。直接使用该发行包的 Clang 驱动链接时，系统 ld 要求 LTO 库文件名为 libLTO.dylib。本轮在临时目录给同一库加无版本号的别名，驱动包装只将链接器参数中的库文件名指向此别名，并设置系统 SDK。未使用 LTO。可正常链接的 Clang 安装无须此调整。
- 第 32 章的 opt 实验从正文提取函数，得到 H 的直接支配者 E，T 和 X 的直接支配者 H，P 和 L 的直接支配者 T。循环头 H，回到头部的块 L。LCSSA 在 X 增加一个来自 H 的 φ。具体命令见[该章](../05-program-analysis/32.md)。
- 使用 `aarch64-unknown-linux-gnu` 生成[IR](../examples/aarch64/sum.ll)、[选指后的 MIR](../examples/aarch64/sum.mir)、[汇编](../examples/aarch64/sum.s)和[反汇编](../examples/aarch64/sum.dump)。去掉行尾空白、临时目录名，保留指令和编号。实测对象为 ELF64，偏移 0x1c 是 bic，0x24 的 b.ne 跳回 0x14。仅编译和反汇编该交叉目标，数值运行在宿主完成。
- 交付前逐行比较四份快照与工具输出，发现汇编在清理行尾空白时误删了 `.text` 和两处 `ret` 的最后一个字母。已直接保存 llc 原始汇编。脚本会验证随书的 IR、MIR，用 Clang 重汇编该文件再与反汇编清单对照，修订后通过。
- [原书的既有实验](../../inside-llvm-codegen/review/experiments-summary.json)与这里的版本号相同，构建、目标与时间另计。第 46 章历史分配器对比数据未用本次工具重跑。
- 另从随书 `sum.ll` 生成 [virtregrewriter 前](../examples/aarch64/sum.before-ra-rewrite.mir)与[完成改写后](../examples/aarch64/sum.after-ra-rewrite.mir)两份 MIR。脚本用 LLVM 18.1.8 回读并验证文件，再将两份机器函数正文与重新生成的结果逐行比较。第 44 章据此对照 bb.4 的操作数。演示中的地址 4096 和寄存器数值按给定输入手算。

## 四、复跑方法

从 `llvm/fusion/` 执行。Python 只用标准库。不要关闭断言。第一组不需要编译器，最后两项包含对原书已知差异的断言，待原章修订后应重新校勘。

```sh
python3 scripts/check_book.py
python3 scripts/check_runtime.py
python3 scripts/check_analysis.py
python3 scripts/check_backend.py
python3 review/dragon/front_check.py
python3 review/dragon/recheck.py
python3 review/tiger/recheck.py
```

在 PATH 中准备可以编译和链接宿主 C 程序的 LLVM 18.1.8，以及带 AArch64 后端的 llc。

```sh
bash scripts/llvm-lab.sh
python3 scripts/check_analysis.py --opt opt --clang clang
python3 scripts/check_runtime.py --cc clang
python3 review/dragon/front_check.py --clang clang
```

文档校验使用 Python 3.14.3、Node.js 22.22.3、Chrome 159。以下将依赖与中间输出放进临时目录。CHROME 指向本机浏览器可执行文件，这里给出 macOS 示例。

```sh
work=$(mktemp -d)
npm install --prefix "$work" --no-audit --no-fund \
  katex@0.16.22 markdown-it@14.1.0 mermaid@11.12.0 puppeteer-core@24.31.0
export NODE_PATH="$work/node_modules"
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 scripts/check_book.py "$work/book.json"
node scripts/check_markdown.cjs
node scripts/render_math.cjs "$work/book.json"
node scripts/check_figures.cjs
```

仅在重新整理原章或更换插图时执行下面一组。它会更新本书中的分节清单、扫描结果、位图总账、语法报告、插图目录和离线图册，不会修改原书。仅更新教材插图时，运行 `python3 scripts/catalog.py` 和 `node scripts/check_figures.cjs` 即可。原章版本变动时先保存旧指纹，比较校勘依据后再更新清单。

```sh
python3 scripts/survey.py "$work/math.json"
node scripts/source-math.cjs "$work/math.json"
python3 scripts/source_figures.py "$work/sourcefigs.json"
node scripts/source_mermaid.cjs
python3 scripts/catalog.py
node scripts/check_figures.cjs "$work/sourcefigs.json"
```

## 五、GitHub 上的公式回归检查

原稿使用普通美元符分隔公式。第 8 章有两处结束标记的反斜杠在 Markdown 解析中丢失，导致 MathJax 把井号读成宏参数。另有集合失去花括号、矩阵失去换行等不一定报错的问题。原始 TeX 能通过排版检查，不能排除前一步的改写。

依照 [GitHub 数学表达式说明](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/writing-mathematical-expressions)，行内公式用美元符包住反引号，独立公式用 math 代码围栏。对 57 个含公式的文件，逐一比较 GitHub 输出的 math-renderer 元素与本地提取的公式内容、顺序和类型，1,058 处一致。KaTeX 0.16.22 与 MathJax 3.2.2 分别排版通过。这项检查无法保证每种浏览器、字号和屏幕宽度下的视觉效果。

沿用前面的临时依赖目录。复查已推送的同一提交时，最后一条命令通过 GitHub CLI 读取远端已发布文件的 HTML。

```sh
npm install --prefix "$work" --no-audit --no-fund mathjax@3.2.2
python3 scripts/check_book.py "$work/book.json"
node scripts/render_math.cjs "$work/book.json" --mathjax
python3 scripts/check_github_math.py "$work/book.json" --ref "$(git rev-parse HEAD)"
```

## 六、2026 年 12 月 31 日逐步图解复核

以 `1c298dd` 为扩写前的基线。去掉新增图解和第 31 章关于绕过循环的补充段落后，59 章原文逐字一致。原有 87 幅 SVG、20 个互动演示的案例文件和 LLVM 实验文件都保留。前面各节的页数与插图数记录的是 12 月 30 日版本。

| 检查 | 结果 |
|---|---|
| 正文与插图 | 59 章各至少增加两幅图解。第 6 至 8 章合计新增 22 幅、104 步。全书新增 134 幅、617 步。正文现有 220 幅 SVG，实验另有 1 幅。用 Markdown-it 核对 134 幅新增图的替代文字，与图名一致 |
| 自动机构造 | [第 8 章图解数据](../scripts/visuals/automata.cjs)从 11 个点的边表计算闭包、五个可达子集和每轮分组。枚举字母表 a、b 上长度 0 到 8 的全部 511 个串，接受结果与检查末尾 abb 一致。有限枚举只能检查这些输入 |
| 静态图与打印 | Chrome 检查 221 幅图、5,884 个文字节点，未报告文字相撞或越界。两版图册都能一次打印为 221 页 A4 横向 PDF。纸面版逐页核对图号，筛选第 57 章灰度打印为 4 页。未做实体打印 |
| 放映与正文 | [逐帧检查](../scripts/visuals/check.cjs)覆盖横竖版共 1,234 帧，检查字号、文字边界和重叠。另用 [HTML 检查脚本](../../fusion-html/tools/test.cjs)核对 66 个页面、2,914 页放映、617 步图解与原有 70 个案例的 621 步 |
| 屏幕适配 | [Chrome 测试](../../fusion-html/tools/responsive.cjs)覆盖 15 种窗口，含触屏滑动、放大、换向时保留步数和同章放映链接切换。另在 WebKit 26.0 抽取 10 种视口，检查 66 页、20 个原有演示入口及 14 个新图解入口。均为模拟视口，未在手机或平板真机上验收 |
| 公式 | 本地 KaTeX、MathJax 均通过 1,058 段。HTML 版 994 段，不含校勘记录。此次未重新逐条比对远端的 GitHub 渲染结果 |

修改图解时，先编辑 [图解数据和绘图函数](../scripts/visuals/)，在 `llvm/fusion` 下运行 `node scripts/visuals/generate.cjs`、`python3 scripts/catalog.py`。再按[交互版说明](../../fusion-html/README.md)生成页面和复跑测试。图册检查会在内存中打印整册，用来发现逐图测试看不到的打印失败。

## 七、2026 年 12 月 31 日前两篇深度扩写

[教学深度审计](coverage/depth.md)记录 `3c75fac` 时 59 章的起点。第 1 至 14 章按[十一项审稿问题](../WRITING-GUIDE.md)扩写，章节内容见 `77a1314`，配套[学习路线](../LEARNING-PATH.md)与 C 对照实验见 `74ac55a`。第 15 至 59 章的 Markdown 与本轮起点一致。

| 对象 | 核对方法与结果 |
|---|---|
| 文字 | 逐章比较版本。第 1 章把两处容易与自然次序混淆的“第 i 个”改为从零开始的下标说法，其他章在原文上增写。前 14 章从 49,062 增至 151,680 个汉字。按章文件中 U+4E00 至 U+9FFF 的字符计数，包括标题、图注、题解和导航。篇幅不能替代对推导的核查 |
| 练习 | 第 1 至 14 章从 42 题增至 140 题，全书从 180 题增至 278 题。逐章核对 HTML 中每道题就地展开的内容与原解答一致，收起后保留原折叠解答。抽取第 1 章在放映中依次核对 10 道题与 10 份解答的编号 |
| 编译 | [入口脚本](../scripts/check_intro.sh)以本机 C 编译器在 `-O0`、`-O2` 下分别联接下标版与指针版，每次均通过 19,531 个穷举样例及 3 个固定检查。另对比两种补括号方式，三组输入的结果依次为 8 与 6、7 与 0、10 与 10。用 Clang 18.1.8 核对两份条件在未优化 IR 中比较的是元素还是下标 |
| 词法 | [分批测试](../scripts/check_scanner.py)编译[教学扫描器](../examples/scan.c)，将 382 种分批方式逐项与整串规则匹配比较，种类与起止偏移均一致。覆盖空批、关键字延长、双字符运算符与非法字符。只针对本章给出的 ASCII 子集 |
| 图解 | 原有 221 幅 SVG 和 20 个演示的案例文件保持不变。新增 40 幅、204 步。全部 174 幅逐步图解的 821 步分别生成横竖布局，共检查 1,642 帧。静态图合计 261 幅，包含实验页 1 幅。共检查 7,359 个 SVG 文字节点，未报文字相撞或越界 |
| 交互 | 66 页离线打开，59 章共 4,471 页放映。原有 70 个案例的 621 步仍可进退。额外检查第 1 章的三种输入、第 7 章的四种边组合。填表时分别试漏选、多选、空集和提示，建成后读入零至七个 a，核对接受条件和返回上一步 |
| 屏幕与打印 | [Chrome 测试](../../fusion-html/tools/responsive.cjs)检查 15 种窗口和竖屏 621 步。另用 WebKit 26.0 的 10 种视口检查 66 页、20 个演示和 23 个图解入口，共 1,090 次。两版图册各打印为 261 页 A4 横向 PDF，纸面版按页核对图号，第 57 章灰度筛选得到 4 页。均为浏览器测试，未做真机或纸张验收 |
| 公式 | KaTeX 0.16.22 与 MathJax 3.2.2 各通过 1,376 段。修复 GitHub 在行内不等号和行尾矩阵换行符上的改写。以 `77a1314` 再取 60 个文件，GitHub 返回的 1,376 段 TeX 内容、顺序和类型均与本地相符。HTML 版正文与阅读辅助页含 1,312 段。校验侧重排版输入，数学命题须另行核对 |

复算两个 C 实验时，从 `llvm/fusion` 执行 `sh scripts/check_intro.sh` 和 `python3 scripts/check_scanner.py`。两者只在临时目录生成测试用程序。重新生成页面和运行离线检查见[交互版说明](../../fusion-html/README.md)。

## 八、2026 年 12 月 31 日第三篇深度扩写

以 `0bdd95d` 为起点，比较 [第 15 章](../03-semantics/15.md)至[第 18 章](../03-semantics/18.md)和[第三篇综合实验](../LEARNING-PATH.md#三次写着-ai1为什么最后还要再读一次)。四章原有各行都按原顺序保留，其余 55 章的 Markdown 正文未改。沿用上节的汉字计数方法。

| 章节 | 扩写前 | 扩写后 | 动手时核查的细节 |
|---|---:|---:|---|
| [15　语法树编号](../../fusion-html/15.html#fold) | 3,179 | 11,934 | 节点按后序访问。即使两处加法共用一个结构号，仍能单独定位源程序里的第二个加号。交换操作数顺序后重新编号 |
| [16　属性求值](../../fusion-html/16.html#attributes) | 3,201 | 11,686 | 检查缺少前驱时的反馈和合法次序。两组连减的差都是 −7，减出负数的次数分别为 2 和 1 |
| [17　符号表](../../fusion-html/17.html#versions) | 4,098 | 12,542 | 分别遮蔽三个名字，对比少复制、多复制和仅复制路径时的结果。新旧表都要能查到各自的绑定 |
| [18　类型等式](../../fusion-html/18.html#unify) | 4,189 | 12,990 | 试五组约束，遍历「再加一层指针」中三条等式的六种求解顺序。另查变量在自身定义中出现时的报错、撤回和保留自由变量 |
| 合计 | 14,667 | 49,152 | 四章从 12 题增至 40 题，从 8 幅逐步图解增至 24 幅 |

### 复算 C 和 LLVM IR

从 `llvm/fusion` 执行 [`sh scripts/check_types.sh`](../scripts/check_types.sh)，分别在 `-O0`、`-O2` 下运行两组断言。脚本在临时目录生成可执行文件。

- [类型与地址](../examples/check_types.c)核对四个位置的读、写、加二和下标自增。取 −9 至 9 的整数分别在除以 2 之前和之后转换，以 5 为例，结果是 2.5 和 2.0。再对照连续的三行与换过顺序的行指针，下标 1 选到的数分别是 21 和 11。
- [名字绑定与写回](../examples/check_binding.c)对两份初值相同的数组分别传入 0、1，结果为 23、42。再将两行的目标元素 x、y 各取 −2 至 2，两种下标共 50 次，核对返回的 `2*x+1` 或 `2*y`，同时检查两处存储的内容。`clang -std=c11 -Wshadow -fsyntax-only examples/binding.c` 报告第 6 行的 i 遮蔽第 3 行的形参，这是为实验保留的声明。

将 Clang 与 opt 18.1.8 放在 PATH 前面，再执行 `sh scripts/check_types.sh --llvm`。脚本以 AArch64 为目标生成 [types.ll](../examples/aarch64/types.ll) 与 [binding.ll](../examples/aarch64/binding.ll)，分别运行 `mem2reg,verify` 和 `verify`，两份输出均与随书文件逐行一致。后者的 `%5` 与 `%9` 都从 `%4` 指向的地址读取，中间有一次写入。其他版本可能改变指令编号或文本格式。

### 两版检查结果

| 对象 | 核对方法与结果 |
|---|---|
| 插图 | 原有 261 幅 SVG 保留，新增 16 幅、85 步。[检查静态图](../scripts/check_figures.cjs)覆盖 277 幅图的 7,968 个文字节点，含实验页 1 幅。[逐帧检查](../scripts/visuals/check.cjs)覆盖全书 190 幅逐步图解的 906 步，横竖布局共 1,812 帧。未报告文字相撞或越界 |
| 页面 | [离线测试](../../fusion-html/tools/test.cjs)覆盖 66 页，59 章共 4,906 页放映，306 道题与解答配对。原有 20 个演示的 70 个案例共 621 步。另有 7 项动手练习，其中本轮四项分别以 320、390、744、834、1194、1440 像素宽度操作 |
| 屏幕与打印 | [Chrome 检查](../../fusion-html/tools/responsive.cjs)覆盖 15 种窗口、竖屏 621 步与转屏。WebKit 26.0 在 10 种视口下检查 66 页、20 个演示入口与 30 个图解入口，共 1,160 次。两版图册各输出 277 页 A4 横向 PDF，纸面版逐页核对图号，筛选第 57 章灰度输出 4 页。未在真机和纸张上验收 |
| 公式 | 本地 KaTeX 与 MathJax 各通过 1,435 段。对照 `06d85f6` 的 GitHub 渲染结果，60 个文件中 1,435 段 TeX 的内容、顺序和类型均与本地相符。交互版含 1,371 段，其余在校勘文档中。这里核查排版输入，不能据此判断所有数学推导的正确性 |

## 九、2026 年 12 月 31 日第四篇深度扩写

从 `9db25f8` 到 `6219ee3`，对照 [第 19 章](../04-ir-and-runtime/19.md)至[第 24 章](../04-ir-and-runtime/24.md)的 Markdown。原有各行按原顺序保留，其余 53 章的 Markdown 正文未改。仍按 U+4E00 至 U+9FFF 统计章文件中的汉字，包含标题、图注、题解和导航。

| 章 | 扩写前 | 扩写后 | 拿来复核的关键步骤 |
|---|---:|---:|---|
| [19　中间表示](../04-ir-and-runtime/19.md) | 2,493 | 10,650 | 手写 take 经位码往返、验证和 early-cse。比较带写入与不写入的版本，剩下的加法分别取常量 9 和先前的读数。另试空数组与尾后下标 |
| [20　三地址代码、树与 DAG](../04-ir-and-runtime/20.md) | 2,376 | 10,588 | 给 square 的 a、b 各取 −5 至 5，提升局部变量后和消除重复计算后各核对 121 对。让两次调用分别返回 9 和 4，检查差为 5，再在 AArch64 汇编中找保存 9 的 w19 |
| [21　条件与控制语句](../04-ir-and-runtime/21.md) | 2,264 | 9,974 | 给 guard.c 里的判断换空指针和正负值。追踪 track 的分支、贯穿、continue 和 break，核对示例中的 332 和 231 |
| [22　地址计算](../04-ir-and-runtime/22.md) | 2,313 | 10,046 | 对比两份结构体布局，把两行三列 Item 的最后一项 count 定位到偏移 68，核对计算位置、读取和写入三个函数的 GEP 及实际指令 |
| [23　活动记录](../04-ir-and-runtime/23.md) | 2,711 | 10,486 | 分开核查 16 字节教学帧、实测 32 字节非叶帧和优化后改成循环的版本。沿 give 和 plus9 对照调用方、被调方对第九个参数的位置约定 |
| [24　静态链与闭包](../04-ir-and-runtime/24.md) | 2,328 | 11,151 | 核对 outer 的两个实参以及闭包读原格子、读副本、误读另一组时的返回序列。在给定调用顺序下，第三个数分别为 2、0、10 |
| 合计 | 14,485 | 62,895 | 六章从 18 题增加到 60 题，从 12 幅逐步图解增加到 36 幅 |

### 第四篇综合实验

先读[计数器停在 52，函数为什么返回 68](../LEARNING-PATH.md#计数器停在-52函数为什么返回-68)，也可以直接[逐步推演](../../fusion-html/guide.html#visit)。从 `llvm/fusion` 目录执行下面两条命令中的任意一条。第二条另需 PATH 中有 Clang、opt 和 llc 18.1.8。

```sh
sh scripts/check_visit.sh
sh scripts/check_visit.sh --llvm
```

[测试入口](../examples/check_visit.c)用每次存入在纸条中出现的次数加权求和，独立核对[递归程序](../examples/visit.c)的返回值、计数器和调用次数。样例从 0 和 10 两个初值出发，总数为 52 和 62，返回值为 68 和 88。再把首尾有效卡交换，初值保留为 0，总数为 52，返回值为 88。长度为零时还用空指针核对基例。

另取 value 属于 {−2, 0, 3, 4, 5}，count 属于 {0, 1}。每项有 10 种选择。长度从 0 到 4，共 1 + 10 + 100 + 1,000 + 10,000 = 11,111 组序列，每组都换两种初值。本机 `-O0`、`-O2` 各通过 22,222 组。这项有限检查不覆盖任意回调、溢出或任意深度的递归。

[复算脚本](../scripts/check_visit.sh)先运行 `mem2reg,verify`，再运行 `early-cse,verify`，最后用 `llc -O0` 生成 AArch64 汇编。[前一份 IR](../examples/aarch64/visit-before.ll)、[后一份 IR](../examples/aarch64/visit.ll)和[汇编](../examples/aarch64/visit.s)均与随书文件逐行相符。另用 Clang 将汇编组装成 AArch64 ELF 目标文件。运行结果来自本机 C 测试，未在 AArch64 Linux 设备上执行该目标文件。

### 两版与设备检查

| 对象 | 实测范围 |
|---|---|
| 插图 | 在原来 277 幅 SVG 之外新增 24 幅图解、125 步。全书 301 幅图含实验页 1 幅。[静态图检查](../scripts/check_figures.cjs)覆盖 8,729 个文字节点。[逐帧检查](../scripts/visuals/check.cjs)覆盖 214 幅图解、1,031 步的横竖版，共 2,062 帧。未报告文字越界或相撞 |
| 离线阅读 | [整书检查](../../fusion-html/tools/test.cjs)覆盖 66 页、59 章、5,584 页放映、348 道题及对应解答。原有 20 个演示共 70 个案例、621 步。互动演示页另列出 13 项动手练习和 1 项综合推演 |
| 动手实验 | [第四篇测试](../../fusion-html/tools/test-workbench.cjs)分别在 Chrome 与 WebKit 26.0 以 320、390、744、834、1194、1440 像素宽度操作。覆盖六章的输入选择、错误反馈、提示、回退和重来。跨章推演测试四种卡片设置与两种初值，每组可前进 14 次 |
| 窗口 | [Chrome 检查](../../fusion-html/tools/responsive.cjs)覆盖 15 种窗口、竖屏 621 步、旋转与滑动。WebKit 26.0 在 10 种视口下检查 66 页、20 个演示入口与 54 个图解入口，共 1,400 次。未上手机和平板真机 |
| 打印 | 两版图册各输出 301 页 A4 横向 PDF，纸面版逐页核对图号，交互版逐页核对图名。筛选第 57 章输出 4 页灰度图。未做实体打印 |
| 公式 | KaTeX 0.16.22 和 MathJax 3.2.2 各通过 1,496 段。取 `6219ee3` 的 GitHub 渲染结果，65 个文件中 1,496 段 TeX 的内容、顺序和类型与本地一致。HTML 版含 1,432 段。这项检查针对渲染输入，不能替代推导复核 |

## 十、2026 年 12 月 31 日第五至十篇与全书复核

### 这次检查了哪些内容

本轮从 `ac96201` 开始。逐章对照 `e186216`，第 1 至 24 章的 Markdown 没有改动。第 25 至 59 章逐行比对，旧行仍按原次序出现。新增内容穿插在原有推导和习题之中。这 35 章的章内汉字计数从 117,128 增至 360,253，统计 Unicode U+4E00 至 U+9FFF，含图注、表格和解答。篇幅只反映扩写量，不能据此推断三本原书的细节覆盖率。

检查每章末尾的题目和折叠解答都按 1 至 10 编号，再在浏览器逐题展开，对照整组答案对应项，最后收起。全书现在有 590 道题。第 25 至 59 章新增 140 幅逐步图解、687 步。全书图册含 87 幅原图和 354 幅逐步图解，其中实验页有 1 幅原图。第 42 章的 Mermaid 另计。

### 在本地复算

下列命令从 `llvm/fusion` 开始。`cc` 和接收手写 IR 的宿主 Clang 用于运行测试。这里的宿主编译器为 Apple Clang 17.0.0。检查指定 IR 形态、生成 AArch64 目标文件以及链接用 LLVM、Clang、LLD 18.1.8。使用其他版本时指令、寄存器、编号和优化次序都可能不同。

```sh
python3 scripts/check_analysis.py --clang clang --opt opt
python3 scripts/check_runtime.py --cc cc
python3 scripts/check_backend.py
sh scripts/check_split.sh --llvm
sh scripts/check_object.sh
sh scripts/check_rules.sh --llvm
```

| 读者可以复算的事 | 这次观察到的结果 |
|---|---|
| [程序分析](../scripts/check_analysis.py) | 6 种工作队列取出顺序收敛，2,432 张四点可达图上的半支配方法和集合算法结果一致。第 32 章的 IR、C 和独立算法在两档优化下各通过 19,531 组枚举与 3 组固定输入 |
| [拆边和简化](../scripts/check_split.sh) | 用相同调用者分别检查原 IR、简化控制流之后、再整理表达式之后的 IR。每份在 `-O0`、`-O2` 各通过 5,461 组短数组、单独样例及空指针零长度输入。故意保留旧前驱的副本被验证器拒绝 |
| [机器表示与目标文件](../scripts/check_object.sh) | 对照指令选择和虚拟寄存器重写后的两份 MIR。加载使用 x0、x10，写 w11。调用从 `0x10010` 到 `0x10030`，指令从 `94000000` 变为 `94000008`。数据段文件大小为 4，内存大小为 20。仅检查 ELF，未执行这个缺少启动代码的样本 |
| [筛选规则](../scripts/check_rules.sh) | 三档优化下各得到四个和 5、8、8、5，两份记录为 12 和 4。八个门槛、两种比较，对照逆序求和，包含 5,461 组短数组、空指针零长度、长度 10 的主例及长度 0 至 65 的 66 个前缀。AArch64 的 `-O2` 输出同时有两次四通道加载、向量归约和标量尾部 |
| [运行时](../scripts/check_runtime.py)与[后端模型](../scripts/check_backend.py) | 重新提取 C 片段编译，核对短路、数组布局和转发。逐一复算选择、调度、着色、二次代价模型、重定位、缓存、软件流水和循环变换。八位加法枚举两输入共 65,536 种组合 |

前四篇的 `check_intro.sh`、`check_scanner.py`、`check_types.sh --llvm` 和 `check_visit.sh --llvm` 同时复跑通过。以上脚本检查指定案例，未给所有程序或任意编译器版本作等价性证明。正文中手算的教学发射周期也没有换算成硬件跑分。

### 阅读、动手和打印

| 入口 | 检查范围 |
|---|---|
| [书稿检查](../scripts/check_book.py) | 计入本节后，90 个 Markdown 文件，675 张表、6,085 处本地引用，保留对原始 46 个输入文件的哈希检查。独立解析检查 59 个章文件和 470 张章内表格 |
| [插图](../scripts/check_figures.cjs)与[逐帧检查](../scripts/visuals/check.cjs) | 441 幅 SVG，共 13,040 个文字节点。1,718 步的横、竖布局共 3,436 帧，未报告文字越界或重叠 |
| [离线整书](../../fusion-html/tools/test.cjs) | Chrome 阻断外部请求后检查 66 页，8,658 页放映、590 道题的展开与收起、跳转、搜索、图片与放映控件。原有 20 个多案例演示共 70 个案例、621 步 |
| [章内练习和跨章推演](../../fusion-html/tools/test-labs.cjs) | [互动页](../../fusion-html/demos.html#practice)按篇收录 59 项章内练习，学习路线另有递归和 AArch64 两项跨章推演。本轮新增的 46 项章内练习与 1 项跨章练习共 271 组输入、1,072 次作答，逐组测试选项、错误反馈、提示、回退与重来。Chrome 和 WebKit 26.0 各检查 320、390、744、834、1194、1440 六种宽度 |
| [屏幕](../../fusion-html/tools/responsive.cjs) | Chrome 的 15 种窗口、触摸滑动和旋转检查。WebKit 26.0 在 10 种视口下检查 66 页、20 个演示和 354 个图解入口共 4,400 次。使用浏览器模拟窗口，未用实体手机或平板 |
| 打印 | 两版图册各输出 441 页 A4 横向 PDF。分别逐页核对纸面版图号和交互版图名。第 57 章筛选后灰度输出 8 页，未做实体打印 |
| 公式 | KaTeX 0.16.22 与 MathJax 3.2.2 分别通过 1,499 段，另渲染第 42 章的 Mermaid。核对 `e186216` 的 GitHub 返回内容，65 个文件中 1,499 段 TeX 的内容、顺序及行内或独立形式与本地一致。HTML 版收录 1,435 段，另一些公式在书稿校勘资料中。渲染输入一致不能代替推导复核 |

## 2026 年 12 月 31 日 · 多案例演示扩充

保留原来 20 个演示及其入口，新增 38 个。独立演示按[脚本清单](../../fusion-html/tools/demos.cjs)计数，覆盖 52 章，合计 58 个。下面的预设案例数和步数不包含临时输入、逐步图解和动手练习。

| 项目 | 核查结果与范围 |
|---|---|
| [离线整书](../../fusion-html/tools/test.cjs) | 66 页，59 章共 9,004 页放映，590 道题、441 幅插图、354 幅逐步图解。207 个演示案例的 1,765 步可以前进、回退。逐页放映纳入各独立演示的首个案例 |
| [演示入口](../../fusion-html/tools/test-demos.cjs) | 目录卡片、章号与篇章筛选、同章多演示、深链接、退出放映和 22 项自选输入的有效及错误输入。另见[计算结果抽查](../../fusion-html/tools/check-models.cjs) |
| SVG | 新增 38 个演示的 1,144 个预设步骤各画横竖两版。Chrome 检查 2,288 张画面的文字边界与重叠，另核对 SVG 标题、说明和无障碍引用 |
| [窗口检查](../../fusion-html/tools/responsive.cjs) | Chrome 用 17 种窗口检查页面与代表性放映入口，另在手机竖屏遍历所有预设步骤。WebKit 26.0 在 9 种窗口逐一打开放映并移到第 2 步，58 × 9 共 522 组。未使用实体手机或平板 |
| [第 3 章](../../fusion-html/03.html#play) | Clang 和 LLVM 18.1.8。对 s 取 −999、−7、0、3、999，对 x 取 −999、−2、0、5、999，宿主分别运行随书 C 和 IR 的编译产物，25 组返回值与网页一致。另对 AArch64 Linux 目标比较两个对象文件的 .text，12 字节与图示相符。[复核命令](../../fusion-html/README.md) |

## 2026 年 12 月 31 日 · 后端五个问题与本机编译对照

本轮扩写第 33 章和第 42 至 48 章，保留各章原有段落和题目。可以从[学习路线](../LEARNING-PATH.md#拿同一个-2-走过后端的五个问题)进入。原有 LLVM 18.1.8 的快照仍按生成时的条件引用，本轮本机观察单独使用 Apple Clang 17.0.0（clang-1700.6.4.2），默认目标为 arm64-apple-darwin24.6.0。

| 检查对象 | 操作与结果 |
|---|---|
| [消除 φ 前后](../05-program-analysis/33.md) | 从 last.ll 导出机器 PHI 消除前后的表示，核对 %11 带回下一轮，%12 留给出口。运行 `python3 scripts/check_analysis.py --clang clang`，两档优化各通过计数器 522 例及第 32 章 19,534 例。期望值另算 |
| [合法化与回调](../07-code-generation/42.md) | 本机编译到 armv6m-none-eabi 软件浮点目标，核对 IR 的 fadd、机器表示的两只实参寄存器与汇编的辅助调用。未链接或执行该交叉目标的产物。宿主运行 `sh scripts/check_visit.sh`，两档各通过 22,222 例，另查初值 0、10 的计数和返回值 |
| [调度](../07-code-generation/43.md) | 保留原 RV32IM 实验的顺序。另用本机默认 arm64 目标生成调度前后两份 MIR，观察乘加和提前加载。`python3 scripts/check_backend.py` 复算两份顺序的逐步活跃数与峰值 5、6。格数采用教材的等宽假设 |
| [分配与换位](../07-code-generation/44.md) | 对照本机 sum.c 在虚拟寄存器改写前后的 MIR，核实 w10 的复用及 w8 到 w0 的返回复制。枚举第 46 章模拟机的 49 组固定占用边界，逐格检查 A、B、x 和栈槽 |
| [栈帧与目标文件](../07-code-generation/47.md) | 在 arm64 macOS 上从 [last.ll](../examples/analysis/last.ll) 用 `-O0` 生成[汇编](../examples/analysis/last.arm64.s)和[转储](../examples/analysis/last.arm64.dump)。用 `otool -t`、`otool -tv` 依次输出指令字与反汇编。检查脚本从指令字解出 0x2c 到 0x14 的回跳及两条加载的位置。演示的入口 SP 取 4096，便于手算 |
| [七项新增演示](../../fusion-html/tools/check-models.cjs) | 新增 24 个预设、249 步。覆盖上限 −9 到 9、两组四张卡片的 48 种次序、两种算式各 120 种排法、错误跳转与漏写反例、两处插槽的 81 种组合。BPF 按随书布局推演 |
| 两版一致性 | [校验器](../scripts/check_book.py)检查章序、题目、链接、表格和公式。KaTeX 与 MathJax 分别通过 1,504 段，Mermaid 可渲染。HTML 内有 1,440 段公式。Chrome 测试 66 个离线页面、65 项演示共 231 例 2,014 步、17 种窗口。另对七个新入口各测六种窗口下的正文和放映画面。窗口测试未使用实体手机或平板 |

## 2026 年 12 月 31 日 · 三轮原理图与可改输入的演示

对照扩写前的 `49e8196`，逐章去掉本轮带有 `walk:atlas` 标记的新增段落，合并重复空行后，59 章原文一致。原书有时把一个构造过程分成多张图，教材把这些图合在一次播放中。三轮合计 326 项原图记录，新增 303 幅图解、1,055 步。原书的图、表、代码与公式分别统计。

| 复查对象 | 验证方法与结果 |
|---|---|
| [核查清单](figures/audit/README.md) | 第一轮 18 项缺图，第二轮 237 项原先讲解不全，第三轮从原来用文字说明的 148 项中选出 71 项。现有 636 项原理图中，484 项有逐步图或演示，42 项有静态图，77 项用文字等方式说明，另有 31 项主动取舍、2 项图文矛盾待查。脚本能核对证据与链接，内容是否等价要结合例子判断 |
| [新图与原图的对应](../scripts/visuals/check-atlas.cjs) | 从 `llvm/fusion` 运行 `node scripts/visuals/check-atlas.cjs`。由原图编号找到小节与图解，再反向核对。比较末帧生成的 SVG 与两版插图文件，检查播放过程确有图形变化 |
| [两套版面](../scripts/visuals/check.cjs) | 657 幅图解、2,773 步，横竖共 5,546 帧。Chrome 检查 744 幅 SVG 的 20,712 个文字节点，并将全图册一次输出为打印文件。未做实体打样 |
| [独立演示](../../fusion-html/tools/check-models.cjs) | 新增 35 项，每项均可改输入。新增 111 个预设、680 步。检查正常答案、非法输入和反例，例如枚举四格寄存器的 64 种占用与保留组合，复算 100 组 B 的费用，检查有符号 26 位调用位移的正负边界 |
| [交互版整站](../../fusion-html/tools/test.cjs) | 离线检查 66 页、590 道练习、1,440 段公式与 10,836 页放映。核对 100 个独立演示的 342 个预设、2,694 步，以及 657 幅逐步图解的 2,773 步。第 2、9、39 章只有带后缀的演示入口，首页按实际锚点跳转 |
| 交互版适配 | 用 Chrome 模拟 17 种窗口。在 320、568、744、834、1194、1440 像素宽的窗口中另查 35 个新入口和放映布局，共 210 次。未用手机或平板真机验收 |

重新构建时先按[交互版的说明](../../fusion-html/README.md#从书稿重新生成)安装依赖。在 `llvm/fusion` 目录执行下面的命令。本次在临时副本重建，章节、图片和页面与仓库文件一致。

```sh
node scripts/visuals/generate.cjs
python3 scripts/catalog.py
node ../fusion-html/tools/build.cjs
node scripts/visuals/check-atlas.cjs
python3 scripts/audit_figures.py --check
node ../fusion-html/tools/check-models.cjs
```
