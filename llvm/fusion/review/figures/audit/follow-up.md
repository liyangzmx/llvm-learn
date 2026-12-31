# 需要补讲或查原版的项目

[核查总览](README.md) · [本地对照页](index.html)

点编号看原图，点行号看原文。逐步图的链接打开完整 SVG，放映入口在本地对照页。

## 龙书 第 5 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙05-025](../../../../compiler-loong/origin/images/f2fafe912e7c50dc769bb44e2cdcaab44aeb67a0ddfcc2ea20caca29f9efd802.jpg) [L1325](../../../../compiler-loong/origin/compiler-loong-ch5.md#L1325) | 图 | 待核 | 加入综合记录后，动作写 top−4 的 S₁ 和 top−5 的综合记录。图中 C.false 为问号，邻文却说展开时已复制 x。 | 《指南》没有此九格栈。按动作只填 true 的约定，false 应已从 S.next 取得，图文差异仍须核原版，不能直接改读。 | [§16.5](../../../03-semantics/16.md#L358)、[§21.4](../../../04-ir-and-runtime/21.md#L384) |

## 龙书 第 10 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙10-013](../../../../compiler-loong/origin/images/5d550fc81f3d7c7da18dc0ad6c7d30eda3ac86d44ab045f66467ad8eff7ed8cb.jpg) [L705](../../../../compiler-loong/origin/compiler-loong-ch10.md#L705) | 代码 | 缺口 | 从内到外遍历区域，按控制等价及受支配后继选候选块，移动后更新依赖。 | 未见按区域维护跨块候选集的过程，宜接在局部列表调度后，用菱形展示移动前后候选变化。 | — |
| [龙10-026](../../../../compiler-loong/origin/images/409a4c20b1a94ef4e0683aef9cc9e29a14aa52dd9d2b3255fb27d19576d9f48a.jpg) [L1358](../../../../compiler-loong/origin/compiler-loong-ch10.md#L1358) | 表 | 缺口 | 从直接边扩到最长简单路径，a到d得4，c经d到b与d经b到c均得2−T。 | 未见逐对求最强传递约束的矩阵。宜在环下界后补沿路相加、不同路径取最大，并说明可行间隔下绕环不能加强限制。 | — |

## 龙书 第 11 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙11-017](../../../../compiler-loong/origin/images/1c3aa04f412bd2b2cb4c7427386b0258dad6a15586bc0b140170aa6c7f0fd938.jpg) [L711](../../../../compiler-loong/origin/compiler-loong-ch11.md#L711) | 代码 | 缺口 | 先逆序收集上下界并消去当前变量，再顺序删掉外层已保证的冗余界限。 | 未见通用的投影与去冗余流程，宜配两层循环给出一次消元、一次界限回填。 | — |
| [龙11-033](../../../../compiler-loong/origin/images/10c303ef32e3f87727df4ae491411b37bcad781cddd0003da21e99da315d5611.jpg) [L2095](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2095) | 代码 | 缺口 | 遍历p从−100到99，分别按p=i−j−1和p=i−j筛选s₁、s₂。 | 未见把两条语句的不同处理器映射改写为循环守卫的过程，宜先验每条语句恰执行一次。 | — |
| [龙11-037](../../../../compiler-loong/origin/images/40cc6093de1f1fe63d5ebac84c6cb1424b097fe2f911e9b9022a48cad9c99434.jpg) [L2356](../../../../compiler-loong/origin/compiler-loong-ch11.md#L2356) | 代码 | 缺口 | p=−100和99各只执行一项，中间处理器再按符号拆出首尾单条语句。 | 未见分段消除内层守卫的完整例子，可用两个极端编号核对首尾处理与内部配对。 | — |
| [龙11-072](../../../../compiler-loong/origin/images/c5d13a905ecfe15aea44b6cb92188373aa5bc443f7b372fd56a2ebd5ad047413.jpg) [L3584](../../../../compiler-loong/origin/compiler-loong-ch11.md#L3584) | 代码 | 缺口 | 按(j,i)划分后AP、AM、T改用标量，D只留k这一维，DW仍保留多维下标。 | 未见从访问生命期推出数组收缩的演算，可对照沿k回扫还会用到哪些量。 | — |

## 龙书 第 12 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [龙12-020](../../../../compiler-loong/origin/images/8a8cf0ee91e47f9141542d46ae1d59d8d7b8cb089cfba2627561ec34ff7b9579.jpg) [L1084](../../../../compiler-loong/origin/compiler-loong-ch12.md#L1084) | 代码 | 缺口 | 在复制、读字段两条规则中同时查询vType、hType和assignable，限制新目标。 | 未见把子类型可赋值判定接入指向关系的规则，建议逐条对照过滤前后的结果。 | — |

## LLVM CodeGen 第 8 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码08-025](../../../../inside-llvm-codegen/origin/assets/figures/p177-table-8-8.png) [L511](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L511) | 表 | 缺口 | SU4 的克隆占据可选位和寄存器定义槽，SU11 仍暂缓。 | 建议接码08-024 的依赖图，逐栏更新克隆引起的定义者变化。 | — |
| [码08-041](../../../../inside-llvm-codegen/origin/assets/figures/p184-table-8-17.png) [L867](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch8.md#L867) | 表 | 缺口 | 复制 SU4 后先排副本、11、12，而原 4 仍与 10 同在候选中。 | 需保留原件和克隆各自的依赖计数，说明为何副本入序列后仍可选原件。 | — |

## LLVM CodeGen 第 11 章

| 原图与原文 | 类别 | 判定 | 原图表达的关系 | 对照结果 | 《指南》证据 |
|---|---|---|---|---|---|
| [码11-012](../../../../inside-llvm-codegen/origin/assets/figures/p353-11-11.png) [L346](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L346) | 图 | 待核 | B 反转条件跳 D，顺序进入 AB 执行 ### 后抵达 CurBB。A 的箭头指 AB，块内却仍写 jmp CurBB。 | 按文字执行 A 会跳过 ###。现有反转示例不能裁决这处矛盾，需查原图跳转目标以及 D 路径能否略去公共指令。 | [逐步图 真出口排在下一行，跳转应当去哪里](../../../assets/21-walk-deep-fall.svg)、[§48.2](../../../07-code-generation/48.md#L103) |
| [码11-033](../../../../inside-llvm-codegen/origin/assets/figures/p367-math-1.png) [L713](../../../../inside-llvm-codegen/origin/inside-llvm-codegen-ch11.md#L713) | 公式 | 缺口 | ExtTSP 对直落给满权，非零距离按方向采用 1024 或 640 的上限，乘以从 0.1 线性递减至零的系数。 | 未见按前后方向和距离折算非相邻边的模型。可用两条等频但方向相反的短跳对照，并标明参数属于该评分方案。 | — |
