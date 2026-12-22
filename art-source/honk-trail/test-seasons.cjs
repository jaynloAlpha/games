'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
function advance(s,t){
  for(let i=0;i<Math.round(t*50);i++)s.tick(.02);
}
const place=(s,q,x=0,z=0)=>Object.assign(s.goose,{x:q.x+x,z:q.z+z,yaw:Math.atan2(-x,-z)});
function reload(s){
  const next=T.newGame();
  assert.ok(next.restore(JSON.parse(JSON.stringify(s.save()))));
  return next;
}
function long(s){
  s.body.press('honk');s.honk();advance(s,.58);s.body.release('honk');
}
const water=(s,p)=>s.map.wet(p.x,p.z);
{
  const s=T.newGame(),b=s.stories.basin;
  place(s,b.jam,0,.69);advance(s,.06);
  assert.ok(water(s,b.jam));s.use();assert.ok(s.life.dive);
  s.use();assert.ok(b.drag);s.walk(0,-1);advance(s,.14);
  assert.equal(b.pull,0);s.walk(0,1);advance(s,.55);s.walk(0,0);
  assert.equal(b.method,'pull');assert.ok(b.drain<1);
  const low=s.map.floor(b.jam.x,b.jam.z);
  advance(s,3.3);assert.ok(s.map.floor(b.jam.x,b.jam.z)<low-1);
  const loaded=reload(s);assert.equal(loaded.stories.basin.drain,1);
  advance(s,3);assert.ok(!water(s,b.jam));assert.ok(!s.life.dive);
  assert.ok(s.beak.field.every(a=>a.dry||water(s,a)));
  place(s,b.hall);s.use();assert.ok(reload(s).stories.basin.visited);
  const fresh=T.newGame();assert.ok(water(fresh,b.jam));
  const old=s.save();delete old.stories;delete old.nature;
  assert.ok(fresh.restore(old));assert.ok(water(fresh,b.jam));
  console.log('OK drag direction, continuous drainage, dry street and independent saves');
}
{
  const s=T.newGame(),b=s.stories.basin;
  place(s,b.den,0,.77);long(s);assert.ok(b.otter.follow>0);
  place(s,b.jam,0,.61);advance(s,1.4);assert.ok(!b.method);
  advance(s,4);assert.equal(b.method,'otter');
  const other=T.newGame();place(other,b.lake,0,3);advance(other,.06);
  other.life.ability();other.walk(1,0);advance(other,.73);other.walk(0,0);
  assert.ok(other.trip.flight);place(other,b.lever);other.life.ability();
  assert.equal(other.stories.basin.method,'impact');
  console.log('OK otter and deliberate dive landing');
}
{
  const echoes=[],s=T.newGame((k,p,v)=>{if(k==='echoWall')echoes.push([p.i,v.hollow]);}),q=s.stories.snow;
  const at=(i,x=0,z=1.94)=>{place(s,q.walls[i],x,z);assert.ok(!s.map.blocked(s.goose.x,s.goose.z));};
  at(2);long(s);assert.ok(!q.method);advance(s,1.3);assert.equal(q.hits,0);assert.deepEqual(echoes[0],[2,true]);
  for(const i of [0,0,1]){
    at(i);s.honk();advance(s,1.45);assert.equal(q.hits,i===0?1:3);
  }
  const alt=reload(s);
  assert.ok(s.map.blocked(q.walls[2].x,q.walls[2].z));
  at(2);long(s);advance(s,2.6);
  assert.equal(q.method,'voice');assert.ok(!s.map.blocked(q.walls[2].x,q.walls[2].z));
  place(s,q.entry);s.use();assert.ok(reload(s).stories.snow.visited);
  place(alt,q.walls[1],0,2.6);alt.walk(0,-1,true);advance(alt,.2);
  assert.equal(alt.stories.snow.method,'charge');
  console.log('OK echoes by distance, two distinct walls, voice and charge routes');
}
for(const inFrame of [true,false]){
  const shots=[],s=T.newGame((k,p)=>{if(k==='portrait')shots.push(p);}),a=s.stories.photo;
  place(s,a.camera);s.use();advance(s,1.25);assert.ok(a.active&&!a.exposure);
  if(inFrame){
    for(const n of a.guests){place(s,n,0,.64);long(s);}
  }else{
    for(const id of ['parcel','bouquet','pie'])Object.assign(s.items[id],{x:a.camera.x,z:a.camera.z,state:'ground',returnAt:90});
  }
  place(s,a.camera,0,inFrame?-1.71:1.59);
  for(let i=0;i<1200&&!a.flash;i++)s.tick(.02);
  assert.ok(a.flash>0);assert.ok(a.guests.every(n=>n.posed&&T.dist(n,n.photoSpot)<.69));
  assert.equal(a.photobomb,inFrame);assert.equal(shots.length,1);
  advance(s,.84);assert.ok(!s.npcs.some(n=>n.photoSpot||n.posed));
  assert.equal(reload(s).stories.photo.count,1);
  console.log('OK real arrivals, shutter, release and photo',shots[0]);
}
{
  const s=T.newGame(),a=s.nature;
  advance(s,.06);assert.equal(a.fox.mode,'stalk');advance(s,3.7);
  assert.ok(['chase','rest'].includes(a.fox.mode));
  place(s,a.fox,.72);s.honk();advance(s,.16);assert.equal(a.fox.mode,'flee');
  place(s,s.sites.spring,0,3.2);advance(s,48);
  assert.equal(a.roost.twigs,3);assert.equal(a.roost.sit,24);
  assert.ok(T.dist(a.roost.young,a.hen)<1.17);
  advance(s,51);assert.ok(a.gale>.5&&a.cache.planted);
  advance(s,25);assert.ok(a.storm>0&&a.rise>0);
  advance(s,28);assert.ok(a.after>.7&&a.cache.age>30);
  assert.ok(a.hills.some(q=>q.cap)&&a.hills.some(q=>!q.cap));
  const next=reload(s);assert.equal(next.nature.cache.age,a.cache.age);
  assert.equal(next.nature.roost.sit,24);
  place(s,a.pond);assert.ok(water(s,a.pond));advance(s,24);
  assert.ok(a.frozen(a.pond.x,a.pond.z));assert.ok(!water(s,a.pond));
  const cold=reload(s);assert.ok(!water(cold,a.pond));
  place(s,s.sites.spring,0,3.2);advance(s,36);assert.ok(water(s,a.pond));
  console.log('OK hunting, broods, seed cache, storms, showers, freeze and thaw');
}
