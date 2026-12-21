'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild;
function advance(s,t=.6){for(let i=0;i<t*50;i++)s.tick(.02);}
function near(s,p,d=.5){Object.assign(s.goose,{x:p.x,z:p.z+d,yaw:Math.PI});}
const live=s=>s.life.animals.find(a=>a.key==='Minnow');
for(const meal of [false,true]){
  const s=T.newGame(),fish=live(s);
  near(s,fish);s.goose.holding=s.items.bread;assert(!s.snap());
  s.goose.holding=null;assert.equal(s.beak.target().word,'抓鱼');
  const before=T.dist(fish,fish.base);
  s.use();assert.equal(s.goose.minnow,fish);assert(!s.snap());advance(s);
  assert.equal(T.dist(fish,fish.base),before);
  assert.equal(s.items.fish.state,'home');
  assert.equal(s.feedback.caught,1);assert.equal(s.feedback.fish[fish.species].cm,fish.cm);
  if(meal)near(s,s.sites.bowl);
  assert.equal(s.beak.target().word,meal?'喂猫':'放生');
  s.use();assert(!s.goose.minnow&&!fish.caught);
  advance(s,3);assert.equal(s.life.friends.has('fish'),meal);
  if(meal){assert(s.done.has('catch'));assert(fish.hiddenUntil>s.time);}
  else assert(T.wet(fish.x,fish.z));
  const restored=T.newGame();assert(restored.restore(s.save()));assert(!restored.goose.minnow);
  assert.equal(restored.feedback.caught,1);assert.equal(restored.feedback.best,fish.cm);
}
{
  const s=T.newGame();near(s,W.sites.find(a=>a.kind==='pond'));advance(s);
  const a=s.beak.field[0];assert(a);near(s,a,0);assert(s.snap());assert(a.caught);
  advance(s,26);assert(!s.goose.minnow&&!a.caught);
}
let count=0;
for(const n of T.newGame().npcs){
  const s=T.newGame(),p=s.npcs.find(q=>q.key===n.key);
  near(s,p,.12);assert(s.snap(),n.key);assert(p.flinch>0,n.key);count++;
  assert(!s.goose.honk);advance(s);assert(!p.flinch);
  assert.equal(s.items.hat.state,'home');
}
for(let i=0;i<8;i++){
  for(const main of [true,false]){
    const s=T.newGame(),town=s.trip.towns;
    const n=main?town.all[i].people[0]:town.streets[i].neighbours[0];
    near(s,n,0);advance(s,.02);near(s,n,0);
    assert(s.snap());assert(n.nipped>s.time);assert(!s.goose.honk);count++;
  }
}
for(const key of ['Duck','Sheep','Dog','Cat','Bird','Hen','Butterfly','Rabbit','Squirrel']){
  const s=T.newGame(),p=s.life.animals.find(a=>a.key===key);
  near(s,p,0);assert(s.snap(),key);assert(p.nipped>0,key);advance(s);
}
{
  const s=T.newGame(),t=s.map.decor.find(a=>a.model.startsWith('Tree'));
  near(s,t,.89);assert(s.snap());assert.equal(s.trip.road.tree,t);
}
{
  const s=T.newGame(),m=s.map;
  const a=T.pos(-10,2),b=T.pos(-7,2);
  const route=m.path(a,b,true);assert.equal(route.length,1);
  route[0].x=100;route.pop();assert.equal(m.path(a,b,true)[0].x,b.x);
  m.gate.open=false;const detour=m.path(a,b,true);assert.notEqual(detour.length,1);
  m.gate.open=true;assert.equal(m.path(a,b,true).length,1);
}
console.log('OK catch, release, feed, field pools, timeout, save, '+count+' residents, 9 pet types, tree and gate cache');
