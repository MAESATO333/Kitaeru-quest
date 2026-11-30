// ===== 🗂 管理ページを分野ごとのボタンにまとめる（2026-11-28 MITSUさん「項目が多すぎて分かりにくい。分野に分けて、そのボタンから入れるように」）=====
// ・管理ページ［★ 管理］のいちばん上に、分野の大きなボタン（7つ＋代表者だけ）を出す。
// ・ボタンを押すと、その分野の項目だけが下に出る。ほかの分野の項目はかくすだけ（中身・権限はそのまま）。
// ・画面は勝手に動かさない（ルール3）：ボタンを押しても、スクロールしない。
// ・検索（kensaku.js）やほかのボタンで、かくれている項目へ移る時は、その分野を自動で開く（scrollIntoView の時だけ）。
// ・軽さ：データの読みこみは増やさない（並べかえ・表示の切りかえだけ）。AIなし・費用0。
// ・項目を足したら、下の ID（id のある項目）か H（見出しの字）に1行足す。足し忘れた項目は「🧩 その他」に出る（消えない）。
(function(){
if(typeof ADMIN==='undefined'||!ADMIN||typeof render!=='function')return;
// [キー, ボタンの名前, ボタンの説明]
const CAT=[
 ['today','📅 今日の仕事','予約・入室・本番の記録・測定'],
 ['mimamori','👥 ゲストの見守り','担当ゲスト・カルテ・こころの天気・健康'],
 ['hw','📝 宿題・ごほうび','宿題の報告・宿題を出す・スタンプ・称号'],
 ['nyukai','🌱 入会・名簿','入会の申しこみ・ゲスト名簿・体験'],
 ['hasshin','📣 情報発信','ニュース・写真館・掲示板・blog・通信簿'],
 ['seicho','🌟 成長（トレーナー）','トレーナー成績・営業練習・番付・チラシ'],
 ['renraku','💌 連絡・スタッフ','メッセージ・スタッフルーム・AI議事録'],
 ['owner','👑 代表者だけ','代表者の設定・トレーナー登録・ゲストの声'],
 ['etc','🧩 その他','まだ分野が決まっていない項目'],
];
// id のある項目 → 分野
const ID={
 kdgo:'today',yoy:'today',mytr:'today',nyu:'today',kqdaiko:'today',bbadm:'today',
 gros:'mimamori',karte:'mimamori',kkadm:'mimamori',kenko:'mimamori',mnadm:'mimamori',okadm:'mimamori',iwcal:'mimamori',gchara:'mimamori',snin:'mimamori',
 kqhw:'hw',hwnotice:'hw',q10adm:'hw',cpan:'hw',tev:'hw',fmentadm:'hw',admintro:'hw',
 rqlist:'nyukai',memp:'nyukai',taiken:'nyukai',acct:'nyukai',
 nwadm:'hasshin',phent:'hasshin',rcpn:'hasshin',staffnews:'hasshin','kqcl-hasshin':'hasshin',
 trbz:'seicho',flyp:'seicho','kqcl-seicho':'seicho',kqsei:'seicho',
 trmsg:'renraku',ksgo:'renraku',kkgo:'renraku',vxadm:'renraku',
 ownp:'owner',ownTrBtn:'owner',ownbox:'owner',rcown:'owner',vocp:'owner',joinsw:'owner',aicap:'owner',
};
// id のない見出し（h2）→ 分野（見出しの字をふくむ）。見出しのすぐ後ろの箱も同じ分野になる
const H=[['宿題','hw'],['おすすめ野菜','hw'],['会員を評価','hw'],['称号','hw'],['クエスト','hw']];
// いつも出すもの（分野に入れない）
const ALWAYS=new Set(['kqpushtop','kqcat','kqtoday','stag']);/* stag＝⚠️ 活動が停滞しています：解決するまでいつも出す（2026-11-28 MITSUさん） */
const ALWAYS_CLS=['kqplz'];
let CUR=null;try{CUR=sessionStorage.getItem('kq-bunya')||null}catch(e){}
const setCur=k=>{CUR=k;try{k?sessionStorage.setItem('kq-bunya',k):sessionStorage.removeItem('kq-bunya')}catch(e){}};
const on=()=>tab==='guild'&&window.AUTH&&AUTH.role==='trainer';
function css(){if(document.getElementById('kqcatcss'))return;const s=document.createElement('style');s.id='kqcatcss';
 s.textContent=`.kqcat-off{display:none!important}#kqcat{overflow-anchor:none}
#kqcat{margin:0 0 12px}#kqcat .kch{font-size:13px;color:#5b6b3a;margin:0 2px 6px;font-weight:700}
#kqcat .kcg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#kqcat .kcb{position:relative;display:grid;gap:2px;text-align:left;border:2px solid #b9dc84;background:#fff;border-radius:16px;padding:12px 12px 10px;font:inherit;color:#24331a;cursor:pointer;box-shadow:0 2px 0 #cfe3a8;min-height:64px}
#kqcat .kcb b{font-size:16px;line-height:1.3}#kqcat .kcb small{font-size:11px;color:#6b7a55;line-height:1.4}
#kqcat .kcb.on{background:#eefbd9;border-color:#6aa82a;box-shadow:0 2px 0 #6aa82a}
#kqcat .kcb.own{border-color:#e6c65a;background:#fffbea;box-shadow:0 2px 0 #ecd98f}#kqcat .kcb.own.on{background:#fff3c4;border-color:#c9a227}
#kqcat .kcb i{position:absolute;top:6px;right:8px;font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 7px;font-size:12px;font-weight:900}
#kqcat .kcbar{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding:8px 12px;background:#eefbd9;border:2px solid #b9dc84;border-radius:14px}
#kqcat .kcbar b{flex:1;font-size:16px;color:#2f5a14}#kqcat .kcbar button{border:2px solid #b9dc84;background:#fff;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;color:#2f5a14;cursor:pointer}
#kqcat .kcnone{margin:10px 2px 0;font-size:13px;color:#6b7a55;line-height:1.7}
.kqbl{display:grid;gap:8px;margin:0 0 12px}.kqbl h2{margin:0}.kqbl a,.kqbl button{display:block;text-align:left;border:2px solid #b9dc84;background:#fff;border-radius:14px;padding:12px;font:inherit;font-size:15px;color:#24331a;text-decoration:none;cursor:pointer}.kqbl small{display:block;font-size:12px;color:#6b7a55;margin-top:2px}
#kqtoday{margin:0 0 12px;background:#fff;border:2px solid #b9dc84;border-radius:16px;padding:8px 10px;box-shadow:0 2px 0 #cfe3a8}
#kqtoday>summary{cursor:pointer;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;padding:4px 2px;color:#2f5a14}#kqtoday>summary b{font-size:17px}#kqtoday>summary small{font-size:12px;color:#6b7a55}
#kqtoday .kqtb{margin-top:6px}#kqtoday .ksall{border-width:1px;border-color:#b9a6c8}#kqtoday .ksall-c{min-height:0}#kqtoday .kqtn{margin:6px 2px;font-size:13px;color:#6b7a55}
#kqtoday .kqtgo{display:block;width:100%;margin-top:8px;text-align:left;border:2px solid #b9dc84;background:#f6fbef;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;color:#2f5a14;cursor:pointer}
#kqsei{margin:0 0 12px;background:#fff;border:2px solid #b9dc84;border-radius:16px;padding:10px;box-shadow:0 2px 0 #cfe3a8;overflow-anchor:none}#kqsei h2{margin:0 0 2px;font-size:18px;color:#2f5a14}#kqsei>p{margin:0 0 8px;font-size:12px;color:#6b7a55;line-height:1.6}
#kqsei h4{margin:14px 2px 6px;font-size:15px;color:#2f5a14}
#kqsei .kqsei-sw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}#kqsei .kqsei-sw button{border:2px solid #b9dc84;background:#fff;border-radius:999px;padding:7px 12px;font:inherit;font-size:14px;color:#2f5a14;cursor:pointer;min-height:38px}#kqsei .kqsei-sw button.on{background:#6aa82a;border-color:#6aa82a;color:#fff;font-weight:800}
#kqsei .kqsei-t{overflow-x:auto}#kqsei table{width:100%;border-collapse:collapse;font-size:14px}#kqsei th{background:#eefbd9;color:#2f5a14;font-size:12px;padding:6px 4px;line-height:1.3;font-weight:800}#kqsei td{border-top:1px solid #e3efd0;padding:6px 4px;text-align:center;vertical-align:middle}#kqsei td b{display:block;font-size:16px}#kqsei td small{display:block;font-size:11px;color:#6b7a55}
#kqsei td.n,#kqsei th:first-child{text-align:left;font-weight:700;white-space:nowrap;width:1%;padding-right:8px}#kqsei td.n small{display:block;font-weight:400}#kqsei tr.me td{background:#fffbea}#kqsei tr.tot td{background:#f6fbef;border-top:2px solid #b9dc84;font-weight:800}
#kqsei .kqsei-skip{margin:8px 0 0;padding:8px 10px;background:#fff6ec;border:2px solid #f3c98a;border-radius:12px;font-size:14px;line-height:1.6}#kqsei .kqsei-skip summary{cursor:pointer;font-weight:800;color:#a85a00;min-height:32px}#kqsei .kqsei-skip ul{margin:6px 0 0;padding-left:18px;font-size:13px}#kqsei .kqsei-skip li{overflow-wrap:anywhere}#kqsei .kqsei-own{margin:8px 0 0;padding:8px 10px;background:#fffbea;border:2px solid #ecd98f;border-radius:12px;font-size:14px;line-height:1.6}#kqsei .kqsei-own small{display:block;font-size:11px;color:#7a6a2a}
#kqsei .kqsei-g{list-style:none;margin:0;padding:0;display:grid;gap:6px}#kqsei .kqsei-g li{display:grid;grid-template-columns:minmax(64px,7.5em) 1fr 7.2em;align-items:center;gap:6px;font-size:13px}#kqsei .kqsei-g .n{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#kqsei .kqsei-g .bw{background:#f1f6e9;border-radius:999px;height:16px;overflow:hidden}#kqsei .kqsei-g .bw i{display:block;height:100%;background:#7cbf3a;border-radius:999px}#kqsei .kqsei-g .v{text-align:right;font-variant-numeric:tabular-nums;color:#2f5a14;font-weight:700;white-space:nowrap}
#kqsei .ksnote{margin:10px 2px 0;font-size:12px;color:#6b7a55;line-height:1.7}#kqsei .kqtn{margin:6px 2px;font-size:13px;color:#6b7a55}
@media (max-width:360px){#kqcat .kcb b{font-size:15px}#kqsei .kqsei-g li{grid-template-columns:5.5em 1fr 6.6em}}`;
 document.head.appendChild(s)}
// 分野の中に入れる「入口」のボタン（すでにある画面へ移るだけ）
function links(v){
 if(!document.getElementById('kqcl-seicho')){const d=document.createElement('section');d.id='kqcl-seicho';d.className='kqbl';
  d.innerHTML=`<h2>🌟 トレーナーの成長</h2>
<a href="${typeof TALK_URL!=='undefined'?TALK_URL:'/talk'}" target="_blank" rel="noopener">🗽 Talkの女神で営業トークの練習 ›<small>営業の練習（ロープレ）はここから。練習した回数の表示は、これから作ります。</small></a>
<button type="button" data-kqcl="act">🏅 今月の活動番付・トレ数番付を見る ›<small>写真館・掲示板・blogの活動EXPと、トレーニングの数。スタッフルーム →［📅 スケジュール］→［📋 全体］の下にあります。</small></button>`;v.insertBefore(d,v.querySelector(':scope>.kqplz'))}
 if(!document.getElementById('kqcl-hasshin')){const d=document.createElement('section');d.id='kqcl-hasshin';d.className='kqbl';
  d.innerHTML=`<h2>📣 配信する場所</h2>
<button type="button" data-kqcl="photo">📷 キタエル写真館をひらく ›<small>トレーナーとして写真・動画を投稿（活動EXP +50）</small></button>
<button type="button" data-kqcl="board">📌 掲示板をひらく ›<small>みんなへの書きこみ（活動EXP +30）</small></button>
<button type="button" data-kqcl="blog">📝 blogをひらく ›<small>記事を書く・SNSに送る（活動EXP +100）</small></button>`;v.insertBefore(d,v.querySelector(':scope>.kqplz'))}}
// 📅 今日のスケジュール（2026-11-28 MITSUさん「トレーナースケジュールは別にして、今日の仕事・ゲスト見守りの上に。まずは今日のスケジュールが見えるように」）
//   スタッフルームが前から読んでいる予約・予定（staff.js の KQ_STAFF.todayBox）をそのまま使う＝読みこみは増やさない。見るだけ。たたむと覚える（localStorage kq-today-off）
function todayCard(v,g){let d=document.getElementById('kqtoday');const api=window.KQ_STAFF&&KQ_STAFF.todayBox;if(!api){if(d)d.remove();return}
 if(!d){d=document.createElement('details');d.id='kqtoday';let off=false;try{off=localStorage.getItem('kq-today-off')==='1'}catch(e){}d.open=!off;
  d.addEventListener('toggle',()=>{try{localStorage.setItem('kq-today-off',d.open?'0':'1')}catch(e){}})}
 if(d.parentElement!==v||d.nextSibling!==g)v.insertBefore(d,g);
 const b=api()||{wait:1};/* まだ読んでいなければ、スタッフルームの読みこみを先に1回だけ始める（同じ読みこみを早めるだけ・回数は増えない） */if(b.wait&&!todayCard.kick&&KQ_STAFF.ready){todayCard.kick=1;try{KQ_STAFF.ready()}catch(e){}}
 const body=b.wait?'<p class="kqtn">読みこみ中です…（少しお待ちください）</p>':`${b.html||'<p class="kqtn">今日の予約・予定はまだありません。</p>'}${b.err?`<p class="kqtn" style="color:#a8321c">⚠ 読めなかったもの：${String(b.err).replace(/[&<>"']/g,'')}</p>`:''}<button type="button" class="kqtgo" data-kqtall>📋 スケジュール全体を見る・予定を入れる ›</button>`;
 const html=`<summary><b>📅 今日のスケジュール</b><small>${b.day||''}${b.n?`・${b.n}人`:''}（見るだけ）</small></summary><div class="kqtb">${body}</div>`;
 if(d.dataset.h!==html){d.innerHTML=html;d.dataset.h=html}}
// 📊 トレーナー成績（2026-11-29 MITSUさん）：担当ゲスト数・トレーニング時間・回数と、全体に対する比率の表とグラフ。
//   🌟 成長（トレーナー）の分野に出す。数えるのは staff.js（KQ_STAFF.seiseki）。スタッフルームが前から読んでいる予約・予定・担当ゲストを使う＝読みこみは増やさない。
//   トレーナーでログインした管理ページだけ（ゲストには出さない）。今月／先月・グラフの項目を押しても画面は動かさない（ルール3）。
let SEI_M='cur',SEI_K='n';try{SEI_K=sessionStorage.getItem('kq-sei-k')||'n'}catch(e){}
function seiCard(v){const api=window.KQ_STAFF&&KQ_STAFF.seiseki;let d=document.getElementById('kqsei');if(!api){if(d)d.remove();return}
 if(!d){d=document.createElement('section');d.id='kqsei';/* 🌟 成長の分野のいちばん上に置く */const a=document.getElementById('trbz')||document.getElementById('kqcl-seicho');v.insertBefore(d,a&&a.parentElement===v?(a.previousElementSibling&&a.previousElementSibling.tagName==='H2'&&!a.previousElementSibling.id?a.previousElementSibling:a):v.querySelector(':scope>.kqplz'))}
 const b=api(SEI_M,SEI_K)||{wait:1};if(b.wait&&!todayCard.kick&&KQ_STAFF.ready){todayCard.kick=1;try{KQ_STAFF.ready()}catch(e){}}
 const html=`<h2>📊 トレーナー成績</h2><p>トレーナーごとの担当ゲストの人数・トレーニングした時間・回数と、全体に対する比率（トレーナーだけが見られます）</p>${b.wait?'<p class="kqtn">読みこみ中です…（少しお待ちください）</p>':b.html+(b.err?`<p class="kqtn" style="color:#a8321c">⚠ 読めなかったもの：${String(b.err).replace(/[&<>"']/g,'')}</p>`:'')}`;
 if(d.dataset.h!==html){d.innerHTML=html;d.dataset.h=html}}
function catOf(el,prev){const id=el.id||'';if(ALWAYS.has(id))return '';if(ALWAYS_CLS.some(c=>el.classList.contains(c)))return '';
 if(ID[id])return ID[id];if(el.classList.contains('tnbox'))return 'hw';
 if(el.tagName==='H2'){const t=el.textContent;const h=H.find(x=>t.includes(x[0]));return h?h[1]:'etc'}
 if(!id&&prev)return prev; // 見出しのすぐ後ろの箱
 return 'etc'}
function badge(items){let n=0;items.forEach(el=>{el.querySelectorAll('.nbadge').forEach(b=>{const x=parseInt(b.textContent,10);if(x>0)n+=x});
 if(el.id==='kqhw'){const m=(el.textContent.match(/（(\d+)件）/)||[])[1];if(m)n+=+m}});return n}
let busy=false;
function apply(){if(busy)return;const v=document.getElementById('view');if(!v)return;
 if(!on()){const g=document.getElementById('kqcat');if(g)g.remove();const t0=document.getElementById('kqtoday');if(t0)t0.remove();const s0=document.getElementById('kqsei');if(s0)s0.remove();v.querySelectorAll('.kqcat-off').forEach(e=>e.classList.remove('kqcat-off'));return}
 busy=true;try{css();links(v);
  let g=document.getElementById('kqcat');if(!g){g=document.createElement('div');g.id='kqcat'}
  // 置き場所：通知のカード（代表者は［トレーナーを登録する］も）→ 📅 今日のスケジュール → 分野のボタン の順。
  // 2026-11-28 直し：前は「分野のボタンを通知のすぐ下へ」と「今日のスケジュールを分野のボタンの上へ」が毎回ぶつかり、
  //   2つの箱が1秒に何十回も入れかわりつづけていた（押した瞬間に箱が動くので、スマホでボタンが反応しなかった）。
  //   いまは決まった1つの並びにして、ちがう時だけ動かす。
  const top=document.getElementById('kqpushtop');let anc=top&&top.parentElement===v?top:null;
  const ot=document.getElementById('ownTrBtn');if(anc&&ot&&ot.parentElement===v&&anc.nextElementSibling===ot)anc=ot;
  if(anc?anc.nextSibling!==g&&!(anc.nextSibling&&anc.nextSibling.id==='kqtoday'&&anc.nextSibling.nextSibling===g):v.firstChild!==g&&!(v.firstChild&&v.firstChild.id==='kqtoday'&&v.firstChild.nextSibling===g))v.insertBefore(g,anc?anc.nextSibling:v.firstChild);
  todayCard(v,g);seiCard(v);
  const by={};let prev='';
  [...v.children].forEach(el=>{if(el===g)return;const c=catOf(el,prev);prev=el.tagName==='H2'||el.id?c:prev;el.dataset.kqcat=c;if(c)(by[c]=by[c]||[]).push(el);
   el.classList.toggle('kqcat-off',!!c&&c!==CUR)});
  if(CUR&&!by[CUR]&&CUR!=='etc')setCur(null);
  const own=!!(window.AUTH&&AUTH.owner);
  const list=CAT.filter(([k])=>k==='owner'?own&&by.owner:k==='etc'?by.etc:true);
  const cur=CAT.find(x=>x[0]===CUR);
  const html=`<div class="kch">🗂 分野をえらんでください（押すと、その分野の項目が下に出ます）</div><div class="kcg">${list.map(([k,l,s])=>{const n=badge(by[k]||[]);return `<button type="button" class="kcb${k===CUR?' on':''}${k==='owner'?' own':''}" data-kqc="${k}" aria-pressed="${k===CUR}"><b>${l}</b><small>${s}</small>${n?`<i>${n}</i>`:''}</button>`}).join('')}</div>${cur?`<div class="kcbar"><b>${cur[1]}</b><button type="button" data-kqc="">▲ とじる</button></div>`:'<div class="kcnone">いまは分野をとじています。上のボタンから入ってください。🔍「機能をさがす」でも、すぐに見つかります。</div>'}`;
  if(g.dataset.h!==html){g.innerHTML=html;g.dataset.h=html}
 }finally{busy=false;/* 自分で動かした分の知らせは捨てる（自分の動きでまた apply が走りつづけないように） */if(MO)MO.takeRecords()}}
let tq=0;const later=()=>{if(tq)return;tq=requestAnimationFrame(()=>{tq=0;apply()})};
document.addEventListener('click',e=>{if(e.target.closest('[data-kqtall]')){try{KQ_STAFF.openAll()}catch(x){}return}
 const sb=e.target.closest('#kqsei [data-kqsei-m],#kqsei [data-kqsei-k]');if(sb){const y=window.scrollY;if(sb.dataset.kqseiM)SEI_M=sb.dataset.kqseiM;if(sb.dataset.kqseiK){SEI_K=sb.dataset.kqseiK;try{sessionStorage.setItem('kq-sei-k',SEI_K)}catch(x){}}
  const v=document.getElementById('view');if(v){busy=true;try{seiCard(v)}finally{busy=false;if(MO)MO.takeRecords()}}/* ルール3：押しても画面を動かさない */const keep=()=>{if(window.scrollY!==y)window.scrollTo(0,y)};keep();requestAnimationFrame(keep);setTimeout(keep,120);return}const b=e.target.closest('#kqcat [data-kqc]');if(b){const k=b.dataset.kqc||null,y=window.scrollY;setCur(k===CUR?null:k);apply();/* ルール3：押しても画面を動かさない（ブラウザの自動の位置合わせも止める） */const keep=()=>{if(window.scrollY!==y)window.scrollTo(0,y)};keep();requestAnimationFrame(keep);setTimeout(keep,120);return}
 const l=e.target.closest('[data-kqcl]');if(!l)return;const w=l.dataset.kqcl;
 if(w==='act'){const s=document.getElementById('ksgo');if(s){s.click();try{toast('［📅 スケジュール］→［📋 全体］の下に「🏅 今月の活動番付」があります')}catch(e){}}return}
 if(['photo','board','blog'].includes(w)){tab=w;render();window.scrollTo(0,0)}});
// かくれている項目へ移る時（検索・お知らせの行・宿題ボタンなど）は、その分野を開いてから移る
const SIV=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(){try{if(on()){const v=document.getElementById('view');let el=this;while(el&&el.parentElement!==v)el=el.parentElement;
 if(el&&el.classList.contains('kqcat-off')&&el.dataset.kqcat){setCur(el.dataset.kqcat);apply()}}}catch(e){}return SIV.apply(this,arguments)};
let MO=null;function watch(){const v=document.getElementById('view');if(!v)return setTimeout(watch,300);MO=new MutationObserver(()=>{if(!busy)later()});MO.observe(v,{childList:true});later()}
window.addEventListener('kq-staff',()=>later());
const _r=render;render=function(){const r=_r.apply(this,arguments);later();return r};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
})();
