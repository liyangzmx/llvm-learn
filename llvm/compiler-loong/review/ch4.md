# 第4章审阅记录

已逐块完整阅读原基线3448行，覆盖4.1—4.11正文、全部公式、练习、表格、代码转录、图旁说明和参考文献。按连续1—500、501—1000、1001—1550、1551—2050、2051—2550、2551—3050、3051—3448行阅读；对输出截断处单独补读。仅修订本章，未改总文件、图片或其他章节。

本轮共80项修复规则，实际替换98处。行号按替换当时定位，仅供查找；精确内容见改前/改后。

## 改动明细

### 1. 约第99行（1处）

改前：
```text
编译器应该如果处理错误
```
改后：
```text
编译器应该如何处理错误
```
依据：明确错字。

### 2. 约第109行（1处）

改前：
```text
$= \circ$
```
改后：
```text
$=$
```
依据：赋值运算符是等号，句末圆圈为误识别。

### 3. 约第206行（1处）

改前：
```text
在本书的其余部分将对文法符号的表示使用

```
改后：
```text
在本书的其余部分将对文法符号的表示使用下列约定：

```
依据：补齐被截断的引导句。

### 4. 约第231行（1处）

改前：
```text
\cdots |\alpha_{k}|
```
改后：
```text
\cdots |\alpha_{k}
```
依据：最后一个可选体后不应有分隔竖线。

### 5. 约第273行（1处）

改前：
```text
类似地, $\Rightarrow$ 表示“经过一步或多步推导出”。
```
改后：
```text
类似地, $\stackrel{+}{\Rightarrow}$ 表示“经过一步或多步推导出”。
```
依据：与前文零步或多步的星号闭包定义相配。

### 6. 约第283行（1处）

改前：
```text
我们用 $E \Rightarrow -(\mathbf{id} + \mathbf{id})$
```
改后：
```text
我们用 $E \stackrel{*}{\Rightarrow} -(\mathbf{id} + \mathbf{id})$
```
依据：该串需多步推导，见(4.8)。

### 7. 约第295行（1处）

改前：
```text
$\alpha \Rightarrow \beta_{lm}$
```
改后：
```text
$\alpha \underset{lm}{\Rightarrow} \beta$
```
依据：lm修饰推导箭头而非句型。

### 8. 约第296行（1处）

改前：
```text
$\alpha \Rightarrow \beta_{m}$
```
改后：
```text
$\alpha \underset{rm}{\Rightarrow} \beta$
```
依据：最右推导下标是rm且应在箭头下。

### 9. 约第476行（1处）

改前：
```text
$S \rightarrow 0$ $S \mid 1 \mid 0$
```
改后：
```text
$S \rightarrow 0S1 \mid 01$
```
依据：练习4.5.1及4.6.1重复同一文法，且样例000111与修复一致。

### 10. 约第514行（1处）

改前：
```text
    if stmt then stmt
    begin stmtList end
```
改后：
```text
    | if expr then stmt
    | begin stmtList end
```
依据：与该题首行条件语句及4.3.2文法对照，条件应为expr，补可选体分隔。

### 11. 约第521行（1处）

改前：
```text
$S \Rightarrow wXy \Rightarrow wxy$
```
改后：
```text
$S \stackrel{*}{\Rightarrow} wXy \stackrel{*}{\Rightarrow} wxy$
```
依据：无用符号定义讨论任意长度推导。

### 12. 约第628行（1处）

改前：
```text
两颗语法分析树
```
改后：
```text
两棵语法分析树
```
依据：量词错字。

### 13. 约第649行（1处）

改前：
```text
if-then-else 语句的无二义性方法
```
改后：
```text
if-then-else 语句的无二义性文法
```
依据：图4-10展示的是文法。

### 14. 约第653行（1处）

改前：
```text
存在一个推导 $A \Rightarrow A\alpha$
```
改后：
```text
存在一个推导 $A \stackrel{+}{\Rightarrow} A\alpha$
```
依据：一般左递归包括多步且须至少一步。

### 15. 约第664行（1处）

