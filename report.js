// ===== キタエル・クエスト v199：📜 今月の通信簿（MITSUさん 2026-11-23）=====
// ・トレーナーの記録簿メモ・EXP・花マル・トレーニング記録・カロリー美人・フォーム美人などから、
//   「良いことだけ」をぬき出して、ゲストごとの1か月の通信簿の下書きを自動でつくる（AIが使えればAI、なければテンプレート）
// ・担当トレーナーが全部読んで「1回目OK」→「2回目OK（最終）」の2回承認 → 決めた日時にゲストのアプリへ届く
// ・全トレーナーが「石井麻美：担当30人中 28人 承認済み」のように進み具合を見られる。期限が近い・過ぎたら ⚠ 警告（全員に見える＋スタッフニュース）
// ・運営代表責任者（前里光秀）専用：期限内に全員分を終えたトレーナーへ ㊗ お祝いメッセージ、お届け日・警告の設定
// Firestore：reports/{gid}_{YYYY-MM}・rmon/{YYYY-MM}（ルールは firestore-paste-this.rules）
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=864e5,FS=()=>firebase.firestore();
const say=t=>{try{toast(t)}catch(e){}};
const ok=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>ok()&&typeof ADMIN!=='undefined'&&ADMIN&&AUTH.role==='trainer';
const isG=()=>ok()&&typeof ADMIN!=='undefined'&&!ADMIN&&AUTH.role==='member';
const isOwn=()=>isTr()&&!!AUTH.owner;
const norm=x=>String(x||'').replace(/[\s　]/g,'');
const p2=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const monOf=t=>ymd(t).slice(0,7);
const nextMon=k=>{let y=+k.slice(0,4),m=+k.slice(5,7)+1;if(m>12){m=1;y++}return y+'-'+p2(m)};
const prevMon=k=>{let y=+k.slice(0,4),m=+k.slice(5,7)-1;if(m<1){m=12;y--}return y+'-'+p2(m)};
const monStart=k=>new Date(+k.slice(0,4),+k.slice(5,7)-1,1).getTime();
const monEnd=k=>monStart(nextMon(k));
const monL=k=>`${+k.slice(5,7)}月`;
const WD='日月火水木金土';
const dtL=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）${d.getHours()}:${p2(d.getMinutes())}`};
const N=n=>Math.round(n||0).toLocaleString();
const hsh=s=>{let h=0;String(s).split('').forEach(c=>h=(h*31+c.charCodeAt(0))>>>0);return h};
const pick=(a,seed)=>a[hsh(seed)%a.length];
const TRS=()=>TRAINERS.filter(t=>typeof SITE_ADMIN==='undefined'||t!==SITE_ADMIN);

// ---------- 設定（運営代表責任者が変えられる）----------
// sendDay：翌月の何日に届けるか・sendTime：何時に・warnDays：期限の何日前から警告・startDay：その月の何日から下書きを作りはじめるか
const DEF={sendDay:5,sendTime:'10:00',warnDays:3,startDay:20};
let RC=Object.assign({},DEF),rcT=0;
async function cfgLoad(force){if(!ok())return RC;if(!force&&Date.now()-rcT<5*60000)return RC;rcT=Date.now();
  try{const d=await FS().doc('kqcfg/main').get();if(d.exists&&d.data().rc)RC=Object.assign({},DEF,d.data().rc)}catch(e){}return RC}
function deadline(mon){const n=nextMon(mon),[h,mi]=String(RC.sendTime||'10:00').split(':').map(Number);return new Date(+n.slice(0,4),+n.slice(5,7)-1,+RC.sendDay||5,h||0,mi||0).getTime()}
function curMon(){const k=monOf(Date.now());if(new Date().getDate()>=(+RC.startDay||20))return k;const pm=prevMon(k);return Date.now()<deadline(pm)+7*D?pm:k}

// ---------- 良いことだけをぬき出す ----------
const POS=/できた|できる|できるよう|出来|よく|良く|良い|よい|いい|上手|うまく|頑張|がんば|成長|改善|伸び|のび|増え|ふえ|アップ|向上|前向き|笑顔|素晴らし|すばらし|すごい|安定|継続|続け|つづけ|達成|クリア|上が|軽く|楽に|きれい|綺麗|正し|丁寧|ていねい|積極|楽し|元気|自信|ベスト|更新|ナイス|最高|ほめ|褒め|成功|克服|毎回|毎日|しっかり|意欲|やる気|集中|ありがと|感謝|好き|嬉し|うれし|美し|スムーズ|ばっちり|バッチリ|完璧|皆勤|自主|進歩|上達|引き締|しなやか|柔らか|やわらか|深く|広が|姿勢|フォーム/;
const NEG=/痛|いた[いみく]|不安|注意|気をつけ|気を付け|できな|出来な|できず|苦手|心配|遅刻|悪|怪我|ケガ|けが|ダメ|だめ|無理|残念|サボ|さぼ|欠席|休会|退会|クレーム|不満|太|リバウンド|体調|病|薬|手術|血圧|疲れ|つかれ|しんど|つら|辛|ストレス|イライラ|落ち込|悩|困|ミス|失敗|止め|やめ|言い訳|文句|怒|泣|嫌|払|料金|お金|未納|滞納|NG|ng|×|✕|足りな|不足|少な|弱|遅れ|ない方|すぎ|過ぎ|まだまだ|課題|反省|指摘|改める|直す|直し|治|妊|生理|離婚|仕事が|家族が|亡/;
const sentences=t=>String(t||'').split(/[。！!？?\n]+/).map(s=>s.replace(/^[\s・\-●○◆■※]+|\s+$/g,'')).filter(s=>s.length>=5&&s.length<=120);
const posOnly=t=>sentences(t).filter(s=>POS.test(s)&&!NEG.test(s));
const clean=s=>{s=String(s||'').trim();if(!s)return s;return /[。！!？?）)」』]$/.test(s)?s:s+'。'};
// 文章の中の、良くない言葉がまじった文は落とす（AIの出力にも使う）
const safeText=t=>String(t||'').split(/(?<=[。！!？?\n])/).filter(s=>!NEG.test(s)).join('').trim();

// ---------- 記録の分類 ----------
const CAT=[[/加圧/,'💪 加圧トレーニング'],[/マシン|🏋/,'🏋 マシントレーニング'],[/YOGA|ヨガ|🧘|アーサナ/,'🧘 YOGA'],[/カパラ/,'🌬 カパラバティ'],[/有酸素|🏃|ウォーキング|ランニング|バイク/,'🏃 有酸素'],[/食事セラピー|カロリー|食事/,'🥗 食事'],[/フォーム/,'📹 フォーム美人']];
function expIn(daily,mon){if(!daily)return null;const a=ymd(monStart(mon)),b=ymd(monEnd(mon));const ks=Object.keys(daily).sort();const inn=ks.filter(k=>k>=a&&k<b);if(!inn.length)return null;
  const bef=ks.filter(k=>k<a).pop();const base=bef!=null?daily[bef]:daily[inn[0]];const end=daily[inn[inn.length-1]];
  let days=0,prev=bef!=null?daily[bef]:null;inn.forEach(k=>{if(prev!=null&&daily[k]>prev)days++;prev=daily[k]});if(bef==null&&inn.length)days++;
  return {exp:Math.max(0,Math.round(end-base)),base,end,days}}

// ---------- データを集める（担当トレーナーの端末で）----------
const T={G:null,R:{},RP:{},err:'',mon:'',open:'',busy:0,loadedAt:0,bulk:0,rm:{}};
async function loadBase(force){if(!isTr())return;if(T.G&&!force&&Date.now()-T.loadedAt<5*60000)return;
  try{const a=await FS().collection('guests').get();T.G=[];a.forEach(d=>T.G.push(Object.assign({id:d.id},d.data())));
    /* 同じ名前のゲストが2つあっても1人として出す（2026-11-28 MITSUさん「同じアカウントが2人分」）。通信簿がある方→担当が入っている方→古い方を残す */
    T.base0=T.G;T.G=dedupG(T.G);T.err=''}catch(e){T.G=T.G||[];T.err=e.code||'err'}
  try{const r=await FS().collection('roles').get();T.R={};r.forEach(d=>{const x=d.data();if(x.role==='member'&&x.name)T.R[norm(x.name)]=d.id})}catch(e){}
  T.loadedAt=Date.now()}
function dedupG(L){const has=id=>Object.values(T.RP).some(o=>o&&o[id]);const seen=new Set();
  return L.slice().sort((x,y)=>(has(y.id)-has(x.id))||(!!y.coach-!!x.coach)||((x.t||0)-(y.t||0))).filter(g=>{const k=norm(g.name);if(!k||seen.has(k))return false;seen.add(k);return true})}
async function loadReports(mon,force){if(!isTr())return;if(T.RP[mon]&&!force)return;
  try{const q=await FS().collection('reports').where('mon','==',mon).get();const o={};q.forEach(d=>o[d.data().gid]=Object.assign({id:d.id},d.data()));T.RP[mon]=o;T.rerr='';if(T.G&&T.base0)T.G=dedupG(T.base0)}catch(e){T.RP[mon]=T.RP[mon]||{};T.rerr=e.code||'err'}
  try{const d=await FS().doc('rmon/'+mon).get();T.rm[mon]=d.exists?d.data():{}}catch(e){T.rm[mon]=T.rm[mon]||{}}}

async function gather(g,mon){
  const uid=T.R[norm(g.name)]||'',a=monStart(mon),b=monEnd(mon),inM=t=>t>=a&&t<b;
  const f={mon,uid,coach:g.coach||'',good:[],memo:[],rec:{},extra:[]};
  let st=null;if(uid){try{const d=await FS().doc('stats/'+uid).get();if(d.exists)st=d.data()}catch(e){}}
  if(st){const x=expIn(st.daily,mon);if(x){f.exp=x.exp;f.days=x.days;f.lv0=levelOf(x.base).lv;f.lv1=levelOf(x.end).lv}
    const px=expIn(st.daily,prevMon(mon));if(px)f.expPrev=px.exp;f.total=st.total||0;f.lv=st.lv||1;
    // 6か月のEXP
    let k=mon;const ser=[];for(let i=0;i<6;i++){const v=expIn(st.daily,k);ser.unshift({m:k,v:v?v.exp:0});k=prevMon(k)}f.series=ser;
    (st.logs||[]).filter(l=>inM(l.t)&&!l.by).forEach(l=>{const c=CAT.find(([re])=>re.test(l.text||''));const lab=c?c[1]:'✨ そのほかの記録';f.rec[lab]=(f.rec[lab]||0)+1});
    const W=st.weeks||{};f.wins=Object.keys(W).filter(w=>W[w].win&&inM((+w*7+2)*D)).length;
    const fs=(st.forms||[]).filter(x=>inM(x.t));if(fs.length){f.forms=fs.length;const by={};fs.sort((p,q)=>p.t-q.t).forEach(x=>{if(x.self==null)return;const k2=x.ex||'フォーム';(by[k2]=by[k2]||[]).push(x.self)});
      const up=Object.entries(by).map(([ex,v])=>({ex,from:v[0],to:Math.max(...v)})).filter(x=>x.to>x.from).sort((p,q)=>(q.to-q.from)-(p.to-p.from));if(up[0])f.formUp=up[0]}}
  // 花マル（宿題）
  let hana=((st&&st.hana)||[]).filter(h=>inM(h.t));
  try{const q=await FS().collection('hana').get();q.forEach(d=>{const h=d.data();if(!inM(h.t))return;if(!((uid&&h.uid===uid)||norm(h.mname)===norm(g.name)))return;if(!hana.some(x=>Math.abs(x.t-h.t)<60000))hana.push(h)})}catch(e){}
  f.hana=hana.length;f.hanaTxt=hana.map(h=>String(h.text||'').split(/\n/)[0].slice(0,40)).filter(Boolean).slice(0,3);
  // 🔐 担当トレーナーの記録簿（担当だけ読める）→ 良い文だけ
  try{const q=await FS().collection('ledger').where('gid','==',g.id).get();q.forEach(d=>{const x=d.data();if(!inM(x.t)||x.kind==='care'||x.kind==='body')return;f.memo.push(...posOnly(x.text))})}catch(e){}
  // 💖 カロリー美人（食事ノート）
  if(uid){try{const q=await FS().collection('meals').where('uid','==',uid).get();const ds=new Set();let n=0,veg=0,st2=0,rich=0;q.forEach(d=>{const x=d.data();if(!inM(x.t))return;n++;if(x.rich)rich=1;ds.add(x.d);veg+=x.veg||0;st2+=(x.cm||[]).length;(x.cm||[]).forEach(c=>{if(c.text)f.memo.push(...posOnly(c.text))})});
    if(n)f.meal={n,days:ds.size,veg:Math.round(veg*10)/10,cm:st2,rich}}catch(e){}}
  // 💗 からだ美人（体の測定）：測った回数と、良くなった項目だけ（体重は目標の向きが人それぞれなので出さない）
  {const BM=[['fat','体脂肪率','%',-1],['waist','ウエスト','cm',-1],['mus','筋肉量','kg',1],['hip','ヒップ','cm',-1],['thigh','太もも','cm',-1],['arm','二の腕','cm',-1],['vis','内臓脂肪','レベル',-1]];
   const L=[],seen=new Set();const add=q=>q.forEach(d=>{if(seen.has(d.id))return;seen.add(d.id);const x=d.data();if(inM(x.t||0)&&x.v)L.push(x)});
   if(uid)try{add(await FS().collection('body').where('uid','==',uid).get())}catch(e){}
   try{add(await FS().collection('body').where('gid','==',g.id).get())}catch(e){}
   if(L.length){L.sort((p,q)=>p.t-q.t);const up=[];BM.forEach(([k,l,u,dir])=>{const v=L.map(x=>x.v[k]).filter(v=>typeof v==='number');if(v.length<2)return;const df=(v[v.length-1]-v[0])*dir;if(df>=(u==='cm'?0.3:0.1))up.push({l,u,df:Math.round(df*10)/10,dir})});
     f.body={n:L.length,up:up.sort((p,q)=>q.df-p.df).slice(0,2)}}}
  // 👥 ゲストの評価（gEval：管理ページの「ゲストの評価をつける」、2026-11-28〜）→ 70%以上の項目と、良いメモだけ
  if(uid&&typeof TEV!=='undefined'){try{const q=await FS().collection('gEval').where('uid','==',uid).get(),ev=[];q.forEach(d=>{const x=d.data();if(inM(x.t))ev.push(x)});
    if(ev.length){const av={};TEV.forEach(([k,l])=>{const v=ev.map(e=>(e.v||{})[k]).filter(v=>v!=null);if(v.length)av[l]=v.reduce((p,q)=>p+q,0)/v.length});
      f.teval=Object.entries(av).filter(([,v])=>v>=70).sort((p,q)=>q[1]-p[1]).map(([l])=>l).slice(0,3);ev.forEach(e=>f.memo.push(...posOnly(e.memo)))}}catch(e){}}
  // この端末にある見本データ（評価・宿題）
  const lm=S.members.find(m=>!m.tr&&norm(m.name)===norm(g.name));
  if(lm){const ev=(lm.tEval||[]).filter(e=>inM(e.t));if(ev.length&&!f.teval&&typeof TEV!=='undefined'){const av={};TEV.forEach(([k,l])=>{const v=ev.map(e=>e.v[k]).filter(v=>v!=null);if(v.length)av[l]=v.reduce((p,q)=>p+q,0)/v.length});
      f.teval=Object.entries(av).filter(([,v])=>v>=70).sort((p,q)=>q[1]-p[1]).map(([l])=>l).slice(0,3);ev.forEach(e=>f.memo.push(...posOnly(e.memo)))}
    if(!st){const hw=(lm.homework||[]).filter(h=>h.status==='stamped'&&inM(h.stAt||0));if(hw.length&&!f.hana){f.hana=hw.length;f.hanaTxt=hw.map(h=>String(h.text||'').split(/\n/)[0].slice(0,40)).slice(0,3)}}}
  // ほかの機能（からだ美人など）から：window.KQ_REPORT_HOOKS に async (g,{uid,mon,a,b,st}) => ({good:[...] }) を足すと、良いことに加わる
  for(const h of (window.KQ_REPORT_HOOKS||[])){try{const x=await h(g,{uid,mon,a,b,st});if(x&&x.good)f.extra.push(...x.good.filter(s=>s&&!NEG.test(s)))}catch(e){console.warn('report hook',e)}}
  f.memo=[...new Set(f.memo)].slice(0,8);
  return f}

// ---------- テンプレートで下書き ----------
function tplDraft(g,f){const nm=g.name,mo=monL(f.mon),co=f.coach||TN(),sd=nm+f.mon;const good=[];
  if(f.exp>0){let s=`今月は <b>${N(f.exp)} EXP</b> を手にしました！`;if(f.expPrev>0&&f.exp>f.expPrev)s+=` 先月より <b>${Math.round((f.exp/f.expPrev-1)*100)}%</b> アップです。`;good.push(s)}
  if(f.lv1>f.lv0)good.push(`レベルが <b>Lv${f.lv0} → Lv${f.lv1}</b> に上がりました！`);
  if(f.days>=2)good.push(`<b>${f.days}日</b>、アプリでトレーニングを記録しました。コツコツ続ける力がすばらしいです。`);
  const rec=Object.entries(f.rec||{}).sort((p,q)=>q[1]-p[1]);if(rec.length)good.push(`${rec.slice(0,3).map(([l,n])=>`${l}を <b>${n}回</b>`).join('、')}記録しました。`);
  if(f.hana)good.push(`宿題をやりとげて、花マル🌸を <b>${f.hana}回</b> もらいました${f.hanaTxt&&f.hanaTxt.length?`（「${E(f.hanaTxt[0])}」など）`:''}。`);
  if(f.meal)good.push(`${f.meal.rich?'💖 カロリー美人（食事ノート）':'📷 食事日記'}を <b>${f.meal.days}日</b> つけました${f.meal.veg>=3?`。お野菜は合計 <b>${f.meal.veg}皿</b>`:''}！ 食事を見つめる習慣が身についています。`);
  if(f.body)good.push(`💗 からだ美人で体を <b>${f.body.n}回</b> 測りました${f.body.up.length?`。${f.body.up.map(x=>`${x.l}が <b>${x.df}${x.u}</b> ${x.dir>0?'アップ':'すっきり'}`).join('、')}！`:'。自分の体と向き合う姿勢がすてきです！'}`);
  if(f.forms)good.push(f.formUp?`📹 フォーム美人で「${E(f.formUp.ex)}」のフォーム点が <b>${f.formUp.from} → ${f.formUp.to}点</b> に！ 見た目にもきれいになっています。`:`📹 フォーム美人でフォームを <b>${f.forms}回</b> 撮って、ていねいにチェックしました。`);
  if(f.wins)good.push(`チーム対抗戦で <b>${f.wins}回</b> 1位に！ チームのみんなの力になりました。`);
  if(f.teval&&f.teval.length)good.push(`トレーナーから見て、とくに「${f.teval.join('」「')}」がすばらしい1か月でした。`);
  (f.memo||[]).slice(0,4).forEach(s=>good.push(`${E(clean(s))}`));
  (f.extra||[]).slice(0,3).forEach(s=>good.push(E(clean(s))));
  if(!good.length)good.push(`今月もジムに来てくださって、ありがとうございます。${E(nm)}さんの笑顔が、ジムを明るくしてくれています。`);
  // 成長のようす
  let growth='';const ser=(f.series||[]).map(x=>x.v);
  if(ser.length>=3&&ser[5]>0&&ser[5]>ser[4]&&ser[4]>ser[3]&&ser[3]>0)growth=`3か月つづけてEXPがふえています。まさに右肩上がり！ からだも心も、どんどん強くなっています。`;
  else if(ser.length&&ser[5]>0&&ser[5]>=Math.max(...ser))growth=`この半年で、いちばんEXPが多い月になりました！ ${mo}の${E(nm)}さんは、とくに輝いていました。`;
  else if(f.total)growth=`これまでの合計は <b>${N(f.total)} EXP</b>（Lv${f.lv||1}）。一歩ずつのつみかさねが、ちゃんと力になっています。`;
  else growth=`アプリをはじめると、毎月のEXPの伸びもここでお知らせできます。これからの成長が楽しみです！`;
  const hello=pick([`${E(nm)}さん、${mo}もおつかれさまでした！ 担当の${E(co)}です。今月の${E(nm)}さんのがんばりを、通信簿にまとめました。`,
    `${E(nm)}さん、${mo}もいっしょにトレーニングできて、うれしかったです。担当の${E(co)}から、今月の通信簿をお届けします！`,
    `${E(nm)}さん、こんにちは！ 担当の${E(co)}です。${mo}の${E(nm)}さんの「いいところ」を、たくさん集めました。`],sd);
  const msg=pick([`来月も${E(nm)}さんらしく、楽しくきたえていきましょう！ いつも通ってくださって、ありがとうございます。`,
    `${E(nm)}さんのがんばりは、ちゃんと形になっています。来月もいっしょに、一歩ずつ進んでいきましょう！`,
    `毎回のトレーニングで、${E(nm)}さんの成長を見られるのが楽しみです。来月もよろしくお願いします！`],sd+'m');
  return {hello,good,growth,msg,ai:0}}

// ---------- 🤖 AIで下書き（Firebase AI Logic ＋ Gemini 無料枠。使えないときはテンプレート）----------
// 名前はAIに送らない（「〇〇」で送って、あとで名前に置きかえる）。良くない言葉が入った文は、AIの答えからも取りのぞく。
const AIV='12.19.0',AIM=['gemini-2.5-flash','gemini-flash-latest','gemini-2.0-flash'];let AIX=null;
async function aiModel(){if(AIX)return AIX;const [A,B]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-ai.js`)]);
  let cfg=null;try{cfg=firebase.app().options}catch(e){}if(!cfg||!cfg.apiKey)cfg=await fetch('/__/firebase/init.json').then(r=>r.json());
  const app=(A.getApps().find(a=>a.name==='kqai'))||A.initializeApp(cfg,'kqai');AIX={B,ai:B.getAI(app,{backend:new B.GoogleAIBackend()}),i:0};return AIX}
