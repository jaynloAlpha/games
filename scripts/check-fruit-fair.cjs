// Run the real steering, pluck animation, delivery and lap code, with no DOM.
const assert=require('node:assert/strict');
const fair=require('../games/fruit-drift/fair.js');
const river=require('../games/fruit-drift/river.js');
const voyage=require('../games/fruit-drift/voyage.js');
const sightings=new Set();
for(const hz of [20,30,60]){
 for(let index=0;index<fair.recipes.length;index++){
  const run=river.createOrchard(()=>[.1,.42,.84][index%3],{orderIndex:index});
  const farm=fair.restore();
  let deliveries=0;
  const visits=[];
  while(run.distance<voyage.lap+370){
   const d=run.distance%voyage.lap;
   const lane=d<22?-.41:d<110?.42:d<197?.58:d<212?.81:d<363?.42:
    d<410?-.54:d<485?voyage.firefly(d+4):d<527?-.56:d<585?.56:-.58;
   river.step(run,1/hz,Math.max(-1,Math.min(1,(lane-run.x)*4.7)));
   assert.ok(!run.ended);
   if(run.visit){
    assert.ok(!river.lessonAt(run),'event overlapping a lesson');
    assert.ok(run.visit.p>=0 && run.visit.p<=1);
    sightings.add(run.visit.kind);
    if(run.visit!==visits.at(-1))visits.push(run.visit);
   }
   for(const event of run.events){
    if(event.type==='dock'){
     const c=run.course;
     assert.equal(c.index,index+deliveries);
     assert.ok(event.bonus,JSON.stringify([index,c.slots,c.gifts]));
     assert.equal(c.slots.length,c.recipe.items.length);
     fair.deliver(farm,c);
     fair.deliver(farm,c);
     assert.equal(farm.drinks,++deliveries);
    }
   }
   run.events.length=0;
  }
  assert.equal(deliveries,2);
  assert.ok(visits.length>=5);
  assert.ok(visits.every((e,i)=>!i || e.started>visits[i-1].started));
  assert.equal(new Set(visits.slice(0,3).map(e=>e.kind)).size,3);
 }
 console.log('PASS',hz,'Hz, all eight recipes and next lap, both deliveries');
}
assert.equal(sightings.size,7);
for(const lane of [0,.4]){
 const run=river.createOrchard(()=>.8);
 while(run.distance<56)river.step(run,.025,Math.max(-1,Math.min(1,(lane-run.x)*4)));
 assert.equal(run.events.filter(e=>e.type==='overtake').length,lane?1:0);
}
const color=fair.course(3,0,Math.random);
fair.collect(color,'apple-green');
assert.ok(!color.slots.some(Boolean));
fair.collect(color,'pear-yellow');
fair.collect(color,'strawberry');
assert.deepEqual(color.slots,['strawberry','pear-yellow']);
const farm=fair.restore();
const delivery=()=>({delivered:true,gifts:['apple'],basket:{apple:1},bonus:false});
fair.deliver(farm,{...delivery(),delivered:false});
fair.deliver(farm,{...delivery(),gifts:[]});
assert.equal(farm.plots[0].stage,0);
fair.deliver(farm,delivery());
assert.equal(farm.drinks,0);
assert.equal(farm.plots[0].stage,1);
assert.equal(fair.tend(farm,0),'water');
assert.equal(fair.tend(farm,0),'');
assert.equal(farm.plots[0].stage,2);
fair.deliver(farm,delivery());
assert.equal(farm.plots[0].stage,3);
assert.equal(fair.tend(farm,0),'water');
assert.equal(farm.plots[0].stage,4);
const reload=fair.restore(JSON.parse(JSON.stringify(farm)));
assert.deepEqual(reload,farm);
assert.equal(fair.tend(reload,0),'pick');
assert.equal(fair.tend(reload,0),'');
assert.equal(reload.picked,1);
for(let i=0;i<8;i++)fair.deliver(reload,delivery());
assert.ok(reload.plots.every(p=>p.stage===4));
console.log('PASS seven events, colour matching, missed and partial deliveries, saving, growth and picking');
