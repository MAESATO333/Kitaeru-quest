// ===== 記録の日時・トレーニング種類・🔒わたしだけのトレーニング記録（MITSUさん 2026-11-27）=====
// ① 加圧トレ・マシン・YOGA・カパラバティ・食事セラピーの記録で「日にち（今日〜7日前）」と「時間（15分刻み）」を選べる。未来は選べない。
//    トレーナーの「自分のトレーニング」もゲストも同じ画面（vLog）なので、同じ条件になる。
//    過去の日を選んだ時は、EXPのグラフ（daily）と週の記録（wkStart・今週のEXP）を、その日の分として直す。
// ② 種類を1つ選ぶ（記録の文の先頭に付く）：加圧トレ・マシン＝🟢本番トレーニング／🟢宿題トレ／🟢自主トレ、
//    YOGA・カパラバティ＝🟢本番レッスン／🟢宿題レッスン／🟢自主レッスン、食事セラピー＝🟢本番レッスン／🟡宿題。
// ③ マイページに「🔒 わたしだけのトレーニング記録」。Firestore privLogs/{uid}/items（ルールで本人だけ読み書き）。
//    EXP・キタ酒場・カルテには出さない（中身が他の人に伝わらないように）。
(function(){
 if(typeof gain!=='function'||typeof vLog!=='function')return;
 const DMS=864e5,BACK=7,TR3={hon:'🟢本番トレーニング',hw:'🟢宿題トレ',self:'🟢自主トレ'},LS3={hon:'🟢本番レッスン',hw:'🟢宿題レッスン',self:'🟢自主レッスン'},
  KINDS={lift:TR3,machine:TR3,yoga:LS3,kapala:LS3,meal:{hon:'🟢本番レッスン',hw:'🟡宿題'}},RT=Object.keys(KINDS),WD='日月火水木金土';
 const p2=n=>String(n).padStart(2,'0');
 const ymdL=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
 const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
 const dayAgo=i=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);return d.getTime()};
 const fl15=t=>{const d=new Date(t);return d.getHours()*60+Math.floor(d.getMinutes()/15)*15};
 const hm=v=>`${Math.floor(v/60)}:${p2(v%60)}`;
 const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
 const E=s=>typeof esc==='function'?esc(s):String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const KIND=TR3;/* マイページの「わたしだけ」用 */
 const KL=()=>KINDS[logType]||TR3;
 // 最初に選ばれている種類：トレーナーがゲストの記録をつける時＝本番、ゲスト本人・トレーナー自身の記録＝自主トレ
 const kDef=()=>{const K=KL(),own=K.self?'self':'hw';try{const m=me();return (typeof ADMIN!=='undefined'&&ADMIN&&m&&!m.tr)?'hon':own}catch(e){return own}};

 // ---- 日にち・時間の選択（共通の部品）----
 const DT={
  def(){const n=Date.now();return {d:sod(n),m:fl15(n),k:''}},
  fix(st,back){const lo=dayAgo(back),td=sod(Date.now());if(!st||st.d>td||st.d<lo)st=Object.assign(DT.def(),st?{k:st.k}:{});const mx=st.d===td?fl15(Date.now()):23*60+45;if(st.m>mx)st.m=mx;return st},
  at(st){const d=new Date(st.d);d.setHours(Math.floor(st.m/60),st.m%60,0,0);return Math.min(d.getTime(),Date.now())},
  html(id,st,back){const td=sod(Date.now()),mx=st.d===td?fl15(Date.now()):23*60+45;let dO='',tO='';
   for(let i=0;i<=back;i++){const t=dayAgo(i);dO+=`<option value="${t}"${t===st.d?' selected':''}>${i===0?'今日 ':i===1?'昨日 ':''}${md(t)}</option>`}
   for(let v=0;v<=mx;v+=15)tO+=`<option value="${v}"${v===st.m?' selected':''}>${hm(v)}</option>`;
   return `<div class="kqdt"><label>📅 日にち<select data-dtd="${id}">${dO}</select></label><label>🕒 時間（15分刻み）<select data-dtm="${id}">${tO}</select></label></div>`},
  bind(root,id,st,back,redraw){const a=root.querySelector(`[data-dtd="${id}"]`),b=root.querySelector(`[data-dtm="${id}"]`);if(!a||!b)return;
   a.onchange=()=>{st.d=+a.value;DT.fix(st,back);redraw()};b.onchange=()=>{st.m=+b.value}},
 };
 window.kqDT=DT;

 // ---- ①② 記録画面（加圧トレ・マシン）----
 const inLog=()=>typeof tab!=='undefined'&&tab==='log'&&typeof logType!=='undefined'&&RT.includes(logType);
 let SEL=null;
 const sel=()=>{SEL=DT.fix(SEL,BACK);if(SEL.lt!==logType||!KL()[SEL.k]){SEL.k=kDef();SEL.lt=logType}return SEL};
 // 📝 宿題の［✏ 宿題の記録をつける］から来た時は「宿題」を選んでおく（hw.js）
 const _sel=sel;const selHw=()=>{const st=_sel();if(window.kqRecHw){window.kqRecHw=0;if(KL().hw)st.k='hw'}return st};
 // 2026-11-28 MITSUさん：本番トレーニング・レッスン（加圧・マシン・ヨガ・カパラバティ）は、基本はトレーナーが記録する（管理ページ「🏋 本番トレーニング・レッスンを記録」）。
 // ゲスト自身が代理で記録してもよい。宿題・自主トレは、記録する本人が記録する（ゲスト・トレーナー・社員・看護師）。
 const isAdm=()=>typeof ADMIN!=='undefined'&&ADMIN;
 const honNote=()=>{let m=null;try{m=me()}catch(e){}
  if(!isAdm())return '🟢 <b>本番</b>は、基本は担当トレーナーが記録します。トレーナーの記録がまだの時は、ご自身で<b>代理で記録</b>できます（同じ内容を2回記録しないでね）。宿題・自主トレは、ご自身で記録してください。';
  if(m&&m.tr)return '🟢 本番は「ゲストと一緒にやった時」の種類です。ご自身の練習は、ふだんは<b>宿題</b>か<b>自主トレ</b>を選んでください。';
  return '🟢 ゲストの本番トレーニング・レッスンは、管理ページ［★ 管理］の「🏋 本番トレーニング・レッスンを記録」から入れてください（ゲストのアプリに届きます）。この画面の記録は、この端末の中だけです。'};
 function box(){const f=document.getElementById('form');if(!f||!inLog())return;const st=selHw(),stk=f.querySelector('.stack')||f;let w=document.getElementById('kqrec');if(w)w.remove();
  w=document.createElement('div');w.id='kqrec';w.className='kqrec';
  w.innerHTML=`<div class="kqrh">いつの記録？</div>${DT.html('rec',st,BACK)}
   <div class="kqkind"><span>種類</span>${Object.keys(KL()).map(k=>`<button type="button" data-kqk="${k}" class="${st.k===k?'on':''}">${KL()[k]}</button>`).join('')}</div>
   <small class="kqnote">日にちは今日から7日前まで選べます（先の日は選べません）。種類は1つ選んでください（本番＝担当トレーナーと一緒の時）。</small>
   <div class="kqhon" id="kqhon"${st.k==='hon'?'':' hidden'}>${honNote()}</div>`;
  stk.insertBefore(w,stk.firstChild);
  DT.bind(w,'rec',st,BACK,box);
  w.querySelectorAll('[data-kqk]').forEach(b=>b.onclick=()=>{st.k=b.dataset.kqk;w.querySelectorAll('[data-kqk]').forEach(x=>x.classList.toggle('on',x.dataset.kqk===st.k));const hn=w.querySelector('#kqhon');if(hn)hn.hidden=st.k!=='hon'});
  const cg=document.getElementById('cgo');if(cg&&!cg.dataset.kq){cg.dataset.kq=1;cg.addEventListener('click',()=>{SEL=null})}}
 const _vL=vLog;vLog=function(){const r=_vL.apply(this,arguments);try{box()}catch(e){console.warn('kqrec',e)}return r};

 // 記録するとき：選んだ日時（extra.at）と「自主トレ／宿題」を付ける。
 // 「＋メニューに追加」の時もここを通るので、メニューの1つ1つに、その時の日時が残る。
 const _g=gain;gain=function(m,stat,xp,text,extra){
  if(inLog()&&typeof text==='string'&&!(extra&&('at' in extra))){const st=sel(),at=DT.at(st);extra=Object.assign({},extra||{},{at});
   if(KL()[st.k])text=`${KL()[st.k]}｜${text}`;if(st.d!==sod(Date.now()))text+=`（📅 ${md(at)} ${hm(st.m)} の記録）`;
   const capt=typeof _cap!=='undefined'&&_cap;if(!capt)setTimeout(()=>{SEL=null},0);
   return _g.call(this,m,stat,xp,text,extra)}
  return _g.apply(this,arguments)};

 // 過去の日の記録：その日から今日までのEXPグラフ（daily）と、週の始まりの値（wkStart）に足す。
 // 先週より前の分は「今週のEXP（チーム対抗戦）」には入れない（レベルには入る）。
 window.kqBackfill=function(m,T,xp){try{if(!m||!(xp>0))return;const sh=((window.S&&S.dayShift)||0)*DMS,dk=ymdL(T),today=ymdL(Date.now()+sh);if(dk>=today)return;
  const dl=m.daily=m.daily||{},ks=Object.keys(dl).sort(),prev=ks.filter(k=>k<dk).pop(),had=dl[dk]!=null;
  const tdv=dl[today];ks.forEach(k=>{if(k>=dk)dl[k]+=xp});
  if(!had){if(prev!=null)dl[dk]=dl[prev]+xp;else{const nx=ks.find(k=>k>dk);dl[dk]=nx!=null?dl[nx]:(tdv!=null?tdv+xp:total(m))}}
  const wa=Math.floor(((T+sh+(9-4)*36e5)/DMS-2)/7),cur=weekNo();
  if(wa<cur){m.weekXp=Math.max(0,(m.weekXp||0)-xp);const w=m.wkStart=m.wkStart||{};Object.keys(w).forEach(k=>{if(+k>wa)w[k]+=xp})}
  }catch(e){console.warn('kqBackfill',e)}};

 // ---- ③ マイページ「🔒 わたしだけのトレーニング記録」----
 const PBACK=30,ok=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
 const col=()=>firebase.firestore().collection('privLogs').doc(AUTH.user.uid).collection('items');
 let PL=null,PLU='',PST=null,BUSY=false;
 async function load(){const u=AUTH.user.uid;if(PL&&PLU===u)return;PLU=u;try{const q=await col().orderBy('t','desc').limit(60).get();PL=[];q.forEach(d=>PL.push(Object.assign({id:d.id},d.data())))}catch(e){console.warn('privLogs',e);PL={err:e.code||'err'}}}
 async function pbox(){if(typeof tab==='undefined'||tab!=='mypage'||(typeof ADMIN!=='undefined'&&ADMIN))return;const v=document.getElementById('view');if(!v)return;
  let s=document.getElementById('kqpriv');if(!s){s=document.createElement('section');s.id='kqpriv';const a=v.querySelector('.mysum');if(a)a.after(s);else v.appendChild(s)}
  const head=`<h2>🔒 わたしだけのトレーニング記録</h2><div class="kqlock"><b>🔒 この部分は、他の誰にも見れません！</b><small>あなたのアカウントだけが読み書きできます。トレーナー・スタッフにも見えません。ここに書いたことはEXP・キタ酒場・カルテには出ません。</small></div>`;
  if(!ok()){s.innerHTML=head+'<div class="card muted" style="font-size:13px">ログインすると使えます。</div>';return}
  if(!PL||PLU!==AUTH.user.uid){s.innerHTML=head+'<div class="card muted" style="font-size:13px">読みこんでいます…</div>';await load();if(tab!=='mypage'||!document.getElementById('kqpriv'))return}
  PST=DT.fix(PST,PBACK);if(!KIND[PST.k])PST.k='self';const st=PST;
  const L=Array.isArray(PL)?PL:[];
  s.innerHTML=head+`<div class="card stack kqpv">${DT.html('pv',st,PBACK)}
   <div class="kqkind"><span>種類</span>${Object.keys(KIND).map(k=>`<button type="button" data-pk="${k}" class="${st.k===k?'on':''}">${KIND[k]}</button>`).join('')}</div>
   <textarea id="kqptx" rows="3" maxlength="400" placeholder="例：スクワット 20回×3セット、腕立て 10回×2。最後はきつかった！"></textarea>
   <button type="button" class="btn-main" id="kqpsv">🔒 わたしだけの記録に残す</button>
   ${PL&&PL.err?`<p class="muted" style="font-size:12px">読みこめませんでした（${E(PL.err)}）。お手数ですが、トレーナーにお知らせください。</p>`:''}
   <ul class="kqpl">${L.map(x=>`<li><small>${md(x.t)} ${hm(fl15(x.t))}${x.kind&&KIND[x.kind]?'・'+KIND[x.kind]:''}</small><p>${E(x.text||'')}</p><button type="button" data-pd="${E(x.id)}" aria-label="消す">✕</button></li>`).join('')||'<li class="muted">まだありません。自分だけで続けたいトレーニングを、ここに残せます。</li>'}</ul></div>`;
  const keep=()=>{const t=document.getElementById('kqptx');return t?t.value:''};
  DT.bind(s,'pv',st,PBACK,()=>{const t=keep();pbox().then(()=>{const x=document.getElementById('kqptx');if(x)x.value=t})});
  s.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{st.k=b.dataset.pk;s.querySelectorAll('[data-pk]').forEach(x=>x.classList.toggle('on',x.dataset.pk===st.k))});
  s.querySelector('#kqpsv').onclick=async()=>{if(BUSY)return;const t=s.querySelector('#kqptx').value.trim();if(!t){toast('トレーニングの内容を書いてください');return}
   BUSY=true;const o={t:DT.at(st),kind:st.k||'',text:t.slice(0,400),at:Date.now()};
   try{const r=await col().add(o);(PL=Array.isArray(PL)?PL:[]).push(Object.assign({id:r.id},o));PL.sort((a,b)=>b.t-a.t);PST=null;toast('🔒 わたしだけの記録に残しました');pbox()}
   catch(e){alert('保存できませんでした：'+(e.code||e))}finally{BUSY=false}};
  s.querySelectorAll('[data-pd]').forEach(b=>b.onclick=async()=>{if(!confirm('この記録を消しますか？'))return;try{await col().doc(b.dataset.pd).delete();PL=PL.filter(x=>x.id!==b.dataset.pd);pbox()}catch(e){alert('消せませんでした：'+(e.code||e))}});
 }
 if(typeof vMy==='function'){const _vM=vMy;vMy=function(){const r=_vM.apply(this,arguments);try{pbox()}catch(e){console.warn('kqpriv',e)}return r}}
})();

