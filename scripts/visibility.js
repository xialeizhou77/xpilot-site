'use strict';

module.exports = function renderVisibility(lang) {
  const t = (zh, en) => lang === 'zh' ? zh : en;
  return `<section id="visibility" aria-labelledby="xv-title">
          <div class="xv-intro">
            <svg class="xv-radar" viewBox="0 0 144 112" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="xv-sweep" x1="0" y1="0" x2="1" y2=".35">
                  <stop stop-color="#87e7ff" stop-opacity="0"/><stop offset="1" stop-color="#7df3ff" stop-opacity=".67"/>
                </linearGradient>
              </defs>
              <g transform="translate(85 52)">
                <g stroke="#b9e7ff" stroke-opacity=".34">
                  <circle r="17"/><circle r="32"/><circle r="47"/><circle r="62"/>
                  <path d="M-66 0H66M0-66V66" stroke-dasharray="3 4"/>
                </g>
                <path d="M0 0l-28-55a62 62 0 0 1 76 16Z" fill="url(#xv-sweep)"/>
                <path d="m0 0 48-39" stroke="#9ff" stroke-width="1.5"/>
                <g fill="#bcffff"><circle r="3"/><circle cx="18" cy="-21" r="3"/><circle cx="-37" cy="12" r="2.5"/><circle cx="38" cy="20" r="2"/></g>
                <circle cx="18" cy="-21" r="7" stroke="#9ff" stroke-opacity=".65"/>
              </g>
            </svg>
            <div class="xv-copy">
              <div class="xv-heading-row">
                <h2 id="xv-title">${t('X 账号限流检测', 'X shadowban check')}</h2>
                <button type="button" id="xv-how" aria-expanded="false" aria-controls="xv-explain" aria-label="${t('检测原理','How it works')}" title="${t('检测原理','How it works')}">
                  <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                    <circle cx="10" cy="10" r="8.4"/><path d="M7.6 7.6a2.4 2.4 0 1 1 3.7 2c-.9.6-1.3 1-1.3 2M10 14v.15"/>
                  </svg>
                </button>
              </div>
              <p>${t('查看公开帖子和回复的可见性', 'Check public posts and replies')}</p>
            </div>
            <form id="xv-form" autocomplete="off" novalidate>
              <label class="xv-field">
                <span id="xv-prefix" aria-hidden="true">@</span>
                <input type="text" id="xv-handle" maxlength="512" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"
                  aria-label="${t('X 用户名或主页链接', 'X username or profile URL')}" aria-describedby="xv-source xv-info"
                  placeholder="${t('用户名或主页链接', 'Handle or X link')}">
              </label>
              <button type="submit">${t('检测', 'Check')}</button>
            </form>
            <div class="xv-method" id="xv-source">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>
              ${t('免费检测 · 无需登录或安装插件', 'Free · No sign-in or extension needed')}
            </div>
          </div>
          <div id="xv-explain" hidden>
            <h3>${t('XPilot 如何检测？','How does XPilot check visibility?')}</h3>
            <ol>
              <li>${t('按用户名核实公开主页，读取近 7 天的原创帖和给其他人的回复。','Resolve the public profile and sample originals and replies to others from the past week.')}</li>
              <li>${t('逐条核对帖子和回复的链接、作者和 ID。','Check the author and ID on individual post and reply pages.')}</li>
              <li>${t('回到原帖，按最新和点赞两种排序查找同一条回复。对话没读完就不判定隐藏。','Look for the same reply in the parent conversation by recency and likes. An incomplete view cannot prove a reply is hidden.')}</li>
            </ol>
            <p>${t('当前数据源不提供 X 搜索、下拉建议或默认推荐排序。这些项目暂时无法判断。公开可见性无法证明 X 是否处罚过账号。结果缓存 10 分钟。','Search, autocomplete and X’s default ranking are currently unavailable. Public visibility cannot establish enforcement. Results are cached for 10 minutes.')}</p>
          </div>
          <p id="xv-info" role="status" aria-atomic="true"></p>
          <div id="xv-result" hidden>
            <div id="xv-details">
              <div class="xv-summary">
                <div class="xv-mark" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg></div>
                <div><h3 id="xv-user"></h3><p id="xv-verdict"></p></div>
              </div>
              <ul class="xv-checks"></ul>
              <p class="xv-hint" id="xv-coverage"></p>
              <p id="xv-origin"><time id="xv-time"></time> · ${t('10 分钟内复用结果','10 min cache')}</p>
            </div>
            <div class="xv-actions">
              <a id="xv-profile" target="_blank" rel="noopener noreferrer">${t('在 X 查看主页', 'View X profile')} ↗</a>
              <button type="button" id="xv-close">${t('收起', 'Close')}</button>
            </div>
          </div>
        </section>`;
};
