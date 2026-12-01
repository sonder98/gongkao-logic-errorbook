# Exam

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


**核心架构拆分（2026-12-01）：** 知识正文 HTML 已由 `src/knowledge/knowledge-renderer.js` 独立生成；三模块七份 JSON 的读取与结构校验由 `src/core/data-loader.js` 负责。主入口继续持有应用状态并决定启动顺序。模块边界与依赖见 [架构说明](docs/ARCHITECTURE.md)。

**2026-11-20 可重复练习：** 题目重新进入时不再回显历史答案或上次对错；提交后当轮显示反馈，切题返回后恢复空白作答状态。本题仅以新版独立提交累计「练习次数 / 答对次数 / 正确率」；旧版答题次数不迁移。原有复盘笔记、标记与个人解析继续保留并支持云同步。


**iPhone / iOS PWA（应用名称：Exam）：** 本站可在 iPhone Safari 中通过「分享 → 添加到主屏幕」安装为独立应用窗口。支持最近成功加载的页面、题库与知识库离线兜底；联网时始终优先获取 GitHub Pages 最新 JSON。安装与离线说明见 [iOS PWA 使用指南](docs/PWA_IOS.md)。PWA 只负责应用外壳与缓存，不改变各模块 Agent 维护 JSON 的方式。

**资料分析模块：** 与论证逻辑、形式逻辑并列，包含知识体系和错题练习。当前有 34 道正式题目、33 份共用材料；知识体系包含 5 个一级章节、12 门课程和 25 个三级知识节点。每道题通过 `materialId` 关联材料、通过 `knowledgeNodeId` 关联三级知识节点；题目和材料共用关系以 JSON 数据为准。支持结构化统计表格、SVG 图表、独立懒加载图片、LaTeX/KaTeX 公式和分步解题解析。完整数据格式见 [资料分析开发说明](docs/DATA_ANALYSIS.md)。

第4课「快速估算」现包含**化除为乘**和**份数思想**：前者保留增速提前修正表，后者增加常用分数与增长量占现期比例的6列表格（原生公式渲染，不保存讲义截图）。

**性能约束：** 题目/知识更新不重新上传图片。新材料表格优先结构化，必须使用图片时独立存到 assets/data-analysis/，优先 WebP，禁止 Base64。现有 Supabase 同步表和旧逻辑题原始 ID 完全复用；新题以 data- 前缀隔离。测试由 GitHub Actions 在 PR 和 main 推送时执行：静态/数据校验覆盖三个模块、PWA、同步、手写、导航与设备进度；涉及 UI 的改动还会运行 Chromium 浏览器回归。公式资源按需从固定版本 KaTeX CDN 加载。

**网站入口：** <https://sonder98.github.io/gongkao-logic-errorbook/>（默认进入错题练习；点击顶部「知识体系」阅读笔记）。

**所有 Agent 开始任务前必须先读 [AGENTS.md](AGENTS.md) 和 [用户可见文案写作规范](docs/CONTENT_WRITING_RULES.md)**；接续历史工作再读 [AI_HANDOFF.md](AI_HANDOFF.md)、[STUDY_FRAMEWORK.md](STUDY_FRAMEWORK.md)。旧知识库仅历史归档。

一个可通过 GitHub Pages 或本地 HTTP 服务使用、支持 Supabase 登录同步的公考学习系统。目前论证逻辑收录 72 道题、形式逻辑收录 34 道题、资料分析收录 34 道题；三套题库、知识体系和资料分析材料分别维护，旧题保留已有原图，新题不再保存整页截图。

**题目出处政策（2026-11-14）：** 论证、形式与资料分析练习不再显示考试年份、省份、考试出处，后续新题和材料也无需填写 `year/exam`。历史 JSON 字段保留兼容，但不参与搜索或渲染；材料本身用于解题的统计年份和地域保留。

