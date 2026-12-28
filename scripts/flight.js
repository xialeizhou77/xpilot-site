'use strict';

const { cwsUrl, esc } = require('./seo-shared');

// Each shortcut gets its own two-colour ink stamp.
const marks = {
  discover: '<circle cx="24" cy="24" r="18.5"/><path d="m33 14-5 14-14 6 6-15Z" fill="white"/><path d="m33 14-5 14-8-9Z" fill="currentColor"/><circle cx="24" cy="24" r="2.2" fill="currentColor"/>',
  write: '<rect x="7" y="9" width="31" height="33" rx="6"/><path d="M14 33h12M14 26h4M14 19h6"/><path d="m23 28 1-7 14-15q2-2 4 0l2 2q2 2 0 4L30 27Z" fill="white"/><path d="m35 10 6 6m-17 5 6 6-7 1Z" fill="currentColor"/>',
  insights: '<rect x="6" y="26" width="8" height="15" rx="2"/><rect x="20" y="19" width="8" height="22" rx="2"/><rect x="34" y="13" width="8" height="28" rx="2"/><path fill="none" d="M5 19 16 9l6 4L35 4m-8 0h8l-1 6"/>',
  shuffle: '<rect x="6" y="6" width="36" height="36" rx="9"/><g fill="currentColor"><circle cx="15" cy="15" r="2"/><circle cx="33" cy="33" r="2"/><circle cx="33" cy="15" r="2"/><circle cx="15" cy="33" r="2"/><circle cx="24" cy="24" r="2"/></g>',
};

module.exports = function flight(lang, ico) {
  const zh = lang === 'zh';
  const t = (a,b) => zh ? a : b;
  const base = zh ? '' : '/en';
  const links = [
    ['discover', t('选题库', 'Discover'), t('跨榜搜索与对比', 'Compare trending posts')],
    ['write', t('长帖写作', 'Write'), t('自动分帖与预览', 'Plan a thread')],
    ['insights', t('数据复盘', 'Analytics'), t('分析账号与推文', 'Analyze an account')],
    ['shuffle', t('灵感盲盒', 'Surprise me'), t('随机拆解一条热帖', 'Explore a random hit')],
  ];
  const shortcuts = links.map(([key,title,note]) => {
    const random = key === 'shuffle';
    const start = random ? '<button type="button" id="flight-shuffle" aria-haspopup="dialog" hidden>' : '<a href="'+base+'/studio/#'+key+'">';
    return start + `
      <svg class="flight-icon" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" stroke="currentColor" stroke-width="2.55" stroke-linejoin="round" stroke-linecap="round">${marks[key]}</svg>
      <span><strong>${title}</strong><small>${note}</small></span>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
    ` + (random ? '</button>' : '</a>');
  }).join('\n');
  return `<section class="xb-banner" aria-labelledby="xb-headline">
    <div class="xb-banner-inner">
      <h1 id="xb-headline">${t('捕捉 X 热点，<br>写出<em>爆款推文</em>。', 'Spot X trends.<br>Write your <em>next hit.</em>')}</h1>
      <p class="xb-banner-sub">${t('免费浏览 7 大 X 热榜，看看哪些推文正在起飞。<br>装上 XPilot，在 X 侧栏用 AI 写稿、排期、复盘。', 'Explore seven free X rankings. Add XPilot to your sidebar to draft with AI, schedule posts and track your reach.')}</p>
      <div class="xb-banner-actions">
        <a class="xb-banner-cta" href="${esc(cwsUrl('home_spotlight_' + lang))}">${ico('chrome')}${t('免费添加到 Chrome', 'Add to Chrome')}</a>
        <button id="xb-copy-install" type="button" class="xb-banner-cta" hidden>${ico('copy')}${t('复制安装链接', 'Copy install link')}</button>
        <button id="play-all" type="button" class="xb-banner-demo">${ico('play')}${t('看 48 秒演示', 'Watch demo · 48s')}</button>
      </div>
      <div id="xb-install-hint" role="status" hidden></div>
    </div>
    <div class="flight-art">
      <svg class="flight-trail" viewBox="0 0 220 120" fill="none" aria-hidden="true">
        <path d="M2 101C43 111 95 93 97 57 101-2 41 24 65 63S163 85 218 24" stroke="currentColor" stroke-width="2" stroke-dasharray="6 7" stroke-linecap="round"/>
      </svg>
      <img src="/assets/pilot-cat.webp" width="1659" height="948" alt="${t('戴着飞行镜的小猫骑着纸飞机', 'A cat in aviator goggles flying a paper plane')}" fetchpriority="high">
      <button type="button" id="flight-play" aria-haspopup="dialog" hidden>
        <span><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M8 5h8q4 0 5 6l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2-2h.1"/></svg>${t('爆款猜猜看', 'Guess the hit')}</span>
      </button>
    </div>
  </section>
  <nav class="flight-tools wrap" aria-label="${t('创作快捷入口', 'Creator shortcuts')}">${shortcuts}</nav>`;
};

module.exports.marks = marks;
