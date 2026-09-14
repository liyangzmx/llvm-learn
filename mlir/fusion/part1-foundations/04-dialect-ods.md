# 第 4 章 定义方言与操作：让 AST 变成可验证的 IR

前两章认识了内存模型与类型，现在从使用者转到定义者。目标不是立刻写完整语言，而是理解一个操作从 `.td` 声明，到 C++ 构建，再到文本解析和验证的完整通路。我们用 Toy 的常量、转置与变量声明串联这些阶段。

## 4.1 方言名称为什么不够

文本可以写出 `"toy.transpose"`，但这个名字本身不告诉框架：它必须有几个输入？结果是什么类型？是否读写内存？转置如何推断形状？成熟方言将这些规则注册给 Context，优化和验证才能依赖它们。

注册不是执行。`DialectRegistry` 保存可用方言的构造信息，加载使 Context 中出现具体方言实例，方言初始化再登记操作、类型及接口。通用 `mlir-opt` 不会自动认识工程里任意一个 `toy.*`；本教程使用对应章节的 `toyc-chN`，其中实际链接了那一版 Toy 方言。

```mermaid
flowchart TD
  TD["Ops.td：操作声明"] --> G["mlir-tblgen：生成 C++ 声明和定义"]
  G --> CC["C++ 编译与链接：形成 toyc"]
  CC --> D["运行 toyc：加载 ToyDialect"]
  D --> IR["解析或构建 Operation"]
  IR --> V["验证约束和跨字段关系"]
```

上半段在构建编译器时发生，下半段在编译用户程序时发生。改了 `.td` 却运行旧二进制，行为不会改变；手工编辑生成 `.inc` 也会在下次生成时丢失。

## 4.2 一个声明同时服务哪些入口

一个常量有零个 SSA 操作数，一个承载数值的 `value` 属性，一个张量结果。ODS 中 `arguments` 同时容纳 SSA operands 与 attributes，所以“arguments 列表非空”不等于“SSA 输入数量非零”。这是阅读 ConstantOp 声明的第一道门槛。

其次，Builder、Parser、Verifier、Printer 是不同入口。Builder 方便前端用 C++ 构造；Parser 接收文本；Verifier 检查共同不变量；Printer 提供可读表示。必须在 verifier 中保持跨入口一致的规则，不能只在一个方便 builder 中检查，然后默认所有操作都通过它创建。

## 4.3 定义 Toy 方言

方言是具有唯一命名空间的一组操作、类型、属性与接口。Toy 方言可用 C++ 定义，也可用 TableGen 声明。教程采用 ODS（Operation Definition Specification）减少样板代码：

> 代码性质：译编（含中文改写，非逐字源码；未编译或运行验证）。

```tablegen
def Toy_Dialect : Dialect {
  let name = "toy";
  let cppNamespace = "::mlir::toy";
  let summary = "用于分析和优化 Toy 语言的高层方言";
}
```

生成的方言类在 `initialize()` 中注册操作、类型与接口。使用前还要将它装入 `MLIRContext`：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
context.getOrLoadDialect<mlir::toy::ToyDialect>();
```

## 4.4 定义 Toy 操作

以 `toy.constant` 为例：它没有输入，拥有名为 `value` 的稠密元素属性，通常产生有秩张量结果。ODS 实际允许 `F64Tensor`，包括无秩结果；`verify()` 只在结果有秩时检查它与属性形状一致。

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```mlir
%c = "toy.constant"() {
  value = dense<1.0> : tensor<2x3xf64>
} : () -> tensor<2x3xf64>
```

### `Operation` 与 `Op`

`mlir::Operation` 是通用、无类型的底层容器；`toy::ConstantOp` 这类 `Op` 是轻量、值语义的类型化包装器，提供生成的访问器、构造器与验证逻辑。常见用法：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
Operation *raw = ...;
if (auto constant = dyn_cast<toy::ConstantOp>(raw)) {
  DenseElementsAttr value = constant.getValue();
}
```

### 用 ODS 声明操作

