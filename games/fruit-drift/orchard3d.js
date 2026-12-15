(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;

 function create(scene,kit,pictures) {
  var river=root.FruitDriftRiver;
  var catalog=root.FruitDriftCatalog;
  var courseLayout = river.orchard;
  var center = root.FruitDriftWater.center, descent=root.FruitDriftVoyage.descent;
  var dock = kit.object('OrchardDock');
  scene.add(dock);
  var ramps = Array.from({length:3},function () {
   var ramp = kit.object('RapidRamp');
   scene.add(ramp);
   return ramp;
  });
  var cedar=ramps[0].material;
  var ice=new T.MeshStandardMaterial({color:0x50b7db,map:cedar.map,roughness:.44});
  root.FruitDriftIllustration.shade(ice,.91,.78,.14,'reef');
  var enamel = new T.CircleGeometry(.244,22);
  var markers = [-1,1].map(function (side) {
   var post = kit.object('RouteFloat');
   post.scale.setScalar(1.27);
   var face = new T.Mesh(enamel,new T.MeshBasicMaterial({color:side<0?0x275845:0x773e20}));
   face.position.set(0,.754,.083);
   post.add(face);
   var fruit = kit.object(side<0?'pear':'orange');
   fruit.scale.setScalar(.42);
   fruit.position.set(0,.756,.146);
   post.add(fruit);
   scene.add(post);
   return post;
  });
  var gifts=[];
  var dockDelivery;
  var stars = new T.Group();
  var starShape = new T.OctahedronGeometry(.084);
  var glow = new T.MeshBasicMaterial({color:0xffdf85,transparent:true,depthWrite:false});
  for (var i=0;i<5;i++) stars.add(new T.Mesh(starShape,glow));
  scene.add(stars);

  function texture(name) {
   var map=new T.Texture(pictures[name]);
   map.encoding=T.sRGBEncoding;
   map.minFilter=T.LinearFilter;
   map.generateMipmaps=false;
   map.needsUpdate=true;
   return map;
  }
  function sprite(map) {
   return new T.Sprite(new T.SpriteMaterial({map:map,color:0xffffff,toneMapped:false,alphaTest:.18,transparent:true}));
  }
  var teacher=new T.Group();
  var step=kit.object('crate');
  step.scale.set(1.19,.74,1.15);
  var raccoon=kit.object('OrchardKeeper');
  var badgeEdge=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x967849,toneMapped:false}));
  var badgeFace=new T.Mesh(new T.CircleGeometry(.94,36),new T.MeshBasicMaterial({color:0xffebba,toneMapped:false}));
  badgeFace.position.z=.025;
  badgeEdge.add(badgeFace);
  var cards={};
  var cardNames=['pear-green','pear-yellow','apple-red','apple-green','orange','orange-cut'];
  Object.keys(catalog.atlases).forEach(function (type) {
   cardNames=cardNames.concat(catalog.atlases[type]);
  });
  cardNames.forEach(function (name) { cards[name]=texture(name); });
  var card=sprite(cards['apple-red']);
  card.position.z=.13;
  badgeEdge.add(card);
  badgeEdge.traverse(function (item) { item.layers.set(1); });
  teacher.add(step,raccoon,badgeEdge);
  scene.add(teacher);

  function teach(run,view,channel,camera) {
   var lesson=river.lessonAt(run);
   teacher.visible=Boolean(lesson);
   if (!lesson) return;
   var bankAt=lesson.at+13;
   var resolved=lesson.shownAt!==null;
   var age=resolved?run.time-lesson.shownAt:0;
   var wave=lesson.correct && !view.reduced && age<1.4 ? Math.sin(age*12)*Math.sin(Math.PI*age/1.4) : 0;
   teacher.position.set(7.46+center(bankAt)-channel,.04+descent(run.distance)-descent(bankAt),run.distance-bankAt);
   raccoon.position.set(.07,.74+Math.abs(wave)*.12,.10);
   raccoon.rotation.set(.04,Math.atan2(camera.position.x-teacher.position.x,
    camera.position.z-teacher.position.z),wave*.14,'YXZ');
   var distance=Math.max(0,bankAt-run.distance);
   var cardSize=1.08+distance*.027;
   badgeEdge.position.set(-1.74,3.71+cardSize*.39,.84);
   badgeEdge.scale.setScalar(cardSize);
   badgeEdge.quaternion.copy(camera.quaternion);
   var name=resolved ? catalog.image(lesson.model) : lesson.clue;
   var aspect=pictures[name].width/pictures[name].height;
   card.material.map=cards[name];
   card.scale.set(1.62*Math.min(1,aspect),1.62*Math.min(1,1/aspect),1);
   badgeEdge.material.color.set(lesson.correct ? 0x74924e : 0x967849);
  }

  function update(run,view,channel,camera,basket) {
   teach(run,view,channel,camera);
   var visibleRamps=0;
   run.rapids.forEach(function (rapid) {
    var z=run.distance-rapid.at;
    if (visibleRamps>=ramps.length || z<-53 || z>13) return;
    var ramp=ramps[visibleRamps++];
    ramp.visible = true;
    ramp.material=rapid.ice ? ice : cedar;
    ramp.position.set(rapid.x*5.3+center(rapid.at)-channel,descent(run.distance)-descent(rapid.at),z);
    ramp.rotation.y = -Math.atan2(center(rapid.at+1)-center(rapid.at-1),2);
   });
   for (var i=visibleRamps;i<ramps.length;i++) ramps[i].visible=false;
   var event = run.course;
   var pier=(event ? event.base : 0)+courseLayout.finish;
   var landingZ = run.distance-pier;
   dock.visible = Boolean(event && landingZ>-57 && landingZ<17);
   dock.position.set(9.22+center(pier)-channel,0,landingZ);
   var markerZ = run.distance%root.FruitDriftVoyage.lap-courseLayout.marker;
   markers.forEach(function (marker,index) {
    var side = index ? 1 : -1;
    marker.visible = Boolean(event && markerZ>-44 && markerZ<10);
    var clock = view.waterTime===undefined ? view.time : view.waterTime;
    var bob = view.reduced ? 0 : Math.sin(clock*2.9+index)*.041;
    marker.position.set(side*5.24+center(run.distance-markerZ)-channel,bob,markerZ);
    marker.rotation.z = bob*.62;
   });
   var landed = Boolean(event && event.delivered && dock.visible);
   var elapsed = landed ? run.time-event.deliveredAt : 0;
   if (event!==dockDelivery && landed) {
    gifts.forEach(function (fruit) { scene.remove(fruit); });
    gifts=event.gifts.slice(-8).map(function (type) { return kit.object(type); });
    gifts.forEach(function (fruit) { scene.add(fruit); });
    dockDelivery=event;
   }
   gifts.forEach(function (fruit,offset) {
     fruit.visible=landed;
     if (!fruit.visible) return;
     // The canoe keeps moving. Launch from the live bow, not a point fixed to the shore.
     var delay = view.reduced ? 0 : offset*.012;
     var t = Math.max(0,Math.min(1,(elapsed-delay)/(view.reduced ? .14 : .38)));
     var eased = t*t*(3-2*t);
     var x = -2.45 + (offset%3-1)*.222 + dock.position.x;
     var z = .14 + (Math.floor(offset/3)-1)*.19 + landingZ;
     var y = .60+.079*(offset%2);
     var hop = view.reduced ? 0 : Math.sin(t*Math.PI)*(.94+.13*(offset%3));
     fruit.position.set(T.MathUtils.lerp(basket.x,x,eased),T.MathUtils.lerp(basket.y,y,eased)+hop,
      T.MathUtils.lerp(basket.z,z,eased));
     fruit.scale.setScalar(T.MathUtils.lerp(.13,.23,t));
     fruit.rotation.z = t*.69+offset*.80;
   });
   var party = (elapsed-.32)/.46;
   stars.visible = Boolean(landed && event.bonus && party>0 && party<1 && !view.reduced);
   if (stars.visible) {
    glow.opacity = Math.sin(party*Math.PI);
    stars.position.set(dock.position.x-2.45,.80,landingZ+.13);
    stars.children.forEach(function (star,index) {
     var angle = index*1.72+party*.6;
     var spread = .18+party*.53;
     star.position.set(Math.cos(angle)*spread,party*.7+index*.044,Math.sin(angle)*spread*.58);
     star.scale.setScalar(1.29-party*.43);
     star.rotation.set(.2,angle,.35);
    });
   }
  }

  return {update:update,warm:function (stage,renderer) {
   Object.keys(cards).forEach(function (name) { renderer.initTexture(cards[name]); });
   var post=teacher.clone();
   post.traverse(function (item) { item.visible=true;item.frustumCulled=false; });
   stage.add(stars.clone(),post);
  }};
 }

 root.FruitDriftOrchard3D = {create:create};
}(window));
