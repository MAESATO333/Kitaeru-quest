// ===== キタエル・クエスト v207：🤖 AI議事録＋タスクサポート（MITSUさん 2026-11-25）=====
// ■ Talkの女神（MITSUさんのアプリ）の「会議トーク」→ 🤖 AIが議事録とタスク（だれが・なにを・いつまでに）にする
// ■ 📋 タスクボード：みんなのタスクを見える化（期限切れ・もうすぐ・進行中・完了）
// ■ 🥕 お野菜十勇士がタスクの見守り役：スタッフルームのシフト・予約・予定から「やれたはずの時間」を計算して
//    進んでいなければ声かけ、進んだらほめてEXP、がんばりニュースでほかのトレーナーにも伝える。完了まで毎日
// ■ 💼 営業トーク練習：Talkの女神で練習した結果を受け取って EXP（自分で記録もできる）
// ■ EXP はトレーナー自身の冒険者（v117「💪 自分のトレーニング」）に入る → チーム対抗・番付にもつながる
// スタッフだけ（管理ページだけ・ゲスト画面には出さない）。Firestore（トレーナーと運営代表責任者だけ）：
//   kaigi/{id}   {title,date,who:[名前],text,sum,dec:[..],pts:[..],next,ai:bool,src,by,byUid,t}
//   ktasks/{id}  {mid,mtitle,who,what,due,st:'todo'|'doing'|'done',p,log:[{id,t,by,p,note,exp,to,k}],ch:{名前:t},hero,by,byUid,t,doneAt}
//   salesTalk/{id} {uid,name,date,min,score,theme,note,src:'talk'|'self',exp,t}
// Talkの女神からの受け取り口：/admin?talk=1#d=<encodeURIComponent(JSON)>（くわしくは window.KQ_KAIGI.spec）
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof ADMIN==='undefined'||!ADMIN)return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const now=()=>Date.now()+((S.dayShift||0)*864e5);
const dkey=t=>{const d=new Date(t);return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const today=()=>dkey(now());
const WD='日月火水木金土';
const dObj=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d)};
const addD=(k,n)=>{const d=dObj(k);d.setDate(d.getDate()+n);return dkey(d)};
const jpDay=k=>{if(!k)return '';const d=dObj(k);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
const dayDiff=(a,b)=>Math.round((dObj(b)-dObj(a))/864e5);
const toMin=s=>{if(!s)return null;const [h,m]=String(s).split(':').map(Number);return h*60+(m||0)};
const at=(k,hhmm)=>{const d=dObj(k);const x=toMin(hhmm)||0;d.setHours(Math.floor(x/60),x%60,0,0);return d.getTime()};
const hm=t=>{const d=new Date(t);return `${d.getHours()}:${P2(d.getMinutes())}`};
const fbOk=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>fbOk()&&AUTH.role==='trainer';
const isOwn=()=>isTr()&&!!AUTH.owner;
const db=()=>firebase.firestore();
const uid=()=>AUTH.user.uid;
const TNm=()=>{try{return TN()}catch(e){return ''}};
const nz=s=>String(s||'').replace(/[\s　]/g,'');
const same=(a,b)=>nz(a)===nz(b);
const say=t=>{try{toast(t)}catch(e){}};
const ALL=()=>(typeof TRAINERS!=='undefined'?TRAINERS:[]).slice();
const STAFF=()=>ALL().filter(t=>t!==(typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:''));
const HS=()=>typeof HEROES!=='undefined'?HEROES:[];
const hash=s=>{let h=0;String(s).split('').forEach(c=>h=(h*31+c.charCodeAt(0))>>>0);return h};
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsPut=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
// 名前のゆれ（「前田」「前田さん」「悟さん」）→ 登録されている名前に
function matchName(s){s=nz(s).replace(/(さん|くん|ちゃん|先生|様)$/,'');if(!s)return '';const L=ALL();
  let f=L.find(n=>same(n,s));if(f)return f;f=L.find(n=>nz(n).startsWith(s)||nz(n).endsWith(s));if(f)return f;f=L.find(n=>s.includes(nz(n).slice(0,2))&&nz(n).length>=2);return f||''}

// ---------- データ ----------
const D={at:0,busy:0,err:'',mt:[],tk:[],sales:[],shifts:[],bk:[]};
const X={sub:'board',who:'all',open:null,draft:null,showDone:false};
async function load(force){if(!isTr()||D.busy)return;if(!force&&Date.now()-D.at<40000)return;D.busy=1;D.err='';
  const td=today(),from=addD(td,-21),to=addD(td,21);
  const safe=async(f,l)=>{try{return await f()}catch(e){console.warn(l,e);D.err=D.err||`${l}：${e.code||e.message||e}`;return null}};
  const all=q=>q.get().then(s=>{const a=[];s.forEach(d=>a.push(Object.assign({id:d.id},d.data())));return a});
  await Promise.all([
    safe(async()=>{D.mt=(await all(db().collection('kaigi').where('date','>=',addD(td,-400)))).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.t-a.t))},'議事録'),
    safe(async()=>{D.tk=await all(db().collection('ktasks'))},'タスク'),
    safe(async()=>{D.sales=await all(db().collection('salesTalk').where('date','>=',addD(td,-60)))},'営業トーク練習'),
    safe(async()=>{D.shifts=await all(db().collection('shifts').where('date','>=',from).where('date','<=',to))},'シフト'),
    safe(async()=>{D.bk=(await all(db().collection('bookings').where('date','>=',from).where('date','<=',to))).filter(b=>!['tori','cxl','fu'].includes(b.st))},'トレーニング予約')
  ]);
  D.at=Date.now();D.busy=0;try{payPending()}catch(e){console.warn(e)}}

// ---------- 🥕 お野菜十勇士の見守り（スケジュールから「やれたはずの時間」を計算）----------
// その人のシフト（出勤・オンライン）の時間から、トレーニング・レッスンの予約と予定（ミーティングなど）をひいた「すきま時間」。
// 予定に「タスク：〜」と入れた時間は、そのタスクのための時間として数える。
function busyOf(name,k){const b=[];
  D.bk.filter(x=>x.date===k&&same(x.tr,name)).forEach(x=>{const s=toMin(x.time);if(s!=null)b.push([s,s+(+x.min||60)])});
  D.shifts.filter(x=>x.kind==='task'&&x.date===k&&same(x.name,name)&&!/^タスク/.test(x.text||'')).forEach(x=>{const s=toMin(x.s),e=toMin(x.e);if(s!=null&&e>s)b.push([s,e])});return b}
function gapsOf(name,k){const out=[];
  D.shifts.filter(x=>x.date===k&&same(x.name,name)&&(x.kind==='work'||x.kind==='online'||!x.kind)).forEach(sh=>{let segs=[[toMin(sh.s),toMin(sh.e)]];if(segs[0][0]==null||!(segs[0][1]>segs[0][0]))return;
    busyOf(name,k).forEach(([bs,be])=>{const n=[];segs.forEach(([s,e])=>{if(be<=s||bs>=e)n.push([s,e]);else{if(bs>s)n.push([s,bs]);if(be<e)n.push([be,e])}});segs=n});
    segs.forEach(g=>{if(g[1]-g[0]>=15)out.push(g)})});return out.sort((a,b)=>a[0]-b[0])}
function freeMin(name,fromT,toT){let m=0;if(toT<=fromT)return 0;let k=dkey(fromT);const kEnd=dkey(toT);let guard=0;
  while(k<=kEnd&&guard++<40){gapsOf(name,k).forEach(([s,e])=>{const a=Math.max(at(k,'0:00')+s*6e4,fromT),b=Math.min(at(k,'0:00')+e*6e4,toT);if(b>a)m+=(b-a)/6e4});k=addD(k,1)}return Math.round(m)}
function plannedOf(t){return D.shifts.filter(x=>x.kind==='task'&&same(x.name,t.who)&&(x.tid===t.id||(x.text||'').includes(String(t.what||'').slice(0,12))))}
function nextGap(name){const td=today(),n=new Date(now()),nm=n.getHours()*60+n.getMinutes();
  for(let i=0;i<7;i++){const k=addD(td,i);const g=gapsOf(name,k).map(([s,e])=>[i?s:Math.max(s,Math.ceil(nm/15)*15),e]).find(([s,e])=>e-s>=30);if(g)return {k,s:g[0],e:g[1]}}return null}
