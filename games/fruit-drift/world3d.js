(function (root) {
 'use strict';
 var T = root.THREE;
 var River = root.FruitDriftRiver, V=root.FruitDriftVoyage;
 if (!T || !River || !root.FruitDriftCraft || !root.FruitDriftWater || !root.FruitDriftWaterEffects ||
  !root.FruitDriftHero || !root.FruitDriftOrchard3D || !root.FruitDriftHabitat || !root.FruitDriftLandmarks || !root.FruitDriftJourney) return;
 var span = 17;
 var tileCount = 6;
 var laneWidth = 5.30;
 var bankColumns = [[6.00,-.28],[6.40,-.14],[6.62,.08],[6.98,.29],[7.78,.48],
  [8.95,.72],[11.1,1.14],[15,1.63],[24,3.20]];
 var bankRows = 30;
 var bankStart = -span*.5;
 var bankStep = span/bankRows;
 var eyeDepth = 7.62;
 var obstacleFootprints = {ice:[1.04,.72,1],rock:[.94,.62,1],log:[1.50,.34,2],crate:[.75,.58,3]};

 function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
 function blend(t) { return t*t*(3 - 2*t); }
 var bend = root.FruitDriftWater.center;
 var journey = root.FruitDriftJourney;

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
    var shade = .86 + .14*Math.cos(z*2*Math.PI/span+i*.72+side) - (i===2 ? .19 : 0);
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
   instances.userData.mantle=items[0].name.endsWith('Leaves');
   instances.castShadow=!instances.userData.mantle && /Tree|Willow|AlpineFir|Thicket|Ledge|Slate/.test(items[0].name);
   instances.userData.caster=instances.castShadow;
   instances.receiveShadow=true;
   instances.frustumCulled = false;
   group.add(instances);
  });
  return group;
 }

 function detail(mesh,far) {
  if (mesh.userData.mantle) mesh.visible=!far;
  if (mesh.userData.distant && mesh.children.length) mesh.children[0].visible=!far;
  if (mesh.userData.distant) mesh.geometry = far ? mesh.userData.distant : mesh.userData.near;
 }

 function terrainDetail(group,far) {
  if (group.userData.far === far) return;
  group.userData.far = far;
  group.children.forEach(function (mesh) {
   mesh.castShadow=!far && Boolean(mesh.userData.caster);
   detail(mesh,far);
  });
 }

 // Bake soft contact shadows into the sloping bank, with no transparent planes.
 function groundShadow(geometry,trees,side) {
  var color=geometry.attributes.color, position=geometry.attributes.position;
  for (var i=0;i<position.count;i++) {
   var x=position.getX(i), z=position.getZ(i), density=0;
   for (var j=0;j<trees.length;j++) {
    var t=trees[j], dx=(x-t.x)/t.height, dz=(z-t.z)/t.height;
    var canopy=Math.max(0,1-((dx-.4)*(dx-.4)+(dz-.85)*(dz-.85))*.107);
    var root=Math.max(0,1-dx*dx*.59-dz*dz*.7);
    density=Math.max(density,.63*canopy+.32*root);
   }
   var fade=clamp((span*.5-Math.abs(z))*.78,0,1);
   density*=fade*(.89+.11*Math.sin(x*4+side*z*3.5));
   color.setXYZ(i,color.getX(i)*(1-density),color.getY(i)*(1-.84*density),color.getZ(i)*(1-.47*density));
  }
 }

 function scenery(kit, seed, region, bank) {
  var dry=region===2, pine=region>=4, forest=region===1;
  var trees = [];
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
   if (name==='BankFern' || name==='BankBlooms' || name==='BankThicket') {
    trees.push({x:x,z:z,height:sx*(name==='BankThicket' ? .63 : .32)});
   }
   model.rotation.y = turn;
   add(model);
   if (name==='OrchardTree' || name==='BankWillow') {
    var mantle=kit.mesh(name+'Leaves',x,y,z,sx,sy,sz);
    mantle.rotation.y=turn;
    add(mantle);
   }
  }

  [-1,1].forEach(function (side) {
   var forward = random() < .5 ? 0 : 1;
   var grove=randomFor(seed+side*53);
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
    var gravelZ=z-1.07;
    var gravelX=side*(6.65+grove()*.39);
    plant('StreamBed',gravelX,bankHeight(ground,gravelX,gravelZ)-.025,gravelZ,.74,.86,.89,turn);
    plant(region===4 ? 'MoonCaps' : i%3===forward ? 'BankBlooms' : 'BankFern',
     tuftX,bankHeight(ground,tuftX,tuftZ)-.047,tuftZ,tuft,tuft,tuft,random()*6);
    if (i%2===forward || (!dry && i===0 && forward===1)) {
     var x = side*(8.62+random()*1.96);
     var height = (dry ? .58 : .73)+random()*.57;
     trees.push({x:x,z:z,height:height});
     if (forest) height*=1.29;
     plant(pine ? 'AlpineFir' : dry || forest || (i+forward)%3===2 ? 'BankWillow' : 'OrchardTree',
      x,bankHeight(ground,x,z)-.12,z,height,height,height,random()*6);
    }
    if (!dry) {
     if (grove()<.68) {
      var shrubX=side*(7.55+grove()*1.18), shrubZ=z-1.55;
      var size=.48+grove()*.41;
      plant('BankThicket',shrubX,bankHeight(ground,shrubX,shrubZ)-.12,shrubZ,
       size,size*.76,size*1.25,grove()*6);
     }
     var mass = 1.15+random()*.68;
     plant('BankThicket',side*(11.18+random()*2.01),1.0,z+.6,mass,mass,mass,random()*6);
     if (i%2!==forward && random()>.21) {
      plant(pine ? 'AlpineFir' : 'BankWillow',side*(13.33+random()*2.14),1.2,z-.83,.98,.85+random()*.34,.95,random()*6);
     }
    }
   }
   if (dry) {
    var ridge = .67+.19*Math.cos(seed+side);
    for (var layer=0;layer<3;layer++) {
     for (var ledge=0;ledge<3;ledge++) {
      plant('GorgeLedge',side*(12.6+layer*1.29+random()*.81),
       1.04+layer*ridge*1.48,-6.44+ledge*5.54+random(),2.38+random()*.81,
       2.19+layer*.74+.51*Math.sin(ledge*2+seed+side),3.74,
       side*Math.PI*0.5+(random()-.5)*.43);
     }
    }
   }
  });
  // A second tree line closes the gaps behind bridge supports and roofs.
  if (!dry) {
   [-1,1].forEach(function (side) {
    for (var j=0;j<2;j++) {
     var size=1.24+random()*.48;
     var distant=kit.mesh(pine ? 'AlpineFir' : 'BankWillow',side*(18+random()*2.3),1.78,
      -4.6+j*8.2+random(),size,size*1.17,size);
     distant.geometry=distant.userData.distant;
     distant.userData={};
     distant.name='Backdrop';
     distant.rotation.y=random()*6;
     add(distant);
    }
   });
  }
  if (!dry && seed===405) {
   plant('BankSlate',10.46,1.03,-.69,2.15,1.75,2.63,-.30);
   plant('BankThicket',11.14,1.92,-1.02,1.31,1.13,1.54,.18);
   plant('BankBlooms',8.48,bankHeight(bank[1],8.48,1.65)-.05,1.65,1.54,1.30,1.45,-.27);
  }
  var group = bake(parts);
  group.userData.riverRocks = riverRocks;
  group.userData.trees = trees;
  bank.forEach(function (geometry) {
   var land = new T.Mesh(geometry.clone(),dry ? kit.gorge : kit.bank);
   land.receiveShadow=true;
   land.userData.rest = geometry.attributes.position;
   land.userData.color = geometry.attributes.color;
   group.add(land);
  });
  return group;
 }

 function shapeBank(group, distance, run, mill) {
  var shift = bend(distance);
  var matrix = new T.Matrix4();
  // Leave actual space on the shore for the landing, the keeper and both trays.
  function occupied(x,z) {
   var at=distance-z, side=x<0 ? -1 : 1;
   if (root.FruitDriftLandmarks.reserved(x,at,mill)) return true;
   var falls=root.FruitDriftHabitat.falls;
   for (var f=0;f<falls.length;f++) {
    if (falls[f].side===side && Math.abs(at%(journey.span*6)-falls[f].at)<3.92 && Math.abs(x)<11.7) return true;
   }
   if (Math.abs(x)>10.6) return false;
   if (side>0 && run.course) {
    if (Math.abs(at%V.lap-River.orchard.finish)<3.1) return true;
    for (var j=0;j<run.lessons.length;j++) {
     if (Math.abs(at-run.lessons[j].at-13)<2.1) return true;
    }
   }
   for (var i=0;i<run.things.length;i++) {
    var item=run.things[i];
    if (item.bank!==side) continue;
    if ((item.market || Math.abs(x)>7.72) && Math.abs(at-item.at)<2.12) return true;
   }
   return false;
  }
  group.userData.riverRocks.forEach(function (rock) { rock.hidden=occupied(rock.x,rock.z); });
  var trees=group.userData.trees.filter(function (tree) { return !occupied(tree.x,tree.z); });
  group.children.forEach(function (object) {
   var rest = object.userData.rest;
   if (object.isInstancedMesh) {
    object.count=0;
    rest.forEach(function (base) {
     if (occupied(base.elements[12],base.elements[14])) return;
     matrix.copy(base);
     matrix.elements[12] += bend(distance-base.elements[14])-shift;
     matrix.elements[13] += V.descent(distance)-V.descent(distance-base.elements[14]);
     object.setMatrixAt(object.count++,matrix);
    });
    object.instanceMatrix.needsUpdate = true;
   } else {
    var position = object.geometry.attributes.position;
    var uv = object.geometry.attributes.uv;
    var color = object.geometry.attributes.color;
    color.copyArray(object.userData.color.array);
    position.copyArray(rest.array);
    groundShadow(object.geometry,trees,Math.sign(rest.getX(0)));
    color.needsUpdate = true;
    for (var i=0;i<position.count;i++) {
     var at = distance-rest.getZ(i);
     // Widen the mill race, keeping the whole paddle arc in open water.
     // The identical curve moves the foam line in water.js.
     var cove=rest.getX(i)>0 ? blend(clamp((5.1-Math.abs(at-mill))/3,0,1)) : 0;
     var bankX=rest.getX(i);
     if (cove>0) {
      var across=clamp((14-bankX)/6,0,1);
      bankX+=across*cove*(2.57+bend(mill)-bend(at));
     }
     position.setX(i,bankX+bend(at)-shift);
     position.setY(i,rest.getY(i)+V.descent(distance)-V.descent(at));
     // Level the bank under the deck. Keep the wet edge unchanged for the foam profile.
     if (run.course && rest.getX(i)>6.8) {
      var bankCut = blend(clamp(3.1-Math.abs(at%V.lap-River.orchard.finish),0,1));
      var level = .30+Math.max(0,rest.getX(i)-9.25)*.34;
      position.setY(i,rest.getY(i)-bankCut*Math.max(0,rest.getY(i)-level));
     }
     var shade=root.FruitDriftLandmarks.shade(bankX,at,mill);
     if (shade>0) color.setXYZ(i,color.getX(i)*(1-shade),color.getY(i)*(1-.92*shade),color.getZ(i)*(1-.66*shade));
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
  var backdrop = new T.TextureLoader(manager).load('art/river-skies.jpg');
  backdrop.encoding = T.sRGBEncoding;
  backdrop.generateMipmaps=false;
  backdrop.minFilter=T.LinearFilter;
  var uniforms=root.FruitDriftJourney.bind({panorama:{value:backdrop}});
  var material = new T.ShaderMaterial({
   side:T.BackSide, depthWrite:false, fog:false, uniforms:uniforms,
   vertexShader:[
    'varying vec3 direction;',
    'void main(){ direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }'
   ].join('\n'),
   fragmentShader:[
    'varying vec3 direction;',
    root.FruitDriftWater.valleyShader,
    'void main(){',
    ' gl_FragColor=vec4(valley(normalize(direction)),1.0);',
    ' #include <encodings_fragment>',
    '}'
   ].join('\n')
  });
  var dome = new T.Mesh(new T.SphereGeometry(122,24,14),material);
  dome.renderOrder = -10;
  return {mesh:dome,panorama:backdrop};
 }

 function create(canvas, fallback, onPaddle, pictures) {
  var renderer;
  try {
   if (T.ColorManagement) T.ColorManagement.legacyMode = false;
   renderer = new T.WebGLRenderer({
    canvas: canvas, alpha: false, antialias: !root.matchMedia('(pointer: coarse)').matches,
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
  var fog = new T.Fog(0xa4959b,19,107);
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
  var library = root.FruitDriftCraft.load(manager);
  var banks = [bankGeometry(-1),bankGeometry(1)];
  var atmosphere = sky(manager);
  var coarse = root.matchMedia('(pointer: coarse)').matches;
  var fine = !coarse && renderer.capabilities.maxTextureSize>=4096;
  var river = root.FruitDriftWater.create(manager,waterline(banks[1]),atmosphere.panorama,fine,renderer.capabilities.vertexTextures);
  var orchard,habitat,landmarks,ride,visitors;
  var sceneryReady=root.FruitDriftLandmarks.load(manager);
  var reflection = root.FruitDriftWater.mirror(renderer,river);
  scene.add(river.mesh);
  scene.add(atmosphere.mesh);
  var craft;
  var effects = root.FruitDriftWaterEffects(manager,scene,river,onPaddle);
  var heroReady = root.FruitDriftHero.load(manager).then(function (vessel) {
   craft = vessel;
   scene.add(craft.group);
   canvas.dataset.heroModel = 'gltf';
  });
  var frameIndex = 0;
  var finish=fine ? journey.lens(renderer) : null;
  canvas.dataset.quality = fine ? 'high' : 'light';
  if (fine) {
   renderer.shadowMap.enabled=true;
   renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.shadowMap.autoUpdate=false;
   sun.castShadow=true;
   sun.position.set(-10,16,-19);
   sun.target.position.set(0,0,-8);
   scene.add(sun.target);
   Object.assign(sun.shadow.camera,{left:-17,right:17,top:15,bottom:-15,near:.1,far:53});
   sun.shadow.camera.updateProjectionMatrix();
   sun.shadow.mapSize.set(1024,1024);
   sun.shadow.normalBias=.026;
   sun.shadow.bias=-.00042;
   river.mesh.onBeforeRender=function () {
    if (!sun.shadow.map) return;
    river.uniforms.sunMask.value=sun.shadow.map.texture;
    river.uniforms.sunSpace.value=sun.shadow.matrix;
    river.uniforms.sunAmount.value=.76;
   };
  }
  var quality = 1;
  var slowFrames = 0;
  var lastTime = 0;
  var viewWidth = 1;
  var viewHeight = 1;
  var tiles = [];
  var ready = (root.ClayLoad || Promise).all([imagesReady,heroReady,library,sceneryReady],'正在下载河谷和小船').then(function (loaded) {
   if(root.ClayLoad) root.ClayLoad.begin('正在搭建河谷');
   kit = loaded[2];
   landmarks=root.FruitDriftLandmarks.create(scene,loaded[3],river);
   ride=root.FruitDriftRide.create(scene,kit,loaded[3]);
   visitors=root.FruitDriftVisitors.create(scene,kit,loaded[3],river);
   habitat=root.FruitDriftHabitat.create(scene,renderer,kit,river,fine);
   orchard = root.FruitDriftOrchard3D.create(scene,kit,pictures);
   for (var i=0;i<tileCount;i++) {
    var tile = new T.Group();
    var banksByRegion=[];
    for (var region=0;region<6;region++) {
     var bank=scenery(kit,301+i*104+region*67,region,banks);
     bank.visible=false;
     tile.add(bank);
     banksByRegion.push(bank);
    }
    scene.add(tile);
    tiles.push({group:tile,banks:banksByRegion,index:null,terrain:null});
   }
   warmGameplay();
   // Include the night and waterfall materials before the first trip.
   renderer.compile(scene,camera);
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
   return (thing.loose ? 'loose:' : thing.lesson ? 'lesson:' : '')+modelFor(thing)+':'+thing.bank+':'+(thing.bank ? thing.x : 0)+':'+Number(thing.air)+':'+Number(thing.market);
  }

  function modelFor(thing) {
   if (thing.bank || thing.loose) return thing.model;
   return thing.type==='rock' && Math.floor(thing.at*.47)%2===0 ? 'CurrentRock' : thing.type;
  }

  function pickupModel(thing) {
   var key = poolKey(thing);
   var bucket = reusable.get(key);
   if (bucket && bucket.length) return bucket.pop();
   var special=ride.pickup(thing);
   if (special) return special;
   if (thing.market) return kit.market(thing.bank,thing.model);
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
    var x = (thing.market ? 0 : sideLanes(River.lateral(run,thing))) + bend(thing.at) - bend(run.distance);
    var floating=!thing.bank && thing.type!=='rock' && !view.reduced;
    var bob = floating ? river.heightAt(x,-depth) : 0;
    entry.group.position.set(x,bob+V.descent(run.distance)-V.descent(thing.at),-depth);
    if (entry.pick) {
     var age=run.time-thing.pickedAt;
     entry.pick.visible = !thing.spent || age<River.picking.detach;
     if (thing.loose) {
      entry.pick.position.y=.26+(thing.falling ? 1.06*(1-River.falling(run,thing)) : 0)+(view.reduced ? 0 : .065*Math.sin(view.time*4+thing.at));
      entry.pick.rotation.y=thing.at+.37*view.time;
      entry.pick.scale.setScalar(.90*(thing.expires ? clamp((thing.expires-run.time)*4,0,1) : 1));
     }
     if (entry.site && thing.type==='coconut') {
      entry.pick.position.y=T.MathUtils.lerp(entry.site[2],.26,River.falling(run,thing));
     }
     if (entry.tree) {
      detail(entry.tree,depth>29);
      entry.flex.rotation.z = thing.falling ? 0 : River.harvestPose(run,thing)/entry.span;
      entry.hinge.rotation.z = view.reduced || thing.spent ? 0 : Math.sin(view.time*2.4+thing.at)*.13;
      entry.pick.scale.y = .90+(age>=0 && age<River.picking.detach ? age*.9 : 0);
      entry.pick.position.y = -entry.stem*entry.pick.scale.y;
      if (thing.falling) entry.pick.position.y-=1.02*River.falling(run,thing);
     }
    } else {
     var yaw=Math.sin(thing.at+(floating ? view.time*1.58 : 0))*.10;
     var pitch=floating ? river.heightAt(x,-depth-.5)-river.heightAt(x,-depth+.5) : 0;
     var roll=floating ? river.heightAt(x+.5,-depth)-river.heightAt(x-.5,-depth) : 0;
     entry.group.rotation.set(pitch,yaw,roll);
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
     var leaves=parts.reduced || thing.market || thing.loose ? [] : [kit.object('BranchFoliage'),kit.object('BranchFoliage')];
     scene.add(fruit);
     leaves.forEach(function (leaf) { scene.add(leaf); });
     var source=things.get(thing);
     var offset=new T.Vector3();
     if (source) source.pick.getWorldPosition(offset).sub(source.group.position);
     effect={fruit:fruit,leaves:leaves,offset:offset};
     drops.set(part,effect);
    }
    var p=clamp((part.time-River.picking.detach)/(River.picking.duration-River.picking.detach),0,1);
    var ease=p*(2-p);
    var x=(thing.market ? 0 : sideLanes(thing.x))+bend(thing.at)-bend(run.distance)+effect.offset.x;
    var z=run.distance-thing.at+effect.offset.z;
    var startY=effect.offset.y+V.descent(run.distance)-V.descent(thing.at);
    var arc=Math.sin(p*Math.PI);
    effect.fruit.position.set(T.MathUtils.lerp(x,basketPoint.x,ease)+(thing.market ? 0 : arc*thing.bank*.61),
     T.MathUtils.lerp(startY,basketPoint.y+.04,ease)+arc*.88,
     T.MathUtils.lerp(z,basketPoint.z,ease));
    effect.fruit.scale.setScalar(T.MathUtils.lerp(thing.market ? .98 : .90,.26,blend(clamp((p-.45)/.55,0,1))));
    effect.fruit.rotation.set(-arc*.43,thing.bank*p*1.36,thing.bank*p*.94);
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
    if (thing.bank || thing.loose || gap<-4 || gap>36) continue;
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
     if (rock.hidden) return;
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
   var climate=journey.update(run,view,river.uniforms,fog,sun);
   var current=bend(run.distance);
   var mill=landmarks(run,view);
   var absoluteTile = Math.floor(run.distance/span);
   for (var i=0;i<tileCount;i++) {
    var index = absoluteTile + i - 1;
    var distance = index*span+(span*.5);
    var offset = run.distance-distance;
    var tile = tiles[((index%tileCount)+tileCount)%tileCount];
    var terrain=tile.banks[journey.reach(distance)];
    if (tile.terrain!==terrain) {
     if (tile.terrain) tile.terrain.visible=false;
     terrain.visible=true;
    }
    var berth=Math.abs(mill-distance)<span*.5+5.2 ? mill : -200;
    if (tile.index !== index || tile.run !== run || tile.berth!==berth || (tile.pending && run.next>distance+span*.5+3)) {
     shapeBank(terrain,distance,run,berth);
     tile.berth=berth;
     tile.index = index;
     tile.run = run;
     tile.pending = run.next<=distance+span*.5+3;
    }
    tile.terrain = terrain;
    tile.far = offset < (fine ? -24 : -18);
    tile.draw = offset < eyeDepth+span*.54+3.2;
    tile.group.visible = tile.draw;
    terrainDetail(terrain,tile.far);
    tile.group.position.set(bend(distance)-current,V.descent(run.distance)-V.descent(distance),offset);
   }
   var portrait=view.intro;
   var x = portrait ? .85 : sideLanes(run.x);
   var uniforms = river.uniforms;
   uniforms.time.value = view.waterTime === undefined ? view.time : view.waterTime;
   uniforms.travel.value = run.distance;
   var afloat = view.reduced ? 0 : 1-clamp(run.lift*2,0,1);
   var bow = river.heightAt(x,-1.25), stern = river.heightAt(x,1.25);
   var heave = (bow+stern+river.heightAt(x,0)*2)*.25*afloat;
   var roll = (river.heightAt(x+.6,0)-river.heightAt(x-.6,0))*.55*afloat;
   var knock = run.stun && !view.reduced ? Math.sin(run.stun*20)*run.stun : 0;
   craft.group.position.set(x,heave+run.lift,0);
   var bank=view.reduced || portrait ? 0 : run.drift;
   var heading=portrait ? 0 : Math.atan(V.slope(run.distance));
   craft.group.rotation.set((bow-stern)*.4*afloat+run.pitch,-heading-run.velocity*.26+knock*.31+bank*.17,
    roll-run.velocity*.13+knock*.24-bank*.12,'YXZ');
   if (portrait) craft.group.rotation.y=-2.89;
   var gaze=0;
   if (!view.reduced && !view.intro && !run.stun) {
    for (var k=0;k<run.things.length;k++) {
     var target=run.things[k], gap=target.at-run.distance;
     if (!target.bank || target.spent || gap<0 || gap>11) continue;
     if (target.lesson && target.bank*run.x<.06) continue;
     gaze=clamp((target.x-run.x)*.68,-.42,.42)*Math.sin(gap*Math.PI/11);
     break;
    }
   }
   var clearance=0;
   if (!view.intro && Math.abs(x)>3.04) {
    var gapToPier=run.course && x>0 ? Math.abs(run.distance%V.lap-River.orchard.finish)-1.62 : Infinity;
    for (var j=0;j<run.things.length;j++) {
     var item=run.things[j];
     if (item.market && item.bank*x>0) gapToPier=Math.min(gapToPier,Math.abs(run.distance-item.at)-.78);
    }
    clearance=Math.sign(x)*blend(clamp(Math.abs(x)-3.04,0,1))*blend(clamp((6-gapToPier)/4,0,1));
   }
   var idle=portrait && !view.reduced ? view.waterTime : 0;
   craft.pose(portrait ? 1.43+.18*Math.sin(idle*1.65) : view.oar,portrait ? idle : view.time,gaze,view.reduced ? 0 : .22*run.boost+.08*run.lift,
    knock*.22-run.pitch*.32,clearance,run,view);
   craft.rider.rotation.z = -run.velocity*.04 + knock*.08-roll*.58;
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
    star.position.set(x+Math.sin(phase)*.45,2.08+Math.cos(phase)*.11,Math.cos(phase)*.35);
   });
   var colorWake=run.surf>0 ? 1 : run.chain>=5 ? .52 : 0;
   uniforms.ride.value.set(view.reduced ? 0 : colorWake,V.slope(run.distance)+run.velocity*.32,0,0);
   uniforms.boatX.value = x;
   uniforms.channel.value = current;
   uniforms.pace.value = view.playing ? (.52+run.speed*.029+run.boost*.24)*(1-clamp(run.lift*9,0,1)) : 0;
   uniforms.canyon.value = climate.z;
   uniforms.flowStrength.value = view.reduced ? .63 : 1;
   uniforms.orchardRoute.value.set(River.orchard.flowStart,River.orchard.join,
    run.course ? 1 : 0);
   var lap=Math.floor(run.distance/V.lap)*V.lap;
   uniforms.orchardRoute.value.x+=lap;
   uniforms.orchardRoute.value.y+=lap;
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
   ride.update(run,view,basketPoint);
   effects.update(run,view,bend,craft);
   var cameraX = x*.38;
   var turn = bend(run.distance+14)-current;
   var follow=V.slope(run.distance)*eyeDepth;
   var jump=view.reduced ? 0 : run.lift;
   var landing=view.reduced ? 0 : Math.sin((.64-view.land)*16)*view.land;
   var fov = 49+(view.reduced ? 0 : run.boost*5.1+jump*1.5);
   if (portrait) fov=Math.max(41,2*Math.atan(.54/camera.aspect)*180/Math.PI);
   if (Math.abs(camera.fov-fov)>.04) {
    camera.fov=fov;
    camera.updateProjectionMatrix();
   }
   // Widen the landing shot gradually so the basket stays in frame through the handoff.
   var dock = run.distance%V.lap-River.orchard.finish;
   var delivery = !run.course || view.reduced ? 0 :
    blend(clamp((dock+22)/20,0,1))*blend(clamp((27-dock)/21,0,1));
   camera.position.set(cameraX-follow*.79+delivery*.63,5.25+delivery*1.37+jump*.60-.26*landing,eyeDepth+delivery*2.15+jump*.18);
   look.set(cameraX*.65+turn*.67+delivery*1.66, .53-2.83*delivery+jump*.82,-8.36+4.36*delivery);
   if (portrait) {
    camera.position.set(-.14,2.85,5.2);
    look.set(-.14,.93,0);
   }
   camera.lookAt(look);
   if (!portrait) camera.rotateZ(-bank*.043);
   atmosphere.mesh.position.copy(camera.position);
   orchard.update(run,view,current,camera,basketPoint);
   habitat(run,view,camera,climate,frameIndex);
   visitors(run,view,x);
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
   if (fine) renderer.shadowMap.needsUpdate=true;
   frameIndex++;
   renderer.render(scene,camera);
   if (finish && quality>.85) finish(camera);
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