**2026-11-30 知识体系 Apple Pencil：** 论证逻辑、形式逻辑和资料分析知识页现复用练习页的全屏透明草稿功能，右下角悬浮入口、滚动/书写切换、撤销与确认清空一致；每个知识点按账号和模块本地保存笔迹，不改变原练习草稿或云同步。手机端知识目录与草稿按钮并排。回归测试见 `tests/knowledge-scratch-browser.cjs` 和 `TESTING.md`。

**2026-11-19 学术教材风 UI：** 网站采用已确认的 Exam / Academic Edition 概念稿视觉（纸张白、深松绿、暖铜点缀、衬线标题、章节与方法层级、右侧本节目录及响应式排版）。新增 `styles/academic-theme.css` 覆盖旧视觉，不替换学习内容/题库 JSON；原题练习、个人复盘笔记、云同步、个人解析与 Apple Pencil 草稿功能继续复用。设计验收见 `TESTING.md`。

## 当前状态

- 本地版功能已整理为 `index.html`；
- 原始 V1、V2 保存在 `legacy/`，请勿覆盖；
- Supabase 建表、RLS、自动更新时间和冲突检测函数位于 `supabase/schema.sql`；
- 正式 Supabase 项目已创建，公开 Project URL 与 publishable key 已接入；
- GitHub Pages 已部署到 `https://sonder98.github.io/gongkao-logic-errorbook/`；
- 数据库 SQL 与 Auth 回跳地址已完成；匿名权限和浏览器功能测试已通过；真实邮箱登录、跨设备同步与双账号 RLS 仍需人工验收。

## 免费使用说明

个人使用预计可以保持 0 元成本：

- Supabase Free 足以保存本项目的账号和进度数据；
- GitHub Pages 可免费发布公开仓库；
- 免费 Supabase 项目在低活动一段时间后可能暂停，需要从 Dashboard 恢复；
- GitHub Free 使用 Pages 时仓库必须公开，题目、截图和网页源码会公开；
- 用户密码、答题进度和个人笔记不应进入 GitHub，云端私有数据依靠 Supabase Auth 与 RLS 保护。

## 本地使用

题目现由独立 `data/argument/questions.json` 加载。正式使用请打开 GitHub Pages；本地使用可在项目根目录执行 `python -m http.server 8000`，再访问 `http://localhost:8000/`。由于浏览器安全限制，不能直接双击 `index.html` 以 `file://` 方式打开。未配置 Supabase 时：

- 可以正常刷题；
- 记录保存在当前浏览器；
- 可以导出/导入 JSON 备份；
- 不能跨电脑自动同步。

由于登录模块从 CDN 加载，账号功能需要联网。正式测试建议通过本地 HTTP 服务或部署后的 HTTPS 地址访问，不要只使用 `file://`。

## Supabase 初始化

1. 创建 Supabase Free 项目。
2. 打开 SQL Editor，完整执行 `supabase/schema.sql`。
3. 在 Authentication 中启用邮箱密码登录。
4. 配置 Site URL 与 Redirect URLs：开发阶段加入本地测试地址，上线后加入最终 GitHub Pages 地址。
5. 在 Project Settings/API 中获取：
   - Project URL；
   - publishable key 或旧版 anon 公钥。
6. 只把以上两个公开值填入 `index.html`：

   ```js
   const CLOUD_URL='https://你的项目.supabase.co';
   const CLOUD_PUBLIC_KEY='你的 publishable 或 anon 公钥';
   ```

7. 绝对不要使用 `service_role`、secret key 或数据库密码。

## 题库结构与快速入库

**解析统一采用正向推理：** `structure` 写论据、结论和关键断点；`reason` 按选项事实→作用联系→答案推导；`trap` 直接对照干扰项的对象、指标和证据缺口。保留必要的逻辑否定，删除“不是……而是……”式辩护及对话/编辑旁白。规范见 `AGENTS.md`，自动检查见 `tests/validate-explanation-style.cjs`。



**「可迁移方法」为可选字段：** 论证与形式题的 `structure`／`reason`／`trap` 负责完整展示推理和选项辨析；只有确实能跨题复用的典型方法才填写 `rule`，无内容时页面不显示这项。不要为了每道题都能出现一句口诀而硬编规则。资料分析的 `rule` 原本可选，继续保留用户原有速算方法。



