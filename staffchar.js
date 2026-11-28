// 333GYM スタッフ勇者（トレーナー6人＋健康管理室）v230
// ソース: project-files kitaeru-quest/staff-chara/src（build-app.py で生成）
(function(){
// 333GYM スタッフキャラ（トレーナー6人＋健康管理室）ドット絵 24x28
// お野菜十勇士と同じ「太めの縁取り・2マスの目・ほっぺ」の絵柄。
const STAFF=(()=>{
const W=24,H=28;
const SKIN='#f3c9a2',SKD='#d9a07a',EYE='#1a1a1a',CHEEK='#f6a5b8',MOUTH='#d8485a';
function make(){const g=Array.from({length:H},()=>Array(W).fill(null));
 const R=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<W&&j>=0&&j<H)g[j][i]=c;};
 const P=(pts,c)=>pts.forEach(([x,y])=>R(x,y,1,1,c));return {g,R,P};}

// ---- 髪型 ----
const HAIR={
 short:(R,P,c)=>{R(7,7,10,3,c);R(6,8,1,4,c);R(17,8,1,4,c);P([[8,10],[11,10],[15,10]],c);},
 spiky:(R,P,c)=>{R(7,7,10,3,c);R(6,8,1,3,c);R(17,8,1,3,c);P([[7,6],[10,6],[13,6],[16,6],[8,10],[12,10],[15,10]],c);},
 long:(R,P,c)=>{R(7,7,10,3,c);R(5,8,2,10,c);R(17,8,2,10,c);P([[8,10],[9,10],[14,10],[15,10]],c);},
 bob:(R,P,c)=>{R(7,7,10,3,c);R(5,8,2,7,c);R(17,8,2,7,c);P([[8,10],[12,10],[13,10]],c);},
 pony:(R,P,c)=>{R(7,7,10,3,c);R(6,8,1,5,c);R(17,8,1,5,c);R(18,9,2,2,c);R(19,11,2,5,c);P([[8,10],[9,10],[15,10]],c);},
 tied:(R,P,c)=>{R(7,7,10,3,c);R(6,8,1,6,c);R(17,8,1,6,c);P([[9,10],[10,10],[15,10]],c);},
};

// ---- 顔 ----
function face(R,P,o={}){
 R(7,9,10,6,SKIN);R(8,15,8,1,SKIN);
 if(o.glasses){P([[8,11],[9,11],[10,11],[13,11],[14,11],[15,11],[8,12],[13,12],[10,12],[15,12],[11,11],[12,11]],o.glasses);}
 P([[9,12],[9,13],[14,12],[14,13]],EYE);
 P([[8,14],[15,14]],CHEEK);P([[11,14],[12,14]],MOUTH);
}
// ---- 体 ----
function body(R,P,c){
 const {top,top2,pants,shoe}=c;
 R(8,16,8,6,top);R(6,17,2,3,top);R(16,17,2,3,top);
 R(6,20,2,1,SKIN);R(16,20,2,1,SKIN);
 if(top2)R(10,16,4,1,top2);
 R(8,22,8,2,pants);R(8,24,3,2,pants);R(13,24,3,2,pants);
 R(7,26,4,1,shoe);R(13,26,4,1,shoe);
}
// ---- 縁取り（十勇士と同じく濃い色で外周を1マス）----
function outline(g,col){const add=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y][x])continue;
 if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>g[y+b]&&g[y+b][x+a]&&g[y+b][x+a]!=='#ffffff00'))add.push([x,y]);}
 add.forEach(([x,y])=>g[y][x]=col);}

