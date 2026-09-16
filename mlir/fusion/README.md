# MLIR 融合教程：从 IR 到编译流水线

这是一份以 **MLIR** 为主线的中文教程，融合三套现有 Markdown：`insider-compiler` 的概念与机制、`mlir-compiler` 的变换实现与项目分析、`toy/aiversion` 的逐步实践。目标读者会读基本代码，但还不熟悉编译器、SSA 或 MLIR；正文从具体计算出发，解释表示为何这样设计、变换怎样保持语义，以及下一阶段还缺什么信息。

本教程按知识依赖重新组织，不按三份来源依次摘摘要。正文保留必要的实现细节，并补充逐元素索引、worklist、合法化、别名冲突、分块依赖、线程布局等推导。来源章节链接用于追溯和继续钻研，主线解释在本目录内闭合。

现有六部分、27 章保持不变。章内继续按“遇到什么问题 → 引入所需概念 → 展开输入与中间步骤 → 检查结果和适用条件”铺开；新增细节包括 SCCP 回边、缓冲化读写次序、融合坐标映射、负数 Affine 降低、共享内存布局和 IREE 配置到线程坐标。补写范围与验证见 [深化记录](review/DEPTH-REVIEW.md)。

## 为什么这三份资料可以融合

| 来源 | 提供的核心内容 | 在融合版中的作用 |
|---|---|---|
| [insider-compiler](../insider-compiler/README.md) | IR、类型属性、接口、Pass、重写、方言、Triton、数学基础 | 建立通用机制，并解释各层表示保留的信息 |
| [mlir-compiler](../mlir-compiler/mlir-ch2.md) | 工具内部、conversion、Vector→GPU、Affine、IREE | 深入驱动算法和真实流水线的选择与约束；该目录没有独立 README，以章内目录组织 |
| [Toy 扩充教材](../toy/aiversion/README.md) | 从语言入口到 JIT 的连续小编译器 | 提供贯穿前半书的可观察实践，以及新手容易漏掉的衔接 |

读取范围以三目录的章节 Markdown 为准；未把 `pdf/`、`guide/`、`notes/`、`official/`、OCR 当作补充正文库。必要实现核对沿指定 Markdown 已引用的源码进行。具体到来源章的取舍与对应关系见 [来源覆盖表](SOURCES.md)。

这份融合版覆盖 MLIR 主线，不宣称逐段包含三本资料的全部文本。词法解析、AI 编译发展史、通用整数规划求解细节、GPU 硬件百科只保留理解相关 MLIR 机制所需的部分。Triton 和 IREE 聚焦 MLIR 表示与变换，不扩展为独立的部署手册。

## 按顺序阅读

### 第一部分：读懂并扩展 IR

先从一个 2×3 张量的转置，认识多层表示；再建立 Operation/SSA/Region 的共同读法，最后学会定义操作及声明它的契约。[分部导读](part1-foundations/README.md)

1. [为什么需要多层 IR](part1-foundations/01-roadmap.md)：同一元素关系如何经过不同表示；环境和三个运行时刻。
2. [Operation、SSA、Block 与 Region](part1-foundations/02-ir-model.md)：分支汇合、块参数和支配的逐路径推导。
3. [类型、属性、Context 与存储](part1-foundations/03-types-attributes.md)：静态信息放在哪里，唯一化为何需要正确所有权。
4. [方言、ODS 与第一份 IR](part1-foundations/04-dialect-ods.md)：声明如何生成 C++，前端如何创建可验证操作。
5. [约束、Trait 与 Interface](part1-foundations/05-interfaces.md)：谁声明事实，谁提供可被通用算法调用的行为。

### 第二部分：组织与实施变换

将单个操作的定义连接到运行中的 pass，学习何时能重写、怎样传播信息、怎样到达不动点。[分部导读](part2-transformations/README.md)

6. [Pass、分析与工具入口](part2-transformations/06-pass-analysis.md)：嵌套、分析失效、流水线构建与执行。
7. [匹配重写、fold 与 DRR](part2-transformations/07-rewrite.md)：双转置、共享 use-def、贪心终止和常量物化。
8. [内联与形状推导](part2-transformations/08-shapes-inlining.md)：调用点信息怎样进入函数体，worklist 怎样逐轮推进。
9. [通用优化与数据流](part2-transformations/09-generic-optimizations.md)：CSE、LICM、mem2reg、SROA、SCCP 的条件与反例。

### 第三部分：逐层降低表示

不把 lowering 理解成改操作名字。逐步解释合法性、类型与 Value 重映射、值到存储、控制流及 ABI。[分部导读](part3-lowering/README.md)

