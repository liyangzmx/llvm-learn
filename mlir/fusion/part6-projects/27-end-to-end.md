# 第 27 章 端到端实验：用可观察证据连接各层表示

读完一个 lowering 图，不等于已经知道故障发生在哪层。本章用小输入把编译过程切开，先预测，再运行，再解释差异。它既是全书的综合练习，也提供复查其他章节的方法。

我们采用两条互补路线：Toy 展示前端、内联、形状、循环、LLVM 和 JIT；社区 MLIR 的矩阵乘展示 TOSA/Linalg、缓冲化、循环和 translation。两条路线不是同一个工具的两种开关，更不能把 Toy 逐元素乘法当成矩阵乘。

## 27.1 环境和结果怎样记录

示例基准为 LLVM 18.1.8。第 1 章介绍如何复用已有构建；这里不重新配置 LLVM。假设当前位于仓库根目录：

```sh
export MLIR_BIN=/opt/llvm-project/build/bin
export FUSION_ROOT="$PWD/mlir/fusion"
export FUSION_LAB="$(mktemp -d /tmp/mlir-fusion-lab.XXXXXX)"
"${MLIR_BIN}/mlir-opt" --version
python3 "$FUSION_ROOT/tools/run_examples.py" \
  --bin-dir "$MLIR_BIN" --output-dir "$FUSION_LAB"
```

脚本保存每条命令的 stdout、stderr、退出状态和具体断言，最后写 `results.json`。正文的实际验证范围见 [验证记录](../review/VALIDATION.md)。有些 Toy dump 写 stderr，而 JIT 用户程序结果写 stdout，因此两者分别保存。

LLVM 18 也必须具有对应编译产物：系统里存在 `mlir-opt` 不意味着已经构建 `toyc-ch6`、`toyc-ch7`。缺工具应先定位已有构建或按第 1 章补必要目标，不能把系统另一个版本的二进制混入实验。

一个“成功”至少可以有四种不同含义：解析验证通过；某个转换获得期望结构；translation/LLVM verifier 接受；用户程序运行出正确数值。报告必须说具体是哪一种。

## 27.2 在执行前手算 Toy 程序

[transpose.toy](../examples/transpose.toy) 内容如下：

```toy
def transpose_twice(a) {
  return transpose(transpose(a));
}
def main() {
  var a = [[1, 2, 3], [4, 5, 6]];
  print(transpose(a));
  print(transpose_twice(a));
}
```

第一次 print 输出转置，按行是 `1 4`、`2 5`、`3 6`。第二次双转置恢复原矩阵，按行是 `1 2 3`、`4 5 6`。优化前后输出应该相同。

这里有两个独立检查点：第一次检查非方阵的下标方向，第二次检查内联和双转置消除是否保持语义。如果只选全零或方形恒等矩阵，一些写错的转换仍可能碰巧输出正确结果。

## 27.3 从调用和无秩类型开始观察

```sh
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=mlir 2> "$FUSION_LAB/toy-raw.mlir"
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=mlir -opt 2> "$FUSION_LAB/toy-opt.mlir"
```

raw 阶段应能看到 Toy 调用和 transpose。函数参数可能采用无秩张量，这允许前端先表达程序而不立即专门化所有函数。优化后，内联把调用点的值接入被调用函数体，形状推导得到足够具体的信息，规范化处理双转置。

不要只数行数。沿以下关系检查：原调用结果的使用者现在用了什么 Value；两个 print 是否都还存在；第一个输入是否为 3×2；第二个输入是否恢复 2×3。SSA 名字变了并不是错误，类型与 use-def 对应才是重点。

如果内联后仍有 cast，也不必立即判错。要看该 cast 是否承担无秩/有秩之间的信息过渡，以及后续规范化是否能消除。具体机制见第 8 章。

## 27.4 循环层验证的是元素对应与存储

```sh
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=mlir-affine 2> "$FUSION_LAB/toy-affine.mlir"
```

