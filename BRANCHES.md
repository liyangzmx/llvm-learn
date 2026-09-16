# 分支与资料管理

教程、原始资料、PDF、OCR、整理脚本和验证记录统一在 `main` 维护，不再区分精简版与完整参考版。

`max` 中的完整资料已合并到 `main`。后续改动直接提交到 `main`，不再需要在两个分支之间挑选或移植文件；现有 `max` 分支及 worktree 保留作历史参考。

超过 GitHub 普通文件大小限制的 PDF 使用 Git LFS 管理。首次克隆后安装 Git LFS 并下载原文件：

```sh
git lfs install
git lfs pull
```

系统缓存和本地 LLVM / MLIR 构建输出不纳入版本控制。
