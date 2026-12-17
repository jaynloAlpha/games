'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','chapter','life','districts','expedition','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
let notices=[];
const game=T.newGame((kind,p)=>{if(kind==='field')notices.push(p);});
const {goose:g,trip:e}=game,{towns:d}=e,dt=1/40;
const advance=t=>{for(let i=0;i<t/dt;i++)game.tick(dt);};
const until=(f,msg,t=22)=>{
  for(let j=0;j<t/dt&&!f();j++)game.tick(dt);
  if(!f()){
    const a=d.active;
    console.error(notices.slice(-4),a&&[a.p.label,a.stage,a.bits,a.count,a.held,a.t,a.trail,a.shy,a.race,a.snow],
      g.x,g.z,a?.animals.map(p=>[p.x,p.z]));
    assert.fail(msg);
  }
};
const walk=p=>{game.go(p);until(()=>!g.route.length,'path');assert.ok(T.dist(g,p)<.36,'walk to '+JSON.stringify(p));};
function honk(){until(()=>g.honk===0,'honk');game.honk();advance(.05);}
function key(){game.use();advance(.05);}
assert.equal(W.havens.length,8);
assert.equal(new Set(d.all.flatMap(s=>s.people.map(n=>n.name))).size,16);
for(const r of W.regions){
  const s=d.all[r.i],p=s.p,q=s.props,point=s.point;
  assert.equal(p.i,r.i);
  const hut=point(...p.lodge);
  assert.ok(W.solid(hut.x,hut.z,.25),'workshop collision');
  for(const spot of q){
    assert.equal(W.refuge(spot.x,spot.z),p);
    assert.ok(!W.solid(spot.x,spot.z,.38),'open approach');
  }
  assert.ok(!e.jump(p));
  e.aim(p);until(()=>d.active===s&&!e.flight,p.label,36);
  advance(.1);assert.equal(s.stage,0);
  switch(r.i){
    case 0:
      walk(q[0]);honk();walk(q[0]);walk(q[1]);walk(q[2]);break;
    case 1:
      walk(q[0]);key();walk(q[2]);key();assert.equal(s.count,0);
      walk(q[1]);key();walk(q[0]);key();walk(q[2]);key();break;
    case 2:
      for(const a of s.animals){walk(T.pos(a.x,a.z));assert.ok(T.wet(g.x,g.z));honk();}
      walk(q[0]);break;
    case 3:
      for(let i=0;i<2;i++){
        const a=s.animals[i];
        walk(point(i?1.63:-1.47,.66));walk(point(i?1.63:-1.47,-1.11));honk();
        walk(point(i?1.63:-1.47,-5.23));until(()=>a.penned,'guide sheep');
      }break;
    case 4:walk(q[0]);key();walk(q[1]);key();break;
    case 5:
      walk(q[0]);honk();assert.ok(s.shy>0);
      advance(1.9);game.walk(0,0,false,true);
      for(let j=1;j<=3;j++){until(()=>s.trail>=j,'trail');walk(q[j]);}
      game.walk(0,0,false,false);break;
    case 6:
      game.walk(0,-1,true);advance(.62);game.walk(0,0);
      const last=g.z;advance(.31);assert.ok(g.z<last-.08,'coasting on ice');advance(1.8);
      for(const p of q.slice(0,3))walk(p);break;
    case 7:
      advance(4);walk(q[2]);assert.equal(s.count,0);honk();advance(3.8);
      for(const j of s.notes)walk(q[j]);break;
  }
  until(()=>s.stage===1,'first act',4);
  const mid=T.newGame();assert.ok(mid.restore(JSON.parse(JSON.stringify(game.save()))));assert.equal(mid.trip.towns.all[r.i].stage,1);
  assert.ok(mid.trip.jump(p));
  advance(.16);
  switch(r.i){
    case 0:walk(q[3]);for(let j=0;j<3;j++){until(()=>s.raid>4.32,'birds');honk();}break;
    case 1:walk(point(0,-3.09));until(()=>s.held===2,'letter');walk(point(3.86,-6.46));break;
    case 2:for(const p of q.slice(1)){walk(p);assert.ok(T.wet(g.x,g.z));game.life.ability();advance(.17);}break;
    case 3:for(const p of q.slice(1))walk(p);break;
    case 4:walk(q[3]);key();until(()=>s.count===1,'red car');honk();break;
    case 5:
      for(let j=0;j<2;j++){
        const p=q[s.hole+4];walk(p);key();
      }break;
    case 6:{
      const o=s.snow,b=q[3],a=T.angle(o,b),ux=Math.sin(a),uz=Math.cos(a);
      walk(T.pos(o.x-1.5*ux,o.z-1.5*uz));
      game.walk(ux,uz);until(()=>s.stage===2,'snowman',5);game.walk(0,0);break;
    }
    case 7:walk(q[3]);advance(1.72);assert.ok(s.ready);game.walk(0,0,false,true);walk(q[4]);game.walk(0,0,false,false);break;
  }
  until(()=>s.stage===2,'second act',8);
  assert.equal(d.buddy,r.i);
  console.log('OK',p.label,p.story.slice(2,5).join(' / '));
  assert.ok(e.jump(W.home));advance(.26);
}
const data=JSON.parse(JSON.stringify(game.save())),copy=T.newGame();
assert.ok(copy.restore(data));assert.equal(copy.trip.towns.buddy,7);
for(const s of copy.trip.towns.all){
  assert.equal(s.stage,2);assert.ok(copy.trip.jump(s.p));copy.tick(dt);
  assert.equal(s,copy.trip.towns.active);copy.trip.towns.select(s.i);
  const lead=s.people[0];Object.assign(copy.goose,T.pos(lead.x,lead.z));copy.tick(dt);
  assert.equal(copy.nearest(),lead);copy.use();
  assert.equal(copy.trip.pin.id,'field-trial'+s.i);
  assert.ok(copy.trip.flight);
}
copy.trip.towns.select(7);assert.equal(copy.trip.towns.buddy,-1);
const wayside=W.sites.filter(p=>W.traces.includes(p.kind));
for(const p of wayside)assert.equal(p.kind,W.traces[p.i]);
assert.equal(new Set(wayside.map(p=>p.kind)).size,8);
// Version 10 saves have no settlement state. Visit a real site of each
// type with that shape and use only the public controls to complete it.
for(const [j,kind] of W.traces.entries()){
  const site=wayside.find(p=>p.i===j),legacy=T.newGame().save();
  delete legacy.expedition.towns;
  legacy.expedition.lit.push(W.ports[0].id);
  legacy.x=site.x;legacy.z=site.z;
  const trial=T.newGame();
  assert.ok(trial.restore(legacy));
  const tick=n=>{for(let i=0;i<n;i++)trial.tick(dt);};
  tick(2);
  assert.ok(trial.trip.lit.has(W.ports[0].id));
  assert.ok(trial.trip.towns.all.every(s=>!s.stage));
  assert.ok(!trial.trip.lit.has(site.id));
  switch(kind){
    case 'nectar':tick(39);break;
    case 'leaves':trial.use();break;
    case 'reed':trial.honk();break;
    case 'wool':trial.walk(0,0,false,true);tick(17);break;
    case 'amber':
      trial.use();tick(20);assert.ok(!trial.trip.lit.has(site.id));trial.use();break;
    case 'cone':
      trial.use();assert.ok(!trial.trip.lit.has(site.id));
      trial.walk(0,0,false,true);trial.use();break;
    case 'frost':trial.walk(1,0,true);tick(5);break;
    case 'moth':trial.life.ability();break;
  }
  assert.ok(trial.trip.lit.has(site.id),kind);
  assert.ok(!trial.trip.flight);
}
console.log('OK legacy expedition saves and all 8 wayside interactions');
console.log('OK all 16 events, return journeys, companions and',wayside.length,'regional encounters');
