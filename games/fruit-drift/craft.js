(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;

 var names = [
  'OrchardTree','PickingTree','BankWillow','BankSlate','GorgeLedge','BankThicket','BankFern','BankBlooms',
  'rock','CurrentRock','log','crate','apple','apple-green','pear','pear-yellow','orange','PickingLimb','BranchFoliage',
  'OrchardDock','MarketPier','RouteFloat','RapidRamp'
 ];
 var landscape = ['OrchardTree','PickingTree','BankWillow','BankSlate','GorgeLedge','BankThicket','BankFern','BankBlooms'];

 function load(manager,pictures) {
  var loader = new T.TextureLoader(manager);
  function ground(color, file) {
   var map = loader.load('art/' + file + '.jpg');
   map.encoding = T.sRGBEncoding;
   map.wrapS = map.wrapT = T.RepeatWrapping;
   var material = new T.MeshStandardMaterial({
    color:color,map:map,vertexColors:true,side:T.DoubleSide,roughness:1
   });
   root.FruitDriftIllustration.shade(material,.81,.42,.42);
   var paint = material.onBeforeCompile;
   material.onBeforeCompile = function (shader) {
    paint(shader);
    shader.vertexShader = 'varying float bankElevation;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nbankElevation=(modelMatrix*vec4(position,1.0)).y;');
    shader.fragmentShader = 'varying float bankElevation;\n'+shader.fragmentShader.replace(
     '#include <output_fragment>',[
      'float saturatedBank=1.0-smoothstep(.04,.25,bankElevation);',
      'outgoingLight=mix(outgoingLight,outgoingLight*vec3(.54,.71,.73)+vec3(.005,.014,.015),saturatedBank*.79);',
      '#include <output_fragment>'
     ].join('\n'));
   };
   return material;
  }
  var bank = ground(0x778469,'bank-foliage-paint');
  var gorge = ground(0x8a7c94,'gorge-shale-paint');

  return new Promise(function (resolve,reject) {
   new root.FruitDriftGLTFLoader(manager).load('art/riverbank.glb?v=12',resolve,undefined,reject);
  }).then(function (library) {
   var assets = {};
   var distant = {};
   var painted = new Set();
   names.forEach(function (name) {
    var asset = library.scene.getObjectByName(name);
    if (!asset || !asset.isMesh) throw new Error('Riverbank model missing ' + name);
    if (!painted.has(asset.material)) {
     var rock = asset.material.name==='Fractured stone and lichen';
     root.FruitDriftIllustration.shade(asset.material,rock ? .98 : .91,.92,rock ? .19 : .61);
     painted.add(asset.material);
    }
    assets[name] = asset;
   });
   landscape.forEach(function (name) {
    var asset = library.scene.getObjectByName(name+'Far');
    if (!asset || !asset.isMesh) throw new Error('Distant riverbank model missing ' + name);
    distant[name] = asset.geometry;
   });

   function mesh(name,x,y,z,sx,sy,sz) {
    var item = assets[name].clone(false);
    item.position.set(x,y,z);
    item.scale.set(sx,sy,sz);
    if (distant[name]) {
     item.userData.near = item.geometry;
     item.userData.distant = distant[name];
    }
    return item;
   }

   var orchardFruit={};
   root.FruitDriftCatalog.whole.forEach(function (id) {
    var texture=new T.Texture(pictures[id]);
    texture.encoding=T.sRGBEncoding;
    texture.minFilter=T.LinearFilter;
    texture.generateMipmaps=false;
    texture.needsUpdate=true;
    orchardFruit[id]=new T.SpriteMaterial({map:texture,alphaTest:.18,transparent:true});
   });

   function object(name) {
    if (!orchardFruit[name]) return mesh(name,0,0,0,1,1,1);
    return new T.Sprite(orchardFruit[name]);
   }

   function market(fruitX,side,name) {
    var group=new T.Group();
    var pier=object('MarketPier');
    var length=Math.abs(side*8.45-fruitX)/6.35;
    pier.scale.x=length;
    pier.rotation.y=side>0?0:Math.PI;
    var pick=object(name);
    pick.position.set(side*1.51*length,.96,0);
    pick.scale.setScalar(.96);
    group.add(pier,pick);
    return {group:group,pick:pick};
   }

   function branch(fruitX,side,name,rise) {
    var group = new T.Group();
    var treeX = side * 8.38 - fruitX;
    var flex = new T.Group();
    flex.position.x = treeX;
    var bough = object('PickingLimb');
    // Fit the wood to the bank and keep every leaf cluster at its authored scale.
    var turn = side > 0 ? Math.PI : 0;
    bough.position.set(0,rise,-.10);
    bough.scale.x = Math.abs(treeX)/bough.userData.branchReach;
    bough.rotation.y = turn;
    flex.add(bough);
    [[.32,2.08,-.16],[.53,2.00,-.11],[.76,1.92,-.057]].forEach(function (site) {
     var leaves = object('BranchFoliage');
     leaves.position.set(-treeX*site[0],site[1]+rise,-.10-side*site[2]);
     leaves.rotation.y = turn;
     flex.add(leaves);
    });
    var tree = mesh('PickingTree',treeX,.55,-.40,.82,.85,.77);
    tree.rotation.y = side*.68;
    var pick = object(name);
    pick.scale.setScalar(.90);
    pick.position.set(-treeX,1.24+rise,0);
    flex.add(pick);
    group.add(tree,flex);
    return {group:group,pick:pick,tree:tree,flex:flex,span:treeX};
   }

   function warmModels() { return names.concat(Object.keys(orchardFruit)).map(object); }

   return {bank:bank,gorge:gorge,mesh:mesh,object:object,market:market,branch:branch,warmModels:warmModels};
  });
 }

 root.FruitDriftCraft = {load:load};
}(window));
