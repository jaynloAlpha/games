// Run from the repository with node scripts/check-cat-practice.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const code = ['roster','stances','combat','practice'].map(name =>
  fs.readFileSync(path.join(__dirname,'..','games','cat-duel',name+'.js'),'utf8'));
const {Duel,Practice,Roster} = new Function(code.join('\n')+'\nreturn {Duel,Practice,Roster};')();

function advance(session, steps) {
  for (let i = 0; i < steps; i++) session.step();
}
function tap(game,...keys) {
  for (const key of keys) game.input(0,key,true);
  for (const key of keys) game.input(0,key,false);
}
function player(session) {
  const game = session.match, id = session.lesson.id;
  const forward = session.reversed ? 'left' : 'right';
  const back = session.reversed ? 'right' : 'left';
  const target = {
    jab:['light'], smash:['heavy'], rush:[forward,'heavy'], sweep:['down','light'],
    toss:['throw'], art:['down','heavy'], flurry:['super']
  };
  if (target[id]) return tap(game,...target[id]);
  switch (id) {
    case 'dart': case 'riposte': case 'upper': case 'pounce': case 'skill':
      for (const key of {dart:['down',forward,'light'],riposte:['down',back,'light'],
        upper:['down','down','heavy'],pounce:[forward,'down',forward,'heavy'],
        skill:['down',forward,'down',forward,'light']}[id]) {
        tap(game,key);
        advance(session,6);
      }
      break;
    case 'high': case 'low':
      if (id === 'low') game.input(0,'down',true);
      game.input(0,back,true);
      break;
    case 'tech':
      advance(session,68);
      tap(game,'throw');
      break;
    case 'dive':
      tap(game,'jump');
      advance(session,13);
      tap(game,'light');
      break;
    case 'chase':
      tap(game,'heavy');
      advance(session,24);
      tap(game,'light');
      break;
    case 'double': case 'combo': case 'chain':
      tap(game,'light');
      advance(session,15);
      tap(game,'light');
      if (id === 'double') break;
      advance(session,15);
      tap(game,'heavy');
      if (id === 'chain') {
        advance(session,19);
        tap(game,'light');
      }
      break;
    default: throw new Error('Untested lesson '+id);
  }
}
let tested = 0;
for (const [index,style] of Roster.entries()) {
  const game = new Duel.Match(()=>{},[index,(index+1)%Roster.length]);
  const p = new Practice(game);
  for (const reversed of [false,true]) {
    p.reversed = reversed;
    for (let n=1;n<p.lessons.length;n++) {
      p.select(n);
      const label = [style.name,reversed,p.lesson.id].join(' ');
      p.reset(true);
      let shown = false;
      for (let t=0;t<300 && p.demo;t++) {
        p.step();
        if (p.passed) shown = true;
      }
      assert.ok(shown && !p.demo, 'demo '+label);
      assert.equal(p.hits+p.damage+p.wins,0,'demo score '+label);
      assert.ok(game.cats.every(c=>!c.keys.size || c.stationary),label);
      player(p);
      advance(p,170-p.age);
      assert.equal(p.wins,1,'player '+label);
      if (!p.lesson.defend) assert.ok(p.damage>0,label);
      if (p.lesson.id === 'chain') {
        assert.equal(p.hits,4);
        assert.equal(p.damage,6+7+style.heavy.damage+7);
      }
      if (p.lesson.id === 'toss') assert.equal(p.damage,style.toss.damage);
      if (p.lesson.id === 'flurry') assert.equal(p.hits,style.ultimate.beats.length);
      if (p.lesson.role) {
        const beats=style.commands[p.lesson.id].beats;
        assert.equal(p.hits,beats.length,label);
        assert.equal(p.damage,beats.reduce((sum,b)=>sum+b[1],0),label);
      }
      assert.equal(game.phase,'fight');
      assert.ok(game.cats.every(c=>c.meter===100 && c.hp===100),label);
      tested++;
    }
  }
}
console.log(tested+' demonstrations and '+tested+' independent player sequences passed');
const game = new Duel.Match(()=>{});
const p = new Practice(game);
function select(id) { p.select(p.lessons.findIndex(l=>l.id===id)); }
select('sweep');
tap(game,'light');
advance(p,33);
assert.equal(p.hits+p.wins,0);
assert.ok(p.notice.includes('挡住'));
select('jab');
game.cats[1].x=1080;
tap(game,'light');
advance(p,45);
assert.equal(p.wins,0);
assert.ok(p.notice.includes('没有打中'));
select('combo');
tap(game,'light');
advance(p,34);
tap(game,'light');
advance(p,15);
tap(game,'heavy');
advance(p,110);
assert.equal(p.wins,0);
select('low');
game.input(0,'left',true);
advance(p,130);
assert.equal(p.wins,0);
select('high');
game.input(0,'down',true);
game.input(0,'left',true);
advance(p,130);
assert.equal(p.wins,0);
select('tech');
advance(p,130);
assert.equal(p.wins,0);
for (const guard of [1,2,3]) {
  p.dummy=guard;
  select('free');
  advance(p,17);
  if (guard===3) assert.ok(game.cats[1].y>0);
  else assert.equal(Duel.guardBand(game.cats[1]),guard===1?'站防':'蹲防');
}
p.dummy=0;
select('free');
for (let i=0;i<55;i++) {
  game.cats[0].x=500;
  game.cats[1].x=800;
  game.cats[1].hp=1;
  tap(game,'super');
  advance(p,170);
  assert.equal(game.phase,'fight');
  assert.equal(game.time,3600);
  assert.equal(game.cats[1].hp,100);
  assert.equal(game.cats[0].meter,100);
}
assert.equal(p.wins,0);
console.log('Guard, whiffs, broken combos, missed techs, free practice and repeated supers passed');
