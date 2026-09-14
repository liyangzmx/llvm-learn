# 第 9–15 章编写与验证记录

验证日期：2026-09-14。工具：`/opt/llvm-project/build/bin/mlir-opt`、`mlir-translate`、`toyc-ch6`；版本输出为 LLVM 18.1.8，DEBUG build with assertions。只新增本组七章和本记录，没有修改来源，没有提交。

## 来源范围与章节覆盖

| 章 | 主要结合的正文 | 补入的推导 |
| --- | --- | --- |
| 9 | insider 第 7 章，Toy 第 3–4 章，mlir-compiler 第 2 章 | CSE/LICM 安全条件，SCCP 的可执行边与常量状态逐轮推导，mem2reg/SROA 数据流 |
| 10 | mlir-compiler 第 3 章，insider 第 6 章，Toy 第 5 章 | 三种转换判定、两步合法化失败、合法化深度/benefit 手算、容器边界 |
| 11 | mlir-compiler 第 3 章，insider 第 6 章，Toy 第 5–6 章 | Type/Value 区分、双消费者映射、回调顺序、物化方向、签名展开 |
| 12 | Toy 第 5 章，insider 第 9 章，mlir-compiler 第 3 章 | 六元素非方阵转置、循环辅助函数责任、访问次数、缺失 reshape 反例 |
| 13 | insider 第 9 章，Toy 第 5 章，mlir-compiler 第 3 章 | 旧 tensor 读取冲突时间表、DPS 候选、One-Shot 接口、动态所有权 |
| 14 | insider 第 10–11 章，Toy 第 6 章 | SCF/CF 累加器双表示、零次迭代、描述符寻址与 subview 数值演算 |
| 15 | Toy 第 6 章，mlir-compiler 第 2 章，insider 第 5/11 章 | Print/ABI/翻译/JIT 闭环、四阶段与两次 JIT、分层诊断 |

实际读取来源顶层 Markdown 对应段落；没有读取 PDF、guide、official、OCR。完整目录扫描之外，正文按本组机制选择，不声称逐字覆盖各本相关大章。

## 完整 MLIR 输入定位

围栏序号按当前文件中所有 fenced code blocks（不限语言）从 1 开始计数。每份用 `mlir-opt 输入文件` 解析并执行 verifier，退出码全部为 0。片段和伪 IR 没有冒充完整实验。

| 章节文件 | 围栏序号 | 用途 |
| --- | --- | --- |
| [09-generic-optimizations.md](../part2-transformations/09-generic-optimizations.md) | 1 | 解析／静态验证通过 |
| [09-generic-optimizations.md](../part2-transformations/09-generic-optimizations.md) | 6 | 解析／静态验证通过 |
| [12-toy-to-affine.md](../part3-lowering/12-toy-to-affine.md) | 4 | 解析／静态验证通过 |
| [13-bufferization.md](../part3-lowering/13-bufferization.md) | 4 | 解析／静态验证通过 |
| [14-control-memory.md](../part3-lowering/14-control-memory.md) | 1 | 解析／静态验证通过 |
| [14-control-memory.md](../part3-lowering/14-control-memory.md) | 2 | 解析／静态验证通过 |
| [14-control-memory.md](../part3-lowering/14-control-memory.md) | 8 | 解析／静态验证通过 |
| [15-llvm-jit.md](../part3-lowering/15-llvm-jit.md) | 1 | 解析／静态验证通过 |

## 实际运行的转换与负例

临时输入由上述章节完整围栏直接提取到 `/tmp/fusion-lowering-check/`。以下文件名的 `blockN` 对应上表序号；临时目录不是教材阅读依赖，可以按上表重新保存输入。

