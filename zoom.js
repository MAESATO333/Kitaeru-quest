// ===== キタエル・クエスト：写真をタップすると全体が見える（2026-12-05 MITSUさん③）=====
// 「ゲストから届いた記念写真や、写真館・掲示板の写真で、表示枠の比率によって端が切れているものがある。
//   写真をタップすると、ポップアップで写真全体を見られるように」
// ・対象：📷 写真館（.phc img）・📌 掲示板（img.bmed）・📝 blog（.bgpost img）・📸 記念写真（.snit img・#snin img）
// ・押した時だけ開く。開いても・閉じても、うしろの画面は動かない（ルール3。body の固定やスクロールはしない）
// ・背景は明るい色（共通ルール7：黒にしない）。写真は object-fit:contain で端まで全部見える
// ・読みこみなし（もう画面にある写真をそのまま大きく出すだけ）・AIなし・費用0
(function(){
const SEL='.phc img, img.bmed, .bgpost img, .snit img, #snin img';
let box=null,back=null;
function close(){if(!box||box.hidden)return;box.hidden=true;box.querySelector('img').removeAttribute('src');try{back&&back.focus({preventScroll:true})}catch(e){}back=null}
function open(img){if(!box){box=document.createElement('div');box.id='kqzoom';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','写真の全体');
  box.innerHTML='<button type="button" class="kqzx" aria-label="とじる">✕ とじる</button><img alt=""><p class="kqzt">写真の外か［✕ とじる］を押すと、もとの画面にもどります</p>';
  box.addEventListener('click',e=>{if(e.target.tagName!=='IMG')close()});document.body.appendChild(box)}
 back=img;const z=box.querySelector('img');z.src=img.currentSrc||img.src;z.alt=img.alt||'写真';box.hidden=false;
 try{box.querySelector('.kqzx').focus({preventScroll:true})}catch(e){}}
document.addEventListener('click',e=>{const img=e.target.closest&&e.target.closest('img');if(!img||!img.matches(SEL)||img.closest('#kqzoom'))return;
 if(img.closest('button,a,label'))return;// ほかの働きのある写真（アルバムのボタンなど）はそのまま
 e.preventDefault();open(img)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.kqZoom={open,close,SEL};
const css=document.createElement('style');css.textContent=`
${SEL}{cursor:zoom-in}
#kqzoom{position:fixed;inset:0;z-index:9999;background:rgba(246,251,240,.97);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;
 padding:calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 10px);overscroll-behavior:contain;touch-action:pinch-zoom}
#kqzoom[hidden]{display:none}
#kqzoom img{max-width:100%;max-height:calc(100% - 96px);width:auto;height:auto;object-fit:contain;border-radius:10px;border:3px solid #fff;box-shadow:0 2px 12px rgba(60,90,30,.25);background:#fff}
#kqzoom .kqzx{align-self:flex-end;border:2px solid #4f7d2a;background:#fff;color:#2f6b2f;border-radius:999px;padding:8px 16px;font-size:16px;font-weight:800;min-height:44px}
#kqzoom .kqzt{margin:0;font-size:12px;color:#5b6650;font-weight:700;text-align:center}`;
document.head.appendChild(css);
})();
