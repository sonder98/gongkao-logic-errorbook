# 测试报告

> 最近验证日期：2026-12-01  
> 验证代码：`dcfc4ba0155484f5161ac165173860f79dd54efe`（PR #51，第一阶段整改分支）  
> 正式网址：<https://sonder98.github.io/gongkao-logic-errorbook/>

## 自动化验证

<badge>静态与数据校验：通过</badge>

- GitHub Actions：<https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46604086308>
- 12 项校验全部通过：
  - 学生可见文案规则；
  - 论证逻辑、形式逻辑题库；
  - 论证逻辑、形式逻辑知识体系；
  - 资料分析题目、材料与知识节点；
  - PWA 与 Service Worker；
  - 学术 UI 结构；
  - 单页滚动与资料表格；
  - 全屏手写；
  - 可重复练习；
  - 云同步冲突合并；
  - 左右滑动导航；
  - 设备阅读进度。

<badge>Chromium 浏览器回归：通过</badge>

- GitHub Actions：<https://github.com/sonder98/gongkao-logic-errorbook/actions/runs/46604086230>
- 10 个浏览器测试脚本全部通过：
  - 云同步、登录恢复与冲突；
  - 三模块学术 UI 与知识/练习切换；
  - 紧凑布局与响应式排版；
  - 重复练习、个人解析保护与续刷；
  - 手机/iPad 手势；
  - 知识体系左右滑动；
  - 手机知识目录抽屉；
  - 设备阅读进度恢复；
  - 练习页全屏手写；
  - 知识页 Apple Pencil 草稿。

## 本轮未执行的人工验收

以下项目不属于本轮 GitHub Actions 自动化测试，不能据此标记为已通过：

- [ ] 使用真实邮箱完成注册、验证邮件与登录；
- [ ] 使用真实账号验证跨设备云同步、断网补同步及双端冲突；
- [ ] 使用第二个真实账号验证 Supabase RLS 隔离；
- [ ] 在 Supabase SQL Editor 执行并验证 `supabase/migrations/20261201_protect_note_derived_analysis.sql`；
- [ ] 在真实 iPad / Apple Pencil / Safari PWA 环境验证笔迹、手掌误触与横竖屏。

以上人工项目的验收步骤见 `TESTING.md`。本报告只记录明确执行并通过的自动化结果；PR 阶段测试不等同于 GitHub Pages 已完成合并后的部署验收。
