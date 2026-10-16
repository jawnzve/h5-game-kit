# h5-game-kit

语音房 H5 游戏的 **工具链起点包**（Skill、Rule、scaffold、文档）：自研后端约定 + **①–⑤** 工作流（v0.2）。

[[_TOC_]]

**Git 仓库**（两处同源，`origin` 为 GitHub）：

- GitHub：https://github.com/jawnzve/h5-game-kit.git
- GitLab：https://gitlab.haochang.tv/chanpin_yongyan/h5-game-kit.git

```powershell
git clone https://github.com/jawnzve/h5-game-kit.git
```

**技术栈约定**：Vue 3 + Vite + TypeScript + Pinia — 见 [`docs/TECH-STACK.md`](docs/TECH-STACK.md)。  
**功能清单**：[`FEATURES.md`](FEATURES.md)（前端、后端分开。怎么接看对应技能）。  
**工作流**：[`docs/WORKFLOW-MODES.md`](docs/WORKFLOW-MODES.md) · **真联调④**：[`docs/LIVE-INTEGRATION-SPEC.md`](docs/LIVE-INTEGRATION-SPEC.md) · **自研后端**：[`docs/BACKEND-SPEC.md`](docs/BACKEND-SPEC.md) · **管理端**：[`docs/ADMIN-SPEC.md`](docs/ADMIN-SPEC.md)

## 目录结构

```
h5-game-kit/
├── VERSION / CHANGELOG.md
├── FEATURES.md                    # 功能清单（前端 / 后端）
├── docs/
│   ├── WORKFLOW-MODES.md          # ①–⑤ / 预览·完整终点
│   ├── LIVE-INTEGRATION-SPEC.md   # ④ 真联调自动化
│   ├── BACKEND-SPEC.md            # 自研后端（多游戏一服务）
│   ├── ADMIN-SPEC.md              # 管理端（h5-game-admin-yongyan，③-A）
│   ├── TECH-STACK.md              # 技术栈与目录约定
│   ├── LOCAL-SERVER-SPEC.md       # 本地服 / http-config / sim-lobby
│   ├── PREVIEW-UI-SPEC.md         # Preview 外壳规范
│   ├── LESSONS.md                 # 跨游戏通用踩坑（真源）
│   └── templates/
│       ├── KIT_README.md          # → 游戏仓 docs/games/<id>/KIT_README.md
│       ├── product-doc.template.md / product-doc.example.md
│       ├── spec.template.md
│       ├── BACKEND-CONTRACTS.README.md
│       ├── AGENT.md.template / AGENTS.md.template
│       └── fixtures/README.md
├── skills/
│   ├── h5-game-orchestrator/      # 总控
│   ├── h5-game-spec/              # ① 产品文档
│   ├── h5-game-preview/           # ② Preview 原型
│   ├── h5-game-server/            # ③-S 后端引擎
│   ├── h5-game-admin/             # ③-A 管理端（按需）
│   ├── h5-game-dev/               # ③-F 玩家 App
│   ├── h5-game-test/              # ③ 子门禁 Mock E2E
│   ├── h5-game-live-test/         # ④ 真联调
│   ├── h5-game-lessons/           # 通用踩坑记录
│   ├── h5-game-track/             # 埋点（玩法完成后，触发词加载）
│   └── agentmd-creator/           # 可选 AGENT.md
├── rules/
│   └── h5-game-kit.mdc            # → 游戏仓 .cursor/rules/
├── loop/                          # /loop dynamic 用 prompt
├── tests/e2e/                     # Playwright helpers + 用例模板
├── scripts/
│   ├── new-game.ps1 / scaffold-game.ps1 / init-game.ps1 / sync-kit.ps1
│   ├── run-e2e.ps1
│   ├── run-live-integration.ps1
│   └── fix-product-md-anchors.mjs
├── templates/scaffold/            # Vite 工程骨架（new-game 拷贝）
│   ├── public/sim-lobby.html      # ⑤ 多窗 sim（{{gameId}} 占位）
│   ├── public/core/               # 桥 / http / UI 组件（禁改 hybirdapp-plugin.js）
│   └── src/lib/throttle.ts, server-time.ts, …
├── playwright.config.template.js
└── package.template.json
```

