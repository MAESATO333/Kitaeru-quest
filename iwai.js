// ===== キタエル・クエスト v197：🎂 お誕生日・入会記念日のお祝い ＋ 🗣 ゲストの声集め（MITSUさん 2026-11-23）=====
// ■お祝い
//  ・当日（〜6日後まで）ゲストのアプリに、お野菜十勇士10人とトレーナー全員からメッセージが届く。ごほうび +333EXP（1回だけ）
//  ・トレーナーは管理タブ「🎂 お祝いの準備」で、30日先までのお誕生日・入会記念日を見て、前もってメッセージを書ける
//    （書いていないトレーナーは、当日は短い定型のお祝いになる）。ヘッダーの下に「🎂 もうすぐお祝い」のお知らせ
//  ・誕生日＝名簿の生年月日、またはゲストがマイページで入れた月日（年は聞かない・年齢は出さない）
//    入会日＝名簿の入会日、なければアカウントが会員になった日
//  ・Firestore：iwaiMe/{uid} {name,bd:'MM-DD',t,by, ch,chT,chBy}（トレーナーが書く・本人とトレーナーが読む。ch＝🎨 ゲストのキャラ guestchara.js）
//               iwai/{gid_kind_year_fromUid} {uid,gname,kind:'bd'|'ann',year,date,n,from,fromUid,text,t}（トレーナーが書く・本人とトレーナーが読む）
// ■ゲストの声
//  ・冒険者ページに月1回「🗣 今月の333GYM、どうですか？」（顔5つ＋よかったところ＋ひとこと）→ +30EXP
//  ・答えたあと、だれにでも同じように「口コミのお願い」（Google・Instagram）。口コミにはごほうびを付けない（Googleの決まり）
//  ・Firestore：voice/{YYYY-MM_uid} {uid,name,mon,s,tags,text,t,rv}（読めるのは運営代表責任者だけ）
//               kqcfg/voice {google,insta}（口コミのリンク。運営代表責任者が設定）
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof gain!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5,KEEP=6,AHEAD=30,EXP_IWAI=333,EXP_VOICE=30;
const fb=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const fs=()=>firebase.firestore();
const isAdm=()=>typeof ADMIN!=='undefined'&&ADMIN;
const isG=()=>fb()&&!isAdm()&&AUTH.role==='member';
const isTr=()=>fb()&&isAdm()&&AUTH.role==='trainer';
const isOwn=()=>isTr()&&AUTH.owner;
const p2=n=>String(n).padStart(2,'0');
const ymdOf=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const ymNow=()=>ymdOf(new Date()).slice(0,7);
const WD='日月火水木金土';
const md=s=>{const d=new Date(s+'T00:00:00');return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
const GSITE=typeof SITE_ADMIN!=='undefined'?SITE_ADMIN:'前里光秀';
const STAFF=()=>(typeof TRAINERS!=='undefined'?TRAINERS:[]).filter(t=>t!==GSITE);

// ---------- 日付の計算 ----------
// mmdd='MM-DD'。今日から見て -back〜+ahead 日の範囲にある「その日」を返す（年またぎOK）
function occ(mmdd,back,ahead,startYear){if(!/^\d{2}-\d{2}$/.test(mmdd||''))return null;const t=today0(),Y=t.getFullYear();
  for(const y of [Y-1,Y,Y+1]){if(startYear&&y<=startYear)continue;const d=new Date(y,+mmdd.slice(0,2)-1,+mmdd.slice(3,5));const k=Math.round((d-t)/DAY);if(k>=-back&&k<=ahead)return {year:y,date:ymdOf(d),k}}return null}
const KL={bd:'🎂 お誕生日',ann:'🎉 入会記念日'};
const title=(e,name)=>e.kind==='bd'?`${name?E(name)+'さん、':''}お誕生日おめでとう！`:`${name?E(name)+'さん、':''}入会${e.n}周年おめでとう！`;

// ---------- お野菜十勇士からのメッセージ ----------
const HM={
 carrot:['{name}さん、お誕生日おめでとう！ 今日は君が主役だ。新しい一年も、ぼくの剣みたいにまっすぐ進もう！','入会{n}周年おめでとう！ {n}年前の一歩が、今の{name}さんをつくったんだ。次の一年も切りひらこう！'],
 piman:['ハッピーバースデー！ どんな日も、ぼくの盾が{name}さんを守るよ。この一年も、ねばり強くいこう！','{n}年も続けてきたなんて、すごい根性だ！ これからも、ぼくが盾になって支えるよ。'],
 onion:['お誕生日おめでとう〜！ 特別なまほうをかけておいたよ。今年はもっと体が軽くなる…はず！','入会{n}周年！ 続けることこそ、いちばん強いまほうだよ。おめでとう！'],
 cabbage:['おめでとう！ 生まれてきてくれてありがとう。今日はゆっくり、自分をたっぷり甘やかしてね。','{n}年間、ほんとうにおつかれさま。ここまで来た自分を、今日はいっぱいほめてあげてね。'],
 daikon:['お誕生日おめでとう！ 今年の目標、ねらいは定まった？ ぼくの矢といっしょに、まっすぐ当てにいこう！','{n}年分の努力の矢、ぜんぶ的に届いてるよ！ 入会記念日おめでとう！'],
 tomato:['ハッピーバースデー！ リコピンパワー全開でお祝いするよ！ 今年もいっしょにキラキラ強くなろう！','入会{n}周年おめでとう！ {n}年前よりずっと強くなった{name}さん、かっこいいよ！'],
 pumpkin:['おめでとう〜。どっしり、ゆっくり、長く続けるのがいちばん。この一年も、となりを歩くよ。','{n}年、こつこつ続けてきたね。その積み重ねが、いちばんの宝物だよ。おめでとう。'],
 broccoli:['{name}どの、お誕生日まことにおめでとう！ 新たな一年、ともに鍛錬の道を進もうぞ！','{name}どの、入会{n}周年あっぱれである！ これからも共に励もうぞ！'],
 shoga:['ニンニン！ お誕生日おめでとうでござる。体をぽかぽかに温める術で、今年も元気に過ごすでござる！','入会{n}周年でござる！ 続ける術を身につけた{name}どのは、もう立派な忍びでござる。'],
 imo:['フレー！フレー！{name}さん！ お誕生日おめでとう！ 今年も一年、全力で応援するっす！','フレッフレッ！ 入会{n}周年おめでとう！ これからもずーっと応援するっす！']};
// トレーナーの定型（書いていない人の分・書くときの見本）
const TPL={bd:['お誕生日おめでとうございます！ 素敵な一年になりますように🎉','ハッピーバースデー🎂 これからも一緒に、楽しく体をととのえていきましょう！','お誕生日おめでとうございます！ また元気なお顔を見られるのを楽しみにしています😊','お誕生日おめでとうございます🌸 新しい一年も、無理なく、楽しく、続けていきましょうね！','ハッピーバースデー！ {name}さんの笑顔に、いつも元気をもらっています✨','お誕生日おめでとうございます🎈 今年も体と心をたいせつに、一緒にがんばりましょう！','お誕生日おめでとうございます！ この一年が、{name}さんにとって最高の一年になりますように🍀'],
 ann:['入会{n}周年おめでとうございます！ いつも通ってくださって、ありがとうございます🎉','{n}年間の積み重ね、本当にすばらしいです！ これからもよろしくお願いします！','入会{n}周年おめでとうございます🌱 続けてきた{name}さんを、スタッフみんなで誇りに思っています！','入会記念日おめでとうございます！ これからも一緒に、元気な毎日をつくっていきましょう😊','入会{n}周年！ 通い続けてくれて、本当にうれしいです✨ これからもよろしくお願いします！','{n}年間おつかれさまでした🎈 {name}さんの成長を、近くで見られてしあわせです！','入会{n}周年おめでとうございます🍀 次の一年も、楽しく体をととのえていきましょう！']};
const fill=(s,e,name)=>s.replace(/\{name\}/g,name||'あなた').replace(/\{n\}/g,e.n||1);
function hashI(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}

// ---------- CSS ----------
const css=document.createElement('style');css.textContent=`
.iwc{background:linear-gradient(135deg,#fff0f3,#fff8e1);border:3px solid #f08aa0;border-radius:16px;padding:10px 12px;margin:12px 0;color:#5a2030}
.iwc .iwt{font-size:12px;font-weight:700;color:#c0395a;letter-spacing:.05em}.iwc .iwh{font-size:16px;line-height:1.5;margin:2px 0 6px}.iwc button{margin-top:4px}
.iwc small{display:block;color:#8a5a68;font-size:12px}
.iwc select{font:inherit;font-size:15px;border:2px solid #f3c2cf;border-radius:10px;padding:6px;margin:4px 4px 4px 0}
#iwov{position:fixed;inset:0;z-index:10000;background:rgba(40,20,30,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:16px 10px 60px;box-sizing:border-box}
#iwov .iwbox{position:relative;background:#fffdf8;border:4px solid #f5c542;border-radius:22px;max-width:520px;width:100%;padding:34px 14px 16px;box-shadow:0 12px 40px rgba(0,0,0,.3);box-sizing:border-box}
#iwov .iwtt{margin:6px 26px 4px;font-weight:800;text-align:center;color:#c0395a;font-family:var(--display,inherit);font-size:22px;line-height:1.35}
#iwov .iwsub{text-align:center;color:#7a5a20;font-size:13px;margin:0 0 10px}
#iwov .iwexp{text-align:center;font-family:var(--display,inherit);font-weight:800;font-size:26px;color:#e8452c;margin:6px 0 10px}
#iwov h3{font-size:15px;color:#2f6d2a;margin:14px 0 6px;border-bottom:2px dashed #cfe3a8;padding-bottom:3px}
.iwm{display:flex;gap:8px;align-items:flex-start;margin:6px 0}.iwm canvas{width:44px;height:44px;flex:none;image-rendering:pixelated}
.iwm .iwb{background:#fff;border:2px solid #e6eed8;border-radius:12px;padding:6px 9px;font-size:14px;line-height:1.55;flex:1}.iwm .iwb b{display:block;font-size:12px;color:#2f6d2a}
.iwm.tr .iwb{border-color:#f3c2cf;background:#fff7f9}.iwm.tr .iwb b{color:#c0395a}.iwm .ava{width:44px;height:44px;flex:none;border-radius:50%;background:#ffe3ea;display:flex;align-items:center;justify-content:center;font-size:22px}
.iwm.own .iwb{border-color:#f5a524;background:#fffaf0}
#iwov .iwx{position:absolute;right:10px;top:8px;border:none;background:none;font-size:24px;cursor:pointer;color:#a08080}
.iwconf{position:fixed;inset:0;pointer-events:none;z-index:10001;overflow:hidden}.iwconf i{position:absolute;top:-30px;font-style:normal;font-size:22px;animation:iwf 3.2s linear forwards}
@keyframes iwf{to{transform:translateY(110vh) rotate(540deg)}}
#iwline{display:block}#iwline .snline{background:#fff0f3;border-color:#f08aa0;color:#7a2a40;cursor:pointer}
.iwcal .iwr{background:#fff;border:2px solid #f3c2cf;border-radius:12px;padding:8px 10px;margin:6px 0;font-size:14px}.iwcal .iwr.now{border-color:#e8452c;background:#fff7f0}
.iwcal .iwr .iwn{font-weight:800;font-size:15px}.iwcal .iwr .iwd{color:#7a5a20;font-size:13px}.iwcal .iwr .chip{display:inline-block;font-size:11.5px;border-radius:999px;padding:1px 7px;margin:2px 3px 0 0;background:#eef6e2;color:#2f6d2a}
.iwcal .iwr .chip.no{background:#f4f4f4;color:#999}.iwcal textarea,.vocc textarea,.vocp input{font:inherit;font-size:15px;border:2px solid #f3c2cf;border-radius:10px;padding:8px;width:100%;box-sizing:border-box;margin:6px 0}
.iwcal .tpls button,.vocc .tags button{font-size:12px;border:1.5px solid #f3c2cf;background:#fff;border-radius:999px;padding:3px 9px;margin:2px 3px 2px 0;cursor:pointer;color:#7a2a40}
.vocc .tags button.on{background:#c0395a;color:#fff;border-color:#c0395a}
.vocc{background:linear-gradient(135deg,#eef8ff,#f4fbe8);border:3px solid #7fb8e0;border-radius:16px;padding:10px 12px;margin:12px 0;color:#1f4060}
.vocc .iwt{font-size:12px;font-weight:700;color:#2f6fa0;letter-spacing:.05em}.vocc .iwh{font-size:16px;line-height:1.5;margin:2px 0 6px}
.vocc .faces{display:flex;gap:4px;justify-content:space-between;margin:4px 0}.vocc .faces button{flex:1;border:2px solid #cfe0ee;background:#fff;border-radius:12px;padding:6px 0;cursor:pointer;font-size:26px;line-height:1.1}
.vocc .faces button small{display:block;font-size:10.5px;color:#456}.vocc .faces button.on{border-color:#e8452c;background:#fff3ef}
.vocc .rvb{display:flex;flex-direction:column;gap:6px;margin-top:6px}.vocc .rvb a,.vocc .rvb button{display:block;text-align:center;text-decoration:none;font-weight:800;border-radius:999px;padding:9px;border:2px solid #2f6fa0;color:#2f6fa0;background:#fff;font-size:14px;cursor:pointer}
.vocc .rvb a.g{background:#2f6fa0;color:#fff}.vocc small{display:block;color:#567;font-size:12px}
.vocp .vbar{display:flex;align-items:center;gap:6px;font-size:13px;margin:2px 0}.vocp .vbar i{display:block;height:12px;border-radius:6px;background:#7fb8e0}.vocp .vbar span{width:120px;flex:none;font-size:12px}
.vocp .vcm{background:#fff;border-radius:10px;padding:6px 8px;margin:4px 0;font-size:13px;border:1px solid #dce8f2}
`;document.head.appendChild(css);

// =====================================================================
// ゲスト側
// =====================================================================
let MYIW=null,MYIWT=0,MYJOIN=null,MYBD=null,loadingIw=false;
async function loadMine(force){
  if(!isG()||loadingIw)return;if(!force&&MYIW&&(kqFresh('iwaiG')||Date.now()-MYIWT<120000))return;loadingIw=true;
  try{const q=await fs().collection('iwai').where('uid','==',AUTH.user.uid).get();const a=[];q.forEach(d=>a.push(d.data()));MYIW=a;MYIWT=Date.now();kqMark('iwaiG')}catch(e){console.warn('iwai',e);MYIW=MYIW||[]}
  // 2026-11-28 MITSUさん：お誕生日はトレーナーが記入する（iwaiMe/{本人ID}.bd）。ゲストの画面では聞かない・出さない
  // 2026-11-28 同じ iwaiMe に「🎨 ゲストのキャラ」(ch) も入っている（guestchara.js。読みこみは増やさない）
  if(MYBD==null){try{const r=await fs().doc('iwaiMe/'+AUTH.user.uid).get();const x=r.exists?r.data():{};const b=String(x.bd||'');MYBD=/^\d{2}-\d{2}$/.test(b)?b:'';window.KQ_MYCH_RAW=x.ch||null;if(window.kqCharaMe)window.kqCharaMe(x.ch||null)}catch(e){MYBD=''}}
  if(MYJOIN==null){try{const r=await fs().doc('roles/'+AUTH.user.uid).get();const x=r.exists?r.data():{};const t=x.joinAt||x.t;MYJOIN=t?ymdOf(new Date(t)):''}catch(e){MYJOIN=''}}
  loadingIw=false;
}
function myBday(m){return MYBD||m.bday||''}
// 自分の、いまお祝い中のできごと（当日〜6日後）
function myEvents(m){
  const out=[],have={};
  const bd=occ(myBday(m),KEEP,0);if(bd)out.push({kind:'bd',year:bd.year,date:bd.date,k:bd.k});
  const jd=m.joinDay||MYJOIN||'';if(/^\d{4}-\d{2}-\d{2}$/.test(jd)){const a=occ(jd.slice(5),KEEP,0,+jd.slice(0,4));if(a)out.push({kind:'ann',year:a.year,date:a.date,k:a.k,n:a.year-+jd.slice(0,4)})}
  // トレーナーが書いたメッセージ（名簿の日付から）でも始まる
  (MYIW||[]).forEach(x=>{const k=Math.round((new Date(x.date+'T00:00:00')-today0())/DAY);if(k<=0&&k>=-KEEP&&!out.some(e=>e.kind===x.kind&&e.year===x.year))out.push({kind:x.kind,year:x.year,date:x.date,k,n:x.n})});
  out.forEach(e=>{e.key=e.kind+e.year;if(e.kind==='bd'&&!m.bday){m.bday=e.date.slice(5);m.bdPushed=1;try{save()}catch(er){}}});return out;
}
function trMsgs(e){return (MYIW||[]).filter(x=>x.kind===e.kind&&x.year===e.year).sort((a,b)=>a.t-b.t)}
function openIw(m,e,first){
  const name=m.name||'';let o=document.getElementById('iwov');if(o)o.remove();o=document.createElement('div');o.id='iwov';
  const got=(m.iwaiGot||{})[e.key];const ki=e.kind==='bd'?0:1;
  const written=trMsgs(e),wn=new Set(written.map(x=>x.from));
  const heroes=(typeof HEROES!=='undefined'?HEROES:[]).map(h=>`<div class="iwm"><canvas data-hero="${h.key}"></canvas><div class="iwb"><b>${E(h.name)}（${E(h.veg)}）</b>${E(fill((HM[h.key]||['おめでとう！','おめでとう！'])[ki],e,name))}</div></div>`).join('');
  const trs=written.map(x=>`<div class="iwm tr ${x.from===GSITE?'own':''}"><div class="ava">${x.from===GSITE?'👑':'💌'}</div><div class="iwb"><b>${E(x.from)}${x.from===GSITE?'（運営代表責任者）':'トレーナー'}より</b>${E(x.text).replace(/\n/g,'<br>')}</div></div>`).join('')
   +STAFF().filter(t=>!wn.has(t)).map(t=>{const L=TPL[e.kind];return `<div class="iwm tr"><div class="ava">${(window.kqStaffImg&&kqStaffImg(t,36))||'🎉'}</div><div class="iwb"><b>${E(t)}${t==='團野有花'?'（健康管理室）':'トレーナー'}より</b>${E(fill(L[(STAFF().indexOf(t)+hashI(e.key))%L.length],e,name))}</div></div>`}).join('');
  o.innerHTML=`<div class="iwbox"><button class="iwx" type="button" aria-label="とじる">×</button>
   <div class="iwtt">${e.kind==='bd'?'🎂':'🎉'} ${title(e,name)}</div><p class="iwsub">${md(e.date)}　お野菜十勇士とトレーナーのみんなから、お祝いのメッセージが届きました</p>
   ${got?`<p class="iwsub">🎁 ごほうび +${EXP_IWAI} EXP は受けとりずみです</p>`:`<div class="iwexp">🎁 ごほうび +${EXP_IWAI} EXP</div>`}
   <h3>💌 トレーナーから（${STAFF().length+(wn.has(GSITE)?1:0)}通）</h3>${trs}
   <h3>🥕 お野菜十勇士から</h3>${heroes}
   <button type="button" class="btn-main iwok" style="width:100%;margin-top:12px">${got?'とじる':`ありがとう！（+${EXP_IWAI} EXP を受けとる）`}</button></div>`;
  document.body.appendChild(o);
  const close=()=>{o.remove();if(!got&&first!=='preview')claim(m,e)};
  o.querySelector('.iwx').onclick=close;o.querySelector('.iwok').onclick=close;o.onclick=ev=>{if(ev.target===o)close()};
  if(!got)confetti();
}
function confetti(){const c=document.createElement('div');c.className='iwconf';const P=[...'🎉🎊🎂🥕🍅🥦🌸✨🎈'];c.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${(Math.random()*1.6).toFixed(2)}s">${P[i%P.length]}</i>`).join('');document.body.appendChild(c);setTimeout(()=>c.remove(),5200)}
function claim(m,e){m.iwaiGot=m.iwaiGot||{};if(m.iwaiGot[e.key])return;m.iwaiGot[e.key]=Date.now();
  try{gain(m,'grit',EXP_IWAI,e.kind==='bd'?'🎁 お祝いのごほうびが届きました！（お野菜十勇士とトレーナーから）':`🎉 入会${e.n}周年のお祝い！（お野菜十勇士とトレーナーから）`)}catch(er){console.warn(er)}
  try{save()}catch(er){}setTimeout(()=>{try{render()}catch(er){}},300)}
function iwCard(m){
  const ev=myEvents(m);if(!ev.length)return '';
  return ev.map(e=>{const n=trMsgs(e).length,got=(m.iwaiGot||{})[e.key];
   return `<div class="iwc" data-iwk="${e.key}"><div class="iwt">${KL[e.kind]}</div><div class="iwh">${e.kind==='bd'?'🎂':'🎉'} ${title(e,m.name)}</div>
    <small>お野菜十勇士とトレーナー${STAFF().length}人から、お祝いのメッセージが届いています${n?`（手書きのメッセージ ${n}通）`:''}</small>
    <button type="button" class="btn-main" data-iwopen="${e.key}">💌 メッセージをひらく${got?'':`（+${EXP_IWAI} EXP）`}</button></div>`}).join('');
}
function bdAsk(m){
  if(myBday(m)||m.bdNo)return '';
  return `<div class="iwc" id="iwask"><div class="iwt">🎂 お誕生日を教えてね</div><div class="iwh">お誕生日に、お野菜十勇士とトレーナーのみんなからお祝いが届きます！</div>
   ${bdSel('')}<button type="button" class="btn-main" data-bdsave>登録する</button> <button type="button" data-bdno style="font-size:12px">あとで</button>
   <small>月と日だけ（年はききません）。トレーナーにも、お祝いの準備のために伝わります。マイページでいつでも変えられます。</small></div>`;
}
function bdSel(v){const M=v?+v.slice(0,2):0,D=v?+v.slice(3,5):0;
  return `<select data-bdm><option value="">月</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${M===i+1?'selected':''}>${i+1}月</option>`).join('')}</select><select data-bdd><option value="">日</option>${Array.from({length:31},(_,i)=>`<option value="${i+1}" ${D===i+1?'selected':''}>${i+1}日</option>`).join('')}</select>`}
function bindBd(root,m){
  root.querySelectorAll('[data-bdsave]').forEach(b=>b.onclick=()=>{const w=b.parentNode,M=w.querySelector('[data-bdm]').value,D=w.querySelector('[data-bdd]').value;
    if(!M||!D){toast('月と日をえらんでください');return}const v=`${p2(M)}-${p2(D)}`;if(isNaN(new Date(`2024-${v}T00:00:00`))){toast('その日はありません');return}
    m.bday=v;m.bdNo=0;try{save()}catch(e){}pushBd(m);toast(`🎂 お誕生日を ${+M}月${+D}日 で登録しました`);render()});
  root.querySelectorAll('[data-bdno]').forEach(b=>b.onclick=()=>{m.bdNo=1;try{save()}catch(e){}render()});
  root.querySelectorAll('[data-bdclr]').forEach(b=>b.onclick=()=>{if(!confirm('お誕生日の登録を消しますか？'))return;m.bday='';try{save()}catch(e){}pushBd(m);render()});
  root.querySelectorAll('[data-iwopen]').forEach(b=>b.onclick=()=>{const e=myEvents(m).find(x=>x.key===b.dataset.iwopen);if(e)openIw(m,e)});
}
function pushBd(m){if(!isG())return;fs().doc('iwaiMe/'+AUTH.user.uid).set({name:m.name||'',bd:m.bday||'',t:Date.now()},{merge:true}).catch(e=>console.warn('iwaiMe',e))}

// ---------- ゲストの声 ----------
const FACES=[[1,'😢','いまいち'],[2,'😐','ふつう以下'],[3,'🙂','ふつう'],[4,'😊','よかった'],[5,'😍','とてもよい']];
const TAGS=['トレーナー','効果を実感','健康管理室・看護師','雰囲気','スタジオ・清潔さ','予約のとりやすさ','アプリ','料金'];
let VCFG=null,VCT=0;
async function loadVcfg(){if(!fb()||VCFG&&Date.now()-VCT<300000)return VCFG;VCT=Date.now();try{const d=await fs().doc('kqcfg/voice').get();VCFG=d.exists?d.data():{}}catch(e){VCFG=VCFG||{}}return VCFG}
const VS={s:0,tags:[]};
function vocCard(m){
  const ym=ymNow();const done=(m.voice||{})[ym];
  if(done&&!done.rvShow)return '';
  if(done)return rvBox(m,done);
  return `<div class="vocc" id="vocc"><div class="iwt">🗣 ゲストの声（今月のアンケート・1分）</div><div class="iwh">今月の333GYM、どうですか？</div>
   <div class="faces">${FACES.map(([v,f,l])=>`<button type="button" data-vs="${v}" class="${VS.s===v?'on':''}">${f}<small>${l}</small></button>`).join('')}</div>
   <small>よかったところ（いくつでも）</small><div class="tags">${TAGS.map(t=>`<button type="button" data-vt="${E(t)}" class="${VS.tags.includes(t)?'on':''}">${E(t)}</button>`).join('')}</div>
   <textarea id="vtx" rows="2" maxlength="800" placeholder="ひとこと（なくてもOK）：うれしかったこと・こうしてほしいこと"></textarea>
   <button type="button" class="btn-main" data-vsend style="width:100%">送る（+${EXP_VOICE} EXP）</button>
   <small>答えは運営代表責任者（前里光秀）だけが読みます。毎月1回お聞きします。</small></div>`;
}
function rvText(done){const t=(done.tags||[]);const a=t.length?`${t.slice(0,3).join('・')}が気に入っています。`:'';return `333GYMに通っています。${a}${done.text?done.text.slice(0,80)+' ':''}看護師さんのいる健康管理室もあって、安心してトレーニングできるジムです。`}
function rvBox(m,done){const c=VCFG||{};
  const links=[c.google?`<a class="g" href="${E(c.google)}" target="_blank" rel="noopener" data-rv="google">⭐ Googleで口コミを書く</a>`:'',c.insta?`<a href="${E(c.insta)}" target="_blank" rel="noopener" data-rv="insta">📷 Instagramで333GYMを見る・紹介する</a>`:''].join('');
  return `<div class="vocc" id="vocc"><div class="iwt">🙏 口コミのお願い</div><div class="iwh">ご回答ありがとうございました！ よかったら、333GYMの口コミを書いてもらえませんか？</div>
   <small>あなたの声が、「体をととのえたい」「続けられるジムをさがしている」だれかの背中を押します。書くかどうかは自由です。</small>
   <div class="rvb">${links||'<small>（口コミのリンクは準備中です）</small>'}<button type="button" data-rvcopy>📝 書き出しの見本をコピー</button><button type="button" data-rvno style="border-color:#bbb;color:#777">とじる</button></div></div>`}
function bindVoc(root,m){
  const box=root.querySelector('#vocc');if(!box)return;
  box.querySelectorAll('[data-vs]').forEach(b=>b.onclick=()=>{VS.s=+b.dataset.vs;box.querySelectorAll('[data-vs]').forEach(x=>x.classList.toggle('on',+x.dataset.vs===VS.s))});
  box.querySelectorAll('[data-vt]').forEach(b=>b.onclick=()=>{const t=b.dataset.vt;VS.tags=VS.tags.includes(t)?VS.tags.filter(x=>x!==t):VS.tags.concat(t);b.classList.toggle('on')});
  const sb=box.querySelector('[data-vsend]');if(sb)sb.onclick=async()=>{if(!VS.s){toast('顔のボタンをひとつ えらんでね');return}
    const ym=ymNow(),text=(box.querySelector('#vtx').value||'').trim(),rec={s:VS.s,tags:VS.tags.slice(),text,t:Date.now()};sb.disabled=true;
    if(isG()){try{await fs().doc(`voice/${ym}_${AUTH.user.uid}`).set({uid:AUTH.user.uid,name:m.name||'',mon:ym,s:rec.s,tags:rec.tags,text,t:rec.t,rv:''})}catch(e){sb.disabled=false;alert('送れませんでした：'+(e.code||e.message));return}}
    m.voice=m.voice||{};m.voice[ym]=Object.assign(rec,{rvShow:1});Object.keys(m.voice).sort().slice(0,-24).forEach(k=>delete m.voice[k]);VS.s=0;VS.tags=[];
    try{gain(m,'grit',EXP_VOICE,'🗣 333GYMへの声をとどけました')}catch(e){}try{save()}catch(e){}await loadVcfg();render()};
  const done=(m.voice||{})[ymNow()];
  box.querySelectorAll('[data-rv]').forEach(a=>a.addEventListener('click',()=>{if(done){done.rv=a.dataset.rv;try{save()}catch(e){}}if(isG())fs().doc(`voice/${ymNow()}_${AUTH.user.uid}`).update({rv:a.dataset.rv}).catch(()=>{})}));
  const cp=box.querySelector('[data-rvcopy]');if(cp)cp.onclick=async()=>{const t=rvText(done||{});try{await navigator.clipboard.writeText(t);toast('📝 コピーしました。自分の言葉に直して使ってね')}catch(e){prompt('この文をコピーしてください',t)}};
  const no=box.querySelector('[data-rvno]');if(no)no.onclick=()=>{if(done){done.rvShow=0;try{save()}catch(e){}}box.remove()};
}

function placeGuest(){
  if(isAdm()&&!(window.PREVIEW_GUEST))return;const m=me();if(!m||m.tr)return;const v=document.getElementById('view');if(!v)return;
  ['iwg','iwmp'].forEach(id=>{const o=document.getElementById(id);if(o)o.remove()});
  if(tab==='hero'){
    const w=document.createElement('div');w.id='iwg';w.innerHTML=iwCard(m)+(fb()&&!isG()?'':vocCard(m));/* 「お誕生日を教えてね」はゲストに出さない（トレーナーが記入、2026-11-28 MITSUさん） */if(!w.innerHTML.trim())return;
    const a=document.getElementById('rkc')||document.getElementById('snapgo')||v.querySelector('.scene');a?a.after(w):v.prepend(w);bindBd(w,m);bindVoc(w,m);
    autoOpen(m);
  }else if(tab==='mypage'){
    const s=v.querySelector('.mysum');const w=document.createElement('div');w.id='iwmp';
    const c=VCFG||{};
    w.innerHTML=`${c.google?`<div class="vocc"><div class="iwt">⭐ 333GYMの口コミ</div><small>よかったら、Googleに口コミを書いてください。書くかどうかは自由です。</small><div class="rvb"><a class="g" href="${E(c.google)}" target="_blank" rel="noopener">⭐ Googleで口コミを書く</a></div></div>`:''}`;
    if(!w.innerHTML.trim())return;const card=s&&s.closest('.card');card?card.after(w):v.appendChild(w);
  }
}
function autoOpen(m){const ev=myEvents(m).filter(e=>!(m.iwaiGot||{})[e.key]);if(!ev.length||document.getElementById('iwov'))return;
  const k='iwAuto'+ev[0].key;if(m[k]===dayKey())return;m[k]=dayKey();try{save()}catch(e){}setTimeout(()=>openIw(m,ev[0],1),900)}

// =====================================================================
// トレーナー側：🎂 お祝いの準備
// =====================================================================
let T={ev:null,at:0,busy:0,err:''},OPEN={};
async function loadT(force){
  if(!isTr()||T.busy)return;if(!force&&T.ev&&(kqFresh('iwaiT')||Date.now()-T.at<180000))return;T.busy=1;T.err='';
  try{const db=fs();const from=ymdOf(new Date(Date.now()-10*DAY));
    const [r,p,b,w]=await Promise.all([kqRoles(),kqCol('profiles').catch(()=>null),db.collection('iwaiMe').get().catch(()=>null),db.collection('iwai').where('date','>=',from).get().catch(e=>{T.err=e.code||'err';return null})]);
    const P={},B={},W=[];if(p)p.forEach(d=>P[d.id]=d.data());if(b)b.forEach(d=>B[d.id]=d.data());if(w)w.forEach(d=>W.push(Object.assign({_id:d.id},d.data())));
    const ev=[],mem=[],sync=[];
    r.forEach(d=>{const x=d.data();if(d.id.startsWith('g_')||x.role!=='member')return;const pf=P[d.id]||{},name=pf.name||x.name||x.email||'（名前なし）',coach=pf.coach||x.coach||'';
      // 名簿（ゲスト名簿の生年月日）にあるのにゲストのアプリへまだ届いていない誕生日は、iwaiMe に写す（ゲストのアプリはここを読む）
      if(pf.birth&&/^\d{4}-\d{2}-\d{2}$/.test(pf.birth)&&(B[d.id]||{}).bd!==pf.birth.slice(5))sync.push([d.id,name,pf.birth.slice(5)]);
      mem.push({uid:d.id,name,coach,bd:(pf.birth&&/^\d{4}-\d{2}-\d{2}$/.test(pf.birth))?pf.birth.slice(5):((B[d.id]||{}).bd||'')});
      const bd=(pf.birth&&/^\d{4}-\d{2}-\d{2}$/.test(pf.birth))?pf.birth.slice(5):((B[d.id]||{}).bd||'');
      const o=occ(bd,KEEP,AHEAD);if(o)ev.push({uid:d.id,name,coach,kind:'bd',year:o.year,date:o.date,k:o.k,src:pf.birth?'名簿':'トレーナー記入'});
      const jd=(pf.joinDate&&/^\d{4}-\d{2}-\d{2}$/.test(pf.joinDate))?pf.joinDate:(x.joinAt||x.t?ymdOf(new Date(x.joinAt||x.t)):'');
      if(jd){const a=occ(jd.slice(5),KEEP,AHEAD,+jd.slice(0,4));if(a)ev.push({uid:d.id,name,coach,kind:'ann',year:a.year,date:a.date,k:a.k,n:a.year-+jd.slice(0,4)})}});
    ev.forEach(e=>{e.key=`${e.uid}_${e.kind}_${e.year}`;e.msgs=W.filter(x=>x.uid===e.uid&&x.kind===e.kind&&x.year===e.year)});
    ev.sort((a,b)=>a.k-b.k||a.name.localeCompare(b.name,'ja'));T.ev=ev;T.mem=mem.sort((a,b)=>a.name.localeCompare(b.name,'ja'));T.at=Date.now();kqMark('iwaiT');
    sync.slice(0,30).forEach(([u,n,bd])=>putBd(u,n,bd).catch(e=>console.warn('iwaiMe sync',e)));
  }catch(e){console.warn('iwai',e);T.err=e.code||'err';T.ev=T.ev||[]}
  T.busy=0;try{drawT();line()}catch(e){console.warn(e)}
}
// トレーナーがゲストのお誕生日（月日だけ）を記入する（2026-11-28 MITSUさん）。ゲストのアプリは iwaiMe/{本人ID} を読んでお祝いする
// merge：同じ箱の「🎨 ゲストのキャラ」(ch) を消さない（2026-11-28）
function putBd(uid,name,bd){return fs().doc('iwaiMe/'+uid).set({name:name||'',bd:bd||'',t:Date.now(),by:TN()},{merge:true})}
window.kqPutBd=(uid,name,birth)=>{if(!isTr()||!uid||!/^\d{4}-\d{2}-\d{2}$/.test(birth||''))return;putBd(uid,name,birth.slice(5)).catch(e=>console.warn('iwaiMe',e))};
const BDF={uid:''};
function bdForm(){const L=T.mem||[];if(!L.length)return '';const sel=L.find(x=>x.uid===BDF.uid);
  return `<div class="iwr" id="iwbdf"><div class="iwn">🎂 ゲストのお誕生日を記入（トレーナー）</div>
   <small class="muted">お誕生日は、ゲストに聞かずにトレーナーが入れます（月と日だけ・年齢は出しません）。ゲストの画面には出ません。当日にお祝いが届きます。</small>
   <div style="margin-top:6px"><select data-bdg><option value="">ゲストをえらぶ</option>${L.map(x=>`<option value="${E(x.uid)}" ${x.uid===BDF.uid?'selected':''}>${E(x.name)}${x.bd?`（${+x.bd.slice(0,2)}/${+x.bd.slice(3,5)}）`:''}</option>`).join('')}</select></div>
   <div style="margin-top:6px">${bdSel(sel&&sel.bd||'')}<button type="button" class="btn-main" data-bdtr>保存</button></div></div>`}
function bindBdForm(box){const f=box.querySelector('#iwbdf');if(!f)return;
  const g=f.querySelector('[data-bdg]');g.onchange=()=>{BDF.uid=g.value;drawT()};
  f.querySelector('[data-bdtr]').onclick=async ev=>{const b=ev.currentTarget,x=(T.mem||[]).find(y=>y.uid===BDF.uid);if(!x){toast('ゲストをえらんでください');return}
    const M=f.querySelector('[data-bdm]').value,D=f.querySelector('[data-bdd]').value;if(!M||!D){toast('月と日をえらんでください');return}
    const v=`${p2(M)}-${p2(D)}`;if(isNaN(new Date(`2024-${v}T00:00:00`))){toast('その日はありません');return}b.disabled=true;
    try{await putBd(x.uid,x.name,v);x.bd=v;toast(`🎂 ${x.name}さんのお誕生日を ${+M}月${+D}日 で保存しました`);loadT(1)}catch(e){b.disabled=false;alert('保存できませんでした：'+(e.code||e.message)+'\nFirebaseのルール（iwaiMe）の貼りかえが必要かもしれません')}}}
const mine=e=>e.msgs.find(x=>x.fromUid===AUTH.user.uid);
function when(e){return e.k===0?'<b style="color:#e8452c">今日！</b>':e.k<0?`お祝い中（${-e.k}日前）`:`あと${e.k}日`}
function rowT(e){const my=mine(e),wn=new Set(e.msgs.map(x=>x.from));const ed=OPEN[e.key];
  return `<div class="iwr ${e.k<=0?'now':''}" data-iwr="${e.key}"><div class="iwn">${e.kind==='bd'?'🎂':'🎉'} ${E(e.name)}さん　<span style="font-weight:400;font-size:13px">${e.kind==='bd'?'お誕生日':`入会${e.n}周年`}</span></div>
   <div class="iwd">${md(e.date)}・${when(e)}${e.coach?`・担当 ${E(e.coach)}`:''}${e.kind==='bd'&&e.src?`・日付：${e.src}`:''}</div>
   <div>${STAFF().concat(wn.has(GSITE)?[GSITE]:[]).map(t=>`<span class="chip ${wn.has(t)?'':'no'}">${wn.has(t)?'✓':'…'} ${E(t)}</span>`).join('')}</div>
   ${ed?`<textarea data-iwtx rows="3" maxlength="600" placeholder="${E(e.name)}さんへのお祝いのメッセージ">${E(my?my.text:(ed.draft||''))}</textarea>
     <div class="tpls">見本：${TPL[e.kind].map((t,i)=>`<button type="button" data-iwtp="${i}">${E(fill(t,e,e.name).slice(0,14))}…</button>`).join('')}</div>
     <button type="button" class="btn-main" data-iwsave>💌 ${my?'直して保存':'送る（当日に届きます）'}</button> <button type="button" data-iwcan>やめる</button>${my?' <button type="button" data-iwdel style="font-size:12px">消す</button>':''}`
    :`<button type="button" class="${my?'':'btn-main'}" data-iwedit style="margin-top:6px">${my?'✏ 自分のメッセージを直す':'✏ メッセージを書く'}</button>`}</div>`}
function drawT(){
  const box=document.getElementById('iwcal');if(!box)return;const inner=box.querySelector('.iwin');if(!inner)return;
  if(inner.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')return;
  if(!T.ev){inner.innerHTML='<p class="muted">読みこみ中…</p>';return}
  const L=T.ev;const sum=box.querySelector('summary small');const wait=L.filter(e=>!mine(e)).length;if(sum)sum.textContent=L.length?`30日以内 ${L.length}件・あなたのメッセージ待ち ${wait}件`:'30日以内のお祝いはありません';
  inner.innerHTML=bdForm()+(T.err?`<p class="muted" style="color:#c0392b">メッセージの読みこみができません（${E(T.err)}）。Firebaseのルールを新しいもの（iwai 入り）に貼りかえて「公開」してください。</p>`:'')
   +(L.length?L.map(rowT).join(''):'<p class="muted">30日以内のお誕生日・入会記念日はありません。名簿に「生年月日」「入会日」を入れると、ここに出ます（上の「🎂 ゲストのお誕生日を記入」で入れたお誕生日も出ます）。</p>')
   +`<small class="muted" style="display:block;margin-top:6px">当日（から6日間）、ゲストのアプリに お野菜十勇士10人と トレーナー全員のお祝いが届き、+${EXP_IWAI}EXP のごほうびがつきます。書いていないトレーナーの分は、短い定型のお祝いになります。年齢は出しません。</small>`;
  bindBdForm(inner);
  inner.querySelectorAll('[data-iwr]').forEach(r=>{const e=L.find(x=>x.key===r.dataset.iwr);if(!e)return;
    const ed=r.querySelector('[data-iwedit]');if(ed)ed.onclick=()=>{OPEN[e.key]={};drawT();const t=box.querySelector(`[data-iwr="${e.key}"] textarea`);if(t)t.focus()};
    const tx=r.querySelector('[data-iwtx]');
    r.querySelectorAll('[data-iwtp]').forEach(b=>b.onclick=()=>{tx.value=fill(TPL[e.kind][+b.dataset.iwtp],e,e.name);tx.focus()});
    const cn=r.querySelector('[data-iwcan]');if(cn)cn.onclick=()=>{delete OPEN[e.key];tx.blur();drawT()};
    const sv=r.querySelector('[data-iwsave]');if(sv)sv.onclick=async()=>{const text=tx.value.trim();if(!text){toast('メッセージを書いてください');return}sv.disabled=true;
      const id=`${e.key}_${AUTH.user.uid}`,doc={uid:e.uid,gname:e.name,kind:e.kind,year:e.year,date:e.date,n:e.n||0,from:TN(),fromUid:AUTH.user.uid,text,t:Date.now()};
      try{await fs().doc('iwai/'+id).set(doc);const i=e.msgs.findIndex(x=>x.fromUid===AUTH.user.uid);if(i>=0)e.msgs[i]=doc;else e.msgs.push(doc);delete OPEN[e.key];tx.blur();toast(`💌 ${e.name}さんへのお祝いを保存しました`);drawT();line()}
      catch(er){sv.disabled=false;alert('保存できませんでした：'+(er.code||er.message)+'\nFirebaseのルール（iwai）の貼りかえが必要かもしれません')}};
    const dl=r.querySelector('[data-iwdel]');if(dl)dl.onclick=async()=>{if(!confirm('自分のメッセージを消しますか？'))return;try{await fs().doc(`iwai/${e.key}_${AUTH.user.uid}`).delete();e.msgs=e.msgs.filter(x=>x.fromUid!==AUTH.user.uid);delete OPEN[e.key];drawT();line()}catch(er){alert(er.code||er.message)}};
  });
}
function placeT(){
  if(!isTr()||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;let d=document.getElementById('iwcal');
  if(d&&v.contains(d))return;
  d=document.createElement('details');d.id='iwcal';d.className='acct iwcal';d.innerHTML='<summary><b>🎂 お祝いの準備（お誕生日・入会記念日）</b> <small></small></summary><div class="iwin"></div>';
  if(T.ev&&T.ev.some(e=>e.k<=7&&!mine(e)))d.open=true;
  const a=document.getElementById('yoy')||document.getElementById('mytr');a?a.after(d):v.insertBefore(d,v.firstChild);
  d.addEventListener('toggle',()=>{if(d.open)loadT(0)});drawT();
}
function line(){
  let d=document.getElementById('iwline');if(!isTr()||!T.ev){if(d)d.remove();return}
  const soon=T.ev.filter(e=>e.k<=7),wait=soon.filter(e=>!mine(e));if(!soon.length){if(d)d.remove();return}
  if(!d){d=document.createElement('div');d.id='iwline'}
  d.innerHTML=`<div class="snline"><b>🎂 もうすぐお祝い</b><span>${soon.length}件（7日以内）${wait.length?`・<b style="color:#e8452c">あなたのメッセージ待ち ${wait.length}件</b>`:'・ぜんぶ書きました✓'}</span></div>`;
  d.onclick=()=>{if(tab!=='guild'){tab='guild';render()}setTimeout(()=>{const c=document.getElementById('iwcal');if(c){c.open=true;c.scrollIntoView({behavior:'smooth',block:'start'})}},150)};
  const p=document.getElementById('vsline')||document.getElementById('snline')||document.getElementById('entrow')||document.querySelector('header');if(p&&p.nextElementSibling!==d)p.after(d);
}

// =====================================================================
// 運営代表責任者：🗣 ゲストの声
// =====================================================================
let V={L:null,mon:'',busy:0,err:''};
async function loadV(){if(!isOwn()||V.busy)return;V.busy=1;V.err='';try{const q=await fs().collection('voice').get();const a=[];q.forEach(d=>a.push(d.data()));V.L=a.sort((x,y)=>y.t-x.t)}catch(e){V.err=e.code||'err';V.L=[]}await loadVcfg();V.busy=0;drawV()}
function drawV(){
  const box=document.getElementById('vocp');if(!box)return;const inner=box.querySelector('.iwin');if(!inner)return;if(!V.L){inner.innerHTML='<p class="muted">読みこみ中…</p>';return}
  if(inner.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
  const mons=[...new Set(V.L.map(x=>x.mon))].sort().reverse();if(!V.mon||!mons.includes(V.mon))V.mon=mons[0]||ymNow();
  const A=V.L.filter(x=>x.mon===V.mon),n=A.length,avg=n?A.reduce((p,c)=>p+c.s,0)/n:0,dist=[5,4,3,2,1].map(v=>[v,A.filter(x=>x.s===v).length]),mx=Math.max(1,...dist.map(x=>x[1]));
  const tg={};A.forEach(x=>(x.tags||[]).forEach(t=>tg[t]=(tg[t]||0)+1));const tgs=Object.entries(tg).sort((a,b)=>b[1]-a[1]),tmx=Math.max(1,...tgs.map(x=>x[1]));
  const rv=A.filter(x=>x.rv).length,c=VCFG||{};
  const trend=mons.slice(0,12).reverse().map(mo=>{const B=V.L.filter(x=>x.mon===mo);return [mo,B.length?B.reduce((p,q)=>p+q.s,0)/B.length:0,B.length]});
  inner.innerHTML=(V.err?`<p class="muted" style="color:#c0392b">読みこめません（${E(V.err)}）。Firebaseのルールを新しいもの（voice 入り）に貼りかえて「公開」してください。</p>`:'')
   +`<label>月 <select data-vmon>${(mons.length?mons:[ymNow()]).map(x=>`<option ${x===V.mon?'selected':''}>${x}</option>`).join('')}</select></label>
   <p style="margin:6px 0">回答 <b>${n}人</b>・平均 <b style="font-size:20px;color:#2f6fa0">${avg.toFixed(2)}</b> / 5・満足（😊😍）<b>${n?Math.round((dist[0][1]+dist[1][1])/n*100):0}%</b>・口コミのボタンを押した人 <b>${rv}人</b></p>
   ${dist.map(([v,k])=>`<div class="vbar"><span>${FACES[v-1][1]} ${FACES[v-1][2]}</span><i style="width:${k/mx*60}%"></i><b>${k}</b></div>`).join('')}
   ${tgs.length?`<h4 style="margin:10px 0 4px">よかったところ</h4>${tgs.map(([t,k])=>`<div class="vbar"><span>${E(t)}</span><i style="width:${k/tmx*60}%;background:#f08aa0"></i><b>${k}</b></div>`).join('')}`:''}
   ${trend.length>1?`<h4 style="margin:10px 0 4px">月ごとの平均</h4>${trend.map(([mo,a,k])=>`<div class="vbar"><span>${mo}</span><i style="width:${a/5*60}%;background:#8cc63f"></i><b>${a.toFixed(2)}（${k}人）</b></div>`).join('')}`:''}
   <h4 style="margin:10px 0 4px">ひとこと（${A.filter(x=>x.text).length}件）</h4>${A.filter(x=>x.text).map(x=>`<div class="vcm">${FACES[(x.s||3)-1][1]} ${E(x.text)}<br><small class="muted">${E(x.name||'')}・${new Date(x.t).toLocaleDateString('ja-JP')}${x.rv?'・口コミボタン✓':''}</small></div>`).join('')||'<p class="muted">まだありません</p>'}
   <details style="margin-top:10px"><summary><b>⚙ 口コミのリンク設定</b></summary>
    <label>Googleの口コミを書くページのURL<input data-vg value="${E(c.google||'')}" placeholder="https://g.page/r/……/review"></label>
    <small class="muted">Googleビジネスプロフィールの「クチコミをリクエスト」→「リンクをコピー」で取れます。空のときはボタンが出ません。</small>
    <label>InstagramのURL（なくてもOK）<input data-vi value="${E(c.insta||'')}" placeholder="https://www.instagram.com/……"></label>
    <button type="button" class="btn-main" data-vcs>保存</button></details>
   <small class="muted" style="display:block;margin-top:6px">ゲストには毎月1回「今月の333GYM、どうですか？」が出ます（+${EXP_VOICE}EXP）。答えたあと、全員に同じように口コミをお願いします（Googleの決まりで、口コミにごほうびは付けず、満足した人だけに頼むこともしません）。</small>`;
  inner.querySelector('[data-vmon]').onchange=ev=>{V.mon=ev.target.value;drawV()};
  inner.querySelector('[data-vcs]').onclick=async()=>{const g=inner.querySelector('[data-vg]').value.trim(),i=inner.querySelector('[data-vi]').value.trim();
    if((g&&!/^https:\/\//.test(g))||(i&&!/^https:\/\//.test(i))){toast('https:// から始まるURLを入れてください');return}
    try{await fs().doc('kqcfg/voice').set({google:g,insta:i,t:Date.now()});VCFG={google:g,insta:i};toast('⚙ 保存しました')}catch(e){alert('保存できませんでした：'+(e.code||e.message))}};
}
function placeV(){
  if(!isOwn()||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;let d=document.getElementById('vocp');if(d&&v.contains(d))return;
  d=document.createElement('details');d.id='vocp';d.className='acct vocp';d.innerHTML='<summary><b>🗣 ゲストの声（毎月の満足度・口コミ）</b> <small>運営代表責任者だけ</small></summary><div class="iwin"></div>';
  const a=document.getElementById('ownp');a?a.after(d):v.insertBefore(d,v.firstChild);d.addEventListener('toggle',()=>{if(d.open)loadV()});
}

// ---------- つなぎこみ ----------
const _r=render;render=function(){const r=_r.apply(this,arguments);
  try{placeGuest()}catch(e){console.warn('iwai',e)}
  try{placeT();placeV();line()}catch(e){console.warn('iwai',e)}
  return r};
async function boot(){
  if(isG()){await Promise.all([loadMine(0),loadVcfg()]);const m=me();if(m&&!m.tr){if(MYJOIN&&!m.joinDay){m.joinDay=MYJOIN;try{save()}catch(e){}}if(m.bday&&!m.bdPushed){pushBd(m);m.bdPushed=1;try{save()}catch(e){}}}try{placeGuest()}catch(e){}}
  if(isTr()){await loadT(0)}
}
let tries=0;const bt=setInterval(()=>{tries++;if(isG()||isTr()){clearInterval(bt);boot()}else if(tries>40)clearInterval(bt)},1500);
kqAuto('iwaiG',()=>{if(isG())loadMine(1).then(()=>{if(tab==='hero')try{placeGuest()}catch(e){}})});kqAuto('iwaiT',()=>{if(isTr())loadT(1)});

// お試し：?iwai=bd / ?iwai=ann で、いまの会員のお祝い画面を見る（EXPはつかない）
try{const q=new URLSearchParams(location.search).get('iwai');if(q==='bd'||q==='ann'){setTimeout(()=>{const m=me();if(!m)return;const d=today0();openIw(m,{kind:q,year:d.getFullYear(),date:ymdOf(d),k:0,n:3,key:'preview'},'preview')},1500)}}catch(e){}
window.kqIwai={openIw,myEvents,loadT,loadV};
try{placeGuest()}catch(e){}
})();
