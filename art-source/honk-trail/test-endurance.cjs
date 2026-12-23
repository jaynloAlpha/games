'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
function advance(s,t){
  for(let i=0;i<Math.round(t*50);i++)s.tick(.02);
}
const W=T.wild;
const budget=T.quality();
assert.equal(budget.profile,'pc');
assert.equal(budget.configure({touch:true,width:844,height:390}).profile,'phone');
assert.equal(budget.configure({tablet:true}).profile,'tablet');
for(let i=0;i<10;i++)budget.step(.055);
assert.equal(budget.tier,0);
for(let i=0;i<55;i++)budget.step(.055);
assert.equal(budget.tier,2);
assert(budget.density<.7&&budget.upload===1);
for(let i=0;i<620;i++)budget.step(1/60);
assert.equal(budget.tier,0);
const s=T.newGame(),g=s.goose,e=s.trip;
let switches=0;
for(const p of W.summits)e.lit.add(p.id);
for(let n=0;n<48;n++){
  const p=W.summits[(n*5)%8];
  assert(e.jump(p));advance(s,.22);
  s.life.ability();assert(e.flight,'takeoff '+p.id);
  s.walk(Math.sin(n*2.37),Math.cos(n*2.37));
  advance(s,6);s.life.ability();s.walk(0,0);advance(s,6.4);
  assert(!e.flight);assert(W.inside(g.x,g.z));
  if(n%2===0){
    const c=s.cave.sites[(n/2)%3];
    e.jump(W.home);
    Object.assign(g,{x:c.x,z:c.z+.65});advance(s,.34);
    s.use();assert.equal(s.cave.active?.id,c.id);
    advance(s,.56);s.cave.exit();advance(s,.36);assert(!s.cave.active);
    switches++;
  }
  assert(Number.isFinite(g.x+g.z+g.yaw+s.map.footing(g.x,g.z)));
  for(const a of [...s.npcs,...s.life.animals])assert(Number.isFinite(a.x+a.z));
  assert(W.cacheSize()<=180);assert(s.beak.field.length<=4);
  if(n%8===7){
    const fresh=T.newGame();
    assert(fresh.restore(JSON.parse(JSON.stringify(s.save()))));assert(fresh.legacy.invited);
  }
}
assert(s.time>=600);
console.log('Endurance passed',Math.round(s.time),'seconds, 48 flights,',switches,'cave visits, 6 reloads,',W.cacheSize(),'cached cells.');
