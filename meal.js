// ===== キタエル・クエスト v189：食事ノート📓 =====
// ・加圧／ヨガ／カパラバティ／マシンのゲスト … シンプルな「食事ノート」
// ・食事セラピーのゲスト … くわしい「食事セラピー ノート（プレミアム）」
// ・どちらも 📷 写真を撮る → 写っている料理をえらぶ → カロリーの目安が出る
//   （AI判定は KQ_MEAL_AI が有効になったときだけ。設定前はリストからえらぶ方式）
// データは端末内（S.members[].mnote ほか）。写真は IndexedDB（容量のため）。
// 図鑑の方針：お肉も自由に記録できる（判定・注意はしない）。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const D=864e5;
const now0=()=>Date.now()+((S.dayShift||0)*D);
const dk=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dOf=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const addDay=(k,n)=>dk(dOf(k).getTime()+n*D+3600e3);
const WD=['日','月','火','水','木','金','土'];
const lbl=k=>{const d=dOf(k);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
const isRich=m=>!!m&&(m.course==='meal'||(typeof ADMIN!=='undefined'&&ADMIN)||(m.allow||[]).includes('meal'));

// ---------- 食品リスト（1人前の目安：kcal・たんぱく質P・脂質F・炭水化物C(g)） ----------
// 数値は一般的な1人前の目安。お店や量で変わるので「だいたい」で使う。
const FC=[['shu','ごはん・パン・麺'],['main','おかず（肉・魚・卵・大豆）'],['veg','野菜・海藻・きのこ'],['soup','汁もの'],['set','定食・外食・丼'],['fruit','くだもの'],['milk','乳製品'],['snack','おやつ'],['drink','飲みもの']];
const FD=[
// ごはん・パン・麺
['白ごはん（茶碗1杯）',234,3.8,0.5,55.7,'shu','150g'],['ごはん 大盛り',312,5,0.6,74,'shu','200g'],['ごはん 小盛り',156,2.5,0.3,37,'shu','100g'],
['玄米ごはん（茶碗1杯）',228,4.2,1.5,53,'shu','150g'],['雑穀ごはん（茶碗1杯）',240,5,1.2,52,'shu','150g'],['もち麦ごはん（茶碗1杯）',220,4,1,49,'shu','150g'],
['おにぎり（1個）',180,3,0.5,40,'shu','1個'],['食パン 6枚切り（1枚）',149,5.3,2.5,27.8,'shu','1枚'],['全粒粉パン（1枚）',150,5.5,2.5,26,'shu','1枚'],
['ロールパン（1個）',93,3,2.7,14.6,'shu','1個'],['クロワッサン（1個）',179,3.2,10.7,17.6,'shu','1個'],['オートミール（30g）',114,4.1,1.7,20,'shu','30g'],
['もち（1個）',117,2,0.3,25,'shu','1個'],['うどん（かけ）',320,9,2,64,'shu','1杯'],['そば（もり）',300,12,2,58,'shu','1杯'],
['ラーメン（しょうゆ）',480,20,14,66,'shu','1杯'],['パスタ（トマト）',560,17,14,88,'shu','1皿'],['パスタ（クリーム）',750,22,33,88,'shu','1皿'],
['焼きそば',550,15,22,72,'shu','1皿'],['そうめん（2束）',360,10,2,72,'shu','2束'],['キヌアサラダ',220,7,9,28,'shu','1皿'],
// おかず
['焼き魚（鮭）',140,20,6,0.1,'main','1切れ'],['焼き魚（さば）',250,18,19,0.3,'main','1切れ'],['刺身（まぐろ赤身）',95,21,1,0.1,'main','5切れ'],
['刺身盛り合わせ',160,25,5,1,'main','1皿'],['さばの味噌煮',280,18,16,12,'main','1切れ'],['ぶりの照り焼き',290,21,17,8,'main','1切れ'],
['えびフライ（2本）',240,10,15,15,'main','2本'],['しらす（大さじ2）',20,4,0.3,0,'main','10g'],['ツナ缶（水煮）',50,11,0.5,0.1,'main','1缶'],
['卵焼き',110,7,7,4,'main','2切れ'],['ゆで卵（1個）',76,6.5,5,0.2,'main','1個'],['目玉焼き',100,6.5,8,0.2,'main','1個'],
['納豆（1パック）',90,7.4,4.5,5,'main','1パック'],['冷ややっこ',90,8,5,2,'main','1/3丁'],['麻婆豆腐',300,17,20,10,'main','1皿'],
['厚揚げの煮物',160,10,10,6,'main','1皿'],['テンペ焼き',190,18,10,9,'main','100g'],['豆のカレー',350,13,10,50,'main','1皿'],
['大豆ミートの唐揚げ',220,15,12,13,'main','5個'],['がんもどき煮',180,10,12,6,'main','1個'],
['鶏のから揚げ（3個）',290,18,19,10,'main','3個'],['焼き鳥（2本）',180,16,10,6,'main','2本'],['鶏むね肉のソテー',190,30,7,1,'main','120g'],
['ハンバーグ',380,20,25,15,'main','1個'],['しょうが焼き',350,18,25,10,'main','1皿'],['とんかつ',450,22,32,15,'main','1枚'],
['ステーキ（150g）',450,27,37,1,'main','150g'],['肉じゃが',300,12,9,38,'main','1皿'],['ぎょうざ（5個）',300,12,16,26,'main','5個'],
// 野菜・海藻・きのこ
['グリーンサラダ',30,1,0.2,6,'veg','1皿'],['サラダ（ドレッシング付き）',100,1.5,8,6,'veg','1皿'],['ポテトサラダ',180,3,12,16,'veg','1皿'],
['野菜炒め',200,6,15,12,'veg','1皿'],['温野菜',60,3,0.5,12,'veg','1皿'],['ほうれん草のおひたし',25,2.5,0.4,3,'veg','1鉢'],
['きんぴらごぼう',90,1.5,4,12,'veg','1鉢'],['ひじきの煮物',80,3,4,9,'veg','1鉢'],['かぼちゃの煮物',130,2,0.3,30,'veg','1鉢'],
['筑前煮',150,7,5,20,'veg','1鉢'],['ブロッコリー（ゆで）',30,3,0.3,4,'veg','5房'],['トマト（1個）',30,1.1,0.2,7,'veg','1個'],
['きゅうりの浅漬け',15,0.6,0.1,3,'veg','1鉢'],['キムチ',25,1.5,0.2,4,'veg','50g'],['わかめの酢の物',30,1,0.2,6,'veg','1鉢'],
['きのこソテー',70,3,5,5,'veg','1皿'],['焼き野菜',90,2,5,10,'veg','1皿'],['さつまいも（ふかし）',180,1.5,0.3,43,'veg','中1/2本'],
['もずく酢',20,0.3,0.1,4,'veg','1パック'],['野菜スティック',35,1,0.2,7,'veg','1皿'],['アボカド（1/2個）',150,2,15,5,'veg','1/2個'],
// 汁もの
['みそ汁',40,2.5,1.2,4,'soup','1杯'],['豚汁',120,6,6,9,'soup','1杯'],['けんちん汁',80,4,3,9,'soup','1杯'],['野菜スープ',60,2,1.5,10,'soup','1杯'],
['ミネストローネ',100,3,4,13,'soup','1杯'],['コーンスープ',120,3,4,18,'soup','1杯'],['すまし汁',15,1.5,0.1,1.5,'soup','1杯'],
// 定食・外食・丼
['焼き魚定食',600,30,15,85,'set','1食'],['から揚げ定食',850,32,38,95,'set','1食'],['しょうが焼き定食',800,30,32,95,'set','1食'],
['野菜たっぷり定食',550,18,15,85,'set','1食'],['カレーライス',750,18,23,110,'set','1皿'],['牛丼（並）',650,20,20,95,'set','1杯'],
['親子丼',650,28,15,95,'set','1杯'],['海鮮丼',600,30,6,95,'set','1杯'],['かつ丼',900,32,30,115,'set','1杯'],
['天ぷらそば',500,17,15,70,'set','1杯'],['お寿司（握り8貫）',450,22,5,75,'set','8貫'],['チャーハン',650,15,25,90,'set','1皿'],
['オムライス',700,20,28,90,'set','1皿'],['ハンバーガー',300,13,12,32,'set','1個'],['フライドポテト（M）',410,5,21,50,'set','M'],
['ピザ（2切れ）',450,18,18,52,'set','2切れ'],['サンドイッチ（2切れ）',300,11,14,30,'set','2切れ'],['お弁当（幕の内）',750,25,25,100,'set','1個'],
// くだもの
['バナナ（1本）',86,1.1,0.2,22.5,'fruit','1本'],['りんご（1/2個）',70,0.2,0.2,19,'fruit','1/2個'],['みかん（1個）',35,0.6,0.1,9,'fruit','1個'],
['いちご（5粒）',30,0.8,0.1,8,'fruit','5粒'],['キウイ（1個）',45,0.9,0.2,11,'fruit','1個'],['ぶどう（10粒）',60,0.4,0.1,16,'fruit','10粒'],
['ドライフルーツ（ひとにぎり）',90,1,0.2,22,'fruit','30g'],
// 乳製品
['ヨーグルト（無糖）',62,3.6,3,4.9,'milk','100g'],['ヨーグルト（加糖）',90,4,0.2,16,'milk','100g'],['牛乳（コップ1杯）',134,6.6,7.6,9.6,'milk','200ml'],
['チーズ（1切れ）',60,4,5,0.3,'milk','18g'],
// おやつ
['チョコレート（3かけ）',165,2,10,16,'snack','30g'],['クッキー（3枚）',150,2,7,20,'snack','3枚'],['ケーキ（ショート）',330,5,17,40,'snack','1個'],
['大福（1個）',230,5,0.5,52,'snack','1個'],['せんべい（2枚）',75,1.5,0.2,17,'snack','2枚'],['ポテトチップス（1/2袋）',280,2.5,18,27,'snack','30g'],
['アイスクリーム',200,3.5,10,25,'snack','1個'],['ナッツ（ひとにぎり）',180,6,16,5,'snack','30g'],['プロテインバー',200,15,8,18,'snack','1本'],
['焼きいも（小）',160,1.4,0.2,39,'snack','100g'],['和菓子（だんご1本）',120,2,0.3,27,'snack','1本'],
// 飲みもの
['水・お茶',0,0,0,0,'drink','1杯'],['ブラックコーヒー',8,0.4,0,1.4,'drink','1杯'],['カフェラテ',120,6,6,10,'drink','1杯'],
['豆乳（コップ1杯）',90,7,4,6,'drink','200ml'],['プロテイン（水割り）',110,20,1.5,4,'drink','1杯'],['スムージー',150,3,1,33,'drink','1杯'],
['オレンジジュース',90,1.4,0.2,22,'drink','200ml'],['スポーツドリンク',50,0,0,12,'drink','500ml'],['コーラ',225,0,0,56,'drink','500ml'],
['ビール（中ジョッキ）',200,1.5,0,15,'drink','500ml'],['ワイン（グラス）',90,0.2,0,2,'drink','1杯'],['日本酒（1合）',190,0.7,0,8,'drink','1合'],
['ハイボール',70,0,0,0,'drink','1杯'],['甘酒',150,2,0.2,33,'drink','200ml']
].map(([n,k,p,f,c,cat,u])=>({n,k,p,f,c,cat,u}));
window.KQ_FOODCAL=FD;
const QN=[[0.5,'半分'],[0.7,'少なめ'],[1,'ふつう'],[1.3,'多め'],[1.6,'大盛り']];
const SLOTS=[['asa','朝ごはん','🌅'],['hiru','昼ごはん','☀️'],['yoru','夜ごはん','🌙'],['kan','間食','🍪']];
const slotOfNow=()=>{const h=new Date(now0()).getHours();return h<10?'asa':h<15?'hiru':h<17?'kan':'yoru'};

// ---------- データ ----------
const NB=m=>{m.mnote=m.mnote||[];m.mday=m.mday||{};return m};
const dayRec=(m,k)=>NB(m).mnote.filter(r=>r.d===k).sort((a,b)=>(a.tm||'').localeCompare(b.tm||'')||a.t-b.t);
const sumOf=rs=>rs.reduce((s,r)=>{(r.items||[]).forEach(i=>{s.k+=i.k*i.q;s.p+=i.p*i.q;s.f+=i.f*i.q;s.c+=i.c*i.q;if(i.cat==='veg')s.veg+=i.q});return s},{k:0,p:0,f:0,c:0,veg:0});
const DY=(m,k)=>{NB(m);return m.mday[k]=m.mday[k]||{}};
let VIEW={d:null,add:null};

// ---------- 目標とEXP（1日ごと・クリアした目標ごとに1回だけ） ----------
// 目標の項目（MITSUさん 2026-11-23：トレーナーがゲストと一緒に決める・項目／頻度／数量）
// 数の目標（以上）：kcal(以内) veg hin w p fruit ／ 上限の目標（以下・空なら無し）：snk kan fat ／ late=夜○時以降は食べない ／ asa=朝ごはん
const GDEF=rich=>rich?{kcal:0,veg:5,hin:15,w:6,p:0}:{kcal:0,veg:3,hin:10};
const GF=[// key, アイコン, ラベル, 単位, 説明, プレミアムだけ, 種類(min=以上 max=以下 on=する)
 ['kcal','🎯','1日のカロリー（以内）','kcal','例：1600','',''],['veg','🥦','野菜・海藻・きのこ','皿','例：5','',''],['hin','🌈','品目の数（ちがう料理・食品）','品目','例：15','',''],
 ['asa','🌅','朝ごはんを食べる','','','','on'],['fruit','🍎','くだもの','回','例：1','',''],['snk','🍫','甘いもの・お菓子（まで）','回','例：1（0＝食べない）','','max'],
 ['kan','🍪','間食（まで）','回','例：1','','max'],['late','🌙','夜○時以降は食べない','時','例：21','','late'],
 ['w','💧','水分','杯','例：6','1',''],['p','💪','たんぱく質','g','例：60','1',''],['fat','🧈','脂質（まで）','g','例：50','1','max']];
const GL=m=>{const r=isRich(m),d=GDEF(r),g=Object.assign({},d,m.mgoals||{});if(m.mgoal&&!g.kcal)g.kcal=+m.mgoal;if(!r){delete g.kcal;delete g.w;delete g.p;delete g.fat}return g};/* v224 食事日記（食事セラピー以外）はカロリーを使わない */
const CUS=m=>(m.mcustom||[]).filter(c=>c&&c.l);
const hinOf=rs=>new Set(rs.flatMap(r=>(r.items||[]).filter(i=>i.n!=='水・お茶').map(i=>i.n.replace(/（≒.*?）/,'')))).size;
const catCnt=(rs,cat)=>Math.round(rs.reduce((t,r)=>t+(r.items||[]).filter(i=>i.cat===cat).reduce((u,i)=>u+i.q,0),0)*10)/10;
const mon=k=>{const d=dOf(k);d.setDate(d.getDate()-((d.getDay()+6)%7));return dk(d.getTime()+3600e3)};
const weekDays=k=>[...Array(7)].map((_,i)=>addDay(mon(k),i));
const cgOf=(m,k,id)=>((DY(m,k).cg||{})[id])||0;
const cusDone=(m,k,c)=>cgOf(m,k,c.id)>=(c.n||1);
const has=v=>v!==undefined&&v!==null&&v!=='';
function goalRows(m,k){const g=GL(m),rs=dayRec(m,k),s=sumOf(rs),dd=DY(m,k),sl=new Set(rs.map(r=>r.slot));const R=[],three=['asa','hiru','yoru'].every(x=>sl.has(x));
  R.push({key:'san',ic:'🍽',l:'朝・昼・夜の3食を記録',now:['asa','hiru','yoru'].filter(x=>sl.has(x)).length,need:3,u:'食',ok:three,xp:10});
  if(g.kcal)R.push({key:'kcal',ic:'🎯',l:`カロリー ${g.kcal} kcal 以内（3食記録して）`,now:Math.round(s.k),need:g.kcal,u:'kcal',ok:three&&s.k<=g.kcal&&s.k>=g.kcal*0.6,xp:30,cap:1});
  if(g.veg)R.push({key:'veg',ic:'🥦',l:`野菜・海藻・きのこ ${g.veg}皿`,now:Math.round(s.veg*10)/10,need:g.veg,u:'皿',ok:s.veg>=g.veg,xp:20});
  if(g.hin)R.push({key:'hin',ic:'🌈',l:`${g.hin}品目を食べる`,now:hinOf(rs),need:g.hin,u:'品目',ok:hinOf(rs)>=g.hin,xp:20});
  if(g.asa)R.push({key:'asa',ic:'🌅',l:'朝ごはんを食べる',now:sl.has('asa')?1:0,need:1,u:'',ok:sl.has('asa'),xp:10});
  if(g.fruit)R.push({key:'fruit',ic:'🍎',l:`くだもの ${g.fruit}回`,now:catCnt(rs,'fruit'),need:g.fruit,u:'回',ok:catCnt(rs,'fruit')>=g.fruit,xp:10});
  if(has(g.snk)){const n=catCnt(rs,'snack');R.push({key:'snk',ic:'🍫',l:g.snk?`甘いもの・お菓子は ${g.snk}回まで（3食記録して）`:'甘いもの・お菓子はおやすみ（3食記録して）',now:n,need:g.snk,u:'回',ok:three&&n<=g.snk,xp:15,max:1})}
  if(has(g.kan)){const n=rs.filter(r=>r.slot==='kan').length;R.push({key:'kan',ic:'🍪',l:`間食は ${g.kan}回まで（3食記録して）`,now:n,need:g.kan,u:'回',ok:three&&n<=g.kan,xp:10,max:1})}
  if(g.late){const tms=rs.filter(r=>r.tm).map(r=>r.tm).sort(),last=tms[tms.length-1]||'';R.push({key:'late',ic:'🌙',l:`夜${g.late}時以降は食べない（夜ごはんの時刻を入れて）`,now:last?last:'—',need:g.late+':00',u:'',ok:three&&rs.filter(r=>r.slot==='yoru').some(r=>r.tm)&&last<String(g.late).padStart(2,'0')+':00',xp:15,txt:1})}
  if(g.w)R.push({key:'w',ic:'💧',l:`水分 ${g.w}杯`,now:dd.w||0,need:g.w,u:'杯',ok:(dd.w||0)>=g.w,xp:10});
  if(g.p)R.push({key:'p',ic:'💪',l:`たんぱく質 ${g.p}g`,now:Math.round(s.p),need:g.p,u:'g',ok:s.p>=g.p,xp:20});
  if(g.fat)R.push({key:'fat',ic:'🧈',l:`脂質 ${g.fat}g まで（3食記録して）`,now:Math.round(s.f),need:g.fat,u:'g',ok:three&&s.f<=g.fat,xp:15,max:1,cap:1});
  CUS(m).forEach(c=>{const now=cgOf(m,k,c.id),need=c.n||1;
    if(c.f==='w'){const days=weekDays(k).filter(x=>cusDone(m,x,c)).length,wn=c.wn||3;R.push({key:'w_'+c.id,cid:c.id,cus:c,week:1,ic:c.ic||'⭐',l:`${c.l}（週に${wn}日${need>1?`・1日${need}${c.u||'回'}`:''}）`,now:days,need:wn,u:'日',today:now,ok:days>=wn,xp:c.xp||40})}
    else R.push({key:'c_'+c.id,cid:c.id,cus:c,ic:c.ic||'⭐',l:`${c.l}${need>1?`（${need}${c.u||'回'}）`:''}`,now,need,u:c.u||'回',ok:now>=need,xp:c.xp||10})});
  return R}
const wkClr=(m,k,key)=>weekDays(k).some(x=>((DY(m,x).clr||{})[key]));
function checkGoals(m,k){if(k!==dk(now0()))return;const dd=DY(m,k);dd.clr=dd.clr||{};const R=goalRows(m,k);const nw=R.filter(r=>r.ok&&!(r.week?wkClr(m,k,r.key):dd.clr[r.key]));
  if(!nw.length)return;let xp=0;nw.forEach(r=>{dd.clr[r.key]=1;xp+=r.xp});const D1=R.filter(r=>!r.week);const all=D1.length>=3&&D1.every(r=>dd.clr[r.key]);let t=nw.map(r=>r.ic+r.l.replace(/（.*?）/,'')).join('・');
  if(all&&!dd.clr.all){dd.clr.all=1;xp+=30;t+='　🌟ぜんぶクリア！'}
  try{window.logType='none'}catch(e){}gain(m,'end',xp,`${isRich(m)?'💖 カロリー美人（食事セラピー）':'📷 食事日記'}の目標クリア：${t}`);
  const top=dd.clr.all&&nw.length?'all':(nw.find(r=>r.key==='kcal')||nw[0]).key,hero=pickHero(m,k+top),text=pick(CHEER[top]||(top.startsWith('w_')?CHEER.week:CHEER.san),k+top+m.id),st=top==='kcal'||top==='all'?'🌸':'🎉';
  addMsg(m,{hero,st,text,xp});save();setTimeout(()=>celebrate(m,{hero,st,title:top==='all'?'🌟 今日の目標 ぜんぶクリア！':top==='kcal'?'🎯 カロリー目標クリア！':top.startsWith('w_')?'📅 今週の目標クリア！':'🏅 目標クリア！',text:text+(nw.length>1?`（${t}）`:''),xp}),350);return true}
// 自由な目標のテンプレート（トレーナー・ゲストが追加できる）
const CTPL=[['🫙','発酵食品を食べる','',1,'回','d'],['🦷','よく噛む（ひと口30回）','',1,'','d'],['🥗','野菜から先に食べる','',1,'','d'],['🍵','白湯・お茶を飲む','',3,'杯','d'],['🍚','腹八分目でやめる','',1,'','d'],
 ['⏱','16時間あける（食べない時間）','',1,'','d'],['🌾','玄米・雑穀にする','',1,'回','d'],['🍳','自炊する','',1,'回','w',3],['🚫','お菓子をがまんする','',1,'','w',5],['🐟','お魚を食べる','',1,'回','w',3],['🫘','豆・大豆製品を食べる','',1,'回','d'],['🍺','お酒はおやすみ','',1,'','w',5]];
function goalEd(g,cus,rich,pfx){return `<div class="mngsb" data-ged="${pfx}">
  ${GF.filter(f=>rich||(!f[5]&&f[0]!=='kcal')).map(([k,ic,l,u,ph,,t])=>t==='on'?`<label class="mnchk"><input type="checkbox" data-gk="${k}" ${g[k]?'checked':''}> ${ic} ${l}</label>`
   :`<label class="mnlab">${ic} ${l}${u?`（${u}）`:''}${t==='max'?' <small>空なら目標なし</small>':''}<input class="mnin" type="number" inputmode="numeric" data-gk="${k}" value="${has(g[k])&&(g[k]||t==='max')?g[k]:''}" placeholder="${ph}"></label>`).join('')}
  <div class="mnh" style="margin-top:6px">⭐ 自由な目標（項目・回数・頻度）</div>
  <div class="mncus" data-gcus>${cus.map(c=>cusRow(c)).join('')}</div>
  <div class="mnchips">${CTPL.map((t,i)=>`<button type="button" data-gtpl="${i}">${t[0]} ${E(t[1])}</button>`).join('')}</div>
  <button type="button" class="mnadd" data-gnew>＋ 自由に追加する</button></div>`}
function cusRow(c){return `<div class="mncr" data-cid="${E(c.id)}"><div class="mnrow"><input class="mnin" data-c="ic" value="${E(c.ic||'⭐')}" style="flex:0 0 3.2em;text-align:center" maxlength="2"><input class="mnin" data-c="l" value="${E(c.l||'')}" maxlength="30" placeholder="目標（例：発酵食品を食べる）"><button type="button" class="mnx" data-cdel aria-label="消す">✕</button></div>
  <div class="mng4"><label class="mnlab">1日の数<input class="mnin" type="number" min="1" data-c="n" value="${c.n||1}"></label><label class="mnlab">単位<input class="mnin" data-c="u" value="${E(c.u||'')}" maxlength="4" placeholder="回・杯"></label>
  <label class="mnlab">頻度<select class="mnin" data-c="f"><option value="d" ${c.f!=='w'?'selected':''}>毎日</option><option value="w" ${c.f==='w'?'selected':''}>週に○日</option></select></label><label class="mnlab">週に○日<input class="mnin" type="number" min="1" max="7" data-c="wn" value="${c.wn||3}"></label></div></div>`}
function readEd(root){const g={};root.querySelectorAll('[data-gk]').forEach(i=>{const k=i.dataset.gk,f=GF.find(x=>x[0]===k);if(i.type==='checkbox'){if(i.checked)g[k]=1;return}if(i.value==='')return;const n=parseInt(i.value,10);if(isNaN(n)||n<0)return;if(k==='late'){if(n>=15&&n<=24)g[k]=n;return}if(f[6]==='max'||n>0)g[k]=Math.min(n,9999)});
  const cus=[...root.querySelectorAll('.mncr')].map(r=>{const v=x=>(r.querySelector(`[data-c="${x}"]`)||{}).value||'';const c={id:r.dataset.cid,ic:v('ic').trim()||'⭐',l:v('l').trim(),n:Math.max(1,Math.min(50,parseInt(v('n'),10)||1)),u:v('u').trim(),f:v('f')==='w'?'w':'d'};if(c.f==='w')c.wn=Math.max(1,Math.min(7,parseInt(v('wn'),10)||3));return c}).filter(c=>c.l);
  return {g,cus}}
function bindEd(root){const box=root.querySelector('[data-gcus]');const add=c=>{const w=document.createElement('div');w.innerHTML=cusRow(c);box.appendChild(w.firstElementChild);bindDel()};
  const bindDel=()=>box.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=()=>b.closest('.mncr').remove());bindDel();
  const nid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
  root.querySelectorAll('[data-gtpl]').forEach(b=>b.onclick=()=>{const t=CTPL[+b.dataset.gtpl];add({id:nid(),ic:t[0],l:t[1],n:t[3],u:t[4],f:t[5],wn:t[6]||3})});
  root.querySelector('[data-gnew]').onclick=()=>add({id:nid(),ic:'⭐',l:'',n:1,u:'回',f:'d'})}