- `index.html`：页面、答题和 Supabase 同步代码，不再内嵌题目或原图。
- `data/argument/questions.json`：**论证逻辑**题库数据文件，保留既有题目与稳定 ID；新题只追加，不修改旧 ID。
- `data/formal/formal-questions.json`：**形式逻辑**独立题库；新题使用 `formal-` 前缀的唯一 ID，不保存截图。
- `data/formal/formal-knowledge.json`：形式逻辑独立知识章节；四大题型为翻译推理（含原集合推理）、矛盾推理、真假推理、综合推理。翻译推理已整理题型识别、“所有与有些”的五类集合推理模型、“必然／可能”四命题、嵌套否定及前提补充；集合推理新关联7道题。矛盾推理已整理两种基础结构及考场速解流程，关联6道实战题。真假推理含「找矛盾」「同真同假」两项知识点，关联5道题。综合推理包含六类题型总览及入选名额、一一对应、排队方式、分组方式四类已学模型，关联9道题；宫格推理、其他类型待后续真题补充。
- 今后新增题目只向对应模块追加 JSON 对象，不再上传图片。
- `legacy/questions-with-original-images-20261028.html`：迁移前原版页面的 Git Blob 归档，保存原有6张题图，只有查看旧题原图时才会下载。
- 旧题 `image: "legacy:<id>"`；新题 `image: ""`。不要把原图 Base64 再写回 `data/argument/questions.json`。
- `node tests/validate-questions.cjs`：快速校验 JSON、旧题 ID 与历史原图；不依赖第三方包。
- `tests/smoke.cjs`：浏览器完整冒烟测试，核验答题、旧图及本地/云端交互。未运行时不能宣称通过。
- 普通新增题只需修改约几KB的 JSON 文件，提交速度不会再受旧图数据体积影响。

## 数据与同步

- 游客数据保存在浏览器 `localStorage`；
- 登录后按 Supabase 用户 ID 隔离本机缓存；
- 本地改动进入待同步队列；
- 网络恢复后自动重试；
- 云端每题一行，主键为 `(user_id, question_id)`；
- 写入使用版本号进行乐观并发控制；
- 如果两台设备同时修改同一题，页面会要求选择保留本机版本或采用云端版本，不静默覆盖。

## 数据库安全

`supabase/schema.sql` 已包含：

- `question_progress` 表；
- RLS；
- 本人 SELECT/INSERT/UPDATE/DELETE 策略；
- `updated_at` 自动更新时间触发器；
- `save_question_progress` 乐观并发函数；
- 匿名用户函数权限撤销。

上线前仍必须用两个测试账号实际验证：

- A 不能读取 B；
- A 不能替 B 插入；
- A 不能把自己的行改归 B；
- A 不能删除 B；
- 未登录用户不能访问私有进度；
- 旧版本写入会返回冲突。

## GitHub Pages

建议仓库名：`gongkao-logic-errorbook`。

1. 创建公开仓库。
2. 提交本目录内容。
3. 在 Settings → Pages 中选择从 `main` 分支根目录发布。
4. 等待生成 `https://<用户名>.github.io/gongkao-logic-errorbook/`。
5. 把正式地址写入 Supabase Auth 的 Site URL 和 Redirect URLs。
6. 用无痕窗口验证注册、验证邮件回跳、登录和同步。

## 发布前测试

详见 `TESTING.md`。至少完成：

- 全部已入库题目逐字核对；
- 本地保存与 JSON 恢复；
- 两账号 RLS；
- 两设备同步与冲突；
- 断网重试；
- V1 迁移；
- GitHub Pages 正式地址登录回跳；
- secret 全文扫描。

## 文件结构

