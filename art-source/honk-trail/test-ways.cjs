'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function until(s,end,label,secs=24){
  for(let i=0;i<secs/dt&&!end();i++)s.tick(dt);
  assert.ok(end(),label+' at '+s.goose.x+', '+s.goose.z+' heading for '+s.trip.pin?.id);
}
function start(x,z){
  const s=T.newGame();
  Object.assign(s.goose,{x,z});
  s.tick(dt);return s;
}
const s=T.newGame();
assert.equal(W.ways.length,24);
assert.equal(W.ranges.length,8);
for(const [i,h] of W.havens.entries()){
  const ways=W.ways.filter(p=>p.i===i),peak=W.summits[i],trial=W.index.get('field-trial'+i);
  assert.equal(ways.length,3);
  const game=start(h.x,h.z+2),e=game.trip,offers=new Set();
  e.aim(peak);
  until(game,()=>{
    if(e.detour?.pass)offers.add(e.detour.id);
    return T.dist(game.goose,trial)<2;
  },peak.label,140);
  assert.deepEqual([...offers],ways.map(p=>p.id));
  assert.ok(ways.every(p=>!e.lit.has(p.id)),'No credit or forced landing for fly-by');
  const ridge=W.ranges[i],crest={x:ridge.x-20*ridge.c,z:ridge.z-20*ridge.s};
  assert.equal(W.sector(crest.x,crest.z),i);
  const y=W.ridgeHeight(ridge,crest.x,crest.z);
  assert.ok(y>ridge.relief*.9&&T.land(crest.x,crest.z)>y);
  assert.ok(W.ridgeHeight(ridge,ridge.x+17*ridge.c,ridge.z+17*ridge.s)<y*.65);
  const lift=start(crest.x,crest.z);
  lift.trip.flight=true;lift.tick(dt);assert.ok(lift.trip.wind>=8);
}
console.log('OK 8 unbroken flight routes with 24 side trips, 8 crests, saddles and updrafts');
const fork=start(W.havens[0].x,W.havens[0].z+2);
fork.trip.aim(W.summits[0]);
until(fork,()=>fork.trip.detour===W.ways[0],'pass offered');
fork.use();
until(fork,()=>fork.trip.lit.has(W.ways[0].id),'side trip');
assert.equal(fork.trip.pin,W.summits[0]);
fork.trip.aim(fork.trip.pin);
assert.equal(fork.trip.pin,W.index.get('field-trial0'));
for(const p of W.ways){
  const a=start(p.x,p.z+135);
  assert.ok(!a.trip.jump(p)&&!a.map.blocked(p.x,p.z)&&!T.wet(p.x,p.z),p.label);
  a.trip.aim(p);
  until(a,()=>a.trip.lit.has(p.id),p.label);
  assert.ok(!a.trip.flight&&T.dist(a.goose,p)<p.range,p.label);
  a.use();assert.ok(a.trip.explore.panorama>0,p.label);
  const reload=T.newGame();
  assert.ok(reload.restore(JSON.parse(JSON.stringify(a.save()))));
  assert.ok(reload.trip.jump(W.home)&&reload.trip.jump(p));
  const g=reload.goose;
  assert.ok(T.dist(g,p)<p.range&&!reload.map.blocked(g.x,g.z)&&!T.wet(g.x,g.z),p.label);
}
for(const p of W.shelters){
  assert.ok(!T.wet(p.x,p.z)&&s.map.blocked(p.x,p.z),p.model);
  assert.ok(T.roofs.buildings.some(q=>q.base===p));
}
const bridge=W.ways[4],a=start(bridge.x-10.7,bridge.z-5);
a.walk(1,0);
until(a,()=>{
  const {x,z}=a.goose,deck=W.crossing(x,z);
  if(deck!==null)assert.equal(T.floor(x,z),deck);
  return x>bridge.x+10;
},'walk across bridge');
const shrine=W.ways[7],swim=start(shrine.x,shrine.z-6);
assert.ok(T.wet(swim.goose.x,swim.goose.z));
swim.honk();assert.ok(swim.trip.resonance>0);
until(swim,()=>!swim.trip.resonance,'bell fades',2);
assert.ok(T.roofs.at(shrine.x,shrine.z-7)>shrine.base+7);
console.log('OK divert, resume, land, panorama, save, return, '+W.shelters.length+' roofs, bridge and bell');
assert.equal(s.life.treasures.length,49);
assert.ok(s.life.treasures.every(p=>p.anchor));
let finds=0,feathers=0;
for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const c=W.cell(i,j);
  assert.ok(c.finds.length<=2);
  if(c.finds.length===2)assert.ok(T.dist(...c.finds)>=10);
  for(const p of c.finds){
    finds++;
    if(p.k===5)assert.ok(['masonry','yard'].includes(p.habitat));
    if(p.habitat==='yard'){
      const b=W.inTown(p.x,p.z,6);
      assert.ok(b&&b.houses.some(q=>T.dist(p,q)<4.6)&&W.road(b,p.x,p.z)>=1.85);
    }
    if(p.wet)assert.equal(p.k,4);
    if(p.k===1)assert.ok(c.trees.some(q=>T.dist(p,q)<1.8));
    if(p.k===4&&!p.wet)assert.ok(c.props.some(q=>q.model==='rock'&&T.dist(p,q)<1.3));
  }
  for(const p of c.feathers){
    feathers++;
    assert.ok(c.trees.some(q=>T.dist(p,q)<1.6));
  }
}
console.log('OK 49 village keepsakes, inner 625 tiles, '+finds+' specimens, '+feathers+' feathers');

