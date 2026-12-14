(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;

 // One instanced draw for the glinting tips of a splash. Each drop starts at
 // the blade/hull in river space, then retains some of its forward momentum.
 function droplets(scene,water) {
  var count=root.matchMedia('(pointer: coarse)').matches ? 36 : 84;
  var drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
   new T.MeshBasicMaterial({color:0xe2fcff}),count*2);
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  drops.frustumCulled=false;
  drops.layers.set(1);
  drops.count=0;
  scene.add(drops);
  var ring=Array.from({length:count},function () {return {alive:false};});
  var cursor=0, pose=new T.Object3D();
  function burst(x,z,side,time,speed,force) {
   var n=Math.round(force*(count>40 ? 14 : 8));
   for (var i=0;i<n;i++) {
    var d=ring[cursor++%count];
    var angle=cursor*2.39996, r=.5+.5*Math.cos(angle*3.7);
    d.x=x+side*.15*r; d.z=z+.17*Math.cos(angle); d.born=time; d.alive=true;
    d.vx=side*(1.45+Math.cos(angle)*1.39)*force;
    d.vy=(1.12+2.29*r)*force;
    d.vz=Math.sin(angle)*1.68-speed*(.49+.31*r);
    d.size=(.014+.021*(.5+.5*Math.sin(angle*2.31)))*Math.sqrt(force);
   }
  }
  function move(t,channel,distance,clear) {
   var visible=0;
   for (var i=0;i<count;i++) {
    var d=ring[i];
    if (!d.alive) continue;
    var age=t-d.born;
    var x=d.x-channel+age*d.vx, z=d.z+distance+age*d.vz;
    var y=.075+age*(d.vy-6.3*age);
    if (clear || y<water.heightAt(x,z)) {d.alive=false;continue;}
    // The short water fingers break into free droplets as they rise.
    if (age<.21) {
     var width=d.size*(2.55-age*10);
     var extent=(1-age/.21)*.5;
     pose.position.set(x-age*d.vx*extent,y*(1-extent),z);
     pose.scale.set(width,Math.hypot(age*d.vx,y)*extent,width);
     pose.rotation.z=-Math.atan2(age*d.vx,y);
     pose.updateMatrix();
     drops.setMatrixAt(visible++,pose.matrix);
    }
    var speed=d.vy-12.6*age;
    pose.position.set(x,y,z);
    pose.scale.set(d.size,d.size*(1+.23*Math.abs(speed)),d.size);
    pose.rotation.z=-Math.atan2(d.vx,speed);
    pose.updateMatrix();
    drops.setMatrixAt(visible++,pose.matrix);
   }
   drops.count=visible;
   drops.instanceMatrix.needsUpdate=visible>0;
  }
  return {burst:burst,move:move};
 }

 function effects(manager,scene,water,onPaddle) {
  var loader = new T.TextureLoader(manager);
  function image(file) {
   var map = loader.load('art/' + file + '.png');
   map.encoding = T.sRGBEncoding;
   return map;
  }
  var maps = { foam:image('curl-foam'),bubbles:image('bubbles') };
  var board = new T.PlaneGeometry(1,1);
  var holder = new T.Group();
  scene.add(holder);
  var pool = [];
  var active = [];
  var waves=water.waves;
  var drops=droplets(scene,water);
  var blades = [-1,-1];
  var time = 0;
  var distance = -1;
  var impact = 0;
  var landing = 0;
  var point = new T.Vector3();

  function particle(kind) {
   var material = new T.MeshBasicMaterial({
    map:maps[kind],transparent:true,depthWrite:false,side:T.DoubleSide,fog:true
   });
   var mesh = new T.Mesh(board,material);
   mesh.frustumCulled = false;
   mesh.renderOrder = 2;
   holder.add(mesh);
   return {mesh:mesh};
  }

  function warm(stage) {
   Object.keys(maps).forEach(function (kind) {
    var item = particle(kind);
    pool.push(item);
    stage.add(item.mesh);
   });
   return function () {
    pool.forEach(function (item) {
     item.mesh.visible = false;
     holder.add(item.mesh);
    });
   };
  }

  function emit(kind,x,z,s,t,travel) {
   var item = pool.pop() || particle(kind);
   item.kind = kind;
   item.x = x;
   item.z = z;
   item.scale = s;
   item.turn = t;
   item.born = time;
   item.travel = travel;
   item.mesh.material.map = maps[kind];
   item.mesh.visible = true;
   active.push(item);
  }

  function release(item) {
   item.mesh.visible = false;
   pool.push(item);
  }

  function update(run, view, center, craft) {
   var reset=time>view.time || distance>run.distance;
   if (reset) {
    active.forEach(release);
    active.length = 0;
    blades[0] = blades[1] = -1;
    impact = 0;
    landing = 0;
   }
   time = view.time;
   distance = run.distance;
   var channel = center(distance);
   var boatX = craft.group.position.x;
   craft.group.updateMatrixWorld(true);
   craft.blades.forEach(function (blade,index) {
    blade.getWorldPosition(point);
    var clearance = point.y-water.heightAt(point.x,point.z);
    var probe=waves.probes[index];
    probe.x=point.x;
    probe.z=point.z;
    probe.depth=-clearance;
    if (view.playing && !run.ended && run.speed > 1 && clearance <= 0 && blades[index] > 0) {
     var turn = index===0 ? -.31 : .31;
     emit('foam',point.x+channel,point.z,view.reduced ? .72 : 1.17,turn,distance);
     if (!view.reduced) drops.burst(point.x+channel,point.z-distance,index ? 1 : -1,time,run.speed,.74);
     if (onPaddle && run.stun <= 0) onPaddle();
    }
    if (view.playing && !view.reduced && run.speed>1 && run.lift<.05 && clearance>0 && blades[index]<=0 && blades[index]!==-1) {
     drops.burst(point.x+channel,point.z-distance,index ? 1 : -1,time,run.speed,.42);
    }
    blades[index] = clearance;
   });
   if (view.hit > impact + .18) {
    if (!view.reduced) for (var side=-1;side<=1;side+=2) {
     drops.burst(boatX+channel+side*.54,-.87-distance,side,time,run.speed,side===run.hitSide ? .69 : 1.25);
    }
    emit('bubbles',boatX+channel,-.93,2.34,.26,distance);
   }
   if (view.land>landing+.18) {
    if (!view.reduced) for (var s=-1;s<=1;s+=2) {
     drops.burst(boatX+channel+s*.58,.16-distance,s,time,run.speed,1.42);
    }
    emit('foam',boatX+channel,.32,1.84,.11,distance);
   }
   waves.update(run,view,channel,craft,view.land>landing+.18,view.hit>impact+.18,
    water.uniforms.contacts.value,water.uniforms.contactPose.value);
   drops.move(time,channel,distance,reset || view.reduced);
   impact = view.hit;
   landing = view.land || 0;
   active = active.filter(function (item) {
    var p = (time-item.born)/.86;
    if (p>=1) {
     release(item);
     return false;
    }
    var mesh = item.mesh;
    var size = item.scale*(.65+1.14*p);
    var worldZ = item.z + distance-item.travel - (time-item.born)*2.65;
    var height = water.heightAt(item.x-channel,worldZ)+.062;
    mesh.position.set(item.x-channel,height,worldZ);
    mesh.scale.set(size,size*.58,1);
    mesh.rotation.set(-Math.PI/2,0,item.turn);
    mesh.material.opacity = Math.min(1,p*13+.18)*Math.pow(1-p,1.36);
    return true;
   });
  }
  return {update:update,warm:warm};
 }

 root.FruitDriftWaterEffects = effects;
}(window));
