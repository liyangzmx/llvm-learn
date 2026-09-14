# 第 24 章 添加一个结构类型：从声明到后端的完整闭环

假设现在要给 Toy 加一个 `Pair`，里面装两个张量。只定义一个 `StructType` 类远远不够：输入如何产生这个类型，字段如何定位，常量如何表示，通用优化怎样处理，下游又能否消化？本章把第 3～8 章的机制集中用于一个可以沿着源程序追到底的特性。

本章依据 Toy 第 7 章的 LLVM 18 实现。这里的结构体通过内联和常量折叠在高层消失，再复用原有后端；并未实现一般运行时结构体的布局和 ABI。

## 24.1 先确定我们希望程序表示什么

下面是完整 Toy 输入，也保存在 [struct-transpose.toy](../examples/struct-transpose.toy)：

```toy
struct Pair {
  var a;
  var b;
}

def multiply_transpose(Pair value) {
  return transpose(value.a) * transpose(value.b);
}

def main() {
  Pair value = {
    [[1, 2, 3], [4, 5, 6]],
    [[1, 2, 3], [4, 5, 6]]
  };
  print(multiply_transpose(value));
}
```

两个字段都是 2×3。转置后每个变为 3×2，Toy 的乘法再逐元素相乘，预期结果是

\[
\begin{pmatrix}1&16\\4&25\\9&36\end{pmatrix}.
\]

手算第一行：原输入第一列是 1、4，成为转置的第一行；对应位置相乘得到 1 和 16。这个非方阵例子比方阵更容易暴露形状或索引写反，它覆盖字段访问路径，但两个字段内容相同，不能独立发现字段索引混淆。

为补上这处盲点，另有 [struct-fields.toy](../examples/struct-fields.toy)：第二字段改成 `[[7,8,9],[10,11,12]]`，并在乘法前分别打印 `value.a` 与 `value.b`。先分别核对两次打印，可发现字段交换或重复读取；仅看乘积仍无法发现整体交换，因为这里的逐元素乘法可交换。最后的乘积应为三行 `7 40`、`16 55`、`27 72`，与对称示例一起验证。

这一特性有两个不同层次。源语言中存在名字 `Pair`、`a`、`b`；MLIR 中可以只保留有序字段类型和字段索引。前端负责把名字解释完，IR 负责后续的结构化计算。

## 24.2 为什么字段名不能只靠 StructType 找回来

Toy 的结构类型使用类似下列表示，这是类型片段：

```mlir
!toy.struct<tensor<*xf64>, tensor<*xf64>>
```

类型记录“第一个字段是张量，第二个字段也是张量”，没有字符串 `a` 或 `b`。生成 `value.a` 时，需要按以下顺序工作：

1. 查局部符号表，得到 value 的 SSA 值以及对应的源语言声明。
2. 从声明找到 Pair 的字段列表。
3. 在字段列表中找到名字 a，确认它的位置为 0。
4. 创建取字段 0 的操作，结果类型从 StructType 的第 0 项取得。

右侧 a 是成员名，不能按普通局部变量读取。否则编译器会在局部变量表中寻找不存在的 a，而不是在 Pair 的声明中寻找字段。

```mermaid
flowchart LR
  E["value.a"] --> V["value 的 SSA 值与声明"]
  V --> D["Pair 字段表：a 为 0，b 为 1"]
  D --> A["struct_access：输入值 + 索引 0"]
  A --> T["结果类型 = 字段类型序列第 0 项"]
```

这也解释了结构式类型和名义式类型的差别。Toy 的 MLIR StructType 以有序字段类型为唯一化键。同一个 Context 内，两个源声明即便名称不同，只要字段类型序列相同，就可以得到相同的 IR 类型。但这不意味着前端可忽略源语言的声明规则；名字到字段位置的映射仍由前端负责。

如果两个字段都为相同 Tensor 类型，交换名字可能不改变 IR 类型，却改变 `value.a` 的索引。类型相等并不能代替名字解析。

### 24.2.1 一次失败发生在哪里：从名字查找跟到结果类型

假设程序误写 `value.c`。编译器应在前端查 Pair 字段声明时发现没有 c，而不是先随便选字段 0，等 LLVM 后端再报错。类型只有两个按顺序的字段，已经没有字符串 c，后端无法恢复这个拼写错误。

