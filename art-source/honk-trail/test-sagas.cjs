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
function use(s,key){
  const p=s.sagas.points[key];
  at(s,p);assert.equal(s.nearest()?.saga,key);s.use();run(s,.125);
}
function lever(s,id){
  const c=s.cave,q=c.props.find(o=>o.id===id);assert(q,id);
  run(s,.9);at(s,q);c.act(q);run(s,.45);
}
{
  const s=T.newGame(),a=s.sagas;
  use(s,'mill');assert.equal(a.river,0);
  s.body.water=1;use(s,'bed');assert.equal(a.river,1);
  use(s,'split');use(s,'split');use(s,'mill');assert.equal(a.river,3);
  use(s,'head');assert.equal(s.cave.active.branch,'head');
  const v=copy(s);assert.equal(v.cave.active.branch,'head');
  lever(v,'aqueduct');assert.equal(v.sagas.river,3);
  lever(v,'inlet');lever(v,'aqueduct');assert.equal(v.sagas.river,7);
  v.cave.exit();run(v,.9);use(v,'ferry');assert(T.dist(v.goose,v.sagas.points.bed)<1);
  assert(copy(v).notebook.cards.has('saga0'));
}
{
  const s=T.newGame(),a=s.sagas;
  use(s,'pine');s.walk(-1,0);run(s,.9);s.walk(0,0);
  assert.equal(a.rail,1);use(s,'pit');assert.equal(a.rail,1);
  s.rooms.memo.forge.finished=1;use(s,'pit');assert.equal(a.rail,3);
  for(let j=0;j<3;j++)use(s,'plate');
  assert.equal(a.bridge,1);assert.equal(a.rail,7);
  use(s,'maple');s.honk();s.use();assert(a.complete(1));
  use(s,'maple');assert.equal(s.rooms.active.key,'coach');
  walkTo(s,'ticket');walkTo(s,'depart');walkTo(s,'whistle');run(s,2);
  assert.equal(a.coach.mode,1);assert(a.coach.age>2);
  const v=copy(s);
  assert.equal(v.rooms.active.key,'coach');
  v.sagas.leaveCoach();assert(v.rooms.active);
  run(v,8);walkTo(v,'outside');assert(!v.rooms.active);
  assert(T.dist(v.goose,v.sagas.stations[1])<2);
  assert.equal(v.sagas.journeys,1);assert(v.notebook.cards.has('train1'));
}
{
  const s=T.newGame(),a=s.sagas;
  at(s,a.points.bell);s.honk();s.walk(-1,0);run(s,1.5);
  assert.equal(a.bridge,3);
  const v=T.newGame();at(v,v.sagas.points.plate,2.2);v.walk(-1,0,true);run(v,.8);
  assert.equal(v.sagas.bridge,2);
}
{
  const s=T.newGame(),a=s.sagas;
  use(s,'shadow');s.life.ability();assert.equal(a.stars,1);
  use(s,'chime');s.honk();assert.equal(a.stars,1);
  run(s,2);use(s,'chime');run(s,1.45);s.honk();assert.equal(a.stars,3);
  use(s,'basin');use(s,'basin');s.walk(0,0,false,true);run(s,1.4);
  assert.equal(a.stars,7);s.walk(0,0);
  use(s,'gate');if(!a.complete(2))s.use();
  assert.equal(a.stars,15);assert.equal(s.rooms.active.key,'sky');
  walkTo(s,'nebula');walkTo(s,'nebula');walkTo(s,'comet');
  assert(s.notebook.cards.has('comet'));walkTo(s,'glide');assert(!s.rooms.active);
}
for(const [i,k] of ['duct','bells','cell'].entries()){
  const s=T.newGame();s.rooms.enter(s.rooms.rooms[k]);walkTo(s,'below'+i);
  assert.equal(s.cave.active.branch,'side');
  const v=copy(s);assert.equal(v.cave.active.branch,'side');lever(v,'side');assert(!v.cave.active);
}
{
  const s=inside('gallery'),book=s.notebook;
  walkTo(s,'museum');assert.equal(s.rooms.active.key,'foyer');
  for(let i=0;i<6;i++){
    walkTo(s,'wing'+i);assert.equal(s.rooms.active.key,'wing'+i);
    walkTo(s,'study');
    book.note('test'+i,'title','how',6,i);
    walkTo(s,'following');walkTo(s,'previous');walkTo(s,'up');
    assert.equal(s.rooms.active.key,'foyer');
  }
  assert(book.stage()>=2);
  for(const cm of [45,17,68])book.fish({species:3,cm});
  const v=copy(s);
  assert.equal(v.notebook.cards.get('biggest').amount,68);
  assert.equal(v.notebook.cards.get('fish3-3').amount,68);
  assert.equal(v.notebook.cards.get('fish3-3').place,s.rooms.active.name);
  const old=s.save();delete old.notebook;delete old.sagas;
  assert(T.newGame().restore(old));
}
{
  const s=T.newGame(),h=s.home;
  h.stock.fill(30);
  for(const [key,x,z] of [['den',-19.5,19],['pier',-20,22.75],['hutch',-17,19],['duckhouse',-18.5,21.25],['channel',-16.5,21.25]]){
    Object.assign(s.goose,{x,z,yaw:0});
    assert(h.begin(key)&&h.held.ok,key);h.drop();assert(h.built(key));
  }
  for(const key of ['pier','hutch','duckhouse','channel','den']){
    at(s,h.built(key));assert.equal(s.nearest()?.key,key);s.use();
  }
  assert.equal(s.rooms.active?.key,'den');
  walkTo(s,'paint');
  const v=copy(s);
  assert.equal(v.rooms.active?.key,'den');
  assert.equal(v.home.layout.length,5);
  assert.equal(v.notebook.style,1);
  walkTo(v,'outside');assert(T.dist(v.goose,v.home.built('den'))<2);
}
{
  const s=T.newGame(),n=s.npcs[9];
  at(s,s.sites.nest);s.notebook.guest=9;
  run(s,30);assert(n.visiting);assert(T.dist(n,s.sites.nest)<2);
  at(s,n,0,.34);assert.equal(s.nearest()?.homeAct,'welcome');
  s.use();s.use();assert.equal(s.home.stock[3],1);
  const v=copy(s);assert(v.notebook.cards.has('visit9'));
  assert.equal(v.home.greeted,s.home.greeted);
  s.notebook.guest=-1;run(s,.5);assert(!n.visiting);
}
{
  // Old fish records do not acquire fabricated dates, locations or photos.
  const s=T.newGame();
  s.museum.record({species:3,cm:63,variant:6});
  const old=s.save();delete old.notebook;delete old.sagas;
  const v=T.newGame();assert(v.restore(old));
  assert.equal(v.notebook.exhibits(0)[0].amount,63);
  v.notebook.fish({species:3,cm:16,variant:6});
  assert.equal(v.notebook.exhibits(0)[0].amount,63);
  assert(!v.notebook.cards.has('biggest'));
  assert(!v.notebook.cards.size);
  v.notebook.fish({species:3,cm:76,variant:6});
  assert.equal(v.notebook.exhibits(0).length,1);
}
console.log('OK three sagas, three solutions, train, side doors, museum & journal');