const mm=m=>`${Math.floor(m/60)}:${P2(m%60)}`;
const lastT=t=>{const L=(t.log||[]).filter(l=>l.k!=='help'&&l.k!=='nudge');return L.length?L[L.length-1].t:(t.t||now())};
const progToday=t=>(t.log||[]).some(l=>l.k!=='help'&&dkey(l.t)===today()&&l.p!=null);
function heroOf(t){const h=HS();if(!h.length)return {key:'carrot',name:'キャロット',color:'#f39a1e'};return h.find(x=>x.key===t.hero)||h[hash(t.id||t.what)%h.length]}
const TAIL={carrot:'いっしょに一歩ずつ！',piman:'ぼくが盾になって、じゃまな用事から守るよ！',onion:'玉ちゃんのまほうで、やる気アップ！',cabbage:'むりはしないでね。いつでもいやしてあげる。',daikon:'まっすぐ、どっしり、いこう！',tomato:'リコピンパワーで元気注入！',pumpkin:'ほっくり、じっくり、でも止まらずに！',broccoli:'将軍の命令だ！ 5分だけでも進めよ！',shoga:'しのびのように、すきま時間にサッと！',imo:'あまくて、ねばり強く！'};
const tail=h=>TAIL[h.key]||'応援してるよ！';
// 状態：done／late（期限切れ）／hurry（今日・明日まで）／nudge（やれた時間があったのに進んでいない）／praise（今日進んだ）／wait（予定がいっぱい）／new
function watch(t){const td=today();if(t.st==='done')return {k:'done'};const p=+t.p||0,lt=lastT(t),fm=freeMin(t.who,lt,now()),dd=t.due?dayDiff(td,t.due):null,ng=nextGap(t.who);
  const pl=plannedOf(t).filter(x=>x.date<=td&&at(x.date,x.e)<=now()&&at(x.date,x.s)>lt);
  let k='wait';if(progToday(t))k='praise';else if(dd!=null&&dd<0)k='late';else if(dd!=null&&dd<=1)k='hurry';else if(pl.length||fm>=60)k='nudge';else if(!(t.log||[]).length)k='new';
  return {k,p,fm,dd,ng,pl:pl.length}}
function heroSay(t,w){const h=heroOf(t),n=String(t.who||'').split(/[\s　]/)[0]||t.who,x=`「${t.what}」`,
  ng=w.ng?`${w.ng.k===today()?'今日':jpDay(w.ng.k)}の${mm(w.ng.s)}〜${mm(w.ng.e)}が空いてるよ。`:'';
  const M={
    praise:`${n}さん、今日${x}を進めたね！ すごい！ ミドリ村のみんなに伝えておいたよ。`,
    late:`${n}さん、${x}のしめきり（${jpDay(t.due)}）をすぎちゃった。だいじょうぶ、次の小さな一歩を決めよう。こまったら「🙋 手伝って」を押してね。`,
    hurry:`${n}さん、${x}のしめきりは${w.dd===0?'今日':'明日'}！ いま${w.p}%。${ng}いっしょにラストスパートだ！`,
    nudge:`${n}さん、${w.pl?`予定に入れた「タスク」の時間がすぎたけど`:`前に進めてから、すきま時間が約${Math.round(w.fm/60*10)/10}時間あったけど`}、${x}はまだ${w.p}%のまま。${ng}5分だけでも進めてみない？`,
    wait:`${n}さん、予定がいっぱいでおつかれさま。${ng||'空いた時間ができたら'}${x}を少し進めよう。`,
    new:`${n}さんに新しいタスク${x}！ まずは最初の一歩を決めよう。${ng}`,
    done:`${x}完了！ ${n}さん、おつかれさま！`};
  return {h,text:(M[w.k]||M.wait)+' '+tail(h)}}

// ---------- EXP（トレーナー自身の冒険者へ。v117 の trMember）----------
const XP={step:10,per10:5,done:50,early:30,help:15,cheerMax:0};
function expFor(t,p0,p1){let x=XP.step+Math.max(0,Math.round((p1-p0)/10))*XP.per10;if(p1>=100){x+=XP.done;if(!t.due||today()<=t.due)x+=XP.early}return Math.min(x,150)}
function giveExp(name,xp,text,stat){if(!xp)return;try{if(typeof trMember!=='function'||typeof gain!=='function')return;const m=trMember(name);gain(m,stat||'tec',xp,text);try{render()}catch(e){}}catch(e){console.warn('exp',e)}}
// 本人以外（運営代表責任者など）が記録した分は、本人がアプリを開いたときに本人の冒険者へ入る
function payPending(){const me0=TNm();if(!me0)return;const paid=lsGet('kq-ktpaid',{});let sum=0,n=0;
  D.tk.forEach(t=>(t.log||[]).forEach(l=>{if(l.exp&&l.to&&same(l.to,me0)&&!paid[l.id]&&l.by&&!same(l.by,me0)){paid[l.id]=1;sum+=l.exp;n++}}));
  if(sum){lsPut('kq-ktpaid',paid);giveExp(me0,sum,`🥕 タスクの進み ${n}件ぶん（タスクサポート）`)}}

