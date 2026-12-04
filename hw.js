// ===== 📝 宿題をゲストのスマホに届ける（MITSUさん 2026-11-27）=====
// ・トレーナーの管理画面（ギルド）のいちばん上に「📝 ゲストに宿題を出す」：① ゲスト → ② 内容 → ③ 期限 → ④ 送る
//   下の「くわしい宿題」（項目を組み合わせる）の［まとめて宿題を送る］も、ログイン中は同じように本物のゲストへ届く。
// ・宿題は Firestore hw/{id}（読めるのはトレーナーと、そのゲスト本人だけ。出す・終わりにする・取り消すのはトレーナーだけ）。
//   { uid, gname, text, tn, fromUid, t, due:'YYYY-MM-DD'(任意), st:'open'|'closed' }
// ・1回やるたびの報告は hwRep/{id}（ゲスト本人が作る。評価のスタンプはトレーナーだけ）。
//   { hid, uid, gname, tn, text, t, st:'wait'|'stamped', sk:'good'|'hana'|'king', xp:30|60|100, stAt, stT }
// ・出したら、ゲストに「📝 宿題が届きました」メッセージ（gMsgs）も1通。LINEとつないだ人は公式LINEのメニューが「新着あり」に（通数0）。
// ・ゲストの冒険者画面のいちばん上に「📝 トレーナーからの宿題」。［✏ 宿題の記録をつける］［✅ 1回やった！］。
//   1回やった！→ すぐ担当トレーナーにメッセージ（gMsgs g2t：管理画面の💌・LINEメニューの「💌 ゲストから新着」）
//   ＋お野菜十勇士がお祝い（画面のお祝い＋📬十勇士からのお便り。アプリの中だけなのでLINEの通数は使わない）。
//   → 管理画面の「宿題をやりました」でスタンプ評価（🌸花マル+30／💮たいへんよくできました+60／👑すばらしい+100）→ ゲストの端末でEXP。
// ・読み込みは画面を開いた時と、60秒以上たってから開き直した時だけ（軽さ）。AIは使わない（費用0）。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const OWNER_NAME='前里光秀',D=864e5,FRESH=60000;
const fs=()=>firebase.firestore();
const on=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const isTr=()=>on()&&typeof ADMIN!=='undefined'&&ADMIN&&AUTH.role==='trainer';
const isG=()=>on()&&typeof ADMIN!=='undefined'&&!ADMIN&&AUTH.role==='member';
const uid=()=>AUTH.user.uid;
// 2026-11-30 MITSUさん「担当じゃないトレーナーからの宿題も表示されてわかりにくい」：
//   ゲストに出す宿題は、担当トレーナー（名簿 roles の coach）と代表者が出したものだけ。担当が決まっていないゲストには今まで通り全部。
const nm0=s=>String(s||'').replace(/[\s　]/g,'');
const myCoach=()=>(window.AUTH&&AUTH.coach)||'';
const fromCoach=(h,c)=>!c||nm0(h.tn)===nm0(c)||nm0(h.tn)===nm0(OWNER_NAME);
const p2=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}（${'日月火水木金土'[d.getDay()]}）`};
const hm=t=>{const d=new Date(t);return `${d.getHours()}:${p2(d.getMinutes())}`};
const line1=t=>String(t||'').split('\n').find(x=>x.trim()&&!/^🔁 やる回数のめやす/.test(x))||'';// めやすの1行（2026-11-28）は宿題の名前にしない
const dueT=s=>{const q=String(s||'').split('-').map(Number);return q.length===3?new Date(q[0],q[1]-1,q[2]).getTime():0};
// 2026-11-28 川満さん「期限の意味が分からない」→「期限」＝この日まで続ける宿題。その日までに何回やってもOK（1回やるたびに［1回やった！］）。
// 2026-11-30 MITSUさん：期限がすぎた宿題は自動で終わり。ゲストの画面でも同じ時（期限の次の日の0時）に「これまでの宿題」へ移る。トレーナー・ゲストにお知らせ（ポップアップ）を1回だけ出す
//   over(h)＝期限がすぎた（期限の日の次の日から）。live(h)＝今出ている宿題（open で、期限がすぎていない）
const over=h=>!!(h&&h.due&&dueT(h.due)&&Date.now()>=dueT(h.due)+D);
const liveH=h=>h&&h.st==='open'&&!over(h);
function dueTag(h){if(!h.due)return '<span class="kqdue n">期限なし（ずっと続ける）</span>';const d0=new Date();d0.setHours(0,0,0,0);const n=Math.round((dueT(h.due)-d0.getTime())/D);
 if(h.st!=='open'||over(h))return `<span class="kqdue n">${over(h)?'⏰ 期限で終了・':''}${md(dueT(h.due))}までの宿題</span>`;
 return n<0?`<span class="kqdue over">⏰ ${md(dueT(h.due))}までの宿題（すぎています）</span>`:n===0?`<span class="kqdue today">⏰ 今日まで続ける宿題</span>`:`<span class="kqdue">📅 ${md(dueT(h.due))}まで続ける（あと${n}日）</span>`}
// ③ やる回数のめやす（宿題の文のいちばん上に1行入る。ルールの変更なし）
const FQ=['毎日1回','1日2回','週に3回','週に1回','期限までに1回'];
const sync=u=>{try{if(window.kqLineSync)kqLineSync(u)}catch(e){}};
// 評価のスタンプ（EXPはゲスト本人の端末で、もらった時に1回だけ）
// スタンプの順位（2026-11-27 MITSUさん指定）：🌸花マル+30 ＜ 💮たいへんよくできました+60 ＜ 👑すばらしい！+100。キーは前のまま（記録は xp を持つので、前に押したスタンプのEXPは変わらない）。
const SK={hana:['🌸','花マル',30],good:['💮','たいへんよくできました',60],king:['👑','すばらしい！',100]};
const skOf=r=>SK[r.sk]||SK.hana;

// ================= トレーナー =================
const T={gu:null,rep:[],mine:[],cnt:{},at:0,busy:0,err:'',due:'',fq:'',open:false,sent:null};
async function tLoad(force){if(T.busy||(!force&&(kqFresh('hwT')||Date.now()-T.at<FRESH)))return;T.busy=1;
 try{const d=fs();
  if(!T.gu||force){const r=await kqRoles(),g=[];r.forEach(x=>{const v=x.data();if(!x.id.startsWith('g_')&&v.role==='member')g.push({uid:x.id,name:v.name||v.email||'（名前なし）',coach:v.coach||''})});g.sort((a,b)=>a.name.localeCompare(b.name,'ja'));T.gu=g}
  const [a,b]=await Promise.all([d.collection('hwRep').where('st','==','wait').get(),d.collection('hw').where('fromUid','==',uid()).get()]);
  T.rep=[];a.forEach(x=>T.rep.push(Object.assign({id:x.id},x.data())));T.rep.sort((p,q)=>(q.t||0)-(p.t||0));
  T.mine=[];b.forEach(x=>T.mine.push(Object.assign({id:x.id},x.data())));T.mine.sort((p,q)=>(q.t||0)-(p.t||0));
  T.err='';T.at=Date.now();kqMark('hwT');live();autoEnd();expPop(T.mine.filter(h=>over(h)&&Date.now()-dueT(h.due)<8*D),'t')}catch(e){console.warn('hw',e);T.err=e.code==='permission-denied'?'Firebaseのルールの貼りかえが必要です（代表者にお知らせください）':'読みこめませんでした'}
 T.busy=0;tDraw()}
// 期限がすぎた宿題を「終わり」にする（自分が出した宿題だけ・1回に20件まで）。ゲストの画面は書きこみを待たずに期限で「これまでの宿題」に移る
function autoEnd(){const L=T.mine.filter(h=>h.st==='open'&&over(h));if(!L.length)return;
 const b=fs().batch();L.slice(0,20).forEach(h=>b.update(fs().collection('hw').doc(h.id),{st:'closed'}));
 b.commit().then(()=>{L.slice(0,20).forEach(h=>h.st='closed');tDraw()}).catch(e=>console.warn('hw autoEnd',e))}
// 期限で終わった宿題のお知らせ（ポップアップ）。同じ宿題は1回だけ（この端末で覚える）
const expKey=()=>'kq-hwexp-'+uid(),EXPQ={};
function expPop(L,who){let seen=[];try{seen=JSON.parse(localStorage.getItem(expKey())||'[]')}catch(e){}const nw=L.filter(h=>!seen.includes(h.id)&&!EXPQ[h.id]);if(!nw.length)return;nw.forEach(h=>EXPQ[h.id]=1);
 // 見たことにするのは、本人が［わかりました］を押して閉じた時（読む前にアプリが開き直されても、次に開いた時にまた出る）
 const mark=()=>{let s0=[];try{s0=JSON.parse(localStorage.getItem(expKey())||'[]')}catch(e){}try{localStorage.setItem(expKey(),JSON.stringify(s0.concat(nw.map(h=>h.id).filter(i=>!s0.includes(i))).slice(-300)))}catch(e){}};
 const nm=h=>`「${line1(h.text).slice(0,24)}」`;
 if(who==='t'){const top=nw.slice(0,3).map(h=>`${h.gname}さん${nm(h)}（${md(dueT(h.due))}まで）`).join('、');
  waitOv(()=>{expBox(mark,`⏰ 期限がすぎた宿題 ${nw.length}件`,`${top}${nw.length>3?` ほか${nw.length-3}件`:''}は期限がすぎたので、自動で「終わり」になりました。ゲストの画面でも「これまでの宿題」に移っています。`,'続ける時は、新しく宿題を出してください。下の「📋 わたしが出した宿題」でも見られます。')});return}
 const rc=h=>(G.R||[]).filter(r=>r.hid===h.id).length,tot=nw.reduce((a,h)=>a+rc(h),0);
 waitOv(()=>{expBox(mark,'📝 宿題の期限がきました',`${nw.slice(0,2).map(nm).join('・')}${nw.length>2?` ほか${nw.length-2}件`:''}は期限になったので「これまでの宿題」に移しました。`,`${tot?`ぜんぶで${tot}回、`:''}ここまで本当におつかれさまでした！ 次の宿題もいっしょに楽しもうね🌱`)})}
// お知らせの箱（アプリのほかの画面にじゃまされない専用の箱。押して閉じるだけ・画面は動かさない）
function expBox(done,t,a,b){const o=document.getElementById('kqhwexp');if(o)o.remove();const d=document.createElement('div');d.id='kqhwexp';d.className='kqhwexp';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
 d.innerHTML=`<div class="kqhwexpb"><div class="kqhwexpt">${E(t)}</div><p>${E(a)}</p>${b?`<p class="kqhwexps">${E(b)}</p>`:''}<button type="button" class="btn-main" id="kqhwexpok">わかりました</button></div>`;
 document.body.appendChild(d);const ok=d.querySelector('#kqhwexpok');const cl=()=>{try{done()}catch(e){}d.remove()};ok.onclick=cl;d.onclick=e=>{if(e.target===d)cl()};try{ok.focus({preventScroll:true})}catch(e){}}
// ゲストが［1回やった！］を押したら、開いたままの管理画面にもすぐ出す（Firestoreの変化の知らせ。読むのは「スタンプ待ち」の報告だけ）
function live(){if(T.unsub||!isTr())return;try{T.unsub=fs().collection('hwRep').where('st','==','wait').onSnapshot(sn=>{const L=[];sn.forEach(x=>L.push(Object.assign({id:x.id},x.data())));L.sort((p,q)=>(q.t||0)-(p.t||0));
 const nw=L.filter(r=>!T.rep.some(y=>y.id===r.id)&&myRep(r));T.rep=L;T.at=Date.now();if(typeof tab!=='undefined'&&tab==='guild')tDraw();tBadge();if(nw.length&&T.seen)say(`📝 ${nw[0].gname}さんが宿題を1回やりました！`);T.seen=1},e=>{console.warn('hw live',e);T.unsub=null})}catch(e){console.warn(e)}}
// 画面に戻った時は、時間割どおり（名簿を毎回読み直さない。報告は onSnapshot ですぐ届く）
window.addEventListener('focus',()=>{try{if(isTr()&&tab==='guild')tLoad()}catch(e){}});
const coachOfG=g=>nm0(g.coach)===nm0(TN())?TN():(g.coach||'');
const myRep=r=>AUTH.owner||r.tn===TN()||(T.gu||[]).some(g=>g.uid===r.uid&&coachOfG(g)===TN());
// 2026-11-30 ゲストに出る宿題は担当トレーナーの分だけなので、トレーナーがえらべるのは「わたしの担当」と「担当なし」のゲストだけ（代表者は全員）
const canGive=g=>AUTH.owner||!g.coach||nm0(g.coach)===nm0(TN());
const seenByG=h=>{const g=(T.gu||[]).find(x=>x.uid===h.uid);return !g||fromCoach(h,g.coach)};
function guOpts(sel){const G=(T.gu||[]).filter(canGive),a=G.filter(g=>coachOfG(g)===TN()),b=G.filter(g=>coachOfG(g)!==TN());const o=g=>`<option value="${E(g.uid)}"${g.uid===sel?' selected':''}>${E(g.name)}さん${g.coach&&g.coach!==TN()?`（担当：${E(g.coach)}）`:''}</option>`;
 return `<option value="">👆 タップしてえらぶ</option>${a.length?`<optgroup label="わたしの担当ゲスト">${a.map(o).join('')}</optgroup>`:''}${b.length?`<optgroup label="${a.length?'ほかのゲスト':'ゲスト'}">${b.map(o).join('')}</optgroup>`:''}`}
const tMsg=(g,text)=>fs().collection('gMsgs').add({uid:g.uid,gname:g.gname||g.name||'',dir:'t2g',from:TN(),fromUid:uid(),owner:!!AUTH.owner,tr:TN(),kind:'hw',text,t:Date.now(),readG:0,readT:{}}).then(()=>sync(g.uid)).catch(e=>console.warn('hw msg',e));
// 送る（かんたん・くわしい の両方から使う）
async function give(guid,text,due,fq){const g=(T.gu||[]).find(x=>x.uid===guid);if(!g){say('① ゲストをえらんでください');return false}
 if(!canGive(g)){alert(`${g.name}さんの担当は${g.coach}さんです。ゲストの画面には担当トレーナーの宿題だけが出るので、${g.coach}さんに出してもらってください。`);return false}
 text=String(text||'').replace(/\s+$/,'');if(!text.trim()){say('② 宿題の内容を書いてください');return false}
 if(fq)text=`🔁 やる回数のめやす：${fq}${due?`（${md(dueT(due))}まで）`:''}\n${text}`;if(text.length>3000){say('内容が長すぎます（3,000字まで）');return false}
 const it={uid:g.uid,gname:g.name,text,tn:TN(),fromUid:uid(),t:Date.now(),st:'open'};if(due)it.due=due;
 try{const r=await fs().collection('hw').add(it);T.mine.unshift(Object.assign({id:r.id},it));
  tMsg(g,`📝 新しい宿題を出しました${due?`（${md(dueT(due))}まで続ける宿題です）`:''}。キタエル・クエストの冒険者画面のいちばん上を見てね！ 1回やるたびに［✅ 1回やった！］を押してください。\n\n${text.slice(0,120)}${text.length>120?'…':''}`);
  T.sent={id:r.id,n:g.name,at:Date.now(),due:due||'',fq:fq||''};T.open=true;say(`✅ ${g.name}さんに宿題を送りました`);return true}
 catch(e){console.warn(e);alert('送れませんでした：'+(e.code||e.message)+'\nFirebaseのルールの貼りかえが必要かもしれません');return false}}
// くわしい宿題（index.html の［まとめて宿題を送る］）から：ログイン中は本物のゲストへ
window.kqHwGive=(items,clear)=>{if(!isTr())return false;const sel=document.getElementById('hm');const text=items.map((t,i)=>items.length>1?`${i+1}. ${t}`:t).join('\n');
 give(sel&&sel.value,text,'').then(ok=>{if(ok){clear();tDraw()}});return true};
window.kqHwGuests=()=>isTr()&&T.gu?guOpts(''):null;
function stamp(id,k){const r=T.rep.find(x=>x.id===id),s=SK[k];if(!r||!s)return;const at=Date.now();
 fs().collection('hwRep').doc(id).update({st:'stamped',sk:k,xp:s[2],stAt:at,stT:TN()}).then(()=>{T.rep=T.rep.filter(x=>x.id!==id);
  (kqDrop('hana'),fs().collection('hana')).add({mid:'',mname:r.gname||'',uid:r.uid,text:r.text||'',by:TN(),t:at}).catch(e=>console.warn('hana',e));
  tMsg(r,`${s[0]} 宿題「${line1(r.text).slice(0,40)}」に「${s[1]}」スタンプを押しました！ +${s[2]}EXP。この調子！`);
  say(`${s[0]} ${r.gname}さんに「${s[1]}」を押しました`);tDraw()}).catch(e=>{alert('押せませんでした：'+(e.code||e.message));tDraw()})}
function close(id){const h=T.mine.find(x=>x.id===id);if(!h)return;if(!confirm(`${h.gname}さんの宿題を「終わり」にしますか？\nゲストの画面では「これまでの宿題」に入ります。`))return;
 fs().collection('hw').doc(id).update({st:'closed'}).then(()=>{h.st='closed';say('宿題を終わりにしました');tDraw()}).catch(e=>alert('できませんでした：'+(e.code||e.message)))}
function undo(id){const h=T.mine.find(x=>x.id===id);if(!h)return;if(!confirm(`${h.gname}さんの宿題を取り消しますか？\nゲストの画面からも消えます。`))return;
 fs().collection('hw').doc(id).delete().then(()=>{T.mine=T.mine.filter(x=>x.id!==id);say('宿題を取り消しました');tDraw()}).catch(e=>alert('取り消せませんでした：'+(e.code||e.message)))}
const stampBtns=r=>`<div class="kqsk">${Object.keys(SK).map(k=>`<button type="button" class="kqskb ${k}" data-kqst="${E(r.id)}" data-sk="${k}"><span>${SK[k][0]}</span><b>${SK[k][1].replace('たいへん','たいへん<wbr>')}</b><small>+${SK[k][2]}EXP</small></button>`).join('')}</div>`;
// 前の「宿題を出す」の箱（index.html vGuild）から、項目をえらぶ所だけをとり出す。会員・テンプレート・送る宿題のリスト・まとめて送るは②④と重なるのでかくす
function oldHw(v,d){const h=[...v.children].find(x=>x.tagName==='H2'&&!x.classList.contains('kqoldh')&&x.textContent.trim()==='宿題を出す');
 if(h){h.classList.add('kqoldh');const c=h.nextElementSibling;if(c&&c.classList.contains('card')){
   ['#hm','.hwfree','.hbox','#hgive'].forEach(q=>{const x=c.querySelector(q);if(!x)return;const y=q==='#hm'?x.closest('label')||x:x;y.hidden=true;y.style.display='none'});c.remove();return c}}
 return d.querySelector('.kqdeepc')}
// 2026-11-28 MITSUさん「宿題完了のお知らせも同じ内容で2か所あり、こちらは反応していないので消して」：
//   前からある「🔔 宿題完了のお知らせ」（index.html、端末の中だけの見本データ）は、トレーナーでログインしている時は出さない。
//   ゲストの報告とスタンプ（花マル・たいへんよくできました・すばらしい！）は、上の「✅ ゲストが宿題をやりました」（Firestore hwRep）でできる
function oldNotice(v){const h=document.getElementById('hwnotice');if(!h||h.parentElement!==v||h.classList.contains('kqoldh'))return;h.classList.add('kqoldh');
 let x=h.nextElementSibling;for(let i=0;x&&i<3;i++){const n=x.nextElementSibling;if(x.matches('p.hmnote,div.stack,details.hwoth')){x.hidden=true;x.style.display='none'}else break;x=n}}
window.kqHwAdd=t=>{if(!isTr())return false;const ta=document.getElementById('kqht');if(!ta)return false;const cur=ta.value.replace(/\s+$/,'');ta.value=cur?cur+'\n'+t:t;setTimeout(()=>say('②の宿題の文に足しました。送る時は④［宿題を送る］'),0);return true};
function tDraw(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;pDraw();
 let d=document.getElementById('kqhw');const anchor=document.getElementById('hwnotice');
 if(!d){if(!anchor)return;d=document.createElement('section');d.id='kqhw';d.className='kqhw';v.insertBefore(d,anchor)}
 const keep={g:(d.querySelector('#kqhg')||{}).value||'',t:(d.querySelector('#kqht')||{}).value||'',p:''};
 const W=T.rep.filter(myRep),O=T.rep.filter(r=>!myRep(r)),tpl=typeof HWTPL==='function'?HWTPL():[];
 const tcats=typeof TPLCATS!=='undefined'?TPLCATS:[['all','すべて']],tcat=t=>typeof tplCat==='function'?tplCat(t):'all';if(!T.tc)T.tc='all';
 const deep=oldHw(v,d);oldNotice(v);
 const fqBtns=[['','えらばない'],...FQ.map(x=>[x,x])].map(([v,l])=>`<button type="button" data-kqfq="${E(v)}" class="${T.fq===v?'on':''}">${E(l)}</button>`).join('');
 const sent=T.sent&&Date.now()-T.sent.at<30*60e3?T.sent:null;
 const dueBtns=[['','期限なし'],[3,'3日後'],[7,'1週間後'],[14,'2週間後']].map(([n,l])=>{const v=n===''?'':ymd(Date.now()+n*D);return `<button type="button" data-kqdue="${v}" class="${T.due===v?'on':''}">${l}</button>`}).join('');
 const repCard=(r,btn)=>`<div class="card kqrc"><div class="hwn"><small>ゲスト</small>${E(r.gname)}<span>さん</span></div><div class="hwwhen">✅ 宿題を1回やりました：${md(r.t)} ${hm(r.t)}${r.tn&&r.tn!==TN()?`・出した人：${E(r.tn)}`:''}</div><div class="muted kqtx">${E(r.text)}</div>${btn?stampBtns(r):''}</div>`;
 d.innerHTML=`<h2>✅ ゲストが宿題をやりました（${W.length}件）</h2><button type="button" class="kqundo kqrel" id="kqrel">🔄 最新にする</button>
  <p class="muted kqhwn">ゲストが［✅ 1回やった！］を押すと、すぐここに届きます。スタンプを1つ押すと、ゲストにEXPが入ります。</p>
  ${T.err?`<div class="card kqhwerr">⚠ ${E(T.err)}</div>`:''}
  <div class="stack">${W.length?W.map(r=>repCard(r,1)).join(''):`<div class="card muted">${T.at?'新しい報告はありません。':'読みこみ中…'}</div>`}</div>
  ${O.length?`<details class="hwoth"><summary>👀 ほかのトレーナーの担当ゲスト（${O.length}件・見るだけ）</summary>${O.map(r=>repCard(r,0)).join('')}</details>`:''}
  <h2>📝 ゲストに宿題をおくる</h2>
  <p class="muted kqhwn">上から順に ①→②→③→④ を押すだけ。宿題はゲストのスマホの<b>冒険者画面のいちばん上</b>に届きます。</p>
  <div class="card stack kqhwf">
   <label class="kqst"><span class="kqno">①</span><b>ゲストをえらぶ</b><select id="kqhg">${T.gu?guOpts(keep.g):'<option value="">読みこみ中…</option>'}</select></label>
   <small class="muted kqhwn">ゲストの画面には<b>担当トレーナーが出した宿題だけ</b>が出ます。ここには、あなたの担当ゲスト（と担当がまだ決まっていないゲスト）が出ます。</small>
   <div class="kqst"><span class="kqno">②</span><b>宿題の内容</b>
    <div class="kqtpl"><small class="kqtph">テンプレートを押すと、下の文に足されます（何こでも・使わなくてもOK）</small>
     <div class="tplf kqtf">${tcats.map(([k,l])=>`<button type="button" data-kqtf="${k}" class="${T.tc===k?'on':''}">${E(l)}</button>`).join('')}</div>
     <div class="tplc kqtc">${tpl.map((t,i)=>{const c=tcat(t);return `<button type="button" data-kqtp="${i}" data-tc="${c}"${T.tc!=='all'&&T.tc!==c?' hidden':''}>${E(t[0])}${t[2]?' <small>保存</small>':''}</button>`}).join('')}</div></div>
    <textarea id="kqht" rows="7" maxlength="3000" placeholder="例：お風呂上がりにストレッチ 10分&#10;スクワット 20回×3セット&#10;&#10;改行・絵文字もそのまま届きます。">${E(keep.t)}</textarea>
    <div class="kqtsv"><input id="kqhtn" maxlength="30" placeholder="テンプレート名（例：⑥加圧ゲスト 肩）"><button type="button" class="kqundo" id="kqhtsave">いまの文をテンプレートに保存</button></div>
    <details class="kqdeep"${T.deep?' open':''}><summary>📚 項目からえらんで足す（くわしい宿題）</summary><div class="kqdeepb"><p class="muted kqhwn">えらんで「追加」を押すと、上の②の文に足されます。送るのは下の④のボタンです。</p></div></details></div>
   <div class="kqst"><span class="kqno">③</span><b>期限（いつまで続けるか）</b><div class="kqdues">${dueBtns}<label class="kqdpick">日を選ぶ<input type="date" id="kqhd" min="${ymd(Date.now())}" value="${E(T.due)}"></label></div>
    <div class="kqduex">💡 <b>期限＝「この日まで続ける宿題」</b>という意味です。その日までは<b>何回やってもOK</b>。ゲストは1回やるたびに［✅ 1回やった！］を押し、そのたびにあなたに届きます。<b>期限の日がすぎると自動で終わり</b>、ゲストの画面でも同じ時に「これまでの宿題」に移ります（その時にお知らせが出ます）。期限の前に終える時は、下の「📋 わたしが出した宿題」で［終わりにする］。</div>
    <b class="kqfqh">やる回数のめやす（えらぶと宿題のいちばん上に入ります）</b><div class="kqdues">${fqBtns}</div></div>
   <button type="button" class="btn-main kqsend" id="kqhsend"><span class="kqno">④</span>📨 宿題を送る</button>
   ${sent?`<div class="kqsent" role="status"><b>✅ 送信できました！</b><span>${E(sent.n)}さんに ${md(sent.at)} ${hm(sent.at)} に届きました${sent.due?`（${md(dueT(sent.due))}まで）`:''}${sent.fq?`・めやす：${E(sent.fq)}`:''}。</span><span>ゲストのスマホの<b>冒険者画面のいちばん上</b>に出ています。下の「📋 わたしが出した宿題」の <b>🆕 いま送った</b> でも確かめられます。</span></div>`:''}
   <small class="muted">送ると、ゲストに「📝 宿題が届きました」のメッセージも届きます。公式LINEとつないでいる人は、LINEのメニューが「新着あり」に変わります（LINEの通数は使いません）。</small>
  </div>
  <details class="kqmine"${T.open?' open':''}><summary>📋 わたしが出した宿題（${T.mine.filter(liveH).length}件 出ています）</summary>${T.mine.length?T.mine.slice(0,30).map(h=>`<div class="card kqmi"><div><b>${E(h.gname)}さん</b> <small>${md(h.t)}</small> ${dueTag(h)} <span class="kqsti">${sent&&sent.id===h.id?'<i class="kqnew">🆕 いま送った</i> ':''}${liveH(h)?'📝 出ています':over(h)?'✔ 期限で終わり':'✔ 終わり'}</span></div>${liveH(h)&&!seenByG(h)?'<div class="kqnosee">👀 担当外のゲストなので、ゲストの画面には出ていません（担当トレーナーの宿題だけが出ます）</div>':''}<div class="muted kqtx">${E(h.text)}</div>${liveH(h)?`<div class="kqmb"><button type="button" class="kqundo" data-kqclose="${E(h.id)}">終わりにする</button><button type="button" class="kqundo" data-kqundo="${E(h.id)}">取り消す</button></div>`:''}</div>`).join(''):'<div class="card muted">まだありません。</div>'}</details>
