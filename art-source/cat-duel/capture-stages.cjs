// Render scripted inputs through the actual game and camera. No menu overlays.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 let enc;
 try{
  const page=await browser.newPage({viewport:{width:1366,height:820}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL('target/cat-duel-visuals.html').href);
  await page.waitForFunction(()=>frames.length>0);
  enc=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','60','-i','pipe:0',
    '-an','-c:v','libx264','-preset','veryfast','-threads','4','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','target/cat-stages.mp4'],
    {stdio:['pipe','ignore','inherit']});
  const done=once(enc,'exit');
  const scenes=[[2,1],[0,11],[9,6],[4,10]];
  for(const [index,lineup] of scenes.entries()){
    const name=await page.evaluate(([id,roster])=>{
      arena.venue=id;arena.reset();
      const m=new Duel.Match((...args)=>arena.event(...args),roster);
      m.solo=false;m.phase='fight';m.tick=90;
      const input=(i,key,d)=>m.input(i,key,d);
      const tap=(i,key)=>{input(i,key,true);input(i,key,false)};
      const hold=(f,i,key,start,end)=>{
        if(f===start)input(i,key,true);
        if(f===end)input(i,key,false);
      };
      window.captureStage=(start,n)=>{
        const imgs=[];
        for(let f=start;f<start+n;f++){
          if(id===0){
            hold(f,0,'left',19,138);hold(f,1,'right',19,138);
            hold(f,0,'right',151,221);hold(f,1,'left',151,218);
            if(f===219)tap(0,'heavy');
          }else if(id===1){
            hold(f,0,'right',16,117);hold(f,1,'right',18,108);
            if(f===53)tap(0,'jump');
            if(f===112)tap(0,'heavy');
            if(f===190)tap(1,'heavy');
          }else if(id===2){
            hold(f,0,'left',27,118);hold(f,1,'left',26,123);
            if(f===95)tap(1,'heavy');
            if(f===167)tap(0,'heavy');
          }else{
            hold(f,0,'right',28,57);hold(f,1,'left',30,57);
            if(f===65)tap(0,'heavy');
            if(f===98)tap(0,'light');
            hold(f,1,'left',163,206);
            if(f===174)tap(1,'jump');
            if(f===196)tap(1,'light');
          }
          m.step();arena.step(m);arena.draw(m);
          imgs.push(arena.canvas.toDataURL('image/jpeg',.957).split(',')[1]);
        }
        return imgs;
      };
      return Scenery.names[id];
    },[index,lineup]);
    console.log(name);
    for(let f=0;f<270;f+=10){
      const images=await page.evaluate(t=>window.captureStage(t,10),f);
      for(const img of images)if(!enc.stdin.write(Buffer.from(img,'base64')))await once(enc.stdin,'drain');
    }
  }
  enc.stdin.end();assert.equal((await done)[0],0);
  assert.deepEqual(errors,[]);
  assert(fs.statSync('target/cat-stages.mp4').size>1000000);
  console.log('4 stages at 60 Hz, 1080 frames.');
 }finally{
   if(enc&&!enc.stdin.writableEnded)enc.stdin.end();
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
