// ===== キタエル・クエスト v203：👔 スタッフルーム（勤怠管理 ＋ スケジュール ＋ モチベーション）MITSUさん 2026-11-24 =====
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
const D={at:0,busy:0,err:'',work:[],moti:[],goals:[],thanks:[],now:[],shifts:[],bk:[],one:[],allWork:[],allMoti:[],allGoals:[],rng:''};
const X={sub:'clock',view:'week',date:null,mon:null,who:null,ow:null,thF:'all'};
async function load(force){if(!isTr()||D.busy)return;if(!force&&Date.now()-D.at<45000)return;D.busy=1;D.err='';
  const td=today(),mon=X.mon||monOf(td),from=[addD(td,-45),mon+'-01',X.date?addD(X.date,-7):td].sort()[0],to=[monDays(mon).slice(-1)[0],addD(td,40),X.date?addD(X.date,7):td].sort().slice(-1)[0];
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
   safe(async()=>{D.bk=(await all(db().collection('bookings').where('date','>=',from).where('date','<=',to))).filter(b=>!['tori','cxl'].includes(b.st))},'トレーニング予約'),
   isOwn()?safe(async()=>{D.allWork=await all(db().collection('work').where('date','>=',from).where('date','<=',to))},'みんなの勤怠'):null,
   isOwn()?safe(async()=>{D.allMoti=await all(db().collection('moti').where('date','>=',addD(td,-60)))},'みんなの気分'):null,
   isOwn()?safe(async()=>{D.allGoals=await all(db().collection('sgoal').where('mon','==',monOf(td)))},'みんなの目標'):null,
   isOwn()?safe(async()=>{D.one=await all(db().collection('s1on1'))},'1on1メモ'):null
  ]);
  D.rng=from+'〜'+to;D.own=isOwn();D.at=Date.now();D.busy=0}

// ---------- 計算 ----------
const wid=(k,u)=>`${k}_${u||uid()}`;
const myWork=k=>D.work.find(w=>w.date===k);
function brMin(w,tNow){if(!w)return 0;if(w.brFix!=null)return +w.brFix||0;return (w.br||[]).reduce((a,b)=>a+Math.max(0,((b.e||(w.out?w.out:tNow||now()))-b.s)/6e4),0)}
function workMin(w,tNow){if(!w||!w.in)return 0;const end=w.out||(tNow||now());return Math.max(0,(end-w.in)/6e4-brMin(w,tNow))}
function stOf(w){if(!w||!w.in)return 'none';if(w.out)return 'out';const b=(w.br||[]).slice(-1)[0];return b&&!b.e?'brk':'in'}
const ST_L={none:['まだ出勤していません','#8a8f7a'],in:['出勤中','#3f7d20'],brk:['休憩中','#f39a1e'],out:['退勤しました','#2f6fb0']};
const shiftOf=(name,k)=>D.shifts.filter(s=>s.date===k&&same(s.name,name)).sort((a,b)=>(a.s||'').localeCompare(b.s||''));
const workShift=(name,k)=>shiftOf(name,k).find(s=>s.kind!=='off');
const bkOf=(name,k)=>D.bk.filter(b=>b.date===k&&same(b.tr,name)).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
const bkDone=b=>b.st==='rai'||(b.st!=='fu'&&b.date<today()&&['kaku','gok'].includes(b.st));
function lateOf(w,name){if(!w||!w.in)return 0;const s=workShift(name,w.date);if(!s||!s.s)return 0;const d=(w.in-at(w.date,s.s))/6e4;return d>LATE?Math.round(d):0}
function sessMin(name,days){let n=0,m=0,on=0;days.forEach(k=>bkOf(name,k).filter(bkDone).forEach(b=>{n++;m+=+b.min||60;if(ONL(b.studio))on++}));return {n,m,on}}
function monthSum(name,mon,works){const ds=monDays(mon),W=works.filter(w=>w.date&&w.date.startsWith(mon)&&w.in);
  let wm=0,ot=0,br=0,late=0,days=0,brShort=0;W.forEach(w=>{const m=workMin(w),b=brMin(w);wm+=m;br+=b;days++;if(m>OT_DAY)ot+=m-OT_DAY;if(lateOf(w,name))late++;if((m>8*60&&b<60)||(m>6*60&&b<45))brShort++});
  let plan=0;ds.forEach(k=>{const s=workShift(name,k);if(s&&s.s&&s.e)plan+=Math.max(0,toMin(s.e)-toMin(s.s))});
  const se=sessMin(name,ds);return {days,wm,ot,br,late,brShort,plan,se,rate:wm?Math.round(se.m/wm*100):0}}
function streak(works){const set=new Set(works.filter(w=>w.in).map(w=>w.date));let n=0,k=today();if(!set.has(k))k=addD(k,-1);while(set.has(k)){n++;k=addD(k,-1)}return n}

