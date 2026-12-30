'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
function tick(s,n){for(let i=0;i<n;i++)s.tick(.025)}
function reload(data){
  const s=T.newGame();assert(s.restore(JSON.parse(JSON.stringify(data))));return s;
}
const base=T.newGame().save();
let save=base;
for(let day=0;day<8;day++){
  const s=reload({...base,starfall:save.starfall,notebook:save.notebook,time:330+day*480});
  for(let i=0;i<2400&&!s.starfall.fall;i++)s.tick(.025);
  const p=s.starfall.fall;
  assert(p&&p.age===0,'missed night '+day);
  assert(!s.map.blocked(p.x,p.z)&&!s.map.wet(p.x,p.z));
  assert(s.map.clear(s.goose,p,false));
  assert(!s.actions().includes(p));
  const v=reload(s.save()),a=v.starfall,q=a.fall;
  assert.equal(q.x,p.x);assert.equal(q.z,p.z);assert.equal(q.i,p.i);
  tick(v,94);
  assert(v.actions().includes(q));
  if(!day){
    const resumed=reload({...v.save(),time:875});
    tick(resumed,51);assert.equal(resumed.starfall.fall.x,q.x);
    assert.equal(resumed.starfall.fall.z,q.z);
    assert.equal(resumed.starfall.found.size,0);
  }
  v.honk();assert(a.pulse>0);
  v.go(q,true);tick(v,210);
  assert(!a.fall);assert.equal(a.found.size,day+1);
  assert.equal(v.notebook.cards.get('skystone'+q.i).group,4);
  a.take(q);tick(v,271);assert(!a.fall);
  save=v.save();
}
const sky=reload(save);
sky.honk();assert(sky.starfall.show>0);
const bad=reload({...save,starfall:{found:[-1,0,0,8,'3'],fall:{x:1e7,z:33,i:1}}});
assert.deepEqual([...bad.starfall.found],[0]);assert(!bad.starfall.fall);
const day=reload(base);tick(day,600);assert(!day.starfall.fall);

// Sample oriented footprints, not just centre points. A submerged street
// intentionally lies below the surface and has its own diving test.
for(const b of T.roofs.buildings){
  const {x,z,c,s,size}=b,level=T.floor(b.base.x,b.base.z);
  const a=b.eaves;
  if(a?.barrel){
    const points=[[a.barrel,a.back],[-a.barrel,a.back]];
    if(a.logs)points.push([a.logs,-.18]);
    for(const [u,v] of points){
      const px=x+(u*c+v*s)*size,pz=z+(v*c-u*s)*size;
      assert(T.roofs.yardBlocked(px,pz,0));
      assert(day.map.blocked(px,pz));
      assert(Math.abs(T.land(px,pz)-level)<.08);
    }
  }
  // The two fishing houses rest on timber above an open channel. Check
  // their full footprint on the boards and the supports down to the bed.
  if(b.stilts){
    const deck=b.stilts,bay=W.ways[8];
    assert(bay.decks.includes(deck));
    assert.equal(deck.rows.length,2);
    for(const {u,posts,embed} of deck.rows){
      assert.equal(posts.length,3);
      for(const v of posts){
        const px=bay.x+u,pz=bay.z+v,bed=T.land(px,pz);
        assert(embed>=.3&&bed-embed<level-.156);
        assert(Math.abs(u-deck.u)<deck.w&&Math.abs(v-deck.v)<deck.d);
        assert(W.crossing(px,pz)>=level);
      }
    }
  }
  const w=b.w||2.7*size,d=b.d||2*size;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const u=w*i/4,v=d*j/4;
    const px=x+u*c+v*s,pz=z+v*c-u*s;
    const h=b.stilts?W.crossing(px,pz):T.land(px,pz);
    assert(h!==null);
    assert(Math.abs(h-level)<.045,b.model+' at '+[x,z]+' gap '+(h-level));
  }
}
for(const town of W.towns){
  for(const q of town.props){
    assert(!town.buildings.some(b=>T.inside(b,q.x,q.z)),q.model);
  }
  assert.equal(town.trees.length,town.props.filter(q=>q.model.startsWith('Tree')).length);
}
for(const p of W.trailSites.filter(p=>p.kind==='spring')){
  assert(T.land(p.x,p.z)<W.trailPool(p.x,p.z));
  assert(T.land(p.x,p.z+3.12)>W.trailPool(p.x,p.z));
  assert(day.map.clear(p.landing,p,false),'open approach to spring '+p.id);
  for(const r of W.springRocks[p.variant]){
    const x=p.x+r.x,z=p.z+r.z;
    assert(day.map.blocked(x,z),p.id+' walk through '+r.kind);
    assert(T.roofs.surface(x,z)>=p.base+(r.y+r.h)-.01,p.id+' drop through '+r.kind);
  }
}
console.log('OK eight distinct falls, fixed landings, recovery, collection and '+T.roofs.buildings.length+' building footprints');
