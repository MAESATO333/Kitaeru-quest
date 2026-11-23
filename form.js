// ===== キタエル・クエスト v191：📹 フォーム美人（フォームの成長記録、MITSUさん 2026-11-23 命名）=====
// ヨガ・加圧トレ・マシントレのフォームを写真か動画で撮る → ブラウザの中のAI（MediaPipe Pose、無料）が
// 体の関節の位置を読みとり、ひじ・ひざ・股関節などの角度を測る → 日付ごとにならべて／重ねてくらべ、
// 「お手本に近い度」「左右バランス」「自信度」のグラフで上達が見える。
// 写真・動画はこのスマホの中（IndexedDB）だけに保存。トレーナーには「骨組みの線と数値」だけが届く（Firestore stats/{uid}.forms）。
// index.html の S / me() / gain() / render() / canRec() / EXGALL() / MACHALL() / FOODS / YG / yg() を使う。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const MPV='0.10.14',CDN=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MPV}`;
const MODEL='https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const KINDS=[['lift','加圧トレ','💪'],['machine','マシントレ','🏋️'],['yoga','YOGA','🧘']];
const KN=k=>KINDS.find(x=>x[0]===k)||KINDS[0];
const okK=(m,k)=>{try{return ADMIN||canRec(m,k)}catch(e){return true}};
const kindsOf=m=>KINDS.filter(x=>okK(m,x[0]));
const VIEWS=[['side','横から'],['front','正面から']];const VN=v=>(VIEWS.find(x=>x[0]===v)||VIEWS[0])[1];
const FS=m=>{m.forms=m.forms||[];return m.forms};
const gkey=f=>f.k+'|'+f.ex+'|'+f.view;
const clamp=v=>Math.max(0,Math.min(100,v));
const dstr=t=>{const d=new Date(t);return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`};
const dshort=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`};
const todayK=()=>{const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
function exList(k){try{
  if(k==='lift')return EXGALL();
  if(k==='machine')return MACHALL();
  const ys=Object.keys(FOODS).filter(x=>FOODS[x].cat==='yoga');
  return YG.map(([g,l])=>[l,ys.filter(x=>yg(x)===g).map(x=>FOODS[x].name)]).filter(g=>g[1].length);
}catch(e){return []}}

// ---------- 写真・動画の保存（この端末の IndexedDB）----------
let dbp=null;
const DB=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('kq-form',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>{dbp=null;rej(r.error)}}));
const idbPut=(k,v)=>DB().then(db=>new Promise((res,rej)=>{const tx=db.transaction('f','readwrite');tx.objectStore('f').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)}));
const idbGet=k=>DB().then(db=>new Promise(res=>{const q=db.transaction('f').objectStore('f').get(k);q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})).catch(()=>null);
const idbDel=k=>DB().then(db=>new Promise(res=>{const tx=db.transaction('f','readwrite');tx.objectStore('f').delete(k);tx.oncomplete=()=>res();tx.onerror=()=>res()})).catch(()=>{});
const IMC=new Map();
function imgOf(id){if(!IMC.has(id))IMC.set(id,idbGet('img:'+id).then(b=>b?new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=URL.createObjectURL(b)}):null));return IMC.get(id)}

// ---------- AI（MediaPipe Pose Landmarker）----------
let LMp=null;
function engine(){if(!LMp){LMp=(async()=>{const V=await import(CDN+'/vision_bundle.mjs');const fr=await V.FilesetResolver.forVisionTasks(CDN+'/wasm');
  return V.PoseLandmarker.createFromOptions(fr,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'IMAGE',numPoses:1})})();LMp.catch(()=>{LMp=null})}return LMp}
async function detect(cv){const lm=await Promise.race([engine(),new Promise((_,rj)=>setTimeout(()=>rj(new Error('timeout')),45000))]);
  const r=lm.detect(cv),p=r&&r.landmarks&&r.landmarks[0];if(!p)return null;
  return p.map(q=>[+q.x.toFixed(4),+q.y.toFixed(4),+(q.visibility==null?1:q.visibility).toFixed(2)])}

// ---------- 角度の計算 ----------
// MediaPipe の番号：11/12 肩, 13/14 ひじ, 15/16 手首, 23/24 腰, 25/26 ひざ, 27/28 足首, 31/32 つま先, 0 鼻（左右は本人から見た左右）
const PTS=[0,11,12,13,14,15,16,23,24,25,26,27,28,31,32];
const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
const JOINTS=[['elbowL','左ひじ',[11,13,15]],['elbowR','右ひじ',[12,14,16]],['shL','左わき',[23,11,13]],['shR','右わき',[24,12,14]],
  ['hipL','左の股関節',[11,23,25]],['hipR','右の股関節',[12,24,26]],['kneeL','左ひざ',[23,25,27]],['kneeR','右ひざ',[24,26,28]]];
const EXTRA=[['trunk','体の前傾'],['tiltS','肩の傾き'],['tiltH','腰の傾き']];
const ALAB=Object.fromEntries([...JOINTS.map(j=>[j[0],j[1]]),...EXTRA]);
const VIS=0.35;
function angs(kp,r){const o={};if(!kp)return o;const P=i=>kp[i]&&kp[i][2]>=VIS?[kp[i][0]*r,kp[i][1]]:null;
  JOINTS.forEach(([key,,[a,b,c]])=>{const A=P(a),B=P(b),C=P(c);if(!A||!B||!C)return;const v1=[A[0]-B[0],A[1]-B[1]],v2=[C[0]-B[0],C[1]-B[1]];
    const n=Math.hypot(...v1)*Math.hypot(...v2);if(!n)return;o[key]=Math.round(Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1])/n)))*180/Math.PI)});
  const mid=(i,j)=>{const a=P(i),b=P(j);return a&&b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:null};
  const s=mid(11,12),h=mid(23,24);if(s&&h)o.trunk=Math.round(Math.atan2(Math.abs(s[0]-h[0]),h[1]-s[1])*180/Math.PI);
  const tl=(i,j)=>{const a=P(i),b=P(j);if(!a||!b)return null;let d=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(d>90)d-=180;if(d<-90)d+=180;return Math.round(d)};
  const ts=tl(12,11),th=tl(24,23);if(ts!=null)o.tiltS=ts;if(th!=null)o.tiltH=th;return o}
// 左右バランス（正面から撮ったときだけ）：肩・腰の傾きと、左右の角度の差が小さいほど高い
function bal(o){const pr=[['kneeL','kneeR'],['hipL','hipR'],['elbowL','elbowR'],['shL','shR']].filter(([a,b])=>o[a]!=null&&o[b]!=null);
  if(o.tiltS==null&&!pr.length)return null;const md=pr.length?pr.reduce((s,[a,b])=>s+Math.abs(o[a]-o[b]),0)/pr.length:0;
  return clamp(Math.round(100-(2*Math.abs(o.tiltS||0)+2*Math.abs(o.tiltH||0)+0.8*md)))}
// お手本に近い度：お手本との角度の差（平均）が小さいほど高い。差 10° で 88%、25° で 70%
function sim(o,mo){if(!o||!mo)return null;const ks=[...JOINTS.map(j=>j[0]),'trunk'].filter(k=>o[k]!=null&&mo[k]!=null);if(ks.length<3)return null;
  const md=ks.reduce((s,k)=>s+Math.abs(o[k]-mo[k]),0)/ks.length;return {v:clamp(Math.round(100-md*1.2)),md:Math.round(md)}}
const modelOf=(list,gk)=>list.find(f=>gkey(f)===gk&&f.model);
function scoreOf(f,list){const mo=modelOf(list,gkey(f));const s=mo&&mo.id!==f.id?sim(f.ang,mo.ang):null;return {sim:s?s.v:null,md:s?s.md:null,bal:f.view==='front'?f.bal:null}}

// ---------- 📏 フォームランクとEXP（MITSUさん：良くなったらEXP・わかりやすく）----------
// フォーム点（0〜100）＝ ⭐お手本があれば「お手本に近い度」、なければ正面撮影の「左右バランス」
const RANKS=[['たね','🌰',0],['ふたば','🌱',60],['わかば','🌿',70],['つぼみ','🌷',80],['はな','🌸',90]];
const rk=v=>v==null?-1:RANKS.reduce((a,r,i)=>v>=r[2]?i:a,0);
const rkTag=v=>{const i=rk(v);return i<0?'':`<span class="fmrk fmrk${i}">${RANKS[i][1]} ${RANKS[i][0]}</span>`};
const XP={shot:10,per:2,upMin:3,upMax:40,rank:30,top:50};
const fpt=s=>s.sim!=null?s.sim:s.bal;
const ruleHTML=()=>`<details class="fmcard fmrule"><summary>📏 フォームEXPのしくみ（5段階ランク）</summary>
 <p><b>フォーム点（0〜100点）</b>…⭐お手本があるときは「お手本に近い度」、お手本がなく正面から撮ったときは「左右バランス」で決まります。</p>
 <table class="fmtab"><tr><th>ランク</th><th>フォーム点</th></tr>${RANKS.map((r,i)=>`<tr><td>${r[1]} ${r[0]}</td><td>${i<4?`${r[2]}〜${RANKS[i+1][2]-1}点`:`${r[2]}点以上`}</td></tr>`).join('')}</table>
 <table class="fmtab"><tr><th>もらえるEXP（技）</th><th>量</th></tr>
 <tr><td>フォームを撮って記録</td><td>+${XP.shot}（1日1回）</td></tr>
 <tr><td>自己ベスト更新（${XP.upMin}点以上アップ）</td><td>1点ごとに +${XP.per}（最大+${XP.upMax}）</td></tr>
 <tr><td>ランクアップ</td><td>1段ごとに +${XP.rank}<br>🌸はな 到達は +${XP.top}</td></tr>
 <tr><td>トレーナーのスタンプ</td><td>根性 +5</td></tr>
 <tr><td>トレーナーのプレゼント</td><td>+30／+50 EXP・図鑑カード</td></tr></table>
 <p class="fmhint">例：お手本に近い度 68点（🌱ふたば）→ 81点（🌷つぼみ）なら、上達 13点×${XP.per}＝${13*XP.per} ＋ ランクアップ2段 ${2*XP.rank} ＝ <b>${13*XP.per+2*XP.rank} EXP</b><br>
 ・上達とランクアップのEXPは、種目ごとに1日1回まで。<br>・点を指で動かして直した記録は、上達・ランクのEXPが半分になります。<br>・お手本を変えると、自己ベストは新しいお手本で数え直しになります。<br>・最初の1回は「スタート地点」になります（EXPは撮影ぶんだけ）。</p></details>`;
