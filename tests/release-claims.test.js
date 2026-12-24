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
