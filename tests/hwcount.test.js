// 宿題の数字（上の［宿題］バッジ）の数え方のテスト（2026-12-03 MITSUさん「2度と同じ間違いがないように」）
// GitHubの公開（.github/workflows/firebase-hosting.yml）の前に必ず動く。1つでも ✗ なら公開しない。
// 動かし方：TZ=Asia/Tokyo node tests/hwcount.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');
const C=require('../hwcount.js');
let ok=0,ng=0;const t=(name,fn)=>{try{fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}};
// 2026-12-03(水) 15:00 日本時間
const NOW=new Date(2026,11,3,15,0).getTime(),H=36e5,D=24*H;
const today=NOW-2*H,yest=NOW-D,mon=new Date(2026,11,1,10,0).getTime(),lastWeek=NOW-7*D;
const hw=(id,f)=>({id,text:(f?`🔁 やる回数のめやす：${f}（12/31まで）\n`:'')+'スクワット 20回'});
const rep=(hid,t)=>({hid,t});

t('MITSUさんの画面：宿題5つ・今日まだ何もしていない → 数字は5（前は2だった）',()=>{
  const L=[1,2,3,4,5].map(i=>hw('h'+i));const R=[rep('h1',yest),rep('h2',yest),rep('h3',lastWeek)];
  assert.strictEqual(C.yet(L,R,NOW),5)});
t('1回やったら、その宿題は数字から外れる（5→4）',()=>{
  const L=[1,2,3,4,5].map(i=>hw('h'+i));assert.strictEqual(C.yet(L,[rep('h1',today)],NOW),4)});
t('ぜんぶ今日やったら0（数字は出ない）',()=>{
  const L=[1,2,3].map(i=>hw('h'+i));assert.strictEqual(C.yet(L,L.map(h=>rep(h.id,today)),NOW),0)});
t('きのうやった分は、今日また数える（毎日の宿題）',()=>{assert.strictEqual(C.yet([hw('a','毎日1回')],[rep('a',yest)],NOW),1)});
t('めやすなしは毎日1回と同じ',()=>{assert.strictEqual(C.need(hw('a'),[rep('a',today)],NOW),0);assert.strictEqual(C.need(hw('a'),[],NOW),1)});
t('1日2回：今日1回なら残る・2回で外れる',()=>{const h=hw('a','1日2回');assert.strictEqual(C.need(h,[rep('a',today)],NOW),1);assert.strictEqual(C.need(h,[rep('a',today),rep('a',today+1)],NOW),0)});
t('週に3回：今週（月曜から）3回で外れる・先週の分は数えない',()=>{const h=hw('a','週に3回');
  assert.strictEqual(C.need(h,[rep('a',mon),rep('a',today)],NOW),1);
  assert.strictEqual(C.need(h,[rep('a',mon),rep('a',yest),rep('a',today)],NOW),0);
  assert.strictEqual(C.need(h,[rep('a',lastWeek),rep('a',lastWeek+H),rep('a',lastWeek+2*H)],NOW),3)});
t('週に1回：今週1回で外れる',()=>{const h=hw('a','週に1回');assert.strictEqual(C.need(h,[rep('a',mon)],NOW),0);assert.strictEqual(C.need(h,[rep('a',lastWeek)],NOW),1)});
t('期限までに1回：いつでも1回やれば外れる',()=>{const h=hw('a','期限までに1回');assert.strictEqual(C.need(h,[rep('a',lastWeek)],NOW),0)});
t('ほかの宿題の報告は数えない',()=>{assert.strictEqual(C.yet([hw('a'),hw('b')],[rep('b',today)],NOW),1)});
t('月曜の0時が週のはじまり',()=>{assert.strictEqual(new Date(C.week0(NOW)).getDay(),1);assert.strictEqual(new Date(C.week0(NOW)).getHours(),0)});
t('日がかわったら（0時）また数える',()=>{const mid=new Date(2026,11,4,0,1).getTime();assert.strictEqual(C.yet([hw('a')],[rep('a',today)],mid),1)});

// ここから：数え方を1か所にしているかの見張り（別の数え方を書くと ✗）
const src=fs.readFileSync(path.join(__dirname,'..','hw.js'),'utf8');
t('hw.js の［宿題］の数字は kqHwCount.yet だけで数える',()=>{
  assert.ok(/function gBadge\(\)[^\n]*kqHwCount\.yet/.test(src),'gBadge が kqHwCount.yet を使っていない');
  const sets=src.split('\n').filter(l=>/hwBtn/.test(l)&&/innerHTML\s*=/.test(l));
  assert.ok(sets.every(l=>/function gBadge|function tBadge/.test(l)),'gBadge・tBadge 以外で［宿題］の数字を書いている：\n'+sets.join('\n'))});
t('読みこみ（gLoad）・1回やった（did）・画面の描き直し（render）で数字を直す',()=>{
  assert.ok(/G\.busy=0;gDraw\(\);gBadge\(\)/.test(src),'gLoad のあとに gBadge がない');
  assert.ok(/gDraw\(\);gBadge\(\);cheer\('did'/.test(src),'did のあとに gBadge がない');
  assert.ok(/if\(isG\(\)\)\{if\(tab==='hero'\)gDraw\(\);gBadge\(\)/.test(src),'render のあとに gBadge がない')});
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
t('hwcount.js を hw.js より先に読みこみ、アプリのキャッシュにも入れる',()=>{
  const a=html.indexOf('src="hwcount.js"'),b=html.indexOf('src="hw.js"');assert.ok(a>0&&a<b,'index.html の順番');assert.ok(sw.includes("'hwcount.js'"),'sw.js の SHELL')});

console.log(`\n${ok}こ ○ / ${ng}こ ✗`);if(ng)process.exit(1);