// ---------- 💖 スタッフLv・バッジ ----------
const LVT=[[1,'🌱','たね'],[3,'🌿','ふたば'],[6,'🍃','わかば'],[10,'🌳','しげみ'],[15,'🌻','はなさく'],[20,'🍅','みのり'],[30,'👑','ミドリ村の守り人']];
function expOf(name,works,motis,goals){const tk=D.thanks;let x=0;const det=[];
  const wd=works.filter(w=>w.in).length;x+=wd*10;det.push(['⏰ 出勤',wd,'×10']);
  const mc=motis.length;x+=mc*5;det.push(['💖 気分チェック',mc,'×5']);
  const sentBy={};tk.filter(t=>same(t.from,name)).forEach(t=>{sentBy[t.date]=(sentBy[t.date]||0)+1});const sent=Object.values(sentBy).reduce((a,n)=>a+Math.min(3,n),0);x+=sent*5;det.push(['😊 ありがとうを送った',sent,'×5（1日3回まで）']);
  const got=tk.filter(t=>same(t.to,name)).length;x+=got*15;det.push(['🎁 ありがとうをもらった',got,'×15']);
  const gd=goals.reduce((a,g)=>a+(g.items||[]).filter(i=>i.done).length,0);x+=gd*30;det.push(['🎯 目標を達成',gd,'×30']);
  const ses=D.bk.filter(b=>same(b.tr,name)&&bkDone(b)).length;x+=ses*10;det.push(['🏋 トレーニング・レッスン',ses,'×10']);
  return {x,det}}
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
.ksf{display:grid;gap:8px}.ksf label{display:grid;gap:3px;font-size:13px;font-weight:800;color:#3c2350}.ksf input,.ksf select,.ksf textarea{font:inherit;font-size:15px;border:2px solid #d9c8e6;border-radius:10px;padding:7px 9px;background:#fff}.ksf .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ksbtn{border:none;background:#8e44ad;color:#fff;border-radius:12px;padding:10px 14px;font:inherit;font-weight:900;font-size:15px;cursor:pointer;box-shadow:0 3px 0 #5b2a75}.ksbtn.g{background:#3f7d20;box-shadow:0 3px 0 #2c5a14}.ksbtn.w{background:#fff;color:#5b2a75;border:2px solid #8e44ad;box-shadow:none}.ksbtn.sm{padding:5px 10px;font-size:12.5px}
.ksface{display:flex;gap:4px;justify-content:center;margin:4px 0 8px}.ksface button{border:3px solid #e3d4ee;background:#fff;border-radius:14px;font-size:30px;width:56px;height:60px;cursor:pointer;display:grid;place-items:center;line-height:1}.ksface button small{font-size:9px;color:#6a5a75;font-weight:800}.ksface button.on{border-color:#8e44ad;background:#f3e9fa;transform:translateY(-2px)}
.kslv{display:flex;gap:12px;align-items:center}.kslv .em{font-size:46px}.kslv b{font-size:22px;color:#3c2350}.ksprog{height:12px;background:#eee4f4;border-radius:999px;overflow:hidden;margin-top:4px}.ksprog i{display:block;height:100%;background:linear-gradient(90deg,#8cc63f,#f6c445)}
.ksbdg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.ksbdg div{text-align:center;font-size:10px;line-height:1.3;color:#6a5a75;background:#faf6fd;border-radius:10px;padding:4px 2px}.ksbdg canvas{width:42px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;display:block;margin:0 auto}.ksbdg .no{opacity:.35;filter:grayscale(1)}.ksbdg b{display:block;font-size:10.5px;color:#3c2350}
.kstree{background:linear-gradient(#f3ffe0,#fffef6);border:3px solid #8cc63f;border-radius:16px;padding:10px}.ksth{display:grid;gap:6px}.ksth>div{background:#fff;border-radius:12px;padding:8px 10px;border-left:6px solid #f6c445;font-size:13.5px;line-height:1.55}.ksth small{color:#7a8460}.ksth .pk{border:none;background:#fff4d6;border-radius:999px;padding:2px 9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;margin-top:3px}
.ksrad{display:grid;gap:8px}.ksrad>div{background:#fff;border:3px solid #e3d4ee;border-radius:14px;padding:10px}.ksrad>div.warn{border-color:#e8452c;background:#fff6f3}.ksrad h4{margin:0;font-size:16px;display:flex;justify-content:space-between;align-items:center;gap:6px}
.ksflag{display:block;font-size:12.5px;border-radius:8px;padding:3px 8px;margin:3px 0;line-height:1.45}.ksflag.red{background:#ffe3dc;color:#a8321c}.ksflag.org{background:#fff0d6;color:#8a5208}.ksflag.gry{background:#efefe8;color:#5d5d50}.ksflag.blu{background:#e5f1ff;color:#24507a}.ksflag.ok{background:#e8f8d8;color:#2c5a14}
.kssp{display:flex;align-items:flex-end;gap:2px;height:34px;margin:4px 0}.kssp i{flex:1;background:#c9b3db;border-radius:3px 3px 0 0;min-height:2px}.kssp i.lo{background:#e8452c}.kssp i.hi{background:#8cc63f}
.ksmsg{background:#fff6f3;border:2px solid #f3b3a3;border-radius:12px;padding:8px 10px;font-size:13px;line-height:1.6;margin:8px 0}
.ksnote{font-size:12px;color:#7a8460;line-height:1.6;margin:8px 2px}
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
  <div class="ksc"><h3>📅 わたしの今日の予定</h3>
   ${sh.length?sh.map(x=>`<div>${shiftLabel(x)}</div>`).join(''):'<div class="ksnote" style="margin:0">今日のシフトは入っていません（📅 スケジュールで入れられます）</div>'}
   ${nextB?`<div class="ksmsg" style="background:#fffbe6;border-color:#f6c445">⏭ 次は <b>${E(nextB.time)}</b> ${E(nextB.gname||'')}さん（${E(PK(nextB.prog))}${ONL(nextB.studio)?'・💻Zoom':''}）　あと${Math.max(0,Math.round((at(k,nextB.time)-now())/6e4))}分</div>`:''}
   ${bks.length?`<ul class="ksl">${bks.map(b=>`<li><b>${E(b.time)}</b><span>${E(b.gname||'')}さん　${E(PK(b.prog))}（${+b.min||60}分）<br><small>${ONL(b.studio)?'💻 オンライン（Zoom）':'🏠 '+E(b.studio||'')}　${b.st==='rai'?'✅ 来館':b.st==='fu'?'✕ 不在':b.st==='kaku'?'本予約':'仮予約・承認まち'}</small></span></li>`).join('')}</ul>`:'<div class="ksnote">今日のトレーニング予約（担当）はありません</div>'}
  </div>
  <div class="ksc"><h3>👥 いま出勤しているスタッフ（${nowL.length}人）</h3>
   ${nowL.length?`<ul class="ksl">${nowL.map(n=>`<li><b style="color:${n.st==='brk'?'#f39a1e':'#3f7d20'}">${n.st==='brk'?'☕休憩':'出勤中'}</b><span>${E(n.name)}さん${n.place==='online'?'　💻':''}　<small>${hm(n.t)}〜</small></span></li>`).join('')}</ul>`:'<div class="ksnote" style="margin:0">まだだれも出勤していません</div>'}
  </div>
  <div class="ksnote">⏰ 出勤・退勤の時刻は自分のスマホの時計で記録されます。押しわすれたときは「📊 勤怠」から理由を書いてなおせます（なおした記録は残ります）。<br>🔒 勤怠と気分チェックは<b>本人と運営代表責任者だけ</b>が見られます。シフトと「いま出勤しているか」はスタッフみんなが見られます。</div>`}
const KIND_S={work:['出勤','#8e44ad'],online:['オンライン','#2f8fb0'],study:['研修・会議','#c88a3a'],off:['休み','#2f6fb0']};
const shiftLabel=x=>{const L=KIND_S[x.kind]||KIND_S.work;return `<span class="kschip" style="background:${L[1]}">${L[0]}</span>${x.kind==='off'?'':`<b>${E(x.s||'')}〜${E(x.e||'')}</b>`} ${x.memo?`<small>${E(x.memo)}</small>`:''}`};

// ---------- 📅 スケジュール ----------
const canEditName=n=>isOwn()||same(n,TNm());
function tlBar(name,k,showWork){const S0=9*60,S1=22*60,T=S1-S0,pc=m=>Math.max(0,Math.min(100,(m-S0)/T*100));let h='';
  shiftOf(name,k).filter(s=>s.kind!=='off'&&s.s&&s.e).forEach(s=>{h+=`<i class="sh" style="left:${pc(toMin(s.s))}%;width:${pc(toMin(s.e))-pc(toMin(s.s))}%"></i>`});
  bkOf(name,k).filter(b=>b.st!=='fu').forEach(b=>{const a=toMin(b.time||'0:00');h+=`<i class="bk ${ONL(b.studio)?'on':''}" style="left:${pc(a)}%;width:${pc(a+(+b.min||60))-pc(a)}%" title="${E(b.time)} ${E(b.gname||'')}">${E((b.gname||'').slice(0,4))}</i>`});
  if(showWork){const w=showWork;if(w&&w.in){const d0=new Date(w.in),a=d0.getHours()*60+d0.getMinutes(),e=w.out?new Date(w.out):(w.date===today()?new Date(now()):null);if(e){const b=e.getHours()*60+e.getMinutes();h+=`<i class="wk" style="left:${pc(a)}%;width:${pc(b)-pc(a)}%"></i>`}}}
  return `<div class="kstl" aria-hidden="true">${h}</div>`}
const hrRow=`<div class="kshr" aria-hidden="true"><span>9</span><span>11</span><span>13</span><span>15</span><span>17</span><span>19</span><span>22</span></div>`;
function vSched(){const td=today();X.date=X.date||td;const v=X.view;
  const bar=`<div class="ksbar">${[['day','日'],['week','週'],['month','月']].map(([k,l])=>`<button type="button" data-view="${k}" class="${v===k?'on':''}">${l}</button>`).join('')}<button type="button" class="ksbtn sm" data-act="shadd" style="margin-left:auto">＋ シフトを入れる</button></div>`;
  if(v==='day'){const k=X.date;return bar+`<div class="ksbar"><button type="button" class="nav" data-mv="-1" aria-label="前の日">‹</button><b>${jpDay(k)}${isClosed(k)?'（定休日）':''}${k===td?'　今日':''}</b><button type="button" class="nav" data-mv="1" aria-label="次の日">›</button>${k!==td?'<button type="button" data-mv="0">今日</button>':''}</div>
    ${(()=>{const idle=STAFF().filter(n=>{const w=same(n,TNm())?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null);return !shiftOf(n,k).length&&!bkOf(n,k).length&&!(w&&w.in)});return idle.length?`<div class="ksnote" style="margin:0 2px 8px">シフト・予約なし：${idle.map(E).join('、')}</div>`:''})()}
    ${STAFF().filter(n=>{const w=same(n,TNm())?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null);return shiftOf(n,k).length||bkOf(n,k).length||(w&&w.in)}).map(n=>{const sh=shiftOf(n,k),bk=bkOf(n,k),mine=same(n,TNm()),w=mine?myWork(k):(isOwn()?D.allWork.find(x=>x.date===k&&same(x.name,n)):null),se=bk.filter(b=>b.st!=='fu');
      return `<div class="ksc" style="${mine?'box-shadow:0 0 0 2px #f6c445,0 2px 0 #d3c0e2':''}"><h3>${E(n)}${mine?'（わたし）':''}</h3>
       <div>${sh.length?sh.map(x=>`${shiftLabel(x)}${canEditName(n)?` <button type="button" class="ksbtn w sm" data-shdel="${x.id}" aria-label="このシフトを消す">✕</button>`:''}`).join('<br>'):'<small style="color:#9a9a8a">シフトなし</small>'}
       ${w&&w.in?`<br><span class="kschip" style="background:#3f7d20">実績</span><b>${hm(w.in)}〜${w.out?hm(w.out):'出勤中'}</b> <small>勤務 ${fmtM(workMin(w))}</small>`:''}</div>
       ${tlBar(n,k,w)}${hrRow}
       ${se.length?`<ul class="ksl">${se.map(b=>`<li><b>${E(b.time)}</b><span>${E(b.gname||'')}さん　${E(PK(b.prog))}（${+b.min||60}分）${ONL(b.studio)?'　💻Zoom':'　'+E(b.studio||'')}</span></li>`).join('')}</ul>`:''}</div>`}).join('')}
    <div class="ksnote">紫の点線＝シフト／赤＝トレーニング・レッスン（青＝💻オンライン）／下の緑の線＝実際の勤務（本人と運営代表責任者だけ）</div>`}
  if(v==='week'){const k0=addD(X.date,-((wdOf(X.date)+6)%7)),ds=Array.from({length:7},(_,i)=>addD(k0,i));
    return bar+`<div class="ksbar"><button type="button" class="nav" data-mv="-7" aria-label="前の週">‹</button><b>${jpDay(ds[0])}〜${jpDay(ds[6])}</b><button type="button" class="nav" data-mv="7" aria-label="次の週">›</button><button type="button" data-mv="0">今週</button></div>
    <div class="kswrap"><table class="kstbl"><thead><tr><th>スタッフ</th>${ds.map(k=>`<th style="${k===td?'background:#fff2a8':''}">${dObj(k).getDate()}<br>${WD[wdOf(k)]}${isClosed(k)?'<br>休':''}</th>`).join('')}<th>計</th></tr></thead><tbody>
    ${STAFF().map(n=>{let pm=0,sn=0;const cells=ds.map(k=>{const s=shiftOf(n,k),b=bkOf(n,k).filter(x=>x.st!=='fu');sn+=b.length;s.forEach(x=>{if(x.kind!=='off'&&x.s&&x.e)pm+=toMin(x.e)-toMin(x.s)});
       return `<td data-goday="${k}" style="cursor:pointer;${isClosed(k)?'background:#f1f1ec;':''}${k===td?'background:#fffbe6;':''}">${s.map(x=>x.kind==='off'?'<span style="color:#2f6fb0;font-weight:800">休</span>':`<span style="color:${(KIND_S[x.kind]||KIND_S.work)[1]};font-weight:800">${E((x.s||'').replace(':00',''))}-${E((x.e||'').replace(':00',''))}</span>`).join('<br>')}${b.length?`<br><span style="color:#e8452c;font-weight:800">●${b.length}</span>`:''}</td>`}).join('');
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
     return `<div data-goday="${k}" class="${isClosed(k)?'cl':''} ${k===td?'td':''}"><b>${dObj(k).getDate()}</b>${isClosed(k)?' 定休':''}<br>${s.map(x=>x.kind==='off'?'<span class="off">休み</span>':`<span class="s">${E((x.s||'').replace(':00',''))}-${E((x.e||'').replace(':00',''))}</span>`).join('<br>')}${b.length?`<br><span class="r">●${b.length}</span>`:''}${w&&w.in?`<br><span class="w">✓${hrs(workMin(w))}h</span>`:''}</div>`}).join('')}</div>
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
  o.querySelector('#shk').onchange=e=>{const off=e.target.value==='off';o.querySelector('#shs').disabled=off;o.querySelector('#she').disabled=off};
  o.querySelector('#shok').onclick=async()=>{const n=o.querySelector('#shn').value,kd=o.querySelector('#shk').value,s=o.querySelector('#shs').value,e=o.querySelector('#she').value,memo=o.querySelector('#shm').value.trim();
    if(kd!=='off'&&(!s||!e||toMin(e)<=toMin(s))){alert('終了は開始よりあとにしてね');return}
    const mode=o.querySelector('input[name=shmode]:checked').value;let days=[];
    if(mode==='one'){const d=o.querySelector('#shd').value;if(!d){alert('日付をえらんでね');return}days=[d]}else{const wds=[...o.querySelectorAll('#shwd input:checked')].map(x=>+x.value);if(!wds.length){alert('曜日をえらんでね');return}days=monDays(o.querySelector('#shmon').value).filter(d=>wds.includes(wdOf(d)))}
    const b=o.querySelector('#shok');b.disabled=true;b.textContent='保存しています…';
    try{for(const d of days){const dup=shiftOf(n,d).find(x=>x.kind===kd&&x.s===(kd==='off'?'':s));if(dup)continue;await db().collection('shifts').add({name:n,date:d,s:kd==='off'?'':s,e:kd==='off'?'':e,kind:kd,memo,by:TNm(),byUid:uid(),t:Date.now()})}
      o.remove();await load(1);say(`📅 シフトを${days.length}日分 入れました`);draw()}catch(err){alert('保存できませんでした：'+(err.code||err.message||err));b.disabled=false;b.textContent='保存する'}}}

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
    ${ms.brShort?`<div class="ksflag org">☕ 休憩が少ない日が ${ms.brShort}日 あります（6時間こえ→45分、8時間こえ→60分）</div>`:''}
    <div class="ksbar"><button type="button" class="ksbtn sm" data-csv="me">📥 CSV（Excel）で出す</button>${own?'<button type="button" class="ksbtn sm g" data-csv="all">📥 スタッフ全員のCSV</button>':''}${same(who,TNm())?'<button type="button" class="ksbtn w sm" data-fix="new">＋ 打刻をわすれた日を追加</button>':''}</div></div>
   <div class="kswrap"><table class="kstbl"><thead><tr><th>日</th><th>シフト</th><th>出勤</th><th>退勤</th><th>休憩</th><th>勤務</th><th>残業</th><th>トレ<br>レッスン</th><th></th></tr></thead><tbody>
   ${rows.map(k=>{const w=works.find(x=>x.date===k),s=workShift(who,k),off=shiftOf(who,k).find(x=>x.kind==='off'),se=sessMin(who,[k]),m=workMin(w),lt=lateOf(w,who);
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
    monDays(mon).forEach(k=>{const w=works.find(x=>x.date===k),s=workShift(n,k),off=shiftOf(n,k).find(x=>x.kind==='off'),se=sessMin(n,[k]);if(!w&&!s&&!se.n&&!off)return;any=1;const m=workMin(w);
      lines.push([n,k,WD[wdOf(k)],w&&w.in?(w.place==='online'?'オンライン':'スタジオ'):'',s?`${s.s}-${s.e}`:off?'休み':'',w&&w.in?hm(w.in):'',w&&w.out?hm(w.out):'',w&&w.in?Math.round(brMin(w)):'',w&&w.in?hrs(m):'',m>OT_DAY?hrs(m-OT_DAY):'',lateOf(w,n)||'',se.n||'',se.on||'',se.n?hrs(se.m):'',w&&w.ed?w.ed.map(x=>x.why).join(' / '):''].map(q).join(','))});
    if(any||!all){const ms=monthSum(n,mon,works);sum.push([n,ms.days,hrs(ms.wm),hrs(ms.ot),hrs(ms.br),ms.late,hrs(ms.plan),ms.se.n,hrs(ms.se.m),ms.rate+'%'].map(q).join(','))}});
  lines.push('');lines.push(['まとめ','出勤日数','勤務(時間)','残業(時間)','休憩(時間)','遅刻(回)','シフト予定(時間)','トレーニング・レッスン(回)','トレーニング・レッスン(時間)','勤務のうちトレ・レッスン'].map(q).join(','));sum.forEach(s=>lines.push(s));
  const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`勤怠_${mon}${all?'_全員':'_'+names[0]}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);say('📥 CSVを作りました')}

// ---------- 💖 げんき（モチベーション）----------
const TK={thx:['😊','ありがとう'],nice:['👏','ナイス！'],help:['💪','たすかった！'],cute:['🌸','すてき！'],grow:['🌱','成長してる！']};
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
  <div class="kstree"><h3 style="margin:0 0 4px;color:#2c5a14">🌳 ありがとうの木　<small style="font-size:12px;color:#5d6b43">もらった ${got}回（今月${gotM}回）</small></h3>
   <div class="ksnote" style="margin:0 0 6px">スタッフ同士で「ありがとう」「ナイス！」を送りあおう。送ると+5EXP、もらうと+15EXP。スタッフみんなが見られます。</div>
   <button type="button" class="ksbtn g" data-act="thx" style="width:100%">😊 ありがとうを送る</button>
   <div class="ksbar">${[['all','みんな'],['me','わたしあて'],['sent','送った']].map(([k,l])=>`<button type="button" data-thf="${k}" class="${thF===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="ksth">${list.length?list.map(t=>{const k=TK[t.kind]||TK.thx,pk=Object.keys(t.pk||{});return `<div><b>${k[0]} ${E(t.from)}</b> → <b>${E(t.to)}</b>さん　<small>${k[1]}</small><br>${E(t.text||'')}<br><small>${jpDay(t.date)}</small>
     <button type="button" class="pk" data-pk="${t.id}" aria-label="パチパチする ${pk.length}人">👏 パチパチ ${pk.length||''}</button>${(same(t.fromUid||'',uid())||isOwn())?` <button type="button" class="pk" data-tdel="${t.id}" aria-label="このありがとうを消す">消す</button>`:''}</div>`}).join(''):'<div>まだありません。最初の「ありがとう」を送ってみよう！</div>'}</div></div>`}
function thxForm(to0){const me0=TNm(),stt={kind:'thx'};const o=ov(`<h3>😊 ありがとうを送る</h3><div class="ksf">
   <label>だれに？<select id="tkto">${STAFF().concat([OWNER_NM]).filter(n=>!same(n,me0)).map(n=>`<option ${same(n,to0)?'selected':''}>${E(n)}</option>`).join('')}</select></label>
   <div role="radiogroup" aria-label="種類" style="display:flex;flex-wrap:wrap;gap:4px">${Object.entries(TK).map(([k,l])=>`<button type="button" role="radio" aria-checked="${k==='thx'}" data-tk="${k}" class="ksbtn ${k==='thx'?'':'w'} sm">${l[0]} ${l[1]}</button>`).join('')}</div>
   <label>メッセージ<textarea id="tktx" rows="3" maxlength="200" placeholder="例：今日の受付、かわってくれて本当にたすかりました！"></textarea></label>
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
    return {n,r,red,h:`<div class="${r.f.length?'warn':''}"><h4><span>${E(n)}　<small style="font-size:12px;color:${ln&&ln.st!=='out'?'#3f7d20':'#9a9a8a'}">${ln?(ln.st==='out'?'退勤':ln.st==='brk'?'☕休憩中':'出勤中'):'今日は未出勤'}</small></span><span style="font-size:22px">${r.a7==null?'—':FACE[Math.round(r.a7)]}</span></h4>
     <div class="kssp">${m14.map(a=>`<i class="${a==null?'':a<=2?'lo':a>=4?'hi':''}" style="height:${a==null?2:Math.round(a/5*100)}%"></i>`).join('')}</div>
     ${r.f.length?r.f.map(f=>`<span class="ksflag ${f[0]}">${E(f[1])}　<small>${E(f[2])}</small></span>`).join(''):'<span class="ksflag ok">🌿 いい調子です</span>'}
     <div style="font-size:12.5px;color:#5d6b43;margin:4px 0">今月：出勤${ms.days}日・勤務${hrs(ms.wm)}h・残業${hrs(ms.ot)}h・トレ/レッスン${ms.se.n}回・ありがとう${D.thanks.filter(t=>same(t.to,n)&&t.date.startsWith(mon)).length}回${lastW?`<br>💬「${E(lastW.w)}」<small>${jpDay(lastW.date)}</small>`:''}</div>
     ${g&&(g.items||[]).length?`<div style="font-size:12.5px">🎯 ${g.items.map(i=>`${i.done?'✅':'□'}${E(i.x)}`).join('　')} <button type="button" class="ksbtn w sm" data-cheer="${E(n)}">👑 応援コメント</button></div>`:'<div style="font-size:12px;color:#9a9a8a">🎯 今月の目標 まだ</div>'}
     <div class="ksbar"><button type="button" class="ksbtn g sm" data-thxto="${E(n)}">😊 ありがとうを送る</button><button type="button" class="ksbtn sm" data-one="${E(n)}">📝 1on1メモ</button></div>
     ${ones.length?`<details><summary style="font-size:12.5px;cursor:pointer">1on1メモ（${ones.length}）</summary><ul class="ksl">${ones.slice(0,8).map(x=>`<li><b>${E(x.date.slice(5))}</b><span>${E(x.text)}${x.next?`<br><small>次にやること：${E(x.next)}</small>`:''}</span></li>`).join('')}</ul></details>`:''}</div>`}});
  cards.sort((a,b)=>(b.red-a.red)||(b.r.f.length-a.r.f.length));const nW=cards.filter(c=>c.r.f.length).length;
  return `<div class="ksc" style="border-color:#f6c445;background:#fffdf2"><h3>👑 スタッフの元気レーダー</h3><div style="font-size:13px;line-height:1.6">⚠ 気にかけたい人：<b style="font-size:18px;color:#e8452c">${nW}人</b>／${cards.length}人<br>元気・やる気の平均、下がり方、休みなし、働きすぎ、休憩不足、ありがとうが届いていない、気になるひとこと を毎日チェックします。</div>
   <div class="ksnote" style="margin:4px 0 0">この画面は運営代表責任者だけが見られます。⚠ が出たら、まず声をかけて話を聞く・ありがとうを伝える・シフトを見直す、がおすすめです。</div></div>
   <div class="ksrad">${cards.map(c=>c.h).join('')}</div>`}
function oneForm(n){const o=ov(`<h3>📝 1on1メモ　${E(n)}さん</h3><div class="ksf"><label>日付<input id="ond" type="date" value="${today()}"></label><label>話したこと<textarea id="ont" rows="4" maxlength="600"></textarea></label><label>次にやること（なくてもOK）<input id="onn" maxlength="120"></label><button type="button" class="ksbtn" id="onok">保存する</button><div class="ksnote" style="margin:0">運営代表責任者だけが見られます（本人にも見えません）</div></div>`);
  o.querySelector('#onok').onclick=async()=>{const text=o.querySelector('#ont').value.trim();if(!text){alert('話したことを書いてね');return}try{await db().collection('s1on1').add({name:n,date:o.querySelector('#ond').value||today(),text,next:o.querySelector('#onn').value.trim(),t:Date.now()});o.remove();await load(1);say('📝 1on1メモを保存しました');draw()}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}}
function cheerForm(n){const g=D.allGoals.find(x=>same(x.name,n));if(!g)return;const o=ov(`<h3>👑 ${E(n)}さんの目標に応援コメント</h3><div class="ksf"><label>コメント<input id="chx" maxlength="120" placeholder="例：いい目標！応援してるよ"></label><button type="button" class="ksbtn" id="chok">送る</button></div>`);
  o.querySelector('#chok').onclick=async()=>{const t=o.querySelector('#chx').value.trim();if(!t)return;try{await db().doc('sgoal/'+g.id).update({cheer:(g.cheer||[]).concat([{by:TNm(),text:t,t:Date.now()}])});o.remove();await load(1);say('👑 応援コメントを送りました');draw()}catch(e){alert('送れませんでした：'+(e.code||e.message||e))}}}

// ---------- ページ ----------
function draw(){if(tab!=='kqstaff')return;const v=document.getElementById('view');if(!v)return;
  if(!isTr()){v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks"><h2>👔 スタッフルーム</h2><div class="ksc">トレーナーのアカウントでログインすると使えます。</div></div>`;v.querySelector('#subback').onclick=back;return}
  const own=isOwn(),T=[['clock','⏰ 打刻'],['sched','📅 スケジュール'],['att','📊 勤怠'],['moti','💖 げんき']].concat(own?[['owner','👑 元気レーダー']]:[]);
  if(X.sub==='owner'&&!own)X.sub='clock';
  const body=!D.at?'<div class="ksc">読みこみ中…</div>':X.sub==='clock'?vClock():X.sub==='sched'?vSched():X.sub==='att'?vAtt():X.sub==='moti'?vMoti():vOwner();
  v.innerHTML=`<button type="button" id="subback" class="subback">‹ もどる</button><div class="ks"><h2>👔 スタッフルーム</h2><div class="sub">出勤・退勤、スケジュール、勤怠、そして毎日のげんき。スタッフが気持ちよく働けるように。</div>
   <div class="kstabs" role="tablist">${T.map(([k,l])=>`<button type="button" role="tab" aria-selected="${X.sub===k}" data-sub="${k}" class="${X.sub===k?'on':''}">${l}</button>`).join('')}</div>
   ${D.err?`<div class="ksmsg">一部を読みこめませんでした（${E(D.err)}）。Firestoreのルールを貼りかえると直ります。</div>`:''}${body}</div>`;
  v.querySelector('#subback').onclick=back;
  v.querySelectorAll('[data-sub]').forEach(b=>b.onclick=async()=>{X.sub=b.dataset.sub;draw();window.scrollTo(0,0);if(isOwn()&&!D.own){await load(1);draw()}});
  v.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{const a=b.dataset.act;
    if(a==='in'||a==='inon')moodSheet('in',m=>clockIn(a==='inon'?'online':'studio',m));
    else if(a==='out')moodSheet('out',m=>clockOut(m));
    else if(a==='br'){b.disabled=true;try{await breakToggle()}catch(e){alert('記録できませんでした：'+(e.code||e.message||e))}draw()}
    else if(a==='mood'){const w=myWork(today());const stt={g:0,y:0};const o=ov(`<h3 style="text-align:center">💖 いまの気分</h3>${faces('g','からだの元気',G_L,0)}${faces('y','こころのやる気',Y_L,0)}<div class="ksf"><label>ひとこと（なくてもOK）<input id="ksw" maxlength="200"></label><button type="button" class="ksbtn" id="mok">記録する</button></div>`);bindFaces(o,stt);
      o.querySelector('#mok').onclick=async()=>{if(!stt.g&&!stt.y){alert('顔をえらんでね');return}stt.w=o.querySelector('#ksw').value.trim();o.remove();await saveMoti(w&&w.out?'out':'in',stt);await load(1);say('💖 気分を記録しました　+5EXP');if(stt.g<=2||stt.y<=2||NEG.test(stt.w||''))care();draw()}}
    else if(a==='shadd')shiftForm();
    else if(a==='thx')thxForm();
    else if(a==='gadd'){const i=v.querySelector('#gnew'),x=i&&i.value.trim();if(!x)return;const g=D.goals.find(z=>z.mon===monOf(today()));try{await goalSave(((g&&g.items)||[]).concat([{x,done:false}]))}catch(e){alert('保存できませんでした：'+(e.code||e.message||e))}}});
  v.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{X.view=b.dataset.view;draw()});
  v.querySelectorAll('[data-mv]').forEach(b=>b.onclick=async()=>{const n=+b.dataset.mv;X.date=n?addD(X.date||today(),n):today();draw();if(X.date<D.rng.slice(0,10)||X.date>D.rng.slice(-10)){await load(1);draw()}});
  v.querySelectorAll('[data-mm]').forEach(b=>b.onclick=async()=>{X.mon=addMon(X.mon||monOf(today()),+b.dataset.mm);draw();await load(1);draw()});
  v.querySelectorAll('[data-who]').forEach(s=>s.onchange=()=>{X.who=s.value;draw()});
  v.querySelectorAll('[data-ow]').forEach(s=>s.onchange=()=>{X.ow=s.value;draw()});
  v.querySelectorAll('[data-goday]').forEach(c=>c.onclick=()=>{X.date=c.dataset.goday;X.view='day';X.sub='sched';draw();window.scrollTo(0,0)});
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
}
function back(){tab='guild';render();window.scrollTo(0,0)}
function open(sub){if(sub)X.sub=sub;tab='kqstaff';render();window.scrollTo(0,0)}
// 管理タブの一番上に入口（出勤していなければ赤いお知らせ）
function placeGo(){if(tab!=='guild'||!isTr())return;const v=document.getElementById('view');if(!v||document.getElementById('ksgo'))return;
  const w=D.at?myWork(today()):null,s=stOf(w);let warn=0;if(isOwn()&&D.at)warn=STAFF().filter(n=>radar(n,D.allWork.filter(x=>same(x.name,n)),D.allMoti.filter(m=>same(m.name,n))).f.some(f=>f[0]==='red')).length;
  const b=document.createElement('button');b.type='button';b.id='ksgo';b.className='ksgo';
  b.innerHTML=`👔<span><b>スタッフルーム${D.at?`<em style="background:${ST_L[s][1]}">${s==='none'?'まだ出勤していません':ST_L[s][0]}</em>`:''}${warn?`<em>👑⚠${warn}人</em>`:''}</b><small>⏰ 出勤・退勤　📅 日・週・月のスケジュール　📊 勤怠・CSV　💖 げんき・ありがとうの木</small></span><i>›</i>`;
  b.onclick=()=>open(s==='none'?'clock':null);const kd=document.getElementById('kdgo');if(kd)kd.after(b);else v.insertBefore(b,v.firstChild)}

// ---------- 声だけモードなど外から使う API ----------
const ready=async()=>{if(!isTr())throw new Error('トレーナーでログインしてください');await load()};
window.KQ_STAFF={open,
  status:async()=>{await ready();const k=today(),w=myWork(k),s=stOf(w),se=sessMin(TNm(),[k]),b=bkOf(TNm(),k).filter(x=>!['fu','rai'].includes(x.st)&&at(k,x.time||'0:00')>now());
    return `${TNm()}さん、${ST_L[s][0]}。`+(w&&w.in?`出勤は${hm(w.in)}${w.out?`、退勤は${hm(w.out)}`:''}、今日の勤務は${Math.floor(workMin(w)/60)}時間${Math.round(workMin(w)%60)}分です。`:'')+(b.length?`次のトレーニング・レッスンは${b[0].time}、${b[0].gname||''}さんです。`:'')+(se.n?`今日はここまで${se.n}回担当しました。`:'')},
  clockIn:async(place,mood)=>{await ready();return clockIn(place||'studio',mood||null)},
  clockOut:async(mood)=>{await ready();return clockOut(mood||null)},
  breakToggle:async()=>{await ready();return breakToggle()},
  mood:async(m)=>{await ready();const w=myWork(today());await saveMoti(w&&w.out?'out':'in',m);await load(1);return true},
  today:async()=>{await ready();const k=today(),me0=TNm(),sh=shiftOf(me0,k),b=bkOf(me0,k);return `今日のシフトは${sh.length?sh.map(x=>x.kind==='off'?'休み':`${x.s}から${x.e}`).join('、'):'入っていません'}。担当のトレーニング・レッスンは${b.length}件${b.length?'：'+b.map(x=>`${x.time} ${x.gname||''}さん ${x.prog||''}`).join('、'):''}。`},
  thanks:async(to,text,kind)=>{await ready();await db().collection('thanks').add({from:TNm(),fromUid:uid(),to,kind:kind||'thx',text:String(text||'ありがとう'),date:today(),t:Date.now(),pk:{}});await load(1);return true}};

// ---------- つなぐ ----------
const _rs=render;render=function(){if(tab==='kqstaff'){tab='photo';try{_rs.apply(this,arguments)}catch(e){console.warn(e)}tab='kqstaff';
   try{draw()}catch(e){console.warn(e)}if(isTr()&&!D.busy&&Date.now()-D.at>45000)load().then(()=>{if(tab==='kqstaff')draw()});return}
  const r=_rs.apply(this,arguments);try{placeGo()}catch(e){console.warn(e)}return r};
setInterval(()=>{if(tab==='kqstaff'&&isTr()&&!document.hidden&&!window.kqBusy&&!document.querySelector('.kqov'))load(1).then(()=>{if(tab==='kqstaff'&&!document.querySelector('.kqov'))draw()})},90000);
// 入口に「出勤中」などを出すため、ログイン後に1回読みこむ。運営代表責任者には⚠を1日1回お知らせ
setTimeout(()=>{if(isTr())load().then(()=>{const g=document.getElementById('ksgo');if(g){g.remove();placeGo()}
  if(isOwn()){const n=STAFF().filter(n=>radar(n,D.allWork.filter(x=>same(x.name,n)),D.allMoti.filter(m=>same(m.name,n))).f.some(f=>f[0]==='red')).length;let shown='';try{shown=localStorage.getItem('kq-radar')||''}catch(e){}
   if(n&&shown!==today()){try{localStorage.setItem('kq-radar',today())}catch(e){}say(`👑 気にかけたいスタッフが${n}人います（スタッフルーム → 元気レーダー）`)}}})},7000);
try{if(/[?&]staff=1/.test(location.search))tab='kqstaff'}catch(e){}
render();
})();
