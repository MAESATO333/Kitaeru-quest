// ===== 🌸 トレーニングの日の「一句」「お花」「花束」と、月末の「今月がんばりました式典！」（MITSUさん 2026-11-28）=====
// ・トレーニングがある日：始まる前に、お野菜十勇士かスタッフ勇者から俳句（今日の一句）が届く。
// ・トレーニングが終わった時間のあと：お花が一輪届く（花言葉つき）。
// ・1週間（月〜日）にトレーニングをして宿題もやったら：担当トレーナーから小さな花束。2週目・3週目・4週目と、花束が大きくなる。
// ・その月のラストのトレーニングを、休み（欠席）・遅刻なしでできたら：大きな花束の贈呈式「今月がんばりました式典！」（キャラクター総出）。
// ・費用0：俳句は前もって作った「上の句・中の句・下の句」を、季節とプログラムに合わせて組み合わせる（AIは使わない）。
//   AIで毎回作る時は費用が出るので、必ず先にMITSUさんの承認をとる（共通ルール4・5）。
// ・読みこみを増やさない：予約は、ゲストの画面がもう読んでいる自分の予約（kqMyBk）だけ。宿題は端末の中の記録（S.feed）で見る。
// ・あらし（こころの天気16〜22段階）の時も、責めない・急かさない言葉だけ。EXPの話はしない（ルール15）。花・花束・式典にEXPは付けない。
// ・ゲストにコース名（加圧高額など）は出さない。画面は勝手に動かさない（ルール3）。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const D=864e5,p2=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`,vk=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
const isAdm=()=>typeof ADMIN!=='undefined'&&ADMIN;
const hsh=s=>{let h=0;for(const c of String(s))h=(h*31+c.codePointAt(0))>>>0;return h};
const storm=()=>{try{return !!(window.kqStorm&&kqStorm())}catch(e){return false}};
const coach=m=>{try{return (window.coachOf&&coachOf(m))||''}catch(e){return ''}};
const heroes=()=>typeof HEROES!=='undefined'?HEROES:[];
const staff=()=>((window.kqStaff&&kqStaff.list)||[]).filter(c=>c&&c.name);
const PGN={lift:'加圧トレ',machine:'マシントレーニング',yoga:'YOGA',kapala:'カパラバティ',meal:'食事セラピー',cardio:'有酸素'};
const pg=prog=>{const t=String(prog||'');return /マシン/.test(t)?'machine':/YOGA|ヨガ/i.test(t)?'yoga':/カパラ|呼吸/.test(t)?'kapala':/食事/.test(t)?'meal':/有酸素/.test(t)?'cardio':/加圧/.test(t)?'lift':''};

// ---------------- 俳句（5・7・5）：季節の上の句 × プログラムの中の句 × 下の句 ----------------
const KAMI={
 win:['冬の朝','木枯らしに','霜柱','雪の日も','師走空','白い息','冬晴れや','こたつ出て','冬の星','初雪や'],
 spr:['春風に','桜咲く','春の朝','うぐいすの','たんぽぽや','花吹雪','春が来た','つくしんぼ','菜の花や','春の陽に'],
 sum:['夏の空','蝉の声','青嵐','夕立や','ひまわりの','夏祭り','入道雲','風鈴の','夏の朝','かき氷'],
 aut:['秋の空','紅葉狩り','月明かり','いわし雲','秋風に','栗ごはん','こおろぎの','秋晴れや','実りの日','虫の声']};
const NAKA={
 lift:['ベルトをしめて','加圧でぐっと','腕に力を','脚をきたえる','スクワットして','筋肉めざめ'],
 machine:['マシンにすわり','おもりをあげて','ゆっくりおろす','マシンとともに'],
 yoga:['ヨガのポーズで','息をととのえ','背すじのばして','心ほどいて'],
 kapala:['息をはきだし','おなかで息を','リズムよく吐く','呼吸ととのえ'],
 meal:['野菜をたべて','よくかんで食べ','いろどりごはん'],
 cardio:['歩いて走り','汗をかきつつ','息をはずませ'],
 any:['今日もジムへと','一歩前へと','仲間とともに','笑顔でむかう','からだめざめる','今日の一歩を']};
