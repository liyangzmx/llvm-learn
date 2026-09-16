# 第 7 章 从等式到 IR 修改：匹配、重写、fold 与终止

本章沿同一个双重转置例子完成四步：先证明变换保持语义，再把等式映射为 use-def 图，接着实现局部规则，最后解释驱动如何反复调用规则。若跳过前两步直接看 C++，容易误以为 rewriter 是一个“自动证明正确”的删除工具。

## 7.1 先在非方阵上证明，再匹配操作

A 是 2×3，B 是它的转置，C 是 B 的转置。对任意合法 `i∈[0,2)` 与 `j∈[0,3)`，有：

```text
B[j,i] = A[i,j]
C[i,j] = B[j,i]
所以 C[i,j] = A[i,j]
shape(C) = [2,3] = shape(A)
```

元素逐一相同，形状也相同。在 Toy 的不可变张量与纯转置语义下，C 的所有使用可以改为 A。对二维交换如此；Toy 的更一般转置反转整个维度序列，两次反转也恢复原序。

但“C 可替换为 A”尚未证明“B 可删除”。如果另一个 print 使用 B，删除它会丢掉 3×2 转置结果。数学等式描述值等价，删除节点还需检查图中剩余使用和副作用。

## 7.2 用一张使用表决定谁能删除

| Value | 改写前使用者 | 改写后使用者 |
|---|---|---|
| A | 内层 transpose | 内层 transpose、原来使用 C 的操作 |
| B | 外层 transpose、print(B) | print(B) |
| C | print(C) | 不再存在，使用已替换为 A |

因此模式只明确替换外层，内层交给后续死代码判断。匹配到两个节点不代表拥有删除两个节点的权力；SSA 图允许共享定义。

## 7.3 用 C++ 消除双重转置

目标恒等式：

```text
transpose(transpose(x)) → x
```

对应 IR：

> 代码性质：来源教材的示意；原资料记录其完整片段通过 LLVM 18.1.8 解析。本章新增实验的验证另记。

```mlir
toy.func @transpose_transpose(%arg0: tensor<*xf64>) -> tensor<*xf64> {
  %0 = toy.transpose(%arg0 : tensor<*xf64>) to tensor<*xf64>
  %1 = toy.transpose(%0 : tensor<*xf64>) to tensor<*xf64>
  toy.return %1 : tensor<*xf64>
}
```

Toy IR 中的意图是显式的，模式只需检查当前 `TransposeOp` 的输入是否也由 `TransposeOp` 定义：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
struct SimplifyRedundantTranspose
    : public mlir::OpRewritePattern<toy::TransposeOp> {
  using OpRewritePattern::OpRewritePattern;

  LogicalResult matchAndRewrite(
      toy::TransposeOp op,
      mlir::PatternRewriter &rewriter) const override {
    auto inner = op.getOperand().getDefiningOp<toy::TransposeOp>();
    if (!inner)
      return failure();
    rewriter.replaceOp(op, inner.getOperand());
    return success();
  }
};
```

所有 IR 修改必须经由 `PatternRewriter`，框架据此维护 use-def 链等不变量。模式注册给 `TransposeOp::getCanonicalizationPatterns`，再由 canonicalizer pass 贪心、迭代地应用：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
void TransposeOp::getCanonicalizationPatterns(
    RewritePatternSet &patterns, MLIRContext *ctx) {
  patterns.add<SimplifyRedundantTranspose>(ctx);
}
```

PassManager 中加入规范化 pass：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```c++
pm.addNestedPass<toy::FuncOp>(mlir::createCanonicalizerPass());
```

第一次重写后，外层转置消失，内层转置已无用户。要让死代码删除安全地移除它，必须说明 `toy.transpose` 没有副作用：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def TransposeOp : Toy_Op<"transpose", [Pure]> { /* ... */ }
```

最终函数可简化为直接返回 `%arg0`。这说明副作用建模不仅是文档，也决定了优化是否合法。

## 7.4 用 DRR 优化 reshape

DRR（Declarative Rewrite Rules）在 TableGen 中以 DAG 描述源模式、目标模式、约束与收益。嵌套 reshape 可以写成：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def ReshapeReshapeOptPattern :
  Pat<(ReshapeOp (ReshapeOp $arg)), (ReshapeOp $arg)>;
```

