# 第 16–22 章编写与验证记录

本轮只新增七章正文及本记录、检查脚本和验证 JSON，未修改三份来源。以 LLVM 18.1.8 为编译检查基准。全文约 4.36 万字符，按主题融合与补充推导；这不是逐段复制来源所有内容的转写版。

## 实际读取与覆盖

| 融合章 | 实际采用的主来源 | 融合后的推导与边界 |
|---|---|---|
| 16 Linalg | insider 第 9 章 9.1；mlir-compiler 第 5 章 5.1；Toy 第 5 章第 9/14 节 | 2×3×4 乘加、索引映射、归约、destination、转置/广播/滑窗及 tensor/memref；不把 Toy `*` 当 matmul |
| 17 Affine | insider 第 9 章 9.2、第 14 章 14.5 和第 15 章 15.1；mlir-compiler 第 5 章 5.1/5.3 | 三角域枚举、约束系数矩阵、固定除数和整数投影、同址/顺序条件、越界分析模型边界 |
| 18 tiling/fusion | mlir-compiler 第 5 章 5.3.1/5.3.2；insider 第 14 章 14.5 与第 9 章相关结构化优化 | 分块一一映射、尾块、依赖反转反例、工作集、生产切片、8/14/9 次生产成本、依赖图与共享读融合 |
| 19 Vector | insider 第 9 章 9.3；mlir-compiler 第 4 章 4.3.3/4.3.4 | permutation_map 方向、六元素转置、广播、padding、contract、LLVM 聚合/平铺、CPU/GPU 表示边界 |
| 20 Transform | insider 第 12 章；Toy 第 3 章第 6–8 节；insider 第 9 章 | 实际 Transform 分块与 subview stride、句柄消费和失败不回滚、PDL/PDLL/interp、IRDL 共享约束与加载限制 |
| 21 GPU | insider 第 11 章 11.2.3–11.2.5；mlir-compiler 第 4 章 4.1 | 10 元素覆盖、outlining 参数捕获、2×3×4 设备内核、同步/存储与异步边界、host/device 分支 |
| 22 NVGPU/NVVM | mlir-compiler 第 4 章 4.3/4.4；insider 第 11 章 11.2.5/11.2.6 与第 9 章 | 完整矩阵→线程片段、valueMapping、ldmatrix 位宽、实际 lane 输出公式与覆盖证明、B 分片索引、memref 指针与寄存器打包 |

未进入 pdf、guide、official、OCR 等目录；没有新增外部网页材料。GPU 的硬件细节限制于解释上述 MLIR 转换所需，未扩展成 CUDA 或 PTX 全书。Triton/IREE 留给后续项目章节。

## 可重跑检查

```sh
python3 mlir/fusion/review/validate-structured.py \
  --mlir-opt /opt/llvm-project/build/bin/mlir-opt \
  --output-dir /tmp/fusion-structured-final
```

脚本从正文提取完整 `mlir` 代码块，逐章以 MLIR 围栏独立计数；默认跳过标为语义片段、没有外围函数的代码。输出目录保存逐例输入、Pass 输出及 report.json，不把中间文件写进正文目录。

最终执行结果：**25 项 MLIR 解析/转换检查、9 组转换输出特征、8 项数学断言通过**。逐命令、输入块序号和输出文件记录在 [structured-validation.json](structured-validation.json)。脚本为 [validate-structured.py](validate-structured.py)。

| 章节 | 完整 MLIR 围栏序号（从 1 开始） | 实際检查 |
|---|---|---|
| 16 | 1、3、4 | 全部 parse/verify；第 1 块分别 linalg→affine、linalg→scf |
| 17 | 2 | parse/verify |
| 18 | 1 | parse/verify |
| 19 | 1、3、4 | parse/verify |
| 20 | 1、2、3 | 全部 parse/verify；第 1 块执行 transform-interpreter；第 2 块 PDL→pdl_interp |
| 21 | 1、2 | 全部 parse/verify；第 1 块 gpu-kernel-outlining；第 2 块 GPU→NVVM |
| 22 | 1、2、3 | 全部 parse/verify；第 1 块 Vector→NVGPU；第 2、3 块 NVGPU→NVVM |

除返回码外，检查了真实输出中 Affine/SCF 的访存与循环、Transform subview 的行步幅 4、PDL interpreter IR、kernel outlining 结构、NVVM 线程查询、整数 MMA 片段形状、ldmatrix 四 i32 聚合与 bitcast、f16 MMA 的解包/重组。

数学断言包括乘加 23、三角域 9 点、尾块商余数、分块改变依赖先后、融合 14/9 次计算、32 lane 对 C 的 128 点一一覆盖、B 的 256 点一一覆盖。第 22 章 lane 公式由本次本地转换输出得到，不仅按元素总量猜测。

自查发现外层 Affine IV 裸写循环下界会落入 symbol 形式；已改为显式维度映射，并同步修正第 17 章讲解。Transform tile 语法也按本地解析器调整为 `%m[1, 2, 0]`。七章所有相对来源文件链接检查存在；Mermaid 渲染与全书导航交父任务统一检查。

## 明确未验证的部分

- 没有执行 GPU 内核、测量性能或验证 CUDA 运行时环境。workgroup fixture 不包含实际协作加载、启动或对齐证明，正文已说明。
- 单独 NVGPU→NVVM 仍可保留 `builtin.unrealized_conversion_cast`，不是最终可翻译的纯 LLVM 模块。
- 单独 Vector→GPU 暂留无用原 transfer/contract，后续仍需清理；不能以旧操作出现简单判错，也不能报告全部 Vector 消失。
- PDL 定义进行了解析和 interpreter lowering，没有应用到真实 `fusion_demo.identity` 业务方言；其恒等语义是示例前提。
- IRDL 仅解析定义，未在本轮动态注册并执行复数计算。
- 第 18 章是手写分块后 IR 的完整验证，没有把它再喂给 tiling Pass 冒充一次分块实验；Pass 内部机制依据来源，收益没有实测。
- 数学例子的精确等式不替代特定浮点重结合、TF32 或整数饱和语义检查。正文分别说明。

## 交叉审读修订

- 第 16 章区分已接收外部 B 的 MemRef 转置写入与 Tensor 结果延后物化；前者具有可观察副作用，不能无条件消除。补充 A/B 无破坏性重叠前提。
- 第 21 章限定二维内核 `blockDim.z = gridDim.z = 1`，仅允许在 x/y 扩大网格后依靠现有判断屏蔽越界线程；补充 C 与 A/W 无破坏性重叠前提。
- 第 22 章在整数 fixture 附近明确 signed i8→i32、累加不溢出的语义前提，并用 INT_MAX 加 32 对照普通回绕 -2147483617 和本地 satfinite 饱和 2147483647。操作/实现核对由交叉审读提供，本次修订为语义说明，未改 MLIR 代码块。
