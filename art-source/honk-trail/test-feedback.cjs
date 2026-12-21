'use strict';
const assert=require('node:assert/strict');
for(const f of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation','gander'])
  require('../../games/honk-trail/'+f+'.js');
const T=globalThis.Trail;
const events=[],g={x:0,z:0},fx=T.moments(g,(k,a)=>events.push([k,a]));
function step(seconds){
  for(let j=0;j<seconds*100;j++)fx.tick(.01,null,false);
}
function fish(species,cm){
  g.minnow={species,cm};fx.landFish(g.minnow);step(.01);
  const event=fx.active;step(4);return event;
}
assert.equal(fish(0,14).level,2);
assert.equal(fish(0,14).level,1);
assert.equal(fish(0,16).level,3);
assert.equal(fish(3,58).level,4);
assert.equal(fish(1,33).level,2);
assert.equal(fish(2,50).level,5);
assert.equal(fish(3,78).level,4);
assert.equal(fish(3,78).level,2);
const save=JSON.parse(JSON.stringify(fx.records()));
fx.restore(save);assert.equal(fx.best,78);assert.equal(fx.leader,3);
assert.equal(fx.caught,8);assert.equal(fish(3,60).level,2);
fx.restore({fish:{0:{cm:-1,count:10},4:{cm:208,count:3}}});assert.equal(fx.best,0);
events.length=0;
fx.offer('task',3);fx.offer('sample',1);fx.offer('picnic',5,{photo:'album'});fx.offer('secret',2);
step(.15);assert.equal(events.length,1);assert.equal(fx.active.kind,'picnic');
fx.interrupt();step(.35);assert(fx.active.weight<.015);
step(4);assert(!fx.active);assert.equal(events.filter(v=>v[0]==='portrait').length,1);
events.length=0;
fx.offer('task',3,{photo:'one'});step(.1);
fx.offer('summit',5,{full:true});step(.1);
fx.offer('sample',1);step(.12);
assert.equal(fx.active.kind,'summit');
assert(events.some(v=>v[0]==='sound'&&v[1]==='pick'));
step(4);assert.equal(events.filter(v=>v[0]==='portrait'&&v[1]==='one').length,1);
const feast=T.newGame((...v)=>events.push(v));
const place=feast.sites.picnic;
Object.assign(feast.goose,{x:place.x,z:place.z});
for(const id of T.feast)feast.life.place(feast.items[id],place);
feast.feedback.tick(.02,null,false);
assert.equal(feast.feedback.active.kind,'picnic');assert.equal(feast.feedback.active.level,5);
assert(feast.life.feastTime>0);
const seats=feast.npcs.map(n=>n.seat).filter(Boolean);
assert(seats.length>0&&seats.every(p=>T.dist(p,feast.goose)>1.74));
for(const p of seats){
  assert(feast.map.hides.every(h=>T.dist(h,p)>1.57));
  assert(seats.every(q=>q===p||T.dist(p,q)>1.33));
}
feast.walk(1,0);feast.feedback.tick(.02,null,true);
assert.equal(events.filter(v=>v[0]==='portrait'&&v[1]==='湖畔长桌').length,1);
const game=T.newGame((...v)=>events.push(v)),c=game.cave,l=game.life;
for(let i=0;i<9;i++)l.collect(l.treasures[i]);
const site=c.sites[1];Object.assign(game.goose,{x:site.x,z:site.z});c.act(site);
const chest=c.props.find(p=>p.id==='box0');
Object.assign(game.goose,{x:chest.x,z:chest.z});game.use();
for(let i=0;i<80;i++)game.tick(.02);
assert.equal(l.memories.size,10);assert(l.stamps.has('loot'));
assert.equal(events.filter(v=>v[0]==='secret'&&v[1][0]==='loot').length,1);
const old=game.save();old.stamps=[];delete old.records;
const other=T.newGame();other.restore(old);
assert(other.life.stamps.has('loot'));assert.equal(other.feedback.caught,0);
game.feedback.offer('gate',4);c.exit();
game.feedback.tick(.02,null,false);assert(!game.feedback.active);
events.length=0;
l.place(game.items.letter,game.sites.redbox);game.feedback.tick(.02,null,false);
assert.equal(events.filter(v=>v[0]==='perform'&&v[1].key==='express').length,1);
assert(!events.some(v=>v[0]==='sound'&&v[1]==='stamp'));
const rows=['time_s,neck_rad,turn_rad,body_roll_rad,wing_open,body_lift_m,tail_rad'];
for(const k of ['fish','task','gift','coffer','partner','gate','picnic','secret','badge','summit']){
  const m={kind:k,level:5,duration:3.48,weight:1,big:true,rare:true};
  for(let j=0;j<=420;j++){
    m.age=j/120;
    const p=T.rewardPose(m);
    assert.ok(Object.values(p).every(Number.isFinite),k);
    if(!j||j===420)assert.ok(Object.values(p).every(v=>Math.abs(v)<1e-6),k);
    if(k==='fish'){
      if(j===39)assert(p.lift<-.09&&p.roll>.1);
      if(j===135)assert(p.turn>.55&&p.lift>.05);
      rows.push([m.age,p.neck,p.turn,p.roll,p.spread,p.lift,p.tail].map(v=>v.toFixed(6)).join(','));
    }
  }
}
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],rows.join('\n')+'\n');
console.log('OK feedback priority, albums, interruption, fish records, save repair and pose curves');
