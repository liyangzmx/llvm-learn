# 第 5 章 约束、Trait 与 Interface：把方言知识交给通用算法

现在已经能生成一个操作，但通用算法仍不知道怎样处理它。要删除无用转置，需要知道它能否安全删除；要推断形状，需要知道输入和输出的关系；要内联调用，需要知道参数、函数体与返回值在哪里。本章把这些问题分别放到约束、Trait 和 Interface 上。

## 5.1 从一个新操作的需求倒推机制

假设准备加入一个纯粹的逐元素一元运算 `toy.neg`。这是设计练习，不是声称现有 Toy 已实现该操作。我们希望输入是 f64 张量，结果与输入同形状，结果无使用时可删除，并能被现有形状推断 pass 处理。

第一条是局部输入条件，可以用类型约束；第二条是输入结果间的不变量，使用相应 trait 或 verifier；第三条需要准确表达副作用与可推测执行等性质，不能只因为名字像数学函数就默认纯；第四条需要一个可调用的推断方法，适合接口。

| 问题 | 机制 | 通用调用者得到什么 |
|---|---|---|
| 这个输入是 f64 tensor 吗？ | 类型约束/谓词 | 真或假及诊断 |
| 操作是不是终结操作、是否隔离外层 SSA？ | Trait | 可重用性质、验证或实现 |
| 怎样得到调用的 callee？ | CallOpInterface | 可查询与更新的方法协议 |
| 给定输入，怎样计算结果形状？ | ShapeInference 接口 | 操作提供的具体算法 |

它们都可能出现在 ODS 的列表中，不能根据写法位置判定作用。Trait 也可提供方法实现，Interface 也可有默认实现；应看它们向使用者承诺的契约。

## 5.2 谓词不是 C++ 编译时检查

ODS 中写 `CPred<"$_self.isF32()">`，TableGen 在构建编译器时生成 C++ 检查表达式，真正拿一个 IR Type 进行判断通常发生在编译用户程序的 verifier 路径。被检查的 IR 还没出现时，C++ 编译器不可能替你验证所有未来输入。

`Constraint` 在谓词之外附加可读描述，使错误信息能说“需要 32 位浮点类型”。组合约束也要按逻辑读：两个输入各自限定 F16/F32，与每个输入允许 F16 或 F32 不是同一个条件。前者不接受 lhs=F32、rhs=F16，后者可能接受。

### 类型约束的定义与实现

在 MLIR 中，对每一种类型进行验证时，都会在 TD 中定义相应的类。例如，若要验证类型是否为 `Float16Type`，TD 会定义 `F16` 的类型约束，如来源清单 4-2 所示。

**来源清单 4-2 F16 类型约束的 TD 描述**

```tablegen
class Constraint<Pred pred, string desc = ""> {
  // 谓词，用于描述约束条件
  Pred predicate = pred;
  // 具体描述信息
  string summary = desc;
}
// 类型约束类
class TypeConstraint<Pred predicate, string summary = "",
                     string cppClassNameParam = "::mlir::Type"> :
    Constraint<predicate, summary> {
  // 对应的 C++ 类型类名；未知时使用基类 ::mlir::Type
  string cppClassName = cppClassNameParam;
}
// 类型的约束，在 TD 中用 Type 表示（节选）
class Type<Pred condition, string descr = "",
           string cppClassName = "::mlir::Type"> :
    TypeConstraint<condition, descr, cppClassName> {
  string description = "";
  string builderCall = ""; // 构造 C++ 中类型对象的表达式
}
class BuildableType<code builder> {
  code builderCall = builder;
}
// 在 TD 中可用的浮点约束记录类，以 F 开头，后跟数字
class F<int width>
    : Type<CPred<"$_self.isF" # width # "()">,
           width # "-bit float", "::mlir::FloatType">,
      BuildableType<"$_builder.getF" # width # "Type()"> {
  int bitwidth = width;
}
// F16 示例
def F16 : F<16>;
```

使用 `mlir-tblgen` 工具对来源清单 4-2 进行处理，展开 `F16` 对应的完整记录，如来源清单 4-3 所示。

**来源清单 4-3 F16 对应的完整记录**

