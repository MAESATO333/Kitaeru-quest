// ===== キタエル・クエスト v244：🌈 こころの天気（エイブラハムの感情22段階・MITSUさん 2026-11-27）=====
// 「モチベーションには感情が重要」→ ゲストの今の気持ちを22段階で記録し、相棒が「いまより一段だけ上」の気持ちへ案内する。
// ・ゲスト：冒険者ページ「🌈 こころの天気」。☀️🌤⛅🌧⛈ の5つの天気から言葉をえらぶ（段階の番号はゲストには出さない）
//   ことばで書けば AI（Firebase AI Logic）が近い段階を提案（決めるのは本人。書いた文はこのスマホだけに残る）
// ・トレーニング・レッスンを記録したあと「終わった今の気持ち」を聞く → 前後をくらべて、その人の「元気スイッチ」を学習
//   （スタジオでも Zoom のオンラインでも同じ）
// ・記録のごほうび +5EXP（1日1回。どの気持ちでも同じ＝気持ちに点数はつけない）
// ・16〜22段階：ゲーム扱いにしない。やさしい言葉＋「担当・看護師さんに伝える」（gMsgs）。20〜22段階は相談窓口も出す
// ・Firestore mood/{uid} {uid,name,coach,list[{t,s,c,p,z}],help,last,t}：本人が書く。トレーナー全員と健康管理室が読める（MITSUさん 2026-11-27）
// ・管理タブ「🌈 こころの天気」＋ 成長カルテ・健康管理室のカルテにグラフ
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof gain!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const D=864e5;
const ready=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const FS=()=>firebase.firestore();
const dk=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const now0=()=>Date.now()+((S.dayShift||0)*D);
const hm=t=>{const d=new Date(t);return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`};
const md=t=>{const d=new Date(t);return `${d.getMonth()+1}/${d.getDate()}`};
const isGuest=m=>m&&!ADMIN&&!m.tr;

// ---------- 22段階（番号はトレーナーだけに見せる）----------
// w=ゲストに見せる言葉, e=絵文字, y=似たことば, up=一段上の目標, a=おすすめ（えらべるものから順に）, m=相棒のひとこと
const ST=[null,
 {w:'喜び・感謝・愛',e:'🥰',y:'うれしい・ありがとう・しあわせ・感動',up:'',a:['any'],m:'{n}の今の気持ち、最高だね！その「ありがとう」を、だれかにも分けてあげよう。まわりまで元気になるよ。'},
 {w:'情熱・勇気',e:'🔥',y:'やる気・燃えてる・集中・やりがい',up:'喜び・感謝',a:['lift','machine','cardio'],m:'燃えてるね！その勇気で動いたあと、自分に「ありがとう」って言ってみて。喜びにかわるよ。'},
 {w:'ワクワク・楽しい',e:'🎶',y:'うきうき・元気いっぱい・自分ならできる',up:'情熱・勇気',a:['machine','lift','yoga'],m:'ワクワクしてるね！その気持ちのまま、ちょっと新しいことに挑戦してみよう。'},
 {w:'信頼・安心して任せられる',e:'🤝',y:'ゆったり・見守る・信じてる',up:'ワクワク・楽しい',a:['yoga','cardio'],m:'安心してるね。その安心感があれば、ワクワクはすぐそこ！今日やってみたいことを1つ思いうかべてみて。'},
 {w:'楽観・きっとうまくいく',e:'🌈',y:'前向き・心晴れやか・ポジティブ',up:'信頼・安心',a:['cardio','yoga','lift'],m:'「きっとうまくいく」って思えてるの、すてきだよ。その気持ちを体にもしみこませよう！'},
 {w:'楽しみ・心待ち',e:'🌱',y:'期待・安心して待てる・おだやかな希望',up:'きっとうまくいく',a:['cardio','yoga'],m:'楽しみなことがあるっていいね！その日を思いうかべながら、体もいっしょに準備しよう。'},
 {w:'満足・おだやか',e:'🍵',y:'まあまあ・ほどほど・居心地がいい・平穏',up:'楽しみ・心待ち',a:['yoga','cardio','meal'],m:'おだやかでいい感じ。「これからが楽しみ」って思えることを1つ見つけてみよう。'},
 {w:'退屈・ぼんやり',e:'😶',y:'あきた・時間をもてあます・なんとなく',up:'満足・おだやか',a:['cardio','lift','machine'],m:'ちょっとぼんやりの日かな。体を動かすと、気持ちもいっしょに動きだすよ。5分だけ動いてみよう！'},
 {w:'イライラ・あせり',e:'😤',y:'もどかしい・落ち着かない・空回り',up:'まあいっか、の気持ち',a:['kapala','cardio','yoga'],m:'イライラするよね。まずは大きく息を吐こう。呼吸がととのうと、気持ちもすっと軽くなるよ。'},
 {w:'がっかり・しょんぼり',e:'😞',y:'期待外れ・気落ち・せつない',up:'ほどほどでOKの気持ち',a:['yoga','cardio','kapala'],m:'がっかりしたんだね。それだけ期待してたってこと。今日は小さな「できた」を1つだけ作ろう。'},
 {w:'物足りない・満たされない',e:'🥀',y:'フラストレーション・心残り・むなしい',up:'がっかりがやわらぐ気持ち',a:['meal','yoga','lift'],m:'なにか足りない感じかな。今日できたことを3つ数えてみよう。思ったより、ちゃんとあるよ。'},
 {w:'疑い・信じきれない',e:'🤔',y:'モヤモヤ・引っかかる・誤解された',up:'少しスッキリした気持ち',a:['kapala','cardio'],m:'モヤモヤするね。ぜんぶ信じなくて大丈夫。「これだけは確か」をひとつ見つけよう。'},
 {w:'心配・不安・緊張',e:'😟',y:'胸さわぎ・身構える・ビクビク',up:'「なんとかなるかも」の気持ち',a:['kapala','yoga'],m:'不安なときは、体からほぐそう。ゆっくり呼吸して、肩の力をぬいてね。ぼくもいっしょにいるよ。'},
 {w:'腹が立つ（だれかに）',e:'😠',y:'批判したい・不公平・責めたい',up:'気持ちを外に出してスッキリ',a:['lift','machine','cardio'],m:'腹が立つこと、あったんだね。その気持ちは、汗といっしょに外に出しちゃおう！'},
 {w:'後悔・自分を責める',e:'😣',y:'しくじった・はずかしい・やましい',up:'「次はこうしよう」の気持ち',a:['yoga','kapala'],m:'自分を責めちゃう日もあるよね。ふり返れる{n}は、ちゃんと前に進んでいるよ。'},
 {w:'悲しい・さみしい',e:'😢',y:'孤独・しんどい・泣きたい・心が沈む',low:1,m:'話してくれてありがとう。悲しい日は、無理しなくて大丈夫。ぼくはここにいるよ。'},
 {w:'やり返したい気持ち',e:'💢',y:'仕返し・くやしさが残る・執念',low:1,m:'それだけ傷ついたんだね。その気持ちを、ひとりでかかえこまなくていいよ。'},
 {w:'激しい怒り・爆発しそう',e:'🌋',y:'激怒・キレそう・かっとなる',low:1,m:'すごく苦しい怒りなんだね。まずは深呼吸を3回。安全な場所で、少しだけ休もう。'},
 {w:'ねたみ・くらべてしまう・自分がいや',e:'🌀',y:'嫉妬・劣等感・自己嫌悪・勝ち負け',low:1,m:'くらべちゃう日もあるよね。{n}は{n}のままで大切な人だよ。今日はくらべなくて大丈夫。'},
 {w:'自分には価値がない',e:'🫥',y:'自分を許せない・自信がない・無力',low:1,sos:1,m:'そんなふうに感じているんだね。教えてくれてありがとう。{n}は、ここにいてくれるだけで大切な人だよ。'},
 {w:'どうせ無理・あきらめ',e:'🌫',y:'やる気が出ない・絶望・生きる意味がわからない',low:1,sos:1,m:'とてもつらいんだね。今日は何もがんばらなくていいよ。ひとりでかかえこまないでね。'},
 {w:'こわい・逃げたい・何も感じない',e:'🌑',y:'恐れ・混乱・閉じこもりたい・疎外感',low:1,sos:1,m:'こわくて、つらい気持ちなんだね。いますぐ、信頼できる人に「つらい」と伝えてみてね。'}];
const BANDS=[{k:'sun',e:'☀️',n:'はれ',r:[1,4],c:'#f6b300'},{k:'pale',e:'🌤',n:'はれ時々くもり',r:[5,7],c:'#9ccc3c'},{k:'cloud',e:'⛅',n:'くもり',r:[8,11],c:'#8a9aa6'},{k:'rain',e:'🌧',n:'あめ',r:[12,15],c:'#4a7fc1'},{k:'storm',e:'⛈',n:'あらし',r:[16,22],c:'#7b4fa0'}];
const bandOf=s=>BANDS.find(b=>s>=b.r[0]&&s<=b.r[1])||BANDS[2];
window.KQ_KOKORO={ST,BANDS,bandOf};

const ACT={
 lift:{n:'加圧トレーニング',t:'加圧トレーニングで、汗といっしょに気持ちも流そう'},
 machine:{n:'マシントレーニング',t:'マシントレーニングで、体を思いきり動かそう'},
 yoga:{n:'ヨガのレッスン',t:'ヨガのレッスンで、ゆっくり体と心をほぐそう（オンラインでもできるよ）'},
 kapala:{n:'カパラバティのトレーニング',t:'カパラバティのトレーニングで、呼吸をととのえよう（オンラインでもできるよ）'},
 meal:{n:'食事セラピーのレッスン',t:'食事セラピーのレッスンで、今日のごはんを1つ整えよう'},
 cardio:{n:'有酸素',t:'有酸素で5分だけ歩いたりこいだりしてみよう'},
 any:{n:'',t:'今日の記録をつけて、その気持ちを体にもしみこませよう'}};
const PN=k=>(ACT[k]||{}).n||k;
const canDo=(m,k)=>k==='any'||k==='cardio'||(typeof canRec==='function'?canRec(m,k):true);

// ---------- 相棒 ----------
const bH=str=>{let h=0;for(const c of String(str))h=(h*31+c.codePointAt(0))>>>0;return h};
const heroOf=m=>{const k=m.buddy||HEROES[bH(String(m.id))%HEROES.length].key;return HEROES.find(h=>h.key===k)||HEROES[0]};
const nm=(m,h)=>m.name+(h.key==='broccoli'||h.key==='shoga'?'どの':'さん');

// ---------- 学習：記録の前後でどれだけ上がったか ----------
function learn(list){const L=(list||[]).slice().sort((a,b)=>a.t-b.t),o={};
  for(let i=0;i<L.length;i++){const x=L[i];if(x.c!=='post'||!x.p)continue;let pre=null;
    for(let j=i-1;j>=0;j--){const y=L[j];if(x.t-y.t>12*36e5)break;if(dk(y.t)!==dk(x.t))break;if(y.c!=='post'||y.p!==x.p){pre=y;break}}
    if(!pre)continue;const d=pre.s-x.s;(o[x.p]=o[x.p]||{n:0,sum:0,z:0});o[x.p].n++;o[x.p].sum+=d;if(x.z)o[x.p].z++}
  return Object.keys(o).map(k=>({k,n:o[k].n,avg:o[k].sum/o[k].n,z:o[k].z})).sort((a,b)=>b.avg-a.avg||b.n-a.n)}
window.KQ_KOKORO.learn=learn;
function bestFor(m,list){const L=learn(list).filter(x=>x.avg>0&&x.n>=2&&canDo(m,x.k));return L[0]||null}

// ---------- ローカル記録 ----------
const mine=m=>(m.mood=m.mood||[]);
const todayL=m=>mine(m).filter(x=>dk(x.t)===dk(now0()));
const latest=m=>mine(m).slice().sort((a,b)=>b.t-a.t)[0]||null;

// ---------- Firestore ----------
let pushT=0;
function push(m){if(!ready()||AUTH.role!=='member'||ADMIN||!m||m.tr)return;clearTimeout(pushT);pushT=setTimeout(()=>{
  const uid=AUTH.user.uid,L=mine(m).slice().sort((a,b)=>a.t-b.t).slice(-300).map(x=>{const o={t:x.t,s:x.s,c:x.c||'day'};if(x.p)o.p=x.p;if(x.z)o.z=1;if(x.ai)o.ai=1;return o});
  const last=L[L.length-1]||null;
  FS().doc('mood/'+uid).set({uid,name:m.name||AUTH.name||'',coach:m.coach||'',list:L,last,help:m.moodHelp||0,t:Date.now()}).catch(e=>console.warn('mood',e))},1500)}
setTimeout(()=>{try{const m=me();if(isGuest(m)&&(m.mood||[]).length)push(m)}catch(e){}},9000);

// ---------- 記録する ----------
function record(m,s,ctx,prog,zoom,note,ai){const x={t:Date.now(),s,c:ctx||'day'};if(prog)x.p=prog;if(zoom)x.z=1;if(note)x.n=String(note).slice(0,200);if(ai)x.ai=1;try{x.r=compose(m,s)}catch(e){}
  const first=!todayL(m).length;mine(m).push(x);if(m.mood.length>400)m.mood.splice(0,m.mood.length-400);
  if(first&&!m.moodXp?.[dk(now0())]){m.moodXp={[dk(now0())]:1};try{gain(m,'grit',5,'🌈 こころの天気を記録（ごほうび）')}catch(e){}}
  save();push(m);return x}

// ---------- AI：ことばから段階を提案 ----------
// CLAUDE.md ルール13-8：AIは費用が出るので MITSUさんの承認があるまで使わない（KK_AI=false：ことばの一致でさがす）
const KK_AI=false; // MITSUさん 2026-11-27：AIは仕組みを作るときだけ。動くときは辞書KWで（費用0）
const AIV='12.19.0',AIM=['gemini-2.5-flash','gemini-flash-latest','gemini-2.0-flash'];let AIX=null;
async function aiModel(){if(AIX)return AIX;const [A,B]=await Promise.all([import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-app.js`),import(`https://www.gstatic.com/firebasejs/${AIV}/firebase-ai.js`)]);
  let cfg=null;try{cfg=firebase.app().options}catch(e){}if(!cfg)cfg=await fetch('/__/firebase/init.json').then(r=>r.json());
  const app=(A.getApps().find(a=>a.name==='kqai'))||A.initializeApp(cfg,'kqai');const ai=B.getAI(app,{backend:new B.GoogleAIBackend()});AIX={B,ai,i:0};return AIX}