const SHIMO=['一歩ずつ','花ひらく','ほほえみて','かがやけり','明日もまた','夢近し','心晴れ','かろやかに','元気の日','ありがとう','いざゆかん','楽しもう','ふみだそう','のびやかに','光さす'];
// あらしの日は、そっと寄りそう下の句だけ
const SHIMO_CALM=['ありがとう','ほほえみて','光さす','のびやかに','心晴れ'];
const season=d=>{const m=d.getMonth()+1;return m<=2||m===12?'win':m<=5?'spr':m<=8?'sum':'aut'};
window.kqHaikuCount=()=>Object.values(KAMI).reduce((a,k)=>a+k.length,0)/4*Object.keys(PGN).reduce((a,p)=>a+NAKA[p].length+NAKA.any.length,0)*SHIMO.length;
const HHK='kq-haiku-hist';
function makeHaiku(p,seed){const d=new Date(),K=KAMI[season(d)],N=(NAKA[p]||[]).concat(NAKA.any),L=storm()?SHIMO_CALM:SHIMO;let H=[];try{H=JSON.parse(localStorage.getItem(HHK)||'[]')}catch(e){}
 for(let i=0;i<20;i++){const a=(seed+i*7)%K.length,b=(hsh(seed+'n'+i))%N.length,c=(hsh(seed+'s'+i))%L.length,k=`${a}.${b}.${c}`;if(H.includes(K[a]+N[b]+L[c])&&i<19)continue;
  H.push(K[a]+N[b]+L[c]);try{localStorage.setItem(HHK,JSON.stringify(H.slice(-120)))}catch(e){}return [K[a],N[b],L[c]]}}
const HAIKU_WORD={v:['今日のトレーニングに、一句おくるよ！','がんばる{n}へ、ミドリ村から一句！','トレーニングの前に、ひとつ詠んでみたよ。'],s:['トレーニングの前に、一句お届けします。','今日の{n}さんへ、一句お贈りします。','お会いできるのを楽しみに、一句詠みました。']};

// ---------------- お花（花言葉はやさしい意味のものだけ）----------------
const FL=[['🌼','ガーベラ','希望・前進'],['🌻','ひまわり','憧れ・情熱'],['🌸','スイートピー','門出・やさしい思い出'],['🤍','かすみ草','感謝・幸福'],['💐','ピンクのカーネーション','感謝'],['🌼','マーガレット','信頼・真実の友情'],['🌹','ラナンキュラス','とても魅力的'],['🤍','白いアネモネ','希望・期待'],['🌸','コスモス','調和・まごころ'],['🧡','オレンジのガーベラ','冒険心・忍耐強さ'],['🔔','スズラン','再び幸せが訪れる'],['🌸','桜','精神の美'],['💛','菜の花','快活・明るさ'],['💙','ネモフィラ','どこでも成功'],['🌼','デイジー','希望・平和'],['💙','ブルースター','信じあう心'],['🌺','アルストロメリア','持続・未来への憧れ'],['💛','フリージア','友情・あどけなさ'],['🌼','カモミール','逆境で生まれる力'],['❤️','ポインセチア','祝福・幸運を祈る'],['🌺','赤いツバキ','控えめなすばらしさ'],['💜','ストック','永遠の美・愛の絆'],['🤍','クリスマスローズ','いたわり'],['💜','ビオラ','誠実・信頼'],['🌹','ピンクのバラ','感謝・上品'],['💙','リンドウ','勝利・正義'],['🌺','ダリア','感謝・華麗'],['💜','キキョウ','誠実'],['🌸','ナデシコ','勇敢・純粋'],['🌷','白いチューリップ','新しい始まり']];
const FLW={v:['トレーニングおつかれさま！ お花を一輪どうぞ🌸','今日のがんばりに、ミドリ村からお花のプレゼント！','おつかれさま！ {n}にぴったりのお花を見つけてきたよ！'],s:['本日のトレーニング、お疲れさまでした。お花を一輪お贈りします。','今日もありがとうございました。感謝をこめて、お花を一輪。','お疲れさまでした。今日の{n}さんに、このお花を。']};

