'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild,Y=W.yards,{list}=Y;
assert.equal(new Set(list.map(p=>p.key)).size,24);
for(const zone of W.regions)assert.equal(list.filter(p=>p.i===zone.i).length,3);
const times=[30,9,58,12,113,125,21,156,236,11,25,8,21,21,102,3,123,8,274,30,120,357,21.5,17];
const run=(s,dt)=>{for(let i=0;i<Math.round(dt*40);i++)s.tick(.025);};
const visit=(p,t=times[p.j])=>{
  const s=T.newGame();
  assert(s.restore({...s.save(),time:t,x:p.x,z:p.z+.49}));
  run(s,.1);assert(s.encounters.seen.has(p.key),p.key);
  return s;
};
function stand(s,p,x,z){
  assert(!s.map.blocked(p.x+x,p.z+z),p.key+' blocked '+x+' '+z);
  Object.assign(s.goose,{x:p.x+x,z:p.z+z,route:[],speed:0});
  run(s,.05);
}
function use(s,p,word){
  const a=s.actions().find(v=>v.word===word);
  assert(a,p.label+' '+word);stand(s,p,a.x-p.x,a.z-p.z);
  assert.equal(s.nearest()?.word,word,p.label+' '+s.nearest()?.word);s.use();
}
function walk(s,p,x,z,speed=1,seconds=10){
  for(let i=0;i<seconds*40;i++){
    const dx=x+p.x-s.goose.x,dz=z+p.z-s.goose.z,d=Math.hypot(dx,dz);
    if(d<.19)break;
    s.walk(dx/d*speed,dz/d*speed,false,s.goose.quiet);s.tick(.025);
  }
  s.walk(0,0);
}
for(const p of list){
  const s=visit(p),e=s.encounters,q=e.state(p);
  assert(q.live,p.label);assert(!s.map.blocked(p.x,p.z+.49));
  assert(!s.map.wet(p.x,p.z+.49));
  assert.equal(s.map.wet(p.x,p.z+5.28),p.wet,p.key);
  for(const b of p.buildings){
    assert.equal(T.land(b.x,b.z),p.base);
    assert(s.map.blocked(b.x,b.z));
  }
  for(let i=-10;i<=10;i++)for(let j=-8;j<=8;j++){
    const x=p.x+i,z=p.z+j;
    assert(!W.cell(W.ix(x),W.iz(z)).trees.some(o=>Math.hypot(o.x-x,o.z-z)<.52),p.key);
  }
  const [x,z]=e.positions(q);
  switch(p.key){
    case 'bear':case 'fox':case 'thief':case 'flock':
      stand(s,p,x-1.33,z);s.honk();break;
    case 'market':use(s,p,'拾柚');break;
    case 'picnic':use(s,p,'分面包');break;
    case 'bridge':{
      use(s,p,'叼板');
      const saved=s.save();assert(s.restore(saved));run(s,.1);
      assert(e.state(p).active);
      walk(s,p,-1.3,1.54);
      assert.equal(s.nearest()?.word,'铺桥');s.use();
      for(let i=2;i<=8;i++)assert(!s.map.wet(p.x-1.3,p.z+i));
      walk(s,p,-1.3,9.36);assert(s.goose.z>p.z+9);break;
    }
    case 'linen':use(s,p,'捞布');break;
    case 'fish':stand(s,p,0,5.21);s.life.ability();run(s,.2);break;
    case 'flood':{
      use(s,p,'牵渡船');run(s,3.4);use(s,p,'过渡');run(s,1.45);
      assert(e.aboard());assert(!s.map.wet(s.goose.x,s.goose.z));
      const other=T.newGame();assert(other.restore(s.save()));run(other,1.53);
      assert(other.goose.z-p.z>8&&!other.encounters.aboard());run(s,1.58);
      use(s,p,'过渡');run(s,3.1);assert(s.goose.z-p.z<2);break;
    }
    case 'glow':case 'cranes':
      stand(s,p,p.key==='glow'?-3:0,0);s.walk(0,0,false,true);run(s,2.52);break;
    case 'lamb':case 'lost':
      use(s,p,p.key==='lamb'?'领羊':'带路');s.goose.quiet=true;
      walk(s,p,p.key==='lamb'?-5.54:6.54,1);run(s,.57);break;
    case 'race':use(s,p,'起跑');walk(s,p,6.45,1.87);break;
    case 'cart':use(s,p,'推车');break;
    case 'rock':use(s,p,'取灯');break;
    case 'mill':use(s,p,'松刹绳');break;
    case 'wood':use(s,p,'撬木');break;
    case 'fire':use(s,p,'提桶');walk(s,p,4,-1.55);assert.equal(s.nearest()?.word,'泼水');s.use();break;
    case 'camp':use(s,p,'扇火');break;
    case 'snow':stand(s,p,4,-1.82);s.honk();break;
    case 'circus':use(s,p,'接球');break;
    case 'herbs':use(s,p,'摇种荚');break;
  }
  assert(e.helped.has(p.key),p.label+' '+s.time+' '+[s.goose.x-p.x,s.goose.z-p.z]);
  assert.equal(e.state(p).result,1);
  const next=T.newGame();
  assert(next.restore(JSON.parse(JSON.stringify(s.save()))));
  assert(next.encounters.helped.has(p.key));
  assert.equal(next.encounters.state(p).result,1);
  if(p.key==='bridge')assert(!next.map.wet(p.x-1.3,p.z+5));
  console.log('OK',p.label);
}
for(const [n,verb] of [[12,'拔木楔'],[15,'偷手套'],[8,null],[21,null]]){
  const p=list[n],s=visit(p);
  if(verb)use(s,p,verb);else s.honk();
  assert.equal(s.encounters.state(p).result,-1,p.key);
  assert(!s.encounters.helped.has(p.key));assert(s.encounters.pranks.has(p.key));
  const {since,period}=s.encounters.state(p);
  assert.equal(s.encounters.state(p,since+period+2).result,0);
}
{
  const p=list[7],s=visit(p,115),z=p.z+5;
  const low=s.map.floor(p.x,z);
  s.restore({...s.save(),time:147});
  assert(s.map.floor(p.x,z)>low+.3);
  assert(!s.map.wet(p.x,p.z));
}
{
  const p=list[0],s=T.newGame(),target={x:p.x+130,z:p.z};
  Object.assign(s.goose,{x:p.x-56,z:p.z});s.trip.aim(target);
  for(let i=0;i<90&&!s.trip.detour;i++)s.tick(.025);
  assert.equal(s.trip.detour,p.landing);
  s.use();assert.equal(s.trip.returnTo,target);
  const resumed=T.newGame();resumed.restore(s.save());run(resumed,4);
  assert(resumed.encounters.seen.has(p.key));assert(T.dist(resumed.goose,p.landing)<1);
}
const old=T.newGame(),data=old.save();delete data.encounters;
assert(old.restore(data));
for(const p of list){
  const q=old.encounters.state(p,times[p.j]);
  assert(q.live);assert(!old.encounters.seen.size);
  assert.equal(old.encounters.state(p,q.since+q.duration+.2).live,false,p.key);
}
console.log('OK clock, player choices, passive outcomes, saves, old slots');
