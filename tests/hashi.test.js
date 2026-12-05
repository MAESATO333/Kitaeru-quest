// 🔒「その端末の中だけ」の見張り番（2026-12-04 MITSUさん「次回から不具合は出ない？可能性はないの？未来の不具合の可能性含めて、修正して欲しい」）
// 掲示板（11/28）・畑のなかま・クエスト（12/4）・blog（12/4）は、ゲストの画面で押すと動いて見えるのに、ほかの人には届いていなかった。
// 原因はいつも同じ：みんなで見るものを、その端末の中（localStorage の S・PH など）だけに保存していた。
// このテストは、新しく「端末の中だけ」の保存や、ルールのないコレクションを足した時に ✗ にして、公開を止める。
//   ✗ が出たら：① みんなで見るもの（ゲスト⇔トレーナー、ほかの人に届くもの）→ Firestore に置き、ルール（firestore_rules_kore_wo_haru.txt）に match を足す
//               ② 本人だけのもの（設定・覚え・自分の記録）→ 下の一覧に、理由といっしょに1行足す
// 動かし方：TZ=Asia/Tokyo node tests/hashi.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');
let ok=0,ng=0;const t=(name,fn)=>{try{fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}};
const ROOT=path.join(__dirname,'..');const src=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const FILES=fs.readdirSync(ROOT).filter(f=>(/\.js$/.test(f)&&f!=='sw.js')||/\.html$/.test(f));
const ALL=FILES.map(f=>[f,src(f)]);
// ① S（その端末の localStorage 'kq-proto-v7'）に置いてよいもの。みんなで見るものは置かない。
const S_OK={
  members:'その端末の冒険者（自分と見本のゲスト）。みんなで見る数字は rankAgg・stats・sprof などへ別に送る',
  current:'今えらんでいる人（端末の設定）',prevCur:'前にえらんでいた人（端末の設定）',tname:'トレーナーの切りかえ（端末の設定・承認には使わない）',trainerMode:'端末の設定',
  kensa:'検査モード（端末の設定）',hideEx:'表示の設定',dayShift:'見本の日付ずらし（ログイン中は0）',nextId:'端末の番号',mealRen:'名前の書きかえ済みの印',
  zaiseki:'在籍確認を見た月の印',trResetSeen:'お知らせを見た印',gResetSeen:'お知らせを見た印',snSeen:'見た印',hwId:'端末の番号',
  cxBu:'自分で足した種目の部位（本人の設定）',custom:'自分で足した種目（本人の設定）',cart:'まとめて記録の下書き（本人）',hwTpl:'宿題のテンプレート（トレーナー本人の下書き）',bonusDay:'毎日のごほうびを受けとった日（本人）',
  feed:'その端末の記録の流れ（キタ酒場はログイン中は rankAgg の本物だけ）',news:'Firestore news を写したもの＋その端末のお知らせ',
  quest:'見本の画面だけ（ログイン中のクエストは quest.js＝tgift）',q10:'10の新しい冒険の見本（ログイン中は 🔒 見本だけ。畑は farm/now）',
  boss:'見本のボス',bossMax:'今週のボスのHPの覚え（もとは rankAgg）',bossDown:'討伐ずみの覚え',bossGot:'ごほうびを受けとった覚え',farmGot:'畑のごほうびを受けとった覚え',
  teamWk:'チームの週の覚え',teamL:'チーム対抗戦の結果を決めた週・ごほうびを受けとった覚え（本人だけ。もとは rankAgg の集計）',teamHist:'チームの結果の覚え',teamLast:'先週のチームの覚え',
  snapIn:'ログインしていない時だけ（ログイン中は snap＝トレーナーに届く）',gifts:'食べものプレゼント（ログイン中は 🔒 止めている）',
  blog:'ログインしていない見本だけ（ログイン中は Firestore blog。前の分は hikkoshi.js が自動で移す）',board:'ログインしていない見本だけ（ログイン中は Firestore board。前の分は hikkoshi.js が自動で移す）'};
t('S に新しい項目を足していない（足す時は、みんなで見るものか・本人だけのものかを決めて一覧に書く）',()=>{const used=new Set();ALL.forEach(([f,s])=>{(s.match(/\bS\.[a-zA-Z_]\w*/g)||[]).forEach(k=>used.add(k.slice(2)))});
  const nw=[...used].filter(k=>!(k in S_OK));assert.deepStrictEqual(nw,[],'新しい S の項目：'+nw.join('・')+' → みんなで見るものなら Firestore へ。本人だけのものなら tests/hashi.test.js の S_OK に理由を書く')});
