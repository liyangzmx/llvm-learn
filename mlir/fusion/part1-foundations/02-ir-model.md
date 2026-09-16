# 第 2 章 读懂 IR：Operation、SSA、Block 与 Region

上一章说明为什么保留多层表示；现在要建立一套在所有方言中都能使用的读法。MLIR 统一的是 IR 骨架，不是所有操作的运行语义。看到 `scf.for`、`toy.transpose`、`func.func` 时，名字和规则不同，但都可以询问操作数、结果、属性、Region 和位置。

## 2.1 先读一个完整函数

下面是完整 MLIR 实验输入，保存为 `$TOY_LAB/choose.mlir`。只使用标准 Func、Arith、CF 方言：

```mlir
module {
  func.func @choose(%flag: i1, %x: i32, %y: i32) -> i32 {
    cf.cond_br %flag, ^left, ^right
  ^left:
    %one = arith.constant 1 : i32
    %a = arith.addi %x, %one : i32
    cf.br ^merge(%a : i32)
  ^right:
    cf.br ^merge(%y : i32)
  ^merge(%answer: i32):
    return %answer : i32
  }
}
```

运行 `"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/choose.mlir"`。阅读时先不纠结缩进：module 拥有函数，函数拥有 body Region，Region 包含入口、left、right、merge 四个 Block。块标签以 `^` 开始，SSA 值以 `%` 开始，符号以 `@` 开始；这些前缀不是装饰。

设 `%flag` 为真且 `%x=8`：入口跳 left，常量产生 1，addi 产生 9，分支把 9 传给 merge 的 `%answer`，return 返回 9。若 flag 为假且 y=20，则 `%answer` 在本次执行收到 20。SSA 并没有禁止分支汇合；它要求每个静态 Value 有唯一的定义位置，块参数就是定义的一种。

```mermaid
flowchart TD
  E["入口：flag, x, y"] -->|"flag 为真"| L["left：a = x + 1"]
  E -->|"flag 为假"| R["right：选择 y"]
  L -->|"传入 a"| J["merge(answer)：return answer"]
  R -->|"传入 y"| J
```

## 2.2 结构树与依赖图是两张图

包含关系回答“谁拥有谁”：Operation → Region → Block → Operation，可以递归。数据依赖回答“谁消费谁产生的 Value”：constant 的结果用于 addi，addi 的结果用于 branch。分支边则回答“下一步进入哪个 Block”。若把三种边混画，很容易误以为一个操作所有子 Region 都要依次执行。

例如 if 的两个 Region 通常二选一，循环 Region 可能执行多次；这些语义来自拥有 Region 的操作定义。Region 本身不是“自动执行内部所有代码”的命令。

块参数没有定义它的 Operation，因此 `value.getDefiningOp()` 可以返回空。对一个输入无条件调用 `getDefiningOp()->...`，在函数参数处就可能崩溃。模式匹配首先要区分 OpResult 和 BlockArgument。

## 2.3 支配：使用之前必须沿每条路径都有定义

上例不能直接在 merge 中 `return %a`，因为 right 路径根本没有执行 addi。用块参数汇合后，每条进入 merge 的边都负责传入一个 i32，这才使 `%answer` 在 merge 中总有来源。

这里“之前”不是简单的文本行号。入口的 `%x` 可在后继块使用，因为每条到该使用点的控制路径都经过入口；left 中的 `%a` 不能在 right 中使用，因为并非所有路径都经过 left。这个“必经”关系叫支配。

MLIR 还要考虑 Region 嵌套和隔离约束。子 Region 的局部值不能直接逃出作用域；如需把结果交给外层，通常由终结操作交给所属操作的结果，再供外层消费。带 `IsolatedFromAbove` 的函数还禁止隐式捕获外层 SSA 值。符号引用另有规则，不是逃避 SSA 作用域的后门。

## 2.4 MLIR 操作的组成

> 代码性质：示意（非逐字源码，未编译或运行验证）。

```mlir
%t = "toy.transpose"(%tensor) {inplace = true}
    : (tensor<2x3xf64>) -> tensor<3x2xf64>
    loc("example.toy":12:1)
```

逐项解释：