```tablegen
// F16 的记录（节选；匿名记录编号随输入变化）
def F16 { /* Constraint TypeConstraint Type BuildableType F，继承记录信息 */
  Pred predicate = anonymous_35;                    // 谓词对应的记录
  string summary = "16-bit float";                 // 简单描述
  string cppClassName = "::mlir::FloatType";         // C++ 类名
  string description = "";                         // 描述信息
  string builderCall = "$_builder.getF16Type()";    // 类型对象构造表达式
  int bitwidth = 16;                               // 浮点数位宽
}
// F16 的谓词
def anonymous_35 {
  // 该谓词用于判断当前类型是否为 16 位浮点数类型
  string predExpr = "($_self.isF16())";
}
```

再如，`MyOperation` 操作可直接应用 `F16`、`F32`、`F64` 等类型约束。`MyOperation` 具有 `arguments` 和 `results` 字段，分别代表 `MyOperation` 的输入与输出。`MyOperation` 操作的示例代码如来源清单 4-4 所示。

**来源清单 4-4 MyOperation 操作的示例代码**

```tablegen
// 在 MyDialect 中定义操作 MyOperation
def MyOperation : MyDialect_Op<"MyOperation", [Pure]> {
  // 操作数有两个，分别是 lhs 和 rhs，类型约束分别为 F16 和 F32
  let arguments = (ins F16:$lhs, F32:$rhs);
  // 操作的返回值，类型约束为 F64
  let results = (outs F64:$result);
}
```

`arguments` 字段表明 `MyOperation` 操作拥有两个参数，分别为 `lhs` 和 `rhs`，它们的类型约束分别是 `F16` 和 `F32`[^ch4-float]；`results` 字段表示 `MyOperation` 的输出变量为 `result`，类型约束为 `F64`。

[^ch4-float]: `F16` 和 `F32` 是 MLIR 社区定义的浮点数类型约束，其记录中的 `cppClassName` 为 `::mlir::FloatType`，位宽分别为 16 位和 32 位；具体 C++ 类型分别为 `Float16Type` 和 `Float32Type`。

### 验证机制的生成与执行

利用 `mlir-tblgen` 工具对来源清单 4-4 进行处理，生成包含操作声明、访问器和验证入口的 C++ 代码。

`MyOperation` 对应的 C++ 代码包含两个函数：`verifyInvariants()` 和 `verifyInvariantsImpl()`。函数 `verifyInvariantsImpl()` 负责对输入、输出类型进行验证[^ch4-verification]，验证规则源自 TD 的定义。`F16`、`F32`、`F64` 等类型的验证规则依据字段 `predExpr` 生成相应代码，如来源清单 4-3 中 `F16` 类型谓词的字段 `predExpr` 在生成代码时，会将其中的 `$_self` 替换为 `MyOperation` 中对应参数的类型。例如，针对 `F16` 和 `F32` 的验证规则生成的代码如来源清单 4-5 所示。

**来源清单 4-5 针对 F16 和 F32 的验证规则生成的代码（校订）**

```cpp
static ::mlir::LogicalResult
__mlir_ods_local_type_constraint_MyOperationOps0(
    ::mlir::Operation *op, ::mlir::Type type,
    ::llvm::StringRef valueKind, unsigned valueIndex) {
  // lhs 的类型必须为 F16。
  if (!type.isF16()) {
    return op->emitOpError(valueKind) << " #" << valueIndex
        << " must be 16-bit float, but got " << type;
  }
  return ::mlir::success();
}

static ::mlir::LogicalResult
__mlir_ods_local_type_constraint_MyOperationOps1(
    ::mlir::Operation *op, ::mlir::Type type,
    ::llvm::StringRef valueKind, unsigned valueIndex) {
  // rhs 的类型必须为 F32。
  if (!type.isF32()) {
    return op->emitOpError(valueKind) << " #" << valueIndex
        << " must be 32-bit float, but got " << type;
  }
  return ::mlir::success();
}
```

> 校订注：原书在这里生成一个 `type.isF16() || type.isF32()` 检查，这与来源清单 4-4 的两个独立约束不符。这样的析取检查对应 `AnyTypeOf<[F16, F32]>`，并不能保证 `lhs` 是 `F16`、`rhs` 是 `F32`。正文改为各自检查，`F64` 结果另有相应检查；自动生成函数名的后缀由输入文件和约束顺序决定。

