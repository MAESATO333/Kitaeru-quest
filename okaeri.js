// ===== キタエル・クエスト v194：おかえりミッション🏠（MITSUさん 2026-11-23）=====
// ・しばらく（初期 14日）トレーニングしていないゲストに、相棒（お野菜十勇士）から
//   「もどってきたらボーナス」のお便りが届く（冒険者ページのカード・今日のひとこと・📬十勇士からのお便り）
// ・ひさしぶりに トレーニング（入室 または 記録）した日に「おかえりボーナス」＋お祝い
// ・そのあと 7日以内にもう1回 来たら ②のボーナス（つづけて来るきっかけ）
// ・日数・EXP は 運営代表責任者の ⚙ 設定（Firestore kqcfg/main の ok）で変えられる
// ・トレーナーの「自分のトレーニング」（m.tr）は対象外
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof gain!=='function')return;
const D=864e5,E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=t=>{try{toast(t)}catch(e){}};
const DEF={on:true,days:14,xp:300,xp2:100,win:7};
const C=()=>{const o=Object.assign({},DEF,((window.KQCFG||{}).ok)||{});o.days=Math.max(3,+o.days||14);o.win=Math.max(1,+o.win||7);o.xp=Math.max(0,+o.xp||0);o.xp2=Math.max(0,+o.xp2||0);return o};
const now0=()=>Date.now()+((S.dayShift||0)*D);
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const dOf=k=>{const q=String(k).split('-').map(Number);return new Date(q[0],q[1]-1,q[2]).getTime()};
const bHash=str=>{let h=0;for(const c of String(str))h=(h*31+c.codePointAt(0))>>>0;return h};
const HN=k=>(HEROES.find(h=>h.key===k)||HEROES[0]);
const heroOf=m=>m.buddy||HEROES[bHash(String(m.id))%HEROES.length].key;
const sfx=(m,k)=>m.name+(k==='broccoli'||k==='shoga'?'どの':'さん');
const target=m=>m&&!m.tr&&!m.left;
// おかえり判定に使わない（トレーニングではない）ごほうび
const NOTREC=/食事ノート|おかえり|プレゼント|評価|絵本|図鑑|アンケート|ごほうび|チーム対抗|称号|花マル|10分だけ|地図|LEVEL/;

// ---- 最後にトレーニングした日（今日の分は入れない）----
function lastT(m){const t0=sod(now0());let mx=0;const up=t=>{if(t&&t<t0&&t>mx)mx=t};
  up(m.okT);(m.visits||[]).forEach(k=>up(dOf(k)));
  (S.feed||[]).forEach(x=>{if(x.who===m.id&&!x.tn&&x.xp>0&&!NOTREC.test(x.text||''))up(x.t)});return mx}
const away=t=>t?Math.round((sod(now0())-sod(t))/D):0;
const doneToday=m=>{const t0=sod(now0());return (m.okT||0)>=t0||(m.visits||[]).some(k=>dOf(k)>=t0)};

// ---- いまミッション中？（まだもどっていない）----
function pending(m){const c=C();if(!c.on||!target(m)||doneToday(m))return null;const l=lastT(m),a=away(l);if(!l||a<c.days)return null;
  const k=heroOf(m),h=HN(k);
  return {l,a,k,h,xp:c.xp,line:`${a}日も会えなくてさみしいよ〜！ ジムでトレーニングしたら、おかえりボーナス +${c.xp}EXP をプレゼントするね！`}}
window.okaeriPending=pending;
window.okaeriDays=()=>C().days;
window.okaeriOn=()=>C().on;

// ---- お便り（📬 十勇士からのお便り に入る）----
function letter(m,o){m.mmsg=m.mmsg||[];m.mmsg.unshift(Object.assign({t:Date.now()},o));if(m.mmsg.length>40)m.mmsg.length=40}
const LET=[
 '{n}、元気にしてるかな？ ずっと畑で待ってるよ。もどってきてくれたら、おかえりボーナスをプレゼント！',
 '{n}がいないと、ミドリ村がちょっとさみしいんだ。10分だけでも、また会いに来てね！ ボーナス用意してるよ！',
 'いそがしかったよね。だいじょうぶ、ここはいつでも{n}の場所だよ。もどってきた日は、みんなでお祝いしよう！'];