`;
 // 2026-11-28 宿題の欄を1つに：前の「宿題を出す」（会員・テンプレート・項目・まとめて送る）は、トレーナーでログインしている時は出さず、
 //   テンプレートのボタンは②の中に、項目からえらぶ所は②の「📚 くわしい宿題」の中に入れた（送るボタンは④の1つだけ）
 if(deep){const slot=d.querySelector('.kqdeepb');slot.appendChild(deep);deep.classList.add('kqdeepc')}
 d.querySelector('.kqdeep').ontoggle=e=>{T.deep=e.target.open};
 d.querySelectorAll('[data-kqtf]').forEach(b=>b.onclick=()=>{T.tc=b.dataset.kqtf;d.querySelectorAll('[data-kqtf]').forEach(x=>x.classList.toggle('on',x===b));d.querySelectorAll('[data-kqtp]').forEach(x=>x.hidden=T.tc!=='all'&&x.dataset.tc!==T.tc)});
 d.querySelectorAll('[data-kqtp]').forEach(b=>b.onclick=()=>{const t=tpl[+b.dataset.kqtp];if(!t)return;const ta=d.querySelector('#kqht'),cur=ta.value.replace(/\s+$/,'');/* テンプレートは選ぶたびに下に追加（前の内容・手打ちは消さない） */ta.value=cur?cur+'\n\n'+t[1]:t[1];d.querySelector('#kqhtn').value=t[2]?t[0]:'';say(`「${t[0]}」を足しました`)});
 d.querySelector('#kqhtsave').onclick=()=>{const n=d.querySelector('#kqhtn').value.trim(),v=d.querySelector('#kqht').value.replace(/\s+$/,'');if(!n||!v.trim()){say('テンプレート名と内容を書いてください');return}
  S.hwTpl=S.hwTpl||[];const i=S.hwTpl.findIndex(t=>t[0]===n);if(i>=0)S.hwTpl[i]=[n,v];else S.hwTpl.push([n,v]);save();say(`テンプレート「${n}」を保存しました（このスマホの中）`);tDraw()};
 d.querySelectorAll('[data-kqdue]').forEach(b=>b.onclick=()=>{T.due=b.dataset.kqdue;d.querySelector('#kqhd').value=T.due;d.querySelectorAll('[data-kqdue]').forEach(x=>x.classList.toggle('on',x===b))});
 d.querySelectorAll('[data-kqfq]').forEach(b=>b.onclick=()=>{T.fq=b.dataset.kqfq;d.querySelectorAll('[data-kqfq]').forEach(x=>x.classList.toggle('on',x===b))});
 d.querySelector('#kqhd').onchange=e=>{T.due=e.target.value||'';d.querySelectorAll('[data-kqdue]').forEach(x=>x.classList.toggle('on',x.dataset.kqdue===T.due))};
 const sb=d.querySelector('#kqhsend');sb.onclick=async()=>{const sh=sb.innerHTML;sb.disabled=true;sb.innerHTML='⏳ 送っています…';const ok=await give(d.querySelector('#kqhg').value,d.querySelector('#kqht').value,T.due,T.fq);sb.disabled=false;sb.innerHTML=sh;if(ok){d.querySelector('#kqht').value='';T.due='';T.fq='';tDraw()}};
 d.querySelectorAll('[data-kqst]').forEach(b=>b.onclick=()=>{d.querySelectorAll(`[data-kqst="${b.dataset.kqst}"]`).forEach(x=>x.disabled=true);stamp(b.dataset.kqst,b.dataset.sk)});
 {const rl=d.querySelector('#kqrel');if(rl)rl.onclick=()=>{rl.disabled=true;rl.textContent='読みこみ中…';tLoad(true)}}
 d.querySelectorAll('[data-kqclose]').forEach(b=>b.onclick=()=>close(b.dataset.kqclose));
 d.querySelectorAll('[data-kqundo]').forEach(b=>b.onclick=()=>undo(b.dataset.kqundo));
 const dm=d.querySelector('.kqmine');dm.ontoggle=()=>{T.open=dm.open};
 const hmS=document.getElementById('hm');if(hmS&&T.gu&&!hmS.dataset.kq){hmS.dataset.kq=1;hmS.innerHTML=guOpts('')}
 tBadge()}
function tBadge(){const hb=document.getElementById('hwBtn');if(!hb||!isTr())return;const n=T.rep.filter(myRep).length;if(n)hb.innerHTML=`宿題 <i class="nbadge in">${n}</i>`}

// ---- 🔔 トレーナーのスマホ通知（Web Push・無料。司令塔が送る）----
const SHIREI='https://line-shireitou.goal0531.workers.dev',PK='kq-push-ep';
const P={st:'',msg:''};
const pushOk=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent),standalone=()=>window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const inLine=()=>/ Line\//i.test(navigator.userAgent);
const fromB64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
async function api(path,body){try{const r=await fetch(SHIREI+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});return await r.json().catch(()=>({ok:false,error:'http'+r.status}))}catch(e){return {ok:false,error:'net'}}}
// アプリの裏の仕組み（Service Worker）が使えない画面でも、ボタンが消えないように3秒で待つのをやめる
const swReady=()=>Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),3000))]);
async function pushState(){if(!pushOk())return P.st='no';try{const reg=await swReady();if(!reg){P.st='off';return P.st}const sub=await reg.pushManager.getSubscription();let ep='';try{ep=localStorage.getItem(PK)||''}catch(e){}P.st=sub&&Notification.permission==='granted'&&ep===sub.endpoint?'on':Notification.permission==='denied'?'denied':'off'}catch(e){P.st='off'}return P.st}
const devOf=()=>isIOS()?'iphone':/Android/i.test(navigator.userAgent)?'android':/Windows|Macintosh|Linux/.test(navigator.userAgent)?'pc':'other';
// アプリの中で止まった理由を司令塔に残す（代表者が［👑 みんなの通知の状態］で見る）
async function plog(why){try{if(AUTH.user)await api('/api/kq/push/log',{fb_token:await AUTH.user.getIdToken(),why,dev:devOf(),name:TN()})}catch(e){}}
async function pushOn(){P.msg='⏳ 設定しています…（「通知を許可しますか？」と出たら［許可］を押してください）';tDraw();
 if(!pushOk()){const ios=isIOS(),ln=inLine();P.msg=ln?'LINEの中では通知を使えません。iPhoneはSafari、AndroidはChromeでキタエル管理を開いてください（iPhoneはそのあと［共有］→［ホーム画面に追加］）。':ios?'iPhoneは、Safariでキタエル管理を開き［共有］→［ホーム画面に追加］をして、そのアイコンから開くと通知をオンにできます。':'このブラウザでは通知を使えません。AndroidはChrome、iPhoneはホーム画面のアイコンから開いてください。';plog(ln?'line':ios?'not_home':'no_support');tDraw();return}
 try{const perm=await Notification.requestPermission();if(perm!=='granted'){P.msg=isIOS()?'通知が「許可しない」になっています。iPhoneの［設定］→［通知］→［キタエル管理］→［通知を許可］をオンにしてから、もう一度押してください。':'通知が「許可しない」になっています。Chromeの右上［︙］→［設定］→［サイトの設定］→［通知］で、キタエル・クエストを「許可」にしてから、もう一度押してください。';P.st='denied';plog('denied');tDraw();return}
  const k=await api('/api/kq/push/key');if(!k.ok)throw new Error('key');const reg=await swReady();if(!reg)throw new Error('sw');
  let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:fromB64u(k.key)});
  const r=await api('/api/kq/push/sub',{fb_token:await AUTH.user.getIdToken(),sub:sub.toJSON(),dev:devOf(),name:TN()});
  if(!r.ok){const em=(AUTH.user&&AUTH.user.email)||'';if(r.error!=='not_trainer')plog(r.error==='net'?'net':'error');P.msg=r.error==='not_trainer'?`トレーナーとしての確認ができませんでした（${r.why||'?'}）。代表者に「キタエルのトレーナー登録」を確認してもらってください。ログイン中：${em||'メールなし'}`:'登録できませんでした（'+(r.error||'通信')+'）。電波の良い所で、もう一度押してください。';tDraw();return}
  try{localStorage.setItem(PK,sub.endpoint)}catch(e){}P.st='on';
  P.msg=r.test>=200&&r.test<300?'🔔 オンにしました。テストの通知がこのスマホに届きます（届かない時は、スマホの「おやすみモード」や「集中モード」を確かめてください）。':`登録はできましたが、テストの通知が送れませんでした（${r.test||'?'}）。一度［オフにする］を押してから、もう一度オンにしてください。`;
  say('🔔 このスマホに通知が届くようにしました')}
 catch(e){console.warn('push',e);const m=String(e&&e.message||e);plog(m==='key'?'key':m==='sw'?'sw':'error');P.msg=m==='key'?'通知の窓口につながりませんでした。電波の良い所で、もう一度押してください。':m==='sw'?'アプリの準備がまだです。アプリを一度とじて開き直してから、もう一度押してください。':'オンにできませんでした（'+m+'）。アプリを一度とじて開き直してから、もう一度押してください。'}tDraw()}
// 👑 代表者だけ：トレーナーごとの通知の状態と、最近の記録（開いた時だけ読む）
const WHY={on:'オンにできた',no_role:'名簿に本人がない',not_trainer_role:'名簿で会員のまま',no_name:'名簿に名前がない',denied:'スマホで「許可しない」',no_support:'通知が使えないブラウザ',line:'LINEの中で開いた',not_home:'iPhoneでホーム画面のアイコンから開いていない',sw:'アプリの準備エラー',key:'通信エラー',net:'通信エラー',error:'その他のエラー'};
const jt=t=>{const d=new Date(String(t).replace(' ','T')+'Z');return isNaN(d)?String(t):`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const DEV={iphone:'iPhone',android:'Android',pc:'PC',other:''};
async function ownerStatus(box){box.innerHTML='<p class="muted">読みこみ中…</p>';try{const r=await api('/api/kq/push/status',{fb_token:await AUTH.user.getIdToken()});if(!r.ok)throw 0;
 const on=new Map(r.subs.map(x=>[String(x.tr_name).replace(/[ 　]/g,''),x]));const names=(typeof TRAINERS!=='undefined'?TRAINERS:[]).filter((x,i,a)=>a.indexOf(x)===i);
 const rows=names.map(n=>{const x=on.get(n.replace(/[ 　]/g,''));return `<tr><td>${E(n)}</td><td>${x?`🔔 オン（${x.n}台）`:'🔕 まだ'}</td></tr>`}).join('');
 const lg=r.log.map(x=>`<li>${E(jt(x.t))} ${E(x.tr_name||'名前なし')} ${E(DEV[x.dev]||'')}：${x.ok?'✅':'⚠'} ${E(x.why.startsWith('test_')?'テスト通知が送れない（'+x.why.slice(5)+'）':WHY[x.why]||x.why)}</li>`).join('');
 box.innerHTML=`<table class="kqpst">${rows}</table><p class="muted">最近の記録（新しい順）</p><ul class="kqplog">${lg||'<li>まだありません</li>'}</ul>`}catch(e){box.innerHTML='<p class="muted">読みこめませんでした。もう一度ひらいてください。</p>'}}