// ② localStorage に直接書く所の数（ファイルごと）。ふえたら、何を書くのかを確かめてから数を直す
const LS_N={'board.js':1,'body.js':1,'bunya.js':1,'cinema.js':1,'gsel.js':1,'hana.js':1,'hw.js':8,'hwmsg.js':1,'kaigi.js':1,'kokoro.js':2,'meal.js':1,'minna.js':2,'report.js':2,'staff.js':7,'voice.js':1,'index.html':16,'touroku.html':1,'taiken.html':1};
t('localStorage に直接書く所がふえていない（ふやす時は、ほかの人に見せるものでないか確かめて LS_N を直す）',()=>{const bad=[];ALL.forEach(([f,s])=>{const n=(s.match(/localStorage\.setItem\(/g)||[]).length;if(n!==(LS_N[f]||0))bad.push(`${f}: ${LS_N[f]||0}→${n}`)});assert.deepStrictEqual(bad,[],'localStorage.setItem の数が変わりました：'+bad.join('、'))});
// ③ コードで使う Firestore のコレクションは、ルールのファイル（リポジトリの外）に match があるものだけ。新しいものは、ルールに足してからここに足す
const COLS=['aiUse','blog','board','boardWho','body','bodyGoal','bookings','checkins','direct','farm','flyer','formFb','gEval','gMsgs','gThanks','gcourse','guests','hana','health','hw','hwRep','items'/*privLogs/{uid}/items*/,'iwai','iwaiMe','kango','kenko','kqcfg','ledger','meals','mgoals','mood','moti','news','pNotes','photo','privLogs','profiles','qrcode','rankAgg','rankWk','reports','requests','rmon','roles','s1on1','sact','salesTalk','scard','screenings','sgoal','shifts','sidea','skills','smeet','snap','sprof','squest','sredeem','sreward','staffNews','staffNow','stask','stats','surveyAns','surveys','taiken','tgift','thanks','trEval','trMsgs','trScore','visits','voice','work'];
t('ルールに match のないコレクションを使っていない（ルールが無いと、エラーで黙って動かない）',()=>{const used=new Set();ALL.forEach(([f,s])=>{for(const m of s.matchAll(/\.collection\(['"`](\w+)['"`]/g))used.add(m[1]);for(const m of s.matchAll(/\.doc\(['"`](\w+)\//g))used.add(m[1])});
  const nw=[...used].filter(k=>!COLS.includes(k));assert.deepStrictEqual(nw,[],'ルールの一覧にないコレクション：'+nw.join('・')+' → firestore_rules_kore_wo_haru.txt に match を足し、CLAUDE.md「Firestoreルール」とここ（COLS）に1行足す')});
// ④ みんなで見る機能（blog・掲示板・写真館）は、ログイン中は Firestore だけに書く。端末の中に入れるのは、ログインしていない見本の時だけ
t('blog・掲示板・写真館：ログイン中は Firestore、端末の中は見本の時だけ（else の中）',()=>{const H=src('index.html');
  assert.ok(/if\(gShared\(\)\)\{sv\.disabled=true;[^]*?await KQG\.put\([^]*?\}\s*\n?\s*else\{if\(file\)BFILE\[x\.id\]=file;if\(img\)x\.img=img;BLOG\(\)\.push\(x\)/.test(H),'blog');
  assert.ok(/if\(bShared\(\)\)\{sb\.disabled=true;[^]*?await KQB\.put\(x\)[^]*?\n\s*else\{if\(vurl\)BVID\[x\.id\]=vurl;BOARD\(\)\.push\(x\)/.test(H),'掲示板');
  assert.ok(/if\(pShared\(\)\)\{sb\.disabled=true;[^]*?await KQP\.put\([^]*?\n\s*else\{if\(vurl\)PVID\[x\.id\]=vurl;PH\.push\(x\)/.test(H),'写真館');
  assert.ok(/if\(bShared\(\)\)\{try\{await KQB\.put\(\{byT:ADMIN\?TN\(\):null,anon:false,cat:'etc',text[^]*?return\}\n\s*BOARD\(\)\.push\(/.test(H),'blogから掲示板に貼る');
  [['BLOG().push(',1],['BOARD().push(',2],['PH.push(',1]].forEach(([k,n])=>assert.strictEqual(H.split(k).length-1,n,k+' の数が変わりました（端末の中に入れるのは見本の時だけ。足す時はログイン中に Firestore へ書くか確かめる）'))});
// ⑤ まだ見本だけの項目（10の新しい冒険の7つ）は、ログイン中は「🔒 見本だけ」にして、届いたように見せない
t('10の新しい冒険：まだ見本だけの7項目は、ログイン中は 🔒 の案内だけ（見本のゲストの一覧を出さない）',()=>{const s=src('quest10.js');
  ['ok','rhy','inv','show','ev','seed','book'].forEach(k=>assert.ok(new RegExp(k+":'").test(s.split('const LOCAL=')[1].split('\n')[0]),k+' が LOCAL にない'));
  assert.ok(s.includes('const lc=LIVE()&&LOCAL[id]')&&s.includes('${lc?locNote(id):body}'));
  assert.ok(s.includes('function invCard(m){const v=m.inv;if(LIVE()||'));assert.ok(s.includes("function showsCard(m){if(LIVE())return '';"));
  assert.ok(s.includes('function seedEvent(){const q=Q();if(q.evSeeded||LIVE())return;'));assert.ok(s.includes('function upEvents(){if(LIVE())return [];'))});
t('「トレーナーに届く」と書いたボタンは、ログイン中は出さない（届かないのに届いたように見せない）',()=>{const s=src('quest10.js');
  assert.ok(s.includes("${LIVE()?lineNote:`<button type=\"button\" class=\"q10btn\" data-want=\"rhy\">"));assert.ok(s.includes(`\${LIVE()?'':'<button type="button" class="q10btn w" data-want="okaeri">`));
  const H=src('index.html');assert.ok(H.includes('<div class="fsh">🎁 プレゼントする</div>${AUTH.on&&AUTH.user?'),'食べもののプレゼント')});
// ⑥ 前の版で端末の中に残ったものは、ログインした時に自動で移す（ボタンの押し忘れでほかの人に見えないままにしない）
t('前の分の自動の引っこし（hikkoshi.js）がログインの時に動く',()=>{const H=src('index.html');assert.ok(H.includes('<script src="hikkoshi.js"></script>'));assert.ok(H.includes('kqHikkoshi.run()'))});
console.log(`\n${ok}項目OK / ${ng}項目NG`);process.exit(ng?1:0);