// 保存のとき：自己ベストとランクをくらべてEXPを決める
function formXp(m,f,list){const out={shot:0,up:0,rank:0,pt:null,msg:[]};const td=todayK();
  if(m.formDay!==td){m.formDay=td;out.shot=XP.shot}
  const s=scoreOf(f,list),pt=fpt(s);out.pt=pt;if(pt==null)return out;f.pt=pt;
  const mo=modelOf(list,gkey(f)),mid=s.sim!=null&&mo?mo.id:'bal';m.formBest=m.formBest||{};const key=gkey(f);let b=m.formBest[key];
  if(!b||b.mid!==mid){m.formBest[key]={mid,best:pt,rank:rk(pt),day:''};out.msg.push(`スタート地点：${pt}点（${RANKS[rk(pt)][1]}${RANKS[rk(pt)][0]}）`);return out}
  if(b.day===td){if(pt>b.best)out.msg.push('上達・ランクのEXPは、この種目では今日もうもらっています（明日また！）');return out}
  const half=f.fixed?0.5:1;let got=false;
  if(pt>=b.best+XP.upMin){out.up=Math.round(Math.min(XP.upMax,(pt-b.best)*XP.per)*half);out.msg.push(`自己ベスト ${b.best}→${pt}点`);b.best=pt;got=true}
  const r=rk(pt);if(r>b.rank){let x=0;for(let i=b.rank+1;i<=r;i++)x+=i===4?XP.top:XP.rank;out.rank=Math.round(x*half);out.msg.push(`ランクアップ ${RANKS[b.rank][1]}→${RANKS[r][1]}${RANKS[r][0]}`);b.rank=r;got=true}
  if(got)b.day=td;if(got&&half<1)out.msg.push('（指で直した記録なので半分）');return out}

// ---------- 絵をかく ----------
function skel(ctx,kp,W,H,o={}){if(!kp)return;const P=i=>kp[i]&&kp[i][2]>=(o.vis||0.25)?[kp[i][0]*W,kp[i][1]*H]:null;const lw=o.lw||Math.max(2.5,W/130);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';if(o.dash)ctx.setLineDash(o.dash.map(x=>x*lw/3));
  [[o.edge||'rgba(51,80,26,.85)',lw+3],[o.col||'#ffe600',lw]].forEach(([c,w])=>{if(o.noEdge&&c===(o.edge||'rgba(51,80,26,.85)'))return;ctx.strokeStyle=c;ctx.lineWidth=w;
    BONES.forEach(([a,b])=>{const A=P(a),B=P(b);if(A&&B){ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke()}});
    const s=P(11),t=P(12),n=P(0);if(s&&t&&n){ctx.beginPath();ctx.moveTo((s[0]+t[0])/2,(s[1]+t[1])/2);ctx.lineTo(n[0],n[1]);ctx.stroke()}});
  ctx.setLineDash([]);
  if(!o.noDots)PTS.forEach(i=>{const p=P(i);if(!p)return;ctx.beginPath();ctx.arc(p[0],p[1],i===0?lw*2.4:lw*1.35,0,Math.PI*2);ctx.fillStyle=i===0?'rgba(255,230,0,.35)':(o.dot||'#e8452c');ctx.fill();ctx.lineWidth=Math.max(1.5,lw/2);ctx.strokeStyle='#fff';ctx.stroke()});
  if(o.labels){const a=o.labels,fs=Math.max(11,Math.round(W/34));ctx.font=`900 ${fs}px "Zen Maru Gothic",sans-serif`;ctx.textBaseline='middle';
    JOINTS.forEach(([k,,[,b]])=>{if(a[k]==null)return;const p=P(b);if(!p)return;const t=a[k]+'°',w=ctx.measureText(t).width+fs*.7,x=Math.min(W-w-2,Math.max(2,p[0]+lw*2)),y=Math.min(H-fs,Math.max(fs,p[1]-fs*.9));
      ctx.fillStyle='rgba(51,80,26,.88)';rr(ctx,x,y-fs*.68,w,fs*1.36,fs*.4);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(t,x+fs*.35,y+1)})}
  ctx.restore()}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
// 前の骨組みを今の写真に重ねる：腰の真ん中をそろえ、胴の長さで大きさを合わせる
function alignKp(kA,rA,kB,rB){const C=(k,r)=>{const g=i=>k[i]&&k[i][2]>=VIS?[k[i][0]*r,k[i][1]]:null;const a=g(23),b=g(24),s=g(11),t=g(12);if(!a||!b||!s||!t)return null;
    const h=[(a[0]+b[0])/2,(a[1]+b[1])/2],sh=[(s[0]+t[0])/2,(s[1]+t[1])/2];return {h,L:Math.hypot(sh[0]-h[0],sh[1]-h[1])||1}};
  const A=C(kA,rA),B=C(kB,rB);if(!A||!B)return null;const sc=B.L/A.L;
  return kA.map(p=>p?[((p[0]*rA-A.h[0])*sc+B.h[0])/rB,(p[1]-A.h[1])*sc+B.h[1],p[2]]:p)}
