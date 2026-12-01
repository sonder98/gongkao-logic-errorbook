# GitHub Copilot 仓库级强制指令

**目录要求：** 根目录旧版学习 JSON、JS 和 CSS 已迁移；修改时使用 AGENTS.md 的现行路径表，不得恢复旧路径或维护重复数据。

本项目的唯一权威 Agent 规则入口是根目录 [AGENTS.md](../AGENTS.md)。**任何代码生成、改题、知识录入、UI 设计或文案修改前，必须先阅读该文件及 [docs/CONTENT_WRITING_RULES.md](../docs/CONTENT_WRITING_RULES.md)**。接续既有任务还须阅读 [AI_HANDOFF.md](../AI_HANDOFF.md)。

- 用户决定教学知识、方法和计算顺序；不得擅自增加公式、边界、例题或解法。
- 学生页面只显示真实教学内容、正向解析与必要操作信息。禁止 AI/编辑旁白、笔误纠正记录、未来补录计划、冗余标题/口号、虚假进度条和「按原图整理」备注。
- 精简不得删真实计算步骤、题目陷阱、争议依据、材料数据或稳定 ID；必要的安全、权限、无障碍说明保留。
- 完成后运行 `node tests/validate-content-copy.cjs`、`node tests/validate-explanation-style.cjs`、`node tests/validate-academic-ui.cjs` 和相关回归测试，并逐句人工审核。

本文件只提供跨工具入口；具体规定以 `AGENTS.md` 与 `docs/CONTENT_WRITING_RULES.md` 为准，避免多处规则漂移。