// ---- お祝い ----
function celebrate(o){let d=document.getElementById('okcel');if(!d){d=document.createElement('div');d.id='okcel';document.body.appendChild(d)}const h=HN(o.k);
  d.innerHTML=`<div class="okcelb" role="dialog" aria-label="おかえり"><div class="okcels">${o.big?'🏠🎉':'🌱✨'}</div><div class="okcelt">${E(o.title)}</div>
   <div class="okcelh"><canvas data-hero="${h.key}" width="64" height="64"></canvas><div class="okcelm"><b>${E(h.name)}より</b>${E(o.text)}</div></div>
   <div class="okcelx">+${o.xp} EXP</div>${o.next?`<p class="okceln">${E(o.next)}</p>`:''}<button type="button" class="btn-main" data-okok>${o.big?'ただいま！':'やったね！'}</button></div>`;
  d.hidden=false;d.querySelector('[data-okok]').onclick=()=>{d.hidden=true};d.onclick=e=>{if(e.target===d)d.hidden=true}}

// ---- トレーニング（入室・記録）したとき ----
let BUSY=false;
const isTrain=text=>text==='ジムに入室'||(typeof tab!=='undefined'&&(tab==='log'||tab==='form'));
const _g=gain;
gain=function(m,stat,xp,text,extra){
  let pre=null;const f0=(S.feed||[])[0];
  if(!BUSY&&target(m)&&!(extra&&extra.by)&&isTrain(text))pre=lastT(m);
  const r=_g.apply(this,arguments);
  if(pre!=null&&(S.feed||[])[0]!==f0){try{after(m,pre)}catch(e){console.warn('okaeri',e)}}
  return r};
function after(m,pre){const c=C(),now=now0(),a=away(pre),k=heroOf(m),h=HN(k),mine=m.id===S.current&&!ADMIN;
  const prevT=m.okT;m.okT=Date.now();
  if(c.on&&pre&&a>=c.days&&!(m.okM&&m.okM.from===pre)){
    m.okM={from:pre,days:a,got:Date.now(),day:sod(now),xp:c.xp,until:sod(now)+(c.win+1)*D,xp2:c.xp2,done2:false,k};
    BUSY=true;try{_g(m,'grit',c.xp,`🏠 おかえりミッション達成！ ${a}日ぶりのトレーニング`)}finally{BUSY=false}
    const text=`おかえりなさい、${sfx(m,k)}！ ${a}日ぶりだね。また会えて、ほんとうにうれしいよ！`;
    letter(m,{hero:k,st:'🏠',text,xp:c.xp});save();
    if(mine)setTimeout(()=>celebrate({k,big:true,title:`おかえりなさい！ ${a}日ぶりのトレーニング`,text,xp:c.xp,next:c.xp2?`② ${c.win}日以内に もう1回 来たら、さらに +${c.xp2}EXP！`:''}),700);
    else say(`🏠 ${m.name}さん おかえりボーナス +${c.xp}EXP（${a}日ぶり）`);
    return}
  const o=m.okM;
  if(c.on&&o&&!o.done2&&o.xp2&&sod(now)>o.day&&now<o.until&&!(prevT&&prevT>=sod(now)&&prevT>o.got)){
    o.done2=true;o.got2=Date.now();
    BUSY=true;try{_g(m,'grit',o.xp2,'🏠 おかえりミッション② クリア！ つづけて来られた')}finally{BUSY=false}
    const text=`また来てくれたね、${sfx(m,k)}！ もう「いつもの冒険者」にもどったね。この調子でいこう！`;
    letter(m,{hero:k,st:'🌱',text,xp:o.xp2});save();
    if(mine)setTimeout(()=>celebrate({k,big:false,title:'おかえりミッション② クリア！',text,xp:o.xp2}),700);
    else say(`🌱 ${m.name}さん おかえりミッション② +${o.xp2}EXP`);
  }
  save()}

