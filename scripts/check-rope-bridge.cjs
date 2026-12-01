const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../games/rope-bridge/physics.js');
const C=require('../games/rope-bridge/crossing.js');
const Matter=require('../games/draw-road/vendor/matter-0.20.0.min.js');
const {levels,chapters}=require('../games/rope-bridge/levels.js');

function checkTouch(world,rope,label){
 const path=P.ropePath(rope),position=path[6];
 if(rope.spec.id==='stay'||rope.spec.id.endsWith('-short')){
  const top=path[0],end=path.at(-1);
  assert.ok(Math.hypot(end.x-top.x,end.y-top.y)>=85,label+' has a full exposed tether');
  for(const p of [path[3],position,path[9]]){
   assert.ok(!Object.values(world.pieces).some(piece=>!piece.removed&&Matter.Vertices.contains(piece.body.vertices,p)),
    label+' has visible rope outside the artwork');
   assert.equal(P.hitRope(world.ropes,p,p,P.cutRadius(.78,false)),rope,label+' can be tapped along the rope');
   assert.equal(P.hitRope(world.ropes,{x:p.x-20,y:p.y},{x:p.x+20,y:p.y},P.cutRadius(.78,true)),rope,
    label+' can be swiped across the rope');
  }
 }
 assert.ok(position.x>=30&&position.x<=P.W-30&&position.y>=34&&position.y<=P.H-30,label+' is within reach');
 for(const scale of [.78,1.03]){
  const samples=[[0,0],[-13,0],[13,0],[0,-13],[0,13],[-9,-9],[9,9],[-9,9],[9,-9]];
  const hits=samples.map(([dx,dy])=>{
   const p={x:position.x+dx/scale,y:position.y+dy/scale};
   return P.hitRope(world.ropes,p,p,P.cutRadius(scale,false))===rope;
  });
  assert.ok(hits[0]&&hits.filter(Boolean).length>=7,label+' has an unambiguous touch area at scale '+scale);
 }
}

function checkInitialClearance(level,world){
 const pieces=Object.values(world.pieces);
 const fixed=level.solids.concat(level.machines).map(spec=>({spec,body:Matter.Bodies.rectangle(
  spec.x,spec.y,spec.w,spec.h,{angle:spec.angle||0}
 )}));
 pieces.forEach((piece,i)=>{
  for(const other of pieces.slice(i+1).concat(fixed)){
   const overlap=Matter.Collision.collides(piece.body,other.body);
   assert.ok(!overlap||overlap.depth<=1,'initial collision in level '+level.id+' '+piece.spec.id+' / '+other.spec.id);
  }
 });
}

function run(level,actions,validateControl){
 const world=P.make(level);
 let i=0;
 for(let frame=0;frame<27*120&&!['won','retry'].includes(world.state);frame++){
  while(i<actions.length&&world.elapsed+1e-6>=actions[i][1]){
   const [id]=actions[i++];
   const rope=world.ropes.find(r=>r.spec.id===id);
   assert.ok(rope,'unknown rope in level '+level.id+' '+id);
   if(validateControl)checkTouch(world,rope,'level '+level.id+' moving '+id);
   world.cut(id);
  }
  world.step();
  for(const {body} of Object.values(world.pieces)){
   assert.ok(Number.isFinite(body.position.x)&&Number.isFinite(body.position.y));
  }
 }
 return world;
}

