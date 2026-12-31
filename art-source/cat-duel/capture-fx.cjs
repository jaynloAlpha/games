// Build cat-duel-visuals.html first. Requires playwright, Chrome and ffmpeg.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {once} = require('node:events');
const {chromium} = require('playwright');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const input = process.argv[2] || 'target/cat-duel-visuals.html';
const out = process.argv[3] || 'target/cat-fx';
const shots = process.argv.includes('--commands')
  ? [[1,9],[6,9],[10,9],[7,10],[9,10],[3,10],[4,11],[8,11],[5,11],[0,12],[2,12],[11,12],[1,8],[7,8],[3,8]]
  : process.argv.includes('--skills') ? Array.from({length:12},(_,i)=>[i,8]) : process.argv.includes('--heavy')
  ? [[2,1],[4,1],[5,4],[11,1],[1,4],[10,1],[8,5],[2,5],[11,2],[4,2],[2,2]]
  : [[2,5],[4,3],[1,4],[10,6],[11,2],[9,2],[6,2],[7,2],[4,2],[2,2]];
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  let enc;
  try {
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.addInitScript(()=>{
      let seed=13191;
      Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    });
    await p.goto(pathToFileURL(input).href);
    await p.waitForFunction(()=>frames.length>0,null,{timeout:8000});
    enc=spawn(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','60','-i','pipe:0',
      '-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'.mp4'],
      {stdio:['pipe','ignore','inherit']});
    const ended=once(enc,'exit');
    let offset=0;
    const log=[];
    for(const [id,act] of shots) {
      const shot=await p.evaluate(([id,act])=>{
        slot=id; move=act; prepare();
        return {length:frames.length,first:contact,title:el('title').textContent};
      },[id,act]);
      log.push({...shot,offset});
      console.log(offset,shot.length,shot.title);
      for(let n=0;n<shot.length;n+=14) {
        const images=await p.evaluate(([n,end])=>{
          const result=[];
          for(let t=n;t<end;t++) {
            draw(t);
            // Label only the exported reel. The in-game HUD stays clear.
            if(move>=8) {
              const c=arena.ctx, style=Roster[slot], spec=movesByIndex[move-8];
              const keys=Duel.commandKeys(spec,'→','←').map(k=>k==='S'?'↓':k);
              c.save();
              c.setTransform(1,0,0,1,0,0);
              c.translate(640,661);
              c.fillStyle='#1b0d25dd'; c.beginPath(); c.roundRect(-222,-30,444,60,[15,4,15,4]); c.fill();
              c.textAlign='center';c.textBaseline='middle';
              c.font='900 24px "Microsoft YaHei"'; c.fillStyle='#ffe982';
              c.fillText(style.name+' · '+style.commands[spec.id].name,-99,1);
              c.font='900 24px Arial,"Microsoft YaHei"';
              c.translate((5-keys.length)*20,0);
              keys.forEach((key,i)=>{
                c.fillStyle=t>=5*i?'#96fcea':'#fff1d9';
                c.beginPath();c.roundRect(9+i*41,-18,34,36,5);c.fill();
                c.fillStyle='#22112a'; c.fillText(key,26+i*41,1);
              });
              c.restore();
            }
            result.push(arena.canvas.toDataURL('image/jpeg',.955).split(',')[1]);
          }
          return result;
        },[n,Math.min(n+14,shot.length)]);
        for(const img of images) {
          if(!enc.stdin.write(Buffer.from(img,'base64'))) await once(enc.stdin,'drain');
          offset++;
        }
      }
    }
    enc.stdin.end();
    assert.equal((await ended)[0],0);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(out+'.json',JSON.stringify({width:1280,height:720,fps:60,frames:offset,log},null,2));
    console.log(offset+' frames');
  } finally {
    if(enc && !enc.stdin.writableEnded)enc.stdin.end();
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
