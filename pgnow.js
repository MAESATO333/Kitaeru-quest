// pgnow.js — 2026-11-28 川満さんの依頼（MITSUさん経由）
// ④ スマホでメニューを押しても上の表示が同じで、ページが変わったか分からない
//    → ヘッダーのすぐ下に「📍 いま表示中：○○」の帯を出す。押したページの名前と色に変わり、一瞬だけ光る。
//      画面は動かさない（ルール3）。スクロールで飛ばす仕組みは足さない。
// ① 自分のトレーニングを記録したあと、記録をどこで見られるか分からない
//    → ［記録］ページの見出しのすぐ下に［📒 これまでの記録を見る］（押した所のすぐ下に開く）。
//      記録したあと（冒険者ページにもどった時）は、帯に「✅ 記録しました」と［📒 記録を見る］を出す。
// ⑤ 2026-11-28 MITSUさん「赤丸修正して」：帯だけでは、まだ切り替わったか分からない
//    → 下のメニュー（とマイページボタン）を本人が押した時だけ、そのページの中身の先頭（見出しの帯）まで移動し、
//      見出しの帯を光らせる。本人が押した時の移動なのでルール3に反しない（勝手には動かさない）。冒険者はいちばん上のまま。
// 読みこみなし（端末の中の記録 S.feed を出すだけ）・AIなし・費用0。
(function(){
if(typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ページの名前・ひとこと・色（色は下のメニューと同じ）
const PG={
 hero:['🥕','冒険者','レベル・宿題・お野菜十勇士','#f08a12'],
 log:['✏','記録','トレーニングを記録する','#3f9a3a'],
 feed:['🍻','キタ酒場','今日の顔ぶれ・エール','#e8452c'],
 rank:['🏆','番付','チーム対抗戦・今週のEXP','#2f7d32'],
 boss:['👹','ボス','今週のボス・ダラダラ四天王','#c99a00'],
 guild:['★','管理','トレーナーの管理ページ','#9b2f5e'],
 zukan:['📖','図鑑','進化図鑑','#4f7d2a'],
 mypage:['🏠','マイページ','あなただけのページ・わたしの記録','#2f8fb0'],
 photo:['📷','写真館','写真・動画','#e07b00'],
 board:['📌','掲示板','情報交換','#7a6fb0'],
 blog:['📝','blog','ジムの記事','#9b2f5e'],
 cinema:['🎬','絵本映画館ミドリ座','絵本の映画館','#9b2f5e'],
 news:['📣','ニュース','333GYMのお知らせ','#e8452c'],
 kqday:['📋','今日の受付ボード','今日の予定と入室','#9b2f5e'],
 kqstaff:['👔','スタッフルーム','スケジュール・番付','#9b2f5e'],
 body:['💪','からだ美人','からだの測定・グラフ','#2f8fb0'],
 form:['🪞','フォーム美人','フォームの記録','#2f8fb0'],
 mnote:['💖','カロリー美人','食事の記録','#e07b00'],
 map:['🗺','冒険の地図','ミドリ村のそと','#4f7d2a'],
 book:['📖','冒険の書','今月のまとめ','#4f7d2a'],
 farm:['🌱','畑のなかま','4人の畑','#4f7d2a'],
 matsuri:['🏮','おまつり','イベント','#e8452c']};
function info(){const t=typeof tab!=='undefined'?tab:'hero';if(PG[t])return PG[t];
 const b=document.querySelector(`#tabs [data-t="${t}"] .nl, #tabs2 [data-t2="${t}"] .nl`),h=document.querySelector('#view h2');
 const n=(b&&b.textContent)||(h&&h.textContent.trim().slice(0,20))||'';return ['📍',n,'','#4f7d2a']}
let last='',rec=null;// rec＝さっき記録した内容（記録したあとの案内）
function bar(){const hd=document.querySelector('.app>header');if(!hd)return;let d=document.getElementById('pgnow');
 if(!d){d=document.createElement('div');d.id='pgnow';d.setAttribute('role','status');d.setAttribute('aria-live','polite');hd.insertAdjacentElement('afterend',d)}
 const [ic,n,sub,col]=info();if(!n){d.hidden=true;return}d.hidden=false;d.style.setProperty('--pc',col);
 const showRec=rec&&Date.now()-rec.t<3*60e3&&tab!=='log';
 d.innerHTML=`<div class="pgn1"><span class="pgl">いま表示中</span><b>${E(ic)} ${E(n)}</b>${sub?`<small>${E(sub)}</small>`:''}</div>`+
  (showRec?`<div class="pgrec"><span>✅ 記録しました！ 記録した内容は［記録］ページの「📒 これまでの記録」でいつでも見られます。</span><button type="button" id="pgrecgo">📒 記録を見る</button></div>`:'')+
  '';
 const g=d.querySelector('#pgrecgo');if(g)g.onclick=()=>{rec=null;window.kqRecOpen=1;tab='log';render();window.scrollTo(0,0)};
 const k=tab+'|'+n;if(last&&last!==k){d.classList.remove('pgfl');void d.offsetWidth;d.classList.add('pgfl')}last=k}
// ---- ① ［記録］ページに「📒 これまでの記録」 ----
function recPanel(){if(typeof tab==='undefined'||tab!=='log')return;const v=document.getElementById('view');if(!v||document.getElementById('pgrecs'))return;
 const h=[...v.querySelectorAll('h2')].find(x=>/今日のトレーニングを記録/.test(x.textContent));if(!h)return;
 const m=typeof me==='function'?me():null;if(!m)return;
 const L=((typeof S!=='undefined'&&S.feed)||[]).filter(p=>p&&p.who===m.id&&p.text).sort((a,b)=>(b.t||0)-(a.t||0));
 const ds=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
 const td=new Date();td.setHours(0,0,0,0);const nT=L.filter(p=>(p.t||0)>=td.getTime()).length;
 const det=document.createElement('details');det.id='pgrecs';det.className='pgrecs';if(window.kqRecOpen){det.open=true;window.kqRecOpen=0}
 const row=p=>`<li><small>${ds(p.t)}</small><span>${E(p.adm||p.text)}</span>${p.xp?`<b>+${p.xp}</b>`:''}</li>`;
 det.innerHTML=`<summary>📒 これまでの記録を見る <small>（${L.length}件${nT?`・今日 ${nT}件`:''}）</small></summary>
  <div class="pgrb"><p class="pgrn">${E(m.name)}さんの記録です（新しい順）。記録すると、ここにたまっていきます。</p>
  <ul class="myrec">${L.length?L.slice(0,30).map(row).join(''):'<li class="muted">まだ記録がありません。下で記録すると、ここに出ます。</li>'}</ul>
  ${L.length>30?`<button type="button" class="pgmore" id="pgmore">もっと見る（あと${Math.min(L.length,100)-30}件）</button>`:''}
  ${!ADMIN?'<p class="pgrn">表とグラフ・種類ごとの記録は、下のメニュー［マイページ］の「わたしの記録」にもあります。</p>':''}</div>`;
 h.insertAdjacentElement('afterend',det);
 const mo=det.querySelector('#pgmore');if(mo)mo.onclick=()=>{det.querySelector('ul').innerHTML=L.slice(0,100).map(row).join('');mo.remove()}}
// 記録ページで記録した時だけ覚える（冒険者ページにもどった時の案内用）
if(typeof gain==='function'){const _g=gain;gain=function(m,st,xp,text){try{if(typeof tab!=='undefined'&&tab==='log')rec={t:Date.now(),text:String(text||'')}}catch(e){}return _g.apply(this,arguments)}}
if(typeof vLog==='function'){const _v=vLog;vLog=function(){const r=_v.apply(this,arguments);try{recPanel()}catch(e){console.warn('pgnow',e)}return r}}
// ---- ⑤ メニューを押した時だけ、ページの中身の先頭へ ----
let jump=0;// 1＝本人がメニューを押した直後
// アプリの版（sw.js の CACHE の番号と同じにする）。見出しの右下に小さく出す＝新しい版が届いているか、だれでも見て分かる。
const VER='296';window.KQ_VER=VER;
// アプリに戻った時（30分に1回まで）に、新しい版があるかだけ確かめる（sw.js を1回見るだけ。Firestoreの読みこみは0）。
// 新しい版があれば、前からある仕組み（index.html の controllerchange）で開き直して新しい版になる。
let swChk=0;document.addEventListener('visibilitychange',()=>{if(document.hidden||!('serviceWorker' in navigator)||Date.now()-swChk<30*60e3)return;swChk=Date.now();
 navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})});
// ゲスト画面の冒険者（ホーム）は今まで通りいちばん上（ゲスト側は分かりやすいとMITSUさん確認ずみ）。
// トレーナー画面（/admin）は上にトレーナー用のカードが多いので、冒険者でも見出しへ移る（2026-11-28 MITSUさん）。
const noHead=()=>tab==='hero'&&!(typeof ADMIN!=='undefined'&&ADMIN);
document.addEventListener('click',e=>{if(e.target.closest('#tabs button[data-t], #tabs2 button[data-t2], #myBtn'))jump=Date.now()},true);
function head(){const v=document.getElementById('view');if(!v)return null;let h=document.getElementById('pghead');
 if(!h){h=document.createElement('div');h.id='pghead';h.setAttribute('role','heading');h.setAttribute('aria-level','1')}
 const [ic,n,sub,col]=info();if(!n||noHead()){h.remove();return null}
 h.style.setProperty('--pc',col);
 h.innerHTML=`<div class="pgh1"><b>${E(ic)} ${E(n)}</b>${sub?`<small>${E(sub)}</small>`:''}</div><button type="button" class="pgtop" id="pgtop">▲ 上のお知らせ・検索</button><i class="pgver">版 ${VER}</i>`;
 if(v.firstElementChild!==h)v.prepend(h);
 h.querySelector('#pgtop').onclick=()=>window.scrollTo(0,0);// 押した時だけ上へ
 return h}
let hold=null;// 見出しを先頭に合わせている間の情報
function go(){const t=jump;jump=0;if(!t)return;if(!document.getElementById('pghead')||noHead())return;
 // 2026-11-28 川満さん「トレーナー側から見たら変わっていない」→ 本物のトレーナー画面は、通信簿・連絡・スタッフニュース・
 // 体験ページ・予定などのカードが、読みこみ（数秒〜十数秒）のあとから見出しの上に入る。
 // → 押してから12秒のあいだ、上の高さが変わるたびに見出しを先頭に合わせ直す（見出しは毎回さがし直す＝描き直しにも強い）。
 //   本人が画面にさわる・スクロールしたら、そこですぐやめる（ルール3）。読みこみは増えない。
 if(hold)hold.end();let stop=false;const H={};hold=H;
 const quit=()=>{stop=true;H.end()};
 const evs=['touchstart','wheel','keydown','mousedown'];evs.forEach(ev=>window.addEventListener(ev,quit,{passive:true,capture:true}));
 const to=()=>{if(stop||hold!==H||noHead())return;const h=document.getElementById('pghead');if(!h)return;
  const y=Math.max(0,Math.round(h.getBoundingClientRect().top+window.scrollY-6));if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y)};
 let ro=null;try{ro=new ResizeObserver(()=>to());ro.observe(document.querySelector('.app')||document.body)}catch(e){}
 const tm=[0,60,150,300,600,1000,1600,2500,4000,6000,9000].map(ms=>setTimeout(to,ms));
 const fin=setTimeout(()=>H.end(),12000);
 H.end=()=>{stop=true;evs.forEach(ev=>window.removeEventListener(ev,quit,{capture:true}));try{ro&&ro.disconnect()}catch(e){}tm.forEach(clearTimeout);clearTimeout(fin);if(hold===H)hold=null};
 requestAnimationFrame(to);
 const h=document.getElementById('pghead');h.classList.remove('pgfl');void h.offsetWidth;h.classList.add('pgfl')}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{bar();recPanel();head()}catch(e){console.warn('pgnow',e)}if(jump)setTimeout(()=>{try{go()}catch(e){}},0);return r};
