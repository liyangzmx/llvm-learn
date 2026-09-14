# 第 13 章 Bufferization：不同的 tensor 值何时能共享一块存储

上一章为每个 Toy 结果分配独立缓冲区，容易保持值语义，却可能制造大量中间存储。本章问一个更精确的问题：如果 `%new` 是在 `%old` 基础上更新一个元素的结果，能否让它们指向同一块内存？

不能只看类型是否一样，也不能只看操作是否叫 insert。必须检查后续是否有人仍然需要 `%old` 的旧内容，以及候选缓冲区是否可写。Bufferization 就是在这些约束下把 tensor 值语义实现为 memref 存储语义。它不是 CPU 缓存机制，也不是简单的类型重命名。

本章采用 LLVM 18.1.8 的 One-Shot Bufferize 和所有权释放概念。分析顺序、接口名字和默认 ABI 有版本边界，正文不会把原书 LLVM 19/20 的所有选项当成本基准可执行命令。

## 13.1 先从一个会算错的原地更新开始

设 `%old` 表示向量 `[1,2,3]`，现在把下标 1 改成 9，再同时读取新旧值：

```mlir
// 片段：%old: tensor<3xi32>；%idx 表示 index 常量 1，%nine 表示 i32 常量 9。
%new = tensor.insert %nine into %old[%idx] : tensor<3xi32>
%oldValue = tensor.extract %old[%idx] : tensor<3xi32>
%newValue = tensor.extract %new[%idx] : tensor<3xi32>
```

tensor 语义要求 `%oldValue=2`，`%newValue=9`。如果直接把 `%new` 的更新写到 `%old` 所在内存，第二条操作会读到 9，程序就错了。

用时间表看得更清楚：

| 时刻 | tensor 层的含义 | 错误共享后的内存状态 |
| --- | --- | --- |
| t0 | `%old=[1,2,3]` | buffer=[1,2,3] |
| t1 | 创建独立值 `%new=[1,9,3]` | buffer 被写成 [1,9,3] |
| t2 | 从 `%old` 读取 2 | 却从同一 buffer 读到 9 |
| t3 | 从 `%new` 读取 9 | 得到 9，但不能弥补 t2 的错误 |

正确的非原地实现可以先分配新 buffer，复制旧内容，再写新元素。为什么需要复制而不只是 alloc 后 store 9？因为 `%new` 的另外两个元素仍应为 1 和 3；新分配存储未初始化，单次 store 不会自动保留它们。

相反，若 `%old` 的旧内容在更新后完全不再需要，并且其底层 buffer 可写，原地更新就可能安全。不同 SSA 值仍代表不同逻辑版本，只是编译器证明旧版本已无须保留，于是复用物理存储。

## 13.2 RaW 冲突关注的是旧值语义被破坏

内存依赖中 RaW 是 Read after Write，中文是写后读。写 `%new` 的底层 buffer 后，又通过 `%old` 读取同一地址，会观察到不该看见的新内容，这就是上例冲突。

但不是任何“写完再读”都禁止。读取 `%new` 本来就应看到新值，正常的新值消费者当然可以跟在写后。分析需要区分“读的是哪个 tensor 版本”以及版本之间可能共享的存储关系。

再把旧值读取改成下标 0。从数学上看，写下标 1 与读下标 0 不冲突；然而具体框架和操作模型是否能证明这样的细粒度不相交，要看它拥有的信息。一般性例子不能直接承诺 One-Shot 必然得到最少复制。保守地复制只损失性能，漏掉真实冲突却会改变结果。

这给自定义接口实现一条明确原则：可以多报告潜在别名，不可以漏报真实可能的别名；可以拒绝无法证明的复用，不可以为了消除 copy 虚构等价关系。

## 13.3 DPS 把“可以写到哪里”作为显式信息

Destination-Passing Style，简称 DPS，在操作层表示输入中带有与结果对应的 destination。对 `tensor.insert`，原 tensor 就是构造新值的基础；对 tensor 形式的 Linalg，`outs` 提供候选结果存储对应的 tensor。

以逐元素加法示意：

```text
result = linalg computation ins(A, B) outs(destination)
```

`outs` 不会把 tensor 语义变成命令式原地赋值。操作仍返回一个新 tensor 值，是否复用 destination 的存储由 bufferization 分析决定。DPS 提供候选，不提供无条件许可。

对矩阵乘，destination 的旧内容还可能参加计算。例如 C←C+A×W，C 既是候选输出，又是累加初值。若无法原地复用，就需要把旧 C 的内容带到新存储。若某操作完全覆盖结果且不读取 destination，则新存储不一定需要先复制旧内容。是否读取 destination 是语义信息，不能只根据“存在 outs”推断。

