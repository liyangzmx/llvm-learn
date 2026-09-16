# 融合教程验证记录

本记录只说明实际检查过的内容。解析、结构变化、数值结果和项目源码分析分别列出，不把一种证据替代另一种。工具基准为本地 LLVM 18.1.8，提交 `3b5b5c1ec4a3095ab096dd780e84d7ab81f3d7ff`。

## 检查结果

| 范围 | 本次结果 | 证据 |
|---|---|---|
| 27 章、导航、围栏、本地链接、脚注、来源哈希 | 通过；具体数量见报告 | [结构报告](structure.json) |
| 全部 Mermaid | 46 个全部解析并渲染 SVG，Mermaid 11.12.2；另抽看总路线、Transform、Triton 等图 | [渲染报告](mermaid.json) |
| 综合实验 | 21 项全部符合预期，包括负例 | [逐命令结果](runtime.json)、[运行脚本](../tools/run_examples.py) |
| 第 1～8 章专项 | 15 次工具调用，14 次正常成功，1 次非支配 Value 负例正确拒绝 | [基础章节记录](agent-foundations.md) |
| 第 9～15 章专项 | 8 份完整 MLIR 与 16 项变换/JIT/负例检查通过，另复核单转置的四种输出 | [lowering 记录](agent-lowering.md) |
| 第 16～22 章专项 | 42 项 MLIR、19 组输出特征、14 项数学检查及一次 LLVM IR 翻译通过；主任务复跑通过 | [结构化深化记录](depth-structured.md)、[结果](structured-validation.json)、[脚本](validate-structured.py) |
| 第 23～26 章推导 | 284 项有限实例检查通过，含 256 个 blocked 元素映射 | [算例报告](derivations.json)、[检查脚本](../tools/check_derivations.py) |

上述各组有重叠，不能相加当作互不重复的测试案例数。数量衡量检查范围，不代表已对整个框架给出正确性证明。

## 本轮章内深化

六部分、27 章保持不变。新增推导、逐章回读与交叉审读见 [深化记录](DEPTH-REVIEW.md)；原代码围栏保留检查、新增嵌套结构体 JIT 与广播等算例共 365 项通过，详见 [深化结果](depth-validation.json)。基础和 lowering 的新增检查分别记录在 [基础深化](depth-foundations.md)、[降低深化](depth-lowering.md)。

## 可观察的运行证据

- [Toy 转置与双转置 JIT](evidence/toy-jit.stdout)：先输出 3×2 转置，再输出原 2×3 矩阵。
- [结构体 JIT](evidence/struct-jit.stdout)：结果三行 `1 16`、`4 25`、`9 36`。
- [不对称结构体字段 JIT](evidence/struct-fields-jit.stdout)：分别打印两个不同字段，再计算乘积，避免对称数据掩盖索引错误。
- [共享转置重写](evidence/shared-rewrite.stderr)：保留一个 transpose 与两个 print。
- [活跃 reshape 失败](evidence/reshape-lowering-rejected.stderr)：前端表达成功但后端缺少对应合法化路径。
- [不相容 K 维失败](evidence/invalid-shape-linalg-rejected.stderr)：本地 TOSA 初次验证接受，转换后的 Linalg verifier 拒绝。
- [TOSA→Linalg](evidence/tosa-to-linalg.stdout)、[缓冲化](evidence/matmul-bufferized.stdout)、[循环](evidence/matmul-loops.stdout)：保留不同表示层的实际快照。

综合脚本还将矩阵乘导出为 LLVM IR 并运行 LLVM verifier，未通过运行时 ABI 调用该矩阵乘做数值验证。Toy 的 JIT 结果属于实际运行；矩阵乘的这条检查属于编译和验证。

## 交叉审读后修正的关键问题

1. 结构体对称字段不能独立证明索引正确，新增不对称数据与独立打印检查。
2. IREE 三级分块补入组内子任务坐标，显式展开工作组、子任务、局部元素和 K tile。
3. 软件流水线的阶段数不能推出缓冲槽数，补充共享槽最后一次读取与复用的前提。
4. MemRef 转置已经具有外部可观察写入，不能按 Tensor 延后物化的逻辑随意删掉；补充别名条件。
5. 二维 GPU 例子明确 grid.z 与 block.z 为 1，避免第三维导致重复写入。
6. 整数矩阵例子明确 signed i8 和无溢出条件，展示普通回绕与 NVVM satfinite 的不同结果；转换通过不证明所有输入等价。
7. Toy 单转置在本地没有上游常量 fold，实际仍保留两层 Affine 循环，删除错误归因。
8. 区分普通 pattern 新建操作的递归合法化与 LLVM 18 收尾 materialization 回调，避免误称物化桥接会自动再次走完整模式合法化。
9. 修复命令中双反斜杠续行，统一章节编号、前后导航与来源指代。

这些修改已落在正文中，读者不需要先看本报告才能得到正确说法。

## 复跑

从仓库根目录：

```sh
python3 mlir/fusion/tools/check_docs.py
python3 mlir/fusion/tools/run_examples.py --output-dir /tmp/fusion-recheck
python3 mlir/fusion/review/validate-structured.py
python3 mlir/fusion/tools/check_derivations.py
python3 mlir/fusion/tools/validate_depth.py
```

Mermaid 渲染脚本使用 Playwright 和本地 ESM 资源，不启动 HTTP 服务、所有浏览器请求由本地文件满足。需要设置 `NODE_PATH`（含 Playwright）、`MERMAID_ASSET_DIR`、`MERMAID_ENTRY` 和可选 `CHROMIUM_PATH` 后执行 `node mlir/fusion/tools/render_mermaid.cjs`。本次使用本机缓存的 Gradio Mermaid 11.12.2 bundle；其他打包形式可能需要调整 API 导出入口。

## 验证边界

C++/TableGen 摘录没有作为新建工程全部独立编译。GPU 只检查可执行的 MLIR 解析与转换，没有设备运行或性能测量。Triton 与 IREE 是固定来源版本的机制分析，没有伪造项目构建或实机结果。数学脚本检查给定有限算例，不能代替任意形状和程序的证明。

三份来源 Markdown 未修改；本目录包含重新组织的正文、新增推导、可复跑示例与独立验证记录。
