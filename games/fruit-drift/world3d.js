(function (root) {
 'use strict';
 var T = root.THREE;
 var River = root.FruitDriftRiver;
 if (!T || !River || !root.FruitDriftCraft || !root.FruitDriftWater || !root.FruitDriftWaterEffects ||
  !root.FruitDriftHero || !root.FruitDriftOrchard3D) return;
 var span = 17;
 var tileCount = 6;
 var laneWidth = 5.30;
 var bankColumns = [[6.00,-.28],[6.40,-.14],[6.62,.08],[6.98,.29],[7.78,.48],
  [8.95,.72],[11.1,1.14],[15,1.63],[24,3.20]];
 var bankRows = 12;
 var bankStart = -span*.54;
 var bankStep = span*.09;
 var eyeDepth = 7.62;
 var obstacleFootprints = {rock:[.94,.62,1],log:[1.50,.34,2],crate:[.75,.58,3]};

 function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
 function blend(t) { return t*t*(3 - 2*t); }
 var bend = root.FruitDriftWater.center;
 function canyon(distance) {
  var d = ((distance % 500) + 500) % 500;
  return blend(clamp((d-217)/35,0,1)) * blend(clamp((500-d)/36,0,1));
 }

 function randomFor(seed) {
  return function () {
   seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
   return seed / 4294967296;
  };
 }

 function bankGeometry(side) {
  var positions = [], uv = [], indices = [], colors = [];
  for (var j = 0; j <= bankRows; j++) {
   var z = bankStart+j*bankStep;
   bankColumns.forEach(function (edge, i) {
    var detail = Math.sin(z/span*Math.PI*2+i*.22) * (i < 3 ? .14 : .27);
    positions.push(side*(edge[0]+detail),edge[1]+detail*.42,z);
    uv.push(Math.abs(edge[0])*.29,z*.31);
    var shade = .81 + .13*Math.cos(z*.42+i*.72+side) - (i===2 ? .19 : 0);
    colors.push(shade*.96,shade,shade*.86);
    if (j===bankRows || i===bankColumns.length-1) return;
    var n = j*bankColumns.length+i;
    if (side < 0) indices.push(n,n+1,n+bankColumns.length,n+1,n+bankColumns.length+1,n+bankColumns.length);
    else indices.push(n,n+bankColumns.length,n+1,n+1,n+bankColumns.length,n+bankColumns.length+1);
   });
  }
  var geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
 }

 function bankHeight(geometry,x,z) {
  var row = clamp((z-bankStart)/bankStep,0,bankRows);
  var start = Math.min(Math.floor(row),bankRows-1);
  var positions = geometry.attributes.position;
  var across = Math.abs(x);
  function edgeHeight(index) {
   var a = index*bankColumns.length;
   var b = a+1;
   while (b<a+bankColumns.length-1 && across>Math.abs(positions.getX(b))) b++;
   var left = Math.abs(positions.getX(b-1)), right = Math.abs(positions.getX(b));
   return T.MathUtils.lerp(positions.getY(b-1),positions.getY(b),clamp((across-left)/(right-left),0,1));
  }
  return T.MathUtils.lerp(edgeHeight(start),edgeHeight(start+1),row-start);
 }

 function waterline(geometry) {
  var positions = geometry.attributes.position;
  var pixels = new Uint8Array((bankRows+1)*4);
  [-.06,.06].forEach(function (height,channel) {
   for (var row=0;row<=bankRows;row++) {
    var a = row*bankColumns.length;
    while (positions.getY(a+1)<height) a++;
    var t = (height-positions.getY(a))/(positions.getY(a+1)-positions.getY(a));
    var x = T.MathUtils.lerp(positions.getX(a),positions.getX(a+1),t);
    pixels[row*4+channel] = Math.round(clamp(x-6,0,1)*255);
    pixels[row*4+3] = 255;
   }
  });
  var texture = new T.DataTexture(pixels,bankRows+1,1);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return {map:texture,layout:new T.Vector4(span,bankStart,1/bankStep,bankRows+1)};
 }

 function bake(parts) {
  var group = new T.Group();
  Object.keys(parts).forEach(function (key) {
   var items = parts[key];
   var instances = new T.InstancedMesh(items[0].geometry,items[0].material,items.length);
   instances.userData.rest = items.map(function (item, i) {
    item.updateMatrix();
    instances.setMatrixAt(i,item.matrix);
    return item.matrix.clone();
   });
   instances.userData.near = items[0].userData.near;
   instances.userData.distant = items[0].userData.distant;
   instances.instanceMatrix.needsUpdate = true;
   instances.frustumCulled = false;
   group.add(instances);
  });
  return group;
 }

 function detail(mesh,far) {
  if (mesh.userData.distant) mesh.geometry = far ? mesh.userData.distant : mesh.userData.near;
 }

 function terrainDetail(group,far) {
  if (group.userData.far === far) return;
  group.userData.far = far;
  group.children.forEach(function (mesh) { detail(mesh,far); });
 }

 function contactShadow() {
  var dimension = 32;
  var rgba = new Uint8Array(dimension*dimension*4);
  for (var y=0;y<dimension;y++) {
   for (var x=0;x<dimension;x++) {
    var i = (x+y*dimension)*4;
    var distance = Math.hypot((x+.5)/dimension-.5,(y+.5)/dimension-.5)*2;
    rgba[i] = 36; rgba[i+1] = 41; rgba[i+2] = 25;
    rgba[i+3] = Math.round(Math.pow(Math.max(0,1-distance),1.5)*112);
   }
  }
  var texture = new T.DataTexture(rgba,dimension,dimension);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  var geometry = new T.PlaneGeometry(1,1);
  geometry.rotateX(-Math.PI/2);
  return {
   geometry:geometry,
   material:new T.MeshBasicMaterial({ map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2 })
  };
 }

 function scenery(kit, seed, dry, bank, shadow) {
  var random = randomFor(seed);
  var parts = {};
  var riverRocks = [];
  function add(item) {
   var key = item.geometry.id + '/' + item.material.id;
   if (!parts[key]) parts[key] = [];
   parts[key].push(item);
   return item;
  }
  function plant(name,x,y,z,sx,sy,sz,turn) {
   var model = kit.mesh(name,x,y,z,sx,sy,sz);
   model.rotation.y = turn;
   add(model);
  }

  [-1,1].forEach(function (side) {
   var forward = random() < .5 ? 0 : 1;
   for (var i=0;i<4;i++) {
    var z = -7.1+i*4.5+random()*1.35;
    var edge = side*(6.62+random()*.86);
    var r = .53+random()*.56;
    var turn = random()*6;
    plant(dry ? 'GorgeLedge' : 'BankSlate',edge,.08,z,r*1.37,r*.76,r*1.22,turn);
    riverRocks.push({x:edge,z:z,width:r*1.12,depth:r*.77,turn:turn,side:side<0?0:1});
    var tuft = .78+random()*.68;
    var tuftX = edge+side*(.55+random()*.50), tuftZ = z+.59;
    var ground = bank[side<0 ? 0 : 1];
    plant(i%3===forward ? 'BankBlooms' : 'BankFern',
     tuftX,bankHeight(ground,tuftX,tuftZ)-.047,tuftZ,tuft,tuft,tuft,random()*6);
    if (i%2===forward || (!dry && i===0 && forward===1)) {
     var x = side*(8.62+random()*1.96);
     var height = (dry ? .63 : .85)+random()*.38;
     var contact = new T.Mesh(shadow.geometry,shadow.material);
     contact.position.set(x,.63+Math.max(0,Math.abs(x)-8.90)*.16,z+.21);
     contact.scale.set(height*4,1,height*3.7);
     add(contact);
     plant(dry || (i+forward)%3===2 ? 'BankWillow' : 'OrchardTree',
      x,.59,z,height,height,height,random()*6);
    }
    if (!dry) {
     var mass = 1.15+random()*.68;
     plant('BankThicket',side*(11.18+random()*2.01),1.0,z+.6,mass,mass,mass,random()*6);
     if (i%2!==forward && random()>.21) {
      plant('BankWillow',side*(13.33+random()*2.14),1.2,z-.83,.98,.85+random()*.34,.95,random()*6);
     }
    }
   }
   if (dry) {
    for (var layer=0;layer<3;layer++) {
     for (var ledge=0;ledge<3;ledge++) {
      plant('GorgeLedge',side*(12.6+layer*1.29+random()*.81),
       1.15+layer*1.14,-6.44+ledge*5.54+random(),2.38+random()*.81,1.74,3.74,
       side*Math.PI*0.5+(random()-.5)*.43);
     }
    }
   }
  });
  if (!dry && seed===405) {
   plant('BankSlate',10.46,1.03,-.69,2.15,1.75,2.63,-.30);
   plant('BankThicket',11.14,1.92,-1.02,1.31,1.13,1.54,.18);
   plant('BankBlooms',8.48,bankHeight(bank[1],8.48,1.65)-.05,1.65,1.54,1.30,1.45,-.27);
  }
  var group = bake(parts);
  group.userData.riverRocks = riverRocks;
  bank.forEach(function (geometry) {
   var land = new T.Mesh(geometry.clone(),dry ? kit.gorge : kit.bank);
   land.userData.rest = geometry.attributes.position;
   group.add(land);
  });
  return group;
 }

 function shapeBank(group, distance) {
  var shift = bend(distance);
  var matrix = new T.Matrix4();
  group.children.forEach(function (object) {
   var rest = object.userData.rest;
   if (object.isInstancedMesh) {
    rest.forEach(function (base,index) {
     matrix.copy(base);
     matrix.elements[12] += bend(distance-base.elements[14])-shift;
     object.setMatrixAt(index,matrix);
    });
    object.instanceMatrix.needsUpdate = true;
   } else {
    var position = object.geometry.attributes.position;
    var uv = object.geometry.attributes.uv;
    for (var i=0;i<position.count;i++) {
     var at = distance-rest.getZ(i);
     position.setX(i,rest.getX(i)+bend(at)-shift);
     uv.setY(i,-at*.31);
    }
    position.needsUpdate = true;
    uv.needsUpdate = true;
    object.geometry.computeVertexNormals();
    object.geometry.computeBoundingSphere();
   }
  });
 }

 function sky(manager) {
  var backdrop = new T.TextureLoader(manager).load('art/ink-dusk-panorama.jpg');
  backdrop.encoding = T.sRGBEncoding;
  var uniforms = { evening:{value:0}, panorama:{value:backdrop} };
  var material = new T.ShaderMaterial({
   side:T.BackSide, depthWrite:false, fog:false, uniforms:uniforms,
   vertexShader:[
    'varying vec3 direction;',
    'void main(){ direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }'
   ].join('\n'),
   fragmentShader:[
    'uniform float evening; uniform sampler2D panorama; varying vec3 direction;',
    'void main(){',
    ' vec3 dir=normalize(direction);',
    ' float angle=atan(dir.x,-dir.z);',
    ' vec2 uv=vec2(.50+angle*.71,.17+1.38*dir.y/max(.48,-dir.z));',
    ' vec3 col=texture2D(panorama,clamp(uv,.004,.996)).rgb;',
    ' vec3 dusk=col*vec3(1.14,.91,1.12)+vec3(.035,.012,.008);',
    ' gl_FragColor=vec4(mix(col,dusk,evening*.65),1.0);',
    ' #include <encodings_fragment>',
    '}'
   ].join('\n')
  });
  var dome = new T.Mesh(new T.SphereGeometry(122,24,14),material);
  dome.renderOrder = -10;
  return {mesh:dome,evening:uniforms.evening};
 }

 function create(canvas, fallback, onPaddle, pictures) {
  var renderer;
  try {
   if (T.ColorManagement) T.ColorManagement.legacyMode = false;
   renderer = new T.WebGLRenderer({
    canvas: canvas, alpha: false, antialias: false,
    powerPreference: 'low-power', failIfMajorPerformanceCaveat: false
   });
   if (!renderer.capabilities.isWebGL2 && !renderer.extensions.has('ANGLE_instanced_arrays')) {
    renderer.dispose();
    return null;
   }
   renderer.outputEncoding = T.sRGBEncoding;
   renderer.toneMapping = T.ACESFilmicToneMapping;
   renderer.toneMappingExposure = 1.07;
   renderer.setPixelRatio(1);
  } catch (ignore) { return null; }

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(49,1.5,.12,149);
  camera.layers.enable(1);
  var fog = new T.Fog(0x777f94,31,87);
  scene.fog = fog;
  var hemisphere = new T.HemisphereLight(0xe1eee5,0x466270,1.24);
  var sun = new T.DirectionalLight(0xffdfa2,1.77);
  sun.position.set(-8,9,4.0);
  var edge = new T.DirectionalLight(0x9ccec7,.43);
  edge.position.set(7,4,-7);
  scene.add(hemisphere,sun,edge);
  var manager = new T.LoadingManager();
  var imagesReady = new Promise(function (resolve,reject) {
   manager.onLoad = resolve;
   manager.onError = reject;
  });
  var kit;
  var library = root.FruitDriftCraft.load(manager,pictures);
  var banks = [bankGeometry(-1),bankGeometry(1)];
  var river = root.FruitDriftWater.create(manager,waterline(banks[1]));
  var orchard;
  var reflection = root.FruitDriftWater.mirror(renderer,river);
  scene.add(river.mesh);
  var atmosphere = sky(manager);
  scene.add(atmosphere.mesh);
  var craft;
  var effects = root.FruitDriftWaterEffects(manager,scene,river,onPaddle);
  var heroReady = root.FruitDriftHero.load(manager).then(function (vessel) {
   craft = vessel;
   scene.add(craft.group);
   canvas.dataset.heroModel = 'gltf';
  });
  var warmFog = new T.Color(0xb98d91), coolFog = new T.Color(0x78829a);
  var warmSun = new T.Color(0xffb882), coolSun = new T.Color(0xffe0a5);
  var frameIndex = 0;
  var coarse = root.matchMedia('(pointer: coarse)').matches;
  var quality = 1;
  var slowFrames = 0;
  var lastTime = 0;
  var viewWidth = 1;
  var viewHeight = 1;
  var shadow = contactShadow();
  var tiles = [];
  var ready = Promise.all([imagesReady,heroReady,library]).then(function (loaded) {
   kit = loaded[2];
   orchard = root.FruitDriftOrchard3D.create(scene,kit,pictures);
   while (craft.harvest.children.length) craft.harvest.remove(craft.harvest.children[0]);
   for (var i=0;i<tileCount;i++) {
    var tile = new T.Group();
    var forest = scenery(kit,301+i*104,false,banks,shadow);
    var gorge = scenery(kit,621+i*167,true,banks,shadow);
    tile.add(forest,gorge);
    scene.add(tile);
    tiles.push({ group:tile, forest:forest, gorge:gorge, index:null, terrain:null });
   }
   warmGameplay();
   canvas.dataset.riverbankModel = 'gltf';
  });

  var daze = new T.Group();
  var spark = new T.OctahedronGeometry(.08);
  var sparkle = new T.MeshBasicMaterial({color:0xffd68e});
  for (var n=0;n<3;n++) {
   var mark = new T.Mesh(spark,sparkle);
   mark.scale.set(.70,1.35,.70);
   daze.add(mark);
  }
  scene.add(daze);
  var things = new Map();
  var reusable = new Map();
  var drops = new Map();
  var basketSlots=[null,null,null];
  var basketPoint = new T.Vector3();
  var shoreHits = Array.from({length:4},function () { return {rank:Infinity}; });
  var look = new T.Vector3();
  var sideLanes = function (x) { return x*laneWidth; };

  function warmGameplay() {
   // Load the fruit, splash and reflection shader variants before enabling play.
   var stage = new T.Scene();
   stage.fog = fog;
   stage.add(sun.clone(),hemisphere.clone(),edge.clone(),craft.harvest.clone(),daze.clone());
   orchard.warm(stage,renderer);
   kit.warmModels().forEach(function (mesh) { stage.add(mesh); });
   var restoreParticles = effects.warm(stage);
   stage.traverse(function (mesh) {
    if (mesh.isMesh) mesh.frustumCulled = false;
   });
   var oldSize = renderer.getSize(new T.Vector2());
   var previousClip = renderer.clippingPlanes;
   var probe = new T.WebGLRenderTarget(4,4);
   try {
    renderer.setSize(4,4,false);
    renderer.render(stage,camera);
    renderer.clippingPlanes = [new T.Plane(new T.Vector3(0,1,0),.035)];
    renderer.setRenderTarget(probe);
    renderer.render(stage,camera);
   } finally {
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = previousClip;
    renderer.setSize(oldSize.x,oldSize.y,false);
    restoreParticles();
    probe.dispose();
   }
  }

  function poolKey(thing) {
   return modelFor(thing)+':'+thing.bank+':'+(thing.bank ? thing.x : 0)+':'+Number(thing.air)+':'+Number(thing.market);
  }

  function modelFor(thing) {
   if (thing.bank) return thing.model;
   return thing.type==='rock' && Math.floor(thing.at*.47)%2===0 ? 'CurrentRock' : thing.type;
  }

  function pickupModel(thing) {
   var key = poolKey(thing);
   var bucket = reusable.get(key);
   if (bucket && bucket.length) return bucket.pop();
   if (thing.market) return kit.market(sideLanes(thing.x),thing.bank,thing.model);
   if (thing.bank) return kit.branch(sideLanes(thing.x),thing.bank,thing.model,thing.air ? .58 : 0);
   return { group:kit.object(modelFor(thing)) };
  }

  function showThings(run, view) {
   var active = new Set();
   if (!view.intro) run.things.forEach(function (thing) {
    var depth = thing.at - run.distance;
    if (depth > River.reach || depth < -9) return;
    active.add(thing);
    var entry = things.get(thing);
    if (!entry) {
     entry = pickupModel(thing);
     things.set(thing,entry);
     scene.add(entry.group);
    }
    var x = sideLanes(River.lateral(run,thing)) + bend(thing.at) - bend(run.distance);
    var bob = !thing.bank && thing.type!=='rock' && !view.reduced ? Math.sin(view.time*2.4+thing.at)*.054 : 0;
    entry.group.position.set(x,bob,-depth);
    if (entry.pick) {
     var age=run.time-thing.pickedAt;
     entry.pick.visible = !thing.spent || age<River.picking.detach;
     if (entry.tree) {
      detail(entry.tree,depth>29);
      entry.flex.rotation.z = River.harvestPose(run,thing)/entry.span;
      entry.pick.rotation.z = view.reduced || thing.spent ? 0 : Math.sin(view.time*2.4+thing.at)*.13;
      entry.pick.scale.y = .90+(age>=0 && age<River.picking.detach ? age*.9 : 0);
     }
    } else {
     entry.group.rotation.y = Math.sin(view.time*1.58+thing.at)*.10;
    }
   });
   things.forEach(function (entry,thing) {
    if (active.has(thing)) return;
    scene.remove(entry.group);
    things.delete(thing);
    var key = poolKey(thing);
    if (!reusable.has(key)) reusable.set(key,[]);
    reusable.get(key).push(entry);
   });
  }

  function showDrops(run,parts) {
   var now = new Set();
   craft.harvest.getWorldPosition(basketPoint);
   parts.fruit.forEach(function (part) {
    if (part.time<River.picking.detach) return;
    now.add(part);
    var thing=part.thing;
    var effect=drops.get(part);
    if (!effect) {
     var fruit=kit.object(thing.model);
     var leaves=parts.reduced || thing.market ? [] : [kit.object('BranchFoliage'),kit.object('BranchFoliage')];
     scene.add(fruit);
     leaves.forEach(function (leaf) { scene.add(leaf); });
     effect={fruit:fruit,leaves:leaves};
     drops.set(part,effect);
    }
    var p=clamp((part.time-River.picking.detach)/(River.picking.duration-River.picking.detach),0,1);
    var ease=p*(2-p);
    var x=sideLanes(thing.x)+bend(thing.at)-bend(run.distance);
    var z=run.distance-thing.at;
    var startY=thing.market ? .96 : (thing.air?1.82:1.24)-.405;
    if (thing.market) x+=thing.bank*1.51*Math.abs(thing.bank*8.45-sideLanes(thing.x))/6.35;
    var arc=Math.sin(p*Math.PI);
    effect.fruit.position.set(T.MathUtils.lerp(x,basketPoint.x,ease)+arc*thing.bank*.61,
     T.MathUtils.lerp(startY,basketPoint.y+.04,ease)+arc*.88,
     T.MathUtils.lerp(z,basketPoint.z,ease));
    effect.fruit.scale.setScalar(T.MathUtils.lerp(.90,.26,blend(clamp((p-.45)/.55,0,1))));
    effect.fruit.rotation.z=p*.94;
    effect.leaves.forEach(function (leaf,index) {
     var sign=index ? 1 : -1;
     leaf.position.set(x+sign*(.16+.62*p),startY+.28-.75*p*p,z+sign*.33*p);
     leaf.scale.setScalar(.16*(1-p));
     leaf.rotation.set(p*4,sign*p*6,sign*(.3+p*2));
    });
   });
   drops.forEach(function (effect,key) {
    if (now.has(key)) return;
    scene.remove(effect.fruit);
    effect.leaves.forEach(function (leaf) { scene.remove(leaf); });
    drops.delete(key);
   });
  }

  function waterContacts(run,view,current) {
   var contacts = river.uniforms.contacts.value;
   var poses = river.uniforms.contactPose.value;
   var count = 0;
   if (!view.intro) for (var i=0;i<run.things.length && count<4;i++) {
    var thing = run.things[i];
    var gap = thing.at-run.distance;
    if (thing.bank || gap<-4 || gap>36) continue;
    var entry = things.get(thing);
    if (!entry) continue;
    var size = obstacleFootprints[thing.type];
    var model = entry.group;
    contacts[count].set(model.position.x,model.position.z,size[0],size[1]);
    poses[count++].set(Math.cos(model.rotation.y),Math.sin(model.rotation.y),size[2]);
   }

   shoreHits.forEach(function (hit) { hit.rank = Infinity; });
   tiles.forEach(function (tile) {
    if (!tile.draw || Math.abs(tile.group.position.z)>36) return;
    tile.terrain.userData.riverRocks.forEach(function (rock) {
     var z = tile.group.position.z+rock.z;
     if (z<-23 || z>6) return;
     var rank = Math.abs(z+4);
     var a = rock.side*2, b = a+1;
     if (rank>=shoreHits[b].rank) return;
     if (rank<shoreHits[a].rank) {
      var next = shoreHits[b];
      shoreHits[b] = shoreHits[a];
      shoreHits[a] = next;
      b = a;
     }
     var hit = shoreHits[b];
     hit.rank = rank;
     hit.rock = rock;
     hit.z = z;
     hit.x = rock.x+bend(run.distance-z)-current;
    });
   });
   shoreHits.forEach(function (hit) {
    if (!Number.isFinite(hit.rank)) return;
    contacts[count].set(hit.x,hit.z,hit.rock.width,hit.rock.depth);
    poses[count++].set(Math.cos(hit.rock.turn),Math.sin(hit.rock.turn),4);
   });
   for (;count<poses.length;count++) poses[count].z = 0;
  }

  function resize(width,height) {
   viewWidth = width;
   viewHeight = height;
   var pixels = coarse ? 510000 : 960000;
   var budget = Math.min(1,(coarse ? 850 : 1160)*quality/width,quality*Math.sqrt(pixels/(width*height)));
   var scaledWidth = Math.max(1,Math.round(width*budget));
   var scaledHeight = Math.max(1,Math.round(height*budget));
   renderer.setSize(scaledWidth,scaledHeight,false);
   reflection.resize(scaledWidth,scaledHeight,quality<1);
   camera.aspect = width/height;
   camera.updateProjectionMatrix();
  }

  function render(run, view) {
   var elapsed = view.time-lastTime;
   lastTime = view.time;
   if (view.playing && run.distance>10 && elapsed>0) {
    slowFrames = Math.max(0,slowFrames + (elapsed>.043 ? 1 : -2));
    if (slowFrames>=44 && quality>.76) {
     quality = Math.max(.76,quality*.88);
     slowFrames = 0;
     resize(viewWidth,viewHeight);
    }
   }
   var evening = canyon(run.distance);
   var current = bend(run.distance);
   fog.color.copy(coolFog).lerp(warmFog,evening);
   sun.color.copy(coolSun).lerp(warmSun,evening);
   atmosphere.evening.value = evening;
   var absoluteTile = Math.floor(run.distance/span);
   for (var i=0;i<tileCount;i++) {
    var index = absoluteTile + i - 1;
    var distance = index*span+(span*.5);
    var offset = run.distance-distance;
    var tile = tiles[((index%tileCount)+tileCount)%tileCount];
    var dry = canyon(distance)>.4;
    var terrain = dry ? tile.gorge : tile.forest;
    if (tile.index !== index) {
     shapeBank(terrain,distance);
     tile.index = index;
    }
    tile.terrain = terrain;
    tile.far = offset < -28;
    tile.draw = offset < eyeDepth+span*.54+3.2;
    tile.group.visible = tile.draw;
    terrainDetail(terrain,tile.far);
    tile.group.position.set(bend(distance)-current,0,offset);
    tile.forest.visible = !dry;
    tile.gorge.visible = dry;
   }
   var x = sideLanes(run.x);
   var steady = view.reduced ? 0 : Math.sin(view.time*3.1)*.042;
   var knock = run.stun && !view.reduced ? Math.sin(run.stun*20)*run.stun : 0;
   craft.group.position.set(x,steady+run.lift,0);
   craft.group.rotation.set(steady*.83+run.pitch,-run.velocity*.27+knock*.31,-run.velocity*.13+knock*.24);
   craft.pose(view.oar,view.time);
   craft.rider.rotation.z = -run.velocity*.04 + knock*.08;
   var bounce=Math.sin(Math.PI*(view.basket || 0)/.29);
   craft.basket.scale.y=1-.13*bounce;
   basketSlots.forEach(function (fruit,index) {
    var name=run.recentFruit[index];
    if (fruit && fruit.name===name) return;
    if (fruit) craft.harvest.remove(fruit);
    basketSlots[index]=null;
    if (!name) return;
    fruit=kit.object(name);
    fruit.name=name;
    var slot=index-1;
    fruit.position.set(slot*.18,.026,.05+Math.abs(slot)*.04);
    fruit.scale.setScalar(.26);
    basketSlots[index]=fruit;
    craft.harvest.add(fruit);
   });
   daze.visible = run.stun > 0;
   if (daze.visible) daze.children.forEach(function (star,index) {
    var phase = view.time*6+index*Math.PI*2/3;
    star.position.set(x+Math.sin(phase)*.42,1.74+Math.cos(phase)*.11,Math.cos(phase)*.35);
   });
   var uniforms = river.uniforms;
   uniforms.time.value = view.waterTime === undefined ? view.time : view.waterTime;
   uniforms.travel.value = run.distance;
   uniforms.boatX.value = x;
   uniforms.channel.value = current;
   uniforms.pace.value = view.playing ? (.52+run.speed*.029+run.boost*.24)*(1-clamp(run.lift*.78,0,.85)) : 0;
   uniforms.canyon.value = evening;
   uniforms.flowStrength.value = view.reduced ? .63 : 1;
   uniforms.orchardRoute.value.set(River.orchard.flowStart,River.orchard.join,
    run.course && !run.course.departed ? 1 : 0);
   var nextRapid=0;
   uniforms.rapids.value.forEach(function (point) {
    while (nextRapid<run.rapids.length && run.rapids[nextRapid].at<run.distance-4) nextRapid++;
    var rapid=run.rapids[nextRapid++];
    if (rapid) point.set(rapid.x*laneWidth,rapid.at,1);
    else point.set(0,0,0);
   });
   showThings(run,view);
   waterContacts(run,view,current);
   showDrops(run,view);
   effects.update(run,view,bend,craft);
   var cameraX = x*.38;
   var turn = bend(run.distance+15)-current;
   var fov = 49+(view.reduced?0:run.boost*3.4);
   if (Math.abs(camera.fov-fov)>.04) {
    camera.fov=fov;
    camera.updateProjectionMatrix();
   }
   camera.position.set(cameraX-turn*.23,5.62,eyeDepth);
   look.set(cameraX*.65+turn*.72,.97,-8.36);
   camera.lookAt(look);
   orchard.update(run,view,current,camera);
   if (reflection.due(frameIndex)) {
    tiles.forEach(function (tile) {
     tile.group.visible = tile.draw && tile.group.position.z>-47;
     if (tile.group.visible) terrainDetail(tile.terrain,true);
    });
    reflection.render(scene,camera,look,frameIndex);
    tiles.forEach(function (tile) {
     tile.group.visible = tile.draw;
     terrainDetail(tile.terrain,tile.far);
    });
   }
   frameIndex++;
   renderer.render(scene,camera);
  }

  canvas.addEventListener('webglcontextlost',function (event) {
   event.preventDefault();
   fallback();
  },{ once:true });

  return {
   render:render,ready:ready,resize:resize
  };
 }

 root.FruitDrift3D = { create:create };
}(window));