async function pushOffNow(){try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub){await api('/api/kq/push/off',{fb_token:await AUTH.user.getIdToken(),endpoint:sub.endpoint});await sub.unsubscribe()}try{localStorage.removeItem(PK)}catch(e){}P.st='off';P.msg='通知をオフにしました。';say('通知をオフにしました')}catch(e){P.msg='オフにできませんでした'}tDraw()}
// 通知のカードは、管理ページのいちばん上に大きく出す（下の方にあると見つからないため 2026-11-27）
function pDraw(){if(!isTr()||typeof tab==='undefined'||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;
 let c=document.getElementById('kqpushtop');if(!c){c=document.createElement('section');c.id='kqpushtop'}
 if(v.firstChild!==c)v.insertBefore(c,v.firstChild);
 const wasOpen=!!(c.querySelector('.kqpown')||{}).open,keep=(c.querySelector('#kqpownb')||{}).innerHTML||'';c.innerHTML=pushCard();{const dd=c.querySelector('.kqpown');if(dd){if(wasOpen){dd.open=true;c.querySelector('#kqpownb').innerHTML=keep}dd.ontoggle=()=>{if(dd.open)ownerStatus(c.querySelector('#kqpownb'))}}}const pb=c.querySelector('#kqpbtn');if(pb)pb.onclick=async()=>{if(P.busy)return;P.busy=1;pb.disabled=true;try{await (P.st==='on'?pushOffNow():pushOn())}finally{P.busy=0;tDraw()}}}
function pushCard(){if(!P.st){P.st='off';pushState().then(()=>tDraw())}
 if(P.st==='on')return `<div class="card kqpush on kqpmini"><span>🔔 このスマホに通知：<b>オン</b></span><button type="button" class="kqundo" ${P.busy?'disabled':''} id="kqpbtn">オフにする</button>${P.msg?`<div class="kqpm">${E(P.msg)}</div>`:''}${ownBlk()}</div>`;
 return `<div class="card kqpush ${P.st==='on'?'on':''}"><div class="kqpt">${P.st==='on'?'🔔 このスマホに通知：<b>オン</b>':'🔕 このスマホに通知：<b>オフ</b>'}</div>
  <small>${P.st==='on'?'ゲストからの連絡（宿題の報告・メッセージ・予約の希望）が来ると、このスマホの画面に通知が出ます。':'オンにすると、ゲストから宿題の報告やメッセージが来た時に、このスマホの画面に通知が出ます（無料）。'}${isIOS()&&!standalone()?'<br>※ iPhoneは、先に「共有」→「ホーム画面に追加」をして、そのアイコンから開いてください。':''}</small>
  ${P.msg?`<div class="kqpm">${E(P.msg)}</div>`:''}<button type="button" class="${P.st==='on'?'kqundo':'btn-main'}" ${P.busy?'disabled':''} id="kqpbtn">${P.st==='on'?'通知をオフにする':'🔔 このスマホに通知を受け取る'}</button>${ownBlk()}</div>`}
const ownBlk=()=>AUTH.owner?`<details class="kqpown"><summary>👑 みんなの通知の状態（代表者だけ）</summary><div id="kqpownb"></div></details>`:'';

// ================= お野菜十勇士のお祝い（アプリの中だけ・費用0）=================
const CHEER=[
 '{n}、宿題1回クリア！ すごいすごい！ ミドリ村じゅうで拍手してるよ👏',
 'やったね{n}！ その1回が、明日の{n}をつくるんだ。かっこいい！',
 '{n}の努力、ちゃんと見てたよ！ 畑の野菜もみんな元気になっちゃった🌱',
 'えらい！ えらすぎる！ {n}は今日もヒーローだ！',
 'コツコツの1回は、最強の必殺技！ {n}、レベルアップの音が聞こえるよ✨',
 '{n}、おうちでもがんばれるなんて本物の勇者だね！ 誇らしいよ！',
 '宿題やったの？ さすが{n}！ ぼくも負けずに筋トレしてくる💪',
 '今日の{n}、キラキラしてる！ からだもこころも、ちゃんと強くなってるよ',
 '1回できたら、次の1回はもっとかんたん！ {n}、このまま行こう！',
 '{n}のがんばり、トレーナーにもすぐ届いたよ！ スタンプが楽しみだね🌸',
 'ばんざーい！ {n}の宿題クリアを、十勇士みんなでお祝いだ🎉',
 '{n}、ダラダラ四天王がふるえてるよ！ この調子でやっつけよう⚔',
 'やりきった{n}に、心からの花束を💐 本当によくがんばったね',
 '{n}のその1回が、いちばんの宝物。わたしたち、ずっと応援してるよ',
 'すごいぞ{n}！ 続けるって、いちばんかっこいいことなんだ',
];
const STAMPCHEER=[
 '{n}、トレーナーから「{s}」をもらったよ！ おめでとう🎊',
 '「{s}」スタンプ、キラッキラ！ {n}のがんばりが認められたね！',
 'やったー！ {n}に「{s}」！ 十勇士みんなで胴上げだ〜！',
 '{n}、トレーナーも大よろこびだよ！ 次の宿題も一緒にがんばろう！',
 '「{s}」おめでとう！ {n}はミドリ村の自慢の勇者だ！',
];
// スタッフ勇者（staffchar.js）のお祝い：スタンプつき
const SCHEER=[
 ['💮','{n}、宿題やったんですね！ 本当にえらい！ その1回が未来をつくります'],
 ['👍','ナイスです{n}！ おうちでできる人は、ぜったい変われます！'],
 ['🔥','{n}、燃えてますね！ この調子でいきましょう！'],
 ['💯','満点の行動です！ {n}、ジムで会えるのが楽しみです'],
 ['🌟','{n}のがんばり、しっかり受け取りました！ キラッと光ってます'],
 ['💪','コツコツが一番強い！ {n}、いっしょに強くなりましょう'],
 ['🎯','狙いどおり！ {n}、からだがちゃんと応えてくれていますよ'],
 ['🙌','{n}、すばらしい！ スタッフみんなで拍手です'],
];
const SSTAMP=[['🎊','「{s}」おめでとうございます！ {n}の努力のたまものです'],['💐','{n}、「{s}」すごい！ 次の宿題も楽しみにしています'],['🏅','「{s}」獲得！ {n}、自慢していいですよ！']];
const gNm=m=>String((window.AUTH&&AUTH.on&&AUTH.name)||(m&&m.name)||'あなた').trim();
const nmOf=(m,k)=>gNm(m)+(k==='broccoli'||k==='shoga'?'どの':'さん');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const staffList=()=>(window.kqStaff&&kqStaff.list||[]).filter(c=>c&&c.name);
// お野菜十勇士とスタッフ勇者が「交互に」お祝い（担当トレーナーのスタッフ勇者がいれば、その人から）
function cheer(kind,o){const m=typeof me==='function'?me():null;const HS=typeof HEROES!=='undefined'?HEROES:[];if(!HS.length)return;
 const n=o.n||(kind==='stamp'?3:5),veg=shuffle(HS),vp=shuffle(kind==='stamp'?STAMPCHEER:CHEER),sp=shuffle(kind==='stamp'?SSTAMP:SCHEER);
 let st=shuffle(staffList());const tn=o.tn||'';const mine=st.find(c=>c.name===tn);if(mine)st=[mine,...st.filter(c=>c!==mine)];
 const fill=t=>t.split('{s}').join(o.s||'');const L=[];let vi=0,si=0;
 // 文は hwmsg.js で毎回組み立てる（やった宿題・回数・今のEXP・次のレベルまでのEXPにふれる。数十万通り、同じ文は続けない）。無いときは下の短い文
 const TX=window.kqCheerText,base={h:o.h,R:G.R,g:o.xp||0,s:o.s||'',ri:o.ri||null};
 for(let i=0;i<n;i++){if(i%2===0||!st.length){const h=veg[vi%veg.length],nm=nmOf(m,h.key);let t='';try{if(TX)t=TX(kind,'v',i,Object.assign({n:nm},base))}catch(e){}
   L.push({v:h,text:t||fill(vp[vi%vp.length].split('{n}').join(nm))});vi++}
  else{const c=st[si%st.length],x=sp[si%sp.length];let t='';try{if(TX)t=TX(kind,'s',i,Object.assign({n:gNm(m)},base))}catch(e){}
   L.push({s:c,e:x[0],text:t||fill(x[1].split('{n}').join(gNm(m)+'さん'))});si++}}
 // 📬 十勇士からのお便り にも残す（十勇士の分）
 if(m){m.mmsg=m.mmsg||[];L.filter(x=>x.v).forEach(x=>m.mmsg.unshift({t:Date.now(),hero:x.v.key,st:kind==='stamp'?(o.e||'🌸'):'📝',text:x.text}));if(m.mmsg.length>40)m.mmsg.length=40;try{save()}catch(e){}}
 let d=document.getElementById('kqcheer');if(!d){d=document.createElement('div');d.id='kqcheer';document.body.appendChild(d)}
 const img=c=>{try{return `<img src="${kqStaff.url(c.name)}" alt="">`}catch(e){return ''}};
 d.innerHTML=`<div class="kqchb" role="dialog" aria-label="お祝い"><div class="kqchs">${o.icon||(kind==='stamp'?(o.e||'🌸')+'🎉':'🎉✨')}</div><div class="kqcht">${o.title?E(o.title):kind==='stamp'?`「${E(o.s)}」をもらいました！`:'宿題 1回クリア！'}</div>
  ${o.xp&&!(window.kqStorm&&kqStorm())?`<div class="kqchx">+${o.xp} EXP</div>`:''}<div class="kqchl">${L.map(x=>x.v?`<div class="kqchh"><canvas data-kqh="${x.v.key}"></canvas><div><b>🌱 ${E(x.v.name)}より</b>${E(x.text)}</div></div>`:`<div class="kqchh st">${img(x.s)}<div><b>🛡 ${E(x.s.title||'')}（${E(x.s.name)}）より</b><span class="kqchst">${x.e}</span>${E(x.text)}</div></div>`).join('')}</div>
  ${kind==='did'?'<p class="kqchn">担当トレーナーにお知らせしました。スタンプを待とう！</p>':''}<button type="button" class="btn-main" data-kqok>ありがとう！</button></div>`;
 d.hidden=false;d.querySelectorAll('canvas[data-kqh]').forEach(c=>{try{drawHero(c,HS.find(h=>h.key===c.dataset.kqh))}catch(e){}});
 d.querySelector('[data-kqok]').onclick=()=>{d.hidden=true};d.onclick=e=>{if(e.target===d)d.hidden=true}}

// ================= お祝いをたくさん（MITSUさん 2026-11-27：LINEではなくキタエル・クエストの中で・費用0）=================
// ・トレーニングなどを記録した時（2人から。30分に1回まで）・レベルが上がった時（5人から）・アプリを3/7/10/12/13/14/19/20/21/30/40/50/60日つづけて開いた時（3人から）・ジムに来た瞬間（入室、3人から）・トレーニングが終わったころ（入室から1時間後以降にアプリを開いた時、3人から）
// ・宿題をやった時（5人）・スタンプをもらった時（3人）は上の仕組みのまま。LINEには送らない（通数0）。
const CK='kq-cheer-rec',coachName=m=>{try{return (window.coachOf&&coachOf(m))||''}catch(e){return ''}};
function waitOv(f,k=0){const ov=document.getElementById('ov'),c=document.getElementById('kqcheer'),q=document.querySelector('.kqov')||document.getElementById('kqhwexp');if(k<120&&((ov&&!ov.hidden&&ov.offsetParent!==null)||(c&&!c.hidden)||q)){setTimeout(()=>waitOv(f,k+1),500);return}f()}
if(typeof gain==='function'){const _g=gain;gain=function(m,stat,xp,text,extra){let t0=0;try{t0=total(m)}catch(e){}const r=_g.apply(this,arguments);
 try{if(!isG()||!m||m!==me())return r;const t1=total(m);if(!(t1>t0))return r;const L0=levelOf(t0).lv,L1=levelOf(t1).lv,tx=String(text||'');
  /* 2026-11-28 MITSUさん：お祝いの文を、記録した内容・プログラム（加圧なら加圧）に合わせる（recmsg.js） */let ri=null;try{const lt=typeof tab!=='undefined'&&tab==='log'&&typeof logType!=='undefined'?logType:'';ri=window.kqRecInfo&&!/宿題|スタンプ|こころの天気|お祝い|周年/.test(tx)?kqRecInfo(tx,lt):null}catch(e){}
  if(L1>L0){setTimeout(()=>waitOv(()=>cheer('lvup',{n:5,ri,icon:'🆙🎉',title:`レベル${L1}になりました！`,xp:t1-t0,tn:coachName(m),h:{text:/宿題|スタンプ/.test(tx)?'宿題':/こころの天気/.test(tx)?'こころの天気の記録':tx}})),700);return r}
  // お誕生日・入会記念日（iwai.js がもう十勇士とトレーナー全員からお祝い）は、ここでは重ねない
  if(/お祝いのごほうび|周年のお祝い/.test(tx))return r;
  // 自己ベストを出した時（記録の「自己ベスト！」）・体の記録がよくなった時（からだ美人：自己ベスト更新・目標達成・マイルストーン）：3人から
  if((extra&&extra.pb)||/からだ美人：(自己ベスト更新|目標達成|マイルストーン達成)/.test(tx)){const bd=/からだ美人/.test(tx);
   setTimeout(()=>waitOv(()=>cheer(bd?'body':'pb',{n:3,ri,icon:bd?'💗🎉':'🏆🎉',title:bd?'体の記録がよくなりました！':'自己ベスト更新！',xp:t1-t0,tn:coachName(m),h:{text:bd?'からだの記録':tx}})),700);return r}
  // いつもより多くEXPをもらった時（最近20回の平均の1.5倍以上、かつ40EXP以上）：30分の制限なしで3人から
  const XK='kq-xphist-'+uid();let XH=[];try{XH=JSON.parse(localStorage.getItem(XK)||'[]')}catch(e){}const dx=t1-t0,avg=XH.length?XH.reduce((a,b)=>a+b,0)/XH.length:0;
  XH.push(dx);try{localStorage.setItem(XK,JSON.stringify(XH.slice(-20)))}catch(e){}
  if(XH.length>=4&&dx>=40&&dx>=avg*1.5&&!/宿題|スタンプ/.test(tx)&&!(extra&&extra.by==='trainer')){setTimeout(()=>waitOv(()=>cheer('big',{n:3,ri,icon:'💎🎉',title:`いつもより多い +${dx}EXP！`,xp:dx,tn:coachName(m),h:{text:/宿題|スタンプ/.test(tx)?'宿題':tx}})),700);return r}
  if(/宿題|スタンプ|こころの天気/.test(tx)||(extra&&extra.by==='trainer'))return r;
  let last=0;try{last=+localStorage.getItem(CK)||0}catch(e){}if(Date.now()-last<30*60e3)return r;try{localStorage.setItem(CK,String(Date.now()))}catch(e){}
  setTimeout(()=>waitOv(()=>cheer('rec',{n:2,ri,icon:'💪✨',title:ri?`${ri.pn}の記録できました！`:'記録できました！',xp:t1-t0,tn:coachName(m),h:{text:tx}})),700)}catch(e){console.warn('cheer',e)}return r}}
function streakCheer(){if(!isG())return;const m=me();if(!m)return;const dk=d=>{const x=new Date(d);return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate()},K='kq-opendays-'+uid();
 let A=[];try{A=JSON.parse(localStorage.getItem(K)||'[]')}catch(e){}const td=dk(Date.now());if(A.includes(td))return;A.push(td);A=A.slice(-120);try{localStorage.setItem(K,JSON.stringify(A))}catch(e){}
 let n=0;for(let i=0;i<120;i++){if(A.includes(dk(Date.now()-i*D)))n++;else break}
 if([3,7,10,12,13,14,19,20,21,30,40,50,60].includes(n))setTimeout(()=>waitOv(()=>cheer('streak',{n:3,icon:'🔥🎉',title:`${n}日つづけて来てくれました！`,tn:coachName(m),h:{text:'毎日のキタエル・クエスト'}})),1500)}

// ジムに来た瞬間（QR入室・トレーナーの入室ボタン）と、トレーニングが終わったころ（入室から1時間たってから開いた時）
function gymCheer(){if(!isG())return;const m=me();if(!m)return;let dk='';try{dk=dayKey()}catch(e){return}const VS=(m.visits||[]).map(String);
 // トレーニングの翌日：「昨日はありがとうございました！」（その日はじめて開いた時に1回）
 {const y=new Date(Date.now()-D),yk=`${y.getFullYear()}-${y.getMonth()+1}-${y.getDate()}`,TK='kq-thx-'+uid();let td='';try{td=localStorage.getItem(TK)||''}catch(e){}
  if(VS.includes(yk)&&td!==dk){try{localStorage.setItem(TK,dk)}catch(e){}setTimeout(()=>waitOv(()=>cheer('thanks',{n:3,icon:'🙏✨',title:'昨日はありがとうございました！',tn:coachName(m),h:{text:'昨日のトレーニング'}})),1500)}}
 // 2026-12-04 MITSUさん②：「ジムに来てくれました」「トレーニングおつかれさま」は、今日の入室の記録（checkins）を確かめてから（board.js kqInOk）
 if(!VS.includes(dk)||!(window.kqInOk&&kqInOk()))return;
 const K='kq-gym-'+uid();let o={};try{o=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}if(o.d!==dk)o={d:dk};
 const put=()=>{try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}};
 if(!o.a){o.a=Date.now();put();
  // 7日以上あいて久しぶりに来た時は「おかえりなさい！」（退会防止、5人から）
  const vt=v=>{const q=String(v).split('-').map(Number);return new Date(q[0],q[1]-1,q[2]).getTime()},prev=VS.filter(v=>v!==dk).map(vt).filter(x=>x<Date.now()),gap=prev.length?Math.floor((vt(dk)-Math.max(...prev))/D):0;
  if(gap>=7){setTimeout(()=>waitOv(()=>cheer('welcome',{n:5,icon:'🏠💐',title:'おかえりなさい！',tn:coachName(m),h:{text:'ジムでのトレーニング'}})),1200);return}
  setTimeout(()=>waitOv(()=>cheer('arrive',{n:3,icon:'🚪✨',title:'ジムに来てくれました！',tn:coachName(m),h:{text:'ジムでのトレーニング'}})),1200);return}
 if(!o.f&&Date.now()-o.a>=60*60e3&&Date.now()-o.a<10*36e5){o.f=Date.now();put();setTimeout(()=>waitOv(()=>cheer('after',{n:3,icon:'🍵🎉',title:'トレーニングおつかれさまでした！',tn:coachName(m),h:{text:'今日のトレーニング'}})),1200)}}