async function aiDraft(g,f){
  const key='kq-rcai-'+ymd(Date.now());let n=0;try{n=+localStorage.getItem(key)||0}catch(e){}if(n>=60)throw new Error('limit');
  if(window.KQ_AICAP&&!(await KQ_AICAP.take('draft')))throw new Error('cap');/* v223 ジム全体の月の上限 */
  const facts={月:monL(f.mon),今月のEXP:f.exp||0,先月のEXP:f.expPrev||0,レベル:f.lv1>f.lv0?`Lv${f.lv0}→Lv${f.lv1}`:(f.lv?`Lv${f.lv}`:null),記録した日数:f.days||0,記録の内訳:f.rec,花マルの回数:f.hana||0,花マルの宿題:f.hanaTxt,
    食事ノート:f.meal?{つけた日数:f.meal.days,野菜の皿数:f.meal.veg}:null,フォーム:f.forms?{撮影回数:f.forms,いちばん伸びた種目:f.formUp||null}:null,からだ美人:f.body?{測った回数:f.body.n,良くなった項目:f.body.up.map(x=>`${x.l} ${x.dir>0?'+':'-'}${x.df}${x.u}`)}:null,チーム対抗戦1位の回数:f.wins||0,
    トレーナー評価でよかった項目:f.teval||[],半年のEXPの推移:(f.series||[]).map(x=>`${monL(x.m)} ${x.v}`),トレーナーのメモから良いところ:f.memo,ほかの良いこと:f.extra};
  const P=`あなたはスポーツジムのやさしいトレーナー（名前：${f.coach||'担当トレーナー'}）です。担当のゲスト「〇〇さん」に送る「${monL(f.mon)}の通信簿」を書きます。
下のデータから、良いこと・がんばったこと・成長したことだけを取り出して、ほめる文章にしてください。
ルール：悪いこと・注意・体調・病気・痛み・体重の数字・お金・家庭のことは絶対に書かない（からだ美人の「良くなった項目」はほめてよい）。数字はデータにあるものだけ使い、作らない。データが少なくても、来てくれたことへの感謝など前向きな言葉にする。
ゲストの名前は必ず「〇〇さん」と書く。やさしい、ていねいな日本語（です・ます）。
JSONだけを返す：{"hello":"あいさつ（60字くらい）","good":["いいところ（1つ40〜70字）を3〜6こ"],"growth":"成長のようす（80字くらい）","msg":"トレーナーからのことば（80字くらい）"}
データ：${JSON.stringify(facts)}`;
  const X=await aiModel();let last=null;
  for(let i=X.i;i<AIM.length;i++){try{const mdl=X.B.getGenerativeModel(X.ai,{model:AIM[i],generationConfig:Object.assign({responseMimeType:'application/json',temperature:0.6},/2\.5/.test(AIM[i])?{thinkingConfig:{thinkingBudget:0}}:{})});
    const r=await mdl.generateContent(P);X.i=i;try{localStorage.setItem(key,String(n+1))}catch(e){}
    const j=JSON.parse(r.response.text().replace(/^```(json)?|```$/g,'').trim());const nm=s=>E(safeText(String(s||'').replace(/〇〇|○○/g,g.name)));
    const good=(Array.isArray(j.good)?j.good:[]).map(nm).filter(Boolean).slice(0,7);if(!good.length)throw new Error('empty');
    return {hello:nm(j.hello),good,growth:nm(j.growth),msg:nm(j.msg),ai:1}}catch(e){last=e;if(!/not.?found|404|unsupported|is not supported/i.test(String(e&&e.message)))break}}
  throw last||new Error('ai')}

