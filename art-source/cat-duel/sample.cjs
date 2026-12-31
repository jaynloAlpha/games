// Export the real game rig into Blender and measure paw travel through complete strides.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const dest = path.join(root,'target','cat-studio');
fs.mkdirSync(dest,{recursive:true});
const code = ['roster','stances','combat','cats'].map(n => fs.readFileSync(path.join(root,'games/cat-duel',n+'.js'),'utf8')).join('\n');
const {Duel,Cats,Roster}=new Function('Image',code+'\nreturn {Duel,Cats,Roster}')(class Image{});
const models={};
const csv=['time_s,slot,state,head_y,hip_y,shoulder_y,front_x,front_y,rear_x,rear_y,drift,walk,tail_flow'];
let maxDrift=0, supports=0;
Roster.forEach((style,i)=>{
  const m=new Duel.Match(()=>{},[i,0]);
  m.phase='fight';
  m.solo=false;
  const snap=(cat,time)=>{
    const pose=Cats.pose(cat,time);
    const pt=p=>[+p.x.toFixed(2),+(-p.y).toFixed(2)];
    return {hip:pt(pose.hip),shoulder:pt(pose.shoulder),head:pt(pose.head),feet:pose.paws.map(pt),angle:pose.head.angle};
  };
  const ready=snap(m.cats[0],.31);
  models[style.kind]={...ready,width:style.width,height:style.height,skull:style.head,coat:style.coat,kind:style.kind};
  const cat=m.cats[0];
  cat.x=175;
  m.cats[1].x=1120;
  let lastX;
  for(let f=0;f<660;f++){
    if(f===360 || f===448) m.input(0,'right',f===360);
    if(f===448 || f===563) m.input(0,'left',f===448);
    if(f===586 || f===620) m.input(0,'left',f===586);
    if(f===602 || f===620) m.input(0,'down',f===602);
    m.step();
    const pose=Cats.pose(cat,f/60);
    const x=cat.x+pose.paws[2].x*style.width;
    const phase=((cat.stride%1)+1)%1;
    const support=phase>.09 && phase<.46 && cat.walk>.9999;
    const drift=support?Math.abs(x-lastX):0;
    if(support){maxDrift=Math.max(maxDrift,drift);supports++}
    csv.push([((csv.length-1)/60).toFixed(6),i,cat.walk>.02?'walk':cat.state,pose.head.y,pose.hip.y,pose.shoulder.y,
      cat.x+pose.paws[3].x*style.width,pose.paws[3].y,x,pose.paws[2].y,drift,cat.walk,pose.flow].join(','));
    lastX=x;
  }
});
fs.writeFileSync(path.join(dest,'models.json'),JSON.stringify(models));
fs.writeFileSync(path.join(dest,'motion.csv'),csv.join('\n'));
console.log('Grounded samples',supports,'max drift',maxDrift);
if(maxDrift>3) throw Error('Foot drift > 3 units');

// Sample the entire technique, including hitstop and the first settled frames.
const arts=['time_s,slot,frame,phase,beat,active,freeze,root_x,root_y,hip_x,hip_y,head_x,head_y,near_wrist_x,near_wrist_y,rear_paw_x,rear_paw_y,enemy_hp'];
Roster.forEach((style,i)=>{
  const game=new Duel.Match(()=>{},[i,(i+7)%12]);
  game.phase='fight';game.solo=false;
  const [a,b]=game.cats;
  a.x=490;b.x=790;a.meter=50;
  game.input(0,'down',true);game.input(0,'heavy',true);
  game.input(0,'heavy',false);game.input(0,'down',false);
  for(let f=0;f<100;f++){
    game.step();
    const p=Cats.pose(a,f/60);
    const s=p.attack;
    const row=[a.x,a.y+a.lift,p.hip.x,p.hip.y,p.head.x,p.head.y,p.paws[3].x,p.paws[3].y,p.paws[2].x,p.paws[2].y];
    if (!row.every(Number.isFinite)) throw Error('Invalid pose: '+style.kind);
    arts.push([((arts.length-1)/60).toFixed(6),i,a.frame,a.state,s?.index??-1,Number(!!s?.active),game.freeze,
      ...row.map(n=>n.toFixed(3)),b.hp].join(','));
  }
});
fs.writeFileSync(path.join(dest,'art-motion.csv'),arts.join('\n'));

const rushes=['time_s,slot,move,state,frame,freeze,face,x,lift,travel,hip_x,hip_y,head_x,head_y,tip_x,tip_y,enemy_x,enemy_y,hp'];
for (const [slot,style] of Roster.entries()) {
  const stats=[];
  for(const action of ['heavy','rush','chase','super','throw']) {
    const game=new Duel.Match(()=>{},[slot,(slot+5)%12]);
    game.phase='fight';
    game.solo=false;
    const [a,b]=game.cats;
    const gap=action==='throw'?302:action==='heavy'?456:action==='super'?504:590;
    a.x=(1280-gap)/2;
    b.x=1280-a.x;
    a.meter=100;
    if(action==='rush'||action==='chase')game.input(0,'right',true);
    const key=action==='throw'?'throw':action==='super'?'super':'heavy';
    game.input(0,key,true);
    game.input(0,key,false);
    game.input(0,'right',false);
    let travel=0,peak=0,last=a.x;
    for(let f=0;f<175;f++) {
      if(action==='chase'&&Duel.canChase(a)&&!game.freeze)game.input(0,'light',true);
      game.step();
      const p=Cats.pose(a,game.tick/60);
      const paw=p.paws[p.attack?.far?1:3];
      const elevation=a.lift+a.y;
      travel+=Math.abs(a.x-last);
      last=a.x;
      peak=Math.max(peak,elevation);
      const points=[a.x,elevation,travel,p.hip.x,p.hip.y,p.head.x,p.head.y,paw.x,paw.y,b.x,b.lift+b.y,b.hp];
      if(!points.every(Number.isFinite))throw Error(style.kind+' '+action+' '+f);
      rushes.push([((rushes.length-1)/60).toFixed(6),slot,action,a.state,a.frame,game.freeze,a.face,
        ...points.map(n=>n.toFixed(3))].join(','));
    }
    stats.push(action+' '+Math.round(travel)+'/'+Math.round(peak));
  }
  console.log(style.name,stats.join('  '));
}
fs.writeFileSync(path.join(dest,'rush-motion.csv'),rushes.join('\n'));
