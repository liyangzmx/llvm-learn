# 第 9–15 章逐章深化记录

日期：2026-09-15。保持六部分、27 章及本组七个文件名；新增正文放在原有例子之后、来源和导航之前。未修改来源、目录、README 或 git；本轮工作记录仅写入本文件。

## 逐章补足的推导

| 章 | 实际对照的来源节 | 原有推导的缺口 | 新增衔接 |
| --- | --- | --- | --- |
| [9](../part2-transformations/09-generic-optimizations.md) | insider 第 7 章 §7.7、§7.11.1–2；Toy 第 3–4 章的事实传播主线 | 只有常量真分支，还不足以理解格的单调更新和回边精度；mem2reg 缺活入位置说明 | §9.8 完整 join 表与边只增不减；§9.9 完整 CF 回边例，0/1 合并为非常量的五步传播；§9.10 先读/先写与活入、IDF、到达定义 |
| [10](../part3-lowering/10-conversion.md) | mlir-compiler 第 3 章 §3.3.3、§3.4；insider 第 6 章转换协议 | 只描述单链合法化，未把入口、收集、模式、收尾连到对象职责；多生成操作易被误作二选一 | §10.9 OperationConverter/Legalizer/Rewriter 调用连接与收尾；§10.10 四模式共同义务、max 深度及实例布局失败；§10.11 日志、前提检查和回滚记录 |
| [11](../part3-lowering/11-type-conversion.md) | mlir-compiler 第 3 章 §3.2.1–2；insider 第 6 章 §6.2；既有源码核对结论 | 回调顺序仍容易被读成普通 pipeline；零结果和缓存失效没有实际动机；签名展开缺跨调用全图 | §11.9 三态、缓存命中/清空、零结果成功；§11.10 三源参数映射为三个不同目标位置并消除标记，逐查四处边界；§11.11 物化仅在活边界需要，保留不会自动再次 OperationLegalizer 的修正 |
| [12](../part3-lowering/12-toy-to-affine.md) | Toy 第 5 章 §2.2、§7、§10–11、§14.1–2；Ch6 已验证单转置行为 | 新手容易把 adaptor 当成已加载的元素，把创建 Value 当成编译器执行数组计算 | §12.11 原 tensor、buffer 与 load 标量三层追踪；§12.12 编译期递归枚举与运行期循环并存；§12.13 初始化/覆盖/释放三义务和动态 shape 扩展次序 |
| [13](../part3-lowering/13-bufferization.md) | insider 第 9 章 §9.4.1–2；Toy 第 5 章存储语义 | “能否原地”缺读写模型的具体拆解、缺同一 use 改顺序的对照；保留列表作用不够清楚 | §13.11 fill/insert/matmul/extract 的读写表及可写性；§13.12 双函数完整对照；§13.13 别名与等价、多来源保守性；§13.14 条件与保留别名如何共同决定释放 |
| [14](../part3-lowering/14-control-memory.md) | insider 第 10 章 §10.2.7、第 11 章 §11.1.1；Toy 第 6 章 §7–8 | 描述符字段已有定义，但缺动态来源、布局间隙及引用与存储内容变化的区分 | §14.10 动态 rows/cols 逐字段构造；§14.11 offset=5、strides=[8,2] 的六位置与嵌套 subview/rank reduction；§14.12 循环携带引用/描述符/内存内容三者分离 |
| [15](../part3-lowering/15-llvm-jit.md) | insider 第 11 章 §11.1.1 函数参数展开；mlir-compiler 第 2 章 §2.4；Toy 第 6 章 §3.2、§7、§9 | 无参数 main 隐藏 MemRef 参数 ABI，容易把数据指针、描述符指针与 packed 协议混用 | §15.10 新增实际转换的九参数内部入口和三参数 C 包装；§15.11 静态布局承诺与实际 GEP；§15.12 C 包装与 JIT packed 层次；§15.13 两类实验的证据边界 |

只使用指定 Markdown 相关正文作为主要来源，未读取 PDF、guide、official 或 OCR。本轮新增 C 包装例是连接来源“参数字段展开”与外部调用的独立编译实验，不声称来源已经逐字提供该代码。

## 已执行检查

工具为 `/opt/llvm-project/build/bin/mlir-opt` 与 `mlir-translate`，沿用 LLVM 18.1.8 现有构建。新例直接从当前章节围栏提取到 `/tmp/fusion-depth-lowering/`，临时文件不是阅读依赖。

| 新例位置 | 围栏序号 | 实际命令（工具路径和临时目录省略） | 结果 |
| --- | --- | --- | --- |
| 第 9 章 §9.9 | 10 | `mlir-opt 09-generic-optimizations-block10.mlir --sccp` | 退出 0；保留比较、回边与 header 参数返回，没有把返回替为常量 2 |
| 第 13 章 §13.12 | 7 | `mlir-opt 13-bufferization-block7.mlir --one-shot-bufferize=bufferize-function-boundaries` | 退出 0；read_then_update 无 alloc/copy；update_then_read 各有一条 alloc/copy，旧值仍从原参数读取 |
| 第 15 章 §15.10 | 10 | `mlir-opt 15-llvm-jit-block10.mlir --finalize-memref-to-llvm --convert-func-to-llvm --reconcile-unrealized-casts` | 退出 0；read_entry 九参数，_mlir_ciface_read_entry 三参数；内部按 i×3+j 寻址 |
| 第 15 章转换产物 | — | `mlir-translate abi-lowering.out --mlir-to-llvmir` | 退出 0；成功生成两个 LLVM 函数，未执行外部 C 调用 |

围栏序号按章节全部代码围栏从 1 开始计数。原有 8 份完整 MLIR 输入和新增 3 份完整输入，共 11 份均重新解析并通过 verifier，退出码全部为 0。

SCCP 回边例运行时应返回 2，但本轮只验证常量分析的输出结构，没有执行其机器代码。One-Shot 双函数例只做转换结构对照，没有执行数值调用。C 包装例只做 lowering 与 LLVM IR 翻译，没有把描述符实际接入外部 C 程序。原有 Toy JIT 证据仍按之前报告的范围解释。

## 原有内容保护

逐章比较 `/tmp/fusion-depth-before/`：原有全部 fenced code blocks 作为当前围栏序列的前缀原样保留，内容与顺序均未变化。原有围栏数依次为 9、6、8、7、6、9、9；新增仅为第 9 章一份 MLIR、第 13 章一份 MLIR、第 15 章一份 MLIR 和一份命令。

保留两处关键审读修正：Ch6 单次常量转置没有上游 fold，Toy/Affine 停止点分别保留一个转置／两层循环；LLVM 18 收尾物化回调不会把所建桥接自动重新交给完整 OperationLegalizer。

增加的是状态演化、实现对象职责、内存行为和调用契约，不声称已经逐段完整覆盖来源大章。全书链接、Mermaid 及总验证报告由主任务统一更新。