// ---- 冒険者ページのカード ----
function card(m){const c=C();if(!c.on)return '';const p=pending(m);
  if(p){const t=bHash(String(p.l)+m.id)%LET.length;
    return `<section id="okm" class="okm"><div class="okmh">🏠 おかえりミッション <span class="okmb">発動中</span></div>
     <div class="okmmsg"><canvas data-hero="${p.k}" width="48" height="48"></canvas><span><b>${E(p.h.name)}</b>「${E(LET[t].replace(/\{n\}/g,sfx(m,p.k)))}」</span></div>
     <ol class="okms"><li><b>ジムでトレーニングする</b>（入室 または 記録）→ <b class="okmx">+${c.xp}EXP</b></li>${c.xp2?`<li>そのあと ${c.win}日以内に もう1回 → <b class="okmx">+${c.xp2}EXP</b></li>`:''}</ol>
     <p class="okmn">最後のトレーニングから ${p.a}日。ジムで待ってるよ！</p></section>`}
  const o=m.okM;if(o&&now0()<o.until&&(!o.done2||sod(now0())===sod(o.got2||0))&&o.xp2!==undefined){const h=HN(o.k||heroOf(m)),left=Math.max(0,Math.ceil((o.until-sod(now0()))/D)-1);
    return `<section id="okm" class="okm ok2"><div class="okmh">🏠 おかえりミッション ${o.done2?'<span class="okmb g">ぜんぶクリア！</span>':''}</div>
     <ol class="okms"><li class="ok">✅ ${o.days}日ぶりにトレーニング <b class="okmx">+${o.xp}EXP</b></li>${o.xp2?`<li class="${o.done2?'ok':''}">${o.done2?'✅':'⬜'} ${o.done2?'もう1回 来られた':`もう1回 来る（${sod(now0())===o.day?'あした以降、':''}あと${left}日以内）`} <b class="okmx">+${o.xp2}EXP</b></li>`:''}</ol>
     <div class="okmmsg"><canvas data-hero="${h.key}" width="48" height="48"></canvas><span><b>${E(h.name)}</b>「${o.done2?'またいっしょに冒険できて、ほんとうにうれしい！':'つぎも待ってるよ！ もう1回で、ミッション完全クリアだ！'}」</span></div></section>`}
  return ''}
function heroCard(){if(ADMIN||tab!=='hero')return;const v=document.getElementById('view');if(!v||document.getElementById('okm'))return;const m=me();if(!target(m))return;
  const html=card(m);if(!html)return;const at=document.getElementById('bmsg')||document.getElementById('snapgo')||v.querySelector('.scene');
  const w=document.createElement('div');w.innerHTML=html;const el=w.firstElementChild;if(at)at.after(el);else v.prepend(el);
  const p=pending(m);if(p&&m.okSent!==p.l){m.okSent=p.l;const t=bHash(String(p.l)+m.id)%LET.length;letter(m,{hero:p.k,st:'🏠',text:LET[t].replace(/\{n\}/g,sfx(m,p.k))+`（+${p.xp}EXP）`});save();
    el.classList.add('okmnew');setTimeout(()=>say(`📬 ${p.h.name}から「おかえりミッション」が届いたよ！`),900)}}

// ---- 管理ページ：最近もどってきた人 ----
function adminBox(){if(!ADMIN||tab!=='guild')return;const v=document.getElementById('view');if(!v||document.getElementById('okadm'))return;const c=C();
  const G=S.members.filter(target),back=G.filter(m=>m.okM&&Date.now()-m.okM.got<21*D).sort((a,b)=>b.okM.got-a.okM.got),wait=G.filter(m=>pending(m)).length;
  const d=document.createElement('details');d.id='okadm';d.className='okadm';
  d.innerHTML=`<summary>🏠 おかえりミッション（${c.on?`${c.days}日ぶりに もどった人`:'お休み中'}）${back.length?` <span class="okmb g">${back.length}人</span>`:''}</summary>
   <p class="okmn">${c.days}日以上トレーニングしていないゲストには、相棒から「もどってきたら +${c.xp}EXP」のお便りが届きます。ひさしぶりに入室・記録した日にボーナスとお祝い、${c.win}日以内にもう1回で +${c.xp2}EXP。いま ミッション中のゲスト：${wait}人（この端末のデータ）。</p>
   ${back.length?`<ul class="okul">${back.map(m=>{const o=m.okM,dt=new Date(o.got);return `<li><b>${E(m.name)}さん</b> <small>${dt.getMonth()+1}/${dt.getDate()} に ${o.days}日ぶり ・ +${o.xp}EXP ・ ②${o.done2?'✅ もう1回 来た':'まだ'}</small></li>`}).join('')}</ul><p class="okmn">もどってきたゲストには、ひとこと「おかえり！」と声をかけてあげてください。</p>`:'<p class="okmn">最近もどってきたゲストはまだいません。</p>'}`;
  const q=document.getElementById('q10adm');if(q)q.after(d);else v.appendChild(d)}

