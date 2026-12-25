'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}
function first(kind){return W.trailSites.find(q=>q.kind===kind)}

{
  const s=T.newGame(),p=W.riddles[2],road=s.trip.road;
  const [left,right,pool]=road.state(p).parts;
  at(s,pool);
  assert(s.map.wet(s.goose.x,s.goose.z)&&s.body.water===1);
  at(s,left);s.life.ability();
  assert(left.on&&!right.on&&!s.body.water);
  at(s,pool);at(s,right);
  const t=copy(copy(s)),w=t.trip.road.state(p);
  assert(w.parts[0].on&&!w.parts[1].on&&t.body.water>.8);
  run(t,.16);t.life.ability();assert(t.trip.lit.has(p.id));
  const old=s.save();delete old.trails;delete old.expedition.road;
  assert(T.newGame().restore(old));
  console.log('OK swimming, two separate iris splashes, repeated restore, v27 save');
}
{
  const s=T.newGame(),g=s.goose,r=s.trip.road;
  const fire=r.hearths[0];
  at(s,fire,0,1.31);
  const fish=s.life.animals.find(a=>a.key==='Minnow');
  Object.assign(fish,{caught:true,until:s.time+25});g.minnow=fish;
  fire.doused=1.9;run(s,1.6);assert(!fish.cooked);
  run(s,2);assert(fish.cooked&&!r.heat);
  s.nip();assert(!g.minnow&&g.full>s.time+30&&!fish.cooked);
  console.log('OK bankside roasting, cold hearth, eating');
}
for(const motion of ['ram','heat']){
  const s=T.newGame(),p=first('ice'),r=s.trip.road;
  assert(s.map.blocked(p.x,p.z));
  if(motion==='heat'){
    at(s,p,-4.26,2.36);assert(r.heat);
    s.go(T.pos(p.x,p.z+1));run(s,2.4);
  }else{
    at(s,p,0,4);s.walk(0,-1,true);run(s,.79);s.walk(0,0);
  }
  assert(s.trails.done.has(p.id)&&!s.map.blocked(p.x,p.z)&&!r.heat,motion);
  const t=copy(s);assert(!t.map.blocked(p.x,p.z));
  assert(t.home.stock[1]===1);console.log('OK ice arch via '+motion);
}
{
  const s=T.newGame(),p=first('spring');
  at(s,p);assert(s.map.wet(p.x,p.z)&&s.body.water===1);
  at(s,p,0,3.2);s.walk(0,0,false,true);s.tick(dt);s.life.brace(true);s.life.brace(false);
  assert(s.trails.done.has(p.id)&&!s.body.water);
  const t=copy(s);assert(t.trails.done.has(p.id)&&t.home.stock[2]===1);
  t.use();assert(t.home.stock[2]===1);
  console.log('OK waterfall, wet feathers, flowers, unique reward');
}
for(const kind of ['den','leaf','bloom','seed','echo','vine','perch']){
  const s=T.newGame(),p=first(kind);
  if(kind==='perch'){
    at(s,p);s.trip.flight=true;s.trip.skill(false);run(s,.89);
    assert(s.trip.roof.on);assert(copy(s).trip.roof.on);
  }else{
    at(s,p,0,1.1);
    if(kind==='echo'){
      s.body.press('honk');s.honk();run(s,.61);s.body.release('honk');run(s,1);
    }else{
      assert(s.nearest()?.trail===p,kind);s.use();
      if(kind==='bloom')s.use();
      if(kind==='vine'){assert(s.trails.pull);s.walk(0,1);run(s,1);}
    }
  }
  assert(s.trails.done.has(p.id),kind);console.log('OK '+kind);
}
{
  const s=T.newGame(),e=s.trip,g=s.goose;
  e.aim(W.summits[0]);run(s,1);
  s.body.press('quiet');run(s,.4);const q=T.pos(g.x,g.z);
  run(s,4.75);assert(T.dist(q,g)<.45&&e.air.orbit&&g.route.length);
  s.body.release('quiet');run(s,.6);
  assert(!e.air.orbit&&T.dist(q,g)>8&&e.pin);
  const p=first('spring');
  at(s,p,-8,0);s.walk(1,0,false,true);run(s,.4);
  Object.assign(g,{x:p.x-.6,z:p.z});run(s,.15);
  assert(e.air.skim&&s.body.water>.9);
  s.walk(1,0);run(s,.76);assert(e.air.height>3.8);
  s.life.ability();s.walk(0,0);run(s,1.4);assert(!e.flight);
  console.log('OK circling, resume, skim, climb and fold');
}
{
  const s=T.newGame(),e=s.trip;
  e.aim(W.summits[0]);
  for(let i=0;i<2800&&!(e.air.back&&e.detour?.trailStop);i++)s.tick(dt);
  const q=e.detour;
  assert(q?.trailStop&&e.air.back);
  s.use();assert(e.returnTo===W.summits[0]);
  for(let i=0;i<900&&e.flight;i++)s.tick(dt);
  run(s,1);
  assert(T.dist(s.goose,q)<1&&!e.flight&&!e.roof.on&&e.pin===W.summits[0]);
  e.aim(e.pin);run(s,.4);assert(e.flight);
  console.log('OK missed landmark, backtrack, land and resume');
}
{
  const s=T.newGame();
  for(let i=0;i<8;i++){
    const stops=W.trailSites.filter(p=>!p.small&&p.i===i);
    assert(stops.length>=6&&new Set(stops.map(p=>p.kind)).size>=4);
  }
  for(const p of W.trailSites){
    assert(s.map.wet(p.x,p.z)===(p.kind==='spring'||p.kind==='lotus'),p.id);
    assert(s.map.blocked(p.x,p.z)===(p.kind==='ice'),p.id);
    if(p.landing)assert(!s.map.blocked(p.landing.x,p.landing.z)&&!s.map.wet(p.landing.x,p.landing.z),p.id);
    if(p.arch)assert(T.roofs.at(p.x,p.z)>p.base+4);
  }
  console.log('OK all eight routes and '+W.trailSites.length+' terrain contacts');
}

