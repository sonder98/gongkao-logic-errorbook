## 导图全局及黑白块收缩（v137）
框架节点中的黑白块（chapter-2）允许独立收缩，默认仍在 defaultOpen 中；原两类和根保持固定。全局展开/收缩独立动作，全局收缩复用三级 reset 并清除导图搜索，不影响正文位置和学习记录。

## 导图控件精简（v135）
框架节点固定展开、无交互控件。知识节点只有一个 +/-，正文点击立即导航，聚焦仅由顶部控制栏负责。布局每个可展开节点仅预留32px控件宽度；展开后按可见性调整平移，不调整缩放。保存 layoutVersion=2 以一次性重适配旧视角，保留原聚焦和展开状态。

## 导图快速展开（v134）
普通知识节点使用 `openBranch` 递归展开全部子孙；根与两大类只维持宏观框架。数量快捷项使用真实树中基础、细化的直接子节点；不复制知识内容。

## 导图渐进视图（v133）
导图布局使用 `project` 投影可见节点，完整树用于搜索、路径及聚焦；`exam-figure-mindmap-view-v1` 仅本机 UI 偏好，独立于学习记录和云同步。显式全部展开才缩小到全图，普通展开保持比例和锚点。

## 图形推理矢量导图（2026-12-26）
`src/knowledge/figure-mindmap.js` 负责纯树布局及 SVG 画布交互。知识控制器将现有 `figureTree` 转成无循环视图模型，节点点击回调复用既有知识深链/专项练习导航；导图不持有学习进度或第二份知识数据。静态布局可由 Node 单测校验，模块加入 PWA shell。

# 核心 JavaScript 架构与渐进式拆分

## 第五阶段：CSS 治理与历史代码清理（2026-12-01）

现行页面保持已经批准的 Academic Edition / Compact Editorial 视觉与原交互，不在工程重构中重新设计。

### 样式职责与级联顺序（固定）

| 加载顺序 | 文件 | 唯一职责 |
|---|---|---|
| 1 | `styles/scratch-overlay.css` | 全屏手写、画布、笔工具条及入口基础样式 |
| 2 | `styles/base.css` | 通用 token 默认值、基础组件、原始导航和响应式默认样式 |
| 3 | `styles/data-analysis.css` | 材料、表格、图表、公式及结构化知识正文 |
| 4 | `styles/academic-theme.css` | 已批准的学术视觉、语义色彩、文字层级和知识阅读布局 |
| 5 | `styles/single-scroll.css` | 最终响应式布局、练习目录、紧凑排版、抽屉及交互状态 |

- HTML 不再包含全局内联 stylesheet。局部运行时测量和必要动态样式仍可使用，不引入 CSS 预处理器或构建依赖。
- 优先修改所属文件中的现有规则，不在文件末尾叠加临时覆盖层；同名规则处在不同 media/specificity/state 时不等于冗余。跨层移动、合并或删除前须检查级联、回退值、伪元素、断点、触屏及无障碍。
- 删除废弃 UI 前搜索所有 HTML、源码、学习数据、动态 class 和测试。仅删除无运行时引用的旧选择器，或同选择器、同媒体上下文中已有后续完全相同声明的冗余项；不得单凭搜索不到静态 class 删除动态样式。此次不删除仍兼容的历史图片、归档 HTML、资源或存储字段。
- 不恢复旧材料头部/收起按钮、旧设置区、旧知识关联入口或重复题库统计；保留当前用户授权的导航与笔记锁定规则。任何清理不得改变题库、知识内容、稳定 ID、Supabase 数据结构、个人记录和 URL。
- 新 stylesheet 必须同步加入 `sw.js` shell cache、递增版本、更新 `tests/validate-repo-layout.cjs` 和离线回归。运行 `node tests/validate-css-governance.cjs` 及全部原测试。视觉保持型重构可使用 `CSS_BASELINE_REF=<提交> node tests/css-parity-browser.cjs` 在已运行 HTTP 服务下比较实际计算样式与位置。
- 发布候选 PWA v52；五阶段的正式验收以 PR、main CI、Pages 同一提交的成功记录为准。真实 iPad Safari/PWA、Apple Pencil 及真实账号仍需人工验证，不以模拟代替。


## 第四阶段：业务模块解耦（2026-12-01）

