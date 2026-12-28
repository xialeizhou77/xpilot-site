'use strict';

const { esc, cwsUrl, waffoUrl, passes } = require('./seo-shared');

const symbols = {
  arrow: 'M5 19 19 5M6 5h13v13',
  zoom: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  finder: 'M3 17l6-6 4 4 8-9m-7 0h7v7',
  creator: 'M5 20v-1a7 5 0 0 1 14 0v1M16 7.5a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  compare: 'M3 7h17l-4-4m5 14H4l4 4',
  spark: 'M12 3l2.3 5.7L20 11l-5.7 2.3L12 19l-2.3-5.7L4 11l5.7-2.3Z',
  shield: 'M12 3 4 6.5v5.3c0 4.8 3.4 8.8 8 10.2 4.6-1.4 8-5.4 8-10.2V6.5Z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
}

function renderWorkflow(zh, base) {
  const steps = zh ? [
    ['01', '发现起量信号', '免蓝 V 刷 24h 热榜，或在 X 信息流看每小时曝光流速（如 12.4K/h），第一时间锁定破圈选题。', `${base}/boards/speed/`, '看 24h 飙升榜'],
    ['02', '拆解博主代表作', '点帖子旁「7天榜」按浏览量排该博主近一周原创，或在分身写稿页查看近 30 天曝光前 10。', `${base}/features/top-tweets-by-user/`, '查博主热门原创'],
    ['03', '去 AI 味分身拟稿', '复用爆款开头钩子与 3 行写作分身卡，调用内置免费 X Grok 或自有 API 批量生成多角度草稿。', `${base}/tools/x-viral-hooks/`, '打开爆款钩子库'],
    ['04', '体检并入原生排期', '按 Option+P 离线核对 280 加权字数与外链，逐条确认时间后写入 X 原生定时队列。', `${base}/tools/x-post-checker/`, '试推文字数体检'],
  ] : [
    ['01', 'Catch early velocity', 'Spot posts surging in views per hour (e.g. 12.4K/h) across seven live boards or right inside your X feed—no X Premium required.', `${base}/boards/speed/`, 'Browse 24h speed'],
    ['02', 'Rank creator winners', 'Click “7d top” beside any post to rank that creator’s weekly originals by views, or inspect their 30-day top 10 in the workspace.', `${base}/features/top-tweets-by-user/`, 'Lookup creator tops'],
    ['03', 'Draft in your voice', 'Pair proven opening hooks with a 3-line persona card, then draft with built-in X Grok ($0 extra model fee) or your own API key.', `${base}/tools/x-viral-hooks/`, 'Open hook & voice lab'],
    ['04', 'Audit & native queue', 'Press Option+P to check 280 weighted chars and t.co links offline, then review timing before adding to X’s native scheduler.', `${base}/tools/x-post-checker/`, 'Try post pre-flight'],
  ];
  return `
    <section id="workflow" class="xm-section xm-workflow" aria-labelledby="xm-wf-title">
      <div class="xm-resources-head">
        <h2 id="xm-wf-title">${zh ? '从发现热点到排期发布，四步闭环' : 'From early signal to scheduled post in four steps'}</h2>
        <a href="${base}/changelog/">${zh ? '查看 v1.3.29 更新与本地安全架构' : 'See v1.3.29 changelog & local-first architecture'}${icon('arrow')}</a>
      </div>
      <ol class="xm-wf-grid">
        ${steps.map(([num, h3, desc, href, cta]) => `<li class="xm-wf-card">
          <span class="xm-wf-num">${num}</span>
          <h3>${esc(h3)}</h3>
          <p>${esc(desc)}</p>
          <a href="${href}">${esc(cta)} →</a>
        </li>`).join('\n        ')}
      </ol>
    </section>`;
}

