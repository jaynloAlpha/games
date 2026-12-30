(function(T){
  'use strict';
  const {dist,pos,clamp,wet}=T;
  function life({map,goose:g,npcs,items,sites,item,site,destinations,complete,send,emit,mode,go,pickup,done,clock,home}){
    const wet=(x,z)=>map.wet(x,z);
    const memories=new Set(),seen=new Set(),stamps=new Set(),food=new Set(),friends=new Set(),bridges=new Set();
    const slots=Array(6).fill(null), treasures=[], animals=[],prints=[],motion=[],effects={};
    const l={memories,seen,stamps,food,friends,bridges,slots,treasures,animals,prints,effects,
      braced:false,windup:0,display:0,weather:'晴',period:'上午',clock:0,ride:0,rain:0,steps:0,flour:0,flap:0,dive:0,duck:0,fold:0,high:0};
    const secret=id=>{
      if(stamps.has(id))return;
      stamps.add(id);send('secret',T.secrets.find(row=>row[0]===id));
    };
    function friend(id){friends.add(id);if(friends.size>=4)secret('friend');}
    function effect(k,t){effects[k]=clock()+t;}
    const active=k=>effects[k]>clock();
    function makePet(key,x,z,scale=1,yaw=0,species){
      animals.push({key,x,z,species,base:pos(x,z),scale,yaw,stride:0,route:[],plan:0,phase:animals.length*1.789});
    }
    for(const [id,label,model,x,z,who,targets] of T.cargo){
      item(id,label,model,x,z,T.foodStands[id]?.[1]??T.resting[id]??.076,who);destinations[id]=targets.split(' ');
    }
    Object.assign(destinations,{apple:['crate','trough','oven','picnic'],bread:['birds','plates','lily','bowl'],letter:['flowers','redbox']});
    for(const o of Object.values(items)){
      o.drag=o.id==='sheet'||o.id==='cloth';
      o.weight=o.drag?3:['milk','can','shoe','parcel'].includes(o.id)?2:1;
      o.floats=!['watch','key','can','glasses','milk'].includes(o.id);
      o.loud=['milk','can','jar','tea','key'].includes(o.id);
    }
    for(const [id,label,x,z,shape,verb] of T.stations){
      site(id,label,x,z,id==='tent'?1.9:.82,id==='glint'?1.05:id==='tent'?2.36:1.59);
      Object.assign(sites[id],{shape,verb,home:pos(x,z)});
    }
    sites.flourBag.range=.79;
    // Hide the seven keepsakes at actual landmarks in each neighbourhood.
    // Their album ids do not depend on a change of position.
    const taken=[...Object.values(sites),...Object.values(items)];
    const anchors=[...map.decor.filter(q=>/^(Tree|Hedge|Verge|Rail|Bench|Planter|Lantern|OrchardWall|Hay)/.test(q.model)),
      ...Object.values(sites).filter(q=>q.shape||q.id==='spring'||q.id==='tree')];
    T.areas.forEach(([name,x,z],a)=>{
      const choices=anchors.filter(q=>dist(q,{x,z})<12).sort((q,r)=>dist(q,{x,z})-dist(r,{x,z}));
      T.treasures.forEach(([label,shape],kind)=>{
        for(const source of choices){
          const model=source.model||source.shape||source.id;
          for(let i=0;i<12;i++){
            const angle=i*2.4+kind*.89,r=(source.model?.startsWith('Tree')?1.06:1.36)+(i%3)*.18;
            const p=pos(source.x+Math.cos(angle)*r,source.z+Math.sin(angle)*r);
            if((p.x< -17.4&&p.x> -23.6&&p.z< -15.8&&p.z> -20.7)||T.area(p)!==a||map.blocked(p.x,p.z,true,.54)||
               taken.some(q=>dist(p,q)<(q.verb==='keep'?2.48:1.34)))continue;
            const o={...p,id:'souvenir'+a+kind,label:name.slice(0,2)+label,shape,kind,a,h:.34,
              anchor:model,verb:'keep',word:'翻找',range:1.32};
            treasures.push(o);taken.push(o);return;
          }
        }
      });
    });
    for(let i=0;i<3;i++){
      makePet('Sheep',-22+i*1.31,-18.2,.88);
      makePet('Duck',-4+i,20.77,[.78,.836,.73][i]);animals.at(-1).coat=i;
      makePet('Minnow',-6+i,22+.23*Math.cos(i*3),.96,-1.29+.34*i);
      makePet('Bird',-15.32+.76*i,20.71-.42*i,.87,0,['pigeon','hoopoe','magpie'][i]);
      makePet('Butterfly',14+i,20.4,.84,0,['tiger','darter','morpho'][i]);
    }
    const ducks=animals.filter(a=>a.key==='Duck');
    makePet('Dog',-16,-13,1.17);makePet('Dog',-13,19);
    makePet('Squirrel',19.1,-16,.85);makePet('Rabbit',16,-17,.91);
    makePet('Cat',8,20,.92);makePet('Hen',-18,4);makePet('Hen',-19,4.3);
    const find=id=>treasures.find(o=>o.id===id)||T.caveRelics?.find(o=>o.id===id);
    const nextFood=()=>T.feast.find(k=>!food.has(k));
    function decorate(id,slot){
      if(!Number.isInteger(slot)||slot<0||slot>=slots.length||!memories.has(id))return;
      l.home?.store(id);
      if(slots.includes(id))slots[slots.indexOf(id)]=null;
      slots[slot]=id;complete('nest');
      if(slots.every(Boolean))secret('gallery');
      send('save');
    }
    // One oven, one tray. The baked pie is the same object the baker sells.
    // Never take it out of somebody's hands or move a previously delivered pie.
    function hot(o){return o.target==='oven'&&active('bake');}
    function inOven(o){return hot(o)&&effects.bake-clock()>4.91;}
    function bake(o,p){
      if(l.batch&&l.batch!==o&&l.batch.target==='oven')home(l.batch);
      l.batch=o;l.served=false;
      o.z=p.z+1.08;o.h=.845;
      const damp=o.wetUntil>clock();
      effect('bake',damp?10:7);
      if(damp){o.wetUntil=0;send('sound','hiss');send('burst',p,'flour',6);}
      if(o.id==='apple')secret('chef');
      if(!npcs[3].carrying)mode(npcs[3],'listen',4.2,pos(p.x+1.16,p.z+1.52));
    }
    function tickOven(t){
      const batch=l.batch;
      if(!batch)return;
      if(l.trip?.road.hearths[0].doused&&batch.target==='oven'){
        l.trip.road.hearths[0].doused=0;send('sound','rustle');
      }
      if(batch.target!=='oven'){l.batch=null;effects.bake=0;return;}
      if(l.served||effects.bake-t>5.4)return;
      if(batch===items.apple&&items.pie.state==='home'){
        const {x,z,h,returnAt}=batch;
        home(batch);
        Object.assign(items.pie,{x,z,h,returnAt,target:'oven',state:'placed'});
        l.batch=items.pie;
      }
      l.served=true;
      if(dist(g,l.batch)<12){send('sound','happy');send('burst',l.batch,'gold');}
    }
    function place(o,p){
      const id=p.id,k=o.id;
      const base={spring:.91,straw:k==='hat'?2.077:.22,flowers:.68,birds:.17,crate:.42,pump:.29,
        plates:.97,oven:.84,basket:.34,redbox:1.23,chair:.64,pole:1.97,sail:2.33,tub:.4,rod:1.05,pot:.65,hollow:.48,trough:.32,millBox:.56};
      Object.assign(o,{x:p.x+(id==='spring'?.32:id==='pump'?.42:0),z:p.z+(id==='spring'?.65:id==='straw'?.14:id==='pump'?.24:0),
        h:base[id]??.12,state:'placed',target:id,returnAt:clock()+24});
      const pair=k+'-'+id;
      const job=T.jobs.find(j=>j[3]===k&&j[4]===id);
      if(job&&!['water','picnic','cafeBirds','nuts','ducks','catch','grazing'].includes(job[0]))complete(job[0]);
      if(pair==='letter-redbox'||pair==='parcel-redbox')l.social?.help('Post','mail');
      if(pair==='nut-hollow')l.social?.help('Ranger','forage');
      if(pair==='apple-trough')l.social?.help('Shepherd','feed');
      if(pair==='cloth-picnic')l.social?.help('Gran','picnic');
      if(id==='picnic'){
        food.add(k);send('tip','湖边野餐　'+food.size+' / 6');
        if(!nextFood())complete('picnic');
        home(o);send('save');
      }
      if(id==='birds'){send('sound','chirp');friend('birds');}
      if(id==='redbox'){
        // A successful delivery owns the stamp. Repeats are plain contacts.
        if(k==='letter'&&!stamps.has('express'))secret('express');
        else if(k!=='parcel'||!job)send('sound','stamp');
      }
      if(pair==='key-flowers')secret('key');
      if(id==='oven')bake(o,p);
      if(id==='lock'){map.lock.open=true;send('sound','pick');send('save');}
      if(k==='soap'){effect('bubbles',8);if(id==='spring')secret('soap');send('sound','splash');}
      if(id==='plates'||id==='bowl'||id==='lily'||id==='trough'||id==='hollow'){
        if(id==='trough'){map.fold.open=true;l.fold=17;}
        effect(id,16);l[id+'Food']=k;
        send('sound',id==='lily'?'splash':'chirp');
      }
      if(id==='pot'||id==='tub')effect(id,6);
      if(id==='pole'||id==='sail')effect('wind',9);
      if(id==='rod'&&!npcs[7].carrying){mode(npcs[7],'listen',6,p);send('say',npcs[7],'咦，我的鱼呢？');}
    }
    function collect(o,fromCave=false){
      if(!memories.has(o.id)){
        memories.add(o.id);l.notebook?.remember(o,fromCave);
        const completeSet=memories.size===treasures.length+T.caveRelics.length;
        if(!fromCave){
          send('burst',o,'gold');send('tip','收藏了'+o.label+'，可以带回鹅窝布置了');
          send('reward','keepsake',treasures.filter(q=>q.a===o.a).every(q=>memories.has(q.id))?3:1,{at:o});
        }
        if(memories.size>=10)secret('loot');
        if(completeSet)send('reward','museum',5,{full:true,priority:8});
        if(!fromCave)send('save');
      }
    }
    function requestDive(){
      if(!wet(g.x,g.z)){send('tip','先游到水里，再潜水');return;}
      l.dive=l.trip.cave.done(0)?6:4;send('sound','splash');send('burst',g,'blue');
      if(g.holding?.id==='hat')secret('dip');
      if(npcs.some(n=>n.mode==='chase'))secret('diver');
    }
    function dustFeet(){
      if(l.dusted)return;
      l.dusted=true;l.steps=3;l.flour=8;l.lastStep=g.stride;
      l.social?.spill();
      send('burst',{x:g.x,z:g.z,h:.21},'flour');
    }
    function brace(on){
      if(l.ride){
        if(on&&!active('oar')){effect('oar',1.3);flap();send('burst',g,'blue',9);}
        return;
      }
      if(l.rooms?.active||l.rooms?.ride||l.trip.cave.active||l.trip.roof.on){
        l.braced=false;if(on)ability();return;
      }
      if(!on&&l.windup>.21)l.flap=Math.min(l.flap,.22);
      l.braced=on&&!wet(g.x,g.z)&&!l.ride;
      l.windup=0;
      if(on){
        const e=l.trip;
        if(l.wonders?.fan())return;
        if(g.quiet&&!e.flight&&!e.road.current&&!e.road.heat&&!wet(g.x,g.z)&&!l.ride)flap();
        else ability();
      }
    }
    function flap(){
      l.flap=1.12;emit(g,8.6);send('sound','wings');send('burst',g,'call');
      l.body?.gust();
      if(map.hidden(g)||dist(g,sites.tree)<2.71)send('burst',g,'leaf');
      if(dist(g,sites.flourBag)<2.2)send('burst',sites.flourBag,'flour');
      if(l.weather==='彩虹')secret('bow');
      if(!g.holding&&l.high>0&&items.roll.state==='home'&&dist(g,items.roll)<1.9)pickup(items.roll);
      for(const k of ['plates','sail'])if(dist(g,sites[k])<=2){
        if(k==='plates'){
          if(active('crash'))continue;
          complete('crash');effect('crash',5);send('sound','clatter');
          for(const n of [npcs[3],npcs[9]])if(!n.carrying&&['walk','work'].includes(n.mode))mode(n,'listen',6,sites.plates);
        }else{complete('gust');effect('wind',10);}
      }
    }
    function call(){
      if(map.hidden(g))secret('shade');
      if(l.weather==='小雨')secret('rain');
      if(T.bridge(g.x,g.z)){
        bridges.add(T.crossings.findIndex(z=>Math.abs(g.z-z)<1.33));
        if(bridges.size===3)secret('bridge');
      }
      if(dist(g,sites.tent)<2.63){complete('tent');effect('rabbit',6);}
      if(dist(g,sites.horn)<2){complete('echo');effect('echo',1.2);send('sound','echo');}
      if(dist(g,sites.chime)<1.8)ring();
    }
    function ring(){
      l.fold=0;map.fold.open=true;effect('returning',12);complete('whistle');
      send('sound','chime');send('say',npcs[5],'回来吃草啦！');
    }
    function action(p,honk){
      switch(p.verb){
        case 'keep':g.peck=.38;collect(p);break;
        case 'step':dustFeet();go(pos(p.x+1.73,p.z+2.51));break;
        case 'flap':flap();break;
        case 'call':honk();break;
        case 'base':send('base');break;
        case 'ring':ring();break;
        case 'open':
          effects.returning=0;map.fold.open=true;l.fold=18;send('sound','baa');
          if(!npcs[5].carrying)mode(npcs[5],'listen',8,p);
          send('say',npcs[5],'小白，快来帮忙！');break;
        case 'ride':
          l.ride=sites.boat.remaining||10;l.dive=0;send('sound','splash');send('tip','顺水兜一圈，点地面可提前下船');break;
        case 'dive':go(pos(p.x,p.z));effect('autoDive',2.5);break;
        case 'duck':
          l.duck=2.5;effect(p.id,3);
          go(p.id==='tunnel'?pos(24.56,-14):pos(-24.63,16.09));break;
        case 'push':{
          if(motion.some(m=>m.p===p))break;
          const ball=p.id==='football';
          const target=ball?npcs[9]:pos(p.x,-11.67);
          motion.push({p,target,age:0,ball});send('sound','drop');
          if(!ball&&l.fold>0)secret('flock');
          if(ball&&!npcs[9].carrying)mode(npcs[9],'listen',5,p);
          break;
        }
      }
    }
    function away(o){
      if(!wet(o.x,o.z))return;
      o.drift=0;
      if(o.id==='bread'||o.id==='roll'){
        effect('crumbs',10);l.crumbs=pos(o.x,o.z);secret('dinner');friend('fish');
      }
    }
    function alarm(n,o){
      if(n.key==='Baker'&&n.incidents>=2){
        l.high=25;send('say',n,'可颂放高一点！');
      }
      if(npcs.filter(n=>n.incidents>0).length>=5)secret('mischief');
    }
    function tickMotion(dt){
      for(let i=motion.length-1;i>=0;i--){
        const m=motion[i],{p,target,ball}=m;
        m.age+=dt;
        if(m.stopped){
          if(m.age>7){Object.assign(p,p.home,{roll:0,lift:0});motion.splice(i,1);}
          continue;
        }
        const d=dist(p,target),q=Math.min(1,dt*(ball?5.72:3.44)/Math.max(.001,d));
        p.x+=(target.x-p.x)*q;p.z+=(target.z-p.z)*q;
        p.roll=m.age*9;p.lift=ball?.59*Math.abs(Math.sin(m.age*7.15)):0;
        if(d<.52||m.age>4){
          m.stopped=true;p.lift=0;emit(p,6);
          if(ball){complete('ball');send('say',npcs[9],'再来一球！');send('sound','bounce');}
          else{complete('slide');send('burst',p,'gold');send('sound','baa');effect('scare',4);}
        }
      }
    }
    // Follow the moving goal with continuous velocity. Snapping to within
    // 3 cm and waiting for the next step made small swimmers stop every other frame.
    function swim(a,x,z,speed,dt){
      const dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
      const gain=speed/Math.hypot(speed*.29,d),k=1-Math.exp(-dt*7.6);
      let vx=(a.vx||0)*(1-k)+dx*gain*k,vz=(a.vz||0)*(1-k)+dz*gain*k;
      if(!wet(a.x+vx*dt,a.z+vz*dt)){
        if(wet(a.x+vx*dt,a.z))vz=0;
        else if(wet(a.x,a.z+vz*dt))vx=0;
        else vx=vz=0;
      }
      a.vx=vx;a.vz=vz;a.x+=vx*dt;a.z+=vz*dt;
      a.speed=Math.hypot(vx,vz);
      a.stride+=a.speed*dt*5.2;
      const angle=Math.atan2(vx,vz)-a.yaw;
      const rate=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*6,-3.5,3.5);
      a.spin=(a.spin||0)*(1-k)+rate*T.smooth(.04,.29,a.speed)*k;
      a.yaw+=a.spin*dt;
    }
    function ecology(dt){
      l.feastTime=Math.max(0,(l.feastTime||0)-dt);
      for(const a of animals){
        if(a.caught||a.hiddenUntil>clock())continue;
        const t=clock()+a.phase;
        let target=a.base,attract=null,speed=1.43,roam=.95;
        const key=a.key,choice=l.eco.pet(a,dt);
        if(key==='Sheep'){
          if(active('trough')&&!active('returning'))attract='trough';
          else if(l.fold>0||active('scare')){target=pos(-20+Math.sin(a.phase)*.6,-13.5);speed=2.85;}
          else if(active('returning'))speed=2.74;
          if(l.fold>0&&a.z> -15.96)complete('pen');
        }
        if(key==='Dog'){
          if(a.base.z<0)target=l.fold>0?sites.fold:active('returning')?pos(-20,-15.2):a.base;
          else target=sites.football;
          speed=3.6;
        }
        if(key==='Bird'){
          // Keep flying until the bird has cleared the table and can land.
          if((g.honk>.63||g.rush)&&dist(g,a)<2.47)a.startle=clock()+1.49;
          const startled=effects.crash-clock()>3.75||clock()<a.startle;
          const flying=startled||clock()<a.returning||active('plates')&&!a.refuge||(a.altitude>0&&map.blocked(a.x,a.z,true,.48));
          const targetHeight=startled?1.87:flying?1.16:0;
          a.altitude=(a.altitude||0)+clamp(targetHeight-(a.altitude||0),-dt*2.8,dt*5.6);
          roam=.53;
          if(startled){
            target=pos(sites.plates.x+2.7*Math.cos(a.phase*2),sites.plates.z+2.7*Math.sin(a.phase*2));
            speed=3.5;roam=.12;
          }else if(active('plates')&&!a.refuge)attract='plates';
          else if(a.altitude>0){target=a.base;speed=2.8;}
        }
        if(key==='Cat'&&active('bowl'))attract='bowl';
        if(key==='Duck'&&active('lily'))attract='lily';
        if(key==='Squirrel'&&active('hollow'))attract='hollow';
        if(key==='Minnow'&&active('crumbs'))target=l.crumbs;
        if(key==='Rabbit'&&active('rabbit'))target=pos(14.7,-12.8);
        if(choice){target=choice.target;speed=choice.speed;roam=choice.roam;}
        const snack=!attract&&l.frolic?.snack(a);
        if(snack){target=snack;speed=2.12;roam=.17;}
        if(attract){
          target=sites[attract];speed=2.52;roam=.42;
          if(dist(a,target)<1.19){
            friend(key);
            const required={plates:['roll','cafeBirds'],hollow:['nut','nuts'],trough:['apple','grazing'],lily:['bread','ducks'],bowl:['fish','catch']}[attract];
            if(required&&l[attract+'Food']===required[0])complete(required[1]);
          }
        }
        if(a.nipped>clock()&&a.fleeTo){target=a.fleeTo;speed=3.15;roam=0;}
        if(!attract&&!(a.nipped>clock())&&!(a.startle>clock())&&l.feastTime>0&&dist(a,sites.picnic)<14&&['Dog','Cat','Bird','Butterfly'].includes(key)){
          target=pos(sites.picnic.x+Math.cos(a.phase)*1.7,sites.picnic.z+.73*Math.sin(a.phase));
          roam=.35;speed=2.7;
        }
        if(key==='Minnow'&&!g.quiet&&!l.dive&&(g.rush||g.honk>.41||a.cm>=46&&!active('crumbs'))&&dist(a,g)<2.3){
          target=pos(a.x+1.3*(a.x-g.x),a.z+1.3*(a.z-g.z));speed=3.8;roam=0;
        }
        if(!attract&&dist(a,g)<2.45&&(l.flap>.1||g.honk>.18)&&key!=='Minnow'){
          target=pos(a.x+1.5*(a.x-g.x),a.z+1.5*(a.z-g.z));speed=3.1;
          if(key==='Duck'){a.escape=target;a.escapeUntil=clock()+.56;}
        }
        a.plan-=dt;
        let x=target.x+Math.sin(t*.72)*roam,z=target.z+Math.cos(t*.48)*roam*.72;
        if(key==='Duck'){
          const b=sites.boat;
          if(b.remaining){
            const dx=a.x-b.x-1.04*Math.sin(b.yaw),dz=a.z-b.z-1.04*Math.cos(b.yaw);
            if(dx*dx+dz*dz<2.16){
              a.escape=pos(a.x+dx,a.z+dz);a.escapeUntil=clock()+.58;
            }
          }
          // Finish the avoidance stroke instead of turning back into the bow.
          if(a.escapeUntil>clock()){x=a.escape.x;z=a.escape.z;speed=3.1;}
          for(const other of ducks){
            if(other===a)continue;
            const separation=1-T.smooth(.28,.82,dist(a,other));
            x+=(a.x-other.x)*separation*1.7;z+=(a.z-other.z)*separation*1.7;
          }
        }
        if(key==='Duck'||key==='Minnow'){swim(a,x,z,speed,dt);continue;}
        const nav=['Sheep','Dog','Cat','Hen','Squirrel','Rabbit'].includes(key)||
          (key==='Bird'&&!a.altitude);
        if(key==='Bird'&&!nav){a.route.length=0;a.plan=0;}
        if(nav&&a.plan<=0){
          a.route=map.path(a,pos(x,z),true);a.plan=dist(g,a)>16?1.4:.42;
        }
        if(a.route.length&&dist(a,a.route[0])<.05)a.route.shift();
        const p=nav?a.route[0]:pos(x,z);
        a.speed=0;
        if(!p)continue;
        const d=dist(a,p),q=Math.min(1,speed*dt/(d||1));
        if(d<.03)continue;
        const u=a.x+(p.x-a.x)*q,v=a.z+(p.z-a.z)*q;
        if(nav&&map.blocked(u,v,true))continue;
        a.yaw=T.turn(a.yaw,T.angle(a,p),Math.min(1,dt*8));
        a.x=u;a.z=v;a.speed=d*q/dt;a.stride+=d*q*8;
      }
    }
    function setSky(){
      const t=clock();
      l.clock=(t+65)%480;
      l.period=l.clock<50?'清晨':l.clock<200?'上午':l.clock<325?'午后':l.clock<387?'黄昏':'夜晚';
      l.weather=t%175<115?'晴':t%175<151?'小雨':'彩虹';
    }
    const looseItems=Object.values(items);
    let deferred=0;
    function tick(dt){
      const t=clock();setSky();tickOven(t);
      l.rain=clamp(l.rain+(l.weather==='小雨'?1:-1)*dt*.75,0,1);
      l.damp=Math.max(l.rain,(l.damp||0)-dt/24);
      if(t>=415)secret('sunrise');
      if(T.wild.edge(g.x,g.z)<=0&&!seen.has(T.area(g))){seen.add(T.area(g));if(seen.size===7)secret('roam');send('save');}
      if(T.wild.edge(g.x,g.z)<=0&&T.area(g)===5&&l.period==='夜晚')secret('owl');
      if(effects.echo&&t>=effects.echo){effects.echo=0;secret('echo');}
      if(npcs.filter(n=>n.mode==='listen'&&n.heard>t-.56).length>=2)secret('choir');
      const swimming=wet(g.x,g.z);
      if(swimming||l.ride)l.braced=false;
      l.windup=l.braced?l.windup+dt:0;
      if(l.windup>=.21&&l.windup-dt<.21)send('sound','hiss');
      const spread=l.windup>.21;
      l.display=clamp(l.display+dt*(spread?4.8:-3.6),0,1);
      if(spread){
        if(l.flap<.46)l.flap=.46;
        if(!active('gustBeat')){
          effect('gustBeat',.79);l.body?.gust();emit(g,6);send('sound','wings');
          if(g.speed>1)send('burst',g,'call');
        }
        if((dist(g,sites.plates)<2&&!active('crash'))||(dist(g,sites.sail)<2&&!active('wind')))flap();
      }
      for(const k of ['dive','duck','flap','high'])l[k]=Math.max(0,l[k]-dt);
      if(!swimming)l.dive=0;
      else if(g.holding)secret('bathe');
      if(active('autoDive')&&wet(g.x,g.z)){effects.autoDive=0;requestDive();}
      if(l.dive>0&&dist(g,sites.glint)<1.46){complete('watch');sendWatch();}
      if(l.duck>0){
        if(active('tunnel')&&g.x>23.15)complete('trail');
        if(active('awning')&&g.x< -24.15)complete('kitchen');
      }
      const boat=sites.boat;
      if(l.ride||boat.remaining){
        // Keep the boat on its course even if the rider jumps off. The tilted
        // ellipse clears the north bank, the lily pads and the landing.
        const gust=active('oar')?Math.sin(Math.PI*(effects.oar-t)/1.3):0;
        boat.remaining=Math.max(0,(l.ride||boat.remaining)-dt*(1+gust*.84));
        const a=(10-boat.remaining)*Math.PI*.2,s=Math.sin(a),c=Math.cos(a);
        boat.x=boat.home.x+5*(c-1);
        boat.z=boat.home.z+2.44*s+.73*(1-c);
        boat.yaw=Math.atan2(-5*s,2.44*c+.73*s);
        if(!boat.remaining)Object.assign(boat,boat.home,{yaw:0});
        if(l.ride){
          l.ride=boat.remaining;
          g.x=boat.x;g.z=boat.z;g.yaw=boat.yaw;
          if(!l.ride){g.x=2.95;g.z=21.32;g.yaw=1.57;complete('boat');send('sound','splash');}
        }
      }
      if(l.fold>0){
        l.fold-=dt;
        if(l.fold<=0){l.fold=0;effect('returning',10);send('say',npcs[5],'小白，带羊回家！');}
      }
      if(map.fold.open&&!l.neighbours?.stray.phase&&!l.fold&&!active('returning')&&dist(g,sites.fold)>1.5&&animals.filter(a=>a.key==='Sheep').every(a=>a.z< -16.53))map.fold.open=false;
      const flour=dist(g,sites.flourBag);
      if(flour<.67)dustFeet();
      else if(flour>1.04)l.dusted=false;
      if(swimming)l.steps=l.flour=0;
      if((l.body?.mud>.12||l.flour>0||l.damp>.26)&&!l.trip.flight&&l.trip.roof.y===null&&!swimming&&g.stride-(l.lastStep||0)>2.66){
        l.foot=-(l.foot||1);
        prints.push({x:g.x,z:g.z,t,yaw:g.yaw,side:l.foot,mud:l.body?.mud||0,white:l.flour>0,strength:l.flour>0?Math.min(1,l.flour*.25):l.body?.mud>.12?1:l.damp*.68});
        if(l.flour>0)l.flour--;
        if(l.steps>0&&!--l.steps)complete('flour');
        l.lastStep=g.stride;
      }
      while(prints.length&&t-prints[0].t>6)prints.shift();
      if(l.high>0&&items.roll.state==='home')items.roll.h=1.523;
      else if(items.roll.state==='home')items.roll.h=items.roll.home.h;
      for(const o of looseItems)if(o.state==='ground'&&wet(o.x,o.z)){
        if(!o.floats)o.h=-.19;
        else{
          const dz=dt*.52;
          if(wet(o.x,o.z+dz)&&o.z+dz<25.95){
            o.z+=dz;o.drift=(o.drift||0)+dz;if(o.drift>1)secret('wet');
          }
        }
      }
      tickMotion(dt);
      // A distant valley can advance its routines in larger steps.
      deferred+=dt;
      const edge=T.wild.edge(g.x,g.z);
      if(edge<10||deferred>=(edge>90?.32:.16)){
        ecology(deferred);deferred=0;
      }
    }
    function sendWatch(){if(l.foundWatch)return;l.foundWatch=true;send('burst',sites.glint,'gold');}
    function interrupt(){
      if(!l.ride)return;
      l.ride=0;
      // Step over the inboard gunwale, clear of the moving hull.
      const yaw=sites.boat.yaw||0;
      g.x-=1.19*Math.cos(yaw);g.z+=1.19*Math.sin(yaw);
    }
    function ability(){
      if(l.aerial?.mount())return;
      if(l.wonders?.fan()||l.sagas?.fan())return;
      if(l.rooms?.active){l.rooms.fan();return;}
      if(l.rooms?.ride)return;
      if(l.ride){brace(true);return;}
      if(l.trip.cave.active){l.trip.cave.act(l.trip.cave.nearest(),'wing');return;}
      if(l.trip.roof.on){l.trip.skill(false);return;}
      if(l.trip&&(l.trip.flight||l.trip.road.heat||l.trip.road.snow||T.wild.edge(g.x,g.z)>0&&!wet(g.x,g.z)&&!l.ride)){l.trip.skill(false);return;}
      if(wet(g.x,g.z)&&!l.ride)requestDive();else flap();
    }
    function title(){
      if(done.size===T.jobs.length)return '全村都认识的鹅';
      if(stamps.has('mischief'))return '小镇头号麻烦';
      if(done.has('boat')&&done.has('watch'))return '湖面霸主';
      if(done.has('pen')&&done.has('whistle'))return '羊群指挥官';
      if(done.has('hat')&&done.has('crown'))return '偷帽专家';
      return done.size>=4?'山谷捣蛋家':'初来乍到';
    }
    function feedCat(meal){
      friend('fish');
      l.social?.help('Fisher','cat');
      if(meal===sites.bowl){
        l.bowlFood='fish';effect('bowl',14);
      }else friend('Cat');
      send('save');
    }
    return Object.assign(l,{friend,swim,feedCat,setSky,hot,inOven,action,alarm,secret,nextFood,collect,find,decorate,place,call,spread:flap,brace,ability,away,tick,active,interrupt,title});
  }
  T.life=life;
})(globalThis.Trail);