async function paint(cv,f,o={}){const W=cv.width,H=cv.height,ctx=cv.getContext('2d');const im=o.noImg?null:(o.img||await imgOf(f.id));
  ctx.clearRect(0,0,W,H);if(im)ctx.drawImage(im,0,0,W,H);else{const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#f3f9dc');g.addColorStop(1,'#d6ec6e');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(o.ghost)skel(ctx,o.ghost,W,H,{col:'rgba(255,255,255,.95)',edge:'rgba(155,47,94,.9)',dash:[6,5],noDots:true});
  skel(ctx,f.kp,W,H,{labels:o.labels?f.ang:null,lw:o.lw})}
function sizeCv(cv,r,w){cv.width=Math.round(w);cv.height=Math.round(w/(r||0.75))}

// ---------- 画面の状態 ----------
const ST={step:'list',k:null,ex:null,exo:'',view:'side',draft:null,cmp:null,remote:null};
let RS=null,RSload=false;

// ---------- 一覧 ----------
function groups(list){const g={};list.forEach(f=>{(g[gkey(f)]=g[gkey(f)]||[]).push(f)});return Object.values(g).map(a=>a.sort((x,y)=>x.t-y.t)).sort((a,b)=>b[b.length-1].t-a[a.length-1].t)}
function gTitle(f){const k=KN(f.k);return `${k[2]} ${k[1]}｜${E(f.ex)}<small>（${VN(f.view)}）</small>`}
function trendTxt(a,list){const sc=a.map(f=>scoreOf(f,list)),ss=sc.map(s=>s.sim).filter(v=>v!=null),bs=sc.map(s=>s.bal).filter(v=>v!=null);
  const t=(lab,v)=>v.length>=2?`${lab} ${v[0]}% → <b>${v[v.length-1]}%</b>${v[v.length-1]-v[0]>0?` <span class="fmup">▲${v[v.length-1]-v[0]}</span>`:v[v.length-1]-v[0]<0?` <span class="fmdn">▼${v[0]-v[v.length-1]}</span>`:''}`:v.length?`${lab} <b>${v[0]}%</b>`:'';
  return [t('お手本に近い度',ss),t('左右バランス',bs)].filter(Boolean).join('　')||(modelOf(list,gkey(a[0]))?'':'⭐お手本を決めると「お手本に近い度」が出ます')}
function newBox(m){const ks=kindsOf(m);if(!ks.length)return '<div class="fmcard"><p>フォーム美人は、加圧トレ・マシントレ・YOGA の会員さんが使えます。</p></div>';
  if(!ST.k||!ks.some(x=>x[0]===ST.k))ST.k=ks[0][0];const G=exList(ST.k);if(!ST.ex)ST.ex=(G[0]&&G[0][1][0])||'__other';
  return `<div class="fmcard fmnew"><h3>＋ 新しくフォームを撮る</h3>
  ${ks.length>1?`<div class="fmseg">${ks.map(([k,l,i])=>`<button type="button" data-fk="${k}" class="${k===ST.k?'on':''}">${i} ${l}</button>`).join('')}</div>`:`<div class="fmone">${ks[0][2]} ${ks[0][1]}</div>`}
  <label class="fml">種目<select id="fmex">${G.map(([g,xs])=>`<optgroup label="${E(g)}">${xs.map(x=>`<option ${x===ST.ex?'selected':''}>${E(x)}</option>`).join('')}</optgroup>`).join('')}<option value="__other" ${ST.ex==='__other'?'selected':''}>その他（自分で入力）</option></select></label>
  <input id="fmexo" class="fmin" placeholder="種目名を入力" value="${E(ST.exo)}" ${ST.ex==='__other'?'':'hidden'}>
  <div class="fml">撮る向き</div><div class="fmseg">${VIEWS.map(([v,l])=>`<button type="button" data-fv="${v}" class="${v===ST.view?'on':''}">${v==='side'?'🧍‍♀️➡':'🧍'} ${l}</button>`).join('')}</div>
  <small class="fmhint">${ST.view==='front'?'正面から撮ると「左右バランス」も測れます（スクワットなど左右対称の動きに）':'横から撮ると、ひざ・股関節・体の前傾がよくわかります'}</small>
  <div class="fmbtns"><label class="fmbig">📷<b>写真で撮る</b><input type="file" accept="image/*" capture="environment" data-fin hidden></label>
  <label class="fmbig fmv">🎥<b>動画で撮る</b><input type="file" accept="video/*" capture="environment" data-fin hidden></label></div>
  <label class="fmalb">🖼 アルバムから写真・動画をえらぶ<input type="file" accept="image/*,video/*" data-fin hidden></label>
  <details class="fmtips"><summary>📌 上手に撮るコツ</summary><ul><li>頭から足の先まで、全身が入るように 2〜3m はなれて撮る</li><li>毎回 <b>同じ場所・同じ向き・同じ高さ（腰くらい）</b>で撮ると、くらべやすい</li><li>体の線が見える服だと、AIが読みとりやすい</li><li>動画は5〜15秒。あとで「いちばん見せたい瞬間」を選べます</li><li>トレーナーにお手本をしてもらって撮り、⭐お手本にするのもおすすめ</li></ul></details></div>`}
function listHTML(m){const list=FS(m),gs=groups(list);
  return inboxHTML()+newBox(m)+ruleHTML()+`<h3 class="fmh">📚 種目ごとのフォームアルバム</h3>`+(gs.length?gs.map(a=>{const l=a[a.length-1];
    return `<div class="fmcard fmgrp"><div class="fmgt">${gTitle(l)}<span class="fmcnt">${a.length}回</span></div>
    <div class="fmths">${a.slice(-6).map(f=>`<figure><canvas data-th="${f.id}"></canvas><figcaption>${dshort(f.t)}${f.model?' ⭐':''}</figcaption></figure>`).join('')}</div>
    <div class="fmtr">${(()=>{const p=fpt(scoreOf(l,list));return p!=null?`最新 ${rkTag(p)} `:''})()}${trendTxt(a,list)}</div>
    <button type="button" class="fmbtn" data-cmp="${E(gkey(l))}">📊 くらべる・グラフを見る</button></div>`}).join(''):'<p class="fmempty">まだ記録がありません。上の「📷 写真で撮る」から、最初の1枚を撮ってみましょう！<br>最初の1枚が、成長のスタート地点になります。</p>')}
function remoteHTML(){if(!(ADMIN&&window.AUTH&&AUTH.on&&AUTH.role==='trainer'))return '';
  if(!RS)return `<div class="fmcard fmrem"><h3>👥 ゲストのフォーム美人</h3><p class="fmhint">${RSload?'読みこみ中…':''}</p></div>`;
  return `<div class="fmcard fmrem"><h3>👥 ゲストのフォーム美人 <small>（全トレーナーが見られます）</small></h3>
  <p class="fmhint">ゲストのスマホから「骨組みの線」と「角度の数値」だけが届きます（写真・動画はゲストのスマホの中だけ）。</p>
  ${RS.length?`<div class="fmrl">${RS.map((g,i)=>`<button type="button" data-rg="${i}">${E(g.name)}<small>${g.forms.length}回・${dshort(g.forms[g.forms.length-1].t)}</small></button>`).join('')}</div>`:'<p>まだ届いた記録はありません。</p>'}</div>`}
function remoteGuestHTML(){const R=ST.remote,gs=groups(R.forms);
  return `<div class="fmcard"><h3>👤 ${E(R.name)}さんのフォーム美人</h3><p class="fmhint">写真はゲストのスマホの中だけなので、骨組みの線で表示しています。</p></div>`+gs.map(a=>{const l=a[a.length-1];
    return `<div class="fmcard fmgrp"><div class="fmgt">${gTitle(l)}<span class="fmcnt">${a.length}回</span></div>
    <div class="fmths">${a.slice(-6).map(f=>`<figure><canvas data-th="${f.id}" data-noimg="1"></canvas><figcaption>${dshort(f.t)}${f.model?' ⭐':''}</figcaption></figure>`).join('')}</div>
    <div class="fmtr">${trendTxt(a,R.forms)}</div><button type="button" class="fmbtn" data-cmp="${E(gkey(l))}">📊 くらべる・グラフを見る</button></div>`}).join('')+
    `<button type="button" class="fmbtn fmsec" data-rback>‹ ゲスト一覧へ</button>`}

// ---------- 撮った後（測る・直す・保存）----------
function editHTML(){const d=ST.draft;
  return `<div class="fmcard" id="fmedit"><h3>${KN(d.k)[2]} ${E(d.ex)} <small>（${VN(d.view)}）</small></h3>
  ${d.vurl?`<div class="fmvbox"><video id="fmvid" src="${d.vurl}" playsinline muted preload="auto"></video>
    <input type="range" id="fmseek" min="0" max="1000" value="${d.pos||0}"><div class="fmrow"><button type="button" class="fmbtn fmsec" id="fmplay">▶ 再生</button><button type="button" class="fmbtn" id="fmgrab">📍 この瞬間で測る</button></div>
    <small class="fmhint">バーを動かして、いちばん見せたい瞬間（しゃがみきった所・ポーズが完成した所など）で「この瞬間で測る」を押してください。</small></div>`:''}
  <div class="fmstage" ${d.vurl&&!d.blob?'hidden':''}><canvas id="fmcv"></canvas><div id="fmbusy" class="fmbusy" hidden></div></div>
  <div id="fmres"></div>
  <div id="fmform" ${d.blob?'':'hidden'}>
   <label class="fml">今日のフォームの自信度 <b id="fmsv">${d.self}%</b><input type="range" id="fmself" min="0" max="100" step="5" value="${d.self}"></label>
   <textarea id="fmmemo" class="fmin" rows="2" placeholder="気づいたこと・トレーナーに言われたこと（例：ひざがつま先より前に出ないように）">${E(d.memo||'')}</textarea>
   <label class="fmchk"><input type="checkbox" id="fmmodel" ${d.model?'checked':''}> ⭐ これを「お手本」にする <small>（この種目をくらべる基準になります）</small></label>
   <button type="button" class="fmbtn fmsave" id="fmsave">💾 記録する</button></div>
  <button type="button" class="fmbtn fmsec" id="fmcancel">やめる</button></div>`}
function resHTML(d){if(d.busy)return '';if(d.err)return `<div class="fmwarn">${E(d.err)}</div>`;if(!d.kp)return '';
  const a=d.ang,list=FS(me()),mo=d.model?null:modelOf(list,gkey(d)),s=mo?sim(a,mo.ang):null,b=d.view==='front'?bal(a):null;
  return `<p class="fmhint">✋ 点（関節）がずれていたら、指でドラッグして直せます</p>
  ${s||b!=null?`<div class="fmxpt">フォーム点 <b>${s?s.v:b}点</b> ${rkTag(s?s.v:b)}</div><div class="fmscores">${s?`<div><b>${s.v}%</b><small>お手本に近い度</small><i>角度の差 平均${s.md}°</i></div>`:''}${b!=null?`<div><b>${b}%</b><small>左右バランス</small><i>肩・腰の傾き ${Math.abs(a.tiltS||0)}°・${Math.abs(a.tiltH||0)}°</i></div>`:''}</div>`:''}
  ${angTable([['今回',a]].concat(mo?[['⭐お手本',mo.ang]]:[]))}`}
function angTable(cols,diff){const keys=[...JOINTS.map(j=>j[0]),'trunk',...(cols.some(c=>c[1]&&c[1].tiltS!=null)?['tiltS','tiltH']:[])].filter(k=>cols.some(c=>c[1]&&c[1][k]!=null));
  if(!keys.length)return '';
  return `<table class="fmtab"><tr><th>部位</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}${diff?'<th>変化</th>':''}</tr>${keys.map(k=>{const v=cols.map(c=>c[1]&&c[1][k]);let dd='';
    if(diff){const [a,b]=[v[0],v[1]];if(a!=null&&b!=null){const ch=b-a;dd=`<td class="${diff[k]===1?'fmup':diff[k]===-1?'fmdn':''}">${ch>0?'+':''}${ch}°${diff[k]===1?' 👍':''}</td>`}else dd='<td>—</td>'}
    return `<tr><td>${ALAB[k]}</td>${v.map(x=>`<td>${x==null?'—':x+'°'}</td>`).join('')}${dd}</tr>`}).join('')}</table>`}
async function prepFile(file){const d={k:ST.k,ex:ST.ex==='__other'?(ST.exo||'').trim():ST.ex,view:ST.view,self:50,memo:'',model:false,t:Date.now()};
  if(!d.ex){say('種目名を入力してください');return}
  if(/^video/.test(file.type)||/\.(mov|mp4|m4v|webm)$/i.test(file.name||'')){d.vid=file;d.vurl=URL.createObjectURL(file);ST.draft=d;ST.step='edit';drawPage();return}
  const url=URL.createObjectURL(file);const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url}).catch(()=>null);
  if(!im){say('この写真は読みこめませんでした');return}ST.draft=d;ST.step='edit';await fromSource(im,im.naturalWidth,im.naturalHeight);URL.revokeObjectURL(url)}
// 写真（または動画の1コマ）→ 960px までに縮めて JPEG に → AI で関節を読む
async function fromSource(src,w,h){const d=ST.draft,sc=Math.min(1,960/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*sc);c.height=Math.round(h*sc);
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);d.r=c.width/c.height;d.blob=await new Promise(res=>c.toBlob(res,'image/jpeg',0.85));
  d.img=await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.src=URL.createObjectURL(d.blob)});d.kp=null;d.ang={};d.err='';d.busy=true;
  if(document.getElementById('fmedit'))editDraw();else drawPage();
  try{d.kp=await detect(c);if(!d.kp)d.err='体が見つかりませんでした。全身が写っている写真で、もう一度ためしてください（写真だけ保存もできます）。'}
  catch(e){console.warn('pose',e);d.err='AIの読みとりができませんでした（電波の弱い所では時間がかかります）。写真だけ保存もできます。'}
  d.busy=false;if(d.kp)d.ang=angs(d.kp,d.r);if(ST.draft===d)editDraw()}
function editDraw(){const d=ST.draft,cv=document.getElementById('fmcv');if(!cv||!d)return;const st=cv.parentElement;st.hidden=!d.blob&&!d.busy;
  if(d.img){const w=Math.min(900,(st.clientWidth||340)*(window.devicePixelRatio>1?2:1));sizeCv(cv,d.r,w);paint(cv,{kp:d.kp,ang:d.ang,id:'_'},{img:d.img,labels:true})}
  const b=document.getElementById('fmbusy');if(b){b.hidden=!d.busy;b.innerHTML='<span class="fmspin"></span>AIが体の位置を読みとり中…<small>はじめての時は少し時間がかかります</small>'}
  const r=document.getElementById('fmres');if(r)r.innerHTML=resHTML(d);const f=document.getElementById('fmform');if(f)f.hidden=!d.blob||d.busy}
