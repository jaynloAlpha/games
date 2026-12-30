'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

function day(i){
  const s=T.newGame();
  assert(s.restore({...s.save(),time:i*480}));
  run(s,.05);
  return s;
}
{
  const events=[],s=T.newGame((...args)=>events.push(args));
  run(s,.24);assert.equal(s.almanac.look,s.sites.spring);s.honk();run(s,.83);
  assert(events.some(([k,id,,q])=>k==='voice'&&id==='robin'&&q===s.sites.spring));
  assert.equal(s.almanac.look,s.items.hat);
  at(s,W.summits[2]);assert(s.almanac.outlook>2);
  s.walk(1,0);run(s,.27);assert.equal(s.almanac.outlook,0);
  const c=copy(s);at(c,W.summits[2]);assert.equal(c.almanac.outlook,0);
}
for(let j=0;j<4;j++){
  const s=day(j*3+1),a=s.almanac;
  assert.equal(a.quarter,j);assert.equal(a.shop,a.stops[j]);
  at(s,a.shop,0,.5);assert(s.actions().includes(a.shop));
  s.home.stock[a.pay]=1;s.use();
  assert.equal(s.home.stock[a.pay],0);assert.equal(s.home.stock[a.receive],1);
  const next=copy(s);assert.equal(next.almanac.sold,a.day);
  assert(!next.actions().includes(next.almanac.shop));
}
{
  const s=day(1),a=s.almanac;
  s.home.stock[2]=1;at(s,a.guest,.62,.42);
  const p=s.actions().find(q=>q.almanac==='wish');assert(p);a.use(p);a.use(p);
  assert.equal(s.home.stock[2],0);assert.equal(s.home.stock[3],1);
  assert.equal(copy(s).almanac.wish,a.day);
  const v=day(3);at(v,v.almanac.guest,0,.7);v.honk();assert.equal(v.almanac.wish,3);
  s.body.broods[0].hatched=true;s.body.broods[0].warm=1;run(s,.23);
  assert.equal(copy(s).almanac.hatch[0],a.hatch[0]);
  s.home.repaired=true;s.home.layout.push({key:'shop'});s.home.stock[2]=3;
  s.home.use(s.home.wheel);s.home.use(s.home.wheel);assert.deepEqual(s.home.stock,[0,1,2,1]);
}
{
  const s=T.newGame();Object.assign(s.items.apple,{state:'held'});s.goose.holding=s.items.apple;
  at(s,s.sites.spring,-1.2,1.5);assert.equal(s.nearest()?.almanac,'rinse');
  s.use();assert(s.almanac.clean);const c=copy(s);assert(c.almanac.clean);
  at(c,c.sites.birds,0,.85);assert.equal(c.nearest()?.almanac,'share');
  c.use();assert.equal(c.goose.holding,null);assert(c.life.friends.has('birds'));assert(c.almanac.trail);
}
console.log('Calendar, greeting, four markets, one-time views, weaving, nests and birthdays passed');
{
  const s=T.newGame(),g=s.goose;
  for(const [n,goal] of [[14,'brake'],[14,'furnace'],[17,'echo']]){
    const p=W.ways[n],end=s.journeys.points[goal];at(s,p,0,6);
    assert(!s.map.blocked(end.x,end.z));assert(s.map.path(g,end).length);
    s.go(end);run(s,4);assert(T.dist(g,end)<1.6,goal+' path '+T.dist(g,end));
    // Check the actual approach from the mine / canopy rather than the removed grid.
    const access=W.roadNet.spans.filter(q=>q.name.endsWith("—"+p.label)&&T.dist(q,p)<48);
    assert(access.length>=4);assert(T.dist(p,{x:access.at(-1).x+access.at(-1).u,z:access.at(-1).z+access.at(-1).v})<8);
    for(const q of access)for(let d=0;d<=q.d;d+=.5){
      const x=q.x+d*q.c,y=q.z+d*q.b;
      assert(W.reserve(x,y,0));assert(!s.map.blocked(x,y),"blocked lane "+n+" "+d);
    }
  }
  const t=W.ways[17],f=W.ways[14];
  assert(s.map.blocked(t.x,t.z-10));assert(s.map.blocked(f.x+5,f.z+3.12));
  assert(T.roofs.at(t.x-4.76,t.z-11.41)>t.base+19);
  assert(T.roofs.at(f.x-5.45,f.z+.62)>f.base+2.9);
  s.journeys.heat=.71;s.journeys.answer=3.26;
  const b=copy(s);assert.equal(b.journeys.heat,.71);assert.equal(b.journeys.answer,3.26);
}
console.log('Both entrances, three puzzle paths, cart road, walls, roofs and mechanism reloads passed');
for(const k of [5,6,9,10,11]){
  const s=T.newGame(),p=W.riddles[k];at(s,p,.03,.06);
  const q=s.trip.road.state(p);q.started=true;
  if(k===5)q.carry=q.parts[5];
  if(k===6){q.vx=-1.2;q.vz=1.17;}
  if(k===9){q.pushTo=q.parts[1];q.carry=q.parts[3];}
  if(k===10){q.age=.98;q.beat=0;}
  if(k===11)q.follow=true;
  const c=copy(s),r=c.trip.road.state(p);
  if(k===5||k===9)assert.equal(r.carry,r.parts[k===5?5:3]);
  if(k===6){assert.equal(r.vx,-1.2);assert.equal(r.vz,1.17);}
  if(k===9)assert.equal(r.pushTo,r.parts[1]);
  if(k===10){run(c,.05);assert(r.age>.98&&r.beat===0);}
  if(k===11)assert(r.follow);
}
console.log('Five in-progress roadside puzzles survived reload');
