# 需要补讲或查原版的项目

[核查总览](README.md) · [本地对照页](index.html)

点编号看原图，点行号看原文。逐步图的链接打开完整 SVG，放映入口在本地对照页。

## 龙书 第 5 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙05-025](../../../../compiler-loong/origin/images/f2fafe912e7c50dc769bb44e2cdcaab44aeb67a0ddfcc2ea20caca29f9efd802.jpg) [L1325](../../../../compiler-loong/origin/compiler-loong-ch5.md#L1325) | 图 | 待核 | 加入综合记录后，动作写 top−4 的 S₁ 和 top−5 的综合记录。图中 C.false 为问号，邻文却说展开时已复制 x。 | 《指南》没有此九格栈。按动作只填 true 的约定，false 应已从 S.next 取得，图文差异仍须核原版，不能直接改读。 | [§16.5](../../../03-semantics/16.md#L302)、[§21.4](../../../04-ir-and-runtime/21.md#L370) |

## 龙书 第 10 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙10-013](../../../../compiler-loong/origin/images/5d550fc81f3d7c7da18dc0ad6c7d30eda3ac86d44ab045f66467ad8eff7ed8cb.jpg) [L705](../../../../compiler-loong/origin/compiler-loong-ch10.md#L705) | 代码 | 缺口 | 从内到外遍历区域，按控制等价及受支配后继选候选块，移动后更新依赖。 | 未见按区域维护跨块候选集的过程，宜接在局部列表调度后，用菱形展示移动前后候选变化。 | — |
| [龙10-026](../../../../compiler-loong/origin/images/409a4c20b1a94ef4e0683aef9cc9e29a14aa52dd9d2b3255fb27d19576d9f48a.jpg) [L1358](../../../../compiler-loong/origin/compiler-loong-ch10.md#L1358) | 表 | 缺口 | 从直接边扩到最长简单路径，a到d得4，c经d到b与d经b到c均得2−T。 | 未见逐对求最强传递约束的矩阵。宜在环下界后补沿路相加、不同路径取最大，并说明可行间隔下绕环不能加强限制。 | — |

## 龙书 第 11 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙11-002](../../../../compiler-loong/origin/images/ab909df48d75d68bde1e3ba0b03a1130c30a1d3a8898839457aa412d89d4eb9e.jpg) [L77](../../../../compiler-loong/origin/compiler-loong-ch11.md#L77) | 图 | 缺口 | 每颗处理器两级缓存下各有本地内存，各组再经互连相接。 | 未见对照本地与远端访问路径的图。可在并行划分前标出数据归属，解释跨节点代价。 | — |
| [龙11-017](../../../../compiler-loong/origin/images/1c3aa04f412bd2b2cb4c7427386b0258dad6a15586bc0b140170aa6c7f0fd938.jpg) [L711](../../../../compiler-loong/origin/compiler-loong-ch11.md#L711) | 代码 | 缺口 | 先逆序收集上下界并消去当前变量，再顺序删掉外层已保证的冗余界限。 | 未见通用的投影与去冗余流程，宜配两层循环给出一次消元、一次界限回填。 | — |
| [龙11-026](../../../../compiler-loong/origin/images/750a49947100789a644b85f1bcd5eb64bba8543773cdce932f2344b9c7ef2baa.jpg) [L1520](../../../../compiler-loong/origin/compiler-loong-ch11.md#L1520) | 图 | 缺口 | v₀作为常量原点，v₀→v₁→v₃→v₀的权为−1、−4、4，总和为负。 | 未见以负环判差分约束不可行的图，可把三条不等式相加得到矛盾，注明边的方向约定。 | — |
| [龙11-029](../../../../compiler-loong/origin/images/1c435678bc45c593d09afff4b4750f06fe099c2522310006524ab2682cc35c77.jpg) [L1818](../../../../compiler-loong/origin/compiler-loong-ch11.md#L1818) | 图 | 缺口 | 两个循环点经不同仿射下标命中同一数组项，图中还要求两点映到同一处理器。 | 未见由相遇方程推导无通信分配条件的对照图，宜并列数据映射与处理器相等式。 | — |
| [龙11-033](../../../../compiler-loong/origin/images/10c303ef32e3f87727df4ae491411b37bcad781cddd0003da21e99da315d5611.jpg) [L2095](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2095) | 代码 | 缺口 | 遍历p从−100到99，分别按p=i−j−1和p=i−j筛选s₁、s₂。 | 未见把两条语句的不同处理器映射改写为循环守卫的过程，宜先验每条语句恰执行一次。 | — |
| [龙11-037](../../../../compiler-loong/origin/images/40cc6093de1f1fe63d5ebac84c6cb1424b097fe2f911e9b9022a48cad9c99434.jpg) [L2356](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2356) | 代码 | 缺口 | p=−100和99各只执行一项，中间处理器再按符号拆出首尾单条语句。 | 未见分段消除内层守卫的完整例子，可用两个极端编号核对首尾处理与内部配对。 | — |
| [龙11-055](../../../../compiler-loong/origin/images/02de259a020bba0bcc36b5d24392e64185bdc78d91d73c401cfe33c7390803b4.jpg) [L2586](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2586) | 图 | 缺口 | s₁向s₂供数，只有s₂带自环，反映不同轮间接写可能命中同一格。 | 未见由这种语句依赖图划出并行段和串行段的实例，可用两条边解释同步屏障的位置。 | — |
| [龙11-056](../../../../compiler-loong/origin/images/40f59ffbc2cc51c6f829d12d12cf11968a9e25a997ef47e5c6dcb5280641b817.jpg) [L2608](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2608) | 图 | 缺口 | s₁与s₃互有依赖，s₂只向s₃供数，可先算s₂的全部实例。 | 未见按语句强连通分量分裂循环的实例，宜并排放置缩点结果和重排后两段循环。 | — |
| [龙11-072](../../../../compiler-loong/origin/images/c5d13a905ecfe15aea44b6cb92188373aa5bc443f7b372fd56a2ebd5ad047413.jpg) [L3584](../../../../compiler-loong/origin/compiler-loong-ch11.md#L3584) | 代码 | 缺口 | 按(j,i)划分后AP、AM、T改用标量，D只留k这一维，DW仍保留多维下标。 | 未见从访问生命期推出数组收缩的演算，可对照沿k回扫还会用到哪些量。 | — |

## 龙书 第 12 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙12-020](../../../../compiler-loong/origin/images/8a8cf0ee91e47f9141542d46ae1d59d8d7b8cb089cfba2627561ec34ff7b9579.jpg) [L1084](../../../../compiler-loong/origin/compiler-loong-ch12.md#L1084) | 代码 | 缺口 | 在复制、读字段两条规则中同时查询vType、hType和assignable，限制新目标。 | 未见把子类型可赋值判定接入指向关系的规则，建议逐条对照过滤前后的结果。 | — |

## 虎书 第 7 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [虎07-008](../../../../TigerBook-Chinese/images/b129ad1f5f57701592305eebcbceba6be28a33c2fdd48a81a14fa07d3440d0b1.jpg) [L587](../../../../TigerBook-Chinese/01-编译基础/第7章-翻译成中间代码.md#L587) | 图 | 缺口 | 记录构造用malloc分配n×W字节到r，顺次向r加各字段偏移写入e₁至eₙ，ESEQ最后交出r。 | 字段布局和副作用排序各有讲解，未见把分配、逐字段初始化和返回指针连成一棵IR树。宜补一个两字段记录的完整降级过程。 | — |

## 虎书 第 14 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [虎14-003](../../../../TigerBook-Chinese/images/369e89bbdae2633ef4115c335a39e8ca1b4641178dd745b99d2f4c453ba26ad5.jpg) [L309](../../../../TigerBook-Chinese/02-高级主题/第14章-面向对象的语言.md#L309) | 图 | 缺口 | 多继承时给共现字段分配固定槽，D容纳a至e，B和C为保持b、c、d的位置各留空洞。 | 多基类子对象调址未回答如何对字段冲突图着色。宜补空槽布局，再比较固定偏移换来的空间损耗。 | — |

## LLVM CodeGen 第 2 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码02-012](../../../../inside-llvm-codegen/origin/assets/figures/p038-2-12.png) [L902](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch2.md#L902) | 图 | 缺口 | 分支复制传播后，φ 同族名字可能仍相互干扰，区分 C-SSA 与 T-SSA。 | 宜在第 33 章加保留旧值到汇合点的反例，展示删除一次复制何时改变干扰。 | — |
| [码02-014](../../../../inside-llvm-codegen/origin/assets/figures/p040-2-14.png) [L1006](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch2.md#L1006) | 图 | 缺口 | Sreedhar 先查 φ 相关活跃区间是否冲突，再引入新名隔开。 | 宜补选择在哪一侧插入复制的判据及改名后的区间。 | — |

## LLVM CodeGen 第 7 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码07-014](../../../../inside-llvm-codegen/origin/assets/figures/p119-7-14.png) [L400](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch7.md#L400) | 图 | 缺口 | 调用结束节点交出链和 glue，随后才能读取返回寄存器。 | 可补一张拆开数值、顺序与紧邻约束的最小调用图。 | — |
| [码07-019](../../../../inside-llvm-codegen/origin/assets/figures/p124-7-19.png) [L491](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch7.md#L491) | 图 | 缺口 | 不支持的浮点类型改用整数承载位型，浮点加法交给辅助函数。 | 宜补一个软浮点例子，区分搬运原位型和做整数数值加法。 | — |

## LLVM CodeGen 第 8 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码08-015](../../../../inside-llvm-codegen/origin/assets/figures/p173-8-13.png) [L373](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L373) | 图 | 缺口 | 保留原定义，另复制一份供部分后继使用。 | 补一个允许重算的纯操作，指出含副作用的定义不可随意复制。 | — |
| [码08-016](../../../../inside-llvm-codegen/origin/assets/figures/p173-8-14.png) [L375](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L375) | 图 | 缺口 | 把当前单元接到克隆后的定义，改变下一次就绪判断。 | 建议接续上一图逐条核对重连后的前驱和未处理使用数。 | — |
| [码08-017](../../../../inside-llvm-codegen/origin/assets/figures/p174-8-15.png) [L389](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L389) | 图 | 缺口 | 不宜克隆时，增设 CopyToSU 和 CopyFromSU 以保存寄存器内容。 | 应画清旧值暂存到何处，哪次读取换了来源。 | — |
| [码08-018](../../../../inside-llvm-codegen/origin/assets/figures/p174-8-16.png) [L391](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L391) | 图 | 缺口 | 保存与恢复节点还需彼此的依赖，避免恢复先于保存。 | 在副本图补上排序边，删边后试排一次错误顺序。 | — |
| [码08-025](../../../../inside-llvm-codegen/origin/assets/figures/p177-table-8-8.png) [L511](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L511) | 表 | 缺口 | SU4 的克隆占据可选位和寄存器定义槽，SU11 仍暂缓。 | 建议接码08-024 的依赖图，逐栏更新克隆引起的定义者变化。 | — |
| [码08-041](../../../../inside-llvm-codegen/origin/assets/figures/p184-table-8-17.png) [L867](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L867) | 表 | 缺口 | 复制 SU4 后先排副本、11、12，而原 4 仍与 10 同在候选中。 | 需保留原件和克隆各自的依赖计数，说明为何副本入序列后仍可选原件。 | — |
| [码08-053](../../../../inside-llvm-codegen/origin/assets/figures/p193-table-8-26.png) [L1300](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L1300) | 表 | 缺口 | SU10 的局部 PDiff 为 1，重复使用的 %8 已经活跃，当前和峰值均保持 4。 | 应补反例说明静态使用数减定义数不能直接累加成实际活跃数。 | — |
| [码08-054](../../../../inside-llvm-codegen/origin/assets/figures/p193-table-8-27.png) [L1322](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L1322) | 表 | 缺口 | SU9 读一个写一个，PDiff 为零，当前从 4 降至 3，峰值仍为 4。 | 与上一行配套画出已活跃的 %2 和退出的 %9，解释为何三个数字能同时不同。 | — |

## LLVM CodeGen 第 9 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码09-005](../../../../inside-llvm-codegen/origin/assets/figures/p222-9-5.png) [L153](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch9.md#L153) | 图 | 缺口 | 循环头复制到首次进入和回跳路径，原 φ 的来路也改变。 | 宜补一轮与零轮对读，标明哪个副本读入初值，哪个接收上轮值。 | — |

## LLVM CodeGen 第 10 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码10-004](../../../../inside-llvm-codegen/origin/assets/figures/p255-10-4.png) [L355](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L355) | 图 | 缺口 | 从使用%3逆查EXTRACT&#95;SUBREG，只需%2的sub1，沿REG&#95;SEQUENCE追到%1，供sub0的%0未被用到。 | 未见逐子寄存器反推使用掩码的实例。宜从抽取位置倒推哪一份输入死亡，区分整寄存器仍活跃的情况。 | — |
| [码10-005](../../../../inside-llvm-codegen/origin/assets/figures/p255-10-5.png) [L357](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L357) | 图 | 缺口 | 从定义向下追踪，%1来自IMPLICIT&#95;DEF，因此拼出的%2只有sub0有实值，从sub1抽取的%3仍未定义。 | 缺正向传播定义掩码的对照。应标明为什么被读到的片段仍可未定义，并与未使用的已定义片段分开。 | — |
| [码10-011](../../../../inside-llvm-codegen/origin/assets/figures/p274-10-11.png) [L1023](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L1023) | 图 | 缺口 | 以全1的Mass为起点，把头块份额按LoopLocal与LoopExit的31比1分给循环体和退出块，两份相加还原父份额。 | 未见机器基本块频率分析的份额分配过程。宜先在单环演算分流与守恒，明确31比1来自启发式。 | — |
| [码10-028](../../../../inside-llvm-codegen/origin/assets/figures/p305-10-26.png) [L1896](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L1896) | 图 | 缺口 | 一次定义三次使用形成三段，R1先后容纳V1、V2，中段空闲可并入Gap1，另将Gap3与V2比权重。 | 未见块内按相邻使用点分段、按冲突者权重扩展候选的演算。宜演示同一物理寄存器两个阻挡者。 | — |
| [码10-038](../../../../inside-llvm-codegen/origin/assets/figures/p310-10-29.png) [L2139](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L2139) | 图 | 缺口 | 四块入口和出口先编号0到7，1、2、7同属一束，3、4、6同属另一束，0与5各自独立。 | 缺以相连的块出口与后继入口构造等价类的步骤，需展示回边怎样合并到循环入口并从边束映回块。 | — |
| [码10-039](../../../../inside-llvm-codegen/origin/assets/figures/p311-10-30.png) [L2169](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L2169) | 图 | 缺口 | 将占用冲突段与块内活跃段叠放，得到两端都用栈、仅出口用栈、两端用寄存器和仅入口用栈四种组合。 | 未见由冲突起止位置推导边界偏好的四例。宜另标块内短冲突仍可能增加费用。 | — |
| [码10-047](../../../../inside-llvm-codegen/origin/assets/figures/p321-10-38.png) [L2334](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch10.md#L2334) | 图 | 缺口 | 九块双循环压为七束，BB.7出口和BB.0出口同接束1，BB.6出口与BB.2出口同接束3。 | 尚缺嵌套回边和分支同时存在时的束编号实例。宜先合并前驱输出与后继输入，再检验两处回边。 | — |

## LLVM CodeGen 第 11 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码11-012](../../../../inside-llvm-codegen/origin/assets/figures/p353-11-11.png) [L346](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L346) | 图 | 待核 | B 反转条件跳 D，顺序进入 AB 执行 ### 后抵达 CurBB。A 的箭头指 AB，块内却仍写 jmp CurBB。 | 按文字执行 A 会跳过 ###。现有反转示例不能裁决这处矛盾，需查原图跳转目标以及 D 路径能否略去公共指令。 | [逐步图 真出口排在下一行，跳转应当去哪里](../../../assets/21-walk-deep-fall.svg)、[§48.2](../../../07-code-generation/48.md#L69) |
| [码11-019](../../../../inside-llvm-codegen/origin/assets/figures/p356-11-18.png) [L418](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L418) | 图 | 缺口 | prevBB 的 jcc 经只含 jmp bar 的 CurBB 到 bar，折叠后条件跳转直接瞄准 bar。 | 未见这组连续机器跳转的折叠。宜画两种出口及其他入边，分清改写条件目标和确认中转块可删这两步。 | — |
| [码11-031](../../../../inside-llvm-codegen/origin/assets/figures/p366-11-30.png) [L656](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L656) | 图 | 缺口 | 固定 B0、B1、B2，交换 B3 与 B4 不改相邻边得分，却改变频次 500 的目标是否落在首条缓存行。 | 未见用同分布局讨论指令缓存行的反例。按首块对齐、每块 16 字节、一行 64 字节复算，B4 排第四时与 B0 同行，勿照搬原文末句的命中率方向。 | — |
| [码11-033](../../../../inside-llvm-codegen/origin/assets/figures/p367-math-1.png) [L713](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L713) | 公式 | 缺口 | ExtTSP 对直落给满权，非零距离按方向采用 1024 或 640 的上限，乘以从 0.1 线性递减至零的系数。 | 未见按前后方向和距离折算非相邻边的模型。可用两条等频但方向相反的短跳对照，并标明参数属于该评分方案。 | — |
| [码11-040](../../../../inside-llvm-codegen/origin/assets/figures/p374-11-36.png) [L924](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L924) | 图 | 缺口 | MFS 把两个函数的热段相接放进 text.hot，把 5、E 合放 text.unlikely，跨区跳转仍回到各自函数的汇合处。 | 未见跨函数冷热分区图。宜标明 2→5→4 和 B→E→D，说明改分区后仍按原函数控制流执行。 | — |
