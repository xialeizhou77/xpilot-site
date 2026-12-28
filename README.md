# XPilot (X Pilot) · X (Twitter) rankings, creator tools and Chrome extension

**[Official Website (中文)](https://xpilot.one/) · [Official Website (English)](https://xpilot.one/en/) · [Install from Chrome Web Store](https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn?utm_source=github&utm_medium=readme&utm_campaign=xpilot_site)**

XPilot lives natively inside the X (`x.com`) right sidebar for **both regular free X accounts and X Premium (Blue) creators**:

- **Real-Time Viral Trend Radar (No X Premium Needed)**: Live views-per-hour velocity badges in your X feed, automatic promoted-ad hiding, and curated 24h breakout boards.
- **Creator rankings**: Open the 7-day list to rank available original posts by views. Select that creator in the writing workspace to see up to 10 top posts from the last 30 days.
- **24h 20-Keyword Niche Monitor**: Track up to 20 keywords or hashtags with retweets and spam filtered out.
- **`Option+P` Pre-Flight Draft Audit**: Instant offline check for X's 280 weighted character limit, "Show more" fold line, external links, and AI clichés.
- **Voice-Cloned Batch Writing & Native X Scheduling**: Clone creator writing voices, batch-draft posts using built-in X Grok (zero extra API fee) or BYOK (OpenAI / Claude / Gemini / DeepSeek), and schedule directly into X's native queue.
- **90-Day Follower Attribution & Creator Analytics**: Review impression trends and model earnings separately.

---

## Creator studio · 创作台

Open [Creator studio](https://xpilot.one/en/studio/) or [创作台](https://xpilot.one/studio/). Discover, Write and the public analytics sample work without an account or extension. Connected analytics requires a signed-in X tab and an active XPilot trial or Pro membership.

- **Discover** combines six post and article boards by X status ID. Filter by keywords, exclusions, exact author, format, age, views, likes, saves, followers and views per follower. Age is relative to the board update. Save a search to see newly matching IDs on a later visit. Compare two or three posts, export all matches to CSV or choose **Analyze** to review that group.
- **Write** starts a new draft with a separate source card when opened from a ranking, saved post or report. Add tags or notes to saved items. Paste an article, choose a weighted post limit or place `---` on its own line. The preview estimates lengths, including thread numbers. Download a calendar reminder for manual posting. The calendar title includes a short excerpt.
- **Analytics** connects to the XPilot extension (1.3.28 or later) in Chrome. Sign in to X and approve the Studio origin in the extension once per browser session. Analytics automatically checks the current account. Search by @handle, profile or X/Twitter post link. The account view uses up to 100 recently synced posts or one recent page of up to 30 original posts. Refresh asks X for a fresh page. A heatmap cell filters the underlying posts. The trending sample is a separate, optional analysis.
- For local testing, load the unpacked sibling directory `../xpilot` in Chrome, then run `npm run build` and `npm run preview`. Open http://127.0.0.1:8141/studio/#insights. The preview server generates a git-ignored extension ID file. Production only addresses the Chrome Web Store ID. Each origin needs separate approval. Run `npm run check:studio:extension` with Playwright Chromium to test the actual worker and confirmation tab against a simulated X timeline.

Searches, saved items and drafts use local browser storage. Connected reports stay in the tab and can be disconnected at any time. Selecting a row as writing material saves the chosen reference with the draft. Studio pages omit third-party analytics.

在「选题库」保存搜索，下次回来查看新增匹配。可以勾选两到三条帖子做对比，或点击「复盘这组」分析全部筛选结果。点「写草稿」会把原帖作为参考资料单独展示。长帖分段和编号可实时预览，日历文件只用于提醒，发布仍需手动完成。在 Chrome 中连接 XPilot 插件后，复盘页会自动读取当前账号的近期帖子。输入 @用户名或粘贴推文链接即可查询。草稿与搜索只保存在当前浏览器。

## Explore and save ideas

[Trending in 24 hours](https://xpilot.one/en/boards/speed/) · [Most viewed](https://xpilot.one/en/boards/views/) · [Breakouts](https://xpilot.one/en/boards/small/) · [Rising posts](https://xpilot.one/en/boards/rising/) · [Global trends](https://xpilot.one/en/boards/overseas/) · [X Articles](https://xpilot.one/en/boards/articles/) · [Growing creators](https://xpilot.one/en/boards/creators/)

The individual board pages show the sample at the indicated time. Follow a related rank to compare the same post across boards or open the title for the original on X. These pages work with JavaScript off. The homepage can fetch a newer ranking.

Search a post or creator once to see match counts across all seven boards. Use the post mix chart to compare each format’s share of posts and views. Select a segment or legend entry to filter. On phones, open the chart next to the search box. Each percentage uses the entire matching board before pagination or media filtering.

Bookmarks on posts, articles, creators and tools share a single list across the two languages. Search or annotate items from **Saved** and export the collection as Markdown. The list lives in this browser’s local storage. It is independent of your XPilot account and extension. Export before clearing site data.

Rising posts favors the last six hours, then expands to ten hours. When fewer than 30 posts qualify, the newest remaining posts from the same 24-hour feed fill the open slots. The final order uses views per hour.

The timestamp on each board refers to data collection. If the public API is unavailable or older, the site keeps the newest available snapshot. The local preview uses this fallback when the API only permits production origins.

## X tools and account visibility

- [XPilot setup guide](https://xpilot.one/en/extension/) ([Chrome 插件安装指南](https://xpilot.one/extension/))
- [XPilot changelog & security architecture](https://xpilot.one/en/changelog/) ([更新日志与本地安全架构](https://xpilot.one/changelog/))
- [Find most popular tweets by user (7d & 30d)](https://xpilot.one/en/features/top-tweets-by-user/) ([查博主热门原创推文](https://xpilot.one/features/top-tweets-by-user/))
- [X viral hook templates & anti-AI persona lab](https://xpilot.one/en/tools/x-viral-hooks/) ([X 爆款开头钩子与写作分身库](https://xpilot.one/tools/x-viral-hooks/))
- [X advanced search builder](https://xpilot.one/en/tools/x-search-builder/) ([推特高级搜索](https://xpilot.one/tools/x-search-builder/))
- [Tweet character counter](https://xpilot.one/en/tools/x-post-checker/) ([推文字数检查](https://xpilot.one/tools/x-post-checker/))
- [X Original Content Rewards calculator](https://xpilot.one/en/tools/x-payout-calculator/) ([X 收益计算器](https://xpilot.one/tools/x-payout-calculator/))
- [Tools and extensions directory](https://xpilot.one/en/tools/) ([插件与工具目录](https://xpilot.one/tools/))
- [Account visibility check](https://xpilot.one/en/tools/#visibility) ([账号限流检测](https://xpilot.one/tools/#visibility)) helps investigate visibility issues. The results cannot confirm whether X has restricted an account.

### Checking account visibility

The tools page accepts a public X username or profile link. The browser sends only the normalized username to the [XPilot visibility service](services/visibility/README.md). No Chrome extension, X session or manual evidence is needed. The service looks for matching author, post and parent IDs in public data. A reply permalink alone cannot establish visibility under the parent. Search, autocomplete and X's default reply ranking are currently unavailable.

Run `npm run verify` and `npm run preview` to view [the local site](http://127.0.0.1:8141/tools/?lang=zh#visibility). Submitting the preview form queries the production service.

### Browser integration test

With Chrome installed, run `npm ci` once, then `npm run build` and `npm run check:site`. It exercises Chinese and English on desktop and mobile, including board refresh and fallback, filters, saved notes, Markdown downloads, tools, visibility checks and pricing. The test serves the built site from disk and mocks network responses. Run `npm run check:studio` for discovery, saved searches, tags, draft persistence, reminders and connected analytics. Run `npm run check:visibility` for the full visibility flow, including invalid input, retry, report rejection and public evidence links.

### Local design review

After a build, run `npm run preview:tour` and open [the tour](http://127.0.0.1:8142/tour/). This loopback-only preview supplies example account and admin data. Use the bottom bar to switch roles. Payment, email and extension requests are disabled. The demo server and guide are excluded from the public package.

In another terminal run `npm run check:pages` to check all active routes, account and dashboard states, and retired redirects in Chrome. To regenerate the optional self-contained gallery in `../reports/XPilot-Flight/`, run the following while the demo server is running.

```sh
export XPILOT_SCREENSHOTS="$(mktemp -d)"
npm run check:pages && node scripts/render-guide.js
```

## Guides & Comparisons

- [X Viral Trend Finder & Creator Top Posts](https://xpilot.one/en/features/x-trend-finder/) ([中文专题](https://xpilot.one/features/x-trend-finder/))
- [XPilot vs. Twemex (Tweet Hunter X) for X.com](https://xpilot.one/en/vs/twemex/) ([Twemex 侧栏替代对比](https://xpilot.one/vs/twemex/))
- [Tweet Hunter Shutdown Migration Guide & XPilot vs. Typefully](https://xpilot.one/en/vs/typefully-tweethunter/) ([Tweet Hunter 关停迁移指南与 Typefully 对比](https://xpilot.one/vs/typefully-tweethunter/))

---

## XPilot · X (推特) 热点挖掘雷达、爆款透视与 AI 自动运营 Chrome 插件

无论你是**没开蓝 V 的普通 X 用户**（刷 24h 热榜、看信息流实时流速、查看博主 7 天榜和分身写稿页的 30 天曝光前 10、监控 20 个赛道关键词），还是**持续输出的创作者**（一键克隆爆款写作分身、跨榜批量写稿写入 X 原生排期、`Option+P` 草稿与链接检查、追踪曝光与创作者收益），安装扩展即可免注册免绑卡享受 **7 天全功能免费试用**。

[24 小时飙升榜](https://xpilot.one/boards/speed/) · [曝光榜](https://xpilot.one/boards/views/) · [低粉爆款](https://xpilot.one/boards/small/) · [短时上升](https://xpilot.one/boards/rising/) · [海外热榜](https://xpilot.one/boards/overseas/) · [热门长文](https://xpilot.one/boards/articles/) · [涨粉博主](https://xpilot.one/boards/creators/)

在官网搜索一次，就能看到七个榜单各自的匹配数。点「内容分布」中的扇区或图例筛选推文。点击书签收藏推文、长文、博主和工具，可在「我的收藏」里写笔记、搜索和导出 Markdown。收藏只保存在当前浏览器，清除网站数据前请先导出。

- 官网首页：<https://xpilot.one/>
- Chrome 应用商店：<https://chromewebstore.google.com/detail/dejfhjbmonpjnpiifeepkhhbjjaklmgn?utm_source=github&utm_medium=readme&utm_campaign=xpilot_site_zh>
- 价格与买断说明：<https://xpilot.one/pricing/>（按需单次买断，绝不自动续费，7 天无理由全额退款）
- 隐私政策：<https://xpilot.one/privacy.html>

## Local Static SEO Build & Verification

```bash
npm run verify
npm run check:seo
```

Run `npm run pack:site` to rebuild, test and create `dist/xpilot-site.zip` with the site at the archive root. Use the current Node.js 22 LTS patch or a newer LTS with built-in SQLite, plus zip and unzip. It includes the public snapshot and excludes the local extension IDs, development tools, tests and Cloudflare services. It does not deploy anything. The ZIP is for a static host or a Pages artifact. Keep the source repository intact when deploying from a Git branch.

The build reads `data/boards.json` offline and generates both languages, structured data and `sitemap.xml`. The Chrome check exercises rankings with JavaScript on and off, plus the install guide and local tools.

To update the local snapshot from XPilot’s public feed, run `npm run refresh:boards`. It checks the timestamp, list sizes, permalinks and duplicate IDs, then rebuilds and runs the tests. The command never publishes. Before a release, review the new headlines and add any English summaries to `data/board-topics-en.json` using the exact `post-<status ID>` key. Re-run verification after editing. The two languages have separate URLs and an explicit switch.
