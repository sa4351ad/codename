function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function deal(seed,colors,cap){
  const r=rng(seed);
  for(;;){
    const a=[];for(let c=0;c<colors;c++)for(let i=0;i<cap;i++)a.push(c);
    for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    const p=[];for(let c=0;c<colors;c++)p.push(a.slice(c*cap,c*cap+cap));
    p.push([]);
    if(p.every(s=>run(s)<3))return p;
  }
}
function run(s){let n=0;while(n<s.length&&s[n]===s[0])n++;return n}
function solved(p,cap){return p.every(s=>!s.length||(s.length===cap&&run(s)===cap))}
/* beam search: the computer player's plan (browser only) */
function solve(start,cap,width){
  const cost=p=>{
    let h=0;const best={};
    for(const s of p){
      const n=run(s);
      if(n){const k=s[0];if(best[k]===undefined||n>best[k])best[k]=n}
      for(let i=n;i<s.length;i++){h+=2;if(s[i]===s[i-1])h-=.5}
      h+=(s.length-n)*n*.12;
    }
    for(const k in best)h-=best[k]*1.6;
    return h;
  };
  const key=p=>p.map(s=>s.join('')).sort().join('|');
  let beam=[{p:start,m:null,h:0}];const seen=new Set([key(start)]);
  for(let d=0;d<220;d++){
    const next=[];
    for(const b of beam)for(let i=0;i<b.p.length;i++){
      const s=b.p[i];if(!s.length||(s.length===cap&&run(s)===cap))continue;
      for(let j=0;j<b.p.length;j++){
        if(i===j||b.p[j].length>=cap)continue;
        const p=b.p.slice();p[i]=s.slice(0,-1);p[j]=p[j].concat(s[s.length-1]);
        const k=key(p);if(seen.has(k))continue;seen.add(k);
        const n={p,m:[i,j],prev:b,h:cost(p)};
        if(solved(p,cap)){const out=[];for(let q=n;q.m;q=q.prev)out.unshift(q.m);return out}
        next.push(n);
      }
    }
    if(!next.length)return null;
    next.sort((a,b)=>a.h-b.h);beam=next.slice(0,width);
  }
  return null;
}
/* the levels, shared by the page and the server: [name, colours, rings per colour] */
const LEVELS=[['مبتدئ',3,3],['سهل جداً',3,4],['سهل',4,4],['متوسط',5,5],['صعب',5,6],['صعب جداً',6,6],['خبير',7,6],['أسطوري',8,6]];
/* training opponents: [name, difficulty, ms per move, chance of a wasted move] */
const BOTS=[['كتكوت صغير','أطفال',3200,.25],['سلحفاة نشيطة','سهل',2200,.15],['ثعلب ماكر','متوسط',1600,.08],['صقر خاطف','متقدم',1150,.04],['نمر شرس','صعب',820,0],['وحش الواحة','أتحداك!',580,0],['تنّون','يكبر معك',0,0]];
const TARGETS=[1,2,3,5,7,10],MAXP=6,CUPMAX=8;
/* prizes: [key, kind, name, what it takes, how many] ; the counts come from the player's saved history */
const PRIZES=[['drum','shape','طبول','فز بـ 5 تحديات','won',5],['royal','shape','ملكية','اهزم وحش الواحة','monster',1],['planet','shape','كواكب','فز بجولة أسطورية','legend',1],['candy','world','بلاد الحلوى','فز في غرفة عن بُعد','net',1],['sea','world','أعماق البحر','أنهِ تحدي اليوم 3 مرات','days',3],['space','world','محطة الفضاء','تحدي اليوم 5 أيام متتالية','streak',5]];
/* one move, by the rules: top ring only, never off a finished pole, never onto a full one */
function legal(p,a,b,cap){const s=p[a],t=p[b];return a!==b&&!!s&&!!t&&s.length>0&&t.length<cap&&!(s.length===cap&&run(s)===cap)}
/* surprise cards: won by finishing a colour; ice and fog hit the rival who is furthest ahead, a shield waits for the next hit */
const CARDS={ice:{name:'تجميد',ms:2500},fog:{name:'ضباب',ms:3500},shield:{name:'درع'}};
const drawCard=r=>r<.4?'ice':r<.75?'fog':'shield';
function progress(p){const best={};for(const s of p)if(s.length)best[s[0]]=Math.max(best[s[0]]||0,run(s));return Object.values(best).reduce((a,b)=>a+b,0)}
if(typeof module!=='undefined')module.exports={CARDS,drawCard,progress,rng,deal,run,solved,solve,LEVELS,BOTS,TARGETS,MAXP,CUPMAX,PRIZES,legal};
