# 原文转换完整性复核

复核范围：`origin/` 的第 1–13 章及附录 A–C；全书 435 个 PDF 页码标记。此次针对原文转换的遗漏和显示问题，不是对教学改写版做技术修订。

## 发现与修复

- 恢复旁栏图、并排图及只有文字替代的 DAG、DFA 和截图；第 3 章图 3-6、第 7 章图 7-25、第 10 章图 10-47 转为正向阅读。
- 图像按人工核对的区域裁剪。先按坐标分离图中文字，再提取正文，避免图中标签混入段落，也不再根据图题猜测并删除前面的文字。
- 全部 267 个图号均有原图嵌入；图 10-21、10-22 各有一张续图，共 269 张。
- 全部 69 个表号保留原表列关系；另有表 8-22、10-8、B-1 的续表，共 72 张表格裁剪。表格文字仍保留在紧随原表的展开项中，可搜索。
- 35 处特殊字体及复杂公式区域保留原貌裁剪，位于对应 PDF 页末的“本页公式及特殊符号原貌”中。未把机器提取的数学文字当作可靠的 LaTeX 转写。
- 正文中的尖括号等做 HTML 转义，避免 `bits<n>` 等内容在 Markdown 预览中消失；表题中的方括号也做了转义。

## 逐章记录

“补齐嵌入”相对仓库 HEAD 统计，包含并排原图拆分成各自图号，以及已有图片资产但原 Markdown 没有引用的情况。第 2 章的 4 处为上一轮已完成的修复。

| 章节 | PDF 页 | 原图张数（含续图） | 原表张数（含续表） | 补齐嵌入 |
| --- | --- | ---: | ---: | --- |
| [ch1](../origin/inside-llvm-codegen-ch1.md) | 15–22 | 6 | 0 | 无缺少的图号引用 |
| [ch2](../origin/inside-llvm-codegen-ch2.md) | 23–43 | 17 | 0 | 2-2, 2-3, 2-6, 2-15 |
| [ch3](../origin/inside-llvm-codegen-ch3.md) | 44–63 | 10 | 5 | 3-1, 3-6, 3-8, 3-10 |
| [ch4](../origin/inside-llvm-codegen-ch4.md) | 64–75 | 7 | 3 | 4-1, 4-3, 4-5, 4-6 |
| [ch5](../origin/inside-llvm-codegen-ch5.md) | 76–84 | 12 | 0 | 5-2, 5-4, 5-5, 5-7, 5-8, 5-11 |
| [ch6](../origin/inside-llvm-codegen-ch6.md) | 85–99 | 2 | 0 | 无缺少的图号引用 |
| [ch7](../origin/inside-llvm-codegen-ch7.md) | 104–159 | 30 | 3 | 7-8, 7-15, 7-25, 7-26, 7-29 |
| [ch8](../origin/inside-llvm-codegen-ch8.md) | 160–216 | 32 | 49 | 8-17, 8-18, 8-19, 8-20, 8-21, 8-23, 8-24, 8-27, 8-28, 8-29 |
| [ch9](../origin/inside-llvm-codegen-ch9.md) | 217–244 | 16 | 0 | 9-6, 9-8, 9-11 |
| [ch10](../origin/inside-llvm-codegen-ch10.md) | 245–342 | 52 | 9 | 10-1, 10-6 |
| [ch11](../origin/inside-llvm-codegen-ch11.md) | 343–385 | 56 | 1 | 11-8, 11-10, 11-11, 11-24, 11-25, 11-26, 11-28, 11-29, 11-33, 11-38, 11-40, 11-42, 11-45, 11-48, 11-50, 11-52, 11-53 |
| [ch12](../origin/inside-llvm-codegen-ch12.md) | 386–394 | 7 | 0 | 无缺少的图号引用 |
| [ch13](../origin/inside-llvm-codegen-ch13.md) | 395–402 | 6 | 0 | 13-6 |
| [appendix-a](../origin/inside-llvm-codegen-appendix-a.md) | 405–419 | 10 | 0 | A-3, A-8 |
| [appendix-b](../origin/inside-llvm-codegen-appendix-b.md) | 420–425 | 2 | 2 | 无缺少的图号引用 |
| [appendix-c](../origin/inside-llvm-codegen-appendix-c.md) | 426–431 | 4 | 0 | 无缺少的图号引用 |

## 验证方法

1. 对照渲染后的源 PDF 检查图像区域，独立记录图号、表号、裁剪坐标与旋转方向。
2. 检查全部图表在对应 PDF 页的 Markdown 中恰好嵌入一次，图片能解码且尺寸与裁剪区域一致。
3. 按章独立核对 186 个编号代码清单的标题，检查印刷目录中的章节层级、代码围栏及本地链接。
4. 对 PDF 第 14–431 页逐页核对图像区域外的字符频次，包含表格文字及代码；规范化空白、排印连字和 HTML 转义。该检查可发现字符数量损失，但不能单独证明阅读顺序正确。
5. 从源 PDF 重新渲染 12 个代表性页面，比较 Markdown 及图片像素，覆盖旁栏、横排图、DAG、表格、公式和续表。

运行方式（使用安装了 pdfplumber、pypdfium2、Pillow 的 Python）：

```sh
python3 llvm/inside-llvm-codegen/tools/check_book.py
python3 llvm/inside-llvm-codegen/tools/check_origin_content.py
```

本轮结果：两项校验均通过，缺失字符报告为空；12 个代表性页面的 Markdown 与图片像素均可从源 PDF 复现。

详细结果见 [结构校验](validation.json) 和 [原文内容校验](origin-content-validation.json)。

本次未验证书中代码在 LLVM 上的运行结果。原书的排印错误仍保留；公式的上下标、矩阵及特殊符号应以嵌入的原貌为准，字符频次通过不等于数学转写已经逐式校订。