```text
.
├─ index.html / sw.js / manifest.webmanifest
├─ src/                          # 核心、知识、练习、同步、交互模块
├─ styles/                       # CSS 样式
├─ data/                         # argument、formal、analysis、verbal
├─ AGENTS.md / AI_HANDOFF.md / STUDY_FRAMEWORK.md
├─ README.md / TESTING.md / TEST_REPORT.md / SUPABASE_SETUP.md
├─ CLAUDE.md / GEMINI.md / LOGIC_KNOWLEDGE_BASE.md
├─ assets/                      # 资料分析图表与图片
├─ icons/                       # PWA 图标
├─ docs/                        # 内容规范、架构、资料分析、PWA 与草稿文档
├─ tests/                       # 27 个静态校验、模块单元与浏览器回归脚本
├─ .github/                     # Agent 指令与 Actions 工作流
├─ supabase/                    # schema 与数据库迁移
└─ legacy/                      # 只读历史版本与原题图片档案
```



## 新对话与 AI 接力

- [AI_HANDOFF.md](AI_HANDOFF.md)：完整接力总入口，说明职责、工作流、稳定约束、当前学习框架与数据兼容。
- [STUDY_FRAMEWORK.md](STUDY_FRAMEWORK.md)：公考逻辑判断的现行教学理论和边界，不因过往纠错记录产生歧义。
- [AGENTS.md](AGENTS.md)：代码代理规则与最小修改集。
- [docs/CONTENT_WRITING_RULES.md](docs/CONTENT_WRITING_RULES.md)：所有 Agent 强制执行的页面文案、知识正文、题解与资料标题写作标准。
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)：核心 JavaScript 模块职责、状态所有权、依赖关系与渐进式拆分方案。
- `LOGIC_KNOWLEDGE_BASE.md`：**历史讨论归档，可能含过时建议**，不再作为正式规范。

## 知识体系与错题练习

网站顶部现有**三组模块、六个 Tab**：「论证逻辑」「形式逻辑」「资料分析」，每个模块均提供「知识体系 / 错题练习」。**根网址默认打开论证逻辑·错题练习**；旧深链 `#knowledge/<topic-id>`、`#practice/<question-id>` 保持兼容。形式逻辑使用 `#formal/knowledge[/<topic-id>]` 和 `#formal/practice[/<question-id>]`。左侧知识目录按章节折叠（默认仅展开当前章节）、限高纵向滚动（桌面400px、移动端210px），搜索自动展开匹配结果。知识体系采用纯静态的 `data/argument/knowledge.json`，已按「论证基础 → 题型与方法（由因推果、由果推因、相关性推因果、两句式推理）→ 选项陷阱」整理。每个知识点独立维护，加强与削弱放在同一个方法下，方便持续补充。

- 三个模块的知识正文分别维护在 `data/argument/knowledge.json`、`data/formal/formal-knowledge.json`、`data/analysis/data-knowledge.json`；`LOGIC_KNOWLEDGE_BASE.md` 仅作内部讨论归档，不在页面直接展示。
- `data/argument/knowledge.json` 中各 `sections[].topics[]` 必须有稳定唯一的 `id`、`title`、`summary`；可选字段包括 `recognize`、`patterns`、`strengthen`、`weaken`、`pitfalls`（字符串数组）、`examples`（标题与正文数组）、`questionIds`（题目 ID 数组）。
- 为现有知识点增补内容时保持 `id` 不变；`questionIds` 必须对应 `data/argument/questions.json` 中真实存在的 ID。知识页和答题页自动生成双向跳转链接。
- 知识库无需注册账号即可阅读；答题记录、笔记和待复习状态仍由原有 Supabase / 本地逻辑保存，旧数据不迁移。
- 快速检查：按 `TESTING.md` 执行对应静态校验与浏览器回归；CI 会运行完整静态校验套件，浏览器测试需要 Playwright 与 Chromium 环境。


## 重点题标记和筛选

题目可在 `data/argument/questions.json` 中设置可选字段 `important:true`。这表示全站编辑重点题，网页会显示「★ 重点题」，导航支持「只看重点题」筛选。此标记和用户私有的 `review` 待复习状态不同，不修改 Supabase 进度数据。

首个重点题 `unknown-black-carbon-neurocognition` 对应知识点 `susceptibility-selection-bias`，讲解群体易感性、基线混杂与严格选择偏差的区别。知识页和原题页仍可双向跳转。
