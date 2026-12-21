'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../games/honk-trail');
global.window=global;global.self=global;
const G=global.THREE=require(path.join(root,'vendor/three-0.149.0.min.js'));
for(const file of ['vendor/gltf-loader-r149','village-view','district-view','cave-view'])require(path.join(root,file+'.js'));
const b=fs.readFileSync(path.join(root,'art/grotto.glb'));
new G.GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'',({scene:kit})=>{
  const exhibits=Trail.caveRelics.map(v=>v.shape).concat(Trail.caveGifts);
  assert.equal(new Set(exhibits).size,15);
  for(const name of exhibits){
    const asset=kit.getObjectByName(name);
    assert(asset?.geometry?.attributes?.position.count>24,name);
    const box=new G.Box3().setFromObject(asset);
    assert(box.min.y>-.05&&box.max.y>.25&&box.max.y<.8,name+' exhibit scale');
  }
  assert.equal(kit.children.length,29);
  kit.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.color)});
  for(const low of [false,true]){
    const game=Trail.newGame(),c=game.cave,hero=new G.Group(),eye=new G.PerspectiveCamera(36,1,.1,230);
    const stage=new G.Scene();
    const renderer={render(vault,camera){
      vault.updateMatrixWorld(true);
      let calls=0,triangles=0;
      vault.traverseVisible(m=>{
        if(!m.isMesh)return;
        assert(m.matrixWorld.elements.every(Number.isFinite));
        const geo=m.geometry;
        assert(geo.attributes.position.array.every(Number.isFinite));
        if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite));
        calls++;
        triangles+=(m.isInstancedMesh?m.count:1)*(geo.index?.count??geo.attributes.position.count)/3;
      });
      assert(calls>30&&calls<500);
      assert(triangles<600000);
      if(!low&&!c.state.open)console.log(c.active.label,calls,'meshes',Math.round(triangles),'triangles');
      assert(camera.projectionMatrix.elements.every(Number.isFinite));
    }};
    const view=Trail.caveView(stage,game,renderer,eye,hero,hero,low,kit);
    for(const site of c.sites){
      Object.assign(game.goose,{x:site.x,z:site.z});c.act(site);
      view.draw(1,.016,low?.49:1.6,1);
      c.state.open=true;c.lift=1;
      const vault=c.props.find(p=>p.id==='vault');
      Object.assign(game.goose,{x:vault.x,z:vault.z+.81});
      c.act(vault);for(let i=0;i<40;i++)game.tick(.02);
      assert.equal(game.feedback.active.kind,'gift');
      assert(c.state.claimed);
      view.draw(1.8,1,low?.46:1.87,1);
      const jewel=new G.Vector3(vault.x,c.ground()+3.01,vault.z).project(eye);
      assert(Math.abs(jewel.x)<.95&&Math.abs(jewel.y)<.95,site.label+' prize in frame');
      for(let i=0;i<22;i++)game.tick(.02);
      game.feedback.clear();
      if(site.i===1)c.call={t:.72,origin:0,live:true,left:2,right:4,clear:true};
      view.draw(2,.016,low?2.1:1.33,1);
      const chest=c.props.find(p=>p.id==='box1');
      Object.assign(game.goose,{x:chest.x,z:chest.z});c.act(chest);c.tick(.73);
      view.draw(2.73,.016,low?.57:1.78,1);
      assert(c.opening>.7);
      c.exit();view.outside(1);
      Object.assign(game.goose,{x:site.x,z:site.z});c.act(site);
      view.draw(3,.016,low?.49:1.6,1);c.exit();
    }
  }
  console.log('OK Blender library and all three vaults, desktop and narrow cameras');
},err=>{throw err});
