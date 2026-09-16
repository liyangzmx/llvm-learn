# 附录 A 一个完整的编译器前端

这个附录给出了一个完整的编译器前端，它是基于2.5节至2.8节中非正式描述的简单编译器编写的。和第2章的主要不同之处在于，这个前端像6.6节中描述的那样为布尔表达式生成跳转代码。我们首先给出源语言的语法。描述这个语法所用的文法需要进行调整，以适应自顶向下的语法分析技术。

这个翻译器的 Java 代码由五个包组成: main、lexer、symbol、parser 和 inter。包 in-ter 中包含的类处理用抽象语法表示的语言结构。因为语法分析器的代码和其他各个包交互，所以它将在最后描述。每个包存放在一个独立的目录中，每个类都有一个单独的文件。

作为语法分析器的输入时，源程序就是一个由词法单元组成的流，因此面向对象特性和语法分析器的代码之间没有什么关系。当由语法分析器输出时，源程序就是一棵抽象语法树，树中的结构或结点被实现为对象。这些对象负责处理下列工作：构造一个抽象语法树结点、类型检查、生成三地址中间代码（见包 inter）。

# A. 1 源语言

这个语言的一个程序由一个块组成，该块中包含可选的声明和语句。语法符号 basic 表示基本类型。

```txt
program → block
  block → { decls stmts }
  decls → declines decl | ε
  decl → type id ;
  type → type [ num ] | basic
  stmts → stmts stmt | ε
```

把赋值当作一个语句(而不是表达式中的运算符)可以简化翻译工作。

# 面向对象与面向步骤

在一个面向对象方法中，一个构造的所有代码都集中在这个与构造对应的类中。但是在面向步骤的方法中，这个方法中的代码是按照步骤进行组织的，因此一个类型检查过程中对每个构造都有一个 case 分支，且一个代码生成过程对每个构造也都有一个 case 分支，等等。

对这两者进行衡量，可知使用面向对象方法会使得改变或增加一个构造（比如 for 语句）变得较容易；而使用面向步骤的方法会使得改变或增加一个步骤（比如类型检查）变得比较容易。使用对象来实现时，增加一个新的构造可以通过写一个自包含的类来实现；但是如果要改变一个步骤，比如插入自动类型转换的代码，就需要改变所有受影响的类。使用面向步骤的方式时，增加一个新构造可能会引起各个步骤中的多个过程的改变。

```ocaml
stmt → loc = bool ;
    | if ( bool ) stmt
    | if ( bool ) stmt else stmt
    | while ( bool ) stmt
    | do stmt while ( bool ) ;
    | break ;
    | block
loc → loc [ bool ] | id
```

表达式的产生式处理了运算符的结合性和优先级。它们对每个优先级级别都使用了一个非终结符号，而非终结符号 factor 用来表示括号中的表达式、标识符、数组引用和常量。

```txt
bool → bool || join | join
join → join && equality | equality
equality → equality == rel | equality != rel | rel
rel → expr < expr | expr <= expr | expr >= expr |
expr > expr | expr
expr → expr + term | expr - term | term
term → term * unary | term / unary | unary
unary → ! unary | - unary | factor
factor → ( bool ) | loc | num | real | true | false
```

# A. 2 Main

程序的执行从类 Main 的方法 main 开始。方法 main 创建了一个词法分析器和一个语法分析器，然后调用语法分析器中的方法 program。

```java
package main;                      // 文件 Main.java
import java.io.*; import lexer.*; import parser.*;
public class Main {
    public static void main(String[] args) throws IOException {
        Lexer lex = new Lexer();
        Parser parse = new Parser(lex);
        parse.program();
        System.out.write('\n');
    }
}
```

# A. 3 词法分析器

包 lexer 是 2.6.5 节中的词法分析器的代码的扩展。类 Tag 定义了各个词法单元对应的常量：

```java
package lexer; // 文件 Tag.java
public class Tag {
    public final static int
        AND = 256, BASIC = 257, BREAK = 258, DO = 259, ELSE = 260,
        EQ = 261, FALSE = 262, GE = 263, ID = 264, IF = 265,
        INDEX = 266, LE = 267, MINUS = 268, NE = 269, NUM = 270,
        OR = 271, REAL = 272, TEMP = 273, TRUE = 274, WHILE = 275;
}
```

其中的三个常量 INDEX、MINUS 和 TEMP 不是词法单元, 它们将在抽象语法树中使用。

类 Token 和 Num 和 2.6.5 节的相同，但是增加了方法 toString:

```java
package lexer;                          // 文件 Token.java
public class Token {
    public final int tag;
    public Token(int t) { tag = t; }
    public String toString() {return "" + (char)tag;}
}

package lexer;                          //文件 Num.java
public class Num extends Token {
    public final int value;
    public Num(int v) { super(Tag.NUM); value = v; }
    public String toString() { return "" + value; }
}
```

类 Word 用于管理保留字、标识符和像 && 这样的复合词法单元的词素。它也可以用来管理在中间代码中运算符的书写形式；比如单目减号。例如，源文本中的 -2 的中间形式是 minus 2。

```java
package lexer;                          // 文件 Word.java
public class Word extends Token {
    public String lexeme = "";
    public Word(String s, int tag) { super(tag); lexeme = s; }
    public String toString() { return lexeme; }
    public static final Word
        and = new Word( "&&", Tag.AND ), or = new Word( "||", Tag.OR ),
        eq = new Word( "==", Tag.EQ ), ne = new Word( "!=", Tag.NE ),
        le = new Word( "<=", Tag.LE ), ge = new Word( ">=", Tag.GE ),
        minus = new Word( "minus", Tag.MINUS ),
        True = new Word( "true", Tag.TRUE ),
        False = new Word( "false", Tag.FALSE ),
        temp = new Word( "t", Tag.TEMP );
}
```

类 Real 用于处理浮点数:

```java
package lexer;                      // 文件 Real.java
public class Real extends Token {
    public final float value;
    public Real(float v) { super(Tag.REAL); value = v; }
    public String toString() { return "" + value; }
}
```

如我们在2.6.5节中讨论的，类Lexer的主方法，即函数scan，识别数字、标识符和保留字。