// ================= ゲスト =================
const G={L:null,R:[],at:0,busy:0,err:''};
// 2026-12-04 ⑥ トレーナーからのクエスト「宿題を○回」：自分の宿題の報告（［✅ 1回やった！］の時刻）を quest.js で数える。読みこみは増えない
window.kqHwReps=()=>isG()?(G.R||[]).map(r=>+r.t||0).filter(Boolean):[];
const awKey=()=>'kq-hwaw-'+uid();
function awarded(){try{return JSON.parse(localStorage.getItem(awKey())||'[]')}catch(e){return []}}
function setAw(a){try{localStorage.setItem(awKey(),JSON.stringify(a.slice(-500)))}catch(e){}}
async function gLoad(force){if(G.busy||(!force&&(kqFresh('hwG')||Date.now()-G.at<FRESH)))return;G.busy=1;
 try{const d=fs(),[a,b]=await Promise.all([d.collection('hw').where('uid','==',uid()).get(),d.collection('hwRep').where('uid','==',uid()).get()]),L=[],R=[];
  a.forEach(x=>{const h=Object.assign({id:x.id},x.data());if(fromCoach(h,myCoach()))L.push(h)});b.forEach(x=>R.push(Object.assign({id:x.id},x.data())));
  L.sort((p,q)=>(q.t||0)-(p.t||0));R.sort((p,q)=>(q.t||0)-(p.t||0));G.L=L;G.R=R;G.err='';G.at=Date.now();kqMark('hwG');award();expPop(L.filter(h=>over(h)&&Date.now()-dueT(h.due)<8*D),'g')}
 catch(e){console.warn('hw',e);G.err='読みこめませんでした'}G.busy=0;gDraw();gBadge()}