function goalsCard(m,k){const R=goalRows(m,k),dd=DY(m,k),c=dd.clr||{},g=GL(m),rich=isRich(m),today=k===dk(now0());const isC=r=>r.week?wkClr(m,k,r.key):c[r.key];
  const ctl=r=>!r.cus?'':(r.cus.n||1)>1?`<div class="mncnt sm"><button type="button" data-cg="${E(r.cid)}" data-d="-1">−</button><b>${r.week?r.today:r.now} / ${r.cus.n}</b><button type="button" data-cg="${E(r.cid)}" data-d="1">＋</button></div>`:`<button type="button" class="mndone ${(r.week?r.today:r.now)>=1?'on':''}" data-cg="${E(r.cid)}" data-d="t">${(r.week?r.today:r.now)>=1?'✅ できた':'できた！'}</button>`;
  return `<div class="mnc"><div class="mnh">🏅 今日の目標 <small>${R.filter(isC).length}/${R.length} クリア</small></div>
  ${m.mgoalsBy?`<div class="mnby">🤝 ${E(m.mgoalsBy)}${m.mgoalsBy==='本人'?'が決めた目標':'さんと一緒に決めた目標'}</div>`:''}
  ${R.map(r=>`<div class="mngl ${isC(r)?'ok':''}"><span>${r.ic}</span><div><b>${E(r.l)}</b>${r.txt?'':`<div class="mnbar"><i style="width:${r.max?(r.now<=r.need?100:60):Math.min(100,r.now/(r.need||1)*100)}%" class="${(r.cap||r.max)&&r.now>r.need?'over':''}"></i></div>`}<small>${r.week?`今週 ${r.now} / ${r.need} 日`:r.txt?`最後の食事 ${r.now}`:`${r.now} / ${r.need} ${r.u}`}</small>${ctl(r)}</div><em>${isC(r)?'✅ +'+r.xp:'+'+r.xp+'EXP'}</em></div>`).join('')}
  <div class="mnnote">${today?'クリアするとその場でEXPがもらえます（毎日の目標は1日1回、週の目標は週1回）。毎日の目標ぜんぶクリアでさらに +30 EXP！':'EXPがもらえるのは「今日」の記録だけです。'}</div>
  <details class="mngs"><summary>⚙ 目標を変える（トレーナーと一緒に決めよう）</summary>${goalEd(g,CUS(m),rich,'me')}<button type="button" class="mnbig g" data-mngsave style="margin-top:6px;width:100%">目標を保存</button><div class="mnnote">担当トレーナーが管理ページから決めた目標も、ここに届きます。</div></details></div>`}
