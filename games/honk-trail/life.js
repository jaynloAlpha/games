(function(T){
  'use strict';
  const {dist,pos,clamp,wet}=T;
  function life({map,goose:g,npcs,items,sites,item,site,destinations,complete,send,emit,mode,go,pickup,done,clock,home}){
    const memories=new Set(),seen=new Set(),stamps=new Set(),food=new Set(),friends=new Set(),bridges=new Set();
    const slots=Array(6).fill(null), treasures=[], animals=[],prints=[],motion=[],effects={};
    const l={memories,seen,stamps,food,friends,bridges,slots,treasures,animals,prints,effects,
      braced:false,windup:0,display:0,weather:'晴',period:'上午',clock:0,ride:0,rain:0,steps:0,flap:0,dive:0,duck:0,fold:0,high:0};
    const secret=id=>{
      if(stamps.has(id))return;
      stamps.add(id);send('secret',T.secrets.find(row=>row[0]===id));
    };
    function friend(id){friends.add(id);if(friends.size>=4)secret('friend');}
    function effect(k,t){effects[k]=clock()+t;}
    const active=k=>effects[k]>clock();
    function makePet(key,x,z,scale=1){
      animals.push({key,x,z,base:pos(x,z),scale,yaw:0,stride:0,route:[],plan:0,phase:animals.length*1.789});
    }
    for(const [id,label,model,x,z,who,targets] of T.cargo){
      item(id,label,model,x,z,.076,who);destinations[id]=targets.split(' ');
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
    // Distinct keepsakes distributed around each hub, with a clear approach.
    const taken=[...Object.values(sites),...Object.values(items)];
    T.areas.forEach(([name,x,z],a)=>{
      T.treasures.forEach(([label,shape],kind)=>{
        for(let i=0;i<100;i++){
          const angle=kind*.898+a*.585+i*.31,r=4.46+(i%6)*.55;
          const p=pos(x+Math.cos(angle)*r,z+Math.sin(angle)*r);
          if((p.x< -17.4&&p.x> -23.6&&p.z< -15.8&&p.z> -20.7)||T.area(p)!==a||map.blocked(p.x,p.z,true,.58)||taken.some(q=>dist(p,q)<1.3))continue;
          const o={...p,id:'souvenir'+a+kind,label:name.slice(0,2)+label,shape,kind,a,h:.58,verb:'keep',range:1.32};
          treasures.push(o);taken.push(o);break;
        }
      });
    });
    for(let i=0;i<3;i++){
      makePet('Sheep',-22+i*1.31,-18.2,.88);
      makePet('Duck',-4+i,20.5,.78);makePet('Minnow',-6+i,22,.96);
      makePet('Bird',-16+i,20,.94);
      makePet('Butterfly',14+i,20.4,1.37);
    }
    makePet('Dog',-16,-13,1.17);makePet('Dog',-13,19);
    makePet('Squirrel',19.1,-16,.85);makePet('Rabbit',16,-17,.91);
    makePet('Cat',8,20,.92);makePet('Hen',-18,4);makePet('Hen',-19,4.3);
    const find=id=>treasures.find(o=>o.id===id);
    const nextFood=()=>T.feast.find(k=>!food.has(k));
    function decorate(id,slot){
      if(!Number.isInteger(slot)||slot<0||slot>=slots.length||!memories.has(id))return;
      if(slots.includes(id))slots[slots.indexOf(id)]=null;
      slots[slot]=id;complete('nest');
      if(slots.every(Boolean))secret('gallery');
      send('save');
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
      if(id==='picnic'){
        food.add(k);send('tip','湖边野餐　'+food.size+' / 6');
        if(!nextFood())complete('picnic');
        home(o);send('save');
      }
      if(id==='birds'){send('sound','chirp');friend('birds');}
      if(id==='redbox'){if(k==='letter')secret('express');send('sound','stamp');}
      if(pair==='key-flowers')secret('key');
      if(id==='oven'){
        if(k==='apple')secret('chef');
        effect('bake',7);send('sound','happy');
        if(!npcs[3].carrying)mode(npcs[3],'listen',5,p);
      }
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
    function collect(o){
      if(!memories.has(o.id)){
        memories.add(o.id);
        send('burst',o,'gold');send('sound','pick');send('tip','收藏了'+o.label+'，可以带回鹅窝布置了');
        if(memories.size>=10)secret('loot');
        send('save');
      }
    }
    function requestDive(){
      if(!wet(g.x,g.z)){send('tip','先游到水里，再潜水');return;}
      l.dive=4;send('sound','splash');send('burst',g,'blue');
      if(g.holding?.id==='hat')secret('dip');
      if(npcs.some(n=>n.mode==='chase'))secret('diver');
    }
    function brace(on){
      if(!on&&l.windup>.21)l.flap=Math.min(l.flap,.22);
      l.braced=on&&!wet(g.x,g.z)&&!l.ride;
      l.windup=0;
      if(on)ability();
    }
    function flap(){
      l.flap=1.12;emit(g,8.6);send('sound','wings');send('burst',g,'call');
      if(map.hidden(g)||dist(g,sites.tree)<2.71)send('burst',g,'leaf');
      if(dist(g,sites.flourBag)<2.2)send('burst',sites.flourBag,'flour');
      if(l.weather==='彩虹')secret('bow');
      if(!g.holding&&l.high>0&&items.roll.state==='home'&&dist(g,items.roll)<1.9)pickup(items.roll);
      for(const k of ['plates','sail'])if(dist(g,sites[k])<=2){
        if(k==='plates'){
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
        case 'keep':collect(p);break;
        case 'step':l.steps=3;l.lastStep=g.stride;send('burst',p,'flour');go(pos(p.x+2.4,p.z+1.75));break;
        case 'flap':flap();break;
        case 'call':honk();break;
        case 'base':send('base');break;
        case 'ring':ring();break;
        case 'open':
          effects.returning=0;map.fold.open=true;l.fold=18;send('sound','baa');
          if(!npcs[5].carrying)mode(npcs[5],'listen',8,p);
          send('say',npcs[5],'小白，快来帮忙！');break;
        case 'ride':
          l.ride=10;l.dive=0;send('sound','splash');send('tip','顺水兜一圈，点地面可提前下船');break;
        case 'dive':go(pos(p.x,p.z));effect('autoDive',2.5);break;
        case 'duck':
          l.duck=2.5;effect(p.id,3);
          go(p.id==='tunnel'?pos(24.56,-14):pos(-24.79,16.52));break;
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
          if(ball){complete('ball');send('say',npcs[9],'再来一球！');send('sound','happy');}
          else{complete('slide');send('burst',p,'gold');send('sound','baa');effect('scare',4);}
        }
      }
    }
    function ecology(dt){
      for(const a of animals){
        const t=clock()+a.phase;
        let target=a.base,attract=null,speed=1.43,roam=.95;
        const key=a.key;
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
        if(key==='Bird'&&active('plates'))attract='plates';
        if(key==='Cat'&&active('bowl'))attract='bowl';
        if(key==='Duck'&&active('lily'))attract='lily';
        if(key==='Squirrel'&&active('hollow'))attract='hollow';
        if(key==='Minnow'&&active('crumbs'))target=l.crumbs;
        if(key==='Rabbit'&&active('rabbit'))target=pos(14.7,-12.8);
        if(attract){
          target=sites[attract];speed=2.52;roam=.42;
          if(dist(a,target)<1.19){
            friend(key);
            const required={plates:['roll','cafeBirds'],hollow:['nut','nuts'],trough:['apple','grazing'],lily:['bread','ducks'],bowl:['fish','catch']}[attract];
            if(required&&l[attract+'Food']===required[0])complete(required[1]);
          }
        }
        if(!attract&&dist(a,g)<2.45&&(l.flap>.1||g.honk>.18)&&key!=='Minnow'){
          target=pos(a.x+1.5*(a.x-g.x),a.z+1.5*(a.z-g.z));speed=3.1;
        }
        a.plan-=dt;
        const x=target.x+Math.sin(t*.72)*roam,z=target.z+Math.cos(t*.48)*roam*.72;
        const nav=['Sheep','Dog','Cat','Hen','Squirrel','Rabbit'].includes(key);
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
        if((nav&&map.blocked(u,v,true))||(['Duck','Minnow'].includes(key)&&!wet(u,v)))continue;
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
    function tick(dt){
      const t=clock();setSky();
      l.rain=clamp(l.rain+(l.weather==='小雨'?1:-1)*dt*.75,0,1);
      if(t>=415)secret('sunrise');
      if(!seen.has(T.area(g))){seen.add(T.area(g));if(seen.size===7)secret('roam');send('save');}
      if(T.area(g)===5&&l.period==='夜晚')secret('owl');
      if(effects.echo&&t>=effects.echo){effects.echo=0;secret('echo');}
      if(npcs.filter(n=>n.mode==='listen'&&n.heard>t-.56).length>=2)secret('choir');
      if(wet(g.x,g.z)||l.ride)l.braced=false;
      l.windup=l.braced?l.windup+dt:0;
      if(l.windup>=.21&&l.windup-dt<.21)send('sound','hiss');
      const spread=l.windup>.21;
      l.display=clamp(l.display+dt*(spread?4.8:-3.6),0,1);
      if(spread){
        if(l.flap<.46)l.flap=.46;
        if(!active('gustBeat')){
          effect('gustBeat',.79);emit(g,6);send('sound','wings');
          if(g.speed>1)send('burst',g,'call');
        }
        if((dist(g,sites.plates)<2&&!active('crash'))||(dist(g,sites.sail)<2&&!active('wind')))flap();
      }
      for(const k of ['dive','duck','flap','high'])l[k]=Math.max(0,l[k]-dt);
      if(!wet(g.x,g.z))l.dive=0;
      else if(g.holding)secret('bathe');
      if(active('autoDive')&&wet(g.x,g.z)){effects.autoDive=0;requestDive();}
      if(l.dive>0&&dist(g,sites.glint)<1.46){complete('watch');sendWatch();}
      if(l.duck>0){
        if(active('tunnel')&&g.x>23.15)complete('trail');
        if(active('awning')&&g.x< -24.15)complete('kitchen');
      }
      if(l.ride>0){
        l.ride=Math.max(0,l.ride-dt);
        const a=(10-l.ride)*Math.PI*.2;
        g.x=sites.boat.x= -3.85+5*Math.cos(a);
        g.z=sites.boat.z=21.25+2.71*Math.sin(a);
        g.yaw=sites.boat.yaw=Math.atan2(-5*Math.sin(a),2.71*Math.cos(a));
        if(!l.ride){g.x=2.95;g.z=21.32;g.yaw=1.57;complete('boat');send('sound','splash');}
      }
      if(l.fold>0){
        l.fold-=dt;
        if(l.fold<=0){l.fold=0;effect('returning',10);send('say',npcs[5],'小白，带羊回家！');}
      }
      if(map.fold.open&&!l.fold&&!active('returning')&&dist(g,sites.fold)>1.5&&animals.filter(a=>a.key==='Sheep').every(a=>a.z< -16.53))map.fold.open=false;
      if((l.steps>0||l.rain>.26)&&!wet(g.x,g.z)&&g.stride-(l.lastStep||0)>2.66){
        prints.push({x:g.x,z:g.z,t,yaw:g.yaw,white:l.steps>0});
        if(l.steps>0&&!--l.steps)complete('flour');
        l.lastStep=g.stride;
      }
      while(prints.length&&t-prints[0].t>6)prints.shift();
      if(l.high>0&&items.roll.state==='home')items.roll.h=1.52;
      else if(items.roll.state==='home')items.roll.h=items.roll.home.h;
      for(const o of Object.values(items))if(o.state==='ground'&&wet(o.x,o.z)){
        if(!o.floats)o.h=-.19;
        else{
          const dz=dt*.52;
          if(wet(o.x,o.z+dz)&&o.z+dz<25.95){
            o.z+=dz;o.drift=(o.drift||0)+dz;if(o.drift>1)secret('wet');
          }
        }
      }
      tickMotion(dt);ecology(dt);
    }
    function sendWatch(){if(l.foundWatch)return;l.foundWatch=true;send('burst',sites.glint,'gold');}
    function interrupt(){
      if(l.ride){l.ride=0;Object.assign(sites.boat,sites.boat.home,{yaw:0});}
    }
    function ability(){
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
    return Object.assign(l,{setSky,action,alarm,secret,nextFood,collect,find,decorate,place,call,spread:flap,brace,ability,away,tick,active,interrupt,title});
  }
  T.life=life;
})(globalThis.Trail);