因此一次缓冲化决策可以拆成：

```mermaid
flowchart TD
  D["找到结果对应的 destination"] --> W["候选存储是否可写"]
  W --> A["建立可能别名与等价关系"]
  A --> C["原地写入会破坏旧值读取吗"]
  C -->|"已证明安全"| I["复用候选 buffer"]
  C -->|"存在冲突或无法证明"| N["创建新 buffer"]
  N --> R["按操作是否读取旧内容决定复制"]
```

## 13.4 One-Shot 分析和改写为什么分开

如果遍历到第一条操作就把 tensor 全部改成 memref，后续决定是否复用时，清楚的 tensor 版本关系可能已经被覆盖成可变内存访问。One-Shot 先利用 tensor SSA 图进行分析，再依据结果改写。

分析阶段围绕操作数和结果建立别名／等价关系，检查候选原地写入的冲突；重写阶段调用各操作的缓冲化实现，创建或复用 buffer，并插入必要的复制。实现中还可能有相应准备工作和多次访问节点，“One-Shot”不表示每个节点绝对只看一次。

基准默认采用自底向上的分析启发，也支持其他分析顺序。先做哪个复用决策可能影响之后的候选集合，所以不同顺序可能得到不同复制数。这不自动表示某个结果错误，而是启发式未必找到全局最优方案。

回到三个元素的例子，分析阶段应保留这样的逻辑：

1. insert 的结果与 destination 存在候选别名关系。
2. insert 缓冲化后会写入 destination 对应存储。
3. 后续 extract 仍通过旧 tensor 版本读相同位置。
4. 共享会把旧读取变成对新写入的读取，发生冲突。
5. 决定该更新非原地，再由改写阶段准备新存储与必要复制。

这里没有要求框架必须按五步源码逐行执行；这是对决策依据的人工重建，便于检查接口是否提供了足够信息。

## 13.5 BufferizableOpInterface 提供哪些事实

框架不知道每个自定义 tensor 操作的语义，需要操作或外部模型实现 `BufferizableOpInterface`。主要能力包括：

| 能力 | 回答的问题 | 报错／误报后果 |
| --- | --- | --- |
| `bufferizesToMemoryRead` | 此 tensor 操作数的内容是否会被读 | 漏报可能省掉必要 copy |
| `bufferizesToMemoryWrite` | 是否会写候选存储 | 漏报可能把冲突当安全 |
| 别名值／操作数查询 | 哪些结果可能与该输入共享存储 | 漏报会破坏依赖推断 |
| 关系中的 `Equivalent` 等信息 | 是否有更强的相同 buffer 表示关系 | 不能把部分重叠误报为等价 |
| `bufferize` | 按分析结果怎样生成 memref IR | 类型替换不能代替实际计算 |

本地接口查询名称包括 `getAliasingValues`、`getAliasingOpOperands`，关系描述在别名条目中；不要把其他版本旧名称直接当作本基准 API。

“可能别名”与“等价”不一样。两个 subview 可以重叠同一分配的一部分，但大小、offset、strides 不同，不能互换描述符；Equivalent 是更强的关系。Unknown 表示没有足够信息证明更强关系，不表示互不别名。

通用 `MemoryEffectOpInterface` 描述内存效果，对许多优化有用；BufferizableOpInterface 还需要 tensor 操作数与结果间的专门缓冲化关系。不能只实现前者就期待自定义 tensor 操作自动接入 One-Shot。

## 13.6 一个保留旧值的完整输入

以下完整输入适合观察缓冲化的表示变化。函数参数是借入的 tensor 值，函数返回两个标量，避免把张量返回的所有权问题混在第一个实验里。

```mlir
module {
  func.func @keep_old(%old: tensor<3xi32>) -> (i32, i32) {
    %idx = arith.constant 1 : index
    %nine = arith.constant 9 : i32
    %new = tensor.insert %nine into %old[%idx] : tensor<3xi32>
    %oldValue = tensor.extract %old[%idx] : tensor<3xi32>
    %newValue = tensor.extract %new[%idx] : tensor<3xi32>
    return %oldValue, %newValue : i32, i32
  }
}
```

保存为 `keep-old.mlir`，可用 `mlir-opt keep-old.mlir --one-shot-bufferize="bufferize-function-boundaries"` 观察函数参数和操作的改变。本次输出包含 alloc、copy 和对两个不同 buffer 的读取；布局形式受参数与分析影响。检查重点是“是否保留旧值语义”，不是强制要求固定数量的打印操作。