下方是用于说明属性、结果和 verifier 的简化定义。实际 Ch2 的结果没有 `$output` 名字，使用 `hasCustomAssemblyFormat = 1`；完整定义见 [Ops.td](/opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td)。

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def ConstantOp : Toy_Op<"constant", [Pure]> {
  let summary = "constant operation";
  let arguments = (ins F64ElementsAttr:$value);
  let results = (outs F64Tensor:$output);
  let hasVerifier = 1;
}
```

ODS 可以声明：

- 操作数、结果、属性及其类型约束；
- `Pure`、`Terminator` 等 Trait；
- 自动生成的文档；
- 自定义 verifier、builder、parser/printer；
- 自定义汇编格式。

生成声明的命令形式为：

```bash
${TOY_BUILD}/bin/mlir-tblgen -gen-op-decls \
  /opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td \
  -I /opt/llvm-project/mlir/include
```

CMake 通常会自动执行 TableGen，手动命令主要用于理解和调试。

### 参数、结果和验证

约束能自动生成基本验证；语义关系仍需自定义 verifier。例如常量的 `value` 形状必须与结果张量形状一致。验证失败时应在对应操作或位置发出诊断。

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/Dialect.cpp:145)

```c++
mlir::LogicalResult ConstantOp::verify() {
  // If the return type of the constant is not an unranked tensor, the shape
  // must match the shape of the attribute holding the data.
  auto resultType = llvm::dyn_cast<mlir::RankedTensorType>(getResult().getType());
  if (!resultType)
    return success();

  // Check that the rank of the attribute type matches the rank of the constant
  // result type.
  auto attrType = llvm::cast<mlir::RankedTensorType>(getValue().getType());
  if (attrType.getRank() != resultType.getRank()) {
    return emitOpError("return type must match the one of the attached value "
                       "attribute: ")
           << attrType.getRank() << " != " << resultType.getRank();
  }

  // Check that each of the dimensions match between the two types.
  for (int dim = 0, dimE = attrType.getRank(); dim < dimE; ++dim) {
    if (attrType.getShape()[dim] != resultType.getShape()[dim]) {
      return emitOpError(
                 "return type shape mismatches its attribute at dimension ")
             << dim << ": " << attrType.getShape()[dim]
             << " != " << resultType.getShape()[dim];
    }
  }
  return mlir::success();
}
```

本实现允许 unranked 结果。ODS 验证元素类型等基本约束，`verify()` 再逐维比较有秩结果和属性类型；二者共同定义合法性，而不是只靠一段自定义检查。

### Builder

Builder 把创建操作所需的 `OperationState` 封装成易用接口。本地常量 builder 支持显式结果类型、从 `DenseElementsAttr` 推导类型、从 `double` 构造零秩 `tensor<f64>`。最后一种没有自动广播到任意形状。

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/Dialect.cpp:110)

```c++
void ConstantOp::build(mlir::OpBuilder &builder, mlir::OperationState &state,
                       double value) {
  auto dataType = RankedTensorType::get({}, builder.getF64Type());
  auto dataAttribute = DenseElementsAttr::get(dataType, value);
  ConstantOp::build(builder, state, dataType, dataAttribute);
}
```

这里的空维度列表 `{}` 构造 **零秩** `RankedTensorType`；这是 `tensor<f64>`，与“秩未知”的 `tensor<*xf64>` 不同。

### 自定义汇编格式

通用形式对调试可靠但冗长。ODS 的 `assemblyFormat` 或手写 parser/printer 可给注册操作定义紧凑形式。下例的 ConstantOp 在本地使用手写形式：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```mlir
%c = toy.constant dense<[1.0, 2.0]> : tensor<2xf64>
```

只要 parser 与 printer 对称，紧凑形式与通用形式都能 round-trip。

本地常量采用手写 parser/printer：

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/Dialect.cpp:124)

```c++
mlir::ParseResult ConstantOp::parse(mlir::OpAsmParser &parser,
                                    mlir::OperationState &result) {
  mlir::DenseElementsAttr value;
  if (parser.parseOptionalAttrDict(result.attributes) ||
      parser.parseAttribute(value, "value", result.attributes))
    return failure();

  result.addTypes(value.getType());
  return success();
}
```

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/Dialect.cpp:137)

```c++
void ConstantOp::print(mlir::OpAsmPrinter &printer) {
  printer << " ";
  printer.printOptionalAttrDict((*this)->getAttrs(), /*elidedAttrs=*/{"value"});
  printer << getValue();
}
```

parser 从带类型的属性获得结果类型，printer 打印属性时自然带出类型，且从可选字典中排除 `value` 避免重复。`ParseResult` 在布尔上下文中 **true 表示失败**，所以多个 `parse*` 调用用 `||` 短路连接。

`toy.print` 则使用声明格式：`` $input attr-dict `:` type($input) ``。变量 `$input` 对应 ODS 命名操作数；`attr-dict`、`type` 是指令；反引号内的冒号是字面标点。原文先演示手写 print parser，再收敛到这个声明式实现；本地代码采用后者。

### 生成文件如何接到 C++

[include/toy/CMakeLists.txt](/opt/llvm-project/mlir/examples/toy/Ch2/include/toy/CMakeLists.txt) 从同一 `Ops.td` 生成 `Ops.h.inc`、`Ops.cpp.inc`、`Dialect.h.inc`、`Dialect.cpp.inc`。`Dialect.h` 在 `GET_OP_CLASSES` 控制下包含类声明；`Dialect.cpp` 用 `GET_OP_LIST` 展开注册列表，再包含生成的方法定义。构建目录中的 `.inc` 是产物，修改源定义应编辑 `.td`。

手写继承 `mlir::Op<ConcreteOp, Traits...>` 也能定义操作：第一个模板参数是自身，这是 CRTP；Trait 可注入操作数数量检查和访问器。ODS 把相同信息生成成 C++，无需为每个操作手写重复框架。`Operation*` 和类型化 `Op` 指向同一底层操作；拷贝 Op 包装器不会克隆 IR。

### ODS 基类、文档与 builder 的连接

原文还展示了所有 Toy 操作共用的 TableGen 基类。本地定义是：

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/include/toy/Ops.td](/opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td:33)

```tablegen
class Toy_Op<string mnemonic, list<Trait> traits = []> :
    Op<Toy_Dialect, mnemonic, traits>;
