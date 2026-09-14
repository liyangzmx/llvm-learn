# 第 14 章 SCF、CF 与 MemRef：让控制流和地址逐步显式化

前面生成的 Affine 循环仍然包含便于分析的结构。进入 LLVM 之前，要把“重复执行一个区域”改写成基本块和分支，把“读取二维元素”改写成地址计算。本章分别展开这两条线，再把它们放回同一个程序。

需要特别记住：降低抽象层不是凭空添加一种新算法，而是把上层操作隐含的工作显式写出。对循环，这些工作是初始化、条件、回边与携带值；对 MemRef，则是基址、布局、索引和生命周期。

## 14.1 SCF 保留循环结构，CF 展开控制转移

`scf.for` 的常见语义是从 lower bound 开始，以正 step 递增，在值小于 upper bound 时执行。上界不包含在迭代范围内。它的 body 是一个 Region，归纳变量是块参数。

一个累加 0+1+2 的完整输入如下：

```mlir
module {
  func.func @sum_three() -> index {
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %c3 = arith.constant 3 : index
    %sum = scf.for %i = %c0 to %c3 step %c1
        iter_args(%acc = %c0) -> (index) {
      %next = arith.addi %acc, %i : index
      scf.yield %next : index
    }
    return %sum : index
  }
}
```

`iter_args` 把每一轮需要传给下一轮的值写明。`%acc` 不发生原地赋值；当前迭代的 `%acc` 是一个 SSA 值，`scf.yield` 把 `%next` 传给下一轮，循环结束时作为 `%sum` 返回。

手工执行表：

| 进入循环头时 i | acc | 条件 i<3 | body 产生 next | 下次传入 |
| --- | --- | --- | --- | --- |
| 0 | 0 | 真 | 0+0=0 | (1,0) |
| 1 | 0 | 真 | 0+1=1 | (2,1) |
| 2 | 1 | 真 | 1+2=3 | (3,3) |
| 3 | 3 | 假 | 不执行 body | 结果为 3 |

这张表也说明零次执行的情况：如果一开始 lower≥upper，结果就是初始 iter_arg，body 从未执行。因此把 body 的任意计算搬出去都需要额外安全条件，回到第 9 章 LICM 的讨论。

## 14.2 把同一累加写成四个基本块

上述操作的语义可用如下完整 CF 输入表达。它是手工展开的等价结构，不承诺与工具打印的 SSA 名字一致。

```mlir
module {
  func.func @sum_three_cfg() -> index {
    %c0 = arith.constant 0 : index
    %c1 = arith.constant 1 : index
    %c3 = arith.constant 3 : index
    cf.br ^header(%c0, %c0 : index, index)
  ^header(%i: index, %acc: index):
    %keepGoing = arith.cmpi slt, %i, %c3 : index
    cf.cond_br %keepGoing, ^body, ^exit(%acc : index)
  ^body:
    %nextAcc = arith.addi %acc, %i : index
    %nextI = arith.addi %i, %c1 : index
    cf.br ^header(%nextI, %nextAcc : index, index)
  ^exit(%result: index):
    return %result : index
  }
}
```

四个块各有一个职责：entry 提供初始值，header 判断条件，body 计算下一轮值，exit 接收最终结果。header 的参数来自两种前驱：第一次来自 entry，之后来自 backedge。每次进入都由相应边携带本次值，SSA 没有被打破。

```mermaid
flowchart TD
  E["entry：传入 i=0、acc=0"] --> H["header：块参数 i、acc"]
  H -->|"i 小于 3"| B["body：nextAcc=acc+i，nextI=i+1"]
  B -->|"回边传入两个新值"| H
  H -->|"条件为假，传出 acc"| X["exit：返回 result"]
```

每条分支传递的参数数量和类型必须与目的块匹配。如果回边只传 `%nextI`，遗漏 `%nextAcc`，不是“把累加器沿用一下”，而是无效 IR。高层 `scf.yield` 隐含的连接在 CF 层成为显式分支操作数。

可把两个模块分别保存后，用 `mlir-opt scf-sum.mlir --convert-scf-to-cf` 对照转换输出，再对手写 CF 运行 verifier。只对照数字结果不足以解释 SSA；观察块参数与边的配对更重要。

## 14.3 yield、condition、return 都是终结操作，但含义不同

`scf.yield` 将值交回所属结构化操作或下一轮循环，不一定结束整个函数。`func.return` 返回调用者。`cf.br` 则转移到同一控制流区域的另一个块。

