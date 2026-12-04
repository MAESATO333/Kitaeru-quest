// ===== キタエル・クエスト：🌱 畑のなかま（みんなで1つ・2026-12-04 MITSUさん④）=====
// 前は「入る」の申しこみも畑も、その端末の中だけ（S.q10）に保存していたので、ゲストが申しこんでも
// トレーナーの管理ページには「組み分け待ち：いません」と出ていた。
// ・Firestore farm/now の1つのドキュメントにまとめる（読むのは1回1ドキュメント。ポーリングなし）
//   u.{本人ID} = {n:名前, want:入りたい, wk:週の番号, v:今週の来館回数, t:時刻, h?:来る時間帯, out?:ぬけた畑, s?:スタンプ, st?:スタンプの時刻}
//   g.{畑ID}  = {name:畑の名前, hero:十勇士, ids:[本人ID], ns:[名前], t:時刻}（トレーナーだけが書ける）
// ・ゲストが書けるのは自分の1行だけ（Firestoreルールでも）。体重・記録の中身・コース名は入れない。
// ・目標は4人で週4回（実った）・週6回（大豊作）（kqrules.js FARM_GOAL・FARM_BIG）。数え方は kqrules.js だけ。
// ・ごほうびはそれぞれの端末で1週1回ずつ（S.farmGot）。AIなし・費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const R=()=>window.kqR;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const live=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&(AUTH.role==='member'||AUTH.role==='trainer')&&window.firebase&&firebase.apps&&firebase.apps.length);
const isG=()=>live()&&AUTH.role==='member'&&!ADMIN;
const isT=()=>live()&&AUTH.role==='trainer';
const db=()=>firebase.firestore();const REF=()=>db().doc('farm/now');
const uid=()=>AUTH.user.uid;
const myName=()=>String(AUTH.name||'').trim();
const F={u:null,g:null,err:'',p:null};
const D=864e5;
// 今週（月曜0時から）の来館の回数。ログイン中の visits＝実際の入室だけ（2026-12-03）
function myWeekV(m){try{return Math.min(7,window.KQ10?KQ10.weekCount(m):0)}catch(e){return 0}}
function myHour(m){try{const it=m.inAt||{},ks=Object.keys(it).sort();const t=ks.length&&it[ks[ks.length-1]].t;return t?new Date(t).getHours():null}catch(e){return null}}

async function load(force){if(!live())return null;if(!force&&F.u&&kqFresh('farm'))return F;if(F.p)return F.p;
  F.p=(async()=>{try{const d=await REF().get();const x=d.exists?d.data():{};F.ex=d.exists;F.u=x.u||{};F.g=x.g||{};F.err='';kqMark('farm');try{sync()}catch(e){}try{tick()}catch(e){}return F}
    catch(e){console.warn('farm',e);F.err=e.code||'error';return null}finally{F.p=null}})();return F.p}

// 自分の1行を書く（変わった時だけ）
async function putMe(ch){if(!isG())return false;const n=myName();if(!n)return false;const m=me(),cur=(F.u||{})[uid()]||{};
  const row=Object.assign({n,want:!!cur.want,wk:weekNo(),v:myWeekV(m),t:Date.now()},cur.out?{out:cur.out}:{},cur.s?{s:cur.s,st:cur.st}:{},ch||{});
  const h=myHour(m);if(h!=null)row.h=h;Object.keys(row).forEach(k=>{if(row[k]===null)delete row[k]});
  // 自分の行は丸ごと置きかえる（ぬけた印 out・スタンプを消す時のため）。ドキュメントがまだ無い時だけ作る
  try{if(F.ex)await REF().update({['u.'+uid()]:row});else{await REF().set({u:{[uid()]:row}},{merge:true});F.ex=true}F.u=F.u||{};F.u[uid()]=row;return true}catch(e){console.warn('farm put',e);say(e.code==='permission-denied'?'送れませんでした（Firebaseのルールの貼りかえが必要です）':'送れませんでした：'+(e.code||e.message));return false}}
// 今週の来館回数が変わったら、自分の行を直す（畑に入っている人・申しこみ中の人だけ）
function sync(){if(!isG()||!F.u)return;const r=F.u[uid()];if(!r)return;const m=me();if(!m)return;const v=myWeekV(m),wk=weekNo();if(r.wk!==wk||r.v!==v)putMe({})}

function farms(){const g=F.g||{},u=F.u||{};return Object.keys(g).map(id=>{const f=g[id]||{};const ids=(f.ids||[]).filter(x=>!(u[x]&&u[x].out===id));return Object.assign({id},f,{ids})}).sort((a,b)=>(a.t||0)-(b.t||0))}
function myFarm(){if(!live())return null;return farms().find(f=>f.ids.includes(uid()))||null}
function total(f){return R().farmTotal(F.u,f.ids,weekNo())}
function nameOf(f,id){const r=(F.u||{})[id];if(r&&r.n)return r.n;const i=(f.ids||[]).indexOf(id);return (f.ns||[])[i]||''}

