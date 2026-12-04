// ===== キタエル・クエスト v198〜v201：📋 今日の予定ボード ＋ 📱 QRコード入室（MITSUさん 2026-11-23）=====
// ■ 今日の予定ボード（管理ページ）：今日来るゲスト（トレーニング予約＋入室した人）を時間順に1画面で。
//   担当・前回の記録・宿題・🌸花マル・💖カロリー美人・📹フォーム美人・🔐記録簿（担当だけ）・🩺体調（健康管理室の團野さんだけ）
// ■ QRコード入室：受付のQRをゲストがスマホで読む → ログイン中のゲストが入室（トレーナーの🚪入室と同じ：根性+20）
//   Firestore qrcode/today {code,date,fixed,by,t}（トレーナーだけ読める。ゲストは読めない）
//   Firestore checkins/{YYYY-MM-DD_uid} {uid,name,date,t,via:'qr'|'online'|'tr',code?,by?,bid?}
// ■ v201 オンライン（Zoom）参加：トレーナーが合言葉＋QR（qrcode/online、4時間有効）をZoomで画面共有 → ゲストが入力 or 読みとり
//   ・ゲストは「今日のQRの合言葉」が合っている時だけ、自分の分を1日1回だけ作れる（ルールで確認）
//   ・トレーナーが予定ボードで「入室」を押しても同じ所に記録 → ゲストのアプリにも反映（根性+20）
// ■ MITSUさん 2026-11-26：スタジオごとのタブレット。QRに「どのスタジオか」(&s=) を入れ、入室記録 checkins に studio を残す
//   （QRの合言葉は3台とも同じ qrcode/today。スタジオはタブレットごとに選んで、その端末に記憶）
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const ONL=n=>window.kqOnline?kqOnline(n):/オンライン|Zoom/i.test(n||''),KIND=p=>window.kqKind?kqKind(p):(/YOGA|ヨガ|食事/.test(p||'')?'レッスン':'トレーニング');
const dkey=t=>{const d=new Date(t);return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const today=()=>dkey(Date.now()+((S.dayShift||0)*864e5));
/* MITSUさん 2026-11-25：入室QR（毎日かわる）は朝6時に切りかえ。0時〜6時は前の日のQRのまま */
const QR_HOUR=6,qday=()=>dkey(Date.now()-QR_HOUR*36e5+((S.dayShift||0)*864e5));
const hmOf=t=>{const d=new Date(t);return `${d.getHours()}:${P2(d.getMinutes())}`};
const WD='日月火水木金土';
const jpDay=k=>{const [y,m,d]=k.split('-').map(Number);const w=new Date(y,m-1,d).getDay();return `${m}月${d}日（${WD[w]}）`};
const nz=s=>String(s||'').replace(/[\s　]/g,'').replace(/さん$/,'');
const ago=t=>{if(!t)return '';const d=Math.floor((new Date(today()+'T12:00').getTime()-new Date(dkey(t)+'T12:00').getTime())/864e5);return d<=0?'今日':d===1?'きのう':`${d}日前`};
const fbOk=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>fbOk()&&AUTH.role==='trainer';
const isGuest=()=>fbOk()&&AUTH.role==='member'&&!ADMIN;
const db=()=>firebase.firestore();
const TNm=()=>{try{return TN()}catch(e){return ''}};
const sayT=t=>{try{toast(t)}catch(e){}};
const QR_URL=(c,s)=>`${location.origin}/in?c=${encodeURIComponent(c)}${s?'&s='+encodeURIComponent(s):''}`;
/* MITSUさん 2026-11-26：スタジオ別のタブレット（入室QRにスタジオを入れる） */
const STUDIOS=[['3b','3Bスタジオ'],['1','第一スタジオ'],['4f','4Fスタジオ']];
const stName=k=>{const x=STUDIOS.find(a=>a[0]===String(k||'').toLowerCase());return x?x[1]:''};
const stShort=n=>String(n||'').replace(/スタジオ$/,'');
const myStudio=()=>{try{return stName(localStorage.getItem('kq-qr-studio'))?localStorage.getItem('kq-qr-studio'):''}catch(e){return ''}};
const ST_L={kari:['仮予約','ゲストの承認まち','#f39a1e'],gok:['承認ずみ','本予約になります','#3f7d20'],kaku:['本予約','','#3f7d20'],hen:['変更の希望','','#8e44ad'],cxl:['キャンセル申請','','#c0392b'],rai:['来館','','#3f7d20'],fu:['不在','','#999']};
const addMin=(hm,min)=>{const [h,m]=String(hm||'0:0').split(':').map(Number);const t=h*60+m+(+min||0);return `${Math.floor(t/60)}:${P2(t%60)}`};
const loadLib=(src,test)=>new Promise((ok,ng)=>{if(test())return ok();const s=document.createElement('script');s.src=src;s.onload=()=>ok();s.onerror=()=>ng(new Error('load'));document.head.appendChild(s)});

// ---------- スタイル ----------
const st=document.createElement('style');st.textContent=`
.kdgo{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;border:3px solid #3f7d20;background:linear-gradient(135deg,#f3ffd9,#fffbe0);border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;font-size:28px;color:#33501a;box-shadow:0 3px 0 #2c5a14}
.kdgo span{flex:1;display:grid}.kdgo b{font-size:17px}.kdgo small{font-size:12px;color:#5d6b43}.kdgo i{font-style:normal;font-size:26px;color:#3f7d20}
.kd{padding:4px 2px 30px}.kd h2{margin:6px 0 2px;font-size:20px;color:#2c5a14}.kd .kdsub{font-size:13px;color:#6b7550;margin-bottom:8px}
.kdbar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.kdbar button{border:2px solid #3f7d20;background:#fff;color:#2c5a14;border-radius:999px;padding:6px 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer}.kdbar button.on{background:#3f7d20;color:#fff}.kdbar .kdqr{background:#e8452c;border-color:#e8452c;color:#fff}
.kdsum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0 10px}.kdsum div{background:#fff;border:2px solid #d8e6b8;border-radius:12px;text-align:center;padding:6px 2px;font-size:12px;color:#5d6b43}.kdsum b{display:block;font-size:22px;color:#2c5a14}
.kdc{background:#fff;border:3px solid #d8e6b8;border-radius:16px;padding:10px 12px;margin:0 0 10px;box-shadow:0 2px 0 #c5d6a0}.kdc.in{border-color:#8cc63f;background:#fbfff3}.kdc.mine{box-shadow:0 0 0 2px #f6c445,0 2px 0 #c5d6a0}
.kdh{display:flex;align-items:flex-start;gap:10px}.kdt{min-width:62px;text-align:center;background:#2c5a14;color:#fff;border-radius:10px;padding:4px 2px;font-weight:900;font-size:16px;line-height:1.15}.kdt small{display:block;font-size:10.5px;font-weight:700;opacity:.85}.kdt.walk{background:#8e44ad}
.kdn{flex:1;min-width:0}.kdn b{font-size:17px;color:#24331a}.kdn .kdm{font-size:12.5px;color:#5d6b43;line-height:1.5}.kdbadge{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11px;font-weight:800;color:#fff;margin-left:4px;vertical-align:1px}
.kdin{display:grid;justify-items:end;gap:2px}.kdin .ok{color:#3f7d20;font-weight:900;font-size:13px;white-space:nowrap}.kdin button{border:none;background:#f39a1e;color:#fff;border-radius:12px;padding:8px 14px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 3px 0 #b86a0a}
.kdl{list-style:none;margin:8px 0 0;padding:8px 0 0;border-top:2px dashed #e3edcc;display:grid;gap:5px}.kdl li{display:flex;gap:6px;font-size:13px;line-height:1.5;color:#33402a}.kdl li>i{font-style:normal;flex:0 0 22px;text-align:center}.kdl li>span{flex:1;min-width:0;overflow-wrap:anywhere}.kdl small{color:#7a8460}.kdl .none{color:#a3ab8c}
.kdl .kk{background:#eef6ff;border-radius:8px;padding:3px 6px}.kdl .lg{background:#fff6e6;border-radius:8px;padding:3px 6px}
.kdempty{background:#fff;border:3px dashed #d8e6b8;border-radius:16px;padding:18px;text-align:center;color:#6b7550;font-size:14px;line-height:1.7}
.kdnote{font-size:12px;color:#7a8460;line-height:1.6;margin:10px 2px}
.kqov{position:fixed;inset:0;z-index:9999;background:rgba(20,40,10,.92);display:flex;align-items:center;justify-content:center;padding:16px}
.kqbox{background:#fffef6;border-radius:22px;max-width:520px;width:100%;max-height:96vh;overflow:auto;padding:18px 16px;text-align:center;color:#24331a;position:relative}
.kqbox h3{margin:0 0 4px;font-size:22px;color:#2c5a14}.kqbox .qr{background:#fff;border:6px solid #3f7d20;border-radius:18px;display:inline-block;padding:10px;margin:10px 0}.kqbox .qr img,.kqbox .qr svg{display:block;width:min(70vw,340px);height:auto;image-rendering:pixelated}
.kqbox p{font-size:14px;line-height:1.7;margin:6px 0}.kqbox .x{position:absolute;right:10px;top:8px;border:none;background:#eee;border-radius:999px;width:36px;height:36px;font-size:18px;cursor:pointer}
.kqbox .row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}.kqbox .row button{border:2px solid #3f7d20;background:#fff;color:#2c5a14;border-radius:12px;padding:8px 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer}.kqbox .row button.on{background:#3f7d20;color:#fff}
.kqbox video{width:100%;border-radius:14px;background:#000;max-height:60vh}.kqbig{font-size:64px;line-height:1.1;margin:6px 0}
.kqin{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0;border:3px solid #e8452c;background:#fff3ee;border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;font-size:28px;color:#33501a;box-shadow:0 3px 0 #b8341f}.kqin span{flex:1;display:grid}.kqin b{font-size:16px}.kqin small{font-size:12px;color:#7a5a50}.kqin.done{border-color:#8cc63f;background:#f3ffd9;box-shadow:none;cursor:default}
@media print{body.kqprint>*:not(.kqov){display:none!important}body.kqprint .kqov{position:static;background:#fff}body.kqprint .kqbox .row,body.kqprint .kqbox .x{display:none}}
`;document.head.appendChild(st);

// =====================================================================
// 📱 受付のQRコード（トレーナー）
// =====================================================================
const rnd=()=>{const a=new Uint8Array(9);crypto.getRandomValues(a);return Array.from(a,b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('')};
async function qrDoc(){const r=db().doc('qrcode/today');const d=await r.get();let x=d.exists?d.data():null;
  if(!x||!x.code||(!x.fixed&&x.date!==qday())){x={code:rnd(),date:qday(),fixed:!!(x&&x.fixed),by:TNm(),t:Date.now()};await r.set(x)}return x}
async function setFixed(f){const x={code:rnd(),date:qday(),fixed:!!f,by:TNm(),t:Date.now()};await db().doc('qrcode/today').set(x);return x}
async function qrImg(text){await loadLib('/lib/qrcode.js',()=>typeof window.qrcode==='function');const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:8,margin:2,scalable:true})}
async function showQR(){if(!isTr()){alert('受付のQRは、トレーナーのアカウントでログインした時に出せます。');return}
  const ov=document.createElement('div');ov.className='kqov';ov.innerHTML='<div class="kqbox"><p>QRコードを用意しています…</p></div>';document.body.appendChild(ov);
  const close=()=>{ov.remove();document.body.classList.remove('kqprint');clearInterval(tm)};let tm=0,cur=null;
  async function draw(x){cur=x;const sk=myStudio(),sn=stName(sk),svg=await qrImg(QR_URL(x.code,sk));
    ov.firstChild.innerHTML=`<button type="button" class="x" aria-label="閉じる">✕</button>
     <div style="font-size:13px;color:#6b7550">333GYM ・ キタエル・クエスト</div><h3>🚪 入室QRコード</h3>
     ${sn?`<div style="font-size:28px;font-weight:900;color:#e8452c;margin:2px 0">📍 ${E(sn)}</div>`:'<div style="font-size:13px;color:#c0392b;font-weight:800">📍 スタジオが選ばれていません（下で選んでください）</div>'}
     <div class="qr">${svg}</div>
     <p><b>スマホのカメラで読みとってね！</b><br>キタエル・クエストにログインしたまま開くと、入室が記録されます（根性＋20）。<br><small>アプリの「📷 QRで入室」からも読めます。</small></p>
     <p style="font-size:12px;color:#7a8460">${x.fixed?'🖨 印刷用：このQRはずっと同じです（作りなおすまで）':`📅 ${jpDay(qday())} 朝6時〜翌朝6時：毎朝6時に新しいQRに変わります`}</p>
     <div class="row"><button type="button" data-m="0" class="${x.fixed?'':'on'}">📅 毎日かわる（タブレット用）</button><button type="button" data-m="1" class="${x.fixed?'on':''}">🖨 ずっと同じ（印刷用）</button><button type="button" data-p>🖨 印刷する</button></div>
     <div class="row"><span style="font-size:12.5px;color:#6b7550;align-self:center">📍 このタブレットのスタジオ：</span>${STUDIOS.map(a=>`<button type="button" data-s="${a[0]}" class="${a[0]===sk?'on':''}">${E(stShort(a[1]))}</button>`).join('')}</div>
     <p style="font-size:11.5px;color:#7a8460;margin-top:10px">スタジオは、タブレットごとに1回選べば覚えています。QRの中にスタジオが入るので、入室の記録に「どのスタジオに来たか」が残ります。<br>「毎日かわる」は、受付のタブレットにこの画面を出しておく使い方です（毎朝6時に新しくなるので、家から入室できなくて安心）。<br>「ずっと同じ」は紙に印刷して貼る使い方です。印刷したQRを無効にしたい時は、もう一度「ずっと同じ」を押すと新しいQRになります。</p>`;
    ov.querySelector('.x').onclick=close;
    ov.querySelectorAll('[data-m]').forEach(b=>b.onclick=async()=>{const f=b.dataset.m==='1';if(f&&!(cur&&cur.fixed)&&!confirm('印刷用のQR（ずっと同じ）にしますか？\n今までのQRは使えなくなります。'))return;if(f&&cur&&cur.fixed&&!confirm('新しい印刷用QRを作りなおしますか？\n前に印刷したQRは使えなくなります。'))return;try{draw(await setFixed(f))}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}});
    ov.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('kq-qr-studio',b.dataset.s)}catch(e){}draw(cur)});
    ov.querySelector('[data-p]').onclick=()=>{document.body.classList.add('kqprint');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('kqprint'),500)},100)}}
  try{await draw(await qrDoc())}catch(e){ov.firstChild.innerHTML=`<button type="button" class="x">✕</button><p>QRコードを出せませんでした。<br><small>［${E(e.code||e.message||e)}］${e.code==='permission-denied'?'Firestoreのルール（qrcode）の貼りかえが必要です。':'通信を確認して、もう一度ためしてください。'}</small></p>`;ov.querySelector('.x').onclick=close;return}
  // 毎日かわるモード：日付が変わったら自動で新しいQRに
  tm=setInterval(async()=>{if(!document.body.contains(ov)){clearInterval(tm);return}if(cur&&!cur.fixed&&cur.date!==qday()){try{await draw(await qrDoc())}catch(e){}}},60000)}

