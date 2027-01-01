const http=require('http'),crypto=require('crypto'),{WebSocketServer}=require('ws'),db=require('./db');
const {deal,solved,legal,LEVELS,BOTS,TARGETS,MAXP,CUPMAX,CARDS,drawCard,progress}=require('../public/core.js');
const PORT=process.env.PORT||8787,ORIGINS=(process.env.ORIGINS||'https://ring-challenge.onrender.com').split(',');
const GOOGLE=process.env.GOOGLE_CLIENT_ID||'',OWNER=db.key(process.env.OWNER_NAME||''),isOwner=u=>!!OWNER&&!!u&&db.key(u.name)===OWNER,verify=require('./google');
/* the private children's mode: who may open it and what the two children are called live in the KIDS setting, never in the code.
   A session opened with Google keeps a fingerprint of the address only when that address is on the list. */
let KIDS=null;try{KIDS=JSON.parse(process.env.KIDS||'null')}catch{console.error('KIDS is not valid JSON')}
const KIDSET=new Set((KIDS?.emails||[]).map(e=>db.sha('kid:'+String(e).toLowerCase()))),kidOf=e=>{const h=e?db.sha('kid:'+e):'';return KIDSET.has(h)?h:null},kidsFor=u=>u?.kid&&KIDSET.has(u.kid)?{girl:KIDS.girl,boy:KIDS.boy}:null;
/* recorded encouragement that says the children's names: kept encrypted here, opened with the VOICE_KEY setting */
let VOICE='{}';if(process.env.VOICE_KEY)try{const b=require('fs').readFileSync(process.env.VOICE_FILE||require('path').join(__dirname,'voice.bin')),d=crypto.createDecipheriv('aes-256-gcm',Buffer.from(process.env.VOICE_KEY,'hex'),b.subarray(0,12));d.setAuthTag(b.subarray(-16));VOICE=Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString()}catch(e){console.error('voice',e.message)}
const COUNT=2400,NEXT=+process.env.NEXT_MS||3400,GRACE=+process.env.GRACE_MS||120000;
const clean=n=>typeof n==='string'?n.normalize('NFKC').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,14):'';
const digits=s=>typeof s==='string'?s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)):'';
const ipOf=q=>String(q.headers['cf-connecting-ip']||q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',')[0].trim();

/* rate limits, in memory */
const hits=new Map();
function over(k,max,ms){const n=Date.now(),h=hits.get(k);if(!h||h.t<n){hits.set(k,{c:1,t:n+ms});return false}return++h.c>max}
setInterval(()=>{const n=Date.now();for(const [k,h] of hits)if(h.t<n)hits.delete(k)},60000).unref();