> 游戏仓**不**复制整份 `docs/`；用 `KIT_README.md` 指回本仓路径。`LESSONS` 仅镜像为游戏仓 `docs/KIT-LESSONS.md`。

## 新游戏快速开始

### 1. 新建游戏仓库

在已打开本 KIT 的对话里对 AI 说：

```
帮我建游戏仓库。游戏 id 是 my-game，中文名是 <游戏的中文名>，放在 <目录>。
```

游戏 id、中文名和目录都要有。缺了哪样，AI 先问哪样，然后建好仓库。

仓库已经有了、只要这套工具时，对 AI 说：

```
这个仓库已经有了，帮我装上 KIT 工具链。游戏 id 是 my-game。
```

建仓和装工具链时，Skill 会一起装上，不用再单独装。只有仓库里没有技能时才对 AI 说：`帮我把 Skill 装进这个游戏仓库。游戏 id 是 my-game。` 缺游戏 id 或目录时，AI 先问。

### 2. 开始开发（推荐说法）

在游戏仓对 AI 说：

```
新游戏 my-game，规则是：……
```

由 **`h5-game-orchestrator`** 判断当前步并加载对应 Skill（①→②→③→④→⑤）。

### 3. 五步流程与两种终点

#### 工作流里人要做什么

AI 按 ① 产品文档、② 可点原型、③ 后端和玩家前端（需要管理端时一并做）并跑通模拟测试、④ 真环境自动联调、⑤ 多人模拟对局往下做。人在下面几个点拍板。没说确认，AI 停在原地。

```mermaid
flowchart TD
  startNode[人对AI说建游戏仓库] --> askId{游戏id中文名和目录齐了吗}
  askId -->|否| startNode
  askId -->|是| createRepo[AI建仓]
  createRepo --> rules[人说出规则人数阶段以及要不要管理端和数据库]
  rules --> product[AI写产品文档]
  product --> checkDoc{人核对产品文档}
  checkDoc -->|要改| product
  checkDoc -->|确认| preview[AI做可点原型]
  preview --> checkUi{人按该阶段的视角看}
  checkUi -->|位置不对或缺按钮| preview
  checkUi -->|要改规则| product
  checkUi -->|确认并停在预览| previewDone[预览完成]
  checkUi -->|确认并继续| dev[AI写后端前端和按需管理端并跑模拟测试]
  dev --> askPath{要本机仓库路径吗}
  askPath -->|是| humanPath[人给出路径]
  humanPath --> live[AI跑真联调]
  askPath -->|否| live
  live --> liveOk{真联调全绿吗}
  liveOk -->|否| dev
  liveOk -->|是| techDone[技术完成]
  techDone --> sim{人用sim打一局看对不对}
  sim -->|不对| dev
  sim -->|对| productDone[产品完成]
```

- **开工**：人对 AI 说「帮我建游戏仓库」，并给出游戏 id、这款游戏的中文名和目录。缺了哪样，AI 先问哪样。建好后，人说出游戏规则、人数、阶段，以及要不要管理端、要不要数据库。没有这些时，AI 先问，不写产品文档。
- **① 产品文档写完**：打开 `product.md`，核对玩法、阶段、最少最多人数、返回文案，以及顶栏、座位、踢人、准备底栏是否符合这款游戏。§1.1 里管理端和数据库必须是明确的是或否。文末待确认项要逐条拍板。回复「确认产品文档」后才做原型。只想看界面、暂不接后端时，说明停在预览。
- **② 原型能点之后**：打开 Preview，按产品文档里该阶段的视角逐个看，点按钮看下一态。准备厅固定是房主、其他已加入、观众。别的阶段不固定三种，加载页可以是全员，身份阶段按那款游戏的身份再加观众。看的是画面和流程，这一步没有真实请求。位置不对、缺按钮、多了不该有的元素，直接告诉 AI 改原型，改到合适再继续看。回复「确认原型」后才写后端和真实接口。要改规则就回到产品文档再确认一次，不在原型里口头改玩法。
- **③ 和 ④**：人不做验收。AI 写代码并把模拟测试、真联调跑到全绿。只有被问到本机后端仓、管理端仓路径时才回答。④ 需要本机能启动 Docker。全绿才算技术完成。有失败就让 AI 修，不拿去模拟对局里补测。
- **⑤**：④ 全绿之后，人打开 `sim-lobby.html`，多开几个窗口打一局，看对不对。不对就告诉 AI 改，改完再打。看对了才算产品完成。④ 还没全绿时，这次体验不算正式验收。