const timings=[[-95,1,0],[0,.84,0],[200,1,100],[700,1.4,200],[1000,1.9,100],[9500,1,0]];
if(!process.argv.includes('--browser-only')){
assert.equal(levels.length,200);assert.equal(chapters.length,22);
for(const [index,level] of levels.entries()){
 assert.equal(level.id,index+1);assert.equal(level.chapter,index<30?Math.floor(index/6):5+Math.floor((index-30)/10));
 const opening=P.make(level);
 for(const rope of opening.ropes)checkTouch(opening,rope,'level '+level.id+' '+rope.spec.id);
 if(level.id>30)checkInitialClearance(level,opening);
 const crossed=run(level,level.demo,true);
 assert.equal(crossed.state,'won','planned cut sequence in level '+level.id);
 assert.deepEqual(crossed.route[0],level.start);
 assert.deepEqual(crossed.route.at(-1),level.finish);
 assert.deepEqual(crossed.walker,level.finish,'win requires reaching the opposite bank');
 for(const [delay,stretch,variation] of timings){
  const actions=level.demo.map(([id,time],i)=>[id,Math.max(0,time*stretch+delay+(i%2?variation:0))]);
  assert.equal(run(level,actions).state,'won','wait and cutting tolerance in level '+level.id);
 }
 for(const i of level.demo.keys()){
  assert.notEqual(run(level,level.demo.filter((_,j)=>i!==j)).state,'won','the required action matters in level '+level.id);
 }
 if(level.id>1)for(const interval of [0,72]){
  assert.notEqual(run(level,level.ropes.map((rope,i)=>[rope.id,130+i*interval])).state,'won','cutting it all is not a shortcut at '+level.id);
 }
}
assert.notEqual(run(levels[6],[['leaf-short',140]]).state,'won','cutting the short tether drops the support');
assert.notEqual(run(levels[14],[['crate',130]]).state,'won','the crate is not the counterweight');
assert.notEqual(run(levels[20],[['near',110],['far',200],['tow',1200]]).state,'won','the pieces need the ferry under them first');
const poweredFerry=levels[21];
for(const l of levels.slice(18,24)){
 for(const float of l.machines.filter(m=>m.kind==='raft')){
  for(const x of [float.x,float.toX]){
   assert.ok(x-float.w/2>=l.shore[0]&&x+float.w/2<=l.shore[1],'the hull stays in the channel');
  }
  assert.ok(float.y-float.h/2<l.waterline&&float.y+float.h/2>l.waterline,'the hull straddles the waterline');
 }
}
for(const action of ['load','tow']){
 const w=run(poweredFerry,[[action,120]]),float=w.machines[0];
 assert.equal(float.start,null,'the winch needs both power and release');
 assert.equal(float.body.position.x,float.spec.x);
}
const ferried=run(poweredFerry,poweredFerry.demo);
assert.equal(ferried.machines[0].body.position.x,ferried.machines[0].spec.toX);
assert.equal(ferried.walker.x,poweredFerry.finish.x);
assert.notEqual(run(levels[24],[['lower',110],['stay',190],['runner',1350]]).state,'won','the same plank has to serve as the slope first');
for(const id of [3,10,14,24]){
 const level=levels[id-1];
 const [[first,early],[second,late]]=level.demo;
 assert.equal(run(level,[[second,early],[first,late]]).state,'won','independent pieces can be released in either order in level '+id);
}
const blocked=run(levels[1],[['crate',110],['span',190]]);
assert.equal(blocked.blocker.spec.id,'crate','an obstacle is identified from the physical route');
assert.equal(blocked.state,'blocked');

const doubleSlope=levels[9],fallingCrate=[['crate',110],...doubleSlope.demo];
const farCrate=run(doubleSlope,fallingCrate);
assert.equal(farCrate.state,'blocked');
assert.equal(farCrate.blocker.spec.id,'crate');
assert.ok(farCrate.walker.x>doubleSlope.shore[1]-35,'the beaver crossed both planks before stopping');
assert.ok(farCrate.walker.x<farCrate.blocker.body.bounds.min.x,'the beaver stops in front of the crate');
assert.deepEqual(farCrate.events.filter(e=>['blocked','win'].includes(e.kind)).map(e=>e.kind),['blocked']);
assert.notEqual(run(doubleSlope,fallingCrate.slice(0,-1)).state,'won','a missing plank cuts off the route');

const splitBridge=levels[4];
const loneBoard=run(splitBridge,[['west',120]]);
assert.equal(loneBoard.state,'blocked');
assert.ok(['gap','step'].includes(loneBoard.stopKind));
assert.ok(loneBoard.walker.x>splitBridge.shore[0]+100,'the beaver walks along the first plank before stopping');
const lastOnBoard=loneBoard.walker.x;
assert.ok(loneBoard.cut('east'),'another plank can complete the route while the beaver waits');
for(let frame=0;frame<1200&&loneBoard.state!=='won';frame++){
 loneBoard.step();
 assert.ok(loneBoard.walker.x>=lastOnBoard,'the beaver continues from the gap');
}
assert.equal(loneBoard.state,'won');

const lostBoard=run(splitBridge,[['crate',110],['west',130],['east',970]]);
assert.equal(lostBoard.state,'retry');
assert.ok(lostBoard.walker.x>splitBridge.shore[0]+100,'a fallen board does not cancel the walk on the remaining plank');

const lock=levels[11],closedGate=run(lock,[['leaf-long',130]]);
assert.equal(closedGate.state,'blocked');
assert.equal(closedGate.blocker.spec.id,'barrier');
assert.ok(closedGate.cut('load'),'ropes remain interactive while the beaver waits');
const waitingX=closedGate.walker.x;
for(let frame=0;frame<1200&&closedGate.state!=='won';frame++){
 closedGate.step();
 assert.ok(closedGate.walker.x>=waitingX,'the beaver resumes from its stopping point');
}
assert.equal(closedGate.state,'won');

const start={x:0,y:70},end={x:100,y:70};
const surface=(x1,x2,y)=>({x1,x2,y1:y,y2:y});
const gap=C.trace(start,end,[surface(0,25,70),surface(44,100,70)],[]);
assert.equal(gap.kind,'gap');assert.ok(gap.path.at(-1).x>0&&gap.path.at(-1).x<25,'stop before a large gap');
const step=C.trace(start,end,[surface(0,26,70),surface(26,74,40),surface(74,100,70)],[]);
assert.equal(step.kind,'step');assert.ok(step.path.at(-1).x>0&&step.path.at(-1).x<26,'stop before an unreachable step');
assert.equal(C.trace(start,end,[surface(0,50,70),surface(54,100,70)],[]).kind,'finish','a stride can cross a small seam');
const wide=run(levels[2],[]);
const left=P.ropePath(wide.ropes[0])[6],right=P.ropePath(wide.ropes[1])[6];
const first=P.hitRope(wide.ropes,{x:right.x+35,y:145},{x:left.x-35,y:145},8);
assert.equal(first.spec.id,wide.ropes[1].spec.id,'a long gesture cuts the first rope it meets');
console.log('PASS 200 bank-to-bank solutions, 1200 timing variants, 398 cut-everything failures, initial clearance, and touch areas');
}

