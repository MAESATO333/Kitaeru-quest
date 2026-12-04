// ===== 👥 管理ページ下のゲスト欄を「本物のゲスト」にする（MITSUさん 2026-11-28）=====
// それまで「会員区別と記録の許可」「ゲストの評価をつける」「おすすめ野菜を贈る」「トレーナー：会員を評価する」「称号を授ける」「今日の入室」は、
// この端末の中だけの見本データ（ゲスト06〜79 など）を選んでいて、実際に登録したゲストが出ず、ゲストにも届いていなかった。
// ログインしたトレーナーの時だけ、ゲスト欄を「アプリに登録したゲスト」（Firestore roles の会員）に入れかえ、押した内容をゲストへ届ける。
// ・おすすめ野菜・スタンプ・称号 → tgift/{id}（読めるのはトレーナーと、そのゲスト本人だけ）。ゲストの端末で1回だけEXP・図鑑・称号に入る。
// ・会員区別と記録の許可 → gcourse/{ゲストのuid}（ゲスト本人とトレーナーが読める。書けるのはトレーナー。本人は最初の会員区別だけ）。
// ・ゲストの評価 → gEval/{id}（トレーナーだけが読める。ゲストには見せない）。通信簿の「評価の良いところ」にも使う。
// ・今日の入室 → checkins/{日付_uid}（QR入室と同じ。via:'tr'）。ゲストの端末で入室のお祝い・根性+20。
// ・称号を授けるに、ゲストをえらぶ欄を追加（前は「会員を評価する」の欄で選んだ人に授けていた）。
// ・ログインしていない見本の画面は今まで通り（端末の中だけ）。読むのはギルド画面を開いた時と、60秒以上たってからだけ（軽さ）。AIなし・費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const fs=()=>firebase.firestore();
const on=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const isTr=()=>on()&&typeof ADMIN!=='undefined'&&ADMIN&&AUTH.role==='trainer';
const isG=()=>on()&&typeof ADMIN!=='undefined'&&!ADMIN&&AUTH.role==='member';
const uid=()=>AUTH.user.uid;
const p2=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const nz=x=>String(x||'').replace(/[\s　]/g,'');
// 2026-11-28 Firestoreの読みこみを減らす（PR #178 と同じ考え方）：名簿は5分、入室とゲストに届いたものは2分に1回まで。画面が裏の時は読まない
const FRESH=5*60000,FRESH2=2*60000,D=864e5,hid=()=>typeof document!=='undefined'&&document.hidden;
const RULE='Firebaseのルールの貼りかえが必要かもしれません（代表者にお知らせください）';
const errT=e=>e&&e.code==='permission-denied'?RULE:'通信できませんでした。電波のよい所でもう一度押してください';

// ================= トレーナー =================
// GU：アプリに登録したゲスト（roles の会員）。同じ人（同じ本人ID）は1回だけ。担当は roles.coach か、担当ゲスト一覧（guests）の担当
const T={gu:null,at:0,busy:0,err:'',ci:{},last:{},ciAt:0,sel:'',ev:{},cs:{}};
async function load(force){if(T.busy||(!force&&(hid()||(T.gu&&(kqFresh('gsel')||Date.now()-T.at<FRESH)))))return;T.busy=1;
 try{const d=fs(),[r,g]=await Promise.all([kqRoles(),kqCol('guests').catch(()=>null)]);
  const co={};if(g)g.forEach(x=>{const v=x.data();if(v.name&&v.coach&&!co[nz(v.name)])co[nz(v.name)]=v.coach});
  const L=[];r.forEach(x=>{const v=x.data();if(x.id.startsWith('g_')||v.role!=='member')return;const name=v.name||'（名前なし）';L.push({uid:x.id,name,coach:v.coach||co[nz(name)]||'',t:+v.t||0})});
  L.sort((a,b)=>a.name.localeCompare(b.name,'ja'));T.gu=L;T.err='';T.at=Date.now();kqMark('gsel')}
 catch(e){console.warn('gsel',e);T.err=errT(e);T.gu=T.gu||[]}
 T.busy=0;patch();stag()}
async function loadCi(force){if(!force&&(hid()||kqFresh('gselCi')||Date.now()-T.ciAt<FRESH2))return;T.ciAt=Date.now();kqMark('gselCi');
 try{const from=ymd(Date.now()-60*D),q=await fs().collection('checkins').where('date','>=',from).get(),td=ymd(Date.now()),ci={},last={};
  q.forEach(x=>{const v=x.data();if(!v.uid)return;if(v.date===td)ci[v.uid]=Object.assign({id:x.id},v);if(!last[v.uid]||v.date>last[v.uid])last[v.uid]=v.date});T.ci=ci;T.last=last;T.ciOk=1}
 catch(e){console.warn('gsel ci',e)}nyu();stag()}