验证规则所对应的代码会在 `MyOperation` 类中的 `verifyInvariantsImpl()` 函数中被调用。

在构建操作对象之后，可以对该对象进行验证。具体而言，调用 `mlir::verify()`、解析器的验证流程或 Pass 管线验证流程时，会进入注册操作的 `verifyInvariants` 验证链，最终执行具体的类型验证逻辑，也就是来源清单 4-5 中相应的局部类型约束函数，以保证 `MyOperation` 对象的输入和输出均为合法类型。

> 校订注：普通 `OpBuilder::create` / `Operation::create` 不会无条件立即调用完整 verifier。原书“创建操作对象后会调用”的表述已修正。

除了 `mlir-tblgen` 工具自动生成的类型、属性、区域、后继等信息的验证之外，MLIR 框架还支持开发者自定义验证函数。只需在操作定义中设置 `let hasVerifier = 1`，`mlir-tblgen` 工具便会生成 `verify()` 函数的声明，函数的具体实现则需要开发者来完成。这与上一章 Builder、Parser、Verifier 的职责划分相呼应。

> **注意**：谓词和编译器中类型系统的异同点有哪些？类型系统的主要功能可以归纳为以下 4 点：①正确性，通过类型检查技术检测和避免运行时错误；②优化，将有效信息传递给编译器，方便进行优化；③抽象，提供抽象能力，让开发者能够关注高层业务设计；④可读性，通过明确类型，提高代码的可读性。


[^ch4-verification]: 验证内容不仅涵盖输入、输出类型，还涉及区域个数、后继基本块信息、属性以及谓词特质信息。

## 5.3 Trait 的承诺必须与实现一致

`IsolatedFromAbove` 约束区域不隐式捕获外层 SSA 值，使函数式边界清楚；`IsTerminator` 告诉结构验证与控制流处理这个操作结束一个块。`SameOperandsAndResultType` 之类关系可以复用验证和类型推导能力，但不能代替任意语义证明。

Pure 的教学价值在双重转置中最清楚：替换外层结果后，内层结果可能无人使用。若内层操作有打印日志这样的可观察效果，仍不能删除。因此“结果不用”只是一个条件，“删除不改变行为”才是最终要求。错误声明 Pure 会使通用优化合法地依据错误契约产生错误程序。

优化框架相信方言作者提供的语义信息。给操作增加 trait 或 interface 不是消除报错的装饰，而是扩大框架可执行变换的许可。

## 5.4 接口为何能避免为每个方言重写算法

假设我们要给 Toy、另一个张量 DSL 和一个图计算方言都实现内联。复制三套图克隆、参数替换、符号查找和清理代码，会让每次修 bug 都必须同步三处。接口把稳定的结构操作放入公共算法，把可变的语言规则留给方言。

通用算法需要知道“callee 的 Region 在哪里”“调用的实参有哪些”“返回值如何替换”“这次跨区域移动是否合法”。这些问题与具体名字无关。`toy.generic_call` 实现 CallOpInterface 后，框架按能力访问它，而不是比较字符串 `toy.generic_call`。

```mermaid
flowchart TB
  I[通用 Inliner] --> D[DialectInlinerInterface]
  I --> C[CallOpInterface]
  I --> F[Callable / Function 接口]
  D --> T[Toy 合法性与转换钩子]
  C --> G[GenericCallOp: callee 和实参]
  F --> B[FuncOp: 函数体 Region]
```

### Trait 与 Interface 的精确区别

两者都可能出现在 ODS traits 列表中，因此“写在同一个列表”不意味着它们功能相同。Trait 常表示可重用的结构性质或实现；接口定义可供外部查询和调用的方法协议。例如 `Pure` 帮助回答死操作是否可安全清理，`ShapeInference` 则提供真正会被调用的 `inferShapes()`。

接口的方法可以由生成器声明，也可以有默认实现。`DeclareOpInterfaceMethods` 让操作类明确声明需要实现的方法。若接口登记了但实现没有按契约推进类型精度，通用算法依然可能产生坏结果；接口只是机制，不自动证明实现正确。

## 5.5 从能力查询到具体方法：一次分派