来源的 `getMemberIndex` 返回 `optional<size_t>`，非常适合表达“找到第几个字段，或者没找到”。查到 a 时结果是装着 0 的 optional；查到 b 是装着 1；查不到 c 才是空值。`if (!accessIndex)` 检查的是 optional 有没有值，不会把合法索引 0 当失败。

调用者拿到索引后再创建 `StructAccessOp`。假设输入类型为 `Struct<Tensor,Struct<Tensor>>`，索引 1 对应一个 Struct 结果，下一次 `.field` 访问还要根据嵌套源声明继续查名字。不能只见到最外层 Pair，就把所有嵌套访问都从外层字段表查一遍。

这条路径分三次决定事情：源声明决定名字对应的位置；StructType 决定该位置的 IR 类型；操作结果 Value 决定后续表达式引用哪一个计算结果。任何一层都不能单独替代其他两层。

## 24.3 唯一化实际做了什么

设字段类型序列为 `[T0,T1]`。创建类型不是每次都堆分配一个完整新对象，而是由 Context 查询已有存储。相等键得到同一份唯一化存储，Type 本身是轻量句柄。

可以把流程写为伪代码：

```text
getStructType(context, elementTypes):
    key = elementTypes 按顺序组成的序列
    if context 已有与 key 相等的存储:
        return 该存储的 Type 句柄
    ownedElements = allocator.copyInto(key)
    storage = 在 allocator 中构造 StructTypeStorage(ownedElements)
    登记 key 与 storage
    return 新句柄
```

这里最容易漏掉的不是哈希函数，而是 `copyInto`。`ArrayRef<Type>` 只保存指针和长度，并不拥有数组。若类型存储引用局部 `SmallVector<Type>` 的内存，函数返回后数组失效，之后打印类型或比较字段就可能访问悬空数据。

复制到 TypeStorageAllocator 后，参数数组由 Context 的存储体系管理。复制 Type 句柄不会复制整个数组；销毁 Context 后，也不能继续使用这些句柄。

唯一化要求相等判断和哈希一致：若两个 key 相等，必须得到相同哈希。字段顺序也必须参与比较。`[Tensor,Struct]` 与 `[Struct,Tensor]` 不是一个类型。哈希碰撞则不是错误，查找仍需用相等判断分辨。

Toy 的便捷 `StructType::get` 从第一个元素获取 Context，因此要求非空字段列表。若要扩展为空结构体，必须重新决定 Context 从哪里传入，同时修改解析语法和构造约定；不能仅删除 assert 后认为特性完成。

## 24.4 三条入口都必须守住约束

开发者容易只测试“我自己的 builder 生成的 IR”，但操作还有文本解析和其他 pass 构造等入口。需要把三件事分开：

| 环节 | 职责 | 本例检查 |
|---|---|---|
| parser / printer | 文本与 IR 互转 | 解析字段类型、逗号、嵌套与括号 |
| builder | 便捷地创建正常对象 | 从被选字段推导结果类型 |
| verifier | 拒绝不符合语义约束的对象 | 索引范围、结果类型、常量结构 |

方言类型解析器处理 `struct<...>` 这一段，外围 `!toy.` 由通用机制识别。解析每个字段时调用通用类型解析器，这样 Tensor 或嵌套 Struct 会递归进入相应解析逻辑。打印时按相同字段顺序输出，使再次解析得到等价类型。

round-trip 的目标是语义不变，空白和别名拼写不一定原样保存。类型解析允许某类 Tensor，也不意味着每个 Toy 操作都允许所有元素类型；操作的 ODS 约束和 verifier 还会继续限制。

对字段访问，设输入类型有两个字段，索引为 1，第二字段类型为 `tensor<*xf64>`。builder 可以自动选择这个结果类型。但是有人可以在通用形式中显式写错误结果类型，或从另一个 pass 创建出错操作。所以 verifier 必须独立检查 `index < 字段数`，以及结果类型等于选定字段类型。

builder 内的 assert 是开发时 API 前置条件，不是可靠的用户输入错误诊断。外部 IR 仍需要 verifier 返回带位置的诊断。

### 24.4.1 手工走一次嵌套类型解析

考虑 `!toy.struct<!toy.struct<tensor<*xf64>>, tensor<*xf64>>`。外层通用解析器认出 `!toy.`，把 `struct<...>` 交给 Toy 类型解析器；Toy 消费 `struct` 和 `<`，接着请求解析第一个字段类型。