类 Lexer 中的第 9\~13 行保留了选定的关键字。第 14\~16 行保留了在其他地方定义的对象的词素。对象 Word.True 和 Word.False 在类 Word 中定义。对应于基本类型 int、char、bool 和 float 的对象在类 Type 中定义。类 Type 是 Word 的一个子类。类 Type 来自包 symbols。

```java
package lexer;                          // 文件 Lexer.java
import java.io.*; import java.util.*; import symbols.*;
public class Lexer {
    public static int line = 1;
    char peek = ' ';
    Hashtable words = new Hashtable();
    void reserve(Word w) { words.put(w.lexeme, w); }
    public Lexer() {
        reserve( new Word("if",      Tag.IF)      );
        reserve( new Word("else",  Tag.ELSE) );
        reserve( new Word("while", Tag.WHILE) );
        reserve( new Word("do",      Tag.DO)      );
        reserve( new Word("break", Tag.BREAK) );
        reserve( Word.True );  reserve( Word.False );
        reserve( Type.Int   );  reserve( Type.Char );
        reserve( TypeBool );  reserve( Type.Float );
    }
```

函数 readch( )(第 18 行)用于把下一个输入字符读到变量 peek 中。名字 readch 被复用或重载，(第 19 \~ 24 行)，以便帮助识别复合的词法单元。比如，一看到输入字符 <，调用 readch ( " = ") 就会把下一个字符读入 peek，并检查它是否为 =。

```txt
void readch() throws IOException { peek = (char)System.in.read(); }
boolean readch(char c) throws IOException {
    readch();
    if( peek != c ) return false;
    peek = ' ';
    return true;
}
```

函数 scan 一开始首先略过所有的空白字符(第 26 \~ 30 行)。它首先试图识别像 $< =$ 这样的复合词法单元(第 31 \~ 34 行)和像 365 及 3.14 这样的数字(第 45 \~ 58 行)。如果不成功, 它就试图读入一个字符串(第 59 \~ 70 行)。

```javascript
public Token scan() throws IOException {
    for( ; ; readch() ){
        if( peek == ' ' || peek == '\t' ) continue;
        else if( peek == '\n' ) line = line + 1;
        else break;
    }
    switch( peek ) {
        case '&':
            if( readch('&') ) return Word.and; else return new Token('&');
        case '|':
            if( readch('|') ) return Word.or; else return new Token(|');
        case '=':
            if( readch二是') ) return Word.eq; else return new Token二是');
        case '!':
            if( readch二是') ) return Word.ne; else return new Token(!');
        case '<':
            if( readch二是') ) return Word.le; else return new Token('<');
        case 'Pi':
            if( readch二是') ) return Word.ge; else return new Token('Pi');
        }
        if( Character.isDigit(peerk) ) {
            int v = 0;
            do {
                v = 10*v + Character.digit(peerk, 10); readch();
            } while( Character.isDigit(peerk) );
            if( peek != '.') return new Num(v);
            float x = v; float d = 10;
            for(;;) {
                readch();
                if( ! Character.isDigit(peerk) ) break;
                x = x + Character.digit(peerk, 10) / d; d = d*10;
            }
            return new Real(x);
        }
        if( Character.isLetter(peerk) ) {
            StringBuffer b = new StringBuffer();
            do {
                b.append(peerk); readch();
            } while( Character.isLetterOrDigit(peerk) );
            String s = b.toString();
            Word w = (Word)words.get(s);
            if( w != null ) return w;
            w = new Word(s, Tag.ID);
            words.put(s, w);
            return w;
        }
```

最后，peek 中的任意字符都被作为词法单元返回(第 71 \~ 72 行)。

```txt
Token tok = new Token(peerk); peek = ' ';
    return tok;
}
}
```

# A. 4 符号表和类型

包 symbols 实现了符号表和类型。

类 Env 实质上和图 2-37 中的代码一样。类 Lexer 把字符串映射为字, 类 Env 把字符串词法单元映射为类 Id 的对象。类 Id 和其他的对应于表达式和语句的类一起都在包 inter 中定义。

```java
package symbols; // 文件 Env.java
import java.util.*; import lexer.*; import inter.*;
public class Env {
    private Hashtable table;
    protected Env prev;
    public Env(Env n) { table = new Hashtable(); prev = n; }
    public void put(Token w, Id i) { table.put(w, i); }
    public Id get(Token w) {
        for( Env e = this; e != null; e = e.prev ) {
            Id found = (Id)(e.table.get(w));
            if( found != null ) return found;
        }
        return null;
    }
}
```

我们把类 Type 定义为类 Word 的子类, 因为像 int 这样的基本类型名字就是保留字, 将被词法分析器从词素映射为适当的对象。对应于基本类型的对象是 Type.Int、Type.Float、Type.Char 和 Type.Bool(第 7\~10 行)。这些对象从超类中继承了字段 tag, 相应的值被设置为 Tag.BASIC, 因此语法分析器以同样的方式处理它们。

```java
package symbols;                          // 文件 Type.java
import lexer.*;
public class Type extends Word {
    public int width = 0;            //width用于存储分配
    public Type(String s, int tag, int w) { super(s, tag); width = w; }
    public static final Type
        Int   = new Type( "int",  Tag.BASIC, 4 ),
        Float = new Type( "float", Tag.BASIC, 8 ),
        Char  = new Type( "char",  Tag.BASIC, 1 ),
        Bool  = new Type( "bool",  Tag.BASIC, 1 );
```

函数numeric(第11\~14行)和max(第15\~20行)可用于类型转换。

```txt
public static boolean numeric(Type p) {
    if (p == Type.Char || p == Type.Int || p == Type.Float) return true;
    else return false;
}
public static Type max(Type p1, Type p2 ) {
    if ( ! numeric(p1) || ! numeric(p2) ) return null;
    else if ( p1 == Type.Float || p2 == Type.Float ) return Type.Float;
    else if ( p1 == Type.Int || p2 == Type.Int ) return Type.Int;
    else return Type.Char;
}
}
```

在两个“数字”类型之间允许进行类型转换，“数字”类型包括 Type.Char、Type.Int 和 Type.Float。当一个算术运算符应用于两个数字类型时，结果类型是这两个类型的“max”值。