如果先进行 canonicalize，extract 对新 insert 的读取可能直接变成 9，某些中间结果还可能删除，缓冲化时就看不到原先的结构了。这种变化是 pipeline 的影响。比较实验时应保存每个阶段，说明是否加过额外 pass。

函数边界缓冲化不是默认对所有程序无条件可用。基准模块级分析对递归调用图有支持限制，外部函数也需要明确约定。复杂程序应先确定调用关系、布局和边界选项。

## 13.7 空 tensor、分配锚点和表示桥

`tensor.empty` 表达给定形状但未指定元素内容的 tensor，不等于“已经调用 malloc”，也不等于所有元素为零。若 destination 可以沿 use-def 链接到真实输出的切片，`eliminate-empty-tensors` 能在适用模式中消掉中间 empty，避免不必要的分配候选。

`empty-tensor-to-alloc-tensor` 把仍需要分配锚点的 empty 改为 `bufferization.alloc_tensor`；后者缓冲化时创建新存储。若没有 copy 输入，内容仍未初始化。一个操作如果会读取 destination 的初值，就必须先提供定义好的内容；例如累加矩阵乘不能把未初始化 empty 当成零矩阵。

`bufferization.to_tensor` 和 `to_memref` 用来衔接两种表示；它们有相应别名、可写性约定。给 `to_tensor` 加 restrict 或 writable 标记是向分析作出语义承诺，不是“开了就能少复制”的性能按钮。谎报承诺可能使错误变换被认为安全。

另外，`bufferization.clone` 的抽象契约允许别名或真实复制实现，不能把它当成“保证独立且随后任意写入的深拷贝”接口。来源强调其后修改源或结果的限制；需要真正独立可变存储时，应使用符合所需语义的分配与复制方案。

## 13.8 能复用存储，不等于已经解决释放

One-Shot 的主要问题是 tensor 如何对应 buffer，释放 pass 的问题是哪个控制流位置拥有释放责任。二者相关但不同。把所有 alloc 后面机械补 dealloc 会在返回、分支、循环和别名处出错。

考虑两个 memref `%a`、`%view` 指向同一个分配。两者 SSA 名字不同，却不能分别释放一次。反过来，某函数收到一个借用参数，哪怕它是最后一次本地使用，也不意味着被调用者有权释放它。

基准默认所有权边界约定包括：输入 memref 是借用，被调用者不接管释放责任；返回 memref 把所有权交给调用者；返回分配不能与输入分配别名。这是相关所有权 pipeline 的约定，不是所有 MLIR 函数永远只能使用的 ABI。启用私有函数动态所有权等方案时可以显式传递更多状态。

一个典型错误是：函数直接返回参数的 subview，然后不加处理地套默认返回所有权约定。它返回的仍是输入分配的别名，不能凭一个新 SSA 名字制造新所有权。应改变函数接口、删除冗余等价返回、复制到独立结果，或使用满足需求的显式所有权机制。

## 13.9 分支中的所有权为什么需要 i1

设某函数有两个路径：一条创建新 buffer，另一条借用外部 buffer。合流后变量 `%result` 指向哪种来源取决于运行时条件。是否应在本函数末尾释放它，也取决于这条路径。

可以概念性地把所有权与值一起传递：

```text
新分配路径：  (buffer_new, owns=true)
借用路径：    (buffer_arg, owns=false)
合流：        (buffer, owns)
末尾：        在 owns 为真且无需要保留的别名时释放
```

所有权分析中的 `unique` 表示释放责任可由一个 SSA `i1` 表示，不表示没有别名，也不表示该 i1 必为 true。合并无法由单一指示表达的情况需要进一步处理。不要把这类状态机械等同于 C++ `unique_ptr` 的对象模型。

`bufferization.dealloc` 同时考虑待释放的 memref、条件和需要保留的 memref 别名关系，后续降低成必要的比较、控制流与 `memref.dealloc`。它不是简单的“若此 SSA 值无 uses 就 free”。

```mermaid
flowchart LR
  T["tensor 值图"] --> B["One-Shot：复用与复制决策"]
  B --> M["memref 计算与分配"]
  M --> O["所有权传播：谁负责释放"]
  O --> D["bufferization.dealloc"]
  D --> L["条件与别名检查、memref.dealloc"]
```

## 13.10 把 pipeline 当作契约链阅读

常见思路是先消除可避免的 empty，再缓冲化，然后根据需求处理输出参数、等价返回、堆栈提升和释放。并非每个项目都必须执行全部选项。

