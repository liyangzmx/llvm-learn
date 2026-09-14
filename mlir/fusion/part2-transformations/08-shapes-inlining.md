# 第 8 章 内联与形状推断：让已知信息沿 SSA 传播

现在我们已有局部重写，却仍可能无法生成静态循环：某个函数体的参数是无秩张量，调用者才知道它是 2×3。直接在函数内寻找循环上界不会成功。本章说明信息怎样穿过调用边界，并手工执行 Toy 的形状工作表。

## 8.1 问题不在公式，而在公式的输入在哪里

考虑完整 Toy 程序，保存为 `$TOY_LAB/shapes.toy`：

```toy
def square_transpose(a) {
  var b = transpose(a);
  return b * b;
}
def main() {
  var a<2,3> = [1,2,3,4,5,6];
  print(square_transpose(a));
}
```

这里星号是逐元素乘法。调用者的 a 已知 2×3，函数定义中的 a 初始是 `tensor<*xf64>`。形状公式很简单：transpose 反转维度，mul 保持形状。但没有输入维度，公式也不能凭空得出 3×2。

一般编译器可做跨过程分析、克隆专门化函数或保留动态形状。Toy 选择教学上直接的路线：内联，把函数体复制到有具体实参的上下文，再做函数内传播。这是实现选择，不能推广为 MLIR 必须先内联所有函数。

```mermaid
flowchart LR
  C["调用点：实参 2×3"] --> I["内联：建立实参到形参映射"]
  I --> S["形状传播：2×3 → 3×2 → 3×2"]
  S --> R["规范化与 CSE：清理 cast、合并重复计算"]
  R --> L["后续 lowering：可读取静态循环边界"]
```

## 8.2 内联绝不是粘贴函数正文

callee 的局部值属于原函数；复制后必须建立新的 Value 映射，调用点的结果 uses 必须改为克隆计算的返回值。尤其不能原样留下 callee 的 return，否则它会错误地终结 caller。

实参有秩、形参无秩时，两边类型也不完全一致。Toy 用 cast 显式连接这一静态信息边界，它不改元素排列，不进行 f64 到 f32 的数值转换，也不等于 reshape。

## 8.3 为通用 Inliner 提供能力

### 方言接口

`DialectInlinerInterface` 回答“某次调用/某个 Region/某个操作是否允许内联”，并处理被内联的 terminator。Toy 没有复杂控制流，均可返回允许；`toy.return` 的操作数用来替换原调用结果。

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch4/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/Dialect.cpp:48)

```c++
struct ToyInlinerInterface : public DialectInlinerInterface {
  using DialectInlinerInterface::DialectInlinerInterface;

  //===--------------------------------------------------------------------===//
  // Analysis Hooks
  //===--------------------------------------------------------------------===//

  /// All call operations within toy can be inlined.
  bool isLegalToInline(Operation *call, Operation *callable,
                       bool wouldBeCloned) const final {
    return true;
  }

  /// All operations within toy can be inlined.
  bool isLegalToInline(Operation *, Region *, bool, IRMapping &) const final {
    return true;
  }

  // All functions within toy can be inlined.
  bool isLegalToInline(Region *, Region *, bool, IRMapping &) const final {
    return true;
  }

  //===--------------------------------------------------------------------===//
  // Transformation Hooks
  //===--------------------------------------------------------------------===//

  /// Handle the given inlined terminator(toy.return) by replacing it with a new
  /// operation as necessary.
  void handleTerminator(Operation *op, ValueRange valuesToRepl) const final {
    // Only "toy.return" needs to be handled here.
    auto returnOp = cast<ReturnOp>(op);

    // Replace the values directly with the return operands.
    assert(returnOp.getNumOperands() == valuesToRepl.size());
    for (const auto &it : llvm::enumerate(returnOp.getOperands()))
      valuesToRepl[it.index()].replaceAllUsesWith(it.value());
  }

  /// Attempts to materialize a conversion for a type mismatch between a call
  /// from this dialect, and a callable region. This method should generate an
  /// operation that takes 'input' as the only operand, and produces a single
  /// result of 'resultType'. If a conversion can not be generated, nullptr
  /// should be returned.
  Operation *materializeCallConversion(OpBuilder &builder, Value input,
                                       Type resultType,
                                       Location conversionLoc) const final {
    return builder.create<CastOp>(conversionLoc, resultType, input);
  }
};
```

