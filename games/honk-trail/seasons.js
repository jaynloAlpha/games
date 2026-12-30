// Seasonal changes are deterministic on the village clock. Only nearby
// animals run a pursuit. Seeds, accumulated cold and discovered nests persist.
(function(T){
  'use strict';
  const {dist,clamp,smooth,pos}=T,W=T.wild,{sin,cos,min,max,abs,hypot}=Math;
  T.seasons=function({g,l,e,eco,map,clock,send,sites}){
    const a={cold:0,ice:0,mist:0,gale:0,rise:0,storm:0,shower:0,bloom:0,after:0,snow:0};
    const pet=k=>l.animals.find(v=>v.key===k),hare=pet('Rabbit'),squirrel=pet('Squirrel');
    const forest=pos(17.2,-14.55);
    const fox=a.fox={x:22.4,z:-11.4,home:pos(22.4,-11.4),mode:'patrol',yaw:-1,stride:0,speed:0,until:0};
    const cache=a.cache={x:20.54,z:-14.92,age:0,planted:false};
    const berries=a.berries={x:-15.69,z:21.07,ripe:0,visits:0};
    const drops=a.drops=[[-11.36,-6.13,'apple'],[14.94,-18.5,'twig'],[23.78,-15.2,'nut']].map(([x,z,id])=>({x,z,id,age:0}));
    const ice=a.pond=pos(W.ways[19].x,W.ways[19].z+6);
    const marsh=W.ways[6],basin=W.ways[7];
    const garden=a.hills=[];
    for(const p of [forest,marsh,W.ways[1],W.ways[15],W.ways[16],W.ways[21]]){
      const rand=W.random(p.x,p.z,1234);
      for(let j=0;j<80;j++){
        const x=p.x+rand()*22-11,z=p.z+rand()*19-10,y=T.land(x,z);
        if(T.wet(x,z)||map.blocked(x,z)||W.refuge(x,z,.3)&&W.edge(x,z)>6&&!W.passAt(x,z))continue;
        const slope=hypot(T.land(x+.5,z)-T.land(x-.5,z),T.land(x,z+.5)-T.land(x,z-.5));
        const low=([1,-1].reduce((d,s)=>d+T.land(x+s,z)+T.land(x,z+s),0)-4*y);
        if(slope>.11&&slope<.64||slope<.076&&low>.02){
          if(garden.filter(q=>dist(q,p)<14).length>=8)break;
          if(!garden.some(q=>hypot(q.x-x,q.z-z)<1.46))garden.push({x,z,y,cap:slope>.11,size:.7+rand()*.54});
        }
      }
    }
    const roost=a.roost={x:-14.04,z:20.38,twigs:0,sit:0,young:pos(-14.04,20.38)};
    const hen=l.animals.find(q=>q.key==='Bird');
    const nearby=(p,x,z,r)=>abs(x-p.x)<r&&abs(z-p.z)<r;
    const frozen=(x,z)=>a.ice>=.84&&nearby(ice,x,z,4)&&hypot((x-ice.x)/3.83,(z-ice.z)/2.57)<1;
    function level(x,z){
      if(l.encounters&&nearby(l.encounters.wharf,x,z,12))return l.encounters.level();
      if(nearby(basin,x,z,28))return -.27-4.65*smooth(0,1,l.stories.basin.drain);
      if(nearby(marsh,x,z,26))return -.27+a.rise*.39+(l.journeys?.level||0)*.42;
      if(nearby(ice,x,z,4.4)&&hypot((x-ice.x)/3.83,(z-ice.z)/2.57)<1.08)return W.ways[19].base-.14;
      return W.skyRoutes?.level(x,z)??W.trailPool(x,z);
    }
    function wet(x,z){
      if(l.encounters?.deck(x,z)!=null||l.legacy?.deck(x,z)!=null)return false;
      const y=level(x,z);
      return y===null?T.wet(x,z):!frozen(x,z)&&T.land(x,z)<y;
    }
    function floor(x,z){
      const deck=l.encounters?.deck(x,z)??l.legacy?.deck(x,z);if(deck!=null)return deck;
      const y=level(x,z);
      return y===null?T.floor(x,z):max(T.land(x,z),y+.005);
    }
    function footing(x,z){return l.encounters?.deck(x,z)??l.legacy?.deck(x,z)??(level(x,z)===null?W.footing(x,z):floor(x,z));}
    function track(p,target,v,dt){
      const dx=target.x-p.x,dz=target.z-p.z,d=hypot(dx,dz),k=min(d,v*dt)/max(.001,d);
      const x=p.x+dx*k,z=p.z+dz*k;
      if(d>.1)p.yaw=T.turn(p.yaw,T.angle(p,target),min(1,dt*8));
      p.speed=0;
      if(!map.blocked(x,z,true,.15)){
        p.x=x;p.z=z;p.stride+=k*d*6.8;p.speed=k*d/dt;
      }
    }
    function hunt(dt,t){
      if(dist(forest,g)>35)return;
      const f=fox,prey=dist(hare,f)<dist(squirrel,f)?hare:squirrel;
      const pack=l.animals.some(p=>p.key==='Duck'&&dist(p,f)<6)||l.body.broods.some(p=>p.chick&&dist(p.chick,f)<5);
      if((g.honk>.22||l.flap>.45||l.body.long>.1)&&dist(f,g)<(pack?10:5.8)&&map.sight(f,g)){
        if(f.mode!=='flee'){
          // Choose cover once, so the fox doesn't double back when it
          // crosses the scare radius.
          const yaw=T.angle(g,f);
          f.escape=map.near(pos(f.x+sin(yaw)*6.7,f.z+cos(yaw)*6.7),true,f)||f.home;
          f.plan=0;send('burst',f,'leaf',6);send('sound','rustle');
        }
        f.mode='flee';f.until=t+(pack?18:9);
      }
      if(t>=f.until){
        if(f.mode==='chase'){f.mode='rest';f.until=t+7;}
        else if(f.mode==='stalk'){f.mode='chase';f.until=t+3.8;}
        else if(dist(f,prey)<11&&l.rain<.67){f.mode='stalk';f.until=t+3.6;}
        else{f.mode='patrol';f.until=t+3.6;}
      }
      let goal=f.home,speed=1.36;
      if(f.mode==='stalk'||f.mode==='chase'){
        goal=prey;speed=f.mode==='stalk'?.63:3.72;
        if(f.mode==='chase'&&dist(f,prey)<4.7){
          prey.evade=t+3.24;prey.cover=prey===hare?pos(14.81,-13):sites.hollow;
          if(dist(f,prey)<1.06){f.mode='rest';f.until=t+5;speed=0;}
        }
      }else if(f.mode==='flee'){speed=4.26;goal=f.escape;}
      else if(f.mode==='rest')speed=0;
      if(!speed){f.speed=0;return;}
      if(t>(f.plan||0)){
        f.route=map.path(f,goal,true);f.plan=t+.45;
      }
      if(f.route?.length&&dist(f,f.route[0])<.19)f.route.shift();
      track(f,f.route?.[0]||goal,speed,dt);
    }
    function seed(){
      if(cache.planted)return;
      cache.planted=true;cache.age=0;send('save');
    }
    function birds(b,t,go,dt){
      if(b.evade>t)return go('escape',b.cover,3.4,0);
      if(b.key!=='Bird'||b.wary>t||l.active('plates')||l.period==='夜晚'||l.rain>.55)return;
      if(b!==hen&&berries.ripe>.67){
        if(dist(b,berries)<.59)berries.visits+=dt;
        return go('fruit',berries,1.7,.33);
      }
      if(b!==hen)return;
      if(roost.twigs<3){
        const goal=roost.carry?roost:pos(-15.11,19.37);
        if(dist(b,goal)<.48&&!(roost.wait>t)){
          roost.wait=t+1.12;
          if(roost.carry)roost.twigs++;
          roost.carry=!roost.carry;
        }
        return go('build',goal,1.39,0);
      }
      if(roost.sit<24)return go('incubate',roost,1.4,0);
      const target=sin(t*.2)>.1?berries:roost;
      return go('teach',target,1.16,.2);
    }
    function tick(dt){
      const t=clock(),v=t%175,c=l.clock;
      const high= W.climate(g.x,g.z,6),wood=W.climate(g.x,g.z,5);
      const pulse=(x,left,right,ramp=5)=>smooth(left,left+ramp,x)*(1-smooth(right-ramp,right,x));
      a.after=pulse(v,148,174,4);
      a.gale=pulse(v,89,115,6);a.storm=pulse(v,119,143,4)*(.5+.5*W.climate(g.x,g.z,2));
      a.mist=pulse(c,0,76,16)*max(wood,1-smooth(7,17,dist(forest,g)));
      a.shower=pulse(c,389,472,8)*max(W.climate(g.x,g.z,7),.43);
      a.bloom=max(a.after,pulse(c,72,146,13))*(1-l.rain);
      a.rise=clamp(a.rise+dt*(l.rain>.58?.05:-.026),0,1);
      a.cold=clamp(a.cold+dt*(high>.65?1:-.7),0,36);a.ice=smooth(3,24,a.cold);
      a.snow=clamp(a.snow+dt*(high>.55?.043:-.049),0,1);
      if(e.road.impact>.49&&e.road.tree&&high>.4){a.bare=e.road.tree;a.bareUntil=t+23;}
      if(a.bareUntil<t)a.bare=null;
      if(cache.planted)cache.age=min(98,cache.age+dt*(l.rain>.5?1.7:1));
      if(a.gale>.56&&a.gustDay!==Math.floor(t/175)){
        a.gustDay=Math.floor(t/175);
        for(const d of drops)d.age=.01;
        eco.event('tree',drops[2]);
      }
      for(const d of drops)if(d.age){
        d.age+=dt;
        if(d.age>=28)d.age=0;
      }
      berries.ripe=clamp(berries.ripe+dt*(l.rain>.3?.051:.019),0,1);
      if(berries.visits>1.72){berries.ripe=0;berries.visits=0;}
      if(roost.twigs>=3&&dist(hen,roost)<.53&&roost.sit<24)roost.sit=min(24,roost.sit+dt);
      if(roost.sit>=24){
        const p=roost.young,d=dist(hen,p);
        p.yaw=T.angle(p,hen);
        const step=min(max(0,d-.49),dt*1.44);
        if(d<4){p.x+=sin(p.yaw)*step;p.z+=cos(p.yaw)*step;}
      }
      hunt(dt,t);
    }
    function save(){
      return {cold:a.cold,rise:a.rise,snow:a.snow,seed:cache.planted?cache.age:null,fruit:berries.ripe,twigs:roost.twigs,sit:roost.sit};
    }
    function restore(q){
      if(!q)return;
      const num=(v,m)=>Number.isFinite(v)?clamp(v,0,m):0;
      a.cold=num(q.cold,36);a.ice=smooth(3,24,a.cold);a.rise=num(q.rise,1);a.snow=num(q.snow,1);
      if(Number.isFinite(q.seed)){cache.planted=true;cache.age=num(q.seed,98);}
      berries.ripe=num(q.fruit,1);roost.twigs=Math.floor(num(q.twigs,3));roost.sit=num(q.sit,24);
    }
    return Object.assign(a,{tick,birds,seed,save,restore,level,frozen,wet,floor,footing,hen});
  };
})(globalThis.Trail);