改前：
```text
T \rightarrow F T ^ {\prime} + \\ T ^ {\prime} \quad \rightarrow \quad + F T ^ {\prime}
```
改后：
```text
T \rightarrow F T ^ {\prime} \\ T ^ {\prime} \quad \rightarrow \quad * F T ^ {\prime}
```
依据：例4.17明确重复(4.2)，去掉多余+并恢复乘号。

### 16. 约第689行（1处）

改前：
```text
形如 $A \Rightarrow A$ 的推导
```
改后：
```text
形如 $A \stackrel{+}{\Rightarrow} A$ 的推导
```
依据：环定义需要一步或多步推导。

### 17. 约第716行（1处）

改前：
```text
因为该算法有 $\epsilon$ 产生式
```
改后：
```text
因为该文法有 $\epsilon$ 产生式
```
依据：产生式属于输入文法。

### 18. 约第804行（1处）

改前：
```text
表示并运算的字符 1
```
改后：
```text
表示并运算的字符 |
```
依据：上下文明确讨论竖线作为并运算符。

### 19. 约第865行（1处）

改前：
```text
选择的产生式是 $E \rightarrow \epsilon$
```
改后：
```text
选择的产生式是 $E' \rightarrow \epsilon$
```
依据：此处结点为E′，与(4.28)一致。

### 20. 约第943行（1处）

改前：
```text
图4-11c所示的树
```
改后：
```text
图4-14c所示的树
```
依据：当前示例树在图4-14，图4-11是算法。

### 21. 约第953行（1处）

改前：
```text
如果 α ⇒ ε, 那么 ε 也在 FIRST(α) 中。比如在图 4-15 中, A ⇒ cγ
```
改后：
```text
如果 $\alpha \stackrel{*}{\Rightarrow} \epsilon$, 那么 ε 也在 FIRST(α) 中。比如在图 4-15 中, $A \stackrel{*}{\Rightarrow} c\gamma$
```
依据：FIRST定义需要任意多步推导。

### 22. 约第976行（1处）

改前：
```text
$S \Rightarrow \alpha Aa\beta$
```
改后：
```text
$S \stackrel{*}{\Rightarrow} \alpha Aa\beta$
```
依据：FOLLOW定义需要任意多步推导。

### 23. 约第980行（1处）

改前：
```text
FIRST(X) = X。
```
改后：
```text
FIRST(X) = {X}。
```
依据：FIRST为集合。

### 24. 约第986行（1处）

改前：
```text
$F(X_{1})$
```
改后：
```text
$\mathrm{FIRST}(X_{1})$
```
依据：前后均为FIRST的计算，此处函数名缺失。

### 25. 约第999行（1处）

改前：
```text
放到该终结符号的FIRST集合中
```
改后：
```text
放到该非终结符号的FIRST集合中
```
依据：该句主语是可推导ε的非终结符号。

### 26. 约第1001行（1处）

改前：
```text
FOLLOW(E) = FOLLOW(E') = {}, \$}
```
改后：
```text
FOLLOW(E) = FOLLOW(E') = {), \$}
```
依据：右括号是FOLLOW元素，前文后文均明确说明。

### 27. 约第1093行（1处）

改前：
```text
FOLLOW( $E'$ ) = {}, \$ }
```
改后：
```text
FOLLOW( $E'$ ) = {), \$ }
```
依据：同例4.30。

### 28. 约第1035行（1处）

改前：
```text
$\beta \Rightarrow \epsilon$
```
改后：
```text
$\beta \stackrel{*}{\Rightarrow} \epsilon$
```
依据：LL(1)条件讨论可推导空串，而非仅一步。

### 29. 约第1035行（2处）

改前：
```text
$\alpha \Rightarrow \epsilon$
```
改后：
```text
$\alpha \stackrel{*}{\Rightarrow} \epsilon$
```
依据：同上，包含预测分析表构造说明。

### 30. 约第1093行（1处）

改前：
```text
$M[E, ()]$
```
改后：
```text
$M[E, (]$
```
依据：列索引是单个左括号终结符。

### 31. 约第1269行（1处）

改前：
```text
错误,略过)
```
改后：
```text
错误,略过+
```
依据：表4-23首行输入以+开头，下一行删除的也是+。

### 32. 约第1310行（1处）

