// Expand a feature directly beneath its row on the pricing page.
(() => {
  const features = [
    ['涨粉与收益分析', 'Growth & earnings', '找出每千次曝光带来关注最多的帖子，结合历史收益估算下次到账区间。', 'Find posts that gained the most followers per 1,000 views and use payout history to estimate your next payment.'],
    ['评论一键点赞', 'Batch likes', '在自己的帖子下，勾选还没赞过的评论，点击开始点赞。自动跳过本人、已赞和免回复名单中的评论，随时可以停止。', 'Select comments to like on your own posts. XPilot skips your own comments, prior likes and excluded accounts. You can stop the batch at any time.'],
    ['24 小时热点榜', '24-hour trends', '按每小时曝光发现热门帖，跨榜最多勾选 10 条，存入选题库。', 'Spot posts gaining views fastest and save up to 10 picks across rankings to your topic library.'],
    ['爆款拆解', 'Post breakdowns', '拆解热门帖的开头、结构和吸引力，找到适合自己选题的切入点。', 'Explore the hook and structure of a popular post, then find a fresh angle for your topic.'],
    ['博主写作分身', 'Creator voices', '用 X Grok 分析博主近 7 天曝光最高的最多 5 篇帖子，提炼可复用的风格卡。', 'Use X Grok to turn up to five top posts from a creator’s last seven days into a reusable style card.'],
    ['AI 写稿与润色', 'AI writing & edits', '从选题起草，比较三版润色效果，或把长稿拆成 3 至 5 条串帖。', 'Draft from an idea, compare three edits or split a longer draft into a thread of 3 to 5 posts.'],
    ['Grok 智能配图', 'Grok images', '描述想要的画面，生成配图并加入草稿。需自备 Grok 图片 API Key，费用另计。', 'Generate an image from a prompt and attach it to a draft. Requires your own Grok image API key. Provider fees apply.'],
    ['选题与作品追踪', 'Content library', '从榜单收藏灵感，在草稿箱配图、改稿。同步 X 内容分析后，回看每篇已发布作品的表现。', 'Save ideas from rankings, edit drafts and attach images. Sync X analytics to see how each published post performed.'],
    ['分身批量排期', 'Batch scheduling', '用 X Grok 逐条起草，分配发布时间。核对账号、正文和时间后，由你确认提交到 X 排期。', 'Draft multiple posts with X Grok and assign time slots. Review the account, text and timing before submitting to X.'],
    ['自动巡检与批量回复', 'Batch replies', '自动查找未回复的评论和关键词匹配的帖子，AI 拟好回复后，可单条发送或勾选后批量发送。', 'Scan unanswered comments and keyword matches automatically. Review and edit AI drafts, then send one reply or a batch of selected replies.'],
  ];

  for (const grid of document.querySelectorAll('.benefits')) {
    const description = grid.nextElementSibling;
    [1, 9, 4, 8, 2, 3, 5, 6, 7, 0].forEach(index => {
      const [zh, en, zhDetail, enDetail] = features[index];
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', description.id);
      const icon = document.createElement('i');
      icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      Object.assign(label.dataset, { zh, en });
      label.textContent = document.documentElement.lang.startsWith('zh') ? zh : en;
      button.append(icon, label);
      button.addEventListener('click', () => {
        const expand = button.getAttribute('aria-expanded') === 'false';
        grid.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-expanded', String(expand));
        Object.assign(description.dataset, { zh: zhDetail, en: enDetail });
        description.textContent = document.documentElement.lang.startsWith('zh') ? zhDetail : enDetail;
        description.hidden = !expand;
        if (expand) {
          const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
          const buttons = Array.from(grid.querySelectorAll('button'));
          const end = Math.ceil((buttons.indexOf(button) + 1) / columns) * columns;
          buttons[Math.min(end, buttons.length) - 1].after(description);
        }
      });
      grid.append(button);
    });
    const firstBtn = grid.querySelector('button');
    if (firstBtn) firstBtn.click();
  }
})();
