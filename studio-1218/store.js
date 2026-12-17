'use strict';
const base = self.registration.scope, path = new URL(base).pathname;
const prefix = 'preview:' + path + ':';
self.addEventListener('install', ev=>ev.waitUntil(self.skipWaiting()));
self.addEventListener('activate', ev=>ev.waitUntil(self.clients.claim()));
async function find(name){
  const boxes = (await caches.keys()).filter(id=>id.startsWith(prefix)).reverse();
  for(const id of boxes){
    const candidate = await caches.match(base + name, {cacheName:id});
    if(candidate)return candidate;
  }
}
async function entry(request){
  let old;
  try{ old = await find('index.html') }catch(_){}
  if(!old)return fetch(request);
  let response = fetch(request).then(z=>z.ok ? z : old,()=>old);
  return Promise.race([response,new Promise(done=>setTimeout(()=>done(old),3800))])
}
async function media(request,name){
  let stored;
  try{stored=await find(name)}catch(_){}
  return stored || fetch(request)
}
self.addEventListener('fetch',ev=>{
  const r=ev.request;
  if(r.method!=='GET'||!r.url.startsWith(base))return;
  const u=new URL(r.url),k=u.pathname.slice(path.length);
  if(r.mode==='navigate'&&(k===''||k==='index.html')){
    ev.respondWith(entry(r));return;
  }
  if(/^s[a-f0-9]{13}\.bin$/.test(k)&&!u.search&&r.cache!=='reload'&&r.cache!=='no-store'){
    ev.respondWith(media(r,k))
  }
});
