'use strict';
const assert = require('node:assert/strict');
require('../../games/honk-trail/world.js');
require('../../games/honk-trail/wild.js');
require('../../games/honk-trail/townships.js');
require('../../games/honk-trail/explore.js');
require('../../games/honk-trail/wildlife.js');
require('../../games/honk-trail/districts.js');
require('../../games/honk-trail/roads.js');
require('../../games/honk-trail/expedition.js');
require('../../games/honk-trail/chapter.js');
require('../../games/honk-trail/life.js');
require('../../games/honk-trail/beak.js');
require('../../games/honk-trail/roofs.js');
require('../../games/honk-trail/caves.js');
require('../../games/honk-trail/ecology.js');
require('../../games/honk-trail/simulation.js');
const T = globalThis.Trail;
const dt = 1/40;
function until(s, condition, label, limit=20) {
  for (let i=0;i<limit/dt && !condition();i++) s.tick(dt);
  assert.ok(condition(), label+' at '+s.goose.x+','+s.goose.z+' mode '+s.npcs.map(n=>n.mode));
}
function take(s,id) {
  s.go(s.items[id],true);
  until(s,()=>s.goose.holding===s.items[id],'take '+id);
}
function play(s,id) {
  const [,,,item,place] = T.jobs.find(j=>j[0]===id);
  if (id==='hide') {
    take(s,'hat');
    s.go(s.map.hides[1]);
  } else {
    if(item) take(s,item);
    s.go(s.sites[place],true);
    if(id==='water') {
      until(s,()=>s.items.can.target==='pump','place can');
      s.honk();
    }
  }
  until(s,()=>s.done.has(id),'complete '+id);
}
for (const [id] of T.jobs.slice(0,12)) {
  const s = T.newGame();
  play(s,id);
  if (id==='hat') {
    until(s,()=>s.items.hat.state==='carried','retrieve from fountain',12);
    until(s,()=>s.items.hat.state==='home','put hat back',10);
  }
  console.error('OK',id);
}

// A map destination follows the travelling hat but stops short of taking it.
{
  const s=T.newGame();
  Object.assign(s.goose,{x:-13,z:12});
  const hat=s.items.hat,start={x:hat.x,z:hat.z};
  s.go(hat,false);
  until(s,()=>!s.goose.route.length&&T.dist(s.goose,hat)<s.reach(hat),'approach moving hat');
  assert.ok(T.dist(hat,start)>1,'traveller must have moved during the approach');
  s.track('hat');
  for(let i=0;i<1.2/dt;i++){
    s.tick(dt);
    assert.ok(!s.goose.holding);
    assert.equal(s.nearest(),hat,'give the player time to react');
  }
  s.use();
  assert.equal(s.goose.holding,hat);
  console.error('OK follow moving map target and wait for input');
}

// Sweep towards the crop in quiet mode, with the farmer facing towards/away.
for(const sign of [-1,1]){
  const s=T.newGame(), farmer=s.npcs[2];
  Object.assign(s.goose,{x:-14,z:1.65});
  Object.assign(farmer,{x:-16,z:1.55,yaw:sign*Math.PI/2});
  s.walk(0,0,false,true);
  take(s,'carrot');
  assert.equal(farmer.mode,sign>0?'surprise':'work');
  if(sign<0)assert.equal(farmer.last,null);
}
{
  const s=T.newGame(), n=s.npcs[0];
  s.honk();s.tick(dt);
  assert.equal(n.mode,'listen');
  assert.equal(s.npcs[2].mode,'work');
  assert.equal(s.map.sight(T.pos(6,-8),T.pos(12,-8)),false);
  assert.equal(s.map.sight(T.pos(2,1),T.pos(7,1)),true);
  const start=T.pos(-9,11),end=T.pos(4,11);
  assert.equal(s.map.clear(start,end,true),false);
  let prev=start;
  for(const p of s.map.path(start,end,true)){
    assert.ok(s.map.clear(prev,p,true));
    prev=p;
  }
  assert.ok(T.dist(prev,end)<.01);
  for(const [x,z] of [[8,4],[-14.36,2.08],[-15,-15],[19,-14],[-19,16],[14,16],[-29,1]]){
    const p=T.pos(x,z); s.go(p);
    until(s,()=>T.dist(s.goose,p)<.55,'atlas '+x+','+z);
  }
}
{
  const s=T.newGame(), f=s.npcs[2], trace=['time_s,goose_x,goose_z,stride_rad,farmer_x,farmer_z,farmer_mode,item_state,gate_open'];
  const step=s.tick;
  s.tick=(t)=>{
    step(t);
    trace.push([s.time,s.goose.x,s.goose.z,s.goose.stride,f.x,f.z,f.mode,s.items.carrot.state,s.map.gate.open]
      .map(x=>typeof x==='number'?x.toFixed(4):x).join(','));
  };
  take(s,'carrot');
  until(s,()=>f.mode==='chase','pursuit');
  until(s,()=>s.items.carrot.state==='home','return');
  take(s,'carrot');
  until(s,()=>!s.map.gate.open,'second theft closes the gate');
  assert.equal(s.map.blocked(-8.8,2),true);
  play(s,'gate');
  assert.ok(s.map.gate.open);
  if(process.argv.includes('--trace'))process.stdout.write(trace.join('\n')+'\n');
}
console.error('OK perception, terrain, atlas, recovery and gate');
{
  const s=T.newGame();
  play(s,'hide');
  s.walk(0,0,true);
  s.go(s.sites.straw,true);
  until(s,()=>s.done.has('crown'),'escape with hat');
  for(const id of ['gate','apple','shake','carrot','water','bread','bell','letter','sheep'])play(s,id);
  until(s,()=>s.items.hat.state==='home','wait for hat');
  play(s,'hat');
  assert.equal(s.done.size,12);
  console.error('OK all 12 in one run');
}