const mine=g=>g.coach===TN();
function opts(sel){const G=T.gu||[],a=G.filter(mine),b=G.filter(g=>!mine(g));const o=g=>`<option value="${E(g.uid)}"${g.uid===sel?' selected':''}>${E(g.name)}さん${g.coach&&!mine(g)?`（担当：${E(g.coach)}）`:''}</option>`;
 if(!G.length)return `<option value="">${T.gu?'アプリに登録したゲストがまだいません':'読みこみ中…'}</option>`;
 return `<option value="">👆 タップしてゲストをえらぶ</option>${a.length?`<optgroup label="わたしの担当ゲスト">${a.map(o).join('')}</optgroup>`:''}${b.length?`<optgroup label="${a.length?'ほかのゲスト':'ゲスト'}">${b.map(o).join('')}</optgroup>`:''}`}
const gOf=id=>(T.gu||[]).find(g=>g.uid===id);
const pickG=sel=>{const g=gOf(sel&&sel.value);if(!g){say('先にゲストをえらんでください');return null}T.sel=g.uid;return g};
// ゲスト欄（select）を本物のゲストに入れかえる。選んだ人は、ほかの欄でもそのまま選ばれた状態にする（もう一度えらばなくてよい）
function fill(id){const s=document.getElementById(id);if(!s)return null;const key=(T.gu?T.gu.length:-1)+'|'+T.at;if(s.dataset.kqg===key)return s;s.dataset.kqg=key;s.innerHTML=opts(T.sel);s.value=gOf(T.sel)?T.sel:'';return s}
function note(sec,html){if(!sec)return;let n=sec.querySelector('.kqgsn');if(!n){n=document.createElement('p');n.className='kqgsn muted';n.style.cssText='font-size:12px;margin:0;color:#2f6d2a';const c=sec.querySelector('.card')||sec;c.insertBefore(n,c.firstChild)}n.innerHTML=html}
const secOf=h=>{const v=document.getElementById('view');const x=v&&[...v.querySelectorAll('h2')].find(e=>e.textContent.trim()===h);return x?{h:x,card:x.nextElementSibling}:null};
const gift=async(g,kind,k,msg)=>{const it={uid:g.uid,gname:g.name.slice(0,20),kind,k:String(k).slice(0,40),tn:TN(),fromUid:uid(),t:Date.now()};if(msg)it.msg=String(msg).slice(0,200);await fs().collection('tgift').add(it)};

function patch(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;
 const warn=T.err?`<span style="color:#b04a00">⚠ ${E(T.err)}</span>`:'';
 // ---- 会員区別と記録の許可 ----
 {const s=fill('cpm');if(s){const sec=document.getElementById('cpan');note(sec,`👥 アプリに登録したゲストが出ます。変えると、ゲストのアプリにも反映されます。${warn}`);
  s.onchange=()=>{T.sel=s.value;cpDraw()};cpDraw()}}
 // ---- ゲストの評価をつける ----
 {const s=fill('tevm');if(s){note(document.getElementById('tev'),`👥 アプリに登録したゲストが出ます。評価はトレーナーだけが見られます（ゲストには見えません）。${warn}`);
  s.onchange=()=>{T.sel=s.value;evDraw()};evDraw();
  const b=document.getElementById('tevsave');if(b)b.onclick=async()=>{const g=pickG(s);if(!g)return;const v={};(typeof TEV!=='undefined'?TEV:[]).forEach(([k])=>{const i=document.getElementById('tev_'+k),l=document.getElementById('tev_'+k+'v');if(i&&l&&l.textContent!=='—')v[k]=+i.value});
   if(!Object.keys(v).length){say('スライダーを1つ以上動かしてください');return}const memo=(document.getElementById('tevmemo')||{}).value||'';
   b.disabled=true;try{const it={uid:g.uid,gname:g.name.slice(0,20),v,memo:memo.trim().slice(0,120),tn:TN(),fromUid:uid(),t:Date.now()};const r=await fs().collection('gEval').add(it);(T.ev[g.uid]=T.ev[g.uid]||[]).push(Object.assign({id:r.id},it));
    TEV.forEach(([k])=>{const i=document.getElementById('tev_'+k),l=document.getElementById('tev_'+k+'v');if(i)i.value=50;if(l)l.textContent='—'});document.getElementById('tevmemo').value='';evDraw();say(`${g.name}さんの評価を保存しました`)}
   catch(e){alert('保存できませんでした：'+errT(e))}b.disabled=false}}}
 // ---- おすすめ野菜を贈る ----
 {const s=fill('om');if(s){const sc=secOf('おすすめ野菜を贈る');note(sc&&sc.card,`👥 アプリに登録したゲストが出ます。贈ると、ゲストのアプリの図鑑に入り、+30 EXP が届きます。${warn}`);
  s.onchange=()=>{T.sel=s.value};
  const b=document.getElementById('ogive');if(b)b.onclick=async()=>{const g=pickG(s);if(!g)return;const k=(document.getElementById('ok')||{}).value,f=FOODS[k];if(!f){say('野菜をえらんでください');return}const msg=((document.getElementById('omsg')||{}).value||'').trim();
   b.disabled=true;try{await gift(g,'veg',k,msg);document.getElementById('omsg').value='';say(`🥬 ${g.name}さんに「${f.name}」を贈りました`)}catch(e){alert('贈れませんでした：'+errT(e))}b.disabled=false}}}
 // ---- トレーナー：会員を評価する（スタンプ） ----
 {const s=fill('gm');if(s){const sc=secOf('トレーナー：会員を評価する');note(sc&&sc.card,`👥 アプリに登録したゲストが出ます。スタンプはゲストのアプリにEXPつきで届きます。${warn}`);
  s.onchange=()=>{T.sel=s.value;const t=document.getElementById('gtm');if(t)t.value=s.value};
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{const g=pickG(s);if(!g)return;const st=STAMPS.find(x=>x.id===b.dataset.s);if(!st)return;
   b.disabled=true;try{await gift(g,'stamp',st.id);say(`💮 ${g.name}さんに「${st.label}」スタンプを送りました`)}catch(e){alert('送れませんでした：'+errT(e))}b.disabled=false})}}
 // ---- 称号を授ける（ゲストをえらぶ欄を追加） ----
 {const sc=secOf('称号を授ける');if(sc&&sc.card){let s=document.getElementById('gtm');
  if(!s){const l=document.createElement('label');l.innerHTML='ゲスト<select id="gtm"></select>';sc.card.insertBefore(l,sc.card.firstChild);s=document.getElementById('gtm')}
  fill('gtm');note(sc.card,`👥 授けるゲストをえらんでください。称号はゲストのアプリに届きます。${warn}`);
  s.onchange=()=>{T.sel=s.value;const m=document.getElementById('gm');if(m)m.value=s.value};
  const b=document.getElementById('give');if(b){b.textContent='このゲストに授ける';b.onclick=async()=>{const g=pickG(s);if(!g)return;const t=(document.getElementById('gt')||{}).value;if(!t){say('称号をえらんでください');return}
   b.disabled=true;try{await gift(g,'title',t);say(`🏅 ${g.name}さんに称号「${t}」を授けました`)}catch(e){alert('授けられませんでした：'+errT(e))}b.disabled=false}}}}
 nyu();dk();stag()}

