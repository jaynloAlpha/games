'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','chapter','life','districts','expedition','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function until(s,end,label,secs=24){
  for(let i=0;i<secs/dt&&!end();i++)s.tick(dt);
  assert.ok(end(),label+' at '+s.goose.x+', '+s.goose.z+' heading for '+s.trip.pin?.id);
}
function run(s,secs){for(let j=0;j<secs/dt;j++)s.tick(dt);}
const s=T.newGame(),e=s.trip,g=s.goose;
assert.equal(4*W.X*W.Z,20000000);
assert.equal(W.index.size,W.sites.length);
for(const p of W.sites){
  assert.ok(W.inside(p.x,p.z)&&!s.map.blocked(p.x,p.z),p.label);
  if(p.kind==='pond')assert.ok(T.wet(p.x,p.z));
  else assert.ok(!T.wet(p.x,p.z),p.id);
}
for(const p of W.summits){
  const route=s.map.path(g,p);
  assert.ok(route.length&&T.dist(route.at(-1),p)<.1,p.label);
}
const first=JSON.stringify(W.cell(7,18));
for(let i=-77;i<78;i++)for(let j=0;j<4;j++)W.cell(i,j);
assert.equal(JSON.stringify(W.cell(7,18)),first);
assert.ok(W.cacheSize()<=180);
console.log('OK 20 km²',W.sites.length,'places',W.ports.length,'ports, all positions, paths, deterministic tile eviction');
const old=T.newGame().save();delete old.expedition;
assert.ok(s.restore(old));
const east=W.index.get('field-near0');
assert.ok(!e.jump(east));
e.aim(W.home);
until(s,()=>e.lit.has(east.id),'launch');
assert.ok(!e.flight&&e.wind>0);
assert.ok(e.jump(W.home)&&e.jump(east));
s.life.ability();s.walk(1,0);run(s,1);
assert.ok(e.flight);
s.life.ability();s.walk(0,0);
assert.ok(!e.flight&&!s.map.blocked(g.x,g.z));
console.log('OK launch, stop, switch to manual flight and land');
e.aim(W.summits[0]);
until(s,()=>e.rings.length&&T.dist(e.rings[0],g)<43,'flight gate');
s.honk();
until(s,()=>e.chains===1,'three wind gates');
assert.ok(e.surge>0&&e.speed(4)>36);
assert.ok(e.jump(W.home)&&!e.rings.length);
console.log('OK honk and bank through three gates');
const fork=T.newGame(),ft=fork.trip;
ft.aim(W.summits[0]);
until(fork,()=>ft.detour?.kind==='lamp','side trip');
const landing=ft.detour;
fork.use();
until(fork,()=>ft.lit.has(landing.id),'light on the way');
assert.equal(ft.pin,W.summits[0]);
ft.aim(ft.pin);
assert.ok(ft.flight&&ft.pin===W.index.get('field-trial0'));
console.log('OK divert to a lamp, retain original route');
const prints=T.newGame(),ranger=prints.npcs.find(n=>n.key==='Ranger');
Object.assign(prints.goose,{x:63,z:6});prints.walk(1,0);run(prints,.73);
assert.ok(prints.trip.tracks.length>=2);
prints.walk(0,0);
Object.assign(ranger,{x:prints.goose.x-2.5,z:6,think:0,mode:'work'});
prints.tick(dt);assert.ok(ranger.trailAt>0);
run(prints,4);assert.equal(prints.trip.tracks.length,0);
console.log('OK ranger inspects fresh tracks, prints fade');
const rumors=T.newGame(),hat=rumors.items.hat,owner=hat.owner,witness=rumors.npcs[1];
rumors.goose.holding=hat;hat.state='held';owner.focus=hat;owner.mode='search';owner.timer=5;
Object.assign(owner,{x:5,z:4.8,yaw:-Math.PI/2,think:1});
Object.assign(witness,{x:6,z:5,think:0});
rumors.tick(dt);
assert.ok(witness.report>0&&T.dist(owner.last,rumors.goose)<.1);
const gran=rumors.npcs.find(n=>n.key==='Gran');
Object.assign(gran,{x:6,z:5,think:0,mode:'work'});
rumors.tick(dt);assert.ok(owner.flinch>0);
console.log('OK witness points out the goose, Gran slows the search');
for(const p of W.summits){
  const trial=W.index.get('field-trial'+p.i);
  e.aim(p);
  until(s,()=>!e.flight&&T.dist(g,trial)<1.78,'trip to '+trial.label,370);
  assert.ok(!e.lit.has(trial.id)&&!e.lit.has(p.id),trial.label);
  if(['fan','spring'].includes(trial.kind))s.life.ability();
  else if(['chime','echo'].includes(trial.kind))s.honk();
  else s.use();
  if(trial.kind==='ball')until(s,()=>e.lit.has(trial.id),'fruit');
  if(trial.kind==='nest')until(s,()=>e.brood(trial).some(q=>q.found),'first egg');
  if(trial.kind==='stars'){
    for(let i=0;i<3;i++){
      until(s,()=>e.aligned&&!g.honk,'clock star');
      s.honk();run(s,.08);
    }
  }
  if(trial.kind==='nest'){
    for(const q of e.brood(trial)){
      if(q.found)continue;
      e.aim(q);until(s,()=>q.found,'egg');
    }
  }
  if(e.tow){
    const cart=e.tow,t=cart.target,yaw=T.angle(cart,t);
    s.go(T.pos(t.x+1.86*Math.sin(yaw),t.z+1.86*Math.cos(yaw)));
    until(s,()=>!e.tow,'tow');
  }
  assert.ok(e.lit.has(trial.id)&&!e.lit.has(p.id),trial.label);
  e.aim(p);
  until(s,()=>e.lit.has(p.id),'summit '+p.label);
  assert.ok(e.jump(W.home)&&e.jump(p));
  console.log('OK',trial.label,'->',p.label,p.i);
}
const save=JSON.parse(JSON.stringify(s.save()));
const loaded=T.newGame();assert.ok(loaded.restore(save));
assert.deepEqual(loaded.trip.save(),e.save());
assert.ok(W.summits.every(p=>loaded.trip.jump(p)));
for(const x of [-W.X,W.X])for(const z of [-W.Z,W.Z]){
  const q=T.pos(x,z);
  e.aim(q);until(s,()=>T.dist(g,q)<.2,'corner',230);
  run(s,1);assert.ok(!e.flight&&W.inside(g.x,g.z));
  assert.ok(s.map.blocked(x*1.001,z)&&s.map.blocked(x,z*1.001));
}
const pond=W.sites.find(p=>p.kind==='pond');
e.aim(pond);until(s,()=>e.lit.has(pond.id),'pond',230);
assert.ok(T.wet(g.x,g.z)&&s.life.dive>0);
console.log('OK all corners, pond, map bounds and JSON round trip');
