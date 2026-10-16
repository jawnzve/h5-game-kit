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

## 工作流

没说确认，AI 停在原地。菱形是要拍板的地方。

```mermaid
flowchart TD
  startNode["用户 - 说帮我建游戏仓库，并给出游戏 id 和中文名"]
  createRepo["AI - 建游戏仓库"]
  rules["【1】用户 - 说出规则、人数、阶段，以及要不要管理端和数据库"]
  product["【1】AI - 写产品文档"]
  checkDoc{"【1】用户 - 核对产品文档"}
  preview["【2】AI - 做可点原型"]
  checkUi{"【2】用户 - 核对各视角原型"}
  beDev["【3】AI - 开发后端"]
  beTest{"【3】AI - 后端自测通过吗"}
  feDev["【3】AI - 开发玩家前端"]
  feTest{"【3】AI - 玩家前端自测通过吗"}
  adDev["【3】AI - 开发管理端"]
  adTest{"【3】AI - 管理端自测通过吗"}
  joinReady["【3】要做的自测都通过"]
  live["【4】AI - 跑真联调"]
  liveOk{"【4】AI - 真联调全绿吗"}
  techDone["【4】AI - 技术完成"]
  sim{"【5】用户 - 用 sim 打一局看对不对"}
  productDone["游戏开发完成"]
  startNode --> createRepo --> rules
  rules --> product --> checkDoc
  checkDoc -->|要改| product
  checkDoc -->|确认| preview --> checkUi
  checkUi -->|调整原型| preview
  checkUi -->|要改规则| product
  checkUi -->|询问 h5-game-server-yongyan 路径| beDev
  checkUi -->|询问游戏前端仓路径| feDev
  checkUi -->|要管理端时询问 h5-game-admin-yongyan 路径| adDev
  beDev --> beTest
  beTest -->|否，修 BUG| beDev
  beTest -->|是| joinReady
  feDev --> feTest
  feTest -->|否，修 BUG| feDev
  feTest -->|是| joinReady
  adDev --> adTest
  adTest -->|否，修 BUG| adDev
  adTest -->|是| joinReady
  joinReady --> live
  live --> liveOk
  liveOk -->|否| beDev
  liveOk -->|否| feDev
  liveOk -->|否| adDev
  liveOk -->|是| techDone --> sim
  sim -->|不对| beDev
  sim -->|不对| feDev
  sim -->|不对| adDev
  sim -->|对| productDone
```

## 各步在做什么

总控是 [`skills/h5-game-orchestrator`](skills/h5-game-orchestrator/SKILL.md)。门禁和两种停法的全文在 [`docs/WORKFLOW-MODES.md`](docs/WORKFLOW-MODES.md)。

### 建仓

从这里开始。后面的 1 到 5 步都在这个仓库里做。

【人工】在已打开本 KIT 的对话里一次说完：`帮我建游戏仓库。游戏 id 是 my-game，中文名是 <游戏的中文名>，放在 <目录>。` 游戏 id 和中文名在这一句里给出，并带上目录。仓库已经有了、只要这套工具时说：`这个仓库已经有了，帮我装上 KIT 工具链。游戏 id 是 my-game。`

【AI】按 [`skills/h5-game-orchestrator`](skills/h5-game-orchestrator/SKILL.md) 建仓，脚本是 [`scripts/new-game.ps1`](scripts/new-game.ps1)。Skill 会一起装上。已有仓库只要工具链时，装进该仓库，脚本是 [`scripts/init-game.ps1`](scripts/init-game.ps1)。

### 1 产品文档

【AI】按 [`skills/h5-game-spec`](skills/h5-game-spec/SKILL.md) 写 `docs/games/<gameId>/product.md`。格式用 [`docs/templates/product-doc.template.md`](docs/templates/product-doc.template.md)，填法看 [`docs/templates/product-doc.example.md`](docs/templates/product-doc.example.md)。