// ---------- 💻 オンライン（Zoom）参加の合言葉 v201 ----------
// トレーナーがZoomの画面共有でこの画面を見せる → ゲストはスマホでQRを読むか、アプリに合言葉（6文字）を入れる。
// Firestore qrcode/online {code,t,by}：開いた時に4時間より古ければ新しくする（ルールで4時間だけ有効）
const ONLINE_H=4;
const rnd6=()=>{const a=new Uint8Array(6);crypto.getRandomValues(a);return Array.from(a,b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('')};
const showCode=c=>String(c).toUpperCase().replace(/^(...)(...)$/,'$1-$2');
const normCode=c=>String(c||'').toLowerCase().replace(/[^a-z0-9]/g,'');
async function onDoc(renew){const r=db().doc('qrcode/online');let x=null;if(!renew){const d=await r.get();x=d.exists?d.data():null}
  if(!x||!x.code||Date.now()-(x.t||0)>(ONLINE_H-0.5)*36e5){x={code:rnd6(),t:Date.now(),by:TNm()};await r.set(x)}return x}
async function showOnline(){if(!isTr()){alert('オンライン参加の合言葉は、トレーナーのアカウントでログインした時に出せます。');return}
  const ov=document.createElement('div');ov.className='kqov';ov.innerHTML='<div class="kqbox"><p>合言葉を用意しています…</p></div>';document.body.appendChild(ov);const close=()=>ov.remove();
  async function draw(x){const svg=await qrImg(QR_URL(x.code)+'&o=1'),until=new Date((x.t||Date.now())+ONLINE_H*36e5);
    ov.firstChild.innerHTML=`<button type="button" class="x" aria-label="閉じる">✕</button>
     <div style="font-size:13px;color:#6b7550">333GYM ・ キタエル・クエスト</div><h3>💻 オンライン参加</h3>
     <div class="qr" style="border-color:#2f8fb0">${svg}</div>
     <p style="margin:2px 0">合言葉</p><div style="font-size:42px;font-weight:900;letter-spacing:6px;color:#2f8fb0;line-height:1.1">${E(showCode(x.code))}</div>
     <p><b>スマホのカメラでQRを読むか、<br>アプリの「💻 オンラインで参加」に合言葉を入れてね！</b><br><small>参加が記録されます（根性＋20）</small></p>
     <p style="font-size:12px;color:#7a8460">⏰ ${hmOf(until.getTime())} まで使えます（${ONLINE_H}時間）</p>
     <div class="row"><button type="button" data-new>🔄 新しい合言葉にする</button></div>
     <p style="font-size:11.5px;color:#7a8460;margin-top:10px">Zoom・LINEのビデオ通話の<b>画面共有</b>で見せるか、LINE電話なら合言葉を読み上げてください。<br>トレーニング・レッスンが終わったら閉じてOK。合言葉は${ONLINE_H}時間で使えなくなります。</p>`;
    ov.querySelector('.x').onclick=close;ov.querySelector('[data-new]').onclick=async()=>{if(!confirm('新しい合言葉にしますか？\n今の合言葉は使えなくなります。'))return;try{draw(await onDoc(true))}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}
  try{await draw(await onDoc(false))}catch(e){ov.firstChild.innerHTML=`<button type="button" class="x">✕</button><p>合言葉を出せませんでした。<br><small>［${E(e.code||e.message||e)}］${e.code==='permission-denied'?'Firestoreのルールの貼りかえが必要です。':'通信を確認して、もう一度ためしてください。'}</small></p>`;ov.querySelector('.x').onclick=close}}

// =====================================================================
// 📋 今日の予定ボード（トレーナー）
// =====================================================================
const BD={bk:[],ci:[],gs:[],stats:{},meals:{},body:{},kk:[],lg:{},tk:[],gev:[],gmap:{},at:0,err:'',busy:0,f:'all'};
// 2026-12-03 MITSUさん「佐々木美香のGoogleと連携ができてない」：予約をGoogleカレンダーだけで管理しているトレーナーの予定も、今日の予定ボードに出す
//   予定表の今日の予定（shifts kind:'task'、取り込んだGoogleの予定も）＋ まだ取り込んでいない今日のGoogleカレンダーの予定（司令塔がトレーナーかを確かめてから返す。キタエルには保存しない）
const GCAL_API='https://line-shireitou.goal0531.workers.dev/api/kq/cal/events';
async function loadBoard(force){if(!isTr()||BD.busy)return;if(!force&&(kqFresh('board')||Date.now()-BD.at<60000))return;BD.busy=1;BD.err='';const td=today();
  const safe=async(f,label)=>{try{return await f()}catch(e){console.warn(label,e);BD.err=BD.err||`${label}：${e.code||e.message||e}`;return null}};
  await Promise.all([
   safe(async()=>{const q=await db().collection('bookings').where('date','==',td).get();const a=[];q.forEach(d=>a.push(Object.assign({id:d.id},d.data())));BD.bk=a.filter(r=>r.st!=='tori')},'予約'),
   safe(async()=>{const q=await db().collection('checkins').where('date','==',td).get();const a=[];q.forEach(d=>a.push(Object.assign({id:d.id},d.data())));BD.ci=a},'入室'),
   safe(async()=>{const q=await kqCol('guests');const a=[];q.forEach(d=>a.push(Object.assign({id:d.id},d.data())));BD.gs=a;window.KQ_COACH=window.KQ_COACH||{};a.forEach(g=>{if(g.coach)KQ_COACH[nz(g.name)]=g.coach})},'担当ゲスト'),
   safe(async()=>{const q=await kqCol('stats');const o={};q.forEach(d=>o[d.id]=d.data());BD.stats=o},'成長カルテ'),
   safe(async()=>{const from=dkey(Date.now()-6*864e5);const q=await db().collection('meals').where('d','>=',from).get();const o={};q.forEach(d=>{const x=d.data();if(!x.uid)return;(o[x.uid]=o[x.uid]||[]).push(x)});BD.meals=o},'カロリー美人'),
   safe(async()=>{const from=dkey(Date.now()-120*864e5);const q=await db().collection('body').where('d','>=',from).get();const o={};q.forEach(d=>{const x=d.data();const k=x.uid||(x.gid?'r:'+x.gid:'n:'+nz(x.gname));(o[k]=o[k]||[]).push(x)});BD.body=o},'からだ美人'),
   safe(async()=>{const q=await db().collection('shifts').where('date','==',td).get();const a=[];q.forEach(d=>{const x=d.data();if(x.kind==='task')a.push(Object.assign({id:d.id},x))});BD.tk=a},'予定表'),
   safe(async()=>{if(window.kqGMapAll){BD.gmap=await window.kqGMapAll();return}const d=await db().collection('shifts').doc('_gname').get();BD.gmap=(d.exists&&d.data().map)||{}},'ゲストの名前あわせ'),
   (async()=>{try{const r=await fetch(GCAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fb_token:await AUTH.user.getIdToken(),from:td,to:td})});const j=await r.json().catch(()=>({}));BD.gev=j.ok&&Array.isArray(j.items)?j.items.filter(g=>g.date===td):[];BD.gevErr=j.failed&&j.failed.length?j.failed.join('、'):(j.ok?'':(j.error==='quota'?'読み込みの上限（17時ごろに戻ります）':'読めませんでした'))}catch(e){console.warn('Googleカレンダー',e);BD.gev=[];BD.gevErr='通信できませんでした'}})(),
   (window.kgMe&&kgMe())?safe(async()=>{const q=await kqCol('kango');const a=[];q.forEach(d=>a.push(d.data()));BD.kk=a},'看護記録'):null
  ]);
  BD.at=Date.now();BD.busy=0;kqMark('board');
  // 🔐 記録簿：自分が担当のゲストだけ（ルールで担当だけ読める）
  const mine=rows().filter(r=>r.coach===TNm()&&r.g);BD.lg={};
  await Promise.all(mine.map(r=>safe(async()=>{const q=await db().collection('ledger').where('gid','==',r.g.id).get();let L=null;q.forEach(d=>{const x=d.data();if(!L||x.t>L.t)L=x});if(L)BD.lg[r.g.id]=L},'記録簿')));
}
function guestOf(name){const k=nz(name);return BD.gs.find(g=>nz(g.name)===k)||null}
function localOf(name){const k=nz(name);return (S.members||[]).find(m=>!m.tr&&nz(m.name)===k)||null}
function statsOf(uid,name){if(uid&&BD.stats[uid])return BD.stats[uid];const k=nz(name);for(const id in BD.stats){if(nz(BD.stats[id].name)===k)return Object.assign({uid:id},BD.stats[id])}return null}
// 今日の行：予約（時間順）＋予約なしで入室した人
function rows(){const out=[],seen=new Set();
  BD.bk.slice().sort((a,b)=>String(a.time).localeCompare(String(b.time),undefined,{numeric:true})).forEach(b=>{const key=b.uid||('n:'+nz(b.gname));seen.add(key);seen.add('n:'+nz(b.gname));
    out.push({key,uid:b.uid||'',name:b.gname||'',b,coach:b.tr||'',g:guestOf(b.gname),ci:BD.ci.find(c=>(b.uid&&c.uid===b.uid)||c.bid===b.id)||null})});
  BD.ci.slice().sort((a,b)=>a.t-b.t).forEach(c=>{const key=c.uid||('n:'+nz(c.name));if(seen.has(key)||seen.has('n:'+nz(c.name)))return;seen.add(key);const g=guestOf(c.name);out.push({key,uid:c.uid||'',name:c.name||'',b:null,coach:(g&&g.coach)||'',g,ci:c})});
  // この端末の🚪今日の入室（お試し・端末内の会員）
  const vk=typeof ymd==='function'?ymd(new Date()):'';(S.members||[]).filter(m=>!m.tr&&!m.left&&(m.visits||[]).includes(vk)).forEach(m=>{const key='n:'+nz(m.name);if(seen.has(key))return;seen.add(key);const a=(m.inAt||{})[vk];
    out.push({key,uid:'',name:m.name,b:null,coach:(window.coachOf&&coachOf(m))||'',g:guestOf(m.name),ci:{t:(a&&a.t)||Date.now(),via:'local',by:(a&&a.by)||''},local:true})});
  out.forEach(r=>{if(!r.coach&&r.g&&r.g.coach)r.coach=r.g.coach});return out}
