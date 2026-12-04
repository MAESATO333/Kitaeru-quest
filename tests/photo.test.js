// 2026-12-04 MITSUさん「次回から不具合は出ない？未来の不具合の可能性含めて修正して」：📷 写真館をみんなで1つに（photofs.js の KQP）
// 前は写真が投稿した端末の中（localStorage 'kq-photos'）だけで、ほかの人には見えなかった（blog・掲示板と同じ）。
// GitHubの公開の前に必ず動く。1つでも ✗ なら公開しない。動かし方：TZ=Asia/Tokyo node tests/photo.test.js
const assert=require('assert');const fs=require('fs');const path=require('path');const vm=require('vm');
let ok=0,ng=0;const Q=[];const t=(name,fn)=>Q.push([name,fn]);
const src=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const P=src('photofs.js'),H=src('index.html');
function boot(auth,docs){const calls=[];const marks={};
  const coll=()=>{const q={orderBy:()=>q,startAfter:()=>q,limit:n=>{q.n=n;return q},get:()=>{calls.push({get:q.n});return Promise.resolve({docs:docs.slice(0,q.n).map(d=>({id:d.id,data:()=>d}))})}};return q};
  const fs_={collection:c=>{calls.push({col:c});return coll()},doc:p=>({set:d=>{calls.push({set:p,d});return Promise.resolve()},update:d=>{calls.push({upd:p,d});return Promise.resolve()},delete:()=>{calls.push({del:p});return Promise.resolve()}})};
  const fb=()=>fs_;fb.FieldValue={arrayUnion:x=>({au:x})};
  const w={AUTH:auth,firebase:{apps:[1],firestore:fb},kqFresh:k=>k in marks,kqMark:k=>{marks[k]=1},kqAuto:()=>{},toast:()=>{},console};
  w.firebase.firestore.FieldValue=fb.FieldValue;w.window=w;vm.createContext(w);vm.runInContext(P,w);return {K:w.KQP,calls}}
const TR={on:true,user:{uid:'tr1'},role:'trainer',name:'佐々木美香'},G={on:true,user:{uid:'g1'},role:'member',name:'ユウコ'},G2={on:true,user:{uid:'g2'},role:'member',name:'ナオコ'};
const J='data:image/jpeg;base64,AAAA';
const D=[{id:'a',uid:'g1',nm:'ユウコ',byT:'',cap:'できた',img:J,vid:false,love:[],t:3},{id:'b',uid:'tr2',nm:'川満由希夫',byT:'川満由希夫',cap:'',img:J,vid:false,love:[],t:2}];
t('ゲストが投稿すると photo/{id} に1件（名前は名簿の自分の名前・項目は決まった8つだけ）',async()=>{const {K,calls}=boot(G,[]);await K.put({cap:'できた！',src:J});const s=calls.find(c=>c.set);
  assert.ok(s.set.startsWith('photo/'));assert.strictEqual(s.d.nm,'ユウコ');assert.strictEqual(s.d.uid,'g1');assert.strictEqual(s.d.byT,'');assert.deepStrictEqual(Object.keys(s.d).sort(),['byT','cap','img','love','nm','t','uid','vid'])});
t('ゲストは「トレーナーとして」投稿できない（byT は空になる）',async()=>{const {K,calls}=boot(G,[]);await K.put({byT:'川満由希夫',src:J});assert.strictEqual(calls.find(c=>c.set).d.byT,'')});
t('トレーナーはトレーナーとして投稿できる',async()=>{const {K,calls}=boot(TR,[]);await K.put({byT:'佐々木美香',src:J});assert.strictEqual(calls.find(c=>c.set).d.byT,'佐々木美香')});
t('動画は印だけ（写真の中身は送らない）',async()=>{const {K,calls}=boot(G,[]);await K.put({vid:true,src:''});const d=calls.find(c=>c.set).d;assert.strictEqual(d.vid,true);assert.strictEqual(d.img,'')});
t('ほかのゲスト・トレーナーの写真も読める（みんなで1つ）',async()=>{const {K}=boot(G2,D);await K.load(true);assert.deepStrictEqual(K.list.map(x=>x.id),['a','b']);assert.strictEqual(K.list[0].name,'ユウコ')});
t('読むのは新しい順に12件だけ（全件読みしない）',async()=>{const {K,calls}=boot(G,Array.from({length:40},(_,i)=>({id:'x'+i,t:40-i,img:J})));await K.load(true);assert.strictEqual(K.list.length,12);assert.ok(K.more);assert.ok(calls.every(c=>!('get' in c)||c.get<=12))});
t('同じ時間帯に2回読まない',async()=>{const {K,calls}=boot(G,D);await K.load();await K.load();assert.strictEqual(calls.filter(c=>'get' in c).length,1)});
t('愛だね！は自分を1人足すだけ・自分の投稿には押せない',async()=>{const {K,calls}=boot(G,D);await K.load(true);assert.strictEqual(await K.love('a'),false);assert.strictEqual(await K.love('b'),true);const u=calls.find(c=>c.upd);assert.deepStrictEqual(Object.keys(u.d),['love'])});
t('消せるのは投稿した本人とトレーナーだけ',async()=>{const {K}=boot(G2,D);await K.load(true);let e=null;try{await K.del('a')}catch(x){e=x}assert.ok(e&&e.code==='not-own');
  const b=boot(TR,D);await b.K.load(true);await b.K.del('a');assert.ok(b.calls.some(c=>c.del==='photo/a'))});
t('ポーリングしない（setInterval・onSnapshot を使わない）',()=>{assert.ok(!/setInterval|onSnapshot/.test(P))});
t('index.html：ログイン中の一覧・投稿・消す・愛だね！は KQP（Firestore）を使い、端末の中には入れない',()=>{assert.ok(H.includes('<script src="photofs.js"></script>'));
  assert.ok(/if\(pShared\(\)\)\{sb\.disabled=true;[^]*?await KQP\.put\(/.test(H));assert.ok(/else\{if\(vurl\)PVID\[x\.id\]=vurl;PH\.push\(x\)/.test(H));
  assert.ok(H.includes("SH?(KQP.list||[])"));assert.ok(H.includes('await KQP.del(x.id)'));assert.ok(H.includes('await KQP.love(x.id)'));assert.ok(H.includes('if(SH)KQP.load()'))});
t('前の版の写真は［☁ みんなに見えるようにする］でも移せる',()=>{assert.ok(H.includes('id="phmove"'));assert.ok(H.includes('async function kqPhMove(L)'))});
t('アプリのキャッシュに photofs.js が入っている',()=>{assert.ok(src('sw.js').includes("'photofs.js'"))});
(async()=>{for(const [name,fn] of Q){try{await fn();ok++;console.log('✓',name)}catch(e){ng++;console.log('✗',name,'\n   ',e.message)}}console.log(`\n${ok}項目OK / ${ng}項目NG`);process.exit(ng?1:0)})();
