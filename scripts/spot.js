'use strict';

// Short display headings. Keep the more detailed document titles for search
// and sharing. A single pair of brackets indicates the highlighted phrase.
const headings = {
  tools: ['X 插件与[工具目录]', 'X tools &amp; [extensions]'],
  hooks: ['[爆款开头]与写作分身', '[Post hooks] &amp; writing voices'],
  checker: ['推文[字数检查]', 'X post [character counter]'],
  search: ['X [高级搜索]生成器', 'X [advanced search] builder'],
  payout: ['距 [50 万次曝光]还有多久？', 'When could you reach [500,000 impressions?]'],
  speed: ['24 小时[飙升榜]', '[Trending] in 24 hours'],
  views: ['24 小时[曝光榜]', '[Most viewed] in 24 hours'],
  small: ['[低粉爆款]榜', 'Small accounts, [big reach]'],
  rising: ['短时[上升榜]', '[Rising] posts'],
  overseas: ['[海外]热榜', '[Global] trends'],
  articles: ['热门[长文榜]', 'Popular [X Articles]'],
  creators: ['[涨粉博主]榜', 'Fastest-growing [creators]'],
  creator: ['查博主的[热门原创]', 'Find a creator’s [top posts]'],
  changelog: ['XPilot [更新日志]', 'XPilot [changelog]'],
  trends: ['怎么在 X 上找[热门推文]？', 'How to find [trending posts] on X'],
  compare: ['XPilot 与 [Twemex] 对比', 'XPilot vs. [Twemex]'],
  migrate: ['从 [Tweet Hunter] 迁移', 'Moving from [Tweet Hunter]'],
};
function title(key, lang) {
  const text = headings[key][lang === 'zh' ? 0 : 1];
  return '<h1>' + text.replace(/\[([^\]]+)\]/, '<em>$1</em>') + '</h1>';
}

