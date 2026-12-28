'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

function until(s,condition,seconds,why){
  for(let j=0;j<seconds*10&&!condition();j++)run(s,.1);
  assert(condition(),why);
}
function takeMilk(s){
  at(s,s.items.milk,0,.28);s.use();run(s,.35);
  assert.equal(s.goose.holding,s.items.milk);
  assert.equal(s.neighbours.stray.phase,'out');
}
{
  let s=T.newGame();takeMilk(s);
  at(s,s.neighbours.table,.6,.35);
  assert.equal(s.nearest(),s.neighbours.table);s.use();
  assert(!s.goose.holding&&s.neighbours.meal.helper);
  run(s,6);s=copy(s);
  const {meal:m,stray:h,seat}=s.neighbours;
  until(s,()=>h.phase==='garden',10,'sheep made it through the narrow gate');
  assert(s.eco.beds[3].damage>0);
  until(s,()=>h.called,14,'farmer summoned dog');
  until(s,()=>!h.phase,18,'dog escorted the ewe');
  assert(!h.led);
  until(s,()=>m.baked,75,'recipe finished');
  assert.deepEqual([m.water,m.fruit,m.milk],[2,2,2]);
  assert(!m.delivered);
  until(s,()=>m.delivered,210,'evening delivery');
  at(s,seat);assert.equal(s.nearest(),seat);s.use();
  assert(s.goose.full>s.time);
  s=copy(s);assert.equal(s.neighbours.meal.shared,0);
  assert(!s.actions().includes(s.neighbours.seat));
  console.log('OK theft, farm damage, dog, player delivery, baking and tea for two');
}
{
  const s=T.newGame();takeMilk(s);
  const a=s.life.animals.find(p=>p.key==='Sheep');
  until(s,()=>a.z>-14,7,'ewe left the pen');
  at(s,a,0,1.32);s.honk();
  until(s,()=>!s.neighbours.stray.phase,13,'returned via the latch');
  assert(s.neighbours.stray.led&&!s.neighbours.stray.called);
  assert(s.npcs[5].memory.events.some(q=>q.reason==='roundUp'));
  console.log('OK the goose can prevent the raid and repair the relationship');
}
{
  const s=T.newGame(),q=s.body.broods[1];
  at(s,q,.35);s.use();run(s,.88);s.honk();run(s,5.76);
  assert(q.hatched&&s.neighbours.meal.guide===1);
  until(s,()=>s.neighbours.meal.shown===0,31,'child visits the hatched chick');
  const n=s.npcs[3];
  s.social.offend(n,'splash');s.social.offend(n,'bite');
  until(s,()=>!!s.neighbours.gossip.heard,70,'a warning passed face to face');
  const hearer=s.npcs.find(n=>n.key===s.neighbours.gossip.heard);
  assert(T.dist(hearer,n)<4.5&&hearer.alert>0);
  assert.equal(copy(s).neighbours.gossip.heard,hearer.key);
  console.log('OK nest visit and warnings between residents');
}
{
  let s=T.newGame(),state=s.save();delete state.neighbours;
  state.time=113;assert(s.restore(state));
  const p=W.towns[0].market;
  at(s,p,0,2);run(s,9);
  const r=s.neighbours.routes[0];
  assert(s.life.rain>.9&&!r.delivered&&r.pair.every(n=>n.speed===0));
  until(s,()=>r.delivered,68,'delivery resumed after the shower');
  console.log('OK old save and interruption by rain');
}
for(let i=0;i<8;i++){
  let s=T.newGame(),r=s.neighbours.routes[i];
  const p=r.p;at(s,p,0,1.93);
  if(p.task==='call')s.honk();
  else if(p.task==='use')s.trip.act(p);
  else if(p.task==='wing')s.life.ability();
  else{
    s.walk(0,p.task==='run'?-1:0,p.task==='run',p.task==='quiet');run(s,.4);s.walk(0,0);
  }
  assert(s.trip.lit.has(p.id)&&r.pair[0].memory.good>0,p.label);
  assert(T.dist(r.door,r.pair[1].path[0])>1&&s.map.clear(r.door,r.pair[1].path[0]),'clear porch');
  until(s,()=>r.stage==='meet',18,'depart '+i);
  assert(!r.delivered);
  run(s,1);s=copy(s);r=s.neighbours.routes[i];
  until(s,()=>r.wait>.36&&r.stage==='meet',29,'meet '+i);
  assert(r.pair.every((n,j)=>T.dist(n,r.spots[j])<.24));
  s.honk();run(s,.35);
  assert(!r.delivered&&r.wait===0,'no handover when startled');
  until(s,()=>r.rounds===1,40,'arrive home '+i);
  assert(r.delivered&&s.neighbours.present(r));
  at(s,r.door,.2,.27);assert.equal(s.nearest(),r.door);s.use();
  assert.equal(s.home.stock[r.door.material],1);
  s=copy(s);r=s.neighbours.routes[i];
  assert(r.received&&!s.neighbours.present(r));
  assert(!s.actions().includes(r.door));
  assert.equal(s.home.stock[r.door.material],1);
}
console.log('OK all eight local trades, interrupted handshakes and one-time invitations');
{
  const s=T.newGame(),q=W.reedBridge;
  at(s,q,0,-10.48);s.walk(0,1);
  let y=s.map.footing(s.goose.x,s.goose.z);
  for(let i=0;i<196;i++){
    run(s,dt);const {x,z}=s.goose,h=s.map.footing(x,z);
    assert(!s.map.wet(x,z)&&Math.abs(h-y)<.079,'smooth dry crossing');y=h;
    if(W.onArch(x,z))assert.equal(h,W.archHeight(z-q.z));
  }
  assert(s.goose.z>q.z+q.span);
  assert(s.map.blocked(q.x+1.35,q.z)&&s.map.wet(q.x-2.6,q.z));
  assert(s.beak.field.some(a=>!a.dry)&&s.beak.field.every(a=>!W.onArch(a.x,a.z)));
  console.log('OK reed bridge contact, rails and swimming fish');
}
