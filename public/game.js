(()=>{'use strict'; // a private scope: a global function named open() once replaced window.open and blocked Google's window
const $=i=>document.getElementById(i);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(pointer:fine)').matches;
const COL=[['#ff6a5e','#e2322f','#a3171a'],['#59aaff','#1a74e0','#0c4796'],['#ffe26b','#ffbf0f','#c98500'],['#55dc7c','#18a94c','#0b6e30'],['#c583ff','#9139dd','#5c1a99'],['#ffa85c','#f36c0a','#a84300'],['#ffb0dc','#f25bab','#a92a70'],['#7f8ea3','#3f4c60','#1d2633'],['#dbe3e8','#aab7c0','#74838d']]; // the last one is fog
const store={get(k,d){try{return localStorage.getItem('rings.'+k)??d}catch{return d}},set(k,v){try{localStorage.setItem('rings.'+k,v)}catch{}}};

/* scenery: one oasis, by day for the first player and at dusk for the second */
const palm=(x,y,s,f,t)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0Q-1-60 8-118l9 2Q9-55 8 0z" fill="${t}"/>${[[-62,8],[-50,-26],[-14,-46],[36,-40],[66,-14],[60,20]].map(([a,b])=>`<path d="M12-118Q${12+a*.5} ${-134+b*.6} ${12+a}${-118+b+22}Q${12+a*.45} ${-112+b*.45} 12-112z" fill="${f}"/>`).join('')}<circle cx="8" cy="-110" r="5" fill="#b3541e"/><circle cx="17" cy="-109" r="5" fill="#b3541e"/></g>`;
let sid=0,look=store.get('look','day');if(!['day','night','auto'].includes(look))look='day';
const dark=matchMedia('(prefers-color-scheme:dark)'),isNight=()=>look==='night'||(look==='auto'&&dark.matches);
const STARS=Array.from({length:46},(_,i)=>`<circle cx="${(i*137+31)%600}" cy="${(i*71+17)%360}" r="${1+(i%3)*.6}" opacity="${.45+(i%4)*.18}"/>`).join('');
let world=store.get('world','oasis');
const WORLDS={oasis:'الواحة',candy:'بلاد الحلوى',sea:'أعماق البحر',space:'محطة الفضاء'};if(!WORLDS[world])world='oasis';
const wrap=(g,a,b,body)=>`<svg class="scene" viewBox="0 0 600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".85" stop-color="${b}"/></linearGradient></defs><rect width="600" height="600" fill="url(#${g})"/>${body}</svg>`;
const fish=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0Q0-20 24 0 0 20-22 0zM-18 0l-18-12v24z" fill="${c}"/><circle cx="13" cy="-3" r="2.600" fill="#06384a"/></g>`,weed=(x,h,c)=>`<path d="M${x} 560q-18-${h*.3} 0-${h*.55}t4-${h*.45}q18 ${h*.3} 6 ${h*.55}t8 ${h*.45}z" fill="${c}"/>`,lolly=(x,y,r,a,b)=>`<path d="M${x-4} ${y}h8V540h-8z" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><path d="M${x} ${y}m0-${r*.7}a${r*.7} ${r*.7} 0 1 1-${r*.7} ${r*.7}a${r*.45} ${r*.45} 0 1 1 ${r*.45} ${r*.45}" fill="none" stroke="${b}" stroke-width="${r*.2}" stroke-linecap="round"/>`;
const LAND={
  sea:(d,n,g)=>wrap(g,...(n?d?['#03202e','#0b5563']:['#160d3a','#4a2a73']:d?['#0a7fa8','#7fe0dc']:['#3b3fa8','#9a8be8']),`<g fill="#fff" opacity="${n?.08:.18}"><path d="M120-20L20 420H120L200-20zM330-20L300 460H420L400-20z"/></g>${[[90,120,9],[110,80,5],[470,200,11],[492,150,6],[300,300,7],[312,262,4]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="2.500" opacity=".7"/>`).join('')}${fish(150,230,1.3,'#ffb020')}${fish(440,320,1,'#ff6a5e')}${fish(380,130,.8,'#ffe26b')}${weed(70,190,'#138a5a')}${weed(110,130,'#1fae72')}${weed(520,220,'#138a5a')}${weed(480,140,'#1fae72')}<path d="M0 520Q150 480 320 515T600 500V600H0z" fill="${n?'#3d5a62':'#e9cf8d'}"/><path d="M0 562Q200 535 400 560T600 555V600H0z" fill="${n?'#2c464d':'#d9b769'}"/>`),
  space:(d,n,g)=>wrap(g,...(d?['#0a0d2e','#2b2f7a']:['#25082f','#7a2f6b']),`<g fill="#fff">${STARS}</g><circle cx="450" cy="190" r="62" fill="${d?'#f0a34a':'#6fd0c4'}"/><path d="M395 163q55 26 116 6M390 200q60 24 121 4" stroke="${d?'#c97a28':'#3d9a90'}" stroke-width="9" fill="none"/><ellipse cx="450" cy="190" rx="104" ry="20" fill="none" stroke="#ffe7b0" stroke-width="7" transform="rotate(-16 450 190)"/><g transform="translate(130 300) rotate(18)"><path d="M0-62q26 28 22 78h-44q-4-50 22-78z" fill="#fff"/><path d="M-22 0l-18 34h20zM22 0l18 34h-20z" fill="#e2322f"/><circle cy="-14" r="9" fill="#1a74e0"/><path d="M-12 18h24L0 52z" fill="#ffbf0f"/></g><path d="M0 505Q160 465 330 500T600 490V600H0z" fill="#8d93ad"/><path d="M0 550Q200 525 380 548T600 545V600H0z" fill="#6f7590"/><g fill="#5e647f"><ellipse cx="120" cy="535" rx="34" ry="9"/><ellipse cx="430" cy="528" rx="46" ry="11"/></g>`),
  candy:(d,n,g)=>wrap(g,...(n?d?['#1d1140','#6a3f8f']:['#3a0d33','#a0447a']:d?['#7fd0f5','#ffd9ec']:['#ff9ac1','#fff0c4']),`${n?`<g fill="#fff">${STARS}</g>`:''}<g fill="#fff" opacity="${n?.25:.9}"><path d="M60 170a34 34 0 0 1 62-18 28 28 0 0 1 44 26q0 18-20 18H78q-18 0-18-26zM380 110a30 30 0 0 1 55-16 25 25 0 0 1 39 23q0 16-18 16h-60q-16 0-16-23z"/></g>${lolly(90,400,44,'#ff5d8f','#fff')}${lolly(170,440,30,'#ffbf0f','#fff')}${lolly(500,390,50,'#8f5de0','#fff')}${lolly(425,445,28,'#2fbf71','#fff')}<path d="M0 500q40-40 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0V600H0z" fill="#fff6ea"/><path d="M0 535q30 26 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0V600H0z" fill="${n?'#7a3d5f':'#ff8fb8'}"/>`)};
const scene=d=>{if(LAND[world])return LAND[world](d,isNight(),'s'+sid++);const n=isNight(),c=n?(d?['#071833','#1d4a6b','#f4f1d0','#143b4d','#0c4a3a','#3a2a22','#4a5a5e','#33464c']:['#1c0b38','#6b2b6e','#ffd9a8','#43204f','#2b1038','#1f0b29','#6a3f55','#502c45']):d?['#1fa6cf','#a6e6ec','#fff3b8','#3fa9a0','#15803f','#8a5227','#f2c25c','#dfa53c']:['#e8567a','#ffc27a','#ffe7a0','#b8567c','#5c2a63','#4a1f45','#e88f56','#c96f45'],g='s'+sid++;
return `<svg class="scene" viewBox="0 0 600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset=".8" stop-color="${c[1]}"/></linearGradient><mask id="${g}m"><rect width="600" height="600" fill="#fff"/><circle cx="450" cy="${d?176:300}" r="40" fill="#000"/></mask></defs><rect width="600" height="600" fill="url(#${g})"/>${n?`<g fill="#fff">${STARS}</g>`:''}<circle cx="430" cy="${d?190:n?314:330}" r="${d||n?44:66}" fill="${c[2]}"${n?` mask="url(#${g}m)"`:''}/><path d="M0 470Q90 420 200 455T420 430T600 460V600H0z" fill="${c[3]}"/>${palm(110,500,1.25,c[4],c[5])}${palm(200,488,.8,c[4],c[5])}${palm(505,505,1.4,c[4],c[5])}${palm(410,486,.7,c[4],c[5])}<path d="M0 492Q160 470 320 490T600 484V600H0z" fill="${c[6]}"/><path d="M0 552Q200 528 380 550T600 546V600H0z" fill="${c[7]}"/></svg>`};
function paint(){document.documentElement.classList.toggle('night',isNight());document.querySelector('.bg').innerHTML=scene(1);document.querySelectorAll('.side>.scene').forEach(e=>{e.outerHTML=scene(e.parentNode.id==='A'?1:0)})}
document.documentElement.classList.toggle('night',isNight());document.querySelector('.bg').innerHTML=scene(1);dark.addEventListener('change',()=>paint());

/* sound: everything is synthesised here, no audio files. mode 2 = effects and music, 1 = effects, 0 = off */
let ac,out,mus,noiseBuf,sound=+store.get('snd2','2');if(![0,1,2].includes(sound))sound=2;
const WAVE={};let hall;
function audio(ctx){ac=ctx;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=6;out=ac.createGain();out.gain.value=.9;out.connect(c).connect(ac.destination);mus=ac.createGain();mus.gain.value=.33;mus.connect(out);
  for(const [n,d] of [['pulse12',.125],['pulse25',.25],['pulse50',.5]]){const re=new Float32Array(28),im=new Float32Array(28);for(let i=1;i<28;i++)re[i]=2/(i*Math.PI)*Math.sin(i*Math.PI*d);WAVE[n]=ac.createPeriodicWave(re,im)}
  WAVE.piano=ac.createPeriodicWave(new Float32Array(11),new Float32Array([0,1,.52,.3,.2,.11,.09,.05,.035,.02,.012]));
  {const len=ac.sampleRate*1.9|0,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**3.2}hall=ac.createGain();const wet=ac.createGain(),v=ac.createConvolver();v.buffer=ir;wet.gain.value=.3;hall.connect(mus);hall.connect(v).connect(wet).connect(mus)}
  noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const unlock=()=>{try{if(!ac)audio(new (window.AudioContext||webkitAudioContext)());if(ac.state!=='running')ac.resume().catch(()=>{});if(!G&&!beat&&!kidsOn&&sound===2)music('menu')}catch{}};
addEventListener('pointerdown',unlock,true);addEventListener('pointerup',unlock,true);addEventListener('keydown',unlock,true);
const can=()=>sound>0&&ac&&ac.state!=='suspended';
function env(at,t,v,a=.004,to=out,pan=0){const g=ac.createGain(),n=ac.currentTime+at;g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+a);g.gain.exponentialRampToValueAtTime(.0001,n+a+t);if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p).connect(to)}else g.connect(to);return g}
function osc(f,f2,at,t,v,type='sine',to=out,pan=0){const o=ac.createOscillator(),n=ac.currentTime+at;WAVE[type]?o.setPeriodicWave(WAVE[type]):o.type=type;o.frequency.setValueAtTime(f,n);if(f2!==f)o.frequency.exponentialRampToValueAtTime(f2,n+t);o.connect(env(at,t,v,.004,to,pan));o.start(n);o.stop(n+t+.05)}
function hiss(at,t,v,f,f2,q=1,type='bandpass',to=out,pan=0,a=.004){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),n=ac.currentTime+at;s.buffer=noiseBuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+a+t);s.connect(b).connect(env(at,t,v,a,to,pan));s.start(n,Math.random());s.stop(n+a+t+.05)}
const SFX={
  lift(p=0,v=1){v*=3;hiss(0,.13,.22*v,500,2600,1.2,'bandpass',out,p,.02);osc(300,620,0,.1,.12*v,'triangle',out,p)},
  back(p=0,v=1){SFX.clack(0,0,p,v*.7)},
  clack(at,h,p=0,v=1){v*=2.4;const f=190+h*34;osc(f*1.9,f,at,.09,.5*v,'sine',out,p);osc(f*5.1,f*4.7,at,.05,.16*v,'triangle',out,p);hiss(at,.035,.5*v,2600,1400,.8,'bandpass',out,p);osc(f*1.7,f*.95,at+.075,.05,.14*v,'sine',out,p)},
  fly(p=0,v=1){v*=2.2;hiss(0,.12,.2*v,900,2400,1.4,'bandpass',out,p,.05)},
  no(p=0){osc(170,110,0,.13,.22,'square',out,p);osc(165,100,.1,.13,.18,'square',out,p)},
  color(n,p=0,v=1){const k=2**(n/12);[523,659,784,1047].forEach((f,i)=>{osc(f*k,f*k,.2+i*.07,.35,.2*v,'triangle',out,p);osc(f*k*2,f*k*2,.2+i*.07,.2,.06*v,'sine',out,p)});hiss(.3,.45,.09*v,5000,9500,2,'bandpass',out,p,.08)},
  tick(){osc(130,55,0,.22,.7);hiss(0,.05,.3,1500,900);osc(587,587,0,.14,.2,'square')},
  go(){osc(150,45,0,.4,.8);[784,988,1175].forEach(f=>osc(f,f,0,.45,.13,'sawtooth'));SFX.crowd(.05,1.1,.35)},
  crowd(at,t,v){hiss(at,t,v*.55,750,1150,.7,'bandpass',out,0,.25);hiss(at,t*.9,v*.35,1700,2300,1,'bandpass',out,.3,.35);for(let i=0;i<7;i++){const f=480+Math.random()*420;osc(f,f*1.5,at+.1+Math.random()*t*.6,.28,v*.06,'sawtooth',out,Math.random()*1.4-.7)}},
  claps(at,t,v){for(let i=0;i<t*26;i++)hiss(at+Math.random()*t,.03,v*(.12+Math.random()*.2),1100+Math.random()*900,1000,1.5,'bandpass',out,Math.random()*1.6-.8,.002)},
  brass(notes,v=.16){for(const [at,f,t] of notes)for(const d of [.996,1.004])osc(f*d,f*d,at,t,v,'sawtooth')},
  round(){SFX.brass([[0,523,.14],[.15,523,.14],[.3,659,.14],[.45,784,.5]],.24);osc(140,50,0,.3,.6);SFX.crowd(.25,1.6,1);SFX.claps(.4,1.6,.8)},
  champion(){SFX.brass([[0,523,.16],[.18,523,.1],[.3,523,.16],[.48,698,.3],[.8,659,.16],[.98,698,.16],[1.16,880,.3],[1.5,1047,1.1],[1.5,698,1.1],[1.5,880,1.1]],.1);[0,.48,1.5].forEach(t=>osc(140,45,t,.35,.7));for(let i=0;i<4;i++){const t=1.5+i*.45;osc(500,1700,t,.28,.07);hiss(t+.3,.5,.3,3200,700,.6,'bandpass',out,i%2?.6:-.6)}SFX.crowd(.3,3.6,.65);SFX.claps(.8,3.4,1)},
  card(){[659,880,1175].forEach((f,i)=>osc(f,f,i*.06,.22,.2,'pulse25'))},
  ice(){[2093,1760,1397,1047,784].forEach((f,i)=>osc(f,f*.97,i*.05,.3,.14,'triangle'));hiss(0,.5,.16,7000,3000,2)},
  fog(){hiss(0,.9,.45,300,900,.6,'bandpass',out,0,.25);osc(196,98,.1,.8,.16)},
  shield(){[523,784].forEach(f=>osc(f*2,f*2,0,.7,.16));hiss(0,.06,.4,4200,3800,3)},
  lose(){[[0,392],[.22,370],[.44,349],[.68,311]].forEach(([t,f],i)=>osc(f,i===3?f*.88:f,t,i===3?.7:.2,.2,'triangle'))}
};
const sfx=(n,...a)=>{if(can())try{SFX[n](...a)}catch{}};
/* race music: original chip tunes in the spirit of old consoles (two pulse voices, a triangle bass, noise drums) plus the hand-drum groove.
   Everything speeds up as somebody gets close to finishing. */