const ink = '#151614';
const lime = '#c3f83b';
const violet = '#c3afff';
const orange = '#ff9964';
const blue = '#84d6ff';
const marks = {
  speed: `<path d="M-48 27a55 55 0 1 1 96 0Z" fill="${lime}"/>
    <path d="M-37 27a44 44 0 1 1 74 0Z" fill="white"/>
    <path d="M-34 2h7m-3-17 6 3m6-15 4 6m13-10v7m16-4-3 5m23 22h-7"/>
    <path fill="${orange}" d="M-7 4 37-26 7 14Z"/><circle cy="10" r="9" fill="${ink}"/>
    <path d="M-30 40h60m-44 10h29"/>`,
  views: `<path d="M-64 3Q0-75 64 3Q0 81-64 3Z" fill="white"/><circle cy="3" r="29" fill="${blue}"/>
    <circle cy="3" r="16" fill="${ink}"/><circle cx="8" cy="-4" r="6.5" fill="white" stroke="none"/>
    <path d="M0-46v-9m32 14 5-10m-69 10-5-10M0 47v8m-25-11-3 8m53-8 3 8"/>`,
  small: `<path d="M5 6C-40 10-45-2-48-28Q-1-32 5 6Z" fill="${lime}"/>
    <path d="M4-9Q1-48 45-49Q48-9 4-9Z" fill="${lime}"/>
    <path d="M5 20Q11-7-27-17M5 9Q0-15 26-31"/>
    <path d="M-49 19 41 15 38 32Q-7 54-48 35Z" fill="${violet}"/>
    <path d="m-47 35 18-7m9 2 9-4M50-3v12m-6-6h12M-21-40v-12m-6 6h12"/>`,
  rising: `<g transform="rotate(6)"><rect x="-49" y="14" width="19" height="31" rx="4" fill="${violet}"/>
    <rect x="-13" y="-7" width="19" height="52" rx="4" fill="${orange}"/>
    <rect x="23" y="-20" width="19" height="65" rx="4" fill="${lime}"/>
    <path d="m-56-5 32-29 19 11 43-28m-22-1h23l-5 20" stroke-width="6"/></g>`,
  overseas: `<circle r="48" fill="${blue}"/><ellipse rx="24" ry="48"/>
    <path d="M-48 1h96M-39 27q38-14 78 0M-39-27q38 14 78 0M0-47v94" stroke-width="2.8"/>
    <path d="M-35 9Q-84 45-22 31Q18 23 48-5" stroke-width="6"/>
    <path d="m6-15 65-27L39 10l-6-19Z" fill="${lime}"/><path d="M33-9 69-41M32-8l-9 12 2-14"/>`,
  articles: `<path fill="${violet}" d="M-52-31Q-26-41 0-25Q25-41 52-31V42Q20 34 0 48Q-20 34-52 42Z"/>
    <path fill="#fff" d="M-45-40Q-20-46 0-28Q20-46 45-40V31Q22 23 0 39Q-22 23-45 31Z"/>
    <path d="M0-28v66M-33-21l21 5M-33-8l21 5M-33 6l12 2m33-10 20-5M12 11l20-5" stroke-width="3"/>
    <path d="M18-38 34-42v26l-8-4-8 8Z" fill="${lime}"/>`,
  creators: `<circle cx="-31" cy="-9" r="16" fill="${violet}"/><path d="M-60 30a29 23 0 0 1 58 0Z" fill="${violet}"/>
    <circle cx="6" cy="-15" r="23" fill="white"/><path d="M-33 43a39 32 0 0 1 78 0Z" fill="${lime}"/>
    <path d="M51-35v24m-12-12h24" stroke-width="7"/><path d="M-42-37v-13m-7 6h14"/>`,
  search: `<path d="m17 20 15-15 30 34q4 5-3 12l-2 2q-7 5-12-1Z" fill="${violet}"/>
    <circle cx="-8" cy="-10" r="43" fill="white"/><circle cx="-8" cy="-10" r="32" fill="${lime}"/>
    <path d="M-30-14q4-15 19-17" stroke="white" stroke-width="6"/><path d="m-15 1 19-22M-3 4l9-10" stroke-width="3"/>`,
  payout: `<rect x="-40" y="-50" width="74" height="103" rx="10" fill="${violet}"/>
    <rect x="-28" y="-38" width="50" height="22" rx="4" fill="white"/>
    <path d="M-24-1h6m11 0h6m11 0h6m-40 16h6m11 0h6m-23 16h6m11 0h6" stroke-width="7"/>
    <circle cx="34" cy="23" r="27" fill="${lime}"/><path d="M42 10c-19-7-22 11-7 13s10 17-10 12m9-30v35"/>`,
  creator: `<rect x="-53" y="-40" width="86" height="66" rx="8" fill="white"/>
    <circle cx="-26" cy="-16" r="11" fill="${orange}"/><path d="M-43 12a17 14 0 0 1 34 0Z" fill="${orange}"/><path d="M1-21h17M1-10h8"/>
    <path stroke-width="13" d="m40 28 19 20"/><circle cx="25" cy="14" r="24" fill="${lime}"/>
    <path d="M14 10q3-7 10-7" stroke="#fff" stroke-width="5"/>`,
  changelog: `<rect x="-47" y="-39" width="90" height="85" rx="9" fill="white"/>
    <path d="M-47-16v-14q0-9 9-9h72q9 0 9 9v14Z" fill="${lime}"/>
    <path d="M-28-49v18M22-49v18" stroke-width="7"/><path stroke-width="6" d="M-31 0h4m16 0h4m16 0h4m-44 15h4m16 0h4m-24 15h4"/>
    <circle cx="32" cy="26" r="24" fill="${violet}"/><path d="m20 26 8 8 15-16"/>`,
  compare: `<rect x="-51" y="-43" width="68" height="72" rx="8" fill="${violet}"/>
    <rect x="-10" y="-27" width="66" height="71" rx="8" fill="white"/>
    <path d="M-36-27h26M-36-14h12M6-9h33M6 3h14"/><path d="m9 23 8 9 20-18" stroke-width="6" stroke="#57801c"/>`,
  migrate: `<path fill="white" d="M-48-39h32l13 13h47v64h-92Z"/>
    <path fill="${lime}" d="M-48 38h92l16-47h-91Z"/>
    <path d="M-2-45Q42-70 41-25m-13-9 13 10 12-13M-12 20h29m-25-9h12"/>`,
  privacy: `<path d="M0-49 42-32Q50 26 0 51Q-50 26-42-32Z" fill="${lime}"/><path d="M-12-3v-7a12 12 0 0 1 24 0v7"/>
    <rect x="-19" y="-4" width="38" height="27" rx="6" fill="white"/><path d="M0 7v6" stroke-width="6"/>`,
  terms: `<rect x="-37" y="-47" width="73" height="94" rx="8" fill="white"/>
    <path d="M-22-26h42M-22-11h34M-22 4h19M-22 19h7"/>
    <circle cx="28" cy="23" r="23" fill="${violet}"/><path d="m17 23 8 8 15-17"/>`,
  refund: `<rect x="-49" y="-27" width="98" height="65" rx="10" fill="${orange}"/>
    <path d="M-48-10h96v11h-96Z" fill="${ink}"/><path d="M-34 21h19M0 21h6"/>
    <path d="M36-38Q-6-65-39-31m-1-18v19h20" stroke-width="6"/>`,
  month: `<path fill="${blue}" d="M-45 41Q-57-10-5-39L46-52 36-5Q11 46-45 41Z"/><path d="M-53 53 17-20M-13 10l2-22M-14 11l24 1"/>`,
  quarter: `<path d="M9-51-45 7h39l-7 45L44-9H5Z" fill="${lime}" stroke-width="6"/>`,
  year: `<path fill="${orange}" stroke-width="6" d="M0-53 17-19 54-13 27 14 34 50 0 33-34 50-27 14-54-13-17-19Z"/><path d="M-7-4 0-18" stroke="white" stroke-width="6"/>`,
  tools: `<path fill="${violet}" d="M-22-25v-17q0-6 7-6h30q7 0 7 6v17H11v-13h-22v13Z"/>
    <rect x="-52" y="-27" width="104" height="67" rx="9" fill="${lime}"/>
    <path d="M-51 0H51M-40 30H4M13 30h5"/><g fill="#fff"><rect x="-33" y="-8" width="13" height="18" rx="3"/><rect x="20" y="-8" width="13" height="18" rx="3"/></g>
    <path stroke-width="3" d="m-11-18 6-6h13m-9 15v7"/> `,
  checker: `<rect x="-42" y="-45" width="77" height="91" rx="10" fill="white"/>
    <path d="M-29-26H17M-29-12H5M-29 2h16M-29 30H2"/>
    <path fill="${lime}" d="m-9 20 6-18 45-38q5-4 9 1l6 7q4 5-1 9L11 19Z"/>
    <path d="M32-27 47-10M-3 2l14 17M-7 11l6 8"/> `,
  hooks: `<path fill="${violet}" d="M-39-37h78q13 0 13 13v37q0 13-13 13H-3l-29 20 3-20h-10q-13 0-13-13v-37q0-13 13-13Z"/>
    <path fill="#fff" d="M-26 8C-21 1-15-3-9-3v-13q-20 2-20 24v5h16V1m19 7C11 1 17-3 23-3v-13Q3-14 3 8v5h16V1"/>
    <path fill="${lime}" d="M47-57 22-21h17l-6 17 27-31H43Z"/> `,
};
function badge(key) {
  return `<svg class="pass-mark" aria-hidden="true" viewBox="-60 -60 120 120" width="38" height="38" stroke="${ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${marks[key]}</svg>`;
}
function art(key) {
  if (!Object.hasOwn(marks,key)) throw new Error('Missing illustration: ' + key);
  return `<svg class="spot-art" data-spot="${key}" aria-hidden="true" viewBox="0 0 320 158" width="320" height="158" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
    <path stroke-width="1.8" stroke-dasharray="5 7" d="M6 120c32 8 71-4 71-27s-30-13-16 6 48 21 80-3"/>
    <g transform="translate(191 79) rotate(-9)" stroke-width="4">${marks[key]}</g>
    <path fill="${ink}" d="M108 21q1 14 12 16-11 1-12 16-1-15-12-16 11-2 12-16ZM266 97q1 11 9 12-8 1-9 12-1-11-9-12 8-1 9-12Z"/>
    <path stroke-width="3" d="m264 39 28-12m-24 22 16-3m-27-17 10-12M118 124l-20 10m27-2-10 10"/>
  </svg>`;
}
module.exports = { art, title, badge };