function detail(r){const L=[],s=statsOf(r.uid,r.name),lm=localOf(r.name);
  // 前回の記録
  const lg=s&&(s.logs||[]).filter(x=>x&&x.text&&!x.by).sort((a,b)=>b.t-a.t);
  const last=lg&&lg.find(x=>dkey(x.t)!==today())||(lg&&lg[0]);
  L.push(['📝',last?`<b>前回の記録</b> <small>${ago(last.t)}</small><br>${E(String(last.text).replace(/\s+/g,' ').slice(0,90))}`:'<span class="none">前回の記録：まだありません（ゲストがログインしてアプリを開くと出ます）</span>']);
  // 宿題（この端末で出した宿題）と花マル
  const hw=lm?(lm.homework||[]).filter(h=>h.status!=='stamped'):[];
  const hana=s&&(s.hana||[]).slice().sort((a,b)=>b.t-a.t)[0];
  if(hw.length)L.push(['📚',`<b>宿題</b> ${hw.slice(-2).map(h=>`${h.status==='done'?'⏳<small>完了報告あり・花マル待ち</small>':'📝'} ${E(String(h.text||'').split('\n')[0].slice(0,50))}${h.tn?` <small>（${E(h.tn)}）</small>`:''}`).join('<br>')}`]);
  else L.push(['📚','<span class="none">宿題：出ているものはありません</span>']);
  if(hana)L.push(['🌸',`<b>最後の花マル</b> <small>${ago(hana.t)}・${E(hana.by||'')}</small> ${E(String(hana.text||'').split('\n')[0].slice(0,40))}`]);
  // 🩺 体調（健康管理室の團野さんだけ）
  if(window.kgMe&&kgMe()){const k=nz(r.name),kr=BD.kk.filter(x=>(r.uid&&x.mid==='u:'+r.uid)||nz(x.mname)===k).sort((a,b)=>(b.t||0)-(a.t||0))[0];
    const CD={5:'😄とても良い',4:'🙂良い',3:'😐ふつう',2:'😣わるい',1:'🤒とてもわるい'};
    L.push(['🩺',kr?`<span class="kk"><b>体調</b> <small>${E(kr.date||ago(kr.t))}</small> ${E(CD[kr.cond]||'')}${kr.bp?` 血圧 ${E(kr.bp)}`:''}${kr.note?`<br>申し送り：${E(String(kr.note).slice(0,80))}`:''}</span>`:'<span class="none">体調：看護記録はまだありません</span>'])}
  // 🔐 記録簿（担当だけ）
  const lgr=r.g&&BD.lg[r.g.id];if(lgr)L.push(['🔐',`<span class="lg"><b>記録簿</b> <small>${ago(lgr.t)}・${E(lgr.tn||'')}</small><br>${E(String(lgr.text||'').slice(0,90))}</span>`]);
  // 💖 カロリー美人（この7日）
  const ms=r.uid&&BD.meals[r.uid]||(s&&s.uid&&BD.meals[s.uid])||null;
  if(ms&&ms.length){const days=new Set(ms.map(x=>x.d)).size,kc=ms.reduce((a,x)=>a+(x.kcal||0),0),veg=ms.reduce((a,x)=>a+(x.veg||0),0),lastM=ms.slice().sort((a,b)=>(b.t||0)-(a.t||0))[0];
    L.push(['💖',`<b>カロリー美人</b> <small>この7日で${days}日・${ms.length}回記録</small><br>1日平均 約${Math.round(kc/Math.max(1,days))}kcal・野菜 ${Math.round(veg/Math.max(1,days)*10)/10}皿${lastM&&(lastM.items||[]).length?`<br><small>最新：${E((lastM.items||[]).map(i=>i.n).slice(0,4).join('・'))}</small>`:''}`])}
  else L.push(['💖','<span class="none">カロリー美人：この7日の記録なし</span>']);
  // 💗 からだ美人（最新の測定と前回との差）
  const bl=(r.uid&&BD.body[r.uid])||(r.g&&BD.body['r:'+r.g.id])||BD.body['n:'+nz(r.name)]||(s&&s.uid&&BD.body[s.uid])||null;
  if(bl&&bl.length){const L2=bl.slice().sort((a,b)=>String(a.d).localeCompare(String(b.d))||(a.t||0)-(b.t||0)),last=L2[L2.length-1],MK=[['kg','体重','kg'],['fat','体脂肪率','%'],['waist','ウエスト','cm']];
    const prevOf=k=>{for(let i=L2.length-2;i>=0;i--){const v=(L2[i].v||{})[k];if(v!=null)return v}return null};
    const parts=MK.filter(x=>(last.v||{})[x[0]]!=null).map(x=>{const v=last.v[x[0]],p=prevOf(x[0]),d=p==null?null:Math.round((v-p)*10)/10;return `${x[1]} ${v}${x[2]}${d?` <small>(${d>0?'+':''}${d})</small>`:''}`});
    L.push(['💗',`<b>からだ美人</b> <small>${E(String(last.d||'').slice(5).replace('-','/'))} の測定</small><br>${parts.join('・')||'測定あり'}`])}
  else L.push(['💗','<span class="none">からだ美人：測定の記録なし</span>']);
  // 📹 フォーム美人（最新）
  const fm=s&&(s.forms||[]).slice().sort((a,b)=>b.t-a.t)[0];
  if(fm){const RK=[['たね','🌰',0],['ふたば','🌱',60],['わかば','🌿',70],['つぼみ','🌷',80],['はな','🌸',90]],sc=fm.self!=null?fm.self:fm.bal,ri=sc==null?-1:RK.reduce((a,x,i)=>sc>=x[2]?i:a,0);
    L.push(['📹',`<b>フォーム美人</b> <small>${ago(fm.t)}</small> ${E(fm.ex||'')}${sc!=null?` ${Math.round(sc)}点`:''}${ri>=0?` ${RK[ri][1]}${RK[ri][0]}`:''}`])}
  // 🏆 今月がんばりました式典の賞状（hana.js → stats.awards。読みこみは増やさない）
  const aw=s&&Array.isArray(s.awards)?s.awards:[];if(aw.length){const la=aw.slice().sort((a,b)=>String(b.d).localeCompare(String(a.d)))[0];L.push(['🏆',`<b>がんばりました式典の賞状</b> ${aw.length}枚 <small>最新 ${E(String(la.d||'').replace(/-/g,'/'))}</small>`])}
  return L}
