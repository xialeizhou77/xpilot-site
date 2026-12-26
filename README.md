# XPilot — X (Twitter) Viral Trend Finder, Creator Top Posts & AI Growth Copilot

**[Official Website (中文)](https://xpilot.one/) · [Official Website (English)](https://xpilot.one/en/) · [Install from Chrome Web Store](https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn?utm_source=github&utm_medium=readme&utm_campaign=xpilot_site)**

XPilot lives natively inside the X (`x.com`) right sidebar for **both regular free X accounts and X Premium (Blue) creators**:

- **Real-Time Viral Trend Radar (No X Premium Needed)**: Live views-per-hour velocity badges in your X feed, automatic promoted-ad hiding, and curated 24h breakout boards.
- **Creator rankings**: Open the 7-day list to rank available original posts by views. Select that creator in the writing workspace to see up to 10 top posts from the last 30 days.
- **24h 20-Keyword Niche Monitor**: Track up to 20 keywords or hashtags with retweets and spam filtered out.
- **`Option+P` Pre-Flight Draft Audit**: Instant offline check for X's 280 weighted character limit, "Show more" fold line, external links, and AI clichés.
- **Voice-Cloned Batch Writing & Native X Scheduling**: Clone creator writing voices, batch-draft posts using built-in X Grok (zero extra API fee) or BYOK (OpenAI / Claude / Gemini / DeepSeek), and schedule directly into X's native queue.
- **90-Day Follower Attribution & Creator Analytics**: Review impression trends and model earnings separately.

---

## X tools and account visibility

- [Tools and extensions directory](https://xpilot.one/en/tools/) ([插件与工具目录](https://xpilot.one/tools/))
- [Account visibility check](https://xpilot.one/en/#visibility) ([账号限流检测](https://xpilot.one/#visibility)) helps investigate visibility issues. The results cannot confirm whether X has restricted an account.

### Checking account visibility

XPilot compares exact IDs from the profile timeline and search, then compares the same reply under its parent in ranked and chronological views. A folded reply counts as visible with a ranking anomaly. Missing replies require both complete lists, all folded groups and confirmed open reply permissions. A search miss requires full coverage and two original posts published between 15 minutes and 7 days ago. The score is the fraction of observed checks that passed. Unavailable measurements are omitted.

- Run `npm run verify` and `npm run preview`. Open [the local site](http://127.0.0.1:8141/?lang=zh#visibility) in Chrome with the sibling XPilot extension v1.3.23 or newer reloaded. The preview server detects the local unpacked extension ID on macOS and Linux. Set `XPILOT_EXTENSION_ID` for a different unpacked ID. The published site uses the Chrome Web Store ID.
- The extension asks for permission before viewing public X pages with another signed-in account. A check uses no XPilot server. The manual mode compares records in memory in the current tab.
- For automatic checks without an extension, see [optional cloud sampling and limits](services/visibility/README.md). Cloud mode needs a separate raw-data subscription and a deployed Worker. It is disabled by default.

### Browser integration test

With `npm run preview` running, execute `npm run check:visibility` in a second terminal. This optional test needs Playwright and its Chromium installation, plus the sibling `../xpilot` folder. It loads the unpacked extension into a temporary profile and serves synthetic X pages. It covers declining a request, checking all four signals, switching reply order, closing temporary tabs and handling a private profile, self check or signed-out observer.

## Guides & Comparisons

- [X Viral Trend Finder & Creator Top Posts](https://xpilot.one/en/features/x-trend-finder/) ([中文专题](https://xpilot.one/features/x-trend-finder/))
- [XPilot vs. Twemex (Tweet Hunter X) for X.com](https://xpilot.one/en/vs/twemex/) ([Twemex 侧栏替代对比](https://xpilot.one/vs/twemex/))
- [Tweet Hunter Shutdown Migration Guide & XPilot vs. Typefully](https://xpilot.one/en/vs/typefully-tweethunter/) ([Tweet Hunter 关停迁移指南与 Typefully 对比](https://xpilot.one/vs/typefully-tweethunter/))

---

## XPilot · X (推特) 热点挖掘雷达、爆款透视与 AI 自动运营 Chrome 插件

无论你是**没开蓝 V 的普通 X 用户**（刷 24h 热榜、看信息流实时流速、查看博主 7 天榜和分身写稿页的 30 天曝光前 10、监控 20 个赛道关键词），还是**持续输出的创作者**（一键克隆爆款写作分身、跨榜批量写稿写入 X 原生排期、`Option+P` 草稿与链接检查、追踪曝光与创作者收益），安装扩展即可免注册免绑卡享受 **7 天全功能免费试用**。

- 官网首页：<https://xpilot.one/>
- Chrome 应用商店：<https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn?utm_source=github&utm_medium=readme&utm_campaign=xpilot_site_zh>
- 价格与买断说明：<https://xpilot.one/pricing/>（按需单次买断，绝不自动续费，7 天无理由全额退款）
- 隐私政策：<https://xpilot.one/privacy.html>

## Local Static SEO Build & Verification

```bash
npm run build
npm test
```