接口在 `ToyDialect::initialize()` 中注册。除 `main` 外的函数还应设为 `private`，通用 inliner 才能删除已无用户的定义。

### 调用相关的操作接口

Inliner 还要知道哪个操作是函数、哪个是调用：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
include "mlir/Interfaces/CallInterfaces.td"

def FuncOp : Toy_Op<"func",
    [FunctionOpInterface, IsolatedFromAbove]> { /* ... */ }

def GenericCallOp : Toy_Op<"generic_call",
    [DeclareOpInterfaceMethods<CallOpInterface>]> { /* ... */ }
```

`FuncOp` 提供 callable Region；`GenericCallOp` 提供 callee 符号和实参范围。通用 pass 不必认识 `toy.func` 的内部实现。

#### 调用者和被调用者分别提供什么

`CallOpInterface` 描述调用者：callee 是谁、实参有哪些、怎样修改它们。`CallableOpInterface` 描述被调用者：函数体 Region 在哪里以及参数/结果信息。本地 FuncOp 声明的是 `FunctionOpInterface`，而 [FunctionInterfaces.td](/opt/llvm-project/mlir/include/mlir/Interfaces/FunctionInterfaces.td:24) 让它依赖 `CallableOpInterface`；不是把两套互不相关的调用算法并列运行。

本地 FuncOp 的 ODS 额外声明提供 `getArgumentTypes()`、`getResultTypes()` 和 `getCallableRegion()`，最后一个返回 `&getBody()`。GenericCallOp 的四个接口方法则直接连接属性和操作数：

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch4/mlir/Dialect.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/Dialect.cpp:330)

```c++
CallInterfaceCallable GenericCallOp::getCallableForCallee() {
  return (*this)->getAttrOfType<SymbolRefAttr>("callee");
}

/// Set the callee for the generic call operation, this is required by the call
/// interface.
void GenericCallOp::setCalleeFromCallable(CallInterfaceCallable callee) {
  (*this)->setAttr("callee", callee.get<SymbolRefAttr>());
}

/// Get the argument operands to the called function, this is required by the
/// call interface.
Operation::operand_range GenericCallOp::getArgOperands() { return getInputs(); }

/// Get the argument operands to the called function as a mutable range, this is
/// required by the call interface.
MutableOperandRange GenericCallOp::getArgOperandsMutable() {
  return getInputsMutable();
}
```

callee 是 SymbolRefAttr，描述对模块符号的引用；实参是 SSA operands，二者不是一回事。`getArgOperandsMutable()` 提供可变范围供通用变换更新实参，不要求算法理解 Toy 的命名访问器。只会查询 callee 而不能设置它、只会读参数而不能暴露更新接口，都不足以复现本地完整的 CallOpInterface 实现。

### 处理调用边界的类型差异

实参可能是 `tensor<2x3xf64>`，形参却是 `tensor<*xf64>`。即使两者语义兼容，内联仍需显式转换。Toy 增加 `toy.cast`：它只改变静态形状信息，不改变元素。

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def CastOp : Toy_Op<"cast", [
    DeclareOpInterfaceMethods<CastOpInterface>,
    DeclareOpInterfaceMethods<ShapeInferenceOpInterface>,
    Pure,
    SameOperandsAndResultShape
  ]> {
  let arguments = (ins F64Tensor:$input);
  let results = (outs F64Tensor:$output);
  let assemblyFormat = "$input attr-dict `:` type($input) `to` type($output)";
}
```

`areCastCompatible` 检查输入输出都是元素类型相同的张量；若两边都有秩，形状还必须相同。`materializeCallConversion` 在需要时创建 cast。最后把通用 inliner pass 加入流水线：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
pm.addPass(mlir::createInlinerPass());
```

## 8.4 把一次内联画成值映射

考虑 f 的入口参数 `%arg`，调用者传入 `%a`。内联不是简单把函数正文字符串贴到调用点，因为 callee 中 SSA Value 的身份必须被映射到 caller。一个概念上的映射表如下：

| Callee 中的 Value | Caller 中的对应 Value |
|---|---|
| `%arg` | `%a` 或插入的 cast 结果 |
| callee 的 transpose 结果 | 克隆后的 transpose 结果 |
| return 的操作数 | 取代 call 结果的 Value |

`IRMapping` 协助维护这种对应关系。若一个函数有多次调用，每次内联都得到自己的局部映射，之后 CSE 才可能合并等价子表达式。这与“生成一个缓存的专门化函数供多次调用复用”是两种不同实现。

### 为什么需要处理 return

callee 的 `toy.return` 结束的是 callee 的函数体。移入 main 后，直接保留它会提前终结 main，且破坏调用结果的 use-def。`handleTerminator` 取得 ReturnOp 的 operands，逐个替换原 call 结果的 uses。随后内联框架处理不再需要的调用/返回结构。

### 为什么非 main 函数设为 private

“当前模块里没有调用”并不等于“外部不会调用”。私有可见性明确说明函数不是对外接口，才允许把没有使用的函数定义清掉。`main` 保持入口；后续 FuncOpLowering 只接受 main，所以这一步既影响优化，又关系到下一阶段能否完成。

## 8.5 Cast 连接的是静态类型信息

调用者知道实参为 2×3，泛型函数只承诺输入是 f64 张量。显式 cast 将类型边界表达在 IR 中：

```text
实际 Value 的类型：tensor<2x3xf64>
        ↓ toy.cast