此时高层 transpose 应已由循环和访存实现，print 可以暂时保留。对于输出 `(j,i)`，必须读取输入 `(i,j)`。转置结果的范围分别是 j∈[0,3)、i∈[0,2)，而非继续用原 2×3 的循环范围。

检查分配、初始化和释放也要结合控制流。`memref.alloc` 的出现说明进入存储表示，不代表所有内存策略都已优化。一个正确但额外复制的程序，与错误地覆盖仍需使用的原缓冲区，是完全不同的问题。

第 12 章详细推导了 Toy 的逐操作转换，第 13 章说明为什么通用 bufferization 不能简化成把 tensor 字样换成 memref。本例只能验证 Toy 这条教学路径，不能替代对任意张量程序别名关系的分析。

### 27.4.1 不靠文件长度判断：亲手追踪本次实际的两个分配

本次 Affine 输出有两个分配：`%alloc` 的类型为 3×2，`%alloc_5` 为 2×3。名字只来自这份打印，后续重跑可改变。先依据类型确定角色：前者用于转置结果，后者用于原输入。

初始化有六条 `affine.store`，分别把 1、2、3、4、5、6 写入原输入。随后输出中的核心片段为：

```text
for arg0 in [0,3):
  for arg1 in [0,2):
    value = load alloc_5[arg1,arg0]
    store value into alloc[arg0,arg1]
print alloc
print alloc_5
```

这是按实际 IR 改写的读法，不是另一份可输入的 MLIR。令 arg0=2、arg1=1，读取原矩阵 [1,2] 的 6，写到结果 [2,1]。两层循环恰好执行 3×2=6 次，每个结果位置写一次。

第二个 print 为什么使用原分配？因为双转置的输出已经重写为原张量，所以不必再为它创建第二份转置副本。但第一个单转置仍要真正搬动元素；不能从“数据是常量”就推断它已经在 Toy 阶段折叠。

最后两个 dealloc 位于两次 print 之后。若把原输入分配在转置完成后立即释放，第二个 print 就会读取已释放存储。这个例子将 use-def、可观察输出与生命周期同时联系起来：优化消除了重复计算，却没有消除原值的后续使用。

## 27.5 LLVM 方言、LLVM IR 和运行分开看

```sh
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=mlir-llvm 2> "$FUSION_LAB/toy-llvm.mlir"
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=llvm 2> "$FUSION_LAB/toy.ll"
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/transpose.toy" \
  -emit=jit > "$FUSION_LAB/toy-result.txt" 2> "$FUSION_LAB/toy-jit.log"
```

第一份仍是 MLIR：有 `llvm.func`、`llvm.call`、LLVM 方言类型和块参数。第二份进入 LLVM 自己的 IR 语法，例如 `define`、`getelementptr`、`call`。第三步才调用生成的主函数并观察用户输出。

print 的实现涉及格式串、外部 printf 声明、逐元素调用与换行。声明了外部符号，不意味着运行时必定能解析它。JIT 的符号环境是又一个需要检查的边界。

本例的数值校验按输出 token 比较 `[1,4,2,5,3,6,1,2,3,4,5,6]`，忽略行尾空格。图示中的矩阵行列关系由输入和第 12 章下标推导解释；单纯 token 检查不负责验证任意输出排版。

## 27.6 一个必须保留内层转置的反例

[共享转置输入](../examples/03-shared-transpose.mlir) 来源于指定的 Toy 扩充教材。它让 inner=transpose(a)，outer=transpose(inner)，然后分别打印 inner 和 outer。

重写外层可以将 outer 的所有使用改成 a，但 inner 仍被单独打印。因此优化后应保留一个 transpose、两个 print。

```sh
"${MLIR_BIN}/toyc-ch3" "$FUSION_ROOT/examples/03-shared-transpose.mlir" \
  -emit=mlir -opt 2> "$FUSION_LAB/shared-after.mlir"
```

这个实验能抓住一种危险实现：匹配到双转置后，除了替换外层，还无条件删除内层。局部代数等式没有授予删除其他使用链的权利。第 7 章的 rewriter 和 use-def 原则在这里得到实际检查。