// ---- キャラ定義 ----
const LIST=[
 {key:'kawamitsu',name:'川満由希夫',title:'ゴーヤー師範',veg:'ゴーヤー',role:'鍛える・力',tag:'#e2483d',
  line:'苦い時こそ、いちばん伸びる！',
  draw(R,P){
   face(R,P);HAIR.short(R,P,'#2b2420');
   // ゴーヤーの兜：細長くイボイボ
   const G='#4f9a2a',L='#8ccc4a',D='#2f6a1a';
   R(8,3,8,5,G);R(7,5,10,3,G);R(10,1,4,2,G);R(11,0,2,1,D);
   P([[9,4],[12,3],[14,5],[8,6],[11,6],[15,7],[13,2],[10,5]],L);P([[12,0],[13,0]],D);
   R(6,8,12,1,D);
   body(R,P,{top:'#2f7a2a',top2:'#f2c230',pants:'#33433a',shoe:'#f39a1e'});
   P([[11,18],[12,18],[11,19],[12,19]],'#f2c230'); // 胸のマーク
   // ダンベル
   const M='#7a8290',K='#3a3f4d';R(18,19,1,3,K);R(19,20,3,1,M);R(22,19,1,3,K);R(17,20,1,1,M);
  }},
 {key:'ishii',name:'石井麻美',title:'いちご隊長',veg:'いちご',role:'元気・根性',tag:'#3aa856',
  line:'あと1回！その1回が、宝石になる！',
  draw(R,P){
   face(R,P);HAIR.long(R,P,'#6b3a1e');
   // いちごのベレー帽
   const S='#e2483d',L='#ff7a6a',Y='#ffe27a',G='#3f8a2a';
   R(7,4,10,4,S);R(6,6,12,2,S);R(9,3,6,1,S);P([[8,5],[11,4],[14,6],[10,7],[16,6],[13,5]],Y);P([[9,4],[8,6]],L);
   R(10,1,4,2,G);P([[9,2],[14,2],[12,0]],G);
   body(R,P,{top:'#e2483d',top2:'#ffffff',pants:'#3a3f4d',shoe:'#ffffff'});
   P([[11,18],[12,18]],'#ffffff');
   // メガホン（応援）
   const C='#f2c230',K='#c8961a';R(18,19,1,2,C);R(19,18,2,4,C);R(21,17,2,6,C);P([[20,18],[22,17]],K);
  }},
 {key:'sasaki',name:'佐々木美香',title:'コーン博士',veg:'とうもろこし',role:'知恵・技',tag:'#e8a800',
  line:'食べ方を変えれば、体は変わる！',
  draw(R,P){
   face(R,P);HAIR.pony(R,P,'#8a4a1e');
   // とうもろこしのフード
   const Y='#f2c230',y='#ffe27a',G='#7fbf2a',D='#4f8a2a';
   R(8,2,8,6,Y);R(9,1,6,1,Y);for(let j=2;j<8;j++)for(let i=8;i<16;i++)if((i+j)%2===0)R(i,j,1,1,y);
   R(6,5,2,4,G);R(16,5,2,4,G);P([[5,7],[18,7],[6,4],[17,4]],D);R(7,8,10,1,D);
   body(R,P,{top:'#f39a1e',top2:'#fff4c0',pants:'#5a6a3a',shoe:'#f2c230'});
   // ボード（食事メモ）
   R(18,17,4,5,'#fff8ee');R(19,16,2,1,'#8a5a2a');P([[19,18],[20,18],[19,20],[20,20]],'#7fbf2a');
  }},
 {key:'kakinohana',name:'垣花 豊',title:'ナス番長',veg:'なす',role:'力・持久',tag:'#a8326a',
  line:'ドッシリ構えろ、ナスのように！',
  draw(R,P){
   face(R,P);HAIR.spiky(R,P,'#1a1a1a');
   // なすのヘルメット＋ヘタ
   const N='#6b2a7a',n='#9a4aa8',G='#3f8a2a',g='#7fbf2a';
   R(7,3,10,5,N);R(8,2,8,1,N);P([[9,3],[9,4],[10,3]],n);
   R(8,1,8,1,G);R(7,2,2,1,G);R(15,2,2,1,G);R(11,0,2,1,g);P([[10,1],[13,1]],g);
   R(6,7,12,1,'#4a1a5a');
   body(R,P,{top:'#8a3a9a',top2:'#c8a0d8',pants:'#2b2b33',shoe:'#e2483d'});
   P([[8,21],[9,21],[10,21],[11,21],[12,21],[13,21],[14,21],[15,21]],'#6b4a2b');P([[11,21],[12,21]],'#f2c230');
   // ケトルベル
   const K='#3a3f4d';R(19,17,3,1,K);P([[18,18],[22,18]],K);R(18,19,5,3,K);P([[19,20]],'#7a8290');
  }},
 {key:'sato',name:'佐藤みやこ',title:'えだまめ先生',veg:'えだまめ',role:'しなやか・技',tag:'#4f9a2a',
  line:'ゆっくり呼吸、ぷっくり笑顔！',
  draw(R,P){
   face(R,P);HAIR.tied(R,P,'#3a2418');
   // えだまめのさや（頭の上に3つの豆のお団子）
   const G='#8ccc4a',D='#4f9a2a',L='#c8ec8a';
   // えだまめのさや：横長のさやに豆が3つ
   R(6,5,12,3,D);R(5,6,1,1,D);R(18,5,1,1,D);
   [[6,3],[10,2],[14,3]].forEach(([x,y])=>{R(x,y+1,4,2,G);R(x+1,y,2,1,G);P([[x+1,y+1]],L);});
   P([[19,4]],D);
   body(R,P,{top:'#7fbf2a',top2:'#ffffff',pants:'#4f6a3a',shoe:'#ffffff'});
   // ヨガマット（丸めたもの）
   R(18,16,3,7,'#a8326a');P([[18,16],[20,22]],'#d86a9a');R(19,18,1,1,'#ffd0e0');
  }},
 {key:'maeda',name:'前田悟',title:'シイタケ師匠',veg:'しいたけ',role:'守り・持久',tag:'#3a7bea',
  line:'焦らず、じっくり、旨みを出す！',
  draw(R,P){
   face(R,P,{glasses:'#b07a3e'});HAIR.short(R,P,'#3a2a1e');
   // しいたけの笠
   const B='#8a5a2a',b='#b07a3e',W='#f2e6cc';
   R(6,4,12,4,B);R(8,2,8,2,B);R(5,6,14,2,B);
   P([[9,3],[13,4],[8,5],[15,5],[11,6],[7,7]],W);P([[10,2],[14,3]],b);
   R(5,8,14,1,'#5a3a1a');
   body(R,P,{top:'#3a7bea',top2:'#ffffff',pants:'#2b3a5a',shoe:'#ffffff'});
   // タオル
   R(18,17,2,6,'#ffffff');R(20,17,1,4,'#ffffff');P([[18,19],[18,21],[20,18]],'#bcd8f8');
  }},
 {key:'danno',name:'團野有花',title:'ミント看護師',veg:'ミント',role:'いやし・根性',tag:'#3fb0b0',nurse:true,
  line:'無理せず、ちゃんと元気になろうね。',
  draw(R,P){
   face(R,P);HAIR.bob(R,P,'#4a2a1e');
   // ナースキャップ＋ミントの葉っぱ
   const C='#ffffff',M='#3fb0a0',m='#7fdcc8';
   R(8,4,8,4,C);R(9,3,6,1,C);R(7,6,10,2,C);
   // ミントの葉っぱマーク（斜めの葉＋葉脈）
   P([[13,3],[14,3],[12,4],[13,4],[14,4],[11,5],[12,5],[13,5],[10,6],[11,6],[12,6]],M);P([[13,4],[12,5],[11,6]],m);P([[9,7]],'#4f8a2a');
   R(7,8,10,1,'#bfeee4');
   body(R,P,{top:'#ffffff',top2:'#7fdcc8',pants:'#ffffff',shoe:'#7fdcc8'});
   P([[8,16],[8,17],[15,16],[15,17]],'#7fdcc8'); // 襟
   // 聴診器
   P([[10,17],[10,18],[13,17],[13,18],[11,19],[12,19],[12,20]],'#3a3f4d');R(12,21,2,1,'#7a8290');
   // カルテ（ハート付き）
   R(18,17,4,5,'#e8f8f4');R(19,16,2,1,'#3fb0a0');P([[19,18],[21,18],[19,19],[20,19],[21,19],[20,20]],'#f27a9a');
  }},
];
// 縁取りは各キャラの持ち色で（全体は濃い緑系にそろえる）
function paint(cv,ch,scale=1){
 const {g,R,P}=make();ch.draw(R,P);outline(g,'#2a3a1e');
 cv.width=W*scale;cv.height=H*scale;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(g[y][x]){c.fillStyle=g[y][x];c.fillRect(x*scale,y*scale,scale,scale);}
}
return {LIST,paint,W,H,HAIR,face,body,make,outline};
})();

