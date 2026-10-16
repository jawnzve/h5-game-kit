# 管理端规格（h5-game-admin-yongyan）

> 多游戏共用运营后台；与玩家链路 **①–⑤** 并行。  
> product **§1.1 需要管理端** 时：③-A 实现 + Mock E2E 为 **③ 子门禁**；**④ live** 验真 server + MySQL。

## 1. 仓库

| 项 | 说明 |
|----|------|
| 默认仓名 | `h5-game-admin-yongyan` |
| 技术 | Vite + React + Ant Design |
| 获取 | kit **不**自动 clone；进 ③-A 时 AI **询问**本机路径 |
| 下一款 | **在现有仓库里加页面**，不新建管理端。`src/pages/<gameId>/`、`src/api/<gameId>.ts`，并在布局菜单加一项 |

## 2. 职责划分

| 仓 | 职责 |
|----|------|
| **h5-game-server-yongyan** | Go 引擎、Redis、Centrifugo、**MySQL**、`/admin/games/{gameId}/...` |
| **h5-game-admin-yongyan** | 管理壳、页面、`src/api/<gameId>.ts` |
| **游戏前端仓** | `BACKEND-CONTRACTS.md` 指针；**不**复制 ops/SQL |

## 3. API 约定（共用壳）

| 项 | 说明 |
|----|------|
| 管理前缀 | `/admin/games/{gameId}/...` |
| 鉴权 | `X-Admin-Token` = server `ADMIN_TOKEN` |
| 环境选库 | 按 Host；本机 → 测试库（见 `docs/ops.md`） |
| 审核域名 | Host 含 `.audit` 或 `-audit.` 都是 audit，判断先于正式域。只认 `.audit` 时，`xxx-audit.qniqni.com` 会落到正式 |
| 游戏服地址 | 与玩家页同一套：local `http://<hostname>:4000`；small-test `https://chanpin-yongyan-h5-game-server-yongyan.small-test.haochang.tv`；audit `https://h5-game-server-yongyan-audit.qniqni.com`；prod `https://h5-game-server-yongyan.qniqni.com`。管理端不查资料网关 |

各游戏：`h5-game-server-yongyan/docs/games/<gameId>/ops.md`（**③-S** 维护）。

## 4. 新游戏 checklist（§1.1 要管理端时）

1. **①** §1.1 确认需要管理端 + MySQL 范围
2. **③-S** `ops.md` + SQL + handler + `go test` 绿
3. **③-A** 页面 + `admin-spec.md`
4. **③ 子门禁** Mock `npm run test:e2e` 全绿
5. **④ live** admin HTTP + **MySQL 断言**（见 `LIVE-INTEGRATION-SPEC.md`）
6. **⑤ sim** 可选另开 admin 随手抽验

## 5. 文件放哪

| 内容 | 位置 |
|------|------|
| 运营契约 | 后端仓 `docs/games/<gameId>/ops.md` |
| 管理页面 | `h5-game-admin-yongyan` 的 `src/pages/<gameId>/` |

## 6. 自动化验收

### 6.1 ③ 子门禁（Mock）

| 项 | 说明 |
|----|------|
| 运行 | `npm run test:e2e` |
| Mock | `mock-admin-api.js` 拦截 `/admin/...` |
| 不测 | MySQL |

### 6.2 ④ 门禁（Live）

| 项 | 说明 |
|----|------|
| 运行 | `npm run test:e2e:live`（待各游戏实现）或 `run-live-integration.ps1` |
| 验 | 真 server + **查库** |
| 替代 | v0.1 的 **⑥-O 人工真库** 主验收 |

## 7. Skill

`skills/h5-game-admin/SKILL.md`（③-A）、`skills/h5-game-live-test/SKILL.md`（④）