两种停法见下面的模式表：预览停在 ② 已确认；完整技术停在 ④ 全绿；完整产品还要 ⑤ 看对了。

| 步 | Skill / 动作 |
|----|----------------|
| ① 产品文档 + §1.1 基础设施 → 人工确认 | `h5-game-spec` |
| ② Preview 原型 → 人工确认 | `h5-game-preview` |
| ③ 自主开发（③-S / ③-F / ③-A）+ **子门禁 Mock 全绿** | `h5-game-server` · `h5-game-dev` · `h5-game-admin` · `h5-game-test` |
| ④ **真联调 live 全绿**（技术交付） | `h5-game-live-test` · `run-live-integration.ps1` |
| ⑤ **人工 sim**（产品终点） | `sim-lobby.html`（④ 全绿后） |

| 模式 | 条件 | 终点 |
|------|------|------|
| **预览** | ③ 未齐 | ② 已人工确认即可停 |
| **完整（技术）** | ③ 齐 | ③ 子门禁 + **④ live 全绿** |
| **完整（产品）** | ③ 齐 | 上述 + **⑤ sim 通过** |

详见 [`docs/WORKFLOW-MODES.md`](docs/WORKFLOW-MODES.md)、[`docs/BACKEND-SPEC.md`](docs/BACKEND-SPEC.md)。

### 4. 本地开发与 Playwright

```powershell
cd <game-repo>
npm install
npx playwright install chromium

npm run dev                              # Vite 开发（:5173）
npm run build                            # 产出 dist/
npm start                                # Express 托管 dist（默认 :3100，见 LOCAL-SERVER-SPEC）
npx playwright test tests/e2e/<gameId>.spec.js
```

环境由 `public/core/utils/http-config.js` 按 **访问域名** 选择远端 API，不由 `npm start` 传参。

## kit 与游戏仓分工

| 放在 kit | 放在各游戏仓 |
|----------|--------------|
| Skill、Rule、TECH-STACK、Playwright helpers | **`src/`** Vue+Pinia 代码、`dist/` 构建产物 |
| product/spec **模板**；`BACKEND-CONTRACTS` 指针模板 | **`product.md`**、**`spec.md`**、**`BACKEND-CONTRACTS.md`**（指向自研 `h5-game-server-yongyan/docs/games/<id>/`） |
| 用例 **模板** | `tests/e2e/<gameId>.spec.js` |

## 升级 kit

游戏仓记录 `docs/games/<gameId>/KIT_VERSION.txt`。kit 更新后执行：

```powershell
& "<kit-root>\scripts\sync-kit.ps1" `
  -GameId "my-game" `
  -Target "<game-repo>" `
  -InstallSkills
```

**会同步**：Rule、Skills（`-InstallSkills`）、e2e helpers、`run-e2e.ps1`、`KIT_VERSION`、**`docs/KIT-LESSONS.md`（只读镜像）**  
**不会覆盖**：`product.md`、`spec.md`、`<gameId>.spec.js`、`src/`、`public/core/`、`BACKEND-CONTRACTS.md`（契约真源在 `h5-game-server-yongyan`，不在本仓）

**架构定案**：**一游戏一仓库**；`public/core/` 随 scaffold 落在各游戏仓内，**不建** `h5-game-common` 独立包。runtime 升级用 `sync-kit.ps1`（Skills/E2E）+ 必要时手动合并 scaffold 的 `public/core` 片段。

## 通用踩坑（全员共享）

| 项 | 说明 |
|----|------|
| **唯一真源** | kit `docs/LESSONS.md` |
| **游戏仓只读镜像** | `docs/KIT-LESSONS.md`（`init-game` / `sync-kit` 同步） |
| **怎么记** | 在游戏仓对 AI：**「记进工具包 LESSONS」**（须跨游戏；玩法专有 → 游戏 `spec.md`） |
| **别人怎么用** | ④⑤ 前读 kit LESSONS 或本仓镜像；kit 更新后跑 `sync-kit.ps1` 刷新镜像 |
