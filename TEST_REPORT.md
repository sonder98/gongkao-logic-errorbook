# 测试报告

> 第五阶段当前验收以 PR #63 及其 main 合并提交的 Actions 记录为准；本文件下方为历史测试快照。

> 历史测试快照；第三阶段后的当前状态以最新 GitHub Actions 为准，根目录旧文件路径已迁移。

> 最近验证：2026-12-01  
> Phase 2 第二批：[#54 — 已合并](https://github.com/sonder98/gongkao-logic-errorbook/pull/54)  
> 最新 main 验证提交：`960b83f41336f84d7c2efbc1cf1000d51eae6266`  
> GitHub Pages：<https://sonder98.github.io/gongkao-logic-errorbook/>

## main 分支自动化验证

### 静态与数据校验：15 项全部通过

- [GitHub Actions 验证记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46625689503)
- 学生可见文案规则；
- 三模块题库、知识体系及资料分析材料关联；
- 知识正文 renderer 单元测试；
- 数据加载层边界与启动顺序校验；
- 七份 JSON 实际加载、`no-cache`、格式/跨模块 ID 校验及失败路径；
- PWA、Service Worker 与离线资源；
- 学术 UI、单页布局、资料表格；
- 手写、重复练习、云同步/锁定解析保护；
- 左右滑动与设备阅读位置。

### Chromium 浏览器回归：10 项全部通过

- [GitHub Actions 浏览器回归记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46625689455)
- 云同步、会话恢复与冲突处理；
- 三模块学术 UI 与知识/练习切换；
- iPad/桌面/手机紧凑布局；
- 重复练习、个人解析保护与续刷；
- 手机/iPad 手势与纵向阅读；
- 三模块知识体系滑动导航；
- 手机知识目录抽屉；
- 设备阅读位置恢复；
- 练习页全屏手写；
- 知识页 Apple Pencil 草稿。

### GitHub Pages 部署

- [main 部署记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46625689085)
- build、deploy、report-build-status 均成功。
- Service Worker 缓存版本：v43，包含 `data-loader.js`。

## 测试记录说明

此前一次浏览器回归出现设备阅读位置断言失败，重跑通过；随后另一轮失败定位到云同步测试中的 mock 查询过滤问题。该测试 mock 已在 main 的后续提交中简化，最新 main 的静态校验、浏览器回归和 Pages 部署均已通过。未保留未通过的测试补丁。

## 本轮未执行的人工验收

- [ ] 真实邮箱注册、验证邮件、登录及会话恢复；
- [ ] 真实账号跨设备同步、断网补同步与双端冲突；
- [ ] 第二个真实账号的 Supabase RLS 隔离；
- [ ] 在真实 iPad / Apple Pencil / Safari PWA 环境验证笔迹、手掌误触与横竖屏。

本轮数据加载拆分未修改题库/知识 JSON、稳定 ID、个人进度、存储 key、Supabase schema 或同步语义。Chromium 的 iPad 视口测试不等于真实 Apple Pencil 硬件验收。