function renderWalkthrough(zh) {
  const title = zh ? 'XPilot 使用演示' : 'XPilot product tour';
  const chapters = zh ? [
    ['每小时浏览量', '看一条推文的浏览量涨得有多快'],
    ['作者热门帖', '找出作者过去一周最受欢迎的原创'],
    ['写草稿', '挑选话题，用写作分身起草帖子'],
    ['排期', '核对发布时间，确认后加入 X 排期'],
    ['互动巡检', '自动巡检评论，审阅后单条或批量回复'],
    ['粉丝变化', '比较每天的曝光和净涨粉'],
  ] : [
    ['Views per hour', 'Spot fast-growing posts in your feed'],
    ['Top posts', 'Find a creator’s top posts this week'],
    ['Drafts', 'Pick topics and draft in your own style'],
    ['Schedule', 'Review the timing before scheduling'],
    ['Replies', 'Review drafts and send batch replies'],
    ['Followers', 'Compare daily views and new followers'],
  ];
  const play = zh ? '播放' : 'Play';
  const expand = zh ? '放大播放' : 'Enlarge player';
  const labels = chapters.map(([name, description], i) => `
              <button type="button" data-chapter="${i}" aria-pressed="${i === 0}" aria-controls="xm-screen" aria-description="${esc(description)}">
                <span class="xm-index" aria-hidden="true">0:${String(i * 8).padStart(2, '0')}</span>
                <span>${esc(name)}<small aria-hidden="true">${esc(description)}</small></span>
              </button>`).join('');

  return `
    <section id="engine" class="xm-section xm-walk" aria-labelledby="xm-tour-title">
      <div class="xm-film-title">
        <h2 id="xm-tour-title">${title}</h2>
        <span>${zh ? '6 个章节' : '6 chapters'}<time datetime="PT48S">00:48</time></span>
      </div>
      <div class="xm-slot">
        <span class="xm-anchor" id="autopilot" aria-hidden="true"></span>
        <span class="xm-anchor" id="capabilities" aria-hidden="true"></span>
        <div id="xm-player" class="xm-player" role="group" aria-label="${title}">
          <div class="xm-cinema">
            <button type="button" id="xm-screen" aria-label="${play}" aria-keyshortcuts="K">
              <span class="xm-graphic" aria-hidden="true"></span>
            </button>
            <div class="xm-controls">
              <button type="button" class="xm-play" aria-label="${play}" title="${play}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                  <path class="xm-start" d="M6 3.6a1 1 0 0 1 1.5-.85l13 8.4a1 1 0 0 1 0 1.7l-13 8.4A1 1 0 0 1 6 20.4z"/>
                  <path class="xm-stop" d="M5 4h5v16H5zm9 0h5v16h-5z"/>
                </svg>
              </button>
              <span class="xm-clock" aria-hidden="true">0:00</span>
              <input class="xm-seek" type="range" min="0" step="0.01" value="0" aria-label="${zh ? '播放进度' : 'Playback position'}">
              <span class="xm-duration" aria-hidden="true"></span>
              <button type="button" class="xm-sound" aria-label="${zh ? '背景音乐' : 'Soundtrack'}" aria-pressed="false" title="${zh ? '开启配乐' : 'Enable music'}">
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 9h4l5-4v14l-5-4H3z"/>
                  <path class="xm-mute" d="M16 10l5 5m0-5-5 5"/>
                  <path class="xm-waves" d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>
                </svg>
              </button>
              <button type="button" class="xm-expand" aria-label="${expand}" title="${expand}" aria-keyshortcuts="F">
                ${icon('zoom')}
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>
              </button>
            </div>
          </div>
          <div class="xm-chapters" role="group" aria-label="${zh ? '演示章节' : 'Film chapters'}">${labels}
          </div>
        </div>
      </div>
      <dialog id="reel" class="xm-reel" closedby="any" aria-label="XPilot · ${title}"></dialog>
    </section>`;
}

function renderResources(zh, base) {
  const guides = [
    ['creator', '/features/top-tweets-by-user/', '查博主热门原创推文', 'Find top posts by user', '按 @用户名匹配跨榜爆款与 7/30 天原创检索', 'Match live ranked posts & 7d/30d original queries'],
    ['spark', '/tools/x-viral-hooks/', 'X 爆款钩子与分身模板库', 'Viral hooks & voice lab', '24 套去 AI 味开头填空与 3 行写作分身生成', '24 hook templates & 3-line writing persona builder'],
    ['finder', '/tools/x-search-builder/', '推特高级搜索生成器', 'X advanced search', '按作者、日期和点赞数找历史推文', 'Find posts by author, date and likes'],
    ['compare', '/tools/x-post-checker/', '推文字数与折叠预览', 'Tweet character counter', '280 加权计数、外链清理与 X 信息流卡片预览', 'Weighted count, links & live X card preview'],
    ['clock', '/tools/x-payout-calculator/', 'X 原创内容奖励计算器', 'X rewards calculator', '测算 90 天 50 万认证曝光达标天数与双周收益', 'Forecast 90-day 500K impressions & 14d payouts'],
    ['creator', '/extension/', 'XPilot 插件安装指南', 'Install XPilot for Chrome', '核对商店 ID，打开侧栏，实测 Option+P 快捷键', 'Verify Store ID, open sidebar & test Option+P'],
    ['finder', '/features/x-trend-finder/', '热点流速对比指南', 'Trend discovery guide', '双帖每小时浏览量计算器与 6 分钟保底算法', 'Two-post views/hr comparator & 7d workflow'],
    ['compare', '/vs/twemex/', 'XPilot 与 Twemex', 'XPilot vs. Twemex', '对比两款侧栏工具的博主代表作与搜索时间窗', 'Compare sidebar creator rankings & time windows'],
    ['shield', '/vs/typefully-tweethunter/', 'Tweet Hunter 迁移指南', 'Migrating from Tweet Hunter', '2027-01-31 停服备份清单与 Typefully 选型对比', 'Pre-shutdown CSV checklist & Typefully comparison'],
  ];
  const list = links => links.map(([key, path, title, englishTitle, desc, englishDesc]) => `
          <a class="xm-link" href="${base}${path}">
            ${icon(key)}
            <span>${esc(zh ? title : englishTitle)}<small>${esc(zh ? desc : englishDesc)}</small></span>
            ${icon('arrow')}
          </a>`).join('');
  return `
    <section id="tools-hub" class="xm-section xm-resources" aria-label="${zh ? '指南与对比' : 'Guides and comparisons'}">
      <div class="xm-resources-head">
        <h2 id="xm-tools-title">${zh ? '指南与对比' : 'Guides and comparisons'}</h2>
        <a href="${base}/tools/">${zh ? '查看全部推特工具' : 'All X tools & extensions'}${icon('arrow')}</a>
      </div>
      <div class="xm-links">${list(guides)}</div>
    </section>`;
}