async function aiGuess(text){if(!ready())throw new Error('login');
  const key='kq-aimood-'+dk(Date.now());let n=0;try{n=+localStorage.getItem(key)||0}catch(e){}if(n>=10){say('🤖 AIのお手伝いは1日10回までです。下の言葉からえらんでね');throw new Error('limit')}
  if(window.KQ_AICAP&&!(await KQ_AICAP.take('photo')))throw new Error('cap');
  const list=ST.slice(1).map((x,i)=>`${i+1}:${x.w}（${x.y}）`).join('\n');
  const P=`あなたはジムのやさしいカウンセラーです。次の「ゲストのひとこと」に一番近い気持ちを、下の22段階（エイブラハムの感情の段階。1がいちばん軽やか、22がいちばん重い）から1つ選んでください。
決めつけず、ことばに素直に。わからなければ7。JSONだけを返す：{"s":数値,"r":"20字以内の理由"}
段階：
${list}
ゲストのひとこと：「${String(text).slice(0,300)}」`;
  const X=await aiModel();let last=null;
  for(let i=X.i;i<AIM.length;i++){try{const mdl=X.B.getGenerativeModel(X.ai,{model:AIM[i],generationConfig:Object.assign({responseMimeType:'application/json',temperature:0.2},/2\.5/.test(AIM[i])?{thinkingConfig:{thinkingBudget:0}}:{})});
    const r=await mdl.generateContent(P);X.i=i;try{localStorage.setItem(key,String(n+1))}catch(e){}
    const o=JSON.parse(r.response.text().replace(/^```(json)?|```$/g,'').trim());const s=Math.round(+o.s);if(s>=1&&s<=22)return {s,r:String(o.r||'').slice(0,40)};throw new Error('bad')}catch(e){last=e;if(!/not.?found|404|unsupported|is not supported/i.test(String(e&&e.message)))break}}
  throw last||new Error('ai')}
