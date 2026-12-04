// 📝 キタエル・blog を、ゲストとトレーナーのみんなで見る（2026-12-04 MITSUさん「トレーナー側の画面では更新された記事が見れますが、ゲスト側には表示されていません。他のトレーナーにも表示されていない」）
//   前は記事が 書いた端末の中（localStorage の S.blog）だけで、ほかの人には見えなかった（掲示板 PR #205 と同じ「その端末だけ」の作り）。
//   ログインしている時は Firestore `blog/{id}` に1件ずつ保存して、ゲストもトレーナーも同じ記事を見る。
//   読みこみ：blogをひらいた時だけ、新しい順に20件（［もっと見る］で20件ずつ）。
//            ゲストの上の「📝 blog 新着」の行は、いちばん新しい1件だけ（時間割どおり＝1日数回、1回1件）。
//            時間割（kqAuto）と［🔄 最新にする］で読み直す。ポーリング・全件読みはしない。
//   書けるのはトレーナー（社員・看護師もトレーナー名簿）と代表者。消せるのは書いた本人と代表者。
//   写真は小さくして記事の中に入れる（Storageは使わない＝費用0）。動画ファイルは今まで通り、書いた端末で画面をひらいている間だけ。
(function(){
const N=20;
const K={list:null,top:null,more:false,last:null,busy:null,pk:null,err:''};
function FS(){return firebase.firestore()}
K.on=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
K.uid=()=>K.on()?AUTH.user.uid:'';
K.can=()=>!!(window.AUTH&&AUTH.on&&(AUTH.role==='trainer'||AUTH.owner));
K.owner=()=>!!(window.AUTH&&AUTH.owner);
function fromDoc(d){const x=d.data()||{};return {id:d.id,fs:1,uid:x.uid||'',tn:x.nm||'',hk:!!x.hk,title:x.title||'',body:x.body||'',img:x.img||'',link:x.link||'',vid:!!x.vid,t:x.t||0}}
K.fromDoc=fromDoc;
// 読みこみが終わったら、blogの一覧と上の行・入口のカードだけ描き直す（書きかけの文は消さない・画面は動かさない）
function paint(){try{if(typeof tab!=='undefined'&&tab==='blog'&&window.bgList)window.bgList()}catch(e){console.warn('blog paint',e)}
  try{if(window.kqBlogLine)window.kqBlogLine()}catch(e){}try{if(window.kqEntRow&&document.getElementById('entrow'))window.kqEntRow()}catch(e){}}
// 新しい順に20件（force の時は時間割に関係なく読み直す）
K.load=function(force){if(!K.on())return Promise.resolve();if(!force&&K.list&&kqFresh('blog'))return Promise.resolve();if(K.busy)return K.busy;
  K.busy=FS().collection('blog').orderBy('t','desc').limit(N).get().then(s=>{K.list=s.docs.map(fromDoc);K.top=K.list[0]||null;K.last=s.docs[s.docs.length-1]||null;K.more=s.docs.length===N;K.err='';kqMark('blog');kqMark('blogTop');K.busy=null;paint()},
    e=>{console.warn('blog',e);K.err=(e&&e.code)||'error';K.busy=null;paint()});
  if(!K.auto){K.auto=1;kqAuto('blog',()=>{if(typeof tab!=='undefined'&&tab==='blog')K.load(true)})}
  return K.busy};
// ゲストの上の「📝 blog 新着」の行のため、いちばん新しい1件だけ読む（時間割の1回につき1件）
K.peek=function(){if(!K.on()||K.list||K.pk||kqFresh('blogTop'))return K.pk||Promise.resolve();
  K.pk=FS().collection('blog').orderBy('t','desc').limit(1).get().then(s=>{K.top=s.docs.length?fromDoc(s.docs[0]):null;kqMark('blogTop');K.pk=null;paint()},e=>{console.warn('blog top',e);kqMark('blogTop');K.pk=null});
  if(!K.auto2){K.auto2=1;kqAuto('blogTop',()=>{if(!K.list)K.peek()})}
  return K.pk};
// ［もっと見る］：前の20件
K.loadMore=function(){if(!K.on()||!K.last||K.busy)return Promise.resolve();
  K.busy=FS().collection('blog').orderBy('t','desc').startAfter(K.last).limit(N).get().then(s=>{const have=new Set(K.list.map(x=>x.id));s.docs.map(fromDoc).forEach(x=>{if(!have.has(x.id))K.list.push(x)});K.last=s.docs[s.docs.length-1]||K.last;K.more=s.docs.length===N;K.busy=null;paint()},
    e=>{console.warn('blog more',e);K.busy=null;toast('前の記事を読みこめませんでした')});return K.busy};
// 写真は記事用に小さくする（Firestoreの1件の大きさの上限のため。だいたい30万字まで）
function small(src){return new Promise(res=>{if(!src||src.length<=300000)return res(src||'');const im=new Image();im.onload=()=>{let w=900,q=.7,out=src;for(let i=0;i<5;i++){const k=Math.min(1,w/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<=300000)break;w=Math.round(w*.8);q=Math.max(.4,q-.08)}res(out.length<=300000?out:'')};im.onerror=()=>res('');im.src=src})}
// リンクは https:// だけ（ほかは入れない）
K.okLink=l=>{l=String(l||'').trim();return /^https:\/\/[^\s"'<>]+$/.test(l)&&l.length<=300?l:''};
// 1件公開する。x={hk,title,body,img,link,vid}
K.put=async function(x){if(!K.can())throw {code:'not-trainer'};const nm=(AUTH.name||'').slice(0,30);if(!nm&&!AUTH.owner)throw {code:'no-name'};
  const id=Date.now()+'_'+Math.random().toString(36).slice(2,7),t=Date.now();
  const img=await small(x.img||'');if(x.img&&!img)throw {code:'img-big'};
  const d={uid:K.uid(),nm,hk:!!x.hk,title:String(x.title||'').slice(0,50),body:String(x.body||'').slice(0,3000),img,link:K.okLink(x.link),vid:!!x.vid,t};
  if(!d.title)throw {code:'no-title'};
  await FS().doc('blog/'+id).set(d);
  const y=fromDoc({id,data:()=>d});K.list=[y].concat(K.list||[]);K.top=y;paint();return y};
K.del=async function(id){const x=(K.list||[]).find(x=>x.id===id);if(!x)return;if(!(x.uid===K.uid()||K.owner()))throw {code:'not-own'};
  await FS().doc('blog/'+id).delete();K.list=K.list.filter(y=>y.id!==id);if(K.top&&K.top.id===id)K.top=K.list[0]||null;paint()};
window.KQG=K;
})();