// 会員区別（gcourse/{uid}）
async function cpDraw(){const b=document.getElementById('cpb'),s=document.getElementById('cpm');if(!b||!s)return;const g=gOf(s.value);
 if(!g){b.innerHTML='<p class="muted" style="font-size:13px">ゲストをえらぶと、今の会員区別と許可が出ます。</p>';return}
 if(!T.cs[g.uid]){b.innerHTML='<p class="muted">読みこみ中…</p>';try{const d=await fs().doc('gcourse/'+g.uid).get();T.cs[g.uid]=d.exists?d.data():{allow:[]}}catch(e){b.innerHTML=`<p class="muted">読みこめませんでした（${E(errT(e))}）</p>`;return}
  if(document.getElementById('cpm')!==s||s.value!==g.uid)return}
 const c=T.cs[g.uid],al=c.allow||[];
 b.innerHTML=`<label>会員区別<select id="cpc"><option value="">（まだえらんでいない）</option>${COURSES.map(([k,l])=>`<option value="${k}" ${c.course===k?'selected':''}>${l}</option>`).join('')}</select></label>
  <div class="callow"><div style="font-size:13px;font-weight:700">ほかに記録を許可する</div>${COURSES.filter(x=>x[0]!==c.course).map(([k,l])=>`<label><input type="checkbox" data-al="${k}" ${al.includes(k)?'checked':''}> ${l}</label>`).join('')}</div>
  ${c.tn?`<small class="muted">さいごに変えた人：${E(c.tn)}${c.t?`（${new Date(c.t).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})}）`:''}</small>`:''}`;
 const put=async(n,msg)=>{const o={course:n.course||'',allow:(n.allow||[]).filter(k=>k!==n.course).slice(0,5),tn:TN(),t:Date.now()};try{await fs().doc('gcourse/'+g.uid).set(o);T.cs[g.uid]=o;say(`${g.name}さん：${msg}`)}catch(e){alert('保存できませんでした：'+errT(e))}cpDraw()};
 document.getElementById('cpc').onchange=e=>{const v=e.target.value;put({course:v,allow:al},`会員区別を${v?cName(v):'未設定'}にしました`)};
 b.querySelectorAll('[data-al]').forEach(x=>x.onchange=()=>{const k=x.dataset.al,n=al.filter(y=>y!==k);if(x.checked)n.push(k);put({course:c.course,allow:n},`「${cName(k)}」を${x.checked?'許可しました':'許可なしにしました'}`)})}
