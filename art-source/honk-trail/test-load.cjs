'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}
function fillYard(s){
  const h=s.home,g=s.goose;
  h.stock.fill(30);
  const keys=h.projects.slice().sort((a,b)=>b[2]-a[2]).map(a=>a[0]);
  for(const q of s.life.treasures){s.life.memories.add(q.id);keys.push(q.id);}
  for(const key of keys){
    const r=h.recipe(key);
    if(!r)continue;
    let done=false;
    for(let z=19.9;z<25.4&&!done;z+=.49){
      for(let x=-20.28;x<-11;x+=.49){
        Object.assign(g,{x,z:z-.88-r.radius*.72,yaw:0});
        if(h.begin(key)&&h.held?.ok){
          h.drop();done=true;break;
        }
        h.held=null;
      }
    }
    if(!done&&r.radius<.4)break;
  }
  Object.assign(g,{x:-12.12,z:22.09});
  return h.layout.length;
}
const results=[];
function sample(label,s,seconds=2.4){
  const begin=performance.now();
  for(let i=0;i<seconds/dt;i++){
    s.tick(dt);s.nearest(s.actions());s.beak.target();
    assert(Number.isFinite(s.goose.x+s.goose.z+s.goose.yaw));
    assert(W.cacheSize()<=180);assert(s.beak.field.length<=4);
    if(i%20===0)assert(JSON.stringify(s.save()).length<1e6);
  }
  results.push([label,Math.round((performance.now()-begin)*dt*1000/seconds)]);
}
const s=T.newGame();
const total=fillYard(s);assert(total>=12);
const home=copy(s);assert.equal(home.home.layout.length,total);sample('home-'+total,home);
for(const p of W.summits)s.trip.lit.add(p.id);
for(const h of s.trip.towns.all)h.stage=2;
for(const c of s.journeys.chapters)c.step=c.end;
at(s,s.sites.spring,0,3.1);run(s,4.6);
const flag=s.actions().find(p=>p.legacy==='festival');assert(flag);s.legacy.use(flag);
assert(s.legacy.festival.active);sample('festival',s,6);
assert(s.legacy.festival.roster.length===8);s.legacy.cancel();
const wet=T.newGame();wet.restore({...s.save(),time:119});
run(wet,2);assert(wet.life.rain>.9);
sample('rain',wet);
for(const [i,b] of W.towns.entries()){
  at(wet,b.p,0,4);sample('town-'+i,wet,1);
}
at(wet,W.ways[6],1,3);wet.body.broods[2].hatched=true;sample('wetlands',wet);
at(wet,W.ways[17],0,5);sample('belfry',wet);
at(wet,W.ways[14],0,3);sample('furnace',wet);
for(const p of wet.cave.sites){
  at(wet,p);wet.cave.act(p);assert(wet.cave.active);sample(p.id,wet);
  wet.cave.exit();
}
wet.trip.jump(W.summits[3]);run(wet,.27);wet.life.ability();assert(wet.trip.flight);
wet.walk(.8,.6);sample('flight',wet,5);
console.log('Scene load (simulation microseconds per tick, no GPU):',JSON.stringify(results));
