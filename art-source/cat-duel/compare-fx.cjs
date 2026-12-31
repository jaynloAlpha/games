// Build the private A/B player from two locally exported review pages.
// node art-source/cat-duel/compare-fx.cjs target/visuals-before-burst.html
const fs = require('node:fs');
const read = path => fs.readFileSync(path,'utf8').replace('<head>',`<head>
<script>
let fxSeed=13191;
Math.random=()=>((fxSeed=(Math.imul(1664525,fxSeed)+1013904223)>>>0)/4294967296);
</script>`).replace('</body>',`<script>
window.study={
  names:Roster.map(r=>r.name),
  set(id,skill){slot=id;move=skill;prepare();return [frames.length,contact,el('title').textContent]},
  ready(){return frames.length>0},
  frame(index,view){
    if(view) for (const k of ['camera','zoom','headroom','focus','cue','punch','shake'])frames[index].view[k]=view[k];
    draw(index);
    return {canvas:arena.canvas,view:frames[index].view};
  }
}
</script></body>`);
const docs=[read(process.argv[2]),read('target/cat-duel-visuals.html')];
const html=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>猫爪对决 · 特效对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 65% -10%,#43263e,#150f20 76%);min-height:100vh;color:#fff1d8;font:16px "Microsoft YaHei",sans-serif}
main{width:min(96vw,1650px);margin:auto;padding:4vh 0}
header,nav,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
h1{font-size:clamp(18px,2.2vw,32px);margin:0 auto 0 0;letter-spacing:.05em}
select,button{font:inherit;border:1px solid #625065;background:#30243b;color:#fff2da;border-radius:9px;padding:9px 13px;cursor:pointer}
button:hover,select:hover{background:#503646}button[aria-pressed=true],#play{background:#ffc468;color:#251429;border-color:#ffc468;font-weight:700}
#screens{display:flex;gap:10px;margin:23px auto 17px;position:relative}
figure{margin:0;position:relative;flex:1}canvas{width:100%;display:block;border-radius:12px}
figcaption{position:absolute;left:1.8%;bottom:3%;background:#201222e8;padding:5px 12px;font-weight:bold;border-radius:6px;font-size:14px}
figure+figure figcaption{right:1.8%;left:auto;color:#ffc664}
#screens.wipe{max-width:min(116vh,100%);cursor:ew-resize;touch-action:none}
.wipe figure+figure{position:absolute;inset:0;clip-path:inset(0 0 0 var(--pos))}
.wipe:after{content:'';position:absolute;left:var(--pos);top:0;bottom:0;width:2px;background:#fff2dc;box-shadow:0 0 5px #392032}
input{flex:1;min-width:160px;accent-color:#ffb856;cursor:pointer}
footer{color:#c0a9bd;font-size:14px;margin-top:15px}strong{color:#ffda87;margin-right:auto}
iframe{display:none}
@media(max-width:800px){main{padding:14px 0}#screens{flex-direction:column;margin:12px auto}h1{flex-basis:100%}button,select{font-size:14px;padding:6px 9px}figcaption{font-size:11px}}
</style>
<main><header><h1>猫爪对决 · 特效对照</h1><select id="cat" aria-label="猫猫"></select><select id="skill" aria-label="招式"></select>
<button id="mode" aria-pressed="false">拖动对照</button></header>
<div id="screens" style="--pos:50%">
<figure><canvas width="1280" height="720"></canvas><figcaption>原版</figcaption></figure>
<figure><canvas width="1280" height="720"></canvas><figcaption>新版</figcaption></figure></div>
<nav><button id="play">播放</button><button id="hit">命中瞬间</button><input type="range" id="time" min="0" value="0" aria-label="进度">
<select id="speed" aria-label="速度"><option value="1">原速</option><option value=".5">半速</option><option value=".25">四分之一速</option></select></nav>
<footer><strong id="status">正在准备画面</strong>同步镜头 · 空格播放或暂停 · 左右键逐帧 · 画面含短暂闪光</footer></main>
<script>
const docs=${JSON.stringify(docs).replaceAll('<','\\u003c')};
const $=id=>document.getElementById(id);
const views=docs.map(src=>{const f=document.createElement('iframe');f.srcdoc=src;document.body.append(f);return f.contentWindow});
const layers=[...document.querySelectorAll('canvas')].map(c=>c.getContext('2d'));
let running=false,prev=0,length=0,hit=0,clock=0;
function show(n) {
  clock=Math.max(0,Math.min(length-1,n));$('time').value=Math.floor(clock);
  const now=views[1].study.frame(Math.floor(clock));
  const old=views[0].study.frame(Math.floor(clock),now.view);
  layers[0].drawImage(old.canvas,0,0);layers[1].drawImage(now.canvas,0,0);
}
function play(on){running=on;prev=performance.now();$('play').textContent=on?'暂停':'播放'}
function reset(){
  const a=views.map(w=>w.study.set(+$('cat').value,+$('skill').value));
  if(a[0][0]!==a[1][0]||a[0][1]!==a[1][1])throw Error('不同步');
  length=a[1][0];hit=a[1][1];$('status').textContent=a[1][2];$('time').max=length-1;
  show(running?0:hit+3);prev=performance.now();
}
function step(t){
  if(running){
    const n=clock+Math.max(0,t-prev)*.06*Number($('speed').value);
    show(n>=length?0:n);prev=t;
  }
  requestAnimationFrame(step);
}
function init(){
  if(!views.every(w=>w.study?.ready()))return setTimeout(init,45);
  views[1].study.names.forEach((n,i)=>$('cat').add(new Option(n,i)));
  ['快爪','重击','必杀','绝技','突进','空中追击','投技','扫腿'].forEach((n,i)=>$('skill').add(new Option(n,i)));
  $('cat').value=2;$('skill').value=1;
  $('cat').onchange=$('skill').onchange=reset;
  $('play').onclick=()=>play(!running);
  $('hit').onclick=()=>{play(false);show(hit)};
  $('time').oninput=e=>{play(false);show(+e.target.value)};
  const screen=$('screens');
  $('mode').onclick=()=>{$('mode').setAttribute('aria-pressed',screen.classList.toggle('wipe'))};
  const drag=e=>{const b=screen.getBoundingClientRect();screen.style.setProperty('--pos',Math.max(0,Math.min(100,100*(e.clientX-b.x)/b.width))+'%')};
  screen.onpointerdown=e=>{if(screen.classList.contains('wipe')){screen.setPointerCapture(e.pointerId);drag(e)}};
  screen.onpointermove=e=>{if(screen.hasPointerCapture(e.pointerId))drag(e)};
  window.onkeydown=e=>{
    if(e.target.tagName==='SELECT')return;
    if(e.key===' '){e.preventDefault();play(!running)}
    if(e.key.startsWith('Arrow') && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();play(false);show(Math.floor(clock)+(e.key==='ArrowLeft'?-1:1));
    }
  };
  reset();requestAnimationFrame(step);
}
init();
</script></html>`;
fs.writeFileSync('target/cat-fx-compare.html',html);