// 評価の記録（gEval）
async function evDraw(){const ul=document.getElementById('tevlist'),s=document.getElementById('tevm');if(!ul||!s)return;const g=gOf(s.value);
 if(!g){ul.innerHTML='<li class="muted">ゲストをえらぶと、これまでの評価が出ます。</li>';return}
 if(!T.ev[g.uid]){ul.innerHTML='<li class="muted">読みこみ中…</li>';try{const q=await fs().collection('gEval').where('uid','==',g.uid).get(),L=[];q.forEach(x=>L.push(Object.assign({id:x.id},x.data())));T.ev[g.uid]=L}catch(e){ul.innerHTML=`<li class="muted">読みこめませんでした（${E(errT(e))}）</li>`;return}}
 if(s.value!==g.uid)return;const L=T.ev[g.uid].slice().sort((a,b)=>b.t-a.t).slice(0,5);
 ul.innerHTML=L.length?L.map(e=>`<li><div class="tevd">${new Date(e.t).toLocaleDateString('ja-JP',{month:'numeric',day:'numeric'})}　${E(e.tn)}トレーナー</div><div class="tevv">${TEV.map(([k,l])=>e.v[k]==null?'':`<span>${l} <b>${e.v[k]}%</b></span>`).join('')}</div>${e.memo?`<div class="tevm">${E(e.memo)}</div>`:''}</li>`).join(''):'<li class="muted">まだ記録はありません。</li>'}
// 今日の入室（checkins、QR入室と同じ記録）
function nyu(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;const d=document.getElementById('nyu');if(!d)return;if(!T.gu){d.innerHTML='<h3>🚪 今日の入室</h3><p class="muted">アプリに登録したゲストを読みこんでいます…</p>';return}
 const qEl=document.getElementById('nyq'),q=qEl?qEl.value:'',focus=document.activeElement===qEl,pos=focus?qEl.selectionStart:0,td=ymd(Date.now());
 const dt=k=>{const a=k.split('-').map(Number);return new Date(a[0],a[1]-1,a[2]).getTime()},ago=g=>{const l=T.last[g.uid];return l?Math.round((dt(td)-dt(l))/D):-1};
 const inn=(T.gu||[]).filter(g=>T.ci[g.uid]).sort((a,b)=>T.ci[b.uid].t-T.ci[a.uid].t),L=(T.gu||[]).filter(g=>!T.ci[g.uid]&&(!q||g.name.includes(q))).sort((a,b)=>(mine(b)-mine(a))||((T.last[b.uid]||'').localeCompare(T.last[a.uid]||''))),SH=q||T.all?L:L.slice(0,10);
 const hm=t=>{const x=new Date(t);return `${x.getHours()}:${p2(x.getMinutes())}`};
 d.innerHTML=`<h3>🚪 今日の入室 <small>ゲストが来たら「入室」を押してください</small></h3>
  <p class="muted" style="font-size:12px;margin:4px 0;color:#2f6d2a">👥 アプリに登録したゲストが出ます。QRで入室した人も「今日来た人」に出ます。押すと、ゲストのアプリに入室のお祝いと根性+20が届きます。${T.err?`<span style="color:#b04a00">⚠ ${E(T.err)}</span>`:''}</p>
  <div class="nyin">${inn.length?`<b>今日来た人 ${inn.length}人</b>${inn.map(g=>{const c=T.ci[g.uid];return `<span class="nyc">✅ ${E(g.name)}さん <small>${hm(c.t)}${c.via==='qr'?' QR':c.via==='online'?' オンライン':''}</small><button type="button" data-kqnyx="${E(g.uid)}" title="入室を取り消す">×</button></span>`}).join('')}`:'<span class="muted">まだ今日入室した人はいません。</span>'}</div>
  <input id="nyq" type="search" placeholder="🔍 名前でさがす" value="${E(q)}">
  <ul class="nyl">${SH.map(g=>{const a=ago(g);return `<li><div class="nyr"><span><b>${E(g.name)}さん</b>${g.coach?` <small>担当：${E(g.coach)}</small>`:''}<br><small>${a<0?'60日以内の来館の記録がありません':a===0?'今日':`最後に来た日：${a}日前`}${a>=10?' ⚠️':''}</small></span><button type="button" class="nygo" data-kqny="${E(g.uid)}">入室</button></div></li>`}).join('')||'<li class="muted">見つかりません。</li>'}</ul>
  ${!q&&L.length>10?`<button type="button" class="nwall" id="nyall">${T.all?'少なく表示':`ぜんぶ表示（${L.length}人）`}</button>`:''}`;
 const qi=document.getElementById('nyq');qi.oninput=()=>{nyu()};if(focus){qi.focus();try{qi.setSelectionRange(pos,pos)}catch(e){}}
 d.querySelectorAll('[data-kqny]').forEach(b=>b.onclick=async()=>{const g=gOf(b.dataset.kqny);if(!g)return;b.disabled=true;const t=Date.now(),it={uid:g.uid,name:g.name.slice(0,20),date:td,t,via:'tr',by:TN()};
  try{await fs().doc(`checkins/${td}_${g.uid}`).set(it);T.ci[g.uid]=Object.assign({id:`${td}_${g.uid}`},it);T.last[g.uid]=td;const qq=document.getElementById('nyq');if(qq)qq.value='';say(`🚪 ${g.name}さん 入室しました`);nyu()}catch(e){b.disabled=false;alert('記録できませんでした：'+errT(e))}});
 d.querySelectorAll('[data-kqnyx]').forEach(b=>b.onclick=async()=>{const g=gOf(b.dataset.kqnyx);if(!g)return;if(!confirm(`${g.name}さんの今日の入室を取り消しますか？（押しまちがい用）`))return;
  try{await fs().doc(`checkins/${td}_${g.uid}`).delete();delete T.ci[g.uid];say('入室を取り消しました');nyu()}catch(e){alert('取り消せませんでした：'+errT(e))}});
 const al=document.getElementById('nyall');if(al)al.onclick=()=>{T.all=!T.all;nyu()}}
