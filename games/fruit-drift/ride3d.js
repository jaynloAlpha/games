(function(root){
 'use strict';
 var T=root.THREE, V=root.FruitDriftVoyage;
 if (!T || !V) return;
 var center=V.center;
 var plant={banana:['BananaPlant',3.13,2.22],coconut:['CoconutPalm',3.15,3.89],
  grape:['VineArbor',3.12,1.82],strawberry:['BerryBox',5.86,1.19]};
 function create(scene,kit,library) {
  var props={};
  ['Floe','BananaPlant','CoconutPalm','VineArbor','BerryBox'].forEach(function(name){
   var m=library.scene.getObjectByName(name);
   m.material=m.material.clone();
   m.material.side=T.DoubleSide;
   root.FruitDriftIllustration.shade(m.material,.81,.67,.56,name==='Floe'?'reef':'paint');
   m.castShadow=m.receiveShadow=true;
   props[name]=m;
  });
  function pickup(t) {
   if(t.type==='ice') return {group:props.Floe.clone(false)};
   var site=!t.loose && !t.lesson && plant[t.model];
   if(!site && !t.loose) return null;
   var group=new T.Group(), pick=kit.object(t.model);
   if(site) {
    var branch=props[site[0]].clone(false);
    branch.scale.x=t.bank;
    group.add(branch);
    pick.position.set(site[1]*t.bank,site[2],0);
   }
   pick.scale.setScalar(.88);
   group.add(pick);
   return {group:group,pick:pick,site:site};
  }

  // Split the bank into rock and foliage batches. Each piece tracks the
  // centreline at its own station so the island follows the entire S bend.
  var island=new T.Group(), part=new T.Object3D(), pieces=[];
  function batch(name,count,step,first,height,w,h,length) {
   var m=kit.object(name);
   var mesh=new T.InstancedMesh(m.userData.distant||m.geometry,m.material,count);
   mesh.frustumCulled=false;
   mesh.castShadow=mesh.receiveShadow=true;
   island.add(mesh);
   pieces.push({mesh:mesh,step:step,first:first,height:height,w:w,h:h,length:length});
  }
  batch('BankSlate',17,2,128,.03,1.07,.96,2.28);
  batch('BankThicket',7,4.09,132,.31,.78,.78,1.37);
  batch('BankFern',8,3.84,130,.39,.93,1.03,.85);
  batch('BankBlooms',6,4.71,132,.56,.96,1.22,.95);
  scene.add(island);

  var fire=new T.BufferAttribute(new Float32Array(90*3),3);
  var dots=new T.Points(new T.BufferGeometry().setAttribute('position',fire),
   new T.PointsMaterial({color:0xfff47a,size:.128,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  dots.frustumCulled=false;
  dots.layers.set(1);
  scene.add(dots);

  // A ring of short-lived gold glints follows the actual basket socket.
  var flecks=new T.InstancedMesh(new T.OctahedronGeometry(.052),
   new T.MeshBasicMaterial({color:0xffda52,toneMapped:false}),16);
  flecks.frustumCulled=false;
  flecks.layers.set(1);
  scene.add(flecks);
  function update(run,view,basket) {
   var progress=1-view.basket/.29;
   flecks.visible=!view.reduced && view.basket>0 && run.chain>=3;
   if (flecks.visible) {
    flecks.count=run.surf ? 16 : run.chain>=5 ? 11 : 6;
    for(var j=0;j<flecks.count;j++) {
     var angle=j*2.4+progress*.61, r=.17+.62*progress;
     part.position.set(Math.cos(angle)*r,.14+Math.sin(Math.PI*progress)*(.33+.28*Math.cos(j)),r*Math.sin(angle));
     part.position.add(basket);
     part.rotation.set(.33,angle,angle);
     part.scale.set(1,2,1).multiplyScalar(1-progress);
     part.updateMatrix();
     flecks.setMatrixAt(j,part.matrix);
    }
    flecks.instanceMatrix.needsUpdate=true;
    part.rotation.set(0,0,0);
   }
   var d=run.distance, local=d%V.lap, base=d-local, origin=center(d);
   island.visible=local>65 && local<174;
   if(island.visible) pieces.forEach(function(b) {
    for(var i=0;i<b.mesh.count;i++) {
     var s=b.first+i*b.step;
     var edge=.27+.73*V.island(s);
     var jitter=Math.cos(s*4.28);
     part.position.set(center(base+s)-origin+.22*jitter,b.height*edge,local-s);
     part.scale.set(b.w*edge*(1+.16*jitter),b.h*edge*(1+.31*Math.sin(s)),b.length);
     part.rotation.y=-Math.atan(V.slope(base+s))+.23*jitter;
     part.updateMatrix();
     b.mesh.setMatrixAt(i,part.matrix);
    }
    b.mesh.instanceMatrix.needsUpdate=true;
   });
   dots.visible=local>365 && local<492;
   if(dots.visible) {
    var t=view.reduced ? 0 : view.time;
    for(var k=0;k<fire.count;k++) {
     var p=411+k*.78;
     fire.setXYZ(k,center(base+p)-origin+5.3*V.firefly(p)+.53*Math.sin(k*8+t*1.5),
      .4+.27*Math.sin(k*5.17+t*3),local-p);
    }
    fire.needsUpdate=true;
   }
  }
  return {update:update,pickup:pickup};
 }
 root.FruitDriftRide={create:create};
}(window));
