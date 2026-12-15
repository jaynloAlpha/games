(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;

 var names = [
  'OrchardTree','PickingTree','BankWillow','BankSlate','GorgeLedge','BankThicket','BankFern','BankBlooms',
  'OrchardTreeLeaves','PickingTreeLeaves','BankWillowLeaves','RiverTern',
  'rock','CurrentRock','log','crate','apple','apple-green','pear','pear-yellow','orange','PickingLimb','BranchFoliage',
  'OrchardDock','MarketPier','RouteFloat','RapidRamp','OrchardKeeper','MoonCaps','AlpineFir','Minnow','StreamBed'
 ].concat(root.FruitDriftCatalog.whole);
 var landscape = ['OrchardTree','PickingTree','BankWillow','BankSlate','GorgeLedge','BankThicket','BankFern','BankBlooms','AlpineFir','MoonCaps','StreamBed'];

 function load(manager) {
  var loader = new T.TextureLoader(manager);
  function ground(color, file) {
   var map = loader.load('art/' + file + '.jpg');
   map.encoding = T.sRGBEncoding;
   map.wrapS = map.wrapT = T.RepeatWrapping;
   var material = new T.MeshStandardMaterial({
    color:color,map:map,vertexColors:true,side:T.DoubleSide,roughness:1
   });
   root.FruitDriftIllustration.shade(material,.88,.35,.20,'ground');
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
  var bank = ground(0x608954,'bank-foliage-paint');
  var gorge = ground(0x8a7c94,'gorge-shale-paint');

  return new Promise(function (resolve,reject) {
   new root.FruitDriftGLTFLoader(manager).load('art/riverbank.glb?v=15',resolve,root.ClayLoad && root.ClayLoad.stream(),reject);
  }).then(function (library) {
   var assets = {};
   var distant = {};
   var paints = {};
   names.forEach(function (name) {
    var asset = library.scene.getObjectByName(name);
    if (!asset || !asset.isMesh) throw new Error('Riverbank model missing ' + name);
    var rock = asset.material.name==='Fractured stone and lichen';
    var kind=rock ? 'rock' : name==='MoonCaps' ? 'glow' :
     landscape.indexOf(name)!==-1 || name==='BranchFoliage' ? 'plant' : 'paint';
    if (name.endsWith('Leaves')) kind='canopy';
    if (/^(rock|CurrentRock|log|crate)$/.test(name)) kind=rock ? 'reef' : 'hazard';
    if (root.FruitDriftCatalog.names[root.FruitDriftCatalog.base(name)]) {
     kind=/kiwi|peach|coconut|lychee|pineapple|cantaloupe/.test(name) ? .14 :
      /apple|cherry|grape|plum|blueberry/.test(name) ? .86 : .43;
    }
    if (!paints[kind]) {
     paints[kind]=asset.material.clone();
     if (kind==='canopy') {
      paints[kind].transparent=false;
      paints[kind].alphaTest=.47;
      paints[kind].depthWrite=true;
      paints[kind].color.setRGB(.54,.62,.49);
     }
     root.FruitDriftIllustration.shade(paints[kind],rock ? .98 : .91,.92,rock ? .19 : .61,kind);
    }
    asset.material=paints[kind];
    asset.castShadow=asset.receiveShadow=true;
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

   function object(name) { return mesh(name,0,0,0,1,1,1); }
   function leaves() { return paints.canopy.map; }

   function market(side,name) {
    var group=new T.Group();
    var pier=object('MarketPier');
    // Keep the inside rail at 5.8, outside the widest steering arc.
    pier.position.x=side*4.90;
    pier.rotation.y=side>0?0:Math.PI;
    var pick=object(name);
    if (!pick.geometry.boundingBox) pick.geometry.computeBoundingBox();
    pick.scale.setScalar(.98);
    pick.position.set(side*6.41,.575-pick.geometry.boundingBox.min.y*pick.scale.y,0);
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
    tree.add(object('PickingTreeLeaves'));
    tree.rotation.y = side*.68;
    // The stem is the hinge. A pear hangs a little lower than an apple.
    var hinge = new T.Group();
    hinge.position.set(-treeX,1.73+rise,-.10-side*.01);
    var pick = object(name);
    pick.scale.setScalar(.90);
    var stem = name.indexOf('pear')===0 ? .704 : .604;
    pick.position.set(-.06,-stem*pick.scale.y,.011);
    hinge.add(pick);
    flex.add(hinge);
    group.add(tree,flex);
    return {group:group,pick:pick,tree:tree,flex:flex,span:treeX,hinge:hinge,stem:stem};
   }

   function warmModels() { return names.map(object); }

   return {bank:bank,gorge:gorge,mesh:mesh,object:object,market:market,branch:branch,warmModels:warmModels,foliage:leaves()};
  });
 }

 root.FruitDriftCraft = {load:load};
}(window));
