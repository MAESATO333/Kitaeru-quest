// ===== キタエル・クエスト v210：🤖 AI議事録＋タスクサポートの入口 ＋ 💼 営業トーク練習EXP（MITSUさん 2026-11-25）=====
// ■ 管理タブに「🤖 AI議事録＋タスクサポート」ボタン（十勇士のひとこと＋わたしのタスク数）→ スタッフルームの「📋 タスク」へ
//    会議トーク → 議事録＋タスク化は Talkの女神（/talk）で行い、「キタエルでタスク化」で staff.js（v209）に取りこむ
// ■ 管理ページを開いたら1日1回、十勇士がタスクの声かけ（やれたはずの空き時間に進んでいないとき・期限が近いとき）
// ■ 💼 営業トーク練習：Talkの女神で練習した結果を受け取って EXP（「💪 自分のトレーニング」の冒険者へ）。自分で記録もできる
//    受け取り口：/admin?sales=<base64url(JSON)>&from=talk（mtask と同じ形）または /admin?talk=1&type=sales&theme=…&min=…&score=…&id=…
//    JSON：{"theme":"入会クロージング","min":15,"score":82,"note":"…","id":"練習のID"}
// Firestore：salesTalk/{id} {uid,name,date,min,score,theme,note,src:'talk'|'self',exp,t}  トレーナーと運営代表責任者だけ
// v238 MITSUさん「記録の書き換えは禁止」：salesTalk は「足すだけ」。Firestoreのルールで create だけ許可（uid は本人）、update・delete はだれもできない。このファイルも書きかえ・削除はしない
// スタッフだけ（管理ページだけ・ゲスト画面では動かない）
(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof ADMIN==='undefined'||!ADMIN)return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P2=n=>String(n).padStart(2,'0');
const now=()=>Date.now()+((S.dayShift||0)*864e5);
const dkey=t=>{const d=new Date(t);return `${d.getFullYear()}-${P2(d.getMonth()+1)}-${P2(d.getDate())}`};
const today=()=>dkey(now());
const WD='日月火水木金土';
const dObj=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d)};
const addD=(k,n)=>{const d=dObj(k);d.setDate(d.getDate()+n);return dkey(d)};
const jpDay=k=>{if(!k)return '';const d=dObj(k);return `${d.getMonth()+1}/${d.getDate()}（${WD[d.getDay()]}）`};
const fbOk=()=>!!(window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length);
const isTr=()=>fbOk()&&AUTH.role==='trainer';
const db=()=>firebase.firestore();
const uid=()=>AUTH.user.uid;
const TNm=()=>{try{return TN()}catch(e){return ''}};
const say=t=>{try{toast(t)}catch(e){}};
const HS=()=>typeof HEROES!=='undefined'?HEROES:[];
const hName=k=>{const h=HS().find(x=>x.key===k);return h?h.name:k};
const hash=s=>{let h=0;String(s).split('').forEach(c=>h=(h*31+c.charCodeAt(0))>>>0);return h};
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsPut=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ST=()=>window.KQ_STAFF||null;
const heroCv=(k,w)=>`<canvas data-hero="${E(k)}" style="width:${w||44}px;height:auto;aspect-ratio:27/22;image-rendering:pixelated;flex:0 0 ${w||44}px" aria-hidden="true"></canvas>`;
function ov(html){const o=document.createElement('div');o.className='kqov';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=`<div class="kqbox" style="text-align:left"><button type="button" class="x" aria-label="閉じる">✕</button>${html}</div>`;document.body.appendChild(o);o.querySelector('.x').onclick=()=>o.remove();return o}
// v212 MITSUさん：営業トーク練習（Talkの女神）のEXPだとゲストには絶対に分からないように、キタ酒場などでは「🌟 トレーナーの特訓」と出す。
// 本当の中身は f.adm（管理ページのトレーナーだけが見る）。
const TALK_LABEL='🌟 トレーナーの特訓';
function giveExp(xp,text,stat){if(!xp)return;try{if(typeof trMember!=='function'||typeof gain!=='function')return;gain(trMember(TNm()),stat||'grit',xp,TALK_LABEL);
  const f=(S.feed||[])[0];if(f&&String(f.text||'').startsWith(TALK_LABEL)){f.adm=text;f.src='talk';save()}}catch(e){console.warn('exp',e)}}
