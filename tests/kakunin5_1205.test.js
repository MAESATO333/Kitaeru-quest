// 2026-12-05 MITSUさん「キタエル・クエストで、追加で5点」のテスト（SNSの朝ごはん・掲示板にもどる・写真の全体表示・チーム対抗戦・こころの天気）
// GitHubの公開の前に必ず動く。1つでも ✗ なら公開しない。動かし方：TZ=Asia/Tokyo node tests/kakunin5_1205.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');
const R=require('../kqrules.js');
let ok=0,ng=0;const t=(name,fn)=>{try{fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}};
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const H=src('index.html');
// index.html の FOODS・FOODSUB をそのまま読む（本物のデータで確かめる）
const a=H.indexOf('const FOODS=');let i=H.indexOf('{',a),d=0,j=i;for(;j<H.length;j++){if(H[j]==='{')d++;else if(H[j]==='}'){d--;if(!d)break}}
const FOODS=eval('('+H.slice(i,j+1)+')'),SUB=eval('('+H.match(/const FOODSUB=(\{[^\n]*\});/)[1]+')');
const HR=36e5,D=24*HR,NOW=new Date(2026,11,5,12,0).getTime();

// ---- ① SNSの朝ごはん ----
t('①「今日の十勇士の朝ごはん」に、ダンス・パワー・ヨガ・飲み物・お酒・サプリは1年間いちども出ない',()=>{const bad=new Set();
  for(let k=0;k<366;k++){const dt=new Date(2026,0,1+k),key=`${dt.getFullYear()}-${dt.getMonth()+1}-${dt.getDate()}`,f=R.snsMeal(FOODS,SUB,key);assert.ok(f,'選べない日 '+key);
    const x=FOODS[f];if(x.cat&&x.cat!=='sea')bad.add(x.name);if(/ダンス|パワー|ビール|ワイン|ハイボール|サプリ|飲み会/.test(x.name))bad.add(x.name)}
  assert.deepStrictEqual([...bad],[])});
