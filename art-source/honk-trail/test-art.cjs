'use strict';
// Check Blender exports, terrain triangles, navigation and gameplay-driven poses.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const folder=path.join(__dirname,'../../games/honk-trail');
for(const f of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation','gander'])require(path.join(folder,f+'.js'));
const T=globalThis.Trail,G=require(path.join(folder,'vendor/three-0.149.0.min.js'));
const data=fs.readFileSync(path.join(folder,'art/village.glb'));
const gltf=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
const names=new Map(gltf.nodes.map(o=>[o.name,o]));
// The caught fish gets different enamel on its body and fins. Its eyes
// and the original trout on the picnic rug keep their own materials.
const troutMats=gltf.meshes[names.get('Trout').mesh].primitives.map(p=>gltf.materials[p.material].name);
for(const key of ['MatEnamelFish','MatEnamelFin','MatChina','MatNight'])assert(troutMats.includes(key),key);
const styles=T.wild.styles;
assert.equal(new Set(styles).size,8);
const bounds=id=>{
  const obj=names.get(id);
  assert.ok(obj&&obj.mesh!=null,id);
  const parts=gltf.meshes[obj.mesh].primitives;
  const points=parts.map(p=>gltf.accessors[p.attributes.POSITION]);
  return {low:[0,1,2].map(i=>Math.min(...points.map(a=>a.min[i]))),
          high:[0,1,2].map(i=>Math.max(...points.map(a=>a.max[i])))};
};
for(const key of styles){
  const shell=bounds('Hall'+key),front=bounds('Shop'+key);
  assert.ok(shell.low[1]<-.32&&shell.high[1]>4.9&&shell.high[0]<3.87,key+' eave');
  assert.ok(front.low[2]<2.17&&front.high[2]>3.17,key+' front');
  const crown=bounds('Crown'+key);
  // A chimney only needs to clear its local slope, not the ridge.
  assert.ok(crown.high[1]>5.9&&crown.low[1]<shell.high[1],key+' silhouette');
  assert.ok(bounds('Crest'+key).high[2]>.15,key+' sign');
  if(key!=='Forge')bounds('Goods'+key);
}
for(const id of ['DoorDeck','DoorPavers','WatchMill','WatchDial','Rotor','Bower','PorchRose','PorchLog','PorchBay'])bounds(id);
console.log('OK eight lofts, shop fronts, goods, badges, porches and towers');
const game=T.newGame(),map=game.map;
for(const {key} of game.npcs){
  for(const part of ['Eyes','BrowL','BrowR','Smile','Gasp','Head','Chest','ArmL','ArmR'])assert.ok(names.has(key+part),key+part);
}
for(const obj of ['Cafe','Oven','HearthFire','BakingTray','Awning','Sunshade','Flour','Table','Plate',
  'PastryCase','TopShelf','TeaStand','TimberPier','Boat','Nest','Rush','Rod','Lily','Trout',
  'Croissant','Honey','Cup','Pie','SheepHead','SheepTail','BirdHead','BirdWingR','DogHead','RabbitHead','Hedge','Verge','Posy'])
  assert.ok(names.has(obj),obj);
// Each tint and UV must have a value for every vertex before palette batching.
for(const id of ['Tree0Root','Tree1Root','Hedge','Apple','Verge','Posy','Stall','Rail','Bench','Barn','Clock']){
  const o=names.get(id);
  assert.ok(o&&o.mesh!=null,'missing prefab '+id);
  for(const {attributes:a} of gltf.meshes[o.mesh].primitives){
    const count=gltf.accessors[a.POSITION].count;
    assert.equal(gltf.accessors[a.TEXCOORD_0]?.count,count,id+' uv');
    if(['Tree0Root','Tree1Root','Hedge','Apple','Verge','Posy'].includes(id))
      assert.equal(gltf.accessors[a.COLOR_0]?.count,count,id+' vertex color');
  }
}
for(const id of ['FountainWater','SpringJets','SpringGoose','GooseScarf'])assert.ok(names.has(id),id);
assert.ok(names.get('GooseNeck').children.includes(gltf.nodes.indexOf(names.get('GooseScarf'))));
assert.equal(map.blocked(game.items.apple.x,game.items.apple.z),false);
console.log('OK orchard tint, fibre UVs, fountain parts, scarf attachment and fallen apple');
assert.equal(T.pads.length,7);
let samples=0;
for(const pad of T.pads){
  const {model,x,z,w,d,c,s,porch,size,y}=pad;
  const node=names.get(model);
  const coords=gltf.meshes[node.mesh].primitives.map(m=>gltf.accessors[m.attributes.POSITION]);
  assert.ok(coords.some(a=>a.min[1]<=0&&a.max[1]>0),model+' apron');
  // All mesh triangles meeting the rotated plinth have to be level.
  for(let i=-16;i<=16;i++)for(let j=-16;j<=16;j++){
    const u=w*i/16,v=-d+(2*d+porch)*(j+16)/32;
    const xx=x+u*c+v*s,zz=z-u*s+v*c;
    for(const a of [Math.floor(xx*4),Math.ceil(xx*4)])for(const b of [Math.floor(zz*4),Math.ceil(zz*4)]){
      assert.ok(Math.abs(T.land(a/4,b/4)-y)<.0001,model+' grid '+xx+','+zz);samples++;
    }
    if(v<d-.01)assert.ok(map.blocked(xx,zz));
  }
  for(const o of map.decor)if(o.x!==x||o.z!==z){
    assert.ok(!T.inside(pad,o.x,o.z,.31),model+' overlaps '+o.model);
  }
  const door=({Cafe:1.48,Cottage:-.81})[model]||0;
  const dx=x+c*door*size+(d+porch+.43)*s,dz=z-s*door*size+(d+porch+.43)*c;
  assert.ok(!map.blocked(dx,dz),model+' door at '+dx+','+dz);
  const route=map.path(game.goose,T.pos(dx,dz));
  assert.ok(route.length&&T.dist(route.at(-1),T.pos(dx,dz))<.6,model+' no approach');
}
console.log('OK',T.pads.length,'plinths and doors,',samples,'terrain samples');
const dt=1/60;
function hierarchy(n){
  const obj=new G.Object3D();
  obj.name=n.name;
  // Use the same vertex coordinates the renderer receives, including each material.
  if(/^GooseWing/.test(n.name)){
    const binary=28+data.readUInt32LE(12);
    function attr(i,size){
      const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
      const Type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
      const raw=new Type(data.buffer,data.byteOffset+binary+(v.byteOffset||0)+(a.byteOffset||0),a.count*size);
      return new G.BufferAttribute(raw,size);
    }
    for(const p of gltf.meshes[n.mesh].primitives){
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',attr(p.attributes.POSITION,3));
      geo.setIndex(attr(p.indices,1));obj.add(new G.Mesh(geo));
    }
  }
  if(n.translation)obj.position.fromArray(n.translation);
  if(n.rotation)obj.quaternion.fromArray(n.rotation);
  for(const i of n.children||[])obj.add(hierarchy(gltf.nodes[i]));
  return obj;
}
const hero=hierarchy(names.get('GooseRoot')),part=k=>hero.getObjectByName('Goose'+k);
const pose=T.gander(game,hero,part,()=>{}),g=game.goose;
const trace=['time_s,span_m,body_y_m,tip_y_m,display,flap_s'];
let tipMesh,tip=0,maxX=-1;
for(const m of part('WingR').children){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getX(i)>maxX){tip=i;tipMesh=m;maxX=p.getX(i);}
}
const positions=tipMesh.geometry.attributes.position;
function frame(){
  game.tick(dt);pose(game.time,dt,T.wet(g.x,g.z));
  const tipY=tipMesh.localToWorld(new G.Vector3().fromBufferAttribute(positions,tip)).y;
  const sample=[game.time,span(),pt('Body').y,tipY,game.life.display,game.life.flap];
  assert.ok(sample.every(Number.isFinite));
  trace.push(sample.map(x=>x.toFixed(5)).join(','));
  hero.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name));
}
const pt=(name,x=0,y=0,z=0)=>part(name).localToWorld(new G.Vector3(x,y,z));
function span(node=part){
  let total=0;
  for(const side of ['L','R']){
    let width=0;
    node('Wing'+side).traverse(m=>{
      if(!m.isMesh)return;
      const p=m.geometry.attributes.position;
      for(let i=0;i<p.count;i++)width=Math.max(width,Math.abs(p.getX(i)));
    });
    total+=width;
  }
  assert.ok(total>.7&&total<3.6,'wing span '+total);
  return total;
}
function advance(count){for(let i=0;i<count;i++)frame();}
advance(5);
const closed=span(),head=pt('Head').y;
game.life.brace(true);advance(35);
assert.ok(span()>closed*1.68,'spread silhouette');
assert.ok(pt('Head').y<head-.18,'threat posture');
const wide=span();
assert.ok(wide>3.25&&closed<1.15);
g.yaw=T.angle(g,game.npcs[0]);game.honk();
assert.ok(game.npcs[0].flinch>0);
advance(8);game.life.brace(false);advance(85);
assert.ok(Math.abs(span()-closed)<.05);
assert.ok(!game.npcs[0].flinch);
console.log('OK threat, flinch, release. Wing span',closed.toFixed(2),'=>',wide.toFixed(2));
Object.assign(g,{x:4.9,z:6,yaw:Math.PI/2,stride:0});
game.walk(1,0);
let planted,slip=0,contact=0;
for(let i=0;i<78;i++){
  frame();
  const p=pt('FootL',0,-.063,0);
  if(i>18&&(g.stride/Math.PI)%2<1){
    contact++;
    assert.ok(Math.abs(p.y)<.005,'sole height '+p.y);
    if(planted)slip=Math.max(slip,p.distanceTo(planted));
    planted=p;
  }else planted=null;
}
assert.ok(contact>16&&slip<.01,'support slip '+slip);
game.walk(0,0);advance(40);
Object.assign(g,{x:-4,z:22});
game.life.brace(true);advance(27);
assert.ok(game.life.dive>0&&!game.life.braced);
assert.ok(pt('Head').y<-.26);
Object.assign(g,{x:8,z:4});advance(70);
assert.equal(game.life.dive,0);
game.life.brace(true);advance(222);
const series=trace.slice(-180).map(line=>+line.split(',')[3]);
const mid=(Math.max(...series)+Math.min(...series))/2;
const peaks=series.filter((y,i)=>i&&y>mid&&series[i-1]<=mid);
assert.ok(peaks.length>=2&&peaks.length<=4&&Math.min(...series)>.4,'steady display');
console.log('OK wingtip height',Math.min(...series),Math.max(...series),'upstrokes in 3s',peaks.length);
game.life.brace(false);advance(85);
assert.ok(Math.abs(span()-closed)<.05);
if(process.argv[2])fs.writeFileSync(process.argv[2],trace.join('\n')+'\n');
console.log('OK support samples',contact,'max slide per frame (m)',slip.toFixed(5),'dive and surface');


