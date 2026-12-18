'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail;
const dt=1/40;
const campaignSecrets=new Set();
function playAll() {
  let base=false;
  const game=T.newGame(kind=>{if(kind==='base')base=true;});
  const {life:l,goose:g}=game;
  assert.equal(T.areas.length,7);
  assert.equal(game.npcs.length,10);
  assert.equal(T.jobs.length,43);
  assert.equal(new Set(T.jobs.map(row=>row[0])).size,T.jobs.length);
  assert.equal(l.treasures.length,49);
  assert.equal(T.secrets.length,24);
  assert.equal(new Set(T.secrets.map(row=>row[0])).size,T.secrets.length);
  for (const [area,x,z] of T.areas){
    assert.equal(T.zone({x,z}),area);
    assert.ok(!game.map.blocked(x,z));
  }
  const route=['hide','crown','gate','apple','shake','carrot','water','bread','bell','letter','sheep','hat',...T.moreJobs.map(j=>j[0])];
  game.walk(0,0,true);
  const sky=new Set(), periods=new Set();
  const step=()=>{
    game.tick(dt);sky.add(l.weather);periods.add(l.period);
    assert.ok(Number.isFinite(g.x+g.z));
  };
  for (const id of route){
    if(game.done.has(id))continue;
    game.track(id);
    let last=null,attempt=0;
    for(let i=0;i<40*(id==='picnic'?200:65)&&!game.done.has(id);i++){
      const target=game.guide();
      if(target&&(!g.route.length||!last)&&!l.ride&&!(l.steps||l.duck)&&!(id==='pen'&&l.fold)&&
         !(id==='slide'&&game.sites.bale.roll)&&(!last||target!==last||game.time-attempt>2.5)){
        game.go(target,game.actions().includes(target));
        last=target;attempt=game.time;
      }
      step();
      if(base){
        assert.ok(l.memories.size);
        l.decorate([...l.memories][0],0);base=false;
      }
    }
    assert.ok(game.done.has(id),'failed '+id+' at '+g.x+','+g.z+' held '+g.holding?.id+' target '+game.guide()?.id+' food '+[...l.food]);
  }
  assert.equal(l.food.size,6);
  assert.equal(game.done.size,43);
  assert.equal(l.seen.size,7);
  assert.equal(l.friends.size>=4,true);
  console.log('OK same session',game.done.size,'quests,',l.stamps.size,'secrets,',game.time.toFixed(1),'seconds');
  for(const p of l.treasures){
    if(l.memories.has(p.id))continue;
    game.go(p,true);
    for(let i=0;i<1000&&!l.memories.has(p.id);i++)step();
    assert.ok(l.memories.has(p.id),p.id+' at '+p.x+','+p.z+' from '+g.x+','+g.z);
  }
  for(let i=0;i<6;i++)l.decorate(l.treasures[i].id,i);
  assert.equal(l.memories.size,49);
  assert.ok(l.stamps.has('gallery'));
  while(game.time<490)step();
  assert.equal(sky.size,3);assert.equal(periods.size,5);
  assert.ok(l.stamps.has('sunrise'));
  for(const id of l.stamps)campaignSecrets.add(id);
  const next=T.newGame();
  assert.ok(next.restore(JSON.parse(JSON.stringify(game.save()))));
  assert.deepEqual(next.save(),game.save());
  assert.equal(next.life.title(),'全村都认识的鹅');
  console.log('OK 49 souvenirs, 6 slots, all weather and daylight periods, JSON round trip');
}
playAll();

// Test individual conditions at the relevant scene, including recovery after reload.
function interactions(){
  const earned=new Set();
  const make=(x,z,time=0,held=null)=>{
    const s=T.newGame((event,p)=>{if(event==='secret')earned.add(p[0]);});
    const data={...s.save(),x,z,time,held};assert.ok(s.restore(data));
    assert.equal(s.goose.x,x);assert.equal(s.goose.z,z);
    return s;
  };
  function advance(s,sec){for(let i=0;i<sec/dt;i++)s.tick(dt);}
  for (const [item,site,stamp] of [['apple','oven','chef'],['letter','redbox','express'],['key','flowers','key'],['soap','spring','soap']]){
    const g=make(6.7,4.93,0,item);
    assert.ok(g.actions().includes(g.sites[site]));
    g.go(g.sites[site],true);g.walk(0,0,true);advance(g,11);
    assert.ok(g.life.stamps.has(stamp),stamp);
  }
  const s=make(2.85,5.67,121);
  s.honk();advance(s,.6);assert.ok(s.life.stamps.has('shade')&&s.life.stamps.has('rain'));
  const fair=make(17,-13,161);fair.life.ability();
  const night=make(17,-13,343);advance(night,.25);
  const river=make(T.stream(9),9,0,'bread');
  advance(river,.5);river.releaseItem();advance(river,3);
  assert.ok(river.items.bread.z>10);
  const water=make(T.stream(9),9,0,'hat');
  Object.assign(water.npcs[0],{mode:'chase',last:T.pos(water.goose.x,water.goose.z),focus:water.items.hat});
  water.life.ability();assert.equal(water.see(water.npcs[0],water.goose),false);
  const cross=make(T.stream(2),2);
  for(const z of T.crossings){
    cross.go(T.pos(T.stream(z),z));advance(cross,11);cross.honk();
  }
  const stealth=make(-14,1.65);
  Object.assign(stealth.npcs[2],{x:-16,z:1.55,yaw:-Math.PI/2});
  stealth.walk(0,0,false,true);
  stealth.go(stealth.items.carrot,true);advance(stealth,.025);
  const base=make(-12.1,22);base.rest();assert.equal(base.time,90);
  const resume=make(6.7,4.93,13,'fish');resume.track('picnic');
  const reloaded=T.newGame();assert.ok(reloaded.restore(resume.save()));assert.equal(reloaded.guide().id,'picnic');
  assert.equal(reloaded.goose.holding,reloaded.items.fish);
  const broken=T.newGame();assert.equal(broken.restore(null),false);
  broken.restore({version:2,done:['wrong'],x:99999,z:-1,incidents:[NaN],held:'__proto__',memories:['other']});
  assert.equal(broken.done.size+broken.life.memories.size,0);assert.equal(broken.goose.holding,null);
  for(const [id] of T.secrets)assert.ok(earned.has(id)||campaignSecrets.has(id),id);
  console.log('OK all 24 hidden conditions, item uses, dive, nap, carried item save, invalid progress');
}
interactions();


