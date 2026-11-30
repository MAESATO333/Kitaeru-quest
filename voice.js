// ===== キタエル・クエスト v202：🔊 音声だけモード（MITSUさん 2026-11-24）=====
// 目の見えないスタッフ（ゲストにも使える）のための「全部 音声で読み上げる」専用の画面。
// ・管理タブ「🔊 音声だけモード」で、トレーナーがその人のアカウントだけ ON にする（Firestore roles/{uid}.voice = true）
// ・ON の人がログインすると、ふつうの画面の上に 音声だけの画面 がかぶさる（その人だけ）
// ・操作：大きなボタンを「1回タップ＝読み上げ」「もう1回タップ＝決定」。上のはし＝もどる、下のはし＝🎤声で言う
//   左右スワイプ＝前・次の項目、キーボード（↑↓・Enter・Esc・スペース）も使える
// ・テスト用：URLに ?voice=1 をつけると、この端末だけ音声モード（?voice=0 で解除）
// 呼び方：加圧・カパラバティ・マシン・有酸素＝トレーニング、ヨガ・食事セラピー＝レッスン
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const LS='kq-voice',RATE='kq-vrate';
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
try{const q=location.search;if(/[?&]voice=1/.test(q))ls.set(LS,'dev');if(/[?&]voice=0/.test(q))ls.set(LS,null)}catch(e){}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`;
const WD='日月火水木金土';
const jpD=s=>{const d=new Date(s+'T00:00');return `${d.getMonth()+1}月${d.getDate()}日 ${WD[d.getDay()]}曜日`};
const jpT=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return `${h}時${m?m+'分':''}`};
const KIND=p=>(window.kqKind?kqKind(p):(/YOGA|ヨガ|食事/.test(p||'')?'レッスン':'トレーニング'));
const ST={kari:'仮予約。ゲストの承認まち',gok:'ゲストが承認ずみ。本予約になります',kaku:'本予約',hen:'日時の変更希望あり',cxl:'キャンセル申請あり',tori:'取り消し',rai:'来館ずみ',fu:'不在'};
const fs=()=>window.firebase&&firebase.apps&&firebase.apps.length&&firebase.firestore();
const isTr=()=>window.AUTH&&AUTH.role==='trainer';
const uid=()=>window.AUTH&&AUTH.user&&AUTH.user.uid;
const myName=()=>isTr()?TN():((me()||{}).name||'');
const myM=()=>isTr()?trMember(TN()):me();
const stName=k=>((typeof STAT!=='undefined'&&STAT[k])||{name:k}).name;

// ---------- 読み上げ ----------
const SY=window.speechSynthesis,SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let jaVoice=null;const pickV=()=>{try{const vs=SY.getVoices();jaVoice=vs.find(v=>/ja[-_]JP/i.test(v.lang)&&/Kyoko|O-ren|Google/i.test(v.name))||vs.find(v=>/^ja/i.test(v.lang))||null}catch(e){}};
if(SY){pickV();try{SY.onvoiceschanged=pickV}catch(e){}}
const rate=()=>({slow:.8,fast:1.35}[ls.get(RATE)]||1.05);
// ---------- 名前の読み方（2026-11-30 豊さん「しっかりした声で名前の読み間違いが多い」）----------
// 漢字の名前は、声にする前にカタカナに直す（費用0）。① 下の YOMI（スタッフの名前）② 代表者が管理ページで足す辞書 kqcfg/yomi {map}
// （会員も読める所なので、ゲストの本名は入れない。ゲストの名前はもともとカタカナ）。辞書は端末に12時間とっておく（Firestore の読み込みを増やさない）。
// 石井麻美＝イシイ アサミ、團野有花＝ダンノ ユカ（2026-11-30 MITSUさん確認）。
const YOMI={'川満 由希夫':'カワミツ ユキオ','垣花 豊':'カキノハナ ユタカ','佐々木 美香':'ササキ ミカ','佐藤 みやこ':'サトウ ミヤコ','前田 悟':'マエダ サトル','前里 光秀':'マエサト ミツヒデ','石井 麻美':'イシイ アサミ','團野 有花':'ダンノ ユカ','団野 有花':'ダンノ ユカ',
  '川満':'カワミツ','垣花':'カキノハナ','團野':'ダンノ','団野':'ダンノ','石井':'イシイ','前里':'マエサト','佐々木':'ササキ','前田':'マエダ','佐藤':'サトウ',
  '由希夫さん':'ユキオさん','豊さん':'ユタカさん','悟さん':'サトルさん','光秀さん':'ミツヒデさん','美香さん':'ミカさん','麻美さん':'アサミさん','有花さん':'ユカさん'};
const YK='kq-yomi',YG='kq-yomi-g';let yomiX={},yomiG={},yomiRe=null;
function yomiBuild(){const m=Object.assign({},YOMI,yomiG,yomiX),ks=Object.keys(m).filter(Boolean).sort((a,b)=>b.length-a.length);
  const esc=k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'[\\s　]*');yomiRe=ks.length?{re:new RegExp(ks.map(esc).join('|'),'g'),m:Object.fromEntries(ks.map(k=>[k.replace(/[\s　]+/g,''),m[k]]))}:null}
try{const c=JSON.parse(ls.get(YK)||'null');if(c&&c.map)yomiX=c.map;const g=JSON.parse(ls.get(YG)||'null');if(g&&g.map)yomiG=g.map}catch(e){}yomiBuild();
async function yomiLoad(force){try{const c=JSON.parse(ls.get(YK)||'null');if(!force&&c&&Date.now()-c.t<12*3600e3)return;const d=fs();if(!d||!(window.AUTH&&AUTH.user))return;
  const x=await d.doc('kqcfg/yomi').get();yomiX=(x.exists&&x.data().map)||{};ls.set(YK,JSON.stringify({t:Date.now(),map:yomiX}));yomiBuild()}catch(e){}
  // トレーナーは、ゲスト名簿（profiles）の「氏名」と「ふりがな」も使う（音声モードを開いた時だけ、12時間に1回。名簿はトレーナーだけが読める）
  if(isTr()&&window.kqCol)try{const g=JSON.parse(ls.get(YG)||'null');if(force||!g||Date.now()-g.t>12*3600e3){const q=await kqCol('profiles');const m={};q.forEach(x=>{const v=x.data()||{};if(v.name&&v.kana&&/[一-龠々]/.test(v.name))m[String(v.name).replace(/[\s　]+/g,'')]=kana(v.kana)});yomiG=m;ls.set(YG,JSON.stringify({t:Date.now(),map:m}));yomiBuild()}}catch(e){}}
const kana=t=>String(t||'').trim().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).slice(0,40);
// 名簿に足した時・トレーナー登録の時に、その場で辞書に入れる（index.html から呼ぶ）。staff=1 は代表者の辞書（kqcfg/yomi）に入れた分
window.kqYomiAdd=(name,k,staff)=>{try{name=String(name||'').replace(/[\s　]+/g,'');k=kana(k);if(!name||!k)return;if(staff){yomiX[name]=k;ls.set(YK,JSON.stringify({t:Date.now(),map:yomiX}))}else{if(!/[一-龠々]/.test(name))return;yomiG[name]=k;const g=JSON.parse(ls.get(YG)||'null')||{t:Date.now()};ls.set(YG,JSON.stringify({t:g.t||Date.now(),map:yomiG}))}yomiBuild()}catch(e){}};
const ABC='エー ビー シー ディー イー エフ ジー エイチ アイ ジェー ケー エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ ダブリュー エックス ワイ ゼット'.split(' ');
const yomi=t=>{t=String(t||'');if(yomiRe)t=t.replace(yomiRe.re,k=>yomiRe.m[k.replace(/[\s　]+/g,'')]||k);
  // ゲストの名前はカタカナ（2026-11-30 MITSUさん「ゲスト名簿はカタカナで入れたから、それをしっかり読むように」）。カタカナの中の「ヲ」はオと読む（ナヲミ→ナオミ）
  t=t.replace(/([ァ-ヶー])ヲ/g,'$1オ');
  // 同じ名前のゲストの「T・ユウコ」は「ティー ユウコ」と読む
  return t.replace(/(^|[^A-Za-zＡ-Ｚ])([A-ZＡ-Ｚ])[・･.．]\s*(?=[ァ-ヶ])/g,(a,b,c)=>b+ABC[(c.charCodeAt(0)>=0xFF21?c.charCodeAt(0)-0xFF21:c.charCodeAt(0)-65)]+' ')};
const clean=t=>yomi(t).replace(/\p{Extended_Pictographic}|[\u{FE0F}\u{200D}]/gu,'').replace(/kg/g,'キロ').replace(/EXP/g,'イーエックスピー').replace(/Lv/g,'レベル').replace(/×/g,'かける').replace(/〜/g,'から').replace(/[「」『』（）()【】・]/g,' ').replace(/\s+/g,' ').trim();
// ---------- しっかりした声（Talkの女神と同じ ElevenLabs の声、2026-11-30 MITSUさん「声1つ＋文を固定」）----------
// ・1文ずつ megami-apps の /api/kq/tts で声（mp3）にする。声のキーはサーバーの中だけ。
//   サーバーが、キタエルのログインと「音声だけモード ON（またはトレーナー）」を確かめる。
// ・同じ文の声は、このスマホの中（Cache Storage kq-voice-1）とサーバーに保存して使い回す。
//   メニュー・説明などの決まった文は最初の1回だけ作られ、2回目からは通信もしない（費用0）。
// ・作れない時（月の上限・管理画面でオフ・通信なし）は、その文だけスマホの声で読む。
// ・設定と使い方の［声］で、この端末だけスマホの声にもできる（localStorage kq-vreal = off）。
const TTS_URL='https://megami-apps.goal0531.workers.dev/api/kq/tts',VC='kq-voice-1',REAL='kq-vreal';
const realOn=()=>ls.get(REAL)!=='off';
let realPause=0,speakDone=null,Q=[],playing=false,gen=0,curStop=null,unlocked=false,puts=0;
const AU=(()=>{try{const a=new Audio();a.preload='auto';a.setAttribute('playsinline','');return a}catch(e){return null}})();
// iPhone は、画面にさわった時に1回音を出しておかないと、あとから声を流せない（無音を流しておく）
let SIL=null;const silent=()=>{if(SIL)return SIL;const n=400,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  return SIL=URL.createObjectURL(new Blob([b],{type:'audio/wav'}))};
function unlock(ev){if(unlocked||playing||rec||!AU)return;try{if(ev&&ev.target&&ev.target.closest&&ev.target.closest('#vxmic'))return}catch(e){}try{AU.src=silent();const p=AU.play();unlocked=true;if(p&&p.then)p.then(()=>{},e=>{if(e&&e.name==='NotAllowedError')unlocked=false})}catch(e){}}
['touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlock,true));
const hashT=async t=>{try{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')}catch(e){return encodeURIComponent(t).slice(0,1500)}};
const urlMem=new Map();
function voiceUrl(p){if(urlMem.has(p))return urlMem.get(p);
  const job=(async()=>{const key=location.origin+'/_kqvoice/'+await hashT(p);let c=null;try{c=window.caches?await caches.open(VC):null}catch(e){}
    if(c){try{const r=await c.match(key);if(r)return URL.createObjectURL(await r.blob())}catch(e){}}
    if(Date.now()<realPause)throw 'pause';const u=window.AUTH&&AUTH.user;if(!u)throw 'login';
    const r=await fetch(TTS_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({fb_token:await u.getIdToken(),text:p})});
    if(!r.ok){realPause=Date.now()+(r.status===403||r.status===503?600000:60000);throw r.status}
    const b=await r.blob();if(!b.size)throw 'empty';
    if(c){try{await c.put(key,new Response(b,{headers:{'Content-Type':'audio/mpeg'}}));if(++puts%40===0)trim(c)}catch(e){}}
    return URL.createObjectURL(b)})();
  urlMem.set(p,job);job.catch(()=>urlMem.delete(p));return job}
async function trim(c){try{const k=await c.keys();if(k.length>1500)for(const x of k.slice(0,k.length-1200))await c.delete(x)}catch(e){}}
// 長すぎる文は「、」で分ける（サーバーは1回400文字まで）
const split=s=>s.split(/(?<=[。！？!?\n])/).map(x=>x.trim()).filter(Boolean).flatMap(x=>{if(x.length<=180)return [x];const o=[];let b='';for(const y of x.split(/(?<=[、,])/)){if(b&&(b+y).length>180){o.push(b);b=''}b+=y}if(b)o.push(b);return o.flatMap(z=>z.length>380?z.match(/[\s\S]{1,380}/g):[z])});
function hush(){gen++;Q=[];try{curStop&&curStop()}catch(e){}try{SY&&SY.cancel()}catch(e){}}
function speak(t,add){const s=clean(t);const out=document.getElementById('vxsay');if(out&&!add)out.textContent=s;else if(out)out.textContent+=' '+s;
  if(!add)hush();const parts=split(s);if(!parts.length){if(!playing)fireDone();return}
  const real=realOn()&&AU&&window.AUTH&&AUTH.user;parts.forEach(p=>Q.push({p,u:real?voiceUrl(p):null}));pump()}
async function pump(){if(playing)return;playing=true;const g=gen;
  while(Q.length&&g===gen){const it=Q.shift();let url=null;if(it.u){try{url=await it.u}catch(e){}}
    if(g!==gen)break;if(url&&await playUrl(url))continue;if(g!==gen)break;await sayDevice(it.p,g)}
  playing=false;if(Q.length)pump();else fireDone()}
function fireDone(){if(speakDone){const f=speakDone;speakDone=null;f()}}
function playUrl(url){return new Promise(res=>{let done=0,w=0;const fin=ok=>{if(done)return;done=1;clearTimeout(w);curStop=null;AU.onended=AU.onerror=AU.onloadedmetadata=null;res(ok)};
  curStop=()=>{try{AU.pause()}catch(e){}fin(true)};AU.onended=()=>fin(true);AU.onerror=()=>fin(false);
  AU.onloadedmetadata=()=>{const d=AU.duration;if(isFinite(d)&&d>0){clearTimeout(w);w=setTimeout(()=>fin(true),d/(AU.playbackRate||1)*1000+4000)}};w=setTimeout(()=>fin(false),20000);
  try{AU.src=url;AU.defaultPlaybackRate=AU.playbackRate=rate();try{AU.preservesPitch=true}catch(e){}const p=AU.play();if(p&&p.catch)p.catch(e=>{if(e&&e.name==='NotAllowedError')unlocked=false;fin(false)})}catch(e){fin(false)}})}
function sayDevice(p,g){return new Promise(res=>{if(!SY||g!==gen){res();return}let done=0,w=0;const fin=()=>{if(done)return;done=1;clearTimeout(w);curStop=null;res()};
  try{const u=new SpeechSynthesisUtterance(p);u.lang='ja-JP';if(jaVoice)u.voice=jaVoice;u.rate=rate();u.onend=fin;u.onerror=fin;curStop=()=>{try{SY.cancel()}catch(e){}fin()};w=setTimeout(fin,Math.max(5000,p.length*400));SY.speak(u)}catch(e){fin()}})}
const speaking=()=>playing||!!(SY&&SY.speaking);
const afterSpeak=()=>new Promise(r=>{if(!speaking()){r();return}speakDone=r;const t0=Date.now();const ck=()=>{if(speakDone!==r)return;if(!speaking()||Date.now()-t0>180000){speakDone=null;r();return}setTimeout(ck,1500)};setTimeout(ck,1500)});
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n||25)}catch(e){}};
let AC=null;function beep(f,ms){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f||880;g.gain.value=.08;o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+(ms||120)/1000)}catch(e){}}

// ---------- 声で言う（音声認識）----------
let rec=null;
function listen(){return new Promise(res=>{
  if(!SR){speak('この端末では、声の操作が使えません。画面のボタンをタップして操作してください。');res('');return}
  hush();
  // 2026-11-30 豊さん「音声入力のボタンで入力できない」：しっかりした声（audio）が鳴り終わった後も音の出口をつかんだままだと、iPhoneでマイクが始まらないことがある。声を完全に手放してからマイクを始める
  try{if(AU){AU.pause();AU.removeAttribute('src');AU.load();unlocked=false}}catch(e){}
  const R=new SR();rec=R;R.lang='ja-JP';R.interimResults=false;R.maxAlternatives=3;R.continuous=false;let got=[],done=0;
  const fin=()=>{if(done)return;done=1;rec=null;setMic(0);res(got.join('|'))};
  R.onresult=e=>{try{got=[...e.results[0]].map(a=>a.transcript)}catch(x){}};
  R.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')speak('マイクが使えません。設定でマイクを許可してください。');fin()};
  R.onend=fin;setMic(1);beep(988,140);buzz(40);
  try{R.start()}catch(e){fin()}setTimeout(()=>{try{R.stop()}catch(e){}},9000)})}
function setMic(on){const b=document.getElementById('vxmic');if(b){b.classList.toggle('on',!!on);b.textContent=on?'🎤 聞いています…':'🎤 声で言う'}}
const norm=s=>String(s||'').replace(/\p{Extended_Pictographic}|[\u{FE0F}\u{200D}]/gu,'').replace(/[\s　、。！？!?・「」（）()を]/g,'').replace(/さん$/,'').toLowerCase();
const Z2H=s=>String(s).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));
const KN={'ゼロ':0,'れい':0,'いち':1,'に':2,'さん':3,'よん':4,'し':4,'ご':5,'ろく':6,'なな':7,'しち':7,'はち':8,'きゅう':9,'く':9,'じゅう':10,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10};
function numOf(t){t=Z2H(t);const m=t.match(/\d+(\.\d+)?/);if(m)return +m[0];
  let n=0,cur=0,hit=0;for(const ch of t.replace(/百/g,'H').replace(/十/g,'T')){if(ch==='H'){n+=(cur||1)*100;cur=0;hit=1}else if(ch==='T'){n+=(cur||1)*10;cur=0;hit=1}else if(KN[ch]!=null){cur=KN[ch];hit=1}}
  return hit?n+cur:null}

// ---------- 画面 ----------
let root=null,cur=null,sel=-1,armT=0,hint=0,hidden=false,started=false;
const css=`#vx{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;display:flex;flex-direction:column;font-family:system-ui,-apple-system,'Hiragino Sans',sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}
#vx[hidden]{display:none}#vx button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
#vx .vxtop,#vx .vxbot{flex:none;border:0;min-height:76px;font-size:26px;font-weight:900;letter-spacing:.05em}
#vx .vxtop{background:#333;border-bottom:4px solid #ffd400}#vx .vxbot{background:#0b5fff;min-height:96px;border-top:4px solid #ffd400}#vx .vxbot.on{background:#e8452c}
#vx .vxh{flex:none;padding:10px 14px 4px;font-size:24px;font-weight:900;color:#ffd400;line-height:1.3}
#vx .vxs{flex:none;padding:0 14px 8px;font-size:15px;color:#bbb;line-height:1.5;max-height:5.5em;overflow:hidden}
#vx .vxl{flex:1;overflow-y:auto;padding:6px 10px 10px;display:flex;flex-direction:column;gap:10px;-webkit-overflow-scrolling:touch}
#vx .vxi{width:100%;min-height:84px;text-align:left;border:4px solid #555;background:#111;border-radius:16px;padding:12px 16px;font-size:25px;font-weight:800;line-height:1.35}
#vx .vxi small{display:block;font-size:15px;color:#bbb;font-weight:600;margin-top:4px}
#vx .vxi.sel{border-color:#ffd400;background:#2a2400;outline:4px solid #ffd400;outline-offset:2px}
#vx .vxi.info{border-style:dashed;font-weight:600;font-size:21px}
#vx .vxi.go{border-color:#3fae5a}
#vx .vxstart{flex:1;border:0;background:#000;font-size:30px;font-weight:900;line-height:1.6;padding:20px;color:#ffd400}
#vxback2{position:fixed;left:10px;bottom:10px;z-index:2147482999;border:3px solid #ffd400;background:#000;color:#ffd400;font-weight:900;font-size:16px;border-radius:999px;padding:12px 16px}
@media(prefers-reduced-motion:no-preference){#vx .vxi{transition:background .1s}}`;
function build(){if(root)return root;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  root=document.createElement('div');root.id='vx';root.setAttribute('role','application');root.setAttribute('aria-label','キタエル・クエスト 音声モード');root.hidden=true;
  root.innerHTML=`<button type="button" class="vxtop" id="vxbk" aria-label="もどる">◀ もどる</button><div class="vxh" id="vxh" aria-live="polite"></div><div class="vxs" id="vxsay" aria-hidden="true"></div><div class="vxl" id="vxl" role="list"></div><button type="button" class="vxbot" id="vxmic" aria-label="声で言う">🎤 声で言う</button>`;
  document.body.appendChild(root);
  root.querySelector('#vxbk').onclick=()=>{buzz();beep(440,80);back()};
  root.querySelector('#vxmic').onclick=async()=>{if(rec){try{rec.stop()}catch(e){}return}buzz();const t=await listen();onVoice(t)};
  // 左右スワイプ＝前・次
  let sx=0,sy=0;const L=root.querySelector('#vxl');
  L.addEventListener('touchstart',e=>{const p=e.touches[0];sx=p.clientX;sy=p.clientY},{passive:true});
  L.addEventListener('touchend',e=>{const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<50){move(dx<0?1:-1);e.preventDefault()}});
  document.addEventListener('keydown',e=>{if(root.hidden)return;const k=e.key;
    if(k==='ArrowDown'||k==='ArrowRight'){move(1);e.preventDefault()}else if(k==='ArrowUp'||k==='ArrowLeft'){move(-1);e.preventDefault()}
    else if(k==='Enter'){if(cur&&cur.items[sel])choose(sel);else move(1);e.preventDefault()}else if(k==='Escape'||k==='Backspace'){back();e.preventDefault()}
    else if(k===' '){root.querySelector('#vxmic').click();e.preventDefault()}},true);
  return root}
