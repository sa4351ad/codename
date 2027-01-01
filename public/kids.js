/* The children's mode: two to four poles, no clock, no losing. Loaded only for the accounts the server allows; the children's names come from there. */
window.KidsMode=(()=>{'use strict';
const INK='#3a2338';
/* ---------- the two cartoon characters, drawn here: who, outfit, mood ---------- */
const OUTFITS={girl:['فستان مخملي','فستان الوردة','سترة وردية','بطلة خارقة','رائدة فضاء'],boy:['قميص اللعب','ثوب وسديري','ثوب وشماغ','بطل خارق','رائد فضاء']},NEED=[0,0,0,4,8];
let uid=0;
const P=(d,f,s='')=>`<path d="${d}" fill="${f}" ${s}/>`,C=(x,y,r,f,s='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`,E=(x,y,a,b,f,s='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s}/>`;
const LN=`stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const star=(x,y,r,f,s='')=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.46:r;d+=(i?'L':'M')+(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1)}return P(d+'z',f,s)};
const flower=(x,y,r,f)=>[0,1,2,3,4].map(i=>C(x+Math.cos(i*1.257)*r*.62,y+Math.sin(i*1.257)*r*.62,r*.5,f,`stroke="${INK}" stroke-width="2"`)).join('')+C(x,y,r*.36,'#ffd24a');
function doll(who,o=0,mood='idle'){
  const g=who==='girl',skin=g?'#edbf98':'#e6b48a',shade=g?'#c98f68':'#bd8059',hair=g?'#2a1c1c':'#3a2a24',hi=g?'#57403c':'#5e483d',id='k'+uid++;
  const A=mood==='cheer'||mood==='win',space=o===4,hero=o===3,shem=!g&&o===2;
  const cloth=g?['#8e2139','#fffaf3','#f3b6c4','#7a4fd0','#f4f6fb'][o]:['#fbfbfb','#40434f','#ffffff','#2c6fd6','#f4f6fb'][o],sleeve=g?cloth:o===1?'#40434f':cloth;
  const arm=(x1,y1,x2,y2,cx,cy)=>`<path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}" fill="none" stroke="${sleeve}" stroke-width="15" stroke-linecap="round"/>`+C(x2,y2,9,space?'#ff8a3d':skin,LN);
  const L=A?[74,166,30,128,40,158]:mood==='think'?[74,166,84,152,48,186]:[74,166,56,198,58,178],R=A||mood==='wave'?[126,166,170,128,160,158]:[126,166,144,198,142,178];
  let back='',body='',front='';
  if(hero)back+=P('M76 158Q40 200 34 240Q66 228 100 236Q134 228 166 240Q160 200 124 158z',g?'#ff6fa3':'#e2322f',LN);
  if(space)back+=`<rect x="62" y="160" width="76" height="54" rx="14" fill="#9aa8c4" ${LN}/>`;
  const legs=(c,shoe)=>`<rect x="80" y="210" width="15" height="30" rx="6" fill="${c}" ${LN}/><rect x="105" y="210" width="15" height="30" rx="6" fill="${c}" ${LN}/>`+E(85,242,13,7.5,shoe,LN)+E(115,242,13,7.5,shoe,LN);
  if(hero||space){
    body+=legs(cloth,hero?(g?'#ff6fa3':'#e2322f'):'#ff8a3d')+P('M74 160Q100 148 126 160L130 218Q100 226 70 218z',cloth,LN);
    body+=hero?star(100,186,15,'#ffd24a',LN)+P('M70 208Q100 216 130 208L130 216Q100 224 70 216z','#ffd24a',LN):`<rect x="84" y="178" width="32" height="20" rx="5" fill="#35507c" ${LN}/>`+C(93,188,3.5,'#ff6a5e')+C(104,188,3.5,'#ffd24a')+P('M71 208h58','none','stroke="#ff8a3d" stroke-width="5"');
  }else if(g){
    body+=legs(skin,['#5b1226','#ffffff','#d9748b'][o])+P('M76 160Q100 150 124 160L146 222Q100 236 54 222z',cloth,LN);
    if(o===0)body+=P('M61 205Q100 218 139 205','none','stroke="#b23c56" stroke-width="4" stroke-linecap="round"')+P('M69 184Q100 194 131 184','none','stroke="#b23c56" stroke-width="3"');
    if(o===1)body+=P('M72 182Q100 192 128 182L130 190Q100 200 70 190z','#ffd9e3',`stroke="${INK}" stroke-width="2"`)+[70,90,110,130].map(x=>C(x,214,4,'#ffd9e3')).join('');
    if(o===2)body+=P('M100 156V230','none',`stroke="${INK}" stroke-width="2.500"`)+[178,194,210].map(y=>C(106,y,3,'#fff',`stroke="${INK}" stroke-width="1.500"`)).join('');
  }else if(o===0){
    body+=legs('#4d8fd6','#31405e')+P('M70 200H130L128 220H103L100 212L97 220H72z','#4d8fd6',LN)+P('M74 160Q100 150 126 160L130 206Q100 212 70 206z',cloth,LN)+P('M71 198Q100 205 129 198','none','stroke="#2a2a33" stroke-width="5"')+star(100,182,10,'#ffd24a',`stroke="${INK}" stroke-width="2"`);
  }else{
    body+=E(85,242,13,7,'#7a4a2c',LN)+E(115,242,13,7,'#7a4a2c',LN)+P('M75 160Q100 150 125 160L138 234Q100 242 62 234z',cloth,LN)+P('M100 156V200','none',`stroke="${o===1?'#1f212a':'#c9ccd8'}" stroke-width="2.500"`);
    if(o===1)body+=P('M76 158L66 212Q78 217 90 216L92 156z','#e6d8bd',LN)+P('M124 158L134 212Q122 217 110 216L108 156z','#e6d8bd',LN);
  }
  // hair behind the head
  if(g&&!space){
    if(o===1||o===2&&0)back+=P('M46 84Q26 130 42 178Q56 190 66 172L134 172Q146 190 158 178Q174 130 154 84z',hair,LN);
    else if(o===2)back+=C(150,42,18,hair,LN)+C(50,42,18,hair,LN);
    else back+=[1,-1].map(m=>`<g transform="translate(${m<0?200:0} 0) scale(${m} 1)">`+P('M60 40Q22 36 19 82Q18 112 26 134Q28 152 12 166Q34 172 44 156Q52 142 47 116Q44 88 62 60z',hair,LN)+P('M50 50Q30 60 31 92Q32 118 37 136M58 52Q42 66 41 96','none',`stroke="${hi}" stroke-width="3" stroke-linecap="round"`)+'</g>').join('');
  }
  if(shem)back+=P('M40 84Q34 30 100 28Q166 30 160 84Q168 140 150 176Q136 184 128 166H72Q64 184 50 176Q32 140 40 84z',`url(#${id})`,LN);
  let head=(shem?'':E(47,104,9,12,skin,LN)+E(153,104,9,12,skin,LN)+P('M44 99q4 4 1 10M156 99q-4 4-1 10','none',`stroke="${shade}" stroke-width="2.500" stroke-linecap="round"`))+
    (g?P('M45 92Q45 40 100 40Q155 40 155 92Q160 122 137 140Q119 151 100 151Q81 151 63 140Q40 122 45 92z',skin,LN):P('M49 90Q48 36 100 36Q152 36 151 90Q152 122 131 141Q116 152 100 152Q84 152 69 141Q48 122 49 90z',skin,LN));
  // face: high forehead, near-black eyes, full brows, round nose, full lips with little milk teeth
  const closed=A,LIP='#e0958a',eye=m=>closed?P('M65 102Q77 90 89 102','none',`stroke="${INK}" stroke-width="4.500" stroke-linecap="round"`):
    `<g class="blink">`+P(g?'M64 100Q68 88 79 88Q89 89 91 101Q86 110 77 110Q68 109 64 100z':'M64 99Q69 89 79 89Q89 90 91 102Q85 110 77 109Q68 108 64 99z','#fff')+C(78+m*(mood==='think'?3:0),98.5-(mood==='think'?2:0),9.2,'#2b1813')+P('M71 101Q78 110 85 101Q84 107 78 107.500Q72 107 71 101z','#704534')+
    P(g?'M62 101Q66 87 79 86.500Q90 87 92 101':'M65.500 96Q70 88 79 87.500Q88 88 91 97','none',`stroke="${INK}" stroke-width="${g?4:3.4}" stroke-linecap="round"`)+(g?P('M62 99l-5-3M66 92.500l-4-4','none',`stroke="${INK}" stroke-width="3" stroke-linecap="round"`):'')+'</g>';
  const big=x=>`<g transform="translate(78 99) scale(1.22) translate(-78 -99)">${x}</g>`,half=(m,x)=>m>0?x:`<g transform="translate(200 0) scale(-1 1)">${x}</g>`,glint=closed?'':`<g class="blink">${C(82,93,4.200,'#fff')+C(74,104,2,'#fff')+C(126,93,4.200,'#fff')+C(118,104,2,'#fff')}</g>`,brow=P(g?'M89 75Q76 68.500 60 78Q76 73 88 79.500Q91 78 89 75z':'M88 73.500Q75 67 60 77.500Q75 71 87 77Q90 76 88 73.500z',hair);
  let face=half(1,big(eye(1))+brow)+half(-1,big(eye(-1))+brow)+glint+E(61,121,10,6.500,'#f08a7c','opacity=".42"')+E(139,121,10,6.500,'#f08a7c','opacity=".42"')+
    (g?E(100,110.500,8,6.500,'#f6d0ad')+P('M91 114q1-4 4-3M109 114q-1-4-4-3M95 117q5 3 10 0','none',`stroke="${shade}" stroke-width="2.800" stroke-linecap="round"`):E(100,110,10,7.500,'#f2c69f')+P('M88 115q0-6 5-5M112 115q0-6-5-5M93 118.500q7 4 14 0','none',`stroke="${shade}" stroke-width="3" stroke-linecap="round"`))+E(98,107,3,2.200,'#fff','opacity=".55"');
  const teeth=(y,w)=>`<rect x="${100-w}" y="${y}" width="${w-.5}" height="4.500" rx="1.800" fill="#fff"/><rect x="100.500" y="${y}" width="${w-.5}" height="4.500" rx="1.800" fill="#fff"/>`,LS='stroke="#9c5148" stroke-width="2" stroke-linejoin="round"';
  face+=A?P('M78 121Q100 127 122 121Q119 147 100 147Q81 147 78 121z',LIP,LS)+P('M81 124Q100 129.500 119 124Q116 143.500 100 143.500Q84 143.500 81 124z','#7c2335')+teeth(127.500,6.500)+P('M90 138Q100 132 110 138Q106 142 100 142Q94 142 90 138z','#f08a94'):
    mood==='wow'?E(100,133,8.500,9.500,LIP,LS)+E(100,133,4.800,5.800,'#7c2335'):
    mood==='think'?P('M90 131Q96 128 100 129.500Q104 128 110 130Q106 136 100 136Q94 136 90 131z',LIP)+P('M88 130Q100 135 112 128.500','none','stroke="#8f3a48" stroke-width="2.200" stroke-linecap="round"'):
    g?P('M86 126Q100 131 114 126Q111 140.500 100 140.500Q89 140.500 86 126z',LIP,LS)+P('M89 128.500Q100 132.500 111 128.500Q108 137 100 137Q92 137 89 128.500z','#7c2335')+teeth(130.500,4.600):
    P('M80 124Q100 131 120 124Q117 144 100 144Q83 144 80 124z',LIP,LS)+P('M83 127Q100 133 117 127Q113 140.500 100 140.500Q87 140.500 83 127z','#7c2335')+teeth(130.500,6)+P('M92 137.500q8 2 16 0','none','stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"');
  // hair in front
  if(shem)front+=P('M44 98Q40 36 100 34Q160 36 156 98Q152 72 128 60Q100 51 72 60Q48 72 44 98z',`url(#${id})`,LN)+`<path d="M47 52Q100 26 153 52" fill="none" stroke="#17171d" stroke-width="9" stroke-linecap="round"/><path d="M46 62Q100 37 154 62" fill="none" stroke="#17171d" stroke-width="7" stroke-linecap="round"/>`;
  else if(g)front+=o===1?P('M44 98Q34 32 100 30Q166 32 156 98Q154 74 136 62Q116 56 108 50Q94 62 70 65Q48 72 44 98z',hair,LN)+P('M62 46Q82 35 104 38M118 44Q138 50 146 68','none',`stroke="${hi}" stroke-width="4" stroke-linecap="round"`):
    P('M45 94Q36 30 100 29Q164 30 155 94Q153 72 132 59Q100 49 68 59Q47 72 45 94z',hair,LN)+P('M100 31V50M84 33Q78 44 76 54M116 33Q122 44 124 54M66 42Q58 54 55 68M134 42Q142 54 145 68','none',`stroke="${hi}" stroke-width="2.500" stroke-linecap="round"`)+P('M70 59q-1 3-3 4M130 59q1 3 3 4','none',`stroke="${hair}" stroke-width="2" stroke-linecap="round"`);
  else{ // close-cropped tight curls
    let edge='',dots='';for(let i=0;i<=22;i++){const a=Math.PI*(.965+i*1.07/22);edge+=C((100+Math.cos(a)*52.500).toFixed(1),(86+Math.sin(a)*54).toFixed(1),5.200,hair,`stroke="${INK}" stroke-width="2.500"`)}
    for(let i=0;i<34;i++){const a=Math.PI*(1.03+(i*.618%1)*.94),q=.93+(i*.37%1)*.1;dots+=P(`M${(100+Math.cos(a)*48*q-2.5).toFixed(1)} ${(85+Math.sin(a)*50*q+5*Math.abs(Math.cos(a))).toFixed(1)}q2.500-4 5 0`,'none',`stroke="${hi}" stroke-width="2" stroke-linecap="round"`)}
    front+=edge+P('M46 100Q40 31 100 31Q160 31 154 100L148 98Q150 76 138 63Q128 55 112 53.500Q96 58 82 56Q66 57 59 66Q51 78 52 98z',hair)+P('M52 98Q51 78 59 66Q66 57 82 56Q96 58 112 53.500Q128 55 138 63Q150 76 148 98','none',`stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"`)+dots}
  if(g){
    if(o===0||hero)front+=[[58,42,-28],[142,42,28]].map(([x,y,t])=>`<g transform="translate(${x} ${y}) rotate(${t})">`+P('M0 0Q-16-13-17-2Q-17 10 0 3Q17 10 17-2Q16-13 0 0z','#f08aa0',LN)+C(0,1,4.500,'#e06c86',LN)+'</g>').join('');
    if(o===1)front+=flower(146,54,19,'#fff');
    if(o===2)front+=flower(82,30,21,'#fff');
    if(hero)front+=P('M70 50Q100 34 130 50L124 58Q100 46 76 58z','#ffd24a',LN)+star(100,44,10,'#ff6fa3',`stroke="${INK}" stroke-width="2"`);
  }else if(hero)front+=P('M48 78Q100 52 152 78L151 88Q100 64 49 88z','#e2322f',LN)+star(100,68,10,'#ffd24a',`stroke="${INK}" stroke-width="2"`);
  // collars sit over the chin
  let neck='';if(g&&!hero&&!space)neck=o===0?[1,-1].map(m=>`<g transform="translate(${m<0?200:0} 0) scale(${m} 1)">`+[[62,160],[62,169],[67,176],[75,180],[84,179],[91,173],[96,165]].map(([x,y])=>C(x,y,5,'#fff',`stroke="${INK}" stroke-width="2"`)).join('')+P('M70 149Q86 150 100 158Q92 176 78 177Q62 174 63 158z','#fff')+flower(75,164,6,'#f6dfe5').replaceAll(`stroke="${INK}" stroke-width="2"`,'')+flower(87,164,4.5,'#f6dfe5').replaceAll(`stroke="${INK}" stroke-width="2"`,'')+'</g>').join(''):o===1?P('M82 154Q100 178 118 154','none','stroke="#e0a72c" stroke-width="3"')+C(100,168,5,'#ffd24a',`stroke="${INK}" stroke-width="2"`):P('M74 157Q88 148 100 156Q112 148 126 157L116 171L100 160L84 171z','#fff',LN);
  else if(!g&&o===0)neck=P('M82 154Q100 166 118 154','none','stroke="#2a2a33" stroke-width="5" stroke-linecap="round"');
  else if(!g&&(o===1||shem))neck=P('M86 153L100 163L114 153','none',`stroke="${INK}" stroke-width="3" stroke-linejoin="round"`);
  if(space)front+=C(100,92,67,'#bfe6ff','opacity=".1"')+C(100,92,67,'none','stroke="#fff" stroke-width="8"')+C(100,92,71,'none',`stroke="${INK}" stroke-width="2.500"`)+P('M56 62Q66 44 84 38','none','stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"');
  const arms=`<g class="al">${arm(...L)}</g><g class="ar">${arm(...R)}</g>`;
  return`<svg class="doll ${mood}" viewBox="0 0 200 254" aria-hidden="true"><defs><pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#fff"/><rect width="6" height="6" fill="#d22f3c"/><rect x="6" y="6" width="6" height="6" fill="#d22f3c"/></pattern></defs>${E(100,246,50,6,'#000','opacity=".14"')}<g class="all">${back}${mood==='think'?arm(...R)+body:arms+body}<g class="hd">${head}${neck}${face}${front}</g>${mood==='think'?arm(...L):''}</g></svg>`;
}
/* ---------- the puzzles: [poles, colours, rings of each, room on a pole, how many moves away] ---------- */
const STAGES=[[2,1,2,2,1],[2,2,2,3,1],[2,1,3,3,1],[2,2,3,4,2],[3,2,2,2,3],[3,2,2,3,3],[3,2,3,3,4],[3,2,3,3,6],[4,3,2,2,4],[4,3,2,2,6],[4,3,3,3,6],[4,3,3,3,8]],LAND=[['عمودان','#ffb3c7'],['ثلاثة أعمدة','#ffd76e'],['أربعة أعمدة','#9be2b4']];
const done=p=>{const seen={};return p.every(s=>{if(!s.length)return true;if(seen[s[0]])return false;seen[s[0]]=1;return s.every(c=>c===s[0])})};
const key=p=>p.map(s=>s.join('')).join('.'),open=k=>k.split('.').map(s=>[...s].map(Number)),maps={};
/* every position and its distance from "finished": moves can be undone, so one search outward from the finished ones covers all */
function distances([n,c,k,cap]){
  const id=[n,c,k,cap].join();if(maps[id])return maps[id];const d=new Map();let edge=[];
  (function put(i,p){if(i===c){const s=key(p);if(!d.has(s)){d.set(s,0);edge.push(s)}return}for(let a=0;a<n;a++)if(!p[a].length){const q=p.slice();q[a]=Array(k).fill(i);put(i+1,q)}})(0,Array.from({length:n},()=>[]));
  for(let t=1;edge.length;t++){const next=[];for(const s of edge){const p=s.split('.');for(let a=0;a<n;a++)if(p[a])for(let b=0;b<n;b++)if(a!==b&&p[b].length<cap){const q=p.slice();q[b]+=q[a].slice(-1);q[a]=q[a].slice(0,-1);const r=q.join('.');if(!d.has(r)){d.set(r,t);next.push(r)}}}edge=next}
  return maps[id]=d}
