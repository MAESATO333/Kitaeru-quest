// 📷 キタエル写真館を、ゲストとトレーナーのみんなで見る（2026-12-04 MITSUさん「次回から不具合は出ない？未来の不具合の可能性含めて修正して」）
//   前は写真が 投稿した端末の中（localStorage 'kq-photos' の PH）だけで、ほかの人には見えなかった（blog・掲示板と同じ「その端末だけ」の作り）。
//   ログインしている時は Firestore `photo/{id}` に1件ずつ保存して、ゲストもトレーナーも同じ写真館を見る。
//   読みこみ：写真館をひらいた時だけ、新しい順に12件（［もっと見る］で12件ずつ。写真は大きいので少なめ）。
//            時間割（kqAuto）と［🔄 最新にする］で読み直す。ポーリング・全件読みはしない。
//   投稿＝会員・トレーナー（本人のIDで・名前は名簿の自分の名前）。消す＝投稿した本人とトレーナー。「愛だね！」は自分を1人足すだけ。
//   写真は小さくして中に入れる（Storageは使わない＝費用0）。動画ファイルは今まで通り、投稿した端末で画面をひらいている間だけ。
(function(){
const N=12;
const K={list:null,more:false,last:null,busy:null,err:''};
function FS(){return firebase.firestore()}
K.on=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
K.uid=()=>K.on()?AUTH.user.uid:'';
K.tr=()=>!!(window.AUTH&&AUTH.on&&(AUTH.role==='trainer'||AUTH.owner));
function fromDoc(d){const x=d.data()||{};return {id:d.id,fs:1,uid:x.uid||'',name:x.nm||'',byT:x.byT||null,cap:x.cap||'',src:x.img||'',kind:x.vid?'video':'image',love:Array.isArray(x.love)?x.love:[],t:x.t||0,st:'ok'}}
K.fromDoc=fromDoc;
// 読みこみが終わったら、写真館の一覧と管理ページの「ゲストの新しい投稿」だけ描き直す（画面は動かさない）
function paint(){try{if(window.phList)window.phList()}catch(e){console.warn('photo paint',e)}}
K.load=function(force){if(!K.on())return Promise.resolve();if(!force&&K.list&&kqFresh('photo'))return Promise.resolve();if(K.busy)return K.busy;
  K.busy=FS().collection('photo').orderBy('t','desc').limit(N).get().then(s=>{K.list=s.docs.map(fromDoc);K.last=s.docs[s.docs.length-1]||null;K.more=s.docs.length===N;K.err='';kqMark('photo');K.busy=null;paint()},
    e=>{console.warn('photo',e);K.err=(e&&e.code)||'error';K.busy=null;paint()});
  if(!K.auto){K.auto=1;kqAuto('photo',()=>{if(typeof tab!=='undefined'&&(tab==='photo'||(window.ADMIN&&tab==='guild')))K.load(true)})}
  return K.busy};
K.loadMore=function(){if(!K.on()||!K.last||K.busy)return Promise.resolve();
  K.busy=FS().collection('photo').orderBy('t','desc').startAfter(K.last).limit(N).get().then(s=>{const have=new Set(K.list.map(x=>x.id));s.docs.map(fromDoc).forEach(x=>{if(!have.has(x.id))K.list.push(x)});K.last=s.docs[s.docs.length-1]||K.last;K.more=s.docs.length===N;K.busy=null;paint()},
    e=>{console.warn('photo more',e);K.busy=null;toast('前の写真を読みこめませんでした')});return K.busy};
function small(src){return new Promise(res=>{if(!src||src.length<=300000)return res(src||'');const im=new Image();im.onload=()=>{let w=900,q=.7,out=src;for(let i=0;i<5;i++){const k=Math.min(1,w/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<=300000)break;w=Math.round(w*.8);q=Math.max(.4,q-.08)}res(out.length<=300000?out:'')};im.onerror=()=>res('');im.src=src})}
// 1件投稿する。x={byT,cap,src,vid}
K.put=async function(x){if(!K.on())throw {code:'not-login'};const nm=(AUTH.name||'').slice(0,30);if(!nm&&!AUTH.owner)throw {code:'no-name'};
  const img=x.vid?'':await small(x.src||'');if(!x.vid&&!img)throw {code:x.src?'img-big':'no-img'};
  const id=Date.now()+'_'+Math.random().toString(36).slice(2,7),t=Date.now();
  const d={uid:K.uid(),nm,byT:K.tr()?String(x.byT||'').slice(0,30):'',cap:String(x.cap||'').slice(0,60),img,vid:!!x.vid,love:[],t};
  await FS().doc('photo/'+id).set(d);
  const y=fromDoc({id,data:()=>d});K.list=[y].concat(K.list||[]);paint();return y};
K.love=async function(id){const x=(K.list||[]).find(x=>x.id===id);if(!x||x.uid===K.uid()||x.love.includes(K.uid()))return false;
  await FS().doc('photo/'+id).update({love:firebase.firestore.FieldValue.arrayUnion(K.uid())});x.love=x.love.concat([K.uid()]);paint();return true};
K.canDel=x=>!!x&&(K.tr()||x.uid===K.uid());
K.del=async function(id){const x=(K.list||[]).find(x=>x.id===id);if(!x)return;if(!K.canDel(x))throw {code:'not-own'};
  await FS().doc('photo/'+id).delete();K.list=K.list.filter(y=>y.id!==id);paint()};
window.KQP=K;
})();
