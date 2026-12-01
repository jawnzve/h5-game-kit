---
name: h5-game-server
description: >-
  语音房 H5 流程③-S：在 h5-game-server-yongyan 注册 Engine、撰写 im/rest/fixtures；
  go test 全绿为 ③ 子门禁。① 要管理端/MySQL 时一并 ops/SQL/admin handler。
  触发：② Preview 已确认。
---
# h5-game-server

## 流程位置

**③-S 自研后端** — ② Preview **已人工确认**之后；产出契约 + 引擎 + **`go test` 全绿**（**③ 子门禁**）。

必读：`docs/BACKEND-SPEC.md`。§1.1 要跨语音房匹配时再读 `docs/MATCH-SPEC.md`：调用公共匹配，把产品文档里的人数和文案传进去。不要在游戏引擎里重写队列。房主离座整组退出；其他玩家离座只更新名单，匹配继续。匹配中拒绝加入，观众看到同一份座位表。

## 前置

1. 后端仓库是 `h5-game-server-yongyan`。先确认本机路径（**禁止**自动 clone）
2. `product.md` 已确认（含 **§1.1**）

## 输出

- `internal/games/<gameId>/` + `docs/games/<gameId>/im.md`、`rest.md`、`fixtures/`
- 有结算页时：局终立刻清座，阶段回到 `ready`，本局字段清空，并删掉这个房间。不要把 `settle` 存成房间阶段。下一次 `join` 当新房写入，`version` 从 0 计。读到残留的 `settle` 时同样清座回 `ready`。操作接口的 HTTP 回包只表示成败。有人的准备厅或局中 30 分钟没有写入就会过期删房，过期不推 IM，重建后 `version` 也从 0 计。前端怎么钉住见 `h5-game-dev`，这里不重复
- 昵称、头像、性别由游戏服查。除本机 sim 外，`im-token` 和入座（含再来一局入座）各查一次。成功写入响应或座位。忽略 body 的 `name`、`avatarUrl`、`gender`。小测浏览器查失败返回「查不到该用户资料」，不进房。真机查失败仍成功，用占位昵称、空头像、性别 0。本机 sim 不查，按 userId 生成占位昵称。配置中心项目 `loong`、服务 `h5-game-server` 的 `[qni]`。拉不到这三项的环境不要假定有资料网关
- 第一个入座的是房主；房主离开或被踢后交给还在座、最早入座的下一位。最少人数和最多人数与前端同一对数字
- 踢人是单独的 `kick`，只在准备阶段。座位效果与准备阶段 `leave` 相同，不记逃跑，并禁 30 秒再加入。不要用 `leave` 代替 `kick`
- `GET /health` 免签，返回 `serverTime`。这是通用接口，新游戏不要另写一套校时
- （§1.1 要管理端）`ops.md`、SQL、admin handler
- （§1.1 要 MySQL）`docs/sql/` 脚本
- **`go test ./internal/games/<gameId>/... -count=1` 全绿**

## 步骤

1. 确认后端仓路径
2. 实现状态机 + 契约 + 注册
3. 跑测至全绿
4. 若 §1.1 要管理端：完成 ops/SQL/handler → 提示 **③-A**
5. 与 ③-F、③-A 子门禁均绿 → **④ live**

## 单测约定

- 内存 `go test`；**不替代** ④ live
- `docker compose e2e` 归入 **④**（见 `LIVE-INTEGRATION-SPEC.md`）

## 禁止

- `go test` 未绿宣称 ③-S 完成或进 ④
- 编造契约字段

## 参考

- `docs/BACKEND-SPEC.md`、`docs/ADMIN-SPEC.md`、`docs/LIVE-INTEGRATION-SPEC.md`
