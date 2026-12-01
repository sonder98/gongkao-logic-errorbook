# 测试报告

> 最近验证：2026-12-01  
> Phase 2：[#52 — 已合并](https://github.com/sonder98/gongkao-logic-errorbook/pull/52)  
> 运行时代码验证提交：`13da7fb2ae29fd168afd61f5b649eab68a4f534a`  
> GitHub Pages：<https://sonder98.github.io/gongkao-logic-errorbook/>

## main 分支自动化验证

### 静态与数据校验：13 项全部通过

- [GitHub Actions 验证记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46619587025)
- 学生可见文案规则；
- 论证逻辑、形式逻辑题库与知识体系；
- 新增知识正文 renderer 单元测试；
- 资料分析题目、材料、知识节点与渲染结构；
- PWA、Service Worker 与离线资源；
- 学术 UI、单页布局与完整表格；
- 全屏手写、重复练习、云同步/锁定解析保护；
- 左右滑动与设备阅读位置。

### Chromium 浏览器回归：10 项全部通过

- [GitHub Actions 浏览器回归记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46619587104)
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

- [main 部署记录](https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46619585092)
- build、report-build-status、deploy 三个任务均成功。

## 本轮未执行的人工验收

- [ ] 真实邮箱注册、验证邮件、登录及会话恢复；
- [ ] 真实账号跨设备同步、断网补同步与双端冲突；
- [ ] 第二个真实账号的 Supabase RLS 隔离；
- [ ] 在真实 iPad / Apple Pencil / Safari PWA 环境验证笔迹、手掌误触与横竖屏。

本轮只提取纯知识正文 HTML renderer，没有修改题库/知识 JSON、稳定 ID、个人进度、存储 key、Supabase schema 或同步语义。浏览器自动化在 Chromium 模拟环境通过，不代表真实 Apple Pencil 硬件场景已人工验收。
