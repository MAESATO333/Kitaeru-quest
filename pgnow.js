// pgnow.js — 2026-11-28 川満さんの依頼（MITSUさん経由）
// ④ スマホでメニューを押しても上の表示が同じで、ページが変わったか分からない
//    → ヘッダーのすぐ下に「📍 いま表示中：○○」の帯を出す。押したページの名前と色に変わり、一瞬だけ光る。
//      画面は動かさない（ルール3）。スクロールで飛ばす仕組みは足さない。
// ① 自分のトレーニングを記録したあと、記録をどこで見られるか分からない
//    → ［記録］ページの見出しのすぐ下に［📒 これまでの記録を見る］（押した所のすぐ下に開く）。
//      記録したあと（冒険者ページにもどった時）は、帯に「✅ 記録しました」と［📒 記録を見る］を出す。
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
  (tab!=='hero'&&tab!=='guild'?'<div class="pgdown">▼ このページの中身は、下に続いています</div>':'');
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
const _r=render;render=function(){const r=_r.apply(this,arguments);try{bar();recPanel()}catch(e){console.warn('pgnow',e)}return r};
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
@media (prefers-reduced-motion:reduce){#pgnow.pgfl{animation:none}}
.pgrecs{margin:0 0 12px;border:2px solid #3f9a3a;border-radius:14px;background:#f6fbf3}
.pgrecs summary{cursor:pointer;font-weight:800;font-size:16px;padding:10px 12px;color:#2f6b2f}.pgrecs summary small{font-weight:700;color:#5b6650}
.pgrecs .pgrb{padding:0 10px 10px}.pgrecs .pgrn{font-size:12px;color:#5b6650;margin:0 2px 6px}
.pgrecs .pgmore{font-size:13px;padding:5px 12px;margin-top:6px}`;
document.head.appendChild(css);
try{bar()}catch(e){}
})();
