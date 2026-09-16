# 第 11 章 类型转换：先分清 Type 映射和 Value 重映射

把 `tensor<2x3xf64>` 写成 `memref<2x3xf64>` 很容易，难的是让旧生产者、旧消费者、新操作、块参数和函数签名在转换过程中一致。上一章的合法化图只画操作名；本章把图中的边放大，观察每条 SSA 边携带的类型和具体值。

本章依据 LLVM 18.1.8 的转换协议。后续版本的 materialization 和一对多转换 API 可能不同，不能把其他版本的签名拼进此处代码。

## 11.1 类型是一份说明，Value 是一次具体计算的结果

设有两个张量 `%a` 和 `%b`，类型同为 `tensor<2x3xf64>`。即使类型转换结果相同，也不能把它们映射到同一块内存：两者内容可能完全不同。

```text
类型层：tensor<2x3xf64> -> memref<2x3xf64>
值层：  %a -> %a_buffer
        %b -> %b_buffer
```

第一行由 `TypeConverter` 的规则回答“目标表示的类型是什么”。后两行由重写过程创建具体结果，并由 conversion rewriter 记录 SSA 替换关系。TypeConverter 不会因为转换一个类型就生成 alloc、复制数据或建立所有权。

再以 MemRef→LLVM 为例，rank-2 memref 通常变成一个描述符类型，它包含两个指针、偏移、两个 size 和两个 stride。但“得到描述符的 Type”没有填入地址和大小。创建 alloc、提取或插入描述符字段、改写 load/store，属于操作 lowering。

这也是缓冲化不能只写 `addConversion(tensor→memref)` 的根本原因：类型规则回答不了两个 tensor 是否可以共享存储、旧值是否仍被读取、哪条路径负责释放。

## 11.2 为什么不能马上替换全部 use

看下面的教学伪 IR，`!src.box`、`!dst.box` 是为解释问题虚构的类型，不可作为独立 MLIR 输入：

```text
%x = src.make() : !src.box
%y = src.consume(%x) : (!src.box) -> i32
```

`src.make` 的模式生成 `%x_new: !dst.box`。若立即把原 `%x` 的所有使用改成 `%x_new`，尚未转换的 `src.consume` 就变成消费 `!dst.box`，而它的 verifier 或匹配条件仍期待 `!src.box`。

转换驱动采用受管理的替换与映射，让消费者模式可以同时访问：

- 原操作：读取源语义、原类型、属性、区域。
- 转换后的操作数：用来创建目标表示的操作。

`OpConversionPattern` 把后者包装为 adaptor；通用 `ConversionPattern` 则提供相应 operands 参数。示意如下：

```cpp
LogicalResult matchAndRewrite(
    SourceOp op, SourceOp::Adaptor adaptor,
    ConversionPatternRewriter &rewriter) const override {
  Type oldType = op.getInput().getType();
  Value loweredInput = adaptor.getInput();
  // 根据 oldType 决定源语义；根据 loweredInput 构造目标操作。
  // 创建和替换细节取决于具体操作定义。
  return lowerOneOperation(op, oldType, loweredInput, rewriter);
}
```

`lowerOneOperation` 是本章的示意占位函数，不是 MLIR API。重点不是记模板语法，而是理解两个观察窗口。有时原操作数仍保留源表示，而 adaptor 已提供目标表示；它们不应被假设为相同 Value。

但“新操作一律用 adaptor”也不是无条件规则。Toy 的 Print lowering 会先创建中间层 MemRef load，再让标准模式继续降低；这个中间操作需要 MemRef 输入，而不是已经转换成 LLVM 描述符的值。必须先确定新操作属于哪个表示层，再选择相匹配的 Value。最后由 conversion 协议把这些阶段串起来。

## 11.3 TypeConverter 怎样找到转换规则

类型转换规则是回调。常见的教学配置是先注册恒等规则，再注册特殊规则：

```cpp
TypeConverter converter;
converter.addConversion([](Type type) { return type; });
converter.addConversion([](RankedTensorType type) -> Type {
  return MemRefType::get(type.getShape(), type.getElementType());
});
```