```

`Toy_Op<"constant", [Pure]>` 把方言、助记名和 traits 传给通用 `Op`。这与 C++ 的 CRTP 基类不是同一个语法层：前者由 TableGen 处理，后者是生成/手写 C++ 类的实现机制。

ODS 的 `summary` 是简短摘要，`description` 是可包含 Markdown 的完整语义说明。它们能生成方言文档，但**说明文字不会变成 verifier**。例如“输入形状应相同”若只写在 description 中，并不自动产生比较两输入 shape 的代码；必须由类型约束、trait 或手写 verifier 实施。

下面是围绕 ConstantOp 文档字段的中文译编示例，不替换实际 Ops.td 定义：

> 代码性质：译编（含中文改写，非逐字源码；未编译或运行验证）。

```tablegen
let summary = "常量操作";
let description = [{
  将字面量转换为 SSA 值；数据保存在 value 属性中。
}];
```

本地 ConstantOp 的自定义 builders 列表如下：

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/include/toy/Ops.td](/opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td:74)

```tablegen
  let builders = [
    // Build a constant with a given constant tensor value.
    OpBuilder<(ins "DenseElementsAttr":$value), [{
      build($_builder, $_state, value.getType(), value);
    }]>,

    // Build a constant with a given constant floating-point value.
    OpBuilder<(ins "double":$value)>
  ];