{
  const s=T.newGame(),p=first('lotus');
  at(s,p,0,1.1);
  const v=s.trip.speed(3.1);
  s.life.ability();run(s,.28);
  assert(s.life.dive&&s.trails.done.has(p.id)&&s.home.stock[2]===1);
  assert(s.trip.speed(3.1)>v);run(s,9.5);assert.equal(s.trip.speed(3.1),v);
  console.log('OK water lilies, diving and temporary current');
}
{
  const s=T.newGame(),l=s.life;
  at(s,s.sites.boat);
  l.ride=10;l.brace(true);run(s,1.5);
  assert(l.ride<8&&l.ride>7&&s.map.wet(s.goose.x,s.goose.z));
  console.log('OK boat responds to flapping');
}
{
  // Saving during a slide must not strand the letter between grid stops.
  const s=T.newGame(),p=W.riddles[1],q=s.trip.road.state(p).parts[0];
  at(s,q,-1.24,0);s.life.ability();run(s,.08);
  const t=copy(s);
  run(s,.8);run(t,.8);
  assert(T.dist(q,t.trip.road.state(p).parts[0])<.001);
}
{
  const s=T.newGame(),p=W.riddles[9],[left,right,stone,fruit]=s.trip.road.state(p).parts;
  at(s,stone);s.use();at(s,left);s.use();
  at(s,fruit);s.use();at(s,right);
  assert(s.trip.lit.has(p.id),'goose and carried gourd make a counterweight');
  console.log('OK moving mail and a carried counterweight');
}
for(const hz of [30,40,60]){
  const s=T.newGame(),e=s.trip,g=s.goose;
  e.aim(W.summits[0]);let birds=false;
  for(let j=0;j<hz*21;j++){
    s.tick(1/hz);
    if(e.fauna.flock.some(a=>a.cruise&&a.visibility>.9&&T.dist(g,a)<7))birds=true;
  }
  assert(birds,'crossing at '+hz);
}
console.log('OK flock formation at 30, 40 and 60 Hz');
for(let i=0;i<8;i++){
  const s=T.newGame(),e=s.trip;
  e.aim(W.summits[i]);
  let last,hold=0,count=0;
  for(let j=0;j<160/dt&&e.flight;j++){
    s.tick(dt);
    if(e.detour!==last){
      if(last&&e.flight&&T.dist(s.goose,W.riddles[i])>30)assert(hold>3.28,'short changeover '+last.id);
      if(e.detour?.trailStop)count++;
      hold=0;last=e.detour;
    }
    hold+=dt;
  }
  assert(count&&T.dist(s.goose,W.riddles[i])<1.81&&!e.flight,'route '+i);
}
console.log('OK stable targets and safe arrivals on all eight courses');