这段只展示类型映射，不包含动态形状分配、编码、内存空间和布局策略，不是完整 bufferization 实现。

基准实现按**逆注册顺序**尝试回调。因此对 ranked tensor 先遇到特殊规则；对 `i32`，typed callback 不适用，再落到恒等规则。若最后注册一个无条件恒等规则，它可能抢先接受 tensor，使特殊规则永远没有机会。

把内部协议抽象成三种结果更容易理解：

| 回调结果 | 意义 | 后续动作 |
| --- | --- | --- |
| 不适用，例如内部包装返回 `std::nullopt` | 这条规则没有决定此类型 | 尝试更早注册的规则 |
| 明确成功，并给出结果类型列表 | 类型已有转换方案 | 停止查找并缓存结果 |
| 明确失败 | 此规则决定转换不可行 | 停止，不是继续找兜底 |

不同回调重载把 `Type`、`std::optional<Type>`、结果列表等形式包装成内部协议；写具体代码时需按所选重载解释空值，不能笼统说“返回空就总会尝试下一条”。

这些回调不是 pipeline。若 A 回调返回 B，不会自动把 B 继续交给所有规则一路变成 C。想递归转换组成部分，需要回调显式调用 `convertType`。LLVM 的向量转换就先转换元素类型，然后重新建立容器结构。

转换结果有缓存，包括一对一与多结果转换。新增规则可能改变旧结果，所以注册会清空相应缓存。由此也能看出：此版本的类型转换应以类型和已固定配置为依据，不要让同一个类型的回调结果暗中依赖当前访问的是哪个操作，否则缓存会使行为难以解释。

## 11.4 手算多维 vector 的 LLVM 表示

MLIR 的 `vector<4x8x16xf32>` 有三个维度，LLVM IR 的普通向量是一个一维元素序列。默认 LLVM 类型转换不是简单把总元素数相乘成 `vector<512xf32>`，而是保留外层分组：

```text
元素类型：f32 -> f32
最内层：  16 -> vector<16xf32>
中间层：  8  -> !llvm.array<8 x vector<16xf32>>
最外层：  4  -> !llvm.array<4 x array<8 x vector<16xf32>>>
```

为什么保留数组层级？目标 IR 能用数组表示固定数量的一维向量，后续操作 lowering 可以按结构抽取和插入分组。类型转换本身仍不保证这些分组最终恰好对应硬件寄存器，机器选择与优化在后面继续进行。

基准对可伸缩维度有表示限制：最内层可由兼容的 scalable vector 表达，外层不能直接作为固定长度 LLVM array 的长度。遇到不支持的外层 scalable 维度时可以失败；不能因总结构“看着像数组”就硬造类型。

`i32` 和 `f64` 本来就是 LLVM 方言可复用的内建类型；`index`、tensor、memref 则不能据此照搬。signless integer 是“不在类型本身编码有符号解释”，不是 unsigned。是否按有符号比较由操作决定。

## 11.5 Materialization：连接两种表示，不是施加魔法

在逐层转换中，两种表示暂时并存是正常的。假设新消费者期待目标类型，输入生产者暂时仍是源类型；或者新生产者已经产生目标类型，旧消费者仍被本阶段保留。需要一段桥接 IR。

```mermaid
flowchart LR
  S["源类型的值"] --> TM["Target materialization"]
  TM --> T["目标类型消费者"]
  N["已转换的目标值"] --> SM["Source materialization"]
  SM --> O["保留的源类型消费者"]
  A["块参数签名变化"] --> AM["Argument materialization"]
  AM --> U["区域内相关使用"]
```

三类接口按用途区分：target materialization 为目标消费者提供目标表示；source materialization 为保留的旧使用者恢复源表示；argument materialization 处理块参数签名转换时需要的衔接。具体创建什么操作，由转换器注册的回调决定。

一个常见占位是 `builtin.unrealized_conversion_cast`。名称中的 unrealized 已经提醒我们：它表达尚未落实的类型连接，不提供任意两种类型间的数值转换、分配或复制语义。例如从 `i32` 到 `i64` 的零扩展和符号扩展不同，仅放一个未实现 cast 无法替你选择。