function draw(){const L=root.querySelector('#vxl');root.querySelector('#vxh').textContent=cur.title;
  L.innerHTML=cur.items.map((it,i)=>`<button type="button" role="listitem" class="vxi${i===sel?' sel':''}${it.info?' info':''}${it.go?' go':''}" data-i="${i}" aria-label="${E(clean(it.say||it.l))}">${E(it.l)}${it.sub?`<small>${E(it.sub)}</small>`:''}</button>`).join('');
  L.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>tapItem(+b.dataset.i))}
function focus(i,quiet){sel=i;armT=Date.now();root.querySelectorAll('#vxl .vxi').forEach((b,j)=>b.classList.toggle('sel',j===i));const b=root.querySelectorAll('#vxl .vxi')[i];if(b)try{b.scrollIntoView({block:'nearest'})}catch(e){}
  if(quiet)return;const it=cur.items[i];let s=(it.say||it.l)+(it.sub?'。'+it.sub:'');if(!it.info&&hint<3&&!one()){s+='。決めるときは、もう一度タップ。';hint++}speak(s)}
// 2026-11-30 豊さん「ダブルタップ扱いになって入力できない」：iPhoneのVoiceOverを使う人は、ダブルタップ1回が「1回のタップ」になる。
// 設定［タップ：1回で決定］にすると、1回で決定する（読み上げはVoiceOverがする）。端末ごと（localStorage kq-vone）
const ONE='kq-vone',one=()=>ls.get(ONE)==='1';
function tapItem(i){buzz();if(one()){focus(i,true);choose(i);return}if(i===sel&&Date.now()-armT<10000)choose(i);else focus(i)}
function move(d){if(!cur||!cur.items.length)return;buzz(15);let i=sel<0?(d>0?0:cur.items.length-1):(sel+d+cur.items.length)%cur.items.length;focus(i)}
function choose(i){const it=cur.items[i];if(!it)return;if(it.info){speak(it.say||it.l);return}beep(1320,90);const c=cur;cur=null;c.resolve(it)}
function back(){if(!cur)return;if(cur.noBack){speak('ここがメニューのいちばん上です。'+cur.title);return}const c=cur;cur=null;c.resolve(null)}
async function onVoice(t){if(!cur)return;if(!t){speak('聞きとれませんでした。もう一度、下のボタンを押して話してください。');return}
  const alts=t.split('|'),n0=norm(alts[0]);const out=document.getElementById('vxsay');if(out)out.textContent='「'+alts[0]+'」';
  if(alts.some(a=>/もどる|戻る|もどって|戻って|キャンセル|やめる/.test(a))){back();return}
  if(alts.some(a=>/もう一度|もう1度|もういちど|くりかえ|繰り返/.test(a))){say0();return}
  if(alts.some(a=>/メニュー|ホーム|最初/.test(a))&&!cur.noBack){goHome=true;back();return}
  if(cur.voice){const r=cur.voice(alts);if(r!==false)return}
  if(alts.some(a=>/^(つぎ|次)/.test(a))){move(1);return}if(alts.some(a=>/^(まえ|前)/.test(a))){move(-1);return}
  if(alts.some(a=>/^(はい|決定|けってい|オッケー|OK|お願いします)/i.test(a.trim()))&&sel>=0){choose(sel);return}
  // 項目の名前・キーワードで決める
  let best=-1,bs=0;cur.items.forEach((it,i)=>{if(it.info)return;const lab=norm(it.l),ks=(it.k||[]).map(norm).filter(x=>x.length>=2);
    alts.forEach(a=>{const na=norm(a);if(!na)return;let sc=0;
      ks.forEach(k=>{if(na===k)sc=Math.max(sc,5);else if(na.includes(k))sc=Math.max(sc,3)});
      if(lab.length>=2){if(na===lab)sc=Math.max(sc,5);else if(na.includes(lab))sc=Math.max(sc,2);else if(na.length>=2&&lab.includes(na))sc=Math.max(sc,1)}
      if(sc>bs){bs=sc;best=i}})});
  if(best>=0){focus(best,1);choose(best);return}
  speak(`「${alts[0]}」は、見つかりませんでした。もう一度言うか、画面をタップしてください。`)}
let goHome=false;
function say0(){if(!cur)return;const n=cur.items.filter(x=>!x.info).length;let s=cur.title+'。'+(cur.intro||'');
  if(cur.readAll){s+=cur.items.map(x=>(x.say||x.l)+(x.sub?'、'+x.sub:'')).join('。')+'。'}else if(n)s+=`えらべる項目は${n}こです。いちばん上は、${(cur.items.find(x=>!x.info)||{}).l||''}。`;speak(s)}
