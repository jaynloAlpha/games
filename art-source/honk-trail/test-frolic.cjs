'use strict';
// Physics, persistent consequences and chapter approaches through the player controls.
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

{
  const s=T.newGame(),g=s.goose;
  s.honk();run(s,.65);
  assert(s.frolic.awake&&s.almanac.startled>5);
  const n=s.npcs[0];
  at(s,n,.37,.41);s.use();run(s,.1);
  assert.equal(g.holding,s.items.hat);
  assert(n.timer>3&&n.mode==='surprise');
  Object.assign(g,{x:9,z:6.4,yaw:Math.PI});
  s.nip();assert(!s.actions().includes(s.items.hat));
  assert.equal(copy(s).goose.holding?.id,'hat');
  run(s,.9);assert(s.done.has('hat'));assert.equal(s.items.hat.target,'spring');
}
{
  const s=T.newGame(),g=s.goose;
  s.walk(1,0,true);run(s,.025);const first=g.speed;run(s,.24);
  assert(first>0&&first<g.speed);s.walk(0,0);const before=g.x;
  run(s,.22);assert(g.x>before&&g.x-before<.34&&g.speed===0);
  Object.assign(g,{x:251,z:233});s.trip.flight=true;
  s.walk(1,0,true);run(s,1.1);assert(s.trip.air.reserve>.85);
  s.walk(1,0);run(s,.48);
  assert(s.trip.air.boost>.58&&s.trip.air.height>5);
  run(s,2);assert.equal(s.trip.air.boost,0);
}
{
  const s=T.newGame(),f=s.frolic;
  at(s,f.cart,0,2);run(s,4);
  const crop=f.loose.filter(q=>q.type==='apple');
  assert.equal(crop.length,4);
  assert(crop.every(q=>!s.map.blocked(q.x,q.z)));
  at(s,crop[0],0,.15);s.use();assert.equal(f.carry.type,'apple');
  const back=copy(s);assert.equal(back.frolic.carry.type,'apple');
  at(back,back.frolic.cart,0,1.5);back.use();assert.equal(back.frolic.cart.restored,1);
  const water=copy(s);
  Object.assign(water.goose,{x:-7.38,z:13,yaw:Math.PI/2});
  water.use();run(water,.65);
  const apple=water.frolic.loose.find(q=>q.x>-8.8);
  assert(!apple.drift);water.life.spread();run(water,1.24);
  assert(apple.drift&&apple.wet>0);
  const thrown=copy(s);
  Object.assign(thrown.goose,{x:-22.4,z:19.6,yaw:Math.PI});
  thrown.nip();run(thrown,1);assert.equal(thrown.life.batch,thrown.items.pie);
  at(s,s.sites.oven,.82,1.37);s.use();run(s,2.3);
  assert.equal(s.life.batch,s.items.pie);assert.equal(s.items.apple.state,'home');
  assert.equal(s.nearest(),s.items.pie);
  at(s,f.cart,0,2);run(s,33);s.honk();assert.equal(f.cart.age,0);
}
{
  const s=T.newGame(),f=s.frolic;
  at(s,f.cloth,.51,0);s.use();assert(f.tug);s.use();assert(!f.tug&&!f.spill);
  s.use();s.walk(1,0);run(s,.74);s.walk(0,0);
  assert(!f.tug&&f.spill>20&&s.done.has('crash'));assert.equal(s.npcs[3].mode,'listen');
  assert(copy(s).frolic.spill>19);
  at(s,f.wood,0,.7);s.use();run(s,.18);
  assert(f.carry.lit>43);at(s,f.lights[1]);assert(f.lights[1].lit>90);
  assert(copy(s).frolic.carry.lit>43);
  s.life.rain=1;f.torch(dt);assert.equal(f.carry.lit,0);
  s.nip();run(s,1.5);assert(!f.carry);
}
{
  const s=T.newGame(),f=s.frolic;
  const n=s.npcs[0];
  Object.assign(n,{x:s.goose.x+.7,z:s.goose.z});
  f.snowfall(n);f.shake();assert(n.flinch>1);
  run(s,1.43);const q=f.loose.find(q=>q.type==='cone');assert(q);
  at(s,q,0,-.87);f.gust();assert(q.vz>2);
  const t=T.newGame();t.restore({...t.save(),frolic:{carry:{type:'bad',x:0,z:0},loose:[null,{}]}});
  assert(!t.frolic.busy()&&!t.frolic.loose.length);
}
for(let i=0;i<8;i++){
 const s=T.newGame(),v=s.journeys,g=s.goose;
 v.travel(i);for(let j=0;j<2500&&(j<3||s.trip.flight||v.visit!=null||g.route.length);j++)s.tick(dt);
 run(s,.25);
 assert.equal(s.nearest()?.i,i,'chapter '+i);
 assert(s.nearest().journey);assert.equal(v.chapters[i].step,0);
}
console.log('OK opening, movement, dive, deliveries, cart, cafe, twig, snow, saves and eight chapter arrivals');
