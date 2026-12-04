// 2026-12-04 MITSUさん「次回から不具合は出ない？」：前の版で端末の中だけに残った blog・掲示板・写真館を、ログインした時に自動でみんなの所へ（hikkoshi.js）
// 今朝のblog（ボタンを押すまで、ゲストに見えなかった）の再発防止。動かし方：TZ=Asia/Tokyo node tests/hikkoshi.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');const vm=require('vm');
let ok=0,ng=0;const Q=[];const t=(name,fn)=>Q.push([name,fn]);
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const HK=src('hikkoshi.js'),H=src('index.html');
const J='data:image/jpeg;base64,AAAA';
function boot(auth,st,opt={}){const put={blog:[],board:[],photo:[]};let saves=0;const toasts=[];
  const mk=(k,can=true)=>({on:()=>true,can:()=>can,put:async x=>{if(opt.deny)throw {code:'permission-denied'};put[k].push(x);return {id:'n'+put[k].length}}});
  const w={AUTH:auth,TRAINERS:['前里光秀','川満由希夫','佐々木美香','團野有花'],S:{blog:st.blog||[],board:st.board||[]},PH:st.ph||[],save:()=>{saves++},toast:m=>toasts.push(m),console,tab:'feed'};
  w.KQG=mk('blog',!!(auth.role==='trainer'||auth.owner));w.KQB=mk('board');w.KQP=mk('photo');
  w.window=w;vm.createContext(w);
  vm.runInContext(`function BLOG(){S.blog=S.blog||[];return S.blog}function BOARD(){S.board=S.board||[];return S.board}function phSave(){}
    async function kqPhMove(L){let ok=0,ng=0;for(const x of L){try{await KQP.put({cap:x.cap,src:x.src});PH=PH.filter(y=>y!==x);ok++}catch(e){ng++;if(e&&e.code==='permission-denied')break}}return {ok,ng}}window.kqPhMove=kqPhMove;window.kqLocal={blog:()=>BLOG(),board:()=>BOARD(),ph:()=>PH};`,w);
  vm.runInContext(HK,w);return {w,put,toasts,get saves(){return saves},PH:()=>vm.runInContext('PH',w)}}
const OWN={on:true,user:{uid:'own'},role:'trainer',owner:true,name:'前里光秀'},TR={on:true,user:{uid:'tr1'},role:'trainer',name:'佐々木美香'},G={on:true,user:{uid:'g1'},role:'member',name:'ユウコ'};
t('今朝の場合：代表者がログインすると、端末の中の記事が自動でみんなのblogへ移り、端末からは消える',async()=>{const b=boot(OWN,{blog:[{id:1,t:1,tn:'川満由希夫',title:'今朝のblog',body:'本文'}]});
  const r=await b.w.kqHikkoshi.run();assert.strictEqual(r.blog.ok,1);assert.strictEqual(b.put.blog[0].title,'今朝のblog');assert.strictEqual(b.w.S.blog.length,0);assert.ok(b.toasts[0].includes('blogの記事1本'))});
t('トレーナーは自分の名前の記事だけ移す（ほかの人の記事を自分の名前で出さない）',async()=>{const b=boot(TR,{blog:[{id:1,tn:'佐々木 美香',title:'わたし'},{id:2,tn:'川満由希夫',title:'ほかの人'}]});
  await b.w.kqHikkoshi.run();assert.deepStrictEqual(b.put.blog.map(x=>x.title),['わたし']);assert.deepStrictEqual(b.w.S.blog.map(x=>x.title),['ほかの人'])});
t('ゲストは記事を移さない（blogを書けるのはトレーナーと代表者だけ）',async()=>{const b=boot(G,{blog:[{id:1,tn:'ユウコ',title:'x'}]});await b.w.kqHikkoshi.run();assert.strictEqual(b.put.blog.length,0)});
t('掲示板：ゲストのスマホの自分の書きこみは移す・トレーナーの名前の書きこみは移さない',async()=>{const b=boot(G,{board:[{id:1,name:'ゲスト会員',text:'宿題がんばった',cat:'hw'},{id:2,name:'川満由希夫',byT:'川満由希夫',text:'トレーナー',cat:'etc'},{id:3,name:'ユウコ',cat:'gift',text:'差し入れ'}]});
  const r=await b.w.kqHikkoshi.run();assert.strictEqual(r.board.ok,2);assert.deepStrictEqual(b.put.board.map(x=>x.text),['宿題がんばった','差し入れ']);assert.strictEqual(b.put.board[1].cat,'etc');assert.strictEqual(b.put.board[0].byT,null);assert.deepStrictEqual(b.w.S.board.map(x=>x.id),[2])});
t('写真館：自分の写真だけ移す・動画は移さない',async()=>{const b=boot(TR,{ph:[{id:1,st:'ok',kind:'image',name:'佐々木美香',byT:'佐々木美香',src:J,cap:'a'},{id:2,st:'ok',kind:'image',name:'x',byT:'川満由希夫',src:J},{id:3,st:'ok',kind:'video',byT:'佐々木美香'}]});
  const r=await b.w.kqHikkoshi.run();assert.strictEqual(r.photo.ok,1);assert.deepStrictEqual(b.PH().map(x=>x.id),[2,3])});
t('ルールが入っていない時（permission-denied）は消さずに残す（次に開いた時にまた試す）',async()=>{const b=boot(OWN,{blog:[{id:1,title:'a'},{id:2,title:'b'}]},{deny:true});const r=await b.w.kqHikkoshi.run();
  assert.strictEqual(r.blog.ok,0);assert.strictEqual(r.blog.stop,1);assert.strictEqual(b.w.S.blog.length,2);assert.strictEqual(b.toasts.length,0)});
t('端末に何も残っていなければ何もしない（読みこみ・書きこみ0回）',async()=>{const b=boot(OWN,{});assert.strictEqual(await b.w.kqHikkoshi.run(),null);assert.strictEqual(b.put.blog.length+b.put.board.length+b.put.photo.length,0)});
t('ログインしていない見本の画面では動かない',async()=>{const b=boot({on:true,user:null,role:null},{blog:[{id:1,title:'a'}]});assert.strictEqual(await b.w.kqHikkoshi.run(),null)});
t('同じ画面のあいだに2回動かない（2重に投稿しない）',async()=>{const b=boot(OWN,{blog:[{id:1,title:'a'}]});const p1=b.w.kqHikkoshi.run(),p2=b.w.kqHikkoshi.run();await p1;await p2;assert.strictEqual(b.put.blog.length,1)});
t('index.html：ログインした時（名簿を読んだ後）に自動で動く・アプリのキャッシュにも入っている',()=>{assert.ok(H.includes('<script src="hikkoshi.js"></script>'));assert.ok(/applyRole\(\);\n.*kqHikkoshi\.run\(\)/.test(H));assert.ok(src('sw.js').includes("'hikkoshi.js'"))});
t('読みこみをしない（get・onSnapshot・setInterval を使わない）',()=>{assert.ok(!/\.get\(|onSnapshot|setInterval/.test(HK))});
(async()=>{for(const [name,fn] of Q){try{await fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}}console.log(`\n${ok}項目OK / ${ng}項目NG`);process.exit(ng?1:0)})();
