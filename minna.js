// ===== キタエル・クエスト：みんなの番付・チーム対抗戦（2026-11-28 トレーナーの確認 → MITSUさん依頼）=====
// 前は「今日の顔ぶれ番付」と「チーム対抗戦」が、その端末の中のデータ（自分＋見本のゲスト）だけで数えていたため、
// ログインした本人のEXPしか入らなかった（Firestoreの上限とは関係なく、もともと他の人のEXPを読む仕組みがなかった）。
// ・Firestore rankAgg/w{週の番号} の1つのドキュメントに、みんなの「今週のEXP」を1人1行で集める
//   （u.{本人ID} = {n:名前, x:今週のEXP, lv:レベル, tr:トレーナーか, t:時刻}）。
// ・読むのは1回1ドキュメントだけ（全員分を1件ずつ読まない）。時間割（autoup.js kqAuto）と［🔄 最新にする］の時だけ読み直す。
// ・書くのは自分の1行だけ（EXPが変わった時、まとめて最大30秒に1回）。Firestoreルールでも自分の行しか書けない。
// ・トレーナーは1人1行（自分のトレーニング＋ゲスト画面で記録した分の合計）。代表者は番付に入れない（ルール8）。
// ・体重などの数字・記録の中身・コース名は入れない（名前・今週のEXP・Lvだけ）。AIなし・費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof gain!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const live=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&(AUTH.role==='member'||AUTH.role==='trainer')&&window.firebase&&firebase.apps&&firebase.apps.length);
const db=()=>firebase.firestore();
const R=window.kqR;
const uid=()=>AUTH.user.uid;
const myName=()=>{const n=(AUTH.name||'').trim();return n&&n!=='オーナー'?n:''};

// ---- 今週のEXP（rank.js と同じ数え方：週のはじめの合計EXPからの増えた分）----
function wx(m){const wk=weekNo();m.wkStart=m.wkStart||{};if(m.wkStart[wk]==null)m.wkStart[wk]=total(m);return Math.max(0,Math.round(total(m)-m.wkStart[wk]))}
// 自分の分の冒険者（ゲスト＝'me'、トレーナー＝自分のトレーニング用＋同じ名前のゲスト画面の分）
function myMembers(){
  if(!live())return [];const n=myName();
  if(AUTH.role==='trainer'){if(!n||AUTH.owner)return [];return S.members.filter(x=>(x.tr&&x.name===n)||(x.id==='me'&&x.name===n))}
  const g=S.members.find(x=>x.id==='me');return g?[g]:[];
}
function isMine(m){return !!m&&myMembers().includes(m)}
function myRow(){
  if(!live()||AUTH.owner)return null;const n=myName(),ms=myMembers();if(!n||!ms.length)return null;
  return {n,x:ms.reduce((a,m)=>a+wx(m),0),lv:Math.max(...ms.map(m=>levelOf(total(m)).lv)),tr:AUTH.role==='trainer'};
}

// ---- 読む（1回1ドキュメント）----
const AGG={};let loadP=null,FAIL='';
async function readWk(wk){const d=await db().doc('rankAgg/w'+wk).get();return d.exists?((d.data()||{}).u||{}):{}}
async function load(force){
  if(!live())return null;const wk=weekNo();
  if(!force&&AGG[wk]&&kqFresh('minna'))return AGG[wk];
  if(loadP)return loadP;
  loadP=(async()=>{try{AGG[wk]=await readWk(wk);FAIL='';kqMark('minna');return AGG[wk]}catch(e){console.warn('rankAgg',e);FAIL=e.code||'error';return AGG[wk]||null}finally{loadP=null}})();
  return loadP;
}
function rows(wk){const a=AGG[wk==null?weekNo():wk];if(!a)return null;const r=myRow(),out=Object.assign({},a);if(r)out[uid()]=Object.assign({},out[uid()]||{},r);return out}

