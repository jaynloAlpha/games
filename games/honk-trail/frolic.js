// Short-lived play objects share the village's movement, ownership and delivery rules.
(function(T){
  'use strict';
  const {clamp,dist,pos}=T,{min,max,hypot,sin,cos,exp}=Math;
  const kind={
    linen:{mass:1.56,bounce:.035,float:.051,word:'叼桌布'},
    apple:{mass:1,bounce:.38,float:.093,word:'叼苹果',scent:10},
    twig:{mass:.63,bounce:.19,float:.04,word:'叼树枝',fuel:45},
    cone:{mass:.79,bounce:.48,float:.067,word:'叼松果',scent:6}
  };
  T.frolic=function({g,l,e,map,sites,items,npcs,send,clock,mode,emit,complete,destinations}){
    const cart={...pos(-12.61,10.84),range:1.89,frolic:'cart',word:'放回',day:-1,age:0,restored:0};
    const cloth={...pos(-16.06,18.12),range:1.29,frolic:'cloth',word:'咬桌布'};
    const wood={...pos(-22.39,15.87),range:1.34,frolic:'wood',word:'叼柴枝'};
    const oven={...sites.oven,range:2.12,frolic:'bake',word:'送苹果'};
    const lights=[[-13.83,10.66],[-16.11,16.91],[-23.44,18.35]].map(([x,z])=>({x,z,lit:0}));
    const f={cart,oven,cloth,wood,lights,loose:[],carry:null,tug:false,pull:0,spill:0,flick:0,
      pitch:0,bank:0,awake:false,perch:0};
    const fabric=f.fabric=T.fabricRules({g,l,e,map,sites,items,clock,send},f,create,deliver);
    const busy=()=>!!(f.carry||f.tug);
    const grounded=()=>!e.flight&&e.roof.y===null&&!l.ride&&!e.cave.active;
    const sound=name=>send('sound',name);
    const puff=(p,c,n=7)=>send('burst',p,c,n);
    let vx=0,vz=0,branchTime=-1,coneTime=-1,nearTime=0;
    function blocks(x,z,m){
      return Math.abs(x-cart.x)<.72+m&&Math.abs(z-cart.z)<.64+m;
    }
    function steer(dt,input,base,locked){
      const len=input&&hypot(input.x,input.z);
      f.braking=!input&&hypot(vx,vz)>4.9;
      const skip=locked||g.route.length||!grounded()||g.quiet||l.body.grip||l.trails.pull||f.tug||map.wet(g.x,g.z);
      const mix=1-exp(-dt*10);
      f.bank*=1-mix;f.pitch*=1-mix;
      if(skip){
        vx=vz=0;
        return input&&{...input,speed:base};
      }
      const x=len?input.x/len:0,z=len?input.z/len:0;
      const grade=len?clamp((map.floor(g.x+x*.63,g.z+z*.63)-map.floor(g.x-x*.63,g.z-z*.63))/1.26,-.26,.26):0;
      const speed=base*(1-grade*.61),old=hypot(vx,vz);
      if(!len&&(old<.29||g.stuck)){vx=vz=0;return;}
      const turn=len?x*cos(g.yaw)-z*sin(g.yaw):0;
      f.bank+=mix*turn*min(1,old/4)*1.57;
      f.pitch+=mix*(clamp(((len?speed:0)-old)*.036,-.17,.13)-grade*.58);
      const k=1-exp(-dt*(len?old&&vx*x+vz*z<0?24:16:19));
      vx+=((len?speed*x:0)-vx)*k;vz+=((len?speed*z:0)-vz)*k;
      return {x:vx,z:vz,speed:hypot(vx,vz)};
    }
    function create(type,p,h=0,dx=0,dz=0,up=0,item=null){
      const q={x:p.x,z:p.z,type,item,h,vx:dx,vz:dz,up,spin:0,age:0,wet:0,lit:0,range:1.23,
        frolic:'loose',word:kind[type]?.word,float:kind[type]?.float};
      f.loose.push(q);return q;
    }
    function hold(q){
      f.carry=q;f.loose.splice(f.loose.indexOf(q),1);g.peck=.39;sound('pick');
    }
    function release(throwing=false){
      if(f.tug){f.tug=false;f.pull=0;return;}
      const item=g.holding;
      if(!item&&!f.carry)return;
      if(f.carry?.fruit)fabric.releaseFruit(f.carry);
      const q=f.carry||create('parcel',g,0,0,0,0,item);
      if(!item)f.loose.push(q);
      else{g.holding=null;item.state='airborne';item.target=null;}
      f.carry=null;
      const mass=(item?.weight||kind[q.type].mass)*(1+fabric.wet(item||q)*.62);
      const v=throwing?(6.64+.43*min(6,g.speed||0))/Math.sqrt(mass):.72;
      const x=sin(g.yaw),z=cos(g.yaw);
      const ahead=map.blocked(g.x+.62*x,g.z+.62*z)?0:.62;
      Object.assign(q,{x:g.x+x*ahead,z:g.z+z*ahead,returnable:throwing,h:1.27,vx:x*v,vz:z*v,up:throwing?3.42:0,age:0});
      if(throwing){f.flick=1;sound('wings');}
      g.peck=.29;
    }
    function toss(){
      if(!grounded()||(!f.carry&&!g.holding))return false;
      if(!fabric.releaseFruit(fabric.carried()))release(true);
      return true;
    }
    function land(q,p){
      const it=q.item;
      q.gone=true;
      Object.assign(it,{x:q.x,z:q.z,h:.08,target:null,state:'ground',returnAt:clock()+42});
      if(p)l.place(it,p);
      else{
        l.away(it);
        if(dist(it,it.owner)<1.72&&map.sight(it,it.owner))l.social.returned(it);
      }
      sound(p?.id==='spring'||map.wet(it.x,it.z)?'splash':it.loud?'clatter':'drop');
      puff(it,p?.id==='spring'?'blue':'gold');emit(it,it.loud?6:3);
    }
    function impact(p){
      const n=npcs.find(a=>dist(a,p)<1.04&&!a.carrying);
      if(n){n.flinch=max(n.flinch||0,.66);puff(n,'flour');}
    }
    function physics(q,dt){
      const it=q.item,spec=kind[q.type];
      if(it&&it.state!=='airborne'){q.gone=true;return;}
      q.age+=dt;
      // Check the landing volume. A valid tray can be inside a solid counter.
      const targets=it?destinations[it.id].map(id=>sites[id]).filter(Boolean):q.type==='apple'&&q.returnable?[cart,oven]:null;
      const y=map.floor(q.x,q.z),speed=hypot(q.vx,q.vz);
      if(q.h>.001||speed>.025){
        for(const axis of ['x','z']){
          const a='v'+axis,old=q[axis];q[axis]+=dt*q[a];
          if(map.blocked(q.x,q.z)&&!(q.h>.53&&blocks(q.x,q.z,.31))&&!targets?.some(p=>dist(q,p)<min(2.1,p.range+.17))){
            q[axis]=old;q[a]*=-.36;
            if(speed>4)sound('knock');
          }
        }
        q.h+=y-map.floor(q.x,q.z)+(q.up-=dt*15.4)*dt;
        q.spin-=dt*speed*2.54;
        if(it)Object.assign(it,{x:q.x,z:q.z,h:max(.07,q.h),spin:q.spin});
        if(q.up<0&&targets){
          const p=targets.find(p=>p&&dist(q,p)<min(1.62,p.range||1.2)&&q.h<(p.h||.4)+.56);
          if(p&&it){land(q,p);return;}
          if(p){
            q.gone=true;
            if(deliver(p))return;
            q.gone=false;
          }
        }
        if(q.h<=0){
          const fabricItem=it||q;
          if(fabric.broad(fabricItem)&&fabric.wet(fabricItem)>.32)fabric.smother(fabricItem,fabric.fireAt(q));
          if(speed>3.2&&q.age>.22)impact(q);
          if(it){land(q);return;}
          if(q.up<-3.2)sound(map.wet(q.x,q.z)?'splash':'drop');
          q.h=0;q.up=q.up<-1.5?-q.up*spec.bounce:0;
          const friction=exp(-dt*(q.drift?1.7:8));
          q.vx*=friction;q.vz*=friction;
          if(q.up>0)q.h=.002;
        }
      }
      if(!it&&q.h<.01&&map.wet(q.x,q.z)){
        q.wet=5;q.h=0;q.up=0;q.lit=0;q.drift=true;
        q.vz+=dt*(.66-q.vz)*4;
      }else q.drift=false;
      if(!q.drift&&q.wet>0)q.wet=max(0,q.wet-dt);
      if(q.age>48&&!it)q.gone=true;
    }
    function gust(){
      fabric.gust();
      for(const q of f.loose){
        if(q.item||dist(q,g)>4.1||cos(T.angle(g,q)-g.yaw)<.35||!map.sight(g,q))continue;
        const wind=4.7/(kind[q.type].mass*(1+fabric.wet(q)));
        q.vx+=wind*sin(g.yaw);q.vz+=wind*cos(g.yaw);q.up=2.16;q.h+=.05;
      }
      if(dist(cart,g)<3.8)spillFruit();
    }
    function attend(n,p,seconds){
      if(!n.carrying&&!n.focus&&['walk','work','listen'].includes(n.mode)){
        n.last=pos(p.x,p.z);mode(n,'listen',seconds,n.last);n.examining=true;
      }
    }
    function spillFruit(){
      if(cart.day===l.almanac.day||cart.age>0)return;
      cart.day=l.almanac.day;cart.age=.01;cart.restored=0;sound('clatter');puff(cart,'leaf');
      for(let i=0;i<4;i++){
        const q=create('apple',{x:cart.x,z:cart.z+.41},.94,(i-1)*2.22,3.8+(i%2)*1.7,.9+i*.24);
        q.spin=i*.8;
      }
      attend(npcs[2],cart,8);emit(cart,6);
    }
    function snack(a){
      if(a.nipped>clock()||a.startle>clock()||!['Dog','Squirrel','Rabbit','Bird'].includes(a.key))return;
      const type=a.key==='Squirrel'?'cone':'apple';
      const q=f.loose.find(b=>b.type===type&&b.age>3&&!b.gone&&!b.drift&&b.h<.05&&dist(b,a)<kind[type].scent);
      if(!q)return;
      if(dist(a,q)<.53){
        q.gone=true;l.friend(a.key);puff(q,'leaf',4);
        if(dist(g,a)<9)sound('pick');
      }
      return q;
    }
    function branch(tree){
      if(clock()<branchTime||!grounded())return;
      branchTime=clock()+6;
      create('twig',g,1.6,clamp(g.x-tree.x,-1,1),clamp(g.z-tree.z,-1,1),.47);
    }
    function snowfall(tree){
      if(clock()<coneTime)return;
      coneTime=clock()+12;create('cone',g,2.1,clamp(g.x-tree.x,-1,1),clamp(g.z-tree.z,-1,1),.64);
    }
    function shake(){
      const group=e.towns.streets.flatMap(s=>s.neighbours);
      for(const n of [...npcs,...group])if(dist(g,n)<2.98){
        if(n.routine)n.flinch=1.23;else n.react=1.4;
        puff(n,'flour',11);
      }
      for(const a of l.animals)if(dist(g,a)<3.32){
        a.startle=clock()+2;a.nipped=clock()+1.27;
        a.fleeTo=pos(a.x+1.6*(a.x-g.x),a.z+1.6*(a.z-g.z));
        puff(a,'flour',6);
      }
      for(const a of e.fauna.active.values())if(!a.escape&&dist(g,a)<3.32){
        a.cool=6;a.away=T.angle(g,a);a.escape=.001;a.reply=0;
        puff(a,'flour',4);
      }
    }
    function torch(dt){
      const q=f.carry;
      if(q?.type!=='twig')return;
      const cave=e.cave.active;
      const under=!cave&&l.rain>.32&&e.roof.y===null&&T.roofs.at(g.x,g.z)!==null;
      const soaked=cave?e.cave.wet()||l.dive:map.wet(g.x,g.z)&&grounded()||l.rain>.32&&!under;
      const fire=!cave&&grounded()&&e.road.hearths.find(p=>!p.vent&&!p.doused&&dist(g,p)<1.58);
      const lamp=!cave&&grounded()&&lights.find(p=>dist(g,p)<1.42);
      if(soaked){
        q.wet=2.7;
        if(q.lit){q.lit=0;sound('splash');puff(g,'blue');}
        return;
      }
      q.wet=max(0,q.wet-dt*(fire?4:1));
      if(q.lit){
        q.lit=max(0,q.lit-dt);
        if(lamp&&!lamp.lit){lamp.lit=94;sound('chime');puff(lamp,'gold');}
        if(!cave)for(const p of e.road.hearths)if(p.doused&&dist(g,p)<1.55){
          p.doused=0;puff(p,'gold');sound('rustle');
        }
        if(!q.lit){f.carry=null;sound('rustle');}
      }else if(!q.wet&&(fire||lamp?.lit)){
        q.lit=kind.twig.fuel;sound('rustle');puff(g,'gold',4);
      }
    }
    function actions(list){
      if(f.tug)return true;
      fabric.actions(list);
      if(f.carry){
        if(!grounded())return true;
        if(f.carry.type==='apple'){
          list.push(cart);
          if(!l.batch&&items.pie.state==='home')list.push(oven);
        }
        if(f.carry.type==='twig')list.push(...e.cave.actions());
        return true;
      }
      if(g.holding||!grounded()||l.body.grip||l.body.brood||l.trails.pull)return false;
      for(const p of f.loose)if(!p.item&&!p.gone&&p.h<.47&&dist(p,g)<8)list.push(p);
      if(!f.spill&&!fabric.runner()&&dist(g,cloth)<7)list.push(cloth);
      if(dist(g,wood)<7&&!l.batch&&clock()>branchTime)list.push(wood);
      return false;
    }
    function deliver(p,count=1){
      if(p!==cart&&p!==oven)return false;
      if(p===oven){
        if(l.batch||items.pie.state!=='home')return false;
        l.high=0;l.place(items.pie,sites.oven);l.secret('chef');
      }else cart.restored=min(4,cart.restored+count);
      puff(p,'gold');sound('chime');l.social.help(p===cart?'Farmer':'Baker','windfall');
      send('save');return true;
    }
    function use(p){
      if(['unload','pie','soak','smother'].includes(p.frolic)){fabric.use(p);return;}
      if(p===cart||p===oven){
        if(f.carry?.type!=='apple')return;
        const fruit=f.carry;f.carry=null;g.peck=.28;
        if(!deliver(p))f.carry=fruit;
        return;
      }
      if(busy()||g.holding||!grounded())return;
      if(p===wood&&clock()>branchTime){hold(create('twig',wood));branchTime=clock()+6;}
      else if(p===cloth&&!f.spill){
        fabric.begin();f.tug=true;f.slack=dist(g,cloth);f.pull=0;g.peck=.36;sound('rustle');
      }else if(f.loose.includes(p)&&!p.gone)hold(p);
    }
    function call(){
      if(!f.awake&&dist(g,sites.spring)<6){
        const n=npcs[0];if(!n.focus&&dist(g,n)<5){attend(n,g,3.6);n.flinch=.44;}
      }
      f.awake=true;
      if(grounded()&&dist(g,cart)<4.9)spillFruit();
    }
    function tick(dt){
      f.flick=max(0,f.flick-dt*3.42);
      if(g.speed||g.honk||g.peck||clock()>5)f.awake=true;
      if(f.tug){
        const d=dist(g,cloth);
        f.pull=clamp((d-f.slack)/.83,0,1);
        g.yaw=T.angle(g,cloth);
        if(!grounded()||d>3.5)f.tug=false;
        else fabric.tension(dt);
        if(f.tug&&f.pull>=1){
          f.tug=false;f.spill=21;
          if(!fabric.clean){
            l.high=0;l.effects.crash=clock()+5;complete('crash');sound('clatter');emit(cloth,6);
            puff(cloth,'gold');attend(npcs[3],cloth,9);
          }
        }
      }else f.pull=max(0,f.pull-dt*4);
      f.spill=max(0,f.spill-dt);
      if(!fabric.clean&&f.spill>13&&f.spill<19){
        for(const n of npcs)if(dist(n,cloth)<1.65&&!(n.bees>clock())){
          n.bees=clock()+3;n.flinch=.81;puff(n,'gold',4);
        }
      }
      if(cart.age>0){
        cart.age+=dt;
        if(cart.age>31)cart.age=0;
      }else if(grounded()&&dist(g,cart)<8&&l.period!=='夜晚'){
        nearTime+=dt;if(nearTime>2.3)spillFruit();
      }else nearTime=0;
      for(const p of lights)p.lit=max(0,p.lit-dt);
      torch(dt);fabric.tick(dt);
      for(let i=f.loose.length-1;i>=0;i--){
        const q=f.loose[i];
        if(!q.gone)physics(q,dt);
        if(q.lit){
          q.lit=l.rain>.32?0:max(0,q.lit-dt);
          for(const p of lights)if(q.lit&&!p.lit&&dist(p,q)<.89&&q.h>.36){p.lit=94;sound('chime');puff(p,'gold');}
        }
        if(q.gone)f.loose.splice(i,1);
      }
    }
    function save(){
      const pack=({type,x,z,age,wet,lit,damp,fruit})=>({type,x,z,age,wet,lit,damp:damp||0,fruit:fruit||0});
      return {fabric:fabric.save(),cart:[cart.day,cart.age,cart.restored],spill:f.spill,lights:lights.map(p=>p.lit),
        loose:f.loose.filter(q=>!q.item&&!q.gone).slice(-24).map(pack),carry:f.carry&&pack(f.carry)};
    }
    function restore(data){
      f.awake=clock()>0;
      if(!data)return;
      const value=(a,m)=>Number.isFinite(a)?clamp(a,0,m):0;
      cart.day=Number.isInteger(data.cart?.[0])?data.cart[0]:-1;
      cart.age=value(data.cart?.[1],31);cart.restored=value(data.cart?.[2],4);
      f.spill=value(data.spill,21);
      fabric.restore(data.fabric);
      lights.forEach((p,i)=>p.lit=value(data.lights?.[i],94));
      function unpack(a){
        if(!Object.hasOwn(kind,a?.type)||!Number.isFinite(a.x)||!Number.isFinite(a.z)||hypot(a.x,a.z)>5000)return;
        const q=create(a.type,a);
        if(q.type==='linen'){q.damp=value(a.damp,1);q.fruit=Math.floor(value(a.fruit,3));}
        return Object.assign(q,{age:value(a.age,48),wet:value(a.wet,6),lit:value(a.lit,kind[a.type].fuel||0)});
      }
      if(Array.isArray(data.loose))data.loose.slice(-24).forEach(unpack);
      if(!g.holding&&!g.minnow&&unpack(data.carry))f.carry=f.loose.pop();
    }
    return Object.assign(f,{windfall(p){create('apple',p,.56,.52,.77,.53);},blocks,steer,actions,use,busy,toss,release,call,gust,snack,branch,snowfall,shake,torch,tick,save,restore});
  };
})(globalThis.Trail);