// 前のバージョンで入った「💼 営業トーク練習…」の記録も、ゲストに見える文字を言いかえる
try{let ch=0;(S.feed||[]).forEach(f=>{if(typeof f.text==='string'&&f.text.startsWith('💼 営業トーク練習')){f.adm=f.text;f.text=TALK_LABEL;f.src='talk';ch=1}});if(ch)save()}catch(e){}

const st=document.createElement('style');st.textContent=`
.kkgo{display:flex;align-items:center;gap:10px;width:100%;margin:0 0 10px;border:3px solid #2f8f5b;background:linear-gradient(135deg,#e9fbef,#fffbe6);border-radius:16px;padding:10px 12px;font:inherit;text-align:left;cursor:pointer;color:#1d4a30;box-shadow:0 3px 0 #1f6a40}
.kkgo span{flex:1;display:grid;min-width:0}.kkgo b{font-size:17px}.kkgo small{font-size:12px;color:#4d6a58;line-height:1.5}.kkgo i{font-style:normal;font-size:26px;color:#2f8f5b}
.kkgo em{font-style:normal;background:#e8452c;color:#fff;border-radius:999px;padding:0 8px;font-size:12px;font-weight:900;margin-left:4px}.kkgo em.g{background:#2f8f5b}
.kksal .kkhero{display:flex;gap:8px;align-items:flex-start;background:#fbfff3;border:2px dashed #cfe3a8;border-radius:12px;padding:6px 8px;margin:6px 0}.kksal .kkhero p{margin:0;font-size:13px;line-height:1.6}
.kktx{margin:8px 0;background:#f3f0fa;border:1px solid #d9cfee;border-radius:12px;padding:8px 10px}.kktxh{font-weight:900;font-size:13.5px;margin-bottom:4px}.kktxh small{font-weight:700;color:#7a6fb0;font-size:11px;margin-left:4px}.kktx table{width:100%;border-collapse:collapse;font-size:13px}.kktx th,.kktx td{padding:3px 4px;text-align:right;border-bottom:1px solid #e6e0f3}.kktx th:first-child,.kktx td:first-child{text-align:left}.kktx tr.me td{background:#fff6c9;font-weight:800}.kktx tfoot td{border:0;font-weight:800}.kkpb{margin:8px 0;background:#f6fbec;border:1px solid #cfe3a8;border-radius:12px;padding:8px 10px}.kkpbg{background:#fff;border:1px solid #e3efcc;border-radius:10px;padding:6px}.kkpbt{font-size:12.5px;font-weight:800;color:#4f7d2a;margin-bottom:2px}.kkpl{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:11.5px;color:#2f4a17;margin-top:4px}.kkpl i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:3px;vertical-align:-1px}.kkpt{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}.kkpt th,.kkpt td{padding:4px;text-align:right;border-bottom:1px solid #e3efcc;vertical-align:top}.kkpt th:first-child,.kkpt td:first-child{text-align:left}.kkpt tr.me td{background:#fff6c9}.kkpt tr.kkpc td{text-align:left;border-bottom:2px solid #cfe3a8;padding-top:0}.kkpc span{display:inline-block;border:1.5px solid;border-radius:999px;padding:0 7px;margin:2px 4px 2px 0;font-size:11.5px;background:#fff;color:#2f4a17}.kkpt small{color:#5d7343}.kktg{margin-top:8px}.kktg details{background:#fff;border:1px solid #e6e0f3;border-radius:10px;padding:6px 8px;margin-top:4px}.kktg details.me{background:#fff6c9}.kktg summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:2px 8px;font-size:13px}.kktg summary span{color:#5a4f80}.kktg .up{color:#1f8a3a}.kktg .dn{color:#c0392b}.kktgb{font-size:12px;color:#6a5f90;margin:4px 0}.kktg ul{margin:0;padding-left:1.1em;font-size:12.5px;line-height:1.6}.kktg li span{color:#7a6fb0}.kkrank{list-style:none;margin:0;padding:0;display:grid;gap:4px}.kkrank li{display:flex;gap:8px;align-items:center;background:#f7fbf6;border-radius:10px;padding:5px 9px;font-size:13.5px}.kkrank li b{flex:1}.kkrank li i{font-style:normal;font-weight:900;color:#1f6a40}
`;document.head.appendChild(st);