若输入与结果类型相同，reshape 可以直接替换为输入值：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def TypesAreIdentical :
  Constraint<CPred<"$0.getType() == $1.getType()">>;

def RedundantReshapeOptPattern : Pat<
  (ReshapeOp:$res $arg),
  (replaceWithValue $arg),
  [(TypesAreIdentical $res, $arg)]>;
```

对常量的 reshape 可以在编译期改写常量属性。`NativeCodeCall` 允许 DRR 调用 C++ 辅助逻辑：

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def ReshapeConstant :
  NativeCodeCall<"$0.reshape(::llvm::cast<ShapedType>($1.getType()))">;

def FoldConstantReshapeOptPattern : Pat<
  (ReshapeOp:$res (ConstantOp $arg)),
  (ConstantOp (ReshapeConstant $arg, $res))>;
```

对于：

```toy
def main() {
  var a<2,1> = [1, 2];
  var b<2,1> = a;
  var c<2,1> = b;
  print(c);
}
```

规范化会把连续 reshape 和常量 reshape 折叠为单个目标形状的常量。

## 7.5 规则如何真正进入可执行程序

本地 [Ch3/CMakeLists.txt](/opt/llvm-project/mlir/examples/toy/Ch3/CMakeLists.txt) 对 `mlir/ToyCombine.td` 执行 `-gen-rewriters`，生成构建树中的 `ToyCombine.inc`。`ToyCombine.cpp` 在匿名命名空间包含它；随后 `ReshapeOp::getCanonicalizationPatterns()` 把 `ReshapeReshapeOptPattern`、`RedundantReshapeOptPattern`、`FoldConstantReshapeOptPattern` 三个生成类加入集合。定义规则、生成代码、注册规则、运行 pass 四步缺一不可。

实际 DRR 常量重塑表达式为 `$0.reshape(::llvm::cast<ShapedType>($1.getType()))`。`$arg` 在 ConstantOp 模式里绑定的是稠密属性，不是运行时 Tensor Value；目标 ConstantOp builder 依据这个新属性的类型产生目标形状。

Ch3 的 `toyc.cpp` 只在 `-opt` 下建立 PassManager，并只显式加入嵌套在 `mlir::toy::FuncOp` 上的 Canonicalizer。这里没有 Toy 原教程第 4 章才增加的 Inliner、ShapeInference 或单独 CSE pass。`TransposeOp` 和 `ReshapeOp` 的 `hasCanonicalizer = 1` 生成相应方法声明；`Pure` 则允许无用结果被安全清理。

规范化采用启发式贪心驱动。模式的 benefit 是规则排序用的收益指标，不是运行时间减少比例，也不保证全局最优。双重转置示例的正确性建立在 Toy 不可变值语义上；若某种转置会影响外部可见状态，不能原样套用该规则。

## 7.6 PatternRewriter 的职责和匹配失败

`OpRewritePattern<TransposeOp>` 把匹配根限定为 TransposeOp，使 `matchAndRewrite` 直接拿到类型化操作。`getOperand()` 找到输入 Value；`getDefiningOp<TransposeOp>()` 同时检查它是否来自另一个转置。若输入是 Block argument，或来自其他操作，结果为空，这是普通的不匹配。

重写驱动可以尝试很多候选规则。某条模式返回 failure 不等于模块坏了，也不等于 pass 失败；只有驱动不能满足其整体目标或明确报告错误时，才是 pass failure。相反，匹配成功却返回 failure、或返回 success 却未完成预期修改，都可能破坏驱动对进展的理解。

修改应经由 rewriter，因为驱动维护候选 worklist、监听替换以及更新 use-def。常见操作包括 replaceOp、eraseOp、replaceOpWithNewOp 和 modifyOpInPlace。匹配阶段应先检查所有条件，确认能够重写后才开始修改，避免失败时留下半改的 IR。

## 7.7 Canonicalizer、DCE、CSE、常量折叠分别做什么