// ---------- 🤖 AI（Firebase AI Logic ＋ Gemini 無料枠。meal.js と同じしくみ）----------
const AIV='12.19.0',AIM=['gemini-2.5-flash','gemini-flash-latest','gemini-2.0-flash'];let AIX=null;
async function aiModel(){if(AIX)return AIX;const [A,B]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-ai.js`)]);
  let cfg=null;try{cfg=firebase.app().options}catch(e){}if(!cfg)cfg=await fetch('/__/firebase/init.json').then(r=>r.json());
  const app=(A.getApps().find(a=>a.name==='kqai'))||A.initializeApp(cfg,'kqai');AIX={B,ai:B.getAI(app,{backend:new B.GoogleAIBackend()}),i:0};return AIX}
function aiPrompt(text,date,who){return `あなたはジム「333GYM」の会議の書記です。次の「会議トーク」（音声を文字にしたもの）から、議事録とタスクを作ってください。
今日は${date}（${WD[dObj(date).getDay()]}曜日）。スタッフの名前：${ALL().join('、')}。参加者：${(who||[]).join('、')||'不明'}。
ルール：
- 呼び方：加圧トレーニングとカパラバティは「トレーニング」、ヨガと食事セラピーは「レッスン」。
- 話していないことは作らない。ゲストの個人情報（病気・住所など）は書かない。
- タスクは「だれが（スタッフの名前、上の一覧の書き方で）」「なにを（具体的に、40字くらいまで）」「いつまでに（YYYY-MM-DD。言っていなければ、ふさわしい日を決めて dueGuess を true）」。担当がはっきりしないときは who を空に。
JSONだけを返す：{"title":"会議の名前","sum":"3〜5文の要約","dec":["決まったこと"],"pts":["話し合ったこと"],"next":"次の会議や宿題（なければ空）","tasks":[{"who":"名前","what":"やること","due":"YYYY-MM-DD","dueGuess":false}]}
--- 会議トーク ---
${String(text).slice(0,30000)}`}
async function aiMinutes(text,date,who){if(!fbOk())throw new Error('login');const key='kq-kgai-'+today();const n=+lsGet(key,0)||0;if(n>=20)throw new Error('AI議事録は1日20回までです');
  const A=await aiModel();let last=null;
  for(let i=A.i;i<AIM.length;i++){try{const mdl=A.B.getGenerativeModel(A.ai,{model:AIM[i],generationConfig:{responseMimeType:'application/json',temperature:0.2}});
    const r=await mdl.generateContent(aiPrompt(text,date,who));A.i=i;lsPut(key,n+1);const j=JSON.parse(r.response.text().replace(/^```(json)?|```$/g,'').trim());j.ai=true;return j}
    catch(e){last=e;if(!/not.?found|404|unsupported|is not supported/i.test(String(e&&e.message)))break}}
  throw last||new Error('ai')}
// AIが使えないときの「かんたん議事録」（ことばのルールで拾う）
function parseDue(s,base){const b=dObj(base);let m;
  if((m=s.match(/(\d{1,2})\s*[\/月]\s*(\d{1,2})/))){let y=b.getFullYear();const d=new Date(y,+m[1]-1,+m[2]);if(d<b&&(b-d)>60*864e5)d.setFullYear(y+1);return dkey(d)}
  if(/今日中|本日中|今日まで/.test(s))return base;if(/明日/.test(s))return addD(base,1);if(/明後日|あさって/.test(s))return addD(base,2);
  const wi=s.match(/(来週)?\s*([月火水木金土日])曜/);if(wi){const w='日月火水木金土'.indexOf(wi[2]);let d=(w-b.getDay()+7)%7||7;if(wi[1])d+=7;return addD(base,d)}
  if(/今週中|今週末|週末/.test(s))return addD(base,(6-b.getDay()+7)%7||7);if(/来週/.test(s))return addD(base,7);if(/今月中|月末/.test(s)){return dkey(new Date(b.getFullYear(),b.getMonth()+1,0))}
  return ''}
function simpleMinutes(text,date){const tasks=[],dec=[],pts=[],sm=[];
  const nameIn=s=>{for(const n of ALL()){const ns=String(n).split(/[\s　]/);const cand=ns.length>1?ns:[n,nz(n).slice(0,2)];if(cand.some(p=>p.length>=2&&s.includes(p)))return n}return ''};
  String(text).split(/\n/).forEach(raw=>{let sp='',body=raw.trim();const m=body.match(/^([^：:「」\s]{1,12})[：:]\s*(.*)$/);if(m){sp=matchName(m[1]);body=m[2]}
    body.split(/[。！？!?]/).map(x=>x.trim()).filter(x=>x.length>3).forEach(s=>{
      const c=s.replace(/^(じゃあ|では|それでは|えー|あの|はい)[、,]?\s*/,'');if(c.length<8)return;
      if(/までに|お願い|担当|やります|やっておき|対応|準備して|作って|確認して|確認しておき|進めて|送って|連絡して|しておきます/.test(c)){let who=nameIn(c);if(!who&&/(私|わたし|僕|ぼく|俺)|します|しておきます|やります/.test(c))who=sp;const due=parseDue(c,date);tasks.push({who,what:c.slice(0,60),due:due||addD(date,7),dueGuess:!due})}
      else if(/決定|決まり|決めました|にしましょう|でいきましょう|にします/.test(c))dec.push(c.slice(0,80));
      else{if(sm.length<3)sm.push(c);if(pts.length<8)pts.push(c.slice(0,80))}})});
  return {title:'',sum:sm.concat(dec).slice(0,4).join('。').slice(0,240),dec:dec.slice(0,10),pts,next:'',tasks:tasks.slice(0,20),ai:false}}

// ---------- 見た目 ----------
const st=document.createElement('style');st.textContent=`
.kkgo{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;border:3px solid #2f8f5b;background:linear-gradient(135deg,#e9fbef,#fffbe6);border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;color:#1d4a30;box-shadow:0 3px 0 #1f6a40}
.kkgo canvas{width:54px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;flex:0 0 54px}.kkgo span{flex:1;display:grid;min-width:0}.kkgo b{font-size:17px}.kkgo small{font-size:12px;color:#4d6a58;line-height:1.5}.kkgo i{font-style:normal;font-size:26px;color:#2f8f5b}
.kkgo em{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 8px;font-size:12px;font-weight:900;margin-left:4px}.kkgo em.g{background:#2f8f5b}
.kk h2{color:#1f6a40}.kk .kstabs button{border-color:#2f8f5b;color:#1f6a40}.kk .kstabs button.on{background:#2f8f5b;color:#fff}.kk .ksc{border-color:#cfe9d8;box-shadow:0 2px 0 #b6d9c2}.kk .ksc h3{color:#1f6a40}
.kkbig{display:block;width:100%;border:none;border-radius:16px;padding:14px 10px;font:inherit;font-weight:900;font-size:18px;color:#fff;cursor:pointer;background:linear-gradient(135deg,#2f8f5b,#8e44ad);box-shadow:0 4px 0 #1f4a35;margin:8px 0}.kkbig small{display:block;font-size:12px;font-weight:700;opacity:.9}.kkbig:disabled{opacity:.5}
.kktk{background:#fff;border:3px solid #d7ecdd;border-left-width:8px;border-radius:14px;padding:9px 10px;margin:0 0 8px}
.kktk.late{border-left-color:#e8452c;background:#fff7f4}.kktk.hurry{border-left-color:#f39a1e}.kktk.nudge{border-left-color:#f6c445}.kktk.praise{border-left-color:#3f9a3a}.kktk.done{border-left-color:#9aa;opacity:.8}.kktk.wait,.kktk.new{border-left-color:#2f8fb0}
.kktk .top{display:flex;gap:6px;align-items:flex-start}.kktk .top b{flex:1;font-size:15px;line-height:1.45;overflow-wrap:anywhere}.kktk .meta{font-size:12px;color:#5d6b55;margin:3px 0}
.kkwho{display:inline-block;background:#2f8f5b;color:#fff;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:900;white-space:nowrap}.kkwho.none{background:#aaa}
.kkdue{display:inline-block;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:800;background:#eef5ff;color:#24507a;white-space:nowrap}.kkdue.late{background:#e8452c;color:#fff}.kkdue.hurry{background:#f39a1e;color:#fff}
.kkbar{height:12px;background:#e8efe6;border-radius:999px;overflow:hidden;margin:5px 0}.kkbar i{display:block;height:100%;background:linear-gradient(90deg,#8cc63f,#f6c445)}
.kkhero{display:flex;gap:8px;align-items:flex-start;background:#fbfff3;border:2px dashed #cfe3a8;border-radius:12px;padding:6px 8px;margin:6px 0}.kkhero canvas{width:44px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;flex:0 0 44px}.kkhero p{margin:0;font-size:13px;line-height:1.6;color:#2b3a20}.kkhero p b{color:#1f6a40}
.kkbtns{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}.kkbtns button{border:2px solid #2f8f5b;background:#fff;color:#1f6a40;border-radius:999px;padding:5px 10px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer}.kkbtns button.on{background:#2f8f5b;color:#fff}.kkbtns button.r{border-color:#e8452c;color:#a8321c}
.kkgrp{font-weight:900;font-size:14px;margin:12px 2px 6px;color:#1f4a35}
.kknews{display:grid;gap:5px}.kknews div{background:#fffdf0;border-left:5px solid #f6c445;border-radius:10px;padding:6px 9px;font-size:13px;line-height:1.55}.kknews small{color:#7a8460}
.kkrow{display:grid;grid-template-columns:1fr;gap:5px;background:#f7fbf6;border:2px solid #d7ecdd;border-radius:12px;padding:8px;margin-bottom:6px}.kkrow .r2{display:grid;grid-template-columns:1fr 1fr auto;gap:5px;align-items:end}
.kkrow input,.kkrow select,.kkrow textarea{font:inherit;font-size:14.5px;border:2px solid #cfe3d6;border-radius:9px;padding:6px 8px;background:#fff;min-width:0}
.kkchips{display:flex;flex-wrap:wrap;gap:4px}.kkchips button{border:2px solid #2f8f5b;background:#fff;color:#1f6a40;border-radius:999px;padding:3px 9px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer}.kkchips button.on{background:#2f8f5b;color:#fff}
.kkmin{white-space:pre-wrap;font-size:13.5px;line-height:1.7}.kkmin ul{margin:3px 0 6px;padding-left:20px}
.kkrank{list-style:none;margin:0;padding:0;display:grid;gap:4px}.kkrank li{display:flex;gap:8px;align-items:center;background:#f7fbf6;border-radius:10px;padding:5px 9px;font-size:13.5px}.kkrank li b{flex:1}.kkrank li i{font-style:normal;font-weight:900;color:#1f6a40}
@media print{body.kkprint>*:not(.kqov){display:none!important}body.kkprint .kqov{position:static;background:none;padding:0}body.kkprint .kqbox{max-height:none;overflow:visible;box-shadow:none;border:none}body.kkprint .kqbox .x,body.kkprint .noprint{display:none!important}}
`;document.head.appendChild(st);
function ov(html,cls){const o=document.createElement('div');o.className='kqov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=`<div class="kqbox ${cls||''}" style="text-align:left"><button type="button" class="x" aria-label="閉じる">✕</button>${html}</div>`;document.body.appendChild(o);o.querySelector('.x').onclick=()=>o.remove();return o}
const heroCv=(k,w)=>`<canvas data-hero="${E(k)}" style="width:${w||44}px;height:auto;aspect-ratio:27/22;image-rendering:pixelated" aria-hidden="true"></canvas>`;
const dueChip=(t,w)=>!t.due?'':`<span class="kkdue ${t.st!=='done'&&w&&w.dd!=null?(w.dd<0?'late':w.dd<=1?'hurry':''):''}">📅 ${jpDay(t.due)}まで${t.st!=='done'&&w&&w.dd!=null?(w.dd<0?`（${-w.dd}日すぎ）`:w.dd===0?'（今日）':w.dd===1?'（明日）':`（あと${w.dd}日）`):''}</span>`;
const canEdit=t=>isOwn()||same(t.who,TNm())||t.byUid===(fbOk()&&uid());

// ---------- 📋 タスクボード ----------
function taskCard(t){const w=watch(t),hs=t.st==='done'?null:heroSay(t,w),me0=TNm(),mine=same(t.who,me0),ch=Object.keys(t.ch||{}),iCh=!!(t.ch||{})[me0];
  const lg=(t.log||[]).slice(-3).reverse();
  return `<div class="kktk ${w.k}" id="kt-${E(t.id)}"><div class="top"><span class="kkwho ${t.who?'':'none'}">${E(t.who||'担当未定')}</span><b>${E(t.what)}</b></div>
   <div class="meta">${dueChip(t,w)} ${t.mtitle?`<span>📝 ${E(t.mtitle)}</span>`:''}</div>
   <div class="kkbar" role="progressbar" aria-valuenow="${+t.p||0}" aria-valuemin="0" aria-valuemax="100" aria-label="進み具合"><i style="width:${+t.p||0}%"></i></div><div class="meta"><b>${+t.p||0}%</b>${t.st==='done'?`　✅ ${t.doneAt?jpDay(dkey(t.doneAt)):''}完了`:''}${ch.length?`　👏 ${ch.length}人が応援中`:''}</div>
   ${hs?`<div class="kkhero">${heroCv(hs.h.key)}<p><b>${E(hs.h.name)}</b>：${E(hs.text)}</p></div>`:''}
   ${lg.length?`<ul class="ksl">${lg.map(l=>`<li><b>${E(hm(l.t))}</b><span>${l.k==='help'?'🙋 ':l.k==='done'?'✅ ':'📈 '}${E(l.by||'')}${l.p!=null&&l.k!=='help'?` → ${l.p}%`:''}${l.note?`：${E(l.note)}`:''}${l.exp?` <small>+${l.exp}EXP</small>`:''}<br><small>${E(jpDay(dkey(l.t)))}</small></span></li>`).join('')}</ul>`:''}
   <div class="kkbtns">${t.st!=='done'&&(mine||isOwn())?`<button type="button" class="on" data-kp="${E(t.id)}">📈 進んだ！</button><button type="button" data-kdone="${E(t.id)}">✅ 完了</button><button type="button" data-kplan="${E(t.id)}">📅 やる時間を予定に入れる</button>`:''}
    ${t.st!=='done'&&mine?`<button type="button" data-khelpme="${E(t.id)}">🙋 手伝って</button>`:''}
    ${!mine?`<button type="button" class="${iCh?'on':''}" data-kch="${E(t.id)}" aria-pressed="${iCh}">👏 応援${ch.length?' '+ch.length:''}</button>${t.st!=='done'?`<button type="button" data-khelp="${E(t.id)}">🤝 手伝う</button>`:''}`:''}
    ${canEdit(t)?`<button type="button" data-ked="${E(t.id)}">✏ なおす</button>`:''}${isOwn()||t.byUid===uid()?`<button type="button" class="r" data-kdel="${E(t.id)}">🗑</button>`:''}</div></div>`}
function news(){const L=[];D.tk.forEach(t=>(t.log||[]).forEach(l=>{if(l.k!=='help'&&l.k!=='nudge'&&now()-l.t<7*864e5)L.push({t,l})}));L.sort((a,b)=>b.l.t-a.l.t);return L}
function weekExp(){const k0=addD(today(),-((new Date(now()).getDay()+6)%7)),m={};D.tk.forEach(t=>(t.log||[]).forEach(l=>{if(l.exp&&l.to&&dkey(l.t)>=k0)m[l.to]=(m[l.to]||0)+l.exp}));return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function vBoard(){const me0=TNm(),who=X.who,td=today();
  const L=D.tk.filter(t=>who==='all'||(who==='me'?same(t.who,me0):same(t.who,who)));
  const open=L.filter(t=>t.st!=='done').map(t=>({t,w:watch(t)})).sort((a,b)=>(a.t.due||'9999').localeCompare(b.t.due||'9999'));
  const G=[['late','⚠ しめきりをすぎたタスク'],['hurry','🔥 今日・明日まで'],['nudge','🥕 十勇士が声をかけています'],['praise','🌟 今日進んだ！'],['other','🟢 進行中・これから']];
  const grp=k=>open.filter(x=>k==='other'?!['late','hurry','nudge','praise'].includes(x.w.k):x.w.k===k);
  const done=L.filter(t=>t.st==='done').sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const nw=news().slice(0,8),wx=weekExp();
  const names=[...new Set(D.tk.map(t=>t.who).filter(Boolean))];
  return `<button type="button" class="kkbig" data-kgo="talk">🤖 AI議事録＋タスクサポート<small>Talkの女神の「会議トーク」を貼りつけると、議事録とタスク（だれが・なにを・いつまでに）になります</small></button>
   <div class="ksbar" role="group" aria-label="だれのタスク"><button type="button" class="${who==='all'?'on':''}" data-kwho="all">みんな</button><button type="button" class="${who==='me'?'on':''}" data-kwho="me">わたし</button>${names.filter(n=>!same(n,me0)).map(n=>`<button type="button" class="${who===n?'on':''}" data-kwho="${E(n)}">${E(n)}</button>`).join('')}<button type="button" data-kact="add">＋ タスクを足す</button></div>
   <div class="ksnums"><div><b>${open.length}</b>すすめ中</div><div><b style="color:#e8452c">${grp('late').length}</b>期限切れ</div><div><b style="color:#3f7d20">${done.filter(t=>t.doneAt&&dkey(t.doneAt)>=addD(td,-30)).length}</b>30日の完了</div></div>
   ${open.length?G.map(([k,l])=>{const a=grp(k);return a.length?`<div class="kkgrp">${l}（${a.length}）</div>${a.map(x=>taskCard(x.t)).join('')}`:''}).join(''):`<div class="ksc">まだタスクはありません。上の「🤖 AI議事録＋タスクサポート」から作れます。</div>`}
   <div class="kkgrp"><button type="button" class="ksbtn w sm" data-kact="done" aria-expanded="${X.showDone}">✅ 完了したタスク（${done.length}）${X.showDone?'をとじる':'を見る'}</button></div>${X.showDone?done.slice(0,40).map(taskCard).join(''):''}
   <div class="ksc"><h3>🌟 がんばりニュース（7日間）</h3>${nw.length?`<div class="kknews">${nw.map(({t,l})=>`<div>${l.k==='done'?'✅':'📈'} <b>${E(l.to||t.who)}さん</b>が「${E(t.what)}」を${l.k==='done'?'完了！':`${l.p}%まで進めました`}${l.note?`<br>「${E(l.note)}」`:''}<br><small>${jpDay(dkey(l.t))} ${hm(l.t)}${l.exp?`　+${l.exp}EXP`:''}</small></div>`).join('')}</div>`:'<div class="ksnote" style="margin:0">まだありません。タスクが進むと、ここでみんなに伝わります。</div>'}</div>
   <div class="ksc"><h3>🏆 今週のタスクEXP</h3>${wx.length?`<ol class="kkrank">${wx.map(([n,x],i)=>`<li>${['🥇','🥈','🥉'][i]||'・'} <b>${E(n)}</b><i>${x} EXP</i></li>`).join('')}</ol>`:'<div class="ksnote" style="margin:0">今週はまだありません。</div>'}</div>
   <div class="ksnote">🥕 お野菜十勇士がタスクの見守り役です。スタッフルームのシフトから、トレーニング・レッスンの予約や予定（ミーティングなど）をひいた「すきま時間」を毎日計算して、進んでいなければ声をかけます。「📅 やる時間を予定に入れる」で、全体スケジュールに「タスク：〜」の時間を入れておくと、その時間のあとに確認します。<br>EXP：進んだ！＝10EXP＋10%ごとに5EXP、完了＝＋50EXP、しめきりまでに完了＝さらに＋30EXP、手伝った人＝15EXP。EXPは「💪 自分のトレーニング」の冒険者に入り、チーム対抗にもつながります。</div>`}

// ---------- 🎙 会議トーク → 議事録 ----------
function vTalk(){const d=X.draft||(X.draft={title:'',date:today(),who:[],text:'',res:null});
  if(d.res)return vResult(d);
  return `<div class="ksc"><h3>🎙 会議トークを入れる</h3><div class="ksf">
    <label>会議の名前<input id="kkti" maxlength="60" value="${E(d.title)}" placeholder="例：朝ミーティング／営業会議"></label>
    <label>日付<input id="kkd" type="date" value="${E(d.date)}"></label>
    <div><div style="font-size:13px;font-weight:800;color:#3c2350;margin-bottom:3px">参加した人</div><div class="kkchips" role="group" aria-label="参加した人">${ALL().map(n=>`<button type="button" class="${d.who.includes(n)?'on':''}" aria-pressed="${d.who.includes(n)}" data-kwh="${E(n)}">${E(n)}</button>`).join('')}<button type="button" data-kwh="__all">全員</button></div></div>
    <label>会議トーク（Talkの女神の文字をそのまま貼りつけ）<textarea id="kktx" rows="10" maxlength="60000" placeholder="例：川満：じゃあ12月のイベントのチラシは、佐々木さん、金曜までにお願いできますか？&#10;佐々木：はい、やります。">${E(d.text)}</textarea></label>
    <div class="kkbtns"><button type="button" data-kact="paste">📋 コピーした文字を貼りつける</button><label class="ksbtn w sm" style="display:inline-flex;align-items:center;cursor:pointer">📄 文字ファイル（.txt）<input id="kkfile" type="file" accept=".txt,.md,.csv,.vtt,.srt,text/*" style="display:none"></label></div>
  </div>
  <button type="button" class="kkbig" data-kact="ai">🤖 AI議事録＋タスクサポート<small>議事録（要約・決まったこと・話し合ったこと）と、タスク（だれが・なにを・いつまでに）を作ります</small></button>
  <div class="ksnote">Talkの女神からは「キタエル・クエストに送る」で、ここに自動で入ります（そのしくみはMITSUさんのTalkの女神側に入れます）。AIが使えないときは、ことばのルールで「かんたん議事録」を作ります。できあがりは保存の前に、ぜんぶなおせます。</div></div>`}
function vResult(d){const r=d.res;const opt=sel=>`<option value="">（担当未定）</option>`+ALL().map(n=>`<option ${same(n,sel)?'selected':''}>${E(n)}</option>`).join('');
  return `<div class="ksc"><h3>📝 議事録（${r.ai?'🤖 AIが作成':'かんたん議事録'}）</h3>${r.ai?'':'<div class="ksmsg">AIが使えなかったので、ことばのルールで作りました。タスクの担当・期限をたしかめてください。</div>'}<div class="ksf">
   <label>会議の名前<input id="kr-ti" maxlength="60" value="${E(d.title||r.title||'')}"></label>
   <label>要約<textarea id="kr-sum" rows="4" maxlength="1200">${E(r.sum||'')}</textarea></label>
   <label>決まったこと（1行に1つ）<textarea id="kr-dec" rows="4" maxlength="2000">${E((r.dec||[]).join('\n'))}</textarea></label>
   <label>話し合ったこと（1行に1つ）<textarea id="kr-pts" rows="4" maxlength="2000">${E((r.pts||[]).join('\n'))}</textarea></label>
   <label>次の会議・宿題<input id="kr-next" maxlength="200" value="${E(r.next||'')}"></label></div></div>
   <div class="ksc"><h3>✅ タスク（だれが・なにを・いつまでに）</h3>
   ${(r.tasks||[]).map((t,i)=>`<div class="kkrow" data-ri="${i}"><input data-f="what" maxlength="80" value="${E(t.what||'')}" aria-label="なにを"><div class="r2"><select data-f="who" aria-label="だれが">${opt(t.who)}</select><input data-f="due" type="date" value="${E(t.due||'')}" aria-label="いつまでに"><button type="button" class="ksbtn w sm" data-rdel="${i}" aria-label="このタスクを消す">✕</button></div>${t.dueGuess?'<small style="color:#a8321c">※しめきりは会議で言っていなかったので仮の日です</small>':''}</div>`).join('')||'<div class="ksnote">タスクは見つかりませんでした。</div>'}
   <button type="button" class="ksbtn w sm" data-kact="radd">＋ タスクを足す</button></div>
   <button type="button" class="kkbig" data-kact="save">💾 議事録を保存して、タスクボードへ</button>
   <div class="kkbtns"><button type="button" data-kact="redo">↩ 会議トークにもどる</button></div>`}
function readResult(){const d=X.draft,r=d.res,v=document.getElementById('view');if(!v||!r)return;const g=id=>{const e=v.querySelector('#'+id);return e?e.value:''};
  d.title=g('kr-ti').trim();r.sum=g('kr-sum').trim();r.dec=g('kr-dec').split('\n').map(s=>s.trim()).filter(Boolean);r.pts=g('kr-pts').split('\n').map(s=>s.trim()).filter(Boolean);r.next=g('kr-next').trim();
  v.querySelectorAll('[data-ri]').forEach(row=>{const t=r.tasks[+row.dataset.ri];if(!t)return;row.querySelectorAll('[data-f]').forEach(f=>{t[f.dataset.f]=f.value.trim()});if(t.dueGuess&&t.due)t.dueGuess=t.due!==t._d0})}
function readTalk(){const v=document.getElementById('view'),d=X.draft;if(!v||!d||d.res)return;const g=id=>{const e=v.querySelector('#'+id);return e?e.value:null};
  if(g('kkti')!=null)d.title=g('kkti');if(g('kkd'))d.date=g('kkd');if(g('kktx')!=null)d.text=g('kktx')}
async function runAI(btn){readTalk();const d=X.draft;if(String(d.text||'').trim().length<10){alert('会議トークを貼りつけてね');return}
  btn.disabled=true;btn.innerHTML='🤖 AIが議事録を作っています…<small>30秒くらいかかることがあります</small>';let r=null;
  try{r=await aiMinutes(d.text,d.date,d.who)}catch(e){console.warn('AI',e);const m=String(e&&(e.code||e.message)||'');if(/1日20回/.test(m))say(m);r=simpleMinutes(d.text,d.date)}
  r.tasks=(r.tasks||[]).map(t=>({who:matchName(t.who)||'',what:String(t.what||'').slice(0,80),due:/^\d{4}-\d\d-\d\d$/.test(t.due||'')?t.due:addD(d.date,7),dueGuess:!!t.dueGuess||!/^\d{4}-\d\d-\d\d$/.test(t.due||'')})).filter(t=>t.what);
  r.tasks.forEach(t=>t._d0=t.due);if(!d.title&&r.title)d.title=r.title;d.res=r;draw()}
async function saveMinutes(btn){readResult();const d=X.draft,r=d.res;if(!d.title)d.title=`${jpDay(d.date)}の会議`;btn.disabled=true;
  try{const ref=db().collection('kaigi').doc();const tasks=r.tasks.filter(t=>t.what);
    await ref.set({title:d.title,date:d.date,who:d.who,text:String(d.text||'').slice(0,60000),sum:r.sum||'',dec:r.dec||[],pts:r.pts||[],next:r.next||'',ai:!!r.ai,src:d.src||'paste',n:tasks.length,by:TNm(),byUid:uid(),t:Date.now()});
    const hs=HS();for(const [i,t] of tasks.entries())await db().collection('ktasks').add({mid:ref.id,mtitle:d.title,who:t.who||'',what:t.what,due:t.due||'',st:'todo',p:0,log:[],ch:{},hero:hs.length?hs[(hash(ref.id)+i)%hs.length].key:'carrot',by:TNm(),byUid:uid(),t:Date.now()});
    X.draft=null;X.sub='board';X.who='all';await load(1);say(`💾 議事録を保存しました。タスク${tasks.length}件をお野菜十勇士が見守ります！`);draw();window.scrollTo(0,0)}
  catch(e){alert('保存できませんでした：'+(e.code||e.message||e));btn.disabled=false}}

// ---------- 📝 議事録 ----------
function vMin(){if(!D.mt.length)return `<div class="ksc">まだ議事録はありません。</div>`;
  return D.mt.map(m=>{const tk=D.tk.filter(t=>t.mid===m.id),dn=tk.filter(t=>t.st==='done').length;
   return `<div class="ksc"><h3>📝 ${E(m.title)}</h3><div class="meta" style="font-size:12.5px;color:#5d6b55">${jpDay(m.date)}　${m.ai?'🤖 AI議事録':'かんたん議事録'}　記録：${E(m.by||'')}${m.who&&m.who.length?`<br>参加：${E(m.who.join('、'))}`:''}</div>
    ${X.open===m.id?minBody(m,tk):`<div class="kkmin">${E((m.sum||'').slice(0,90))}${(m.sum||'').length>90?'…':''}</div>`}
    <div class="kkbar" aria-label="タスクの完了"><i style="width:${tk.length?Math.round(dn/tk.length*100):0}%"></i></div><small>タスク ${dn}/${tk.length} 完了</small>
    <div class="kkbtns"><button type="button" data-kopen="${E(m.id)}">${X.open===m.id?'▲ とじる':'▼ ぜんぶ読む'}</button><button type="button" data-kprint="${E(m.id)}">🖨 印刷・PDF</button>${isOwn()||m.byUid===uid()?`<button type="button" class="r" data-kmdel="${E(m.id)}">🗑</button>`:''}</div></div>`}).join('')}
function minBody(m,tk,pr){const ul=a=>a&&a.length?`<ul>${a.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'<div>—</div>';
  return `<div class="kkmin"><b>■ 要約</b><div>${E(m.sum||'—')}</div><b>■ 決まったこと</b>${ul(m.dec)}<b>■ 話し合ったこと</b>${ul(m.pts)}${m.next?`<b>■ 次の会議・宿題</b><div>${E(m.next)}</div>`:''}
   <b>■ タスク</b>${tk.length?`<ul>${tk.map(t=>`<li>${t.st==='done'?'✅':'⬜'} ${E(t.who||'担当未定')}：${E(t.what)}（${t.due?jpDay(t.due)+'まで':'期限なし'}）${t.st!=='done'?` ${+t.p||0}%`:''}</li>`).join('')}</ul>`:'<div>—</div>'}
   ${pr?'':`<details><summary>🎙 会議トーク（もとの文字）</summary><div style="font-size:12.5px;color:#444;max-height:300px;overflow:auto">${E(m.text||'')}</div></details>`}</div>`}
function printMin(id){const m=D.mt.find(x=>x.id===id);if(!m)return;const o=ov(`<h2 style="margin:0 0 4px">議事録　${E(m.title)}</h2><div style="font-size:13px;margin-bottom:8px">${jpDay(m.date)}　参加：${E((m.who||[]).join('、')||'—')}　記録：${E(m.by||'')}</div>${minBody(m,D.tk.filter(t=>t.mid===id),1)}<div class="row noprint"><button type="button" class="on" data-p>🖨 印刷する（PDFにも保存できます）</button></div>`);
  o.querySelector('[data-p]').onclick=()=>{document.body.classList.add('kkprint');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('kkprint'),500)},50)}}

// ---------- 💼 営業トーク練習 ----------
const SXP_DAY=100;
function salesExp(min,score){let x=Math.min(30,Math.max(5,Math.round(+min||0)));const s=+score;if(s>=80)x+=20;else if(s>=60)x+=10;return x}
function todaySalesExp(){return D.sales.filter(s=>s.uid===uid()&&s.date===today()).reduce((a,s)=>a+(+s.exp||0),0)}
async function addSales(r){const left=Math.max(0,SXP_DAY-todaySalesExp());const exp=Math.min(left,salesExp(r.min,r.score));
  const id=r.rid?`tg_${uid()}_${String(r.rid).replace(/[^\w-]/g,'').slice(0,40)}`:null;
  const doc={uid:uid(),name:TNm(),date:today(),min:Math.max(0,Math.min(240,+r.min||0)),score:r.score===''||r.score==null?null:Math.max(0,Math.min(100,+r.score)),theme:String(r.theme||'営業トーク').slice(0,60),note:String(r.note||'').slice(0,300),src:r.src||'self',exp,t:Date.now()};
  if(id){const ex=await db().doc('salesTalk/'+id).get();if(ex.exists){say('この練習はもう記録されています');return false}await db().doc('salesTalk/'+id).set(doc)}else await db().collection('salesTalk').add(doc);
  giveExp(TNm(),exp,`💼 営業トーク練習「${doc.theme}」${doc.min}分${doc.score!=null?` ${doc.score}点`:''}`,'grit');
  await load(1);say(exp?`💼 営業トーク練習を記録！ +${exp}EXP`:`💼 記録しました（今日の営業トークEXPは${SXP_DAY}まで）`);return true}
function vSales(){const me0=TNm(),td=today(),k0=addD(td,-((new Date(now()).getDay()+6)%7));const mine=D.sales.filter(s=>s.uid===uid()).sort((a,b)=>b.t-a.t);
  const wk={};D.sales.filter(s=>s.date>=k0).forEach(s=>{const n=s.name||'?';wk[n]=wk[n]||{m:0,n:0,x:0};wk[n].m+=+s.min||0;wk[n].n++;wk[n].x+=+s.exp||0});const rk=Object.entries(wk).sort((a,b)=>b[1].m-a[1].m);
  const h=HS()[hash(me0+td)%Math.max(1,HS().length)]||{key:'carrot',name:'キャロット'};
  return `<div class="ksc"><h3>💼 営業トーク練習</h3><div class="kkhero">${heroCv(h.key)}<p><b>${E(h.name)}</b>：${mine.some(s=>s.date===td)?`今日も練習したね！ 話す力は、使うほどきたえられるよ。`:`${E(me0)}さん、今日の営業トーク練習はまだだよ。Talkの女神で5分だけやってみよう！`} ${E(tail(h))}</p></div>
   <div class="ksnums"><div><b>${mine.filter(s=>s.date>=k0).length}</b>今週の回数</div><div><b>${mine.filter(s=>s.date>=k0).reduce((a,s)=>a+(+s.min||0),0)}</b>今週の分</div><div><b>${todaySalesExp()}</b>今日のEXP</div></div>
   <button type="button" class="ksbtn" data-kact="sadd">＋ 練習を記録する</button>
   <div class="ksnote">Talkの女神で練習すると、結果（時間・点数）がここに自動で入ります。EXP：1分＝1EXP（5〜30）、点数80点以上＋20・60点以上＋10。1日${SXP_DAY}EXPまで。EXPは「💪 自分のトレーニング」の冒険者（根性）に入ります。</div></div>
   <div class="ksc"><h3>🏆 今週の営業トーク番付（練習した分）</h3>${rk.length?`<ol class="kkrank">${rk.map(([n,v],i)=>`<li>${['🥇','🥈','🥉'][i]||'・'} <b>${E(n)}</b><small>${v.n}回</small><i>${v.m}分</i></li>`).join('')}</ol>`:'<div class="ksnote" style="margin:0">今週はまだだれも練習していません。一番のりをめざそう！</div>'}</div>
   <div class="ksc"><h3>📒 わたしの練習</h3>${mine.length?`<ul class="ksl">${mine.slice(0,30).map(s=>`<li><b>${E(jpDay(s.date))}</b><span>${s.src==='talk'?'🎙 Talkの女神 ':''}${E(s.theme)} ${s.min}分${s.score!=null?`　${s.score}点`:''}${s.note?`<br><small>${E(s.note)}</small>`:''}</span><small>+${s.exp}</small></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">まだありません。</div>'}</div>`}
function salesForm(pre){pre=pre||{};const o=ov(`<h3>💼 営業トーク練習を記録</h3>${pre.src==='talk'?'<div class="ksmsg" style="background:#eef9f0;border-color:#9fd3b0">🎙 Talkの女神から練習の結果がとどきました。たしかめて「記録する」を押してください。</div>':''}<div class="ksf">
  <label>テーマ<input id="sth" maxlength="60" value="${E(pre.theme||'')}" placeholder="例：体験のあとの入会クロージング"></label>
  <div class="row2"><label>練習した時間（分）<input id="smn" type="number" min="1" max="240" value="${E(pre.min||10)}"></label><label>点数（なくてもOK）<input id="ssc" type="number" min="0" max="100" value="${E(pre.score==null?'':pre.score)}"></label></div>
  <label>ふりかえり（なくてもOK）<textarea id="snt" rows="3" maxlength="300">${E(pre.note||'')}</textarea></label>
  <button type="button" class="ksbtn" id="sok">記録する</button></div>`);
  o.querySelector('#sok').onclick=async()=>{const b=o.querySelector('#sok');const min=+o.querySelector('#smn').value;if(!(min>0)){alert('時間を入れてね');return}b.disabled=true;
    try{if(await addSales({rid:pre.rid,src:pre.src,theme:o.querySelector('#sth').value.trim()||'営業トーク',min,score:o.querySelector('#ssc').value,note:o.querySelector('#snt').value.trim()}))o.remove();else b.disabled=false;X.sub='sales';draw()}
    catch(e){alert('記録できませんでした：'+(e.code||e.message||e));b.disabled=false}}}

// ---------- タスクの操作 ----------
const T=id=>D.tk.find(t=>t.id===id);
async function addLog(t,entry,patch){const l=Object.assign({id:rid(),t:Date.now(),by:TNm()},entry);const log=(t.log||[]).concat([l]).slice(-60);
  await db().doc('ktasks/'+t.id).update(Object.assign({log},patch||{}));Object.assign(t,{log},patch||{});return l}
function progForm(t,done){const p0=+t.p||0,o=ov(`<h3>${done?'✅ 完了！':'📈 進んだ！'}</h3><div style="font-size:14px;margin-bottom:6px"><b>${E(t.what)}</b></div><div class="ksf">
  ${done?'':`<label>どこまで進んだ？ <b id="kpv">${Math.min(100,p0+20)}%</b><input id="kpp" type="range" min="${p0}" max="100" step="10" value="${Math.min(100,p0+20)}"></label>`}
  <label>やったこと（なくてもOK・みんなに伝わります）<input id="kpn" maxlength="120" placeholder="例：チラシの下書きを作った"></label>
  <button type="button" class="ksbtn g" id="kpok">${done?'完了にする':'記録する'}</button></div>`);
  const r=o.querySelector('#kpp');if(r)r.oninput=()=>o.querySelector('#kpv').textContent=r.value+'%';
  o.querySelector('#kpok').onclick=async()=>{const b=o.querySelector('#kpok');b.disabled=true;const p1=done?100:+r.value,note=o.querySelector('#kpn').value.trim();if(!done&&p1<=p0&&!note){alert('進んだところを入れてね');b.disabled=false;return}
    const exp=expFor(t,p0,p1),self=same(t.who,TNm());
    try{const l=await addLog(t,{p:p1,note,exp,to:t.who||TNm(),k:p1>=100?'done':'prog'},{p:p1,st:p1>=100?'done':'doing',doneAt:p1>=100?Date.now():null});
      if(self){const paid=lsGet('kq-ktpaid',{});paid[l.id]=1;lsPut('kq-ktpaid',paid);giveExp(TNm(),exp,`🥕 タスク「${t.what}」${p1>=100?'完了！':p1+'%'}`)}
      o.remove();celebrate(t,p1,exp,self);draw()}catch(e){alert('記録できませんでした：'+(e.code||e.message||e));b.disabled=false}}}
function celebrate(t,p,exp,self){const h=heroOf(t);const o=ov(`<div style="text-align:center">${heroCv(h.key,110)}<h3>${E(h.name)}より</h3><p style="font-size:15px;line-height:1.7">${p>=100?`🎉 「${E(t.what)}」完了！<br>${E(t.who)}さん、ほんとうにおつかれさま！`:`「${E(t.what)}」が${p}%まで進んだね！<br>その一歩が、いちばん大事！`}</p><p style="font-size:20px;font-weight:900;color:#1f6a40">+${exp} EXP${self?'':`（${E(t.who)}さんへ）`}</p><p style="font-size:12.5px;color:#666">がんばりニュースで、ほかのトレーナーにも伝えました 🌟</p><button type="button" class="ksbtn g" data-ok>やったね！</button></div>`);o.querySelector('[data-ok]').onclick=()=>o.remove()}
function editForm(t){const nw=!t,x=t||{who:TNm(),what:'',due:addD(today(),7)};const o=ov(`<h3>${nw?'＋ タスクを足す':'✏ タスクをなおす'}</h3><div class="ksf">
  <label>なにを<input id="kew" maxlength="80" value="${E(x.what)}"></label>
  <label>だれが<select id="keh"><option value="">（担当未定）</option>${ALL().map(n=>`<option ${same(n,x.who)?'selected':''}>${E(n)}</option>`).join('')}</select></label>
  <label>いつまでに<input id="ked" type="date" value="${E(x.due||'')}"></label>
  <button type="button" class="ksbtn" id="keok">保存する</button></div>`);
  o.querySelector('#keok').onclick=async()=>{const what=o.querySelector('#kew').value.trim(),who=o.querySelector('#keh').value,due=o.querySelector('#ked').value;if(!what){alert('なにをするか書いてね');return}const b=o.querySelector('#keok');b.disabled=true;
    try{if(nw){const hs=HS();await db().collection('ktasks').add({mid:'',mtitle:'',who,what,due,st:'todo',p:0,log:[],ch:{},hero:hs.length?hs[hash(what+Date.now())%hs.length].key:'carrot',by:TNm(),byUid:uid(),t:Date.now()})}
      else await db().doc('ktasks/'+t.id).update({what,who,due});o.remove();await load(1);draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e));b.disabled=false}}}
function planForm(t){const g=nextGap(t.who)||{k:today(),s:600,e:660};const o=ov(`<h3>📅 やる時間を予定に入れる</h3><div style="font-size:14px;margin-bottom:6px">${E(t.who)}さん：<b>${E(t.what)}</b></div><div class="ksf">
  <label>日付<input id="pld" type="date" value="${g.k}"></label><div class="row2"><label>開始<input id="pls" type="time" step="300" value="${P2(Math.floor(g.s/60))}:${P2(g.s%60)}"></label><label>終了<input id="ple" type="time" step="300" value="${P2(Math.floor(Math.min(g.e,g.s+30)/60))}:${P2(Math.min(g.e,g.s+30)%60)}"></label></div>
  <button type="button" class="ksbtn" id="plok">全体スケジュールに入れる</button><div class="ksnote" style="margin:0">十勇士が見つけたすきま時間を入れてあります。この時間がすぎたら、進んだか確認します。</div></div>`);
  o.querySelector('#plok').onclick=async()=>{const d=o.querySelector('#pld').value,s=o.querySelector('#pls').value,e=o.querySelector('#ple').value;if(!d||!s||!e||toMin(e)<=toMin(s)){alert('時間を確かめてね');return}const b=o.querySelector('#plok');b.disabled=true;
    try{await db().collection('shifts').add({name:t.who,date:d,s:s.replace(/^0/,''),e:e.replace(/^0/,''),kind:'task',text:`タスク：${String(t.what).slice(0,40)}`,tid:t.id,pl:'',by:TNm(),byUid:uid(),t:Date.now()});o.remove();await load(1);say('📅 全体スケジュールに入れました');draw()}
    catch(err){alert('入れられませんでした：'+(err.code||err.message||err)+(same(t.who,TNm())?'':'（ほかの人の予定は、本人か運営代表責任者だけが入れられます）'));b.disabled=false}}}

// ---------- 画面 ----------
function draw(){const y0=window.scrollY;try{draw0()}finally{if(tab==='kqkaigi'&&Math.abs(window.scrollY-y0)>2)window.scrollTo(0,y0)}}
function draw0(){if(tab!=='kqkaigi')return;const v=document.getElementById('view');if(!v)return;
  if(!isTr()){v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks kk"><h2>🤖 AI議事録＋タスクサポート</h2><div class="ksc">トレーナーのアカウントでログインすると使えます。</div></div>`;v.querySelector('#subback').onclick=back;return}
  const TB=[['board','📋 タスクボード'],['talk','🎙 会議トーク→議事録'],['min','📝 議事録'],['sales','💼 営業トーク練習']];
  const body=!D.at?'<div class="ksc">読みこみ中…</div>':X.sub==='talk'?vTalk():X.sub==='min'?vMin():X.sub==='sales'?vSales():vBoard();
  v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks kk"><h2>🤖 AI議事録＋タスクサポート</h2><div class="sub">会議トーク（Talkの女神）を議事録とタスクに。だれが・なにを・いつまでに を見える化して、お野菜十勇士が完了まで見守ります。</div>
   <div class="kstabs" role="tablist">${TB.map(([k,l])=>`<button type="button" role="tab" aria-selected="${X.sub===k}" data-ksub="${k}" class="${X.sub===k?'on':''}">${l}</button>`).join('')}</div>
   ${D.err?`<div class="ksmsg">一部を読みこめませんでした（${E(D.err)}）。Firestoreのルールを貼りかえると直ります。</div>`:''}${body}</div>`;
  v.querySelector('#subback').onclick=back;bind(v)}
function bind(v){const q=(s,f)=>v.querySelectorAll(s).forEach(f);
  q('[data-ksub]',b=>b.onclick=()=>{readTalk();X.sub=b.dataset.ksub;draw()});
  q('[data-kgo]',b=>b.onclick=()=>{X.sub=b.dataset.kgo;draw();window.scrollTo(0,0)});
  q('[data-kwho]',b=>b.onclick=()=>{X.who=b.dataset.kwho;draw()});
  q('[data-kwh]',b=>b.onclick=()=>{readTalk();const d=X.draft,n=b.dataset.kwh;if(n==='__all')d.who=d.who.length===ALL().length?[]:ALL();else d.who=d.who.includes(n)?d.who.filter(x=>x!==n):d.who.concat([n]);draw()});
  const f=v.querySelector('#kkfile');if(f)f.onchange=async()=>{const file=f.files&&f.files[0];if(!file)return;readTalk();try{X.draft.text=(X.draft.text?X.draft.text+'\n':'')+(await file.text());if(!X.draft.title)X.draft.title=file.name.replace(/\.\w+$/,'')}catch(e){alert('読みこめませんでした')}draw()};
  q('[data-kact]',b=>b.onclick=async()=>{const a=b.dataset.kact;
    if(a==='add')editForm();else if(a==='done'){X.showDone=!X.showDone;draw()}
    else if(a==='paste'){readTalk();try{const t=await navigator.clipboard.readText();if(t){X.draft.text=(X.draft.text?X.draft.text+'\n':'')+t;draw()}else alert('コピーした文字がありません')}catch(e){alert('貼りつけできませんでした。文字の入るところを長押しして「ペースト」してください')}}
    else if(a==='ai')runAI(b);else if(a==='save')saveMinutes(b);
    else if(a==='radd'){readResult();X.draft.res.tasks.push({who:'',what:'',due:addD(X.draft.date,7)});draw()}
    else if(a==='redo'){readResult();X.draft.res=null;draw()}
    else if(a==='sadd')salesForm()});
  q('[data-rdel]',b=>b.onclick=()=>{readResult();X.draft.res.tasks.splice(+b.dataset.rdel,1);draw()});
  q('[data-kp]',b=>b.onclick=()=>{const t=T(b.dataset.kp);if(t)progForm(t,false)});
  q('[data-kdone]',b=>b.onclick=()=>{const t=T(b.dataset.kdone);if(t)progForm(t,true)});
  q('[data-kplan]',b=>b.onclick=()=>{const t=T(b.dataset.kplan);if(t)planForm(t)});
  q('[data-ked]',b=>b.onclick=()=>{const t=T(b.dataset.ked);if(t)editForm(t)});
  q('[data-kdel]',b=>b.onclick=async()=>{const t=T(b.dataset.kdel);if(!t||!confirm(`「${t.what}」を消しますか？`))return;try{await db().doc('ktasks/'+t.id).delete();await load(1);draw()}catch(e){alert('消せませんでした：'+(e.code||e.message||e))}});
  q('[data-kch]',b=>b.onclick=async()=>{const t=T(b.dataset.kch);if(!t)return;const ch=Object.assign({},t.ch||{}),n=TNm();if(ch[n])delete ch[n];else ch[n]=Date.now();try{await db().doc('ktasks/'+t.id).update({ch});t.ch=ch;if(ch[n])say(`👏 ${t.who}さんに応援がとどきました`);draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  q('[data-khelpme]',b=>b.onclick=async()=>{const t=T(b.dataset.khelpme);if(!t)return;const note=prompt('どんなことを手伝ってほしい？（みんなに伝わります）','');if(note==null)return;try{await addLog(t,{k:'help',note:'手伝ってほしい：'+(note||'声をかけてください')});say('🙋 みんなに伝えました');draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  q('[data-khelp]',b=>b.onclick=async()=>{const t=T(b.dataset.khelp);if(!t)return;const note=prompt(`${t.who}さんのタスクで、なにを手伝った？（手伝った人に+${XP.help}EXP）`,'');if(!note)return;
    try{const l=await addLog(t,{k:'help',note:'手伝った：'+note,exp:XP.help,to:TNm()});const paid=lsGet('kq-ktpaid',{});paid[l.id]=1;lsPut('kq-ktpaid',paid);giveExp(TNm(),XP.help,`🤝 ${t.who}さんのタスクを手伝った`,'grit');say(`🤝 ありがとう！ +${XP.help}EXP`);draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  q('[data-kopen]',b=>b.onclick=()=>{X.open=X.open===b.dataset.kopen?null:b.dataset.kopen;draw()});
  q('[data-kprint]',b=>b.onclick=()=>printMin(b.dataset.kprint));
  q('[data-kmdel]',b=>b.onclick=async()=>{const m=D.mt.find(x=>x.id===b.dataset.kmdel);if(!m||!confirm(`議事録「${m.title}」を消しますか？（タスクは残ります）`))return;try{await db().doc('kaigi/'+m.id).delete();await load(1);draw()}catch(e){alert('消せませんでした：'+(e.code||e.message||e))}})}
function back(){tab='guild';render();window.scrollTo(0,0)}
function open(sub){if(sub)X.sub=sub;tab='kqkaigi';render();window.scrollTo(0,0);if(isTr())load(1).then(draw)}

// 管理タブとスタッフルームに入口（十勇士のひとこと＋わたしのタスク数）
function goBtn(id){const me0=TNm(),mine=D.tk.filter(t=>t.st!=='done'&&same(t.who,me0)).map(t=>({t,w:watch(t)}));
  const ord={late:0,hurry:1,nudge:2,new:3,wait:4,praise:5};mine.sort((a,b)=>(ord[a.w.k]??9)-(ord[b.w.k]??9));const top=mine[0],hs=top?heroSay(top.t,top.w):null;
  const late=mine.filter(x=>x.w.k==='late').length,nd=mine.filter(x=>['nudge','hurry'].includes(x.w.k)).length;
  const b=document.createElement('button');b.type='button';b.id=id;b.className='kkgo';
  b.innerHTML=`${heroCv(hs?hs.h.key:'broccoli',54)}<span><b>🤖 AI議事録＋タスクサポート${mine.length?`<em class="g">わたしのタスク${mine.length}</em>`:''}${late?`<em>期限切れ${late}</em>`:nd?`<em>声かけ${nd}</em>`:''}</b><small>${hs?E(hs.text.slice(0,70))+(hs.text.length>70?'…':''):'会議トーク（Talkの女神）→議事録＋タスク。だれが・いつまでに を見える化して、お野菜十勇士が見守ります'}</small></span><i>›</i>`;
  b.onclick=()=>open(null);return b}
function placeGo(){if(!isTr())return;const v=document.getElementById('view');if(!v)return;
  if(tab==='guild'&&!document.getElementById('kkgo')){const b=goBtn('kkgo');const s=document.getElementById('ksgo')||document.getElementById('kdgo');if(s&&s.parentNode===v)s.after(b);else v.insertBefore(b,v.firstChild)}
  if(tab==='kqstaff'&&!document.getElementById('kkgo2')){const h=v.querySelector('.ks .sub');if(h){const b=goBtn('kkgo2');h.after(b)}}}
// 毎日1回：わたしのタスクの声かけ（十勇士のポップアップ）／ほかのトレーナーのがんばりをお知らせ
function daily(){if(!isTr()||!D.at)return;const me0=TNm(),td=today();
  const key='kq-ktnudge';if(lsGet(key,'')!==td){const ord={late:0,hurry:1,nudge:2,new:3};const mine=D.tk.filter(t=>t.st!=='done'&&same(t.who,me0)).map(t=>({t,w:watch(t)})).filter(x=>x.w.k in ord).sort((a,b)=>ord[a.w.k]-ord[b.w.k]);
    if(mine.length){lsPut(key,td);const x=mine[0],hs=heroSay(x.t,x.w);const o=ov(`<div style="text-align:center">${heroCv(hs.h.key,110)}<h3>${E(hs.h.name)}より（タスクの見守り）</h3></div><p style="font-size:15px;line-height:1.75">${E(hs.text)}</p>${mine.length>1?`<p style="font-size:13px;color:#666">ほかにも声をかけたいタスクが${mine.length-1}つあります。</p>`:''}<div class="row"><button type="button" class="on" data-go>📋 タスクボードを見る</button></div>`);o.querySelector('[data-go]').onclick=()=>{o.remove();X.who='me';open('board')};return}}
  const seen=+lsGet('kq-ktseen',0)||0,nw=news().filter(x=>x.l.t>seen&&!same(x.l.by,me0));if(nw.length){lsPut('kq-ktseen',Math.max(...nw.map(x=>x.l.t)));const x=nw[0];say(`🌟 ${x.l.to||x.t.who}さんが「${String(x.t.what).slice(0,18)}」を${x.l.k==='done'?'完了！':x.l.p+'%まで進めました'}${nw.length>1?` ほか${nw.length-1}件`:''}`)}}

// ---------- Talkの女神から受け取る ----------
// 例）https://kitaeru-quest.web.app/admin?talk=1#d=<encodeURIComponent(JSON.stringify({...}))>
//  会議：{"type":"kaigi","title":"朝ミーティング","date":"2026-11-25","who":["川満由希夫"],"text":"…文字起こし…","id":"会議のID"}
//  営業トーク練習：{"type":"sales","theme":"入会クロージング","min":15,"score":82,"note":"…","id":"練習のID"}
const SPEC='https://kitaeru-quest.web.app/admin?talk=1#d=<encodeURIComponent(JSON)>  type: "kaigi"{title,date,who[],text,id} | "sales"{theme,min,score,note,id}';
function grabInbound(){try{const u=new URL(location.href);const qs=u.searchParams;if(!(qs.get('talk')||qs.get('kaigi')||qs.get('share')||qs.has('text')))return;
    let d=null;const h=new URLSearchParams(u.hash.slice(1)).get('d');if(h){try{d=JSON.parse(h)}catch(e){try{d=JSON.parse(decodeURIComponent(h))}catch(e2){}}}
    if(!d){const tx=qs.get('text')||'',ti=qs.get('title')||'';if(tx||ti||qs.get('type'))d={type:qs.get('type')||'kaigi',text:[tx,qs.get('url')||''].filter(Boolean).join('\n'),title:ti,min:qs.get('min'),score:qs.get('score'),theme:qs.get('theme'),id:qs.get('id')}}
    if(d){sessionStorage.setItem('kq-talkin',JSON.stringify(d))}else if(qs.get('kaigi'))sessionStorage.setItem('kq-talkin',JSON.stringify({type:'open'}));
    ['talk','kaigi','share','text','title','url','type','min','score','theme','id'].forEach(k=>qs.delete(k));history.replaceState(null,'',u.pathname+(qs.toString()?'?'+qs:''));tab='kqkaigi'}catch(e){console.warn('talk in',e)}}
let gotIn=false;
function useInbound(){let d=null;try{d=JSON.parse(sessionStorage.getItem('kq-talkin')||'null')}catch(e){}if(!d||!isTr())return;sessionStorage.removeItem('kq-talkin');gotIn=true;
  if(d.type==='sales'){X.sub='sales';open('sales');salesForm({src:'talk',rid:d.id,theme:d.theme||d.title,min:d.min,score:d.score,note:d.note});return}
  if(d.type==='open'){open(X.sub);return}
  X.draft={title:String(d.title||'').slice(0,60),date:/^\d{4}-\d\d-\d\d$/.test(d.date||'')?d.date:today(),who:(d.who||[]).map(matchName).filter(Boolean),text:String(d.text||''),src:'talk',res:null};
  open('talk');say('🎙 Talkの女神から会議トークがとどきました。「🤖 AI議事録＋タスクサポート」を押してください')}
grabInbound();

window.KQ_KAIGI={open,spec:SPEC,load:()=>load(1),tasks:()=>D.tk.slice(),watch:t=>watch(t),heroSay:t=>heroSay(t,watch(t)).text,
  myTasks:async()=>{await load();const me0=TNm(),L=D.tk.filter(t=>t.st!=='done'&&same(t.who,me0));return L.length?`${me0}さんのタスクは${L.length}つ。`+L.map(t=>`${t.what}、${t.due?jpDay(t.due)+'まで':'期限なし'}、${+t.p||0}パーセント`).join('。'):'今、すすめ中のタスクはありません。'}};

// ---------- つなぐ ----------
const _r=render;render=function(){if(tab==='kqkaigi'){const y0=window.scrollY;tab='photo';try{_r.apply(this,arguments)}catch(e){console.warn(e)}tab='kqkaigi';
   try{draw()}catch(e){console.warn(e)}if(Math.abs(window.scrollY-y0)>2)window.scrollTo(0,y0);if(isTr()&&!D.busy&&Date.now()-D.at>40000)load().then(()=>{if(tab==='kqkaigi')draw()});return}
  const r=_r.apply(this,arguments);try{placeGo()}catch(e){console.warn(e)}return r};
setInterval(()=>{if(isTr()&&!document.hidden&&!window.kqBusy&&!document.querySelector('.kqov'))load(1).then(()=>{if(tab==='kqkaigi'&&!document.querySelector('.kqov')&&!(X.sub==='talk'))draw();else{['kkgo','kkgo2'].forEach(i=>{const g=document.getElementById(i);if(g)g.remove()});placeGo()}})},120000);
setTimeout(()=>{if(isTr())load().then(()=>{['kkgo','kkgo2'].forEach(i=>{const g=document.getElementById(i);if(g)g.remove()});placeGo();if(sessionStorage.getItem('kq-talkin'))useInbound();else if(!gotIn&&tab!=='kqkaigi')daily();if(tab==='kqkaigi')draw()})},6000);
// ログインがおそいとき（受け取りを待つ）
let tries=0;const iv=setInterval(()=>{if(++tries>40){clearInterval(iv);return}if(isTr()&&sessionStorage.getItem('kq-talkin')){clearInterval(iv);load(1).then(useInbound)}},3000);
// スタッフルームはボタンを押すたびに描きなおすので、入口を見はって入れなおす
try{const vw=document.getElementById('view');if(vw)new MutationObserver(()=>{if(tab==='kqstaff'&&!document.getElementById('kkgo2'))try{placeGo()}catch(e){}}).observe(vw,{childList:true})}catch(e){}
render();
})();