// Exercise the same contextual actions used by keyboard, touch and mouse.
function run(game,seconds){for(let i=0;i<Math.round(seconds/dt);i++)game.tick(dt);}
function at(n,x,z){
  const p=W.ways[n];return start(p.x+x,p.z+z);
}
for(const n of [1,10]){
  const game=at(n,0,-5);game.use();
  assert.ok(game.trip.flight&&game.trip.surge>4);
}
for(const stop of [false,true]){
  const game=at(5,-2.46,-2),out=game.trip.outing;
  game.use();assert.ok(out.race);
  if(stop){
    game.walk(1,0,true);
    until(game,()=>game.nearest()?.word==='刹车','reach brake',2.6);
    game.walk(0,0);game.use();
    assert.ok(out.brake);
  }
  const wind=game.trip.wind;
  for(let i=0;i<115&&out.race<2.8;i++){
    const x=out.cartX;game.tick(dt);
    assert.ok(out.cartX>=x&&out.cartX-x<.32);
  }
  assert.ok(out.race>=2.8);
  assert.equal(game.trip.wind>wind,stop);
  run(game,7);assert.equal(out.cartX,-2.46);
}
for(const method of ['blocked','dive','ring']){
  const game=at(7,0,-6),g=game.goose,out=game.trip.outing;
  if(method==='ring'){game.honk();run(game,1);}
  if(method==='dive')game.life.ability();
  game.walk(0,-1);run(game,1.6);game.walk(0,0);
  const through=method!=='blocked';
  assert.equal(g.z<W.ways[7].z-9,through,method);
  assert.equal(g.full>game.time,through);
  if(!through){run(game,1);assert.equal(out.gate,0);}
}
{
  const game=at(7,0,-8.17);game.honk();run(game,8);
  assert.equal(game.trip.outing.gate,1);
  game.walk(0,1);
  until(game,()=>game.trip.outing.gate===0,'grille closes after swimmer clears the slot',2);
}
for(const success of [false,true]){
  const game=at(13,-3,-2.21),out=game.trip.outing;
  if(success)until(game,()=>out.swing<-1.64,'grab aligned');
  game.use();assert.ok(out.hoist);
  run(game,3);assert.equal(out.caught,success);
  assert.equal(game.trip.wind>30,success);
}
for(const d of [-1,1]){
  const game=at(16,6*d,-1.91),roof=game.trip.roof;
  game.use();run(game,1.5);
  assert.ok(roof.on&&Math.abs(roof.y-W.ways[16].base-4.53)<.04);
  game.walk(-d,0);run(game,.74);
  game.walk(0,-1);run(game,.6);
  game.walk(-d,0);run(game,.7);game.walk(0,0);
  assert.ok(roof.on&&Math.abs(game.goose.x-W.ways[16].x)<.25);
  game.life.ability();assert.ok(game.trip.flight);
}
{
  const game=at(16,6,-1.91);
  game.use();run(game,.5);assert.ok(game.trip.outing.climb);
  game.walk(0,1);run(game,1);
  assert.ok(!game.trip.outing.climb&&game.trip.roof.y===null);
}
{
  const bath=at(18,1,-8);
  assert.ok(bath.goose.full>bath.time+29);
  const game=at(19,0,0);
  game.walk(0,-1);run(game,.8);game.walk(0,0);
  const z=game.goose.z;
  run(game,.45);assert.ok(game.goose.z<z-.85);
  game.walk(0,0,false,true);run(game,.15);assert.equal(game.goose.speed,0);
}
{
  const game=at(22,0,-4);
  assert.ok(!T.wet(game.goose.x,game.goose.z));
  run(game,2.55);assert.ok(game.trip.outing.stars>10);
  game.walk(1,0);run(game,2);assert.equal(game.trip.outing.focus,0);
}
console.log('OK updrafts, cart race, sluice and diving, crane, tree walk, hot spring, ice and observatory');
