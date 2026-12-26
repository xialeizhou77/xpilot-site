# XPilot 账号可见性数据服务

独立的 Cloudflare Worker 和 D1 提供公开观测数据。官网负责解释结果。这些观测无法证明 X 对账号采取了限制措施。服务不需要会员数据库、浏览器扩展、X Cookie 或用户登录。

## 接口

- `POST https://visibility.xpilot.one/check` 接收 `application/json`，例如 `{"handle":"example"}`。只接受 1 到 15 位英文字母、数字或下划线，自动转小写。
- 成功返回 `{ok:true,evidence,at}`。时间为 UTC Unix 毫秒，缓存命中时保留原始采集时间。可见性证据中的 `null` 表示未取得观测，空列表表示取得的样本中没有命中。分页范围以 `complete` 和 `foldedComplete` 为准。
- 失败返回 `{ok:false,error}`。错误值为 `invalid`、`unconfigured`、`rate` 或 `unavailable`。调用方应显示暂时无法判断，不自动重复扣费请求。
- 仅接受来自 `https://xpilot.one` 和 `http://127.0.0.1:8141` 的 Origin。浏览器请求应使用 `credentials: 'omit'`。非浏览器调用者能伪造 Origin，预算和限流必须保留。

## 离线验证

在 `xpilot-site/` 下用支持 `node:sqlite` 的 Node.js 运行。测试使用内存数据库和模拟的上游响应，不需要密钥。

```sh
node --test tests/visibility-worker.test.js
npm run verify
```

## 首次配置

1. 确认 Cloudflare 账号、`xpilot.one` 区域和上游套餐的使用许可、计费单位、额度及超额收费规则。进入 `services/visibility/`。使用已登录的 Wrangler 执行 `npx wrangler d1 create xpilot-visibility`，用返回的新数据库 ID 替换本目录 `wrangler.toml` 的全零占位值。保持独立绑定 `DB`。
2. 执行 `npx wrangler d1 execute xpilot-visibility --remote --file=./schema.sql` 初始化表。检查部署目标为 `xpilot-visibility`，保留默认零预算，执行 `npx wrangler deploy`。初次部署将绑定 `visibility.xpilot.one`。
3. 通过 `npx wrangler secret put RAPIDAPI_KEY` 的交互提示设置该 Worker 专用的 RapidAPI 密钥。上游固定为 `x-twitter-scraper-api2.p.rapidapi.com`。切勿将密钥写入静态网站、测试文件、Wrangler 配置、命令行参数或日志。
4. 仅在接受潜在费用后将 `DAILY_REQUEST_LIMIT` 改为明确的正整数并重新部署。确认接口就绪后，在 `xpilot-site/` 执行 `XPILOT_VISIBILITY_API=https://visibility.xpilot.one/check npm run build`，检查生成的页面后按官网发布流程上线。每次线上构建都要传入该公开地址。默认构建使用扩展或本地核对，不调用该域名。
5. 停用时将预算设回 `"0"` 并重新部署。官网移除构建变量、重新构建并发布即可恢复本地核对。

## 限额和隐私

- `DAILY_REQUEST_LIMIT` 默认 `"0"`，不调用上游。每个 UTC 自然日共享一个 D1 原子计数器。每次实际向上游发起请求前预扣一次，包括失败请求。若预扣后中断，扣减保留。一次冷查询最多发出 12 个上游请求。缓存命中不消耗上游额度。不同端点可能有不同计费权重，还应在服务商处设置硬性消费上限，并监控 Worker 和 D1 自身费用。
- `IP_CHECK_LIMIT` 默认每个 IP 每 10 分钟固定窗口 5 次，包含缓存命中。同一用户名仅允许一个采集任务，全局最多 3 个并发采集任务。请求超时为 21 秒，异常中断的锁在 30 秒后失效。达到限额或并发上限返回 429。
- 检测会把目标用户名和查询所需的公开 ID 发送给上游。用户的 Cookie、IP 和其他浏览器请求头不会被转发给上游。D1 保存分时段散列的 IP 计数、目标用户名、相关帖子和上级帖子 ID、发帖时间及可见性观测。其他用户名、无关 ID、正文、原始响应和上游错误不进入结果缓存。
- 缓存有效期 10 分钟。每 10 分钟的定时任务删除过期缓存、计数和锁，实际清理时间取决于定时任务执行。数据库备份、平台日志和第三方自身的数据保留应单独核实。不要开启请求正文、上游 URL 或密钥的日志记录。
