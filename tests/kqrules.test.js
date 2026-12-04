// 2026-12-04 MITSUさん「確認6点」の数え方のテスト（ボス・畑のなかま・トレーナーからのクエスト・野菜カード・来館の決まり）
// GitHubの公開の前に必ず動く。1つでも ✗ なら公開しない。動かし方：TZ=Asia/Tokyo node tests/kqrules.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');
const R=require('../kqrules.js');
let ok=0,ng=0;const t=(name,fn)=>{try{fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}};
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const H=36e5,D=24*H,NOW=new Date(2026,11,4,15,0).getTime();
const rows=(xs)=>Object.fromEntries(xs.map((x,i)=>['u'+i,{n:'人'+i,x,lv:1,tr:false,t:NOW}]));

// ---- ③ ボス ----
t('ボスのHPは「先週EXPを1以上とった人数×300」（最低3000）',()=>{
  assert.strictEqual(R.bossMax(rows([10,20,0])),3000);
  assert.strictEqual(R.bossMax(rows(Array(15).fill(5))),4500)});
t('12/3にたおしたボスが、12/4に人が増えても復活しない（前はHP約15%で復活していた）',()=>{
  const mx=R.bossMax(rows(Array(12).fill(5)));// 先週12人 → 3600
  const dec3=rows(Array(12).fill(320));const s3=R.bossState(dec3,mx,0);assert.ok(s3.dead,'12/3 討伐');
  const dec4=Object.assign({},dec3,rows(Array(14).fill(0)));// 行がふえても max は先週の人数のまま
  const s4=R.bossState(dec4,mx,Date.now());assert.ok(s4.dead);assert.strictEqual(s4.hp,0);assert.strictEqual(s4.max,mx)});
t('一度たおした印があれば、EXPが減ってもその週は討伐ずみ',()=>{const s=R.bossState(rows([1]),3000,123);assert.ok(s.dead);assert.strictEqual(s.ratio,0)});
t('たおしていない時の残りHP',()=>{const s=R.bossState(rows([1000,500]),3000,0);assert.strictEqual(s.hp,1500);assert.strictEqual(s.ratio,0.5);assert.ok(!s.dead)});
t('討伐のごほうびは、その週にEXPを1以上とった人だけ',()=>{assert.ok(R.bossGiftOk({x:1}));assert.ok(!R.bossGiftOk({x:0}));assert.ok(!R.bossGiftOk(null))});
t('HPの数字と「ジムの人数×300」は、テスト期間とトレーナーだけ（minna.js showNum）',()=>{const s=src('minna.js');assert.ok(/showNum=\(\)=>AUTH\.role==='trainer'\|\|TOPEN===true/.test(s));assert.ok(s.includes("残りHP <b>${Math.max(1,Math.round(I.ratio*100))}%</b>"))});

// ---- ④ 畑のなかま ----
const wk=2900,u={a:{n:'ア',want:true,wk,v:2,t:1},b:{n:'イ',want:true,wk,v:1,t:1},c:{n:'ウ',want:false,wk:wk-1,v:5,t:1},d:{n:'エ',want:true,wk,v:1,t:1}};
t('畑の目標は4人で週4回（実る）・週6回（大豊作）',()=>{assert.strictEqual(R.FARM_GOAL,4);assert.strictEqual(R.FARM_BIG,6);
  assert.strictEqual(R.farmStage(3),0);assert.strictEqual(R.farmStage(4),1);assert.strictEqual(R.farmStage(5),1);assert.strictEqual(R.farmStage(6),2)});
t('畑の回数＝メンバーの今週の来館の合計（先週の数は入れない）',()=>{assert.strictEqual(R.farmTotal(u,['a','b','c','d'],wk),4)});
t('ゲストが申しこんだら、トレーナーの「組み分け待ち」に出る（前は「いません」だった）',()=>{assert.deepStrictEqual(R.farmWaiting(u,{}).sort(),['a','b','d'])});
t('畑に入った人は組み分け待ちから消える',()=>{assert.deepStrictEqual(R.farmWaiting(u,{f1:{ids:['a','b']}}),['d'])});
t('4人ずつ組む・最後が1人なら前の組に入れる',()=>{const ids=['a','b','c','d','e'];const g=R.farmGroups(ids,()=>12);assert.strictEqual(g.length,1);assert.strictEqual(g[0].length,5);
  assert.deepStrictEqual(R.farmGroups(['a','b','c','d','e','f'],()=>12).map(x=>x.length),[4,2])});
t('申しこみは端末の中ではなく Firestore farm/now に書く（farm.js）',()=>{const s=src('farm.js');assert.ok(s.includes("db().doc('farm/now')"));assert.ok(src('quest10.js').includes('kqFarm.adminHtml()'))});

