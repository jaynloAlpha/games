// Run with node scripts/check-cat-air.cjs. Exercise the simulator and camera at 60 Hz.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = ['roster','stances','combat','cats','arena'].map(name =>
  fs.readFileSync(path.join(__dirname,'..','games','cat-duel',name+'.js'),'utf8'));
const { Roster,Duel,Cats,Arena } = new Function('Image','devicePixelRatio',
  source.join('\n')+'\nreturn {Roster,Duel,Cats,Arena};')(class {},1);

function start(slot,id,wall,emit=()=>{}) {
  const lineup = [slot,(slot+1)%Roster.length];
  const game = new Duel.Match(emit,id ? lineup.reverse() : lineup);
  game.phase = 'fight';
  game.solo = false;
  game.tick = 90;
  game.cats[id].x = wall ? (id ? Duel.bounds.left+306 : Duel.bounds.right-306) : (id ? 810 : 470);
  game.cats[1-id].x = wall ? (id ? Duel.bounds.left : Duel.bounds.right) : (id ? 470 : 810);
  return game;
}

function tap(game,id,key) {
  game.input(id,key,true);
  game.input(id,key,false);
}

function jump(slot,id,touch,forward,training) {
  const g = start(slot,id,false);
  const scene = new Arena({getContext(){}});
  scene.touch = touch;
  scene.resize(1280,720,1);
  g.training = training;
  const cat = g.cats[id];
  const label = [cat.style.kind,id,touch,forward,training].join('/');
  for (let t=0;t<150;t++) { g.step(); scene.step(g); }
  const initial = scene.zoom;
  if (forward) g.input(id,id ? 'left' : 'right',true);
  tap(g,id,'jump');
  let peak = 0;
  for (let t=0;t<80;t++) {
    g.step();
    scene.step(g);
    if (!cat.y && peak) {
      assert.ok(peak>170,label+' jump height');
      return;
    }
    const poses = g.cats.map(c=>Cats.pose(c,scene.motion));
    const {up,zoom} = scene.framing(g,poses,null,0,0);
    assert.ok(Math.abs(initial-zoom)<1e-6,label+' scale '+initial+' -> '+zoom);
    assert.ok(scene.floor+up <= scene.floorLimit+1e-6,label+' floor');
    peak = Math.max(peak,cat.y);
  }
  assert.fail(label+' never landed');
}

// Repeated input catches late active frames as well as the earliest buffered heavy.
function juggle(slot,id,wall,rush) {
  const log = [];
  const g = start(slot,id,wall,(event,cat,data)=>{
    if (event==='hit' && cat.id===id) {
      assert.ok(log.length<2,a.style.kind+' third hit before landing');
      if (log.length) {
        assert.ok(b.vy<0 && b.knockdown,a.style.kind+' relaunched');
        assert.equal(data.launch,false);
        assert.equal(Duel.canChase(a),false);
        assert.equal(data.damage,Math.round(a.moves[a.state].damage*.3));
      } else {
        assert.equal(data.damage,a.moves[a.state].damage);
        assert.ok(b.vy>0 && Duel.canChase(a));
      }
      log.push(data.damage);
    }
  });
  const a = g.cats[id], b = g.cats[1-id];
  if (rush) g.input(id,id ? 'left' : 'right',true);
  for (let t=0;t<145;t++) {
    if (t%4===0) tap(g,id,'heavy');
    g.step();
    if (log.length && !b.y && !b.vy) {
      assert.ok(!b.launched && !b.knockdown && b.wake>0);
      if (a.style.kind==='snow' && wall && !rush) assert.deepEqual(log,[19,6]);
      return log.length;
    }
  }
  assert.fail([a.style.kind,id,wall,rush].join('/')+' no hit or no landing');
}

function snowEscape(id,attack) {
  const hits = [];
  let block = false;
  const g = start(Roster.findIndex(s=>s.kind==='snow'),id,true,(event,cat,data)=>{
    if (cat.id!==id) return;
    if (event==='hit') hits.push(data.damage);
    if (event==='block' || event==='parry') block = true;
  });
  const b = g.cats[1-id];
  for (let t=0;t<175;t++) {
    if (t%4===0) tap(g,id,'heavy');
    if (hits.length && !attack) g.input(1-id,id ? 'left' : 'right',true);
    if (attack && b.wake && !b.locked) {
      tap(g,1-id,'light');
      g.step();
      assert.deepEqual(hits,[19,6]);
      assert.equal(b.state,'jab');
      assert.equal(b.wake,0);
      return;
    }
    g.step();
    if (block) {
      assert.deepEqual(hits,[19,6]);
      assert.ok(!b.y && !b.wake);
      return;
    }
  }
  assert.fail('could not escape corner pressure');
}

function travel(width,touch) {
  const g=new Duel.Match(()=>{},[2,1]);
  g.phase='fight';g.solo=false;
  const [a,b]=g.cats, {left,right,center}=Duel.bounds;
  assert.equal(right-left,1400);
  assert.equal(b.x-a.x,590);
  assert.equal((a.x+b.x)/2,center);
  const scene=new Arena({getContext(){}});
  scene.touch=touch;
  scene.resize(width,720,1);
  const step=n=>{
    for(let f=0;f<n;f++){
      g.step();scene.step(g);
      const poses=g.cats.map(cat=>Cats.pose(cat,scene.motion));
      const {zoom}=scene.framing(g,poses,null,0,0);
      for(const cat of g.cats){
        assert(cat.x>=left && cat.x<=right);
        const edge=(width/2-Math.abs(cat.x-scene.camera)*zoom)/zoom;
        assert(edge>=198-1e-6,'fighter clipped by camera');
      }
    }
  };
  step(120);
  const opening=scene.zoom;
  g.input(0,'left',true);g.input(1,'right',true);
  step(180);
  assert.equal(a.x,left);assert.equal(b.x,right);
  const far=scene.zoom;
  assert(far<opening);
  g.release();
  tap(g,0,'jump');tap(g,1,'jump');step(30);
  assert(Math.abs(scene.zoom-far)<1e-4);
  step(48);
  g.input(1,'left',true);step(220);
  assert(scene.zoom>=opening-.001);
  assert(scene.camera<center-450);
  g.release();
  g.input(0,'right',true);g.input(1,'right',true);step(340);
  assert(scene.camera>center+450);
}
travel(1280,false);
travel(1570,true);

let jumps=0,launches=0,drops=0;
for (const id of [0,1]) {
  snowEscape(id,false);
  snowEscape(id,true);
  for (const slot of Roster.keys()) {
    for (const touch of [false,true]) for (const forward of [false,true]) {
      for (const training of [false,true]) {
        jump(slot,id,touch,forward,training);
        jumps++;
      }
    }
    for (const wall of [false,true]) for (const rush of [false,true]) {
      if (juggle(slot,id,wall,rush)===2) drops++;
      launches++;
    }
  }
}
console.log(jumps+' stable jumps, '+launches+' launch sequences ('+drops+' forced drops), corner guard and retaliation passed');