async function makeDraft(g,mon,mode){const f=await gather(g,mon);let d=null;
  if(mode!=='tpl'){try{d=await aiDraft(g,f)}catch(e){console.warn('report AI',e);if(mode==='ai'&&!(e&&e.message==='cap'))say('🤖 AIが使えなかったので、テンプレートで作りました（AIの設定待ちかもしれません）')}}
  if(!d)d=tplDraft(g,f);
  const nums={exp:f.exp||0,expPrev:f.expPrev||0,lv0:f.lv0||0,lv1:f.lv1||f.lv||0,total:f.total||0,days:f.days||0,hana:f.hana||0,meal:f.meal?f.meal.days:0,forms:f.forms||0,body:f.body?f.body.n:0,wins:f.wins||0};
  return Object.assign(d,{nums,series:f.series||[],uid:f.uid})}

// ---------- 保存 ----------
const rid=(g,mon)=>`${g.id}_${mon}`;
async function saveRep(g,mon,patch){const id=rid(g,mon),cur=(T.RP[mon]||{})[g.id]||{};
  const doc=Object.assign({},cur,patch,{gid:g.id,gname:g.name,coach:g.coach||'',mon,t:Date.now(),by:TN()});delete doc.id;
  await FS().collection('reports').doc(id).set(doc);(T.RP[mon]=T.RP[mon]||{})[g.id]=Object.assign({id},doc);return doc}