// ---- 書く（自分の1行だけ・まとめて最大30秒に1回）----
let pT=0,lastW=0,lastKey='';try{lastKey=localStorage.getItem('kq-agg-last')||''}catch(e){}
function push(){
  const r=myRow();if(!r)return;const wk=weekNo(),key=[wk,r.n,r.x,r.lv,r.tr?1:0].join('|');if(key===lastKey)return;
  clearTimeout(pT);pT=setTimeout(async()=>{const r2=myRow();if(!r2)return;const k2=[weekNo(),r2.n,r2.x,r2.lv,r2.tr?1:0].join('|');if(k2===lastKey)return;
    try{const row=Object.assign({},r2,{t:Date.now()});await db().doc('rankAgg/w'+weekNo()).set({u:{[uid()]:row}},{merge:true});
      lastKey=k2;lastW=Date.now();try{localStorage.setItem('kq-agg-last',k2)}catch(e){}const a=AGG[weekNo()];if(a)a[uid()]=row}
    catch(e){console.warn('rankAgg write',e)}},Math.max(5000,30000-(Date.now()-lastW)));
}

// ---- チーム：トレーナーは今週のチームの名前で、ゲストは本人IDと週の番号で決める（どの端末でも同じチーム）----
function teamOfRow(id,r,wk){const defs=teamDefs(wk),keys=defs.map(d=>d.k);if(r&&r.tr){const d=defs.find(d=>d.tr===r.n);if(d)return d.k}return keys[hashStr(id+'|'+wk)%keys.length]}
function myTeam(wk){const r=myRow()||{tr:AUTH.role==='trainer',n:myName()};return teamOfRow(uid(),r,wk)}
const _teamOf=teamOf;teamOf=function(m,wk){if(live()&&isMine(m))return myTeam(wk==null?weekNo():wk);return _teamOf.apply(this,arguments)};
function scoresOf(u,wk){const sc={};teamKeys(wk).forEach(k=>sc[k]=0);Object.keys(u).forEach(id=>{const r=u[id];const k=teamOfRow(id,r,wk);if(k in sc)sc[k]+=Math.max(0,+r.x||0)});return sc}
const _teamScores=teamScores;teamScores=function(wk){if(live()){const u=rows(wk);if(u)return scoresOf(u,wk)}return _teamScores.apply(this,arguments)};

// ---- 週が変わったら、先週の1位チームのごほうび（先週の集計を1回だけ読む）----
let settling=false;
const _teamSettle=teamSettle;teamSettle=function(){if(!live())return _teamSettle.apply(this,arguments);settle()};
async function settle(){
  const wk=weekNo();if(S.teamWk==null){S.teamWk=wk;save();return}if(S.teamWk>=wk||settling)return;settling=true;
  try{const prev=wk-1;let u;try{u=await readWk(prev)}catch(e){console.warn('rankAgg prev',e);return}
    S.teamWk=wk;const me0=uid();
    if(!Object.keys(u).length){save();return}
    const sc=scoresOf(u,prev),win=teamWinner(sc),tr=(teamDefs(prev).find(d=>d.k===win)||{}).tr,fk=Object.keys(FOODS),gift=fk[hashStr('gift'+prev)%fk.length];
    const mine=!!u[me0]&&teamOfRow(me0,u[me0],prev)===win;
    if(mine){const ms=myMembers(),m=ms.find(x=>x.tr)||ms[0];if(m){['str','end','tec','grit'].forEach(k=>m.stats[k]+=TEAM_GIFT/4);giveFood(m,gift)}}
    // ③ 先週のボスをたおしていて、先週EXPを1以上とっていたら、まだもらっていない討伐のごほうび（アプリを開かなかった人も、次に開いた時にもらえる）
    try{const pm=(S.bossMax||{})[prev];if(pm){const st=R.bossState(u,pm,(S.bossDown||{})[prev]);if(st.dead)bossGift(prev,true,u[me0])}}catch(e){console.warn('boss prev gift',e)}
    S.teamLast={wk:prev,win,winName:tName(win),tr,gift,mine,seen:false};S.teamHist=S.teamHist||{};S.teamHist[prev]={sc,win};
    S.feed.unshift({id:S.nextId++,who:'trainer',tn:tr||TN(),text:`先週のチーム対抗戦は「${tName(win)}」（${tr}トレーナー）が1位！ メンバー全員に🎁 +${TEAM_GIFT} EXP と「${FOODS[gift].name}」をプレゼント`,xp:TEAM_GIFT,stat:'grit',t:Date.now(),cheers:[]});
    save();if(typeof tab!=='undefined'&&tab==='rank')render();
  }finally{settling=false}
}