10. [Conversion 的合法化驱动](part3-lowering/10-conversion.md)：partial/full/analysis、模式选择与失败路径。
11. [TypeConverter 与表示衔接](part3-lowering/11-type-conversion.md)：回调、签名、adaptor、materialization。
12. [Toy 到 Affine 循环](part3-lowering/12-toy-to-affine.md)：六个元素的下标对应，混合方言与不支持的 reshape。
13. [Bufferization](part3-lowering/13-bufferization.md)：旧值读取冲突、DPS、原地复用、复制和所有权。
14. [SCF、CF、MemRef 与描述符](part3-lowering/14-control-memory.md)：循环携带值到块参数，子视图到地址公式。
15. [LLVM 方言、LLVM IR 与 JIT](part3-lowering/15-llvm-jit.md)：转换、translation、外部调用与数值运行的边界。

### 第四部分：保留结构以便优化

矩阵乘作为新的工作负载进入主线；从索引映射推到分块与依赖，再理解 Vector 和显式变换程序。[分部导读](part4-structured/README.md)

16. [Linalg 的结构化计算](part4-structured/16-linalg.md)：2×3 与 3×4 矩阵乘如何得到三维迭代空间。
17. [Affine 与整数约束](part4-structured/17-affine.md)：维度、符号、迭代域、整数投影和同址依赖。
18. [分块与融合](part4-structured/18-tiling-fusion.md)：覆盖性、尾块、依赖次序、重算与局部性。
19. [Vector 与访存映射](part4-structured/19-vector.md)：transfer、转置、广播、padding 和 contraction。
20. [Transform、PDL 与 IRDL](part4-structured/20-transform.md)：变换调度、模式描述、动态 IR 定义分别解决什么问题。

### 第五部分：接入模型与映射目标

先明确 GPU 线程和设备模块的职责，再追到目标矩阵操作；回看模型接入、动态 shape 与专门表示需要保留的契约。[分部导读](part5-targets/README.md)

21. [GPU 映射与设备模块](part5-targets/21-gpu.md)：工作组、线程、边界、同步和设备代码分离。
22. [Vector、NVGPU 与 NVVM](part5-targets/22-nvgpu-nvvm.md)：片段布局、ldmatrix、mma 与版本约束。
23. [TOSA、Shape、量化与稀疏](part5-targets/23-tosa-shape-sparse.md)：接入语义、广播、形状证据、存储编码与分片。

### 第六部分：项目实践与综合验证

把前面的机制重新组合成完整特性和项目路线，最后用可复跑小实验确认理解。[分部导读](part6-projects/README.md)

24. [Toy 自定义结构类型](part6-projects/24-custom-types.md)：字段名→索引→属性→SSA 常量→形状→旧后端。
25. [Triton 的 MLIR 设计](part6-projects/25-triton.md)：线程布局正反索引、数据移动、访存优化与软件流水线。
26. [IREE 的 MLIR 流水线](part6-projects/26-iree.md)：配置、三级分块、循环分布、共享内存与目标转换。
27. [端到端实验与诊断](part6-projects/27-end-to-end.md)：Toy JIT、共享转置、预期失败和矩阵乘 lowering。

## 怎样读才不会再次被术语淹没

第一次顺序读 1～15 章，并实际打开每层 IR。每遇到一个变换，先回答“一个输出元素来自哪些输入”，再看 C++ 如何构造这些操作。进入 16～22 章后，对每个映射至少代入一组数字；图能说明关系，不能代替索引和合法性证明。

23 章是专题汇合点。如果主要关心模型接入，可以在读完 16 章后先读 23 章，再回到优化和 GPU。24 章可以在读完 15 章后提前阅读，用来检查自定义类型的完整接入。25、26 章应在掌握布局、依赖与转换后再读。

每章包含带解析练习。建议先遮住答案手算，再比较推理过程；不是只核对最后一个数字。前半书的 Toy 星号始终是逐元素乘，后半书矩阵乘明确带归约维。

```mermaid
flowchart LR
  A["1–5：IR 与契约"] --> B["6–9：变换与分析"]
  B --> C["10–15：表示与 lowering"]
  C --> D["16–20：结构化优化"]
  D --> E["21–23：目标与接入"]
  C --> F["24：类型扩展闭环"]
  E --> G["25–26：项目组合"]
  F --> H["27：实验与诊断"]
  G --> H
```

## 版本、示例与检查

社区 MLIR 和 Toy 主基准为 **LLVM 18.1.8**，提交 `3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff`。Triton 使用来源校订所述固定提交；IREE 匹配工程未在本地复现。历史 API 与本地可运行命令分别标明。

代码分为完整实验输入、源码摘录和教学示意。C++/TableGen 片段不是新建工程的完整构建产物；GPU、Triton、IREE 案例没有宣称实机执行。Mermaid 图可直接在支持的 Markdown 阅读器中渲染，所有重要关系也由附近文字解释。

- [示例与运行方法](examples/README.md)
- [实际验证范围与结果](review/VALIDATION.md)
- [来源覆盖与取舍](SOURCES.md)
- [术语对照和边界](GLOSSARY.md)

第 1 章使用 `TOY_BUILD`、`TOY_ROOT`、`TOY_LAB`；后续综合实验用 `MLIR_BIN` 指定同一构建的 bin 目录，两者关系为 `MLIR_BIN="$TOY_BUILD/bin"`。换环境时一起调整，避免使用不同版本工具。
