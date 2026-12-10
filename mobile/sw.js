const key = 'cairn-mobile-m1-v4';
const essentials = ['./','index.html','style.css','app.js','manifest.webmanifest','assets/mark.svg','assets/stone.svg','assets/icon-180.png','assets/icon-192.png','assets/icon-512.png','vendor/i18n.js','vendor/i18n-v2.js','vendor/core.js','vendor/stats.js','vendor/decompose.js','vendor/companion.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(cache=>cache.addAll(essentials))));
self.addEventListener('message',event=>{if(event.data==='activate-update')self.skipWaiting();});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cairn-mobile-m1-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith(caches.open(key).then(async cache=>{
    if(event.request.mode==='navigate'){
      return (await cache.match('index.html'))||fetch(event.request);
    }
    return (await cache.match(event.request))||fetch(event.request);
  }));
});