`scf.while` 有 before 和 after 两个区域。before 通过 `scf.condition` 同时给出 i1 条件和待传递值：条件真时进入 after，条件假时这些值形成循环结果；after 通过 `scf.yield` 回到下一次 before。不能把 `scf.condition` 当成另一种布尔类型，它的条件操作数本来就是 i1。

`scf.forall`、`scf.parallel` 表达并行迭代及相应结果合并／归约。将它们改成某种顺序循环或映射到 GPU，需要遵守输出、归约和映射语义。仅因文本上都是循环，不表示任意互换都合法。并行控制流的映射在第 21 章继续讨论。

SCF 保留结构，有利于块化、融合、循环参数分析；CF 能表达更一般的跳转，也接近 LLVM 的控制流模型。应在不再需要上层结构或有明确目标需求时展开，而不是看到低层 IR 就认为它天然更优化。

## 14.4 MemRef 类型给出约束，描述符携带运行时值

`memref<2x3xf64>` 中 rank、形状、元素类型和默认布局可静态知道；`memref<?x3xf64>` 的第一维长度要由运行时 Value 提供。一个通用 ranked MemRef 的默认 LLVM 表示需要这些概念字段：

| 字段 | 含义 | 连续 A[2×3] 的典型值 |
| --- | --- | --- |
| allocated pointer | 原始分配地址，需要时用于释放 | p |
| aligned pointer | 实际元素寻址基址 | q，可能等于 p |
| offset | 从 q 到逻辑原点的元素偏移 | 0 |
| sizes | 每维长度 | [2,3] |
| strides | 每维索引增加 1 跨过的元素数 | [3,1] |

一个 rank 为 0 的 memref 仍有指针和 offset，只是没有 size／stride 数组；它能表示一个标量存储。unranked memref 的表示还需要 rank 和指向相应描述符的指针，不是“ranked 数组长度写问号”。

在常见 64 位索引、默认地址空间下，rank-2 的结构类型可示意为：

```mlir
!llvm.struct<(ptr, ptr, i64, array<2 x i64>, array<2 x i64>)>
```

这里是类型片段。实际 index 位宽由目标数据布局及转换选项等决定，不是 MLIR 规定 index 永远 i64。内存空间还可能影响指针地址空间，不能把一张结构表当成所有目标的 ABI。

## 14.5 从二维索引一步步得到地址

对 strided 布局，元素偏移的基本公式为：

```text
linear = offset + i * stride[0] + j * stride[1]
address = aligned_pointer + linear * sizeof(element)
```

A 连续行主序，offset=0、strides=[3,1]，访问 A[1,2]：

```text
linear = 0 + 1*3 + 2*1 = 5 个元素
byte offset = 5*8 = 40 字节
```

MLIR LLVM 方言使用 opaque pointer `!llvm.ptr`，但 GEP 和 load 仍携带计算所需的元素类型。若 GEP 已以 f64 为元素类型，传入元素索引 5 即表达 40 字节位移；不要先乘 8 得到 40，再把 40 当成 f64 元素索引，使偏移错误扩大八倍。

同样，释放通常要使用 allocated pointer，而不是任意 aligned pointer 或 subview 首元素指针。对齐调整可能让 q≠p，分配器要求释放原始地址。Toy 复用标准 MemRef lowering 的重要价值之一，就是避免手工重新实现这些容易错的细节。

## 14.6 subview 是改元数据，不是复制子矩阵

设 A 是连续 4×5 数组，strides=[5,1]，取从 (1,1) 开始、大小 2×2、步长均为 1 的子视图 S。它的地址公式为：

```text
S 的 offset = A.offset + 1*5 + 1*1 = 6
S 的 sizes  = [2,2]
S 的 strides = [5,1]
S[1,1] 的偏移 = 6 + 1*5 + 1 = 12
A[2,2] 的偏移 = 2*5 + 2 = 12
```

所以 S 的第二行不是紧跟着两个元素后开始，而是在底层 A 中跨过 5 个元素。若因为 S 的 shape 是 2×2 就假设 strides=[2,1]，访问会错。

以下是完整的静态布局示例：

```mlir
module {
  func.func @read_subview(%a: memref<4x5xf64>) -> f64 {
    %s = memref.subview %a[1, 1] [2, 2] [1, 1]
      : memref<4x5xf64> to memref<2x2xf64, strided<[5, 1], offset: 6>>
    %c1 = arith.constant 1 : index
    %x = memref.load %s[%c1, %c1]
      : memref<2x2xf64, strided<[5, 1], offset: 6>>
    return %x : f64
  }
}
```

S 与 A 共享底层分配。通过 S store 会修改 A，对 S 不应像独立 alloc 一样释放。bufferization 中的别名关系在这里成为可直接计算的布局事实。

