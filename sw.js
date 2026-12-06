const C='daftari-v58',APK=self.location.hostname==='localhost',CDN='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const F=APK?[]:['./','index.html','icons.js','css/base.css','css/stickers.css','css/effects.css','css/tools.css','css/updater.css','css/capsules.css','js/art.js','js/core.js','js/draw.js','js/viewer.js','js/pdf-input.js','js/speak-translate.js','js/ui-tools.js','js/stickers-catalog.js','js/stickers.js','js/text-editor.js','js/study.js','js/pen-panel.js','js/updater.js','js/notifications.js','js/layout.js','manifest.json','icon-192.png','icon-512.png',CDN+'pdf.min.js',CDN+'pdf.worker.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// cache first: everything opens instantly from the device. Only index.html refreshes quietly in the background.
// Inside the Android app the app files come from the APK itself, so only outside files (fonts) are cached here.
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);if(APK&&u.origin===self.location.origin)return;
 if(['translate.googleapis.com','api.mymemory.translated.net','commons.wikimedia.org','api.openverse.org','cdn.jsdelivr.net'].includes(u.hostname)||u.hostname.endsWith('wikimedia.org'))return;
 if(u.pathname.endsWith('/version.json'))return; // the update check must always hit the network
 if(u.searchParams.has('_tmn'))return; // notification polling: never cached, always live
 const page=e.request.mode==='navigate'||u.pathname.endsWith('/index.html');
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(h=>{
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>h);
  if(h)return page?(net,h):h;
  return net;}))});

// tapping a system notification (web version) brings the app forward and opens the notification center
self.addEventListener('notificationclick',e=>{e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs[0];if(c){c.postMessage({tm:'open-notifs'});return c.focus()}return self.clients.openWindow('./')}))});