function deal(st){const d=distances(STAGES[st]),far=Math.min(STAGES[st][4],Math.max(...new Set(d.values()))),all=[...d].filter(x=>x[1]===far);return open(all[Math.floor(Math.random()*all.length)][0])}
/* ---------- words: always kind ---------- */
const SAY={
  girl:{hi:['هيا نلعب يا %!','جاهزة يا %؟'],good:['أحسنتِ يا %!','أنتِ بطلة يا %!','عمل رائع يا %!','أنتِ شاطرة يا %!','ممتازة يا %!','يا سلام يا %!'],help:['جرّبي هذه الحلقة يا %','أنتِ قريبة يا %!','خطوة صغيرة يا %!'],win:['فزتِ يا %! أنتِ نجمة!','مبروك يا %!','ما شاء الله عليكِ يا %!'],full:['لا مكان هنا يا %'],wait:'أحسنتِ! شجّعي %!'},
  boy:{hi:['هيا نلعب يا %!','جاهز يا %؟'],good:['أحسنت يا %!','بطل يا %!','عمل رائع يا %!','شاطر يا %!','ممتاز يا %!','يا سلام يا %!'],help:['جرّب هذه الحلقة يا %','أنت قريب يا %!','خطوة صغيرة يا %!'],win:['فزت يا %! أنت نجم!','مبروك يا %!','ما شاء الله عليك يا %!'],full:['لا مكان هنا يا %'],wait:'أحسنت! الآن شجّع %!'}};
