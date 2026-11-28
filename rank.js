// ===== キタエル・クエスト v190：番付のお知らせ🏆（MITSUさん 2026-11-23）=====
// ・今週のEXPで「ジム全体の番付」を出し、上位（トップ10）に入っていたら「いま○位！」と知らせる
// ・「あと○EXPで○位」「あと○EXPでトップ10入り」「あと○EXPで表彰台」を、いつもの記録何回分かで表示
// ・会員の総数は出さない：トップ10の外の人や最下位の人には順位の数字を出さない（○人中は出さない）
// ・ログインしたゲストは Firestore rankWk/{uid} {wk,xp,t}（名前なし・今週のEXPだけ）で全員と比べる。
//   読めない時（ルール未公開・未ログイン）は、この端末のデータで比べる。
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof gain!=='function')return;
const TOPN=10;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=n=>Math.round(n).toLocaleString();
const isG=()=>typeof ADMIN!=='undefined'&&!ADMIN;
const live=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&AUTH.role==='member'&&window.firebase&&firebase.apps&&firebase.apps.length);
const db=()=>firebase.firestore();

// ---- 今週のEXP ----
function myWeek(m){
  if(!live())return m.weekXp||0;
  const wk=weekNo();m.wkStart=m.wkStart||{};if(m.wkStart[wk]==null)m.wkStart[wk]=total(m);
  return Math.max(0,Math.round(total(m)-m.wkStart[wk]));
}

// ---- みんなの今週EXP（自分以外）----
let BOARD=null,BWK=null,BAT=0,loading=false;
async function loadBoard(force){
  if(!live()||loading)return;const wk=weekNo();if(!force&&BWK===wk&&kqFresh('rank'))return;
  loading=true;
  // 2026-11-28 まず「みんなの番付」の集計（rankAgg、1回1ドキュメント・minna.js）を使う。読めない時だけ前の rankWk を読む
  try{if(window.kqAggLoad){const a=await kqAggLoad(force);if(a&&Object.keys(a).length){const b={};Object.keys(a).forEach(k=>{const x=a[k];if(x&&!x.tr&&typeof x.x==='number')b[k]=x.x});BOARD=b;BWK=wk;BAT=Date.now();kqMark('rank');loading=false;return}}}catch(e){console.warn('rankAgg',e)}
  try{const q=await db().collection('rankWk').where('wk','==',wk).get();const b={};q.forEach(d=>{const x=d.data();if(typeof x.xp==='number')b[d.id]=x.xp});BOARD=b;BWK=wk;BAT=Date.now();kqMark('rank')}
  catch(e){console.warn('rankWk',e);BOARD=null}loading=false;
}
let pushT=0,lastXp=-1;
function pushMine(){
  if(!live()||!isG())return;const m=me();if(!m||m.tr)return;const xp=myWeek(m);if(xp===lastXp)return;
  clearTimeout(pushT);pushT=setTimeout(()=>{db().doc('rankWk/'+AUTH.user.uid).set({wk:weekNo(),xp,t:Date.now()}).then(()=>{lastXp=xp}).catch(e=>console.warn('rankWk',e))},3000);
}
function others(m){
  if(live()&&BOARD&&BWK===weekNo()){const u=AUTH.user.uid;return Object.keys(BOARD).filter(k=>k!==u).map(k=>BOARD[k])}
  return S.members.filter(x=>x.id!==m.id&&!x.tr).map(x=>x.weekXp||0);
}

