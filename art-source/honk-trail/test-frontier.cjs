'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
const run=(s,n)=>{for(let i=0;i<n;i++)s.tick(.025);};
{
  const s=T.newGame(),e=s.trip,g=s.goose,p=W.front.list[6];
  Object.assign(g,{x:p.x,z:p.z+76,yaw:Math.PI});
  const dest=T.pos(p.x,p.z-312);
  e.aim(dest);
  for(let i=0;i<200&&!e.detour;i++)run(s,1);
  assert.equal(e.detour,p.landing);
  s.use();
  assert.equal(e.returnTo,dest);
  for(let i=0;i<230&&e.flight;i++)run(s,1);
  assert(!e.flight&&T.dist(g,p.landing)<.7&&e.pin===dest);
  run(s,36);s.use();
  assert(e.flight&&T.dist(g.route.at(-1),dest)<.01);
}
{
  const s=T.newGame(),castle=W.front.list[12];
  assert(s.map.blocked(castle.x,castle.z-3));
  const q=W.roadNet.markers.find(m=>m.post);
  Object.assign(s.goose,{x:q.x,z:q.z});
  run(s,1);assert.equal(s.nearest(),q);
  assert(q.name.split('—').every(place=>q.sign.includes(place)));
  s.use();
}
assert.equal(W.front.list.length,16);
assert.equal(new Set(W.front.list.map(p=>p.label)).size,16);
const game=T.newGame(),w=game.wonders,g=game.goose,e=game.trip;
for(const p of W.front.list){
  const j=p.j;
  assert.equal(W.sector(p.x,p.z),j>>1);
  assert.equal(W.index.get(p.landing.id),p.landing);
  assert.equal(p.water,T.wet(p.x,p.z));
  assert(!T.wet(p.landing.x,p.landing.z));
  assert(!game.map.blocked(p.landing.x,p.landing.z));
  function move(q){
    e.roof.reset();e.flight=false;game.walk(0,0);
    Object.assign(g,{x:q.x,z:q.z,speed:0,honk:0,route:[]});
    game.life.dive=0;
  }
  move(p.landing);run(game,3);
  assert(w.seen.has(j));assert.equal(w.stage[j],0);
  game.honk();assert.equal(w.stage[j],0);
  for(const q of w.points[j]){
    assert(!game.map.blocked(q.x,q.z),p.label+' '+q.word);
    move(q);
    if(q.word==='收绳'){
      e.flight=true;e.still=0;run(game,5);game.life.ability();run(game,50);
      assert(e.roof.on);
    }
    switch(q.word){
      case '轻步':game.walk(0,0,false,true);run(game,26);break;
      case '冲刺':game.walk(0,1,true);run(game,7);break;
      case '低飞':
        e.flight=true;g.z+=4;e.still=0;game.walk(0,-1,false,true);
        for(let i=0;i<150&&!w.stage[j];i++)run(game,1);
        break;
      case '潜水':game.life.ability();run(game,3);break;
      case '泡汤':run(game,100);break;
      case '扇风':game.life.ability();assert(!e.flight);break;
      case '鸣叫':game.honk();break;
      default:assert.equal(game.nearest()?.word,q.word,p.label);game.use();
    }
    assert.equal(w.stage[j],q.step+1,p.label+' '+q.word);
    if(q.step===0&&j!==9){
      const copy=T.newGame();assert(copy.restore(JSON.parse(JSON.stringify(game.save()))));
      assert.equal(copy.wonders.stage[j],1);
    }
  }
  console.log('OK',p.label,w.points[j].map(q=>q.word).join(' → '));
  if(j===12)assert(!game.map.blocked(p.x,p.z-3));
}
const copy=T.newGame();assert(copy.restore(JSON.parse(JSON.stringify(game.save()))));
assert.deepEqual(copy.wonders.stage,Array(16).fill(2));
assert.equal(copy.wonders.seen.size,16);
const old=game.save();delete old.wonders;
assert(copy.restore(old));assert.equal(copy.wonders.seen.size,0);
assert.equal(W.lanes.length,40);
assert.equal(W.lanes.filter(([name])=>W.front.list.some(p=>name.endsWith(p.label))).length,8);
assert.equal(new Set(W.roadNet.markers.map(p=>p.k)).size,4);
let distance=0;
for(const s of W.roadNet.spans){
  assert(s.d>0&&s.d<30);
  distance+=s.d;
  for(let i=0;i<=s.d;i+=.5){
    const x=s.x+s.c*i,z=s.z+s.b*i;
    assert(W.roadNet.on(x,z));assert(W.reserve(x,z,0));
    assert(!game.map.blocked(x,z)&&!T.wet(x,z),s.name+' '+x+', '+z);
  }
}
console.log('OK',W.lanes.length,'routes',Math.round(distance),'m of clear centre lines');