数组是这个源语言中唯一的构造类型。在第7行中调用 super 设置字段 width 的值。这个值在计算地址时是必不可少的。它同时也把 lexeme 和 tok 设置为默认值，这些值没有被使用。

```java
package symbols;                          // 文件 Array.java
import lexer.*;
public class Array extends Type {
    public Type of;                   // 数组的元素类型
    public int size = 1;             // 元素个数
    public Array(int sz, Type p) {
        super("[]", Tag.INDEX, sz*p.width); size = sz;  of = p;
    }
    public String toString() { return "[" + size + "] " + of.toString(); }
}
```

# A. 5 表达式的中间代码

包 inter 包含了 Node 的类层次结构。Node 有两个子类: 对应于表达式结点的 Expr 和对应于语句结点的 Stmt。本节介绍 Expr 和它的子类。Expr 的某些方法处理布尔表达式和跳转代码, 这些方法和 Expr 的其他子类将在 A.6 节中讨论。

抽象语法树中的结点被实现为类 Node 的对象。为了报告错误，字段 lexline(文件 Node.java 的第 4 行)保存了本结点对应的构造在源程序中的行号。第 7\~10 行用来生成三地址代码。

```java
package inter;                          // 文件 Node.java
import lexer.*;
public class Node {
    int lexline = 0;
    Node() { lexline = Lexer.line; }
    void error(String s) { throw new Error("near line "+lexline+": "+s); }
    static int labels = 0;
    public int newlabel() { return ++labels; }
    public void emitlabel(int i) { System.out.print("L" + i + ":"); }
    public void emit(String s) { System.out.println("\t" + s); }
}
```

表达式构造被实现为 Expr 的子类。类 Expr 包含字段 op 和 type(文件 Expr.java 的第 4\~5 行)，分别表示了一个结点上的运算符和类型。

```java
package inter;                      // 文件 Expr.java
import lexer.*; import symbols.*;
public class Expr extends Node {
    public Token op;
    public Type type;
    Expr(Token tok, Type p) { op = tok; type = p; }
```

方法 gen(第7行)返回了一个“项”，该项可以成为一个三地址指令的右部。给定一个表达式 $E = E_{1} + E_{2}$ ，方法 gen 返回一个项 $x_{1} + x_{2}$ ，其中 $x_{1}$ 和 $x_{2}$ 分别是存放 $E_{1}$ 和 $E_{2}$ 值的地址。如果这个对象是一个地址，就可以返回 this 值。Expr 的子类通常会重新实现 gen。

方法 reduce(第8行)把一个表达式计算(或者说“归约”)成为一个单一的地址。也就是说,它返回一个常量、一个标识符,或者一个临时名字。给定一个表达式 $E$ , 方法 reduce 返回一个存放 $E$ 的值的临时变量 $t$ 。如果这个对象是一个地址,那么 this 仍然是正确的返回值。

我们把对方法 jumping 和 emitjumps(第 9\~18 行) 的讨论推迟到 A.6 节中进行，它们为布尔表达式生成跳转代码。

```java
public Expr gen() { return this; }
public Expr reduce() { return this; }
public void jumping(int t, int f) { emitjumps(string(), t, f); }
public void emitjumps(String test, int t, int f) {
    if( t != 0 && f != 0 ) {
        emit("if " + test + " goto L" + t);
        emit("goto L" + f);
    }
    else if( t != 0 ) emit("if " + test + " goto L" + t);
    else if( f != 0 ) emit("iffalse " + test + " goto L" + f);
    else ; // 不生成指令，因为 t 和 f 都直接穿越
}
public String toString() { return op.toString(); }
}
```

因为一个标识符就是一个地址，类 Id 从类 Expr 中继承了 gen 和 reduce 的默认实现。

```txt
package inter;                      // 文件 Id.java
import lexer.*; import symbols.*;
public class Id extends Expr {
    public int offset;      // 相对地址
    public Id(Word id, Type p, int b) { super(id, p); offset = b; }
}
```

对应于一个标识符的类 Id 的结点是一个叶子结点。函数调用 super(id,p)(文件 Id.java 的第 5 行) 把 id 和 p 分别保存在继承得到的字段 op 和 type 中。字段 offset(第 4 行) 保存了这个标识符的相对地址。

类 Op 提供了 reduce 的一个实现(文件 Op.java 的第 5\~10 行)。这个类的子类包括: 表示算术运算符的子类 Arith, 表示单目运算符的子类 Unary 和表示数组访问的子类 Access。这些子类都继承了这个实现。在每种情况下, reduce 调用 gen 来生成一个项, 生成一个指令把这个项赋值给一个新的临时名字, 并返回这个临时名字。

```java
package inter;                          // 文件 Op.java
import lexer.*; import symbols.*;
public class Op extends Expr {
    public Op(Token tok, Type p) { super orders, p);
    public Expr reduce() {
        Expr x = gen();
        Temp t = new Temp(type);
        emit( t.toString() + " = " + x.toString());
        return t;
    }
}
```

类 Arith 实现了双目运算符, 比如 + 和 \*。构造函数 Arith 首先调用 super (tok, null) (第 6 行), 其中 tok 是一个表示该运算符的词法单元, null 是类型的占位符。相应的类型在第 7 行使用函数 Type.max 来确定, 这个函数检查两个运算分量是否可以被类型强制为一个常见的数字类型; Type.max 的代码在 A.4 节中给出。如果它们能够进行自动类型转换, type 就被设置为结果类型; 否则就报告一个类型错误 (第 8 行)。这个简单编译器检查类型, 但是它并不插入类型转换代码。

```java
package inter;                          // 文件 Arith.java
import lexer.*; import symbols.*;
public class Arith extends Op {
    public Expr expr1, expr2;
    public Arith(Token tok, Expr x1, Expr x2)  {
        super orders, null); expr1 = x1; expr2 = x2;
        type = Type.max(expr1.type, expr2.type);
        if (type == null ) error("type error");
    }
    public Expr gen() {
        return new Arith(op, expr1.reduce(), expr2.reduce());
    }
    public String toString() {
        return expr1.toString()+" "+op.toString()+" "+expr2.toString();
    }
}
```