// ---------- 💼 営業トーク練習 ----------
const D={at:0,busy:0,sales:[],err:''};
async function load(force){if(!isTr()||D.busy)return;if(!force&&Date.now()-D.at<60000)return;D.busy=1;
  try{const s=await db().collection('salesTalk').get();const a=[];s.forEach(d=>a.push(Object.assign({id:d.id},d.data())));D.sales=a;D.err=''}catch(e){console.warn('salesTalk',e);D.err=e.code||e.message||String(e)}
  D.at=Date.now();D.busy=0}
const SXP_DAY=100;
// v238 MITSUさん「練習の記録が、必ず記録されるように！名前がわかる形で…時間数・種類・回数でEXP、表やグラフ」
// Talkの女神の「準備・コーチ・自分の強み・ネタ・学ぶ・チラシ」は、その日の分と回数がまとめてとどく（src:'prac'）
// EXP：1分＝1EXP＋1回＝2EXP（1件40まで）、1日PXP_DAY EXPまで。ロープレ・本番・1分トレーニングは今までどおり（SXP_DAY）
const PXP_DAY=100;
const PCAT={rp:'🍅 ロープレ・本番トーク',tr:'⏱ 1分トレーニング',prep:'🧅 準備',coach:'💬 コーチ・宿題',jb:'🌟 自分の強み',neta:'📰 ネタ',learn:'📚 強み・競合を学ぶ',fly:'📣 チラシ練習'};
const PCOL={rp:'#ff7a59',tr:'#f2b705',prep:'#b07cd8',coach:'#4aa3df',jb:'#ffb300',neta:'#2fb67c',learn:'#7bb342',fly:'#ef6c9a'};
const catOf=s=>s.cat&&PCAT[s.cat]?s.cat:(/1分トレーニング/.test(String(s.theme||'')+String(s.note||''))?'tr':'rp');
function pracExp(min,n){return Math.min(40,Math.max(0,Math.round(+min||0))+2*Math.max(0,Math.round(+n||0)))}
const dayExp=(prac,date)=>D.sales.filter(s=>s.uid===uid()&&s.date===date&&((s.src==='prac')===!!prac)).reduce((a,s)=>a+(+s.exp||0),0);
const nmKey=n=>String(n||'').replace(/[\s　]/g,'');
function salesExp(min,score){let x=Math.min(30,Math.max(5,Math.round(+min||0)));const s=+score;if(score!==''&&score!=null&&s>=80)x+=20;else if(score!==''&&score!=null&&s>=60)x+=10;return x}
const todayExp=()=>D.sales.filter(s=>s.uid===uid()&&s.date===today()).reduce((a,s)=>a+(+s.exp||0),0);
async function addSales(r,quiet){await load(1);const td=today(),prac=!!(r.cat&&PCAT[r.cat]&&r.cat!=='rp'&&r.cat!=='tr');
  const date=prac&&/^\d{4}-\d{2}-\d{2}$/.test(String(r.day||''))&&r.day<=td&&r.day>=addD(td,-7)?r.day:td;
  const exp=prac?Math.min(Math.max(0,PXP_DAY-dayExp(1,date)),pracExp(r.min,r.n)):Math.min(Math.max(0,SXP_DAY-dayExp(0,td)),salesExp(r.min,r.score));
  const doc={uid:uid(),name:TNm(),date,min:Math.max(prac?0:1,Math.min(240,Math.round(+r.min||0))),score:prac||r.score===''||r.score==null||isNaN(+r.score)?null:Math.max(0,Math.min(100,Math.round(+r.score))),theme:String(r.theme||'営業トーク').slice(0,60),note:String(r.note||'').slice(0,300),src:prac?'prac':r.src==='talk'?'talk':'self',exp,t:Date.now()};
  if(prac){doc.cat=r.cat;doc.n=Math.max(0,Math.min(500,Math.round(+r.n||0)));if(r.nm)doc.tname=String(r.nm).slice(0,30)}
  if(r.rid){const id=`tg_${uid()}_${String(r.rid).replace(/[^\w-]/g,'').slice(0,40)}`;const ref=db().doc('salesTalk/'+id);if((await ref.get()).exists){say('この練習はもう記録されています');return false}await ref.set(doc)}
  else await db().collection('salesTalk').add(doc);
  giveExp(exp,prac?`🎙 Talk練習「${PCAT[doc.cat]}」${doc.min}分・${doc.n}回`:`💼 営業トーク練習「${doc.theme}」${doc.min}分${doc.score!=null?` ${doc.score}点`:''}`);
  await load(1);if(!quiet)say(exp?`🎙 練習を記録！ +${exp}EXP`:`🎙 記録しました（この練習のEXPは1日${prac?PXP_DAY:SXP_DAY}まで）`);return true}