// 画面を出して、えらばれた項目を返す（もどる＝null）
function pick(scr,o={}){return new Promise(resolve=>{if(goHome&&!scr.home){resolve(null);return}goHome=false;
  cur=Object.assign({items:[]},scr,{resolve});sel=o.sel!=null?o.sel:-1;draw();if(sel>=0)focus(sel,1);if(o.say!=null)speak(o.say);else say0()})}
const info=(l,sub)=>({l,sub,info:1});

// ---------- 入力の部品 ----------
async function ask(title,opts,intro){const it=await pick({title,intro,items:opts.map(o=>typeof o==='string'?{l:o,v:o}:o)});return it?(it.v!==undefined?it.v:it.l):null}
async function yes(q){const v=await ask(q,[{l:'はい',v:1,k:['はい','お願い','オッケー'],go:1},{l:'いいえ',v:0,k:['いいえ','やめ']}]);return v===1}
async function number(title,v,o){o=Object.assign({step:5,min:0,max:999,unit:''},o);let s=null,said=null;
  for(;;){const ch=v=>{v=Math.max(o.min,Math.min(o.max,v));return v};
    const it=await pick({title,intro:`今は ${v}${o.unit}。数字を声で言っても入れられます。`,items:[
      {l:`今は ${v}${o.unit}`,v:'now',info:1},
      {l:`これで決定（${v}${o.unit}）`,v:'ok',go:1,k:['決定','これで','オッケー']},
      {l:`${o.step}ふやす`,v:o.step,k:['ふやす','増やす','プラス']},{l:`${o.step}へらす`,v:-o.step,k:['へらす','減らす','マイナス']},
      {l:'1ふやす',v:1},{l:'1へらす',v:-1}],
      voice:alts=>{const n=alts.map(numOf).find(x=>x!=null);if(n==null)return false;v=ch(n);said=`${v}${o.unit}にしました。よければ「決定」と言ってください。`;cur.resolve({v:'set'});return true}},{sel:s,say:said});
    if(!it)return null;if(it.v==='ok')return v;if(it.v==='set'){s=1;continue}
    if(typeof it.v==='number'){v=ch(v+it.v);s=['ok',o.step,-o.step,1,-1].indexOf(it.v)+1;said=`${v}${o.unit}`;continue}
    s=null;said=null}}
// 声で文を入れる（メッセージなど）
async function dictate(title,ph){let text='';
  for(;;){const items=[{l:'🎤 話して入れる',v:'talk',k:['話す','話して']}];if(text)items.push({l:'これで決定',v:'ok',go:1,sub:text,k:['決定','送る','これで']},{l:'内容を聞く',v:'hear'},{l:'つづきを話してたす',v:'more',k:['つづき','たす']},{l:'消して話しなおす',v:'clear',k:['消して','やりなおし']});
    const it=await pick({title,intro:text?'':(ph||'')+(SR?'「話して入れる」を2回タップしてから話してください。':'この端末では声で文字を入れられません。'),items},{sel:text?1:0});
    if(!it)return null;if(it.v==='ok')return text;if(it.v==='hear'){speak(text);await afterSpeak();continue}if(it.v==='clear'){text='';continue}
    if(it.v==='talk'||it.v==='more'){await new Promise(r=>setTimeout(r,250));const t=(await listen()).split('|')[0].trim();if(!t){speak('聞きとれませんでした。');await afterSpeak();continue}
      text=it.v==='more'&&text?text+'。'+t:t;speak('「'+t+'」。よければ「これで決定」をタップしてください。');await afterSpeak()}}}
// たくさんの中から えらぶ（6こずつ、名前を声で言ってもOK）
async function choose6(title,list,lab,o={}){let p=0;const N=6;
  for(;;){const pg=list.slice(p*N,p*N+N),items=pg.map(x=>{const l=lab(x);return typeof l==='string'?{l,x}:Object.assign({x},l)});const pages=Math.ceil(list.length/N);
    if(p<pages-1)items.push({l:`つぎの${Math.min(N,list.length-(p+1)*N)}件`,v:'next',k:['つぎ','次']});if(p>0)items.push({l:'まえの6件',v:'prev',k:['まえ','前']});
    const it=await pick({title,intro:(o.intro||'')+`全部で${list.length}件${pages>1?`、${p+1}ページ目`:''}です。`,items,voice:o.voiceAll?alts=>{const f=list.filter(x=>{const k=norm(o.voiceAll(x));return k.length>=2&&alts.some(a=>{const na=norm(a);return na.includes(k)||(na.length>=2&&k.includes(na))})});if(!f.length)return false;cur.resolve({x:f[0]});return true}:null});
    if(!it)return null;if(it.v==='next'){p++;continue}if(it.v==='prev'){p--;continue}return it.x}}

// ---------- ① 今日の予定（予約）----------
async function getBk(q){const d=fs();if(!d)return null;try{const s=await q(d);const a=[];s.forEach(x=>a.push(Object.assign({id:x.id},x.data())));return a}catch(e){console.warn('voice bookings',e);return null}}
const bkSay=(r,who)=>`${jpT(r.time)}から${r.min||60}分、${who==='g'?r.tr+'トレーナー':r.gname+'さん'}。${r.prog}の${KIND(r.prog)}。${/オンライン|Zoom/i.test(r.studio||'')?'オンライン、ズーム':r.studio}。${ST[r.st]||r.st}。`;
async function trPlan(day0,all0){let day=day0||0,all=!!all0;
  for(;;){const d=new Date();d.setDate(d.getDate()+day);const ds=iso(d);speak('読みこんでいます');
    const a=await getBk(db=>db.collection('bookings').where('date','==',ds).get());
    if(a==null){await pick({title:'予定を読みこめませんでした',intro:'インターネットの接続を確認してください。',items:[info('読みこめませんでした')]});return}
    const L=a.filter(r=>r.st!=='tori'&&(all||r.tr===TN())).sort((x,y)=>x.time.localeCompare(y.time));
    const dl=day===0?'今日':day===1?'明日':jpD(ds);
    const items=L.map(r=>({l:`${r.time} ${r.gname}さん`,sub:`${r.prog}・${r.studio}・${ST[r.st]||r.st}${all?'・担当 '+r.tr:''}`,say:bkSay(r)+(all?`担当は${r.tr}トレーナー。`:''),r}));
    items.push({l:day===0?'明日の予定を聞く':'今日の予定を聞く',v:'day',k:[day===0?'明日':'今日']});items.push({l:all?'自分の担当だけにする':'ほかのトレーナーの予定もふくめる',v:'all',k:['ほかの','全員','自分の']});
    const it=await pick({title:`${dl}の予定 ${L.length}件`,intro:L.length?`${dl}は${L.length}件です。最初は、${bkSay(L[0])}`:`${dl}の${all?'':'あなたの担当の'}予約はありません。`,items});
    if(!it)return;if(it.v==='day'){day=day===0?1:0;continue}if(it.v==='all'){all=!all;continue}
    if(it.r)await bkAct(it.r)}}
async function bkAct(r){const o=[info(bkSay(r))];
  if(['kaku','gok'].includes(r.st))o.push({l:'🚪 来館（入室）にする',v:'rai',k:['来館','入室']});
  if(r.st==='gok')o.push({l:'✅ 最終承認して本予約にする',v:'fin',k:['最終承認','承認']});
  if(['kaku','gok','kari'].includes(r.st))o.push({l:'不在（来なかった）にする',v:'fu',k:['不在']});
  if(r.memo)o.push(info('メモ：'+r.memo));
  const v=await ask(`${r.gname}さんの予約`,o);if(!v)return;const d=fs();const tn=TN();
  try{if(v==='rai'){const t=Date.now();await d.doc('bookings/'+r.id).update({st:'rai',inAt:t,inBy:tn});if(r.uid)try{await d.doc(`checkins/${iso(new Date())}_${r.uid}`).set({uid:r.uid,name:r.gname||'',date:iso(new Date()),t,via:'tr',by:tn,bid:r.id})}catch(e){console.warn(e)}const ms=(S.members||[]).filter(m=>!m.tr&&m.name===r.gname);if(ms.length===1)checkin(ms[0],1);speak(`${r.gname}さん、来館にしました。`)}
    else if(v==='fin'){await d.doc('bookings/'+r.id).update({st:'kaku',finBy:tn,finAt:Date.now()});news(`📅 本予約が成立：${r.gname}さん ${r.date} ${r.time} ${r.studio}（${r.prog}・担当 ${r.tr}／最終承認 ${tn}）`);speak('本予約になりました。')}
    else if(v==='fu'){if(!await yes(`${r.gname}さんを不在にしますか？`))return;await d.doc('bookings/'+r.id).update({st:'fu',fuBy:tn});news(`📅 不在：${r.gname}さん ${r.date}（担当 ${r.tr}）`);speak('不在にしました。')}
    try{window.bkRefresh&&bkRefresh()}catch(e){}}catch(e){speak('保存できませんでした。'+(e.code||''))}
  await afterSpeak()}
const news=t=>{try{window.sNewsG&&sNewsG('booking',t)}catch(e){}};

// ---------- ② 入室 ----------
const inToday=m=>(m.visits||[]).includes(ymd(new Date()));
function checkin(m,quiet){if(inToday(m))return false;const sc=S.current;doCheckin(m);S.current=sc;save();if(!quiet)speak(`${m.name}さん、入室しました。根性プラス20。`);return true}
async function trCheckin(){
  for(;;){const G=S.members.filter(m=>!m.tr&&!m.left),inn=G.filter(inToday);
    const lastV=m=>{const a=(m.visits||[]).map(v=>{const q=String(v).split('-').map(Number);return new Date(q[0],q[1]-1,q[2]).getTime()});return a.length?Math.max(...a):0};
    const L=G.filter(m=>!inToday(m)).sort((a,b)=>lastV(b)-lastV(a));
    const it=await pick({title:'入室を記録する',intro:`今日、入室した人は${inn.length}人です。来た人の名前を声で言うか、「一覧からえらぶ」で えらんでください。`,
      items:[{l:'🎤 名前を声で言う',v:'say',k:['名前']},{l:'📋 一覧からえらぶ（最近来た順）',v:'list',k:['一覧','さがす']},{l:`今日来た人を聞く（${inn.length}人）`,v:'who',k:['今日来た']}],
      voice:alts=>{const f=L.filter(m=>alts.some(a=>{const na=norm(a),k=norm(m.name);return k.length>=1&&(na.includes(k)||(na.length>=2&&k.includes(na)))}));if(!f.length)return false;cur.resolve({v:'m',m:f.length===1?f[0]:null,f});return true}});
    if(!it)return;let m=null;
    if(it.v==='who'){speak(inn.length?'今日来た人は、'+inn.map(x=>x.name+'さん').join('、')+'です。':'まだ今日入室した人はいません。');await afterSpeak();continue}
    if(it.v==='say'){await new Promise(r=>setTimeout(r,200));const t=await listen();if(!t){speak('聞きとれませんでした。');await afterSpeak();continue}const al=t.split('|');
      const f=L.filter(x=>al.some(a=>{const na=norm(a),k=norm(x.name);return na.includes(k)||(na.length>=2&&k.includes(na))}));
      if(!f.length){speak(`「${al[0]}」さんは、見つかりませんでした。一覧からえらんでください。`);await afterSpeak();continue}m=f.length===1?f[0]:await choose6('どの人ですか？',f,x=>x.name+'さん')}
    else if(it.v==='m')m=it.m||await choose6('どの人ですか？',it.f,x=>x.name+'さん');
    else if(it.v==='list')m=await choose6('入室する人をえらぶ',L,x=>({l:x.name+'さん',sub:lastV(x)?`最後に来た日 ${Math.floor((Date.now()-lastV(x))/864e5)}日前`:'まだ来館の記録なし'}),{voiceAll:x=>x.name});
    if(!m)continue;if(await yes(`${m.name}さんを入室にしますか？`)){checkin(m);await afterSpeak()}}}

// ---------- ③ メッセージ ----------
async function loadMsgs(){const d=fs();if(!d)return null;const tn=TN(),out=[];
  const since=Date.now()-90*864e5;// 最近90日分だけ（2026-11-28 軽さ）
  try{if(isTr()){const a=await d.collection('trMsgs').where('t','>=',since).get();a.forEach(x=>{const v=x.data();if(v.from!==tn&&(v.to==='all'||v.to===tn))out.push(Object.assign({id:x.id,_c:'trMsgs',un:!(v.read&&v.read[tn])},v))});
      const b=await d.collection('gMsgs').where('t','>=',since).get();b.forEach(x=>{const v=x.data();if(v.dir==='g2t'&&(v.tr==='all'||v.tr===tn))out.push(Object.assign({id:x.id,_c:'gMsgs',un:!(v.readT&&v.readT[tn])},v))})}
    else{const b=await d.collection('gMsgs').where('uid','==',uid()).get();b.forEach(x=>{const v=x.data();if(v.dir==='t2g')out.push(Object.assign({id:x.id,_c:'gMsgs',un:!v.readG},v))})}}catch(e){console.warn('voice msgs',e);return null}
  return out.sort((x,y)=>(y.t||0)-(x.t||0))}
async function markRead(x){const d=fs(),tn=TN();try{if(x._c==='trMsgs')await d.collection('trMsgs').doc(x.id).update(new firebase.firestore.FieldPath('read',tn),Date.now());
  else if(isTr())await d.collection('gMsgs').doc(x.id).update(new firebase.firestore.FieldPath('readT',tn),Date.now());else await d.collection('gMsgs').doc(x.id).update({readG:Date.now()});x.un=false}catch(e){console.warn(e)}}
