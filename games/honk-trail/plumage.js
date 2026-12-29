// Feather loads, ground contact and gestures live on the simulation clock.
// All positions are in metres. Only the view interpolates joint rotations.
(function(T){
  'use strict';
  const {dist,pos,wet,clamp}=T,{min,max,abs,sin,cos,hypot}=Math;
  T.plumage=function({g,l,e,eco,map,items,npcs,sites,send,emit,pickup,clock}){
    const wet=(x,z)=>map.wet(x,z);
    const {angle}=T;
    const road=e.road,loads=Object.values(items),hands=new Map();
    const reachables=[...loads,sites.chime];
    const body={mud:0,water:0,pollen:0,shake:0,preen:0,reach:0,low:false,dead:false,
      pull:0,long:0,brake:0,wind:0,down:0,slide:0,grip:null,brood:null,echo:0};
    const pits=body.pits=[{x:-18.28,z:2.14,w:.89,d:.53},{x:-18.54,z:-14.98,w:1.18,d:.65}];
    const hatch=body.hatch={...pos(map.hatch.x,map.hatch.z),h:.61,range:1.55,id:'slat',word:'拉绳',label:'松动的围板',gesture:true};
    const broods=body.broods=[[-15.96,5.65],[-10.69,18.85],[T.wild.ways[6].x+2.07,T.wild.ways[6].z+2.6]]
      .map(([x,z],i)=>({x,z,i,id:'clutch'+i,label:['鸡窝','湖边的鸭窝','芦苇里的鸭窝'][i],
        gesture:true,h:.29,range:1.17,word:i===2?'扇叶':'孵蛋',covered:i===2,warm:0,hatched:false,guard:0}));
    const say=(p,c,n=9)=>send('burst',p,c,n),sound=k=>send('sound',k);
    const free=()=>!e.cave.active&&!e.flight&&e.roof.y===null&&!l.ride&&!e.explore.busy();
    const face=p=>cos(angle(g,p)-g.yaw);
    const bare=()=>free()&&!l.frolic?.busy()&&!g.minnow&&!g.holding&&!e.road.current?.carry;
    const clear=p=>map.sight(g,p);
    const coat=()=>body.mud>.05||body.pollen>.05||body.water>.16||road.snow>0||l.flour>0;
    function stretchTarget(){
      if(g.x< -28||g.x>29||g.z< -29||g.z>29||!bare()||body.grip||body.brood||e.road.current)return;
      let hit,best=Infinity;
      for(const q of reachables){
        if(q.model&&(!['home','placed','ground'].includes(q.state)||q.target==='pump'||l.inOven(q)))continue;
        const d=dist(g,q);
        if(d>2.44||d<.22||face(q)<.31||!clear(q))continue;
        const cost=d+.76*(1-face(q));
        if(cost<best){hit=q;best=cost;}
      }
      return hit;
    }
    function stretch(){
      const q=stretchTarget();
      body.reach=.69;body.high=!!q&&q.h>1.12;
      if(!q)return;
      g.yaw=angle(g,q);body.aim=q;
    }
    function tug(){
      if(body.grip){body.grip=null;body.pull=0;return;}
      body.grip=hatch;body.slack=max(.62,dist(g,hatch));g.yaw=angle(g,hatch);g.peck=.36;sound('pick');
    }
    function actions(list){
      if(!bare())return;
      if(!map.hatch.open&&dist(g,hatch)<12)list.push(hatch);
      for(const q of broods)if(!q.hatched&&dist(g,q)<11)list.push(q);
    }
    function use(q){
      if(!bare())return;
      if(q===hatch){tug();return;}
      if(q.hatched||wet(g.x,g.z))return;
      if(q.covered){g.yaw=angle(g,q);l.spread();return;}
      if(body.brood===q){body.brood=null;return;}
      body.brood=q;body.dead=false;body.down=0;g.yaw=angle(g,q);
      sound('rustle');say(q,'leaf',4);
    }
    function broodTick(dt){
      const q=body.brood;
      if(q&&(!bare()||g.speed>.25||g.route.length||dist(g,q)>1.27||l.flap>.46))body.brood=null;
      for(const a of broods){
        if(a.hatched){
          const chick=a.chick??={x:a.x,z:a.z,yaw:0};
          if(dist(a,g)>25)continue;
          const to=dist(a,g)<6&&free()&&!g.rush?(dist(a,g)<.72?pos(g.x+.93*cos(g.yaw),g.z-.93*sin(g.yaw)):g):a,d=dist(to,chick);
          chick.walk=d>(to===g?.91:.22);
          if(chick.walk){
            chick.yaw=T.turn(chick.yaw,angle(chick,to),min(1,dt*7));
            const x=chick.x+sin(chick.yaw)*dt*1.78,z=chick.z+cos(chick.yaw)*dt*1.78;
            if(!map.blocked(x,z)&&(a.i||!wet(x,z))){chick.x=x;chick.z=z;}
          }
          continue;
        }
        if(a.guard>0)a.guard=max(0,a.guard-dt);
        if(body.brood!==a){a.warm=max(0,a.warm-dt*.033);continue;}
        if(dist(g,a)>.12){
          const k=min(1,dt*6),x=g.x+(a.x-g.x)*k,z=g.z+(a.z-g.z)*k;
          if(!map.blocked(x,z)&&!wet(x,z)){g.x=x;g.z=z;}
        }
        if(dist(g,a)>.38)continue;
        if(!a.guard&&l.animals.some(p=>['Dog','Cat'].includes(p.key)&&dist(a,p)<2.3)){a.warm=max(0,a.warm-dt*.055);continue;}
        const old=a.warm;
        a.warm=min(1,old+dt/5.6);
        if(old<.46&&a.warm>=.46){sound('chirp');say(a,'flour',4);}
        if(a.warm===1){
          body.brood=null;a.hatched=true;a.word='';sound('chirp');say(a,'gold',13);
          l.social.help(a.i?'Fisher':'Farmer','nest');
          send('reward','hatch',3,{zone:a.i,at:a,priority:3});send('save');
        }
      }
    }
    function protect(){
      for(const a of broods)if(dist(g,a)<3.3&&free()){
        a.guard=7;
        for(const pet of l.animals)if(['Dog','Cat'].includes(pet.key)&&dist(a,pet)<5){
          pet.nipped=clock()+1.8;pet.fleeTo=pet.base;pet.plan=0;
        }
      }
    }
    function wash(){
      body.water=1;body.mud=body.pollen=0;
      l.flour=l.steps=road.snow=0;road.cool();
      if(g.holding)g.holding.wetUntil=clock()+18;
    }
    function shake(){
      if(!free()||wet(g.x,g.z)||body.water<.17||body.shake>0)return false;
      const radius=1.37+body.water*1.23;
      body.shake=.84;body.water=0;sound('splash');say(g,'blue',22);
      road.splash(radius);
      l.trails?.splash(radius);
      for(const b of eco.beds)if(dist(b,g)<radius&&map.sight(g,b)){
        if(b.water<.5||b.damage>.3)l.social.help(b.x<0?'Farmer':'Gardener','water',b);
        b.water=1;b.damage=max(0,b.damage-.36);say(b,'blue',5);
      }
      for(const p of loads)if(p===g.holding||dist(p,g)<radius&&p.state!=='carried'&&map.sight(g,p)){
        p.wetUntil=clock()+18;
      }
      for(const p of road.hearths)if(!p.vent&&p!==road.hearths[1]&&dist(g,p)<radius&&map.sight(g,p)){
        p.doused=12;road.heat=0;say(p,'flour',9);sound('hiss');
      }
      for(const n of [...npcs,...(e.towns.street?.neighbours||[]),...(e.towns.active?.people||[])]){
        if(dist(n,g)<radius&&map.sight(g,n))l.social.splash(n);
      }
      return true;
    }
    function groom(){
      if(!bare()||wet(g.x,g.z)||body.preen||body.grip||body.brood)return false;
      body.preen=1.28;body.dead=false;body.down=0;sound('rustle');
      return true;
    }
    function gust(){
      if(!free()||wet(g.x,g.z)||body.wind>0)return;
      body.wind=.6;protect();
      if(body.water>.16)shake();
      l.trails?.gust();l.frolic?.gust();
      const ahead=q=>dist(q,g)<3.6&&face(q)>.33&&map.sight(g,q);
      const snow=T.wild.climate(g.x,g.z,6)>.5;
      const front={x:g.x+1.32*sin(g.yaw),z:g.z+1.32*cos(g.yaw)};
      if(abs(T.wild.cover(g.x,g.z))<.35){road.wave=.86;road.center=pos(g.x,g.z);}
      say(front,snow?'flour':'leaf',11);
      for(const q of loads){
        if(q.weight!==1||q.state!=='ground'||!ahead(q))continue;
        q.push={x:sin(g.yaw)*4.9,z:cos(g.yaw)*4.9};
      }
      for(const q of eco.beds)if(ahead(q)&&q.open>.25){
        const coat=body.pollen;
        body.pollen=1;q.pollen=min(1,q.pollen+(coat?.43:.17));say(q,'gold',5);
      }
      if(snow){
        const cell=T.wild.cell(T.wild.ix(g.x),T.wild.iz(g.z));
        const tree=cell.trees.find(ahead);
        if(tree)road.tap(tree);
      }
      for(const q of broods)if(q.covered&&(dist(q,g)<.35||ahead(q))){q.covered=false;q.word='孵蛋';say(q,'leaf',13);send('save');}
    }
    function bump(){
      if(!free()||body.bash>clock())return;
      for(const p of [sites.football,sites.bale])if(dist(p,g)<1.08&&face(p)>.15){
        l.action(p);body.bash=clock()+1.2;return;
      }
      for(const n of [...npcs,...(e.towns.street?.neighbours||[])]){
        if(dist(n,g)>1.08||face(n)<.37||!map.sight(g,n)||(n.routine?n.flinch>0:n.react>.7))continue;
        if(n.routine)n.flinch=.48;
        n.react=1.46;n.nipped=clock()+.44;body.bash=clock()+1.65;
        g.startled=clock()+.31;body.brake=.38;l.social.offend(n,'bump');sound('knock');say(n,'flour',5);return;
      }
      for(const p of loads)if(p.state==='ground'&&dist(g,p)<.96&&face(p)>.12){
        p.push={x:sin(g.yaw)*6/p.weight,z:cos(g.yaw)*6/p.weight};body.bash=clock()+.4;sound('drop');return;
      }
    }
    function pushTick(dt){
      for(const p of loads){
        const v=p.push;if(!v)continue;
        const x=p.x+v.x*dt,z=p.z+v.z*dt;
        if(p.state!=='ground'||map.blocked(x,z)||hypot(v.x,v.z)<.14){p.push=null;continue;}
        p.x=x;p.z=z;
        if(wet(x,z)){p.push=null;l.away(p);say(p,'blue',4);continue;}
        v.x*=Math.exp(-3.21*dt);v.z*=Math.exp(-3.21*dt);
      }
    }
    function longCall(){
      body.long=.91;
      if(g.quiet&&!e.road.current&&e.fauna.imitate()){body.echo=.78;return;}
      sound('longHonk');emit(g,15);protect();l.journeys.call(true);l.stories.call(true);l.home.call(true);l.trails.call(true);
      if(e.towns.friend){e.towns.friend.hello=3;e.towns.friend.reply=.73;}
      const p=T.wild.passAt(g.x,g.z);
      if(p&&[1,7,10,11,12,17,19].includes(p.i*3+p.j)||T.wild.climate(g.x,g.z,4)>.58||dist(g,sites.clock)<5){
        body.echo=.78;
      }
      l.social.hear();
    }
    function chirp(){
      protect();l.trails.call(false);
      if(body.lastCall!=null&&clock()-body.lastCall>.6&&clock()-body.lastCall<1.52){
        const dog=l.animals.find(a=>a.key==='Dog'&&dist(a,g)<10&&!(a.wary>clock()));
        if(dog)dog.answer=clock()+4.7;
        if(e.towns.friend)e.towns.friend.hello=2.6;
      }
      body.lastCall=clock();
    }
    function press(key){
      if(!hands.has(key))hands.set(key,{t:0,used:false});
    }
    function release(key){
      const h=hands.get(key);hands.delete(key);
      if(key==='quiet'){e.air.hold=false;body.low=body.dead=false;body.down=body.slide=0;}
      return h&&!h.used;
    }
    function cancel(){
      hands.clear();body.prepare=0;e.air.hold=false;body.low=body.dead=false;body.down=body.slide=body.pull=0;
      body.grip=body.aim=body.brood=null;
    }

    let skidX=0,skidZ=0;
    function glide(dt,input){
      // A muddy sprint carries momentum through a sharp turn. The regular
      // collision solver still owns every centimetre, including the slide.
      body.skid=max(0,(body.skid||0)-dt*4.8);
      if(input&&body.mud>.69&&free()&&!body.low&&!g.quiet&&!wet(g.x,g.z)){
        const speed=body.speed||0,len=max(.01,hypot(input.x,input.z));
        if(!body.skid&&speed>5&&g.rush&&(input.x*sin(g.yaw)+input.z*cos(g.yaw))/len<.48){
          skidX=sin(g.yaw);skidZ=cos(g.yaw);body.skid=1;sound('splash');say(g,'leaf',3);
        }
        if(body.skid){
          const f=body.skid*.81;
          return {x:f*skidX+(1-f)*input.x/len,z:f*skidZ+(1-f)*input.z/len,speed:4.13-.86*f};
        }
      }else body.skid=0;
      if(!body.low||!input||!free()||wet(g.x,g.z)){body.slide=0;return;}
      const {x,z}=g,fx=map.floor(x-.5,z)-map.floor(x+.5,z),fz=map.floor(x,z-.5)-map.floor(x,z+.5);
      const grade=hypot(fx,fz),down=(fx*input.x+fz*input.z)/max(.001,grade);
      body.slide=clamp(body.slide+dt*(grade>.06&&down>.2?min(6,grade*26)*down:-6),0,4.4);
      if(body.slide>.02)return {x:input.x+fx*3,z:input.z+fz*3,speed:1.28+body.slide};
    }
    function under(x,z){
      return (body.low||abs(g.z-hatch.z)<.41&&abs(g.x-hatch.x)<.61)&&abs(x-hatch.x)<.61&&abs(z-hatch.z)<.56;
    }
    function tick(dt){
      const freeNow=free(),land=freeNow&&!wet(g.x,g.z);
      body.prepare=0;
      for(const [key,h] of hands){
        h.t+=dt;
        if(h.used)continue;
        if(key==='use'||key==='honk')body.prepare=max(body.prepare,min(1,h.t/(key==='use'?.29:.46)));
        if(key==='use'&&h.t>.29){h.used=true;stretch();}
        if(key==='quiet'&&h.t>.27){h.used=true;e.air.hold=e.flight;body.low=land;}
        if(key==='honk'&&h.t>.46){h.used=true;if(freeNow)longCall();}
      }
      if(!land){body.low=false;body.grip=body.brood=null;body.pull=0;}
      // Stay folded until the tail clears the slat, even on an early release.
      body.tucked=land&&!map.hatch.open&&abs(g.z-hatch.z)<.42&&abs(g.x-hatch.x)<.62;
      body.down=body.low&&!body.tucked&&g.speed<.15&&!body.preen&&!body.brood&&!g.honk&&!l.flap&&!body.grip&&!g.holding&&!g.minnow?body.down+dt:0;
      body.dead=body.down>1.18;
      for(const k of ['wind','long','preen','reach','shake','brake','echo'])body[k]=max(0,body[k]-dt);
      if(body.echo>0&&body.echo<=dt){body.echo=0;sound('echoGoose');l.secret('echo');}
      if(body.preen<=.63&&body.preen+dt>.63){
        body.mud=body.pollen=body.water=l.flour=l.steps=road.snow=0;say(g,'flour',7);
      }
      if(body.aim&&body.reach<.41){
        const q=body.aim;body.aim=null;
        if(bare()&&dist(g,q)<2.53&&clear(q)){
          if(q===sites.chime)l.action(q);else pickup(q,true);
        }
      }
      if(body.grip){
        if(!bare()||dist(g,hatch)>3.7){tug();return;}
        g.yaw=angle(g,hatch);
        body.pull=clamp((dist(g,hatch)-body.slack)/1.25,0,1);
        if(body.pull===1){
          map.hatch.open=true;tug();sound('clatter');say(hatch,'leaf');send('save');
        }
      }
      if(land){
        body.water=clamp(body.water+dt*(l.rain>.55?.13:-.026),0,1);
        if(l.rain>.55){body.mud=max(0,body.mud-dt*.14);l.flour=max(0,l.flour-dt*.64);if(road.drip)road.cool();}
        if(pits.some(p=>((g.x-p.x)/p.w)**2+((g.z-p.z)/p.d)**2<1)){
          if(body.mud<.3){sound('splash');say(g,'leaf',5);}
          body.mud=1;
        }else body.mud=max(0,body.mud-g.speed*dt*.024);
        if(g.rush&&g.speed>4.6&&!body.low)bump();
        if(body.speed>4.9&&(g.speed<1.3||!g.rush&&l.frolic?.braking)){
          body.brake=.38;sound('rustle');say(g,'leaf',4);
        }
      }else if(freeNow)wash();
      else if(e.flight){
        if(e.air.skim&&map.wet(g.x,g.z))wash();
        else body.water=clamp(body.water+dt*(l.rain>.55?.13:-.078),0,1);
      }
      body.speed=g.speed;
      pushTick(dt);broodTick(dt);
    }
    function save(){
      return {open:map.hatch.open,mud:body.mud,water:body.water,pollen:body.pollen,cleared:!broods[2].covered,nests:broods.map(a=>a.warm)};
    }
    function restore(data){
      if(!data)return;
      map.hatch.open=data.open===true;
      for(const k of ['mud','water','pollen'])if(Number.isFinite(data[k]))body[k]=clamp(data[k],0,1);
      for(const a of broods){
        const value=data.nests?.[a.i];
        if(Number.isFinite(value)){a.warm=clamp(value,0,1);a.hatched=a.warm===1;}
        if(a.i===2&&(data.cleared||a.warm)){a.covered=false;a.word='孵蛋';}
      }
    }
    return Object.assign(body,{soak:wash,tick,actions,use,press,release,cancel,stretchTarget,stretch,coat,chirp,shakeOff:shake,groom,gust,glide,under,save,restore});
  };
})(globalThis.Trail);
