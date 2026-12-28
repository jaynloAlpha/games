'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

const s=T.newGame(),h=s.home,m=s.museum,g=s.goose;
function build(key,x,z){
  Object.assign(g,{x,z:z-.88-h.recipe(key).radius*.72,yaw:0});
  assert(h.begin(key),key);assert(h.held.ok,key+' invalid');s.use();
  assert(h.built(key));run(s,.1);
}
h.stock=[12,12,12,12];s.trip.explore.samples.add(2);

function use(p,id){
  at(s,p);assert.equal(s.nearest()?.museum,id||p.museum,JSON.stringify([p.key,s.nearest()?.id]));s.use();run(s,.1);
}
build('patio',-18.8,24);build('shop',-15.9,24.5);build('perch',-17.5,20.6);build('plant2',-14,24.8);
for(const key of ['perch','patio'])use(h.built(key),key);
assert(m.party());assert(m.guests.slice(0,4).every(q=>q.visible));
s.body.water=.75;use(h.built('plant2'),'water');assert(m.plants.plant2.water>.97);
const cloth=h.stock[1];use(h.built('shop'),'shop');assert.equal(h.stock[1],cloth);
h.repaired=true;use(h.built('shop'),'shop');assert.equal(h.stock[1],cloth+1);
assert.equal(h.stock[3],9);
use(m.guide);assert.equal(m.repaired,1);use(m.work);assert(m.full());
for(const cm of [33,27,47]){
 const fish={species:1,variant:5,cm};m.record(fish);s.feedback.landFish(fish);
}
assert.equal(m.records.length,1);assert.equal(m.records[0].cm,47);
m.wear('hat',1);m.wear('scarf',2);
use(m.cases[0]);assert.equal(m.studyAt,0);
run(s,85);

assert.equal(m.visits,2);
assert.equal(m.plants.plant2.bloomed,true);assert.equal(h.stock[2],12);
assert.deepEqual(copy(s).museum.save(),m.save());
const old=s.save();delete old.museum;delete old.journeys;
const legacy=T.newGame();assert(legacy.restore(old));
assert.equal(legacy.museum.count(0),1);assert.equal(legacy.museum.count(2),1);
assert(legacy.journeys.chapters.every(c=>!c.step));
function observe(s,i){
  const a=s.museum.rare[i];
  at(s,a.base,1.7);s.walk(0,0,false,true);run(s,2);s.walk(0,0);
}
const early=T.newGame();observe(early,1);assert.equal(early.museum.specimens,2);
observe(s,1);assert.equal(m.specimens,0);
if(!s.journeys.night()){at(s,s.journeys.points.moon);s.use();run(s,.3);}
observe(s,2);assert.equal(m.specimens,4);
m.wear('hat',2);m.wear('scarf',4);
const again=copy(s);assert.equal(again.museum.hat,2);assert.equal(again.museum.scarf,4);
assert.equal(again.museum.count(1),1);assert.equal(again.museum.records[0].color,5);
console.log('OK museum, rare visitors, old saves, garden, workshop, guests and outfits');