```

第一个 builder 的函数体直接在 ODS 中定义，复用属性的 Type；第二个只声明 double 重载，由前面的 Dialect.cpp 摘录实现。两者都是向 OperationState 填入信息，不是“调用 builder 就自动验证任意 IR”。自动约束检查与 `hasVerifier = 1` 对应的手写检查仍是另一条职责。

除了前面的 `-gen-op-decls`，可以只打印生成结果来理解各层产物：

```bash
"${TOY_BUILD}/bin/mlir-tblgen" -gen-dialect-decls /opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td -I /opt/llvm-project/mlir/include
"${TOY_BUILD}/bin/mlir-tblgen" -gen-op-defs /opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td -I /opt/llvm-project/mlir/include
"${TOY_BUILD}/bin/mlir-tblgen" -gen-op-doc /opt/llvm-project/mlir/examples/toy/Ch2/include/toy/Ops.td -I /opt/llvm-project/mlir/include
```

三者分别生成方言声明、操作实现和操作文档。生产构建仍由 CMake 管理依赖，不能因为这些命令能输出 C++ 就跳过生成头文件与链接步骤。

原文手写 ConstantOp 全类和手写 PrintOp parser/printer 是逐步引入 ODS 的教学替代方案；本地分别采用 ODS 生成类和 Print 的声明式格式。本文保留职责解释与实际实现，不把原文的历史替代类/旧访问器当作当前源码再复制一遍。本章学习和实验不要求再打开另一份教程。

## 4.5 用一个变量声明追踪生成过程

完整 Toy 输入如下，可保存为 `$TOY_LAB/declaration.toy`：

```toy
def main() {
  var a<2,3> = [1,2,3,4,5,6];
  var b = transpose(a);
  print(b);
}
```

Parser 读出一维字面量的六个数，同时记录 a 的显式声明形状 `[2,3]`。MLIRGen 先为字面量生成 `tensor<6xf64>` 常量，再用 reshape 表达声明要求的 2×3，最后把源名字 a 绑定到 reshape 结果。转置读取 a 的 Value，初始结果仍是无秩；这一章尚未运行形状推断。

由此可以预测：IR 中不会有一条“创建名字 a”的机器变量命令，却会有 constant → reshape → transpose → print 的依赖链。声明形状不是对字面量数据偷偷重排；reshape 与 transpose 是两个不同操作。

```bash
"$TOY_BUILD/bin/toyc-ch2" "$TOY_LAB/declaration.toy" \
  -emit=mlir 2> "$TOY_LAB/declaration.mlir"
"$TOY_BUILD/bin/toyc-ch2" "$TOY_LAB/declaration.mlir" \
  -emit=mlir -mlir-print-op-generic 2> "$TOY_LAB/declaration-generic.mlir"
```

确认每条命令成功且无诊断再输入下一阶段。通用打印应让你看见常量 `value` 属性与操作输入/输出类型；它不会执行形状推断。

### 一次声明的生成路径

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/MLIRGen.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/MLIRGen.cpp:379)

```c++
  mlir::Value mlirGen(VarDeclExprAST &vardecl) {
    auto *init = vardecl.getInitVal();
    if (!init) {
      emitError(loc(vardecl.loc()),
                "missing initializer in variable declaration");
      return nullptr;
    }

    mlir::Value value = mlirGen(*init);
    if (!value)
      return nullptr;

    // We have the initializer value, but in case the variable was declared
    // with specific shape, we emit a "reshape" operation. It will get
    // optimized out later as needed.
    if (!vardecl.getType().shape.empty()) {
      value = builder.create<ReshapeOp>(loc(vardecl.loc()),
                                        getType(vardecl.getType()), value);
    }

    // Register the value in the symbol table.
    if (failed(declare(vardecl.getName(), value)))
      return nullptr;
    return value;
  }
```

`mlirGen(*init)` 递归生成初始化器，取得 SSA Value。显式 shape 不为空时，生成器再创建 ReshapeOp，并把变量 value 改成 reshape 的结果。最后 declare 只登记“源变量名 → 最终 Value”；它本身不是一条 Toy 操作。

例如 `var b<2,3> = [1,2,3,4,5,6];` 依次得到一维常量、二维 reshape、名字绑定。即使输入本来已经是 2×3，代码也会先生成 reshape；“它是多余的”由后续规范化判断，不能要求 Parser 或 declare 替优化器完成工作。

### 加号和乘号从哪里变成操作名

以下是同文件二元表达式生成器中的分派部分；lhs/rhs 已由前面的递归调用生成：

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch2/mlir/MLIRGen.cpp](/opt/llvm-project/mlir/examples/toy/Ch2/mlir/MLIRGen.cpp:204)

```c++
    switch (binop.getOp()) {
    case '+':
      return builder.create<AddOp>(location, lhs, rhs);
    case '*':
      return builder.create<MulOp>(location, lhs, rhs);
    }

    emitError(location, "invalid binary operator '") << binop.getOp() << "'";
    return nullptr;
  }
