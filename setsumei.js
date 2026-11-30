// ===== 📖 説明書・地図（2026-11-30 佐々木美香トレーナー「沢山の機能があり、使いたい機能にたどり着けなかったり、戻れない場合があるので、説明書に地図のようなものを。検索機能も」）=====
// ・「🔍 機能をさがす」のすぐ下に［📖 説明書・地図］のボタン。押すと説明書が開く（画面の上に重なる窓。後ろの画面は動かさない＝ルール3）。
// ・🗺 地図：画面のつくり（上・まん中・下のメニュー）と、どのボタンの中に何があるか（管理ページは分野ボタンごと）。
// ・🔍 説明書の中の検索：言葉を入れると、その言葉のある項目だけが残る。項目の［行く ➜］を押した時だけ、その画面へ移る（kensaku.js と同じ移り方）。
// ・🔙 もどれない時：いつでも使えるもどり方。
// ・一覧は kensaku.js の G（ゲスト）・A（管理）を使う。機能を足したら kensaku.js に1行、分野が決まっていれば下の CAT にも1行足す。
// ・軽さ：データの読みこみなし・AIなし・費用0。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const adm=()=>typeof ADMIN!=='undefined'&&ADMIN;
const F=()=>window.kqFind||{G:[],A:[],go:()=>{},nz:s=>String(s||'')};
// 管理ページ：分野ボタン（bunya.js と同じ名前）→ その中の項目（kensaku.js A の表示名の頭の字）
const CAT=[
 ['📅 今日の仕事','予約・入室・本番の記録',['📅 トレーニング予約','📅 今日のスケジュール','🚪 今日の入室','🏋 本番トレーニング','⚙ 予約のお知らせ'],[['💪 自分のトレーニングを記録','［💪 自分のトレーニングをする］を押して、マシン・加圧・YOGA などをえらぶ。EXPは自分のレベル・スタッフLv・チーム対抗戦に入ります（どの端末で記録しても同じ）','mytr']]],
 ['👥 ゲストの見守り','担当ゲスト・こころの天気・健康',['👥 担当ゲスト','🌈 こころの天気','📘 感情22段階','🩺 健康管理室','🎂 ゲストのお誕生日','🎨 ゲストのキャラ','⭐ ゲストの評価','🏡 おかえり作戦','🍅 通いのリズム','⚠️ 活動が停滞','📸 ゲストからの記念写真']],
 ['📝 宿題・ごほうび','宿題・スタンプ・称号',['📝 宿題を出す','✅ 届いた宿題','💮 会員を評価','🥬 おすすめ野菜','🏅 称号','🎯 今週のクエスト','📋 会員区別']],
 ['🌱 入会・名簿','入会の申しこみ・ゲスト名簿',['📒 ゲスト名簿']],
 ['📣 情報発信','ニュース・通信簿',['📣 333GYMニュース','📜 今月の通信簿','🏮 ミドリ村まつり']],
 ['🌟 成長（トレーナー）','成績・営業練習・番付',['📊 トレーナー成績','🗽 Talkの女神','🏅 活動番付','🏆 トレーナー番付','📣 チラシ営業']],
 ['💌 連絡・スタッフ','メッセージ・スタッフルーム',['💌 メッセージ','👔 スタッフルーム']],
];
// 下のメニュー（2段）。[ボタン, 中身の説明, 画面]
const NAV_A=[['★ 管理','管理ページのいちばん上。分野のボタン（下の地図）から入ります','guild'],['冒険者','ゲスト画面の見え方（キャラ・十勇士・予約など）','hero'],['記録','自分の記録・これまでの記録','log'],['キタ酒場','みんなの記録','feed'],['番付','ランキング・チーム対抗戦','rank'],['ボス','今週のボス','boss']];
const NAV2_A=[['写真館','写真・動画','photo'],['掲示板','みんなの書きこみ','board'],['blog','ブログ','blog'],['図鑑','進化図鑑','zukan']];
const NAV_G=[['冒険者','ホーム：宿題・予約・こころの天気・十勇士','hero'],['記録','トレーニング・食事などを記録','log'],['キタ酒場','みんなの記録','feed'],['番付','ランキング・チーム対抗戦','rank'],['ボス','今週のボス','boss']];
const NAV2_G=[['写真館','写真・動画','photo'],['掲示板','みんなの書きこみ','board'],['blog','ブログ','blog'],['図鑑','進化図鑑','zukan'],['マイページ','わたしの記録（表とグラフ）など','mypage']];
const TABN={hero:'冒険者',log:'記録',feed:'キタ酒場',rank:'番付',boss:'ボス',photo:'写真館',board:'掲示板',blog:'blog',zukan:'図鑑',news:'ニュース',cinema:'ミドリ座',mypage:'マイページ',guild:'★ 管理',kqstaff:'★ 管理'};
// すべての項目：{l:表示名, p:場所の説明, k:さがす言葉, r:移り方}
function items(){const f=F(),out=[];
 if(adm()){const used=new Set();
  CAT.forEach(([c,,pre,extra])=>{(extra||[]).forEach(([l,p,id])=>out.push({l,p:`［★ 管理］→［${c}］→ ${p}`,k:l+' '+p+' 自分 じぶん トレーニング 記録',r:{t:'guild',id},c}));
   pre.forEach(px=>f.A.forEach((x,i)=>{if(used.has(i)||!x[0].startsWith(px))return;used.add(i);out.push({l:x[0],p:x[2]==='kqstaff'?`［★ 管理］→［${c}］→［👔 スタッフルーム］`:`［★ 管理］→［${c}］→「${x[0].replace(/^\S+\s/,'')}」`,k:x[0]+' '+x[1],r:{t:x[2],h:x[3],x:x[4]},c})}))});
  f.A.forEach((x,i)=>{if(used.has(i))return;out.push({l:x[0],p:`下のメニュー［${TABN[x[2]]||x[2]}］`,k:x[0]+' '+x[1],r:{t:x[2],h:x[3],x:x[4]},c:'下のメニュー'})})}
 else f.G.forEach(x=>out.push({l:x[0],p:`下のメニュー［${TABN[x[2]]||x[2]}］${x[3]?`→「${x[3]}」`:''}`,k:x[0]+' '+x[1],r:{t:x[2],h:x[3],x:x[4]},c:TABN[x[2]]||x[2]}));
 return out}