// ---- ⚠️ 活動が停滞しています（2026-11-28 MITSUさん「本物のゲストが、10日間来てないなら出すように」）----
// ログイン中のトレーナーには、見本（ゲスト06〜79）ではなく、アプリに登録したゲストのうち10日以上来館していない人を出す。
// 来館＝入室の記録 checkins（QR・トレーナーの入室ボタン・予約の「来た」）。上の「今日の入室」と同じ読みこみを使うので、読む回数はふえない。
// 登録して10日たっていない人で、まだ来ていない人は出さない。コース名は出さない。
// 2026-11-28 MITSUさん「管理画面にいるトレーナーと担当トレーナーに見えるように。解決するまでは表示したまま」：
//   ・［確認した］でかくすのはやめた。そのゲストが入室する（10日以内の来館の記録ができる）まで出しつづける＝それが「解決」。
//   ・分野ボタンの中にかくさず、管理ページの分野ボタンのすぐ下にいつも出す（bunya.js の ALWAYS）。担当トレーナーには「あなたの担当」の印と人数。
const STAG=10;
function stag(){if(!isTr()||typeof tab==='undefined'||tab!=='guild'){/* ゲストには絶対に見せない */if(!isTr()){const x=document.getElementById('stag');if(x&&window.AUTH&&AUTH.on)x.remove()}return}const v=document.getElementById('view');if(!v)return;let d=document.getElementById('stag');
 if(!T.gu||!T.ciOk){if(d)d.remove();return}
 const td=ymd(Date.now()),dt=k=>{const a=k.split('-').map(Number);return new Date(a[0],a[1]-1,a[2]).getTime()},now=Date.now(),me0=TN();
 const L=(T.gu||[]).map(g=>{const l=T.last[g.uid];const a=l?Math.round((dt(td)-dt(l))/D):-1;
   const why=a>=STAG?`トレーニングに${a}日来ていません`:a<0&&(!g.t||now-g.t>=STAG*D)?`${STAG}日以上、来館の記録がありません`:'';return {g,a,why}})
  .filter(x=>x.why).sort((p,q)=>(mine(q.g)-mine(p.g))||((q.a<0?999:q.a)-(p.a<0?999:p.a)));
 if(!L.length){if(d)d.remove();return}
 if(!d){d=document.createElement('section');d.id='stag';d.className='stag'}
 // 置き場所：分野ボタン（#kqcat）のすぐ下。なければ「今日の入室」の上、それもなければいちばん上
 const cat=document.getElementById('kqcat'),ny=document.getElementById('nyu');
 if(cat&&cat.parentNode===v){if(d.previousSibling!==cat)cat.after(d)}else if(!d.parentNode){ny&&ny.parentNode===v?ny.before(d):v.insertBefore(d,v.firstChild)}
 const mn=L.filter(x=>mine(x.g)).length,SH=T.stagAll?L:L.slice(0,8);
 const html=`<h3>⚠️ 活動が停滞しています！ご確認ください <small>${L.length}人${mn?`（${E(me0)}さん担当 ${mn}人）`:''}</small></h3>
  <div class="muted" style="font-size:12px">アプリに登録したゲストのうち、${STAG}日以上ジムに来ていない人です（QR入室・入室ボタン・予約の「来た」で数えます）。担当トレーナーから声をかけてください。<b>そのゲストが入室すると、この一覧から自動で消えます</b>（それまで出したままです）。</div>
  <ul>${SH.map(({g,why})=>`<li class="${mine(g)?'mine':''}"><div><b>${E(g.name)}さん</b> ${mine(g)?'<span class="stc" style="background:#e8452c;color:#fff;border-radius:999px;padding:0 8px">あなたの担当</span>':`<span class="stc">担当：${g.coach?E(g.coach)+'トレーナー':'未設定'}</span>`}<ul class="str"><li>${E(why)}</li></ul></div></li>`).join('')}</ul>
  ${L.length>8?`<button type="button" class="nwall" id="stagAll">${T.stagAll?'少なく表示':`ぜんぶ見る（${L.length}人）`}</button>`:''}`;
 if(d.dataset.h!==html){d.innerHTML=html;d.dataset.h=html;const al=d.querySelector('#stagAll');if(al)al.onclick=()=>{T.stagAll=!T.stagAll;stag()}}}