if(process.argv.includes('--physics-only'))process.exit(0);
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const engine=process.env.ROPE_BROWSER||'chromium';
const url=process.env.ROPE_URL||'http://127.0.0.1:8787/play/rope-bridge';
const output=path.resolve('target','rope-bridge-check');
fs.mkdirSync(output,{recursive:true});

(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.MONSTER_BROWSER_PATH?
  {executablePath:process.env.MONSTER_BROWSER_PATH}:{});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await page.goto(url);
  async function gameFor(tab){
   const frame=await tab.locator('iframe').elementHandle();
   return frame?frame.contentFrame():tab.mainFrame();
  }
  let game=await gameFor(page);
  const state=()=>game.evaluate(()=>RopeBridge.getState());
  await game.waitForFunction(()=>window.RopeBridge&&RopeBridge.getState().ready);
  async function choose(id){
   await game.locator('#pause').tap();
   const button=game.locator('[data-level="'+id+'"]');
   const panel=button.locator('xpath=ancestor::details');
   if(await panel.getAttribute('open')===null)await panel.locator('summary').tap();
   await button.tap();
   assert.equal((await state()).level,id);
  }
  async function progress(time){
   await page.clock.runFor(Math.max(0,Math.ceil(time-(await state()).elapsed)+30));
  }
  async function cut(id,swipe,offset=0){
   const s=await state(),rope=s.ropes.find(r=>r.id===id),r=await game.locator('#scene').boundingBox();
   const p=rope.path[6],x=r.x+s.x+p.x*s.scale,y=r.y+s.y+p.y*s.scale;
   if(swipe){
    const a=rope.path[3],b=rope.path[9],dx=b.x-a.x,dy=b.y-a.y,j=Math.hypot(dx,dy);
    const u=dy/j*30,v=-dx/j*30;
    await page.mouse.move(x-u,y-v);await page.mouse.down();await page.mouse.move(x+u,y+v,{steps:4});await page.mouse.up();
   }else await page.touchscreen.tap(x+offset,y);
   assert.equal((await state()).ropes.find(r=>r.id===id).cut,true,'touch cut on '+s.level+' '+id);
  }
  const picked=[1,2,5,7,10,22,27,35,49,59,70,85,100,119,140,150,160,170,190,200];
  const doubleSlope=levels[9],fallingCrate=[['crate',110],...doubleSlope.demo],splitBridge=levels[4];
  for(const id of picked){
   await choose(id);
   if(id===1){
    assert.equal(await game.locator('[data-level]').count(),200);
    await page.screenshot({path:path.join(output,engine+'-opening.png')});
    await game.locator('#pause').tap();const paused=(await state()).elapsed;
    await page.clock.runFor(600);assert.equal((await state()).elapsed,paused);
    await game.locator('#slow').tap();await game.locator('#resume').tap();
    const before=(await state()).elapsed;await page.clock.runFor(520);
    const advanced=(await state()).elapsed-before;
    assert.ok(advanced>180&&advanced<365,'slow mode changes playback rate');
    await game.locator('#pause').tap();await game.locator('#slow').tap();await game.locator('#resume').tap();
   }
   if(id===2){
    await cut('crate',false);await cut('span',false);await page.clock.runFor(2800);
    assert.equal((await state()).blockedBy,'crate');
    assert.equal((await state()).state,'blocked');
    await game.locator('#retry').tap();
    assert.ok((await state()).ropes.every(r=>!r.cut));
   }
   if(id===5){
    await cut('west',false);await progress(4000);
    const partial=await state();
    assert.equal(partial.state,'blocked');
    assert.ok(partial.walker.x>splitBridge.shore[0]+100&&partial.walker.x<splitBridge.shore[1]);
    assert.equal(await game.locator('#next').isVisible(),false);
    await page.screenshot({path:path.join(output,engine+'-partial-bridge.png')});
    await cut('east',false);await progress(4700);
    assert.ok((await state()).walker.x>=partial.walker.x);
    await progress(9600);
    assert.equal((await state()).state,'won');
    continue;
   }
   if(id===10){
    for(const [rope,time] of fallingCrate){await progress(time);await cut(rope,false);}
    await progress(4050);
    const onBridge=await state();
    assert.equal(onBridge.state,'approaching');
    assert.ok(onBridge.walker.x>doubleSlope.shore[0]&&onBridge.walker.x<doubleSlope.shore[1]);
    await progress(7700);
    const stopped=await state();
    assert.equal(stopped.state,'blocked');assert.equal(stopped.blockedBy,'crate');
    assert.ok(stopped.walker.x>onBridge.walker.x&&stopped.walker.x<doubleSlope.finish.x);
    assert.equal(await game.locator('#next').isVisible(),false);
    await page.screenshot({path:path.join(output,engine+'-blocked-crate.png')});
    await game.locator('#retry').tap();
    assert.ok((await state()).ropes.every(r=>!r.cut));
   }
   if(id===22)await page.screenshot({path:path.join(output,engine+'-powered-ferry-ready.png')});
   if(id===27)await page.screenshot({path:path.join(output,engine+'-bridge-tethers.png')});
   if(id===59){
    await page.screenshot({path:path.join(output,engine+'-bridge-support.png')});
    await cut('leaf-short',false,12);
    await game.locator('#retry').tap();
    assert.ok((await state()).ropes.every(r=>!r.cut));
   }
   for(const [i,[rope,time]] of levels[id-1].demo.entries()){
    await progress(time);await cut(rope,i%2===1||id===1);
   }
   const level=levels[id-1],expected=run(level,level.demo).elapsed;
   if(id===1){
    await page.clock.runFor(1800);
    const crossing=await state();
    assert.equal(crossing.state,'crossing');
    assert.ok(crossing.walker.x>level.start.x&&crossing.walker.x<level.finish.x);
    assert.equal(await game.locator('#next').isVisible(),false,'arriving at the far bank is part of winning');
    await page.screenshot({path:path.join(output,engine+'-crossing.png')});
   }
   const afterLastCut=expected-level.demo.at(-1)[1];
   await page.clock.runFor(Math.max(1400,Math.ceil(afterLastCut)+1200));
   if((await state()).state==='playing')await page.clock.runFor(4200);
   assert.equal((await state()).state,'won','play using the visible ropes in level '+id);
   assert.deepEqual((await state()).walker,level.finish);
   if([1,7,22,49,119,190,200].includes(id))await page.screenshot({path:path.join(output,engine+'-level-'+id+'.png')});
  }
  await game.locator('#next').tap();assert.equal((await state()).level,1);
  await page.reload();game=await gameFor(page);
  await game.waitForFunction(()=>window.RopeBridge&&RopeBridge.getState().ready);
  assert.equal((await state()).completed,picked.length);
  assert.deepEqual(errors,[]);
  const legacy=await browser.newPage({viewport:{width:768,height:1024},hasTouch:true});
  await legacy.addInitScript(()=>{window.PointerEvent=undefined;});
  await legacy.goto(game.url());
  await legacy.waitForFunction(()=>window.RopeBridge&&RopeBridge.getState().ready);
  await legacy.evaluate(()=>{
   const s=RopeBridge.getState(),canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect(),p=s.ropes[0].path[6];
   const t={identifier:1,target:canvas,clientX:r.x+s.x+p.x*s.scale,clientY:r.y+s.y+p.y*s.scale};
   for(const name of ['touchstart','touchend']){
    const e=new Event(name,{bubbles:true,cancelable:true});Object.defineProperty(e,'changedTouches',{value:[t]});
    canvas.dispatchEvent(e);
   }
  });
  await legacy.waitForFunction(()=>RopeBridge.getState().state==='won');
  console.log('PASS '+engine+' '+picked.length+' levels, tap and swipe, pause, retry, slow mode, progress, and legacy touch');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