function bindDrag(cv){let drag=-1;const pos=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
  cv.addEventListener('pointerdown',e=>{const d=ST.draft;if(!d||!d.kp)return;const [x,y]=pos(e);let best=-1,bd=0.06;
    PTS.forEach(i=>{const p=d.kp[i];if(!p)return;const dd=Math.hypot((p[0]-x)*d.r,p[1]-y);if(dd<bd){bd=dd;best=i}});if(best<0)return;drag=best;cv.setPointerCapture(e.pointerId);e.preventDefault()});
  cv.addEventListener('pointermove',e=>{if(drag<0)return;const d=ST.draft,[x,y]=pos(e);d.kp[drag]=[+Math.max(0,Math.min(1,x)).toFixed(4),+Math.max(0,Math.min(1,y)).toFixed(4),1];d.ang=angs(d.kp,d.r);d.fixed=true;
    paint(cv,{kp:d.kp,ang:d.ang,id:'_'},{img:d.img,labels:true});e.preventDefault()});
  const up=()=>{if(drag<0)return;drag=-1;const r=document.getElementById('fmres');if(r)r.innerHTML=resHTML(ST.draft)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.style.touchAction='none'}
async function saveDraft(){const m=me(),d=ST.draft;if(!d||!d.blob)return;const id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  try{await idbPut('img:'+id,d.blob);if(d.vid&&d.vid.size<=40*1024*1024)await idbPut('vid:'+id,d.vid)}catch(e){console.warn(e);say('スマホの空き容量が足りず、保存できませんでした');return}
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  const list=FS(m);if(d.model)list.forEach(f=>{if(gkey(f)===gkey(d))f.model=false});
  const f={id,t:Date.now(),k:d.k,ex:d.ex,view:d.view,r:+d.r.toFixed(4),kp:d.kp,ang:d.ang,bal:d.view==='front'&&d.kp?bal(d.ang):null,self:d.self,memo:(d.memo||'').slice(0,300),model:!!d.model,vid:!!(d.vid&&d.vid.size<=40*1024*1024),fixed:!!d.fixed,by:ADMIN?(typeof TN==='function'?TN():''):''};
  list.push(f);if(list.length>150){const old=list.splice(0,list.length-150);old.forEach(o=>{idbDel('img:'+o.id);idbDel('vid:'+o.id)})}
  IMC.set(id,Promise.resolve(d.img));
  const X=formXp(m,f,list),tot=X.shot+X.up+X.rank;f.xp={shot:X.shot,up:X.up,rank:X.rank};
  if(tot){try{gain(m,'tec',tot,`📹 ${KN(d.k)[1]}のフォーム美人「${d.ex}」${X.pt!=null?` ${X.pt}点（${RANKS[rk(X.pt)][0]}）`:''}${X.up||X.rank?' 上達ボーナス！':''}`)}catch(e){console.warn(e)}}
  ST.lastXp=Object.assign({tot,id},X);
  save();if(d.vurl)URL.revokeObjectURL(d.vurl);ST.draft=null;
  const n=list.filter(x=>gkey(x)===gkey(f)).length;ST.cmp=n>=2?{g:gkey(f),a:null,b:f.id,mode:'side'}:null;ST.step=n>=2?'cmp':'list';drawPage();
  say(tot?`記録しました！ +${tot} EXP`:(n>=2?`記録しました！ ${n}回目。前とくらべてみましょう`:'記録しました！ 次に撮ったら、くらべられます'))}
function xpBox(){const X=ST.lastXp;if(!X||!ST.cmp||ST.cmp.b!==X.id)return '';const L=[X.shot&&`📹 撮影 +${X.shot}`,X.up&&`📈 自己ベスト更新 +${X.up}`,X.rank&&`🎖 ランクアップ +${X.rank}`].filter(Boolean);
  return `<div class="fmxp"><div class="fmxpt">${X.pt!=null?`今回のフォーム点 <b>${X.pt}点</b> ${rkTag(X.pt)}`:'今回のフォーム点：⭐お手本を決めると出ます'}</div>${L.length?`<div class="fmxpl">${L.join('　')}</div><div class="fmxps">合計 <b>+${X.tot} EXP</b>（技）</div>`:''}${X.msg.length?`<small>${E(X.msg.join('・'))}</small>`:''}</div>`}

// ---------- くらべる・グラフ ----------
function srcList(){return ST.remote?ST.remote.forms:FS(me())}
function cmpHTML(){const list=srcList(),a=list.filter(f=>gkey(f)===ST.cmp.g).sort((x,y)=>x.t-y.t);if(!a.length){ST.step='list';return listHTML(me())}
  const C=ST.cmp;const ids=a.map(f=>f.id);if(!ids.includes(C.b))C.b=a[a.length-1].id;if(!ids.includes(C.a)||C.a===C.b)C.a=(a.find(f=>f.id!==C.b&&!f.model)||a.find(f=>f.id!==C.b)||a[0]).id;
  const A=a.find(f=>f.id===C.a),B=a.find(f=>f.id===C.b),mo=modelOf(list,C.g);
  const opt=sel=>a.map(f=>`<option value="${f.id}" ${f.id===sel?'selected':''}>${dstr(f.t)}${f.model?' ⭐お手本':''}</option>`).join('');
  const diff={};if(mo)Object.keys(ALAB).forEach(k=>{if(A.ang[k]!=null&&B.ang[k]!=null&&mo.ang[k]!=null){const x=Math.abs(A.ang[k]-mo.ang[k]),y=Math.abs(B.ang[k]-mo.ang[k]);diff[k]=y<x-2?1:y>x+2?-1:0}});
  const sa=scoreOf(A,list),sb=scoreOf(B,list);let msg='';
  if(sa.md!=null&&sb.md!=null)msg=sb.md<sa.md?`🎉 お手本との角度の差が <b>平均${sa.md}° → ${sb.md}°</b> に！ お手本に近づいています`:sb.md>sa.md?`お手本との差は 平均${sa.md}° → ${sb.md}°。次の1回で取りもどそう！`:`お手本との差は 平均${sb.md}° のまま。安定しています`;
  else if(!mo)msg='⭐お手本を決めると、「お手本に近づいたか」がわかります（下の一覧の ☆ をタップ）';
  const both=!ST.remote&&A.vid&&B.vid;
  return xpBox()+`<div class="fmcard"><h3>📊 くらべる：${gTitle(B)}</h3>
  <div class="fmpick"><label>前<select id="fmA">${opt(C.a)}</select></label><label>後<select id="fmB">${opt(C.b)}</select></label></div>
  <div class="fmseg">${[['side','ならべる'],['ghost','重ねる']].map(([k,l])=>`<button type="button" data-cm="${k}" class="${C.mode===k?'on':''}">${l}</button>`).join('')}</div>
  ${C.mode==='ghost'?`<div class="fmone1"><canvas id="fmcG"></canvas><small class="fmhint">黄色＝${dshort(B.t)}（後）、白い点線＝${dshort(A.t)}（前）。腰の位置と胴の長さをそろえて重ねています</small></div>`
   :`<div class="fmtwo"><figure><canvas id="fmcA"></canvas><figcaption>前 ${dstr(A.t)}</figcaption></figure><figure><canvas id="fmcB"></canvas><figcaption>後 ${dstr(B.t)}</figcaption></figure></div>`}
  ${both?`<div id="fmvv"></div><button type="button" class="fmbtn fmsec" id="fmvplay">▶ 2つの動画を同時に再生</button>`:''}
  ${msg?`<div class="fmmsg">${msg}</div>`:''}
  ${(sa.sim!=null||sb.sim!=null||sa.bal!=null||sb.bal!=null)?`<div class="fmscores">${sa.sim!=null||sb.sim!=null?`<div><small>お手本に近い度</small><b>${sa.sim??'—'}% → ${sb.sim??'—'}%</b></div>`:''}${sa.bal!=null||sb.bal!=null?`<div><small>左右バランス</small><b>${sa.bal??'—'}% → ${sb.bal??'—'}%</b></div>`:''}</div>`:''}
  ${angTable([['前',A.ang],['後',B.ang]].concat(mo&&mo.id!==A.id&&mo.id!==B.id?[['⭐お手本',mo.ang]]:[]),diff)}
  ${mo?'<p class="fmhint">👍 ＝ お手本の角度に近づいた所</p>':''}
  ${ST.remote?'':`<button type="button" class="fmbtn fmsec" id="fmshare">📤 くらべた画像を保存・送る</button>`}</div>
  ${sendHTML(B)}
  <div class="fmcard"><h3>📈 上達グラフ</h3>${chart(a,list)}</div>
  <div class="fmcard"><h3>🗂 この種目の記録（${a.length}回）</h3><div class="fmrecs">${a.slice().reverse().map(f=>{const s=scoreOf(f,list);return `<div class="fmrec"><canvas data-th="${f.id}" ${ST.remote?'data-noimg="1"':''}></canvas><div><b>${dstr(f.t)}</b> ${f.model?'<span class="fmstar">⭐お手本</span>':rkTag(fpt(s))}${f.xp&&(f.xp.shot+f.xp.up+f.xp.rank)?` <span class="fmxpb">+${f.xp.shot+f.xp.up+f.xp.rank}EXP</span>`:''}
    <small>${s.sim!=null?`お手本に近い度 ${s.sim}%・`:''}${s.bal!=null?`左右 ${s.bal}%・`:''}自信度 ${f.self??'—'}%${f.vid?'・🎥':''}${f.by?`・${E(f.by)}`:''}</small>${f.memo?`<i>${E(f.memo)}</i>`:''}</div>
    ${ST.remote?'':`<div class="fmrb"><button type="button" data-star="${f.id}" title="お手本にする">${f.model?'⭐':'☆'}</button><button type="button" data-del="${f.id}" title="消す">🗑</button></div>`}${fbHTML(f)}</div>`}).join('')}</div></div>
  ${ST.remote?'':`<button type="button" class="fmbtn" data-again>📷 この種目をもう一度撮る</button>`}
  <button type="button" class="fmbtn fmsec" data-tolist>‹ アルバムにもどる</button>`}
function chart(a,list){const W=340,H=150,P={l:30,r:10,t:10,b:24},n=a.length;if(n<2)return '<p class="fmhint">2回以上 記録すると、グラフが出ます。</p>';
  const xs=i=>P.l+(W-P.l-P.r)*(n===1?0.5:i/(n-1)),ys=v=>P.t+(H-P.t-P.b)*(1-v/100);
  const sc=a.map(f=>scoreOf(f,list));
  const SER=[['お手本に近い度','#4f7d2a',sc.map(s=>s.sim)],['左右バランス','#f39a1e',sc.map(s=>s.bal)],['自信度','#9b2f5e',a.map(f=>f.self)]].filter(s=>s[2].some(v=>v!=null));
  const line=(vals,c)=>{let d='',pen=false;vals.forEach((v,i)=>{if(v==null){pen=false;return}d+=(pen?'L':'M')+xs(i).toFixed(1)+','+ys(v).toFixed(1);pen=true});
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`+vals.map((v,i)=>v==null?'':`<circle cx="${xs(i).toFixed(1)}" cy="${ys(v).toFixed(1)}" r="3.5" fill="${c}" stroke="#fff" stroke-width="1.5"><title>${dstr(a[i].t)} ${v}%</title></circle>`).join('')};
  return `<svg class="fmchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="上達グラフ">${[0,50,100].map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${ys(v)}" y2="${ys(v)}" stroke="#dcebaa" stroke-width="1"/><text x="${P.l-5}" y="${ys(v)+4}" text-anchor="end" font-size="10" fill="#7a8460">${v}</text>`).join('')}
  <text x="${P.l}" y="${H-6}" font-size="10" fill="#7a8460">${dshort(a[0].t)}</text><text x="${W-P.r}" y="${H-6}" font-size="10" fill="#7a8460" text-anchor="end">${dshort(a[n-1].t)}</text>
  ${SER.map(s=>line(s[2],s[1])).join('')}</svg><div class="fmleg">${SER.map(s=>`<span><i style="background:${s[1]}"></i>${s[0]}</span>`).join('')}</div>
  ${SER.length===1?'<p class="fmhint">⭐お手本を決めると「お手本に近い度」、正面から撮ると「左右バランス」の線も出ます。</p>':''}`}
async function cmpDraw(){const list=srcList(),C=ST.cmp,A=list.find(f=>f.id===C.a),B=list.find(f=>f.id===C.b);if(!A||!B)return;const noImg=!!ST.remote;
  const g=document.getElementById('fmcG');if(g){const w=Math.min(900,g.parentElement.clientWidth*2||600);sizeCv(g,B.r,w);await paint(g,B,{noImg,ghost:alignKp(A.kp||[],A.r,B.kp||[],B.r)})}
  for(const [id,f] of [['fmcA',A],['fmcB',B]]){const c=document.getElementById(id);if(!c)continue;const w=Math.min(600,(c.parentElement.clientWidth||160)*2);sizeCv(c,f.r,w);await paint(c,f,{noImg,labels:true})}}
async function shareCmp(){const list=srcList(),C=ST.cmp,A=list.find(f=>f.id===C.a),B=list.find(f=>f.id===C.b);if(!A||!B)return;
  const w=540,hA=w/A.r,hB=w/B.r,H=Math.max(hA,hB),c=document.createElement('canvas');c.width=w*2+30;c.height=H+120;const x=c.getContext('2d');
  x.fillStyle='#f3f9dc';x.fillRect(0,0,c.width,c.height);x.fillStyle='#33501a';x.font='900 30px "Zen Maru Gothic",sans-serif';x.fillText(`📹 フォーム美人｜${A.ex}（${VN(A.view)}）`,14,42);
  const ca=document.createElement('canvas');sizeCv(ca,A.r,w);await paint(ca,A,{labels:true});const cb=document.createElement('canvas');sizeCv(cb,B.r,w);await paint(cb,B,{labels:true});
  x.drawImage(ca,10,62);x.drawImage(cb,w+20,62);x.font='900 26px "Zen Maru Gothic",sans-serif';x.fillText('前 '+dstr(A.t),14,H+100);x.fillText('後 '+dstr(B.t),w+24,H+100);
  x.font='700 20px "Zen Maru Gothic",sans-serif';x.fillStyle='#9b2f5e';x.textAlign='right';x.fillText('キタエル・クエスト',c.width-14,42);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.9)),file=new File([blob],'kitaeru-form.jpg',{type:'image/jpeg'});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:`フォーム美人 ${dstr(A.t)} → ${dstr(B.t)} #キタエルクエスト`});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='kitaeru-form.jpg';document.body.appendChild(a);a.click();a.remove();say('画像を保存しました')}