const tt=t=>{const d=new Date(t);return `${d.getMonth()+1}月${d.getDate()}日 ${d.getHours()}時${d.getMinutes()}分`};
const KD={biz:'業務事項',msg:'メッセージ',iwai:'お祝いメッセージ',thx:'ありがとうございます'};
const msgSay=x=>`${tt(x.t)}、${x._c==='gMsgs'&&x.dir==='g2t'?'ゲストの'+x.gname+'さん':x.from+(x.owner?'、サイト管理人':isTr()||x.dir==='t2g'?'トレーナー':'')}から、${KD[x.kind]||'メッセージ'}${x.to==='all'?'、全員あて':''}。${x.text}`;
async function msgMenu(){
  for(;;){speak('読みこんでいます');const M=await loadMsgs();if(M==null){await pick({title:'メッセージを読みこめませんでした',items:[info('インターネットの接続を確認してください。')]});return}
    const un=M.filter(x=>x.un);
    const items=[{l:`📬 新着を聞く（${un.length}件）`,v:'new',k:['新着']},{l:'🗂 最近のメッセージを聞く',v:'old',k:['最近']}];
    if(isTr())items.push({l:'✏ トレーナーに送る',v:'tr',k:['トレーナーに']},{l:'✏ ゲストに送る',v:'g',k:['ゲストに']});else items.push({l:'✏ トレーナーに送る',v:'g2t',k:['送る']});
    const it=await pick({title:'メッセージ',intro:un.length?`新着が${un.length}件あります。`:'新着はありません。',items});if(!it)return;
    if(it.v==='new'||it.v==='old'){const L=it.v==='new'?un:M.slice(0,20);if(!L.length){speak('ありません。');await afterSpeak();continue}
      for(let i=0;i<L.length;i++){const x=L[i];if(x.un)markRead(x);
        const a=await pick({title:`${i+1}件目 / ${L.length}件`,intro:'',readAll:1,items:[info(msgSay(x)),{l:i<L.length-1?'つぎのメッセージ':'おわり',v:'n',go:1,k:['つぎ','おわり']},{l:'返事を送る',v:'re',k:['返事']},{l:'もう一度聞く',v:'again',k:['もう一度']}]},{say:msgSay(x)});
        if(!a)break;if(a.v==='again'){i--;continue}if(a.v==='re'){await reply(x);i--;continue}}continue}
    if(it.v==='tr')await sendTr();if(it.v==='g')await sendG();if(it.v==='g2t')await sendG2T()}}
async function reply(x){if(isTr()){if(x._c==='trMsgs')return sendTr(x.from);return sendG(x.uid,x.gname)}return sendG2T(x.from)}
async function pickKind(){return await ask('メッセージの種類',[{l:'メッセージ',v:'msg'},{l:'業務事項',v:'biz'},{l:'ありがとうございます',v:'thx'},{l:'お祝いメッセージ',v:'iwai'}])}
async function sendTr(to0){const d=fs(),tn=TN();let to=to0;
  if(!to){const L=['all'].concat(TRAINERS.filter(t=>t!==tn));to=await choose6('だれに送りますか？',L,t=>t==='all'?'トレーナー全員':t+'トレーナー',{voiceAll:t=>t==='all'?'全員':t});if(!to)return}
  const kind=to0?'msg':await pickKind();if(!kind)return;const text=await dictate(`${to==='all'?'トレーナー全員':to+'さん'}へのメッセージ`,'送る内容を声で入れます。');if(!text)return;
  if(!await yes(`${to==='all'?'トレーナー全員':to+'さん'}に、「${text}」と送りますか？`))return;
  try{await d.collection('trMsgs').add({from:tn,fromUid:uid(),owner:!!AUTH.owner,to,kind,text,t:Date.now(),read:{}});speak('送りました。')}catch(e){speak('送れませんでした。'+(e.code||''))}await afterSpeak()}
async function guestsList(){const d=fs();const L=[];try{const r=await kqRoles();r.forEach(x=>{const v=x.data();if(v.role==='member'&&!x.id.startsWith('g_'))L.push({uid:x.id,name:v.name||'名前なし',coach:v.coach||''})})}catch(e){}
  const tn=TN();return L.sort((a,b)=>((b.coach===tn)-(a.coach===tn))||a.name.localeCompare(b.name,'ja'))}
async function sendG(gid,gname){const d=fs(),tn=TN();let g=gid?{uid:gid,name:gname}:null;
  if(!g){speak('読みこんでいます');const L=await guestsList();if(!L.length){speak('ゲストが見つかりませんでした。');await afterSpeak();return}g=await choose6('どのゲストに送りますか？',L,x=>({l:x.name+'さん',sub:x.coach===tn?'担当ゲスト':''}),{intro:'担当ゲストが先です。名前を声で言ってもえらべます。',voiceAll:x=>x.name});if(!g)return}
  const kind=gid?'msg':await pickKind();if(!kind)return;const text=await dictate(`${g.name}さんへのメッセージ`,'送る内容を声で入れます。');if(!text)return;
  if(!await yes(`${g.name}さんに、「${text}」と送りますか？`))return;
  try{await d.collection('gMsgs').add({uid:g.uid,gname:g.name,dir:'t2g',from:tn,fromUid:uid(),owner:!!AUTH.owner,tr:tn,kind,text,t:Date.now(),readG:0,readT:{}});if(window.kqLineSync)kqLineSync(g.uid);speak('送りました。')}catch(e){speak('送れませんでした。'+(e.code||''))}await afterSpeak()}
async function sendG2T(to0){const d=fs(),m=me();let to=to0&&to0!=='前里光秀'&&TRAINERS.includes(to0)?to0:null;
  if(!to){const c=m.coach;const L=(c?[c]:[]).concat(['all'],TRAINERS.filter(t=>t!==c&&t!=='前里光秀'));to=await choose6('だれに送りますか？',L,t=>t==='all'?'トレーナー全員':t+'トレーナー'+(t===c?'（担当）':''),{voiceAll:t=>t==='all'?'全員':t});if(!to)return}
  const text=await dictate(`${to==='all'?'トレーナー全員':to+'トレーナー'}へのメッセージ`,'送る内容を声で入れます。');if(!text)return;
  if(!await yes(`${to==='all'?'トレーナー全員':to+'トレーナー'}に、「${text}」と送りますか？`))return;
  const name=(window.AUTH&&AUTH.name)||m.name;
  try{const r=await d.collection('gMsgs').add({uid:uid(),gname:name,dir:'g2t',from:name,fromUid:uid(),owner:false,tr:to,kind:'msg',text,t:Date.now(),readG:0,readT:{}});if(window.kqLineNotify)kqLineNotify(r.id);speak('送りました。')}catch(e){speak('送れませんでした。'+(e.code||''))}await afterSpeak()}

// ---------- ④ 宿題 ----------
async function trHomework(){
  for(;;){const HM=window.hwMine||(()=>true);const W=S.members.flatMap(m=>(m.homework||[]).filter(h=>h.status==='done').map(h=>({m,h}))).filter(x=>HM(x.m)).sort((a,b)=>(b.h.doneAt||0)-(a.h.doneAt||0));
    const x=await choose6('宿題の完了のお知らせ',W,({m,h})=>({l:m.name+'さん',sub:h.text,say:`${m.name}さん。宿題、${h.text}。`}),{intro:W.length?'えらぶと、花マルスタンプを押せます。':'新しい完了のお知らせはありません。'});
    if(!x)return;if(!await yes(`${x.m.name}さんの宿題に、花マルスタンプを押しますか？`))continue;
    if(stamp(x.m,x.h))speak(`${x.m.name}さんに花マルスタンプを押しました。パワーアップです。`);else speak('押せませんでした。管理ページで押してください。');await afterSpeak()}}
function stamp(m,h){if(!ADMIN)return false;const t0=tab;let ok=false;try{tab='guild';render();const b=document.querySelector(`[data-st="${m.id}:${h.id}"]`);if(b){b.click();ok=true}}catch(e){console.warn(e)}try{tab=t0;render()}catch(e){}return ok&&h.status==='stamped'}
async function gHomework(){const m=me();
  // ログインしたゲストは、トレーナーから届いた本物の宿題（hw.js）だけを読む（2026-11-27）
  const K=window.kqHwG&&kqHwG.on()?kqHwG:null;
  if(K)for(;;){const L=K.list();
    const x=await choose6('トレーナーからの宿題',L,h=>({l:h.text,sub:`${h.tn||'トレーナー'}さんより・これまで${h.n}回`,say:`${h.tn||'トレーナー'}さんからの宿題。${h.text}。これまで${h.n}回やりました。`}),{intro:L.length?'':'今は宿題はありません。'});
    if(!x)return;if(await yes('この宿題を「1回やった」として、トレーナーに知らせますか？')){K.did(x.id);speak('トレーナーにお知らせしました。スタンプを待とう。');await afterSpeak()}}
  for(;;){const L=(m.homework||[]).filter(h=>h.status!=='stamped').slice().reverse();
    const x=await choose6('トレーナーからの宿題',L,h=>({l:h.text,sub:h.status==='open'?'まだ':'トレーナーに報告ずみ。花マルまち',say:`${h.text}。${h.status==='open'?'まだ完了していません':'報告ずみ。花マルスタンプまち'}。`}),{intro:L.length?'':'今は宿題はありません。'});
    if(!x)return;if(x.status!=='open'){speak('もうトレーナーに届いています。花マルスタンプを待ちましょう。');await afterSpeak();continue}
    if(await yes('この宿題を「完了した」にして、トレーナーに知らせますか？')){x.status='done';x.doneAt=Date.now();save();speak('トレーナーにお知らせしました。花マルスタンプを待とう。');await afterSpeak()}}}

// ---------- ⑤ トレーニング・レッスンを記録 ----------
const PROG=[['lift','加圧トレーニング'],['machine','マシントレーニング'],['yoga','ヨガのレッスン'],['kapala','カパラバティのトレーニング'],['meal','食事セラピーのレッスン'],['cardio','有酸素のトレーニング']];
// 「レッグプレス40キロ10回3セット」のような ひと言 を読みとる
function parseLift(t,m){const allEx=[].concat(...EXGALL().map(g=>g[1]),...MACHALL().map(g=>g[1])),MS=new Set([].concat(...MACHALL().map(g=>g[1])));
  const tt=Z2H(t).replace(/\s/g,'');let ex=null,bl=0;allEx.forEach(e=>{const k=norm(e);if(k.length>=2&&norm(tt).includes(k)&&k.length>bl){ex=e;bl=k.length}});
  const g=re=>{const x=tt.match(re);return x?numOf(x[1]):null};
  const kg=g(/([0-9０-９.一二三四五六七八九十百]+)(キロ|kg|ｋｇ|キログラム)/i),rep=g(/([0-9一二三四五六七八九十百]+)(回|レップ)/),set=g(/([0-9一二三四五六七八九十]+)(セット)/);
  return {ex,kg,rep,set,mc:ex&&MS.has(ex)}}
