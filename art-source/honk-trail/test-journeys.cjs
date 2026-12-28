'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

function visit(s,q,offset=.02){
  s.walk(0,0);at(s,q,offset,0);
}
function use(s,q){
  visit(s,q);assert.equal(s.nearest()?.id,q.id,q.id+' masked by '+s.nearest()?.id);s.use();run(s,.18);
}
function quiet(s,q){
  visit(s,q);s.walk(0,0,false,true);run(s,2);s.walk(0,0);
}
function long(s,q){
  visit(s,q);s.body.press('honk');run(s,.75);s.body.release('honk');run(s,.97);
}
function step(s,i,n){
  assert.equal(s.journeys.chapters[i].step,n,'region '+i+' expected '+n);
}
const s=T.newGame(),j=s.journeys,p=j.points;
quiet(s,p.scent);step(s,0,1);
for(const b of j.flowers){
  const a=T.angle(p.hive,b);
  at(s,b,1.13*Math.sin(a),1.13*Math.cos(a));s.life.ability();assert(!s.trip.flight);
}
step(s,0,2);visit(s,p.queen);s.walk(0,0,false,true);s.honk();run(s,1);step(s,0,3);
use(s,p.mail);use(s,p.cord);
s.walk(1,0);run(s,3.89);s.walk(0,0);step(s,1,2);use(s,p.window0);step(s,1,2);
use(s,p.window1);use(s,p.reply);step(s,1,4);
console.log('OK hive and lost post');
long(s,p.lead);step(s,3,1);
for(let k=0;k<32&&!j.sheep.every(a=>a.safe);k++){
  const a=j.sheep.find(a=>!a.safe);
  at(s,a,0,1.26);s.honk();run(s,.86);
}
step(s,3,2);long(s,p.flag);step(s,3,3);
console.log('OK herd');
use(s,p.ore1);use(s,p.ore1);use(s,p.load);step(s,4,0);
use(s,p.ore0);use(s,p.ore1);use(s,p.load);step(s,4,1);
visit(s,{x:W.ways[13].x-3,z:W.ways[13].z-3});
for(let n=0;n<140&&!s.trip.outing.caught;n++){
 if(s.trip.outing.swing< -1.42){s.use();break;}run(s,.1);
}
run(s,3);use(s,p.hoist);step(s,4,2);
use(s,p.furnace);use(s,p.furnace);use(s,p.brake);step(s,4,3);
console.log('OK ore and furnace');
quiet(s,p.tap);quiet(s,p.trill);step(s,5,2);long(s,p.echo);s.honk();run(s,1);step(s,5,3);
console.log('OK echo');
use(s,p.spa);step(s,6,1);use(s,p.rail);
s.walk(0,-1,true);run(s,2.08);s.walk(0,0);step(s,6,2);
for(const w of s.stories.snow.walls.slice(0,2)){visit(s,w);s.honk();run(s,1.63);}
long(s,s.stories.snow.walls[2]);run(s,3);use(s,s.stories.snow.entry);use(s,p.scope);step(s,6,3);
console.log('OK ice');
if(!j.night())use(s,p.moon);quiet(s,p.moon);step(s,7,1);
use(s,p.reflection);run(s,1.21);step(s,7,2);
use(s,p.mirror0);use(s,p.mirror0);use(s,p.mirror1);visit(s,p.star);s.honk();run(s,1);step(s,7,3);
console.log('OK moon');

{
  run(s,7);use(s,p.keel);run(s,1.6);step(s,2,1);
  const b=s.stories.basin;
  visit(s,b.jam);if(!s.life.dive)s.use();run(s,.24);s.use();s.walk(0,1);run(s,.91);s.walk(0,0);run(s,7);
  assert(b.method);use(s,b.hall);step(s,2,2);
  use(s,p.well);assert(s.cave.active?.canal);
  const c=copy(s);assert(c.cave.active?.canal);c.cave.exit();assert(T.dist(c.goose,p.well)<1.4);
  const act=id=>{const q=s.cave.props.find(a=>a.id===id);visit(s,q);s.use();run(s,2.6);};
  act('dive');act('inlet');act('valve');act('valve');assert.equal(s.cave.state.level,0);
  act('rope');act('valve');act('boat');act('east');run(s,3);assert(s.cave.state.open);
  act('east');act('east');s.cave.exit();run(s,3);step(s,2,3);
  for(const winch of s.legacy.winches)use(s,winch);
  run(s,2);visit(s,p.jetty);s.honk();run(s,1);step(s,2,4);
  use(s,p.jetty);run(s,3.3);step(s,2,5);assert(T.dist(s.goose,p.keel)<2);
  use(s,p.keel);run(s,3.3);assert(T.dist(s.goose,p.jetty)<2);
  visit(s,p.keel);run(s,1);
  const shoal=s.beak.field.filter(f=>f.ferry);
  assert.equal(shoal.length,2);
  const pearl=shoal.find(a=>a.variant===5);assert(!pearl.dry);
  Object.assign(s.goose,{x:pearl.x,z:pearl.z});s.life.dive=1;
  assert(s.snap());assert.equal(s.goose.minnow,pearl);
  assert.equal(s.museum.records.at(-1).color,5);run(s,.55);s.nip();
  console.log('OK water, canal save and both ferry landings');
}

const museum=s.museum;
use(s,museum.guide);s.home.stock[0]=s.home.stock[1]=1;use(s,museum.work);
for(let i=0;i<8;i++)use(s,museum.work);
assert.equal(museum.relics,255);
const restored=copy(s);
assert.equal(restored.museum.count(3),8);
assert(restored.journeys.chapters.every(c=>restored.journeys.done(c.i)));
