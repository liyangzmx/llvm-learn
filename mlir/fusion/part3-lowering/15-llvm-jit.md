# 第 15 章 LLVM 方言、翻译与 JIT：把最后一段边界走完整

到上一章为止，计算已经可以用循环、标量算术和内存访问表达。可是“所有张量操作都没有了”仍然不等于程序能运行：SCF 要展开，memref 要变成描述符与指针访问，函数和分支要接入 LLVM，打印要遵守外部 ABI，最后还需要机器代码和符号解析。

本章以 Toy 的二维转置打印收束前面的主线。重点仍是 MLIR 如何组织这些边界；LLVM 指令选择和寄存器分配不在本章展开。

## 15.1 LLVM 方言仍然属于 MLIR

以下是一份完整 LLVM 方言输入：

```mlir
module {
  llvm.func @add_one(%x: i32) -> i32 {
    %one = llvm.mlir.constant(1 : i32) : i32
    %r = llvm.add %x, %one : i32
    llvm.return %r : i32
  }
}
```

保存为 `add-one.mlir`，执行：

```bash
mlir-opt add-one.mlir -o checked.mlir
mlir-translate checked.mlir --mlir-to-llvmir -o add-one.ll
```

第一步仍在 MLIR 中解析并验证；第二步创建 LLVM 自己的 IR 对象。翻译后的核心可以手工写成：

```llvm
define i32 @add_one(i32 %x) {
entry:
  %r = add i32 %x, 1
  ret i32 %r
}
```

这是语义对应示意，不是声称工具一定打印 `entry` 这个块名。`llvm.mlir.constant` 没有变成一条“常量指令”，而是成为 LLVM 常量对象，直接用在 add 的操作数中。类似地，MLIR 的非入口块参数会在翻译时对应 phi，不存在必须先生成的 `llvm.phi` 操作。

因此至少要分清四个状态：高层 MLIR、多数为 LLVM 方言的 MLIR、LLVM IR、机器代码。`.mlir` 中出现 `llvm.` 前缀，只到第二个状态。

## 15.2 把 Toy 打印展开成标准操作，再一起合法化

Affine 阶段故意保留消费 memref 的 `toy.print`。LLVM lowering 为它生成：模块级格式字符串、外部 `printf` 声明、按形状遍历的 SCF 循环、最内层 memref.load 和 LLVM 调用。

这个模式没有必要一次手写所有 LLVM 分支和描述符。它先产生自己容易表达的中间操作，再由已有规则继续降低，形成闭环：

```mermaid
flowchart TD
  P["toy.print：输入 memref"] --> S["SCF 循环和 memref.load"]
  A["已有 Affine 计算"] --> S
  S --> C["CF 分支、Arith 算术、MemRef 访问"]
  C --> L["LLVM 方言函数、指针、分支、调用"]
  P --> G["printf 声明与全局字符串"]
  G --> L
```

Toy 的 LowerToLLVM 注册 Affine→通用结构、SCF→CF、Arith→LLVM、MemRef→LLVM、CF→LLVM、Func→LLVM 的模式，以及自定义 Print 模式。它使用 `LLVMTypeConverter`、`LLVMConversionTarget`，允许顶层 Module，然后执行 full conversion。

来源的 `populateAffineToStdConversionPatterns` 保留历史命名，不能据此在本地输出里寻找一个还存在的统一 `std` 方言。当前需要按实际操作归属观察 SCF、CF、Arith、MemRef、Func。

如果忘记 MemRef 转换规则，load/store 和分配描述符就无法完成；如果漏了 SCF→CF，打印新生成的循环会卡住。一个合法化 pass 的模式集合必须覆盖**自身模式引入的新依赖**，不能只覆盖输入已有操作。

## 15.3 一次二维 print 的执行顺序

B 的形状是 3×2，内容为 `[[1,4],[2,5],[3,6]]`。打印语义可写成：

```text
for i in [0,3):
    for j in [0,2):
        value = B[i,j]
        printf("%f ", value)
    printf("\n")
```

三次外层迭代分别打印一行。换行要在内循环结束后，不能放到每个元素后，否则得到六行；也不能只放到全部循环后，否则得到一行六个数。

来源实现对非最内层维度加入换行，因此一维输入只输出元素和空格，不额外补末尾换行；rank-0 输入没有循环，空索引 load 后打印一个元素。不要因为 shell 提示符接在输出后面，就判断 JIT 没完成。

为了生成模块级对象，模式需要临时改变插入点。`InsertionGuard` 保存当前位置，插入声明或全局字符串后恢复，否则下一条 load 可能意外被建在模块顶层。这里的 builder 状态管理关系到结构正确性，不只是代码风格。