// ---------- 進み具合 ----------
function trStat(tr,mon){const gs=(T.G||[]).filter(g=>g.coach===tr),rp=T.RP[mon]||{},now=Date.now();
  const o={tr,n:0,none:0,draft:0,ok1:0,ok2:0,sent:0,seen:0,skip:0,lastOk:0};
  gs.forEach(g=>{const r=rp[g.id];if(r&&r.st==='skip'){o.skip++;return}o.n++;if(!r){o.none++;return}
    if(r.st==='ok2'){o.ok2++;o.lastOk=Math.max(o.lastOk,(r.ok2&&r.ok2.t)||0);if(r.hand||(r.uid&&r.sendAt<=now))o.sent++;if(r.seen)o.seen++}else if(r.st==='ok1')o.ok1++;else o.draft++});
  const dl=deadline(mon);o.left=o.n-o.ok2;o.done=o.n>0&&o.left===0;
  o.level=o.done?(o.lastOk<=dl?'done':'doneLate'):!o.n?'zero':now>dl?'late':now>=dl-(+RC.warnDays||3)*D?'warn':'ok';return o}
const allStats=mon=>TRS().map(t=>trStat(t,mon)).filter(o=>o.n||o.skip);
const LV={done:['✅','期限内に完了','#2f6d2a'],doneLate:['☑','完了（期限後）','#6f7a5c'],late:['🚨','期限切れ','#c0392b'],warn:['⚠','期限が近い','#d35400'],ok:['🕒','作成中','#5b4b96'],zero:['—','担当なし','#999']};

// ---------- 警告・完了をスタッフニュースへ（全トレーナーに見える）----------
async function newsOnce(id,text,kind){try{const k='kq-rcn-'+id;if(localStorage.getItem(k))return;const ref=FS().collection('staffNews').doc(id);const ex=await ref.get();if(!ex.exists)await ref.set({t:Date.now(),kind,by:TN(),text});localStorage.setItem(k,1)}catch(e){console.warn('report news',e)}}
async function postNews(mon){const dl=deadline(mon);for(const o of allStats(mon)){const sid=`${mon}_${hsh(o.tr).toString(36)}`;
  if(o.level==='warn')newsOnce('rcwarn_'+sid,`⚠ 通信簿の警告：${o.tr}さん、${monL(mon)}の通信簿があと ${o.left}人 のこっています（期限 ${dtL(dl)}）`,'rcwarn');
  else if(o.level==='late')newsOnce('rclate_'+sid,`🚨 通信簿の期限切れ：${o.tr}さん、${monL(mon)}の通信簿が ${o.left}人 まだ承認されていません（期限 ${dtL(dl)}）`,'rclate');
  else if(o.level==='done')newsOnce('rcdone_'+sid,`🎉 ${o.tr}さん、${monL(mon)}の通信簿を担当 ${o.n}人 全員分、期限内に承認しました！`,'rcdone')}}

// ---------- 通信簿（紙）の表示：ゲスト・トレーナー・印刷で共通 ----------
function bars(ser){if(!ser||!ser.length)return '';const mx=Math.max(1,...ser.map(x=>x.v));
  return `<div class="rcbars">${ser.map((x,i)=>`<div class="${i===ser.length-1?'on':''}"><b>${x.v?N(x.v):''}</b><i style="height:${Math.round(x.v/mx*70)+3}px"></i><small>${monL(x.m)}</small></div>`).join('')}</div>`}
const SAN=s=>String(s||'').replace(/<(?!\/?b>)[^>]*>/g,'');
function paper(r,o={}){const n=r.nums||{},hero=r.hero||pick(HEROES.map(h=>h.key),r.gid+r.mon),h=HEROES.find(x=>x.key===hero)||HEROES[0];
  const tiles=[[n.exp?N(n.exp):'—','今月のEXP'],[n.lv1?'Lv'+n.lv1:'—','レベル'],[n.days?n.days+'日':'—','記録した日'],[n.hana?n.hana+'回':'—','花マル🌸']];
  return `<div class="rcp${o.print?' pr':''}"><div class="rcrib">📜 ${E(monL(r.mon))}の通信簿</div>
   <div class="rcto"><b>${E(r.gname)}</b> さんへ<small>${E(+r.mon.slice(0,4))}年${E(monL(r.mon))}・担当 ${E(r.coach||'')}</small></div>
   <p class="rchello">${SAN(r.hello)}</p>
   <div class="rctiles">${tiles.map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
   <h4>🌟 今月のいいところ</h4><ul class="rcgood">${(r.good||[]).map(s=>`<li>${SAN(s)}</li>`).join('')}</ul>
   <h4>📈 成長のようす</h4>${bars(r.series)}<p>${SAN(r.growth)}</p>
   <h4>💌 ${E(r.coach||'トレーナー')}より</h4><p class="rcmsg">${SAN(r.msg)}</p>
   <div class="rcsig">${o.print?'':`<canvas data-hero="${h.key}" width="56" height="56"></canvas>`}<span>${E(h.name)}も「すごいね！」って言ってるよ</span>${r.st==='ok2'?`<i class="rchanko">${E(String(r.coach||'').replace(/\s/g,'').slice(0,2))}<br>承認</i>`:''}</div></div>`}