第一个字段又以 `!toy.struct` 开头，因此递归进入内层解析。内层吃完 `tensor<*xf64>` 与自己的 `>`，返回一个内层 StructType；外层取得这个对象，读到逗号，再解析第二字段 TensorType，最后读取外层 `>`，构造包含两项的类型。

如果漏掉内层右括号，解析位置会在接下来的分隔符附近失败；如果写成 `!toy.struct<i32>`，i32 虽是合法 MLIR 类型，却不属于这个解析器允许的 Tensor/Struct 字段种类；如果写空字段列表，也不符合本地 do-while 至少读取一个字段的形式。三种失败分别来自语法闭合、成员种类和非空约定。

`parser.parseType(elementType)` 只表示解析一个通用类型。随后 Toy 的类型类别检查仍然必要；不能认为“通用解析成功”就意味着“满足这个方言的成员约束”。打印器按相同顺序递归调用各字段类型的打印逻辑，确保重新读入时结构一致。

### 24.4.2 ODS 扩展必须沿着值经过的操作检查

假设结构体能被创建，也能被取字段，但函数 return 仍只允许 F64Tensor，那么 `return value` 在回到调用者之前就会失败。更新类型约束时，要追踪结构值实际经过的入口：函数参数/结果、调用、return、结构常量和字段访问，而不是给整个方言所有操作都放宽成 AnyType。

普通 transpose 仍只处理张量。若为了“支持新类型”把 transpose 的输入也改成任意 Struct，就必须定义如何转置字段，否则只是移除了保护条件。接口也是一样：结构体可以通过高层折叠消失，不代表每个原 Tensor 操作都应该接受结构类型。

这与第 5 章的契约原则相连：类型约束描述允许传入什么，操作实现必须能解释这些输入。先放宽约束、指望后面自然工作，会把原本明确的诊断拖成更远的转换错误。

## 24.5 常量结构体有两棵必须一致的树

复合常量使用数组属性保存字段，每个字段又可以是数组属性或稠密张量属性。结果类型则是一棵 Struct/Tensor 类型树。验证需要让两棵树同步向下走。

假设类型为 `Struct<Struct<Tensor>,Tensor>`，常量属性为 `[[dense_A],dense_B]`。正确的检查过程为：

1. 根类型是 Struct，属性必须是数组，并且长度为 2。
2. 第 0 字段类型仍是 Struct，对应属性也必须是数组，长度为 1。
3. 再取第 0 字段，类型为 Tensor，属性应是相容的稠密浮点元素属性；结果有秩时还比较形状。
4. 返回上一层，检查根的第 1 字段 Tensor 与 dense_B。

只检查最外层数组长度，会漏掉内层字段类型错、内层字段数错或张量 shape 错。递归验证让嵌套结构体不必靠大量特例处理。

这里“结果类型暂时无秩”不表示常量没有形状。DenseElementsAttr 自带精确张量类型。例如属性保存 2×3 的数据，而 StructType 的字段暂记为 `tensor<*xf64>`。两处信息服务于不同阶段，之后还要把属性中的精确信息恢复到普通 Tensor SSA 值上。

## 24.6 从 fold 返回 Attribute，为什么还不能结束

现在内联后出现“从常量结构体取字段”。概念上很容易优化：已知 `[A,B]` 的第 0 项就是 A。但 MLIR 中，A 此时是一个 Attribute，用户原先使用的是 SSA Value。它们不是同一种对象。

首先，`StructConstantOp::fold` 把自己的数组属性返回给折叠框架。框架在尝试折叠用户时，通过 FoldAdaptor 提供操作数的已知常量属性。`StructAccessOp::fold` 检查输入是否为 ArrayAttr；如果是，就返回选中的字段属性；如果不是，返回无法折叠，保留合法操作。

然后，框架需要创建一个产生 SSA Value 的常量操作。Toy 的 `materializeConstant` 根据结果类型选择：Struct 类型创建 `toy.struct_constant`，Tensor 类型创建 `toy.constant`。新的结果值才可以替换原来的字段访问结果。

```mermaid
flowchart TD
  C["struct_constant：ArrayAttr"] --> F["fold 暴露已知属性"]
  F --> A["struct_access 的 FoldAdaptor"]
  A --> S["按字段索引选择 Attribute"]
  S --> M["materializeConstant 创建常量操作"]
  M --> V["新的 SSA Value 替换原结果"]
  V --> I["形状接口从 Dense 属性恢复 shape"]
  I --> L["进入已有 Affine / LLVM lowering"]
```

