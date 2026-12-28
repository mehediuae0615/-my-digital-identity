const name='identity-public-v6-01',base=self.registration.scope
const files=['./','./index.html','./profile.js','./qr.js','./common.js','./style.css','./icon.svg','./manifest.json'].map(p=>new URL(p,base).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(name);await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));await self.skipWaiting()})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('identity-public-')&&k!==name)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!files.includes(r.url))return
 e.respondWith(fetch(r).catch(async()=>(await caches.open(name)).match(r)))
})
