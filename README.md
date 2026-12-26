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

The homepage accepts a public X username or profile link. The browser sends only the normalized username to the [XPilot visibility service](services/visibility/README.md). No Chrome extension, X session or manual evidence is needed. The service looks for matching author, post and parent IDs in public data. A reply permalink alone cannot establish visibility under the parent. Search, autocomplete and X's default reply ranking are currently unavailable.

Run `npm run verify` and `npm run preview` to view [the local site](http://127.0.0.1:8141/?lang=zh#visibility). Submitting the preview form queries the production service.

### Browser integration test

Run `npm run check:visibility` with Playwright available to Node and Chrome installed. The test disables extensions and mocks all network responses. It checks both languages on mobile and desktop, including invalid handles, rate limiting, retry, privacy and result links.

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