- `src/core/app.js` 为唯一应用组合根，持有路由、模块选择、账号进度、待同步队列与跨模块状态；其他模块通过显式依赖及受控 getter/setter 读取/请求更新，不复制权威状态。
- `src/knowledge/knowledge-controller.js` 负责知识目录、正文呈现、事件绑定、阅读导航；原知识渲染器和只读目录索引继续独立。
- `src/practice/practice-view-model.js` 负责题号、过滤、排序、统计、续刷；`src/practice/practice-card.js` 只生成卡片 HTML，作答、笔记、手写、同步操作由应用入口协调。
- `src/core/progress-repository.js` 封装既有存储 key、记录、序列化、备份导入规范化和草稿；锁定解析保护仍使用 ExamCloudSync 原规则。不得绕过仓储直接改写账号记录。
- `src/sync/cloud-gateway.js` 封装 Supabase 进度表读取、删除和带预期版本的 RPC；`src/sync/cloud-service.js` 负责队列、上传、拉取、访客迁移、账号切换、生命周期和冲突处理。普通进度与专用解析替换 RPC 边界不变。
- `index.html` 保留页面结构、样式与按序加载经典脚本；PWA v51 缓存所有新增模块。禁止为模块拆分改变可见文案、内容数据、ID、存储结构、路由或交互语义。
- 回归需执行 `node tests/validate-phase4.cjs`、全部数据校验和浏览器检查。第四阶段在 PR 与 main CI、Pages 部署成功后方可验收；第五阶段见上方现行 CSS 规范。


## 五阶段工程路线（2026-12-01）

1. 工程规范与 CI 整改：规范已建立；PR #60 修复阅读书签回归并恢复主分支验证。
2. 基础模块拆分：知识渲染、数据加载、知识索引已独立。
3. 文件目录重组：将现有文件按职责归位；只修改路径、加载、缓存、测试和开发文档，原学习数据逐字保留。PWA v50。
4. 剩余业务模块解耦（PR #62 已部署）：知识控制器 → 练习视图模型/渲染 → 进度仓储 → 云端编排 → 入口精简；单一状态所有者、独立模块测试与整体回归。
5. CSS 治理与历史代码清理（PR #63）：基础样式外置、废弃选择器和冗余声明清理、无效运行时代码清理、CSS 治理与视觉对照校验；发布验收见 Actions。

## 当前工程目录（2026-12-01，第三阶段）

**所有 Agent 必须以当前 main 的目录为准。** 旧根目录的 JS/CSS/学习 JSON 已迁移，不得重新创建同名旧文件或同时维护两份数据。根目录只保留站点入口、PWA 配置、仓库规范等必要文件。

| 职责 | 当前路径 |
|---|---|
| 论证逻辑 | `data/argument/questions.json`、`data/argument/knowledge.json` |
| 形式逻辑 | `data/formal/formal-questions.json`、`data/formal/formal-knowledge.json` |
| 资料分析 | `data/analysis/data-questions.json`、`data/analysis/data-knowledge.json`、`data/analysis/data-materials.json` |
| 言语理解 | `data/verbal/verbal-questions.json` |
| 代码 | `src/core/`、`src/knowledge/`、`src/practice/`、`src/sync/`、`src/interaction/` |
| 样式 | `styles/` |

- 原学习 JSON 按 Git blob 原样移动；题目/知识 ID、内容、顺序、材料关系、存储 key、URL hash、Supabase schema 和个人记录不变。
- 历史交接记录中的旧文件名指本表对应新路径；每次修改前确认最新 main。修改学习 JSON 只在对应 `data/` 目录内进行。相对资源链接仍以站点根路径为准，`assets/`、`icons/`、`legacy/` 不迁移。
- 新增/移动运行时资源同步检查 HTML、数据 loader、SW、测试与 CI 触发路径；执行 `node tests/validate-repo-layout.cjs`。
- 交付必须以测试通过、合并 main、Pages 正式部署成功和线上资源核验为完成条件；未通过或未部署不得宣称完成。历史记录仅作参考。


> 审查基线：`main` / `8536503`（2026-12-01，Phase 1 与首批 renderer 拆分完成后）  
> 本轮已完成拆分：`src/knowledge/knowledge-renderer.js`、`src/core/data-loader.js`  
> 本文描述工程边界，不定义或改写任何学习内容。

## 1. 当前运行方式

