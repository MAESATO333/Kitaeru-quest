// ===== キタエル・クエスト v223：🤖 AIの月の上限（MITSUさん 2026-11-25）=====
// ・写真のカロリー判定（meal.js）と「AIで下書き」（report.js）のAI呼び出しを、ジム全体で月ごとに数える
// ・数は Firestore aiUse/{YYYY-MM}（どの端末からでも同じ数）。上限は kqcfg/aicap {limit,yen}（運営代表責任者だけが変えられる）
// ・上限に達したら、AIは使わずに「リストからえらぶ」「テンプレート」にもどる（ゲストの記録はそのまま続けられる）
// ・管理タブに「🤖 AIの使用回数（今月）」：今月の回数・目安金額・上限。全トレーナーが見られる
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const ok=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>ok()&&typeof ADMIN!=='undefined'&&ADMIN&&AUTH.role==='trainer';
const isOwn=()=>isTr()&&!!AUTH.owner;
const FS=()=>firebase.firestore();
const DEF={limit:5000,yen:0.3};
// 月は日本時間で区切る（毎月1日 0:00 にリセット）
const monKey=(t)=>new Date((t||Date.now())+9*36e5).toISOString().slice(0,7);
const yen=n=>Math.round(n).toLocaleString('ja-JP');
const C={cfg:null,use:{},at:0,full:false,month:'',err:''};

async function load(force){if(!ok())return C;const m=monKey();if(!force&&C.at>Date.now()-60e3&&C.month===m)return C;
  try{const c=await FS().collection('kqcfg').doc('aicap').get();C.cfg=Object.assign({},DEF,c.exists?c.data():{})}catch(e){C.cfg=Object.assign({},DEF)}
  try{const d=await FS().collection('aiUse').doc(m).get();C.use[m]=d.exists?d.data():{n:0};C.err=''}catch(e){C.err=String(e.code||e.message||e)}
  C.month=m;C.at=Date.now();C.full=(C.use[m]&&C.use[m].n||0)>=C.cfg.limit;return C}

// AIを1回使う前に呼ぶ。使ってよければ true（1回ぶん数える）、上限なら false
async function take(kind){if(!ok())return false;const m=monKey(),db=FS(),ref=db.collection('aiUse').doc(m),cref=db.collection('kqcfg').doc('aicap');
  try{const r=await db.runTransaction(async tx=>{const c=await tx.get(cref),u=await tx.get(ref);const cfg=Object.assign({},DEF,c.exists?c.data():{});
      const cur=u.exists?u.data():{};const n=+cur.n||0;if(n>=cfg.limit)return {ok:false,n,cfg};
      const k=kind==='draft'?'draft':'photo';const nx={n:n+1,photo:+cur.photo||0,draft:+cur.draft||0,t:Date.now()};nx[k]++;tx.set(ref,nx);return {ok:true,n:n+1,cfg,doc:nx}});
    C.cfg=r.cfg;C.month=m;if(r.doc)C.use[m]=r.doc;C.full=r.n>=r.cfg.limit||!r.ok;C.at=Date.now();
    if(!r.ok)say(kind==='draft'?'🤖 今月のAIの回数が上限になりました。テンプレートで作ります':'🤖 今月のAI判定の回数が上限になりました。リストからえらんでください（来月1日にもどります）');
    return r.ok}
  catch(e){// ルールがまだ貼りかえられていないときは、数えずに使う（無料枠のあいだの安全策）。管理タブに ⚠ を出す
    console.warn('aicap',e);C.err=String(e.code||e.message||e);return !/permission|PERMISSION/.test(C.err)?false:true}}

window.KQ_AICAP={take,load,monKey,get full(){return C.full&&C.month===monKey()},get state(){return C}};
// ゲストの画面でも、開いたときに一度だけ「上限に達しているか」を読んでおく（ボタンを出すかどうか）
setTimeout(()=>{if(ok())load().then(()=>{try{if(C.full&&typeof render==='function'&&tab==='mnote')render()}catch(e){}})},2500);

// ---------- 管理タブ ----------
function bar(n,l){const p=l?Math.min(100,Math.round(n/l*100)):100;return `<div class="aicb"><i style="width:${p}%" class="${p>=100?'full':p>=80?'warn':''}"></i></div>`}
async function panel(){/* 2026-11-27 MITSUさん：トレーナー画面からは消す。代表者だけ「👑 代表者だけの設定」の中に出す */if(!isTr()||tab!=='guild'||!(window.AUTH&&AUTH.owner))return;const v=document.getElementById('view');if(!v||document.getElementById('aicap'))return;
  const s=document.createElement('section');s.id='aicap';s.className='aicap';s.innerHTML='<h3>🤖 AIの使用回数（今月）</h3><p class="muted">読みこみ中…</p>';
  const vo=document.getElementById('vxadm');if(vo&&vo.parentNode===v)v.insertBefore(s,vo);else v.appendChild(s);
  await load(true);
  const m=monKey(),prev=monKey(Date.parse(m+'-01T00:00:00+09:00')-864e5);let pu=null;try{const d=await FS().collection('aiUse').doc(prev).get();pu=d.exists?d.data():{n:0}}catch(e){}
  draw(s,m,prev,pu)}
