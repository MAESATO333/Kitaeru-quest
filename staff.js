// ===== キタエル・クエスト v203・v205：👔 スタッフルーム（勤怠管理 ＋ スケジュール ＋ モチベーション）MITSUさん 2026-11-24 =====
// ■ ⏰ 打刻：出勤・休憩・退勤（スタジオ／💻オンライン）。出勤と退勤のときに「気分チェック」（元気・やる気・ひとこと）
// ■ 📅 スケジュール：日・週・月。シフト（出勤・休み・研修）＋ トレーニング予約（担当のトレーニング・レッスン）を重ねて表示
// ■ 📊 勤怠：月ごとの出勤・退勤・休憩・勤務・残業・遅刻・トレーニング/レッスン時間。打刻のなおし（理由と履歴つき）。CSV（Excel）出力
// ■ 💖 げんき：スタッフLv・お野菜十勇士バッジ・今月の目標・🌳ありがとうの木（スタッフ同士でありがとうを送る）
// ■ 👑 元気レーダー（運営代表責任者だけ）：元気・やる気の下がり・休みなし・働きすぎ・ありがとう0 などを⚠でお知らせ＋1on1メモ
// Firestore：
//   work/{YYYY-MM-DD}_{uid} {uid,name,date,in,out,br:[{s,e}],brFix?,place:'studio'|'online',memo,ed:[{t,by,why,was}],t}  本人と運営代表責任者だけ
//   staffNow/{uid} {name,st:'in'|'brk'|'out',date,t,place}  トレーナーみんなが読める（いま誰がいるか）
//   shifts/{id} {name,date,s,e,kind:'work'|'off'|'study'|'online',memo,by,byUid,t}  トレーナーみんなが読める。書くのは本人か運営代表責任者
//   moti/{date}_{uid}_{in|out} {uid,name,date,ph,g,y,w,t}  本人と運営代表責任者だけ
//   sgoal/{YYYY-MM}_{uid} {uid,name,mon,items:[{x,done,dt}],t,cheer?}  本人と運営代表責任者だけ
//   thanks/{id} {from,fromUid,to,kind,text,date,t,pk:{名前:1}}  トレーナーみんなが読める
//   s1on1/{id} {name,date,text,next,t}  運営代表責任者だけ
// 声だけモード（読み上げ）からも使えるように window.KQ_STAFF に API を出す
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof ADMIN==='undefined'||!ADMIN)return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const dkey=t=>{const d=new Date(t);return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const today=()=>dkey(Date.now()+((S.dayShift||0)*864e5));
const now=()=>Date.now()+((S.dayShift||0)*864e5);
const hm=t=>{if(!t)return '';const d=new Date(t);return `${d.getHours()}:${P2(d.getMinutes())}`};
const WD='日月火水木金土';
const dObj=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const wdOf=k=>dObj(k).getDay();
const jpDay=k=>{const d=dObj(k);return `${d.getMonth()+1}月${d.getDate()}日（${WD[d.getDay()]}）`};
const addD=(k,n)=>{const d=dObj(k);d.setDate(d.getDate()+n);return dkey(d)};
const monOf=k=>k.slice(0,7);
const monDays=mon=>{const [y,m]=mon.split('-').map(Number);const n=new Date(y,m,0).getDate();return Array.from({length:n},(_,i)=>`${mon}-${P2(i+1)}`)};
const addMon=(mon,n)=>{const [y,m]=mon.split('-').map(Number);const d=new Date(y,m-1+n,1);return `${d.getFullYear()}-${P2(d.getMonth()+1)}`};
const isClosed=k=>{const w=wdOf(k);return w===2||w===3};// 火・水 定休日
const toMin=s=>{if(!s)return null;const [h,m]=String(s).split(':').map(Number);return h*60+(m||0)};
const fmtM=m=>{const s=String(Math.floor(m/60))+':'+P2(Math.round(m%60));return s};
const hrs=m=>(Math.round(m/6)/10).toFixed(1);// 分→時間（小数1けた）
const at=(k,hhmm)=>{const d=dObj(k);const x=toMin(hhmm);d.setHours(Math.floor(x/60),x%60,0,0);return d.getTime()};
const fbOk=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>fbOk()&&AUTH.role==='trainer';
const isOwn=()=>isTr()&&!!AUTH.owner;
const db=()=>firebase.firestore();
const uid=()=>AUTH.user.uid;
const TNm=()=>{try{return TN()}catch(e){return ''}};
const say=t=>{try{toast(t)}catch(e){}live(t)};
const live=t=>{let l=document.getElementById('kslive');if(!l){l=document.createElement('div');l.id='kslive';l.setAttribute('aria-live','polite');l.setAttribute('role','status');l.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden';document.body.appendChild(l)}l.textContent='';setTimeout(()=>l.textContent=t,30)};
const KIND=p=>window.kqKind?kqKind(p):(/YOGA|ヨガ|食事/.test(p||'')?'レッスン':'トレーニング');
const PK=p=>/(トレーニング|レッスン)$/.test(p||'')?(p||''):`${p||''}の${KIND(p)}`;
const ONL=n=>window.kqOnline?kqOnline(n):/オンライン|Zoom/i.test(n||'');
const STAFF=()=>(typeof TRAINERS!=='undefined'?TRAINERS:[]).filter(t=>t!==(typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:''));
const OWNER_NM=typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:'運営代表責任者';
const nz=s=>String(s||'').replace(/[\s　]/g,'');
const same=(a,b)=>nz(a)===nz(b);
const OT_DAY=8*60;// 1日8時間をこえたら残業
const LATE=5;// シフトの開始から5分すぎたら遅刻

// ---------- データ ----------
const GCAL_API='https://line-shireitou.goal0531.workers.dev/api/kq/cal/events';
const D={tasks:[],meets:[],at:0,busy:0,err:'',gThanks:[],bkMine:[],gs:[],body:[],skills:[],quest:[],cat:null,redeem:[],ideas:[],prof:[],cards:[],work:[],moti:[],goals:[],thanks:[],now:[],shifts:[],bk:[],gev:[],gevErr:'',one:[],allWork:[],allMoti:[],allGoals:[],rng:''};
const X={sub:'clock',view:'all',date:null,mon:null,who:null,ow:null,thF:'all',big:(()=>{try{return localStorage.getItem('kq-allbig')==='1'}catch(e){return false}})()};
async function load(force){if(!isTr()||D.busy)return;if(!force&&(kqFresh('staff')||Date.now()-D.at<45000))return;D.busy=1;D.err='';
  const td=today(),mon=X.mon||monOf(td),from=[addD(td,-45),mon+'-01',addMon(monOf(td),-1)+'-01',X.date?addD(X.date,-7):td].sort()[0],to=[monDays(mon).slice(-1)[0],addD(td,40),X.date?addD(X.date,7):td].sort().slice(-1)[0];
  const safe=async(f,l)=>{try{return await f()}catch(e){console.warn(l,e);D.err=D.err||`${l}：${e.code||e.message||e}`;return null}};
  const all=(q)=>q.get().then(s=>{const a=[];s.forEach(d=>a.push(Object.assign({id:d.id},d.data())));return a});
  const me=uid();
  await Promise.all([
   safe(async()=>{D.work=await all(db().collection('work').where('uid','==',me))},'勤怠'),
   safe(async()=>{D.moti=await all(db().collection('moti').where('uid','==',me))},'気分チェック'),
   safe(async()=>{D.goals=await all(db().collection('sgoal').where('uid','==',me))},'目標'),
   safe(async()=>{D.thanks=await all(db().collection('thanks').where('date','>=',addD(td,-400)))},'ありがとう'),
   safe(async()=>{D.now=await all(db().collection('staffNow'))},'いまのスタッフ'),
   safe(async()=>{D.shifts=await all(db().collection('shifts').where('date','>=',from).where('date','<=',to))},'シフト'),
   safe(async()=>{D.bkAll=await all(db().collection('bookings').where('date','>=',from).where('date','<=',to));D.bk=D.bkAll.filter(b=>!['tori','cxl'].includes(b.st))},'トレーニング予約'),
   // 📅 社員それぞれのGoogleカレンダーの予定（司令塔がトレーナーかを確かめてから返す。キタエルには保存しない。2026-11-27 MITSUさん）
   (async()=>{try{const c=X.date||td,r=await fetch(GCAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fb_token:await AUTH.user.getIdToken(),from:[addD(c,-14),monOf(td)+'-01'].sort()[0],to:addD(c,30)})});/* 2026-11-30 今月の1日から読む（まだ取り込んでいないGoogleカレンダーのトレーニングも、トレ数・成績・EXPに数えるため。70日以内） */const j=await r.json().catch(()=>({}));D.gev=j.ok&&Array.isArray(j.items)?j.items:[];D.gevErr=j.failed&&j.failed.length?j.failed.join('、'):''}catch(e){console.warn('Googleカレンダー',e);D.gev=[]}})(),
   // 🏅 活動（写真館・掲示板・blog）：番付は今月のみんなの分、スタッフLvは自分の全部（どちらも小さな記録だけ）
   safe(async()=>{D.actMon=await all(db().collection('sact').where('date','>=',monOf(td)+'-01'))},'活動の記録'),
   safe(async()=>{D.actMe=await all(db().collection('sact').where('uid','==',me))},'わたしの活動'),
   safe(async()=>{D.gThanks=await all(db().collection('gThanks').where('date','>=',addD(td,-400)))},'ゲストからのありがとう'),
   safe(async()=>{D.bkMine=(await all(db().collection('bookings').where('tr','==',TNm()))).filter(b=>!['tori','cxl'].includes(b.st))},'わたしの担当'),
   safe(async()=>{D.gs=await all(db().collection('guests'))},'担当ゲスト'),
   safe(async()=>{D.gname=await gMapAll()},'ゲストの名前あわせ'),
   safe(async()=>{D.body=await all(db().collection('body').where('d','>=',addD(td,-60)))},'からだ美人'),
   safe(async()=>{D.skills=await all(db().collection('skills'))},'スキルの木'),
   safe(async()=>{D.quest=await all(db().collection('squest'))},'クエスト'),
   safe(async()=>{const d=await db().doc('sreward/catalog').get();D.cat=d.exists?d.data():null},'ごほうび'),
   safe(async()=>{D.redeem=await all(isOwn()?db().collection('sredeem'):db().collection('sredeem').where('uid','==',me))},'ごほうび交換'),
   safe(async()=>{D.ideas=await all(db().collection('sidea'))},'提案ボックス'),
   safe(async()=>{D.prof=await all(db().collection('sprof'))},'記念日'),
   safe(async()=>{D.cards=await all(isOwn()?db().collection('scard'):db().collection('scard').where('uid','==',me))},'ふりかえりカード'),
   isOwn()?safe(async()=>{D.allWork=await all(db().collection('work').where('date','>=',from).where('date','<=',to))},'みんなの勤怠'):null,
   isOwn()?safe(async()=>{D.allMoti=await all(db().collection('moti').where('date','>=',addD(td,-60)))},'みんなの気分'):null,
   isOwn()?safe(async()=>{D.allGoals=await all(db().collection('sgoal').where('mon','==',monOf(td)))},'みんなの目標'):null,
   safe(async()=>{D.tasks=await all(db().collection('stask'))},'会議のタスク'),
   safe(async()=>{D.meets=(await all(db().collection('smeet').where('t','>=',Date.now()-180*864e5))).sort((a,b)=>b.t-a.t)},'議事録'),
   isOwn()?safe(async()=>{D.one=await all(db().collection('s1on1'))},'1on1メモ'):null
  ]);
  await xbaseEnsure();await trmSave();
  D.rng=from+'〜'+to;D.own=isOwn();D.at=Date.now();D.busy=0;kqMark('staff');/* 管理ページ上の「今日のスケジュール」を描き直す（bunya.js） */try{window.dispatchEvent(new Event('kq-staff'))}catch(e){}}