// ---- 順位の計算 ----
// rank：自分より多い人の数＋1（同じEXPは同じ順位）。needTo(r)：その順位に上がるのに必要なEXP
function info(m){
  const xp=myWeek(m),o=others(m).filter(v=>v>0).sort((a,b)=>b-a);
  const rank=1+o.filter(v=>v>xp).length,below=o.some(v=>v<xp),n=o.length+1;
  const needTo=r=>{if(r>=rank)return 0;const v=o[r-1];return v==null?0:Math.max(1,v-xp+1)};
  // ひとつ上のグループ（同点はまとめて抜く）
  let up=null;if(rank>1){const v=o[rank-2];const r=1+o.filter(x=>x>v).length;up={rank:r,need:Math.max(1,v-xp+1)}}
  const show=xp>0&&rank<=TOPN&&(below||rank===1);   // 最下位は数字を出さない（総数が分かってしまうため）
  const top10=rank>TOPN?needTo(TOPN):0;
  return {xp,rank,show,up,top10,podium:rank>3?needTo(3):0,first:rank>1?needTo(1):0,gap2:rank===1&&o.length?xp-o[0]:null,alone:!o.length,n};
}
// いつもの記録1回あたりのEXP（最近の自分の記録から）
function perRec(m){
  const xs=(S.feed||[]).filter(p=>p.who===m.id&&!p.tn&&(p.xp||0)>=5).slice(0,20).map(p=>p.xp);
  if(xs.length>=3)return {v:Math.max(5,Math.round(xs.reduce((a,b)=>a+b,0)/xs.length)),own:true};
  return {v:60,own:false};
}
function times(m,need){const p=perRec(m),k=Math.max(1,Math.ceil(need/p.v));return p.own?`いつもの記録 約${k}回分`:`有酸素30分 約${k}回分`}

// メインのひとこと（見出し）とサブ（ほかの目標）
function lines(m,I){
  const R=[];let head,sub=[];
  if(I.xp<=0){head=`今週はまだ番付に名前がありません。記録して名乗りを上げよう！`;if(I.top10)sub.push(`あと <b>${N(I.top10)} EXP</b>（${times(m,I.top10)}）で <b>トップ10入り</b>`)}
  else if(I.show&&I.rank===1){head=I.alone?`🥇 いま今週の番付 <b>1位</b>！`:`🥇 いま今週の番付 <b>1位</b>！ 2位とは <b>${N(I.gap2)} EXP</b> 差。このままキープ！`}
  else if(I.show){head=`🏆 いま今週の番付 <b>${I.rank}位</b>！ あと <b>${N(I.up.need)} EXP</b>（${times(m,I.up.need)}）で <b>${I.up.rank}位</b>`;
    if(I.podium&&I.up.rank>3)sub.push(`あと <b>${N(I.podium)} EXP</b> で <b>表彰台（3位）</b>`);
    if(I.first&&I.up.rank>1)sub.push(`あと <b>${N(I.first)} EXP</b> で <b>1位</b>`)}
  else if(I.rank<=TOPN&&I.up){head=`🔥 あと <b>${N(I.up.need)} EXP</b>（${times(m,I.up.need)}）で <b>順位アップ</b>！`}
  else if(I.top10){head=`🔥 あと <b>${N(I.top10)} EXP</b>（${times(m,I.top10)}）で <b>トップ10入り</b>！`;if(I.podium)sub.push(`表彰台（3位）までは あと <b>${N(I.podium)} EXP</b>`)}
  else head=`今週の番付、がんばっています！`;
  return {head,sub};
}
const plain=h=>h.replace(/<[^>]+>/g,'');

