/*
 * XPilot Free Online Tools (Part 2):
 * 1. AI Watermark & Zero-Width Character Cleaner (/tools/ai-watermark-cleaner/)
 * 2. X Profile Bio Canvas & Live Preview (/tools/x-bio-studio/)
 * 3. X Topic & Hook Inspiration Cards (/tools/x-topic-cards/)
 * 4. X Tools & Extension Directory Filter (/tools/)
 * Pure browser-local logic. Exported on window.XPilotExtraTools & module.exports.
 */
(function (root) {
  'use strict';

  const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u2060\uFEFF\u180E]/g;
  const SOFT_HYPHEN_RE = /\u00AD/g;
  const NARROW_SPACE_RE = /[\u2000-\u200A\u202F\u205F\u3000]/g;
  const NBSP_RE = /\u00A0/g;
  const LINE_SEP_RE = /[\u2028\u2029]/g;

  function cleanAiWatermark(input, opts = {}) {
    const src = String(input == null ? '' : input);
    const normalizeQuotes = Boolean(opts.normalizeQuotes);
    const normalizeDash = Boolean(opts.normalizeDash);

    const zeroWidth = (src.match(ZERO_WIDTH_RE) || []).length;
    const softHyphen = (src.match(SOFT_HYPHEN_RE) || []).length;
    const narrowSpace = (src.match(NARROW_SPACE_RE) || []).length;
    const nbsp = (src.match(NBSP_RE) || []).length;
    const lineSep = (src.match(LINE_SEP_RE) || []).length;

    let out = src
      .replace(ZERO_WIDTH_RE, '')
      .replace(SOFT_HYPHEN_RE, '')
      .replace(NARROW_SPACE_RE, ' ')
      .replace(NBSP_RE, ' ')
      .replace(LINE_SEP_RE, '\n');

    let quotesFixed = 0;
    if (normalizeQuotes) {
      const qm = out.match(/[“”‘’]/g);
      quotesFixed = qm ? qm.length : 0;
      out = out.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    }

    let dashFixed = 0;
    if (normalizeDash) {
      const dm = out.match(/—/g);
      dashFixed = dm ? dm.length : 0;
      out = out.replace(/\s*—\s*/g, ' - ');
    }

    const totalFixed = zeroWidth + softHyphen + narrowSpace + nbsp + lineSep + quotesFixed + dashFixed;
    return {
      cleaned: out,
      counts: { zeroWidth, softHyphen, narrowSpace, nbsp, lineSep, quotesFixed, dashFixed, totalFixed },
    };
  }

  const TOPIC_DECK = {
    zh: [
      { niche: 'ai', angle: 'case', title: '实测 30 天工作流：我如何把每天 2 小时的重复操作压到 10 分钟', hook: '别再收藏 100 个 AI 工具了。过去 30 天我真正每天都在用的只有 3 个步骤：', outline: '1. 展示前后耗时对比（2h → 10m）\n2. 列出真实踩坑与放弃的方案\n3. 给出可直接抄作业的 3 步流程' },
      { niche: 'ai', angle: 'contrarian', title: '大多数人用不好 AI，不是提示词太差，而是喂的上下文太脏', hook: '同样一个模型，为什么别人生成的像真人，你的像客服模板？核心差别不在提示词：', outline: '1. 贴一段“坏结果”与“好结果”对比\n2. 点破上下文结构（样本 + 约束 + 反例）\n3. 结尾抛一个互动问题' },
      { niche: 'indie', angle: 'data', title: '独立产品冷启动 0→100 用户：哪 3 个免费渠道真的带来了转化？', hook: '产品上线两周，发了 6 个渠道，90% 的真实用户其实只来自这 2 个地方：', outline: '1. 晒出每个渠道的真实曝光与安装数\n2. 复盘被拒/限流的坑\n3. 总结最省时间的一条冷启动路径' },
      { niche: 'indie', angle: 'case', title: '从 0 做到第一笔美金收入，我删掉了 70% 自以为很酷的功能', hook: '上线第一版我做了 12 个功能，结果前 10 个付费用户全是因为同一个按钮买单：', outline: '1. 说清楚砍掉了什么、留下了什么\n2. 还原真实用户的那句原话\n3. 提炼一条给独立开发者的决策原则' },
      { niche: 'growth', angle: 'data', title: '拆解本周 5 条低粉爆款（粉丝不足 5000，单帖曝光破 20 万）', hook: '小号不是没流量，是前 2 行没钩子。我扒了本周 5 条破圈百倍的小号爆文，共同点惊人一致：', outline: '1. 列出 3 个高频开头句式\n2. 对比互动率与收藏率差异\n3. 附一个今天就能套用的模板' },
      { niche: 'growth', angle: 'contrarian', title: '别再发完主帖就关掉 X：大V发帖后前 15 分钟的评论区才是小号杠杆', hook: '刚做号时天天写长文没人看，后来换了一个每天只需 15 分钟的动作，曝光翻了 8 倍：', outline: '1. 讲清为什么首评能蹭到大V流量池\n2. 分享“有观点不舔狗”的 3 种高质量回复法\n3. 提醒防风控节奏' },
      { niche: 'tech', angle: 'list', title: '2026 年我每天必开的 6 个免费浏览器效率小工具（零广告）', hook: '花了一周把收藏夹里 40 多个工具全清了一遍，最后留在书签栏的只剩这 6 个：', outline: '1. 每个工具一句话说清解决什么痛点\n2. 标出免费额度与替代关系\n3. 引导评论区补充宝藏工具' },
      { niche: 'tech', angle: 'trend', title: '刚发布的重磅新特性，我花了 2 小时实测出 3 个官方文档没写的细节', hook: '大家都在转发发布公告，但我直接上手跑了真实项目，发现 3 个决定能不能上生产的细节：', outline: '1. 跳过新闻复读，直接上实测截图/数据\n2. 指出 1 个真正惊艳点 + 1 个硬伤\n3. 给出适合谁用的明确结论' },
      { niche: 'biz', angle: 'data', title: '为什么“单次买断”比“自动续费订阅”更容易让出海小工具冷启动？', hook: '把月付订阅改成不自动续费的通行证后，结账转化率反而涨了。原因很简单：', outline: '1. 分析用户对“忘记取消扣费”的心理阻力\n2. 对比月卡/季卡/年卡的定价锚点\n3. 给出适合小团队的定价建议' },
      { niche: 'biz', angle: 'case', title: '一个人运营 3 个流量入口：SEO 工具页 + X 日更 + 社区实测复盘', hook: '只靠发帖总有流量焦虑。过去一个月我搭了一套“搜索 + 社交”双轮驱动：', outline: '1. 用免费在线工具承接搜索长尾词\n2. 用 X 实盘复盘建立信任\n3. 最终统一导向同一个核心产品' },
      { niche: 'review', angle: 'case', title: '坚持公开建造（Build in Public）第 30 天：真实数据、踩坑与下一步', hook: '不晒虚假战报，公开建造满 30 天，把真实涨粉、留存和踩过的 3 个大坑全摊开说：', outline: '1. 真实数字（曝光 / 涨粉 / 收入）\n2. 最浪费时间的一件事\n3. 下个月只聚焦的 1 个目标' },
      { niche: 'review', angle: 'contrarian', title: '我退订了 3 个每月 $20 的会员，反而把每天的产出效率提高了 1 倍', hook: '订阅工具越多，切换上下文越累。本周做了一次工具断舍离，只留下能直接闭环的：', outline: '1. 列出退订原因（摩擦大/同质化）\n2. 展示极简后的工作流\n3. 问大家今年最值的一个付费工具' },
    ],
    en: [
      { niche: 'ai', angle: 'case', title: '30-day workflow audit: cutting a 2-hour daily task down to 10 minutes', hook: 'Stop bookmarking 100 AI tools. Over the last 30 days, only three steps actually survived daily use:', outline: '1. Show before/after time spent (2h -> 10m)\n2. Name the two approaches you dropped and why\n3. Share the exact 3-step loop readers can copy' },
      { niche: 'ai', angle: 'contrarian', title: 'Most weak AI outputs are a context problem, not a prompt problem', hook: 'Same model, completely different voice. Why some drafts read like a human and others read like a press release:', outline: '1. Contrast a generic output with a grounded one\n2. Show the 3 ingredients: voice sample, constraints, negative examples\n3. Close with one specific question' },
      { niche: 'indie', angle: 'data', title: '0 to 100 users without ads: which 3 free channels actually converted?', hook: 'We launched on 6 platforms in two weeks. 90% of real installs came from just two places:', outline: '1. Break down impressions vs. clicks vs. installs per channel\n2. Share one channel that flopped and why\n3. Summarize the repeatable launch checklist' },
      { niche: 'indie', angle: 'case', title: 'To reach our first dollar, we deleted 70% of the features we built', hook: 'Version 1 shipped with 12 features. Every single one of our first 10 buyers signed up for one button:', outline: '1. Name what you removed vs. what stayed\n2. Quote the exact user message that sparked the cut\n3. Share one rule for scoping an MVP' },
      { niche: 'growth', angle: 'data', title: '5 small-account breakouts this week (<5K followers, 200K+ views)', hook: 'Small accounts are not shadowbanned. I studied 5 breakout posts with 50x+ reach this week and they share one pattern:', outline: '1. Highlight the opening hook structure\n2. Compare bookmark rate vs. like rate\n3. Give a fill-in-the-blank template readers can try today' },
      { niche: 'growth', angle: 'contrarian', title: 'Stop posting and closing X: early replies under top voices beat cold threads', hook: 'Writing threads to 200 followers felt like shouting into a void. One 15-minute daily habit multiplied reach by 8x:', outline: '1. Explain why first-15-minute replies capture real discovery\n2. Share 3 non-spammy reply angles (data point, counter-example, personal test)\n3. Note healthy pacing limits' },
      { niche: 'tech', angle: 'list', title: '6 free browser utilities I open every day in 2026 (zero sign-up)', hook: 'I cleared 40+ tools out of my bookmarks bar this week. Only these 6 fast utilities stayed:', outline: '1. One concrete job per tool\n2. Note what stays free with no account\n3. Ask readers for their favorite hidden utility' },
      { niche: 'tech', angle: 'trend', title: '3 real-world details from today’s release that the announcement skipped', hook: 'Everyone is reposting the launch thread. I spent 2 hours testing it in a real codebase and found 3 things that matter:', outline: '1. Skip the press recap and lead with live test results\n2. Call out 1 genuine win and 1 clear edge case\n3. State who should switch now vs. wait' },
      { niche: 'biz', angle: 'data', title: 'Why one-time passes convert faster than recurring subscriptions for indie tools', hook: 'Switching from auto-renewing subscriptions to fixed-term passes lifted checkout conversion right away:', outline: '1. Address subscription fatigue honestly\n2. Compare 1-month / 3-month / 1-year pass anchors\n3. Share when one-time passes fit best' },
      { niche: 'biz', angle: 'case', title: 'Running two acquisition engines solo: free SEO tools + daily X breakdowns', hook: 'Relying only on social feeds is stressful. Pairing free browser tools with X case studies changed our baseline:', outline: '1. Free tools capture evergreen search intent\n2. X posts build trust and fast feedback loops\n3. Both funnel cleanly into the main product' },
      { niche: 'review', angle: 'case', title: 'Day 30 of building in public: real numbers, mistakes and next focus', hook: 'No vanity metrics. Here are our honest 30-day numbers, the biggest time sink, and the one metric we care about next:', outline: '1. Real numbers (views, installs, retention)\n2. One mistake that cost a full week\n3. The single priority for the next 30 days' },
      { niche: 'review', angle: 'contrarian', title: 'Canceling 3 overlapping $20/mo subscriptions doubled my daily output', hook: 'Every extra tool adds context switching. I trimmed my stack down to the bare minimum that actually closes loops:', outline: '1. Why overlapping tools slow shipping down\n2. Show the simplified daily loop\n3. Ask what single paid tool readers would never cancel' },
    ],
  };

  function copyText(text, btn, okLabel) {
    if (!text) return;
    const orig = btn ? btn.textContent : '';
    const done = () => {
      if (!btn) return;
      btn.textContent = okLabel;
      setTimeout(() => { btn.textContent = orig; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {});
    }
  }

  function initWatermarkCleaner() {
    const rootEl = document.getElementById('wm-cleaner-root');
    if (!rootEl) return;
    const isZh = /^zh/i.test(document.documentElement.lang || '');
    const input = document.getElementById('wm-input');
    const output = document.getElementById('wm-output');
    const optQuotes = document.getElementById('wm-opt-quotes');
    const optDash = document.getElementById('wm-opt-dash');
    const statTotal = document.getElementById('wm-stat-total');
    const statZw = document.getElementById('wm-stat-zw');
    const statSpace = document.getElementById('wm-stat-space');
    const statExtra = document.getElementById('wm-stat-extra');
    const copyBtn = document.getElementById('wm-copy');
    const sampleBtn = document.getElementById('wm-sample');
    const clearBtn = document.getElementById('wm-clear');

    function run() {
      const res = cleanAiWatermark(input.value, {
        normalizeQuotes: optQuotes ? optQuotes.checked : false,
        normalizeDash: optDash ? optDash.checked : false,
      });
      output.value = res.cleaned;
      if (statTotal) statTotal.textContent = String(res.counts.totalFixed);
      if (statZw) statZw.textContent = String(res.counts.zeroWidth + res.counts.softHyphen);
      if (statSpace) statSpace.textContent = String(res.counts.narrowSpace + res.counts.nbsp + res.counts.lineSep);
      if (statExtra) statExtra.textContent = String(res.counts.quotesFixed + res.counts.dashFixed);
    }

    input.addEventListener('input', run);
    if (optQuotes) optQuotes.addEventListener('change', run);
    if (optDash) optDash.addEventListener('change', run);
    if (copyBtn) copyBtn.addEventListener('click', () => copyText(output.value, copyBtn, isZh ? '已复制纯净文本 ✓' : 'Copied clean text ✓'));
    if (sampleBtn) {
      sampleBtn.addEventListener('click', () => {
        input.value = isZh
          ? '这是\u200B一段\u200C从 AI 模型\u202F复制出来的\u00A0测试文案\u00AD——里面藏着“零宽字符”、窄空格\u2009和\uFEFF不可见水印。'
          : 'Here is\u200B a sample\u200C draft copied\u202F from an AI\u00A0chat\u00AD — with “smart quotes”, narrow spaces\u2009 and\uFEFF hidden watermarks.';
        run();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => { input.value = ''; run(); input.focus(); });
    }
    run();
  }

  function initBioStudio() {
    const rootEl = document.getElementById('bio-studio-root');
    if (!rootEl) return;
    const isZh = /^zh/i.test(document.documentElement.lang || '');
    const nameIn = document.getElementById('bio-name');
    const handleIn = document.getElementById('bio-handle');
    const textIn = document.getElementById('bio-text');
    const locIn = document.getElementById('bio-loc');
    const linkIn = document.getElementById('bio-link');
    const verifiedIn = document.getElementById('bio-verified');
    const avatarIn = document.getElementById('bio-avatar-file');

    const pvName = document.getElementById('bio-pv-name');
    const pvBadge = document.getElementById('bio-pv-badge');
    const pvHandle = document.getElementById('bio-pv-handle');
    const pvText = document.getElementById('bio-pv-text');
    const pvLoc = document.getElementById('bio-pv-loc');
    const pvLink = document.getElementById('bio-pv-link');
    const pvAvatar = document.getElementById('bio-pv-avatar');
    const pvBanner = document.getElementById('bio-pv-banner');
    const countEl = document.getElementById('bio-char-count');
    const copyBtn = document.getElementById('bio-copy');

    const TEMPLATES = isZh
      ? {
        indie: { name: 'Leo | AI 独立开发', handle: 'sorry2sea', bio: '全职独立开发，把算法与 AI 做成真实产品\n近期作品：xpilot.one（X 实时热榜与自动运营插件）\n日常拆解增长机制、AI 工作流与 0→1 实战', loc: '北京 / 远程', link: 'xpilot.one' },
        ai: { name: '林深 · AI 工作流', handle: 'linshen_ai', bio: '每天实测 1 个能落地的 AI 工作流\n不搬运新闻，只发跑通的开源项目与提效方法\n免费提示词与工具箱 ↓', loc: '上海', link: 'xpilot.one/tools/' },
        growth: { name: '阿川说 X 增长', handle: 'achuan_x', bio: '专注 X（Twitter）内容拆解与蓝 V 创作者增长\n每周更新低粉爆款复盘与高转化写作模板\n合作联系私信或看主页链接', loc: '深圳', link: 'xpilot.one' },
        invest: { name: '陈明 · 科技与美股观察', handle: 'chenming_cap', bio: '前 TMT 行业研究员，追踪 AI 基础设施与 SaaS 财报\n用数据和一手调研记录长期投资笔记\n非投资建议，欢迎理性交流', loc: '香港', link: 'xpilot.one' },
      }
      : {
        indie: { name: 'Leo | Indie Builder', handle: 'sorry2sea', bio: 'Building practical AI tools in public\nCreator of xpilot.one (Live X trends & growth copilot)\nSharing growth breakdowns, shipping logs & 0→1 lessons', loc: 'Remote', link: 'xpilot.one' },
        ai: { name: 'Maya · AI Workflows', handle: 'maya_workflows', bio: 'Testing one practical AI workflow every day\nNo hype recaps — only real setups, prompts & benchmarks\nFree tools & templates below ↓', loc: 'San Francisco', link: 'xpilot.one/en/tools/' },
        growth: { name: 'Sam · X Growth Notes', handle: 'sam_xgrowth', bio: 'Studying viral hooks, small-account breakouts & creator analytics on X\nWeekly teardown threads every Tuesday', loc: 'London', link: 'xpilot.one/en/' },
        invest: { name: 'Alex · Tech & SaaS Data', handle: 'alex_techdata', bio: 'Tracking AI infrastructure, developer tools & public SaaS earnings\nPrimary research and clean charts — not financial advice', loc: 'New York', link: 'xpilot.one/en/' },
      };

    function render() {
      const name = (nameIn.value || '').trim() || (isZh ? '你的昵称' : 'Your Name');
      const handle = (handleIn.value || '').trim().replace(/^@+/, '') || 'handle';
      const bio = textIn.value || '';
      const len = [...bio].length;
      if (pvName) pvName.textContent = name;
      if (pvHandle) pvHandle.textContent = '@' + handle;
      if (pvBadge) pvBadge.hidden = verifiedIn ? !verifiedIn.checked : false;
      if (pvText) pvText.textContent = bio || (isZh ? '在这里输入你的个人简介，预览真实 X 主页效果。' : 'Type your bio to preview how it looks on X.');
      if (pvLoc) {
        const l = (locIn.value || '').trim();
        pvLoc.textContent = l;
        pvLoc.hidden = !l;
      }
      if (pvLink) {
        const u = (linkIn.value || '').trim();
        pvLink.textContent = u;
        pvLink.hidden = !u;
      }
      if (pvAvatar && !pvAvatar.dataset.customImg) {
        pvAvatar.textContent = [...name][0] || 'X';
      }
      if (countEl) {
        countEl.textContent = `${len} / 160`;
        countEl.classList.toggle('is-over', len > 160);
      }
    }

    [nameIn, handleIn, textIn, locIn, linkIn, verifiedIn].forEach((el) => {
      if (el) el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', render);
    });

    rootEl.querySelectorAll('[data-bio-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = TEMPLATES[btn.dataset.bioTpl];
        if (!tpl) return;
        nameIn.value = tpl.name;
        handleIn.value = tpl.handle;
        textIn.value = tpl.bio;
        locIn.value = tpl.loc;
        linkIn.value = tpl.link;
        render();
      });
    });

    rootEl.querySelectorAll('[data-banner-bg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (pvBanner) pvBanner.style.background = btn.dataset.bannerBg;
        rootEl.querySelectorAll('[data-banner-bg]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });

    if (avatarIn) {
      avatarIn.addEventListener('change', () => {
        const file = avatarIn.files && avatarIn.files[0];
        if (!file || !/^image\//.test(file.type)) return;
        const reader = new FileReader();
        reader.onload = () => {
          if (pvAvatar && typeof reader.result === 'string') {
            pvAvatar.dataset.customImg = '1';
            pvAvatar.style.backgroundImage = `url(${reader.result})`;
            pvAvatar.style.backgroundSize = 'cover';
            pvAvatar.style.backgroundPosition = 'center';
            pvAvatar.textContent = '';
          }
        };
        reader.readAsDataURL(file);
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => copyText(textIn.value, copyBtn, isZh ? '已复制简介 ✓' : 'Bio copied ✓'));
    }

    render();
  }

  function initTopicCards() {
    const rootEl = document.getElementById('topic-cards-root');
    if (!rootEl) return;
    const isZh = /^zh/i.test(document.documentElement.lang || '');
    const deck = TOPIC_DECK[isZh ? 'zh' : 'en'];
    const grid = document.getElementById('tc-grid');
    const nicheSel = document.getElementById('tc-niche');
    const angleSel = document.getElementById('tc-angle');
    const shuffleBtn = document.getElementById('tc-shuffle');

    const NICHE_LABELS = isZh
      ? { ai: 'AI 实战', indie: '独立开发', growth: 'X 增长', tech: '科技效率', biz: '商业变现', review: '公开复盘' }
      : { ai: 'AI Workflows', indie: 'Indie Dev', growth: 'X Growth', tech: 'Tech & Tools', biz: 'Business', review: 'Build in Public' };
    const ANGLE_LABELS = isZh
      ? { case: '实操复盘', contrarian: '反常识视角', data: '数据拆解', list: '清单盘点', trend: '热点借势' }
      : { case: 'Case Study', contrarian: 'Contrarian', data: 'Data Teardown', list: 'Curated List', trend: 'Trend Take' };

    let order = deck.slice();

    function render() {
      const n = nicheSel ? nicheSel.value : 'all';
      const a = angleSel ? angleSel.value : 'all';
      const items = order.filter(item => (n === 'all' || item.niche === n) && (a === 'all' || item.angle === a));
      grid.textContent = '';
      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'xb-empty';
        empty.textContent = isZh ? '当前组合暂无卡片，切回「全部」试试。' : 'No cards match this filter. Try All.';
        grid.appendChild(empty);
        return;
      }
      items.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'tc-card';

        const meta = document.createElement('div');
        meta.className = 'tc-meta';
        meta.textContent = `${NICHE_LABELS[item.niche] || item.niche} · ${ANGLE_LABELS[item.angle] || item.angle}`;

        const h3 = document.createElement('h3');
        h3.textContent = item.title;

        const hook = document.createElement('p');
        hook.className = 'tc-hook';
        hook.textContent = item.hook;

        const pre = document.createElement('pre');
        pre.className = 'tc-outline';
        pre.textContent = item.outline;

        const actions = document.createElement('div');
        actions.className = 'tc-actions';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tc-copy';
        btn.textContent = isZh ? '复制开篇与提纲' : 'Copy hook & outline';
        btn.addEventListener('click', () => {
          copyText(`${item.hook}\n\n${item.outline}`, btn, isZh ? '已复制 ✓' : 'Copied ✓');
        });
        actions.appendChild(btn);

        card.append(meta, h3, hook, pre, actions);
        grid.appendChild(card);
      });
    }

    if (nicheSel) nicheSel.addEventListener('change', render);
    if (angleSel) angleSel.addEventListener('change', render);
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        order = order.slice().sort(() => Math.random() - 0.5);
        render();
      });
    }
    render();
  }

  function initToolsDirectory() {
    const rootEl = document.getElementById('tools-dir-root');
    if (!rootEl) return;
    const catBtns = Array.from(rootEl.querySelectorAll('[data-dir-cat]'));
    const searchIn = document.getElementById('tools-dir-search');
    const cards = Array.from(rootEl.querySelectorAll('[data-tool-card]'));
    const countEl = document.getElementById('tools-dir-count');
    let activeCat = 'all';

    function apply() {
      const q = (searchIn ? searchIn.value : '').trim().toLowerCase();
      let shown = 0;
      cards.forEach((card) => {
        const cat = card.dataset.cat || '';
        const hay = (card.dataset.hay || '').toLowerCase();
        const match = (activeCat === 'all' || cat === activeCat) && (!q || hay.includes(q));
        card.hidden = !match;
        if (match) shown++;
      });
      if (countEl) countEl.textContent = String(shown);
    }

    catBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.dirCat || 'all';
        catBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        apply();
      });
    });
    if (searchIn) searchIn.addEventListener('input', apply);
    apply();
  }

  if (typeof document !== 'undefined') {
    const boot = () => {
      initWatermarkCleaner();
      initBioStudio();
      initTopicCards();
      initToolsDirectory();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  const exported = { cleanAiWatermark, TOPIC_DECK };
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
  else root.XPilotExtraTools = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window);