// ---- 運営代表責任者の ⚙ 設定 ----
function cfgBox(){if(!(ADMIN&&tab==='guild'&&window.AUTH&&AUTH.owner))return;const own=document.getElementById('ownin');if(!own||own.querySelector('#okcfg'))return;const c=C();
  const d=document.createElement('details');d.id='okcfg';d.className='grbulk';
  d.innerHTML=`<summary>⚙ 設定（🏠 おかえりミッション）</summary>
   <label><input type="checkbox" id="okon" ${c.on?'checked':''}> おかえりミッションを使う</label>
   <label>何日トレーニングしていなかったら <input type="number" id="okdays" min="3" max="120" value="${c.days}"> 日</label>
   <label>もどってきたボーナス <input type="number" id="okxp" min="0" max="5000" value="${c.xp}"> EXP</label>
   <label>そのあと <input type="number" id="okwin" min="1" max="30" value="${c.win}"> 日以内にもう1回 → <input type="number" id="okxp2" min="0" max="5000" value="${c.xp2}"> EXP（0でなし）</label>
   <button type="button" class="btn-main" id="oksave">⚙ 保存</button>`;
  own.appendChild(d);d.querySelector('#oksave').onclick=async()=>{const n=(id,lo,hi)=>Math.min(hi,Math.max(lo,Math.floor(+d.querySelector(id).value||0)));
   const ok={on:d.querySelector('#okon').checked,days:n('#okdays',3,120),xp:n('#okxp',0,5000),win:n('#okwin',1,30),xp2:n('#okxp2',0,5000)};
   try{await firebase.firestore().doc('kqcfg/main').set({ok,t:Date.now()},{merge:true});window.KQCFG=Object.assign({},window.KQCFG||{},{ok});say('⚙ おかえりミッションの設定を保存しました')}catch(e){alert('保存できませんでした：'+(e.code||e.message))}}}

// ---- 画面 ----
const CSS=`.okm{background:linear-gradient(180deg,#fff8e6,#fff);border:3px solid #f6c453;border-radius:16px;padding:10px 12px;margin:10px 0;display:grid;gap:8px}
.okm.ok2{border-color:#a9d66b;background:linear-gradient(180deg,#f2fbe4,#fff)}.okm.okmnew{animation:okpop .6s ease-out}
.okmh{font-weight:900;color:#7a3e00;font-size:16px}.okm.ok2 .okmh{color:#2f6b1a}.okmb{display:inline-block;background:#e8452c;color:#fff;border-radius:999px;padding:1px 9px;font-size:11px;margin-left:4px;vertical-align:middle}.okmb.g{background:#3f9a3a}
.okmmsg{display:flex;gap:8px;align-items:flex-start}.okmmsg canvas{width:48px;height:48px;flex:none;image-rendering:pixelated}.okmmsg span{background:#fff;border:2px solid #f3dca0;border-radius:12px;padding:6px 9px;font-size:14px;line-height:1.5}
.okms{margin:0;padding-left:20px;font-size:14px;line-height:1.7}.okms li.ok{color:#2f6b1a}.okms{list-style:decimal}.ok2 .okms{list-style:none;padding-left:2px}.okmx{color:#e07b00;white-space:nowrap}.okmn{margin:0;font-size:12px;color:#7a6a50}
#okcel{position:fixed;inset:0;background:rgba(40,30,10,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px}#okcel[hidden]{display:none}
.okcelb{background:#fffdf4;border:4px solid #f6c453;border-radius:20px;padding:18px 16px;max-width:360px;width:100%;text-align:center;display:grid;gap:10px;animation:okpop .5s ease-out}
.okcels{font-size:44px}.okcelt{font-weight:900;font-size:19px;color:#7a3e00}.okcelh{display:flex;gap:10px;align-items:center;text-align:left}.okcelh canvas{width:64px;height:64px;flex:none;image-rendering:pixelated}.okcelm{font-size:14px;line-height:1.55}.okcelm b{display:block;color:#3f9a3a}
.okcelx{font-size:26px;font-weight:900;color:#e07b00}.okceln{margin:0;font-size:13px;color:#2f6b1a;font-weight:700}
@keyframes okpop{0%{transform:scale(.7);opacity:0}70%{transform:scale(1.04)}100%{transform:scale(1);opacity:1}}
.okadm{background:#fff;border:2px solid #f6c453;border-radius:14px;padding:8px 12px;margin:10px 0}.okadm summary{font-weight:900;cursor:pointer;color:#7a3e00}.okul{margin:6px 0;padding-left:18px;font-size:14px;line-height:1.7}
#okcfg label{display:block;margin:6px 0}#okcfg input[type=number]{width:72px;font:inherit;border:2px solid #f3c2b6;border-radius:10px;padding:4px}`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
const _r=render;render=function(){const r=_r.apply(this,arguments);try{heroCard();adminBox();setTimeout(cfgBox,400)}catch(e){console.warn('okaeri',e)}return r};
try{render()}catch(e){}
})();