async function record(m0){const m=m0||myM();if(!m){speak('記録する人が見つかりません。');return}const other=!!m0&&m0!==myM();
  const ok=k=>k==='cardio'||m.tr||(other&&ADMIN)||(typeof canRec==='function'?canRec(m,k):true);const L=PROG.filter(([k])=>ok(k));
  const done=(st,xp,text)=>{gain(m,st,xp,text);save();speak(`記録しました。${other?m.name+'さんの':''}${stName(st)}、プラス${xp}。${other?'':'今のレベルは'+levelOf(total(m)).lv+'です。'}`);try{render()}catch(e){}};
  const opts=L.map(([k,l])=>({l,v:k,k:[l.replace(/の(トレーニング|レッスン)$/,'')]}));if(SR&&(ok('lift')||ok('machine')))opts.unshift({l:'🎤 ひと言で記録（例：レッグプレス 40キロ 10回 3セット）',v:'quick',k:['ひと言','一言']});
  const k=await ask(other?`${m.name}さんの記録`:'トレーニング・レッスンを記録',opts,other?`${m.name}さんの記録をつけます。`:isTr()?`${TN()}さん自身の記録です。`:'');if(!k)return;
  if(k==='quick'){for(;;){speak('種目と、重さ、回数、セット数を、続けて話してください。');await afterSpeak();const t=(await listen()).split('|')[0];if(!t){speak('聞きとれませんでした。');await afterSpeak();return}
      const q=parseLift(t,m);if(!q.ex){speak(`「${t}」。種目が分かりませんでした。もう一度どうぞ。`);await afterSpeak();if(!await yes('もう一度話しますか？'))return;continue}
      const kg=q.kg!=null?q.kg:await number('重さ（キロ）',20,{step:5,unit:'キロ',max:500});if(kg==null)return;const rep=q.rep!=null?q.rep:await number('回数',10,{step:5,unit:'回'});if(rep==null)return;const set=q.set!=null?q.set:await number('セット数',3,{step:1,unit:'セット',max:20});if(set==null)return;
      const bw=typeof BW!=='undefined'&&BW.has(q.ex),v=((kg||0)+(bw?30:0))*rep*set,xp=Math.min(150,Math.max(5,Math.round(v/30))),qm=window.kqLift?kqLift.calc({ex:q.ex,kg,rep,set,mode:'rep'}).msg:`${kg}kg × ${rep}回 × ${set}セット`;
      if(!await yes(`${other?m.name+'さん、':''}${q.ex}、${kg}キロ、${rep}回、${set}セット。力プラス${xp}で記録しますか？`))return;
      done('str',xp,`${q.mc?'🏋️ マシントレ：':''}${q.ex} ${qm}（🔊音声で記録${other&&isTr()?'・'+TN():''}）`);await afterSpeak();if(!await yes('続けて、もう1つ記録しますか？'))return}}
  if(k==='lift'||k==='machine'){const G=k==='machine'?MACHALL():EXGALL();
    const g=await choose6('部位をえらぶ',G,x=>({l:x[0],sub:x[1].length+'種'}),{voiceAll:x=>x[0]});if(!g)return;
    const ex=await choose6(g[0]+'の種目',g[1],x=>x,{voiceAll:x=>x});if(!ex)return;
    // 2026-11-30 自重はおもりなし・パワーマックスは負荷と秒数・プランクなどは秒数（index.html liftCalc と同じ計算）
    const bw=typeof BW!=='undefined'&&BW.has(ex),LB=window.kqLift?kqLift.labels(ex,''):{sec:false,kg:''},ld=/負荷/.test(LB.kg||'');
    const kg=bw?0:await number(ld?'負荷（マシンの数字）':'重さ（キロ）',ld?5:20,ld?{step:1,unit:'',max:50}:{step:5,unit:'キロ',max:500});if(kg==null)return;
    const rep=LB.sec?await number('秒数',30,{step:5,unit:'秒',max:600}):await number('回数',10,{step:5,unit:'回'});if(rep==null)return;const set=await number('セット数',3,{step:1,unit:'セット',max:20});if(set==null)return;
    const c=window.kqLift?kqLift.calc({ex,kg,rep:LB.sec?0:rep,sec:LB.sec?rep:0,set}):{xp:Math.min(150,Math.max(5,Math.round(((kg||0)+(bw?30:0))*rep*set/30))),msg:`${kg}kg × ${rep}回 × ${set}セット`},xp=c.xp;
    if(!await yes(`${ex}、${ld?'負荷'+kg:bw?'自重':kg+'キロ'}、${rep}${LB.sec?'秒':'回'}、${set}セット。力プラス${xp}で記録しますか？`))return;
    done('str',xp,`${k==='machine'?'🏋️ マシントレ：':''}${ex} ${c.msg}（🔊音声で記録）`)}
  else if(k==='kapala'){const KP=(typeof KAPALA!=='undefined'?KAPALA:['カパラバティ']);const ex=KP.length>1?await choose6('種目をえらぶ',KP,x=>x,{voiceAll:x=>x}):KP[0];if(!ex)return;
    const r=await number('回数',60,{step:10,unit:'回'});if(r==null)return;const n=await number('ラウンド',3,{step:1,unit:'ラウンド',max:20});if(n==null)return;
    const xp=Math.min(120,Math.max(5,Math.round(r*n/3)));if(!await yes(`${ex}、${r}回を${n}ラウンド。持久プラス${xp}で記録しますか？`))return;
    try{giveFood(m,'kapala')}catch(e){}done('end',xp,`${ex} ${r}回×${n}ラウンド（🔊音声で記録）`)}
  else if(k==='yoga'){const mn=await number('ヨガのレッスンの時間（分）',30,{step:5,unit:'分',max:240});if(mn==null)return;const xp=Math.min(120,Math.max(5,mn*2));
    if(!await yes(`ヨガのレッスン${mn}分。持久プラス${xp}で記録しますか？`))return;done('end',xp,`YOGA レッスン ${mn}分（🔊音声で記録）`)}
  else if(k==='cardio'){const C=(typeof CARDIO!=='undefined'?CARDIO:['ウォーキング']).concat(typeof CX==='function'?CX('cardio'):[]);const ex=await choose6('有酸素のメニュー',C,x=>x,{voiceAll:x=>x});if(!ex)return;
    const def=(typeof CMIN!=='undefined'&&CMIN[ex]);const mn=def||await number('時間（分）',20,{step:5,unit:'分',max:480});if(mn==null)return;const xp=Math.min(240,Math.max(5,Math.round(mn*2)));
    if(!await yes(`${ex}${def?'':'、'+mn+'分'}。持久プラス${xp}で記録しますか？`))return;done('end',xp,'🏃 '+(def?ex:`${ex} ${mn}分`)+'（🔊音声で記録）')}
  else if(k==='meal'){const t=await dictate('食事セラピーのレッスン','今日 できたことや、食べたものを声で入れます。');if(t==null)return;
    if(!await yes(`食事セラピー、「${t}」。根性プラス30で記録しますか？`))return;done('grit',30,`食事セラピー ${t}（🔊音声で記録）`)}
  await afterSpeak()}

// ---------- ⑤' 昨日来たゲストと、その日のトレーニングの記録（v204 MITSUさん）----------
const dayRange=n=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-n);return [d.getTime(),d.getTime()+864e5,d]};
const hmS=t=>{const d=new Date(t);return `${d.getHours()}時${d.getMinutes()?d.getMinutes()+'分':''}`};
async function visitors(n){const [t0,t1,d]=dayRange(n),ds=iso(d),vk=ymd(d),by={};
  const add=(name,o)=>{if(!name)return;const k=norm(name);by[k]=Object.assign(by[k]||{name,recs:[]},Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!=='')))};
  const a=await getBk(db=>db.collection('bookings').where('date','==',ds).get());
  (a||[]).filter(r=>r.st==='rai').forEach(r=>add(r.gname,{uid:r.uid,time:r.time,prog:r.prog,tr:r.tr,studio:r.studio}));
  (S.members||[]).filter(m=>!m.tr&&!m.left&&(m.visits||[]).includes(vk)).forEach(m=>{const it=(m.inAt||{})[vk];add(m.name,{mid:m.id,uid:m.uid,inT:it&&it.t,coach:m.coach})});
  const L=Object.values(by);
  // 記録：その人の端末から届いた記録（Firestore stats/{uid}.logs）＋この端末の記録
  await Promise.all(L.map(async g=>{const seen=new Set(),push=x=>{if(!x||!x.t||x.t<t0||x.t>=t1)return;const k=x.t+'|'+x.text;if(seen.has(k))return;seen.add(k);g.recs.push(x)};
    if(g.uid){try{const x=await fs().doc('stats/'+g.uid).get();if(x.exists)(x.data().logs||[]).forEach(push)}catch(e){}}
    if(g.mid)(S.feed||[]).filter(p=>p.who===g.mid||(p.to===g.mid&&p.who==='trainer')).forEach(p=>push({t:p.t,text:p.text,xp:p.xp,by:p.who==='trainer'?(p.tn||'トレーナー'):''}));
    g.recs.sort((x,y)=>x.t-y.t)}));
  return L.sort((x,y)=>String(x.time||'99').localeCompare(String(y.time||'99'))||x.name.localeCompare(y.name,'ja'))}
const recSay=g=>g.recs.length?g.recs.map(x=>`${hmS(x.t)}、${x.by?x.by+'トレーナーから、':''}${x.text}${x.xp?'、プラス'+x.xp:''}。`).join(''):'トレーニングの記録は、まだ届いていません。';
async function trYesterday(){let n=1;
  for(;;){speak('読みこんでいます');const L=await visitors(n);const dl=n===0?'今日':n===1?'昨日':'おととい';
    const names=L.map(g=>g.name+'さん').join('、');
    const items=L.map(g=>({l:g.name+'さん',sub:[g.time?g.time+'〜':'',g.prog||'',g.tr?'担当 '+g.tr:'',`記録${g.recs.length}件`].filter(Boolean).join('・'),say:`${g.name}さん。${g.time?jpT(g.time)+'から、':''}${g.prog?g.prog+'の'+KIND(g.prog)+'。':''}${g.tr?g.tr+'トレーナー。':''}記録は${g.recs.length}件。`,g}));
    items.push({l:'全員の記録をまとめて聞く',v:'all',k:['まとめて','全員']});
    items.push({l:n===1?'おとといの分を聞く':'昨日の分を聞く',v:'day',k:[n===1?'おととい':'昨日']});
    const it=await pick({title:`${dl}来たゲスト ${L.length}人`,intro:L.length?`${dl}来たゲストは${L.length}人です。${names}。名前をえらぶと、トレーニングの記録を読みます。`:`${dl}来たゲストの記録はありません。`,items,
      voice:alts=>{const f=L.filter(g=>alts.some(a=>{const na=norm(a),k=norm(g.name);return na.includes(k)||(na.length>=2&&k.includes(na))}));if(!f.length)return false;cur.resolve({g:f[0]});return true}});
    if(!it)return;if(it.v==='day'){n=n===1?2:1;continue}
    if(it.v==='all'){speak(L.map(g=>`${g.name}さん。${recSay(g)}`).join('')||'ありません。');await afterSpeak();continue}
    if(it.g){const g=it.g,s=`${g.name}さんの、${dl}のトレーニングの記録。${recSay(g)}`;await pick({title:`${g.name}さんの${dl}の記録`,readAll:1,items:g.recs.length?g.recs.map(x=>info(`${hmS(x.t)} ${x.by?x.by+'トレーナーから：':''}${x.text}${x.xp?'（+'+x.xp+'）':''}`)):[info('トレーニングの記録は、まだ届いていません。')]},{say:s})}}}

// ---------- 👔 出勤・退勤（スタッフルーム window.KQ_STAFF があるときだけ）----------
async function staffMenu(){const K=window.KQ_STAFF;if(!K)return;
  for(;;){let st='';try{st=await K.status()}catch(e){}
    const v=await ask('出勤・退勤',[{l:'出勤する（スタジオ）',v:'in',k:['出勤']},{l:'出勤する（オンライン）',v:'on',k:['オンライン']},{l:'休憩する・休憩から戻る',v:'br',k:['休憩']},{l:'退勤する',v:'out',k:['退勤']},{l:'今日の勤務を聞く',v:'today',k:['今日']}],st||'');
    if(!v)return;let ok;try{if(v==='in')ok=await K.clockIn('studio');if(v==='on')ok=await K.clockIn('online');if(v==='br')ok=await K.breakToggle();if(v==='out'){if(!await yes('退勤しますか？'))continue;ok=await K.clockOut()}
      if(v==='today'){speak(await K.today());await afterSpeak();continue}}catch(e){ok=false}
    speak(ok?'できました。':'できませんでした。');await afterSpeak()}}

// ---------- 📋 今日のゲストの確認（トレーニング・レッスンの前に）＋ ゲストの記録をつける ----------
const nz2=s=>norm(s);
const localM=name=>(S.members||[]).find(m=>!m.tr&&!m.left&&nz2(m.name)===nz2(name))||null;
async function boardRows(force){if(!window.KQ_BOARD||!KQ_BOARD.data)return null;try{return await KQ_BOARD.data(force)}catch(e){console.warn(e);return null}}
const rowSay=r=>{const b=r.b;return `${b?jpT(b.time)+'から'+(b.min||60)+'分、':''}${r.name}さん。${b?b.prog+'の'+KIND(b.prog)+'、'+(/オンライン|Zoom/i.test(b.studio||'')?'オンライン':b.studio)+'。':'予約なし。'}担当は${r.coach||'未設定'}。${r.ci?(r.ci.via==='online'?'オンラインで参加ずみ。':'入室ずみ。'):'まだ来ていません。'}`};
async function trBrief(){let mine=false;
  for(;;){speak('読みこんでいます');let R0=await boardRows(1);if(!R0){speak('今日のゲストを読みこめませんでした。');await afterSpeak();return}
    const tn=TN(),R=mine?R0.filter(r=>r.coach===tn):R0;
    const items=R.map(r=>({l:`${r.b?r.b.time:'予約なし'} ${r.name}さん`,sub:`${r.b?r.b.prog+'・':''}担当 ${r.coach||'未設定'}・${r.ci?'入室ずみ':'まだ'}`,say:rowSay(r),r}));
    items.push({l:mine?'ほかのトレーナーの担当もふくめる':'自分の担当だけにする',v:'mine',k:['ほかの','全員','自分の']});
    const it=await pick({title:`今日のゲスト ${R.length}人`,intro:R.length?`${mine?'あなたの担当で、':''}今日のゲストは${R.length}人です。名前をえらぶと、前回の記録や宿題などを読みます。`:`${mine?'あなたの担当の':''}今日の予約と入室は、まだありません。`,items,
      voice:alts=>{const f=R.filter(r=>alts.some(a=>{const na=norm(a),k=norm(r.name);return na.includes(k)||(na.length>=2&&k.includes(na))}));if(!f.length)return false;cur.resolve({r:f[0]});return true}});
    if(!it)return;if(it.v==='mine'){mine=!mine;continue}if(it.r)await briefOne(it.r)}}