// ---------------- 予約・来館・宿題（読みこみなし）----------------
const myBk=()=>{try{return (window.kqMyBk&&kqMyBk())||null}catch(e){return null}};
const live=r=>r&&r.date&&r.st!=='tori'&&r.st!=='cxl';
const endOf=r=>{const [h,mi]=String(r.time||'10:00').split(':').map(Number);return new Date(r.date+'T00:00').getTime()+((h||0)*60+(mi||0)+(+r.min||60))*6e4};
const startOf=r=>endOf(r)-(+r.min||60)*6e4;
function todayBk(){const B=myBk();if(!B)return null;const t=ymd(new Date());return B.filter(r=>live(r)&&r.st!=='fu'&&r.date===t).sort((a,b)=>(a.time||'').localeCompare(b.time||''))}
const visited=(m,d)=>(m.visits||[]).map(String).includes(vk(d));
function weekStart(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function trainedIn(m,a,b){const B=myBk()||[],now=Date.now();if(B.some(r=>live(r)&&r.st!=='fu'&&endOf(r)<=now&&startOf(r)>=a&&startOf(r)<b))return true;for(let t=a;t<b&&t<=now;t+=D)if(visited(m,new Date(t)))return true;return false}
function hwIn(m,a,b){return (S.feed||[]).some(f=>f.who===m.id&&f.t>=a&&f.t<b&&/宿題/.test(String(f.text||'')))}

// ---------------- 端末に残す（m.hana）----------------
const st=m=>{m.hana=m.hana||{d:{},w:{},c:{}};['d','w','c'].forEach(k=>m.hana[k]=m.hana[k]||{});return m.hana};
function sender(m,seed,preferCoach){const HS=heroes(),SL=staff(),c=coach(m),mine=SL.find(x=>x.name===c);
 if(preferCoach&&mine)return {s:mine};if(seed%2===0&&HS.length)return {v:HS[seed%HS.length]};if(SL.length)return {s:SL[seed%SL.length]};return HS.length?{v:HS[0]}:null}
const who=x=>x&&x.v?`🌱 ${x.v.name}`:x&&x.s?`🛡 ${x.s.title||''}（${x.s.name}）`:'';
const face=x=>{if(x&&x.s){try{return `<img class="hnf" src="${kqStaff.url(x.s.name)}" alt="">`}catch(e){}}return x&&x.v?`<canvas class="hnf" data-hnh="${x.v.key}"></canvas>`:''};
const nm=(m,x)=>x&&x.v?(m.name||'')+(x.v.key==='broccoli'||x.v.key==='shoga'?'どの':''):(m.name||'')+'さん';
const fillN=(t,m,x)=>t.replace(/\{n\}/g,nm(m,x));

// 今日の一句・お花・今週の花束を決める（1日1回・1週1回。端末に残すので、同じ日に開き直しても同じもの）
function update(m){const H=st(m),now=new Date(),dk=ymd(now),TB=todayBk();let ch=false;
 const day=H.d[dk]||{};const tb=TB&&TB[0],came=visited(m,now);
 if((tb||came)&&!day.h){const seed=hsh(dk+'|'+m.id),p=tb?pg(tb.prog):'',x=sender(m,seed,false);day.h={k:makeHaiku(p,seed),who:x?(x.v?{v:x.v.key}:{s:x.s.name}):null,t:Date.now(),w:seed%3};ch=true}
 const last=TB&&TB.length?TB[TB.length-1]:null;
 if(!day.f&&((last&&Date.now()>=endOf(last))||(!TB&&came)||(TB&&!TB.length&&came))){const seed=hsh(dk+'|f|'+m.id),x=sender(m,seed+1,false);day.f={i:seed%FL.length,who:x?(x.v?{v:x.v.key}:{s:x.s.name}):null,t:Date.now(),w:seed%3};ch=true;try{toast(`🌸 お花が一輪届きました（${FL[day.f.i][1]}）`)}catch(e){}}
 if(day.h||day.f)H.d[dk]=day;
 // 今週の花束（月〜日）：トレーニング＋宿題。その月の何回目の花束かで大きくなる（1〜4）
 const ws=weekStart(now),wk=ymd(ws);if(!H.w[wk]&&trainedIn(m,ws.getTime(),ws.getTime()+7*D)&&hwIn(m,ws.getTime(),ws.getTime()+7*D)){
  const ym=dk.slice(0,7),n=Object.keys(H.w).filter(k=>(H.w[k].ym||'')===ym).length+1;H.w[wk]={ym,n:Math.min(4,n),tr:coach(m)||'',t:Date.now()};ch=true;try{toast(`💐 ${coach(m)||'トレーナー'}から花束が届きました！`)}catch(e){}}
 // 古いものは消す（一句・お花は60日、花束は1年）
 Object.keys(H.d).forEach(k=>{if(k<ymd(new Date(Date.now()-60*D)))delete H.d[k]});Object.keys(H.w).forEach(k=>{if(k<ymd(new Date(Date.now()-366*D)))delete H.w[k]});
 if(ch)try{save()}catch(e){}
 return {day,wk:H.w[wk],tb}}

// ---------------- 月末の「今月がんばりました式典！」----------------
// その月の予約（取り消しをのぞく）のうち、いちばん最後のトレーニングが終わった後。欠席（不来）・遅刻が1回もなければ開く。
function ceremonyDue(m){const B=myBk();if(!B)return null;const now=new Date(),ym=ymd(now).slice(0,7);if(st(m).c[ym])return null;
 const L=B.filter(r=>live(r)&&String(r.date).slice(0,7)===ym).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));if(!L.length)return null;
 const last=L[L.length-1];if(last.date!==ymd(now)||Date.now()<endOf(last))return null;
 if(L.some(r=>r.st==='fu'||r.late))return null;return {ym,n:L.length}}