| 机制 | 典型输入 | 结果 | Toy 中的关系 |
|---|---|---|---|
| canonicalization pattern | 双重 transpose | 原始输入 | Ch3 显式注册 |
| 死代码删除 DCE | 纯操作结果无使用 | 删除操作 | canonicalizer 可清理 |
| 公共子表达式消除 CSE | 两个等价常量/计算 | 合并为一个结果 | Ch4 驱动单独加入 CSE |
| 常量折叠 folding | 常量操作数下的计算 | Attribute 或已有 Value | Ch3 reshape 经 DRR；Ch7 使用 fold 钩子 |

这些机制会互相创造机会。例如双重转置模式让内层结果变死；常量 reshape 得到两个相同常量后，CSE 又可以合并它们。解释最终输出时，应看具体流水线，不能把所有删减都归功于一条模式。

### 贪心迭代与终止方向

Canonicalizer 会反复尝试让局部 IR 变得规范，但它不是搜索所有等价程序再选全局最优。规则通常选择一个方向，例如嵌套 reshape 变成单层，而不是同时添加相反规则。规范形式给多次局部变换提供稳定落点。

本章 C++ 模式 `SimplifyRedundantTranspose` 显式传入 `benefit=1`；这个 1 不能推广为所有本地模式的收益值。DRR 在生成重写代码时，按 [Pattern::getBenefit()](/opt/llvm-project/mlir/lib/TableGen/Pattern.cpp:699) 计算“源模式中的操作节点数量 + addBenefit 增量”。这里数的是 operation 节点，不是一个操作有多少输入 operands；未指定增量时，默认 `addBenefit 0`，见 [PatternBase.td](/opt/llvm-project/mlir/include/mlir/IR/PatternBase.td:92)。

本地三个 DRR reshape 规则都没有增加额外 benefit，因此：

| 规则 | 源模式中的操作节点 | benefit |
|---|---|---:|
| `RedundantReshapeOptPattern` | 一个 ReshapeOp | 1 |
| `ReshapeReshapeOptPattern` | 外层和内层两个 ReshapeOp | 2 |
| `FoldConstantReshapeOptPattern` | ReshapeOp 与 ConstantOp | 2 |

这些数值都是模式排序使用的相对指标，不是实测加速比，也不是“删除一条指令便计 1”。较高 benefit 为匹配规则提供优先级依据，不保证所有模式都按表格顺序全局执行；匹配条件、遍历和重写产生的新 IR 仍影响结果。应优先写对顺序不敏感的规则，并使用合适的测试保护行为。

## 7.8 把 DRR 逐个符号读出来

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```tablegen
def ReshapeReshapeOptPattern : Pat<
  (ReshapeOp (ReshapeOp $arg)),
  (ReshapeOp $arg)>;
```

第一个 DAG 是 source pattern，根为外层 ReshapeOp；第二个 DAG 是目标。`$arg` 绑定最内层输入 Value。目标仍是 reshape，不是直接返回 x，因为最终形状可能与 x 不同；保留的是外层所要求的结果形状语义。

对 `var a<2,1> = [1,2]; var b<2,1> = a;`，原 IR 含常量 `[2]`、变成 `[2,1]` 的 reshape、另一个 `[2,1]` 的 reshape。仅把两层合为一层仍需要保留 2×1 输出，而把所有 reshape 都删除会让使用者看到 1D 数据。

### 结果绑定与条件约束

`(ReshapeOp:$res $arg)` 中 `$res` 绑定匹配操作的结果。`TypesAreIdentical $res, $arg` 比较两者 `getType()`，因此仅当输入结果类型完全相同，才能 `replaceWithValue $arg`。

这个规则展示一个模式经常需要的两类信息：图结构告诉我们谁连着谁，类型/属性约束告诉我们这次连接是否允许简化。只有结构、不看形状，很容易写出在方阵例子里看似正常、在非方阵中错误的优化。

### NativeCodeCall 并不是运行时调用

ConstantOp 的 `$arg` 对应稠密属性，`ReshapeConstant` 中的 C++ 表达式在编译器匹配重写时运行。它返回新的属性，被目标 ConstantOp 消费，不会把一个 C++ reshape 函数调用放到用户程序中。

| 阶段 | 发生的事 |
|---|---|
| 构建编译器 | TableGen 把 DRR 展开为 C++ |
| 编译 Toy 程序 | 生成的模式匹配 IR，执行属性 reshape |
| 运行生成程序 | 使用已经确定形状的常量；不再执行 toy.reshape |