// ---- 表示 ----
const css=document.createElement('style');css.textContent=`
.rkc{background:linear-gradient(135deg,#fff8e1,#f3fbe4);border:3px solid #f5c542;border-radius:16px;padding:10px 12px;margin:12px 0;color:#4a3b00}
.rkc .rkh{font-size:16px;line-height:1.5}.rkc .rkh b{color:#c0392b}.rkc ul{margin:6px 0 0;padding-left:18px;font-size:13px}.rkc ul b{color:#2f6d2a}
.rkc small{display:block;color:#7a6a2a;font-size:11.5px;margin-top:6px}.rkc .rkt{font-size:12px;font-weight:700;color:#a07800;letter-spacing:.05em}
#rkpop{position:fixed;left:50%;top:12px;transform:translate(-50%,-140%);z-index:9999;width:min(92vw,420px);box-sizing:border-box;background:#fffdf3;border:3px solid #f5c542;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:10px 14px;font-size:14px;line-height:1.5;color:#4a3b00;transition:transform .35s ease;cursor:pointer}
#rkpop.on{transform:translate(-50%,0)}#rkpop b{color:#c0392b}#rkpop .rkt{display:block;font-size:12px;font-weight:700;color:#a07800}`;
document.head.appendChild(css);
function card(m){
  const I=info(m),L=lines(m,I);
  return `<div class="rkc" id="rkc"><div class="rkt">🏆 今週の番付（ジム全体）</div><div class="rkh">${L.head}</div>${L.sub.length?`<ul>${L.sub.map(s=>`<li>${s}</li>`).join('')}</ul>`:''}
  <small>今週のEXP：${N(I.xp)}　・　番付は毎週土曜の朝4時にリセット。トップ10に入ると順位が出ます。</small></div>`;
}
let popT=0;
function pop(title,html){
  let p=document.getElementById('rkpop');if(!p){p=document.createElement('div');p.id='rkpop';p.onclick=()=>p.classList.remove('on');document.body.appendChild(p)}
  p.innerHTML=`<span class="rkt">${E(title)}</span>${html}`;requestAnimationFrame(()=>p.classList.add('on'));clearTimeout(popT);popT=setTimeout(()=>p.classList.remove('on'),6000);
}
function place(){
  if(!isG())return;const m=me();if(!m||m.tr)return;const v=document.getElementById('view');if(!v)return;
  const old=document.getElementById('rkc');if(old)old.remove();
  if(tab==='hero'){const a=document.getElementById('snapgo')||v.querySelector('.scene');const w=document.createElement('div');w.innerHTML=card(m);a?a.after(w.firstElementChild):v.prepend(w.firstElementChild);daily(m)}
  else if(tab==='rank'){const w=document.createElement('div');w.innerHTML=card(m);v.prepend(w.firstElementChild)}
}
// 1日1回、冒険者ページを開いたときにお知らせ
function daily(m){
  if(m.rkDay===dayKey())return;const I=info(m);if(I.xp<=0&&!I.top10)return;if(!I.show&&!I.top10&&!(I.rank<=TOPN&&I.up))return;
  m.rkDay=dayKey();try{save()}catch(e){}const L=lines(m,I);setTimeout(()=>pop('🏆 今週の番付',L.head),900);
}

// ---- 記録したときに順位が上がったらお知らせ ----
const _g=gain;
gain=function(m,stat,xp,text,extra){
  const mine=isG()&&m&&m===me()&&!m.tr;const b=mine?info(m):null;
  const r=_g.apply(this,arguments);
  if(mine){try{const a=info(m);pushMine();
    const upNow=a.show&&(!b.show||a.rank<b.rank),in10=!b.show&&a.rank<=TOPN&&a.show;
    if(upNow){const L=lines(m,a);setTimeout(()=>pop(a.rank===1?'🥇 番付1位になりました！':`🎉 番付 ${a.rank}位にアップ！`,L.head),2400)}
    else if(b.top10&&a.top10&&a.top10<=perRec(m).v){setTimeout(()=>pop('🔥 トップ10まであと少し！',lines(m,a).head),2400)}
    const c=document.getElementById('rkc');if(c)c.outerHTML=card(m);
  }catch(e){console.warn('rank',e)}}
  return r;
};

const _r=render;render=function(){const r=_r.apply(this,arguments);try{place()}catch(e){console.warn('rank',e)}return r};
// ログイン後にみんなのEXPを読みこんで、表示しなおす
async function refresh(force){if(!live()||!isG())return;await loadBoard(force);pushMine();try{place()}catch(e){}}
let tries=0;const boot=setInterval(()=>{tries++;if(live()){clearInterval(boot);refresh(1)}else if(tries>40)clearInterval(boot)},1500);
kqAuto('rank',()=>refresh(0));
window.kqRankInfo=()=>{const m=me();return m?info(m):null};
try{place()}catch(e){}
})();