项目是原生 HTML / CSS / JavaScript 的静态 PWA，没有打包器、前端框架或 ES module 构建流程。页面通过经典 `<script>` 按顺序加载模块，各模块把有限 API 挂到 `window`，最后加载的 src/core/app.js 完成组合和启动。

因此：

- 脚本加载顺序是运行时依赖的一部分；依赖方必须在使用方之前加载。
- 新模块沿用仓库既有 IIFE + `window.Exam...` 模式，并为 Node 测试提供 CommonJS 导出。
- 新增脚本必须同时加入 `sw.js` 的 `SHELL_FILES`，递增 `CACHE_VERSION`，并更新 PWA 校验。
- 不在本阶段引入打包器、框架、ES module 或新的运行时依赖。

## 2. 页面脚本加载顺序

当前页面的主要加载顺序如下：

1. Supabase UMD SDK（第三方登录/数据库客户端）。
2. `src/core/data-analysis.js`：资料分析材料、表格、图表、公式、解析渲染与数据校验。
3. `src/core/data-loader.js`：四模块学习 JSON 读取与结构校验；接收 `fetch` 和 `DataAnalysis` API，不持有应用状态。
4. `src/interaction/scratch-overlay.js`：练习题与知识体系共用的全屏手写层及本地笔迹存储。
5. `src/practice/single-scroll.js`：练习页目录、布局与手机完整题库抽屉。
6. `src/practice/practice-session.js`：本轮作答状态、提交计数、题库排序与分类题号。
7. `src/sync/cloud-sync.js`：个人进度合并、访客迁移及锁定解析保护规则；不负责网络请求。
8. `src/interaction/swipe-navigation.js`：触控手势识别与切页动画，导航状态由主页面注入。
9. `src/interaction/device-position.js`：按浏览器/PWA 实例隔离的阅读位置。
10. `src/knowledge/knowledge-sheet.js`：手机端知识目录抽屉。
11. `src/knowledge/knowledge-renderer.js`：知识正文结构化 HTML 生成。
12. `src/knowledge/knowledge-catalog.js`：知识树只读索引、按 ID 查找知识点/所属章节、知识内容搜索匹配。
13. 新增控制器、练习视图、进度仓储、云端网关和同步服务（见第四阶段）。
14. `src/interaction/image-viewer.js`：触摸视口内联图片预览，安全区域适配、缩放与拖动；桌面保留新标签页。
15. `src/core/app.js`：应用状态、加载时机、模块/视图切换、云端网络编排、知识与练习页面组合、事件绑定和启动。

Service Worker 注册脚本在主应用之前单独执行。

## 3. 模块职责与依赖

| 模块 | 当前职责 | 状态/依赖边界 |
|---|---|---|
| `src/sync/cloud-sync.js` | 三方进度合并、访客 rebase、锁定个人解析的版本保护 | 数据处理模块；不访问 DOM、Supabase 或 localStorage |
| `src/practice/practice-session.js` | 本轮选项/解析展开状态、重复练习统计、分类编号和目录顺序 | 以函数参数接收题库/进度；不直接持久化 |
| `src/interaction/device-position.js` | 每台设备独立的知识阅读锚点与最近页面 | 自己封装设备本地存储；不写账号进度或 Supabase |
| `src/interaction/image-viewer.js` | 移动端学习图片预览、缩放与拖动 | 事件委托 UI 模块；不拥有学习内容、路由或阅读位置 |
| `src/core/data-analysis.js` | 资料分析材料、表格、图表、数学公式、解析与数据结构校验 | 通过公开 API 提供渲染和校验；不拥有应用路由 |
| `src/core/data-loader.js` | 三模块 JSON 网络读取、结构校验、跨模块 ID 关联校验 | 由主页面注入 `fetch` 与 `DataAnalysis`；只返回数据，不拥有应用状态或启动时机 |
| `src/interaction/scratch-overlay.js` | 唯一全屏手写画布、视口锚定笔迹恢复/撤销/清除 | 自己管理笔迹本地存储；滚动模式只移动底层页面，旧文档坐标笔迹在切换时迁移；不改题库、知识 JSON 或云进度 |
| `src/practice/single-scroll.js` | 练习目录、响应式侧栏/抽屉与材料定位 | DOM UI 模块；题目、筛选结果、知识树通过 `onRender` 参数传入；题号查询依赖 `ExamPractice` |
| `src/interaction/swipe-navigation.js` | 手势识别、拖动/切页动画 | 不决定业务目标；由主页面注入 `getState` / `onNavigate` |
| `src/knowledge/knowledge-sheet.js` | 手机端知识目录抽屉及滚动/焦点管理 | 只负责抽屉交互，复用页面已渲染的目录，不拥有知识数据 |
| `src/knowledge/knowledge-renderer.js` | 知识列表、结构化内容、表格、流程图与嵌套小节的 HTML 字符串 | 纯呈现模块；由主页面注入 `safe`、`rich`、`isData`；不访问 DOM、应用状态或存储 |
| `src/knowledge/knowledge-catalog.js` | 知识树扁平索引、ID 查找、所属章节查找、递归内容搜索匹配 | 只读纯数据模块；接收知识树，不持有搜索词/选中项/展开状态，不访问 DOM 或存储 |
| `src/core/app.js` 应用入口 | 作为应用组合根，持有跨模块状态，负责加载时机、路由、事件编排和页面生命周期 | 保留唯一状态所有权；数据请求与结构校验由 `ExamDataLoader` 承担 |

