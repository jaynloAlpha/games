'use strict';
// Exercise controls through the simulation, independently of render quality.
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}

require('../../games/honk-trail/fabric-view.js');

function pull(rush){
  const s=T.newGame(),f=s.frolic;
  at(s,f.cloth,.51);s.use();assert(f.tug);
  s.walk(1,0,rush);run(s,.74);s.walk(0,0);
  assert(!f.tug&&f.spill>20);
  assert.equal(f.fabric.clean,rush);
  assert.equal(s.life.active('crash')>0,!rush);
  assert.equal(s.done.has('crash'),!rush);
  assert.equal(f.loose.filter(q=>q.type==='linen').length,1);
  run(s,.42);at(s,f.fabric.runner(),0,.5);s.use();
  assert.equal(f.fabric.carried().type,'linen');
  return s;
}

{
  const s=pull(false),f=s.frolic,F=f.fabric;
  at(s,s.sites.tub,0,1.19);assert.equal(s.nearest().frolic,'soak');
  const drag=F.drag();s.use();assert(F.drag()>drag);
  assert(F.press>0&&F.contact===f.carry&&F.x===s.sites.tub.x);
  const back=copy(s),q=back.frolic.carry;
  assert.equal(q.damp,1);
  const fire=back.trip.road.hearths[0];
  at(back,fire,0,1.49);assert.equal(back.nearest().frolic,'smother');
  back.use();assert(fire.doused>11&&q.damp<.39);
  assert.equal(back.frolic.fabric.z,fire.z);
  assert.equal(copy(back).trip.road.hearths[0].doused,12);
  back.use();assert(!back.frolic.carry);
  run(back,.9);assert(back.frolic.fabric.runner()&&!back.frolic.fabric.press);
}
{
  const s=pull(true),f=s.frolic;
  assert(copy(s).frolic.fabric.clean);
  at(s,{x:-3.5,z:13});assert.equal(f.carry.damp,1);
  at(s,{x:-9,z:18});assert(f.carry.damp<1);
  s.life.spread();assert(f.fabric.wind>.7);
  s.life.rain=1;f.fabric.tick(.5);assert.equal(f.carry.damp,1);
  const empty=T.newGame(),old=s.save();
  delete old.frolic.fabric;delete old.frolic.carry.damp;
  assert(empty.restore(old));assert.equal(empty.frolic.fabric.wet(empty.frolic.carry),0);
}
{
  const s=T.newGame(),g=s.goose,f=s.frolic,F=f.fabric;
  at(s,s.items.sheet,0,-.74);
  const n={yaw:Math.PI,x:g.x,z:g.z+2.7};
  assert(F.screen(n));n.x+=3;assert(!F.screen(n));
  s.use();assert.equal(g.holding,s.items.sheet);
  at(s,{x:-9,z:18},0,-.1);
  g.yaw=0;s.walk(0,0,false,true);run(s,.36);
  Object.assign(n,{x:g.x,z:g.z+2.7});
  assert(F.lift>.8&&!s.see(n,g));
  g.yaw=Math.PI;assert(s.see(n,g));
  g.yaw=0;s.honk();assert(!F.screen(n));
  s.walk(0,0);run(s,1.1);
  at(s,f.cart,0,2);s.honk();run(s,1.6);
  const apples=f.loose.filter(q=>q.type==='apple');
  assert.equal(apples.length,4);
  for(const a of apples){
    at(s,a,0,.48);s.walk(0,0,false,true);run(s,.13);s.walk(0,0);
  }
  assert.equal(F.load(g.holding),3);
  assert.equal(f.loose.filter(q=>q.type==='apple').length,1);
  const back=copy(s);assert.equal(back.goose.holding.fruit,3);
  at(back,back.frolic.cart,0,1.25);assert.equal(back.nearest().frolic,'unload');
  back.use();assert.equal(back.frolic.cart.restored,3);assert.equal(back.goose.holding.fruit,0);
  at(s,s.sites.oven,0,1.5);assert.equal(s.nearest().frolic,'pie');s.use();
  assert.equal(s.life.batch,s.items.pie);assert.equal(f.cart.restored,0);
  assert.equal(g.holding.fruit,2);
  at(s,{x:-9,z:18});s.walk(0,0,false,true);s.nip();run(s,.15);s.walk(0,0);
  assert.equal(g.holding.fruit,0);assert.equal(f.loose.filter(q=>q.shaken).length,2);
  at(s,s.sites.pole,0,1.3);s.use();assert.equal(s.items.sheet.target,'pole');assert(s.done.has('pull'));
}

{
  // A wet sheet sheds water on first contact only. The goose can shake it off.
  const s=T.newGame(),q=s.items.sheet;
  at(s,q,0,-.91);q.damp=1;
  s.walk(0,1);run(s,.23);
  assert(s.frolic.fabric.flutter>.5&&s.body.water>.28&&s.frolic.fabric.scarf>.2);
  s.walk(0,0);run(s,.2);assert(s.body.water<.33&&q.damp<.82);
  s.life.spread();assert(s.body.shake>0&&!s.body.water);
}

// Mobile and desktop resolutions share the same anchors and contact constraints.
for(const [nx,ny,hz] of [[6,9,20],[6,9,30],[8,14,48]]){
  const a=T.fabricGrid(nx,ny,1.07,1.64);
  for(let i=0;i<a.n;i++){
    const k=i%(nx+1),j=Math.floor(i/(nx+1));
    a.goal.set([k*1.07/nx,1.5-j*1.64/ny,0],3*i);
    a.mass[i]=!j&&(!k||k===nx)?0:1;
    a.support[i]=.02;
  }
  a.reset();const ball={x:.51,y:.49,z:.09,r2:.14};
  for(let f=0;f<180;f++){
    a.goal[2]=Math.sin(f*.05)*.25;
    a.step(1/hz,hz===48?3:2,8,144,.81,ball);
    assert.equal(a.p[2],a.goal[2]);
    for(let i=0;i<a.n;i++){
      const x=a.p[i*3],y=a.p[i*3+1],z=a.p[i*3+2];
      assert(Number.isFinite(x+y+z)&&Math.abs(x)+Math.abs(y)+Math.abs(z)<6);
      assert(y>=a.support[i]);
      assert((x-ball.x)**2+(y-ball.y)**2+(z-ball.z)**2>=ball.r2-.00001);
    }
  }
}
console.log('OK fabric supports, friction, gust, wetness, fire, stealth, fruit, laundry and saves');
