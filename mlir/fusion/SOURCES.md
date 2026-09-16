# 来源、覆盖与取舍

本教程以三套已有的章节 Markdown 为资料基础。融合方式是按知识依赖重排、保留关键机制和必要代码、补充跨资料的推导与例子；没有把来源文件改写成精简版，也没有要求读者去其他目录拼合主线。

## 资料选择与版本

1. `insider-compiler` 顶层第 1～15 章、分部导读、附录及 README 提供范围和正文。以校订 Markdown 为准；没有将 OCR/PDF 重新作为正文库。
2. `mlir-compiler` 顶层第 1～6 章没有独立 README，以各章开头与章节标题建立目录；主要采用第 2～6 章的 MLIR 技术内容。
3. `toy/aiversion` 第 0～7 章与 README 为实践主线。没有用 `toy/official` 替换用户指定的扩充教材。

目录清点与哈希在 [来源清单](review/source-manifest.json) 中。清单记录资料边界，不表示每个文件的每句话都进入融合正文。`pdf/`、`guide/`、`notes/`、`official/` 不属于本次正文资料池；原章节已经引用且为验证所必需的本地源码可沿链接核对。source/issue 历史记录不自动转成本次已完成的实验。

社区 MLIR/Toy 基准：LLVM 18.1.8，提交 `3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff`。Triton 部分采用源资料说明的固定提交；IREE 缺少匹配工程，保留历史实现的分析性质。源资料有些书稿来自其他版本，融合时优先维持一条内部一致的教学路线，并明确未验证范围。

## insider-compiler 对应关系

| 来源 | 主要进入融合章 | 保留与取舍 |
|---|---|---|
| [第 1 章](../insider-compiler/insider-compiler-ch1.md) | 1 | 多层 IR 的动机与逐层表示；压缩发展背景 |
| [第 2 章](../insider-compiler/insider-compiler-ch2.md) | 2、4～7 | IR 结构与共同设施；在实际使用处解释 |
| [第 3 章](../insider-compiler/insider-compiler-ch3.md) | 3、4、24 | 类型属性、存储、Context、ODS、方言；不逐项照搬全部 API 清单 |
| [第 4 章](../insider-compiler/insider-compiler-ch4.md) | 5、8、13、20 | 谓词、Trait、Interface 及通用算法的契约 |
| [第 5 章](../insider-compiler/insider-compiler-ch5.md) | 6、9 | Pass、嵌套、分析、插桩与失效 |
| [第 6 章](../insider-compiler/insider-compiler-ch6.md) | 7、10、11 | Pattern、rewriter、fold、greedy、conversion |
| [第 7 章](../insider-compiler/insider-compiler-ch7.md) | 9 | 通用优化与数据流；强调条件和手算，不逐个复刻全部实现 |
| [第 8 章](../insider-compiler/insider-compiler-ch8.md) | 23、27 | TOSA 接入、形状、Linalg 转换 |
| [第 9 章](../insider-compiler/insider-compiler-ch9.md) | 13、16～19、26 | Linalg、Affine、Vector、Bufferization 和优化路径 |
| [第 10 章](../insider-compiler/insider-compiler-ch10.md) | 14、15、23 | 结构方言、Tensor/MemRef、Shape、稀疏；基础算术在例子中使用 |
| [第 11 章](../insider-compiler/insider-compiler-ch11.md) | 15、21、22、25 | LLVM 与 GPU 目标；以 CPU/NVIDIA 路线展开，其他硬件非完整教程 |
| [第 12 章](../insider-compiler/insider-compiler-ch12.md) | 20 | Transform、PDL/PDLL、IRDL 的分工与实践 |
| [第 13 章](../insider-compiler/insider-compiler-ch13.md) | 25 | TTIR/TTGIR、布局、访存、转换消除、矩阵与流水线；不复制全部历史长 IR |
| [第 14 章](../insider-compiler/insider-compiler-ch14.md) | 17、18 | 迭代域、依赖、分块与融合；数学在使用处引入 |
| [第 15 章](../insider-compiler/insider-compiler-ch15.md) | 17 | 整数约束、投影、可行性与 Presburger；不独立展开完整 LP/ILP 求解教材 |
| [附录](../insider-compiler/insider-compiler-appendix.md) | 23 | DLTI、Quant、Async、Mesh、UB；版本不存在的方言仅交代范围 |

