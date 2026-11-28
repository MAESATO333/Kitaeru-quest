// ===== 📸 相棒と記念撮影：ゲストが送った写真を、トレーナーに本当に届ける（2026-11-28 MITSUさん「トレーナー側の連絡欄や写真館では見当たらない」）=====
// ・前の不具合：［📮 送る］は、送ったスマホの中（localStorage の S.snapIn）に入れるだけで、トレーナーのスマホには届いていなかった（掲示板 PR #205 と同じ「その端末だけ」の作り）。
// ・いま：ログインしたゲストが送ると、Firestore `snap/{id}` に1件（写真は小さくしたjpegを中に入れる。Storageは使わない＝費用0）。
//   あわせて「💌 トレーナーとのメッセージ」（gMsgs）にも「📸 記念写真を送りました」が届き、担当トレーナーのスマホ通知・LINEメニューの印も前と同じく付く。
// ・トレーナーが見る所：キタエル管理［★ 管理］→［👥 ゲストの見守り］→「📸 ゲストからの記念写真」。ひらいた時だけ、新しい20枚を読む（軽さ。ポーリングなし）。
// ・読めるのはトレーナーと送った本人だけ。消せるのは送った本人とトレーナー。ほかのゲストには見えない。AIなし・費用0。ログインしていない見本の画面は今まで通り。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const fs=()=>firebase.firestore();
const on=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const isTr=()=>on()&&typeof ADMIN!=='undefined'&&ADMIN&&AUTH.role==='trainer';
// 送れる人＝ゲスト画面にログインしている会員とトレーナー（2026-11-28 直し：前はゲスト（member）だけで、トレーナーが「ゲスト画面に移動」して送った写真は
//   そのスマホの中に入るだけになり、管理ページに出てこなかった＝前田トレーナーの報告）
const isG=()=>on()&&typeof ADMIN!=='undefined'&&!ADMIN&&(AUTH.role==='member'||AUTH.role==='trainer');
const MAX=200000,N=20;
const TN0=()=>{try{return TN()}catch(e){return AUTH.name||''}};
const nz=x=>String(x||'').replace(/[\s　]/g,'');
// 写真を小さくする（横640pxまで・jpeg。20万字をこえる時は画質を少しずつ下げる）
function shrink(src){return new Promise(res=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,640/im.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);let q=.82,o=c.toDataURL('image/jpeg',q);while(o.length>MAX&&q>.35){q-=.1;o=c.toDataURL('image/jpeg',q)}res(o)};im.onerror=()=>res('');im.src=src})}
// ---- ゲスト：送る（index.html の snapSheet から呼ぶ。ログインしたゲストでなければ null＝前のやり方） ----
window.kqSnapSend=async function(o){if(!isG())return null;const uid=AUTH.user.uid,nm=String(AUTH.name||'').slice(0,30),to=String(o.to||'all').slice(0,30),msg=String(o.msg||'').slice(0,40);
 const img=await shrink(o.src);if(!img||img.length>MAX||!/^data:image\/jpeg;base64,/.test(img))throw {code:'too-big'};
 const t=Date.now(),id=t+'_'+Math.random().toString(36).slice(2,7);
 await fs().doc('snap/'+id).set({uid,nm,to,msg,img,t});
 // トレーナーの連絡欄（💌 メッセージ）にも届ける＝スマホ通知・LINEメニューの印も前の仕組みのまま
 try{const text=`📸 相棒との記念写真を送りました！${msg?`「${msg}」`:''}\n（写真は［★ 管理］→［👥 ゲストの見守り］→「📸 ゲストからの記念写真」で見られます）`;
  const r=await fs().collection('gMsgs').add({uid,gname:nm,dir:'g2t',from:nm,fromUid:uid,owner:false,tr:to,kind:'msg',text,t:Date.now(),readG:0,readT:{}});if(window.kqLineNotify)kqLineNotify(r.id)}catch(e){console.warn('snap msg',e)}
 return id};