泛型函数入口期望：tensor<*xf64>
        ↓ 内联与形状传播
函数体中的结果重新变为有秩类型
```

这个 cast 不重排元素、不分配新 buffer，也不是把 f64 转成 f32。它和 reshape 不同：reshape 改变张量的形状含义，而 cast 只是改变已知形状信息，在本地两边有秩时还要求类型完全一致。

`CastOp::inferShapes()` 直接把输入类型赋给输出，表明传播方向是输入→结果。之后恒等 cast 可被折叠/规范化。教学代码可以这样做，因为其形状流和操作集合很受限；复杂的函数边界、动态维与控制流需要更完整的类型一致性处理。

## 8.6 把工作表逐步算完

内联后取出一条概念上的数据链；这是用于追踪的 IR 关系示意，不声称每个内部 cast 都会出现在 Pass 边界打印中：

```text
constant A : tensor<2x3xf64>
  → cast : tensor<*xf64>
  → transpose : tensor<*xf64>
  → mul(同一个 transpose 结果, 同一个 transpose 结果) : tensor<*xf64>
```

设工作集合为 `{cast, transpose, mul}`。每一步重新检查输入是否就绪：

| 轮次 | 尚未处理 | 就绪判断 | 执行动作 |
|---|---|---|---|
| 0 | cast、transpose、mul | cast 输入有秩；其他仍依赖无秩 | 选 cast |
| 1 | transpose、mul | cast 结果已变 2×3 | transpose 结果设 3×2 |
| 2 | mul | 两个操作数都指向 3×2 结果 | mul 结果设 3×2 |
| 3 | 空 | 不再需要推断 | 成功结束 |

工作集合不是数学公式本身。驱动负责何时调用，接口负责怎样推断；把两者分开，新增保形状操作时无需重写整个遍历算法。

本地容器是 SmallPtrSet，不保证按源码顺序枚举。即使第一轮先检查 mul，发现输入未就绪也应继续找 cast；若一轮找不到任何就绪项且仍有残项，才进入失败路径。不能把“遇到第一个暂时无秩输入”理解为立刻失败。

### worklist 每轮如何向前推进

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch4/mlir/ShapeInferencePass.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/ShapeInferencePass.cpp:72)

```c++
    while (!opWorklist.empty()) {
      // Find the next operation ready for inference, that is an operation
      // with all operands already resolved (non-generic).
      auto nextop = llvm::find_if(opWorklist, allOperandsInferred);
      if (nextop == opWorklist.end())
        break;

      Operation *op = *nextop;
      opWorklist.erase(op);

      // Ask the operation to infer its output shapes.
      LLVM_DEBUG(llvm::dbgs() << "Inferring shape for: " << *op << "\n");
      if (auto shapeOp = dyn_cast<ShapeInference>(op)) {
        shapeOp.inferShapes();
      } else {
        op->emitError("unable to infer shape of operation without shape "
                      "inference interface");
        return signalPassFailure();
      }
    }
