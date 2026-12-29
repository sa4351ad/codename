/* taken from the game itself, so the pieces here are the real ones */
const COL=[['#ff6a5e','#e2322f','#a3171a'],['#59aaff','#1a74e0','#0c4796'],['#ffe26b','#ffbf0f','#c98500'],['#55dc7c','#18a94c','#0b6e30'],['#c583ff','#9139dd','#5c1a99'],['#ffa85c','#f36c0a','#a84300'],['#ffb0dc','#f25bab','#a92a70'],['#7f8ea3','#3f4c60','#1d2633'],['#dbe3e8','#aab7c0','#74838d']]; // the last one is fog
/* the pieces: one colour and one mark each, in the shape the player picked */
const SHAPES={ring:'حلقات',donut:'دونات',gem:'جواهر',cube:'مكعبات',rock:'أحجار',drum:'طبول',royal:'ملكية',planet:'كواكب'};
let shape='ring';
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

