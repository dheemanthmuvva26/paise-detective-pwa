// Paisa Lens offline worker: keeps the app's own files so it opens without a connection.
// Your records are not here; they stay in the browser's storage on this phone.
const OCR='paisa-ocr-7.0.0',OCRF=['tesseract.esm.min.js','worker.min.js','tesseract-core-lstm.wasm.js','eng.traineddata.gz'],V='paisa-596037fd9298',FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','favicon.png','pdf.min.mjs','pdf.worker.min.mjs'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{caches.open(OCR).then(async c=>{if((await c.keys()).length<OCRF.length)await c.addAll(OCRF.map(f=>'ocr/'+f))}).catch(()=>{}); // fetched in the background once, so a screenshot can be read offline later
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==V+'-fonts'&&x!=='paisa-dues'&&x!=='paisa-share'&&x!==OCR).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// a payment shared into the installed app from another app: keep it for the app to show, then open the app
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='POST'||!new URL(r.url).pathname.endsWith('/share'))return;e.respondWith((async()=>{const f=await r.formData().catch(()=>null),c=await caches.open('paisa-share');
  if(f){const text=['title','text','url'].map(k=>f.get(k)).filter(v=>typeof v==='string'&&v.trim()).join('\n');await c.put('pending',new Response(JSON.stringify({text,at:Date.now()})));const img=f.getAll('media').find(x=>x&&x.type&&x.type.startsWith('image/'));if(img)await c.put('pending-img',new Response(img,{headers:{'content-type':img.type}}));else await c.delete('pending-img')}
  return Response.redirect(new URL('./?share=1',self.registration.scope).href,303)})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin&&u.pathname.endsWith('/nav.json')){ // fund prices: the newest from the network, the last saved copy offline
    e.respondWith(caches.open(V).then(c=>fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(async()=>(await c.match(r))||new Response('null',{status:503}))));return}
  if(u.origin===location.origin&&u.pathname.includes('/ocr/')){ // screenshot reader: kept once in its own cache, across app updates
    e.respondWith(caches.open(OCR).then(async c=>(await c.match(r))||fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x})));return}
  if(u.origin===location.origin&&(r.mode==='navigate'||/\/(index\.html)?$/.test(u.pathname))){ // the page itself: the newest from the network, the saved copy when offline or slow
    e.respondWith(caches.open(V).then(async c=>{try{const x=await Promise.race([fetch(r,{cache:'no-store'}),new Promise((_,j)=>setTimeout(()=>j(Error('slow')),5000))]);if(x.ok)c.put(r,x.clone());return x}catch{return(await c.match(r,{ignoreSearch:true}))||(await c.match('./'))||(await c.match('index.html'))||fetch(r)}}));return}
  if(u.origin===location.origin){ // app files: answer from the cache, refresh it in the background
    e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);return hit||net}))}
  else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){ // fonts: keep a copy once loaded
    e.respondWith(caches.open(V+'-fonts').then(async c=>(await c.match(r))||fetch(r).then(x=>{c.put(r,x.clone());return x}).catch(()=>new Response('',{status:504}))))}});

// due reminders while the app is closed: Chrome may wake this about once a day for an installed app; it reads the summary the app saved when last opened
self.addEventListener('periodicsync',e=>{if(e.tag!=='paisa-dues')return;e.waitUntil((async()=>{const c=await caches.open('paisa-dues'),t=new Date(),td=new Date(t.getTime()-t.getTimezoneOffset()*6e4).toISOString().slice(0,10);
  for(const q of await c.keys()){const k=new URL(q.url).pathname.split('/').pop();if(!k.startsWith('dues-'))continue;const s=await (await c.match(q)).json(),seen=await c.match('seen-'+k);if(seen&&await seen.text()===td)continue;
    const hot=(s.items||[]).filter(d=>{const g=Math.round((new Date(d.by+'T00:00')-new Date(td+'T00:00'))/864e5);return g<=2&&(g>=0||d.late)});if(!hot.length)continue;
    await c.put('seen-'+k,new Response(td));await self.registration.showNotification('Paisa Lens: '+(s.name||''),{tag:k,icon:'icon-192.png',body:hot.map(d=>d.n+': '+(d.by<td?'was due '+d.by:d.by===td?'due today':'due '+d.by)).join('\n')+'\nOpen the app to check.'})}})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(w=>w.length?w[0].focus():clients.openWindow('./')))});