```

`builder.create<AddOp>` 返回类型化操作包装器，它的单个结果可转换成 Value 供递归调用者使用。这里没有逐元素 C++ for 循环：此时创建的是“将来要执行一次张量加法”的 IR，而不是计算张量数据。减法没有 case，解释了“Parser 认识 -”与“编译器支持减法”之间的差距。

## 4.6 手工追踪一次 MLIRGen

考虑：

```toy
def f(a) {
  var t = transpose(a);
  return t * t;
}
```

生成 prototype 时，a 被设成 `tensor<*xf64>`。创建 entry block 后，将源名 a 对应到第一个 Block argument。生成 t 的初始化器时，先查 a，不产生新操作，再创建初始无秩的 TransposeOp；变量表中 t 指向其结果。生成乘法时两次查 t，得到同一 Value，于是 MulOp 有两个相同 operands。ReturnOp 使用 MulOp 结果；最后生成器把函数签名改成有一个无秩张量结果。

> 代码性质：来源教材的示意；原资料记录其完整片段通过 LLVM 18.1.8 解析。本章新增实验的验证另记。

```mlir
toy.func @f(%arg0: tensor<*xf64>) -> tensor<*xf64> {
  %0 = toy.transpose(%arg0 : tensor<*xf64>) to tensor<*xf64>
  %1 = toy.mul %0, %0 : tensor<*xf64>
  toy.return %1 : tensor<*xf64>
}
```

这是按生成器行为重建的示意，省略 loc。Ch2 没有形状推断，即使调用点后来传入 2×3，也不会在本章自动把这个函数体专门化。

### 模块符号与局部变量不是同一张表

局部变量名字由 MLIRGen 的 ScopedHashTable 解析，结果是 Value。函数 callee 则保存在 SymbolRefAttr 中，引用 Module 里的符号操作。`@f` 与 `%arg0` 的语法差异反映了两种不同引用机制：符号引用不等于一个函数指针 SSA operand。

### 函数边界与 IsolatedFromAbove

`IsolatedFromAbove` 限制函数体不能隐式捕获外层 SSA Value。显式参数使函数输入清晰，也让函数级 pass 能独立处理其 Region。可引用模块符号并不意味着允许跨函数直接偷用另一个函数的 `%0`，二者是不同通道。

## 4.7 验证成功的边界

解析成功只说明文本结构被接受，验证成功说明已登记的不变量得到满足，round-trip 说明打印结果仍可恢复。这三者不证明所有语言错误都被发现，更不证明生成程序的数值正确。

Toy 是教学工程，其错误传播存在局限：原资料记录 `print(missing)` 会诊断未知变量，但某些 Ch2 路径仍可能返回成功退出码。做负例实验时同时检查 stderr 与退出状态，不能把“退出码 0”当作数学正确性证书。

自定义格式能省略可推导类型信息，使文本更简洁，但不能省略无法恢复的语义。设计 printer 时可做一次往返检查：自定义格式 → 内存对象 → 通用格式 → 内存对象；若结果类型或属性丢失，问题在表示或构建入口，不应交给优化器猜回来。

## 4.8 练习与解析

**1. ODS 的 description 写了“输入同形状”，是否自动验证？** 不会。需要类型约束、trait 或手写 verifier 实际实现关系；描述文本用于文档。

**2. `%a` 对应 constant 还是 reshape？** 在本例显式形状声明中，对应 reshape 的结果，因为名字登记发生在 reshape 创建之后。

**3. 为什么常量 builder 可以由属性推导结果类型，transpose builder 仍返回无秩？** 两个操作实现提供的信息不同。前者的属性已有完整形状，后者在这一教学阶段把推断职责留给后续 pass；“能推导”与“本阶段实现了推导”不同。

**4. 改成 `var a = [1,2,3,4,5,6]` 会发生什么？** 不再因声明形状而插入 reshape，a 是秩 1 张量；不能期待后续转置凭空恢复 2×3。前端已经改变了程序形状语义。

## 4.9 从 OperationState 到 Operation：创建究竟发生在哪一步

ODS 生成的 `build` 常使初学者以为它直接返回完整操作。但本地 `OpBuilder::create<OpTy>` 的基本职责可以展开成四步，以下为机制伪代码，不是可独立编译实现：

```text
1. 创建 OperationState：先确定位置与注册操作名。
2. 调用 OpTy::build：将结果类型、operands、attributes、regions 等填入 state。
3. 调用底层 create(state)：按数量分配并构造 Operation，放到插入点。
4. 构造 OpTy 轻量包装器：引用刚才的 Operation。
```

第 2 步准备材料，第 3 步才建实际 IR。Builder 重载从 DenseElementsAttr 推导结果类型，是在完善材料；它并没有替代第 3 步，也不意味着第 4 步做了一次操作克隆。

为什么需要中间的 state？因为不同操作有不同数量的结果、操作数、后继和 Region。创建时先收集完整数量与内容，底层才能安排正确存储，而不必为每一种操作写完全不同的分配入口。

### 多个结果为什么不会让 sizeof(Operation) 改变

考虑两个操作：一个有零个结果，另一个有八个结果。C++ 的 `sizeof(Operation)` 本身不会因为实例不同而改变，但一次操作分配还包括变长的结果与尾部数据，所以总分配量不同。

```mermaid
flowchart LR
  R["前置结果存储：随结果数变化"] --> O["Operation 本体：固定字段"]
  O --> T["尾部数据：operands、regions、successors、properties 等"]
  P["Operation 指针"] --> O