// 上の［宿題］の数字（2026-12-03 MITSUさん）：数え方は hwcount.js の kqHwCount.yet だけ。どのページを見ていても直す（前は冒険者ページを開いた時しか直らず、古い数字が残った）
function gBadge(){if(!isG()||!G.L)return;const hb=document.getElementById('hwBtn');if(!hb)return;const y=kqHwCount.yet((G.L||[]).filter(liveH),G.R||[]);
 const h=y?`宿題 <i class="nbadge in" title="いまやる宿題（まだの分）">${y}</i>`:'宿題';if(hb.innerHTML!==h)hb.innerHTML=h}
// スタンプの EXP は、ゲスト本人の端末で1回だけ
function award(){const m=typeof me==='function'?me():null;if(!m||m.tr)return;const A=awarded();const nw=G.R.filter(r=>r.st==='stamped'&&!A.includes(r.id));if(!nw.length)return;let xp=0;
 nw.forEach(r=>{A.push(r.id);const s=skOf(r),x=Math.min(100,+r.xp||s[2]);xp+=x;try{gain(m,'grit',x,`${r.stT||'トレーナー'}さんから宿題「${line1(r.text).slice(0,40)}」に${s[0]}「${s[1]}」スタンプ！`,{by:'trainer',tn:r.stT||'トレーナー'})}catch(e){console.warn(e)}});
 setAw(A);try{save()}catch(e){}const s=skOf(nw[0]);cheer('stamp',{s:s[1]+(nw.length>1?`ほか${nw.length-1}こ`:''),e:s[0],xp,tn:nw[0].stT||'',h:(G.L||[]).find(x=>x.id===nw[0].hid)||{text:nw[0].text}})}