// ---------- 計算 ----------
const wid=(k,u)=>`${k}_${u||uid()}`;
const myWork=k=>D.work.find(w=>w.date===k);
function brMin(w,tNow){if(!w)return 0;if(w.brFix!=null)return +w.brFix||0;return (w.br||[]).reduce((a,b)=>a+Math.max(0,((b.e||(w.out?w.out:tNow||now()))-b.s)/6e4),0)}
function workMin(w,tNow){if(!w||!w.in)return 0;const end=w.out||(tNow||now());return Math.max(0,(end-w.in)/6e4-brMin(w,tNow))}
function stOf(w){if(!w||!w.in)return 'none';if(w.out)return 'out';const b=(w.br||[]).slice(-1)[0];return b&&!b.e?'brk':'in'}
const ST_L={none:['まだ出勤していません','#8a8f7a'],in:['出勤中','#3f7d20'],brk:['休憩中','#f39a1e'],out:['退勤しました','#2f6fb0']};
const shiftOf=(name,k)=>D.shifts.filter(s=>s.date===k&&same(s.name,name)&&s.kind!=='task').sort((a,b)=>(a.s||'').localeCompare(b.s||''));
const workShift=(name,k)=>shiftOf(name,k).find(s=>!/off/.test(s.kind||''));
const bkOf=(name,k)=>D.bk.filter(b=>b.date===k&&same(b.tr,name)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const bkDone=b=>b.st==='rai'||(b.st!=='fu'&&b.date<today()&&['kaku','gok'].includes(b.st));
function lateOf(w,name){if(!w||!w.in)return 0;const s=workShift(name,w.date);if(!s||!s.s)return 0;const d=(w.in-at(w.date,s.s))/6e4;return d>LATE?Math.round(d):0}
// 2026-12-04 MITSUさん（佐々木さんの勤怠「トレーニング・レッスン 0回・0%」）：勤怠のトレーニング・レッスンも、トレ数番付・📊 トレーナー成績と同じ数え方（trItems）にする。
//   予約（来館・遅刻・過ぎた本予約）＋ 予定表のトレーニングの予定（取り込んだGoogleカレンダーの予定）＋ まだ取り込んでいないGoogleカレンダーの予定（📅）。2重にしない・会議などは数えない・今日まで。
function sessMin(name,days){const set=new Set(days);let n=0,m=0,on=0;[...new Set(days.map(monOf))].forEach(mo=>{const {bk,tk}=trItems(name,mo);
  bk.forEach(b=>{if(!set.has(b.date))return;n++;m+=+b.min||60;if(ONL(b.studio))on++});tk.forEach(t=>{if(!set.has(t.date))return;n++;m+=tkMin(t);if(ONL(t.text))on++})});return {n,m,on}}
function monthSum(name,mon,works){const ds=monDays(mon),W=works.filter(w=>w.date&&w.date.startsWith(mon)&&w.in);
  let wm=0,ot=0,br=0,late=0,days=0,brShort=0;W.forEach(w=>{const m=workMin(w),b=brMin(w);wm+=m;br+=b;days++;if(m>OT_DAY)ot+=m-OT_DAY;if(lateOf(w,name))late++;if((m>8*60&&b<60)||(m>6*60&&b<45))brShort++});
  let plan=0;ds.forEach(k=>{const s=workShift(name,k);if(s&&s.s&&s.e)plan+=Math.max(0,toMin(s.e)-toMin(s.s))});
  const se=sessMin(name,ds);return {days,wm,ot,br,late,brShort,plan,se,rate:wm?Math.round(se.m/wm*100):0}}
function streak(works){const set=new Set(works.filter(w=>w.in).map(w=>w.date));let n=0,k=today();if(!set.has(k))k=addD(k,-1);while(set.has(k)){n++;k=addD(k,-1)}return n}

// ---------- 💖 スタッフLv・バッジ ----------
const LVT=[[1,'🌱','たね'],[3,'🌿','ふたば'],[6,'🍃','わかば'],[10,'🌳','しげみ'],[15,'🌻','はなさく'],[20,'🍅','みのり'],[30,'👑','ミドリ村の守り人']];
function expRaw(name,works,motis,goals){const tk=D.thanks;let x=0;const det=[];
  const wd=works.filter(w=>w.in).length;x+=wd*10;det.push(['⏰ 出勤',wd,'×10']);
  const mc=motis.length;x+=mc*5;det.push(['💖 気分チェック',mc,'×5']);
  const sentBy={};tk.filter(t=>same(t.from,name)).forEach(t=>{sentBy[t.date]=(sentBy[t.date]||0)+1});const sent=Object.values(sentBy).reduce((a,n)=>a+Math.min(3,n),0);x+=sent*5;det.push(['😊 ありがとうを送った',sent,'×5（1日3回まで）']);
  const got=tk.filter(t=>same(t.to,name)).length;x+=got*15;det.push(['🎁 ありがとうをもらった',got,'×15']);
  const gd=goals.reduce((a,g)=>a+(g.items||[]).filter(i=>i.done).length,0);x+=gd*30;det.push(['🎯 目標を達成',gd,'×30']);
  const ses=(same(name,TNm())?D.bkMine:D.bk).filter(b=>same(b.tr,name)&&bkDone(b)).length;x+=ses*10;det.push(['🏋 トレーニング・レッスン',ses,'×10']);
  {const L=same(name,TNm())?(D.actMe||[]):(D.actMon||[]).filter(z=>same(z.name,name)),c=actCount(L);Object.keys(ACT).forEach(k=>{x+=c[k]*ACT[k][2];det.push([ACT[k][0]+'（'+ACT[k][1]+'）',c[k],'×'+ACT[k][2]+'（1日'+ACT[k][3]+'回まで）'])})}
  const gt=D.gThanks.filter(t=>same(t.to,name)).length;x+=gt*20;det.push(['💌 ゲストからのありがとう',gt,'×20']);
  const gr=growthFor(name).length;x+=gr*10;det.push(['🌱 担当ゲストの成長（30日）',gr,'×10']);
  const sk=D.skills.find(z=>same(z.name,name));const sl=sk?Object.values(sk.lv||{}).reduce((a,n)=>a+(+n||0),0):0;x+=sl*50;det.push(['🌳 スキルの認定',sl,'×50']);
  const ia=D.ideas.filter(i=>same(i.from,name)&&i.st==='yes').length;x+=ia*30;det.push(['💡 提案が採用',ia,'×30']);
  const sw=D.shifts.filter(z=>same(z.swapBy||'',name)).length;x+=sw*30;det.push(['🔁 シフトを代わった',sw,'×30']);
  try{tkExp(name,det).forEach(([l,n,m,v])=>{x+=v;det.push([l,n,m])})}catch(e){}
  // 2026-11-30 佐々木美香トレーナー「スケジュールのトレーニング・自分のトレーニングがEXPに入らない」→ スタッフLvにも入れる（共通ルール6）
  {const p=profOf(name);const sn=Object.values((p&&p.trm)||{}).reduce((a,n)=>a+(+n||0),0);x+=sn*TR_XP;det.push(['🗓 スケジュールのトレーニング（予定・Googleカレンダー）',sn,'×'+TR_XP]);
   const mc=myTrCount(p);x+=mc*TR_XP;det.push(['💪 自分のトレーニング記録',mc,'×'+TR_XP+'（1日3回まで）'])}
  return {x,det}}
const profOf=name=>(D.prof||[]).find(z=>same(name,TNm())?z.id===uid():same(z.name,name));
// 自分のトレーニング記録（trsync.js が sprof/{uid}.my に入れる。どの端末で記録しても同じ数）。リセットより後・1日3回まで
function myTrCount(p){const r=window.kqTrResetCur&&kqTrResetCur(),t0=(r&&r.t)||0,per={};let c=0;((p&&p.my)||[]).forEach(z=>{if(!(z.t>t0)||!(z.x>0))return;const k=new Date(z.t+324e5).toISOString().slice(0,10);per[k]=(per[k]||0)+1;if(per[k]<=3)c++});return c}
// スケジュールのトレーニングの数を、月ごとに sprof/{uid}.trm に控える（予定は前後の月しか読まないので、Lvが月で下がらないように。読み込みは増えない・変わった時だけ1回書く）
async function trmSave(){try{const me0=TNm();if(!me0||!STAFF().some(n=>same(n,me0)))return;const r=window.kqTrResetCur&&kqTrResetCur(),d0=r&&r.t?new Date(r.t+324e5).toISOString().slice(0,10):'';
  const p=profOf(me0)||{},cur=Object.assign({},p.trm||{}),ch={};[addMon(monOf(today()),-1),monOf(today())].forEach(mon=>{const n=trItems(me0,mon).tk.filter(t=>t.date>=d0).length;if(n>(+cur[mon]||0))ch[mon]=n/* 増えた時だけ書く（Googleカレンダーが一時的に読めない時に減らさない） */});
  if(!Object.keys(ch).length)return;const trm=Object.assign(cur,ch);await db().doc('sprof/'+uid()).set({name:me0,trm},{merge:true});const z=(D.prof||[]).find(q=>q.id===uid());if(z)z.trm=trm;else(D.prof=D.prof||[]).push({id:uid(),name:me0,trm})}catch(e){console.warn('trm',e)}}
// v235 スタッフEXPのリセット（MITSUさん 2026-11-26）：リセットの日時（index.html TR_RESET_CODE）が来たら、
// その時点の自分のEXP（とポイントの使用分）を sprof/{uid}.xb に控え、そこからの増えた分だけを数える（記録そのものは消さない）
function xbase(){const r=window.kqTrResetCur&&kqTrResetCur();if(!r||!r.t||!r.staff)return null;const p=(D.prof||[]).find(z=>z.id===uid());let b=p&&p.xb&&p.xb.t===r.t?p.xb:null;
  if(!b){try{const l=JSON.parse(localStorage.getItem('kq-sxb')||'null');if(l&&l.t===r.t)b=l}catch(e){}}return b}
function expOf(name,works,motis,goals){const e=expRaw(name,works,motis,goals);const b=same(name,TNm())?xbase():null;if(b&&b.x){e.x=Math.max(0,e.x-b.x);e.det.push(['🔄 リセット前の分',b.x,`（${jpDay(new Date(b.t).toISOString().slice(0,10))}に0に戻しました）`])}return e}
async function xbaseEnsure(){try{if(window.kqCfgLoad)await kqCfgLoad();const r=window.kqTrResetCur&&kqTrResetCur();if(!r||!r.t||!r.staff||xbase())return;
  const x=expRaw(TNm(),D.work,D.moti,D.goals).x,sp=D.redeem.filter(z=>z.uid===uid()&&z.st!=='no').reduce((a,z)=>a+(+z.cost||0),0);const b={t:r.t,x,sp};
  try{localStorage.setItem('kq-sxb',JSON.stringify(b))}catch(e){}
  try{await db().doc('sprof/'+uid()).set({name:TNm(),xb:b},{merge:true})}catch(e){console.warn('sxb',e)}
  const p=(D.prof||[]).find(z=>z.id===uid());if(p)p.xb=b;else(D.prof=D.prof||[]).push({id:uid(),name:TNm(),xb:b})}catch(e){console.warn('xbase',e)}}
const lvOf=x=>Math.floor(Math.sqrt(x/30))+1;
const lvNext=l=>Math.pow(l,2)*30;
const titleOf=l=>{let t=LVT[0];LVT.forEach(r=>{if(l>=r[0])t=r});return t};
const BADGES=[
 ['carrot','皆勤の剣','今月 16日以上 出勤',c=>c.days>=16],
 ['piman','根性の盾','7日つづけて気分チェック',c=>c.mStreak>=7],
 ['onion','技のまほう','今月 トレーニング・レッスン 50回',c=>c.ses>=50],
 ['cabbage','いやしの心','ありがとうを10回送った',c=>c.sent>=10],
 ['daikon','まっすぐの矢','今月 遅刻0で10日出勤',c=>c.days>=10&&c.late===0],
 ['tomato','笑顔の花','元気4以上を10回',c=>c.hi>=10],
 ['pumpkin','ゆたかな実り','目標を3つ達成',c=>c.gd>=3],
 ['broccoli','みんなの将軍','ありがとうを10回もらった',c=>c.got>=10],
 ['shoga','朝の忍び','10時前の出勤 10回',c=>c.early>=10],
 ['imo','土のちから','勤務 合計100時間',c=>c.tot>=6000]];
function badgeCtx(name,works,motis,goals){const mon=monOf(today()),ms=monthSum(name,mon,works);
  const dset=new Set(motis.map(m=>m.date));let ms2=0,k=today();if(!dset.has(k))k=addD(k,-1);while(dset.has(k)){ms2++;k=addD(k,-1)}
  return {days:ms.days,late:ms.late,ses:ms.se.n,mStreak:ms2,sent:D.thanks.filter(t=>same(t.from,name)).length,got:D.thanks.filter(t=>same(t.to,name)).length,
   hi:motis.filter(m=>m.g>=4).length,gd:goals.reduce((a,g)=>a+(g.items||[]).filter(i=>i.done).length,0),
   early:works.filter(w=>w.in&&new Date(w.in).getHours()<10).length,tot:works.reduce((a,w)=>a+workMin(w),0)}}
const heroName=k=>{const h=(typeof HEROES!=='undefined'?HEROES:[]).find(h=>h.key===k);return h?h.name:k};

// ---------- 気分 ----------
const FACE=['','😫','😕','😐','🙂','😆'];
const G_L=['','ぐったり','ちょっと疲れ','ふつう','元気','元気いっぱい'],Y_L=['','出ない','いまいち','ふつう','ある','やる気まんまん'];
const NEG=/疲|つかれ|しんど|眠|ねむ|辛|つら|だる|痛|いた|休みたい|やめ|無理|むり|不安|イライラ|いらいら|しんどい|落ち込|おちこ/;
function motiAvg(ms){if(!ms.length)return null;return ms.reduce((a,m)=>a+((+m.g||0)+(+m.y||0))/2,0)/ms.length}
function radar(name,works,motis){const td=today(),f=[];
  const m7=motis.filter(m=>m.date>addD(td,-7)),m3=motis.filter(m=>m.date>addD(td,-3)),mp=motis.filter(m=>m.date<=addD(td,-3)&&m.date>addD(td,-14));
  const a7=motiAvg(m7),a3=motiAvg(m3),ap=motiAvg(mp);
  if(a7!=null&&a7<=2.5)f.push(['red','😟 元気・やる気が低め',`この7日の平均 ${a7.toFixed(1)}／5`]);
  if(a3!=null&&ap!=null&&ap-a3>=1)f.push(['org','↘ 下がり気味',`${ap.toFixed(1)} → ${a3.toFixed(1)}`]);
  const w7=works.filter(w=>w.in&&w.date>addD(td,-7));
  const noChk=w7.filter(w=>!motis.some(m=>m.date===w.date)).length;if(w7.length>=3&&noChk>=3)f.push(['gry','🤐 気分チェックなし',`出勤${w7.length}日のうち${noChk}日`]);
  const sk=streak(works);if(sk>=7)f.push(['red','🔥 休みなし',`${sk}日つづけて出勤`]);
  const wk=w7.reduce((a,w)=>a+workMin(w),0);if(wk>45*60)f.push(['org','⏳ 働きすぎかも',`この7日で ${hrs(wk)}時間`]);
  const bs=w7.filter(w=>{const m=workMin(w),b=brMin(w);return (m>8*60&&b<60)||(m>6*60&&b<45)}).length;if(bs)f.push(['org','☕ 休憩が少ない',`${bs}日`]);
  const got=D.thanks.filter(t=>same(t.to,name)&&t.date>addD(td,-14)).length;if(works.some(w=>w.date>addD(td,-14))&&!got)f.push(['blu','🎁 ありがとう0','この14日 だれからも届いていません']);
  if(!motis.some(m=>m.date>addD(td,-14))&&!works.some(w=>w.date>addD(td,-14)))f.push(['gry','📭 まだ記録がありません','この14日 出勤・気分チェックなし']);
  const neg=motis.filter(m=>m.date>addD(td,-7)&&m.w&&NEG.test(m.w));if(neg.length)f.push(['red','💬 気になるひとこと',neg.slice(-1)[0].w]);
  return {f,a7,a3,ap}}

// ---------- 書きこみ ----------
async function setNow(st,place){try{await db().doc('staffNow/'+uid()).set({name:TNm(),st,date:today(),t:Date.now(),place:place||'studio'})}catch(e){console.warn('staffNow',e)}}
async function clockIn(place,mood){const k=today(),ref=db().doc('work/'+wid(k));const w=myWork(k);
  if(w&&w.in&&!w.out){say('もう出勤しています');return false}
  const t=Date.now();const d=w&&w.out?Object.assign({},w,{out:null,br:(w.br||[]).concat([{s:w.out,e:t}])}):{uid:uid(),name:TNm(),date:k,in:t,out:null,br:[],place:place||'studio',memo:'',ed:[],t};
  delete d.id;await ref.set(d);await setNow('in',d.place);if(mood)await saveMoti('in',mood);await load(1);say(w&&w.out?`⏰ ${hm(t)} 再出勤しました（間は休憩あつかい）`:`⏰ ${hm(t)} 出勤しました。今日もよろしくお願いします！`);return true}
async function clockOut(mood){const k=today();let w=myWork(k);if(!w||!w.in){const y=D.work.find(x=>x.in&&!x.out&&x.date===addD(k,-1));if(y)w=y}
  if(!w||!w.in){say('まだ出勤していません');return false}if(w.out){say('もう退勤しています');return false}
  const t=Date.now(),br=(w.br||[]).map(b=>b.e?b:Object.assign({},b,{e:t}));await db().doc('work/'+wid(w.date)).update({out:t,br});await setNow('out');if(mood)await saveMoti('out',mood);await load(1);
  const ww=myWork(w.date);say(`🌙 ${hm(t)} 退勤しました。おつかれさまでした！ 今日の勤務 ${fmtM(workMin(ww))}`);return true}
async function breakToggle(){const k=today(),w=myWork(k);if(!w||!w.in||w.out){say('出勤中だけ休憩できます');return false}
  const br=(w.br||[]).slice(),last=br.slice(-1)[0],t=Date.now();if(last&&!last.e){last.e=t;await db().doc('work/'+wid(k)).update({br});await setNow('in',w.place);await load(1);say(`☕ ${hm(t)} 休憩おわり。いってらっしゃい！`)}
  else{br.push({s:t});await db().doc('work/'+wid(k)).update({br});await setNow('brk',w.place);await load(1);say(`☕ ${hm(t)} 休憩に入りました。ゆっくりしてね`)}return true}
async function saveMoti(ph,m){const k=today();try{await db().doc(`moti/${k}_${uid()}_${ph}`).set({uid:uid(),name:TNm(),date:k,ph,g:+m.g||0,y:+m.y||0,w:String(m.w||'').slice(0,200),t:Date.now()})}catch(e){console.warn('moti',e);say('気分チェックを保存できませんでした：'+(e.code||e.message))}}

// ---------- 画面のパーツ ----------
const st=document.createElement('style');st.textContent=`
.ksgo{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;border:3px solid #8e44ad;background:linear-gradient(135deg,#f7ecff,#fff7e8);border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;font-size:28px;color:#3c2350;box-shadow:0 3px 0 #6a2f85}
.ksgo span{flex:1;display:grid}.ksgo b{font-size:17px}.ksgo small{font-size:12px;color:#6a5a75}.ksgo i{font-style:normal;font-size:26px;color:#8e44ad}.ksgo em{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 8px;font-size:12px;font-weight:900;margin-left:4px}
.ks{padding:4px 2px 30px;color:#24331a}.ks h2{margin:6px 0 2px;font-size:20px;color:#5b2a75}.ks .sub{font-size:13px;color:#6b7550;margin-bottom:8px;line-height:1.6}
.kstabs{display:flex;gap:4px;overflow-x:auto;margin:8px 0 10px;padding-bottom:2px}.kstabs button{flex:1 0 auto;border:2px solid #8e44ad;background:#fff;color:#5b2a75;border-radius:12px;padding:8px 10px;font:inherit;font-weight:900;font-size:13.5px;cursor:pointer;white-space:nowrap}.kstabs button.on{background:#8e44ad;color:#fff}
.ksc{background:#fff;border:3px solid #e3d4ee;border-radius:16px;padding:12px;margin:0 0 10px;box-shadow:0 2px 0 #d3c0e2}.ksc h3{margin:0 0 6px;font-size:16px;color:#5b2a75}
.ksst{display:flex;align-items:center;gap:10px}.ksst .dot{width:16px;height:16px;border-radius:50%;flex:0 0 16px}.ksst b{font-size:20px}.ksst small{display:block;font-size:12.5px;color:#6b7550}
.ksbig{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.ksbig button{border:none;border-radius:16px;padding:16px 8px;font:inherit;font-weight:900;font-size:19px;color:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.25)}.ksbig button small{display:block;font-size:11.5px;font-weight:700;opacity:.9}
.ksbig .in{background:#3f7d20}.ksbig .out{background:#2f6fb0}.ksbig .br{background:#f39a1e}.ksbig .on2{background:#2f8fb0}.ksbig button:disabled{opacity:.35;cursor:default}.ksbig .wide{grid-column:1/-1}
.ksnums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.ksnums div{background:#faf6fd;border:2px solid #ead9f5;border-radius:12px;text-align:center;padding:6px 2px;font-size:11.5px;color:#6a5a75}.ksnums b{display:block;font-size:19px;color:#3c2350}
.ksl{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:5px}.ksl li{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;line-height:1.5;background:#fbfaf6;border-radius:10px;padding:6px 8px}.ksl li>b{min-width:46px;color:#5b2a75}.ksl li>span{flex:1;min-width:0;overflow-wrap:anywhere}.ksl small{color:#7a8460}
.kschip{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11.5px;font-weight:800;color:#fff;margin:0 3px 2px 0;vertical-align:1px}
.ksbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.ksbar button,.ksbar select,.ksbar input{border:2px solid #8e44ad;background:#fff;color:#5b2a75;border-radius:999px;padding:6px 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer}.ksbar button.on{background:#8e44ad;color:#fff}.ksbar .nav{padding:6px 10px}.ksbar b{font-size:15px;color:#3c2350}
.kstbl{width:100%;border-collapse:collapse;font-size:12.5px;background:#fff}.kstbl th,.kstbl td{border:1px solid #e6dcef;padding:4px 3px;text-align:center;vertical-align:top}.kstbl th{background:#f3e9fa;color:#5b2a75;font-size:11.5px;position:sticky;top:0}.kstbl td.l{text-align:left}.kstbl tr.cl td{background:#f1f1ec;color:#9a9a8a}.kstbl tr.td td{background:#fff9d8}
.kswrap{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:12px;border:2px solid #e3d4ee}
.kstl{position:relative;height:30px;background:repeating-linear-gradient(90deg,#f6f2ea 0,#f6f2ea calc(100%/13 - 1px),#e7e0d0 calc(100%/13 - 1px),#e7e0d0 calc(100%/13));border-radius:8px;margin:4px 0 2px;overflow:hidden}
.kstl i{position:absolute;top:0;bottom:0;font-style:normal;font-size:10px;color:#fff;font-weight:800;overflow:hidden;white-space:nowrap;padding:0 2px;line-height:30px}.kstl .sh{background:rgba(142,68,173,.18);border:2px dashed #8e44ad;top:2px;bottom:2px;border-radius:6px}.kstl .bk{background:#e8452c;top:6px;bottom:6px;border-radius:5px;line-height:18px}.kstl .bk.on{background:#2f8fb0}.kstl .wk{background:#3f7d20;top:auto;height:5px;bottom:0}
.kshr{display:flex;justify-content:space-between;font-size:9.5px;color:#9a9a8a;padding:0 1px}
.kscal{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}.kscal>div{background:#fff;border:2px solid #ece4f2;border-radius:8px;min-height:62px;padding:2px 3px;font-size:10.5px;line-height:1.35;overflow:hidden;cursor:pointer}.kscal .h{background:none;border:none;min-height:0;text-align:center;font-weight:900;color:#5b2a75;cursor:default}.kscal .cl{background:#f1f1ec;color:#a0a090}.kscal .td{border-color:#f6c445;background:#fffbe6}.kscal .o{visibility:hidden}.kscal b{font-size:12px;color:#3c2350}.kscal .s{color:#8e44ad;font-weight:800}.kscal .r{color:#e8452c;font-weight:800}.kscal .w{color:#3f7d20;font-weight:800}.kscal .off{color:#2f6fb0;font-weight:800}
.ntl{list-style:none;margin:6px 0;padding:0;display:grid;gap:6px}.ntl li{display:grid;gap:2px;padding:8px 10px;border-radius:12px;background:#fff7d6;border:2px solid #f6dd84}.ntl b{font-size:15px;color:#3c2350}.ntl small{font-size:12px;color:#6b5a78;line-height:1.5}.ksf{display:grid;gap:8px}.ksf label{display:grid;gap:3px;font-size:13px;font-weight:800;color:#3c2350}.ksf input,.ksf select,.ksf textarea{font:inherit;font-size:15px;border:2px solid #d9c8e6;border-radius:10px;padding:7px 9px;background:#fff}.ksf .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ksbtn{border:none;background:#8e44ad;color:#fff;border-radius:12px;padding:10px 14px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 3px 0 #5b2a75}.ksbtn.g{background:#3f7d20;box-shadow:0 3px 0 #2c5a14}.ksbtn.w{background:#fff;color:#5b2a75;border:2px solid #8e44ad;box-shadow:none}.ksbtn.sm{padding:5px 10px;font-size:12.5px}.ksbtn:disabled{opacity:.4;cursor:default}
.ksface{display:flex;gap:4px;justify-content:center;margin:4px 0 8px}.ksface button{border:3px solid #e3d4ee;background:#fff;border-radius:14px;font-size:30px;width:56px;height:60px;cursor:pointer;display:grid;place-items:center;line-height:1}.ksface button small{font-size:9px;color:#6a5a75;font-weight:800}.ksface button.on{border-color:#8e44ad;background:#f3e9fa;transform:translateY(-2px)}
.kslv{display:flex;gap:12px;align-items:center}.kslv .em{font-size:46px}.kslv b{font-size:22px;color:#3c2350}.ksprog{height:12px;background:#eee4f4;border-radius:999px;overflow:hidden;margin-top:4px}.ksprog i{display:block;height:100%;background:linear-gradient(90deg,#8cc63f,#f6c445)}
.ksbdg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.ksbdg div{text-align:center;font-size:10px;line-height:1.3;color:#6a5a75;background:#faf6fd;border-radius:10px;padding:4px 2px}.ksbdg canvas{width:42px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;display:block;margin:0 auto}.ksbdg .no{opacity:.35;filter:grayscale(1)}.ksbdg b{display:block;font-size:10.5px;color:#3c2350}
.kstree{background:linear-gradient(#f3ffe0,#fffef6);border:3px solid #8cc63f;border-radius:16px;padding:10px}.ksth{display:grid;gap:6px}.ksth>div{background:#fff;border-radius:12px;padding:8px 10px;border-left:6px solid #f6c445;font-size:13.5px;line-height:1.55}.ksth small{color:#7a8460}.ksth .pk{border:none;background:#fff4d6;border-radius:999px;padding:2px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;margin-top:3px}
.ksrad{display:grid;gap:8px}.ksrad>div{background:#fff;border:3px solid #e3d4ee;border-radius:14px;padding:10px}.ksrad>div.warn{border-color:#e8452c;background:#fff6f3}.ksrad h4{margin:0;font-size:16px;display:flex;justify-content:space-between;align-items:center;gap:6px}
.ksflag{display:block;font-size:12.5px;border-radius:8px;padding:3px 8px;margin:3px 0;line-height:1.45}.ksflag.red{background:#ffe3dc;color:#a8321c}.ksflag.org{background:#fff0d6;color:#8a5208}.ksflag.gry{background:#efefe8;color:#5d5d50}.ksflag.blu{background:#e5f1ff;color:#24507a}.ksflag.ok{background:#e8f8d8;color:#2c5a14}
.kssp{display:flex;align-items:flex-end;gap:2px;height:34px;margin:4px 0}.kssp i{flex:1;background:#c9b3db;border-radius:3px 3px 0 0;min-height:2px}.kssp i.lo{background:#e8452c}.kssp i.hi{background:#8cc63f}
.tkco{border-color:#8cc63f;background:linear-gradient(135deg,#f3ffe0,#fffef6)}.tkco.nudge{border-color:#f39a1e;background:linear-gradient(135deg,#fff4dc,#fffef6)}.tkco-h{display:flex;gap:10px;align-items:center}.tkco-h canvas{width:56px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;flex:0 0 56px}.tkco-h b{display:block;font-size:15px;color:#2c5a14}.tkco-h small{font-size:12px;color:#5d6a40}.tkco ul{margin:6px 0 2px;padding-left:18px;font-size:14px;line-height:1.6;color:#24331a}
.tkai{display:flex;align-items:center;gap:10px;margin:0 0 10px;border:3px solid #2f8fb0;background:#eef8ff;border-radius:16px;padding:10px 12px;text-decoration:none;color:#1d4a63;box-shadow:0 3px 0 #2a6f8a}.tkai span{font-size:28px}.tkai b{flex:1;display:grid;font-size:16px;min-width:0}.tkai small{font-size:11.5px;font-weight:700;color:#4a6a7a;line-height:1.5}.tkai i{font-style:normal;font-size:24px}
.tkc{border:2px solid #e3d4ee;border-radius:14px;padding:9px 10px;margin:0 0 8px;background:#fff}.tkc.late{border-color:#f3b3a3;background:#fff8f5}.tkc.done{opacity:.8;background:#f6fbef}.tkc-h{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;justify-content:space-between}.tkc-h b{font-size:15px;color:#3c2350;min-width:0;overflow-wrap:anywhere}.tkc-m{font-size:12px;color:#6b5a78;margin:3px 0}.tkc-p{font-size:12.5px;font-weight:800;color:#3c2350;margin:3px 0}
.tkst{list-style:none;margin:4px 0;padding:0;font-size:13px;line-height:1.6}.tkst li.ok{color:#5d8a3a;text-decoration:line-through}.tkwho{margin:10px 0 4px;font-size:14px;color:#5b2a75}.tkfd li{grid-template-columns:1fr}.tkfd .ksbtn{justify-self:start;margin-top:3px}
.tkpc{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 10px}.tkpc button{border:2px solid #8cc63f;background:#fff;border-radius:12px;padding:10px 2px;font:inherit;font-weight:900;font-size:14px;color:#2c5a14;cursor:pointer}.tkpc button.on{background:#3f7d20;color:#fff}
.tkck{display:grid;gap:4px;font-size:14px}.tkck label{display:flex;gap:6px;align-items:center}.tkmt{border-top:1px dashed #e3d4ee;padding:6px 0}.tkmt summary{cursor:pointer;display:grid}.tkmt summary small{font-size:11.5px;color:#6b5a78}.tkmt h4{margin:8px 0 2px;font-size:13.5px;color:#5b2a75}.tkmt ol,.tkmt ul{margin:0;padding-left:20px;font-size:13px;line-height:1.6}
.tkim{display:grid;gap:10px;margin:8px 0}.tkir{border:2px solid #e3d4ee;border-radius:14px;padding:8px}.tkon{font-weight:900;color:#5b2a75;display:flex;gap:6px;align-items:center;margin-bottom:4px}.tkir small{font-weight:600;color:#7a6a88}
.ksmsg{background:#fff6f3;border:2px solid #f3b3a3;border-radius:12px;padding:8px 10px;font-size:13px;line-height:1.6;margin:8px 0}
.ksnote{font-size:12px;color:#7a8460;line-height:1.6;margin:8px 2px}
.ksall{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:0;border:2px solid #3c2350;background:#fff;border-radius:6px;overflow:hidden}
.ksall-c{border:1px solid #9c8aa8;min-height:120px}.ksall-h{background:#f3e9fa;text-align:center;font-weight:900;font-size:14px;color:#3c2350;padding:5px 2px;border-bottom:1px solid #9c8aa8}.ksall-h small{display:block;font-size:10.5px;font-weight:700;color:#6a5a75}
.ksall ul{list-style:none;margin:0;padding:5px 6px;display:grid;gap:3px}.ksall li{font-size:12.5px;line-height:1.5;color:#24331a;display:flex;align-items:center;gap:4px;white-space:nowrap;min-width:0;min-height:24px}.ksall li b{font-weight:800;color:#3c2350;white-space:nowrap;flex:0 0 auto}.ksall li .tx{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.ksall li.mine .tx{text-decoration:underline dotted #c9b3db}.ksall li .pl{flex:0 0 auto}.ksall li small{flex:0 0 auto}.ksall li .tkx{flex:0 0 auto;margin-left:auto;width:22px;height:22px;padding:0;border:1px solid #d8c8e4;border-radius:50%;background:#fff;color:#8a6a9a;font-size:11px;line-height:20px;cursor:pointer}.ksall-h .ksadd{margin-left:6px;border:2px solid #8cc63f;background:#f3ffe0;color:#2c5a14;border-radius:10px;padding:0 7px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;vertical-align:1px}
.ksall.big{grid-template-columns:repeat(auto-fill,minmax(min(360px,100%),1fr))}.ksall.big li{font-size:16px;min-height:30px}.ksall.big .ksall-h{font-size:17px;padding:8px 2px}.ksall.big .ksall-h small{font-size:12.5px}.ksall.big .pl{font-size:13px}.ksall.big li .tkx{width:28px;height:28px;font-size:13px;line-height:26px}
.ksallp .ksall li{white-space:normal;align-items:flex-start}.ksallp .ksall li .tx{white-space:normal;overflow:visible}.ksall li.bk{color:#a8321c}.ksall li.g{color:#4a6a8a}.ksall li.none{color:#bbb;justify-content:center}.ksall li .pm{font-style:normal;margin-right:2px}.ksall li .mk{flex:0 0 auto;font-size:11px;font-weight:900;border-radius:6px;padding:0 4px;line-height:18px;color:#fff;background:#3f7d20}.ksall li .mk-late{background:#e8870e}.ksall li .mk-fu{background:#8a8f7a}.ksall li .mk-cxl{background:#c0392b}.ksall li .mk-cxlq{background:#fff;color:#c0392b;border:1px solid #c0392b}.ksall li.off .tx{text-decoration:line-through;color:#9a9a8a}
.ksrk{border:2px solid #e3d4ee;border-radius:14px;background:#fff;padding:8px 10px;margin:10px 0}.ksrk h4{margin:0 0 6px;font-size:15px;color:#3c2350}.ksrk table{width:100%;border-collapse:collapse;font-size:13px}.ksrk th,.ksrk td{padding:4px 3px;border-bottom:1px solid #f0e6f6;text-align:center;white-space:nowrap}.ksrk td.n{text-align:left;font-weight:800}.ksrk tr.me td{background:#f3ffe0}.ksrk .bz{display:inline-block;min-width:44px;border-radius:8px;padding:0 4px;font-size:11.5px;font-weight:900;background:#f3e9fa;color:#5b2a75}.ksrk tr.r1 .bz{background:#fff2c2;color:#8a5a00}
.ksleg{font-size:12px;color:#5d6a40;line-height:1.8;margin:6px 2px}.ksleg span{white-space:nowrap;margin-right:8px}.ksleg .mk{font-size:11px;border-radius:6px;padding:0 4px;color:#fff;background:#3f7d20;margin-right:2px}.ksleg .mk-late{background:#e8870e}.ksleg .mk-fu{background:#8a8f7a}.ksleg .mk-cxl{background:#c0392b}.ksmk{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.ksmk button{border:2px solid #8e44ad;background:#fff;color:#5b2a75;border-radius:12px;padding:8px 10px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}.ksmk button.on{background:#8e44ad;color:#fff}.ksall .pl{display:inline-block;border:1px solid #c9b3db;border-radius:5px;padding:0 4px;font-size:11px;color:#5b2a75}
.kqbox.kswide{max-width:1100px}.ksallp .ksall{grid-template-columns:repeat(4,1fr)}
@media print{@page{size:A4 portrait;margin:10mm}html,body.kqprint{background:#fff!important}.ksallp h2{background:none!important;color:#000!important;box-shadow:none!important;border:none!important}body.kqprint .kqov{padding:0}body.kqprint .kqbox{max-height:none;overflow:visible;box-shadow:none;padding:0}.ksallp .ksall{grid-template-columns:repeat(4,1fr)!important;border-radius:0}.ksallp .ksall-c{min-height:300px}.ksallp li{font-size:10.5px!important}.ksallp .ksall-h{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;document.head.appendChild(st);

function ov(html,cls){const o=document.createElement('div');o.className='kqov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=`<div class="kqbox ${cls||''}" style="text-align:left"><button type="button" class="x" aria-label="閉じる">✕</button>${html}</div>`;document.body.appendChild(o);o.querySelector('.x').onclick=()=>o.remove();setTimeout(()=>{const f=o.querySelector('input,textarea,select,button:not(.x)');if(f)f.focus()},60);return o}
function faces(id,lab,L,val){return `<div role="radiogroup" aria-label="${E(lab)}" data-fc="${id}"><div style="font-weight:900;font-size:14px;color:#3c2350;text-align:center">${E(lab)}</div><div class="ksface">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${val===n}" aria-label="${E(lab)} ${n}　${L[n]}" data-v="${n}" class="${val===n?'on':''}">${FACE[n]}<small>${L[n]}</small></button>`).join('')}</div></div>`}
function bindFaces(o,stt){o.querySelectorAll('[data-fc]').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{stt[g.dataset.fc]=+b.dataset.v;g.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)})}))}
// 出勤・退勤の気分チェック
function moodSheet(ph,done){const stt={g:0,y:0};const isIn=ph==='in';
  const o=ov(`<div style="text-align:center"><div class="kqbig">${isIn?'⏰':'🌙'}</div><h3>${isIn?'おはようございます！今日の気分は？':'おつかれさまでした！今日はどうだった？'}</h3>
   <p style="font-size:12.5px;color:#6a5a75">${isIn?'2つタップするだけ。':'今日の手ごたえを残しておこう。'}この気分チェックは<b>本人と運営代表責任者だけ</b>が見られます</p></div>
   ${faces('g',isIn?'からだの元気':'からだの疲れぐあい（元気なほど右）',G_L,0)}${faces('y',isIn?'こころのやる気':'今日の手ごたえ',isIn?Y_L:['','くやしい','いまいち','ふつう','よかった','最高！'],0)}
   <div class="ksf"><label>${isIn?'ひとこと（なくてもOK）':'今日よかったこと・ひとこと（なくてもOK）'}<input id="ksw" maxlength="200" placeholder="${isIn?'例：寝不足ぎみ／今日は○○さんの初回！':'例：○○さんがスクワット10回できた！'}"></label></div>
   <div class="row" style="justify-content:center"><button type="button" class="on" id="ksok">${isIn?'出勤する':'退勤する'}</button><button type="button" id="ksskip">${isIn?'気分チェックなしで出勤':'チェックなしで退勤'}</button></div>`);
  bindFaces(o,stt);const go=async(withM)=>{o.querySelectorAll('button').forEach(b=>b.disabled=true);stt.w=o.querySelector('#ksw').value.trim();o.remove();
   const m=withM&&(stt.g||stt.y)?stt:null;try{await done(m)}catch(e){alert('記録できませんでした：'+(e.code||e.message||e))}
   if(m&&((m.g&&m.g<=2)||(m.y&&m.y<=2)||(m.w&&NEG.test(m.w))))care();draw()};
  o.querySelector('#ksok').onclick=()=>go(true);o.querySelector('#ksskip').onclick=()=>go(false)}
function care(){const o=ov(`<div style="text-align:center"><canvas data-hero="cabbage" style="width:110px;height:auto;aspect-ratio:27/22;image-rendering:pixelated"></canvas><h3>キャベリンより</h3>
  <p>今日はちょっとしんどいのかな。<br>いつもがんばってくれて、ありがとう。<br>無理しないで、休憩もしっかりとってね。</p>
  <p style="font-size:13px">からだのことは <b>🩺 健康管理室（團野さん）</b>、<br>こころのことは <b>運営代表責任者（${E(OWNER_NM)}さん）</b>にいつでも相談できます。</p>
  <div class="row" style="justify-content:center"><button type="button" class="on">ありがとう</button></div></div>`);o.querySelector('.on').onclick=()=>o.remove()}