function salesForm(pre){pre=pre||{};const o=ov(`<h3>💼 営業トーク練習を記録</h3>${pre.src==='talk'?'<div class="ksmsg" style="background:#eef9f0;border-color:#9fd3b0">🎙 Talkの女神から練習の結果がとどきました。たしかめて「記録する」を押してください。</div>':''}<div class="ksf">
  <label>テーマ<input id="sth" maxlength="60" value="${E(pre.theme||'')}" placeholder="例：体験のあとの入会クロージング"></label>
  <div class="row2"><label>練習した時間（分）<input id="smn" type="number" min="1" max="240" value="${E(pre.min||10)}"></label><label>点数（なくてもOK）<input id="ssc" type="number" min="0" max="100" value="${E(pre.score==null?'':pre.score)}"></label></div>
  <label>ふりかえり（なくてもOK）<textarea id="snt" rows="3" maxlength="300">${E(pre.note||'')}</textarea></label>
  <button type="button" class="ksbtn" id="sok">記録する</button></div>`);
  o.querySelector('#sok').onclick=async()=>{const b=o.querySelector('#sok');const min=+o.querySelector('#smn').value;if(!(min>0)){alert('時間を入れてね');return}b.disabled=true;
    try{const ok=await addSales({rid:pre.rid,src:pre.src,theme:o.querySelector('#sth').value.trim()||'営業トーク',min,score:o.querySelector('#ssc').value,note:o.querySelector('#snt').value.trim()});o.remove();if(ok!==undefined)placeSales(1)}
    catch(e){alert('記録できませんでした：'+(e.code||e.message||e)+(e.code==='permission-denied'?'\nFirestoreのルールに salesTalk を足してください。':''));b.disabled=false}}}
function salesCard(){const me0=TNm(),td=today(),k0=addD(td,-((new Date(now()).getDay()+6)%7)),mine=D.sales.filter(s=>s.uid===uid()).sort((a,b)=>b.t-a.t),wk={};
  D.sales.filter(s=>s.date>=k0).forEach(s=>{const n=s.name||'?';wk[n]=wk[n]||{m:0,n:0};wk[n].m+=+s.min||0;wk[n].n++});const rk=Object.entries(wk).sort((a,b)=>b[1].m-a[1].m);
  const h=HS()[hash(me0+td)%Math.max(1,HS().length)]||{key:'carrot',name:'キャロット'},mw=mine.filter(s=>s.date>=k0);
  return `<h3>🎙 Talkの女神の練習</h3><div class="kkhero">${heroCv(h.key)}<p><b>${E(h.name)}</b>：${mine.some(s=>s.date===td)?'今日も練習したね！ 話す力は、使うほどきたえられるよ。':`${E(me0)}さん、今日の営業トーク練習はまだだよ。Talkの女神で5分だけやってみよう！`}</p></div>
   <div class="ksnums"><div><b>${mw.length}</b>今週の回数</div><div><b>${mw.reduce((a,s)=>a+(+s.min||0),0)}</b>今週の分</div><div><b>${todayExp()}</b>今日のEXP</div></div>
   <div class="ksbar"><a class="ksbtn g sm" href="${E((ST()&&ST().talkApp)||'/talk')}" target="_blank" rel="noopener" style="text-decoration:none">🎙 Talkの女神で練習する</a><button type="button" class="ksbtn w sm" data-kksadd>＋ 練習を記録する</button></div>
   ${talkExpTable(me0,td,k0)}
   ${pracBoard(me0,td,k0)}
   ${rk.length?`<div style="font-weight:900;font-size:13.5px;margin:8px 0 4px">🏆 今週の営業トーク番付（練習した分）</div><ol class="kkrank">${rk.map(([n,v],i)=>`<li>${['🥇','🥈','🥉'][i]||'・'} <b>${E(n)}</b><small>${v.n}回</small><i>${v.m}分</i></li>`).join('')}</ol>`:''}
   ${mine.length?`<details style="margin-top:6px"><summary>📒 わたしの練習（${mine.length}）</summary><ul class="ksl">${mine.slice(0,20).map(s=>`<li><b>${E(jpDay(s.date))}</b><span>${s.src==='talk'?'🎙 ':''}${E(s.theme)} ${s.min}分${s.score!=null?`　${s.score}点`:''}${s.note?`<br><small>${E(s.note)}</small>`:''}</span><small>+${s.exp}</small></li>`).join('')}</ul></details>`:''}
   ${D.err?`<div class="ksmsg">読みこめませんでした（${E(D.err)}）。Firestoreのルールを貼りかえると直ります。</div>`:''}
   <div class="ksnote" style="margin:6px 0 0">EXP：ロープレ・本番は1分＝1EXP（5〜30）、点数80点以上＋20・60点以上＋10（1日${SXP_DAY}まで）。準備・強み・ネタなどは1分＝1EXP＋1回＝2EXP（1日${PXP_DAY}まで）。「💪 自分のトレーニング」の冒険者（根性）に入ります。</div>`}