// 2026-11-26 MITSUさん「シイタケ・ゴーヤ・コーンの野菜を変えて」→ 各2案
const ALTS=(()=>{const {HAIR,face,body}=STAFF;
const dumbbell=(R,P)=>{const M='#7a8290',K='#3a3f4d';R(18,19,1,3,K);R(19,20,3,1,M);R(22,19,1,3,K);R(17,20,1,1,M);};
const memo=(R,P)=>{R(18,17,4,5,'#fff8ee');R(19,16,2,1,'#8a5a2a');P([[19,18],[20,18],[19,20],[20,20]],'#7fbf2a');};
const towel=(R,P)=>{R(18,17,2,6,'#ffffff');R(20,17,1,4,'#ffffff');P([[18,19],[18,21],[20,18]],'#bcd8f8');};
const K=(name,base)=>Object.assign({name},base);
return [
 {of:'kawamitsu',name:'川満由希夫',title:'トウガラシ師範',veg:'とうがらし',role:'鍛える・力',tag:'#e2483d',line:'ピリッと燃やせ、限界の向こうへ！',
  draw(R,P){face(R,P);HAIR.short(R,P,'#2b2420');
   const C='#e2483d',L='#ff8a7a',D='#a82a22',G='#3f8a2a',g='#7fbf2a';
   R(7,4,10,4,C);R(8,3,8,1,C);R(17,5,2,3,C);R(19,6,2,2,C);R(21,7,1,1,D);
   P([[9,4],[10,4],[11,4],[8,5]],L);R(6,8,12,1,D);
   R(6,2,4,2,G);R(5,1,2,1,g);P([[4,0]],G);
   body(R,P,{top:'#e2483d',top2:'#f2c230',pants:'#33433a',shoe:'#f39a1e'});
   P([[11,18],[12,18],[11,19],[12,19]],'#f2c230');dumbbell(R,P);}},
 {of:'kawamitsu',name:'川満由希夫',title:'アボカド師範',veg:'アボカド',role:'鍛える・力',tag:'#e2483d',line:'いい油で、いい筋肉！',
  draw(R,P){face(R,P);HAIR.short(R,P,'#2b2420');
   const A='#3f5a1e',a='#5a7a2a',Y='#d8e88a',S='#9a5a2a';
   R(8,2,8,6,A);R(7,4,10,4,A);R(10,1,4,1,A);P([[9,3],[13,2],[11,5],[15,4],[8,6],[14,6]],a);
   R(6,7,12,2,Y);R(11,0,2,1,S);
   body(R,P,{top:'#4f6a2a',top2:'#d8e88a',pants:'#33433a',shoe:'#9a5a2a'});
   P([[11,18],[12,18],[11,19],[12,19]],'#9a5a2a');dumbbell(R,P);}},
 {of:'sasaki',name:'佐々木美香',title:'レモン博士',veg:'レモン',role:'知恵・技',tag:'#e8a800',line:'すっきり食べて、きらり輝く！',
  draw(R,P){face(R,P);HAIR.pony(R,P,'#8a4a1e');
   const Y='#f7d417',y='#fff27a',D='#c8a000',G='#4f9a2a';
   R(7,3,10,5,Y);R(8,2,8,1,Y);R(6,5,1,2,Y);R(17,5,1,2,Y);P([[5,5],[18,6]],D);
   P([[9,3],[10,3],[8,4]],y);P([[10,5],[13,4],[15,6],[11,7]],D);R(6,8,12,1,D);
   P([[12,1],[13,1],[13,0],[14,0],[14,1]],G);
   body(R,P,{top:'#f7d417',top2:'#ffffff',pants:'#5a6a3a',shoe:'#7fbf2a'});memo(R,P);}},
 {of:'sasaki',name:'佐々木美香',title:'パイン博士',veg:'パイナップル',role:'知恵・技',tag:'#e8a800',line:'甘いも酸いも、知恵にする！',
  draw(R,P){face(R,P);HAIR.pony(R,P,'#8a4a1e');
   const Y='#f2b830',y='#ffd86a',D='#b07a1e',G='#3f8a2a',g='#7fbf2a';
   R(7,4,10,4,Y);for(let j=4;j<8;j++)for(let i=7;i<17;i++)if((i+j)%3===0)R(i,j,1,1,D);P([[8,5],[12,6]],y);
   R(6,8,12,1,D);
   P([[8,3],[9,2],[10,3],[11,1],[11,2],[12,0],[12,1],[12,2],[13,1],[13,2],[14,3],[15,2],[16,3],[10,2],[14,2]],G);P([[12,0],[9,2],[15,2]],g);
   body(R,P,{top:'#f39a1e',top2:'#fff4c0',pants:'#5a6a3a',shoe:'#3f8a2a'});memo(R,P);}},
 {of:'maeda',name:'前田悟',title:'レンコン師匠',veg:'れんこん',role:'守り・持久',tag:'#3a7bea',line:'先を見通せ、穴の向こうまで！',
  draw(R,P){face(R,P,{glasses:'#b07a3e'});HAIR.short(R,P,'#3a2a1e');
   const B='#e8d4b0',b='#c8a878',H='#8a6a3a';
   R(7,2,10,6,B);R(6,4,12,3,B);R(8,1,8,1,B);P([[7,2],[16,2]],null);
   [[9,3],[13,3],[11,5],[8,5],[15,5]].forEach(([x,y])=>{R(x,y,2,1,H);});P([[12,2],[10,7],[14,7]],b);
   R(6,8,12,1,b);
   body(R,P,{top:'#3a7bea',top2:'#ffffff',pants:'#2b3a5a',shoe:'#ffffff'});towel(R,P);}},
 {of:'maeda',name:'前田悟',title:'スイカ師匠',veg:'スイカ',role:'守り・持久',tag:'#3a7bea',line:'たっぷり水分、たっぷり汗！',
  draw(R,P){face(R,P,{glasses:'#b07a3e'});HAIR.short(R,P,'#3a2a1e');
   const G='#4f9a2a',D='#1f5a14',L='#9ccc3c';
   R(7,2,10,6,G);R(6,4,12,4,G);R(9,1,6,1,G);
   [7,10,13,16].forEach(x=>{R(x,2,1,6,D);});P([[8,3],[9,2]],L);
   R(6,8,12,1,'#e2483d');P([[8,8],[12,8],[15,8]],'#1a1a1a');R(11,0,2,1,'#8a5a2a');
   body(R,P,{top:'#3a7bea',top2:'#e2483d',pants:'#2b3a5a',shoe:'#ffffff'});towel(R,P);}},
];})();
// 2026-11-26 MITSUさん決定：アボカド師範・パイン博士・スイカ師匠
{const pick={kawamitsu:'アボカド師範',sasaki:'パイン博士',maeda:'スイカ師匠'};
 Object.entries(pick).forEach(([k,t])=>{const i=STAFF.LIST.findIndex(c=>c.key===k),a=ALTS.find(c=>c.title===t);
  if(i>=0&&a)STAFF.LIST[i]=Object.assign({},STAFF.LIST[i],{title:a.title,veg:a.veg,line:a.line,draw:a.draw});});}