// ことばの辞書（MITSUさん 2026-11-27「AIは仕組みを作るときだけ。動くときは決めたルールで」→ 作るときに用意した言葉で、アプリの中だけでさがす・費用0）
const KW=[null,
 'うれしい,嬉しい,しあわせ,幸せ,ありがとう,感謝,感動,最高,大好き,愛してる,満たされ,幸福,ハッピー,至福,感無量,ほっこり,心があたたか,誇らしい,生きててよかった',
 'やる気,燃え,熱い,気合,勇気,挑戦したい,頑張れる,がんばれる,集中,没頭,夢中,闘志,本気,やってやる,絶対やる,テンション高,みなぎ',
 'ワクワク,わくわく,楽しい,たのしい,ウキウキ,うきうき,元気いっぱい,できる気,調子いい,絶好調,ノリノリ,はりきって,いい感じ,気分いい,気分がいい,ルンルン',
 '信頼,安心して任せ,任せられ,ゆったり,ゆだね,委ね,見守,信じてる,頼れる,心強い,落ち着いて',
 'きっと大丈夫,なんとかなる,前向き,ポジティブ,うまくいく,大丈夫そう,晴れやか,明るい気持ち,希望,楽観',
 '楽しみ,待ち遠しい,心待ち,期待,ほっと,安心,ホッと,週末が,明日が',
 'まあまあ,ふつう,普通,ほどほど,おだやか,穏やか,落ち着,満足,のんびり,平和,リラックス,悪くない,居心地',
 '退屈,ひま,暇,つまらない,飽きた,あきた,だるい,ダルい,ぼんやり,ぼーっと,なんとなく,やる気が出ない日,面倒,めんどう,めんどくさい,マンネリ,眠い,ねむい',
 'イライラ,いらいら,あせ,焦,もどかしい,落ち着かない,ムカッ,せかせか,急いで,時間がない,余裕がない,空回り,歯がゆい,ピリピリ,カリカリ',
 'がっかり,ガッカリ,しょんぼり,落胆,残念,期待外れ,失望,へこ,凹,気落ち,せつない,切ない,ショック,うまくいかな,ダメだった,失敗',
 '物足りない,満たされない,むなしい,虚しい,心残り,欠けて,足りない,フラストレーション,モヤッ,不完全燃焼,なんか違う',
 '疑,信じられない,信じきれ,モヤモヤ,もやもや,引っかか,誤解,わかってもらえ,本当かな,怪しい,納得いかない,腑に落ちない',
 '心配,不安,緊張,こわばっ,ドキドキ,どきどき,ビクビク,ソワソワ,そわそわ,胸騒ぎ,気になって眠れ,大丈夫かな,怖いかも,ハラハラ,検査',
 '腹が立,腹立,ムカつく,むかつく,ムカムカ,怒,許せない,ずるい,不公平,あの人のせい,文句,責めたい,納得できない,ふざけ',
 '後悔,反省,自分が悪い,自分のせい,やっちゃった,しくじ,恥ずかし,はずかし,罪悪感,申し訳ない,ごめんなさい,食べ過ぎ,さぼっ,サボっ,また失敗',
 '悲しい,かなしい,さみしい,寂しい,さびしい,孤独,ひとりぼっち,泣きたい,涙,しんどい,つらい,辛い,落ち込,憂鬱,ゆううつ,心が沈,ブルー',
 '仕返し,やり返,復讐,見返して,根に持,恨,うらみ,くやしい,悔しい',
 '激怒,キレ,ブチ切れ,爆発,かっと,カッと,怒鳴,ぶっ飛ばし,イライラが止まらない,我慢の限界',
 'ねたみ,妬,嫉妬,うらやまし,羨まし,比べて,くらべて,劣等感,自己嫌悪,自分が嫌,自分がいや,みじめ,惨め,負けた',
 '価値がない,いなくていい,自分なんて,役に立たない,許せない自分,自信がない,自信ない,無力,存在',
 'どうせ無理,どうせ,あきらめ,諦め,絶望,生きる意味,何もしたくない,やる気が出ない,無気力,もう無理,疲れ果て,消えたい',
 'こわい,怖い,恐怖,逃げたい,閉じこもり,何も感じない,わからない不安,混乱,パニック,ひとりにして,孤立,誰とも会いたくない'].map(x=>x?x.split(','):null);
window.KQ_KOKORO_kw=t=>{const s=kwGuess(t);return s?s+':'+ST[s].w:'none'};
// 2026-11-28 MITSUさん「近い気持ちをさがす が動かない」：ふだんの言い方（疲れた・眠れない・痛い など）で見つからず
// 「見つけられませんでした」になることが多かった → ①ひらがな・カタカナを同じに ②ふだんの言い方を足す（KW2）
// ③候補を3つまで出して本人がえらぶ（ルール15③）。見つからない時は、天気からえらぶよう案内する（文字の似ている度合いで当てるのは、まちがいが多いのでやめた）。AIなし・費用0。
const KW2=[null,
 'よかった,良かった,ほめられ,褒められ,できた！,やった！,楽しかった,充実,スッキリした,すっきりした,気持ちよかった,気持ちいい,生まれ変わ',
 'がんばる,頑張る,がんばった,頑張った,やるぞ,目標,自己ベスト,負けない,燃えて',
 '楽しみにして,新しいこと,やってみたい,元気,調子が良,体が軽い,からだが軽い,すっきり,スッキリ,爽快,そうかい,気分上々',
 'まかせ,任せ,大丈夫だと思,信頼して,安心',
 'なんとかなりそう,前向き,よくなって,良くなって,上向き,いける',
 '楽しみ,予定,旅行,週末,イベント,お出かけ,わくわく',
 '普通,ふつう,いつも通り,いつもどおり,変わらない,まあまあ,特にない,とくにない,ぼちぼち,のんびり,ゆっくり',
 '疲労,ひろう,眠い,ねむい,ねむたい,眠たい,だる,疲れ,つかれ,くたくた,ヘトヘト,へとへと,寝不足,ねぶそく,体が重い,からだが重い,重たい,やる気が出ない,気が乗らない,ゴロゴロ,ごろごろ,暇,ひま',
 '忙しい,いそがしい,バタバタ,ばたばた,時間がな,間に合わ,追われ,詰まって,イラっ,イラッ,いらっ,うるさい,渋滞,待たされ',
 '最悪,さいあく,ついてない,ツイてない,嫌なこと,いやなこと,うまくいかない,うまくいかなかった,できなかった,失敗,ミス,落ちた,負けた,太った,ふとった,体重が増え,増えてた,変わらなかった,効果がない,結果が出ない',
 '物足りない,足りない,もっと,満足できない,何か違う,なんか違う,張り合い,やりがいがない',
 'モヤモヤ,もやもや,わからない,分からない,迷って,まよって,悩んで,なやんで,どうしよう,本当に,ほんとうに',
 '痛い,いたい,痛み,ケガ,けが,怪我,腰,膝,ひざ,肩こり,頭痛,ずつう,具合,体調,病院,検査,眠れない,ねむれない,寝れない,不安,心配,緊張,こわい気がする,ドキドキ',
 '腹立つ,はらたつ,むかつく,ムカつく,怒っ,おこっ,頭にくる,あたまにくる,イライラする,ケンカ,けんか,喧嘩',
 '食べすぎ,食べ過ぎ,たべすぎ,飲みすぎ,飲み過ぎ,のみすぎ,サボった,さぼった,休んじゃった,行けなかった,いけなかった,ダメだ,だめだ,自分のせい,反省',
 '悲しい,かなしい,さみしい,寂しい,さびしい,泣い,ないた,つらい,辛い,しんどい,落ち込,おちこ,元気が出ない,元気がない,気分が沈',
 '悔しい,くやしい,見返し,仕返し,やり返',
 'キレそう,キレた,爆発,激怒,許せない,ゆるせない',
 'うらやましい,羨ましい,比べ,くらべ,あの人は,私なんか,わたしなんか,嫌い,きらい,自己嫌悪',
 '自信がない,自信ない,価値,役に立たない,だめな人,ダメな人,必要とされ',
 'もう無理,もうむり,あきらめ,諦め,どうでもいい,何もしたくない,なにもしたくない,消えたい,きえたい,生きる意味',
 'こわい,怖い,逃げたい,にげたい,パニック,何も感じない,なにも感じない,会いたくない,ひとりにして'].map(x=>x?x.split(','):null);
