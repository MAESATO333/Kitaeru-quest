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
// 2026-12-04 MITSUさん②：お花・一句は、決まった予約（本予約・来館）だけ。送信中の仮予約（kari）や変更の希望中（hen）では出さない
const sure=r=>['kaku','gok','rai'].includes(r.st);
function todayBk(){const B=myBk();if(!B)return null;const t=ymd(new Date());return B.filter(r=>live(r)&&sure(r)&&r.date===t).sort((a,b)=>(a.time||'').localeCompare(b.time||''))}
const visited=(m,d)=>(m.visits||[]).map(String).includes(vk(d));
function weekStart(d){const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function trainedIn(m,a,b){const B=myBk()||[],now=Date.now();if(B.some(r=>live(r)&&sure(r)&&endOf(r)<=now&&startOf(r)>=a&&startOf(r)<b))return true;for(let t=a;t<b&&t<=now;t+=D)if(visited(m,new Date(t)))return true;return false}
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
// パーフェクトな月だけ（2026-11-28 MITSUさん）：①その月に決まっていたトレーニング（予約・取消をのぞく）を全部やった（入室か来館の印）
// ②遅刻・欠席なし ③宿題の提出100%（その月に出ていた宿題すべてに「やった！」の報告。宿題が出ていない月は①②だけ）
// 2026-11-30 MITSUさん「予定を何回かに分けて入れる方には、月の途中で届く。月末にまとめて配信」：
// 前は「その時点で入っている、その月の最後の予約」が終わった後に開くと出ていたため、あとから同じ月に予約を足す人には月の途中で届いていた。
// いまは月が終わってから（翌月1日の0時から、翌月の間に初めて開いた時）、前の月の分を1回だけ決めて出す。月の途中では出さない。
const attended=(m,r)=>r.st==='rai'||visited(m,new Date(r.date+'T00:00'));
function ceremonyDue(m){const B=myBk();if(!B)return null;const now=new Date(),ym=ymd(new Date(now.getFullYear(),now.getMonth()-1,1)).slice(0,7);if(st(m).c[ym])return null;
 const L=B.filter(r=>live(r)&&String(r.date).slice(0,7)===ym).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));if(!L.length)return null;
 const last=L[L.length-1];if(Date.now()<endOf(last))return null;
 if(L.some(r=>r.st==='fu'||r.late||!attended(m,r)))return null;
 const hw=window.kqHwMonth?kqHwMonth(ym):{n:0,done:0,ok:true};if(!hw||!hw.ok)return null;
 return {ym,n:L.length,d:last.date,h:hw.n}}
const BIGF=['🌹','🌷','🌻','🌸','🌼','💐','🌺','🪻','🤍','💛'];
const bqArt=(n,seed)=>{try{if(window.kqBouquetSVG)return kqBouquetSVG(n,seed)}catch(e){}return ''};
function bouquet(n){const k=[3,5,8,12][Math.max(0,Math.min(3,(n||1)-1))];let s='';for(let i=0;i<k;i++)s+=BIGF[(i*3+n)%BIGF.length];return s}
// 賞状の記録（端末の m.hana.c に残し、stats/{uid} にも写す＝トレーナーも見られる・機種変更しても残る）
const jd=d=>{const [y,mo,da]=String(d||'').split('-').map(Number);return y?`${y}年${mo}月${da}日`:''};
function awards(m){const C=st(m).c;return Object.keys(C).sort().map(ym=>{const v=C[ym];return v&&typeof v==='object'?{ym,d:v.d||'',n:v.n||0,h:v.h||0,tr:v.tr||'',no:v.no||0}:{ym,d:'',n:0,h:0,tr:'',no:0}})}
window.kqAwards=m=>{try{return awards(m).filter(a=>a.d).map(a=>({ym:a.ym,d:a.d,n:a.n,h:a.h,tr:a.tr,no:a.no}))}catch(e){return []}};
function record(m,info){const H=st(m);if(H.c[info.ym]&&typeof H.c[info.ym]==='object')return H.c[info.ym];
 const no=awards(m).filter(a=>a.d).length+1;H.c[info.ym]={t:Date.now(),d:info.d||ymd(new Date()),n:info.n||0,h:info.h||0,tr:coach(m)||'',no};try{save()}catch(e){};return H.c[info.ym]}
