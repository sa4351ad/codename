// Checks a Google ID token: signature against Google's published keys, then who issued it, for which app, and its age.
const crypto=require('crypto'),URL_=process.env.GOOGLE_CERTS||'https://www.googleapis.com/oauth2/v3/certs';
let keys=new Map(),till=0;
async function load(){const r=await fetch(URL_,{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('certs '+r.status);keys=new Map((await r.json()).keys.map(k=>[k.kid,k]));till=Date.now()+3600e3}
module.exports=async(t,aud)=>{
  if(typeof t!=='string'||t.length>6000)throw Error('no token');const p=t.split('.');if(p.length!==3)throw Error('shape');
  const [h,c]=p.slice(0,2).map(x=>JSON.parse(Buffer.from(x,'base64url')));if(h.alg!=='RS256')throw Error('alg');
  if(Date.now()>till||(!keys.has(h.kid)&&Date.now()>till-3540e3))await load();const k=keys.get(h.kid);if(!k)throw Error('kid');
  if(!crypto.verify('RSA-SHA256',Buffer.from(p[0]+'.'+p[1]),crypto.createPublicKey({key:k,format:'jwk'}),Buffer.from(p[2],'base64url')))throw Error('signature');
  const n=Date.now()/1000;if(!['accounts.google.com','https://accounts.google.com'].includes(c.iss)||c.aud!==aud||!(c.exp>n-30)||!(c.iat<n+300)||typeof c.sub!=='string'||!c.sub)throw Error('claims');
  return{sub:c.sub,email:c.email_verified===true&&typeof c.email==='string'?c.email.toLowerCase():''};
};