function recType(t){const m=typeof me==='function'?me():null,ok=k=>typeof canSee!=='function'||canSee(m,k);t=String(t||'');
 const k=/食事|お食事|水分|ごはん/.test(t)?'meal':/YOGA|ヨガ|アーサナ/i.test(t)?'yoga':/カパラ|呼吸/.test(t)?'kapala':/マシン/.test(t)?'machine':'lift';return ok(k)?k:'lift'}
async function did(id){const h=(G.L||[]).find(x=>x.id===id);if(!h)return;if(!liveH(h)){say('この宿題は期限がきたので終わりました（これまでの宿題に入っています）');gDraw();return}const m=typeof me==='function'?me():null,nm=String(AUTH.name||(m&&m.name)||'ゲスト').slice(0,20);
 const it={hid:h.id,uid:uid(),gname:nm,tn:h.tn||'',text:String(h.text||'').slice(0,300),t:Date.now(),st:'wait'};
 try{const r=await fs().collection('hwRep').add(it);G.R.unshift(Object.assign({id:r.id},it))}catch(e){alert('送れませんでした：'+(e.code||e.message));gDraw();return}
 // すぐ担当トレーナーへ（管理画面の💌・LINEメニューの「💌 ゲストから新着」。通数は使わない）
 if(h.tn&&h.tn!==OWNER_NAME)fs().collection('gMsgs').add({uid:uid(),gname:nm,dir:'g2t',from:nm,fromUid:uid(),owner:false,tr:h.tn,kind:'hw',text:`✅ 宿題を1回やりました！ スタンプをお願いします🌸\n${line1(h.text).slice(0,80)}`,t:Date.now(),readG:0,readT:{}}).then(r=>{/* 担当トレーナーのLINEメニュー💌＋スマホ通知 */if(window.kqLineNotify)kqLineNotify(r.id)}).catch(e=>console.warn(e));
 gDraw();gBadge();cheer('did',{tn:h.tn||'',h})}
