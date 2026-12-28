'use strict';

/*
 * X Viral Hook Workbench & 3-Line Anti-AI Persona Builder (/viral-hooks.js)
 * 100% local in-browser processing using safe DOM APIs only.
 */
(function () {
  const CATEGORIES = [
    ['all', '全部场景', 'All'],
    ['indie', '独立开发与发布', 'Build in public'],
    ['ai', 'AI 与工程实测', 'AI & engineering'],
    ['contrarian', '反常识与避坑', 'Contrarian & pitfalls'],
    ['data', '数据复盘与增长', 'Metrics & teardowns'],
    ['story', '真实经历与现场', 'First-hand stories'],
    ['playbook', '清单干货与步骤', 'Playbooks & steps'],
  ];

  const HOOK_TEMPLATES = [
    {
      id: 'indie-first-user',
      cat: 'indie',
      nameZh: '第一位付费用户的真实提问',
      nameEn: 'The first paying customer question',
      hookZh: '[产品名] 上线第 [3] 天，第一位付费用户付款前只问了我一句话：「[能导出成 CSV 吗]？」\n\n我原本花了两周做 [复杂看板]，结果真正促成成交的却是这个我差点砍掉的小按钮。复盘这 [3] 个反直觉细节：',
      hookEn: 'Day [3] after launching [Product]: my first paying customer asked just one question before checkout: "[Can I export this to CSV]?"\n\nI spent two weeks building [the dashboard], yet a button I almost cut closed the sale. Three takeaways from that conversation:',
      whyZh: '用真实对话开场，比喊「我的新产品上线了」点击率与完读率高得多。',
      whyEn: 'Opens with a verbatim customer quote instead of a generic launch announcement.',
    },
    {
      id: 'indie-cut-feature',
      cat: 'indie',
      nameZh: '砍掉冗余功能后的转化变化',
      nameEn: 'Cutting friction before the value moment',
      hookZh: '上周我把 [产品名] 首页的 [邮箱注册拦截] 删掉了，改成了打开就能直接试。\n\n7 天跑下来，试用完成率从 [14%] 涨到了 [41%]。如果你也在做工具类产品，检查这 [3] 个最容易劝退新访客的门槛：',
      hookEn: 'Last week I deleted the [email sign-up gate] on [Product] so visitors could test it immediately.\n\nSeven days later, trial completion rose from [14%] to [41%]. If you build utility software, audit these [3] friction points first:',
      whyZh: '「删掉某步 → 指标前后对比」天然具备极高收藏价值。',
      whyEn: 'Pairs one concrete product change with a clear before-and-after metric.',
    },
    {
      id: 'indie-pricing-mistake',
      cat: 'indie',
      nameZh: '定价页踩坑与单次买断实测',
      nameEn: 'Pricing experiment and buyer feedback',
      hookZh: '收到第 [5] 封问「能不能只买一个月、不绑自动续费」的邮件后，我改了定价表。\n\n很多用户不是嫌 [¥29.9] 贵，而是讨厌忘记取消订阅。改成按需单次买断后，发生了这 [3] 个变化：',
      hookEn: 'After getting a [5th] email asking "Can I pay for one month without auto-renewal?", I rewrote our pricing page.\n\nBuyers were not resisting [$4.49] - they hated surprise renewals. What changed after switching to one-time passes:',
      whyZh: '直击订阅疲劳痛点，引发独立开发者与买家的双向讨论。',
      whyEn: 'Taps directly into subscription fatigue and sparks buyer replies.',
    },
    {
      id: 'indie-weekend-tool',
      cat: 'indie',
      nameZh: '周末手搓小工具解决自有痛点',
      nameEn: 'Weekend scratch-your-own-itch script',
      hookZh: '受够了每次手动 [核对 280 字数和站外链接]，周六下午花 [4] 小时写了个离线小工具。\n\n没接外部数据库，全部在浏览器本地跑，延迟 [0ms]。分享下实现思路和直接可用的入口：',
      hookEn: 'Tired of manually [checking 280 weighted chars and t.co links], I spent [4] hours on Saturday building a local tool.\n\nZero external database, runs inside the browser in [0ms]. Here is how it works and where to try it:',
      whyZh: '「具体烦心事 + 极短耗时 + 零门槛可用」是技术圈最稳的传播结构。',
      whyEn: 'Combines a relatable annoyance, tight build time, and instant utility.',
    },
    {
      id: 'ai-benchmark-trap',
      cat: 'ai',
      nameZh: '模型跑分之外的真实业务盲区',
      nameEn: 'Real-world task test vs. leaderboard hype',
      hookZh: '拿同一个真实任务测了 [3] 个最新模型：不是写诗也不是做奥数，而是处理 [200 行脏 JSON 并零报错重构]。\n\n跑分第一的模型在第 [2] 步就翻车了，反而是 [模型 B] 一次跑通。附完整测试输入与踩坑记录：',
      hookEn: 'Tested [3] frontier models on the same messy job: not riddles, just [refactoring 200 lines of broken JSON with zero regressions].\n\nThe leaderboard winner failed on step [2], while [Model B] passed first try. Exact prompt and failure log below:',
      whyZh: '避开空洞吹捧，用具体脏活实测展现一手工程经验。',
      whyEn: 'Replaces generic AI hype with a reproducible, messy engineering benchmark.',
    },
    {
      id: 'ai-prompt-diff',
      cat: 'ai',
      nameZh: '改动两行提示词前后的出稿差异',
      nameEn: 'Two-line prompt constraint that fixes output',
      hookZh: '为什么让 AI 写推文总有一股浓浓的塑料味？问题不在模型，在于你没给它「禁用词清单」。\n\n把这 [3] 条负向约束加进 System Prompt 后，初稿可用率直接翻倍（附可直接复制的规则）：',
      hookEn: 'Why do AI drafts sound robotic on X? Usually the model lacks negative constraints.\n\nAdding these [3] banned-phrase rules to my system prompt cut editing time in half. Copy the exact block I use:',
      whyZh: '痛点明确且承诺给现成可复制的规则，极易拉高收藏率（Save rate）。',
      whyEn: 'High save-rate structure: clear diagnosis plus a copy-ready constraint block.',
    },
    {
      id: 'ai-workflow-cost',
      cat: 'ai',
      nameZh: '把月均 API 账单砍下来的架构调整',
      nameEn: 'Slashing monthly AI API spend with local pre-filtering',
      hookZh: '上个月 AI 接口账单烧了 [$180]，拆完日志发现 [65%] 的 Token 都浪费在原本可以用本地正则拦住的废数据上。\n\n加了一层前置过滤后，本月成本降到 [$28]，响应还快了 [3] 倍。具体分层做法：',
      hookEn: 'Our AI API bill hit [$180] last month. Auditing the logs showed [65%] of tokens went to noisy inputs a local filter could reject.\n\nOne pre-filter later, spend dropped to [$28] and latency fell [3x]. How we split the pipeline:',
      whyZh: '省钱 + 提速 + 具体架构细节，开发者群体最爱转发。',
      whyEn: 'Concrete cost reduction paired with latency gains attracts technical shares.',
    },
    {
      id: 'ai-agent-guardrail',
      cat: 'ai',
      nameZh: '给自动化加「人工确认闸门」的教训',
      nameEn: 'Why human-in-the-loop beats blind automation',
      hookZh: '千万别在社交账号上跑全自动无人值守发帖。一旦遇到语境反讽或突发新闻，一条错帖就会毁掉半年攒下的信任。\n\n我现在只让 AI 做「巡检 + 拟初稿」，最后一步必须人工勾选确认。分享这套半自动工作流：',
      hookEn: 'Never let an unattended bot auto-publish to your X account. One tone-deaf reply during breaking news erases months of trust.\n\nLet AI handle scanning and first drafts, keep final confirmation human. Here is my 15-minute daily setup:',
      whyZh: '观点鲜明且负责任，能建立极强的专业信任感。',
      whyEn: 'Builds immediate credibility with experienced creators who value account safety.',
    },
    {
      id: 'con-likes-vs-views',
      cat: 'contrarian',
      nameZh: '高赞不等于高转化（收藏率反常识）',
      nameEn: 'Why high-like posts rarely drive the most followers',
      hookZh: '复盘了过去 30 天发的 [42] 条推文，发现一个反直觉结论：点赞最高的那条（[1,800] 赞）只带来 [9] 个关注，而一条只有 [160] 赞的实操帖却涨了 [110] 粉。\n\n决定转粉效率的往往不是点赞，而是「收藏率」：',
      hookEn: 'Reviewed my last [42] posts on X: the tweet with [1,800] likes brought [9] followers, while a tactical post with [160] likes brought [110].\n\nLikes measure entertainment; bookmark rate measures utility. What separated the two posts:',
      whyZh: '打破「唯点赞论」，用两组真实数字制造强烈认知反差。',
      whyEn: 'Challenges vanity metrics with a sharp numerical contrast.',
    },
    {
      id: 'con-velocity-reversal',
      cat: 'contrarian',
      nameZh: '总浏览量低但每小时流速快 5 倍',
      nameEn: 'Total views vs. hourly velocity rank reversal',
      hookZh: '看选题只盯「累计几万浏览」很容易追在热点尾巴上。\n\n帖子 A 发了 10 小时有 2 万浏览（2,000/h），帖子 B 刚发半小时有 5,000 浏览（10,000/h）。B 的真实起势速度是 A 的 5 倍。教你如何在前 60 分钟识别早期黑马：',
      hookEn: 'Chasing total view counts usually puts you at the tail end of a trend.\n\nPost A has 20K views after 10 hours (2K/h). Post B hit 5K views in 30 minutes (10K/h) - moving 5x faster. How to spot breakout topics in the first hour:',
      whyZh: '用清晰算例讲透一个高阶运营概念，读完立刻想试。',
      whyEn: 'Explains a high-leverage growth metric in two crisp sentences.',
    },
    {
      id: 'con-small-account',
      cat: 'contrarian',
      nameZh: '别照抄十万粉大号的写帖方式',
      nameEn: 'Stop copying how 100K-follower accounts write',
      hookZh: '粉丝不到 [1,000] 时，最忌讳模仿十万粉大 V 发「一句话感想」。大号靠身份背书就有曝光，小号只能靠信息密度破圈。\n\n去拆那些「粉丝只有几百、单帖却跑出 20 倍以上曝光」的低粉爆款，它们都有这 [3] 个共性：',
      hookEn: 'Under [1,000] followers, copying one-liner tweets from 100K accounts is a trap. Big accounts ride authority; small accounts break out on density.\n\nStudy posts reaching [20x] more views than the author’s follower count. They share three traits:',
      whyZh: '精准切中小号创作者痛点，给出可执行的替代动作。',
      whyEn: 'Directly addresses small creators and redirects them to breakout ratios.',
    },
    {
      id: 'con-link-placement',
      cat: 'contrarian',
      nameZh: '发产品外链时的正文结构避坑',
      nameEn: 'How to share external links without killing readership',
      hookZh: '很多人发帖没人看就怪「带了外链」，其实看一眼正文：只有一句口号加一条孤零零的网址，换你也不会点。\n\n先把核心结论、一张实测截图或一个可复现算例直接摊在主帖里，链接只作补充。对比两种写法：',
      hookEn: 'Creators blame external links whenever a launch post flops, yet the post itself is just a slogan plus a bare URL.\n\nGive the full takeaway or worked example inside the post first so it stands on its own. Compare these two drafts:',
      whyZh: '纠正常见归因误区，既有干货又不制造焦虑。',
      whyEn: 'Replaces algorithm superstition with actionable editorial craft.',
    },
    {
      id: 'data-90d-rolling',
      cat: 'data',
      nameZh: '为什么 90 天曝光进度每天在掉？',
      nameEn: 'Why your 90-day verified impressions drop overnight',
      hookZh: '昨天有朋友问：「我每天都在发帖，为什么后台的 90 天认证曝光总量反而比昨天少了 [8,000]？」\n\n因为 90 天是滚动窗口：今天加进新曝光的同时，第 91 天前的那波爆帖刚好移出统计。算清这两个数才不会白忙：',
      hookEn: 'A creator asked yesterday: "I posted all week - why did my 90-day verified impressions drop by [8,000] overnight?"\n\nBecause day 91 just rolled off the window. Unless today beats the day expiring 90 days ago, your total falls. How to model your pace:',
      whyZh: '精准解答创作者冲 50 万门槛时的真实困惑。',
      whyEn: 'Answers an exact point of confusion for creators chasing the 500K threshold.',
    },
    {
      id: 'data-teardown-30',
      cat: 'data',
      nameZh: '拆解同赛道 30 篇高收藏长文后的发现',
      nameEn: 'Patterns from 30 most-bookmarked X Articles',
      hookZh: '把本周收藏数最高的 [30] 篇 X 长文拉进表格逐篇看了一遍，发现排名前 [5] 的文章标题全部在 [14–22] 个字之间，而且第一段没有一句寒暄铺垫。\n\n整理了这批高收藏长文的 4 个结构规律：',
      hookEn: 'I pulled the [30] most-bookmarked X Articles this week into a sheet. Every top-[5] piece opened with a concrete claim in line one - zero throat-clearing introductions.\n\nFour structural patterns across the highest-save articles:',
      whyZh: '「替读者花时间做样本统计」永远是高转评的黄金题型。',
      whyEn: 'Synthesizing a concrete sample of 30 winners saves readers hours of research.',
    },
    {
      id: 'data-posting-window',
      cat: 'data',
      nameZh: '按受众时区调整排期后的曝光差异',
      nameEn: 'Matching native X schedule slots to reader active hours',
      hookZh: '同样质量的稿子，周二晚上 [23:30] 随手发和设到次日 [09:15] 定时发，首小时浏览量差了将近 [3.4] 倍。\n\n复盘我自己近 [60] 条帖子的发帖热力图，分享 3 个挑排期时段的实用原则：',
      hookEn: 'Publishing a thread at [11:30 PM] impulsively vs. scheduling it for [9:15 AM] changed first-hour velocity by [3.4x] on my account.\n\nAfter reviewing a [60]-post timing heatmap, here are three rules I use when queuing drafts:',
      whyZh: '时间 + 倍数对比直观，自然引出定时排期与热力图复盘习惯。',
      whyEn: 'Concrete timing multiplier makes scheduling discipline tangible.',
    },
    {
      id: 'data-reply-roi',
      cat: 'data',
      nameZh: '早期有效回复对新号冷启动的杠杆',
      nameEn: ' thoughtful replies on rising posts vs. shouting into the void',
      hookZh: '0 到 [500] 粉阶段，闷头日更 5 条独白，不如每天挑 [10] 条刚发出半小时、流速正在飙升的同赛道帖子写一条有增量信息的回复。\n\n注意：不是发「写得真好」，而是补一个算例或反例。实测两周的数据记录：',
      hookEn: 'From 0 to [500] followers, five solo posts a day lose to [10] substantive replies on rising niche posts under an hour old.\n\nSkip "Great post!" - add a missing edge case, number, or screenshot. My two-week log:',
      whyZh: '给冷启动用户提供今天就能照着做的具体动作与防废话标准。',
      whyEn: 'Gives early accounts a repeatable daily action with clear quality bars.',
    },
    {
      id: 'story-wrong-email',
      cat: 'story',
      nameZh: '一次搞砸又救回来的真实事故复盘',
      nameEn: 'Owning a production mistake and the recovery steps',
      hookZh: '周四下午我犯了个低级错误：把 [未加防抖的刷新脚本] 推上了线，10 分钟内收到了 [3] 条报错反馈。\n\n没有删帖装死，花了 [25] 分钟回滚、补了回归单测并逐一回复。记录下这次排查链路，给大家避坑：',
      hookEn: 'Thursday afternoon I shipped a dumb bug: [an unthrottled refresh handler] went live and triggered [3] user reports in ten minutes.\n\nRolled back in [25] minutes, wrote a regression test, and replied to every report. Full post-mortem so you skip this trap:',
      whyZh: '真实失误与坦诚修复比完美人设更能赢得同行尊重。',
      whyEn: 'Candid engineering post-mortems earn deep trust and bookmarks.',
    },
    {
      id: 'story-print-edit',
      cat: 'story',
      nameZh: '把草稿打印出来删掉前三段的改稿法',
      nameEn: 'The two-pen editing test for cutting fluff',
      hookZh: '周末把一周写的草稿打印出来，拿两支笔标：蓝笔划「只有我亲身经历过的细节」，红笔划「读者看完马上能试的步骤」。\n\n第一遍看下来，前三段居然全是没颜色的铺垫废话。全删掉把第 4 段挪到第一句后，整篇瞬间立住了：',
      hookEn: 'I printed a week of drafts with two pens: blue for details only I lived through, red for steps a reader could try today.\n\nMy opening three paragraphs had zero ink on them. Deleting them and starting at line four changed everything:',
      whyZh: '画面感极强，读者一眼就能学会并记住的改稿技巧。',
      whyEn: 'Memorable visual editing technique anyone can apply immediately.',
    },
    {
      id: 'story-font-1li',
      cat: 'story',
      nameZh: '死磕一个微小产品体验细节的故事',
      nameEn: 'Obsessing over one tiny craft detail users feel',
      hookZh: '昨晚调表格数字样式调到一点，最后是拿「1、l、I」和「0、O」在 [320px] 小屏上的对齐效果拍板的。\n\n加一行 `tabular-nums` 用户未必说得出名字，但上下扫一眼榜单时视线不会抖。分享 [4] 个零成本提升网页精致度的 CSS 细节：',
      hookEn: 'Spent last evening testing typefaces on a [320px] screen until `1`, `l`, `I` and tabular columns aligned cleanly without jitter.\n\nMost visitors never name `tabular-nums`, yet they feel it scanning a ranking table. Four tiny CSS details worth sweating:',
      whyZh: '展现工匠审美与具体代码细节，设计师与前端极易共鸣。',
      whyEn: 'Craft-focused storytelling resonates strongly with builders and designers.',
    },
    {
      id: 'story-migration',
      cat: 'story',
      nameZh: '主力工具停服前的数据迁移实录',
      nameEn: 'Moving workflows before a tool shuts down',
      hookZh: '看到常用工具宣布 [1 月底停服] 的公告后，今晚花 [40] 分钟把历史草稿、收藏夹和未来两周排期全部备份迁移完了。\n\n提醒还没导出的朋友：CSV 只能导历史记录，定时队列得单独核对时区。附我的 5 步防漏清单：',
      hookEn: 'After seeing the [January 31 shutdown] notice on our old tool, I spent [40] minutes tonight backing up drafts, saved lists and queued posts.\n\nHeads-up: CSV exports miss scheduled time zones unless checked separately. My 5-step backup checklist:',
      whyZh: '强时效互助帖，实用度拉满，容易在社群内被互相艾特提醒。',
      whyEn: 'Timely, helpful migration checklist readers share with teammates.',
    },
    {
      id: 'play-search-ops',
      cat: 'playbook',
      nameZh: '90% 的人没用过的 X 搜索语法组合',
      nameEn: 'Five X search operator combos worth bookmarking',
      hookZh: 'X 自带搜索框其实是个免费情报库，只是大多数人只会直接输关键词。\n\n加上这 [4] 组过滤指令，10 秒就能挖出某位博主近 30 天的纯干货无外链代表作（建议先收藏备查）：\n\n1. `from:用户名 -filter:replies -filter:retweets`',
      hookEn: 'The native X search bar is a goldmine once you stop typing bare keywords.\n\nCombine these [4] operators to surface any creator’s highest-signal original posts in ten seconds:\n\n1. `from:handle -filter:replies -filter:retweets`',
      whyZh: '直接给出第一条可用代码/语法，建立「立刻有用」的确信感。',
      whyEn: 'Delivers value inside the hook itself by revealing the first operator immediately.',
    },
    {
      id: 'play-preflight-5',
      cat: 'playbook',
      nameZh: '按下发送键前的 15 秒自检清单',
      nameEn: 'The 15-second pre-flight check before hitting Post',
      hookZh: '在 X 点发送前，我现在固定花 15 秒过一遍这 4 件事：\n\n- 前两行有没有一句话讲清「这篇跟读者有什么关系」\n- 加权字数有没有卡在 280 以内（汉字算 2，网址固定算 23）\n- 标签有没有超过 2 个\n- 有没有顺手删掉过渡套话',
      hookEn: 'Before clicking Post on X, I run a 15-second pre-flight check:\n\n- Do lines 1-2 state a concrete outcome or observation?\n- Is weighted length within 280 (CJK/emoji = 2, any URL = 23)?\n- At most 1-2 hashtags?\n- Zero filler transitions?',
      whyZh: '排版清爽、条目清晰，极适合做成日常置顶或收藏对照卡。',
      whyEn: 'Crisp bullet checklist readers save and revisit.',
    },
    {
      id: 'play-thread-structure',
      cat: 'playbook',
      nameZh: '高完读率串推（Thread）的黄金分段法',
      nameEn: 'How to pace a 5-post X thread without losing readers',
      hookZh: '写超过 [5] 条的串推（Thread），最怕第 2 条还在讲背景，读者早就划走了。\n\n分享一套稳住完读率的分帖结构：\n- 第 1 条：直接亮最终结果或反差数据\n- 第 2 条：上最核心的一张图或第一步操作\n- 第 3–4 条：拆关键坑点\n- 结尾条：给可验证入口',
      hookEn: 'Most [5]-post threads lose readers on post #2 because it backtracks into background exposition.\n\nUse this pacing instead:\n- Post 1: Final result or sharpest contrast\n- Post 2: Strongest proof or step one\n- Posts 3-4: Edge cases & fixes\n- Last post: Verifiable link or summary',
      whyZh: '结构一目了然，本身就是优秀排版的示范。',
      whyEn: 'Demonstrates clean formatting while teaching thread pacing.',
    },
    {
      id: 'play-weekly-review',
      cat: 'playbook',
      nameZh: '每周日 20 分钟的创作者复盘模板',
      nameEn: 'A 20-minute Sunday X review routine',
      hookZh: '每周日晚上我只看 3 个数来做下周选题，全程不超过 20 分钟：\n\n1. 本周哪条帖子的「每千次曝光转粉数」最高 → 下周顺着深挖一个子问题\n2. 收藏率超过 [0.5%] 的帖子讲对了什么具体场景\n3. 同赛道近 7 天低粉爆款榜里冒出了什么新痛点',
      hookEn: 'Every Sunday I spend 20 minutes checking just three signals for next week’s X queue:\n\n1. Which post converted the most followers per 1,000 views?\n2. Which post cleared a [0.5%] save rate, and why?\n3. What new pain point broke out on small accounts this week?',
      whyZh: '轻量可执行、不贩卖焦虑，非常适合长期创作者互勉。',
      whyEn: 'Calm, sustainable system that serious creators adopt and share.',
    },
  ];

  // Exact X 280 weighted character measurement (aligned with post-checker.js)
  const URL_SIMPLE_RE = /https?:\/\/[^\s<>()]+/gi;
  const GRAPH_SEG = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

  function isSingleWeight(cp) {
    return (cp >= 0x0000 && cp <= 0x10ff) ||
           (cp >= 0x2000 && cp <= 0x200d) ||
           (cp >= 0x2010 && cp <= 0x201f) ||
           (cp >= 0x2032 && cp <= 0x2037);
  }

  function graphemeWeight(g) {
    if (/\uFE0F|\u20E3|\p{Extended_Pictographic}|\p{RI}/u.test(g)) {
      for (const ch of g) {
        if (ch.codePointAt(0) >= 0x203c || /\uFE0F|\u20E3/.test(g)) return 2;
      }
    }
    let w = 0;
    for (const ch of g) w += isSingleWeight(ch.codePointAt(0)) ? 1 : 2;
    return w;
  }

  function measureWeightedPreview(rawText) {
    const text = String(rawText || '').normalize('NFC');
    let weighted = 0;
    let last = 0;
    const addChunk = (chunk) => {
      if (!chunk) return;
      const units = GRAPH_SEG
        ? Array.from(GRAPH_SEG.segment(chunk), (s) => s.segment)
        : Array.from(chunk);
      for (const u of units) weighted += graphemeWeight(u);
    };
    let m;
    const re = new RegExp(URL_SIMPLE_RE);
    while ((m = re.exec(text)) !== null) {
      addChunk(text.slice(last, m.index));
      weighted += 23;
      last = m.index + m[0].length;
    }
    addChunk(text.slice(last));
    const firstLine = text.split(/\r?\n/)[0] || '';
    let firstLineWeight = 0;
    const firstUnits = GRAPH_SEG
      ? Array.from(GRAPH_SEG.segment(firstLine), (s) => s.segment)
      : Array.from(firstLine);
    for (const u of firstUnits) firstLineWeight += graphemeWeight(u);
    const placeholders = (text.match(/\[[^\[\]\n]{1,40}\]/g) || []);
    return {
      weighted,
      remaining: 280 - weighted,
      overLimit: weighted > 280,
      firstLineWeight,
      placeholders,
    };
  }

  function filterHooks({ category = 'all', query = '', isZh = true } = {}) {
    const q = String(query || '').normalize('NFKC').trim().toLowerCase();
    return HOOK_TEMPLATES.filter((item) => {
      if (category !== 'all' && item.cat !== category) return false;
      if (!q) return true;
      const hay = (isZh
        ? `${item.nameZh} ${item.hookZh} ${item.whyZh}`
        : `${item.nameEn} ${item.hookEn} ${item.whyEn}`
      ).normalize('NFKC').toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });
  }

  const PERSONA_OPTIONS = {
    opening: {
      scene: [
        '第一句直接给具体现场、真实对话或一组实测数字，禁止任何寒暄与背景铺垫。',
        'Open sentence one with a concrete scene, verbatim user quote, or tested metric - zero warm-up fluff.',
      ],
      contrarian: [
        '第一句先亮反直觉结论或前后反差，第二句立刻给出可核对的证据或算例。',
        'Lead with a counter-intuitive finding or sharp before/after contrast, followed immediately by verifiable proof.',
      ],
      mistake: [
        '从亲自踩过的一个具体坑或失败实验切入，坦诚交代排查过程与修复结果。',
        'Start from a real mistake or failed experiment you ran yourself, then walk through the exact fix.',
      ],
    },
    rhythm: {
      crisp: [
        '短句快节奏，每段只讲一件事（不超过 3 行），段间留空行方便手机扫读。',
        'Keep paragraphs to 1-3 short sentences with clean line breaks for effortless mobile scanning.',
      ],
      engineer: [
        '克制冷静的工程笔记质感，多用准确动词、耗时与具体参数，少用形容词堆砌。',
        'Write like calm engineering field notes: precise verbs, timings and parameters over stacked adjectives.',
      ],
      friend: [
        '像下班后跟同行朋友当面复盘，自然平实，用主动语态和第一人称「我」。',
        'Sound like a candid debrief with a peer over coffee - active voice, first-person proof, plain words.',
      ],
    },
    guardrail: {
      strict: [
        '严禁段末拔高升华；禁用「赋能、闭环、底层逻辑、颠覆认知、在这个时代、总而言之」等 AI 套话；全文不超过 1 个表情。',
        'Never end with grand philosophical wrap-ups; ban "game-changer, delve into, unleash, in today\'s fast-paced world, in conclusion"; max 1 emoji.',
      ],
      clean: [
        '不喊口号、不制造焦虑、不堆砌感叹号；所有建议必须附带读者今天就能照做的具体动作。',
        'Zero hype, fear-mongering, or exclamation walls; pair every claim with a step the reader can test today.',
      ],
    },
  };

  function buildPersonaPrompt({ opening = 'scene', rhythm = 'crisp', guardrail = 'strict', domain = '', isZh = true } = {}) {
    const idx = isZh ? 0 : 1;
    const openLine = (PERSONA_OPTIONS.opening[opening] || PERSONA_OPTIONS.opening.scene)[idx];
    const rhythmLine = (PERSONA_OPTIONS.rhythm[rhythm] || PERSONA_OPTIONS.rhythm.crisp)[idx];
    const guardLine = (PERSONA_OPTIONS.guardrail[guardrail] || PERSONA_OPTIONS.guardrail.strict)[idx];
    const cleanDomain = String(domain || '').trim().slice(0, 60);

    if (isZh) {
      const topicLine = cleanDomain ? `专注领域：${cleanDomain}\n` : '';
      return `【XPilot 3 行写作分身卡】\n${topicLine}1. 开场：${openLine}\n2. 节奏：${rhythmLine}\n3. 红线：${guardLine}\n\n（可直接粘贴至 XPilot 侧栏「写作分身」或 Grok / Claude / ChatGPT 系统提示词）`;
    }
    const topicLine = cleanDomain ? `Niche focus: ${cleanDomain}\n` : '';
    return `[XPilot 3-Line Writing Persona Card]\n${topicLine}1. Opening: ${openLine}\n2. Pacing: ${rhythmLine}\n3. Guardrails: ${guardLine}\n\n(Paste directly into XPilot's Writing Persona card or your Grok / Claude / ChatGPT system prompt.)`;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      CATEGORIES,
      HOOK_TEMPLATES,
      PERSONA_OPTIONS,
      measureWeightedPreview,
      filterHooks,
      buildPersonaPrompt,
    };
  }

  if (typeof document === 'undefined') return;

  const root = document.getElementById('xp-viral-hooks');
  if (!root) return;

  const isZh = document.documentElement.lang.toLowerCase().startsWith('zh');
  const t = (zh, en) => (isZh ? zh : en);

  const editor = document.getElementById('vh-editor');
  const weightEl = document.getElementById('vh-weight');
  const firstLineEl = document.getElementById('vh-firstline');
  const slotsEl = document.getElementById('vh-slots');
  const copyBtn = document.getElementById('vh-copy');
  const resetBtn = document.getElementById('vh-reset');
  const studioLink = document.getElementById('vh-to-studio');
  const toastEl = document.getElementById('vh-toast');
  const searchInput = document.getElementById('vh-search');
  const countEl = document.getElementById('vh-count');
  const emptyEl = document.getElementById('vh-empty');
  const catBtns = Array.from(root.querySelectorAll('[data-vh-cat]'));
  const cards = Array.from(root.querySelectorAll('[data-vh-id]'));

  let activeTemplate = HOOK_TEMPLATES[0];
  let activeCat = 'all';

  function updateMeter(msg = '') {
    const stats = measureWeightedPreview(editor.value);
    weightEl.textContent = `${stats.weighted} / 280`;
    weightEl.classList.toggle('is-over', stats.overLimit);
    firstLineEl.textContent = t(
      `首行权重 ${stats.firstLineWeight}（短标题建议 ≤48，首屏钩子建议 ≤90）`,
      `Line 1 weight: ${stats.firstLineWeight} (aim <=48 for headlines, <=90 for hooks)`
    );

    slotsEl.replaceChildren();
    if (stats.placeholders.length) {
      const lbl = document.createElement('span');
      lbl.className = 'vh-slot-lbl';
      lbl.textContent = t('点击定位待替换项：', 'Click to select placeholder:');
      slotsEl.appendChild(lbl);
      const unique = [...new Set(stats.placeholders)];
      for (const ph of unique) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vh-slot-chip';
        btn.textContent = ph;
        btn.addEventListener('click', () => {
          const idx = editor.value.indexOf(ph);
          if (idx >= 0) {
            editor.focus();
            editor.setSelectionRange(idx, idx + ph.length);
          }
        });
        slotsEl.appendChild(btn);
      }
      slotsEl.hidden = false;
    } else {
      slotsEl.hidden = true;
    }

    copyBtn.disabled = !editor.value.trim();
    toastEl.textContent = msg;
  }

  function loadTemplate(tpl, focusEditor = false) {
    if (!tpl) return;
    activeTemplate = tpl;
    editor.value = isZh ? tpl.hookZh : tpl.hookEn;
    cards.forEach((c) => c.classList.toggle('is-selected', c.dataset.vhId === tpl.id));
    updateMeter(t(`已载入模板：${tpl.nameZh}`, `Loaded template: ${tpl.nameEn}`));
    if (focusEditor) editor.focus();
  }

  function applyCatalogFilter() {
    const matches = new Set(filterHooks({ category: activeCat, query: searchInput?.value || '', isZh }).map((i) => i.id));
    let shown = 0;
    for (const card of cards) {
      const ok = matches.has(card.dataset.vhId);
      card.hidden = !ok;
      if (ok) shown++;
    }
    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown > 0;
  }

  cards.forEach((card) => {
    const btn = card.querySelector('[data-vh-use]');
    const pick = () => {
      const found = HOOK_TEMPLATES.find((i) => i.id === card.dataset.vhId);
      if (found) loadTemplate(found, true);
    };
    btn?.addEventListener('click', pick);
  });

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.vhCat;
      catBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      applyCatalogFilter();
    });
  });

  searchInput?.addEventListener('input', applyCatalogFilter);
  editor.addEventListener('input', () => updateMeter());

  resetBtn?.addEventListener('click', () => loadTemplate(activeTemplate, true));

  copyBtn?.addEventListener('click', async () => {
    if (!editor.value.trim()) return;
    try {
      await navigator.clipboard.writeText(editor.value);
      toastEl.textContent = t('已复制草稿，可直接粘贴到 X 发帖框。', 'Draft copied to clipboard.');
    } catch {
      editor.select();
      toastEl.textContent = t('已全选草稿，请按 ⌘C / Ctrl+C 复制。', 'Selected draft - press Cmd+C / Ctrl+C to copy.');
    }
  });

  studioLink?.addEventListener('click', () => {
    // Do not write user draft text into URLs; user can copy or let Studio open clean.
  });

  // Persona Builder
  const pOpening = document.getElementById('vh-p-opening');
  const pRhythm = document.getElementById('vh-p-rhythm');
  const pGuard = document.getElementById('vh-p-guard');
  const pDomain = document.getElementById('vh-p-domain');
  const pOut = document.getElementById('vh-persona-out');
  const pCopy = document.getElementById('vh-persona-copy');
  const pToast = document.getElementById('vh-persona-toast');

  function updatePersona() {
    if (!pOut) return;
    pOut.value = buildPersonaPrompt({
      opening: pOpening?.value || 'scene',
      rhythm: pRhythm?.value || 'crisp',
      guardrail: pGuard?.value || 'strict',
      domain: pDomain?.value || '',
      isZh,
    });
    if (pToast) pToast.textContent = '';
  }

  [pOpening, pRhythm, pGuard].forEach((sel) => sel?.addEventListener('change', updatePersona));
  pDomain?.addEventListener('input', updatePersona);
  pCopy?.addEventListener('click', async () => {
    if (!pOut?.value) return;
    try {
      await navigator.clipboard.writeText(pOut.value);
      if (pToast) pToast.textContent = t('已复制 3 行写作分身卡。', 'Copied 3-line persona card.');
    } catch {
      pOut.select();
      if (pToast) pToast.textContent = t('已选中分身卡文本，请按 ⌘C / Ctrl+C 复制。', 'Selected text - press Cmd+C / Ctrl+C to copy.');
    }
  });

  loadTemplate(HOOK_TEMPLATES[0], false);
  toastEl.textContent = '';
  updatePersona();
})();
