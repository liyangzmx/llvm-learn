# 原书转写图的语法检查

[原始图表](README.md) · [前端 12 图](front-review.md) · [程序分析 11 图](analysis-review.md) · [运行时与后端 14 图](backend-review.md)

取与[分章校读清单](../coverage/manifest.json)相同的 46 份文件。使用 Mermaid 11.12.0 的严格模式，仅解析代码围栏中的图定义。统计不包括 HTML 表格、纯位图和另存的旧稿。

| 分组 | 图定义 | 语法未通过 |
|---|---:|---:|
| 虎书 | 114 | 11 |
| 龙书 | 165 | 26 |
| CodeGen 校订稿 | 88 | 0 |

总数 367，需核对语法的位置 37。如果一张图把回边画成了普通边，解析器仍可能接受，必须结合原图和算例检查。自动转绘图未直接复制到新书。

- [虎02，第 389 行](../../../TigerBook-Chinese/01-编译基础/第2章-词法分析.md#L389)　Parse error on line 3
- [虎05，第 195 行](../../../TigerBook-Chinese/01-编译基础/第5章-语义分析.md#L195)　Parse error on line 5
- [虎07，第 435 行](../../../TigerBook-Chinese/01-编译基础/第7章-翻译成中间代码.md#L435)　Parse error on line 2
- [虎09，第 56 行](../../../TigerBook-Chinese/01-编译基础/第9章-指令选择.md#L56)　Parse error on line 12
- [虎17，第 134 行](../../../TigerBook-Chinese/02-高级主题/第17章-数据流分析.md#L134)　Parse error on line 5
- [虎18，第 396 行](../../../TigerBook-Chinese/02-高级主题/第18章-循环优化.md#L396)　Parse error on line 7
- [虎18，第 498 行](../../../TigerBook-Chinese/02-高级主题/第18章-循环优化.md#L498)　Parse error on line 2
- [虎19，第 115 行](../../../TigerBook-Chinese/02-高级主题/第19章-静态单赋值形式.md#L115)　Parse error on line 8
- [虎19，第 736 行](../../../TigerBook-Chinese/02-高级主题/第19章-静态单赋值形式.md#L736)　Parse error on line 6
- [虎19，第 932 行](../../../TigerBook-Chinese/02-高级主题/第19章-静态单赋值形式.md#L932)　Parse error on line 2
- [虎19，第 974 行](../../../TigerBook-Chinese/02-高级主题/第19章-静态单赋值形式.md#L974)　Parse error on line 2
- [龙02，第 82 行](../../../compiler-loong/origin/compiler-loong-ch2.md#L82)　Parse error on line 63
- [龙03，第 605 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L605)　Lexical error on line 3 Unrecognized text
- [龙03，第 657 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L657)　Parse error on line 3
- [龙03，第 2054 行](../../../compiler-loong/origin/compiler-loong-ch3.md#L2054)　Parse error on line 9
- [龙05，第 465 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L465)　Parse error on line 18
- [龙05，第 597 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L597)　Parse error on line 4
- [龙05，第 770 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L770)　Parse error on line 4
- [龙05，第 1271 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1271)　Parse error on line 5
- [龙05，第 1299 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1299)　Parse error on line 3
- [龙05，第 1330 行](../../../compiler-loong/origin/compiler-loong-ch5.md#L1330)　Parse error on line 25
- [龙07，第 1267 行](../../../compiler-loong/origin/compiler-loong-ch7.md#L1267)　No diagram type detected matching given configuration for text  a
- [龙08，第 814 行](../../../compiler-loong/origin/compiler-loong-ch8.md#L814)　Lexical error on line 4 Unrecognized text
- [龙08，第 1101 行](../../../compiler-loong/origin/compiler-loong-ch8.md#L1101)　Parse error on line 7
- [龙08，第 1673 行](../../../compiler-loong/origin/compiler-loong-ch8.md#L1673)　Parse error on line 3
- [龙09，第 102 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L102)　Parse error on line 2
- [龙09，第 209 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L209)　Parse error on line 2
- [龙09，第 323 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L323)　Parse error on line 2
- [龙09，第 348 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L348)　Parse error on line 2
- [龙09，第 908 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L908)　Parse error on line 6
- [龙09，第 1444 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1444)　Parse error on line 2
- [龙09，第 1630 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1630)　Parse error on line 8
- [龙09，第 1683 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1683)　Parse error on line 2
- [龙09，第 1906 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L1906)　Parse error on line 2
- [龙09，第 2292 行](../../../compiler-loong/origin/compiler-loong-ch9.md#L2292)　Lexical error on line 14 Unrecognized text
- [龙10，第 663 行](../../../compiler-loong/origin/compiler-loong-ch10.md#L663)　Parse error on line 2
- [龙12，第 146 行](../../../compiler-loong/origin/compiler-loong-ch12.md#L146)　Lexical error on line 5 Unrecognized text