// Stable walk with a waypoint every 11 cm, followed by a stop. Sample real
// GLB joints, not the nominal rotation curves. The ducks are roaming on the lake.
globalThis.THREE=G;
for(const f of ['meadow','brook','village-view'])require(path.join(folder,f+'.js'));
{
  const s=T.newGame(),bird=s.goose;
  Object.assign(bird,{x:4.9,z:6,yaw:Math.PI/2});
  const poseBird=T.gander(s,hero,part,()=>{}),camera=T.cameraFollow();
  const duck=s.life.animals.find(a=>a.key==='Duck');
  const rows=['time_s,head_side_m,body_y_m,sole_y_m,duck_speed_m_s,duck_yaw_rad,duck_pan_rad,follow_offset_m'];
  const sides=[];
  let pan=0,speed=0,flips=0;
  camera(bird,0,true,false);
  for(let i=1;i<=720;i++){
    if(i===1)bird.route=Array.from({length:68},(_,j)=>T.pos(4.9+(j+1)*.11,6));
    s.tick(dt);poseBird(s.time,dt,false);
    const aim=camera(bird,dt,true,false),side=bird.z-pt('Head').z;
    const p=T.duckPose(duck,s.time);
    if(i>=22&&i<=104){
      assert.ok(Math.abs(bird.speed-4.12)<1e-5,'slowdown at waypoint');
      assert.equal(aim.run,0);
      sides.push(side);
    }
    if(i>60){
      assert.ok(Math.abs(p.pan-pan)<.025,'duck head flicker');
      assert.ok(Math.abs(duck.speed-speed)<.07,'duck stop/start jitter');
      flips+=Number((speed>.12)!==(duck.speed>.12));
    }
    pan=p.pan;speed=duck.speed;
    rows.push([s.time,side,pt('Body').y,pt('FootL',0,-.063).y,speed,duck.yaw,pan,aim.x-bird.x].map(x=>x.toFixed(6)).join(','));
  }
  const swing=Math.max(...sides)-Math.min(...sides);
  assert.ok(swing>.035&&swing<.14,'head sway '+swing);
  assert.ok(flips<12,'speed toggled '+flips+' times');
  if(process.argv[3])fs.writeFileSync(process.argv[3],rows.join('\n')+'\n');
  console.log('OK walk and glide, head travel (m)',swing.toFixed(4),'duck speed crossings',flips);
}
// The gust lasts longer than the initial button press. Measure the actual
// deformed primary feathers and root trajectory, including touchdown.
{
  const bird=T.newGame(),c=bird.cave,site=c.sites[2],g=bird.goose;
  const rig=hierarchy(names.get('GooseRoot')),joint=k=>rig.getObjectByName('Goose'+k);
  const act=T.gander(bird,rig,joint,()=>{});
  Object.assign(g,{x:site.x,z:site.z});c.act(site);
  const draft=c.actions().find(p=>p.id==='glide');
  Object.assign(g,{x:draft.x,z:draft.z});c.state.up=true;
  c.act(draft);
  const rows=['time_s,body_y_m,wing_span_m,flight'];
  let prev=1,maxY=0;
  for(let i=0;i<180;i++){
    bird.tick(1/60);act(c.clock,1/60,false);
    const y=rig.position.y,w=span(joint);
    assert.ok(Math.abs(y-prev)<.18,'gust trajectory step');
    if(c.clock>.94&&c.clock<1.56)assert.ok(w>closed*1.8,'early wing fold');
    prev=y;maxY=Math.max(y,maxY);
    rows.push([c.clock,y,w,+!!c.travel].map(x=>x.toFixed(5)).join(','));
  }
  assert.ok(maxY>c.nodes.F.h&&c.room().id==='F');
  assert.ok(Math.abs(span(joint)-closed)<.05&&Math.abs(prev-c.nodes.F.h)<.02);
  if(process.argv[4])fs.writeFileSync(process.argv[4],rows.join('\n')+'\n');
  console.log('OK gust, extended wings through descent and landing',maxY.toFixed(2));
}
// Show a trophy without drifting the steering root, then completely fold up.
{
  const bird=T.newGame(),rig=hierarchy(names.get('GooseRoot'));
  const joint=k=>rig.getObjectByName('Goose'+k),poseBird=T.gander(bird,rig,joint,()=>{});
  const g=bird.goose,base=[g.x,g.z,g.yaw],dt=1/90;
  const rows=['time_s,root_x_m,root_z_m,neck_yaw_rad,head_yaw_rad,body_y_m,wing_span_m'];
  const catchOfDay={cm:77,species:3};
  g.minnow=catchOfDay;bird.feedback.landFish(catchOfDay);
  let wide=0,low=Infinity,lift=-Infinity;
  for(let i=1;i<=360;i++){
    bird.feedback.tick(dt,null,false);poseBird(i*dt,dt,true);
    const w=span(joint),body=joint('Body').position.y;
    wide=Math.max(wide,w);low=Math.min(low,body);lift=Math.max(lift,body);
    const row=[i*dt,rig.position.x,rig.position.z,joint('Neck').rotation.y,joint('Head').rotation.y,body,w];
    assert(row.every(Number.isFinite));assert.deepEqual([rig.position.x,rig.position.z,rig.rotation.y],base);
    rows.push(row.map(v=>v.toFixed(5)).join(','));
  }
  assert(wide>closed*1.8&&lift-low>.13&&Math.abs(span(joint)-closed)<.05);
  if(process.argv[5])fs.writeFileSync(process.argv[5],rows.join('\n')+'\n');
}
// Measure the bill and foot contacts on the actual exported rig.
{
  const s=T.newGame(),rig=hierarchy(names.get('GooseRoot')),joint=k=>rig.getObjectByName('Goose'+k);
  const pose=T.gander(s,rig,joint,()=>{}),a=s.body;
  const rows=['time_s,body_y_m,roll_rad,neck_pitch_rad,bill_y_m,foot_y_m,wing_span_m'];
  const height=(k,x,y,z)=>joint(k).localToWorld(new G.Vector3(x,y,z)).y-rig.position.y;
  let roll=0,dip=10,neck=0;
  for(let i=0;i<440;i++){
    if(i===15)a.press('quiet');
    if(i===165)a.release('quiet');
    if(i===205)a.stretch();
    if(i===265)a.groom();
    if(i===355){a.water=1;a.shakeOff();}
    s.tick(1/60);pose(s.time,1/60,false);
    const row=[s.time,joint('Body').position.y,joint('Body').rotation.z,joint('Neck').rotation.x,
      height('Head',0,-.06,.47),height('FootL',0,-.063,0),span(joint)];
    assert(row.every(Number.isFinite));assert(row[4]>-.015,'bill below ground '+i);
    if(i<180){roll=Math.max(roll,row[2]);dip=Math.min(dip,row[1]);}
    if(i>=205&&i<250)neck=Math.max(neck,joint('Neck').scale.y);
    rows.push(row.map(v=>v.toFixed(5)).join(','));
  }
  assert(roll>1.14&&dip<.46&&neck>1.38);
  if(process.env.HONK_MOTION_CSV)fs.writeFileSync(process.env.HONK_MOTION_CSV,rows.join('\n')+'\n');
  console.log('OK prone, feint, reach, preen and shake with grounded bill');
}
// Frame timing must not move the camera relative to a constant-speed subject.
for(const narrow of [false,true]){
  const offsets=[];
  for(const rates of [[60],[30],[144],[24,90,50,60]]){
    const camera=T.cameraFollow(),bird={x:0,z:0};
    camera(bird,0,narrow,false);
    let time=0;
    for(let i=0;time<4;i++){
      const dt=1/rates[i%rates.length];
      time+=dt;bird.z+=4.12*dt;
      const aim=camera(bird,dt,narrow,false);
      if(time>2)offsets.push(aim.z-bird.z);
    }
  }
  assert.ok(Math.max(...offsets)-Math.min(...offsets)<.0001);
}
// Verify that even an old save only feeds small, smoothly wrapping offsets
// into the texture sampler. Repeat wrapping is periodic at every integer.
{
  const scene=new G.Scene(),draw=T.brook(scene,game,true),shader={uniforms:{},vertexShader:'',fragmentShader:''};
  scene.getObjectByName('Creek surface').material.onBeforeCompile(shader);
  for(const time of [0,342,1432,16205,99999999]){
    const phase=t=>{
      draw(g,t,22);
      return ['waves','ripples','glints'].flatMap(key=>shader.uniforms[key].value.toArray());
    };
    const start=phase(time),end=phase(time+dt);
    for(let i=0;i<start.length;i++){
      const step=end[i]-start[i];
      assert.ok(Math.abs(start[i])<1&&Math.abs(step-Math.round(step))<.001);
    }
  }
}
console.log('OK camera cadence and water offsets across save ages');
