// Run from the repository root with node scripts/check-cat-skills.cjs.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const code=['roster','stances','combat','cats'].map(file=>
  fs.readFileSync(path.resolve(__dirname,'../games/cat-duel/'+file+'.js'),'utf8')).join('\n');
const {Roster,Duel,Cats}=new Function('Image',code+'\nreturn {Roster,Duel,Cats}')(class Image{});
const csv=['kind,frame,beat,contact,face,root_x,lift,hip_x,hip_y,head_x,head_y,paw_x,paw_y,reach,level,gap'];
assert.equal(new Set(Roster.map(s=>s.skill.name)).size,12);
function setup(slot=0,id=0,gap=465,wall=false) {
  const events=[];
  const g=new Duel.Match((type,cat,data)=>events.push([type,cat?.frame,data]),[slot,slot]);
  g.phase='fight';
  g.solo=false;
  const a=g.cats[id], b=g.cats[1-id];
  b.x=wall?(id?Duel.bounds.left:Duel.bounds.right):640+a.face*gap/2;
  a.x=b.x-gap*a.face;
  const front=id?'left':'right';
  const keys=['down',front,'down',front,'light'];
  const tap=(key,player=id)=>{ g.input(player,key,true);g.input(player,key,false); };
  const run=n=>{for(let i=0;i<n;i++)g.step()};
  function perform(space=5) {
    for(const [i,key] of keys.entries()) {
      tap(key);
      assert.equal(Duel.skillProgress(a,g.tick),(i+1)%5);
      if(i<4)run(space);
    }
  }
  return {g,a,b,events,tap,run,perform,front,keys};
}
const paths=new Set();
for (const [slot,style] of Roster.entries()){
 const skill=style.skill, dmg=skill.beats.reduce((sum,b)=>sum+b[1],0);
 assert(dmg<=21 && dmg>=13);
 for(const id of [0,1]) {
  for (const wall of [false,true]) {
   for(const gap of [285,465]){
    const {g,a,b,events,perform}=setup(slot,id,gap,wall);
    const startFace=a.face, label=[style.kind,id,gap,wall].join('/');
    perform(id?0:6);
    const path=[];
    for(let j=0;j<140;j++){
      g.step();
      for(const c of g.cats) assert(c.x>=Duel.bounds.left-.01 && c.x<=Duel.bounds.right+.01 && c.lift>=0,label);
      if(a.state!=='skill' || g.freeze)continue;
      const s=Duel.strike(a), p=Cats.pose(a,g.tick/60);
      const paw=p.paws[style.kind==='sand'?s.far?0:2:s.far?1:3];
      const values=[a.face,a.x,a.lift,p.hip.x,p.hip.y,p.head.x,p.head.y,paw.x,paw.y,s.reach,s.level,a.spacing];
      assert(values.every(Number.isFinite),label);
      path.push([Math.round(a.x),Math.round(a.lift)]);
      if(!id && !wall && gap===465)csv.push([style.kind,a.frame,s.index,+s.active,...values.map(v=>v.toFixed(2))].join(','));
    }
    if(!id && !wall && gap===465) {
      paths.add(JSON.stringify(path));
      assert.equal(path.length,skill.end,label);
    }
    const hits=events.filter(([name])=>name==='hit');
    assert.equal(hits.length,skill.beats.length,label);
    assert.equal(100-b.hp,dmg,label);
    assert.equal(a.meter,0);
    assert.equal(a.face,style.kind==='shadow'&&!wall ? -startFace : startFace,label);
    assert.equal(b.face,-a.face);
    assert.equal(a.lift+b.y+b.vy,0,label);
    assert.equal(a.state,'ready',label);
    assert(!b.launched && !b.knockdown,label);
   }
  }
  for(const crouch of [false,true]){
    const {g,a,b,events,run,perform,front}=setup(slot,id);
    b.stationary=true;
    g.input(b.id,front,true);
    if(crouch)g.input(b.id,'down',true);
    run(9);
    perform();run(118);
    const correct=skill.band==='普通'||crouch===(skill.band==='下段');
    assert.equal(b.hp===100,correct,style.kind+' guard '+crouch);
    assert.equal(events.some(e=>e[0]==='block'),correct,style.kind);
    if(correct)assert.equal(a.face,id?-1:1);
  }
  const {a,b,run,perform}=setup(slot,id,960);
  perform();run(125);
  assert.equal(a.state,'ready');
  assert.equal(b.hp,100,style.kind+' whiff');
 }
}
assert.equal(paths.size,Roster.length);
for(const id of [0,1]){
  for(const mode of ['oneTick','overlap','bothHeld','late','total','wrong','interrupted','reset','repeat','dash','low','frontDash']){
    const {g,a,run,tap,keys,front}=setup(0,id);
    const back=id?'right':'left';
    const press=key=>g.input(id,key,true);
    const up=key=>g.input(id,key,false);
    if(mode==='dash'||mode==='frontDash'){
      if(mode==='frontDash')tap('down');
      tap(front);run(3);tap(front);run(1);
      assert.equal(a.state,'dash',mode);
      continue;
    }
    if(mode==='low'){press('down');tap('light');run(1);assert.equal(a.state,'sweep');continue}
    if(mode==='repeat'){
      press('down');press('down');press(front);press('down');press(front);
      assert.equal(Duel.skillProgress(a,g.tick),2);
      continue;
    }
    if(mode==='overlap'||mode==='bothHeld'){
      press('down');press(front);up('down');press('down');up(front);press(front);
      if(mode==='overlap')up('down');
    } else {
      for(const [i,key] of keys.slice(0,4).entries()){
        tap(mode==='wrong'&&i===1?back:key);
        if(mode==='reset'&&i===2)g.release();
        if(mode==='interrupted'&&i===1)tap('heavy');
        if(mode==='late'&&i===3)run(20);
        if(mode==='total')run(16);
      }
    }
    tap('light');run(1);
    assert.equal(a.state==='skill',['oneTick','overlap','bothHeld'].includes(mode),mode);
    assert(!a.buffer.some(action=>action.key==='skill'));
  }
}
// The projectile reaches beyond round-start distance but misses a timed jump.
for(const jump of [true,false]){
 const {a,b,run,perform,tap}=setup(7,0,648);
 perform();run(8);
 if(jump)tap('jump',1);
 run(76);
 assert.equal(b.hp,jump?100:87);
 assert.equal(a.state,'ready');
}
// Armor is live only during the charge and absorbs one light hit.
{
 const {a,b,events,run,perform,tap}=setup(5,0,300);
 perform();run(4);tap('light',1);run(65);
 assert(events.some(e=>e[0]==='armor'));
 assert.equal(a.hp,97);assert.equal(b.hp,81);
}
fs.mkdirSync('target',{recursive:true});
// Exercise the inputs independently of the chart used by the game UI.
const commandRows=['kind,move,frame,active,x,lift,head_x,head_y,hip_x,hip_y,forepaw_x,forepaw_y,tail_extension'];
const ids=['dart','riposte','upper','pounce','skill'];
const chart=['DFJ','DBJ','DDK','FDFK','DFDFJ'];
const commandNames=new Set();
function playMotion(scene,code,split=4) {
  const {a,tap,run,front}=scene;
  const keys={D:'down',F:front,B:front==='right'?'left':'right',J:'light',K:'heavy'};
  for (let j=0;j<code.length;j++) {
    tap(keys[code[j]]);
    if(j<code.length-1)run(split);
  }
  run(1);
}
let cases=0;
for (const [slot,style] of Roster.entries()) {
  for(const [i,state] of ids.entries()) {
    const move=style.commands[state], label=style.kind+'/'+state;
    commandNames.add(move.name);
    for (const id of [0,1]) {
      for(const wall of [false,true])for(const guard of [0,1,2]) {
        const scene=setup(slot,id,wall?286:Duel.commands[i].gap,wall);
        const {a,b,g,run,front}=scene;
        if(guard) {
          b.stationary=true;
          g.input(b.id,front,true);
          if(guard===2) g.input(b.id,'down',true);
          run(9);
        }
        playMotion(scene,chart[i],wall?0:8);
        assert.equal(a.state,state,label);
        assert.equal(a.meter,0);
        const blocked=guard && (move.band==='普通'||(move.band==='下段')===(guard===2));
        const frames=[];
        let low=a.x, high=a.x;
        for(let j=0;j<134;j++) {
          if(!g.freeze && a.state===state) {
            const p=Cats.pose(a,g.tick/60), s=p.attack;
            const paw=p.paws[s.far?1:3];
            const values=[a.x,a.lift,p.head.x,p.head.y,p.hip.x,p.hip.y,paw.x,paw.y,p.rope||0];
            assert.ok(values.every(Number.isFinite),label);
            if(!wall && !id && !guard)
              commandRows.push([style.kind,state,a.frame,+s.active,...values.map(v=>v.toFixed(2))].join(','));
            low=Math.min(a.x,low);high=Math.max(a.x,high);frames.push(a.frame);
          }
          g.step();
          for(const fighter of g.cats) assert(fighter.x>=Duel.bounds.left-.01 && fighter.x<=Duel.bounds.right+.01,label+' wall');
        }
        if(!wall && state==='riposte')assert(id?high>480+move.slip:low<537-move.slip,label+' dodge');
        if(!guard) {
          assert.equal(frames.length,move.end,label);
          assert.equal(100-b.hp,move.beats.reduce((n,b)=>n+b[1],0),label);
        } else assert.equal(b.hp===100,!!blocked,label+' guard '+guard);
        assert.equal(a.lift+b.lift+a.y+b.y,0,label);
        assert(!b.knockdown && !b.launched,label);
        assert.equal(a.state,'ready');
        cases++;
      }
      const whiff=setup(slot,id,956);
      playMotion(whiff,chart[i]);whiff.run(126);
      assert.equal(whiff.b.hp,100,label+' whiff');
      assert.equal(whiff.a.state,'ready');
    }
  }
  const follow=setup(slot,0,318);
  follow.tap('light');follow.run(8);
  playMotion(follow,'DFJ',1);
  follow.run(44);
  assert.equal(follow.a.combo,1+style.commands.dart.beats.length,style.kind+' jab cancel');
  const anti=setup(slot,0,328);
  anti.b.y=188;anti.b.vy=1;anti.b.state='air';
  playMotion(anti,'DDK',0);anti.run(26);
  assert(anti.b.hp<100,style.kind+' air intercept');
}
assert.equal(commandNames.size,60);
for(const id of [0,1]) {
  for(const i of [0,1,2,3,4]) {
    const scene=setup(0,id);
    playMotion(scene,chart[i],13);
    assert.equal(scene.a.state,ids[i],chart[i]+' slower input');
    const bad=setup(0,id);
    playMotion(bad,chart[i],19);
    assert(!ids.includes(bad.a.state),chart[i]+' timeout');
  }
  for(const dir of ['left','right']) {
    const {a,g,tap,run}=setup(0,id);
    g.input(id,'down',true);g.input(id,dir,true);tap('light');run(1);
    assert.equal(a.state,'sweep');
  }
  for (const code of ['DDK','DFJ','FDFK']) {
    const scene=setup(0,id);
    scene.tap(code[0]==='D'?'down':scene.front);scene.g.release();
    playMotion(scene,code.slice(1));
    assert(!ids.includes(scene.a.state),'pause reset '+code);
  }
}
fs.writeFileSync('target/commands-motion.csv',commandRows.join('\n')+'\n');
console.log(cases,'guard/corner/side tests, 120 whiffs, 12 jab cancels, 12 air intercepts, timing and priority passed.',commandRows.length-1,'poses');
fs.writeFileSync('target/skill-motion.csv',csv.join('\n')+'\n');
console.log('12 distinct techniques, 96 complete sequences, 48 guard, 24 whiff, mirrored inputs, armor, card, jump and recovery passed. Motion samples:',csv.length-1);