const hira=s=>String(s||'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s　、。！!？?…・「」（）()]/g,'').toLowerCase();
let WL=null;// 段階ごとのことば（ひらがなにそろえたもの）
function wl(){if(WL)return WL;WL=ST.map((x,i)=>{if(!x)return null;const a=(x.w+'・'+x.y).split(/[・（）()]/).map(w=>w.trim()).filter(w=>w.length>=2).concat(KW[i]||[],KW2[i]||[]);return [...new Set(a.map(hira).filter(w=>w.length>=2))]});return WL}
// 点数の高い順に段階を返す（ことばの一致だけ）
function kwRank(text){const t=hira(text);if(t.length<2)return [];const L=wl(),sc=[];
  L.forEach((ws,i)=>{if(!ws)return;let v=0;ws.forEach(w=>{if(t.includes(w))v+=w.length+(i>=20?2:0)});if(v)sc.push([i,v])});
  return sc.sort((a,b)=>b[1]-a[1]||b[0]-a[0]).map(x=>x[0])}
// ことばだけでの見当（いちばん近い1つ）
function kwGuess(text){return kwRank(text)[0]||0}
// ---------- 返事（相棒）----------
// CLAUDE.md ルール13：毎回ちがう文（パーツの組み合わせ・1段階ごとに1000通り以上）、EXPにふれて次へのワクワク、心理に配慮。AIは使わない。
// 文は記録した時に1回だけ作って、その記録（x.r：この端末だけ）に残す。この端末で最近の300通と同じ組み合わせは選ばない。
const OPEN={
 up:['わぁ、いい天気！','その気持ち、こっちまで伝わってきたよ！','いいねいいね〜！','キラキラしてる！✨','ミドリ村まで明るくなったよ！','うれしいなあ！','そのまま、そのまま！','おおっ、いい流れ！','にっこりしちゃった😊','ナイスな気持ち！','聞かせてくれてありがとう！','ばっちりだね！'],
 mid:['教えてくれてありがとう。','そっか、そんな日なんだね。','うんうん、わかるよ。','そういう日もあるよね。','ちゃんと気づけてえらい！','話してくれてうれしいよ。','気持ちに名前をつけられたら、もう半分前進だよ。','大丈夫、ぼくがついてるよ。','くもりの日も、空の上はいつも晴れてるんだ。','正直にえらべた{n}、かっこいいよ。','一歩ずつでいいからね。','ここからいっしょに、少しずつ。'],
 low:['教えてくれて、ほんとうにありがとう。','そっか…。そばにいるよ。','えらんでくれただけで、じゅうぶんだよ。','いまは、そのままで大丈夫。','ゆっくり息をしよう。ぼくもいっしょに。','話してくれて、ぼくはうれしいよ。','がんばらなくていい日だよ。','{n}は、ひとりじゃないよ。','ここは、いつでも{n}の居場所だよ。','今日は、自分にやさしくしてあげてね。','あったかい飲み物でも飲もうか。','いっしょに、ひと休みしよう。']};
const LEAD=['いま{x}EXPの{n}、Lv{nx}まであと{r}EXPだよ！','次のLv{nx}まであと{r}EXP。気持ちが上がると、からだもよく動くよ！','{x}EXPまで来たんだね。ここまで続けた{n}、本当にすごい！','Lv{lv}の{n}、あと{r}EXPでレベルアップ！ 見えてきたね！','気持ちを記録するのも冒険のうち。Lv{nx}まであと{r}EXP！','{n}の{x}EXPは、毎日の小さな一歩の合計だよ。','あと{r}EXPでLv{nx}！ 今日の一歩で近づけるかも！','いい気分で動いた日は、EXPもぐんと育つよ。いま{x}EXP！','Lv{lv}→Lv{nx}まで、のこり{r}EXP。いっしょに行こう！','{n}の冒険は、まだまだこれから。次はLv{nx}だ！'];
const CLOSE=['今日もいっしょに楽しもうね！','{n}のペースで、いこうね。','ぼくはずっと応援してるよ！','トレーナーのみんなも見守ってるよ。','また気持ちを教えてね！','小さな一歩で、じゅうぶんだよ。','終わったら、また気持ちを聞かせてね！','今日の{n}に、花マル🌸！','できたら自分をほめてあげてね。','明日の{n}も、きっと笑ってるよ。'];
const LOWL=['気持ちに順番はないよ。いまのままで、大切な{n}だよ。','今日は、何かをがんばらなくても大丈夫。','つらい気持ちは、話すと少し軽くなることがあるよ。','ジムには、話を聞いてくれる人がたくさんいるよ。','深呼吸を3回。吸って…はいて…。それだけで、えらいよ。','あたたかくして、ゆっくり休もうね。','体を少し伸ばすだけでも、心がほどけることがあるよ。','{n}の気持ちを、だれも責めたりしないよ。','いつでも、ここで待ってるよ。','ほんの少しでも「ほっ」とできる時間がありますように。'];
const LOWC=['ぼくは、ずっと{n}の味方だよ。','また、気持ちを教えてね。','無理しないでね。','そばにいるよ。','ゆっくりで、大丈夫。','いつでも話してね。','{n}が大切だよ。','今日はここまでで、じゅうぶん。','ひとりでかかえこまないでね。','また会えるのを楽しみにしてるよ。'];
const HK='kq-kkhist';const hist=()=>{try{return JSON.parse(localStorage.getItem(HK)||'[]')}catch(e){return []}};
const remember=k=>{try{const h=hist();h.push(k);while(h.length>300)h.shift();localStorage.setItem(HK,JSON.stringify(h))}catch(e){}};
const rnd=n=>Math.floor(Math.random()*n);const fill=(s,v)=>s.replace(/\{(\w+)\}/g,(a,k)=>v[k]!=null?v[k]:a);
function compose(m,s){const x=ST[s],h=heroOf(m),n=nm(m,h);let X=0,lv=1,r=1;try{X=Math.round(total(m));const L=levelOf(X);lv=L.lv;r=Math.max(1,(L.need-L.into)||1)}catch(e){}
  const v={n,x:X,lv,nx:lv+1,r},b=x.low?'low':s<=7?'up':'mid',O=OPEN[b],M=x.low?LOWL:LEAD,C=x.low?LOWC:CLOSE,H=new Set(hist());
  let key='',ia=0,ib=0,ic=0;for(let t=0;t<12;t++){ia=rnd(O.length);ib=rnd(M.length);ic=rnd(C.length);key=`${s}.${ia}.${ib}.${ic}`;if(!H.has(key))break}remember(key);
  const core=x.m.replace(/\{n\}どの/g,m.name+'どの').replace(/\{n\}/g,n);
  return fill(`${O[ia]} ${core} ${M[ib]} ${C[ic]}`,v)}
window.KQ_KOKORO.count=()=>ST.slice(1).map(x=>x.low?OPEN.low.length*LOWL.length*LOWC.length:OPEN.up.length*LEAD.length*CLOSE.length);
function reply(m,s,rec){const x=ST[s],h=heroOf(m);const text=(rec&&rec.r)||compose(m,s);
  let act=null;if(!x.low){const b=bestFor(m,m.mood);const pool=(x.a||[]).filter(k=>canDo(m,k));act=b&&(x.a||[]).includes(b.k)?b.k:(b&&s>=8?b.k:(pool[0]||'cardio'))}
  return {h,text,act,goal:x.low?'ほっとできる時間を、少しだけ':x.up}}

// ---------- 画面：えらぶシート ----------
function css(){if(document.getElementById('kkrcss'))return;const st=document.createElement('style');st.id='kkrcss';st.textContent=`
.kkr{margin:10px 0 12px;border:2px solid #b9dd7a;border-radius:16px;background:linear-gradient(180deg,#fbfff2,#fff);padding:12px 12px 10px}
.kkr h3{margin:0 0 6px;font-size:16px;display:flex;align-items:center;gap:6px}.kkr h3 small{font-weight:600;color:#6b7a5a;font-size:11px;margin-left:auto}
.kkr .kknow{display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:8px;border:1px solid #e3eccd}
.kkr .kkbig{font-size:34px;line-height:1}.kkr .kkw{font-weight:800;font-size:15px}.kkr .kkt{font-size:11px;color:#777}
.kkr .kkh{display:flex;gap:8px;align-items:flex-start;margin-top:8px}.kkr .kkh canvas{width:52px;height:52px;flex:none;image-rendering:pixelated}
.kkr .kkh p{margin:0;background:#fff;border:1px solid #e3eccd;border-radius:12px;padding:8px 10px;font-size:13.5px;line-height:1.55}
.kkr .kkgoal{margin:8px 0 0;font-size:13px;background:#fff7d6;border-radius:10px;padding:6px 9px}.kkr .kkgoal b{color:#a35b00}
.kkr .kkact{margin:6px 0 0;font-size:13px;background:#eef7ff;border-radius:10px;padding:6px 9px}
.kkr .kkstrip{display:flex;gap:2px;margin-top:8px;overflow:hidden}.kkr .kkstrip span{flex:1;text-align:center;font-size:15px;min-width:0}.kkr .kkstrip i{display:block;font-style:normal;font-size:9px;color:#999}
.kkr .kkbtn{display:block;width:100%;margin-top:9px;border:0;border-radius:12px;padding:11px;font-weight:800;font-size:15px;background:#5aa52a;color:#fff;cursor:pointer}
.kkr .kksw{margin-top:8px;font-size:12.5px;background:#f3fbe6;border-radius:10px;padding:6px 9px}
.kkr .kkhelp,.kksheet .kkhelp{margin-top:8px;background:#f6f0fb;border:1px solid #dccbee;border-radius:12px;padding:9px;font-size:13px;line-height:1.6}
.kkhelp button{margin:4px 4px 0 0;border:1px solid #9b7bc4;background:#fff;color:#5b3a8a;border-radius:10px;padding:7px 10px;font-weight:700;cursor:pointer;font-size:13px}
.kkhelp .kktel{display:block;margin-top:6px;font-size:12.5px}.kkhelp .kktel a{color:#5b3a8a;font-weight:800}
#kksh{position:fixed;inset:0;background:rgba(30,40,20,.45);z-index:9500;display:flex;align-items:flex-end;justify-content:center}
#kksh[hidden]{display:none}
.kksheet{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 14px 22px;box-sizing:border-box}
.kksheet h3{margin:0 0 4px;font-size:17px}.kksheet .kksub{font-size:12.5px;color:#666;margin:0 0 8px}
.kkbands{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:8px}
.kkbands button{border:2px solid #e2e2e2;background:#fafafa;border-radius:12px;padding:6px 2px;cursor:pointer;font-size:11px;font-weight:700;color:#444;line-height:1.25}
.kkbands button b{display:block;font-size:24px}.kkbands button.on{border-color:var(--bc);background:#fff;box-shadow:0 0 0 2px var(--bc) inset}
.kkst{display:grid;gap:6px}.kkst button{display:flex;gap:9px;align-items:center;text-align:left;border:1.5px solid #e4e4e4;background:#fff;border-radius:12px;padding:8px 10px;cursor:pointer}
.kkst button b{font-size:24px;flex:none}.kkst button span{font-weight:800;font-size:14px}.kkst button small{display:block;font-weight:500;color:#888;font-size:11.5px}
.kkst button.sel{border-color:#5aa52a;background:#f2fbe8}
.kkai{margin:10px 0 4px;border-top:1px dashed #ddd;padding-top:9px}.kkai textarea{width:100%;box-sizing:border-box;min-height:54px;border-radius:10px;border:1px solid #ccc;padding:7px;font-size:14px}
.kkai .kkrow{display:flex;gap:6px;margin-top:5px;align-items:center;flex-wrap:wrap}.kkai .kkrow button{border:1px solid #5aa52a;background:#fff;color:#2f6b12;border-radius:10px;padding:7px 10px;font-weight:700;cursor:pointer}
.kkai small{color:#888;font-size:11px}.kkaim{font-size:13px;color:#2f6b12;margin-top:4px}.kkcand{margin-top:4px}.kkcand button{font:inherit;font-size:13px;margin:3px 4px 0 0;padding:4px 10px;border:1.5px solid #9ccc3c;border-radius:999px;background:#fff;color:#2f6b12}
.kkzoom{display:flex;gap:6px;margin:4px 0 8px}.kkzoom button{flex:1;border:1.5px solid #ddd;background:#fff;border-radius:10px;padding:7px;font-weight:700;cursor:pointer;font-size:13px}.kkzoom button.on{border-color:#4a7fc1;background:#eef5ff}
.kkok{display:flex;gap:6px;margin-top:10px}.kkok button{flex:1;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:15px;cursor:pointer}
.kkok .go{background:#5aa52a;color:#fff}.kkok .go:disabled{background:#c8d8bb}.kkok .no{background:#eee;color:#555;flex:.5}
.kklogbar{display:flex;align-items:center;gap:8px;margin:6px 0 10px;background:#fbfff2;border:1.5px dashed #b9dd7a;border-radius:12px;padding:8px 10px;font-size:13px;cursor:pointer}
.kklogbar b{margin-left:auto;color:#2f6b12;white-space:nowrap}
/* 管理 */
.kkadm .kkl{display:grid;gap:7px;margin-top:8px}.kkadm .kkg{border:1px solid #e6e6e6;border-radius:12px;padding:8px 10px;background:#fff}
.kkadm .kkg.warn{border-color:#c9a3e6;background:#fbf6ff}.kkadm .kkg .kkgh{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.kkadm .kkg .kkgh b{font-size:14.5px}
.kkadm .tag{font-size:11px;border-radius:8px;padding:1px 6px;background:#eee}.kkadm .tag.sos{background:#7b4fa0;color:#fff}.kkadm .tag.dn{background:#ffe1d6;color:#a33}.kkadm .tag.up{background:#e2f5d2;color:#2f6b12}
.kkadm .kkhint{font-size:12.5px;color:#555;margin-top:4px;line-height:1.5}.kkadm .kksum{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.kkadm .kksum span{font-size:12px;background:#f3f3f3;border-radius:8px;padding:3px 7px}
.kkadm .kkf{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}.kkadm .kkf button{width:auto;display:inline-block;margin:0;border:1px solid #ccc;background:#fff;border-radius:9px;padding:4px 9px;font-size:12px;cursor:pointer}.kkadm .kkf button.on{background:#5aa52a;color:#fff;border-color:#5aa52a}
.kkchart{width:100%;height:auto;display:block;margin-top:5px}
/* 成長カルテ・健康管理室のカルテは1人分だけなので、横はばいっぱいに（2026-12-03 MITSUさん①） */
.kkadm .kkl.kkone{grid-template-columns:1fr}.kkadm .kkl.kkone .kkg{max-width:none}
.kkline{display:block;margin:4px 0;padding:6px 10px;border-radius:10px;background:#f6f0fb;color:#5b3a8a;font-weight:700;font-size:13px;cursor:pointer;border:1px solid #dccbee;text-align:left;width:100%;box-sizing:border-box}
`;document.head.appendChild(st)}

function helpBox(m,s,where){const x=ST[s];if(!x||!x.low)return '';const coach=m.coach&&TRAINERS.includes(m.coach)&&m.coach!==SITE_ADMIN?m.coach:'';
  return `<div class="kkhelp">🫶 <b>ひとりでかかえこまないでね。</b><br>333GYMには健康管理室があって、看護師さんがいつでも相談にのってくれます。話したくなったら、ボタンを押すだけで伝わります（気持ちの内容は送られません）。
   <div>${coach?`<button type="button" data-kkhelp="${E(coach)}">💌 担当の${E(coach)}さんに伝える</button>`:`<button type="button" data-kkhelp="all">💌 トレーナーに伝える</button>`}<button type="button" data-kkhelp="團野有花">🩺 看護師の團野さんに伝える</button></div>
   ${x.sos?`<span class="kktel">📞 いますぐ話したいときは（無料・秘密は守られます）<br>・よりそいホットライン <a href="tel:0120279338">0120-279-338</a>（24時間）<br>・こころの健康相談統一ダイヤル <a href="tel:0570064556">0570-064-556</a></span>`:''}</div>`}
async function sendHelp(m,to,btn){if(!ready()||AUTH.role!=='member'){say('ログインすると、トレーナーに伝えられます。ジムで直接声をかけてもらっても大丈夫だよ');return}
  const uid=AUTH.user.uid,gname=m.name||AUTH.name||'';
  const it={uid,gname,dir:'g2t',from:gname,fromUid:uid,owner:false,tr:to,kind:'msg',text:'🌈 少し話を聞いてもらえますか？（こころの天気から）',t:Date.now(),readG:0,readT:{}};
  if(btn)btn.disabled=true;try{const rr=await FS().collection('gMsgs').add(it);/* 担当トレーナーのスマホ通知・LINEメニューにも */try{if(window.kqLineNotify)kqLineNotify(rr.id)}catch(e){}m.moodHelp=Date.now();save();push(m);say(`💌 ${to==='all'?'トレーナー':to==='團野有花'?'看護師の團野さん':to+'さん'}に伝えました。声をかけてもらえるからね`);if(btn)btn.textContent='✅ 伝えました'}
  catch(e){alert('送れませんでした：'+(e.code||e.message));if(btn)btn.disabled=false}}
function bindHelp(box,m){box.querySelectorAll('[data-kkhelp]').forEach(b=>b.onclick=()=>sendHelp(m,b.dataset.kkhelp,b))}

let SH={s:0,band:'',ctx:'day',prog:'',zoom:0,note:'',ai:0};
function openSheet(ctx,prog){css();const m=me();if(!m)return;SH={s:0,band:'',ctx:ctx||'day',prog:prog||'',zoom:0,note:'',ai:0};
  let d=document.getElementById('kksh');if(!d){d=document.createElement('div');d.id='kksh';document.body.appendChild(d);d.onclick=e=>{if(e.target===d)close()}}
  d.hidden=false;draw()}
window.kqKokoroOpen=openSheet;
function close(){const d=document.getElementById('kksh');if(d)d.hidden=true}
function draw(){const d=document.getElementById('kksh'),m=me();if(!d||!m)return;
  const title=SH.ctx==='post'?`おつかれさま！ ${E(PN(SH.prog))}が終わった、今の気持ちは？`:SH.ctx==='pre'?'始める前の、今の気持ちは？':'🌈 今の気持ちは、どの天気？';
  const b=SH.band&&BANDS.find(x=>x.k===SH.band);
  d.innerHTML=`<div class="kksheet" role="dialog" aria-label="こころの天気"><h3>${title}</h3><p class="kksub">いちばん近いものを1つ。正解はないよ。どんな気持ちも大切な気持ちです。</p>
   ${SH.ctx==='post'?`<div class="kkzoom"><button type="button" data-kkz="0" class="${SH.zoom?'':'on'}">🏠 スタジオで</button><button type="button" data-kkz="1" class="${SH.zoom?'on':''}">💻 オンラインで</button></div>`:''}
   <div class="kkbands">${BANDS.map(x=>`<button type="button" data-kkb="${x.k}" style="--bc:${x.c}" class="${SH.band===x.k?'on':''}"><b>${x.e}</b>${x.n}</button>`).join('')}</div>
   ${b?`<div class="kkst">${ST.map((x,i)=>x&&i>=b.r[0]&&i<=b.r[1]?`<button type="button" data-kks="${i}" class="${SH.s===i?'sel':''}"><b>${x.e}</b><span>${E(x.w)}<small>${E(x.y)}</small></span></button>`:'').join('')}</div>`:'<p class="kksub">↑ 天気をえらぶと、気持ちのことばが出ます</p>'}
   ${SH.s&&ST[SH.s].low?helpBox(m,SH.s):''}
   <div class="kkai"><b style="font-size:13px">✍ ことばで書いてもOK</b><textarea id="kkta" placeholder="例：仕事でうまくいかなくて、ちょっとモヤモヤしてる">${E(SH.note)}</textarea>
    <div class="kkrow"><button type="button" id="kkaibt">🔍 近い気持ちをさがす</button><small>書いた文は このスマホだけに残ります</small></div><div class="kkaim" id="kkaim"></div></div>
   <div class="kkok"><button type="button" class="no" id="kkno">${SH.ctx==='day'?'とじる':'あとで'}</button><button type="button" class="go" id="kkgo" ${SH.s?'':'disabled'}>${SH.s?`${ST[SH.s].e} これにする`:'えらんでね'}</button></div></div>`;
  d.querySelectorAll('[data-kkb]').forEach(x=>x.onclick=()=>{SH.band=x.dataset.kkb;keep();draw()});
  d.querySelectorAll('[data-kks]').forEach(x=>x.onclick=()=>{SH.s=+x.dataset.kks;SH.ai=0;keep();draw()});
  d.querySelectorAll('[data-kkz]').forEach(x=>x.onclick=()=>{SH.zoom=+x.dataset.kkz;keep();draw()});
  bindHelp(d,m);
  const ta=d.querySelector('#kkta');ta.oninput=()=>{SH.note=ta.value};
  d.querySelector('#kkno').onclick=()=>{if(SH.ctx==='post'){m.moodSkip=m.moodSkip||{};m.moodSkip[dk(now0())+SH.prog]=1;save()}close()};
  d.querySelector('#kkaibt').onclick=async e=>{const btn=e.currentTarget,t=ta.value.trim(),out=d.querySelector('#kkaim');SH.note=ta.value;
    if(t.length<2){out.textContent='✍ 上の欄に、いまの気持ちを2文字以上 書いてから押してね';ta.focus({preventScroll:true});return}btn.disabled=true;out.textContent='🔍 さがしています…';
    let g=null,R=[];try{if(!KK_AI)throw 0;g=await aiGuess(t)}catch(er){R=kwRank(t);if(R[0])g={s:R[0],r:'ことばから見つけました',kw:1}}
    if(!g){out.textContent='ぴったりの気持ちが見つかりませんでした。上の天気から、近いものをえらんでね';btn.disabled=false;return}
    SH.s=g.s;SH.band=bandOf(g.s).k;SH.ai=g.kw?0:1;SH.cand=R.slice(1,3);keep();draw();const o2=document.getElementById('kkaim');
    if(o2){o2.innerHTML=`${SH.ai?'🤖':'🔍'}「${ST[g.s].e} ${E(ST[g.s].w)}」かな？ ちがったら、ほかのをえらんでね${SH.cand.length?`<div class="kkcand">ほかの候補：${SH.cand.map(i=>`<button type="button" data-kkc="${i}">${ST[i].e} ${E(ST[i].w)}</button>`).join('')}</div>`:''}`;
      o2.querySelectorAll('[data-kkc]').forEach(b=>b.onclick=()=>{const i=+b.dataset.kkc;SH.s=i;SH.band=bandOf(i).k;SH.ai=0;keep();draw();const o3=document.getElementById('kkaim');if(o3)o3.textContent=`🔍「${ST[i].e} ${ST[i].w}」をえらびました`})}};
  d.querySelector('#kkgo').onclick=()=>{if(!SH.s)return;const s=SH.s;record(m,s,SH.ctx,SH.prog,SH.zoom,SH.note,SH.ai);close();
    const x=ST[s];if(x.low)setTimeout(()=>say('🫶 教えてくれてありがとう。'),50);
    try{if(tab==='hero')render();else placeLogBar()}catch(e){}
    if(SH.ctx!=='day'||tab!=='hero')showReply(m,s)}}
function keep(){const ta=document.getElementById('kkta');if(ta)SH.note=ta.value}
// 記録画面などで選んだあとの返事
function showReply(m,s){const r=reply(m,s,latest(m)),x=ST[s];let d=document.getElementById('kksh');if(!d)return;d.hidden=false;
  d.innerHTML=`<div class="kksheet"><h3>${x.e} ${E(x.w)}</h3><div class="kkr" style="border:0;padding:0;background:none">${replyHTML(m,s,r)}</div><div class="kkok"><button type="button" class="go" id="kkfin">${x.low?'ありがとう':'うん！'}</button></div></div>`;
  bindHelp(d,m);d.querySelector('#kkfin').onclick=close}
function replyHTML(m,s,r){const x=ST[s];return `<div class="kkh"><canvas data-hero="${r.h.key}" width="52" height="52"></canvas><p><b>${E(r.h.name)}より</b><br>${E(r.text)}</p></div>
  ${r.goal?`<div class="kkgoal">🪜 今日の目標：一段だけ上の「<b>${E(r.goal)}</b>」${x.low?'':'の気持ちへ'}</div>`:''}
  ${r.act?`<div class="kkact">👉 ${E((ACT[r.act]||ACT.any).t)}</div>`:''}${helpBox(m,s)}`}

// ---------- 冒険者ページのカード ----------
function card(){if(tab!=='hero')return;const v=document.getElementById('view');if(!v)return;const m=me();if(!m)return;if(ADMIN&&!m.tr&&!m.mood)return;
  if(document.getElementById('kkr'))return;css();
  const w=document.createElement('div');w.id='kkr';w.className='kkr';const l=latest(m),tl=todayL(m);
  const days=[];for(let i=13;i>=0;i--){const k=dk(now0()-i*D);const a=mine(m).filter(x=>dk(x.t)===k).sort((p,q)=>q.t-p.t)[0];days.push({k,a,i})}
  const strip=`<div class="kkstrip" aria-label="14日のこころの天気">${days.map(o=>`<span title="${o.k}">${o.a?bandOf(o.a.s).e:'・'}<i>${o.i===0?'今日':o.i%7===0?md(dk(now0()-o.i*D).replace(/-/g,'/')):''}</i></span>`).join('')}</div>`;
  const sw=bestFor(m,m.mood);
  let body='';
  if(tl.length){const x=tl.slice().sort((a,b)=>b.t-a.t)[0],s=x.s;body=`<div class="kknow"><span class="kkbig">${bandOf(s).e}</span><div><div class="kkw">${ST[s].e} ${E(ST[s].w)}</div><div class="kkt">今日 ${hm(x.t)} ${x.c==='post'?`・${E(PN(x.p))}のあと`:''}${x.z?'（オンライン）':''}</div></div></div>${replyHTML(m,s,reply(m,s,x))}`}
  else body=`<p style="margin:2px 0 0;font-size:13.5px">今日の気持ちを、天気でおしえてね。${E(heroOf(m).name)}が、今より一段だけ軽い気持ちになれるお手伝いをするよ。<br><small style="color:#888">1日1回 +5EXP（どの気持ちでも同じ）</small></p>`;
  w.innerHTML=`<h3>🌈 こころの天気<small>${l?'最近14日':''}</small></h3>${body}${mine(m).length?strip:''}
   ${sw?`<div class="kksw">✨ <b>${E(m.name)}さんの元気スイッチ</b>：${E(PN(sw.k))}のあと、気持ちが平均 ${sw.avg.toFixed(1)}段 軽くなっています（${sw.n}回）</div>`:mine(m).filter(x=>x.c==='post').length?'':`<div class="kksw" style="background:#f7f7f7">🔍 トレーニング・レッスンの前と後に気持ちをえらぶと、${E(m.name)}さんの「元気スイッチ」を見つけていくよ</div>`}
   <button type="button" class="kkbtn" id="kkopen">${tl.length?'🌈 気持ちが変わったら、もう一度えらぶ':'🌈 今の気持ちをえらぶ'}</button>`;
  const a=document.getElementById('bmsg')||document.getElementById('snapgo')||v.querySelector('.scene');a?a.after(w):v.prepend(w);
  w.querySelector('#kkopen').onclick=()=>openSheet('day');bindHelp(w,m)}

// ---------- 記録画面：始める前の気持ち ----------
function placeLogBar(){if(tab!=='log')return;const v=document.getElementById('view'),m=me();if(!v||!isGuest(m))return;css();let b=document.getElementById('kklogbar');
  const t=todayL(m);if(t.length){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='kklogbar';b.className='kklogbar';b.innerHTML='🌈 始める前の気持ちをえらぶと、終わったあとと比べて「元気スイッチ」が見つかるよ<b>えらぶ ›</b>';b.onclick=()=>openSheet('pre');v.prepend(b)}}

// ---------- 記録したら「終わった今の気持ち」----------
const _g=gain;
gain=function(m,stat,xp,text,extra){const f0=(S.feed||[])[0];const r=_g.apply(this,arguments);
  try{if(isGuest(m)&&m.id===S.current&&!(extra&&extra.by)&&typeof tab!=='undefined'&&tab==='log'&&(S.feed||[])[0]!==f0&&!/こころの天気/.test(text||'')){
    const p=typeof logType!=='undefined'?logType:'';const key=dk(now0())+p;const done=mine(m).some(x=>x.c==='post'&&x.p===p&&dk(x.t)===dk(now0()));
    if(p&&p!=='in'&&!done&&!(m.moodSkip&&m.moodSkip[key]))setTimeout(()=>openSheet('post',p),1300)}}catch(e){console.warn('kokoro',e)}
  return r};

// ---------- 感情22段階マニュアル（MITSUさん 2026-11-27・トレーナー／看護師／社員だけ。ゲストには出さない）----------
// 段階はスタッフが心の中で使う地図。お客様に「第○段階です」とは言わない。1段階だけ上げる一言を用意する。AIなし（費用0）。
const MAN22=[null,['喜び・感謝・自由・愛・パワー','喜び・幸福・感動・感謝・自信・安心'],['情熱','興奮・勇気・やる気・没頭'],['熱意・やる気・幸福感','楽しさ・期待・ワクワク'],['ポジティブな期待・信念','信頼・委ねる・安心して任せる'],['楽観','希望・きっとうまくいく'],['ポジティブな期待','心待ち・安心して待てる'],['満足','まあまあ・平穏・安定'],['退屈','飽きる・無関心・ぼんやり'],['イライラ・焦燥感','焦り・苛立ち・もどかしさ'],['落胆','がっかり・失望・しょんぼり'],['不満','満たされない・物足りなさ'],['疑い','不信感・信じきれない・誤解された'],['心配','不安・警戒・緊張・身構える'],['非難（他者への怒り）','怒り・恨み・被害感・責めたい'],['落胆（自責）','後悔・罪悪感・恥ずかしさ'],['落ち込み・憂鬱','悲しみ・孤独・しんどい'],['復讐','仕返し・執念'],['怒り（自己・他者）','激怒・キレる・かっとなる'],['憎しみ・自己嫌悪','ねたみ・嫉妬・劣等感・比較'],['罪悪感・無価値感','自分には価値がない・自分を許せない'],['無力感・うつ状態','絶望・諦め・どうせ無理'],['恐れ・悲嘆・絶望・無気力','恐怖・逃げたい・閉じこもりたい']];
// あと1段階上げる一言（スタッフがゲストにそのまま言える話し言葉）。19〜22は看護師（健康管理室）につなぐ
const UP1=[null,'その気持ち、すてきですね。今日いちばん良かったこと、教えてもらえますか？','その勢い、最高です。終わったら、がんばった自分に「ありがとう」を言ってあげましょう。','楽しそうで私もうれしいです。今日いちばん燃えたい種目を1つ決めましょうか。','任せてもらえてうれしいです。今日はちょっと楽しい新メニューも入れてみましょう。','その「きっとうまくいく」、本当にそうなりますよ。今日はどこを一緒に伸ばしましょうか。','楽しみがあるっていいですね。その日に向けて、今日は何を整えたいですか？','いい感じですね。次に楽しみにしたいことを、1つ一緒に決めませんか？','今日は5分だけ体を動かしてみましょう。終わったあと気分がどう変わるか、一緒に見たいです。','焦りますよね。まずは一緒に大きく息を吐きましょう。今日はここまでできれば十分です。','がっかりするのは、それだけ本気だったからですね。今日は小さな「できた」を1つ作りましょう。','物足りない感じなんですね。今日できたことを3つ、一緒に数えてみませんか？','モヤモヤしますよね。全部信じなくて大丈夫です。「これだけは確か」を1つ一緒に見つけましょう。','不安なこと、よかったら全部聞かせてください。そのうえで、安心できることを1つお伝えしますね。','それは腹が立ちますよね。今日はその気持ち、汗と一緒に外に出しちゃいましょう。','ふり返れるのは前に進んでいる証拠です。次はどうしたいか、一緒に考えましょう。','話してくれてありがとうございます。今日は無理しなくて大丈夫です。そばにいますね。','それだけ傷ついたんですね。一人でかかえなくて大丈夫ですよ。','すごく苦しかったんですね。まずは一緒に深呼吸を3回しましょう。'];
const NURSE1='教えてくれてありがとうございます。よかったら、看護師さんとも一緒にお話ししませんか？';
function up1HTML(s){if(s>=19)return `<div class="kkhint" style="background:#fff6f8;border:1px solid #f6c9d6;border-radius:10px;padding:6px 8px">🩺 第19〜22段階です。決めつけず、深く掘らず、看護師（健康管理室）につなぎましょう。「生きる意味を感じられない」などの言葉が出たら、一人にせず、すぐ看護師・代表者に相談します。<br>🗣 声かけの例：「${E(NURSE1)}」</div>`;
  return `<div class="kkhint" style="background:#fff6c9;border-radius:10px;padding:6px 8px">🗣 あと1段階上げる一言（第${s-1>0?s-1:1}段階「${E(MAN22[s>1?s-1:1][0])}」をめざす）：<b>「${E(UP1[s])}」</b></div>`}
function manualHTML(){return `<details class="kkman" style="margin:8px 0;background:#fff;border:2px solid #cfe3a8;border-radius:14px;padding:8px 12px"><summary style="font-weight:800;cursor:pointer;min-height:32px">📘 感情22段階マニュアル（スタッフだけ）</summary>
  <p class="kkhint">読むのはトレーナー・看護師・社員だけ。お客様に「第○段階です」とは言いません。段階はスタッフが心の中で使う「地図」です。</p>
  <ol style="margin:4px 0;padding-left:1.3em;font-size:13.5px"><li><b>見る</b>：言葉・表情から、いまの段階を判定（最初・途中・最後）</li><li><b>決めつけない</b>：段階は推測。ちがったら直す</li><li><b>1段階だけ上げる</b>：一気に1へ飛ばさず、すぐ上をめざす</li><li><b>一言を用意する</b>：「あと1段階上げる一言」をそのまま言える話し言葉で</li></ol>
  <p class="kkhint" style="background:#fff6f8;border-radius:10px;padding:6px 8px">⚠️ 医療ではありません。病気や「治る」を決めつけない・約束しない。19〜22段階（強い自己否定・無力感・絶望・恐れ）は、決めつけず、深く掘らず、看護師（健康管理室）につなぐ。「生きる意味を感じられない」などの言葉が出たら、一人にせず、すぐ看護師・代表者に相談。食べたもの・体型・過去を責めない。自分の段階が下がっているときは、先に自分を整える。</p>
  <ol style="list-style:none;margin:4px 0;padding:0;display:grid;gap:3px">${MAN22.slice(1).map((x,i)=>`<li style="display:grid;grid-template-columns:28px 1fr;gap:6px;align-items:center;font-size:13px"><b style="display:grid;place-items:center;width:26px;height:26px;border-radius:7px;background:${i<7?'#dcefc4':i===7?'#f5e6b8':'#f6dde2'}">${i+1}</b><span><b>${E(x[0])}</b><small style="display:block;color:#6f7a5c">${E(x[1])}</small></span></li>`).join('')}</ol></details>`}
window.KQ_KOKORO.MAN22=MAN22;window.KQ_KOKORO.UP1=UP1;
// ---------- トレーナー：管理タブ ----------
let TD=null,TDat=0,TERR='',FIL='warn';
async function loadT(force){if(!ready()||AUTH.role!=='trainer'){TD=localAll();return}if(TD&&!force&&Date.now()-TDat<120e3)return;
  try{const q=await FS().collection('mood').get();const a=[];q.forEach(d=>{const x=d.data();if(x&&Array.isArray(x.list))a.push(Object.assign({uid:d.id},x))});TD=a;TERR=''}catch(e){TD=[];TERR=e.code||'err'}TDat=Date.now()}
function localAll(){return (S.members||[]).filter(m=>!m.tr&&(m.mood||[]).length).map(m=>({uid:'',mid:m.id,name:m.name,coach:typeof coachOf==='function'?coachOf(m):(m.coach||''),list:m.mood,help:m.moodHelp||0,local:1}))}
function analyze(g){const L=(g.list||[]).slice().sort((a,b)=>a.t-b.t),t=Date.now(),last=L[L.length-1];
  const avg=a=>a.length?a.reduce((p,q)=>p+q.s,0)/a.length:null;
  const r7=avg(L.filter(x=>t-x.t<7*D)),p7=avg(L.filter(x=>t-x.t>=7*D&&t-x.t<28*D));
  const rec3=L.filter(x=>t-x.t<7*D).slice(-3);const storm=last&&t-last.t<7*D&&(last.s>=16||rec3.filter(x=>x.s>=16).length>=2);
  const sos=last&&t-last.t<7*D&&last.s>=20;const help=g.help&&t-g.help<7*D;
  const down=r7!=null&&p7!=null&&r7-p7>=3,up=r7!=null&&p7!=null&&p7-r7>=3;
  return {L,last,r7,p7,storm,sos,help,down,up,warn:!!(storm||help||down||sos),sw:learn(L).filter(x=>x.avg>0&&x.n>=2)[0]||null}}
function chart(L,days){days=days||30;const W=300,H=70,t1=Date.now(),t0=t1-days*D;const pts=L.filter(x=>x.t>=t0);
  const X=t=>Math.round((t-t0)/(t1-t0)*(W-8))+4,Y=s=>Math.round(4+(s-1)/21*(H-8));
  const bands=BANDS.map(b=>`<rect x="0" y="${Y(b.r[0])-2}" width="${W}" height="${Y(b.r[1])-Y(b.r[0])+4}" fill="${b.c}" opacity=".10"/>`).join('');
  const line=pts.length>1?`<polyline fill="none" stroke="#5aa52a" stroke-width="1.6" points="${pts.map(x=>X(x.t)+','+Y(x.s)).join(' ')}"/>`:'';
  return `<svg class="kkchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${days}日の気持ちの動き（上ほど軽やか）">${bands}${line}${pts.map(x=>`<circle cx="${X(x.t)}" cy="${Y(x.s)}" r="2.6" fill="${bandOf(x.s).c}"><title>${md(x.t)} ${hm(x.t)} 第${x.s}段階 ${ST[x.s].w}${x.p?' / '+PN(x.p)+(x.c==='post'?'のあと':''):''}</title></circle>`).join('')}
   <text x="2" y="9" font-size="8" fill="#999">☀️ 軽やか</text><text x="2" y="${H-2}" font-size="8" fill="#999">⛈ 重い</text></svg>`}
const HINT={sun:'いい流れです。「何がよかった？」と聞いて、言葉にしてもらうと定着します。',pale:'おだやかです。次の目標や楽しみを一緒に1つ決めると、ワクワクに上がりやすいです。',
 cloud:'少し停滞ぎみ。体を動かすメニューや呼吸（カパラバティ）で、気分を動かすきっかけを。',rain:'不安や怒りがあるかも。結果よりも「来られたこと」をほめて、話を聞く時間を。',
 storm:'つらい状態です。ゲーム・番付の話は控えて、まずは安心を。健康管理室（團野さん）と情報を共有してください。'};
function guestHTML(g,full){const a=analyze(g),l=a.last;if(!l)return '';const b=bandOf(l.s);
  const tags=[a.help?'<span class="tag sos">💌 話したいサイン</span>':'',a.sos?'<span class="tag sos">📞 相談窓口を案内中</span>':'',l.s>=19&&Date.now()-l.t<7*D?'<span class="tag sos">🩺 看護師につなぐ</span>':'',a.storm?'<span class="tag sos">⛈ あらしが続く</span>':'',a.down?'<span class="tag dn">📉 下がりぎみ</span>':'',a.up?'<span class="tag up">📈 上がっている</span>':''].join('');
  return `<div class="kkg ${a.warn?'warn':''}"><div class="kkgh"><b>${E(g.name||'ゲスト')}さん</b>${g.coach?`<span class="tag">担当 ${E(g.coach)}</span>`:''}${tags}</div>
   <div style="font-size:13px;margin-top:3px">${b.e} 最新：<b>${ST[l.s].e} ${E(ST[l.s].w)}</b>（第${l.s}段階・${md(l.t)} ${hm(l.t)}${l.c==='post'?`・${E(PN(l.p))}のあと`:''}${l.z?'・オンライン':''}）</div>
   ${chart(a.L,full?60:30)}
   <div class="kksum">${a.r7!=null?`<span>7日平均 第${a.r7.toFixed(1)}段階</span>`:''}${a.p7!=null?`<span>その前 第${a.p7.toFixed(1)}段階</span>`:''}<span>記録 ${a.L.length}回</span>${a.sw?`<span>✨元気スイッチ：${E(PN(a.sw.k))}（平均${a.sw.avg.toFixed(1)}段↑・${a.sw.n}回）</span>`:''}</div>
   <div class="kkhint">💡 声かけのヒント：${HINT[b.k]}</div>${up1HTML(l.s)}</div>`}
async function panel(re){if(!ADMIN||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;let d=document.getElementById('kkadm');if(d&&!re)return;css();
  if(!d){d=document.createElement('details');d.id='kkadm';d.className='acct kkadm';const a=document.getElementById('karte')||document.getElementById('yoy')||document.getElementById('mytr');a?a.after(d):v.insertBefore(d,v.firstChild);d.addEventListener('toggle',()=>{if(d.open)loadT(1).then(()=>panel(1))})}
  const open=d.open;await loadT(0);const G=(TD||[]).map(g=>Object.assign(g,{_a:analyze(g)})).filter(g=>g._a.last);
  const W=G.filter(g=>g._a.warn);
  d.innerHTML=`<summary>🌈 こころの天気（ゲストの気持ち・感情22段階）${W.length?` <span class="tag sos" style="font-size:12px;border-radius:8px;padding:1px 7px;background:#7b4fa0;color:#fff">気にかけたい ${W.length}人</span>`:''}</summary>
   <p class="kkhint">ゲストが冒険者ページでえらんだ「今の気持ち」です（エイブラハムの感情22段階。第1段階がいちばん軽やか）。ゲストの画面には段階の番号は出ません。<br>トレーナー全員と健康管理室が見られます。⛈ あらし（第16〜22段階）のゲストには、ゲームの話より安心を。</p>
   ${manualHTML()}
   ${TERR?`<p class="muted">読みこめませんでした（${E(TERR)}）。Firebaseのルールの貼りかえが必要かもしれません。</p>`:''}
   <div class="kkf">${[['warn',`気にかけたい（${W.length}）`],['all',`全員（${G.length}）`]].map(([k,l])=>`<button type="button" data-kkf="${k}" class="${FIL===k?'on':''}">${l}</button>`).join('')}<button type="button" data-kkre>↻ 更新</button></div>
   <div class="kkl">${(FIL==='warn'?W:G).sort((x,y)=>(y._a.warn-x._a.warn)||(y._a.last.t-x._a.last.t)).map(g=>guestHTML(g)).join('')||'<p class="muted">いまは、気にかけたいゲストはいません。</p>'}</div>`;
  d.open=open;d.querySelectorAll('[data-kkf]').forEach(b=>b.onclick=()=>{FIL=b.dataset.kkf;panel(1)});const r=d.querySelector('[data-kkre]');if(r)r.onclick=()=>{loadT(1).then(()=>panel(1))};
  line(W.length)}
// 管理ページの上に1行（気にかけたいゲストがいるとき）
function line(n){const id='kkline';let l=document.getElementById(id);if(!ADMIN||!n){if(l)l.remove();return}
  if(!l){l=document.createElement('button');l.type='button';l.id=id;l.className='kkline';l.onclick=()=>{try{if(tab!=='guild'){tab='guild';render()}}catch(e){}setTimeout(()=>{const d=document.getElementById('kkadm');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}},200)}}
  l.textContent=`🌈 気持ちが重くなっているゲストがいます（${n}人）— こころの天気を見る`;
  const p=document.getElementById('snline')||document.getElementById('entrow')||document.querySelector('header');if(p&&p.nextElementSibling!==l)p.after(l)}

// ---------- カルテ（成長カルテ・健康管理室）にグラフ ----------
if(window.karteBox){const _k=window.karteBox;window.karteBox=async function(box,g,opt){const r=await _k.apply(this,arguments);try{await karteMood(box,g)}catch(e){console.warn('kokoro karte',e)}return r}}
async function karteMood(box,g){if(!box||!g)return;css();let x=null;
  if(g.uid&&ready()){try{const d=await FS().doc('mood/'+g.uid).get();if(d.exists)x=Object.assign({uid:g.uid},d.data())}catch(e){}}
  else if(g.local){const m=(S.members||[]).find(y=>y.id===g.local);if(m&&(m.mood||[]).length)x={name:m.name,list:m.mood,help:m.moodHelp}}
  const s=document.createElement('div');s.className='kkadm';s.style.marginTop='10px';
  s.innerHTML=`<div class="hnt">🌈 こころの天気（感情22段階）</div>${x&&(x.list||[]).length?`<div class="kkl kkone">${guestHTML(Object.assign({name:g.name},x),1)}</div>`:'<p class="muted" style="font-size:13px">まだ気持ちの記録はありません。</p>'}`;
  box.appendChild(s)}

// ---------- 描画のたびに ----------
const _r=render;render=function(){const r=_r.apply(this,arguments);try{card();placeLogBar();panel(0)}catch(e){console.warn('kokoro',e)}return r};
// こころの天気だけは30分おき（6〜21時）。「あらし」のゲストに早く気づくため（ルール15・2026-11-28 MITSUさん）
const jh=()=>new Date(Date.now()+9*36e5).getUTCHours();
setInterval(()=>{if(!document.hidden&&ADMIN&&ready()&&AUTH.role==='trainer'&&jh()>=6&&jh()<21&&Date.now()-TDat>=30*60000)loadT(1).then(()=>{if(tab==='guild')panel(1);else line((TD||[]).filter(g=>analyze(g).warn).length)})},300000);
setTimeout(()=>{if(ADMIN)loadT(0).then(()=>line((TD||[]).filter(g=>analyze(g).warn).length))},6000);
try{render()}catch(e){}
})();