async function briefOne(r){
  for(;;){const L=r.lines.map(x=>x),acts=[];
    if(!r.ci&&r.b&&r.uid&&isTr())acts.push({l:'🚪 入室にする',v:'in',k:['入室','来館']});
    const lm=localM(r.name);if(lm&&isTr())acts.push({l:'✏ この人の記録をつける',v:'rec',k:['記録']});
    if(isTr()&&uid())acts.push({l:'📝 同席メモを声で残す',v:'note',k:['メモ','同席']},{l:'🎓 指導の練習（ひと言で記録・メモに残る）',v:'prac',k:['練習']},{l:'🗂 わたしのメモを聞く',v:'notes',k:['メモを聞く']});
    const it=await pick({title:`${r.name}さん`,readAll:1,items:[info(rowSay(r))].concat(L.map(x=>info(x)),acts)},{say:rowSay(r)+L.join('。')+(acts.length?'。入室や、記録もできます。':'')});
    if(!it)return;
    if(it.v==='in'){const b=r.b,td=iso(new Date()),t=Date.now(),tn=TN();try{await fs().doc(`checkins/${td}_${b.uid}`).set({uid:b.uid,name:b.gname||'',date:td,t,via:'tr',by:tn,bid:b.id});
        if(['kaku','gok','kari','hen'].includes(b.st))await fs().doc('bookings/'+b.id).update({st:'rai',inAt:t,inBy:tn}).catch(e=>console.warn(e));if(lm)checkin(lm,1);r.ci={t,via:'tr',by:tn};annSeen.add(r.key);speak(`${r.name}さん、入室にしました。`)}catch(e){speak('入室を記録できませんでした。'+(e.code||''))}await afterSpeak()}
    if(it.v==='rec')await record(lm);
    if(it.v==='note')await noteAdd(r.uid,r.name);if(it.v==='notes')await notesHear(r.uid,r.name);if(it.v==='prac')await practice(r.uid,r.name)}}
// ---------- 🎓 同席メモ・指導の練習（🔒 わたしだけのメモ＝Firestore pNotes。本人しか読めない）----------
const gkOf=(uid,name)=>uid||('n:'+norm(name));
async function noteAdd(uid,name,pre){const t=await dictate(`${name}さんの${pre?'練習の記録':'同席メモ'}`,'気づいたことを声で入れます。あなたにしか見えないメモです。');if(!t)return;
  try{await fs().collection('pNotes').add({author:AUTH.user.uid,tn:TN(),gkey:gkOf(uid,name),gname:name,text:(pre||'【同席メモ】')+t,t:Date.now()});speak('メモを残しました。あなただけが聞けます。')}catch(e){speak('保存できませんでした。'+(e.code||''))}await afterSpeak()}
async function notesHear(uid,name){let L=[];try{const q=await fs().collection('pNotes').where('author','==',AUTH.user.uid).get();q.forEach(d=>{const x=d.data();if(norm(x.gname)===norm(name)||x.gkey===gkOf(uid,name))L.push(x)})}catch(e){}
  L.sort((a,b)=>b.t-a.t);await pick({title:`${name}さんのメモ ${L.length}件`,readAll:1,items:L.length?L.slice(0,20).map(x=>info(`${tt(x.t)}。${x.text}`)):[info('まだメモはありません。')]})}
async function practice(uid,name){speak('指導の練習です。同席しながら、ゲストがしている種目と、重さ、回数、セット数を、ひと言で話してください。ゲストの記録にはならず、あなたのメモに残ります。');await afterSpeak();
  for(;;){const t=(await listen()).split('|')[0];if(!t){speak('聞きとれませんでした。');await afterSpeak();if(!await yes('もう一度話しますか？'))return;continue}
    const q=parseLift(t,null);const txt=q.ex?`${q.ex} ${q.kg!=null?q.kg+'kg':''} ${q.rep!=null?q.rep+'回':''} ${q.set!=null?q.set+'セット':''}`.replace(/\s+/g,' ').trim():t;
    if(await yes(`「${txt}」とメモしますか？`)){try{await fs().collection('pNotes').add({author:AUTH.user.uid,tn:TN(),gkey:gkOf(uid,name),gname:name,text:'【指導の練習】'+txt,t:Date.now()});speak('メモしました。')}catch(e){speak('保存できませんでした。')}await afterSpeak()}
    if(!await yes('続けて練習しますか？'))return}}

// ---------- 👥 ほかのトレーナーの担当ゲスト（カルテを声で）----------
let GS=null,STS=null;
async function loadGS(force){if(GS&&STS&&!force)return;const d=fs();GS=[];STS={};try{const q=await kqCol('guests');q.forEach(x=>GS.push(Object.assign({id:x.id},x.data())))}catch(e){console.warn(e)}
  try{const r=await kqRoles();r.forEach(x=>{const v=x.data();if(v.role==='member'&&!x.id.startsWith('g_')&&!GS.some(g=>norm(g.name)===norm(v.name)))GS.push({id:'u:'+x.id,uid:x.id,name:v.name||'',coach:v.coach||''})})}catch(e){}
  try{const q=await kqCol('stats');q.forEach(x=>STS[x.id]=Object.assign({uid:x.id},x.data()))}catch(e){console.warn(e)}}
const statOf=g=>{if(g.uid&&STS[g.uid])return STS[g.uid];const k=norm(g.name);return Object.values(STS).find(x=>norm(x.name)===k)||null};
function karteSay(g){const s=statOf(g),lm=localM(g.name);let t=`${g.name}さん。担当は${g.coach||'未設定'}トレーナー。`;
  if(s){t+=`レベル${s.lv||1}、今週${N(s.weekXp)}EXP。花マルは${(s.hana||[]).length}回。`;const lg=(s.logs||[]).filter(x=>x&&x.text).sort((a,b)=>b.t-a.t).slice(0,3);if(lg.length)t+='最近の記録。'+lg.map(x=>`${tt(x.t)}、${x.by?x.by+'トレーナーから、':''}${x.text}`).join('。')+'。'}
  else t+='アプリの記録は、まだ届いていません。';
  if(lm){const hw=(lm.homework||[]).filter(h=>h.status!=='stamped');if(hw.length)t+='宿題は、'+hw.slice(-2).map(h=>String(h.text).split('\n')[0]).join('、')+'。';const lv=(lm.visits||[]).slice(-1)[0];if(lv)t+=`最後に来た日は、${lv.replace(/^\d+-/,'').replace('-','月')}日。`}
  return t}
async function othersGuests(){speak('読みこんでいます');await loadGS(1);
  for(;;){const tn=TN(),TR=TRAINERS.filter(t=>t!=='前里光秀'),cnt=t=>GS.filter(g=>g.coach===t).length;
    const tr=await choose6('どのトレーナーの担当ゲスト？',TR.concat(['__none']),t=>t==='__none'?{l:'担当が決まっていないゲスト',sub:GS.filter(g=>!g.coach).length+'人'}:{l:t+(t===tn?'（自分）':''),sub:cnt(t)+'人'},{voiceAll:t=>t==='__none'?'未設定':t});if(!tr)return;
    const L=GS.filter(g=>tr==='__none'?!g.coach:g.coach===tr).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
    for(;;){const g=await choose6(`${tr==='__none'?'担当なし':tr+'トレーナー'}の担当ゲスト`,L,g=>{const s=statOf(g);return {l:g.name+'さん',sub:s?`Lv${s.lv||1}・今週${N(s.weekXp)}EXP`:'記録なし'}},{voiceAll:g=>g.name});if(!g)break;
      const it=await pick({title:`${g.name}さんのカルテ`,readAll:1,items:[info(karteSay(g)),{l:'📝 メモを声で残す',v:'note',k:['メモ']},{l:'🗂 わたしのメモを聞く',v:'notes',k:['メモを聞く']}]},{say:karteSay(g)});
      if(it&&it.v==='note')await noteAdd(g.uid,g.name);if(it&&it.v==='notes')await notesHear(g.uid,g.name)}}}

// ---------- 📮 チラシ営業（Firestore flyer。自分の分を記録・成績を聞く）----------
async function flyerMenu(){const tn=TN();
  for(;;){speak('読みこんでいます');let FL=[];try{const q=await kqCol('flyer');q.forEach(x=>FL.push(Object.assign({id:x.id},x.data())))}catch(e){speak('読みこめませんでした。');await afterSpeak();return}
    const td=iso(new Date()),mon=td.slice(0,7),sum=(L,k)=>L.filter(x=>x.kind===k).reduce((a,x)=>a+(x.n||0),0),mineM=FL.filter(x=>x.tr===tn&&x.mon===mon),mineD=mineM.filter(x=>x.date===td);
    const v=await ask('チラシ営業',[{l:'📄 配ったチラシを記録する',v:'hand',k:['配った','記録']},{l:'📞 体験予約につながったを記録',v:'trial',k:['体験']},{l:'🎉 入会につながったを記録',v:'join',k:['入会']},{l:'わたしの成績を聞く',v:'me',k:['成績','わたし']},{l:'今月のトレーナー別の番付',v:'rank',k:['番付']}],`今日は${sum(mineD,'hand')}枚、今月は${sum(mineM,'hand')}枚配りました。`);
    if(!v)return;
    if(v==='me'){speak(`${tn}さんのチラシ営業。今日は${sum(mineD,'hand')}枚。今月は、${sum(mineM,'hand')}枚配って、体験予約${sum(mineM,'trial')}件、入会${sum(mineM,'join')}件です。`);await afterSpeak();continue}
    if(v==='rank'){const by={};FL.filter(x=>x.mon===mon).forEach(x=>{by[x.tr]=by[x.tr]||{hand:0,trial:0,join:0};by[x.tr][x.kind]=(by[x.tr][x.kind]||0)+(x.n||0)});
      const L=Object.entries(by).sort((a,b)=>b[1].hand-a[1].hand);speak('今月のチラシ営業。'+(L.length?L.map(([t,o],i)=>`${i+1}位、${t}さん、${o.hand}枚、体験${o.trial}件、入会${o.join}件。`).join(''):'まだ記録がありません。'));await afterSpeak();continue}
    const n=await number(v==='hand'?'配ったチラシの枚数':v==='trial'?'体験予約の件数':'入会の件数',v==='hand'?50:1,{step:v==='hand'?10:1,unit:v==='hand'?'枚':'件',max:10000});if(!n)continue;
    let memo='';if(v!=='hand'&&SR&&await yes('メモ（場所や名前など）を声で入れますか？'))memo=await dictate('メモ','')||'';
    if(!await yes(`今日、${v==='hand'?'チラシを'+n+'枚配った':v==='trial'?'体験予約'+n+'件':'入会'+n+'件'}、と記録しますか？`))continue;
    const t0=new Date(td+'T12:00').getTime(),wk=Math.floor(((t0+5*36e5)/864e5-2)/7);
    try{await (kqDrop('flyer'),fs().collection('flyer')).add({tr:tn,kind:v,n:Math.floor(n),date:td,wk,mon,memo,by:tn,uid:AUTH.user.uid,t:Date.now()});if(v==='join')try{window.sNewsG&&sNewsG('flyer',`🎉 ${tn}さんのチラシ営業から入会が${n}件！`)}catch(e){}speak('記録しました。おつかれさまです。')}catch(e){speak('保存できませんでした。'+(e.code||''))}await afterSpeak()}}
async function trGuestRec(){const R=await boardRows()||[],today=R.map(r=>localM(r.name)).filter(Boolean),rest=S.members.filter(m=>!m.tr&&!m.left&&!today.includes(m)).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  const m=await choose6('だれの記録をつけますか？',[...new Set(today)].concat(rest),x=>({l:x.name+'さん',sub:today.includes(x)?'今日のゲスト':''}),{intro:'今日のゲストが先です。名前を声で言ってもえらべます。',voiceAll:x=>x.name});if(!m)return;await record(m)}

// ---------- 🔔 入室と予約の自動お知らせ（音声モードのトレーナー）----------
const ANN='kq-vann',annSeen=new Set(),remSeen=new Set();let annInit=false,annBusy=false,annQ=[];
const annOn=()=>ls.get(ANN)!=='off';
function annSay(t){annQ.push(t);annFlush()}
function annFlush(){if(rec||!annQ.length||!root||root.hidden)return;const t=annQ.splice(0).join('');beep(660,120);setTimeout(()=>beep(990,160),160);buzz([60,60,60]);speak('お知らせです。'+t,true)}
async function annTick(){if(annBusy||!started||hidden||!annOn()||document.hidden||!(window.AUTH&&AUTH.user))return;annBusy=1;
  try{const R=isTr()?await boardRows(0):null;if(R){const tn=TN(),now=new Date(),nm=now.getHours()*60+now.getMinutes();
      R.forEach(r=>{if(r.ci&&!annSeen.has(r.key)){annSeen.add(r.key);if(annInit){const b=r.b,by=r.ci.via==='qr'?(r.ci.studio?r.ci.studio+'の':'')+'QRで':r.ci.via==='online'?'オンラインで':r.ci.by&&r.ci.by!==tn?r.ci.by+'さんが受付して':'';
          annSay(`${r.name}さんが${r.ci.via==='online'?'参加':'入室'}しました。${by?by+'。':''}${b?jpT(b.time)+'からの'+b.prog+'の'+KIND(b.prog)+'。':''}担当は${r.coach===tn?'あなた':r.coach||'未設定'}です。`)}}
        const b=r.b;if(b&&b.tr===tn&&['kaku','gok'].includes(b.st)&&!r.ci){const [h,mi]=String(b.time).split(':').map(Number),d=h*60+mi-nm;
          if(d>0&&d<=10&&!remSeen.has(b.id)){remSeen.add(b.id);annSay(`${d}分後、${jpT(b.time)}から${r.name}さんの${b.prog}の${KIND(b.prog)}です。${/オンライン|Zoom/i.test(b.studio||'')?'オンライン、ズームです':b.studio+'です'}。`)}}});
      annInit=true}
    // 新しいメッセージ（1分ごと）
    if(Date.now()-msgT>55000&&!kqFresh('vmsg')){msgT=Date.now();const M=await loadMsgs();if(M)kqMark('vmsg');if(M){M.filter(x=>x.un).forEach(x=>{if(msgSeen.has(x.id))return;msgSeen.add(x.id);if(msgInit)annSay(`${x._c==='gMsgs'?'ゲストの'+x.gname+'さん':x.from+'さん'}から、新しいメッセージです。「${String(x.text||'').slice(0,40)}」。メッセージのメニューで、全部聞けます。`)});msgInit=true}}
  }catch(e){console.warn(e)}annBusy=0}