## 15.4 printf 的 ABI 是计算结果进入外部世界的契约

Toy 声明的 printf 固定参数是格式字符串指针，另有可变参数，返回 i32。`"%f "` 三个可见字符加 NUL 共 4 字节，`"\n"` 加 NUL 共 2 字节；C 字符串必须以 NUL 结尾。

Toy 元素是 f64，正好对应 printf 的 `%f` 可变参数所期待的 double。若把 Toy 扩成 f32，不应把 f32 直接交给相同 varargs 路径，必须遵守默认参数提升等 ABI 要求。

生成 `llvm.func @printf` 声明只规定名字和类型，不实现 printf。运行时必须能解析这个符号。同样，memref.alloc/dealloc 的 lowering 可能依赖相应分配和释放函数。IR 验证通过只说明调用结构符合声明，无法证明进程中已有正确函数，也无法证明跨语言 ABI 一定匹配。

MemRef 函数边界也是 ABI。默认 LLVM lowering 可能把 memref 描述符按参数约定展开；多返回值可能打包成结构体；对接 C 时还可能需要 wrapper。不能拿 `memref<2x3xf64>` 当成一个 `double*` 直接塞进任意函数指针调用。本章 Toy main 无参数、无返回值，刻意避开了通用调用端参数打包的复杂性。

## 15.5 ModuleTranslation 如何连接两套对象模型

`translateModuleToLLVMIR` 在新的 `llvm::LLVMContext` 中创建 `llvm::Module`。`ModuleTranslation` 保存函数、基本块和值之间的映射，帮助操作翻译查询已经建立的 LLVM 对象。

以 `%r = llvm.add %x, %one` 为例：先查 `%x` 对应的 LLVM 参数，查 `%one` 对应的 LLVM Constant，使用 LLVM builder 创建 add，再把 `%r` 记录为新指令结果。这里再次出现“值映射”，但它连接的是 MLIR Value 和 LLVM Value，与第 11 章同一套 MLIR 内部的 conversion 重映射不同。

分支翻译也要建立块映射，非入口块参数还需把各前驱传入值组成 phi 的 incoming 项。模块中的全局对象和函数声明要以符号关系连接，而不是按文本把名字拼起来。

翻译通过 `LLVMTranslationDialectInterface` 分派给对应方言实现；接口中的 `convertOperation` 处理操作，`amendOperation` 可参与方言属性的翻译。注册方言与注册翻译接口是两件事：前者让 MLIR 认识操作，后者让导出器知道如何生成 LLVM IR。

这也说明“必须只剩 LLVM 方言才能翻译”是 Toy 选择的策略，并非 MLIR 通用翻译器的绝对规则。NVVM 等方言也可以通过专门翻译接口直接生成 LLVM IR。若某操作既没有被降低，也没有注册可处理它的翻译接口，导出就会失败。

模块的 `SymbolTable` 和 `IsolatedFromAbove` 提供结构边界，但不意味着没有外部链接依赖。一个不捕获外部 SSA 值的模块仍可以声明 printf，通过符号调用进程外部实现。

## 15.6 JIT 还要完成哪些工作

Toy 的执行路线可以概括为：初始化宿主目标支持，注册 Builtin／LLVM 翻译接口，配置 LLVM 优化 transformer，创建 `ExecutionEngine`，通过 `invokePacked("main")` 调用入口。

```mermaid
flowchart LR
  M["可翻译的 MLIR 模块"] --> T["翻译成 LLVM Module"]
  T --> O["LLVM 优化与目标配置"]
  O --> J["生成、链接并装载本机代码"]
  J --> S["解析 printf 等符号"]
  S --> I["invokePacked 调用 main"]
```

目标 triple 和 data layout 影响指针、索引、对齐与代码生成。来源使用宿主 TargetMachine，并通过 `ExecutionEngine::setupTargetTripleAndDataLayout` 设置模块。这不是一个“任意目标编译后直接在本机调用”的执行器：目标机器代码必须适合执行环境。

`invokePacked` 是执行引擎的打包调用入口，不等于把任何函数都转成 `void (*)()`。当前 main 没参数和结果，所以调用简单；带参数时要按引擎接口与函数包装约定传递。

AOT 路线则会输出目标文件，交给链接器和运行环境形成可执行程序。GPU 还涉及设备代码对象和宿主 launch 路径，后面 GPU 章节再处理。本章的主机 JIT 成功不提供 GPU 运行证据。

## 15.7 用同一个非方阵输入检查每一层

