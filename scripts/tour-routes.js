'use strict';
// A route in this list can have multiple views. Never put demo parameters
// into the real navigation, SEO map or the static release.
const sections = [
  ['常用页面', [
    ['home','官网首页','/'],
    ['account','个人主页','/account/?role=admin'],
    ['admin','管理端主页','/admin/?role=admin'],
  ]],
  ['会员中心',[
    ['orders','购买记录','/account/?role=admin&tab=orders'],
    ['devices','设备与激活','/account/?role=admin&tab=devices'],
    ['password','修改密码','/account/?role=admin&tab=password'],
    ['free','免费会员','/account/?role=free'],
    ['login','账号登录','/account/?role=guest'],
    ['member','普通 Pro 会员','/account/?role=pro'],
  ]],
  ['管理后台',[
    ['discounts','批量折扣','/admin/?role=admin#discounts'],
    ['issue','签发激活码','/admin/?role=admin#issue'],
    ['recent','最近订单','/admin/?role=admin#orders'],
    ['users','注册用户','/admin/?role=admin#accounts'],
    ['admin-login','管理端登录','/admin/?role=guest'],
    ['denied','无权限提示','/admin/?role=pro'],
  ]],
  ['创作台',[
    ['discover','选题库','/studio/'],
    ['write','长帖写作','/studio/#write'],
    ['insights','数据复盘','/studio/#insights'],
  ]],
  ['榜单',[
    ['speed','24 小时飙升榜','/boards/speed/'],
    ['views','24 小时曝光榜','/boards/views/'],
    ['rising','短时上升榜','/boards/rising/'],
    ['small','低粉爆款榜','/boards/small/'],
    ['overseas','海外热榜','/boards/overseas/'],
    ['articles','热门长文榜','/boards/articles/'],
    ['creators','涨粉博主榜','/boards/creators/'],
  ]],
  ['工具与查询',[
    ['tools','工具目录','/tools/'],
    ['visibility','账号可见性','/tools/#visibility'],
    ['creator','博主热门原创','/features/top-tweets-by-user/'],
    ['search','高级搜索','/tools/x-search-builder/'],
    ['checker','字数检查','/tools/x-post-checker/'],
    ['hooks','爆款开头与写作分身','/tools/x-viral-hooks/'],
    ['payout','收益计算器','/tools/x-payout-calculator/'],
  ]],
  ['产品与指南',[
    ['pricing','价格方案','/pricing/'],
    ['extension','插件安装','/extension/'],
    ['changelog','更新日志','/changelog/'],
    ['trends','热点挖掘','/features/x-trend-finder/'],
    ['twemex','Twemex 对比','/vs/twemex/'],
    ['migrate','Tweet Hunter 迁移','/vs/typefully-tweethunter/'],
  ]],
  ['政策与状态',[
    ['privacy','隐私政策','/privacy.html'],
    ['terms','服务条款','/terms.html'],
    ['refund','退款政策','/refund.html'],
    ['success','订单状态','/success.html'],
    ['missing','404 页面','/404.html'],
  ]],
];
const origin = 'http://127.0.0.1:8142';
function destination(path, lang) {
  const url = new URL(path,origin);
  const utility = /^\/(account\/|admin\/|success\.html|404\.html)$/.test(url.pathname);
  if (!utility && lang === 'en') url.pathname = '/en' + url.pathname;
  if (url.pathname !== '/404.html') url.searchParams.set('lang',lang);
  return url.href;
}
module.exports = { sections, origin, destination };