// ---- 番付の画面：みんなの今週EXPで並べる ----
const _vRank=vRank;vRank=function(){
  const r=_vRank.apply(this,arguments);if(!live())return r;
  try{const v=document.getElementById('view');const nw=document.getElementById('nextWeek');if(nw)nw.remove();
    const card=[...v.querySelectorAll('.card')].find(c=>c.querySelector('table'));if(!card)return r;const tb=card.querySelector('table'),nt=card.querySelector('p.muted');
    const u=rows();
    if(!u&&FAIL){if(nt)nt.textContent='⚠ いまは、みんなのEXPを読みこめませんでした（'+FAIL+'）。この端末の分だけを出しています。［🔄 最新にする］でもう一度読みます。';return r}
    if(!u){tb.innerHTML='<tr><td class="muted">みんなのEXPを読みこんでいます…</td></tr>';load(0).then(()=>{if(tab==='rank')render()});return r}
    const me0=uid(),L=Object.keys(u).map(id=>Object.assign({id},u[id])).filter(x=>(+x.x||0)>0||x.id===me0).sort((a,b)=>(b.x||0)-(a.x||0));
    let show=L.slice(0,30);const mi=L.findIndex(x=>x.id===me0);if(mi>=30)show.push(L[mi]);
    tb.innerHTML=show.length?show.map(x=>`<tr class="${x.id===me0?'me':''}"><td class="n">${L.indexOf(x)+1}</td><td>${E(x.n)}${x.tr?' <span class="tag" style="background:#d9efc2">トレーナー</span>':''} <span class="muted">Lv${+x.lv||1}</span></td><td class="r">${Math.round(+x.x||0).toLocaleString()}</td></tr>`).join(''):'<tr><td class="muted">今週はまだだれも記録していません。最初の1人になろう！</td></tr>';
    if(nt)nt.textContent='アプリに登録したジムのみんな（ゲストとトレーナー）の今週のEXPです。トレーナーは1人1行（自分のトレーニングの分）。番付は毎週土曜の朝4時にリセット。ベテランも初心者も、毎週横一線から。';
  }catch(e){console.warn('minna',e)}
  return r;
};

// ---- ボスの画面：ジム全員の今週EXPでダメージを数える（2026-11-30 MITSUさん「ジム全員の今週のEXPと出ているが、自分のEXPだけ」）----
// 前は端末の中のデータ（自分＋見本）だけで数えていた。番付と同じ集計（rankAgg の1ドキュメント）を使う＝読みこみは増えない。
// 2026-12-04 MITSUさん③：
//  ・HPは「先週EXPを1以上とった人数×300（最低3000）」で、その週はずっと同じ（kqrules.js bossMax）。
//    前は「今週の行の数×300」で、週のとちゅうで人が増えるとHPも増え、12/3にたおしたボスが12/4にHP約15%で復活していた。
//    先週の集計は、その週に1回だけ読む（端末に S.bossMax[週] として残す）。
//  ・一度たおしたら、その週はずっと討伐ずみ（S.bossDown[週]）。
//  ・たおしたら、その週にEXPを1以上とった人に 🎁 全能力+25（合計+100EXP）とごほうびごはん（1週1回、S.bossGot[週]）。
//  ・「ボスのHPはジムの人数×300」の説明とHPの数字は、テスト期間（kqcfg/join.open）の間とトレーナーだけに出す。
//    テスト期間が終わったら、ゲストには「残りHP ○%」だけ（ジムの人数を逆算できないように）。
const BOSS_PER=R.BOSS_PER;
let maxP=null;
async function bossMaxFor(wk){S.bossMax=S.bossMax||{};if(S.bossMax[wk])return S.bossMax[wk];if(maxP)return maxP;
  maxP=(async()=>{try{const prev=await readWk(wk-1);const mx=R.bossMax(prev);S.bossMax={[wk]:mx,[wk-1]:S.bossMax[wk-1]};save();return mx}catch(e){console.warn('rankAgg boss prev',e);return null}finally{maxP=null}})();return maxP}
