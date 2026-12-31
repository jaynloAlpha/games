// Pass an earlier standalone visual review build as the first argument.
// Both rigs read the very same 60 Hz fight snapshots. No game code is shipped twice.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const old=fs.readFileSync(process.argv[2],'utf8');
const source=Array.from(old.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
 .filter(s=>/const (Cats|Stances) = \(\(\) =>/.test(s));
assert.equal(source.length,2);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 let enc;
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL('target/cat-duel-visuals.html').href);
 await page.waitForFunction(()=>frames.length>0);
 await page.addScriptTag({content:'(()=>{'+source.join('\n')+'\nwindow.previousRig=Cats;})();'});
 const still=await page.evaluate(async()=>{
   await Promise.all([previousRig.studio.decode(),previousRig.roll.decode()]);
   const canvas=document.createElement('canvas');
   const c=canvas.getContext('2d');
   const title=(str,x,y,size,fill='#28233e')=>{
     c.fillStyle=fill;c.font='bold '+size+'px "Microsoft YaHei"';c.textAlign='center';
     c.fillText(str,x,y);
   };
   const stage=(x,y,w,h)=>{
     c.save();c.translate(x,y);
     c.beginPath();c.rect(0,0,w,h);c.clip();
     const bg=c.createLinearGradient(0,0,0,h);
     bg.addColorStop(0,'#d5d9ec');bg.addColorStop(.89,'#f5edf0');
     bg.addColorStop(.895,'#bdc3d7');bg.addColorStop(1,'#e4e4ef');
     c.fillStyle=bg;c.fillRect(0,0,w,h);
   };
   const select=(i,m)=>{slot=i;move=m;prepare()};
   const catAt=(snap,render,x,y,scale,idx=0)=>{
     const actor=snap.game.cats[idx];
     c.save();
     c.translate(x,y);c.scale(scale,scale);
     if(actor.face<0)c.scale(-1,1);
     c.fillStyle='#34274629';c.beginPath();c.ellipse(0,0,130,10,0,0,Math.PI*2);c.fill();
     c.translate(0,-actor.y-actor.lift);
     render.draw(c,actor,snap.view.motion);
     c.restore();
   };
   const models=[previousRig,Cats];
   canvas.width=1040;canvas.height=1024;
   c.fillStyle='#242034';c.fillRect(0,0,1040,1024);
   title('调整前',260,42,25,'#d8d3e4');title('调整后',780,42,25,'#89f5da');
   for(const [row,[i,m,t,x,scale]] of [[1,-1,10,312,.817],[0,0,-1,257,.77],[2,-1,10,256,.849]].entries()){
     select(i,m);
     const snap=frames[t===-1?contact:t];
     for(let k=0;k<2;k++){
       stage(k*521,64+row*320,519,318);
       catAt(snap,models[k],x,284,scale);
       title(Roster[i].name+' · '+(m<0?'待机':'快爪'),77,35,18,'#504d69');
       c.restore();
     }
   }
   const result=canvas.toDataURL().split(',')[1];
   canvas.width=1280;canvas.height=720;
   window.chooseRig=(i,m)=>{
      select(i,m);
      return [contact,frames.length];
   };
   window.renderRig=(from,to,scale,defender)=>{
     const result=[];
     const name=frames[0].game.cats[defender].style.name;
     for(let t=from;t<to;t++){
       const snap=frames[t];
       c.fillStyle='#242034';c.fillRect(0,0,1280,720);
       title('调整前',320,63,34,'#d8d3e4');title('调整后',960,63,34,'#89f5da');
       for(let k=0;k<2;k++){
         stage(k*641,95,639,532);
         catAt(snap,models[k],332,481,scale,defender);
         c.restore();
       }
       title(name+'    /    '+(move<0?'待机与走步':defender?'受击反应':el('title').textContent.split('·').at(-1).trim()),640,683,30,'#fff6ee');
       result.push(canvas.toDataURL('image/jpeg',.954).split(',')[1]);
     }
     return result;
   };
   return result;
 });
 fs.writeFileSync('target/cat-anatomy.png',Buffer.from(still,'base64'));
 if(process.argv.includes('--still'))return;
 enc=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0',
  '-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','target/cat-anatomy.mp4'],
  {stdio:['pipe','ignore','inherit']});
 const done=once(enc,'exit');
 let count=0;
 for(const [id,act,scale,defender=0] of [[1,-1,.99],[1,0,.97],[0,0,1.1],[2,12,.84],[3,9,1.12],[4,1,.94],[5,4,1.01],[6,9,1.09],[7,0,1.04],[8,1,.91],[9,1,.90],[10,8,1.08],[11,0,.97],[7,1,1,1]]) {
   const [contact,n]=await page.evaluate(([i,m])=>chooseRig(i,m),[id,act]);
   const end=act<0?90:Math.min(n,contact+(defender?26:32));
   for(let t=defender?Math.max(0,contact-7):0;t<end;t+=12){
     const imgs=await page.evaluate(a=>renderRig(...a),[t,Math.min(end,t+12),scale,defender]);
     for(const img of imgs){
       if(!enc.stdin.write(Buffer.from(img,'base64')))await once(enc.stdin,'drain');
       count++;
     }
   }
 }
 enc.stdin.end();
 assert.equal((await done)[0],0);
 assert.deepEqual(errors,[]);
 console.log('Exported',count,'frames at 30 fps, half speed.');
 }finally{
   if(enc&&!enc.stdin.writableEnded)enc.stdin.end();
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