下面是完整 Toy 输入，可保存为 `transpose.toy`：

```text
def main() {
  var a<2, 3> = [[1, 2, 3], [4, 5, 6]];
  var b = transpose(a);
  print(b);
}
```

环境中的 `TOY_BUILD` 应按第 1 章设置为匹配版本的构建目录。新建一个实验输出目录后，可以分别执行：

```bash
"$TOY_BUILD/bin/toyc-ch6" transpose.toy -emit=mlir 2> stage-toy.mlir
"$TOY_BUILD/bin/toyc-ch6" transpose.toy -emit=mlir-affine 2> stage-affine.mlir
"$TOY_BUILD/bin/toyc-ch6" transpose.toy -emit=mlir-llvm 2> stage-llvm.mlir
"$TOY_BUILD/bin/toyc-ch6" transpose.toy -emit=llvm 2> stage.ll
"$TOY_BUILD/bin/toyc-ch6" transpose.toy -emit=jit > result.txt 2> jit-errors.txt
```

每条命令都要检查退出状态；前一步失败留下的文本可能是诊断，不能继续当有效 IR 输入。Toy 的 IR dump 写 stderr，而 JIT 的 printf 输出写 stdout；`mlir-opt -o` 和 `mlir-translate -o` 的常规输出习惯又不同。混用重定向常使读者拿着空文件误判编译器没有工作。

各阶段的观察任务不同：

| 阶段 | 主要检查 | 不应据此推断 |
| --- | --- | --- |
| Toy | 张量常量、转置、打印及其类型 | 已经选择内存布局 |
| Affine | memref 分配与初始化，两层转置循环，打印输入为 memref | 后续 LLVM 优化后仍保留相同循环结构 |
| LLVM 方言 | 函数、调用、全局字符串，完整合法化 | 已经是机器代码 |
| LLVM IR | define、call、目标信息和低层控制流 | 外部符号已经可运行 |
| JIT | 三行分别为 1 4、2 5、3 6 | 所有输入和硬件都已验证 |

本例在 LLVM 18.1.8 的 Ch6 编译器中，无论是否开启 `-opt`，`-emit=mlir` 都保留一个 `toy.transpose`，`-emit=mlir-affine` 都生成两层 `affine.for`。Ch6 的转置操作没有实现常量转置 fold；双转置消除模式也不适用于这里的单次转置。因此本例可以直接观察第 12 章推导的反向 load 索引。第 12 章的独立参数函数则方便把同一循环核心单独交给 `mlir-opt` 检查。后续 LLVM 优化可能继续简化循环和常量计算，必须与此处的 Toy／Affine 停止点分开观察。

预期 stdout 为六位小数形式，每个数后带空格：

```text
1.000000 4.000000 
2.000000 5.000000 
3.000000 6.000000 
```

开启 `-opt` 再执行一次，数值结果应相同。本例在 Toy／Affine 停止点保留上述转置与两层循环；继续到 LLVM 优化阶段时，常量、循环和分配可能进一步简化。比较时应注明停止点，不能将后端简化归因为上游的常量转置 fold。

## 15.8 两套优化服务于不同信息

MLIR 层知道某操作是转置、矩阵乘、张量切片或规则循环，适合做这些结构直接支持的变换。LLVM 层看到更具体的地址和标量运算，可以继续做常量传播、全局值编号、加载／存储优化、循环强度消减和目标相关工作。

因此 MLIR 做过优化后，LLVM 再优化不自动表示重复；反过来，也不能无条件把所有优化都在两层重复跑。要看高层结构是否仍可用、代码尺寸、编译时间和产物收益。

Toy 的 `-opt` 同时影响一些 MLIR 附加优化和 LLVM 优化等级，所以一次开关对比不等于单独证明某个 loop fusion 的效果。研究某个 pass 时，固定输入和其他阶段，只改变该 pass，并保存前后 IR。

## 15.9 让错误停在正确的边界

| 现象 | 首先检查什么 |
| --- | --- |
| `failed to legalize toy.reshape` | 上游是否消除、是否缺 lowering，而不是先怀疑 JIT |
| unresolved materialization | 类型桥、函数／块参数和保留消费者 |
| 无翻译接口或不能翻译操作 | 剩余方言和 translation interface 注册 |
| LLVM verifier 报类型／控制流错误 | 对象映射、签名、phi／分支与 ABI lowering |
| JIT 外部符号找不到 | 运行库、符号可见性和装载环境 |
| 执行成功但转置结果错误 | 索引、布局、别名、数值语义 |

