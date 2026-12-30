if(typeof module==='object'&&module.exports){require('./starfall.js');require('./sagas.js');require('./notebook.js');require('./commons.js');require('./rooms.js');require('./fabric.js');require('./frolic.js');require('./almanac.js');require('./museum.js');require('./journeys.js');require('./neighbours.js');require('./trails.js');require('./frontier.js');require('./wonders.js');require('./lanes.js');require('./roadnet.js');require('./workyards.js');require('./encounters.js');require('./aerial.js');require('./sky-lore.js');require('./plumage.js');require('./community.js');require('./stories.js');require('./seasons.js');require('./homestead.js');require('./legacy.js');}
(function(T){
  'use strict';
  const {dist,pos,wet,clamp}=T;
  const gooseStep=.66; // metres from one footfall to the next
  const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
  const jobs=[
    ['hat','旅人的帽子','把橘帽丢进石泉','hat','spring'],
    ['letter','花园秘信','把信箱里的信藏进花丛','letter','flowers'],
    ['bread','午餐开饭','把摊上的面包送给喷泉旁的蓝山雀','bread','birds'],
    ['sheep','云羊蹦蹦跳','靠近广场西南草地上的羊群，嘎一声',null,'flock'],
    ['bell','钟楼二重奏','在钟楼门前大叫，让钟声回应',null,'clock'],
    ['hide','突然消失','被追时钻进开花的矮树丛',null,'flowers'],
    ['apple','苹果搬家','叼起树下的苹果，放进木箱','apple','crate'],
    ['carrot','偷菜高手','把菜畦的胡萝卜带到稻草人脚边','carrot','straw'],
    ['water','农夫的淋浴','把水壶放回水泵，等农夫走近时开水','can','pump'],
    ['gate','溜出菜园','打开农庄木门，穿过门口',null,'gate'],
    ['shake','苹果雨','在农庄挂红果的树下嘎一声',null,'tree'],
    ['crown','借顶帽子','把旅人的橘帽带过桥，扣在稻草人头上','hat','straw']
  ];
  const residents=[
    ['Traveler','旅人阿山',[[6,1.9,1.1,'看地图'],[8,4.55,-2.8,'拍石泉'],[11.9,2.45,-1.62,'看风景'],[7,-.8,2.4,'看钟楼']]],
    ['Post','邮差米娅',[[4.31,1.31,3.14,'整理信件'],[3.42,-2.18,3.1,'整理邮包'],[8,-4.76,2.46,'看时间'],[15,-2.91,3.14,'送包裹'],[14.12,2.38,-3.1,'歇脚']]],
    ['Farmer','农夫老林',[[-14.8,1.37,-3.12,'浇水'],[-18.06,1.86,-1.49,'除草'],[-15.8,2.63,0,'查看蔬菜'],[-12.03,1.62,2.93,'整理果箱'],[-11.01,2.96,-.04,'摘苹果']]]
  ];
  jobs.forEach((j,i)=>j[5]=i<6?0:1);
  jobs.push(...T.moreJobs);
  residents.push(...T.people);
  // Contacts stay at their source. Accomplishments compete for one foreground
  // performance per simulation step, independently of the rendering frame rate.
  function moments(g,deliver,location=()=>undefined){
    const lengths=[0,.24,.72,1.44,2.26,3.48];
    const f={active:null,fish:{},caught:0,best:0,leader:-1};
    const records=()=>({fish:f.fish,caught:f.caught,best:f.best,leader:f.leader});
    let next=null,place=null,serial=0;
    const clear=()=>{next=null;f.active=null;};
    function restore(data){
      clear();f.fish={};f.caught=f.best=0;f.leader=-1;
      for(let k=0;k<4;k++){
        const p=data?.fish?.[k];
        if(!Number.isSafeInteger(p?.count)||p.count<1||!Number.isInteger(p.cm)||p.cm<1||p.cm>99)continue;
        f.fish[k]={count:p.count,cm:p.cm};f.caught+=p.count;
        if(p.cm>f.best){f.leader=k;f.best=p.cm;}
      }
    }
    function offer(kind,level,meta={}){
      const rank=level*10+(meta.priority||0);
      if(next&&rank<next.rank){
        if(meta.photo&&!next.photo)next.photo=meta.photo;
        return;
      }
      const q=meta.at||g;
      const m={kind,level,rank,scene:location(),id:++serial,age:0,duration:lengths[level],x:q.x,z:q.z,
        startX:g.x,startZ:g.z,weight:1,cut:false,...meta};
      // A joint finale keeps the local action and its participants.
      if(next?.photo&&!m.photo)m.photo=next.photo;
      next=m;
    }
    function landFish(fish){
      const {species:k,cm}=fish,old=f.fish[k],first=!old;
      const record=!!old&&cm>old.cm,rare=k===3,big=cm>=46;
      f.fish[k]={count:(old?.count||0)+1,cm:Math.max(cm,old?.cm||0)};
      if(cm>f.best){f.best=cm;f.leader=k;}
      f.caught++;
      const full=first&&Object.keys(f.fish).length===4;
      const level=full?5:rare&&(first||record)?4:record||big&&first?3:first||big?2:1;
      // Keep the catch on the visible side of the bill. Choose just once,
      // so rotating the camera cannot flip the pose mid-display.
      const side=Math.sin((T.bearing||0)-(g.yaw||0))<0?-1:1;
      offer('fish',level,{fish,first,record,big,rare,full,side,priority:4});
      if(first||record)deliver('field',(record?'新纪录 · ':full?'鱼谱集齐 · ':'初见 · ')+T.fishNames[k]+'　'+cm+' 厘米',1.85);
      deliver('save');
    }
    function interrupt(){
      if(f.active)f.active.cut=true;
      if(next)next.cut=true;
    }
    function tick(dt,where,moving){
      if(place!==where){f.active=null;place=where;}
      if(next&&next.scene!==undefined&&next.scene!==where)next=null;
      if(next){
        const old=f.active;
        // Let an ordinary pickup sound through without replacing a finale.
        if(!old||next.rank>=old.rank||old.age>old.duration*.76||old.cut&&old.age>.44){
          if(old?.photo&&!next.photo)next.photo=old.photo;
          f.active=next;
          deliver('perform',next);
        }else{
          if(next.photo&&!old.photo)old.photo=next.photo;
          if(next.level===1)deliver('sound',next.kind==='fish'?'bubble':'pick');
        }
        next=null;
      }
      const m=f.active;if(!m)return;
      m.age+=dt;
      if(moving||Math.hypot(g.x-m.startX,g.z-m.startZ)>.45||m.kind==='fish'&&g.minnow!==m.fish)m.cut=true;
      if(m.cut)m.weight*=Math.exp(-dt*14);
      if(m.photo&&!where&&(m.cut||m.age>=(m.exposure??Math.min(m.duration*.71,m.kind==='picnic'?2.37:1.95)))){
        if(m.kind==='homecoming')deliver('sound','stamp');
        deliver('portrait',m.photo);m.photo=null;
      }
      if(m.age>=m.duration)f.active=null;
    }
    return Object.assign(f,{offer,tick,interrupt,clear,restore,records,landFish});
  }
  T.moments=moments;
  T.fishNames=['银鳞溪鱼','赤尾鳟','青背鲤','金鳍锦鲤'];
  function newGame(deliver=()=>{}){
    const quality=T.quality();
    const map=T.world(), goose={...pos(6.7,4.93),yaw:1.18,route:[],stride:0,holding:null,peck:0,honk:0};
    const wet=(x,z)=>map.wet(x,z);
    const feedback=moments(goose,deliver,()=>cave.active);
    function send(kind,p,v,n){
      if(kind==='reward'){feedback.offer(p,v,n);return;}
      if(kind==='landed'){museum.record(p);notebook.fish(p);feedback.landFish(p);return;}
      if(kind==='secret'){
        const key=p[0],all=life.stamps.size===T.secrets.length;
        const special=['roam','bridge','friend','gallery','loot','mischief','express','sunrise'].includes(key);
        feedback.offer('secret',all?5:special?3:2,{key,full:all,priority:all?6:0});
      }
      deliver(kind,p,v,n);
    }
    const npcs=residents.map(([key,name,routine])=>({
      key,name,routine,x:routine[0][0],z:routine[0][1],yaw:routine[0][2],mode:'work',
      index:0,timer:4,route:[],stride:0,alert:0,think:0,cool:0,carrying:null,focus:null,
      missing:new Set(),last:null,incidents:0
    }));
    const items={};
    function item(id,label,model,x,z,h,owner){
      items[id]={id,label,model,x,z,h,home:{x,z,h},owner:npcs[owner],state:'home'};
    }
    item('hat','橘帽','PropHat',6,1.9,1.85,0);
    item('letter','信','PropLetter',4.31,.57,1.14,1);
    item('bread','面包','PropBread',14.32,1.22,1.04,1);
    item('apple','苹果','Apple',-11.18,7.62,.05,2);
    item('carrot','胡萝卜','Carrot',-14,.55,.04,2);
    item('can','水壶','Can',-13.34,2.78,.03,2);
    const sites={};
    function site(id,label,x,z,h,range=1.64){sites[id]={id,label,x,z,h,range};}
    site('spring','石泉',9,2,1.4,2.56);site('flowers','花丛',13.7,5.43,.9);
    site('birds','蓝山雀',12.16,-.59,.65);site('flock','云羊',3.92,8.14,1.04,2.95);
    site('clock','敲钟',9.3,-6.4,1.3,2.73);site('crate','果箱',-11.6,.25,.84);
    site('straw','稻草人',-18.35,.16,2.25);site('pump','水泵',-16.95,1.31,.96,1.65);
    site('gate','木门',-8.8,2,1.23,1.62);site('tree','苹果树',-10.17,5.77,1.68,2.64);
    const done=new Set();
    let time=0,pending=null,actOnArrival=false,tracked=null,gateTime=0,spray=0,bell=0,scatter=0;
    let noise=null,manual=null,shy=false,fast=false;
    function complete(id){
      if(done.has(id)||!jobs.some(j=>j[0]===id))return;
      done.add(id);
      const full=done.size===jobs.length,card=done.size===4;
      const big=['watch','water','catch','crown','slide','ball','boat','pen','nest','ducks','cafeBirds'].includes(id);
      const picnic=id==='picnic';
      const photo=full?'七区通关 · 山谷捣蛋大师':picnic?'湖畔长桌':card?'第一张山谷明信片':null;
      feedback.offer(picnic?'picnic':'task',full||picnic?5:card||big?3:2,
        {key:id,full,photo,priority:full?9:picnic?7:2,at:picnic?sites.picnic:goose});
      if(picnic){
        life.feastTime=12;
        // Keep a space around the player and reserve a different seat for
        // each guest. The near edge stays clear for the picnic photograph.
        const mat=sites.picnic,bearing=T.bearing||0;
        const seats=[];
        for(const radius of [2.18,2.87])for(let j=-6;j<=6;j++){
          const a=bearing+Math.PI+j*.31;
          const p=pos(mat.x+Math.sin(a)*radius,mat.z+Math.cos(a)*(radius-.17));
          if(dist(p,goose)<1.74||map.blocked(p.x,p.z,true)||map.hides.some(h=>dist(h,p)<1.58))continue;
          seats.push(p);
        }
        for(const n of npcs){
          if(!seats.length||dist(n,mat)>12||n.carrying||n.mode==='chase'||n.focus)continue;
          const cost=p=>dist(p,n)+dist(p,mat)*1.42;
          seats.sort((a,b)=>cost(a)-cost(b));
          for(const seat of seats){
            const route=map.path(n,seat,true);
            if(!route?.length&&dist(n,seat)>.45)continue;
            n.seat=seat;n.joinUntil=time+10;n.route=route;
            for(let i=seats.length-1;i>=0;i--)if(dist(seat,seats[i])<1.34)seats.splice(i,1);
            break;
          }
        }
      }
      if(tracked===id)tracked=null;
      send('win',jobs.find(j=>j[0]===id));
      if(done.size===jobs.length)send('complete');
    }
    const say=(n,words)=>send('say',n,words);
    function emit(a,r){noise={x:a.x,z:a.z,r,at:time};}
    function mode(n,key,t,target){
      if(!['work','walk'].includes(key)){n.task=null;n.activity=null;}
      n.examining=false;n.mode=key;n.timer=t;n.route=[];n.repath=0;n.stuck=0;
      if(target)n.route=map.path(n,target,true);
    }
    function see(n,p){
      const d=dist(n,p);
      if(d> (n.alert>0?9.4:7.3)*(life.period==='夜晚'?.79:1)*(1-.16*life.rain)||(!map.sight(n,p)))return false;
      if(p===goose&&(life.dive>0||trip.roof.y!==null))return false;
      if(p===goose&&life.frolic?.fabric.screen(n))return false;
      if(p===goose&&body.low&&d>3.7&&!goose.honk)return false;
      if(p===goose&&map.hidden(p)&&d>1.03)return false;
      return d<1.38||Math.cos(angle(n,p)-n.yaw)>(n.alert>0?-.17:.23);
    }
    function alarm(n,it){
      n.focus=it;n.last=pos(goose.x,goose.z);n.alert=23;n.incidents++;
      n.missing.add(it.id);life.alarm(n,it);
      social.offend(n,'theft',it);
      mode(n,'surprise',n.incidents===1?(it.id==='hat'?3.65:2.05):1.18);
      say(n,n.key==='Farmer'?'我的'+it.label+'！':'还给我！');
      if(n.key==='Farmer'&&n.incidents>=2)gateTime=12;
    }
    function setHome(it){
      Object.assign(it,it.home,{state:'home',target:null,returnAt:0});
      it.owner.missing.delete(it.id);
    }
    function pickup(it,extended=false){
      if(!it||life.frolic?.busy()||goose.holding||goose.minnow||life.inOven(it)||!['home','ground','placed'].includes(it.state))return;
      const n=it.owner;
      const witnessed=see(n,goose);
      if(!extended&&it.id==='roll'&&life.high>0&&it.state==='home'&&life.flap<=0){
        send('tip','可颂在高处，朝着它长按互动或展翅');return;
      }
      if(goose.quiet&&!witnessed)life.secret('spy');
      if(it.id==='roll')life.high=0;
      goose.holding=it;it.state='held';it.target=null;goose.peck=.38;
      send('sound','pick');send('tip',it.label+'到嘴啦！点黄标送达，或点左上角「用途」');
      if(social.gift(it))return;
      if(n.carrying)return;
      if(witnessed||it.id==='hat'&&dist(n,goose)<1.7)alarm(n,it);
      else if(!shy)emit(goose,it.loud?5:2.7);
    }
    const destinations={hat:['spring','straw'],letter:['flowers'],bread:['birds'],apple:['crate'],carrot:['straw'],can:['pump']};
    function drop(target){
      const it=goose.holding;if(!it)return;
      const place=target&&sites[target];
      if(place&&(!destinations[it.id].includes(target)||dist(goose,place)>place.range+.18))return;
      if(it.fruit)frolic.fabric.releaseFruit(it);
      goose.peck=.34;goose.holding=null;
      let p=pos(goose.x+.58*Math.sin(goose.yaw),goose.z+.58*Math.cos(goose.yaw));
      if(map.blocked(p.x,p.z))p=pos(goose.x,goose.z);
      Object.assign(it,p,{state:'ground',h:.08,target:null,returnAt:time+42});
      if(place)life.place(it,place);
      else life.away(it);
      if(!place&&dist(it,it.owner)<1.72&&map.sight(it,it.owner))social.returned(it);
      send('burst',it,place?.id==='flowers'?'pink':'gold');
      send('sound',target==='spring'||wet(it.x,it.z)?'splash':it.loud?'clatter':'drop');emit(it,it.loud?6:3);
    }
    function openGate(){
      if(!map.gate.open){map.gate.open=true;send('sound','drop');}
      gateTime=-5;send('tip','快从木门穿过去！');
    }
    function pump(){
      if(items.can.target!=='pump'){send('tip','先把水壶放到水泵旁');return;}
      spray=8;emit(sites.pump,7);send('sound','splash');
      const n=npcs[2];
      if(!n.carrying)mode(n,'listen',7,sites.pump);
    }
    function honk(){
      if(rooms.active){rooms.noise();return;}
      if(cave.active){cave.act(cave.nearest(),'call');return;}
      if(trip.roof.on){
        if(goose.honk>.16)return;
        goose.honk=.74;send('sound','honk');emit(goose,8);wonders.vaults.call();return;
      }
      if(goose.honk>(life.display>.25?.21:.13))return;
      if(legacy.call()){goose.honk=.74;send('sound','honk');return;}
      life.call();trip.skill(true);goose.streak=time-(goose.lastCall??-10)<1.6?Math.min(3,goose.streak+1):0;goose.lastCall=time;
      body.chirp();stories.call();home.call(false);journeys.call(false);almanac.call();frolic.call();sagas.call();starfall.call();wonders.call();encounters.call();aerial.lore.call();
      if(life.display>.25){
        send('sound','hiss');
        for(const n of npcs){
          const ahead=(n.x-goose.x)*Math.sin(goose.yaw)+(n.z-goose.z)*Math.cos(goose.yaw);
          if(dist(n,goose)<3.8&&ahead>0&&time>=(n.unfazedUntil||0)&&map.sight(goose,n)){
            n.flinch=.68;n.unfazedUntil=time+5;n.yaw=angle(n,goose);
          }
        }
      }
      goose.honk=.74;say(goose,'嘎！');send('sound','honk');emit(goose,9.5);
      send('burst',goose,'call');
      const close=k=>dist(goose,sites[k])<sites[k].range+.18;
      if(close('flock')){scatter=4.4;complete('sheep');send('sound','baa');}
      if(close('clock')){complete('bell');bell=2.2;send('sound','bellTower');}
      if(close('tree')){eco.event('tree',sites.tree);complete('shake');send('burst',sites.tree,'apple');}
      if(close('spring')){send('burst',sites.spring,'blue');send('sound','splash');}
      if(map.hidden(goose))send('burst',goose,'pink');
      if(dist(goose,sites.pump)<2.44&&items.can.target==='pump')pump();
    }
    function move(a,x,z,dt,speed,human=false){
      const d=Math.hypot(x,z);if(d<.00001)return;
      const len=Math.min(speed*dt,d),dx=x/d*len,dz=z/d*len;
      const ox=a.x,oz=a.z;
      const pass=(x,z)=>human?!map.blocked(x,z,true):rooms.active?rooms.pass(x,z):cave.active?cave.pass(x,z):
        trip.flight||trip.roof.y!==null?trip.roof.pass(x,z):!trip.outing.gateBlocks(x,z)&&(!map.blocked(x,z)||trip.roof.below(x,z)||body.under(x,z));
      if(pass(a.x+dx,a.z+dz)){a.x+=dx;a.z+=dz;}
      else if(pass(a.x+dx,a.z))a.x+=dx;
      else if(pass(a.x,a.z+dz))a.z+=dz;
      const step=Math.hypot(a.x-ox,a.z-oz);
      a.yaw=turn(a.yaw,Math.atan2(x,z),1-Math.exp(-dt*15));
      a.speed=step/dt;
      a.stride+=step*(human?4.05:Math.PI/gooseStep);
      a.stuck=step<len*.9999?(a.stuck||0)+dt:0;
      if(!human&&goose.rush&&step<len*.25&&!rooms.active&&!cave.active&&!trip.flight)almanac.bump();
      return step;
    }
    function follow(a,dt,speed,human){
      // Continue around a waypoint in the same tick. Otherwise a short final
      // segment can look like a full stop to both gait and camera.
      let left=dt,distance=0;
      while(left>1e-7&&a.route.length){
        if(human&&a.route.length&&!a.route[0].bypass&&!a.detouring){
          const via=commons.avoid(a,a.route[0]);if(via){a.route.unshift(via);a.detouring=true;}
        }
        const t=a.route[0],d=dist(a,t);
        if(d<.0001){a.route.shift();continue;}
        const slice=Math.min(left,d/speed);
        distance+=move(a,t.x-a.x,t.z-a.z,slice,speed,human);
        left-=slice;
        if(dist(a,t)>.0001)break;
        if(t.bypass)a.detouring=false;
        a.route.shift();
      }
      a.speed=dt>0?distance/dt:0;
      if(a.stuck>.11&&a.route.length){
        if(!human&&(rooms.active||cave.active||trip.roof.on)){a.route=[];return;}
        const goal=a.route.at(-1);a.route=map.path(a,goal,human);a.stuck=0;
      }
    }
    function actions(){
      if(rooms.active)return rooms.actions();
      if(rooms.ride)return [];
      if(cave.active)return cave.actions();
      if(goose.minnow&&!goose.minnow.cooked&&dist(goose,rooms.coals)<3)return [rooms.coals];
      if(journeys.voyage||home.held||life.ride||goose.minnow)return [];
      const list=[];
      const sky=aerial.near();
      if(sky)return [sky];
      if(trip.roof.on){wonders.actions(list);return list;}
      commons.actions(list);rooms.actions(list);sagas.actions(list);
      if(frolic.actions(list))return list;
      neighbours.actions(list);journeys.actions(list);museum.actions(list);almanac.actions(list);
      if(goose.holding){
        if(!map.gate.open)list.push(sites.gate);
        for(const id of destinations[goose.holding.id])list.push(sites[id]);
      }else{
        if(!trip.flight&&trip.roof.y===null)list.push(...cave.actions());
        body.actions(list);if(!legacy.festival.active)stories.actions(list);
        legacy.actions(list);home.actions(list);trails.actions(list);starfall.actions(list);wonders.actions(list);encounters.actions(list);
        if(!trip.flight)for(const q of T.wild.roadNet.markers)if(q.post&&dist(goose,q)<5)list.push(q);
        trip.actions(list);
        for(const it of allItems)if(it.state!=='airborne'&&it.state!=='held'&&it.state!=='carried'&&it.target!=='pump'&&!life.inOven(it))list.push(it);
        list.push(sites.gate,sites.pump,sites.tree,sites.clock,sites.flock,...verbs.filter(p=>p.id!=='glint'||!life.foundWatch));
        for(const o of life.treasures)if(!life.memories.has(o.id))list.push(o);
      }
      return list;
    }
    function reach(p){return p.range||1.42;}
    function action(p){
      if(!p||dist(goose,p)>reach(p)+.18)return false;
      if(p.post&&p.sign){send('field',p.sign,3.5);return true;}
      if(p.skyAct){pending=null;goose.route=[];aerial.use(p);return true;}
      if(p.yardAction){pending=null;goose.route=[];encounters.use(p);return true;}
      if(p.wonderAct){pending=null;goose.route=[];wonders.use(p);return true;}
      if(p.starStone){pending=null;goose.route=[];starfall.take(p);return true;}
      if(p.saga){pending=null;goose.route=[];sagas.use(p);return true;}
      if(p.roomAct){pending=null;goose.route=[];rooms.use(p);return true;}
      if(p.localLife){commons.use(p);return true;}
      if(goose.minnow)return snap();
      if(p.cave){pending=null;goose.route=[];cave.act(p);}
      else if(p.frolic)frolic.use(p);
      else if(p.almanac)almanac.use(p);
      else if(p.museum)museum.use(p);
      else if(p.journey)journeys.use(p);
      else if(p.neighbour)neighbours.use(p);
      else if(p.gesture)body.use(p);
      else if(p.story)stories.use(p);
      else if(p.homeAct)home.use(p);
      else if(p.legacy)legacy.use(p);
      else if(p.trail)trails.use(p);
      else if(p.outing!==undefined)trip.outing.use(p);
      else if(p.findable)trip.explore.use(p);
      else if(p.road)trip.road.use(p);
      else if(p.local)trip.towns.interact(p);
      else if(p.field)trip.act(p);
      else if(p.verb&&(!goose.holding||p.verb==='keep'||p.verb==='base'))life.action(p,honk);
      else if(p.model)pickup(p);
      else if(p.id==='gate'){
        openGate();
        go(pos(sites.gate.x+(goose.x>sites.gate.x?-1.42:1.42),sites.gate.z));
      }
      else if(goose.holding)drop(p.id);
      else if(p.id==='pump')pump();
      else honk();
      return true;
    }
    let focus;
    function nearest(list=actions(),target=guide()){
      if(cave.active)return cave.nearest();
      if(legacy.festival.ready&&list.includes(legacy.shutter)&&dist(goose,legacy.shutter)<reach(legacy.shutter))return legacy.shutter;
      const heading=goose.yaw,m=manual&&Math.hypot(manual.x,manual.z);
      const x=Math.sin(heading)+(m?.55*manual.x/m:0),z=Math.cos(heading)+(m?.55*manual.z/m:0);
      let best=Infinity,next;
      for(const p of list){
        const dx=p.x-goose.x,dz=p.z-goose.z,r=reach(p);
        if(Math.abs(dx)>r||Math.abs(dz)>r)continue;
        const d=Math.hypot(dx,dz);if(d>=r)continue;
        const aim=(x*dx+z*dz)/Math.max(.4,d);
        const score=d-(p.frolic==='smother'||p.frolic==='soak'?2:0)+.37*Math.min(1,d*1.4)*(1-aim)-(target===p?.29:0)
          -(focus===p?.117:0)-(pending===p?.49:0)+(p.homeAct==='gather'?.39:0);
        if(score<best){best=score;next=p;}
      }
      return focus=next;
    }
    function nip(){
      if(rooms.active){use();return true;}
      if(home.held){home.rotate();return true;}
      if(cave.active){cave.act(cave.nearest(),'nip');return;}
      if(frolic.toss()){pending=null;goose.route=[];return true;}
      if(goose.minnow)return beak.eat();
      if(goose.quiet&&body.coat()&&body.groom())return true;
      return snap();
    }
    function snap(){
      if(rooms.active||rooms.ride||journeys.voyage)return false;
      if(frolic.busy())return false;
      if(!beak.snap())return false;
      pending=null;goose.route=[];return true;
    }
    function use(){
      if(rooms.active){const p=nearest();if(p)action(p);return;}
      if(rooms.ride)return;
      if(goose.minnow&&!goose.minnow.cooked&&dist(goose,rooms.coals)<rooms.coals.range){action(rooms.coals);return;}
      if(journeys.voyage)return;
      if(cave.active){goose.route=[];pending=null;cave.act();return;}
      if(home.held){pending=null;goose.route=[];home.drop();return;}
      if(body.grip){body.use(body.grip);return;}
      if(trails.pull){trails.pull=null;return;}
      if(stories.basin.drag){stories.basin.drag=false;return;}
      if(body.brood){body.brood=null;return;}
      const sky=aerial.near();
      if(sky){action(sky);return;}
      if(trip.roof.on){const q=wonders.near();if(q)action(q);else trip.skill(false);return;}
      if(goose.minnow){snap();return;}
      if(trip.detour&&trip.divert(trip.detour))return;
      if(life.ride){life.interrupt();send('sound','splash');return;}
      const p=nearest();pending=null;goose.route=[];
      if(p)action(p);
      else if(frolic.busy()&&!trip.flight)frolic.release();
      else if(goose.holding)drop();
      else if(body.stretchTarget())body.stretch();
      else if(!trip.road.current&&!trip.towns.active&&snap())return;
      else if(trip.road.current)trip.road.hint(trip.road.current);
      else if(trip.towns.assist())return;
      else if(trip.inside)trip.explore.listen();
      else send('tip','再靠近一点，或点一下想叼的东西');
    }
    function go(p,interact=false){
      journeys.visit=null;
      if(!p)return;
      if(rooms.ride||trip.roof.lift)return;
      if(p.skyAct){action(p);return;}
      if(rooms.active){
        if(!p.roomAct&&interact)return;
        goose.route=rooms.route(p);pending=interact?p:null;
        if(!goose.route.length&&interact)action(p);
        return;
      }
      feedback.interrupt();
      if(cave.active){
        if(cave.travel||cave.opening)return;
        const path=cave.route(p);
        pending=interact&&path.length?p:null;goose.route=path;
        if(!path.length)send('field',cave.hint(),2.5);
        return;
      }
      trip.prepare(p);life.interrupt();goose.stuck=0;
      // On the map, the traveller may walk away before we reach his hat.
      // Reuse the moving target path, leaving the actual theft to the player.
      pending=interact||p===items.hat?p:null;
      actOnArrival=interact;
      goose.route=trip.flight||trip.roof.on?[pos(p.x,p.z)]:map.path(goose,p);
      goose.nextPlan=time+.35;goose.until=time+40+dist(goose,p)/3;
      send('move',p);
    }
    function walk(x,z,run=false,quiet=false){
      goose.rush=!!(run&&(x||z));goose.quiet=quiet;manual=x||z?{x,z}:null;fast=run;shy=quiet;
      if(manual&&trip.outing.climb)trip.outing.climb=null;
      if(manual){sagas.approach=null;journeys.visit=null;feedback.interrupt();life.interrupt();goose.route=[];pending=null;}
    }
    function player(dt){
      goose.quiet=shy||body.low;
      if(goose.speed||goose.honk||life.flap||goose.peck)goose.snooze=0;
      goose.speed=0;goose.honk=Math.max(0,goose.honk-dt);goose.peck=Math.max(0,goose.peck-dt);
      if(rooms.ride)return;
      if(rooms.active){
        const speed=shy?1.62:fast?5.2:3.64;
        if(manual)move(goose,manual.x,manual.z,dt,speed);
        else if(pending&&dist(goose,pending)<reach(pending)){const p=pending;pending=null;goose.route=[];action(p);}
        else follow(goose,dt,speed,false);
        return;
      }
      if(cave.active){
        if(cave.opening||cave.travel)return;
        const speed=life.dive?4:shy?1.84:fast?6.3:4.23;
        if(manual)move(goose,manual.x,manual.z,dt,speed);
        else if(pending&&dist(goose,pending)<reach(pending)){
          const p=pending;pending=null;goose.route=[];action(p);
        }else follow(goose,dt,speed,false);
        return;
      }
      const w=wet(goose.x,goose.z);
      if(journeys.voyage||life.ride>0||trip.explore.busy()||encounters.aboard())return;
      if(aerial.control(dt,manual,move))return;
      const speed=frolic.tug?(goose.rush?4.87:1.65):body.grip||trails.pull?1.65:body.low?1.28:trip.speed((w?(goose.full>time?4.44:3.1):shy?1.78:fast?6.35:4.12)/(1+((goose.holding?.weight||1)-1)*.21)/frolic.fabric.drag());
      const slope=body.glide(dt,manual);
      const ice=trip.outing.slide(dt,manual)||trip.towns.slide(dt,manual);
      const orbit=trip.air.steer(dt,manual);
      const step=frolic.steer(dt,manual,speed,!!(pending||slope||ice||orbit));
      if(orbit)move(goose,orbit.x,orbit.z,dt,7.5);
      else if(slope)move(goose,slope.x,slope.z,dt,slope.speed);
      else if(ice)move(goose,ice.x,ice.z,dt,Math.min(speed,5.65)*Math.min(1,Math.hypot(ice.x,ice.z)));
      else if(step)move(goose,step.x,step.z,dt,step.speed);
      else if(pending&&time>goose.until){pending=null;goose.route=[];}
      else if(pending&&dist(goose,pending)<reach(pending)){
        const t=pending;
        goose.route=[];
        if(actOnArrival){
          pending=null;goose.yaw=angle(goose,t);action(t);
        }else{
          // Keep pace briefly. Stopping on the very first frame in range
          // made the prompt disappear before the player could press E.
          goose.until=Math.min(goose.until,time+3);
          const pace=Math.min(speed,Math.max(0,(dist(goose,t)-.98)*9));
          move(goose,t.x-goose.x,t.z-goose.z,dt,pace);
        }
      }else{
        if(pending&&time>goose.nextPlan&&(!goose.route.length||pending.id==='hat')){
          goose.route=map.path(goose,pending);goose.nextPlan=time+.42;
        }
        follow(goose,dt,speed,false);
      }
      if(goose.holding)Object.assign(goose.holding,{x:goose.x,z:goose.z,h:1.34});
      if(items.hat.state==='home')Object.assign(items.hat,{x:npcs[0].x,z:npcs[0].z});
      if(gateTime<0&&Math.abs(goose.z-2)<1&&Math.abs(goose.x+8.8)<.33)complete('gate');
    }


    function resume(n){
      n.focus=null;n.last=null;n.task=null;n.activity=null;
      mode(n,'walk',14,pos(...n.routine[n.index]));
    }
    function recover(n,it){
      n.focus=it;mode(n,'fetch',16,it);say(n,'找到了！');
    }
    function carry(n,it){
      if(goose.holding===it){
        if(it.fruit)frolic.fabric.releaseFruit(it);
        goose.holding=null;pending=null;goose.startled=time+.53;
        send('tip',n.name+'拿回了'+it.label+'，试试冲刺或躲进花丛');
      }
      n.carrying=it;it.state='carried';it.target=null;
      n.focus=null;n.cool=3;send('sound','pick');say(n,'物归原主');
      mode(n,'return',22,it.id==='hat'?pos(...n.routine[0]):it.home);
    }
    function noiseRecentlyHeard(n){
      return noise&&noise.at>(n.heard??-1)&&time-noise.at<.46&&dist(n,noise)<noise.r;
    }
    function perceive(n){
      const it=goose.holding;
      if(social.observe(n))return;
      if(it&&it.owner===n&&see(n,goose)&&n.cool<=0){
        if(n.mode!=='chase'&&n.mode!=='surprise')alarm(n,it);
        return;
      }
      if(!['work','walk','listen','search'].includes(n.mode))return;
      // A witness can point a searching owner back to a noisy thief.
      if(it&&n!==it.owner&&time>(n.report||0)&&see(n,goose)&&dist(n,it.owner)<9&&
        !commons.shield(n)&&!shy&&it.owner.mode==='search'&&it.owner.focus===it){
        const owner=it.owner;
        n.report=time+8;n.yaw=angle(n,goose);
        if(n.key==='Gran'){
          owner.flinch=1.72;say(n,'慢点儿！');
        }else{
          owner.last=pos(goose.x,goose.z);mode(owner,'search',5.6,owner.last);
          say(n,'往那边跑了！');
        }
        return;
      }
      if(n.key==='Ranger'&&time>(n.trailAt||0)&&!n.focus&&trip.tracks.length){
        const print=trip.tracks.at(-1);
        if(dist(n,print)<5&&dist(n,goose)>1.7){
          n.trailAt=time+6;n.last=pos(print.x,print.z);mode(n,'search',3.6,n.last);
          say(n,'新脚印…');return;
        }
      }
      for(const o of n.owned){
        if(o.owner!==n||o.state==='home'||o.state==='carried'||o.target==='pump'||life.hot(o))continue;
        if(['placed','ground'].includes(o.state)&&see(n,o)&&!wet(o.x,o.z)&&!map.hidden(o)){
          recover(n,o);return;
        }
        if(!n.missing.has(o.id)&&see(n,o.home)&&dist(n,o.home)<4.7){
          n.missing.add(o.id);n.alert=16;n.last=pos(o.home.x,o.home.z);
          mode(n,'search',6,n.last);say(n,o.label+'呢？');return;
        }
      }
      if(noiseRecentlyHeard(n)){
        n.heard=noise.at;n.last=pos(noise.x,noise.z);
        n.yaw=angle(n,noise);mode(n,'listen',4.2,n.last);say(n,'？');return;
      }
      // A footprint reveals that point only, never the goose's current position.
      if(n.key==='Baker'||n.key==='Farmer'||n.helpUntil>time){
        for(let i=life.prints.length-1;i>=0;i--){
          const p=life.prints[i];
          if((n.key==='Baker'?!p.white:!p.mud)||p.t<=(n.printAt??-1)||time-p.t>4||dist(n,p)>4.65||!see(n,p))continue;
          n.printAt=p.t;n.last=pos(p.x,p.z);
          social.track(n,p);
          mode(n,'search',3.3,n.last);n.examining=true;break;
        }
      }
    }
    function think(n,dt){
      if(n.flinch>0){
        n.flinch=Math.max(0,n.flinch-dt);n.speed=0;
        if(!n.flinch&&n.nipped>time-.2&&!n.carrying&&!n.focus&&['work','walk','listen'].includes(n.mode)){
          n.last=pos(goose.x,goose.z);n.alert=3.6;
          mode(n,'listen',2.54,n.last);
        }
        const x=n.x-Math.sin(n.yaw)*dt*.86,z=n.z-Math.cos(n.yaw)*dt*.86;
        if(!map.blocked(x,z,true)){n.x=x;n.z=z;}
        return;
      }
      n.speed=0;n.timer-=dt;n.alert-=dt;n.cool-=dt;n.repath-=dt;n.think-=dt;
      if(n.think<=0&&!n.carrying&&n.mode!=='soaked'){
        perceive(n);n.think=dist(n,goose)>19?.38:.105;
      }
      const it=n.focus;
      if(n.key==='Farmer'&&spray>0&&dist(n,sites.pump)<2.25){
        spray=0;complete('water');send('burst',n,'blue');say(n,'好凉！');
        if(!n.carrying)mode(n,'soaked',1.9);
      }
      const goal=eco.decide(n);
      if(goal)mode(n,'walk',n.task?.errand?38:16,goal);
      switch(n.mode){
        case 'work':{
          const task=n.routine[n.index];
          n.yaw=turn(n.yaw,eco.work(n)??(task[2]+Math.sin(time*1.4)*.32),Math.min(1,dt*4));
          if(n.timer<=0){n.index=life.period==='夜晚'?0:(n.index+1)%n.routine.length;resume(n);}
          break;
        }
        case 'walk':
          follow(n,dt,n.task?.errand?2.27:1.32,true);
          if(!n.route.length||n.timer<0){mode(n,'work',3.35+n.index%3);eco.arrive(n);}
          break;
        case 'surprise':
          n.yaw=turn(n.yaw,angle(n,n.last),dt*8);
          if(n.timer<0)mode(n,'chase',11);
          break;
        case 'chase':{
          const view=goose.holding===it&&see(n,goose);
          if(view){
            n.last=pos(goose.x,goose.z);
            if(dist(n,goose)<1.03&&!wet(goose.x,goose.z)){carry(n,it);break;}
          }else if(it&&it.target!=='pump'&&!life.hot(it)&&['ground','placed'].includes(it.state)&&see(n,it)&&!wet(it.x,it.z)){
            recover(n,it);break;
          }
          if(n.timer<0||(!view&&(dist(n,n.last)<.82||map.hidden(goose)||!n.route.length))){
            if(map.hidden(goose)&&it===goose.holding)complete('hide');
            mode(n,'search',5.6,n.last);say(n,'跑哪儿了？');break;
          }
          if(n.repath<=0){n.route=map.path(n,n.last,true);n.repath=.31;}
          follow(n,dt,n.incidents>1?3.8:3.36,true);
          break;
        }
        case 'search':
        case 'listen':
          if(n.examining&&dist(n,n.last)<1.14&&map.sight(n,n.last)){
            n.yaw=turn(n.yaw,angle(n,n.last),Math.min(1,dt*7));
            if(n.timer<0)resume(n);
            break;
          }
          if(n.mode==='listen'&&dist(n,goose)<1.85&&map.sight(n,goose)){
            // Residents arriving from the same path fan out along the listening arc.
            n.yaw=turn(n.yaw,angle(n,goose),Math.min(1,dt*7));
            for(const other of npcs){
              if(other===n)continue;
              const d=dist(n,other);if(d>=1.29)continue;
              const lateral=(n.x-other.x)*Math.cos(n.yaw)-(n.z-other.z)*Math.sin(n.yaw);
              const step=(lateral<0?-1:1)*Math.min(1.29-d,dt*1.36);
              const x=n.x+step*Math.cos(n.yaw),z=n.z-step*Math.sin(n.yaw);
              if(!map.blocked(x,z,true)){n.x=x;n.z=z;n.stride+=Math.abs(step)*4;n.speed=Math.abs(step)/dt;}
            }
            if(n.timer<0)resume(n);
            break;
          }
          follow(n,dt,2.13,true);
          if(!n.route.length)n.yaw+=dt*1.84;
          if(n.timer<0)resume(n);
          break;
        case 'fetch':
          if(!it||life.hot(it)||!['ground','placed'].includes(it.state)||n.timer<=0){resume(n);break;}
          follow(n,dt,2.39,true);
          if(dist(n,it)<1.39||(it.target==='spring'&&dist(n,sites.spring)<2.22)){mode(n,'bend',.58);}
          break;
        case 'bend':
          if(n.timer<0){
            if(it&&!life.hot(it)&&['ground','placed'].includes(it.state)&&(dist(n,it)<1.48||(it.target==='spring'&&dist(n,sites.spring)<2.34)))carry(n,it);
            else resume(n);
          }
          break;
        case 'return':{
          const obj=n.carrying;
          follow(n,dt,2.08,true);
          Object.assign(obj,{x:n.x,z:n.z,h:1.2});
          const home=obj.id==='hat'?n.routine[0]:[obj.home.x,obj.home.z];
          if(dist(n,pos(...home))<1.04||n.timer<=0){
            setHome(obj);n.carrying=null;resume(n);
          }
          break;
        }
        case 'soaked': if(n.timer<0)resume(n);break;
      }
    }
    // Let a passer-by yield to the player. Check the sides as well as the
    // direct step back so the baker can make space beside the counter.
    function yieldSpace(n,dt){
      const d=dist(n,goose);
      if(trip.roof.y!==null||d>=.97||n.speed>.1||n.flinch>0||life.dive>0||map.hidden(goose))return;
      if(n.mode!=='work'&&n.mode!=='listen'&&n.mode!=='search')return;
      const direction=d<.001?n.yaw+Math.PI:angle(goose,n);
      const step=Math.min(.97-d,dt*2.78);
      for(const turn of [0,.78,-.78,1.31,-1.31]){
        const x=n.x+Math.sin(direction+turn)*step,z=n.z+Math.cos(direction+turn)*step;
        if(map.blocked(x,z,true))continue;
        n.x=x;n.z=z;
        n.speed=step/dt;n.stride+=step*4;
        break;
      }
    }
    function tick(dt){
      advance(dt);sagas.tick(dt);notebook.tick(dt);
      feedback.tick(dt,cave.active,!!manual||goose.speed>.55);
    }
    function advance(dt){
      if(rooms.active){
        player(dt);life.flap=Math.max(0,life.flap-dt);
        if(rooms.active)rooms.tick(dt);
        return;
      }
      rooms.tick(dt);
      if(cave.active){
        player(dt);frolic.torch(dt);
        if(cave.active){
          life.dive=Math.max(0,life.dive-dt);life.flap=Math.max(0,life.flap-dt);cave.tick(dt);
        }
        return;
      }
      time+=dt;scatter=Math.max(0,scatter-dt);bell=Math.max(0,bell-dt);spray=Math.max(0,spray-dt);
      if(gateTime>0){
        if(![goose,...npcs].some(a=>dist(a,sites.gate)<1.46)&&map.gate.open){
          map.gate.open=false;send('tip','农夫关上了木门，靠近门闩可以再打开');
        }
        gateTime=Math.max(0,gateTime-dt);
        if(!gateTime)map.gate.open=true;
      }else if(gateTime<0)gateTime=Math.min(0,gateTime+dt);
      player(dt);if(rooms.active||cave.active)return;
      body.tick(dt);nature.tick(dt);life.tick(dt);trip.update(dt,time);beak.tick(dt);eco.tick(dt);social.tick(dt);commons.tick(dt);starfall.tick(dt);wonders.tick(dt);encounters.tick(dt);aerial.tick(dt);
      for(const n of npcs){
        if(stories.guest(n,dt,follow))continue;
        if(n.seat){
          if(time<n.joinUntil&&!n.focus&&!n.carrying&&n.mode!=='chase'&&!n.flinch){
            if(n.route.length)follow(n,dt,2.48,true);
            else{n.speed=0;n.yaw=turn(n.yaw,angle(n,sites.picnic),Math.min(1,dt*5));}
            continue;
          }
          n.seat=null;if(!n.focus&&!n.carrying&&n.mode!=='chase')resume(n);
        }
        if(home.visit(n,dt,follow))continue;
        n.elapsed=(n.elapsed||0)+dt;
        const distance=dist(n,goose);
        const cadence=distance<19?0:distance<62?.1:distance<132?.2:.36;
        if(n.elapsed>=cadence||n.focus||n.carrying||n.flinch>0||n.mode==='chase'){
          think(n,n.elapsed);yieldSpace(n,n.elapsed);n.elapsed=0;
        }
      }
      stories.tick(dt);home.tick(dt);legacy.tick(dt);trails.tick(dt);neighbours.tick(dt);journeys.tick(dt);museum.tick(dt);almanac.tick(dt);frolic.tick(dt);
      for(const it of allItems){
        if(['placed','ground'].includes(it.state)&&it.returnAt<time){
          if(it.owner.focus===it&&!it.owner.carrying)resume(it.owner);
          setHome(it);
        }
      }
    }
    function guide(){
      if(rooms.active||rooms.ride||cave.active||trip.roof.on)return null;
      if(trip.pin)return trip.pin;
      if(trip.towns.active&&trip.towns.active.stage<2)return null;
      let task=jobs.find(j=>j[0]===tracked);
      if(life.ride)return null;
      if(tracked==='picnic'){
        const id=goose.holding?.id;
        task=['picnic','','',T.feast.includes(id)&&!life.food.has(id)?id:life.nextFood(),'picnic'];
      }
      if(tracked==='nest'&&!life.memories.size)return life.treasures.reduce((a,b)=>dist(a,goose)<dist(b,goose)?a:b);
      if(!task||done.has(tracked))return null;
      if(tracked==='hide'&&!goose.holding)return items.hat;
      if(tracked==='hide')return map.hides.reduce((a,b)=>dist(goose,a)<dist(goose,b)?a:b);
      if(goose.holding&&task[3]!==goose.holding.id)return sites[destinations[goose.holding.id][0]];
      if(task[3]&&items[task[3]].target===task[4]&&['ducks','nuts','grazing','catch','cafeBirds'].includes(tracked))return null;
      if(task[3]&&goose.holding!==items[task[3]]&&!(tracked==='water'&&items.can.target==='pump'))return items[task[3]];
      return sites[task[4]];
    }
    const life=T.life({map,goose,npcs,items,sites,item,site,destinations,complete,send,emit,mode,go,pickup,done,home:setHome,clock:()=>time});
    const trip=life.trip=T.expedition(goose,life,map,send,go,sites.oven);
    const cave=trip.cave;
    const eco=life.eco=T.ecology(goose,life,trip,map,npcs,sites,items,send,()=>time);
    const beak=T.beak(goose,life,trip,map,npcs,items,sites,action,emit,send,()=>time);
    const context={g:goose,l:life,e:trip,eco,map,items,npcs,sites,send,emit,pickup,clock:()=>time,see,mode,resume};
    const body=life.body=T.plumage(context),social=life.social=T.community(context);
    const stories=life.stories=T.stories(context),nature=life.nature=T.seasons(context);
    const home=life.home=T.homestead({...context,complete});
    const legacy=life.legacy=T.legacy({...context,done});
    const trails=life.trails=T.trails(context);
    const neighbours=life.neighbours=T.neighbours({...context,setHome});
    const journeys=life.journeys=T.journeys({...context,go,waitNight(){
      time+=Math.max(0,350-life.clock);life.setSky();legacy.refresh();goose.snooze=time+1.2;
    }});
    const museum=life.museum=T.museum({...context,feedback});
    const almanac=life.almanac=T.almanac({...context,done});
    const frolic=life.frolic=T.frolic({...context,complete,destinations});
    const commons=life.commons=T.commons({...context,setHome}),rooms=life.rooms=T.rooms(context);
    const notebook=life.notebook=T.notebook(context),sagas=life.sagas=T.sagas({...context,go,
      wait(hour){time+=(hour-life.clock+480)%480;life.setSky();legacy.refresh();}});
    Object.assign(map,{wet:nature.wet,floor:nature.floor,footing:nature.footing,blocks:(x,z,m)=>frolic.blocks(x,z,m)||trails.blocks(x,z,m)||stories.blocks(x,z,m)||legacy.blocks(x,z,m)||life.wonders?.blocks(x,z,m)||life.encounters?.obstruction(x,z,m)||T.wild.skyRoutes.solid(x,z,m)});
    const starfall=life.starfall=T.starfall(context);
    const encounters=life.encounters=T.encounters(context);
    const wonders=life.wonders=T.wonders(context);
    const aerial=life.aerial=T.aerial(context);
    const allItems=Object.values(items), verbs=Object.values(sites).filter(p=>p.verb);
    for(const n of npcs)n.owned=allItems.filter(o=>o.owner===n);
    function rest(){
      if(dist(goose,sites.nest)>2.35)return;
      time+=90;legacy.refresh();goose.snooze=time+3;life.setSky();life.rain=life.weather==='小雨'?1:0;
      for(const n of npcs){
        if(n.carrying){setHome(n.carrying);n.carrying=null;}
        n.alert=n.cool=0;resume(n);
      }
      for(const it of allItems)if(it!==goose.holding)setHome(it);
      map.gate.open=true;gateTime=0;
    }
    function save(){
      const l=life;
      const location=rooms.active?rooms.returnAt:rooms.ride?rooms.rideStart:cave.active||(!trip.roof.on&&trip.flight&&map.blocked(goose.x,goose.z)?map.near(goose,false)||goose:goose);
      return {version:2,aerial:aerial.save(),encounters:encounters.save(),wonders:wonders.save(),starfall:starfall.save(),catchFish:beak.save(),sagas:sagas.save(),notebook:notebook.save(),rooms:rooms.save(),commons:commons.save(),frolic:frolic.save(),almanac:almanac.save(),museum:museum.save(),journeys:journeys.save(),neighbours:neighbours.save(),trails:trails.save(),legacy:legacy.save(),home:home.save(),stories:stories.save(),nature:nature.save(),plumage:body.save(),community:social.save(),records:feedback.records(),ecology:eco.save(),expedition:trip.save(),time,tracked,x:location.x,z:location.z,done:[...done],held:goose.holding?.id??frolic.loose.find(q=>q.item&&!q.gone)?.item.id,
        incidents:npcs.map(n=>n.incidents),opened:map.lock.open,slots:l.slots.slice(),
        ...Object.fromEntries(['memories','stamps','food','friends','bridges','seen'].map(k=>[k,[...l[k]]]))};
    }
    function restore(data){
      if(!data||data.version!==2||!Array.isArray(data.done))return false;
      for(const id of data.done)if(jobs.some(j=>j[0]===id))done.add(id);
      if(Number.isFinite(data.time))time=clamp(data.time,0,1e8);
      // Restore the hive span before testing a rooftop checkpoint.
      wonders.restore(data.wonders);
      trails.restore(data.trails);body.restore(data.plumage);social.restore(data.community);
      stories.restore(data.stories);nature.restore(data.nature);
      if(Number.isFinite(data.x)&&Number.isFinite(data.z)){
        const saved=pos(data.x,data.z);
        if(data.expedition?.rooftop)trip.roof.checkpoint={...saved,level:data.expedition.roofLevel};
        if(data.expedition?.rooftop&&trip.roof.restore(data.x,data.z,data.expedition.roofLevel))goose.speed=0;
        else if(!map.blocked(data.x,data.z))Object.assign(goose,saved);
        else if(T.wild.skyRoutes.solid(data.x,data.z)||T.wild.yards.at(data.x,data.z)||T.wild.inTown(data.x,data.z)||T.wild.ruinWall(data.x,data.z,.31))Object.assign(goose,map.near(saved,false)||goose);
      }
      if(jobs.some(j=>j[0]===data.tracked)&&!done.has(data.tracked))tracked=data.tracked;
      for(const [k,allowed] of Object.entries({memories:life.treasures.map(o=>o.id),stamps:T.secrets.map(s=>s[0]),food:T.feast,
        friends:['Dog','Rabbit','Bird','Squirrel','Duck','Sheep','Cat','fish','birds'],bridges:[0,1,2],seen:T.areas.map((a,i)=>i)})){
        if(Array.isArray(data[k]))for(const id of data[k])if(allowed.includes(id))life[k].add(id);
      }
      npcs.forEach((n,i)=>{if(Number.isSafeInteger(data.incidents?.[i]))n.incidents=clamp(data.incidents[i],0,1e6);});
      if(data.opened===true)map.lock.open=true;
      const held=allItems.find(o=>o.id===data.held);
      if(held){goose.holding=held;Object.assign(held,{state:'held',x:goose.x,z:goose.z});}
      eco.restore(data.ecology);trip.restore(data.expedition);
      feedback.restore(data.records);
      // Repair the pre-22 gap where a cave chest could be the tenth keepsake.
      if(life.memories.size>=10)life.stamps.add('loot');
      if(Array.isArray(data.slots))life.slots.forEach((_,i)=>{if(life.memories.has(data.slots[i]))life.slots[i]=data.slots[i];});
      home.restore(data.home);legacy.restore(data.legacy);life.foundWatch=done.has('watch');life.setSky();neighbours.restore(data.neighbours);journeys.restore(data.journeys);aerial.restore(data.aerial);museum.restore(data.museum);almanac.restore(data.almanac);frolic.restore(data.frolic);commons.restore(data.commons);notebook.restore(data.notebook);sagas.restore(data.sagas);rooms.restore(data.rooms);if(rooms.active?.key!=='coach')sagas.coach=null;
      beak.restore(data.catchFish);trip.resumeFlight(data.expedition);starfall.restore(data.starfall);encounters.restore(data.encounters);
      return true;
    }
    return {quality,aerial,encounters,wonders,starfall,notebook,sagas,commons,rooms,frolic,almanac,museum,journeys,neighbours,trails,legacy,home,stories,nature,body,social,trip,cave,eco,beak,feedback,snap,nip,map,goose,npcs,items,sites,done,life,save,restore,rest,releaseItem(){pending=null;goose.route=[];drop();},nearest,actions,go,walk,honk,use,tick,guide,see,reach,
      track(id){tracked=id;},get tracked(){return tracked;},get time(){return time;},
      get bell(){return bell;},get scatter(){return scatter;},get spray(){return spray;}};
  }
  Object.assign(T,{newGame,jobs,angle,turn,gooseStep});
})(globalThis.Trail);

