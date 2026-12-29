// Needs, local observations and remembered incidents compete for free time.
// Theft, deliveries and authored story actions keep priority over errands.
(function(T){
  'use strict';
  const {dist,pos,clamp}=T,{sin,cos,min,max}=Math;
  T.ecology=function(g,l,e,map,npcs,sites,items,send,clock){
    const beds=[[17,20],[20.5,18.2],[15.24,21.52],[-16.3,3.54],[-20,3.08],[16,-15.53],
      [20.54,-14.92],[-13.55,21.72],[12.73,16.84],[-18.48,-12.63]]
      .map(([x,z],i)=>({x,z,i,water:i===1?.21:.76,damage:0,open:0,pollen:0,fruit:0,seed:0}));
    // Two yards per settlement. Site them by real animal paths, clear of doors.
    const yards=e.towns.streets.map(({b,fauna})=>fauna.slice(0,2).map(a=>{
      const point=map.near(pos(a.home.x+.86,a.home.z+.67),true)||a.home;
      const p={...point,i:beds.length,region:b.i,water:.7,damage:0,open:0,pollen:0,fruit:0,seed:0};
      beds.push(p);a.bed=p;return p;
    }));
    const marks={},pets=key=>l.animals.filter(a=>a.key===key);
    const sheep=pets('Sheep'),ducks=pets('Duck'),fry=pets('Minnow'),birds=pets('Bird');
    const flock=pos(-20,-17.72),shelter=pos(-16.42,16.44);
    const rest={Traveler:3,Post:1,Farmer:2,Baker:1,Gardener:1,Shepherd:0,Ranger:0,Fisher:1,Gran:0,Kid:0};
    function closest(p,list,range,ok=()=>true){
      let hit;
      for(const q of list){
        const d=dist(p,q);
        if(d<range&&ok(q)){hit=q;range=d;}
      }
      return hit;
    }
    function remember(k,p,duration){
      marks[k]={x:p.x,z:p.z,until:clock()+duration};
    }
    const get=k=>marks[k]?.until>clock()?marks[k]:null;
    const night=()=>l.period==='夜晚',wet=()=>l.rain>.46;
    function event(type,p){
      if(type==='bed'){
        if(p.fruit>.74){
          p.fruit=p.pollen=0;remember('grain',p,21);g.seeds=1;
          send('sound','pick');send('burst',p,'gold',8);
          send('field','捡到花籽 · 可以带到别的花圃播种',1.7);
        }else if(g.seeds){
          g.seeds=0;p.seed=1;p.damage=0;p.pollen=.62;
          send('burst',p,'leaf',8);send('sound','rustle');
        }else if(e.road.drip>0){
          p.water=1;l.body.water=0;send('sound','splash');send('burst',p,'blue',9);
        }else if(p.damage>.23){
          p.damage=0;send('sound','rustle');send('burst',p,'leaf',6);
        }else{
          p.pollen=min(1,p.pollen+.33*p.open);remember('rustle',p,5);
          send('burst',p,p.open>.5?'gold':'leaf',7);send('sound','rustle');
        }
        send('save');
      }
      if(type==='fish'||type==='eat'){
        remember('splash',p,25);
        for(const a of fry)if(dist(a,p)<6)a.scatter=clock()+5;
      }
      if(type==='person'||type==='local'){
        l.social?.offend(p,'bite');
        p.grudge=(type==='local'?e.age:clock())+32;p.bites=(p.bites||0)+1;
      }
      if(type==='tree'){
        remember('fallen',p,31);
        if(dist(p,npcs[6])<10)remember('damage',p,28);
      }
      if(type==='plant'||type==='grass'||type==='tree'){
        const bed=closest(p,beds,2.2);
        if(bed){bed.damage=1;bed.open=0;remember('damage',bed,31);}
        remember('rustle',p,7);
      }
      if(type==='pet')scare(p);
    }
    function scare(a){
      const t=clock();
      if(!a.base)return;
      a.wary=t+({Rabbit:13,Cat:11,Dog:5,Hen:8,Sheep:9,Duck:6,Squirrel:11,Bird:16}[a.key]||5);
      if(a.key==='Sheep')remember('alarm',a,23);
      if(a.key==='Bird'||a.key==='Hen'){
        for(const b of a.key==='Bird'?birds:pets('Hen')){
          if(dist(a,b)>5)continue;
          b.wary=a.wary+Math.abs(sin(b.phase))*3;b.danger=pos(g.x,g.z);
          if(b.key==='Bird')b.startle=t+1.52;
          const yaw=T.angle(g,b)+.3*sin(b.phase);
          b.refuge=map.near(pos(b.base.x+4.7*sin(yaw),b.base.z+4.7*cos(yaw)),true)||b.base;
        }
      }
    }
    // An errand only has an effect when its actor has reached the destination.
    function decide(n){
      const t=clock(),rain=wet(),late=night(),here=dist(n,g);
      if(t<5||n.focus||n.carrying||n.mode!=='work'&&n.mode!=='walk'||t<n.nextChoice)return;
      n.nextChoice=t+.53;
      function job(id,p,act,pose='bend',hold=3,urgent=false,errand=false){
        if(n.task?.id===id||n.breaks?.[id]>t||n.task&&!urgent||p==null)return;
        const q=typeof p==='number'?pos(...n.routine[p]):p;
        if(!errand&&dist(q,n)>17)return;
        const target=map.near(q,true);
        if(!target)return;
        n.task={id,target,act,pose,hold,face:q};return target;
      }
      const hungry=get('splash'),alarm=get('alarm'),fallen=get('fallen'),hurt=get('damage');
      const key=n.key;
      if(key==='Shepherd'&&alarm)return job('round',1,'吹哨收羊','call',4,true);
      if(key==='Baker'&&(l.active('bake')||l.active('crash')))
        return l.active('crash')?job('tidy',2,'收拾摔落的盘子','bend',3,true):job('bake',1,'给面包翻面','bend',4,true);
      if(n.grudge>t&&here<4&&!e.flight){
        if(['Farmer','Ranger','Shepherd'].includes(key))return job('warn',n,'挡住去路','call',2.7,true);
        const yaw=T.angle(g,n);
        return job('avoid',pos(n.x+sin(yaw)*2.6,n.z+cos(yaw)*2.6),'避开鹅嘴','look',2.1,true);
      }
      if(key==='Fisher'&&hungry&&dist(hungry,n)<13)return job('bait',0,'撒饵补窝','cast',4,true);
      if(key==='Ranger'&&hurt&&dist(hurt,n)<10)return job('repair',hurt,'扶正倒伏的枝条','bend',3,true);
      if(key==='Gardener'||key==='Farmer'&&l.neighbours?.stray.phase!=='garden'){
        const bed=closest(n,beds,7,b=>b.damage>.3||b.fruit>.94||b.water<.34&&!rain);
        if(bed)return job(bed.damage>.3?'repair':bed.fruit>.94?'pick':'water',bed,
          bed.damage>.3?'扶苗':bed.fruit>.94?'收种':'给旱苗浇水','bend',3.2,bed.damage>.6);
      }
      const errand=l.social?.decide(n,job);if(errand)return errand;
      if(late){
        if(key==='Ranger')return job('patrol',2,'巡夜','look',7);
        return job('sleep',rest[key],'打盹','rest',10);
      }
      switch(key){
        case 'Baker':if(rain)return job('oven',1,'守炉避雨','warm',7);break;
        case 'Post':
          if(rain)return job('mail',1,'把信收进邮包','bend',6);
          if(items.letter.state==='placed')return job('check',3,'核对投递地址','look');break;
        case 'Farmer':
          if(fallen&&dist(fallen,n)<9)return job('gather',fallen,'拾落果');
          if(rain)return job('drain',1,'疏通菜沟');break;
        case 'Gardener':if(rain)return job('drain',1,'给花畦排水');break;
        case 'Shepherd':if(rain)return job('fold',1,'招呼羊群躲雨','call',4);break;
        case 'Fisher':if(rain)return job('reel',2,'收起钓线','cast');break;
        case 'Traveler':
          if(l.weather==='彩虹')return job('photo',2,'拍彩虹','look',4);
          if(rain)return job('shelter',3,'躲雨看地图','rest',5);
          if(here<5&&g.quiet)return job('portrait',n,'给大鹅拍照','look');break;
        case 'Gran':
          if(rain)return job('knit',0,'织围巾','warm',7);
          if(!get('rustle')&&dist(g,beds[8])>3)return job('seed',beds[8],'撒谷子','cast');break;
        case 'Kid':
          if(rain)return job('dry',shelter,'找面包师避雨','warm',6);
          if(!l.active('crash')&&dist(n,sites.football)<8)return job('play',sites.football,'招小狗来玩','call');break;
        case 'Ranger':if(fallen&&dist(n,fallen)<10)return job('survey',fallen,'查看树下足迹','look');break;
      }
    }
    function arrive(n){
      const j=n.task;if(!j||j.started)return;
      if(dist(n,j.target)>1.32){n.task=null;return;}
      j.started=clock();n.timer=j.hold;n.activity=j.act;
      (n.breaks??={})[j.id]=clock()+j.hold+(['sleep','oven','knit','dry','mail'].includes(j.id)?1:9);
    }
    function work(n){
      const j=n.task,t=clock();
      if(!j?.started)return;
      if(j.pose==='look'||j.id==='warn')j.face=g;
      if(t-j.started>.64&&!j.applied){
        j.applied=true;l.social?.applied(n,j);
        const p=j.face,near=dist(n,g)<20;
        const burst=color=>{if(near)send('burst',n,color,7);};
        switch(j.id){
          case 'water':p.water=1;burst('blue');break;
          case 'repair':const b=closest(p,beds,2);if(b)b.damage=0;delete marks.damage;burst('leaf');break;
          case 'pick':p.fruit=p.pollen=0;remember('grain',p,18);burst('gold');break;
          case 'drain':for(const b of beds)if(dist(b,n)<7)b.damage*=.42;break;
          case 'gather':delete marks.fallen;remember('grain',n,14);break;
          case 'round':case 'fold':
            remember('gather',n,12);delete marks.alarm;if(near)send('sound','bark');break;
          case 'bait':remember('bait',fry[0].base,14);delete marks.splash;burst('gold');break;
          case 'seed':case 'tidy':remember('grain',n,22);burst('gold');break;
          case 'play':remember('play',n,9);if(near)send('sound','bark');break;
          case 'photo':case 'portrait':burst('flour');break;
          case 'warn':n.alert=6;break;
        }
      }
      return j.face===n?n.routine[n.index][2]:T.angle(n,j.face);
    }
    function pet(a,dt){
      const key=a.key,t=clock(),rain=wet(),late=night(),r=dist(a,g);
      const grain=get('grain'),fallen=get('fallen'),herd=get('gather');
      if(e.roof.y===null&&!g.quiet&&r<2.98&&(g.honk>.42||l.flap>.47||g.rush)&&!(a.wary>t+2))scare(a);
      const hide=a.wary>t;
      function go(state,target,speed=1.45,roam=.18){
        if(a.intent!==state)a.plan=0;
        a.intent=state;a.resting=roam===0&&dist(a,target)<.32;
        return {target,speed,roam};
      }
      a.resting=false;
      if(key==='Sheep'||key==='Dog'){
        const herdJob=l.neighbours?.animal(a,go);if(herdJob)return herdJob;
        if(key==='Dog'&&l.commons?.dog>t&&!hide)return go('drive',g,2.75,.6);
      }
      if(l.body?.dead&&r<4&&!hide&&['Dog','Cat','Rabbit','Hen'].includes(key)){
        if(a.intent!=='sniff'&&a.intent!=='ignore')a.sniff=t+1.87;
        return a.sniff>t?go('sniff',g,1.7,0):go('ignore',a.base,1.6,0);
      }
      if(key==='Dog'){
        if(a.inspectUntil>t&&!a.inspectNest.guard)return go('curious',a.inspectNest,3.78,0);
        if(a.answer>t)return go('answer',g,3.58,.67);
        // Read the trail, not the player's current coordinates. A swim
        // leaves a dead end, and rain rapidly erases the last scent.
        if(!hide&&!rain&&!late&&!herd&&!get('alarm')&&a.base.z>=0){
          for(const p of l.prints){
            if(!p.mud||p.t<=(a.sniffed??-1)||t-p.t>4.8||dist(a,p)>5||dist(p,a.base)>13)continue;
            if(dist(a,p)<.78){a.sniffed=p.t;continue;}
            if(!map.blocked(p.x,p.z,true))return go('sniff',p,2.92,.13);
          }
        }
      }
      if(!hide&&!a.refuge&&!(grain&&dist(grain,a.base)<8&&dist(g,grain)>3)){
        const choice=l.nature.birds(a,t,go);
        if(choice)return choice;
      }
      switch(key){
        case 'Bird':
          if(a.refuge&&(hide||r<2.2||dist(g,a.base)<3.12||a.danger&&dist(g,a.danger)<3.8))return go('watch',a.refuge,3.47,.12);
          if(a.refuge){a.refuge=null;a.returning=t+1.39;}
          if(rain||late)return go('roost',pos(shelter.x+sin(a.phase),shelter.z),2.1,0);
          if(grain&&dist(grain,a.base)<8&&dist(g,grain)>3)return go('peck',grain,2,.37);break;
        case 'Butterfly':{
          const bed=closest(a.base,beds,7,b=>b.open>.39&&b.damage<.25&&b.i!==a.lastVisit);
          a.fold=(a.fold||0)+clamp((rain||late?1:0)-(a.fold||0),-dt,dt);
          if(hide)break;
          if(rain||late)return go('fold',beds[0],1.8,0);
          if(bed){
            if(dist(a,bed)<.44){
              bed.pollen=min(1,bed.pollen+dt*.52);a.visiting=(a.visiting||0)+dt;
              if(a.visiting>1.54){a.lastVisit=bed.i;a.visiting=0;}
            }
            return go('nectar',bed,1.24,.19);
          }
          a.lastVisit=null;break;
        }
        case 'Sheep':
          if(l.fold||l.active('returning')||l.active('scare'))break;
          if(herd||late||rain)return go('huddle',pos(flock.x+1.2*sin(a.phase*2),flock.z+.7*cos(a.phase*2)),2.14,.16);
          if(a.drive>t)return go('rejoin',a.base,2.58,.19);
          if(hide)return go('bolt',pos(a.base.x,-19.33),2.86);
          if(sin(t*.26+a.phase)>.18)return go('graze',a.base,1,0);break;
        case 'Dog':
          if(a.base.z<0&&!l.fold&&!l.active('returning')){
            if(herd||get('alarm')||sheep.some(p=>dist(p,flock)>3.4)){
              const stray=sheep.reduce((x,y)=>dist(x,flock)>dist(y,flock)?x:y);
              const yaw=T.angle(flock,stray);
              if(!herd&&dist(stray,flock)>3.4&&dist(a,stray)<2.55)stray.drive=t+2.68;
              const behind=pos(stray.x+sin(yaw),stray.z+cos(yaw));
              return go('drive',map.fold.open||stray.z>-16.1?behind:pos(stray.x,-15.43),3.51);
            }
          }else if(get('play'))return go('fetch',sin(t*1.4)>0?sites.football:npcs[9],3.8);
          if(rain||late)return go('guard',a.base,2,0);break;
        case 'Rabbit':
          if(l.active('rabbit'))break;
          if(hide||rain||get('rustle')&&dist(a,get('rustle'))<6)return go('burrow',pos(14.81,-13),2.7,0);
          if(late||l.period==='清晨')return go('browse',beds[5],1.48,.35);break;
        case 'Squirrel':{
          if(hide||rain||late)return go('den',sites.hollow,2.46,0);
          if(a.acorn){
            if(dist(a,beds[6])<.52){a.acorn=false;beds[6].seed=1;l.nature.seed();delete marks.fallen;}
            return go('cache',beds[6],2.52);
          }
          if(fallen&&dist(a.base,fallen)<8){
            if(dist(a,fallen)<1.27)a.acorn=true;
            return go('collect',fallen,2.2);
          }
          break;
        }
        case 'Hen':
          if(hide&&a.refuge)return go('scatter',a.refuge,2.4);
          if(rain||late)return go('roost',a.base,1.5,0);
          if(grain&&dist(a.base,grain)<8)return go('scratch',grain,1.82,.56);
          if(!rain&&l.weather==='彩虹')return go('worms',beds[4],1.5,.53);break;
        case 'Cat':
          if(hide)return go('retreat',pos(9.4,17.2),2.9,0);
          if(g.minnow&&r<9&&e.roof.y===null)return go('beg',map.near(g,true,a)||a.base,2.63,.25);
          if(rain||late||sin(t*.12)>.71)return go('curl',a.base,1.67,0);
          if(get('splash'))return go('stalk',npcs[7],1.6,.41);break;
        case 'Minnow':
          if(l.active('crumbs'))break;
          if(e.flight&&r<3.8)return go('shadow',pos(a.x+(a.x-g.x)*1.56,a.z+(a.z-g.z)*1.56),3.24);
          if(l.nature.after>.3)return go('surface',pos(-5.3+sin(a.phase),21.76+.63*cos(a.phase)),1.7,.22);
          if(a.scatter>t)return go('scatter',pos(a.base.x-1.5,a.base.z+sin(a.phase)),2.82);
          if(get('bait'))return go('feed',get('bait'),1.9,.76);
          if(a!==fry[0]&&!fry[0].caught&&!(fry[0].hiddenUntil>t))
            return go('school',pos(fry[0].x+.7*sin(a.phase),fry[0].z+cos(a.phase)),1.6,.5);break;
        case 'Duck':
          if(hide||late||rain||dist(a,ducks[0])>2.6)return go('regroup',pos(ducks[0].base.x+sin(a.phase),ducks[0].base.z+.53*cos(a.phase)),1.35,.43);break;
      }
      a.intent='wander';
    }
    function tick(dt){
      const t=clock(),day=!night()&&!wet();
      for(const p of beds){
        const close=e.roof.y===null&&dist(g,p)<.78;
        if(close&&g.rush&&p.damage<.72)event('plant',p);
        p.damage=max(0,p.damage-dt*(wet()?.026:.014));
        p.water=clamp(p.water+dt*(wet()?.081:close&&e.road.drip?.39:-.005),0,1);
        const moon=p.region===7;
        const open=(moon?!wet()&&(night()||l.period==='黄昏'):day)&&p.water>.17&&p.damage<.31;
        if(p.region===2)p.water=max(.45,p.water);
        if(open&&p.region!==undefined&&p.region!==0&&!moon)p.pollen=min(1,p.pollen+dt*.008);
        if(open&&close&&l.flap>.35)p.pollen=min(1,p.pollen+dt*.31);
        p.open=clamp(p.open+dt*(open?.57:-.84),0,1);
        if(open&&p.pollen>.55)p.fruit=min(1,p.fruit+dt*.059);
        if(open&&p.seed)p.seed=max(0,p.seed-dt*.023);
      }
      // A quiet, fed flock will settle before a startled one.
      if(get('gather')&&sheep.every(a=>dist(a,flock)<2.3))delete marks.alarm;
      if(g.full<t)g.full=0;
    }
    function save(){
      return {seeds:!!g.seeds,beds:beds.map(b=>[b.water,b.damage,b.pollen,b.fruit,b.seed]),full:g.full,
        wary:npcs.map(n=>n.grudge||0),birds:birds.map(a=>[a.wary,a.refuge?.x,a.refuge?.z,a.danger?.x,a.danger?.z])};
    }
    function restore(data){
      if(!data)return;
      for(const p of beds){
        const row=data.beds?.[p.i];
        if(Array.isArray(row)&&row.length===5&&row.every(Number.isFinite))
          [p.water,p.damage,p.pollen,p.fruit,p.seed]=row.map(v=>clamp(v,0,1));
      }
      g.seeds=data.seeds?1:0;
      if(Number.isFinite(data.full))g.full=min(data.full,clock()+16);
      npcs.forEach((n,i)=>{n.grudge=Number(data.wary?.[i])||0;});
      birds.forEach((a,i)=>{
        const v=data.birds?.[i];
        if(v?.[0]>clock()&&Number.isFinite(v[1]+v[2])){a.wary=v[0];a.refuge=pos(v[1],v[2]);if(v[3]!=null&&v[4]!=null)a.danger=pos(v[3],v[4]);}
      });
    }
    return {decide,arrive,work,pet,event,get,tick,save,restore,beds,yards,sow:p=>remember('grain',p,19)};
  };
})(globalThis.Trail);
