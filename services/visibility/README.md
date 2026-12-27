# XPilot 公开可见性检测服务

工具页（/tools/#visibility）仅向 `https://visibility.xpilot.one/check` 提交目标用户名。用户无需登录、安装扩展或提供帖子链接。独立的 Cloudflare Worker + D1 负责公共数据查询，网页上的 `visibility-core.js` 负责对比 ID。该服务不使用会员数据库、访问者的 X 会话或任何第三方检测报告。

## 获取数据和判定

- 默认 `SOURCE="fxembed"`。通过 [FxEmbed v2 公开数据接口](https://docs.fxembed.com/api/introduction/) 查找用户名和数字账号 ID，读取带回复的时间线，再核对近 7 天的公开单帖、回复详情及父帖对话。该来源不需要付费密钥。
- 单帖可读取只证明链接可见。回复在对话内可见要求作者、回复 ID 和父帖 ID 同时匹配。按最新和点赞排序取样，遇到游标时在请求上限内继续分页。缺失不能证明隐藏。点赞排序和默认推荐排序不同。
- 当前来源不提供 X 搜索、下拉建议与默认排序。页面列出实际观察到的结果，不给不完整的测量打满分。
- `source.mjs` 保留另一个原始数据适配器。仅显式设置 `SOURCE="rapidapi"`、设置专用密钥和额度才会调用。生产环境没有启用此模式。更换数据源前应同步页面说明和隐私政策，并等待旧缓存到期。

## API

- POST 请求必须带 `Content-Type: application/json`，请求体为 `{"handle":"example"}`。仅接受 1 到 15 位英文字母、数字或下划线。
- 成功响应为 `{ok:true,evidence,at}`。采样时间为 UTC Unix 毫秒，缓存命中不改变原始时间。无数据、未命中和完整性证据分开处理。资料正常但时间线读取失败时不缓存。
- 错误为 `{ok:false,error}`。错误值包括 `invalid`、`unconfigured`、`rate` 和 `unavailable`。第三方 404 或不可用不能证明账号不存在或受到处罚。
- 仅接受 `https://xpilot.one` 和 `http://127.0.0.1:8141` 两个浏览器来源。外部调用者可以伪造 Origin，服务端仍执行限流。浏览器请求使用 `credentials: 'omit'` 和 `referrerPolicy: 'no-referrer'`。

## 部署与验证

在网站目录运行 `npm run verify` 和 `npm run check:visibility`。后者需要 Playwright 和 Chrome，离线运行。

线上已建独立 D1 数据库 `xpilot-visibility`。进入本目录，将 `wrangler.toml` 复制为忽略追踪的 `wrangler.live.toml`。用 `wrangler d1 list` 中的对应 ID 替换副本的全零占位值，保持 `DB` 绑定。首次创建环境才需初始化表结构。后续只需运行部署命令。

```sh
wrangler d1 execute xpilot-visibility -c wrangler.live.toml --remote --file=./schema.sql
wrangler deploy -c wrangler.live.toml
```

在生产环境的 /tools/#visibility 用真实公开用户名验证单帖链接和对话判定。保持专用数据库、密钥和本地配置独立于静态网站。部署后确认新的 Worker 版本已生效，再发布静态页面。

## 限额和缓存

每 IP 每 10 分钟限查询 12 次，包含缓存命中。单次最多 12 次上游请求，同时运行至多 3 个不同目标的检查。每 UTC 日上游请求总上限 4000 次。请求超时 21 秒。将 `DAILY_REQUEST_LIMIT` 改为零再部署可停用新查询。

D1 数据包括时间段内的 IP 散列和计数、目标用户名、帖子和回复的编号、采样时间及判定依据。结果缓存有效期 10 分钟，每 10 分钟执行一次过期清理。浏览器在当前页面内复用上次结果至缓存到期。不会向上游转发用户 IP、Cookie 或请求头，也不保存帖子正文、其他用户的资料和原始响应。