// ごほうび：4人で週4回（実った）・週6回（大豊作）。それぞれの端末で1週1回ずつ
function tick(){if(!isG())return;const f=myFarm();if(!f)return;const n=total(f),st=R().farmStage(n),wk=weekNo(),m=me();if(!m||!st)return;
  S.farmGot=S.farmGot||{};const g=S.farmGot[wk]=S.farmGot[wk]||{};let ch=false;
  if(st>=1&&!g[1]){g[1]=Date.now();gain(m,'grit',R().FARM_XP,`🌱 ${f.name}：みんなで今週${R().FARM_GOAL}回！ 畑に野菜が実った`);ch=true}
  if(st>=2&&!g[2]){g[2]=Date.now();gain(m,'grit',R().FARM_BIG_XP,`🌽 ${f.name}：みんなで今週${R().FARM_BIG}回！ 大豊作`);ch=true}
  Object.keys(S.farmGot).forEach(k=>{if(+k<wk-4)delete S.farmGot[k]});if(ch)save()}

const HN=k=>(HEROES.find(h=>h.key===k)||HEROES[0]);
const STAMPS4=['おつかれ🌱','ナイス💪','また会おう👋','がんばろう🔥','ありがとう🙏'];

// ---------- ゲストの畑のページ ----------
function view(){const m=me(),G=R(),hd=`<h2>🌱 畑のなかま</h2>`;
  if(!F.u){if(!F.err)load(0).then(()=>{if(typeof tab!=='undefined'&&tab==='farm')render()});return hd+`<div class="card muted">${F.err?'⚠ 畑のなかまを読みこめませんでした（'+E(F.err)+'）。'+(F.err==='permission-denied'?'Firebaseのルールの貼りかえが必要です。':'もう一度開いてください。'):'読みこんでいます…'}</div>`}
  const f=myFarm(),me0=(F.u||{})[uid()]||{};
  if(!f)return hd+`<div class="card stack"><p class="q10p">同じ時間帯に来る<b>4人</b>で、ひとつの畑を育てます。4人合わせて<b>週${G.FARM_GOAL}回</b>来ると畑に野菜が実って全員 +${G.FARM_XP}EXP、<b>週${G.FARM_BIG}回</b>で大豊作 +${G.FARM_BIG_XP}EXP。</p><p class="q10p"><small>・入るかどうかは自分で決められます。入らなくても何も変わりません。<br>・同じ畑の4人には、おたがいの<b>名前</b>と今週の来館回数が見えます。<br>・送れるのは決まったスタンプだけ（安心のため）。<br>・組み合わせはトレーナーが決めます。</small></p>
   ${ADMIN||!isG()?'<p class="q10p">（管理ページの「🌱 畑のなかま」で組み分けします）</p>':me0.want?'<p class="q10p">✅ 申しこみました。トレーナーの管理ページの「組み分け待ち」に出ています。組み分けされるまで待っててね。 <button type="button" class="q10btn w sm" data-farm="off">やめる</button></p>':'<button type="button" class="q10btn g" data-farm="on">畑のなかまに入る</button>'}</div>`;
  const n=total(f),st=G.farmStage(n),goal=st>=1?G.FARM_BIG:G.FARM_GOAL;
  const log=f.ids.map(id=>Object.assign({id},(F.u||{})[id]||{})).filter(x=>x.s&&x.st).sort((a,b)=>b.st-a.st).slice(0,8);
  return `<h2>🌱 ${E(f.name)} <small style="font-size:13px;color:var(--muted)">${f.ids.length}人の畑</small></h2>
  <div class="card stack"><div class="q10row" style="justify-content:space-between"><b>今週 みんなで ${n}回</b><span class="q10pill">${st>=2?'🌽 大豊作！':st>=1?`🎉 実った！ 大豊作まであと${G.FARM_BIG-n}回`:'実るまであと'+(G.FARM_GOAL-n)+'回'}</span></div>
   <div class="q10bar"><i style="width:${Math.min(100,n/goal*100)}%"></i></div><p class="q10p" style="margin:0"><small>目標：週${G.FARM_GOAL}回で実る（+${G.FARM_XP}EXP）・週${G.FARM_BIG}回で大豊作（+${G.FARM_BIG_XP}EXP）。来館の回数は、それぞれがアプリを開いた時に届きます。</small></p>
   <div class="q10mem">${f.ids.map(id=>{const r=(F.u||{})[id]||{},vv=r.wk===weekNo()?(+r.v||0):0;return `<div><canvas data-hero="${HEROES[hashStr(id)%10].key}" class="q10mini"></canvas><span>${E(nameOf(f,id))}${id===uid()?'（あなた）':''}</span><b>${vv}回</b></div>`}).join('')}</div>
   ${isG()?`<div class="q10row" style="flex-wrap:wrap">${STAMPS4.map(s=>`<button type="button" class="q10btn w sm" data-st4="${E(s)}">${E(s)}</button>`).join('')}</div>`:''}
   <div class="q10log">${log.map(x=>`<div><b>${E(x.n)}</b> ${E(x.s)} <small>${ago(x.st)}</small></div>`).join('')||'<small class="muted">まだスタンプはありません</small>'}</div>
   ${isG()?'<button type="button" class="q10btn w sm" data-farm="leave">畑をぬける</button>':''}</div>`}
