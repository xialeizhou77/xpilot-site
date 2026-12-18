'use strict';

(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SUPPORTED_LANGS = ['en', 'zh', 'ja', 'ko'];
  const HTML_LANG = { en: 'en', zh: 'zh-CN', ja: 'ja', ko: 'ko' };

  const URL_RE = /https?:\/\/[^\s]+/gi;
  const HASHTAG_RE = /(?:^|\s)#[\p{L}\p{N}_]+/gu;

  const AI_PATTERNS = {
    en: [
      "in today's fast-paced", 'game changer', 'game-changer', 'delve into',
      'tapestry', 'unleash the power', 'revolutionize', 'buckle up',
      "here's why", 'let that sink in', 'it is worth noting', 'in conclusion',
    ],
    zh: [
      '在这个时代', '不得不说', '干货满满', '太炸裂了', '颠覆认知', '重磅来袭',
      '总而言之', '综上所述', '值得注意的是', '毫无疑问', '赋能', '抓手',
      '底层逻辑', '核心壁垒', '闭环', '降维打击', '弯道超车', '家人们',
    ],
    ja: [
      '急速に変化する現代', 'ゲームチェンジャー', '徹底解説', '革新的', '必見です',
      'いかがでしょうか', 'まとめると', '言うまでもなく', '注目すべき', '劇的に変える',
    ],
    ko: [
      '빠르게 변화하는 오늘날', '게임 체인저', '혁신적인', '혁신합니다', '결론적으로',
      '주목할 만한', '놓치지 마세요', '완벽 가이드', '폭발적인 성장', '핵심 비결',
    ],
  };

  const SCREEN_BASES = [
    'assets/card-analytics',
    'assets/card-telemetry-ai',
    'assets/card-studio',
    'assets/card-sync-share',
  ];

  function getScreenSrc(idx, lang) {
    const base = SCREEN_BASES[idx] || SCREEN_BASES[0];
    return lang === 'en' ? `${base}.png?v=10` : `${base}-${lang}.png?v=10`;
  }

  const SAMPLES = {
    en: {
      noisy: "In today's fast-paced world, this game-changer tool will revolutionize your X workflow! Check out https://example.com/tool #AI #Growth #Tools",
      clean: "Shipped our local Chrome extension audit tonight.\n\nIt flags external links, hashtag overload, and AI clichés in 0ms before you hit Post. Clean copy wins.",
      thread: "Most X creators lose 80% of their reach in three predictable ways: burying the hook in sentence three, pasting external links inside the main tweet instead of the first reply, and posting outside their audience peak window. Split long insights into a tight 4-tweet thread where every post earns one bookmark.",
    },
    zh: {
      noisy: "在这个时代，不得不说这是一个干货满满的工具，对创作者来说简直是降维打击 https://example.com/tool #AI #增长 #效率工具",
      clean: "今晚把本地 X 发帖前体检跑通了。\n\n纯本地 0ms 检测外链降权、280 折叠线和 AI 套话，发帖前扫一眼评分再点发布，省心很多。",
      thread: "很多 X 创作者发了三个月没涨粉，其实踩的是同样三个坑：把核心结论埋在第三句、正文直接贴外链被算法降权、以及在受众低谷时段硬发。把长复盘拆成 3 到 4 条短句串推，首句 35 字内直给结果，把外链放到评论区首楼，完读和收藏率会明显拉开差距。",
    },
    ja: {
      noisy: "この急速に変化する現代において、まさにゲームチェンジャーな革新的ツールです！ https://example.com/tool #AI #X運用 #グロース",
      clean: "ローカル完結のX投稿前チェックを実装しました。\n\n外部リンクやAI定型句、280字ラインを投稿前に0msで検知できます。余計な飾りを削るだけで伸び方が変わります。",
      thread: "X運用で伸び悩む投稿には共通する3つの原因があります。結論が3行目以降に埋もれていること、外部URLを本文に直接貼っていること、そして読者がいない時間帯に投稿していることです。長文の気づきは3〜4連のスレッドに分け、外部リンクは1件目のリプライへ移すだけで保存率が大きく改善します。",
    },
    ko: {
      noisy: "빠르게 변화하는 오늘날, 이 게임 체인저 도구는 X 크리에이터를 혁신합니다! https://example.com/tool #AI #X성장 #생산성",
      clean: "로컬 Chrome 확장용 게시 전 검수 엔진을 완성했습니다.\n\n외부 링크, 해시태그 과다, AI 상투어를 게시 직전 0ms 만에 바로 잡아줍니다. 담백한 문장이 결국 이깁니다.",
      thread: "X 계정이 몇 달째 제자리인 이유는 대개 똑같은 세 가지 실수 때문입니다. 핵심 결론을 셋째 문장에 숨기고, 외부 링크를 본문에 그대로 붙이며, 팔로워 활동이 없는 시간대에 글을 올립니다. 긴 인사이트는 3~4개 스레드로 나누고 링크는 첫 답글로 빼기만 해도 북마크와 도달률이 확 달라집니다.",
    },
  };

  const I18N = {
    en: {
      page_title: 'XPilot, local-first analytics and writing copilot for X',
      skip: 'Skip to the page',
      nav_product: 'Product',
      nav_workflow: 'Workflow',
      nav_preflight: 'Pre-flight',
      nav_pricing: 'Pricing',
      nav_faq: 'Questions',
      cta_get: 'Get XPilot',
      cta_try: 'Try pre-flight audit',
      hero_eyebrow: 'Local-first Chrome copilot for X creators',
      hero_title_1: 'Grow faster on X.',
      hero_title_2: 'Write posts that earn.',
      hero_title: 'Grow faster on X. Write posts that earn.',
      hero_sub: 'Calibrate personal payout RPM, audit drafts in 0ms, and write in your voice — all locally inside Chrome.',
      slot_0_short: 'Payout calibration',
      slot_1_short: 'Telemetry and radar',
      slot_2_short: 'Pre-flight studio',
      slot_3_short: 'Personas and CLI',
      tour_title: 'Inside the extension',
      tour_sub: 'Four calm workspaces built straight into X. Click any screen to inspect it at full size.',
      tab_0: 'Payouts and trends',
      tab_1: 'Telemetry and radar',
      tab_2: 'Pre-flight studio',
      tab_3: 'Personas and CLI',
      inspect_full: 'Inspect full size',
      how_title: 'Built to stay on your machine',
      how_sub: 'No login walls, no remote cookie scraping, and zero bloat injected into your timeline.',
      art_k1: 'Peak window',
      art_k2: 'Top converter',
      art_k3: 'Personal RPM',
      how_1_h: 'Reads telemetry locally',
      how_1_p: 'Surfaces your golden posting window and follow-per-1K winners before any AI call.',
      lint_1: 'AI clichés in opening line',
      lint_2: 'External URL inside main post',
      lint_3: 'Three hashtags at the tail',
      lint_4: 'Single dense block over 280',
      lint_ok: '100 / 100, 0 issues',
      how_2_h: 'Audits drafts in 0ms',
      how_2_p: 'Flags AI clichés, external link penalties, and the 280-char fold line as you type.',
      promo_t1: 'Reply, 12.6K views, $0',
      promo_b1: 'A six-word reply pulled more reach than our long essay.',
      promo_t2: 'Standalone original, 98 pts',
      promo_b2: 'Whenever a reply takes off, pull the core point into an original post.',
      how_3_h: 'Promotes winning replies',
      how_3_p: 'Finds high-view comments earning $0 and rewrites them into revenue-eligible original posts.',
      cli_art_1: '14,820 followers synced',
      cli_art_2: 'Queued to 127.0.0.1:18923',
      how_4_h: 'Syncs with your local CLI',
      how_4_p: 'Back up watchlists via Chrome Sync or queue drafts from desktop AI agents on localhost.',
      wb_title: 'Test a draft before you post',
      wb_sub: 'This is the exact local scoring engine inside XPilot. Pick a sample or edit the text directly.',
      wb_samples: 'Sample drafts',
      s_noisy: 'AI clichés and link',
      s_clean: 'Clean human post',
      s_thread: 'Over 280 fold',
      wb_draft_label: 'Draft text',
      wb_score_label: 'Pre-flight score',
      faq_title: 'Questions',
      q1: 'Does XPilot ever access my X password or upload my cookies?',
      a1: 'No. XPilot runs locally inside your Chrome browser. Your X credentials and session cookies never leave your machine and are never transmitted to any XPilot server.',
      q2: 'Which payment methods are supported?',
      a2: 'Checkout is hosted by Waffo Pancake and supports Alipay, WeChat Pay, Visa, Mastercard, Apple Pay, and local payment methods depending on your region.',
      q3: 'How do I receive my license key after checkout?',
      a3: 'Right after checkout completes, your order receipt and activation instructions are delivered to the email you entered at checkout. For help, email xiatiantian0809@gmail.com with your order ID.',
      q4: 'Can I request a refund if XPilot is not a fit?',
      a4: 'Yes. Every paid pass is backed by our 7-day no-questions-asked refund policy. Send your order ID to xiatiantian0809@gmail.com within 7 calendar days for a full refund through Waffo.',
      q5: 'Is XPilot affiliated with X Corp.?',
      a5: 'No. XPilot is an independent creator productivity extension and is not affiliated with, endorsed by, or sponsored by X Corp.',
      pricing_title: 'Simple one-time passes',
      pricing_sub: 'Core local features stay free forever. Upgrade once when you want cloud backup and managed AI.',
      p1_name: 'Free',
      p1_note: 'Local-first extension under AGPL-3.0',
      p1_unit: 'forever',
      p1_f1: 'Follower trends and 90-day verified progress',
      p1_f2: '0ms Pre-Flight Check and local 3-card telemetry',
      p1_f3: 'Bring your own OpenAI, DeepSeek, Gemini, or Ollama key',
      p1_f4: 'Localhost CLI report and draft audit',
      p1_cta: 'Request free build',
      p2_note: 'For active X creators publishing daily',
      p2_unit: 'CNY one-time',
      p2_f1: 'Everything in Free plus instant Pro license key by email',
      p2_f2: 'Full AI data analyst, voice polish, and thread splitting',
      p2_f3: 'Cross-device cloud sync for watchlists and style cards',
      p2_f4: 'Reply-to-Post promoter and comment workflow helpers',
      p2_cta: 'Buy XPilot Pro',
      p3_note: 'For power creators and managed AI quota',
      p3_unit: 'CNY one-time',
      p3_f1: 'Everything in XPilot Pro',
      p3_f2: 'Managed high-speed AI writing and analysis quota, no API key needed',
      p3_f3: 'Curated benchmark creator persona packs with ongoing updates',
      p3_f4: 'Priority email support and early access to new releases',
      p3_cta: 'Buy XPilot Ultra',
      mor_pre: 'Checkout, global tax calculation, and invoicing are handled by Waffo.com Limited as Merchant of Record. Every paid pass is covered by our ',
      mor_link: '7-day refund policy',
      mor_end: '.',
      foot_line: 'Local-first analytics, pre-flight draft checks, and AI writing inside Chrome.',
      cli_tab_1: 'Local CLI bridge',
      cli_tab_2: 'Inside Chrome',
      cli_k1: 'Start bridge',
      cli_k2: 'Audit draft',
      cli_k3: 'Queue to X',
      sc_k1: 'Polish studio',
      sc_k2: 'Local port',
      sc_k3: 'Data storage',
      foot_terms: 'Terms',
      foot_privacy: 'Privacy',
      foot_refund: 'Refunds',
      foot_support: 'Support',
    },
    zh: {
      page_title: 'XPilot，本地优先的 X 创作者数据与写作副驾',
      skip: '跳到正文',
      nav_product: '产品演示',
      nav_workflow: '工作流',
      nav_preflight: '发帖体检',
      nav_pricing: '方案定价',
      nav_faq: '常见问题',
      cta_get: '获取 XPilot',
      cta_try: '在线体验发帖体检',
      hero_eyebrow: 'Chrome 本地副驾 · 零外部服务器 · 专为 X 创作者',
      hero_title_1: '看透 X 收益与增长',
      hero_title_2: '写出更稳的爆款推文',
      hero_title: '看透 X 收益与增长，写出更稳的爆款推文',
      hero_sub: '纯本地 Chrome 扩展：历史实发收益校准、0ms 发帖前体检与分身写作，一站式嵌在 X 里。',
      slot_0_short: '收益单价校准',
      slot_1_short: '增长遥测与热点雷达',
      slot_2_short: '发帖体检工坊',
      slot_3_short: '对标风格卡与本地 CLI',
      tour_title: '插件界面一览',
      tour_sub: '四个安静高效的原生工作区，直接嵌在 X 页面里，不打断浏览与写作。点击图片可放大细看。',
      tab_0: '收益与涨粉',
      tab_1: '遥测与热点',
      tab_2: '体检与润色',
      tab_3: '分身与 CLI',
      inspect_full: '点击查看大图',
      how_title: '全程在你的本机运行',
      how_sub: '无需交出 X 密码，不托管你的 Cookie，只在你需要复盘或写稿时安静出现。',
      art_k1: '黄金时段',
      art_k2: '转粉效率王',
      art_k3: '个人单价',
      how_1_h: '纯本地计算增长规律',
      how_1_p: '打开侧边栏即可看到黄金时段、单帖转粉王和真实单价，零额外额度消耗。',
      lint_1: '首句命中高频 AI 套话',
      lint_2: '正文直接贴外链触发降权',
      lint_3: '文末堆叠过多标签',
      lint_4: '超过 280 折叠线且无空行',
      lint_ok: '100 / 100，零隐患',
      how_2_h: '发帖前 0ms 拦截雷区',
      how_2_p: '实时检查 X 加权折叠线、外链降权、标签过载和中英文高频 AI 套话。',
      promo_t1: '高赞回复，12.6K 曝光，$0 分成',
      promo_b1: '一句 6 个字的随手回复，曝光比长文还高。',
      promo_t2: '独立原创主帖，98 分',
      promo_b2: '哪条回复跑爆，立刻把核心观点抽出来发成独立原创主帖。',
      how_3_h: '高赞回复升级原创主帖',
      how_3_p: '自动抓出高曝光却零收益的评论回复，一键提纯为路人一眼看懂的独立主帖。',
      cli_art_1: '已同步 14,820 粉丝数据',
      cli_art_2: '已推入本机 127.0.0.1:18923',
      how_4_h: '直连本机终端与 AI 代理',
      how_4_p: '支持 Chrome 跨设备同步对标库，也支持通过本机 127.0.0.1 端口直推草稿。',
      wb_title: '在线体验 0ms 发帖前体检',
      wb_sub: '下面跑的就是 XPilot 扩展里同款的纯本地评分引擎，点选示例或直接改字即可实时看到反馈。',
      wb_samples: '切换示例草稿',
      s_noisy: '含 AI 套话与外链',
      s_clean: '清爽真人短帖',
      s_thread: '超 280 折叠线',
      wb_draft_label: '草稿正文',
      wb_score_label: '体检评分',
      faq_title: '常见问题',
      q1: 'XPilot 会获取我的 X 密码或上传 Cookie 吗？',
      a1: '绝不会。XPilot 完全运行在你的本地 Chrome 浏览器中，你的 X 登录凭证和 Cookie 永远不会离开本机，也不会发往任何第三方服务器。',
      q2: '支持哪些付款方式？',
      a2: '收银台由 Waffo Pancake 托管，支持支付宝、微信支付，以及 Visa、Mastercard、Apple Pay 等全球主流付款方式。',
      q3: '付款后如何收到激活码？',
      a3: '付款完成后，订单回执与激活说明会发送到你在收银台填写的邮箱。如需协助，请附订单号发邮件至 xiatiantian0809@gmail.com。',
      q4: '如果不合适可以申请退款吗？',
      a4: '可以。所有付费方案均享受 7 天无理由全额退款保障，购买后 7 个自然日内附订单号邮件联系 xiatiantian0809@gmail.com 即可原路全额退回。',
      q5: 'XPilot 是 X 官方插件吗？',
      a5: '不是。XPilot 是独立开发的创作者工具，与 X Corp. 没有任何官方隶属或赞助关系。',
      pricing_title: '透明一次性方案',
      pricing_sub: '本地核心能力永久免费开放；按需选购 Pro 或 Ultra 一次性权益包，无隐藏自动续费。',
      p1_name: 'Free 免费版',
      p1_note: '纯本地运行，开箱即用',
      p1_unit: '永久免费',
      p1_f1: '全周期涨粉趋势与 90 天认证曝光进度',
      p1_f2: '0ms 发帖前体检与本地 3 维增长遥测',
      p1_f3: '支持自配 OpenAI、DeepSeek、Gemini 或本地 Ollama',
      p1_f4: '本地 CLI 增长简报与终端草稿体检',
      p1_cta: '获取免费版',
      p2_note: '适合高频日更与精细化涨粉的创作者',
      p2_unit: '人民币 / 一次性',
      p2_f1: '包含免费版全部功能，付款后邮件即发激活码',
      p2_f2: '完整解锁 AI 数据复盘、分身润色与 Thread 串推',
      p2_f3: '对标博主库、风格卡与写作偏好跨设备云同步',
      p2_f4: '高赞回复提纯原创主帖与评论区辅助工具',
      p2_cta: '购买 XPilot Pro',
      p3_note: '适合重度创作者与免配 Key 高速 AI 工作流',
      p3_unit: '人民币 / 一次性',
      p3_f1: '包含 XPilot Pro 全部权益',
      p3_f2: '官方高速 AI 写作与复盘额度，免配 Key 直接可用',
      p3_f3: '精选对标博主分身包与爆款结构持续更新',
      p3_f4: '优先邮件支持与新版本抢先体验',
      p3_cta: '购买 XPilot Ultra',
      mor_pre: '全球支付、税务合规与发票由名义销售方（Merchant of Record）Waffo.com Limited 统一处理。所有付费方案均享受 ',
      mor_link: '7 天无理由退款政策',
      mor_end: '。',
      foot_line: '专为 X 创作者打造的本地数据分析、发帖前体检与 AI 写作扩展。',
      cli_tab_1: '本地 CLI 桥接',
      cli_tab_2: 'Chrome 快捷键',
      cli_k1: '启动桥接',
      cli_k2: '体检草稿',
      cli_k3: '推回发帖框',
      sc_k1: '呼出润色工坊',
      sc_k2: '本机监听端口',
      sc_k3: '数据位置',
      foot_terms: '服务条款',
      foot_privacy: '隐私政策',
      foot_refund: '退款政策',
      foot_support: '联系支持',
    },
    ja: {
      page_title: 'XPilot、ローカル完結の X 収益分析・執筆コパイロット',
      skip: '本文へ移動',
      nav_product: '製品デモ',
      nav_workflow: '仕組み',
      nav_preflight: '投稿前チェック',
      nav_pricing: '料金',
      nav_faq: 'よくある質問',
      cta_get: 'XPilot を入手',
      cta_try: '投稿前チェックを試す',
      hero_eyebrow: 'X クリエイター向け・ローカル完結 Chrome 副操縦士',
      hero_title_1: 'X の収益と伸びを見える化',
      hero_title_2: '届くポストを、迷わず書く',
      hero_title: 'X の収益と伸びを見える化、届くポストを迷わず書く',
      hero_sub: '収益 RPM 補正、0ms 投稿前診断、AI 推敲を Chrome 内でローカル完結。',
      slot_0_short: '収益・RPM 補正',
      slot_1_short: '成長テレメトリ＆トレンド',
      slot_2_short: '投稿前チェック＆推敲',
      slot_3_short: 'ペルソナ＆ローカル CLI',
      tour_title: '拡張機能のワークスペース',
      tour_sub: 'X の画面に静かに溶け込む 4 つの作業空間。画面をクリックすると拡大表示できます。',
      tab_0: '収益と推移',
      tab_1: '分析とトレンド',
      tab_2: '診断と推敲',
      tab_3: 'ペルソナと CLI',
      inspect_full: 'フルサイズで表示',
      how_title: 'すべての処理をあなたの端末内で',
      how_sub: 'パスワード入力や外部 Cookie 取得は一切なし。タイムラインを邪魔せず必要な時だけ動きます。',
      art_k1: '最適投稿時間',
      art_k2: '最高フォロー転換',
      art_k3: '個人 RPM 単価',
      how_1_h: 'ローカルで成長指標を即集計',
      how_1_p: 'AI 枠を消費する前に、ゴールデン時間帯やフォロワー転換率トップの投稿を可視化。',
      lint_1: '冒頭に AI 定型表現を検出',
      lint_2: '本文内の外部 URL で拡散低下',
      lint_3: '末尾のハッシュタグが多すぎる',
      lint_4: '改行なしの 280 文字オーバー',
      lint_ok: '100 / 100、問題なし',
      how_2_h: '投稿前に 0ms でリスク検知',
      how_2_p: '入力と同時に AI 臭い定型句、外部リンクの減点、280 字ラインをその場で警告。',
      promo_t1: 'リプライ、12.6K 表示、収益 $0',
      promo_b1: '何気ない一言リプが長文記事より伸びた。',
      promo_t2: '独立オリジナル投稿、98 点',
      promo_b2: '伸びたリプを見つけたら、要点を抜いて単独ポストへ昇格。',
      how_3_h: '伸びたリプを通常投稿へ昇格',
      how_3_p: '高表示なのに収益対象外のリプライを自動抽出し、収益化できる独立ポストへ書き換えます。',
      cli_art_1: '14,820 フォロワー同期済み',
      cli_art_2: '127.0.0.1:18923 へ送信済み',
      how_4_h: 'ローカル CLI とシームレス連携',
      how_4_p: 'Chrome 同期でのバックアップに加え、ローカル AI エージェントから下書きを直接送信可能。',
      wb_title: '投稿前に下書きをテスト',
      wb_sub: 'XPilot 本体に内蔵されている純ローカル診断エンジンです。サンプル切替や直接編集で試せます。',
      wb_samples: 'サンプル下書き',
      s_noisy: 'AI 定型句＋外部リンク',
      s_clean: '自然な人間トーン',
      s_thread: '280 字ライン超過',
      wb_draft_label: '下書きテキスト',
      wb_score_label: '事前診断スコア',
      faq_title: 'よくある質問',
      q1: 'X のパスワードや Cookie が外部サーバーへ送信されますか？',
      a1: 'いいえ。XPilot は Chrome ブラウザ内だけで動作します。ログイン情報や Cookie が端末の外へ送信されることは一切ありません。',
      q2: 'どの決済方法に対応していますか？',
      a2: 'Waffo Pancake の決済画面を通じて、Visa、Mastercard、Apple Pay、Alipay、WeChat Pay など各地域の主要決済に対応しています。',
      q3: '購入後、ライセンスキーはどう届きますか？',
      a3: '決済完了後、入力いただいたメールアドレスへ領収書と有効化案内が届きます。サポートが必要な場合は注文番号を添えて xiatiantian0809@gmail.com までご連絡ください。',
      q4: '合わなかった場合、返金は可能ですか？',
      a4: 'はい。すべての有料パスに 7 日間の無条件全額返金保証が付いています。購入から 7 日以内に注文番号を xiatiantian0809@gmail.com へお送りください。',
      q5: 'XPilot は X Corp. の公式ツールですか？',
      a5: 'いいえ。XPilot は独立開発のクリエイター向け拡張機能であり、X Corp. と提携・後援関係はありません。',
      pricing_title: 'シンプルな買い切りパス',
      pricing_sub: 'ローカル機能はずっと無料。クラウド同期や公式 AI 枠が必要な時だけ買い切りでアップグレード。',
      p1_name: 'Free 無料版',
      p1_note: 'AGPL-3.0 のローカル優先ビルド',
      p1_unit: 'ずっと無料',
      p1_f1: 'フォロワー推移と 90 日間 50 万認証表示トラッキング',
      p1_f2: '0ms 投稿前診断と 3 指標ローカル成長テレメトリ',
      p1_f3: 'OpenAI・DeepSeek・Gemini・Ollama の独自キー対応',
      p1_f4: 'ローカル CLI 成長レポートと下書きチェック',
      p1_cta: '無料ビルドを入手',
      p2_note: '毎日発信するアクティブな X クリエイター向け',
      p2_unit: 'CNY 買い切り',
      p2_f1: '無料版の全機能＋メールで Pro キーを即時発行',
      p2_f2: 'AI データ分析、文体推敲、スレッド自動分割をフル解放',
      p2_f3: 'ベンチマーク一覧とスタイルカードのデバイス間同期',
      p2_f4: '伸びたリプの本投稿昇格＆コメント欄ワークフロー補助',
      p2_cta: 'XPilot Pro を購入',
      p3_note: 'API キー設定不要で高速 AI を使いたい方向け',
      p3_unit: 'CNY 買い切り',
      p3_f1: 'XPilot Pro の全特典をすべて収録',
      p3_f2: 'API キー不要の公式高速 AI 執筆・データ分析枠',
      p3_f3: '厳選トップクリエイターのスタイルパック継続更新',
      p3_f4: '優先メールサポートと新機能の先行アクセス',
      p3_cta: 'XPilot Ultra を購入',
      mor_pre: '決済・税務計算・請求書発行は Merchant of Record である Waffo.com Limited が処理します。すべての有料パスには ',
      mor_link: '7 日間返金ポリシー',
      mor_end: ' が適用されます。',
      foot_line: 'X クリエイターのためのローカル優先データ分析・投稿前診断・AI 執筆拡張機能。',
      cli_tab_1: 'ローカル CLI 連携',
      cli_tab_2: 'Chrome 内ショートカット',
      cli_k1: 'ブリッジ起動',
      cli_k2: '下書き診断',
      cli_k3: 'X へ下書き送信',
      sc_k1: '推敲スタジオ起動',
      sc_k2: 'ローカルポート',
      sc_k3: 'データ保存先',
      foot_terms: '利用規約',
      foot_privacy: 'プライバシー',
      foot_refund: '返金ポリシー',
      foot_support: 'サポート',
    },
    ko: {
      page_title: 'XPilot, 로컬 우선 X 크리에이터 분석 및 글쓰기 코파일럿',
      skip: '본문으로 건너뛰기',
      nav_product: '제품 데모',
      nav_workflow: '작동 방식',
      nav_preflight: '게시 전 검수',
      nav_pricing: '요금제',
      nav_faq: '자주 묻는 질문',
      cta_get: 'XPilot 시작하기',
      cta_try: '게시 전 검수 체험',
      hero_eyebrow: 'X 크리에이터를 위한 로컬 Chrome 코파일럿',
      hero_title_1: 'X 수익과 성장을 한눈에',
      hero_title_2: '알고리즘이 밀어주는 글쓰기',
      hero_title: 'X 수익과 성장을 한눈에, 알고리즘이 밀어주는 글쓰기',
      hero_sub: '정산 RPM 보정, 0ms 게시 전 검수, AI 글쓰기를 Chrome 로컬에서 한 번에.',
      slot_0_short: '수익 및 RPM 보정',
      slot_1_short: '성장 텔레메트리 & 트렌드',
      slot_2_short: '게시 전 검수 & 문체',
      slot_3_short: '페르소나 & 로컬 CLI',
      tour_title: '확장 프로그램 내부 화면',
      tour_sub: 'X 화면에 자연스럽게 녹아드는 4개의 작업 공간. 이미지를 클릭하면 원본 크기로 확인할 수 있습니다.',
      tab_0: '수익과 추이',
      tab_1: '분석과 트렌드',
      tab_2: '검수와 문체',
      tab_3: '페르소나와 CLI',
      inspect_full: '원본 크기로 보기',
      how_title: '내 기기 안에서 끝나는 로컬 구조',
      how_sub: '비밀번호 요구나 원격 쿠키 수집 없이, 필요할 때만 조용히 작동합니다.',
      art_k1: '최적 게시 시간',
      art_k2: '최고 팔로우 전환',
      art_k3: '개인 RPM 단가',
      how_1_h: '로컬에서 성장 지표를 즉시 집계',
      how_1_p: 'AI 호출 없이도 골든타임과 1K 노출당 팔로우 전환율 1위 포스트를 바로 보여줍니다.',
      lint_1: '첫 문장에서 AI 상투어 감지',
      lint_2: '본문 외부 링크로 도달률 저하',
      lint_3: '문장 끝 해시태그 과다 사용',
      lint_4: '줄바꿈 없이 280자 라인 초과',
      lint_ok: '100 / 100, 이슈 없음',
      how_2_h: '게시 전 0ms 만에 리스크 차단',
      how_2_p: '타이핑과 동시에 AI 상투어, 외부 링크 감점, 280자 접힘선을 실시간 진단합니다.',
      promo_t1: '답글, 12.6K 노출, 수익 $0',
      promo_b1: '짧게 남긴 6단어 답글이 장문 에세이보다 더 터졌다.',
      promo_t2: '독립 원글 초안, 98점',
      promo_b2: '반응이 터진 답글은 핵심만 뽑아 정산 가능한 단독 원글로 승격.',
      how_3_h: '반응 좋은 답글을 원글로 승격',
      how_3_p: '노출은 높지만 수익이 $0인 답글을 자동 포착해 정산 가능한 독립 포스트로 재구성합니다.',
      cli_art_1: '14,820 팔로워 동기화 완료',
      cli_art_2: '127.0.0.1:18923 큐에 전송됨',
      how_4_h: '로컬 CLI 및 AI 에이전트 연동',
      how_4_p: 'Chrome 동기화 백업은 물론, 로컬 AI 에이전트에서 작성한 초안을 바로 X로 밀어 넣습니다.',
      wb_title: '올리기 전에 초안을 점검해 보세요',
      wb_sub: 'XPilot 확장에 들어 있는 동일한 로컬 채점 엔진입니다. 샘플을 고르거나 직접 수정해 보세요.',
      wb_samples: '샘플 초안',
      s_noisy: 'AI 상투어 + 외부 링크',
      s_clean: '자연스러운 사람 문체',
      s_thread: '280자 접힘선 초과',
      wb_draft_label: '초안 내용',
      wb_score_label: '게시 전 검수 점수',
      faq_title: '자주 묻는 질문',
      q1: 'XPilot이 X 비밀번호나 쿠키를 서버로 전송하나요?',
      a1: '아니요. XPilot은 Chrome 브라우저 내부 로컬에서만 동작합니다. 계정 로그인 정보와 쿠키는 절대 기기 밖으로 나가지 않습니다.',
      q2: '어떤 결제 수단을 지원하나요?',
      a2: 'Waffo Pancake 결제창을 통해 Visa, Mastercard, Apple Pay, Alipay, WeChat Pay 및 지역별 간편결제를 지원합니다.',
      q3: '결제 후 라이선스 키는 어떻게 받나요?',
      a3: '결제 직후 입력하신 이메일로 영수증과 활성화 안내가 발송됩니다. 도움이 필요하면 주문 번호와 함께 xiatiantian0809@gmail.com 으로 연락해 주세요.',
      q4: '마음에 들지 않으면 환불받을 수 있나요?',
      a4: '네. 모든 유료 패스는 7일 무조건 전액 환불 정책이 적용됩니다. 구매 후 7일 이내에 주문 번호를 xiatiantian0809@gmail.com 으로 보내주세요.',
      q5: 'XPilot은 X Corp. 공식 확장 프로그램인가요?',
      a5: '아니요. XPilot은 독립적으로 개발된 크리에이터 생산성 도구이며 X Corp.와 제휴하거나 공식 후원을 받지 않습니다.',
      pricing_title: '투명한 일회성 패스',
      pricing_sub: '핵심 로컬 기능은 평생 무료입니다. 클라우드 동기화와 공식 AI 쿼터가 필요할 때만 한 번 업그레이드하세요.',
      p1_name: 'Free 무료판',
      p1_note: 'AGPL-3.0 기반 로컬 우선 빌드',
      p1_unit: '평생 무료',
      p1_f1: '팔로워 추이 및 90일 50만 인증 노출 진행률',
      p1_f2: '0ms 게시 전 검수 및 로컬 3대 성장 텔레메트리',
      p1_f3: 'OpenAI, DeepSeek, Gemini, 로컬 Ollama 키 직접 연동',
      p1_f4: '로컬호스트 CLI 성장 브리프 및 초안 검수',
      p1_cta: '무료 빌드 받기',
      p2_note: '매일 꾸준히 발행하는 액티브 X 크리에이터용',
      p2_unit: 'CNY 일회성',
      p2_f1: '무료판 전체 기능 + 결제 즉시 이메일로 Pro 키 발급',
      p2_f2: 'AI 데이터 분석가, 문체 다듬기, 스레드 분할 전체 잠금 해제',
      p2_f3: '벤치마크 목록과 스타일 카드 기기 간 클라우드 동기화',
      p2_f4: '고노출 답글 원글 승격 및 댓글 워크플로 보조 도구',
      p2_cta: 'XPilot Pro 구매',
      p3_note: 'API 키 설정 없이 고속 AI를 바로 쓰고 싶은 파워 유저용',
      p3_unit: 'CNY 일회성',
      p3_f1: 'XPilot Pro의 모든 혜택 포함',
      p3_f2: 'API 키 설정이 필요 없는 공식 고속 AI 작성·분석 쿼터',
      p3_f3: '엄선된 벤치마크 크리에이터 페르소나 팩 지속 업데이트',
      p3_f4: '우선 이메일 지원 및 신규 기능 조기 체험',
      p3_cta: 'XPilot Ultra 구매',
      mor_pre: '글로벌 결제, 세금 계산 및 인보이스 발행은 Merchant of Record인 Waffo.com Limited가 처리합니다. 모든 유료 패스에는 ',
      mor_link: '7일 환불 정책',
      mor_end: '이 적용됩니다.',
      foot_line: 'X 크리에이터를 위한 로컬 우선 데이터 분석, 게시 전 검수 및 AI 글쓰기 코파일럿.',
      cli_tab_1: '로컬 CLI 브리지',
      cli_tab_2: 'Chrome 단축키',
      cli_k1: '브리지 시작',
      cli_k2: '초안 검수',
      cli_k3: 'X로 초안 전송',
      sc_k1: '스튜디오 열기',
      sc_k2: '로컬 포트',
      sc_k3: '데이터 저장소',
      foot_terms: '이용약관',
      foot_privacy: '개인정보처리방침',
      foot_refund: '환불 정책',
      foot_support: '고객 지원',
    },
  };

  const TOUR_ITEMS = [
    {
      en: {
        short: 'Payout calibration',
        title: 'Payout calibration and full-horizon follower trends',
        lead: 'See verified impressions, calibrated personal RPM, and net follower trends across 1d, 7d, 30d, 90d, and 1y right inside X.',
        points: [
          'Personal RPM calibrated directly from your recent 14-day creator payouts',
          'Live today pulse plus 90-day 500K verified impression progress tracking',
          '100% local math in Chrome without uploading cookies or private metrics',
        ],
      },
      zh: {
        short: '收益单价校准',
        title: '收益单价校准与全周期涨粉曲线',
        lead: '打开 X 右侧栏即可直接查看认证曝光、个人历史单价校准，以及 1 天、7 天、30 天、90 天到 1 年的净涨粉曲线。',
        points: [
          '基于近几期真实 14 天到账金额自动校准个人千次曝光单价',
          '今日实时曝光脉冲与 90 天 50 万认证曝光达标进度',
          '纯本地浏览器计算，不上传 Cookie 或任何私密后台数据',
        ],
      },
      ja: {
        short: '収益・RPM 補正',
        title: '個人 RPM 補正と全期間フォロワー推移',
        lead: 'X の画面内で認証インプレッション、過去の入金から補正した個人 RPM、1日〜1年の純増フォロワー推移をそのまま確認。',
        points: [
          '直近の 14 日間クリエイター入金実績から個人 RPM 単価を自動補正',
          '本日のリアルタイム表示と 90 日間 50 万認証インプ達成ゲージ',
          'すべての計算は Chrome ローカル完結、Cookie や内部データは外部送信ゼロ',
        ],
      },
      ko: {
        short: '수익 및 RPM 보정',
        title: '개인 RPM 보정과 전 기간 팔로워 추이',
        lead: 'X 화면 안에서 인증 노출, 과거 정산액 기반 개인 RPM 단가, 1일부터 1년까지의 순증 팔로워 곡선을 바로 확인하세요.',
        points: [
          '최근 14일 크리에이터 정산 내역으로 개인 천 회 노출 단가(RPM) 자동 보정',
          '오늘 실시간 노출 펄스 및 90일 50만 인증 노출 달성 진행률',
          '쿠키나 비공개 지표 전송 없이 100% Chrome 로컬에서만 계산',
        ],
      },
    },
    {
      en: {
        short: 'Telemetry and radar',
        title: 'Local growth telemetry, AI analyst, and live hot radar',
        lead: 'Spot your highest-converting posting hours and viral topics immediately, then run multi-turn AI Q&A on your own metrics.',
        points: [
          'Three-hour golden posting window and follow-per-1K conversion leaderboard',
          '24-hour Hot Radar ranked by live views per hour and engagement rate',
          'Turn any analyst takeaway into Markdown or a new X draft in one click',
        ],
      },
      zh: {
        short: '增长遥测与热点雷达',
        title: '本地增长遥测、AI 复盘与实时热点雷达',
        lead: '免耗 AI 额度先看 3 维本地增长遥测与小时级增速热点雷达，再围绕真实数据一键开展多轮 AI 复盘。',
        points: [
          '自动统计 3 小时黄金发帖窗口与单帖转粉效率王（Follows / 1K）',
          '24 小时热点雷达按每小时曝光增速（k/h）与互动率实时排序',
          '分析结论一键复制 Markdown 或直接转成下一条原创推文草稿',
        ],
      },
      ja: {
        short: '成長テレメトリ＆トレンド',
        title: 'ローカル成長テレメトリ、AI 分析、時速ホットレーダー',
        lead: 'AI 枠を使わずに高転換な投稿時間帯と急上昇トピックを即座に把握し、そのまま実データに基づく多段 AI 診断へ。',
        points: [
          '3 時間帯ごとのゴールデン投稿枠と 1K 表示あたりフォロー獲得率ランキング',
          '時速インプレッション（k/h）とエンゲージメント率順の 24 時間ホットレーダー',
          '分析レポートをワンクリックで Markdown コピーまたは X 下書きへ変換',
        ],
      },
      ko: {
        short: '성장 텔레메트리 & 트렌드',
        title: '로컬 성장 텔레메트리, AI 분석가, 실시간 핫 레이더',
        lead: 'AI 쿼터 소모 없이 최적 게시 시간대와 급상승 화제를 즉시 파악한 뒤, 내 실제 데이터로 다회차 AI 질의응답을 진행하세요.',
        points: [
          '3시간 단위 골든타임과 1K 노출당 팔로우 전환율 1위 포스트 자동 집계',
          '시간당 노출 상승률(k/h)과 반응률 순으로 정렬되는 24시간 핫 레이더',
          '분석 결론을 원클릭으로 마크다운 복사하거나 새 X 초안으로 전환',
        ],
      },
    },
    {
      en: {
        short: 'Pre-flight studio',
        title: 'Pre-flight draft audit, voice studio, and reply promoter',
        lead: 'Press Option+P inside any X composer to catch reach killers in 0ms, rewrite in your voice, or promote high-view replies.',
        points: [
          'Instant scoring for X weighted fold length, external link penalties, and AI clichés',
          'Four one-click polish presets plus automatic Thread splitting',
          'Promote high-view replies into standalone revenue-eligible original posts',
        ],
      },
      zh: {
        short: '发帖体检工坊',
        title: '发帖前体检、润色工坊与高赞回复转主帖',
        lead: '在 X 任意发帖框按 Option+P 即可呼出：0ms 拦截降权雷区、按自己口吻润色，或把高曝光回复升级为原创主帖。',
        points: [
          '实时校验 X 加权折叠线、外链降权提示、标签过载与中英文 AI 套话',
          '内置 4 个高频润色预设，并支持长文一键拆分 Thread 串推',
          '自动抓出高曝光低收益回复，一键提纯为可拿分成的独立原创主帖',
        ],
      },
      ja: {
        short: '投稿前チェック＆推敲',
        title: '投稿前 0ms 診断、文体推敲スタジオ、リプ本投稿昇格',
        lead: 'X の投稿欄で Option+P を押すだけ。0ms でリーチ低下要因を検知し、自然な文体への推敲やバズリプの本投稿化を完了。',
        points: [
          'X 加重文字数の 280 字ライン、外部リンク減点、AI 定型句をリアルタイム採点',
          '文字数半減・AI 臭除去・逆張りフック・英語化の 4 プリセット＆スレッド自動分割',
          '収益対象外（$0）の高表示リプを収益化できる独立オリジナル投稿へ昇格',
        ],
      },
      ko: {
        short: '게시 전 검수 & 문체',
        title: '0ms 게시 전 검수, 문체 스튜디오, 답글 원글 승격',
        lead: 'X 작성창 어디서나 Option+P만 누르면 0ms 만에 도달 저하 요소를 잡고, 내 문체로 다듬거나 인기 답글을 독립 원글로 바꿉니다.',
        points: [
          'X 가중 길이 280자 접힘선, 외부 링크 감점, AI 상투어를 실시간 자동 채점',
          '길이 절반·AI 티 제거·역발상 훅·영어 변환 4종 프리셋 및 자동 스레드 분할',
          '수익이 $0인 고노출 답글을 정산 대상 독립 원글로 원클릭 승격',
        ],
      },
    },
    {
      en: {
        short: 'Hot Radar and quote copilot',
        title: '24h Hot Radar, writing personas, and one-click quote posts',
        lead: 'Turn creators you admire into reusable style cards, pick an angle chip, and publish quote posts without leaving the page.',
        points: [
          'Extract reusable style cards from benchmark creators with JSON sync',
          'Six quick angle chips plus custom direction input so you never stare at a blank box',
          'Built-in quote-post toggle and instant bilingual switch right inside X',
        ],
      },
      zh: {
        short: '热帖雷达与引用改写副驾',
        title: '24h 热帖雷达、写作分身卡与一键引用改写',
        lead: '把喜欢的对标博主提炼成可复用风格卡，点选 6 个高频切入思路胶囊，当前页直接叠加引用原帖一键发布。',
        points: [
          '一键提炼对标博主风格卡，支持跨设备同步与 JSON 分享',
          '6 个高频切入思路胶囊加自定义方向，告别对着空白输入框发呆',
          '默认叠加引用原帖与中英文一键切换，当前页直发不跳走',
        ],
      },
      ja: {
        short: 'トレンドレーダー＆引用執筆',
        title: '24h トレンドレーダー、ペルソナ文体カード、即引用ポスト',
        lead: 'ベンチマークしたいクリエイターをスタイルカード化。6 種の切り口チップを選ぶだけで、画面遷移なしに引用ポストを即生成。',
        points: [
          '対標アカウントの文体 DNA をカード化し JSON で同期・共有',
          '6 種の切り口チップと自由入力で、白紙から悩む時間をゼロに',
          '元ポスト引用トグルと日英ワンクリック切替を X の画面内に内蔵',
        ],
      },
      ko: {
        short: '트렌드 레이더 & 인용 코파일럿',
        title: '24h 트렌드 레이더, 페르소나 스타일 카드, 원클릭 인용 발행',
        lead: '참고하고 싶은 크리에이터의 문체를 스타일 카드로 추출하고, 6가지 전개 칩만 골라 현재 페이지에서 바로 인용 포스트를 발행하세요.',
        points: [
          '벤치마크 계정의 문체 DNA를 스타일 카드로 추출해 JSON 동기화 지원',
          '6종 핵심 전개 칩과 자유 입력으로 빈 화면 고민 없이 초안 완성',
          '원글 인용 토글과 한·영 원클릭 전환으로 페이지 이동 없이 즉시 발행',
        ],
      },
    },
  ];

  let currentLang = 'en';
  let currentTour = 0;
  let currentSample = 'noisy';

  const urlLang = new URLSearchParams(window.location.search).get('lang');
  if (urlLang && SUPPORTED_LANGS.includes(urlLang)) {
    currentLang = urlLang;
  } else {
    try {
      const saved = localStorage.getItem('xpilot_site_lang');
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        currentLang = saved;
      } else if (navigator.language) {
        const nav = navigator.language.toLowerCase();
        if (nav.startsWith('zh')) currentLang = 'zh';
        else if (nav.startsWith('ja')) currentLang = 'ja';
        else if (nav.startsWith('ko')) currentLang = 'ko';
      }
    } catch (e) { /* ignore storage errors */ }
  }

  /* ---------- Sticky nav + automatic obsidian inversion ---------- */
  const nav = document.querySelector('[data-nav]') || document.querySelector('.site-header');
  const darkBand = document.querySelector('[data-dark-band]');
  if (nav) {
    const updateNav = () => {
      nav.classList.toggle('is-stuck', window.scrollY > 8);
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
      if (darkBand) {
        const y = nav.offsetHeight - 1;
        const rect = darkBand.getBoundingClientRect();
        nav.classList.toggle('is-dark', rect.top <= y && rect.bottom > y);
      }
    };
    window.addEventListener('scroll', updateNav, { passive: true });
    window.addEventListener('resize', updateNav, { passive: true });
    updateNav();
  }

  /* ---------- Hero corner guides + interactive 4-card fanned deck ---------- */
  const hero = document.querySelector('.hero');
  const fan = document.querySelector('[data-fan]');
  if (hero) {
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-in')));
  }

  if (fan) {
    const hand = fan.querySelector('[data-fan-hand]');
    const cards = [...hand.querySelectorAll('.fan-card')];
    const mid = (cards.length - 1) / 2;
    let activeCard = null;

    const layoutFan = () => {
      const W = cards[0] ? cards[0].offsetWidth || 380 : 380;
      const step = W * 0.68;
      const ui = activeCard ? cards.indexOf(activeCard) : -1;

      cards.forEach((card, k) => {
        const offset = k - mid;
        let x = offset * step;
        let y = offset * offset * W * 0.055;
        let r = offset * 3.4;

        if (ui >= 0) {
          if (k === ui) {
            y -= W * 0.11;
            r *= 0.3;
          } else {
            x += Math.sign(k - ui) * W * (Math.abs(k - ui) === 1 ? 0.14 : 0.07);
          }
        }

        card.style.setProperty('--t', `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`);
        card.style.zIndex = String(20 - Math.round(Math.abs(offset) * 2));
        card.classList.toggle('is-up', card === activeCard);
      });
    };

    const lift = (c) => {
      if (c === activeCard) return;
      activeCard = c;
      layoutFan();
    };

    hand.addEventListener('pointerover', (e) => {
      const c = e.target.closest('.fan-card');
      if (c) lift(c);
    });
    hand.addEventListener('focusin', (e) => {
      const c = e.target.closest('.fan-card');
      if (c) lift(c);
    });
    hand.addEventListener('pointerleave', () => {
      activeCard = null;
      layoutFan();
    });
    hand.addEventListener('focusout', (e) => {
      if (!hand.contains(e.relatedTarget)) {
        activeCard = null;
        layoutFan();
      }
    });

    hand.addEventListener('click', (e) => {
      const c = e.target.closest('.fan-card');
      if (!c || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const idx = Number(c.dataset.tourJump);
      if (!Number.isNaN(idx)) selectTour(idx);
    });

    if (!reduceMotion.matches && hero) {
      hero.addEventListener('pointermove', (e) => {
        const dx = (e.clientX / window.innerWidth - 0.5) * 2;
        hand.style.transform = `translateX(${(dx * 8).toFixed(1)}px)`;
      });
    }

    window.addEventListener('resize', layoutFan, { passive: true });
    if ('ResizeObserver' in window && cards[0]) {
      new ResizeObserver(layoutFan).observe(cards[0]);
    }
    layoutFan();
  }

  /* ---------- Interactive Product Tour + Native <dialog> Lightbox ---------- */
  const tourTabsWrap = document.querySelector('[data-tour-tabs]');
  const tourTabs = tourTabsWrap ? [...tourTabsWrap.querySelectorAll('[role="tab"]')] : [];
  const thumbBtns = [...document.querySelectorAll('.thumb-btn')];
  const tourImg = document.getElementById('tour-img');
  const tourHeading = document.getElementById('tour-heading');
  const tourLead = document.getElementById('tour-lead');
  const tourPoints = document.getElementById('tour-points');
  const tourPanel = document.getElementById('tour-panel');

  const lightbox = document.querySelector('[data-lightbox]');
  const dlgImg = document.getElementById('dlg-img');
  const dlgTitle = document.querySelector('[data-dlg-title]');

  function syncAllLocalizedImages() {
    document.querySelectorAll('img[data-screen-slot]').forEach((img) => {
      const idx = Number(img.dataset.screenSlot);
      if (!Number.isNaN(idx)) {
        img.src = getScreenSrc(idx, currentLang);
        const copy = (TOUR_ITEMS[idx] && TOUR_ITEMS[idx][currentLang]) || TOUR_ITEMS[0].en;
        if (img.alt !== '') img.alt = copy.title;
      }
    });
  }

  function renderTour() {
    const item = TOUR_ITEMS[currentTour] || TOUR_ITEMS[0];
    const copy = item[currentLang] || item.en;
    const src = getScreenSrc(currentTour, currentLang);

    if (tourImg) {
      tourImg.src = src;
      tourImg.alt = copy.title;
    }
    if (tourHeading) tourHeading.textContent = copy.title;
    if (tourLead) tourLead.textContent = copy.lead;
    if (tourPoints) {
      tourPoints.replaceChildren();
      copy.points.forEach((pt) => {
        const li = document.createElement('li');
        li.textContent = pt;
        tourPoints.appendChild(li);
      });
    }
    if (tourPanel) tourPanel.setAttribute('aria-labelledby', `tab-${currentTour}`);

    tourTabs.forEach((t, idx) => {
      const on = idx === currentTour;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });

    thumbBtns.forEach((b, idx) => {
      b.setAttribute('aria-current', idx === currentTour ? 'true' : 'false');
    });

    if (dlgImg && dlgTitle && lightbox && lightbox.open) {
      dlgImg.src = src;
      dlgImg.alt = copy.title;
      dlgTitle.textContent = copy.short;
    }
  }

  function selectTour(idx, focusTab = false) {
    currentTour = (idx + TOUR_ITEMS.length) % TOUR_ITEMS.length;
    renderTour();
    if (focusTab && tourTabs[currentTour]) tourTabs[currentTour].focus();
  }

  tourTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectTour(idx));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); selectTour(idx + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); selectTour(idx - 1, true); }
      else if (e.key === 'Home') { e.preventDefault(); selectTour(0, true); }
      else if (e.key === 'End') { e.preventDefault(); selectTour(TOUR_ITEMS.length - 1, true); }
    });
  });

  thumbBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.tourIdx);
      if (!Number.isNaN(idx)) selectTour(idx);
    });
  });

  const openLightboxBtns = [...document.querySelectorAll('[data-open-lightbox]')];
  if (openLightboxBtns.length && lightbox && typeof lightbox.showModal === 'function') {
    const syncDialog = () => {
      const copy = (TOUR_ITEMS[currentTour] && TOUR_ITEMS[currentTour][currentLang]) || TOUR_ITEMS[0].en;
      dlgImg.src = getScreenSrc(currentTour, currentLang);
      dlgImg.alt = copy.title;
      dlgTitle.textContent = copy.short;
    };

    openLightboxBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-open-lightbox'));
        if (!Number.isNaN(idx)) currentTour = (idx + TOUR_ITEMS.length) % TOUR_ITEMS.length;
        syncDialog();
        lightbox.showModal();
      });
    });

    lightbox.querySelector('[data-dlg-close]').addEventListener('click', () => lightbox.close());
    lightbox.querySelector('[data-dlg-prev]').addEventListener('click', () => {
      selectTour(currentTour - 1);
      syncDialog();
    });
    lightbox.querySelector('[data-dlg-next]').addEventListener('click', () => {
      selectTour(currentTour + 1);
      syncDialog();
    });

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); selectTour(currentTour - 1); syncDialog(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); selectTour(currentTour + 1); syncDialog(); }
    });
  }

  /* ---------- Footer CLI Tabs + Copy-to-Clipboard ---------- */
  const cliTabsWrap = document.querySelector('[data-cli-tabs]');
  if (cliTabsWrap) {
    const tabs = [...cliTabsWrap.querySelectorAll('[role="tab"]')];
    const panels = [...document.querySelectorAll('[data-cli-panel]')];
    const setCli = (i, focus = false) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      const key = tabs[i].dataset.cli;
      panels.forEach((p) => { p.hidden = p.dataset.cliPanel !== key; });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setCli(i));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          setCli((i + 1) % tabs.length, true);
        }
      });
    });
  }

  const liveStatus = document.createElement('p');
  liveStatus.className = 'sr';
  liveStatus.setAttribute('role', 'status');
  document.body.appendChild(liveStatus);

  document.querySelectorAll('[data-copy-root]').forEach((root) => {
    const btn = root.querySelector('[data-copy]');
    const src = root.querySelector('[data-copy-text]');
    if (!btn || !src) return;
    let timer;
    btn.addEventListener('click', async () => {
      const text = src.textContent.trim();
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (e) {
        const range = document.createRange();
        range.selectNodeContents(src);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      }
      btn.classList.toggle('is-done', ok);
      liveStatus.textContent = ok ? 'Copied to clipboard' : 'Select text to copy';
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('is-done');
        liveStatus.textContent = '';
      }, 1600);
    });
  });

  /* ---------- Live 0ms Pre-Flight Workbench (EN / ZH / JA / KO) ---------- */
  function xWeightedLength(text) {
    const raw = String(text || '');
    const urls = raw.match(URL_RE) || [];
    const stripped = raw.replace(URL_RE, '');
    let len = urls.length * 23;
    for (const ch of stripped) {
      len += ch.codePointAt(0) > 0x07ff ? 2 : 1;
    }
    return len;
  }

  const AUDIT_MSG = {
    en: {
      empty: 'Type a draft to inspect reach and tone in real time',
      aiHit: (h) => `AI clichés flagged: ${h.join(', ')}`,
      aiOk: 'Zero AI clichés detected',
      url: 'External link in main post reduces reach; move it to reply 1',
      tags: (n) => `Too many hashtags (${n}); keep 0 to 2`,
      fold: (w) => `Over 280 fold line (${w} weighted); consider splitting into a Thread`,
      dense: 'Single dense block; add a line break after your opening hook',
      weight: (w) => `X weighted length ${w} / 280`,
    },
    zh: {
      empty: '输入草稿即可实时查看 0ms 体检结果',
      aiHit: (h) => `命中 AI 套话：${h.join(' / ')}`,
      aiOk: '零 AI 套话，语气自然',
      url: '正文含外链易降权，建议移至首楼回复',
      tags: (n) => `#标签过多（${n} 个），建议控制在 0 到 2 个`,
      fold: (w) => `超过 280 折叠线（${w} 权值），建议拆成 Thread 串推`,
      dense: '整段无空行，首句后空一行阅读率更高',
      weight: (w) => `X 加权长度 ${w} / 280`,
    },
    ja: {
      empty: '下書きを入力すると 0ms でリアルタイム診断します',
      aiHit: (h) => `AI 定型表現を検出：${h.join(' / ')}`,
      aiOk: 'AI 定型表現なし、自然なトーンです',
      url: '本文内の外部 URL は拡散低下の原因になります（リプ 1 へ移動推奨）',
      tags: (n) => `ハッシュタグが多すぎます（${n} 個）：0〜2 個を推奨`,
      fold: (w) => `280 字ライン超過（加重 ${w}）：スレッド分割をおすすめします`,
      dense: '改行なしの 1 段落です。冒頭 1 行の後に空行を入れると読まれやすくなります',
      weight: (w) => `X 加重文字数 ${w} / 280`,
    },
    ko: {
      empty: '초안을 입력하면 0ms 만에 실시간으로 검수합니다',
      aiHit: (h) => `AI 상투어 감지: ${h.join(', ')}`,
      aiOk: 'AI 상투어가 없는 자연스러운 문체입니다',
      url: '본문 외부 링크는 도달률을 낮춥니다 (첫 번째 답글로 이동 권장)',
      tags: (n) => `해시태그가 너무 많습니다 (${n}개): 0~2개를 권장합니다`,
      fold: (w) => `280자 접힘선 초과 (가중 ${w}): 스레드로 나누는 것을 권장합니다`,
      dense: '줄바꿈 없는 단일 문단입니다. 첫 문장 뒤에 빈 줄을 넣어 주세요',
      weight: (w) => `X 가중 길이 ${w} / 280`,
    },
  };

  function auditDraft(raw, lang) {
    const m = AUDIT_MSG[lang] || AUDIT_MSG.en;
    const text = String(raw || '').trim();
    if (!text) return { score: 0, weighted: 0, items: [{ kind: 'ok', text: m.empty }] };

    const chars = [...text].length;
    const weighted = xWeightedLength(text);
    const extUrls = (text.match(URL_RE) || []).filter((u) => !/^https?:\/\/(?:x|twitter)\.com\//i.test(u));
    const hashtags = text.match(HASHTAG_RE) || [];
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const hasBreak = /\n\s*\n/.test(text);
    const low = text.toLowerCase();

    const hits = [];
    for (const w of AI_PATTERNS.en) if (low.includes(w)) hits.push(w);
    for (const w of AI_PATTERNS.zh) if (text.includes(w)) hits.push(w);
    for (const w of AI_PATTERNS.ja) if (text.includes(w)) hits.push(w);
    for (const w of AI_PATTERNS.ko) if (text.includes(w)) hits.push(w);

    let score = 100;
    const items = [];

    if (hits.length) {
      score -= Math.min(35, hits.length * 12);
      items.push({ kind: 'bad', text: m.aiHit(hits.slice(0, 3)) });
    } else {
      items.push({ kind: 'ok', text: m.aiOk });
    }

    if (extUrls.length) {
      score -= 18;
      items.push({ kind: 'warn', text: m.url });
    }

    if (hashtags.length > 2) {
      score -= Math.min(18, (hashtags.length - 2) * 6);
      items.push({ kind: 'warn', text: m.tags(hashtags.length) });
    }

    if (weighted > 280) {
      score -= 8;
      items.push({ kind: 'warn', text: m.fold(weighted) });
    }

    if (chars >= 80 && lines.length === 1 && !hasBreak) {
      score -= 10;
      items.push({ kind: 'warn', text: m.dense });
    }

    score = Math.max(15, Math.min(100, score));
    return { score, weighted, items };
  }

  const textarea = document.getElementById('wb-draft');
  const scoreEl = document.getElementById('wb-score');
  const weightEl = document.getElementById('wb-weight');
  const fillEl = document.getElementById('wb-meter-fill');
  const listEl = document.getElementById('wb-audit-list');
  const sampleBtns = [...document.querySelectorAll('[data-wb-samples] [data-sample]')];

  function renderAudit() {
    if (!textarea || !scoreEl || !weightEl || !fillEl || !listEl) return;
    const res = auditDraft(textarea.value, currentLang);
    const m = AUDIT_MSG[currentLang] || AUDIT_MSG.en;

    scoreEl.textContent = `${res.score} / 100`;
    scoreEl.classList.remove('is-ok', 'is-warn', 'is-bad');
    scoreEl.classList.add(res.score >= 85 ? 'is-ok' : res.score >= 65 ? 'is-warn' : 'is-bad');

    weightEl.textContent = m.weight(res.weighted);

    const scale = Math.min(1, res.weighted / 280);
    fillEl.style.setProperty('--meter-scale', scale.toFixed(3));
    fillEl.classList.toggle('is-over', res.weighted > 280);

    listEl.replaceChildren();
    for (const item of res.items) {
      const li = document.createElement('li');
      li.className = item.kind === 'bad' ? 'is-bad' : item.kind === 'warn' ? 'is-warn' : 'is-ok';
      li.textContent = item.text;
      listEl.appendChild(li);
    }
  }

  sampleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSample = btn.dataset.sample || 'noisy';
      sampleBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (textarea) {
        textarea.dataset.edited = '0';
        textarea.value = (SAMPLES[currentLang] && SAMPLES[currentLang][currentSample]) || SAMPLES.en.noisy;
      }
      renderAudit();
    });
  });

  if (textarea) {
    textarea.addEventListener('input', () => {
      textarea.dataset.edited = '1';
      renderAudit();
    });
  }

  /* ---------- 4-Language Switching (EN / ZH / JA / KO) ---------- */
  function applyLang(lang) {
    currentLang = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
    document.documentElement.lang = HTML_LANG[currentLang] || 'en';
    try { localStorage.setItem('xpilot_site_lang', currentLang); } catch (e) {}

    SUPPORTED_LANGS.forEach((code) => {
      const radio = document.getElementById(`lang-${code}`);
      if (radio) radio.checked = currentLang === code;
    });

    const dict = { ...(I18N[currentLang] || I18N.en) };
    TOUR_ITEMS.forEach((item, idx) => {
      const c = item[currentLang] || item.en;
      dict[`g${idx}_short`] = c.short;
      dict[`g${idx}_h`] = c.title;
      dict[`g${idx}_lead`] = c.lead;
      dict[`g${idx}_p1`] = c.points[0] || '';
      dict[`g${idx}_p2`] = c.points[1] || '';
      dict[`g${idx}_p3`] = c.points[2] || '';
    });
    if (document.getElementById('hero-title') && dict.page_title) {
      document.title = dict.page_title;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && dict[key] != null) el.textContent = dict[key];
    });

    // Backward compatibility for legal subpages (terms/privacy/refund/success)
    document.querySelectorAll('[data-en][data-zh]').forEach((el) => {
      const val = el.getAttribute(currentLang === 'zh' ? 'data-zh' : 'data-en');
      if (val != null) el.textContent = val;
    });

    if (textarea && textarea.dataset.edited !== '1') {
      textarea.value = (SAMPLES[currentLang] && SAMPLES[currentLang][currentSample]) || SAMPLES.en.noisy;
    }

    syncAllLocalizedImages();
    renderTour();
    renderAudit();
  }

  document.querySelectorAll('input[name="site-lang"]').forEach((inp) => {
    inp.addEventListener('change', () => {
      if (inp.checked) applyLang(inp.value);
    });
  });

  /* ---------- Gentle scroll reveal ---------- */
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    const blocks = [...document.querySelectorAll('.sec > .wrap')].filter(
      (b) => b.getBoundingClientRect().top > window.innerHeight
    );
    blocks.forEach((b) => b.classList.add('reveal'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -10% 0px' }
    );
    blocks.forEach((b) => io.observe(b));
  }

  applyLang(currentLang);
})();
