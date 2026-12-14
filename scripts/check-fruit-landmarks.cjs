// Validate the exported meshes and replay the actual endless-wave generator.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('../games/fruit-ninja/vendor/three-0.149.0.min.js');
const river = require('../games/fruit-drift/river.js');
global.window = {THREE:T,FruitDriftVoyage:require('../games/fruit-drift/voyage.js')};
for (const part of ['journey','water','illustration','landmarks']) require('../games/fruit-drift/'+part+'.js');
const game = global.window;
delete global.window;

const bytes = fs.readFileSync(require.resolve('../games/fruit-drift/art/landmarks.glb'));
const end = 20+bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20,end));
const source = new T.Scene();
const material = new T.MeshStandardMaterial();
for (const node of gltf.nodes) {
  const mesh = gltf.meshes[node.mesh];
  const positions = gltf.accessors[mesh.primitives[0].attributes.POSITION];
  const view = gltf.bufferViews[positions.bufferView];
  assert.equal(positions.componentType,5126);
  const start = end+8+(view.byteOffset||0)+(positions.byteOffset||0);
  const stride = view.byteStride||12;
  if (['Footbridge','StoneSpan','Garland','Silk'].includes(node.name)) {
    for (let i=0;i<positions.count;i++) {
      const x = bytes.readFloatLE(start+i*stride);
      const y = bytes.readFloatLE(start+i*stride+4);
      if (Math.abs(x)<7.1) assert.ok(y>6.45,node.name+' obstructs the camera');
    }
  }
  const model = new T.Mesh(new T.BufferGeometry(),material);
  model.name = node.name;
  source.add(model);
}
const scene = new T.Scene();
const wheel = new T.Vector3(), lamps = new T.Vector2();
const render = game.FruitDriftLandmarks.create(scene,{scene:source},
  {uniforms:{wheel:{value:wheel},lamps:{value:lamps},viewport:{value:new T.Vector2()}}});
const lap = game.FruitDriftJourney.span*6;
const view = {waterTime:2,reduced:false};
const boat = river.createOrchard();
const rotor = scene.getObjectByName('Wheel');
assert.equal(render(boat,view),34);
assert.ok(wheel.x-game.FruitDriftVoyage.center(34)>7.5 && wheel.y<0);
const pause = rotor.rotation.x;
render(boat,view);
assert.equal(rotor.rotation.x,pause);
render(boat,{waterTime:3,reduced:true});
assert.equal(rotor.rotation.x,0);
for (const [distance,name] of [[11,'Mill'],[105,'Footbridge'],[203,'StoneSpan'],
                               [330,'AppleFair'],[414,'Garland'],[531,'Chalet']]) {
  boat.distance=distance;
  render(boat,view);
  assert.ok(scene.getObjectByName(name).parent.visible,name);
  assert.equal(lamps.y!==-200,name==='Garland');
}

let shifted=0;
for (let i=1;i<=24;i++) {
  let seed=i;
  const run=river.createOrchard(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
  let visit=-1, place;
  while (run.distance<lap*4+55) {
    run.health=3;
    river.step(run,.05,0);
    run.events.length=0;
    const at=render(run,view);
    const cycle=Math.round((run.distance-34)/lap);
    const distance=run.distance-34-cycle*lap;
    if (distance<=-55 || distance>=24) continue;
    if (visit!==cycle) {
      visit=cycle;
      place=at;
      if (at!==34+cycle*lap) shifted++;
    }
    assert.equal(at,place,'mill moved during approach');
    assert.ok(Math.abs(at-34-cycle*lap)<=9,'missing mill');
    for (const thing of run.things) {
      if (thing.bank===1) assert.ok(Math.abs(thing.at-at)>=5.5,'blocked fruit');
    }
  }
}
assert.ok(shifted>0);
console.log('PASS six reaches, overhead clearance, pause, reduced motion and 96 endless laps,',shifted,'relocations');