function sched(){const td=today(),out=[],gids=new Set(BD.tk.map(t=>t.gid).filter(Boolean)),used=new Set();const tm=t=>{const m=String(t||'').match(/(\d+):(\d+)/);return m?(+m[1])*60+(+m[2]):-1};
  const gA=t=>window.kqGApply?window.kqGApply(t,BD.gmap||{}):t;
  BD.bk.forEach(b=>used.add(nz(b.tr)+'|'+tm(b.time)));
  BD.tk.forEach(t=>{if(['cxl','fu'].includes(t.mk))return;used.add(nz(t.name)+'|'+tm(t.s));out.push({n:t.name,s:t.s||'',e:t.e||'',text:gA(t.text||t.memo||'予定'),pl:t.pl||'',allDay:!t.s})});
  BD.gev.forEach(g=>{if(gids.has(g.id+':'+g.date))return;const k=nz(g.n)+'|'+(g.allDay?-1:tm(g.s));if(!g.allDay&&used.has(k))return;used.add(k);out.push({n:g.n,s:g.allDay?'':g.s,e:g.allDay?'':g.e,text:gA(g.text),pl:'',allDay:!!g.allDay,g:1})});
  return out.sort((a,b)=>(a.allDay?-1:tm(a.s))-(b.allDay?-1:tm(b.s))||String(a.n).localeCompare(String(b.n),'ja'))}
