
const prefix='yeshan:'+self.registration.scope+':', name=prefix+'538dfce2e89985'
const home=self.registration.scope
const files=["./","./cloud.webp","./god.webp","./icon-192.png","./icon-512.png","./jsQR-LICENSE.txt","./manifest.webmanifest","./name.webp","./night-hd.webp","./night-small.webp","./night.webp","./portrait.webp","./misans/font.css","./misans/MiSans-Regular.05e17cc425fb41cf.3.woff2","./misans/MiSans-Regular.1669ab79026209bc.24.woff2","./misans/MiSans-Regular.2cdc35ac19a0a9f6.55.woff2","./misans/MiSans-Regular.3a6e471c7bda67a3.0.woff2","./misans/MiSans-Regular.41cc4c745820e5f6.5.woff2","./misans/MiSans-Regular.4255830dff41a2b8.7.woff2","./misans/MiSans-Regular.484842eb1c3e54a4.28.woff2","./misans/MiSans-Regular.559cdea23f826be0.9.woff2","./misans/MiSans-Regular.62e1914a09334971.19.woff2","./misans/MiSans-Regular.6451d88f7a6f5ac3.11.woff2","./misans/MiSans-Regular.665fe5dad64295f4.4.woff2","./misans/MiSans-Regular.6666b2b33c45cd77.25.woff2","./misans/MiSans-Regular.66e97edcea8d7cea.17.woff2","./misans/MiSans-Regular.71975ee0d4e977eb.2.woff2","./misans/MiSans-Regular.849a17e23a8dd164.10.woff2","./misans/MiSans-Regular.a095c3447580c1ad.30.woff2","./misans/MiSans-Regular.a6cde7cf4f99586b.6.woff2","./misans/MiSans-Regular.abc12450222a1d30.12.woff2","./misans/MiSans-Regular.af3162cd5d5cdaad.14.woff2","./misans/MiSans-Regular.b42065a478a6dfa8.15.woff2","./misans/MiSans-Regular.bc7c4783a6eb8d2e.16.woff2","./misans/MiSans-Regular.c3370530f2ca5ae8.8.woff2","./misans/MiSans-Regular.c811a44014974c82.13.woff2","./misans/MiSans-Regular.e64b1471167de51a.1.woff2","./misans/MiSans-Regular.e7abad5540cf5698.53.woff2","./misans/MiSans-Regular.f06a173509fe9b65.50.woff2","./misans/MiSans-Regular.f6e22c429653952a.54.woff2","./misans/NOTICE.txt","./assets/index-nBBDThwd.js","./assets/index-_RCYrK9l.css","./assets/task-CUm5qBPR.js"]
const core=files.filter(f=>f==='./'||f.startsWith('./assets/')||f==='./name.webp')
const request=path=>new Request(new URL(path,home),{cache:'reload',redirect:'error'})
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache = await caches.open(name)
  // Only switch builds if the root and all executable assets are consistent.
  await cache.addAll(core.map(request))
  const shell=await (await cache.match(home)).text()
  if(!core.filter(f=>f.startsWith('./assets/index-')).every(f=>shell.includes(f)))throw Error('Release not ready')
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await clients.claim()
  // v0.1 and early v0.2 answered every navigation with a stale index. Refresh only
  // a newly launched window still carrying the marker, never an existing game.
  const windows=await clients.matchAll({type:'window'})
  for(const win of windows){
    const url=new URL(win.url)
    const age=Date.now()-Number(url.searchParams.get('launch'))
    if(url.href.startsWith(self.registration.scope)&&age>=0&&age<60000){
      url.searchParams.delete('launch')
      // Its navigation fetch is queued until activation finishes. Never wait for it here.
      void win.navigate(url.href).catch(()=>{})
    }
  }
  const old=(await caches.keys()).filter(n=>n.startsWith(prefix)&&n!==name)
  await Promise.all(old.slice(0,-1).map(n=>caches.delete(n)))
})()))
let loading
async function warm(){
  const cache=await caches.open(name)
  const extra=files.filter(f=>!core.includes(f))
  await Promise.all(Array.from({length:4},async()=>{
    while(extra.length){
      const f=extra.shift()
      try { if(!await cache.match(f)) await cache.add(request(f)) } catch {}
    }
  }))
}
self.addEventListener('message',e=>{
  if(e.data?.type!=='check-entry'||!e.source)return
  if(!loading)loading=warm().catch(()=>{})
  e.waitUntil(loading)
  const entry=files.find(path=>path.startsWith('./assets/index-')&&path.endsWith('.js'))
  e.waitUntil(caches.open(name).then(async cache=>{
    const response=await cache.match(entry)
    e.source.postMessage({type:'cached-entry',entry:response?.url})
  }))
})
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
  if(new URL(e.request.url).pathname.startsWith('/api/'))return
  e.respondWith(caches.open(name).then(async c=>{
    if(e.request.mode==='navigate'){
      const cached=await c.match(home)
      const valid=cached?.ok && !cached.redirected
      if(!valid || new URL(e.request.url).searchParams.has('launch')){
        try {
          const response=await fetch(home,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)})
          if(response.ok)return response
          if(!valid)return response
        } catch (err) {
          if(!valid)throw err
        }
      }
      return cached
    }
    const hit=await c.match(e.request)
    if(hit)return hit
    if(new URL(e.request.url).pathname.includes('/assets/')){
      const prior=await caches.match(e.request)
      if(prior&&prior.ok&&!prior.redirected)return prior
    }
    const response=await fetch(e.request)
    if(response.ok&&!response.redirected&&files.some(f=>new URL(f,home).href===e.request.url))
      await c.put(e.request,response.clone()).catch(()=>{})
    return response
  }))
})
