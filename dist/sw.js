const cacheName='ramdan-companion-v8'
const assets=['./','index.html','app.js','style.css','manifest.webmanifest','mark.svg','night.svg','lora.woff2','manrope.woff2','hafs.ttf','meta.js','icons.js','core.js','lib.js','athan.mp3','pages.json','credits.txt',...Array.from({length:6},(_,i)=>'context'+i+'.json')]
assets.push('native.js','privacy.html','alerts.js','languages.js','athan-andrewler.mp3','athan-azeez.mp3','beep.mp3','double.mp3','locations.js','qvp.js','print.js','qvp_ffi.wasm','all.qvo','opening-frames.qvo','lexicon.json','print/0.bin','print-notice.txt')
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cacheName)
 await Promise.all(assets.map(async file=>{
 const r=await fetch(file,{cache:'reload'})
 if(!r.ok||r.redirected||(!['./','index.html'].includes(file)&&r.headers.get('content-type')?.includes('text/html')))throw Error(file)
 await c.put(file,r)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('ramdan-companion-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 event.respondWith(caches.open(cacheName).then(async c=>{
 if(r.mode==='navigate'||/\.(js|css)$/.test(new URL(r.url).pathname)){
  try{
   const fresh=await fetch(r,{cache:'no-cache'})
   if(fresh.ok)return fresh
  }catch{}
 }
 const hit=await c.match(r)
 if(!hit){
  const response=await fetch(r)
  if(response.ok&&!response.redirected&&/\/print\/\d+\.bin$/.test(r.url)&&!response.headers.get('content-type')?.includes('text/html')){
   try{await c.put(r,response.clone())}catch{}
  }
  return response
 }
 const range=r.headers.get('range')
 if(!range)return hit
 const bytes=/^bytes=(\d+)-(\d*)$/.exec(range)
 if(!bytes)return fetch(r)
 const blob=await hit.blob(),start=Number(bytes[1]),end=Math.min(bytes[2]?Number(bytes[2]):blob.size-1,blob.size-1)
 if(start>end)return new Response(null,{status:416})
 return new Response(blob.slice(start,end+1),{status:206,headers:{'Content-Type':blob.type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+blob.size}})
 }))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil(self.clients.matchAll({type:'window'}).then(list=>list[0]?.focus()||self.clients.openWindow('./')))
})
