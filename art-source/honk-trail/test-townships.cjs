'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const dir=path.resolve(__dirname,'../../games/honk-trail');
for(const f of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require(path.join(dir,f+'.js'));
const T=globalThis.Trail,W=T.wild,G=globalThis.THREE=require(path.join(dir,'vendor/three-0.149.0.min.js'));
require(path.join(dir,'valley-view.js'));
let buildings=0,samples=0,residents=0,animals=0,stops=0,doors=0,paving=0;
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
  const {lodge}=b;
  assert.ok(!b.trees.some(q=>Math.abs(q.x-lodge.x)<5.56&&Math.abs(q.z-lodge.z)<5.16),'canopy '+b.p.label);
  assert.ok(W.solid(lodge.x,lodge.z,.31));
  assert.ok(new Set(b.houses.map(q=>q.model)).size>=4);
  // Sample the same triangles as a walking player, including the outside
  // edges of the paving. The right-hand door is offset from the counter.
  for(const q of b.buildings){
    const height=T.floor(q.x,q.z);
    const at=(u,v)=>[q.x+q.c*u+q.s*v,q.z+q.c*v-q.s*u];
    for(let j=-7;j<=7;j++)for(let k=-5;k<=8;k++){
      const u=q.w*j/7,v=q.size*3.57*k/8;
      assert.ok(Math.abs(T.floor(...at(u,v))-height)<.004,b.p.label+' '+q.model+' porch');
      paving++;
    }
    const gate=q.model==='Workshop'?1.59*q.size:0;
    for(let k=0;k<12;k++)assert.ok(!W.solid(...at(gate,2.84*q.size+.13*k),.32),b.p.label+' door');
    assert.ok(W.footing(...at(gate,2.55*q.size))-height>.175,'step '+q.model);
    assert.equal(W.footing(...at(gate,3.88*q.size)),height);
    doors++;
  }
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
console.log({buildings,samples,residents,animals,stops,doors,paving});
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
  for(const flying of [false,true])for(const snow of [0,.52,1]){
  game.trip.flight=flying;
  game.goose.x+=4;game.goose.z-=1;
  sky(flying?11:4,1,snow,w,h,1);
  assert.equal(scene.getObjectByName('Sky snow').visible,!!snow);
  assert.equal(scene.getObjectByName('Sky rain').visible,true);
  assert.ok(bow.visible&&bow.position.equals(start));
  for(const m of scene.children.filter(x=>x.visible&&(x.isPoints||x.isLineSegments))){
    const xy=m.geometry.attributes.position,quad=new Set();
    let minX=1,minY=1,maxX=-1,maxY=-1;
    const bins=new Set(),count=m.geometry.drawRange.count;
    assert.ok(Number.isFinite(count)&&count>0&&count<=xy.count);
    for(let k=0;k<count;k++){
      const x=xy.getX(k),y=xy.getY(k);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      quad.add(Math.sign(x)+','+Math.sign(y));
      if(Math.abs(x)<1&&Math.abs(y)<1)bins.add(Math.floor((x+1)*2)+4*Math.floor((y+1)*2));
    }
    assert.equal(quad.size,4);
    if(m.name==='Sky rain'||m.name==='Sky snow')assert.equal(bins.size,16,m.name+' failed at '+[flying,w,h,snow]);

    assert.ok(maxX-minX>1.61&&maxY-minY>1.61,'weather coverage '+w+' '+h);
  }
  }
}
// Density changes should only add/remove particles, never move the rest.
game.trip.flight=false;sky(5,1,.81,1440,900,1);
const particles=['Sky rain','Sky snow'].map(name=>scene.getObjectByName(name).geometry.attributes.position);
const stationary=particles.map(pos=>pos.array.slice(0,180));
game.trip.flight=true;game.life.rain=.45;sky(5,1,.81,1440,900,1);
particles.forEach((pos,j)=>assert.deepEqual(pos.array.slice(0,180),stationary[j]));
game.life.weather='晴';sky(6,0,false,1440,900,1);assert.ok(!bow.visible);
console.log('OK both spring banks, stationary rainbow, rain, snow and fireflies in flight and on foot at three aspect ratios');