```

逐次解释这段循环：

1. find_if 扫描集合，寻找所有操作数均为 RankedTensorType 的操作；它不是“取源码中排在第一的操作”。
2. 找不到就 break。break 后还有单独的残项检查，所以“停止循环”不等于 pass 成功。
3. 找到后先 erase，再调用 ShapeInference 接口。接口返回 void，本轮不会重新把它放入集合以反复求解。
4. 没有接口是另一种明确失败；有接口但实现不正确，也不能依靠这个循环自动补救。

这里没有重写 tensor 数值，setType 更新的是 SSA 结果携带的静态类型信息。正确实现必须保证新类型与运算语义一致。

## 8.7 与本地 pass 的逐项核对

本地 worklist 是 `SmallPtrSet<Operation*, 16>`，不是按源码顺序排队。每轮扫描寻找输入都有秩的操作，先移出集合，再调用接口。若找不到就绪操作却还有残项，发出 `Shape inference failed`；如果操作就绪却缺少接口，发出另一条明确错误。

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch4/mlir/ShapeInferencePass.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/ShapeInferencePass.cpp:103)

```c++
  static bool allOperandsInferred(Operation *op) {
    return llvm::all_of(op->getOperandTypes(), [](Type operandType) {
      return llvm::isa<RankedTensorType>(operandType);
    });
  }
```

> 代码性质：来源教材的源码摘录，保留其源码定位；不是独立可编译工程，本次未重新编译这些 C++ 片段。

[源码：Ch4/mlir/ShapeInferencePass.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/ShapeInferencePass.cpp:111)

```c++
  static bool returnsDynamicShape(Operation *op) {
    return llvm::any_of(op->getResultTypes(), [](Type resultType) {
      return !llvm::isa<RankedTensorType>(resultType);
    });
  }
```

`RankedTensorType` 包括 `tensor<?x3xf64>`。因此这里的函数名和注释中的“动态形状”比实际判定更宽泛：实现解决的是 Toy 示例中无秩到有秩的传播，没有求解任意动态维度。接口方法返回 void，驱动移除操作后不再检查是否真的得到了更精确类型，正确性依赖操作实现。

`CastOp::areCastCompatible` 允许至少一边无秩；若两边都有秩，要求类型完全一致。这比“所有兼容动态维都能 cast”更严格。`SameOperandsAndResultShape` 与手写检查一起构成约束，不能只按操作名解释行为。

[Ch4/toyc.cpp](/opt/llvm-project/mlir/examples/toy/Ch4/toyc.cpp:124) 仅在 `if (enableOpt)` 中构造并运行这条流水线；因此 Ch4 不加 `-opt` 时不会做内联与形状推断。开启后，显式顺序是 Module Inliner，然后 `toy.func` 上 ShapeInference → Canonicalizer → CSE。Inliner 内部可能做简化，但驱动并没有在 ShapeInference 前另外加入一个 Canonicalizer。

残留“跨过程专门化”注释的是 [ShapeInferencePass.cpp 的文件头](/opt/llvm-project/mlir/examples/toy/Ch4/mlir/ShapeInferencePass.cpp:9)，不是 toyc.cpp；同一文件的类说明和实际实现都是函数内处理。Ch5/Ch6 请求 lowering 时即使不加 `-opt` 也运行必要准备阶段，是后续驱动的行为，不应倒推到 Ch4。

[shape_inference.mlir](/opt/llvm-project/mlir/test/Examples/Toy/Ch4/shape_inference.mlir) 同时检查私有 multiply_transpose 定义与 `tensor<*xf64>` 消失。CSE 负责合并等价常量/转置等公共子表达式；因此最后 `%mul` 两个输入可以指向同一个转置结果。

## 8.8 传播结果长什么样

下面是计算关系对应的完整 Toy IR 示例；只展示最终形状，不保留内联前的函数和 cast。它可交给 toyc-ch4 解析，语义目标是打印 `[[1,16],[4,25],[9,36]]`，本章不以解析成功替代后端数值执行。

```mlir
module {
  toy.func @main() {
    %a = toy.constant dense<[[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]]> : tensor<2x3xf64>
    %b = toy.transpose(%a : tensor<2x3xf64>) to tensor<3x2xf64>
    %c = toy.mul %b, %b : tensor<3x2xf64>
    toy.print %c : tensor<3x2xf64>
    toy.return
  }
}
```

转换前 `toy.generic_call` 结果看似同样只有一个张量，但尚未展开；转换后每一步具体计算都在 main 中，工作表能沿 SSA 访问其输入。只把 call 的输出类型改成 3×2，并没有完成同一件事。

### 先验证 -opt 是否真正启用了流水线

```bash
test -x "$TOY_BUILD/bin/toyc-ch4"
test -x "$TOY_BUILD/bin/FileCheck"
"$TOY_BUILD/bin/toyc-ch4" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch4/shape_inference.mlir \
  -emit=mlir 2> "$TOY_LAB/ch4-no-opt.mlir"