改前：
```text
4.1.2节的算法(4.1)
```
改后：
```text
4.1.2节的文法(4.1)
```
依据：(4.1)为表达式文法。

### 33. 约第1312行（1处）

改前：
```text
一步或多步的推导 $A \Rightarrow A$
```
改后：
```text
一步或多步的推导 $A \stackrel{+}{\Rightarrow} A$
```
依据：补与文字一致的正闭包符号。

### 34. 约第1332行（2处）

改前：
```text
⑥ while e do begin
```
改后：
```text
② while e do begin
```
依据：两个输入示例编号应为①②。

### 35. 约第1420行（3处）

改前：
```text
\stackrel{\Rightarrow}{\Rightarrow}_{rm}
```
改后：
```text
\underset{rm}{\Rightarrow}
```
依据：叠放两个箭头的OCR错误，此处为单步最右推导。

### 36. 约第1516行（1处）

改前：
```text
1) $S \stackrel{*}{\Rightarrow} \alpha Az \stackrel{\Rightarrow}{\Rightarrow} \alpha \beta Byz \stackrel{\Rightarrow}{\Rightarrow} \alpha \beta \gamma yz$
```
改后：
```text
1) $S \underset{rm}{\overset{*}{\Rightarrow}} \alpha Az \underset{rm}{\Rightarrow} \alpha \beta Byz \underset{rm}{\Rightarrow} \alpha \beta \gamma yz$
```
依据：图4-29说明两个连续最右推导步骤。

### 37. 约第2015行（14处）

改前：
```text
\mathbb {S}
```
改后：
```text
\$
```
依据：全文这些黑板S均处于输入结束标记或LR(1)向前看位置；同段文字和分析表明确为$。

### 38. 约第1540行（1处）

改前：
```text
\mathbb{S}
```
改后：
```text
\$
```
依据：同上，格局输入末尾应是$。

### 39. 约第1599行（1处）

改前：
```text
练习4.2.2(a)
```
改后：
```text
练习4.2.2(1)
```
依据：练习编号在本文采用数字。

### 40. 约第1677行（1处）

改前：
```text
并且项 $B \to \gamma$ 不在
```
改后：
```text
并且项 $B \to \cdot \gamma$ 不在
```
依据：CLOSURE新增项点位于产生式体左端，见紧随解释与代码。

### 41. 约第1687行（1处）

改前：
```text
$\{[E' \to E]\}$
```
改后：
```text
$\{[E' \to \cdot E]\}$
```
依据：同段接着明确说初始项E′→·E。

### 42. 约第1837行（1处）

改前：
```text
ACTOIN
```
改后：
```text
ACTION
```
依据：函数名拼写错误。

### 43. 约第1857行（1处）

改前：
```text
ACTION $s_{m}, a_{i}$
```
改后：
```text
ACTION $[s_{m}, a_{i}]$
```
依据：补索引方括号，与其余三种动作一致。

### 44. 约第1928行（1处）

改前：
```text
另外两种 SLR 方法
```
改后：
```text
另外两种 LR 方法
```
依据：规范LR和LALR均不是SLR方法。

### 45. 约第1930行（1处）

改前：
```text
SLR 方法以 4.5 节介绍的 LR(0) 项和 LR(0) 自动机
```
改后：
```text
SLR 方法以 4.6.2 节介绍的 LR(0) 项和 LR(0) 自动机
```
依据：对应定义实际在4.6.2节。

### 46. 约第2085行（1处）

改前：
```text
$S \stackrel{*}{\Rightarrow} \alpha A w \stackrel{*}{\Rightarrow} \alpha \beta_1 \beta_2 w$
```
改后：
```text
$S \underset{rm}{\overset{*}{\Rightarrow}} \alpha A w \underset{rm}{\Rightarrow} \alpha \beta_1 \beta_2 w$
```
依据：有效项定义中最后一步应用该产生式，且为最右推导。

### 47. 约第2093行（1处）

改前：
```text
到 $B \rightarrow \gamma$ 有一个标号
```
改后：
```text
到 $B \rightarrow \cdot \gamma$ 有一个标号
```
依据：NFA状态是项而非无点产生式，点应位于左端。

### 48. 约第2106行（1处）

