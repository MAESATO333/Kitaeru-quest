// ===== 📝 ゲストの上の［宿題］の数字の数え方（2026-12-03 MITSUさん「一回やったら数字は消える」「5個出ているのに2」）=====
// ここだけで数える（hw.js の数字・見出し・カードの「今日の分はやりました」は全部これを使う）。
// テスト：tests/hwcount.test.js（GitHubの公開の前に必ず通る。通らなければ公開しない）。数え方を変える時は、テストとマニュアル（CLAUDE.md「宿題の数字の数え方」）も同じPRで直す。
//
// 数字 ＝ いま出ている宿題（担当トレーナーと代表者の分・期限内・終わっていない）のうち、「いまの区切り」でまだやっていないものの数。
//   やる回数のめやす（宿題の1行目「🔁 やる回数のめやす：…」）で区切りを決める：
//     めやすなし・毎日1回 → 今日1回やったら、今日は数えない（あしたの0時にまた数える）
//     1日2回            → 今日2回やったら数えない
//     週に3回 / 週に1回  → 今週（月曜はじまり）に3回 / 1回やったら、今週は数えない
//     期限までに1回      → 1回やったら、もう数えない
//   ぜんぶやったら数字は出ない（［宿題］だけ）。
(function(root){
const D=864e5;
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const week0=t=>{const d=new Date(day0(t));const w=(d.getDay()+6)%7;return d.getTime()-w*D};// 月曜の0時
function freq(text){const m=String(text||'').match(/🔁 やる回数のめやす：([^（\n]+)/);return m?m[1].trim():''}
// その宿題の「いまの区切り」で、あと何回やるか（0 ならやった）
function need(h,R,now){now=now||Date.now();const rs=(R||[]).filter(r=>r&&r.hid===h.id).map(r=>+r.t||0);const f=freq(h.text);
 const since=(f==='週に3回'||f==='週に1回')?week0(now):f==='期限までに1回'?0:day0(now);
 const want=f==='1日2回'?2:f==='週に3回'?3:1;
 const n=rs.filter(t=>t>=since).length;return Math.max(0,want-n)}
const todo=(h,R,now)=>need(h,R,now)>0;
const yet=(L,R,now)=>(L||[]).filter(h=>todo(h,R,now)).length;
// 区切りの名前（カードの「✅ 今日の分はやりました」に使う）
const per=h=>{const f=freq(h&&h.text);return (f==='週に3回'||f==='週に1回')?'今週':f==='期限までに1回'?'':'今日'};
const api={freq,need,todo,yet,per,week0,day0};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.kqHwCount=api;
})(typeof window!=='undefined'?window:this);
