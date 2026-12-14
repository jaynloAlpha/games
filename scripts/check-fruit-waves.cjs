// Run with node scripts/check-fruit-waves.cjs. No browser or GPU required.
const assert = require('node:assert/strict');
global.window = {THREE: require('../games/fruit-ninja/vendor/three-0.149.0.min.js')};
require('../games/fruit-drift/wave-field.js');
const waves = global.window.FruitDriftWaves;
delete global.window;

for (const high of [true, false]) {
  const field = waves.create(high);
  const {width, height, data} = field.map.image;
  const dt = high ? 1/60 : 1/30;
  const view = {playing:true, time:0};
  const craft = {group:{position:{x:0}}};
  const run = {speed:0, velocity:0, distance:0, lift:0};
  const contacts = [], poses = [];
  const frame = (land=false, offset=0) =>
    field.update(run, view, offset, craft, land, false, contacts, poses);
  const tick = (land=false) => {
    view.time += dt;
    run.distance += run.speed*dt;
    frame(land);
  };
  const flat = () => data.every((n, i) => n === (i%4===2 ? 0 : 128));
  const disturbed = (x,z) => {
    const i = Math.floor((.5+(x+field.origin.x)/16)*width);
    const j = Math.floor((.5+(z+field.origin.y)/12)*height);
    return data[4*(j*width+i)+2];
  };
  field.probes.forEach((p,i) => Object.assign(p,{x:i ? 2 : -2,z:0,depth:-1}));
  frame();
  assert(flat());
  run.speed=9;
  run.lift=1;
  for (let i=0;i<8;i++) tick();
  assert(flat(), 'airborne craft must not leave a wake');
  run.lift=0;
  tick(true);
  assert(disturbed(.53,.08)>180, 'impact at the right gunwale');
  const snapshot=data.slice();
  frame();
  assert.deepEqual(data,snapshot,'no propagation while paused');
  run.lift=1;
  run.distance+=1.5;
  frame(false,1);
  assert(disturbed(.53-1,.08+1.5)>170, 'water stays in place across a bend');
  assert.equal(disturbed(.53,.08),0);
  run.distance=0;
  view.time=0;
  frame();
  assert(flat(), 'restarting clears the field');
  run.speed=0;
  run.lift=0;
  field.probes[0].depth=.12;
  tick();
  assert(disturbed(-2,0)>100);
  assert.equal(disturbed(2,0),0,'dry blade must not create foam');
  field.probes[0].depth=-1;
  for (let i=0;i<Math.round(.18/dt);i++) tick();
  assert(data.some((n,i)=>i%4===3 && Math.abs(n-128)>1), 'wave survives blade exit');
  for (let i=0;i<Math.round(4/dt);i++) tick();
  assert(flat(), 'free waves decay without persistent edge reflections');
  contacts.push({x:1,y:-1,z:.94,w:.62});
  poses.push({z:1,y:0});
  for (let i=0;i<8;i++) tick();
  assert(!flat(), 'local eddies around a rock');
  console.log('PASS',width+'x'+height,'flight, landing, pause, bend, restart, paddle, decay, rock');
}
