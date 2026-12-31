# 从 C 的一个 if 追到 AArch64 的一条 bic

[第 3 章](../01-introduction/03.md) · [第 25 章](../05-program-analysis/25.md) · [第 32 章](../05-program-analysis/32.md) · [第 42 章](../07-code-generation/42.md) · [目录](../README.md)

给 [sumPositive](sum.c) 输入 3、−2、0、5。只看 4 次循环，问题就很明确。怎样跳过第二个数？翻开[实测汇编](aarch64/sum.s)，循环里只有一次决定是否继续循环的跳转。判断正负的跳转去了哪里？

## 1　先固定含义

用 [step.c](step.c) 和[第 3 章手写 IR](step.ll) 看单步。进入 join 的边决定了返回原 s 还是 s+x。下表中的四步可以一笔接一笔地核对。

| 轮次 | x | s 进入 | C 条件 | s 离开 |
|---:|---:|---:|---|---:|
| 0 | 3 | 0 | 真 | 3 |
| 1 | −2 | 3 | 假 | 3 |
| 2 | 0 | 3 | 假 | 3 |
| 3 | 5 | 3 | 真 | 8 |

对于普通非易变的数组元素，可以把每轮的增量写成 $`\max(x,0)`$。x 为负时加零，非负时加自身。此处假定累计的正数和不溢出。若正分支执行的动作是记录一条日志，就不能照搬这个替换。

## 2　把三个文件并排看

先看 [LLVM IR](aarch64/sum.ll) 的块 8。`%9` 是下标，`%10` 是和。读数交给 `%12`，紧接着的 `llvm.smax.i32` 取有符号最大值，`%14` 更新和。这个内建操作表达的是数学意图，不能据其形状断定运行时一定调用库函数。退出处的 φ 还考虑了 n 不为正的直接返回路径。

再看[选完指令后的 MIR](aarch64/sum.mir) 文件末尾的 `bb.3`。`%17:gpr32` 是装入的值，经过 `BICWrs` 成为 `%18`，再交给 `ADDWrr`。编号属于这一份机器函数，不能用数字把 IR 的 `%17` 和 MIR 的 `%17` 对上。追踪定义和使用才可靠。这里还有两个改变，一次后索引取数同时产生读数与更新后的地址，退出测试改用倒计数。MIR 中移位类型和数量可合并编码，不要把末尾的 159 当作移动 159 位。

最后读[汇编](aarch64/sum.s)，摘出循环的五条指令。下面保留顺序，略去布局标注。

```asm
.LBB0_2:
    ldr  w10, [x8], #4
    subs x9, x9, #1
    bic  w10, w10, w10, asr #31
    add  w0, w10, w0
    b.ne .LBB0_2
```

`ldr` 用旧地址读取 4 字节后让 x8 加 4。`subs` 减少剩余次数并写条件标志。`bic` 和这里的 `add` 都不更新这些标志，所以 `b.ne` 仍在问剩余次数是否非零。若随意把 `add` 改成会设置标志的 `adds`，一个前缀和恰好为零的数组就可能提前退出。

### 寄存器的名字在哪一步变了

想查 %17 到底去了哪里，可以在上面两份输出之间再停两次。从书目录运行以下命令，临时目录中会各留一份完整的机器函数。未装工具时直接打开下面两份随书快照即可。

```sh
work=$(mktemp -d)
llc -verify-machineinstrs -stop-before=virtregrewriter examples/aarch64/sum.ll -o "$work/before.mir"
llc -verify-machineinstrs -stop-after=virtregrewriter examples/aarch64/sum.ll -o "$work/after.mir"
```

两次都找到最后一个 `bb.4`。从 `LDRWpost` 看起，接着读 `BICWrs`、`SUBSXri` 和 `ADDWrr`。下面是原文件中清位指令的整行内容。等号左边写明结果去处，右边两个寄存器操作数都取旧值。

[改写前](aarch64/sum.before-ra-rewrite.mir)能看到两个虚拟名。

```text
%18:gpr32 = BICWrs %17, %17, 159
```

[改写后](aarch64/sum.after-ra-rewrite.mir)三处都是 `w10`。

```text
renamable $w10 = BICWrs killed renamable $w10, renamable $w10, 159
```

`killed` 说明这份输入值在本指令用完，两个源操作数都仍要读取。若把它理解成“读完第一个操作数就把寄存器清零”，第二次读就错了。看[第 44 章的读写对照](../07-code-generation/44.md)能把另外三只寄存器也找出来。特别留意这里的减计数还排在清位之后。最终汇编的顺序、跳转方向以及块号都可能在后续变化。

## 3　手算清位指令

