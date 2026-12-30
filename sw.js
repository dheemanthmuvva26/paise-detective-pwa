// Paisa Detective offline worker: keeps the app's own files so it opens without a connection.
// Your records are not here; they stay in the browser's storage on this phone.
const V='paisa-060e191c541a',FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','pdf.min.mjs','pdf.worker.min.mjs'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==V+'-fonts').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){ // app files: answer from the cache, refresh it in the background
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);return hit||net}))}
  else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){ // fonts: keep a copy once loaded
    e.respondWith(caches.open(V+'-fonts').then(async c=>(await c.match(r))||fetch(r).then(x=>{c.put(r,x.clone());return x}).catch(()=>new Response('',{status:504}))))}});