"$TOY_BUILD/bin/toyc-ch4" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch4/shape_inference.mlir \
  -emit=mlir -opt 2> "$TOY_LAB/ch4-opt.mlir"
rg -n 'toy.generic_call|toy.cast|tensor<\*xf64>|toy.func private' "$TOY_LAB/ch4-no-opt.mlir"
sed -n '1,45p' "$TOY_LAB/ch4-opt.mlir"
```

第一份保留泛型函数、调用和无秩类型；第二份应收敛为 main 中的具体张量计算。若准备观察形状推断却漏加 -opt，驱动就不会运行这条流水线；应先检查命令，再排查接口注册。

### 查看每个 pass 后的 IR，而不是把日志再次当输入

```bash
"$TOY_BUILD/bin/toyc-ch4" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch4/shape_inference.mlir \
  -emit=mlir -opt -mlir-disable-threading -mlir-print-ir-after-all \
  2> "$TOY_LAB/ch4-passes.log"
rg -n 'IR Dump|toy.generic_call|toy.cast|tensor<' "$TOY_LAB/ch4-passes.log"
```

按阶段观察：调用是否展开、形状信息是否沿值传播、cast 是否简化、重复常量/转置是否合并。Inliner 本身可能做简化，因此**某个 cast 未出现在可见 dump 中，不代表它从未被创建**。这些日志在 pass 边界打印，不是对每个内部重写事件都做记录。

日志带有多份 IR 与标题，不能把 ch4-passes.log 直接作为下一次 -x=mlir 的输入；要重用最终模块，使用上一小节没有追踪标志的输出。

## 8.9 这份算法的边界要逐条读出来

第一，`RankedTensorType` 包含动态尺寸的 `tensor<?x3xf64>`。工作表解决无秩到有秩传播，不是求出所有动态维度。后续静态循环生成仍可能拒绝它。

第二，Mul 的教学实现把左输入类型赋给结果，没有完整验证左右形状兼容。如果左边 3×2、右边 2×3 都已有秩，驱动会认为输入就绪；这不证明逐元素乘法合法。推断、验证、转换前置条件应分开检查。

第三，接口返回 void，当前驱动移除操作后不会再次确认结果确已推进。如果新接口实现什么都不做，集合可以变空但 IR 仍无秩。这说明驱动依赖接口契约，不能把集合清空当作独立数学证明。

第四，递归、需要跨过程汇合的信息和依赖运行时数据的输出尺寸，不由这套简单算法解决。生产编译器需要更完整的不动点分析或动态表示。这里应掌握的是“信息从何处来、沿什么边流、何时就绪、失败说明什么”。

## 8.10 练习与解析

**1. 将形状推断放内联前，哪里卡住？** 泛型函数参数仍无秩，transpose 不能就绪，mul 也无法推进。调用点具体形状尚未成为这个函数体中的显式输入信息。

**2. 无操作数、无秩结果操作是否永不就绪？** 相反，空集合的 all_of 为真，它会立刻被选中，因此必须提供能从自身属性等信息推断的接口，否则明确失败。

**3. dump 中没看到 cast，能推断 inliner 从未创建它吗？** 不能。Pass 边界日志不是内部逐操作追踪，inliner 可能已做简化。

**4. 多次调用同一个函数会共享一份专门化函数吗？** 本教学路线主要是逐调用克隆并映射；之后可能由 CSE 合并重复计算。它没有建立按形状签名缓存的专门化函数体系。

结构、扩展契约和变换组织已经连接起来，还需要放到多个调用上下文和失败情形中检查，才能明确这条教学路径的边界。

## 8.11 两个不同形状的调用，为何不能只修改原函数签名

前面只有一个调用点，容易误以为“看到实参 2×3，就把原函数参数类型改成 2×3”也能完成形状推断。现在给同一个函数传入两种形状，就能看出这种做法的问题。

以下是完整 Toy 实验输入，可保存为 `$TOY_LAB/two-shapes.toy`：

```toy
def trans(a) {
  return transpose(a);
}
def main() {
  var a = [[1,2,3],[4,5,6]];
  var b = [[7],[8],[9],[10]];
  print(trans(a));
  print(trans(b));
}
```

a 是 2×3，b 是 4×1；同一个 trans 定义只承诺参数为 f64 张量。第一调用结果应为 3×2，第二调用结果应为 1×4。若把原函数参数全局改为 2×3，第二调用就不再符合这个签名；若改成 4×1，第一调用又不符合。

Toy 内联的办法是为每个调用建立自己的值映射：

| 原函数中的角色 | 第一次调用中的映射 | 第二次调用中的映射 |
|---|---|---|
| 形参 a | main 的 2×3 实参及需要的类型桥 | main 的 4×1 实参及需要的类型桥 |
| transpose 的结果 | 第一份克隆结果，最终 3×2 | 第二份克隆结果，最终 1×4 |
| return 操作数 | 替换第一 call 的结果 uses | 替换第二 call 的结果 uses |

两个克隆结果是不同 Value，类型信息沿各自输入传播。它们没有抢着修改同一个函数参数，也没有要求原函数缓存两种特化签名。之后若计算确实等价，CSE 可以另行判断；这里不同形状的两条链显然不能仅按“来自同一函数”合并。

这个例子还解释了为什么 `IRMapping` 按 Value 身份工作，而不按打印名字工作。两份克隆都可能在某个中间打印里叫 `%0`，或被重编号；名字可以改变，第一次调用绑定哪个实参、第二次绑定哪个实参不能改变。

### 先预测输出，再看形状日志

第一次转置应是三行 `[1,4]`、`[2,5]`、`[3,6]`；第二次是单行 `[7,8,9,10]`。本节实验先检查优化后的 IR 有两种正确结果形状，并且 call 和无秩类型消失：

```bash
"$TOY_BUILD/bin/toyc-ch4" "$TOY_LAB/two-shapes.toy" \
  -emit=mlir -opt 2> "$TOY_LAB/two-shapes.mlir"
