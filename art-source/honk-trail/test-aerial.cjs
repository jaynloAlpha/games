'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+id+'.js');
const T=globalThis.Trail,W=T.wild,{regions:P,portals}=W.skyRoutes;
const run=(s,n,hz=40)=>{for(let j=0;j<Math.round(n*hz);j++)s.tick(1/hz);};
function here(p,x=0,z=0,time=5,save=null){
  const s=T.newGame(),q=save||s.save();
  q.time=time;q.x=p.x+x;q.z=p.z+z;
  q.expedition.rooftop=false;q.expedition.flightPlan=null;
  assert(s.restore(q));run(s,.05);
  return s;
}
{
  const {race,timetable,services,deckHeight,reserved}=W.skyRoutes;
  const s=T.newGame();
  assert(s.map.wet(race.x,race.z));
  assert(Math.abs(s.map.floor(race.x,race.z)-race.y)<.01);
  for(let i=0;i<=32;i++)for(const d of [-1,1]){
    const u=i/16-1;
    assert(T.land(race.x+3.97*d,race.z+2.78*u)>race.y,'exposed side of mill pool');
    assert(T.land(race.x+3.97*u,race.z+2.78*d)>race.y,'exposed end of mill pool');
    const x=P[5].x-3.63+u*1.46,z=P[5].z-2.44+d*.4;
    assert(T.land(x,z)<P[5].base+.11,'wheel intersects hillside');
  }
  for(const p of P){
    assert(reserved(p.end.x,p.end.z,0),'roost clearance');
    for(const [i,[x,z]] of p.pads.entries()){
      const u=x+p.x,v=z+p.z;
      assert(reserved(u,v)&&!s.map.wet(u,v)&&!s.map.blocked(u,v),'dry landing '+p.title);
      assert(Math.hypot(u-p.end.x,v-p.end.z)>2.25);
      for(const [a,b] of p.pads.slice(0,i))assert(Math.hypot(x-a,z-b)>2);
    }
  }
  for(const i of [4,5])for(let dx=-6;dx<=6;dx+=.5)for(let dz=-9;dz<=3;dz+=.5){
    const x=P[i].x+dx,z=P[i].z+dz;
    assert(T.roofs.sky(x,z)>W.skyRoutes.structure(x,z),'overflight clearance');
  }
  // Test both directions, the station dwell and a surface with crossfall.
  for(const line of services){
    let prev,velocity=0,stopped=false;
    const terrain=(x,z)=>x*.08-z*.12;
    for(let j=0;j<=720;j++){
      const c=timetable(line,j/10,null,terrain);
      const co=Math.cos(c.yaw),sn=Math.sin(c.yaw);
      assert.equal(c.wheels.length,4);
      assert(Math.abs(deckHeight(c,c.x,c.z)-c.y-c.deck)<1e-8);
      for(const w of c.wheels){
        const x=c.x+w.x*co+w.z*sn,z=c.z+w.z*co-w.x*sn;
        assert(Math.abs(w.h-terrain(x,z)-(line.j===1?.118:0))<1e-7);
      }
      if(prev){
        const v=(c.m-prev.m)*10;
        if(j>1)assert(Math.abs(v-velocity)<line.speed*.1,'station acceleration');
        if(c.waiting&&prev.waiting){assert.equal(v,0);stopped=true;}
        velocity=v;
      }
      prev=c;
    }
    assert(stopped);
  }
}
console.log('OK millrace banks, wheel clearance, overflight, camber and braking');
for(const p of P){
  const s=here(p.start),a=s.aerial;
  assert(!s.map.blocked(p.end.x,p.end.z));
  const before=a.flock(p,s.time);
  assert.equal(s.nearest()?.word,'伴飞');s.use();
  assert(a.follow);
  let prior=a.flock(p,s.time);
  assert(T.dist(prior,before)<1e-7&&Math.abs(prior.yaw-before.yaw)<1e-7);
  for(let j=0;j<40*(Math.ceil(p.d/12.7)+1);j++){
    s.tick(.025);
    const next=a.flock(p,s.time),arc=next.yaw-prior.yaw;
    assert(T.dist(prior,next)<.88&&Math.abs(Math.atan2(Math.sin(arc),Math.cos(arc)))<.115,'continuous flock');
    prior=next;
  }
  assert(prior.elapsed>=0);
  assert(a.flown.has(p.i)&&!a.follow);
  assert(T.dist(s.goose,p.end)<1.6);
  const t=here(W.home,0,0,19,s.save());
  assert(t.trip.jump(p.end)&&T.dist(t.goose,p.end)<.2);
  const landed=here(p.end,0,0,34,s.save());
  assert.equal(landed.aerial.scatter.length,0);
  const [x,z]=p.pads[0];
  Object.assign(landed.goose,{x:p.x+x,z:p.z+z});run(landed,.075);
  assert(landed.aerial.scatter[0],'flock must give way on foot');
  landed.honk();run(landed,.2);
  assert.equal(landed.aerial.scatter.filter(Boolean).length,5);
}
{
  const s=here(P[0].start);s.use();run(s,.4);
  s.walk(1,0);run(s,.35);
  assert(!s.aerial.follow&&!s.aerial.flown.size);
}
console.log('OK eight bird paths, manual break, saved roost travel');
for(const c of W.skyRoutes.services){
  const p=W.skyRoutes.timetable(c,10);
  const s=here(p,0,0,10);
  s.trip.flight=true;
  s.life.ability();
  assert.equal(s.aerial.ride?.line,c);
  run(s,4.2);
  const car=s.aerial.ride;
  assert(s.aerial.tickets.has(c.j)&&car);
  assert(T.dist(s.goose,car)<.02&&Math.abs(s.trip.roof.y-car.y-car.deck)<.05);
  const t=T.newGame();t.restore(s.save());assert.equal(t.aerial.ride?.line,c);
  s.life.ability();run(s,.1);
  assert(s.trip.flight&&!s.aerial.ride);
}
console.log('OK postal coach, mine tram, market wagon');
for(const p of portals){
  const s=here(p,0,13),g=s.goose;
  if(p.ice)s.trails.done.add(p.id);
  s.trip.flight=true;s.walk(0,-1,false,true);
  for(let j=0;j<112&&g.z>p.z-2.3;j++)s.tick(.025);
  assert(s.aerial.crossed.has(p.id),p.id);
  if(p.id==='veil'){
    assert(s.aerial.lore.veil);s.walk(0,0);s.life.ability();run(s,1);
    assert.equal(s.nearest()?.word,'推窗');s.use();assert(s.aerial.lore.done.has(5));
  }
}
{
  const p=portals.find(p=>p.id==='1-1-2'),s=here(p,0,12);
  s.trip.flight=true;s.walk(0,-1);run(s,1);
  assert(!s.aerial.crossed.has(p.id));
}
console.log('OK',portals.length,'underpasses, flyovers, mill window');
for(const hz of [30,60])for(const n of [0,1]){
  const p=W.ways[n],s=here(p,-2,5),e=s.trip;
  e.flight=true;e.roof.y=T.floor(s.goose.x,s.goose.z)+.2;
  e.air.low=1;e.air.prior=e.roof.y;
  s.walk(1,0,true);run(s,.173,hz);
  assert(e.air.reserve<.04,'no charge without a descent');
  const w=W.skyRoutes.winds.at(-2);
  assert(s.aerial.gust(w.x,w.z)>6);
}
{
  const s=here(P[0],0,0),g=s.goose;
  s.trip.flight=true;s.trip.air.hold=true;
  run(s,2.6);assert.equal(s.aerial.lore.scan,1);
  s.trip.air.hold=false;s.life.ability();run(s,.9);
  Object.assign(g,{x:P[0].x,z:P[0].z+4.8});
  assert.equal(s.nearest()?.word,'叩木');s.use();assert(s.aerial.lore.done.has(0));
}
{
  const s=here(P[2],0,10),g=s.goose;
  s.trip.flight=true;s.walk(0,-1,false,true);
  for(let i=0;i<80&&g.z>P[2].z;i++)s.tick(.025);
  assert(s.aerial.lore.shell&&s.aerial.shoals.length);
  s.walk(0,0);s.life.ability();run(s,.89);
  assert.equal(s.nearest()?.word,'捞蚌');
  s.use();assert(s.aerial.lore.done.has(2));run(s,1);
  s.walk(1,0);run(s,.22);s.life.ability();assert(s.trip.flight);
}
{
  const s=here(P[3],0,2,275);s.honk();run(s,2.6);
  assert(!s.aerial.lore.done.has(3));
  const t=here(P[3],0,2,275);run(t,2.5);
  assert(t.aerial.lore.done.has(3));
  const u=here(P[3],0,2,80);run(u,2.5);
  assert(!u.aerial.lore.deer.visible);
}
{
  for(const time of [0,135]){
    const s=here(P[4],0,1,time);s.honk();assert.equal(s.aerial.lore.done.has(4),time===135);
    if(time===135)assert(s.aerial.gust(s.goose.x,s.goose.z)>7);
  }
}
{
  const s=here(P[6],0,2.4);
  run(s,23,30);
  for(const [x,z] of s.aerial.lore.ice){
    Object.assign(s.goose,{x:P[6].x+x,z:P[6].z+z});
    run(s,.16);assert(s.nature.frozen(s.goose.x,s.goose.z));
  }
  assert(s.aerial.lore.done.has(6));assert(s.museum.usable('scarf',6));s.museum.wear('scarf',6);
  assert.equal(here(W.home,0,0,30,s.save()).museum.scarf,6);
}
{
  let data;
  for(const day of [0,0,2,3,4]){
    const s=here(P[7],0,1.3,348+480*day,data);
    s.use();assert.equal(s.aerial.lore.days,Math.max(day-1,1));
    assert.equal(s.aerial.lore.done.has(7),day===4);data=s.save();
  }
  data.aerial={done:[-1,'5',22,null],flown:[NaN,9],tickets:{},last:999};assert(!here(P[7],0,1,36,data).aerial.lore.done.size);
  delete data.aerial;assert.equal(here(P[0],0,1,33,data).aerial.seen.size,1);
}
console.log('OK aerial survey, jumping fish, water launch, shy deer, solar furnace, cold lake, successive nights, old saves');
