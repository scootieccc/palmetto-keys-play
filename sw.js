const PREFIX="palmetto-keys-play-", CACHE=PREFIX+"eb62e9bd29b8a49b", ASSETS=["./Build/iPhone.data.unityweb", "./Build/iPhone.framework.js.unityweb", "./Build/iPhone.loader.js", "./Build/iPhone.wasm.unityweb", "./StreamingAssets/Audio-Credits.md", "./icon-192.png", "./icon-512.png", "./index.html", "./manifest.webmanifest", "./mobile.css", "./mobile.js", "./robots.txt"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(ASSETS.map(path=>new Request(path,{cache:"reload"})));
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin||!url.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(request.mode==="navigate"){const page=await cache.match("./index.html");if(page)return page;}
  const hit=await cache.match(request,{ignoreSearch:true});return hit||fetch(request);
 })());
});
