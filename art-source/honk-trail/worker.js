// Only handle our own entry points and the exact URLs of this release.
// A waiting worker never takes over halfway through a game.
const scope=self.registration.scope;
const prefix='honk-trail:'+scope+':',name=prefix+BUILD;
const url=p=>new URL(p,scope).href;
const keys=new Map(Object.keys(FILES).map(p=>[url(p),p]));
async function verified(file,response){
  if(!response?.ok||response.redirected||response.status!==200)return false;
  // Git working trees can use CRLF on Windows. Binary data stays untouched.
  const copy=response.clone();
  const bytes=/\.(js|css|html)(\?|$)/.test(file)
    ?new TextEncoder().encode((await copy.text()).replace(/\r\n/g,'\n'))
    :await copy.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===FILES[file];
}
async function install(){
  const previous=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name);
  const cache=await caches.open(name);
  const queue=Object.keys(FILES);
  async function copy(){
    while(queue.length){
      const file=queue.shift(),request=url(file);
      let response;
      if(file!=='index.html'){
        for(const old of previous){
          response=await caches.match(request,{cacheName:old});
          if(response)break;
        }
      }
      // Use the HTTP cache populated by the first visit. The entry point
      // alone has a stable URL and must always be revalidated on install.
      if(!response)response=await fetch(request,{cache:file==='index.html'?'no-cache':'force-cache'});
      if(!await verified(file,response))throw Error('Incomplete game update: '+file);
      await cache.put(request,response);
    }
  }
  const result=await Promise.allSettled(Array.from({length:4},copy));
  const error=result.find(r=>r.status==='rejected');
  if(error){
    await caches.delete(name);
    throw error.reason;
  }
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key);
})()));
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||r.headers.has('range'))return;
  const entry=r.mode==='navigate'&&[scope,url('index.html')].includes(r.url.split('?')[0]);
  const file=entry?'index.html':keys.get(r.url);
  if(!file)return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    const response=await cache.match(url(file));
    if(response)return response;
    // Handle selective eviction without storing data from a different build.
    const fresh=await fetch(r);
    if(await verified(file,fresh))await cache.put(url(file),fresh.clone());
    return fresh;
  })());
});