const BACK_A=['下のメニューの［★ 管理］を押すと、いつでも管理ページのいちばん上（分野のボタン）にもどれます。','見出しの帯（色のついた太い帯）の［▲ 上のお知らせ・検索］で、ページのいちばん上にもどれます。','「💪 自分のトレーニング」中は、黄色い欄の［👥 ゲストの管理にもどる］でゲストの管理にもどります。','画面の上に重なった窓（スタッフルーム・予定など）は、右上の［×］で閉じると元の画面です。','どこにあるか分からない時は、上の「🔍 機能をさがす」に言葉を入れて、出てきた候補を押してください。','画面が古いと思ったら、いちばん上の［🔄 最新にする］。'];
const BACK_G=['下のメニューの［冒険者］を押すと、いつでもホームにもどれます。','見出しの帯の［▲ 上のお知らせ・検索］で、ページのいちばん上にもどれます。','画面の上に重なった窓は、右上の［×］で閉じると元の画面です。','どこにあるか分からない時は、上の「🔍 機能をさがす」に言葉を入れて、出てきた候補を押してください。'];
function css(){if(document.getElementById('kqmapcss'))return;const s=document.createElement('style');s.id='kqmapcss';
 s.textContent=`.kqmapb{display:block;width:100%;margin-top:6px;border:2px solid #f39a1e;background:#fff7e0;color:#a85a00;border-radius:999px;padding:7px 10px;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer;min-height:40px}
#kqmap{position:fixed;inset:0;z-index:9000;background:rgba(36,51,26,.35);display:flex;align-items:flex-end;justify-content:center}
#kqmap .mpbox{background:#fbfef4;width:100%;max-width:640px;max-height:92vh;max-height:92dvh;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border-radius:18px 18px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;color:#24331a}
@media(min-width:700px){#kqmap{align-items:center}#kqmap .mpbox{border-radius:18px}}
#kqmap .mph{display:flex;align-items:center;gap:8px;position:sticky;top:-12px;background:#fbfef4;padding:4px 0 6px;z-index:1}#kqmap .mph h3{flex:1;margin:0;font-size:18px;color:#2f6d2a}
#kqmap .mpx{border:0;background:#e8f3cf;color:#33501a;border-radius:999px;width:40px;height:40px;font-size:20px;cursor:pointer;flex:none}
#kqmap .mpq{width:100%;box-sizing:border-box;font-size:16px;padding:9px 12px;border:2px solid #9ccc3c;border-radius:999px;background:#fff;color:#24331a;margin:2px 0 8px}
#kqmap h4{margin:12px 0 6px;font-size:15px;color:#33501a}#kqmap .mpnote{font-size:12.5px;color:#5a6a48;line-height:1.5}
#kqmap .mpscr{border:3px solid #4f7d2a;border-radius:14px;overflow:hidden;font-size:13px;background:#fff}
#kqmap .mpscr>div{padding:6px 10px;border-bottom:2px dashed #cfe3a8;line-height:1.5}#kqmap .mpscr>div:last-child{border-bottom:0}
#kqmap .mpscr .top{background:#eef7d8}#kqmap .mpscr .mid{background:#fff}#kqmap .mpscr .nav{background:#4f7d2a;color:#fff}
#kqmap .mpscr b{font-weight:900}#kqmap .mpnav{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}#kqmap .mpnav span{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:2px 6px;font-size:12px}
#kqmap .mpcat{border:2px solid #cfe3a8;border-radius:12px;background:#fff;margin:6px 0;padding:0 10px}#kqmap .mpcat>summary{cursor:pointer;font-weight:800;padding:9px 0;min-height:24px;color:#33501a}#kqmap .mpcat>summary small{font-weight:600;color:#6a7a58;margin-left:4px}
#kqmap ul.mpl{list-style:none;margin:0 0 8px;padding:0}#kqmap ul.mpl li{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #eef3e0}
#kqmap ul.mpl li div{flex:1;min-width:0;overflow-wrap:anywhere}#kqmap ul.mpl li b{display:block;font-size:14px}#kqmap ul.mpl li small{display:block;font-size:12px;color:#5a6a48;line-height:1.45}
#kqmap .mpgo{flex:none;border:0;background:#4f9a2a;color:#fff;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;min-height:36px}
#kqmap ol.mpbk{margin:0;padding-left:20px;font-size:13.5px;line-height:1.6}#kqmap .mpnone{font-size:13px;color:#7a4a00;background:#fff7e0;border-radius:10px;padding:8px}`;
 document.head.appendChild(s)}