## mlir-compiler 对应关系

| 来源 | 主要进入融合章 | 与其他资料的互补 |
|---|---|---|
| [第 1 章](../mlir-compiler/mlir-ch1.md) | 1 的范围判断 | AI 编译背景压缩，保留 MLIR 动机 |
| [第 2 章](../mlir-compiler/mlir-ch2.md) | 6、15、21、27 | 从工具入口、PassManager 到 translation/序列化边界 |
| [第 3 章](../mlir-compiler/mlir-ch3.md) | 7、10、11 | 深入驱动器、TypeConverter 回调、合法化图与模式选择 |
| [第 4 章](../mlir-compiler/mlir-ch4.md) | 19、21、22、25 | Vector 到 GPU/NVGPU/NVVM，补出 lane 与片段映射 |
| [第 5 章](../mlir-compiler/mlir-ch5.md) | 17、18 | Affine 依赖、tiling/fusion 的执行与约束 |
| [第 6 章](../mlir-compiler/mlir-ch6.md) | 26 | IREE 配置、三级分块、分布、promotion、向量化，补小规模索引推导 |

## Toy aiversion 对应关系

| 来源 | 主要进入融合章 | 采用方式 |
|---|---|---|
| [第 0 章](../toy/aiversion/00-preflight.md) | 1、27 | 版本、三个时刻、实验诊断 |
| [第 1 章](../toy/aiversion/01-from-source-to-ast.md) | 1、4 的入口背景 | 保留 AST/MLIR 边界，不展开整套词法语法教程 |
| [第 2 章](../toy/aiversion/02-first-mlir.md) | 2～4 | Operation、ODS、注册、MLIRGen 与文本往返 |
| [第 3 章](../toy/aiversion/03-rewriting.md) | 7、27 | 双转置、共享 use、DRR、fold 和终止 |
| [第 4 章](../toy/aiversion/04-interfaces-and-shapes.md) | 5、8、23 | 内联与形状接口，worklist 与动态形状边界 |
| [第 5 章](../toy/aiversion/05-progressive-lowering.md) | 10～14、27 | 非方阵、混合方言、Value/存储、Print 与 reshape 负例 |
| [第 6 章](../toy/aiversion/06-llvm-and-jit.md) | 14、15、27 | 描述符、CFG、printf、translation/JIT |
| [第 7 章](../toy/aiversion/07-custom-types.md) | 3、24、27 | 唯一化、字段映射、常量树、fold/物化/shape |

两个已有教学输入 `03-shared-transpose.mlir` 和 `05-live-reshape.toy` 来自指定 aiversion 的 examples，融合版保留其语义并重新运行；其余综合输入与脚本在本目录维护。

## 融合版增加了什么

主要增加的是衔接和推导，而不是把来源标题换一遍：分支如何把值交给块参数；数据流如何逐轮到达结论；类型转换为何还需 Value 重映射；bufferization 为何因旧值读取而复制；矩阵乘怎样从一个元素推出映射、归约、分块与 lane；结构体怎样通过属性和物化回到旧后端。

第 25、26 章采用单个项目主来源，但明确对应前面已经学习的机制，给出 blocked 布局正反公式、阶段覆盖和三级索引推导。未将源书 13 章或 IREE 长章压缩后冒称逐段完整收录；想研究全部历史优化清单仍可沿来源链接深入。

本轮在既有 27 章内继续展开两本长篇资料的机制：合法化驱动与类型边界、结构化融合和整数约束、Vector 拆维、GPU 参数契约、Triton 布局与生命周期、IREE 配置接口与分布。具体回读章节和补写位置见 [深化记录](review/DEPTH-REVIEW.md)。这扩大了正文解释的深度，没有将来源覆盖声明改成逐段全量收录。

## 代码与归属

正文的源码摘录、译编说明沿用来源给出的性质并在必要处标明。完整示例的执行证据与源码片段的静态解释分别记录。Toy/LLVM 来源代码的许可见 [LLVM 许可证](../toy/LICENSE-LLVM.txt)；本融合教程不是 LLVM 官方文档。对其余源书 Markdown，保留来源归属，不新增覆盖原资料的许可证声明。