// ---------- 写真（IndexedDB） ----------
const IDB=(()=>{let p=null;const open=()=>p||(p=new Promise((ok,ng)=>{try{const r=indexedDB.open('kq-meal',1);r.onupgradeneeded=()=>r.result.createObjectStore('ph');r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)}catch(e){ng(e)}}));
  const tx=(mode,fn)=>open().then(db=>new Promise((ok,ng)=>{const t=db.transaction('ph',mode),s=t.objectStore('ph');const q=fn(s);t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>ng(t.error)}));
  return{put:(k,v)=>tx('readwrite',s=>s.put(v,k)),get:k=>tx('readonly',s=>s.get(k)),del:k=>tx('readwrite',s=>s.delete(k))}})();
const phCache={};
function loadPh(id,img){if(phCache[id]){img.src=phCache[id];return}IDB.get(id).then(v=>{v=v||(CL.rows[id]&&CL.rows[id].ph);if(v){phCache[id]=v;img.src=v}else img.remove()}).catch(()=>img.remove())}
function shrink(file,max){return new Promise((ok,ng)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',0.78))};im.onerror=ng;im.src=fr.result};fr.onerror=ng;fr.readAsDataURL(file)})}

// ---------- AI判定（設定されたときだけ） ----------
// window.KQ_MEAL_AI = async (jpegDataUrl) => [{n,k,p,f,c,q}] を入れると「🤖 AIで判定」が使えるようになる。
const aiFull=()=>!!(window.KQ_AICAP&&KQ_AICAP.full);
const aiReady=()=>!aiFull()&&typeof window.KQ_MEAL_AI==='function'&&!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
function matchFood(name){const s=String(name||'').replace(/\s/g,'');if(!s)return null;let best=null,bs=0;FD.forEach(f=>{const b=f.n.replace(/（.*?）/g,'');let sc=0;if(s===b)sc=100;else if(s.includes(b)||b.includes(s))sc=50+Math.min(b.length,s.length);if(sc>bs){bs=sc;best=f}});return bs>=52?best:null}


// ---------- クラウド（ログイン中だけ）：ゲスト本人とトレーナーが見られる ----------
// Firestore meals/{id} {uid,gname,coach,d,slot,t,tm,items,kcal,p,f,c,veg,memo,ph(小さな写真),hb,ha,g,s,sp,mood,ai, cm:[{tn,text,gift,t}], cmT}
const fbOk=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const FS=()=>firebase.firestore();
const isGuestLogin=()=>fbOk()&&AUTH.role!=='trainer';
const CL={rows:{},t:0,coach:''};// id -> doc
function thumbOf(dataUrl){return new Promise(ok=>{const im=new Image();im.onload=()=>{const sc=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',0.6))};im.onerror=()=>ok('');im.src=dataUrl})}
async function myCoach(m){if(CL.coach)return CL.coach;try{const d=await FS().doc('roles/'+AUTH.user.uid).get();if(d.exists&&d.data().coach)CL.coach=d.data().coach}catch(e){}if(!CL.coach)try{CL.coach=coachOf(m)||''}catch(e){}return CL.coach}
async function pushRec(m,r,ph){if(!isGuestLogin())return;try{const s=sumOf([r]);const o={uid:AUTH.user.uid,gname:m.name||'',coach:await myCoach(m),rich:isRich(m)?1:0,d:r.d,slot:r.slot,t:r.t,items:(r.items||[]).map(i=>({n:i.n,k:i.k,p:i.p,f:i.f,c:i.c,cat:i.cat||'',q:i.q})),kcal:Math.round(s.k),p:Math.round(s.p),f:Math.round(s.f),c:Math.round(s.c),veg:Math.round(s.veg*10)/10,memo:r.memo||''};
  ['tm','hb','ha','g','s','sp','mood','ai'].forEach(k=>{if(r[k]!=null)o[k]=r[k]});if(ph)o.ph=await thumbOf(ph);await FS().collection('meals').doc(r.id).set(o,{merge:true});if(window.kqLineEvent)kqLineEvent('meals/'+r.id);CL.rows[r.id]=Object.assign(CL.rows[r.id]||{},o)}catch(e){console.warn('meals',e)}}
async function pushGoals(m){if(!isGuestLogin())return;try{await FS().collection('mgoals').doc(AUTH.user.uid).set({g:m.mgoals||{},cus:m.mcustom||[],by:'本人',t:m.mgoalsT||Date.now(),uid:AUTH.user.uid})}catch(e){console.warn('mgoals',e)}}
async function pullGoals(m){try{const d=await FS().collection('mgoals').doc(AUTH.user.uid).get();if(!d.exists)return false;const x=d.data();if(!(x.t>(m.mgoalsT||0)))return false;
  m.mgoals=x.g||{};m.mcustom=x.cus||[];m.mgoalsBy=x.by||'';m.mgoalsT=x.t;delete m.mgoal;
  if(x.by&&x.by!=='本人'){const hero=pickHero(m,'g'+x.t);addMsg(m,{hero,st:'🤝',text:`${x.by}さんと一緒に、新しい食事の目標が決まったよ！ 食事ノートの「今日の目標」を見てね。`,xp:0});say(`🤝 ${x.by}さんが食事ノートの目標を決めました`)}save();return true}catch(e){console.warn('mgoals',e);return false}}
async function delRec(id){if(!isGuestLogin())return;try{await FS().collection('meals').doc(id).delete()}catch(e){console.warn(e)}delete CL.rows[id]}
// ゲスト：自分の記録を読みこむ（別の端末の記録も取りこむ・トレーナーのコメントとプレゼントを受けとる）
async function pullMine(force){if(!isGuestLogin())return;if(!force&&Date.now()-CL.t<120000)return;CL.t=Date.now();const m=me();if(!m)return;
  let rows=[];try{const q=await FS().collection('meals').where('uid','==',AUTH.user.uid).limit(400).get();q.forEach(d=>rows.push(Object.assign({id:d.id},d.data())))}catch(e){console.warn('meals',e);return}
  const gch=await pullGoals(m);
  NB(m);const have=new Set(m.mnote.map(r=>r.id));let added=0,gifts=[];m.mgot=m.mgot||[];
  rows.forEach(x=>{CL.rows[x.id]=x;if(x.ph)phCache[x.id]=phCache[x.id]||x.ph;
    if(!have.has(x.id)){const r={id:x.id,d:x.d,slot:x.slot,t:x.t,items:x.items||[],memo:x.memo||''};['tm','hb','ha','g','s','sp','mood','ai'].forEach(k=>{if(x[k]!=null)r[k]=x[k]});if(x.ph)r.ph=1;m.mnote.push(r);added++}
    (x.cm||[]).forEach(c=>{const key=x.id+'_'+c.t;if((c.gift||c.st)&&!m.mgot.includes(key)){m.mgot.push(key);gifts.push(c)}})});
  if(m.mgot.length>500)m.mgot.splice(0,m.mgot.length-500);
  gifts.forEach(c=>{try{window.logType='none'}catch(e){}if(c.st)gain(m,'grit',5,`${c.st} ${c.tn}さんから食事ノートにスタンプ`,{pb:1});const f=c.gift&&FOODS[c.gift];if(!f)return;try{giveFood(m,c.gift)}catch(e){}gain(m,'grit',10,`🎁 ${c.tn}さんから「${f.name}」のプレゼント（食事ノート）`,{pb:1})});
  if(added||gifts.length)save();if(gifts.length)say(`🎁 トレーナーからスタンプ・プレゼントが ${gifts.length}こ とどきました！`);
  if(added||gifts.length||gch||tab==='mnote'||tab==='hero')render()}
const unreadCm=m=>Object.values(CL.rows).filter(x=>(x.cm||[]).some(c=>c.t>(x.seen||0))).length;
async function markSeen(ids){if(!isGuestLogin())return;const t=Date.now();for(const id of ids){const x=CL.rows[id];if(!x||!(x.cm||[]).some(c=>c.t>(x.seen||0)))continue;x.seen=t;try{await FS().collection('meals').doc(id).update({seen:t})}catch(e){}}}
function cmHtml(id){const x=CL.rows[id];if(!x||!(x.cm||[]).length)return '';return cmList(x).replace('<div class="mncm">','<div class="mncm">'+((x.cm||[]).some(c=>c.t>(x.seen||0))?'<i class="mnnew">NEW</i>':''))}

// ---------- トレーナー（管理ページ）：ゲストの食事ノートを見て、コメント・プレゼントを送る ----------
const AD={rows:null,t:0,only:true,busy:0,open:{}};
const GIFTS=()=>{const ks=Object.keys(FOODS).filter(k=>{try{return FSUB(k)==='veg'||FSUB(k)==='fruit'||FSUB(k)==='mame'}catch(e){return false}});return ks.slice(0,60)};
const STAMPS=[['🌸','花マル'],['👍','いいね'],['🥦','お野菜えらい'],['😋','おいしそう'],['💪','ナイス'],['🌟','すばらしい']];
// コメント：担当トレーナー・サイト管理人・健康管理室。スタンプとプレゼント：トレーナー全員（MITSUさん 2026-11-23）
const canCm=(x,o)=>(o&&o.kango)||AUTH.owner||!x.coach||x.coach===TN();
function cmList(x){return (x.cm||[]).length?`<div class="mncm">${x.cm.map(c=>`<div>${c.st?`<span class="mnst">${E(c.st)}</span> `:''}<b>${c.kk?'🩺 健康管理室 ':'💬 '}${E(c.tn)}</b> <small>${new Date(c.t).getMonth()+1}/${new Date(c.t).getDate()}</small>${c.text?`<br>${E(c.text)}`:''}${c.st?` <small>${E((STAMPS.find(z=>z[0]===c.st)||['',''])[1])}スタンプ</small>`:''}${c.gift&&FOODS[c.gift]?`<span class="mngift">🎁 ${E(FOODS[c.gift].name)}</span>`:''}</div>`).join('')}</div>`:''}
function rowHtml(x,o){return `<div class="mnadr"><div class="mnrec">${x.ph?`<img class="ph" src="${x.ph}" alt="食事の写真">`:'<div class="noph">🍽</div>'}<div><b>${E(lbl(x.d))} ${E((SLOTS.find(z=>z[0]===x.slot)||['','',''])[1])}${x.tm?' '+E(x.tm):''}</b><ul>${(x.items||[]).map(i=>`<li>${E(i.n)}${i.q!==1?` <small>×${i.q}</small>`:''}</li>`).join('')}</ul>${x.memo?`<div class="meta">📝 ${E(x.memo)}</div>`:''}<div class="meta">${[x.rich&&`P${x.p} F${x.f} C${x.c}`,x.hb!=null&&`空腹${x.hb}%→満腹${x.ha}%`,x.g!=null&&`我慢度${x.g}%`,x.s!=null&&`満足度${x.s}%`,x.sp&&`速さ ${E(x.sp)}`,x.mood&&`気分 ${E(x.mood)}`].filter(Boolean).join('　')}</div></div><span class="k">${x.kcal||0}<small>kcal</small></span></div>
  ${cmList(x)}
  <div class="mnstp">${STAMPS.map(([e,l])=>`<button type="button" data-ast="${x.id}" data-sv="${e}" title="${l}">${e}<small>${l}</small></button>`).join('')}</div>
  <div class="mnadf">${canCm(x,o)?`<textarea class="mnin" rows="2" maxlength="300" data-adt="${x.id}" placeholder="${o&&o.kango?'健康管理室からのコメント（例：水分もしっかりとれていますね）':'コメント（例：お野菜たっぷりでいいですね！）'}"></textarea>`:`<div class="mnnote">💬 コメントは担当トレーナー（${E(x.coach)}）が書きます。スタンプとプレゼントはだれでも送れます。</div>`}
   <div class="mnrow"><select class="mnin" data-adgf="${x.id}"><option value="">🎁 プレゼントなし</option>${GIFTS().map(k=>`<option value="${k}">🎁 ${E(FOODS[k].name)}</option>`).join('')}</select><button type="button" class="mnbig g" data-ads="${x.id}" style="flex:0 0 auto">送る</button></div></div></div>`}
async function sendCm(x,c){c.tn=c.kk?(typeof KANGO!=='undefined'?KANGO:TN()):TN();c.t=Date.now();await FS().collection('meals').doc(x.id).update({cm:firebase.firestore.FieldValue.arrayUnion(c),cmT:c.t});(x.cm=x.cm||[]).push(c)}
function bindRows(box,rows,o,redraw){
  box.querySelectorAll('[data-ast]').forEach(b=>b.onclick=async()=>{const x=rows.find(r=>r.id===b.dataset.ast);if(!x)return;b.disabled=true;try{await sendCm(x,Object.assign({st:b.dataset.sv},o&&o.kango?{kk:1}:{}));say(`${b.dataset.sv} スタンプを送りました`);redraw()}catch(e){b.disabled=false;alert('送れませんでした：'+(e.code||e.message))}});
  box.querySelectorAll('[data-ads]').forEach(b=>b.onclick=async()=>{const id=b.dataset.ads,x=rows.find(r=>r.id===id);const ta=box.querySelector(`[data-adt="${id}"]`),t=ta?ta.value.trim():'',g=box.querySelector(`[data-adgf="${id}"]`).value;
    if(!t&&!g){say(ta?'コメントかプレゼントを入れてください':'プレゼントをえらんでください');return}const c={text:t};if(g)c.gift=g;if(o&&o.kango)c.kk=1;b.disabled=true;
    try{await sendCm(x,c);say('送りました！ ゲストの食事ノートに届きます');redraw()}catch(e){b.disabled=false;alert('送れませんでした：'+(e.code||e.message))}})}
async function adLoad(force){if(!fbOk()||AUTH.role!=='trainer')return;if(AD.busy||(!force&&AD.rows&&Date.now()-AD.t<90000))return;AD.busy=1;
  try{const q=await FS().collection('meals').where('t','>=',Date.now()-14*D).orderBy('t','desc').limit(200).get();AD.rows=[];q.forEach(d=>AD.rows.push(Object.assign({id:d.id},d.data())));AD.t=Date.now();AD.err=''}catch(e){AD.err=e.code||e.message;AD.rows=AD.rows||[]}AD.busy=0;adDraw()}
function adDraw(){const box=document.getElementById('mnadm');if(!box)return;const me0=TN();
  if(!fbOk()){box.innerHTML=`<div class="mnh">💖 カロリー美人（ゲストの食事ノート）</div><div class="mnnote">ログインすると、ゲストが記録した食事ノートが見られます。</div>`;return}
  if(AD.err&&/permission/i.test(AD.err)){box.innerHTML=`<div class="mnh">💖 カロリー美人（ゲストの食事ノート）</div><div class="mnnote">⚠ 読みこめませんでした［${E(AD.err)}］。Firestore のルール（meals）を貼りかえると使えるようになります。</div>`;return}
  const rows=(AD.rows||[]).filter(x=>!AD.only||x.coach===me0);const byG={};rows.forEach(x=>{(byG[x.uid]=byG[x.uid]||{n:x.gname,c:x.coach,a:[]}).a.push(x)});
  const nCm=r=>(r.cm||[]).length;
  box.innerHTML=`<div class="mnh">💖 カロリー美人（ゲストの食事ノート） <small>最近14日</small></div>
   <div class="mnseg"><button type="button" data-ado="1" class="${AD.only?'on':''}">⭐ 担当ゲスト</button><button type="button" data-ado="0" class="${AD.only?'':'on'}">👥 全員</button><button type="button" data-adr>🔄</button></div>
   ${AD.rows==null?'<div class="mnnote">読みこみ中…</div>':!rows.length?`<div class="mnnote">${AD.only?'担当ゲストの記録はまだありません。「👥 全員」でほかのゲストも見られます。':'記録はまだありません。'}（ゲストがログインして記録すると、ここに出ます）</div>`:''}
   ${Object.entries(byG).map(([uid,g])=>`<details class="mnadg" ${AD.open[uid]?'open':''} data-adg="${E(uid)}"><summary><b>${E(g.n||'ゲスト')}</b> <small>${g.a.length}件${g.a.some(x=>x.rich)?'・🥗食事セラピー':''}${g.c?'・担当 '+E(g.c):''}${g.a.some(x=>!nCm(x))?' <i class="mnnew">反応まだ '+g.a.filter(x=>!nCm(x)).length+'</i>':''}</small></summary>${gEdBox(uid,g.n,g.a.some(x=>x.rich))}${g.a.map(x=>rowHtml(x)).join('')}</details>`).join('')}
   <div class="mnadg"><div class="mnlab">🎯 記録がまだのゲストの目標を決める<div class="mnrow"><select class="mnin" data-adgsel><option value="">（ゲストをえらぶ）</option>${(AD.gs||[]).filter(x=>!byG[x.uid]).map(x=>`<option value="${E(x.uid)}">${E(x.name)}</option>`).join('')}</select></div></div>${AD.ged&&!byG[AD.ged]?gEdBox(AD.ged,((AD.gs||[]).find(x=>x.uid===AD.ged)||{}).name||'ゲスト',true):''}</div>
   <div class="mnnote">💬 コメントは担当トレーナー、🌸 スタンプと 🎁 プレゼントはトレーナーならだれでも送れます。ゲストには スタンプ1つ +5 EXP、プレゼント +10 EXP（パワー図鑑のカードも1枚）。</div>`;
  box.querySelectorAll('[data-ado]').forEach(b=>b.onclick=()=>{AD.only=b.dataset.ado==='1';adDraw()});
  box.querySelector('[data-adr]').onclick=()=>adLoad(1);
  box.querySelectorAll('details[data-adg]').forEach(d=>d.ontoggle=()=>{AD.open[d.dataset.adg]=d.open});
  bindRows(box,AD.rows||[],null,adDraw);bindGEd(box);
  const gsel=box.querySelector('[data-adgsel]');if(gsel){if(!AD.gs){AD.gs=[];FS().collection('stats').limit(400).get().then(q=>{q.forEach(d=>{const x=d.data();if(x&&x.name)AD.gs.push({uid:d.id,name:x.name})});AD.gs.sort((a,b)=>a.name.localeCompare(b.name,'ja'));adDraw()}).catch(()=>{})}gsel.value=AD.ged&&!byG[AD.ged]?AD.ged:'';gsel.onchange=()=>{if(gsel.value)openGEd(gsel.value)}}}
function gEdBox(uid,name,rich){if(AD.ged!==uid)return `<button type="button" class="mnadd" data-adgoal="${E(uid)}">🎯 ${E(name||'ゲスト')}さんの目標を一緒に決める</button>`;
  const d=AD.gdoc;if(d===undefined)return '<div class="mnnote">目標を読みこみ中…</div>';
  return `<div class="mnged"><div class="mnh">🎯 ${E(name||'ゲスト')}さんの食事の目標 ${d&&d.by?`<small>最後に決めた人：${E(d.by)}</small>`:''}</div>${goalEd((d&&d.g)||GDEF(rich),(d&&d.cus)||[],rich,'ad')}
   <div class="mnrow"><button type="button" class="mnbig g" data-adgsave="${E(uid)}">この目標を ${E(name||'ゲスト')}さんに届ける</button><button type="button" class="mnbig" style="background:#b0a890;box-shadow:none;flex:0 0 auto" data-adgx>閉じる</button></div>
   <div class="mnnote">ゲストと話しながら決めてください。保存すると、ゲストが次にアプリを開いたときに目標が切りかわり、お便りでお知らせします。食事セラピー以外のゲストには、水分・たんぱく質・脂質の目標は出ません。</div></div>`}
async function openGEd(uid){AD.ged=uid;AD.gdoc=undefined;AD.open[uid]=true;adDraw();try{const d=await FS().collection('mgoals').doc(uid).get();AD.gdoc=d.exists?d.data():null}catch(e){AD.gdoc=null;say('目標を読みこめませんでした：'+(e.code||e.message))}adDraw()}
function bindGEd(box){box.querySelectorAll('[data-adgoal]').forEach(b=>b.onclick=()=>openGEd(b.dataset.adgoal));
  const ed=box.querySelector('[data-ged="ad"]');if(ed)bindEd(ed);const x=box.querySelector('[data-adgx]');if(x)x.onclick=()=>{AD.ged=null;adDraw()};
  const sv=box.querySelector('[data-adgsave]');if(sv)sv.onclick=async()=>{const o=readEd(box.querySelector('[data-ged="ad"]')),uid=sv.dataset.adgsave;sv.disabled=true;
    try{const doc={g:o.g,cus:o.cus,by:TN(),t:Date.now(),uid};await FS().collection('mgoals').doc(uid).set(doc);AD.gdoc=doc;say('🎯 目標を届けました');AD.ged=null;adDraw()}catch(e){sv.disabled=false;alert('保存できませんでした：'+(e.code||e.message)+'\nFirestore のルール（mgoals）の貼りかえが必要かもしれません')}}}
// 健康管理室（團野有花さん）：えらんだゲストの食事ノート
async function kenkoBox(host,m){if(!host||!m)return;const el=document.createElement('div');el.className='mnc mnkk';host.appendChild(el);
  if(!m.uid){el.innerHTML=`<div class="mnh">📓 食事ノート</div><div class="mnnote">アプリにログインしているゲストの食事ノートが、ここに出ます。</div>`;return}
  el.innerHTML='<div class="mnh">📓 食事ノート</div><div class="mnnote">読みこみ中…</div>';let rows=[];
  try{const q=await FS().collection('meals').where('uid','==',m.uid).limit(300).get();q.forEach(d=>rows.push(Object.assign({id:d.id},d.data())))}catch(e){el.innerHTML=`<div class="mnh">📓 食事ノート</div><div class="mnnote">読みこめませんでした［${E(e.code||e.message)}］</div>`;return}
  rows=rows.filter(x=>x.t>=Date.now()-30*D).sort((a,b)=>b.t-a.t);
  const draw2=()=>{const days={};rows.forEach(x=>{(days[x.d]=days[x.d]||[]).push(x)});
    el.innerHTML=`<div class="mnh">📓 食事ノート <small>${E(m.name)}さん・最近30日 ${rows.length}件</small></div>${rows.length?Object.keys(days).sort().reverse().slice(0,10).map(d=>{const a=days[d],k=a.reduce((t,x)=>t+(x.kcal||0),0);return `<details class="mnadg"><summary><b>${E(lbl(d))}</b> <small>${a.length}回・${k} kcal</small></summary>${a.map(x=>rowHtml(x,{kango:true})).join('')}</details>`}).join(''):'<div class="mnnote">まだ記録はありません。</div>'}`;
    bindRows(el,rows,{kango:true},draw2)};draw2()}
window.KQ_MEAL_KENKO=kenkoBox;
function adminPanel(){if(!ADMIN||tab!=='guild')return;const v=document.getElementById('view');if(!v||document.getElementById('mnadm'))return;const s=document.createElement('section');s.id='mnadm';s.className='mnc mnadm';
  const at=document.getElementById('trmsg')||document.getElementById('yoy');if(at&&at.parentNode===v)at.after(s);else v.insertBefore(s,v.firstChild);adDraw();adLoad()}

// ---------- 🤖 AI判定（Firebase AI Logic ＋ Gemini 無料枠） ----------
// MITSUさんが Firebase コンソールで「AI Logic」を有効にすると動く。ログイン中だけ・1人1日20回まで。
const AIV='12.19.0',AIM=['gemini-2.5-flash','gemini-flash-latest','gemini-2.0-flash'];let AIX=null;
async function aiModel(){if(AIX)return AIX;const [A,B]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-ai.js`)]);
  let cfg=null;try{cfg=firebase.app().options}catch(e){}if(!cfg)cfg=await fetch('/__/firebase/init.json').then(r=>r.json());
  const app=(A.getApps().find(a=>a.name==='kqai'))||A.initializeApp(cfg,'kqai');const ai=B.getAI(app,{backend:new B.GoogleAIBackend()});AIX={B,ai,i:0};return AIX}
const AIP=`この写真の食事に写っている料理・食品をすべて見つけて、日本語の料理名と、写っている量でのカロリー(kcal)・たんぱく質p(g)・脂質f(g)・炭水化物c(g)の目安を出してください。
食品の分類catは shu(主食) main(肉・魚・卵・大豆のおかず) veg(野菜・海藻・きのこ) soup(汁物) set(定食・丼) fruit milk snack drink から1つ。
食べ物が写っていなければ空の配列。JSONの配列だけを返す：[{"n":"料理名","k":数値,"p":数値,"f":数値,"c":数値,"cat":"veg"}]`;
if(!window.KQ_MEAL_AI)window.KQ_MEAL_AI=async function(dataUrl){
  if(!fbOk())throw new Error('login');if(!isRich(me()))throw new Error('notmeal');/* v224 カロリー判定は食事セラピーのゲストだけ */const key='kq-ai-'+dk(Date.now());let n=0;try{n=+localStorage.getItem(key)||0}catch(e){}if(n>=20){say('🤖 AI判定は1日20回までです');throw new Error('limit')}
  if(window.KQ_AICAP&&!(await KQ_AICAP.take('photo'))){try{render()}catch(e){}throw new Error('cap')}/* v223 ジム全体の月の上限 */
  const X=await aiModel();const b64=dataUrl.split(',')[1];let last=null;
  for(let i=X.i;i<AIM.length;i++){try{const mdl=X.B.getGenerativeModel(X.ai,{model:AIM[i],generationConfig:Object.assign({responseMimeType:'application/json',temperature:0.2},/2\.5/.test(AIM[i])?{thinkingConfig:{thinkingBudget:0}}:{})});
    const r=await mdl.generateContent([AIP,{inlineData:{data:b64,mimeType:'image/jpeg'}}]);X.i=i;try{localStorage.setItem(key,String(n+1))}catch(e){}
    const t=r.response.text().replace(/^```(json)?|```$/g,'').trim();const a=JSON.parse(t);return Array.isArray(a)?a.slice(0,12):[]}catch(e){last=e;if(!/not.?found|404|unsupported|is not supported/i.test(String(e&&e.message)))break}}
  console.warn('AI',last);const msg=String(last&&(last.code||last.message)||'');if(/api-not-enabled|PERMISSION|403|not been used|disabled/i.test(msg))say('🤖 AIの準備がまだです（管理人の設定待ち）。リストからえらんでください');throw last||new Error('ai')};


// ---------- 🎉 お祝い・お野菜十勇士からのお便り（アプリの中の通知） ----------
const HN=k=>(HEROES.find(h=>h.key===k)||HEROES[0]);
const pickHero=(m,seed)=>{if(m.buddy&&HEROES.some(h=>h.key===m.buddy))return m.buddy;let h=0;String(seed).split('').forEach(c=>h=(h*31+c.charCodeAt(0))>>>0);return HEROES[h%HEROES.length].key};
const CHEER={
 kcal:['目標カロリーの中でおさまったよ！ からだが「ありがとう」って言ってる！','カロリー目標クリア！ ちょうどいい量を知っているって、いちばんの強さだよ！','きょうは目標カロリー以内！ この調子で、明日もいっしょにいこう！'],
 veg:['お野菜たっぷり！ ぼくたち十勇士もうれしいよ！','野菜の目標クリア！ 畑のみんなが拍手してるよ！'],
 hin:['いろんな食べものを食べたね！ 品目が多いのは、からだの味方がふえるってこと！','品目クリア！ カラフルな一日だったね！'],
 san:['朝・昼・夜、ちゃんと記録できたね！ 見つづけることが、心の筋肉になるよ！','3食の記録、おつかれさま！ つづけるきみはカッコいい！'],
 w:['お水もしっかり！ からだのすみずみまで、うるおってるよ！'],
 p:['たんぱく質の目標クリア！ 筋肉がよろこんでるよ！'],
 all:['ぜんぶクリア！！ きょうのきみは、ミドリ村の英雄だ！','パーフェクト！ 十勇士みんなでお祝いだ！'],
 yday:['きのうはカロリー目標クリア！ ごほうびを届けにきたよ！','きのうはちょうどいい量で食べられたね！ ごほうびのEXPだよ！'],
 ydone:['きのうも食事ノートをつけたね！ 毎日の記録、ほんとうにえらい！','きのうも記録できたね！ つづけることが、いちばんの力だよ！'],
 over:['ちょっと多めの日もあるよね。だいじょうぶ、明日また整えよう！','食べたいものを楽しめたなら、それもOK！ 次のごはんで調整しよう！'],
 under:['目標まであと{n}kcal。いい感じのペースだよ！'],
 week:['今週の目標クリア！ 毎日のつみかさねが実ったね！','今週の目標、達成！ きみの「つづける力」はホンモノだ！']};
const pick=(a,seed)=>{let h=0;String(seed).split('').forEach(c=>h=(h*33+c.charCodeAt(0))>>>0);return a[h%a.length]};
function addMsg(m,o){m.mmsg=m.mmsg||[];o.t=Date.now();m.mmsg.unshift(o);if(m.mmsg.length>40)m.mmsg.length=40}
function celebrate(m,o){// o:{hero,st,title,text,xp}
  let d=document.getElementById('mncel');if(!d){d=document.createElement('div');d.id='mncel';document.body.appendChild(d)}const h=HN(o.hero);
  d.innerHTML=`<div class="mncelb" role="dialog" aria-label="お祝い"><div class="mncels">${E(o.st||'🎉')}</div><div class="mncelt">${E(o.title)}</div><div class="mncelh"><canvas data-hero="${h.key}" width="64" height="64"></canvas><div class="mncelm"><b>${E(h.name)}より</b>${E(o.text)}</div></div>${o.xp?`<div class="mncelx">+${o.xp} EXP</div>`:''}<button type="button" class="mnbig g" data-celok>やったね！</button></div>`;
  d.hidden=false;d.querySelector('[data-celok]').onclick=()=>{d.hidden=true};d.onclick=e=>{if(e.target===d)d.hidden=true}}
// 毎日はじめて開いたとき：きのうの食事ノートのごほうび
function dailyLetter(m){if(!m||m.tr&&!ADMIN)return;const t=dk(now0());if(m.mlet===t)return;const y=addDay(t,-1),rs=dayRec(m,y);m.mlet=t;
  if(!rs.length){save();return}
  const g=GL(m),s=sumOf(rs),sl=new Set(rs.map(r=>r.slot)),three=['asa','hiru','yoru'].every(x=>sl.has(x)),ok=g.kcal&&three&&s.k<=g.kcal&&s.k>=g.kcal*0.6;
  const hero=pickHero(m,y),xp=ok?20:5,text=pick(ok?CHEER.yday:CHEER.ydone,y+m.id);
  try{window.logType='none'}catch(e){}gain(m,'end',xp,ok?`🌸 食事ノート：きのうはカロリー目標クリアのごほうび`:`📓 食事ノート：きのうも記録したごほうび`);
  addMsg(m,{hero,st:ok?'🌸':'👍',text,xp});save();setTimeout(()=>celebrate(m,{hero,st:ok?'🌸':'👍',title:ok?'きのうはカロリー目標クリア！':'きのうも記録できました！',text,xp}),600)}
function msgsCard(m){const L=(m.mmsg||[]).slice(0,8);if(!L.length)return '';return `<div class="mnc"><div class="mnh">📬 十勇士からのお便り</div>${L.map(x=>{const h=HN(x.hero);const d=new Date(x.t);return `<div class="mnmsg"><canvas data-hero="${h.key}" width="40" height="40"></canvas><div><b>${E(x.st||'')} ${E(h.name)}</b> <small>${d.getMonth()+1}/${d.getDate()}${x.xp?' ・ +'+x.xp+'EXP':''}</small><br>${E(x.text)}</div></div>`}).join('')}</div>`}

// ---------- 画面 ----------
const CSS=`
.mn{display:grid;gap:12px}.mn h2{margin:4px 0 0;font-size:20px;color:#33501a}.mn h2 small{font-size:12px;color:#7a8460;font-weight:700;margin-left:6px}
.mn.rich h2{color:#7a3e00}.mnbadge{display:inline-block;background:linear-gradient(90deg,#ffcf20,#f39a1e);color:#5a2a00;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:900;margin-left:6px;vertical-align:middle}
.mnc{background:#fff;border:3px solid #dcebaa;border-radius:16px;padding:10px 12px;display:grid;gap:8px}.mn.rich .mnc{border-color:#f6d27a}
.mnh{font-weight:900;color:#33501a;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}.mn.rich .mnh{color:#7a3e00}
.mnday{display:flex;align-items:center;justify-content:space-between;gap:6px}.mnday b{font-size:17px}.mnday button{border:2px solid #dcebaa;background:#f3f9dc;border-radius:10px;padding:6px 12px;font:inherit;font-weight:900;cursor:pointer}
.mnday button:disabled{opacity:.35}
.mntot{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.mntot b{font-size:30px;color:#e8452c;line-height:1}.mntot span{color:#7a8460;font-size:13px}
.mnbar{height:12px;border-radius:12px;background:#eef4d6;overflow:hidden;position:relative}.mnbar i{display:block;height:100%;background:linear-gradient(90deg,#9ccc3c,#f39a1e)}.mnbar i.over{background:linear-gradient(90deg,#f39a1e,#e8452c)}
.mnpfc{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;font-size:12px}.mnpfc div{background:#fff8e6;border-radius:10px;padding:6px 2px;display:grid}.mnpfc b{font-size:17px}
.mnpfc .p b{color:#e8452c}.mnpfc .f b{color:#c99a00}.mnpfc .c b{color:#4f7d2a}
.mnpb{display:flex;height:14px;border-radius:8px;overflow:hidden}.mnpb i{display:block;height:100%}
.mnmini{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;font-size:11.5px}.mnmini div{background:#f3f9dc;border-radius:10px;padding:6px 2px;display:grid;gap:2px}.mnmini b{font-size:16px;color:#33501a}
.mnslot{border-top:2px dashed #e6eecb;padding-top:8px;display:grid;gap:6px}.mnslot:first-child{border-top:0;padding-top:0}
.mnsh{display:flex;justify-content:space-between;align-items:center;font-weight:900}.mnsh small{color:#7a8460;font-weight:700}
.mnrec{display:grid;grid-template-columns:64px 1fr auto;gap:8px;align-items:start;background:#fbfdf2;border-radius:12px;padding:6px}
.mnrec .ph{width:64px;height:64px;border-radius:10px;object-fit:cover;background:#eef4d6;display:block}.mnrec .noph{width:64px;height:64px;border-radius:10px;background:#eef4d6;display:grid;place-items:center;font-size:26px}
.mnrec ul{margin:0;padding:0;list-style:none;font-size:13px;line-height:1.5}.mnrec li small{color:#7a8460}.mnrec .k{font-weight:900;color:#e8452c;white-space:nowrap}
.mnrec .meta{font-size:11.5px;color:#7a8460;line-height:1.5}.mnx{border:0;background:none;color:#b0a890;font-size:15px;cursor:pointer;padding:0 2px}
.mnadd{border:2px dashed #9ccc3c;background:#fbfdf2;border-radius:12px;padding:8px;font:inherit;font-weight:900;color:#4f7d2a;cursor:pointer}.mn.rich .mnadd{border-color:#f39a1e;color:#b5651d;background:#fffaf0}
.mnbig{border:0;border-radius:14px;padding:12px;font:inherit;font-size:16px;font-weight:900;color:#fff;background:#e8452c;cursor:pointer;box-shadow:0 3px 0 #a8321e}.mnbig.g{background:#4f7d2a;box-shadow:0 3px 0 #2e4d18}.mnbig.ai{background:#7a3e9b;box-shadow:0 3px 0 #4f2266}
.mnbig:disabled{opacity:.5}
.mnrow{display:flex;gap:6px;flex-wrap:wrap}.mnrow>*{flex:1 1 140px}
.mnprev{width:100%;max-height:260px;object-fit:contain;border-radius:12px;background:#f3f3ee}
.mnchips{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px}.mnchips button{flex:0 0 auto;border:2px solid #dcebaa;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}.mnchips .on{background:#4f7d2a;color:#fff;border-color:#4f7d2a}
.mnfl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:5px;max-height:260px;overflow:auto}.mnfl button{text-align:left;border:2px solid #eef4d6;background:#fff;border-radius:10px;padding:5px 8px;font:inherit;font-size:12.5px;cursor:pointer;display:grid}.mnfl small{color:#7a8460}
.mnsel{display:grid;gap:5px}.mnsel div{display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;background:#fffaf0;border-radius:10px;padding:5px 8px;font-size:13px}.mnsel select{font:inherit;font-size:13px;border:2px solid #f6d27a;border-radius:8px;padding:3px}
.mnin{width:100%;box-sizing:border-box;border:2px solid #dcebaa;border-radius:10px;padding:8px;font:inherit;font-size:15px}
.mnlab{display:grid;gap:3px;font-size:12.5px;font-weight:800;color:#55603a}
.mnrg{display:grid;grid-template-columns:7em 1fr 3.2em;gap:6px;align-items:center;font-size:12.5px;font-weight:800}.mnrg b{text-align:right;color:#b5651d}
.mnseg{display:flex;gap:4px;flex-wrap:wrap}.mnseg button{flex:1;border:2px solid #f6d27a;background:#fff;border-radius:10px;padding:5px 4px;font:inherit;font-size:13px;cursor:pointer}.mnseg .on{background:#f39a1e;color:#fff;border-color:#f39a1e;font-weight:900}
.mnnote{font-size:11.5px;color:#7a8460;line-height:1.6;background:#f7f7f0;border-radius:10px;padding:6px 8px}
.mnchart{width:100%;height:auto;display:block}
.mncnt{display:flex;align-items:center;gap:8px;justify-content:space-between}.mncnt button{width:36px;height:36px;border-radius:50%;border:2px solid #9ccc3c;background:#fff;font-size:18px;font-weight:900;cursor:pointer}.mncnt b{font-size:22px}
.mnentry{display:flex;align-items:center;gap:10px;width:100%;border:3px solid #9ccc3c;background:linear-gradient(90deg,#fbfdf2,#eef8d6);border-radius:16px;padding:10px 12px;font:inherit;cursor:pointer;text-align:left;margin:10px 0}
.mnentry.rich{border-color:#f39a1e;background:linear-gradient(90deg,#fffaf0,#fff0c8)}.mnentry b{font-size:16px;display:block;color:#33501a}.mnentry.rich b{color:#7a3e00}.mnentry small{color:#7a8460;font-size:12px}.mnentry .ic{font-size:30px}
.mnfast{display:flex;align-items:center;gap:10px}.mnfast b{font-size:24px;color:#7a3e9b}
.mngl{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;font-size:13px}.mngl>span{font-size:20px}.mngl small{color:#7a8460}.mngl em{font-style:normal;font-weight:900;font-size:12px;color:#b5651d;white-space:nowrap}.mngl.ok em{color:#4f7d2a}.mngl.ok b{color:#4f7d2a}.mngl .mnbar{height:8px;margin:3px 0}
.mngs summary{cursor:pointer;font-weight:800;font-size:13px;color:#55603a}.mngsb{display:grid;gap:6px;margin-top:6px}
.mncm{display:grid;gap:4px;margin-top:5px}.mncm>div{background:#eaf6ff;border-radius:10px;padding:5px 8px;font-size:12.5px;line-height:1.5}.mncm b{color:#2f6f9b}.mngift{display:block;color:#b5651d;font-weight:900}
.mnnew{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 6px;font-size:10.5px;font-weight:900}
.mnadm{margin:0 0 12px}.mnadg{border:2px solid #dcebaa;border-radius:12px;padding:6px 8px}.mnadg summary{cursor:pointer}.mnadr{border-top:1px dashed #dcebaa;padding-top:6px;margin-top:6px;display:grid;gap:4px}.mnadf{display:grid;gap:4px}
.mnstp{display:flex;gap:4px;flex-wrap:wrap}.mnstp button{border:2px solid #f6d27a;background:#fffaf0;border-radius:10px;padding:3px 6px;font:inherit;font-size:18px;cursor:pointer;display:grid;justify-items:center;line-height:1.1}.mnstp small{font-size:9.5px;color:#7a8460}.mnst{font-size:18px}
.mnkk{margin-top:10px;border-color:#b8a8e0}
#mncel{position:fixed;inset:0;background:rgba(30,40,10,.55);display:grid;place-items:center;z-index:9999;padding:16px}#mncel[hidden]{display:none}
.mncelb{background:#fffdf2;border:4px solid #ffcf20;border-radius:22px;padding:16px;max-width:340px;width:100%;display:grid;gap:10px;text-align:center;animation:mnpop .35s ease-out}
@keyframes mnpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
.mncels{font-size:64px;line-height:1;animation:mnspin 1s ease-out}@keyframes mnspin{from{transform:rotate(-30deg) scale(.3)}to{transform:none}}
.mncelt{font-size:19px;font-weight:900;color:#7a3e00}.mncelh{display:flex;gap:8px;align-items:center;text-align:left;background:#f3f9dc;border-radius:14px;padding:8px}.mncelh canvas{width:64px;height:64px;image-rendering:pixelated;flex:0 0 auto}
.mncelm{font-size:13.5px;line-height:1.55}.mncelm b{display:block;color:#33501a}.mncelx{font-size:26px;font-weight:900;color:#e8452c}
.mnmsg{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.5;border-bottom:1px dashed #e6eecb;padding-bottom:5px}.mnmsg canvas{width:40px;height:40px;image-rendering:pixelated;flex:0 0 auto}.mnmsg small{color:#7a8460}
.mnchk{display:flex!important;flex-direction:row!important;justify-content:flex-start!important;text-align:left!important;gap:6px;align-items:center;font-size:13px;font-weight:800;color:#55603a}.mnchk input{width:20px;height:20px;flex:0 0 auto;margin:0}
.mncr>.mnrow{flex-wrap:nowrap}.mncr>.mnrow .mnx{flex:0 0 auto}.mncr .mng4{display:grid;grid-template-columns:1fr 1fr 1.4fr 1fr;gap:4px}.mncr .mng4 .mnin{padding:5px;font-size:13px}.mncr .mng4 .mnlab{min-width:0}
.mncus{display:grid;gap:6px}.mncr{border:2px solid #f6d27a;border-radius:12px;padding:6px;display:grid;gap:4px;background:#fffaf0}.mncr .mnlab{font-size:11px}
.mndone{margin-top:4px;border:2px solid #9ccc3c;background:#fff;border-radius:999px;padding:3px 12px;font:inherit;font-weight:900;font-size:12.5px;cursor:pointer;color:#4f7d2a}.mndone.on{background:#4f7d2a;color:#fff}
.mncnt.sm{justify-content:flex-start;gap:10px;margin-top:3px}.mncnt.sm button{width:30px;height:30px;font-size:15px}.mncnt.sm b{font-size:15px}
.mnby{font-size:12px;font-weight:800;color:#2f6f9b;background:#eaf6ff;border-radius:10px;padding:4px 8px}
.mnged{border:2px solid #9ccc3c;border-radius:12px;padding:8px;margin:6px 0;display:grid;gap:6px;background:#fbfdf2}
.mnwk{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;text-align:center;font-size:11px}.mnwk span{border-radius:8px;padding:4px 0;background:#eef4d6}.mnwk .on{background:#4f7d2a;color:#fff;font-weight:900}
`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}

function header(m,rich){if(!rich)return `<h2>📷 食事日記<small>写真でつけるごはんの日記・</small><small>${E(m.name)}</small></h2>`;return `<h2>💖 カロリー美人${rich?'<span class="mnbadge">PREMIUM</span>':''}<small>${rich?'食事セラピーの食事ノート':'食事ノート'}・</small><small>${E(m.name)}</small></h2>`}
function dayNav(k){const t=dk(now0());return `<div class="mnc"><div class="mnday"><button type="button" data-mnd="-1">‹ 前の日</button><b>${lbl(k)}${k===t?' 今日':''}</b><button type="button" data-mnd="1" ${k>=t?'disabled':''}>次の日 ›</button></div></div>`}
function kcalCard(m,k,rich){const rs=dayRec(m,k),s=sumOf(rs),goal=GL(m).kcal||0;
  if(!rich)return `<div class="mnc"><div class="mnh">🍽 この日のごはん</div><div class="mnmini"><div>🍽 回数<b>${rs.length}</b>回</div><div>🥦 野菜<b>${Math.round(s.veg*10)/10}</b>皿</div><div>📷 写真<b>${rs.filter(r=>r.ph).length}</b>枚</div><div>🔥 連続<b>${streak(m)}</b>日</div></div></div>`;
  const pct=goal?Math.min(100,s.k/goal*100):0;
  let h=`<div class="mnc"><div class="mnh">🍽 この日のカロリー<small>${goal?'🎯 目標 '+goal+' kcal':''}</small></div>
   <div class="mntot"><b>${Math.round(s.k)}</b><span>kcal</span>${goal?`<span>／ 目標 ${goal} kcal（${s.k<=goal?'あと '+Math.round(goal-s.k):Math.round(s.k-goal)+' オーバー'}）</span>`:''}</div>
   ${goal?`<div class="mnbar"><i class="${s.k>goal?'over':''}" style="width:${pct}%"></i></div>`:''}`;
  if(rich){const tot=s.p*4+s.f*9+s.c*4||1,pp=s.p*4/tot*100,fp=s.f*9/tot*100,cp=s.c*4/tot*100,dd=DY(m,k);
    h+=`<div class="mnpfc"><div class="p"><span>たんぱく質</span><b>${Math.round(s.p)}g</b><small>${Math.round(pp)}%</small></div><div class="f"><span>脂質</span><b>${Math.round(s.f)}g</b><small>${Math.round(fp)}%</small></div><div class="c"><span>炭水化物</span><b>${Math.round(s.c)}g</b><small>${Math.round(cp)}%</small></div></div>
    <div class="mnpb" aria-label="PFCバランス"><i style="width:${pp}%;background:#e8452c"></i><i style="width:${fp}%;background:#ffcf20"></i><i style="width:${cp}%;background:#9ccc3c"></i></div>
    <div class="mnnote">PFCバランスの目安：たんぱく質 13〜20%・脂質 20〜30%・炭水化物 50〜65%（厚生労働省「日本人の食事摂取基準」）。数字は1人前の目安からの計算です。</div>
    <div class="mnmini"><div>🥦 野菜<b>${Math.round(s.veg*10)/10}</b>皿</div><div>💧 水分<b>${dd.w||0}</b>杯</div><div>⚖ 体重<b>${dd.kg?dd.kg:'—'}</b>kg</div><div>🍽 回数<b>${rs.length}</b>回</div></div>`}
  else h+=`<div class="mnmini"><div>🍽 回数<b>${rs.length}</b>回</div><div>🥦 野菜<b>${Math.round(s.veg*10)/10}</b>皿</div><div>📷 写真<b>${rs.filter(r=>r.ph).length}</b>枚</div><div>🔥 連続<b>${streak(m)}</b>日</div></div>`;
  return h+`</div>`}
function streak(m){let n=0,k=dk(now0());const has=new Set(NB(m).mnote.map(r=>r.d));if(!has.has(k))k=addDay(k,-1);while(has.has(k)){n++;k=addDay(k,-1)}return n}
function recHtml(r,rich){if(rich===undefined)rich=true;const s=sumOf([r]);const meta=[r.tm&&`🕒${E(r.tm)}`,r.hb!=null&&`空腹${r.hb}%→満腹${r.ha}%`,r.sp&&`食べる速さ：${E(r.sp)}`,r.mood&&`気分 ${E(r.mood)}`,r.g!=null&&`我慢度${r.g}%`,r.s!=null&&`満足度${r.s}%`,r.ai&&'🤖AI判定'].filter(Boolean).join('　');
  return `<div class="mnrec">${r.ph?`<img class="ph" data-ph="${r.id}" alt="食事の写真">`:'<div class="noph">🍽</div>'}<div><ul>${(r.items||[]).map(i=>`<li>${E(i.n)}${i.q!==1?` <small>×${i.q}</small>`:''} ${rich?` <small>${Math.round(i.k*i.q)}kcal</small>`:''}</li>`).join('')||'<li><small>（料理の記録なし）</small></li>'}</ul>${r.memo?`<div class="meta">📝 ${E(r.memo)}</div>`:''}${meta?`<div class="meta">${meta}</div>`:''}${cmHtml(r.id)}</div><div style="display:grid;gap:4px;justify-items:end">${rich?`<span class="k">${Math.round(s.k)}<small>kcal</small></span>`:''}<button type="button" class="mnx" data-mndel="${r.id}" aria-label="消す">✕</button></div></div>`}
function slotsCard(m,k,rich){const rs=dayRec(m,k);
  return `<div class="mnc">${SLOTS.map(([sk,sl,si])=>{const a=rs.filter(r=>r.slot===sk),s=sumOf(a);return `<div class="mnslot"><div class="mnsh"><span>${si} ${sl}</span><small>${rich&&a.length?Math.round(s.k)+' kcal':''}</small></div>${a.map(r=>recHtml(r,rich)).join('')}<button type="button" class="mnadd" data-mnadd="${sk}">＋ ${sl}を記録する（📷写真もOK）</button></div>`}).join('')}</div>`}
function weekSvg(m,k,rich){const goal=GL(m).kcal||0,ks=[...Array(7)].map((_,i)=>addDay(k,i-6)),v=ks.map(x=>sumOf(dayRec(m,x)).k),mx=Math.max(goal,...v,800)*1.1,W=320,H=150,bw=W/7;
  let s=`<svg class="mnchart" viewBox="0 0 ${W} ${H+22}" role="img" aria-label="7日間のカロリー">`;
  v.forEach((x,i)=>{const h=x/mx*H;s+=`<rect x="${i*bw+8}" y="${H-h}" width="${bw-16}" height="${h}" rx="5" fill="${goal&&x>goal?'#f39a1e':'#9ccc3c'}"/>${x?`<text x="${i*bw+bw/2}" y="${H-h-3}" font-size="10" text-anchor="middle" fill="#55603a">${Math.round(x)}</text>`:''}<text x="${i*bw+bw/2}" y="${H+15}" font-size="10.5" text-anchor="middle" fill="${ks[i]===k?'#e8452c':'#7a8460'}" font-weight="${ks[i]===k?900:400}">${dOf(ks[i]).getMonth()+1}/${dOf(ks[i]).getDate()}</text>`});
  if(goal){const y=H-goal/mx*H;s+=`<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#e8452c" stroke-dasharray="5 4" stroke-width="1.5"/><text x="${W-2}" y="${y-3}" font-size="10" text-anchor="end" fill="#e8452c">目標${goal}</text>`}
  s+='</svg>';
  let extra='';if(rich){const kg=ks.map(x=>+(DY(m,x).kg||0));const kv=kg.filter(Boolean);if(kv.length>=2){const a=Math.min(...kv)-0.5,b=Math.max(...kv)+0.5;const pts=kg.map((x,i)=>x?`${i*bw+bw/2},${70-(x-a)/(b-a)*60}`:null).filter(Boolean).join(' ');extra=`<div class="mnh" style="margin-top:4px">⚖ 体重の流れ</div><svg class="mnchart" viewBox="0 0 ${W} 80"><polyline points="${pts}" fill="none" stroke="#7a3e9b" stroke-width="2.5"/>${kg.map((x,i)=>x?`<circle cx="${i*bw+bw/2}" cy="${70-(x-a)/(b-a)*60}" r="3.5" fill="#7a3e9b"/><text x="${i*bw+bw/2}" y="${70-(x-a)/(b-a)*60-6}" font-size="10" text-anchor="middle" fill="#7a3e9b">${x}</text>`:'').join('')}</svg>`}}
  return `<div class="mnc"><div class="mnh">📈 7日間のカロリー</div>${s}${extra}</div>`}
function fastHours(m,k){// 前の日の最後の食事 → この日の最初の食事
  const prev=dayRec(m,addDay(k,-1)).filter(r=>r.tm&&r.slot!=='kan'||r.tm),cur=dayRec(m,k).filter(r=>r.tm);if(!prev.length||!cur.length)return null;
  const last=prev[prev.length-1].tm,first=cur[0].tm;const [a,b]=last.split(':').map(Number),[c,d]=first.split(':').map(Number);return Math.round(((24*60-(a*60+b))+(c*60+d))/6)/10}
function richCards(m,k){const dd=DY(m,k),fh=fastHours(m,k);
  return `<div class="mnc"><div class="mnh">💧 水分（コップ1杯＝約200ml）</div><div class="mncnt"><button type="button" data-mnw="-1">−</button><b>${dd.w||0} 杯</b><button type="button" data-mnw="1">＋</button></div><div class="mnnote">お茶・お水・白湯など。目安は1日 6〜8杯。</div></div>
  <div class="mnc"><div class="mnh">🌙 食べない時間（前の日の最後の食事 → この日の最初の食事）</div>${fh==null?`<div class="mnnote">食べた時刻を入れて2日続けて記録すると、自動で計算します。</div>`:`<div class="mnfast"><b>${fh} 時間</b><span>${fh>=16?'🌟 16時間クリア！':fh>=12?'👍 12時間以上あいています':'ゆっくり伸ばしていきましょう'}</span></div>`}</div>
  <div class="mnc"><div class="mnh">⚖ 体重（任意）</div><div class="mnrow"><input class="mnin" id="mnkg" type="number" step="0.1" inputmode="decimal" placeholder="例：58.4" value="${dd.kg||''}"><button type="button" class="mnbig g" data-mnkg>記録</button></div></div>
  <div class="mnc"><div class="mnh">✍ 今日のふりかえり</div><textarea class="mnin" id="mnrv" rows="3" maxlength="400" placeholder="うまくいったこと、むずかしかったこと、明日やってみたいこと">${E(dd.rv||'')}</textarea><button type="button" class="mnbig g" data-mnrv>ふりかえりを保存</button></div>`}

// ---------- 記録する（追加画面） ----------
function addHtml(m,rich){const a=VIEW.add,sl=SLOTS.find(s=>s[0]===a.slot);const cats=[['all','すべて'],...FC];const q=(a.q||'').trim();
  const list=FD.filter(f=>(a.cat==='all'||f.cat===a.cat)&&(!q||f.n.includes(q))).slice(0,80);
  const s=sumOf([{items:a.items}]);
  return `<button type="button" class="subback" data-mnback>‹ ノートにもどる</button>
  <div class="mnc"><div class="mnh">${sl[2]} ${sl[1]}を記録 <small>${lbl(VIEW.d)}</small></div>
   <div class="mnseg">${SLOTS.map(([k,l])=>`<button type="button" data-mnslot="${k}" class="${k===a.slot?'on':''}">${l.replace('ごはん','')}</button>`).join('')}</div>
   ${a.ph?`<img class="mnprev" src="${a.ph}" alt="撮った写真"><div class="mnrow"><button type="button" class="mnbig g" data-mncam>📷 撮りなおす</button><button type="button" class="mnbig" style="background:#b0a890;box-shadow:none" data-mnphx>写真を外す</button></div>`
    :`<div class="mnrow"><button type="button" class="mnbig" data-mncam>📷 カメラで撮る</button><button type="button" class="mnbig g" data-mnalb>🖼 アルバムから</button></div>`}
   <input type="file" id="mncam" accept="image/*" capture="environment" hidden><input type="file" id="mnalb" accept="image/*" hidden>
   ${a.ph&&!rich?`<div class="mnnote">📷 写真だけでもOK。食べたものを下からえらんでおくと、あとで見返しやすくなります。</div>`:a.ph?(aiReady()?`<button type="button" class="mnbig ai" data-mnai ${a.busy?'disabled':''}>${a.busy?'🤖 判定中…':'🤖 AIで料理とカロリーを判定'}</button>`:`<div class="mnnote">📷 写真に写っている料理を、下のリストからえらんでください。カロリーの目安を自動で計算します。<br>${aiFull()?'🤖 今月はAI判定の回数が上限になったので、来月1日までお休みです。':'🤖 AIが写真から自動で判定する機能は、ただいま準備中です。'}</div>`):''}
  </div>
  <div class="mnc"><div class="mnh">🍱 食べたもの <small>${rich&&a.items.length?`合計 ${Math.round(s.k)} kcal`:rich?'':'（えらばなくてもOK）'}</small></div>
   ${a.items.length?`<div class="mnsel">${a.items.map((i,x)=>`<div><span>${E(i.n)}${rich?`<br><small>${Math.round(i.k*i.q)} kcal`:''}${rich?`・P${Math.round(i.p*i.q)} F${Math.round(i.f*i.q)} C${Math.round(i.c*i.q)}`:''}${rich?'</small>':''}</span><select data-mnq="${x}">${QN.map(([v,l])=>`<option value="${v}" ${v===i.q?'selected':''}>${l}</option>`).join('')}</select><button type="button" class="mnx" data-mnrm="${x}">✕</button></div>`).join('')}</div>`:'<div class="mnnote">下のリストからタップして追加します（何品でもOK）。</div>'}
   <input class="mnin" id="mnq" placeholder="🔍 料理名でさがす（例：さば、サラダ、カレー）" value="${E(a.q||'')}">
   <div class="mnchips">${cats.map(([k,l])=>`<button type="button" data-mncat="${k}" class="${k===a.cat?'on':''}">${l}</button>`).join('')}</div>
   <div class="mnfl">${list.map(f=>`<button type="button" data-mnf="${E(f.n)}">${E(f.n)}<small>${rich?f.k+' kcal・':''}${E(f.u)}</small></button>`).join('')||'<div class="mnnote">見つかりません。下の「リストにないもの」で入れてください。</div>'}</div>
   <details><summary class="mnlab" style="cursor:pointer">✏ リストにないもの（お肉・お魚・外食なども自由に）</summary><div class="mnrow" style="margin-top:6px"><input class="mnin" id="mnfn" maxlength="40" placeholder="料理名（例：チキン南蛮）">${rich?'<input class="mnin" id="mnfk" type="number" inputmode="numeric" placeholder="kcal（わからなければ空でOK）" style="flex:0 1 150px">':''}<button type="button" class="mnbig g" data-mnfree style="flex:0 0 auto">追加</button></div></details>
  </div>
  ${rich?`<div class="mnc"><div class="mnh">🕒 くわしく（食事セラピー）</div>
   <label class="mnlab">食べた時刻<input class="mnin" type="time" id="mntm" value="${E(a.tm)}"></label>
   ${[['hb','食べる前の空腹度'],['ha','食べた後の満腹度'],['g','我慢度'],['s','満足度']].map(([k,l])=>`<label class="mnrg"><span>${l}</span><input type="range" min="0" max="100" step="10" data-mnr="${k}" value="${a[k]??50}"><b id="mnr${k}">${a[k]==null?'—':a[k]+'%'}</b></label>`).join('')}
   <div class="mnlab">食べる速さ<div class="mnseg">${['ゆっくり','ふつう','早め'].map(x=>`<button type="button" data-mnsp="${x}" class="${a.sp===x?'on':''}">${x}</button>`).join('')}</div></div>
   <div class="mnlab">食べたあとの気分<div class="mnseg">${['😊','🙂','😐','😣','😴'].map(x=>`<button type="button" data-mnmood="${x}" class="${a.mood===x?'on':''}">${x}</button>`).join('')}</div></div>
  </div>`:''}
  <div class="mnc"><label class="mnlab">📝 メモ<textarea class="mnin" id="mnmemo" rows="2" maxlength="200" placeholder="${rich?'例：よく噛んで食べた／外食でサラダを先に食べた':'例：外食・家族と・トレーニング後'}">${E(a.memo||'')}</textarea></label>
   <button type="button" class="mnbig g" data-mnsave>この内容で記録する</button>
   <div class="mnnote">${rich?'カロリーは1人前の目安です。量や作り方で変わるので「だいたい」の参考にしてください。':''}お肉・お魚も、食べたものは自由に記録してOKです。</div></div>`}

function draw(){const v=document.getElementById('view');if(!v)return;const m=me();if(!m)return;const rich=isRich(m);
  document.querySelectorAll('#entrow .on,#tabs2 .on,#tabs .on').forEach(b=>b.classList.remove('on'));
  if(!VIEW.d)VIEW.d=dk(now0());const k=VIEW.d;
  if(VIEW.add){v.innerHTML=`<div class="mn ${rich?'rich':''}">${addHtml(m,rich)}</div>`;bindAdd(v,m,rich);return}
  v.innerHTML=`<button type="button" class="subback" data-mnout>‹ もどる</button><div class="mn ${rich?'rich':''}">${header(m,rich)}${dayNav(k)}${kcalCard(m,k,rich)}${goalsCard(m,k)}${msgsCard(m)}${slotsCard(m,k,rich)}${rich?richCards(m,k)+weekSvg(m,k,rich):''}
   ${rich?`<div class="mnnote">🥗 食事セラピーノートは、担当トレーナーと一緒にふりかえるためのノートです。我慢しすぎず、「見続けること」が心の筋肉になります。</div>`:`<div class="mnnote">📓 写真を撮っておくだけでもOK。毎日つづけると、自分の食べ方のクセが見えてきます。</div>`}</div>`;
  v.querySelectorAll('img[data-ph]').forEach(i=>loadPh(i.dataset.ph,i));
  setTimeout(()=>markSeen(dayRec(m,k).map(r=>r.id)),4000);pullMine();
  v.querySelector('[data-mnout]').onclick=()=>{VIEW={d:null,add:null};tab=(window.KQ_SUB&&KQ_SUB.last())||'hero';render();window.scrollTo(0,0)};
  v.querySelectorAll('[data-mnd]').forEach(b=>b.onclick=()=>{VIEW.d=addDay(k,+b.dataset.mnd);draw()});
  v.querySelectorAll('[data-mnadd]').forEach(b=>b.onclick=()=>openAdd(b.dataset.mnadd));
  v.querySelectorAll('[data-mndel]').forEach(b=>b.onclick=()=>{if(!confirm('この記録を消しますか？'))return;const id=b.dataset.mndel;m.mnote=m.mnote.filter(r=>r.id!==id);IDB.del(id).catch(()=>{});delRec(id);save();draw()});
  {const ed=v.querySelector('[data-ged="me"]');if(ed)bindEd(ed)}
  const gs=v.querySelector('[data-mngsave]');if(gs)gs.onclick=()=>{const o=readEd(v.querySelector('[data-ged="me"]'));m.mgoals=o.g;m.mcustom=o.cus;m.mgoalsBy='本人';m.mgoalsT=Date.now();delete m.mgoal;save();pushGoals(m);checkGoals(m,k);say('目標を保存しました');draw()};
  v.querySelectorAll('[data-cg]').forEach(b=>b.onclick=()=>{const id=b.dataset.cg,dd=DY(m,k);dd.cg=dd.cg||{};const c=CUS(m).find(x=>x.id===id);const cur=dd.cg[id]||0;dd.cg[id]=b.dataset.d==='t'?(cur>=1?0:(c&&c.n)||1):Math.max(0,Math.min(50,cur+ +b.dataset.d));save();checkGoals(m,k);draw()});
  v.querySelectorAll('[data-mnw]').forEach(b=>b.onclick=()=>{const dd=DY(m,k);dd.w=Math.max(0,Math.min(20,(dd.w||0)+ +b.dataset.mnw));save();checkGoals(m,k);draw()});
  const kb=v.querySelector('[data-mnkg]');if(kb)kb.onclick=()=>{const x=parseFloat(v.querySelector('#mnkg').value);const dd=DY(m,k);if(x>20&&x<300)dd.kg=Math.round(x*10)/10;else delete dd.kg;save();say('体重を記録しました');draw()};
  const rb=v.querySelector('[data-mnrv]');if(rb)rb.onclick=()=>{DY(m,k).rv=v.querySelector('#mnrv').value.trim();save();say('ふりかえりを保存しました')}}
function openAdd(slot,photo){const t=new Date(now0());VIEW.add={slot:slot||slotOfNow(),items:[],cat:'all',q:'',memo:'',tm:VIEW.d===dk(now0())?String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'):'',ph:photo||null};draw();window.scrollTo(0,0)}
function bindAdd(v,m,rich){const a=VIEW.add;const re=()=>{a.memo=(v.querySelector('#mnmemo')||{}).value||a.memo;const tm=v.querySelector('#mntm');if(tm)a.tm=tm.value;draw()};
  v.querySelector('[data-mnback]').onclick=()=>{if((a.items.length||a.ph)&&!confirm('記録しないでもどりますか？'))return;VIEW.add=null;draw();window.scrollTo(0,0)};
  v.querySelectorAll('[data-mnslot]').forEach(b=>b.onclick=()=>{a.slot=b.dataset.mnslot;re()});
  const pick=async(inp)=>{const f=inp.files&&inp.files[0];if(!f)return;try{a.ph=await shrink(f,720);re();if(rich&&aiReady())runAI()}catch(e){say('写真を読みこめませんでした')}};
  const cam=v.querySelector('#mncam'),alb=v.querySelector('#mnalb');cam.onchange=()=>pick(cam);alb.onchange=()=>pick(alb);
  v.querySelectorAll('[data-mncam]').forEach(b=>b.onclick=()=>cam.click());const ab=v.querySelector('[data-mnalb]');if(ab)ab.onclick=()=>alb.click();
  const px=v.querySelector('[data-mnphx]');if(px)px.onclick=()=>{a.ph=null;re()};
  const ai=v.querySelector('[data-mnai]');if(ai)ai.onclick=runAI;
  const q=v.querySelector('#mnq');q.oninput=()=>{a.q=q.value;const pos=q.selectionStart;re();const n=document.getElementById('mnq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}};
  v.querySelectorAll('[data-mncat]').forEach(b=>b.onclick=()=>{a.cat=b.dataset.mncat;re()});
  v.querySelectorAll('[data-mnf]').forEach(b=>b.onclick=()=>{const f=FD.find(x=>x.n===b.dataset.mnf);if(f){a.items.push({n:f.n,k:f.k,p:f.p,f:f.f,c:f.c,cat:f.cat,q:1});say(`「${f.n}」を追加`);re()}});
  v.querySelectorAll('[data-mnq]').forEach(s=>s.onchange=()=>{a.items[+s.dataset.mnq].q=+s.value;re()});
  v.querySelectorAll('[data-mnrm]').forEach(b=>b.onclick=()=>{a.items.splice(+b.dataset.mnrm,1);re()});
  const fr=v.querySelector('[data-mnfree]');if(fr)fr.onclick=()=>{const n=v.querySelector('#mnfn').value.trim();if(!n){say('料理名を入れてください');return}const kk=parseInt((v.querySelector('#mnfk')||{}).value,10);const mf=matchFood(n);
    const it=kk>0?{n,k:kk,p:0,f:0,c:0,cat:'',q:1}:mf?{n:n+`（≒${mf.n}）`,k:mf.k,p:mf.p,f:mf.f,c:mf.c,cat:mf.cat,q:1}:{n,k:0,p:0,f:0,c:0,cat:'',q:1};a.items.push(it);re()};
  v.querySelectorAll('[data-mnr]').forEach(i=>{i.oninput=()=>{a[i.dataset.mnr]=+i.value;document.getElementById('mnr'+i.dataset.mnr).textContent=i.value+'%'}});
  v.querySelectorAll('[data-mnsp]').forEach(b=>b.onclick=()=>{a.sp=b.dataset.mnsp;re()});
  v.querySelectorAll('[data-mnmood]').forEach(b=>b.onclick=()=>{a.mood=b.dataset.mnmood;re()});
  v.querySelector('[data-mnsave]').onclick=async()=>{a.memo=v.querySelector('#mnmemo').value.trim();const tm=v.querySelector('#mntm');if(tm)a.tm=tm.value;
    if(!a.items.length&&!a.ph&&!a.memo){say('写真・食べたもの・メモのどれかを入れてください');return}
    const id='mn'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
    const r={id,d:VIEW.d,slot:a.slot,t:Date.now(),items:a.items,memo:a.memo};if(a.tm)r.tm=a.tm;if(a.ai)r.ai=1;
    if(rich){['hb','ha','g','s'].forEach(k=>{if(a[k]!=null)r[k]=a[k]});if(r.hb!=null&&r.ha==null)r.ha=50;if(r.ha!=null&&r.hb==null)r.hb=50;if(a.sp)r.sp=a.sp;if(a.mood)r.mood=a.mood}
    if(a.ph){try{await IDB.put(id,a.ph);phCache[id]=a.ph;r.ph=1}catch(e){say('写真は保存できませんでした（記録は保存します）')}}
    NB(m).mnote.push(r);pushRec(m,r,a.ph);
    // 古い写真は 120 枚をこえたら消す（端末の容量対策）
    const wp=m.mnote.filter(x=>x.ph).sort((x,y)=>x.t-y.t);while(wp.length>120){const o=wp.shift();delete o.ph;IDB.del(o.id).catch(()=>{})}
    if(m.mnote.length>1500)m.mnote.splice(0,m.mnote.length-1500);
    // 1日1回だけ EXP（キタ酒場にはカロリーや写真は出さない）
    const dd=DY(m,VIEW.d);if(!dd.xp&&VIEW.d===dk(now0())){dd.xp=1;const lt=window.logType;try{window.logType='none'}catch(e){}gain(m,'end',rich?15:8,rich?'🥗 食事セラピー：💖カロリー美人をつけました':'📷 食事日記をつけました')}
    save();const cel=checkGoals(m,VIEW.d);const s=sumOf([r]);VIEW.add=null;
    {const g=GL(m).kcal,tot=sumOf(dayRec(m,VIEW.d)).k,h=HN(pickHero(m,r.id));if(!cel&&g&&VIEW.d===dk(now0())){say(`${h.name}「${tot<=g?CHEER.under[0].replace('{n}',Math.round(g-tot)):pick(CHEER.over,r.id)}」`)}else if(!cel)say(rich?`記録しました（${Math.round(s.k)} kcal）`:'📷 食事日記に記録しました')}draw();window.scrollTo(0,0)};
  async function runAI(){if(!rich||!aiReady()||!a.ph||a.busy)return;a.busy=1;re();try{const res=await window.KQ_MEAL_AI(a.ph);let n=0;(res||[]).forEach(x=>{if(!x||!x.n)return;const mf=matchFood(x.n);a.items.push({n:String(x.n).slice(0,40),k:+x.k||(mf?mf.k:0),p:+x.p||(mf?mf.p:0),f:+x.f||(mf?mf.f:0),c:+x.c||(mf?mf.c:0),cat:x.cat||(mf?mf.cat:''),q:+x.q||1});n++});a.ai=n?1:0;say(n?`🤖 ${n}品みつけました。ちがっていたら✕で消して、リストから追加してください`:'🤖 料理を見つけられませんでした。リストからえらんでください')}catch(e){if(!/^(cap|limit)$/.test(e&&e.message))say('🤖 AI判定ができませんでした。リストからえらんでください')}a.busy=0;re()}}

// ---------- 入口（冒険者・記録・マイページ） ----------
function entryBtn(m){const rich=isRich(m);const s=sumOf(dayRec(m,dk(now0())));if(!rich){const n=dayRec(m,dk(now0())).length;return `<button type="button" class="mnentry" data-mngo><span class="ic">📷</span><span><b>食事日記</b><small>${unreadCm(m)?`<i class="mnnew">💬 トレーナーからコメント ${unreadCm(m)}</i> `:''}${n?`今日 ${n}回 記録 ・ `:''}写真でごはんを記録しよう</small></span></button>`}return `<button type="button" class="mnentry ${rich?'rich':''}" data-mngo><span class="ic">💖</span><span><b>カロリー美人${rich?'<span class="mnbadge">PREMIUM</span>':''}</b><small>${unreadCm(m)?`<i class="mnnew">💬 トレーナーからコメント ${unreadCm(m)}</i> `:''}📓 食事ノート ・ ${s.k?`今日 ${Math.round(s.k)} kcal ・ `:''}📷 写真でカロリーの目安</small></span></button>`}
function placeEntry(){if(tab==='mnote')return;const m=me();if(!m||(ADMIN&&!m.tr&&false))return;const v=document.getElementById('view');if(!v||v.querySelector('[data-mngo]'))return;
  let at=null;
  if(tab==='hero'&&!ADMIN){at=document.getElementById('bmsg')||v.querySelector('.snapbtn')}
  else if(tab==='mypage'&&!ADMIN){at=v.querySelector('h2')?null:null;const w=document.createElement('div');w.innerHTML=entryBtn(m);v.insertBefore(w,v.children[1]||null);bindEntry(w);return}
  else if(tab==='log'){const w=document.createElement('div');w.innerHTML=entryBtn(m);const f=v.firstElementChild;if(f)f.after(w);else v.appendChild(w);bindEntry(w);return}
  if(!at)return;const w=document.createElement('div');w.innerHTML=entryBtn(m);at.after(w);bindEntry(w)}
function bindEntry(w){const b=w.querySelector('[data-mngo]');if(b)b.onclick=()=>go2()}
function go2(){VIEW={d:dk(now0()),add:null};tab='mnote';render();window.scrollTo(0,0)}
window.KQ_MEAL={open:go2,foods:FD,sum:sumOf};

// ---------- つなぐ ----------
const _rm=render;render=function(){if(tab==='mnote'){tab='photo';try{_rm.apply(this,arguments)}catch(e){console.warn(e)}tab='mnote';try{draw();if(!ADMIN)dailyLetter(me())}catch(e){console.warn(e)}return}
  const r=_rm.apply(this,arguments);try{placeEntry();adminPanel();if(!ADMIN&&(tab==='hero'||tab==='mypage'))pullMine();if(!ADMIN&&(tab==='hero'||tab==='log'||tab==='mypage'))dailyLetter(me())}catch(e){console.warn(e)}return r};
try{if(/^\/meal\/?$/.test(location.pathname)){tab='mnote';VIEW.d=dk(now0())}}catch(e){}
render();
})();
