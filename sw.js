'use strict';
// Keep each GitHub Pages project in its own cache on the shared origin.
const base=self.registration.scope;
const prefix='cory-orderflow:'+base+':';
const cacheKey=prefix+'d85c88e2e955d0';
const urls=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(name=>new URL(name,base).href);
async function fill(cache){
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  await fill(await caches.open(cacheKey));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheKey).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{
  if(e.data!=='offline-check'||!e.ports[0])return;
  e.waitUntil((async()=>{
    try{
      const c=await caches.open(cacheKey);
      const intact=async()=> (await Promise.all(urls.map(u=>c.match(u)))).every(r=>r?.ok);
      if(!await intact())await fill(c);
      e.ports[0].postMessage(await intact());
    }catch{e.ports[0].postMessage(false)}
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const path=url.origin+url.pathname;
  const target=path===base?urls[0]:path;
  if(!urls.includes(target))return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheKey);
    const hit=await cache.match(target);
    if(hit)return hit;
    const fresh=await fetch(target);
    if(fresh.ok&&!fresh.redirected)await cache.put(target,fresh.clone()).catch(()=>{});
    return fresh;
  })());
});
