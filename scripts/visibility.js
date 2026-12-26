'use strict';

module.exports = function renderVisibility(lang) {
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const cloud = process.env.XPILOT_VISIBILITY_API === 'https://visibility.xpilot.one/check';
  const checks = [
    t('搜索建议', 'Search suggestions'),
    t('帖子搜索', 'Post search'),
    t('回复可见性', 'Reply visibility'),
    t('回复排序', 'Reply ranking'),
  ];
  return `<section id="visibility"${cloud ? ' data-cloud="true"' : ''} aria-labelledby="xv-title">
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
              <p>${t('查看搜索和回复是否受限', 'Check search and reply visibility')}</p>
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
            <div class="xv-method">
              <span id="xv-source">${cloud ? t('XPilot · 云端采样', 'XPilot · Cloud scan') : t('自动检测需 XPilot 扩展', 'Auto checks need XPilot')}</span>
              <button id="xv-guide" type="button">${t('手动核对', 'Check manually')}</button>
            </div>
          </div>
          <div id="xv-explain" hidden>
            <h3>${t('XPilot 如何检测？','How does XPilot check visibility?')}</h3>
            <ol>
              <li>${t('输入完整用户名，检查 X 的下拉建议中有没有该账号。','Check the suggestions for an exact username match.')}</li>
              <li>${t('按 ID 比对近 7 天的原创帖和最新搜索结果。只有覆盖采样时段，且至少 2 条发布满 15 分钟的帖子均未命中，才标记搜索异常。','Match original post IDs from the past week against Latest search. A miss requires full coverage and at least two posts older than 15 minutes with no matches.')}</li>
              <li>${t('回到别人发的原帖查找回复。只有原帖允许所有人回复、两种排序和折叠区都已查完，才会标记疑似隐藏。','Look for the reply under its parent. A missing reply only counts after checking both complete views and folded groups on an unrestricted post.')}</li>
              <li>${t('对照同一条回复在默认和最新排序中的位置。默认折叠或仅最新排序可见，单独标记排序异常。','Compare the same reply in both orders. Flag replies folded in the default view or visible only by recency separately.')}</li>
            </ol>
            <p>${t('可见度按已核实项目的通过比例计算。缺少证据的项目不计分。不同账号看到的结果可能不同，无法据此确认 X 是否处罚了账号。','The score is the percentage of verified checks that passed. Unknowns are excluded. Results may vary by viewer and cannot confirm enforcement by X.')}</p>
          </div>
          <p id="xv-info" role="status" aria-atomic="true"></p>
          <div id="xv-result" hidden>
            <div id="xv-details">
              <div class="xv-summary">
                <div id="xv-meter"><span>${t('可见度', 'Visibility')}</span><strong id="xv-score"></strong></div>
                <div>
                  <h3 id="xv-user"></h3>
                  <p id="xv-verdict"></p>
                  <time id="xv-time"></time>
                </div>
              </div>
              <p id="xv-origin"></p>
              <ul class="xv-checks">
                ${checks.map(label => `<li><span>${label}</span><strong></strong><p></p><button type="button" hidden></button></li>`).join('\n                ')}
              </ul>
              <p class="xv-hint">${t('只统计有证据的项目。分数是可见项的占比，不能确认 X 的处罚或原因。', 'Only observed checks count. The score shows the share that passed. Only X can confirm enforcement.')}</p>
            </div>
            <div class="xv-actions">
              <button type="button" id="xv-recheck">${t('重新检测', 'Run again')}</button>
              <button type="button" id="xv-edit">${t('手动核对', 'Manual check')}</button>
              <button type="button" id="xv-close">${t('收起', 'Close')}</button>
            </div>
          </div>
          <dialog id="xv-dialog" aria-labelledby="xv-heading">
            <header>
              <div>
                <h2 id="xv-heading">${t('手动核对可见性', 'Manual visibility check')}</h2>
                <p id="xv-target"></p>
              </div>
              <button id="xv-dismiss" type="button" aria-label="${t('关闭','Close')}">×</button>
            </header>
            <div class="xv-body">
              <p id="xv-notice" hidden></p>
              <p>${t('用另一个 X 账号观察。只填能确认的部分，链接和记录只在本页计算。','Use a different X account. Skip anything you cannot verify. All manual entries stay on this page.')}</p>
              <label class="xv-tick"><input type="checkbox" id="xv-independent">${t('我已用另一个账号确认该主页公开可见','I confirmed the profile is public from another account')}</label>
              <fieldset>
                <legend>${t('1　搜索建议','1　Search suggestions')}</legend>
                <button type="button" data-xv-link="explore">${t('打开 X 搜索','Open X search')} ↗</button>
                <label>${t('在搜索框输入完整用户名，查看下拉候选','Type the full handle and check the suggestions')}
                  <select id="xv-suggestion">
                    <option value="">${t('未核对或没有候选','Not checked or no suggestions')}</option>
                    <option value="yes">${t('有这个账号','Exact account shown')}</option>
                    <option value="no">${t('有其他账号，唯独没有它','Other accounts shown, this one missing')}</option>
                  </select>
                </label>
              </fieldset>
              <fieldset>
                <legend>${t('2　帖子搜索','2　Post search')}</legend>
                <button type="button" data-xv-link="profile">${t('查看主页','Profile')} ↗</button>
                <button type="button" data-xv-link="search">${t('查看最新搜索结果','Latest results')} ↗</button>
                <label>${t('主页近 7 天的原创帖链接，每行一条','Original posts from the last 7 days, one URL per line')}
                  <textarea id="xv-posts" maxlength="3000" rows="2" placeholder="https://x.com/…/status/…" spellcheck="false"></textarea>
                </label>
                <label>${t('在搜索结果里找到的帖子链接','Post URLs you found in search')}
                  <textarea id="xv-matches" maxlength="3000" rows="2" placeholder="https://x.com/…/status/…" spellcheck="false"></textarea>
                </label>
                <label class="xv-tick"><input id="xv-exhausted" type="checkbox">${t('搜索结果已覆盖采样时段，已记录所有命中','I checked the full time range and recorded every match')}</label>
              </fieldset>
              <fieldset>
                <legend>${t('3　回复隐藏与降权','3　Reply visibility and ranking')}</legend>
                <button type="button" data-xv-link="replies">${t('查看最近回复','Recent replies')} ↗</button>
                <label>${t('该账号近 7 天给别人的回复链接','Link to a reply to someone else in the past 7 days')}
                  <input id="xv-reply" type="url" placeholder="https://x.com/…/status/…" maxlength="512">
                </label>
                <label>${t('该回复直接回应的原帖链接','Link to the post it directly replies to')}
                  <input id="xv-parent" type="url" placeholder="https://x.com/…/status/…" maxlength="512">
                </label>
                <p>${t('打开原帖，分别切换两种排序。没有翻到底或未展开折叠组时，不能确认缺失。','Open the parent post in both orders. Only mark a reply absent after checking every page and folded group.')}</p>
                <div class="xv-orders">
                  ${['normal','latest'].map((id,i) => `<label>${i ? t('最新排序','Newest') : t('默认排序','Most relevant')}
                    <select id="xv-${id}">
                      <option value="">${t('无法确认','Unsure')}</option>
                      <option value="shown">${t('直接可见','Visible')}</option>
                      <option value="folded">${t('折叠区可见','Folded')}</option>
                      <option value="absent">${t('查完仍未见','Absent after full check')}</option>
                    </select>
                  </label>`).join('')}
                </div>
                <label class="xv-tick"><input type="checkbox" id="xv-unrestricted">${t('确认原帖允许所有人回复','The parent post allows everyone to reply')}</label>
              </fieldset>
            </div>
            <div class="xv-end">
              <p role="alert" id="xv-error"></p>
              <button type="button" id="xv-calculate">${t('生成核对结果', 'View results')}</button>
            </div>
          </dialog>
        </section>`;
};
