# 第 3 章 类型、属性与 Context：静态信息究竟放在哪里

读 `%r = arith.addi %a, %b : i32` 时，%a、%b、%r 是 Value，i32 是 Type。读常量时，数值来自 Attribute。接下来会不断构造、比较、传播类型；若把这些对象混为一谈，看到 `setType` 时就可能误以为编译器正在改张量元素。

## 3.1 用一份张量分开四件事

A 的元素是 `[[1,2,3],[4,5,6]]`，形状是 `[2,3]`，元素类型是 f64。四种相关对象分别承担不同职责：

| 对象 | 承担的事实 | 不承担什么 |
|---|---|---|
| DenseElementsAttr | 编译期已知的六个数和对应张量类型 | 不是可被任意运行时输入替换的 SSA 边 |
| RankedTensorType | 秩为 2，尺寸为 2 和 3，元素为 f64 | 不决定元素当前是哪些数 |
| toy.constant 的结果 Value | 其他操作可以引用的这个张量值 | 不是保存源变量名的符号表 |
| 运行时缓冲区 | 元素最终如何存储、被访问 | 不由高层 tensor 类型单独决定 |

两个数值不同的 2×3 常量可以有完全相同的 Type；两条 constant 即使持有相同 Attribute，也依然是两条操作、两个结果 Value，直到某个合法优化把它们合并。类型共享不等于计算自动共享。

## 3.2 从信息量读张量类型

`tensor<*xf64>` 表示连秩都未知；`tensor<?x3xf64>` 已知有两维，第二维是 3，第一维动态；`tensor<2x3xf64>` 所有维度静态。这三个类型表达编译器掌握的信息不同。`tensor<f64>` 是零秩张量，只含一个标量元素；它并非“没有形状信息”。

转置将 `[2,3]` 反转为 `[3,2]`，将 `[?,3]` 反转为 `[3,?]`，但对 `*` 不能凭空得出秩。后面 Toy 形状 pass 的就绪判断只检查“有秩”，因此不能把有秩与完全静态混同。

SSA tensor 表示值，不能用一条 store 修改“同一个张量值”。MemRef 表示对可变存储的引用，允许经地址写入元素。同样写出 2×3，这两者的程序语义仍不同，不能只通过替换类型文字完成正确 bufferization。

## 3.3 为什么类型是轻量句柄

假设一百万个操作结果都是 i32，若每个结果复制整套“整数、32位、符号性标记”等描述，会造成大量重复。MLIR 把常见不可变类型参数保存在 Context 管理的存储中，Type 只持有轻量引用。

同一个 Context 中，请求相同类型种类和参数时得到共享的唯一化存储。先以 `(IntegerType,32,Signless)` 为键查找，命中则返回句柄；未命中则分配存储、登记再返回。哈希只是快速筛选，完整键相等才决定同一实例。

```mermaid
flowchart LR
  A["get i32：调用点 A"] --> U["同一 Context 的类型唯一化"]
  B["get i32：调用点 B"] --> U
  U --> S["一份 IntegerTypeStorage：32, Signless"]
  C["两个结果的 Type 句柄"] --> S
```

这不是进程全局单例。两个 Context 有独立存储，也有独立方言实例。通常不要把来自不同 Context 的 IR、Type、Attribute 混合构建；即便文本相同，也不能凭外观认为所有权和注册信息可互换。

当形状推断调用 `result.setType(newType)` 时，改的是这个结果引用哪一个类型；不是就地改共享的 `[2,3]` 类型存储，否则其他使用该 Type 的值也会被错误地改成 `[3,2]`。

## 3.4 读懂类型定义到存储的连接

下面选取整数类型这一条纵向路径，保留参数、生成器和存储的对应细节。它帮助你理解后续 Toy 自定义结构类型的机制；第一次可先抓住“参数形成键，存储由 Context 管理，句柄提供访问器”。代码为来源教材按 LLVM 18 校订的删节示例，不是独立 C++ 工程。

### 从记录到 C++ 代码

使用 `mlir-tblgen` 工具从记录中提取信息，生成 C++ 类。整数类型采用自定义 `IntegerTypeStorage` 类，即定义整数类型使用的存储布局，如来源清单 3-4 所示。

**来源清单 3-4 存储类 IntegerTypeStorage**