- `%t`：操作产生的 SSA 结果。文本名称仅帮助阅读，内存中的值不依赖它；
- `"toy.transpose"`：完整操作名，点号前是方言命名空间；
- `(%tensor)`：输入操作数，来自其他操作结果或块参数；
- `{inplace = true}`：用于演示通用语法的常量属性字典；本地 Toy TransposeOp 没有据此实现原地转置，这不是可启用的优化开关；
- 函数式类型：先写输入类型，再写结果类型；
- `loc(...)`：源位置。MLIR 要求每个操作都有位置，即使它是 `unknown`。

一般的 MLIR 操作还可以拥有零个或多个后继块与 Region。函数、模块和控制流也统一建模为操作。

### SSA 结果和源语言变量

对 `var a = [1,2]; var b = a;`，前端可把 a、b 都绑定到同一 Value；IR 不必为 b 分配新变量槽。每个 SSA Value 有唯一来源，但可有多个使用。如果某个 Value 来自 Block argument，它没有 defining Operation，因此 `getDefiningOp()` 可能返回空。

`%0`、`%a` 是打印名称。IR 重打印时它们可以重编号，但两个 use 是否引用同一个 Value 的事实不变。读测试应跟踪定义与使用关系。

### Attribute、Type 与 Value

常量的数值放在 `DenseElementsAttr`，属性本身在编译期存在；`toy.constant` 把它作为一个操作的语义载荷，产生可由其他操作消费的 SSA Value。结果的 Type 是对这个 Value 的静态约束。三者的联系如下：

```mermaid
flowchart LR
  A[DenseElementsAttr: 数值与形状] --> O[toy.constant]
  T[TensorType: 结果类型] --> O
  O --> V[SSA Value]
  V --> U[toy.transpose 的 operand]
```

字典属性 `inplace=true` 在原文中只是解释 generic syntax 的例子；本地 TransposeOp 并没有实现“遇到它就原地修改内存”的运行语义。不能把可附加属性误认为已经提供了某项功能。

## 2.5 文本、对象和字节码

编译器主要修改内存中的 IR 对象。文本是适合观察和测试的表示，字节码是紧凑存储与传输表示。同一个操作可以打印成自定义紧凑语法，也可以打印成带引号的通用语法；二者不是两次不同计算。

```bash
"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/choose.mlir" \
  -mlir-print-op-generic > "$TOY_LAB/choose-generic.mlir"
"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/choose-generic.mlir" \
  > "$TOY_LAB/choose-roundtrip.mlir"
```

不要逐字比较 SSA 编号来判断语义是否改变。检查操作种类、块边、类型和 Value 对应关系。图 Region 与本章 SSACFG Region 不同：前者不必按文本先后定义执行顺序；LLVM 18 的图 Region 限于一个块。第一次读函数和循环时先掌握 SSACFG，不能把它的规则无条件推广到所有方言 Region。

## 2.6 练习与解析

**1. 把 `%a` 改名为 `%temp` 是否需要重新分配用户程序内存？** 不需要。文本 SSA 名字服务于打印和解析；它不是运行时变量槽。

**2. 为什么 `arith.constant` 的数值写在属性里，却又产生结果？** 属性描述编译期常量内容，结果是参与 use-def 的 SSA Value。consumer 使用 Value；优化器可沿定义操作读取其属性，从而知道值恒为 1。

**3. `%answer` 有两个可能值，违反单赋值吗？** 没有。静态定义位置只有 merge 的参数声明；控制流每次进入该块为它绑定一个值。这与在不同路径分别重定义同一个 SSA 名字不同。

**4. 删除一个无结果操作总是安全吗？** 不安全。print、store、branch 都可能无结果，却有输出、内存或控制流效果。结果数量与副作用不是同一个维度。

前面的分支程序建立了平坦控制流的读法。接着加入 Region 嵌套，检查值怎样跨越结构边界。

## 2.7 一个 Region 内的值怎样走到外面

前面的 CFG 用块参数把不同路径的值送到合流块。嵌套 Region 还有另一道边界：内部 Value 的定义属于内部作用域，外部不能直接拿它使用。需要让拥有 Region 的操作产生结果，并由该操作定义内部结果如何传出。

下面是完整实验输入，可保存为 `$TOY_LAB/region-result.mlir`。它在本章既有 MLIR 块之后补充，不依赖未注册方言。