方法 gen 把表达式的子表达式归约为地址，并将表达式的运算符作用于这些地址（文件 Arith.java 的第 11 行），从而构造出了一个三地址指令的右部。比如，假设 gen 在 a + b \* c 的根部被调用。其中对 reduce 的调用返回 a 作为子表达式 a 的地址，并返回 t 作为 b \* c 的地址。同时，reduce 还生成指令 t = b \* c。方法 gen 返回了一个新的 Arith 结点，其中的运算符是 \*，而运算分量是地址 a 和 t。 $^{①}$

为了报告错误,在构造一个结点时,类 Node 中的字段 lexline 记录了当前的文本行号。我们把在中间代码生成过程中构造新的结点时跟踪行号的任务留给读者。

值得注意的是, 和所有其他表达式一样, 临时名字也有类型。因此, 构造函数 Temp 被调用时有一个类型参数(文件 Temp. java 的第 6 行)。 $^{①}$

```java
package inter;                      // 文件 Temp.java
import lexer.*; import symbols.*;
public class Temp extends Expr {
    static int count = 0;
    int number = 0;
    public Temp(Type p) { super(Word.temp, p); number = ++count; }
    public String toString() { return "t" + number; }
}
```

类 Unary 和类 Arith 对应, 但是处理的是单目运算符:

```java
package inter;                          // 文件 Unary.java
import lexer.*; import symbols.*;
public class Unary extends Op {
    public Expr expr;
    public Unary(Token tok, Expr x) {      // 处理单目减法，对！的处理见 Not
        super orders, null);  expr = x;
        type = Type.max(Type.Int, expr.type);
        if (type == null ) error("type error");
    }
    public Expr gen() { return new Unary(op, expr.reduce()); }
    public String toString() { return op.toString()+" "+expr.toString(); }
}
```

# A. 6 布尔表达式的跳转代码

布尔表达式 $B$ 的跳转代码由方法 jumping 生成。这个方法的参数是两个标号 $t$ 和 $f$ , 它们分别称为表达式 $B$ 的 true 出口和 false 出口。如果 $B$ 的值为真, 代码中就包含一个目标为 $t$ 的跳转指令; 如果 $B$ 的值为假, 就有一个目标为 $f$ 的指令。按照惯例, 特殊标号 0 表示控制流从 $B$ 穿越, 到达 $B$ 的代码之后的下一个指令。

我们从类 Constant 开始。第 4 行上的构造函数 Constant 的参数是一个词法单元 tok 和一个类型 p。它在抽象语法树中构造出一个标号为 tok、类型为 p 的叶子结点。为方便起见，构造函数 Constant 被重载(第 5 行)，重载后的构造函数可以根据一个整数创建一个常量对象。

```java
package inter;                      // 文件 Constant.java
import lexer.*; import symbols.*;
public class Constant extends Expr {
    public Constant(Token tok, Type p) { super orders, p); }
    public Constant(int i) { super(new Num(i), Type.Int); }
    public static final Constant
        True = new Constant(Word.True, Type.Boolean),
        False = new Constant(Word.False, Type.Boolean);
    public void jumping(int t, int f) {
        if (this == True && t != 0) emit("goto L" + t);
        else if (this == False && f != 0) emit("goto L" + f);
    }
}
```

方法 jumping(文件 Constant.java 的第 9\~12 行)有两个参数: 标号为 t 和 f。如果这个常量是静态对象 True(在第 7 行中定义), t 不是特殊标号 0, 那么就会生成一个目标为 t 的跳转指令。否则, 如果这是对象 False(在第 8 行中定义)且 f 非零, 那么就会生成一个目标为 f 的跳转指令。

类 Logical 为类 Or、And 和 Not 提供了一些常见功能。字段 expr1 和 expr2 (第4行) 对应于一个逻辑运算符的运算分量 (虽然类 Not 实现了一个单目运算符, 为方便起见, 我们还是把它当作 Logical 的子类)。构造函数 Logical (tok, a, b) (第5\~10行) 构造出了一个语法树的结点, 其运算符为 tok, 而运算分量为 a 和 b。在完成这些工作时, 它调用函数 check 来保证 a 和 b 都是布尔类型。方法 gen 将会在本节的最后讨论。

```java
package inter;                          // 文件 Logical.java
import lexer.*; import symbols.*;
public class Logical extends Expr {
    public Expr expr1, expr2;
    Logical(Token tok, Expr x1, Expr x2) {
        super orders (tok, null);                      // 开始时类型设置为空
        expr1 = x1; expr2 = x2;
        type = check(expr1.type, expr2.type);
        if (type == null ) error("type error");
    }
    public Type check(Type p1, Type p2) {
        if (p1 == TypeGUI && p2 == TypeGUI ) return TypeGUI;
        else return null;
    }
    public Expr gen() {
        int f = newlabel(); int a = newlabel();
        Temp temp = new Temp(type);
        this.jumping(0,f);
        emit(temp.toString() + " = true");
        emit("goto L" + a);
        emitlabel(f); emit(temp.toString() + " = false");
        emitlabel(a);
        return temp;
    }
    public String toString() {
        return expr1.toString()+" "+op.toString()+" "+expr2.toString();
    }
}
```

在类 Or 中, 方法 jumping(第 5\~10 行)生成了一个布尔表达式 $B = B_{1} \parallel B_{2}$ 的跳转代码。当前假设 $B$ 的 true 出口 t 和 false 出口 f 都不是特殊标号 0 。因为如果 $B_{1}$ 为真, $B$ 必然为真, 所以 $B_{1}$ 的 true 出口必然是 t , 而它的 false 出口对应于 $B_{2}$ 的第一条指令。 $B_{2}$ 的 true 和 false 出口和 $B$ 的相应出口相同。

```txt
package inter;                          // 文件 Or.java
import lexer.*; import symbols.*;
public class Or extends Logical {
    public Or(Token tok, Expr x1, Expr x2) { super orders, x1, x2); }
    public void jumping(int t, int f) {
        int label = t != 0 ? t : newlabel();
        expr1.jump(label, 0);
        expr2.jump(t,f);
        if( t == 0 ) emitlabel(label);
    }
}
```