// ---------- ⏰ 打刻 ----------
function vClock(){const k=today(),w=myWork(k),s=stOf(w),L=ST_L[s],me0=TNm();const sh=shiftOf(me0,k),bks=bkOf(me0,k);
  const y=D.work.find(x=>x.in&&!x.out&&x.date<k);
  const wm=workMin(w),bm=brMin(w),se=sessMin(me0,[k]);
  const nowL=D.now.filter(n=>n.date===k&&n.st!=='out'&&!same(n.name,OWNER_NM)).sort((a,b)=>a.t-b.t);
  const nextB=bks.find(b=>at(k,b.time||'0:00')>now()&&!['fu','rai'].includes(b.st));
  const tmo=D.moti.filter(m=>m.date===k);
  return `${y?`<div class="ksmsg">⚠ <b>${jpDay(y.date)}</b> の退勤が押されていません。<button type="button" class="ksbtn sm" data-fix="${y.date}">打刻をなおす</button></div>`:''}
  <div class="ksc"><div class="ksst"><i class="dot" style="background:${L[1]}"></i><div><b style="color:${L[1]}">${L[0]}</b><small>${E(me0)}さん　${jpDay(k)}${w&&w.in?`　出勤 ${hm(w.in)}${w.out?`／退勤 ${hm(w.out)}`:''}${w.place==='online'?'　💻オンライン':''}`:''}</small></div></div>
   <div class="ksbig">
    ${s==='none'||s==='out'?`<button type="button" class="in" data-act="in" aria-label="スタジオで出勤する">⏰ 出勤<small>スタジオ</small></button><button type="button" class="on2" data-act="inon" aria-label="オンラインで出勤する">💻 出勤<small>オンライン・Zoom</small></button>`:''}
    ${s==='in'?`<button type="button" class="br" data-act="br" aria-label="休憩に入る">☕ 休憩<small>に入る</small></button><button type="button" class="out" data-act="out" aria-label="退勤する">🌙 退勤</button>`:''}
    ${s==='brk'?`<button type="button" class="br wide" data-act="br" aria-label="休憩をおわる">☕ 休憩おわり<small>${w&&w.br&&w.br.length?hm(w.br.slice(-1)[0].s)+'から休憩中':''}</small></button>`:''}
   </div>
   ${w&&w.in?`<div class="ksnums"><div><b>${fmtM(wm)}</b>今日の勤務</div><div><b>${fmtM(bm)}</b>休憩</div><div><b>${se.n}回</b>トレーニング・レッスン</div></div>`:''}
   ${w&&w.in&&wm>6*60&&bm<45&&!w.out?`<div class="ksnote">☕ 6時間をこえたら45分、8時間をこえたら60分の休憩をとろう</div>`:''}
   ${w&&w.in&&!tmo.length?`<button type="button" class="ksbtn w sm" data-act="mood">💖 今日の気分チェックをする</button>`:''}
  </div>
  ${vClockTop()}
  <div class="ksc"><h3>📅 わたしの今日の予定</h3>
   ${(()=>{/* 2026-12-03 MITSUさん「佐々木美香のGoogleと連携ができてない」：予定表の自分の予定（取り込んだ予定・📅Googleカレンダー）もここに出す
      2026-12-03 MITSUさん「予定が出ているのに『シフトは入っていません』『予約はありません』と書いてあって分かりにくい」→ 予定が1つでもあれば「ない」の文は出さない */
     const L=allItems(me0,k).filter(i=>!i.bk),none=!sh.length&&!bks.length&&!L.length,hasG=L.some(i=>i.g||gNames(i.text).some(n=>!gIsStaff(n)));
     return `${sh.length?sh.map(x=>`<div>${shiftLabel(x)}</div>`).join(''):''}${none?'<div class="ksnote" style="margin:0">今日の予定はありません（📅 スケジュールで入れられます）</div>':`<div class="ksnote" style="margin:0 0 4px">今日の予定 ${L.length+bks.length}件${hasG?'（📅＝Googleカレンダー）':''}</div>`}${hasG?'<button type="button" class="ksbtn w sm" data-act="gimport" data-mine="1">📥 わたしのGoogleカレンダーを取り込む（名前をカタカナに）</button>':''}`})()}
   ${(()=>{const L=allItems(me0,k).filter(i=>!i.bk);
     return L.length?`<ul class="ksl">${L.map(i=>`<li><b>${i.allDay?'終日':E(i.s)}</b><span>${i.g?'📅':''}${i.pk&&PM[i.pk]?PM[i.pk][0]:''}${E(i.text)}${i.pl?'　'+E(i.pl):''}${i.e&&!i.allDay?`<br><small>〜${E(i.e)}</small>`:''}</span></li>`).join('')}</ul>`:''})()}
   ${nextB?`<div class="ksmsg" style="background:#fffbe6;border-color:#f6c445">⏭ 次は <b>${E(nextB.time)}</b> ${E(nextB.gname||'')}さん（${E(PK(nextB.prog))}${ONL(nextB.studio)?'・💻オンライン':''}）　あと${Math.max(0,Math.round((at(k,nextB.time)-now())/6e4))}分</div>`:''}
   ${bks.length?`<ul class="ksl">${bks.map(b=>`<li><b>${E(b.time)}</b><span>${E(b.gname||'')}さん　${E(PK(b.prog))}（${+b.min||60}分）<br><small>${ONL(b.studio)?'💻 オンライン':'🏠 '+E(b.studio||'')}　${b.st==='rai'?'✅ 来館':b.st==='fu'?'✕ 不在':b.st==='kaku'?'本予約':'仮予約・承認まち'}</small></span></li>`).join('')}</ul>`:''}
  </div>
  <div class="ksc"><h3>👥 いま出勤しているスタッフ（${nowL.length}人）</h3>
   ${nowL.length?`<ul class="ksl">${nowL.map(n=>`<li><b style="color:${n.st==='brk'?'#f39a1e':'#3f7d20'}">${n.st==='brk'?'☕休憩':'出勤中'}</b><span>${E(n.name)}さん${n.place==='online'?'　💻':''}　<small>${hm(n.t)}〜</small></span></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">まだだれも出勤していません</div>'}
  </div>
  <div class="ksnote">⏰ 出勤・退勤の時刻は自分のスマホの時計で記録されます。押しわすれたときは「📊 勤怠」から理由を書いてなおせます（なおした記録は残ります）。<br>🔒 勤怠と気分チェックは<b>本人と運営代表責任者だけ</b>が見られます。シフトと「いま出勤しているか」はスタッフみんなが見られます。</div>`}
const KIND_S={work:['出勤','#8e44ad'],online:['オンライン','#2f8fb0'],study:['研修・会議','#c88a3a'],off:['休み','#2f6fb0'],woff:['希望休','#e8452c']};
const shiftLabel=x=>{const L=KIND_S[x.kind]||KIND_S.work;return `<span class="kschip" style="background:${L[1]}">${L[0]}</span>${/off/.test(x.kind||'')?'':`<b>${E(x.s||'')}〜${E(x.e||'')}</b>`} ${x.memo?`<small>${E(x.memo)}</small>`:''}`};

// ---------- 📅 スケジュール ----------
const canEditName=n=>isOwn()||same(n,TNm());
function tlBar(name,k,showWork){const S0=9*60,S1=22*60,T=S1-S0,pc=m=>Math.max(0,Math.min(100,(m-S0)/T*100));let h='';
  shiftOf(name,k).filter(s=>!/off/.test(s.kind||'')&&s.s&&s.e).forEach(s=>{h+=`<i class="sh" style="left:${pc(toMin(s.s))}%;width:${pc(toMin(s.e))-pc(toMin(s.s))}%"></i>`});
  bkOf(name,k).filter(b=>b.st!=='fu').forEach(b=>{const a=toMin(b.time||'0:00');h+=`<i class="bk ${ONL(b.studio)?'on':''}" style="left:${pc(a)}%;width:${pc(a+(+b.min||60))-pc(a)}%" title="${E(b.time)} ${E(b.gname||'')}">${E((b.gname||'').slice(0,4))}</i>`});
  if(showWork){const w=showWork;if(w&&w.in){const d0=new Date(w.in),a=d0.getHours()*60+d0.getMinutes(),e=w.out?new Date(w.out):(w.date===today()?new Date(now()):null);if(e){const b=e.getHours()*60+e.getMinutes();h+=`<i class="wk" style="left:${pc(a)}%;width:${pc(b)-pc(a)}%"></i>`}}}
  return `<div class="kstl" aria-hidden="true">${h}</div>`}
const hrRow=`<div class="kshr" aria-hidden="true"><span>9</span><span>11</span><span>13</span><span>15</span><span>17</span><span>19</span><span>22</span></div>`;
function vSched(){const td=today();X.date=X.date||td;const v=X.view;
  const bar=swapList()+`<div class="ksbar">${[['all','📋 全体'],['day','日'],['week','週'],['month','月']].map(([k,l])=>`<button type="button" data-view="${k}" class="${v===k?'on':''}">${l}</button>`).join('')}<button type="button" class="ksbtn sm" data-act="shadd" style="margin-left:auto">＋ シフトを入れる</button></div>`;
  if(v==='all')return bar+vAll();
  if(v==='day'){const k=X.date;return bar+`<div class="ksbar"><button type="button" class="nav" data-mv="-1" aria-label="前の日">‹</button><b>${jpDay(k)}${isClosed(k)?'（定休日）':''}${k===td?'　今日':''}</b><button type="button" class="nav" data-mv="1" aria-label="次の日">›</button>${k!==td?'<button type="button" data-mv="0">今日</button>':''}</div>
    ${(()=>{const idle=STAFF().filter(n=>{const w=same(n,TNm())?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null);return !shiftOf(n,k).length&&!bkOf(n,k).length&&!(w&&w.in)});return idle.length?`<div class="ksnote" style="margin:0 2px 8px">シフト・予約なし：${idle.map(E).join('、')}</div>`:''})()}
    ${STAFF().filter(n=>{const w=same(n,TNm())?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null);return shiftOf(n,k).length||bkOf(n,k).length||(w&&w.in)}).map(n=>{const sh=shiftOf(n,k),bk=bkOf(n,k),mine=same(n,TNm()),w=mine?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null),se=bk.filter(b=>b.st!=='fu');
      return `<div class="ksc" style="${mine?'box-shadow:0 0 0 2px #f6c445,0 2px 0 #d3c0e2':''}"><h3>${E(n)}${mine?'（わたし）':''}</h3>
       <div>${sh.length?sh.map(x=>`${shiftLabel(x)}${canEditName(n)?` <button type="button" class="ksbtn w sm" data-shdel="${x.id}" aria-label="このシフトを消す">✕</button>`:''}${same(n,TNm())&&!/off/.test(x.kind||'')&&x.kind!=='woff'&&!x.swapOpen&&k>=today()?` <button type="button" class="ksbtn w sm" data-swopen="${x.id}">🔁 交代を募集</button>`:''}${x.swapOpen?' <small style="color:#2f8fb0">🔁募集中</small>':''}${x.swapFrom?` <small style="color:#2f8fb0">🔁${E(x.swapFrom)}さんと交代</small>`:''}`).join('<br>'):'<small style="color:#9a9a8a">シフトなし</small>'}
       ${w&&w.in?`<br><span class="kschip" style="background:#3f7d20">実績</span><b>${hm(w.in)}〜${w.out?hm(w.out):'出勤中'}</b> <small>勤務 ${fmtM(workMin(w))}</small>`:''}</div>
       ${tlBar(n,k,w)}${hrRow}
       ${se.length?`<ul class="ksl">${se.map(b=>`<li><b>${E(b.time)}</b><span>${E(b.gname||'')}さん　${E(PK(b.prog))}（${+b.min||60}分）${ONL(b.studio)?'　💻オンライン':'　'+E(b.studio||'')}</span></li>`).join('')}</ul>`:''}</div>`}).join('')}
    <div class="ksnote">紫の点線＝シフト／赤＝トレーニング・レッスン（青＝💻オンライン）／下の緑の線＝実際の勤務（本人と運営代表責任者だけ）</div>`}
  if(v==='week'){const k0=addD(X.date,-((wdOf(X.date)+6)%7)),ds=Array.from({length:7},(_,i)=>addD(k0,i));
    return bar+`<div class="ksbar"><button type="button" class="nav" data-mv="-7" aria-label="前の週">‹</button><b>${jpDay(ds[0])}〜${jpDay(ds[6])}</b><button type="button" class="nav" data-mv="7" aria-label="次の週">›</button><button type="button" data-mv="0">今週</button></div>
    <div class="kswrap"><table class="kstbl"><thead><tr><th>スタッフ</th>${ds.map(k=>`<th style="${k===td?'background:#fff2a8':''}">${dObj(k).getDate()}<br>${WD[wdOf(k)]}${isClosed(k)?'<br>休':''}</th>`).join('')}<th>計</th></tr></thead><tbody>
    ${STAFF().map(n=>{let pm=0,sn=0;const cells=ds.map(k=>{const s=shiftOf(n,k),b=bkOf(n,k).filter(x=>x.st!=='fu');sn+=b.length;s.forEach(x=>{if(!/off/.test(x.kind||'')&&x.s&&x.e)pm+=toMin(x.e)-toMin(x.s)});
       return `<td data-goday="${k}" style="cursor:pointer;${isClosed(k)?'background:#f1f1ec;':''}${k===td?'background:#fffbe6;':''}">${s.map(x=>x.kind==='woff'?'<span style="color:#e8452c;font-weight:800">希望休</span>':x.kind==='off'?'<span style="color:#2f6fb0;font-weight:800">休</span>':`<span style="color:${(KIND_S[x.kind]||KIND_S.work)[1]};font-weight:800">${E((x.s||'').replace(':00',''))}-${E((x.e||'').replace(':00',''))}</span>`).join('<br>')}${b.length?`<br><span style="color:#e8452c;font-weight:800">●${b.length}</span>`:''}</td>`}).join('');
      return `<tr${same(n,TNm())?' class="td"':''}><td class="l"><b>${E(n)}</b></td>${cells}<td><b>${hrs(pm)}h</b>${sn?`<br><span style="color:#e8452c">●${sn}</span>`:''}</td></tr>`}).join('')}
    </tbody></table></div><div class="ksnote">時間＝シフト／<span style="color:#e8452c">●</span>＝担当のトレーニング・レッスン（予約）の数。マスをタップするとその日がくわしく見られます。火・水は定休日。</div>`}
  // month
  const mon=X.mon||monOf(td),who=X.who||TNm(),ds=monDays(mon),pad=(wdOf(ds[0])+6)%7;
  const works=same(who,TNm())?D.work:(isOwn()?D.allWork.filter(w=>same(w.name,who)):[]);const showW=same(who,TNm())||isOwn();
  const ms=monthSum(who,mon,works);
  return bar+`<div class="ksbar"><button type="button" class="nav" data-mm="-1" aria-label="前の月">‹</button><b>${+mon.slice(5)}月</b><button type="button" class="nav" data-mm="1" aria-label="次の月">›</button>
   <select data-who aria-label="スタッフをえらぶ">${STAFF().map(n=>`<option ${same(n,who)?'selected':''}>${E(n)}</option>`).join('')}</select></div>
   <div class="kscal">${['月','火','水','木','金','土','日'].map(w=>`<div class="h">${w}</div>`).join('')}${Array.from({length:pad},()=>'<div class="o"></div>').join('')}
   ${ds.map(k=>{const s=shiftOf(who,k),b=bkOf(who,k).filter(x=>x.st!=='fu'),w=showW?works.find(x=>x.date===k):null;
     return `<div data-goday="${k}" class="${isClosed(k)?'cl':''} ${k===td?'td':''}"><b>${dObj(k).getDate()}</b>${isClosed(k)?' 定休':''}<br>${s.map(x=>/off/.test(x.kind||'')?'<span class="off">休み</span>':`<span class="s">${E((x.s||'').replace(':00',''))}-${E((x.e||'').replace(':00',''))}</span>`).join('<br>')}${b.length?`<br><span class="r">●${b.length}</span>`:''}${w&&w.in?`<br><span class="w">✓${hrs(workMin(w))}h</span>`:''}</div>`}).join('')}</div>
   <div class="ksnums"><div><b>${hrs(ms.plan)}h</b>シフト予定</div><div><b>${showW?hrs(ms.wm)+'h':'—'}</b>実際の勤務</div><div><b>${ms.se.n}回</b>トレーニング・レッスン</div></div>
   <div class="ksnote"><span style="color:#8e44ad">紫</span>＝シフト／<span style="color:#e8452c">●</span>＝担当のトレーニング・レッスン／<span style="color:#3f7d20">✓</span>＝実際の勤務（本人と運営代表責任者だけ）</div>`}
function shiftForm(k){const me0=TNm(),o=ov(`<h3>＋ シフトを入れる</h3><div class="ksf">
   <label>スタッフ<select id="shn" ${isOwn()?'':'disabled'}>${(isOwn()?STAFF():[me0]).map(n=>`<option ${same(n,me0)?'selected':''}>${E(n)}</option>`).join('')}</select></label>
   <label>種類<select id="shk">${Object.entries(KIND_S).map(([k2,l])=>`<option value="${k2}">${l[0]}</option>`).join('')}</select></label>
   <div class="row2"><label>開始<input id="shs" type="time" step="900" value="10:00"></label><label>終了<input id="she" type="time" step="900" value="19:00"></label></div>
   <label>メモ（なくてもOK）<input id="shm" maxlength="80" placeholder="例：午後から研修"></label>
   <fieldset style="border:2px dashed #d9c8e6;border-radius:12px;padding:8px"><legend style="font-weight:900;font-size:13px;color:#5b2a75">いつ？</legend>
    <label style="flex-direction:row;display:flex;gap:6px;align-items:center"><input type="radio" name="shmode" value="one" checked> 1日だけ　<input id="shd" type="date" value="${k||X.date||today()}"></label>
    <label style="flex-direction:row;display:flex;gap:6px;align-items:center;margin-top:6px"><input type="radio" name="shmode" value="rep"> くり返し（1か月分）　<input id="shmon" type="month" value="${X.mon||monOf(today())}"></label>
    <div id="shwd" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${[1,2,3,4,5,6,0].map(d=>`<label style="display:inline-flex;gap:2px;align-items:center;font-size:14px;${d===2||d===3?'color:#9a9a8a':''}"><input type="checkbox" value="${d}" ${d===2||d===3?'':''}> ${WD[d]}</label>`).join('')}</div>
    <div class="ksnote" style="margin:4px 0 0">くり返しは、えらんだ曜日に1か月分まとめて入れます（火・水の定休日は、チェックしたときだけ）</div></fieldset>
   <button type="button" class="ksbtn" id="shok">保存する</button></div>`);
  o.querySelector('#shk').onchange=e=>{const off=/off/.test(e.target.value);o.querySelector('#shs').disabled=off;o.querySelector('#she').disabled=off};
  o.querySelector('#shok').onclick=async()=>{const n=o.querySelector('#shn').value,kd=o.querySelector('#shk').value,s=o.querySelector('#shs').value,e=o.querySelector('#she').value,memo=o.querySelector('#shm').value.trim();
    if(kd!=='off'&&(!s||!e||toMin(e)<=toMin(s))){alert('終了は開始よりあとにしてね');return}
    const mode=o.querySelector('input[name=shmode]:checked').value;let days=[];
    if(mode==='one'){const d=o.querySelector('#shd').value;if(!d){alert('日付をえらんでね');return}days=[d]}else{const wds=[...o.querySelectorAll('#shwd input:checked')].map(x=>+x.value);if(!wds.length){alert('曜日をえらんでね');return}days=monDays(o.querySelector('#shmon').value).filter(d=>wds.includes(wdOf(d)))}
    const b=o.querySelector('#shok');b.disabled=true;b.textContent='保存しています…';
    try{for(const d of days){const dup=shiftOf(n,d).find(x=>x.kind===kd&&x.s===(/off/.test(kd)?'':s));if(dup)continue;await db().collection('shifts').add({name:n,date:d,s:/off/.test(kd)?'':s,e:/off/.test(kd)?'':e,kind:kd,memo,by:TNm(),byUid:uid(),t:Date.now()})}
      o.remove();await load(1);say(`📅 シフトを${days.length}日分 入れました`);draw()}catch(err){alert('保存できませんでした：'+(err.code||err.message||err));b.disabled=false;b.textContent='保存する'}}}

// ---------- 📋 全体スケジュール（1日1枚・スタッフごとの列。MITSUさん 2026-11-24 の表の形）----------
// 予定（ミーティング・休憩・チラシ営業・研修など）は shifts に kind:'task' で入れる（出勤シフトの時間には数えない）
const TASKS=['トレーニング','ミーティング','研究所ミーティング','お客様連絡・返信','休憩','チラシ営業','営業訓練','営業フロー','クロージング練習','クロージング研修','身体仕組み・漢字','トレーニング（自分）','掃除','blog記事','イベント準備','移動・外出','その他'];
const PLACES=['','3B','第1','4F','オンライン','本社','外出'];
const taskOf=(name,k)=>D.shifts.filter(s=>s.kind==='task'&&s.date===k&&same(s.name,name));
const stShort=n=>{n=String(n||'');if(ONL(n))return 'オンライン';if(/3B/.test(n))return '3B';if(/第一|第1/.test(n))return '第1';if(/4F/.test(n))return '4F';return n.replace(/スタジオ/,'')};
const endOf=(t,min)=>{const m=toMin(t)+(+min||60);return `${Math.floor(m/60)}:${P2(m%60)}`};
// 2026-11-28 MITSUさん「加圧・YOGA・カパラバティ・食事セラピーにマーク」「入室・キャンセル・遅刻・欠席もマーク」
const PM={lift:['💪','加圧トレ'],machine:['🏋️','マシントレーニング'],yoga:['🧘','YOGA'],kapala:['🌬','カパラバティ'],meal:['🥗','食事セラピー'],cardio:['🏃','有酸素']};
const progKey=t=>{t=String(t||'');return /加圧/.test(t)?'lift':/マシン/.test(t)?'machine':/YOGA|ヨガ/i.test(t)?'yoga':/カパラ/.test(t)?'kapala':/食事/.test(t)?'meal':/有酸素/.test(t)?'cardio':''};
const SM={rai:['🚪','入室','入室'],late:['⏰','遅刻','遅刻'],fu:['🚫','欠席','欠席'],cxl:['🙅','キャンセル','取消'],cxlq:['🙅','キャンセル申請中','申請']};
const bkMk=b=>b.st==='rai'?(b.late?'late':'rai'):b.st==='fu'?'fu':b.st==='tori'?'cxl':b.st==='cxl'?'cxlq':'';
function allItems(n,k){const it=[];
  taskOf(n,k).forEach(t=>it.push({s:t.s||'',e:t.e||'',text:t.text||t.memo||'予定',pl:t.pl||'',id:t.id,task:1,mine:canEditName(n),allDay:!t.s,pk:t.prog||progKey(t.text),mk:t.mk||''}));
  (D.bkAll||D.bk).filter(b=>b.date===k&&same(b.tr,n)).forEach(b=>it.push({s:b.time,e:endOf(b.time,b.min),text:`${b.gname||''}さん`,gname:b.gname||'',pl:stShort(b.studio),bk:1,id:b.id,prog:b.prog,pk:progKey(b.prog),st:b.st,mk:bkMk(b),mine:canEditName(n)}));
  // Googleカレンダーの予定：キタエルの予約・予定と同じ開始時刻のものは同じ予定なので出さない（二重にしない）
  const used=new Set(it.map(i=>toMin(i.s||'0:00')));
  const gids=new Set(taskOf(n,k).map(t=>t.gid).filter(Boolean));
  gevOf(n,k).forEach(g=>{if(gids.has(g.id+':'+g.date)||(!g.allDay&&used.has(toMin(g.s)))||(g.allDay&&it.some(i=>i.allDay&&i.text===g.text)))return;it.push({s:g.allDay?'':g.s,e:g.allDay?'':g.e,text:gApply(g.text,D.gname||{}),pl:'',g:1,allDay:g.allDay,pk:progKey(g.text)})});
  return it.sort((a,b)=>(a.allDay?-1:toMin(a.s))-(b.allDay?-1:toMin(b.s)))}
const gevOf=(n,k)=>(D.gev||[]).filter(g=>g.date===k&&same(g.n,n));
// 2026-11-28 MITSUさん「各項目が1行でおさまり、見た目がスッキリ」：時刻・名前・場所・✕を1行に。長い文は「…」で切り、押すと全文が出る（自分の予定は押すと直せる）
const VIT={};
function allCol(n,k,forPrint){const sh=shiftOf(n,k),it=allItems(n,k);
  const head=sh.length?sh.map(x=>/off/.test(x.kind||'')?((KIND_S[x.kind]||KIND_S.off)[0]):`${x.s}〜${x.e}`).join('・'):'';
  const add=!forPrint&&canEditName(n)?`<button type="button" class="ksadd" data-tkaddn="${E(n)}" aria-label="${E(n)}さんの予定を入れる">＋${same(n,TNm())&&!isOwn()?' 自分の予定':''}</button>`:'';
  const li=(i,ix)=>{const key=nz(n)+'#'+ix;VIT[key]=Object.assign({n,k},i);const tm=i.allDay?'終日':`${i.s}-${i.e}`;const kari=i.bk&&['kari','gok','hen'].includes(i.st);
    const full=`${tm} ${i.pk&&PM[i.pk]?PM[i.pk][1]+' ':''}${i.text}${i.pl?' '+i.pl:''}${kari?'（仮）':''}${i.mk&&SM[i.mk]?' '+SM[i.mk][1]:''}`;
    return `<li class="${i.bk?'bk':i.g?'g':''}${i.task&&i.mine?' mine':''}${['cxl','cxlq','fu'].includes(i.mk)?' off':''}" title="${E(full)}"><b>${E(tm)}</b><span class="tx" data-tkv="${E(key)}">${i.g&&!forPrint?'📅':''}${i.pk&&PM[i.pk]?`<i class="pm" title="${PM[i.pk][1]}">${PM[i.pk][0]}</i>`:''}${E(i.text)}</span>${i.mk&&SM[i.mk]?`<span class="mk mk-${i.mk}" title="${SM[i.mk][1]}">${SM[i.mk][2]}</span>`:''}${i.pl?`<span class="pl">${E(i.pl)}</span>`:''}${kari&&!forPrint?'<small>仮</small>':''}${i.task&&i.mine&&!forPrint?`<button type="button" class="tkx" data-tkdel="${i.id}" aria-label="この予定を消す">✕</button>`:''}</li>`};
  return `<div class="ksall-c"><div class="ksall-h">${E(n)}${add}${head?`<small>${E(head)}</small>`:''}</div><ul>${it.length?it.map(li).join(''):'<li class="none">—</li>'}</ul></div>`}
function vAll(){const td=today(),k=X.date||td;
  return `<div class="ksbar"><button type="button" class="nav" data-mv="-1" aria-label="前の日">‹</button><b>${jpDay(k)}${isClosed(k)?'（定休日）':''}${k===td?'　今日':''}</b><button type="button" class="nav" data-mv="1" aria-label="次の日">›</button>${k!==td?'<button type="button" data-mv="0">今日</button>':''}</div>
   <div class="ksbar"><button type="button" class="ksbtn sm" data-act="tkadd">＋ 予定を入れる</button><button type="button" class="ksbtn w sm" data-act="tkcopy">📄 前の週の同じ曜日からコピー</button><button type="button" class="ksbtn g sm" data-act="allprint">🖨 印刷・PDF</button><button type="button" class="ksbtn w sm" data-act="allbig" aria-pressed="${X.big?'true':'false'}">${X.big?'🔎 もとの大きさ':'🔍 拡大して見る'}</button>${isOwn()?'<button type="button" class="ksbtn sm" data-act="gimport" style="background:#4a6a8a">📥 社員のGoogleカレンダーから取り込む（みんなの分）</button>':`<button type="button" class="ksbtn sm" data-act="gimport" data-mine="1" style="background:#4a6a8a">📥 わたしのGoogleカレンダーを取り込む</button>`}</div>
   <div class="ksall${X.big?' big':''}">${STAFF().map(n=>allCol(n,k)).join('')}</div>
   <div class="ksleg">${Object.values(PM).map(([m,l])=>`<span>${m}${l}</span>`).join('')}<br>${['rai','late','fu','cxl'].map(k=>`<span><b class="mk mk-${k}">${SM[k][2]}</b>${SM[k][1]}</span>`).join('')}<span>📅Googleカレンダー</span></div>
   ${rankBox()}
   ${actBox()}
   ${D.gevErr?`<div class="ksnote" style="color:#a8321c">📅 ${E(D.gevErr)}さんのGoogleカレンダーが読めませんでした（係への共有を確かめてください）</div>`:''}
   <div class="ksnote">赤い文字＝トレーニング予約（担当）から自動で入ります（押すと入室・遅刻・欠席・キャンセルのマークをつけられます）。📅＝社員それぞれのGoogleカレンダーから（見るだけ。代表者が［📥 取り込む］を押すと、キタエルの予定に移ります）。ミーティング・休憩・チラシ営業・研修などは「＋ 予定を入れる」か、自分の名前の横の［＋ 自分の予定］で（入れられるのは自分の列だけ）。自分の予定は文字を押すと直せます。長い文は「…」で切れるので、押すと全部見られます。場所：3B＝3Bスタジオ、第1＝第一スタジオ、4F＝4Fスタジオ、オンライン＝LINE電話・Zoom。</div>`}
// 📥 社員それぞれのGoogleカレンダーの予定を、キタエルの「予定」（shifts kind:'task'）として、その人の列に移す（代表者だけ。2026-11-27 MITSUさん「全てキタエル・クエストに移動し、担当トレーナーに振り分けて」）
//   だれの予定かは、どのカレンダーか（司令塔 /gcal ④の「名前,カレンダーID」）で決める。何回押しても同じ予定は2回入らない（gid＝Googleの予定ID:日付）。
//   キタエルの予約・予定と同じ日・同じ開始時刻のものは入れない（二重にしない）。範囲は30日前〜120日先。
async function gImport(btn,mine){if(!isOwn())mine=true;const td=today(),from=addD(td,-30),to=addD(td,120),staff=STAFF();
  btn.disabled=true;const lab=btn.textContent;btn.textContent='⏳ Googleカレンダーを読んでいます…';
  try{const t=await AUTH.user.getIdToken(),items=[],failed=new Set();
    for(let a=from;a<=to;a=addD(a,60)){const b=addD(a,59)<to?addD(a,59):to;const r=await fetch(GCAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fb_token:t,from:a,to:b})});const j=await r.json().catch(()=>({}));
      if(!j.ok){throw new Error(j.off?'取り込むカレンダーがまだ登録されていません（司令塔の /gcal の④）':j.error==='quota'?'キタエルのデータベース（Firestore）の、今日の無料の読み込み回数が上限に達しています。毎日17時ごろに元に戻るので、そのあとにもう一度押してください。':j.error==='not_trainer'?'トレーナーとして確かめられませんでした。一度ログアウトして、ログインし直してください。':j.error==='login'?'Googleカレンダーの係の鍵が使えません（司令塔の /gcal の①を確かめてください）。':'Googleカレンダーを読めませんでした（'+(j.error||r.status)+'）')}(j.failed||[]).forEach(x=>failed.add(x));items.push(...(j.items||[]).filter(g=>!mine||same(g.n,TNm())))}
    const all=(q)=>q.get().then(s=>{const x=[];s.forEach(d=>x.push(d.data()));return x});
    const sh=await all(db().collection('shifts').where('date','>=',from).where('date','<=',to)),bk=(await all(db().collection('bookings').where('date','>=',from).where('date','<=',to))).filter(x=>!['tori','cxl'].includes(x.st));
    const have=new Set(sh.map(x=>x.gid).filter(Boolean)),todo=[];
    for(const g of items){const n=staff.find(z=>same(z,g.n))||g.n,gid=g.id+':'+g.date;if(have.has(gid))continue;
      if(!g.allDay&&(sh.some(x=>x.date===g.date&&same(x.name,n)&&x.s&&toMin(x.s)===toMin(g.s))||bk.some(x=>x.date===g.date&&same(x.tr,n)&&toMin(x.time||'0:00')===toMin(g.s))))continue;
      have.add(gid);todo.push({name:n,date:g.date,s:g.allDay?'':g.s,e:g.allDay?'':g.e,kind:'task',text:g.text,otext:g.text,pl:'',gid,by:TNm(),byUid:uid(),t:Date.now()})}
    // ゲストの名前あわせ（2026-11-27 MITSUさん：キタエルのゲスト名は「下の名前のカタカナ」、同じ名前の人がいる時だけ「名字の頭文字・名前」＝例 T・ユウコ（2026-11-29 MITSUさん）。前は姓名のカタカナ）
    //   カレンダーの「深澤絵さん」のような漢字の名前は自動では読めないので、1回だけ代表者がキタエルのゲストをえらぶ。えらんだ対応は kqcfg/gname に残し、次からは自動。
    const gm=await gNameMap(todo);if(gm===null)return;
    todo.forEach(x=>{x.text=gApply(x.text,gm)});
    // 新しい予定がない時は、取り込みずみの予定の名前をカタカナに直す（2026-11-27 ボタンを1つにまとめた。MITSUさんが灰色の［直す］を押して迷ったため）
    if(!todo.length){btn.disabled=false;btn.textContent=lab;return await gFix(btn,mine)}
    const per={};todo.forEach(x=>per[x.name]=(per[x.name]||0)+1);
    if(!confirm(`${jpDay(from)}〜${jpDay(to)} の予定 ${todo.length}件を、キタエルの予定に移します。\n${Object.entries(per).map(([k,v])=>k+'：'+v+'件').join('\n')}${failed.size?'\n（読めなかった：'+[...failed].join('、')+'）':''}\nよろしいですか？`))return;
    // 2026-11-27 まとめて書く（100件ずつ）。1件ずつだと400件で数分かかり、止まったように見えたため
    let n=0;btn.textContent=`⏳ 取り込んでいます… 0/${todo.length}`;
    for(let i=0;i<todo.length;i+=100){const bt=db().batch();todo.slice(i,i+100).forEach(x=>bt.set(db().collection('shifts').doc(),x));await bt.commit();n=Math.min(i+100,todo.length);btn.textContent=`⏳ 取り込んでいます… ${n}/${todo.length}`}
    await load(1);say(`📥 ${n}件の予定を取り込みました`);draw();alert(`📥 ${n}件の予定を取り込みました`)}
  catch(e){const pd=(e.code||'').includes('permission');alert('取り込めませんでした：'+(e.code||e.message||e)+(pd?'\n\nFirestoreのルールがまだ古いままのようです。新しいルール（firestore_rules_test_touroku.txt）を貼りかえて［公開］してから、もう一度押してください。':''))}finally{btn.disabled=false;btn.textContent=lab}}
// 漢字は旧字・異体字（藤﨑の「﨑」など、互換漢字 F900-FAFF・拡張A 3400-4DBF）も名前に入れる（2026-11-27 「藤﨑智美さん」が「智美」だけになっていた）
// 2026-12-03 佐々木美香トレーナーのカレンダーは「白石由希　第1」「内山かおり　３B」のように「さん」がない：場所（3B・第1・4F）の前の名前もゲスト名として読む
const G_PL='(?:3B|３B|３Ｂ|3Ｂ|第[1１一]|4F|４F|４Ｆ|4Ｆ)';
const G_NAME_RE=new RegExp('([\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF々〆ヵヶぁ-んァ-ヶー]{2,10})(?:[ 　]?(さん|様|さま|サン)|(?<!さん|様|さま|サン)[ 　]+(?='+G_PL+'))','g');
const gNames=t=>[...String(t||'').matchAll(G_NAME_RE)].map(m=>m[1]).filter(x=>!/^[ァ-ヶー]+$/.test(x)&&!NOT_TR.test(x)&&!/体験|見学|予約|トレ|レッスン/.test(x));
// 社員・トレーナー・看護師の名前はカタカナにしない（2026-11-27 MITSUさん「社員、トレーナー、看護師は普通の名前。ゲストのみカタカナ」）
//   トレーナー名簿（TRAINERS）の姓名・下の名前（名簿の名前の終わりと同じ）・よく使う呼び名は、名前あわせに出さない。名前あわせで「社員」にした名前は map に '=' で残す
const G_STAFF_NICK=['ゆきい','ゆきぃ','ゆっきー','ミツ','みつ','ミツさん'];
function gIsStaff(n){const x=nz(n);if(!x)return false;if(G_STAFF_NICK.includes(x))return true;
  return [...STAFF(),typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:''].map(nz).filter(Boolean).some(t=>t===x||(x.length>=2&&t.endsWith(x)))}
function gApply(t,map){return String(t||'').replace(G_NAME_RE,(all,n,sfx)=>map[n]&&map[n]!=='='&&!gIsStaff(n)?map[n]+'さん'+(sfx?'':'　'):all)}
window.kqGApply=gApply;
// ゲストの名前あわせ：カレンダーの漢字の名前 → キタエルのゲスト名（下の名前のカタカナ。同じ名前の人がいる時だけ「名字の頭文字・名前」＝T・ユウコ、2026-11-29 MITSUさん）
//   漢字の読みは自動では決められないので、代表者が1回だけ入れる（ひらがなで打ってもカタカナに直す）。対応は shifts/_gname {map} に残し、次からは自動。
//   空のままの名前は置きかえない。「3B」などの場所や「体験」は名前の外なのでそのまま残る。
const kata=t=>String(t||'').trim().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
//   保存先は shifts/_gname（トレーナーだけが読める。日付がないので予定の一覧には出ない）。kqcfg は会員も読めるので、ゲストの本名は置かない（前に kqcfg/gname に入った分はここへ移して消す）。
const GNREF=()=>db().collection('shifts').doc('_gname');
// 2026-12-03 MITSUさん「佐々木さんが［取り込む］の場所が分からない」：トレーナー本人も自分のカレンダーを取り込めるようにした。
//   トレーナーの名前あわせは shifts/_gname_{本人ID}（kind:'gname'・name＝自分の名前。今のFirestoreルールのまま本人が書ける）に残し、読む時は代表者の _gname とあわせる（代表者の分が優先）
const GNMY=()=>db().collection('shifts').doc('_gname_'+uid());
async function gMapAll(){let map={};try{const q=await db().collection('shifts').where('kind','==','gname').get();q.forEach(d=>Object.assign(map,d.data().map||{}))}catch(e){console.warn('gname(trainer)',e)}
  try{const d=await GNREF().get();Object.assign(map,(d.exists&&d.data().map)||{})}catch(e){console.warn('gname',e)}return map}
window.kqGMapAll=gMapAll;
async function gMapLoad(){let map=await gMapAll();if(!isOwn())return map;
  try{const o=await db().doc('kqcfg/gname').get();if(o.exists){map=Object.assign({},o.data().map||{},map);await GNREF().set({map,by:TNm(),byUid:uid(),t:Date.now()},{merge:true});await db().doc('kqcfg/gname').delete()}}catch(e){console.warn('gname move',e)}
  return map}