let beat=null,mt=0,ms=0,tune='fate',track=store.get('track2','fate');
const DUM=[1,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0],TEK=[0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,1],BASS=[110,0,0,110,0,0,131,0,147,0,0,147,0,131,0,0],LEAD=[0,0,440,0,523,0,0,587,0,0,523,0,440,0,392,0];
const NOTE=n=>{const m=/^([A-G])([#b]?)(\d)$/.exec(n);return m?440*2**(({C:-9,D:-7,E:-5,F:-4,G:-2,A:0,B:2}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0))/12+(m[3]-4)):0};
const TUNES={
  /* epic piano: original pieces, except "king", Edvard Grieg's In the Hall of the Mountain King (1875, public domain) */
  fate:{name:'لعبة المصير',mood:'الثيم الرئيسي',kind:'epic',bpm:94,box:1,pad:1,lh:'0 . 1 . 2 . 1 . 0 . 1 . 2 . 1 .',drum:'heart',
    ch:['D3 F3 A3','D3 F3 A3','G3 Bb3 D4','A3 C#4 E4','Bb3 D4 F4','G3 Bb3 D4','A3 C#4 E4','D3 F3 A3'],
    ld:'A5 . . . F5 . . . D5 . F5 . A5 . . . Bb5 . . A5 . . G5 . F5 . . . . . . . G5 . . . D5 . . . Bb4 . D5 . G5 . . . A5 . . G5 . . E5 . C#5 . . . E5 . . . F5 . . . D5 . F5 . Bb5 . . . A5 . . . G5 . A5 . Bb5 . . . D6 . . . Bb5 . G5 . A5 . . . C#6 . . . E6 . . . C#6 . A5 . D6 . . . . . A5 . D5 . . . . . . .'},
  sand:{name:'عرش الرمال',mood:'ممالك وصحراء',kind:'epic',bpm:88,pad:1,lh:'0 . 0 2 1 . 2 . 0 . 0 2 1 . 2 .',drum:'war',
    ch:['D3 F#3 A3','Eb3 G3 Bb3','D3 F#3 A3','C3 Eb3 G3','D3 F#3 A3','G3 Bb3 D4','Eb3 G3 Bb3','D3 F#3 A3'],
    ld:'D5 . . . A5 . . . G5 . F#5 . G5 . A5 . Bb5 . . . G5 . . . Eb5 . . . . . . . F#5 . . G5 . . A5 . F#5 . . . D5 . . . C5 . . . Eb5 . G5 . F#5 . Eb5 . C5 . . . D5 . . . A5 . . . D6 . . . C6 . Bb5 . Bb5 . . . D6 . . . G5 . A5 . Bb5 . . . G5 . . . Bb5 . A5 . G5 . F#5 . Eb5 . . . D5 . . . . . . . F#5 . A5 . D6 . . .'},
  creep:{name:'خطوات في الظلام',mood:'لا تلتفت!',kind:'epic',bpm:108,box:1,lh:'0 . . . 1 . . . 0 . . . 2 . . .',drum:'tick',
    ch:['E3 G3 B3','E3 G3 B3','F3 A3 C4','B2 D#3 F#3','C3 E3 G3','A2 C3 E3','F#3 A3 C4','B2 D#3 F#3'],
    ld:'E4 . G4 . B4 . . . A#4 . . . B4 . . . E5 . . . D#5 . . . B4 . . . . . . . F4 . A4 . C5 . . . B4 . . . C5 . . . F5 . . . E5 . . . D#5 . . . B4 . . . E5 . G5 . E5 . C5 . G4 . C5 . E5 . . . D5 . . . C5 . . . A4 . B4 . C5 . . . A4 . C5 . F#5 . . . E5 . D#5 . C5 . . . B4 . . . D#5 . . . F#5 . . . B5 . . .'},
  titan:{name:'صدام العمالقة',mood:'أبطال ومعارك',kind:'epic',bpm:114,pad:1,lh:'0 . 2 1 0 . 2 . 0 . 2 1 0 . 2 .',drum:'war',
    ch:['Bb2 D3 F3','F3 A3 C4','G3 Bb3 D4','Eb3 G3 Bb3','Bb2 D3 F3','C3 Eb3 G3','F3 A3 C4','Bb2 D3 F3'],
    ld:'F4 . . F4 Bb4 . . . D5 . . . C5 . Bb4 . C5 . . . A4 . . . F4 . . . . . . . G4 . . A4 Bb4 . . . D5 . . . G5 . . . F5 . . . Eb5 . D5 . Eb5 . . . . . . . D5 . . . F5 . . . Bb5 . . . A5 . G5 . G5 . . . Eb5 . . . C5 . D5 . Eb5 . . . F5 . . . A5 . . . C6 . . . A5 . F5 . Bb5 . . . . . . . F5 . . F5 Bb5 . . .'},
  tower:{name:'قفزة بين الأبراج',mood:'سرعة وحماس',kind:'epic',bpm:130,lh:'0 . 1 2 . 1 2 . 0 . 1 2 . 1 2 .',drum:'run',
    ch:['B2 D3 F#3','G3 B3 D4','D3 F#3 A3','A2 C#3 E3','B2 D3 F#3','G3 B3 D4','E3 G3 B3','F#3 A#3 C#4'],
    ld:'F#5 . . F#5 . . D5 . E5 . . F#5 . . . . G5 . . F#5 . . D5 . B4 . . D5 . . . . A5 . . A5 . . F#5 . G5 . . A5 . . D6 . C#6 . . A5 . . E5 . . . E5 . F#5 . G5 . F#5 . B5 . . A5 . F#5 . . D5 . E5 . F#5 . G5 . B5 . . D6 . B5 . . G5 . A5 . G5 . E5 . G5 . . B5 . G5 . . E5 . F#5 . G5 . F#5 . . A#5 . . C#6 . . . A#5 . F#5 . . .'},
  dawn:{name:'شروق الواحة',mood:'هادئة ومهيبة',kind:'epic',bpm:80,pad:1,lh:'0 . 1 . 2 . 1 . 0 . 1 . 2 . 1 .',drum:'heart',
    ch:['F3 A3 C4','Bb2 D3 F3','F3 A3 C4','C3 E3 G3','D3 F3 A3','Bb2 D3 F3','C3 E3 G3','F3 A3 C4'],
    ld:'C5 . . . F5 . . . . . G5 . A5 . . . Bb5 . . . A5 . . . F5 . . . . . . . A5 . . . C6 . . . . . A5 . G5 . F5 . G5 . . . . . E5 . C5 . . . . . . . D5 . . . F5 . . . A5 . . . G5 . F5 . D5 . . . Bb5 . . . A5 . G5 . F5 . . . G5 . . . C6 . . . E6 . . . D6 . C6 . F5 . A5 . C6 . . . F6 . . . . . . .'},
  king:{name:'ملك الجبل',mood:'كلاسيكية لغريغ',kind:'epic',bpm:104,lh:'0 . . . 2 . . . 0 . . . 2 . . .',drum:'tick',
    ch:['B2 D3 F#3','C#3 F3 G3','B2 D3 F#3','D3 F#3 A3','B2 D3 F#3','C#3 F3 G3','B2 D3 F#3','D3 F#3 A3'],
    ld:'B3 . C#4 . D4 . E4 . F#4 . D4 . F#4 . . . F4 . C#4 . F4 . . . E4 . C4 . E4 . . . B3 . C#4 . D4 . E4 . F#4 . D4 . F#4 . B4 . A4 . F#4 . D4 . F#4 . A4 . . . . . . . B4 . C#5 . D5 . E5 . F#5 . D5 . F#5 . . . F5 . C#5 . F5 . . . E5 . C5 . E5 . . . B4 . C#5 . D5 . E5 . F#5 . D5 . F#5 . B5 . A5 . F#5 . D5 . F#5 . A5 . . . . . . .'},
  trip:{name:'المغامرة',bpm:104,swing:.22,bass:[1,0,0,0,2,0,1,0,1.5,0,0,0,2,0,1.5,0],
    ch:['F3 A3 C4','D3 F3 A3','Bb3 D4 F4','C3 E3 G3','F3 A3 C4','F3 A3 Eb4','Bb3 D4 F4','C3 E3 Bb3'],
    ld:'A4 . C5 . . F5 . E5 . . C5 . D5 . C5 . D5 . F5 . . A5 . G5 . F5 . . D5 . . . Bb4 . D5 . . G5 . F5 . . D5 . E5 . D5 . C5 . E5 . G5 . . Bb5 . A5 . G5 . . . . A5 . . F5 . C5 . . A5 . Bb5 . A5 . F5 . A5 . . G5 . F5 . . Eb5 . F5 . A5 . . . Bb5 . A5 . G5 . F5 . D5 . F5 . G5 . A5 . G5 . . E5 . C5 . . E5 . G5 . F5 . . .'},
  hop:{name:'قفزات',bpm:138,bass:[1,0,0,2,0,0,1,0,2,0,0,1,0,0,2,0],
    ch:['G3 B3 D4','E3 G3 B3','C3 E3 G3','D3 F#3 A3','C3 E3 G3','G3 B3 D4','A3 C4 E4','D3 F#3 A3'],
    ld:'G4 . B4 D5 . B4 . D5 G5 . F#5 . D5 . B4 . E5 . . D5 B4 . G4 . A4 . B4 . E4 . . . C5 . E5 G5 . E5 . C5 B4 . C5 . D5 . E5 . D5 . . A4 F#5 . E5 . D5 . C5 . A4 . . . G5 . G5 . E5 . C5 . E5 . G5 . A5 . G5 . B5 . . G5 . . D5 . B4 . D5 . G5 . . . A5 . G5 . E5 . C5 . A4 . C5 . E5 . A5 . F#5 . A5 . F#5 . D5 . E5 . F#5 . D5 . . .'},
  castle:{name:'القلعة',bpm:124,bass:[1,0,1,0,2,0,1,0,1,0,1,0,2,0,1,0],
    ch:['A3 C4 E4','F3 A3 C4','D3 F3 A3','E3 G#3 B3','A3 C4 E4','G3 B3 D4','F3 A3 C4','E3 G#3 B3'],
    ld:'A4 . C5 . E5 . A5 . G#5 . E5 . C5 . B4 . C5 . . A4 . . F4 . A4 . C5 . F5 . E5 . D5 . F5 . A5 . F5 . E5 . D5 . C5 . D5 . E5 . . B4 . . G#4 . B4 . E5 . G#5 . . . A5 A5 . E5 A5 . E5 . C5 . E5 . A4 . . . G5 G5 . D5 G5 . D5 . B4 . D5 . G4 . . . F5 . E5 . D5 . C5 . A4 . C5 . F5 . . . E5 . F5 . E5 . D5 . C5 . B4 . G#4 . . .'},
  space:{name:'الفضاء',bpm:150,bass:[1,0,1,2,0,1,0,2,1,0,1,2,0,1,2,0],
    ch:['D3 F3 A3','D3 F3 A3','Bb3 D4 F4','C3 E3 G3','D3 F3 A3','G3 Bb3 D4','Bb3 D4 F4','A3 C#4 E4'],
    ld:'D5 . A4 D5 . F5 . D5 A5 . G5 . F5 . E5 . F5 . D5 . A4 . C5 . D5 . . . . . A4 C5 D5 . Bb4 D5 . F5 . Bb5 A5 . F5 . D5 . Bb4 . C5 . E5 . G5 . E5 . C6 . Bb5 . G5 . E5 . A5 . . F5 . . D5 . F5 . A5 . D6 . C6 . Bb5 . G5 . D5 . G5 . Bb5 . A5 . G5 . . . F5 . F5 . D5 . Bb4 . D5 . F5 . G5 . F5 . E5 . C#5 . A4 . C#5 . E5 . G5 . A5 . . .'},
  oasis:{name:'طبول الواحة',bpm:108}};
for(const t of Object.values(TUNES))if(t.ld){t.ld=t.ld.split(' ').map(NOTE);t.ch=t.ch.map(c=>c.split(' ').map(NOTE));if(t.lh)t.lh=t.lh.split(' ').map(x=>x==='.'?-1:+x)}
function drums(at,s,heat){
  const b=s%16,bar=(s>>4)%4;
  if(DUM[b])osc(135,58,at,.2,.75,'sine',mus);if(TEK[b]||(heat>.7&&b%4===2))hiss(at,.05,.5,2300,1700,1.3,'bandpass',mus);
  hiss(at,.02,b%4?.09:.2,8000,7000,1,'bandpass',mus);
  if(BASS[b])osc(BASS[b]*(bar===3?.89:1),BASS[b]*(bar===3?.89:1),at,.16,.3,'triangle',mus);
  if(LEAD[b]&&(bar%2||heat>.45))osc(LEAD[b]*(heat>.75?2:1),LEAD[b]*(heat>.75?2:1),at,.13,.1,'square',mus);
}
/* a struck string: rich overtones that die away, a touch of hammer, and the room around it */
function key(f,at,v,len=1.1){osc(f,f,at,len*Math.min(1.5,Math.sqrt(330/f)+.35),v,'piano',hall);if(v>.12)hiss(at,.018,v*.22,2400,1500,1,'bandpass',hall)}
function pad(f,at,len,v){for(const d of [.997,1.004]){const o=ac.createOscillator(),n=ac.currentTime+at,g=ac.createGain();o.type='triangle';o.frequency.value=f*d;g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(v,n+len*.45);g.gain.linearRampToValueAtTime(.0001,n+len*1.15);o.connect(g).connect(hall);o.start(n);o.stop(n+len*1.2)}}
function boom(at,v){osc(98,46,at,.5,v,'sine',hall);hiss(at,.09,v*.3,420,160,.7,'bandpass',hall)}
function epic(t,at,s,heat){
  const n=t.ld.length,i=s%n,b=i%16,bar=i>>4,c=t.ch[bar],again=Math.floor(s/n)%2,six=15/(t.bpm*(1+heat*.32)),f=t.ld[i];
  if(f){key(f,at,.3);if(again||heat>.55)key(f/2,at+.006,.16);if(t.box&&!again)osc(f*2,f*2,at,.5,.05,'sine',hall)}
  const l=t.lh[b];if(l>=0)key(c[l]*(l===0&&b===0?.5:1),at,b%8?.13:.2,.8);
  if(b===0){if(t.pad)c.forEach(x=>pad(x,at,six*16,.05));if(again||heat>.4)key(c[0]/2,at,.2,1.6)}
  const big=heat>.6||again;
  if(t.drum==='heart'){if(b===0||b===3)boom(at,b?.28:.42)}
  else if(t.drum==='war'){if(b===0||b===8||(big&&(b===6||b===14)))boom(at,b%8?.35:.6);if(b%4===2)hiss(at,.05,.12,1500,900,1,'bandpass',hall);if(bar%4===3&&b>11)hiss(at,.05,.1+.05*(b-11),1900,1300,.9,'bandpass',hall)}
  else if(t.drum==='tick'){if(b%4===0)hiss(at,.02,b?.12:.2,3200,2600,3,'bandpass',hall);if(b===0&&(bar%2===0||big))boom(at,.4)}
  else{if(b===0||b===6||b===10)boom(at,.45);if(b===4||b===12)hiss(at,.1,.26,2600,1300,.7,'bandpass',hall);if(b%2===0)hiss(at,.02,.07,8500,7500,1,'highpass',mus)}
}
function step(at,s,heat){
  const t=TUNES[tune]||TUNES.fate;if(t.kind==='epic')return epic(t,at,s,heat);if(!t.ld)return drums(at,s,heat);
  if(t.swing&&s%2)at+=t.swing*15/t.bpm;const n=t.ld.length,i=s%n,b=i%16,c=t.ch[i>>4],second=Math.floor(s/n)%2;
  if(t.ld[i]){let len=1;while(len<4&&!t.ld[(i+len)%n])len++;osc(t.ld[i],t.ld[i],at,.075*len+.03,.2,second?'pulse25':'pulse50',mus)}
  if(b%2===0||heat>.6){const f=c[(b>>1)%3]*2;osc(f,f,at,.06,.07,'pulse12',mus)}          // quick broken chord
  if(t.bass[b]){const f=c[0]/2*t.bass[b];osc(f,f,at,.13,.42,'triangle',mus)}
  if(b%8===0)osc(150,50,at,.1,.5,'square',mus);if(b%8===4)hiss(at,.08,.42,3800,1800,.7,'bandpass',mus);
  if(b%2===0||heat>.75)hiss(at,.018,.16,9000,8000,1,'highpass',mus);
}
const nextTune=()=>{const k=Object.keys(TUNES);tune=TUNES[track]?track:k[(k.indexOf(tune)+1)%k.length]};
/* what: true for a match, 'menu' for the gentle tune behind the menu, or a number of ms to let a tune be heard */
function music(what){
  clearInterval(beat);beat=null;if(!what)return;const menu=what==='menu',till=typeof what==='number'?Date.now()+what:0;
  if(menu)tune='fate';else nextTune();if(mus)mus.gain.value=(menu?.26:.36)*(TUNES[tune].kind==='epic'?1.2:1);ms=0;mt=0;
  beat=setInterval(()=>{
    if(menu?G:till?Date.now()>till||G:!G?.run)return till&&!G?music('menu'):music(false);
    if(sound<2||!can()||document.hidden){mt=0;return}
    const n=ac.currentTime;if(mt<n)mt=n+.05;const heat=menu?0:till?.3:Math.max(...bd.map(b=>b.pct||0));
    while(mt<n+.2){step(mt-n,ms++,heat);mt+=60/(TUNES[tune].bpm*(1+heat*.32))/4}},60);
}

/* the pieces: one colour and one mark each, in the shape the player picked */
const SHAPES={ring:'حلقات',donut:'دونات',gem:'جواهر',cube:'مكعبات',rock:'أحجار',drum:'طبول',royal:'ملكية',planet:'كواكب'};
let shape=store.get('shape','ring');if(!SHAPES[shape])shape='ring';
const JAG=[.96,1.05,.9,1.02,.94,1.06,.92,1];
function piece(c,x,y,rx,h,k,lit,kind=shape){
  const ry=rx*.26,[a,b,d]=COL[k],side=(l,m,n)=>{const g=c.createLinearGradient(x-rx,0,x+rx,0);g.addColorStop(0,n);g.addColorStop(.22,m);g.addColorStop(.4,l);g.addColorStop(.6,m);g.addColorStop(1,n);return g};
  const line=()=>{c.lineWidth=lit?3:1.2;c.strokeStyle=lit?'#fff':d;c.stroke()},poly=p=>{c.beginPath();p.forEach(([u,v])=>c.lineTo(u,v));c.closePath()},hole=(f=d)=>{c.beginPath();c.ellipse(x,y-h,rx*.3,ry*.34,0,0,7);c.fillStyle=f;c.fill()};
  c.lineJoin='round';
  const barrel=(w,bulge)=>{c.beginPath();c.moveTo(x-rx*w,y-h);c.quadraticCurveTo(x-rx*bulge,y-h/2,x-rx*w,y);c.ellipse(x,y,rx*w,ry,0,Math.PI,0,true);c.quadraticCurveTo(x+rx*bulge,y-h/2,x+rx*w,y-h);c.closePath()};
  if(kind==='donut'){
    barrel(.86,1.12);c.fillStyle=side('#f3c78c','#dc9a4e','#a9662a');c.fill();c.lineWidth=lit?3:1.2;c.strokeStyle=lit?'#fff':'#8a5227';c.stroke();
    c.beginPath();c.moveTo(x-rx*.9,y-h);c.quadraticCurveTo(x-rx*1.04,y-h*.7,x-rx*.97,y-h*.42);const n=6;for(let i=0;i<n;i++){const u=x-rx*.97+rx*1.94*(i+1)/n,m=x-rx*.97+rx*1.94*(i+.5)/n,z=Math.sqrt(Math.max(0,1-((u-x)/rx)**2))*ry,q=Math.sqrt(Math.max(0,1-((m-x)/rx)**2))*ry;c.quadraticCurveTo(m,y-h*(i%2?.02:.2)+q,u,y-h*.42+z)}c.quadraticCurveTo(x+rx*1.04,y-h*.7,x+rx*.9,y-h);c.closePath();c.fillStyle=side(a,b,d);c.fill();
    c.beginPath();c.ellipse(x,y-h,rx*.9,ry,0,0,7);c.fillStyle=a;c.fill();if(lit)line();
    for(let i=0;i<9;i++){const t=i*.7+k,u=x+Math.cos(t)*rx*.62,v=y-h+Math.sin(t)*ry*.64;c.strokeStyle=['#fff','#ffe26b','#8ff0ff'][i%3];c.lineWidth=Math.max(1.4,rx*.06);c.lineCap='round';c.beginPath();c.moveTo(u,v);c.lineTo(u+rx*.09*Math.cos(t*3),v+ry*.2*Math.sin(t*3));c.stroke()}c.lineCap='butt';hole('#8a5227');
  }else if(kind==='gem'){
    const T=y-h,w=rx*.98,n=rx*.5,m=T+h*.34;
    const L=[x-w,T+ry*.1],R=[x+w,T+ry*.1],l=[x-n,T+ry*.95],e=[x+n,T+ry*.95],bl=[x-w*.8,y+ry*.2],br=[x+w*.8,y+ry*.2],b1=[x-n*.8,y+ry*.95],b2=[x+n*.8,y+ry*.95];
    poly([L,l,b1,bl]);c.fillStyle=d;c.fill();poly([l,e,b2,b1]);c.fillStyle=b;c.fill();poly([e,R,br,b2]);c.fillStyle=d;c.fill();
    c.globalAlpha=.55;poly([L,l,[x-n*1.2,m+ry]]);c.fillStyle=a;c.fill();poly([l,e,[x,m+ry*1.1]]);c.fillStyle='#fff';c.globalAlpha=.28;c.fill();poly([e,R,[x+n*1.4,m+ry]]);c.fillStyle=b;c.globalAlpha=.9;c.fill();c.globalAlpha=1;
    const top=[L,l,e,R,[x+n,T-ry*.8],[x-n,T-ry*.8]];poly(top);c.fillStyle=a;c.fill();c.globalAlpha=.5;poly([L,[x-n,T-ry*.8],[x-n*.2,T-ry*.8],[x-n*.6,T+ry*.95],l]);c.fillStyle='#fff';c.fill();c.globalAlpha=1;poly(top);line();poly([L,l,e,R,br,b2,b1,bl]);line();hole();
  }else if(kind==='cube'){
    const T=y-h,w=rx*.94,f=T+ry*.85,z=y+ry*.85;c.beginPath();c.roundRect(x-w,f,w*2,z-f,Math.min(5,h*.2));const g=c.createLinearGradient(0,f,0,z);g.addColorStop(0,b);g.addColorStop(1,d);c.fillStyle=g;c.fill();line();
    c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=2;c.strokeRect(x-w*.84,f+h*.13,w*1.68,Math.max(2,z-f-h*.26));poly([[x-w,f+1],[x+w,f+1],[x+w*.8,T-ry*.8],[x-w*.8,T-ry*.8]]);c.fillStyle=a;c.fill();line();hole();
  }else if(kind==='rock'){
    const T=y-h,p=[];for(let i=0;i<=8;i++){const t=Math.PI-i*Math.PI/8,q=JAG[(i+k*3)%8];p.push([x+Math.cos(t)*rx*.95*(i%8?q>1?1:q:1),y+Math.sin(t)*ry*q])}const u=[];for(let i=0;i<12;i++){const t=i*Math.PI/6,q=JAG[(i+k)%8];u.push([x+Math.cos(t)*rx*.93*(q>1?1:q),T+Math.sin(t)*ry*q])}
    poly([[x-rx*.93,T],[x-rx*JAG[k%8],y-h*.55],...p,[x+rx*JAG[(k+3)%8],y-h*.45],[x+rx*.93,T]]);c.fillStyle=side(b,b,d);c.fill();line();
    c.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<5;i++){c.beginPath();c.ellipse(x+rx*(-.75+((i*7+k*5)%11)/7),y-h*(.2+((i*3+k)%5)/9)+ry*.6,rx*.05,h*.05,0,0,7);c.fill()}
    c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1.6;c.beginPath();c.moveTo(x-rx*.8,y-h*.6+ry*.5);c.lineTo(x-rx*.62,y-h*.4+ry*.8);c.lineTo(x-rx*.7,y-h*.2+ry*.7);c.stroke();poly(u);c.fillStyle=a;c.fill();line();hole();
  }else if(kind==='drum'){
    barrel(.9,.94);c.fillStyle=side(a,b,d);c.fill();line();const Y=(u,v)=>y-h*v+Math.sqrt(Math.max(0,1-u*u))*ry;
    c.strokeStyle='rgba(255,243,214,.5)';c.lineWidth=Math.max(1.3,rx*.05);c.beginPath();for(let i=0;i<=8;i++){const u=-.86+i*.215;c.lineTo(x+u*rx,Y(u,i%2?.24:.8))}c.stroke();
    for(const v of [.93,.08]){c.strokeStyle='#ffcb2e';c.lineWidth=Math.max(2.4,h*.13);c.beginPath();c.ellipse(x,y-h*v,rx*.9,ry,0,0,Math.PI);c.stroke()}
    c.beginPath();c.ellipse(x,y-h,rx*.9,ry,0,0,7);c.fillStyle='#fff3d6';c.fill();c.strokeStyle='#d99a0b';c.lineWidth=2;c.stroke();c.beginPath();c.ellipse(x,y-h,rx*.6,ry*.62,0,0,7);c.fillStyle=a;c.fill();if(lit){barrel(.9,.94);line()}hole();
  }else if(kind==='royal'){
    barrel(.93,1.02);c.fillStyle=side(a,b,d);c.fill();line();for(const v of [.9,.1]){c.beginPath();c.ellipse(x,y-h*v,rx*.95,ry,0,0,Math.PI);c.strokeStyle='#a86f00';c.lineWidth=h*.22;c.stroke();c.strokeStyle='#ffcb2e';c.lineWidth=h*.15;c.stroke()}
    for(const u of [-.68,.68]){c.beginPath();c.arc(x+u*rx,y-h*.5+ry*.72,Math.min(h*.13,rx*.09),0,7);c.fillStyle='#fff';c.fill();c.strokeStyle='#a86f00';c.lineWidth=1;c.stroke()}
    c.beginPath();c.ellipse(x,y-h,rx*.93,ry,0,0,7);c.fillStyle='#ffcb2e';c.fill();c.lineWidth=lit?3:1.5;c.strokeStyle=lit?'#fff':'#a86f00';c.stroke();c.beginPath();c.ellipse(x,y-h,rx*.68,ry*.68,0,0,7);c.fillStyle=a;c.fill();hole();
  }else if(kind==='planet'){
    barrel(.8,1.2);c.fillStyle=side(a,b,d);c.fill();line();c.save();barrel(.8,1.2);c.clip();c.globalAlpha=.4;for(const [v,q,w] of [[.72,a,.16],[.3,d,.2]]){c.beginPath();c.ellipse(x,y-h*v,rx,ry*1.05,0,0,Math.PI);c.strokeStyle=q;c.lineWidth=h*w;c.stroke()}c.globalAlpha=.3;c.fillStyle='#000';c.beginPath();c.ellipse(x-rx*.62,y-h*.45+ry*.4,rx*.12,h*.12,0,0,7);c.ellipse(x+rx*.7,y-h*.6+ry*.3,rx*.08,h*.09,0,0,7);c.fill();c.restore();
    c.beginPath();c.ellipse(x,y-h*.5,rx*1.02,ry*1.05,0,.12,Math.PI-.12);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=Math.max(1.5,h*.07);c.stroke();c.beginPath();c.ellipse(x,y-h,rx*.8,ry*.9,0,0,7);c.fillStyle=a;c.fill();line();hole();
  }else{barrel(.93,1.06);c.fillStyle=side(a,b,d);c.fill();line();c.beginPath();c.ellipse(x,y-h,rx*.93,ry,0,0,7);c.fillStyle=a;c.fill();line();hole()}
    const s=Math.min(h*.26,rx*.22),v=y-h/2+ry*.98;c.fillStyle='rgba(255,255,255,.92)';c.beginPath();
    if(k===0)c.arc(x,v,s,0,7);else if(k===1)c.rect(x-s*.9,v-s*.9,s*1.8,s*1.8);
    else if(k===2){for(let i=0;i<10;i++){const q=i%2?s*.5:s*1.2,t=i*Math.PI/5-Math.PI/2;c.lineTo(x+q*Math.cos(t),v+q*Math.sin(t))}}
    else if(k===3){c.moveTo(x,v-s*1.1);c.lineTo(x+s*1.15,v+s*.9);c.lineTo(x-s*1.15,v+s*.9)}
    else if(k===5){const q=s*.42;c.rect(x-q,v-s*1.1,q*2,s*2.2);c.rect(x-s*1.1,v-q,s*2.2,q*2)}
    else if(k===6){c.arc(x,v,s*1.1,0,7);c.arc(x,v,s*.55,0,7,true)}
    else if(k===7){c.arc(x,v,s*1.15,.9,5.4);c.arc(x+s*.55,v,s*.95,4.9,1.4,true)}
    else{c.moveTo(x,v-s*1.2);c.lineTo(x+s*1.2,v);c.lineTo(x,v+s*1.2);c.lineTo(x-s*1.2,v)}
    if(k<8)c.fill();
}

const SHIELD='<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z" fill="#ffcb2e" stroke="#06384a" stroke-width="2"/></svg>';
class Board{
  constructor(el,day){
    this.el=el;
    if(day!==undefined){el.innerHTML=scene(day)+'<div class="hud"><span class="nm"></span><span class="pips"></span><span class="shd">'+SHIELD+'</span><span class="prog"><b></b></span></div><div class="cards"></div><canvas></canvas><div class="msg" aria-live="polite"></div>';}
    else el.innerHTML='<canvas></canvas>';
    this.cv=el.querySelector('canvas');this.cx=this.cv.getContext('2d');this.p=[];this.sel=-1;this.live=false;this.bits=[];this.keys='';this.pan=day===1?-.35:day===0?.35:0;
    this.ro=new ResizeObserver(()=>this.size());this.ro.observe(this.cv);
    this.cv.addEventListener('pointerdown',e=>{if(!this.live)return;e.preventDefault();this.held={id:e.pointerId,c:this.at(e),was:this.sel};this.tap(this.held.c)});
    this.ac=new AbortController();const o={signal:this.ac.signal};
    addEventListener('pointerup',e=>{const h=this.held;if(!h||h.id!==e.pointerId)return;this.held=null;const c=this.at(e);if(this.live&&c!==h.c&&h.was<0&&this.sel===h.c)this.tap(c)},o);
    addEventListener('pointercancel',()=>this.held=null,o);
  }
  end(){this.ro.disconnect();this.ac.abort();this.el.remove()}
  size(){const r=Math.min(devicePixelRatio||1,2);this.W=this.cv.clientWidth;this.H=this.cv.clientHeight;this.cv.width=this.W*r;this.cv.height=this.H*r;this.cx.setTransform(r,0,0,r,0,0);this.dirty=true}
  at(e){const b=this.cv.getBoundingClientRect();let x=(e.clientX-b.left)/b.width;if(getComputedStyle(this.el).transform.startsWith('matrix(-1'))x=1-x;return Math.max(0,Math.min(this.p.length-1,Math.floor((x*this.W-this.geo().x0)/this.geo().cw)))}
  geo(){const n=this.p.length||6,cw=Math.min(this.W*.98/n,150),rx=cw*.46,base=this.H-(this.keys&&fine?30:14)-rx*.3,h=Math.min((base-6)/(this.cap+2.1),rx*1.02);return{cw,rx,h,base,x0:(this.W-cw*n)/2,hov:base-h*(this.cap+.75)}}
  xy(c,i){const g=this.geo();return{x:g.x0+g.cw*(c+.5),y:g.base-i*g.h}}
  load(p,cap){this.p=p.map(s=>s.map(k=>({k,a:null})));this.cap=cap;this.sel=-1;this.moves=0;this.fz=this.fog=0;this.el.classList.remove('ice');this.bits=[];this.lock=p.map(()=>false);this.prog();this.dirty=true}
  st(){return this.p.map(s=>s.map(r=>r.k).join('')).join('.')}
  tap(c){
    if(!this.live||c<0||c>=this.p.length)return;if(this.fz>performance.now())return this.shake(c);
    if(this.sel<0){if(!this.p[c].length||this.lock[c]){this.shake(c);return}this.sel=c;this.t0=performance.now();sfx('lift',this.pan);this.dirty=true;return}
    if(c===this.sel){this.sel=-1;sfx('back',this.pan);this.dirty=true;return}
    if(this.p[c].length>=this.cap){this.shake(c);return}
    this.move(this.sel,c);
  }
  shake(c){this.sh={c,t:performance.now()};this.dirty=true;sfx('no',this.pan)}
  move(a,b,quiet){
    const g=this.geo(),s=this.p[a],r=s[s.length-1],o=this.xy(a,s.length-1);
    r.a={x:o.x,y:this.sel===a?g.hov:o.y,t:performance.now()};
    s.pop();this.p[b].push(r);this.sel=-1;this.moves++;if(this.cap&&this!==demo){const v=quiet?.4:1;sfx('fly',this.pan,v);sfx('clack',calm?.06:.19,this.p[b].length,this.pan,v)}
    const q=this.p[b];
    if(q.length===this.cap&&q.every(z=>z.k===r.k)){this.lock[b]=true;if(this.lock.filter(Boolean).length<this.p.length-1)this.oncolor?.();if(this!==demo)sfx('color',this.lock.filter(Boolean).length*2,this.pan,quiet?.45:1);this.burst(b)}
    this.prog();this.dirty=true;
    if(!quiet||this.auto)this.onmove?.(a,b);
    if(this.lock.filter(Boolean).length===this.p.length-1)this.ondone?.();
  }
  prog(){const best={};for(const s of this.p)if(s.length){let n=1;while(n<s.length&&s[n].k===s[0].k)n++;best[s[0].k]=Math.max(best[s[0].k]||0,n)}
    this.pct=Object.values(best).reduce((a,b)=>a+b,0)/((this.p.length-1)*this.cap||1);const b=this.el.querySelector('.prog b');if(b)b.style.width=this.pct*100+'%'}
  sync(st){ /* follow the other device; anything malformed is ignored */
    if(typeof st!=='string'||st.length>90||st===this.st())return;const q=st.split('.');if(q.length!==this.p.length)return;
    const srt=s=>s.replace(/\./g,'').split('').sort().join('');if(srt(st)!==srt(this.st())||q.some(s=>s.length>this.cap))return;
    const cur=this.st().split('.'),d=q.map((s,i)=>s===cur[i]?-1:i).filter(i=>i>=0);
    if(d.length===2)for(const [a,b] of [d,[d[1],d[0]]])if(cur[a].slice(0,-1)===q[a]&&cur[b]===q[b].slice(0,-1)&&cur[a].slice(-1)===q[b].slice(-1))return this.move(a,b,1);
    const m=this.moves;this.load(q.map(s=>[...s].map(Number)),this.cap);this.moves=m;this.lock=this.p.map(s=>s.length===this.cap&&s.every(r=>r.k===s[0].k));
  }
  burst(c){if(calm)return;const g=this.geo(),x=g.x0+g.cw*(c+.5);for(let i=0;i<22;i++)this.bits.push({x,y:g.hov+g.h,vx:(Math.random()-.5)*5,vy:-Math.random()*5-1,c:COL[i%8][1],l:1})}
  party(){if(calm)return;for(let i=0;i<90;i++)this.bits.push({x:Math.random()*this.W,y:-Math.random()*this.H*.6,vx:(Math.random()-.5)*2,vy:Math.random()*2+1,c:COL[i%8][0],l:2.2});this.dirty=true}
  say(t){const m=this.el.querySelector('.msg');m.textContent=t;m.classList.remove('pop');void m.offsetWidth;if(t)m.classList.add('pop')}
  ring(x,y,g,k,lit){piece(this.cx,x,y,g.rx,g.h*.94,this.fog>performance.now()?8:k,lit)}
  pole(x,y0,y1,g,col){const c=this.cx,w=g.rx*.27,e=w*.3;if(y1>=y0)return;const gr=c.createLinearGradient(x-w,0,x+w,0);gr.addColorStop(0,col[1]);gr.addColorStop(.4,col[0]);gr.addColorStop(1,col[1]);c.fillStyle=gr;c.beginPath();c.moveTo(x-w,y1);c.lineTo(x-w,y0);c.ellipse(x,y0,w,e,0,Math.PI,0,true);c.lineTo(x+w,y1);c.fill();c.beginPath();c.ellipse(x,y1,w,e,0,0,7);c.fillStyle=col[0];c.fill()}
  draw(now){
    if(!this.W||!this.p.length)return;
    const c=this.cx,g=this.geo(),n=this.p.length,w=g.cw*n,tip=g.base-g.h*(this.cap+.38),mv=[];let busy=this.sel>=0||this.bits.length>0;
    c.clearRect(0,0,this.W,this.H);
    const by=g.base-g.rx*.3,bh=g.rx*.62;c.fillStyle='#7c3413';c.beginPath();c.roundRect(g.x0,by+8,w,bh,12);c.fill();c.fillStyle='#c4622d';c.beginPath();c.roundRect(g.x0,by,w,bh,12);c.fill();
    for(let i=0;i<n;i++){
      let x=g.x0+g.cw*(i+.5);if(this.sh?.c===i){const t=(now-this.sh.t)/260;if(t<1){x+=Math.sin(t*20)*5*(1-t);busy=true}else this.sh=null}
      const s=this.p[i],ok=this.sel>=0&&i!==this.sel&&s.length<this.cap;let still=0;
      this.poleCol=this.lock[i]?['#ffe58a','#d99a0b']:ok?['#ffffff','#7fe3a0']:['#f3d3a0','#a96a34'];
      s.forEach((r,j)=>{const y=g.base-j*g.h;
        if(r.a){let t=Math.max(0,now-r.a.t)/(calm?60:210);if(t>=1)r.a=null;else{busy=true;mv.push([r,i,x,y,t]);return}}
        if(i===this.sel&&j===s.length-1){mv.push([r,i,x,g.hov+Math.sin((now-this.t0)/170)*2.5,2]);return}
        this.ring(x,y,g,r.k,this.lock[i]);still=j+1});
      this.pole(x,g.base-still*g.h+(still?g.h*.06:0),tip,g,this.poleCol);
      if(this.lock[i]){c.fillStyle='#ffcb2e';c.strokeStyle='#a86f00';c.lineWidth=1.5;c.beginPath();c.arc(x,tip-g.h*.12,g.rx*.3,0,7);c.fill();c.stroke()}
      if(this.keys&&fine){c.fillStyle='#fff';c.font='700 16px "Baloo Bhaijaan 2",sans-serif';c.textAlign='center';c.fillText(this.keys[i],x,this.H-4)}
    }
    for(const [r,i,x,y,t] of mv){
      if(t===2){this.ring(x,y,g,r.k,1);continue}
      let X,Y;const e=t*t*(3-2*t);if(t<.55){const q=Math.min(1,e/.575);X=r.a.x+(x-r.a.x)*q;Y=r.a.y+(g.hov-r.a.y)*Math.min(1,t/.22)}else{X=x;Y=g.hov+(y-g.hov)*((t-.55)/.45)**2}
      this.ring(X,Y,g,r.k);if(t>=.55&&Y-g.h>tip)this.pole(X,Y-g.h*.94,tip,g,['#f3d3a0','#a96a34']);
    }
    for(const b of this.bits){b.x+=b.vx;b.y+=b.vy;b.vy+=.13;b.l-=.016;c.globalAlpha=Math.max(0,Math.min(1,b.l));c.fillStyle=b.c;c.fillRect(b.x,b.y,7,9)}c.globalAlpha=1;
    this.bits=this.bits.filter(b=>b.l>0&&b.y<this.H+20);this.dirty=busy;
  }
}


/* the opponents: a face, and what each one says at the start, when it wins a round and when it loses one */
const eye=(x,y,r=3.2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#06384a"/><circle cx="${x+1}" cy="${y-1}" r="${r*.35}" fill="#fff"/>`;
const FACE=[
 `<path d="M24 5q-5-5-3 2m3-2q4-5 4 2" stroke="#f39a00" stroke-width="3" fill="none"/><circle cx="24" cy="26" r="18" fill="#ffd93b"/>${eye(17,23)}${eye(31,23)}<path d="M19 29h10l-5 7z" fill="#f36c0a"/><circle cx="12" cy="30" r="3" fill="#ffab91"/><circle cx="36" cy="30" r="3" fill="#ffab91"/>`,
 `<path d="M4 34a20 20 0 0 1 40 0z" fill="#8a5227"/><path d="M12 31l5-9h14l5 9z" fill="#c4622d"/><ellipse cx="24" cy="33" rx="13" ry="11" fill="#6fcf6a"/>${eye(19,31)}${eye(29,31)}<path d="M19 38q5 4 10 0" stroke="#0b6e30" stroke-width="2.4" fill="none"/>`,
 `<path d="M5 5l14 9H9zM43 5l-14 9h10z" fill="#b84a00"/><path d="M5 6q19 8 38 0 2 22-19 38Q3 28 5 6z" fill="#f47b20"/><path d="M7 24q9 0 17 20Q9 36 7 24zM41 24q-9 0-17 20 15-8 17-20z" fill="#fff"/>${eye(16,22)}${eye(32,22)}<circle cx="24" cy="41" r="3.6" fill="#06384a"/>`,
 `<path d="M24 4q20 3 18 24-2 14-18 16Q8 42 6 28 4 7 24 4z" fill="#7a5a3a"/><path d="M24 14q13 0 14 13-3 13-14 14-11-1-14-14 1-13 14-13z" fill="#f6e3c0"/><path d="M9 17l12 5M39 17l-12 5" stroke="#3b2816" stroke-width="4"/>${eye(17,25)}${eye(31,25)}<path d="M19 27h10q0 9-5 13 1-6-5-13z" fill="#ffbf0f"/>`,
 `<circle cx="10" cy="11" r="7" fill="#f39a00"/><circle cx="38" cy="11" r="7" fill="#f39a00"/><circle cx="24" cy="26" r="19" fill="#ff9d1c"/><path d="M24 7v9M16 9l2 7M32 9l-2 7M5 25l8 2M5 32l8-1M43 25l-8 2M43 32l-8-1" stroke="#06384a" stroke-width="3.4"/><ellipse cx="24" cy="35" rx="10" ry="8" fill="#fff"/><path d="M12 19l8 4M36 19l-8 4" stroke="#06384a" stroke-width="2.6"/>${eye(17,25)}${eye(31,25)}<path d="M20 30h8l-4 4z" fill="#e2322f"/><path d="M19 37h10l-2 4-1.600-3h-3L21 41z" fill="#06384a"/>`,
 `<path d="M10 14L4 2l13 8zM38 14l6-12-13 8z" fill="#ffcb2e"/><path d="M24 6q20 0 20 22v16l-7-5-6 5-7-5-7 5-6-5-7 5V28Q4 6 24 6z" fill="#7a2bd0"/><circle cx="24" cy="21" r="8.500" fill="#fff"/>${eye(24,21,4.600)}<path d="M11 32h26q-3 9-13 9T11 32z" fill="#06384a"/><path d="M14 32l3 4 3-4zM28 32l3 4 3-4z" fill="#fff"/>`];
/* Tannoon: starts as a clumsy egg and grows with the player. After every round his pace moves toward what this player can just about beat. */
const GROW=6,SLOW=3600,FAST=430;let foe=+store.get('foe',SLOW);if(!(foe>=FAST&&foe<=SLOW))foe=SLOW;
const power=(m=foe)=>1+Math.round(9*Math.log(SLOW/m)/Math.log(SLOW/FAST)),stage=()=>power()<4?0:power()<8?1:2;
const slip=()=>.32*Math.max(0,(foe-900)/(SLOW-900));
function grow(won,ms,par){const p=ms/Math.max(4,par),was=power();foe=won?Math.min(foe*.93,(foe+p*.97)/2):foe*1.13;foe=Math.round(Math.max(FAST,Math.min(SLOW,foe)));store.set('foe',foe);return power()-was}
const DRAGON=[
 `<path d="M24 3q15 9 15 25 0 16-15 16T9 28Q9 12 24 3z" fill="#fff3d6"/><path d="M9 26l6-5 5 6 5-6 5 6 5-6 4 5" fill="none" stroke="#b98a4a" stroke-width="2.4"/><circle cx="17" cy="13" r="2.500" fill="#7fd6a0"/><circle cx="30" cy="17" r="3" fill="#7fd6a0"/><circle cx="15" cy="37" r="2.600" fill="#7fd6a0"/>${eye(19,31)}${eye(29,31)}<path d="M21 37q3 3 6 0" stroke="#06384a" stroke-width="2" fill="none"/>`,
 `<path d="M12 14L9 4l9 6zM36 14l3-10-9 6z" fill="#ffcb2e"/><path d="M2 26l8-6v12zM46 26l-8-6v12z" fill="#0f9d6b"/><circle cx="24" cy="25" r="17" fill="#3ccf8e"/><ellipse cx="24" cy="33" rx="11" ry="7.500" fill="#c8f7dd"/>${eye(17,22,4)}${eye(31,22,4)}<circle cx="21" cy="31" r="1.300" fill="#0b6e4a"/><circle cx="27" cy="31" r="1.300" fill="#0b6e4a"/><path d="M19 36q5 4 10 0" stroke="#0b6e4a" stroke-width="2" fill="none"/>`,
 `<path d="M11 16L3 1l15 9zM37 16l8-15-15 9z" fill="#ffcb2e"/><path d="M24 5l4 7h-8z" fill="#ff6a5e"/><path d="M0 22l11 0-3 15zM48 22l-11 0 3 15z" fill="#8e1f3a"/><path d="M24 9q18 0 17 17l-6 14-11 5-11-5-6-14Q6 9 24 9z" fill="#e2322f"/><path d="M14 31q10-5 20 0l-3 9-7 3-7-3z" fill="#ffb199"/><path d="M11 18l9 4M37 18l-9 4" stroke="#5e0f18" stroke-width="3"/>${eye(17,25,3.500)}${eye(31,25,3.500)}<circle cx="21" cy="33" r="1.500" fill="#5e0f18"/><circle cx="27" cy="33" r="1.500" fill="#5e0f18"/><path d="M18 38l2 3 2-3zM26 38l2 3 2-3z" fill="#fff"/>`];
const HATCH=[['أنا… بيضة؟','فزت؟ كيف؟!','طق… طق… أتعلم!'],['كبرت قليلاً!','تعلمتها منك!','سأكبر أكثر!'],['الآن دوري!','علّمتني جيداً!','ما زلت تفوز؟!']];
const talk=n=>G.bot===GROW?HATCH[stage()][n]:TALK[G.bot][n],foeName=()=>BOTS[bot][0]+(bot===GROW?' '+power():'');
const face=(i,s=48)=>`<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${i===GROW?DRAGON[stage()]:FACE[i]}</svg>`;
const TALK=[['صوصو! نلعب؟','فزت؟! صوصو!','واو، أنت سريع!'],['خطوة… خطوة…','البطيء يصل!','انتظرني!'],['عندي خطة…','خدعتك!','كيف عرفت؟'],['عيني عليك!','خطفتها!','رميت ريشي!'],['غررر!','وجبة سهلة!','هذه المرة فقط!'],['أتحداك تلحقني!','هاهاها! غيرك؟','مستحيل!!']];

/* what the player chose, remembered on this device */
const A=new Board($('A'),1);let bd=[A];const demo=new Board($('demo'));
let mode=store.get('mode','local'),lv=+store.get('lv2','3'),tg=+store.get('tg','3'),esc=store.get('esc','0')==='1',bot=+store.get('bot','1'),pw=store.get('pw','1')==='1',G=null,timers=[];
if(!['local','net','bot'].includes(mode))mode='local';if(!LEVELS[lv])lv=3;if(!BOTS[bot])bot=1;if(!TARGETS.includes(tg))tg=3;
const later=(f,ms)=>{const t=setTimeout(f,ms);timers.push(t);return t};
const wipe=()=>{music(false);timers.forEach(clearTimeout);timers=[]};
const newSeed=()=>Math.floor(Math.random()*2**31),nameOf=(v,d)=>(typeof v==='string'?v.trim().slice(0,14):'')||d;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const wins=n=>n===1?'جولة واحدة':n===2?'جولتين':n+' جولات';
const clockOf=ms=>{const s=ms/1000;return s<60?s.toFixed(1)+' ث':Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')};

/* the computer's plan is worked out in a worker, so the countdown never stutters */
let wk,wid=0;const waits=new Map();
function plan(p,k,w=40){return new Promise(ok=>{try{if(!wk){wk=new Worker(URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(new URL('core.js',location.href).href)});onmessage=e=>{const [i,p,k,w]=e.data;postMessage([i,solve(p,k,w)||solve(p,k,w*4)])}`],{type:'text/javascript'})));wk.onmessage=e=>{waits.get(e.data[0])?.(e.data[1]);waits.delete(e.data[0])};wk.onerror=()=>{waits.forEach(f=>f(null));waits.clear()}}
  waits.set(++wid,ok);wk.postMessage([wid,p,k,w])}catch{ok(solve(p,k,w))}}).then(m=>m||solve(p,k,w)||[])}

/* a match on screen: board A is always mine, the others follow */
function openMatch(names,m,l,target){
  hit(m);
  bd.slice(1).forEach(b=>b.end());$('ops').replaceChildren();
  G={m,l,lv:l,tg:target,w:names.map(()=>0),names,run:false,r:0,log:[]};
  bd=[A,...names.slice(1).map((n,i)=>{const d=el('div','side');d.id='P'+i;$('ops').append(d);return new Board(d,0)})];
  $('menu').hidden=true;$('end').hidden=true;$('game').hidden=false;$('game').className=(m==='local'?'local':m==='day'?'solo':'watching')+' o'+(names.length-1);
  bd.forEach((b,i)=>{b.el.querySelector('.nm').textContent=names[i];b.el.classList.toggle('watch',i>0&&m!=='local');b.el.classList.remove('off');b.keys='';b.say('');b.onmove=b.ondone=b.oncolor=null;b.el.classList.remove('sh')});
  if(m==='net')A.onmove=(a,b)=>send({t:'mv',r:G.r,a,b});else bd.forEach((b,i)=>{b.ondone=()=>{if(G?.run)won(i,secs())};b.oncolor=()=>{if(G?.run&&G.pw)give(i)}});
  pips();
}
function keysFor(){const n=LEVELS[G.lv][1]+1;A.keys=n>6?'123456789':'123456';if(G.m==='local')bd[1].keys=n>6?'QWERTYUIO':'7890-='}
function pips(){if(G.m==='day'){A.el.querySelector('.pips').replaceChildren();return}bd.forEach((b,i)=>{const h=b.el.querySelector('.pips');if(G.tg<=3&&bd.length<4)h.replaceChildren(...Array.from({length:G.tg},(_,j)=>el('i',j<G.w[i]?'on':'')));else h.replaceChildren(el('b','',G.w[i]+' / '+G.tg));h.setAttribute('aria-label','فاز بـ '+G.w[i]+' من '+G.tg)})}
function begin(p,l,r,skip=0){ /* p: one position for everybody, or a list with one for each */
  wipe();G.r=r;G.lv=l;G.run=false;G.hand=bd.map(()=>[]);G.sh=bd.map(()=>false);bd.forEach((_,i)=>hand(i));$('end').hidden=true;$('clock').textContent='0:00';$('rn').textContent='الجولة '+r+'، '+LEVELS[l][0];keysFor();
  bd.forEach((b,i)=>{b.live=false;b.load(p[i]||p[0],LEVELS[l][2]);b.lock=b.p.map(s=>s.length===b.cap&&s.every(x=>x.k===s[0].k));b.size()});
  const go=()=>{bd.forEach(b=>b.say('انطلق!'));sfx('go');G.run=true;G.t0=performance.now()-Math.max(0,skip-2400);A.live=true;if(G.m==='local')bd[1].live=true;music(true);later(()=>{if(G?.run)bd.forEach((b,i)=>{if(!i||!G.hi)b.say('')})},600)};
  if(skip>=2400)return go();
  ['3','2','1'].forEach((t,i)=>{const at=i*800-skip;if(at>=-100)later(()=>{bd.forEach(b=>b.say(t));sfx('tick')},Math.max(0,at))});later(go,2400-skip);
}
/* surprise cards. In rooms the server deals and aims them; on one device it happens here */
const ICON={ice:'<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3.500L12 6l3-2.500M9 20.500L12 18l3 2.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',fog:'<path d="M6 15a4 4 0 0 1 .5-8A6 6 0 0 1 18 8a3.500 3.500 0 0 1 0 7z" fill="currentColor"/><path d="M4 18.500h12M8 21.500h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',shield:'<path d="M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z" fill="currentColor"/>'};
const icon=(k,s=26)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICON[k]}</svg>`;
function hand(i){const b=bd[i],h=b.el.querySelector('.cards');if(!h)return;const mine=i===0||G.m==='local';h.replaceChildren(...(mine?G.hand[i]||[]:[]).map((k,j)=>{const e=el('button',k);e.innerHTML=icon(k);e.append(el('span','',CARDS[k].name));e.onpointerdown=v=>{v.preventDefault();v.stopPropagation();use(i,j)};return e}));b.el.classList.toggle('sh',!!G.sh[i])}
function give(i,k=drawCard(Math.random())){if(!G.run)return;if(k==='shield'){G.sh[i]=true;sfx('shield')}else if(G.hand[i].length<2){G.hand[i].push(k);sfx('card')}hand(i);if(G.m==='bot'&&i===1&&k!=='shield')later(()=>use(1,0),900+Math.random()*1600)}
function use(i,j){if(!G?.run||!G.hand[i][j])return;if(G.m==='net')return send({t:'use',r:G.r,i:j});const k=G.hand[i].splice(j,1)[0],to=1-i,block=G.sh[to];if(block)G.sh[to]=false;hand(i);strike(k,to,block)}
function strike(k,to,block){
  const b=bd[to];if(!b||!G.run)return;hand(to);const flash=t=>{b.say(t);clearTimeout(b.ft);b.ft=later(()=>{if(G?.run)b.say('')},900)};
  if(block){sfx('shield');return flash('صدّها الدرع!')}
  const n=performance.now(),ms=CARDS[k].ms;sfx(k);b.sel=-1;b.dirty=true;flash(k==='ice'?'تجمّد!':'ضباب!');
  if(k==='ice'){b.fz=n+ms;b.el.classList.add('ice');later(()=>{if(b.fz<=performance.now()+30)b.el.classList.remove('ice')},ms)}else{b.fog=n+ms;later(()=>b.dirty=true,ms+30)}
}
const levelAt=r=>G.esc?Math.min(LEVELS.length-1,G.l+r-1):G.l;
function round(){
  const l=levelAt(G.r+1),[,c,k]=LEVELS[l],p=deal(newSeed(),c,k),g=G;begin([p],l,G.r+1);
  if(G.m==='bot'){if(G.r===1){G.hi=true;const s=talk(0);later(()=>{if(G===g)bd[1].say(s)},2450);later(()=>{if(G===g){G.hi=false;if(G.run)bd[1].say('')}},4600)}const r=G.r,m=plan(p,k);m.then(m=>{if(G===g&&G.r===r)G.par=m.length});later(()=>m.then(m=>{if(G===g&&G.r===r&&G.run)botStep(m,0)}),2420)}
}
/* the opponent follows its plan at its own pace; the gentle ones also waste a move now and then and take it back */
function botStep(m,i,undo){
  const hold=Math.max(bd[1].fz,bd[1].fog?bd[1].fog-1500:0)-performance.now();if(hold>0){later(()=>{if(G?.run)botStep(m,i,undo)},hold+120);return}
  const B=bd[1],[,,m0,s0]=BOTS[G.bot],ms=m0||foe,miss=m0?s0:slip(),d=ms*(.7+Math.random()*.6);let v=undo||m[i],back=null;if(!v)return;
  if(!undo&&Math.random()<miss){const p=B.p.map(s=>s.map(x=>x.k)),o=[];for(let a=0;a<p.length;a++)for(let b=0;b<p.length;b++)if(legal(p,a,b,B.cap)&&!(a===v[0]&&b===v[1])&&p[b].length<B.cap-1)o.push([a,b]);if(o.length){v=o[Math.floor(Math.random()*o.length)];back=[v[1],v[0]]}}
  later(()=>{if(!G?.run)return;B.sel=v[0];B.t0=performance.now();B.dirty=true;later(()=>{if(G?.run){if(B.fz>performance.now()){B.sel=-1;return botStep(m,i,undo)}B.move(v[0],v[1],1);back?botStep(m,i,back):botStep(m,undo?i:i+1)}},d*.4)},d*.6)}
const secs=()=>Math.round(performance.now()-G.t0);
function won(i,ms,fin){
  G.run=false;music(false);if(G.m!=='net'){G.w[i]++;G.log.push({l:G.lv,p:i,ms});fin=G.w[i]===G.tg}
  bd.forEach(b=>{b.live=false;b.sel=-1;b.dirty=true});pips();const mine=i===0||G.m==='local'||(G.tm&&G.tm[0]===G.tm[i]);
  G.done=fin;const mate=j=>G.tm&&G.tm[j]===G.tm[i];if(fin)G.fw=mate(0)||i===0;
  bd.forEach((b,j)=>b.say(j===i||mate(j)?(fin?'بطل التحدي!':'فاز بالجولة!'):j===0||G.m==='local'?(fin?'انتهى التحدي':'الجولة القادمة لك!'):''));
  if(mate(0))A.say(fin?'فريقكم البطل!':'الجولة لفريقكم!');else if(i===0||G.m==='local')bd[i].say(fin?'بطل التحدي!':'فزت بالجولة!');
  if(G.m==='bot'){const say=talk(i===1?1:2),up=G.bot===GROW?grow(i===0,ms,G.par||20):0;bd[1].say(up>0?'كبرت! قوتي '+power():say);if(G.bot===GROW)bd[1].el.querySelector('.nm').textContent=G.names[1]='تنّون '+power()}
  bd[i].party();if(fin)later(()=>bd[i].party(),900);sfx(!mine?'lose':fin?'champion':'round');
  if(fin){if(G.m!=='net')keep();later(G.fm==='cup'?()=>G.over=true:over,2300)}else if(G.m!=='net')later(round,2900);
}
function over(){
  const foe=G.m==='bot'&&G.w[1]>G.w[0];$('crown').style.display=foe?'none':'';$('foe').innerHTML=foe?face(G.bot,110):'';
  const o=G.names.map((n,i)=>[n,G.w[i],i]).sort((a,b)=>b[1]-a[1]);$('et').textContent=o[0][2]===0&&G.m!=='local'?'فزت بالتحدي!':'فاز '+o[0][0];
  if(G.tm){$('et').textContent=G.fw?'فاز فريقكم!':'فاز '+TEAM[1-G.tm[0]];o.length=0;for(const t of [G.tm[0],1-G.tm[0]])o.push([TEAM[t]+': '+G.names.filter((_,i)=>G.tm[i]===t).join('، '),G.w[G.tm.indexOf(t)],t===G.tm[0]?0:9]);o.sort((a,b)=>b[1]-a[1])}
  $('rank').replaceChildren(...o.map(([n,w,i])=>{const l=el('li',i===0&&G.m!=='local'?'me':'');l.append(el('span','',n),el('b','',w));return l}));
  $('again').textContent=G.m==='net'?'العودة إلى الغرفة':'تحدٍّ جديد';$('saved').textContent=G.m==='net'||me?G.saved||'':'سجّل الدخول من القائمة لحفظ نتائجك القادمة.';$('end').hidden=false;$('again').focus();
}
function home(){wipe();G=null;bd.forEach(b=>b.live=false);$('game').hidden=true;$('end').hidden=true;$('menu').hidden=false;menu();demoGo();music('menu');dayCard()}

/* the daily puzzle: the clock belongs to the server and never stops once started */
let day=null;const riyadh=d=>new Date(d+'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long'});
async function dayLoad(){try{day=await api('daily')}catch{return}dayCard()}
function dayCard(){const m=day?.me;$('daytxt').textContent=!day?'لغز واحد للجميع كل يوم':m&&m.ms!==null?'وقتك '+clockOf(m.ms)+'، مركزك '+m.rank+' من '+day.n:m?.open?'بدأت ولم تنتهِ، والوقت يمشي!':'مستوى '+LEVELS[day.level][0]+(day.n?'، أنهاه '+day.n:'، كن أول من ينهيه');$('streak').hidden=!day?.streak;$('streak').textContent=day?.streak?'سلسلة '+day.streak:''}
const board=(id,top)=>$(id).replaceChildren(...(top.length?top.map((p,i)=>{const l=el('li',p.name===me?.name?'me':'');l.append(el('b','',i+1),el('span','',p.name),el('b','',clockOf(p.ms)));return l}):[el('li','none','لم ينهه أحد بعد. كن الأول!')]));
async function dayOpen(){
  $('dayd').showModal();$('dgo').hidden=true;$('dmsg').textContent='جارٍ التحميل…';const ok=slow(t=>$('dmsg').textContent=t);
  try{day=await api('daily');dayCard();const m=day.me,done=m&&m.ms!==null;$('dt2').textContent=riyadh(day.day);board('dtop',day.top);
    $('dmsg').textContent=!me?'سجّل الدخول أولاً ليدخل وقتك في الترتيب.':done?'أنهيته في '+clockOf(m.ms)+' ومركزك '+m.rank+' من '+day.n+'. لغز جديد بعد منتصف الليل.':m?'بدأت هذا التحدي من قبل، والوقت ما زال يُحسب. أكمله الآن!':'مستوى '+LEVELS[day.level][0]+'. لديك محاولة واحدة، ويبدأ الوقت فور ضغطك ولا يتوقف حتى تنتهي.';
    $('dgo').hidden=done;$('dgo').textContent=!me?'تسجيل الدخول':m?'أكمل التحدي':'ابدأ الآن'}catch(e){$('dmsg').textContent=e.message}ok()}
async function dayGo(){
  if(!me){$('dayd').close();return $('who').click()}$('dgo').disabled=true;
  try{const d=await api('daystart',{});$('dgo').disabled=false;if(d.done)return dayOpen();$('dayd').close();openMatch([me.name],'day',d.level,1);G.day=d.day;G.mv='';A.onmove=(a,b)=>G.mv+=a+''+b;A.ondone=dayDone;begin([parse(d.st)],d.level,1,Math.max(0,d.el));$('rn').textContent='تحدي اليوم، '+LEVELS[d.level][0]}catch(e){$('dgo').disabled=false;$('dmsg').textContent=e.message}}
async function dayDone(){
  const g=G,ms=secs();G.run=false;music(false);A.live=false;A.say('أحسنت!');A.party();sfx('champion');const wait=new Promise(r=>later(r,1700));
  for(let n=0;;n++){try{const r=await api('dayend',{day:g.day,moves:g.mv});await wait;if(G!==g)return;await dayLoad();setTimeout(()=>prizes(true),600);$('crown').style.display='';$('foe').replaceChildren();$('et').textContent='أنهيت تحدي اليوم!';board('rank',day?.top||[]);$('saved').textContent='وقتك '+clockOf(r.ms)+'، مركزك '+r.rank+(r.streak>1?'، وسلسلتك '+r.streak+' أيام متتالية':'');g.share='أنهيت تحدي الحلقات لليوم في '+clockOf(r.ms)+'، مركزي '+r.rank+'. تقدر تسبقني؟';$('again').textContent='شارك نتيجتك';$('end').hidden=false;return}
    catch(e){if(G!==g)return;A.say('');$('rn').textContent='لم يُحفظ وقتك بعد، أحاول مرة أخرى…';if(n>5){$('rn').textContent=e.message;return}await new Promise(r=>setTimeout(r,2500))}}}

/* server */
const LOCAL=location.hostname==='127.0.0.1',API=LOCAL?'http://127.0.0.1:8787':'https://ring-challenge-api-2tob.onrender.com';
let me=null,tok=store.get('tok','');
async function api(path,body){
  let r;try{r=await fetch(API+'/api/'+path,{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(tok?{authorization:'Bearer '+tok}:{})},body:body&&JSON.stringify(body),signal:AbortSignal.timeout?.(100000)})}catch{throw Error('تعذّر الوصول إلى الخادم. تأكد من الإنترنت وحاول مرة أخرى.')}
  const d=await r.json().catch(()=>({}));if(r.status===401&&tok&&path!=='delete'&&path!=='login'&&path!=='google'){signedOut()}if(!r.ok)throw Error(d.e||'الخادم مشغول. حاول بعد قليل.');return d}
/* visitor counter: says only that a page opened or a game began, and whether it is this device's first today or this month */
const hit=k=>{if(navigator.webdriver&&!window.__count)return;const t=new Date(Date.now()+108e5).toISOString().slice(0,10),was=store.get('seen',''),v=k==='game';api('hit',{k,d:v&&was!==t,m:v&&was.slice(0,7)!==t.slice(0,7)}).then(()=>{if(v)store.set('seen',t)}).catch(()=>{})};
async function visits(){
  let r;try{r=await api('stats')}catch(e){$('vmsg').textContent=e.message;return}
  const M=r.month,g=M.game||{},s=M.site||{},f=x=>(x||0).toLocaleString('en'),plays=['bot','local','net','day'].reduce((a,k)=>a+(M[k]?.n||0),0),top=Math.max(1,...r.days.map(x=>x.d));
  $('vnums').replaceChildren(...[[f(g.td),'زوار اليوم'],[f(g.m),'زوار هذا الشهر'],[f(g.n),'مشاهدات الشهر']].map(([a,b])=>{const e=el('div');e.append(el('b','',a),el('span','',b));return e}));
  $('vbars').replaceChildren(...r.days.map(x=>{const e=el('i'),b=el('b');b.style.height=Math.max(3,x.d/top*70)+'px';e.append(el('small','',x.d||''),b,el('small','',+x.day.slice(8)));return e}));
  $('vbars').setAttribute('aria-label','زوار آخر 14 يوماً: '+r.days.map(x=>x.d).join('، '));
  $('vmsg').textContent=`هذا الشهر: ${f(plays)} بداية لعب (تدريب ${f(M.bot?.n)}، جهاز واحد ${f(M.local?.n)}، غرف ${f(M.net?.n)}، تحدي اليوم ${f(M.day?.n)})، و${f(s.m)} زائر لموقع التعريف. زياراتك وأنت مسجّل الدخول لا تُحسب.`;
}
/* the free server sleeps when idle; say so instead of looking frozen */
function slow(show){const t=setTimeout(()=>show('الخادم المجاني يستيقظ الآن، قد يستغرق ذلك دقيقة…'),3500);return()=>clearTimeout(t)}
function signedOut(){tok='';me=null;kidSet(null);store.set('tok','');acct()}
function keep(){if(!me)return;const g=G;api('match',{mode:g.m,level:g.l,target:g.tg,wins:g.w,rounds:g.log,other:g.names[1],bot:g.bot}).then(()=>{g.saved='حُفظت النتيجة في سجلك.';prizes(true)}).catch(e=>g.saved='لم تُحفظ النتيجة: '+e.message).then(()=>{if(G===g&&!$('end').hidden)$('saved').textContent=g.saved})}

/* account window */
/* the private children's mode: the server says who may open it; its code loads only then */
let kids=null,kidsOn=false;const kidSet=k=>{kids=k&&k.girl&&k.boy?k:null;store.set('kids',kids?JSON.stringify(kids):'');if(!kids)store.set('kidvoice','');$('kidb').hidden=!kids},know=d=>{me={name:d.name};kidSet(d.kids)};
if(tok)try{kidSet(JSON.parse(store.get('kids','')||'null'))}catch{}
const KT=$('kidt').textContent;$('kidb').onclick=async()=>{
  if(!window.KidsMode)try{await new Promise((ok,no)=>{const s=document.createElement('script');s.src='kids.js?2';s.onload=ok;s.onerror=no;document.head.append(s)})}catch{$('kidt').textContent='تعذّر الفتح. تأكد من الإنترنت.';return}
  clearTimeout(dt);dn++;music(false);kidsOn=true;$('menu').hidden=true;
  const back=()=>{kidsOn=false;$('menu').hidden=false;menu();demoGo();music('menu')};
  try{window.KidsMode({names:kids,store,calm,sfx,note:(f,at,t,v,type='triangle')=>{if(can())osc(f,f,at,t,v,type)},tune:()=>sound===2&&can()&&!document.hidden,loud:()=>sound>0,voice:()=>api('voice'),
    async clip(b64){if(!can())return null;const b=await ac.decodeAudioData(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer);return b},
    say(b,end){const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=1.5;s.buffer=b;s.connect(g).connect(out);s.onended=end;s.start();return s},
    close:back});$('kidt').textContent=KT}
  catch(e){console.error(e);document.getElementById('kids')?.remove();back();$('kidt').textContent='تعذّر الفتح. حدّث الصفحة وحاول مرة أخرى.'}};
function acct(){$('who').textContent=me?me.name:'تسجيل الدخول';$('in').hidden=!!me;$('my').hidden=!me;menu();dayLoad();prizes()}
const MODE={local:'على جهاز واحد',net:'عن بُعد',team:'فرق',cup:'بطولة',bot:'تدريب'};
async function stats(){
  const st=$('mst');st.textContent='جارٍ التحميل…';const ok=slow(t=>st.textContent=t);
  try{
    const [d,t]=await Promise.all([api('me'),api('top')]);know(d);acct();st.textContent='';$('glink').hidden=d.google||!GID;$('gok').hidden=!d.google;$('delmsg').textContent='يُحذف حسابك وسجلك نهائياً. '+(d.pin?'اكتب رقمك السري للتأكيد.':'اكتب اسمك في اللعبة للتأكيد.');$('delpin').type=d.pin?'password':'text';$('delpin').inputMode=d.pin?'numeric':'text';$('delpin').maxLength=d.pin?8:14;$('mn').textContent=d.name;
    const n=d.modes.reduce((a,x)=>a+x.n,0),w=d.modes.reduce((a,x)=>a+x.w,0);
    $('vis').hidden=!d.owner;if(d.owner)visits();
    $('nums').replaceChildren(...[[n,'تحدٍّ'],[w,'فوز'],[n?Math.round(w/n*100)+'%':'0%','نسبة الفوز']].map(([a,b])=>{const e=el('div');e.append(el('b','',a),el('span','',b));return e}));
    $('best').replaceChildren(...(d.best.length?d.best.map(b=>{const l=el('li');l.append(el('span','',LEVELS[b.l]?.[0]||''),el('b','',clockOf(b.ms)));return l}):[el('li','none','فز بجولة ليظهر أسرع وقت لك هنا.')]));
    $('hist').replaceChildren(...(d.history.length?d.history.map(h=>{const mine=h.players.find(p=>p.me),l=el('li',mine?.won?'won':'');const a=el('div');a.append(el('strong','',mine?.won?'فوز':'خسارة'),el('span','',' '+h.players.map(p=>p.name+': '+p.wins).join('، ')));l.append(a,el('small','',MODE[h.mode]+'، '+(LEVELS[h.level]?.[0]||'')+'، '+new Date(h.at).toLocaleString('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'})));return l}):[el('li','none','لا توجد تحديات بعد. العب أول تحدٍّ وسيظهر هنا.')]));
    $('top').replaceChildren(...(t.top.length?t.top.map(p=>{const l=el('li',p.name===d.name?'me':'');l.append(el('span','',p.name),el('b','',p.w+' فوز'));return l}):[el('li','none','لا أحد بعد. تُحسب تحديات عن بُعد بين لاعبين مسجّلين.')]));
  }catch(e){st.textContent=e.message;if(!me)acct()}ok();
}
async function sign(path){
  const st=$('ist'),b=[$('login'),$('reg')];b.forEach(x=>x.disabled=true);st.textContent='لحظة…';const ok=slow(t=>st.textContent=t);
  try{const d=await api(path,{name:$('un').value,pin:$('pin').value});tok=d.token;store.set('tok',tok);me={name:d.name};$('pin').value='';st.textContent='';acct();stats()}catch(e){st.textContent=e.message}ok();b.forEach(x=>x.disabled=false)
}
/* Google: the button appears once the server has a client id. Only an opaque id reaches the server, never the email or real name. */
let GID='',cred='';
async function google(){
  try{if(!GID)GID=(await api('health')).google||'';if(!GID)return;
    if(!self.google?.accounts)await new Promise((ok,no)=>{const s=document.createElement('script');s.src=LOCAL&&self.GSI||'https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=no;document.head.append(s)});
    if(!google.on){self.google.accounts.id.initialize({client_id:GID,callback:r=>{cred=r.credential;enter()}});google.on=1}
    for(const i of ['gin','glink']){const box=$(i).querySelector('.gb');box.replaceChildren();self.google.accounts.id.renderButton(box,{theme:'outline',size:'large',shape:'pill',text:'continue_with',locale:'ar',width:280})}
    $('gin').hidden=false}catch{}
}
async function enter(name){
  const st=me?$('mst'):name===undefined?$('ist'):$('nst');st.textContent='لحظة…';const ok=slow(t=>st.textContent=t);
  try{const d=await api('google',{credential:cred,name});st.textContent='';if(d.fresh){$('inf').hidden=true;$('nick').hidden=false;$('nn').focus()}else{tok=d.token;store.set('tok',tok);me={name:d.name};cred='';$('nick').hidden=true;$('inf').hidden=false;acct();stats()}}catch(e){st.textContent=e.message}ok();
}
$('nick').onsubmit=e=>{e.preventDefault();enter($('nn').value)};$('nback').onclick=()=>{$('nick').hidden=true;$('inf').hidden=false};
$('who').onclick=()=>{$('acc').showModal();google();if(me)stats()};$('accx').onclick=()=>$('acc').close();$('acc').onclick=e=>{if(e.target===$('acc'))$('acc').close()};
$('inf').onsubmit=e=>{e.preventDefault();sign('login')};$('reg').onclick=()=>sign('register');
$('out').onclick=()=>{api('logout',{}).catch(()=>{});signedOut()};
$('del').onclick=()=>{$('delbox').hidden=!$('delbox').hidden};$('delgo').onclick=async()=>{try{await api('delete',{pin:$('delpin').value});$('delpin').value='';$('delbox').hidden=true;signedOut();$('ist').textContent='حُذف حسابك وسجلك.'}catch(e){$('mst').textContent=e.message}};

/* rooms */
let S=null;const note=t=>$('netmsg').textContent=t,send=m=>{if(S?.ws?.readyState===1)S.ws.send(JSON.stringify(m))};
async function connect(first){
  if(S)return;S={first,tries:0};const s=S;busy(true);note('جارٍ الاتصال…');const ok=slow(note);
  try{await api('health')}catch(e){if(S===s){S=null;note(e.message)}busy(false);return ok()}
  ok();if(S===s)dial();
}
function dial(){
  const s=S,ws=s.ws=new WebSocket(API.replace(/^http/,'ws')+'/ws');
  ws.onopen=()=>{s.tries=0;send({t:'hi',token:tok});send(s.key?{t:'back',code:s.code,key:s.key}:s.first)};
  ws.onmessage=e=>{if(S!==s||s.ws!==ws)return;let m;try{m=JSON.parse(e.data)}catch{return}hear(m)};
  ws.onclose=e=>{if(S!==s||s.ws!==ws)return;if(s.key&&e.code!==4001&&s.tries++<12){net('انقطع الاتصال، جارٍ العودة…');setTimeout(()=>S===s&&dial(),Math.min(6000,600*s.tries))}else leave(e.code===4001?'فُتحت الغرفة من نافذة أخرى.':'انقطع الاتصال بالغرفة.')};
}
const net=t=>{if(G?.m==='net')$('rn').textContent=t;else note(t)};
const busy=b=>{$('host').disabled=$('join').disabled=b};
function leave(t){const s=S;S=null;clearTimeout(s?.ct);$('cupd').hidden=true;if(s?.ws){s.ws.onclose=null;if(s.ws.readyState===1)s.ws.send('{"t":"leave"}');s.ws.close()}busy(false);if(G?.m==='net')home();menu();note(t||'')}
function hear(m){
  const R=S.room;
  if(m.t==='you'){S.id=m.id;S.key=m.key;S.code=m.code;busy(false);note('')}
  else if(m.t==='err'){if(S.room)$('lmsg').textContent=m.e;else leave(m.e)}
  else if(m.t==='lost')leave(m.e||'انتهت الغرفة. أنشئ غرفة جديدة.');
  else if(m.t==='room'){S.room=m;if(G?.m==='net')S.ord?.forEach((id,i)=>{const p=m.ps.find(x=>x.id===id);bd[i]?.el.classList.toggle('off',!p?.on);if(!p&&i&&G.run)bd[i]?.say('غادر')});menu();lobby()}
  else if(m.t==='round'){clearTimeout(S.ct);$('cupd').hidden=true;const ids=m.ps.map(p=>p[0]);if(m.r===1||G?.m!=='net'||S.ord?.length!==ids.length||ids.some(x=>!S.ord.includes(x)))seats(m);begin([parse(m.st)],m.lv,m.r)}
  else if(m.t==='sync'){$('cupd').hidden=true;seats(m);const st=new Map(m.b);begin(S.ord.map(id=>parse(st.get(id))),m.lv,m.r,m.run?m.el:2400);G.hand[0]=m.c||[];S.ord.forEach((id,i)=>{G.sh[i]=(m.sh||[]).includes(id);hand(i)});if(!m.run){wipe();G.run=A.live=false;bd.forEach(b=>b.say(''))}}
  else if(m.t==='cup')cup(m);
  else if(m.t==='saved'){const t=me?'حُفظت النتيجة في سجلك.':'سجّل الدخول من القائمة لحفظ نتائجك القادمة.';if(G)G.saved=t;$('saved').textContent=t;if(me)prizes(true)}
  else if(!G||G.m!=='net')return;
  else if(m.t==='mv'){const b=bd[S.ord.indexOf(m.p)];if(b&&b!==A&&m.r===G.r&&legal(b.p.map(s=>s.map(x=>x.k)),m.a,m.b,b.cap))b.move(m.a,m.b,1)}
  else if(m.t==='cards'){G.hand[0]=m.c;hand(0);if(m.k)sfx('card')}
  else if(m.t==='shield'){const i=S.ord.indexOf(m.p);if(i>=0){G.sh[i]=true;hand(i);if(!i)sfx('shield')}}
  else if(m.t==='hit'){const i=S.ord.indexOf(m.p);if(i>=0&&CARDS[m.k]){if(m.block)G.sh[i]=false;strike(m.k,i,m.block)}}
  else if(m.t==='fix'){A.sync(m.st)}
  else if(m.t==='fin'){const i=S.ord.indexOf(m.p);if(i>=0){bd[i].live=false;bd[i].say(i?'أنهى!':'ساند زميلك!');bd[i].party();sfx('color',4)}}
  else if(m.t==='end'){const w=new Map(m.w);G.w=S.ord.map((id,i)=>w.get(id)??G.w[i]);const i=S.ord.indexOf(m.p);if(i>=0)won(i,m.ms,m.fin);if(m.walk&&i===0)A.say('فزت بالانسحاب!')}
  else if(m.t==='stop'){home();lobby();$('lmsg').textContent=m.m}
}
const parse=st=>String(st||'').split('.').map(s=>[...s].map(Number));
const CROWN='<svg class="cr" viewBox="0 0 24 18" width="22" height="17" role="img" aria-label="بطل بطولة"><path d="M2 16L1 4l6 5 5-8 5 8 6-5-1 12z" fill="#ffcb2e" stroke="#06384a" stroke-width="1.800" stroke-linejoin="round"/></svg>';
/* who sits where: me first, then my team, then the others */
function seats(m){
  const all=S.room.ps,ids=m.ps.map(p=>p[0]),mine=all.find(p=>p.id===S.id),team=m.fm==='team',o=[mine,...ids.filter(i=>i!==S.id).map(i=>all.find(p=>p.id===i)).filter(Boolean).sort((a,b)=>team?(a.tm!==mine.tm)-(b.tm!==mine.tm):0)];
  S.ord=o.map(p=>p.id);openMatch(o.map(p=>p.name),'net',S.room.opt.lv,m.tg);const w=new Map(m.ps);G.w=o.map(p=>w.get(p.id)||0);G.fm=m.fm;G.tm=team?o.map(p=>p.tm):null;
  bd.forEach((b,i)=>{const n=b.el.querySelector('.nm');b.el.classList.remove('t0','t1');if(team)b.el.classList.add('t'+o[i].tm);if(o[i].cr)n.insertAdjacentHTML('afterbegin',CROWN)});pips()}
const FORM={solo:'الكل ضد الكل',team:'فريقان',cup:'بطولة'},TEAM=['الفريق الأحمر','الفريق الأزرق'];
function lobby(){
  const R=S?.room;if(!R)return;const h=R.host===S.id,fm=R.opt.fm,on=R.ps.filter(p=>p.on);$('room').textContent=R.code;
  const row=p=>{const l=el('li',p.on?'':'off'),n=el('span','',p.name+(p.id===S.id?' (أنت)':''));if(p.cr)n.insertAdjacentHTML('afterbegin',CROWN);l.append(n,el('small','',p.id===R.host?'المضيف':!p.on?'غير متصل':p.u?'':'ضيف'));
    if(fm==='team'&&(h||p.id===S.id)){const k=el('button','x','بدّل');k.setAttribute('aria-label','نقل '+p.name+' إلى الفريق الآخر');k.onclick=()=>send({t:'team',id:p.id});l.append(k)}if(h&&p.id!==S.id){const k=el('button','x','إخراج');k.onclick=()=>send({t:'kick',id:p.id});l.append(k)}return l};
  $('plist').replaceChildren(...(fm==='team'?[0,1].flatMap(t=>[el('li','th t'+t,TEAM[t]),...R.ps.filter(p=>p.tm===t).map(row)]):R.ps.map(row)));
  $('cnt').textContent=R.ps.length+' من '+R.opt.mx;const top=fm==='cup'?CUPMAX:MAXP;if($('omx').options.length!==top-1)fill('omx',Array.from({length:top-1},(_,i)=>[i+2,i?i+2+' لاعبين':'لاعبان']));
  for(const [i,v] of [['olv',R.opt.lv],['otg',R.opt.tg],['omx',R.opt.mx]]){$(i).value=v;$(i).disabled=!h}for(const [i,v] of [['oes',R.opt.es],['opw',R.opt.pw]]){$(i).checked=v;$(i).disabled=!h}
  document.querySelectorAll('#ofm button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v===fm);b.disabled=!h&&b.dataset.v!==fm});
  const t=on.filter(p=>p.tm).length,why=on.length<2?'أرسل الدعوة وانتظر دخول أصدقائك.':fm==='team'&&t*2!==on.length?'وازنوا الفريقين ليتساوى العدد.':fm==='cup'&&on.length<3?'البطولة تحتاج 3 لاعبين على الأقل.':'';
  $('fmsg').textContent={solo:'أول من ينهي اللغز يفوز بالجولة.',team:'يفوز الفريق الذي ينهي كل أفراده أولاً. من ينهي يساند زميله ببطاقاته.',cup:'مواجهات فردية، والخاسر يخرج حتى يبقى بطل واحد.'}[fm];
  $('start').hidden=!h;$('start').textContent=fm==='cup'?'ابدأ البطولة':'ابدأ التحدي';$('start').disabled=!!why||R.phase==='play';$('lmsg').textContent=R.phase==='play'?'':why||(h?'الجميع جاهز؟ ابدأ متى شئت.':'بانتظار المضيف ليبدأ.');
}
/* the cup board, shown to whoever is not playing a duel right now */
const STAGE=n=>n===1?'النهائي':n===2?'نصف النهائي':'ربع النهائي';
function cup(m){
  S.cup=m;const last=m.stages.at(-1),mine=m.stages.flat().filter(x=>x.a===S.id||x.b===S.id).at(-1),out=mine?.w&&mine.w!==S.id;
  $('cupb').replaceChildren(...m.stages.map((s,i)=>{const d=el('section');d.append(el('h3','',STAGE(s.length)));s.forEach(x=>{const r=el('div','duel'+(x.a===S.id||x.b===S.id?' me':''));for(const [id,w] of [[x.a,x.wa],[x.b,x.wb]])r.append(el('span',!id?'bye':x.w?(x.w===id?'win':'lose'):'',id?m.names[id]:'يتأهل مباشرة'),...(x.b?[el('b',x.w===id?'win':'',w)]:[]));d.append(r)});return d}).reverse());
  $('cupt').textContent=m.champ?(m.champ===S.id?'أنت بطل البطولة!':'بطل البطولة: '+m.names[m.champ]):out?'خرجت بشرف! تابع البطولة':m.next?'استعد للمواجهة القادمة':!mine||mine.w?'تأهلت! بانتظار بقية المواجهات':'شجرة البطولة';
  $('cupx').textContent=m.champ?'العودة إلى الغرفة':'الخروج من الغرفة';$('cupk').style.display=m.champ?'':'none';
  const busy=G?.m==='net'&&(G.run||!G.over),show=()=>{if(!S?.cup)return;if(G){home();music(false)}$('cupd').hidden=false;if(m.champ){sfx(m.champ===S.id?'champion':'crowd',...(m.champ===S.id?[]:[0,2.5,.6]))}};
  if(!busy)show();else if(G.done){clearTimeout(S.ct);S.ct=setTimeout(show,2300)}
}
$('cupx').onclick=()=>{$('cupd').hidden=true;if(S?.cup?.champ){S.cup=null;home();lobby()}else leave('خرجت من الغرفة.')};
const setOpt=(fm=S.room.opt.fm)=>send({t:'opt',opt:{fm:typeof fm==='string'?fm:S.room.opt.fm,lv:+$('olv').value,tg:+$('otg').value,mx:+$('omx').value,es:$('oes').checked,pw:$('opw').checked}});
for(const i of ['olv','otg','omx','oes','opw'])$(i).onchange=setOpt;
const fill=(i,a)=>$(i).replaceChildren(...a.map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));
fill('olv',LEVELS.map(([n,c,k],i)=>[i,`${n}: ${c} ألوان، ${k} حلقات`]));fill('otg',TARGETS.map(n=>[n,wins(n)]));$('ofm').onclick=e=>{const b=e.target.closest('button');if(b)setOpt(b.dataset.v)};
$('host').onclick=()=>connect({t:'create',name:$('n1').value,opt:{lv,tg,mx:MAXP,es:esc,pw}});
const join=()=>{const c=$('code').value.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();if(!/^\d{4}$/.test(c))return note('اكتب رمز الغرفة المكوّن من 4 أرقام.');connect({t:'join',code:c,name:$('n1').value})};
$('join').onclick=join;$('code').onkeydown=e=>{if(e.key==='Enter')join()};$('start').onclick=()=>send({t:'start'});$('cancel').onclick=()=>leave('خرجت من الغرفة.');
$('share').onclick=async()=>{const u=location.origin+location.pathname+'#'+S.room.code;try{if(navigator.share)await navigator.share({title:'تحدي الحلقات',text:'أتحداك في لعبة الحلقات!',url:u});else{await navigator.clipboard.writeText(u);$('lmsg').textContent='نُسخ رابط الدعوة، أرسله لأصدقائك.'}}catch(e){if(e?.name!=='AbortError')$('lmsg').textContent='رابط الدعوة: '+u}};
setInterval(()=>send({t:'ping'}),20000);
if(/^#\d{4}$/.test(location.hash)){mode='net';$('code').value=location.hash.slice(1);note('وصلتك دعوة! اكتب اسمك ثم اضغط انضم.');history.replaceState(null,'',location.pathname)}

/* menu */
$('levels').replaceChildren(...LEVELS.map(([n,c,k],i)=>{const b=el('button','',n);b.dataset.v=i;b.append(el('small','',`${c} ألوان × ${k}`));const d=el('i','dots');for(let j=0;j<c;j++)d.append(Object.assign(el('b'),{style:'background:'+COL[j][1]}));b.append(d);return b}));
$('bots').replaceChildren(...BOTS.map(([n,d],i)=>{const b=el('button');b.dataset.v=i;b.innerHTML=face(i);b.append(el('span','',n),el('small','',d));return b}));
$('tgs').replaceChildren(...TARGETS.map(n=>{const b=el('button','',n);b.dataset.v=n;b.setAttribute('aria-label','الفوز بـ'+wins(n));return b}));
function menu(){
  for(const [id,v] of [['modes',mode],['levels',lv],['tgs',tg],['bots',bot]])document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));
  const n=mode==='net',r=!!S?.room;document.querySelector('.panel').dataset.m=r?'room':mode;$('esc').checked=esc;$('pw').checked=pw;$('opts').hidden=$('go').hidden=n;$('botbox').hidden=mode!=='bot';{const b=$('bots').lastChild;b.replaceChildren();b.innerHTML=face(GROW,64);const t=el('div');t.append(el('span','','تنّون'),el('small','','يبدأ بيضة ويكبر كلما قويت. قوته الآن '+power()+' من 10'));b.append(t);$('egg').hidden=bot!==GROW||foe===SLOW}$('go').textContent=mode==='bot'?'تحدَّ '+BOTS[bot][0]:'ابدأ التحدي';$('modebox').hidden=r;$('net').hidden=!n||r;$('lob').hidden=!r;$('n2w').hidden=mode!=='local';
  $('n1w').hidden=!!me||r;$('names').hidden=r||(!!me&&mode!=='local');$('l1').textContent=mode==='local'?'اللاعب الأول':'اسمك';$('names').style.gridTemplateColumns=mode==='local'&&!me?'':'1fr';
}
const pick=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b){f(b.dataset.v);menu()}};
pick('modes',v=>{mode=v;store.set('mode',v);if(v==='net')fetch(API+'/api/health').catch(()=>{})});pick('levels',v=>{lv=+v;store.set('lv2',v);demoGo()});pick('bots',v=>{bot=+v;store.set('bot',v)});pick('tgs',v=>{tg=+v;store.set('tg',v)});
$('pw').onchange=()=>{pw=$('pw').checked;store.set('pw',pw?'1':'0')};
$('esc').onchange=()=>{esc=$('esc').checked;store.set('esc',esc?'1':'0')};
for(const i of ['n1','n2']){$(i).value=store.get(i,'');$(i).oninput=()=>store.set(i,$(i).value)}
$('go').onclick=()=>{const local=mode==='local';openMatch([me?.name||nameOf($('n1').value,local?'أحمر':'أنت'),local?nameOf($('n2').value,'أزرق'):foeName()],mode,lv,tg);G.esc=esc;G.bot=bot;G.pw=pw;round()};
$('quit').onclick=()=>{if(G?.m==='net')leave('خرجت من الغرفة.');else home()};$('home').onclick=()=>{if(G?.m==='net')leave('');else home()};
$('again').onclick=async()=>{if(G.m==='day'){const u=location.origin+location.pathname;try{if(navigator.share)await navigator.share({text:G.share,url:u});else{await navigator.clipboard.writeText(G.share+' '+u);$('saved').textContent='نُسخت نتيجتك، الصقها لأصدقائك.'}}catch{}return}if(G.m==='net'){home();lobby();return}const e=G.esc,t=G.bot,w=G.pw;openMatch(G.names,G.m,G.l,G.tg);G.esc=e;G.bot=t;G.pw=w;round()};
const sndUi=()=>{$('snd').textContent=['الصوت: مغلق','مؤثرات فقط','صوت وموسيقى'][sound];$('mute').setAttribute('aria-pressed',sound<2);$('mute').setAttribute('aria-label',sound<2?'تشغيل الموسيقى':'كتم الموسيقى');$('mute').title=sound<2?'تشغيل الموسيقى':'كتم الموسيقى'};
const setSound=v=>{sound=v;store.set('snd2',v);if(out)out.gain.value=v?.9:0;sndUi()};$('snd').onclick=()=>{setSound((sound+2)%3);sfx('back')};
$('mute').onclick=()=>{setSound(sound===2?1:2);if(sound===2&&!G)music('menu')};
const KD=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9'],KB=['Digit7','Digit8','Digit9','Digit0','Minus','Equal'],KQ=[...'QWERTYUIO'].map(c=>'Key'+c);
addEventListener('keydown',e=>{if(!G||e.repeat)return;const big=LEVELS[G.lv][1]>5,loc=G.m==='local';let i=(big?KD:KD.slice(0,6)).indexOf(e.code);if(i>=0)return A.tap(i);if(loc&&(i=(big?KQ:KB).indexOf(e.code))>=0)bd[1].tap(i)});

$('egg').onclick=()=>{foe=SLOW;store.set('foe',foe);menu()};

$('daily').onclick=dayOpen;$('dgo').onclick=dayGo;$('dayx').onclick=()=>$('dayd').close();$('dayd').onclick=e=>{if(e.target===$('dayd'))$('dayd').close()};document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!G)dayLoad()});

/* on the home screen */
let ask=null;const alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('inst').hidden=false});addEventListener('appinstalled',()=>$('inst').hidden=true);
if(!alone&&/iPhone|iPad/.test(navigator.userAgent))$('inst').hidden=false;
$('inst').onclick=async()=>{if(ask){ask.prompt();await ask.userChoice.catch(()=>{});ask=null;$('inst').hidden=true}else $('instm').hidden=!$('instm').hidden};
if('serviceWorker'in navigator&&(location.protocol==='https:'||LOCAL))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* looks and music */
const mark=()=>{for(const [id,v] of [['looks',look],['shapes',shape],['worlds',world],['tracks',track],['epics',track]])document.querySelectorAll('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))};
/* prizes: what the saved history has opened so far */
let have=null,opened=new Set(store.get('opened','').split(',').filter(Boolean));
const locked=k=>{const p=PRIZES.find(x=>x[0]===k);return p&&!opened.has(k)?p:null};
async function prizes(fresh){
  if(!me){have=null;return locks()}try{have=await api('prizes')}catch{return}
  const now=PRIZES.filter(p=>have[p[4]]>=p[5]).map(p=>p[0]),add=now.filter(k=>!opened.has(k));opened=new Set([...opened,...now]);store.set('opened',[...opened].join(','));locks();
  if(add.length){const t='فتحت '+(add.length>1?'جوائز':'جائزة')+': '+add.map(k=>PRIZES.find(p=>p[0]===k)[2]).join('، ')+'!';$('toast').textContent=t;$('toast').hidden=false;sfx('color',5);clearTimeout(prizes.t);prizes.t=setTimeout(()=>$('toast').hidden=true,fresh?6000:4500)}
}
function locks(){for(const id of ['shapes','worlds'])document.querySelectorAll('#'+id+' button').forEach(b=>{const p=locked(b.dataset.v);b.classList.toggle('lock',!!p);b.querySelector('small').textContent=p?p[3]+(have&&p[5]>1?' ('+Math.min(have[p[4]],p[5])+'/'+p[5]+')':''):''});$('pnote').textContent=me?'المقفلة تُفتح باللعب. الفوز ببطولة يضع تاجاً بجانب اسمك.':'سجّل الدخول لتفتح الأشكال والعوالم المقفلة باللعب.'}
$('worlds').replaceChildren(...Object.entries(WORLDS).map(([v,n])=>{const b=el('button'),i=el('i');b.dataset.v=v;const w=world;world=v;i.innerHTML=scene(1).replace('YMax','YMid').replace('0 0 600 600','0 90 600 510');world=w;b.append(i,el('span','',n),el('small'));return b}));
$('shapes').replaceChildren(...Object.entries(SHAPES).map(([v,n])=>{const b=el('button'),c=el('canvas');b.dataset.v=v;c.width=132;c.height=108;const x=c.getContext('2d');x.scale(2,2);piece(x,33,42,25,15,1,0,v);piece(x,33,27,25,15,0,0,v);b.append(c,el('span','',n),el('small'));return b}));
const songs=(id,a)=>$(id).replaceChildren(...a.map(([v,n,m])=>{const b=el('button','',n);b.dataset.v=v;if(m)b.append(el('small','',m));return b}));
songs('epics',[...Object.entries(TUNES).filter(([,t])=>t.kind).map(([v,t])=>[v,t.name,t.mood]),['mix','على كيفك','لحن مختلف كل جولة']]);songs('tracks',Object.entries(TUNES).filter(([,t])=>!t.kind).map(([v,t])=>[v,t.name]));
const opt=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b&&locked(b.dataset.v)){sfx('no');return}if(b){f(b.dataset.v);mark();[...bd,demo].forEach(b=>b.dirty=true)}};
opt('looks',v=>{look=v;store.set('look',v);paint()});opt('worlds',v=>{world=v;store.set('world',v);paint()});opt('shapes',v=>{shape=v;store.set('shape',v);sfx('clack',0,3)});for(const id of ['tracks','epics'])opt(id,v=>{track=v;store.set('track2',v);if(sound<2)setSound(2);if(!G)music(9000)});
$('fun').onclick=()=>{mark();$('deco').showModal()};$('decox').onclick=()=>$('deco').close();$('deco').onclick=e=>{if(e.target===$('deco'))$('deco').close()};$('deco').addEventListener('close',()=>{if(!G)music('menu')});

/* the menu picture plays itself */
let dt,dn=0;async function demoGo(){clearTimeout(dt);const id=++dn,[,c,k]=LEVELS[lv],p=deal(newSeed(),c,k);demo.load(p,k);if(calm)return;const m=await plan(p,k,30);let i=0;(function f(){if(G||id!==dn)return;dt=setTimeout(()=>{if(G||id!==dn)return;if(i<m.length){demo.move(...m[i++],1);f()}else dt=setTimeout(demoGo,2500)},i?650:900)})()}
let sec=-1;function frame(now){(G?bd:[demo]).forEach(b=>{if(b.dirty)b.draw(now)});if(G?.run){const s=Math.floor(secs()/1000);if(s!==sec){sec=s;$('clock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}}requestAnimationFrame(frame)}
acct();hit('game');sndUi();demoGo();requestAnimationFrame(frame);document.fonts?.ready.then(()=>[...bd,demo].forEach(b=>b.dirty=true));
if(tok)api('me').then(d=>{know(d);acct()}).catch(()=>{});
})();