// v238 表とグラフ：だれが・いつ・どの種類を・何分・何回（トレーナー全員と代表者が見られる）
function pracBoard(me0,td,k0){const mo=td.slice(0,7),d14=addD(td,-13),P={},day={},cats=new Set();
  D.sales.forEach(s=>{const n=s.name||'?',c=catOf(s),m=+s.min||0,k=+s.n||(s.src==='prac'?0:1),dt=String(s.date||'');
    const r=P[n]=P[n]||{d:0,w:0,m:0,wn:0,c:{},sp:{}};if(dt===td)r.d+=m;if(dt>=k0){r.w+=m;r.wn+=k;(r.c[c]=r.c[c]||{m:0,n:0});r.c[c].m+=m;r.c[c].n+=k}if(dt.slice(0,7)===mo)r.m+=m;
    if(dt>=d14&&dt<=td){r.sp[dt]=(r.sp[dt]||0)+m;const x=day[dt]=day[dt]||{};x[c]=(x[c]||0)+m;cats.add(c)}});
  const L=Object.entries(P).sort((a,b)=>b[1].w-a[1].w);if(!L.length)return '';
  const ks=Array.from({length:14},(_,i)=>addD(td,i-13)),tot=ks.map(k=>Object.values(day[k]||{}).reduce((a,v)=>a+v,0)),mx=Math.max(30,...tot),W=320,H=130,bw=(W-10)/14,cl=Object.keys(PCAT).filter(c=>cats.has(c));
  const bars=ks.map((k,i)=>{let y=H-18;const x=5+i*bw;return Object.keys(PCAT).map(c=>{const v=(day[k]||{})[c]||0;if(!v)return '';const h=Math.max(2,v/mx*(H-36));y-=h;return `<rect x="${(x+2).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw-4).toFixed(1)}" height="${h.toFixed(1)}" fill="${PCOL[c]}"><title>${E(jpDay(k))} ${E(PCAT[c])} ${v}分</title></rect>`}).join('')+(tot[i]?`<text x="${(x+bw/2).toFixed(1)}" y="${(y-3).toFixed(1)}" text-anchor="middle" font-size="9" fill="#2f4a17">${tot[i]}</text>`:'')+`<text x="${(x+bw/2).toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="9" fill="#5d7343">${+k.slice(8)}</text>`}).join('');
  const spark=sp=>{const v=ks.map(k=>sp[k]||0),m=Math.max(10,...v);return `<svg viewBox="0 0 70 18" width="70" height="18" aria-hidden="true">${v.map((x,i)=>x?`<rect x="${i*5}" y="${(18-Math.max(1.5,x/m*17)).toFixed(1)}" width="4" height="${Math.max(1.5,x/m*17).toFixed(1)}" fill="#4f7d2a"/>`:'').join('')}</svg>`};
  return `<div class="kkpb"><div class="kktxh">📊 練習の表とグラフ <small>名前・種類・分・回数</small></div>
   <div class="kkpbg"><div class="kkpbt">みんなの練習時間（14日・分）</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="14日間の練習時間（種類別）" style="width:100%;height:auto;display:block">${bars}</svg>
   <div class="kkpl">${cl.map(c=>`<span><i style="background:${PCOL[c]}"></i>${E(PCAT[c])}</span>`).join('')}</div></div>
   <table class="kkpt"><thead><tr><th>トレーナー</th><th>今日</th><th>今週</th><th>今月</th></tr></thead><tbody>${L.map(([n,r])=>`<tr class="${nmKey(n)===nmKey(me0)?'me':''}"><td><b>${E(n)}</b><br>${spark(r.sp)}</td><td>${r.d}分</td><td>${r.w}分<br><small>${r.wn}回</small></td><td>${r.m}分</td></tr>
    <tr class="kkpc${nmKey(n)===nmKey(me0)?' me':''}"><td colspan="4">${Object.keys(PCAT).filter(c=>r.c[c]).map(c=>`<span style="border-color:${PCOL[c]}">${E(PCAT[c])} ${r.c[c].m}分・${r.c[c].n}回</span>`).join('')||'<small>今週はまだありません</small>'}</td></tr>`).join('')}</tbody></table>
   <div class="ksnote" style="margin:4px 0 0">今週＝月曜から。グラフの数字はその日の合計（分）。小さなグラフは14日間のその人の練習です。</div></div>`}
