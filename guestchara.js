// ===== 🎨 ゲストのキャラ（アバター）（2026-11-28 MITSUさん「佐藤・川満・佐々木・石井のゲストのアバターを、キタエル・クエストに設置して」）=====
// ・トレーナーが集めたゲストの特徴（髪・服・好きなもの など）から、お野菜十勇士と同じドット絵で組み立てる。画像なし・AIなし・費用0
// ・見えるのは「ゲスト本人」と「トレーナー」だけ。ほかのゲストの画面（番付・キタ酒場など）には出さない
// ・保存先：Firestore iwaiMe/{ゲストの本人ID}.ch（お誕生日と同じ箱。ゲストのアプリは前からここを1回読んでいる＝読みこみは増えない）
//   書けるのはトレーナーだけ、読めるのはトレーナーと本人（Firestoreルール iwaiMe）
// ・ゲストの名前・コース名・健康・家族・お仕事は、このファイル（公開リポジトリ）に書かない。ゲストのデータは
//   プロジェクトのファイル（kitaeru/chara/chara_data_guest.txt）にあり、トレーナーが管理ページで貼って入れる
// ・レベルの装備（はちまき・リストバンド・ベルト・マント・オーラ・翼・王冠）は、今の進化と同じ段階で増える
window.KQPX=(()=>{
const GW=30,GH=30,OX=3,OY=1;
const INK='#2a1e1a';
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16);const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return '#'+[n>>16,n>>8&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('')};
function paint(cv,p,st=0){
 cv.width=GW;cv.height=GH;const c=cv.getContext('2d');c.clearRect(0,0,GW,GH);
 const L=p.tall?2:0;let oy=OY-L;let dx=0;
 const R=(x,y,w,h,col)=>{if(!col)return;c.fillStyle=col;c.fillRect(OX+dx+x,oy+y,w,h)};
 const P=(pts,col)=>pts.forEach(([x,y])=>R(x,y,1,1,col));
 const has=k=>st>=k;
 const SKIN=p.skin||'#f6d2b8',SKIND=shade(SKIN,-.12);
 const hc=p.hair||'#6b3d1f',hd=shade(hc,-.3),hl=shade(hc,.3);
 const top=p.top||'#8fb8e8',topD=p.cami?SKIN:(p.sleeve||shade(top,-.2)),bot=p.bottom||'#3a3f4d',ac=p.accent||'#ff8fb0',acD=shade(ac,-.35);
 // 後ろ：翼・オーラ・マント
 if(has(16)){P([[-2,15],[-3,16],[-2,16],[-1,16],[-3,17],[-2,17],[-1,17],[-2,18],[-1,18],[-1,19]],'#ffffff');P([[25,15],[24,16],[25,16],[26,16],[24,17],[25,17],[26,17],[24,18],[25,18],[24,19]],'#ffffff');}
 if(has(14)){const a=has(18)?'rgba(242,194,48,.45)':'rgba(122,184,255,.45)';R(-3,4,1,22,a);R(26,4,1,22,a);}
 if(has(10))R(5,16,14,10,'#c8362e');
 // 自転車（乗っている人）
 const bike=p.bike;
 if(bike){const fc=bike,wc='#3a3f4d',y0=25+L;
  const ring=(cx)=>{for(let a=0;a<24;a++){const t=a/24*Math.PI*2;R(Math.round(cx+3.2*Math.cos(t)),Math.round(y0+3.2*Math.sin(t)),1,1,wc)}R(cx,y0,1,1,'#c8ccd4');};
  ring(2);ring(20);
  const line=(x1,y1,x2,y2)=>{const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));for(let i=0;i<=n;i++)R(Math.round(x1+(x2-x1)*i/n),Math.round(y1+(y2-y1)*i/n),1,1,fc)};
  line(2,y0,9,y0-3);line(9,y0-3,18,y0-3);line(18,y0-3,20,y0);line(9,y0-3,12,y0);line(12,y0,2,y0);line(17,y0-3,17,y0-6);
  R(16,y0-7,3,1,'#2b2b33');R(7,y0-4,3,1,'#2b2b33');
  R(19,y0-6,4,2,'#b8864a');P([[19,y0-6],[22,y0-6]],'#8a5a2a');}
 // 背中のリュック（体のうしろ）
 if(p.pack){const pk=p.pack,pd=shade(pk,-.3);const big=p.packBig?1:0;R(3-big,15,3+big,7+big,pk);R(18,15,3+big,7+big,pk);P([[4-big,17],[19+big,17]],pd);}
 // 髪（うしろ）
 const sty=p.style||'shoulder',MEN={short:1,thin:1,spike:1,curlys:1,buzz:1};
 const sideTo={braid:11,bob:13,mbob:15,wbob:13,shoulder:17,wave:17,long:22,curl:21,scurl:17,xlong:25,wolf:14,kinoko:9,tied:12,lowtie:11}[sty]||17;
 if(MEN[sty]){R(6,2,12,3,hc);R(5,3,14,3,hc);R(5,6,1,3,hc);R(18,6,1,3,hc);if(sty==='thin'){R(6,2,12,1,null);c.clearRect(OX+6,oy+2,12,1);P([[7,3],[10,3],[13,3],[16,3]],SKIN);}if(sty==='buzz'){R(5,6,1,3,null);c.clearRect(OX+5,oy+6,1,3);c.clearRect(OX+18,oy+6,1,3);R(5,6,1,3,SKIN);R(18,6,1,3,SKIN);}if(sty==='spike'){P([[9,1],[11,0],[13,1],[11,1]],hc);}if(sty==='curlys'){P([[4,4],[4,7],[19,4],[19,7],[6,1],[9,1],[12,1],[15,1]],hc);R(4,5,1,5,hc);R(19,5,1,5,hc);P([[4,9],[19,9],[3,6],[20,6]],hc);}}
 else{R(5,2,14,4,hc);R(4,4,16,2,hc);R(4,6,2,sideTo-5,hc);R(18,6,2,sideTo-5,hc);}
 if(sty==='wbob'){P([[3,7],[3,8],[2,10],[3,11],[3,12],[20,7],[20,9],[21,10],[20,12],[4,13],[19,13],[4,14],[19,14],[5,14],[18,14]],hc);P([[3,9],[20,11],[2,10],[21,10]],hd);}
 if(sty==='braid'){for(let y=12;y<22;y++){R(18+(y%2),y,2,1,y%2?hc:shade(hc,.25));}R(18,22,2,1,p.accent||hc);}
 if(p.tieLow){R(19,13,2,4,shade(hc,-.15));R(20,17,2,3,hc);P([[19,13],[20,13]],p.tieLow);}
 if(sty==='lowtie'){R(9,13,6,3,hc);R(10,16,4,2,hc);P([[11,13],[12,13]],shade(hc,-.3));}
 if(sty==='kinoko'){R(4,3,16,4,hc);R(3,5,18,3,hc);R(5,1,14,2,hc);R(7,0,10,1,hc);P([[3,8],[20,8]],hc);P([[4,8],[19,8],[8,2],[9,2]],hl);}
 if(sty==='wolf'){P([[3,9],[3,11],[3,13],[4,14],[4,15],[20,9],[20,11],[20,13],[19,14],[19,15]],hc);P([[3,12],[20,12],[4,15],[19,15]],hd);}
 if(p.style==='scurl'){P([[3,15],[3,16],[4,17],[5,17],[20,15],[20,16],[19,17],[18,17]],hc);P([[4,16],[19,16]],hd);}
 if(p.style==='curl'){P([[3,19],[3,20],[4,21],[5,21],[20,19],[20,20],[19,21],[18,21]],hc);P([[4,20],[19,20]],hd);}
 if(p.style==='wave'){P([[3,9],[3,12],[3,15],[20,10],[20,13],[20,16]],hc);}
 if(p.style==='xlong'||p.style==='long'){R(5,15,1,sideTo-14,hc);R(18,15,1,sideTo-14,hc);}
 if(p.style==='tied'){R(20,8,2,3,hc);R(21,11,2,5,hc);P([[22,16],[21,16]],hc);P([[22,12],[22,14]],hd);P([[20,7],[21,7],[20,8],[19,7]],ac);P([[20,7]],acD);}
 if(p.roundHead){for(const [x,y] of [[5,3],[18,3],[6,2],[17,2],[7,2],[16,2],[5,4],[18,4]])c.clearRect(OX+x,oy+y,1,1);R(8,1,8,1,hc);R(7,2,10,1,hc);}
 // 顔
 R(6,5,12,9,SKIN);R(7,14,10,1,SKIN);P([[5,9],[5,10],[18,9],[18,10]],SKIND);if(p.thin){R(6,8,1,6,hc);R(17,8,1,6,hc);R(7,12,1,2,hc);R(16,12,1,2,hc);R(7,14,2,1,hc);R(15,14,2,1,hc);R(8,13,1,1,SKIND);R(15,13,1,1,SKIND);}
 // 前髪
 R(6,4,12,2,hc);
 const bang=p.bang||'side';
 if(bang==='none'){R(7,5,10,1,SKIN);R(6,6,12,0,SKIN);}
 if(bang==='straight'){R(6,6,12,2,hc);if(p.bangHalf)R(12,6,6,2,p.bangHalf);}
 if(bang==='men'){R(6,6,5,1,hc);R(13,6,5,1,hc);}
 if(bang==='side'){R(6,6,7,1,hc);R(6,7,3,1,hc);R(17,6,1,2,hc);}
 if(bang==='round'){R(6,6,12,1,hc);P([[6,7],[9,7],[12,7],[15,7],[17,7]],hc);}
 if(bang==='part'){R(6,6,5,1,hc);R(6,7,2,1,hc);R(14,6,4,1,hc);R(16,7,2,1,hc);}
 if(sty!=='thin')R(8,3,4,1,hl);
 if(p.fluffy){P([[5,1],[7,1],[9,0],[10,1],[12,0],[13,1],[15,0],[16,1],[18,1],[3,4],[20,4],[3,5],[20,5]],hc);P([[8,1],[11,1],[14,1],[17,2]],hl);}
 if(p.hairMix)P([[7,2],[10,3],[14,2],[16,4],[6,5],[12,4],[18,7],[5,8]],p.hairMix);
 if(p.spikeTop)P([[9,1],[12,1],[15,1],[10,0],[13,0]],hc);
 if(p.earVol){R(3,7,2,6,hc);R(19,7,2,6,hc);P([[3,7],[20,7]],null);}
 if(p.bangC){R(6,4,12,1,p.bangC);P([[7,5],[9,5],[12,5],[15,5],[16,5]],p.bangC);}
 if(p.towel){const tw=p.towel;R(5,3,14,2,tw);R(4,4,1,2,tw);P([[19,4],[20,5],[20,3]],tw);R(6,3,12,1,shade(tw,-.1));}
 if(p.hat){const ht=p.hat,hd2=shade(ht,-.2);R(6,0,12,4,ht);R(2,4,20,2,ht);R(3,5,18,1,hd2);R(6,3,12,1,p.ribbon||hd2);P([[17,3],[18,2],[18,4]],p.ribbon||hd2);}
 if(p.cap){const cp=p.cap,cd=shade(cp,-.18);R(5,1,14,4,cp);R(6,0,12,1,cp);R(4,4,16,1,cd);R(15,5,6,1,cd);R(16,4,5,1,cp);P([[11,1],[12,1]],cd);}
 // 目・まつ毛・ほっぺ・口
 if(p.eyeUp)oy-=1;
 const eye=p.eye||'round',ec=p.eyeC||'#6a4632';
 if(eye==='round'){R(8,9,2,3,INK);R(14,9,2,3,INK);P([[8,9],[14,9]],'#ffffff');P([[9,11],[15,11],[9,10],[15,10]],ec);P([[8,10],[14,10]],INK);}
 if(eye==='big'){R(7,9,3,3,INK);R(14,9,3,3,INK);P([[7,9],[14,9],[9,11],[16,11]],'#ffffff');P([[8,11],[15,11],[8,10],[15,10]],ec);}
 if(eye==='cute'){R(7,9,3,1,INK);R(14,9,3,1,INK);R(7,10,3,2,ec);R(14,10,3,2,ec);P([[8,10],[15,10]],'#ffffff');P([[8,11],[15,11]],shade(ec,-.45));}
 if(eye==='hoshi'){R(8,9,2,3,'#6a3e26');R(14,9,2,3,'#6a3e26');P([[8,9],[14,9]],'#ffffff');P([[9,11],[15,11]],'#ffe6a8');P([[7,9],[16,9]],'#6a3e26');}
 if(eye==='smile'){P([[7,11],[8,10],[9,10],[10,11],[13,11],[14,10],[15,10],[16,11]],INK);}
 if(eye==='line'){R(8,10,2,1,INK);R(14,10,2,1,INK);P([[7,9],[16,9]],SKIND);}
 if(eye==='dot'){R(8,10,2,2,INK);R(14,10,2,2,INK);P([[8,10],[14,10]],'#ffffff');}
 if(eye==='tare'){R(8,10,2,2,INK);R(14,10,2,2,INK);P([[8,10],[14,10]],'#ffffff');P([[9,11],[15,11]],ec);R(8,9,2,1,INK);R(14,9,2,1,INK);P([[7,10],[16,10]],INK);P([[8,7],[9,7],[14,7],[15,7]],'#8a6a5a');}
 if(eye==='half'){R(8,10,2,2,INK);R(14,10,2,2,INK);R(7,9,3,1,INK);R(14,9,3,1,INK);P([[9,11],[15,11]],ec);}
 if(p.lash)P([[7,8],[16,8],[7,9],[16,9]],INK);
 if(p.brow){R(7,7,4,1,p.brow);R(13,7,4,1,p.brow);}
 if(p.makeup){R(7,8,3,1,p.makeup);R(14,8,3,1,p.makeup);if(eye!=='tare')P([[7,8],[16,8]],INK);}
 if(!p.noBlush){if(p.thin){R(8,12,1,1,'#f59ab0');R(15,12,1,1,'#f59ab0');}else{R(6,12,2,1,p.makeup?'#f07090':'#f59ab0');R(16,12,2,1,p.makeup?'#f07090':'#f59ab0');}}
 if(p.eyeUp)oy+=1;
 if(p.jaw){P([[7,13],[16,13]],SKIND);R(8,14,8,1,SKIND);}
 if(p.beard){const bd=p.beard;R(9,14,6,1,bd);P([[8,13],[15,13],[10,15],[11,15],[12,15],[13,15]],bd);}
 if(p.mouth==='grin'){R(9,12,6,1,INK);R(10,13,4,1,'#ffffff');P([[9,13],[14,13]],INK);R(10,14,4,1,INK);}
 else if(p.mouth==='open'){R(11,12,2,1,INK);R(11,13,2,1,'#e8607a');}
 else if(p.mouth==='soft'){R(11,13,2,1,'#c0605a');}
 else if(p.lip){R(10,13,4,1,p.lip);P([[11,12],[12,12]],shade(p.lip,-.15));}
 else {P([[10,12],[13,12]],INK);R(11,13,2,1,INK);}
 if(p.glasses&&p.thin){const g=p.glasses;R(7,8,4,1,g);R(7,11,4,1,g);R(7,8,1,4,g);R(10,8,1,4,g);R(13,8,4,1,g);R(13,11,4,1,g);R(13,8,1,4,g);R(16,8,1,4,g);R(11,9,2,1,g);}else if(p.glasses){const g=p.glasses;R(6,8,5,1,g);R(6,12,5,1,g);R(6,8,1,5,g);R(10,8,1,5,g);R(13,8,5,1,g);R(13,12,5,1,g);R(13,8,1,5,g);R(17,8,1,5,g);R(11,9,2,1,g);R(7,9,1,3,SKIN);R(16,9,1,3,SKIN);P([[9,9],[14,9]],SKIN);}
 // 体
 R(10,15,4,1,SKIN);
 const tl=7+(p.slim?1:0)-(p.wide?1:0),tw=10-(p.slim?2:0)+(p.wide?2:0),ax=tl-2,bx=tl+tw,pose=p.pose||'';
 R(tl,16,tw,6,top);R(8,15,2,1,top);R(14,15,2,1,top);if(p.cami){R(8,15,8,2,SKIN);P([[9,15],[9,16],[14,15],[14,16]],top);}
 // 左うで（ポーズ）
 const up=()=>{R(ax-1,15,2,2,topD);R(ax-3,11,2,5,topD);R(ax-3,9,2,2,SKIN);};
 if(pose==='wave'){up();P([[ax-4,8],[ax-1,8]],SKIN);}
 else if(pose==='peace'){up();R(ax-3,9,3,2,SKIN);P([[ax-3,7],[ax-3,8],[ax-1,7],[ax-1,8]],SKIN);}
 else if(pose==='fist'){up();R(ax-4,9,3,2,SKIN);P([[ax-4,9]],SKIND);}
 else if(pose==='hip'){R(ax-1,16,2,3,topD);R(ax,19,2,1,SKIN);}
 else if(pose==='chin'){R(ax,16,2,2,topD);R(ax+1,18,3,1,topD);R(9,14,2,1,SKIN);R(ax+2,15,2,3,topD);}
 else {R(ax,16,2,5,topD);R(ax,21,2,1,SKIN);}
 if(pose==='banzai'){up();P([[ax-4,8],[ax-1,8]],SKIN);R(bx-1,15,2,2,topD);R(bx+1,11,2,5,topD);R(bx+1,9,2,2,SKIN);P([[bx,8],[bx+3,8]],SKIN);}else if(bike){R(bx,16,2,3,topD);R(bx-1,19,2,1,SKIN);}else{R(bx,16,2,5,topD);R(bx,21,2,1,SKIN);}
 if(p.pocket&&!pose){R(ax,21,2,1,shade(bot,-.15));R(bx,21,2,1,shade(bot,-.15));}
 if(p.plaid){for(let y=16;y<22;y++)for(let x=7;x<17;x++){if(x%3===0||y%3===0)R(x,y,1,1,p.plaid)}for(let y=16;y<21;y++){if(y%3===0){R(5,y,2,1,p.plaid);R(17,y,2,1,p.plaid)}}}
 if(p.collar)P([[10,16],[13,16]],p.collar);
 if(p.print==='yutaka')P([[8,16],[9,16],[10,16],[11,16],[12,16],[13,16],[14,16],[15,16],[8,17],[10,17],[13,17],[15,17],[8,18],[9,18],[10,18],[11,18],[12,18],[13,18],[14,18],[15,18],[9,19],[10,19],[11,19],[12,19],[13,19],[14,19],[10,20],[13,20],[8,21],[9,21],[10,21],[11,21],[12,21],[13,21],[14,21],[15,21]],'#ffffff');
 if(p.print==='neko'){P([[10,17],[13,17]],'#8a909c');R(10,18,4,2,'#8a909c');P([[11,18],[12,18]],'#2a1e1a');P([[14,19],[15,18]],'#8a909c');}
 if(p.print==='band'){R(9,17,6,1,'#c8ccd4');P([[10,19],[12,19],[14,19],[11,20],[13,20]],'#9a7ac8');}
 if(p.print==='fish'){P([[10,18],[11,17],[12,17],[11,19],[12,19],[13,18],[14,17],[14,19]],'#ffffff');}
 if(p.print==='usagi'){P([[11,17],[13,17],[11,18],[13,18]],'#b8bec9');R(10,19,5,2,'#b8bec9');P([[11,19],[13,19]],'#2a1e1a');P([[12,20]],'#f59ab0');}
 if(p.print==='kira'){P([[9,17],[13,17],[11,19],[15,19],[8,20],[12,21],[14,21],[10,18]],'#f5d63d');P([[12,17],[9,19],[14,18],[10,21]],'#ff9ac8');P([[11,17],[13,20],[8,18],[15,17]],'#8ad0f0');P([[10,20],[13,18]],'#fff6b0');}
 if(p.print==='color'){P([[8,17],[9,17],[12,18],[13,18],[9,20],[10,20],[15,17]],'#ff9a2a');P([[10,17],[14,19],[15,19],[8,19],[11,21]],'#3ab0e8');P([[11,18],[12,20],[13,20],[16,20]],'#7fcf5a');P([[13,17],[9,18],[14,21],[10,19]],'#ff7ab0');P([[15,18],[11,20]],'#f5d63d');}
 if(p.necklace){P([[10,16],[13,16],[11,17],[12,17]],'#e8c46a');R(11,18,2,1,ac==='#ffffff'?'#ffffff':ac);P([[11,18]],'#e8c46a');}
 if(p.watch){R(bx,20,2,1,p.watch);P([[bx,20]],shade(p.watch,.4));}
 if(p.pouch){const pc=p.pouch;P([[15,15],[14,16],[13,17],[12,18],[11,19],[10,20],[9,21]],shade(pc,-.3));R(5,20,4,3,pc);R(5,20,4,1,shade(pc,-.2));P([[7,21]],'#f5d63d');}
 if(p.pack){R(8,16,1,5,shade(p.pack,-.1));R(15,16,1,5,shade(p.pack,-.1));}
 // 下
 if(bike){R(8,21,8,2,bot);R(12,23,3,2+L,bot);R(10,22,3,1,shade(bot,-.15));}else{R(8,22,8,1,bot);R(8,23,3,3+L,bot);R(13,23,3,3+L,bot);}
 if(p.shorts)R(7,22,10,2,p.shorts);
 if(p.legPlaid&&!bike){for(let y=22;y<26+L;y++)for(const x of [8,9,10,13,14,15])if((x+y)%2===0)R(x,y,1,1,p.legPlaid);}
 if(p.knee){R(8,24,3,2+L,SKIN);R(13,24,3,2+L,SKIN);}
 if(p.calf){R(8,25+L,3,1,SKIN);R(13,25+L,3,1,SKIN);}
 if(p.skirt)R(7,21,10,3,p.skirt);
 if(p.socks){R(8,25+L,3,1,p.socks);R(13,25+L,3,1,p.socks);P([[8,25+L],[10,25+L],[14,25+L]],'#f0c8d8');}
 const sh=p.shoe||ac;if(bike){R(11,25+L,4,1,sh);}else{R(7,26+L,4,1,sh);R(13,26+L,4,1,sh);P([[7,26+L],[16,26+L]],shade(sh,-.35));if(p.boots){R(7,25+L,4,1,sh);R(13,25+L,4,1,sh);R(7,27+L,2,1,shade(sh,-.35));R(13,27+L,2,1,shade(sh,-.35));P([[8,25+L],[14,25+L]],shade(sh,.3));}}
 if(p.ncap){R(7,1,10,3,'#ffffff');R(6,3,12,1,'#ffffff');R(8,0,8,1,'#ffffff');R(8,3,8,1,'#e8eef4');P([[11,1],[12,1],[11,2],[12,2]],p.ncap);}
 if(p.tsuya)P([[7,11],[16,11],[9,6]],'#fff6ee');
 if(p.earring){P([[5,11],[18,11]],p.earring);P([[5,12],[18,12]],shade(p.earring,-.25));}
 if(p.choker)P([[9,15],[10,16],[11,16],[12,16],[13,16],[14,15]],p.choker);
 if(p.clip)P([[16,5],[17,5],[17,4]],p.clip);if(p.nekoEar){const ne=p.nekoEar;P([[6,1],[7,1],[6,0],[8,2],[16,1],[17,1],[17,0],[15,2]],ne);P([[7,1],[16,1]],'#f59ab0');}
 // 好きなトレーニング
 if(p.train==='kaatsu'){if(!pose)R(ax,17,2,1,'#2b2f3a');R(bx,17,2,1,'#2b2f3a');}
 if(p.train==='yoga')R(3,27+L,18,1,p.mat||ac);
 // 呼吸法（カパラバティ）の印は出さない（2026-11-28 MITSUさん「わかりにくい」）
 // レベルの装備（今の進化と同じ段階）
 if(has(1)&&!has(19)){R(5,3,14,1,'#e2483d');P([[4,4],[3,5]],'#e2483d');}
 if(has(3)){R(5,20,2,1,'#ffffff');R(17,20,2,1,'#ffffff');}
 if(has(4)){R(7,21,10,1,has(15)?'#c8961a':'#6b4a2b');R(11,21,2,1,has(15)?'#f2c230':'#c3cad6');}
 if(has(19)){P([[8,0],[11,0],[12,0],[15,0]],'#ffe27a');R(8,1,8,2,'#ffe27a');P([[11,1],[12,1]],'#e2483d');}
 // 手に持つ好きなもの
 const I={
  kuri:()=>{P([[21,18]],'#8a4a24');R(20,19,3,2,'#8a4a24');R(20,21,3,1,'#e8c890');P([[20,19]],'#b8784a')},
  ichigo:()=>{P([[20,18],[22,18]],'#4f9a2a');P([[21,18]],'#3f8a2a');R(20,19,3,2,'#ee4a5a');P([[21,21]],'#ee4a5a');P([[20,19],[22,20]],'#ffe08a')},
  choco:()=>{R(20,17,3,5,'#6a3a22');R(20,20,3,2,'#f4a0b8');P([[21,18]],'#4a2614')},
  ninjin:()=>{P([[21,16],[22,16],[21,17]],'#3f8a2a');R(20,18,3,1,'#f39a1e');R(20,19,2,1,'#f39a1e');P([[21,20],[21,21]],'#f39a1e')},
  kabocha:()=>{P([[21,17]],'#8a6a3a');R(19,18,5,3,'#2f6a3a');P([[21,18],[21,19],[21,20]],'#1f4a22')},
  weight:()=>{R(19,19,5,3,'#ff8a2a');R(20,18,3,1,'#ff8a2a');P([[20,19]],'#ffc08a');R(20,21,3,1,'#c8601a')},
  onigiri:()=>{P([[21,17]],'#ffffff');R(20,18,3,1,'#ffffff');R(19,19,5,2,'#ffffff');R(20,20,3,2,'#2a3a2a')},
  pan:()=>{R(19,18,5,1,'#d8954a');R(19,19,5,3,'#f3d9a0');R(19,19,1,3,'#d8954a');R(23,19,1,3,'#d8954a')},
  sakana:()=>{R(19,19,4,2,'#7aa8d8');P([[23,18],[23,21],[22,19],[22,20]],'#7aa8d8');P([[20,19]],'#2a1e1a');P([[19,20]],'#c8dcf0')},
  chikuwa:()=>{R(20,16,2,6,'#f0d8a8');R(20,17,2,1,'#b07a40');R(20,19,2,1,'#b07a40');P([[20,16],[21,16]],'#c09060')},
  pasta:()=>{R(19,21,5,1,'#ffffff');R(19,19,5,2,'#f2c860');P([[20,19],[22,20]],'#e8452c');P([[21,18]],'#4f9a2a')},
  gohan:()=>{R(19,18,5,2,'#ffffff');P([[20,17],[21,17],[22,17]],'#ffffff');R(19,20,5,2,'#e2483d');P([[20,20]],'#f5d63d')},
  banana:()=>{P([[22,16],[22,17],[21,18],[20,19],[20,20],[21,21]],'#f5d63d');P([[23,16]],'#6b4a2b');P([[21,19],[21,20]],'#f5e27a')},
  nasu:()=>{P([[21,16],[22,16]],'#3f8a2a');R(20,17,3,1,'#3f8a2a');R(20,18,3,3,'#6a3a9a');R(21,21,2,1,'#6a3a9a');P([[20,18]],'#9a6ac8')},
  kiwi:()=>{R(20,18,3,4,'#8a6a3a');R(19,19,5,2,'#8a6a3a');R(20,19,3,2,'#7ac83a');P([[21,20]],'#f5f0d0');P([[20,19],[22,20]],'#2a1e1a')},
  kyuri:()=>{R(20,16,2,6,'#3f8a2a');P([[20,17],[21,19],[20,21]],'#7fbf2a');P([[21,15]],'#f5d63d')},
  suika:()=>{R(19,18,5,1,'#3f8a2a');R(19,19,5,1,'#f5f0d0');R(20,20,3,1,'#ee4a5a');P([[21,21]],'#ee4a5a');P([[20,20],[22,20]],'#2a1e1a')},
  ringo:()=>{P([[21,16]],'#8a5a2a');P([[22,16]],'#4f9a2a');R(19,17,5,4,'#e2483d');R(20,21,3,1,'#e2483d');P([[20,18]],'#ff9a90')},
  mikan:()=>{P([[21,17]],'#4f9a2a');R(19,18,5,3,'#ff9a2a');R(20,21,3,1,'#ff9a2a');P([[20,18]],'#ffd08a')},
  age:()=>{R(19,18,5,4,'#e8b048');R(20,19,3,2,'#f5d080');P([[19,18],[23,21]],'#c88a2a')},
  jaga:()=>{R(19,18,5,3,'#c8a060');R(20,21,3,1,'#c8a060');P([[20,19],[22,20]],'#8a6a3a');P([[21,18]],'#e8c890')},
  kaki:()=>{P([[20,17],[21,17],[22,17]],'#4f9a2a');P([[21,16]],'#6b4a2b');R(19,18,5,3,'#f07a2a');R(20,21,3,1,'#f07a2a');P([[20,18]],'#ffb070')},
  komatsuna:()=>{R(20,15,3,4,'#3f9a3a');P([[19,15],[23,16],[19,17]],'#3f9a3a');P([[21,16],[20,17]],'#7fcf5a');R(21,19,1,3,'#d8f0c0')},
  avocado:()=>{R(20,17,3,1,'#3a6a2a');R(19,18,5,3,'#3a6a2a');R(20,18,3,3,'#c8e07a');P([[21,19],[21,20]],'#8a5a2a');R(20,21,3,1,'#3a6a2a')},
  budou:()=>{P([[21,16]],'#6b4a2b');R(19,17,5,1,'#a8d85a');R(20,18,3,2,'#a8d85a');P([[21,20]],'#a8d85a');P([[19,17],[22,18],[21,19]],'#d8f09a');P([[20,17],[23,17]],'#7aaa3a')},
  wine:()=>{R(19,16,4,1,'#e8f0f8');R(19,17,4,2,'#9a1a3a');P([[19,17]],'#c83a5a');R(20,19,2,1,'#d8e4f0');R(21,20,1,1,'#d8e4f0');R(20,21,3,1,'#d8e4f0')},
  bara:()=>{R(20,15,3,3,'#d8203a');P([[21,16]],'#a01028');P([[20,15],[22,17]],'#f05068');R(21,18,1,4,'#3f8a2a');P([[22,19],[20,20]],'#4fa83a')},
  hikouki:()=>{R(18,18,7,2,'#e8eef8');P([[24,18]],'#7aa8d8');R(20,16,2,2,'#3a7ae8');R(20,20,2,2,'#3a7ae8');P([[18,17]],'#e2483d');P([[22,18],[23,18]],'#7aa8d8')},
  sketch:()=>{R(18,16,6,6,'#ffffff');R(18,16,6,1,'#e2483d');P([[19,16],[21,16],[23,16]],'#c8ccd4');P([[19,18],[20,19],[21,18],[22,19]],'#3a7ae8');P([[20,20],[21,20],[22,20]],'#7fbf2a');R(24,17,1,5,'#d8dce4')},
  baseball:()=>{R(20,18,3,3,'#ffffff');P([[21,17],[21,21],[19,19],[23,19]],'#ffffff');P([[20,18],[19,19],[20,20],[22,18],[23,19],[22,20]],'#e86a6a')},
  nobori:()=>{R(20,2,1,21,'#8a6a3a');R(21,3,5,15,'#1e78c8');R(21,3,5,1,'#f5d63d');R(21,17,5,1,'#f5d63d');P([[20,2]],'#f5d63d');R(19,19,2,2,SKIN)},
  shiroan:()=>{R(19,18,5,3,'#fbf6ec');R(20,17,3,1,'#fbf6ec');R(20,21,3,1,'#efe4cc');P([[21,18]],'#f5a8c0');P([[20,19],[22,20]],'#f3ead8')},
  shirokuma:()=>{R(19,18,5,4,'#f8f8f4');P([[19,17],[23,17]],'#f8f8f4');P([[20,19],[22,19]],'#2a1e1a');P([[21,20]],'#2a1e1a');P([[19,17],[23,17]],'#e8e8e0')},
  nunchaku:()=>{R(20,15,1,4,'#c8963a');R(22,19,1,4,'#c8963a');P([[21,19]],'#9aa0aa');P([[20,15],[22,22]],'#8a6020')},
  game:()=>{R(18,19,6,3,'#7a8aa0');P([[19,20],[18,20]],'#2b2b33');P([[22,20]],'#e2483d');P([[23,19]],'#3a7ae8');P([[19,19],[19,21]],'#2b2b33')},
  inu:()=>{R(19,18,5,4,'#d8a868');P([[19,17],[23,17]],'#8a5a32');P([[19,18],[23,18]],'#8a5a32');P([[20,19],[22,19]],'#2a1e1a');P([[21,20]],'#2a1e1a')},
  fudge:()=>{R(19,18,4,4,'#c8963a');R(19,18,4,1,'#e0b860');P([[20,19],[22,20]],'#a87828');P([[23,19],[23,20],[23,21]],'#8a6020')},
  drum:()=>{P([[19,15],[20,16],[21,17],[22,18],[23,19]],'#e8c890');P([[22,15],[22,16],[21,17],[21,18],[20,19]],'#d8b070');P([[19,15],[22,15]],'#fff4dc')},
  beer:()=>{R(19,17,4,5,'#f2b630');R(19,16,4,1,'#ffffff');P([[20,15],[21,15]],'#ffffff');R(23,18,1,3,'#d8e4f0');P([[20,18],[20,19]],'#ffd870')},
  tama:()=>{R(20,18,3,3,'#f5d63d');P([[21,17],[21,21],[19,19],[23,19]],'#f5d63d');P([[20,18]],'#fff6b0');P([[21,16]],'#c88a2a')},
  youkan:()=>{R(19,17,5,5,'#6a2030');R(19,17,5,1,'#8a3044');P([[20,18],[21,18]],'#a04a5a');R(19,21,5,1,'#4a1420')},
  golf:()=>{R(21,10,1,11,'#c8ccd4');R(21,9,1,2,'#2b2b33');R(21,21,3,1,'#8a909c');P([[23,20]],'#8a909c');R(18,21,2,2,'#ffffff');P([[18,21]],'#e8eef4')},
  neko:()=>{R(19,18,5,4,'#c8ccd4');P([[19,17],[23,17],[19,16],[23,16]],'#c8ccd4');P([[19,17],[23,17]],'#f5a8c0');P([[20,19],[22,19]],'#2a1e1a');P([[21,20]],'#f59ab0');P([[18,19],[24,19]],'#8a909c');P([[24,21],[24,20]],'#c8ccd4')},
  juice:()=>{R(19,16,4,1,'#e8f0f8');R(19,17,4,5,'#ff9a2a');P([[19,17],[19,18]],'#ffc070');R(19,21,4,1,'#e8f0f8');P([[22,14],[22,15],[23,13]],'#e2483d');P([[18,17],[18,18]],'#e8f0f8')},
  camera:()=>{R(18,18,6,4,'#3a3f4d');R(19,17,2,1,'#3a3f4d');R(20,19,3,2,'#c8dcf0');P([[21,19]],'#ffffff');P([[23,18]],'#e2483d');R(18,18,6,1,'#5a6070')},
  football:()=>{R(19,18,5,3,'#8a4a24');P([[18,19],[24,19]],'#8a4a24');R(20,19,3,1,'#ffffff');P([[21,18],[21,20]],'#ffffff');P([[19,18],[23,20]],'#6a3418')},
  cookie:()=>{R(20,18,3,4,'#d8a058');R(19,19,5,2,'#d8a058');P([[20,19],[22,20],[21,21]],'#5a3418');P([[22,18]],'#f0c890')},
  imo:()=>{R(20,18,3,1,'#b03c74');R(19,19,4,1,'#b03c74');R(20,20,3,1,'#b03c74');P([[20,18]],'#e080b0')},
 };
 if(p.item&&I[p.item]){dx=bike?1:bx-17;const sv=L;I[p.item]();dx=0;}
 if(p.ame){P([[20,10],[22,10],[21,9],[21,11]],'#ff7aa8');P([[21,10]],'#fff0f5');}
 // 十勇士と同じように、まわりをこい色でふちどる
 const d=c.getImageData(0,0,GW,GH),a=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&d.data[(y*GW+x)*4+3]>200;
 c.fillStyle='#3a2a22';for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))c.fillRect(x,y,1,1);
}
// 横にとめた自転車（ゲストの持ちもの）
function paintBike(cv,fc){const W=26,H=18;cv.width=W;cv.height=H;const c=cv.getContext('2d');c.clearRect(0,0,W,H);
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const wc='#3a3f4d',y0=12;
 const ring=cx=>{for(let a=0;a<32;a++){const t=a/32*Math.PI*2;R(Math.round(cx+4*Math.cos(t)),Math.round(y0+4*Math.sin(t)),1,1,wc)}R(cx,y0,1,1,'#c8ccd4');[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{R(cx+a*2,y0+b*2,1,1,'#c8ccd4')})};
 ring(5);ring(20);
 const line=(x1,y1,x2,y2,col)=>{const n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));for(let i=0;i<=n;i++)R(Math.round(x1+(x2-x1)*i/n),Math.round(y1+(y2-y1)*i/n),1,1,col||fc)};
 line(5,y0,10,y0-6);line(10,y0-6,18,y0-6);line(18,y0-6,20,y0);line(10,y0-6,12,y0);line(12,y0,5,y0);line(10,y0-6,9,y0-8);line(18,y0-6,17,y0-10);
 R(7,y0-9,4,1,'#2b2b33');R(16,y0-11,3,1,'#2b2b33');R(11,y0,2,1,'#8a909c');
 const d=c.getImageData(0,0,W,H),a=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d.data[(y*W+x)*4+3]>200;
 c.fillStyle='#3a2a22';for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))c.fillRect(x,y,1,1);
}
function paintSide(cv,kind){const W=26,H=18;cv.width=W;cv.height=H;const c=cv.getContext('2d');c.clearRect(0,0,W,H);
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},P=(a,col)=>a.forEach(([x,y])=>R(x,y,1,1,col));
 if(kind==='torii'){const r='#e2483d',rd='#b8302a';R(3,2,20,2,'#2b2b33');R(2,1,2,2,'#2b2b33');R(22,1,2,2,'#2b2b33');R(4,4,18,1,r);R(5,7,16,1,r);R(12,5,2,2,rd);R(7,4,2,14,r);R(17,4,2,14,r);R(8,4,1,14,rd);R(18,4,1,14,rd);R(6,16,4,2,'#2b2b33');R(16,16,4,2,'#2b2b33');}
 if(kind==='dog'){const w='#f3e6c8',b='#c8955a';R(6,8,12,5,w);R(14,4,6,6,w);R(13,4,2,4,b);R(19,4,2,4,b);P([[15,6],[18,6]],'#2a1e1a');P([[17,8]],'#2a1e1a');P([[16,9]],'#ee5a7a');R(6,13,2,3,w);R(10,13,2,3,w);R(15,13,2,3,w);P([[4,7],[5,8]],w);R(8,9,3,2,b);}
 const d=c.getImageData(0,0,W,H),a=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d.data[(y*W+x)*4+3]>200;
 c.fillStyle='#3a2a22';for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))c.fillRect(x,y,1,1);
}
return {paint,paintBike,paintSide,GW,GH};
})();