// テスト期間か（1日1回だけ読む。読めない時は「テスト期間でない」＝出さない方にたおす）
let TOPEN=null;try{const c=JSON.parse(localStorage.getItem('kq-joinopen')||'null');if(c&&c.d===new Date().toDateString())TOPEN=c.v}catch(e){}
async function testOpen(){if(TOPEN!=null)return TOPEN;try{const d=await db().doc('kqcfg/join').get();TOPEN=!!(d.exists&&d.data().open===true)}catch(e){TOPEN=false}try{localStorage.setItem('kq-joinopen',JSON.stringify({d:new Date().toDateString(),v:TOPEN}))}catch(e){}return TOPEN}
const showNum=()=>AUTH.role==='trainer'||TOPEN===true;
window.kqBossInfo=()=>{if(!live())return null;const u=rows();if(!u)return null;const wk=weekNo(),mx=(S.bossMax||{})[wk];if(!mx)return null;
  const st=R.bossState(u,mx,(S.bossDown||{})[wk]);if(st.dead&&!(S.bossDown||{})[wk]){S.bossDown=S.bossDown||{};S.bossDown[wk]=Date.now();save()}return st};
function bossGift(wk,dead,myR){S.bossGot=S.bossGot||{};if(!dead||S.bossGot[wk]||!R.bossGiftOk(myR))return false;const ms=myMembers(),m=ms.find(x=>x.tr)||ms[0];if(!m)return false;
  S.bossGot[wk]=Date.now();const fk=Object.keys(FOODS).filter(k=>!FOODS[k].cat),gift=fk[hashStr('boss'+wk)%fk.length];
  ['str','end','tec','grit'].forEach(k=>m.stats[k]+=R.BOSS_GIFT/4);try{giveFood(m,gift)}catch(e){}
  S.feed.unshift({id:S.nextId++,who:m.id,text:`⚔ 今週のボスをジムのみんなでたおした！ 討伐のごほうび 全能力+${R.BOSS_GIFT/4}（合計+${R.BOSS_GIFT} EXP）と「${FOODS[gift].name}」`,xp:R.BOSS_GIFT,stat:'grit',t:Date.now(),cheers:[]});save();
  let n2=0;const show=()=>{const o=document.getElementById('ov'),c=document.getElementById('bbcel');if((o&&!o.hidden||c&&!c.hidden)&&n2++<90)return setTimeout(show,1000);try{overlay('⚔ ボス討伐成功！',`ジムのみんなで今週のボスをたおしました！ 今週EXPを1以上とったあなたに、全能力+${R.BOSS_GIFT/4}（合計+${R.BOSS_GIFT} EXP）と「${FOODS[gift].name}」のごほうび！`)}catch(e){}};show();return true}