function openCeremony(m,info,demo){const old=document.getElementById('kqcer');if(old)old.remove();const calm=storm();
 const rec=info&&!demo?record(m,info):(info&&info.rec)||{d:ymd(new Date()),n:info&&info.n||0,tr:coach(m)||'',no:1};
 const tr=rec.tr||coach(m)||'トレーナー',dt=jd(rec.d),mon=+String(info&&info.ym||rec.d||ymd(new Date())).slice(5,7);
 const o=document.createElement('div');o.id='kqcer';const HS=heroes(),SL=staff(),mine=SL.find(c=>c.name===tr)||SL[0];
 const img=c=>{try{return c?`<img src="${kqStaff.url(c.name)}" alt="${E(c.title||c.name)}" title="${E(c.title||'')}（${E(c.name)}）">`:''}catch(e){return ''}};
 const lines=[['v',`${m.name||''}、${mon}月ほんとうにおつかれさま！ 一回も休まず、遅れずに来てくれたね！`],['s',`${m.name||''}さん、${mon}月のトレーニング、すべて時間どおりにやりとげられました。心から拍手を送ります。`],['v','みんなでお祝いだ〜！ 花束、どーんと受けとって！'],['s','毎回の積み重ねが、未来のからだをつくっています。来月もいっしょに楽しみましょう。']];
 o.innerHTML=`<div class="cerbox" role="dialog" aria-label="今月がんばりました式典"><button type="button" class="cerx" aria-label="とじる">×</button>
  <div class="cerroof"><i class="cerball"></i></div><div class="cersign"><b>🏯 武道館 キタエル式典ホール</b><span>本日の式典：${mon}月 がんばりました式典</span></div>
  <div class="cerhall${calm?' calm':''}"><div class="cerfly">${calm?'':Array.from({length:16},(_,i)=>`<i style="top:${8+(i*37)%78}%;animation-delay:${(i*0.55).toFixed(2)}s;animation-duration:${(5+(i%5)*0.9).toFixed(1)}s">${['🌸','🌷','🌼','🌹','💐','🌻','🪻','✨'][i%8]}</i>`).join('')}</div>
   <div class="cerflags">${Array.from({length:14},(_,i)=>`<i style="background:${['#f48fb1','#ffd54f','#9ccc65','#81d4fa','#ffab91'][i%5]}"></i>`).join('')}</div>
   <div class="cerbanner">🎊 ${mon}月 がんばりました式典 🎊</div>
   <div class="cerstage"><div class="cercurtain l"></div><div class="cercurtain r"></div>
    <div class="cerlab">🛡 ステージ：スタッフ勇者のみなさん</div>
    <div class="cerrow back">${SL.filter(c=>c!==mine).map(img).join('')}</div>
    <div class="cercenter">
     <div class="cerstand">💐<i></i></div>
     <div class="cerguest"><div class="cerstar">⭐</div><div class="cerwho">🙌</div><b>${E(m.name||'')}さん</b><small>きょうの主役</small></div>
     <div class="cergive"><div class="cerbq">${bqArt(5,hsh((m.id||'g')+'|'+(info&&info.ym||'')))||`<span>${bouquet(4)}</span><i>🎀</i>`}</div><div class="certr">${img(mine)}<div class="cerpod">演台</div></div><small>担当 ${E(tr)}から<br>花束の贈呈</small></div>
     <div class="cerstand">💐<i></i></div>
    </div>
    <div class="cersteps"><i></i><i></i></div>
   </div>
   <div class="cercarpet"></div>
   <div class="cerseats"><div class="cerlab">🌱 応援席：お野菜十勇士のみんな</div><div class="cerrow front">${HS.map(h=>`<div class="cerseat"><canvas data-hnh="${h.key}" title="${E(h.name)}"></canvas><i></i></div>`).join('')}</div></div>
  </div>
  <ol class="cerprog"><li>開会のことば</li><li>花束の贈呈</li><li>賞状の授与</li><li>みんなでお祝い</li></ol>
  <div class="cercert"><div class="cerno">第${rec.no||1}号</div><h4>賞　状</h4><p class="cernm">${E(m.name||'')} 殿</p>
   <p>あなたは${dt?String(rec.d).slice(0,4)+'年':''}${mon}月に決まっていた${rec.n?rec.n+'回の':''}トレーニングを、遅刻・欠席なく、すべてやりとげました。<br>${rec.h?`出された宿題${rec.h}件も、100％提出しました。<br>`:''}パーフェクトなひと月を心からたたえ、ここに大きな花束を贈ります。</p>
   <p class="cerdt">${E(dt)}</p><p class="cerby">333GYM　担当 ${E(tr)}<br>スタッフ勇者一同・お野菜十勇士一同</p><span class="cerin">333<br>GYM</span></div>
  <p class="cersaved">${demo&&!(info&&info.again)?'（見本の画面です。記録には残りません）':`この賞状は「🏆 わたしの賞状」に残ります。いつでも見返せます。`}</p>
  <div class="cermsg">${lines.map(([k,t],i)=>{const x=k==='v'?(HS.length?{v:HS[(i*3)%HS.length]}:null):(SL.length?{s:SL[i%SL.length]}:null);return x?`<div class="cerl">${face(x)}<div><b>${E(who(x))}より</b>${E(t)}</div></div>`:''}).join('')}
   ${calm?'<p class="cerq">つらい気持ちの日は、ゆっくり見てくださいね。いつでもそばにいます。</p>':''}</div>
  <button type="button" class="btn-main cerok">ありがとう！</button></div>`;
 document.body.appendChild(o);o.querySelectorAll('canvas[data-hnh]').forEach(c=>{try{drawHero(c,HS.find(h=>h.key===c.dataset.hnh))}catch(e){}});
 const close=()=>{o.remove();if(!demo){const k=document.getElementById('kqhana');if(k){k.remove();try{place()}catch(e){}}}};o.querySelector('.cerx').onclick=close;o.querySelector('.cerok').onclick=close;
 if(!calm&&!(info&&info.again)){const c=document.createElement('div');c.className='cerconf';const P=[...'🎉🎊🌸💐✨🌼🥕🍅🎈'];c.innerHTML=Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${(Math.random()*1.8).toFixed(2)}s">${P[i%P.length]}</i>`).join('');o.appendChild(c);setTimeout(()=>c.remove(),5600)}}
window.kqCeremonyDemo=()=>{const m=typeof me==='function'?me():null;if(m)openCeremony(m,{ym:ymd(new Date()).slice(0,7),n:8,rec:{d:ymd(new Date()),n:8,h:3,tr:coach(m)||'',no:1}},true)};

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
.cerroof{margin:0 auto -3px;width:72%;height:26px;background:linear-gradient(#7fb069,#5a8f4a);clip-path:polygon(12% 100%,88% 100%,72% 0,28% 0);position:relative}
.cerball{position:absolute;left:50%;top:-2px;transform:translateX(-50%);width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#e0b020)}
.cerfly{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}.cerhall>*:not(.cerfly){position:relative;z-index:1}.cerlab,.cerguest b,.cergive small{background:rgba(255,255,255,.85);border-radius:8px}.cerfly i{position:absolute;left:-30px;font-style:normal;font-size:20px;animation:cerfly 6s linear infinite}
@keyframes cerfly{0%{transform:translate(0,0) rotate(0)}25%{transform:translate(28vw,-18px) rotate(90deg)}50%{transform:translate(55vw,10px) rotate(180deg)}75%{transform:translate(80vw,-14px) rotate(270deg)}100%{transform:translate(110vw,6px) rotate(360deg)}}
@keyframes cerhop{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@keyframes cersway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes cerpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}@keyframes certw{0%,100%{opacity:.4;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}
.cerrow.back img{animation:cerhop 1.1s ease-in-out infinite}.cerrow.back img:nth-child(2n){animation-delay:.35s}.cerrow.back img:nth-child(3n){animation-delay:.7s}
.cerseat canvas{animation:cerhop .9s ease-in-out infinite}.cerseat:nth-child(2n) canvas{animation-delay:.3s}.cerseat:nth-child(3n) canvas{animation-delay:.6s}
.cerwho{animation:cerpulse 1.4s ease-in-out infinite}.cerstar{animation:certw 1.2s ease-in-out infinite}.cerbq{animation:cersway 2.2s ease-in-out infinite;transform-origin:50% 100%}
.certr img{animation:cerhop 1.3s ease-in-out infinite}.cerstand{animation:cersway 3s ease-in-out infinite;transform-origin:50% 100%}.cerbanner{animation:cersway 3.4s ease-in-out infinite}
.cerflags i{animation:cersway 1.6s ease-in-out infinite}.cerflags i:nth-child(2n){animation-delay:.5s}
.cerhall.calm *{animation:none!important}
@media (prefers-reduced-motion:reduce){#kqcer *{animation:none!important}.cerfly{display:none}}
.cersign{margin:0 34px 8px;text-align:center;background:#fff;border:3px solid #c9a227;border-radius:10px;padding:6px 8px;box-shadow:0 3px 0 #e0c46a}
.cersign b{display:block;font-size:16px;color:#7a5a10;letter-spacing:.04em;white-space:nowrap}.cersign span{font-size:12px;color:#9a8550}
.cerhall{position:relative;background:linear-gradient(#fff6e0 0,#fff6e0 62%,#efe3cf 62%,#e8d8bf 100%);border:3px solid #e8c77a;border-radius:16px;padding:6px 6px 10px;overflow:hidden}
.cerflags{display:flex;justify-content:space-around}.cerflags i{width:14px;height:18px;clip-path:polygon(0 0,100% 0,50% 100%);display:block}
.cerbanner{transform-origin:50% 0;margin:4px auto 6px;width:fit-content;max-width:92%;text-align:center;font-weight:900;font-size:18px;color:#fff;background:linear-gradient(90deg,#f48fb1,#ffb74d,#9ccc65);border-radius:8px;padding:6px 14px;box-shadow:0 3px 0 #e0789c}
.cerstage{position:relative;background:linear-gradient(#fffdf2,#fde7ef);border:4px solid #f6c453;border-radius:14px 14px 4px 4px;padding:6px 4px 0;box-shadow:0 6px 0 #e7b23f;margin:0 2px}
.cercurtain{position:absolute;top:0;width:12%;height:100%;background:repeating-linear-gradient(90deg,#f8bbd0 0 8px,#f48fb1 8px 16px);opacity:.8;z-index:0}.cercurtain.l{left:0;border-radius:0 0 30px 0}.cercurtain.r{right:0;border-radius:0 0 0 30px}
.cerlab{position:relative;z-index:1;text-align:center;font-size:12px;font-weight:800;color:#8a5a6a;margin:2px 0}
.cerrow{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;position:relative;z-index:1}.cerrow img{width:40px;height:48px;image-rendering:pixelated;object-fit:contain}
.cercenter{position:relative;z-index:1;display:flex;align-items:flex-end;justify-content:center;gap:6px;margin:6px 0 0;padding:0 12%}
.cerstand{font-size:26px;text-align:center;line-height:1}.cerstand i{display:block;width:4px;height:34px;background:#b98b4e;margin:0 auto}
.cerguest{text-align:center;position:relative;padding:0 4px}.cerstar{font-size:14px}.cerwho{font-size:40px;line-height:1.1}.cerguest b{display:block;font-size:14px;color:#c0456e;white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis}.cerguest small{display:inline-block;font-size:11px;color:#fff;background:#f06292;border-radius:999px;padding:1px 8px}
.cergive{text-align:center}.cergive small{display:block;font-size:11px;font-weight:800;color:#2f6b12;line-height:1.3}
.cerbq svg{width:112px;height:112px;display:block}.hnbq svg{width:100%;height:auto;display:block}.cerbq{display:inline-flex;flex-direction:column;align-items:center}.cerbq span{display:flex;flex-wrap:wrap;justify-content:center;max-width:96px;font-size:17px;line-height:1;letter-spacing:-4px;filter:drop-shadow(0 2px 2px rgba(200,80,120,.25))}.cerbq i{font-style:normal;font-size:22px;margin-top:-6px}
.certr{display:flex;align-items:flex-end;justify-content:center;gap:2px}.certr img{width:50px;height:60px;image-rendering:pixelated;object-fit:contain}
.cerpod{width:34px;height:30px;background:linear-gradient(#a1724a,#7d5532);color:#fff;font-size:10px;line-height:30px;border-radius:4px 4px 0 0}
.cersteps{position:relative;z-index:1;margin-top:4px}.cersteps i{display:block;height:6px;background:#f2d27a;margin:0 auto}.cersteps i:first-child{width:60%}.cersteps i:last-child{width:76%;background:#e7bd55}
.cercarpet{width:34%;height:16px;margin:0 auto;background:linear-gradient(#f06292,#f8bbd0);clip-path:polygon(20% 0,80% 0,100% 100%,0 100%)}
.cerseats{background:#fbeedd;border-top:2px dashed #d8b98a;margin-top:2px;padding-top:2px}
.cerseat{display:flex;flex-direction:column;align-items:center}.cerseat canvas{width:40px;height:46px;image-rendering:pixelated}.cerseat i{display:block;width:40px;height:10px;background:#c0392b;border-radius:4px 4px 2px 2px;margin-top:-6px;box-shadow:0 3px 0 #8e2a20}
.cerprog{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;margin:10px 0 4px;padding:6px 8px;background:#fff;border:1px solid #f3c6d6;border-radius:10px;font-size:12px;color:#7a5a66;list-style-position:inside}
.cercert{position:relative;margin-top:10px;background:#fffef6;border:6px double #c9a227;border-radius:6px;padding:14px 16px 12px;text-align:center;color:#3a2f20;box-shadow:inset 0 0 0 3px #fff6d0}
.cercert h4{margin:2px 0 6px;font-size:28px;letter-spacing:.4em;color:#7a5a10;font-family:'Hiragino Mincho ProN','Yu Mincho',serif}
.cerno{position:absolute;left:10px;top:6px;font-size:11px;color:#9a8550}.cernm{font-size:19px;font-weight:800;margin:4px 0;text-align:left}
.cercert p{margin:6px 0;line-height:1.85;font-size:14px;text-align:left}.cerdt{text-align:right!important;font-weight:800;color:#5a4410}.cerby{text-align:right!important;font-size:12px!important;color:#7a6a40}
.cerin{position:absolute;right:12px;bottom:10px;width:40px;height:40px;border:2px solid #d9534f;border-radius:50%;color:#d9534f;font-size:10px;font-weight:900;line-height:1.1;display:flex;align-items:center;justify-content:center;transform:rotate(-12deg);opacity:.85}
.cerby{padding-right:46px}.cersaved{font-size:12px;color:#6a8a3a;text-align:center;margin:6px 0}
.cerl{display:flex;gap:8px;align-items:flex-start;margin:6px 0;font-size:14px}.cerl b{display:block;font-size:12px;color:#8a7a80}
.cerq{font-size:13px;color:#4a7fc1}.cerok{width:100%;margin-top:10px}
#kqhana .hnaw{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}#kqhana .hnaw button{border:1px solid #e8c77a;background:#fffbe8;border-radius:999px;padding:4px 10px;font-size:13px;color:#7a5a10}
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
  parts.push(`<div class="hnb"><span class="hnbq" style="width:${60+wk.n*14}px;flex:0 0 auto">${bqArt(wk.n,hsh(String(wk.t||0)+wk.tr))||bouquet(wk.n)}</span><div><small>💐 担当 ${E(wk.tr||'トレーナー')}より・今月${wk.n}つ目の花束</small>今週もトレーニングと宿題、よくがんばりました！ ${nn}花束を贈ります。${(()=>{try{const t=window.kqBouquetName&&kqBouquetName(wk.n,hsh(String(wk.t||0)+wk.tr));return t?`<small>（${E(t)}）</small>`:''}catch(e){return ''}})()}${wk.n<4?'来週もトレーニングと宿題で、花束がもっと大きくなりますよ。':'今月はこれがいちばん大きな花束です！'}</div></div>`)}
 const AW=awards(m).filter(a=>a.d),hasDay=parts.length>0;
 if(AW.length)parts.push(`<div class="hnb"><span class="hnfl">🏆</span><div><small>わたしの賞状（${AW.length}枚）・押すと見返せます</small><div class="hnaw">${AW.slice().reverse().map(a=>`<button type="button" data-aw="${E(a.ym)}">${E(jd(a.d))}</button>`).join('')}</div></div></div>`);
 const cer0=()=>{const cer=ceremonyDue(m);if(cer&&!document.getElementById('kqcer'))setTimeout(()=>{try{openCeremony(me(),cer,false)}catch(e){}},1200)};
 if(!parts.length){cer0();return}/* 月末の式典は翌月に開いた時（トレーニングのない日でも）出す */
 const d=document.createElement('section');d.id='kqhana';d.innerHTML=`<h3>${hasDay?'🌸 今日の一句とお花':'🏆 わたしの賞状'}</h3>${parts.join('')}`;
 d.querySelectorAll('[data-aw]').forEach(b=>b.onclick=()=>{const a=AW.find(x=>x.ym===b.dataset.aw);if(a)openCeremony(me(),{ym:a.ym,n:a.n,rec:a,again:true},true)});
 const a=document.getElementById('kqsmsg')||document.getElementById('bmsg')||v.querySelector('.scene');a?a.after(d):v.prepend(d);
 d.querySelectorAll('canvas[data-hnh]').forEach(c=>{try{drawHero(c,heroes().find(h=>h.key===c.dataset.hnh))}catch(e){}});
 cer0()}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{place();setTimeout(place,0)}catch(e){console.warn('hana',e)}return r};
// 予約は少しあとから読みこまれるので、読みこめたら1回だけ置き直す（読みこみは増やさない）
const hwReady=()=>{const n=new Date();return !(window.AUTH&&AUTH.role==='member')||!window.kqHwMonth||kqHwMonth(ymd(new Date(n.getFullYear(),n.getMonth()-1,1)).slice(0,7))!==null};
let tries=0;const wait=()=>{if(myBk()&&hwReady()){try{const o=document.getElementById('kqhana');if(o)o.remove();place()}catch(e){}return}if(++tries<30)setTimeout(wait,1500)};setTimeout(wait,1500);
})();
