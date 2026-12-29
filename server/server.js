const http=require('http'),crypto=require('crypto'),{WebSocketServer}=require('ws'),db=require('./db');
const {deal,solved,legal,LEVELS,BOTS,TARGETS,MAXP,CARDS,drawCard,progress}=require('../public/core.js');
const PORT=process.env.PORT||8787,ORIGINS=(process.env.ORIGINS||'https://ring-challenge.onrender.com').split(',');
const GOOGLE=process.env.GOOGLE_CLIENT_ID||'',verify=require('./google');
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
    let sub;try{sub=await verify(body.credential,GOOGLE)}catch(e){console.error('google',e.message);return[401,{e:'لم نتمكن من التحقق من حساب Google. حاول مرة أخرى.'}]}
    const old=await db.byGoogle(sub),u=await db.who(token);
    if(u){if(old&&old.id!==u.id)return[409,{e:'حساب Google هذا مرتبط بلاعب آخر.'}];await db.link(u.id,sub);return[200,{name:u.name,token}]}
    if(old)return[200,await db.enter(old)];
    if(body.name===undefined)return[200,{fresh:true}];
    const name=clean(body.name);if(name.length<2)return[400,{e:'الاسم يحتاج حرفين على الأقل.'}];if(over('rg'+ip,12,4*Q))return[429,{e:'محاولات كثيرة. انتظر ربع ساعة.'}];
    const r=await db.register(name,null,sub);return r?[200,r]:[409,{e:'الاسم محجوز. جرّب اسماً آخر.'}];
  }
  if(path==='daily'){
    const day=today(),[p,b,u]=await Promise.all([db.day(day,()=>makeDay(day)),db.dayTop(day),db.who(token)]),m=u&&await db.dayMine(day,u.id);
    return[200,{day,level:p.level,...b,me:m&&{ms:m.ms,moves:m.moves,rank:m.ms===null?null:m.rank,open:m.ms===null},streak:u?await db.streak(day,u.id):0}]}
  if(path==='top')return[200,{top:await db.top()}];
  const u=await db.who(token);if(!u)return[401,{e:'سجّل الدخول من جديد.'}];
  if(path==='me')return[200,{name:u.name,pin:u.pin,google:u.google,...await db.me(u.id)}];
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
  const reads=['health','me','top','daily'].includes(m[1]);if(q.method!==(reads?'GET':'POST'))return send(405,{});
  let b='';q.setEncoding('utf8');q.on('data',d=>{b+=d;if(b.length>20000)q.destroy()});
  q.on('end',async()=>{let body={};try{if(b)body=JSON.parse(b);if(!body||typeof body!=='object')throw 0}catch{return send(400,{e:'طلب غير صالح.'})}
    try{send(...await api(q,m[1],body))}catch(e){console.error(m[1],e.code||e.message);send(500,{e:'حدث خطأ في الخادم. حاول مرة أخرى.'})}});
});

/* rooms: the server deals, checks every move and decides who finished first */
const rooms=new Map(),wss=new WebSocketServer({server:srv,path:'/ws',maxPayload:2048,verifyClient:({origin})=>ORIGINS.includes(origin)});
const tell=(p,m)=>{if(p.ws?.readyState===1)p.ws.send(JSON.stringify(m))},all=(R,m,not)=>R.ps.forEach(p=>p!==not&&tell(p,m));
const view=R=>({t:'room',code:R.code,host:R.host,opt:R.opt,phase:R.phase,ps:R.ps.map(p=>({id:p.id,name:p.name,u:!!p.uid,w:p.w,on:!!p.ws}))});
const refresh=R=>all(R,view(R));
const opt=(o,old)=>({lv:LEVELS[o?.lv]?+o.lv:old.lv,tg:TARGETS.includes(o?.tg)?o.tg:old.tg,mx:Number.isInteger(o?.mx)&&o.mx>=2&&o.mx<=MAXP?o.mx:old.mx,es:typeof o?.es==='boolean'?o.es:old.es,pw:typeof o?.pw==='boolean'?o.pw:old.pw});
const stOf=p=>p.b.map(s=>s.join('')).join('.');
function round(R){
  R.r++;R.lv=R.opt.es?Math.min(LEVELS.length-1,R.opt.lv+R.r-1):R.opt.lv;const [,c,k]=LEVELS[R.lv],seed=crypto.randomInt(2**31);
  R.cap=k;R.t0=Date.now()+COUNT;R.run=true;R.ps.forEach(p=>{p.b=deal(seed,c,k);p.c=[];p.sh=false;p.fz=0});all(R,{t:'round',r:R.r,lv:R.lv,st:stOf(R.ps[0]),tg:R.opt.tg});
}
function win(R,p){
  R.run=false;p.w++;const ms=Date.now()-R.t0,fin=p.w>=R.opt.tg;R.log.push({l:R.lv,id:p.id,ms});all(R,{t:'end',p:p.id,ms,w:R.ps.map(x=>[x.id,x.w]),fin});
  if(!fin){R.timer=setTimeout(()=>R.phase==='play'&&round(R),NEXT);return}
  R.phase='lobby';const ps=R.ps.map(x=>({uid:x.uid,name:x.name,wins:x.w,won:x===p})),ids=R.ps.map(x=>x.id);
  if(ps.some(x=>x.uid)&&db.on())db.save('net',R.opt.lv,R.opt.tg,R.log.map(l=>({l:l.l,p:ids.indexOf(l.id),ms:l.ms})),ps).then(()=>all(R,{t:'saved'})).catch(e=>console.error('save',e.code||e.message));
  refresh(R);
}
function drop(R,p){
  clearTimeout(p.gone);R.ps=R.ps.filter(x=>x!==p);if(p.ws)p.ws.room=p.ws.seat=null;
  if(!R.ps.length){clearTimeout(R.timer);rooms.delete(R.code);return}
  if(R.host===p.id)R.host=(R.ps.find(x=>x.ws)||R.ps[0]).id;
  const alone=R.phase==='play'&&R.ps.length<2;if(alone){clearTimeout(R.timer);R.phase='lobby';R.run=false;}
  refresh(R);if(alone)all(R,{t:'stop',m:'خرج الجميع من التحدي. بقيت وحدك في الغرفة.'});
}
const seat=(R,ws,p)=>{if(p.ws&&p.ws!==ws){p.ws.room=null;p.ws.close(4001)}clearTimeout(p.gone);p.ws=ws;ws.room=R;ws.seat=p;tell(p,{t:'you',id:p.id,key:p.key,code:R.code});refresh(R);
  if(R.phase==='play')tell(p,{t:'sync',r:R.r,lv:R.lv,tg:R.opt.tg,run:R.run,el:Date.now()-R.t0,b:R.ps.map(x=>[x.id,stOf(x)]),c:p.c||[],sh:R.ps.filter(x=>x.sh).map(x=>x.id)})};