【人工】打开产品文档，核对玩法、阶段、最少最多人数、返回文案，以及顶栏、座位、踢人、准备底栏是否符合这款游戏。§1.1 里管理端和数据库必须是明确的是或否。文末待确认项要逐条拍板。回复「确认产品文档」后才做原型。

### 2 可点原型

【AI】按 [`skills/h5-game-preview`](skills/h5-game-preview/SKILL.md) 做可点原型。外壳见 [`docs/PREVIEW-UI-SPEC.md`](docs/PREVIEW-UI-SPEC.md)。这一步没有真实请求。

【人工】核对各视角原型，点按钮看下一态。准备厅固定是房主、其他已加入、观众。别的阶段不固定三种。要调整原型，直接告诉 AI 改，改到合适再看。回复「确认原型」后进入第 3 步。要改规则就回到第 1 步再确认一次。

### 3 三个端各自开发并自测

【AI】后端、玩家前端、管理端三块同时做。每一块开发完自己自测，失败就在这一块修 BUG。要做的几块都通过之后，才进入第 4 步联调。人不做验收。§1.1 不要管理端时，这一块跳过。

| 块 | 开发 | 自测 | 文档 |
|----|------|------|------|
| 后端 | [`h5-game-server`](skills/h5-game-server/SKILL.md) | `go test` | [`docs/BACKEND-SPEC.md`](docs/BACKEND-SPEC.md) |
| 玩家前端 | [`h5-game-dev`](skills/h5-game-dev/SKILL.md) | [`h5-game-test`](skills/h5-game-test/SKILL.md) 的模拟测试 | [`docs/TECH-STACK.md`](docs/TECH-STACK.md)，游戏仓 `spec.md` 的 L2 表 |
| 管理端（§1.1 要时） | [`h5-game-admin`](skills/h5-game-admin/SKILL.md) | 管理端模拟测试 | [`docs/ADMIN-SPEC.md`](docs/ADMIN-SPEC.md) |

【人工】三条线分别给出对应仓库的本机路径：后端 `h5-game-server-yongyan`，玩家前端是当前游戏仓，管理端 `h5-game-admin-yongyan`（仅 §1.1 要管理端时）。

### 4 真联调

【AI】按 [`skills/h5-game-live-test`](skills/h5-game-live-test/SKILL.md) 和 [`docs/LIVE-INTEGRATION-SPEC.md`](docs/LIVE-INTEGRATION-SPEC.md) 跑 [`scripts/run-live-integration.ps1`](scripts/run-live-integration.ps1)。全绿才算技术完成。没全绿就回到第 3 步修，不拿去第 5 步补测。本机要能启动 Docker。

### 5 模拟对局

【人工】第 4 步全绿之后，打开脚手架里的 `public/sim-lobby.html`，多开几个窗口打一局，看对不对。本地服约定见 [`docs/LOCAL-SERVER-SPEC.md`](docs/LOCAL-SERVER-SPEC.md)。不对就告诉 AI 改，改完再打。看对了就是游戏开发完成。第 4 步还没全绿时，这次体验不算正式验收。

| 模式 | 条件 | 终点 |
|------|------|------|
| **预览** | 第 3 步未做 | 第 2 步已确认即可停 |
| **完整（技术）** | 第 3 步做了 | 第 3 步模拟测试全绿 + **第 4 步真联调全绿** |
| **完整（产品）** | 第 3 步做了 | 上述 + **第 5 步看对了** |

## 新游戏快速开始

### 1. 新建游戏仓库

在已打开本 KIT 的对话里对 AI 说：

```
帮我建游戏仓库。游戏 id 是 my-game，中文名是 <游戏的中文名>，放在 <目录>。
```

游戏 id 和中文名在这一句里给出，并带上目录。AI 接着建仓。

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

由 **`h5-game-orchestrator`** 按上面的 1 到 5 步加载对应技能。

### 3. 本地开发与 Playwright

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