let msgT=0,msgInit=false;const msgSeen=new Set();
setInterval(annTick,30000);setInterval(annFlush,3000);

// ---------- 🏆 番付（v204 MITSUさん）----------
const N=n=>Math.round(n||0).toLocaleString();
function todayXp(){const [t0]=dayRange(0),o={};(S.feed||[]).forEach(p=>{if(p.t>=t0&&p.xp>0){const id=p.to||p.who;if(id)o[id]=(o[id]||0)+p.xp}});return o}
const rankSay=(L,val,unit,mineId)=>{if(!L.length)return 'まだだれもいません。';const top=L.slice(0,10).map((m,i)=>`${i+1}位、${m.name}さん、${N(val(m))}${unit}。`).join('');
  const mi=L.findIndex(m=>m.id===mineId);return top+(mi>=10?`あなたは${N(val(L[mi]))}${unit}です。`:'')};
async function rankMenu(){
  for(;;){const items=[{l:'今日の顔ぶれ番付（今週のEXP）',v:'face',k:['顔ぶれ','今週']},{l:'今日かせいだEXPの番付',v:'day',k:['今日']},{l:'チーム対抗戦（今週）',v:'team',k:['チーム']}];
    if(isTr())items.push({l:'社員（トレーナー）だけの番付',v:'staff',k:['社員','トレーナー','スタッフ']});
    const v=await ask('番付',items.map(x=>Object.assign({},x)));if(!v)return;const mine=(myM()||{}).id;let s='';
    try{if(v==='face'){const L=(typeof visibleMembers==='function'?visibleMembers():S.members.filter(m=>!m.tr)).slice().sort((a,b)=>(b.weekXp||0)-(a.weekXp||0));s='今日の顔ぶれ番付、今週のEXPです。'+rankSay(L,m=>m.weekXp,'EXP',mine)+'番付は毎週土曜の朝4時にリセットです。'}
      if(v==='day'){const o=todayXp(),pool=isTr()?S.members.filter(m=>!m.left):(typeof visibleMembers==='function'?visibleMembers():[]).concat([me()]);const L=[...new Set(pool)].filter(m=>o[m.id]).sort((a,b)=>o[b.id]-o[a.id]);s='今日かせいだEXPの番付です。'+(L.length?rankSay(L,m=>o[m.id],'EXP',mine):'今日はまだ、だれもEXPをかせいでいません。')}
      if(v==='team'){const wk=weekNo(),defs=teamDefs(wk),sc=teamScores(wk),tot=Math.max(1,Object.values(sc).reduce((a,b)=>a+b,0)),mt=myM()&&teamOf(myM()),od=defs.slice().sort((a,b)=>sc[b.k]-sc[a.k]);
        s='今週のチーム対抗戦です。'+od.map((d,i)=>`${i+1}位、${tName(d.k)}、${d.tr}トレーナー、${Math.round(sc[d.k]/tot*100)}パーセント${d.k===mt?'、あなたのチーム':''}。`).join('')}
      if(v==='staff'){const o=todayXp(),L=TRAINERS.filter(t=>t!=='前里光秀').map(t=>S.members.find(m=>m.id===trId(t))).filter(Boolean).sort((a,b)=>(b.weekXp||0)-(a.weekXp||0));
        s='社員だけの番付、今週のEXPです。'+(L.length?L.map((m,i)=>`${i+1}位、${m.name}さん、今週${N(m.weekXp)}EXP、今日${N(o[m.id])}EXP、レベル${levelOf(total(m)).lv}。`).join(''):'まだ記録がありません。')}}catch(e){console.warn(e);s='番付を読めませんでした。'}
    await pick({title:items.find(x=>x.v===v).l,readAll:1,items:s.split('。').filter(Boolean).map(x=>info(x+'。'))},{say:s})}}

// ---------- 📖 アプリのページを全部読み上げる（どの画面でも）----------
const PAGES=()=>(ADMIN?[['guild','管理']]:[]).concat([['hero','冒険者'],['log','記録'],['feed','キタ酒場'],['rank','番付'],['boss','ボス'],['mypage','マイページ'],['news','333GYMニュース'],['board','掲示板'],['blog','ブログ'],['photo','写真館'],['zukan','図鑑']]);
function pageText(k){const t0=tab;let out=[];try{tab=k;render();const v=document.getElementById('view');
  const B=v?v.innerText.split(/\n+/).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x&&!/^[\s▲▼◀▶×＋＋\-–—]*$/.test(x)):[];
  for(const x of B){const last=out[out.length-1];if(last&&last.length<24&&x.length<24&&!/[。！？]$/.test(last))out[out.length-1]=last+'、'+x;else out.push(x)}}catch(e){console.warn(e)}
  try{tab=t0;render()}catch(e){}return out.slice(0,300)}
async function pageMenu(){
  for(;;){const k=await choose6('どのページを読み上げますか？',PAGES(),p=>p[1],{voiceAll:p=>p[1]});if(!k)return;
    const L=pageText(k[0]);await pick({title:`${k[1]}のページ（${L.length}行）`,intro:`${k[1]}のページです。全部で${L.length}行。左右のスワイプか、1行ずつタップで読みます。`,items:[{l:'▶ 最初から全部読む',v:'all',k:['全部']}].concat(L.map(x=>info(x)))}).then(async it=>{if(it&&it.v==='all'){speak(L.join('。'));await afterSpeak()}})}}

// ---------- ⑥ お知らせ ----------
async function newsMenu(){const L=[];
  if(isTr())(window._sn||[]).slice(0,8).forEach(x=>L.push({l:'スタッフニュース',say:`${tt(x.t)}。スタッフニュース。${x.text}`}));
  (typeof NEWS==='function'?NEWS():[]).slice().sort((a,b)=>(b.t||0)-(a.t||0)).slice(0,8).forEach(x=>L.push({l:'333GYMニュース',say:`${tt(x.t)}。333ジムニュース。${x.title}。${x.body||''}`}));
  await pick({title:'お知らせ',intro:L.length?'':'お知らせはありません。',readAll:1,items:L.map(x=>info(x.say))})}
function statusSay(){const m=myM();if(!m)return '';const L=levelOf(total(m));const h=(typeof HEROES!=='undefined'&&m.buddy)?(HEROES.find(x=>x.key===m.buddy)||{}).name:'';
  return `${m.name}さんは、レベル${L.lv}。つぎのレベルまで、あと${L.need-L.into}。今週のEXPは${m.weekXp||0}です。${h?'相棒は'+h+'です。':''}${inToday(m)?'今日は入室ずみです。':''}`}

// ---------- ⑦ 予約（ゲスト）----------
async function gPlan(){
  for(;;){speak('読みこんでいます');const a=await getBk(db=>db.collection('bookings').where('uid','==',uid()).get());if(a==null){await pick({title:'予約を読みこめませんでした',items:[info('インターネットの接続を確認してください。')]});return}
    const td=iso(new Date()),L=a.filter(r=>r.date>=td&&['kari','gok','kaku','hen','cxl'].includes(r.st)).sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time));
    const r=await choose6('わたしの予約',L,r=>({l:`${jpD(r.date)} ${r.time}`,sub:`${r.prog}・${ST[r.st]}`,say:`${jpD(r.date)}、${bkSay(r,'g')}${r.st==='kari'?'承認するには、2回タップしてください。':''}`}),{intro:L.length?'':'これからの予約はありません。'});
    if(!r)return;if(r.st!=='kari'){speak(bkSay(r,'g')+(r.st==='kaku'?'お待ちしています。':''));await afterSpeak();continue}
    if(await yes(`${jpD(r.date)} ${jpT(r.time)}からの予約を承認しますか？`)){try{await fs().doc('bookings/'+r.id).update({st:'gok',gAt:Date.now()});speak('承認しました。トレーナーの最終承認をお待ちください。')}catch(e){speak('送れませんでした。'+(e.code||''))}await afterSpeak()}}}

// ---------- ⑧ 設定と使い方 ----------
const HOWTO='使い方。画面は、上のはしが「もどる」、下のはしが「声で言う」、そのあいだに大きなボタンがならんでいます。ボタンを1回タップすると読み上げます。同じボタンをもう一度タップすると決定です。左右にスワイプすると、前や次のボタンに移ります。下の「声で言う」を押してから、「入室」「予定」「メッセージ」「もどる」「もう一度」などと話しても操作できます。iPhoneのボイスオーバーを使う人は、設定と使い方の「タップ」を、1回で決定にしてください。';
async function settings(){
  for(;;){const r=ls.get(RATE)||'mid';const v=await ask('設定と使い方',[{l:'使い方を聞く',v:'how'},{l:`読む速さ：${r==='slow'?'ゆっくり':r==='fast'?'はやい':'ふつう'}`,v:'rate',k:['速さ']},{l:`声：${realOn()?'しっかりした声':'スマホの声'}`,v:'real',k:['声']},{l:`タップ：${one()?'1回で決定（VoiceOverを使う人）':'2回で決定'}`,v:'one',k:['タップ','ボイスオーバー']},{l:'今の時刻を聞く',v:'time',k:['時刻','時間']},{l:`自動のお知らせ（${isTr()?'入室・予約・':''}メッセージ）：${annOn()?'ON':'OFF'}`,v:'ann',k:['お知らせ','自動']},{l:'ふつうの画面にする（介助の方用）',v:'off',k:['ふつうの画面']}]);
    if(!v)return;if(v==='how'){speak(HOWTO);await afterSpeak()}
    if(v==='time')speak(timeSay());
    if(v==='one'){ls.set(ONE,one()?null:'1');speak(one()?'1回のタップで決定にしました。iPhoneのボイスオーバーを使う時は、こちらにしてください。':'2回のタップで決定にもどしました。')}
    if(v==='real'){ls.set(REAL,realOn()?'off':null);realPause=0;speak(realOn()?'しっかりした声にしました。':'スマホの声にしました。')}
    if(v==='ann'){ls.set(ANN,annOn()?'off':null);speak(annOn()?'自動のお知らせをONにしました。ゲストの入室、予約の10分前、新しいメッセージを読み上げます。':'自動のお知らせをOFFにしました。')}
    if(v==='rate'){const x=await ask('読む速さ',[{l:'ゆっくり',v:'slow'},{l:'ふつう',v:'mid'},{l:'はやい',v:'fast'}]);if(x){ls.set(RATE,x==='mid'?null:x);speak('この速さで読みます。')}}
    if(v==='off'){if(await yes('ふつうの画面にもどしますか？左下の「音声モードにもどる」を押すと、またこの画面になります。')){hide();return 'off'}}}}
function timeSay(){const d=new Date();return `今は、${d.getMonth()+1}月${d.getDate()}日 ${WD[d.getDay()]}曜日、${d.getHours()}時${d.getMinutes()}分です。`}

// ---------- メニュー ----------
async function home(){
  for(;;){if(hidden)return;let items;
    if(isTr())items=[{l:'📋 今日のゲスト・同席の確認',v:trBrief,k:['今日のゲスト','確認','同席','ボード']},{l:'📅 今日の予定（予約）',v:trPlan,k:['予定','予約']},{l:'🚪 入室を記録する',v:trCheckin,k:['入室']},{l:'📮 チラシ営業',v:flyerMenu,k:['チラシ','営業']},{l:'👥 ほかのトレーナーの担当ゲスト',v:othersGuests,k:['担当ゲスト','ほかのトレーナー','カルテ']},{l:'💌 メッセージ',v:msgMenu,k:['メッセージ','連絡']},{l:'🕘 昨日来たゲストと記録',v:trYesterday,k:['昨日','レポート','記録を聞く']},{l:'📅 明日来るゲスト',v:()=>trPlan(1,true),k:['明日']},{l:'✏ ゲストの記録をつける',v:trGuestRec,k:['ゲストの記録']},{l:'🌸 宿題の花マル',v:trHomework,k:['宿題','花マル']},{l:'🏋 自分のトレーニングを記録',v:record,k:['記録','自分の']},{l:'🏆 番付',v:rankMenu,k:['番付','ランキング']},{l:'📣 お知らせを聞く',v:newsMenu,k:['お知らせ','ニュース']},{l:'📖 アプリのページを読み上げる',v:pageMenu,k:['ページ','読み上げ']},{l:'⚙ 設定と使い方',v:settings,k:['設定','使い方']}];
    else items=[{l:'🙂 今日のわたし',v:'me',k:['わたし','レベル']},{l:'✏ トレーニング・レッスンを記録',v:record,k:['記録']},{l:'📅 わたしの予約',v:gPlan,k:['予約','予定']},{l:'💌 メッセージ',v:msgMenu,k:['メッセージ']},{l:'📝 トレーナーからの宿題',v:gHomework,k:['宿題']},{l:'🏆 番付',v:rankMenu,k:['番付','ランキング']},{l:'📣 お知らせを聞く',v:newsMenu,k:['お知らせ','ニュース']},{l:'📖 アプリのページを読み上げる',v:pageMenu,k:['ページ','読み上げ']},{l:'⚙ 設定と使い方',v:settings,k:['設定','使い方']}];
    if(isTr()&&window.KQ_STAFF)items.splice(items.length-1,0,{l:'👔 出勤・退勤',v:staffMenu,k:['出勤','退勤','休憩']});
    const it=await pick({title:'メニュー',home:1,noBack:1,intro:'',items});
    if(!it)continue;if(it.v==='me'){speak(statusSay());await afterSpeak();continue}
    try{const r=await it.v();if(r==='off')return}catch(e){console.warn('voice',e);speak('エラーになりました。メニューにもどります。');await afterSpeak()}}}

