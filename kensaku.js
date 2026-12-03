// ===== 🔍 ページ上部の検索（2026-11-28 MITSUさん「ページの上部に検索機能をつけて、入力すると、そこへ飛ぶ」）=====
// ・ヘッダーのすぐ下に検索の欄。入力すると、候補が欄のすぐ下に出る（画面は動かさない）。
// ・候補を「押した時だけ」その画面へ移動して、見出しまでスクロールする（ルール3：勝手に動かさない）。
// ・さがす先：下の一覧（ゲスト用／管理ページ用）＋ いま開いている画面の見出し。
// ・軽さ：一覧は手で書いた短い表。データの読みこみ・AIは使わない（費用0）。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ひらがな・カタカナ・大文字小文字・空白のちがいを気にせずさがす
const nz=s=>String(s||'').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s　・（）()「」]/g,'');
// [表示名, さがす言葉, 画面, 見出し（この字を含む見出しへ移動）, 記録の種類 or 押すボタン]
const G=[
 ['📝 トレーナーからの宿題','しゅくだい 宿題 課題','hero','トレーナーからの宿題'],
 ['📅 わたしの予約','よやく 予約 日時 キャンセル 変更','hero','わたしの予約'],
 ['🌈 こころの天気','こころ 気持ち 天気 きもち','hero','こころの天気'],
 ['📆 今月のトレーニング（カレンダー）','カレンダー 来館 今月 かよった','hero','今月のトレーニング'],
 ['🥕 お野菜十勇士','十勇士 相棒 野菜 キャラ','hero','お野菜十勇士'],
 ['👔 スタッフ勇者','スタッフ トレーナー 勇者','hero','スタッフ勇者'],
 ['📗 ごはん＆パワー図鑑','図鑑 ごはん パワー','hero','ごはん＆パワー図鑑'],
 ['🎯 トレーナーからのクエスト','クエスト','hero','トレーナーからのクエスト'],
 ['📒 自分の記録を見る（これまでの記録）','記録 見る 履歴 これまで 自分 わたし どこ','log','今日のトレーニングを記録','rec'],
 ['🏋 加圧トレを記録','記録 加圧 筋トレ スクワット 重さ 回数','log','','lift'],
 ['🏋️ マシントレを記録','記録 マシン 筋トレ','log','','machine'],
 ['🧘 YOGAを記録','記録 ヨガ yoga アーサナ','log','','yoga'],
 ['🥗 食事を記録','記録 食事 ごはん 食べた','log','','meal'],
 ['🌬 カパラバティ・呼吸を記録','記録 カパラバティ 呼吸','log','','kapala'],
 ['🏃 有酸素を記録','記録 有酸素 ウォーキング ランニング','log','','cardio'],
 ['🍺 キタ酒場（みんなの記録）','酒場 みんな エール フィード','feed','キタ酒場'],
 ['🏆 番付・チーム対抗戦','番付 ランキング チーム 対抗','rank','番付'],
 ['👿 今週のボス','ボス 四天王 ダラダラ','boss','今週のボス'],
 ['📷 写真館','写真 動画 写真館','photo','写真館'],
 ['📌 掲示板','掲示板 投稿 書きこむ','board','掲示板'],
 ['📝 blog','ブログ blog','blog','blog'],
 ['📘 進化図鑑','進化 図鑑','zukan','進化図鑑'],
 ['📣 333GYMニュース','ニュース お知らせ','news','333GYMニュース'],
 ['🎬 絵本映画館 ミドリ座','映画 絵本 ミドリ座 シネマ','cinema','ミドリ座'],
 ['🙋 マイページ','マイページ 自分','mypage','マイページ'],
 ['📊 わたしの記録（表とグラフ）','記録 表 グラフ わたし','mypage','わたしの記録'],
 ['🔒 わたしだけのトレーニング記録','記録 わたしだけ 自分','mypage','わたしだけのトレーニング'],
 ['📖 宿題のあゆみ','宿題 あゆみ','mypage','宿題のあゆみ'],
 ['📓 できごとノート','できごと ノート 日記','mypage','できごとノート'],
 ['🌰 たねまき招待（紹介）','招待 紹介 たねまき 友だち','mypage','たねまき招待'],
];
const A=[
 ['📅 トレーニング予約','よやく 予約 仮予約 本予約','guild','トレーニング予約'],
 ['💪 自分のトレーニングを記録（トレーナー本人）','自分 じぶん トレーニング 記録 練習 exp 自重 パワーマックス','guild','自分のトレーニング'],
 ['📅 今日のスケジュール（トレーナーの今日の予定）','今日 スケジュール 予定 シフト トレーナー きょう','guild','今日のスケジュール'],
 ['🚪 今日の入室','入室 来館 チェックイン','guild','今日の入室'],
 ['🏋 本番トレーニング・レッスンを記録','記録 本番 代わり かわり 一緒 誘導 加圧 ヨガ カパラバティ','guild','本番トレーニング・レッスンを記録'],
 ['🎂 ゲストのお誕生日を記入・お祝いの準備','誕生日 お誕生日 たんじょうび 記念日 お祝い','guild','お祝いの準備'],
 ['🎨 ゲストのキャラ（アバター）','キャラ アバター ドット絵 似顔絵','guild','ゲストのキャラ'],
 ['👥 担当ゲスト・ゲストの個別ページ（コース・継続）','担当ゲスト 個別ページ コース 継続 加圧高額 2か月 4か月','guild','担当ゲスト・ゲストの個別ページ'],
 ['📝 宿題を出す','宿題 しゅくだい 出す おくる','guild','ゲストに宿題をおくる|宿題を出す'],
 ['✅ 届いた宿題の報告（スタンプ）','宿題 報告 スタンプ 花マル','guild','宿題'],
 ['🌈 こころの天気（ゲストの気持ち）','こころ 気持ち 天気 感情 22段階','guild','こころの天気'],
 ['📘 感情22段階マニュアル','感情 22段階 マニュアル','guild','感情22段階マニュアル'],
 ['🩺 健康管理室','健康 看護師 健康管理室','guild','健康管理室'],
 ['🩺 健康管理室の名簿（全ゲスト）','健康管理室 名簿 全ゲスト 看護 團野 有花','guild','担当ゲスト・ゲストの個別ページ'],
 ['📋 会員区別と記録の許可','会員区別 許可 コース','guild','会員区別と記録の許可'],
 ['⭐ ゲストの評価をつける','評価 ゲスト','guild','ゲストの評価をつける'],
 ['🥬 おすすめ野菜を贈る','野菜 おすすめ 贈る','guild','おすすめ野菜を贈る'],
 ['💮 会員を評価する（スタンプ）','スタンプ 評価','guild','トレーナー：会員を評価する'],
 ['🏅 称号を授ける','称号','guild','称号を授ける'],
 ['🎯 今週のクエストを出す','クエスト','guild','今週のクエストを出す'],
 ['📣 333GYMニュースを配信','ニュース 配信','guild','333GYMニュースを配信'],
 ['🏡 おかえり作戦','おかえり 久しぶり 休み','guild','おかえり作戦'],
 ['🍅 通いのリズム','通い リズム 予約の希望','guild','通いのリズム'],
 ['⚠️ 活動が停滞している人','停滞 活動','guild','活動が停滞'],
 ['📸 ゲストからの記念写真','写真 記念','guild','記念写真'],
 ['🏮 ミドリ村まつり','まつり 祭り','guild','ミドリ村まつり'],
 ['📥 わたしのGoogleカレンダーを取り込む（スタッフルーム → 📅 スケジュール → 📋 全体）','Google グーグル カレンダー 取り込む 取りこむ 連携 同期 わたしの予定 カタカナ 名前あわせ','kqstaff',''],
 ['👔 スタッフルーム（出勤・スケジュール）','スタッフルーム 出勤 退勤 勤怠 スケジュール シフト タスク 予定表 予定を入れる 自分の予定 拡大 番付 ランキング トレ数 入室 遅刻 欠席 キャンセル マーク 活動番付 活動 写真館 掲示板 blog ブログ EXP','kqstaff',''],
 ['⚙ 予約のお知らせの設定（オンラインの案内文）','お知らせ リマインド 設定 オンライン 案内文 zoom line電話','guild','トレーニング予約'],
 ['🗽 Talkの女神（営業トークの練習）','talk トーク 営業 練習 ロープレ 女神 成長','guild','トレーナーの成長'],
 ['📊 トレーナー成績（担当ゲスト・時間・回数・比率）','成績 トレーナー 担当 ゲスト数 人数 時間 回数 比率 割合 グラフ 表 成長','guild','トレーナー成績'],
 ['🏅 活動番付（写真館・掲示板・blog）','活動 番付 成長 配信 exp','guild','トレーナーの成長'],
 ['🏆 トレーナー番付・月間MVP','番付 mvp 評価 成長','guild','トレーナー番付'],
 ['📣 チラシ営業の成績','チラシ 営業 成績 成長','guild','チラシ営業'],
 ['📜 今月の通信簿','通信簿 まとめ','guild','今月の通信簿'],
 ['💌 メッセージ・連絡','メッセージ 連絡 れんらく','guild','メッセージ・連絡'],
 ['📒 ゲスト名簿・入会の申しこみ','名簿 入会 申しこみ 承認','guild','ゲスト名簿'],
 ['📒 自分の記録を見る（これまでの記録）','記録 見る 履歴 これまで 自分 わたし どこ','log','今日のトレーニングを記録','rec'],
 ['🏋 記録の画面','記録','log',''],
 ['🥕 ゲスト画面（冒険者）','冒険者 ゲスト画面','hero',''],
 ['🍺 キタ酒場','酒場','feed','キタ酒場'],
 ['🏆 番付','番付 ランキング','rank','番付'],
 ['📷 写真館','写真 写真館','photo','写真館'],
 ['📌 掲示板','掲示板','board','掲示板'],
 ['📝 blog','ブログ blog','blog','blog'],
];
const LIST=()=>(typeof ADMIN!=='undefined'&&ADMIN?A:G);
const HSEL='#view h2,#view h3,#view summary,#view .mtqh';
const headTxt=e=>e.textContent.trim().replace(/\s+/g,' ');
function find(q){const n=nz(q);if(!n)return [];const out=[],seen=new Set();
 LIST().forEach(x=>{if(nz(x[0]+' '+x[1]).includes(n)){out.push({l:x[0],t:x[2],h:x[3],x:x[4]});seen.add(nz(x[3]||x[0]))}});
 // いま開いている画面の見出しからも
 document.querySelectorAll(HSEL).forEach(e=>{const t=headTxt(e).slice(0,40);if(!t||!nz(t).includes(n))return;const k=nz(t);if([...seen].some(s=>s&&k.includes(s)))return;seen.add(k);out.push({l:'📍 '+t+'（この画面）',t:null,h:t})});
 return out.slice(0,12)}