// ---------- CSS ----------
const css=document.createElement('style');css.textContent=`
.rcpn>summary b{color:#7a3e00}.rcpn{border-color:#f39a1e!important}
.rcin{display:grid;gap:10px}.rcbtn{border:0;border-radius:12px;padding:10px 12px;font:inherit;font-weight:900;color:#fff;background:#4f7d2a;cursor:pointer;box-shadow:0 3px 0 #2e4d18}.rcbtn.o{background:#f39a1e;box-shadow:0 3px 0 #b5651d}.rcbtn.r{background:#e8452c;box-shadow:0 3px 0 #a8321e}.rcbtn.p{background:#7a3e9b;box-shadow:0 3px 0 #4f2266}.rcbtn.g{background:#b0a890;box-shadow:none}.rcbtn:disabled{opacity:.45;cursor:default}
.rcbtn.s{padding:6px 10px;font-size:13px}
.rcinfo{background:#fffaf0;border:2px solid #f6d27a;border-radius:12px;padding:8px 10px;font-size:13px;line-height:1.6}
.rcwarn{background:#fff0ec;border:2px solid #e8452c;border-radius:12px;padding:8px 10px;font-size:13px;line-height:1.6;color:#8a2a14}.rcwarn b{color:#c0392b}
.rcdash{display:grid;gap:6px}.rctr{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:center;border:2px solid #eee3c0;border-radius:12px;padding:6px 8px;background:#fff}
.rctr.me{border-color:#f39a1e;background:#fffaf0}.rctr .ic{font-size:20px;grid-row:span 3}.rctr b{font-size:14px}.rctr .bar{height:10px;border-radius:8px;background:#eef4d6;overflow:hidden;display:flex}.rctr .bar i{display:block;height:100%}
.rctr small{font-size:11.5px;color:#6f7a5c;line-height:1.5}.rctr .big{font-size:13px;font-weight:800}.rctr .big em{font-style:normal;font-size:16px;color:#2f6d2a}
.rctr.late{border-color:#e8452c;background:#fff4f1}.rctr.warn{border-color:#f39a1e;background:#fff8ec}
.rclist{display:grid;gap:5px}.rcrow{display:grid;grid-template-columns:1fr auto;gap:6px;align-items:center;border:2px solid #e6eecb;border-radius:12px;padding:6px 8px;background:#fff;cursor:pointer;text-align:left;font:inherit}
.rcrow b{font-size:14px}.rcrow small{display:block;font-size:11.5px;color:#6f7a5c}.rcst{font-size:11.5px;font-weight:900;border-radius:999px;padding:2px 8px;white-space:nowrap;color:#fff}
.rcst.none{background:#c8c2ad}.rcst.draft{background:#5b4b96}.rcst.ok1{background:#f39a1e}.rcst.ok2{background:#2f6d2a}.rcst.sent{background:#1f7a8c}.rcst.skip{background:#999}
.rcseg{display:flex;gap:4px;flex-wrap:wrap}.rcseg button{flex:1;border:2px solid #f6d27a;background:#fff;border-radius:10px;padding:5px 4px;font:inherit;font-size:13px;cursor:pointer}.rcseg .on{background:#f39a1e;color:#fff;border-color:#f39a1e;font-weight:900}
.rced{display:grid;gap:6px}.rced label{display:grid;gap:3px;font-size:12.5px;font-weight:800;color:#55603a}.rced textarea{font:inherit;font-size:14px;border:2px solid #dcebaa;border-radius:10px;padding:8px;width:100%;box-sizing:border-box}
.rcap{border:3px solid #2f6d2a;border-radius:14px;padding:10px;display:grid;gap:8px;background:#f6fbec}.rcap h5{margin:0;font-size:15px;color:#2f6d2a}
.rcap .stp{display:flex;gap:6px;align-items:center;font-size:13px}.rcap .stp i{font-style:normal;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#ddd;color:#fff;font-weight:900;flex:none}.rcap .stp.on i{background:#2f6d2a}
.rcchk{display:flex;gap:8px;align-items:flex-start;font-size:13px;font-weight:700;color:#33501a}.rcchk input{width:22px;height:22px;flex:none;margin:0}
.rcp{background:#fffdf4;border:3px solid #e9d9a6;border-radius:18px;padding:14px 14px 12px;color:#3d3a26;position:relative;box-shadow:0 4px 0 #e9d9a6;line-height:1.65;font-size:14px}
.rcp h4{margin:12px 0 4px;font-size:15px;color:#7a3e00;border-bottom:2px dashed #f6d27a;padding-bottom:2px}
.rcrib{display:inline-block;background:linear-gradient(90deg,#9ccc3c,#4f7d2a);color:#fff;font-weight:900;border-radius:999px;padding:3px 14px;font-size:14px}
.rcto{margin:8px 0 2px;font-size:15px}.rcto b{font-size:20px;color:#33501a}.rcto small{display:block;color:#7a8460;font-size:12px}
.rchello{margin:6px 0}.rctiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;margin:8px 0}.rctiles div{background:#f3f9dc;border-radius:12px;padding:6px 2px;display:grid}.rctiles b{font-size:17px;color:#e8452c}.rctiles small{font-size:11px;color:#6f7a5c}
.rcgood{margin:0;padding-left:0;list-style:none;display:grid;gap:4px}.rcgood li{display:block!important;background:#fff;border-radius:10px;padding:5px 8px 5px 26px;position:relative;border:1px solid #f1e7c4}.rcgood li:before{content:'✿';position:absolute;left:8px;color:#e8452c}
.rcgood li b,.rcp p b{display:inline!important;font-size:inherit;color:#c0392b;width:auto;margin:0;padding:0;background:none}
.rcbars{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;align-items:end;height:110px;margin:4px 0}.rcbars div{display:grid;justify-items:center;align-content:end;gap:2px;font-size:10px;color:#7a8460}.rcbars i{display:block;width:70%;background:#cfe3a8;border-radius:6px 6px 2px 2px}.rcbars .on i{background:#f39a1e}.rcbars b{font-size:9.5px;color:#55603a}
.rcmsg{background:#eaf6ff;border-radius:12px;padding:8px 10px;margin:4px 0}
.rcsig{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12.5px;color:#55603a;min-height:56px}.rcsig canvas{width:56px;height:56px;image-rendering:pixelated}.rcsig span{flex:1}
.rchanko{font-style:normal;width:52px;height:52px;border:3px solid #d0342c;border-radius:50%;color:#d0342c;display:grid;place-items:center;text-align:center;font-weight:900;font-size:12px;line-height:1.1;transform:rotate(-12deg);opacity:.85;flex:none}
.rcgcard{display:flex;align-items:center;gap:10px;width:100%;border:3px solid #f39a1e;background:linear-gradient(90deg,#fffaf0,#fff0c8);border-radius:16px;padding:10px 12px;font:inherit;cursor:pointer;text-align:left;margin:10px 0;color:#5a2a00}
.rcgcard .ic{font-size:30px}.rcgcard b{display:block;font-size:16px}.rcgcard small{font-size:12px;color:#7a6a2a}.rcgcard.new{animation:rcpul 1.6s ease-in-out infinite}@keyframes rcpul{50%{box-shadow:0 0 0 5px #ffd98a}}
.rcgcard i{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 7px;font-size:11px;font-weight:900;margin-left:4px}
#rcov{position:fixed;inset:0;background:rgba(30,40,10,.6);z-index:9998;overflow:auto;padding:16px 12px 40px}#rcov[hidden]{display:none}#rcov .rcw{max-width:520px;margin:0 auto;display:grid;gap:10px}
#rcov .rcx{justify-self:end;border:0;background:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-weight:900;cursor:pointer}
.rcpast{display:flex;gap:6px;flex-wrap:wrap}.rcpast button{border:2px solid #f6d27a;background:#fff;border-radius:10px;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer}
.rcown{border:3px solid #c99a00!important;background:#fffbea}.rcown>summary b{color:#8a6a00}
.rcown .rcrw{display:grid;gap:4px;border:2px solid #f1e3a8;border-radius:12px;padding:8px;background:#fff}.rcown textarea,.rcown input,.rcown select{font:inherit;font-size:14px;border:2px solid #e6d79a;border-radius:10px;padding:6px;width:100%;box-sizing:border-box}
.rcown .cfg{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}.rcown .cfg label{display:grid;gap:2px;font-size:12px;font-weight:800;color:#6b5a14}
#rcline{border-color:#e8452c;background:#fff4f1;color:#8a2a14;box-shadow:0 2px 0 #e8452c}#rcline.mine{border-color:#f39a1e;background:#fff8ec;color:#7a3e00;box-shadow:0 2px 0 #f39a1e}
@media print{body.rcprint>*:not(#rcprint){display:none!important}#rcprint{display:block!important}}
`;document.head.appendChild(css);