在一般情况下，B 的 true 出口 t 可能是特殊标号 0。变量 label(文件 Or.java 的第 6 行)保证了 $B_{1}$ 的 true 出口被正确地设置为 B 的代码的结尾处。如果 t 为 0，那么 label 被设置为一个新的标号，并在 $B_{1}$ 和 $B_{2}$ 的代码被生成后再生成这个新标号。

类 And 的代码和 Or 的代码类似。

```java
package inter;                  // 文件 And.java
import lexer.*; import symbols.*;
public class And extends Logical {
```

```txt
public And(Token tok, Expr x1, Expr x2) { super orders, x1, x2);
public void jumping(int t, int f) {
    int label = f != 0 ? f : newlabel();
    expr1.jumping(0, label);
    expr2.jumping(t,f);
    if( f == 0 ) emitlabel(label);
}
```

虽然类 Not 实现的是一个单目运算符, 这个类和其他布尔运算符之间仍然具有相当多的共同之处, 因此我们把它作为 Logical 的一个子类。它的超类具有两个运算分量, 因此在第 4 行对 super 的调用中 x2 出现了两次。在第 5\~6 行的方法中, 只有 expr2(文件 Logical.java 的第 4 行上声明)被用到。在第 5 行, 方法 jumping 仅仅把 true 出口和 false 出口对调, 调用 expr2.jumping。

```java
package inter;                          // 文件 Not.java
import lexer.*; import symbols.*;
public class Not extends Logical {
    public Not(Token tok, Expr x2) { super Grade, x2, x2); }
    public void jumping(int t, int f) { expr2.jumping(f, t); }
    public String toString() { return op.toString()+" "+expr2.toString(); }
}
```

类 Rel 实现了运算符 $< 、<=、==、!=、>=$ 和 $>$ 。函数 check(第 5\~9 行) 检查两个运算分量是否具有相同的类型，但它们不是数组类型。为简单起见，这里不允许类型强制转换。

```java
package inter;                          // 文件 Rel.java
import lexer.*; import symbols.*;
public class Rel extends Logical {
    public Rel(Token tok, Expr x1, Expr x2) { super orders, x1, x2); }
    public Type check(Type p1, Type p2) {
        if (p1 instanceof Array || p2 instanceof Array) return null;
        else if(p1 == p2) return Type barrel;
        else return null;
    }
    public void jumping(int t, int f) {
        Expr a = expr1.reduce();
        Expr b = expr2.reduce();
    String test = a.toString() + " " + op.toString() + " " + b.toString();
        emitjumps(test, t, f);
    }
}
```

方法 jumping(文件 Rel. java 的第 10 \~ 15 行)首先为子表达式 expr1 和 expr2 生成代码(第 11 \~ 12 行)。然后它调用方法 emitjumps, 这个方法在 A.5 节的文件 Expr. java 中的第 10 \~ 18 行中定义。如果 t 和 f 都不是特殊标号 0, 那么 emitjumps 执行下列代码:

```javascript
emit("if " + test + " goto L" + t);          // 文件 Expr.java
    emit("goto L" + f);
```

如果 t 或 f 是特殊标号 0，那么最多只会生成一个指令（同样是来自文件 Expr.java）：

```txt
else if( t != 0 ) emit("if " + test + " goto L" + t);
else if( f != 0 ) emit("iffalse " + test + " goto L" + f);
else ; // 不生成指令，因为t和f都直接穿越
```

在生成类 Access 的代码时演示了方法 emitjumps 的另一种用法。源语言允许把布尔值赋给标识符和数组元素，因此一个布尔表达式可能是一个数组访问。类 Access 有一个方法 gen，用来生成“正常”代码，另一个方法 jumping 用来生成跳转代码。方法 jumping(第 11 行) 在把这个数组访问归约为一个临时变量后调用 emitjumps。这个类的构造函数(第 6\~9 行) 被调用

时的参数为一个平坦化的数组 a、一个下标 i 和该数组的元素类型 p。在生成数组地址计算代码的过程中完成了类型检查。

```java
package inter;                          // 文件 Access.java
import lexer.*; import symbols.*;
public class Access extends Op {
    public Id array;
    public Expr index;
    public Access(Id a, Expr i, Type p) {      // p是将数组平坦化后的元素类型
        super(new Word("[]", Tag.INDEX), p);
        array = a; index = i;
    }
    public Expr gen() { return new Access(array, index.reduce(), type); }
    public void jumping(int t,int f) { emitjumps(reduce().toString(),t,f); }
    public String toString() {
        return array.toString() + " [ " + index.toString() + " ]";
    }
}
```

跳转代码还可以被用来返回一个布尔值。本节中较早描述的类 Logical 有一个方法 gen (第 15\~24 行)。这个方法返回一个临时变量 temp。这个变量的值由这个表达式的跳转代码中的控制流决定。在这个布尔表达式的 true 出口，temp 被赋予 true 值；在 false 出口，temp 被赋予 false 值。这个临时变量在第 17 行声明。这个表达式的跳转代码在第 18 行生成，其中的 true 出口是下一条指令，而 false 出口是一个新标号 f。下一条指令把 true 值赋给 temp (第 19 行)，后面紧跟目标为新标号 a 的跳转指令 (第 20 行)。第 21 行上的代码生成标号 f 和一个把 false 赋给 temp 的指令。这个代码片段的结尾是标号 a，该标号在第 22 行生成。最后，gen 返回 temp (第 23 行)。

# A. 7 语句的中间代码

每个语句构造被实现为 Stmt 的一个子类。一个构造的组成部分对应的字段是相应子类的对象。例如，如我们将看到的，类 While 有一个对应于测试表达式的字段和一个子语句字段。

下面的类 Stmt 的代码中的第 3\~4 行处理抽象语法树的构造。构造函数 Stmt() 不做任何事情, 因为相关处理工作是在子类中完成的。静态对象 Stmt.Null(第 4 行) 表示一个空的语句序列。

```java
package inter;                          // 文件 Stmt.java
public class Stmt extends Node {
    public Stmt() { }
    public static Stmt Null = new Stmt();
    public void gen(int b, int a) {} // 调用时的参数是语句开始处的标号和语句的下一条指令的标号
    int after = 0;                     // 保存语句的下一条指令的标号
    public static Stmt Enclosing = Stmt.Null;   // 用于 break 语句
}
```

