// Optional GPU benchmark. Run with Playwright and a local Chromium installation.
// No debug API or timing/collection code is shipped in the game.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../../games/honk-trail');
const mobile=process.argv.includes('--mobile'),quick=process.argv.includes('--quick');
const samples=quick?3:60,cold=process.argv.includes('--cold');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:process.env.SOFTWARE_GL?['--enable-unsafe-swiftshader']:[]});
  try{
    const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1024,height:600},
      isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,280))});
    await p.route('http://valley.test/**',r=>{
      const f=path.join(root,new URL(r.request().url()).pathname);
      if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort();
      if(f.endsWith('village.js')||f.endsWith('village-view.js')){
        const body=fs.readFileSync(f,'utf8').replace('renderer.outputEncoding=', 'window.gpu=renderer;renderer.outputEncoding=')
          .replace('view.render(0,true,cover);','window.bench={game,view};view.render(0,true,cover);')
          .replace('requestAnimationFrame(frame);','return;');
        return r.fulfill({contentType:'application/javascript',body});
      }
      return r.fulfill({path:f});
    });
    await p.goto('http://valley.test/index.html');
    await p.waitForFunction(()=>window.bench||document.querySelector('#start').textContent.includes('重试'),null,{timeout:60000});
    const rows=await p.evaluate(async({samples,cold})=>{
      const {game:s,view:v}=window.bench,{info}=gpu,T=Trail,W=T.wild,g=s.goose;
      const rows=[],gl=gpu.getContext(),dt=.025;
      const at=(p,z=0)=>Object.assign(g,{x:p.x,z:p.z+z,speed:0,route:[]});
      const run=t=>{for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)};
      const quant=(arr,q)=>+arr.slice().sort((a,b)=>a-b)[Math.floor(q*arr.length)].toFixed(2);
      info.autoReset=false;
      async function sample(name,move=()=>{}){
        const ms=[],draws=[],tri=[];
        for(let i=0;i<=samples;i++){
          await new Promise(requestAnimationFrame);
          info.reset();
          const t=performance.now();move(i);s.tick(dt);v.render(dt,false,false);
          ms.push(performance.now()-t);draws.push(info.render.calls);tri.push(info.render.triangles);
        }
        if(gl.isContextLost()||!draws.every(Boolean))throw Error(name+' renderer unavailable');
        const first=ms.shift();
        rows.push({name,firstMs:+first.toFixed(2),cpuMedian:quant(ms,.5),cpuP95:quant(ms,.95),
          calls:quant(draws,.5),triangles:quant(tri,.5),geometries:info.memory.geometries,textures:info.memory.textures,
          programs:info.programs.length});
      }
      await sample('village');
      for(const q of W.summits)s.trip.lit.add(q.id);
      run(6);at(s.legacy.flag);s.use();run(5.5);
      if(!s.legacy.festival.active)throw Error('festival not running');
      await sample('festival');
      const town=W.towns.reduce((a,b)=>a.w*a.h>b.w*b.h?a:b);
      at(town.p,2);run(.3);await sample('largest town');
      at(W.ways[16],4);run(128-s.time);s.life.rain=1;await sample('forest rain');
      s.sagas.travel(s.sagas.points.shadow);
      await sample('flight',()=>run(.225));s.trip.jump(W.home);
      s.rooms.enter(s.rooms.rooms.hall);await sample('hall');
      s.museum.repaired=2;
      for(let i=0;i<6;i++)for(let j=0;j<8;j++)s.notebook.note('sample-'+i+'-'+j,'specimen','benchmark',30+j,i);
      for(let i=0;i<6;i++){s.rooms.enter(s.rooms.rooms['wing'+i]);v.render(dt,false,false);}
      s.rooms.enter(s.rooms.rooms.wing0);await sample('museum');s.rooms.leave();
      const before=info.programs.length,start=performance.now();
      while(!cold&&!v.warm(()=>true)){
        if(performance.now()-start>18000)throw Error('warm-up never finished');
        await new Promise(resolve=>setTimeout(resolve,80));
      }
      const warmPrograms=info.programs.length-before,prepared=new Set(info.programs);
      s.cave.enterBranch(0,'head');await sample('water temple');s.cave.exit();
      rows.at(-1).warmPrograms=warmPrograms;
      rows.at(-1).newPrograms=info.programs.filter(p=>!prepared.has(p)).length;
      for(let i=0;i<(samples<10?2:10);i++){
        at(W.ways[16]);run(.5);v.render(dt,false,false);
        at(town.p,2);run(.5);v.render(dt,false,false);
        s.rooms.enter(s.rooms.rooms.wing0);v.render(dt,false,false);s.rooms.leave();
        s.cave.enterBranch(0,'head');v.render(dt,false,false);s.cave.exit();
        at(W.home);run(.5);await sample('return '+(i+1));
        const copy=T.newGame();if(!copy.restore(JSON.parse(JSON.stringify(s.save()))))throw Error('restore failed');
      }
      return {build:document.querySelector('[name=release]').content,viewport:[innerWidth,innerHeight],samples,cold,rows};
    },{samples,cold});
    if(errors.length)throw Error(errors.slice(0,3).join('\n'));
    console.table(rows.rows);
    const out=process.env.BENCH_OUT;
    if(out)fs.writeFileSync(out,JSON.stringify(rows,null,2)+'\n');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