// ---- 🏋 一緒にやったトレーニングを、ゲストの記録に入れる（2026-11-28 MITSUさん「トレーナーが誘導・一緒にやっても記録にできない」）----
// tgift kind:'train'。ゲストの端末で1回だけ、ゲスト本人の記録（わたしの記録・表とグラフ・連続日数）に入り、EXPがつく。
// 記録の文には「👔 ○○トレーナーと一緒に」が入る（名前つきで記録＝ルール6）。EXPの計算は、ゲストが自分で記録する時と同じ。
// 2026-11-28 MITSUさん：本番トレーニング・レッスンは、基本はトレーナーが記録する。宿題・自主トレは本人が記録するので、ここでは本番だけ
const DKT=[['lift','加圧トレ','str'],['machine','マシントレ','str'],['yoga','YOGA','end'],['kapala','カパラバティ・呼吸法','end']];
const dkList=t=>{try{return t==='lift'?EXGALL().flatMap(g=>g[1]):t==='machine'?MACHALL().flatMap(g=>g[1]):t==='yoga'?Object.keys(FOODS).filter(k=>FOODS[k].cat==='yoga').map(k=>FOODS[k].name):t==='cardio'?CARDIO.slice():t==='kapala'?KAPALA.slice():[]}catch(e){return []}};
const DK={t:'lift',lm:''};
function dkCalc(d){const n=id=>Math.max(0,+((d.querySelector('#'+id)||{}).value)||0),t=DK.t,ex=(d.querySelector('#dkx')||{}).value||'';
 if(t==='lift'||t==='machine'){/* 2026-11-30 自重・秒数・パワーマックスの負荷（index.html liftCalc と同じ計算） */const sec=window.kqLift?kqLift.labels(ex,DK.lm).sec:false;
  if(window.kqLift){const c=kqLift.calc({ex,kg:n('dkkg'),rep:sec?0:n('dkr'),sec:sec?n('dkr'):0,set:n('dks'),mode:DK.lm});return {xp:c.xp,msg:c.msg}}
  const bw=typeof BW!=='undefined'&&BW.has(ex),v=(n('dkkg')+(bw?30:0))*n('dkr')*n('dks');return {xp:Math.min(150,Math.max(5,Math.round(v/30))),msg:`${n('dkkg')}kg × ${n('dkr')}回 × ${n('dks')}セット`}}
 if(t==='kapala'){const c=n('dkr')*Math.max(1,n('dks'));return {xp:Math.min(120,Math.max(5,Math.round(c/3))),msg:`${n('dkr')}回×${Math.max(1,n('dks'))}ラウンド`}}
 const m=n('dkm');if(t==='yoga')return {xp:Math.min(120,Math.max(5,m*2)),msg:`${m}分`};if(t==='cardio')return {xp:Math.min(240,Math.max(5,m*2)),msg:`${m}分`};return {xp:Math.min(60,Math.max(5,m)),msg:`${m}分`}}