const BIGF=['🌹','🌷','🌻','🌸','🌼','💐','🌺','🪻','🤍','💛'];
function bouquet(n){const k=[3,5,8,12][Math.max(0,Math.min(3,(n||1)-1))];let s='';for(let i=0;i<k;i++)s+=BIGF[(i*3+n)%BIGF.length];return s}
function openCeremony(m,info,demo){const old=document.getElementById('kqcer');if(old)old.remove();const tr=coach(m)||'トレーナー',calm=storm();
 const o=document.createElement('div');o.id='kqcer';const HS=heroes(),SL=staff();
 const lines=[['v',`${m.name||''}、今月ほんとうにおつかれさま！ 一回も休まず、遅れずに来てくれたね！`],['s',`${m.name||''}さん、今月のトレーニング、すべて時間どおりにやりとげられました。心から拍手を送ります。`],['v','みんなでお祝いだ〜！ 花束、どーんと受けとって！'],['s','毎回の積み重ねが、からだと心をしっかり育てています。来月も一緒に楽しみましょう。']];
 o.innerHTML=`<div class="cerbox" role="dialog" aria-label="今月がんばりました式典"><button type="button" class="cerx" aria-label="とじる">×</button>
  <div class="cerban">🎊 今月がんばりました式典！ 🎊</div>
  <div class="cerstage"><div class="cercurtain l"></div><div class="cercurtain r"></div>
   <div class="cerrow back">${SL.map(c=>{try{return `<img src="${kqStaff.url(c.name)}" alt="${E(c.title)}" title="${E(c.title)}（${E(c.name)}）">`}catch(e){return ''}}).join('')}</div>
   <div class="cercenter"><div class="cerguest">🙌<b>${E(m.name||'')}さん</b></div><div class="cerbq"><span>${bouquet(4)}${bouquet(3)}</span><i>🎀</i></div><small>大きな花束の贈呈</small></div>
   <div class="cerrow front">${HS.map(h=>`<canvas data-hnh="${h.key}" title="${E(h.name)}"></canvas>`).join('')}</div></div>
  <div class="cercert"><b>賞状</b><p>${E(m.name||'')} 殿<br>あなたは${info&&info.ym?+info.ym.slice(5)+'月':'今月'}の${info&&info.n?info.n+'回の':''}トレーニングを、お休み・遅刻なく、最後までやりとげました。<br>その努力をたたえ、ここに大きな花束を贈ります。</p><small>333GYM　担当 ${E(tr)}・スタッフ勇者一同・お野菜十勇士一同</small></div>
  <div class="cermsg">${lines.map(([k,t],i)=>{const x=k==='v'?(HS[(i*3)%Math.max(1,HS.length)]?{v:HS[(i*3)%HS.length]}:null):(SL[i%Math.max(1,SL.length)]?{s:SL[i%SL.length]}:null);return x?`<div class="cerl">${face(x)}<div><b>${E(who(x))}より</b>${E(t)}</div></div>`:''}).join('')}
   ${calm?'<p class="cerq">つらい気持ちの日は、ゆっくり見てくださいね。いつでもそばにいます。</p>':''}</div>
  <button type="button" class="btn-main cerok">ありがとう！</button></div>`;
 document.body.appendChild(o);o.querySelectorAll('canvas[data-hnh]').forEach(c=>{try{drawHero(c,HS.find(h=>h.key===c.dataset.hnh))}catch(e){}});
 const close=()=>{o.remove();if(!demo&&info){st(m).c[info.ym]=Date.now();try{save()}catch(e){}}};o.querySelector('.cerx').onclick=close;o.querySelector('.cerok').onclick=close;
 if(!calm){const c=document.createElement('div');c.className='cerconf';const P=[...'🎉🎊🌸💐✨🌼🥕🍅🎈'];c.innerHTML=Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${(Math.random()*1.8).toFixed(2)}s">${P[i%P.length]}</i>`).join('');o.appendChild(c);setTimeout(()=>c.remove(),5600)}}
window.kqCeremonyDemo=()=>{const m=typeof me==='function'?me():null;if(m)openCeremony(m,{ym:ymd(new Date()).slice(0,7),n:8},true)};

// ---------------- 画面（冒険者画面の上の方に1枚のカード）----------------
function css(){if(document.getElementById('hncss'))return;const s=document.createElement('style');s.id='hncss';s.textContent=`
#kqhana{background:#fff;border:2px solid #f3c6d6;border-radius:18px;padding:12px 14px;margin:10px 0;color:#3a2f33}
#kqhana h3{margin:0 0 6px;font-size:16px;color:#c0456e}#kqhana .hnb{display:flex;gap:10px;align-items:flex-start;margin-top:8px;padding-top:8px;border-top:1px dashed #f3c6d6}
#kqhana .hnb:first-of-type{border-top:0;padding-top:0}.hnf{width:40px;height:46px;flex:0 0 40px;image-rendering:pixelated;object-fit:contain}
.hnku{font-size:18px;font-weight:700;line-height:1.7;color:#2f6b12;letter-spacing:.06em}.hnfl{font-size:30px}.hnbq{font-size:22px;letter-spacing:-2px;line-height:1.1}
#kqhana small{color:#8a7a80;display:block}
#kqcer{position:fixed;inset:0;z-index:9999;background:rgba(255,240,246,.92);overflow:auto;-webkit-overflow-scrolling:touch}
.cerbox{max-width:640px;margin:14px auto;background:#fffdf7;border:3px solid #f0b6c9;border-radius:22px;padding:14px;position:relative;box-shadow:0 6px 24px rgba(200,80,120,.18)}
.cerx{position:absolute;right:10px;top:8px;border:0;background:none;font-size:24px;color:#a77}
.cerban{text-align:center;font-weight:900;font-size:20px;color:#fff;background:linear-gradient(90deg,#f48fb1,#ffb74d,#9ccc65);border-radius:999px;padding:8px 12px;margin:4px 26px 10px}
.cerstage{position:relative;background:linear-gradient(#fff8e1,#fde7ef 60%,#e8f5d8);border:3px solid #f6c453;border-radius:16px;padding:10px 6px 8px;overflow:hidden}
.cercurtain{position:absolute;top:0;width:18%;height:100%;background:repeating-linear-gradient(90deg,#f8bbd0 0 10px,#f48fb1 10px 20px);opacity:.75}.cercurtain.l{left:0;border-radius:0 0 40px 0}.cercurtain.r{right:0;border-radius:0 0 0 40px}
.cerrow{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;position:relative}.cerrow img,.cerrow canvas{width:44px;height:52px;image-rendering:pixelated;object-fit:contain}
.cerrow.front canvas{width:48px;height:56px}.cercenter{text-align:center;margin:6px 0;position:relative}.cerguest b{display:block;font-size:18px;color:#c0456e}
.cerbq{display:inline-flex;flex-direction:column;align-items:center}.cerbq span{display:flex;flex-wrap:wrap;justify-content:center;max-width:190px;font-size:28px;line-height:1;letter-spacing:-6px;filter:drop-shadow(0 2px 2px rgba(200,80,120,.25))}.cerbq i{font-style:normal;font-size:34px;margin-top:-8px}.cercert{margin:12px 4px;border:3px double #d4a83a;border-radius:10px;background:#fffef5;padding:10px 12px;text-align:center}.cercert b{font-size:20px;letter-spacing:.4em;color:#8a6d1d}
.cercert p{margin:6px 0;line-height:1.8;font-size:14px}.cercert small{color:#7a6a40}.cerl{display:flex;gap:8px;align-items:flex-start;margin:6px 0;font-size:14px}.cerl b{display:block;font-size:12px;color:#8a7a80}
.cerq{font-size:13px;color:#4a7fc1}.cerok{width:100%;margin-top:10px}
.cerconf{position:fixed;inset:0;pointer-events:none;overflow:hidden}.cerconf i{position:absolute;top:-30px;font-style:normal;font-size:22px;animation:cerfall 3.8s linear forwards}
@keyframes cerfall{to{transform:translateY(110vh) rotate(540deg)}}`;document.head.appendChild(s)}
function place(){if(isAdm()||typeof tab==='undefined'||tab!=='hero')return;const m=typeof me==='function'?me():null;if(!m||m.tr)return;const v=document.getElementById('view');if(!v)return;
 const old=document.getElementById('kqhana');if(old&&v.contains(old))return;css();
 const {day,wk,tb}=update(m);const parts=[];
 if(day.h&&day.h.k){const x=day.h.who&&(day.h.who.v?{v:heroes().find(h=>h.key===day.h.who.v)}:{s:staff().find(c=>c.name===day.h.who.s)});const W=x&&x.s?HAIKU_WORD.s:HAIKU_WORD.v;
  parts.push(`<div class="hnb">${face(x)}<div><small>${E(who(x))}より ${tb&&Date.now()<startOf(tb)?`・トレーニングの前に`:''}</small>${E(fillN(W[day.h.w%W.length],m,x))}<div class="hnku">${day.h.k.map(E).join('<br>')}</div></div></div>`)}
 if(day.f){const f=FL[day.f.i%FL.length],x=day.f.who&&(day.f.who.v?{v:heroes().find(h=>h.key===day.f.who.v)}:{s:staff().find(c=>c.name===day.f.who.s)});const W=x&&x.s?FLW.s:FLW.v;
  parts.push(`<div class="hnb"><span class="hnfl">${f[0]}</span><div><small>${E(who(x))}より</small>${E(fillN(W[day.f.w%W.length],m,x))}<br><b>${E(f[1])}</b>　花言葉：「${E(f[2])}」</div></div>`)}
 else if(day.h&&tb)parts.push(`<div class="hnb"><span class="hnfl">🌱</span><div><small>トレーニングが終わったら、お花が一輪届きます（${E(String(new Date(endOf(tb)).getHours()))}:${p2(new Date(endOf(tb)).getMinutes())}ごろから）</small></div></div>`);
 if(wk){const nn=['小さな','すこし大きな','大きな','とっても大きな'][wk.n-1]||'小さな';
  parts.push(`<div class="hnb"><span class="hnbq">${bouquet(wk.n)}</span><div><small>💐 担当 ${E(wk.tr||'トレーナー')}より・今月${wk.n}つ目の花束</small>今週もトレーニングと宿題、よくがんばりました！ ${nn}花束を贈ります。${wk.n<4?'来週もトレーニングと宿題で、花束がもっと大きくなりますよ。':'今月はこれがいちばん大きな花束です！'}</div></div>`)}
 if(!parts.length)return;
 const d=document.createElement('section');d.id='kqhana';d.innerHTML=`<h3>🌸 今日の一句とお花</h3>${parts.join('')}`;
 const a=document.getElementById('kqsmsg')||document.getElementById('bmsg')||v.querySelector('.scene');a?a.after(d):v.prepend(d);
 d.querySelectorAll('canvas[data-hnh]').forEach(c=>{try{drawHero(c,heroes().find(h=>h.key===c.dataset.hnh))}catch(e){}});
 const cer=ceremonyDue(m);if(cer&&!document.getElementById('kqcer'))setTimeout(()=>{try{openCeremony(me(),cer,false)}catch(e){}},1200)}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{place();setTimeout(place,0)}catch(e){console.warn('hana',e)}return r};
// 予約は少しあとから読みこまれるので、読みこめたら1回だけ置き直す（読みこみは増やさない）
let tries=0;const wait=()=>{if(myBk()){try{const o=document.getElementById('kqhana');if(o)o.remove();place()}catch(e){}return}if(++tries<20)setTimeout(wait,1500)};setTimeout(wait,1500);
})();
