// Regression tests for particle timing and mirroring. No browser required.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const code=['roster','stances','combat','cats','cinema','fx','arena'].map(name=>
  fs.readFileSync(path.join(__dirname,'..','games','cat-duel',name+'.js'),'utf8'));
const {Duel,Roster,Arena,FightFX,Cats}=new Function('Image',code.join('\n')+
  '\nreturn {Duel,Roster,Arena,FightFX,Cats};')(class {});
const arena=new Arena({getContext(){return null}});
arena.height=720;arena.floor=564;
const game=new Duel.Match(()=>{});
const original=JSON.stringify(game.cats);

function render(effect,heads,attacker){
  let depth=0,calls=0;
  const gradient={addColorStop(){}};
  arena.ctx=new Proxy({},{
    set(obj,key,value){
      if(key==='globalAlpha')assert.ok(value>=0 && value<=1,'alpha: '+value);
      return true;
    },
    get(obj,key){
      if(key==='globalAlpha')return 1;
      if(key==='save')return ()=>depth++;
      if(key==='restore')return ()=>{assert.ok(depth>0);depth--};
      return (...args)=>{
        calls++;
        for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),key);
        return gradient;
      };
    }
  });
  FightFX.shade(arena);
  FightFX.draw(arena,effect,true);
  FightFX.draw(arena,effect,false,heads);
  if(attacker) {
    let samples=0;
    for(const frame of [1,6,attacker.moves.skill.start,...attacker.moves.skill.beats.map(b=>b[0]+2),attacker.moves.skill.end-1]) {
      const cat={...attacker,state:'skill',frame,locked:attacker.moves.skill.end-frame,spacing:384};
      const pose=Cats.pose(cat,frame/60);
      const before=calls;
      FightFX.technique(arena.ctx,cat,pose,true);
      arena.slash(cat,pose);
      if(calls>before)samples++;
      if(frame===cat.moves.skill.end-1)assert.equal(calls,before);
      assert.equal(depth,0);
    }
    assert.ok(samples>=2);
  }
  assert.equal(depth,0);
  return calls;
}

function exercise(style,id) {
  arena.reset();
  const cat=Duel.fighter(id,640,style);
  const point={x:640,y:94};
  for(const name of ['block','parry','tech','catch','armor']){
    arena.event(name,cat,{...point,defense:'蹲防'});
    const e=arena.effects.at(-1);
    assert.ok(e.guard);
    assert.equal(e.dir,-cat.face);
    if(name==='block')assert.ok(e.y<50);
  }
  const start=arena.effects.length;
  cat.vx=-16*cat.face;
  for(const name of ['dash','land','jump','bounce','wall','heave'])arena.event(name,cat);
  assert.equal(arena.effects[start].dir,cat.face);
  cat.state='smash';cat.frame=style.heavy.start;
  arena.event('hit',cat,{...point,heavy:true});
  arena.event('hit',cat,{...point,heavy:true,final:true});
  const hit=arena.effects.find(e=>e.big);
  assert.ok(hit && hit.dir===cat.face);
  const targets=[cat,Duel.fighter(1-id,cat.x+cat.face*312,style)];
  const heads=FightFX.faceCenters(targets,targets.map(c=>Cats.pose(c,0)));
  assert.ok(heads.every(p=>Number.isFinite(p.x+p.y) && p.r>0));
  const bounce=arena.effects.find(e=>e.type==='burst' && e.ground && !e.guard);
  assert.equal(bounce.floorDelay,0);
  assert.ok(arena.effects.some(e=>e.type==='plume' && e.hot && e.life>hit.age));
  const log=structuredClone(arena.effects);
  render(hit,heads,cat);
  for(const e of arena.effects) {
    const geometry=structuredClone(e);
    for(const age of [.65,2,3.7,5,9,14,Math.min(23,e.life-1),e.life-.1]){
      e.age=age;
      render(e,heads);
      assert.deepEqual(e,{...geometry,age});
    }
    e.age=0;
  }
  game.freeze=5;
  arena.step(game);
  assert.ok(hit.age>0 && hit.age<1);
  game.freeze=0;
  for(let t=0;t<48;t++)arena.step(game);
  assert.equal(arena.effects.length,0);
  assert.equal(arena.gusts.length,0);
  return log;
}
for(const s of Roster)for(const id of [0,1]){
  assert.deepEqual(exercise(s,id),exercise(s,id));
}
assert.equal(JSON.stringify(game.cats),original);
console.log('12 styles on both sides: replays, draw state, impacts, guard, dust and cleanup passed');