第 5\~7 行处理三地址代码的生成。方法 gen 被调用时两个参数分别是标号 a 和 b，其中 b 标记这个语句的代码的开始处，而 a 标记这个语句的代码之后的第一条指令。方法 gen（第 5 行）是子类中的 gen 方法的占位符。子类 While 和 Do 把它们的标号 a 存放在字段 after（第 6 行）中。当任何内层的 break 语句要跳出这个外层构造时就可以使用这些标号。对象 St-mt.Enclosing 在语法分析时被用于跟踪外层构造。（对于包含 continue 语句的源语言，我们可以使用同样的方法来跟踪一个 continue 语句的外层构造。）

类 If 的构造函数为语句 if (E) S 构造一个结点。字段 expr 和 stmt 分别保存了 E 和 S 对应的结点。请注意，小写字母组成的 expr 是一个类 Expr 的字段的名字。类似地，stmt 是类为

Stmt 的字段的名字。

```java
package inter;                          // 文件 If.java
import symbols.*;
public class If extends Stmt {
    Expr expr; Stmt stmt;
    public If(Expr x, Stmt s) {
        expr = x;  stmt = s;
        if( expr.type != Type barrel ) expr.error("boolean required in if");
    }
    public void gen(int b, int a) {
        int label = newlabel(); // stmt的代码的标号
        expr.jumping(0, a);      //为真时控制流穿越，为假时转向a
        emitlabel(label); stmt.gen(label, a);
    }
}
```

一个 If 对象的代码包含了 expr 的跳转代码, 然后是 stmt 的代码。如 A.6 节中所讨论的, 第 11 行的调用 expr.jumping(0,a) 指明如果 expr 的值为真, 控制流必须穿越 expr 的代码; 否则控制流必须转向标号 a。

类 Else 处理条件语句的 else 部分。它的实现和类 If 的实现类似：

```java
package inter;                          // 文件 Else.java
import symbols.*;
public class Else extends Stmt {
    Expr expr; Stmt stmt1, stmt2;
    public Else(Expr x, Stmt s1, Stmt s2) {
        expr = x; stmt1 = s1; stmt2 = s2;
        if( expr.type != Type barrel ) expr.error("boolean required in if");
    }
    public void gen(int b, int a) {
        int label1 = newlabel();   // label1用于语句stmt1
        int label2 = newlabel();   // label2用于语句stmt2
        expr.jumping(0,label2);     // 为真时控制流穿越到stmt1
        emitlabel(label1); stmt1.gen(label1, a); emit("goto L" + a);
        emitlabel(label2); stmt2.gen(label2, a);
    }
}
```

一个 While 对象的构造过程分为两个部分: 构造函数 while() 创建了一个子结点为空的结点 (第 5 行); 初始化函数 int(x,s) 把子结点 expr 设置成为 x, 把子结点 stmt 设置成为 s(第 6\~9 行)。函数 gen(b,a) 用于生成三地址代码 (第 10\~16 行)。它和类 If 中的相应函数 gen() 在本质上有着相通之处。不同之处在于标号 a 被保存在字段 after 中 (第 11 行), 且 stmt 的代码之后紧跟着一个目标为 b 的跳转指令 (第 15 行)。这个指令使得 while 循环进入下一次迭代。

```java
package inter;                          // 文件 While.java
import symbols.*;
public class While extends Stmt {
    Expr expr; Stmt stmt;
    public While() { expr = null; stmt = null; }
    public void init(Expr x, Stmt s) {
        expr = x;  stmt = s;
        if( expr.type != Type barrel ) expr.error("boolean required in while");
    }
    public void gen(int b, int a) {
        after = a;                  // 保存标号a
        expr.jumping(0, a);
        int label = newlabel();   // 用于stmt 的标号
        emitlabel(label); stmt.gen(label, b);
        emit("goto L" + b);
    }
}
```

类 Do 和类 While 非常相似。

```groovy
package inter;                          // 文件 Do.java
import symbols.*;
public class Do extends Stmt {
    Expr expr; Stmt stmt;
    public Do() { expr = null; stmt = null; }
    public void init(Stmt s, Expr x) {
        expr = x; stmt = s;
        if( expr.type != Type barrel ) expr.error("boolean required in do");
    }
    public void gen(int b, int a) {
        after = a;
        int label = newlabel();   // 用于 expr 的标号
        stmt.gen(b,label);
        emitlabel(label);
        expr.jumping(b,0);
    }
}
```

类 Set 实现了左部为标识符且右部为一个表达式的赋值语句。在类 Set 中的大部分代码的目的是构造一个结点并进行类型检查(第 5 \~ 13 行)。函数 gen 生成一个三地址指令(第 14 \~ 16 行)。

```java
package inter;                          // 文件 Set.java
import lexer.*; import symbols.*;
public class Set extends Stmt {
    public Id id; public Expr expr;
    public Set(Id i, Expr x) {
        id = i; expr = x;
        if ( check(id.type, expr.type) == null ) error("type error");
    }
    public Type check(Type p1, Type p2) {
        if ( Type.numeric(p1) && Type.numeric(p2) ) return p2;
        else if ( p1 == Type.Bool && p2 == Type Maine ) return p2;
        else return null;
    }
    public void gen(int b, int a) {
        emit( id.toString() + " = " + expr.gen().toString() );
    }
}
```

类 SetElem 实现了对数组元素的赋值。

```java
package inter;                          // 文件 SetElem.java
import lexer.*; import symbols.*;
public class SetElem extends Stmt {
    public Id array; public Expr index; public Expr expr;
    public SetElem(Access x, Expr y) {
        array = x.array; index = x.index; expr = y;
        if ( check(x.type, expr.type) == null ) error("type error");
    }
    public Type check(Type p1, Type p2) {
        if ( p1 instanceof Array || p2 instanceof Array ) return null;
        else if ( p1 == p2 ) return p2;
        else if ( Type.numeric(p1) && Type.numeric(p2) ) return p2;
        else return null;
    }
    public void gen(int b, int a) {
        String s1 = index.reduce().toString();
        String s2 = expr.reduce().toString();
        emit(array.toString() + " [ " + s1 + " ] = " + s2);
    }
}
```

