// Newest version first; the saved copy only when there is no connection, so playing on one device works offline.
const C='rings-1',FILES=['./','core.js','game.js','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));skipWaiting()});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const home=e.request.mode==='navigate'&&!u.pathname.endsWith('.html');
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(home?'./':e.request,k))}return r}).catch(()=>caches.match(home?'./':e.request).then(r=>r||Response.error())))});
