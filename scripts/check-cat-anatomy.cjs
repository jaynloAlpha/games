// Run from the repository root after changing poses or body proportions.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const code=['roster','stances','combat','cats'].map(file=>
  fs.readFileSync(path.resolve(__dirname,'../games/cat-duel/'+file+'.js'),'utf8')).join('\n');
const {Roster,Duel,Cats}=new Function('Image',code+'\nreturn {Roster,Duel,Cats}')(class Image{});
const csv=['kind,state,frame,hip_x,hip_y,waist_x,waist_y,ribs_x,ribs_y,neck_x,neck_y,head_x,head_y,knee_x,knee_y,hock_x,hock_y,elbow_x,elbow_y,wrist_x,wrist_y,paw_x,paw_y,lumbar_offset'];
const xy=pt=>[pt.x,pt.y];
let samples=0;
for(const [i,style] of Roster.entries()) {
  const g=new Duel.Match(()=>{},[i,i]);
  g.phase='fight';g.solo=false;
  const [a,b]=g.cats;
  const bend=[],jaw=[];
  const trace=(cat,t,save=false)=>{
    const p=Cats.pose(cat,t);
    const s=p.spine;
    const [,,hind,fore]=p.limbs;
    const label=[style.kind,cat.state,cat.frame].join('/');
    const data=[p.hip,s.waist,s.thorax,s.neck,p.head,hind.elbow,hind.ankle,fore.elbow,fore.ankle,p.paws[3]].flatMap(xy);
    data.push(s.curve);
    assert(data.every(Number.isFinite),label);
    assert(s.depth>0&&s.len>0&&Math.abs(s.curve)<=21,label);
    for(const [id,l] of p.limbs.entries()){
      assert([l.angle,l.d,l.elbow.x,l.elbow.y,l.ankle.x,l.ankle.y].every(Number.isFinite),label);
      assert(l.upper>l.lower&&l.joint<l.wrist&&l.wrist<1,label);
      const end=p.paws[id];
      assert(Math.hypot(l.root.x+l.d*Math.cos(l.angle)-end.x,l.root.y+l.d*Math.sin(l.angle)-end.y)<.011,label);
    }
    if(save){
      csv.push([style.kind,cat.state,cat.frame,...data.map(n=>n.toFixed(3))].join(','));
      assert.deepEqual(Cats.pose(cat,t),p,label+' should replay identically');
    }
    samples++;
    return p;
  };
  const idle=trace(a,0);
  for(let f=1;f<60;f++){
    const p=trace(a,f/60);
    assert.deepEqual(p.paws[2],idle.paws[2],style.kind+' sliding rear foot');
    assert(Math.hypot(p.head.x-p.shoulder.x,p.head.y-p.shoulder.y)>51,style.kind+' jaw');
  }
  // Put both cats in actual hit stop and recovery, in both facing directions.
  for(const id of [0,1]){
    const m=new Duel.Match(()=>{},[i,i]);m.phase='fight';m.solo=false;
    m.cats[0].x=465;m.cats[1].x=815;
    m.input(id,'light',true);m.input(id,'light',false);
    let clock=0,contact=false;
    for(let f=0;f<70;f++) {
      if(!m.freeze)clock++;
      m.step();
      const striker=m.cats[id],defender=m.cats[1-id];
      const p=trace(striker,clock/60,id===0&&striker.state==='jab'&&!m.freeze);
      const q=trace(defender,clock/60,id===0&&defender.state==='hurt'&&!m.freeze);
      if(striker.state==='jab')bend.push(p.spine.curve);
      if(defender.state==='hurt'){
        contact=true;
        jaw.push(q.head.y-q.shoulder.y);
      }
    }
    assert(contact,style.kind+' jab missed');
  }
  assert(Math.max(...bend)-Math.min(...bend)>3,style.kind+' stiff waist');
  assert(Math.max(...jaw)-Math.min(...jaw)>1,style.kind+' locked neck');
  // Also scrub every authored move from the first active pose through recovery.
  for (const [state,move] of Object.entries(b.moves)) {
    if(!Number.isFinite(move.end)) continue;
    for(let f=0;f<move.end;f++){
      Object.assign(b,{state,frame:f,locked:move.end-f,spacing:410});
      trace(b,f/60);
    }
  }
}
fs.mkdirSync('target',{recursive:true});
fs.writeFileSync('target/cat-anatomy.csv',csv.join('\n')+'\n');
console.log(samples+' poses passed, '+(csv.length-1)+' frames of jab and recoil landmarks.');