类 Seq 实现了一个语句序列。在第 6\~7 行上对空语句的测试是为了避免使用标号。请注意，空语句 Stmt.Null 不会产生任何代码，因为类 Stmt 中的方法 gen 不做任何处理。

```java
package inter;                          // 文件 Seq.java
public class Seq extends Stmt {
    Stmt stmt1; Stmt stmt2;
    public Seq(Stmt s1, Stmt s2) { stmt1 = s1; stmt2 = s2; }
    public void gen(int b, int a) {
        if ( stmt1 == Stmt.Null ) stmt2.gen(b, a);
        else if ( stmt2 == Stmt.Null ) stmt1.gen(b, a);
        else {
            int label = newlabel();
            stmt1.gen(b,label);
            emitlabel(label);
            stmt2.gen(label,a);
        }
    }
}
```

一个 break 语句把控制流转出它的外围循环或外围 switch 语句。类 Break 使用字段 stmt 来保存它的外围语句构造(语法分析器保证 Stmt.Enclosing 表示了其外围构造对应的语法树结点)。一个 Break 对象的代码是一个目标为标号 stmt.after 的跳转指令。这个标号标记了紧跟在 stmt 的代码之后的指令。

```java
package inter;                      // 文件 Break.java
public class Break extends Stmt {
    Stmt stmt;
    public Break() {
        if( Stmt.Enclosing == Stmt.null ) error("unenclosed break");
        stmt = Stmt.Enclosing;
    }
    public void gen(int b, int a) {
        emit( "goto L" + stmt.after);
    }
}
```

# A. 8 语法分析器

语法分析器读入一个由词法单元组成的流，并调用适当的在 A.5～A.7 节中讨论的构造函数，构建出一棵抽象语法树。当前符号表按照 2.7 节中图 2-38 的翻译方案进行处理。

包 parser 包含一个类 Parser:

```java
package parser;                      // 文件 Parser.java
import java.io.*; import lexer.*; import symbols.*; import inter.*;
public class Parser {
    private Lexer lex;      // 这个语法分析器的词法分析器
    private Token look;     // 向前看词法单元
    Env top = null;          // 当前或顶层的符号表
    int used = 0;            // 用于变量声明的存储位置
    public Parser(Lexer 1) throws IOException { lex = 1; move(); }
    void move() throws IOException { look = lex.scan(); }
    void error(String s) { throw new Error("near line "+lex.line+": "+s); }
    void match(int t) throws IOException {
        if( look.tag == t ) move();
        else error("syntax error");
    }
```

和 2.5 节中的简单表达式的翻译器类似，类 Parser 对每个非终结符号有一个过程。消除 A.1 节中源语言文法中的左递归后可以得到一个新的文法。这些过程就是基于这个新文法创建的。

语法分析过程首先调用了过程 program, 这个过程又调用了 block()(第 16 行) 来对输入流进行语法分析, 并构建出抽象语法树。第 17 \~ 18 行生成了中间代码。

```java
public void program() throws IOException {  // program -> block
        Stmt s = block();
        int begin = s.newlabel();  int after = s.newlabel();
        s.emitlabel(begin);  s.gen(begin, after);  s.emitlabel(after);
    }
```

对符号表的处理明确显示在过程 block 中 $^{\ominus}$ 。变量 top(在第 5 行中声明)存放了最顶层的符号表, 变量 savedEnv(第 21 行)是一个指向前面的符号表的连接。

```txt
Stmt block() throws IOException { // block -> { decls stmts }
    match('{'); Env savedEnv = top; top = new Env(top);
    decls(); Stmt s = stmts();
    match('}'); top = savedEnv;
    return s;
}
```

程序中的声明会被处理为符号表中有关标识符的条目(见第30行)。虽然这里没有显示, 声明还可能生成在运行时刻为标识符保留存储空间的指令。

```txt
void decls() throws IOException {
    while( look.tag == Tag.BASIC ) {   // D -> type ID ;
        Type p = type(); Token tok = look; match(Tag.ID); match(';');
        Id id = new Id((Word)tok, p, used);
        top.put( tok, id );
        used = used + p.width;
    }
}
Type type() throws IOException {
    Type p = (Type)look;                  // 期望 look.tag == Tag.BASIC
    match(Tag.BASIC);
    if( look.tag != '['] return p; // T -> basic
    else return dims(p);                 // 返回数组类型
}
Type dims(Type p) throws IOException {
    match('[');  Token tok = look;  match(Tag.NUM);  match ']');
    if( look.tag == '[' )
        p = dims(p);
    return new Array(((Num)tok).value, p);
}
```

过程 stmt 有一个 switch 语句。这个语句的各个 case 分支对应于非终结符号 Stmt 的各个产生式。每个 case 分支都使用 A.7 节中讨论的构造函数来建立某个构造对应的结点。当语法分析器碰到 while 语句和 do 语句的开始关键字的时候，就会创建这些语句的结点。这些结点在相应语句进行完语法分析之前就构造出来，这可以使得任何内层的 break 语句回指到它的外层循环语句。当出现嵌套的循环时，我们通过使用类 Stmt 中的变量 Stmt.Enclosing 和 savedStmt（在第 52 行声明）来保存当前的外层循环的。

```java
Stmt stmts() throws IOException {
    if ( look.tag == '}' ) return Stmt.Null;
    else return new Seq(stmt(), stmts());
}
Stmt stmt() throws IOException {
    Expr x; Stmt s, s1, s2;
    Stmt savedStmt;          // 用于为break语句保存外层的循环语句
```

$\ominus$ 另一种很具有吸引力的方法是向类Env中添加方法push和pop，而当前的符号表可以通过一个静态变量Env.top来访问。