改前：
```text
\begin{array}{l} E ^ {\prime} \underset {r m} {\Rightarrow} E \\ \stackrel {\Rightarrow} {E} _ {r m} + T \\ \underset {r m} {\Rightarrow} E + T * F \\ E ^ {\prime} \underset {r m} {\Rightarrow} E \\ \stackrel {\Rightarrow} {E} _ {r m} + T \\ \underset {r m} {\Rightarrow} E + T * F \\ \Rightarrow_ {m} E + T * (E) \\ E ^ {\prime} \underset {m} {\Rightarrow} E \\ \stackrel {\Rightarrow} {E} _ {m} + T \\ \Rightarrow_ {r m} E + T * F \\ \Rightarrow_ {m} E + T * \mathbf {i d} \\ \end{array}
```
改后：
```text
\begin{array}{l} E^{\prime} \underset{rm}{\Rightarrow} E \underset{rm}{\Rightarrow} E+T \underset{rm}{\Rightarrow} E+T*F \\ E^{\prime} \underset{rm}{\Rightarrow} E \underset{rm}{\Rightarrow} E+T \underset{rm}{\Rightarrow} E+T*F \underset{rm}{\Rightarrow} E+T*(E) \\ E^{\prime} \underset{rm}{\Rightarrow} E \underset{rm}{\Rightarrow} E+T \underset{rm}{\Rightarrow} E+T*F \underset{rm}{\Rightarrow} E+T*\mathbf{id} \end{array}
```
依据：例4.50三条最右推导中的箭头/E错位；按相邻文字和表达式产生式恢复。

### 49. 约第2202行（1处）

改前：
```text
状态 2 包含项 $R \to L$
```
改后：
```text
状态 2 包含项 $R \to L \cdot$
```
依据：例4.48图4-39中归约项的点位于右端。

### 50. 约第2202行（1处）

改前：
```text
这个项对应于上面讨论的 $A \to \alpha$
```
改后：
```text
这个项对应于上面讨论的 $A \to \alpha \cdot$
```
依据：所指是前段的完成项。

### 51. 约第2208行（1处）

改前：
```text
$S \stackrel{*}{\Rightarrow} \delta A w \Rightarrow \delta \alpha \beta w$
```
改后：
```text
$S \underset{rm}{\overset{*}{\Rightarrow}} \delta A w \underset{rm}{\Rightarrow} \delta \alpha \beta w$
```
依据：LR(1)有效项的推导须是最右推导。

### 52. 约第2265行（1处）

改前：
```text
将 C 初始化为{CLOSURE}({[S' → ·S, $]});
```
改后：
```text
将 C 初始化为{CLOSURE({[S' → ·S, $]})};
```
依据：图4-40项集族是包含闭包结果的集合。

### 53. 约第2283行（1处）

改前：
```text
计算\{[S'→·S, \$]的闭包
```
改后：
```text
计算\{[S'→·S, \$]\}的闭包
```
依据：补集合右花括号。

### 54. 约第2298行（1处）

改前：
```text
I _ {1}: S ^ {\prime} \rightarrow S \cdot , \quad
```
改后：
```text
I _ {1}: S ^ {\prime} \rightarrow S \cdot , \quad \$
```
依据：前句已指定该LR(1)项向前看为$。

### 55. 约第2304行（2处）

改前：
```text
C \rightarrow \cdot d, \quad \\
```
改后：
```text
C \rightarrow \cdot d, \quad \$ \\
```
依据：I2/I6闭包中的向前看继承$。

### 56. 约第2322行（1处）

改前：
```text
I _ {5}: S \rightarrow C C \cdot , \quad
```
改后：
```text
I _ {5}: S \rightarrow C C \cdot , \quad \$
```
依据：由GOTO(I2,C)得到，继承$。

### 57. 约第2457行（1处）

改前：
```text
LRLA(1)
```
改后：
```text
LALR(1)
```
依据：名称字母倒置。

### 58. 约第2499行（1处）

改前：
```text
$\mathrm{GOTO}(I_{2}, C) = I_{6}$
```
改后：
```text
$\mathrm{GOTO}(I_{2}, c) = I_{6}$
```
依据：图4-41与前后句明确是小写终结符c。

### 59. 约第2511行（1处）