function gDraw(){if(!isG()||typeof tab==='undefined'||tab!=='hero')return;const v=document.getElementById('view');if(!v)return;
 const L=G.L||[],R=G.R||[],op=L.filter(liveH),past=L.filter(h=>!liveH(h));let d=document.getElementById('kqhwg');
 // 古い「トレーナーからの宿題」（この端末の中だけの見本データ）はゲストには出さない。宿題は上の1か所だけ（MITSUさん 2026-11-27）
 const h2o=[...v.querySelectorAll('h2')].find(x=>x.textContent.trim()==='トレーナーからの宿題');
 if(h2o){const nx=h2o.nextElementSibling;if(nx&&nx.classList.contains('stack'))nx.remove();h2o.remove()}
 if(!G.L){if(d)d.remove();return}
 if(!d){d=document.createElement('section');d.id='kqhwg';d.className='kqhwg';v.insertBefore(d,v.firstChild)}
 const cnt=h=>{const rs=R.filter(r=>r.hid===h.id),st=rs.filter(r=>r.st==='stamped'),w=rs.length-st.length,td=rs.filter(r=>ymd(r.t)===ymd(Date.now())).length;
  const lw=rs.find(r=>r.st==='wait'&&Date.now()-(r.t||0)<12*36e5);
  return `${lw?`<div class="kqgok">✅ ${hm(lw.t)} に「1回やった！」を${E(h.tn||'トレーナー')}さんへ送りました（届いています）</div>`:''}<div class="kqgcnt">これまで <b>${rs.length}回</b>${td?`（今日 ${td}回）`:''}　${st.length?st.slice(0,12).map(r=>skOf(r)[0]).join(''):''}${w?` <small>スタンプ待ち ${w}</small>`:''}</div>`};
 d.innerHTML=`<div class="kqhwgh">📝 トレーナーからの宿題${op.length?` <b>${op.length}</b>`:''}${op.length?(()=>{const y=kqHwCount.yet(op,R);return y?`<small class="kqyet">まだ ${y}（上の［宿題］の数字）</small>`:'<small class="kqyet ok">いまやる分は、ぜんぶやりました！</small>'})():''}</div>
  ${op.length?op.map(h=>`<div class="card kqgc"><div class="kqgw">${E(h.tn||'トレーナー')}さんより・${md(h.t)} ${dueTag(h)}</div><div class="kqgt">${E(h.text)}</div>${cnt(h)}${kqHwCount.todo(h,R)?'':`<div class="kqgdone">✅ ${kqHwCount.per(h)?kqHwCount.per(h)+'の分は':''}やりました（数字から外れました）</div>`}
   <div class="kqgb"><button type="button" class="kqrec" data-kqrec="${E(h.id)}">✏ 宿題の記録をつける</button><button type="button" class="btn-main" data-kqdid="${E(h.id)}">✅ 1回やった！</button></div></div>`).join(''):`<div class="card muted kqg0">今出ている宿題はありません。よくがんばりました！</div>`}
  <small class="muted kqgn">1回やるたびに［✅ 1回やった！］を押すと、すぐ担当トレーナーに届いて、スタンプでEXPがもらえます。「📅 ○/○まで」は、その日まで続ける宿題という意味です（その日までは何回やってもOK。期限がすぎると「これまでの宿題」に移ります）。［✏ 記録をつける］でトレーニングの記録もできます。</small>
  ${past.length?`<details class="kqpast"><summary>これまでの宿題（${past.length}）</summary>${past.map(h=>`<div class="kqpi"><span>✔</span><span>${E(line1(h.text))}<small>${md(h.t)}・${E(h.tn||'')}・${R.filter(r=>r.hid===h.id).length}回${over(h)?'・⏰ 期限で終了':''}</small></span></div>`).join('')}</details>`:''}`;
 d.querySelectorAll('[data-kqdid]').forEach(b=>b.onclick=()=>{b.disabled=true;did(b.dataset.kqdid)});
 d.querySelectorAll('[data-kqrec]').forEach(b=>b.onclick=()=>{const h=L.find(x=>x.id===b.dataset.kqrec);window.kqRecHw=1;logType=recType(h&&h.text);tab='log';render();window.scrollTo(0,0)});
 gBadge()}
// その月の宿題の提出（hana.js の「今月がんばりました式典」で使う。読みこみずみの分だけ・読みこみは増やさない）
// 宿題の数＝その月に出ていた宿題（その月より前に出て、まだ終わっていない宿題も入れる）。提出＝その宿題に、その月に1回以上「やった！」の報告があること。
// まだ読みこめていない時は null（決めない）。
window.kqHwMonth=ym=>{if(!isG()||!G.L)return null;const a=new Date(ym+'-01T00:00').getTime(),b=new Date(a);b.setMonth(b.getMonth()+1);const be=b.getTime();
 const H=G.L.filter(h=>(h.t||0)<be&&((h.t||0)>=a||(h.st==='open'&&!(h.due&&dueT(h.due)+D<=a))));
 const done=H.filter(h=>(G.R||[]).some(r=>r.hid===h.id&&(r.t||0)>=Math.max(a,h.t||0)&&(r.t||0)<be));
 return {n:H.length,done:done.length,ok:done.length===H.length}};
window.kqHwG={on:()=>isG()&&!!G.L,list:()=>(G.L||[]).filter(liveH).map(h=>({id:h.id,tn:h.tn,text:line1(h.text),n:(G.R||[]).filter(r=>r.hid===h.id).length})),did:id=>did(id)};
// 宿題ボタン：ゲストは上の「📝 トレーナーからの宿題」へ（押した時だけ。古い見本の欄には行かない）
const hwb=document.getElementById('hwBtn');if(hwb)hwb.addEventListener('click',e=>{if(!isG())return;e.stopImmediatePropagation();e.preventDefault();
 if(tab!=='hero'){tab='hero';render()}setTimeout(()=>{const d=document.getElementById('kqhwg');if(d)d.scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo(0,0)},80)},true);