const player=(ws,m)=>({id:crypto.randomBytes(4).toString('hex'),key:crypto.randomBytes(16).toString('hex'),name:ws.user?.name||clean(m.name)||'ضيف',uid:ws.user?.id||null,w:0,b:[],c:[],sh:false,fz:0});
async function on(ws,m){
  const R=ws.room,me=ws.seat,no=e=>ws.send(JSON.stringify({t:'err',e}));
  if(m.t==='ping')return ws.send('{"t":"pong"}');
  if(m.t==='hi'){if(m.token&&await db.init().catch(()=>false))ws.user=await db.who(m.token).catch(()=>null);return}
  if(m.t==='create'){
    if(R)return;if(rooms.size>=400||over('mk'+ws.ip,30,Q))return no('الغرف كثيرة الآن. حاول بعد قليل.');
    let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));
    const p=player(ws,m),r={code,host:p.id,opt:opt(m.opt,{lv:3,tg:3,mx:MAXP,es:false,pw:true}),phase:'lobby',ps:[p],r:0,log:[],run:false};rooms.set(code,r);return seat(r,ws,p)}
  if(m.t==='join'||m.t==='back'){
    if(R)return;if(over('jn'+ws.ip,60,Q))return no('محاولات كثيرة. انتظر قليلاً.');
    const r=rooms.get(digits(m.code));if(!r)return m.t==='back'?ws.send('{"t":"lost"}'):no('لا توجد غرفة بهذا الرمز.');
    if(m.t==='back'){const p=r.ps.find(x=>x.key===m.key);return p?seat(r,ws,p):ws.send('{"t":"lost"}')}
    const mine=ws.user&&r.ps.find(x=>x.uid===ws.user.id);if(mine)return mine.ws?no('حسابك موجود في هذه الغرفة من جهاز آخر.'):seat(r,ws,mine);
    if(r.phase==='play')return no('بدأ التحدي في هذه الغرفة. انتظر حتى ينتهي ثم حاول.');if(r.ps.length>=r.opt.mx)return no('الغرفة ممتلئة.');
    const p=player(ws,m),base=p.name;for(let i=2;r.ps.some(x=>x.name===p.name);i++)p.name=base.slice(0,12)+' '+i;r.ps.push(p);return seat(r,ws,p)}
  if(!R||!me)return;
  if(m.t==='leave')return drop(R,me);
  if(m.t==='mv'){
    if(!R.run||m.r!==R.r)return;const a=m.a,b=m.b;if(Date.now()<R.t0-150||Date.now()<me.fz-250||!Number.isInteger(a)||!Number.isInteger(b)||!legal(me.b,a,b,R.cap))return tell(me,{t:'fix',st:stOf(me)});
    me.b[b].push(me.b[a].pop());all(R,{t:'mv',p:me.id,a,b,r:R.r},me);if(solved(me.b,R.cap))return win(R,me);
    if(R.opt.pw&&me.b[b].length===R.cap&&me.b[b].every(k=>k===me.b[b][0])){const k=drawCard(crypto.randomInt(1000)/1000);if(k==='shield'){me.sh=true;all(R,{t:'shield',p:me.id})}else if(me.c.length<2){me.c.push(k);tell(me,{t:'cards',c:me.c,k})}}return}
  if(m.t==='use'){
    if(!R.run||m.r!==R.r||!me.c[m.i]||!Number.isInteger(m.i))return;const foes=R.ps.filter(p=>p!==me&&p.ws);if(!foes.length)return;
    const k=me.c.splice(m.i,1)[0],to=foes.sort((a,b)=>progress(b.b)-progress(a.b))[0],block=to.sh;if(block)to.sh=false;else if(k==='ice')to.fz=Date.now()+CARDS.ice.ms;
    tell(me,{t:'cards',c:me.c});return all(R,{t:'hit',k,by:me.id,p:to.id,block})}
  if(R.host!==me.id||R.phase!=='lobby')return;
  if(m.t==='opt'){R.opt=opt(m.opt,R.opt);R.opt.mx=Math.max(R.opt.mx,R.ps.length);return refresh(R)}
  if(m.t==='kick'){const p=R.ps.find(x=>x.id===m.id&&x!==me);if(p){tell(p,{t:'lost',e:'أخرجك المضيف من الغرفة.'});drop(R,p)}return}
  if(m.t==='start'){R.ps.filter(p=>!p.ws).forEach(p=>drop(R,p));if(R.ps.length<2)return no('تحتاج لاعباً آخر على الأقل.');R.phase='play';R.r=0;R.log=[];R.ps.forEach(p=>p.w=0);refresh(R);round(R)}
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