若形成 A→B→A 的冗余桥，并且符合消解条件，`reconcile-unrealized-casts` 可以删掉它们。但只剩 A→B、两者确有不可忽略表示差异时，该 pass 不会凭空发明 lowering。最终 LLVM IR 导出之前，未解决桥接通常意味着阶段闭合失败。

对 tensor 与 memref，更不能用一个 cast 隐藏所有权问题。`bufferization.to_tensor`／`to_memref` 等桥接有各自语义和别名约定；是否可写、是否允许别名，都必须与真实程序一致。

## 11.6 用两个消费者追踪一次重映射

设源 `%x` 有两个使用者：一个本阶段要转换为低层算术，一个是允许保留的高层观察操作。以下为协议手算，不是某个具体源码的逐指令日志。

| 步骤 | IR／映射发生什么 | 为什么需要它 |
| --- | --- | --- |
| 1 | 新生产者生成 `%x_low` | 建立真正的目标值 |
| 2 | 记录 `%x → %x_low` | 后续转换能取到新值 |
| 3 | 低层消费者模式通过映射获得 `%x_low` | 它不能继续吃旧类型 |
| 4 | 保留的高层消费者仍需要源类型 | 不能直接把 use 改成低层类型 |
| 5 | 如有有效 source materialization，生成 `%x_restored` | 连接旧消费者与新表示 |
| 6 | 物化回调返回所需 Value，记录映射或替换占位，完成收尾 | 由回调提供符合边界契约的桥接表示 |

若 source materialization 不存在，或者回调不能生成所需 Value，哪怕两个“主计算模式”都成功了，转换仍可能在收尾阶段失败。实际诊断中的无法物化或 unresolved materialization 往往正在提醒这个遗漏。

这里必须区分普通模式和收尾物化：第 10 章的普通 pattern 新建操作会进入递归合法化；LLVM 18.1.8 的收尾路径则在 `legalizeChangedResultType` 中调用 source materialization、检查返回 Value 并记录映射，`legalizeUnresolvedMaterialization` 在回调成功后替换占位。它们没有再把回调生成的桥接操作送进完整 `OperationLegalizer`。因此回调必须自己提供符合当前边界契约的桥接，不能先生成任意高层操作，再假设驱动器会自动用模式把它降完。若留下了不合适的类型连接或操作，问题可能到后续 verifier、Pass 或 LLVM IR 翻译时才暴露，不能把“本次 conversion 返回成功”当作桥接已经完成全部后端检查。

最常见的错误修复是把保留的消费者也标成非法，却不给它 lowering；这样只会把报错提前。正确选择要么实现消费者转换，要么设计有真实语义的桥接，要么重新划定阶段边界并确保上下游同意。

## 11.7 函数签名与块参数必须一起改

考虑原始边界：

```text
func @f(%a: tensor<2x3xf64>) -> tensor<3x2xf64>
```

若目标是 MemRef 计算，需要同步处理：函数类型、入口块 `%a` 的类型、return 的值和类型、所有 call 的实参和结果。只改某一个位置都会产生结构不一致或语义断裂。

签名转换用 `TypeConverter::SignatureConversion` 等机制描述源参数如何对应目标参数。最简单的一对一情况仍有两份对象要改：函数的类型属性与 Region 的入口块参数。普通多块区域的块参数和传入分支操作数也要协调。标准 Func／CF 转换模式提供很多现成处理，但自定义函数或控制流操作必须接入对应机制。

类型转换抽象允许一个类型映射为零个、一个或多个类型。例如把一个教学用 pair 参数展开成两个标量：

```text
原签名：(%pair: !example.pair<i32, f64>, %n: i32)
目标：  (%first: i32, %second: f64, %n: i32)
映射：  原参数0 -> 新参数[0,1]；原参数1 -> 新参数[2]
```

这只是签名展开示意。它要求调用点同步拆实参，函数体内的 pair 使用被重写或重构，还要求结果返回的约定一致。不能由 `TypeConverter` 支持多结果，就推论基准里每一种 `OpConversionPattern` adaptor 都能无条件自动处理任意一对多结果。需要选择对应版本支持的转换模式和边界工具。