FoldAdaptor 与 ConversionPattern 的 adaptor 不能混用理解：前者提供用于折叠的常量属性，后者提供转换过程中已重映射的 SSA 值。都叫 adaptor，仅意味着给当前算法提供适配后的视图。

## 24.7 手工追踪一个嵌套字段

设根常量 R 为 `[[A],B]`，A 是填满 4.0 的 2×2 张量。程序连续访问 `R[0][0]`，再打印。

| 步骤 | 当前已知信息 | 处理结果 |
|---|---|---|
| 1 | R 对应数组 `[[A],B]` | 第一次 access 选择数组 `[A]` |
| 2 | 第一次结果是 Struct 类型 | 物化为内部结构体常量 |
| 3 | 内部常量属性为 `[A]` | 第二次 access 选择 Dense 属性 A |
| 4 | 第二次结果为 Tensor 类型 | 物化为普通 Toy 常量 |
| 5 | Dense 属性类型是 `tensor<2x2xf64>` | Constant 的 shape interface 恢复结果精确类型 |
| 6 | 旧复合常量不再使用 | 后续清理移除它们，print 使用普通张量 |

`dense<4.0> : tensor<2x2xf64>` 是 splat，表示四个元素都为 4.0，不是一个标量冒充张量。

为什么第 5 步必要？旧 Affine lowering 需要静态 shape 来建立循环界。即使字段的数据全已知，若结果类型仍为无秩，后端仍缺少循环范围。这正是“值已常量化”和“类型信息已传播”两种工作之间的连接。

回到开头的 Pair：内联把两个实参字段带到函数体；字段访问折叠后得到两个 2×3 常量；形状推导确认转置为 3×2；逐元素乘法保持 3×2。之后可以沿用第 12、15 章的后端。

### 24.7.1 把两层访问放进一份可以重读的 IR

下面是按来源嵌套测试改写的完整实验输入，把外层第二字段改为 9.0，以便与被选的 4.0 区分。它仍只打印最内层字段，没有声明支持任意动态结构体：

```mlir
toy.func @main() {
  %outer = toy.struct_constant [
    [dense<4.0> : tensor<2x2xf64>], dense<9.0> : tensor<2x2xf64>
  ] : !toy.struct<!toy.struct<tensor<*xf64>>, tensor<*xf64>>
  %inner = toy.struct_access %outer[0]
    : !toy.struct<!toy.struct<tensor<*xf64>>, tensor<*xf64>>
      -> !toy.struct<tensor<*xf64>>
  %field = toy.struct_access %inner[0]
    : !toy.struct<tensor<*xf64>> -> tensor<*xf64>
  toy.print %field : tensor<*xf64>
  toy.return
}
```

按操作看，第一条产生一棵属性树，但两个 access 操作的结果仍是 Value；按类型看，第一层 access 返回 Struct，第二层返回无秩 Tensor；按常量信息看，最终被选属性已经精确到 2×2、全 4.0。这三条信息线将在 fold、materializeConstant 与 inferShapes 中汇合。

运行 `toyc-ch7 输入.mlir -emit=mlir -opt` 后，应只需普通的 2×2 张量常量与 print，结构体操作消失。若把第一层索引改为 1，却仍声明结果为 Struct，操作 verifier 应发现第 1 字段实际是 Tensor，拒绝这份 IR。这个负例不是“折叠器暂时不会优化”，而是操作的结果类型本来就错了。

如果只把第二字段常量数值从 9 改为 8，所打印结果不应变化，因为它不在被访问的路径上。这还能帮助区分“遍历整棵常量树验证”与“只取被选字段计算”：验证应确保整体对象合法，字段访问的值却由特定路径决定。

## 24.8 如何判断扩展真的完成

不要只问“能不能打印出新类型”。沿每条可能路径检查：

- 源程序能否声明、构造、传递和读取字段？前端需要保留哪些信息？
- 文本 IR 能否往返，错误索引与不相容常量能否拒绝？
- 通用基础设施是否知道哪些操作是常量、能否折叠，结果怎么物化？
- 高层类型是否一定在后端前消除？若未消除，转换应该怎样失败？