区分这三个时间点，是理解所有元编程和代码生成框架的基础。

## 7.9 fold 的边界：为什么不是另一套任意重写

fold 适合返回已有 SSA 值或可表达为 Attribute 的折叠结果，也允许符合契约的原位简化。它本身不应被当作可随意创建任意新操作图的 PatternRewriter。返回 Attribute 后，调用方通过常量物化机制创建相应常量操作；这一步才把编译期属性重新接入 SSA 图。

例如 `addi(x,0)` 可返回已有 Value x，并不要求 x 本身也是常量；两个已知整数相加可返回常量属性。两者都能简化，却走不同结果路径。因此“fold 只会计算全常量表达式”过窄，“fold 不会导致操作删除”也不对：驱动应用折叠结果后可以替换和删除原操作。

贪婪驱动通常会尝试死操作清理、折叠和模式；转换驱动首先检查合法性，对需要合法化的操作才继续相关尝试。不能把两者都理解为“对全模块所有操作从第一条规则开始反复试”。下一部分将专门推导合法化与类型转换。

### 用共享值例子防止误删

配套输入：[03-shared-transpose.mlir](../../toy/aiversion/examples/03-shared-transpose.mlir)。它有两次转置，又单独打印内层结果，因此内层仍有可观察的用户。

```bash
"$TOY_BUILD/bin/toyc-ch3" \
  "$TOY_ROOT/aiversion/examples/03-shared-transpose.mlir" \
  -emit=mlir 2> "$TOY_LAB/ch3-shared-before.mlir"
"$TOY_BUILD/bin/toyc-ch3" \
  "$TOY_ROOT/aiversion/examples/03-shared-transpose.mlir" \
  -emit=mlir -opt 2> "$TOY_LAB/ch3-shared-after.mlir"
rg -n 'toy.transpose|toy.print' "$TOY_LAB/ch3-shared-before.mlir" "$TOY_LAB/ch3-shared-after.mlir"
```

按源码逻辑预期：优化后保留一个 transpose；第一个 print 仍使用它，第二个 print 改为使用原始常量。若两个 transpose 都消失，就要检查是不是把仍被打印的内层也删掉了。这里比较的是 use-def 关系，不能要求优化后继续保留 %inner/%outer 这两个文本名字。

这是教材新增输入；原资料于 2026-09-13 实测确认上述操作数量与 use-def 关系，记录见 [运行验证报告](../../toy/aiversion/RUNTIME-VALIDATION.md)。

### 观察三次 reshape 如何变成一个常量

```bash
"$TOY_BUILD/bin/toyc-ch3" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch3/trivial_reshape.toy \
  -emit=mlir 2> "$TOY_LAB/ch3-reshape-before.mlir"
"$TOY_BUILD/bin/toyc-ch3" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch3/trivial_reshape.toy \
  -emit=mlir -opt 2> "$TOY_LAB/ch3-reshape-after.mlir"
diff -u "$TOY_LAB/ch3-reshape-before.mlir" "$TOY_LAB/ch3-reshape-after.mlir"
```

这个**完整官方文件**有 a、b、c 三个显式形状声明，所以初始有三次 reshape；不要与本章前面的两变量缩小示例混淆。最终目标是一个 2×1 常量和 print，不是让数据重新变回一维。

```bash
set -o pipefail
"$TOY_BUILD/bin/toyc-ch3" \
  /opt/llvm-project/mlir/test/Examples/Toy/Ch3/trivial_reshape.toy \
  -emit=mlir -opt 2>&1 \
  | "$TOY_BUILD/bin/FileCheck" /opt/llvm-project/mlir/test/Examples/Toy/Ch3/trivial_reshape.toy
```

FileCheck 验证的是最终结构。要研究中间发生哪条规则，应结合源码和 pass 日志，不要从最终仅剩一个常量推断“肯定只执行了一次重写”。

## 7.10 驱动如何把局部结果重新变成机会

一条规则改变根操作后，原有消费者的模式可能新近适用，新建操作也可能继续折叠。重写器通知驱动更新工作表，驱动再从候选中选择操作与规则。这解释了为什么绕过 rewriter 修改 IR 会造成遗漏，甚至破坏内部状态。