// v212 管理ページだけ：Talkの女神（営業トーク練習）でもらったEXPを、トレーナーごとにはっきり見せる
function talkExpTable(me0,td,k0){const mo=td.slice(0,7),T={};D.sales.forEach(s=>{const n=s.name||'?',x=+s.exp||0;const r=T[n]=T[n]||{d:0,w:0,m:0,a:0,n:0};r.a+=x;r.n++;if(s.date===td)r.d+=x;if(s.date>=k0)r.w+=x;if(String(s.date||'').slice(0,7)===mo)r.m+=x});
  const L=Object.entries(T).sort((a,b)=>b[1].a-a[1].a);if(!L.length)return '';const sum=L.reduce((a,[,r])=>a+r.a,0);
  return `<div class="kktx"><div class="kktxh">🎙 Talkの女神でもらったEXP <small>トレーナーだけに見えます</small></div>
   <table><thead><tr><th>トレーナー</th><th>今日</th><th>今週</th><th>今月</th><th>合計</th></tr></thead><tbody>${L.map(([n,r])=>`<tr class="${n===me0?'me':''}"><td>${E(n)}</td><td>${r.d}</td><td>${r.w}</td><td>${r.m}</td><td><b>${r.a}</b></td></tr>`).join('')}</tbody>
   <tfoot><tr><td>みんなの合計</td><td></td><td></td><td></td><td><b>${sum}</b></td></tr></tfoot></table>
   ${talkGrowth(L.map(([n])=>n),me0,td,k0)}
   <div class="ksnote" style="margin:4px 0 0">ゲストの画面（キタ酒場など）では「${TALK_LABEL}」とだけ出ます。営業の練習だとは分かりません。</div></div>`}
// v222 MITSUさん：練習の回数・時間・何をやったか・どう伸びているかを、トレーナー全員と代表者が見られるように
function talkGrowth(names,me0,td,k0){const by={};D.sales.forEach(s=>{(by[s.name||'?']=by[s.name||'?']||[]).push(s)});
  const avg=a=>{const v=a.map(s=>+s.score).filter(x=>x>0);return v.length?Math.round(v.reduce((p,q)=>p+q,0)/v.length):null};
  return `<div class="kktg"><div class="kktxh">📈 練習の中身と成長 <small>回数・時間・点数</small></div>${names.map(n=>{const a=(by[n]||[]).slice().sort((x,y)=>(y.t||0)-(x.t||0)),w=a.filter(s=>s.date>=k0),p4=a.filter(s=>s.date<k0&&s.date>=addD(k0,-28));
    const aw=avg(w),ap=avg(p4),tr=aw!=null&&ap!=null?(aw>ap?`<b class="up">↗ +${aw-ap}点</b>`:aw<ap?`<b class="dn">↘ ${aw-ap}点</b>`:'→ 同じ'):'';
    const mn=w.reduce((p,s)=>p+(+s.min||0),0),all=a.reduce((p,s)=>p+(+s.min||0),0);
    return `<details class="${n===me0?'me':''}"><summary><b>${E(n)}</b><span>今週 ${w.length}回・${mn}分${aw!=null?`・平均${aw}点`:''} ${tr}</span></summary>
     <div class="kktgb">これまで ${a.length}回・${all}分　／　前の4週の平均 ${ap!=null?ap+'点':'—'}</div>
     <ul>${a.slice(0,6).map(s=>`<li><small>${E(jpDay(s.date))}</small> ${E(s.theme||'練習')} <span>${+s.min||0}分${s.score!=null&&s.score!==''?`・${E(s.score)}点`:''}</span></li>`).join('')||'<li>まだありません</li>'}</ul></details>`}).join('')}</div>`}