本地实现依赖常量消除，不支持任意动态结构体 ABI。假如一个外部函数返回无法编译期求值的 Pair，后续必须新增运行时结构表示、字段提取 lowering、函数签名转换和 ABI；仅仅把 StructType 标为合法，会把工作推给一个根本没有对应实现的后端。

同样，当前 Toy 的函数记录顺序、前向调用与递归支持具有教学限制。不要从 MLIR 具备通用符号机制推断 Toy 前端已经实现所有语言特性。

### 24.8.1 如果结构体来自运行时，原路线会在哪一步停下

假设字段来自两个函数参数 `%a`、`%b`，而不是 Dense 属性。此时无法创建一个 ArrayAttr 把任意运行时 Value 装进去：Attribute 是编译期对象，不是 SSA 边的容器。因此需要另一个真正接收 Value 操作数的构造操作；现有 `struct_constant` 并不能代替它。

之后有两条可能的设计方向。若结构只用于局部打包/取字段，可以重写 `access(pack(a,b),0)` 为 a，逐步消除整个结构；若结构跨越无法消除的函数边界，就要定义低层表示，例如将参数展开为多项，或构造某种包含描述符的聚合。二者都需要与调用和返回约定一致。

例如将 `f(Struct<A,B>)` 变成 `f(A,B)`，不能只改函数签名。每个 call 都要提供两个参数；函数内 access 要替换为相应块参数；若返回结构体，返回值及用户也要协调。第 11 章的 SignatureConversion 提供描述这种映射的工具，却不会替你决定字段语义、所有权和 ABI。

对于带 MemRef 的字段，还要考虑它们引用的存储由谁拥有、什么时候释放。释放结构体包装不意味着所有字段缓冲区都归它所有。这些正是本地常量消除策略所避免的工程问题，而不是 MLIR 自动替我们完成的隐藏步骤。

## 24.9 观察与练习

用已有 LLVM 18 Toy 第 7 章编译器观察三个阶段：

```sh
"${MLIR_BIN}/toyc-ch7" struct-transpose.toy -emit=mlir 2> struct-raw.mlir
"${MLIR_BIN}/toyc-ch7" struct-transpose.toy -emit=mlir -opt 2> struct-opt.mlir
"${MLIR_BIN}/toyc-ch7" struct-transpose.toy -emit=jit > struct-result.txt
```

先看 raw 中是否存在结构体和字段访问，再看 opt 是否已经变为普通张量计算，最后核对数值。输出流以本地工具实际行为为准，统一实验脚本同时保存 stdout、stderr，避免空文件被误当成功。实际运行情况见 [验证报告](../review/VALIDATION.md)。

**练习 1：** 一个类型对象按值复制后，是否可以销毁 Context 再使用它？

不可以。复制的是轻量句柄，不是完整独立存储。它仍依赖 Context 管理的对象。

**练习 2：** `struct_access` 输入不是常量，fold 应该报程序错误吗？

不应该。无法常量折叠不是语义非法。应返回无法折叠，保留操作；是否有后续 lowering 是流水线的另一个问题。

**练习 3：** 两个字段类型相同，是否可以任意交换字段？

不可以。字段位置决定访问语义。类型序列看似不变，存入各位置的值和前端名字映射可能改变。

**练习 4：** 已得到 Dense 属性，但 Affine lowering 仍说 shape 未知，优先检查哪里？

检查常量物化后结果类型，以及 ConstantOp 的形状推导接口是否参与。不能仅凭属性中存在 shape，就断言下游从 SSA Type 读取时也会获得它。

## 来源与衔接

- [Toy 第 7 章](../../toy/aiversion/07-custom-types.md)：源语言特性、TypeStorage、递归解析和验证、fold/物化/形状的完整接力。
- [insider 第 3 章](../../insider-compiler/insider-compiler-ch3.md)：类型存储、唯一化、Context；[第 4 章](../../insider-compiler/insider-compiler-ch4.md)的接口机制与[第 6 章](../../insider-compiler/insider-compiler-ch6.md)的折叠机制在这里共同落地。

本章围绕一个特性重排上述机制，补充名字解析、两棵树的递归验证和嵌套常量手算。下一章转向另一种自定义方言设计：[Triton 如何把线程布局纳入 MLIR](25-triton.md)。

---

[全书目录](../README.md) · [上一章](../part5-targets/23-tosa-shape-sparse.md) · [下一章](25-triton.md)
