# 第 6 章审校记录

覆盖：逐节阅读全文、公式、代码、表格及练习；对图的文本转写检查，原图不改。以本章上下文及相邻章节为主要依据。

修补：32 类局部修正（按下列条目计，重复出现次数另列）。

- `(x + y) - ((x + y) * (x - y))) + ((x + y) * (x - y))` → `(x + y) - ((x + y) * (x - y)) + ((x + y) * (x - y))`（1 处）：练习 6.1.1 多一个右括号
- `6.1.4给出了一棵树的实例` → `图6-14给出了一棵树的实例`（1 处）：6.1 无第 4 小节，前文对应类型树为图 6-14
- `aray(` → `array(`（2 处）：类型构造算子拼写，与全文定义一致
- `wiversal quantifier` → `universal quantifier`（1 处）：全称量词英文拼写
- `Addr widen(Addr a, Type t, Type w)
` → `Addr widen(Addr a, Type t, Type w) {
`（1 处）：与已有结束花括号配对
- `(\alpha_ {1} \rightarrow \alpha_ {2}) \times l i s t (\alpha_ {1}))` → `((\alpha_ {1} \rightarrow \alpha_ {2}) \times l i s t (\alpha_ {1}))`（1 处）：例 6.18 合一后的函数参数类型漏左括号
- `$B_{1}\&\&B_{1}$ 的翻译方法` → `$B_{1}\&\&B_{2}$ 的翻译方法`（1 处）：对应图 6-37 的两个不同分量
- `ifFlase` → `ifFalse`（1 处）：指令拼写
- `\text{flase}` → `\text{false}`（1 处）：布尔常量拼写
- `$E, n, rvalue$` → `$E.n.rvalue$`（1 处）：对象属性和方法访问符号
- `$E, n$` → `$E.n$`（2 处）：与同节 E.n.jump 一致
- `包含 max - min 个“桶”的数组` → `包含 max - min + 1 个“桶”的数组`（1 处）：闭区间 min 到 max 含两个端点
- `$pop()$ ) 的类型` → `$pop()$ 的类型`（1 处）：多余右括号
- `Fedman[2]` → `Feldman[2]`（1 处）：本章参考文献 2 的姓名
- `1) x = a[i] + b[j]  
2) x = a[i][j] + b[i][j]  
!3) x = a[b[i][j]][c[k]]

` → ``（1 处）：练习6.4.3的三个赋值语句错位到了6.4.1后，移回原题
- `练习 6.4.3：使用图 6-22 所示的翻译方案来翻译下列赋值语句：` → `练习 6.4.3：使用图 6-22 所示的翻译方案来翻译下列赋值语句：

1) x = a[i] + b[j]  
2) x = a[i][j] + b[i][j]  
!3) x = a[b[i][j]][c[k]]`（1 处）：恢复题目与语句的局部对应关系
- `id $E_{1}, E_{2}, \cdots, E_{n}$` → `id$(E_{1}, E_{2}, \cdots, E_{n})$`（1 处）：Fortran风格数组引用缺圆括号
- `top.get(\mathbf{id.lexeme)$` → `top.get(\mathbf{id.lexeme})$`（2 处）：图6-22两处缺关闭mathbf的花括号
- `一个布尔表达式 $B$ 被翻译为一个三地址指令` → `一个布尔表达式 $B$ 被翻译为一个三地址指令序列`（1 处）：紧接着例子包含条件跳转和goto两个指令
- `if (a==b && c==d || e==f) x == 1;` → `1) if (a==b && c==d || e==f) x = 1;`（1 处）：练习6.6.4缺序号且赋值误写比较
- `if (a==b || c==d || e==f) x == 1;` → `if (a==b || c==d || e==f) x = 1;`（1 处）：同题赋值误写比较
- `if (a==b && c==d && e==f) x == 1;` → `if (a==b && c==d && e==f) x = 1;`（1 处）：同题赋值误写比较
- `100: if x < 100 goto \_  
goto` → `100: if x < 100 goto \_  
101: goto \_`（1 处）：例6.24缺指令号和回填占位符，图6-45可核
- `102: if x > 200 goto \_  
goto` → `102: if x > 200 goto \_  
103: goto \_`（1 处）：同上
- `if x != y goto \_  
goto` → `104: if x != y goto \_  
105: goto \_`（1 处）：同上
- `控制流到达 100 和 104 位置上的跳转指令` → `控制流从 100 或 104 位置上的条件跳转指令跳出`（1 处）：二者是或关系，且到达条件指令本身不等于条件成立
- `控制流到达 103 和 105 位置上的跳转指令` → `控制流到达 103 或 105 位置上的跳转指令`（1 处）：两个假出口为或关系
- `计算 reach() 的代码` → `计算 readch() 的代码`（1 处）：与for循环增量表达式一致
- `T, type = C.type` → `T.type = C.type`（1 处）：图6-15属性访问符号
- `Simple molecular structure diagram with labeled atoms a, b, c, d and asterisks indicating positions` → `表达式 a + a * (b - c) + (b - c) * d 的有向无环图。`（1 处）：自动图描述误把表达式DAG称为分子
- `Simple molecular structure diagram with labeled atoms and bonds` → `表达式的有向无环图及其对应的三地址代码。`（1 处）：按图6-8图题纠正自动描述
- `This diagram illustrates a neural network architecture with input (int) and output (T) nodes, showing data flow through type and width configurations to generate outputs.` → `数组类型 int[2][3] 的语法制导翻译，显示 type 和 width 属性的传递。`（1 处）：按图6-16及正文纠正自动描述

保留/未决：
- 图 6-4 含未编号的 T→T₁*F，且没有 F 的展开；其余产生式保留旧文法编号。缺少本表原图，不能确定应如何恢复完整文法，保留待核。
- 6.5.2 对 Java 拓宽转换“保持原有信息”的表述过于概括；未在小修中扩写语言规范。
- 多处 `<details>` 的自动 Mermaid 转写不可靠，原图保留。
