'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
function advance(s,t){
  for(let i=0;i<Math.round(t*50);i++)s.tick(.02);
}
const place=(s,q,x=0,z=0)=>Object.assign(s.goose,{x:q.x+x,z:q.z+z,yaw:Math.atan2(-x,-z)});
function next(s){
  const fresh=T.newGame();
  assert(fresh.restore(JSON.parse(JSON.stringify(s.save()))));
  return fresh;
}
function carry(s,key,x,z){
  const h=s.home;
  place(s,{x,z},0,-.88-h.recipe(key).radius*.72);
  assert(h.begin(key),key);
  assert(h.held.ok,'invalid placement for '+key);
}
{
  const s=T.newGame(),h=s.home;
  for(const q of [h.bundle,h.line,h.down,h.flowers]){
    place(s,q);
    assert.equal(s.nearest()?.id,q.id,q.word);
    s.use();
    assert(!h.available(q));h.use(q);
  }
  assert.deepEqual(h.stock,[2,2,2,2]);
  const loaded=next(s).home;
  assert.deepEqual(loaded.stock,h.stock);assert(!loaded.available(loaded.down));
  assert(!h.begin('shed'));
  carry(s,'bell',-14.52,22.36);s.nip();s.use();
  assert.equal(h.built('bell').yaw,Math.PI/4);
  assert.deepEqual(h.stock,[1,2,2,1]);
  carry(s,'bell',-18.25,22.4);place(s,s.sites.spring);advance(s,.1);
  assert(!h.held);assert.equal(h.built('bell').x,-14.52);
  place(s,h.built('bell'));s.use();assert.equal(h.held?.key,'bell');
  place(s,s.sites.nest);s.use();
  assert.deepEqual(h.stock,[2,2,2,2]);assert(!h.built('bell'));
  const old=s.save();delete old.home;
  const fresh=T.newGame();assert(fresh.restore(old));
  assert.deepEqual(fresh.home.stock,[0,0,0,0]);
  old.time=420;old.home=h.save();assert(fresh.restore(old));assert(fresh.home.available(fresh.home.down));
}
{
  const events=[],s=T.newGame((...a)=>events.push(a)),h=s.home;
  h.stock.fill(6);s.life.memories.add('souvenir00');s.life.decorate('souvenir00',1);
  assert(!h.recipe('plant2'));s.trip.explore.samples.add(2);
  for(const [key,x,z] of [['shed',-19,21],['pool',-19,24.1],['mat',-16.5,22.4],
      ['bell',-14.52,22.36],['plant2',-17.21,24.13],['souvenir00',-17.25,20.32]]){
    carry(s,key,x,z);s.use();assert(h.built(key));
  }
  assert.equal(s.life.slots[1],null);
  assert.deepEqual(h.stock,[0,3,3,4]);
  const again=next(s);
  assert.deepEqual(again.home.save(),h.save());
  again.life.decorate('souvenir00',3);assert.equal(again.life.slots[3],'souvenir00');
  assert(!again.home.built('souvenir00'));
  place(s,h.built('pool'));s.body.mud=1;advance(s,.1);
  assert.equal(s.body.mud,0);assert(s.body.water>.9);
  place(s,h.built('mat'));advance(s,.2);assert(h.resting);
  assert(h.begin('bell'));Object.assign(s.goose,{x:-19,z:21-.88-.39*.72,yaw:0});
  s.use();assert(h.held&&!h.held.ok);assert.equal(h.built('bell').x,-14.52);
  place(s,s.sites.nest);s.use();
  place(s,h.wheel);s.use();assert(!h.repaired);
  s.trip.explore.samples.add(29);s.use();assert(h.repaired);
  assert(events.some(a=>a[0]==='portrait'&&a[1].includes('旧渡口')));
  assert(!h.choose('invite',2));s.trip.towns.all[2].stage=2;
  assert(h.choose('invite',2));advance(s,.3);assert(h.visitor);
  s.honk();assert(h.visitor.wave>0);
  s.trip.towns.select(2);advance(s,.3);assert(!h.visitor&&s.trip.towns.friend);
  assert(!h.choose('coat',1));for(const key of ['f1','f2','f3'])s.trip.plumes.add(key);
  assert(h.choose('coat',1));assert(!h.choose('song',1));
  s.stories.basin.method='pull';s.stories.basin.visited=true;assert(h.choose('song',1));h.call(true);
  assert(events.some(a=>a[0]==='melody'&&a[1]===1));
  const reloaded=next(s);
  assert(reloaded.home.repaired);assert.equal(reloaded.home.coat,1);
  assert.equal(reloaded.home.invite,2);assert.equal(reloaded.home.tune,1);
}
{
  const s=T.newGame(),g=s.goose,t=s.trip.towns,f=s.trip.explore;
  function bring(i,p){
    t.all[i].stage=2;t.select(i);place(s,p,0,3);
    advance(s,.2);s.honk();advance(s,2.5);
  }
  for(const [i,k] of [[4,4],[5,5],[7,3]]){
    let p;
    for(let j=-8;j<8&&!p;j++)for(let n=-8;n<8&&!p;n++)
      p=T.wild.cell(j,n).finds?.find(q=>q.k===k&&!q.wet&&!f.samples.has(q.token));
    assert(p);
    if(i===7){const save=s.save();save.time=330;s.restore(save);}
    bring(i,p);assert(f.samples.has(p.token),'companion '+i);
  }
  bring(6,s.nature.pond);assert(s.home.grip>0);
  bring(3,s.life.animals.find(a=>a.key==='Sheep'));assert(s.life.effects.returning>s.time);
  assert(Number.isFinite(g.x));
}
{
  const s=T.newGame(),g=s.goose;
  place(s,{x:6,z:5});g.yaw=Math.PI/2;
  s.body.mud=1;s.walk(1,0,true);advance(s,.14);s.walk(0,1,true);advance(s,.02);
  assert(s.body.skid>0);s.walk(0,0);advance(s,.25);assert.equal(s.body.skid,0);
  s.trip.roof.y=s.map.floor(g.x,g.z)+3;advance(s,.56);
  assert(s.trip.roof.compression>0);advance(s,.5);assert.equal(s.trip.roof.compression,0);
}
{
  const s=T.newGame(),t=s.trip.towns,road=s.trip.road;
  for(const [i,k] of [0,10,2,3,9,5,6,7].entries()){
    t.all[i].stage=2;t.select(i);s.trip.pin=null;
    place(s,T.wild.riddles[k],0,k===5?2.92:.48);advance(s,.24);
    const r=road.current;assert.equal(r?.k,k);
    s.honk();
    assert.equal(s.home.job?.site,r);
    const target=s.home.job.target;
    advance(s,2.5);assert(!s.home.job&&!r.done,'partner should not finish '+k);
    const [a,b,c]=r.parts;
    if(i===0)assert.equal(r.dust.filter(Boolean).length,1);
    if(i===1)assert.equal(r.parts[r.notes[r.progress]],target);
    if(i===2)assert(r.water>0);
    if(i===3)assert(b.on&&!c.on);
    if(i===4)assert(c.at===a||c.at===b);
    if(i===5)assert.equal(r.hush,target);
    if(i===6)assert(r.progress&&!r.done);
    if(i===7)assert.equal(target.type,'star');
  }
}
console.log('Home placement, materials, reload, partners, gestures and ground contact passed.');