const row=(it,i)=>`<li><div><b>${E(it.l)}</b><small>${E(it.p)}</small></div><button type="button" class="mpgo" data-mpgo="${i}">行く ➜</button></li>`;
function body(q){const L=items(),f=F(),n=f.nz(q||'');
 if(n){const hit=L.map((it,i)=>[it,i]).filter(([it])=>f.nz(it.l+' '+it.p+' '+it.k).includes(n));
  return `<h4>🔍「${E(q)}」の説明（${hit.length}件）</h4>${hit.length?`<ul class="mpl">${hit.map(([it,i])=>row(it,i)).join('')}</ul>`:'<div class="mpnone">見つかりませんでした。ほかの言葉（例：予約・宿題・記録・成績）でさがしてみてください。</div>'}`}
 const A=adm(),nav=A?NAV_A:NAV_G,nav2=A?NAV2_A:NAV2_G;
 const scr=`<h4>🗺 画面の地図（上から順に）</h4><div class="mpscr">
  <div class="top"><b>いちばん上</b>：${A?'［🔄 最新にする］・［ゲスト画面に移動 ➡］・ログアウト':'［🔄 最新にする］・ログイン'}</div>
  <div class="top"><b>🔍 機能をさがす</b>：言葉を入れて、出てきた候補を押すと、その場所へ移ります。すぐ下が［📖 説明書・地図］（この画面）。</div>
  <div class="mid"><b>カード</b>：写真館・掲示板・blog・ミドリ座 など${A?'／ 🔔 通知・📅 今日のスケジュール':''}</div>
  <div class="mid"><b>まん中</b>：えらんだメニューの中身。いちばん上に色のついた見出しの帯（［▲ 上のお知らせ・検索］つき）${A?'。［★ 管理］では分野のボタン（下の地図）':''}</div>
  <div class="nav"><b>下のメニュー 上の段</b><div class="mpnav">${nav2.map(x=>`<span>${E(x[0])}</span>`).join('')}</div></div>
  <div class="nav"><b>下のメニュー 下の段</b><div class="mpnav">${nav.map(x=>`<span>${E(x[0])}</span>`).join('')}</div></div></div>
  <div class="mpnote">下のメニュー：${nav.concat(nav2).map(x=>`<b>${E(x[0])}</b>＝${E(x[1])}`).join('／')}</div>`;
 let groups;if(A){groups=CAT.map(c=>[c[0],c[1]]).concat([['下のメニュー','［★ 管理］以外']])}else{const seen=[];L.forEach(it=>{if(!seen.includes(it.c))seen.push(it.c)});groups=seen.map(c=>[c,''])}
 const map=`<h4>${A?'📂 ［★ 管理］の分野ボタンと中身':'📂 メニューごとの中身'}</h4><div class="mpnote">見出しを押すと開きます。［行く ➜］を押すと、その場所へ移ります。</div>
  ${groups.map(([c,sub])=>{const its=L.map((it,i)=>[it,i]).filter(([it])=>it.c===c);if(!its.length)return '';return `<details class="mpcat"><summary>${E(c)}${sub?`<small>${E(sub)}</small>`:''} <small>${its.length}こ</small></summary><ul class="mpl">${its.map(([it,i])=>row(it,i)).join('')}</ul></details>`}).join('')}`;
 const bk=`<h4>🔙 もどれない時は</h4><ol class="mpbk">${(A?BACK_A:BACK_G).map(t=>`<li>${E(t)}</li>`).join('')}</ol>`;
 return scr+map+bk}
