/* A six-chapter paper flipbook. The browser, seek previews and offline renderer
   all use the same deterministic playhead and self-contained SVG drawing. */
((api) => {
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.XPilotFilm = api;
})((() => {
  'use strict';
  const cuts = [0,8,16,24,32,40,48];
  const paper='#F3F0E5', sheet='#FFFEF7', ink='#24251E', muted='#58594D', rule='#C8C6B6';
  const olive='#516229', sage='#E7ECD8', brick='#AD462A', ochre='#E6B748', wash='#FAE6AD';
  const sans='Helvetica Neue,Arial,PingFang SC,Sarasa UI SC,Microsoft YaHei,sans-serif';
  const serif='Georgia,Songti SC,STSong,Noto Serif CJK SC,SimSun,serif';
  const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const fmt=n=>Math.round(n*100)/100;
  const clamp=x=>Math.min(1,Math.max(x,0));
  const span=(t,a,b)=>clamp((t-a)/(b-a));
  const ease=(t,a,b)=>1-(1-span(t,a,b))**3;
  const smooth=(t,a,b)=>{ const k=span(t,a,b);return k*k*(3-2*k) };
  const pop=(t,a,b)=>{if(t<=a)return 0;const k=span(t,a,b)-1;return 1+2.3*k**3+1.3*k*k};
  const group=(x,y,s,body,rot=0,o=1)=>o<=0||s<=0?'':`<g opacity="${fmt(o)}" transform="translate(${fmt(x)} ${fmt(y)}) rotate(${fmt(rot)}) scale(${Math.round(s*1000)/1000})">${body}</g>`;
  const fade=(o,body)=>o<=0?'':o>=1?body:`<g opacity="${fmt(o)}">${body}</g>`;
  const rect=(x,y,w,h,r,fill,stroke='none',sw=1)=>`<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const dot=(x,y,r,fill,stroke='none',sw=1)=>`<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${fmt(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const path=(d,fill='none',stroke='none',sw=1,extra='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const text=(x,y,str,sz=30,color=ink,weight=500,anchor='start',space=0,style='')=>`<text x="${fmt(x)}" y="${fmt(y)}" font-size="${sz}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${space}" ${style}>${String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`;
  const center=(x,y,s,size,col,w)=>text(x,y,s,size,col,w,'middle');
  const end=(x,y,s,size,col,w)=>text(x,y,s,size,col,w,'end');
  const display=(x,y,str,sz,color,weight,anchor='start',italic=false)=>text(x,y,str,sz,color,weight,anchor,-1.8,`font-family="${serif}" font-style="${italic?'italic':'normal'}"`);
  const line=(x1,y1,x2,y2,c=rule,w=1.6)=>path(`M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}`,'none',c,w);
  const mark=(x,y,size,fill=ink)=>group(x,y,size/100,path('M-48 -38H-19L42 42H14Z M-47 42L-16 6L-6 19L-26 42ZM1 -14L16 -31L6 -35L48 -45L38 -4L31 -17L12 0Z',fill));
  const check=(x,y,r,c=olive)=>group(x,y,r/16,dot(0,0,16,c)+path('M-8 0L-2 6L8 -6','none',sheet,3.4));
  const button=(cx,y,width,label,fill=ink,fs=27)=>rect(cx-width/2,y-32,width,64,13,fill)+center(cx,y+9,label,fs,sheet,600);
  const panel=(x,y,w,h,r=14)=>rect(x,y,w,h,r,sheet,'#696A57',1.9);
  const trace=(d,color,sw,length,q)=>q<=0?'':path(d,'none',color,sw,`stroke-dasharray="${length}" stroke-dashoffset="${fmt(length*(1-clamp(q)))}"`);
  const cursor=(x,y,t,tap)=>group(x,y,1-.17*Math.exp(-((t-tap)**2)/.009),
    path('M0 0L9 52L22 39L37 62L47 56L33 33L51 28Z',ink,sheet,3),-8);
  const clip=(x,y)=>group(x,y,1,path('M-9 1V-15C-9 -37 23 -37 23 -14V43C23 68 -17 67 -17 44V9C-17 -3 5 -4 5 9V39','none',olive,4),10);
  const pen=(x,y,scale,turn=0)=>group(x,y,scale,
    path('M0 0L6 -32H-6Z',sheet,ink,2.8)+path('M0 0L3 -14H-3Z',ink)+
    rect(-7,-120,14,88,2,ochre,ink,2.8)+rect(-7,-132,14,15,3,brick,ink,2.8)+line(-5,-110,5,-110,ink,2),turn);
  const avatar=(x,y,r,variant=0)=>group(x,y,r/40,
    dot(0,0,40,variant?sage:wash)+
    path('M-38 12L-14 -10L-2 1L17 -21L39 8A40 40 0 0 1 -38 12Z',variant?brick:olive)+
    path('M-34 21L-17 10L-2 16L24 1L39 6A40 40 0 0 1 -34 21Z',ink)+
    dot(-15,-21,8,variant?olive:brick));
  const plane=(x,y,s,tilt)=>group(x,y,s,
    path('M-28 10L90 -48L-22 53Z',ochre,ink,3)+
    path('M-22 53L-4 27L90 -48Z',olive,ink,2.5)+
    path('M-76 -16L90 -48L-28 10Z',sheet,ink,3)+
    path('M-28 10L37 59L90 -48Z',wash,ink,3)+
    path('M-65 5L-112 15M-55 19L-90 31','none',ink,2.6),tilt);

  // Draw partial quadratic strokes so the pencil always touches the end of the ink.
  const signature=(progress,opacity)=>{
    const strokes=[[-220,-20,-218,13],[-210,23,-164,-34],[-134,-61,-171,1],[-198,40,-138,-1],
      [-112,-16,-118,-5],[-128,23,-72,-2],[-53,-14,-72,8],[-85,25,-25,6],[20,-6,28,-40],
      [37,-68,7,4],[-1,34,47,-2],[77,-25,72,-4],[68,21,92,6],[131,-15,137,5],
      [143,25,180,5],[206,2,235,5]];
    let x=-261,y=18,d='M-261 18';
    for(let i=0;i<strokes.length && i<progress*strokes.length;i++){
      const [a,b,c,e]=strokes[i],p=clamp(progress*strokes.length-i);
      const u=x+(a-x)*p,v=y+(b-y)*p;
      x=u+(a+(c-a)*p-u)*p;
      y=v+(b+(e-b)*p-v)*p;
      d+='Q'+[u,v,x,y].map(fmt).join(' ');
    }
    return path(d,'none',ink,3.8)+fade(opacity,pen(x,y,.82,38+4*Math.sin(progress*18)));
  };

  function frame(seconds,lang='zh',portrait=false){
    const width=portrait?920:1600, height=portrait?1280:900;
    const time=Math.max(0,Math.min(48,Number(seconds)||0));
    const idx=Math.min(5,Math.floor(time/8));
    const t=idx===0 ? time+.91*(1-clamp(time/3)) : time-cuts[idx];
    const zh=lang==='zh',tr=(z,e)=>zh?z:e;
    const names=tr(['热点捕捉','博主拆解','分身写稿','智能排期','互动巡检','涨粉复盘'],['Trend radar','Voice analysis','AI drafts','Scheduling','Engagement','Analytics']);
    const topics=tr(['独立开发者的第一单','一个人做产品','周末上线计划'],['The first sale','Building solo','Weekend launch']);
    const posts=tr(['第 30 天，我拿下了第一单。','我砍掉了产品一半的功能。','这个周末，我只做一件事。'],['My first sale took 30 days.','I cut half the features.','One weekend. One goal.']);
    const labels=['16:10','19:15','22:20'];
    const tag=tr('演示数据','Sample data');
    const move=ease(t,0,.85);
    const header=mark(92,72,49)+text(129,87,'XPilot',42,ink,700,'start',-1.6)+
      end(width-218,81,names[idx],26,muted,500)+line(width-194,60,width-194,86,rule,2)+
      text(width-170,82,'0'+(idx+1),29,olive,650)+text(width-133,82,' / 06',28,muted,400);
    const segment=(width-128)/6, base=portrait?1230:837;
    const ribbon=arr(6,i=>rect(72+i*segment,base,segment-16,4,2,rule)+
       rect(72+i*segment,base,(segment-16)*span(time,i*8,i*8+8),4,2,olive));
    const title=(l1,l2,d1,d2)=>{
      const txts=[l1,l2,d1,d2],sz=zh?76:70;
      const lines=portrait?[201,286,372,423]:[351,445,547,598];
      const bodySize=(zh?31:29)+(portrait?5:0);
      const anchor=portrait?'middle':'start';
      return arr(4,i=>{
        const q=ease(t,i*.13,i*.13+.68);
        return group(portrait?460:82,lines[i]+26*(1-q),1,
          i<2?display(0,0,txts[i],sz,i?olive:ink,zh?650:400,anchor,i===1&&!zh):
            text(0,0,txts[i],bodySize,muted,450,anchor),0,q);
      })+group(portrait?336:86,lines[1]+24,1,
        trace('M0 1Q79 -10 244 -3Q159 -3 109 2',ochre,5,390,ease(t,.62,1.57)));
    };
    const stage=(body,s=1)=>group(
      (portrait?460:1089)+66*(1-move),portrait?851:451,
      (portrait?1.09:1.16)*s*(.94+.06*move),body,-2*(1-move),move);
    const reveal=(str,start,stop)=>Array.from(str).slice(0,Math.ceil(Array.from(str).length*span(t,start,stop))).join('');
    let scene='';
    if(idx===0) {
      // The pen stroke lifts off the graph and becomes the fold of the paper plane.
      const p=smooth(t,.45,4.6),x=-302+584*p;
      const rise=q=>105-42*q-219*q*q*q-12*Math.sin(q*12);
      const y=rise(p);
      const coords=Array.from({length:81},(_,i)=>[fmt(-302+584*p*i/80),fmt(rise(p*i/80))]);
      const lineD='M'+coords.map(pair=>pair.join(' ')).join('L');
      const chart=arr(4,i=>line(-306,130-i*48,306,130-i*48))+
        path(lineD+'V130H-302Z',sage)+path(lineD,'none',olive,6)+dot(x,y,10,brick,sheet,3);
      const v=(6.4+60.3*p).toFixed(1);
      const lift=smooth(t,5.9,7.9);
      const launch=smooth(p,.48,.78);
      const post=panel(-365,-247,730,507)+
        avatar(-277,-171,40)+text(-213,-174,'Mika Chen',31,ink,650)+text(-213,-136,'@mikabuilds',24,muted,450)+
        text(-308,-58,tr('第一位客户从哪来？','My first customer?'),35,ink,550)+
        group(0,38,1,chart)+text(-302,218,tr('每小时曝光','Views per hour'),26,muted)+end(305,218,tag,23,muted);
      scene=title(tr('这条推文，','This post is'),tr('正在起飞。','taking off.'),tr('刷 X 时，直接看每小时曝光。','See views per hour in your feed.'),tr('趁话题还在升温，找到切入点。','Join the conversation early.'))+
        stage(post+
          group(-180,27,.98*pop(t,.52,1.14),path('M-137 -34L126 -42L136 32L-139 39Z',wash)+
            path('M-114 18L-78 -17M-107 -17H-78V11','none',brick,5)+text(-60,17,v+'K/h',47,ink,650))+
          plane(x+28*launch+436*lift,y+38-82*launch-512*lift,launch*(.86+.15*p),-24+3*Math.sin(t*2)-8*lift))+
        group(portrait?(zh?334:310):84,portrait?501:671,pop(t,1.25,1.9),check(14,-6,14)+
          text(45,4,tr('普通 X 账号也能用','No X Premium needed'),25,olive,550));
    } else if(idx===1) {
      const form=smooth(t,3.1,4.3);
      const scan=span(t,.82,3.24);
      const samples=tr(['我怎么拿下第一单','一条反馈，让我重写了首页','只做一个按钮的周末','第一次收到退款申请','我和用户聊了 20 分钟'],['How I made my first sale','One note changed my site','A weekend for one button','My first refund request','20 minutes with a user']);
      const stack=arr(5,i=>{
        const q=ease(t,.34+i*.16,.92+i*.16), highlight=ease(scan,i/5,(i+1)/5);
        return group(50*(1-q),-120+i*82,1,line(-307,40,307,40)+
          rect(-235,-12,highlight*(zh?samples[i].length*27:326),26,0,wash)+
          text(-305,10,'0'+(i+1),24,muted,500)+text(-229,10,samples[i],27,ink,500)+end(303,10,[86.4,52.8,31.7,28.4,21.2][i]+'K',26,olive,600),0,q);
      });
      const inspect=panel(-354,-274,708,548)+avatar(-275,-209,39)+text(-216,-198,'Mika Chen',33,ink,650)+
        end(301,-199,tr('近 7 天  /  曝光','7 days  /  Views'),26,muted)+stack;
      const voice=group(0,0,1,panel(-312,-234,624,468),-7)+group(0,0,1,panel(-322,-237,644,474),6)+
        panel(-338,-255,676,510)+clip(282,-255)+
        avatar(-223,-145,53)+text(-137,-146,tr('我的写作分身','My writing voice'),38,ink,620)+
        text(-134,-98,'Mika Chen',26,olive)+line(-265,32,264,32)+
        signature(smooth(t,4.25,5.88),1-smooth(t,5.72,6.03))+
        arr(3,i=>{const q=pop(t,4.05+.28*i,4.61+.28*i);return group(-191+i*191,133,q,
          rect(-87,-31,174,62,12,i===1?wash:sage)+center(0,10,tr(['亲身经历','数字对比','反问收尾'],['First person','Use data','Ask readers'])[i],zh?27:24,ink,550))});
      scene=title(tr('看懂爆款，','Study a hit.'),tr('学会写法。','Find your voice.'),tr('从博主近 7 天的高曝光原帖中，','Turn a creator’s best posts from'),tr('提炼开场、结构和语气。','the last week into a style card.'))+
        stage(group(0,-66*form,1-.16*form,inspect,-7*form,1-form)+
        group(0,54*(1-form),.87+.13*pop(t,3.48,4.6),voice,9-9*form,form));
    } else if(idx===2) {
      const fold=smooth(t,2.72,3.68);
      const rows=arr(3,i=>{
        const q=pop(t,.72+i*.53,1.15+i*.53);
        return group(0,-114+i*104,1,
          rect(-314,-42,628,86,9,q?sage:sheet,q?'#AFB89B':rule,1.6)+
          rect(-282,-15,30,30,6,sheet,'#717557',2)+group(-267,0,q,check(0,0,21))+
          text(-222,11,topics[i],29,ink,550)+end(283,10,'+'+[401,112,46][i]+tr(' 帖',' posts'),26,olive,600));
      });
      const press=Math.exp(-((t-2.69)**2)/.009);
      const board=panel(-354,-264,708,528)+text(-305,-195,tr('上升最快','Fastest rising'),35,ink,650)+end(305,-195,tr('近 6 小时新增','New in 6 hours'),26,muted)+rows+
        group(0,195,1-.07*press,button(0,0,600,tr('用我的分身写稿','Draft in my voice')))+
        cursor(-265+426*smooth(t,2.12,2.64),-112+104*smooth(t,.85,1.25)+104*smooth(t,1.46,1.82)+110*smooth(t,2.12,2.64),t,2.69);
      const sheets=arr(3,i=>{
        const a=3.16+i*.58,q=ease(t,a,a+.8),line1=reveal(posts[i],a+.24,a+1.34);
        return group((1-i)*22+190*(1-q),(-180+i*180)*q,1,
          panel(-328,-74,656,148,10)+rect(-287,-35,25,25,4,[ochre,olive,brick][i])+
          text(-243,-12,topics[i],25,muted,550)+
          text(-286,45,line1+(line1.length<posts[i].length?'▏':''),zh?32:31,ink,570)+
          group(276,-21,pop(t,a+1.31,a+1.7),check(0,0,16)),(1-q)*13+(i-1)*2,q);
      });
      scene=title(tr('三个选题，','Three topics.'),tr('三篇新稿。','Three drafts.'),tr('勾选正在升温的话题。','Pick rising topics and a voice.'),tr('选好分身，每个话题各写一篇。','Get one draft for each topic.'))+
        stage(group(-40*fold,0,1-.25*fold,board,-11*fold,1-fold)+sheets);

    } else if(idx===3) {
      const start=16+10/60,stop=22+20/60;
      const turn=smooth(t,.44,3.21),hour=start+(stop-start)*turn;
      const dissolve=smooth(t,2.3,3.2);
      const dial=dot(0,0,268,sheet,ink,3)+dot(0,0,254,'none',rule,2)+
        arr(60,i=>group(0,0,1,line(0,-238,0,i%5?-226:-212,i%5?rule:ink,i%5?2:5),i*6))+
        path('M0 22V-152','none',olive,13,'transform="rotate('+fmt(hour/12*360)+')"')+
        path('M0 30V-192','none',ink,6,'transform="rotate('+fmt(hour*360)+')"')+
        dot(0,0,15,ink)+dot(0,0,8,ochre)+
        group(0,323,.96,rect(-144,-32,288,64,7,wash)+center(0,11,'16:10   →   22:20',33,ink,600));
      const accepted=smooth(t,5.61,5.95);
      const slots=arr(3,i=>{
        const at=3+i*.41;
        return group(0,-118+i*102,1,line(-308,48,308,48)+
          text(-295,12,labels[i],34,olive,650)+
          group(90*(1-ease(t,at,at+.58)),0,1,rect(-147,-14,22,22,4,[ochre,olive,brick][i])+
            text(-103,10,topics[i],28,ink,550),0,ease(t,at,at+.5))+
          group(269,0,pop(t,5.66+.15*i,6.09+.15*i),check(0,0,18)));
      });
      const schedule=panel(-355,-266,710,532)+
        arr(7,i=>rect(-233+76*i,-282,11,39,5,ink))+
        text(-304,-191,tr('今日排期','Today’s schedule'),35,ink,650)+
        end(305,-191,tr('均匀分配','Even spacing'),25,olive,550)+slots+
        group(0,195,1-.08*Math.exp(-((t-5.62)**2)/.011),button(0,0,616,accepted>.55?tr('已加入 X 原生排期','Scheduled on X'):tr('确认提交 3 篇到 X 排期','Confirm 3 posts on X'),accepted>.55?olive:ink))+
        fade(smooth(t,4.12,4.43)*(1-smooth(t,6,6.4)),cursor(282-104*smooth(t,4.3,5.53),-9+220*smooth(t,4.3,5.53),t,5.62));
      scene=title(tr('时间排好，','Set the time.'),tr('由你确认。','You decide.'),tr('先审稿，再选发帖时段。','Review the drafts and set a window.'),tr('确认后写入 X 原生排期。','Confirm before scheduling on X.'))+
        stage(group(0,-36,.94-dissolve*.42,dial,18*dissolve,1-dissolve)+group(0,58*(1-dissolve),.86+.14*dissolve,schedule,0,dissolve));
    } else if(idx===4) {
      const connect=smooth(t,2.27,3.15),confirm=smooth(t,6.06,6.46);
      const angle=t*130-90;
      // A plan view, like a printed compass, with a solid acetate sweep.
      const scope=dot(0,0,250,sheet,ink,2.7)+
        group(0,0,1,path('M0 0L114 -221A249 249 0 0 1 249 0Z',sage)+line(0,0,247,0,olive,4),angle)+
        arr(3,i=>dot(0,0,65*i+64,'none','#ABAE96',1.4))+
        arr(24,i=>group(0,0,1,line(0,i%6?226:206,0,241,i%6?rule:ink,i%6?2:4),i*15))+
        mark(0,0,54)+arr(4,i=>{const [x,y]=[[-83,127],[125,59],[-130,-70],[74,-114]][i];
          return group(x,y,pop(t,.25+i*.3,.65+i*.3),dot(0,0,i===3?13:9,i===3?brick:olive,sheet,2))})+
        group(122,-171,pop(t,1.29,1.87),rect(-140,-31,280,62,12,wash,ink,2)+
          path('M-63 30L-51 45L-36 30',wash,ink,2)+center(0,10,tr('独立开发','first customer'),28,ink,600))+
        center(0,311,tr('近 24 小时  ·  关键词匹配','24 hours  ·  Keyword match'),29,muted);
      const question=panel(-351,-253,673,170)+avatar(-287,-201,26,1)+text(-242,-192,'Alex',28,ink,650)+
        end(272,-191,tr('关键词命中','Keyword match'),24,olive)+
        text(-305,-125,tr('独立开发，第一位客户是怎么来的？','How did you find your first customer?'),30,ink,500);
      const reply=panel(-314,-51,677,307)+pen(-277,14,.35,40)+text(-222,10,tr('AI 拟稿','AI reply'),29,olive,650)+
        text(-265,77,reveal(tr('我先发了一段 30 秒的产品演示。','I shared a 30-second demo.'),3.08,4.08),31)+
        text(-265,127,reveal(tr('第一位客户，就在那条帖子的评论区。','My first customer was in the replies.'),4.08,5.27),31)+
        fade(1-confirm,end(-6,216,tr('编辑','Edit'),26,muted))+
        group(170,204,1-.08*Math.exp(-((t-6.08)**2)/.01),button(0,0,267,confirm>.5?tr('已发送','Sent'):tr('确认回复','Send reply'),confirm>.5?olive:ink))+
        fade(smooth(t,5,5.34)*(1-smooth(t,6.34,6.8)),cursor(320-78*smooth(t,5.12,6.01),93+122*smooth(t,5.12,6.01),t,6.08));
      scene=title(tr('有人在问，','Find the right'),tr('你正好懂。','conversation.'),
        tr('监控最多 20 个关键词。','Track up to 20 keywords.'),
        tr('AI 拟好回复，你审阅后再发送。','Review AI replies before sending.'))+
        stage(group(0,0,1-connect*.4,scope,-connect*14,1-connect)+
          group(0,-100*(1-connect),1,question,0,connect)+group(0,80*(1-connect),1,reply,0,connect));
    } else {
      const q=ease(t,.34,3.92);
      const growth=[13,23,22,31,20,29,37];
      const bars=arr(7,i=>{
        const h=growth[i]*5.4*ease(t,.5+.26*i,1.38+.26*i);
        return rect(-290+i*86,155-h,53,h,4,olive)+center(-263+i*86,199,'0'+(i+1),21,muted);
      });
      const points='M-284 56 Q-237 10 -192 13T-102 -23T-27 -28T32 -54T121 -44T272 -90';
      const metrics=panel(-350,-265,700,530)+text(-298,-197,tr('近 7 天净涨粉','Net followers · 7 days'),31,muted,550)+
        text(-301,-99,'+'+Math.round(175*q),85,ink,650)+end(300,-195,tag,24,muted)+
        line(0,-145,36,-145,brick,5)+text(50,-136,tr('曝光','Views'),23,muted)+rect(zh?137:143,-160,17,22,3,olive)+text(zh?168:171,-136,tr('涨粉','Follows'),23,muted)+
        arr(4,i=>line(-300,155-i*61,300,155-i*61))+bars+
        trace(points,brick,5,660,smooth(t,.6,3.42))+
        group(272,-90,pop(t,2.79,3.41),dot(0,0,11,brick,sheet,3));
      // The paused chapter preview at 45.4s should still show the whole chart.
      // Clear its labels before the centred wordmark comes in.
      const chartExit=smooth(t,5.42,5.68), outro=smooth(t,5.68,6.02);
      const outroLogo=mark(0,-90,142,olive)+
        center(0,73,'XPilot',91,ink,700)+
        display(0,168,tr('捕捉 X 热点，写出你的风格','Catch the trend. Keep your voice.'),44,ink,zh?600:400,'middle',!zh)+
        center(0,270,'xpilot.one',35,olive,600);
      scene=fade(1-chartExit,title(tr('哪篇帖子，','Which post'),tr('带来了新粉？','won a follow?'),
        tr('对照发布时间和涨粉趋势，','Compare posting time and growth.'),
        tr('找出下次值得再写的选题。','See what to write about next.'))+
        stage(metrics)+text(portrait?460:82,portrait?508:671,tr('个人数据分析需 X Premium','Personal analytics require X Premium'),portrait?27:24,olive,550,portrait?'middle':'start'))+
        fade(outro,group(width/2,portrait?578:391,.91+.09*pop(t,5.68,6.23),outroLogo));
    }
    const ending=idx===5?smooth(t,5.42,5.68):0;
    const appear=idx===0?1:smooth(t,0,.35);
    const gone=idx===5?0:smooth(t,7.52,8);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${sans}" role="img" aria-label="XPilot · ${names[idx]}">${rect(0,0,width,height,0,paper)}${fade(1-ending,header+ribbon)}${group(-68*gone,0,1,scene,0,appear*(1-gone))}</svg>`;
  }
  return { cuts, frame };
})());
