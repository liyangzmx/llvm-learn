# 术语对照与容易混淆的边界

本页供读正文时回查，不能替代各章推导。

| 术语 | 本教程含义 | 容易误读的地方 | 首次深入章节 |
|---|---|---|---|
| Operation / Op | 通用操作对象 / 对具体操作的类型化封装 | 函数和模块也可以是操作 | 2、4 |
| Value | SSA 操作结果或块参数 | 不等于属性，不一定有 defining op | 2 |
| Block / Region | 操作序列及其容器，语义由所属操作规定 | Region 不意味着内部全部顺序执行 | 2 |
| dominance | 每条到使用处的路径都经过定义所需位置 | 不是文本先后顺序 | 2 |
| Type / Attribute | 值的静态类型 / 编译期载荷与元数据 | 属性中的常量仍需操作产生 SSA 值 | 3 |
| Context | 管理 IR 基础对象和唯一化等公共状态 | 轻量句柄不独立拥有全部存储 | 3 |
| properties | 操作自身定义的结构化属性存储机制 | 不同版本的通用打印可能不同 | 3、4 |
| ODS | 用 TableGen 描述操作定义 | 生成的 C++ 仍需编译，语义不是自动发明的 | 4 |
| Trait / Interface | 可复用约束/行为与可查询调用的契约机制 | 声明接口不代表实现一定正确 | 5 |
| Pass / Pattern | 一次有作用域的变换单元 / 匹配重写规则 | 注册不等于执行 | 6、7 |
| fold / canonicalize | 局部折叠 hook / 应用折叠与规范化模式的过程 | 不能代替整个 lowering | 7 |
| infer / verify / reify | 推导信息 / 检查已有约束 / 将形状表达为可计算的值 | verifier 覆盖范围有限，reify 不保证常量 | 8、23 |
| legality | 当前 conversion target 是否接受某个表示 | 合法不等于高性能，也不自动证明算法正确 | 10 |
| TypeConverter | 类型转换与相关桥接规则 | 转换 Type 不会自动替换所有 Value 使用 | 11 |
| materialization | 在表示或常量边界建立所需操作 | conversion 和常量 fold 中职责需分辨 | 11、24 |
| tensor / memref | 不可变张量值 / 对可变存储的引用 | tensor.insert 产生新值，memref.store 修改存储 | 12、13 |
| bufferization | 以存储实现张量值语义 | 不只是类型替换，不自动完成所有释放 | 13 |
| DPS | 由目标操作数帮助指定输出表示 | 不保证一定可原地执行 | 13、16 |
| lowering / translation | 降低或变换 IR 表示 / 导出另一 IR 体系 | LLVM 方言仍在 MLIR 内 | 15 |
| indexing map | 迭代坐标到张量/缓冲区元素坐标 | 不要把方向倒过来 | 16 |
| parallel / reduction | 不同结果的独立迭代维 / 合并到同一结果的维 | parallel 标签本身没有创建线程 | 16 |
| tiling / fusion | 划分迭代工作 / 合并相关计算 | 合法、少访存、少重算需要分别判断 | 18 |
| vector | 成组元素的 IR 表示 | 一个 MLIR Vector 不必对应一条硬件指令 | 19 |
| payload / transform IR | 被变换的程序 / 描述变换的程序 | handle 使用有生命周期约束 | 20 |
| workgroup / warp / thread | GPU 协作层次 | tile 大小不是线程数量 | 21、26 |
| layout | 布局；需具体说内存排列或线程持有分布 | Triton encoding 不只是 row-major/column-major | 25 |
| dispatch | 项目的设备工作负载调度单位 | 不表示所有内存操作构成原子事务 | 26 |
| JIT | 在运行期间编译并调用生成代码 | 构建 toyc、编译 Toy、执行 Toy 是三个时刻 | 1、15、27 |