async function gNameDialog(names,map,title,okLabel){
  let gs=[];try{const r=await kqCol('guests');r.forEach(d=>{const x=d.data();if(x.name)gs.push(x.name)})}catch(e){}gs=[...new Set(gs)].sort((a,b)=>a.localeCompare(b,'ja'));
  return await new Promise(res=>{const o=ov(`<h3>${title}</h3><div class="ksnote">カレンダーの名前（漢字）を、キタエルのゲスト名にそろえます。<b>下の名前をカタカナで</b>入れてください（ひらがなで打ってもカタカナになります。キタエルのゲストからも選べます）。同じ下の名前の人がいる時だけ、名字の頭文字をつけてください（例：T・ユウコ）。<b>カタカナにするのはゲストだけ</b>です。社員・トレーナー・看護師は［社員］にチェックすると、普通の名前のまま残り、次からは出てきません（トレーナー名簿の名前は最初から出しません）。わからない時は空のままで大丈夫です。</div>
    <datalist id="gnl">${gs.map(g=>`<option value="${E(g)}">`).join('')}</datalist>
    <div class="ksf">${names.map((n,i)=>`<label>${E(n)}さん<span style="display:flex;gap:6px;align-items:center"><input data-gn="${i}" list="gnl" maxlength="30" value="${E(map[n]&&map[n]!=='='?map[n]:'')}" placeholder="下の名前のカタカナ" style="flex:1"><span style="white-space:nowrap;font-size:12.5px"><input type="checkbox" data-gst="${i}" ${map[n]==='='?'checked':''}> 社員</span></span></label>`).join('')}
    <details><summary style="font-size:12.5px;cursor:pointer">まとめて貼る（1行に「漢字の名前=カタカナ」）</summary><textarea id="gnpaste" rows="5" placeholder="春木麻美子=マミコ"></textarea><button type="button" class="ksbtn w sm" id="gnapply">↑ 欄に入れる</button></details>
    <button type="button" class="ksbtn" id="gnok">${okLabel}</button></div>`);
    o.querySelector('.x').onclick=()=>{o.remove();res(null)};
    o.querySelector('#gnapply').onclick=()=>{o.querySelector('#gnpaste').value.split(/\n/).forEach(l=>{const m=l.split(/[=＝,，\t]/);if(m.length<2)return;const k=m[0].replace(/(さん|様|さま)$/,'').trim(),ix=names.indexOf(k);if(ix>=0)o.querySelector(`[data-gn="${ix}"]`).value=kata(m[1])})};
    o.querySelector('#gnok').onclick=async()=>{const m2=Object.assign({},map);o.querySelectorAll('[data-gn]').forEach(el=>{const i=+el.dataset.gn,st=o.querySelector(`[data-gst="${i}"]`);m2[names[i]]=st&&st.checked?'=':kata(el.value)});
      const by={};names.forEach(n=>{const v=m2[n];if(v&&v!=='=')(by[v]=by[v]||[]).push(n)});const dup=Object.entries(by).filter(([,v])=>v.length>1);
      if(dup.length&&!confirm('同じカタカナの名前になる人がいます：\n'+dup.map(([k,v])=>k+'（'+v.join('・')+'）').join('\n')+'\n同じ人なら［OK］。別の人なら［キャンセル］して、名字の頭文字をつけた形（例：T・ユウコ）にしてください。'))return;
      const b=o.querySelector('#gnok');b.disabled=true;
      try{if(isOwn())await GNREF().set({map:m2,by:TNm(),byUid:uid(),t:Date.now()},{merge:true});else{const mine={};names.forEach(n=>{if(m2[n])mine[n]=m2[n]});await GNMY().set({kind:'gname',name:TNm(),map:mine,by:TNm(),byUid:uid(),t:Date.now()},{merge:true})}}catch(e){alert('名前あわせを保存できませんでした：'+(e.code||e.message||e));b.disabled=false;return}
      o.remove();res(m2)}})}
async function gNameMap(todo){const map=await gMapLoad();// まだカタカナが入っていない名前（前に「そのまま」にした名前も）を出す。2026-11-27 MITSUさん「全員ゲストなので全部カタカナに」
  const names=[...new Set(todo.flatMap(x=>gNames(x.text)))].filter(n=>!map[n]&&!gIsStaff(n)).sort((a,b)=>a.localeCompare(b,'ja'));if(!names.length)return map;
  return await gNameDialog(names,map,'👥 ゲストの名前あわせ（1回だけ）','保存して取り込みへ進む')}
// 🔤 取り込みずみの予定のゲスト名を、あとから直す（代表者だけ。2026-11-27 MITSUさん「ゲストが正式なフルネーム。カタカナ表記に、名前のみを」）
//   取り込んだ予定（gid あり）の、もとの文（otext。無ければ今の文）から名前を集め、名前あわせのあと文を書きかえる。何回でもやり直せる。
async function gFix(btn,mine){if(!isOwn())mine=true;const td=today(),from=addD(td,-60),to=addD(td,180),lab=btn.textContent;btn.disabled=true;btn.textContent='⏳ 読んでいます…';
  try{const L=[];(await db().collection('shifts').where('date','>=',from).where('date','<=',to).get()).forEach(d=>{const x=d.data();if(x.gid&&(!mine||same(x.name,TNm())))L.push({id:d.id,x})});
    const map0=await gMapLoad(),names=[...new Set(L.flatMap(r=>gNames(r.x.otext||r.x.text)))].filter(n=>!map0[n]&&!gIsStaff(n)).sort((a,b)=>a.localeCompare(b,'ja'));
    if(!L.length){alert('取り込める予定はありませんでした。');return}
    if(!names.length){alert(`✅ 取り込みずみの予定 ${L.length}件は、名前もそろっています。`);return}
    const map=await gNameDialog(names,map0,'🔤 ゲスト名をカタカナに直す','保存して予定を直す');if(!map)return;
    const ch=L.map(r=>{const o0=r.x.otext||r.x.text,t=gApply(o0,map);return t!==r.x.text||!r.x.otext?{id:r.id,text:t,otext:o0}:null}).filter(Boolean);
    let n=0;for(let i=0;i<ch.length;i+=100){const bt=db().batch();ch.slice(i,i+100).forEach(c=>bt.update(db().collection('shifts').doc(c.id),{text:c.text,otext:c.otext}));await bt.commit();n=Math.min(i+100,ch.length);btn.textContent=`⏳ 直しています… ${n}/${ch.length}`}
    await load(1);draw();alert(`🔤 ${ch.filter(c=>c.text!==c.otext).length}件の予定の名前をカタカナにしました`)}
  catch(e){alert('直せませんでした：'+(e.code||e.message||e))}finally{btn.disabled=false;btn.textContent=lab}}
