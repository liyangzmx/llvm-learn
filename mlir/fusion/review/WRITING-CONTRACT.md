# 融合版编写约定

面向初学者，以 MLIR 为中心。主要来源仅为 `mlir/insider-compiler` 顶层章节 Markdown、`mlir/mlir-compiler` 顶层章节 Markdown、`mlir/toy/aiversion` 章节 Markdown；不把 guide、notes、official、pdf、OCR 当作正文来源。正文明确链接且确需核对的源码可以检查。

每章独立成文，按问题、前置知识、具体例子、逐步推导、机制、边界、带解析练习组织，不强制机械重复标题。不能以概要或链接替代解释。融合至少两份资料的互补内容；专门主题允许一份主来源，但说明与主线的联系。章节末列实际采用的来源章节和所补衔接。

公共贯穿例：二维张量 `A` 形状 2×3，转置 `B` 为 3×2；矩阵乘 `A[2×3] * W[3×4]` 产生 `C[2×4]`。明确 Toy 的 `*` 是逐元素乘法，矩阵乘是进入 Linalg 后的另一个工作负载，不能混淆。张量 SSA 值不可变；memref 引用的存储可变。转换合法性、语义正确性和性能收益分别论证。

主基准 LLVM 18.1.8，提交 3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff。Triton/IREE 历史项目单独声明版本与未运行边界。代码区分完整实验输入、源码摘录、示意；没有执行不可说实测。图优先 Mermaid，使用简单 flowchart/sequenceDiagram，标签加引号。正文相对链接必须从当前文件正确解析。不要使用绝对本机路径作为章节间链接。

章节全局连续编号：

1. part1-foundations/01-roadmap.md：为何多层 IR 与实验准备
2. part1-foundations/02-ir-model.md：Operation、SSA、Block、Region
3. part1-foundations/03-types-attributes.md：类型、属性、Context 与存储
4. part1-foundations/04-dialect-ods.md：方言、ODS、验证与生成首份 IR
5. part1-foundations/05-interfaces.md：约束、Trait、Interface
6. part2-transformations/06-pass-analysis.md：Pass、嵌套、分析与工具入口
7. part2-transformations/07-rewrite.md：匹配重写、fold、DRR 与终止
8. part2-transformations/08-shapes-inlining.md：内联与形状推导
9. part2-transformations/09-generic-optimizations.md：通用优化与数据流
10. part3-lowering/10-conversion.md：合法化、驱动器、模式选择
11. part3-lowering/11-type-conversion.md：类型转换、重映射与 materialization
12. part3-lowering/12-toy-to-affine.md：Toy 到循环与混合方言
13. part3-lowering/13-bufferization.md：Tensor 到 MemRef 的别名与所有权
14. part3-lowering/14-control-memory.md：SCF、CF、MemRef 与描述符
15. part3-lowering/15-llvm-jit.md：LLVM 方言、翻译、ABI 与 JIT
16. part4-structured/16-linalg.md：结构化计算与索引映射
17. part4-structured/17-affine.md：Affine 与整数约束
18. part4-structured/18-tiling-fusion.md：分块、依赖与融合
19. part4-structured/19-vector.md：Vector 与访存映射
20. part4-structured/20-transform.md：Transform、PDL、IRDL
21. part5-targets/21-gpu.md：GPU 映射与设备模块
22. part5-targets/22-nvgpu-nvvm.md：Vector、NVGPU、NVVM
23. part5-targets/23-tosa-shape-sparse.md：模型接入、Shape 与专门方言
24. part6-projects/24-custom-types.md：Toy 结构类型的完整接入
25. part6-projects/25-triton.md：Triton 的 MLIR 设计
26. part6-projects/26-iree.md：IREE 的 MLIR 编译流水线
27. part6-projects/27-end-to-end.md：端到端实验与诊断

各章应有足够完整的 IR 演化、关键算法手算和错误反例；不以字数代替质量，也不能把大章压成几页术语表。工作记录放 review，正文不写 agent 工作过程。不修改源资料，不提交或推送。

## 本轮深化：用户确认保留章节结构

现有六部分、27章及文件名保持。不要另拆章节，不靠追加来源链接替代说明。在每章内部结合来源补遗漏：新概念先解释它解决的问题；每次只增加一个难点；完整展示输入、推导、IR/算法状态的变化和结果。保持原有已验证代码块及其顺序，新增示例插在现有完整块之后，避免破坏按块编号复验脚本。保留已审读修正的语义边界；主任务统一检查报告。每章末的来源说明之前可加入更细的分节，不在导航之后追加正文。不得冒称逐段完整覆盖原书。
