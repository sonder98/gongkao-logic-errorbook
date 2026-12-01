# 测试报告

> 最近验证：2026-12-01  
> Phase 2 第二批：[#54 — 已合并](https://github.com/sonder98/gongkao-logic-errorbook/pull/54)  
> 最新 main 验证提交：`a0d85e88e36bc834141c5a171de178d98a2ad96c`  
> GitHub Pages：<https://sonder98.github.io/gongkao-logic-errorbook/>

## main 分支自动化验证

### 静态与数据校验：15 项全部通过

- [GitHub Actions 验证记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46623733603)
- 学生可见文案规则；
- 三模块题库、知识体系及资料分析材料关联；
- 知识正文 renderer 单元测试；
- 数据加载层边界与启动顺序校验；
- 七份 JSON 实际加载、`no-cache`、格式/跨模块 ID 校验及失败路径；
- PWA、Service Worker 与离线资源；
- 学术 UI、单页布局、表格；
- 手写、重复练习、云同步/锁定解析保护；
- 左右滑动与设备阅读位置。

### Chromium 浏览器回归：10 项全部通过

- [GitHub Actions 浏览器回归记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46623733669)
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

- [main 部署记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46623732054)
- build、deploy、report-build-status 均成功。
- Service Worker 缓存版本：v43，包含 `data-loader.js`。

## 测试稳定性备注

在提交 `26fff4c` 的首次 main 浏览器回归中，设备阅读位置用例曾出现一次滚动动画时序断言失败；同一提交重新运行后 10 项全部通过，后续 main 提交 `a0d85e8` 的浏览器回归也全部通过。测试专用 [PR #55](https://github.com/sonder98/gongkao-logic-errorbook/pull/55) 已增加滚动稳定等待，避免在平滑滚动尚未结束时提前读取书签；该改动不涉及应用代码。

## 本轮未执行的人工验收

- [ ] 真实邮箱注册、验证邮件、登录及会话恢复；
- [ ] 真实账号跨设备同步、断网补同步与双端冲突；
- [ ] 第二个真实账号的 Supabase RLS 隔离；
- [ ] 在真实 iPad / Apple Pencil / Safari PWA 环境验证笔迹、手掌误触与横竖屏。

本轮数据加载拆分未修改题库/知识 JSON、稳定 ID、个人进度、存储 key、Supabase schema 或同步语义。Chromium 的 iPad 视口测试不等于真实 Apple Pencil 硬件验收。
