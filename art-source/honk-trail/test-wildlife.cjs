'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation']){
  require('../../games/honk-trail/'+id+'.js');
}
const T=globalThis.Trail,W=T.wild,F=T.wildlife,step=1/40;
const tick=(s,n)=>{for(let j=0;j<n;j++)s.tick(step);};
const events=[];
function visit(x,z,time=1){
  const s=T.newGame((...args)=>events.push(args)),file=s.save();
  assert.ok(s.restore({...file,x,z,time}));tick(s,24);
  return s;
}
const homes=new Map(),radii=[];
assert.equal(F.species.size,24);
assert.equal(F.list.filter(q=>q.hz&&!F.bugs.includes(q.id)).length,19);
const field=T.newGame();
for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++){
  const tile=W.cell(i,j),population=F.homes(tile);
  for(const home of population){
    const s=F.species.get(home.id);
    assert.ok(s,'unknown wildlife '+home.id);
    if(s.zone!==W.sector(home.x,home.z)||field.map.blocked(home.x,home.z)||homes.has(home.id))continue;
    homes.set(home.id,home);
  }
}
assert.equal(homes.size,24);
for(const {id} of F.list){
  const q=homes.get(id),night=q.visit==='night'||id==='moon';
  const s=visit(q.x,q.z,night?344:1);
  assert.equal(s.trip.fauna.seen.size,0);
  s.walk(0,0,false,true);tick(s,133);
  assert.ok(s.trip.fauna.seen.has(id),'quiet sighting '+id);
  const data=JSON.parse(JSON.stringify(s.save()));
  const restored=T.newGame();
  assert.ok(restored.restore(data));
  assert.ok(restored.trip.fauna.seen.has(id),'restored '+id);
}
const legacy=T.newGame(),file=legacy.save();
delete file.expedition.fauna;
assert.ok(legacy.restore(file));
assert.equal(legacy.trip.fauna.seen.size,0);
legacy.trip.fauna.restore(['jay','jay','ghost',null]);
assert.deepEqual([...legacy.trip.fauna.seen],['jay']);
console.log('OK all 24 observed through quiet stance in their listed regions, restore and old saves');
const lake=visit(-6.1,21.8),birds=lake.trip.fauna;
const heron=[...birds.active.values()].find(q=>q.id==='egret'&&q.home.x===-7.15);
assert.ok(heron);lake.honk();tick(lake,32);assert.ok(heron.air>.91&&heron.y>1);
tick(lake,172);assert.equal(heron.air,0);assert.ok(T.dist(heron,heron.home)>3.6);
tick(lake,687);assert.ok(heron.escape>0,'goose is still too close');
Object.assign(lake.goose,{x:4.5,z:14.32});tick(lake,1130);
assert.equal(heron.escape,0);assert.ok(T.dist(heron,heron.home)<3.6);
assert.ok(heron.food&&T.dist(heron,heron.food)<1.6,'resumes stalking the shoal');
const plaza=visit(12.03,.47);
plaza.honk();tick(plaza,32);
assert.ok(plaza.trip.fauna.plaza.every(a=>a.lift>.8));
tick(plaza,124);assert.ok(plaza.trip.fauna.plaza.every(a=>a.lift===0&&a.away>.98));
tick(plaza,658);assert.ok(plaza.trip.fauna.plaza.every(a=>a.away>.98));
Object.assign(plaza.goose,{x:5,z:4});tick(plaza,490);
assert.ok(plaza.trip.fauna.plaza.every(a=>!a.away&&!a.flee));
const call=visit(8.05,1.53);events.length=0;call.honk();tick(call,38);
assert.ok(events.some(([key,id])=>key==='voice'&&F.square.includes(id)),'plaza answers');
events.length=0;
const chorus=visit(W.riddles[10].x,W.riddles[10].z+2.76);
tick(chorus,69);
assert.deepEqual(events.filter(e=>e[0]==='voice').map(e=>e[1]),['robin','jay']);
const meadow=visit(6.7,4.93);
tick(meadow,590);assert.ok(meadow.trip.fauna.flock.length);
const [leader]=meadow.trip.fauna.flock,x=leader.x;
tick(meadow,30);assert.ok(Math.abs(leader.x-x)>.3);
tick(meadow,422);assert.equal(meadow.trip.fauna.flock.length,0);
const night=visit(6.7,4.93,344);
const moth=s=>[...s.trip.fauna.active.values()].find(a=>a.id==='moon'&&a.home.x===8.63);
assert.equal(moth(meadow).visibility,0);assert.ok(moth(night).visibility>.84);
const q=homes.get('tiger'),rain=visit(q.x,q.z,124);
tick(rain,74);
const butterfly=[...rain.trip.fauna.active.values()].find(a=>a.id===q.id&&T.dist(a.home,q)<.01);
assert.ok(butterfly.rest>.95||butterfly.visibility<.08);
console.log('OK flight and return, responses, distinct choir voices, passing flock, rain and dusk');
for(let i=0;i<130;i++){
  const x=2310*Math.sin(i*2.1471),z=1730*Math.cos(i*.614);
  Object.assign(field.goose,{x,z});tick(field,11);
  const creatures=field.trip.fauna.active;
  assert.ok(creatures.size<64);
  radii.push([...creatures.values()].reduce((d,a)=>a.visibility>.5?Math.min(d,T.dist(field.goose,a)):d,Infinity));
}
radii.sort((a,b)=>a-b);
assert.ok(radii[116]<21);
console.log('OK 130 cross-valley samples, 90th percentile to visible wildlife',radii[116].toFixed(1),'m, terrain cache',W.cacheSize());
const G=globalThis.THREE=require('../../games/honk-trail/vendor/three-0.149.0.min.js');
require('../../games/honk-trail/district-view.js');
require('../../games/honk-trail/wildlife-view.js');
const rows=['time_s,wing_tip_y,foot_y,body_y,spread'];
for(const {id,hz} of F.list){
  const m=T.animalModel(id),wing=m.getObjectByName('tipR'),tip=new G.Vector3(),foot=new G.Vector3();
  T.animalPose(m,0);const rest=new G.Box3().setFromObject(m);
  if(!F.bugs.includes(id))assert.ok(Math.abs(rest.min.y)<.04,id+' feet meet ground');
  const live=T.liveAnimal(id),skin=live.children.find(n=>n.isSkinnedMesh);
  assert(skin&&skin.geometry.attributes.skinIndex.count===skin.geometry.attributes.position.count,id);
  for(const air of [0,1]){
    T.animalPose(m,.39,air);T.animalPose(live,.39,air);
    m.updateMatrixWorld(true);live.updateMatrixWorld(true);
    let offset=0;
    m.traverse(obj=>{
      if(!obj.isMesh)return;
      const src=obj.geometry.attributes.position;
      for(const j of [0,Math.floor(src.count*.45),src.count-1]){
        const v=new G.Vector3().fromBufferAttribute(skin.geometry.attributes.position,offset+j);
        skin.boneTransform(offset+j,v).applyMatrix4(skin.matrixWorld);
        const old=new G.Vector3().fromBufferAttribute(src,j).applyMatrix4(obj.matrixWorld);
        assert(v.distanceTo(old)<.0001,id+' skinned vertex changed');
      }
      offset+=src.count;
    });
  }
  if(!wing)continue;
  let width=0;
  for(let k=0;k<240;k++){
    const t=k/120;
    T.animalPose(m,t,1,0,0,0);
    wing.localToWorld(tip.set(.29,0,0));width=Math.max(width,2*tip.x);
    assert.ok(Number.isFinite(tip.y));
    if(id==='swallow'){
      m.getObjectByName('footR').localToWorld(foot.set(0,-.233,.034));
      rows.push([t,tip.y,foot.y,m.getObjectByName('chest').position.y,2*tip.x].join(','));
    }
  }
  assert.ok(width>rest.getSize(new G.Vector3()).x*1.46,id+' extends wings');
  assert.ok(hz>0);
}
if(process.argv[2])fs.writeFileSync(process.argv[2],rows.join('\n')+'\n');
console.log('OK all model rigs, ground contact, wing span, '+(rows.length-1)+' flight samples');