function bossCheck(){try{const I=kqBossInfo();if(I&&I.dead)bossGift(weekNo(),true,(rows()||{})[uid()]||myRow())}catch(e){console.warn('boss gift',e)}}
window.kqBossCheck=bossCheck;
if(typeof vBoss==='function'){const _vBoss=vBoss;vBoss=function(){
  const r=_vBoss.apply(this,arguments);if(!live())return r;
  try{const v=document.getElementById('view'),box=v.querySelector('.card.boss');if(!box)return r;const hpEl=box.querySelector('.hp i'),txt=hpEl&&hpEl.parentNode.nextElementSibling,ct=box.querySelector('.contrib'),lab=ct&&ct.previousElementSibling,note=box.nextElementSibling;
    const wk=weekNo();if(TOPEN==null)testOpen().then(()=>{if(typeof tab!=='undefined'&&tab==='boss')render()});
    if(!(S.bossMax||{})[wk]){if(txt)txt.textContent='ボスのHPを読みこんでいます…';bossMaxFor(wk).then(x=>{if(x&&typeof tab!=='undefined'&&tab==='boss')render()});}
    const I=kqBossInfo();
    if(!I){if(FAIL){if(txt)txt.textContent='⚠ いまは、みんなのEXPを読みこめませんでした（'+FAIL+'）。［🔄 最新にする］でもう一度読みます。'}else if((S.bossMax||{})[wk]){if(txt)txt.textContent='みんなのEXPを読みこんでいます…';load(0).then(()=>{if(typeof tab!=='undefined'&&tab==='boss')render()})}return r}
    const me0=uid(),num=showNum();if(hpEl)hpEl.style.width=(I.ratio*100)+'%';
    if(txt)txt.innerHTML=!I.dead?(num?`残りHP ${I.hp.toLocaleString()}／${I.max.toLocaleString()}（${Math.round(I.ratio*100)}%）<br>みんなの今週EXP 合計 <b>${I.dmg.toLocaleString()}</b>`:`残りHP <b>${Math.max(1,Math.round(I.ratio*100))}%</b>　みんなの力で、あと少し！`)
      :`⚔ 討伐成功！ ジムのみんなでボスをたおしました！<br><small>今週EXPを1以上とった人に 🎁 全能力+${R.BOSS_GIFT/4}（合計+${R.BOSS_GIFT} EXP）＋ごほうびごはん（1週に1回）。今週はもう復活しません。</small>`;
    const S2=I.L.filter(x=>(+x.x||0)>0).sort((a,b)=>(b.x||0)-(a.x||0));let sh=S2.slice(0,10);const mi=S2.find(x=>x.id===me0);if(mi&&!sh.includes(mi))sh.push(mi);const mx=Math.max(1,...sh.map(x=>+x.x||0));
    if(lab)lab.textContent=num?`ジムのみんなの活躍（今週EXPの多い順・${S2.length}人）`:'ジムのみんなの活躍（今週EXPの多い順）';
    if(ct)ct.innerHTML=sh.length?sh.map(x=>`<div><span>${E(x.n)}${x.id===me0?'（あなた）':''}</span><s style="width:${(+x.x||0)/mx*100}%"></s><span class="muted" style="text-align:right">${Math.round(+x.x||0).toLocaleString()}</span></div>`).join(''):'<div class="muted">今週はまだだれも記録していません。最初の一撃をいれよう！</div>';
    if(note&&note.classList.contains('muted'))note.textContent=num
      ?`アプリに登録したジムのみんな（ゲストとトレーナー）の今週のEXP合計が、ボスへのダメージになります（番付と同じ数字）。ボスのHPは「先週EXPを1以上とった人数×${BOSS_PER}（最低${R.BOSS_MIN.toLocaleString()}）」で、週のとちゅうでは変わりません。たおしたら、今週EXPを1以上とった人にごほうび。毎週土曜の朝4時に新しいボスになります。${AUTH.role==='trainer'&&TOPEN===false?'（👔 この説明とHPの数字はトレーナーだけに見えています。ゲストには残りHPの%だけ）':''}`
      :`ジムのみんなの今週のEXP合計が、ボスへのダメージになります。たおしたら、今週EXPを1以上とった人にごほうび！ 毎週土曜の朝4時に新しいボスになります。`;
    const bc=document.getElementById('bc');if(bc&&typeof drawBoss==='function')drawBoss(bc,I.ratio);
    if(I.dead)setTimeout(bossCheck,300);
  }catch(e){console.warn('minna boss',e)}
  return r}}

