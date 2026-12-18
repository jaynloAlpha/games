// Contact, counterplay and low frame rate gait regression.
'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
function visit(p){
  const s=T.newGame();assert.ok(!s.map.blocked(p.x,p.z));
  assert.ok(s.restore({...s.save(),x:p.x,z:p.z}));s.tick(.025);return s;
}
const step=(s,n)=>{for(let j=0;j<n;j++)s.tick(.025);};
for(const [id,x,z] of [[1,0,-4.27],[4,-3.5,-2.23],[8,2.35,-.34],[9,0,-3.05]]){
  const p=W.riddles[id];
  assert.ok(W.solid(p.x+x,p.z+z,.25),p.label);
}
const forge=W.riddles[4];
assert.ok(visit({x:forge.x-3.5,z:forge.z-1.01}).trip.road.heat);
const oven=T.newGame().sites.oven;
const hearth={x:oven.x,z:oven.z+1.34};
{
  const s=visit(hearth),r=s.trip.road;
  assert.ok(r.heat&&r.impact);
  s.life.ability();assert.ok(!r.heat&&!s.trip.flight);
  step(s,80);assert.ok(!r.heat);
  s.walk(0,1);step(s,20);s.walk(0,-1);step(s,20);
  assert.ok(r.heat);
  s.walk(0,0);Object.assign(s.goose,{x:-4,z:22});step(s,2);
  assert.ok(!r.heat&&r.drip);
  Object.assign(s.goose,hearth);step(s,40);
  assert.ok(!r.heat,'water shields the bird once');
}
for(const shop of W.towns[4].buildings.filter(q=>q.model==='Workshop')){
  const x=shop.x-.87*shop.c*shop.size+(2.77*shop.size+.48)*shop.s;
  const z=shop.z+.87*shop.s*shop.size+(2.77*shop.size+.48)*shop.c;
  assert.ok(visit({x,z}).trip.road.heat);
}
{
  const tree=W.towns[6].props.find(q=>q.model==='TreeFir'&&!W.solid(q.x,q.z+1.81,.31));
  const s=visit({x:tree.x,z:tree.z+1.81}),r=s.trip.road;
  s.walk(0,-1);step(s,16);assert.ok(!r.snow);
  s.walk(0,1);step(s,13);s.walk(0,-1,true);step(s,12);
  assert.ok(r.snow&&r.tree===tree);
  step(s,52);assert.ok(!r.impact,'one impact per run-up');
  s.life.ability();assert.ok(!r.snow&&!s.trip.flight);
}
console.log('OK village hearth and three forges, wet plumage, snow collision, wing recovery');
{
  const p=W.riddles[5],s=visit({...p,z:p.z+1.95}),r=s.trip.road;
  const st=r.current,[bell,left,right,log1,log2,hat]=st.parts;
  function go(q){
    s.go(q);for(let j=0;j<130&&s.goose.route.length;j++)s.tick(.025);
    assert.ok(T.dist(q,s.goose)<.075);
  }
  go(hat);s.use();assert.equal(st.carry,hat);
  go(left);s.use();assert.equal(hat.at,left);
  go({x:p.x-.97,z:p.z+1.31});
  s.honk();assert.ok(st.done&&s.trip.lit.has(p.id),'muffle one owl, shield the other');
}
console.log('OK second solution for the listening puzzle');
for(const [x,z,sign] of [[80,90,1],[34,484,-1]]){
  const s=visit({x,z}),g=s.goose,r=s.trip.road;
  assert.ok(W.cover(x,z)*sign>.68);
  s.walk(0,0,false,true);step(s,4);
  assert.ok(s.map.hidden(g)&&!r.scatter);
  s.honk();step(s,2);
  assert.ok(!s.map.hidden(g)&&r.scatter&&r.wave);
  step(s,132);assert.ok(!r.scatter&&!r.wave);
}
for(let x=-429;x<-352;x+=.25){
  const delta=Math.abs(W.climate(x,-579,6)-W.climate(x+.25,-579,6));
  assert.ok(delta<.02,'climate discontinuity');
}
console.log('OK reed and tall grass concealment, flushing birds, snow transition');
for(let i=0;i<128;i++){
  const x=1324*Math.sin(i*.317),z=1480*Math.cos(i*.129);
  assert.ok(Math.abs(W.regions.reduce((n,r)=>n+W.climate(x,z,r.i),0)-1)<1e-7,'continuous habitats');
}
const trace=['time_s,travel_m,walk_mix,body_y_m,step_m'];
for(const fps of [30,40,60]){
  let worst=0,walks=0;
  for(const p of W.havens){
    const s=visit({...p,z:p.z+4}),state=s.trip.towns.all[p.i];
    const stats=state.people.map(n=>({moving:false,last:-Infinity,x:n.x,z:n.z,dist:0}));
    for(let frame=0;frame<32.5*fps;frame++){
      s.tick(1/fps);
      for(const [i,n] of state.people.entries()){
        const m=stats[i],step=T.dist(n,m);
        assert.ok(Number.isFinite(n.walkMix+n.workMix+n.waveMix+n.yaw)&&step<1.27/fps);
        const moving=n.speed>.05;
        if(moving!==m.moving){
          if((frame-m.last)/fps<.099)worst++;
          if(moving)walks++;
          m.last=frame;m.moving=moving;
        }
        m.dist+=step;m.x=n.x;m.z=n.z;
        if(p.i===5&&fps===40&&i===1){
          const lift=.046*Math.abs(Math.sin(n.stride))*n.walkMix;
          trace.push([frame/fps,m.dist,n.walkMix,lift,step].map(x=>x.toFixed(6)).join(','));
        }
      }
    }
  }
  assert.ok(walks>35);assert.equal(worst,0);
  console.log('OK',fps,'Hz, 16 residents,',walks,'walks,',worst,'sub-100ms transitions');
}
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],trace.join('\n')+'\n');