下面是接口消费方的示意，不是完整 Pass：

```cpp
if (auto shape = dyn_cast<ShapeInference>(op)) {
  shape.inferShapes();
} else {
  op->emitError("operation has no shape inference interface");
}
```

首先检查 op 所属的注册操作是否提供这个接口；成功后得到接口包装器；调用方法时由对应操作的实现执行公式。这里并不需要 `if name == toy.transpose` 分支，新增支持接口的操作后，消费方可以保持不变。

生成框架把“方法集合是什么”与“具体操作怎样实现方法”连接起来。操作接口在不同操作间分派，方言接口则在方言层提供策略，例如内联是否合法、跨调用类型如何连接。无法修改某个已有操作定义时，还可以通过外部接口模型等扩展机制提供能力，但必须在消费前正确登记；只有定义类而没注册不会生效。

### 声明操作接口

> 代码性质：译编（含中文改写，非逐字源码；未编译或运行验证）。

```tablegen
def ShapeInferenceOpInterface : OpInterface<"ShapeInference"> {
  let description = [{根据已知输入推断并设置操作的结果形状。}];
  let methods = [
    InterfaceMethod<"Infer result shapes", "void", "inferShapes">
  ];
}
```

需要参与推断的操作附加 `DeclareOpInterfaceMethods<ShapeInferenceOpInterface>`，并实现方法。例如逐元素乘法的输出形状与输入相同：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
void MulOp::inferShapes() {
  getResult().setType(getLhs().getType());
}
```

转置实现反转整个维度列表，二维时就是交换两维；cast 实现把输入类型单向赋给结果。Add/Mul 也只把左输入类型赋给结果，没有在 `inferShapes()` 中验证两输入形状一致。

## 5.6 一次接口接入的验收推导

为设计中的 `toy.neg` 写出输入 `tensor<2x3xf64>`、初始无秩结果。把它放进形状 pass：就绪检查发现输入已有秩；接口查询成功；方法把结果设为相同类型。现在问三个相互独立的问题：结果类型是否推进？元素数值语义是否仍是取负？所有使用者是否接受更精确类型？只有都成立，接入才正确。

再换输入 `tensor<?x3xf64>`。接口可保留动态第一维，得到相同类型，但后续 Toy 静态循环 lowering 可能仍不能处理。接口成功不等于整个后端成功。

## 5.7 练习与解析

**1. 为了让死代码消失，给打印操作加 Pure 行不行？** 不行。打印是可观察效果，声明必须描述实际语义，不能迎合想要的优化结果。

**2. 操作实现了 inferShapes，为什么 dyn_cast 仍失败？** 普通 C++ 同名方法不等于接口登记。检查 ODS 声明、生成类、方言注册，以及是否运行了正确章节的二进制。

**3. 通用接口是否保证实现正确？** 不保证。它保证访问协议；若方法返回错误形状，框架仍可能继续。应同时有验证和正负例实验。

**4. 返回非零元素的操作能按输入形状推断固定输出长度吗？** 通常不能。输出长度依赖数据内容，除非数据已知，否则应保留动态信息或选择其他表示，不能伪造静态长度。

## 5.8 接口包装器怎样找到真正的操作方法

前面用 `dyn_cast<ShapeInference>(op)` 隐去了一个值得拆开的过程：通用算法手里只有 Operation 指针，为什么最终能调用 TransposeOp 的 `inferShapes()`，而不是 MulOp 的实现？

先把“当前数据”和“如何处理数据”分开。Operation 保存这次运算的 operands、results、属性等；注册元数据保存这个操作类别支持哪些接口及其模型。接口包装器把当前 Operation 与查到的模型连接起来，调用时同时传递二者。

```mermaid
flowchart TD
  O["当前 Operation：本次 transpose 的输入与结果"] --> Q["按操作注册信息查询 ShapeInference 模型"]
  Q --> W["接口包装器：Operation + Concept 引用"]
  W --> P["Concept 中的函数入口"]
  P --> M["Model 将 Operation 包装成 TransposeOp"]
  M --> I["TransposeOp.inferShapes：读取输入并更新结果类型"]
