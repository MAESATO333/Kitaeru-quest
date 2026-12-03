// 📌 キタエル掲示板を、ゲストとトレーナーのみんなで共有する（2026-11-28 MITSUさん「トレーナー側からゲストの書き込みは見れません。逆も同じ」）
//   前は書きこみが その端末の中（localStorage の S.board）だけで、ほかの人には見えなかった。
//   ログインしている時は Firestore `board` に1件ずつ保存して、みんなが同じ掲示板を見る。
//   読みこみ：掲示板をひらいた時だけ、新しい順に30件（［もっと見る］で30件ずつ）。時間割（kqAuto）と［🔄 最新にする］で読み直す。ポーリング・全件読みはしない。
//   匿名の投稿は、掲示板には名前を入れない。本人の名前は `boardWho`（トレーナーだけ読める）に入れる。
//   動画は今まで通り、投稿した端末で画面をひらいている間だけ（保存場所 Storage を使わない＝費用0）。
(function(){
const N=30;
const K={list:null,more:false,last:null,busy:null,err:'',who:{},whoAsk:{}};
function FS(){return firebase.firestore()}
K.on=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
K.uid=()=>K.on()?AUTH.user.uid:'';
K.tr=()=>!!(window.AUTH&&AUTH.on&&AUTH.role==='trainer');
function fromDoc(d){const x=d.data()||{};return {id:d.id,fs:1,uid:x.uid||'',name:x.nm||'',byT:x.byT||null,hk:!!x.hk,anon:!!x.anon,cat:x.cat||'etc',text:x.text||'',img:x.img||'',vid:x.vid?1:0,love:Array.isArray(x.love)?x.love:[],t:x.t||0,ed:x.ed||0}}
function paint(){try{if(typeof tab!=='undefined'&&tab==='board'&&window.bList)window.bList()}catch(e){console.warn('board paint',e)}try{if(window.kqEntRow&&document.getElementById('entrow'))window.kqEntRow()}catch(e){}}
// 匿名の投稿の本人（トレーナーだけ）。読んだものは覚えておく
function askWho(){if(!K.tr()||!K.list)return;const ids=K.list.filter(x=>x.anon&&!(x.id in K.who)&&!K.whoAsk[x.id]).map(x=>x.id).slice(0,30);if(!ids.length)return;
  ids.forEach(id=>K.whoAsk[id]=1);
  Promise.all(ids.map(id=>FS().doc('boardWho/'+id).get().then(d=>{K.who[id]=d.exists?(d.data().nm||''):''},()=>{}))).then(paint)}
// 新しい順に30件だけ読む（force の時は時間割に関係なく読み直す）
K.load=function(force){if(!K.on())return Promise.resolve();if(!force&&K.list&&kqFresh('board'))return Promise.resolve();if(K.busy)return K.busy;
  K.busy=FS().collection('board').orderBy('t','desc').limit(N).get().then(s=>{K.list=s.docs.map(fromDoc);K.last=s.docs[s.docs.length-1]||null;K.more=s.docs.length===N;K.err='';kqMark('board');K.busy=null;paint();askWho()},
    e=>{console.warn('board',e);K.err=(e&&e.code)||'error';K.busy=null;paint()});
  if(!K.auto){K.auto=1;kqAuto('board',()=>{if(typeof tab!=='undefined'&&tab==='board')K.load(true)})}
  return K.busy};
// ［もっと見る］：前の30件
K.loadMore=function(){if(!K.on()||!K.last||K.busy)return Promise.resolve();
  K.busy=FS().collection('board').orderBy('t','desc').startAfter(K.last).limit(N).get().then(s=>{const have=new Set(K.list.map(x=>x.id));s.docs.map(fromDoc).forEach(x=>{if(!have.has(x.id))K.list.push(x)});K.last=s.docs[s.docs.length-1]||K.last;K.more=s.docs.length===N;K.busy=null;paint();askWho()},
    e=>{console.warn('board more',e);K.busy=null;toast('前の書きこみを読みこめませんでした')});return K.busy};
// 写真は掲示板用に小さくする（Firestoreの1件の大きさの上限のため。だいたい30万字まで）
function small(src){return new Promise(res=>{if(!src||src.length<=300000)return res(src||'');const im=new Image();im.onload=()=>{let w=640,q=.6,out=src;for(let i=0;i<4;i++){const k=Math.min(1,w/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<=300000)break;w=Math.round(w*.8);q=Math.max(.4,q-.08)}res(out.length<=300000?out:'')};im.onerror=()=>res('');im.src=src})}
// 1件投稿する。x={byT,hk,anon,cat,text,img,vid}
K.put=async function(x){const id=Date.now()+'_'+Math.random().toString(36).slice(2,7),t=Date.now(),nm=(AUTH.name||'').slice(0,30);
  if(!x.anon&&!nm&&!AUTH.owner)throw {code:'no-name'};
  const img=await small(x.img||'');if(x.img&&!img)throw {code:'img-big'};
  const d={uid:K.uid(),nm:x.anon?'':nm,byT:x.byT||'',hk:!!x.hk,anon:!!x.anon,cat:x.cat||'etc',text:(x.text||'').slice(0,300),img,vid:!!x.vid,love:[],t};
  const b=FS().batch();b.set(FS().doc('board/'+id),d);if(x.anon)b.set(FS().doc('boardWho/'+id),{uid:K.uid(),nm,t});await b.commit();
  const y=fromDoc({id,data:()=>d});if(x.anon)K.who[id]=nm;K.list=[y].concat(K.list||[]);paint();return y};
K.love=async function(id){const x=(K.list||[]).find(x=>x.id===id);if(!x||x.uid===K.uid()||x.love.includes(K.uid()))return false;
  await FS().doc('board/'+id).update({love:firebase.firestore.FieldValue.arrayUnion(K.uid())});x.love=x.love.concat([K.uid()]);paint();return true};
K.del=async function(id){const x=(K.list||[]).find(x=>x.id===id);if(!x)return;const b=FS().batch();b.delete(FS().doc('board/'+id));if(x.anon)b.delete(FS().doc('boardWho/'+id));
  try{await b.commit()}catch(e){if(!x.anon)throw e;await FS().doc('board/'+id).delete()}
  K.list=K.list.filter(y=>y.id!==id);paint()};
// ✏️ 自分の投稿を直す（2026-12-03 MITSUさん⑤）。直せるのは本人だけ・文と写真だけ（ルールでも text・img・ed 以外は変えられない）。1回の保存で書き込み1回
K.edit=async function(id,y){const x=(K.list||[]).find(x=>x.id===id);if(!x||x.uid!==K.uid())throw {code:'not-own'};
  const img=await small(y.img||'');if(y.img&&!img)throw {code:'img-big'};const text=(y.text||'').slice(0,300);if(!text&&!img&&!x.vid)throw {code:'empty'};
  const ed=Date.now();await FS().doc('board/'+id).update({text,img,ed});Object.assign(x,{text,img,ed});paint();return x};
window.KQB=K;
})();