// スタッフルームの「📋 タスク」タブに、営業トーク練習のカードを入れる
function placeSales(force){if(tab!=='kqstaff'||!isTr())return;const sel=document.querySelector('.ks .kstabs [data-sub="task"][aria-selected="true"]');let c=document.getElementById('kksal');
  if(!sel){if(c)c.remove();return}const ks=document.querySelector('.ks');if(!ks)return;
  if(!c){c=document.createElement('div');c.id='kksal';c.className='ksc kksal';const ai=ks.querySelector('.tkai');if(ai)ai.after(c);else ks.appendChild(c);force=1}
  if(force){c.innerHTML=salesCard();const b=c.querySelector('[data-kksadd]');if(b)b.onclick=()=>salesForm()}
  if(Date.now()-D.at>60000&&!D.busy)load().then(()=>{const x=document.getElementById('kksal');if(x){x.innerHTML=salesCard();const b=x.querySelector('[data-kksadd]');if(b)b.onclick=()=>salesForm()}})}

// ---------- 🤖 入口（管理タブ）と、十勇士の1日1回の声かけ ----------
function placeGo(){if(tab!=='guild'||!isTr())return;const v=document.getElementById('view');if(!v||document.getElementById('kkgo'))return;
  const st=ST(),c=st&&st.coach?st.coach():null,mine=st&&st.tasks?st.tasks().filter(t=>t.st!=='done'&&String(t.who||'').replace(/[\s　]/g,'')===TNm().replace(/[\s　]/g,'')):[];
  const late=mine.filter(t=>t.due&&t.due<today()).length;
  const b=document.createElement('button');b.type='button';b.id='kkgo';b.className='kkgo';
  b.innerHTML=`${heroCv(c?c.hero:'broccoli',54)}<span><b>🤖 AI議事録＋タスクサポート${mine.length?`<em class="g">わたしのタスク${mine.length}</em>`:''}${late?`<em>期限すぎ${late}</em>`:c&&c.mood==='nudge'?'<em>声かけ</em>':''}</b><small>${c?E((hName(c.hero)+'：'+c.lines[0]).slice(0,80)):'Talkの女神の会議トーク → 議事録＋タスク（だれが・いつまでに）。お野菜十勇士が完了まで見守ります'}</small></span><i>›</i>`;
  b.onclick=()=>{if(st&&st.open)st.open('task')};
  const s=document.getElementById('ksgo');if(s&&s.parentNode===v)s.after(b);else v.insertBefore(b,v.firstChild)}
function daily(){if(!isTr())return;const st=ST(),c=st&&st.coach?st.coach():null;if(!c||c.mood==='ok')return;const k='kq-kknudge';if(lsGet(k,'')===today())return;lsPut(k,today());
  const o=ov(`<div style="text-align:center">${heroCv(c.hero,110)}<h3>${E(hName(c.hero))}より（タスクの見守り）</h3></div><ul style="font-size:15px;line-height:1.75;padding-left:20px">${c.lines.map(l=>`<li>${E(l)}</li>`).join('')}</ul><div class="row"><button type="button" class="on" data-go>📋 タスクを見る（${c.n}）</button></div>`);
  o.querySelector('[data-go]').onclick=()=>{o.remove();st.open('task')}}