```mlir
module {
  func.func @region_result(%flag: i1, %x: i32) -> i32 {
    %r = scf.if %flag -> (i32) {
      %one = arith.constant 1 : i32
      %inside = arith.addi %x, %one : i32
      scf.yield %inside : i32
    } else {
      scf.yield %x : i32
    }
    %twice = arith.addi %r, %r : i32
    return %twice : i32
  }
}
```

逐层读取：`scf.if` 位于函数入口 Block；它包含 then、else 两个 Region；每个 Region 各有一个 Block。then 内产生 `%inside`，通过 `scf.yield` 交给 if；if 自己产生外层结果 `%r`，再被外层 addi 使用。

设 flag=true、x=4，then 得到 inside=5，if 结果 r=5，返回 10；flag=false 时，else 直接交出 x=4，r=4，返回 8。注意 `%inside` 与 `%r` 不是同一个静态 Value：前者只在 then 定义，后者由整个 if 操作定义，无论选择哪一条区域都能给出结果。

如果把外面的 `%r` 改为 `%inside`，并不是“少绕了一步”，而是越过作用域，而且 else 路径并没有 `%inside`。若删去 else 的 yield，结果交接也不完整。每个 Region 的结束方式必须符合拥有它的操作语义。

```mermaid
flowchart TD
  X["外层 x：在 if 前已经可用"] --> T["then：定义 inside"]
  X --> E["else：直接 yield x"]
  T --> Y["then 的 yield"]
  Y --> R["if 的外层结果 r"]
  E --> R
  R --> U["外层使用者：r + r"]
```

图的两条汇合边表达被选区域给出结果，不表示两个区域都执行。这里的 if 语义来自 SCF 操作定义；Region 容器本身不会自动选择、循环或并行执行。

### 外层捕获与隔离边界不能混在一起

then 中直接使用外层 `%x` 是允许的，因为 `%x` 在该位置可用，且这个 Region 没有相应隔离禁令。把同样的文本搬进一个独立函数体就不同：函数的 `IsolatedFromAbove` 要求输入通过参数等明确通道进入，不能隐式捕获另一个函数的 SSA 值。

因此判断一次使用是否合法，需要依次问：定义在哪个作用域？使用点是否能看到它？控制流上是否支配使用点？中间是否存在隔离边界？“名字出现在文件前面”只回答了文本顺序，一个条件也没有完整证明。

模块中的 `@callee` 则由符号机制解析。符号可见性和 SSA 可见性不是同一套关系；函数能调用模块符号，不意味着它能偷用另一个函数里的 `%temp`。

## 2.8 为什么统一 IR 还需要区分 Region 种类

本章函数和 if 使用 SSACFG Region：值的定义与使用受 SSA 支配约束，块间跳转有执行意义。图 Region 面向另一类语义组织，文本顺序不必定义执行先后；LLVM 18 的图 Region 只允许一个块，具体执行含义仍由所属操作决定。

设某硬件描述操作在 Region 中列出两个互连单元。文本先写谁，未必表示先执行谁；若使用传统函数的“先定义后使用”规则强行排序，可能误读它描述的电路关系。反过来，也不能借“MLIR 支持图”放宽普通函数中未支配的使用。

通用分析需要先查询区域种类，再选择相应处理。后面的接口章节会看到 `RegionKindInterface`；它解决的是框架如何获知这一事实，而不是把所有 Region 都转换为 CFG。

本章新增输入可用 `"$TOY_BUILD/bin/mlir-opt" "$TOY_LAB/region-result.mlir"` 验证。将外层 addi 的操作数改成 `%inside` 是负例，应该拒绝；运行时检查无法修复一个本来就没有合法静态来源的 SSA 使用。

## 2.9 来源与衔接

采用 [insider 第 2 章 §2.1](../../insider-compiler/insider-compiler-ch2.md) 的三层结构、Region 种类和存储表示，结合 [Toy 生成基础 MLIR](../../toy/aiversion/02-first-mlir.md) 的 Operation 与 Value 解释。补入可独立解析的分支汇合示例、逐路径执行与支配反例。

---

[全书目录](../README.md) · [上一章](01-roadmap.md) · [下一章](03-types-attributes.md)