// ---------- 起動・ON/OFF ----------
function hide(){hidden=true;if(root)root.hidden=true;hush();let b=document.getElementById('vxback2');if(!b){b=document.createElement('button');b.id='vxback2';b.type='button';b.textContent='🔊 音声モードにもどる';b.setAttribute('aria-label','音声モードにもどる');b.onclick=()=>{b.remove();start(1)};document.body.appendChild(b)}}
function start(now){build();yomiLoad();hidden=false;const b2=document.getElementById('vxback2');if(b2)b2.remove();root.hidden=false;document.body.classList.add('vxon');
  if(started&&!now)return;
  const go=()=>{started=true;const nm=myName();speak(`キタエル・クエスト、音声モードです。${nm?nm+'さん、':''}${greet()}。${timeSay()}${isTr()?'':statusSay()}${hint===0?'ボタンは1回タップで読み上げ、もう一度タップで決定です。上のはしは、もどる。下のはしは、声で言うです。':''}`);
    afterSpeak().then(()=>{if(!cur)home()})};
  if(now){go();return}
  // 読み上げは、さいしょに画面にさわってから（スマホのきまり）
  const L=root.querySelector('#vxl');root.querySelector('#vxh').textContent='音声モード';
  L.innerHTML='<button type="button" class="vxstart" id="vxgo">画面のどこかを<br>タップすると<br>音声で始まります</button>';
  const st=e=>{root.removeEventListener('click',st,true);e.preventDefault();e.stopPropagation();go()};root.addEventListener('click',st,true);
  try{speak('キタエル・クエスト、音声モードです。画面のどこかをタップしてください。')}catch(e){}}
const greet=()=>{const h=new Date().getHours();return h<10?'おはようございます':h<18?'こんにちは':'こんばんは'};
function loginWait(){build();root.hidden=false;root.querySelector('#vxh').textContent='ログインが必要です';cur=null;
  root.querySelector('#vxl').innerHTML='<button type="button" class="vxstart" id="vxlw">ログインが必要です。<br>介助の方に、ログインをお願いしてください。<br><br><small>（介助の方へ：ここをタップすると ふつうの画面になります。ログインすると自動で音声モードになります）</small></button>';
  let n=0;root.querySelector('#vxlw').onclick=()=>{n++;if(n===1){speak('ログインが必要です。介助の方に、ログインをお願いしてください。もう一度タップすると、ふつうの画面になります。');return}root.hidden=true;hush()}}
// アカウントの設定（roles/{uid}.voice）を見る
let checked=null;
async function check(){const a=window.AUTH;if(!a)return;
  if(a.on&&!a.user){if(document.body.classList.contains('locked')&&!document.body.classList.contains('authwait')&&ls.get(LS)&&checked!=='out'){checked='out';loginWait()}return}
  const u=a.user&&a.user.uid;const key=u||(a.on?null:'local');if(!key||checked===key)return;if(u&&!a.role)return;checked=key;
  let on=ls.get(LS)==='dev';
  if(u){try{const d=fs();const x=await d.doc('roles/'+u).get();let v=x.exists&&x.data().voice;const em=(a.user.email||'').toLowerCase();
      if(!v&&em){try{const g=await d.doc('roles/g_'+em).get();v=g.exists&&g.data().voice}catch(e){}}
      if(v){on=true;if(ls.get(LS)!=='dev')ls.set(LS,'acct')}else if(ls.get(LS)==='acct')ls.set(LS,null)}catch(e){console.warn('voice flag',e);if(ls.get(LS))on=true}}
  if(on){// トレーナーは管理ページで使う（花マルなどが押せるように）
    if(isTr()&&!ADMIN&&!/[?&]voice=1/.test(location.search)){location.replace('/admin');return}
    if(root&&root.querySelector('#vxlw'))root.hidden=true;start()}
  else if(root&&!hidden){root.hidden=true}}
setInterval(check,1200);setTimeout(check,300);
window.kqVoice={start:()=>start(1),hide,speak};

// ---------- 管理タブ：🔊 音声だけモードの ON/OFF ----------
let VA=null,vaOpen=false,vaQ='';
async function vaLoad(){const d=fs();if(!d)return;try{const r=await kqRoles();const a=[];r.forEach(x=>{const v=x.data();if(['trainer','member'].includes(v.role))a.push(Object.assign({_id:x.id},v))});
  // 同じメールの事前登録（g_）と本人の分は、まとめて1人に
  const by={};a.forEach(x=>{const k=(x.email||'').toLowerCase()||x._id;(by[k]=by[k]||[]).push(x)});
  VA=Object.values(by).map(g=>{const main=g.find(x=>!x._id.startsWith('g_'))||g[0];return {ids:g.map(x=>x._id),name:g.map(x=>x.name).find(Boolean)||'（名前なし）',role:main.role,voice:g.some(x=>x.voice)}}).sort((x,y)=>(y.voice-x.voice)||((x.role==='trainer'?0:1)-(y.role==='trainer'?0:1))||x.name.localeCompare(y.name,'ja'))}catch(e){console.warn('voice admin',e);VA=[]}vaDraw()}
function vaDraw(){const s=document.getElementById('vxadm');if(!s)return;
  const L=(VA||[]).filter(x=>!vaQ||x.name.includes(vaQ)),on=(VA||[]).filter(x=>x.voice);
  s.innerHTML=`<details ${vaOpen?'open':''}><summary><b>🔊 音声だけモード</b> <small>目が見えない・見えにくい人のための、全部 音声で読み上げる画面${on.length?`（ON：${on.map(x=>E(x.name)).join('・')}）`:''}</small></summary>
   <p class="vxap">ON にした人だけ、ログインすると <b>音声だけの画面</b> になります（ほかの人は今まで通り）。<br>大きなボタンを<b>1回タップで読み上げ・もう1回で決定</b>。上のはし＝もどる、下のはし＝🎤声で言う。<br>トレーナー：今日の予定・入室・メッセージ（声で送れる）・宿題の花マル・自分のトレーニングの記録・お知らせ。<br>ゲスト：今日のわたし・記録・予約の承認・メッセージ・宿題。<br><small>※ 最初の1回のログインだけ、介助の方がしてください。次からは自動で入れます。</small></p>
   <div class="vxar"><button type="button" class="vxat" id="vxtry">▶ この端末で ためしてみる</button></div>
   ${AUTH.owner?`<details class="vxyo"><summary><b>📖 名前の読み方</b> <small>（代表者だけ）しっかりした声が読みまちがえる名前を、カタカナで教えます</small></summary>
   <p class="vxap">1行に1人「<b>漢字=カタカナ</b>」で書いて［保存］。例：<code>石井 麻美=イシイ アサミ</code>／<code>麻美さん=アサミさん</code><br>スタッフの名前だけ入れてください（ゲストの名前はもともとカタカナなので不要。ここはゲストも読める所です）。</p>
   <textarea id="vxyt" rows="5" style="width:100%;box-sizing:border-box;font-size:15px;border-radius:10px;border:2px solid #ccc;padding:8px">${E(Object.entries(yomiX).map(([k,v])=>k+'='+v).join('\n'))}</textarea>
   <div class="vxar"><button type="button" class="vxat" id="vxys">保存</button> <button type="button" class="vxat" id="vxyh" style="background:#fff;color:#111;border:2px solid #111">▶ 聞いてみる</button></div></details>`:''}
   ${VA==null?'<p class="muted">読みこみ中…</p>':`<input type="search" id="vxq" placeholder="🔍 名前でさがす" value="${E(vaQ)}">
   <ul class="vxal">${L.slice(0,vaQ?60:20).map(x=>`<li><span><small>${x.role==='trainer'?'トレーナー':'ゲスト'}</small> ${E(x.name)}</span><button type="button" class="${x.voice?'on':''}" data-va="${E(x.ids.join(','))}" data-on="${x.voice?0:1}">${x.voice?'🔊 ON（押すとOFF）':'OFF（押すとON）'}</button></li>`).join('')||'<li class="muted">見つかりません</li>'}</ul>${!vaQ&&L.length>20?`<small class="muted">ほか${L.length-20}人は、名前でさがしてください</small>`:''}`}</details>`;
  const dt=s.querySelector('details');dt.addEventListener('toggle',()=>{vaOpen=dt.open;if(vaOpen&&VA==null)vaLoad()});
  const q=s.querySelector('#vxq');if(q)q.oninput=()=>{const p=q.selectionStart;vaQ=q.value.trim();vaDraw();const n=document.getElementById('vxq');n.focus();try{n.setSelectionRange(p,p)}catch(e){}};
  const yp=()=>{const m={};(s.querySelector('#vxyt').value||'').split(/\n/).forEach(l=>{const a=l.split(/[=＝]/);if(a.length<2)return;const k=a[0].trim().slice(0,30),v=a.slice(1).join('').trim().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).slice(0,40);if(k&&v)m[k]=v});return m};
  const ys=s.querySelector('#vxys');if(ys)ys.onclick=async()=>{const m=yp();ys.disabled=true;try{await fs().doc('kqcfg/yomi').set({map:m,by:TN(),t:Date.now()});yomiX=m;ls.set(YK,JSON.stringify({t:Date.now(),map:m}));yomiBuild();toast(`📖 名前の読み方を${Object.keys(m).length}件保存しました`)}catch(e){alert('保存できませんでした：'+(e.code||e.message))}ys.disabled=false};
  const yh=s.querySelector('#vxyh');if(yh)yh.onclick=()=>{yomiX=yp();yomiBuild();const k=Object.keys(yomiX);speak(k.length?k.map(x=>x.replace(/さん$/,'')+'さん').join('、')+'。':'まだ入っていません。')};
  s.querySelector('#vxtry').onclick=()=>{start(1);speak('ためしの音声モードです。設定と使い方の「ふつうの画面にする」で もどれます。',1)};
  s.querySelectorAll('[data-va]').forEach(b=>b.onclick=async()=>{const on=b.dataset.on==='1',ids=b.dataset.va.split(','),x=(VA||[]).find(y=>y.ids.join(',')===b.dataset.va);
    if(!confirm(on?`${x.name}さんを「音声だけモード」にしますか？\n次にその人がアプリを開くと、音声だけの画面になります。`:`${x.name}さんの「音声だけモード」をやめますか？`))return;b.disabled=true;
    try{const d=fs();await Promise.all(ids.map(id=>d.doc('roles/'+id).update({voice:on,voiceBy:TN(),voiceAt:Date.now()})));x.voice=on;
      try{window.sNewsG&&sNewsG('voice',`🔊 ${x.name}さんの音声だけモードを${on?'ON':'OFF'}にしました（${TN()}）`)}catch(e){}toast(on?`🔊 ${x.name}さんを音声だけモードにしました`:'音声だけモードをやめました');vaDraw()}catch(e){alert('保存できませんでした：'+(e.code||e.message));b.disabled=false}})}
const vaCss=`#vxadm{margin:14px 0;border:3px solid #111;border-radius:14px;background:#fffbe0;padding:10px 12px}#vxadm summary{cursor:pointer;line-height:1.5}#vxadm summary small{color:#555}
.vxap{font-size:13px;line-height:1.7;background:#fff;border-radius:10px;padding:8px 10px;margin:8px 0}.vxar{margin:6px 0}.vxat{border:0;border-radius:999px;background:#111;color:#ffd400;font-weight:900;padding:10px 16px}
#vxq{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:2px solid #ccc;margin:6px 0;font-size:15px}.vxal{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.vxal li{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#fff;border-radius:10px;padding:8px 10px}.vxal small{display:inline-block;font-size:11px;background:#eee;border-radius:6px;padding:1px 6px;margin-right:4px}
.vxal button{flex:none;border:2px solid #111;background:#fff;border-radius:999px;padding:8px 12px;font-weight:800}.vxal button.on{background:#111;color:#ffd400}`;
function vaPanel(){if(!ADMIN||typeof tab==='undefined'||tab!=='guild'||!isTr()||!(window.AUTH&&AUTH.user))return;const v=document.getElementById('view');if(!v||document.getElementById('vxadm'))return;
  if(!document.getElementById('vxacss')){const st=document.createElement('style');st.id='vxacss';st.textContent=vaCss;document.head.appendChild(st)}
  const s=document.createElement('section');s.id='vxadm';v.appendChild(s);vaDraw()}
const _r=render;render=function(){const r=_r.apply(this,arguments);try{vaPanel()}catch(e){console.warn(e)}return r};
setTimeout(()=>{try{vaPanel()}catch(e){}},500);
})();
