(function (root) {
 'use strict';

 function load(manager) {
  return new Promise(function (resolve,reject) {
   new root.FruitDriftGLTFLoader(manager).load('art/canoe-beaver.glb?v=6',resolve,undefined,reject);
  }).then(function (model) {
   var T = root.THREE;
   var group = new T.Group();
   var rider = model.scene.getObjectByName('RiderLean');
   var harvest = model.scene.getObjectByName('Harvest');
   var basket = model.scene.getObjectByName('BasketFlex');
   var blades = ['BladeL','BladeR'].map(function (name) {
    return model.scene.getObjectByName(name);
   });
   var eyes = ['BlinkL','BlinkR'].map(function (name) {
    return model.scene.getObjectByName(name);
   });
   var stroke = model.animations[0];
   if (!rider || !basket || !harvest || !blades[0] || !blades[1] || !eyes[0] || !eyes[1] || !stroke) {
    throw new Error('The canoe model is missing animation or attachment points.');
   }

   var painted = new Set();
   model.scene.traverse(function (item) {
    if (!item.isMesh) return;
    var materials = Array.isArray(item.material) ? item.material : [item.material];
    materials.forEach(function (material) {
     if (painted.has(material)) return;
     root.FruitDriftIllustration.shade(material,.87,.89,.72);
     painted.add(material);
    });
   });
   group.add(model.scene);
   var mixer = new T.AnimationMixer(model.scene);
   mixer.clipAction(stroke).play();

   return {
    group:group,
    rider:rider,
    blades:blades,
    harvest:harvest,
    basket:basket,
    pose:function (phase,time) {
     mixer.setTime((phase % (Math.PI*2))/(Math.PI*2)*stroke.duration);
     var blink = ((time || 0)%4.29-3.72)/.16;
     var opening = blink>0 && blink<1 ? 1-.92*Math.sin(Math.PI*blink) : 1;
     eyes.forEach(function (eye) { eye.scale.y = opening; });
    }
   };
  });
 }

 root.FruitDriftHero = {load:load};
}(window));