const RING=[['#ff7d86','#e2394d','#b41f36'],['#ffe27a','#ffbf1f','#d08a00'],['#7cc0ff','#2f86ea','#1a5cb0']];
const MARK=[(x,y)=>P(`M${x} ${y+6}C${x-10} ${y-1} ${x-6} ${y-8} ${x} ${y-3}C${x+6} ${y-8} ${x+10} ${y-1} ${x} ${y+6}z`,'#fff'),(x,y)=>star(x,y,7.500,'#fff'),(x,y)=>C(x,y,5.500,'#fff')];
const W=122,RH=44,BASE=276;
class Board{
  constructor(box,seat,cb){this.box=box;this.seat=seat;this.cb=cb;box.innerHTML='<svg class="kb" preserveAspectRatio="xMidYMax meet" role="group" aria-label="لوح الحلقات"></svg>';this.s=box.firstChild;this.up=-1;this.on=false;
    this.s.onpointerdown=e=>this.down(e);this.s.onpointermove=e=>this.move(e);this.s.onpointerup=e=>this.end(e);this.s.onpointercancel=()=>{if(this.drag){this.drag=null;this.place()}};
    this.s.onkeydown=e=>{const t=e.target.closest('[data-p]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();this.tap(+t.dataset.p)}}}
  load(st,p){this.st=st;this.cap=STAGES[st][3];this.p=p.map(s=>s.slice());this.n=p.length;this.up=-1;this.on=true;this.moves=0;const w=this.n*W+16;this.s.setAttribute('viewBox',`0 0 ${w} 312`);this.top=BASE-RH*this.cap;
    let h='';const foot=`<g style="pointer-events:none"><rect x="4" y="${BASE-4}" width="${w-8}" height="30" rx="15" fill="#c9774a" stroke="${INK}" stroke-width="4"/><path d="M20 ${BASE+6}H${w-20}" stroke="#e59d70" stroke-width="5" stroke-linecap="round"/></g>`;
    for(let i=0;i<this.n;i++)h+=`<g data-p="${i}" tabindex="0" role="button" aria-label="عمود ${i+1}"><rect x="${8+i*W}" y="0" width="${W}" height="312" fill="transparent"/><rect class="pole" x="${this.x(i)-9}" y="${this.top-16}" width="18" height="${BASE-this.top+16}" rx="9" fill="#ffe9c9" stroke="${INK}" stroke-width="4"/></g>`;
    this.r=[];let g='';this.p.forEach((s,i)=>s.forEach(c=>{const id=this.r.length;this.r.push({c});g+=`<g class="rg" data-r="${id}"><rect x="-54" y="-21" width="108" height="42" rx="21" fill="${RING[c][1]}" stroke="${INK}" stroke-width="4"/><rect x="-47" y="5" width="94" height="12" rx="6" fill="${RING[c][2]}" opacity=".55"/><rect x="-42" y="-16" width="84" height="9" rx="4.500" fill="${RING[c][0]}"/>${MARK[c](-35,1)}${MARK[c](35,1)}<g class="ey">${C(-11,-1,5.500,'#fff')+C(11,-1,5.500,'#fff')+C(-10,0,3.200,INK)+C(12,0,3.200,INK)}</g><path class="mo" d="M-6 8Q0 14 6 8" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`}));
    let id=0;this.q=this.p.map(s=>s.map(()=>id++));this.s.innerHTML=h+foot+g+'<g class="tip" hidden><path d="M0 0l-13-20h8v-22h10v22h8z" fill="#fff" stroke="'+INK+'" stroke-width="4" stroke-linejoin="round"/></g>';this.els=[...this.s.querySelectorAll('.rg')];this.place();this.rest()}
  x(i){return 8+W*(i+.5)}
  place(){this.q.forEach((s,i)=>s.forEach((id,j)=>{const lift=this.up===i&&j===s.length-1;this.put(id,this.x(i),lift?this.top-44:BASE-4-RH*(j+.5));this.els[id].classList.toggle('lift',lift)}));
    this.p.forEach((s,i)=>{const ok=s.length===STAGES[this.st][2]&&s.every(c=>c===s[0]);this.q[i].forEach(id=>this.els[id].classList.toggle('joy',ok))});
    this.s.querySelectorAll('[data-p]').forEach((g,i)=>g.setAttribute('aria-label',`عمود ${i+1}: `+(this.p[i].map(c=>['أحمر','أصفر','أزرق'][c]).join('، ')||'فارغ')))}
  put(id,x,y){this.els[id].style.transform=`translate(${x}px,${y}px)`}
  at(e){const q=this.s.getBoundingClientRect(),a=this.turn||0,dx=e.clientX-q.left-q.width/2,dy=e.clientY-q.top-q.height/2,side=Math.abs(a)===90,w=side?q.height:q.width,h=side?q.width:q.height,
    [x,y]=a===180?[-dx,-dy]:a===90?[dy,-dx]:a===-90?[-dy,dx]:[dx,dy],W0=this.n*W+16,k=Math.min(w/W0,h/312);return[(x+w/2-(w-W0*k)/2)/k,(y+h/2-(h-312*k))/k]}
  pole(x){return Math.max(0,Math.min(this.n-1,Math.floor((x-8)/W)))}
  down(e){if(!this.on||this.drag)return;e.preventDefault();const [x,y]=this.at(e),i=this.pole(x);this.cb.touch();
    if(this.up<0&&this.q[i].length){this.pick(i);try{this.s.setPointerCapture(e.pointerId)}catch{}this.drag={i,x,y,far:false,id:this.q[i].at(-1),pid:e.pointerId}}else if(this.up>=0)this.drop(i)}
  move(e){const d=this.drag;if(!d||d.pid!==e.pointerId)return;const [x,y]=this.at(e);if(!d.far&&Math.hypot(x-d.x,y-d.y)<16)return;d.far=true;this.els[d.id].classList.add('held');this.put(d.id,x,y)}
  end(e){const d=this.drag;if(!d||d.pid!==e.pointerId)return;this.drag=null;this.els[d.id].classList.remove('held');if(d.far)this.drop(this.pole(this.at(e)[0]))}
  tap(i){if(!this.on)return;this.cb.touch();if(this.up<0){if(this.q[i].length)this.pick(i)}else this.drop(i)}
  pick(i){this.up=i;this.tip();this.place();this.cb.sfx('lift')}
  drop(i){const a=this.up;this.up=-1;if(a===i){this.place();this.cb.sfx('back');return this.rest()}
    if(this.p[i].length>=this.cap){this.place();this.cb.full();return this.rest()}
    const was=distances(STAGES[this.st]).get(key(this.p)),c=this.p[a].pop();this.p[i].push(c);this.q[i].push(this.q[a].pop());this.moves++;this.place();this.cb.sfx('clack',.12,this.p[i].length);
    if(done(this.p)){this.on=false;this.tip();return setTimeout(()=>this.cb.win(),420)}
    if(distances(STAGES[this.st]).get(key(this.p))<was)this.cb.good();this.rest()}
  tip(){clearTimeout(this.t);const g=this.s.querySelector('.tip');if(g)g.setAttribute('hidden','')}
  rest(ms=9000){this.tip();if(this.on)this.t=setTimeout(()=>this.help(),ms)}
  help(){if(!this.on||this.drag)return;const d=distances(STAGES[this.st]),n=d.get(key(this.p));
    for(let a=0;a<this.n;a++)if(this.p[a].length)for(let b=0;b<this.n;b++)if(a!==b&&this.p[b].length<this.cap){const q=this.p.map(s=>s.slice());q[b].push(q[a].pop());if(d.get(key(q))<n){const g=this.s.querySelector('.tip'),y=this.top-(this.cap>3?6:14);g.removeAttribute('hidden');g.style.setProperty('--a',`translate(${this.x(this.up>=0?b:a)}px,${y}px)`);g.style.setProperty('--b',`translate(${this.x(b)}px,${y}px)`);this.cb.help();return}}}
  off(){this.on=false;this.tip()}
}
const CSS=`#kids{position:fixed;inset:0;z-index:20;overflow:hidden auto;background:#a9e3ff;color:${INK};font:700 20px/1.4 "Baloo Bhaijaan 2",Tahoma,sans-serif;-webkit-user-select:none;user-select:none;--ink:${INK}}
#kids *{box-sizing:border-box}#kids .sky{position:fixed;inset:0;width:100%;height:100%}#kids .pg{position:relative;min-height:100dvh;display:grid;gap:clamp(8px,2dvh,22px);padding:calc(10px + env(safe-area-inset-top,0px)) 14px calc(14px + env(safe-area-inset-bottom,0px))}
#kids .kbar{display:flex;justify-content:space-between;align-items:center;gap:10px;height:56px}#kids .kbar div{display:flex;gap:10px}#kids button{font:inherit;color:inherit;cursor:pointer;border:4px solid ${INK};border-radius:24px;background:#fff;box-shadow:0 6px 0 ${INK};transition:transform .1s,box-shadow .1s;touch-action:manipulation}#kids button:active{transform:translateY(5px);box-shadow:0 1px 0 ${INK}}#kids :focus-visible{outline:4px solid #fff;outline-offset:2px}
#kids .rd{width:56px;height:52px;padding:0;display:grid;place-items:center;border-radius:20px}#kids h2{font:400 clamp(34px,7dvh,64px)/1.15 Lalezar,sans-serif;margin:0;text-align:center;color:#fff;-webkit-text-stroke:8px ${INK};paint-order:stroke fill}
#kids .mode{display:grid;grid-template-columns:repeat(2,minmax(0,420px));gap:clamp(12px,3vw,40px);justify-content:center;align-content:center}#kids .mode button{padding:12px 10px 14px;display:grid;justify-items:center;gap:4px;font:400 clamp(30px,5.4dvh,46px)/1.15 Lalezar,sans-serif}#kids .mode button:nth-child(1){background:#ffd76e}#kids .mode button:nth-child(2){background:#ffb3c7}#kids .mode div{display:flex;justify-content:center;height:clamp(150px,38dvh,360px)}#kids .mode .doll{height:100%;width:auto;max-width:100%}#kids .mode div:has(.doll+.doll) .doll{margin:0 -6%;max-width:56%}#kids .mode small{font:700 clamp(15px,2.2dvh,20px)/1.3 "Baloo Bhaijaan 2",sans-serif}
#kids .kwho{display:grid;grid-template-columns:repeat(2,minmax(0,400px));gap:clamp(10px,3vw,40px);justify-content:center;align-content:center}#kids .kcard{background:#ffffffd9;border:4px solid ${INK};border-radius:30px;padding:8px;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:center;gap:6px}#kids .kcard.ksel{background:#fff6cf;box-shadow:0 0 0 7px #ffbf1f}#kids .kcard>button{border:0;box-shadow:none;background:none;width:100%;padding:0;display:grid;justify-items:center}#kids .kcard .doll{height:clamp(170px,40dvh,390px);width:auto;max-width:100%}#kids .kcard b{font:400 clamp(28px,5dvh,42px)/1.1 Lalezar,sans-serif}
#kids .wear{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-content:center}#kids .wear button{width:52px;height:52px;border-width:3px;border-radius:50%;padding:0;box-shadow:none;overflow:hidden;position:relative;background:#e8f7ff}#kids .wear button[aria-pressed=true]{background:#ffd24a;box-shadow:0 0 0 4px #ffbf1f}#kids .kcard .wear .doll{height:74px;width:auto;max-width:none;position:absolute;inset:-4px auto auto 50%;transform:translateX(-50%)}#kids .wear button[disabled]{cursor:default;background:#d8d3dc}#kids .wear button[disabled] .doll{filter:brightness(0);opacity:.3}#kids .wear i{position:absolute;inset:auto 0 2px;font:800 14px/1.2 "Baloo Bhaijaan 2",sans-serif;text-align:center;color:${INK}}
#kids .go{justify-self:center;background:#3ecf73;font:400 clamp(30px,5dvh,44px)/1.1 Lalezar,sans-serif;padding:10px 54px 12px;min-height:68px}
#kids .lands{display:grid;grid-template-columns:repeat(3,minmax(0,360px));gap:clamp(10px,2vw,28px);justify-content:center;align-content:center}#kids .land{border:4px solid ${INK};border-radius:30px;padding:12px;display:grid;gap:10px;text-align:center}#kids .land b{font:400 clamp(26px,4.6dvh,38px)/1.1 Lalezar,sans-serif}#kids .land div{display:grid;grid-template-columns:1fr 1fr;gap:12px}#kids .land button{aspect-ratio:1.15;max-height:21dvh;width:100%;display:grid;place-items:center;align-content:center;font:400 clamp(32px,6dvh,54px)/1 Lalezar,sans-serif;padding:4px}#kids .land svg{width:34px;height:34px}#kids .land .now{animation:kpop 1.2s ease-in-out infinite}
#kids .play{grid-template-rows:auto minmax(0,1fr);height:100dvh}#kids .seats{display:grid;gap:clamp(8px,2vw,30px);min-height:0}#kids .seat{min-height:0;min-width:0;display:grid;gap:4px 14px;border-radius:30px;padding:8px;background:#ffffff8c;border:4px solid #fff}#kids .seat .who1{position:relative;display:grid;align-content:end;justify-items:center;min-height:0;min-width:0}#kids .seat .who1 .doll{width:100%;height:100%;min-height:0}#kids .say{justify-self:center;align-self:center;background:#fff;border:4px solid ${INK};border-radius:22px;padding:5px 16px;font-size:clamp(18px,3dvh,28px);line-height:1.3;text-align:center;min-height:48px;text-wrap:balance}#kids .bd{min-height:0;min-width:0}#kids .kb{display:block;width:100%;height:100%;touch-action:none;overflow:visible;cursor:pointer}
#kids .seat{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,.72fr) auto minmax(0,1fr)}#kids .who1{order:-1}
@media(orientation:landscape){#kids .ktwo{grid-template-columns:1fr 1fr}#kids .seats:not(.ktwo) .seat{grid-template-columns:minmax(0,1fr) minmax(0,2.3fr);grid-template-rows:auto minmax(0,1fr)}#kids .seats:not(.ktwo) .who1{order:0}#kids .seats:not(.ktwo) .say{grid-column:1/-1}}
@media(orientation:portrait){#kids .mode{grid-template-columns:minmax(0,460px)}#kids .mode div{height:clamp(110px,21dvh,330px)}#kids .mode button{padding:6px 10px 8px}#kids .ktwo{grid-template-rows:minmax(0,1fr) minmax(0,1fr)}#kids .lands{grid-template-columns:minmax(0,520px)}#kids .land div{grid-template-columns:repeat(4,1fr)}}
@media(orientation:portrait),(max-height:480px){#kids .ktwo .seat{grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);grid-template-rows:auto minmax(0,1fr)}#kids .ktwo .who1{order:0}#kids .ktwo .say{grid-column:1/-1}}
@media(max-width:560px){#kids .kcard .doll{height:clamp(110px,28dvh,300px)}#kids .wear button{width:46px;height:46px}#kids .land{padding:8px}#kids .land svg{width:20px;height:20px}#kids .land div{gap:8px}#kids .land button{font-size:27px;aspect-ratio:1;border-radius:18px}}
@media(max-height:480px){#kids .pg{gap:6px;padding-block:6px}#kids .kcard{grid-template-columns:auto 1fr;padding:4px}#kids .kcard>button{width:auto}#kids .kcard .doll{height:34dvh}#kids .mode div{height:40dvh}#kids h2{font-size:28px}#kids .go{min-height:50px;padding-block:4px}}
/* face to face: each half is a box of its own, turned towards its player */
#kids:is([data-face=kv],[data-face=kh]) :is(.play,.kend){display:grid;direction:ltr;position:fixed;inset:0;height:auto;min-height:0;gap:6px;padding:max(6px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));place-items:stretch;align-content:stretch}#kids:is([data-face=kv],[data-face=kh]) .seats{display:contents}
#kids:is([data-face=kv],[data-face=kh]) .cell{container-type:size;position:relative;display:block}#kids:is([data-face=kv],[data-face=kh]) .cell>*{position:absolute;inset:0;direction:rtl}#kids[data-face=kv] .c0>*{transform:rotate(180deg)}#kids[data-face=kh] .cell>*{inset:50% auto auto 50%;width:100cqh;height:100cqw}#kids[data-face=kh] .c0>*{transform:translate(-50%,-50%) rotate(90deg)}#kids[data-face=kh] .c1>*{transform:translate(-50%,-50%) rotate(-90deg)}
#kids[data-face=kv] :is(.play,.kend){grid-template:minmax(0,1fr) auto minmax(0,1fr)/minmax(0,1fr)}#kids[data-face=kh] :is(.play,.kend){grid-template:minmax(0,1fr)/minmax(0,1fr) auto minmax(0,1fr)}#kids[data-face=kv] .kend{grid-template-rows:1fr 1fr}#kids[data-face=kh] .kend{grid-template-columns:1fr 1fr}
#kids:is([data-face=kv],[data-face=kh]) .c0{order:1}#kids:is([data-face=kv],[data-face=kh]) .kbar{order:2}#kids:is([data-face=kv],[data-face=kh]) .c1{order:3}#kids[data-face=kh] .kbar{flex-direction:column;height:auto;width:56px}#kids[data-face=kh] .kbar div{flex-direction:column}
#kids:is([data-face=kv],[data-face=kh]) .seat{grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);grid-template-rows:auto minmax(0,1fr)}#kids:is([data-face=kv],[data-face=kh]) .who1{order:0}#kids:is([data-face=kv],[data-face=kh]) .say{grid-column:1/-1;font-size:clamp(17px,7cqmin,30px);min-height:0;padding:3px 14px}
#kids:is([data-face=kv],[data-face=kh]) .kend h2{font-size:clamp(28px,11cqmin,60px)}#kids:is([data-face=kv],[data-face=kh]) .kend .duo{height:min(40cqmin,300px)}#kids:is([data-face=kv],[data-face=kh]) .kend p{font-size:clamp(16px,6cqmin,28px);padding:3px 14px}#kids:is([data-face=kv],[data-face=kh]) .kend .go{font-size:clamp(22px,8cqmin,40px);min-height:48px;padding:4px 26px}#kids:is([data-face=kv],[data-face=kh]) .card1{gap:8px}#kids:is([data-face=kv],[data-face=kh]) .kend .btns{flex-wrap:nowrap}
#kids .rg{transition:transform .26s cubic-bezier(.3,1.35,.5,1);pointer-events:none}#kids .held{transition:none}#kids .pole{transition:fill .2s}#kids .joy .mo{d:path("M-8 6Q0 18 8 6z");fill:#8e1f36}#kids .joy .ey{transform:scale(1.15)}#kids [hidden]{display:none!important}#kids .tip{pointer-events:none;transform:var(--a);animation:ktip 2s ease-in-out infinite}
#kids .doll .all{transform-origin:100px 246px;animation:kbre 3s ease-in-out infinite}#kids .blink{transform-box:fill-box;transform-origin:center;animation:kbli 4.2s infinite}#kids .cheer .all,#kids .win .all{animation:kjump .55s ease-in-out 3}#kids .win .all{animation-iteration-count:infinite}#kids .wave .ar{transform-origin:126px 166px;animation:kwav .7s ease-in-out infinite}#kids .think .hd{transform-origin:100px 150px;transform:rotate(-5deg)}
#kids .kend{position:fixed;inset:0;display:grid;place-items:center;align-content:center;background:#5a3a8ad1;padding:16px}#kids .card1{display:grid;place-items:center;align-content:center;gap:clamp(8px,2dvh,20px);text-align:center}#kids .cell{min-height:0;min-width:0;display:grid}#kids[data-face=""] .kend .c1,#kids:not([data-face]) .kend .c1{display:none}#kids .kend .duo{display:flex;justify-content:center;height:min(46dvh,430px)}#kids .kend .doll{height:100%;width:auto;max-width:46vw}#kids .kend .btns{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}#kids .kend .go.b{background:#ffd76e}#kids .kend p{margin:0;background:#fff;border:4px solid ${INK};border-radius:22px;padding:6px 20px;font-size:clamp(19px,3.2dvh,30px)}#kids .cf{position:fixed;inset:0;pointer-events:none;overflow:hidden}#kids .cf i{position:absolute;top:-30px;width:16px;height:16px;border-radius:4px;animation:kfal 3s linear infinite}
@keyframes kpop{50%{transform:scale(1.07)}}@keyframes ktip{0%,15%{transform:var(--a)}60%,85%{transform:var(--b)}}@keyframes kbre{50%{transform:scaleY(1.018)}}@keyframes kbli{0%,94%,100%{transform:none}97%{transform:scaleY(.08)}}@keyframes kjump{50%{transform:translateY(-16px) scale(.98,1.04)}}@keyframes kwav{50%{transform:rotate(-14deg)}}@keyframes kfal{to{transform:translateY(112dvh) rotate(700deg)}}
@media(prefers-reduced-motion:reduce){#kids *{animation:none!important;transition:none!important}#kids .tip{transform:var(--a)}}`;
const cloud=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle r="26"/><circle cx="30" cy="-12" r="32"/><circle cx="64" r="26"/><rect x="-10" y="2" width="84" height="24" rx="12"/></g>`;
const SKY=`<svg class="sky" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="1000" height="700" fill="#a9e3ff"/><circle cx="850" cy="110" r="62" fill="#ffe27a"/><g fill="none" stroke-width="20">${['#ff8f9c','#ffc46b','#ffe98a','#9be2b4','#8fc7ff','#c6a8ff'].map((c,i)=>`<circle cx="330" cy="620" r="${430-i*20}" stroke="${c}"/>`).join('')}</g>${cloud(110,130,1.1)+cloud(560,90,.9)+cloud(760,230,.7)}<path d="M0 520Q220 430 470 520T1000 480V700H0z" fill="#86d98f"/><path d="M0 590Q300 520 560 590T1000 570V700H0z" fill="#5cc274"/>${[[90,640,'#ff8fab'],[210,668,'#fff'],[420,650,'#ffd24a'],[640,664,'#ff8fab'],[790,636,'#fff'],[930,664,'#ffd24a']].map(([x,y,c])=>[0,1,2,3,4].map(i=>C(x+Math.cos(i*1.257)*9,y+Math.sin(i*1.257)*9,7,c)).join('')+C(x,y,5,'#ff9d3d')).join('')}</svg>`;
const SV=d=>`<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICO={home:SV('<path d="M4 11l8-7 8 7v9H4zM10 20v-5h4v5"/>'),back:SV('<path d="M9 5l7 7-7 7"/>'),talk:SV('<path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6M20 6q4 6 0 12"/>'),mute:SV('<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>'),again:SV('<path d="M5 12a7 7 0 1 0 2-5M7 3v4h4"/>')};
/* an old nursery melody, in the public domain */
const TW='CCGGAAG-FFEEDDC-GGFFEED-GGFFEED-CCGGAAG-FFEEDDC-',HZ={C:523.25,D:587.33,E:659.26,F:698.46,G:783.99,A:880};

return function(h){
  /* a page left open since before an update: load the current one, once */
  if(!h.voice){let again=false;try{again=sessionStorage.getItem('rings.fresh')==='1';sessionStorage.setItem('rings.fresh','1')}catch{again=true}if(!again){location.reload();return}h={...h,voice:async()=>({}),clip:async()=>null,say(){}}}
  try{sessionStorage.removeItem('rings.fresh')}catch{}
  const $=(q,r=root)=>r.querySelector(q),root=document.createElement('section');root.id='kids';root.setAttribute('aria-label','طور الأطفال');
  if(!document.getElementById('kcss')){const s=document.createElement('style');s.id='kcss';s.textContent=CSS;document.head.append(s)}document.body.append(root);
  let sv;try{sv=JSON.parse(h.store.get('kidsave','{}'))}catch{sv={}}for(const w of ['girl','boy']){sv[w]={o:+sv[w]?.o||0,s:Array.isArray(sv[w]?.s)?sv[w].s.slice(0,12):[]};if(!OUTFITS[w][sv[w].o])sv[w].o=0}
  const save=()=>h.store.set('kidsave',JSON.stringify(sv)),stars=w=>sv[w].s.filter(Boolean).length,call=w=>h.names[w][1]||h.names[w][0],full=w=>h.names[w][0];
  let twin=false,seats=['girl'],st=0,bds=[],fin=[],timers=[],talk=h.store.get('kidtalk','1')==='1',ni=0,last='';
  const later=(f,t)=>timers.push(setTimeout(f,t)),clear=()=>{timers.forEach(clearTimeout);timers=[];bds.forEach(b=>b.off());bds=[]};
  const any=a=>{let x;do x=a[Math.floor(Math.random()*a.length)];while(a.length>1&&x===last);return last=x};
  /* spoken encouragement, for children who cannot read yet; uses the device's own Arabic voice when it has one */
  const voice=()=>window.speechSynthesis?.getVoices().find(v=>/^ar/i.test(v.lang));window.speechSynthesis?.getVoices();
  let clips={},now=null,next=null,turn=0;try{clips=JSON.parse(h.store.get('kidvoice','')||'{}')}catch{}
  h.voice().then(v=>{clips=v;h.store.set('kidvoice',JSON.stringify(v))}).catch(()=>{});
  const hush=()=>{turn++;next=null;const s=now;now=null;try{s?.stop?.()}catch{}window.speechSynthesis?.cancel()},talking=()=>!!now||!!window.speechSynthesis?.speaking;
  /* one voice at a time; while it speaks, the newest line waits its turn so that both children hear their names */
  const speak=(t,cut)=>{if(!talk||!h.loud())return;if(cut)hush();else if(talking()){next=t;return}
    const id=++turn,after=()=>{if(id!==turn)return;now=null;const n=next;next=null;if(n)speak(n)};
    if(clips[t]){now={};h.clip(clips[t]).then(b=>{if(id!==turn)return;if(!b)return after();now=h.say(b,after);root.dataset.said=(root.dataset.said||'')+'|'+t}).catch(after);return}
    const v=voice();if(!v)return;const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.pitch=1.25;u.rate=.92;speechSynthesis.speak(u)};
  const tune=setInterval(()=>{if(h.tune()&&!talking()){const n=TW[ni];if(n!=='-'){h.note(HZ[n],0,.5,.05,'sine');if(ni%4===0)h.note(HZ[n]/4,0,.7,.04)}}ni=(ni+1)%TW.length},520);
  const quit=()=>{clear();clearInterval(tune);hush();for(const m of [flat,up])m.removeEventListener('change',face);root.remove();h.close()};
  const bar=(back,extra='')=>`<div class="kbar"><div><button class="rd" data-a="${back}" aria-label="${back==='quit'?'الخروج من طور الأطفال':'رجوع'}">${back==='quit'?ICO.home:ICO.back}</button>${extra}</div><button class="rd" data-a="talk" aria-label="صوت التشجيع" aria-pressed="${talk}">${talk?ICO.talk:ICO.mute}</button></div>`;
  const show=(c,html)=>{clear();root.innerHTML=SKY+`<div class="pg ${c}">${html}</div>`;root.scrollTop=0};
  const acts={quit,home,
    talk(){talk=!talk;h.store.set('kidtalk',talk?'1':'0');if(!talk)hush();const b=$('[data-a=talk]');b.innerHTML=talk?ICO.talk:ICO.mute;b.setAttribute('aria-pressed',talk);if(talk)speak('هيا نلعب معاً!',true)},
    solo(){twin=false;seats=[seats[0]];dress();speak('من سيلعب؟',true)},twin(){twin=true;seats=['girl','boy'];dress();speak('هيا نلعب معاً!',true)},
    dress,sel(b){if(twin)return;seats=[b.dataset.w];dress();speak(any(SAY[seats[0]].hi).replace('%',call(seats[0])),true)},
    wear(b){const w=b.dataset.w;sv[w].o=+b.dataset.o;save();if(!twin)seats=[w];h.sfx('color',4);dress()},swap(){seats.reverse();dress()},map,
    stage(b){play(+b.dataset.s)},again(){play(st)},next(){play(Math.min(11,st+1))}};
  root.onclick=e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled){if(!['wear','stage'].includes(b.dataset.a))h.sfx('back');acts[b.dataset.a](b)}};
  function home(){show('',bar('quit')+`<h2>طور الأطفال</h2><div class="mode"><button data-a="solo"><div>${doll(seats[0],sv[seats[0]].o,'wave')}</div>فردي<small>ألعب وحدي</small></button><button data-a="twin"><div>${doll('girl',sv.girl.o,'wave')}${doll('boy',sv.boy.o,'idle')}</div>التوأم<small>نلعب معاً</small></button></div>`)}
  function dress(){
    const list=twin?seats:['girl','boy'];
    show('',bar('home',twin?`<button class="rd" data-a="swap" aria-label="تبديل المكانين">${SV('<path d="M4 8h14l-4-4M20 16H6l4 4"/>')}</button>`:'')+`<h2>${twin?'اختارا الملابس!':'من سيلعب؟'}</h2><div class="kwho">${list.map(w=>{const on=seats.includes(w);return`<div class="kcard ${on?'ksel':''}"><button data-a="sel" data-w="${w}" aria-pressed="${on}" aria-label="${full(w)}">${doll(w,sv[w].o,on?'wave':'idle')}<b>${full(w)}</b></button><div class="wear">${OUTFITS[w].map((n,i)=>{const no=stars(w)<NEED[i];return`<button data-a="wear" data-w="${w}" data-o="${i}" aria-label="${n}${no?'، يُفتح بعد '+NEED[i]+' نجوم':''}" aria-pressed="${sv[w].o===i}" ${no?'disabled':''}>${doll(w,i)}${no?`<i>${NEED[i]} ★</i>`:''}</button>`}).join('')}</div></div>`}).join('')}</div><button class="go" data-a="map">يلا!</button>`)}
  function map(){
    const got=i=>seats.every(w=>sv[w].s[i]),now=[...Array(12).keys()].find(i=>!got(i));
    show('',bar('dress')+`<h2>اختر اللغز</h2><div class="lands">${LAND.map(([n,c],g)=>`<div class="land" style="background:${c}"><b>${n}</b><div>${[0,1,2,3].map(j=>{const i=g*4+j;return`<button data-a="stage" data-s="${i}" class="${i===now?'now':''}" aria-label="اللغز ${i+1}${got(i)?'، مكتمل':''}">${i+1}<svg viewBox="0 0 24 24" aria-hidden="true">${star(12,12,11,got(i)?'#ffbf1f':'#00000018',got(i)?`stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"`:'')}</svg></button>`}).join('')}</div></div>`).join('')}</div>`)}
  function play(i){
    st=i;const p=deal(i);fin=seats.map(()=>false);
    show('play',bar('map',`<button class="rd" data-a="again" aria-label="لغز جديد">${ICO.again}</button>`)+`<div class="seats ${twin?'ktwo':''}">${seats.map((w,k)=>`<div class="cell c${k}"><div class="seat" data-k="${k}"><div class="say" role="status"></div><div class="who1"></div><div class="bd"></div></div></div>`).join('')}</div>`);face();
    seats.forEach((w,k)=>{const S=root.querySelector(`[data-k="${k}"]`),D=$('.who1',S),T=$('.say',S);let back,n=0;
      const mood=(m,ms)=>{clearTimeout(back);D.innerHTML=doll(w,sv[w].o,m);if(ms)timers.push(back=setTimeout(()=>{if(!fin[k])D.innerHTML=doll(w,sv[w].o,'idle')},ms))},tell=(t,cut)=>{t=t.replace('%',call(w));T.textContent=t;speak(t,cut)};
      mood('wave',2600);if(k===0||!twin)tell(any(SAY[w].hi),true);else tell(any(SAY[w].hi));
      const b=new Board($('.bd',S),k,{sfx:h.sfx,touch(){},
        good(){n++;h.sfx('color',n%5);mood('cheer',1500);tell(any(SAY[w].good))},full(){h.sfx('fly');mood('think',2200);tell(SAY[w].full[0])},help(){mood('think',3000);tell(any(SAY[w].help))},
        win(){fin[k]=true;h.sfx('round');mood('win');if(fin.every(Boolean))later(end,twin?700:900);else tell(SAY[w].wait.replace('%',call(seats[1-k])),true)}});
      b.load(i,p);bds.push(b)});face()
  }
  /* twins sit opposite each other: one above the other on an upright device, at the two ends of a device lying on its side;
     a computer has one side, so there both stay upright */
  const flat=matchMedia('(pointer:coarse)'),up=matchMedia('(orientation:portrait)');
  function face(){const on=twin&&flat.matches,t=!on?'':up.matches?'kv':'kh',a=!on?[0,0]:up.matches?[180,0]:[90,-90];root.dataset.face=t;bds.forEach((b,k)=>b.turn=a[k])}
  for(const m of [flat,up])m.addEventListener('change',face);
  function end(){
    const fresh=[];seats.forEach(w=>{const was=stars(w);sv[w].s[st]=1;const now=stars(w);for(let o=3;o<5;o++)if(was<NEED[o]&&now>=NEED[o])fresh.push([w,o])});
    for(let i=0;i<12;i++)for(const w of seats)sv[w].s[i]=sv[w].s[i]?1:0;fresh.forEach(([w,o])=>sv[w].o=o);save();
    const line=twin?`أحسنتما يا ${call('girl')} ويا ${call('boy')}!`:any(SAY[seats[0]].win).replace('%',call(seats[0])),gift=fresh.map(([w,o])=>`زي جديد: ${OUTFITS[w][o]}!`).join(' ');
    const d=document.createElement('div');d.className='kend';d.innerHTML=`${h.calm?'':`<div class="cf">${Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;background:${['#ff7d86','#ffd24a','#7cc0ff','#9be2b4','#c6a8ff'][i%5]};animation-delay:-${(Math.random()*3).toFixed(2)}s;animation-duration:${(2.4+Math.random()*1.8).toFixed(2)}s"></i>`).join('')}</div>`}${(twin?[0,1]:[0]).map(k=>`<div class="cell c${k}"><div class="card1"><h2>${twin?'فزتما!':seats[0]==='girl'?'فزتِ!':'فزت!'}</h2><div class="duo">${seats.map(w=>doll(w,sv[w].o,'win')).join('')}</div><p role="status">${line}${gift?'<br>'+gift:''}</p><div class="btns"><button class="go" data-a="${st<11?'next':'again'}">${st<11?'التالي':'لغز جديد'}</button><button class="go b" data-a="map">الألغاز</button></div></div></div>`).join('')}`;
    root.append(d);d.querySelector('.go').focus({preventScroll:true});h.sfx('champion');later(()=>{speak(line,true);if(gift)speak('زي جديد!')},500)}
  home();speak('هيا نلعب معاً!',true);
  root.kids={get boards(){return bds},play,doll,save:sv,distances,STAGES,deal,done,say:SAY};
};
})();
