/* Deterministic roster regression test. Swap the two seats for each seed. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const source = ['roster.js', 'stances.js', 'combat.js'].map(file =>
  fs.readFileSync(path.join(__dirname, '..', 'games', 'cat-duel', file), 'utf8'));
const { Roster, Duel } = new Function(source.join('\n') + '\nreturn {Roster, Duel};')();
const seeds = Number(process.argv[2] || 24);
const commands = process.argv.includes('--commands');
let techniques = 0;
const wins = Roster.map(() => 0);
const rates = Roster.map(() => []);

function start(i, j, emit) {
  const game = new Duel.Match(emit, [i, j]);
  game.solo = false;
  game.phase = 'fight';
  return game;
}

function tap(game, id, action) {
  game.input(id, action, true);
  game.input(id, action, false);
}

function checkMoves(index, style) {
  for (const action of ['heavy', 'super']) {
    let hits = 0;
    const game = start(index, 0, event => { if (event === 'hit') hits++; });
    const [a,b] = game.cats;
    a.x = 490;
    b.x = 790;
    a.meter = 100;
    tap(game, 0, action);
    for (let f = 0; f < 180; f++) game.step();
    const signature = style.ultimate.beats;
    const damage = action === 'heavy' ? style.heavy.damage : signature.reduce((sum, beat) => sum + beat[1], 0);
    assert.equal(hits, action === 'heavy' ? 1 : signature.length, style.name + ' ' + action);
    assert.equal(b.hp, 100 - damage, style.name);
    assert.equal(a.state, 'ready');
    assert.equal(a.lift, 0);
  }
  const game = start(index, 0, () => {});
  game.cats[0].x = 620;
  for (const key of ['light','light','heavy']) {
    tap(game, 0, key);
    for (let f = 0; f < 15; f++) game.step();
  }
  assert.equal(game.cats[0].combo, 3, style.name + ' combo');
  game.time = 1;
  for (let f = 0; f < 170; f++) game.step();
  assert.equal(game.cats[0].style, style);
  assert.equal(game.round, 2);
}

function chord(game,id) {
  game.input(id,'down',true);
  tap(game,id,'heavy');
  game.input(id,'down',false);
}

function checkArt(style, slot) {
  const {art}=style;
  for (const id of [0,1]) {
    const game = start(slot,slot,()=>{});
    const a=game.cats[id], b=game.cats[1-id];
    a.meter=49;
    chord(game,id);
    game.step();
    assert.equal(a.meter,49);
    assert.equal(a.state,'ready');
    a.meter=50;
    game.cats[0].x=490;
    game.cats[1].x=790;
    chord(game,id);
    game.step();
    assert.equal(a.state,'art',style.kind);
    assert.equal(a.meter,0);
    const frames=[];
    let hp=100;
    for(let f=0;f<100;f++) {
      game.step();
      if(hp!==b.hp) frames.push([a.frame,hp-b.hp]);
      hp=b.hp;
      if (a.state==='ready') break;
    }
    assert.deepEqual(frames,art.beats.map(([frame,dmg])=>[frame,dmg]),style.kind+' beats');
    assert.equal(a.meter,0,style.kind+' free energy');
    assert.equal(a.state,'ready');
    assert.equal(a.lift,0);
  }
}

function bot(seed) {
  let next = 0;
  let sequence = null;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const aggression = .5 + random() * .32;
  return (game, id) => {
    const cat = game.cats[id], foe = game.cats[1 - id];
    if (sequence && (!cat.motion || cat.motion.face!==cat.face)) sequence = null;
    if (sequence) {
      if(game.tick-cat.motion.last<3)return;
      tap(game,id,sequence.shift());
      if(!sequence.length) {
        techniques++;
        sequence=null;
      }
      return;
    }
    if (--next > 0) return;
    cat.keys.clear();
    next = 8 + Math.floor(random() * 13);
    const distance = Math.abs(cat.x - foe.x);
    const roll = random();
    const toward = cat.face>0 ? 'right' : 'left';
    if (cat.state === 'hurt') return;
    if (Duel.canChase(cat) && roll<.73) return tap(game,id,'light');
    if (cat.y) return tap(game,id,'light');
    if (distance<326 && !cat.locked && roll<.12) return tap(game,id,'throw');
    if (cat.meter === 100 && distance < 490 && roll < .84) return tap(game,id,'super');
    if (cat.meter>=50 && cat.meter<100 && distance < 421 && roll < .25) return chord(game,id);
    if (commands && !cat.locked && roll>.65) {
      const away=cat.face>0?'left':'right';
      const useful=Duel.commands.filter(c=>{
        const m=cat.moves[c.id];
        return distance<m.travel+m.reach+140 && (c.id!=='upper'||distance<391) && (c.id!=='riposte'||distance<443);
      });
      if(useful.length) {
        const spec=useful[Math.floor(random()*useful.length)];
        sequence=[...spec.path].map(k=>k==='D'?'down':k==='F'?toward:away).concat(spec.button);
        tap(game,id,sequence.shift());
        return;
      }
    }
    if (distance > 492) {
      cat.keys.add(toward);
      if (roll < .14) tap(game,id,'jump');
      else if (distance<656 && roll>.56) tap(game,id,'heavy');
    } else if (roll > aggression && foe.moves[foe.state]) {
      cat.keys.add(cat.face>0?'left':'right');
      if (Duel.strike(foe).band==='下段' && roll<.94) cat.keys.add('down');
    }
    else if (roll > .91) cat.keys.add(cat.face>0 ? 'left' : 'right');
    else if (roll < .07) tap(game,id,'jump');
    else if (roll < .15) {cat.keys.add('down'); tap(game,id,'light');}
    else if (distance > 378 && roll > .65) cat.keys.add(toward);
    else tap(game,id,distance < 378 && roll > .49 ? 'light' : 'heavy');
  };
}

function play(i, j, seed) {
  const game = start(i,j,() => {});
  const left = bot(seed * 977 + 1);
  const right = bot(seed * 2239 + 9876);
  while (game.phase === 'fight') {
    if (!game.freeze) {
      left(game,0);
      right(game,1);
    }
    game.step();
  }
  return game.winner < 0 ? .5 : Number(game.winner === 0);
}

assert.equal(new Set(Roster.map(style => style.kind)).size, 12);
Roster.forEach((style, i) => checkMoves(i,style));
Roster.forEach(checkArt);
// Exercise both the signature mechanic and its defensive timing in actual matches.
function duel(left, right, frames, input) {
  const index = name => Roster.findIndex(style => style.kind === name);
  const events = [];
  const game = start(index(left), index(right), (event, cat, data) => events.push({event, data}));
  game.cats[0].x = 490;
  game.cats[1].x = 790;
  game.cats[0].meter = 100;
  for (let i=0; i<frames; i++) {
    input(game,i);
    game.step();
  }
  return { events, target: game.cats[1] };
}
for(const [kind, key] of [['tank','armor'],['shadow','dodge']]) {
  const {target,events}=duel('cream',kind,12,(g,i)=>{
    if (!i) { g.cats[1].meter=50; chord(g,1); }
    if (i===2) tap(g,0,'light');
  });
  assert.equal(target.hp,key==='armor'?97:100);
  assert.equal(events.some(e=>e.event==='armor'),key==='armor');
}
for (const kind of ['bamboo','tank','tiger','volt']) {
  const {target,events}=duel(kind,'cream',52,(g,i)=>{
    if (!i) chord(g,0);
    if (kind==='tiger' && !i) g.input(1,'right',true);
    if (kind==='volt' && !i) tap(g,1,'jump');
  });
  if (kind==='bamboo') assert(target.x<790);
  if (kind==='tank') assert(target.x>930);
  if (kind==='tiger') assert(events.some(e=>e.data?.broken));
  if (kind==='volt') assert.equal(target.hp,100);
}
for (const guardFrame of [0,38]) {
  const result = duel('tiger','cream',46,(game,i) => {
    if (!i) tap(game,0,'super');
    if (i===guardFrame) game.input(1,'right',true);
  });
  if (guardFrame===0) {
    assert(result.events.some(e => e.event==='hit' && e.data.broken));
    assert.equal(result.target.hp,71);
  } else {
    assert(result.events.some(e => e.event==='parry'));
    assert.equal(result.target.hp,100);
  }
}
for (const [kind,hp] of [['tank',97],['shadow',100],['cream',91]]) {
  const { target } = duel('cream',kind,12,(game,i) => {
    if (!i) tap(game,1,'heavy');
    if (i===3) tap(game,0,'light');
  });
  assert.equal(target.hp,hp,kind+' wind-up vs jab');
}
// The feint must actually retreat, then close the distance in either facing.
for (const id of [0,1]) {
  const tux = Roster.findIndex(style => style.kind === 'tux');
  const game = start(tux,tux,() => {});
  const cat = game.cats[id];
  const x = cat.x;
  tap(game,id,'heavy');
  const turn=Math.floor(cat.style.heavy.start*.46);
  for (let i=0;i<=turn;i++) game.step();
  assert(Math.abs((cat.x - x) * cat.face+72)<.001);
  for (let i=turn;i<cat.style.heavy.start;i++) game.step();
  assert(Math.abs((cat.x - x) * cat.face-cat.style.heavy.travel)<.001);
}
// Motion and contact regression, including hitstop, a change of side and wall safety.
function drill(slot, id, gap, move, follow=-1, block=false, corner=false) {
  const events=[];
  const m=start(slot,slot,(type,cat,meta)=>events.push({type,meta}));
  const [a,b]=[m.cats[id],m.cats[1-id]];
  const dir=a.face;
  b.x=corner?(id?Duel.bounds.left:Duel.bounds.right):640+dir*gap/2;
  a.x=b.x-dir*gap;
  const origin=a.x;
  a.meter=100;
  const forward=id?'left':'right';
  if (block) {
    m.input(1-id,forward,true);
    if(a.style.band==='下段') m.input(1-id,'down',true);
  }
  if(move==='rush')m.input(id,forward,true);
  if(move==='art')chord(m,id);
  else tap(m,id,move==='rush'?'heavy':move);
  if(move==='rush')m.input(id,forward,false);
  let tick=-1, rise=0, last=origin, travel=0, chase=false;
  for(let n=0;n<167;n++){
    if(tick===follow && follow>=0 && a.state!=='chase'){
      tap(m,id,'light');
      tick=100;
    }
    m.step();
    if (Duel.canChase(a) && tick<0) tick=0;
    else if(!m.freeze && tick>=0) tick++;
    chase ||= a.state==='chase';
    travel+=Math.abs(a.x-last);
    last=a.x;
    rise=Math.max(rise,a.lift);
    for(const c of m.cats) {
      assert(c.x>=Duel.bounds.left-.001 && c.x<=Duel.bounds.right+.001 && c.y>=0 && c.lift>=0, c.style.kind+' bounds');
    }
    if(!a.pass) assert((b.x-a.x)*a.face>200 && b.face===-a.face);
  }
  return {a,b,chase,travel,rise,hits:events.filter(e=>e.type==='hit'),events};
}
for(const [i,style] of Roster.entries()) {
  for(const id of [0,1]){
    for (const late of [0,8,12]) {
      for (const [key,gap] of [['heavy',448],['rush',590]]) {
        const label=[style.kind,id,key,late].join(' ');
        const result=drill(i,id,gap,key,late);
        assert(result.chase,label+' did not launch');
        assert.equal(result.hits.length,2,label+' missed');
        assert(result.events.some(e=>e.type==='bounce'),label+' did not bounce');
        assert.equal(result.b.hp,100-(key==='rush'?style.rush:style.heavy).damage-7,label);
        assert.equal(result.a.state,'ready');
      }
    }
    const blocked=drill(i,id,590,'rush',0,true);
    assert(!blocked.chase && blocked.b.hp===100,style.kind+' blocked');
    const miss=drill(i,id,915,'rush');
    assert(miss.b.hp===100 && miss.travel>270);
    for(const key of ['art','super']){
      const test=drill(i,id,504,key);
      const expected=key==='art'?style.art:style.ultimate;
      assert.equal(test.hits.length,expected.beats.length,style.kind+' '+key+' midrange');
    }
    if(['calico','shadow'].includes(style.kind)){
      const expected=id?-1:1;
      const swap=drill(i,id,300,'super');
      assert.equal(swap.a.face,-expected);
      assert.equal(swap.hits.length,3);
      assert.equal(drill(i,id,300,'super',-1,true).a.face,expected);
      const wall=drill(i,id,300,'super',-1,false,true);
      assert.equal(wall.a.face,expected);
      assert.equal(wall.hits.length,3);
      assert.equal(wall.events.filter(e=>e.type==='wall').length,1);
    }
  }
}
console.log('Rush, airborne pursuit, slams, guard, whiffs, crossovers and wall rebounds passed');
// Guard is relative to facing. Check each mix-up using the actual key buffer.
function scenario(slot,id,gap,wall=false) {
  const events=[];
  const g=start(slot,slot,(type,cat,data)=>events.push({type,data}));
  const a=g.cats[id], b=g.cats[1-id];
  const back=a.face>0?'right':'left';
  b.x=wall?(id?Duel.bounds.left:Duel.bounds.right):640+a.face*gap/2;
  a.x=b.x-gap*a.face;
  const run=n=>{while(n-->0)g.step()};
  return {g,a,b,back,events,run};
}
for(const id of [0,1]){
  for(const low of [true,false])for(const crouch of [true,false]){
    const {g,a,b,back,run,events}=scenario(8,id,312);
    g.input(b.id,back,true);
    if(crouch)g.input(b.id,'down',true);
    run(6);
    if(low)g.input(id,'down',true);
    tap(g,id,low?'light':'heavy');
    run(40);
    assert.equal(b.hp===100,crouch===low);
    assert(events.some(e=>crouch===low?e.type==='block':e.data?.wrong===(low?'下段':'上段')));
  }
  for(const [slot,style] of Roster.entries()){
    for(const wall of [false,true]){
      const {g,a,b,back,events}=scenario(slot,id,298,wall);
      const original=a.face;
      g.input(b.id,back,true);
      g.input(b.id,'down',true);
      tap(g,id,'throw');
      let grab=0;
      for(let n=0;n<124;n++) {
        g.step();
        if(g.pair)grab++;
        for(const c of g.cats)assert(c.x>=Duel.bounds.left-.01 && c.x<=Duel.bounds.right+.01 && c.lift>=0);
      }
      assert.equal(grab,style.toss.end,style.kind);
      assert.equal(events.filter(e=>e.data?.toss).length,1);
      assert.equal(b.hp,100-style.toss.damage);
      assert.equal(a.face,original*Math.sign(style.toss.path.at(-1)[3]));
      assert.equal(b.face,-a.face);
      assert.equal(a.state,'ready');
      assert.equal(a.grip,null);
      // After the exchange the victim must guard in the new direction.
      assert.equal(Duel.guardBand(b),a.face===original?'蹲防':'');
    }
  }
  for(const test of ['jump','tech','simultaneous','whiff','late','interrupt']){
    const {g,a,b,events,run}=scenario(0,id,test==='whiff'?415:303);
    tap(g,id,'throw');
    if(test==='jump')tap(g,b.id,'jump');
    if(test==='interrupt')tap(g,b.id,'light');
    if(test==='simultaneous')tap(g,b.id,'throw');
    if(test==='tech'||test==='late'){
      run(test==='late'?15:14);
      tap(g,b.id,'throw');
    }
    run(105);
    assert.equal(events.some(e=>e.type==='tech'),['tech','simultaneous'].includes(test),test);
    assert.equal(b.hp,test==='late'?85:100,test);
    if(test==='interrupt') assert(a.hp<100);
  }
}
console.log('High/low guard, 12 throws on both sides, corners, tech, interruptions and evasion passed');
// A grounded sweep cannot hit the jumping cat at the apex. It can catch
// the landing if the extended tail is still on the boards.
for(const id of [0,1]){
  const {g,a,b,run}=scenario(9,id,398);
  b.y=204;
  b.vy=1;
  b.state='air';
  tap(g,id,'heavy');
  run(20);
  assert.equal(b.hp,100);
  run(2);
  assert(b.hp<100 && a.connected===0);
}

for (let i = 0; i < Roster.length; i++) {
  for (let j = i + 1; j < Roster.length; j++) {
    let score = 0;
    for (let seed = 1; seed <= seeds; seed++) {
      score += play(i, j, seed) + 1 - play(j, i, seed);
    }
    wins[i] += score;
    wins[j] += 2 * seeds - score;
    rates[i][j] = score / (2 * seeds);
    rates[j][i] = 1 - rates[i][j];
  }
}
const pct = value => (100 * value).toFixed(1);
console.log(seeds * 132, 'rounds');
if(commands) {
  assert(techniques>0);
  console.log(techniques, 'command sequences');
}
for (const [i,style] of Roster.entries()) {
  const opponents = rates[i].filter(Number.isFinite);
  const worst = Math.min(...opponents);
  console.log(style.name, pct(wins[i] / (seeds * 22)), 'lowest', pct(worst), Roster[rates[i].indexOf(worst)].name);
}
