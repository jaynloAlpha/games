// Deterministic steering through the same step() used by touch and keyboard.
const assert = require('node:assert/strict');
const river = require('../games/fruit-drift/river.js');
const voyage = require('../games/fruit-drift/voyage.js');

function drive(lane,dt) {
  const run=river.createOrchard(()=>.36);
  const events=[];
  let forkTime=0;
  while (run.distance<612 && !run.ended) {
    const m=run.distance;
    const target=m<22 ? -.41 : m<93 ? .44 : m<196 ? lane*.57 :
      m<212 ? (lane>0 ? .79 : -.57) : m<223 ? lane*.56 :
      m<310 ? .47 : m<322 ? -.29 : m<360 ? .57 : m<409 ? -.53 :
      m<486 ? voyage.firefly(m+4) : m<527 ? -.56 : m<585 ? .56 : -.58;
    river.step(run,dt,Math.max(-1,Math.min(1,(target-run.x)*4.7)));
    if (m>130 && m<156) {
      assert.ok(run.x*lane>.4,'boat crossed the island');
      forkTime+=dt;
    }
    for (const event of run.events) events.push({...event,d:m});
    run.events.length=0;
    assert.ok(Number.isFinite(run.speed+run.x+run.lift));
    assert.ok(run.speed<=21 && run.lift>=0);
    if (run.distance>110 && run.distance<161) assert.equal(run.fork||lane,lane);
    for(const q of run.lessons) {
      if(m<q.at-25 || m>q.at+4) continue;
      assert.ok(run.boost<.05,'quiz rushed');
      assert.ok(!run.things.some(t=>t.bonus && Math.abs(t.at-q.at)<10));
    }
  }
  const has=(type,lo=0,hi=612)=>events.some(e=>e.type===type && e.d>=lo && e.d<=hi);
  assert.ok(!run.ended);
  assert.equal(run.course.lane,lane);
  assert.ok(run.course.delivered && run.course.bonus);
  assert.ok(has('current') && has('streak') && has('surf'));
  assert.ok(events.some(e=>e.type==='fruit' && e.thing.bonus));
  assert.equal(has('secret'),lane>0);
  assert.equal(has('jump',180,189),lane>0);
  assert.ok(has('jump',227,230) && has('land',233,242));
  assert.ok(has('fruit',301,343) && has('fruit',419,485));
  assert.ok(has('jump',560,566) && has('land',566,590));
  assert.ok(run.bestChain>=8);
  return forkTime;
}

for (const hz of [20,30,60]) {
  const left=drive(-1,1/hz),right=drive(1,1/hz);
  assert.ok(left>right+.5);
  console.log('PASS',hz,'Hz, both branches, surf, quizzes, falls, night, ice');
}

// The same rock must pay out only once, and only after a clean pass.
for (const x of [.258,.04,.72]) {
  const run=river.createOrchard();
  run.things=[{at:4,x,type:'rock',bank:0}];
  run.chain=6;
  run.lastCatch=0;
  for(let i=0;i<70;i++) river.step(run,1/60,0);
  assert.equal(run.skims,x===.258 ? 1 : 0);
  assert.equal(run.health<3,x===.04);
  assert.equal(run.chain,x===.04 ? 0 : 6);
}
assert.ok(Math.abs(voyage.descent(612)-voyage.descent(611.999))<.001);
console.log('PASS near miss, hit, chain reset and seamless elevation');
