// ===== キタエル・クエスト：📜 トレーナーからのクエスト（2026-12-04 MITSUさん⑥）=====
// 前は、管理ページの「今週のクエストを出す」に書いても、その端末の中（S.quest）が変わるだけで、ゲストには見本の「今週3回来館しよう」が出ていた。
// ・トレーナーは［★ 管理］の「📜 トレーナーからのクエストを出す」で、ゲスト（1人／担当ゲスト全員）・数える行動・回数をえらんで送る。
//   送る先は Firestore tgift（kind:'quest'、k＝数える行動、n＝回数、msg＝クエストの文）。ゲストのアプリが前から読んでいる所なので、読みこみは増えない。
// ・ゲストのアプリは、送られた時から7日間、えらばれた行動を数える（数え方は kqrules.js questCount の1か所だけ）。
//     visit＝ジムに来た日（実際の入室）／hw＝宿題の［✅ 1回やった！］／train＝トレーニングの記録／meal＝食事の記録／body＝からだ美人の測定／kokoro＝こころの天気／free＝数えない
// ・達成したら1回だけ +100 EXP（全能力+25）。AIなし・費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const R=()=>window.kqR;const D=864e5;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const live=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isG=()=>live()&&AUTH.role==='member'&&!ADMIN;
const isT=()=>live()&&AUTH.role==='trainer';
const XP=100;
const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`};

// ---------- 数えるための材料（端末の中にあるものだけ。読みこみなし）----------
const TRAIN=new Set(['lift','machine','yoga','kapala','cardio']);
function ctxOf(m){const F=(S.feed||[]).filter(f=>f.who===m.id);
  return {visits:(m.visits||[]).slice(),hw:(window.kqHwReps&&kqHwReps())||[],
    train:F.filter(f=>{try{return TRAIN.has(myKind(f.text||''))&&!/スタンプ|プレゼント|ごほうび|カード|称号|おすすめ野菜/.test(f.text||'')}catch(e){return false}}).map(f=>f.t),
    meal:F.filter(f=>/食事日記をつけました|カロリー美人をつけました/.test(f.text||'')).map(f=>f.t),
    body:(m.body||[]).filter(r=>r&&r.t).map(r=>r.t),
    kokoro:(m.mood||[]).filter(x=>x&&x.t).map(x=>x.t)}}
function kindOf(k){return R().QUEST_KINDS.find(x=>x[0]===k)||R().QUEST_KINDS[R().QUEST_KINDS.length-1]}

// ---------- ゲスト：冒険者ページの「トレーナーからのクエスト」----------
function guestCard(){if(!isG()||typeof tab==='undefined'||tab!=='hero')return;const v=document.getElementById('view');if(!v)return;
  const h=[...v.querySelectorAll('h2')].find(x=>x.textContent.trim()==='トレーナーからのクエスト');if(!h)return;const card=h.nextElementSibling;if(!card||card.dataset.kqq)return;
  const m=me();if(!m)return;const now=Date.now(),L=(m.quests||[]).filter(q=>R().questLive(q,now)).sort((a,b)=>b.t-a.t),c=ctxOf(m);let ch=false;
  card.dataset.kqq='1';
  card.innerHTML=L.length?L.map(q=>{const n=R().questCount(q,c),goal=+q.n||1,done=n!=null&&n>=goal,kd=kindOf(q.k);
      if(done&&!q.got){q.got=Date.now();ch=true;['str','end','tec','grit'].forEach(k=>m.stats[k]+=XP/4);S.feed.unshift({id:S.nextId++,who:m.id,text:`📜 ${q.tn}トレーナーのクエスト「${q.msg}」を達成！ 全能力+${XP/4}（合計+${XP} EXP）`,xp:XP,stat:'grit',t:now,cheers:[]});setTimeout(()=>{try{overlay('📜 クエスト達成！',`${q.tn}トレーナーのクエスト「${q.msg}」を達成しました！ 全能力+${XP/4}（合計+${XP} EXP）`)}catch(e){}},500)}
      return `<div class="kqqst${done?' ok':''}"><div style="font-weight:700">${E(q.msg)}</div><small class="muted">👔 ${E(q.tn)}トレーナーより・${md(q.t)}〜${md(R().qEnd(q)-1)}まで・数えるもの：${E(kd[1])}</small>
        ${n==null?'<div class="muted" style="font-size:12px;margin-top:4px">このクエストはアプリでは数えません。できたらトレーナーに伝えてね。</div>'
        :`<div class="bar" style="margin:8px 0 4px"><i style="width:${Math.min(1,n/goal)*100}%;background:var(--green)"></i></div><div class="muted">${Math.min(n,goal)} / ${goal} 回　${done?`🎉 達成！ +${XP} EXP（受けとりずみ）`:`達成で +${XP} EXP`}</div>`}</div>`}).join('<hr class="kqqhr">')
    :'<div class="muted">今はトレーナーからのクエストはありません。トレーナーが出すと、ここに届きます。</div>';
  if(ch)save()}

// ---------- トレーナー：管理ページの「今週のクエストを出す」----------
let wait=0;
function trainerForm(){if(!isT()||typeof tab==='undefined'||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;
  const h=[...v.querySelectorAll('h2')].find(x=>x.textContent.trim()==='今週のクエストを出す'||x.textContent.trim()==='📜 トレーナーからのクエストを出す');if(!h)return;const card=h.nextElementSibling;if(!card||card.dataset.kqq)return;
  const T=window.kqGsel&&kqGsel.T,gu=(T&&T.gu)||null;if(!gu){if(!wait){wait=1;/* 名簿の読みこみ（gsel.js）を待つ。読みこみ中ならあとで1回だけ描き直す（何度も描き直さない） */setTimeout(async()=>{try{const T2=kqGsel.T;if(!T2.gu&&!T2.busy)await kqGsel.load(1);if(!T2.gu)await new Promise(r=>setTimeout(r,2500))}catch(e){}wait=0;try{if(tab==='guild'&&kqGsel.T.gu)render()}catch(e){}},300)}card.innerHTML='<div class="muted">ゲストの名簿を読みこんでいます…</div>';return}
  h.textContent='📜 トレーナーからのクエストを出す';card.dataset.kqq='1';
  const tn=TN(),mine=gu.filter(g=>g.coach===tn),oth=gu.filter(g=>g.coach!==tn),KS=R().QUEST_KINDS;
  card.innerHTML=`<div class="stack">
    <p class="muted" style="margin:0;font-size:12px">ゲストのアプリに届きます（💌新着・LINEの通数は使いません）。<b>数えるもの</b>をえらぶと、送った日から7日間、ゲストのアプリが自動で数えます（例：「宿題」をえらぶと、ゲストが［✅ 1回やった！］を押すたびに1回ふえる）。達成で +${XP} EXP。</p>
    <label>だれに<select id="kqqWho">${mine.length?`<option value="@mine">👥 わたしの担当ゲスト全員（${mine.length}人）</option>`:''}${mine.length?`<optgroup label="わたしの担当ゲスト">${mine.map(g=>`<option value="${E(g.uid)}">${E(g.name)}さん</option>`).join('')}</optgroup>`:''}${oth.length?`<optgroup label="ほかのゲスト">${oth.map(g=>`<option value="${E(g.uid)}">${E(g.name)}さん</option>`).join('')}</optgroup>`:''}</select></label>
    <label>数えるもの<select id="kqqK">${KS.map(k=>`<option value="${k[0]}">${E(k[1])}</option>`).join('')}</select></label>
    <label>回数（7日間で）<select id="kqqN">${[1,2,3,4,5,6,7,8,10,12,14].map(n=>`<option ${n===3?'selected':''}>${n}</option>`).join('')}</select></label>
    <label>クエストの文（ゲストに見えます）<input id="kqqT" maxlength="60"></label>
    <button type="button" class="btn-main" id="kqqGo">📜 クエストを送る</button></div>`;
  const $q=id=>card.querySelector('#'+id),auto=()=>{const k=kindOf($q('kqqK').value);$q('kqqN').disabled=k[0]==='free';if(!$q('kqqT').dataset.ed)$q('kqqT').value=k[0]==='free'?'':`7日間で${$q('kqqN').value}${k[2]}`};
  $q('kqqK').onchange=auto;$q('kqqN').onchange=auto;$q('kqqT').oninput=()=>{$q('kqqT').dataset.ed='1'};auto();
  $q('kqqGo').onclick=async()=>{const w=$q('kqqWho').value,k=$q('kqqK').value,n=k==='free'?1:+$q('kqqN').value,t=$q('kqqT').value.trim();if(!t){say('クエストの文を入れてください');return}
    const to=w==='@mine'?mine:gu.filter(g=>g.uid===w);if(!to.length){say('送る相手をえらんでください');return}
    if(!confirm(`${to.length===1?to[0].name+'さん':to.length+'人'}に、クエスト「${t}」を送りますか？`))return;const b=$q('kqqGo');b.disabled=true;let ok=0,err='';
    for(const g of to){try{await firebase.firestore().collection('tgift').add({uid:g.uid,gname:String(g.name).slice(0,20),kind:'quest',k,n,msg:t.slice(0,60),tn,fromUid:AUTH.user.uid,t:Date.now()});ok++}catch(e){err=e.code||e.message}}
    b.disabled=false;say(ok?`📜 ${ok}人にクエストを送りました`:`送れませんでした（${err}）${err==='permission-denied'?'：Firebaseのルールの貼りかえが必要です':''}`)}}

const _r=render;render=function(){const r=_r.apply(this,arguments);try{guestCard();trainerForm()}catch(e){console.warn('quest',e)}return r};
window.kqQuest={ctxOf};
})();
