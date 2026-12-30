'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
const s=T.newGame(),g=s.goose,e=s.trip,w=s.wonders,v=w.vaults;
function run(n){for(let i=0;i<n;i++)s.tick(.025);}
function place(p,u,z,y=0){
  e.flight=false;e.roof.reset();s.walk(0,0);s.life.dive=0;
  Object.assign(g,{x:p.x+u,z:p.z+z,speed:0,honk:0,route:[]});
  if(y)Object.assign(e.roof,{on:true,y:p.base+y+.018});
  s.tick(.025);
}
function walk(p,x,z,quiet=false){
  x+=p.x;z+=p.z;
  for(let n=0;n<1120;n++){
    const d=Math.hypot(x-g.x,z-g.z);
    if(d<.12){s.walk(0,0,false,quiet);return;}
    s.walk((x-g.x)/d,(z-g.z)/d,false,quiet);s.tick(.025);
  }
  assert.fail(p.label+' stuck at '+(g.x-p.x)+','+(g.z-p.z)+' aiming for '+(x-p.x)+','+(z-p.z));
}
function reachable(p){
  const queue=[[0,16]],seen=new Set(),code=(u,v)=>u*128+v;
  seen.add(code(0,16));
  for(const [x,z] of queue){
    for(const [u,v] of [[x-1,z],[x+1,z],[x,z-1],[x,z+1]]){
      if(Math.abs(u)>45||v< -72||v>23||seen.has(code(u,v))||s.map.blocked(p.x+u,p.z+v))continue;
      seen.add(code(u,v));queue.push([u,v]);
    }
  }
  const h=p.hall;
  const targets=[[h.mx,h.mz],...h.shafts.map(t=>[t.u,t.v]),...h.walks.filter(a=>!a.pts[0][2]).map(a=>a.pts[0]),...h.stations.filter(q=>!q.y).map(q=>[q.u,q.v])];
  for(const [x,z] of targets)assert(seen.has(code(x,z)),p.label+' cannot reach '+x+','+z);
}
const floors=new Set();
for(const p of W.front.list){
  const h=p.hall;
  reachable(p);
  floors.add(JSON.stringify(h.walks.map(a=>a.pts)));
  for(const t of h.shafts){
    const dir=[-1,1].find(d=>{for(let i=0;i<t.r+2;i+=.25)if(s.map.blocked(p.x+t.u,p.z+t.v+i*d))return false;return true;});
    assert(dir,p.label+' blocked entrance '+t.i);
    place(p,t.u,t.v+dir*(t.r+1.82));
    walk(p,t.u,t.v);
    assert.equal(s.nearest()?.word,'升塔',p.label+' tower '+t.i);
    s.use();run(185);
    assert(e.roof.on&&Math.abs(e.roof.y-p.base-t.level)<.1,p.label+' lift '+t.i);
    assert(v.views.has(p.j+'-'+t.i));
    if(!t.i){
      e.skill(false);run(14);
      assert(e.flight&&e.roof.y>p.base+t.level&&e.roof.y<p.base+t.level+2,'inside the upper gallery');
      e.skill(false);run(22);assert(e.roof.on);
    }
    walk(p,t.u+2.45,t.v);
    assert(e.roof.on&&Math.abs(e.roof.y-p.base-t.level)<.1);
    walk(p,t.u,t.v);s.use();run(185);
    assert.equal(e.roof.y,null,p.label+' descent');
    if(!t.i){
      e.skill(false);run(14);
      assert(e.flight&&e.roof.y<p.base+2,p.label+' ground-floor flight');
      e.skill(false);run(32);assert.equal(e.roof.y,null);
    }
  }
  for(const route of h.walks){
    const start=route.pts[0];
    if(start[2]===0)place(p,...start);
    else { // Reach branches by following the corresponding main path.
      place(p,...h.walks[0].pts[0]);
      for(const pt of h.walks[0].pts.slice(1)){
        walk(p,pt[0],pt[1]);if(pt[0]===start[0]&&pt[1]===start[1])break;
        if(p.j===3&&pt[0]===-12)break;
      }
      walk(p,...start.slice(0,2));
    }
    const path=route.pts.slice(1).concat(route.pts.slice(0,-1).reverse());
    for(const [x,z,y] of path){
      walk(p,x,z);
      assert(Math.abs((e.roof.y??p.base)-p.base-y)<.22,p.label+' '+x+','+z+' height '+(e.roof.y-p.base)+' expected '+y);
    }
  }
  if(p.j===12){
    place(p,30,h.z+26);walk(p,30,h.z);walk(p,h.gallery.u,h.z);
    walk(p,h.gallery.u,h.gallery.end+1.1);
    assert(e.roof.on&&Math.abs(e.roof.y-p.base-h.y)<.1,'balcony');
    const resumed=T.newGame();assert(resumed.restore(JSON.parse(JSON.stringify(s.save()))));
    resumed.tick(.025);assert(Math.abs(resumed.trip.roof.y-e.roof.y)<.04);
    walk(p,h.gallery.u,h.z);walk(p,-30,h.z);walk(p,-30,h.z+26);
    assert.equal(e.roof.y,null,'descent');
    place(p,0,h.z+4);walk(p,0,h.z-4);assert.equal(e.roof.y,null);
    place(p,h.x+6,-62);walk(p,h.x+6,-68);
  }
  place(p,h.mx,h.mz);assert.equal(s.nearest()?.word,'拓印',p.label);
  s.use();assert(w.seals.has(p.j)&&s.notebook.cards.has('vault'+p.j));
  assert.equal(w.stage[p.j],0);assert.notEqual(w.near()?.word,'拓印');
  if(p.j===12){
    e.skill(false);run(14);
    assert(e.flight&&e.roof.y>p.base+1&&e.roof.y<p.base+4,p.label+' sheltered flight');
    e.skill(false);run(30);assert.equal(e.roof.y,null);
  }
  console.log(p.label,h.shafts.length,h.walks.length);
}
assert.equal(floors.size,16);
const save=JSON.parse(JSON.stringify(s.save())),copy=T.newGame();
assert(copy.restore(save));
assert.equal(copy.wonders.seals.size,16);assert.equal(copy.wonders.vaults.views.size,v.views.size);
delete save.wonders.seals;delete save.wonders.vaults;
assert(copy.restore(save));assert.equal(copy.wonders.seals.size+copy.wonders.vaults.views.size,0);
console.log('16 layouts, '+v.views.size+' towers, gallery routes and saved rubbings passed.');