function flash(el){try{const o=el.style.outline,b=el.style.background;el.style.outline='3px solid #f39a1e';el.style.background='#fff4dc';setTimeout(()=>{el.style.outline=o;el.style.background=b},1800)}catch(e){}}
function go(r){if(r.x==='rec'){window.kqRecOpen=1;const d=document.getElementById('pgrecs');if(d&&tab==='log')d.open=true}/* 2026-11-28 pgnow.js の［📒 これまでの記録］を開く */if(r.t){const LOG=['lift','machine','yoga','meal','kapala','cardio'];if(r.t==='log'&&r.x&&LOG.includes(r.x))logType=r.x;if(r.t!==tab){tab=r.t;if(ADMIN&&typeof S!=='undefined')S.trainerMode=ADMIN;render();window.scrollTo(0,0)}}
 if(!r.h)return;
 // 見出しは、画面を描いたあと少しおくれて出るもの（予約・宿題など）があるので、少し待ってさがす
 let n=0;const look=()=>{const el=String(r.h||'').split('|').map(h=>[...document.querySelectorAll(HSEL)].find(e=>!e.classList.contains('kqoldh')&&nz(headTxt(e)).includes(nz(h)))).find(Boolean);/* 2026-11-28「A|B」はAが無ければB（宿題の欄を1つにした時の新しい見出し） */if(el){el.scrollIntoView({behavior:'smooth',block:'start'});flash(el);return}if(++n<12)setTimeout(look,150);else{try{toast('この画面の中にありません。下のメニューから開いてください')}catch(e){}}};
 setTimeout(look,60)}
