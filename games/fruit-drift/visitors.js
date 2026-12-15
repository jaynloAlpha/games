(function (root) {
 'use strict';
 var T=root.THREE,V=root.FruitDriftVoyage;
 function sat(x) {return Math.max(0,Math.min(1,x));}
 function ease(x) {var u=sat(x);return u*u*(3-2*u);}
 function create(scene,kit,library,water) {
  var source=library.scene;
  function part(id,parent,x,y,z) {
   var node=source.getObjectByName(id).clone(false);
   node.position.set(x,y,z);
   parent.add(node);
   return node;
  }
  function swimmer(duck) {
   var group=new T.Group();
   scene.add(group);
   var name=duck?'Duck':'Otter';
   var body=part(name+'Body',group,0,0,0);
   var head=part(name+'Head',body,0,.27,.22);
   var paws=[],tail;
   if (!duck) {
    [-1,1].forEach(function (s) {
     var arm=part('OtterPaw',body,s*.235,.1,.15);
     arm.scale.x=s;
     paws.push(arm);
    });
    tail=part('OtterTail',body,0,.025,-.43);
   }
   return {group:group,body:body,head:head,paws:paws,tail:tail};
  }
  var ducks=[swimmer(true),swimmer(true),swimmer(true)], otter=swimmer(false);
  var fish=Array.from({length:6},function () {
   var f=kit.object('Minnow');
   scene.add(f);
   return f;
  });
  // One translucent ribbon in the mist. Both feet meet the water.
  var bow=new T.Mesh(new T.RingGeometry(6.1,7.35,80,1,0,Math.PI),
   new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{strength:{value:0}},
    vertexShader:'varying float band; void main(){band=(length(position.xy)-6.1)/1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float strength; varying float band; void main(){vec3 color=.58+.42*cos(6.283*(.77*(1.-band)+vec3(0.,-.33,-.67))); gl_FragColor=vec4(color,strength*smoothstep(0.,.22,band)*smoothstep(0.,.24,1.-band));}'
   }));
  scene.add(bow);
  // Pool the wet footprints, jump splashes and raindrops. No per-frame geometry.
  var matrix=new T.Object3D();
  function pool(geo,n) {
   var mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xe6ffff,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide}),n);
   mesh.frustumCulled=false;
   mesh.layers.set(1);
   scene.add(mesh);
   return mesh;
  }
  var rings=pool(new T.RingGeometry(.91,1,24),120);
  var rain=pool(new T.PlaneGeometry(.018,.38),108);
  function footprint(x,z,r,s) {
   matrix.rotation.set(-Math.PI/2,0,0);
   matrix.position.set(x,water.heightAt(x,z)+.036,z);
   matrix.scale.set(r,r*s,1);
   matrix.updateMatrix();
   rings.setMatrixAt(rings.count++,matrix.matrix);
  }
  function animate(a,e,i,xBoat) {
   var fast=!!a.tail,side=e.side;
   var p=e.p,t=e.age,beat=t*(fast?11:8.6)-i*2.25;
   var join=ease(p*4-i*.18),exit=ease((p-.75)*4);
   var z=fast ? -Math.max(-.58,Math.min(9,e.lead)) : -7+join*(4.92+i*1.01);
   z+=exit*3;
   var offset=fast ? 2.79 : 2.37+i*.21;
   // Stay clear of both oars, even when steering abruptly into the convoy.
   var lane=e.follower*5.3+side*(offset+.17*Math.sin(beat*.41));
   var x=side*Math.min(5.46,Math.max(side*lane,side*xBoat+offset));
   x+=(side*5.52-x)*Math.max(1-join,exit);
   x+=(V.center(runDistance-z)-V.center(runDistance))*ease(-z/5);
   // When the boat hugs their bank, let the animals swim ahead of its oars.
   z-=ease((side*xBoat-2.55)/1.45)*2.4;
   var bob=Math.sin(beat)*.026;
   a.group.position.set(x,water.heightAt(x,z)+bob-.76*(1-ease(p*13)+ease((p-.91)*12)),z);
   a.group.rotation.y=Math.PI+side*((1-join)*1.31-exit*1.22)+.09*Math.sin(beat*.52);
   a.group.scale.setScalar(fast ? 1.23 : 1.02-i*.09);
   a.body.rotation.set(.053*Math.cos(beat),.046*Math.cos(beat*.5),.071*Math.sin(beat*.5));
   // Look back towards the paddler, with a delayed nod as each duck turns.
   var look=ease((p-.16-i*.037)*6)*(1-ease((p-.62)*7));
   a.head.rotation.set(-.07+.094*Math.sin(beat-.96),side*look*(fast?1.96:1.55),-.16*side*look);
   if (fast) {
    a.tail.rotation.set(.16*Math.sin(beat-1),.52*Math.cos(beat*.5-.7),0);
    a.paws.forEach(function (arm,j) {
     var phase=beat+j*Math.PI;
     arm.rotation.set(.26*Math.cos(phase),(j?1:-1)*(.1+.89*Math.sin(phase)),.4*Math.cos(phase));
    });
   }
   if (p>.08 && p<.93) {
    footprint(x,z+.09,.36,.99);
    footprint(x,z+.59,.39+.054*Math.cos(beat),.63);
   }
  }
  var runDistance;
  return function (run,view,xBoat) {
   var e=!view.intro && !view.reduced && run.visit;
   var kind=e && e.kind;
   runDistance=run.distance;
   rings.count=rain.count=0;
   otter.group.visible=kind==='otter';
   if (otter.group.visible) animate(otter,e,0,xBoat);
   ducks.forEach(function (duck,i) {
    duck.group.visible=kind==='ducks';
    if (duck.group.visible) animate(duck,e,i,xBoat);
   });
   fish.forEach(function (f,i) {
    f.visible=false;
    if (kind!=='fish') return;
    var u=(e.p-.06-i*.125)/.26;
    if (u<0 || u>1.18) return;
    var s=i%2?1:-1;
    var x=s*(4.5-u*3.85);
    var z=-6.8+u*3.5-i%3;
    f.visible=u<1;
    f.position.set(x,water.heightAt(x,z)+5.7*u*(1-u)-.19,z);
    f.rotation.set(Math.atan(1.1*(1-2*u)),s*2.31+.12*Math.sin(u*13),.17*s,'YXZ');
    f.scale.setScalar(1.37);
    if (u<.23 || u>.92) footprint(x,z,.18+(u<.23?u:u-.92)*2,1);
   });
   bow.visible=kind==='rainbow';
   if (bow.visible) {
    var at=run.course.base+224;
    bow.position.set(V.center(at)-V.center(run.distance),-.25,run.distance-at);
    bow.material.uniforms.strength.value=.48*ease(e.p*5)*(1-ease((e.p-.62)*4));
   }
   if (kind==='rain') {
    var strength=ease(e.p*6)*(1-ease((e.p-.8)*5));
    for (var i=0;i<108;i++) {
     var q=(e.age*1.84+i*.618)%1;
     var z=3-((i*1.371+35-run.distance%17)%17);
     var x=(i*5.19%11)-5.5+V.center(run.distance-z)-V.center(run.distance);
     if (q<.68) {
      matrix.rotation.set(0,0,-.14);
      matrix.position.set(x+.82*(.68-q),6*(.68-q),z);
      matrix.scale.setScalar(strength);
      matrix.updateMatrix();
      rain.setMatrixAt(rain.count++,matrix.matrix);
     } else footprint(x,z,strength*(q-.68)*.8,1);
    }
   }
   rings.visible=rings.count>0;
   rain.visible=rain.count>0;
   if (rings.visible) rings.instanceMatrix.needsUpdate=true;
   if (rain.visible) rain.instanceMatrix.needsUpdate=true;
  };
 }
 // Canvas devices use transparent Blender renders of the same three animals.
 function canvas(run,ctx,art,project,sprite) {
  var e=run.visit;
  if (!e || e.kind==='apples') return;
  var p=e.p,t=e.age,fade=ease(p*8)*ease((1-p)*8);
  var i,q,x,y,a,b;
  ctx.save();
  ctx.globalAlpha=fade;
  if (e.kind==='rainbow') {
   var bow=project(0,224-(run.distance-run.course.base));
   var radius=548*bow.scale;
   ctx.globalAlpha=fade*.32;
   ctx.lineWidth=radius*.038;
   ['#f14929','#fa9e20','#ffe650','#68e965','#45e6fa','#6c60ee'].forEach(function (color,n) {
    ctx.beginPath();
    ctx.strokeStyle=color;
    ctx.arc(bow.x,bow.y,radius*(1-n*.036),Math.PI,2*Math.PI);
    ctx.stroke();
   });
  } else if (e.kind==='rain') {
   ctx.globalAlpha=fade*.5;
   ctx.strokeStyle='#cfedff';
   ctx.lineWidth=3;
   ctx.beginPath();
   for (i=0;i<84;i++) {
    a=(t*1.6+i*.618)%1;
    q=project(Math.sin(i*4.62)*.93,((i*2.713+38-run.distance%19)%19)-3);
    if (a<.75) {
     y=q.y-(.75-a)*1040;
     ctx.moveTo(q.x,y);ctx.lineTo(q.x+5,y+35);
    } else {
     ctx.moveTo(q.x+64*(a-.75),q.y);
     ctx.ellipse(q.x,q.y,64*(a-.75),21*(a-.75),0,0,Math.PI*2);
    }
   }
   ctx.stroke();
  } else if (e.kind==='butterflies') {
   var tile=art.woodland.width*.5;
   for (i=0;i<16;i++) {
    a=i*7.54+t*1.49;
    x=(i%2?1:-1)*(1.1-.84*Math.sin(p*Math.PI)+Math.sin(a)*.19);
    q=project(x,2+i%6);
    b=56*q.scale;
    ctx.drawImage(art.woodland,tile,tile,tile,tile,q.x-b*.5,q.y-195+78*Math.cos(a),b*(.62+.36*Math.sin(14*a)),b);
   }
  } else if (e.kind==='fish') {
   for (i=0;i<6;i++) {
    a=(p-.06-i*.125)/.26;
    if (a<0 || a>1) continue;
    q=project((i%2?1:-1)*(.81-a*.68),6.8-a*3.5+i%3);
    sprite('visitor-minnow',q.x,q.y-480*a*(1-a),119*q.scale,119*q.scale,(i%2?-1:1)*(a-.5)*2,i%2);
    if (a<.18 || a>.85) sprite('foam',q.x,q.y,115,32);
   }
  } else {
   var fast=e.kind==='otter';
   for (i=0;i<(fast?1:3);i++) {
    x=e.side*Math.min(.92,Math.max(e.side*run.x+.48,e.side*e.follower+.54));
    q=project(x,fast?Math.max(-.6,e.lead):3-i*1.3+4*(1-ease(p*4)));
    a=t*8-i*1.4;
    b=q.scale*(fast?227:136-i*9);
    sprite('foam',q.x,q.y,b,32*q.scale);
    sprite(fast?'visitor-otter':'visitor-duck',q.x,q.y-b*.22+6*Math.sin(a),b,b,Math.sin(a)*.08,e.side>0);
   }
  }
  ctx.restore();
 }
 root.FruitDriftVisitors={create:create,canvas:canvas};
}(window));