将 w10 看作 32 个比特。算术右移 31 位会把最高位复制到每一位。[Arm 的 BIC 语义](https://support.arm.com/documentation/100076/0100/A64-Instruction-Set-Reference/A64-General-Instructions/BIC--shifted-register-?lang=en)是源一与移位后源二的按位取反做与。这里两份源都是 x，所以只要验证符号位的两种情况。

| x | 位型 | 算术右移后 | 取反后 | 与原位型相与 |
|---:|---|---|---|---|
| 3 | 00000003 | 00000000 | ffffffff | 00000003 |
| −2 | fffffffe | ffffffff | 00000000 | 00000000 |
| 0 | 00000000 | 00000000 | ffffffff | 00000000 |
| −2147483648 | 80000000 | ffffffff | 00000000 | 00000000 |

![正负两个输入如何经过移位、取反和与运算](../assets/lab-mask.svg)

位型以十六进制表示。符号位为零，掩码全一，保留 x。符号位为一，掩码全零，清掉 x。两类穷尽全部 32 位取值。这里直接按机器指令解释，不依赖 C 对负数右移的实现选择。[目标文件反汇编](aarch64/sum.dump)中，偏移 0x1c 的指令字为 `0aaa7d4a`。后面的 `b.ne` 从 0x24 回到 0x14，回退 16 字节，即四个指令间隔。

## 4　复现与核验

在本书目录执行。PATH 中需要有带 AArch64 后端的 LLVM 18.1.8 和同版本 Clang，另需宿主 C 编译器 cc。脚本先核对版本，将输出写入新临时目录，不覆盖书中快照。

```sh
bash scripts/llvm-lab.sh
python3 scripts/check_analysis.py --opt opt --clang clang
```

[脚本](../scripts/llvm-lab.sh)先组装、反汇编并验证第 3 章的 IR，随后在宿主上分别用 `-O0` 与 `-O2` 编译。step 的两个输入各遍历 −32 至 32，共 $`65^2=4225`$ 对。数组用[测试入口](check.c)遍历长度 0 至 6、取值 −2 至 2 的所有组合，共 $`1+5+\dots+5^6=19531`$ 组，再加固定三组。短数组另用绝对值公式求期望，不对 INT_MIN 求绝对值。第二条命令还从第 32 章抽取手写 SSA 做同样规模的交叉检查。

生成后端材料时，改以 `aarch64-unknown-linux-gnu` 为目标。编译选 `-O1 -fno-vectorize -fno-unroll-loops` 以便观察单个元素，llc 用默认优化流水线。该对象只用于反汇编。脚本还会读回书中保存的 IR 和 MIR 做校验，重新汇编随书的 `sum.s`，逐条对照 `sum.dump` 的机器码和助记符。**宿主测过的结果与交叉生成的结果分开记载**。具体版本、工具和验证范围见[实验记录](../review/VALIDATION.md)。

**想一想**　第二轮 x 是 −2，如果换成逻辑右移 31 位，算法还能工作吗？

<details>
<summary>用十六进制验算</summary>

逻辑右移后得到 1，取反为 fffffffe，与原值相与仍为 fffffffe。第二轮会把 3 加成 1。这个反例说明保留符号位恰好是替换成立的关键。

</details>

## 5　电脑上只有 Clang，能做哪些实验

先运行 `clang --version` 记下版本和目标。在 `llvm/fusion/` 或离线版的 `llvm/fusion-html/` 下运行。这里用系统默认的目标，不需要下载 LLVM 源码，也不依赖单独安装的 opt 和 llc。

```sh
work=$(mktemp -d)
clang -O1 -fno-vectorize -fno-unroll-loops -S -emit-llvm examples/sum.c -o "$work/sum.ll"
clang -O1 -fno-vectorize -fno-unroll-loops -S examples/sum.c -o "$work/sum.s"
cat "$work/sum.ll"
```

先在 `sum.ll` 找循环头，再按两条来路读 `phi`，最后找加载和加法。Apple Clang 17.0.0 在 arm64 macOS 上把取正数的条件写成了 `llvm.smax.i32`，与零取较大值就能把负数变为零。若看到 `select`，可以用 5、0、−2 分别试两边，核对它们送给加法的数。[第 44 章](../07-code-generation/44.md)还可以继续对照改写前后的寄存器。

[第 33 章](../05-program-analysis/33.md)的计数器另有一个小实验。把[原始 C](analysis/last.c)、[手写 IR](analysis/last.ll)与[检查程序](analysis/check_last.c)编到同一份可执行文件。两个函数名不同，可以拿同一个输入分别调用。

```sh
work=$(mktemp -d)
for n in 0 2; do
    clang -O"$n" examples/analysis/last.c examples/analysis/last.ll examples/analysis/check_last.c -o "$work/last$n" &&
    "$work/last$n"
done
```

上限至多为 1 时，第一次就返回 0。其余情况在 next 恰好等于上限时返回上限减一。检查程序用这条独立规则验算 `INT_MIN` 和从 −8 到 512 的整数，两档各应报告 522 例通过。手写 IR 没有指定目标，Clang 可能提示采用本机目标三元组。这个实验需要能编译并运行普通 C 程序的宿主环境，假设 int 为 32 位。观察具体寄存器时请保留版本与架构，避免拿不同环境里的编号逐字比较。