| 检查 | 命令（工具目录省略） | 结果 |
| --- | --- | --- |
| version | `mlir-opt --version` | 18.1.8，DEBUG/assertions |
| cse | `mlir-opt 09-generic-optimizations-block1.mlir --cse` | 两个 arith.addi 合并为一个 |
| sccp | `mlir-opt 09-generic-optimizations-block6.mlir --sccp` | 产生 constant 8，控制流仍保留 |
| sccp-clean | `mlir-opt 09-generic-optimizations-block6.mlir --sccp --canonicalize` | 返回常量 8，cf 操作清除 |
| affine | `mlir-opt 12-toy-to-affine-block4.mlir --lower-affine` | affine 操作消失，保留 memref.load 与循环 |
| bufferize | `mlir-opt 13-bufferization-block4.mlir --one-shot-bufferize=bufferize-function-boundaries` | tensor 消失；alloc/copy、分别读取原参数和新 buffer |
| scf | `mlir-opt 14-control-memory-block1.mlir --convert-scf-to-cf` | scf 消失，产生 cf.cond_br 与回边参数 |
| translate | `mlir-translate 15-llvm-jit-block1.mlir --mlir-to-llvmir` | 产生 define i32 @add_one |
| toy-mlir | `toyc-ch6 transpose.toy -emit=mlir` | 退出 0，IR 在 stderr |
| toy-mlir-affine | `toyc-ch6 transpose.toy -emit=mlir-affine` | 退出 0，IR 在 stderr |
| toy-mlir-llvm | `toyc-ch6 transpose.toy -emit=mlir-llvm` | 退出 0，IR 在 stderr |
| toy-llvm | `toyc-ch6 transpose.toy -emit=llvm` | 退出 0，LLVM IR 在 stderr |
| jit | `toyc-ch6 transpose.toy -emit=jit` | 退出 0，stdout 六个数及三行格式正确 |
| jit-opt | `toyc-ch6 transpose.toy -emit=jit -opt` | 退出 0，stdout 与未优化一致 |
| reshape-negative | `toyc-ch6 05-live-reshape.toy -emit=mlir-affine` | 预期失败，退出 4，toy.reshape 无法合法化 |
| backedge-negative | `mlir-opt bad-backedge.mlir` | 预期失败，退出 1，回边参数数量错误 |

JIT 完整数值输出（每个元素后有空格）：

```text
1.000000 4.000000 
2.000000 5.000000 
3.000000 6.000000 
```

缓冲化结构的关键观察：输入类型变为 `memref<3xi32, strided<[?], offset: ?>>`；新建 `memref<3xi32>` 后执行 copy，向新 buffer 的下标 1 写 9，旧值读取仍指向原参数。没有因为新旧 Type 相同就合并具体存储。

负例诊断关键文本：

```text
failed to legalize operation 'toy.reshape' that was explicitly marked illegal
branch has 1 operands for successor #0, but target block has 2
```

## 交叉审读后修正

- 第 15 章追加四次阶段复验，确认单次常量转置在 Toy／Affine 停止点未折叠；移除了上游常量转置 fold 的错误归因。
- 第 11 章对照 LLVM 18.1.8 `mlir/lib/Transforms/Utils/DialectConversion.cpp` 的 `legalizeChangedResultType`（约 2850–2890 行）和 `legalizeUnresolvedMaterialization`（约 2740–2770 行），区分普通 pattern 新建操作的递归合法化与收尾物化回调：后者获得 Value 后记录映射或替换占位，没有再次调用完整 OperationLegalizer。修正了“物化结果无合法化路径导致当前转换失败”的过强说法；明确回调失败与后续 verifier／translation 暴露遗留表示的区别。此项为源码核对，没有新增自定义物化运行测试。

## 验证边界

- 8 份完整 MLIR 输入完成解析与 verifier；另执行 16 项版本、转换、Toy 阶段、JIT 和负例检查，预期全部满足。
- C++ 摘编、虚构方言 A/B/D 和 pair 签名为教学示意，没有独立编译。
- SCF/CF 累加器、subview 地址和独立 Affine 转置完成静态检查／手算，未单独构建数组调用运行时。
- One-Shot 完成转换结构检查；没有执行其数值调用或 ownership-based deallocation pipeline。
- Toy JIT 在本机现有构建实际执行，覆盖章节中的常量非方阵转置。追加复验 `toyc-ch6 transpose.toy -emit=mlir` 与 `-emit=mlir-affine`，分别在开启／关闭 `-opt` 时执行，四次均退出 0：前者均保留 1 个 `toy.transpose`，后者均保留 2 个 `affine.for`。本例未在 Toy 上游执行常量转置 fold；后续 LLVM 优化需要按停止点另行观察。
- 没有运行 GPU、IREE、Triton，也没有量化性能收益。全书 Mermaid 渲染、链接与其他章节整体验证由统一检查记录汇总。
