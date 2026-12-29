const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild,dt=1/40;
function run(s,t){for(let i=0;i<Math.round(t/dt);i++)s.tick(dt)}
function at(s,p,x=0,z=0){Object.assign(s.goose,{x:p.x+x,z:p.z+z,yaw:Math.atan2(-x,-z)});run(s,.15)}
function copy(s){const next=T.newGame();assert(next.restore(JSON.parse(JSON.stringify(s.save()))));return next}
function walkTo(s,key){
 const h=s.rooms, r=h.active, a=r.all.find(p=>p.roomAct===key);assert(a,key);
 s.go(a,true);
 let count=0;
 do{s.tick(dt);count++}while(s.goose.route.length&&count<180)
 assert(count<180,key+' too slow');
 run(s,.05);
 if(r===h.active)assert(T.dist(s.goose,a)<=a.range+.03,key+' unreachable');
}
function inside(key){
 const s=T.newGame(),h=s.rooms,d=h.doorsByKey[key];
 at(s,d);assert.equal(s.nearest(),d);s.use();assert.equal(h.active.key,key);return s;
}
const paths={
 bake:'knead knead oven wait oven tray',
 post:'letters leaf letters sun',farm:'cellar root store up grain feed nest wait',
 inn:'shoe pair',gallery:'lamp tank lens',hall:'glass glass rope crypt left right base up tower',
 forge:'fuel blast blast hammer cool',library:'read blue gold blue passage globe globe balcony'
};
for(const [key,path] of Object.entries(paths)){
 const s=inside(key),h=s.rooms,m=h.memo[key];
 if(key==='library')s.walk(0,0,false,true);
 for(const step of path.split(' ')){
  if(step==='wait')run(s,2.48);else walkTo(s,step);
 }
 console.log('OK',key,'route');
 assert.equal(m.finished,1,key);
 if(h.active){walkTo(s,'outside');assert(!h.active);assert(T.dist(s.goose,h.doorsByKey[key])<1.4);}
 else assert(s.trip.flight);
}
{
  const s=inside('forge'),h=s.rooms;
  for(const key of ['ore','ore','fuel','blast','blast','blast','hammer','cool'])walkTo(s,key);
  assert.equal(h.memo.forge.finished,1);assert.equal(h.water,90);
  console.log('OK heavy ore, extra air and powered wheel');
}
{
  const s=inside('post');
  walkTo(s,'letters');const t=copy(s);
  assert.equal(t.rooms.active.key,'post');assert.equal(t.rooms.cargo,'red');
  walkTo(t,'sun');assert(t.rooms.alarm);assert.equal(t.rooms.memo.post.step,0);
  walkTo(t,'bag');assert(t.rooms.hidden);
  t.walk(0,1);run(t,.25);assert(!t.rooms.hidden);
  t.walk(0,0);walkTo(t,'outside');assert(!t.rooms.active);
  const d=s.save();d.rooms.inside.key='__proto__';
  const u=T.newGame();assert(u.restore(d));assert(!u.rooms.active);
  console.log('OK sorting mistake, hide, move out and save recovery');
}
{
  const s=inside('hall'),h=s.rooms;
  walkTo(s,'crypt');assert.equal(h.active.key,'hall');
  h.leave();at(s,h.ivy);s.use();assert.equal(h.memo.hall.extra,1);
  s.use();assert.equal(h.active.key,'hall');
  h.leave();at(s,h.hatch);s.use();assert.equal(h.active.key,'duct');
  walkTo(s,'outlet');assert(h.active);
  walkTo(s,'valve');walkTo(s,'outlet');assert(!h.active);assert(h.water>0);
  const x=h.rail.x;
  for(const end of [true,false]){
    at(s,h.rail);s.use();run(s,1);assert(h.ride);
    assert(!s.actions().length);
    run(s,3);assert.equal(h.end,end);assert(!s.map.blocked(s.goose.x,s.goose.z));
    assert.equal(h.rail.x,x-(end?8.27:0));
  }
  for(const p of h.stops){
    at(s,p);s.use();assert(p.day>=0,p.roomAct);assert(p.glow>2);
    s.use();assert(p.glow<2);
  }
  const t=copy(s);assert.deepEqual(t.rooms.save().stops,h.save().stops);
  console.log('OK side window, sluice, return tram and once per day stops');
}
{
  const s=T.newGame(),[visitor,post,owner,baker]=s.npcs;
  // Isolate two meetings so a remote listener cannot receive this on the same tick.
  const put=(n,x,z)=>Object.assign(n,{x,z,mode:'work',focus:null,flinch:0,carrying:null});
  Object.assign(s.goose,{x:28,z:7});
  const meet=()=>{
    put(owner,4,5);put(post,5,5);put(baker,6,5);
    for(let i=0;i<s.npcs.length;i++)if(![1,2,3].includes(i))put(s.npcs[i],19,15);
  };
  meet();s.social.offend(owner,'theft',s.items.apple);
  assert.equal(owner.news.kind,'fruit');assert(!post.news&&!baker.news);
  const wait=t=>{for(let i=0;i<Math.round(t/dt);i++){meet();s.tick(dt)}};
  wait(2.2);assert.equal(post.news.from,'Farmer');assert(!baker.news);
  wait(2.2);assert.equal(baker.news.from,'Post');assert(s.life.high>0);
  assert(!visitor.news);
  s.social.help(owner,'return');wait(6);
  assert.equal(baker.news.kind,'repair');assert.equal(s.life.high,0);
  assert.equal(copy(s).npcs[3].news.kind,'repair');
  console.log('OK eyewitness, delayed relay, good news and local memory');
}
{
  const s=T.newGame(),kid=s.npcs[9];
  s.social.help(kid,'nest');at(s,kid,.12,.2);s.use();assert(s.commons.play);
  for(let i=0;i<45&&s.commons.play;i++){
    run(s,1);
    if(kid.task?.id?.startsWith('hide')&&!kid.speed){
      at(s,kid,.25,.25);s.use();
    }
  }
  assert(!s.commons.play);assert.equal(kid.invitedDay,0);
  const c=s.commons,plot=c.plots[1];
  const phase=new Set();
  for(let i=0;i<148;i++){run(s,1);phase.add(plot.phase)}
  assert.equal(phase.size,6);assert(plot.visits);
  s.life.rain=1;for(let i=0;i<45;i++)c.tick(.24);
  assert(c.water>.8);
  s.life.rain=0;for(let i=0;i<200;i++)c.tick(.25);assert(c.water<.1);
  console.log('OK three hiding places, plant and bird cycle, puddles dry out');
}
