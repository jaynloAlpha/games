'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild;
function advance(s,t=.6){for(let i=0;i<t*50;i++)s.tick(.02);}
const routes=[
 ['Lpool0','Jvalve0','Achain0','Hsplit0','Twheel0','Rvalve0','Hsplit0','Vchest0'],
 ['Lhorn1','Jscore0','Thorn2','Rscore1','Hbell2','Hbell1','Hbell0','Hbell2','Hbell1','Aecho0','Vchest0'],
 ['Lfan0','Jsail0','Afan0','Rpod0','Tbasket0','Hsoil0','Jsail0','Lfan0','Vchest0']
];
for(const site of T.caveSites){
  let s=T.newGame(),c=s.cave;
  s.trip.aim(site);advance(s,9);
  assert.equal(s.nearest()?.id,site.id,JSON.stringify([site.id,s.goose.x,s.goose.z,s.trip.roof.y]));
  s.use();assert.equal(c.active,site);
  assert.equal(c.route(c.nodes.V).length,0);
  for(const id of routes[site.i]){
    const p=c.actions().find(p=>p.id===id);
    assert(p,id);
    assert(c.route(p).length,c.hint()+id+' at '+s.goose.x+' '+s.goose.z+' flags '+c.state.flags);
    s.go(p,true);
    for(let i=0;i<1200&&(s.goose.route.length||c.opening);i++)s.tick(.02);
    advance(s,.58);
    if(id==='Tbasket0'){assert(c.ferry>0&&!c.route(c.nodes.H).length);advance(s,2.42);}
    if(id==='Jsail0'&&c.has(256))assert(!c.route(c.nodes.V).length);
    if(id==='Lfan0'&&c.gust){assert(!c.route(c.nodes.V).length);advance(s,2.71);}
    assert.equal(c.last?.id,id,c.hint()+id+' at '+s.goose.x+' '+s.goose.z);
    if(id==='Hbell2'&&!c.state.song)assert(!c.has(16));
    if(id==='Rpod0'||id==='Achain0'||id==='Rscore1'){
      const data=JSON.parse(JSON.stringify(s.save()));
      s=T.newGame();assert(s.restore(data));c=s.cave;assert.equal(c.active,site);assert(c.pass(s.goose.x,s.goose.z));
      assert.equal(c.seed,site.i===2);
    }
  }
  assert(c.done(site.i));assert(!c.actions().some(p=>p.kind==='chest'));
  const out=c.actions().find(p=>p.kind==='exit');
  s.go(out,true);advance(s,16);assert(!c.active);
  const loaded=T.newGame();loaded.restore(s.save());assert(loaded.cave.done(site.i));
  console.log('OK',site.label,c.state.flags,c.state.seen,'real walk, reroute, reward and exit');
}