// 2026-11-26 MITSUさん「他のメンバーも野菜や果物を変えて」→ 4人×2案
const ALTS2=(()=>{const {HAIR,face,body}=STAFF;
const mega=(R,P)=>{const C='#f2c230',K='#c8961a';R(18,19,1,2,C);R(19,18,2,4,C);R(21,17,2,6,C);P([[20,18],[22,17]],K);};
const kettle=(R,P)=>{const K='#3a3f4d';R(19,17,3,1,K);P([[18,18],[22,18]],K);R(18,19,5,3,K);P([[19,20]],'#7a8290');};
const mat=(R,P,c,l)=>{R(18,16,3,7,c);P([[18,16],[20,22]],l);R(19,18,1,1,'#ffffff');};
const nurse=(R,P,acc,emb,clip)=>{face(R,P);HAIR.bob(R,P,'#4a2a1e');const C='#ffffff';
  R(8,4,8,4,C);R(9,3,6,1,C);R(7,6,10,2,C);emb(R,P);R(7,8,10,1,acc[1]);
  body(R,P,{top:'#ffffff',top2:acc[0],pants:'#ffffff',shoe:acc[0]});P([[8,16],[8,17],[15,16],[15,17]],acc[0]);
  P([[10,17],[10,18],[13,17],[13,18],[11,19],[12,19],[12,20]],'#3a3f4d');R(12,21,2,1,'#7a8290');
  R(18,17,4,5,acc[1]);R(19,16,2,1,acc[0]);P([[19,18],[21,18],[19,19],[20,19],[21,19],[20,20]],clip);};
const G='#3f8a2a',g='#7fbf2a';
const L=[
 {of:'ishii',title:'さくらんぼ隊長',veg:'さくらんぼ',line:'ふたりでいっしょに、あと1回！',
  draw(R,P){face(R,P);HAIR.long(R,P,'#6b3a1e');const S='#d8203a',L='#ff7a8a',D='#9a1028';
   R(7,4,10,4,S);R(8,3,8,1,S);P([[9,4],[10,4],[9,5]],L);R(6,8,12,1,D);
   P([[11,2],[12,1],[13,0],[14,1],[15,2]],G);R(16,2,3,3,S);P([[16,2]],L);P([[18,4]],D);P([[13,0],[12,0]],g);
   body(R,P,{top:'#d8203a',top2:'#ffffff',pants:'#3a3f4d',shoe:'#ffffff'});P([[11,18],[12,18]],'#ffffff');mega(R,P);}},
 {of:'ishii',title:'モモ隊長',veg:'もも',line:'がんばった体は、桃みたいにつやつや！',
  draw(R,P){face(R,P);HAIR.long(R,P,'#6b3a1e');const M='#f7a0b0',L='#ffd8e0',D='#e06a88';
   R(7,3,10,5,M);R(8,2,8,1,M);R(11,1,2,1,M);P([[12,0]],M);P([[9,3],[8,4],[9,4],[10,2]],L);R(12,2,1,4,D);R(6,8,12,1,D);
   P([[13,1],[14,1],[14,0],[15,0],[10,1],[9,1],[9,0]],G);P([[14,0],[9,0]],g);
   body(R,P,{top:'#f7a0b0',top2:'#ffffff',pants:'#3a3f4d',shoe:'#ffffff'});P([[11,18],[12,18]],'#ffffff');mega(R,P);}},
 {of:'kakinohana',title:'ブドウ番長',veg:'ぶどう',line:'ひと粒ずつ、積み重ねろ！',
  draw(R,P){face(R,P);HAIR.spiky(R,P,'#1a1a1a');const V='#5a2a7a',L='#a86ac8',D='#3a1a4a';
   R(7,3,10,5,V);R(8,2,8,1,V);for(let j=2;j<8;j+=2)for(let i=(j%4?8:7);i<17;i+=2)P([[i,j]],L);R(6,8,12,1,D);
   R(12,0,3,2,g);P([[11,1],[11,0]],'#8a5a2a');P([[15,1]],G);
   body(R,P,{top:'#6b3a8a',top2:'#c8a0d8',pants:'#2b2b33',shoe:'#7fbf2a'});R(8,21,8,1,'#6b4a2b');P([[11,21],[12,21]],'#f2c230');kettle(R,P);}},
 {of:'kakinohana',title:'クリ番長',veg:'くり',line:'トゲの中に、甘い根性！',
  draw(R,P){face(R,P);HAIR.spiky(R,P,'#1a1a1a');const B='#8a4a1e',L='#c07a3e',Y='#ecd09a',y='#c8a060';
   R(7,3,10,4,B);R(8,2,8,1,B);R(10,1,4,1,B);R(11,0,2,1,B);P([[9,3],[10,2],[8,4]],L);
   R(6,7,12,2,Y);P([[7,7],[9,8],[11,7],[13,8],[15,7],[16,8]],y);
   body(R,P,{top:'#8a4a1e',top2:'#ecd09a',pants:'#2b2b33',shoe:'#e2483d'});R(8,21,8,1,'#5a3a1a');P([[11,21],[12,21]],'#f2c230');kettle(R,P);}},
 {of:'sato',title:'キウイ先生',veg:'キウイ',line:'ゆっくり呼吸、ビタミン笑顔！',
  draw(R,P){face(R,P);HAIR.tied(R,P,'#3a2418');const B='#8a6a3a',K='#8ac83a',k='#b8e070',W='#f4f4d0';
   R(7,3,10,5,B);R(8,2,8,1,B);R(8,3,8,4,K);P([[8,3],[15,3]],B);R(10,4,4,2,k);R(11,4,2,2,W);
   P([[9,4],[14,4],[9,6],[14,6],[11,3],[12,6],[10,6],[13,3]],'#1a1a1a');R(6,8,12,1,'#5a4a2a');
   body(R,P,{top:'#8ac83a',top2:'#ffffff',pants:'#5a4a2a',shoe:'#ffffff'});mat(R,P,'#5a8a2a','#9ccc3c');}},
 {of:'sato',title:'ミカン先生',veg:'みかん',line:'ゆっくり伸びて、ぽかぽか笑顔！',
  draw(R,P){face(R,P);HAIR.tied(R,P,'#3a2418');const O='#f39a1e',L='#ffc070',D='#d87a10';
   R(7,3,10,5,O);R(8,2,8,1,O);P([[9,3],[10,3],[8,4]],L);P([[11,5],[14,4],[9,6],[15,6],[13,7],[12,3]],D);R(6,8,12,1,D);
   P([[12,1]],'#5a3a1a');P([[13,1],[13,0],[14,0],[14,1],[15,1]],G);P([[14,0]],g);
   body(R,P,{top:'#f39a1e',top2:'#ffffff',pants:'#4f6a3a',shoe:'#ffffff'});mat(R,P,'#3f8a2a','#7fbf2a');}},
 {of:'danno',title:'リンゴ看護師',veg:'りんご',line:'1日1個のリンゴと、1回の深呼吸ね。',
  draw(R,P){nurse(R,P,['#f27a8a','#ffe0e4'],(R,P)=>{const A='#e2384a';R(10,4,4,3,A);P([[11,7],[12,7]],A);P([[10,4],[13,4]],null);R(10,5,4,2,A);P([[11,4],[13,4]],A);P([[11,5]],'#ff9aa8');P([[12,3]],'#8a5a2a');P([[13,2],[14,2]],G);},'#e2384a');}},
 {of:'danno',title:'ベリー看護師',veg:'ブルーベリー',line:'目も心も、ちゃんと休めようね。',
  draw(R,P){nurse(R,P,['#6a7ae8','#e4e8ff'],(R,P)=>{const B='#3a4ab8',L='#8a9af0';R(10,4,4,4,B);P([[10,4],[13,4],[10,7],[13,7]],null);P([[11,5]],L);P([[11,4],[12,4]],'#1a2a7a');},'#6a7ae8');}},
];L.nurse=nurse;return L;})();
// 2026-11-26 MITSUさん「豊はパイナップルにして」
ALTS2.push({of:'kakinohana',title:'パイン番長',veg:'パイナップル',line:'トゲトゲ上等、中身はあまい！',
 draw(R,P){STAFF.face(R,P);STAFF.HAIR.spiky(R,P,'#1a1a1a');
  const Y='#f2b830',y='#ffd86a',D='#b07a1e',G='#3f8a2a',g='#7fbf2a';
  R(7,4,10,4,Y);for(let j=4;j<8;j++)for(let i=7;i<17;i++)if((i+j)%3===0)R(i,j,1,1,D);P([[8,5],[12,6]],y);R(6,8,12,1,D);
  P([[8,3],[9,2],[10,3],[11,1],[11,2],[12,0],[12,1],[12,2],[13,1],[13,2],[14,3],[15,2],[16,3],[10,2],[14,2],[7,2],[17,2]],G);P([[12,0],[9,2],[15,2]],g);
  STAFF.body(R,P,{top:'#f2b830',top2:'#3f8a2a',pants:'#2b2b33',shoe:'#3f8a2a'});R(8,21,8,1,'#6b4a2b');P([[11,21],[12,21]],'#3f8a2a');
  const K='#3a3f4d';R(19,17,3,1,K);P([[18,18],[22,18]],K);R(18,19,5,3,K);P([[19,20]],'#7a8290');}});
