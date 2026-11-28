// ===== 📣 333GYMニュースを、ゲスト全員のスマホに届ける（MITSUさん 2026-11-27）=====
// それまでのニュース（S.news）は配信した端末の中だけに保存され、ゲストのスマホには届いていなかった。
// ・管理画面の［📣 ゲスト全員に配信する］で Firestore news/{id} にも保存（📌固定・消すも同じく反映）。
// ・ログイン中は news を読みこんで、この端末のニュース一覧（S.news）に足す（📣 ニュースの行・ニュース画面にそのまま出る）。
// ・配信した端末にだけ残っていたニュース（例：年末年始のお知らせ）は、配信したトレーナーが管理画面を開いた時に1回だけ送り直す。
// ・ルール：読めるのはログインした会員・トレーナー。書けるのはトレーナー。消せるのは代表者と配信した本人。
// ・読み込みは画面を開いた時と、60秒以上たってからだけ（軽さ）。費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof window.kqNEWS!=='function')return;
const NEWS=window.kqNEWS;
const on=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const isTr=()=>on()&&AUTH.role==='trainer';
const fs=()=>firebase.firestore();
const FRESH=60000;let at=0,busy=0,migrated=0;
const clean=n=>({title:String(n.title||'').slice(0,40),body:String(n.body||'').slice(0,600),pin:!!n.pin,tn:String(n.tn||'').slice(0,20),fromUid:AUTH.user.uid,t:+n.t||Date.now()});
window.kqNewsPush=n=>{if(!isTr())return;fs().collection('news').add(clean(n)).then(r=>{n.fid=r.id;try{save()}catch(e){}}).catch(e=>{console.warn('news',e);alert('ゲストに届けられませんでした：'+(e.code||e.message)+'\nFirebaseのルールの貼りかえが必要かもしれません')})};
window.kqNewsPin=n=>{if(!isTr()||!n.fid)return;fs().collection('news').doc(n.fid).update({pin:!!n.pin}).catch(e=>console.warn('news pin',e))};
window.kqNewsDel=n=>{if(!isTr()||!n.fid)return;fs().collection('news').doc(n.fid).delete().catch(e=>{console.warn('news del',e);alert('ゲストの画面から消せませんでした：'+(e.code||e.message))})};
async function load(force){if(!on()||busy||(!force&&(kqFresh('news')||Date.now()-at<FRESH)))return;busy=1;
 try{const r=await fs().collection('news').orderBy('t','desc').limit(50).get(),R={};r.forEach(x=>{R[x.id]=x.data()});at=Date.now();kqMark('news');
  const L=NEWS();let ch=false;
  // 消されたもの
  const keep=L.filter(n=>!n.fid||R[n.fid]);if(keep.length!==L.length){S.news=keep;ch=true}
  // 新しいもの・固定の変更
  Object.entries(R).forEach(([id,d])=>{const n=NEWS().find(x=>x.fid===id);if(n){if(!!n.pin!==!!d.pin){n.pin=!!d.pin;ch=true}return}
   NEWS().push({id:'f_'+id,fid:id,t:+d.t||Date.now(),tn:d.tn||'',title:d.title||'',body:d.body||'',pin:!!d.pin});ch=true});
  // 配信した端末にだけ残っていたニュースを、配信した本人が1回だけ送り直す（見本の「試作版スタート」と自動ニュースは送らない）
  if(isTr()&&!migrated){migrated=1;const me=TN(),T=Object.values(R).map(d=>d.title+'|'+d.t);
   NEWS().filter(n=>!n.fid&&!n.auto&&n.id!==1&&n.tn===me&&!T.includes(n.title+'|'+n.t)).forEach(n=>window.kqNewsPush(n))}
  if(ch){try{save()}catch(e){}try{if(typeof tab!=='undefined'&&tab==='news')render();else if(window.kqNewsLine)kqNewsLine()}catch(e){}}}
 catch(e){console.warn('news load',e)}busy=0}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{load()}catch(e){}return r};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{load()}catch(e){}});
})();