```

这条命令只进行编译和 IR 观察，并没有执行 printf；不能把预测的矩阵数值写成这条命令的运行输出。若需要数值运行，必须走后面的 JIT 路径并单独记录证据。

## 8.12 Worklist 卡住时，先分清三种不同的缺口

工作表的失败至少可以来自三类情况，它们需要不同修复。

**没有就绪输入。** 原函数的无秩参数没被调用点信息替换，或者某条依赖链没有已知起点。这时所有候选的输入都未达到有秩要求；新增一个空的接口方法不会创造输入信息。先检查内联或边界分析是否完成。

**输入就绪，但操作没有接口。** 比如新增一个保形状运算，ODS 和 Builder 都能创建它，但没接入 ShapeInference。工作表已知道何时处理它，却不知道怎样处理。应实现并登记接口，而不是把它从工作表里忽略。

**接口被调用，却没有完成承诺。** 当前教学接口返回 void，驱动移除候选后没有再验证结果已推进。如果方法忘记设置类型，集合可能清空，而后续 lowering 仍看到无秩。这类错误应查接口实现或增加相应验证，不能根据工作表大小为零就断言形状推断正确。

可以把排错分成两条时间线：一条记录“候选何时移除”，另一条记录“结果类型何时改变”。正确执行时二者按接口契约配合；出现偏差，就能定位到调度还是公式实现。

## 8.13 类型精度变强后，使用者为什么仍要满足约束

把某个结果从无秩设为 `tensor<3x2xf64>`，并不自动修改所有使用者对类型的要求。Toy 的受限形状流允许这些更新配合 cast 和后续清理，但一般函数签名、分支参数、区域结果和其他操作的约束仍需要一致。

例如一个使用者明确要求 2×3 输入，上游却推成 3×2。如果这是转置的正确结果，应修复错误的使用者契约或程序，不应让 shape pass 为了“类型对齐”改回 2×3。推断是在恢复真实事实，不能成为任意修改事实的手段。

再看逐元素乘法：左右输入已有秩，只说明算法具备尝试推断的材料，不证明形状相等。当前 Toy Mul 的方法复制左类型，不能凭返回了 3×2 就断定右输入也为 3×2。验证负责相容性，推断负责计算可得信息，下游转换再检查自己能支持什么；三个责任应各自保留。

本节对应 Toy 接口与形状章节的值映射、工作表及实现边界，结合 insider 第 4、5 章把多调用上下文与接口/Pass 契约接起来。

## 8.14 来源与衔接

采用 [Toy 接口与形状](../../toy/aiversion/04-interfaces-and-shapes.md) 的完整内联钩子、Cast 和工作表实现，结合 [insider 第 4、5 章](../../insider-compiler/insider-compiler-ch4.md) 的接口及 Pass 分工。补入 2×3 贯穿程序、逐轮集合状态、最终 IR 和算法失效边界。

---

[全书目录](../README.md) · [上一章](07-rewrite.md) · [下一章](09-generic-optimizations.md)
