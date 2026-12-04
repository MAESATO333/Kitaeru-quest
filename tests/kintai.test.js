// 勤怠の「トレーニング・レッスン」の数え方のテスト（2026-12-04 MITSUさん「トレーニング回数やパーセンテージが反映されていない」）
// 勤怠は、トレ数番付・📊 トレーナー成績と同じ数え方（staff.js の trItems）：予約＋予定表のトレーニングの予定＋まだ取り込んでいないGoogleカレンダーの予定
// 動かし方：TZ=Asia/Tokyo node tests/kintai.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');const vm=require('vm');
let ok=0,ng=0;const t=(name,fn)=>{try{fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}};
// 2026-12-04(金) 15:00 日本時間
const NOW=new Date(2026,11,4,15,0).getTime();Date.now=()=>NOW;
const el=()=>new Proxy(function(){},{get:(o,k)=>k==='style'?{}:k==='classList'?{add(){},remove(){},toggle(){},contains(){return false}}:el(),apply:()=>el(),set:()=>true});
const ctx={S:{},tab:'home',render:()=>{},ADMIN:true,TRAINERS:['川満由希夫','石井麻美','佐々木美香','垣花 豊','前里光秀'],SITE_ADMIN:'前里光秀',
  document:{getElementById:()=>null,createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],head:el(),body:el(),addEventListener(){}},
  localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},addEventListener(){},setInterval(){},setTimeout(){},kqAuto(){},kqMark(){},kqFresh(){return false},URLSearchParams,location:{search:'',pathname:'/admin',hash:''},console,Date,Math,JSON,Promise,Set,Map,RegExp,String,Object,Array,Number};
ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','staff.js'),'utf8'),ctx);
const T=ctx.KQ_STAFF&&ctx.KQ_STAFF._t;
t('staff.js から勤怠の計算が読める',()=>assert.ok(T&&T.monthSum&&T.sessMin));
const D=T.D;
const reset=()=>{D.shifts=[];D.bk=[];D.bkAll=[];D.gev=[];D.gs=[];D.gname={};D.at=1};
const W=[{date:'2026-12-02',in:new Date(2026,11,2,10,0).getTime(),out:new Date(2026,11,2,19,0).getTime(),br:[]},{date:'2026-12-04',in:new Date(2026,11,4,10,0).getTime(),out:new Date(2026,11,4,19,0).getTime(),br:[]}];

t('佐々木さんの写真の日：Googleカレンダー（まだ取り込んでいない📅）3件 → 3回・2.5時間（前は0回・0%）',()=>{reset();
  D.gev=[{n:'佐々木美香',id:'a',date:'2026-12-04',s:'10:30',e:'11:30',text:'平瀬瑞代　3B'},{n:'佐々木美香',id:'b',date:'2026-12-04',s:'12:00',e:'12:45',text:'佐々木　内山かおり　３B'},{n:'佐々木美香',id:'c',date:'2026-12-04',s:'17:30',e:'18:15',text:'伊川浩史　第1'}];
  const ms=T.monthSum('佐々木美香','2026-12',W);assert.strictEqual(ms.se.n,3);assert.strictEqual(ms.se.m,150);assert.strictEqual(ms.rate,Math.round(150/(18*60)*100))});
t('取り込んだ予定（予定表の task）も数える',()=>{reset();
  D.shifts=[{kind:'task',name:'佐々木美香',date:'2026-12-04',s:'10:30',e:'11:30',text:'ミズヨさん　3B',gid:'a:2026-12-04'}];
  D.gev=[{n:'佐々木美香',id:'a',date:'2026-12-04',s:'10:30',e:'11:30',text:'平瀬瑞代　3B'}];
  const se=T.sessMin('佐々木美香',['2026-12-04']);assert.strictEqual(se.n,1,'取り込んだ予定とGoogleの同じ予定を2重に数えた');assert.strictEqual(se.m,60)});
t('予約（来館）も今まで通り数える・同じ時刻のGoogleの予定は2重にしない',()=>{reset();
  D.bkAll=[{tr:'佐々木美香',date:'2026-12-02',time:'10:30',min:60,st:'rai'}];D.bk=D.bkAll;
  D.gev=[{n:'佐々木美香',id:'x',date:'2026-12-02',s:'10:30',e:'11:30',text:'平瀬瑞代　3B'}];
  assert.strictEqual(T.sessMin('佐々木美香',['2026-12-02']).n,1)});
t('会議・休憩などは数えない',()=>{reset();
  D.gev=[{n:'佐々木美香',id:'m',date:'2026-12-04',s:'13:00',e:'14:00',text:'会議 3B'},{n:'佐々木美香',id:'k',date:'2026-12-04',s:'14:00',e:'15:00',text:'休憩'}];
  assert.strictEqual(T.sessMin('佐々木美香',['2026-12-04']).n,0)});
t('欠席・キャンセルは数えない',()=>{reset();
  D.bkAll=[{tr:'佐々木美香',date:'2026-12-02',time:'10:30',min:60,st:'fu'},{tr:'佐々木美香',date:'2026-12-02',time:'12:00',min:60,st:'tori'}];D.bk=[];
  D.shifts=[{kind:'task',name:'佐々木美香',date:'2026-12-02',s:'15:00',e:'16:00',text:'ユキさん　第1',mk:'cxl'}];
  assert.strictEqual(T.sessMin('佐々木美香',['2026-12-02']).n,0)});
t('ほかのトレーナーの予定は数えない',()=>{reset();
  D.gev=[{n:'川満由希夫',id:'z',date:'2026-12-04',s:'17:30',e:'18:15',text:'ゆきい　安藤さん　３B'}];
  assert.strictEqual(T.sessMin('佐々木美香',['2026-12-04']).n,0);assert.strictEqual(T.sessMin('川満由希夫',['2026-12-04']).n,1)});
t('明日より先の予定は、まだ数えない（今日までだけ）',()=>{reset();
  D.gev=[{n:'佐々木美香',id:'f',date:'2026-12-05',s:'10:30',e:'11:30',text:'平瀬瑞代　3B'}];
  assert.strictEqual(T.monthSum('佐々木美香','2026-12',W).se.n,0)});
t('勤怠の数字とトレ数番付（trItems）が同じ数になる',()=>{reset();
  D.bkAll=[{tr:'佐々木美香',date:'2026-12-01',time:'9:00',min:45,st:'rai'}];D.bk=D.bkAll;
  D.shifts=[{kind:'task',name:'佐々木美香',date:'2026-12-03',s:'10:00',e:'11:00',text:'ナオコさん トレーニング'}];
  D.gev=[{n:'佐々木美香',id:'a',date:'2026-12-04',s:'10:30',e:'11:30',text:'平瀬瑞代　3B'}];
  const {bk,tk}=T.trItems('佐々木美香','2026-12');assert.strictEqual(T.monthSum('佐々木美香','2026-12',W).se.n,bk.length+tk.length)});
const src=fs.readFileSync(path.join(__dirname,'..','staff.js'),'utf8');
t('sessMin は trItems で数える（予約だけを数える前の形にもどっていない）',()=>assert.ok(/function sessMin\([^)]*\)\{[^\n]*trItems\(/.test(src)));
console.log(`\n${ok}件OK・${ng}件NG`);if(ng)process.exit(1);
