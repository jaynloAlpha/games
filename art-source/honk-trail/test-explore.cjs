'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
const trace=['time_s,pull,lid_rad,rise'];
function run(s,n){for(let i=0;i<n;i++)s.tick(dt);}
function approach(s,p){
  s.go(T.pos(p.x,p.z));
  for(let i=0;i<280&&T.dist(s.goose,p)>.064;i++)s.tick(dt);
  assert.ok(T.dist(s.goose,p)<.1,p.id+' reachable '+T.dist(s.goose,p));run(s,2);
}
function visit(p){
  const s=T.newGame();
  assert.ok(!s.map.blocked(p.x,p.z));
  assert.ok(s.restore({...s.save(),x:p.x,z:p.z}));run(s,2);
  return s;
}
function reload(s){
  const other=T.newGame();
  assert.ok(other.restore(JSON.parse(JSON.stringify(s.save()))));run(other,3);
  return other;
}
// Procedural ruins are separate from the imported roof library. Check the
// final bank and its triangulation, including the village's south tile seam.
{
  const s=T.newGame();
  function mesh(x,z){
    const step=Math.abs(x)<48&&Math.abs(z)<32?.25:1;
    const u=Math.floor(x/step)*step,v=Math.floor(z/step)*step;
    const dx=(x-u)/step,dz=(z-v)/step;
    function height(x,z){
      if(Math.abs(z)===32){
        const i=Math.floor(x),f=x-i;
        return (1-f)*T.land(i,z)+f*T.land(i+1,z);
      }
      return T.land(x,z);
    }
    const b=height(u+step,v),c=height(u,v+step);
    return dx+dz<=1?(1-dx-dz)*height(u,v)+dx*b+dz*c:
      (dx+dz-1)*height(u+step,v+step)+(1-dz)*b+(1-dx)*c;
  }
  let count=0;
  for(const p of W.remains)for(const a of p.walls){
    count++;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const x=p.x+(a.x+a.w*i/2)*p.scale,z=p.z+(a.z+a.d*j/2)*p.scale;
      const label=a.type+' at '+x+','+z;
      assert(Math.abs(T.land(x,z)-p.base)<.025,'grade '+label);
      assert(Math.abs(mesh(x,z)-p.base)<.04,'mesh '+label);
      assert(s.map.blocked(x,z,false,.02),'collision '+label);
    }
  }
  const gate=W.remains.find(p=>p.j===11);
  assert(s.map.clear(T.pos(gate.x,28),T.pos(gate.x,35),true));
  assert(!s.map.sight(T.pos(10.3,29),T.pos(10.3,34)));
  console.log('OK '+count+' ruin footings and lakeside gate');
}
function openBox(s,a){
  const f=s.trip.explore;
  assert.ok(f.unlocked(a));
  s.go(a.box,true);
  for(let i=0;!f.opening&&i<280;i++)s.tick(dt);
  assert.ok(f.opening,'open '+a.j);
  const start={...s.goose};
  s.walk(1,0);
  for(let i=0;i<82;i++){
    if(i===18)s.walk(0,0);
    if(a.j===12){
      const t=i*dt,{pull,lid,glint}=T.unlatch(t);
      trace.push([t,pull,lid,glint].join(','));
      if(i<16)assert.equal(lid,0);
      if(i>50)assert.ok(Math.abs(lid-1.94)<.04);
    }
    s.tick(dt);
  }
  assert.ok(T.dist(start,s.goose)<.001);
  assert.ok(f.badges.has(a.j)&&!f.opening&&!s.actions().includes(a.box));
  const restored=reload(s),copy=restored.trip.explore;
  assert.equal(copy.display,a.j);assert.ok(copy.badges.has(a.j)&&copy.unlocked(copy.vaults[a.j]));
  copy.wear(a.j);assert.equal(copy.display,-1);
  copy.wear(a.j);assert.equal(copy.display,a.j);
  if(a.j===12)assert.deepEqual(copy.vaults[12].flow,[1,1,1]);
  if(a.j===13)assert.equal(copy.vaults[13].key,2);
  if(a.j===15)assert.ok(!copy.vaults[15].ropes.some(Boolean));
}
for(const p of W.relics){
  const s=T.newGame(),g=s.goose,f=s.trip.explore;
  s.trip.aim(p);let n=0;
  while(n<1250&&T.dist(g,p)>1.76){s.tick(dt);assert.equal(s.trip.flight,false);n++;}
  assert.ok(n<1250,p.label+' approach');
  const a=f.vaults[12+p.i];
  assert.ok(f.local===a&&!f.unlocked(a));
  const [box,b,c,d]=a.steps;
  assert.ok(s.map.blocked(box.x,box.z));
  assert.ok(!f.badges.has(a.j));
  if(p.i===0){
    for(const [q,count] of [[b,1],[c,3],[d,3]]){
      approach(s,q);assert.ok(!f.unlocked(a));
      for(let i=0;i<count;i++){s.use();run(s,7);}
    }
  }else if(p.i===1){
    s.life.ability();run(s,5);assert.ok(!s.trip.flight);assert.equal(a.key,0);
    approach(s,b);s.use();assert.equal(a.key,0);
    s.life.ability();run(s,24);assert.equal(a.key,1);s.use();run(s,10);
  }else if(p.i===2){
    approach(s,b);s.honk();run(s,40);
    assert.ok(!f.unlocked(a));s.honk();run(s,32);
  }else{
    approach(s,b);s.life.ability();run(s,8);
    assert.deepEqual(a.ropes,[false,true]);
    approach(s,c);run(s,8);
  }
  openBox(s,a);
  console.log('OK walk',p.label,n*dt,'s, puzzle and treasure');
}
// A player who solved the old trials can return to all twelve rewards.
for(const [j,p] of W.riddles.entries()){
  const s=T.newGame(),file=s.save();
  delete file.expedition.finds;file.expedition.lit.push(p.id);
  Object.assign(file,{x:p.x,z:p.z+2.72});
  assert.ok(s.restore(file));run(s,4);
  const a=s.trip.explore.vaults[j];
  assert.ok(s.actions().includes(a.box));openBox(s,a);
}
for(const p of W.lookouts){
  const s=visit(p);s.use();run(s,3);
  assert.ok(s.trip.explore.panorama>0);s.walk(1,0);run(s,4);
  assert.equal(s.trip.explore.panorama,0);
  assert.ok(reload(s).trip.explore.seen.has(p.i));
}
console.log('OK legacy 12, all 8 lookouts, walk to exit, wear and remove');
const samples=new Map(),ranges=[];
let water;
for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
  const cell=W.cell(i,j),x=cell.x+16,z=cell.z+16;
  for(const q of cell.finds){
    if(q.wet)water=q;
    else if(!samples.has(q.token))samples.set(q.token,q);
  }
  if(W.edge(x,z)<22||W.inTown(x,z,10))continue;
  let d=Infinity;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    for(const q of W.cell(a,b).finds)d=Math.min(d,T.dist({x,z},q));
  }
  ranges.push(d);
}
ranges.sort((a,b)=>a-b);
assert.equal(samples.size,48);
assert.ok(ranges[Math.floor(ranges.length*.95)]<22);
for(const q of samples.values()){
  const s=visit(q),f=s.trip.explore;
  assert.ok(!f.samples.has(q.token));
  if(q.k===1)s.honk();
  else if(q.k===2)s.life.ability();
  else if(q.k===3)s.walk(0,0,false,true);
  else if(q.k===4)s.walk(1,0,true);
  else s.use();
  run(s,29);
  assert.ok(f.samples.has(q.token),q.label);
  assert.ok(reload(s).trip.explore.samples.has(q.token));
}
assert.ok(water);
const s=visit(water);s.life.ability();run(s,2);
assert.ok(s.trip.explore.samples.has(water.token));
console.log('OK 48 regional specimens, diving, 95th percentile distance at',ranges.length,'tile centres in the inner valley',ranges[Math.floor(ranges.length*.95)].toFixed(1),'m');
if(process.argv[2])fs.writeFileSync(process.argv[2],trace.join('\n')+'\n');