async function playBoth(){const list=srcList(),C=ST.cmp,box=document.getElementById('fmvv');if(!box)return;const [va,vb]=await Promise.all([idbGet('vid:'+C.a),idbGet('vid:'+C.b)]);
  if(!va||!vb){say('動画が見つかりませんでした');return}box.className='fmtwo';box.innerHTML=[va,vb].map((v,i)=>`<figure><video playsinline muted controls src="${URL.createObjectURL(v)}"></video><figcaption>${i?'後':'前'}</figcaption></figure>`).join('');
  const vs=[...box.querySelectorAll('video')];await Promise.all(vs.map(v=>new Promise(r=>{if(v.readyState>=2)r();else{v.onloadeddata=r;setTimeout(r,3000)}})));vs.forEach(v=>{v.currentTime=0;v.play().catch(()=>{})})}


// ---------- 💌 トレーナーからのコメント・スタンプ・プレゼント（MITSUさん：担当でなくても送れる）----------
// ログイン中：Firestore formFb {uid,fid,ex,ft,kind:'cmt'|'stamp'|'gift',val,text,from,fromUid,t,seen,got,thx}
// お試し（同じ端末）：記録の f.fb に入れる
const STAMPS=[['hana','🌸','花マル'],['nice','👍','ナイスフォーム！'],['up','📈','上達してる！'],['perfect','💯','カンペキ！'],['go','💪','その調子！'],['pose','🧘','きれいなポーズ！']];
const GIFTS=[['exp30','🎁','+30 EXP'],['exp50','🎁','+50 EXP'],['card','🥕','図鑑カード（おまかせ）']];
const isTr=()=>!!(window.AUTH&&AUTH.on&&AUTH.role==='trainer');
const fsOK=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const canSend=()=>ADMIN||isTr();
let FB=[];
const fbOf=f=>[...(f.fb||[]),...FB.filter(x=>x.fid===f.id)].sort((a,b)=>a.t-b.t);
function fbLabel(o){if(o.kind==='stamp'){const s=STAMPS.find(x=>x[0]===o.val)||STAMPS[0];return `${s[1]} <b>${s[2]}</b>`}
  if(o.kind==='gift'){const g=GIFTS.find(x=>x[0]===o.val)||GIFTS[0];const ck=o.card||(me().fbGot||{})[o._id||o.id];return `${g[1]} プレゼント <b>${ck&&FOODS[ck]?`「${E(FOODS[ck].name)}」カード`:g[2]}</b>`}
  return `💬 「${E(o.text)}」`}
function fbHTML(f){const L=fbOf(f);if(!L.length)return '';const guest=!canSend();
  return `<div class="fmfb">${L.map(o=>`<div class="fmfbi"><span>${fbLabel(o)}${o.kind!=='cmt'&&o.text?` 「${E(o.text)}」`:''}<small>${E(o.from)}トレーナー・${dshort(o.t)}</small></span>${o.thx?'<em>💗ありがとう</em>':guest?`<button type="button" data-thx="${E(o._id||o.lid)}">💗ありがとう</button>`:''}</div>`).join('')}</div>`}
function applyGift(m,o){const key=o._id||o.lid;m.fbGot=m.fbGot||{};if(m.fbGot[key])return;let ck='';
  if(o.kind==='gift'){if(o.val==='card'){const ks=Object.keys(FOODS).filter(k=>FOODS[k].cat!=='yoga');ck=ks[Math.floor(Math.random()*ks.length)];try{giveFood(m,ck)}catch(e){}o.card=ck;
      try{gain(m,'grit',5,`🎁 ${o.from}トレーナーから、フォーム美人の記録に「${FOODS[ck].name}」カードのプレゼント`,{by:o.from})}catch(e){}}
    else{const xp=o.val==='exp50'?50:30;try{gain(m,'grit',xp,`🎁 ${o.from}トレーナーから、フォーム美人の記録にプレゼント +${xp}EXP`,{by:o.from})}catch(e){}}}
  else if(o.kind==='stamp'){m.stats.grit+=5}
  m.fbGot[key]=ck||1;const ks=Object.keys(m.fbGot);if(ks.length>400)delete m.fbGot[ks[0]]}
async function sendFb(f,kind,val,text){const o={fid:f.id,ex:f.ex,ft:f.t,kind,val:val||'',text:(text||'').trim().slice(0,300),from:(typeof TN==='function'&&TN())||'トレーナー',t:Date.now(),seen:false,got:false,thx:false};
  if(kind==='cmt'&&!o.text){say('コメントを書いてください');return false}
  if(ST.remote){if(!fsOK()){say('ログインが必要です');return false}o.uid=ST.remote.uid;o.fromUid=AUTH.user.uid;
    try{const ref=await firebase.firestore().collection('formFb').add(o);FB.push(Object.assign({},o,{_id:ref.id}))}catch(e){console.warn(e);say(e&&e.code==='permission-denied'?'送れませんでした（Firebaseのルールの貼りかえが必要です）':'送れませんでした');return false}}
  else{const m=me();o.lid='l'+Date.now().toString(36);f.fb=f.fb||[];f.fb.push(o);applyGift(m,o);o.got=true;save()}
  say(kind==='gift'?'🎁 プレゼントを送りました':kind==='stamp'?'スタンプを送りました':'💬 コメントを送りました');return true}