// 2026-11-26 MITSUさん「團野は、ももかなー」
ALTS2.push({of:'danno',title:'モモ看護師',veg:'もも',line:'無理せず、ちゃんと元気になろうね。',
 draw(R,P){ALTS2.nurse(R,P,['#f78aa0','#ffe4ea'],(R,P)=>{const M='#f7a0b0',L='#ffd8e0',D='#e06a88',G='#3f8a2a';
   R(10,4,4,3,M);P([[11,3],[12,3]],M);P([[11,7],[12,7]],M);P([[10,4],[13,4]],'#ffffff');P([[12,4],[12,5],[12,6]],D);P([[11,4],[11,5]],L);P([[13,2],[14,2],[14,3]],G);},'#f27a9a');}});
// 2026-11-26 MITSUさん「佐々木美香は、ミカンかな」
ALTS2.push({of:'sasaki',title:'ミカン博士',veg:'みかん',line:'食べ方を変えれば、体は変わる！',
 draw(R,P){STAFF.face(R,P);STAFF.HAIR.pony(R,P,'#8a4a1e');const O='#f39a1e',L='#ffc070',D='#d87a10',G='#3f8a2a',g='#7fbf2a';
  R(7,3,10,5,O);R(8,2,8,1,O);P([[9,3],[10,3],[8,4]],L);P([[11,5],[14,4],[9,6],[15,6],[13,7],[12,3]],D);R(6,8,12,1,D);
  P([[12,1]],'#5a3a1a');P([[13,1],[13,0],[14,0],[14,1],[15,1]],G);P([[14,0]],g);
  STAFF.body(R,P,{top:'#f39a1e',top2:'#fff4c0',pants:'#5a6a3a',shoe:'#3f8a2a'});
  R(18,17,4,5,'#fff8ee');R(19,16,2,1,'#8a5a2a');P([[19,18],[20,18],[19,20],[20,20]],'#7fbf2a');}});
// 2026-11-26 MITSUさん「川満は、厚揚げにして」
ALTS2.push({of:'kawamitsu',title:'アツアゲスター',veg:'厚揚げ',line:'大豆の力で、分厚い筋肉！',
 draw(R,P){STAFF.face(R,P);STAFF.HAIR.short(R,P,'#2b2420');
  const C='#d88a2a',c='#f0b850',D='#a8601a',W='#fff6e4',w='#f4e4c0';
  R(7,1,10,7,C);R(7,1,10,1,c);P([[7,1],[16,1]],null);R(9,3,6,4,W);P([[9,6],[14,3]],w);
  P([[8,3],[16,4],[8,6],[15,7],[11,2],[13,7],[10,7]],D);R(6,8,12,1,'#7a4a1a');
  STAFF.body(R,P,{top:'#c8782a',top2:'#fff6e4',pants:'#33433a',shoe:'#f0b850'});
  P([[11,18],[12,18],[11,19],[12,19]],'#fff6e4');
  const M='#7a8290',K='#3a3f4d';R(18,19,1,3,K);R(19,20,3,1,M);R(22,19,1,3,K);R(17,20,1,1,M);}});
// 2026-11-26 MITSUさん「佐藤は、フルーツにして」→ フルーツ盛りのかご帽子
ALTS2.push({of:'sato',title:'フルーツ先生',veg:'フルーツ盛り',line:'いろいろ食べて、のびのび笑顔！',
 draw(R,P){STAFF.face(R,P);STAFF.HAIR.tied(R,P,'#3a2418');
  const B='#b07a3e',b='#8a5a2a';
  // 果物：ぶどう(左)・バナナ(上)・りんご(中)・さくらんぼ(右)
  R(7,3,3,3,'#6b3a8a');P([[7,3],[9,4],[8,5]],'#a86ac8');
  P([[9,1],[10,0],[11,0],[12,0],[13,0],[14,1],[10,1],[13,1]],'#f7d417');P([[15,1],[9,2]],'#8a6a1a');
  R(10,2,4,4,'#e2384a');P([[10,2],[13,2]],null);P([[11,3]],'#ff9aa8');P([[12,1]],'#5a3a1a');
  R(14,3,3,3,'#f39a1e');P([[14,3]],'#ffc070');P([[16,2]],'#3f8a2a');
  R(17,4,2,2,'#d8203a');P([[18,2],[18,3]],'#3f8a2a');
  // かご
  R(6,6,12,2,B);for(let i=6;i<18;i+=2)P([[i,6],[i+1,7]],b);R(6,8,12,1,b);
  STAFF.body(R,P,{top:'#7fd0f0',top2:'#ffffff',pants:'#3a6a9a',shoe:'#ffffff'});
  R(18,16,3,7,'#4aa8d8');P([[18,16],[20,22]],'#a8e0f8');R(19,18,1,1,'#ffffff');}});

