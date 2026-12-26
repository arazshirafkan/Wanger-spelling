const C='sp-v23',F=['./','index.html','manifest.json','icon.svg','words.txt','style.css','app.js','i18n.js','data.js','studio.js','src/learning/learning.js','src/learning/vocabulary.js','src/domain/fsrs.js','src/domain/quiz.js','src/domain/statistics.js','src/core/state.js','src/data/local-storage.js','src/data/indexed-db.js','src/data/recording-store.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),4000);e.respondWith(fetch(e.request,{signal:ac.signal}).then(r=>{clearTimeout(tm);if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()))))});
// Best-effort daily reminder (Chrome on Android, installed app, user must enable it in Settings)
self.addEventListener('periodicsync',e=>{if(e.tag==='daily-practice')e.waitUntil(self.registration.showNotification('Wanger Spelling 📚',{body:'Time for today\'s practice! · وقت تمرین امروز!',icon:'icon.svg',badge:'icon.svg',tag:'daily'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./#plan'))});