```

这张图只表示本基准的存储组织，不是跨平台字节偏移或 ABI 保证。尤其 Operation 指针指向本体，不一定等于整个分配块的起点；不能把它当成自行 malloc 后可以任意 free 的裸对象。使用 MLIR 提供的擦除和所有权接口维护结构及生命周期。

这与类型存储不同：Type 通常用 get 查询不可变唯一化对象，Operation 用 create 建立可独立修改的 IR 节点。两次给同样 operands 调用 create，通常得到两个不同操作；是否合并是 CSE 等后续优化的工作。

## 4.10 看起来像类型转换的 dyn_cast，其实只是换观察接口

在上一节第 4 步，`dyn_cast<SomeOp>(operation)` 不会把一种运算改写为另一种运算。它检查现有操作是否符合目标操作类别，成功后返回引用同一底层节点的包装器，失败则返回空包装器。

本地具体 Op 类不是把 Operation 类继承成一个大对象。它通过轻量状态持有 Operation 指针，LLVM 的可定制 cast 机制依据注册信息、TypeID 与相应 `classof` 判断类别；不能按标准 C++ `dynamic_cast` 的继承对象模型逐字理解。

把变量 `opA` 的包装器复制到 `opB`，两者仍指向同一节点。通过一个包装器修改属性，另一个也会看到；擦除底层节点后，两者都不能继续使用。想要独立节点应做实际克隆或创建，并正确映射 operands/regions，而不是复制句柄变量。

一个简单自检是：复制包装器后，模块操作数会增加吗？不会。真正克隆操作并插入 Block 后，才多出一个节点。它的 operands 可以仍引用原输入，但它产生新的结果 Value；消费者要不要改用新结果，还需显式安排。

## 4.11 一个 Value 的两个 use 为什么可能来自同一操作

Toy 生成 `t * t` 时，两次变量查询拿到同一个 Value；MulOp 有两个操作数槽位，它们都指向 t。于是 t 有两个 use，但就这两条边而言只有一个不同的使用者操作。

可把它写成关系表：

| 操作数槽位 | 指向的定义 |
|---|---|
| mul 的 lhs | transpose 的结果 t |
| mul 的 rhs | 同一个 transpose 的结果 t |

这一区别影响后续重写。需要判断“只被使用一次”时，应数 use，而不能只数不同用户；替换 t 的全部 uses 时，左右两个槽位都应更新。反过来，仅修改 lhs 并没有替换整条 Value 的全部使用。

MLIR 用操作数对象连接定义与使用，便于追踪这些边。第 7 章的 rewriter 不仅删节点，还必须通知驱动这些边发生变化，否则新的匹配机会可能遗漏。这里先掌握一个事实：同一条文本里的重复变量引用，也在 IR 中形成两次独立的使用关系。

本节补齐 insider 第 3 章 §3.3.2 的创建、存储和 cast 路径，并把它与 Toy 的变量查找、逐元素乘法连起来；具体前置/尾部布局数值无需背诵。

## 4.12 来源与衔接

采用 [Toy 生成基础 MLIR](../../toy/aiversion/02-first-mlir.md) 的 ODS、构建器与 MLIRGen 代码，结合 [insider 第 3 章](../../insider-compiler/insider-compiler-ch3.md) 的方言/注册/操作定义模型。重排为声明→生成→注册→构建→验证，补入非方阵变量声明的完整依赖推导。

---

[全书目录](../README.md) · [上一章](03-types-attributes.md) · [下一章](05-interfaces.md)