(function(){
if(typeof S==='undefined'||typeof render!=='function'||typeof drawScene!=='function')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fb=()=>window.AUTH&&AUTH.on&&AUTH.user&&window.firebase&&firebase.apps&&firebase.apps.length;
const fs=()=>firebase.firestore();
const isAdm=()=>typeof ADMIN!=='undefined'&&ADMIN;
const isG=()=>fb()&&!isAdm()&&AUTH.role==='member';
const isTr=()=>fb()&&isAdm()&&AUTH.role==='trainer';
// 2026-11-29 MITSUさん「キャラの設定を入れるなら、僕の方でやりたい」：キャラの読みこみ・保存・外す・名簿の先作りは代表者だけ
const isOwn=()=>isTr()&&!!AUTH.owner;
const nz=x=>String(x||'').replace(/[\s　]/g,'');
const RULE='Firebaseのルール（iwaiMe）の貼りかえが必要かもしれません（代表者にお知らせください）';

// ---------- 入れてよい項目だけにする（へんな値は入れない） ----------
const KEYS=['pose','style','bang','hair','top','bottom','accent','necklace','item','train','eye','slim','tall','shorts','lash','mouth','glasses','print','skirt','wide','cap','shoe','pack','mat','eyeC','thin','knee','clip','plaid','packBig','side','tieLow','ame','hat','ribbon','brow','noBlush','jaw','towel','collar','socks','skin','bangC','nekoEar','lip','makeup','bangHalf','cami','beard','watch','pouch','legPlaid','spikeTop','earVol','eyeUp','roundHead','tsuya','boots','calf','hairMix','fluffy','pocket','sleeve','earring','choker','ncap'];
function clean(p){const o={};if(!p||typeof p!=='object')return o;
 KEYS.forEach(k=>{const v=p[k];if(v===1||v===true)o[k]=1;else if(typeof v==='string'&&/^[#a-z0-9]{1,12}$/i.test(v))o[k]=v});return o}
window.kqCharaClean=clean;

// ---------- ゲスト：冒険者画面のキャラを、自分のアバターにする ----------
// iwai.js が iwaiMe/{本人ID} を読んだ時に window.KQ_MYCH を入れる（読みこみは増えない）
// 2026-11-29 MITSUさん「中身が見えないようにしたい。絶対に」：ゲストが読める iwaiMe.ch には「絵（PNG画像）」だけを置く。
// 髪型・持ち物・トレーニングの種類などの設定の記号、担当・保存した人の名前は入れない。ゲストの端末は画像を貼るだけ（設定は持たない）。
const STG=[0,1,3,4,10,14,15,16,18,19]; // paint() の装備が変わる段階
const PNG=/^data:image\/png;base64,[A-Za-z0-9+\/=]{20,12000}$/;
function isImg(ch){return !!(ch&&typeof ch==='object'&&PNG.test(String(ch.s0||'')))}
function bake(p){const o={};STG.forEach(st=>{const c=document.createElement('canvas');KQPX.paint(c,p,st);o['s'+st]=c.toDataURL('image/png')});
 if(p.side){const c=document.createElement('canvas');if(p.side==='bike')KQPX.paintBike(c,'#2f6a4a');else KQPX.paintSide(c,p.side);o.sd=c.toDataURL('image/png')}return o}
window.kqCharaBake=bake;
function imgs(ch){const o={st:{},sd:null};STG.forEach(st=>{const v=ch['s'+st];if(PNG.test(String(v||''))){const i=new Image();i.src=v;o.st[st]=i}});
 if(PNG.test(String(ch.sd||''))){const i=new Image();i.src=ch.sd;o.sd=i}return o}
function pick(I,st){let b=null;STG.forEach(k=>{if(k<=st&&I.st[k])b=I.st[k]});return b||I.st[0]}
function redraw(){try{if(window.KQ_MYCH&&tab==='hero'){const c=document.getElementById('sp'),m=typeof me==='function'?me():null;if(c&&m)drawScene(c,m)}}catch(e){}}
const _sp=window.drawSprite;
window.drawSprite=function(cv,m){
 const I=window.KQ_MYCH;
 if(I&&m&&m.id==='me'&&isG()){try{const im=pick(I,Math.min(20,stageFor(m.look,levelOf(total(m)).lv)));if(im){cv.width=30;cv.height=30;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,30,30);
   if(im.complete&&im.naturalWidth)c.drawImage(im,0,0);else im.onload=redraw;return}}catch(e){console.warn('gchara',e)}}
 return _sp.apply(this,arguments)};
const _sc=window.drawScene;
window.drawScene=function(cv,m){const r=_sc.apply(this,arguments);
 const I=window.KQ_MYCH;
 if(I&&I.sd&&m&&m.id==='me'&&isG()){try{if(I.sd.complete&&I.sd.naturalWidth){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(I.sd,196,74,78,54)}else I.sd.onload=redraw}catch(e){console.warn('gchara',e)}}
 return r};
// 前の形（設定の記号）は、ゲストの画面では使わない（トレーナーが管理ページをひらいた時に絵だけの形へ直す）
window.kqCharaMe=function(ch){window.KQ_MYCH=isImg(ch)?imgs(ch):null;redraw()};

// ---------- トレーナー：管理ページ［★ 管理］→ 👥 ゲストの見守り →「🎨 ゲストのキャラ」 ----------
const T={L:null,ch:{},busy:0,err:'',imp:null,msg:'',open:false}; // open＝画面を描き直しても、ひらいたままにする
async function load(force){if(T.busy)return;if(T.L&&!force)return draw();T.busy=1;T.err='';draw();
 try{const [r,w]=await Promise.all([kqRoles(),fs().collection('iwaiMe').get()]);
  const L=[];r.forEach(x=>{const v=x.data();if(x.id.startsWith('g_')||v.role!=='member')return;L.push({uid:x.id,name:v.name||'（名前なし）'})});
  L.sort((a,b)=>a.name.localeCompare(b.name,'ja'));T.L=L;T.ch={};const old=[];w.forEach(x=>{const v=x.data();if(v&&v.ch&&typeof v.ch==='object'){if(isImg(v.ch))T.ch[x.id]=v.ch;else old.push([x.id,v.ch])}else if(v&&v.chBy)old.push([x.id,null])});
  for(const [u,c] of old){try{const d={chBy:firebase.firestore.FieldValue.delete()};if(c){const b=bake(clean(c));d.ch=b;T.ch[u]=b}await fs().doc('iwaiMe/'+u).set(d,{merge:true})}catch(e){console.warn('gchara old',e)}}}
 catch(e){console.warn('gchara',e);T.err=e&&e.code==='permission-denied'?RULE:'読みこめませんでした。電波のよい所でもう一度ひらいてください'}
 T.busy=0;draw()}
// 貼ったデータの名前と、アプリに登録したゲストの名前をくらべる（同じ名前 → 決まり。姓か名だけ同じ人が1人だけ → 「たしかめて」）
function guess(n){const a=nz(n);if(!T.L)return['',''];const ex=T.L.filter(x=>nz(x.name)===a);if(ex.length===1)return[ex[0].uid,'ok'];
 const parts=[a.slice(0,2),a.slice(-2)].filter(s=>s.length===2);const pt=T.L.filter(x=>parts.some(s=>nz(x.name).includes(s)));if(pt.length===1)return[pt[0].uid,'chk'];return['','']}
function parse(txt){txt=String(txt||'').trim();if(txt.startsWith('KQCHARA1'))txt=txt.slice(8);let a;try{a=JSON.parse(txt)}catch(e){return null}
 if(!Array.isArray(a))return null;return a.filter(x=>x&&x.n&&x.p).slice(0,200).map(x=>{const [uid,st]=guess(x.n);return{n:String(x.n).slice(0,30),tr:String(x.tr||'').slice(0,12),p:clean(x.p),uid,st}})}
function cv(p,cls){return `<canvas class="${cls||'gcc'}" data-gp='${E(JSON.stringify(p))}'></canvas>`}
function paintAll(box){box.querySelectorAll('canvas[data-gp]').forEach(c=>{try{KQPX.paint(c,JSON.parse(c.dataset.gp),0)}catch(e){}})}
function draw(){const box=document.getElementById('gchara');if(!box)return;const inner=box.querySelector('.gcin');if(!inner)return;
 if(T.busy){inner.innerHTML='<p class="muted">読みこみ中…</p>';return}
 if(T.err){inner.innerHTML=`<p class="gcerr">${E(T.err)}</p><button type="button" class="gcb" data-gr>もう一度読む</button>`;inner.querySelector('[data-gr]').onclick=()=>load(1);return}
 if(!T.L){inner.innerHTML='';return}
 const has=T.L.filter(x=>T.ch[x.uid]);
 let h=`<p class="gcnote">キャラが見えるのは、<b>ゲスト本人</b>（冒険者画面の島の上）と<b>トレーナー</b>だけです。ほかのゲストには見えません。ゲストのアプリに届くのは<b>絵（画像）だけ</b>で、設定の中身（髪型・持ち物・トレーニングの種類・担当など）は届きません。</p>
 <h3>キャラが入っているゲスト（${has.length}人）</h3>`;
 h+=has.length?`<div class="gcg">${has.map(x=>`<div class="gcc1"><img class="gcimg" alt="" src="${E(T.ch[x.uid].s0)}"><b>${E(x.name)}さん</b>${isOwn()?`<button type="button" class="gcx" data-gx="${E(x.uid)}">外す</button>`:''}</div>`).join('')}</div>`:'<p class="muted">まだいません。</p>';
 if(!isOwn()){h+='<p class="gcnote">🔒 キャラの設定を入れる・外すのは<b>代表者だけ</b>です。</p>';if(T.msg)h+=`<p class="gcmsg">${E(T.msg)}</p>`;inner.innerHTML=h;return}
 h+=`<details class="gcimp"${T.imp?' open':''}><summary><b>📥 キャラのデータをまとめて入れる</b></summary>
 <p class="gcnote">① Claudeが作った「キャラのデータ」（<code>KQCHARA1</code> から始まる文）を、下の欄に全部貼る → ②［読みこむ］→ ③ 1人ずつ「アプリのゲスト」を確かめる → ④［保存する］</p>
 <textarea class="gct" rows="3" placeholder="KQCHARA1[...] を貼ってください" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
 <button type="button" class="gcb" data-gi>読みこむ</button>`;
 if(T.imp){const opt=sel=>`<option value="">— えらんでください —</option>`+T.L.map(x=>`<option value="${E(x.uid)}"${x.uid===sel?' selected':''}>${E(x.name)}${T.ch[x.uid]?'（キャラあり）':''}</option>`).join('');
  const nOk=T.imp.filter(x=>x.uid).length;
  h+=`<p class="gcnote">${T.imp.length}人分を読みこみました。<b>緑</b>＝名前が同じ、<b>黄色</b>＝たぶん同じ（たしかめてください）、<b>白</b>＝まだ選んでいません。アプリに登録していない人は「えらんでください」のままでOKです（保存しません）。</p>
  <div class="gcl">${T.imp.map((x,i)=>`<div class="gcr ${x.uid?(x.st==='ok'?'ok':'chk'):''}">${cv(x.p)}<div class="gcrn"><b>${E(x.n)}さん</b><small>${E(x.tr)}${x.tr?'トレーナー担当':''}</small><select data-gs="${i}">${opt(x.uid)}</select></div></div>`).join('')}</div>
  <button type="button" class="gcb gcsave" data-gv>✅ えらんだ ${nOk}人に保存する</button>
  <p class="gcnote">まだアプリに登録していない人も、<b>先に名簿を作れます</b>。「👥 担当ゲスト」に、カタカナの名前・担当トレーナー・キャラが入ります（トレーナーだけが見られる所。ゲストには見えません）。登録した後に、ゲスト名簿の［🔗 先に作った名簿とつなぐ］でつなぎます。</p>
  <button type="button" class="gcb gcsave" data-gp>📒 ${T.imp.length}人の名簿を先に作る</button>`}
 if(T.msg)h+=`<p class="gcmsg">${E(T.msg)}</p>`;
 h+='</details>';
 inner.innerHTML=h;paintAll(inner);
 inner.querySelectorAll('[data-gx]').forEach(b=>b.onclick=async()=>{if(!isOwn())return;const u=b.dataset.gx,x=T.L.find(y=>y.uid===u);if(!confirm(`${x?x.name:''}さんのキャラを外しますか？（もとの冒険者の姿にもどります）`))return;b.disabled=true;
  try{await fs().doc('iwaiMe/'+u).set({ch:firebase.firestore.FieldValue.delete(),chBy:firebase.firestore.FieldValue.delete(),chT:Date.now()},{merge:true});delete T.ch[u];toast('外しました');draw()}catch(e){b.disabled=false;alert('外せませんでした：'+(e.code==='permission-denied'?RULE:(e.code||e.message)))}});
 const gp=inner.querySelector('[data-gp]');if(gp)gp.onclick=()=>preMake(gp);
 const gi=inner.querySelector('[data-gi]');if(gi)gi.onclick=()=>{const a=parse(inner.querySelector('.gct').value);if(!a||!a.length){alert('読みこめませんでした。KQCHARA1 から始まる文を、最後まで全部貼ってください');return}T.imp=a;T.msg='';draw()};
 inner.querySelectorAll('[data-gs]').forEach(s=>s.onchange=()=>{const x=T.imp[+s.dataset.gs];x.uid=s.value;x.st=s.value?'ok':'';const r=s.closest('.gcr');if(r){r.classList.toggle('ok',!!s.value);r.classList.remove('chk')}const n=T.imp.filter(y=>y.uid).length,b=inner.querySelector('[data-gv]');if(b)b.textContent=`✅ えらんだ ${n}人に保存する`});
 const gv=inner.querySelector('[data-gv]');if(gv)gv.onclick=async()=>{if(!isOwn())return;const sv=T.imp.filter(x=>x.uid);if(!sv.length){alert('アプリのゲストを1人以上えらんでください');return}
  const dup=sv.map(x=>x.uid).filter((u,i,a)=>a.indexOf(u)!==i);if(dup.length){alert('同じゲストが2回えらばれています。えらび直してください');return}
  if(!confirm(`${sv.length}人のゲストにキャラを保存します。よろしいですか？`))return;gv.disabled=true;gv.textContent='⏳ 保存しています…';
  let ok=0,ng=0,er='';for(const x of sv){try{await fs().doc('iwaiMe/'+x.uid).set({ch:bake(x.p),chT:Date.now(),chBy:firebase.firestore.FieldValue.delete()},{merge:true});T.ch[x.uid]=bake(x.p);ok++}catch(e){ng++;er=e.code==='permission-denied'?RULE:(e.code||e.message)}}
  T.msg=`✅ ${ok}人に保存しました。`+(ng?`　${ng}人は保存できませんでした（${er}）`:'')+'　ゲストが次にアプリを開くと、冒険者画面のキャラが変わります。';
  if(!ng)T.imp=null;draw()};
}
// ---------- 2026-11-29 MITSUさん「今の段階で、こちら側でゲストの名簿を作りたい」 ----------
// 先に作る名簿＝担当ゲスト一覧（トレーナーが「＋ ゲストを登録する」で名前だけ入れたものも、つなぐ候補に出す） guests/pre_{担当}_{名前}（トレーナーだけが読める）{name:カタカナ, coach:担当, pre:1, p:キャラの設定, by, t}
// ゲストが登録したら、ゲスト名簿の［🔗 つなぐ］で roles.name をカタカナに・iwaiMe.ch に絵だけを入れ、guests に uid を残す
const fullTr=t=>{t=nz(t);const L=(typeof TRAINERS!=='undefined'?TRAINERS:[]);return L.find(x=>nz(x)===t)||L.find(x=>nz(x).startsWith(t))||String(t)};
const preId=x=>('pre_'+nz(x.tr)+'_'+nz(x.n)).replace(/[\/.#$\[\]]/g,'_').slice(0,120);
async function preMake(btn){if(!isOwn())return;const L=T.imp||[];if(!L.length)return;
 if(!confirm(`${L.length}人の名簿を、担当ゲスト一覧に先に作ります。よろしいですか？（同じ人は上書き・2回は入りません）`))return;
 btn.disabled=true;btn.textContent='⏳ 作っています…';let ok=0,ng=0,er='';
 for(const x of L){try{await fs().doc('guests/'+preId(x)).set({name:x.n,coach:fullTr(x.tr),pre:1,p:x.p,by:String(AUTH.name||'').slice(0,30),t:Date.now()},{merge:true});ok++}catch(e){ng++;er=e.code==='permission-denied'?'担当がちがう人は、その担当のトレーナーか代表者が作ってください':(e.code||e.message)}}
 if(window.kqDrop)kqDrop('guests');T.msg=`📒 ${ok}人の名簿を先に作りました。「👥 担当ゲスト」に出ます。`+(ng?`　${ng}人は作れませんでした（${er}）`:'');draw()}
async function preList(){const s=await kqCol('guests');const L=[];s.forEach(d=>{const v=d.data();if(v&&v.name&&!d.id.startsWith('u_'))L.push(Object.assign({id:d.id},v))});return L}
function preGuess(name,free){const a=nz(name);if(!a)return'';const k=t=>nz(t).replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
 const ex=free.filter(x=>k(x.name)===k(a));if(ex.length===1)return ex[0].id;const pt=free.filter(x=>k(a).endsWith(k(x.name).replace(/^[A-Z]・/,'')));return pt.length===1?pt[0].id:''}
async function preLink(uid,pre,old){
 await fs().doc('roles/'+uid).update(Object.assign({name:pre.name},pre.coach?{coach:pre.coach}:{}));
 if(pre.p&&typeof pre.p==='object'&&Object.keys(pre.p).length)await fs().doc('iwaiMe/'+uid).set({ch:bake(clean(pre.p)),chT:Date.now(),chBy:firebase.firestore.FieldValue.delete()},{merge:true});
 await fs().doc('guests/'+pre.id).set({uid,lt:Date.now()},{merge:true});
 // 登録した時に自動で作られた担当ゲスト（guests/u_{本人ID}、名前・担当だけ）は、先に作った名簿と2重になるので消す（ほかの中身がある・消せない時はそのまま）
 try{const u=await fs().doc('guests/u_'+uid).get();if(u.exists&&Object.keys(u.data()||{}).every(k=>['name','coach','by','t'].includes(k)))await fs().doc('guests/u_'+uid).delete()}catch(e){} // コース・記録などが入っている時は消さない
 if(window.kqDrop){kqDrop('roles');kqDrop('guests')}}
window.kqPreLinkUI=async function(p,mem,done){if(!isTr())return;const boxes=[...p.querySelectorAll('[data-plk]')];if(!boxes.length)return;
 let L;try{L=await preList()}catch(e){return}if(!L.length)return;
 const free=L.filter(x=>!x.uid);
 boxes.forEach(b=>{const uid=b.dataset.plk,lk=L.find(x=>x.uid===uid);
  if(lk){b.innerHTML=`<small class="plok">🔗 担当ゲストの名簿「${E(lk.name)}」（担当 ${E(lk.coach||'')}）とつながっています</small>`;return}
  if(!free.length){b.innerHTML='';return}
  const m=mem.find(y=>y._id===uid)||{},sg=preGuess(m.name,free);
  const opt=`<option value="">— 担当ゲストの名簿からえらぶ —</option>`+free.slice().sort((x,y)=>(x.coach+x.name).localeCompare(y.coach+y.name,'ja')).map(x=>`<option value="${E(x.id)}"${x.id===sg?' selected':''}>${E(x.name)}（担当 ${E(x.coach||'')}）</option>`).join('');
  b.innerHTML=`<div class="plkw"><b>🔗 担当ゲストの名簿とつなぐ</b><select class="plks">${opt}</select><button type="button" class="plkb">つなぐ</button><small>つなぐと、アプリの名前が名簿の名前（カタカナ）になります（キャラがある人はキャラも入ります）。</small></div>`;
  const sel=b.querySelector(".plks"),bt=b.querySelector(".plkb");
  bt.onclick=async()=>{const pre=free.find(x=>x.id===sel.value);if(!pre){alert('担当ゲストの名簿から、同じ人をえらんでください');return}
   if(!confirm(`${m.name||'この人'}さんを、担当ゲストの名簿「${pre.name}」（担当 ${pre.coach||''}）とつなぎます。アプリの名前は「${pre.name}」になります。よろしいですか？`))return;
   bt.disabled=true;bt.textContent='⏳ つないでいます…';
   try{await preLink(uid,pre);m.name=pre.name;toast(`🔗 ${pre.name}さんとつなぎました`);if(done)done()}catch(e){bt.disabled=false;bt.textContent='つなぐ';alert('つなげませんでした：'+(e.code==='permission-denied'?'担当がちがう名簿です。その担当のトレーナーか代表者がつないでください':(e.code||e.message)))}}})};
function place(){if(!isTr()||tab!=='guild')return;const v=document.getElementById('view');if(!v)return;let d=document.getElementById('gchara');if(d&&v.contains(d))return;
 d=document.createElement('details');d.id='gchara';d.className='acct gchara';d.innerHTML='<summary><b>🎨 ゲストのキャラ（アバター）</b> <small>本人とトレーナーだけに見えます</small></summary><div class="gcin"></div>';
 const a=document.getElementById('iwcal');a?a.after(d):v.appendChild(d);if(T.open)d.open=true;d.addEventListener('toggle',()=>{T.open=d.open;if(d.open)load(0)});if(T.L&&d.open)draw()}
function css(){if(document.getElementById('gccss'))return;const s=document.createElement('style');s.id='gccss';
 s.textContent=`.gchara .gcin{padding:4px 2px}.gchara h3{font-size:15px;margin:10px 0 6px;color:#2f5a14}
.gchara .gcnote{font-size:13px;line-height:1.7;color:#4a5a3a;margin:6px 0}.gchara .gcerr{color:#b3261e;font-size:14px}.gchara .gcmsg{font-size:14px;color:#2f6d2a;font-weight:700;line-height:1.6}
.gchara .gcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.gchara .gcc1{background:linear-gradient(180deg,#e6f4b0,#fff8d8);border:2px solid #b9dc84;border-radius:12px;padding:6px;text-align:center;display:grid;gap:3px;justify-items:center}
.gchara .gcc1 b{font-size:12px;line-height:1.3;word-break:break-all}.gchara canvas,.gchara .gcimg{image-rendering:pixelated;width:66px;height:66px}
.gchara .gcx{font:inherit;font-size:12px;border:1.5px solid #e0b4b4;background:#fff;color:#a33;border-radius:999px;padding:2px 10px;cursor:pointer}
.gchara .gcimp{margin-top:12px;border-top:2px dashed #cfe3a8;padding-top:8px}.gchara .gcimp>summary{cursor:pointer;font-size:15px;color:#2f5a14;padding:4px 0}
.gchara .gct{font:inherit;font-size:16px;width:100%;box-sizing:border-box;border:2px solid #b9dc84;border-radius:10px;padding:8px;margin:6px 0}
.gchara .gcb{font:inherit;font-size:15px;border:2px solid #6aa82a;background:#eefbd9;color:#24331a;border-radius:12px;padding:10px 14px;cursor:pointer;margin:4px 0}
.gchara .gcl{display:grid;gap:6px;margin:6px 0}.gchara .gcr{display:flex;gap:8px;align-items:center;background:#fff;border:2px solid #e2e2e2;border-radius:12px;padding:6px}
.gchara .gcr.ok{border-color:#7fbf2a;background:#f4fbe8}.gchara .gcr.chk{border-color:#e6c65a;background:#fffbea}
.gchara .gcr canvas{width:56px;height:56px;flex:0 0 56px;background:linear-gradient(180deg,#e6f4b0,#fff8d8);border-radius:8px}
.gchara .gcrn{flex:1;min-width:0;display:grid;gap:2px}.gchara .gcrn small{font-size:11px;color:#6b7a55}
.gchara .gcrn select{font:inherit;font-size:16px;max-width:100%;border:1.5px solid #b9dc84;border-radius:8px;padding:4px;background:#fff}
.gchara .gcsave{width:100%;font-weight:800}
.plk .plkw{display:grid;gap:6px;margin:6px 0;padding:8px;border:2px dashed #b9dc84;border-radius:10px;background:#f7fcef;font-size:13px}.plk select{font:inherit;font-size:16px;max-width:100%;border:1.5px solid #b9dc84;border-radius:8px;padding:6px;background:#fff}.plk button{font:inherit;font-size:15px;border:2px solid #6aa82a;background:#eefbd9;border-radius:999px;padding:8px 14px;cursor:pointer;font-weight:700}.plk small{color:#4a5a3a;line-height:1.6}.plk .plok{display:block;margin:4px 0;color:#2f6d2a;font-weight:700}`;document.head.appendChild(s)}
css();
if(window.KQ_MYCH_RAW)window.kqCharaMe(window.KQ_MYCH_RAW);
const _r=render;render=function(){const r=_r.apply(this,arguments);try{place()}catch(e){console.warn('gchara',e)}return r};
try{place()}catch(e){}
})();
