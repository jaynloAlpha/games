'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const dir=path.resolve(__dirname,'../../games/honk-trail');
for(const f of ['world','wild','townships','chapter','life','districts','expedition','simulation'])require(path.join(dir,f+'.js'));
const T=globalThis.Trail,W=T.wild,G=globalThis.THREE=require(path.join(dir,'vendor/three-0.149.0.min.js'));
require(path.join(dir,'valley-view.js'));
let buildings=0,samples=0,residents=0,animals=0,stops=0;
for(const b of W.towns){
  assert.ok(b.w*b.h>=76*52&&b.w*b.h<=76*52*5);
  const sim=T.newGame(),g=sim.goose,e=sim.trip,dt=.025;
  const advance=n=>{for(let i=0;i<n;i++)sim.tick(dt);};
  const load=sim.save();load.x=b.p.x;load.z=b.p.z;
  assert.ok(sim.restore(load));advance(2);
  const hood=e.towns.street;
  assert.equal(hood.b,b);
  assert.ok(hood.neighbours.length>=10&&hood.fauna.length>=4);
  residents+=hood.neighbours.length;animals+=hood.fauna.length;
  for(const q of b.houses){
    const y=T.land(q.x,q.z);
    assert.ok(W.solid(q.x,q.z,.31));
    assert.ok(!T.wet(q.x,q.z));
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const x=q.x+q.c*i*q.w/6+q.s*j*q.d/6,z=q.z+q.c*j*q.d/6-q.s*i*q.w/6;
      assert.ok(Math.abs(T.land(x,z)-y)<.004,'footing '+q.model);
      samples++;
    }
    buildings++;
  }
  for(const p of b.stops){
    assert.ok(!e.jump(p));
    const route=sim.map.path(b.p,p);
    assert.ok(route.length&&T.dist(route.at(-1),p)<.1,p.label);
    e.aim(p);
    for(let i=0;i<1520&&(T.dist(g,p)>2.4||e.flight);i++)sim.tick(dt);
    assert.ok(!e.flight&&T.dist(g,p)<2.42,'arrive '+p.label);
    advance(4);
    switch(p.task){
      case 'still':advance(66);break;
      case 'quiet':sim.walk(0,0,false,true);advance(4);sim.walk(0,0);break;
      case 'call':sim.honk();break;
      case 'wing':sim.life.ability();break;
      case 'run':sim.walk(1,0,true);advance(5);sim.walk(0,0);break;
      default:sim.use();
    }
    advance(3);
    assert.ok(e.lit.has(p.id),p.label+' '+p.task);
    const copy=T.newGame();
    assert.ok(copy.restore(JSON.parse(JSON.stringify(sim.save()))));
    assert.ok(copy.trip.jump(p),p.label);
    assert.ok(T.dist(copy.goose,p)<2.4);
    stops++;
  }
  console.log('OK',b.p.label,b.w+'x'+b.h,(b.w*b.h/3952).toFixed(2),b.houses.length,b.stops.map(p=>p.label).join(' '));
}
console.log({buildings,samples,residents,animals,stops});
for(const side of [-1,1]){
  for(let z=24;z<29.6;z+=.0625)assert.ok(T.wet(T.stream(z*side),z*side));
  for(let x=-9;x<3;x+=.125){
    let y=T.land(x,25*side);
    for(let z=25;z<=32;z+=.125){
      const v=T.land(x,z*side);
      assert.ok(Math.abs(v-y)<.29,'bank slope '+[x,z*side,v-y]);y=v;
    }
  }
}
const scene=new G.Scene(),game=T.newGame(),sky=T.atmosphere(scene,game);
game.life.weather='彩虹';game.life.rain=1;
const bow=scene.getObjectByName('After rain');
sky(1,1,false,1920,910,1);
const start=bow.position.clone();
for(const [w,h] of [[1920,910],[390,844],[2560,720]]){
  game.goose.x+=4;game.goose.z-=1;
  sky(4,1,false,w,h,1);
  assert.ok(bow.visible&&bow.position.equals(start));
  for(const m of scene.children.filter(x=>x.isPoints||x.isLineSegments)){
    const xy=m.geometry.attributes.position,quad=new Set();
    let minX=1,minY=1,maxX=-1,maxY=-1;
    for(let k=0;k<m.geometry.drawRange.count;k++){
      const x=xy.getX(k),y=xy.getY(k);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      quad.add(Math.sign(x)+','+Math.sign(y));
    }
    assert.equal(quad.size,4);
    assert.ok(maxX-minX>1.61&&maxY-minY>1.61,'weather coverage '+w+' '+h);
  }
}
game.life.weather='晴';sky(6,0,false,1440,900,1);assert.ok(!bow.visible);
console.log('OK both spring banks, stationary rainbow, rain and fireflies at three aspect ratios');
