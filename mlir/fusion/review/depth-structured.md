# 第 16–22 章内部深化记录

保持现有分部、章节、文件名与导航；新增细节均放在各章“来源与衔接”之前。新增约 23,320 字符，没有以新增全书章节替代展开。与 `/tmp/fusion-depth-before` 逐章对比，原有 MLIR 围栏内容及相对顺序全部保持，新增完整输入后置。上一轮 MemRef 可观察写入、GPU 维度/别名条件与 satfinite 反例保留。

## 逐章实际补入

| 章 | 本轮回读的主要正文 | 新增章节内分节 | 补齐的推导 |
|---|---|---|---|
| 16 | insider 第 9 章 9.1.4 基础融合与激进融合、9.1.2 库调用/循环出口 | 16.8–16.9 | 完整 Tensor transpose→scale 输入；先求消费者→生产者坐标映射 `I∘O⁻¹∘U`，再构造 region SSA 对应表；本地融合输出为单 generic。解释归约映射不可简单求逆、共享 uses 需保留；将 map/range/DPS 信息连接到结构化接口和库调用出口。 |
| 17 | insider 第 15 章 15.1.1–15.1.2 等式/不等式消元；第 14 章 14.5 的生产切片；第 9 章 9.2 lowering | 17.9–17.11 | 源/目标分立变量、五行约束表、跨循环的完整调度；投影得到生产切片；上下界配对消元与整数失败反例；完整 quotient/remainder 输入和实际 lower-affine 对负数的比较、调整、除余计算。 |
| 18 | mlir-compiler 第 5 章 5.3.1 getMemoryFootprintBytes/MemRefRegion，5.3.2 fusion；insider 第 14 章切片合并 | 18.10–18.12 | 完整生产消费输入，分别观察 fusion 后仍保留临时内存与 affine-scalrep 后 SSA 转发；工作集与动态访存次数分开；分析深度、投影、非精确包围盒；融合状态表与缩小缓冲区的坐标平移。 |
| 19 | insider 第 9 章 9.3.4 模式、transfer lowering、contract 分解；mlir-compiler 第 4 章 transfer 映射 | 19.10–19.13 | 完整“先连续读取再 transpose”输入；动态尾行二维 transfer→SCF，说明零维向量容器、vector.type_cast 视图和条件分支；3 次 outerproduct 手算，并区分拆维、展开、边界消除。 |
| 20 | insider 第 12 章 12.1.4–12.1.7 关键操作/接口/扩展，12.3 IRDL 绑定约束 | 20.10–20.12 | 两函数实际 Transform 输入；descriptor→模式集→执行的状态表，CSE 无额外变化的正确归因；apply/state/results、句柄类型、副作用和注册四边界；共享 complex 约束的逐输入绑定失败路径。 |
| 21 | insider 第 11 章 GPU 执行/存储及 NVVM 异步机制；mlir-compiler 第 4 章设备 lowering 与 host/device 边界 | 21.9–21.12 | 完整 grid-stride 内核和 19 点唯一覆盖；明确 y/z=1、索引/别名条件；共享 tile 的生产完成与消费结束两种依赖；双缓冲 slot 与生命周期分开；描述符与宿主设备参数布局。 |
| 22 | mlir-compiler 第 4 章 4.4.2 结果重组、builder 与翻译接口；4.3 片段与旧操作；insider 第 11 章 NVVM 定位 | 22.11–22.15 | 四组 lane 提供的 8×16 i8 地址范围与对齐手算；四轮 extract/bitcast/insert 的完整状态；原 fixture 补全函数转换并真实输出 LLVM IR intrinsic；op builder 与 LLVM translation builder 分层；追加 canonicalize 后检查旧向量计算消失。 |

这轮仍没有逐段覆盖原书所有高级内容，例如完整整数规划求解器、全部 Vector 模式和所有 GPU 指令族；新增集中在当前主线原先从概念跳到结论的步骤。没有进入 PDF、guide、official、OCR，没有修改来源材料。

## 验证与复现

更新本分工已有的 [validate-structured.py](validate-structured.py)，增加新输入的实际转换与输出断言，保留既有检查。没有修改其他分工的脚本或原验证 JSON。复验命令：

```sh
python3 mlir/fusion/review/validate-structured.py \
  --mlir-opt /opt/llvm-project/build/bin/mlir-opt \
  --mlir-translate /opt/llvm-project/build/bin/mlir-translate \
  --output-dir /tmp/fusion-depth-structured/final
```

最终结果：**42 项 MLIR 解析/Pass 检查、19 组转换输出特征、14 项数学断言全部通过；另有 1 项 LLVM IR 翻译与 intrinsic 名称检查通过。** 输入、输出和逐命令记录位于指定输出目录 report.json，可按上面脚本重新生成。

新增完整 MLIR 围栏序号按每章 `mlir` 围栏独立编号：

| 章 | 新完整围栏 | 执行范围 |
|---|---|---|
| 16 | 5 | parse/verify；linalg-fuse-elementwise-ops；检查单 generic 和交换 map |
| 17 | 3 | parse/verify；lower-affine；检查 divsi/remsi/select |
| 18 | 2 | parse/verify；分别 fusion 与 fusion+scalrep；检查一层循环及后一输出无 alloc |
| 19 | 5、6 | 两者 parse/verify；第 6 块分别 transfer→SCF 与 full-unroll，检查临时类型与条件访存 |
| 20 | 4 | parse/verify；transform-interpreter；检查两个函数均无 addi |
| 21 | 3 | parse/verify；gpu.module 内 GPU→NVVM；检查 grid dimension intrinsic |
| 22 | 无新增 MLIR 输入 | 在既有第 1 块上执行 Vector→NVGPU+canonicalize；既有第 2 块补 NVGPU→NVVM、func→LLVM、cast reconcile，再 mlir-translate |

新增数学断言检查了跨循环访问解集、生产切片、滑窗工作集、grid-stride 计数与唯一覆盖、lane 行地址对齐。之前矩阵乘、分块反例、C/B 片段覆盖等断言继续运行。

## 验证限度

GPU 内核和 ldmatrix 函数仍没有在 GPU 上执行，没有 Cubin 生成、硬件同步/布局执行验证或性能测量。LLVM IR 翻译只证明这个 fixture 的表示链能够闭合，正文就地说明它不是可直接启动的完整 kernel。

Transform 自定义扩展接口使用伪代码，未声称编译生成了自定义 C++ 扩展；IRDL 新增的是绑定推导，仍未动态注册业务方言。数学示例不替代浮点重结合或整数饱和的语义条件。

本轮新增 2 个 Mermaid 图，保留简单标签和 flowchart；实际 Mermaid 渲染及全书链接/导航由主任务统一验证。