```mermaid
flowchart TD
  W["候选工作表"] --> O["取出当前操作"]
  O --> D["检查可删死操作与可折叠结果"]
  D --> P["按模式排序尝试匹配"]
  P -->|"成功修改"| N["接收替换和新增通知"]
  P -->|"无适用规则"| E["处理其他候选"]
  N --> W
  E --> W
```

图只说明贪婪驱动的职责，不表示每个根必然完整经历所有分支；操作若已删除，就不会继续匹配。驱动还会按配置管理遍历、区域简化和迭代限制。

LLVM 18 中，基于区域的入口 `applyPatternsAndFoldGreedily` 与显式操作集合的 `applyOpPatternsAndFold` 作用范围不同。仅看到一个 `populate...Patterns` 函数不能判断实际跑了哪个驱动，应接着找到应用入口。例如名为 ConvertVectorToGPU 的 Pass 可以使用贪婪重写；Pass 名字带 Convert，不代表调用了 Dialect Conversion 协议。反过来，一条流水线也可先用贪婪规则展开局部组合，再使用目标合法化框架检查最终要求。

## 7.11 为规则选择一个下降方向

对双重转置规则，可以用转置节点数作简单度量：每次成功至少删除外层一个节点，因此这条规则自身不可能无限重复。对连续 reshape，减少嵌套深度也有直观下降方向。

若同时加入 `x → transpose(transpose(x))`，两个方向可相互制造机会，即使每步都语义等价，驱动也可能不收敛。提高 benefit 无法证明终止；设置最大迭代次数只能限制耗时，不能保证得到期望规范形式。

还有规则不减少节点数，例如把交换律运算的常量移到右边。它们也可以合法，但要定义统一排序方向。一个方向把常量往右，另一个方向又往左，就会形成振荡。全套规则的相互作用，比单条规则看起来简单更重要。

## 7.12 匹配失败、驱动停止、Pass 失败

模式返回 failure 表示不适用，此前不能留下修改。模式返回 success 表示确实实施了重写。驱动到达不动点表示没有进一步动作；驱动达到迭代限制可能意味着未收敛。Pass 再根据驱动结果与任务要求决定是否报告失败。这几层不能用一个“优化失败”混称。

完整转换的要求更强：某个模式成功之后，生成的操作还需要满足目标合法性。贪婪 canonicalizer 则不承诺清空某个方言；它运行已登记的规范化规则，最终仍可保留完全合法的高层操作。

## 7.13 练习与解析

**1. 单次转置也删除，方阵数值测试恰好通过，是否规则正确？** 不正确。方阵只保证形状相同，不保证元素相同，且非方阵会立即暴露形状错误。应使用不对称数据和 2×3 形状。

**2. `reshape(reshape(x)) → x` 总成立吗？** 不成立。最终目标形状可能与输入不同；一般保留外层目标形状的一次 reshape，只有类型与语义条件满足时才直接返回 x。

**3. 匹配条件失败前已经新建一个操作，能否直接 return failure？** 不能留下半改 IR。先检查条件再修改，或使用满足相应驱动契约的机制。普通贪婪驱动没有替你回滚任意操作的通用事务。

**4. 最后只剩一个常量，能说 DRR 只执行了一次吗？** 不能。从最终结果看不出内部重写次数，也可能经过折叠、DCE、CSE。应查看规则生成实现和阶段日志，必要时使用更细的调试机制。

## 7.14 Pass 的锚点和 Pattern 的根为什么不是同一层

前面把 canonicalizer 放到 `toy.func` 上，却把双转置规则写成 `OpRewritePattern<TransposeOp>`。这不冲突：Pass 锚点决定处理范围，Pattern 根决定在范围内先尝试哪类局部操作。

一次调用可以分成下面几步：

1. PassManager 选择一个 Toy 函数，把它交给 canonicalizer。
2. canonicalizer 收集适用规则并驱动该范围内的操作。
3. 驱动遇到一个 TransposeOp，把它作为候选根交给双转置规则。
4. 模式从根的输入沿 use-def 找定义，判断是不是另一个 TransposeOp。
5. 根类型对了但输入定义不对，则只是这条规则不适用，不影响其他操作继续处理。