function bindView(v,redraw){
  v.querySelectorAll('[data-farm]').forEach(b=>b.onclick=async()=>{const k=b.dataset.farm;b.disabled=true;
    if(k==='on'){if(await putMe({want:true,out:null}))say('✅ 申しこみました。トレーナーが組み分けします')}
    else if(k==='off'){if(await putMe({want:false}))say('申しこみをやめました')}
    else if(k==='leave'){const f=myFarm();if(!f||!confirm('畑をぬけますか？'))return redraw();if(await putMe({want:false,out:f.id}))say('畑をぬけました')}
    redraw()});
  v.querySelectorAll('[data-st4]').forEach(b=>b.onclick=async()=>{if(!myFarm())return;b.disabled=true;if(await putMe({s:b.dataset.st4,st:Date.now()}))say('スタンプを送りました');redraw()})}
function label(){if(!live())return null;if(!F.u){load(0);return '4人で育てる'}const f=myFarm();return f?f.name:((F.u||{})[uid()]||{}).want?'組み分け待ち':'4人で育てる'}

// ---------- トレーナーの管理ページ ----------
function adminHtml(){const G=R();if(!F.u)return `<p class="q10p">${F.err?'⚠ 読みこめませんでした（'+E(F.err)+'）'+(F.err==='permission-denied'?'。Firebaseのルールの貼りかえが必要です。':''):'読みこんでいます…'}</p>`;
  const w=G.farmWaiting(F.u,Object.fromEntries(farms().map(f=>[f.id,f])));
  return `<p class="q10p"><small>ゲストが「畑のなかまに入る」を押すと、ここに出ます（どの端末から申しこんでも同じ）。来る時間帯が近い4人ずつで組みます。目標は4人で週${G.FARM_GOAL}回（実る）・週${G.FARM_BIG}回（大豊作）。</small></p>
    <p class="q10p">組み分け待ち：${w.map(id=>E(F.u[id].n)).join('・')||'いません'}</p>${w.length>=2?'<button type="button" class="q10btn g" data-fmake>おまかせで組む</button>':w.length===1?'<p class="q10p"><small>2人以上そろうと組めます。</small></p>':''}
    <button type="button" class="q10btn sm w" data-freload>🔄 最新にする</button>
    <ul class="q10ul">${farms().map(f=>`<li><div><b>${E(f.name)}</b> <small>今週${total(f)}回（実る${G.FARM_GOAL}・大豊作${G.FARM_BIG}）：${f.ids.map(id=>E(nameOf(f,id))).join('・')}</small></div><button type="button" class="q10btn sm w" data-fdel="${E(f.id)}">解散</button></li>`).join('')}</ul>`}
function waitN(){if(!F.u)return 0;return R().farmWaiting(F.u,Object.fromEntries(farms().map(f=>[f.id,f]))).length}
function bindAdmin(d,redo){
  const rl=d.querySelector('[data-freload]');if(rl)rl.onclick=async()=>{await load(1);redo()};
  const fm=d.querySelector('[data-fmake]');if(fm)fm.onclick=async()=>{fm.disabled=true;await load(1);const G=R(),cur=farms(),w=G.farmWaiting(F.u,Object.fromEntries(cur.map(f=>[f.id,f])));if(w.length<2){say('組み分け待ちが2人以上いません');redo();return}
    const gs=G.farmGroups(w,id=>(F.u[id]||{}).h),used=cur.map(f=>f.hero),add={};
    gs.forEach((g,i)=>{const hk=(HEROES.find(h=>!used.includes(h.key))||HEROES[(cur.length+i)%10]).key;used.push(hk);const id='f'+Date.now().toString(36)+i;add[id]={name:HN(hk).name+'畑',hero:hk,ids:g,ns:g.map(x=>String(F.u[x].n||'').slice(0,20)),t:Date.now()}});
    try{await REF().set({g:add},{merge:true});Object.assign(F.g=F.g||{},add);F.ex=true;say(`${gs.length}つの畑ができました`)}catch(e){console.warn(e);say(e.code==='permission-denied'?'組めませんでした（Firebaseのルールの貼りかえが必要です）':'組めませんでした：'+(e.code||e.message))}redo()};
  d.querySelectorAll('[data-fdel]').forEach(b=>b.onclick=async()=>{if(!confirm('この畑を解散しますか？'))return;const id=b.dataset.fdel;try{await REF().update({['g.'+id]:firebase.firestore.FieldValue.delete()});delete F.g[id];say('解散しました')}catch(e){say('解散できませんでした：'+(e.code||e.message))}redo()})}

// 来館した時（QR・トレーナーの入室）に、自分の今週の回数を畑に届ける
if(typeof doCheckin==='function'){const _d=doCheckin;doCheckin=function(){const r=_d.apply(this,arguments);try{if(isG()&&F.u)sync()}catch(e){}return r}}
kqAuto('farm',()=>{if(live())load(0)});
window.kqFarm={live,isG,isT,load,view,bindView,label,adminHtml,bindAdmin,waitN,myFarm,F};
})();
