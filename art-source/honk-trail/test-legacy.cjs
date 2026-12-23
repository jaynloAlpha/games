'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
function advance(s,t){
  for(let i=0;i<Math.round(t*50);i++)s.tick(.02);
}
const place=(s,q,x=0,z=0)=>Object.assign(s.goose,{x:q.x+x,z:q.z+z,yaw:Math.atan2(-x,-z)});
function next(s){
  const fresh=T.newGame();
  assert(fresh.restore(JSON.parse(JSON.stringify(s.save()))));
  return fresh;
}
const W=T.wild;
function days(s,count){
  place(s,s.sites.nest);
  const at=Math.floor((s.time+65)/480);
  while(Math.floor((s.time+65)/480)<at+count)s.rest();
}
function use(s,q){
  place(s,q);advance(s,.1);
  assert.equal(s.nearest()?.id,q.id);s.use();
}
{
  let s=T.newGame();
  const bay=W.ways[8];
  use(s,s.legacy.winches[1]);
  s=next(s);
  const w=s.legacy;
  assert.equal(w.half,1);assert(!w.bridge);
  use(s,w.winches[0]);
  assert(w.bridge);assert.equal(w.deck(bay.x,w.deckZ(0)),null);
  advance(s,2);
  for(let j=-28;j<=28;j++){
    const x=j/10,z=w.deckZ(x);
    assert(!s.map.wet(bay.x+x,z));
    assert(!s.map.blocked(bay.x+x,z));
    assert(Math.abs(s.map.footing(bay.x+x,z)-w.deckY(x))<1e-6);
  }
  assert.equal(next(s).legacy.span,1);
  assert(!T.newGame().legacy.bridge);
}
{
  const s=T.newGame(),w=s.legacy;
  Object.assign(s.stories.basin,{method:'pull',drain:1,visited:true});
  use(s,w.post);assert.equal(w.settled,1);
  s.trip.towns.all[2].stage=1;s.trip.towns.all[0].stage=1;
  w.refresh();assert.equal(w.brood,1);assert(!w.market);
  days(s,1);assert.equal(w.settled,2);assert.equal(w.brood,3);assert(w.serving);
  use(s,w.counter);assert(!w.serving);assert(s.goose.full>s.time);assert(!next(s).legacy.serving);
  days(s,1);assert(w.serving);assert.equal(w.settled,4);
  const copy=next(s);
  assert.equal(copy.legacy.brood,4);assert.equal(copy.legacy.settled,4);
  place(s,W.ways[6],4,-2);s.honk();advance(s,.4);
  assert(w.follow>s.time);
  for(let i=0;i<500;i++){
    const last=w.family.map(a=>a.speed);
    s.tick(.02);
    w.family.forEach((a,j)=>{
      assert(s.map.wet(a.x,a.z));
      assert(Math.abs(a.speed-last[j])<.35,'duck speed discontinuity');
    });
  }
  place(s,W.ways[23],0,-6);advance(s,1);
  assert(!s.beak.field.some(a=>a.rescued));
  s.trip.towns.all[2].stage=2;advance(s,1);
  assert.equal(s.beak.field.filter(a=>a.rescued&&!a.dry).length,2);
  assert(s.beak.field.length<=4);
  const a=s.beak.field.find(q=>q.rescued);
  place(s,a);s.life.dive=1;
  assert(s.snap());assert.equal(s.goose.minnow,a);advance(s,.81);assert(s.nip());
  advance(s,1);assert(a.hiddenUntil>s.time);
}
{
  const s=T.newGame(),w=s.legacy;
  place(s,W.ways[13],-3,-3);advance(s,5.6);s.use();advance(s,3);
  assert(w.crane);assert(next(s).legacy.crane);
  use(s,w.launch);assert(s.trip.flight&&s.trip.surge>10);
}
{
  const events=[],s=T.newGame((...x)=>events.push(x)),w=s.legacy,f=w.festival;
  for(const p of W.summits.slice(0,7))s.trip.lit.add(p.id);
  advance(s,5);assert(!w.invited);
  s.trip.lit.add(W.summits[7].id);
  advance(s,1);assert(!w.invited);
  const reload=next(s);
  advance(reload,5);assert(reload.legacy.invited);
  const old=JSON.parse(JSON.stringify(s.save()));delete old.legacy;
  const back=T.newGame();assert(back.restore(old));assert(back.legacy.invited);
  advance(s,4);assert(w.invited);
  s.go(w.flag,true);advance(s,5.5);
  assert(f.active&&f.ready);assert.equal(f.roster.length,5);
  place(s,w.shutter);s.honk();assert(f.count>0);
  place(s,w.flag);advance(s,3);assert.equal(w.attended,0);assert(!f.count);
  place(s,{x:-16,z:9});advance(s,.2);assert(!f.active);
  for(const a of s.trip.towns.all)a.stage=2;
  w.refresh();days(s,2);use(s,w.flag);advance(s,5);
  assert.equal(f.roster.length,8);assert.equal(f.ducks,4);assert.equal(f.pals.length,8);
  use(s,w.shutter);assert(f.count>0);
  assert(!next(s).legacy.festival.active);
  advance(s,2.75);assert.equal(w.attended,1);
  assert(!events.some(x=>x[0]==='portrait'));
  advance(s,.68);
  assert.equal(events.filter(x=>x[0]==='portrait').length,1);
  assert(events.some(x=>x[0]==='perform'&&x[1].kind==='homecoming'&&x[1].level===5));
  assert.equal(next(s).legacy.attended,1);
  advance(s,7);assert(!f.active);use(s,w.flag);assert(f.active);
}
console.log('Repaired walkway, villages, wildlife, mine, old saves and replayable homecoming passed.');