## 27.7 两种失败怎样帮助理解边界

[活跃 reshape 输入](../examples/05-live-reshape.toy) 可生成 Toy IR，但它在转置后把 3×2 重排为 2×3，并保持结果活跃。本地教学后端没有为这条非恒等 reshape 提供相应 Affine 模式。

```sh
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/05-live-reshape.toy" -emit=mlir
"${MLIR_BIN}/toyc-ch6" "$FUSION_ROOT/examples/05-live-reshape.toy" -emit=mlir-affine
```

第一条成功、第二条应失败，说明前端能表达的程序集合与该后端能处理的集合不同。若把非法 Toy 操作标成合法来压掉错误，后续阶段仍没有执行它的方法。

另一个输入 [invalid-shape.mlir](../examples/invalid-shape.mlir) 将 TOSA 矩阵乘的 K 维故意改得不相容。本次实际发现：仅用 LLVM 18 `mlir-opt` 解析验证时它被接受，运行 TOSA 到 Linalg 转换后，生成的 `linalg.batch_matmul` 才因 K 维不相容被 verifier 拒绝。初次检查通过不能证明全部张量语义都正确。

```sh
# 本地初次解析接受；不等于矩阵乘数学上合法。
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/invalid-shape.mlir"
# 转换后 Linalg verifier 发现归约维不相容，预期失败。
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/invalid-shape.mlir" \
  --pass-pipeline='builtin.module(func.func(tosa-to-linalg-named))'
```

这是形状契约被后一道验证发现，不是缺少转换模式。实验脚本分别检查初次接受和后续非零退出及错误诊断，不能把预期负例失败记为测试失败。

在调试时先区分这两类问题：IR 自身非法，还是合法 IR 超出当前转换的支持范围。

## 27.8 社区方言路线：先接入，再保留结构

第 23 章的 [TOSA 示例](../examples/tosa-matmul.mlir) 带一个大小为 1 的 batch 维。执行：

```sh
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/tosa-matmul.mlir" \
  --pass-pipeline='builtin.module(func.func(tosa-to-linalg-named))' \
  > "$FUSION_LAB/tosa-linalg.mlir"
```

查看 `linalg.fill` 与 `linalg.batch_matmul`。fill 提供零初值，batch_matmul 保留迭代和归约结构；此时没有必要已经出现每个标量 load/store。

接下来用一个二维 [Linalg 输入](../examples/matmul.mlir) 独立观察缓冲化。它计算 A[2×3] 与 W[3×4]，与第 16 章的数学例子一致：

```sh
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/matmul.mlir" \
  --one-shot-bufferize='bufferize-function-boundaries' \
  > "$FUSION_LAB/matmul-buffer.mlir"
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/matmul.mlir" \
  --one-shot-bufferize='bufferize-function-boundaries' \
  --convert-linalg-to-loops > "$FUSION_LAB/matmul-loops.mlir"
```

打开函数边界缓冲化，意味着参数/结果也需要转为存储表示。不要只读函数体而忽略签名改变。第一份应保留 `linalg.matmul`，操作数进入 memref；第二份把结构化运算展开为 SCF 和 load/store。

这是为了观察边界而选择的直接循环路线，没有做性能调优。第 18～22 章会在合适的抽象层先进行分块、向量化、GPU 映射；过早展开循环会失去方便的结构化变换入口。

### 27.8.1 缓冲化输出中的问号和未使用 cast 怎样解释

本次实际输出中，两个输入参数成为具有动态 stride/offset 的 MemRef，输出新分配是连续的 `memref<2x4xf32>`。输入 shape 仍静态，不意味着输入存储布局也必须完全静态：调用边界可以用描述符提供实际 stride 和 offset。