function dk(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;const ny=document.getElementById('nyu');if(!ny)return;let d=document.getElementById('kqdaiko');
 if(d){fill('dkg');return}
 d=document.createElement('section');d.id='kqdaiko';d.className='nyu';ny.after(d);
 const nowL=()=>{const x=new Date(Date.now()-new Date().getTimezoneOffset()*6e4);return x.toISOString().slice(0,16)};
 const draw=()=>{const L=dkList(DK.t),lf=DK.t==='lift'||DK.t==='machine',kp=DK.t==='kapala';
  d.innerHTML=`<h3>🏋 本番トレーニング・レッスンを記録 <small>トレーナーの仕事・ゲストの記録に入ります</small></h3>
  <p class="muted" style="font-size:12px;margin:4px 0;color:#2f6d2a">加圧・マシン・ヨガ・カパラバティの<b>本番</b>は、基本はトレーナーが記録します。ゲストの「わたしの記録」に「🟢本番」としてEXPつきで入り、「👔 ${E(TN())}トレーナーと一緒に」と名前が入ります。ゲストがアプリを開くと届きます。宿題・自主トレは、ゲスト本人が記録します。</p>
  <div class="dkf">
   <label>ゲスト<select id="dkg"></select></label>
   <label>種類<select id="dkt">${DKT.map(([k,l])=>`<option value="${k}" ${k===DK.t?'selected':''}>${l}</option>`).join('')}</select></label>
   <label>種目<input id="dkx" list="dkxl" maxlength="40" placeholder="例：スクワット（リストから えらぶか、手で入力）" autocomplete="off"><datalist id="dkxl">${L.map(x=>`<option value="${E(x)}">`).join('')}</datalist></label>
   ${lf?`<div class="lmode" id="dklm"><button type="button" data-dlm="rep">🔢 回数で</button><button type="button" data-dlm="sec">⏱ 秒数で</button></div><div class="lnote" id="dknote" hidden></div><div class="dkr3"><label><span id="dkkgl">重さ kg</span><input id="dkkg" type="number" inputmode="decimal" min="0" value="0"></label><label><span id="dkrl">回数</span><input id="dkr" type="number" inputmode="numeric" min="0" value="10"></label><label>セット<input id="dks" type="number" inputmode="numeric" min="0" value="3"></label></div>`
    :kp?`<div class="dkr3"><label>回数<input id="dkr" type="number" inputmode="numeric" min="0" value="60"></label><label>ラウンド<input id="dks" type="number" inputmode="numeric" min="1" value="3"></label></div>`
    :`<label>時間（分）<input id="dkm" type="number" inputmode="numeric" min="0" value="20"></label>`}
   <label>メモ（セットごとに重さ・回数がちがう時など。なくてもOK）<input id="dkmemo" maxlength="80" placeholder="例：40kg10回 → 35kg12回 → 30kg15回"></label>
   <label>やった日時<input id="dkat" type="datetime-local" value="${nowL()}" max="${nowL()}"></label>
   <div class="dkpv" id="dkpv"></div>
   <button type="button" class="nygo" id="dkgo" style="width:100%">📩 本番の記録をゲストに入れる</button></div>`;
  fill('dkg');const g=d.querySelector('#dkg');g.onchange=()=>{T.sel=g.value};
  const pv=()=>{const c=dkCalc(d);d.querySelector('#dkpv').innerHTML=`→ ゲストに <b>+${c.xp} EXP</b>（${E(c.msg)}）`};d.querySelectorAll('input').forEach(i=>i.addEventListener('input',pv));
  // 2026-11-30 種目に合わせて欄の名前を変える（自重＝おもり、パワーマックス＝負荷と秒数）
  const lab=()=>{if(!lf||!window.kqLift)return;const L=kqLift.labels(d.querySelector('#dkx').value,DK.lm);d.querySelector('#dkkgl').textContent=L.kg;d.querySelector('#dkrl').textContent=L.rep;const nt=d.querySelector('#dknote');nt.innerHTML=L.note;nt.hidden=!L.note;d.querySelectorAll('[data-dlm]').forEach(b=>b.classList.toggle('on',(b.dataset.dlm==='sec')===L.sec))};
  const swap=f=>{const r=d.querySelector('#dkrl'),was=r?r.textContent:'';f();lab();if(r&&r.textContent!==was)d.querySelector('#dkr').value=r.textContent==='秒数'?30:10;pv()};
  d.querySelectorAll('[data-dlm]').forEach(b=>b.onclick=()=>swap(()=>{DK.lm=b.dataset.dlm}));
  d.querySelector('#dkx').addEventListener('change',()=>{const x=d.querySelector('#dkx').value,k=d.querySelector('#dkkg');swap(()=>{DK.lm='';if(k&&typeof BW!=='undefined'&&BW.has(x))k.value=0;if(k&&window.kqLift&&LIFT_LOAD.has(x))k.value=5})});lab();pv();
  d.querySelector('#dkt').onchange=e=>{DK.t=e.target.value;const keep=g.value;draw();const g2=d.querySelector('#dkg');if(keep)g2.value=keep};
  d.querySelector('#dkgo').onclick=async()=>{const gg=pickG(d.querySelector('#dkg'));if(!gg)return;const ex=d.querySelector('#dkx').value.trim();if(!ex){say('種目を入れてください');d.querySelector('#dkx').focus();return}
   const c=dkCalc(d),memo=d.querySelector('#dkmemo').value.trim(),av=d.querySelector('#dkat').value,at=av?Math.min(Date.now(),new Date(av).getTime()||Date.now()):Date.now();
   if(at<Date.now()-14*D){alert('2週間より前の日時は入れられません');return}
   const st=(DKT.find(x=>x[0]===DK.t)||DKT[0])[2],b=d.querySelector('#dkgo');
   if(!confirm(`${gg.name}さんの記録に入れますか？\n\n${ex} ${c.msg}${memo?'／'+memo:''}\n+${c.xp} EXP`))return;
   b.disabled=true;try{await fs().collection('tgift').add({uid:gg.uid,gname:gg.name.slice(0,20),kind:'train',k:ex.slice(0,40),msg:(c.msg+(memo?'／'+memo:'')).slice(0,200),lt:DK.t,stat:st,xp:c.xp,at,tn:TN(),fromUid:uid(),t:Date.now()});
    d.querySelector('#dkx').value='';d.querySelector('#dkmemo').value='';say(`🏋 ${gg.name}さんの記録に入れました（+${c.xp} EXP）`)}catch(e){alert('記録できませんでした：'+errT(e))}b.disabled=false}};
 draw()}
window.kqGsel={T,load};