Toy 第 5 章避免了这个一般问题：它只接受已内联为无参数、无结果 main 的受限函数。这个教学简化非常有用，但读者不能把它误认为 MLIR 一般函数转换只需要移动 Region。

## 11.8 判断失败究竟位于哪一层

遇到类型 lowering 错误，按下列顺序缩小问题。

1. `convertType` 是否真的返回预期目标类型？注意回调顺序和失败／不适用的区别。
2. 生产者模式是否创建了该类型的真实 Value？单独建立 Type 不够。
3. 消费者是否取得了对应阶段的映射值？区分原 op 和 adaptor。
4. 操作签名、区域参数、分支参数和函数调用是否一起更新？
5. 保留的消费者是否需要 source materialization？
6. 中间桥是否能最终消解或降低？

**练习一。** 两个 `tensor<2x3xf64>` 经同一个 TypeConverter 得到相同 MemRefType，是否意味着它们别名？

解析：不意味着。类型相同只说明表示约束相同，别名是具体 Value 与存储之间的关系。

**练习二。** 特殊规则之后注册 `[](Type t) { return t; }`，tensor 没有转成 memref，优先检查哪里？

解析：检查逆注册尝试顺序。最后注册的恒等回调先成功，掩盖了更早的特殊规则。

**练习三。** 导出前还有 i32→i64 的 unrealized cast，运行 reconcile 后它仍在，能删掉它的结果并接回 i32 吗？

解析：不能，消费者要求 i64。应确定所需扩展语义并使用真正的转换操作，或补齐遗漏的类型 lowering。消解冗余桥不等于实现数值转换。

## 11.9 把回调协议落实到一次查找和两份缓存

第 11.3 节指出规则逆注册尝试，下面进一步区分“缓存命中”“当前规则不适用”和“当前规则拒绝”。来源中的 `convertType(Type, SmallVectorImpl<Type>&)` 先查一对一缓存，再查零／多结果缓存，最后才逆序调用注册函数。回调经包装后返回可选的成功／失败状态。

假设注册三条教学规则，依次为 R0 恒等、R1 将特定向量转成数组表示、R2 拒绝该目标不能表示的特殊元素类型。

| 查询 | 查找过程 | 最终意义 |
| --- | --- | --- |
| 第一次查询普通 i32 | 缓存未命中；R2、R1 不适用；R0 成功 | 缓存 i32→i32 |
| 再查询同一个 i32 | 一对一缓存命中 | 无须再调用三个回调 |
| 查询可转换向量 | 缓存未命中；R2 不适用；R1 成功 | 缓存向量→数组 |
| 查询被明确禁止的类型 | R2 明确失败 | 结束本次查找，不能再让 R0 兜底 |

若将“明确失败”当成“不适用”，拒绝规则就失效：越是无法表示的类型，越容易被最后的恒等规则原样放行。反过来，若不适用也立即失败，则 R0 永远接不到很多普通类型。

注册新规则时缓存必须清空。例如先查询过 `!demo.box`，恒等规则把它缓存为自己；之后注册专门的拆箱规则。如果仍沿用旧缓存，新的高优先级规则不会被调用，转换结果取决于查询历史。来源的 registerConversion 同时清空直接和多结果缓存，正是为了避免这个问题。

还有一个容易误判的情况：**成功得到零个类型不等于失败。** 零结果转换可以描述某种源表示在目标中不再需要对应参数或值，但要由签名和操作模式共同实现这一语义。实现用成功状态与结果列表表达它，并放在多结果缓存。只使用返回单个 Type 的便利查询，不能把“没有一个 Type”当作所有转换情形的完整结论。

这些细节说明，TypeConverter 不是一个把字符串替换成字符串的字典。它包含规则优先级、明确失败、结果数量、递归组成类型处理和缓存一致性；每个机制都在维护一种调用方可以依赖的协议。

## 11.10 用参数展开检查一份签名映射是否完整