```cpp
// IntegerType 的存储结构，定义类型参数的内存布局以及唯一化键。
struct IntegerTypeStorage : public TypeStorage {
  IntegerTypeStorage(unsigned width,
                     IntegerType::SignednessSemantics signedness)
      : width(width), signedness(signedness) {}

  // 定义用于哈希唯一化的键类型。
  using KeyTy = std::tuple<unsigned, IntegerType::SignednessSemantics>;
  // 省略 hashKey、operator== 等代码。
  // ...

  static IntegerTypeStorage *construct(TypeStorageAllocator &allocator,
                                       KeyTy key) {
    return new (allocator.allocate<IntegerTypeStorage>())
        IntegerTypeStorage(std::get<0>(key), std::get<1>(key));
  }
  KeyTy getAsKey() const { return KeyTy(width, signedness); }

  // 位宽与符号语义使用位域紧凑存储。
  unsigned width : 30;
  IntegerType::SignednessSemantics signedness : 2;
};
```

原书说明，`IntegerType` 的参数包括整数位宽和符号语义，通过位域可将这两项参数紧凑地放入一个 32 位存储单元，避免分别使用两个 32 位字段。这解释了不使用默认生成存储类的原因；这里所说的 32 位仅指这两个参数的位域，并非包含基类和对齐在内的整个 `IntegerTypeStorage` 对象大小。

`IntegerTypeStorage` 类的主要作用是存储整数类型的参数，使 `IntegerType` 保持为轻量句柄，并将实际参数移至 `IntegerTypeStorage` 中。

`mlir-tblgen` 工具生成的整数类型对应的 C++ 代码如来源清单 3-5 所示。

**来源清单 3-5 integer 类型对应的 C++ 代码**

```cpp
class IntegerType
    : public ::mlir::Type::TypeBase<IntegerType, ::mlir::Type,
                                    detail::IntegerTypeStorage> {
public:
  using Base::Base;
  // 来自 extraClassDeclaration 的枚举及成员函数等省略。
  // ...

  static constexpr ::llvm::StringLiteral name = "builtin.integer";
  // get 获取唯一化类型；getChecked 验证参数，失败时返回空句柄。
  using Base::getChecked;
  static IntegerType get(::mlir::MLIRContext *context, unsigned width,
                         SignednessSemantics signedness = Signless);
  static IntegerType getChecked(
      ::llvm::function_ref<::mlir::InFlightDiagnostic()> emitError,
      ::mlir::MLIRContext *context, unsigned width,
      SignednessSemantics signedness = Signless);

  // 自动生成声明；具体验证实现校验参数是否合法。
  static ::mlir::LogicalResult verify(
      ::llvm::function_ref<::mlir::InFlightDiagnostic()> emitError,
      unsigned width, SignednessSemantics signedness);
  // 自动生成参数访问接口。
  unsigned getWidth() const;
  SignednessSemantics getSignedness() const;
};
```

从来源清单 3-5 中可以看到，类 `IntegerType` 继承自 `TypeBase` 指定的基类。`TypeBase` 的定义如来源清单 3-6 所示。

**来源清单 3-6 基类 TypeBase 的定义**

```cpp
class Type {
public:
  // 辅助类型定义。
  template <typename ConcreteType, typename BaseType, typename StorageType,
            template <typename T> class... Traits>
  using TypeBase = detail::StorageUserBase<
      ConcreteType, BaseType, StorageType, detail::TypeUniquer, Traits...>;

  // Type 层的存储接口类型为 TypeStorage；派生模板再细化存储类型。
  using ImplType = TypeStorage;
  using AbstractTy = AbstractType;

  constexpr Type() = default;
  /* implicit */ Type(const ImplType *impl)
      : impl(const_cast<ImplType *>(impl)) {}
  // ...
protected:
  ImplType *impl{nullptr};
};
```

来源清单 3-6 中的 `TypeBase` 是 `StorageUserBase` 模板特化的别名，其定义如来源清单 3-7 所示。

**来源清单 3-7 基类 StorageUserBase 的定义**