// ---- ⑥ トレーナーからのクエスト ----
const q=(k,n,t0)=>({k,n,t:t0||NOW-D,msg:'x'});
t('宿題のクエスト：［✅ 1回やった！］を押すたびに1回ふえる',()=>{const Q=q('hw',3);assert.strictEqual(R.questCount(Q,{hw:[NOW-H]}),1);assert.strictEqual(R.questCount(Q,{hw:[NOW-H,NOW-2*H,NOW-3*H]}),3);assert.ok(R.questDone(Q,{hw:[NOW-H,NOW-2*H,NOW-3*H]}))});
t('クエストを送る前の分は数えない・7日をすぎた分も数えない',()=>{const Q=q('hw',3,NOW);assert.strictEqual(R.questCount(Q,{hw:[NOW-H,NOW+8*D]}),0)});
t('来館のクエスト：同じ日に2回入っても1日1回',()=>{const Q=q('visit',3,new Date(2026,11,1,10).getTime());assert.strictEqual(R.questCount(Q,{visits:['2026-12-1','2026-12-01','2026-12-3','2026-11-30']}),2)});
t('送った日の来館も数える',()=>{const Q=q('visit',1,new Date(2026,11,4,18).getTime());assert.strictEqual(R.questCount(Q,{visits:['2026-12-4']}),1)});
t('自由のクエストは数えない（null）',()=>{assert.strictEqual(R.questCount(q('free',1),{}),null);assert.ok(!R.questDone(q('free',1),{}))});
t('クエストは送ってから7日間だけ出る',()=>{assert.ok(R.questLive(q('hw',1,NOW-6*D),NOW));assert.ok(!R.questLive(q('hw',1,NOW-7*D-1),NOW))});
t('えらべる行動の種類（Firestoreルールと同じ7つ）',()=>{assert.deepStrictEqual(R.QUEST_KINDS.map(x=>x[0]),['visit','hw','train','meal','body','kokoro','free'])});

// ---- ⑤ 野菜カード ----
t('野菜カードは、記録と時刻が同じならいつも同じ野菜（ゲストとトレーナーで同じ名前）',()=>{const V=['carrot','tomato','onion'];assert.strictEqual(R.vegCard('r1',5,V),R.vegCard('r1',5,V));assert.ok(V.includes(R.vegCard('r1',5,V)))});
t('届いた時に「○○の野菜カードが届きました」を出す（body.js）',()=>{const s=src('body.js');assert.ok(s.includes("の野菜カードが届きました！"));assert.ok(s.includes('kqR.vegCard'))});

// ---- ② 来館 ----
t('ログイン中のゲストの来館は、入室の記録（checkins）を確かめた所からだけ',()=>{const s=src('index.html');assert.ok(s.includes("function inGuard(m)"));assert.ok(/function doCheckin\(m\)\{if\(!inGuard\(m\)\)return;/.test(s));assert.ok(src('board.js').includes('window._kqApplyIn=1'))});
t('入室の記録が無いのに今日が来館になっていたら外す',()=>{assert.ok(/else\{window\.KQ_IN_OK='';if\(localIn\(m\)\)unIn\(m\)\}/.test(src('board.js')))});
t('「ジムに来てくれました」は入室の記録を確かめてから',()=>{assert.ok(src('hw.js').includes("!(window.kqInOk&&kqInOk())"))});
t('お花・一句は決まった予約（本予約・来館）だけ。仮予約では出さない',()=>{assert.ok(src('hana.js').includes("const sure=r=>['kaku','gok','rai'].includes(r.st)"))});
t('位置情報（GPS）は使っていない',()=>{const fsx=fs.readdirSync(path.join(__dirname,'..')).filter(f=>/\.(js|html)$/.test(f));fsx.forEach(f=>assert.ok(!/geolocation|getCurrentPosition|watchPosition/.test(src(f)),f))});
t('カレンダー：来館なしで記録がある日は色を変える（.rec）',()=>{const s=src('index.html');assert.ok(s.includes(".cal i.rec{"));assert.ok(s.includes("${rec?'rec':''}"))});
t('読みこみ順：kqrules.js は quest10.js・farm.js・minna.js・quest.js より前',()=>{const s=src('index.html'),i=f=>s.indexOf(`<script src="${f}"></script>`);['kqrules.js','quest10.js','farm.js','minna.js','quest.js','body.js'].forEach(f=>assert.ok(i(f)>0,f));
  assert.ok(i('kqrules.js')<i('quest10.js')&&i('kqrules.js')<i('minna.js')&&i('quest10.js')<i('farm.js'))});

console.log(`\n${ok} ✓ / ${ng} ✗`);process.exit(ng?1:0);