// Exercise the bakehouse through the same actions as a map tap and the use key.
{
  const s=T.newGame(),{items,sites,life:l,goose:g}=s;
  s.restore({...s.save(),x:-21.57,z:16.35,held:'apple'});
  s.go(sites.oven,true);
  s.tick(dt);
  assert.equal(l.batch,items.apple);
  assert.ok(l.stamps.has('chef'));
  assert.ok(!s.actions().includes(items.apple),'cannot snatch a hot tray');
  for(let i=0;i<90;i++)s.tick(dt);
  assert.equal(l.batch,items.pie);
  assert.equal(items.apple.state,'home');
  assert.equal(items.pie.target,'oven');
  assert.ok(s.actions().includes(items.pie));
  assert.ok(T.dist(g,items.pie)<s.reach(items.pie));
  s.use();s.tick(dt);
  assert.equal(g.holding,items.pie);
  assert.equal(l.batch,null);
  s.go(sites.plates,true);
  for(let i=0;i<80;i++)s.tick(dt);
  assert.equal(items.pie.target,'plates');
  assert.equal(s.save().held,undefined);
}
{
  const s=T.newGame(),{items,sites,life:l}=s;
  l.place(items.pie,sites.basket);
  l.place(items.apple,sites.oven);
  for(let i=0;i<80;i++)s.tick(dt);
  assert.equal(items.pie.target,'basket','previously delivered pie stays put');
  assert.equal(l.batch,items.apple);
  assert.equal(items.apple.state,'placed');
}
{
  const s=T.newGame(),{goose:g,life:l,sites}=s,baker=s.npcs[3];
  Object.assign(g,{x:-19,z:17});
  s.go(sites.flourBag,true);
  let noticed=false;
  for(let i=0;i<130;i++){
    s.tick(dt);
    if(baker.examining){
      assert.ok(l.prints.some(p=>p.white&&p.t===baker.printAt&&T.dist(p,baker.last)<.001));
      noticed=true;
    }
  }
  assert.ok(s.done.has('flour'));
  assert.ok(noticed,'baker notices white tracks');
  assert.ok(T.dist(g,baker)>.9,'baker leaves room to turn');
  assert.ok(l.prints.length>=4);
  for(let i=1;i<l.prints.length;i++)assert.equal(l.prints[i].side,-l.prints[i-1].side);
  for(let i=0;i<280;i++)s.tick(dt);
  assert.equal(l.prints.length,0);
  l.flour=4;
  Object.assign(g,{x:T.stream(9),z:9});s.tick(dt);
  assert.equal(l.flour,0);
}
console.log('OK oven delivery, no duplicate pie, alternating tracks, investigation and washing');

// Birds startled during feeding must clear the tabletop before landing.
{
  const s=T.newGame(),{items,sites,life:l}=s;
  const birds=l.animals.filter(a=>a.key==='Bird');
  l.place(items.roll,sites.plates);
  for(let i=0;i<80;i++)s.tick(dt);
  assert.ok(s.done.has('cafeBirds'));
  Object.assign(s.goose,{x:-18.43,z:18.4});
  l.spread();
  for(let i=0;i<20;i++)s.tick(dt);
  assert.ok(birds.every(a=>a.altitude>1.55));
  for(let i=0;i<680;i++)s.tick(dt);
  assert.ok(birds.every(a=>a.altitude===0&&!s.map.blocked(a.x,a.z,true)));
}
console.log('OK birds take off, clear the table and land');

// Check the moving hull, including a mid-lake dismount and an empty return.
for(const jump of [false,true]){
  const s=T.newGame(),{life:l,goose:g,sites:{boat,lily}}=s;
  s.restore({...s.save(),x:2.31,z:21.32});
  s.go(boat,true);
  for(let i=0;i<405;i++){
    s.tick(dt);
    if(i===0)assert.ok(l.ride>0);
    if(l.ride){
      assert.equal(T.dist(g,boat),0);
      assert.equal(g.yaw,boat.yaw);
    }
    if(jump&&i===135){
      const pos=T.pos(boat.x,boat.z);
      s.use();
      assert.equal(l.ride,0);
      assert.ok(T.wet(g.x,g.z)&&T.dist(g,boat)>1);
      assert.equal(T.dist(boat,pos),0);
    }
    const c=Math.cos(boat.yaw),d=Math.sin(boat.yaw);
    for(let k=0;k<28;k++){
      const f=1.52*Math.cos(k*Math.PI/14),r=.86*Math.sin(k*Math.PI/14);
      const edge=T.pos(boat.x+d*f+c*r,boat.z+c*f-d*r);
      assert.ok(T.wet(edge.x,edge.z)&&T.dist(edge,lily)>.86);
    }
  }
  assert.equal(s.done.has('boat'),!jump);
  assert.equal(T.dist(boat,boat.home),0);
  assert.equal(boat.remaining,0);
  if(!jump)assert.ok(T.dock(g.x,g.z));
}
console.log('OK boat clearance, passenger, early dismount and return to pier');
