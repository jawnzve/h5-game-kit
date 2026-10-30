---
name: h5-game-dev
description: >-
  语音房 H5 流程③-F：Vue3+Vite+TS+Pinia 完整接 IM/REST/sync；契约真源在自研后端仓，前端只读。
  完成后跑 ③ 子门禁 Mock E2E（h5-game-test）。
---
# h5-game-dev

## 技术栈（必须）

见 `h5-game-kit/docs/TECH-STACK.md`：IM/REST/sync → `src/services/` + Pinia；**禁止**改 `hybirdapp-plugin.js`。

## 流程位置

**③-F 玩家前端完整开发** — ② Preview **已确认**；**③-S** 契约可读（可并行，但对接前须契约与引擎一致）。

## 输入

- 已确认 `product.md`（含 §1.1）+ ② Preview 共用 SFC
- 后端仓 `im.md` / `rest.md` / fixtures（`BACKEND-CONTRACTS.md`）——**只读**

## 输出

- App 完整：`identity` / Centrifugo / sync / REST；`version` 幂等
- 小测电脑浏览器：不在 App 内且还没有 `sim=1` 时，先填用户 ID 和可改房间号（允许纯数字），再以 sim 进入。按用户 ID 查 small-test 资料网关，失败则停住；该令牌只在 small-test sim 使用。本机 sim 不查资料。审核、正式不提供该入口。见 `docs/LOCAL-SERVER-SPEC.md` §5.1、`docs/BACKEND-SPEC.md` §3.1
- 资料请求用脚手架 `src/services/user-profile.ts`，不要重写签名。查到的字段按该游戏 `rest.md` 放进 `join`
- 进房检测用 `runRoomEntry`。`fetchSync` 空大厅也要带回 `ready`，算成功；失败留在加载页。`channel_full` 由它弹窗并关页，不要再画加载失败清单。校时只在进房、回前台、签名过期重试，打 `GET /health` 后 `applyServerTime`。桥 `timestamp` 不校时。IM 和操作回包不校时。8 秒到了不再发下一步；已经发出的请求按自己的 8 秒等到返回再判断。通过后资源预加载最多再等 5 秒。加载失败文案和进度条用脚手架的 `LoadingFail`、`LoadingProgress`。预加载文件写在 `asset-preload-catalog.ts`。`join` 字段按该游戏 `rest.md`
- 准备底栏用 `ReadyFooter`。`join` 接到该游戏入座接口，`start` 接到开局接口，`leave` 和 `cancel` 接到准备阶段离座（不关页）。接口名按该游戏 `rest.md`。点之前先 `toastIfRoomFull` / `toastIfTooFewPlayers` / `toastIfKickBlocked`。§1.1 要跨语音房匹配时，按钮、弹窗、空位三个灰点和四句提示用脚手架那套，规则见 `docs/MATCH-SPEC.md`，不要重写。观众也显示弹窗。匹配中「加入游戏」和「开始游戏」仍留着，点到提示「正在匹配中，稍后再试」，不发 `join` / `start`。离座后再进仍是观众
- 进局后 `setSyncHandler` 走 `runWithInGameRecovery`，失败锁画面、警告框重连，不吐司。HTTP 成功或倒计时归零后 `createImWaitSync` 等 2 秒；收到已应用的 IM 后 `stop`。IM 若在 HTTP 返回前已经采用，不要再开这 2 秒。结算钉住或仍在加载页时不要为等 IM 去 sync。不要 `startDelayedSyncDetection`。壳上挂 `useRuntimeRecoveryUi`。转圈在这一次 sync 的 HTTP 结束时关掉，不因为 IM 先到就提前关。转圈文案用脚手架里的「同步数据中...」。转圈期间只有顶栏返回、规则、设置可点。IM 非主动断开用 `createImReconnect`：转圈「网络不好，重连中...」，等 1 秒再连 1 次，成功后补 sync；仍失败才出警告框。点重新连接走 `retry`
- 倒计时用 `createCountdownTicker`。结束时刻从该游戏快照取。展示 `{N}s` 用 `formatStageCountdownLabel`。只展示，到点由后端切阶段。哪些阶段显示、多久，写在 product.md。结束时刻和上一帧不同时调用 `noteEndsAtChanged`，否则归零回调不会再响。同一结束时刻只武装一次，必须先见过剩余大于 0 再落到 0。进页时已经过期的时刻不要武装
- 拿到 roomId 后调用 `probeBridgeCapabilities`，并 `setForegroundRoom`。房号变了时 `setForegroundRoomChangedHandler`：断开旧 IM，连新频道，`resetSettlePin`，清空本地 `version`，只 sync 一次。回前台由生命周期自己问桥，不用再写。点空位用 `seatSelectAction`，格子用 `buildSeatSlots`。人数上下限与该游戏引擎相同
- 同一个操作还没结束，或 200 毫秒内再点，`throttleApiCall` 返回 false 并吐司「操作太快了，慢一点」，不重复发请求。请求中只改该按钮文案（如「开始中...」），不置灰、不 `disabled`。同一栏其它按钮仍显示，再点走这句吐司。HTTP 成功后藏这些操作钮，等 IM 再露出下一态。失败则恢复原本文案，并 toast 该游戏已有的失败文案。操作接口的回包只表示成败，不要 `applySnapshot`
- 踢人是单独的 `kick`，不走 `leave`。确认后把目标 id 发给 `kick`。点踢人按钮时不吐「被房主或管理员踢出游戏」。解禁时刻的字段名按该游戏契约，传给 `decideIncomingSnapshot` 的 `kickUntil`
- 采用一条快照只调用 `decideIncomingSnapshot`。不要在产品文档或游戏里再写一套。`source` 为 `im` 或 `sync`。把本地和这条的 `version`、`matchId` 传进去；离开结算后 `settleLeavePending` 传 true。比本地新才采用。更旧的默认丢掉。人走光或局终清座后房间会删掉，下一次加入是新房，`version` 从 0 再计；准备厅挂满 30 分钟无写入也会这样，而且不会推一条过期消息。本地还握着上一局的高 version 时，这条更小的新快照仍要采用：sync 且 `matchId` 不是同一局；IM 是准备阶段回绕，或已经离开结算后的非结算旧包。迟到的 `settle` 继续丢。`apply` 为 false 就丢掉，不要自己再比序号，也不要改本地 version，尤其不要用丢掉的结算包的高 version 盖住重建后的低 version。为 true 时先把 `toasts` 逐条 toast，`kickedUntil` 非空就记下。然后改画面，再 `noteSettleSnapshotApplied(阶段, matchId)`。空 `matchId` 的大厅不要清掉「已离开结算」，新一局带上 `matchId` 再清。结束时刻变了就 `noteEndsAtChanged`。这条 IM 已经采用则调用 `createImWaitSync` 返回的 `stop`。准备厅自己从在座变成不在座、而且 version 变小，吐司用函数给出的「房间已刷新，请重新加入」，不要自动入座。结算钉住、回到首页、再来一局已经入座，不另弹这句
- 头像上放 `KickMenu`（查看面板 \| 踢人）。准备阶段点他人头像 `openKickSheet`（Preview 带上 `viewportId`）；点自己直接开用户面板。局中/结算点头像开面板（投票选人时仍优先选人）。顶栏用 `GameTopBar`，放在已有四边距的内容区里，不要再加一层顶部间距。规则用 `RulesPopup` 传入条文。设置弹窗自己画外壳，里面放 `SettingsFields` 并传入反馈地址。有音乐才 `registerBgm`，有音效才 `registerSfx`。② 如果另外画了顶栏、准备底栏、规则、设置行、头像菜单、加载页或麦克风，这里删掉自绘的，只留脚手架那一个
- 页面四边距由 `device-insets` 写入 `--kit-shell-padding-top/right/bottom/left`。上边只给顶栏让开刘海。某一块要横向铺满时，用 `--kit-shell-cancel-left/right` 抵消后再补自己的内边距。弹窗内边距取安全边距和 `--kit-shell-padding`（16px）里较大的那个
- 桥能力按桥探测（`probeBridgeCapabilities`），不要用高低 App 版本一刀切。无麦克风桥点麦克风 toast「更新APP使用此功能」；无用户面板桥 toast「更新APP查看用户面板」。踢人只认语音房身份桥 owner/admin（本局 H5 房主不能踢）；无身份桥 toast「更新APP使用此功能」，非房管 toast「仅语音房房主、管理员可以踢人」。麦克风没拖过时贴安全区右边，下边是安全下边距再加 80。背景音乐 `registerBgm` 后 `startBgmWhenReady`；关页面前先 `stopBgmForLeave`
- 结算阶段名用 `settle`。再来一局和结算页加入走 `requestSettleJoin`，回到首页走 `requestSettleHome`，按钮用 `settleExitButtons`。钉住、丢掉、序号从 0 再计，都在上面的 `decideIncomingSnapshot` 那条，不要再写一遍。`start` / `leave` / `join` 返回未入座时 force sync，不要只 toast 接口原文
- 返回：观众、加载页、结算页直接关页，不发 `leave`。准备阶段已入座先确认，确认后 `leave` 离座并关页，不记逃跑。局中已入座且未逃跑先确认，确认后 `leave` 并记逃跑。确认框用 `alertDialog`，标题和副文案只抄该游戏 `product.md` §2.8，不要自己编。底栏「离开游戏 / 取消准备」只离座，不关页
- `?e2e=1` 钩子；更新 `spec.md` L2 表
- **③ 子门禁**：提示跑 **`h5-game-test`**（Mock `test:e2e`）至全绿

## 禁止

- 在 ② Preview 阶段接真接口
- 在前端仓撰写/篡改契约
- React；编造字段

## 步骤

0. 读 `docs/LESSONS.md`；契约审查（缺 → 回 **③-S**）
1. 实现 services + Pinia + 绑定
2. `npm run build` → **`h5-game-test`** Mock E2E 至全绿
3. 与 ③-S（及 ③-A）子门禁均绿后 → **④ `h5-game-live-test`**

## 参考

- `docs/BACKEND-SPEC.md`、`docs/WORKFLOW-MODES.md`
- 接线以本节为准，不要去翻别的游戏仓
