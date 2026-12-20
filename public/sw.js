// Keeps the app opening with no signal. Account data never goes in this cache.
const C='bl-2', FILES=['/','/app.css','/app.js','/lib.js','/data.js','/speed.js','/manifest.webmanifest','/icon-192.png','/fonts/sans.woff2','/fonts/serif.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin) return;
  const key=e.request.mode==='navigate'?'/':u.pathname;
  if(!FILES.includes(key)) return;
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){ const c=r.clone(); e.waitUntil(caches.open(C).then(x=>x.put(key,c))); } return r; }).catch(()=>caches.match(key)));
});