设一个自定义源函数有三个输入：一个 pair、一个计数和一个已经无需运行时表示的标记。目标把 pair 拆成 i32、f64，计数仍为 i32，标记消失。对应关系为：

| 原参数位置 | 原类型 | 目标参数位置 | 目标类型 |
| --- | --- | --- | --- |
| 0 | pair<i32,f64> | 0、1 | i32、f64 |
| 1 | i32 | 2 | i32 |
| 2 | 编译期标记 | 空 | 空 |

这是签名规划示意，不是本教材已实现的动态方言。`SignatureConversion` 所要记录的正是源位置与目标输入段的关系。不能只按目标参数个数重新编号，因为函数体里的“取原第 1 参数”仍应关联到计数，而不是 pair 的第二个分量。

有四个检查位置，按顺序逐一做才不会漏：

1. 函数类型列出三个目标参数，而不是仍保留 pair。
2. 入口块有对应的三个参数；原 pair 的使用必须拆开重写，或者由具有语义的 argument materialization 连接。
3. 每个调用点把同一 pair 的两个分量按相同次序传入，不能把 second、first 顺序颠倒。
4. 若返回类型也展开，return 和 call 的结果使用同步变化；LLVM 只能直接返回一个值时，还可能进一步打包为结构体。

对私有函数可以通过模块内所有调用点闭合地调整这套表示；外部函数则还要与外部实现商定 ABI。把外部声明的类型改成功，不意味着磁盘上的库也自动按新约定编译了。

**追加练习。** 一个 pair 拆成 i32、f64 后，所有参数类型都正确，但调用者按 f64 的位模式塞进第一个 i32 位置，能靠类型转换器自动修复吗？

解析：不能。若在构造 IR 时保留真实类型，verifier 通常能发现类型不匹配；如果调用边界通过错误的打包或位转换强行满足类型，类型系统不再知道原字段含义，运行仍可能错误。类型列表、字段顺序和数值语义要共同一致。

## 11.11 物化回调的责任边界再走一次

旧值变成新值后，如果没有活的旧消费者，不需要为了“对称”强行生成 source materialization。收尾会寻找仍存活、仍需要旧表示的使用；只有边界确实需要桥接时才请求物化。

假设保留的旧消费者仍需要 `!src.box`。回调拿到新表示，应该返回这个边界需要的真实 Value。如果没有合适回调或返回空 Value，收尾报告无法物化。若回调返回一个未实现 cast，框架可能完成映射，但并没有因此证明这个 cast 能被 LLVM IR 翻译。开发者必须规划后续真正处理或消解它的步骤。

因此应分别问：当前调用是否获得所需 Value？该 Value 的定义是否满足 IR 验证和当前阶段约定？所有后续目标是否有能力处理这份表示？第一个问题由收尾协议直接检查，后两个不能都归结为“自动再跑一次模式集”。这与普通 pattern 生成的操作接受递归合法化是不同的源码路径。

## 验证范围

本章类型与 C++ 片段用于解释转换协议，没有独立构建自定义方言。完整 MemRef／LLVM 表示转换由相邻章节实验覆盖，具体证据与未覆盖部分见[验证记录](../review/agent-lowering.md)。

## 本章来源与衔接

- [《MLIR 编译器》第 3 章](../../mlir-compiler/mlir-ch3.md) §3.2：回调注册、缓存、多维向量和 LLVM 兼容类型。
- [《深入理解编译器》第 6 章](../../insider-compiler/insider-compiler-ch6.md) §6.2：延迟替换、值映射、source／target／argument materialization。
- [Toy 第 5 章](../../toy/aiversion/05-progressive-lowering.md)与[第 6 章](../../toy/aiversion/06-llvm-and-jit.md)：重映射输入、受限函数边界、Print 的中间层 lowering。

新增的双消费者追踪和签名展开用于把分散 API 串成一次类型变化。下一章在真实 Toy 转置中跟踪从结果类型到 alloc、循环、load、store 的完整过程。

---

[全书目录](../README.md) · [上一章](10-conversion.md) · [下一章](12-toy-to-affine.md)
