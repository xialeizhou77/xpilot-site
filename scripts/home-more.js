'use strict';

const { esc, cwsUrl, waffoUrl } = require('./seo-shared');

const symbols = {
  arrow: 'M5 19 19 5M6 5h13v13',
  zoom: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0ZM16 16l5 5',
  post: 'M4 6h16M4 11h10M4 16h6m4 1 2.5 2.5L22 14',
  payout: 'M4 4v16h17M8 16v-5m5 5V6m5 10V9',
  finder: 'M3 17l6-6 4 4 8-9m-7 0h7v7',
  creator: 'M5 20v-1a7 5 0 0 1 14 0v1M16 7.5a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  compare: 'M3 7h17l-4-4m5 14H4l4 4',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
}

function renderWalkthrough(zh) {
  const title = zh ? '从选题到复盘' : 'From discovery to results';
  const chapters = zh ? [
    ['热点捕捉', '查看每小时曝光量，在热门话题中挑选选题。'],
    ['博主拆解', '回看博主近 7 天或 30 天的高曝光原创帖，分析选题和表达方式。'],
    ['分身写稿', '让写作分身按你的风格起草多篇帖子，再逐篇编辑。'],
    ['智能排期', '选择发布时间段，确认后加入 X 原生排期。'],
    ['互动巡检', '跟踪最多 20 个关键词，检查评论和回复草稿，确认后发送。'],
    ['涨粉复盘', '对照帖子曝光和涨粉趋势，找出带来关注的内容。'],
  ] : [
    ['Find trends', 'Track views per hour and pick a topic while it is taking off.'],
    ['Study creators', 'Explore a creator’s top original posts from the last 7 or 30 days to study their style.'],
    ['Draft posts', 'Draft several posts in your own voice and edit them one by one.'],
    ['Schedule', 'Choose a time window and confirm to add posts to X’s native scheduler.'],
    ['Engage', 'Monitor up to 20 keywords, review comments and approve replies before sending.'],
    ['Track growth', 'Compare impressions and follower changes to find out which posts brought people in.'],
  ];
  const play = zh ? '播放' : 'Play';
  const expand = zh ? '放大播放' : 'Enlarge player';
  const labels = chapters.map(([name, description], i) => `
              <button type="button" data-chapter="${i}" aria-pressed="${i === 0}" aria-controls="xm-screen" aria-description="${esc(description)}">
                <span class="xm-index" aria-hidden="true">0${i + 1}</span>${esc(name)}
              </button>`).join('');

  return `
    <section id="engine" class="xm-section xm-walk" aria-labelledby="xm-tour-title">
      <div class="xm-film-title">
        <h2 id="xm-tour-title">${title}</h2>
        <span>${zh ? '产品演示' : 'Product tour'}<time datetime="PT48S">00:48</time></span>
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
          <div class="xm-chapters" role="group" aria-label="${zh ? '宣传片章节' : 'Film chapters'}">${labels}
          </div>
        </div>
      </div>
      <dialog id="reel" class="xm-reel" closedby="any" aria-label="XPilot · ${title}"></dialog>
    </section>`;
}

function renderResources(zh, base) {
  const tools = [
    ['search', '/tools/x-search-builder/', 'X 高级搜索生成器', 'X search builder', '按互动量、日期和语言筛选帖子', 'Find posts by engagement, date and language'],
    ['post', '/tools/x-post-checker/', '发帖前体检', 'Post checker', '检查字数、折叠位置和外链', 'Check weighted length, truncation and links'],
    ['payout', '/tools/x-payout-calculator/', 'X 收益计算器', 'X payout calculator', '估算分成收入，查看离门槛还有多远', 'Estimate payouts and track eligibility'],
  ];
  const guides = [
    ['finder', '/features/x-trend-finder/', '热点挖掘指南', 'Trend discovery guide', '用普通 X 账号发现正在升温的话题', 'Find rising posts with a free X account'],
    ['creator', '/vs/twemex/', 'XPilot 与 Twemex', 'XPilot vs. Twemex', '对比两款侧栏工具的博主分析功能', 'Compare creator insights in the X sidebar'],
    ['compare', '/vs/typefully-tweethunter/', 'Typefully 与 Tweet Hunter', 'Typefully and Tweet Hunter', '与 XPilot 对比写稿、排期和价格', 'Compare writing, scheduling and pricing with XPilot'],
  ];
  const list = links => links.map(([key, path, title, englishTitle, desc, englishDesc]) => `
          <a class="xm-link" href="${base}${path}">
            ${icon(key)}
            <span>${esc(zh ? title : englishTitle)}<small>${esc(zh ? desc : englishDesc)}</small></span>
            ${icon('arrow')}
          </a>`).join('');
  return `
    <section id="tools-hub" class="xm-section xm-resources" aria-label="${zh ? '免费工具与指南' : 'Free tools and guides'}">
      <div>
        <h2 id="xm-tools-title">${zh ? '免费工具' : 'Free tools'}</h2>
        ${list(tools)}
      </div>
      <div>
        <h2>${zh ? '指南与对比' : 'Guides and comparisons'}</h2>
        ${list(guides)}
      </div>
    </section>`;
}

