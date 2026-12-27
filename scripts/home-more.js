'use strict';

const { esc, cwsUrl, waffoUrl, passes } = require('./seo-shared');

const symbols = {
  arrow: 'M5 19 19 5M6 5h13v13',
  zoom: 'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
  finder: 'M3 17l6-6 4 4 8-9m-7 0h7v7',
  creator: 'M5 20v-1a7 5 0 0 1 14 0v1M16 7.5a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  compare: 'M3 7h17l-4-4m5 14H4l4 4',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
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
    ['finder', '/tools/x-search-builder/', '推特高级搜索', 'X advanced search', '按作者、日期和点赞数找旧帖', 'Find posts by author, date and likes'],
    ['compare', '/tools/x-post-checker/', '推文字数检查', 'Tweet character counter', '查看中英文、表情和链接占用的字数', 'Check text, emoji and links'],
    ['creator', '/extension/', 'XPilot 插件安装指南', 'Install XPilot for Chrome', '核对商店 ID，打开侧栏，试用快捷键', 'Verify the listing and test the sidebar'],
    ['finder', '/features/x-trend-finder/', '热点指南', 'Trend discovery guide', '怎么看每小时浏览量和 7 天榜', 'Read hourly views and creator rankings'],
    ['creator', '/vs/twemex/', 'XPilot 与 Twemex', 'XPilot vs. Twemex', '对比两款侧栏工具的博主分析功能', 'Compare creator analytics on X'],
    ['compare', '/vs/typefully-tweethunter/', 'Tweet Hunter 迁移指南', 'Migrating from Tweet Hunter', '数据备份清单，XPilot 与 Typefully 对比', 'Backups and a Typefully comparison'],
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