```cpp
template <typename ConcreteT, typename BaseT, typename StorageT,
          typename UniquerT, template <typename T> class... Traits>
class StorageUserBase : public BaseT, public Traits<ConcreteT>... {
public:
  // 供生成的具体类型类使用。
  using Base = StorageUserBase<ConcreteT, BaseT, StorageT, UniquerT, Traits...>;
  // ...

  // 获取已有的唯一化类型，或分配新存储并返回相应类型句柄。
  template <typename... Args>
  static ConcreteT get(MLIRContext *ctx, Args &&...args) {
    assert(succeeded(
        ConcreteT::verify(getDefaultDiagnosticEmitFn(ctx), args...)));
    // UniquerT 是唯一化访问辅助类，不是具体存储类。
    return UniquerT::template get<ConcreteT>(
        ctx, std::forward<Args>(args)...);
  }
  // ...
};
```

至此，读者应能推测出，各具体类中自动生成的 `get()` 函数通常会调用 `StorageUserBase` 类中的 `get()` 函数。某些常用内建类型还设置了快速缓存，以减少通用唯一化查找的开销；通用唯一化机制本身也会避免对同一种参数重复构建存储对象。`IntegerType` 中 `get()` 函数的实现如来源清单 3-8 所示。

**来源清单 3-8 IntegerType 中 get() 函数的实现**

```cpp
IntegerType IntegerType::get(MLIRContext *context, unsigned width,
                             IntegerType::SignednessSemantics signedness) {
  // 首先查询常用整数类型缓存。
  if (auto cached = getCachedIntegerType(width, signedness, context))
    return cached;
  // 调用 StorageUserBase 中的 get()。
  return Base::get(context, width, signedness);
}
```

这里的调用链是具体 Type 的 get → Base::get → TypeUniquer::get；唯一化设施依类型种类和参数键查找或创建存储，返回的仍是轻量句柄。

综上所述，在 MLIR 框架中，为方便管理类型对象，其实现被分为两部分。

1. **类型（Type）**：提供常见的 API。例如，`get()` 函数用于获取类型对象；`getChecked()` 函数用于返回验证通过的类型对象，若验证不通过则返回空对象。
2. **类型存储（TypeStorage）**：无参数类型在同一 context 内只需一份对应存储，可以直接使用基础存储类而无需额外参数字段。对于带参数的类型，需要借助参数加以区分，可以为其设计具体存储类，在存储中保存参数；相同参数共享存储，不同参数使用不同存储。随后，通过类型句柄及其统一 API 访问相应的类型对象。无参数类型也仍有基础存储，并不是完全“不需要类型存储”。

通过上述代码可以得到整数类型在 C++ 中的表示：`IntegerType`。`IntegerType` 类的结构如类型句柄关系图 所示。

```mermaid
flowchart TD
  H["IntegerType：轻量句柄"] --> B["StorageUserBase：get 与类型访问接口"]
  B --> T["Type：保存非拥有 impl 指针"]
  T --> S["IntegerTypeStorage：实际整数参数"]
  C["MLIRContext：拥有唯一化存储"] --> S
```

**类型句柄关系图 IntegerType 类的结构图**

图中的类型层箭头表示访问关系与实现层次；Context 到存储表示所有权。句柄不独占存储，复制 IntegerType 句柄不会复制所有参数。

类型定义完成后，需要将类型注册到方言中，这样注册类型才能被正常构造与使用。

## 3.5 属性不是常量操作的专利

比较操作的 predicate、函数的符号名、调用的 callee、张量编码都可以包含编译期属性。`arith.cmpi slt` 与 `arith.cmpi ult` 可接收相同 i32 操作数，却解释出有符号和无符号比较；仅靠 Type 不足以决定结果语义。i32 是 signless，具体运算决定如何解释位模式。

位置 Location 也是与诊断相关的静态信息。它把错误映射回用户输入；优化生成的新操作应合理继承或合并位置，不能因为机器代码不直接使用它就忽略。

### 特性

在讨论操作的属性时，可以按其语义来源区分固有属性与可丢弃属性。特性（properties）是操作拥有的存储机制，可以承载固有属性，也可以承载其他操作专用数据。

1. **固有属性**：是指操作定义中为确保语义完整性而携带的属性。对于固有属性，操作本身需验证其一致性。以 MLIR 框架中 `arith` 方言的 `cmpi` 操作为例，其汇编格式可示意为：

   ```text
   operation ::= `arith.cmpi` $predicate `,` $lhs `,` $rhs attr-dict `:` type($lhs)
   ```

   在该操作中，`predicate` 是一个固有属性，其取值范围有限，包括 `eq`、`ne`、`slt`、`sle`、`sgt`、`sge`、`ult`、`ule`、`ugt`、`uge`。这些取值决定了具体的比较行为，是 `cmpi` 操作不可或缺的部分，故称为固有属性。