// ---------- 管理タブ：📜 今月の通信簿（全トレーナー）----------
const ST_L={none:'未作成',draft:'下書き',ok1:'1回目OK',ok2:'承認済み',sent:'届いた',skip:'対象外'};
function stOf(r){if(!r)return 'none';if(r.st==='ok2')return (r.hand||(r.uid&&r.sendAt<=Date.now()))?'sent':'ok2';return r.st||'draft'}
function panel(){if(!isTr()||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;let d=document.getElementById('rcpn');if(d)return;
  d=document.createElement('details');d.id='rcpn';d.className='acct rcpn';const k=document.getElementById('karte')||document.getElementById('yoy');k&&k.parentNode===v?k.before(d):v.insertBefore(d,v.firstChild);
  d.innerHTML=`<summary><b>📜 今月の通信簿</b><small>良いことだけを集めた1か月のまとめ → 担当トレーナーが2回承認 → 決めた日時にゲストへ／みんなの進み具合</small></summary><div class="rcin" id="rcin"></div>`;
  d.addEventListener('toggle',()=>{if(d.open)draw(1)});if(T.wantOpen){T.wantOpen=0;d.open=true}}
async function draw(reload){const b=document.getElementById('rcin');if(!b)return;
  if(reload||!T.G){b.innerHTML='<p class="muted">読みこみ中…</p>';await cfgLoad();await loadBase(reload);}
  if(!T.mon)T.mon=curMon();await loadReports(T.mon,reload);
  if(T.open){const g=(T.G||[]).find(x=>x.id===T.open);if(g)return edit(b,g);T.open=''}
  const mon=T.mon,me0=TN(),dl=deadline(mon),SS=allStats(mon),mine=SS.find(o=>o.tr===me0),bad=SS.filter(o=>o.level==='warn'||o.level==='late');
  const myG=(T.G||[]).filter(g=>g.coach===me0).sort((x,y)=>x.name.localeCompare(y.name,'ja')),rp=T.RP[mon]||{};
  const todo=myG.filter(g=>!rp[g.id]);
  const ms=[prevMon(curMon()),curMon()];if(!ms.includes(mon))ms.unshift(mon);
  b.innerHTML=`${T.err||T.rerr?`<div class="rcwarn">読みこめませんでした（${E(T.err||T.rerr)}）。Firebaseのルール（reports・rmon）の貼りかえが必要かもしれません。</div>`:''}
   <div class="rcseg">${ms.map(m=>`<button type="button" data-rcm="${m}" class="${m===mon?'on':''}">${monL(m)}の通信簿</button>`).join('')}</div>
   <div class="rcinfo">📬 お届け日時：<b>${dtL(dl)}</b>（この日時までに2回承認したものが、ゲストのアプリに届きます）<br>⏰ 期限も同じ日時です。期限の${RC.warnDays}日前から、終わっていないトレーナーに ⚠ 警告が出ます（全トレーナーに見えます）。</div>
   ${bad.length?`<div class="rcwarn">${bad.map(o=>`${LV[o.level][0]} <b>${E(o.tr)}</b>さん：あと <b>${o.left}人</b>（${LV[o.level][1]}）`).join('<br>')}</div>`:''}
   <h4>📊 みんなの進み具合（${monL(mon)}）</h4>
   <div class="rcdash">${SS.map(o=>{const L=LV[o.level],w=x=>o.n?Math.round(x/o.n*100):0;return `<div class="rctr ${o.tr===me0?'me':''} ${o.level}"><span class="ic">${L[0]}</span>
     <div class="big">${E(o.tr)}：担当 ${o.n}人中 <em>${o.ok2}人</em> 承認済み${o.sent?`・<em>${o.sent}人</em> 送信済み`:''}</div>
     <div class="bar"><i style="width:${w(o.sent)}%;background:#1f7a8c"></i><i style="width:${w(o.ok2-o.sent)}%;background:#2f6d2a"></i><i style="width:${w(o.ok1)}%;background:#f39a1e"></i><i style="width:${w(o.draft)}%;background:#9d8fd0"></i></div>
     <small style="color:${L[2]}">${L[1]}　・ 下書き ${o.draft}・1回目OK ${o.ok1}・未作成 ${o.none}${o.skip?`・対象外 ${o.skip}`:''}${o.seen?`・👀 既読 ${o.seen}`:''}</small></div>`}).join('')||'<p class="muted">担当ゲストが登録されていません（「👥 担当ゲスト」から登録できます）</p>'}</div>
   <h4>⭐ ${E(me0)}さんの担当ゲスト ${mine?`<small>${mine.ok2}/${mine.n}人 承認済み</small>`:''}</h4>
   ${todo.length?`<button type="button" class="rcbtn o" id="rcbulk">🤖 まだの ${todo.length}人 の下書きをまとめてつくる</button>`:''}
   <div class="rclist">${myG.map(g=>{const r=rp[g.id],s=stOf(r);return `<button type="button" class="rcrow" data-rco="${E(g.id)}"><span><b>${E(g.name)}</b><small>${T.R[norm(g.name)]?'📱 アプリ利用中':'📱 アプリ未登録（印刷して手渡し）'}${r&&r.st==='ok2'?`・📬 ${r.hand?'手渡し済み':dtL(r.sendAt)}`:''}${r&&r.seen?'・👀 既読':''}${r&&r.thx?'・💗':''}</small></span><span class="rcst ${s}">${ST_L[s]}</span></button>`}).join('')||'<p class="muted">担当ゲストがいません</p>'}</div>
   <p class="muted" style="font-size:12px">通信簿は、トレーナーの🔐記録簿メモ・EXP・花マル・トレーニング記録・💖カロリー美人・📹フォーム美人・💗からだ美人などから<b>良いことだけ</b>を集めて作ります。担当トレーナーが全部読んで、<b>2回承認</b>してはじめて届きます。担当外のゲストは見るだけです。</p>`;
  b.querySelectorAll('[data-rcm]').forEach(x=>x.onclick=()=>{T.mon=x.dataset.rcm;draw(0)});
  b.querySelectorAll('[data-rco]').forEach(x=>x.onclick=()=>{T.open=x.dataset.rco;draw(0);document.getElementById('rcpn').scrollIntoView({block:'start'})});
  const bk=b.querySelector('#rcbulk');if(bk)bk.onclick=async()=>{bk.disabled=true;let i=0;for(const g of todo){i++;bk.textContent=`作っています… ${i}/${todo.length}（${g.name}さん）`;try{const d=await makeDraft(g,mon);await saveRep(g,mon,Object.assign(d,{st:'draft'}))}catch(e){console.warn(e);alert(`${g.name}さんの下書きを保存できませんでした：`+(e.code||e.message));break}}say('📜 下書きができました。1人ずつ読んで承認してください');draw(0)};
  postNews(mon);line()}

function edit(b,g){const mon=T.mon,r=(T.RP[mon]||{})[g.id],mine=g.coach===TN()||AUTH.owner,uid=T.R[norm(g.name)]||'';
  const back=`<button type="button" class="rcbtn g s" id="rcbk">‹ 一覧にもどる</button>`;
  if(!r){b.innerHTML=`${back}<div class="rcinfo"><b>${E(g.name)}さん</b>の${monL(mon)}の通信簿はまだありません。${mine?'':'（担当は '+E(g.coach||'なし')+' さんです）'}</div>
    ${mine?`<button type="button" class="rcbtn o" id="rcmk">🤖 下書きをつくる（良いことだけを集めます）</button><button type="button" class="rcbtn g s" id="rcskip">今月は対象外にする（休会・入会したばかりなど）</button>`:''}`;
    bindBack(b);const mk=b.querySelector('#rcmk');if(mk)mk.onclick=async()=>{mk.disabled=true;mk.textContent='集めています…';try{const d=await makeDraft(g,mon);await saveRep(g,mon,Object.assign(d,{st:'draft'}));draw(0)}catch(e){mk.disabled=false;alert('作れませんでした：'+(e.code||e.message))}};
    const sk=b.querySelector('#rcskip');if(sk)sk.onclick=()=>skip(g);return}
  if(r.st==='skip'){b.innerHTML=`${back}<div class="rcinfo"><b>${E(g.name)}さん</b>は、${monL(mon)}の通信簿の対象外です（${E(r.skipWhy||'')}・${E(r.by||'')}）。</div>${mine?'<button type="button" class="rcbtn" id="rcunskip">対象にもどす</button>':''}`;bindBack(b);
    const u=b.querySelector('#rcunskip');if(u)u.onclick=async()=>{try{await FS().collection('reports').doc(rid(g,mon)).delete();delete T.RP[mon][g.id];draw(0)}catch(e){alert(e.code||e.message)}};return}
  const now=Date.now(),sent=r.st==='ok2'&&(r.hand||(r.uid&&r.sendAt<=now)),locked=r.st==='ok2';
  const step=r.st==='ok2'?3:r.st==='ok1'?2:1;const dl=deadline(mon),defAt=Math.max(dl,now+5*60000);
  const dtv=t=>{const d=new Date(t);return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`};
  const plain=h=>String(h||'').replace(/<b>|<\/b>/g,'**').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  b.innerHTML=`${back}
   <div class="rcinfo"><b>${E(g.name)}さん</b>・${monL(mon)}の通信簿 <span class="rcst ${stOf(r)}">${ST_L[stOf(r)]}</span>${r.ai?' 🤖AI下書き':' 📝テンプレート下書き'}<br>${uid?'📱 アプリに届きます':'📱 アプリ未登録：承認後に 🖨 印刷して手渡ししてください'}${mine?'':`<br>👀 担当は ${E(g.coach)} さんです（見るだけ）`}</div>
   ${paper(r)}
   ${mine&&!locked?`<details class="rced" ${T.edOpen?'open':''} id="rced"><summary><b>✏ 文章を直す</b>（直すと承認はやりなおしになります）</summary>
     <label>あいさつ<textarea id="rch" rows="2">${E(plain(r.hello))}</textarea></label>
     <label>🌟 今月のいいところ（1行に1つ。**ではさむと赤い太字）<textarea id="rcg" rows="6">${E((r.good||[]).map(plain).join('\n'))}</textarea></label>
     <label>📈 成長のようす<textarea id="rcgr" rows="2">${E(plain(r.growth))}</textarea></label>
     <label>💌 トレーナーより<textarea id="rcm" rows="3">${E(plain(r.msg))}</textarea></label>
     <div class="rcseg"><button type="button" id="rcsave" class="on">💾 保存する</button><button type="button" id="rcai">🤖 AIで作りなおす</button><button type="button" id="rctpl">📝 テンプレートで作りなおす</button></div></details>`:''}
   <div class="rcap"><h5>✅ 担当トレーナーの承認（2回）</h5>
    <div class="stp ${step>1?'on':''}"><i>1</i><span>1回目：全部読んで、良いことだけが書かれているか確認${r.ok1?` <small>— ${E(r.ok1.by)} ${dtL(r.ok1.t)}</small>`:''}</span></div>
    <div class="stp ${step>2?'on':''}"><i>2</i><span>2回目：もう一度読みなおして最終OK → 送信予約${r.ok2?` <small>— ${E(r.ok2.by)} ${dtL(r.ok2.t)}</small>`:''}</span></div>
    ${!mine?'<p class="muted" style="font-size:12px">承認できるのは担当トレーナー（とサイト管理人）だけです。</p>':
     step===1?`<label class="rcchk"><input type="checkbox" id="rcc1">通信簿を最初から最後まで読みました。良いこと・ほめる言葉だけが書かれていて、まちがいがないことを確認しました。</label><button type="button" class="rcbtn" id="rcok1" disabled>✅ 1回目の承認</button>`:
     step===2?`<label class="rcchk"><input type="checkbox" id="rcc2">もう一度読みなおしました。このまま${E(g.name)}さんに届けてOKです。</label>
       <label class="rced"><span>📬 届ける日時</span><input type="datetime-local" id="rcat" value="${dtv(r.sendAt||defAt)}" style="font:inherit;font-size:15px;border:2px solid #dcebaa;border-radius:10px;padding:6px"></label>
       <button type="button" class="rcbtn" id="rcok2" disabled>✅ 2回目の承認（最終）・送信予約</button><button type="button" class="rcbtn g s" id="rcundo">↩ 1回目の承認を取り消す</button>`:
     `<div class="rcinfo">${r.uid?(sent?`✅ <b>${dtL(r.sendAt)}</b> に届きました`:`📬 <b>${dtL(r.sendAt)}</b> に届きます（送信予約）`):(r.hand?`✅ ${dtL(r.hand)} 手渡し済み`:'🖨 印刷して手渡ししてください')}${r.seen?`<br>👀 ${dtL(r.seen)} に読みました`:''}${r.thx?`<br>💗 ${dtL(r.thx)} に「ありがとう」がとどきました`:''}</div>
       ${!r.uid&&!r.hand?'<button type="button" class="rcbtn" id="rchand">🤝 手渡ししました</button>':''}<button type="button" class="rcbtn o s" id="rcprint">🖨 印刷する</button>
       ${!sent?'<button type="button" class="rcbtn g s" id="rcundo2">↩ 承認を取り消す（届く前だけ）</button>':''}`}
   </div>
   ${mine&&!locked?'<button type="button" class="rcbtn g s" id="rcskip">今月は対象外にする（休会・入会したばかりなど）</button>':''}`;
  bindBack(b);
  const rich=s=>E(s.trim()).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  const ed=b.querySelector('#rced');if(ed)ed.ontoggle=()=>{T.edOpen=ed.open};
  const sv=b.querySelector('#rcsave');if(sv)sv.onclick=async()=>{const vals=['#rch','#rcg','#rcgr','#rcm'].map(s=>b.querySelector(s).value);
    const bad=vals.join('\n').split(/[。！!？?\n]/).filter(s=>NEG.test(s));if(bad.length&&!confirm(`良くない言葉にみえる文があります：\n「${bad.slice(0,3).join('」\n「')}」\nこのまま保存しますか？`))return;
    if(r.st==='ok1'&&!confirm('文章を直すと、1回目の承認は取り消されます。保存しますか？'))return;
    try{await saveRep(g,mon,{hello:rich(vals[0]),good:vals[1].split('\n').map(s=>s.trim()).filter(Boolean).map(rich),growth:rich(vals[2]),msg:rich(vals[3]),st:'draft',ok1:null});say('💾 保存しました');draw(0)}catch(e){alert('保存できませんでした：'+(e.code||e.message))}};
  const re=async(mode,btn)=>{if(r.st==='ok1'&&!confirm('作りなおすと、1回目の承認は取り消されます。よろしいですか？'))return;btn.disabled=true;btn.textContent='作っています…';try{const d=await makeDraft(g,mon,mode);await saveRep(g,mon,Object.assign(d,{st:'draft',ok1:null}));draw(0)}catch(e){btn.disabled=false;alert('作れませんでした：'+(e.code||e.message))}};
  const ai=b.querySelector('#rcai');if(ai)ai.onclick=()=>re('ai',ai);const tp=b.querySelector('#rctpl');if(tp)tp.onclick=()=>re('tpl',tp);
  const c1=b.querySelector('#rcc1'),o1=b.querySelector('#rcok1');if(c1)c1.onchange=()=>{o1.disabled=!c1.checked};
  if(o1)o1.onclick=async()=>{o1.disabled=true;try{await saveRep(g,mon,{st:'ok1',ok1:{by:TN(),t:Date.now()}});say('✅ 1回目の承認をしました。もう一度読んで、2回目の承認をしてください');draw(0)}catch(e){o1.disabled=false;alert('承認できませんでした：'+(e.code||e.message))}};
  const c2=b.querySelector('#rcc2'),o2=b.querySelector('#rcok2');if(c2)c2.onchange=()=>{o2.disabled=!c2.checked};
  if(o2)o2.onclick=async()=>{let at=new Date(b.querySelector('#rcat').value).getTime();if(!at||isNaN(at))at=defAt;if(at<Date.now())at=Date.now();
    if(!confirm(`${g.name}さんの${monL(mon)}の通信簿を最終承認します。\n${uid?`📬 ${dtL(at)} にアプリへ届きます。`:'📱 アプリ未登録なので、印刷して手渡ししてください。'}`))return;o2.disabled=true;
    try{await saveRep(g,mon,{st:'ok2',ok2:{by:TN(),t:Date.now()},sendAt:at,uid:uid||r.uid||''});say('✅ 2回目の承認をしました（送信予約）');T.open='';draw(0)}catch(e){o2.disabled=false;alert('承認できませんでした：'+(e.code||e.message))}};
  const u1=b.querySelector('#rcundo');if(u1)u1.onclick=async()=>{try{await saveRep(g,mon,{st:'draft',ok1:null});draw(0)}catch(e){alert(e.code||e.message)}};
  const u2=b.querySelector('#rcundo2');if(u2)u2.onclick=async()=>{if(!confirm('承認を取り消して、下書きにもどしますか？'))return;try{await saveRep(g,mon,{st:'draft',ok1:null,ok2:null});draw(0)}catch(e){alert(e.code||e.message)}};
  const hd=b.querySelector('#rchand');if(hd)hd.onclick=async()=>{try{await saveRep(g,mon,{hand:Date.now()});say('🤝 手渡し済みにしました');draw(0)}catch(e){alert(e.code||e.message)}};
  const pr=b.querySelector('#rcprint');if(pr)pr.onclick=()=>printRep(r);
  const sk=b.querySelector('#rcskip');if(sk)sk.onclick=()=>skip(g)}
function bindBack(b){const x=b.querySelector('#rcbk');if(x)x.onclick=()=>{T.open='';T.edOpen=0;draw(0)}}
async function skip(g){const why=prompt(`${g.name}さんを${monL(T.mon)}の通信簿の対象外にします。理由をえらんで書いてください（例：休会中・入会したばかり・体験のみ）`,'休会中');if(why==null)return;
  try{const cur=(T.RP[T.mon]||{})[g.id];if(cur&&cur.st==='ok2'){alert('承認済みの通信簿は、先に承認を取り消してください');return}
    await FS().collection('reports').doc(rid(g,T.mon)).set({gid:g.id,gname:g.name,coach:g.coach||'',mon:T.mon,st:'skip',skipWhy:why.slice(0,60),t:Date.now(),by:TN()});
    (T.RP[T.mon]=T.RP[T.mon]||{})[g.id]={id:rid(g,T.mon),gid:g.id,st:'skip',skipWhy:why,by:TN()};T.open='';draw(0)}catch(e){alert(e.code||e.message)}}
function printRep(r){const w=window.open('','_blank');if(!w){alert('印刷画面をひらけませんでした（ポップアップを許可してください）');return}
  w.document.write(`<!doctype html><html lang="ja"><meta charset="utf-8"><title>${E(monL(r.mon))}の通信簿</title><style>${css.textContent}body{font-family:'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif;margin:16px;background:#fff}.rcp{max-width:640px;margin:0 auto;box-shadow:none}</style>${paper(r,{print:1})}<script>setTimeout(()=>print(),400)<\/script></html>`);w.document.close()}

// ---------- 上の行：警告（全トレーナー）・自分ののこり ----------
function line(){let d=document.getElementById('rcline');if(!isTr()||!T.G){if(d)d.remove();return}
  const mon=curMon();if(!T.RP[mon]){if(d)d.remove();return}const SS=allStats(mon),bad=SS.filter(o=>o.level==='warn'||o.level==='late'),mine=SS.find(o=>o.tr===TN());
  const showMine=mine&&mine.left>0&&new Date().getDate()>=(+RC.startDay||20)||mine&&mine.left>0&&monOf(Date.now())!==mon;
  if(!bad.length&&!showMine){if(d)d.remove();return}
  if(!d){d=document.createElement('button');d.type='button';d.id='rcline';d.className='snline'}
  d.classList.toggle('mine',!bad.length);
  d.innerHTML=bad.length?`<b>⚠ 通信簿の警告</b><span>${bad.map(o=>`${o.tr}さん のこり${o.left}人${o.level==='late'?'（期限切れ）':''}`).join('・')}（期限 ${dtL(deadline(mon))}）</span>`:`<b>📜 ${monL(mon)}の通信簿</b><span>${TN()}さん：担当 ${mine.n}人中 ${mine.ok2}人 承認済み・のこり ${mine.left}人（期限 ${dtL(deadline(mon))}）</span>`;
  const p=document.getElementById('tmline')||document.getElementById('snline')||document.querySelector('header');if(p&&p.nextElementSibling!==d)p.after(d);
  d.onclick=()=>{tab='guild';T.mon=mon;T.wantOpen=1;render();setTimeout(()=>{const e=document.getElementById('rcpn');if(e){e.open=true;e.scrollIntoView({behavior:'smooth',block:'start'})}},120)}}

// ---------- 👑 運営代表責任者 専用：完走お祝い・設定 ----------
let OW={mon:''};
function ownPanel(){if(!isOwn()||tab!=='guild')return;const v=document.getElementById('view');if(!v||document.getElementById('rcown'))return;
  const d=document.createElement('details');d.id='rcown';d.className='acct rcown';const o=document.getElementById('ownp');o&&o.parentNode===v?o.after(d):v.insertBefore(d,v.firstChild);
  d.innerHTML=`<summary><b>👑 通信簿の完走お祝い（運営代表責任者 専用）</b><small>期限内に担当ゲスト全員分の通信簿を届けたトレーナーへ ㊗ お祝いメッセージ／お届け日・警告の設定（前里光秀だけが見られます）</small></summary><div class="rcin" id="rcowin"></div>`;
  d.addEventListener('toggle',()=>{if(d.open)odraw(1)})}
async function odraw(reload){const b=document.getElementById('rcowin');if(!b)return;if(reload){b.innerHTML='<p class="muted">読みこみ中…</p>';await cfgLoad(1);await loadBase(1)}
  if(!OW.mon)OW.mon=curMon();await loadReports(OW.mon,reload);const mon=OW.mon,dl=deadline(mon),SS=allStats(mon),rm=T.rm[mon]||{},iw=rm.iwai||{};
  const ms=[prevMon(prevMon(curMon())),prevMon(curMon()),curMon()];
  const tpl=o=>`🎉 ${o.tr}さん、${monL(mon)}の通信簿を期限内に担当ゲスト ${o.n}人 全員分届けてくれて、本当にありがとうございます！ ひとりひとりの「いいところ」を見つけてくれる${o.tr}さんの気持ちが、ゲストさんとのつながりを深めてくれています。これからもよろしくお願いします。　運営代表責任者 前里光秀`;
  b.innerHTML=`<div class="rcseg">${ms.map(m=>`<button type="button" data-owm="${m}" class="${m===mon?'on':''}">${monL(m)}</button>`).join('')}</div>
   <div class="rcinfo">期限：<b>${dtL(dl)}</b>　${Date.now()>dl?'（期限はすぎました）':`（あと${Math.max(0,Math.ceil((dl-Date.now())/D))}日）`}</div>
   ${SS.map(o=>{const L=LV[o.level],sent=iw[o.tr];return `<div class="rcrw"><div><b>${L[0]} ${E(o.tr)}</b>：担当 ${o.n}人中 ${o.ok2}人 承認済み <small style="color:${L[2]}">${L[1]}${o.done?`（${dtL(o.lastOk)} に完了）`:''}</small></div>
     ${o.level==='done'?(sent?`<div class="rcinfo">㊗ ${dtL(sent)} にお祝いを送りました</div>`:`<textarea rows="4" data-owt="${E(o.tr)}">${E(tpl(o))}</textarea><button type="button" class="rcbtn r" data-ows="${E(o.tr)}">㊗ ${E(o.tr)}さんにお祝いを送る</button>`):''}</div>`}).join('')||'<p class="muted">担当ゲストのデータがありません</p>'}
   <h4>⚙ 通信簿の設定</h4>
   <div class="cfg"><label>届ける日（翌月の）<select id="rcf1">${[...Array(28)].map((_,i)=>`<option value="${i+1}" ${+RC.sendDay===i+1?'selected':''}>${i+1}日</option>`).join('')}</select></label>
    <label>届ける時刻<input type="time" id="rcf2" value="${E(RC.sendTime)}"></label>
    <label>警告を出す（期限の何日前から）<select id="rcf3">${[1,2,3,4,5,7,10].map(n=>`<option value="${n}" ${+RC.warnDays===n?'selected':''}>${n}日前</option>`).join('')}</select></label>
    <label>下書きの開始日（その月の）<select id="rcf4">${[10,15,20,22,25,28].map(n=>`<option value="${n}" ${+RC.startDay===n?'selected':''}>${n}日</option>`).join('')}</select></label></div>
   <button type="button" class="rcbtn" id="rcfs">⚙ 設定を保存する</button>
   <p class="muted" style="font-size:12px">期限＝届ける日時です。期限内に「2回目の承認」まで全員分を終えたトレーナーに、ここからお祝いを送れます（💌 トレーナーへのメッセージ「㊗ お祝いメッセージ」として届き、スタッフニュースにも出ます）。</p>`;
  b.querySelectorAll('[data-owm]').forEach(x=>x.onclick=()=>{OW.mon=x.dataset.owm;odraw(0)});
  b.querySelectorAll('[data-ows]').forEach(x=>x.onclick=async()=>{const tr=x.dataset.ows,t=b.querySelector(`[data-owt="${CSS.escape(tr)}"]`).value.trim();if(!t)return;x.disabled=true;
    try{await FS().collection('trMsgs').add({from:TN(),fromUid:AUTH.user.uid,owner:true,to:tr,kind:'iwai',text:t,t:Date.now(),read:{}});
      await FS().doc('rmon/'+mon).set({iwai:Object.assign({},iw,{[tr]:Date.now()})},{merge:true});T.rm[mon]=Object.assign({},rm,{iwai:Object.assign({},iw,{[tr]:Date.now()})});
      newsOnce(`rciwai_${mon}_${hsh(tr).toString(36)}`,`㊗ 運営代表責任者から ${tr}さんへ、${monL(mon)}の通信簿 完走のお祝いが届きました！`,'rciwai');say(`㊗ ${tr}さんにお祝いを送りました`);odraw(0)}catch(e){x.disabled=false;alert('送れませんでした：'+(e.code||e.message))}});
  b.querySelector('#rcfs').onclick=async()=>{const rc={sendDay:+b.querySelector('#rcf1').value,sendTime:b.querySelector('#rcf2').value||'10:00',warnDays:+b.querySelector('#rcf3').value,startDay:+b.querySelector('#rcf4').value};
    try{await FS().doc('kqcfg/main').set({rc},{merge:true});RC=Object.assign({},DEF,rc);say('⚙ 通信簿の設定を保存しました');odraw(0)}catch(e){alert('保存できませんでした：'+(e.code||e.message))}}}

// ---------- ゲスト：届いた通信簿 ----------
const GV={L:null,t:0,busy:0};
async function gLoad(force){if(!isG()||GV.busy)return;if(!force&&GV.L&&Date.now()-GV.t<10*60000)return;GV.busy=1;
  try{const q=await FS().collection('reports').where('uid','==',AUTH.user.uid).where('st','==','ok2').get();const L=[];q.forEach(d=>L.push(Object.assign({id:d.id},d.data())));
    GV.L=L.filter(r=>r.sendAt<=Date.now()).sort((a,b)=>b.mon.localeCompare(a.mon));GV.t=Date.now()}catch(e){console.warn('reports',e);GV.L=GV.L||[]}GV.busy=0;gPlace();
  const m=me(),n=(GV.L||[]).find(r=>!r.seen);if(m&&n){m.rcPop=m.rcPop||{};if(!m.rcPop[n.id]){m.rcPop[n.id]=1;try{save()}catch(e){}setTimeout(()=>gOpen(n.id),1200)}}}
function gPlace(){if(!isG()||tab!=='hero'||!GV.L||!GV.L.length)return;const v=document.getElementById('view');if(!v)return;const o=document.getElementById('rcgc');if(o)o.remove();
  const n=GV.L.filter(r=>!r.seen),r0=n[0]||GV.L[0];const c=document.createElement('button');c.type='button';c.id='rcgc';c.className='rcgcard'+(n.length?' new':'');
  c.innerHTML=`<span class="ic">📜</span><span><b>${n.length?`${monL(r0.mon)}の通信簿がとどきました！`:'今月の通信簿'}${n.length?'<i>NEW</i>':''}</b><small>${n.length?`担当の${E(r0.coach)}さんから。タップして読んでね`:`これまでの通信簿 ${GV.L.length}通`}</small></span>`;
  c.onclick=()=>gOpen(r0.id);const a=document.getElementById('rkc')||document.getElementById('snapgo')||v.querySelector('.scene');a?a.after(c):v.prepend(c)}
async function gOpen(id){const r=(GV.L||[]).find(x=>x.id===id);if(!r)return;let d=document.getElementById('rcov');if(!d){d=document.createElement('div');d.id='rcov';document.body.appendChild(d)}
  const m=me(),got=m&&(m.rcGot||{})[id];
  d.innerHTML=`<div class="rcw"><button type="button" class="rcx" data-rcx>✕ とじる</button>${paper(r)}
   ${r.thx?'<div class="rcinfo">💗 ありがとうを送りました</div>':`<button type="button" class="rcbtn r" data-rcthx>💗 ${E(r.coach)}さんに「ありがとう」を送る${got?'':'（＋30 EXP）'}</button>`}
   ${GV.L.length>1?`<div class="rcinfo">これまでの通信簿<div class="rcpast">${GV.L.map(x=>`<button type="button" data-rcp="${E(x.id)}">${monL(x.mon)}${x.seen?'':' 🆕'}</button>`).join('')}</div></div>`:''}</div>`;
  d.hidden=false;d.scrollTop=0;d.querySelector('[data-rcx]').onclick=()=>{d.hidden=true;gPlace()};d.onclick=e=>{if(e.target===d){d.hidden=true;gPlace()}};
  d.querySelectorAll('[data-rcp]').forEach(x=>x.onclick=()=>gOpen(x.dataset.rcp));
  const th=d.querySelector('[data-rcthx]');if(th)th.onclick=async()=>{th.disabled=true;const t=Date.now();try{await FS().collection('reports').doc(id).update({thx:t})}catch(e){console.warn(e)}r.thx=t;
    if(m){m.rcGot=m.rcGot||{};if(!m.rcGot[id]){m.rcGot[id]=t;try{gain(m,'grit',30,`📜 ${monL(r.mon)}の通信簿をうけとったごほうび`,{pb:1})}catch(e){}try{save()}catch(e){}}}say('💗 ありがとうを送りました！');gOpen(id)};
  if(!r.seen){const t=Date.now();r.seen=t;try{await FS().collection('reports').doc(id).update({seen:t})}catch(e){console.warn(e)}}}

// ---------- つなぐ ----------
const _r=render;render=function(){const r=_r.apply(this,arguments);try{panel();ownPanel();gPlace();line()}catch(e){console.warn('report',e)}return r};
async function boot(){if(isTr()){await cfgLoad();await loadBase();await loadReports(curMon());line();postNews(curMon())}else if(isG()){await gLoad(1)}}
let tries=0;const bt=setInterval(()=>{tries++;if(isTr()||isG()){clearInterval(bt);boot()}else if(tries>40)clearInterval(bt)},1500);
setInterval(()=>{if(document.hidden)return;if(isTr()){loadReports(curMon(),1).then(line)}else if(isG())gLoad(0)},10*60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&isG())gLoad(0)});
window.KQ_REPORT_HOOKS=window.KQ_REPORT_HOOKS||[];
window.kqReport={deadline,curMon,trStat,allStats,tplDraft,posOnly,T,postNews};
})();