改前：
```text
# 0334
```
改后：
```text
`0 3 3 4`
```
依据：状态栈不是标题，恢复状态间隔。

### 60. 约第2515行（1处）

改前：
```text
# 0 36 36 47
```
改后：
```text
`0 36 36 47`
```
依据：状态栈不是标题。

### 61. 约第2520行（1处）

改前：
```text
0 3 6 3 6 8 9
```
改后：
```text
0\quad 36\quad 36\quad 89
```
依据：状态名是36/89而不是单个数位，见同段解释。

### 62. 约第2526行（1处）

改前：
```text
0 3 6 8 9
```
改后：
```text
0\quad 36\quad 89
```
依据：同上。

### 63. 约第2557行（1处）

改前：
```text
GOTO(CLOSURE( $\{[A\rightarrow\alpha\cdot\beta,a]\}$ , X)
```
改后：
```text
GOTO(CLOSURE( $\{[A\rightarrow\alpha\cdot\beta,a]\}$ ), X)
```
依据：补CLOSURE调用的右括号。

### 64. 约第2625行（1处）

改前：
```text
向前看符号 $从 I₀
```
改后：
```text
向前看符号 \$ 从 I₀
```
依据：该美元符号是字面结束标记，不能开启数学环境。

### 65. 约第2625行（1处）

改前：
```text
唯一被传播的新向前看符号是$ ,
```
改后：
```text
唯一被传播的新向前看符号是 \$ ,
```
依据：同上。

### 66. 约第2765行（1处）

改前：
```text
<td>( )</td><td>$</td><td></td><td>E</td>
```
改后：
```text
<td>(</td><td>)</td><td>$</td><td>E</td>
```
依据：图4-49 ACTION有6个终结符列，原表头合并括号并错置$。

### 67. 约第2841行（1处）

改前：
```text
<td colspan="2">( )</td>
```
改后：
```text
<td>(</td><td>)</td>
```
依据：图4-53两个括号各有独立ACTION列。

### 68. 约第2801行（1处）

改前：
```text
<td> $S \rightarrow iS$ </td>
```
改后：
```text
<td> $S \rightarrow iS \cdot$ </td>
```
依据：图4-50 I4为完成项，附近文字明确点位于尾端。

### 69. 约第2837行（1处）

改前：
```text
错误处理与过程
```
改后：
```text
错误处理过程
```
依据：多余字。

### 70. 约第3008行（1处）

改前：
```text
用 % { 和 } % 括起来
```
改后：
```text
用 %{ 和 %} 括起来
```
依据：Yacc声明分隔符由图4-58及4-59相互验证。

### 71. 约第3082行（1处）

改前：
```text
一个 Yacc 语义动作是一个 C 语句的序列。在一个语义动作中, 符号 \(\\\$ 表示和相应产生式头的非终结符号关联的属性值, 而 \(i\) 表示和相应产生式体中第 \(i\) 个文法符号(终结符号或非终结符号)关联的属性值。当我们按照一个产生式进行归约时就会执行和该产生式相关联的语义动作,因此语义动作通常根据 \(i\) 的值来计算 \(\\\$ 的值。在上面的 Yacc 规范中, 我们将两个 \(E\) 产生式
```
改后：
```text
一个 Yacc 语义动作是一个 C 语句的序列。在一个语义动作中, 符号 `$$` 表示和相应产生式头的非终结符号关联的属性值, 而 `$i` 表示和相应产生式体中第 $i$ 个文法符号(终结符号或非终结符号)关联的属性值。当我们按照一个产生式进行归约时就会执行和该产生式相关联的语义动作, 因此语义动作通常根据 `$i` 的值来计算 `$$` 的值。在上面的 Yacc 规范中, 我们将两个 $E$ 产生式
```
依据：Yacc属性记号被损坏为未闭合数学环境；下方代码明确使用$$、$1和$3。

### 72. 约第3112行（1处）

改前：
```text
yy1val
```
改后：
```text
yylval
```
依据：变量名与图4-58及邻段一致。

### 73. 约第3146行（1处）

改前：
```text
%left '+' '-''
```
改后：
```text
%left '+' '-'
```
依据：删除多余单引号，与正文声明及图4-61一致。

### 74. 约第3147行（1处）

