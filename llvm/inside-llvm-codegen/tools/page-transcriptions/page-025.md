**代码清单 2-2 代码清单 2-1 对应的 IR（2-2.ll）**

```text
define i32 @add(i32 %0, i32 %1) {
    %3 = alloca i32, align 4
    %4 = alloca i32, align 4
    store i32 %0, i32* %3, align 4
    store i32 %1, i32* %4, align 4
    %5 = load i32, i32* %3, align 4
    %6 = load i32, i32* %4, align 4
    %7 = add nsw i32 %5, %6
    ret i32 %7
}
```

线性 IR 的表达能力非常完备，每一条 IR 语句都完成一个简单的功能，例如对上述 IR功能的解析如代码清单 2-3 所示。

**代码清单 2-3 代码清单 2-1 对应的 IR 解析**

```text
define i32 @add(i32 %0, i32 %1) {
    %3 = alloca i32, align 4；分配一个栈变量，类型是i32，4字节对齐，用虚拟寄存器%3表示变量地址
    %4 = alloca i32, align 4；分配一个栈变量，类型是i32，4字节对齐，用虚拟寄存器%4表示变量地址
    store i32 %0, i32* %3, align 4；将参数%0存放在%3的栈变量中
    store i32 %1, i32* %4, align 4；将参数%1存放在%4的栈变量中
    %5 = load i32, i32* %3, align 4；将%3的栈变量加载到虚拟寄存器%5中
    %6 = load i32, i32* %4, align 4；将%4的栈变量加载到虚拟寄存器%6中
    %7 = add nsw i32 %5, %6；将两个虚拟寄存器%5、%6进行相加，结果放在虚拟寄存器%7中
    ret i32 %7；返回%7
}
```

### 2.1.3 图 IR

图 IR 使用图表示源程序，由于通过图可以较为方便地得到程序的控制流，这将有利于编译优化过程。CFG（Control Flow Graph，控制流图）就是典型的图IR。在某些编译器中还有一些其他的图 IR 表示，例如JVM 的 C2 编译器、V8 的 TurboFan 编译器都采用 sea- of-node 的图 IR。图 2-3 展示了一个 while 循环对应的CFG。

![图 2-3 CFG 示意图](assets/figures/p025-2-3.png)

**图 2-3 CFG 示意图**

假设有一个示例函数 factor，用于计算 n 的阶乘，其源码如代码清单 2-4 所示。

**代码清单 2-4 阶乘运算示例源码 factor**

```text
1 int factor(int n) {
2     int ret= 1;
3     while (n > 1) {
```
