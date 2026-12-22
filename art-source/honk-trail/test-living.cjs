'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
function advance(s,t){
  for(let i=0;i<Math.round(t*50);i++)s.tick(.02);
}
const place=(s,q,x=0,z=0)=>Object.assign(s.goose,{x:q.x+x,z:q.z+z,yaw:Math.atan2(-x,-z)});
function reload(s){
  const next=T.newGame();
  assert(next.restore(JSON.parse(JSON.stringify(s.save()))));
  assert.deepEqual(next.save(),s.save());return next;
}
{
  const s=T.newGame(),a=s.body,h=a.hatch;
  place(s,h,0,.77);s.walk(0,-1);advance(s,.39);
  assert(s.goose.z>h.z);a.press('quiet');advance(s,1.15);
  assert(s.goose.z<h.z-.24&&a.low);assert(!a.release('quiet'));
  s.walk(0,0);place(s,h,0,1.04);s.use();assert.equal(a.grip,h);
  s.walk(0,1);advance(s,.95);
  assert(s.map.hatch.open&&!a.grip);assert(!reload(s).map.blocked(h.x,h.z));
  console.log('OK under the rail and opening it permanently with a backward pull');
}
{
  const s=T.newGame(),a=s.body;
  for(const q of a.broods){
    assert(!T.wet(q.x,q.z)&&!s.map.blocked(q.x,q.z),'inaccessible '+q.id);
    place(s,q,.35,0);s.tick(.02);
    assert.equal(s.nearest()?.id,q.id);s.use();
    if(q.i===2){assert(!q.covered);advance(s,1.23);s.use();}
    advance(s,.88);assert(q.warm>0);s.honk();advance(s,5.76);
    assert(q.hatched&&q.chick&&!a.brood,q.id);
  }
  assert(reload(s).body.broods.every(q=>q.hatched&&!q.covered));
  console.log('OK farm, lake and reed nests, scattered leaves and hatchlings');
}
{
  const s=T.newGame(),a=s.body,p=s.items.apple;
  place(s,p,-.22,-1.83);
  assert.equal(a.stretchTarget(),p);
  a.press('use');advance(s,.36);assert(a.reach>0&&!s.goose.holding);
  advance(s,.36);a.release('use');assert.equal(s.goose.holding,p);
  s.releaseItem();place(s,p,0,-1.26);s.life.spread();
  const z=p.z;advance(s,.2);assert(p.z>z+.18);
  console.log('OK delayed bill contact through the orchard rail and pushing light objects');
}
{
  const s=T.newGame(),a=s.body,farmer=s.npcs[2],p=a.pits[0];
  place(s,p);Object.assign(farmer,{x:p.x+1,z:p.z,yaw:-Math.PI/2});
  s.walk(0,1);advance(s,.23);s.walk(0,0);advance(s,.36);
  assert(a.mud>.8&&s.life.prints.some(p=>p.mud>.5)&&farmer.lastTrack);
  place(s,s.life.animals.find(p=>p.key==='Duck'));advance(s,.15);
  assert(!a.mud&&a.water>.9);
  const bed=s.eco.beds[0];bed.water=.18;
  const gardener=s.npcs[4];place(s,bed,0,-.77);
  s.life.spread();assert(a.shake&&!a.water&&bed.water>.9&&gardener.soaked>s.time);
  assert(gardener.memory.events.some(m=>m.reason==='water'));
  const f=s.trip.road.hearths[0];place(s,f,0,.68);a.water=1;advance(s,1);s.life.spread();
  assert(f.doused>0&&!s.trip.road.heat);
  a.mud=1;s.walk(0,0,false,true);s.nip();advance(s,1.34);assert(!a.mud&&!a.preen);
  console.log('OK farm tracks, washing, splashing, irrigation, fire and preening');
}
{
  const sounds=[],s=T.newGame((type,k)=>{if(type==='sound')sounds.push(k);}),a=s.body;
  place(s,s.sites.clock,0,1.73);
  a.press('honk');s.honk();advance(s,1.56);a.release('honk');
  assert(sounds.includes('longHonk')&&sounds.includes('echoGoose'));
  const n=s.npcs[0];place(s,n,.84,.3);a.press('quiet');advance(s,1.95);
  assert(a.dead&&n.memory.fooled===1);
  a.cancel();assert(!a.low&&!a.dead);
  console.log('OK long call, echo and investigating a feint');
}
{
  const s=T.newGame(),seen=new Set();
  s.life.action(s.sites.flourBag);
  for(let i=0;i<1120;i++){
    advance(s,.1);
    for(const n of s.npcs)if(n.task?.applied)seen.add(n.task.id);
  }
  for(const id of ['millBag','fetchFlour','knead','stove','serve','collectBread','breadStall'])assert(seen.has(id),id+' '+[...seen]);
  assert(!s.npcs[1].basket);
  console.log('OK shared errands from mill to pastry stall');
}
{
  const s=T.newGame(),f=s.npcs[7],fish=s.items.fish;
  s.life.feedCat(s.sites.bowl);advance(s,13);assert(f.memory.gift);
  place(s,s.map.near(fish,false));s.use();advance(s,.31);
  assert(s.goose.holding===fish&&fish.given&&!f.incidents&&!f.memory.gift);
  const next=reload(s);advance(next,.37);assert(!next.npcs[7].incidents);
  const other=T.newGame(),old=other.save();delete old.plumage;delete old.community;
  assert(T.newGame().restore(old));
  console.log('OK remembered gifts, no false theft after a reload and old save compatibility');
}
{
  const s=T.newGame(),kid=s.npcs[9],owner=s.npcs[2],apple=s.items.apple;
  place(s,apple,-.3,.49);Object.assign(owner,{x:apple.x-.89,z:apple.z+.35,yaw:1.5});
  s.use();assert.equal(s.goose.holding,apple);assert(kid.helpUntil>s.time);
  place(s,owner,0,.9);s.releaseItem();advance(s,.8);
  assert.equal(owner.memory.events.at(-1).reason,'return');
  assert.equal(owner.memory.bad,0);assert.equal(owner.memory.good,1);
  console.log('OK the farmer asks for help, a voluntary return repairs the relationship');
}
{
  const s=T.newGame(),g=s.goose,p=s.sites.football;
  place(s,p,1.67,0);assert(!s.map.blocked(g.x,g.z));s.walk(-1,0,true);advance(s,.18);s.walk(0,0);advance(s,.24);
  assert(s.body.brake>0&&T.dist(p,p.home)>.1);
  console.log('OK running into the ball and braking');
}
{
  const s=T.newGame();
  for(const h of s.trip.towns.streets){
    const n=h.neighbours[0];place(s,n,0,.35);advance(s,.12);
    s.social.splash(n);assert(n.memory.events.length);
  }
  const b=reload(s);
  assert(b.trip.towns.streets.every(h=>h.neighbours[0].memory.events.length));
  console.log('OK independent local memories in eight districts');
}
{
  const s=T.newGame(),h=s.trip.towns.streets[3],sheep=h.fauna[0],keeper=h.neighbours[sheep.keeper];
  place(s,sheep,0,.5);s.honk();s.walk(0,0,false,true);advance(s,2.04);
  assert(sheep.lostUntil>s.trip.age&&keeper.activity==='找回走散的动物');
  advance(s,2.5);
  assert(!sheep.lostUntil&&keeper.memory.events.some(m=>m.reason==='reunion'));
  console.log('OK a frightened sheep, its keeper and a quiet reunion');
}
{
  const s=T.newGame();place(s,{x:-60,z:-15});s.body.press('quiet');advance(s,.32);
  s.walk(0,1);advance(s,.57);
  assert(s.body.slide>.3&&s.goose.speed>1.5);
  s.body.release('quiet');s.walk(0,0);assert.equal(s.body.slide,0);
  console.log('OK prone downhill movement and release');
}