// ---- トレーナー：見る ----
const T={L:null,busy:0,err:'',open:false,all:false,at:0};
// ひらくたびに読み直す（1分以内に読んだ時だけ読まない）。前は時間割の1回だけで、ひらいたあとに届いた写真が［🔄 最新にする］を押すまで出なかった
async function load(force){if(T.busy||(!force&&T.L&&Date.now()-T.at<60000))return;T.busy=1;draw();
 try{const q=await fs().collection('snap').orderBy('t','desc').limit(N).get();const L=[];q.forEach(x=>{const v=x.data()||{};L.push({id:x.id,uid:v.uid||'',nm:v.nm||'',to:v.to||'all',msg:v.msg||'',img:v.img||'',t:+v.t||0})});T.L=L;T.at=Date.now();T.err='';if(window.kqMark)kqMark('snap')}
 catch(e){console.warn('snap',e);T.err=e&&e.code==='permission-denied'?'Firebaseのルールの貼りかえが必要です（代表者にお知らせください）':'読みこめませんでした。電波のよい所で［🔄 最新にする］を押してください'}
 T.busy=0;draw()}
function del(id){if(!confirm('この記念写真を消しますか？（送ったゲストの画面からは消えません）'))return;fs().doc('snap/'+id).delete().then(()=>{T.L=(T.L||[]).filter(x=>x.id!==id);say('消しました');draw()}).catch(e=>alert('消せませんでした：'+(e.code||e.message)))}
function draw(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;
 let d=document.getElementById('snin');
 if(!d||d.tagName!=='DETAILS'){const old=d;d=document.createElement('details');d.id='snin';d.className='kqsnap';if(old)old.replaceWith(d);else{const h=document.getElementById('kenko')||document.getElementById('cpan');h&&h.parentElement===v?v.insertBefore(d,h):v.appendChild(d)}
  d.addEventListener('toggle',()=>{T.open=d.open;if(d.open)load(0)})}
 if(d.open!==T.open)d.open=T.open;
 const me=nz(TN0()),L=T.L||[],mine=x=>x.to==='all'||nz(x.to)===me,A=L.filter(mine),O=L.filter(x=>!mine(x)),SH=T.all?L:A;
 const it=x=>`<div class="snit"><img src="${E(x.img)}" alt="記念写真" loading="lazy"><small><b>${E(x.nm||'ゲスト')}さん</b> → ${x.to==='all'?'トレーナー全員':E(x.to)}<br>${new Date(x.t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}${x.msg?`「${E(x.msg)}」`:''}</small><button type="button" class="kqundo" data-sndel="${E(x.id)}">消す</button></div>`;
 const html=`<summary><b>📸 ゲストからの記念写真</b>${T.L?` <small>${A.length}枚（あなたあて・全員あて）</small>`:' <small>押すとひらきます</small>'}</summary>
  <p class="muted" style="font-size:12px;margin:6px 0">ゲストが「📸 相棒と記念撮影する」→［📮 送る］で送った写真です。新しい${N}枚まで。送られた時は「💌 メッセージ」にもお知らせが届きます。</p>
  <button type="button" class="kqundo" data-snrel>${T.busy?'読みこみ中…':'🔄 最新にする'}</button>
  ${T.err?`<div class="card kqhwerr">⚠ ${E(T.err)}</div>`:''}
  ${T.L?(SH.length?`<div class="albm">${SH.map(it).join('')}</div>`:'<div class="card muted" style="font-size:13px">まだ届いていません。</div>')+(O.length?`<button type="button" class="nwall" data-snall>${T.all?'あなたあて・全員あてだけ見る':`ほかのトレーナーあても見る（${O.length}枚）`}</button>`:''):''}`;
 if(d.dataset.h===html)return;d.dataset.h=html;d.innerHTML=html;
 d.querySelector('[data-snrel]').onclick=()=>load(true);
 const al=d.querySelector('[data-snall]');if(al)al.onclick=()=>{T.all=!T.all;draw()};
 d.querySelectorAll('[data-sndel]').forEach(b=>b.onclick=()=>del(b.dataset.sndel))}
window.kqSnapTr=()=>isTr();
const st=document.createElement('style');st.textContent=`.kqsnap{margin:0 0 12px;background:#fff;border:2px solid #b9dc84;border-radius:16px;padding:8px 12px}.kqsnap>summary{cursor:pointer;padding:4px 0;color:#2f5a14}.kqsnap>summary small{font-size:12px;color:#6b7a55}
.kqsnap .albm{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin-top:8px}.kqsnap .snit{display:grid;gap:4px}.kqsnap .snit img{width:100%;height:auto;border-radius:10px;border:2px solid #e6f0d4}.kqsnap .snit small{font-size:12px;line-height:1.5;word-break:break-all}`;document.head.appendChild(st);
if(window.kqAuto)kqAuto('snap',()=>{if(T.open&&!document.hidden)load(0)});
const _r=render;render=function(){const r=_r.apply(this,arguments);try{draw()}catch(e){console.warn(e)}return r};
})();
