'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=globalThis.Trail,W=T.wild;
const close=(a,b,label)=>assert(Math.abs(a-b)<.001,label+' '+a+' / '+b);
const s=T.newGame(),g=s.goose,e=s.trip,r=e.roof;
function stand(x,z){
  e.flight=false;s.walk(0,0);r.reset();Object.assign(g,{x,z,route:[],speed:0});
  r.tick(.02);
}
function drop(x,z,y){
  stand(x,z);e.flight=true;r.y=y;e.flight=false;r.land();
  for(let i=0;i<120;i++)r.tick(.02);
}
let count=0;
for(const p of W.front.list)for(const b of p.blocks){
  const k=b.roof;if(!k)continue;
  count++;
  const x=p.x+b.u,z=p.z+b.v;
  close(T.roofs.at(x,z),p.base+k.crest+.018,p.label);
  close(W.front.roofTop(k,.5*k.w,0),k.crest-.5*k.rise,'slope');
  assert.equal(W.front.roofTop(k,k.w+.01,0),-Infinity);
  if(k.kind==='spire')assert.equal(W.front.roofTop(k,k.w,k.d),-Infinity);
}
assert(count>=28);
const village=W.front.list[10];
assert.equal(village.cabins.length,6);
for(const b of village.cabins){
  const x=village.x+b.u,z=village.z+b.v;
  drop(x,z,village.base+25);
  assert(r.on);close(r.y,village.base+b.roof.crest+.018,'treehouse');
  drop(x,z+3.68,village.base+25);
  assert(r.on);close(r.y,village.base+11.018,'boardwalk');
  assert(!r.pass(x,z+2.57),'blocked by the wall');
  stand(x,z);e.flight=true;
  for(let i=0;i<40;i++)r.tick(.02);
  assert(r.grove&&r.y>village.base+.1&&r.y<village.base+8.6);
  assert(!r.pass(village.x+Math.round(b.u/11)*11,z),'trunk');
  e.flight=false;r.land();for(let i=0;i<60;i++)r.tick(.02);
  assert(!r.on&&r.y===null);
}
const bridge=W.ways[4];
for(const dir of [-1,1]){
  const z=bridge.z-5;
  stand(bridge.x,z-dir*4);s.walk(0,dir);
  for(let i=0;i<85;i++){
    s.tick(.02);
    close(r.y??T.floor(g.x,g.z),T.land(g.x,g.z),'ravine walk');
  }
  assert((g.z-z)*dir>2.2);
  stand(bridge.x,z+dir*.91);e.flight=true;r.y=bridge.base+1.1;
  const before=g.z;
  e.skill(false);assert(!e.flight&&r.under);close(g.z,before,'no side shift');
  for(let i=0;i<45;i++)r.tick(.02);
  close(r.y,bridge.base,'below bridge');
  drop(bridge.x,z,bridge.base+12);
  assert(!r.under);close(r.y??T.floor(g.x,g.z),bridge.base+3.72,'above bridge');
}
const bay=W.ways[8];
for(const q of bay.decks){
  const x=bay.x+q.u,z=bay.z+q.v;
  assert(!T.wet(x,z));close(T.floor(x,z),bay.base+(q.d<1?.089:0),'pier');
}
assert(T.wet(bay.x,bay.z-5.39));
for(const q of bay.houses)assert(T.floor(q.x,q.z)-T.land(q.x,q.z)>2,'bed below stilt house');
for(const b of T.roofs.buildings){
  const level=T.floor(b.base.x,b.base.z),tower=b.model.startsWith('Watch');
  for(const i of [-1,0,1])for(const j of [-1,0,1]){
    const u=i*(tower?1.54:2.51)*b.size,v=j*(tower?1.54:2.12)*b.size;
    const ground=T.floor(b.x+u*b.c+v*b.s,b.z+v*b.c-u*b.s);
    assert(Math.abs(level-ground)<.15,b.model+' at '+b.x+','+b.z);
  }
}
const frame=W.ways[13];
for(const [u,y,v,w,h,d] of frame.beams){
  close(T.roofs.at(frame.x+u,frame.z+v+(d>1?1:0)),frame.base+y+h*.5+.018,'beam');
}
const G=globalThis.THREE=require('../../games/honk-trail/vendor/three-0.149.0.min.js');
require('../../games/honk-trail/survey.js');
for(const mobile of [false,true]){
  const scene=new G.Scene(),root=new G.Group();scene.add(root);
  root.position.set(322,12,-781);
  const arch=new G.Group();root.add(arch);arch.rotation.y=.23;
  const mat=new G.MeshLambertMaterial();
  for(const [x,y,w,h] of [[-2,2,1,4],[2,2,1,4],[0,4,5,1]]){
    const m=new G.Mesh(new G.BoxGeometry(w,h,1,10,10,4),mat);
    arch.add(m);m.position.set(x,y,0);
  }
  const show=T.survey.tiers(scene,root,mobile,'test');
  let last=Infinity;
  for(const [d,k] of [[12,'near'],[67,'middle'],[159,'far']]){
    show(d);scene.updateMatrixWorld();
    const m=scene.getObjectByName('test-'+k);assert(m.visible);
    assert.equal(scene.children.filter(q=>q.visible).length,1);
    const ray=new G.Raycaster();
    ray.layers.enableAll();
    const hit=(x,y)=>{
      ray.set(new G.Vector3(322+x,12+y,-773),new G.Vector3(0,0,-1));
      return ray.intersectObject(m,true).length;
    };
    assert(!hit(0,2)&&hit(0,4)&&hit(-2,2)&&hit(2,2),'arch '+k);
    let n=0;m.traverse(o=>{if(o.isMesh)n+=o.geometry.index.count;});
    assert(n>0&&n<last);last=n;
  }
  for(const d of (mobile?[37,87]:[51,110])){
    show(d);assert.equal(scene.children.filter(q=>q.visible).length,2);
  }
  show(Infinity);assert(!scene.children.some(q=>q.visible));
}
console.log('OK',count,'roof profiles,',T.roofs.buildings.length,'building footprints, upper and lower routes, 3 viewing ranges');