Pass IR 插桩可打印前后状态，`-mlir-print-ir-after-failure` 帮助定位失败后的结构。若需要模块范围打印，还应遵守来源描述的禁用并发约束。不要用一大份混杂 stderr 的日志代替阶段边界；保存可重放的最小输入更有帮助。

**练习一。** 为什么 LLVM 方言的常量没有一一变成 LLVM 指令？

解析：LLVM 用常量对象作为操作数；MLIR 采用操作结果承载相应 SSA 值。翻译连接两套对象模型，不是逐字替换操作名。

**练习二。** `llvm.func @printf` 验证通过，运行仍说符号缺失，应该加什么 lowering？

解析：不一定需要新的 lowering。声明已存在时，应检查运行时符号解析和链接／加载；只有签名或调用约定不正确时才回到 ABI 转换。

**练习三。** 本例输入全是常量，为什么 Affine IR 仍有两层转置循环？如果另一份输出没有循环，应先核对什么？

解析：常量输入不自动带来常量折叠。Ch6 的转置没有常量 fold，单次转置也不符合双转置消除模式，所以这里仍由 lowering 生成两层循环。另一份输出若没有循环，先核对输入、编译器版本、停止点和额外 Pass；LLVM 后续优化中的循环简化不能证明 Toy 上游执行过常量转置 fold。

## 15.10 用一次 MemRef 调用看见两种 ABI

Toy 的无参数 main 容易执行，却隐藏了数组跨函数边界的复杂性。下面新增一个完整实验：从调用者传入的 2×3 数组读取 A[i,j]。它不分配、不释放数组，调用者须提供有效、初始化且符合类型布局的存储，并保证 i、j 在界内。

```mlir
module {
  func.func @read_entry(%a: memref<2x3xf64>, %i: index, %j: index) -> f64
      attributes {llvm.emit_c_interface} {
    %x = memref.load %a[%i, %j] : memref<2x3xf64>
    return %x : f64
  }
}
```

将它保存为 `read-entry.mlir`，运行下面的独立转换实验：

```bash
mlir-opt read-entry.mlir --finalize-memref-to-llvm \
  --convert-func-to-llvm --reconcile-unrealized-casts -o read-entry-llvm.mlir
mlir-translate read-entry-llvm.mlir --mlir-to-llvmir -o read-entry.ll
```

在本地 64 位索引配置下，内部 `read_entry` 不接收一个裸数组指针，而是九个参数：

| 参数位置 | 含义 | 类型 |
| --- | --- | --- |
| 0 | allocated pointer | ptr |
| 1 | aligned pointer | ptr |
| 2 | offset | i64 |
| 3、4 | sizes[0]、sizes[1] | i64、i64 |
| 5、6 | strides[0]、strides[1] | i64、i64 |
| 7、8 | 原来的 i、j | i64、i64 |

这是默认 MemRef 参数字段展开，不是所有结构体类型一律如此。函数内可以把字段重新组成描述符，供标准 load lowering 使用。

`llvm.emit_c_interface` 还令 Func→LLVM 转换生成 `_mlir_ciface_read_entry`。这个包装入口接收三个参数：描述符的指针、i、j。它从描述符内存 load 出结构体，再 extract 各字段，调用九参数内部函数并返回 f64。这里的第一个指针指向**描述符对象**，不是指向 A 的第一个 f64。

这两种签名不是“哪个才是真的”之争：内部展开形式便于编译器统一传递字段，C 接口包装提供另一种可由外部构造的调用边界。外部代码若对着内部函数按三个参数调用，或者向包装函数传入数据指针而非描述符指针，都不满足 ABI。

## 15.11 静态类型的信息不会被调用者随意覆盖

本例类型为默认连续的 `memref<2x3xf64>`，所以合法描述符应与 shape=[2,3]、offset=0、strides=[3,1] 一致。转换后的地址计算可以直接利用这些静态事实：本次输出使用 `i*3+j` 的 f64 元素 GEP，而不从描述符读取任意运行时 stride。

因此，把第 14 章 offset=5、strides=[8,2] 的通用视图描述符塞给这个接口，不会强迫内部函数按新布局读取。调用者违反了静态类型承诺，生成代码仍有权按固定布局解释。需要接受一般视图时，应从源签名选择允许动态 offset/stride 的 MemRefType，并相应转换整个调用边界。

这也说明 LLVM opaque pointer 不是“只剩一个地址所以类型不重要”。虽然两个 ABI 参数都打印 ptr，指向描述符和指向数据的角色完全不同；size、stride、地址空间、元素解释及调用约定仍由操作和协议规定。

