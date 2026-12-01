# 自研后端规格（h5-game-server-yongyan）

> 多游戏一服务。新游戏 **不**新建后端仓，只加引擎与契约。  
> 与 **`WORKFLOW-MODES.md` ③-S** 对应。

## 1. 仓库

| 项 | 说明 |
|----|------|
| 默认仓名 | `h5-game-server-yongyan` |
| 技术 | Go + Centrifugo + Redis +（按需）MySQL |
| 获取 | kit **不**自动 clone；进 ③-S 时 AI **询问**本机路径 |

## 2. 新游戏要做什么

1. `internal/games/<gameId>/` — Engine / State
2. `docs/games/<gameId>/` — `im.md`、`rest.md`、`fixtures/`；（§1.1 要管理端）`ops.md`
3. （§1.1 要 MySQL）`docs/sql/`
4. registry 注册

## 3. 隔离约定

| 维度 | 规则 |
|------|------|
| REST | `/api/games/{gameId}/...` |
| Channel | 见下方。namespace 固定 `{gameId}_game` |
| Redis | key `h5g:{gameId}:{roomId}:snap`。`REDIS_PASSWORD` 必填，空密码拒绝连接 |

游戏广播：`CENTRIFUGO_CHANNEL_ENV` 为空时 `{gameId}_game:{roomId}`；非空（去空格并小写）时 `{gameId}_game:{env}:{roomId}`。冒号前仍是 namespace。连通性冒烟用同一 namespace、房间号固定 `test`。本机和 small-test 开放，审核和正式关闭。新游戏在 Centrifugo 配置里只加 `{gameId}_game`。

环境段是进程配置，不要按请求 Host 自动填——广播没有 HTTP 请求。正式留空。与正式共用同一台 Centrifugo 时，审核填 `audit`，小测填 `small-test`。本机 Docker 自有 Centrifugo 时留空。写在该环境的 `config.yml`，进程启动时读取；注释行不算。域名已是小测、但这项为空时，频道仍是 `{gameId}_game:{roomId}`。用冒烟接口返回的 `channel` 核对，小测应为 `{gameId}_game:small-test:test`。

### 3.1 浏览器 sim

`ALLOW_SIM` 默认开启时，只有解析为 **local** 或 **small-test** 才接受 sim。`prod` / `audit` 强制拒绝，错误码 `sim_disabled`。前端用 `?sim=1` 与 `userId` 走 sim；真机用 Header `authorize-token`。

small-test 的 sim 房间号可以是语音房纯数字。游戏服按用户 ID 查资料：`im-token` 把昵称、头像、性别放进响应；入座再查一次写入座位，忽略 body 里的展示字段。小测浏览器查失败不进房。真机查失败仍进房，用占位昵称。本机 sim 不查，服务端按 userId 生成占位昵称。

准备阶段座位与移出由各游戏引擎实现：点空位入座或换座，离座不把后面的人往前排。踢人是单独的 `kick`，只在准备阶段，不走 `leave`。座位效果与准备阶段离座相同，不记逃跑，并禁 30 秒再加入。冷却未结束时再点加入，前端按剩余秒数提示，不发 `join`。前端按桥能力探测（不是高低 App 版本一刀切）；踢人权只认语音房身份桥 owner/admin（本局 H5 房主不行），服务端通常不校验语音房角色（信任客户端）。

局终清座：有结算页的游戏，服务端在本局结束时立刻清空座位，阶段回到 `ready`，本局字段一并清空。房间不再停在 `settle`。当时在线的人用局终那一帧在本地钉住结算页。刷新或重新打开只看到当前房间。操作接口的 HTTP 回包只表示成败。权威状态走 IM，弱网再由客户端 sync。前端不拿回包改画面。

房主：空厅第一个入座的是房主。房主离开或被踢后，交给还在座、最早入座的下一位。最少人数和最多人数写在该游戏的产品说明里，前端和服务端用同一对数字。不满最少人数不能开局，达到最多人数不能再加入。

§1.1 要跨语音房匹配时，规则见 `docs/MATCH-SPEC.md`。公共队列在 `internal/match`。游戏传入下限、最佳人数、上限、等待时间和四句文案，并自己实现凑好一桌之后的开局。房主离座整组退出队列；其他玩家离座只从名单拿掉，匹配继续，等待不重计。匹配中拒绝 `join`，本房观众（含离座后再进来的人）看到同一份座位表。

## 4. 写入顺序（强约束）

`改状态 → version++ → Save Redis → publish IM`。

## 5. 房间持久化

按 `roomId`。**0 人座位不写 Redis**（sync 无房只回内存空大厅；最后一人离开 / 局终回空立刻 `Delete`）。有人的 ready / 局中 snap TTL **30m**（滑动续期）。`ROOM_TTL_EMPTY` 配置项保留但不再生效。

## 6. 前端同步约定（供 ③-F 对齐）

IM 单通道；REST 与 IM 同 snapshot DTO。版本比较和结算钉住按 `h5-game-dev` 接。局终删房、序号从 0 计按 `h5-game-server`。

有时限的阶段，快照带结束时刻（服务器时间，毫秒）。字段名按该游戏契约。前端只用来展示倒计时，到点由后端切阶段。

`GET /health` 免签，返回 `serverTime`。前端用它校时，并加上单向 RTT/2。不要用桥 `timestamp`。回前台再打一次。

## 7. ③ 子门禁（go test）

| 项 | 说明 |
|----|------|
| 命令 | `go test ./internal/games/<gameId>/... -count=1` |
| 范围 | 内存引擎；**不连** Redis / IM / MySQL |
| 与 ④ | **未全绿不得进 ④** |

## 8. ④ live（server 部分）

| 项 | 说明 |
|----|------|
| 命令 | `docker compose --profile test run --rm e2e`（live 编排内必跑） |
| 规格 | `docs/LIVE-INTEGRATION-SPEC.md` |
| MySQL | profile `live` + `mysql-test`（按 §1.1 演进） |

## 9. 运营与管理端

- §1.1 要管理端 → **③-S** 写 `ops` + SQL + handler；**③-A** 做 UI
- Mock admin E2E = **③ 子门禁**；真库 = **④ live**

## 10. Skill

`skills/h5-game-server/SKILL.md`（③-S）、`skills/h5-game-live-test/SKILL.md`（④）