// 2026-11-26 MITSUさん決定の7人（staff.js → alts.js → alts2.js の後に読む）
{const pick={kawamitsu:['ALTS2','アツアゲスター'],sasaki:['ALTS','レモン博士'],kakinohana:['ALTS2','パイン番長'],sato:['ALTS2','フルーツ先生'],maeda:['ALTS','スイカ師匠'],danno:['ALTS2','モモ看護師']};
 const src={ALTS,ALTS2};
 Object.entries(pick).forEach(([k,[s,t]])=>{const i=STAFF.LIST.findIndex(c=>c.key===k),a=src[s].find(c=>c.title===t);
  if(i>=0&&a)STAFF.LIST[i]=Object.assign({},STAFF.LIST[i],{title:a.title,veg:a.veg,line:a.line,draw:a.draw});});}

// ===== アプリ側：スタッフ勇者の表示（冒険者・メッセージ・パレード・ミドリ座）=====
const norm=s=>String(s||'').replace(/[\s　]/g,'');
const BY={};STAFF.LIST.forEach(c=>BY[norm(c.name)]=c);
const of=n=>BY[norm(n)]||null;
const cache={};
function url(n){const c=of(n);if(!c)return '';if(!cache[c.key]){const cv=document.createElement('canvas');STAFF.paint(cv,c,4);cache[c.key]=cv.toDataURL()}return cache[c.key]}
function img(n,h){const u=url(n);if(!u)return '';const c=of(n);return `<img class="kqsi" src="${u}" alt="${c.title}" style="height:${h||32}px;width:${Math.round((h||32)*24/28)}px">`}
function cv(c,cls){const v=document.createElement('canvas');v.className=cls||'';STAFF.paint(v,c,1);return v}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const day=()=>{const d=new Date(Date.now()+9*36e5);return d.toISOString().slice(0,10)};
const hsh=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h};
// 担当トレーナーの「今日のひとこと」
const POOL=['{n}、今日も会えてうれしいです！','{n}のがんばり、ちゃんと見ていますよ。','昨日より1回多く、で十分。{n}なら大丈夫！','水分とってね。体は水でできています！','ゆっくりでいいので、続けていきましょう。','{n}の笑顔が、ジムのエネルギーです！','疲れた日は、ストレッチだけでも花マルです🌸','次に会える日を楽しみにしています！','今日の体の声、聞いてあげてくださいね。','小さな一歩が、いちばん大きい一歩です。','{n}、姿勢がどんどんよくなっています！','野菜をひとつ多めに食べたら、もう勝ち！'];
function coach(m){try{return window.coachOf?coachOf(m):''}catch(e){return ''}}
function todayStaff(m){const c=of(coach(m));if(c)return {c,mine:true};const L=STAFF.LIST;return {c:L[hsh(day()+'|'+(m&&m.id))%L.length],mine:false}}
function smsg(){if(typeof tab==='undefined'||tab!=='hero')return;const v=document.getElementById('view');if(!v||document.getElementById('kqsmsg'))return;
  const m=typeof me==='function'?me():null;if(!m)return;const b=document.getElementById('bmsg');const sc=v.querySelector('.scene');const after=b||document.getElementById('snapgo')||sc;if(!after)return;
  const {c,mine}=todayStaff(m),nm=(m.name||'')+'さん',sd=hsh(day()+'|'+m.id+'|'+c.key);
  // 2026-11-28 MITSUさん：応援メッセージは、最近（3日以内）の記録の内容・プログラムに合わせる（加圧なら加圧）。合わない文はまぜない（recmsg.js）
  const ri=window.kqLastRec&&!(window.kqStorm&&kqStorm())?kqLastRec(m,3):null,pl=ri&&window.kqRecLine?kqRecLine('s',ri,{n:nm},sd):'';
  const PL=pl&&window.kqRecFit?POOL.filter(x=>kqRecFit(ri.p,x)):POOL;const t=(pl?pl+' ':'')+PL[sd%PL.length].replace(/\{n\}/g,nm);
  const d=document.createElement('div');d.id='kqsmsg';d.className='bmsg kqsmsg';
  d.innerHTML=`<img src="${url(c.name)}" alt="" data-kqst="${c.key}"><div class="bmb"><div class="bmh">📣 ${mine?'担当トレーナー ':''}${E(c.title)}（${E(c.name)}）から 応援メッセージ</div><p>${E(t)}</p><div class="bmt">「${E(c.line)}」</div></div>`;
  after.after(d)}
// 冒険者画面：スタッフ勇者の紹介
function intro(){if(typeof tab==='undefined'||tab!=='hero')return;const v=document.getElementById('view');if(!v||document.getElementById('kqsth'))return;
  const ref=document.getElementById('kqsmsg')||document.getElementById('bmsg');if(!ref)return;const m=typeof me==='function'?me():null;const my=norm(coach(m));
  const d=document.createElement('section');d.id='kqsth';d.className='kqsth';
  d.innerHTML=`<h3>👔 333GYM スタッフ勇者 <small>お野菜十勇士といっしょにミドリ村を守る7人</small></h3><div class="kqstg">${STAFF.LIST.map(c=>`<button type="button" data-kqst="${c.key}" class="${norm(c.name)===my?'mine':''}">${norm(c.name)===my?'<span class="tag">あなたの担当</span>':''}<img src="${url(c.name)}" alt=""><b>${E(c.title)}</b><small>${E(c.name)}</small></button>`).join('')}</div>`;
  // お野菜十勇士の一覧のすぐ下に置き、お野菜→スタッフの順に上下に並べる（v231 MITSUさん指定）
  const hg=v.querySelector('.heroes');
  if(hg)hg.after(d);else ref.after(d);
  // その下にダラダラ四天王の紹介（悪役だけどアプリでも紹介する。v233 MITSUさん指定）
  if(typeof VILLAINS!=='undefined'&&typeof paintVillain==='function'&&!document.getElementById('kqvil')){const w=typeof villainOfWeek==='function'?villainOfWeek():null;
   const q=document.createElement('section');q.id='kqvil';q.className='kqsth kqvil';
   q.innerHTML=`<h3>👿 ダラダラ四天王 <small>ミドリ村のみんなをダラけさせる悪役たち。毎週1人ずつボスとしてあらわれる。タップすると必殺技と弱点が読めます</small></h3><div class="vlist">${VILLAINS.map(v=>`<button type="button" data-vill="${v.key}" class="${v===w?'now':''}">${v===w?'<span class="tag">今週のボス</span>':''}<canvas data-vc="${v.key}"></canvas><b>${E(v.name)}</b><small>${E(v.theme)}</small></button>`).join('')}</div>`;
   d.after(q);q.querySelectorAll('[data-vc]').forEach(c=>paintVillain(c,VILLAINS.find(v=>v.key===c.dataset.vc),null,1))}}