基准的 `buffer-deallocation-pipeline` 包含：expand-realloc（不提前发出释放）、canonicalize、ownership-based-buffer-deallocation、canonicalize、buffer-deallocation-simplification、bufferization-lower-deallocations、cse、canonicalize。理解此顺序的重点是：先规范输入，建立所有权，再简化并落实释放，最后清理辅助操作。

不要把已经手工插满显式 dealloc 的 Toy IR 直接送入要求管理释放的 pipeline，期待它替你消除所有重复释放。先读输入约定。也不要复制来源列出的 `optimize-allocation-liveness` 选项到本地命令：来源已经说明 LLVM 18.1.8 没有该 pass。

**练习一。** 原 tensor 后面仍有使用，就一定不能原地缓冲化吗？

解析：不一定。要看使用是否读取会被修改的旧内容、执行顺序和别名证明，以及目标可写性。仅看 use 数量太粗糙。

**练习二。** 某操作完全覆盖目标每个元素，而且不读取目标初值。非原地时还一定要复制 destination 吗？

解析：不一定。新分配后完整写入即可。部分更新或累加读取旧值时，才需要相应初始内容。

**练习三。** `unique` 所有权状态能否保证 memref 没有 subview？

解析：不能。它描述释放责任能否由一个布尔 SSA 值表达；别名存在与否是另一类关系。

## 13.11 先判定操作读写什么，再决定是否需要 copy

对每个 tensor 操作数，缓冲化至少要问两道不同的问题：操作是否读取它的已有元素？结果是否可能通过写它的底层 buffer 实现？这两问不能合并成“操作用了这个参数”。

| 计算方式 | 读取 destination 旧元素吗 | 是否写 destination 对应的候选存储 | 不能原地时的初始化义务 |
| --- | --- | --- | --- |
| 用常量完整 fill | 不需要 | 是 | 新存储可直接完整写入 |
| 在已有张量中 insert 一个元素 | 要保留其他位置的内容 | 是 | 通常先保留旧内容，再写一个元素 |
| C←C+A×W 的累加 | 需要 C 的旧初值 | 是 | 必须取得正确累加初值 |
| 只 extract 一个元素 | 读取 | 不写 | 不因该读取本身创建新结果 buffer |

这里的“写”是缓冲化实现的候选内存效果，tensor SSA 源值仍没有被命令式修改。接口正是把这种将来的内存行为提前告诉分析器，以便在改写之前判断冲突。

如果一个自定义操作完整覆盖结果且不读取 destination，却把 read 错报为 true，框架可能生成不必要的 copy；如果需要保留旧内容却错报 false，新分配中的其他元素就可能没有定义。前者损失性能，后者破坏语义。所以应先独立验证读写模型，再观察 copy 数量，而不是不断调整接口返回值直到 copy 消失。

同时要检查可写性。一个 tensor 来自只读全局常量时，即使旧值已经没有后续使用，也不能直接写入只读存储。无冲突与可写是两个前提：没有旧读不意味着物理内存允许写，writable 声明也不能代替旧值冲突分析。

## 13.12 同一条旧值读取，位置变化为何改变复用机会

现在只调整第 13.6 节的操作顺序，把读取旧元素放到 insert 之前。读取一旦完成，其结果是独立的 i32 SSA 值；随后改变 buffer 不会追溯地改变已经算出的标量。完整对照输入如下：

```mlir
module {
  func.func @read_then_update(%old: tensor<3xi32>) -> (i32, i32) {
    %idx = arith.constant 1 : index
    %nine = arith.constant 9 : i32
    %oldValue = tensor.extract %old[%idx] : tensor<3xi32>
    %new = tensor.insert %nine into %old[%idx] : tensor<3xi32>
    %newValue = tensor.extract %new[%idx] : tensor<3xi32>
    return %oldValue, %newValue : i32, i32
  }
  func.func @update_then_read(%old: tensor<3xi32>) -> (i32, i32) {
    %idx = arith.constant 1 : index
    %nine = arith.constant 9 : i32
    %new = tensor.insert %nine into %old[%idx] : tensor<3xi32>
    %oldValue = tensor.extract %old[%idx] : tensor<3xi32>
    %newValue = tensor.extract %new[%idx] : tensor<3xi32>
    return %oldValue, %newValue : i32, i32
  }
}
```

两份 tensor 程序对 `[1,2,3]` 都应返回 `(2,9)`，只是操作次序不同。对第一份，内存实现可先 load 2 到标量，再在可写的旧 buffer 上 store 9，最后 load 新值；对第二份，若照程序顺序原地写，后面的旧值读取就会读到 9，需要通过新存储等方式保留旧版本。