// ---------- Talkの女神から受け取る ----------
const dec64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return JSON.parse(new TextDecoder().decode(u))};
(function grab(){try{const u=new URL(location.href),q=u.searchParams;let d=null;
  if(q.get('sales'))d=dec64(q.get('sales'));else if(q.get('talk')&&q.get('type')==='sales')d={theme:q.get('theme'),min:q.get('min'),score:q.get('score'),note:q.get('note'),id:q.get('id')};
  if(!d)return;sessionStorage.setItem('kq-salesin',JSON.stringify(d));['sales','talk','type','theme','min','score','note','id','from'].forEach(k=>q.delete(k));history.replaceState(null,'',u.pathname+(q.toString()?'?'+q:'')+u.hash)}catch(e){console.warn('sales in',e)}})();
let gotIn=false;
// v219 MITSUさん「自動的に送信する仕組みにして」：とどいた練習は、ボタンを押さなくても自動で記録してEXP（同じIDは1回だけ）
async function useInbound(){let d=null;try{d=JSON.parse(sessionStorage.getItem('kq-salesin')||'null')}catch(e){}if(!d||!isTr())return false;sessionStorage.removeItem('kq-salesin');gotIn=true;
  const items=(Array.isArray(d)?d:Array.isArray(d.items)?d.items:[d]).slice(0,30);let n=0,x0=D.sales.filter(s=>s.uid===uid()&&s.date===today()).reduce((a,s)=>a+(+s.exp||0),0);
  const miss=new Set();
  for(const it of items){if(it&&it.nm&&nmKey(it.nm)!==nmKey(TNm()))miss.add(String(it.nm).slice(0,30));
    try{if(await addSales({src:'talk',rid:it.id,theme:it.theme||it.title,min:it.min,score:it.score,note:it.note,cat:it.cat,n:it.n,day:it.day,nm:it.nm},1))n++}catch(e){console.warn('sales auto',e);if(e&&e.code==='permission-denied'){say('営業トーク練習を保存できませんでした（Firestoreのルールの貼りかえが必要です）');break}}}
  const x1=D.sales.filter(s=>s.uid===uid()&&s.date===today()).reduce((a,s)=>a+(+s.exp||0),0);
  if(ST()&&ST().open)ST().open('task');
  if(n){const h=HS()[hash(TNm()+today())%Math.max(1,HS().length)]||{key:'carrot',name:'キャロット'};
    const o=ov(`<div style="text-align:center">${heroCv(h.key,110)}<h3>${E(h.name)}より</h3><p style="font-size:15px;line-height:1.7">🎙 Talkの女神の練習が<b>${n}件</b>とどいたよ！<br>${E(TNm())}さんの練習として自動で記録しておいたよ。話す力、どんどんきたえよう！</p>${miss.size?`<p class="ksmsg" style="text-align:left">⚠️ Talkの女神では「${E([...miss].join('、'))}」さんの練習でした。キタエルにログインしている人（${E(TNm())}さん）とちがいます。本人のスマホで練習・送信してください。</p>`:''}<p style="font-size:20px;font-weight:900;color:#1f6a40">+${Math.max(0,x1-x0)} EXP</p><button type="button" class="ksbtn g" data-ok>やったね！</button></div>`);o.querySelector('[data-ok]').onclick=()=>o.remove()}
  else say('この練習はもう記録されています');
  return true}

window.KQ_SALES={add:addSales,form:salesForm,load:()=>load(1),list:()=>D.sales.slice()};
const _r=render;render=function(){const r=_r.apply(this,arguments);try{placeGo();placeSales(1)}catch(e){console.warn(e)}return r};
// スタッフルームはボタンを押すたびに描きなおすので、見はって入れなおす
try{const vw=document.getElementById('view');if(vw)new MutationObserver(()=>{if(tab==='kqstaff'&&!document.getElementById('kksal'))try{placeSales(1)}catch(e){}}).observe(vw,{childList:true})}catch(e){}
let tries=0;const iv=setInterval(()=>{if(++tries>60){clearInterval(iv);return}if(!isTr())return;clearInterval(iv);
  (ST()&&ST().ready?ST().ready():Promise.resolve()).catch(()=>{}).then(()=>load()).then(()=>{const g=document.getElementById('kkgo');if(g)g.remove();placeGo();if(sessionStorage.getItem('kq-salesin'))useInbound();else if(!gotIn&&tab==='guild')setTimeout(daily,1500)})},2500);
render();
})();
