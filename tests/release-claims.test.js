const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Public instructions separate creator windows and require individual actions on X', () => {
  for (const file of ['tools/x-search-builder/index.html','features/x-trend-finder/index.html','vs/twemex/index.html']) {
    assert.match(read(file), /30 天曝光前 10/);
    assert.match(read('en/'+file), /30.day top 10|10 top posts from the last 30 days/i);
  }
  for (const file of ['features.js','account.js','film.js','llms.txt','index.html','en/index.html']) {
    assert.doesNotMatch(read(file), /批量发送|一键点赞|batch likes|human-paced batches|link-penalty|7 or 30 days/i);
  }
  assert.match(read('privacy.html'), /订单元数据/);
  assert.match(read('en/privacy.html'), /order metadata/);
  assert.match(read('admin.js'),/purchasesByChannel/);
});

test('Privacy pages explain X session use, local data and opt-in flows without blanket claims', () => {
  for (const file of ['privacy.html','en/privacy.html']) {
    const page = read(file);
    assert.doesNotMatch(page, /零密码|零.*Cookie 收集|绝不收集、读取|zero credential collection|never collect, read|100% offline|100% 在浏览器离线/i);
    for (const topic of ['ct0', 'grok.com', 'api.xpilot.one', 'Resend', 'API Key']) {
      assert.ok(page.toLowerCase().includes(topic.toLowerCase()), file+' missing '+topic);
    }
    assert.match(page, /发放金额和日期|payout amounts and dates/);
    assert.match(page, /无需逐条点击|without a separate click per match/);
    assert.match(page, /逐条操作|individually on X/);
    assert.match(page, /不向 XPilot 服务器或第三方转发 X 会话 Cookie|or forward X session cookies to XPilot servers or third parties/);
  }
});
