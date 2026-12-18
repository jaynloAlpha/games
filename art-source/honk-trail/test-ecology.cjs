'use strict';
const assert=require('node:assert/strict');
for(const id of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])
  require('../../games/honk-trail/'+id+'.js');
const T=Trail,W=T.wild;
function advance(s,t=.6){for(let i=0;i<t*50;i++)s.tick(.02);}
const near=(s,p,x=0,z=0)=>Object.assign(s.goose,{x:p.x+x,z:p.z+z});
const pet=(s,key)=>s.life.animals.find(a=>a.key===key);
const resident=(s,key)=>s.npcs.find(a=>a.key===key);
function from(t){
  const s=T.newGame();assert(s.restore({...s.save(),time:t}));return s;
}
{
  const s=from(115);
  const jobs=new Map();
  for(let j=0;j<75;j++){
    advance(s,.2);
    for(const n of s.npcs)if(n.task?.applied)jobs.set(n.key,n.task.id);
  }
  for(const [key,id] of Object.entries({Post:'mail',Baker:'oven',Kid:'dry',Gran:'knit',Fisher:'reel',Shepherd:'fold'}))
    assert.equal(jobs.get(key),id,key);
  assert(pet(s,'Butterfly').fold>.93);
  assert(s.eco.beds.every(p=>p.open===0));
  console.log('OK rainy day, shelter, fold, stove, post, angling and wet wings',jobs.size);
}
{
  const s=T.newGame(),a=pet(s,'Sheep'),dog=pet(s,'Dog');
  near(s,a,.34,.41);s.honk();advance(s,1.2);
  assert.equal(a.intent,'bolt');assert.equal(dog.intent,'drive');
  advance(s,12);assert(s.eco.get('gather'));assert.equal(a.intent,'huddle');
  assert(dog.z>-16.2&&a.z< -16.5);
  assert(T.dist(a,{x:-20,z:-17.72})<2);
  console.log('OK sheep recover inside their closed fold as shepherd and dog respond');
}
{
  const s=T.newGame(),fish=pet(s,'Minnow');
  near(s,fish);assert(s.nip());advance(s,.56);assert.equal(s.goose.minnow,fish);
  assert(s.nip());assert(!s.goose.minnow);assert(fish.hiddenUntil>s.time);
  assert(s.goose.full>s.time);assert(s.goose.swallow>s.time);
  s.walk(1,0);s.tick(.02);assert(s.goose.speed>4);s.walk(0,0);
  advance(s,9);assert(s.eco.get('bait'));assert(s.life.animals.some(a=>a.intent==='feed'));
  advance(s,8);assert(!s.goose.full);
  console.log('OK swallow, swim speed, school scatters and returns to bait');
}
{
  const s=from(9),a=pet(s,'Bird');near(s,a);s.honk();advance(s,6);
  assert.equal(a.intent,'watch');assert(T.dist(a,a.base)>2);
  const file=JSON.parse(JSON.stringify(s.save())),q=T.newGame();assert(q.restore(file));
  assert(pet(q,'Bird').refuge);
  near(s,{x:8,z:8});advance(s,22);assert(!a.refuge);
  assert(T.dist(a,a.base)<1.4);
  console.log('OK birds remember a dangerous table across saves and settle when it clears');
}
{
  const s=T.newGame(),b=s.eco.yards[0][0];
  assert.equal(s.eco.beds.length,26);near(s,b,3,4);advance(s,28);
  assert(b.pollen>.9&&b.fruit>.8);near(s,b);assert.equal(s.beak.target().word,'收籽');s.nip();
  assert(s.goose.seeds&&s.eco.get('grain'));
  const copy=T.newGame();assert(copy.restore(s.save()));assert(copy.goose.seeds);
  const moon=copy.eco.yards[7][0];near(copy,moon);assert.equal(copy.beak.target().word,'播种');copy.nip();
  assert(!copy.goose.seeds&&moon.seed);advance(copy,3);assert.equal(moon.open,0);
  const night=from(329);advance(night,4);assert(night.eco.yards[7][0].open>.99&&night.eco.yards[0][0].open===0);
  console.log('OK honeybee pollination, seed harvest and transport, day and night bloom');
}
{
  const s=from(7),p=s.eco.beds[0],n=resident(s,'Gardener');
  s.eco.event('plant',p);assert(p.damage===1);
  advance(s,6);assert.equal(p.damage,0);assert(n.breaks.repair>s.time);
  const elder=resident(s,'Gran');s.eco.event('person',elder);
  assert(elder.grudge>s.time);const other=T.newGame();other.restore(s.save());assert.equal(resident(other,'Gran').grudge,elder.grudge);
  console.log('OK repair after trampling, individual incident memory across saves');
}
