# 综合示例

从仓库根目录运行：

```sh
python3 mlir/fusion/tools/run_examples.py \
  --bin-dir /opt/llvm-project/build/bin \
  --output-dir /tmp/mlir-fusion-lab
```

脚本不构建 LLVM，使用已有 LLVM 18.1.8 工具。建议为每次比较指定新的输出目录；命令会在指定目录保存本次同名日志。

| 输入 | 用途 | 预期 |
|---|---|---|
| [transpose.toy](transpose.toy) | 非方阵、调用、双转置、各层 IR/JIT | 转置输出后再打印原矩阵 |
| [struct-transpose.toy](struct-transpose.toy) | 结构类型到原有后端 | 三行 1/16、4/25、9/36 |
| [struct-fields.toy](struct-fields.toy) | 不对称字段，单独检查字段索引 | 先打印两个不同字段，再打印乘积 |
| [03-shared-transpose.mlir](03-shared-transpose.mlir) | 共享 use 的重写 | 优化保留一个转置、两个打印 |
| [05-live-reshape.toy](05-live-reshape.toy) | 后端能力边界 | 前端成功，Affine lowering 预期拒绝 |
| [tosa-matmul.mlir](tosa-matmul.mlir) | TOSA 到结构化计算 | fill 与 batch_matmul |
| [invalid-shape.mlir](invalid-shape.mlir) | 不相容 K 维的验证边界 | LLVM 18 初次接受，Linalg 转换后拒绝 |
| [matmul.mlir](matmul.mlir) | Tensor→MemRef→循环→LLVM | 转换、导出与 LLVM verifier 成功；未运行数值 |

共享转置和活跃 reshape 两个文件来自 `mlir/toy/aiversion/examples`。其历史注释不代替本次运行证据。其余输入是融合教程为综合实验整理的完整程序。

[第 27 章逐步解释](../part6-projects/27-end-to-end.md) · [验证范围](../review/VALIDATION.md) · [返回目录](../README.md)