/* the day changes at midnight in Riyadh; the week climbs from easy to legendary */
const today=()=>new Date(Date.now()+3*3600e3).toISOString().slice(0,10),WEEK=[2,3,3,4,5,6,7];
const makeDay=day=>{const level=WEEK[new Date(day+'T00:00:00Z').getUTCDay()],[,c,k]=LEVELS[level];return{level,st:deal(crypto.randomInt(2**31),c,k).map(s=>s.join('')).join('.')}};
const parse=st=>st.split('.').map(s=>[...s].map(Number));
/* accounts */
const Q=15*60e3;
async function api(q,path,body){
  if(path==='health')return[200,{ok:true,db:await db.init().catch(()=>false),google:GOOGLE||null}];
  if(!await db.init())return[503,{e:'حفظ النتائج غير متاح الآن.'}];
  const ip=ipOf(q),token=(q.headers.authorization||'').replace(/^Bearer /,'');
  if(path==='register'||path==='login'){
    const name=clean(body.name),pin=digits(body.pin);
    if(name.length<2)return[400,{e:'الاسم يحتاج حرفين على الأقل.'}];if(!/^\d{4,8}$/.test(pin))return[400,{e:'الرقم السري من 4 إلى 8 أرقام.'}];
    if(over('ip'+ip,40,Q)||(path==='register'&&over('rg'+ip,12,4*Q)))return[429,{e:'محاولات كثيرة. انتظر ربع ساعة.'}];
    if(path==='register'){if(/^\d+$/.test(pin)&&new Set(pin).size===1)return[400,{e:'اختر رقماً سرياً أصعب من تكرار رقم واحد.'}];const r=await db.register(name,pin);return r?[200,r]:[409,{e:'الاسم محجوز. جرّب اسماً آخر أو سجّل الدخول.'}]}
    const k='l'+name.toLowerCase();if(over(k+ip,8,Q)||over(k,25,4*Q))return[429,{e:'محاولات كثيرة على هذا الاسم. انتظر ربع ساعة.'}];
    const r=await db.login(name,pin);if(r)hits.delete(k+ip);return r?[200,r]:[401,{e:'الاسم أو الرقم السري غير صحيح.'}];
  }
  if(path==='google'){ // sign in, or link Google to the account already signed in; only Google's opaque id is kept
    if(!GOOGLE)return[503,{e:'الدخول عبر Google غير مفعّل بعد.'}];if(over('gg'+ip,40,Q))return[429,{e:'محاولات كثيرة. انتظر ربع ساعة.'}];
    let sub,kid;try{const g=await verify(body.credential,GOOGLE);sub=g.sub;kid=kidOf(g.email)}catch(e){console.error('google',e.message);return[401,{e:'لم نتمكن من التحقق من حساب Google. حاول مرة أخرى.'}]}
    const old=await db.byGoogle(sub),u=await db.who(token);
    if(u){if(old&&old.id!==u.id)return[409,{e:'حساب Google هذا مرتبط بلاعب آخر.'}];await db.link(u.id,sub,token,kid);return[200,{name:u.name,token}]}
    if(old)return[200,await db.enter(old,kid)];
    if(body.name===undefined)return[200,{fresh:true}];
    const name=clean(body.name);if(name.length<2)return[400,{e:'الاسم يحتاج حرفين على الأقل.'}];if(over('rg'+ip,12,4*Q))return[429,{e:'محاولات كثيرة. انتظر ربع ساعة.'}];
    const r=await db.register(name,null,sub,kid);return r?[200,r]:[409,{e:'الاسم محجوز. جرّب اسماً آخر.'}];
  }
  if(path==='daily'){
    const day=today(),[p,b,u]=await Promise.all([db.day(day,()=>makeDay(day)),db.dayTop(day),db.who(token)]),m=u&&await db.dayMine(day,u.id);
    return[200,{day,level:p.level,...b,me:m&&{ms:m.ms,moves:m.moves,rank:m.ms===null?null:m.rank,open:m.ms===null},streak:u?await db.streak(day,u.id):0}]}
  if(path==='hit'){ // the owner's own visits are left out
    if(!['game','site','bot','local','net','day'].includes(body.k))return[400,{}];if(over('h'+ip,300,Q))return[429,{}];
    const u=token&&OWNER?await db.who(token):null;if(isOwner(u))return[200,{}];
    await db.hit(today(),body.k,body.d===true,body.m===true);return[200,{}]}
  if(path==='top')return[200,{top:await db.top()}];
  const u=await db.who(token);if(!u)return[401,{e:'سجّل الدخول من جديد.'}];
  if(path==='me')return[200,{name:u.name,pin:u.pin,google:u.google,owner:isOwner(u),kids:kidsFor(u),...await db.me(u.id)}];
  if(path==='prizes')return[200,await db.prizes(u.id)];
  if(path==='voice')return kidsFor(u)?[200,JSON.parse(VOICE)]:[404,{e:'غير موجود'}];
  if(path==='stats')return isOwner(u)?[200,await db.stats(today())]:[404,{e:'غير موجود'}];
  if(path==='logout'){await db.logout(token);return[200,{}]}
  if(path==='delete'){if(over('d'+u.id,6,Q))return[429,{e:'محاولات كثيرة. انتظر ربع ساعة.'}];return await db.remove(u,digits(body.pin),clean(body.pin))?[200,{}]:[401,{e:'لم يتطابق ما كتبته.'}]}
  if(path==='daystart'){const day=today(),p=await db.day(day,()=>makeDay(day)),m=await db.dayStart(day,u.id);return[200,{day,level:p.level,st:p.st,el:m.el,done:m.ms!==null}]}
  if(path==='dayend'){
    const day=body.day;if(typeof day!=='string'||![today(),new Date(Date.now()+3*3600e3-864e5).toISOString().slice(0,10)].includes(day)||typeof body.moves!=='string'||body.moves.length>12000||!/^(\d\d)+$/.test(body.moves))return[400,{e:'نتيجة غير صالحة.'}];
    const m=await db.dayMine(day,u.id);if(!m)return[400,{e:'لم يبدأ التحدي بعد.'}];if(m.ms!==null)return[200,{ms:m.ms,moves:m.moves,rank:m.rank,streak:await db.streak(today(),u.id)}];
    const p=await db.day(day,()=>makeDay(day)),b=parse(p.st),cap=LEVELS[p.level][2],n=body.moves.length/2;
    for(let i=0;i<n;i++){const x=+body.moves[i*2],y=+body.moves[i*2+1];if(!legal(b,x,y,cap))return[400,{e:'نتيجة غير صالحة.'}];b[y].push(b[x].pop())}
    const ms=Math.max(0,Math.round(m.el-COUNT));if(!solved(b,cap)||ms<n*60)return[400,{e:'نتيجة غير صالحة.'}];
    await db.dayEnd(day,u.id,Math.min(ms,2**31-1),n);const r=await db.dayMine(day,u.id);return[200,{ms:r.ms,moves:r.moves,rank:r.rank,streak:await db.streak(today(),u.id)}]}
  if(path==='match'){ // a game on one device, reported by the page: kept in history, never in the leaderboard
    const {mode,level,target,wins,rounds}=body,int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
    if(!['local','bot'].includes(mode)||!int(level,0,LEVELS.length-1)||!TARGETS.includes(target)||!Array.isArray(wins)||wins.length!==2||!wins.every(w=>int(w,0,target))||wins.filter(w=>w===target).length!==1||!Array.isArray(rounds)||rounds.length!==wins[0]+wins[1]||!rounds.every(r=>r&&int(r.l,0,LEVELS.length-1)&&int(r.p,0,1)&&int(r.ms,500,36e5)))return[400,{e:'نتيجة غير صالحة.'}];
    if(await db.recent(u.id)>=300)return[429,{e:'وصلت حد الحفظ اليومي.'}];
    await db.save(mode,level,target,rounds.map(r=>({l:r.l,p:r.p,ms:r.ms})),[{uid:u.id,name:u.name,wins:wins[0],won:wins[0]===target},{name:mode==='bot'?BOTS[body.bot]?.[0]||'الكمبيوتر':clean(body.other)||'لاعب 2',wins:wins[1],won:wins[1]===target}]);return[200,{}]
  }
  return[404,{e:'غير موجود'}];
}
const srv=http.createServer((q,s)=>{
  const o=q.headers.origin,h={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',vary:'Origin'};
  if(ORIGINS.includes(o)){h['access-control-allow-origin']=o;h['access-control-allow-headers']='content-type,authorization';h['access-control-max-age']='86400'}
  const send=(c,d)=>{if(!s.headersSent){s.writeHead(c,h);s.end(d===undefined?'':JSON.stringify(d))}};
  if(q.method==='OPTIONS')return send(204);
  const m=/^\/api\/([a-z]+)$/.exec(q.url.split('?')[0]);if(!m)return send(q.url==='/'?200:404,{name:'ring-challenge'});
  const reads=['health','me','top','daily','prizes','stats','voice'].includes(m[1]);if(q.method!==(reads?'GET':'POST'))return send(405,{});
  let b='';q.setEncoding('utf8');q.on('data',d=>{b+=d;if(b.length>20000)q.destroy()});
  q.on('end',async()=>{let body={};try{if(b)body=JSON.parse(b);if(!body||typeof body!=='object')throw 0}catch{return send(400,{e:'طلب غير صالح.'})}
    try{send(...await api(q,m[1],body))}catch(e){console.error(m[1],e.code||e.message);send(500,{e:'حدث خطأ في الخادم. حاول مرة أخرى.'})}});
});

/* rooms: the server deals, checks every move and decides who finished first.
   A room plays one game with everybody (free for all, or two teams) or a cup: knock-out duels, several at once. */
const rooms=new Map(),wss=new WebSocketServer({server:srv,path:'/ws',maxPayload:2048,verifyClient:({origin})=>ORIGINS.includes(origin)});
const FORMS=['solo','team','cup'],room_=f=>f==='cup'?CUPMAX:MAXP,PAUSE=+process.env.PAUSE_MS||7000;
const tell=(p,m)=>{if(p.ws?.readyState===1)p.ws.send(JSON.stringify(m))},all=(X,m,not)=>X.ps.forEach(p=>p!==not&&tell(p,m));
const view=R=>({t:'room',code:R.code,host:R.host,opt:R.opt,phase:R.phase,ps:R.ps.map(p=>({id:p.id,name:p.name,u:!!p.uid,cr:p.cr,tm:p.tm,w:p.w,on:!!p.ws}))});
const refresh=R=>all(R,view(R)),stOf=p=>p.b.map(s=>s.join('')).join('.');
function opt(o,old,n=1){
  const fm=FORMS.includes(o?.fm)&&n<=room_(o.fm)?o.fm:old.fm,top=room_(fm);let mx=Number.isInteger(o?.mx)&&o.mx>=2?o.mx:old.mx;if(fm!==old.fm)mx=top;
  return{fm,lv:LEVELS[o?.lv]?+o.lv:old.lv,tg:TARGETS.includes(o?.tg)?o.tg:old.tg,mx:Math.max(n,Math.min(top,mx)),es:typeof o?.es==='boolean'?o.es:old.es,pw:typeof o?.pw==='boolean'?o.pw:old.pw}}
const game=(R,ps)=>{const g={R,ps:[...ps],r:0,log:[],run:false,team:R.opt.fm==='team'};R.games.push(g);ps.forEach(p=>{p.g=g;p.w=0});return g};
function round(g){
  const R=g.R;g.r++;g.lv=R.opt.es?Math.min(LEVELS.length-1,R.opt.lv+g.r-1):R.opt.lv;const [,c,k]=LEVELS[g.lv],seed=crypto.randomInt(2**31);
  g.cap=k;g.t0=Date.now()+COUNT;g.run=true;g.ps.forEach(p=>{p.b=deal(seed,c,k);p.c=[];p.sh=false;p.fz=0;p.ok=false});
  all(g,{t:'round',r:g.r,lv:g.lv,st:stOf(g.ps[0]),tg:R.opt.tg,fm:R.opt.fm,ps:g.ps.map(p=>[p.id,p.w])});
}
const side=(g,p)=>g.team?g.ps.filter(x=>x.tm===p.tm):[p];
/* somebody finished the puzzle; in a team the round is won when the whole team has */
function finish(g,p){
  const ms=Date.now()-g.t0;p.ok=true;g.log.push({l:g.lv,id:p.id,ms});
  if(g.team&&side(g,p).some(x=>!x.ok))return all(g,{t:'fin',p:p.id,ms});
  win(g,p,ms);
}
function win(g,p,ms,walk){
  const R=g.R,won=side(g,p);g.run=false;clearTimeout(g.timer);won.forEach(x=>walk?x.w=Math.max(x.w,R.opt.tg):x.w++);const fin=p.w>=R.opt.tg;
  all(g,{t:'end',p:p.id,ms,walk,w:g.ps.map(x=>[x.id,x.w]),fin});
  if(!fin){g.timer=setTimeout(()=>R.phase==='play'&&round(g),NEXT);if(R.cup)cupTell(R);return}
  if(R.cup)return cupDone(R,g,p);
  R.phase='lobby';R.games=[];g.ps.forEach(x=>x.g=null);keep(R,g.team?'team':'net',g.ps.map(x=>({id:x.id,uid:x.uid,name:x.name,wins:x.w,won:won.includes(x)})),g.log);refresh(R);
}
function keep(R,mode,ps,log){
  if(ps.length<2||!ps.some(x=>x.uid)||!db.on())return;const ids=ps.map(x=>x.id);
  db.save(mode,R.opt.lv,R.opt.tg,log.filter(l=>ids.includes(l.id)).map(l=>({l:l.l,p:ids.indexOf(l.id),ms:l.ms})),ps).then(()=>all(R,{t:'saved'})).catch(e=>console.error('save',e.code||e.message));
}
/* the cup: names stay on the board even after somebody leaves */
const cupTell=(R,x={})=>all(R,{t:'cup',tg:R.opt.tg,stages:R.cup.stages.map(s=>s.map(m=>({a:m.a&&m.a.id,b:m.b&&m.b.id,wa:m.a?m.w?m.sa:m.a.w:0,wb:m.b?m.w?m.sb:m.b.w:0,w:m.w&&m.w.id}))),names:R.cup.names,...x});
function cupStart(R){
  const ps=[...R.ps];for(let i=ps.length-1;i>0;i--){const j=crypto.randomInt(i+1);[ps[i],ps[j]]=[ps[j],ps[i]]}
  R.cup={stages:[],names:Object.fromEntries(ps.map(p=>[p.id,p.name])),all:ps,duels:new Map(),log:[]};let size=2;while(size<ps.length)size*=2;
  const byes=size-ps.length,pairs=[];for(let i=0;i<byes;i++)pairs.push([ps[i],null]);for(let i=byes;i<ps.length;i+=2)pairs.push([ps[i],ps[i+1]]);
  const mix=[];while(pairs.length){mix.push(pairs.shift());if(pairs.length)mix.push(pairs.pop())}cupStage(R,mix);
}
const here=(R,p)=>p&&R.ps.includes(p);
function cupStage(R,pairs){
  const st=pairs.map(([a,b])=>({a,b,w:null,sa:0,sb:0}));R.cup.stages.push(st);R.games=[];const go=[];
  for(const m of st){if(m.a)m.a.w=0;if(m.b)m.b.w=0;if(!m.b||!here(R,m.b))m.w=m.a;else if(!here(R,m.a))m.w=m.b;else{const g=game(R,[m.a,m.b]);g.m=m;go.push(g)}}
  cupTell(R);go.forEach(round);if(!go.length)cupNext(R);
}
function cupDone(R,g,p){const m=g.m;m.sa=m.a.w;m.sb=m.b.w;m.w=p;g.ps.forEach(x=>x.g=null);R.cup.log.push(...g.log);R.cup.duels.set(p.id,(R.cup.duels.get(p.id)||0)+1);cupTell(R);cupNext(R)}
function cupNext(R){
  const st=R.cup.stages.at(-1);if(st.some(m=>!m.w))return;
  if(st.length>1){cupTell(R,{next:PAUSE});R.timer=setTimeout(()=>{if(R.phase!=='play'||!R.cup)return;const w=st.map(m=>m.w),pairs=[];for(let i=0;i<w.length;i+=2)pairs.push([w[i],w[i+1]]);cupStage(R,pairs)},PAUSE);return}
  const c=R.cup,champ=st[0].w;R.phase='lobby';R.games=[];champ.cr=champ.cr||!!champ.uid;cupTell(R,{champ:champ.id});R.cup=null;R.ps.forEach(p=>{p.w=0;p.g=null});
  keep(R,'cup',c.all.map(x=>({id:x.id,uid:x.uid,name:x.name,wins:c.duels.get(x.id)||0,won:x===champ})),c.log);refresh(R);
}
function drop(R,p){
  clearTimeout(p.gone);R.ps=R.ps.filter(x=>x!==p);if(p.ws)p.ws.room=p.ws.seat=null;
  if(!R.ps.length){clearTimeout(R.timer);R.games.forEach(g=>clearTimeout(g.timer));rooms.delete(R.code);return}
  if(R.host===p.id)R.host=(R.ps.find(x=>x.ws)||R.ps[0]).id;
  const g=p.g;p.g=null;let alone=false;
  if(g){
    if(R.cup){const o=g.ps.find(x=>x!==p);win(g,o,0,true)}
    else{g.ps=g.ps.filter(x=>x!==p);
      if(g.ps.length<2){clearTimeout(g.timer);R.phase='lobby';R.games=[];g.run=false;g.ps.forEach(x=>x.g=null);alone=true}
      else if(g.team){const mates=g.ps.filter(x=>x.tm===p.tm);if(!mates.length)win(g,g.ps[0],0,true);else if(g.run&&mates.every(x=>x.ok))win(g,mates[0],Date.now()-g.t0)}}}
  refresh(R);if(alone)all(R,{t:'stop',m:'خرج الجميع من التحدي. بقيت وحدك في الغرفة.'});
}
const seat=(R,ws,p)=>{if(p.ws&&p.ws!==ws){p.ws.room=null;p.ws.close(4001)}clearTimeout(p.gone);p.ws=ws;ws.room=R;ws.seat=p;tell(p,{t:'you',id:p.id,key:p.key,code:R.code});refresh(R);const g=p.g;
  if(g)tell(p,{t:'sync',r:g.r,lv:g.lv,tg:R.opt.tg,fm:R.opt.fm,run:g.run,el:Date.now()-g.t0,ps:g.ps.map(x=>[x.id,x.w]),b:g.ps.map(x=>[x.id,stOf(x)]),c:p.c||[],sh:g.ps.filter(x=>x.sh).map(x=>x.id)});else if(R.cup)cupTell(R)};
const player=(ws,m)=>({id:crypto.randomBytes(4).toString('hex'),key:crypto.randomBytes(16).toString('hex'),name:ws.user?.name||clean(m.name)||'ضيف',uid:ws.user?.id||null,cr:!!ws.user?.crown,tm:0,g:null,w:0,b:[],c:[],sh:false,fz:0,ok:false});
async function on(ws,m){
  const R=ws.room,me=ws.seat,no=e=>ws.send(JSON.stringify({t:'err',e}));
  if(m.t==='ping')return ws.send('{"t":"pong"}');
  if(m.t==='hi'){if(m.token&&await db.init().catch(()=>false)){ws.user=await db.who(m.token).catch(()=>null);if(ws.user)ws.user.crown=await db.crown(ws.user.id).catch(()=>false)}return}
  if(m.t==='create'){
    if(R)return;if(rooms.size>=400||over('mk'+ws.ip,30,Q))return no('الغرف كثيرة الآن. حاول بعد قليل.');
    let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));
    const p=player(ws,m),r={code,host:p.id,opt:opt(m.opt,{fm:'solo',lv:3,tg:3,mx:MAXP,es:false,pw:true}),phase:'lobby',ps:[p],games:[],cup:null};rooms.set(code,r);return seat(r,ws,p)}
  if(m.t==='join'||m.t==='back'){
    if(R)return;if(over('jn'+ws.ip,80,Q))return no('محاولات كثيرة. انتظر قليلاً.');
    const r=rooms.get(digits(m.code));if(!r)return m.t==='back'?ws.send('{"t":"lost"}'):no('لا توجد غرفة بهذا الرمز.');
    if(m.t==='back'){const p=r.ps.find(x=>x.key===m.key);return p?seat(r,ws,p):ws.send('{"t":"lost"}')}
    const mine=ws.user&&r.ps.find(x=>x.uid===ws.user.id);if(mine)return mine.ws?no('حسابك موجود في هذه الغرفة من جهاز آخر.'):seat(r,ws,mine);
    if(r.phase==='play')return no('بدأ التحدي في هذه الغرفة. انتظر حتى ينتهي ثم حاول.');if(r.ps.length>=r.opt.mx)return no('الغرفة ممتلئة.');
    const p=player(ws,m),base=p.name;for(let i=2;r.ps.some(x=>x.name===p.name);i++)p.name=base.slice(0,12)+' '+i;p.tm=r.ps.filter(x=>x.tm===0).length>r.ps.filter(x=>x.tm===1).length?1:0;r.ps.push(p);return seat(r,ws,p)}
  if(!R||!me)return;const g=me.g;
  if(m.t==='leave')return drop(R,me);
  if(m.t==='mv'){
    if(!g?.run||m.r!==g.r)return;const a=m.a,b=m.b;if(Date.now()<g.t0-150||Date.now()<me.fz-250||!Number.isInteger(a)||!Number.isInteger(b)||!legal(me.b,a,b,g.cap))return tell(me,{t:'fix',st:stOf(me)});
    me.b[b].push(me.b[a].pop());all(g,{t:'mv',p:me.id,a,b,r:g.r},me);if(solved(me.b,g.cap))return finish(g,me);
    if(R.opt.pw&&me.b[b].length===g.cap&&me.b[b].every(k=>k===me.b[b][0])){const k=drawCard(crypto.randomInt(1000)/1000);if(k==='shield'){me.sh=true;all(g,{t:'shield',p:me.id})}else if(me.c.length<2){me.c.push(k);tell(me,{t:'cards',c:me.c,k})}}return}
  if(m.t==='use'){
    if(!g?.run||m.r!==g.r||!Number.isInteger(m.i)||!me.c[m.i])return;const foes=g.ps.filter(p=>p!==me&&p.ws&&!p.ok&&!(g.team&&p.tm===me.tm));if(!foes.length)return;
    const k=me.c.splice(m.i,1)[0],to=foes.sort((a,b)=>progress(b.b)-progress(a.b))[0],block=to.sh;if(block)to.sh=false;else if(k==='ice')to.fz=Date.now()+CARDS.ice.ms;
    tell(me,{t:'cards',c:me.c});return all(g,{t:'hit',k,by:me.id,p:to.id,block})}
  if(R.phase!=='lobby')return;
  if(m.t==='team'){const p=R.ps.find(x=>x.id===m.id);if(p&&(p===me||R.host===me.id)){p.tm=1-p.tm;refresh(R)}return}
  if(R.host!==me.id)return;
  if(m.t==='opt'){R.opt=opt(m.opt,R.opt,R.ps.length);return refresh(R)}
  if(m.t==='kick'){const p=R.ps.find(x=>x.id===m.id&&x!==me);if(p){tell(p,{t:'lost',e:'أخرجك المضيف من الغرفة.'});drop(R,p)}return}
  if(m.t==='start'){
    const on_=R.ps.filter(p=>p.ws),n=on_.length,t1=on_.filter(p=>p.tm).length;if(n<2)return no('تحتاج لاعباً آخر على الأقل.');
    if(R.opt.fm==='team'&&t1*2!==n)return no('يجب أن يتساوى عدد الفريقين.');if(R.opt.fm==='cup'&&n<3)return no('البطولة تحتاج 3 لاعبين على الأقل.');
    R.ps.filter(p=>!p.ws).forEach(p=>drop(R,p));clearTimeout(R.timer);R.phase='play';R.games=[];R.cup=null;refresh(R);R.opt.fm==='cup'?cupStart(R):round(game(R,R.ps))}
}
wss.on('connection',(ws,q)=>{
  ws.ip=ipOf(q);ws.alive=true;if(over('ws'+ws.ip,150,Q))return ws.close(4008);let line=Promise.resolve(),n=0,t=Date.now();
  ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
  ws.on('message',d=>{ws.alive=true;if(Date.now()-t>1000){t=Date.now();n=0}if(++n>40)return ws.close(4008);let m;try{m=JSON.parse(d)}catch{return}if(!m||typeof m!=='object')return;line=line.then(()=>on(ws,m)).catch(e=>console.error('ws',e.message))});
  ws.on('close',()=>{const R=ws.room,p=ws.seat;if(!R||!p||p.ws!==ws)return;p.ws=null;p.gone=setTimeout(()=>drop(R,p),R.phase==='play'?GRACE/2:GRACE);refresh(R)});
});
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),25000).unref();
srv.listen(PORT,()=>console.log('listening',PORT));db.init().then(r=>console.log('db',r)).catch(e=>console.error('db init',e.code||e.message));
process.on('SIGTERM',()=>{wss.clients.forEach(w=>w.close(1012));srv.close();setTimeout(()=>process.exit(0),1500)});
