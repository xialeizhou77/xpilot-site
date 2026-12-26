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
  const title = zh ? '在 X 里怎么用' : 'Using XPilot on X';
  const chapters = zh ? [
    ['每小时浏览量', '在信息流里看帖子发布以来的平均每小时浏览量。'],
    ['作者热门帖', '查看作者过去一周的热门原创和写法。'],
    ['写草稿', '选好话题，用写作分身起草帖子。'],
    ['排期', '核对每篇草稿的发布时间，确认后加入 X 排期。'],
    ['互动巡检', '自动巡检评论和关键词匹配的帖子，审阅草稿后可单条或批量回复。'],
    ['粉丝变化', '比较每天的曝光和净涨粉。'],
  ] : [
    ['Views per hour', 'See average views per hour in your feed.'],
    ['Top posts', 'Read an author’s most viewed posts from the past week.'],
    ['Drafts', 'Choose topics and a writing style, then edit each draft.'],
    ['Schedule', 'Check the time for each post before scheduling on X.'],
    ['Replies', 'Scan comments and keyword matches automatically. Review drafts and send individual or batch replies.'],
    ['Followers', 'Compare daily views and follower changes.'],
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
          <div class="xm-chapters" role="group" aria-label="${zh ? '演示章节' : 'Film chapters'}">${labels}
          </div>
        </div>
      </div>
      <dialog id="reel" class="xm-reel" closedby="any" aria-label="XPilot · ${title}"></dialog>
    </section>`;
}

function renderResources(zh, base) {
  const tools = [
    ['payout', '/tools/x-payout-calculator/', '500K 收益计算器', '500K payout calculator', '估算分成收入，查看 90 天认证曝光进度', 'Estimate payouts and track 90-day eligibility'],
    ['post', '/tools/x-post-checker/', '发帖前检查', 'Post checker', '粘贴草稿，预览前 280 个加权字符与外链', 'Preview 280 weighted chars and external links'],
    ['search', '/tools/x-search-builder/', 'X 高级搜索生成器', 'X search builder', '按互动量、日期和语言筛选帖子', 'Find posts by engagement, date and language'],
    ['post', '/tools/ai-watermark-cleaner/', '去除 AI 水印', 'AI watermark cleaner', '一键清除零宽字符、窄空格与隐藏排版水印', 'Strip invisible zero-width chars & hidden watermarks'],
    ['creator', '/tools/x-bio-studio/', '个人简介画布', 'X bio studio', '所见即所得预览主页 Bio、160 字计数与模板', 'Preview your X profile card, 160-char bio & templates'],
    ['finder', '/tools/x-topic-cards/', '选题灵感卡', 'Topic inspiration cards', '按赛道与钩子角度一键抽取高互动选题提纲', 'Draw proven post hooks and outlines by niche'],
  ];
  const guides = [
    ['search', '/tools/', 'X 精选插件与运营工具导航（38 款）', 'Curated X extensions & tools directory (38)', '一站筛选浏览器插件、写作发布、数据分析与配图工具', 'Browse extensions, writing, analytics & design tools'],
    ['finder', '/features/x-trend-finder/', '热点指南', 'Trend discovery guide', '怎么看每小时浏览量和 7 天榜', 'Read views per hour and find an author’s top posts'],
    ['creator', '/vs/twemex/', 'XPilot 与 Twemex', 'XPilot vs. Twemex', '对比两款侧栏工具的博主分析功能', 'Compare creator insights in the X sidebar'],
    ['compare', '/vs/typefully-tweethunter/', 'Tweet Hunter 迁移与 Typefully', 'Tweet Hunter Migration & Typefully', '2027-01-31 关停前备份清单，对比 XPilot 与 Typefully', 'Pre-shutdown backup checklist and Typefully comparison'],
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
          ${plans.map(([plan, name, duration, cny, usd]) => `
            <article>
              <h3>${zh ? name : duration}</h3>
              <div class="cost"><b>${zh ? cny : usd}</b></div>
              <a class="tier-btn" data-plan="${plan}" target="_blank" rel="noopener noreferrer" href="${esc(waffoUrl(plan, zh ? 'CNY' : 'USD'))}" aria-label="${zh ? '购买 Pro ' + name : 'Buy Pro for ' + duration}">${zh ? '购买' : 'Buy'}${icon('arrow')}</a>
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
  return `${renderWalkthrough(zh)}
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