function schedBox(){if(!isTr())return '';const me0=TNm(),all=sched(),L=BD.f==='mine'?all.filter(i=>nz(i.n)===nz(me0)):all;
  return `<div class="kdc" style="border-color:#4a6a8a"><div class="kdh"><div class="kdn"><b>📅 今日のスケジュール（${BD.f==='mine'?'わたし':'みんな'}・${L.length}件）</b><div class="kdm">予定表と、社員それぞれのGoogleカレンダーの今日の予定（📅＝Googleカレンダー、見るだけ）</div></div></div>
   ${L.length?`<ul class="kdl">${L.map(i=>`<li><i>${i.g?'📅':'🗓'}</i><span><b>${i.allDay?'終日':E(i.s)+(i.e?'〜'+E(i.e):'')}</b>　${E(i.text)}${i.pl?'　'+E(i.pl):''}${BD.f==='mine'?'':`<br><small>${E(i.n||'')}</small>`}</span></li>`).join('')}</ul>`:'<div class="kdempty" style="margin:6px 0">今日の予定はありません</div>'}
   ${BD.gevErr?`<p class="kdnote" style="color:#a8321c">📅 Googleカレンダー：${E(BD.gevErr)}${/上限|読めません|通信/.test(BD.gevErr)?'':'さんのカレンダーが読めませんでした（係への共有を確かめてください）'}</p>`:''}</div>`}