### 依赖关系图

```mermaid
flowchart TD
  APP["src/core/app.js 应用入口<br/>状态、路由、事件、启动"]
  DATA["src/core/data-analysis.js<br/>资料分析呈现/校验"]
  LOADER["src/core/data-loader.js<br/>只读 JSON 加载/校验"]
  KNOW["src/knowledge/knowledge-renderer.js<br/>纯知识正文 HTML"]
  PRACTICE["src/practice/practice-session.js<br/>本轮作答/题号"]
  CLOUD["src/sync/cloud-sync.js<br/>纯进度合并"]
  DEVICE["src/interaction/device-position.js<br/>设备阅读位置"]
  LAYOUT["src/practice/single-scroll.js<br/>练习目录 UI"]
  SCRATCH["src/interaction/scratch-overlay.js<br/>全屏手写 UI"]
  SWIPE["src/interaction/swipe-navigation.js<br/>手势 UI"]
  SHEET["src/knowledge/knowledge-sheet.js<br/>手机知识目录"]
  CATALOG["src/knowledge/knowledge-catalog.js<br/>只读知识索引/搜索"]
  SUPA["Supabase SDK"]
  APP --> DATA
  APP --> LOADER
  LOADER --> DATA
  APP --> KNOW
  APP --> PRACTICE
  APP --> CLOUD
  APP --> DEVICE
  APP --> LAYOUT
  APP --> SCRATCH
  APP --> SWIPE
  APP --> SHEET
  APP --> SUPA
  LAYOUT --> PRACTICE
  APP -. 注入 safe/rich/isData .-> KNOW
  APP -. 注入 getState/onNavigate .-> SWIPE
  APP -. 注入当前题库/筛选/知识树 .-> LAYOUT
```

## 4. 主页面内联脚本的职责分区

以下是审查时识别的逻辑分区。它们是职责边界，不意味着必须逐段创建同名文件。

| 分区 | 当前主要内容 | 主要共享状态/耦合 |
|---|---|---|
| 应用状态与云端编排 | localStorage 读写、笔记、Supabase 登录、上传/拉取、访客迁移、冲突处理 | `state`、`user`、`db`、`pending`、`cloudMeta`、`syncQueue`、状态提示与页面刷新 |
| 知识体系 | 知识点检索、目录渲染、正文组合、阅读导航 | `KNOWLEDGE`、`knowledgeTopics`、`selectedTopic`、`knowledgeExpanded`、`currentModule`、设备阅读位置、手写层、关联真题 |
| 模块/视图与阅读位置 | 三模块切换、知识/练习切换、URL hash、设备位置保存/恢复、数据加载 | `moduleStates`、`currentModule`、`currentView`、三套题库/知识树、页面 DOM |
| 练习体系 | 分类与筛选、目录列表、题目卡片、提交、笔记与解析操作 | `QUESTIONS`、`state`、`active`、筛选状态、`ExamPractice`、云同步、资料分析渲染、目录 UI |
| 备份/清空/启动 | JSON 备份导入导出、模块学习记录清空、快捷键、事件初始化、启动顺序 | 本地进度、锁定解析保护、手写笔迹、云端同步、模块/视图状态 |