const css=document.createElement('style');css.textContent=`
#pgnow{--pc:#4f7d2a;margin:6px 10px 4px;border-radius:14px;background:#fff;border:3px solid var(--pc);box-shadow:0 2px 0 var(--pc);padding:6px 10px;color:#2f3a1e}
#pgnow[hidden]{display:none}
#pgnow .pgn1{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#pgnow .pgl{font-size:11px;font-weight:900;color:#fff;background:var(--pc);border-radius:999px;padding:2px 8px;flex:none}
#pgnow b{font-size:19px;font-weight:900;color:var(--pc)}#pgnow small{font-size:12px;color:#5b6650;font-weight:700}
#pgnow .pgdown{font-size:12px;font-weight:700;color:#5b6650;margin-top:2px}
#pgnow .pgrec{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;background:#effae6;border-radius:10px;padding:6px 8px;font-size:13px;font-weight:700;color:#2f6b2f}
#pgnow .pgrec span{flex:1 1 200px}#pgnow .pgrec button{border:2px solid #3d8b3d;background:#3d8b3d;color:#fff;border-radius:999px;padding:5px 12px;font-weight:800;font-size:14px}
#pgnow.pgfl{animation:pgfl 1.2s ease-out}
@keyframes pgfl{0%{background:color-mix(in srgb,var(--pc) 35%,#fff)}100%{background:#fff}}
@media (prefers-reduced-motion:reduce){#pgnow.pgfl,#pghead.pgfl{animation:none}}
#pghead{--pc:#4f7d2a;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px;border-radius:14px;background:#fff;border:3px solid var(--pc);border-left-width:10px;padding:8px 10px;color:#2f3a1e;scroll-margin-top:6px}
#pghead .pgh1{flex:1 1 180px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
#pghead b{font-size:22px;font-weight:900;color:var(--pc)}#pghead small{font-size:12.5px;color:#5b6650;font-weight:700}
#pghead .pgtop{flex:none;border:2px solid var(--pc);background:#fff;color:var(--pc);border-radius:999px;padding:4px 10px;font-size:12px;font-weight:800}
#pghead.pgfl{animation:pgfl 1.4s ease-out}
#pghead{position:relative}#pghead .pgver{position:absolute;right:8px;bottom:3px;font-size:10px;font-style:normal;color:#8a937f;font-weight:700}
.pgrecs{margin:0 0 12px;border:2px solid #3f9a3a;border-radius:14px;background:#f6fbf3}
.pgrecs summary{cursor:pointer;font-weight:800;font-size:16px;padding:10px 12px;color:#2f6b2f}.pgrecs summary small{font-weight:700;color:#5b6650}
.pgrecs .pgrb{padding:0 10px 10px}.pgrecs .pgrn{font-size:12px;color:#5b6650;margin:0 2px 6px}
.pgrecs .pgmore{font-size:13px;padding:5px 12px;margin-top:6px}`;
document.head.appendChild(css);
try{bar()}catch(e){}
})();