let pulling=false;
async function pullFb(){if(pulling||!fsOK()||isTr()||ADMIN)return;let m;try{m=me()}catch(e){return}if(!m||m.tr)return;pulling=true;
  try{const q=await firebase.firestore().collection('formFb').where('uid','==',AUTH.user.uid).get();const L=[];q.forEach(d=>L.push(Object.assign({},d.data(),{_id:d.id})));FB=L;
    let got=0;for(const o of FB){if(o.kind!=='cmt'&&!(m.fbGot||{})[o._id]){applyGift(m,o);got++;firebase.firestore().doc('formFb/'+o._id).update({got:true}).catch(()=>{})}}
    if(got){save();say('📹 フォーム美人に、トレーナーから届きものがあります！')}}catch(e){console.warn('formFb',e)}
  pulling=false;try{badge()}catch(e){}}
const unseen=()=>FB.filter(o=>!o.seen).length;
function markSeen(){const L=FB.filter(o=>!o.seen);if(!L.length||!fsOK())return;L.forEach(o=>{o.seen=true;firebase.firestore().doc('formFb/'+o._id).update({seen:true}).catch(()=>{})})}
function badge(){const n=unseen();document.querySelectorAll('.fment').forEach(b=>{let i=b.querySelector('.fmnew1');if(n&&!i){i=document.createElement('em');i.className='fmnew1';b.appendChild(i)}if(i){if(n)i.textContent=`新着${n}`;else i.remove()}});
  const v=document.getElementById('view');if(n&&tab==='hero'&&v&&!document.getElementById('fmheronote')){const sc=v.querySelector('.scene');if(sc){sc.insertAdjacentHTML('afterend',`<button type="button" class="fment fmheronote" id="fmheronote">📬<span><b>フォーム美人に、トレーナーから届きものがあります</b><small>コメント・スタンプ・プレゼント ${n}件</small></span><i>›</i></button>`);document.getElementById('fmheronote').onclick=()=>{ST.step='list';ST.remote=null;go('form')}}}}
function inboxHTML(){if(canSend())return '';const list=FS(me()),L=FB.slice().sort((a,b)=>b.t-a.t).slice(0,6);if(!L.length)return '';
  return `<div class="fmcard fminbox"><h3>📬 トレーナーから届いたもの</h3>${L.map(o=>{const f=list.find(x=>x.id===o.fid);return `<div class="fmfbi ${o.seen?'':'fmunr'}"><span>${fbLabel(o)}${o.kind!=='cmt'&&o.text?` 「${E(o.text)}」`:''}<small>${E(o.from)}トレーナー・${E(o.ex)}（${dshort(o.ft)}の記録）</small></span>${f?`<button type="button" data-openf="${f.id}">見る</button>`:''}</div>`}).join('')}</div>`}
function sendHTML(B){if(!canSend())return '';return `<div class="fmcard fmsend"><h3>💌 ${dstr(B.t)}の記録に送る <small>（担当でなくても送れます）</small></h3>
  <div class="fml">スタンプ</div><div class="fmstamps">${STAMPS.map(([k,i,l])=>`<button type="button" data-stp="${k}">${i}<small>${l}</small></button>`).join('')}</div>
  <div class="fml">コメント</div><textarea id="fmcmt" class="fmin" rows="2" maxlength="300" placeholder="例：先月より ひざが深く曲がっています！ この調子で"></textarea><button type="button" class="fmbtn" id="fmsendc">💬 コメントを送る</button>
  <div class="fml">プレゼント</div><div class="fmgifts">${GIFTS.map(([k,i,l])=>`<button type="button" data-gft="${k}">${i} ${l}</button>`).join('')}</div>
  <p class="fmhint">ゲストのスマホに届き、「📬 トレーナーから届いたもの」に出ます。スタンプは根性+5、プレゼントはEXPや図鑑カードになります。</p></div>`}

// ---------- ページ ----------
function go(t){tab=t;render();window.scrollTo(0,0);if(t==='form')pullFb().then(()=>{if(tab==='form'&&ST.step==='list'&&FB.length&&!canSend())drawPage()})}
function drawPage(){const v=document.getElementById('view');if(!v)return;const m=me();
  document.querySelectorAll('#entrow .on,#tabs2 .on,#tabs .on').forEach(b=>b.classList.remove('on'));
  if(ST.step==='edit'&&!ST.draft)ST.step='list';if(ST.step==='cmp'&&!ST.cmp)ST.step='list';
  const body=ST.step==='edit'?editHTML():ST.step==='cmp'?cmpHTML():ST.remote?remoteGuestHTML():(remoteHTML()+(ADMIN&&window.AUTH&&AUTH.on&&AUTH.role==='trainer'?`<h3 class="fmh">📷 いま選んでいる会員（${E(m.name)}）のフォーム</h3>`:'')+listHTML(m));
  v.innerHTML=`<div class="fmpage" id="fmpage"><button type="button" class="subback" id="fmback">‹ もどる</button>
  <h2 class="fmtitle">📹 フォーム美人 <small>フォームの成長記録</small></h2>
  ${ST.step==='list'&&!ST.remote?`<p class="fmlead">写真か動画でフォームを撮ると、AIがひじ・ひざ・股関節などの<b>角度</b>を測ります。日付ごとに<b>ならべたり重ねたり</b>して、上達が目で見えます。<br><small>📱 写真・動画はこのスマホの中だけに保存されます。トレーナーには「骨組みの線と角度の数値」だけが届きます。</small></p>`:''}
  ${ST.kk?'<div class="fmkk">🩺 健康管理室から見ています。体の使い方の変化（角度・左右バランス）を、体調の相談にお使いください。</div>':''}
  ${body}</div>`;
  bind(v,m);if(!canSend()){markSeen();badge()}}
function bind(v,m){
  v.querySelector('#fmback').onclick=()=>{if(ST.step!=='list'){if(ST.draft&&ST.draft.vurl)URL.revokeObjectURL(ST.draft.vurl);ST.step='list';ST.draft=null;drawPage();window.scrollTo(0,0);return}
    if(ST.remote){ST.remote=null;drawPage();return}ST.kk=false;const l=(window.KQ_SUB&&KQ_SUB.last())||'hero';go(l==='form'?'hero':l)};
  v.querySelectorAll('[data-fk]').forEach(b=>b.onclick=()=>{ST.k=b.dataset.fk;ST.ex=null;drawPage()});
  v.querySelectorAll('[data-fv]').forEach(b=>b.onclick=()=>{ST.view=b.dataset.fv;drawPage()});
  const ex=v.querySelector('#fmex');if(ex)ex.onchange=()=>{ST.ex=ex.value;const o=v.querySelector('#fmexo');if(o)o.hidden=ST.ex!=='__other'};
  const exo=v.querySelector('#fmexo');if(exo)exo.oninput=()=>{ST.exo=exo.value};
  v.querySelectorAll('[data-fin]').forEach(i=>i.onchange=()=>{const f=i.files&&i.files[0];i.value='';if(f)prepFile(f)});
  v.querySelectorAll('[data-cmp]').forEach(b=>b.onclick=()=>{ST.cmp={g:b.dataset.cmp,a:null,b:null,mode:'side'};ST.step='cmp';drawPage();window.scrollTo(0,0)});
  v.querySelectorAll('[data-rg]').forEach(b=>b.onclick=async()=>{ST.remote=RS[+b.dataset.rg];FB=[];drawPage();window.scrollTo(0,0);
    try{const q=await firebase.firestore().collection('formFb').where('uid','==',ST.remote.uid).get();const L=[];q.forEach(d=>L.push(Object.assign({},d.data(),{_id:d.id})));FB=L;if(tab==='form'&&ST.remote)drawPage()}catch(e){console.warn('formFb',e)}});
  v.querySelectorAll('[data-stp]').forEach(b=>b.onclick=async()=>{const f=srcList().find(x=>x.id===ST.cmp.b);if(f&&await sendFb(f,'stamp',b.dataset.stp))drawPage()});
  v.querySelectorAll('[data-gft]').forEach(b=>b.onclick=async()=>{const f=srcList().find(x=>x.id===ST.cmp.b),g=GIFTS.find(x=>x[0]===b.dataset.gft);if(!f||!confirm(`${dstr(f.t)}の記録に「${g[2]}」をプレゼントしますか？`))return;if(await sendFb(f,'gift',g[0],(v.querySelector('#fmcmt')||{}).value||''))drawPage()});
  const sc=v.querySelector('#fmsendc');if(sc)sc.onclick=async()=>{const f=srcList().find(x=>x.id===ST.cmp.b);if(f&&await sendFb(f,'cmt','',v.querySelector('#fmcmt').value))drawPage()};
  v.querySelectorAll('[data-thx]').forEach(b=>b.onclick=()=>{const id=b.dataset.thx,o=FB.find(x=>x._id===id);if(o){o.thx=true;if(fsOK())firebase.firestore().doc('formFb/'+id).update({thx:true}).catch(()=>{})}else{FS(m).forEach(f=>(f.fb||[]).forEach(x=>{if(x.lid===id)x.thx=true}));save()}say('💗 ありがとうを送りました');drawPage()});
  v.querySelectorAll('[data-openf]').forEach(b=>b.onclick=()=>{const f=FS(m).find(x=>x.id===b.dataset.openf);if(!f)return;ST.cmp={g:gkey(f),a:null,b:f.id,mode:'side'};ST.step='cmp';drawPage();window.scrollTo(0,0)});
  const rb=v.querySelector('[data-rback]');if(rb)rb.onclick=()=>{ST.remote=null;drawPage()};
  const ag=v.querySelector('[data-again]');if(ag)ag.onclick=()=>{const f=FS(m).find(x=>x.id===ST.cmp.b);if(!f)return;ST.k=f.k;ST.view=f.view;const inL=exList(f.k).some(g=>g[1].includes(f.ex));ST.ex=inL?f.ex:'__other';ST.exo=inL?'':f.ex;ST.step='list';ST.cmp=null;drawPage();const n=document.querySelector('.fmnew');if(n)n.scrollIntoView({block:'start'})};
  const tl=v.querySelector('[data-tolist]');if(tl)tl.onclick=()=>{ST.step='list';ST.cmp=null;drawPage();window.scrollTo(0,0)};
  // サムネイル
  v.querySelectorAll('canvas[data-th]').forEach(c=>{const f=srcList().find(x=>x.id===c.dataset.th)||(ST.remote?null:FS(m).find(x=>x.id===c.dataset.th));if(!f)return;sizeCv(c,f.r,200);paint(c,f,{noImg:!!c.dataset.noimg,lw:3})});
  // 撮った後
  if(ST.step==='edit'){const d=ST.draft,cv=v.querySelector('#fmcv');if(cv)bindDrag(cv);editDraw();
    const vid=v.querySelector('#fmvid'),sk=v.querySelector('#fmseek');
    if(vid&&sk){const seek=()=>{if(vid.duration)vid.currentTime=vid.duration*sk.value/1000};sk.oninput=()=>{d.pos=+sk.value;vid.pause();seek()};
      vid.addEventListener('loadedmetadata',()=>{seek()});vid.addEventListener('timeupdate',()=>{if(!vid.paused&&vid.duration)sk.value=Math.round(vid.currentTime/vid.duration*1000)});
      v.querySelector('#fmplay').onclick=()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause()};
      vid.addEventListener('play',()=>v.querySelector('#fmplay').textContent='⏸ 止める');vid.addEventListener('pause',()=>v.querySelector('#fmplay').textContent='▶ 再生');
      v.querySelector('#fmgrab').onclick=async()=>{vid.pause();if(!vid.videoWidth){say('動画の読みこみ中です。少し待ってください');return}d.pos=+sk.value;await fromSource(vid,vid.videoWidth,vid.videoHeight);v.querySelector('.fmstage').scrollIntoView({behavior:'smooth',block:'center'})}}
    const sf=v.querySelector('#fmself');if(sf)sf.oninput=()=>{d.self=+sf.value;v.querySelector('#fmsv').textContent=d.self+'%'};
    const mm=v.querySelector('#fmmemo');if(mm)mm.oninput=()=>{d.memo=mm.value};
    const md=v.querySelector('#fmmodel');if(md)md.onchange=()=>{d.model=md.checked;const r=v.querySelector('#fmres');if(r)r.innerHTML=resHTML(d)};
    v.querySelector('#fmsave').onclick=saveDraft;
    v.querySelector('#fmcancel').onclick=()=>{if(d.vurl)URL.revokeObjectURL(d.vurl);ST.draft=null;ST.step='list';drawPage()}}
  // くらべる
  if(ST.step==='cmp'){const A=v.querySelector('#fmA'),B=v.querySelector('#fmB');if(A)A.onchange=()=>{ST.cmp.a=A.value;drawPage()};if(B)B.onchange=()=>{ST.cmp.b=B.value;drawPage()};
    v.querySelectorAll('[data-cm]').forEach(b=>b.onclick=()=>{ST.cmp.mode=b.dataset.cm;drawPage()});cmpDraw();
    const sh=v.querySelector('#fmshare');if(sh)sh.onclick=shareCmp;const pb=v.querySelector('#fmvplay');if(pb)pb.onclick=playBoth;
    v.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{const list=FS(m),f=list.find(x=>x.id===b.dataset.star);if(!f)return;const on=!f.model;list.forEach(x=>{if(gkey(x)===gkey(f))x.model=false});f.model=on;save();say(on?'⭐ お手本にしました':'お手本をはずしました');drawPage()});
    v.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const list=FS(m),i=list.findIndex(x=>x.id===b.dataset.del);if(i<0||!confirm(`${dstr(list[i].t)} の記録を消しますか？（写真・動画も消えます）`))return;const id=list[i].id;list.splice(i,1);idbDel('img:'+id);idbDel('vid:'+id);IMC.delete(id);save();drawPage()})}
  if(ADMIN&&window.AUTH&&AUTH.on&&AUTH.role==='trainer'&&!RS&&!RSload)loadRemote()}
