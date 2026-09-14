# 第三部分：逐层 lowering

从合法性目标出发，逐步解决类型、Value、存储、控制流和 ABI。每章都要问：上一层哪些信息被兑现成实现，哪些边界还没处理？

## 本部分章节

- [第 10 章 Dialect Conversion：把“需要变换”写成完成条件](10-conversion.md)
- [第 11 章 类型转换：先分清 Type 映射和 Value 重映射](11-type-conversion.md)
- [第 12 章 从 Toy 到 Affine：亲手推导一次转置的循环](12-toy-to-affine.md)
- [第 13 章 Bufferization：不同的 tensor 值何时能共享一块存储](13-bufferization.md)
- [第 14 章 SCF、CF 与 MemRef：让控制流和地址逐步显式化](14-control-memory.md)
- [第 15 章 LLVM 方言、翻译与 JIT：把最后一段边界走完整](15-llvm-jit.md)

## 读完后应能做到

能区分非法输入与缺少转换，解释 materialization 和别名冲突，并把非方阵转置追到 LLVM 地址计算。

[返回全书目录](../README.md)