// スタッフ勇者の紹介と必殺技（v231 MITSUさん指定。実在のスタッフなので、前向きな内容だけ）
const SP={
 kawamitsu:{catch:'外はカリッと強く、中はふんわりやさしい。分厚い筋肉の守り手',
  waza:'ダブル大豆プレス',wd:'厚揚げのように「外の強さ」と「中のやさしさ」を重ねた一撃。重たいものを、みんなの力で一気に押し上げる。この技を見た人は、なぜか「あと1回！」が出せるようになる。',
  title:'岩山のあと1回',story:['ミドリ村の入り口を、大きな岩がふさいでしまった。みんなで押しても、びくともしない。','アツアゲスターは言った。「一人で持ち上げなくていい。全員で、あと1回だけ！」　かけ声に合わせて押すと、岩はゴロンと転がり、道がひらけた。'],moral:'強さは、みんなの「あと1回」を引き出す力。'},
 ishii:{catch:'甘くて元気なチームの太陽。いちご隊長',
  waza:'ストロベリー・スマイルホーン',wd:'ラッパをひと吹きすると、まわりのみんなの顔がぱっと明るくなる。つかれた足も、もうひと踏ん張り。元気は、人から人へうつるのだ。',
  title:'雨の日の行進',story:['雨が続いて、村のみんなは家にこもりがち。体も心も、なんだか重たい。','いちご隊長はラッパを持って、家の前を一軒ずつ回った。「ちょっとだけ歩こう！」　気づけば行列ができ、雨上がりの空に虹が出ていた。'],moral:'元気は、だれかと分けると大きくなる。'},
 sasaki:{catch:'すっきり頭脳で、からだの「なぜ？」を解き明かす',
  waza:'レモン・クリアビジョン',wd:'レモンの香りで頭をすっきりさせ、体のクセや動きのコツを一目で見抜く。「ここを少し変えるだけで、ぐんと楽になりますよ」が決めぜりふ。',
  title:'まがった道の謎',story:['畑の道で、なぜかみんなが同じ場所でつまずく。原因はだれにもわからなかった。','レモン博士はじっと観察して言った。「足もとじゃなくて、姿勢ですね」　背すじを伸ばして歩くと、だれもつまずかなくなった。'],moral:'よく見ることが、いちばんの近道。'},
 kakinohana:{catch:'トゲトゲ上等、中身はあまい。頼れる番長',
  waza:'パイン・スピンガード',wd:'トゲの鎧でくるりと回り、みんなを守りながら前へ進む。見た目はこわそうでも、中身はとびきりあまくてやさしい。最後まで仲間を置いていかない。',
  title:'嵐の夜の見回り',story:['嵐の夜、畑の小屋がいまにも飛ばされそう。みんなは不安で眠れない。','パイン番長はトゲの鎧で風を受け止めながら、朝まで見回りを続けた。「大丈夫、オレがいる」　朝日がのぼると、畑は無事だった。'],moral:'本当の強さは、だれかを守るためにある。'},
 sato:{catch:'いろいろ食べて、のびのび笑顔。しなやかな先生',
  waza:'フルーツ・レインボーストレッチ',wd:'七色のフルーツの力で、体をしなやかにのびのびと。かたくなった心と体を、やさしくほぐす。終わったあとは、みんな自然に笑顔になる。',
  title:'かたまった村人たち',story:['寒い冬、村人たちは体を縮こまらせて、肩も心もカチコチになっていた。','フルーツ先生は広場で、ゆっくり大きく伸びをしてみせた。「いっしょに、ふーっと」　みんなが真似をすると、体がほぐれ、笑い声が戻ってきた。'],moral:'ゆるめることも、強くなるための一歩。'},
 maeda:{catch:'たっぷり水分、たっぷり汗。どっしり構える師匠',
  waza:'スイカ・オアシスウェーブ',wd:'たっぷりの水分の波で、つかれた体をうるおし、最後まで走り切る力をくれる。どんなに長い道のりも、師匠がいれば大丈夫。',
  title:'かんかん照りの長い道',story:['夏の大遠足。かんかん照りの中、みんなの足がだんだん重くなっていく。','スイカ師匠は言った。「こまめに水分、こまめに休憩。あせらずいこう」　そのとおりにすると、だれ一人へばらずにゴールできた。'],moral:'続ける力は、上手な休み方から。'},
 danno:{catch:'無理せず、ちゃんと元気に。みんなを見守る看護師',
  waza:'ピーチ・ハートケア',wd:'ももの香りのやさしい光で、体の小さなサインに気づき、そっと手当てする。「がんばりすぎないことも大事だよ」と、みんなの元気を長持ちさせる。',
  title:'がんばりすぎの勇者',story:['張り切りすぎた勇者が、毎日休まずトレーニング。だんだん顔色が悪くなっていった。','モモ看護師は気づいて、そっと声をかけた。「今日はお休みの日にしよう」　しっかり休んだ勇者は、前よりずっと強くなって戻ってきた。'],moral:'休むことも、立派なトレーニング。'}
};
function sheet(key){const c=STAFF.LIST.find(x=>x.key===key);if(!c)return;let o=document.getElementById('kqsts');if(o)o.remove();o=document.createElement('div');o.id='kqsts';o.className='kqsts';
  o.innerHTML=`<div class="in"><img src="${url(c.name)}" alt=""><h3>${E(c.title)}</h3><div class="nm">${E(c.name)}${c.nurse?'　🩺 健康管理室':''}</div><span class="rl" style="background:${c.tag}">${E(c.role)}</span><p>「${E(c.line)}」</p><small>モチーフ：${E(c.veg)}</small>${(()=>{const x=SP[c.key];return x?`<div class="sp"><div class="cc">${E(x.catch)}</div><div class="bx"><b>⚡ 必殺技「${E(x.waza)}」</b><p>${E(x.wd)}</p></div><div class="bx"><b>📖 武勇伝「${E(x.title)}」</b>${x.story.map(t=>`<p>${E(t)}</p>`).join('')}<div class="ml">🌸 ${E(x.moral)}</div></div></div>`:''})()}<button type="button">とじる</button></div>`;
  document.body.appendChild(o);o.onclick=e=>{if(e.target===o||e.target.tagName==='BUTTON')o.remove()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-kqst]');if(b)sheet(b.dataset.kqst)});
// 画面の上のパレード：十勇士・神さま・動物といっしょに歩く
function parade(){const row=document.querySelector('#kqpar .kqpr');if(!row||row.dataset.kqst)return;row.dataset.kqst=1;
  const half=Math.floor(row.children.length/2);if(!half)return;const L=STAFF.LIST;
  for(let k=1;k>=0;k--){const base=row.children[k*half];L.slice().reverse().forEach((c,j)=>{const i=L.length-1-j;const pos=k*half+Math.min(half-1,Math.round(i*half/L.length));
    const w=document.createElement('span');w.className='kqpw kqpst';w.style.animationDelay=(-(i%4)*.27)+'s';w.appendChild(cv(c));const ref=row.children[pos];row.insertBefore(w,ref||null)})}}
// ミドリ座：ロビーの案内係と、観客席
function cinema(){if(typeof tab==='undefined'||tab!=='cinema')return;const h=[...document.querySelectorAll('.mzh')].find(x=>/ロビー/.test(x.textContent));if(!h||document.getElementById('kqmzst'))return;
  const cvs=h.parentNode.querySelector('.mzc');if(!cvs)return;const L=STAFF.LIST,u=L[hsh(day())%L.length];
  const SAY=['いらっしゃいませ！今日はどの話を観ますか？','ポップコーンのかわりに、野菜スティックをどうぞ🥕','上映中はお静かに…でも笑うのは大歓迎！','観おわったら、感想を聞かせてくださいね！'];
  const d=document.createElement('div');d.id='kqmzst';d.className='mzbox kqmzst';
  d.innerHTML=`<div class="usher"><img src="${url(u.name)}" alt=""><div><b>🎟 今日の案内係：${E(u.title)}（${E(u.name)}）</b><p>「${E(SAY[hsh(day()+'s')%SAY.length])}」</p></div></div><div class="seats"><small>スタッフ勇者も観に来ています</small><div>${L.filter(c=>c!==u).map(c=>`<img src="${url(c.name)}" alt="${E(c.title)}" data-kqst="${c.key}">`).join('')}</div></div>`;
  cvs.after(d)}
// 絵本の最後（お仕舞い）に、スタッフ勇者のひとこと
const ENDSAY=['いいお話でしたね！明日のトレーニングにも、この力を！','野菜の力って、本当にすごいんです。','十勇士に負けないように、私たちもがんばります！','今日の大切なこと、ジムでもいっしょに練習しましょう！'];
new MutationObserver(()=>{const s=document.querySelector('#mzsub .mzend');if(!s||s.parentNode.querySelector('.kqmzend'))return;const L=STAFF.LIST,k=hsh(day()+'|'+(document.querySelector('#mzpg')||{}).textContent);const c=L[k%L.length];
  const d=document.createElement('div');d.className='kqmzend';d.innerHTML=`<img src="${url(c.name)}" alt=""><span><b>${E(c.title)}</b>「${E(ENDSAY[k%ENDSAY.length])}」</span>`;s.after(d)}).observe(document.body,{childList:true,subtree:true});
const css=document.createElement('style');css.textContent=`
.kqsi{image-rendering:pixelated;vertical-align:middle;margin-right:4px;flex:none}
.kqsmsg img{width:55px;height:64px;flex:none;image-rendering:pixelated;cursor:pointer;animation:bmhop 2.4s ease-in-out infinite}
.kqsmsg .bmb{border-color:#9fd3e8!important}
.kqsth{background:#fff;border:3px solid #d6e8a0;border-radius:18px;padding:12px;margin:12px 0}
.kqvil{border-color:#e2d6f0}.kqvil h3{color:#3a2350!important}.kqsth h3{margin:0 0 8px;font-size:16px;color:#2f4a1e}.kqsth h3 small{display:block;font-size:11.5px;color:#6a7a4a;font-weight:normal}
.kqstg{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
.kqstg button{position:relative;background:#f7fbe9;border:2px solid #e2eec0;border-radius:14px;padding:8px 4px 6px;display:flex;flex-direction:column;align-items:center;cursor:pointer;font:inherit;color:#2f4a1e}
.kqstg button.mine{border-color:#f39a1e;background:#fff6e4}.kqstg .tag{position:absolute;top:-8px;background:#f39a1e;color:#fff;font-size:10px;border-radius:10px;padding:1px 7px;white-space:nowrap}
.kqstg img{width:48px;height:56px;image-rendering:pixelated}.kqstg b{font-size:12px;margin-top:4px;line-height:1.2}.kqstg small{font-size:10.5px;color:#6a7a4a}
.kqsts{position:fixed;inset:0;background:rgba(30,40,20,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}
.kqsts .in{background:#fff;border-radius:22px;padding:20px 22px;max-width:340px;width:100%;text-align:center;color:#2f4a1e}
.kqsts img{width:120px;height:140px;image-rendering:pixelated}.kqsts h3{margin:6px 0 2px;font-size:22px}.kqsts .nm{color:#5a6a3a;font-size:14px}
.kqsts .rl{display:inline-block;color:#fff;border-radius:14px;padding:3px 14px;font-size:13px;margin-top:8px}.kqsts p{font-size:15px;margin:12px 0 4px}.kqsts small{color:#8a9a6a;font-size:12px}
.kqsts .in{max-height:88vh;overflow-y:auto}.kqsts .sp{text-align:left;margin-top:12px}.kqsts .sp .cc{font-weight:bold;color:#4f8a2a;font-size:14px;text-align:center;margin-bottom:8px}.kqsts .sp .bx{background:#f7fbe9;border-radius:14px;padding:10px 12px;margin-top:8px}.kqsts .sp .bx b{font-size:14px}.kqsts .sp .bx p{font-size:13.5px;margin:6px 0 0;line-height:1.7}.kqsts .sp .ml{font-size:13px;margin-top:6px;color:#a0527a;font-weight:bold}
.kqsts button{display:block;margin:14px auto 0;background:#4f8a2a;color:#fff;border:0;border-radius:20px;padding:8px 26px;font:inherit;cursor:pointer}
#kqpar .kqpst canvas{width:31px;height:36px}
.kqmzst .usher{display:flex;gap:10px;align-items:center}.kqmzst .usher img{width:48px;height:56px;image-rendering:pixelated;flex:none}.kqmzst .usher p{margin:4px 0 0;font-size:13px}
.kqmzst .seats{margin-top:8px}.kqmzst .seats small{font-size:11.5px;opacity:.8}.kqmzst .seats div{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.kqmzst .seats img{width:31px;height:36px;image-rendering:pixelated;cursor:pointer}
.kqmzend{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13px}.kqmzend img{width:41px;height:48px;image-rendering:pixelated;flex:none}.kqmzend b{margin-right:4px}
@media (prefers-reduced-motion:reduce){.kqsmsg img{animation:none}}`;
document.head.appendChild(css);
window.kqStaff={of,url,img,list:STAFF.LIST};window.kqStaffImg=img;
function all(){try{smsg();intro();parade();cinema()}catch(e){console.warn(e)}}
if(typeof render==='function'){const _r=render;render=function(){const r=_r.apply(this,arguments);all();setTimeout(all,0);return r}}
setTimeout(all,900);

})();
