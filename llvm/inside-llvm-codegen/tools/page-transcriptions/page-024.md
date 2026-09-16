IR 是编译优化的基础，本章将主要讨论 IR 相关知识。

## 2.1 IR 分类

在编译器的实现中，不同的阶段会根据不同的目的使用不同的 IR 表示，常见的 IR 分类如下。

### 2.1.1 树 IR

最典型的树 IR 就是 AST（Abstract Syntax Tree，抽象语法树）。AST 通常在编译器前端实现中使用，主要原因是高级语言的语法通常都使用上下文无关的文法。使用 AST 不但可以简单、直接地表达源程序的语法，还可以使用属性文法对原程序进行翻译，以生成供中端使用的 IR。例如 Clang 中就是使用 AST 对源程序进行分析，以代码清单 2-1 中的 add源码（整型加法）为例来看看 Clang 生成的 AST。

**代码清单 2-1 源码 add（2-1.c）**

```text
int add(int a, int b) {
    return a + b;
}
```

使用 Clang○一 进行编译，编译命令为 clang -cc1 -ast-dump 2-1.c，获得的 AST 如图 2-2 所示。

在 图 2-2 中， 整 个 函 数 是 一 个 复 合 节 点（CompoundStmt），该节点包含了 return 语句的节点（ReturnStmt）。而 return 节点又是由一个二元操作节点构成（add 是二元操作的一种类型）的，二元操作节点包含了两个表达式（都是 DeclRefExpr）。AST形式是非常自然的表达形式，它可以通过文法解析得到。

![图 2-2 AST 示例](assets/figures/p024-2-2.png)

**图 2-2 AST 示例**

### 2.1.2 线性 IR

线性 IR 使用如三元组、四元组或者自定义的 IR 描述。

LLVM 中端使用的 LLVM IR 是一种线性 IR，编译优化都是基于 LLVM IR 的。使用Clang 编译代码清单 2-1 可以获得线性 IR，编译命令为 clang -S -emit-llvm 2-1.c -o 2-2.ll，对应的 IR 如代码清单 2-2 所示。

○一 如果没有特殊说明，本书使用的编译工具（如 opt、LLDB 等）都基于 LLVM 15，另外 Clang 也会采用

对应的配套版本。
