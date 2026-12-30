'use strict';
const assert=require('node:assert/strict');
const root='../../games/honk-trail/';
const G=globalThis.THREE=require(root+'vendor/three-0.149.0.min.js');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads',
  'expedition','beak','roofs','caves','ecology','simulation','district-view','landscape-view',
  'grove-view','tower-view','heritage-view','craft-view','monument-view','wonder-view'])require(root+name+'.js');
const T=globalThis.Trail,W=T.wild;
function same(a,b,label){assert(Math.abs(a-b)<.001,label+' '+a+' / '+b);}
const kit={
  groundAt:T.land,
  node(parent,x=0,y=0,z=0){
    const o=new G.Group();o.position.set(x,y,z);parent.add(o);return o;
  },
  mesh(parent,geometry,color,x,y,z,w,h,d){
    assert.equal(typeof color,'number');
    const m=new G.Mesh(geometry,new G.MeshLambertMaterial({color}));
    m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  },
  cord(parent,a,b,r,c){
    const start=new G.Vector3(...a),end=new G.Vector3(...b),v=end.clone().sub(start);
    const mid=start.lerp(end,.5);
    const m=kit.mesh(parent,new G.CylinderGeometry(1,1,1,6),c,mid.x,mid.y,mid.z,r,v.length(),r);
    m.quaternion.setFromUnitVectors(new G.Vector3(0,1,0),v.normalize());return m;
  }
};
const counts=[];
for(const mobile of [false,true]){
  const scene=new G.Scene(),s=T.newGame(),view=T.wonderView(scene,kit,s,mobile);
  for(const j of [0,4,10]){
    const p=W.front.list[j],w=s.wonders;
    Object.assign(s.goose,{x:p.x,z:p.z+13});
    w.active=p;
    for(const t of [0,.7,1.6,2.5,3]){
      w.stage[j]=t===0?0:2;w.age=t;view(s.goose,t);
      const a=T.smooth(0,2.5,t);
      if(j===4||j===10){
        const cable=scene.getObjectByName(j===4?'bell-cable':'basket-cable');
        assert(cable&&cable.parent.parent===scene);
        same(cable.position.y+cable.scale.y/2,j===4?4.74:12.61,'beam');
        const handle=j===4?-1.74+a*4.36+1.66*Math.cos(.26*Math.sin(t*2)):
          .16+a*(9.76+.14*Math.sin(t))+2.5;
        same(cable.position.y-cable.scale.y/2,handle,'hook');
        assert(cable.scale.y>0&&cable.scale.x===cable.scale.z);
      }
    }
    if(j===4)continue;
    const crowns=scene.getObjectByName('grove-crowns');
    assert(crowns);
    const {geometry:g}=crowns,{position,flutter,bough}=g.attributes;
    assert.equal(position.count,flutter.count);
    assert.equal(position.count,bough.count);
    assert(flutter.array.some(n=>n===1)&&flutter.array.some(n=>n===0));
    for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite));
    assert(g.index.array.every(i=>i<position.count));
    assert(g.index.count/3<(mobile?29000:43000));
    counts.push(g.index.count/3);
    let released=false;
    g.addEventListener('dispose',()=>released=true);
    view({x:0,z:0},3);
    assert(released);
  }
}
for(let i=0;i<2;i++)assert(counts[i+2]<counts[i]);
// The raised terrain leaves the arrival, stairs, water controls and centre
// line of the rib flight trial clear. Always test both banks of the pool.
for(const p of W.front.list){
  const height=(x,z)=>W.monuments.court(p,x,z)-p.base;
  same(height(0,16),0,p.label+' landing');
  if(p.water){
    assert(height(0,0)<-1.9);
    for(const sign of [-1,1])assert(height(sign*25,0)>-.2);
  }
  if(p.j===6)for(let v=-16;v<=18;v++)
    for(let u=-5;u<=5;u++)same(height(u,v),0,'rib passage');
  for(const shaft of p.hall.shafts){
    if(!p.hall.banks.length)continue;
    assert(height(shaft.u,shaft.v)<=.001);
  }
}
console.log('OK terrain, animated tethers and canopy meshes (desktop & mobile triangles)',counts);