`OpRewritePattern` 的模板参数提供第一层筛选，不等于自动完成整个子图匹配。形状、属性、输入定义、共享使用等条件仍由规则继续检查。另一方面，一个 Pass 可以手工做分析或遍历，并非必须由 Pattern 实现一切变换。

来源还提供按接口或 Trait 选择根的模式。它们适合操作名称不同但共享能力的场景，例如对所有实现某种能力的操作采用通用处理；共同能力仍只是入口条件，不会保证每个实例满足具体变换前提。

## 7.15 先证明等价，再判断它是否值得成为规范化规则

考虑一个未在 Toy 中实现的设计练习：把 `transpose(add(A,B))` 改成 `add(transpose(A),transpose(B))`。先限定 A、B 是同形状的不可变张量，add 是逐元素运算，转置无外部效果。对输出位置 `(j,i)`：

```text
原表达式在 (j,i) 的结果 = A[i,j] + B[i,j]
新表达式在 (j,i) 的结果 = transpose(A)[j,i] + transpose(B)[j,i]
                         = A[i,j] + B[i,j]
```

没有交换加法两端，也没有改变某个输出元素内部的加法顺序；在这些前提下可以得到逐元素等价。现在再看代价：原图有一个 add、一个 transpose；新图有一个 add、两个 transpose，节点数增加了。

这不说明变换必然没用。若两份转置已由其他用户计算，可共享已有值，或后续布局更适合，可能有收益。但也不说明“等价，所以放进 canonicalizer 总会更好”。若同时存在相反方向，两条规则可能互相撤销；若目标是优化访存，还要分析真实布局及数据移动。

这个练习补上两份不同的证据：语义证明决定**允许变换**，代价与规范方向决定**是否选择它**。PatternBenefit 只能表达规则选择意图，不会替你执行上述证明，也不保证多步之后全局更快。

### 共享中间结果会改变是否真的省工作

若 `add(A,B)` 还被另外一个 print 使用，即使外层 transpose 改写成功，原 add 仍不能删除。新图可能同时保留旧 add，又新增转置与新 add。不要只数目标 DAG 里的节点，必须把匹配子图之外的 uses 一并考虑。

可以为设计中的规则准备三组边界：只有一个外层使用；中间 add 另有用户；输入形状不相同。第一组考查基本匹配，第二组考查残留计算与代价，第三组考查语义前置条件。这些是规则设计练习，当前教程未注册或运行该假想规则。

## 7.16 模式“允许递归应用”与终止证明是两件事

有些有效规则会在改写后留下同类根，例如把多层组合逐步缩短。驱动需要知道这种自我应用是预期的；相关有界递归声明用于描述作者对模式行为的承诺，不会自动给出数学终止证明。

终止证明应选择可下降的量。若规则每次将固定深度的嵌套减少一层，非负整数深度不能无限下降；若规则只是换了属性、又留下同样条件，就可能再次匹配同一个状态。返回 success 却没有任何变化尤其危险，因为驱动看见“成功”却没有实质进展。

多个规则共同运行时，还要检查下降量是否被另一条规则增大。单条规则各自“最多改一次”的直觉，不足以排除 A→B、B→A 的循环。可选择一致的排序或规范方向，或者把有目的的反向变换放入不同阶段。

最终 IR 也可能依赖初始遍历和规则顺序。两个结果都满足语义与规范化约束，不必逐字符相同；但若运行同一组规则会来回振荡，则不是靠调整 SSA 名字或放宽测试能解决的问题。

本节对应 insider 第 6 章 §6.1.1 的根匹配、Pass/Pattern 分工，以及 §6.2.1 的贪婪应用；结合 Toy 规则增加等价与收益分离的手算。

## 7.17 来源与衔接

采用 [Toy 局部重写](../../toy/aiversion/03-rewriting.md) 的 C++、DRR 和共享使用实验，结合 [insider 第 6 章 §6.1、§6.2.3](../../insider-compiler/insider-compiler-ch6.md) 与 [MLIR 编译器第 3 章](../../mlir-compiler/mlir-ch3.md) 的驱动和 fold 区分。补入逐元素证明、使用者变化表、终止度量和三层成功条件。

---

[全书目录](../README.md) · [上一章](06-pass-analysis.md) · [下一章](08-shapes-inlining.md)
