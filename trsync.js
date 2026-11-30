// ===== 💪 トレーナー自身のトレーニング記録を、どの端末でも同じにする（2026-11-30 佐々木美香トレーナー「自分のトレーニングも入力したが、EXPに反映されていない」）=====
// 原因：冒険者のEXP（自分のトレーニング）は、記録した端末の中（localStorage）だけにあった。
//   iPhoneは「LINEの中のブラウザ」「Safari」「ホーム画面のアイコン」がそれぞれ別の保存場所なので、ちがう入口で開くとEXPが増えていないように見えた。
// しくみ：
//  ・管理ページの［💪 自分のトレーニング］で記録した時、その1件を sprof/{本人ID}.my に小さく残す（{i:番号, t:時刻, x:EXP, s:能力, k:記録の文60字}）。
//    sprof は前からある「スタッフのプロフィール」（本人だけが書ける・トレーナーだけが読める）。ゲストの名前・体の数字は入れない。
//  ・ほかの端末で開いた時、まだ入っていない記録を、その端末の冒険者EXP・キタ酒場に足す（2重にしない）。
//  ・前からこの端末にある記録（リセットより後）も、最初の1回だけ sprof に送る。
//  ・スタッフLv（💖 げんき）にも「💪 自分のトレーニング記録」×10EXP（1日3回まで）で入る（staff.js myTrCount）。
//  ・読みこみは、ログインした時に1回（sprof/{本人ID} の1件）だけ。書くのは記録した時だけ。AIなし・費用0。Firestoreルールの変更なし。
(function(){
if(typeof S==='undefined'||typeof gain!=='function'||typeof ADMIN==='undefined')return;
const KEEP=300;
const ok=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&AUTH.role==='trainer'&&window.firebase&&firebase.apps&&firebase.apps.length);
const ref=()=>firebase.firestore().doc('sprof/'+AUTH.user.uid);
const nm=()=>{try{return TN()}catch(e){return ''}};
const meTr=()=>{const n=nm();if(!n||typeof trMember!=='function')return null;return trMember(n)};
const resetT=()=>{try{const r=window.kqTrResetCur&&kqTrResetCur();return (r&&r.t)||0}catch(e){return 0}};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let done=0,busy=0;
async function push(list){if(!ok()||!list.length)return;try{await ref().set({name:nm(),my:firebase.firestore.FieldValue.arrayUnion(...list)},{merge:true})}catch(e){console.warn('trsync push',e)}}
// 記録した時：いちばん新しいキタ酒場の1件が自分のトレーニングなら、送る
const _g=gain;gain=function(m,stat,xp,text,extra){const r=_g.apply(this,arguments);
  try{if(ADMIN&&ok()&&m&&m.tr&&m.name===nm()&&!(extra&&extra.by)){const p=(S.feed||[])[0];if(p&&p.who===m.id&&p.xp>0&&!p.cid){p.cid=rid();save();push([{i:p.cid,t:p.t,x:p.xp,s:p.stat,k:String(p.text||'').slice(0,60)}])}}}catch(e){console.warn('trsync',e)}
  return r};
// ログインした時：ほかの端末の記録を入れる・この端末の古い記録を送る
async function sync(){if(done||busy||!ok()||!ADMIN)return;/* EXPのリセット（index.html trResetApply）がこの端末でまだなら、先にそちらを待つ（入れた分が0に戻らないように） */try{const r=window.kqTrResetCur&&kqTrResetCur();if(r&&r.adv&&(S.trResetSeen||0)<r.t)return}catch(e){}const m=meTr();if(!m)return;busy=1;
  try{const d=await ref().get(),cloud=((d.exists&&d.data().my)||[]).filter(z=>z&&z.i),t0=resetT();
   const have=new Set((S.feed||[]).map(p=>p.cid).filter(Boolean)),add=cloud.filter(z=>!have.has(z.i)&&z.t>t0&&z.x>0&&BUDDY_OK(z.s));
   let n=0;add.sort((a,b)=>a.t-b.t).forEach(z=>{m.stats[z.s]+=z.x;m.weekXp=(m.weekXp||0)+z.x;/* 先週より前の分は kqBackfill（kiroku.js）が今週のEXPから引き、グラフ（daily）に入れる */
     if(z.t<Date.now()-6e4&&window.kqBackfill)kqBackfill(m,z.t,z.x);
     S.feed.push({id:S.nextId++,who:m.id,text:z.k+'（📱 別の端末で記録）',xp:z.x,stat:z.s,t:z.t,cheers:[],cid:z.i});n++});
   if(n)S.feed.sort((a,b)=>(b.t||0)-(a.t||0));
   // この端末にだけある記録（リセットより後）を送る
   const up=(S.feed||[]).filter(p=>p.who===m.id&&p.xp>0&&!p.cid&&(p.t||0)>t0&&!p.tn).slice(0,KEEP);up.forEach(p=>p.cid=rid());
   if(n||up.length)save();
   if(up.length)await push(up.map(p=>({i:p.cid,t:p.t,x:p.xp,s:p.stat,k:String(p.text||'').slice(0,60)})));
   // 多くなったら古いものを消す（新しい300件だけ残す）
   if(cloud.length+up.length>KEEP+50){try{const all=cloud.concat(up.map(p=>({i:p.cid,t:p.t,x:p.xp,s:p.stat,k:String(p.text||'').slice(0,60)}))).sort((a,b)=>b.t-a.t).slice(0,KEEP);await ref().set({my:all},{merge:true})}catch(e){console.warn(e)}}
   done=1;if(n){try{toast(`📱 ほかの端末で記録した自分のトレーニング ${n}件を入れました`)}catch(e){}try{render()}catch(e){}}}
  catch(e){console.warn('trsync',e)}busy=0}
function BUDDY_OK(s){return ['str','end','tec','grit'].includes(s)}
window.kqTrSync=sync;
setTimeout(sync,5000);setInterval(()=>{if(!done)sync()},20000);
})();
