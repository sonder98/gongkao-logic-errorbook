# Exam

面向公考的个人知识体系与交互式练习系统。将课程笔记、题库、解题解析与个人复盘整合在同一个学习空间，支持电脑、iPad 和手机使用。

**[打开 Exam](https://sonder98.github.io/gongkao-logic-errorbook/)** · [项目源码](https://github.com/sonder98/gongkao-logic-errorbook) · [运行与发布记录](https://github.com/sonder98/gongkao-logic-errorbook/actions)

原生 HTML / CSS / JavaScript · PWA · Supabase · GitHub Pages

## 学习模块

| 模块 | 知识体系 | 练习 |
| --- | --- | --- |
| 论证逻辑 | 按题型和方法组织知识 | 论证题、选项辨析与复盘 |
| 形式逻辑 | 按推理类型组织知识 | 翻译、矛盾、真假及综合推理 |
| 图形推理 | 有一样的图案：位置、样式、标记；原题图与图下注释 | — |
| 资料分析 | 按课程和速算方法组织知识 | 统计材料、图表、公式与分步解析 |
| 言语理解 | — | 分类题库与结构化解析 |

知识和题库持续维护，最新内容以网站和 `data/` 下的学习数据为准。

## 核心功能

- **知识阅读**：分层目录、关键词搜索、章节切换、知识点与关联习题跳转。
- **重复练习**：提交后即时判定与展示解析；重新进入题目时恢复空白作答状态，累计有效练习次数和正确率。
- **题库导航**：分类题号、搜索、重点题、错题及待复习筛选，支持继续上次练习。
- **个人复盘**：保存笔记、复习标记及个人解析。由笔记替换的个人解析受到版本保护，只能通过用户主动确认的新笔记覆盖流程更新。
- **手写草稿**：知识页与练习页共用全屏透明手写层，支持 Apple Pencil、撤销、清空及滚动/书写切换。
- **多端阅读**：响应式布局、移动端目录抽屉、左右滑动切题或切节，每台设备独立记忆学习位置。
- **账号同步**：登录后自动恢复会话、同步已保存的学习进度，并处理网络失败与同题冲突。
- **离线使用**：PWA 缓存已成功获取的应用资源与学习数据；联网优先读取最新内容。

## 使用方式

直接打开[正式网站](https://sonder98.github.io/gongkao-logic-errorbook/)，选择学习模块，在知识体系与练习之间切换。

不登录也可以阅读和练习，本机保存学习记录。需要跨设备同步时，通过顶部云端入口登录 Supabase 账号。iPhone / iPad 可在 Safari 中通过「分享 → 添加到主屏幕」安装为独立窗口，详见 [iOS PWA 使用指南](docs/PWA_IOS.md)。

## 技术架构

项目采用原生静态网页，不依赖前端框架、打包器或应用构建流程。GitHub Pages 提供站点，Service Worker 提供离线缓存，Supabase Auth 与 PostgreSQL 提供账号及学习进度同步。

| 层级 | 职责 |
| --- | --- |
| 页面入口 | `index.html`：页面结构、资源加载顺序 |
| 应用组合根 | `src/core/app.js`：应用状态、路由、事件协调及启动 |
| 核心数据层 | `src/core/`：学习数据加载、资料分析渲染、本地进度仓储 |
| 知识模块 | `src/knowledge/`：目录索引、知识渲染、阅读控制及移动端目录 |
| 练习模块 | `src/practice/`：本轮作答、视图模型、卡片渲染及目录布局 |
| 同步模块 | `src/sync/`：进度合并、网络网关、同步编排 |
| 交互模块 | `src/interaction/`：手写草稿、触控手势、设备阅读位置 |
| 样式系统 | `styles/`：基础样式、视觉主题、资料分析及响应式交互 |

各业务模块通过明确的接口与应用组合根协作，不重复持有权威状态。样式职责、固定级联顺序、模块依赖和兼容性约束见 [架构说明](docs/ARCHITECTURE.md)。

### 仓库目录

```text
.
├── index.html                 # 页面入口
├── sw.js                      # Service Worker
├── manifest.webmanifest       # PWA 配置
├── src/
│   ├── core/                  # 应用入口、数据加载、进度仓储
│   ├── knowledge/             # 知识体系
│   ├── practice/              # 交互练习
│   ├── sync/                  # 云端同步
│   └── interaction/           # 手写、手势、阅读位置
├── styles/                    # 分层 CSS
├── data/
│   ├── argument/              # 论证逻辑
│   ├── formal/                # 形式逻辑
│   ├── figure/                # 图形推理知识
│   ├── analysis/              # 资料分析题目、知识、材料
│   └── verbal/                # 言语理解
├── assets/                    # 独立图表与图片
├── icons/                     # PWA 图标
├── supabase/                  # 数据库 schema 与迁移
├── tests/                     # 静态、单元及浏览器测试
├── docs/                      # 架构、内容规范及使用指南
├── legacy/                    # 历史版本和原题图片归档
├── .github/                   # CI 与 Agent 指令
├── AGENTS.md                  # 开发与内容维护规范
└── AI_HANDOFF.md              # 历史交接记录
```

## 数据与隐私

学习数据采用独立 JSON 文件维护，题目、知识点和资料使用稳定 ID 关联。个人数据与公共题库分离，不提交到 GitHub。

| 数据 | 保存方式 |
| --- | --- |
| 公共知识、题目及原始材料 | 仓库 JSON 与独立资源文件 |
| 练习统计、复习标记、已保存笔记、个人解析 | 本地存储；登录后按账号同步 |
| 未提交的笔记草稿、手写笔迹 | 当前设备本地存储 |
| 最近学习页面、知识阅读位置 | 当前设备本地存储 |

本地记录先保存再进入同步队列。云端进度通过用户 ID 隔离，并使用版本化 RPC 进行并发控制；安全可合并的修改自动合并，不能安全合并的冲突保留待用户处理。支持 JSON 备份导出和导入，导入不得覆盖已锁定个人解析。

Supabase RLS 和版本保护依赖实际数据库配置。部署数据库保护迁移后方可宣称对应数据库层规则已启用；真实账号隔离、跨设备同步及实机验收以实际测试记录为准。

## 本地运行与部署

### 本地运行

在仓库根目录启动 HTTP 服务：

```bash
python -m http.server 8000
```

访问 <http://localhost:8000/>。无需打包构建，不使用 `file://` 直接打开 HTML。账号登录和第三方资源需要网络连接。

### Supabase 与 GitHub Pages

已有正式站点可直接使用。自行部署时：

1. 创建 Supabase 项目，按 [Supabase 配置指南](SUPABASE_SETUP.md) 初始化数据库、RLS 和邮箱登录；核对 `supabase/migrations/` 内的保护迁移及执行状态。
2. 在 `src/core/app.js` 中配置 `CLOUD_URL` 和 `CLOUD_PUBLIC_KEY`。前端仅使用 Project URL 与 publishable/anon 公钥，禁止写入 secret key、service_role key、密码或私密 token。
3. 在 GitHub Pages 中选择从 `main` 分支根目录发布，将正式网址加入 Supabase Auth 的 Site URL 与 Redirect URLs。
4. 按 [验收清单](TESTING.md) 验证登录、RLS、同步、冲突处理与 PWA。

使用公开仓库时，网页源码、学习 JSON 和已提交的图片均为公开内容；个人账号与进度应保留在本机和受权限保护的数据库内。

## 测试与质量保障

GitHub Actions 在 PR 和 main 提交时执行[静态及数据校验](.github/workflows/validate.yml)；运行时文件变更还触发[浏览器回归](.github/workflows/academic-ui-smoke.yml)。

静态检查无需安装前端依赖，例如：

```bash
node tests/validate-repo-layout.cjs
node tests/validate-content-copy.cjs
node tests/validate-phase4.cjs
node tests/validate-css-governance.cjs
node tests/validate-cloud-sync.cjs
```

完整检查以 CI 工作流与 [TESTING.md](TESTING.md) 为准。浏览器测试使用 Playwright / Chromium，覆盖知识阅读、答题、同步、手写、手势、设备书签和离线重载。真实设备及真实账号测试需另行验收，不以自动化模拟代替。

## 工程维护

项目已完成工程规范与 CI 整理、基础模块拆分、目录重组、业务解耦及 CSS 治理。后续以功能开发和稳定性维护为主；架构细节及历史变更不在 README 重复记录。

## 开发文档

| 文档 | 用途 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Agent 工作边界、内容主权、兼容性及交付规范 |
| [内容写作规范](docs/CONTENT_WRITING_RULES.md) | 页面文案、知识正文、题解与材料标题规则 |
| [架构说明](docs/ARCHITECTURE.md) | 模块职责、依赖关系、样式治理 |
| [AI_HANDOFF.md](AI_HANDOFF.md) | 历史变更、开发交接及任务记录 |
| [STUDY_FRAMEWORK.md](STUDY_FRAMEWORK.md) | 判断推理知识体系与教学边界 |
| [资料分析说明](docs/DATA_ANALYSIS.md) | 资料分析数据格式、内容及维护规范 |
| [TESTING.md](TESTING.md) | 测试与验收要求 |
| [SUPABASE_SETUP.md](SUPABASE_SETUP.md) | 数据库与登录配置 |
| [iOS PWA 指南](docs/PWA_IOS.md) | 安装与离线使用说明 |

所有 Agent 开始任务前必须阅读最新 main 中的 AGENTS.md、内容写作规范及对应职责文档。学习内容与网站功能分开维护，不擅自修改已确认的知识、题目、解析和稳定 ID。历史归档仅供追溯，不作为现行开发规范。