function open(){css();let d=document.getElementById('kqmap');if(d)d.remove();d=document.createElement('div');d.id='kqmap';d.setAttribute('role','dialog');d.setAttribute('aria-label','説明書・地図');
 d.innerHTML=`<div class="mpbox"><div class="mph"><h3>📖 説明書・地図</h3><button type="button" class="mpx" aria-label="閉じる">×</button></div>
  <input type="search" class="mpq" id="mpq" placeholder="🔍 説明書の中をさがす（例：自重・予約・成績）" autocomplete="off" enterkeyhint="search"><div id="mpb">${body('')}</div></div>`;
 document.body.appendChild(d);const close=()=>d.remove(),b=d.querySelector('#mpb'),q=d.querySelector('#mpq');
 d.addEventListener('click',e=>{if(e.target===d){close();return}const g=e.target.closest('[data-mpgo]');if(!g)return;const it=items()[+g.dataset.mpgo];close();if(it)goto(it.r)});
 d.querySelector('.mpx').onclick=close;q.addEventListener('input',()=>{b.innerHTML=body(q.value.trim())});
 document.addEventListener('keydown',function k(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',k)}})}
// 移る：kensaku.js と同じ（押した時だけ移る）。id のあるもの（自分のトレーニング）はその箱へ
function goto(r){if(r.id){if(tab!==r.t){tab=r.t;render();window.scrollTo(0,0)}let n=0;const look=()=>{const el=document.getElementById(r.id);if(el){el.scrollIntoView({behavior:'smooth',block:'start'});return}if(++n<12)setTimeout(look,150)};setTimeout(look,60);return}
 F().go(r)}
window.kqMapOpen=open;
function mount(){const f=document.getElementById('kqfind');if(!f||document.getElementById('kqmapgo'))return;css();const b=document.createElement('button');b.type='button';b.id='kqmapgo';b.className='kqmapb';b.textContent='📖 説明書・地図（どこに何がある？）';b.onclick=open;const ul=f.querySelector('#kqfr');ul?f.insertBefore(b,ul):f.appendChild(b)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
const _r=render;render=function(){const r=_r.apply(this,arguments);try{mount()}catch(e){}return r};
})();
