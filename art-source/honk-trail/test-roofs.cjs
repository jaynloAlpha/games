'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild;
function advance(s,t=.6){for(let i=0;i<t*50;i++)s.tick(.02);}
const data=require('node:fs').readFileSync(require('node:path').join(__dirname,'../../games/honk-trail/art/village.glb'));
const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
const binary=28+data.readUInt32LE(12);
function attr(i,size){
  const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
  const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  return new Type(data.buffer,data.byteOffset+binary+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
}
for(const n of gltf.nodes)if(T.roofs.matches(n.name)&&n.mesh!=null){
  for(const p of gltf.meshes[n.mesh].primitives)T.roofs.register(n.name,attr(p.attributes.POSITION,3),attr(p.indices,1));
}
const s=T.newGame(),r=s.trip.roof;
let count=0;
for(const b of T.roofs.buildings){
  if(b.model==='Bower')continue;
  const {x,z}=b,y=T.roofs.at(x,z),floor=T.floor(b.base.x,b.base.z);
  assert(y>floor+1.54,b.model+' '+b.parts+' '+y);
  Object.assign(s.goose,{x,z});s.trip.flight=true;
  for(let j=0;j<36;j++)r.tick(.02);
  assert(r.y>=y,b.model);
  s.trip.skill(false);assert(!s.trip.flight&&r.on);
  for(let j=0;j<46;j++){r.tick(.02);assert(r.y>=y-.001);}
  assert.equal(r.y,y);
  if(!count){
    const saved=s.save(),other=T.newGame();other.restore(saved);
    assert(other.trip.roof.on);assert.equal(other.trip.roof.y,y);
    s.walk(.3,0);advance(s,.12);s.walk(0,0);
    assert(r.on);assert(r.y>=T.roofs.at(s.goose.x,s.goose.z)-.001);
    s.life.ability();advance(s,.21);assert(s.trip.flight&&!r.on);
  }
  count++;
}
assert(count>=152);
assert.equal(T.roofs.at(6.7,4.93),null);
const before=T.newGame(),after=T.newGame();
after.stories.restore({lake:'pull'});
for(const q of T.wild.ways[7].street){
  const basin=T.wild.ways[7];
  assert.ok(basin.piers.every(x=>Math.abs(q.x-basin.x-x)>2.47||Math.abs(q.z-basin.z+7)>2.47));
  for(const game of [before,after]){
    const roof=game.trip.roof;
    roof.reset();Object.assign(game.goose,{x:q.x,z:q.z});
    const h=T.roofs.at(q.x,q.z);
    assert.ok(h!==null&&h>T.land(q.x,q.z)+1.1);
    roof.land();
    assert.equal(roof.on,game===after);
    if(roof.on){
      for(let i=0;i<60;i++)roof.tick(.02);
      assert.equal(roof.y,h);
    }
  }
}
{
  const p=W.skyRoutes.regions[1],s=T.newGame();
  Object.assign(s.goose,{x:p.x+.46,z:p.z+1.61});
  s.trip.flight=true;s.life.ability();advance(s,1.25);
  assert(s.trip.roof.on);assert.equal(s.nearest()?.word,'拆信');
  s.use();assert(s.aerial.lore.done.has(1));s.museum.wear('scarf',5);
  const save=s.save(),next=T.newGame();next.restore(save);
  assert.equal(next.museum.scarf,5);assert(next.trip.roof.on);assert(!next.aerial.near());
}
console.log('OK',count,'solid roofs, drop, walk, restore, rooftop letter and takeoff');