function drawBoard(){const v=document.getElementById('view');if(!v)return;const td=today();
  let R=rows();const me0=TNm();if(BD.f==='mine')R=R.filter(r=>r.coach===me0);
  const all=rows(),nIn=all.filter(r=>r.ci).length;
  v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="kd">
   <h2>📋 今日の予定ボード</h2><div class="kdsub">${jpDay(td)}　今日のゲストと、トレーニング・レッスンの前に見ておきたいこと</div>
   <div class="kdsum"><div><b>${BD.bk.length}</b>今日の予約</div><div><b>${nIn}</b>入室した人</div><div><b>${all.filter(r=>r.b&&!r.ci&&r.b.st!=='fu').length}</b>まだ来ていない</div></div>
   <div class="kdbar"><button type="button" data-f="all" class="${BD.f==='all'?'on':''}">みんな（${all.length}）</button><button type="button" data-f="mine" class="${BD.f==='mine'?'on':''}">⭐ わたしの担当（${all.filter(r=>r.coach===me0).length}）</button><button type="button" id="kdre">🔄 更新</button><button type="button" class="kdqr" id="kdqr">📱 受付の入室QR</button><button type="button" class="kdqr" id="kdon" style="background:#2f8fb0;border-color:#2f8fb0">💻 オンライン参加の合言葉</button></div>
   ${!isTr()?'<div class="kdempty">📋 予定ボードは、トレーナーのアカウントでログインすると、予約と入室がそろって表示されます。<br>（いまはこの端末の「🚪今日の入室」だけを表示しています）</div>':''}
   ${BD.err?`<div class="kdnote">⚠ 一部読みこめませんでした（${E(BD.err)}）。Firestoreのルールの貼りかえが必要かもしれません。</div>`:''}
   ${R.length?R.map(r=>{const b=r.b,sl=b&&ST_L[b.st]||null,ci=r.ci,mine=r.coach&&r.coach===me0;
     return `<div class="kdc${ci?' in':''}${mine?' mine':''}">
      <div class="kdh">${b?`<div class="kdt">${E(b.time)}<small>〜${E(addMin(b.time,b.min))}</small></div>`:`<div class="kdt walk"${ci&&ci.via==='online'?' style="background:#2f8fb0"':''}>${ci?hmOf(ci.t):''}<small>${ci&&ci.via==='online'?'💻オンライン':'予約なし'}</small></div>`}
       <div class="kdn"><b>${E(r.name)}さん</b>${sl?`<span class="kdbadge" style="background:${sl[2]}">${sl[0]}</span>`:''}
        <div class="kdm">${!b&&ci&&ci.studio?`📍 ${E(ci.studio)}<br>`:''}${b&&ci&&ci.studio&&ci.studio!==b.studio?`<span style="color:#c0392b;font-weight:800">📍 ${E(ci.studio)}で入室（予約は${E(b.studio||'')}）</span><br>`:''}${b?`${ONL(b.studio)?'💻 ':''}${E(b.studio||'')}・${E(b.prog||'')}（${KIND(b.prog)}）${b.min?`・${b.min}分`:''}<br>`:''}担当：<b>${E(r.coach||'未設定')}</b>${mine?' ⭐':''}${b&&b.memo?`<br>📌 ${E(String(b.memo).slice(0,60))}`:''}</div></div>
       <div class="kdin">${ci?`<span class="ok">✅ ${hmOf(ci.t)} ${ci.via==='online'||(b&&ONL(b.studio))?'参加':'入室'}</span><small style="font-size:11px;color:#7a8460">${ci.via==='online'?'💻オンライン':ci.via==='qr'?'📱QRで'+(ci.studio?'・'+E(stShort(ci.studio)):''):ci.via==='local'?'🚪この端末':`🚪${E(ci.by||'トレーナー')}`}</small>`:(b&&r.uid&&isTr()?`<button type="button" data-kin="${E(b.id)}">${ONL(b.studio)?'参加':'入室'}</button>`:'')}</div></div>
      <ul class="kdl">${detail(r).map(x=>`<li><i>${x[0]}</i><span>${x[1]}</span></li>`).join('')}</ul></div>`}).join('')
    :`<div class="kdempty">${BD.f==='mine'?'今日の担当ゲストの予約・入室はまだありません。':'今日の予約・入室はまだありません。<br>トレーニング予約が入るか、ゲストが入室すると、ここに並びます。'}</div>`}
   ${schedBox()}
   <p class="kdnote">・予約は「📅トレーニング予約」、入室は「📱QR」または「入室」ボタンの記録です。1分ごとに自動で更新します。<br>・🔐記録簿は担当トレーナーだけ、🩺体調は健康管理室（團野さん）だけに表示されます。<br>・宿題は、この端末で出した宿題が表示されます。</p></div>`;
  v.querySelector('#subback').onclick=()=>{tab='guild';render();window.scrollTo(0,0)};
  v.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{BD.f=b.dataset.f;drawBoard()});
  v.querySelector('#kdre').onclick=async()=>{await loadBoard(1);drawBoard();sayT('🔄 更新しました')};
  v.querySelector('#kdqr').onclick=showQR;v.querySelector('#kdon').onclick=showOnline;
  v.querySelectorAll('[data-kin]').forEach(bt=>bt.onclick=async()=>{const b=BD.bk.find(x=>x.id===bt.dataset.kin);if(!b)return;bt.disabled=true;
    try{const t=Date.now();await db().doc(`checkins/${td}_${b.uid}`).set({uid:b.uid,name:b.gname||'',date:td,t,via:'tr',by:TNm(),bid:b.id});
      if(['kaku','gok','kari','hen'].includes(b.st))await db().doc('bookings/'+b.id).update({st:'rai',inAt:t,inBy:TNm()}).catch(e=>console.warn(e));
      const lm=localOf(b.gname);if(lm&&!(lm.visits||[]).includes(ymd(new Date()))&&typeof doCheckin==='function'){const sc=S.current;doCheckin(lm);S.current=sc;save()}
      sayT(ONL(b.studio)?`💻 ${b.gname}さん オンライン参加を記録しました`:`🚪 ${b.gname}さん 入室しました`)}catch(e){alert('入室を記録できませんでした：'+(e.code||e.message||e));bt.disabled=false;return}
    await loadBoard(1);drawBoard()})}
let bdTimer=0;
function openBoard(){tab='kqday';render();window.scrollTo(0,0)}
window.KQ_BOARD={open:openBoard,qr:showQR,online:showOnline,
  // v204 🔊 音声だけモード用：今日の行と「前に見ておきたいこと」を文字で返す
  data:async force=>{await loadBoard(force);const tx=h=>String(h||'').replace(/<br\s*\/?>/g,'。').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
    return rows().map(r=>({key:r.key,uid:r.uid,name:r.name,coach:r.coach,b:r.b,ci:r.ci,local:!!r.local,lines:detail(r).map(x=>tx(x[1])).filter(Boolean)}))}};
// 管理タブの一番上に入口
function placeGo(){if(!ADMIN||tab!=='guild')return;const v=document.getElementById('view');if(!v||document.getElementById('kdgo'))return;
  const b=document.createElement('button');b.type='button';b.id='kdgo';b.className='kdgo';
  const n=isTr()&&BD.at?rows().length:null;
  b.innerHTML=`📋<span><b>今日の予定ボード${n!=null?`（${n}人）`:''}</b><small>今日のゲスト・担当・前回の記録・宿題・カロリー美人/フォーム美人/からだ美人・📱入室QR・💻オンライン参加</small></span><i>›</i>`;
  b.onclick=openBoard;v.insertBefore(b,v.firstChild)}

// =====================================================================
// 📱 ゲスト：QRで入室
// =====================================================================
const QRIN=/^\/in\/?$/.test(location.pathname);
let pend=null;try{const q=new URLSearchParams(location.search);pend=q.get('c')?(q.get('o')?'o:':'')+q.get('c')+(q.get('s')?'|'+q.get('s'):''):null;if(pend)sessionStorage.setItem('kq-qrin',pend);else pend=sessionStorage.getItem('kq-qrin')}catch(e){}
const clean=()=>{try{if(/^\/in\/?$/.test(location.pathname))history.replaceState(null,'','/')}catch(e){}};
function localIn(m){return !!m&&typeof ymd==='function'&&(m.visits||[]).includes(ymd(new Date()))}
function celebrate(name,already,on,sn){const ov=document.createElement('div');ov.className='kqov';
  ov.innerHTML=`<div class="kqbox"><div class="kqbig">${already?'✅':on?'💻✨':'🚪✨'}</div><h3>${already?'今日はもう記録ずみです':on?'オンラインで参加しました！':'入室しました！'}</h3>
   <p>${E(name||'')}さん、${already?'今日も来てくれてありがとう！':on?'おうちからの参加、ありがとう！<br><b>根性＋20</b>':`ようこそ333GYM${sn?' '+E(sn):''}へ！<br><b>根性＋20</b>`}</p><p style="font-size:13px;color:#6b7550">相棒たちが待ってたよ。今日もいっしょに鍛えよう 🥕🫑🧅</p>
   <div class="row"><button type="button" class="on">はじめる</button></div></div>`;
  document.body.appendChild(ov);ov.querySelector('button').onclick=()=>{ov.remove();try{tab='hero';render()}catch(e){}}}
async function doQrIn(code,on,sk){const sn=on?'':stName(sk);const m=me();if(!m)return false;const td=today(),uid=AUTH.user.uid,ref=db().doc(`checkins/${td}_${uid}`);
  try{const d=await ref.get();if(d.exists){applyLocal(m);celebrate(m.name,true,on);return true}}catch(e){}
  const rec={uid,name:m.name||AUTH.name||'',date:td,t:Date.now(),via:on?'online':'qr',code:on?normCode(code):String(code)};
  try{try{await ref.set(sn?Object.assign({studio:sn},rec):rec)}
    catch(e1){if(!(sn&&e1.code==='permission-denied'))throw e1;console.warn('checkin studio（ルール未対応？）',e1);await ref.set(rec)}/* ルールが studio を許していない時は、今まで通りスタジオなしで記録 */
    applyLocal(m,1,on);celebrate(m.name,false,on,sn);return true}
  catch(e){console.warn('checkin',e);alert(e.code==='permission-denied'?(on?'この合言葉は使えません。\nトレーナーが見せた・伝えた合言葉を、もう一度たしかめてください。':'このQRコードは使えません。\n受付の新しいQRコードを読みとってください。（QRは毎日かわります）'):'入室を記録できませんでした：'+(e.code||e.message||e))}}
function applyLocal(m,toastIt,on){window.KQ_IN_OK=today();if(localIn(m))return;if(typeof doCheckin!=='function')return;window._kqApplyIn=1;try{doCheckin(m)}finally{window._kqApplyIn=0}try{save();render()}catch(e){}if(toastIt)sayT(on?'💻 オンラインで参加しました　根性+20':'🚪 入室しました　根性+20')}
// トレーナーが入室を押した時も、ゲストのアプリに反映
let syncedDay='';async function syncIn(){if(!isGuest())return;const m=me();if(!m||m.tr)return;const td=today();if(syncedDay===td)return;
  try{const d=await db().doc(`checkins/${td}_${AUTH.user.uid}`).get();if(d.exists){syncedDay=td;if(!localIn(m)){const x=d.data()||{};applyLocal(m);sayT(x.via==='online'?'💻 オンライン参加を記録しました　根性+20':x.via==='qr'?'🚪 QRの入室を記録しました　根性+20':`🚪 ${x.by?x.by+'さん（トレーナー）':'トレーナー'}が入室を記録しました　根性+20`)}else window.KQ_IN_OK=td}
    // 2026-12-04 MITSUさん②：入室の記録が無いのに、この端末だけ今日が「来館」になっていたら、来館を外す（同じ端末でトレーナーの操作をした時などの残り）
    else{window.KQ_IN_OK='';if(localIn(m))unIn(m)}}
  // まだ記録が無い日は、ルールで読めない（permission-denied）＝今日の入室の記録は無い。前はここで黙って止まっていた
  catch(e){if(e&&e.code==='permission-denied'){window.KQ_IN_OK='';if(localIn(m))unIn(m)}}}
function unIn(m){const vk=ymd(new Date());m.visits=(m.visits||[]).filter(x=>String(x)!==vk);if(m.inAt)delete m.inAt[vk];if(m.times)delete m.times[vk];try{if(Array.isArray(m.streak))m.streak[(new Date().getDay()+6)%7]=0}catch(e){}try{save();render()}catch(e){}console.warn('入室の記録（checkins）が無いので、今日の来館を外しました')}
window.kqInOk=()=>!!window.KQ_IN_OK&&window.KQ_IN_OK===today();
// 📷 アプリの中でQRを読む
async function scan(){const ov=document.createElement('div');ov.className='kqov';
  ov.innerHTML=`<div class="kqbox"><button type="button" class="x" aria-label="閉じる">✕</button><h3>📷 QRを読む</h3><p>受付の「入室QRコード」か、オンラインの画面に出ているQRをカメラに写してね</p><video playsinline muted></video><p class="msg" style="font-size:12px;color:#7a8460">カメラを起動しています…</p></div>`;
  document.body.appendChild(ov);const vd=ov.querySelector('video'),msg=ov.querySelector('.msg');let stream=null,run=true;
  const stop=()=>{run=false;if(stream)stream.getTracks().forEach(t=>t.stop());ov.remove()};ov.querySelector('.x').onclick=stop;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});vd.srcObject=stream;await vd.play()}catch(e){msg.innerHTML='カメラが使えませんでした。<br>スマホのカメラアプリで受付のQRを読みとっても入室できます。';return}
  let det=null;if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['qr_code']})}catch(e){}}
  if(!det){try{await loadLib('/lib/jsQR.js',()=>typeof window.jsQR==='function')}catch(e){msg.textContent='読みとりの準備ができませんでした。スマホのカメラアプリで読みとってください。';return}}
  msg.textContent='QRコードをさがしています…';const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
  const found=txt=>{let c=null,o=false,sk='';try{const u=new URL(txt);if(/\/in\/?$/.test(u.pathname)){c=u.searchParams.get('c');o=!!u.searchParams.get('o');sk=u.searchParams.get('s')||''}}catch(e){}if(!c){msg.textContent='入室用のQRコードではないようです。受付かオンラインの画面のQRを写してね。';return false}stop();doQrIn(c,o,sk);return true};
  const tick=async()=>{if(!run)return;if(vd.readyState>=2){try{if(det){const r=await det.detect(vd);if(r&&r[0]&&found(r[0].rawValue))return}else{const w=vd.videoWidth,h=vd.videoHeight;if(w){const sc=Math.min(1,640/Math.max(w,h));cv.width=w*sc;cv.height=h*sc;cx.drawImage(vd,0,0,cv.width,cv.height);const r=jsQR(cx.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);if(r&&r.data&&found(r.data))return}}}catch(e){}}setTimeout(tick,250)};tick()}
function placeScan(){if(ADMIN||tab!=='hero'||!isGuest())return;const v=document.getElementById('view');if(!v||document.getElementById('kqin'))return;const m=me();if(!m||m.tr)return;
  const done=localIn(m),b=document.createElement('button');b.type='button';b.id='kqin';b.className='kqin'+(done?' done':'');
  b.innerHTML=done?'✅<span><b>今日は入室ずみ</b><small>今日も来てくれてありがとう！</small></span>':'📷<span><b>QRで入室（スタジオ）</b><small>受付のQRコードを読みとると入室できます（根性＋20）</small></span><i style="font-style:normal">›</i>';
  if(!done)b.onclick=scan;const at=document.getElementById('gyoy');if(at)at.before(b);else v.insertBefore(b,v.firstChild);
  if(!done){const o=document.createElement('button');o.type='button';o.id='kqon';o.className='kqin';o.style.cssText='border-color:#2f8fb0;background:#eef8fc;box-shadow:0 3px 0 #1f6a86;margin-top:-4px';
    o.innerHTML='💻<span><b>オンラインで参加（LINE電話・Zoom）</b><small>トレーナーが見せる・伝える合言葉を入れます（根性＋20）</small></span><i style="font-style:normal">›</i>';o.onclick=codeIn;b.after(o)}}
// 💻 合言葉を入れてオンライン参加
function codeIn(){const ov=document.createElement('div');ov.className='kqov';
  ov.innerHTML=`<div class="kqbox"><button type="button" class="x" aria-label="閉じる">✕</button><div class="kqbig">💻</div><h3>オンラインで参加</h3>
   <p>トレーナーが画面で見せた・伝えた<b>合言葉</b>（6文字）を入れてね</p>
   <input id="kqcode" inputmode="latin" autocomplete="off" autocapitalize="characters" maxlength="9" placeholder="ABC-123" style="font:inherit;font-size:30px;font-weight:900;letter-spacing:5px;text-align:center;width:100%;max-width:260px;border:3px solid #2f8fb0;border-radius:14px;padding:8px;text-transform:uppercase">
   <div class="row"><button type="button" class="on" id="kqgo">参加する</button><button type="button" id="kqsc">📷 QRを読む</button></div>
   <p style="font-size:12px;color:#7a8460">スタジオに来た時は「📷 QRで入室」を使ってね。</p></div>`;
  document.body.appendChild(ov);const close=()=>ov.remove();ov.querySelector('.x').onclick=close;const inp=ov.querySelector('#kqcode');setTimeout(()=>inp.focus(),50);
  const go=async()=>{const c=normCode(inp.value);if(c.length<6){sayT('合言葉は6文字です');return}const bt=ov.querySelector('#kqgo');bt.disabled=true;close();await doQrIn(c,true)};
  ov.querySelector('#kqgo').onclick=go;inp.onkeydown=e=>{if(e.key==='Enter')go()};ov.querySelector('#kqsc').onclick=()=>{close();scan()}}
window.KQ_QRIN={scan,doQrIn,codeIn};
// 🪪 公式LINEの「会員証QR」から開いた時（?scan=1）：ひと押しで受付の入室QRを読む（2026-11-27 MITSUさん）
let wantScan=false;try{wantScan=new URLSearchParams(location.search).get('scan')==='1'}catch(e){}
function scanAsk(){const m=me();if(!m||m.tr)return;if(localIn(m)){sayT('✅ 今日は入室ずみです');return}
  const ov=document.createElement('div');ov.className='kqov';
  ov.innerHTML=`<div class="kqbox"><button type="button" class="x" aria-label="閉じる">✕</button><div class="kqbig">🪪</div><h3>会員証QR</h3><p>受付のタブレットのQRコードを読みとると、<b>入室</b>と<b>根性＋20</b>が1回でできます。</p><div class="row"><button type="button" class="on">📷 QRを読む</button></div></div>`;
  document.body.appendChild(ov);ov.querySelector('.x').onclick=()=>ov.remove();ov.querySelector('.on').onclick=()=>{ov.remove();scan()}}
// ログインを待って、QRの入室を実行
let tries=0;const w=setInterval(()=>{tries++;if(window.AUTH&&AUTH.user&&AUTH.role){clearInterval(w);
   if(pend){const c=pend;pend=null;const fin=()=>{try{sessionStorage.removeItem('kq-qrin')}catch(e){}clean()};
     const [c0,s0]=c.split('|');if(AUTH.role==='member'&&!ADMIN)doQrIn(c0.replace(/^o:/,''),/^o:/.test(c0),s0).then(fin,fin);else if(AUTH.role==='trainer'){fin();alert('これはトレーナーのアカウントです。\nゲストのスマホで読みとると、そのゲストの入室になります。')}else fin()}
   if(wantScan){wantScan=false;try{const u=new URL(location.href);u.searchParams.delete('scan');history.replaceState(null,'',u.pathname+u.search+u.hash)}catch(e){}
     if(AUTH.role==='member'&&!ADMIN&&!pend)scanAsk()}
   syncIn()}
  if(tries>240)clearInterval(w)},500);
setInterval(syncIn,5*60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncedDay='';syncIn()}});

// ---------- つなぐ ----------
const _rk=render;render=function(){if(tab==='kqday'){if(!ADMIN){tab='hero';return _rk.apply(this,arguments)}tab='photo';try{_rk.apply(this,arguments)}catch(e){console.warn(e)}tab='kqday';
   try{drawBoard()}catch(e){console.warn(e)}if(isTr()&&!BD.busy&&!kqFresh('board'))loadBoard().then(()=>{if(tab==='kqday')drawBoard()});return}
  const r=_rk.apply(this,arguments);try{placeGo();placeScan()}catch(e){console.warn(e)}return r};
// 自動の読み直しは時間割（autoup.js）。［🔄 更新］・［🔄 最新にする］はいつでも
kqAuto('board',()=>{if(tab==='kqday'&&isTr()&&!window.kqBusy)loadBoard(1).then(()=>{if(tab==='kqday')drawBoard()})});
// 管理タブの入口に人数を出すため、ログイン後に1回読みこむ
setTimeout(()=>{if(ADMIN&&isTr())loadBoard().then(()=>{const g=document.getElementById('kdgo');if(g){g.remove();placeGo()}})},6000);
try{if(ADMIN&&/[?&]day=1/.test(location.search))tab='kqday'}catch(e){}
render();
})();