async function loadRemote(){RSload=true;try{const q=await firebase.firestore().collection('stats').get();const out=[];q.forEach(d=>{const x=d.data();if(x&&Array.isArray(x.forms)&&x.forms.length)out.push({uid:d.id,name:x.name||'ゲスト',forms:x.forms.map(expand).sort((a,b)=>a.t-b.t)})});
  RS=out.sort((a,b)=>b.forms[b.forms.length-1].t-a.forms[a.forms.length-1].t)}catch(e){console.warn('forms',e);RS=[]}RSload=false;if(tab==='form'&&ST.step==='list'&&!ST.remote)drawPage()}

// ---------- トレーナーへ届ける要約（写真なし）：index.html の stats 同期が使う ----------
function flat(kp){const o=[];PTS.forEach(i=>{const p=kp&&kp[i];o.push(p?+p[0].toFixed(3):0,p?+p[1].toFixed(3):0,p?+(+p[2]).toFixed(2):0)});return o}
function expand(f){const kp=Array(33).fill(null);if(Array.isArray(f.kp))PTS.forEach((p,i)=>{if(f.kp[i*3+2]>0)kp[p]=[f.kp[i*3],f.kp[i*3+1],f.kp[i*3+2]]});return Object.assign({},f,{kp})}
window.kqFormSum=m=>(m&&m.forms||[]).filter(f=>f.kp).slice(-60).map(f=>({id:f.id,t:f.t,k:f.k,ex:f.ex,view:f.view,r:f.r,kp:flat(f.kp),ang:f.ang||{},bal:f.bal==null?null:f.bal,self:f.self==null?null:f.self,memo:f.memo||'',model:!!f.model}));

// ---------- 入口（記録・マイページ・管理）----------
function entBtn(id,sub){return `<button type="button" class="fment" id="${id}" data-goform="1">📹<span><b>フォーム美人</b><small>${sub}</small></span><i>›</i></button>`}
function inject(){const v=document.getElementById('view');if(!v||tab==='form')return;let m;try{m=me()}catch(e){return}if(!m)return;
  const n=FS(m).length,sub=n?`フォームを撮って上達をくらべる・これまで${n}回`:'フォームを撮ると、AIが体の角度を測ります';
  if(tab==='log'&&!document.getElementById('fmentlog')&&['lift','machine','yoga'].includes(logType)&&okK(m,logType)){const c=v.querySelector('.card.stack');if(c){c.insertAdjacentHTML('afterend',entBtn('fmentlog',sub));v.querySelector('#fmentlog').onclick=()=>{ST.k=logType;ST.ex=null;ST.step='list';ST.remote=null;go('form')}}}
  if(tab==='mypage'&&!ADMIN&&!document.getElementById('fmentmy')&&kindsOf(m).length){const h=v.querySelector('h2');const w=document.createElement('div');w.innerHTML=entBtn('fmentmy',sub);if(h)h.after(w.firstChild);else v.prepend(w.firstChild);
    v.querySelector('#fmentmy').onclick=()=>{ST.step='list';ST.remote=null;go('form')}}
  if(tab==='guild'&&ADMIN&&!document.getElementById('fmentadm')){const a=document.getElementById('trbz')||document.getElementById('mytr');const w=document.createElement('div');w.innerHTML=entBtn('fmentadm','ゲストのフォームの変化（骨組みと角度）を見る');
    if(a)a.after(w.firstChild);else v.prepend(w.firstChild);v.querySelector('#fmentadm').onclick=()=>{ST.step='list';ST.remote=null;go('form')}}
  if(!canSend())badge()}
