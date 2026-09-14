# 第一部分：IR 基础与扩展

从一个非方阵转置开始，先理解为什么保留高层语义，再读懂所有方言共用的 IR 骨架。不要先背 API；每个属性、类型和接口都要联系它所表达的事实。

## 本部分章节

- [第 1 章 为什么需要多层 IR：从一个转置出发](01-roadmap.md)
- [第 2 章 读懂 IR：Operation、SSA、Block 与 Region](02-ir-model.md)
- [第 3 章 类型、属性与 Context：静态信息究竟放在哪里](03-types-attributes.md)
- [第 4 章 定义方言与操作：让 AST 变成可验证的 IR](04-dialect-ods.md)
- [第 5 章 约束、Trait 与 Interface：把方言知识交给通用算法](05-interfaces.md)

## 读完后应能做到

能沿分支追踪 Value，区分类型、属性和存储，说明 ODS、builder、verifier 各自负责什么。

[返回全书目录](../README.md)