```

`Concept` 在这里描述接口的调用入口集合；`Model<ConcreteOp>` 是转发到具体操作方法的实现。不要把这里的 Concept 与 C++20 用于模板约束的 `concept` 关键字混为一谈，也不要以为 Model 会自动推导业务公式。若转置的维度反转方法未实现，生成转发层并不会替你补出来。

接口包装器不拥有一份新操作，也不负责独占释放模型。两个包装器可以引用同一 Operation；多个同类操作可以使用相同接口模型，但每次调用传入的是各自不同的 Operation。因此一个 ShapeInference 实现能处理不同形状的转置，而不必为每个 2×3、4×1 输入另注册模型。

这套操作接口采用生成的函数指针分派，不是要求每个具体 Op 对象都继承一个传统虚函数接口。不过不能反过来说“MLIR 不允许虚函数”：方言层的 DialectInlinerInterface 就有不同的实现组织。

## 5.9 方法声明、默认实现和固定方法体分别解决什么问题

在 ODS 中附加接口后，还要确定实际方法来自哪里。假设接口有方法 `inferShapes`：

1. **操作自行实现**：模型转发到该操作的方法，需要有正确声明和定义。`DeclareOpInterfaceMethods` 解决其中的声明生成，不负责写推断公式。
2. **接口提供默认实现**：表达很多操作可复用的行为，具体操作可以按框架约定覆盖它。默认实现不适合的操作不能为了少写代码强行继承错误语义。
3. **接口提供固定模型方法体**：调用由接口定义给出的模型逻辑处理，不等于声明一个等待具体操作覆盖的方法。这与默认实现的扩展点不同。

`DeclareOpInterfaceMethods<SomeInterface, ["methodName"]>` 的方法列表可用来要求为需要覆盖默认实现的方法生成声明；它不是“额外产生一套重载函数”。阅读生成文件时，要找最终转发调用哪个类的哪个方法，而不是只看方法名出现过几次。

这些区别可以用一个反例记住：一个默认实现规定结果与输入形状相同，逐元素取负可复用；转置改变维度顺序，必须提供合适逻辑。只要同样实现了接口，并不意味着两个操作应使用同一个公式。

## 5.10 外部模型使扩展可组合，但不会自动装进每个 Context

现在设某个上游操作没有直接在定义中实现项目所需接口，项目又不希望修改它的原始 `.td`。外部模型可以把接口实现与操作定义分开，注册到对应操作元数据中，让通用调用者照常按接口工作。

需要完成的链条是：定义模型类 → 提供方法 → 将模型附加到目标操作 → 在消费者运行的 Context 中兑现注册。只在某个 C++ 文件定义一个 ExternalModel 类，却没有执行附加或注册扩展，不会改变接口查询结果。

如果工具 A 安装了这份扩展，工具 B 没安装，同一份 IR 在 A 中可以参与该接口驱动的变换，在 B 中则可能缺少能力。这不矛盾：文本 IR 记录操作与数据，不会把任意项目 C++ 实现序列化进文件。

方言还可以提供操作接口的 fallback。它与“方法有默认返回值”不是一回事：fallback 仍需一个真实模型，仍须针对操作满足契约；不能因名称里有 fallback 就理解为“没有实现也会正确运行”。

### 三个问题检查一次失败的接口调用

遇到接口查询失败，先问目标操作是否确实有该模型，其次问注册是否进入当前 Context，最后问当前工具是否链接了实现。若查询成功却结果不正确，则转向方法契约、输入前置条件和算法，不要继续添加重复注册来掩盖业务错误。

本节对应 insider 第 4 章 §4.3.2 的 Concept/Model、声明生成、默认实现与外部模型，并把它们落回 Toy 的形状调用。接口工作原理是一个数据与实现的连接问题，不需要先背完整模板继承链。

## 5.11 来源与衔接

采用 [insider 第 4 章 §4.1–4.3](../../insider-compiler/insider-compiler-ch4.md) 的约束与接口机制，结合 [Toy 接口与形状](../../toy/aiversion/04-interfaces-and-shapes.md) 的能力分派。补入新操作需求→机制选择→验收的完整推理，以及声明错误导致不合法优化的反例。

---

[全书目录](../README.md) · [上一章](04-dialect-ods.md) · [下一章](../part2-transformations/06-pass-analysis.md)
