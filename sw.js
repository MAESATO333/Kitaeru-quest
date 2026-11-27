// キタエル・クエスト：アプリ本体をキャッシュしてオフラインでも起動できるようにする
const CACHE='kitaeru-v243';
const SHELL=['./','index.html','cinema.js','quest10.js','aicap.js','meal.js','rank.js','okaeri.js','kiroku.js','form.js','body.js','iwai.js','report.js','board.js','staff.js','kaigi.js','voice.js','staffchar.js','hw.js','kqnews.js','kokoro.js','lib/qrcode.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  // Talkの女神（/talk）は転送するだけなので、そのまま通す
  if(/^\/talk\/?$/.test(new URL(req.url).pathname))return;
  // 動画（声つき絵本）や他のサイトのファイルは、そのまま通す（iPhoneで動画が止まらないように）
  if(req.headers.has('range')||req.destination==='video'||(new URL(req.url).origin!==location.origin&&!req.url.includes('fonts.g')))return;
  // 画面本体は最新を優先し、通信できない時はキャッシュを使う
  e.respondWith(fetch(req).then(res=>{if(res.ok&&(new URL(req.url).origin===location.origin||req.url.includes('fonts.g'))){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}return res;}).catch(()=>caches.match(req).then(r=>r||caches.match('index.html'))));
});
