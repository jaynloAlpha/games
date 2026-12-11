(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;

 function effects(manager,scene,water,onPaddle) {
  var loader = new T.TextureLoader(manager);
  function image(file) {
   var map = loader.load('art/' + file + '.png');
   map.encoding = T.sRGBEncoding;
   return map;
  }
  var maps = { spray:image('paddle-splash'),foam:image('curl-foam'),bubbles:image('bubbles') };
  var board = new T.PlaneGeometry(1,1);
  var holder = new T.Group();
  scene.add(holder);
  var pool = [];
  var active = [];
  var trail = [];
  var blades = [-1,-1];
  var time = 0;
  var distance = -1;
  var impact = 0;
  var landing = 0;
  var point = new T.Vector3();
  var span = .82;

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
   if (time > view.time || distance > run.distance) {
    trail.length = 0;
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
   if (view.playing && !run.ended && run.speed > .6 && run.lift<.30) {
    var previous = trail[0];
    if (!previous || distance - previous.at >= span) {
     trail.unshift({x:boatX+channel,at:distance,time:time});
     if (trail.length > 6) trail.pop();
    }
   }
   water.uniforms.wake.value.forEach(function (sample,index) {
    var segment = trail[index];
    if (segment) sample.set(segment.x-channel,distance-segment.at+1.06-(time-segment.time)*2.35,Math.max(0,1-index*.15));
    else sample.set(0,-20,0);
   });

   craft.group.updateMatrixWorld(true);
   craft.blades.forEach(function (blade,index) {
    blade.getWorldPosition(point);
    var clearance = point.y-water.heightAt(point.x,point.z);
    if (view.playing && !run.ended && run.speed > 1 && clearance <= 0 && blades[index] > 0) {
     var size = view.reduced ? .52 : .72 + Math.min(.22,Math.abs(run.velocity)*.19);
     var turn = index===0 ? -.31 : .31;
     emit('spray',point.x+channel,point.z,size,turn,distance);
     emit('foam',point.x+channel,point.z,1.17,turn,distance);
     if (onPaddle && run.stun <= 0) onPaddle();
    }
    blades[index] = clearance;
   });
   if (view.hit > impact + .18) {
    emit('spray',boatX+channel+.53,-.89,1.86,-.21,distance);
    emit('spray',boatX+channel-.62,-.61,1.18,.29,distance);
    emit('bubbles',boatX+channel,-.93,2.34,.26,distance);
   }
   if (view.land>landing+.18) {
    emit('spray',boatX+channel+.40,.18,1.16,.21,distance);
    emit('spray',boatX+channel-.43,.24,1.13,-.23,distance);
    emit('foam',boatX+channel,.32,1.84,.11,distance);
   }
   impact = view.hit;
   landing = view.land || 0;
   active = active.filter(function (item) {
    var splash = item.kind==='spray';
    var duration = splash ? .43 : .86;
    var p = (time-item.born)/duration;
    if (p>=1) {
     release(item);
     return false;
    }
    var mesh = item.mesh;
    var size = item.scale*(splash ? .65+.62*p : .65+1.14*p);
    var worldZ = item.z + distance-item.travel - (time-item.born)*(splash ? .65 : 2.35);
    var height = splash ? .09+size*.37+.29*Math.sin(p*Math.PI) : .093;
    mesh.position.set(item.x-channel + (splash ? item.turn*p*.46 : 0),height,worldZ);
    mesh.scale.set(size,size*(splash ? .85 : .58),1);
    if (splash) mesh.rotation.set(-.13,0,item.turn);
    else mesh.rotation.set(-Math.PI/2,0,item.turn);
    mesh.material.opacity = Math.min(1,p*13+.18)*Math.pow(1-p,splash ? .82 : 1.36);
    return true;
   });
  }
  return {update:update,warm:warm};
 }

 root.FruitDriftWaterEffects = effects;
}(window));
