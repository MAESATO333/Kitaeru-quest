// ===== キタエル・クエスト v196：💗 からだ美人（体の測定記録、MITSUさん 2026-11-23）=====
// 333GYM は毎回のトレーニングで体を測る → トレーナーが管理ページでサッと入力（ゲストも家で測った分を記録できる）
// ゲスト：表・グラフ・ビフォーアフター・達成バッジ。成長したら EXP ＋ お野菜十勇士からお祝い。
//         成長していない日も、十勇士が毎日エールを送る（📬 お便り）。
// データ：ログイン中は Firestore body/{id}（ゲスト本人とトレーナーだけが読める）・bodyGoal/{uid or r_名簿ID}（目標と身長）
//         ログインなし（お試し）はこの端末の S.members[].body / bodyGoal。
// ほかのゲストには絶対に見せない（キタ酒場・番付・ニュースに数字を出さない）。
(function(){
if(typeof S==='undefined'||typeof render!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const D=864e5;
const now0=()=>Date.now()+((S.dayShift||0)*D);
const dk=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dOf=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,(m||1)-1,d||1,12)};
const WD=['日','月','火','水','木','金','土'];
const lbl=k=>{const d=dOf(k);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
const ls=k=>{const d=dOf(k);return `${d.getMonth()+1}/${d.getDate()}`};
const lsy=k=>{const d=dOf(k);return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`};
const daysBetween=(a,b)=>Math.round((dOf(b)-dOf(a))/D);
const nz=x=>String(x||'').replace(/[\s　]/g,'');
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.codePointAt(0))>>>0;return h};
const pick=(a,seed)=>a[hash(seed)%a.length];
const fbOk=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const FS=()=>firebase.firestore();
const isTr=()=>fbOk()&&AUTH.role==='trainer';
const isGuestLogin=()=>fbOk()&&AUTH.role!=='trainer';
const trName=()=>{try{return TN()}catch(e){return 'トレーナー'}};

// ---------- 測る項目 ----------
// dir：-1 = 減ると成長（体重・体脂肪・サイズ） / +1 = 増えると成長（筋肉量）。目標が開始より上なら、目標の向きに合わせる
const MET=[
 {k:'kg',l:'体重',u:'kg',ic:'⚖️',st:0.1,dir:-1,min:20,max:300,main:1,eps:0.1,col:'#e8452c'},
 {k:'fat',l:'体脂肪率',u:'%',ic:'🔥',st:0.1,dir:-1,min:2,max:70,main:1,eps:0.1,col:'#f39a1e'},
 {k:'waist',l:'ウエスト',u:'cm',ic:'📏',st:0.1,dir:-1,min:30,max:200,main:1,eps:0.3,col:'#9b2f5e'},
 {k:'mus',l:'筋肉量',u:'kg',ic:'💪',st:0.1,dir:1,min:5,max:150,eps:0.1,col:'#2f7d32'},
 {k:'hip',l:'ヒップ',u:'cm',ic:'🍑',st:0.1,dir:-1,min:40,max:200,eps:0.3,col:'#d0507a'},
 {k:'thigh',l:'太もも',u:'cm',ic:'🦵',st:0.1,dir:-1,min:20,max:120,eps:0.3,col:'#7a5cc0'},
 {k:'arm',l:'二の腕',u:'cm',ic:'🤲',st:0.1,dir:-1,min:10,max:80,eps:0.3,col:'#2f8fb0'},
 {k:'vis',l:'内臓脂肪',u:'レベル',ic:'🫧',st:0.5,dir:-1,min:0.5,max:40,eps:0.5,col:'#8a6a3a'}];
const MK=k=>MET.find(x=>x.k===k)||MET[0];
const MAIN=MET.filter(x=>x.main);
// 達成ライン（開始からの成長量）と EXP
const MILE={kg:[1,2,3,5,7,10,15,20],fat:[1,2,3,5,7,10],waist:[2,3,5,7,10,15],mus:[0.5,1,2,3,5],hip:[2,3,5,8],thigh:[1,2,3,5],arm:[1,2,3],vis:[1,2,3,5]};
const MXP=[50,80,120,180,250,300,300,300];
const r1=v=>Math.round(v*10)/10;
const fmt=(v,k)=>v==null||isNaN(v)?'—':(MK(k).st===0.5?String(r1(v)):r1(v).toFixed(1));
const sgn=d=>d>0?'＋':d<0?'−':'±';
const dstr=(d,k)=>`${sgn(r1(d))}${fmt(Math.abs(d),k)}${MK(k).u==='レベル'?'':MK(k).u}`;

// ---------- データ（端末の中の写し） ----------
const REC=m=>{m.body=m.body||[];return m.body};
const sorted=L=>L.slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.t||0)-(b.t||0));
// 同じ日に2回あれば、あとの方（トレーナーの測定を優先）
function series(L,k){const by={};sorted(L).forEach(r=>{const v=r.v&&r.v[k];if(v==null||isNaN(v))return;const o=by[r.d];if(!o||!(o.tr&&r.by==='本人'))by[r.d]={d:r.d,t:r.t,v:+v,tr:r.by!=='本人',by:r.by}});return Object.values(by).sort((a,b)=>a.d<b.d?-1:1)}
const GOAL=m=>{m.bodyGoal=m.bodyGoal||{};m.bodyGoal.g=m.bodyGoal.g||{};return m.bodyGoal};
function dirOf(k,goal,start){const g=goal&&goal[k];if(g!=null&&g!==''&&start!=null&&+g!==start)return +g<start?-1:1;return MK(k).dir}
// 1項目のまとめ（開始・最新・前回・ベスト・目標まで）
function sumK(L,k,goal){const s=series(L,k);if(!s.length)return null;const st=s[0],la=s[s.length-1],pr=s.length>1?s[s.length-2]:null,dir=dirOf(k,goal,st.v);
  const best=s.reduce((b,x)=>dir<0?(x.v<b.v?x:b):(x.v>b.v?x:b),s[0]);const g=goal&&goal[k]!=null&&goal[k]!==''?+goal[k]:null;
  const tot=la.v-st.v,good=tot*dir>0,gain=Math.abs(tot)*(good?1:-1);
  const pct=g!=null&&g!==st.v?Math.max(0,Math.min(100,Math.round((la.v-st.v)/(g-st.v)*100))):null;
  return {k,s,st,la,pr,dir,best,g,tot,gain,good,pct,reached:g!=null&&(dir<0?la.v<=g:la.v>=g),left:g!=null?Math.abs(g-la.v):null}}
const isGood=(k,d,dir)=>d*(dir||MK(k).dir)>0;

// ---------- お野菜でたとえる（へった重さ）----------
const VEQ=[['pumpkin','かぼちゃ',1.5,'個'],['cabbage','キャベツ',1.2,'玉'],['daikon','大根',1,'本'],['broccoli','ブロッコリー',0.3,'株'],['imo','さつまいも',0.3,'本'],['onion','玉ねぎ',0.2,'個'],['tomato','トマト',0.2,'個'],['carrot','にんじん',0.15,'本'],['piman','ピーマン',0.03,'個']];
function vegEq(kg,seed){if(!(kg>=0.03))return null;const ok=VEQ.filter(x=>kg/x[2]>=1&&kg/x[2]<=12);const L=ok.length?ok:[VEQ[VEQ.length-1]];const x=L[hash(seed||'')%Math.min(L.length,3)];const n=kg/x[2];return {key:x[0],name:x[1],n:n>=10?Math.round(n):Math.round(n*10)/10,u:x[3]}}
function vegHTML(kg,seed){const v=vegEq(kg,seed);if(!v)return '';const c=Math.min(10,Math.max(1,Math.floor(v.n)));
  return `<div class="bbveg"><div class="bbvegc">${Array.from({length:c},()=>`<canvas data-hero="${v.key}" width="28" height="28"></canvas>`).join('')}</div><div><b>${E(v.name)} ${v.n}${v.u}分</b>の重さが、からだから旅立ちました🎉</div></div>`}

// ---------- 十勇士の声 ----------
const HN=k=>(HEROES.find(h=>h.key===k)||HEROES[0]);
const heroOf=(m,seed)=>m.buddy&&HEROES.some(h=>h.key===m.buddy)?m.buddy:HEROES[hash(seed)%HEROES.length].key;
const OPEN={carrot:['オレ、見てたぞ！','オレがついてる！'],piman:['ボク、うれしくて盾をふりまわしちゃった！','ボクが守るから、安心して進もう！'],onion:['わたしの魔法より、あなたのがんばりのほうがすごいわ✨','わたしの魔法で、今日も元気をチャージ！'],
 cabbage:['わたし、うれしくて葉っぱがふるえちゃう💚','あなたのペースで大丈夫。わたしはいつもそばにいるよ。'],daikon:['ぼくの矢みたいに、まっすぐ結果が出たね！','ねらいはブレてないよ。ぼくが見てる！'],tomato:['あたし、真っ赤になって喜んでる🍅','あたしは、あなたの味方なんだから！'],
 pumpkin:['おいら、ホクホクがとまらないよ！','おいらみたいに、じっくりいこう！'],broccoli:['あっぱれじゃ！ わしは感動しておる！','わしが見ておる。焦らずともよいのじゃ。'],shoga:['お見事でござる！ 拙者、感服つかまつった！','忍びの道は一日にしてならず、でござる。'],imo:['おら、うれしくて土から飛び出しそうだっぺ！','おらがそばにいるっぺ。ゆっくりでいいっぺよ。']};
const T={
 down:['からだがちゃんと応えてくれてるね！','毎回のトレーニングが、数字になって返ってきたよ！','この調子！ 小さな一歩の積みかさねが、大きな変化になるよ！','すごい！ きみの努力、からだはぜんぶ覚えてるよ！','前回の自分に勝ったね！ 今日はいっぱい自分をほめてあげて！'],
 flat:['数字が止まって見える時期は、からだが新しい自分に慣れている「準備中」なんだよ。','体重が同じでも、脂肪がへって筋肉がふえていることもあるよ。鏡の自分も見てあげてね！','停滞期は、がんばっている人にしか来ないサインだよ。ここを越えるとまた動き出すよ！','数字は横ばいでも、続けているきみはちゃんと前に進んでる！','からだは2〜3週間おくれて変わることが多いんだ。今の積みかさねは、ちゃんと届くよ！','ゆるやかでも、やめない人がいちばん強い。いっしょに続けよう！'],
 up:['ちょっと増えた日もあるよね。水分や食事の時間だけでも1kgくらいは動くから、気にしすぎないで！','大事なのは1回の数字より「流れ」。グラフを長い目で見てみよう！','増えた日は、からだからのメッセージ。よく眠れた？お水飲めた？やさしく整えていこう！','トレーニングのあとは、筋肉が水分をためて一時的に増えることもあるよ。だいじょうぶ！','ここであきらめないきみが、いちばんカッコいい！次の測定でまた会おう！'],
 away:['そろそろ測りにおいでよ〜。ジムで待ってるよ！','しばらく測ってないね。数字を見るだけでも、からだは引きしまる気がするよ！','家で体重計に乗ったら「自分で記録」もできるよ。待ってるね！'],
 one:['はじめての記録、ありがとう！ ここがきみのスタートラインだよ！','記録をはじめた今日が、いちばん若い日。いっしょに変わっていこう！'],
 none:['からだ美人では、毎回の測定をグラフで見られるよ。トレーナーに測ってもらおう！']};
const TIPS=['💧 お水をこまめに。むくみがとれて、数字も気分もスッキリ！','😴 よく眠ると、やせるホルモンがはたらくよ。今夜は早めにおやすみ！','🥗 ごはんの最初に野菜を食べると、からだにやさしいよ。','🚶 エレベーターより階段で。小さな一歩もトレーニング！','🧘 深呼吸を5回。お腹の奥の筋肉が目をさますよ。','🍵 あたたかい飲みもので、からだの中からポカポカに。','🪞 鏡の前で胸をはってみて。姿勢がいいと、ウエストも引きしまって見えるよ！','🥦 たんぱく質と野菜をいっしょに。筋肉がよろこぶよ。','⏰ 夜おそい食事は少なめに。朝のからだが軽くなるよ。','📏 同じ時間・同じ条件で測ると、変化がよくわかるよ。','🙆 がんばりすぎた日は、ストレッチでゆるめてあげよう。','😊 笑顔は最高の美容液。今日もいっぱい笑おう！','🫚 しょうがやスパイスで、からだを温めよう。','🍠 おやつは、さつまいもやナッツがおすすめだよ。'];
const OPTS=(m,o)=>{const h=HN(o.hero);return Object.assign({hero:h.key},o)};

// ---------- EXPとお祝い（ゲストの端末で計算・1回だけ） ----------
const canAward=m=>!!m&&(!ADMIN||!!m.tr);
function evaluate(m,quiet){if(!canAward(m))return [];const L=REC(m);if(!L.length)return [];const aw=m.bodyAw=m.bodyAw||{},goal=GOAL(m).g,out=[],td=dk(now0()),cut=dk(now0()-60*D);
  const add=(key,xp,kind,text,stat)=>{if(aw[key])return;aw[key]=Date.now();out.push({key,xp,kind,text,stat:stat||'end'})};
  add('first',30,'first','はじめての測定！ からだ美人の冒険がスタート！','grit');
  [...new Set(L.map(r=>r.d))].filter(d=>d>=cut&&d<=td).forEach(d=>add('d:'+d,10,'measure',`${ls(d)}の測定ボーナス`));
  ['kg','fat','waist','mus'].forEach(k=>{const s=series(L,k);if(s.length<2)return;const dir=dirOf(k,goal,s[0].v);let best=s[0].v;
    for(let i=1;i<s.length;i++){const x=s[i];if((x.v-best)*dir>=MK(k).eps-1e-9){if(x.d>=cut)add(`best:${k}:${x.d}`,15,'best',`${MK(k).l}が自己ベスト更新！（${fmt(x.v,k)}${MK(k).u}）`,'str');best=x.v}}});
  MET.forEach(mt=>{const x=sumK(L,mt.k,goal);if(!x||x.s.length<2)return;const g=x.gain;(MILE[mt.k]||[]).forEach((th,i)=>{if(g>=th-1e-9)add(`ms:${mt.k}:${th}`,MXP[i]||300,'mile',`${mt.l} ${dstr(x.dir*th,mt.k)} 達成！`,'str')});
    if(x.g!=null&&x.reached&&x.s.length>=2&&x.st.v!==x.g)add(`goal:${mt.k}:${x.g}`,300,'goal',`${mt.l}の目標 ${fmt(x.g,mt.k)}${mt.u} に到達！！`,'str')});
  if(!out.length)return out;
  // 同じ日に何度も出ないよう、まとめて1回だけ EXP を付ける
  out.forEach(a=>{try{window.logType='none'}catch(e){}try{gain(m,a.stat,a.xp,`💗 からだ美人：${a.kind==='goal'?'目標達成！！':a.kind==='mile'?'マイルストーン達成！':a.kind==='best'?'自己ベスト更新！':a.kind==='first'?'はじめての測定':'測定のごほうび'}`)}catch(e){console.warn(e)}});
  save();
  if(!quiet){const top=['goal','mile','best','first','measure'].map(k=>out.filter(a=>a.kind===k)).find(a=>a.length);const t0=top[0],xp=out.reduce((s,a)=>s+a.xp,0),seed=t0.key+m.id;
    const hero=heroOf(m,seed),good=t0.kind!=='measure';
    const title=t0.kind==='goal'?'🏆 目標達成！！':t0.kind==='mile'?'🎉 マイルストーン達成！':t0.kind==='best'?'🌟 自己ベスト更新！':t0.kind==='first'?'💗 からだ美人スタート！':'📏 測定おつかれさま！';
    const lines=[];out.filter(a=>a.kind==='goal').forEach(a=>lines.push(a.text));
    MET.forEach(mt=>{const ms=out.filter(a=>a.kind==='mile'&&a.key.startsWith('ms:'+mt.k+':'));if(ms.length)lines.push(ms[ms.length-1].text)});
    const bs=out.filter(a=>a.kind==='best');if(bs.length===1)lines.push(bs[0].text);else if(bs.length)lines.push(`自己ベスト更新 ${bs.length}回！`);
    if(out.some(a=>a.kind==='first'))lines.push('はじめての測定！');const mc=out.filter(a=>a.kind==='measure').length;if(mc)lines.push(`測定ボーナス ${mc}回分`);
    const k0=sumK(L,'kg',goal),extra=k0&&k0.good&&k0.gain>=0.3?` はじめてから体重 ${dstr(k0.tot,'kg')}！`:'';
    const text=`${OPEN[hero]?OPEN[hero][good?0:1]:''} ${t0.kind==='measure'?pick(T.down.concat(T.flat),seed):'きみの努力が、ちゃんと形になったよ！'}${extra}`;
    addMail(m,{hero,st:title.split(' ')[0],text:`${title.replace(/^\S+ /,'')}：${lines.join('・')}。${text}`,xp});save();
    celebrate({hero,st:title.split(' ')[0],title:title.replace(/^\S+ /,''),lines,text,xp,veg:k0&&k0.good&&t0.kind!=='measure'?k0.gain:0,seed})}
  return out}
function addMail(m,o){m.bbmail=m.bbmail||[];o.t=Date.now();m.bbmail.unshift(o);if(m.bbmail.length>60)m.bbmail.length=60}

// お祝いの画面（食事ノートのお祝いと重ならないよう、順番に出す）
// 出す前にページが読みなおされても消えないよう、まだ見ていないお祝いは m.bbPend に保存しておく
let cOpen=false;
const PQ=()=>{const m=me();if(!m)return [];m.bbPend=m.bbPend||[];return m.bbPend};
function celebrate(o){const q=PQ();q.push(o);if(q.length>5)q.splice(0,q.length-5);save();setTimeout(nextCel,900)}
function nextCel(){if(cOpen||tab==='guild'&&ADMIN)return;const q=PQ();if(!q.length)return;const mc=document.getElementById('mncel');if(mc&&!mc.hidden){setTimeout(nextCel,900);return}
  const o=q[0];cOpen=true;let d=document.getElementById('bbcel');if(!d){d=document.createElement('div');d.id='bbcel';document.body.appendChild(d)}const h=HN(o.hero);
  d.innerHTML=`<div class="bbcelb ${o.cheer?'ch':''}" role="dialog" aria-label="${o.cheer?'お野菜からのエール':'お祝い'}">${o.cheer?'':'<div class="bbconf">'+Array.from({length:18},(_,i)=>`<i style="--x:${(i*37)%100}%;--d:${(i%6)*0.12}s;--c:${['#e8452c','#ffe600','#9ccc3c','#f39a1e','#9b2f5e','#7fbf2a'][i%6]}"></i>`).join('')+'</div>'}
   <div class="bbcels">${E(o.st||'🎉')}</div><div class="bbcelt">${E(o.title)}</div>${(o.lines||[]).length&&!o.cheer?`<ul class="bbcell">${o.lines.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}
   <div class="bbcelh"><canvas data-hero="${h.key}" width="64" height="64"></canvas><div class="bbcelm"><b>${E(h.name)}より</b>${E(o.text)}<small>${E((window.BTAIL||{})[h.key]||(typeof BTAIL!=='undefined'?BTAIL[h.key]:'')||'')}</small></div></div>
   ${o.cheer&&(o.lines||[]).length?`<ul class="bbcell">${o.lines.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}${o.veg?vegHTML(o.veg,o.seed):''}${o.xp?`<div class="bbcelx">+${o.xp} EXP</div>`:''}<button type="button" class="bbbig" data-celok>${o.cheer?'ありがとう！':'やったね！'}</button></div>`;
  d.hidden=false;const close=()=>{d.hidden=true;cOpen=false;const qq=PQ();if(qq[0]===o)qq.shift();save();setTimeout(nextCel,400)};d.querySelector('[data-celok]').onclick=close;d.onclick=e=>{if(e.target===d)close()}}

// 毎日のエール（はじめて開いたとき1回。成長していない日も届く）
function cheerOf(m,day){const L=REC(m),goal=GOAL(m).g,seed=day+'|'+m.id,hero=heroOf(m,seed),op=OPEN[hero]||['',''],tip=pick(TIPS,seed+'t');
  if(!L.length)return {hero,st:'📩',title:'からだ美人のおしらせ',text:`${op[1]} ${pick(T.none,seed)}`,state:'none',tip};
  const ser=['kg','waist','fat'].map(k=>sumK(L,k,goal)).filter(Boolean),main=ser[0];const lastD=sorted(L).pop().d,ago=daysBetween(lastD,day);
  let state,core;
  if(ago>=9){state='away';core=pick(T.away,seed)}
  else if(!main||main.s.length<2){state='one';core=pick(T.one,seed)}
  else{const d=main.la.v-main.pr.v,thr=main.k==='kg'?0.2:main.k==='fat'?0.3:0.5;
    if(d*main.dir>=thr){state='down';core=`前回より ${MK(main.k).l} ${dstr(d,main.k)}！ ${pick(T.down,seed)}`}
    else if(d*main.dir<=-thr){state='up';core=pick(T.up,seed)}else{state='flat';core=pick(T.flat,seed)}}
  const parts=[];ser.forEach(x=>{if(x.s.length>=2&&x.good&&Math.abs(x.tot)>=MK(x.k).eps)parts.push(`${x.l||MK(x.k).l} ${dstr(x.tot,x.k)}`)});
  const tot=parts.length?`はじめてから ${parts.join('・')}。`:'';const gl=ser.find(x=>x.g!=null&&!x.reached&&x.left!=null);
  const left=gl?`目標まで ${MK(gl.k).l} あと${fmt(gl.left,gl.k)}${MK(gl.k).u}！`:'';
  return {hero,st:state==='down'?'🌸':state==='up'?'🍀':state==='away'?'👋':'💪',title:state==='down'?'からだが変わってきたよ！':state==='up'?'今日もいっしょにがんばろう！':state==='away'?'そろそろ測りにおいで〜':'今日のエール',
    text:`${op[state==='down'?0:1]} ${core} ${tot}${left}`.replace(/\s+/g,' ').trim(),tip,state}}
function dailyCheer(m){if(!canAward(m))return;const day=dk(now0());if(m.bbDay===day)return;if(!REC(m).length)return;
  m.bbDay=day;const c=cheerOf(m,day);addMail(m,{hero:c.hero,st:c.st,text:`${c.text} ${c.tip}`});save();
  celebrate({hero:c.hero,st:c.st,title:`📩 ${HN(c.hero).name}から 今日のエール`,text:`${c.text}`,lines:[c.tip],cheer:true})}

window.KQ_BODY_ENGINE={series,sumK,evaluate,cheerOf,MET,MILE};

// ---------- クラウド（ゲスト側） ----------
const CL={t:0,busy:false};
function recFromDoc(id,x){return {id,d:x.d,t:x.t||0,v:x.v||{},by:x.by||'',memo:x.memo||'',fb:x.fb||[],c:1,uid:x.uid||'',gid:x.gid||''}}
async function pullMine(force){if(!isGuestLogin()||CL.busy)return;if(!force&&Date.now()-CL.t<120000)return;CL.busy=true;CL.t=Date.now();const m=me();
  try{if(!m||m.tr)return;const q=await FS().collection('body').where('uid','==',AUTH.user.uid).get();const L=[];q.forEach(d=>L.push(recFromDoc(d.id,d.data())));
    const pend=REC(m).filter(r=>!r.c);m.body=L.concat(pend);for(const r of pend)await pushOne(m,r);
    try{const g=await FS().collection('bodyGoal').doc(AUTH.user.uid).get();if(g.exists){const x=g.data();if((x.t||0)>(GOAL(m).t||0))m.bodyGoal={h:x.h||'',g:x.g||{},by:x.by||'',t:x.t}}}catch(e){}
    save();claimFb(m);evaluate(m);dailyCheer(m);if(tab==='body')draw();else badge()}catch(e){console.warn('body pull',e)}finally{CL.busy=false}}
async function pushOne(m,r){if(!isGuestLogin())return;try{await FS().collection('body').doc(r.id).set({uid:AUTH.user.uid,gid:'',gname:m.name||'',d:r.d,t:r.t,v:r.v,by:'本人',byUid:AUTH.user.uid,memo:r.memo||'',fb:r.fb||[]});r.c=1;if(window.kqLineEvent)kqLineEvent('body/'+r.id)}catch(e){console.warn('body push',e)}}
async function pushGoal(m){if(!isGuestLogin())return;const g=GOAL(m);try{await FS().collection('bodyGoal').doc(AUTH.user.uid).set({h:g.h||'',g:g.g||{},by:'本人',t:g.t||Date.now(),uid:AUTH.user.uid})}catch(e){console.warn('bodyGoal',e)}}
// トレーナーからのスタンプ・プレゼントを受けとる
const GIFTS=[['exp30','🎁 +30 EXP'],['exp50','🎁 +50 EXP'],['card','🃏 お野菜カード']];
const STAMPS=[['🌸','花マル'],['👏','すごい'],['💪','ナイス'],['🌟','キラキラ'],['🥦','お野菜パワー'],['💗','美人']];
// 2026-12-04 MITSUさん⑤「何の野菜が届いたか分からない」：お野菜カードは野菜（30種類）から、記録のIDと送った時刻で決める（kqrules.js vegCard）。
// ゲストにもトレーナーにも同じ名前が見える。届いた時はゲストの画面に「🃏 ○○トレーナーから『にんじん』の野菜カードが届きました！」
const VEGS=()=>Object.keys(FOODS).filter(k=>{try{return FSUB(k)==='veg'}catch(e){return false}});
function cardOf(r,f){if(!f||f.k!=='gift'||f.v!=='card')return null;const k=window.kqR?kqR.vegCard(r.id,f.t,VEGS()):null;return k&&FOODS[k]?k:null}
const giftName=(r,f)=>{const k=cardOf(r,f);return k?`🃏「${FOODS[k].name}」の野菜カード`:(GIFTS.find(x=>x[0]===f.v)||['',''])[1]};
function claimFb(m){if(!canAward(m))return;m.bbGot=m.bbGot||{};let n=0;const cards=[];REC(m).forEach(r=>(r.fb||[]).forEach(f=>{const key=r.id+':'+f.t;if(m.bbGot[key])return;m.bbGot[key]=1;n++;
  if(f.k==='stamp'){try{gain(m,'grit',5,`💗 からだ美人：${f.from}トレーナーから「${f.v}」スタンプ`,{by:f.from})}catch(e){}}
  else if(f.k==='gift'){if(f.v==='card'){const ck=cardOf(r,f);if(ck){f.card=ck;try{giveFood(m,ck)}catch(e){}try{gain(m,'grit',5,`🎁 ${f.from}トレーナーから、からだ美人に「${FOODS[ck].name}」の野菜カード`,{by:f.from})}catch(e){}cards.push([f.from,ck])}}
    else{const xp=f.v==='exp50'?50:30;try{gain(m,'grit',xp,`🎁 ${f.from}トレーナーから、からだ美人にプレゼント +${xp}EXP`,{by:f.from})}catch(e){}}}}));if(n)save();
  // ほかのお知らせ（#ov）が出ている時は、閉じてから出す（上書きして見のがさないように）
  if(cards.length){let n2=0;const show=()=>{const o=document.getElementById('ov'),c=document.getElementById('bbcel');/* ほかのお祝い（#ov・からだ美人のお祝い #bbcel）を閉じてから出す */if((o&&!o.hidden||c&&!c.hidden)&&n2++<90)return setTimeout(show,1000);try{overlay('🃏 野菜カードが届きました！',(()=>{/* トレーナーごとに1文にまとめる（何まいでも読みやすく） */const by={};cards.forEach(([fr,k])=>{(by[fr]=by[fr]||[]).push(`「${FOODS[k].name}」`)});return Object.keys(by).map(fr=>`${fr}トレーナーから${by[fr].join('')}の野菜カードが届きました！`).join(' ')+` 図鑑に入りました（+${cards.length*5} EXP）`})())}catch(e){try{toast(`🃏「${FOODS[cards[0][1]].name}」の野菜カードが届きました！`)}catch(e2){}}};setTimeout(show,600)}return n}
const unseenFb=m=>{const s=m.bbSeen||0;return REC(m).reduce((n,r)=>n+(r.fb||[]).filter(f=>f.t>s).length+(r.by&&r.by!=='本人'&&(r.t||0)>s&&r.c?1:0),0)};

// ---------- グラフ（SVG） ----------
function chartSVG(s,k,o){o=o||{};const W=o.w||340,H=o.h||180,P={l:34,r:12,t:16,b:24};if(!s.length)return '';const mt=MK(k),col=mt.col;
  const t0=dOf(s[0].d).getTime(),t1=Math.max(dOf(s[s.length-1].d).getTime(),t0+D);const vs=s.map(x=>x.v).concat(o.goal!=null?[o.goal]:[]);
  let lo=Math.min(...vs),hi=Math.max(...vs);const pad=Math.max((hi-lo)*0.15,mt.u==='%'?0.5:mt.u==='cm'?0.5:0.4);lo-=pad;hi+=pad;
  const X=d=>P.l+(dOf(d).getTime()-t0)/(t1-t0)*(W-P.l-P.r),Y=v=>P.t+(hi-v)/(hi-lo)*(H-P.t-P.b);
  const pts=s.map(x=>[s.length===1?(W+P.l-P.r)/2:X(x.d),Y(x.v)]);const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const area=pts.length>1?`${line} L${pts[pts.length-1][0].toFixed(1)} ${H-P.b} L${pts[0][0].toFixed(1)} ${H-P.b} Z`:'';
  const ticks=[0,0.5,1].map(f=>lo+(hi-lo)*f);const gid='bbg'+k+(o.id||'');
  const xl=[s[0],s[Math.floor((s.length-1)/2)],s[s.length-1]].filter((x,i,a)=>a.findIndex(y=>y.d===x.d)===i);
  const best=s.reduce((b,x)=>(x.v-b.v)*(o.dir||mt.dir)>0?x:b,s[0]);
  return `<svg class="bbsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(mt.l)}のグラフ"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
   ${ticks.map(v=>`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#e6eecb"/><text x="${P.l-4}" y="${(Y(v)+3).toFixed(1)}" text-anchor="end" font-size="9" fill="#7a8460">${fmt(v,k)}</text>`).join('')}
   ${o.goal!=null?`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(o.goal).toFixed(1)}" y2="${Y(o.goal).toFixed(1)}" stroke="#4f7d2a" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${W-P.r}" y="${(Y(o.goal)-4).toFixed(1)}" text-anchor="end" font-size="10" font-weight="900" fill="#4f7d2a">🎯 目標 ${fmt(o.goal,k)}</text>`:''}
   ${area?`<path d="${area}" fill="url(#${gid})"/>`:''}<path d="${line}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
   ${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===pts.length-1?4.5:3}" fill="${s[i].tr===false?'#fff':col}" stroke="${col}" stroke-width="1.6"/>`).join('')}
   ${s.length>1&&best!==s[s.length-1]?`<text x="${X(best.d).toFixed(1)}" y="${(Y(best.v)-8).toFixed(1)}" text-anchor="middle" font-size="9" fill="${col}">⭐${fmt(best.v,k)}</text>`:''}
   <text x="${(pts[pts.length-1][0]-(pts.length>1?7:0)).toFixed(1)}" y="${(pts[pts.length-1][1]-11).toFixed(1)}" text-anchor="${pts.length>1?'end':'middle'}" font-size="12" font-weight="900" fill="${col}">${fmt(s[s.length-1].v,k)}${mt.u==='レベル'?'':mt.u}</text>
   ${xl.map(x=>`<text x="${(s.length===1?(W+P.l-P.r)/2:X(x.d)).toFixed(1)}" y="${H-8}" text-anchor="middle" font-size="9.5" fill="#7a8460">${ls(x.d)}</text>`).join('')}</svg>`}

// ---------- 画面のパーツ（ゲストもトレーナーも使う） ----------
// L=記録 goal={h,g} o={me:ゲスト本人, rng, mk}
function heroCard(L,goal,o){const g=goal.g||{};const rows=MAIN.map(mt=>sumK(L,mt.k,g)).filter(Boolean);const all=sorted(L);
  if(!all.length)return `<div class="bbc bbhero"><div class="bbh">💗 はじめてから</div><div class="bbnote">${o.me?'まだ記録がありません。ジムでトレーナーに測ってもらうと、ここにビフォーアフターが出ます。家で測ったときは下の「✏ 自分で記録する」からどうぞ。':'まだ記録がありません。下のフォームから入力してください。'}</div></div>`;
  const first=all[0].d,last=all[all.length-1].d,span=daysBetween(first,last),kg=rows.find(x=>x.k==='kg');
  const bmi=goal.h&&kg?r1(kg.la.v/Math.pow(goal.h/100,2)):null;
  return `<div class="bbc bbhero"><div class="bbh">💗 はじめてから <small>${lsy(first)} → ${lsy(last)}（${span}日・${new Set(all.map(r=>r.d)).size}回測定）</small></div>
   <div class="bbbig3">${rows.map(x=>{const mt=MK(x.k),gd=x.s.length>1&&x.good&&Math.abs(x.tot)>=0.05;return `<div class="${gd?'good':x.s.length>1&&Math.abs(x.tot)>=0.05?'bad':''}"><span>${mt.ic} ${mt.l}</span><b>${x.s.length>1?dstr(x.tot,x.k):'スタート'}</b><small>${fmt(x.st.v,x.k)} → <b>${fmt(x.la.v,x.k)}</b>${mt.u==='レベル'?'':mt.u}</small>${x.g!=null?`<div class="bbbar"><i style="width:${x.pct||0}%"></i></div><small class="bbgl">${x.reached?'🏆 目標達成！':`🎯 ${fmt(x.g,x.k)}${mt.u}まで あと${fmt(x.left,x.k)}`}</small>`:''}</div>`}).join('')}</div>
   ${kg&&kg.good&&kg.gain>=0.1?vegHTML(kg.gain,o.seed||''):''}
   ${bmi?`<div class="bbnote">身長 ${E(goal.h)}cm ・ BMI <b>${bmi}</b>（体重から自動計算）</div>`:''}</div>`}
function baCard(L,goal,st){const all=[...new Set(sorted(L).map(r=>r.d))];if(all.length<2)return '';const a=st.a&&all.includes(st.a)?st.a:all[0],b=st.b&&all.includes(st.b)?st.b:all[all.length-1];
  const at=d=>{const o={};sorted(L).filter(r=>r.d===d).forEach(r=>Object.assign(o,r.v||{}));return o};const A=at(a),B=at(b),g=goal.g||{};
  const opt=(sel,nm)=>`<select class="bbin" data-ba="${nm}">${all.map(d=>`<option value="${d}" ${d===sel?'selected':''}>${lsy(d)}</option>`).join('')}</select>`;
  const rows=MET.filter(mt=>A[mt.k]!=null||B[mt.k]!=null);
  return `<div class="bbc"><div class="bbh">🔁 ビフォー・アフター <small>${daysBetween(a,b)}日間</small></div><div class="bbba"><div class="bf"><em>BEFORE</em>${opt(a,'a')}</div><div class="af"><em>AFTER</em>${opt(b,'b')}</div></div>
   <table class="bbbat"><tbody>${rows.map(mt=>{const x=A[mt.k],y=B[mt.k],d=x!=null&&y!=null?y-x:null,dir=dirOf(mt.k,g,x);return `<tr><th>${mt.ic} ${mt.l}</th><td>${fmt(x,mt.k)}</td><td class="ar">→</td><td><b>${fmt(y,mt.k)}</b><small>${mt.u==='レベル'?'':mt.u}</small></td><td class="${d==null||Math.abs(d)<0.05?'':isGood(mt.k,d,dir)?'good':'bad'}">${d==null?'':Math.abs(d)<0.05?'±0':dstr(d,mt.k)}</td></tr>`}).join('')}</tbody></table></div>`}
const RNG=[['1m','1か月',31],['3m','3か月',92],['6m','半年',183],['all','ぜんぶ',99999]];
function graphCard(L,goal,st,id){const have=MET.filter(mt=>series(L,mt.k).length);if(!have.length)return '';const k=have.some(x=>x.k===st.k)?st.k:have[0].k,rg=RNG.find(x=>x[0]===st.r)||RNG[3];
  const cut=dk(now0()-rg[2]*D);let s=series(L,k);const sf=s.filter(x=>x.d>=cut);s=sf.length?sf:s.slice(-1);const g=(goal.g||{})[k],x=sumK(L,k,goal.g||{});
  const wk=(()=>{const a=series(L,k);if(a.length<2)return '';const la=a[a.length-1],ref=a.filter(y=>daysBetween(y.d,la.d)>=6).pop();if(!ref)return '';const d=la.v-ref.v;return `<span class="${Math.abs(d)<0.05?'':isGood(k,d,x.dir)?'good':'bad'}">${daysBetween(ref.d,la.d)}日前より ${Math.abs(d)<0.05?'±0':dstr(d,k)}</span>`})();
  return `<div class="bbc" data-gid="${id||'g'}"><div class="bbh">📈 グラフ ${wk?`<small class="bbwk">${wk}</small>`:''}</div>
   <div class="bbchips">${have.map(mt=>`<button type="button" data-gk="${mt.k}" class="${mt.k===k?'on':''}" style="--c:${mt.col}">${mt.ic} ${mt.l}</button>`).join('')}</div>
   ${chartSVG(s,k,{goal:g!=null&&g!==''?+g:null,dir:x&&x.dir,id})}
   <div class="bbchips sm">${RNG.map(r=>`<button type="button" data-gr="${r[0]}" class="${r[0]===rg[0]?'on':''}">${r[1]}</button>`).join('')}</div>
   <div class="bbnote">● トレーナーが測った数字　○ 自分で記録した数字${g!=null&&g!==''?'　┅ 目標':''}</div></div>`}
function tableCard(L,o){const all=sorted(L).reverse();if(!all.length)return '';const lim=o.full?all.length:Math.min(all.length,o.n||10);const cols=MET.filter(mt=>all.some(r=>r.v&&r.v[mt.k]!=null));
  const prevOf=(r,k)=>{const s=sorted(L).filter(x=>x.d<r.d||(x.d===r.d&&(x.t||0)<(r.t||0))).reverse().find(x=>x.v&&x.v[k]!=null);return s?s.v[k]:null};
  return `<div class="bbc"><div class="bbh">📋 記録の表 <small>${all.length}件</small></div><div class="bbtw"><table class="bbt"><thead><tr><th>日付</th>${cols.map(mt=>`<th>${mt.ic}<br>${mt.l}<small>${mt.u==='レベル'?'':mt.u}</small></th>`).join('')}<th>測った人</th></tr></thead><tbody>
   ${all.slice(0,lim).map(r=>`<tr data-rid="${E(r.id)}"><td class="dt">${ls(r.d)}<small>${WD[dOf(r.d).getDay()]}</small></td>${cols.map(mt=>{const v=r.v&&r.v[mt.k];if(v==null)return '<td class="na">—</td>';const p=prevOf(r,mt.k),d=p==null?null:v-p;return `<td><b>${fmt(v,mt.k)}</b>${d!=null&&Math.abs(d)>=0.05?`<small class="${isGood(mt.k,d)?'good':'bad'}">${d<0?'▼':'▲'}${fmt(Math.abs(d),mt.k)}</small>`:''}</td>`}).join('')}
    <td class="by">${r.by==='本人'?'🏠 自分':`👔 ${E(r.by)}`}${(r.fb||[]).length?`<br>${r.fb.map(f=>f.k==='stamp'?E(f.v):f.k==='gift'?(cardOf(r,f)?'🃏'+E(FOODS[cardOf(r,f)].name):'🎁'):'💬').join('')}`:''}</td></tr>`).join('')}</tbody></table></div>
   ${!o.full&&all.length>lim?`<button type="button" class="bbadd" data-tfull>ぜんぶ見る（${all.length}件）</button>`:''}
   ${o.fbList?fbListHTML(all,o):''}</div>`}
function fbListHTML(all,o){const L=[];all.forEach(r=>{(r.fb||[]).forEach(f=>L.push({r,f}));if(r.memo)L.push({r,f:{k:'memo',text:r.memo,from:r.by,t:r.t}})});if(!L.length)return '';L.sort((a,b)=>b.f.t-a.f.t);const seen=o.seen||0;
  return `<div class="bbfbl"><div class="bbsub">💬 トレーナーからのことば</div>${L.slice(0,12).map(({r,f})=>`<div class="bbfbi">${f.t>seen&&o.me?'<i class="bbnew">NEW</i>':''}<b>${f.k==='stamp'?`<span class="bbst">${E(f.v)}</span> ${E((STAMPS.find(x=>x[0]===f.v)||['',''])[1])}スタンプ`:f.k==='gift'?`🎁 ${E(giftName(r,f))}`:f.k==='memo'?'📝 メモ':'💬'}</b>${f.text?` 「${E(f.text)}」`:''}<small>${f.from==='本人'?'自分':E(f.from)+(f.k==='memo'?'':'トレーナー')}・${ls(r.d)}の記録</small></div>`).join('')}</div>`}
function badgeCard(L,goal){const g=goal.g||{};const rows=MET.map(mt=>{const x=sumK(L,mt.k,g);if(!x||x.s.length<2)return null;const th=MILE[mt.k]||[];const got=th.filter(t=>x.gain>=t-1e-9),nx=th.find(t=>x.gain<t-1e-9);
  return `<div class="bbbd"><span>${mt.ic} ${mt.l}</span><div class="bbbdl">${th.map(t=>`<i class="${x.gain>=t-1e-9?'on':''}" title="${dstr(x.dir*t,mt.k)}">${dstr(x.dir*t,mt.k).replace(mt.u,'')}</i>`).join('')}</div>${nx?`<small>次の🏅まで あと${fmt(nx-Math.max(0,x.gain),mt.k)}${mt.u==='レベル'?'':mt.u}</small>`:'<small>🏆 ぜんぶ達成！</small>'}</div>`}).filter(Boolean);
  if(!rows.length)return '';return `<div class="bbc"><div class="bbh">🏅 達成バッジ <small>はじめてからの変化</small></div>${rows.join('')}<div class="bbnote">バッジを取ると +50〜300 EXP。自己ベスト更新 +15、測った日 +10、目標達成 +300 EXP！</div></div>`}
function goalForm(goal,pfx){const g=goal.g||{};return `<div class="bbgf" data-gf="${pfx}"><label class="bblab">身長（BMIの計算用）<input class="bbin" data-gh type="number" step="0.1" inputmode="decimal" value="${E(goal.h||'')}" placeholder="例：158"></label>
   <div class="bbgrid">${MET.map(mt=>`<label class="bblab">${mt.ic} ${mt.l}の目標<span class="bbu"><input class="bbin" data-gk2="${mt.k}" type="number" step="${mt.st}" inputmode="decimal" value="${E(g[mt.k]!=null?g[mt.k]:'')}" placeholder="なし"><em>${mt.u}</em></span></label>`).join('')}</div></div>`}
function readGoal(root){const o={h:'',g:{}};const h=parseFloat((root.querySelector('[data-gh]')||{}).value);if(h>=100&&h<=230)o.h=r1(h);root.querySelectorAll('[data-gk2]').forEach(i=>{const v=parseFloat(i.value),mt=MK(i.dataset.gk2);if(!isNaN(v)&&v>=mt.min&&v<=mt.max)o.g[mt.k]=r1(v)});return o}
// 入力フォーム（トレーナー・ゲスト共通）。prev=前回の値
function entryForm(prev,o){const more=o.more,cols=MET.filter(mt=>mt.main||more);
  return `<div class="bbef"><label class="bblab">測った日<input class="bbin" type="date" data-ed value="${o.d||dk(now0())}" max="${dk(now0())}"></label>
   <div class="bbgrid">${cols.map(mt=>`<label class="bblab bbinp">${mt.ic} ${mt.l}<span class="bbu"><input class="bbin" data-ek="${mt.k}" type="number" step="${mt.st}" min="${mt.min}" max="${mt.max}" inputmode="decimal" placeholder="${prev[mt.k]!=null?fmt(prev[mt.k],mt.k):''}"><em>${mt.u}</em></span><small data-ed2="${mt.k}">${prev[mt.k]!=null?`前回 ${fmt(prev[mt.k],mt.k)}`:'はじめて'}</small></label>`).join('')}</div>
   <button type="button" class="bblink" data-emore>${more?'− 項目を少なくする':'＋ 筋肉量・ヒップ・太もも・二の腕・内臓脂肪も入れる'}</button>
   <label class="bblab">メモ（任意）<input class="bbin" data-em maxlength="200" placeholder="${o.me?'例：朝いちばん・家の体重計':'例：トレーニング前に測定'}"></label></div>`}
function readEntry(root){const v={};let bad='';root.querySelectorAll('[data-ek]').forEach(i=>{if(i.value==='')return;const n=parseFloat(i.value),mt=MK(i.dataset.ek);if(isNaN(n)||n<mt.min||n>mt.max){bad=mt.l;return}v[mt.k]=r1(n)});
  return {d:(root.querySelector('[data-ed]')||{}).value||dk(now0()),v,memo:((root.querySelector('[data-em]')||{}).value||'').trim().slice(0,200),bad}}
function bindEntryLive(root,prev){root.querySelectorAll('[data-ek]').forEach(i=>i.oninput=()=>{const k=i.dataset.ek,sm=root.querySelector(`[data-ed2="${k}"]`),p=prev[k];if(!sm)return;const n=parseFloat(i.value);
  if(isNaN(n)||p==null){sm.textContent=p!=null?`前回 ${fmt(p,k)}`:'はじめて';sm.className='';return}const d=n-p;sm.textContent=`前回 ${fmt(p,k)} → ${Math.abs(d)<0.05?'±0':dstr(d,k)}`;sm.className=Math.abs(d)<0.05?'':isGood(k,d)?'good':'bad'})}
const lastVals=L=>{const o={};sorted(L).forEach(r=>Object.assign(o,r.v||{}));return o};
function mailCard(m){const L=(m.bbmail||[]).slice(0,10);if(!L.length)return '';return `<div class="bbc"><div class="bbh">📬 十勇士からのお便り <small>毎日とどくよ</small></div>${L.map(x=>{const h=HN(x.hero),d=new Date(x.t);return `<div class="bbmsg"><canvas data-hero="${h.key}" width="40" height="40"></canvas><div><b>${E(x.st||'')} ${E(h.name)}</b> <small>${d.getMonth()+1}/${d.getDate()}${x.xp?' ・ +'+x.xp+'EXP':''}</small><br>${E(x.text)}</div></div>`}).join('')}</div>`}

// ---------- ゲストの画面（タブ 'body'、URL /body） ----------
const VS={ba:{},g:{k:'kg',r:'3m'},full:false,more:false,ged:false};
function importMeal(m){// 💖 カロリー美人（食事セラピー）で記録した体重もグラフに入れる
  const md=m.mday||{};m.bbMk=m.bbMk||{};let n=0;Object.keys(md).forEach(d=>{const kg=md[d]&&md[d].kg;if(!kg||m.bbMk[d])return;m.bbMk[d]=1;if(REC(m).some(r=>r.d===d&&r.v&&r.v.kg!=null))return;
    const r={id:'mk_'+(isGuestLogin()?AUTH.user.uid:'l')+'_'+d,d,t:dOf(d).getTime(),v:{kg:+kg},by:'本人',memo:'💖 カロリー美人で記録',fb:[]};REC(m).push(r);n++;if(isGuestLogin())pushOne(m,r)});if(n)save()}
function cheerCard(m){const c=cheerOf(m,dk(now0())),h=HN(c.hero);return `<div class="bbc bbcheer"><canvas data-hero="${h.key}" width="48" height="48"></canvas><div><div class="bbsub">📩 ${E(h.name)}から 今日のエール</div><p>${E(c.text)}</p><small>${E(c.tip)}</small></div></div>`}
function myAddCard(m){const L=REC(m),prev=lastVals(L),own=sorted(L).filter(r=>r.by==='本人').reverse().slice(0,5);
  return `<details class="bbc bbdet" ${VS.add?'open':''} data-addd><summary class="bbh">✏ 自分で記録する <small>家で測ったとき</small></summary>${entryForm(prev,{more:VS.more,me:1})}<button type="button" class="bbbig" data-msave>記録する</button>
   ${own.length?`<div class="bbsub">自分で記録した分</div>${own.map(r=>`<div class="bbown"><span>${lsy(r.d)} ${MET.filter(mt=>r.v[mt.k]!=null).map(mt=>`${mt.l}${fmt(r.v[mt.k],mt.k)}`).join('・')}</span><button type="button" class="bbx" data-mdel="${E(r.id)}" aria-label="消す">✕</button></div>`).join('')}`:''}
   <div class="bbnote">ジムで測る数字がいちばん正確です。家で測るときは、同じ時間（朝起きてトイレのあと など）に測ると変化がよくわかります。</div></details>`}
function myGoalCard(m){const g=GOAL(m),set=MET.filter(mt=>g.g[mt.k]!=null);
  return `<div class="bbc"><div class="bbh">🎯 目標 <small>${g.by?`${g.by==='本人'?'自分で':E(g.by)+'トレーナーと'}決めた目標`:'トレーナーと一緒に決めよう'}</small></div>
   ${set.length?`<div class="bbgset">${set.map(mt=>`<span>${mt.ic} ${mt.l} <b>${fmt(g.g[mt.k],mt.k)}</b>${mt.u==='レベル'?'':mt.u}</span>`).join('')}</div>`:'<div class="bbnote">目標を決めると、グラフに目標の線が出て「あと○kg」がわかります。目標に届くと +300 EXP！</div>'}
   ${VS.ged?`${goalForm(g,'me')}<button type="button" class="bbbig g" data-gsave>目標を保存</button>`:`<button type="button" class="bbadd" data-gedit>${set.length?'目標・身長を変える':'🎯 目標・身長を決める'}</button>`}</div>`}
function draw(){const v=document.getElementById('view');if(!v)return;const m=me();if(!m)return;document.querySelectorAll('#entrow .on,#tabs2 .on,#tabs .on').forEach(b=>b.classList.remove('on'));
  importMeal(m);const L=REC(m),goal=GOAL(m);if(!VS.in){VS.in=1;VS.seen0=m.bbSeen||0;m.bbSeen=Date.now();save()}
  v.innerHTML=`<button type="button" class="subback" data-bbout>‹ もどる</button><div class="bb"><h2>💗 からだ美人<small>体の測定記録・${E(m.name)}</small></h2>
   ${cheerCard(m)}${heroCard(L,goal,{me:1,seed:m.id})}${graphCard(L,goal,VS.g,'me')}${baCard(L,goal,VS.ba)}${tableCard(L,{me:1,full:VS.full,fbList:1,seen:VS.seen0||0})}${badgeCard(L,goal)}
   ${myAddCard(m)}${myGoalCard(m)}${mailCard(m)}
   <div class="bbnote">🔒 この記録は、あなたと333GYMのトレーナーだけが見られます。ほかのゲストには見えません（番付やキタ酒場にも数字は出ません）。</div></div>`;
  bindCommon(v,()=>draw(),VS);
  v.querySelector('[data-bbout]').onclick=()=>{VS.in=0;tab=(window.KQ_SUB&&KQ_SUB.last())||'hero';render();window.scrollTo(0,0)};
  const ad=v.querySelector('[data-addd]');if(ad){ad.ontoggle=()=>{VS.add=ad.open};bindEntryLive(ad,lastVals(L));const mo=ad.querySelector('[data-emore]');if(mo)mo.onclick=()=>{VS.more=!VS.more;VS.add=true;draw()}}
  const ms=v.querySelector('[data-msave]');if(ms)ms.onclick=()=>{const e=readEntry(ad);if(e.bad){say(`${e.bad}の数字を確かめてください`);return}if(!Object.keys(e.v).length){say('数字を1つ以上入れてください');return}
    const r={id:'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),d:e.d,t:Date.now(),v:e.v,by:'本人',memo:e.memo,fb:[]};REC(m).push(r);save();pushOne(m,r).then(()=>save());VS.add=false;
    const pv=lastVals(L.filter(x=>x!==r&&(x.d<r.d||x.d===r.d))),k=['kg','waist','fat'].find(k=>e.v[k]!=null&&pv[k]!=null);say(k?`記録しました（${MK(k).l} ${dstr(e.v[k]-pv[k],k)}）`:'記録しました');
    evaluate(m);draw()};
  v.querySelectorAll('[data-mdel]').forEach(b=>b.onclick=async()=>{if(!confirm('この記録を消しますか？'))return;const id=b.dataset.mdel;m.body=REC(m).filter(r=>r.id!==id);save();if(isGuestLogin())try{await FS().collection('body').doc(id).delete()}catch(e){console.warn(e)}draw()});
  const ge=v.querySelector('[data-gedit]');if(ge)ge.onclick=()=>{VS.ged=true;draw()};
  const gs=v.querySelector('[data-gsave]');if(gs)gs.onclick=()=>{const o=readGoal(v.querySelector('[data-gf="me"]'));m.bodyGoal={h:o.h,g:o.g,by:'本人',t:Date.now()};save();pushGoal(m);VS.ged=false;say('目標を保存しました');evaluate(m);draw()};
  pullMine()}
// グラフ・ビフォーアフター・表の操作（ゲスト・トレーナー共通）
function bindCommon(root,redraw,st){root.querySelectorAll('[data-gk]').forEach(b=>b.onclick=()=>{st.g.k=b.dataset.gk;redraw()});root.querySelectorAll('[data-gr]').forEach(b=>b.onclick=()=>{st.g.r=b.dataset.gr;redraw()});
  root.querySelectorAll('[data-ba]').forEach(s=>s.onchange=()=>{st.ba[s.dataset.ba]=s.value;redraw()});const tf=root.querySelector('[data-tfull]');if(tf)tf.onclick=()=>{st.full=true;redraw()}}

// ---------- 入口（冒険者・マイページ・記録） ----------
function entryBtn(m){const L=REC(m),x=sumK(L,'kg',GOAL(m).g),n=unseenFb(m);
  const sub=!L.length?'毎回の測定をグラフに ・ 成長したらEXP':x&&x.s.length>1&&x.good&&Math.abs(x.tot)>=0.1?`はじめてから 体重 ${dstr(x.tot,'kg')} ・ ${new Set(L.map(r=>r.d)).size}回測定`:`${new Set(L.map(r=>r.d)).size}回測定 ・ 最後 ${ls(sorted(L).pop().d)}`;
  return `<button type="button" class="bbentry" data-bbgo><span class="ic">💗</span><span><b>からだ美人</b><small>${n?`<i class="bbnew">新着${n}</i> `:''}⚖ 体重・体脂肪・ウエスト ・ ${E(sub)}</small></span><i class="ar">›</i></button>`}
function placeEntry(){if(tab==='body')return;const m=me();if(!m)return;const v=document.getElementById('view');if(!v||v.querySelector('[data-bbgo]'))return;if(ADMIN&&!m.tr)return;
  const w=document.createElement('div');w.innerHTML=entryBtn(m);const b=w.firstElementChild;
  if(tab==='hero'){const at=v.querySelector('[data-mngo]')||document.getElementById('bmsg')||v.querySelector('.scene');if(!at)return;(at.matches('[data-mngo]')?at.parentElement:at).after(b)}
  else if(tab==='mypage'){const at=v.querySelector('[data-mngo]');if(at)at.parentElement.after(b);else v.insertBefore(b,v.children[1]||null)}
  else return;b.onclick=()=>go()}
function badge(){document.querySelectorAll('[data-bbgo]').forEach(b=>{const m=me();if(!m)return;const n=unseenFb(m),s=b.querySelector('small');if(!s)return;const i=s.querySelector('.bbnew');if(n&&!i)s.insertAdjacentHTML('afterbegin',`<i class="bbnew">新着${n}</i> `);else if(!n&&i)i.remove()})}
function go(){VS.in=0;tab='body';render();window.scrollTo(0,0)}
window.KQ_BODY={open:go};

// ---------- 管理ページ：測定の入力（トレーナー） ----------
// ゲストの一覧：ログイン中 = アプリ登録ゲスト（roles）＋担当ゲスト名簿（guests）を名前でまとめる ／ お試し = この端末の会員
const AD={hs:null,docs:null,goals:{},t:0,busy:false,err:'',sel:'',q:'',more:(()=>{try{return localStorage.getItem('kq-bbmore')==='1'}catch(e){return false}})(),ok:null,tab:'in',st:{ba:{},g:{k:'kg',r:'3m'},full:false},rsel:'',ged:false};
const cloud=()=>isTr();
async function adLoad(force){if(AD.busy)return;if(!cloud()){AD.hs=S.members.filter(m=>!m.tr&&!m.left).map(m=>({key:'l:'+m.id,name:m.name,coach:(()=>{try{return coachOf(m)}catch(e){return ''}})(),local:m}));AD.docs=null;return}
  if(!force&&AD.docs&&Date.now()-AD.t<120000)return;AD.busy=true;AD.err='';
  try{const db=FS();const [rs,gs,bs,gl]=await Promise.all([kqRoles().catch(()=>null),kqCol('guests').catch(()=>null),db.collection('body').get(),db.collection('bodyGoal').get().catch(()=>null)]);
    const H=[],byN={};if(rs)rs.forEach(d=>{const x=d.data();if(x.role==='member'&&!d.id.startsWith('g_')){const h={key:'u:'+d.id,uid:d.id,name:x.name||x.email||'（名前なし）',coach:x.coach||''};H.push(h);byN[nz(h.name)]=h}});
    if(gs)gs.forEach(d=>{const x=d.data(),h=byN[nz(x.name)];if(h){h.rid=d.id;if(x.coach)h.coach=x.coach;return}const g={key:'r:'+d.id,rid:d.id,name:x.name||'（名前なし）',coach:x.coach||''};H.push(g);byN[nz(g.name)]=g});
    const docs=[];bs.forEach(d=>docs.push(Object.assign(recFromDoc(d.id,d.data()),{gname:d.data().gname||''})));
    docs.forEach(r=>{if(H.some(h=>(h.uid&&r.uid===h.uid)||(h.rid&&r.gid===h.rid)))return;const k=r.uid?'u:'+r.uid:'r:'+r.gid;if(!H.some(h=>h.key===k))H.push({key:k,uid:r.uid||'',rid:r.gid||'',name:r.gname||'（名前なし）',coach:''})});
    AD.goals={};if(gl)gl.forEach(d=>AD.goals[d.id]=d.data());
    AD.hs=H.sort((a,b)=>a.name.localeCompare(b.name,'ja'));AD.docs=docs;AD.t=Date.now();link()}catch(e){console.warn('body load',e);AD.err=e.code||e.message||'err';AD.docs=AD.docs||[];AD.hs=AD.hs||[]}finally{AD.busy=false}}
// 名簿だけで入力していたゲストが、アプリに登録したら本人のアカウントにつなぐ（ゲストが自分の記録を見られるように）
function link(){const db=FS();AD.hs.forEach(h=>{if(!h.uid||!h.rid)return;AD.docs.filter(r=>r.gid===h.rid&&!r.uid).forEach(r=>{r.uid=h.uid;db.collection('body').doc(r.id).update({uid:h.uid}).catch(e=>console.warn('link',e))});
  const rg=AD.goals['r_'+h.rid];if(rg&&!AD.goals[h.uid]){const o=Object.assign({},rg,{uid:h.uid});AD.goals[h.uid]=o;db.collection('bodyGoal').doc(h.uid).set(o).catch(()=>{})}})}
const hOf=key=>(AD.hs||[]).find(h=>h.key===key);
const recsOf=h=>!h?[]:h.local?REC(h.local):(AD.docs||[]).filter(r=>(h.uid&&r.uid===h.uid)||(h.rid&&r.gid===h.rid));
const goalOf=h=>{if(!h)return {g:{}};if(h.local)return GOAL(h.local);const x=(h.uid&&AD.goals[h.uid])||(h.rid&&AD.goals['r_'+h.rid])||{};return {h:x.h||'',g:x.g||{},by:x.by||'',t:x.t||0}};
async function saveRec(h,e){const r={d:e.d,t:Date.now(),v:e.v,by:trName(),memo:e.memo,fb:[]};
  if(h.local){r.id='t'+Date.now().toString(36);r.c=1;REC(h.local).push(r);save();return r}
  const o=Object.assign({uid:h.uid||'',gid:h.rid||'',gname:h.name,byUid:AUTH.user.uid},r);const ref=await FS().collection('body').add(o);const rr=Object.assign(recFromDoc(ref.id,o),{gname:h.name});AD.docs.push(rr);return rr}
async function delRec(h,r){if(h.local){h.local.body=REC(h.local).filter(x=>x.id!==r.id);save();return}await FS().collection('body').doc(r.id).delete();AD.docs=AD.docs.filter(x=>x.id!==r.id)}
async function addFb(h,r,f){f.from=trName();f.t=Date.now();if(h.local){(r.fb=r.fb||[]).push(f);save();return}
  await FS().collection('body').doc(r.id).update({fb:firebase.firestore.FieldValue.arrayUnion(f)});(r.fb=r.fb||[]).push(f)}
async function saveGoal(h,o){const x={h:o.h,g:o.g,by:trName(),t:Date.now()};if(h.local){h.local.bodyGoal=x;save();return}const id=h.uid||'r_'+h.rid;x.uid=h.uid||'';await FS().collection('bodyGoal').doc(id).set(x);AD.goals[id]=x}
const todayIn=()=>{try{const vk=ymd(new Date());return new Set(S.members.filter(m=>(m.visits||[]).includes(vk)).map(m=>nz(m.name)))}catch(e){return new Set()}};
function lastInfo(h){const L=recsOf(h);if(!L.length)return null;const la=sorted(L).pop(),kg=series(L,'kg').pop();return {d:la.d,kg:kg?kg.v:null,by:la.by,n:new Set(L.map(r=>r.d)).size}}

function pickHTML(){const q=AD.q.trim(),tin=todayIn(),td=dk(now0());const H=(AD.hs||[]).map(h=>({h,i:lastInfo(h),tin:tin.has(nz(h.name))}));
  const done=H.filter(x=>x.i&&x.i.d===td);let L=H.filter(x=>!q||nz(x.h.name).includes(nz(q)));
  L.sort((a,b)=>(b.tin-a.tin)||(((b.i||{}).d||'')>((a.i||{}).d||'')?1:((b.i||{}).d||'')<((a.i||{}).d||'')?-1:0)||a.h.name.localeCompare(b.h.name,'ja'));
  const sh=q||AD.all?L:L.slice(0,12);const me0=trName();
  return `${done.length?`<div class="bbdone"><b>📏 今日測った人 ${done.length}人</b>${done.map(x=>`<button type="button" data-hsel="${E(x.h.key)}">✅ ${E(x.h.name)}さん</button>`).join('')}</div>`:''}
   <input class="bbin" id="bbq" type="search" placeholder="🔍 名前でさがす（ひらがな・漢字）" value="${E(AD.q)}">
   <ul class="bbpl">${sh.map(({h,i,tin})=>`<li><button type="button" data-hsel="${E(h.key)}"><span><b>${E(h.name)}さん</b>${tin?'<em class="in">🚪今日入室</em>':''}${h.coach===me0?'<em class="mine">⭐担当</em>':''}<br><small>${i?`最後 ${ls(i.d)}${i.kg!=null?` ・ ${fmt(i.kg,'kg')}kg`:''} ・ ${i.n}回`:'まだ測定なし'}${h.coach?` ・ 担当 ${E(h.coach)}`:''}${h.local||h.uid?'':' ・ 📱アプリ未登録'}</small></span><i>測る ›</i></button></li>`).join('')||'<li class="bbnote">見つかりません。</li>'}</ul>
   ${!q&&L.length>12?`<button type="button" class="bbadd" data-hall>${AD.all?'少なく表示':`ぜんぶ表示（${L.length}人）`}</button>`:''}`}
function guestHTML(h){const L=recsOf(h),goal=goalOf(h),prev=lastVals(L),all=sorted(L).reverse(),rs=all.find(r=>r.id===AD.rsel)||all[0];
  return `<div class="bbgh"><button type="button" class="bblink" data-hback>‹ ほかの人</button><b>${E(h.name)}さん</b><small>${h.coach?`担当 ${E(h.coach)}`:''}${!h.local&&!h.uid?' ・ 📱アプリ未登録（登録すると本人が見られます）':''}</small></div>
   ${AD.ok&&AD.ok.key===h.key?okHTML(h):''}
   <div class="bbc bbin2"><div class="bbh">📏 今日の測定を入力</div>${entryForm(prev,{more:AD.more})}<button type="button" class="bbbig" data-tsave>💾 保存する</button></div>
   ${heroCard(L,goal,{seed:h.key})}${graphCard(L,goal,AD.st,'ad')}${baCard(L,goal,AD.st.ba)}${tableCard(L,{full:AD.st.full,n:8})}
   ${rs?`<div class="bbc"><div class="bbh">🎁 記録にスタンプ・ことば・プレゼント <small>どのトレーナーでも送れます</small></div>
     <select class="bbin" data-rsel>${all.slice(0,30).map(r=>`<option value="${E(r.id)}" ${r===rs?'selected':''}>${lsy(r.d)} ${r.by==='本人'?'（本人）':'（'+E(r.by)+'）'} ${MET.filter(mt=>r.v[mt.k]!=null).slice(0,3).map(mt=>`${mt.l}${fmt(r.v[mt.k],mt.k)}`).join('・')}</option>`).join('')}</select>
     <div class="bbstp">${STAMPS.map(s=>`<button type="button" data-stp="${s[0]}">${s[0]}<small>${s[1]}</small></button>`).join('')}</div>
     <div class="bbrow"><input class="bbin" data-cmt maxlength="200" placeholder="ひとこと（例：ウエスト順調！この調子！）"><button type="button" class="bbbig g sm" data-cmts>送る</button></div>
     <div class="bbrow">${GIFTS.map(g=>`<button type="button" class="bbadd" data-gift="${g[0]}">${g[1]}</button>`).join('')}</div>
     ${(rs.fb||[]).length?`<div class="bbfbl">${rs.fb.map(f=>`<div class="bbfbi"><b>${f.k==='stamp'?E(f.v):f.k==='gift'?'🎁 '+E(giftName(rs,f)):'💬'}</b> ${f.text?E(f.text):''}<small>${E(f.from)}・${new Date(f.t).getMonth()+1}/${new Date(f.t).getDate()}</small></div>`).join('')}</div>`:''}
     <button type="button" class="bblink del" data-rdel>🗑 この記録を消す（まちがえたとき）</button></div>`:''}
   <div class="bbc"><div class="bbh">🎯 目標と身長 <small>${goal.by?`最後に決めた人：${E(goal.by)}`:'ゲストと一緒に決めてください'}</small></div>${AD.ged?`${goalForm(goal,'ad')}<button type="button" class="bbbig g" data-tgsave>目標を保存</button>`:`<div class="bbgset">${MET.filter(mt=>goal.g[mt.k]!=null).map(mt=>`<span>${mt.ic} ${mt.l} <b>${fmt(goal.g[mt.k],mt.k)}</b>${mt.u==='レベル'?'':mt.u}</span>`).join('')||'<span>まだ目標はありません</span>'}${goal.h?`<span>身長 <b>${E(goal.h)}</b>cm</span>`:''}</div><button type="button" class="bbadd" data-tged>🎯 目標・身長を決める／変える</button>`}</div>`}
function okHTML(h){const o=AD.ok;return `<div class="bbok"><div class="bbsub">✅ ${E(lsy(o.d))} の測定を保存しました</div><div class="bbokl">${o.rows.map(x=>`<span class="${x.cls}">${MK(x.k).ic} ${MK(x.k).l} <b>${fmt(x.v,x.k)}</b>${x.d!=null?` <em>${Math.abs(x.d)<0.05?'±0':dstr(x.d,x.k)}</em>`:''}</span>`).join('')}</div>
   <div class="bbnote">${o.good?'🎉 前回より成長！ ゲストのアプリを開くと、お野菜十勇士からお祝いとEXPが届きます。':'💌 ゲストのアプリには、十勇士から毎日エールが届きます。'}${!h.local&&!h.uid?' （アプリ未登録のゲストは、登録したときに届きます）':''}</div>
   <div class="bbrow"><button type="button" class="bbbig g sm" data-next>➡ 次の人を測る</button></div></div>`}

// ---------- ジム全体の成果（トレーナー全員。名前なし資料も作れる） ----------
function boardData(){const td=dk(now0()),ms=td.slice(0,8)+'01';const out=[];(AD.hs||[]).forEach(h=>{const L=recsOf(h);if(!L.length)return;const g=goalOf(h).g;const kg=sumK(L,'kg',g),w=sumK(L,'waist',g),f=sumK(L,'fat',g);
  const mon=(()=>{const s=series(L,'kg');const a=s.filter(x=>x.d>=ms);if(!a.length)return null;const pre=s.filter(x=>x.d<ms).pop()||a[0];return a[a.length-1].v-pre.v})();
  out.push({h,kg,w,f,mon,n:new Set(L.map(r=>r.d)).size,first:sorted(L)[0].d,last:sorted(L).pop().d})});return out}
function boardHTML(){const B=boardData();if(!B.length)return '<div class="bbnote">まだ測定の記録がありません。</div>';
  const loss=B.filter(x=>x.kg&&x.kg.s.length>1&&x.kg.dir<0),down=loss.filter(x=>x.kg.tot<=-0.1),totKg=down.reduce((s,x)=>s-x.kg.tot,0);
  const wl=B.filter(x=>x.w&&x.w.s.length>1&&x.w.tot<=-0.1),totW=wl.reduce((s,x)=>s-x.w.tot,0),mon=B.filter(x=>x.mon!=null&&x.mon<=-0.1),monKg=mon.reduce((s,x)=>s-x.mon,0);
  const top=down.slice().sort((a,b)=>a.kg.tot-b.kg.tot).slice(0,10),topW=wl.slice().sort((a,b)=>a.w.tot-b.w.tot).slice(0,5),td=dk(now0());const mth=dOf(td).getMonth()+1;
  const bins=[['0.1〜1kg',0.1,1],['1〜3kg',1,3],['3〜5kg',3,5],['5〜10kg',5,10],['10kg以上',10,999]].map(b=>[b[0],down.filter(x=>-x.kg.tot>=b[1]&&-x.kg.tot<b[2]).length]);const bm=Math.max(1,...bins.map(b=>b[1]));
  return `<div class="bbst4"><div><span>測定しているゲスト</span><b>${B.length}<small>人</small></b></div><div><span>体重がへった人</span><b>${down.length}<small>/${loss.length}人</small></b></div><div><span>みんなで へった体重</span><b>−${r1(totKg)}<small>kg</small></b></div><div><span>みんなで へったウエスト</span><b>−${r1(totW)}<small>cm</small></b></div></div>
   <div class="bbnote">📅 ${mth}月は ${mon.length}人で 合計 −${r1(monKg)}kg ・ ${vegEq(totKg,'gym')?`ジム全体で${vegEq(totKg,'gym').name} ${vegEq(totKg,'gym').n}${vegEq(totKg,'gym').u}分！`:''}</div>
   <div class="bbsub">へった体重の分布</div><div class="bbbins">${bins.map(b=>`<div><span>${b[0]}</span><i style="width:${b[1]/bm*100}%"></i><b>${b[1]}人</b></div>`).join('')}</div>
   <div class="bbsub">🏆 体重 へった量トップ10 <small>（トレーナーだけが見られます）</small></div><ol class="bbtop">${top.map(x=>`<li><button type="button" data-hsel="${E(x.h.key)}">${E(x.h.name)}さん <b>${dstr(x.kg.tot,'kg')}</b><small>${daysBetween(x.first,x.last)}日・${x.n}回${x.h.coach?'・担当 '+E(x.h.coach):''}</small></button></li>`).join('')||'<li class="bbnote">まだいません</li>'}</ol>
   ${topW.length?`<div class="bbsub">📏 ウエスト へった量トップ5</div><ol class="bbtop">${topW.map(x=>`<li><button type="button" data-hsel="${E(x.h.key)}">${E(x.h.name)}さん <b>${dstr(x.w.tot,'waist')}</b></button></li>`).join('')}</ol>`:''}
   <button type="button" class="bbbig g" data-rep>📄 成果レポート（名前なし・印刷／PDF）</button><div class="bbnote">レポートはゲストの名前を出さず「ゲストA・B…」で作ります。チラシ・SNS・体験の説明に使えます（使う前に本人の了承があるとより安心です）。</div>`}
function report(){const B=boardData(),down=B.filter(x=>x.kg&&x.kg.s.length>1&&x.kg.dir<0&&x.kg.tot<=-0.1).sort((a,b)=>a.kg.tot-b.kg.tot),totKg=down.reduce((s,x)=>s-x.kg.tot,0),td=dk(now0());
  const avg=down.length?r1(totKg/down.length):0,avgD=down.length?Math.round(down.reduce((s,x)=>s+daysBetween(x.first,x.last),0)/down.length):0,wl=B.filter(x=>x.w&&x.w.s.length>1&&x.w.tot<=-0.1);
  const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ';const rows=down.slice(0,26).map((x,i)=>`<tr><td>ゲスト${A[i]}</td><td>${daysBetween(x.first,x.last)}日</td><td><b>${dstr(x.kg.tot,'kg')}</b></td><td>${x.f&&x.f.s.length>1?dstr(x.f.tot,'fat'):'—'}</td><td>${x.w&&x.w.s.length>1?dstr(x.w.tot,'waist'):'—'}</td></tr>`).join('');
  const w=window.open('','_blank');if(!w){say('ポップアップを許可してください');return}
  w.document.write(`<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>333GYM からだ美人 成果レポート</title><style>body{font-family:"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif;color:#33501a;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:24px;border-bottom:6px solid #ffe600;padding-bottom:6px}.k{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.k div{background:#f3f9dc;border-radius:12px;padding:10px;text-align:center}.k b{display:block;font-size:26px;color:#e8452c}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border-bottom:1px solid #dcebaa;padding:6px;text-align:center}th{background:#4f7d2a;color:#fff}small{color:#7a8460}@media print{button{display:none}}</style></head><body>
   <h1>💗 333GYM からだ美人 成果レポート</h1><p><small>作成日 ${lsy(td)} ・ キタエル・クエストの測定記録より（毎回のトレーニングでトレーナーが測定）</small></p>
   <div class="k"><div>測定中のゲスト<b>${B.length}人</b></div><div>体重がへった人<b>${down.length}人</b></div><div>みんなで へった体重<b>−${r1(totKg)}kg</b></div><div>1人あたり平均<b>−${avg}kg</b><small>平均 ${avgD}日</small></div></div>
   <p>ウエストがへった人：${wl.length}人（合計 −${r1(wl.reduce((s,x)=>s-x.w.tot,0))}cm）</p>
   <table><thead><tr><th>ゲスト</th><th>期間</th><th>体重</th><th>体脂肪率</th><th>ウエスト</th></tr></thead><tbody>${rows||'<tr><td colspan="5">まだデータがありません</td></tr>'}</tbody></table>
   <p><small>※ 個人が特定されないよう、名前は出していません。数字は測定開始日と最新の測定日の差です。健康管理室（看護師常駐）で体調を見ながら進めています。</small></p><button onclick="print()">🖨 印刷／PDFで保存</button></body></html>`);w.document.close()}

function adDraw(){const box=document.getElementById('bbadm');if(!box)return;const h=AD.sel&&hOf(AD.sel);
  box.innerHTML=`<div class="bbh"><span>💗 からだ美人 測定</span><small>毎回のトレーニングで測った数字を入れてください（どのトレーナーでもOK）</small></div>
   <div class="bbtabs"><button type="button" data-atab="in" class="${AD.tab==='in'?'on':''}">📏 測定を入力</button><button type="button" data-atab="bd" class="${AD.tab==='bd'?'on':''}">🏆 ジムの成果</button></div>
   ${AD.err?`<div class="bbnote">読みこめませんでした［${E(AD.err)}］。Firebaseのルールの貼りかえが必要かもしれません。</div>`:''}
   ${!AD.hs?'<div class="bbnote">読みこみ中…</div>':AD.tab==='bd'?boardHTML():h?guestHTML(h):pickHTML()}`;
  box.querySelectorAll('[data-atab]').forEach(b=>b.onclick=()=>{AD.tab=b.dataset.atab;adDraw()});
  box.querySelectorAll('[data-hsel]').forEach(b=>b.onclick=()=>{AD.sel=b.dataset.hsel;AD.tab='in';AD.rsel='';AD.ged=false;AD.st={ba:{},g:{k:'kg',r:'3m'},full:false};adDraw();box.scrollIntoView({block:'start',behavior:'smooth'})});
  const q=box.querySelector('#bbq');if(q)q.oninput=()=>{AD.q=q.value;const pos=q.selectionStart;adDraw();const n=document.getElementById('bbq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}};
  const al=box.querySelector('[data-hall]');if(al)al.onclick=()=>{AD.all=!AD.all;adDraw()};
  const rp=box.querySelector('[data-rep]');if(rp)rp.onclick=report;
  if(!h||AD.tab!=='in')return;const L=recsOf(h);
  bindCommon(box,adDraw,AD.st);const ef=box.querySelector('.bbef');bindEntryLive(ef,lastVals(L));
  box.querySelector('[data-hback]').onclick=()=>{AD.sel='';AD.ok=null;adDraw()};
  box.querySelector('[data-emore]').onclick=()=>{AD.more=!AD.more;try{localStorage.setItem('kq-bbmore',AD.more?'1':'0')}catch(e){}adDraw()};
  box.querySelector('[data-tsave]').onclick=async e=>{const x=readEntry(ef);if(x.bad){say(`${x.bad}の数字を確かめてください`);return}if(!Object.keys(x.v).length){say('数字を1つ以上入れてください');return}
    const pv=lastVals(L.filter(r=>r.d<=x.d)),goal=goalOf(h).g;e.target.disabled=true;
    try{const r=await saveRec(h,x);const rows=Object.keys(x.v).map(k=>{const d=pv[k]!=null?x.v[k]-pv[k]:null,st=series(L,k)[0];const dir=dirOf(k,goal,st?st.v:x.v[k]);return {k,v:x.v[k],d,cls:d==null||Math.abs(d)<0.05?'':isGood(k,d,dir)?'good':'bad'}});
      AD.ok={key:h.key,d:x.d,rows,good:rows.some(r=>r.cls==='good')};AD.rsel=r.id;say(`💾 ${h.name}さんの測定を保存しました`);
      if(h.local&&h.local.id===S.current&&!ADMIN)evaluate(h.local)}catch(err){console.warn(err);say(err&&err.code==='permission-denied'?'保存できませんでした（Firebaseのルールの貼りかえが必要です）':'保存できませんでした');e.target.disabled=false;return}
    adDraw();const ok=box.querySelector('.bbok');if(ok)ok.scrollIntoView({block:'center',behavior:'smooth'})};
  const nx=box.querySelector('[data-next]');if(nx)nx.onclick=()=>{AD.sel='';AD.ok=null;AD.q='';adDraw();const q2=document.getElementById('bbq');if(q2)q2.focus()};
  const all=sorted(L).reverse(),cur=()=>all.find(r=>r.id===AD.rsel)||all[0];
  const rsl=box.querySelector('[data-rsel]');if(rsl)rsl.onchange=()=>{AD.rsel=rsl.value;adDraw()};
  const send=async f=>{const r=cur();if(!r)return;try{await addFb(h,r,f);say(f.k==='stamp'?`${f.v} スタンプを送りました`:f.k==='gift'?(cardOf(r,f)?`🃏「${FOODS[cardOf(r,f)].name}」の野菜カードを送りました`:'🎁 プレゼントを送りました'):'💬 送りました');adDraw()}catch(err){console.warn(err);say(err&&err.code==='permission-denied'?'送れませんでした（Firebaseのルールの貼りかえが必要です）':'送れませんでした')}};
  box.querySelectorAll('[data-stp]').forEach(b=>b.onclick=()=>send({k:'stamp',v:b.dataset.stp}));
  const cs=box.querySelector('[data-cmts]');if(cs)cs.onclick=()=>{const t=box.querySelector('[data-cmt]').value.trim();if(!t){say('ことばを入れてください');return}send({k:'cmt',text:t.slice(0,200)})};
  box.querySelectorAll('[data-gift]').forEach(b=>b.onclick=()=>{const g=GIFTS.find(x=>x[0]===b.dataset.gift);if(!confirm(`${h.name}さんに「${g[1]}」をプレゼントしますか？`))return;const t=(box.querySelector('[data-cmt]')||{}).value||'';send({k:'gift',v:g[0],text:t.trim().slice(0,200)})});
  const rd=box.querySelector('[data-rdel]');if(rd)rd.onclick=async()=>{const r=cur();if(!r||!confirm(`${lsy(r.d)} の記録を消しますか？`))return;try{await delRec(h,r);AD.rsel='';AD.ok=null;say('消しました');adDraw()}catch(err){say('消せませんでした：'+(err.code||err.message))}};
  const tg=box.querySelector('[data-tged]');if(tg)tg.onclick=()=>{AD.ged=true;adDraw()};
  const gs=box.querySelector('[data-tgsave]');if(gs)gs.onclick=async()=>{const o=readGoal(box.querySelector('[data-gf="ad"]'));try{await saveGoal(h,o);AD.ged=false;say('目標を保存しました');adDraw()}catch(err){say('保存できませんでした：'+(err.code||err.message))}}}
function adminPanel(){if(!ADMIN||tab!=='guild')return;const v=document.getElementById('view');if(!v||document.getElementById('bbadm'))return;const s=document.createElement('section');s.id='bbadm';s.className='bbc bbadm';
  const at=document.getElementById('nyu');if(at&&at.parentNode===v)at.after(s);else{const y=document.getElementById('mytr')||document.getElementById('yoy');if(y&&y.parentNode===v)y.after(s);else v.insertBefore(s,v.firstChild)}
  adDraw();adLoad().then(()=>{if(document.getElementById('bbadm'))adDraw()})}
window.KQ_BODY_OPEN_ADMIN=key=>{AD.sel=key;AD.tab='in';tab='guild';render();setTimeout(()=>{const b=document.getElementById('bbadm');if(b)b.scrollIntoView({block:'start'})},300)};

// ---------- 個別ページ・成長カルテ・健康管理室に「からだ美人」を出す ----------
async function kBox(box,g){if(!box||!g)return;let el=box.nextElementSibling;if(!el||!el.classList.contains('bbkbox')){el=document.createElement('div');el.className='bbc bbkbox';box.after(el)}
  el.innerHTML='<div class="bbh">💗 からだ美人</div><div class="bbnote">読みこみ中…</div>';await adLoad();
  const h=g.uid?(AD.hs||[]).find(x=>x.uid===g.uid):g.gkey?(AD.hs||[]).find(x=>x.rid===String(g.gkey).replace(/^r:/,'')||x.key===g.gkey):g.local?(AD.hs||[]).find(x=>x.local&&x.local.id===g.local):null;
  const hh=h||(g.name?(AD.hs||[]).find(x=>nz(x.name)===nz(g.name)):null);
  if(!hh){el.innerHTML='<div class="bbh">💗 からだ美人</div><div class="bbnote">まだ測定の記録がありません。</div>';return}
  const st={ba:{},g:{k:'kg',r:'all'},full:false};const dr=()=>{const L=recsOf(hh),goal=goalOf(hh);el.innerHTML=`<div class="bbh">💗 からだ美人 <small>${E(hh.name)}さんの体の測定</small></div>${L.length?heroCard(L,goal,{seed:hh.key})+graphCard(L,goal,st,'k'+hash(hh.key))+tableCard(L,{full:st.full,n:6}):'<div class="bbnote">まだ測定の記録がありません。</div>'}${ADMIN?`<button type="button" class="bbadd" data-kopen>📏 測定を入力する</button>`:''}`;
    bindCommon(el,dr,st);const o=el.querySelector('[data-kopen]');if(o)o.onclick=()=>window.KQ_BODY_OPEN_ADMIN(hh.key)};dr()}
window.KQ_BODY_BOX=kBox;
function wrapKarte(){const k=window.karteBox;if(!k||k._bb)return;const w=async function(box,g,opt){const r=await k.apply(this,arguments);try{kBox(box,g)}catch(e){console.warn(e)}return r};w._bb=1;window.karteBox=w}

// ---------- 見た目 ----------
const CSS=`
.bb{display:grid;gap:12px}.bb h2{margin:4px 0 0;font-size:20px;color:#9b2f5e}.bb h2 small{font-size:12px;color:#7a8460;font-weight:700;margin-left:6px}
.bbc{background:#fff;border:3px solid #ecc6d6;border-radius:16px;padding:10px 12px;display:grid;gap:8px;min-width:0}
.bbh{font-weight:900;color:#9b2f5e;display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap}.bbh small{font-weight:700;color:#7a8460;font-size:11.5px}
.bbsub{font-weight:900;color:#9b2f5e;font-size:13px}.bbsub small{color:#7a8460;font-weight:700}
.bbnote{font-size:11.5px;color:#7a8460;line-height:1.6;background:#f7f7f0;border-radius:10px;padding:6px 8px}
.bbhero{background:linear-gradient(160deg,#fff 0%,#fff4f8 60%,#f3f9dc 100%)}
.bbbig3{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px}
.bbbig3>div{background:#fff;border:2px solid #f2dde6;border-radius:14px;padding:8px 6px;display:grid;gap:2px;text-align:center;min-width:0}
.bbbig3 span{font-size:12px;font-weight:800;color:#55603a}.bbbig3>div>b{font-size:24px;line-height:1.15;color:#7a8460}.bbbig3 small{font-size:11px;color:#7a8460}.bbbig3 small b{color:#33501a}
.bbbig3 .good{border-color:#9ccc3c;background:#f6fbe8}.bbbig3 .good>b{color:#2f7d32}.bbbig3 .bad>b{color:#c07a1a}
.bbbar{height:8px;border-radius:8px;background:#eef4d6;overflow:hidden;margin-top:3px}.bbbar i{display:block;height:100%;background:linear-gradient(90deg,#9ccc3c,#2f7d32)}.bbgl{font-weight:800}
.good{color:#2f7d32!important;font-weight:900}.bad{color:#c07a1a!important;font-weight:800}
.bbveg{display:flex;align-items:center;gap:8px;background:#fffbd0;border:2px dashed #ffe600;border-radius:14px;padding:8px;font-size:13px;line-height:1.5}.bbveg b{color:#7a3e00}
.bbvegc{display:flex;flex-wrap:wrap;gap:1px;max-width:150px;flex:0 0 auto}.bbvegc canvas,.bbveg canvas{width:28px;height:28px;image-rendering:pixelated}
.bbsvg{width:100%;height:auto;display:block}
.bbchips{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}.bbchips button{flex:0 0 auto;border:2px solid #ecc6d6;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;color:#55603a}
.bbchips button.on{background:var(--c,#9b2f5e);border-color:var(--c,#9b2f5e);color:#fff}.bbchips.sm{justify-content:center}.bbchips.sm button{font-size:11.5px;padding:2px 10px}.bbchips.sm button.on{background:#4f7d2a;border-color:#4f7d2a}
.bbwk{font-size:12px!important}
.bbba{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bbba>div{display:grid;gap:3px;border-radius:12px;padding:6px;text-align:center}.bbba em{font-style:normal;font-weight:900;font-size:12px;letter-spacing:.1em}
.bbba .bf{background:#f3f3ee}.bbba .bf em{color:#7a8460}.bbba .af{background:#fff0f5}.bbba .af em{color:#9b2f5e}
.bbbat{width:100%;border-collapse:collapse;font-size:13.5px}.bbbat th{text-align:left;font-weight:800;color:#55603a;font-size:12.5px;padding:5px 2px;white-space:nowrap}.bbbat td{text-align:right;padding:5px 3px;border-top:1px dashed #f0dde5;white-space:nowrap}.bbbat th{border-top:1px dashed #f0dde5}.bbbat td small{color:#7a8460;font-size:10px;margin-left:1px}.bbbat .ar{color:#c0b0b8;text-align:center}
.bbtw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -4px}.bbt{border-collapse:collapse;font-size:12.5px;min-width:100%}.bbt th{background:#9b2f5e;color:#fff;font-size:11px;padding:5px 6px;line-height:1.25;white-space:nowrap;position:sticky;top:0}.bbt th small{display:block;font-weight:600;opacity:.85}
.bbt td{padding:5px 6px;border-bottom:1px solid #f4e6ec;text-align:center;white-space:nowrap}.bbt td b{display:block}.bbt td small{font-size:10px;display:block}.bbt .dt{font-weight:900;color:#33501a}.bbt .dt small{color:#7a8460;font-weight:700}.bbt .na{color:#ccc}.bbt .by{font-size:11px;color:#55603a}
.bbt tbody tr:nth-child(odd){background:#fffafc}
.bbfbl{display:grid;gap:4px}.bbfbi{background:#fff0f5;border-radius:10px;padding:5px 8px;font-size:12.5px;line-height:1.5}.bbfbi b{color:#9b2f5e}.bbfbi small{display:block;color:#7a8460;font-size:11px}.bbst{font-size:18px}
.bbnew{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 6px;font-size:10.5px;font-weight:900;margin-right:4px}
.bbbd{display:grid;gap:3px;border-top:1px dashed #f0dde5;padding-top:6px}.bbbd:first-of-type{border-top:0}.bbbd>span{font-weight:800;font-size:13px;color:#55603a}.bbbd small{font-size:11px;color:#7a8460}
.bbbdl{display:flex;flex-wrap:wrap;gap:4px}.bbbdl i{font-style:normal;font-size:11px;font-weight:900;border-radius:999px;padding:2px 8px;background:#f1f1ea;color:#b0b0a0}.bbbdl i.on{background:linear-gradient(90deg,#ffe600,#f39a1e);color:#5a2a00;box-shadow:0 2px 0 #c98a1e}.bbbdl i.on::before{content:'🏅'}
.bbgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}
.bblab{display:grid;gap:3px;font-size:12.5px;font-weight:800;color:#55603a;min-width:0}.bblab small{font-size:11px;font-weight:700;color:#7a8460}
.bbu{display:flex;align-items:center;gap:4px}.bbu em{font-style:normal;font-size:12px;color:#7a8460;flex:0 0 auto}
.bbin{width:100%;box-sizing:border-box;border:2px solid #ecc6d6;border-radius:10px;padding:8px;font:inherit;font-size:16px;background:#fff;min-width:0}.bbinp .bbin{font-size:20px;font-weight:900;text-align:right;padding:8px 10px;color:#33501a}
.bbbig{border:0;border-radius:14px;padding:12px;font:inherit;font-size:16px;font-weight:900;color:#fff;background:#9b2f5e;cursor:pointer;box-shadow:0 3px 0 #6a1d40}.bbbig.g{background:#4f7d2a;box-shadow:0 3px 0 #2e4d18}.bbbig.sm{padding:9px 12px;font-size:14px;flex:0 0 auto}.bbbig:disabled{opacity:.5}
.bbadd{border:2px dashed #d58aa8;background:#fffafc;border-radius:12px;padding:8px;font:inherit;font-weight:900;color:#9b2f5e;cursor:pointer}
.bblink{border:0;background:none;font:inherit;font-size:13px;font-weight:800;color:#9b2f5e;cursor:pointer;text-align:left;padding:2px 0}.bblink.del{color:#a08890;font-size:12px}
.bbrow{display:flex;gap:6px;flex-wrap:wrap}.bbrow>.bbin{flex:1 1 160px}.bbrow>.bbadd{flex:1 1 90px}
.bbef{display:grid;gap:8px}.bbdet summary{cursor:pointer;list-style:none}.bbdet summary::-webkit-details-marker{display:none}.bbdet summary::before{content:'▸ ';color:#9b2f5e}.bbdet[open] summary::before{content:'▾ '}
.bbown{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12.5px;background:#fbf7f9;border-radius:8px;padding:4px 8px}.bbx{border:0;background:none;color:#b0a0a8;font-size:15px;cursor:pointer}
.bbgset{display:flex;flex-wrap:wrap;gap:6px}.bbgset span{background:#f3f9dc;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700}.bbgset b{color:#2f7d32;font-size:15px}
.bbcheer{grid-template-columns:48px 1fr;align-items:start;background:#fbfdf2;border-color:#cfe79a}.bbcheer canvas{width:48px;height:48px;image-rendering:pixelated}.bbcheer p{margin:2px 0;font-size:13.5px;line-height:1.6}.bbcheer small{color:#55603a;font-size:12px}
.bbmsg{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.5;border-bottom:1px dashed #f0dde5;padding-bottom:5px}.bbmsg canvas{width:40px;height:40px;image-rendering:pixelated;flex:0 0 auto}.bbmsg small{color:#7a8460}
.bbentry{display:flex;align-items:center;gap:10px;width:100%;border:3px solid #d58aa8;background:linear-gradient(90deg,#fff7fa,#fde8f0);border-radius:16px;padding:10px 12px;font:inherit;cursor:pointer;text-align:left;margin:10px 0;box-sizing:border-box}
.bbentry b{font-size:16px;display:block;color:#9b2f5e}.bbentry small{color:#7a6070;font-size:12px}.bbentry .ic{font-size:30px}.bbentry .ar{margin-left:auto;font-style:normal;font-size:22px;color:#9b2f5e}
#bbcel{position:fixed;inset:0;background:rgba(40,10,25,.55);display:grid;place-items:center;z-index:9999;padding:16px}#bbcel[hidden]{display:none}
.bbcelb{position:relative;overflow:hidden;background:#fffafc;border:4px solid #f39a1e;border-radius:22px;padding:16px;max-width:350px;width:100%;display:grid;gap:10px;text-align:center;animation:bbpop .35s ease-out;box-sizing:border-box;max-height:92vh;overflow-y:auto}
.bbcelb.ch{border-color:#9ccc3c;background:#fbfdf2}
@keyframes bbpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
.bbcels{font-size:58px;line-height:1;animation:bbspin 1s ease-out}@keyframes bbspin{from{transform:rotate(-30deg) scale(.3)}to{transform:none}}
.bbcelt{font-size:19px;font-weight:900;color:#9b2f5e}.bbcelb.ch .bbcelt{color:#33501a;font-size:16px}
.bbcell{margin:0;padding:0;list-style:none;display:grid;gap:3px}.bbcell li{background:#fff0c8;border-radius:10px;padding:4px 8px;font-weight:900;font-size:13.5px;color:#7a3e00}.bbcelb.ch .bbcell li{background:#eef8d6;color:#33501a;font-weight:700;font-size:12.5px}
.bbcelh{display:flex;gap:8px;align-items:center;text-align:left;background:#f3f9dc;border-radius:14px;padding:8px}.bbcelh canvas{width:64px;height:64px;image-rendering:pixelated;flex:0 0 auto}
.bbcelm{font-size:13.5px;line-height:1.55}.bbcelm b{display:block;color:#33501a}.bbcelm small{display:block;color:#7a8460;font-size:11.5px;margin-top:2px}.bbcelx{font-size:26px;font-weight:900;color:#e8452c}
.bbconf{position:absolute;inset:0;pointer-events:none}.bbconf i{position:absolute;top:-10px;left:var(--x);width:7px;height:12px;background:var(--c);border-radius:2px;animation:bbfall 1.8s var(--d) ease-in forwards}
@keyframes bbfall{to{transform:translateY(520px) rotate(540deg);opacity:0}}
.bbadm{margin:0 0 12px}.bbtabs{display:flex;gap:6px}.bbtabs button{flex:1;border:2px solid #ecc6d6;background:#fff;border-radius:12px;padding:8px 4px;font:inherit;font-weight:900;color:#9b2f5e;cursor:pointer}.bbtabs .on{background:#9b2f5e;color:#fff;border-color:#9b2f5e}
.bbpl{list-style:none;margin:0;padding:0;display:grid;gap:5px}.bbpl button{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;border:2px solid #f2dde6;background:#fff;border-radius:12px;padding:8px 10px;font:inherit;text-align:left;cursor:pointer}
.bbpl small{color:#7a8460;font-size:11.5px}.bbpl i{font-style:normal;font-weight:900;color:#fff;background:#9b2f5e;border-radius:999px;padding:4px 10px;font-size:12.5px;flex:0 0 auto}.bbpl em{font-style:normal;font-size:10.5px;font-weight:900;border-radius:999px;padding:1px 6px;margin-left:4px}.bbpl em.in{background:#e8f4ff;color:#2f6f9b}.bbpl em.mine{background:#fff3c0;color:#7a3e00}
.bbdone{display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:12.5px}.bbdone b{color:#2f7d32;width:100%}.bbdone button{border:2px solid #cfe79a;background:#f6fbe8;border-radius:999px;padding:3px 10px;font:inherit;font-size:12px;cursor:pointer}
.bbgh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.bbgh>b{font-size:19px;color:#33501a}.bbgh small{color:#7a8460;font-size:12px}
.bbin2{border-color:#9b2f5e;background:#fffafc}
.bbok{border:3px solid #9ccc3c;background:#f6fbe8;border-radius:16px;padding:10px;display:grid;gap:6px}.bbokl{display:flex;flex-wrap:wrap;gap:6px}.bbokl span{background:#fff;border-radius:10px;padding:4px 8px;font-size:13px}.bbokl em{font-style:normal}
.bbstp{display:flex;gap:4px;flex-wrap:wrap}.bbstp button{border:2px solid #f6d27a;background:#fffaf0;border-radius:10px;padding:3px 6px;font:inherit;font-size:20px;cursor:pointer;display:grid;justify-items:center;line-height:1.1}.bbstp small{font-size:9.5px;color:#7a8460}
.bbst4{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px}.bbst4>div{background:#fff7fa;border:2px solid #f2dde6;border-radius:12px;padding:8px;text-align:center;display:grid}.bbst4 span{font-size:11.5px;font-weight:800;color:#7a6070}.bbst4 b{font-size:24px;color:#9b2f5e}.bbst4 small{font-size:12px;color:#7a8460}
.bbbins{display:grid;gap:4px}.bbbins>div{display:grid;grid-template-columns:6.5em 1fr 3em;gap:6px;align-items:center;font-size:12px}.bbbins i{display:block;height:12px;border-radius:6px;background:linear-gradient(90deg,#9ccc3c,#2f7d32);min-width:2px}.bbbins b{text-align:right}
.bbtop{margin:0;padding-left:1.6em;display:grid;gap:3px}.bbtop button{border:0;background:none;font:inherit;font-size:13px;cursor:pointer;text-align:left;padding:2px 0}.bbtop b{color:#2f7d32;margin-left:4px}.bbtop small{display:block;color:#7a8460;font-size:11px}
.bbkbox{margin-top:10px}
.bbny{border:2px solid #d58aa8;background:#fff7fa;color:#9b2f5e;border-radius:999px;font:inherit;font-size:11px;font-weight:900;padding:1px 7px;cursor:pointer;margin-left:4px}
`;
{const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st)}

// ---------- 入室パネルに「💗測る」 ----------
function nyuHook(){const n=document.getElementById('nyu');if(!n||!ADMIN)return;n.querySelectorAll('[data-nyx],[data-ny]').forEach(b=>{const id=b.dataset.nyx||b.dataset.ny;const host=b.parentElement;if(!host||host.querySelector('.bbny'))return;
  const x=document.createElement('button');x.type='button';x.className='bbny';x.textContent='💗測る';x.title='からだ美人の測定を入力';
  x.onclick=async e=>{e.stopPropagation();const m=byId(id);if(!m)return;await adLoad();const h=(AD.hs||[]).find(h=>h.local?h.local.id===m.id:nz(h.name)===nz(m.name));if(!h){say(`${m.name}さんが名簿に見つかりません。下の「💗 からだ美人 測定」で名前をさがしてください`);return}
    AD.sel=h.key;AD.tab='in';AD.ok=null;adDraw();const bx=document.getElementById('bbadm');if(bx)bx.scrollIntoView({block:'start',behavior:'smooth'})};b.before(x)})}
let nyT=0;new MutationObserver(()=>{if(nyT||!ADMIN)return;nyT=requestAnimationFrame(()=>{nyT=0;try{nyuHook()}catch(e){}})}).observe(document.getElementById('view')||document.body,{childList:true,subtree:true});

// ---------- つなぐ ----------
const _rb=render;render=function(){if(tab==='body'){tab='photo';try{_rb.apply(this,arguments)}catch(e){console.warn(e)}tab='body';try{draw();const m=me();if(!isGuestLogin()){claimFb(m);evaluate(m);dailyCheer(m)}}catch(e){console.warn(e)}return}
  const r=_rb.apply(this,arguments);try{wrapKarte();placeEntry();adminPanel();const m=me();
    if(m&&canAward(m)&&(m.bbPend||[]).length&&!cOpen)setTimeout(nextCel,1200);
    if(m&&canAward(m)&&(tab==='hero'||tab==='mypage')){if(isGuestLogin())pullMine();else{claimFb(m);evaluate(m);dailyCheer(m)}}}catch(e){console.warn(e)}return r};
try{if(/^\/body\/?$/.test(location.pathname))tab='body'}catch(e){}
render();
})();
