'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

require('../../games/honk-trail/archive.js');
const s=T.newGame();
const fake={data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){if(this.fail)throw Error('quota');this.data.set(k,v);},
  get length(){return this.data.size},key(i){return [...this.data.keys()][i]}};
const d=T.diary(fake),name=d.name;
fake.setItem(name+'.postcards',JSON.stringify([['old','data:image/jpeg;base64,xxx']]));
d.write(s.save());run(s,8);d.write(s.save());
assert.equal(d.inspect(0).time,s.time);
assert.equal(d.inspect(0,true).time,0);
const exported=d.pack(s.save());
assert.throws(()=>d.loadFile('{"version":8}'));
assert.throws(()=>d.loadFile(JSON.stringify({...s.save(),revision:9})));
assert.throws(()=>d.loadFile(JSON.stringify({...s.save(),done:['<x>']})));
d.replace(1,d.loadFile(exported),null);d.switchTo(1);
const other=T.diary(fake);
assert.equal(other.open().time,s.time);assert.equal(other.current,1);
other.write(T.newGame().save(),true);other.restoreBackup();
assert.equal(other.inspect(1).time,s.time);
assert.equal(d.inspect(0).time,s.time);
assert.throws(()=>d.replace(1,s.save(),null));
fake.setItem(name,'broken');d.switchTo(0);
const reset=T.diary(fake);
assert.equal(reset.open().time,0);assert(reset.recovered);
assert.throws(()=>d.write(s.save()));
reset.write(s.save());assert.equal(reset.inspect(0,true).time,0);
const newest=JSON.stringify({...s.save(),revision:3});
const good=fake.getItem(name);
fake.setItem(name,newest);
const blocked=T.diary(fake);assert.equal(blocked.open(),null);assert(blocked.blocked);
assert.throws(()=>blocked.write(s.save()));assert.equal(fake.getItem(name),newest);
fake.setItem(name,good);
const album=T.photoShelf(fake,name);
(async()=>{
  for(let i=0;i<12;i++)await album.put('same','data:image/jpeg;base64,'+i);
  let reads=0;
  const tracked=Object.create(fake);
  tracked.getItem=k=>{if(k.startsWith(name+'.photo.'))reads++;return fake.getItem(k)};
  const newer=T.photoShelf(tracked,name);await newer.ready;
  assert.equal(newer.photos.size,13);
  assert.equal(reads,0);
  assert.equal((await newer.read(newer.photos.get('legacy-0'))).title,'old');
  const entry=[...newer.photos.values()].at(-1);
  assert.equal(entry.src,undefined);
  assert.equal((await newer.read(entry)).src,'data:image/jpeg;base64,11');
  assert.equal(reads,1);
  const pending=newer.put('first','data:image/jpeg;base64,m','first',7);
  assert.equal((await newer.read(newer.moments.get('first'))).shot,7);
  await pending;
  const again=T.photoShelf(tracked,name);await again.ready;
  assert.equal(again.moments.get('first').src,undefined);
  assert.equal((await again.read(again.moments.get('first'))).shot,7);
  assert.equal(T.photoShelf(tracked,name+'.slot2').moments.size,0);
  fake.fail=true;assert.throws(()=>reset.write(s.save()));
  await assert.rejects(album.put('new','data:image/jpeg;base64,100'));
  assert.equal(album.photos.size,14);
  assert.equal((await album.read([...album.photos.values()].at(-1))).title,'new');
  assert.equal(T.photoShelf(fake,name).photos.size,13);
  assert.equal(reset.inspect(0).time,s.time);
  console.log('Slot isolation, recovery, version checks, import, album and quota checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
