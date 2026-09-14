# 第 1–8 章编写与验证记录

范围：只新增第 1–8 章正文与本记录，未修改三份来源、未提交 Git。逐章按结构和实现内容融合，保留必要的原教材代码摘录与详细说明，另写过渡、逐元素推导、边界和带解析练习。来源清单编号明确属于来源，不能误认为融合版章节编号。

## 阅读与采用范围

- Toy aiversion：00 的阶段/环境，02 的操作/ODS/MLIRGen/Context，03 的 C++/DRR/共享使用/实验，04 的接口/内联/cast/worklist/实验；按相关完整节读取。
- insider-compiler：第 2 章 §2.1 结构与存储；第 3 章类型定义到存储、properties 与 Context；第 4 章类型约束/生成验证与接口；第 5 章嵌套、调度、分析与插桩；第 6 章 fold 与驱动边界。第 1 章的多层 IR 动机结合父任务已有评估。
- mlir-compiler：第 2 章 §2.3.3 工具主函数/解析/流水线创建；第 3 章 §3.1.2 贪婪与合法化驱动。相关内容写入第 6、7 章，不只列在参考目录。
- 未读取 pdf、guide、official、OCR。保留正文来源已有本地实现链接，但正文不要求通过 official 补全关键解释。

## 正文规模

| 章 | 字符数 | Mermaid 数 |
|---|---:|---:|
| [01-roadmap](../part1-foundations/01-roadmap.md) | 5824 | 1 |
| [02-ir-model](../part1-foundations/02-ir-model.md) | 4310 | 2 |
| [03-types-attributes](../part1-foundations/03-types-attributes.md) | 9376 | 2 |
| [04-dialect-ods](../part1-foundations/04-dialect-ods.md) | 13738 | 1 |
| [05-interfaces](../part1-foundations/05-interfaces.md) | 8735 | 1 |
| [06-pass-analysis](../part2-transformations/06-pass-analysis.md) | 8942 | 2 |
| [07-rewrite](../part2-transformations/07-rewrite.md) | 10956 | 1 |
| [08-shapes-inlining](../part2-transformations/08-shapes-inlining.md) | 13808 | 1 |

## 完整 MLIR 代码块位置

这里的序号只计各章 `mlir` fenced blocks，起始为 1。源摘录 C++/TableGen 是片段，未作为独立工程编译。

| 章节 | MLIR 块序号 | 工具 | 状态 |
|---|---:|---|---|
| 02-ir-model | 1 | mlir-opt | 解析成功；通用打印→重解析成功；改为跨路径直接使用 %a 的负例按预期因不支配失败 |
| 04-dialect-ods | 3 | toyc-ch2 -emit=mlir | 函数片段可作为顶层完整输入，解析成功 |
| 06-pass-analysis | 1 | mlir-opt | 解析成功；canonicalize/cse 后 addi 与无用常量消失 |
| 06-pass-analysis | 2 | mlir-opt --run-reproducer | 完整重放格式成功运行，本身不是失败复现 |
| 07-rewrite | 1 | toyc-ch3 -emit=mlir | 完整函数输入解析成功 |
| 08-shapes-inlining | 1 | toyc-ch4 -emit=mlir -opt | 解析并运行流水线成功 |

其余 MLIR 块是操作片段，不能独立运行。第 4 章两个完整 Toy 输入、第 8 章贯穿 Toy 输入均执行过；第 8 章结果无 generic_call、无无秩张量，具有 3×2 输出。另执行来源 `03-shared-transpose.mlir`：规范化后保留 1 个 transpose、2 个 print，保护共享使用。

## 本次实际命令与结果

测试临时输入从上述正文代码块提取到 `/tmp/fusion-foundations-check`，不改用户输入。以下是实际调用；该临时目录不是教程长期依赖，复验可按正文重新创建。工具基准为本机 `/opt/llvm-project/build/bin`。

1. part1-foundations/02-ir-model.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/fusion-foundations-check/02-ir-model0.mlir
```

2. part2-transformations/06-pass-analysis.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/fusion-foundations-check/06-pass-analysis0.mlir
```

3. part2-transformations/08-shapes-inlining.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch4 /tmp/fusion-foundations-check/08-shapes-inlining0.toy -emit=mlir -opt
```

4. part2-transformations/08-shapes-inlining.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch4 /tmp/fusion-foundations-check/08-shapes-inlining0.mlir -emit=mlir -opt
```

5. part1-foundations/04-dialect-ods.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch2 /tmp/fusion-foundations-check/04-dialect-ods0.toy -emit=mlir
```

6. part1-foundations/04-dialect-ods.md：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch2 /tmp/fusion-foundations-check/04-dialect-ods1.toy -emit=mlir
```

7. canonicalize integer add zero：退出码 `0`。

```bash
mlir-opt /tmp/fusion-foundations-check/06-pass-analysis0.mlir '-pass-pipeline=builtin.module(func.func(canonicalize,cse))'
```

8. generic print choose：退出码 `0`。

```bash
mlir-opt /tmp/fusion-foundations-check/02-ir-model0.mlir -mlir-print-op-generic
```

9. reparse generic choose：退出码 `0`。

```bash
mlir-opt /tmp/fusion-foundations-check/choose-generic.mlir
```

10. reject non-dominating value：退出码 `1`（预期失败：非支配 Value）。

```bash
mlir-opt /tmp/fusion-foundations-check/choose-invalid.mlir
```

11. shared transpose retains inner：退出码 `0`。

```bash
toyc-ch3 mlir/toy/aiversion/examples/03-shared-transpose.mlir -emit=mlir -opt
```

12. shape worklist eliminates unranked call：退出码 `0`。

```bash
toyc-ch4 /tmp/fusion-foundations-check/08-shapes-inlining0.toy -emit=mlir -opt
```

13. 04-dialect-ods.md mlir 3：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch2 /tmp/fusion-foundations-check/04-dialect-ods-mlir-3.mlir -emit=mlir
```

14. 07-rewrite.md mlir 1：退出码 `0`。

```bash
/opt/llvm-project/build/bin/toyc-ch3 /tmp/fusion-foundations-check/07-rewrite-mlir-1.mlir -emit=mlir
```

15. reproducer format executes successfully, not an expected crash：退出码 `0`。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/fusion-foundations-check/reproducer.mlir --run-reproducer
```

## 局限与交接

- 本次执行 15 次工具调用，14 次正常成功、1 次符合预期的非法支配失败。结构断言检查 canonicalize 清除加零、共享 transpose 保留及 shape 结果；未做本章 JIT 数值验证。
- 正文的来源历史验证已改为明确归属原资料，不能误读为本次重新编译所有 C++。新写 C++/TableGen 为机制解释，未创建新方言工程。
- 静态检查：正文相对文件链接全部存在；旧来源章节指代已检查，关键推导不依赖回源补全。Mermaid 已使用 flowchart，尚待父任务统一渲染。
- 主体保留 LLVM 18.1.8 边界；Toy shape pass 只保证教学范围的有秩传播，明确保留 Add/Mul 验证缺口、无效 inferShapes 实现缺口和动态维度限制。