t('① ダンス（前田悟ダンスなど）は食べものではない',()=>{['maeda_d','yuki_d','asami_d'].forEach(k=>assert.ok(!R.isMeal(k,FOODS,SUB),k))});
t('① 野菜・くだもの・海の幸は朝ごはんに出せる',()=>{['carrot','banana','tofu1'].forEach(k=>assert.ok(R.isMeal(k,FOODS,SUB),k));const sea=Object.keys(FOODS).find(k=>FOODS[k].cat==='sea');assert.ok(R.isMeal(sea,FOODS,SUB))});
t('① SNSの下書きは snsMeal を使う（毎日のごほうびの foodOfDay だけで選ばない）・夜の絵の背景は明るい色',()=>{const q=src('quest10.js');assert.ok(/function snsDrafts\(\)\{const fk=\(window\.kqR&&kqR\.snsMeal\(/.test(q));assert.ok(!q.includes('#2a2464'))});

// ---- ② 掲示板・blogの下のボタン ----
t('② 掲示板の下のボタンは「掲示板のトップ」へ（キタ酒場へは行かない）',()=>{assert.ok(H.includes('id="bBack">▲ 掲示板のトップ（最新の書きこみ）にもどる</button>'));assert.ok(H.includes("$('#bBack').onclick=()=>kqPageTop();"));
  assert.ok(!/id="bBack">‹ キタ酒場にもどる/.test(H))});
t('② blogの下のボタンも「blogのトップ」へ',()=>{assert.ok(H.includes('id="bgBack">▲ blogのトップ（最新の記事）にもどる</button>'));assert.ok(H.includes("$('#bgBack').onclick=()=>kqPageTop();"))});
t('② kqPageTop は押した時だけ、見出し（#pghead）まで動かす（ページは描き直さない＝読みこみなし）',()=>{const m=H.match(/function kqPageTop\(\)\{[^\n]*\}/);assert.ok(m);assert.ok(m[0].includes("getElementById('pghead')"));assert.ok(!m[0].includes('render('));assert.ok(!m[0].includes('load'))});

// ---- ③ 写真の全体表示 ----
const Z=src('zoom.js');
t('③ 写真館・掲示板・blog・記念写真の写真が対象',()=>{['.phc img','img.bmed','.bgpost img','.snit img','#snin img'].forEach(x=>assert.ok(Z.includes(x),x))});
t('③ 全体が見える（object-fit:contain）・背景は明るい色（黒にしない）',()=>{assert.ok(/#kqzoom img\{[^}]*object-fit:contain/.test(Z));const bg=Z.match(/#kqzoom\{[^}]*background:rgba\((\d+),(\d+),(\d+)/);assert.ok(bg&&+bg[1]>200&&+bg[2]>200&&+bg[3]>200,'背景が明るい色')});
t('③ 開いても閉じても、うしろの画面は動かさない（scrollTo・body固定なし）',()=>{assert.ok(!/scrollTo|scrollIntoView|overflow:hidden|position=.fixed/.test(Z.replace(/#kqzoom\{[^}]*\}/,'')))});
t('③ zoom.js を読みこみ、アプリのキャッシュにも入っている',()=>{assert.ok(H.includes('<script src="zoom.js"></script>'));assert.ok(src('sw.js').includes("'zoom.js'"))});

// ---- ④ チーム対抗戦 ----
const M=src('minna.js');
t('④ 決めていない週は、先週から3週前まで（決めた週はもう読まない）',()=>{assert.deepStrictEqual(R.teamWeeksToSettle(100,{}),[97,98,99]);assert.deepStrictEqual(R.teamWeeksToSettle(100,{98:{},99:{}}),[97]);assert.deepStrictEqual(R.teamWeeksToSettle(100,{97:{},98:{},99:{}}),[])});
t('④ 前の版で受けとった週（先週の印 mine）は、2回わたさない',()=>{assert.ok(R.teamAlreadyGot(99,{},{wk:99,mine:true}));assert.ok(!R.teamAlreadyGot(99,{},{wk:99,mine:false}));assert.ok(!R.teamAlreadyGot(99,{},{wk:98,mine:true}));assert.ok(R.teamAlreadyGot(99,{99:{got:1}},null))});
t('④ 1位は合計のいちばん多いチーム',()=>{assert.deepStrictEqual(R.teamOrder({a:5,b:30,c:10}),['b','c','a'])});
t('④ ごほうびは「番付を開いた時」だけでなく、ログインの後（boot）と時間割でも決める',()=>{assert.ok(/function boot\(\)\{[^\n]*settle\(\);/.test(M),'boot');assert.ok(/kqAuto\('minna',\(\)=>load\(0\)\.then\(\(\)=>\{settle\(\);/.test(M),'時間割')});
t('④ 1位のメンバーには、お知らせ（ポップアップ）を出す・あらしの時はEXPの話をしない',()=>{assert.ok(M.includes("overlay('🏆 チーム対抗戦 1位！'"));assert.ok(/const calm=!!\(window\.kqStorm&&kqStorm\(\)\)/.test(M))});
t('④ ゲストの番付に「これまでのチーム成績（3週）」（読みこみは増やさない＝S.teamL だけ）',()=>{assert.ok(M.includes('📜 これまでのチーム成績（3週）'));const f=M.slice(M.indexOf('function pastCard'),M.indexOf('const pcss'));assert.ok(!/readWk|\.get\(\)|firestore/.test(f));assert.ok(f.includes('wk-1,wk-2,wk-3'))});
t('④ トレーナーは成長カルテで「受けとりずみ」を確かめられる（stats の weeks.got）',()=>{assert.ok(H.includes('got:!!(S.teamL&&S.teamL[wk]&&S.teamL[wk].got)'));assert.ok(H.includes("受けとりずみ':''}"))});

// ---- ⑤ こころの天気 ----
const L=(...xs)=>xs.map(([daysAgo,s])=>({t:NOW-daysAgo*D,s}));
t('⑤ MITSUさんの場合：あらし→3日かけて記録→最新が第3段階なら「気にかけたい」に出ない',()=>{const w=R.moodWarn(L([3.2,18],[2,12],[1,7],[0.1,3]),0,NOW);assert.ok(!w.warn,JSON.stringify(w));assert.ok(!w.storm)});
t('⑤ 最近3回に2回あらしでも、最新が第3段階なら出ない（前は7日間残った）',()=>{assert.ok(!R.moodWarn(L([3,18],[2,17],[0.1,3]),0,NOW).warn)});
t('⑤ 最新があらし（16〜22）なら出る・20〜22は相談窓口の印',()=>{const w=R.moodWarn(L([1,3],[0.1,16]),0,NOW);assert.ok(w.warn&&w.storm&&!w.sos);assert.ok(R.moodWarn(L([0.1,21]),0,NOW).sos)});
t('⑤ 7日より前のあらしは数えない',()=>{assert.ok(!R.moodWarn(L([8,20]),0,NOW).warn)});
t('⑤ 下がりぎみでも、最新が1〜7段階なら出ない・8段階以下なら出る',()=>{const old=[[20,2],[18,2],[15,3]];assert.ok(!R.moodWarn(L(...old,[2,12],[0.1,6]),0,NOW).warn);assert.ok(R.moodWarn(L(...old,[2,12],[0.1,10]),0,NOW).warn)});
t('⑤ 「話を聞いてもらえますか」のあとに記録がなければ出たまま（人につなぐ優先）',()=>{assert.ok(R.moodWarn(L([1,17]),NOW-HR,NOW).warn);assert.ok(!R.moodWarn(L([1,17],[0.05,3]),NOW-HR*3,NOW).warn)});
t('⑤ kokoro.js は moodWarn だけで決める（数え方は1か所）',()=>{const k=src('kokoro.js');assert.ok(k.includes('window.kqR.moodWarn(g.list,g.help,Date.now())'));assert.ok(!/rec3/.test(k))});
t('⑤ ゲストの画面に段階の番号・「気にかけたい」を出さない（管理ページだけ：ADMIN）',()=>{const k=src('kokoro.js');assert.ok(/function line\(n\)\{[^\n]*if\(!ADMIN\|\|!n\)/.test(k));assert.ok(/async function panel\(re\)\{if\(!ADMIN/.test(k))});

t('版 319（pgnow.js と sw.js が同じ番号）',()=>{assert.ok(src('pgnow.js').includes("const VER='319'"));assert.ok(src('sw.js').includes("kitaeru-v319"))});

console.log(`\n${ok} ✓ / ${ng} ✗`);if(ng)process.exit(1);