const st=document.createElement('style');st.textContent=`
.fmpage{display:grid;gap:12px}.fmtitle{margin:4px 0 0}.fmtitle small{font-size:13px;opacity:.85;margin-left:6px}.fmlead{margin:0;background:#fff;border:3px solid #d6ec6e;border-radius:16px;padding:10px 12px;font-size:14px;line-height:1.7}.fmlead small{color:#7a8460}
.fmcard{background:#fff;border:3px solid #d6ec6e;border-radius:18px;padding:12px;display:grid;gap:9px}.fmcard h3{margin:0;color:#33501a;font-size:17px}.fmcard h3 small{font-size:12px;color:#7a8460}
.fmh{margin:6px 0 -2px;color:#33501a;font-size:16px}
.fmseg{display:flex;gap:6px;flex-wrap:wrap}.fmseg button{flex:1 1 0;min-width:0;border:2px solid #d6ec6e;background:#f3f9dc;color:#33501a;border-radius:12px;padding:8px 6px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}.fmseg button.on{background:#4f7d2a;border-color:#33501a;color:#fff}
.fmone{font-weight:900;color:#33501a}.fml{display:grid;gap:4px;font-weight:900;font-size:13px;color:#33501a}.fml select,.fmin{width:100%;box-sizing:border-box;border:2px solid #d6ec6e;border-radius:12px;padding:9px 10px;font:inherit;font-size:15px;background:#fff}
.fmhint{color:#7a8460;font-size:12.5px;margin:0;line-height:1.6}
.fmbtns{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fmbig{display:grid;place-items:center;gap:2px;background:#e8452c;color:#fff;border-radius:16px;padding:14px 6px;font-size:28px;cursor:pointer;box-shadow:0 4px 0 #a92e1b}.fmbig b{font-size:15px}.fmbig.fmv{background:#f39a1e;box-shadow:0 4px 0 #b86d0c}
.fmalb{display:block;text-align:center;border:2px dashed #4f7d2a;border-radius:12px;padding:9px;font-weight:900;color:#4f7d2a;cursor:pointer;font-size:14px}
.fmtips summary{cursor:pointer;font-weight:900;color:#33501a;font-size:14px}.fmtips ul{margin:6px 0 0;padding-left:20px;font-size:13px;line-height:1.7}
.fmgrp{gap:7px}.fmgt{font-weight:900;color:#33501a;display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}.fmgt small{font-size:12px;color:#7a8460}.fmcnt{margin-left:auto;background:#ffe600;border-radius:99px;padding:1px 9px;font-size:12px;color:#33501a}
.fmths{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}.fmths figure{margin:0;flex:0 0 auto;text-align:center}.fmths canvas{width:72px;height:auto;border-radius:10px;display:block;background:#f3f9dc}.fmths figcaption{font-size:11px;color:#7a8460}
.fmtr{font-size:13px}.fmup{color:#2f7d32;font-weight:900}.fmdn{color:#e8452c;font-weight:900}
.fmbtn{border:0;background:#4f7d2a;color:#fff;border-radius:14px;padding:11px 12px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 3px 0 #33501a}.fmbtn.fmsec{background:#f3f9dc;color:#33501a;box-shadow:none;border:2px solid #d6ec6e}.fmbtn.fmsave{background:#e8452c;box-shadow:0 3px 0 #a92e1b;font-size:17px;padding:13px}
.fmempty{background:#fff;border:3px dashed #d6ec6e;border-radius:16px;padding:14px;margin:0;font-size:14px;line-height:1.7;text-align:center}
.fmstage{position:relative}.fmstage canvas,.fmone1 canvas{width:100%;height:auto;display:block;border-radius:14px;background:#f3f9dc;touch-action:none}
.fmbusy{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;background:rgba(243,249,220,.82);border-radius:14px;font-weight:900;color:#33501a;text-align:center}.fmbusy small{font-weight:700;color:#7a8460}
.fmspin{width:34px;height:34px;border:5px solid #d6ec6e;border-top-color:#e8452c;border-radius:50%;animation:fmsp 1s linear infinite}@keyframes fmsp{to{transform:rotate(360deg)}}
.fmwarn{background:#fff3ef;border:2px solid #e8452c;border-radius:12px;padding:9px;font-size:13.5px;color:#a92e1b}
.fmvbox{display:grid;gap:6px}.fmvbox video{width:100%;max-height:60vh;border-radius:14px;background:#000}.fmvbox input[type=range]{width:100%}.fmrow{display:grid;grid-template-columns:1fr 2fr;gap:8px}
.fmscores{display:flex;gap:8px;flex-wrap:wrap}.fmscores>div{flex:1 1 130px;background:#f3f9dc;border-radius:14px;padding:8px 10px;display:grid}.fmscores b{font-size:22px;color:#33501a}.fmscores small{font-weight:900;color:#4f7d2a}.fmscores i{font-style:normal;font-size:11.5px;color:#7a8460}
.fmtab{width:100%;border-collapse:collapse;font-size:13.5px}.fmtab th{background:#4f7d2a;color:#fff;padding:5px;font-size:12.5px}.fmtab th:first-child{border-radius:10px 0 0 0}.fmtab th:last-child{border-radius:0 10px 0 0}.fmtab td{padding:5px;border-bottom:1px dashed #d6ec6e;text-align:center}.fmtab td:first-child{text-align:left;font-weight:900;color:#33501a}
.fmchk input{width:auto;margin:0;flex:0 0 auto}#fmform{display:grid;gap:9px}#fmform .fmbtn,.fmcard>.fmbtn{width:100%}.fmchk{display:flex;gap:6px;align-items:center;font-weight:900;font-size:14px;color:#9b2f5e;flex-wrap:wrap}.fmchk small{color:#7a8460;font-weight:700}
.fmpick{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fmpick label{display:grid;gap:3px;font-weight:900;font-size:13px;color:#33501a}.fmpick select{border:2px solid #d6ec6e;border-radius:10px;padding:7px;font:inherit;font-size:14px;background:#fff}
.fmtwo{display:grid;grid-template-columns:1fr 1fr;gap:8px}.fmtwo figure{margin:0}.fmtwo canvas,.fmtwo video{width:100%;height:auto;display:block;border-radius:12px;background:#f3f9dc}.fmtwo figcaption{text-align:center;font-weight:900;font-size:12.5px;color:#33501a;margin-top:3px}
.fmone1{display:grid;gap:4px}.fmmsg{background:#fffbd0;border:2px solid #ffe600;border-radius:12px;padding:9px 10px;font-size:14px;line-height:1.6}
.fmchart{width:100%;height:auto;display:block}.fmleg{display:flex;gap:12px;flex-wrap:wrap;font-size:12.5px;font-weight:900;color:#33501a}.fmleg i{display:inline-block;width:14px;height:4px;border-radius:2px;margin-right:4px;vertical-align:middle}
.fmrecs{display:grid;gap:8px}.fmrec .fmfb{flex-basis:100%}.fmrec{flex-wrap:wrap;display:flex;gap:8px;align-items:center;border-bottom:1px dashed #d6ec6e;padding-bottom:7px}.fmrec canvas{width:54px;height:auto;border-radius:8px;flex:0 0 auto;background:#f3f9dc}.fmrec>div:nth-child(2){flex:1;min-width:0;display:grid;font-size:14px}.fmrec small{color:#7a8460;font-size:12px}.fmrec i{font-style:normal;font-size:12.5px}
.fmstar{color:#9b2f5e;font-size:12px}.fmrb{display:flex;gap:4px}.fmrb button{border:2px solid #d6ec6e;background:#fff;border-radius:10px;font-size:18px;width:38px;height:38px;cursor:pointer}
.fmrl{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.fmrl button{border:2px solid #d6ec6e;background:#f3f9dc;border-radius:12px;padding:8px;font:inherit;font-weight:900;color:#33501a;display:grid;text-align:left;cursor:pointer}.fmrl small{font-weight:700;color:#7a8460;font-size:11.5px}
.fmfb{display:grid;gap:4px;margin-top:4px}.fmfbi{display:flex;gap:6px;align-items:center;background:#fff7e6;border-radius:10px;padding:5px 8px;font-size:13px}.fmfbi span{flex:1;min-width:0;display:block}.fmfbi small{display:block}.fmfbi small{color:#7a8460;font-size:11px}.fmfbi button{border:2px solid #f39a1e;background:#fff;border-radius:99px;padding:3px 8px;font:inherit;font-size:12px;font-weight:900;color:#e8452c;cursor:pointer;white-space:nowrap}.fmfbi em{font-style:normal;font-size:12px;color:#e8452c;white-space:nowrap}.fmunr{outline:2px solid #e8452c}
.fminbox{border-color:#f39a1e}.fmsend{border-color:#9b2f5e}.fmsend h3 small{color:#9b2f5e}.fmstamps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fmstamps button{border:2px solid #d6ec6e;background:#f3f9dc;border-radius:12px;padding:6px 2px;font-size:24px;cursor:pointer;display:grid;justify-items:center}.fmstamps small{font-size:11px;font-weight:900;color:#33501a}
.fmgifts{display:grid;gap:6px}.fmgifts button{border:2px solid #9b2f5e;background:#fff;color:#9b2f5e;border-radius:12px;padding:9px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}
.fmkk{background:#e8f4fb;border:2px solid #2f8fb0;border-radius:12px;padding:8px 10px;font-size:13.5px;color:#1f5f78;font-weight:700}
.fmnew1{font-style:normal;background:#e8452c;color:#fff;border-radius:99px;padding:2px 8px;font-size:12px;font-weight:900;white-space:nowrap}.fmheronote{border-color:#e8452c;background:#fff3ef}
.fmrk{justify-self:start;width:fit-content;display:inline-block;border-radius:99px;padding:1px 8px;font-size:12px;font-weight:900;background:#f3f9dc;color:#33501a;border:2px solid #d6ec6e;white-space:nowrap}.fmrk3{background:#ffeef3;border-color:#f3a0b8;color:#9b2f5e}.fmrk4{background:#ffe600;border-color:#e8452c;color:#a92e1b}
.fmxp{background:#fffbd0;border:3px solid #ffe600;border-radius:16px;padding:10px 12px;display:grid;gap:4px}.fmxpt{font-weight:900;color:#33501a}.fmxpt b{font-size:22px}.fmxpl{font-size:14px;font-weight:700}.fmxps{font-size:15px;color:#e8452c;font-weight:900}.fmxps b{font-size:22px}.fmxp small{color:#7a8460}
.fmxpb{font-size:11.5px;color:#e8452c;font-weight:900}.fmrule summary{cursor:pointer;font-weight:900;color:#33501a}.fmrule p{margin:0;font-size:13px;line-height:1.7}
.fment{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0;border:3px solid #f39a1e;background:#fff7e6;border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;font-size:26px;color:#33501a}.fment span{flex:1;display:grid}.fment b{font-size:15px}.fment small{font-size:12px;color:#7a8460}.fment i{font-style:normal;font-size:24px;color:#f39a1e}
`;document.head.appendChild(st);
// ================= つなぐ =================
const _rf=render;render=function(){if(tab==='form'){if(document.getElementById('fmpage')&&ST.step!=='list')return;const t=tab;tab='photo';try{_rf.apply(this,arguments)}catch(e){console.warn(e)}tab=t;try{drawPage()}catch(e){console.warn(e)}return}
  return _rf.apply(this,arguments)};
const vw=document.getElementById('view');if(vw)new MutationObserver(()=>{try{inject()}catch(e){console.warn(e)}}).observe(vw,{childList:true});
try{inject()}catch(e){}
// 🩺 健康管理室のパネルにも入口
let kkT=0;if(vw)new MutationObserver(()=>{if(kkT)return;kkT=requestAnimationFrame(()=>{kkT=0;try{const tb=document.querySelector('#kenko .kktabs');if(tb&&!document.getElementById('fmkkbtn')){tb.insertAdjacentHTML('afterend','<button type="button" class="fment" id="fmkkbtn">📹<span><b>ゲストのフォーム美人を見る</b><small>体の角度・左右バランスの変化（写真なし・骨組みと数値）</small></span><i>›</i></button>');document.getElementById('fmkkbtn').onclick=()=>{ST.kk=true;ST.step='list';ST.remote=null;go('form')}}}catch(e){}})}).observe(vw,{childList:true,subtree:true});
// ゲスト：トレーナーからの届きものを受けとる（2分ごと）
setTimeout(pullFb,6000);setTimeout(pullFb,20000);setInterval(pullFb,120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pullFb()});
window.KQform={angs,bal,sim,alignKp,ST,drawPage,go,expand};
})();