2. **可丢弃属性**：其语义由操作本身以外的机制定义，但必须与操作语义兼容。它们通常采用带方言前缀的属性名，由相应方言验证，例如 `gpu.container_module`。不能仅根据“是否经常使用”或“是否提供额外信息”来判断其类别。

在 MLIR 的演进中，操作可以选择将固有属性移至专属的 properties 存储。采用 properties 后，操作顶层属性字典只保留可丢弃属性，固有数据则由该操作的 properties 保存。尚未采用 properties 的操作，仍可在顶层属性字典中保存固有属性。properties 与 context 中唯一化的 `Attribute` 存储不同，归具体操作拥有，并可转换为属性形式进行通用打印；不能把这一变化归因于“方言是全局唯一、所以固有属性都是全局数据”。

> 校订注：本节按 LLVM 18 已有的 properties 机制修正 Attribute 与 Property 的关系，详见[属性与特性](../../insider-compiler/issues/ch3.md#属性与特性)。

### MLIRContext 为什么必须活得足够久

类型和属性在 Context 内唯一化，句柄可以便宜地拷贝和比较。Context 销毁后，依赖其中类型/属性/方言定义的 IR 不应继续使用。`OwningOpRef<ModuleOp>` 管理模块自身生命周期；它并不把 Context 一并包含在内部。

`OpBuilder` 另有插入点状态。函数开始时设为入口 Block 起始，生成表达式时顺序插入操作；进入另一层 Region 或临时插入全局对象时，应保存并恢复插入点。错误插入点会让一个逻辑上正确的操作出现在不允许的作用域。

## 3.6 生命周期手算

设函数 `makeModule()` 在栈上构造 Context，创建模块后只返回 `OwningOpRef<ModuleOp>`。函数返回时 Context 被销毁，模块虽仍存在，其 Type、Attribute、方言元数据却指向失效存储。拥有模块不等于拥有其 Context。

正确组织是调用方先建立 Context，并使它活得比模块久；模块先销毁，Context 后销毁。Builder 的插入点是另一种状态：临时进入内部 Region 后应恢复，通常用插入点守卫。Context 管共享资源，OwningOpRef 管操作所有权，Builder 管创建位置，这三个职责彼此不能代替。

## 3.7 练习与解析

**1. `%a` 和 `%b` 的 Type 相等，所以它们数值相等？** 错。类型只限制可能的值；i32 可表示许多不同数。CSE 还需比较操作语义、输入、属性及副作用。

**2. 存储 key 只放张量的秩够吗？** 不够。2×3 与 3×2 同为秩 2，但类型不同。若自定义类型漏掉影响身份的参数，唯一化会错误合并不同类型。

**3. 可丢弃属性是否意味着任何 Pass 都可随便删？** 不能如此推断。分类描述语义由谁定义；还需遵守相应方言和操作契约。尤其不能把决定比较方式的 predicate 当成无关注释。

**4. `get` 和 `getChecked` 的区别为何影响诊断？** 前者通常面向调用者已保证合法参数的路径，相关检查可表现为断言；后者提供诊断并返回失败句柄的路径，更适合处理需要报告的无效构造参数。两者都不是用户程序运行时类型检查。

## 3.8 属性自己为什么还会带一个类型

前面把 Type 与 Attribute 分开，但看到 `42 : i32` 时又会遇到新疑问：一个属性为何包含类型？因为“整数 42”还不足以描述完整的位宽语义，IntegerAttr 保存的是某个整数类型下的具体数值，而 IntegerType 保存的是允许哪些数值及位宽等规则。

可以把两类唯一化键并排写出来，以下是概念记法而不是 API 签名：

```text
IntegerType 的键：位宽 32、signless
IntegerAttr 的键：上面的 i32 类型、整数位模式 42
```

`42 : i32` 与 `42 : i64` 不是同一个属性。它们打印的十进制数字相同，但携带的类型不同；需要构建常量操作时，结果类型也可能不同。反过来，两处都用 `42 : i32` 时可以共享属性存储，但两条常量操作及其结果 Value 仍彼此独立。

这给出三层查找：先拿到 Type 句柄，再由 Type 与数值获得 Attribute 句柄，最后由操作承载 Attribute 并产生 Value。不存在“属性已经唯一化，所以常量操作不必创建”的自动跳步。

不是所有属性都必须有这种自身类型。字符串、数组、字典、符号引用等有各自的结构；`TypedAttrInterface` 用于统一访问那些带类型的属性。拿到任意 Attribute 后直接假定可以读出一个数值 Type，会把结构属性和数值属性混为一谈。

### NamedAttribute 与 DictionaryAttr 又多了什么

假设一个操作含有条目 `callee = @f`。`@f` 对应的是符号引用属性，`callee` 是这项属性在操作上的名字；二者组合成命名条目。字典再把多个命名条目组织起来。因此“取名为 callee 的属性”与“从符号引用解析出被调用函数”是两个步骤。

同样，某个 constant 的 `value` 条目承载 DenseElementsAttr。`value` 只是条目名，不是 SSA `%value`，也不是张量在运行时占据的地址。通过名字查到属性后，仍需检查属性类别，再读取其中数据。

把两条操作共同使用的属性想象成不可变说明书更准确：对操作 A 设置一个新属性值，只是使 A 引用新的属性；不会就地改掉共享存储，从而偷偷改变操作 B。若属性对象包含数组参数，构造存储时也要保证参数数据由适当分配器拥有，不能保留指向临时数组的悬空引用。

## 3.9 Dense 常量的形状、元素数和 splat 如何一起读

`dense<4.0> : tensor<2x3xf64>` 不是只有一个元素的张量。它用 splat 形式表示六个位置都为 4.0；逻辑元素数来自类型的维度乘积 `2*3=6`，紧凑的属性表示可以避免在文本中重复写六次。

再看显式六元素 A：数据按逻辑元素顺序组织，形状给出怎样分组。将其从 `[6]` reshape 为 `[2,3]`，逻辑上保持元素顺序和数量；transpose 则按照坐标交换重排关系。即使两者都能在已知常量上计算，所需的属性变换仍不同。

| 输入属性与目标 | 合理的推断 | 仍需检查 |
|---|---|---|
| 六个 f64 元素，目标 2×3 | 元素数量匹配，可表达重塑 | 是否遵循对应操作的 reshape 语义 |
| 六个 f64 元素，目标 2×4 | 元素数不一致 | 应拒绝，不能靠填零修补 |
| splat 4.0，形状 2×3 | 六个元素都为 4.0 | 不应按文本只出现一次就认为 rank 为 0 |

这也是 verifier 需要比较属性信息与结果类型的原因：Builder 可以主动让二者相同，但从通用文本输入仍可能写出互相矛盾的组合。已知常量数据并不会使错误声明自动合法。

## 3.10 properties 改的是存储归属，不是属性语义消失了

前面已经区分固有属性和可丢弃属性。再把这一点放到修改操作的场景：比较操作必须知道 predicate，是相等、带符号小于还是无符号小于。即使某版本将 predicate 放进操作私有 properties，它仍然决定语义，复制或比较操作时仍必须保留它。

旧代码如果只复制“顶层字典里所有条目”，就不能凭此证明复制了新版本操作的全部固有数据。正确做法是使用该操作或框架提供的构造、克隆、properties 访问协议，让固有信息也参与。相反，打印成通用形式时 properties 可表现为可读属性数据，不说明内存中它仍由那个顶层字典存储。

可以自检一个假想克隆：原比较是 `slt`，新比较默认成 `eq`，操作数和结果类型完全一样，是否算相同计算？当然不是。这说明类型一致只是必要条件，properties 与属性中的语义信息同样是优化等价判定的一部分。

这些补充对应 insider 第 3 章 §3.2.1–3.2.3 的定义、文法与存储变化，并把它们连接到 Toy 常量的实际使用。

## 3.11 来源与衔接

采用 [insider 第 3 章 §3.1、§3.2、§3.5](../../insider-compiler/insider-compiler-ch3.md) 的存储与 properties 说明，结合 [Toy 基础 IR §9–10](../../toy/aiversion/02-first-mlir.md) 的 Type/Value 与生命周期解释。补入信息精度比较、唯一化键推演、setType 与共享存储的区别；自定义类型完整闭环留到第 24 章。

---

[全书目录](../README.md) · [上一章](02-ir-model.md) · [下一章](04-dialect-ods.md)