**追加练习。** A 为 `[1,2,3,4,5,6]` 连续 f64 数据，调用 C 包装入口读取 A[1,2]。应向第一个参数传什么？

解析：构造符合本基准布局的 rank-2 描述符，使其 allocated/aligned 指针指向相应存储，offset=0、sizes=[2,3]、strides=[3,1]，传入该描述符对象地址，再传 i=1、j=2。内部元素偏移为 5，应读取 6。这里仅说明 ABI 数据关系；本章没有把这份包装例另接 C 程序运行，实际证据是转换与翻译结果。

## 15.12 C 包装入口与 JIT packed 入口不要混为一层

`llvm.emit_c_interface` 的包装是 Func→LLVM 阶段明确生成的 IR，解决上述 MemRef 字段和 C 风格参数之间的连接。`ExecutionEngine::invokePacked` 则使用执行引擎的打包调用协议，把参数存储等传给相应的可调用入口。这是两个不同的适配层，名字里都有“包装”并不意味着参数格式相同。

当原函数带结果时，还需确定结果如何被接收。LLVM 函数最多直接返回一个值，多个 MLIR 结果通常先组成一个聚合结果；某种外部或 packed 调用协议又可能把结果交给调用者准备的存储。不能拿着源层的多结果列表，直接按普通 C 的多个 return 值调用。

最容易检查的办法是从真实生成签名反向做表：入口符号是什么、每个参数属于标量还是指针、指针指向数据还是描述符／参数存储、结果通过返回值还是指定存储交出、谁拥有这些对象的生命周期。源类型、LLVM 类型和宿主调用代码三张表对齐后，再调试数值算法。

本章 Toy main 没有参数和结果，因而不需要额外传入参数数组元素；这只是当前例子的简化。不要把它推广为“任意 MLIR 函数只要 invokePacked 一个名字就能自动从 Python/C++ 的普通值推断 ABI”。

## 15.13 在两个不同出口检查正确性

对新增 read_entry 例，MLIR verifier 首先检查 source load 的秩、索引数量和类型；转换检查相应 MemRef 与函数表示是否得到处理；LLVM IR 翻译把结构与调用映射为 LLVM 对象。到这里可以确认静态链条形成，但没有验证外部调用者真的提供了合法地址、大小和初始化数据。

对本章 Toy 例，JIT 额外完成了运行验证：给定的六个常量按正确转置顺序输出。不过它没有覆盖一般 MemRef 参数 ABI，因为入口是无参数 main。两个实验各提供一部分证据，不能用其中一个的运行成功替另一个未经执行的调用边界背书。

这种证据分层也适用于后面的 GPU：目标转换成功说明编译器能构造下层表示，设备运行则还需要正确 launch、内存、同步与硬件支持。分别标清这些出口，读者就能根据失败位置选择下一步检查。

## 验证范围

新增 read_entry 已完成 MemRef／Func→LLVM 转换和 LLVM IR 翻译，确认九参数内部函数与三参数 C 包装入口；未执行外部 C 调用，见[本轮深化验证](../review/depth-lowering.md)。本章 add_one 已解析并翻译为 LLVM IR；非方阵 Toy 输入的四个输出阶段均成功，JIT 在开启和关闭 -opt 时都输出三行 1 4、2 5、3 6。测试使用本机 LLVM 18.1.8 现有构建；不包含 GPU 或外部函数参数 ABI 的运行验证。详见[验证记录](../review/agent-lowering.md)。

## 本章来源与衔接

- [Toy 第 6 章](../../toy/aiversion/06-llvm-and-jit.md)：Print lowering、转换模式闭环、翻译接口、ExecutionEngine、输出通道和 ABI 边界。
- [《MLIR 编译器》第 2 章](../../mlir-compiler/mlir-ch2.md) §2.4–2.5：ModuleTranslation、操作翻译分派以及目标产物边界。
- [《深入理解编译器》第 11 章](../../insider-compiler/insider-compiler-ch11.md) §11.1：LLVM 方言与 LLVM IR 的对象差异和多层优化。
- [《深入理解编译器》第 5 章](../../insider-compiler/insider-compiler-ch5.md) §5.1.7：IR 打印与失败诊断。

本章增加同一非方阵输入的阶段检查清单，并把转换、翻译、链接、运行四类失败分开。到这里 Toy 的主机执行链闭合；下一部分回到更适合高性能优化的结构层，用 Linalg 的矩阵乘系统讨论索引映射、分块、融合和向量化。

---

[全书目录](../README.md) · [上一章](14-control-memory.md) · [下一章](../part4-structured/16-linalg.md)