function renderPasses(zh, base) {
  const plans = [
    ['month', '月卡', '1 month', '¥29.90', '$4.49'],
    ['quarter', '季卡', '3 months', '¥84.50', '$12.49'],
    ['year', '年卡', '1 year', '¥299', '$44.90'],
  ];
  const install = esc(cwsUrl(zh ? 'home_trial_zh' : 'home_trial_en'));
  return `
    <section id="pricing" class="xm-section xm-split" aria-labelledby="xm-price-title">
      <div class="xm-offer">
        <h2 id="xm-price-title">${zh ? '免费试用 7 天' : 'Try it free for 7 days'}</h2>
        <p>${zh ? '装好插件，打开 X，就能试用全部 Pro 功能。无需注册或绑卡，到期不扣费。' : 'Install XPilot and open X to try every Pro feature. No sign-up, card or automatic charge.'}</p>
        <a href="${install}" class="xm-install">${zh ? '添加至 Chrome' : 'Add to Chrome'}${icon('arrow')}</a>
        <p class="xm-note">${zh
          ? '到期后仍可免费使用本地发帖体检。普通 X 账号可预览热榜前 3 条，蓝 V 账号保留基础数据看板。'
          : 'Local draft checks stay free. Free X accounts keep the top three trend previews. Premium accounts keep basic analytics.'}</p>
      </div>
      <div class="rates xm-passes">
        <h3>XPilot Pro</h3>
        <p>${zh ? '一次付清，不自动续费。最多可在 3 个 Chrome 配置文件间共享额度。' : 'Pay once, with no auto-renewal. Share your allowance across up to three Chrome profiles.'}</p>
        <div class="tiers">
          ${plans.map(([plan, name, duration, cny, usd]) => `
            <article>
              <h3>${zh ? name : duration}</h3>
              <div class="cost"><b>${zh ? cny : usd}</b></div>
              <a class="tier-btn" data-plan="${plan}" target="_blank" rel="noopener noreferrer" href="${esc(waffoUrl(plan, zh ? 'CNY' : 'USD'))}" aria-label="${zh ? '购买 Pro ' + name : 'Buy Pro for ' + duration}">${zh ? '购买' : 'Buy'}${icon('arrow')}</a>
            </article>`).join('')}
        </div>
        <p class="xm-note">${zh
          ? '试用和 Pro 均含每天 100 次 AI 文本请求、每月 20 张配图额度。用内置 X Grok 写稿不另收费。配图需自备密钥，服务商另行计费。'
          : 'Trial and Pro allow 100 AI text requests a day and 20 images a month. Drafting with built-in X Grok costs no extra. Images require your own API key and provider fees apply.'}</p>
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
  return `${renderWalkthrough(zh)}
    ${renderResources(zh, base)}
    ${renderPasses(zh, base)}
    <section id="faq" class="xm-section xm-split" aria-labelledby="xm-faq-title">
      <h2 id="xm-faq-title">${zh ? '常见问题' : 'Frequently asked questions'}</h2>
      <div class="xm-answers">${faqs.map(([q, a]) => `
        <details>
          <summary>${esc(q)}</summary>
          <p>${esc(a)}</p>
        </details>`).join('')}
      </div>
    </section>`;
};
