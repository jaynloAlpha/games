(function (root) {
 'use strict';

 function load(manager) {
  return new Promise(function (resolve,reject) {
   new root.FruitDriftGLTFLoader(manager).load('art/canoe-captain.glb?v=3',resolve,root.ClayLoad && root.ClayLoad.stream(),reject);
  }).then(function (model) {
   var T = root.THREE;
   var group = new T.Group();
   var rider = model.scene.getObjectByName('RiderLean');
   var head = model.scene.getObjectByName('Head');
   var bunches=['PigtailL','PigtailR'].map(function (id) { return model.scene.getObjectByName(id); });
   var brows=['BrowL','BrowR'].map(function (id) { return model.scene.getObjectByName(id); });
   var ribbons=['FlyingScarf','SecondRibbon'].map(function (id) { return model.scene.getObjectByName(id); });
   var harvest = model.scene.getObjectByName('Harvest');
   var basket = model.scene.getObjectByName('BasketFlex');
   var blades = ['BladeL','BladeR'].map(function (name) {
    return model.scene.getObjectByName(name);
   });
   var eyes = ['BlinkL','BlinkR'].map(function (name) {
    return model.scene.getObjectByName(name);
   });
   var stroke = model.animations[0];
   if (!rider || !head || !basket || !harvest || !stroke ||
       !blades.concat(eyes,bunches,brows,ribbons).every(Boolean)) {
    throw new Error('The canoe model is missing animation or attachment points.');
   }

   var painted = new Set();
   model.scene.traverse(function (item) {
    if (!item.isMesh) return;
    item.receiveShadow=true;
    item.castShadow=true;
    var materials = Array.isArray(item.material) ? item.material : [item.material];
    materials.forEach(function (material) {
     if (painted.has(material)) return;
     root.FruitDriftIllustration.shade(material,.87,.89,.72,'hero');
     painted.add(material);
    });
   });
   group.add(model.scene);
   var mixer = new T.AnimationMixer(model.scene);
   mixer.clipAction(stroke).play();
   // Blender frame 1 is at 1/30 s in this GLB. Skip the empty lead-in so
   // each stroke crosses its seam at the same speed as the 2D sprite cycle.
   var firstKey=Math.min.apply(null,stroke.tracks.map(function (track) {return track.times[0];}));
   var headPose = head.quaternion.clone();
   var scarfPoses=ribbons.map(function (part) {return part.quaternion.clone();});
   var browHeight=brows.map(function (part) {return part.position.y;});
   var oars = blades.map(function (blade) { return blade.parent; });
   var oarPoses = oars.map(function (oar) { return oar.quaternion.clone(); });
   var raise = new T.Quaternion(), axis = new T.Vector3(0,0,1);

   return {
    group:group,
    rider:rider,
    blades:blades,
    harvest:harvest,
    basket:basket,
    pose:function (phase,time,gaze,wind,nod,clearance,run,view) {
     var motion=view.reduced ? 0 : 1;
     var airborne=motion*Math.min(1,run.lift*.95);
     var tuck=motion*run.boost;
     var hit=motion*run.stun;
     var prize=motion*Math.sin(Math.PI*view.basket/.29);
     var settle=motion*Math.sin((.64-view.land)*14)*view.land;
     // Restore the authored pose even when two frames sample the same key.
     head.quaternion.copy(headPose);
     ribbons[0].quaternion.copy(scarfPoses[0]);
     ribbons[1].quaternion.copy(scarfPoses[1]);
     oars[0].quaternion.copy(oarPoses[0]);
     oars[1].quaternion.copy(oarPoses[1]);
     mixer.setTime(firstKey+(phase % (Math.PI*2))/(Math.PI*2)*(stroke.duration-firstKey));
     for (var i=0;i<2;i++) {
      oarPoses[i].copy(oars[i].quaternion);
      // Rotate around the grip in the rider's frame, keeping the hand on the shaft.
      var side=i*2-1;
      var lift=view.intro && side<0 ? .22 : Math.max(clearance*side*1.02,airborne*.6,hit*.29);
      oars[i].quaternion.premultiply(raise.setFromAxisAngle(axis,lift*side));
      var beat=phase*2-.85-.19*i;
      var sway=motion*Math.sin(beat);
      bunches[i].rotation.set(-.08*sway-.43*airborne-.24*tuck+.35*settle,
       -.18*gaze+side*.16*hit,side*(.105*sway+.18*prize+.24*airborne-.32*settle)-.18*motion*run.velocity);
      brows[i].position.y=browHeight[i]+.014*prize+.018*airborne-.015*hit;
      scarfPoses[i].copy(ribbons[i].quaternion);
      ribbons[i].rotateX(-wind-.16*settle-.17*hit);
      ribbons[i].rotateY(-gaze*.24+.08*motion*Math.sin(beat-.56));
      ribbons[i].rotateZ(-.13*tuck+.084*motion*Math.sin(beat-.84));
     }
     headPose.copy(head.quaternion);
     head.rotateY(-gaze+.24*hit*Math.sin(hit*17)-(view.intro ? .39 : 0));
     head.rotateX(nod+.21*prize-.18*tuck+.23*airborne-.19*settle+(view.intro ? .24 : 0));
     rider.rotation.x=-.12*tuck-.17*settle+.20*hit*Math.sin(hit*11);
     var blink = ((time || 0)%4.29-3.72)/.16;
     var opening = blink>0 && blink<1 ? 1-.92*Math.sin(Math.PI*blink) : 1;
     eyes.forEach(function (eye) { eye.scale.y = opening; });
    }
   };
  });
 }

 root.FruitDriftHero = {load:load};
}(window));
