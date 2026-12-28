'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild;
function advance(s,t=.6){for(let i=0;i<t*50;i++)s.tick(.02);}
function play(i,commands,collect=true){
  const cues=[],listen=(k,v)=>{if(k==='perform')cues.push(v);};
  let s=T.newGame(listen),c=s.cave;
  s.trip.aim(c.sites[i]);advance(s,9);s.use();
  assert.equal(c.active,c.sites[i]);
  assert(!c.route(c.nodes.V).length);
  assert(c.rooms.length>=10);
  let minY=9,maxY=-9;
  const walk=id=>{
    if(id==='quiet'){s.walk(0,0,false,true);return;}
    if(id==='reload'){
      const data=JSON.parse(JSON.stringify(s.save()));
      s=T.newGame(listen);s.restore(data);c=s.cave;
      assert.equal(c.active.i,i);assert(c.pass(s.goose.x,s.goose.z));return;
    }
    if(id==='locked'){assert(!c.state.open&&!c.route(c.nodes.V).length);return;}
    if(id==='gap'){assert(!c.pass(5,-10)&&!c.route(c.nodes.F).length);return;}
    const p=c.actions().find(p=>p.id===id);
    assert(p,'missing '+id);
    assert(c.route(p).length,'unreachable '+id+' '+JSON.stringify(c.state));
    s.go(p,true);
    let steps=0;
    while(s.goose.route.length&&steps++<2500){
      s.tick(.02);
      if(!c.active)break;
      const y=c.ground();assert(Number.isFinite(y)&&y>-10,'invalid floor '+id);
      minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    assert.equal(c.last?.id,id+'','approach '+id+' from '+s.goose.x+' '+s.goose.z);
    advance(s,4.1);
  };
  for(const id of commands.split(' '))walk(id);
  assert(c.state.open);
  assert(maxY-minY>2);
  walk('vault');assert(c.done(i));
  for(const event of ['gate','gift']){
    const hits=cues.filter(m=>m.kind===event);
    assert.equal(hits.length,1,event+' in '+i);
    assert.equal(hits[0].zone,i);assert.equal(hits[0].level,4);
  }
  assert(!c.actions().some(p=>p.id==='vault'));
  if(collect){
    assert.equal(c.state.cache,15);
    s.life.decorate('cave-'+i+'-2',3);
    walk('reload');assert(s.life.slots[3]==='cave-'+i+'-2');
    for(let j=0;j<4;j++)assert(s.life.find('cave-'+i+'-'+j)?.label===c.relics[i][j]);
  }
  walk('home');walk('exit');assert(!c.active);
  const other=T.newGame();other.restore(s.save());assert(other.cave.done(i));
  console.log('OK',c.sites[i].label,commands);
}
play(0,'valve dive inlet box0 valve box1 boat locked east rope box2 reload valve boat reload locked east box3 slide');
play(1,'call2 locked hollow box1 box0 felt locked quiet felt box2 reload call0 locked call2 box3');
play(1,'decoy felt call2 locked fork call1',false);
play(2,'mist silk box1 box2 pod vane box0 gap glide cup reload down vane box3');
play(2,'pollen locked mist pollen reload vane gap glide shake',false);
for(let i=0;i<3;i++){
  const s=T.newGame(),c=s.cave;const states=[{},{},{}];states[i]={flags:128};
  c.restore({states,inside:i,x:0,z:-24});assert(c.done(i)&&c.state.open&&c.pass(s.goose.x,s.goose.z));
  assert(!c.actions().some(p=>p.id==='vault'));c.exit();
}
// Save mid-flight and mid-chest. A trip may safely resolve at its
// destination, but an unopened chest must remain claimable exactly once.
{
  const original=T.newGame(),c=original.cave;
  const enter=c.sites[2];Object.assign(original.goose,{x:enter.x,z:enter.z});c.act(enter);
  const glide=c.actions().find(p=>p.id==='glide');
  Object.assign(original.goose,{x:glide.x,z:glide.z});c.state.up=true;
  original.life.brace(true);advance(original,.72);assert(c.travel);
  const back=T.newGame();back.restore(original.save());
  assert.equal(back.cave.room().id,'F');assert(!back.cave.travel);
  back.cave.exit();assert(!back.cave.active);
  const next=back.cave.sites[1];Object.assign(back.goose,{x:next.x,z:next.z});back.cave.act(next);
  const chest=back.cave.props.find(p=>p.id==='box0');
  Object.assign(back.goose,{x:chest.x,z:chest.z});back.use();advance(back,.52);assert(back.cave.opening);
  const replay=T.newGame();replay.restore(back.save());
  assert.equal(replay.cave.state.cache,0);assert.equal(replay.cave.opening,back.cave.opening);
  replay.use();advance(replay,.27);
  assert(replay.cave.opening>0&&replay.cave.state.cache===1);
  const afterReveal=T.newGame();afterReveal.restore(replay.save());
  assert.equal(afterReveal.life.memories.size,1);
  assert(!afterReveal.cave.actions().some(p=>p.id==='box0'));
  advance(replay,1.21);replay.use();advance(replay,2);
  assert.equal(replay.cave.state.cache,1);assert.equal(replay.life.memories.size,1);
}
console.log('OK legacy saves, conditional branches, return and keepsakes');
