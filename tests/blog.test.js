// 2026-12-04 MITSUさん「blogを更新したが、ゲスト・ほかのトレーナーに表示されない（掲示板に貼った分は見える）」のテスト
// 原因：blogの記事が書いた端末の中（localStorage の S.blog）だけだった。→ ログイン中は Firestore blog に置く（blogfs.js の KQG）
// GitHubの公開の前に必ず動く。1つでも ✗ なら公開しない。動かし方：TZ=Asia/Tokyo node tests/blog.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');const vm=require('vm');
let ok=0,ng=0;const Q=[];const t=(name,fn)=>Q.push([name,fn]);
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const B=src('blogfs.js'),H=src('index.html');
// blogfs.js をにせの Firebase で動かす（読む回数・書く中身を数える）
function boot(auth,docs){const calls=[];const marks={};
  const coll=()=>{const q={orderBy:()=>q,startAfter:()=>q,limit:n=>{q.n=n;return q},get:()=>{calls.push({get:q.n});return Promise.resolve({docs:docs.slice(0,q.n).map(d=>({id:d.id,data:()=>d}))})}};return q};
  const fs_={collection:c=>{calls.push({col:c});return coll()},doc:p=>({set:d=>{calls.push({set:p,d});return Promise.resolve()},delete:()=>{calls.push({del:p});return Promise.resolve()}})};
  const w={AUTH:auth,firebase:{apps:[1],firestore:()=>fs_},kqFresh:k=>k in marks,kqMark:k=>{marks[k]=1},kqAuto:()=>{},toast:()=>{},console};
  w.window=w;vm.createContext(w);vm.runInContext(B,w);return {K:w.KQG,calls,marks}}
const TR={on:true,user:{uid:'tr1'},role:'trainer',name:'佐々木美香'},G={on:true,user:{uid:'g1'},role:'member',name:'ユウコ'};
const D=[{id:'a',uid:'tr1',nm:'佐々木美香',title:'今朝のblog',body:'本文',img:'',link:'',vid:false,hk:false,t:3},{id:'b',uid:'tr2',nm:'川満由希夫',title:'前の記事',body:'',img:'',link:'',vid:false,hk:false,t:2}];

t('トレーナーが公開すると blog/{id} に1件書く（名前は名簿の自分の名前）',()=>{const {K,calls}=boot(TR,[]);return K.put({title:'今朝のblog',body:'本文',link:'https://youtu.be/x'}).then(y=>{
  const s=calls.find(c=>c.set);assert.ok(s&&s.set.startsWith('blog/'));assert.strictEqual(s.d.nm,'佐々木美香');assert.strictEqual(s.d.uid,'tr1');assert.deepStrictEqual(Object.keys(s.d).sort(),['body','hk','img','link','nm','t','title','uid','vid'])})});
t('ゲストは書けない（画面でもルールでも）',()=>{const {K}=boot(G,[]);assert.strictEqual(K.can(),false)});
t('ゲストが開くと、みんなの記事（ほかのトレーナーの分も）が読める',async()=>{const {K}=boot(G,D);await K.load(true);assert.deepStrictEqual(K.list.map(x=>x.id),['a','b']);assert.strictEqual(K.list[0].tn,'佐々木美香')});
t('読むのは新しい順に20件だけ（全件読みしない）',async()=>{const {K,calls}=boot(G,Array.from({length:50},(_,i)=>({id:'x'+i,t:50-i,title:'t'})));await K.load(true);assert.strictEqual(K.list.length,20);assert.ok(K.more);assert.ok(calls.every(c=>!('get' in c)||c.get<=20))});
t('上の「📝 blog 新着」の行は1件だけ読む・同じ時間帯に2回読まない',async()=>{const {K,calls}=boot(G,D);await K.peek();await K.peek();assert.strictEqual(calls.filter(c=>'get' in c).length,1);assert.strictEqual(calls.find(c=>'get' in c).get,1);assert.strictEqual(K.top.id,'a')});
t('リンクは https だけ（javascript: などは入れない）',()=>{const {K}=boot(TR,[]);assert.strictEqual(K.okLink('javascript:alert(1)'),'');assert.strictEqual(K.okLink('http://x.jp'),'');assert.strictEqual(K.okLink('https://youtu.be/x'),'https://youtu.be/x')});
t('消せるのは書いた本人と代表者だけ',async()=>{const {K}=boot({...TR,user:{uid:'tr9'}},D);await K.load(true);let e=null;try{await K.del('a')}catch(x){e=x}assert.ok(e&&e.code==='not-own')});
t('ポーリングしない（setInterval・onSnapshot を使わない）',()=>{assert.ok(!/setInterval|onSnapshot/.test(B))});
t('index.html：ログイン中の一覧・公開・新着は KQG（Firestore）を使う',()=>{assert.ok(H.includes('<script src="blogfs.js"></script>'));assert.ok(/function BLOGV\(\)\{return gShared\(\)\?\(KQG\.list/.test(H));
  assert.ok(H.includes('await KQG.put({hk,title:ti'));assert.ok(/function blogUnseen\(\)\{const m=me\(\);return BLOGV\(\)/.test(H));assert.ok(H.includes('if(SH)KQG.load()'))});
t('前の版で端末の中に書いた記事は［☁ みんなに見えるようにする］で移せる（押した時だけ）',()=>{assert.ok(H.includes('id="bgmove"'));assert.ok(H.includes("KQG.put({hk:!!x.hk,title:x.title"))});
t('アプリのキャッシュに blogfs.js が入っている',()=>{assert.ok(src('sw.js').includes("'blogfs.js'"))});
(async()=>{for(const [name,fn] of Q){try{await fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}}console.log(`\n${ok}項目OK / ${ng}項目NG`);process.exit(ng?1:0)})();
