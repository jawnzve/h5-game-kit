# App 桥接

| 文件 | 说明 |
|------|------|
| `hybirdapp-plugin.js` | **桥本体**（含身份 / RTC / 麦克风 / 用户面板等）。游戏仓开发中**禁止**为修业务去改它；App 发新桥时由 kit 更新脚手架副本 |

`app-index.html` 在引入插件后、http-config 前，**内联注册空回调**（与 aeroplane-chess `app-index.html` §2.1 相同，非独立桥文件）。`onAIGameDevice` 先把数据存到 `window.__pendingAIGameDevice`，业务回调注册后再补一次，用来写页面四边距。

TypeScript 薄封装（kit 新增，参考项目无）：`src/bridge/`