function draw(s,m,prev,pu){const cfg=C.cfg||DEF,u=C.use[m]||{n:0},n=+u.n||0,l=+cfg.limit||0,y=+cfg.yen||0;
  const [yy,mm]=m.split('-');const pct=l?Math.round(n/l*100):100;
  s.innerHTML=`<h3>🤖 AIの使用回数（${+mm}月）</h3>
  <div class="aicn"><b>${n.toLocaleString('ja-JP')}</b> 回 <span>／ 上限 ${l.toLocaleString('ja-JP')} 回（${pct}%）</span></div>${bar(n,l)}
  <div class="aicg"><div>📷 写真のカロリー判定<b>${(+u.photo||0).toLocaleString('ja-JP')}回</b></div><div>📜 AIで下書き<b>${(+u.draft||0).toLocaleString('ja-JP')}回</b></div><div>💴 今月の目安<b>約${yen(n*y)}円</b></div><div>上限まで使うと<b>約${yen(l*y)}円</b></div></div>
  ${n>=l?`<div class="aicw full">⛔ 今月は上限に達しました。AIはお休み中で、ゲストは料理をリストからえらび、通信簿はテンプレートで作られます。来月1日（日本時間）に0回からもどります。</div>`:pct>=80?`<div class="aicw">⚠ 上限の${pct}%まで使いました。上限に達すると、AIは来月1日までお休みになります。</div>`:''}
  ${pu?`<p class="muted">先月（${+prev.slice(5)}月）：${(+pu.n||0).toLocaleString('ja-JP')}回・約${yen((+pu.n||0)*y)}円</p>`:''}
  <p class="muted">金額は「1回 約${y}円」で計算した目安です（Gemini 2.5 Flash。Firebaseが無料プランのあいだは0円）。数はジム全体・全端末の合計です。</p>
  ${C.err?`<div class="aicw">⚠ 使用回数を記録できませんでした［${E(C.err)}］。ルールの貼りかえが必要です（MITSUさんへ）。</div>`:''}
  ${isOwn()?`<details class="aice"><summary>👑 上限を変える（運営代表責任者だけ）</summary>
    <label>1か月の上限（回）<input type="number" min="0" step="100" id="aicl" value="${l}"></label>
    <label>1回の目安（円）<input type="number" min="0" step="0.05" id="aicy" value="${y}"></label>
    <p class="muted" id="aicp"></p>
    <button type="button" class="aicbtn" id="aics">保存する</button>
    <p class="muted">0回にすると、AIを完全に止めます。めやす：100人×1日3食 ≈ 月9,000回。</p></details>`:''}`;
  if(isOwn()){const L=s.querySelector('#aicl'),Y=s.querySelector('#aicy'),P=s.querySelector('#aicp');const pv=()=>{P.textContent=`上限まで使うと 約${yen((+L.value||0)*(+Y.value||0))}円／月`};L.oninput=pv;Y.oninput=pv;pv();
    s.querySelector('#aics').onclick=async()=>{const limit=Math.max(0,Math.floor(+L.value||0)),yv=Math.max(0,Math.round((+Y.value||0)*100)/100);
      try{await FS().collection('kqcfg').doc('aicap').set({limit,yen:yv,by:TN(),t:Date.now()});C.cfg={limit,yen:yv};C.full=(+((C.use[m]||{}).n)||0)>=limit;say('🤖 AIの上限を保存しました');draw(s,m,prev,pu)}
      catch(e){say('保存できませんでした［'+(e.code||e.message)+'］')}}}}

const CSS=`.aicap{background:#fff;border:3px solid #d9d2f0;border-radius:16px;padding:10px 12px;margin:12px 0;display:grid;gap:8px}
.aicap h3{margin:0;color:#4b3a8a}.aicn{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.aicn b{font-size:28px;color:#4b3a8a;line-height:1}.aicn span{color:#6d6a80;font-size:13px}
.aicb{height:12px;border-radius:12px;background:#eeeaf8;overflow:hidden}.aicb i{display:block;height:100%;background:linear-gradient(90deg,#9ccc3c,#7fb12a)}.aicb i.warn{background:linear-gradient(90deg,#f3c21e,#f39a1e)}.aicb i.full{background:linear-gradient(90deg,#f39a1e,#e8452c)}
.aicg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;font-size:12px}.aicg div{background:#f6f3ff;border-radius:10px;padding:6px 8px;display:grid;gap:2px}.aicg b{font-size:16px;color:#33263f}
.aicw{background:#fff4dc;border:2px solid #f6d27a;border-radius:10px;padding:6px 8px;font-size:13px;font-weight:700;color:#7a3e00}.aicw.full{background:#ffe6e1;border-color:#f3a493;color:#9a2410}
.aice summary{cursor:pointer;font-weight:900;color:#4b3a8a}.aice label{display:grid;gap:2px;font-size:13px;margin:6px 0}.aice input{font:inherit;padding:6px 8px;border:2px solid #d9d2f0;border-radius:10px}
.aicbtn{font:inherit;font-weight:900;background:#6b55c4;color:#fff;border:0;border-radius:12px;padding:8px 16px;cursor:pointer}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);

const _r=render;render=function(){const r=_r.apply(this,arguments);try{panel()}catch(e){console.warn('aicap',e)}return r};
})();