## 5. 状态所有权

重构时必须保持一个状态只有一个权威所有者。其他模块通过参数或明确 API 读取/请求变更，不复制一份长期并行状态。

| 状态 | 权威所有者 | 禁止事项 |
|---|---|---|
| 题库、知识树、资料材料 | `ExamDataLoader` 读取/校验；主页面持有当前模块引用 | loader 不缓存长期副本、不写回 JSON；视图模块不复制可编辑数据 |
| 账号进度 `state` | 当前主页面进度仓储 | 不让 UI 模块直接另存一份进度；不改变现有 key/schema |
| 本轮答题反馈 | `ExamPractice` | 不写入 localStorage/Supabase，除既有累计统计外 |
| 云端版本、待同步队列、访客迁移 | 当前主页面云端编排 + `ExamCloudSync` 纯合并规则 | 不把 Supabase 请求散落到视图模块 |
| 设备阅读位置 | `ExamDevicePosition` | 不混入账号进度或云端数据 |
| 手写笔迹 | `ExamScratch` | 不写入题库、知识 JSON、答题备份或云端进度 |
| 知识目录/练习目录展开状态 | 对应页面 UI 控制器及现有模块状态 | 不把纯展示状态写入题目数据 |
| 当前模块/当前视图/当前题目 | 主页面路由与模块状态 | 不由多个 UI 模块各自推断并维护 |

## 6. 当前主要耦合点与拆分顺序

首轮迁出知识正文 renderer、第二批迁出 JSON 数据加载与结构校验后，主内联脚本继续保留应用状态、加载时机、网络编排、路由、知识页面控制、练习渲染、备份和启动。它仍是当前主要耦合点，但不再直接请求或校验八份学习 JSON。

高耦合区域不应直接整块搬走：

- 云端编排调用本地持久化、进度规范化、冲突处理、状态提示和视图刷新；先定义仓储/服务接口，再拆网络层。
- 练习卡片渲染同时触及作答状态、笔记、锁定解析、手写、资料材料、同步冲突和导航；必须先明确上下文接口，不能只按函数数量切文件。
- 知识页面渲染同时触及知识树、设备阅读位置、手写、关联真题与目录；先拆纯 HTML 生成，再考虑页面控制器。
- 模块切换和 URL hash 是全局协调点，保持单一入口，不能让每个页面模块分别监听并修改路由。

推荐按低耦合到高耦合逐步推进：

1. **纯呈现函数**：只接收输入并返回 HTML，不读写 DOM/存储、不持有业务状态。当前已先提取知识正文 renderer。
2. **数据加载与只读知识目录索引：已完成。** `src/core/data-loader.js` 集中请求和校验七份 JSON；`src/knowledge/knowledge-catalog.js` 提供知识树扁平索引、ID/章节查找与递归搜索匹配。应用入口仍决定启动顺序并持有当前模块引用。
3. **知识页面控制器**：下一批再将目录/正文事件绑定和阅读导航封装成显式 API。
4. **练习页面视图模型与渲染**：先把筛选、题号、目录分组变为纯函数，再分离卡片 HTML；提交和笔记操作暂留应用服务。
5. **进度仓储与云端网关**：先封装本地读写，再将 Supabase 网络请求移出页面入口；`src/sync/cloud-sync.js` 继续只处理合并规则。
6. **应用入口瘦身**：入口只组装模块、注册路由/生命周期、启动应用。

## 7. 本轮已完成的首个拆分

新增 `src/knowledge/knowledge-renderer.js`，迁出原主页面中的纯知识正文 HTML 函数：

- 列表与章节 HTML；
- 资料分析知识表格；
- 结构化内容、描述、提示、流程图；
- 结构化条目、子项、子主题与整课 HTML。

边界采用 `ExamKnowledgeRenderer.create({safe, rich, isData})`。主页面仍决定当前模块和富文本渲染方式；renderer 只消费注入回调并返回字符串，不接触 DOM、路由、localStorage、Supabase、题库或学习记录。事件绑定、目录交互、关联题跳转、阅读导航、手写挂载仍由主页面管理。

本次没有改写任何知识 JSON、题目或可见 HTML 结构。新增 Node 单元校验，并将新脚本加入页面加载、Service Worker 离线缓存和 CI。

## 8. 第二批：只读数据加载层拆分

