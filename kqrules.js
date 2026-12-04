// ===== キタエル・クエスト：数え方の決まり（2026-12-04 MITSUさん「確認6点」）=====
// 数える所はここ1か所だけ（共通ルール16の②）。画面のファイル（minna.js・farm.js・quest.js・body.js）はここを使う。
// node でもそのまま動く（tests/kqrules.test.js が公開の前に必ず確かめる）。読みこみ・書きこみはしない。AIなし・費用0。
(function(root){
'use strict';
const D=864e5;

// ---------------- ③ 今週のボス ----------------
// ・ダメージ＝ジムのみんなの今週EXPの合計（番付と同じ rankAgg の1ドキュメント）
// ・HP＝「先週EXPを1以上とった人数」×300（最低3000）。週のとちゅうで人が増えてもHPは変わらない
//   （前は「今週の人数」×300で、あとから人が増えるとHPも増え、たおしたボスが復活していた＝12/3討伐→12/4にHP約15%）
// ・一度たおしたら、その週はずっと「討伐ずみ」（down）。ごほうびは、その週にEXPを1以上とった人だけ
const BOSS_PER=300,BOSS_MIN=3000,BOSS_GIFT=100;
function bossMax(prevRows){const n=Object.keys(prevRows||{}).filter(id=>(+(prevRows[id]||{}).x||0)>=1).length;return Math.max(BOSS_MIN,n*BOSS_PER)}
function bossState(rows,max,down){const L=Object.keys(rows||{}).map(id=>Object.assign({id},rows[id]));const dmg=L.reduce((a,x)=>a+Math.max(0,+x.x||0),0);
  const dead=!!down||dmg>=max;return {L,dmg,max,hp:dead?0:Math.max(0,max-dmg),ratio:dead?0:Math.max(0,max-dmg)/max,dead}}
function bossGiftOk(row){return !!row&&(+row.x||0)>=1}

// ---------------- ④ 畑のなかま ----------------
// 4人の畑で、今週の来館を合わせて数える。4回で「実った」、6回で「大豊作」（2026-12-04 MITSUさん「週に2回来るゲストが少ない。4人で週4〜6回」）
const FARM_GOAL=4,FARM_BIG=6,FARM_XP=80,FARM_BIG_XP=40,FARM_MAX=4;
// u＝farm/now の u（1人1行 {n,want,wk,v,t}）。ids＝畑のメンバーの本人ID。wk＝今週の番号。先週の数（wk がちがう行）は数えない
function farmTotal(u,ids,wk){return (ids||[]).reduce((a,id)=>{const r=(u||{})[id];return a+(r&&r.wk===wk?Math.max(0,Math.min(7,+r.v||0)):0)},0)}
function farmStage(n){return n>=FARM_BIG?2:n>=FARM_GOAL?1:0}
// 組み分け待ち＝「入る」を押していて、どの畑にもまだ入っていない人
function farmWaiting(u,g){const inF=new Set();Object.keys(g||{}).forEach(k=>((g[k]||{}).ids||[]).forEach(id=>inF.add(id)));return Object.keys(u||{}).filter(id=>u[id]&&u[id].want===true&&!inF.has(id))}
// 来る時間帯が近い順にならべて、4人ずつ。最後が1人だけなら、前の組に入れる
function farmGroups(ids,hourOf){const w=ids.slice().sort((a,b)=>(hourOf(a)||12)-(hourOf(b)||12));const gs=[];for(let i=0;i<w.length;i+=FARM_MAX)gs.push(w.slice(i,i+FARM_MAX));if(gs.length>1&&gs[gs.length-1].length<2)gs[gs.length-2].push(...gs.pop());return gs}

// ---------------- ⑥ トレーナーからのクエスト ----------------
// トレーナーがえらんだ「数える行動」を、送った時から7日間、ゲストのアプリで数える
const QUEST_KINDS=[
  ['visit','🚪 ジムに来る（入室）','回来館しよう'],
  ['hw','📝 宿題を「✅ 1回やった！」','回 宿題をやろう'],
  ['train','🏋 トレーニングを記録','回 トレーニングを記録しよう'],
  ['meal','🍽 食事を記録','回 食事を記録しよう'],
  ['body','💗 からだ美人を測る','回 からだを測ろう'],
  ['kokoro','🌈 こころの天気をつける','回 こころの天気をつけよう'],
  ['free','✍ 自由（アプリでは数えない）','']
];
const QUEST_DAYS=7;
const qEnd=q=>(+q.t||0)+QUEST_DAYS*D;
// ctx = {visits:[来館した日 'YYYY-M-D' または 'YYYY-MM-DD'], hw:[宿題の報告の時刻], train:[…], meal:[…], body:[…], kokoro:[…]}
function dOf(k){const a=String(k).split('-').map(Number);return new Date(a[0],a[1]-1,a[2]).getTime()}
function questCount(q,ctx){if(!q||q.k==='free')return null;const a=+q.t||0,b=qEnd(q),c=ctx||{};
  if(q.k==='visit'){const s=new Set();(c.visits||[]).forEach(v=>{const t=dOf(v),day=new Date(t);const key=day.getFullYear()+'-'+(day.getMonth()+1)+'-'+day.getDate();/* 送った日も数える */if(t+D>a&&t<b)s.add(key)});return s.size}
  return (c[q.k]||[]).filter(t=>t>=a&&t<b).length}
function questDone(q,ctx){const n=questCount(q,ctx);return n!=null&&n>=(+q.n||1)}
function questLive(q,now){return !!q&&(now==null?Date.now():now)<qEnd(q)}

// ---------------- ⑤ からだ美人のお野菜カード ----------------
// どの野菜が届いたかを、ゲストとトレーナーで同じにする（記録のIDと送った時刻から決める。端末がちがっても同じカード）
function hashStr(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function vegCard(recId,t,vegs){if(!vegs||!vegs.length)return null;return vegs[hashStr(recId+':'+t)%vegs.length]}

const API={D,BOSS_PER,BOSS_MIN,BOSS_GIFT,bossMax,bossState,bossGiftOk,FARM_GOAL,FARM_BIG,FARM_XP,FARM_BIG_XP,FARM_MAX,farmTotal,farmStage,farmWaiting,farmGroups,QUEST_KINDS,QUEST_DAYS,qEnd,questCount,questDone,questLive,vegCard,hashStr};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.kqR=API;
})(typeof window!=='undefined'?window:this);
