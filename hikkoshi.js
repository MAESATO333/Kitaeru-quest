// 📦 自動の引っこし（2026-12-04 MITSUさん「次回から不具合は出ない？未来の不具合の可能性含めて修正して」）
//   前の版で「その端末の中だけ」に保存していた blog の記事・掲示板の書きこみ・写真館の写真を、
//   ログインした時に自動でみんなの所（Firestore blog・board・photo）へ移す。ボタンを押し忘れても、ほかの人に見えないままにならない。
//   ・移すのは「その人が書いたもの」だけ（名前が名簿の自分の名前と同じもの）。スタジオのタブレットなど、ほかの人が書いたものは
//     勝手に自分の名前で出さない（今まで通り、それぞれの画面の［☁ みんなに見えるようにする］で移せる）。
//   ・移せたものは、その端末から消す（2回移さない）。ルールが入っていない（permission-denied）時は、そこでやめて次に開いた時にまた試す。
//   ・読みこみは0回（書きこみだけ。端末に何も残っていなければ何もしない）。AIなし・費用0。
(function(){
const nz=s=>String(s||'').replace(/[\s　]/g,'');
const H={running:0,last:null};
const L=()=>window.kqLocal||{blog:()=>[],board:()=>[],ph:()=>[]};
const myN=()=>nz(window.AUTH&&AUTH.name);
const isTr=()=>!!(window.AUTH&&AUTH.on&&(AUTH.role==='trainer'||AUTH.owner));
const trNames=()=>{try{return (TRAINERS||[]).map(nz)}catch(e){return []}};
// その人が書いたものか：トレーナーは名前が自分と同じものだけ。ゲストは、トレーナーの名前で書かれていないもの（ゲストのスマホはその人のもの）
function mine(name,byT){const me=myN();if(!me&&!(window.AUTH&&AUTH.owner))return false;
  if(byT)return nz(byT)===me;if(nz(name)===me)return true;if(isTr())return false;
  const n=nz(name);return !trNames().includes(n)}
H.mine=mine;
async function moveBlog(){const r={ok:0,left:0,stop:0};if(!(window.KQG&&KQG.on()&&KQG.can()))return r;
  for(const x of L().blog().slice()){if(!(AUTH.owner||mine(x.tn,'')))continue;
    try{const y=await KQG.put({hk:!!x.hk,title:x.title,body:x.body||'',img:x.img||'',link:x.link||'',vid:!!x.vid});S.blog=L().blog().filter(z=>z!==x);save();r.ok++}
    catch(e){console.warn('hikkoshi blog',e);r.left++;if(e&&e.code==='permission-denied'){r.stop=1;break}}}
  return r}
async function moveBoard(){const r={ok:0,left:0,stop:0};if(!(window.KQB&&KQB.on()))return r;
  for(const x of L().board().slice()){const by=(x.byT&&x.byT!=='健康管理室')?x.byT:'';if(!mine(x.name,by))continue;
    try{await KQB.put({byT:isTr()?x.byT:null,hk:isTr()&&!!x.hk,anon:!!x.anon,cat:(x.cat==='gift'&&!isTr())?'etc':x.cat,text:x.text||'',img:x.img||'',vid:!!x.vid});S.board=L().board().filter(y=>y!==x);save();r.ok++}
    catch(e){console.warn('hikkoshi board',e);r.left++;if(e&&e.code==='permission-denied'){r.stop=1;break}}}
  return r}
async function movePhoto(){const r={ok:0,left:0,stop:0};if(!(window.KQP&&KQP.on()&&window.kqPhMove))return r;
  const P=L().ph().filter(x=>x.st==='ok'&&x.kind!=='video'&&mine(x.name,x.byT||''));if(!P.length)return r;
  const k=await kqPhMove(P);r.ok=k.ok;r.left=k.ng;return r}
// ログインした時に1回だけ（同じ画面のあいだは2回動かない）
H.run=async function(){if(H.running)return H.last;if(!(window.AUTH&&AUTH.on&&AUTH.user))return null;
  let n=0;try{n=L().blog().length+L().board().length+L().ph().filter(x=>x.st==='ok'&&x.kind!=='video').length}catch(e){return null}
  if(!n)return null;H.running=1;
  const res={blog:await moveBlog(),board:await moveBoard(),photo:await movePhoto()};H.last=res;
  const msg=[res.blog.ok?`blogの記事${res.blog.ok}本`:'',res.board.ok?`掲示板の書きこみ${res.board.ok}件`:'',res.photo.ok?`写真館の写真${res.photo.ok}枚`:''].filter(Boolean);
  if(msg.length)try{toast(`📦 この端末だけにあった${msg.join('・')}を、みんなに見えるようにしました`)}catch(e){}
  try{if(window.bgList&&tab==='blog')bgList();if(window.bList&&tab==='board')bList();if(window.phList&&tab==='photo')phList();if(window.kqBlogLine)kqBlogLine()}catch(e){}
  return res};
window.kqHikkoshi=H;
})();