// ================= ゲスト（届いたものを自分のアプリに入れる）=================
const G={at:0,busy:0};
const seenKey=()=>'kq-gift-'+uid();
const seen=()=>{try{return JSON.parse(localStorage.getItem(seenKey())||'[]')}catch(e){return []}};
const setSeen=a=>{try{localStorage.setItem(seenKey(),JSON.stringify(a.slice(-500)))}catch(e){}};
async function gLoad(){if(!isG()||(typeof tab!=='undefined'&&tab==='log')||G.busy||hid()||kqFresh('gselG')||Date.now()-G.at<FRESH2)return;G.busy=1;G.at=Date.now();kqMark('gselG');const m=typeof me==='function'?me():null;
 try{if(m&&!m.tr){const d=fs(),[q,c]=await Promise.all([d.collection('tgift').where('uid','==',uid()).get(),d.doc('gcourse/'+uid()).get()]);
  // 会員区別：トレーナーが変えたら、こちらにも入れる。まだ無い時は、本人がえらんだ会員区別をトレーナーに見えるようにする
  if(c.exists){const x=c.data();if((x.t||0)>(m.courseT||0)){const ch=x.course!==(m.course||'')||JSON.stringify(x.allow||[])!==JSON.stringify(m.allow||[]);m.course=x.course||m.course;m.allow=(x.allow||[]).slice();m.courseT=x.t||Date.now();save();if(ch&&x.tn!=='本人'){say(`📋 ${x.tn}トレーナーが記録の許可を変えました`);try{render()}catch(e){}}}}
  else if(m.course)d.doc('gcourse/'+uid()).set({course:m.course,allow:[],tn:'本人',t:Date.now()}).catch(e=>console.warn('gcourse',e));
  const A=seen(),nw=[];q.forEach(x=>{if(!A.includes(x.id))nw.push(Object.assign({id:x.id},x.data()))});nw.sort((a,b)=>a.t-b.t);
  if(nw.length){const lines=[];nw.forEach(x=>{A.push(x.id);try{apply(m,x,lines)}catch(e){console.warn(e)}});setSeen(A);save();
   if(lines.length)setTimeout(()=>{try{overlay('🎁 トレーナーから届きました！',lines.join('　／　'))}catch(e){}},900)}}}
 catch(e){console.warn('gift',e)}G.busy=0}
function fixTn(tn){try{if(S.feed&&S.feed[0])S.feed[0].tn=tn}catch(e){}}
function apply(m,x,lines){const tn=x.tn||'トレーナー';
 if(x.kind==='veg'){const f=FOODS[x.k];if(!f)return;m.osusume=m.osusume||[];m.osusume.push({k:x.k,msg:x.msg||'',tn,t:x.t});giveFood(m,x.k);gain(m,f.stat,30,`${tn}トレーナーからおすすめ野菜「${f.name}」${x.msg?'：'+x.msg:''}`,{by:'trainer'});fixTn(tn);lines.push(`${tn}さんから おすすめ野菜「${f.name}」 +30 EXP`)}
 else if(x.kind==='stamp'){const s=STAMPS.find(y=>y.id===x.k);if(!s)return;gain(m,s.stat,s.xp,`${tn}トレーナーから「${s.label}」スタンプ`,{by:'trainer'});fixTn(tn);lines.push(`${tn}さんから「${s.label}」スタンプ +${s.xp} EXP`)}
 else if(x.kind==='quest'){/* 2026-12-04 MITSUさん⑥：トレーナーからのクエスト（quest.js が数える） */m.quests=m.quests||[];if(!m.quests.some(q=>q.id===x.id)){m.quests.push({id:x.id,k:x.k,n:Math.max(1,Math.min(30,+x.n||1)),msg:x.msg||'',tn,t:x.t});if(m.quests.length>30)m.quests.splice(0,m.quests.length-30);lines.push(`📜 ${tn}トレーナーから新しいクエスト「${x.msg||''}」`);setTimeout(()=>{try{if(tab==='hero')render()}catch(e){}},50)}}
 else if(x.kind==='train'){const xp=Math.max(1,Math.min(240,Math.round(+x.xp||0))),st=['str','end','tec','grit'].includes(x.stat)?x.stat:'str',pre={machine:'🏋️ マシントレ：',yoga:'YOGA ',cardio:'🏃 ',kapala:'カパラバティ・呼吸法：'}[x.lt]||'',hon={lift:'🟢本番トレーニング｜',machine:'🟢本番トレーニング｜',yoga:'🟢本番レッスン｜',kapala:'🟢本番レッスン｜'}[x.lt]||'';
  gain(m,st,xp,`${hon}${pre}${x.k} ${x.msg||''}（👔 ${tn}トレーナーと一緒に）`,{at:+x.at||x.t,nb:1});lines.push(`${tn}トレーナーが本番の「${x.k}」を記録しました +${xp} EXP`)}
 else if(x.kind==='title'){m.titles=m.titles||[];if(m.titles.includes(x.k))return;m.titles.push(x.k);S.feed.unshift({id:S.nextId++,who:'trainer',tn,to:m.id,text:`${m.name}さんに称号「${x.k}」を授与`,xp:0,stat:'tec',t:x.t||Date.now(),cheers:[]});lines.push(`${tn}さんから 称号「${x.k}」`)}}

// 画面を描いたあと：トレーナーはゲスト欄を入れかえ、ゲストは届いたものを見る（画面は勝手に動かさない）
const _rG=render;render=function(){const r=_rG.apply(this,arguments);try{if(isTr()&&tab==='guild'){patch();load(0);loadCi(0)}else if(isG())gLoad()}catch(e){console.warn(e)}return r};
window.addEventListener('focus',()=>{try{if(isTr()&&tab==='guild'){load(0);loadCi(0)}else if(isG())gLoad()}catch(e){}});
let tries=0;const w=setInterval(()=>{tries++;if(on()&&(isTr()||isG())){clearInterval(w);try{if(isTr()&&tab==='guild'){load(0);loadCi(0)}else if(isG())gLoad()}catch(e){}}if(tries>40)clearInterval(w)},500);
})();