const css=document.createElement('style');css.textContent=`
.kqhwexp{position:fixed;inset:0;z-index:10000;background:rgba(243,249,220,.92);display:flex;align-items:center;justify-content:center;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom))}
.kqhwexpb{background:#fff;border:2px solid #f2b25c;border-radius:16px;max-width:420px;width:100%;padding:18px 16px;box-shadow:0 8px 28px rgba(80,60,0,.18);max-height:85vh;overflow:auto}
.kqhwexpt{font-size:18px;font-weight:800;color:#a85a00;margin-bottom:8px}.kqhwexpb p{font-size:15px;line-height:1.7;margin:0 0 8px;color:#3a3a2a}.kqhwexps{color:#4f6b2a!important}
.kqhwexpb .btn-main{width:100%;margin-top:6px}
@media (prefers-reduced-motion:no-preference){.kqhwexpb{animation:kqhwin .25s ease-out}@keyframes kqhwin{from{transform:scale(.94);opacity:0}to{transform:none;opacity:1}}}
.kqrel{font-size:13px;padding:4px 10px;margin:-6px 0 6px}.kqhw .kqhwn{font-size:13px;margin:-4px 2px 8px}.kqhwerr{background:#fff4f0;color:#b3402a;font-weight:700}
.kqhwf{background:#f6fbf3;border:2px solid #9ccf8f}
.kqst{display:flex;flex-direction:column;gap:6px;position:relative}.kqst>.kqno{position:absolute;left:0;top:0}.kqst>b{font-size:16px;padding-left:32px;line-height:26px}
.kqno{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:#3d8b3d;color:#fff;font-weight:800;font-size:14px;margin-right:6px;flex:none}
.kqhwf select,.kqhwf textarea,.kqhwf input[type=date]{font-size:16px;width:100%;box-sizing:border-box}
.kqdues{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.kqdues button{border:1px solid #9ccf8f;background:#fff;border-radius:999px;padding:6px 12px;font-size:14px;color:#2f4a1e}.kqdues button.on{background:#3d8b3d;color:#fff;border-color:#3d8b3d}
.kqdpick{display:flex;align-items:center;gap:6px;font-size:13px;flex:1 1 100%}.kqdpick input{flex:1}
.kqsend{font-size:18px;padding:12px;display:flex;align-items:center;justify-content:center}.kqsend .kqno{background:#fff;color:#3d8b3d}
.kqtx{white-space:pre-wrap;max-height:7.5em;overflow:auto;font-size:13px}
.kqrc{margin-bottom:2px}.kqsk{display:flex;gap:6px;margin-top:8px}.kqskb{flex:1;border:2px solid #f2c230;background:#fffbea;border-radius:12px;padding:6px 2px;font-size:13px;font-weight:700;color:#5a4200;display:flex;flex-direction:column;align-items:center;line-height:1.3}
.kqskb span{font-size:26px}.kqskb b{font-weight:700;word-break:keep-all}.kqskb small{font-size:11px;color:#8a6a00;font-weight:600}.kqskb.hana{border-color:#f2a0b8;background:#fff0f5}.kqskb.king{border-color:#e8a33c;background:#fff6e4}.kqskb:disabled{opacity:.5}
.kqyet{display:inline-block;margin-left:8px;font-size:12px;font-weight:700;color:#b5472a;background:#fff3e6;border-radius:10px;padding:1px 8px}.kqyet.ok{color:#2f7a3a;background:#eaf7e8}.kqgdone{font-size:13px;font-weight:700;color:#2f7a3a;background:#eaf7e8;border-radius:8px;padding:3px 8px;margin-top:4px;display:inline-block}.kqnosee{font-size:12px;color:#8a5a00;background:#fff8e1;border-radius:8px;padding:3px 8px;margin-top:4px}.kqmine{margin:10px 0}.kqmine summary,.kqpast summary{cursor:pointer;font-weight:700;padding:6px 2px}.kqmi{margin-top:6px;font-size:14px}.kqsti{font-size:12px;font-weight:700}
.kqmb{display:flex;gap:8px;margin-top:6px}.kqundo{font-size:12px;padding:4px 10px;border:1px solid #d9b2a8;background:#fff;border-radius:8px;color:#b3402a}
.kqdue{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:1px 8px;background:#eef6ea;color:#2f7d32}.kqdue.today{background:#fff3d6;color:#a86400}.kqdue.over{background:#ffe6e0;color:#b3402a}.kqdue.n{background:#f1f3f1;color:#6a746a}
.kqold{margin-top:22px}h2.kqoldh{display:none!important}
.kqtpl{display:grid;gap:6px}.kqtph{font-size:12px;color:#6b7a55}.kqtc button[hidden]{display:none!important}
.kqtsv{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.kqtsv input{flex:1 1 160px;min-width:0;font-size:16px}
.kqdeep{margin-top:8px;border:2px dashed #b9dc84;border-radius:12px;padding:6px 10px;background:#fbfef6}.kqdeep>summary{cursor:pointer;font-weight:700;color:#2f5a14;padding:4px 0}
.kqdeepc{box-shadow:none!important;border:0!important;padding:0!important;background:transparent!important}
.kqduex{font-size:13px;line-height:1.6;background:#fffbea;border:1px solid #f2d36b;border-radius:10px;padding:6px 8px;color:#5a4200}.kqfqh{font-size:14px!important;padding-left:0!important;margin-top:4px}
.kqsent{display:flex;flex-direction:column;gap:2px;background:#e8f7e0;border:3px solid #3d8b3d;border-radius:14px;padding:10px 12px;font-size:14px;color:#2f4a1e}.kqsent>b{font-size:18px;color:#2f6b2f}
.kqnew{font-style:normal;background:#e8553c;color:#fff;border-radius:999px;padding:1px 7px;font-size:11px}
.kqgok{margin-top:8px;background:#e8f7e0;border:2px solid #3d8b3d;border-radius:10px;padding:5px 8px;font-size:13px;font-weight:700;color:#2f6b2f}
.kqpush{background:#fffbe0;border:3px solid #f0b400;margin:0 0 12px;box-shadow:0 3px 0 #d39b00}.kqpush .kqpt{font-size:19px;font-weight:800}.kqpush .btn-main{font-size:19px;padding:14px 10px}.kqpmini{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;box-shadow:none}.kqpmini .kqundo{margin:0}.kqpmini .kqpm{width:100%;margin:0}.kqpown{width:100%;margin-top:8px;font-size:13px}.kqpown summary{cursor:pointer;font-weight:700;color:#6a4a00}.kqpst{width:100%;border-collapse:collapse;margin:6px 0}.kqpst td{border-bottom:1px solid #eee3b0;padding:4px 6px}.kqplog{margin:4px 0 0;padding-left:18px;line-height:1.6}.kqpush.on{border:2px solid #3d8b3d;background:#f6fbf3}.kqpt{font-size:16px;margin-bottom:4px}.kqpush small{display:block;color:#5a6a4a;font-size:12px;line-height:1.6;margin-bottom:8px}.kqpm{font-size:13px;font-weight:700;color:#a86400;margin-bottom:8px}.kqpush .btn-main{width:100%}
.kqhwg{margin:4px 0 14px;padding:12px;border-radius:16px;background:#fffbea;border:3px solid #f2c230;box-shadow:0 2px 8px rgba(200,150,26,.15)}
.kqhwgh{font-size:20px;font-weight:800;margin-bottom:8px;color:#7a5200}.kqhwgh b{display:inline-block;min-width:26px;text-align:center;background:#e8553c;color:#fff;border-radius:999px;font-size:15px;padding:1px 8px;vertical-align:middle}
.kqgc{background:#fff;margin-bottom:8px}.kqgw{font-size:12px;color:#6a746a;margin-bottom:6px}
.kqgt{white-space:pre-wrap;font-size:16px;font-weight:700;line-height:1.7;max-height:20em;overflow:auto}
.kqgcnt{font-size:13px;margin-top:8px;color:#5a4200}.kqgcnt small{color:#8a6a00}
.kqgb{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.kqgb button{flex:1 1 140px;font-size:16px;padding:10px}.kqrec{border:2px solid #3d8b3d;background:#f6fbf3;color:#2f6b2f;border-radius:12px;font-weight:700}
.kqgn{display:block;font-size:12px;margin-top:4px}.kqg0{background:#fff}
.kqpi{display:flex;gap:8px;padding:4px 2px;font-size:14px}.kqpi small{display:block;color:#6a746a;font-size:11px}
#kqcheer{position:fixed;inset:0;background:rgba(40,40,10,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}#kqcheer[hidden]{display:none}
.kqchb{background:#fffef6;border-radius:22px;padding:16px;max-width:380px;width:100%;max-height:88vh;overflow-y:auto;text-align:center;border:3px solid #f2c230}
.kqchs{font-size:40px}.kqcht{font-size:21px;font-weight:800;color:#2f4a1e}.kqchx{display:inline-block;margin:6px 0;background:#3d8b3d;color:#fff;font-weight:800;border-radius:999px;padding:3px 14px}
.kqchl{text-align:left;margin-top:8px;display:flex;flex-direction:column;gap:8px}
.kqchh{display:flex;gap:10px;align-items:center;background:#f6fbf3;border-radius:14px;padding:8px}.kqchh.st{background:#eef7fb}
.kqchh canvas,.kqchh img{width:48px;height:56px;image-rendering:pixelated;flex:none}.kqchh b{display:block;font-size:12px;color:#4f6a2a}.kqchh div{font-size:14px;line-height:1.6}
.kqchst{font-size:22px;margin-right:4px;vertical-align:middle}.kqchn{font-size:12px;color:#6a746a;margin:8px 0 0}.kqchb .btn-main{margin-top:12px;width:100%}`;
document.head.appendChild(css);

const _r=render;render=function(){const r=_r.apply(this,arguments);
 try{if(isTr()&&tab==='guild'){tDraw();tLoad();setTimeout(pDraw,0);setTimeout(pDraw,400)}else if(isTr())tBadge();
  if(isG()){if(tab==='hero')gDraw();gBadge();gLoad();streakCheer();gymCheer()}}catch(e){console.warn('hw',e)}return r};
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;try{gymCheer()}catch(e){}try{if(isTr()&&tab==='guild')tLoad();if(isG())gLoad()}catch(e){}});
})();