// ===== 👑 代表者だけの設定（MITSUさん 2026-11-27）=====
// 「トレーナーを登録する」と「🤖 AIの使用回数・上限」は、トレーナー画面には出さない。代表者だけ、「👑 運営代表責任者 専用」（#ownp）のすぐ下の閉じた箱にまとめる。
(function(){
 let OPEN=false,WANT=0;
 /* 「トレーナーを登録する」を開いて、名前の欄へ（画面が描き直されても4秒間は開いたままにする） */
 function openReg(go){const X=document.getElementById('ownbox');if(!X)return;if(!X.open)X.open=true;const A=document.querySelector('#acct > details.acctd');if(A&&!A.open)A.open=true;
  if(go){(A||X).scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>{openReg(0);const n=document.getElementById('an');if(n)try{n.focus({preventScroll:true})}catch(e){}},500)}}
 try{const st=document.createElement('style');st.textContent='.owntr{display:block;width:100%;margin:0 0 12px;font-size:19px;padding:14px 10px;background:#7a2350!important;color:#fff!important;border:0;border-radius:14px;box-shadow:0 3px 0 #4d1532;font-weight:800}.owntr small{display:block;font-size:12px;font-weight:600;opacity:.9}.ownbox>summary b{color:#7a2350}';document.head.appendChild(st)}catch(e){}
 function own(){if(!(window.AUTH&&AUTH.owner)||typeof tab==='undefined'||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;
  const items=['acct','aicap'].map(id=>document.getElementById(id)).filter(Boolean);if(!items.length)return;
  let b=document.getElementById('ownbox');
  if(!b){b=document.createElement('details');b.id='ownbox';b.className='acctd ownbox';b.open=OPEN;b.innerHTML='<summary><b>👔 トレーナー登録・🤖 AIの使用回数</b> <small>（代表者だけ・タップで開く）</small></summary>';b.ontoggle=()=>{OPEN=b.open};const op=document.getElementById('ownp');if(op&&op.parentNode===v)op.after(b);else items[0].before(b)}
  {const op=document.getElementById('ownp');if(op&&op.parentNode===v&&op.nextElementSibling!==b)op.after(b)}
  items.forEach(x=>{if(x.parentNode!==b)b.appendChild(x)})
  if(WANT&&Date.now()-WANT<4000)openReg(0);
  /* 2026-11-27 MITSUさん「探しにくい！」：［管理］のいちばん上（通知カードのすぐ下）に、代表者だけの大きなボタン */
  let t=document.getElementById('ownTrBtn');
  if(!t){t=document.createElement('button');t.type='button';t.id='ownTrBtn';t.className='btn-main owntr';t.innerHTML='👔 トレーナーを登録する<small>（代表者だけ）</small>';
   t.onclick=()=>{WANT=Date.now();OPEN=true;openReg(1)}}
  const pt=document.getElementById('kqpushtop');
  if(pt&&pt.parentNode===v){if(pt.nextElementSibling!==t)pt.after(t)}else if(v.firstChild!==t)v.insertBefore(t,v.firstChild)}
 let MO=null;const _r=render;render=function(){const r=_r.apply(this,arguments);try{own();if(!MO&&window.AUTH&&AUTH.owner){const v=document.getElementById('view');if(v){MO=new MutationObserver(()=>{const A=document.getElementById('acct'),B=document.getElementById('aicap'),O=document.getElementById('ownp'),X=document.getElementById('ownbox');if(A&&A.parentNode!==X||B&&B.parentNode!==X||O&&X&&O.nextElementSibling!==X||!document.getElementById('ownTrBtn'))own()});MO.observe(v,{childList:true})}}}catch(e){console.warn('ownbox',e)}return r};
})();