// ＋ 予定を入れる／直す。社員本人は自分の列だけ（代表者はみんなの列）。Firestoreのルールでも本人の名前の予定しか書けない
//   ゲストの名前は「下の名前のカタカナ」（ひらがなで打ってもカタカナになる）。社員・トレーナーの名前は普通のまま（2026-11-28 MITSUさん）
//   保存したら、その1件だけ画面に足す（全部を読み直さない＝Firestoreの読み込みを増やさない）
function taskForm(o0){o0=o0||{};const ed=o0.edit||null,me0=TNm(),k=ed?ed.date:(o0.date||X.date||today());
  const who=ed?[ed.name]:(isOwn()?['__all'].concat(STAFF()):[me0]),pick=ed?ed.name:(o0.name||me0);
  const gl=[...new Set((D.gs||[]).map(g=>g.name).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
  const pad=t=>t?String(t).padStart(5,'0'):'';
  const o=ov(`<h3>${ed?'✏️ 予定を直す':'＋ 予定を入れる'}</h3><div class="ksf">
  <label>だれの？<select id="tkn" ${ed?'disabled':''}>${who.map(n=>`<option value="${E(n)}" ${same(n,pick)?'selected':''}>${n==='__all'?'スタッフ全員（ミーティングなど）':E(n)}</option>`).join('')}</select></label>
  <label>日付<input id="tkd" type="date" value="${k}"></label>
  <div class="row2"><label>開始<input id="tks" type="time" step="300"></label><label>終了<input id="tke" type="time" step="300"></label></div>
  ${ed?`<label>内容<input id="tkt" maxlength="80" value="${E(ed.text||'')}"></label>`:`<label>内容<select id="tkx">${TASKS.map(t=>`<option>${E(t)}</option>`).join('')}</select></label>
  <label>ゲストさまの名前（あれば。下の名前をカタカナで）<input id="tkg" list="tkgl" maxlength="20" placeholder="例：ナオコ"><datalist id="tkgl">${gl.map(g=>`<option value="${E(g)}">`).join('')}</datalist></label>
  <label>くわしく（なくてもOK）<input id="tkm" maxlength="60" placeholder="例：クロージング研修⑦／ビッグサイトへ"></label>`}
  <label>場所<select id="tkp">${PLACES.map(p=>`<option value="${E(p)}" ${ed&&(ed.pl||'')===p?'selected':''}>${p||'（なし）'}</option>`).join('')}</select></label>
  <label>トレーニングの種類（マーク）<select id="tkk"><option value="">（なし）</option>${Object.entries(PM).map(([k,[m,l]])=>`<option value="${k}" ${ed&&(ed.prog||progKey(ed.text))===k?'selected':''}>${m} ${l}</option>`).join('')}</select></label>
  <label>状態（マーク）<select id="tkmk"><option value="">（なし）</option>${['rai','late','fu','cxl'].map(k=>`<option value="${k}" ${ed&&ed.mk===k?'selected':''}>${SM[k][0]} ${SM[k][1]}</option>`).join('')}</select></label>
  <button type="button" class="ksbtn" id="tkok">${ed?'直して保存する':'保存する'}</button></div>`);
  o.querySelector('#tks').value=ed?pad(ed.s)||'09:00':'09:00';o.querySelector('#tke').value=ed?pad(ed.e)||'09:20':'09:20';
  o.querySelector('#tkok').onclick=async()=>{const sel=o.querySelector('#tkn').value,d=o.querySelector('#tkd').value,s=o.querySelector('#tks').value,e=o.querySelector('#tke').value,pl=o.querySelector('#tkp').value,prog=o.querySelector('#tkk').value,mk=o.querySelector('#tkmk').value;
    if(!d||!s||!e||toMin(e)<=toMin(s)){alert('時間を確かめてね（終了は開始よりあと）');return}
    let text;if(ed){text=o.querySelector('#tkt').value.trim();if(!text){alert('内容を入れてね');return}}
    else{const x=o.querySelector('#tkx').value,m=o.querySelector('#tkm').value.trim(),g=kata(o.querySelector('#tkg').value.replace(/[\s　]|さん$|様$|さま$/g,'')).replace(/[Ａ-Ｚａ-ｚ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/^([a-zA-Z])[.･・．]/,(m,c)=>c.toUpperCase()+'・');
      if(g&&!/^([A-Z]・)?[ァ-ヶー・]+$/.test(g)){alert('ゲストさまの名前は、下の名前をカタカナで入れてね（ひらがなで打ってもOK）。同じ名前の人は「T・ユウコ」のように名字の頭文字をつけてね');return}
      const base=x==='その他'&&m?m:(m?`${x}（${m}）`:(x==='その他'||x==='トレーニング')&&prog?PM[prog][1]:x);text=g?`${g}さん ${base}`:base}
    const names=ed?[ed.name]:(sel==='__all'?STAFF():[sel]);
    if(!isOwn()&&!names.every(n=>same(n,me0))){alert('入れられるのは自分の予定だけです');return}
    const b=o.querySelector('#tkok');b.disabled=true;b.textContent='保存しています…';
    const S1=s.replace(/^0/,''),E1=e.replace(/^0/,'');
    try{if(ed){const ch={date:d,s:S1,e:E1,text,pl,prog,mk,t:Date.now()};if(ed.gid)ch.otext=text;// 取り込んだ予定は、直した文をもとの文にする（あとの名前直しで戻らないように）
      await db().doc('shifts/'+ed.id).update(ch);const z=D.shifts.find(x=>x.id===ed.id);if(z)Object.assign(z,ch)}
      else for(const n of names){const x={name:n,date:d,s:S1,e:E1,kind:'task',text,pl,prog,mk,by:TNm(),byUid:uid(),t:Date.now()};const r=await db().collection('shifts').add(x);D.shifts.push(Object.assign({id:r.id},x))}
      o.remove();say(ed?'✏️ 予定を直しました':`📋 予定を入れました（${names.length}人）`);draw()}
    catch(err){alert('保存できませんでした：'+(err.code||err.message||err));b.disabled=false;b.textContent=ed?'直して保存する':'保存する'}}}
// 予定の全文を見る（「…」で切れた時）。自分の予定なら直す画面へ
// 🏆 トレ数番付（今月）：トレーニング1件ごと +10EXP、担当したゲスト1人ごと +30EXP（2026-11-28 MITSUさん「トレ数ランキングの番付」「ゲスト数にもEXP」）
//   数えるもの：予約（来館・遅刻、または過ぎた本予約。欠席・キャンセルは数えない）＋ 予定（今日まで・欠席/キャンセルでない・種類マークか入室マークか「〇〇さん」があるもの）
//   代表者は番付に入れない（ルール8）。読み込みは増やさない（すでに読んだ予約・予定で数える）
const TR_XP=10,GU_XP=30,BANZ=['横綱','大関','関脇','小結'];
const tkGuest=t=>{const m=String(t||'').match(/([^\s　（(]{1,12})[ 　]?(さん|様|さま)/);if(m)return nz(m[1]);const g=gNames(t)[0];return g?nz(g):''};/* 2026-12-03 「白石由希　第1」のように「さん」がない予定も、場所の前の名前をゲストとして数える */
// 2026-11-30 佐々木美香トレーナー「スケジュールが同期されたが、私のトレーニング数・時間が数えられない」：
//   ① 予定の文に、知っているゲストの名前（担当ゲスト一覧の名前・名前あわせの漢字の名前）があればトレーニングとして数える（「さん」がなくても）
//   ② まだ取り込んでいないGoogleカレンダーの予定（📅、見るだけ）も、同じ決まりで数える（取り込んだ予定・予約と同じ日・同じ時刻のものは2重にしない）
//   ③ 数えなかった自分の予定は、成績の下に「数えていない予定」として出す（予定を押して「トレーニングの種類」をえらぶと数える）
const NOT_TR=/^(休|休憩|有休|有給)|会議|ミーティング|MTG|mtg|研修|打ち?合わ?せ|面談|面接|掃除|清掃|買い?出し|チラシ|ポスティング|勉強会|移動|休み|病院|通院|歯医者|ランチ|昼食|お昼/;
function gKnown(){if(D._gk&&D._gk.at===D.at)return D._gk.L;const L=new Set();(D.gs||[]).forEach(g=>{const n=nz(g&&g.name);if(n.length>=2&&!gIsStaff(n))L.add(n)});Object.entries(D.gname||{}).forEach(([k,v])=>{if(v==='=')return;[k,v].forEach(x=>{x=nz(x);if(x.length>=2&&!gIsStaff(x))L.add(x)})});D._gk={at:D.at,L:[...L]};return D._gk.L}
const trLike=t=>{const x=String(t.text||'');if(NOT_TR.test(x))return false;if(t.prog||progKey(x)||['rai','late'].includes(t.mk)||/(さん|様|さま)/.test(x)||new RegExp(G_PL).test(x))return true;const n=nz(x);return gKnown().some(g=>n.includes(g))};
function trItems(name,mon,all){const td=today(),bk=(D.bkAll||D.bk).filter(b=>same(b.tr,name)&&b.date&&b.date.startsWith(mon)&&bkDone(b)&&b.st!=='fu');
  const mine=D.shifts.filter(t=>t.kind==='task'&&same(t.name,name)&&t.date&&t.date.startsWith(mon)&&t.date<=td&&!['fu','cxl'].includes(t.mk));
  const tk=mine.filter(trLike),skip=mine.filter(t=>!trLike(t)&&!/^(休|休憩)/.test(t.text||''));
  // ② 取り込んでいないGoogleカレンダーの予定（終日の予定は数えない）
  const gids=new Set(D.shifts.map(t=>t.gid).filter(Boolean)),used=new Set([...bk.map(b=>b.date+'|'+toMin(b.time||'')),...mine.filter(t=>t.s).map(t=>t.date+'|'+toMin(t.s))]);
  (D.gev||[]).filter(g=>same(g.n,name)&&g.date&&g.date.startsWith(mon)&&g.date<=td&&!g.allDay&&!gids.has(g.id+':'+g.date)&&!used.has(g.date+'|'+toMin(g.s))).forEach(g=>{const t={date:g.date,s:g.s,e:g.e,text:g.text,g:1};used.add(g.date+'|'+toMin(g.s));(trLike(t)?tk:skip).push(t)});
  return all?{bk,tk,skip}:{bk,tk}}
function trCount(name,mon){const {bk,tk}=trItems(name,mon);
  const gs=new Set();bk.forEach(b=>{if(b.gname)gs.add(nz(b.gname))});tk.forEach(t=>{const g=tkGuest(t.text);if(g&&!gIsStaff(g))gs.add(g)});
  const n=bk.length+tk.length;return {n,g:gs.size,x:n*TR_XP+gs.size*GU_XP}}
// 🏅 活動のEXP：写真館 +50（1日3回まで）・掲示板 +30（20字以上か写真つき、1日3回まで）・blog +100（本文100字以上、1日1回まで）
const ACT={photo:['📷 写真館に投稿','写真・動画',50,3,1],board:['📌 掲示板に書きこみ','20字以上か写真つき',30,3,20],blog:['📝 blogを書いた','本文100字以上',100,1,100]};
function actCount(L){const c={photo:0,board:0,blog:0},per={};(L||[]).forEach(z=>{const a=ACT[z.kind];if(!a||(+z.len||0)<a[4])return;const k=z.kind+'|'+(z.t?new Date(+z.t+324e5).toISOString().slice(0,10):z.date);/* 1日の上限は書いた時刻（日本時間）で数える */per[k]=(per[k]||0)+1;if(per[k]<=a[3])c[z.kind]++});return c}
function actBox(){const mon=monOf(today()),rows=STAFF().map(n=>{const c=actCount((D.actMon||[]).filter(z=>same(z.name,n)));return {name:n,c,x:Object.keys(ACT).reduce((a,k)=>a+c[k]*ACT[k][2],0)}}).sort((a,b)=>b.x-a.x);
  let r=0,prev=null;rows.forEach((z,i)=>{if(!prev||z.x!==prev.x)r=i+1;z.r=r;prev=z});
  return `<div class="ksrk"><h4>🏅 今月の活動番付（${+mon.slice(5)}月）</h4><table><thead><tr><th>順位</th><th>番付</th><th style="text-align:left">名前</th><th title="写真館">📷</th><th title="掲示板">📌</th><th title="blog">📝</th><th>EXP</th></tr></thead><tbody>${rows.map(z=>`<tr class="${z.r===1&&z.x?'r1':''}${same(z.name,TNm())?' me':''}"><td>${z.x?z.r+'位':'—'}</td><td><span class="bz">${z.x?(BANZ[z.r-1]||'前頭'+(z.r-4)):'—'}</span></td><td class="n">${E(z.name)}</td><td>${z.c.photo}</td><td>${z.c.board}</td><td>${z.c.blog}</td><td><b>${z.x}</b></td></tr>`).join('')}</tbody></table>
   <div class="ksnote">📷＝写真館・📌＝掲示板・📝＝blog の回数。トレーナー・看護師が、写真館に投稿 +${ACT.photo[2]}EXP（1日${ACT.photo[3]}回まで）・掲示板に書きこみ +${ACT.board[2]}EXP（20字以上か写真つき、1日${ACT.board[3]}回まで）・blogを書く +${ACT.blog[2]}EXP（本文100字以上、1日${ACT.blog[3]}回まで）。このEXPはスタッフLvにも入ります。</div></div>`}
function rankBox(){const mon=monOf(today()),rows=STAFF().map(n=>Object.assign({name:n},trCount(n,mon))).sort((a,b)=>b.n-a.n||b.x-a.x);
  let r=0,prev=null;rows.forEach((z,i)=>{if(!prev||z.n!==prev.n||z.x!==prev.x)r=i+1;z.r=r;prev=z});
  return `<div class="ksrk"><h4>🏆 今月のトレ数番付（${+mon.slice(5)}月）</h4><table><thead><tr><th>順位</th><th>番付</th><th style="text-align:left">トレーナー</th><th>トレ数</th><th>ゲスト数</th><th>EXP</th></tr></thead><tbody>${rows.map(z=>`<tr class="${z.r===1&&z.n?'r1':''}${same(z.name,TNm())?' me':''}"><td>${z.n?z.r+'位':'—'}</td><td><span class="bz">${z.n?(BANZ[z.r-1]||'前頭'+(z.r-4)):'—'}</span></td><td class="n">${E(z.name)}</td><td>${z.n}</td><td>${z.g}</td><td><b>${z.x}</b></td></tr>`).join('')}</tbody></table>
   <div class="ksnote">トレーニング1件 +${TR_XP}EXP・担当したゲスト1人 +${GU_XP}EXP（今月）。来館・遅刻と、過ぎた本予約を数えます（欠席・キャンセルは数えません）。自分の予定・Googleカレンダーの予定は、種類マーク・入室マーク・「〇〇さん」・ゲストの名前があるものを数えます（会議・休憩・研修などは数えません）。毎月1日から数えなおします（スタッフLvには、予約・トレーニングの予定1件 +10EXP がずっと入ります）。</div></div>`}
// 📊 トレーナー成績（2026-11-29 MITSUさん「各トレーナーの担当ゲストは何人か？トレーニングした時間は何時間か？回数は？全体のそれぞれの項目の比率は？」）
//   担当ゲスト＝担当ゲスト一覧（guests）の担当（同じ名前は1人）。時間・回数＝トレ数番付と同じ数え方（予約の来館・遅刻・過ぎた本予約＋トレーニングの予定）の今月／先月。
//   比率＝トレーナー全員の合計に対する割合。代表者は別の行で、合計・比率に入れない（ルール8）。
//   読みこみは増やさない（スタッフルームが前から読んでいる予約・予定・担当ゲストで数える）。トレーナーだけ（ゲストには出さない）。コース名は使わない。
const tkMin=t=>{const a=toMin(t.s),b=toMin(t.e);return a!=null&&b!=null&&b>a?Math.min(b-a,240):60};
const gsOf=name=>{const s=new Set();(D.gs||[]).forEach(g=>{if(g&&g.name&&same(g.coach,name)&&!g.leftAt&&!g.left)s.add(nz(g.name))});return s.size};
function seiRow(name,mon){const {bk,tk}=trItems(name,mon);return {name,g:gsOf(name),n:bk.length+tk.length,m:bk.reduce((a,b)=>a+(+b.min||60),0)+tk.reduce((a,t)=>a+tkMin(t),0)}}
// ③ 自分の予定で、トレーニングとして数えていないもの（どうすれば数えるかを出す）
function skipBox(mon){const me0=TNm();if(!me0||!STAFF().some(n=>same(n,me0)))return '';const {skip}=trItems(me0,mon,1);if(!skip.length)return '';
  return `<details class="kqsei-skip"><summary>⚠ ${E(me0)}さんの予定で、トレーニングとして数えていないもの ${skip.length}件</summary><div class="ksnote">ゲストとのトレーニングなら、👔 スタッフルーム →［📅 スケジュール］→［📋 全体］で、その予定を押して<b>「トレーニングの種類（マーク）」</b>をえらんで保存すると数えます。Googleカレンダーの予定は、題名に「〇〇さん」か「加圧」「ヨガ」などを入れると数えます。会議・休憩・研修などは数えません（そのままでOK）。</div><ul>${skip.slice(0,30).map(t=>`<li>${E(jpDay(t.date))} ${E(t.s||'')} ${E(String(t.text||'').slice(0,30))}${t.g?' <small>📅</small>':''}</li>`).join('')}</ul></details>`}
const SEIK={g:['👥 担当ゲスト','人'],m:['⏱ トレーニング時間','時間'],n:['🏋 トレーニング回数','回']};
function seiBox(mon,k){k=SEIK[k]?k:'n';const rows=STAFF().map(n=>seiRow(n,mon)).sort((a,b)=>b[k]-a[k]||b.n-a.n);
  const tot={g:0,m:0,n:0};rows.forEach(z=>{tot.g+=z.g;tot.m+=z.m;tot.n+=z.n});
  const pc=(v,t)=>t?Math.round(v/t*1000)/10:0,val=(z,x)=>x==='m'?hrs(z.m):String(z[x]);
  const cell=(z,x)=>`<td><b>${val(z,x)}</b><small>${pc(z[x],tot[x])}%</small></td>`;
  const own=seiRow(OWNER_NM,mon),ownOn=own.g||own.n;
  const mx=Math.max(1,...rows.map(z=>z[k]));
  const bars=rows.map(z=>{const p=pc(z[k],tot[k]);return `<li><span class="n">${E(z.name)}</span><span class="bw"><i style="width:${z[k]?Math.max(2,z[k]/mx*100):0}%"></i></span><span class="v">${val(z,k)}${SEIK[k][1]==='時間'?'h':SEIK[k][1]}・${p}%</span></li>`}).join('');
  return `<div class="kqsei-sw" role="group" aria-label="期間">${['cur','prev'].map((w,i)=>{const m2=i?addMon(monOf(today()),-1):monOf(today());return `<button type="button" data-kqsei-m="${w}" aria-pressed="${m2===mon}" class="${m2===mon?'on':''}">${i?'先月':'今月'}（${+m2.slice(5)}月）</button>`}).join('')}</div>
<div class="kqsei-t"><table><thead><tr><th style="text-align:left">トレーナー</th><th>👥 担当<br>ゲスト</th><th>⏱ 時間</th><th>🏋 回数</th></tr></thead><tbody>
${rows.map(z=>`<tr class="${same(z.name,TNm())?'me':''}"><td class="n">${E(z.name)}</td>${cell(z,'g')}${cell(z,'m')}${cell(z,'n')}</tr>`).join('')}
<tr class="tot"><td class="n">合計<small>（${rows.length}人）</small></td><td><b>${tot.g}</b><small>100%</small></td><td><b>${hrs(tot.m)}</b><small>100%</small></td><td><b>${tot.n}</b><small>100%</small></td></tr>
</tbody></table></div>
${skipBox(mon)}${ownOn?`<div class="kqsei-own">👑 代表者 ${E(OWNER_NM)}：担当ゲスト ${own.g}人・${hrs(own.m)}時間・${own.n}回<small>（代表者はトレーナーとは別。合計と比率には入れていません）</small></div>`:''}
<h4>📊 グラフ：${SEIK[k][0]}の比率</h4>
<div class="kqsei-sw" role="group" aria-label="グラフの項目">${Object.keys(SEIK).map(x=>`<button type="button" data-kqsei-k="${x}" aria-pressed="${x===k}" class="${x===k?'on':''}">${SEIK[x][0]}</button>`).join('')}</div>
<ul class="kqsei-g">${bars}</ul>
<div class="ksnote">時間は「時間」（小数1けた、1.5＝1時間30分）。下の小さい数字＝トレーナー全員の合計に対する割合。<br>担当ゲスト＝「👥 担当ゲスト」の一覧の今の人数（同じ名前は1人）。時間・回数＝${+mon.slice(5)}月のトレーニング（予約の来館・遅刻、過ぎた本予約、トレーニングの予定。欠席・キャンセルは数えません）。トレ数番付と同じ数え方です。</div>`}
// 予約の状態マーク（入室・遅刻・欠席・キャンセル）。予約の担当トレーナーと代表者が押せる。保存したら1件だけ画面を直す
async function bkMark(i,mk,o){const b=(D.bkAll||[]).find(x=>x.id===i.id);if(!b)return;let ch;
  if(mk==='rai')ch={st:'rai',late:false,inAt:b.inAt||Date.now(),inBy:TNm()};else if(mk==='late')ch={st:'rai',late:true,inAt:b.inAt||Date.now(),inBy:TNm()};
  else if(mk==='fu'){if(!confirm(`${b.gname}さんを「欠席（来なかった）」にしますか？`))return;ch={st:'fu',late:false,fuBy:TNm()}}
  else if(mk==='cxl'){const w=prompt('キャンセルの理由（ゲストにも届きます）','');if(w===null)return;if(!w.trim()){alert('理由を書いてください');return}ch={st:'tori',late:false,cwhy:w.trim(),cBy:TNm(),cAt:Date.now()}}
  else if(mk==='back'){ch={st:'kaku',late:false}}else return;
  try{await db().doc('bookings/'+b.id).update(ch);Object.assign(b,ch);D.bk=D.bkAll.filter(x=>!['tori','cxl'].includes(x.st));if(o)o.remove();say(`${b.gname}さん：${mk==='back'?'本予約にもどしました':SM[mk][1]}`);draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}
// ゲストのコース（トレーナーだけが見られる guests の plan）。⚠ ゲストに見える所（ゲスト画面・メッセージ・通知・LINE・印刷・予定表の一覧）には絶対に出さない（2026-11-28 MITSUさん）
const planOf=g=>{const x=(D.gs||[]).find(z=>nz(z.name)===nz(g));return x&&x.plan||null};
const planTx=p=>p?[p.c,p.m?p.m+'か月':'',p.n?(+p.n===1?'初回':p.n+'回目の継続'):''].filter(Boolean).join('・'):'';
function taskView(key){const i=VIT[key];if(!i)return;
  if(i.task&&i.mine){const z=D.shifts.find(x=>x.id===i.id);if(z)return taskForm({edit:z})}
  const o=ov(`<h3>${E(i.n)}　${E(jpDay(i.k))}</h3><div class="ksf"><p style="font-size:16px;line-height:1.7;margin:4px 0"><b>${E(i.allDay?'終日':i.s+'〜'+i.e)}</b><br>${i.g?'📅 ':''}${i.pk&&PM[i.pk]?PM[i.pk][0]+' '+PM[i.pk][1]+'　':''}${E(i.text)}${i.mk&&SM[i.mk]?`<br>${SM[i.mk][0]} ${SM[i.mk][1]}`:''}${i.bk&&planTx(planOf(i.gname))?`<br>📝 コース：${E(planTx(planOf(i.gname)))}`:''}${i.pl?`<br>場所：${E(i.pl)}`:''}${i.bk&&['kari','gok','hen'].includes(i.st)?'<br>（仮予約）':''}</p>${i.bk&&i.mine&&['kaku','rai','fu','gok'].includes(i.st)?`<div class="ksnote">マークをつける（押すとすぐ保存します）</div><div class="ksmk">${['rai','late','fu','cxl'].map(k=>`<button type="button" data-bm="${k}" class="${i.mk===k?'on':''}">${SM[k][0]} ${SM[k][1]}</button>`).join('')}${i.st!=='kaku'?'<button type="button" data-bm="back">↩ 本予約にもどす</button>':''}</div>`:''}${i.g?'<div class="ksnote">Googleカレンダーの予定です（直すのはGoogleカレンダーで）。</div>':i.bk?'<div class="ksnote">トレーニング予約から自動で入っています（日時を直すのは［📅 トレーニング予約］で）。</div>':''}</div>`);
  o.querySelectorAll('[data-bm]').forEach(b=>b.onclick=()=>bkMark(i,b.dataset.bm,o))}
async function taskCopy(){const k=X.date||today(),src=addD(k,-7);const mine=isOwn()?STAFF():[TNm()];const L=D.shifts.filter(s=>s.kind==='task'&&s.date===src&&mine.some(n=>same(n,s.name)));
  if(!L.length){alert(`${jpDay(src)} の予定がありません`);return}if(!confirm(`${jpDay(src)} の予定 ${L.length}件を ${jpDay(k)} にコピーしますか？`))return;
  try{for(const s of L){if(taskOf(s.name,k).some(x=>x.s===s.s&&x.text===s.text))continue;await db().collection('shifts').add({name:s.name,date:k,s:s.s,e:s.e,kind:'task',text:s.text||'',pl:s.pl||'',by:TNm(),byUid:uid(),t:Date.now()})}await load(1);say('📄 コピーしました');draw()}catch(e){alert('コピーできませんでした：'+(e.code||e.message||e))}}
function allPrint(){const k=X.date||today(),d=dObj(k);const o=ov(`<div class="ksallp"><h2 style="text-align:center;margin:4px 0 10px;font-size:20px">${d.getMonth()+1}月${d.getDate()}日（${WD[d.getDay()]}）　全体スケジュール</h2><div class="ksall pr">${STAFF().map(n=>allCol(n,k,1)).join('')}</div></div><div class="row"><button type="button" class="on" data-p>🖨 印刷する（PDFにも保存できます）</button></div>`,'kswide');
  o.querySelector('[data-p]').onclick=()=>{document.body.classList.add('kqprint');setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('kqprint'),500)},100)};
  const x=o.querySelector('.x');const c0=x.onclick;x.onclick=()=>{document.body.classList.remove('kqprint');c0()}}

// ---------- 📊 勤怠 ----------
function vAtt(){const td=today(),mon=X.mon||monOf(td);const own=isOwn();const who=own?(X.ow||TNm()):TNm();
  const works=same(who,TNm())?D.work:D.allWork.filter(w=>same(w.name,who));const ms=monthSum(who,mon,works);
  const rows=monDays(mon).filter(k=>k===td||works.some(w=>w.date===k)||shiftOf(who,k).length||sessMin(who,[k]).n);
  return `<div class="ksbar"><button type="button" class="nav" data-mm="-1" aria-label="前の月">‹</button><b>${mon.slice(0,4)}年${+mon.slice(5)}月</b><button type="button" class="nav" data-mm="1" aria-label="次の月">›</button>
    ${own?`<select data-ow aria-label="スタッフをえらぶ">${STAFF().concat([OWNER_NM]).map(n=>`<option ${same(n,who)?'selected':''}>${E(n)}</option>`).join('')}</select>`:''}</div>
   <div class="ksc"><h3>${E(who)}さん　${+mon.slice(5)}月のまとめ</h3>
    <div class="ksnums"><div><b>${ms.days}日</b>出勤</div><div><b>${hrs(ms.wm)}h</b>勤務（休憩をのぞく）</div><div><b>${hrs(ms.ot)}h</b>残業（1日8hこえ）</div>
     <div><b>${hrs(ms.br)}h</b>休憩</div><div><b>${ms.late}回</b>遅刻（シフトより${LATE}分〜）</div><div><b>${hrs(ms.plan)}h</b>シフト予定</div>
     <div><b>${ms.se.n}回</b>トレーニング・レッスン</div><div><b>${hrs(ms.se.m)}h</b>その時間${ms.se.on?`<br>うち💻${ms.se.on}回`:''}</div><div><b>${ms.rate}%</b>勤務のうち<br>トレ・レッスン</div></div>
    ${!ms.plan&&ms.se.n?`<div class="ksnote">シフト予定が0.0hなのは、［📅 スケジュール］にシフト（出勤の時間）が入っていないためです。トレーニング・レッスンの回数と時間は、予約とスケジュールの予定（Googleカレンダー📅をふくむ）から数えています。</div>`:''}
    ${ms.brShort?`<div class="ksflag org">☕ 休憩が少ない日が ${ms.brShort}日 あります（6時間こえ→45分、8時間こえ→60分）</div>`:''}
    <div class="ksbar"><button type="button" class="ksbtn sm" data-csv="me">📥 CSV（Excel）で出す</button>${own?'<button type="button" class="ksbtn sm g" data-csv="all">📥 スタッフ全員のCSV</button>':''}${same(who,TNm())?'<button type="button" class="ksbtn w sm" data-fix="new">＋ 打刻をわすれた日を追加</button>':''}</div></div>
   <div class="kswrap"><table class="kstbl"><thead><tr><th>日</th><th>シフト</th><th>出勤</th><th>退勤</th><th>休憩</th><th>勤務</th><th>残業</th><th>トレ<br>レッスン</th><th></th></tr></thead><tbody>
   ${rows.map(k=>{const w=works.find(x=>x.date===k),s=workShift(who,k),off=shiftOf(who,k).find(x=>/off/.test(x.kind||'')),se=sessMin(who,[k]),m=workMin(w),lt=lateOf(w,who);
     return `<tr class="${isClosed(k)?'cl':''} ${k===td?'td':''}"><td>${dObj(k).getDate()}<br>${WD[wdOf(k)]}</td><td>${s?`${E(s.s)}<br>${E(s.e)}`:off?'休み':''}</td>
      <td>${w&&w.in?hm(w.in)+(w.place==='online'?'<br>💻':''):''}${lt?`<br><span style="color:#e8452c;font-size:10.5px">遅刻${lt}分</span>`:''}</td><td>${w&&w.out?hm(w.out):w&&w.in?(k===td?'出勤中':'<span style="color:#e8452c">未</span>'):''}</td>
      <td>${w&&w.in?fmtM(brMin(w)):''}</td><td><b>${w&&w.in?fmtM(m):''}</b></td><td>${m>OT_DAY?`<span style="color:#e8452c">${fmtM(m-OT_DAY)}</span>`:''}</td><td>${se.n?`${se.n}回<br><small>${fmtM(se.m)}</small>`:''}</td>
      <td>${same(who,TNm())||own?`<button type="button" class="ksbtn w sm" data-fix="${k}" aria-label="${jpDay(k)}の打刻をなおす">✏</button>`:''}${w&&w.ed&&w.ed.length?`<br><small title="${E(w.ed.map(x=>`${new Date(x.t).toLocaleString('ja-JP')} ${x.by}：${x.why}`).join(' / '))}">修正${w.ed.length}</small>`:''}</td></tr>`}).join('')}
   </tbody></table></div>
   <div class="ksnote">「トレ・レッスン」は担当したトレーニング予約（来館・本予約）から自動で数えます（💻オンライン・Zoomもふくむ）。残業は1日8時間をこえた分です。<br>✏ でなおすと「いつ・だれが・なぜ」なおしたかが記録に残ります。</div>`}
function fixForm(k){const own=isOwn(),who=own?(X.ow||TNm()):TNm();const isMe=same(who,TNm());const newDay=k==='new';const d0=newDay?addD(today(),-1):k;
  const works=isMe?D.work:D.allWork.filter(w=>same(w.name,who));const w=works.find(x=>x.date===d0);
  const t2=t=>t?`${P2(new Date(t).getHours())}:${P2(new Date(t).getMinutes())}`:'';
  if(!isMe&&!w){alert('この日の打刻はまだありません（打刻をわすれた日の追加は本人がします）');return}
  const o=ov(`<h3>✏ 打刻をなおす</h3><p style="font-size:13px">${E(who)}さん</p><div class="ksf">
   <label>日付<input id="fxd" type="date" value="${d0}" ${newDay?'':'disabled'}></label>
   <div class="row2"><label>出勤<input id="fxi" type="time" value="${t2(w&&w.in)}"></label><label>退勤<input id="fxo" type="time" value="${t2(w&&w.out)}"></label></div>
   <label>休憩（分）<input id="fxb" type="number" min="0" step="5" value="${w?Math.round(brMin(w)):60}"></label>
   <label>場所<select id="fxp"><option value="studio">🏠 スタジオ</option><option value="online" ${w&&w.place==='online'?'selected':''}>💻 オンライン（Zoom・在宅）</option></select></label>
   <label>なおす理由（かならず）<input id="fxw" maxlength="120" placeholder="例：退勤を押しわすれた"></label>
   <button type="button" class="ksbtn" id="fxok">保存する</button>
   ${w&&w.ed&&w.ed.length?`<div class="ksnote"><b>なおした記録</b><br>${w.ed.map(x=>`${E(new Date(x.t).toLocaleString('ja-JP'))}　${E(x.by)}：${E(x.why)}（前：${E(x.was||'')}）`).join('<br>')}</div>`:''}</div>`);
  o.querySelector('#fxok').onclick=async()=>{const d=o.querySelector('#fxd').value,ti=o.querySelector('#fxi').value,to=o.querySelector('#fxo').value,bm=Math.max(0,+o.querySelector('#fxb').value||0),why=o.querySelector('#fxw').value.trim(),pl=o.querySelector('#fxp').value;
    if(!d||!ti){alert('日付と出勤の時刻を入れてね');return}if(d>today()){alert('先の日はなおせません');return}if(!why){alert('なおす理由を書いてね');return}
    let tin=at(d,ti),tout=to?at(d,to):null;if(tout&&tout<=tin)tout+=864e5;// 日をまたいだ
    const ex=works.find(x=>x.date===d);const was=ex&&ex.in?`${hm(ex.in)}〜${ex.out?hm(ex.out):''} 休憩${Math.round(brMin(ex))}分`:'なし';
    const u=ex?ex.uid:uid();const doc={uid:u,name:ex?ex.name:TNm(),date:d,in:tin,out:tout,br:ex?ex.br||[]:[],brFix:bm,place:pl,memo:ex&&ex.memo||'',ed:(ex&&ex.ed||[]).concat([{t:Date.now(),by:TNm(),why,was}]),t:ex&&ex.t||Date.now()};
    try{await db().doc('work/'+wid(d,u)).set(doc);if(same(doc.name,TNm())&&d===today())await setNow(tout?'out':'in',pl);o.remove();await load(1);say('✏ 打刻をなおしました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}
function csv(all){const mon=X.mon||monOf(today());const q=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`;
  const head=['スタッフ','日付','曜日','場所','シフト','出勤','退勤','休憩(分)','勤務(時間)','残業(時間)','遅刻(分)','トレーニング・レッスン(回)','うちオンライン(回)','トレーニング・レッスン(時間)','なおした理由'];
  const names=all?STAFF().concat([OWNER_NM]):[isOwn()?(X.ow||TNm()):TNm()];const lines=[head.map(q).join(',')];const sum=[];
  names.forEach(n=>{const works=same(n,TNm())&&!all?D.work:(isOwn()?D.allWork:D.work).filter(w=>same(w.name,n));let any=0;
    monDays(mon).forEach(k=>{const w=works.find(x=>x.date===k),s=workShift(n,k),off=shiftOf(n,k).find(x=>/off/.test(x.kind||'')),se=sessMin(n,[k]);if(!w&&!s&&!se.n&&!off)return;any=1;const m=workMin(w);
      lines.push([n,k,WD[wdOf(k)],w&&w.in?(w.place==='online'?'オンライン':'スタジオ'):'',s?`${s.s}-${s.e}`:off?'休み':'',w&&w.in?hm(w.in):'',w&&w.out?hm(w.out):'',w&&w.in?Math.round(brMin(w)):'',w&&w.in?hrs(m):'',m>OT_DAY?hrs(m-OT_DAY):'',lateOf(w,n)||'',se.n||'',se.on||'',se.n?hrs(se.m):'',w&&w.ed?w.ed.map(x=>x.why).join(' / '):''].map(q).join(','))});
    if(any||!all){const ms=monthSum(n,mon,works);sum.push([n,ms.days,hrs(ms.wm),hrs(ms.ot),hrs(ms.br),ms.late,hrs(ms.plan),ms.se.n,hrs(ms.se.m),ms.rate+'%'].map(q).join(','))}});
  lines.push('');lines.push(['まとめ','出勤日数','勤務(時間)','残業(時間)','休憩(時間)','遅刻(回)','シフト予定(時間)','トレーニング・レッスン(回)','トレーニング・レッスン(時間)','勤務のうちトレ・レッスン'].map(q).join(','));sum.forEach(s=>lines.push(s));
  const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`勤怠_${mon}${all?'_全員':'_'+names[0]}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);say('📥 CSVを作りました')}

// ---------- 💖 げんき（モチベーション）----------
const TK={iwai:['🎉','おめでとう'],thx:['😊','ありがとう'],nice:['👏','ナイス！'],help:['💪','たすかった！'],cute:['🌸','すてき！'],grow:['🌱','成長してる！']};
function vMoti(){const me0=TNm(),td=today(),mon=monOf(td);const ex=expOf(me0,D.work,D.moti,D.goals),lv=lvOf(ex.x),tt=titleOf(lv),nx=lvNext(lv),pv=lvNext(lv-1);
  const bc=badgeCtx(me0,D.work,D.moti,D.goals);const g=D.goals.find(x=>x.mon===mon)||{items:[]};
  const m14=Array.from({length:14},(_,i)=>addD(td,i-13)).map(k=>{const ms=D.moti.filter(m=>m.date===k);return ms.length?motiAvg(ms):null});
  const thF=X.thF,list=D.thanks.filter(t=>thF==='me'?same(t.to,me0):thF==='sent'?same(t.from,me0):true).sort((a,b)=>b.t-a.t).slice(0,40);
  const got=D.thanks.filter(t=>same(t.to,me0)).length,gotM=D.thanks.filter(t=>same(t.to,me0)&&t.date.startsWith(mon)).length;
  return `<div class="ksc"><div class="kslv"><div class="em" aria-hidden="true">${tt[1]}</div><div style="flex:1"><small style="color:#6a5a75">${E(me0)}さんのスタッフレベル</small><br><b>Lv${lv}　${tt[2]}</b>
    <div class="ksprog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((ex.x-pv)/(nx-pv)*100)}" aria-label="次のレベルまで"><i style="width:${Math.min(100,Math.round((ex.x-pv)/(nx-pv)*100))}%"></i></div><small style="color:#6a5a75">${ex.x} EXP　次のLvまで あと${nx-ex.x}</small></div></div>
    <details style="margin-top:6px"><summary style="font-size:13px;font-weight:800;color:#5b2a75;cursor:pointer">EXPのもらい方</summary><ul class="ksl">${ex.det.map(d=>`<li><b>${d[1]}</b><span>${d[0]} <small>${d[2]}</small></span></li>`).join('')}</ul></details></div>
  <div class="ksc"><h3>🥕 お野菜十勇士バッジ（${BADGES.filter(b=>b[3](bc)).length}/10）</h3><div class="ksbdg">${BADGES.map(b=>{const ok=b[3](bc);return `<div class="${ok?'':'no'}" title="${E(b[2])}" aria-label="${E(heroName(b[0]))}の${E(b[1])}バッジ　${ok?'ゲット':'まだ'}　条件：${E(b[2])}"><canvas data-hero="${b[0]}"></canvas><b>${E(b[1])}</b>${E(b[2])}</div>`}).join('')}</div></div>
  <div class="ksc"><h3>💖 わたしの元気（14日）</h3><div class="kssp" aria-label="14日の元気とやる気の平均">${m14.map(a=>`<i class="${a==null?'':a<=2?'lo':a>=4?'hi':''}" style="height:${a==null?2:Math.round(a/5*100)}%" title="${a==null?'なし':a.toFixed(1)}"></i>`).join('')}</div>
   <div class="ksnote" style="margin:0">出勤・退勤のときの「からだの元気」と「こころのやる気」の平均です。<button type="button" class="ksbtn w sm" data-act="mood">いまの気分をつける</button></div>
   ${(()=>{const l=D.moti.filter(m=>m.w).sort((a,b)=>b.t-a.t).slice(0,3);return l.length?`<ul class="ksl">${l.map(m=>`<li><b>${FACE[Math.round(((+m.g||0)+(+m.y||0))/2)]||''}</b><span>${E(m.w)}<br><small>${jpDay(m.date)} ${m.ph==='in'?'出勤':'退勤'}</small></span></li>`).join('')}</ul>`:''})()}</div>
  <div class="ksc"><h3>🎯 ${+mon.slice(5)}月のわたしの目標</h3>
   ${(g.items||[]).length?`<ul class="ksl">${g.items.map((it,i)=>`<li><b><input type="checkbox" data-gi="${i}" ${it.done?'checked':''} aria-label="${E(it.x)} 達成"></b><span style="${it.done?'text-decoration:line-through;color:#7a8460':''}">${E(it.x)}${it.done?` <small>🎉 ${E(jpDay(it.dt||td))} 達成 +30EXP</small>`:''}</span><button type="button" class="ksbtn w sm" data-gdel="${i}" aria-label="この目標を消す">✕</button></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">今月の目標を3つまで決めよう。達成するとEXP+30！</div>'}
   ${(g.cheer||[]).length?`<div class="ksmsg" style="background:#f3ffe0;border-color:#8cc63f">👑 ${g.cheer.map(c=>`${E(c.text)} <small>— ${E(c.by)}</small>`).join('<br>')}</div>`:''}
   ${(g.items||[]).length<3?`<div class="ksbar"><input id="gnew" maxlength="60" placeholder="例：新規のゲストさんを3人担当する" style="flex:1;min-width:0;border-radius:10px" aria-label="新しい目標"><button type="button" class="ksbtn sm" data-act="gadd">追加</button></div>`:''}
   <div class="ksnote" style="margin:0">目標は本人と運営代表責任者だけが見られます。</div></div>
  ${vMotiPlus()}`}
function thxForm(to0,text0,kind0){const me0=TNm(),stt={kind:kind0&&TK[kind0]?kind0:'thx'};const o=ov(`<h3>😊 ありがとうを送る</h3><div class="ksf">
   <label>だれに？<select id="tkto">${STAFF().concat([OWNER_NM]).filter(n=>!same(n,me0)).map(n=>`<option ${same(n,to0)?'selected':''}>${E(n)}</option>`).join('')}</select></label>
   <div role="radiogroup" aria-label="種類" style="display:flex;flex-wrap:wrap;gap:4px">${Object.entries(TK).map(([k,l])=>`<button type="button" role="radio" aria-checked="${k===stt.kind}" data-tk="${k}" class="ksbtn ${k===stt.kind?'':'w'} sm">${l[0]} ${l[1]}</button>`).join('')}</div>
   <label>メッセージ<textarea id="tktx" rows="3" maxlength="200" placeholder="例：今日の受付、かわってくれて本当にたすかりました！">${E(text0||'')}</textarea></label>
   <button type="button" class="ksbtn g" id="tkok">送る</button></div>`);
  o.querySelectorAll('[data-tk]').forEach(b=>b.onclick=()=>{stt.kind=b.dataset.tk;o.querySelectorAll('[data-tk]').forEach(x=>{x.classList.toggle('w',x!==b);x.setAttribute('aria-checked',x===b)})});
  o.querySelector('#tkok').onclick=async()=>{const to=o.querySelector('#tkto').value,text=o.querySelector('#tktx').value.trim();if(!text){alert('ひとこと書いてね');return}
    const b=o.querySelector('#tkok');b.disabled=true;try{await db().collection('thanks').add({from:me0,fromUid:uid(),to,kind:stt.kind,text,date:today(),t:Date.now(),pk:{}});o.remove();await load(1);say(`😊 ${to}さんに「${TK[stt.kind][1]}」を送りました　+5EXP`);draw()}catch(e){alert('送れませんでした：'+(e.code||e.message||e));b.disabled=false}}}
async function goalSave(items,extra){const mon=monOf(today()),ref=db().doc(`sgoal/${mon}_${uid()}`),g=D.goals.find(x=>x.mon===mon);
  await ref.set(Object.assign({uid:uid(),name:TNm(),mon,items,t:Date.now()},g&&g.cheer?{cheer:g.cheer}:{},extra||{}));await load(1);draw()}

// ---------- 👑 元気レーダー（運営代表責任者だけ）----------
function vOwner(){const td=today(),mon=monOf(td);
  const cards=STAFF().map(n=>{const works=D.allWork.filter(w=>same(w.name,n)),motis=D.allMoti.filter(m=>same(m.name,n)),r=radar(n,works,motis),ms=monthSum(n,mon,works);
    const ln=D.now.find(x=>same(x.name,n)&&x.date===td);const g=D.allGoals.find(x=>same(x.name,n));const ones=D.one.filter(x=>same(x.name,n)).sort((a,b)=>b.t-a.t);
    const m14=Array.from({length:14},(_,i)=>addD(td,i-13)).map(k=>{const ms2=motis.filter(m=>m.date===k);return ms2.length?motiAvg(ms2):null});
    const lastW=motis.filter(m=>m.w).sort((a,b)=>b.t-a.t)[0];const red=r.f.some(f=>f[0]==='red');
    return {n,r,red,h:`<div class="${r.f.filter(f=>!/まだ記録/.test(f[1])).length?'warn':''}"><h4><span>${E(n)}　<small style="font-size:12px;color:${ln&&ln.st!=='out'?'#3f7d20':'#9a9a8a'}">${ln?(ln.st==='out'?'退勤':ln.st==='brk'?'☕休憩中':'出勤中'):'今日は未出勤'}</small></span><span style="font-size:22px">${r.a7==null?'—':FACE[Math.round(r.a7)]}</span></h4>
     <div class="kssp">${m14.map(a=>`<i class="${a==null?'':a<=2?'lo':a>=4?'hi':''}" style="height:${a==null?2:Math.round(a/5*100)}%"></i>`).join('')}</div>
     ${r.f.length?r.f.map(f=>`<span class="ksflag ${f[0]}">${E(f[1])}　<small>${E(f[2])}</small></span>`).join(''):'<span class="ksflag ok">🌿 いい調子です</span>'}
     <div style="font-size:12.5px;color:#5d6b43;margin:4px 0">今月：出勤${ms.days}日・勤務${hrs(ms.wm)}h・残業${hrs(ms.ot)}h・トレ/レッスン${ms.se.n}回・ありがとう${D.thanks.filter(t=>same(t.to,n)&&t.date.startsWith(mon)).length}回${lastW?`<br>💬「${E(lastW.w)}」<small>${jpDay(lastW.date)}</small>`:''}</div>
     ${g&&(g.items||[]).length?`<div style="font-size:12.5px">🎯 ${g.items.map(i=>`${i.done?'✅':'□'}${E(i.x)}`).join('　')} <button type="button" class="ksbtn w sm" data-cheer="${E(n)}">👑 応援コメント</button></div>`:'<div style="font-size:12px;color:#9a9a8a">🎯 今月の目標 まだ</div>'}
     <div class="ksbar"><button type="button" class="ksbtn g sm" data-thxto="${E(n)}">😊 ありがとうを送る</button><button type="button" class="ksbtn sm" data-one="${E(n)}">📝 1on1メモ</button></div>
     ${ones.length?`<details><summary style="font-size:12.5px;cursor:pointer">1on1メモ（${ones.length}）</summary><ul class="ksl">${ones.slice(0,8).map(x=>`<li><b>${E(x.date.slice(5))}</b><span>${E(x.text)}${x.next?`<br><small>次にやること：${E(x.next)}</small>`:''}</span></li>`).join('')}</ul></details>`:''}</div>`}});
  cards.sort((a,b)=>(b.red-a.red)||(b.r.f.filter(f=>!/まだ記録/.test(f[1])).length-a.r.f.filter(f=>!/まだ記録/.test(f[1])).length));const real=c=>c.r.f.filter(f=>!/まだ記録/.test(f[1])).length;const nW=cards.filter(c=>real(c)).length;
  return `${vOwnerPlus()}<div class="ksc" style="border-color:#f6c445;background:#fffdf2"><h3>👑 スタッフの元気レーダー</h3><div style="font-size:13px;line-height:1.6">⚠ 気にかけたい人：<b style="font-size:18px;color:#e8452c">${nW}人</b>／${cards.length}人<br>元気・やる気の平均、下がり方、休みなし、働きすぎ、休憩不足、ありがとうが届いていない、気になるひとこと を毎日チェックします。</div>
   <div class="ksnote" style="margin:4px 0 0">この画面は運営代表責任者だけが見られます。⚠ が出たら、まず声をかけて話を聞く・ありがとうを伝える・シフトを見直す、がおすすめです。</div></div>
   <div class="ksrad">${cards.map(c=>c.h).join('')}</div>`}
function oneForm(n){const o=ov(`<h3>📝 1on1メモ　${E(n)}さん</h3><div class="ksf"><label>日付<input id="ond" type="date" value="${today()}"></label><label>話したこと<textarea id="ont" rows="4" maxlength="600"></textarea></label><label>次にやること（なくてもOK）<input id="onn" maxlength="120"></label><button type="button" class="ksbtn" id="onok">保存する</button><div class="ksnote" style="margin:0">運営代表責任者だけが見られます（本人にも見えません）</div></div>`);
  o.querySelector('#onok').onclick=async()=>{const text=o.querySelector('#ont').value.trim();if(!text){alert('話したことを書いてね');return}try{await db().collection('s1on1').add({name:n,date:o.querySelector('#ond').value||today(),text,next:o.querySelector('#onn').value.trim(),t:Date.now()});o.remove();await load(1);say('📝 1on1メモを保存しました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}
function cheerForm(n){const g=D.allGoals.find(x=>same(x.name,n));if(!g)return;const o=ov(`<h3>👑 ${E(n)}さんの目標に応援コメント</h3><div class="ksf"><label>コメント<input id="chx" maxlength="120" placeholder="例：いい目標！応援してるよ"></label><button type="button" class="ksbtn" id="chok">送る</button></div>`);
  o.querySelector('#chok').onclick=async()=>{const t=o.querySelector('#chx').value.trim();if(!t)return;try{await db().doc('sgoal/'+g.id).update({cheer:(g.cheer||[]).concat([{by:TNm(),text:t,t:Date.now()}])});o.remove();await load(1);say('👑 応援コメントを送りました');draw()}catch(e){alert('送れませんでした：'+(e.code||e.message||e))}}}

// ===================== v205 モチベーションのしくみ 10こ（MITSUさん「全てを作って！」2026-11-24）=====================
// ① gThanks：ゲスト→トレーナーのありがとう  ② 担当ゲストの成長ニュース（予約の来館回数・からだ美人の自己ベスト）
// ③ 👑 今日のひとこと（声をかけたい3人＋文例）  ④ skills：スキルの木（他のスタッフか運営代表責任者が認定）
// ⑤ squest：チームの月間クエスト  ⑥ sreward/sredeem：ごほうび交換  ⑦ sidea：提案ボックス
// ⑧ シフトの希望休・交代募集（shifts.swapOpen）  ⑨ sprof：誕生日・入社日／担当の節目のお祝い  ⑩ scard：先月のふりかえりカード
const SKL=[['kaatsu','加圧トレーニング'],['machine','マシントレーニング'],['yoga','ヨガのレッスン'],['meal','食事セラピーのレッスン'],['kapala','カパラバティのトレーニング'],['online','オンライン（Zoom）'],['taiken','体験・初回の案内'],['sekkyaku','接客・声かけ'],['eigyo','チラシ営業・入会'],['kenko','体調の気づき・安全']];
const SKLV=['まだ','🌱 見習い','🌿 ひとりでできる','🌳 教えられる'];
const QK={thanks:'スタッフ＋ゲストのありがとうの数',ses:'みんなのトレーニング・レッスンの数',custom:'手で数える（入会の人数など）'};
const prevMon=()=>addMon(monOf(today()),-1);
const gtOf=name=>D.gThanks.filter(t=>same(t.to,name));
// ② 担当ゲストの成長（予約の来館の節目・からだ美人の体重の自己ベスト）
const MILE=[5,10,20,30,50,100,150,200,300];
function growthFor(name){const ev=[];const src=same(name,TNm())?D.bkMine:D.bk;const by={};
  src.filter(b=>same(b.tr,name)&&b.st==='rai').sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).forEach(b=>{const g=b.gname||'';by[g]=(by[g]||0)+1;if(MILE.includes(by[g]))ev.push({d:b.date,ic:'🏋',text:`${g}さん、あなたとの${by[g]}回目のトレーニング・レッスン！`})});
  const mine=new Set(D.gs.filter(g=>same(g.coach,name)).map(g=>nz(g.name)));if(mine.size){const per={};D.body.forEach(r=>{const g=nz(r.gname);if(!mine.has(g)||!r.v||!(+r.v.kg))return;(per[g]=per[g]||[]).push(r)});
   Object.entries(per).forEach(([g,rs])=>{rs.sort((a,b)=>(a.d||'').localeCompare(b.d||''));let mn=null;rs.forEach(r=>{const kg=+r.v.kg;if(mn!=null&&kg<=mn-0.1)ev.push({d:r.d,ic:'💗',text:`${rs[0].gname||g}さん、体重が自己ベスト ${kg}kg（あなたが担当）`});if(mn==null||kg<mn)mn=kg})})}
  return ev.filter(e=>e.d>addD(today(),-30)).sort((a,b)=>b.d.localeCompare(a.d))}
// ⑨ お祝い（今日）
function celebs(){const td=today(),md=td.slice(5),out=[];D.prof.forEach(p=>{if(p.bd===md)out.push({to:p.name,ic:'🎂',text:`今日は${p.name}さんのお誕生日！`});if(p.join&&p.join.slice(5)===md&&p.join<td){const y=+td.slice(0,4)-+p.join.slice(0,4);if(y>=1)out.push({to:p.name,ic:'🎉',text:`今日で${p.name}さんの入社${y}周年！`})}});
  const n=D.bkMine.filter(b=>same(b.tr,TNm())&&bkDone(b)).length;[100,300,500,1000,2000].forEach(m=>{const hit=D.bkMine.filter(b=>same(b.tr,TNm())&&bkDone(b)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))[m-1];if(hit&&hit.date>addD(td,-7))out.push({to:TNm(),ic:'🏅',text:`${TNm()}さんの担当トレーニング・レッスンが${m}回に！（${jpDay(hit.date)}）`,self:1})});return out}
// ⑥ ポイント
function spent(){const b=xbase();return Math.max(0,D.redeem.filter(r=>r.uid===uid()&&r.st!=='no').reduce((a,r)=>a+(+r.cost||0),0)-(b&&b.sp||0))}
// ⑤ クエストの進み
function questCur(q){if(!q)return 0;const mon=q.id;if(q.kind==='thanks')return D.thanks.filter(t=>(t.date||'').startsWith(mon)).length+D.gThanks.filter(t=>(t.date||'').startsWith(mon)).length;if(q.kind==='ses')return D.bk.filter(b=>(b.date||'').startsWith(mon)&&bkDone(b)).length;return +q.cur||0}
function questBox(){const mon=monOf(today()),q=D.quest.find(x=>x.id===mon);if(!q)return isOwn()?`<div class="ksc" style="border-color:#e8452c"><h3>⚔ 今月のチームクエスト</h3><div class="ksnote" style="margin:0">まだ決まっていません。</div><button type="button" class="ksbtn sm" data-x="qset">👑 クエストを決める</button></div>`:'';
  const cur=questCur(q),tg=Math.max(1,+q.target||1),pc=Math.min(100,Math.round(cur/tg*100)),done=cur>=tg;
  return `<div class="ksc" style="border-color:${done?'#f6c445':'#e8452c'};background:${done?'#fffbe0':'#fff'}"><h3>⚔ 今月のチームクエスト${done?'　🎉 クリア！':''}</h3>
   <div style="display:flex;gap:10px;align-items:center"><canvas data-hero="${E(q.hero||'broccoli')}" style="width:64px;height:auto;aspect-ratio:27/22;image-rendering:pixelated"></canvas><div style="flex:1"><b style="font-size:16px">${E(q.title)}</b><br><small style="color:#6a5a75">${E(QK[q.kind]||'')}　${cur}／${tg}</small>
   <div class="ksprog" style="height:16px;background:#ffe3dc" aria-label="ボスの残りHP"><i style="width:${100-pc}%;background:linear-gradient(90deg,#e8452c,#f39a1e)"></i></div><small>ボスの残りHP ${Math.max(0,tg-cur)}</small></div></div>
   ${q.reward?`<div class="ksflag ok">🎁 クリアしたら：${E(q.reward)}</div>`:''}${isOwn()?`<div class="ksbar"><button type="button" class="ksbtn w sm" data-x="qset">✏ 変える</button>${q.kind==='custom'?`<button type="button" class="ksbtn sm" data-x="qplus">＋1</button>`:''}</div>`:''}</div>`}
function questForm(){const mon=monOf(today()),q=D.quest.find(x=>x.id===mon)||{};const o=ov(`<h3>⚔ ${+mon.slice(5)}月のチームクエスト</h3><div class="ksf">
  <label>クエストの名前<input id="qt" maxlength="60" value="${E(q.title||'')}" placeholder="例：ありがとう100回で ブロッコ将軍をたおせ！"></label>
  <label>数えるもの<select id="qk">${Object.entries(QK).map(([k,l])=>`<option value="${k}" ${q.kind===k?'selected':''}>${l}</option>`).join('')}</select></label>
  <div class="row2"><label>目標の数<input id="qg" type="number" min="1" value="${E(q.target||100)}"></label><label>いまの数（手で数える時）<input id="qc" type="number" min="0" value="${E(q.cur||0)}"></label></div>
  <label>ボス（十勇士）<select id="qh">${(typeof HEROES!=='undefined'?HEROES:[]).map(h=>`<option value="${h.key}" ${q.hero===h.key?'selected':''}>${E(h.name)}</option>`).join('')}</select></label>
  <label>クリアのごほうび<input id="qr" maxlength="80" value="${E(q.reward||'')}" placeholder="例：みんなでランチ"></label><button type="button" class="ksbtn" id="qok">保存する</button></div>`);
  o.querySelector('#qok').onclick=async()=>{const t=o.querySelector('#qt').value.trim();if(!t){alert('名前を入れてね');return}try{await db().doc('squest/'+mon).set({title:t,kind:o.querySelector('#qk').value,target:+o.querySelector('#qg').value||1,cur:+o.querySelector('#qc').value||0,hero:o.querySelector('#qh').value,reward:o.querySelector('#qr').value.trim(),by:TNm(),t:Date.now()});o.remove();await load(1);say('⚔ クエストを決めました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}

// ---------- 🌳 みんな（チーム）タブ ----------
function vTeam(){const me0=TNm(),td=today(),mon=monOf(td),thF=X.thF;
  const cel=celebs().filter(c=>!c.self);
  const list=D.thanks.filter(t=>thF==='me'?same(t.to,me0):thF==='sent'?same(t.from,me0):true).sort((a,b)=>b.t-a.t).slice(0,40);
  const got=D.thanks.filter(t=>same(t.to,me0)).length,gotM=D.thanks.filter(t=>same(t.to,me0)&&t.date.startsWith(mon)).length;
  const award={};D.thanks.filter(t=>t.date.startsWith(mon)).forEach(t=>{award[t.to]=(award[t.to]||0)+1});D.gThanks.filter(t=>t.date.startsWith(mon)).forEach(t=>{award[t.to]=(award[t.to]||0)+1});
  const top=Object.entries(award).filter(([n])=>!same(n,OWNER_NM)).sort((a,b)=>b[1]-a[1]);const topN=top.length?top.filter(x=>x[1]===top[0][1]).map(x=>x[0]):[];
  const reqs=[];D.skills.forEach(s=>Object.entries(s.req||{}).forEach(([k,l])=>reqs.push({s,k,l})));
  const ideas=D.ideas.slice().sort((a,b)=>b.t-a.t).slice(0,30);
  const pts=expOf(me0,D.work,D.moti,D.goals).x-spent();const cat=(D.cat&&D.cat.items)||[];
  return `${cel.map(c=>`<div class="ksc" style="border-color:#f6c445;background:#fffbe0"><h3>${c.ic} ${E(c.text)}</h3><button type="button" class="ksbtn g sm" data-thxto="${E(c.to)}" data-iwai="1">🎉 お祝いの寄せ書きを書く</button></div>`).join('')}
  ${questBox()}
  ${topN.length?`<div class="ksc"><h3>🏆 今月のありがとう賞（いまのところ）</h3><div>${topN.map(n=>`<b>${E(n)}</b>さん`).join('・')}　<small>${top[0][1]}回</small></div><div class="ksnote" style="margin:0">スタッフとゲストから、いちばん「ありがとう」が届いた人。月末に決まります。</div></div>`:''}
  <div class="kstree"><h3 style="margin:0 0 4px;color:#2c5a14">🌳 ありがとうの木　<small style="font-size:12px;color:#5d6b43">もらった ${got}回（今月${gotM}回）</small></h3>
   <div class="ksnote" style="margin:0 0 6px">スタッフ同士で「ありがとう」「ナイス！」を送りあおう。送ると+5EXP、もらうと+15EXP。スタッフみんなが見られます。</div>
   <button type="button" class="ksbtn g" data-act="thx" style="width:100%">😊 ありがとうを送る</button>
   <div class="ksbar">${[['all','みんな'],['me','わたしあて'],['sent','送った']].map(([k,l])=>`<button type="button" data-thf="${k}" class="${thF===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="ksth">${list.length?list.map(t=>{const k=TK[t.kind]||TK.thx,pk=Object.keys(t.pk||{});return `<div><b>${k[0]} ${E(t.from)}</b> → <b>${E(t.to)}</b>さん　<small>${k[1]}</small><br>${E(t.text||'')}<br><small>${jpDay(t.date)}</small>
     <button type="button" class="pk" data-pk="${t.id}" aria-label="パチパチする ${pk.length}人">👏 パチパチ ${pk.length||''}</button>${(same(t.fromUid||'',uid())||isOwn())?` <button type="button" class="pk" data-tdel="${t.id}" aria-label="このありがとうを消す">消す</button>`:''}</div>`}).join(''):'<div>まだありません。最初の「ありがとう」を送ってみよう！</div>'}</div></div>
  <div class="ksc" style="margin-top:10px"><h3>🌳 スキルの認定のお願い（${reqs.length}）</h3>${reqs.length?`<ul class="ksl">${reqs.map(r=>{const sk=SKL.find(x=>x[0]===r.k)||[r.k,r.k],selfR=r.s.id===uid();return `<li><span><b>${E(r.s.name)}</b>さん　${E(sk[1])} → <b>${SKLV[r.l.lv]||''}</b>${r.l.memo?`<br><small>${E(r.l.memo)}</small>`:''}</span>${selfR?'<small>まち</small>':`<button type="button" class="ksbtn g sm" data-skok="${r.s.id}|${r.k}">認定する</button>`}</li>`}).join('')}</ul>`:'<div class="ksnote" style="margin:0">いまはありません。「💖 げんき」のスキルの木から、自分で「認定してほしい」を出せます。認定できるのは<b>本人以外のスタッフ</b>か運営代表責任者です。</div>'}</div>
  <div class="ksc"><h3>💡 提案ボックス</h3><div class="ksnote" style="margin:0 0 6px">「こうしたらもっと良くなる」を送ろう。運営代表責任者が採用すると、みんなにお知らせ＋30EXP。</div>
   <div class="ksbar"><input id="idnew" maxlength="300" placeholder="例：受付に十勇士のポスターを貼りたい" style="flex:1;min-width:0;border-radius:10px" aria-label="提案"><button type="button" class="ksbtn sm" data-x="idadd">送る</button></div>
   ${ideas.length?`<ul class="ksl">${ideas.map(i=>{const lk=Object.keys(i.likes||{});return `<li><b>${i.st==='yes'?'✅':i.st==='later'?'⏳':'💡'}</b><span>${E(i.text)}<br><small>${E(i.from)}　${jpDay(i.date)}${i.st==='yes'?'　<b style="color:#3f7d20">採用！</b>':i.st==='later'?'　あとで考える':''}${i.reply?`<br>👑 ${E(i.reply)}`:''}</small><br><button type="button" class="pk ksbtn w sm" data-like="${i.id}">👍 いいね ${lk.length||''}</button>${isOwn()?` <button type="button" class="ksbtn g sm" data-idst="${i.id}|yes">採用</button> <button type="button" class="ksbtn w sm" data-idst="${i.id}|later">あとで</button>`:''}</span></li>`}).join('')}</ul>`:''}</div>
  <div class="ksc"><h3>🎁 ごほうび交換　<small style="font-size:13px;color:#6a5a75">わたしのポイント <b style="font-size:18px;color:#3c2350">${pts}</b></small></h3>
   <div class="ksnote" style="margin:0 0 6px">スタッフEXPがそのままポイントです（交換してもレベルは下がりません）。交換は運営代表責任者の「OK」で決まります。</div>
   ${cat.length?`<ul class="ksl">${cat.map((c,i)=>`<li><b>${E(c.ic||'🎁')}</b><span>${E(c.name)}<br><small>${c.cost} ポイント</small></span><button type="button" class="ksbtn sm" data-rd="${i}" ${pts<c.cost?'disabled':''}>交換する</button></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">ごほうびはまだ準備中です。</div>'}
   ${D.redeem.filter(r=>r.uid===uid()).length?`<div class="ksnote"><b>わたしの交換</b><br>${D.redeem.filter(r=>r.uid===uid()).sort((a,b)=>b.t-a.t).map(r=>`${E(r.item)}（${r.cost}）… ${r.st==='ok'?'✅ OK':r.st==='no'?'✕ 見送り':'⏳ まち'}`).join('<br>')}</div>`:''}</div>`}

// ---------- 💖 げんき に足すもの ----------
function vMotiPlus(){const me0=TNm(),pm=prevMon(),p=D.prof.find(x=>x.id===uid())||{};const sk=D.skills.find(x=>x.id===uid())||{};
  const ms=monthSum(me0,pm,D.work),tk=D.thanks.filter(t=>same(t.to,me0)&&t.date.startsWith(pm)).length,gt=gtOf(me0).filter(t=>t.date.startsWith(pm)).length;
  const gr=growthFor(me0).filter(e=>e.d.startsWith(pm)).length,gd=(D.goals.find(g=>g.mon===pm)||{items:[]}).items.filter(i=>i.done).length,card=D.cards.find(c=>c.id===`${pm}_${uid()}`);
  return `<div class="ksc"><h3>🌳 わたしのスキルの木</h3><div class="ksnote" style="margin:0 0 6px">できるようになったら「認定してほしい」→ ほかのスタッフか運営代表責任者が認定します（1段ごとに+50EXP）。</div>
   <ul class="ksl">${SKL.map(([k,l])=>{const lv=(sk.lv||{})[k]||0,rq=(sk.req||{})[k];return `<li><span><b style="min-width:0">${E(l)}</b><br><small>${SKLV[lv]}${(sk.by||{})[k]?`（${E(sk.by[k].by)}さんが認定）`:''}</small></span>${lv<3?(rq?`<small>⏳ ${SKLV[rq.lv]} まち</small>`:`<button type="button" class="ksbtn w sm" data-skreq="${k}" aria-label="${E(l)}の認定をお願いする">認定してほしい</button>`):'<small>🌳</small>'}</li>`}).join('')}</ul>
   <div class="ksbar"><input id="crt" maxlength="60" placeholder="資格・研修（例：加圧トレーニング指導者 2026年）" style="flex:1;min-width:0;border-radius:10px" aria-label="資格・研修"><button type="button" class="ksbtn sm" data-x="crt">追加</button></div>
   ${(sk.certs||[]).length?`<div style="font-size:13px">🎓 ${sk.certs.map((c,i)=>`${E(c.x)} <button type="button" class="ksbtn w sm" data-crtdel="${i}" aria-label="消す">✕</button>`).join('　')}</div>`:''}</div>
  <div class="ksc" style="border-color:#f6c445"><h3>📝 ${+pm.slice(5)}月のふりかえりカード</h3>
   <div class="ksnums"><div><b>${ms.days}日</b>出勤</div><div><b>${ms.se.n}回</b>トレーニング・レッスン</div><div><b>${tk+gt}回</b>もらったありがとう</div><div><b>${gt}回</b>うちゲストから</div><div><b>${gr}こ</b>担当ゲストの成長</div><div><b>${gd}こ</b>達成した目標</div></div>
   ${card&&card.cm?`<div class="ksmsg" style="background:#f3ffe0;border-color:#8cc63f">👑 ${E(card.cm)}<br><small>— ${E(card.by||OWNER_NM)}</small></div>`:'<div class="ksnote" style="margin:0">運営代表責任者からのひとことは、届いたらここに出ます。</div>'}</div>
  <div class="ksc"><h3>🎂 わたしの記念日</h3><div class="ksf"><div class="row2"><label>誕生日（月日）<input id="pbd" type="text" inputmode="numeric" maxlength="5" placeholder="例：04-15" value="${E(p.bd||'')}"></label><label>入社日<input id="pjn" type="date" value="${E(p.join||'')}"></label></div>
   <button type="button" class="ksbtn w sm" data-x="prof">保存する</button><div class="ksnote" style="margin:0">その日になると、スタッフみんなの画面にお祝いが出て、寄せ書きが書けます（年は出しません）。</div></div></div>`}

// ---------- ⏰ 打刻 の上に出すもの ----------
function vClockTop(){const me0=TNm(),seen=+(lsGet('kq-gtseen')||0);const gt=gtOf(me0).sort((a,b)=>b.t-a.t),nw=gt.filter(t=>t.t>seen);
  const gr=growthFor(me0).slice(0,5);const cel=celebs();const sw=D.shifts.filter(s=>s.swapFrom&&same(s.swapFrom,me0)&&!s.swapThx&&s.date>=addD(today(),-14));
  const mine=celebs().filter(c=>c.self||same(c.to,me0));
  return `${mine.map(c=>`<div class="ksc" style="border-color:#f6c445;background:#fffbe0;text-align:center"><div style="font-size:40px">${c.ic}</div><h3>${E(c.text)}</h3><div class="ksnote" style="margin:0">いつもありがとう！ 🥕🫑🧅🥬</div></div>`).join('')}
  ${cel.filter(c=>!c.self&&!same(c.to,me0)).map(c=>`<div class="ksmsg" style="background:#fffbe0;border-color:#f6c445">${c.ic} ${E(c.text)} <button type="button" class="ksbtn g sm" data-thxto="${E(c.to)}" data-iwai="1">寄せ書きを書く</button></div>`).join('')}
  ${sw.map(s=>`<div class="ksmsg" style="background:#eef8fc;border-color:#2f8fb0">🔁 <b>${E(s.name)}</b>さんが ${jpDay(s.date)} のシフトを代わってくれました。<button type="button" class="ksbtn g sm" data-swthx="${s.id}">😊 ありがとうを送る</button></div>`).join('')}
  ${gt.length?`<div class="ksc" style="border-color:#e8452c"><h3>💌 ゲストから届いたありがとう${nw.length?`<span class="kschip" style="background:#e8452c">新着 ${nw.length}</span>`:''}</h3><ul class="ksl">${gt.slice(0,nw.length>3?nw.length:3).map(t=>`<li><b>${t.t>seen?'🆕':'💌'}</b><span>${E(t.text)}<br><small>${E(t.gname||'ゲスト')}さん　${jpDay(t.date)}</small></span></li>`).join('')}</ul>${gt.length>3?`<details><summary style="font-size:12.5px;cursor:pointer">もっと見る（${gt.length}）</summary><ul class="ksl">${gt.slice(3,40).map(t=>`<li><b>💌</b><span>${E(t.text)}<br><small>${E(t.gname||'')}さん　${jpDay(t.date)}</small></span></li>`).join('')}</ul></details>`:''}<div class="ksnote" style="margin:0">ゲストが「トレーナーにありがとう」から送ってくれた言葉です（1つ +20EXP）。</div></div>`:''}
  ${gr.length?`<div class="ksc" style="border-color:#8cc63f"><h3>🌱 あなたのおかげで</h3><ul class="ksl">${gr.map(e=>`<li><b>${e.ic}</b><span>${E(e.text)}<br><small>${jpDay(e.d)}</small></span></li>`).join('')}</ul><div class="ksnote" style="margin:0">担当したゲストの節目と成長です（1つ +10EXP）。</div></div>`:''}`}
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

// ---------- 👑 運営代表責任者に足すもの ----------
function todayPicks(){const td=today(),cand=STAFF().map(n=>{const works=D.allWork.filter(w=>same(w.name,n)),motis=D.allMoti.filter(m=>same(m.name,n)),r=radar(n,works,motis);
   const lastO=D.thanks.filter(t=>same(t.from,OWNER_NM)&&same(t.to,n)).sort((a,b)=>b.t-a.t)[0];const g7=gtOf(n).filter(t=>t.date>addD(td,-7));const gr=growthFor(n);const gd=D.allGoals.filter(g=>same(g.name,n)).reduce((a,g)=>a.concat((g.items||[]).filter(i=>i.done&&i.dt&&i.dt>addD(td,-14))),[]);
   const ses=D.bk.filter(b=>same(b.tr,n)&&bkDone(b)&&b.date>addD(td,-7)).length;const red=r.f.some(f=>f[0]==='red');
   let score=(red?5:0)+(r.f.length?2:0)+(!lastO||lastO.date<addD(td,-7)?2:0)+(g7.length?1:0)+(gr.length?1:0)+(gd.length?1:0);
   const why=[],msg=[];if(red){why.push('⚠ '+r.f.filter(f=>f[0]==='red').map(f=>f[1]).join('・'));msg.push(`${n}さん、最近どう？ 無理してないかな。いつも本当にありがとう。少し話そう！`)}
   if(g7.length){why.push(`💌 ゲストからありがとう ${g7.length}件`);msg.push(`${n}さん、ゲストの${g7[0].gname||''}さんから「${String(g7[0].text).slice(0,30)}」って届いてたよ。さすが！ありがとう！`)}
   if(gr.length){why.push('🌱 '+gr[0].text);msg.push(`${n}さん、${gr[0].text.replace(/（あなたが担当）/,'')} あなたのおかげです。ありがとう！`)}
   if(gd.length){why.push(`🎯 目標「${gd[0].x}」達成`);msg.push(`${n}さん、目標「${gd[0].x}」達成おめでとう！`)}
   if(ses>=5){why.push(`🏋 この7日で ${ses}回 担当`);msg.push(`${n}さん、この1週間で${ses}回のトレーニング・レッスン、おつかれさま！助かってます。`)}
   if(!lastO||lastO.date<addD(td,-7))why.push(lastO?`前回の👑ありがとう ${jpDay(lastO.date)}`:'👑からのありがとう まだ');
   if(!msg.length)msg.push(`${n}さん、いつもありがとう！ ${n}さんがいてくれて、333GYMは本当に助かっています。`);
   const seed=[...(td+n)].reduce((a,c)=>a+c.charCodeAt(0),0);return {n,score:score+(seed%7)/10,why,msg}}).sort((a,b)=>b.score-a.score).slice(0,3);
  return `<div class="ksc" style="border-color:#e8452c;background:#fff8f5"><h3>👑 今日声をかけたい3人</h3><div class="ksnote" style="margin:0 0 6px">元気レーダー・ゲストからのありがとう・担当ゲストの成長・目標から、毎朝えらびます。文はそのまま送っても、直してもOK。</div>
   ${cand.map((c,i)=>`<div style="border-top:2px dashed #f3c6b8;padding:8px 0"><b style="font-size:16px">${i+1}. ${E(c.n)}さん</b><br><small>${c.why.map(E).join('<br>')}</small><div class="ksmsg" style="background:#fff;margin:4px 0">${E(c.msg[0])}</div><button type="button" class="ksbtn g sm" data-pick="${E(c.n)}" data-msg="${E(c.msg[0])}">😊 このひとことを送る</button></div>`).join('')}</div>`}
function vOwnerPlus(){const pm=prevMon(),cat=(D.cat&&D.cat.items)||[],rq=D.redeem.filter(r=>r.st==='req');
  return `${todayPicks()}${questBox()}
  <div class="ksc"><h3>🎁 ごほうび交換の受付（${rq.length}）</h3>${rq.length?`<ul class="ksl">${rq.map(r=>`<li><span><b>${E(r.name)}</b>さん　${E(r.item)}（${r.cost}）<br><small>${jpDay(dkey(r.t))}</small></span><button type="button" class="ksbtn g sm" data-rdst="${r.id}|ok">OK</button><button type="button" class="ksbtn w sm" data-rdst="${r.id}|no">見送り</button></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">いまはありません</div>'}
   <details style="margin-top:6px"><summary style="font-size:13px;font-weight:800;cursor:pointer;color:#5b2a75">ごほうびの品を決める（${cat.length}）</summary>
   <ul class="ksl">${cat.map((c,i)=>`<li><b>${E(c.ic||'🎁')}</b><span>${E(c.name)}　<small>${c.cost}ポイント</small></span><button type="button" class="ksbtn w sm" data-catdel="${i}" aria-label="消す">✕</button></li>`).join('')}</ul>
   <div class="ksf"><div class="row2"><label>品<input id="ctn" maxlength="40" placeholder="例：希望休を優先"></label><label>ポイント<input id="ctc" type="number" min="1" value="500"></label></div><label>絵文字<input id="cti" maxlength="4" value="🎁"></label><button type="button" class="ksbtn sm" data-x="catadd">追加</button>
   <div class="ksnote" style="margin:0">例：🍱 ランチ券 800／🏖 希望休を優先 1000／📚 研修費の補助 3000／🎂 好きなおやつ 300</div></div></details></div>
  <div class="ksc"><h3>📝 ${+pm.slice(5)}月のふりかえりカードにひとこと</h3><ul class="ksl">${STAFF().map(n=>{const works=D.allWork.filter(w=>same(w.name,n)),ms=monthSum(n,pm,works),u=(works[0]||D.allMoti.find(m=>same(m.name,n))||{}).uid,c=u&&D.cards.find(x=>x.id===`${pm}_${u}`);
     return `<li><span><b>${E(n)}</b>　<small>出勤${ms.days}日・${ms.se.n}回・ありがとう${D.thanks.filter(t=>same(t.to,n)&&t.date.startsWith(pm)).length+gtOf(n).filter(t=>t.date.startsWith(pm)).length}</small>${c&&c.cm?`<br><small>👑 ${E(c.cm)}</small>`:''}</span>${u?`<button type="button" class="ksbtn sm" data-card="${E(n)}|${u}">${c&&c.cm?'直す':'ひとこと'}</button>`:'<small>記録なし</small>'}</li>`}).join('')}</ul></div>`}
function cardForm(n,u){const pm=prevMon(),c=D.cards.find(x=>x.id===`${pm}_${u}`)||{};const works=D.allWork.filter(w=>same(w.name,n)),ms=monthSum(n,pm,works);
  const o=ov(`<h3>📝 ${E(n)}さんへ　${+pm.slice(5)}月のひとこと</h3><p style="font-size:13px">出勤${ms.days}日・勤務${hrs(ms.wm)}h・トレーニング・レッスン${ms.se.n}回</p><div class="ksf"><label>ひとこと<textarea id="cdt" rows="4" maxlength="400">${E(c.cm||'')}</textarea></label><button type="button" class="ksbtn" id="cdok">届ける</button></div>`);
  o.querySelector('#cdok').onclick=async()=>{const t=o.querySelector('#cdt').value.trim();if(!t)return;try{await db().doc(`scard/${pm}_${u}`).set({uid:u,name:n,mon:pm,cm:t,by:TNm(),sum:{days:ms.days,wm:Math.round(ms.wm),ses:ms.se.n},t:Date.now()});o.remove();await load(1);say('📝 ふりかえりカードにひとことを届けました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}

// ---------- 📅 シフトの交代 ----------
function swapList(){const td=today(),me0=TNm(),op=D.shifts.filter(s=>s.swapOpen&&s.date>=td).sort((a,b)=>a.date.localeCompare(b.date));
  return op.length?`<div class="ksc" style="border-color:#2f8fb0"><h3>🔁 交代してくれる人募集中（${op.length}）</h3><ul class="ksl">${op.map(s=>`<li><span><b>${jpDay(s.date)}</b> ${E(s.s)}〜${E(s.e)}　${E(s.name)}さん${s.swapMsg?`<br><small>${E(s.swapMsg)}</small>`:''}</span>${same(s.name,me0)?`<button type="button" class="ksbtn w sm" data-swcancel="${s.id}">取り消す</button>`:`<button type="button" class="ksbtn g sm" data-swtake="${s.id}">わたしが代わる</button>`}</li>`).join('')}</ul><div class="ksnote" style="margin:0">代わってくれた人には +30EXP。シフトは自動で入れかわります。</div></div>`:''}

// ---------- 書きこみ（v205）----------
async function act2(a,b,v){const me0=TNm(),td=today();const wrap=async f=>{try{await f();await load(1);draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}};
  if(a==='qset')return questForm();
  if(a==='qplus'){const q=D.quest.find(x=>x.id===monOf(td));if(q)return wrap(()=>db().doc('squest/'+q.id).update({cur:(+q.cur||0)+1}))}
  if(a==='idadd'){const i=v.querySelector('#idnew'),x=i&&i.value.trim();if(!x)return;return wrap(async()=>{await db().collection('sidea').add({from:me0,fromUid:uid(),text:x,date:td,t:Date.now(),st:'new',likes:{}});say('💡 提案を送りました')})}
  if(a==='catadd'){const n=v.querySelector('#ctn').value.trim(),c=+v.querySelector('#ctc').value||0;if(!n||!c){alert('品とポイントを入れてね');return}const items=((D.cat&&D.cat.items)||[]).concat([{name:n,cost:c,ic:v.querySelector('#cti').value.trim()||'🎁'}]);return wrap(()=>db().doc('sreward/catalog').set({items,t:Date.now()}))}
  if(a==='crt'){const x=v.querySelector('#crt').value.trim();if(!x)return;const sk=D.skills.find(s=>s.id===uid())||{};return wrap(()=>db().doc('skills/'+uid()).set({name:me0,certs:(sk.certs||[]).concat([{x,date:td}]),req:sk.req||{},t:Date.now()},{merge:true}))}
  if(a==='prof'){const bd=v.querySelector('#pbd').value.trim(),jn=v.querySelector('#pjn').value;if(bd&&!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(bd)){alert('誕生日は「04-15」のように 月-日 で入れてね');return}return wrap(async()=>{await db().doc('sprof/'+uid()).set({name:me0,bd,join:jn,t:Date.now()},{merge:true});say('🎂 記念日を保存しました')})}}
function bind2(v){
  v.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>act2(b.dataset.x,b,v));
  v.querySelectorAll('[data-skreq]').forEach(b=>b.onclick=()=>{const k=b.dataset.skreq,sk=D.skills.find(s=>s.id===uid())||{},lv=((sk.lv||{})[k]||0)+1,l=(SKL.find(x=>x[0]===k)||[])[1];
    const o=ov(`<h3>🌳 認定してほしい</h3><p>${E(l)} → <b>${SKLV[lv]}</b></p><div class="ksf"><label>できるようになったこと（なくてもOK）<input id="skm" maxlength="120" placeholder="例：初回の加圧を一人で案内できた"></label><button type="button" class="ksbtn" id="skok">お願いする</button></div>`);
    o.querySelector('#skok').onclick=async()=>{const req=Object.assign({},sk.req||{});req[k]={lv,memo:o.querySelector('#skm').value.trim(),t:Date.now()};try{await db().doc('skills/'+uid()).set({name:TNm(),req,certs:sk.certs||[],t:Date.now()},{merge:true});o.remove();await load(1);say('🌳 認定のお願いを出しました');draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}}});
  v.querySelectorAll('[data-skok]').forEach(b=>b.onclick=async()=>{const [id,k]=b.dataset.skok.split('|'),s=D.skills.find(x=>x.id===id);if(!s||id===uid())return;const r=(s.req||{})[k];if(!r)return;const lv=Object.assign({},s.lv||{}),by=Object.assign({},s.by||{}),req=Object.assign({},s.req||{});lv[k]=r.lv;by[k]={by:TNm(),t:Date.now()};delete req[k];
    try{await db().doc('skills/'+id).update({lv,by,req});await load(1);say(`🌳 ${s.name}さんを認定しました`);draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-crtdel]').forEach(b=>b.onclick=async()=>{const sk=D.skills.find(s=>s.id===uid());if(!sk)return;try{await db().doc('skills/'+uid()).update({certs:(sk.certs||[]).filter((_,i)=>i!==+b.dataset.crtdel)});await load(1);draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-like]').forEach(b=>b.onclick=async()=>{const i=D.ideas.find(x=>x.id===b.dataset.like);if(!i)return;const lk=Object.assign({},i.likes||{}),n=TNm();if(lk[n])delete lk[n];else lk[n]=1;try{await db().doc('sidea/'+i.id).update({likes:lk});i.likes=lk;draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-idst]').forEach(b=>b.onclick=async()=>{const [id,st]=b.dataset.idst.split('|');const reply=st==='yes'?prompt('採用のひとこと（なくてもOK）','いいね！やってみよう'):'';try{await db().doc('sidea/'+id).update({st,reply:reply||''});await load(1);say(st==='yes'?'✅ 採用しました':'⏳ あとで考える にしました');draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-rd]').forEach(b=>b.onclick=async()=>{const c=((D.cat&&D.cat.items)||[])[+b.dataset.rd];if(!c||!confirm(`「${c.name}」と ${c.cost}ポイントを交換しますか？`))return;try{await db().collection('sredeem').add({uid:uid(),name:TNm(),item:c.name,cost:c.cost,st:'req',t:Date.now()});await load(1);say('🎁 交換をお願いしました');draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-rdst]').forEach(b=>b.onclick=async()=>{const [id,st]=b.dataset.rdst.split('|');try{await db().doc('sredeem/'+id).update({st,by:TNm(),at:Date.now()});await load(1);draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-catdel]').forEach(b=>b.onclick=async()=>{const items=((D.cat&&D.cat.items)||[]).filter((_,i)=>i!==+b.dataset.catdel);try{await db().doc('sreward/catalog').set({items,t:Date.now()});await load(1);draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const [n,u]=b.dataset.card.split('|');cardForm(n,u)});
  v.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>thxForm(b.dataset.pick,b.dataset.msg));
  v.querySelectorAll('[data-iwai]').forEach(b=>b.onclick=()=>thxForm(b.dataset.thxto,'おめでとうございます！',"iwai"));
  v.querySelectorAll('[data-swthx]').forEach(b=>b.onclick=async()=>{const s=D.shifts.find(x=>x.id===b.dataset.swthx);if(!s)return;try{await db().doc('shifts/'+s.id).update({swapThx:true})}catch(e){}thxForm(s.name,`${jpDay(s.date)}のシフト、代わってくれて本当にありがとう！`,'help')});
  v.querySelectorAll('[data-swtake]').forEach(b=>b.onclick=async()=>{const s=D.shifts.find(x=>x.id===b.dataset.swtake);if(!s||!confirm(`${jpDay(s.date)} ${s.s}〜${s.e}（${s.name}さん）を代わりますか？`))return;try{await db().doc('shifts/'+s.id).update({name:TNm(),swapOpen:false,swapFrom:s.name,swapBy:TNm(),swapAt:Date.now(),byUid:uid()});await load(1);say('🔁 シフトを代わりました　+30EXP');draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-swopen]').forEach(b=>b.onclick=async()=>{const s=D.shifts.find(x=>x.id===b.dataset.swopen);if(!s)return;const msg=prompt('ひとこと（なくてもOK）','用事ができてしまいました。代わってくれる人いませんか？');if(msg===null)return;try{await db().doc('shifts/'+s.id).update({swapOpen:true,swapMsg:msg});await load(1);say('🔁 交代の募集を出しました');draw()}catch(e){alert(e.code||e.message)}});
  v.querySelectorAll('[data-swcancel]').forEach(b=>b.onclick=async()=>{try{await db().doc('shifts/'+b.dataset.swcancel).update({swapOpen:false});await load(1);draw()}catch(e){alert(e.code||e.message)}});
}

// ---------- 🙋 ゲストの画面：トレーナーにありがとう（①）----------
// ゲスト画面ではスタッフの勤怠・シフトは一切出さない（このカードだけ）

// ---------- ページ ----------
function draw(){const y0=window.scrollY;try{draw0()}finally{if(tab==='kqstaff'&&Math.abs(window.scrollY-y0)>2)window.scrollTo(0,y0)}}
// ボタンを押しても画面が勝手に動かないように：タブ切りかえは、タブの帯が見えていればそのまま、見えていなければ帯まで
function toKs(force){const k=document.querySelector('.ks .kstabs')||document.querySelector('.ks');if(!k)return;const t=k.getBoundingClientRect().top;if(force||t<0||t>innerHeight-120)window.scrollTo(0,Math.max(0,t+window.scrollY-10))}
function draw0(){if(tab!=='kqstaff')return;const v=document.getElementById('view');if(!v)return;
  if(!isTr()){v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks"><h2>👔 スタッフルーム</h2><div class="ksc">トレーナーのアカウントでログインすると使えます。</div></div>`;v.querySelector('#subback').onclick=back;return}
  const own=isOwn(),T=[['clock','⏰ 打刻'],['sched','📅 スケジュール'],['att','📊 勤怠'],['moti','💖 げんき'],['team','🌳 みんな'],['task','📋 タスク']].concat(own?[['owner','👑 元気レーダー']]:[]);
  if(X.sub==='owner'&&!own)X.sub='clock';
  const body=!D.at?'<div class="ksc">読みこみ中…</div>':X.sub==='clock'?vClock():X.sub==='sched'?vSched():X.sub==='att'?vAtt():X.sub==='moti'?vMoti():X.sub==='team'?vTeam():X.sub==='task'?vTask():vOwner();
  v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks"><h2>👔 スタッフルーム</h2><div class="sub">出勤・退勤、スケジュール、勤怠、そして毎日のげんき。スタッフが気持ちよく働けるように。</div>
   <div class="kstabs" role="tablist">${T.map(([k,l])=>`<button type="button" role="tab" aria-selected="${X.sub===k}" data-sub="${k}" class="${X.sub===k?'on':''}">${l}</button>`).join('')}</div>
   ${D.err?`<div class="ksmsg">一部を読みこめませんでした（${E(D.err)}）。Firestoreのルールを貼りかえると直ります。</div>`:''}${body}</div>`;
  v.querySelector('#subback').onclick=back;
  v.querySelectorAll('[data-sub]').forEach(b=>b.onclick=async()=>{X.sub=b.dataset.sub;draw();toKs();if(isOwn()&&!D.own){await load(1);draw()}});
  v.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{const a=b.dataset.act;
    if(a==='in'||a==='inon')moodSheet('in',m=>clockIn(a==='inon'?'online':'studio',m));
    else if(a==='out')moodSheet('out',m=>clockOut(m));
    else if(a==='br'){b.disabled=true;try{await breakToggle()}catch(e){alert('記録できませんでした：'+(e.code||e.message||e))}draw()}
    else if(a==='mood'){const w=myWork(today());const stt={g:0,y:0};const o=ov(`<h3 style="text-align:center">💖 いまの気分</h3>${faces('g','からだの元気',G_L,0)}${faces('y','こころのやる気',Y_L,0)}<div class="ksf"><label>ひとこと（なくてもOK）<input id="ksw" maxlength="200"></label><button type="button" class="ksbtn" id="mok">記録する</button></div>`);bindFaces(o,stt);
      o.querySelector('#mok').onclick=async()=>{if(!stt.g&&!stt.y){alert('顔をえらんでね');return}stt.w=o.querySelector('#ksw').value.trim();o.remove();await saveMoti(w&&w.out?'out':'in',stt);await load(1);say('💖 気分を記録しました　+5EXP');if(stt.g<=2||stt.y<=2||NEG.test(stt.w||''))care();draw()}}
    else if(a==='shadd')shiftForm();
    else if(a==='tkadd')taskForm();else if(a==='tkcopy')taskCopy();else if(a==='gimport')gImport(b,b.dataset.mine==='1');else if(a==='gfix')gFix(b);else if(a==='allprint')allPrint();
    else if(a==='allbig'){X.big=!X.big;try{localStorage.setItem('kq-allbig',X.big?'1':'0')}catch(e){}draw()}
    else if(a==='thx')thxForm();
    else if(a==='gadd'){const i=v.querySelector('#gnew'),x=i&&i.value.trim();if(!x)return;const g=D.goals.find(z=>z.mon===monOf(today()));try{await goalSave(((g&&g.items)||[]).concat([{x,done:false}]))}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}});
  v.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{X.view=b.dataset.view;draw()});
  v.querySelectorAll('[data-mv]').forEach(b=>b.onclick=async()=>{const n=+b.dataset.mv;X.date=n?addD(X.date||today(),n):today();draw();if(X.date<D.rng.slice(0,10)||X.date>D.rng.slice(-10)){await load(1);draw()}});
  v.querySelectorAll('[data-mm]').forEach(b=>b.onclick=async()=>{X.mon=addMon(X.mon||monOf(today()),+b.dataset.mm);draw();await load(1);draw()});
  v.querySelectorAll('[data-who]').forEach(s=>s.onchange=()=>{X.who=s.value;draw()});
  v.querySelectorAll('[data-ow]').forEach(s=>s.onchange=()=>{X.ow=s.value;draw()});
  v.querySelectorAll('[data-goday]').forEach(c=>c.onclick=()=>{X.date=c.dataset.goday;X.view='day';X.sub='sched';draw();toKs()});
  v.querySelectorAll('[data-shdel]').forEach(b=>b.onclick=async()=>{if(!confirm('このシフトを消しますか？'))return;try{await db().doc('shifts/'+b.dataset.shdel).delete();await load(1);say('シフトを消しました');draw()}catch(e){alert('消せませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>fixForm(b.dataset.fix));
  v.querySelectorAll('[data-csv]').forEach(b=>b.onclick=()=>csv(b.dataset.csv==='all'));
  v.querySelectorAll('[data-thf]').forEach(b=>b.onclick=()=>{X.thF=b.dataset.thf;draw()});
  v.querySelectorAll('[data-pk]').forEach(b=>b.onclick=async()=>{const t=D.thanks.find(x=>x.id===b.dataset.pk);if(!t)return;const pk=Object.assign({},t.pk||{}),n=TNm();if(pk[n])delete pk[n];else pk[n]=1;try{await db().doc('thanks/'+t.id).update({pk});t.pk=pk;draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-tdel]').forEach(b=>b.onclick=async()=>{if(!confirm('このありがとうを消しますか？'))return;try{await db().doc('thanks/'+b.dataset.tdel).delete();await load(1);draw()}catch(e){alert('消せませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-gi]').forEach(c=>c.onchange=async()=>{const g=D.goals.find(z=>z.mon===monOf(today()));if(!g)return;const items=g.items.map((x,i)=>i===+c.dataset.gi?Object.assign({},x,{done:c.checked,dt:c.checked?today():null}):x);try{await goalSave(items);if(c.checked)say('🎉 目標達成！ +30EXP')}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=async()=>{const g=D.goals.find(z=>z.mon===monOf(today()));if(!g||!confirm('この目標を消しますか？'))return;try{await goalSave(g.items.filter((_,i)=>i!==+b.dataset.gdel))}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-thxto]').forEach(b=>b.onclick=()=>thxForm(b.dataset.thxto));
  v.querySelectorAll('[data-one]').forEach(b=>b.onclick=()=>oneForm(b.dataset.one));
  v.querySelectorAll('[data-cheer]').forEach(b=>b.onclick=()=>cheerForm(b.dataset.cheer));
  bind2(v);
  // 消したら、その1件だけ画面から外す（全部を読み直さない）
  v.querySelectorAll('[data-tkdel]').forEach(b=>b.onclick=async()=>{if(!confirm('この予定を消しますか？'))return;const id=b.dataset.tkdel;try{await db().doc('shifts/'+id).delete();D.shifts=D.shifts.filter(x=>x.id!==id);say('予定を消しました');draw()}catch(e){alert('消せませんでした：'+(e.code||e.message||e))}});
  v.querySelectorAll('[data-tkaddn]').forEach(b=>b.onclick=()=>taskForm({name:b.dataset.tkaddn,date:X.date||today()}));
  v.querySelectorAll('[data-tkv]').forEach(b=>b.onclick=()=>taskView(b.dataset.tkv));
  if(X.sub==='clock'){const gt=gtOf(TNm());if(gt.length)setTimeout(()=>lsSet('kq-gtseen',String(Math.max(...gt.map(t=>t.t)))),4000)}
}
function back(){tab='guild';render();window.scrollTo(0,0)}
function open(sub){if(sub)X.sub=sub;tab='kqstaff';render();window.scrollTo(0,0);toKs(1)}
// 管理タブの一番上に入口（出勤していなければ赤いお知らせ）
function placeGo(){if(tab!=='guild'||!isTr())return;const v=document.getElementById('view');if(!v||document.getElementById('ksgo'))return;
  const w=D.at?myWork(today()):null,s=stOf(w);let warn=0;if(isOwn()&&D.at)warn=STAFF().filter(n=>radar(n,D.allWork.filter(x=>same(x.name,n)),D.allMoti.filter(m=>same(m.name,n))).f.some(f=>f[0]==='red')).length;
  const b=document.createElement('button');b.type='button';b.id='ksgo';b.className='ksgo';
  b.innerHTML=`👔<span><b>スタッフルーム${D.at?`<em style="background:${ST_L[s][1]}">${s==='none'?'まだ出勤していません':ST_L[s][0]}</em>`:''}${warn?`<em>👑⚠${warn}人</em>`:''}${D.at&&tkMine().filter(tkOpen).length?`<em style="background:#3f7d20">📋タスク${tkMine().filter(tkOpen).length}</em>`:''}</b><small>⏰ 出勤・退勤　📅 日・週・月のスケジュール　📊 勤怠・CSV　💖 げんき・ありがとうの木</small></span><i>›</i>`;
  b.onclick=()=>open(s==='none'?'clock':null);const kd=document.getElementById('kdgo');if(kd)kd.after(b);else v.insertBefore(b,v.firstChild)}

// ---------- v207 📰 Talkの女神「ネタトーク」→ 日報：ゲストに話したネタ ----------
// Talkの女神で「ゲストに話した！」を押すと /admin?neta=見出し&nc=分野&from=talk が開く → ここで記録
// 保存先：その日の work/{date}_{uid} の neta:[{title,cat,guest,memo,t}]（本人と運営代表責任者だけが読める日報）
// まだ出勤していないときは、この端末にためておき、出勤の打刻で日報に入れる
const NETA_PK='kq-neta-pending';
const netaPend=()=>{try{return JSON.parse(localStorage.getItem(NETA_PK)||'[]')}catch(e){return []}};
const netaPendSet=a=>{try{localStorage.setItem(NETA_PK,JSON.stringify(a.slice(-50)))}catch(e){}};
const NETA_CATS=['健康管理室','トレーニング','ヨガ','食事セラピー','季節・くらし'];
async function netaSave(x){const k=today(),w=myWork(k);
  if(!w||!w.in){netaPendSet(netaPend().concat([Object.assign({day:k},x)]));say('📰 記録しました。出勤の打刻をすると日報に入ります');return 'pending'}
  const neta=(w.neta||[]).concat([x]);await db().doc('work/'+wid(k)).update({neta});w.neta=neta;say('📰 日報に記録しました！');return 'ok'}
async function netaFlush(){const p=netaPend();if(!p.length)return;const k=today(),w=myWork(k);if(!w||!w.in)return;
  const mine=p.filter(x=>x.day===k).map(({day,...x})=>x),rest=p.filter(x=>x.day!==k&&x.day>=addD(k,-1));if(!mine.length){netaPendSet(rest);return}
  try{const neta=(w.neta||[]).concat(mine);await db().doc('work/'+wid(k)).update({neta});w.neta=neta;netaPendSet(rest);say(`📰 話したネタ${mine.length}件を日報に入れました`)}catch(e){console.warn('neta flush',e)}}
const _clockIn=clockIn;clockIn=async function(){const r=await _clockIn.apply(this,arguments);try{await netaFlush()}catch(e){}return r};
function netaGuests(){try{return S.members.filter(m=>!m.tr&&!m.left&&m.name).map(m=>m.name).sort((a,b)=>a.localeCompare(b,'ja'))}catch(e){return []}}
function netaForm(pre){pre=pre||{};const gs=netaGuests();
  const o=ov(`<h3>📰 ゲストに話したネタ</h3><div class="ksf">
   <label>話したネタ<input id="ntt" maxlength="60" value="${E(pre.title||'')}" placeholder="例：冬の朝の血圧"></label>
   <label>分野<select id="ntc">${NETA_CATS.map(c=>`<option ${c===pre.cat?'selected':''}>${E(c)}</option>`).join('')}</select></label>
   <label>話したゲスト（えらばなくてもOK）<select id="ntg"><option value="">（えらばない）</option>${gs.map(n=>`<option>${E(n)}</option>`).join('')}</select></label>
   <label>ゲストの反応・ひとこと（なくてもOK）<input id="ntm" maxlength="200" placeholder="例：さっそく今夜やってみると言っていた"></label>
   <button type="button" class="ksbtn w" id="ntok">🎉 日報に記録する</button></div>`);
  o.querySelector('#ntok').onclick=async()=>{const title=o.querySelector('#ntt').value.trim();if(!title){alert('話したネタを入れてね');return}
    const x={title,cat:o.querySelector('#ntc').value,guest:o.querySelector('#ntg').value,memo:o.querySelector('#ntm').value.trim(),t:Date.now(),from:pre.from||''};
    o.querySelector('#ntok').disabled=true;try{await netaSave(x);o.remove();draw()}catch(e){o.querySelector('#ntok').disabled=false;alert('記録できませんでした：'+(e.code||e.message||e)+'\nFirestoreのルールで work の neta を書けるようにしてください。')}}}
function netaCardHTML(){const k=today(),w=myWork(k),list=((w&&w.neta)||[]).slice().sort((a,b)=>b.t-a.t),pend=netaPend().filter(x=>x.day===k);
  const row=x=>`<li><b>${E(x.title)}</b><small>${hm(x.t)}　${E(x.cat||'')}${x.guest?`　🙋 ${E(x.guest)}さん`:''}${x.memo?`　💬 ${E(x.memo)}`:''}</small></li>`;
  let own='';if(isOwn()&&D.allWork){const all=D.allWork.filter(x=>x.date===k&&(x.neta||[]).length&&!same(x.name,TNm()));
    if(all.length)own=`<h4 style="margin:10px 0 4px">👑 今日みんなが話したネタ</h4><ul class="ntl">${all.map(x=>`<li><b>${E(x.name)}さん　${x.neta.length}件</b><small>${x.neta.map(n=>E(n.title)+(n.guest?`（${E(n.guest)}さん）`:'')).join('／')}</small></li>`).join('')}</ul>`}
  return `<div class="ksc"><h3>📰 今日ゲストに話したネタ（日報）</h3>
   ${list.length||pend.length?`<ul class="ntl">${list.map(row).join('')}${pend.map(x=>row(x).replace('</small>','　⏳出勤後に日報へ</small>')).join('')}</ul>`:`<div class="ksnote">Talkの女神の「ネタトーク」でネタを読んで、ゲストに話したら「ゲストに話した！」を押そう。ここに記録されます。</div>`}
   <button type="button" class="ksbtn w sm" data-act="netaadd">＋ 話したネタを記録する</button>${own}</div>`}
const _vClock=vClock;vClock=function(){return _vClock.apply(this,arguments)+netaCardHTML()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="netaadd"]');if(b&&tab==='kqstaff'){e.stopPropagation();netaForm({})}},true);
// Talkの女神から開かれたとき
(function(){let q=null;try{const p=new URLSearchParams(location.search);if(p.get('neta')){q={title:p.get('neta').slice(0,60),cat:p.get('nc')||'',from:p.get('from')||'talk'};sessionStorage.setItem('kq-neta-in',JSON.stringify(q));p.delete('neta');p.delete('nc');p.delete('from');const s=p.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash)}else q=JSON.parse(sessionStorage.getItem('kq-neta-in')||'null')}catch(e){}
  if(!q)return;let n=0;const tick=async()=>{if(!isTr()){if(++n<180)setTimeout(tick,1000);return}
    try{sessionStorage.removeItem('kq-neta-in')}catch(e){}try{await load(1)}catch(e){}open('clock');setTimeout(()=>netaForm(q),300)};setTimeout(tick,800)})();
// ---------- v209 📋 会議のタスク：Talkの女神「会議トーク」の AI議事録 → タスク化 → お野菜十勇士が毎日サポート ----------
// Talkの女神で「キタエルでタスク化」を押すと /admin?mtask=（議事録とタスクのJSON） が開く → ここで担当・期限を確かめて保存
// Firestore（トレーナーみんなが読み書き）：
//   smeet/{id} {title,date,minutes[],dec[],open[],next[],src,by,byUid,t}  議事録
//   stask/{id} {mid,mtitle,x,who,due,min,steps:[{x,done}],pct,st:'open'|'done',log:[{t,date,by,pct,note}],cheer:{名前:t},doneT,by,byUid,t}
// 声かけ（AIは使わない）：シフトから予約と予定をひいた「空き時間」を出し、今日まだ進めていなければ十勇士が声をかける
const TALK_APP='https://kitaeru-quest.web.app/talk';
const TK_HERO=['carrot','piman','onion','cabbage','daikon','tomato','pumpkin','broccoli','shoga','imo'];
const TK_SAY={carrot:'いくぞ！小さな一歩でいいんだ！',piman:'あきらめない心、ちゃんと見てるよ。',onion:'ちょっとずつが、いちばんの近道だよ。',cabbage:'むりしないでね。少しでも進めば花マルだよ。',daikon:'まっすぐ、ひとつだけ。ねらいを決めよう！',tomato:'にっこり始めよう！5分でもOK！',pumpkin:'コツコツが、ゆたかな実りになるよ。',broccoli:'みんなで勝とう！あなたの一歩がチームの力！',shoga:'朝のうちに少しやると、1日がらくになるよ。',imo:'土の中でも根は育つ。見えない努力も大事！'};
const tkOpen=t=>t.st!=='done';
const tkMine=()=>(D.tasks||[]).filter(t=>same(t.who,TNm()));
const tkHero=()=>{const k=today();const n=k.split('-').reduce((a,b)=>a*31+(+b),0);return TK_HERO[n%TK_HERO.length]};
const tkLeft=t=>t.due?Math.round((dObj(t.due)-dObj(today()))/864e5):99;
const tkToday=t=>(t.log||[]).some(l=>l.date===today()&&same(l.by,t.who));
const tkDue=t=>{if(!t.due)return '<span class="kschip" style="background:#8a8f7a">期限なし</span>';const L=tkLeft(t),d=dObj(t.due),s=`${d.getMonth()+1}/${d.getDate()}`;
  if(t.st==='done')return `<span class="kschip" style="background:#3f7d20">${s}まで</span>`;
  return L<0?`<span class="kschip" style="background:#e8452c">${s}　期限すぎ</span>`:L===0?`<span class="kschip" style="background:#e8452c">今日まで</span>`:L<=2?`<span class="kschip" style="background:#f39a1e">${s}まで（あと${L}日）</span>`:`<span class="kschip" style="background:#2f6fb0">${s}まで（あと${L}日）</span>`};
const tkNext=t=>{const s=(t.steps||[]).find(x=>!x.done);return s?s.x:t.x};
const mm=m=>`${Math.floor(m/60)}:${P2(m%60)}`;
const nowMin=()=>{const d=new Date(now());return d.getHours()*60+d.getMinutes()};
// 今日の空き時間（シフト − トレーニング予約 − 予定）。20分以上のすき間だけ
function freeSlots(name,k){const sh=shiftOf(name,k).filter(s=>!/off/.test(s.kind||'')&&s.s&&s.e);if(!sh.length)return [];
  const busy=bkOf(name,k).filter(b=>b.st!=='fu'&&b.time).map(b=>[toMin(b.time),toMin(b.time)+(+b.min||60)]).concat(taskOf(name,k).filter(t=>t.s&&t.e).map(t=>[toMin(t.s),toMin(t.e)])).sort((a,b)=>a[0]-b[0]);
  const out=[];sh.forEach(s=>{let cur=toMin(s.s);const end=toMin(s.e);busy.filter(b=>b[1]>cur&&b[0]<end).forEach(b=>{if(b[0]-cur>=20)out.push({s:cur,e:Math.min(b[0],end)});cur=Math.max(cur,b[1])});if(end-cur>=20)out.push({s:cur,e:end})});return out}
// EXP：進めた日 ×10（1つのタスクで1日1回）、完了 ×50、期限内に完了 +20、応援を送った ×3（1日3回まで）
function tkExp(name){const L=(D.tasks||[]).filter(t=>same(t.who,name));let pd=0,dn=0,ot=0;
  L.forEach(t=>{const ds=new Set((t.log||[]).filter(l=>same(l.by,name)&&(+l.pct||0)>0).map(l=>l.date));pd+=ds.size;if(t.st==='done'){dn++;if(!t.due||(t.doneD||'')<=t.due)ot++}});
  const cb={};(D.tasks||[]).forEach(t=>Object.entries(t.cheer||{}).forEach(([n,v])=>{if(same(n,name)){const d=dkey(+v||0);cb[d]=(cb[d]||0)+1}}));const ch=Object.values(cb).reduce((a,n)=>a+Math.min(3,n),0);
  return [['📋 タスクを進めた日',pd,'×10',pd*10],['🏁 タスク完了',dn,'×50',dn*50],['⏱ 期限内に完了',ot,'×20',ot*20],['👏 タスクの応援を送った',ch,'×3（1日3回まで）',ch*3]]}
// 十勇士の声かけ
function tkCoach(name){const open=(D.tasks||[]).filter(t=>same(t.who,name)&&tkOpen(t)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));if(!open.length)return null;
  const t=open[0],k=today(),nm=nowMin(),sl=freeSlots(name,k),past=sl.filter(s=>s.e<=nm),next=sl.find(s=>s.e>nm),L=tkLeft(t),step=tkNext(t),min=+t.min||20,lines=[];let mood='go';
  const cheers=Object.keys(t.cheer||{}).length;
  if(tkToday(t)){mood='ok';lines.push(`今日も「${t.x}」を進めたね！えらい！いま${+t.pct||0}％。`);if(open.length>1)lines.push(`ほかにも${open.length-1}つあるよ。次は「${open[1].x}」も見てみよう。`)}
  else{if(L<0)lines.push(`「${t.x}」の期限が${-L}日すぎているよ。ひとりで抱えなくて大丈夫。少しだけ進めるか、${OWNER_NM}さんに期限を相談しよう。`);
    else if(L===0)lines.push(`「${t.x}」は今日までだよ！ラストスパート！`);
    else lines.push(`「${t.x}」は${L<=2?'もうすぐ':'あと'+L+'日で'}期限。いま${+t.pct||0}％だよ。`);
    if(!sl.length&&!shiftOf(name,k).some(s=>!/off/.test(s.kind||'')))lines.push(L<=1?'今日はシフトがないけど、期限が近いから、5分だけ見ておくと安心だよ。':'今日はお休みかな。しっかり休んで、次の出勤で進めよう！');
    else{if(past.length){mood='nudge';lines.push(`今日は ${past.map(s=>mm(s.s)+'〜'+mm(s.e)).slice(-2).join('、')} に空き時間があったね。まだ進めた記録がないよ。`)}
      if(next){const s0=Math.max(next.s,nm);lines.push(`👉 次の空き ${mm(s0)}〜${mm(next.e)} に「${step}」を${Math.min(min,next.e-s0)}分だけやってみよう！`)}
      else if(!past.length)lines.push(`今日は予約がつまっているね。すき間の5分で「${step}」を少しだけ！`);
      else lines.push('今日の空き時間はもう終わり。明日のシフトで進めよう！');}}
  if(cheers)lines.push(`👏 ${Object.keys(t.cheer).slice(0,3).join('・')}さん${cheers>3?'ほか':''}が応援しているよ。`);
  return {t,hero:tkHero(),mood,lines,n:open.length}}
function tkCoachHTML(compact){const c=tkCoach(TNm());if(!c)return '';const h=c.hero;
  return `<div class="ksc tkco ${c.mood}"><div class="tkco-h"><canvas data-hero="${h}"></canvas><div><b>${E(heroName(h))}より</b><small>${E(TK_SAY[h]||'')}</small></div></div>
   <ul>${c.lines.map(l=>`<li>${E(l)}</li>`).join('')}</ul>
   <div class="ksbar"><button type="button" class="ksbtn g sm" data-tkp="${c.t.id}">📈 進めた！を記録</button>${compact?`<button type="button" class="ksbtn w sm" data-sub="task">📋 タスクを見る（${c.n}）</button>`:''}</div></div>`}
// 1つのタスクのカード
function tkCard(t,mine){const pct=+t.pct||0,st=t.steps||[],ch=Object.keys(t.cheer||{}),can=mine||isOwn()||t.byUid===uid();
  return `<div class="tkc ${t.st==='done'?'done':tkLeft(t)<0?'late':''}"><div class="tkc-h"><b>${E(t.x)}</b>${tkDue(t)}</div>
   <div class="tkc-m">${mine?'':`🙋 ${E(t.who||'未定')}さん　`}${t.mtitle?`📝 ${E(t.mtitle)}`:''}${t.min?`　⏱ 目安${+t.min}分`:''}</div>
   <div class="ksprog"><i style="width:${pct}%"></i></div><div class="tkc-p">${t.st==='done'?'🏁 完了！':pct+'％'}${ch.length?`　👏 ${ch.length}`:''}${tkToday(t)&&t.st!=='done'?'　🔥今日進めた':''}</div>
   ${st.length?`<ul class="tkst">${st.map((s,i)=>`<li class="${s.done?'ok':''}">${s.done?'✅':'⬜'} ${E(s.x)}</li>`).join('')}</ul>`:''}
   <div class="ksbar">${mine&&t.st!=='done'?`<button type="button" class="ksbtn g sm" data-tkp="${t.id}">📈 進めた！</button>`:''}${!mine?`<button type="button" class="ksbtn w sm" data-tkc="${t.id}">${ch.some(n=>same(n,TNm()))?'👏 応援ずみ':'👏 応援する'}</button>`:''}${can?`<button type="button" class="ksbtn w sm" data-tke="${t.id}">✎ なおす</button>`:''}</div></div>`}
function tkFeed(){const ev=[];(D.tasks||[]).forEach(t=>(t.log||[]).forEach(l=>{if(now()-l.t<7*864e5)ev.push({t,l})}));ev.sort((a,b)=>b.l.t-a.l.t);
  return ev.slice(0,12).map(({t,l})=>`<li><b>${+l.pct>=100?'🏁':'🔥'} ${E(l.by)}さんが「${E(t.x)}」を${+l.pct>=100?'完了しました！':l.pct+'％まで進めました'}</b><small>${jpDay(l.date)} ${hm(l.t)}${l.note?`　💬 ${E(l.note)}`:''}</small>${!same(l.by,TNm())?`<button type="button" class="ksbtn w sm" data-tkc="${t.id}">${Object.keys(t.cheer||{}).some(n=>same(n,TNm()))?'👏 応援ずみ':'👏 応援する'}</button>`:''}</li>`).join('')}
function vTask(){const me0=TNm(),T=D.tasks||[],mine=T.filter(t=>same(t.who,me0)&&tkOpen(t)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const others=STAFF().filter(n=>!same(n,me0)).map(n=>[n,T.filter(t=>same(t.who,n)&&tkOpen(t)).sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'))]).filter(x=>x[1].length);
  const unas=T.filter(t=>tkOpen(t)&&!STAFF().some(n=>same(n,t.who)));
  const done=T.filter(t=>t.st==='done'&&now()-(+t.doneT||0)<30*864e5).sort((a,b)=>b.doneT-a.doneT);const fd=tkFeed();
  return `${tkCoachHTML(0)}
   <a class="tkai" href="${TALK_APP}" target="_blank" rel="noopener"><span>📝</span><b>AI議事録＋タスクサポート<small>Talkの女神の「会議トーク」で会議を録音（または文字起こしを貼る）→ 分析 →「キタエルでタスク化」</small></b><i>›</i></a>
   <div class="ksc"><h3>📋 わたしのタスク（${mine.length}）</h3>${mine.length?mine.map(t=>tkCard(t,1)).join(''):'<div class="ksnote" style="margin:0">いまはありません。会議で決まったら、ここに入ります。</div>'}
    <button type="button" class="ksbtn w sm" data-act="tkadd2">＋ タスクを手で入れる</button></div>
   ${fd?`<div class="ksc"><h3>🔥 みんなのがんばり（7日）</h3><ul class="ntl tkfd">${fd}</ul></div>`:''}
   <div class="ksc"><h3>👥 みんなのタスク</h3>${others.length||unas.length?others.map(([n,L])=>`<h4 class="tkwho">${E(n)}さん（${L.length}）</h4>${L.map(t=>tkCard(t,0)).join('')}`).join('')+(unas.length?`<h4 class="tkwho">担当が決まっていない（${unas.length}）</h4>${unas.map(t=>tkCard(t,0)).join('')}`:''):'<div class="ksnote" style="margin:0">ほかの人のタスクはまだありません。</div>'}</div>
   ${done.length?`<details class="ksc"><summary><b>🏁 完了したタスク（30日・${done.length}）</b></summary>${done.map(t=>tkCard(t,same(t.who,me0))).join('')}</details>`:''}
   <div class="ksc"><h3>📝 議事録</h3>${(D.meets||[]).length?D.meets.slice(0,12).map(m=>{const L=T.filter(t=>t.mid===m.id);return `<details class="tkmt"><summary><b>${E(m.title||'会議')}</b><small>${m.date?jpDay(m.date):''}　タスク${L.length}（完了${L.filter(t=>t.st==='done').length}）</small></summary>
     ${(m.minutes||[]).length?`<h4>話し合ったこと</h4><ol>${m.minutes.map(x=>`<li>${E(x)}</li>`).join('')}</ol>`:''}${(m.dec||[]).length?`<h4>✅ 決まったこと</h4><ul>${m.dec.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}${(m.open||[]).length?`<h4>⏳ 持ち越し</h4><ul>${m.open.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}
     ${L.length?`<h4>🏃 だれが・いつまでに・何を</h4><ul>${L.map(t=>`<li>${E(t.who||'未定')}：${E(t.x)}　${t.st==='done'?'🏁完了':(+t.pct||0)+'％'}　${tkDue(t)}</li>`).join('')}</ul>`:''}${(m.next||[]).length?`<h4>次回の議題</h4><ul>${m.next.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}
     ${isOwn()||m.byUid===uid()?`<button type="button" class="ksbtn w sm" data-mtdel="${m.id}">🗑 この議事録を消す</button>`:''}</details>`}).join(''):'<div class="ksnote" style="margin:0">まだありません。</div>'}</div>
   <div class="ksnote">📈 進めたら：その日の分 +10EXP（1つのタスクで1日1回）／🏁 完了 +50EXP／⏱ 期限内に完了 +20EXP／👏 応援を送る +3EXP（1日3回まで）。<br>🥕 お野菜十勇士は、シフトから予約と予定をひいた「空き時間」を見て、今日まだ進めていなければ声をかけます（AIは使いません）。</div>`}
// v210 タスクのEXPは「💪 自分のトレーニング」の冒険者（v117）にも入れる → チーム対抗・番付につながる
function trXp(xp,text,stat){if(!xp)return;try{if(typeof trMember!=='function'||typeof gain!=='function')return;gain(trMember(TNm()),stat||'tec',xp,text)}catch(e){console.warn('trXp',e)}}
// 進めた！
function tkProg(id){const t=(D.tasks||[]).find(x=>x.id===id);if(!t)return;const stt={pct:+t.pct||0,steps:(t.steps||[]).map(s=>Object.assign({},s))};
  const o=ov(`<h3>📈 進めた！</h3><p style="margin:0 0 6px"><b>${E(t.x)}</b></p>
   ${stt.steps.length?`<div class="tkck">${stt.steps.map((s,i)=>`<label><input type="checkbox" data-si="${i}" ${s.done?'checked':''}> ${E(s.x)}</label>`).join('')}</div>`:''}
   <div style="font-weight:900;font-size:13px;color:#3c2350;margin-top:6px">どこまで進んだ？</div><div class="tkpc" role="radiogroup" aria-label="進み具合">${[25,50,75,100].map(v=>`<button type="button" role="radio" data-pv="${v}" aria-checked="${stt.pct===v}" class="${stt.pct===v?'on':''}">${v===100?'🏁 完了':v+'％'}</button>`).join('')}</div>
   <div class="ksf"><label>ひとこと（なくてもOK・みんなに見えます）<input id="tkn" maxlength="80" placeholder="例：チラシの文案を2つ作った"></label><button type="button" class="ksbtn g" id="tkok">記録する</button></div>`);
  const setP=v=>{stt.pct=v;o.querySelectorAll('[data-pv]').forEach(b=>{const on=+b.dataset.pv===v;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)})};
  o.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>setP(+b.dataset.pv));
  o.querySelectorAll('[data-si]').forEach(c=>c.onchange=()=>{stt.steps[+c.dataset.si].done=c.checked;const n=stt.steps.length,d=stt.steps.filter(s=>s.done).length;setP(d===n?100:Math.max(stt.pct,[25,50,75].reduce((a,v)=>d/n*100>=v?v:a,0)||25))});
  o.querySelector('#tkok').onclick=async()=>{if(!stt.pct){alert('どこまで進んだか、えらんでね');return}const b=o.querySelector('#tkok');b.disabled=true;const first=!tkToday(t),fin=stt.pct>=100;
    const log=(t.log||[]).concat([{t:now(),date:today(),by:TNm(),pct:stt.pct,note:o.querySelector('#tkn').value.trim()}]).slice(-60);
    const up={pct:stt.pct,steps:stt.steps,log,st:fin?'done':'open'};if(fin){up.doneT=now();up.doneD=today()}
    try{await db().doc('stask/'+t.id).update(up);Object.assign(t,up);o.remove();trXp((first?10:0)+(fin?50+(!t.due||today()<=t.due?20:0):0),`📋 タスク「${t.x}」${fin?'完了！':stt.pct+'％'}`);
      say(fin?`🏁 完了！おつかれさま！ +50EXP${!t.due||today()<=t.due?'＋期限内 +20EXP':''}${first?'＋10EXP':''}`:first?'📈 記録しました +10EXP　みんなのがんばりに出ました':'📈 記録しました（今日の分のEXPはもらっています）');
      if(fin)tkCheer();draw()}catch(e){b.disabled=false;alert('記録できませんでした：'+(e.code||e.message||e)+(e.code==='permission-denied'?'\nFirestoreのルールに stask を足してください。':''))}}}
function tkCheer(){const h=TK_HERO[Math.floor(Math.random()*TK_HERO.length)];const o=ov(`<div style="text-align:center"><canvas data-hero="${h}" style="width:110px;height:auto;aspect-ratio:27/22;image-rendering:pixelated"></canvas><h3>🎉 タスク完了！</h3><p>${E(heroName(h))}「やったね！チームが1歩前に進んだよ。みんなにも伝わっているよ！」</p><button type="button" class="ksbtn" data-x2>ありがとう！</button></div>`);o.querySelector('[data-x2]').onclick=()=>o.remove()}
async function tkCheerTo(id){const t=(D.tasks||[]).find(x=>x.id===id);if(!t||same(t.who,TNm()))return;const c=Object.assign({},t.cheer||{}),n=TNm();if(c[n]){say('もう応援しています');return}c[n]=now();
  try{await db().doc('stask/'+id).update({cheer:c});t.cheer=c;if((D.tasks||[]).reduce((a,x)=>a+Object.entries(x.cheer||{}).filter(([k,v])=>same(k,n)&&dkey(+v||0)===today()).length,0)<=3)trXp(3,`👏 ${t.who}さんのタスクを応援`,'grit');say(`👏 ${t.who}さんを応援しました +3EXP`);draw()}catch(e){alert('できませんでした：'+(e.code||e.message||e))}}
// タスクを入れる・なおす
function tkForm(id){const t=id?(D.tasks||[]).find(x=>x.id===id):null;const st=STAFF();const who0=t?t.who:TNm();
  const o=ov(`<h3>${t?'✎ タスクをなおす':'＋ タスクを入れる'}</h3><div class="ksf"><label>やること<input id="tfx" maxlength="80" value="${E(t?t.x:'')}" placeholder="例：来月のキャンペーンのチラシ案を作る"></label>
   <div class="row2"><label>担当<select id="tfw">${st.map(n=>`<option ${same(n,who0)?'selected':''}>${E(n)}</option>`).join('')}<option value="" ${who0&&st.some(n=>same(n,who0))?'':'selected'}>未定</option></select></label><label>期限<input id="tfd" type="date" value="${E(t?t.due||'':addD(today(),7))}"></label></div>
   <label>1回にかかる目安（分）<input id="tfm" type="number" min="5" max="240" step="5" value="${E(t?t.min||20:20)}"></label>
   <label>小さな手順（1行に1つ・なくてもOK）<textarea id="tfs" rows="3" maxlength="400">${E(t?(t.steps||[]).map(s=>s.x).join('\n'):'')}</textarea></label>
   <button type="button" class="ksbtn" id="tfok">保存する</button>${t&&(isOwn()||t.byUid===uid())?`<button type="button" class="ksbtn w" id="tfdel">🗑 このタスクを消す</button>`:''}</div>`);
  o.querySelector('#tfok').onclick=async()=>{const x=o.querySelector('#tfx').value.trim();if(!x){alert('やることを書いてね');return}
    const old=t?(t.steps||[]):[],steps=o.querySelector('#tfs').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,8).map(s=>({x:s,done:!!(old.find(z=>z.x===s)||{}).done}));
    const d={x,who:o.querySelector('#tfw').value,due:o.querySelector('#tfd').value,min:+o.querySelector('#tfm').value||20,steps};
    try{if(t){await db().doc('stask/'+t.id).update(d)}else await db().collection('stask').add(Object.assign(d,{mid:'',mtitle:'',pct:0,st:'open',log:[],cheer:{},by:TNm(),byUid:uid(),t:now()}));o.remove();await load(1);say('📋 保存しました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e)+(e.code==='permission-denied'?'\nFirestoreのルールに stask を足してください。':''))}};
  const dl=o.querySelector('#tfdel');if(dl)dl.onclick=async()=>{if(!confirm('このタスクを消しますか？'))return;try{await db().doc('stask/'+t.id).delete();o.remove();await load(1);draw()}catch(e){alert(e.code||e.message)}}}
// Talkの女神から：議事録＋タスクの取りこみ
const tkMatch=n=>{const x=nz(n).replace(/(さん|くん|ちゃん|先生)$/,'');if(x.length<2)return '';const st=STAFF();return st.find(s=>nz(s)===x)||st.find(s=>nz(s).startsWith(x)||x.startsWith(nz(s)))||st.find(s=>nz(s).includes(x)||x.includes(nz(s).slice(0,2)))||''};
const tkDate=(s,base)=>{s=String(s||'');let m=s.match(/(\d{4})[-\/年](\d{1,2})[-\/月](\d{1,2})/);if(m)return `${m[1]}-${P2(m[2])}-${P2(m[3])}`;m=s.match(/(\d{1,2})[\/月](\d{1,2})/);if(m){const y=+(base||today()).slice(0,4);let k=`${y}-${P2(m[1])}-${P2(m[2])}`;if(k<addD(base||today(),-60))k=`${y+1}-${P2(m[1])}-${P2(m[2])}`;return k}
  if(/明日/.test(s))return addD(base||today(),1);if(/今日|本日/.test(s))return base||today();if(/来週/.test(s))return addD(base||today(),7);if(/今週/.test(s))return addD(base||today(),4);if(/来月/.test(s))return addD(base||today(),30);m=s.match(/(\d+)\s*日/);if(m&&+m[1]<60)return addD(base||today(),+m[1]);return addD(base||today(),7)};
function tkImport(q){const acts=(q.acts||[]).slice(0,12),base=/^\d{4}-\d\d-\d\d$/.test(q.date||'')?q.date:today();
  const o=ov(`<h3>📝 会議の議事録とタスク</h3><p style="margin:0 0 4px"><b>${E(q.title||'会議')}</b>　<small>${E(q.date||'')}</small></p>
   ${(q.min||[]).length?`<details><summary>議事録を見る</summary><ol style="font-size:13px;line-height:1.6">${q.min.map(x=>`<li>${E(x)}</li>`).join('')}</ol></details>`:''}
   <div class="ksnote">担当と期限をたしかめて「保存」してください。保存すると、担当の人のスタッフルームに入り、お野菜十勇士が毎日サポートします。</div>
   <div class="tkim">${acts.map((a,i)=>`<div class="tkir"><label class="tkon"><input type="checkbox" data-on="${i}" checked> タスク${i+1}</label><div class="ksf">
     <label>やること<input data-x="${i}" maxlength="80" value="${E(a.what||'')}"></label>
     <div class="row2"><label>担当${a.who?`<small>（会議では「${E(a.who)}」）</small>`:''}<select data-w="${i}">${STAFF().map(n=>`<option ${same(n,tkMatch(a.who))?'selected':''}>${E(n)}</option>`).join('')}<option value="" ${tkMatch(a.who)?'':'selected'}>未定</option></select></label>
     <label>期限<input type="date" data-d="${i}" value="${tkDate(a.by,base)}"></label></div>
     <label>1回の目安（分）<input type="number" data-m="${i}" min="5" max="240" step="5" value="${+a.min||20}"></label>
     <label>小さな手順（1行に1つ）<textarea data-s="${i}" rows="2">${E((a.steps||[]).join('\n'))}</textarea></label></div></div>`).join('')||'<div class="ksnote">タスクはありませんでした（議事録だけ保存します）。</div>'}</div>
   <button type="button" class="ksbtn g" id="tiok" style="width:100%">💾 議事録とタスクを保存する</button>`,'kswide');
  o.querySelector('#tiok').onclick=async()=>{const b=o.querySelector('#tiok');b.disabled=true;b.textContent='保存中…';
    const mid=q.id?('talk_'+String(q.id).replace(/[^\w-]/g,'').slice(0,40)):'';const mref=mid?db().doc('smeet/'+mid):db().collection('smeet').doc();
    try{await mref.set({title:String(q.title||'会議').slice(0,60),date:base,minutes:(q.min||[]).map(String).slice(0,12),dec:(q.dec||[]).map(String).slice(0,10),open:(q.open||[]).map(String).slice(0,10),next:(q.next||[]).map(String).slice(0,5),src:'talk',by:TNm(),byUid:uid(),t:now()});
      let n=0;for(let i=0;i<acts.length;i++){if(!o.querySelector(`[data-on="${i}"]`).checked)continue;const x=o.querySelector(`[data-x="${i}"]`).value.trim();if(!x)continue;
        const id=`${mref.id}_${i}`;const ex=(D.tasks||[]).find(t=>t.id===id);if(ex)continue;
        await db().doc('stask/'+id).set({mid:mref.id,mtitle:String(q.title||'会議').slice(0,60),x,who:o.querySelector(`[data-w="${i}"]`).value,due:o.querySelector(`[data-d="${i}"]`).value,min:+o.querySelector(`[data-m="${i}"]`).value||20,
          steps:o.querySelector(`[data-s="${i}"]`).value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,8).map(s=>({x:s,done:false})),pct:0,st:'open',log:[],cheer:{},by:TNm(),byUid:uid(),t:now()});n++}
      o.remove();await load(1);X.sub='task';draw();toKs(1);say(`📋 議事録と、タスク${n}つを保存しました`)}catch(e){b.disabled=false;b.textContent='💾 議事録とタスクを保存する';alert('保存できませんでした：'+(e.code||e.message||e)+(e.code==='permission-denied'?'\nFirestoreのルールに smeet と stask を足してください。':''))}}}
const tkDecode=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return JSON.parse(new TextDecoder().decode(u))};
(function(){let q=null;try{const p=new URLSearchParams(location.search);if(p.get('mtask')){q=tkDecode(p.get('mtask'));sessionStorage.setItem('kq-mtask-in',JSON.stringify(q));p.delete('mtask');p.delete('from');const s=p.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash)}else q=JSON.parse(sessionStorage.getItem('kq-mtask-in')||'null')}catch(e){console.warn('mtask',e)}
  if(!q)return;let n=0;const tick=async()=>{if(!isTr()){if(++n<180)setTimeout(tick,1000);return}
    try{sessionStorage.removeItem('kq-mtask-in')}catch(e){}try{await load(1)}catch(e){}open('task');setTimeout(()=>tkImport(q),300)};setTimeout(tick,900)})();
// 打刻タブの上にも十勇士の声かけ
const _vClock2=vClock;vClock=function(){return tkCoachHTML(1)+_vClock2.apply(this,arguments)};
document.addEventListener('click',e=>{if(tab!=='kqstaff')return;const b=e.target.closest('[data-tkp],[data-tkc],[data-tke],[data-mtdel],[data-act="tkadd2"]');if(!b)return;e.stopPropagation();
  if(b.dataset.tkp)tkProg(b.dataset.tkp);else if(b.dataset.tkc)tkCheerTo(b.dataset.tkc);else if(b.dataset.tke)tkForm(b.dataset.tke);
  else if(b.dataset.mtdel){if(confirm('この議事録を消しますか？（タスクは残ります）'))db().doc('smeet/'+b.dataset.mtdel).delete().then(()=>load(1)).then(draw).catch(er=>alert(er.code||er.message))}else tkForm()},true);
// みんなのがんばりを1日1回お知らせ（ほかの人が進めたとき）
setTimeout(()=>{if(!isTr())return;load().then(()=>{let seen=0;try{seen=+(localStorage.getItem('kq-tkseen')||0)}catch(e){}const ev=[];(D.tasks||[]).forEach(t=>(t.log||[]).forEach(l=>{if(l.t>seen&&!same(l.by,TNm()))ev.push([l,t])}));if(!ev.length)return;ev.sort((a,b)=>b[0].t-a[0].t);
  try{localStorage.setItem('kq-tkseen',String(ev[0][0].t))}catch(e){}const [l,t]=ev[0];say(`🔥 ${l.by}さんが「${t.x}」を${+l.pct>=100?'完了！':l.pct+'％まで進めました！'}${ev.length>1?`（ほか${ev.length-1}件）`:''}　スタッフルーム→📋タスクで応援しよう`)}).catch(()=>{})},9000);
// ---------- 声だけモードなど外から使う API ----------
const ready=async()=>{if(!isTr())throw new Error('トレーナーでログインしてください');await load()};
// 2026-11-28 MITSUさん「今日のスケジュールを分野ボタンの上に」：管理ページ（bunya.js）に出す今日の予定。すでに読んだ予約・予定だけを使う（読みこみなし）。見るだけ（直すのは📋 全体で）
const todayBox=()=>{if(!isTr())return null;if(!D.at)return {wait:1};const k=today(),names=STAFF().filter(n=>allItems(n,k).length||shiftOf(n,k).length);
  return {k,day:jpDay(k)+(isClosed(k)?'（定休日）':''),n:names.length,err:D.err||'',html:names.length?`<div class="ksall">${names.map(n=>allCol(n,k,true)).join('')}</div>`:''}};
const openAll=()=>{X.view='all';X.date=null;open('sched')};
window.KQ_STAFF={open,todayBox,seiseki:(w,k)=>{if(!isTr())return null;if(!D.at)return {wait:1};const m=w==='prev'?addMon(monOf(today()),-1):monOf(today());return {html:seiBox(m,k),err:D.err}},openAll,coach:()=>{try{return D.at?tkCoach(TNm()):null}catch(e){return null}},tasks:()=>(D.tasks||[]).slice(),ready:()=>load(),talkApp:TALK_APP,
  status:async()=>{await ready();const k=today(),w=myWork(k),s=stOf(w),se=sessMin(TNm(),[k]),b=bkOf(TNm(),k).filter(x=>!['fu','rai'].includes(x.st)&&at(k,x.time||'0:00')>now());
    return `${TNm()}さん、${ST_L[s][0]}。`+(w&&w.in?`出勤は${hm(w.in)}${w.out?`、退勤は${hm(w.out)}`:''}、今日の勤務は${Math.floor(workMin(w)/60)}時間${Math.round(workMin(w)%60)}分です。`:'')+(b.length?`次のトレーニング・レッスンは${b[0].time}、${b[0].gname||''}さんです。`:'')+(se.n?`今日はここまで${se.n}回担当しました。`:'')},
  clockIn:async(place,mood)=>{await ready();return clockIn(place||'studio',mood||null)},
  clockOut:async(mood)=>{await ready();return clockOut(mood||null)},
  breakToggle:async()=>{await ready();return breakToggle()},
  mood:async(m)=>{await ready();const w=myWork(today());await saveMoti(w&&w.out?'out':'in',m);await load(1);return true},
  today:async()=>{await ready();const k=today(),me0=TNm(),sh=shiftOf(me0,k),b=bkOf(me0,k);return `今日のシフトは${sh.length?sh.map(x=>/off/.test(x.kind||'')?'休み':`${x.s}から${x.e}`).join('、'):'入っていません'}。担当のトレーニング・レッスンは${b.length}件${b.length?'：'+b.map(x=>`${x.time} ${x.gname||''}さん ${x.prog||''}`).join('、'):''}。`},
  thanks:async(to,text,kind)=>{await ready();await db().collection('thanks').add({from:TNm(),fromUid:uid(),to,kind:kind||'thx',text:String(text||'ありがとう'),date:today(),t:Date.now(),pk:{}});await load(1);return true}};

// ---------- つなぐ ----------
const _rs=render;render=function(){if(tab==='kqstaff'){const y0=window.scrollY;tab='photo';try{_rs.apply(this,arguments)}catch(e){console.warn(e)}tab='kqstaff';
   try{draw()}catch(e){console.warn(e)}if(Math.abs(window.scrollY-y0)>2)window.scrollTo(0,y0);if(isTr()&&!D.busy&&!kqFresh('staff'))load().then(()=>{if(tab==='kqstaff')draw()});return}
  const r=_rs.apply(this,arguments);try{placeGo()}catch(e){console.warn(e)}return r};
kqAuto('staff',()=>{if(tab==='kqstaff'&&isTr()&&!window.kqBusy&&!document.querySelector('.kqov'))load(1).then(()=>{if(tab==='kqstaff'&&!document.querySelector('.kqov'))draw()})});
// 入口に「出勤中」などを出すため、ログイン後に1回読みこむ。運営代表責任者には⚠を1日1回お知らせ
setTimeout(()=>{if(isTr())load().then(()=>{const g=document.getElementById('ksgo');if(g){g.remove();placeGo()}
  if(isOwn()){const n=STAFF().filter(n=>radar(n,D.allWork.filter(x=>same(x.name,n)),D.allMoti.filter(m=>same(m.name,n))).f.some(f=>f[0]==='red')).length;let shown='';try{shown=localStorage.getItem('kq-radar')||''}catch(e){}
   if(n&&shown!==today()){try{localStorage.setItem('kq-radar',today())}catch(e){}say(`👑 気にかけたいスタッフが${n}人います（スタッフルーム → 元気レーダー）`)}}})},7000);
try{if(/[?&]staff=1/.test(location.search))tab='kqstaff'}catch(e){}
render();
// 自動テスト用（tests/kintai.test.js）：勤怠の数え方を外から確かめる。画面からは使わない
try{window.KQ_STAFF._t={D,monthSum,sessMin,trItems,vAtt}}catch(e){}
})();
// ===== v205 ① ゲストの画面：💌 トレーナーにありがとう（ゲスト画面に出すのはこのカードだけ。スタッフの勤怠・シフトは出さない）=====
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof ADMIN==='undefined'||ADMIN)return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');const today=()=>{const d=new Date(Date.now()+((S.dayShift||0)*864e5));return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const ok=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&AUTH.role==='member'&&window.firebase&&firebase.apps&&firebase.apps.length);
const TRS=()=>(typeof TRAINERS!=='undefined'?TRAINERS:[]).filter(t=>t!==(typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:''));
const K='kq-gthx';const sent=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return {}}};
const KD={thx:'😊 ありがとう',fun:'😆 楽しかった',grow:'🌱 できるようになった',cheer:'💪 はげまされた'};
function card(){if(tab!=='hero'||!ok())return;const m=me();if(!m||m.tr)return;const v=document.getElementById('view');if(!v||document.getElementById('kgthx'))return;
  const n=(sent()[today()]||0);const d=document.createElement('div');d.id='kgthx';
  d.style.cssText='background:#fff;border:3px solid #f39a1e;border-radius:16px;padding:10px 12px;margin:10px 0;box-shadow:0 3px 0 #c9781a';
  d.innerHTML=`<div style="display:flex;align-items:center;gap:8px"><span style="font-size:28px" aria-hidden="true">💌</span><div style="flex:1"><b style="font-size:16px;color:#7a4a08">トレーナーに「ありがとう」を送る</b><br><small style="color:#7a6a50">今日のトレーニング・レッスンのお礼やうれしかったことを、トレーナーに届けよう（根性＋3）</small></div></div>
   ${n>=3?'<div style="font-size:13px;color:#3f7d20;margin-top:6px">✅ 今日はもう3回送りました。ありがとう！</div>':`<button type="button" id="kgthxgo" style="margin-top:8px;width:100%;border:none;background:#f39a1e;color:#fff;border-radius:12px;padding:10px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 3px 0 #b86a0a">💌 ありがとうを書く</button>`}`;
  const at=document.getElementById('gsv');if(at&&at.parentNode===v)at.after(d);else v.appendChild(d);
  const go=d.querySelector('#kgthxgo');if(go)go.onclick=form}
function form(){const m=me(),coach=(m&&m.coach)||(window.KQ_COACH&&KQ_COACH[String(m.name||'').replace(/[\s　]/g,'')])||'';
  const o=document.createElement('div');o.className='kqov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');
  o.innerHTML=`<div class="kqbox" style="text-align:left"><button type="button" class="x" aria-label="閉じる">✕</button><h3>💌 トレーナーにありがとう</h3>
   <label style="display:grid;gap:3px;font-weight:800;font-size:13px;margin:8px 0">だれに？<select id="gtto" style="font:inherit;font-size:16px;padding:7px;border-radius:10px;border:2px solid #f3c98a">${TRS().map(t=>`<option ${t===coach?'selected':''}>${E(t)}</option>`).join('')}</select></label>
   <div role="radiogroup" aria-label="気持ち" style="display:flex;flex-wrap:wrap;gap:4px">${Object.entries(KD).map(([k,l],i)=>`<button type="button" role="radio" aria-checked="${i===0}" data-gk="${k}" style="border:2px solid #f39a1e;background:${i===0?'#f39a1e':'#fff'};color:${i===0?'#fff':'#7a4a08'};border-radius:999px;padding:5px 10px;font:inherit;font-weight:800;font-size:13px;cursor:pointer">${l}</button>`).join('')}</div>
   <label style="display:grid;gap:3px;font-weight:800;font-size:13px;margin:8px 0">メッセージ<textarea id="gttx" rows="3" maxlength="140" style="font:inherit;font-size:15px;padding:7px;border-radius:10px;border:2px solid #f3c98a" placeholder="例：今日のヨガ、肩がすごく軽くなりました！"></textarea></label>
   <p style="font-size:12px;color:#7a6a50">送った言葉は、えらんだトレーナーと運営のスタッフが読みます。</p>
   <div class="row"><button type="button" class="on" id="gtok">送る</button></div></div>`;
  document.body.appendChild(o);o.querySelector('.x').onclick=()=>o.remove();let kind='thx';
  o.querySelectorAll('[data-gk]').forEach(b=>b.onclick=()=>{kind=b.dataset.gk;o.querySelectorAll('[data-gk]').forEach(x=>{const on=x===b;x.style.background=on?'#f39a1e':'#fff';x.style.color=on?'#fff':'#7a4a08';x.setAttribute('aria-checked',on)})});
  o.querySelector('#gtok').onclick=async()=>{const text=o.querySelector('#gttx').value.trim(),to=o.querySelector('#gtto').value;if(!text){alert('ひとこと書いてね');return}
    const b=o.querySelector('#gtok');b.disabled=true;try{await firebase.firestore().collection('gThanks').add({uid:AUTH.user.uid,gname:(me()&&me().name)||AUTH.name||'',to,kind,text,date:today(),t:Date.now()});
      const s0=sent();s0[today()]=(s0[today()]||0)+1;try{localStorage.setItem(K,JSON.stringify({[today()]:s0[today()]}))}catch(e){}
      try{const mm=me();if(typeof gain==='function')gain(mm,'grit',3,`💌 ${to}さんにありがとうを送った`)}catch(e){}
      o.remove();try{toast(`💌 ${to}さんに届けました！`)}catch(e){}const c=document.getElementById('kgthx');if(c)c.remove();card()}
    catch(e){alert('送れませんでした：'+(e.code||e.message||e));b.disabled=false}}}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{card()}catch(e){console.warn(e)}return r};
})();
