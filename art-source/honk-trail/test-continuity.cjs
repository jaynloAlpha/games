const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

for(const cooked of [false,true]){
  const s=T.newGame(),a=s.life.animals.find(a=>a.key==='Minnow');
  Object.assign(s.goose,{x:a.x,z:a.z-.2,yaw:0});
  s.snap();assert.equal(s.goose.minnow,a);
  a.cooked=cooked;run(s,1.1);
  const v=copy(s),q=v.goose.minnow;
  assert.equal(q.cm,a.cm);assert.equal(q.cooked,cooked);assert.equal(q.until,a.until);
  assert.equal(v.life.animals.filter(o=>o.caught).length,1);
  assert.equal(v.museum.records.length,1);assert.equal(v.notebook.pending.length,0);
  if(cooked){v.nip();assert(v.goose.full>v.time+30);}
  else{v.snap();assert.equal(q.caught,false);}
  assert(!v.goose.minnow);
}
{
  const s=T.newGame();s.trip.towns.all[2].stage=2;run(s,1);
  const p=W.ways[23];at(s,p,5.6,-6.32);
  const f=s.beak.field.find(a=>a.rescued);assert(f);
  Object.assign(f,{caught:true,until:s.time+4,variant:6});s.goose.minnow=f;
  const v=copy(s);assert.equal(v.goose.minnow.variant,6);
  assert.equal(v.beak.field.filter(q=>q.i===f.i).length,1);run(v,4.5);assert(!v.goose.minnow);
  const d=s.save();d.catchFish.species=75;
  const w=T.newGame();w.restore(d);assert(!w.goose.minnow);
}
for(const dest of ['moor','cave','journey','plain']){
  const s=T.newGame();
  if(dest==='moor')s.sagas.travel(s.sagas.points.moor);
  if(dest==='cave')s.trip.aim(s.cave.sites[0]);
  if(dest==='journey')s.journeys.travel(5);
  if(dest==='plain')s.go({x:-170,z:84});
  run(s,2);assert(s.trip.flight);
  const v=copy(s);assert(v.trip.flight,dest);
  assert.deepEqual(v.goose.route.at(-1),s.goose.route.at(-1));
  if(dest==='journey')assert.equal(v.journeys.visit,5);
  if(dest==='cave')assert.equal(v.trip.pin,v.cave.sites[0]);
  if(dest==='moor'){
    for(let i=0;i<2000&&(v.sagas.approach||v.trip.flight||v.goose.route.length);i++)v.tick(.05);
    assert.equal(v.nearest()?.saga,'moor');assert(!v.sagas.rail);
  }
  s.walk(.3,.4);run(s,.15);
  const stopped=copy(s);assert(!stopped.trip.flight);assert(!stopped.goose.route.length);
}
console.log('OK fish continuity, releases, active flights, manual cancellation');
