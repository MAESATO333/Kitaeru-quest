// 自動更新の時間割（2026-11-28 MITSUさん指定・日本時間）
//   6〜12時：1回 ／ 12〜17時：1回 ／ 17〜21時：1時間おき ／ 21時〜翌朝6時：自動の更新なし
//   アプリを開いた時は1回読む。［🔄 最新にする］を押せば、いつでも読み直せる。
//   Firestoreの読み込みを減らすため（無料枠の1日上限）。くわしくは CLAUDE.md「自動更新の時間割」。
(function(){
const EVE_MIN=60; // 17〜21時の間隔（分）。30にすると30分おき
function slot(){const d=new Date(Date.now()+9*36e5),h=d.getUTCHours(),day=d.toISOString().slice(0,10);
  if(h<6||h>=21)return null;if(h<12)return day+'a';if(h<17)return day+'p';
  return day+'e'+Math.floor((h*60+d.getUTCMinutes())/EVE_MIN)}
const L={},R=[];
// その項目は、いまの時間帯に読みこみ済みか（夜は、一度読んでいれば読み直さない）
window.kqFresh=k=>(k in L)&&(slot()===null||L[k]===slot());
// 読みこめた時に呼ぶ
window.kqMark=k=>{L[k]=slot()};
// 時間割で自動に読み直すものを登録する（fn は読みこめたら kqMark(k) を呼ぶ）
window.kqAuto=(k,fn)=>{if(!R.some(x=>x.k===k))R.push({k,fn})};
// 名簿（Firestore roles）などの「全部を読む」ものは1回だけ読んで、アプリの中のみんなで使う（2026-11-28 MITSUさん「別々読みを1か所に」）
// 時間割どおりに読み直す。force=true の時は読み直して、みんなの分も新しくする。読めなかった時は覚えない。書きこんだ時は kqDrop で忘れる
const CS={},CP={};
window.kqCol=function(c,force){const k='col_'+c;if(!force&&CS[c]&&kqFresh(k))return Promise.resolve(CS[c]);if(CP[c])return CP[c];
  CP[c]=firebase.firestore().collection(c).get().then(s=>{CS[c]=s;kqMark(k);CP[c]=null;return s},e=>{CP[c]=null;throw e});return CP[c]};
window.kqDrop=c=>{delete CS[c]};
window.kqRoles=force=>kqCol('roles',force);
// ゲストの名前（2026-11-29 MITSUさん）：下の名前のカタカナ。同じ名前の人は「T・ユウコ」。ひらがな→カタカナ・空白とさんをとる・頭文字を大文字に
window.kqKanaName=t=>String(t||'').replace(/[\s　]|さん$|様$|さま$/g,'').replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).replace(/[Ａ-Ｚａ-ｚ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/^([a-zA-Z])[.･・．]/,(m,c)=>c.toUpperCase()+'・');
function tick(){if(document.hidden)return;R.forEach(x=>{if(!kqFresh(x.k))try{x.fn()}catch(e){console.warn('auto',x.k,e)}})}
setInterval(tick,60000);document.addEventListener('visibilitychange',tick);
// ［🔄 最新にする］：全部をすぐ読み直す（10秒に1回まで）
let last=0;
window.kqRefreshAll=function(){if(Date.now()-last<10000)return;last=Date.now();Object.keys(L).forEach(k=>delete L[k]);
  R.forEach(x=>{try{x.fn()}catch(e){console.warn('auto',x.k,e)}});
  const y=window.scrollY;try{if(typeof render==='function')render()}catch(e){}if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y);
  try{if(typeof toast==='function')toast('🔄 最新にしました')}catch(e){}};
function btn(){const h=document.querySelector('header');if(!h||document.getElementById('kqRe'))return;
  if(!(window.AUTH&&AUTH.user))return;const b=document.createElement('button');b.type='button';b.id='kqRe';b.className='mode';b.textContent='🔄 最新にする';
  b.onclick=()=>window.kqRefreshAll();h.appendChild(b)}
let tries=0;const w=setInterval(()=>{tries++;btn();if(document.getElementById('kqRe')||tries>120)clearInterval(w)},1000);
})();
