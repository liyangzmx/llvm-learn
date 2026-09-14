# 第 1–8 章本轮深化记录

保持六部分、27章及文件名/顺序，仅修改第1–8章内部正文并新增本记录。主要工作是按来源补此前缺少的机制台阶，未复制PDF、guide、official或另起章节。没有声称逐段覆盖三本书；以下记录的是本轮实际采用的具体主题。

## 逐章新增与来源

| 章 | 新增的具体台阶 | 来源具体小节 | 检查 |
|---|---|---|---|
| 1 | 多层表示中哪些证明事实会保留/隐含；三次阶段交接；根据失败所属边界定位 | insider 第1章 §1.2、§1.3；Toy00 §1、§3、§8 | 人工核对语义/实现决定及工具阶段；没有新增可执行代码 |
| 2 | Region 内部 Value→yield→外层操作结果；合法外层捕获与函数隔离；Graph/SSACFG区别 | insider 第2章 §2.1.2；Toy02 §9、§11.2；insider 第4章 §4.3.2 RegionKindInterface | 新增 MLIR 块3解析成功；把外层使用改成 inside 的负例按预期退出1 |
| 3 | IntegerAttr 自身类型与唯一化键；命名属性/字典/TypedAttrInterface；Dense splat与元素数；properties克隆风险 | insider 第3章 §3.2.1–3.2.3；Toy02 §9.2、§10.1 | 属性键与6元素手算；没有新增独立可执行代码 |
| 4 | OperationState/build/create/包装器四步；固定本体与变长分配；dyn_cast与clone区别；同一mul两个use | insider 第3章 §3.3.2；Toy02 §5.1、§5.4、§11、§14.2 | 按已校订原文核对对象/所有权关系；机制伪代码不冒充源码编译 |
| 5 | Concept/Model派发；接口实例携带Operation；声明/默认/固定方法体；外部模型登记与fallback | insider 第4章 §4.3.2（2–4）；Toy04 §4.1、§7 | 逐项核对原文模型职责；不声称外部模型工程已构建 |
| 6 | 全局Pass名字注册与Context方言注册区别；直接工厂不需名字注册；依赖方言准备；嵌套路径；统计/计时归属 | insider 第5章 §5.1.2–5.1.7；mlir-compiler 第2章 §2.3.3 | 现有pass输入配错误顶层锚点，退出1并给出锚点不匹配诊断 |
| 7 | Pass范围与Pattern根；转置分配到逐元素add的等价推导与代价分离；共享使用代价；递归声明与终止证明 | insider 第6章 §6.1.1、§6.2.1；Toy03 §6–8、§10 | 6个元素算术一致性检查；假想规则明确未实现/注册/执行 |
| 8 | 不同shape两次调用各自映射；调度/接口/未推进三类缺口；类型细化后使用者约束 | Toy04 §2、§8–10、§14；insider 第4章 §4.3、第5章 §5.1 | 新增末尾Toy块经toyc-ch4 -opt成功：3×2与1×4均出现、call/无秩消失；未做本轮JIT |

## 原有验证块保护

本轮开始将第1–8章的全部 fenced blocks 保存为快照。写入后逐章比较：原有全部块内容未变、顺序未变，且是当前块列表的有序前缀。不是只保护 MLIR，C++、TableGen、shell、Mermaid 原块也一并保持。

新增完整 MLIR 只有第2章末尾的 `region_result`（MLIR 块序号3）；新增完整 Toy 输入在第8章所有已有块之后。第6章新增 shell 为明确预期失败的锚点实验。其他新增代码块是机制或数学关系的 text 伪代码，不作为独立编译项目。

| 章 | 原fenced块数 | 现fenced块数 | 原块原样保留 | 本轮净增字符 |
|---|---:|---:|---|---:|
| 01-roadmap.md | 6 | 6 | 是 | 1297 |
| 02-ir-model.md | 5 | 7 | 是 | 2082 |
| 03-types-attributes.md | 8 | 9 | 是 | 2120 |
| 04-dialect-ods.md | 22 | 24 | 是 | 2149 |
| 05-interfaces.md | 8 | 9 | 是 | 2199 |
| 06-pass-analysis.md | 6 | 8 | 是 | 2058 |
| 07-rewrite.md | 16 | 17 | 是 | 1998 |
| 08-shapes-inlining.md | 15 | 17 | 是 | 2131 |

## 本轮实际运行

临时输入从正文提取至 `/tmp/foundations-depth-check`。该目录不是教材长期依赖，复验可根据正文创建输入。工具使用 `/opt/llvm-project/build/bin` 的现有 LLVM18 构建，没有重新编译 LLVM。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/foundations-depth-check/region-result.mlir
```

退出码：`0`。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/foundations-depth-check/region-escape.mlir
```

退出码：`1`。

诊断首行：`/tmp/foundations-depth-check/region-escape.mlir:10:25: error: use of undeclared SSA value name`。该失败符合正文负例预期。

```bash
/opt/llvm-project/build/bin/mlir-opt /tmp/foundations-depth-check/pass.mlir '-pass-pipeline=func.func(canonicalize)'
```

退出码：`1`。

诊断首行：`/tmp/foundations-depth-check/pass.mlir:1:1: error: can't run 'func.func' pass manager on 'builtin.module' op`。该失败符合正文负例预期。

```bash
/opt/llvm-project/build/bin/toyc-ch4 /tmp/foundations-depth-check/two-shapes.toy -emit=mlir -opt
```

退出码：`0`。

断言：同时存在 `tensor<3x2xf64>`、`tensor<1x4xf64>`，不存在 `toy.generic_call`、`tensor<*xf64>`，全部通过。

另以Python逐元素检查第7章 transpose(add) 两种表达式在2×3的6个元素上相同；这是手算辅助，不代表已实现并测试假想rewrite规则。

## 静态检查与边界

- 第1–8章全部相对文件链接目标存在；原有代码块前缀检查通过。
- 本轮新增图使用 Mermaid flowchart，待主任务统一渲染。
- source取材和内部机制按指定Markdown的LLVM18校订说明；未声称C++片段独立编译。
- 新的shape实验验证IR结构；预测打印数值与实际运行结果明确分开，本轮未执行该新增Toy程序的JIT。
- 没有修改 README、其他章节或来源；没有执行 Git 暂存、提交或推送。