改前：
```text
%left '*' '/''
```
改后：
```text
%left '*' '/'
```
依据：同上。

### 75. 约第3257行（1处）

改前：
```text
文件 first.1 中
```
改后：
```text
文件 first.l 中
```
依据：与紧随lex first.l命令一致，l误识别为1。

### 76. 约第3281行（1处）

改前：
```text
模式必须被写作 \n|，
```
改后：
```text
模式必须被写作 `\n|.`，
```
依据：图4-60及同句解释明确需换行或任意非换行字符。

### 77. 约第3410行（1处）

改前：
```text
Jonhson
```
改后：
```text
Johnson
```
依据：同章Yacc作者及参考文献20可对照。

### 78. 约第3410行（1处）

改前：
```text
Bi-son
```
改后：
```text
Bison
```
依据：换行连字符残留；参考文献10题名可对照。

### 79. 约第3412行（1处）

改前：
```text
基于 LL[1]
```
改后：
```text
基于 LL(1)
```
依据：文法类别记号，参考文献15题名可对照。

### 80. 约第3424行（1处）

改前：
```text
comp.compliers
```
改后：
```text
comp.compilers
```
依据：同条链接及主题可对照，字母颠倒。

## 保留待核

- 4.1.3的拼写错误示例把ellipseSize写成ellipseSize，原词与误词完全相同；缺少独立原页，不猜测作者原例。
- 练习4.2.8第2问称每个合法声明一个产生式且只有n!个，未计2^n种取值；可能另有因子化约定，保留原文待核原版。
- 练习4.4.5同一串aaaaaaaa同时列为可识别与不可识别，后一串很可能应为aaaaaa；未取得原页，保留待核。
- 练习4.6.1(3)引用练习4.2.2(3)，但文法分别为S→S(S)|ε与S→S(S)S|ε，差异影响二义性；暂保留，待原版确认。
- 4.4.2 FIRST计算规则的解释段称FIRST(Y1)所有符号都加入，未扣除ε，正式条款与串FIRST算法才给出必要条件。属于原文算法解释问题，未扩写修订。
- 图4-20算法仅检测栈空，未显式检查输入同时结束；未擅加算法步骤，原页另待核。
- 图4-21的自动text_image表格内容严重错位；图4-17以及多处自动Mermaid/text_image并非可靠重建（含将语法树误判为chemical的说明）。保留原图，未全量重绘。
- 图4-28、图4-38若干输入格遗漏结束标记$，图4-48跨行分组显示可能不齐；未全面重构表格。
- 4.7.6称列表表示法空间比矩阵少10%，疑为“少于矩阵的10%”转译问题，需原页核实。
- 4.9.2的优先级决策概述未说明相等且nonassoc时报错这一例外；保持历史原文，未扩写。
- 4.9.1链接命令末尾$^{-}$及若干正文上标疑是脚注标记损坏，缺少对应脚注资料，保留。

## 检查

- 使用上下文重复出现的文法、状态图说明和分析表交叉验证可确定的公式修复；没有升级历史性表述或改变算法框架。
- 对最终差异进行检查，确认仅针对已列出的局部错字、符号、索引及代码转录。

## 已查看的原图交叉证据

- 图4-17（`images/98a8303e76a2402cb63e1113d8f550bf22a82f8822bbf98971446cfffccffa00.jpg`）：E′→ε恰在右括号和$两列，支持FOLLOW(E′)修复；E→TE′在id和左括号两列，支持M[E,(]的列索引修复。
- 图4-41（`images/3279dea0f5db0842e746e4d27f701348c472306f0e0847e572037891b5c5abc6.jpg`）：亲自逐项查看I0、I1、I2、I5、I6、I7、I9的向前看符号均是$，I2在小写c上到I6，支持缺失$/黑板S及GOTO大小写修复。该图自动Mermaid确有转换错误，原图为准。
- 图4-59（`images/da1eb68270b3377185cb7742761639ff60792ca23b5f6bd321a17b5fe6f41b0a.jpg`）：原图声明为`%left '+' '-'`及`%left '*' '/'`，没有多余引号；动作清楚写着`$$ = $1 + $3`等，支持Yacc语义属性记号修复。
