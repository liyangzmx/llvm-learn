# 原文目录

本文档集由本地 [PDF](../pdf/inside-llvm-codegen.pdf) 提取，未经技术修订。正文为可搜索 Markdown；原图裁剪保留在 `assets/figures/`。`source-layout.txt` 保存 Poppler 全文原始提取，`manifest.json` 记录 PDF 页码、清单区域、图片和文件校验值。完整版面可直接查阅原 PDF。

| 内容 | PDF 页码 |
| --- | --- |
| [封面、版权、前言与目录](inside-llvm-codegen-frontmatter.md) | 1–13 |
| [第一部分 基础知识](inside-llvm-codegen-part1.md) | 14–14 |
| [第 1 章 绪论](inside-llvm-codegen-ch1.md) | 15–22 |
| [第 2 章 IR 基础知识](inside-llvm-codegen-ch2.md) | 23–43 |
| [第 3 章 数据流分析基础知识](inside-llvm-codegen-ch3.md) | 44–63 |
| [第 4 章 支配分析](inside-llvm-codegen-ch4.md) | 64–75 |
| [第 5 章 循环基本知识](inside-llvm-codegen-ch5.md) | 76–84 |
| [第 6 章 TableGen 介绍](inside-llvm-codegen-ch6.md) | 85–99 |
| [第二部分 代码生成](inside-llvm-codegen-part2.md) | 100–103 |
| [第 7 章 指令选择](inside-llvm-codegen-ch7.md) | 104–159 |
| [第 8 章 指令调度](inside-llvm-codegen-ch8.md) | 160–216 |
| [第 9 章 基于 SSA 形式的编译优化](inside-llvm-codegen-ch9.md) | 217–244 |
| [第 10 章 寄存器分配](inside-llvm-codegen-ch10.md) | 245–342 |
| [第 11 章 函数栈帧生成和非 SSA 形式的编译优化](inside-llvm-codegen-ch11.md) | 343–385 |
| [第 12 章 生成机器码](inside-llvm-codegen-ch12.md) | 386–394 |
| [第 13 章 添加一个新后端](inside-llvm-codegen-ch13.md) | 395–402 |
| [附录扉页](inside-llvm-codegen-appendices.md) | 403–404 |
| [附录 A LLVM 的中间表示](inside-llvm-codegen-appendix-a.md) | 405–419 |
| [附录 B BPF 介绍](inside-llvm-codegen-appendix-b.md) | 420–425 |
| [附录 C Pass 的分类与管理](inside-llvm-codegen-appendix-c.md) | 426–431 |
| [书后推荐阅读、作者简介与封底](inside-llvm-codegen-backmatter.md) | 432–435 |

图表完整性与逐章修复记录见 [原文转换完整性复核](../review/origin-completeness.md)。原表直接嵌入，表格文字在展开项中保留；特殊字体公式的原貌位于对应页末。