还有一个容易混淆的差别：`subview` 根据源视图的 offset 与 strides 组合出新元数据；`reinterpret_cast` 的新 offset 以底层 aligned pointer 为基础，不简单叠加源视图的旧 offset。连续对嵌套视图使用这些操作时，要分别代入公式，不能凭名称猜。

## 14.7 MemRef transpose 与 Toy transpose 的实现选择

对连续 A[2×3]，若只交换形状和 strides，得到 shape=[3,2]、strides=[1,3] 的转置视图 T。访问 T[i,j] 的偏移为 i+3j，与 A[j,i] 相同。`memref.transpose` 可以用元数据完成这种视图转换，不搬动六个元素。

上一章 Toy lowering 选择独立分配 B 并逐元素复制，得到连续 B，strides=[2,1]。两个表示都能在合适条件下体现转置读取关系，但存储、别名和消费者布局要求不同。

不能因此把 Toy 的转置无条件替成 memref 视图：原 tensor 结果有值语义，后续对底层存储的修改必须保持旧值；消费者也可能要求连续布局。视图避免复制的收益要与后续访问步长和是否需要再次重排一起衡量。

这正体现 MLIR 多层设计的意义：高层先保留 transpose 数学语义，随后根据布局、目标与使用者选择复制或视图，而不是在最早阶段就永远固定一种内存算法。

## 14.8 cast、对齐与分配都带有实际前提

`memref.cast` 可在兼容类型间增加或减少静态形状信息，也可连接 ranked／unranked 表示。它不是万能 reshape，不会为了满足目标形状自动重新排列元素。静态矛盾会被 verifier 拒绝，动态前提也不能被误读为自动插入运行时检查。

`memref.assume_alignment` 声明假设，不进行分配，不返回“是否对齐”的布尔结果。若假设错误，程序可能具有未定义行为。要动态检测需生成真正的条件检查，不能用 assume 冒充。

`alloc` 分配需要显式生命周期管理的存储；`alloca` 位于自动分配作用域，常见 lowering 使用栈。把堆分配提升到栈需要大小、逃逸、作用域和已有释放等约束，不能只把操作名换一下。

## 14.9 LLVM 翻译中的 phi 何时出现

SCF→CF 时，循环参数已经变成 header 块参数。CF→LLVM 方言后，仍然是 MLIR Block 的参数与 `llvm.br` 等分支传值；无需在 MLIR 中创建一个 `llvm.phi` 操作。

当下一章调用 LLVM IR 翻译，非入口块参数才映射到 LLVM `phi`，前驱分支传入的值成为 incoming 项。函数入口块参数对应函数形参，不应统一解释为 phi。

于是层次顺序是：

```mermaid
flowchart LR
  S["scf.for 的 iter_args 与 yield"] --> C["CF 的块参数与分支实参"]
  C --> L["LLVM 方言中的块参数与分支"]
  L --> I["LLVM IR 的 phi 与 incoming 边"]
```

**练习一。** sum 循环上界改成 0，返回什么？

解析：没有 body 执行，返回初始累加器 0。转换后的 CFG 必须允许 entry→header→exit，不应强制先执行 body。

**练习二。** S 是 A 的 2×2 subview，为什么它的行步长可能是 5？

解析：shape 说明视图逻辑大小，stride 说明底层布局。S 没有复制数据，仍按 A 的行跨度访问。

**练习三。** T 的 shape=[3,2]、strides=[1,3]，T[2,1] 对应 A 哪个元素？

解析：偏移为 2+3=5，对应 A[1,2]。若误用连续 T 的 strides=[2,1]，该例最后一个元素碰巧也是 5，但 T[1,0] 会从正确偏移 1 变成 2，所以测试不能只看最后一个元素。

## 14.10 动态 shape 的描述符从哪几步构造

现在把固定 2×3 改为运行时传入 rows=2、cols=3，类型是 `memref<?x?xf64>`。形状未知不表示布局也必须完全未知：若采用默认连续行主序，运行时仍可以由 cols 算出 stride。

先决定 size=[rows,cols]；最内维连续，因此 stride[1]=1；上一维跨过完整一行，因此 stride[0]=cols；offset=0。只有在连续、无额外布局间隙的前提下，元素总数才是 rows×cols，所需元素存储字节数为 rows×cols×8。一般 strided 视图不能只用逻辑元素数推断底层覆盖范围。

分配后，编译器在 LLVM 表示中填入如下运行时数据：

