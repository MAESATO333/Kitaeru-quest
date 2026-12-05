// キタエル・クエスト：アプリ本体をキャッシュしてオフラインでも起動できるようにする
const CACHE='kitaeru-v319';
const SHELL=['./','index.html','hwcount.js','autoup.js','cinema.js','kqrules.js','quest10.js','farm.js','aicap.js','meal.js','rank.js','okaeri.js','kiroku.js','form.js','body.js','iwai.js','guestchara.js','report.js','board.js','staff.js','kaigi.js','voice.js','staffchar.js','recmsg.js','hwmsg.js','hw.js','hanataba.js','hana.js','kqnews.js','kokoro.js','gsel.js','kensaku.js','bunya.js','pgnow.js','minna.js','quest.js','trsync.js','setsumei.js','keiji.js','blogfs.js','photofs.js','zoom.js','hikkoshi.js','snap.js','lib/qrcode.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('kq-voice')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  // Talkの女神（/talk）は転送するだけなので、そのまま通す
  if(/^\/talk(app)?(\/|$)/.test(new URL(req.url).pathname))return;
  // 動画（声つき絵本）や他のサイトのファイルは、そのまま通す（iPhoneで動画が止まらないように）
  if(req.headers.has('range')||req.destination==='video'||(new URL(req.url).origin!==location.origin&&!req.url.includes('fonts.g')))return;
  // 画面本体は最新を優先し、通信できない時はキャッシュを使う
  e.respondWith(fetch(req).then(res=>{if(res.ok&&(new URL(req.url).origin===location.origin||req.url.includes('fonts.g'))){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}return res;}).catch(()=>caches.match(req).then(r=>r||caches.match('index.html'))));
});

// 2026-11-27 トレーナーのスマホ通知（司令塔から届く。中身は {title, body, url, tag}）
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'キタエル・クエスト',{body:d.body||'ゲストから新しい連絡があります',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:d.tag||'kq',renotify:true,data:{url:d.url||'/admin'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL((e.notification.data&&e.notification.data.url)||'/admin',self.location.origin).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{for(const c of L){if(c.url.startsWith(u)&&'focus' in c)return c.focus()}return self.clients.openWindow(u)}));});