```txt
switch( look.tag ) {
    case ';':
        move();
        return Stmt.Null;
    case Tag.IF:
        match(Tag.IF); match('('); x = bool(); match(')');
        s1 = stmt();
        if( look.tag != Tag.ELSE ) return new If(x, s1);
        match(Tag.ELSE);
        s2 = stmt();
        return new Else(x, s1, s2);
    case Tag.WHILE:
        While whilenode = new While();
        savedStmt = Stmt.Enclosing; Stmt.Enclosing = whilenode;
        match(Tag.WHILE); match '(''); x = bool(); match(')');
        s1 = stmt();
        whilenode.init(x, s1);
        Stmt.Enclosing = savedStmt;  // 重置 Stmt.Enclosing
        return whilenode;
    case Tag.DO:
        Do donode = new Do();
        savedStmt = Stmt.Enclosing; Stmt.Enclosing = donode;
        match(Tag.DO);
        s1 = stmt();
        match(Tag.WHILE); match '(''); x = bool(); match(''); match(';');
        donode.init(s1, x);
        Stmt.Enclosing = savedStmt;  // 重置 Stmt.Enclosing
        return donode;
    case Tag.BREAK:
        match(Tag.BREAK); match(';');
        return new Break();
    case '{':
        return block();
    default:
        return assign();
}
}
```

为方便起见，赋值语句的代码出现在一个辅助过程 assign 中。

```txt
Stmt assign() throws IOException {
    Stmt stmt;  Token t = look;
    match(Tag.ID);
    Id id = top.get(t);
    if( id == null ) error(t.toString() + " undeclared");
    if( look.tag == '=' ) {      // S -> id = E ;
        move();  stmt = new Set(id, bool());
    }
    else {                          // S -> L = E ;
        Access x = offset(id);
        match('=');  stmt = new SetElem(x, bool());
    }
    match(';');
    return stmt;
}
```

对算术运算和布尔表达式的语法分析很相似。在每种情况下都会创建一个正确的抽象语法树结点。如 A.5 节和 A.6 节所讨论的，这两者的代码生成方法有所不同。

```javascript
Expr bool() throws IOException {
    Expr x = join();
    while( look.tag == Tag.OR ) {
        Token tok = look;  move();  x = new Or(tok, x, join());
    }
    return x;
```

```txt
}
Expr join() throws IOException {
    Expr x = equality();
    while( look.tag == Tag.AND ) {
        Token tok = look; move(); x = new And(tok, x, equality());
    }
    return x;
}
Expr equality() throws IOException {
    Expr x = rel();
    while( look.tag == Tag.EQ || look.tag == Tag.NE ) {
        Token tok = look; move(); x = new Rel(tok, x, rel());
    }
    return x;
}
Expr rel() throws IOException {
    Expr x = expr();
    switch( look.tag ) {
        case '<': case Tag.LE: case Tag.GE: case '>>':
            Token tok = look; move(); return new Rel(tok, x, expr());
        default:
            return x;
    }
}
Expr expr() throws IOException {
    Expr x = term();
    while( look.tag == '+' || look.tag == '-' ) {
        Token tok = look; move(); x = new Arith(tok, x, term());
    }
    return x;
}
Expr term() throws IOException {
    Expr x = unary();
    while(look.tag == '*' || look.tag == '/' ) {
        Token tok = look; move(); x = new Arith(tok, x, unary());
    }
    return x;
}
Expr unary() throws IOException {
    if( look.tag == '-' ) {
        move(); return new Unary(Word.minus, unary());
    }
    else if( look.tag == '!' ) {
        Token tok = look; move(); return new Not(tok, unary());
    }
    else return factor();
}
```

在语法分析器中的其余代码处理表达式“因子”。辅助过程 offset 按照 6.4.3 节中讨论的方法为数组地址计算生成代码。

```txt
Expr factor() throws IOException {
    Expr x = null;
    switch( look.tag ) {
        case '(': 
            move(); x = bool(); match(')');
            return x;
        case Tag.NUM:
            x = new Constant(look, Type.Int);     move(); return x;
        case Tag.REAL:
            x = new Constant(look, Type.Float);  move(); return x;
        case Tag.TRUE:
            x = Constant.True;                 move(); return x;
        case Tag.FALSE:
```

```txt
x = Constant.False; move(); return x;
default:
    error("syntax error");
    return x;
case Tag.ID:
    String s = look.toString();
    Id id = top.get(look);
    if( id == null ) error(look.toString() + " undeclared");
    move();
    if( look.tag != '[' ) return id;
    else return offset(id);
}
}
Access offset(Id a) throws IOException { // I -> [E] | [E] I
Expr i; Expr w; Expr t1, t2; Expr loc; // 继承 id
Type type = a.type;
match('['); i = bool(); match ']'); // 第一个下标，I->[E]
type = ((Array)type).of;
w = new Constant(type.width);
t1 = new Arith(new Token('*'), i, w);
loc = t1;
while( look.tag == '[' ) { // 多维下标，I->[E]I
match('['); i = bool(); match ']');
type = ((Array)type).of;
w = new Constant(type.width);
t1 = new Arith(new Token('*'), i, w);
t2 = new Arith(new Token('+'), loc, t1);
loc = t2;
}
return new Access(a, loc, type);
}
}
```

# A. 9 创建前端

这个编译器的各个包的代码存放在五个目录中: main、lexer、symbols、parser 和 inter。创建编译器的命令行根据系统的不同而不同。下面是编译器的 UNIX 实现:

```ignorefile
javac lexer/*.java
javac symbols/*.java
javac inter/*.java
javac parser/*.java
javac main/*.java
```

上面的 javac 命令为每个类创建了.class 文件。要练习使用我们的翻译器，只需要输入 java main.Main，后面跟上将要被翻译的源程序，比如文件 test 中的内容：

```javascript
{ // 文件 test
    int i; int j; float v; float x; float[100] a;
    while( true ) {
        do i = i+1; while( a[i] < v);
        do j = j-1; while( a[j] > v);
        if( i >= j ) break;
        x = a[i]; a[i] = a[j]; a[j] = x;
    }
}
```

对于这个输入，这个前端输出：

```python
L1:L3: i = i + 1
L5:    t1 = i * 8
        t2 = a [ t1 ]
```

```txt
4) if t2 < v goto L3
5) L4: j = j - 1
6) L7: t3 = j * 8
7) t4 = a [ t3 ]
8) if t4 > v goto L4
9) L6: iffalse i >= j goto L8
10) L9: goto L2
11) L8: t5 = i * 8
12) x = a [ t5 ]
13) L10: t6 = i * 8
14) t7 = j * 8
15) t8 = a [ t7 ]
16) a [ t6 ] = t8
17) L11: t9 = j * 8
18) a [ t9 ] = x
19) goto L1
20) L2:
```

尝试一下。

