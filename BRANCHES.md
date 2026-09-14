# main 与 max 的使用约定

- `main`：日常维护和阅读入口，按需吸收整理好的教程改动。
- `max`：完整参考版本，保留教程、原始资料、PDF、OCR、整理脚本和验证记录；系统缓存不纳入版本控制。
- 当前主目录：`/opt/coding/mlir-toy`，使用 `main`。
- 当前参考目录：`/opt/coding/mlir-toy-max`，使用 `max`。

两个目录是同一 Git 仓库的独立 worktree，文件修改不会自动同步。先在各自目录提交，再按需要比较或移植。

```sh
# 比较某章的分支差异
 git diff main..max -- mlir/fusion/part1-foundations/01-roadmap.md
# 在 main 中查看 max 的某份文件
 git show max:mlir/fusion/README.md
# 在 max 目录中吸收 main 已提交的改动
 git merge main
```

向 main 移植时优先选择单个教程提交或文件，并检查来源链接、导航和示例依赖。不要直接把包含全部原始材料的 max 整体合并到 main。main 的资料精简范围应明确后再执行，避免删除正文引用所需文件。