这样读取 A[1,2] 时，逻辑坐标仍是 `[1,2]`，地址由输入描述符决定。如果输入恰好行优先连续，stride 为 `[3,1]`；如果它是较大缓冲区的带间隙子视图，stride 可能不同。把函数参数上的 `strided<[?,?],offset:?>` 强行抹掉，并没有证明调用者的实际存储变连续。

本次缓冲化快照还出现一个没有用户的 memref.cast，而 return 直接返回 alloc。一次负责表示转换的 pass 不必把所有死操作清理到最终最简形式。下一步的其他模式或清理可能删除它；这不能解释为程序多执行了一次元素复制，因为 memref.cast 本身不搬动全部元素。

return 的 alloc 则不能在返回前 dealloc。它越过了函数边界，后续调用约定必须明确所有权和释放责任。当前实验只做编译验证，没有搭建完整调用方，因此不会把“IR 里没出现释放”简单判为局部函数泄漏，也不会宣称返回缓冲区自动释放。

### 27.8.2 用操作次数检查循环展开是否表达了预期算法

本次直接循环路线先执行 2×4=8 次输出清零，再执行 2×4×3=24 次乘加更新。每次更新读取一个 A、一个 W 和当前 C，写回一个 C；这是这份初始循环 IR 的逻辑操作次数，不是最终硬件事务数。

固定 C[1,2]，k=0、1、2 三轮读取 C 的上轮值，再更新它。若把清零放进 k 循环，将出现 24 次清零而非 8 次，最终每个输出只保留最后一项。若漏掉 k 维，类型可能仍合法，但只能算一个乘积。

这种计数不能证明任意变换正确，却是读长 IR 的有效第一步：先确认输出位置数、归约长度和初始化次数，再看循环交换或向量化如何改变执行组织。优化后的操作数可能更少，仍需通过元素公式说明覆盖保持。

## 27.9 把矩阵乘继续导出 LLVM IR

```sh
"${MLIR_BIN}/mlir-opt" "$FUSION_ROOT/examples/matmul.mlir" \
  --one-shot-bufferize='bufferize-function-boundaries' \
  --convert-linalg-to-loops --lower-affine --convert-scf-to-cf \
  --expand-strided-metadata --finalize-memref-to-llvm \
  --convert-arith-to-llvm --convert-func-to-llvm \
  --reconcile-unrealized-casts > "$FUSION_LAB/matmul-llvm.mlir"
"${MLIR_BIN}/mlir-translate" "$FUSION_LAB/matmul-llvm.mlir" \
  --mlir-to-llvmir > "$FUSION_LAB/matmul.ll"
"${MLIR_BIN}/opt" "$FUSION_LAB/matmul.ll" -passes=verify -disable-output
```

每一项对应一个尚未解决的表示问题：SCF 转为 CFG；MemRef 描述符与地址计算进入 LLVM；Arith 和函数边界转换；最后清理可协调的临时 cast。`reconcile-unrealized-casts` 不会实现任意缺失的类型转换，它只能清理符合条件的桥接关系。

当前实验对这条矩阵乘路线检查解析、转换、translation 和 LLVM verifier，没有通过运行时 ABI 调用它做数值执行。不能把 verifier 通过写成“矩阵乘实测正确”。Toy JIT 有真实数值校验，而这条社区路线的证据范围较窄。

## 27.10 逐章调试的记录模板

每次只改变一个关键条件，例如 shape、布局、pass 次序或某条 use。记录输入、命令、退出状态、关键 IR 与预期解释。遇到失败，找第一个不满足契约的边界：

| 现象 | 优先检查 |
|---|---|
| 文本读不进去 | 操作是否注册、版本语法、类型及 verifier |
| pass 没有改变任何东西 | 是否正确嵌套、模式是否注册、匹配前提是否成立 |
| 转换失败 | 非法操作、缺少模式、类型重映射和 materialization |
| 转换后又出现 cast | 用户尚需旧表示，或某条桥接没有具体实现 |
| 数值错误但 verifier 通过 | 索引、归约初始化、别名、同步与浮点契约 |
| JIT 找不到符号 | 外部函数 ABI、运行时库和符号注册 |
| 更慢了 | 重复计算、访存、资源占用、目标代码与实际测量 |