新增 `src/core/data-loader.js`，通过 `ExamDataLoader.create({fetchImpl,dataAnalysis})` 提供四个异步 API：

- `loadArgumentQuestions()`：读取并校验论证逻辑题库；
- `loadArgumentKnowledge(argumentQuestions)`：读取论证逻辑知识树并核对关联题目 ID；
- `loadFormalData(argumentQuestions,argumentKnowledge)`：读取形式逻辑题库/知识树并核对跨模块 ID 与知识关联；
- `loadDataAnalysis({argumentQuestions,formalQuestions,argumentKnowledge,formalKnowledge})`：读取资料分析材料、题库和知识树，调用既有 `DataAnalysis.validate` 与 `applyKnowledgeCategories`。

模块只持有注入的 `fetch` 和 `DataAnalysis` API，不访问 DOM、localStorage、Supabase、路由或全局应用状态。它不决定加载时机、不缓存权威数据，也不改写 JSON 文件；资料分析现有运行时分类派生仍由既有 `DataAnalysis` 完成。

`index.html` 仍按经典脚本顺序加载模块，但启动策略改为本地优先：先解析具体 hash 路由或设备书签，只加载恢复该目标所需的最小依赖；完成页面渲染与阅读位置恢复后，再异步启动 Supabase 会话/云端拉取，并在后台补齐其他学习模块。Supabase SDK 不再作为解析阻塞脚本，动态异步加载。数据 JSON 继续使用 `cache: 'no-cache'`，Service Worker 继续 Network First，保证联网时优先读取最新题库；本次不改变云端 schema、进度合并规则或设备本地书签结构。

新增模块级测试覆盖七份资源、`no-cache` 请求、重复 ID、跨模块引用、格式错误和 HTTP 失败；静态校验检查脚本顺序、无 DOM/存储/云端依赖及启动顺序。`sw.js` shell cache 更新为 v43，确保新模块离线可用。

本批次不改变题库/知识 JSON、加载先后、错误处理范围、启动行为、个人数据或 Supabase 结构。

## 9. 每次拆分的验收要求

- 一次只迁移一个职责边界，不顺手重排、不格式化无关代码。
- 新模块必须写明唯一职责、输入、输出、状态所有权和依赖；避免直接读写其他模块的内部变量。
- 不改变 DOM ID、CSS class、ARIA、可见文案、渲染顺序、存储 key、JSON schema、题目/知识点 ID、个人进度和同步行为。
- 新脚本更新 HTML 加载顺序、Service Worker shell cache 与 cache version。
- 新增模块级测试，并执行相关静态校验、Chromium 浏览器回归。
- iPad/Apple Pencil、真实 Supabase 账号与跨设备行为仍按对应人工验收清单执行；未实测不得宣称通过。
- 每个拆分以独立 PR 合并，确认 CI、GitHub Pages 部署及线上版本后再进入下一块。

## 10. 第三批：只读知识目录索引拆分

新增 `src/knowledge/knowledge-catalog.js`，通过 `ExamKnowledgeCatalog.create(knowledge)` 提供只读 API：

- `topics`：按知识树原始章节/课程顺序扁平化的知识点列表；
- `findTopic(id)`：按稳定知识点 ID 查找知识点；
- `findSectionForTopic(id)`：查找知识点所属章节；
- `matches(topic, section, query)`：按原有搜索范围匹配标题、摘要、规则、表格、例题及结构化内容。

主页面仍拥有 `selectedTopic`、`knowledgeQuery`、`knowledgeExpanded` 等交互状态，并继续负责 DOM 渲染、事件绑定、设备阅读位置、手写和路由。目录模块只接收知识树与搜索词，不保存搜索状态，也不更改知识 JSON。

原搜索字段集合和递归结构保持不变；本批次只迁移查找/搜索纯逻辑，不改变搜索文案、排序、目录展开行为、阅读导航或关联真题。新增 Node 单元测试与边界校验，Service Worker shell cache 更新为 v44。

## 个人录题

`src/practice/personal-question-import.js` 纯解析与校验；`personal-question-bank.js` 独立账号缓存和 Supabase 访问；`personal-question-editor.js` 电脑端表单；app 组合只读原库和个人库。`supabase/migrations/20261207_personal_questions.sql` 新表 RLS 与版本触发器，不影响既有进度表。数据库迁移未执行时功能明确报错，原始练习可继续。