function css(){if(document.getElementById('kqfcss'))return;const s=document.createElement('style');s.id='kqfcss';
 s.textContent='#kqfind{margin:8px 12px 0;position:relative}#kqfind input{width:100%;box-sizing:border-box;font-size:16px;padding:9px 12px;border:2px solid #9ccc3c;border-radius:999px;background:#fff;color:#24331a}#kqfind ul{list-style:none;margin:6px 0 0;padding:4px;background:#fff;border:2px solid #cfe3a8;border-radius:14px}#kqfind li button{width:100%;text-align:left;border:0;background:none;padding:9px 10px;font:inherit;font-size:15px;color:#24331a;border-radius:10px;cursor:pointer}#kqfind li button:active,#kqfind li button:hover{background:#f3ffe0}#kqfind .kqfn{font-size:13px;color:#7a8460;padding:8px 10px}';
 document.head.appendChild(s)}
function mount(){if(document.getElementById('kqfind'))return;const h=document.querySelector('.app>header');if(!h)return;css();
 const d=document.createElement('div');d.id='kqfind';d.innerHTML='<input type="search" id="kqfq" placeholder="🔍 機能をさがす（例：宿題・予約・記録）" aria-label="機能をさがす" autocomplete="off" enterkeyhint="search"><ul id="kqfr" hidden></ul>';const er=document.getElementById('entrow');if(er)er.before(d);else h.after(d);
 const q=d.querySelector('#kqfq'),ul=d.querySelector('#kqfr');let R=[];
 const draw=()=>{const v=q.value.trim();if(!v){ul.hidden=true;ul.innerHTML='';return}R=find(v);ul.hidden=false;
  ul.innerHTML=R.length?R.map((r,i)=>`<li><button type="button" data-kqf="${i}">${E(r.l)}</button></li>`).join(''):'<li class="kqfn">見つかりませんでした。ほかの言葉でさがしてみてね</li>'};
 q.addEventListener('input',draw);
 q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&R.length){e.preventDefault();pick(0)}if(e.key==='Escape'){q.value='';draw()}});
 const pick=i=>{const r=R[i];if(!r)return;q.value='';draw();q.blur();go(r)};
 ul.addEventListener('click',e=>{const b=e.target.closest('[data-kqf]');if(b)pick(+b.dataset.kqf)})}
window.kqFind={go,G,A,nz};/* 2026-11-30 📖 説明書・地図（setsumei.js）も同じ一覧・同じ移り方を使う */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