function renderPasses(zh, base) {
  const plans = passes(zh ? 'zh' : 'en');
  const install = esc(cwsUrl(zh ? 'home_trial_zh' : 'home_trial_en'));
  return `
    <section id="pricing" class="xm-section xm-split" aria-labelledby="xm-price-title">
      <div class="xm-offer">
        <h2 id="xm-price-title">${zh ? '免费试用 7 天' : 'Try it free for 7 days'}</h2>
        <p>${zh ? '装好插件后打开 X，就能试用 Pro。试用期结束时不会扣费。' : 'Install XPilot and open X to try every Pro feature. No sign-up, card or automatic charge.'}</p>
        <a href="${install}" class="xm-install">${zh ? '添加至 Chrome' : 'Add to Chrome'}${icon('arrow')}</a>
        <p class="xm-note">${zh
          ? '试用结束后，发帖检查仍然免费。普通账号可以看热榜前三条，蓝 V 账号可以看基础数据。'
          : 'Local draft checks stay free. Free X accounts keep the top three trend previews. Premium accounts keep basic analytics.'}</p>
      </div>
      <div class="rates xm-passes">
        <h3>XPilot Pro</h3>
        <p>${zh ? '按月、季或年购买，到期不自动续费。最多 3 个 Chrome 配置文件可以共用额度。' : 'Pay once, with no auto-renewal. Share your allowance across up to three Chrome profiles.'}</p>
        <div class="tiers">
          ${plans.map(({plan, label, months, price, monthly}) => `
            <article>
              <h3>${label}${months > 1 ? `<small class="tier-comparison">${monthly}</small>` : ''}</h3>
              <div class="cost"><b>${price}</b></div>
              <a class="tier-btn" data-plan="${plan}" target="_blank" rel="noopener noreferrer" href="${esc(waffoUrl(plan, zh ? 'CNY' : 'USD'))}" aria-label="${zh ? '购买 Pro ' + label : 'Buy Pro for ' + label}">${zh ? '购买' : 'Buy'}${icon('arrow')}</a>
            </article>`).join('')}
        </div>
        <p class="xm-note">${zh
          ? '试用和 Pro 的额度相同，每天可发起 100 次 AI 文本请求，每月最多生成 20 张图。配图需自备密钥，费用由服务商另计。'
          : 'Both the trial and Pro include 100 AI text requests a day and up to 20 images a month. Images require your own API key and incur provider fees.'}</p>
        <div class="xm-policies">
          <a href="${base}/pricing/">${zh ? '查看完整权益' : 'Compare features'}</a>
          <a href="${base}/refund.html">${zh ? '7 天退款政策' : '7-day refund policy'}</a>
          <a href="${base}/terms.html">${zh ? '计费条款' : 'Billing terms'}</a>
        </div>
      </div>
    </section>`;
}

module.exports = function more(lang, faqs) {
  const zh = lang === 'zh';
  const base = zh ? '' : '/en';
  return `${renderWorkflow(zh, base)}
    ${renderWalkthrough(zh)}
    ${renderResources(zh, base)}
    ${renderPasses(zh, base)}
    <section id="faq" class="xm-section xm-split" aria-labelledby="xm-faq-title">
      <div class="xm-help">
        <h2 id="xm-faq-title">${zh ? '常见问题' : 'Questions'}</h2>
        <a href="mailto:xiatiantian0809@gmail.com">${zh ? '给开发者写信' : 'Email the developer'} ${icon('arrow')}</a>
      </div>
      <div class="xm-answers">${faqs.map(([q, a]) => `
        <details>
          <summary>${esc(q)}</summary>
          <p>${esc(a)}</p>
        </details>`).join('')}
      </div>
    </section>`;
};