这里不要把这个对照简化成“读后写永远安全、写后读永远危险”。真正条件还包括：读写是否指向同一别名集合、是否在可比较的控制流次序中、读取的是旧还是新 tensor 版本、其他使用是否仍需旧内容、候选是否可写。前后顺序只是本例中唯一改变的因素。

按本章已有命令启用函数边界 One-Shot 后，可以对比两函数的 alloc/copy。实验应从原输入分别运行，不先 canonicalize：否则新值 extract 可能被其他优化替成常量 9，改变待分析的 use-def 图。函数边界选项与布局约定也要固定，不能把配置变化造成的复制差异归因于操作顺序。

## 13.13 别名集合回答“可能同存储”，等价关系回答更多

设 `%whole` 是 A[4×5]，`%left` 是从 (0,0) 取出的 4×2 视图，`%right` 从 (0,3) 取出 4×2。它们来自同一底层分配，可能归入相关别名分析范围，却不代表所有元素访问相互冲突。视图不重叠的证明还依赖偏移、尺寸、步长和访问集合。

另一方面，两个值即使覆盖完全相同的字节，若形状或 strides 不同，也不能简单按相同逻辑下标互换。Equivalent 比“来自同一 malloc”更强；具体关系模型只在足够信息下给出这类结论。One-Shot 的复用决策沿 SSA 链维护这些关系，避免每到一个结果就从零猜测它可能来自哪里。

分析模型还必须考虑结果与多个输入相关的操作。例如条件选择的结果可能来自两个不同 buffer，不能只报告其中一边。否则后续对结果的写入可能破坏被漏报那一边的旧值。保守多报使框架更可能复制，漏报则可能让不安全复用通过。

**追加练习。** read_then_update 中 `%oldValue` 已在 store 之前加载出来，之后返回它时是否仍需要保留旧 buffer？

解析：仅为返回这个标量不需要，标量已经是独立 SSA 值。若函数还返回旧 tensor，或者后面有另一次通过旧 tensor 的读取，则重新出现保留旧存储内容的责任。要分析全部使用，不能只看当前一个 extract。

## 13.14 dealloc 的条件为何还要配合保留列表

设合流处得到 `%chosen` 和布尔所有权 `%owns`，同时另有 `%retained` 需要继续使用。即使 owns 为真，若 retained 与 chosen 指向同一分配，也不能在这里释放。`bufferization.dealloc` 把待释放对象、条件和保留对象一起考虑，就是为了处理这种情况。

再设待释放列表有两个不同 SSA memref，但它们底层分配相同。不能因为两项条件都为真就 free 两次；应综合别名关系决定一次释放，并继续传递适当的所有权信息。如果已能静态证明候选与保留对象不别名、候选之间也互不别名，后续简化可以去掉运行时比较；不能证明时，比较本身是正确性所需的工作。

这使“优化释放代码”有了明确含义：先由正确的所有权和别名语义建立安全释放，再利用静态事实减少条件判断，而不是先生成不安全 free 再期待优化器修好。函数返回、跨块合流、重复别名和借用参数，都是插入释放时必须同时考虑的边界。

## 验证范围

本章 keep_old 输入已通过 LLVM 18.1.8 解析和 One-Shot 缓冲化。实际输出先 alloc 和 copy，再向新 buffer 写 9；旧值从原参数 load，新值从新 buffer load。新增顺序对照也已缓冲化：先读后写函数没有 alloc/copy，先写后读函数包含各一条 alloc/copy。这些实验验证转换结构，没有执行函数的数值调用；没有运行所有权释放 pipeline。新增证据见[本轮深化验证](../review/depth-lowering.md)。详见[验证记录](../review/agent-lowering.md)。

## 本章来源与衔接

- [《深入理解编译器》第 9 章](../../insider-compiler/insider-compiler-ch9.md) §9.4：DPS、One-Shot、接口、空 tensor、所有权与 pipeline 的版本校订。
- [Toy 第 5 章](../../toy/aiversion/05-progressive-lowering.md) §7、§8、§11：独立结果分配及受限释放策略，用作通用化的起点。
- [《MLIR 编译器》第 3 章](../../mlir-compiler/mlir-ch3.md) §3.2：与单纯类型转换区分。

本章补入新旧 tensor 冲突时间表和动态所有权合流，明确复用决策、分配、复制、释放是不同责任。下一章继续追踪 memref 引用如何被结构化控制流携带，并最终变成描述符字段与地址计算。

---

[全书目录](../README.md) · [上一章](12-toy-to-affine.md) · [下一章](14-control-memory.md)