// ---- キタ酒場：ログイン中は見本（テスト）のデータを出さない（2026-12-04 MITSUさん①「実際の利用時にどう表示されるか確認したい」）----
// 前の一覧は、この端末の中の見本のゲスト（ゲスト06〜79など）の記録だった。ログインした人には、番付と同じ集計（rankAgg の1ドキュメント、読みこみは増えない）から、
// 「今日EXPをもらったジムのみんな」を出す。記録の中身（体重・食事・こころの天気など）は出さない。名前・Lv・今週EXP・時刻だけ。
// ログインしていないお試しの画面は、今まで通り見本を出す。
if(typeof vFeed==='function'){const _vFeed=vFeed;vFeed=function(){if(!live())return _vFeed.apply(this,arguments);
  const v=document.getElementById('view');const u=rows();const t0=new Date();t0.setHours(0,0,0,0);const me0=uid();
  if(!u){v.innerHTML=`<h2>キタ酒場（今日の顔ぶれ）</h2><p class="muted">${FAIL?'⚠ いまは、みんなの記録を読みこめませんでした（'+E(FAIL)+'）。［🔄 最新にする］でもう一度読みます。':'みんなの記録を読みこんでいます…'}</p>`;if(!FAIL)load(0).then(()=>{if(typeof tab!=='undefined'&&tab==='feed')render()});return}
  const L=Object.keys(u).map(id=>Object.assign({id},u[id])).filter(x=>x.id!==me0&&(+x.t||0)>=t0.getTime()&&(+x.x||0)>0).sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,40);
  v.innerHTML=`<h2>キタ酒場（今日の顔ぶれ）</h2><p class="muted" style="margin-top:-6px">今日キタエル・クエストでEXPをもらった、ジムのみんなです（あなたは出ません）。記録の中身（体重・食事・気持ちなど）は出ません。</p>
  <div class="stack">${L.length?L.map(x=>`<div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div style="flex:1 1 140px;min-width:0"><b>${E(x.n)}</b>${x.tr?' <span class="tag" style="background:#d9efc2">トレーナー</span>':''} <span class="muted">Lv${+x.lv||1}</span><div class="muted" style="font-size:12px">${ago(+x.t||Date.now())}に記録</div></div>
    <div style="white-space:nowrap">今週 <b>${Math.round(+x.x||0).toLocaleString()}</b> EXP</div></div>`).join(''):'<div class="card muted">今日はまだ、ほかのだれも記録していません。<br>トレーニングや宿題を記録すると、みんなのキタ酒場に名前が出ます。</div>'}</div>
  <p class="muted" style="font-size:12px">🧪 見本（テスト）のゲストの記録は出していません。</p>`}}

// ---- 記録した時：週のはじめの数字を先に決めてから、自分の1行を書きなおす ----
const _gain=gain;gain=function(m){if(live()&&isMine(m))try{wx(m)}catch(e){}const r=_gain.apply(this,arguments);if(live()&&isMine(m))try{push()}catch(e){}return r};

// ログインした人は、本当の日付の週で数える（お試しの「来週にしてみる」でずらした分はもどす）
function boot(){if(S.dayShift){S.dayShift=0;save()}myMembers().forEach(wx);push();load(1).then(()=>{bossMaxFor(weekNo()).then(()=>bossCheck());if(typeof tab!=='undefined'&&(tab==='rank'||tab==='boss'||tab==='feed'))render()})}
let tries=0;const bt=setInterval(()=>{tries++;if(live()&&AUTH.name!=null){clearInterval(bt);try{boot()}catch(e){console.warn(e)}}else if(tries>40)clearInterval(bt)},1500);
kqAuto('minna',()=>load(0).then(()=>{if((S.bossMax||{})[weekNo()])bossCheck();if(typeof tab!=='undefined'&&(tab==='rank'||tab==='boss'||tab==='feed'))render()}));
window.kqAggLoad=load;window.kqAggRows=rows;
})();