| 描述符位置 | 构造值 | rows=2、cols=3 时 |
| --- | --- | --- |
| allocated pointer | 分配器返回的原始地址 p | p |
| aligned pointer | 按需要建立的访问基址 q | q |
| offset | 0 | 0 |
| sizes[0] | rows | 2 |
| sizes[1] | cols | 3 |
| strides[0] | cols | 3 |
| strides[1] | 1 | 1 |

TypeConverter 只提供可容纳这些字段的类型；alloc lowering 负责计算大小、分配并填字段；load lowering 负责取出寻址所需字段；dealloc lowering 负责恢复可释放的原始指针。不同模式共同遵守同一描述符约定，才能把一份 memref 值贯穿全程序。

如果因对齐而令 q 比 p 前移，调用方仍必须保证从 q 开始有足够空间。默认分配 lowering 会负责相应空间与对齐策略。不能在外部代码里只 malloc 正好 rows×cols×8 字节，再任意把 q 向后调整并假定剩余容量不变。

## 14.11 有布局间隙时，逻辑大小不是分配跨度

设一个二维视图 sizes=[2,3]，offset=5，strides=[8,2]。它的六个逻辑元素在线性存储中的位置为：

| 逻辑行 | 三个元素的线性位置 |
| --- | --- |
| 0 | 5、7、9 |
| 1 | 13、15、17 |

六个逻辑元素并不等于从 offset 开始连续占六个位置。这里最大访问到基址后的第 17 个元素。若把同样 shape 的默认连续布局描述符替进去，位置会变成 0、1、2、3、4、5，改变的不是优化程度，而是读写地址。

从该视图再取 offset=[1,0]、size=[1,2]、subview stride=[1,1]，新 offset 为 `5+1*8+0*2=13`，新 strides 仍为 [8,2]。它访问 13、15。若再进行合法的 rank reduction，删掉大小为 1 的第一维，剩余一维视图仍是 offset=13、size=2、stride=2；不能因为 rank 降为 1 就擅自改成连续 stride=1。

这也是描述符传递为何必须带 offset 和 strides。只传一个数据地址，再让每个调用者按 shape 猜布局，在原数组上也许正确，在 subview 上就会失败。外部接口若只接受连续数组，需要明确检查连续性或安排拷贝，而不是把一个通用 memref 的 aligned pointer 直接当作连续结果。

## 14.12 循环携带一个 memref，不等于显式携带其中每个元素

第 14.1 节的累加器是 index，每轮的新数值通过 iter_args/yield 传递；若循环携带的是 memref，则携带的首先是存储引用。循环体对它 store，改变了内存内容，但引用 Value 可以仍是同一个。

反过来，循环每轮可能产生一个新的 subview，下一轮通过新的 offset/size/stride 继续访问同一底层分配。此时循环携带 Value 改变，并不表示每轮都分配了一块新数据。分析应分别跟踪“描述符值是否变化”“底层分配是否相同”“存储内容是否变化”。把三者揉成“变量改了”，会同时误判 LICM、别名与释放。

降低到 CFG 后，描述符的不同版本可以通过块参数合流；更低层则可能是结构体值或其字段形成 phi。内存中的数组元素通常不会因此为每个位置自动产生 phi。只有 mem2reg 等优化在满足条件时把某些存储内容提升为 SSA，才会出现相应显式数据流。

**追加练习。** 一个循环总是 yield 同一个 `%buffer`，但每轮都写 `%buffer[%i]`。可否认为循环没有状态变化并删除？

解析：不能。SSA 引用不变，内存内容和可观察效果仍改变。判断死代码必须看效果接口与使用，不能只看循环结果是否与初始 operand 相同。

## 验证范围

本章三份完整输入均通过 LLVM 18.1.8 解析验证，SCF 累加循环成功降为 CF。删除回边累加器参数后，verifier 实际报告传入 1 个参数而目标块需要 2 个。循环和地址表为手算，未作为独立运行时实验执行；见[验证记录](../review/agent-lowering.md)。

## 本章来源与衔接

- [《深入理解编译器》第 10 章](../../insider-compiler/insider-compiler-ch10.md) §10.1、§10.2.7：SCF、CF、MemRef 操作和视图／分配语义。
- [《深入理解编译器》第 11 章](../../insider-compiler/insider-compiler-ch11.md) §11.1：描述符字段、类型转换与块参数到 phi。
- [Toy 第 6 章](../../toy/aiversion/06-llvm-and-jit.md) §7–8：地址公式、index、循环 CFG。

本章补入带累加器的双表示完整 IR、零次迭代推导和 subview 数值例。下一章把控制流、描述符和打印收束到 LLVM 方言，跨出 MLIR 并执行。

---

[全书目录](../README.md) · [上一章](13-bufferization.md) · [下一章](15-llvm-jit.md)