图和 IR 能说明变化，不能单独证明性能。对于 GPU、Triton、IREE，本教程给出机制和来源边界，没有把未执行的设备程序计入验证通过项。

### 27.10.1 把错误定位到第一条不成立的等式

假设一个 GPU 结果只有第一个工作组正确，后续块都重复第一块。先别从最后的 NVVM 文件逐条读起。列出预期坐标 `i=group_start+local_i`，检查进入设备 kernel 的块起点是否存在，再检查子视图是否把它带入，最后才检查 LLVM 地址。

若设备级 IR 已经忘记 group_start，那么低层忠实编译它仍会得到错误结果。反过来，高层索引正确、低层地址错误，才应进一步查描述符 offset、stride、字节单位与地址空间。每一层都能用同一个逻辑元素作参照，诊断路径就不会变成随机加 pass。

类似地，若动态广播只在尺寸相等时正确，先检查约束是否写成仅 `a==b` 而漏了为 1 的维；若空张量出错，再检查是否不当地用 max 取代了合法广播选择。章节 23 的小维度例子可以直接用于缩小问题。

### 27.10.2 一个实验只增加一个难点，怎样安排比较

先固定数据和 shape，仅开关一次优化，比较可观察输出；再固定优化，换成非方阵验证索引；再加入共享用户，检验重写是否误删；最后引入不支持操作，观察失败阶段。这四步分别隔离等价性、坐标、使用关系和支持范围。

结构体也采用同样安排：先测试嵌套常量能否消除，再用不同字段分别打印防止索引混淆，最后才讨论动态构造为何需要新表示。把嵌套、动态维、跨函数、GPU、量化同时加入第一个例子，失败时很难知道哪一个前提先出了问题。

因此完善教程的实验不只是不断扩大输入。更有用的是保存一条最小成功路径，每次增加一个因素，并在预期失败时解释它违反了哪一层契约。

## 27.11 最后的综合练习

**练习 1：** 删除第二个 print，优化后行数更少，是否能证明双转置重写更好了？

不能。程序可观察行为已经改变。比较优化必须保留相同输入程序与语义，而不是删除用户要求的工作。

**练习 2：** `mlir-translate` 报不支持某个操作，先改哪里？

先检查 translation 前的 MLIR，确认该操作是否应由某个 conversion pass 降低，以及该 pass 的嵌套、模式和类型转换是否完整。不能指望导出器自动替代整个 lowering pipeline。

**练习 3：** 对矩阵乘把 fill 移到 k 循环里面，为什么 verifier 可能仍通过？

类型、作用域和操作结构仍然合法，但每轮都清零破坏了累加语义。结构验证不能替代算法正确性推导。

**练习 4：** 接下来新增一个 `toy.neg`，怎样沿本书复用工作？

先明确逐元素取负的类型和形状契约，在 ODS 与方言中接入；为前端生成、打印验证、shape interface 补齐行为；如有 fold/规范化，证明等价并保护共享使用；为 Affine 元素回调添加标量取负，随后复用已有低层路径。最后设计非零、非方阵输入及非法类型负例，分别检查 IR 与数值，而不是只看新操作能打印。

## 来源与衔接

- [Toy 第 0 章](../../toy/aiversion/00-preflight.md)及[第 3～7 章](../../toy/aiversion/03-rewriting.md)：实验方法、共享 use、失败边界、JIT 与结构类型。
- [insider 第 8～11 章](../../insider-compiler/insider-compiler-ch8.md)：TOSA、Linalg、MemRef 与 LLVM 路线。
- [mlir-compiler 第 2～3 章](../../mlir-compiler/mlir-ch2.md)：工具入口、translation 和转换框架。

本章提供新的可重复脚本和实际运行边界；源资料过去的验证记录只作为历史参考，本次证据单独保存在 fusion 的 review 目录。

---

[全书目录](../README.md) · [上一章](26-iree.md)
