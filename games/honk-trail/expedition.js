// World progress is independent of the seven village journal pages.
(function(T){
  'use strict';
  const {sin,cos,hypot,abs,max,min,PI}=Math,{dist,pos,clamp}=T,W=T.wild;
  // These are repeatable interactions with the scenery. Their moving parts
  // belong to this game, never to the shared terrain or the quest log.
  function outings(g,l,e,send){
    const a={cartX:-2.46,race:0,brake:false,gate:0,sluice:0,swing:0,hoist:0,
      caught:false,focus:0,stars:0,climb:null,slip:{x:0,z:0}};
    const point=(n,x,z,word,h=.69)=>({x:W.ways[n].x+x,z:W.ways[n].z+z,
      id:'scenery'+n+'_'+x,outing:n,word,label:word,range:1.69,h});
    const cart=point(5,-2.46,-2,'推车'),brake=point(5,7.4,-2,'刹车');
    const crane=point(13,-3,-3,'下斗',1.16);
    const ladders=[-6,6].map(x=>point(16,x,-2.08,'攀梯',1.5));
    const gust=point(10,0,-5,'乘风'),roots=point(1,0,-5,'穿林');
    const bell=point(7,0,-7,'鸣钟',2.36);
    const sound=k=>send('sound',k),burst=(p,c,n=9)=>send('burst',p,c,n);
    function actions(list){
      if(e.flight||e.roof.y!==null||g.minnow||l.ride)return;
      const p=W.passAt(g.x,g.z);
      if(!p||dist(p,g)>21)return;
      switch(p){
        case W.ways[1]:list.push(roots);break;
        case W.ways[5]:
          if(!a.race)list.push(cart);
          else if(a.race<2.65&&!a.brake)list.push(brake);
          break;
        case W.ways[7]:if(!a.sluice&&!l.stories.basin.method)list.push(bell);break;
        case W.ways[10]:list.push(gust);break;
        case W.ways[13]:if(!a.hoist)list.push(crane);break;
        case W.ways[16]:list.push(...ladders);break;
      }
    }
    function lift(){
      if(dist(g,roots)>2.08&&dist(g,gust)>3.3)return;
      e.surge=max(e.surge,4.2);e.wind=max(e.wind,13);
      burst(g,'leaf',17);sound('rustle');
    }
    function ring(){
      if(dist(g,bell)>7.5)return false;
      e.resonance=1.7;a.sluice=6;
      sound('chime');burst(g,'blue',5);return true;
    }
    function use(q){
      if(e.flight||g.holding||g.minnow||e.roof.on||dist(g,q)>q.range+.18)return;
      if(q===bell){ring();return;}
      if(q===roots||q===gust){e.skill(false);return;}
      if(q===cart&&!a.race){
        a.race=.001;a.brake=false;g.peck=.34;sound('clatter');
      }else if(q===brake&&a.race>0&&a.race<2.65&&!a.brake){
        a.brake=a.race/2.65;g.peck=.31;sound('knock');
      }else if(q===crane&&!a.hoist){
        // Stop the swinging grab over the ore wagon before lowering it.
        a.hoist=.001;a.caught=abs(a.swing+1.75)<.84;g.peck=.38;sound('knock');
      }else if(ladders.includes(q)){
        a.climb={x:q.x,z:q.z-.46,t:0,from:pos(g.x,g.z)};
        l.flap=.76;sound('wings');
      }
    }
    function gateBlocks(x,z){
      if(l.stories.basin.method||e.flight||l.dive||a.gate>.7||abs(x-bell.x)>2.61)return false;
      // A closing grille must never pin a swimmer inside the gate.
      const v=z-bell.z+1.17;
      return abs(v)<.36&&abs(v)<abs(g.z-bell.z+1.17);
    }
    function slide(dt,input){
      const p=W.ways[19],v=a.slip;
      if(e.flight||l.home.grip||g.quiet||g.route.length||!l.nature.frozen(g.x,g.z)&&(abs(g.x-p.x)>2.34||abs(g.z-p.z+7)>8.2)){
        v.x=v.z=0;return null;
      }
      const f=1-Math.exp(-dt*(input?3.2:1.23));
      v.x+=((input?.x||0)-v.x)*f;v.z+=((input?.z||0)-v.z)*f;
      return hypot(v.x,v.z)>.045?v:null;
    }
    let crossed=false,soaked=false,phase=0;
    function tick(dt,time){
      const p=W.passAt(g.x,g.z);
      if(a.climb){
        const c=a.climb;
        if(e.flight||p!==W.ways[16]||g.speed>.1||g.route.length){a.climb=null;}
        else{
          c.t=min(1,c.t+dt/1.24);
          const k=T.smooth(0,.33,c.t);
          g.x=c.from.x+(c.x-c.from.x)*k;g.z=c.from.z+(c.z-c.from.z)*k;g.yaw=PI;
          e.roof.y=p.base+4.55*T.smooth(.14,1,c.t);g.stride+=dt*15;l.flap=.46;
          if(c.t===1){a.climb=null;e.roof.restore(c.x,c.z);sound('knock');}
          return true;
        }
      }
      if(a.race){
        if(p!==W.ways[5]){a.race=0;a.brake=false;a.cartX=-2.46;}
        else{
          const old=a.race;
          a.race+=dt;
          const t=min(1,a.race/2.65);
          // Match both position and speed on the frame the lever is pulled.
          const stop=a.brake?(t-a.brake)/(1-a.brake):0;
          const run=t*t+2*(1-a.brake)*stop*stop*(1-stop);
          a.cartX=-2.46+8.53*run*(1-T.smooth(4.4,9,a.race));
          if(old<2.65&&a.race>=2.65){
            sound(a.brake?'chime':'clatter');burst(brake,a.brake?'gold':'flour');
            if(a.brake)e.wind=max(e.wind,36);
          }
          if(a.race>=9){a.race=0;a.brake=false;}
        }
      }
      if(p===W.ways[7]){
        a.sluice=max(0,a.sluice-dt);
        const open=l.stories.basin.method||a.sluice>0||a.gate>.7&&abs(g.x-bell.x)<2.63&&abs(g.z-bell.z+1.17)<.43;
        a.gate=clamp(a.gate+dt*(open?1.12:-.69),0,1);
        if(g.z>bell.z+.8)crossed=false;
        if(!crossed&&!e.flight&&l.nature.wet(g.x,g.z)&&abs(g.x-bell.x)<2.45&&
           g.z<bell.z-1.58&&g.z>bell.z-2.82&&(l.dive||a.gate>.7)){
          crossed=true;g.full=max(g.full||0,time+18);burst(g,'blue',13);sound('bubble');
        }
      }else{a.gate=a.sluice=0;crossed=false;}
      if(p===W.ways[13]){
        if(!a.hoist){phase+=dt*.8;a.swing=1.97*sin(phase);}
        else{
          const old=a.hoist;a.hoist+=dt;
          if(old<1.2&&a.hoist>=1.2)sound('clatter');
          if(old<2.8&&a.hoist>=2.8&&a.caught){
            sound('chime');burst(crane,'gold');e.wind=max(e.wind,36);l.legacy.hoist();
          }
          if(a.hoist>6.1){a.hoist=0;a.caught=false;}
        }
      }else{a.hoist=0;a.caught=false;}
      const spring=p===W.ways[18]&&!e.flight&&l.nature.wet(g.x,g.z)&&hypot(g.x-p.x-1,g.z-p.z+8)<6;
      if(spring&&!soaked){burst(g,'blue');sound('bubble');g.full=max(g.full||0,time+30);}
      soaked=spring;
      const watching=p===W.ways[22]&&!e.flight&&abs(g.x-p.x)<1.96&&abs(g.z-p.z+4)<1.55&&g.speed<.1;
      const before=a.focus;
      a.focus=clamp(a.focus+dt*(watching?.43:-.67),0,1);
      if(before<1&&a.focus===1&&a.stars<=0){
        a.stars=12;sound('chime');burst(g,'pink',12);e.wind=max(e.wind,36);
      }
      a.stars=max(0,a.stars-dt);
      return false;
    }
    return Object.assign(a,{tick,actions,use,lift,ring,gateBlocks,slide});
  }
  T.expedition=function(g,l,map,send,go,oven){
    const lit=new Set(),plumes=new Set(),visited=new Set();
    const e={age:0,lit,plumes,visited,flight:false,wind:0,pin:null,region:-1,
      detour:null,returnTo:null,near:[],floats:[],tracks:[],inside:false,rings:[],streak:0,surge:0,chains:0};
    const air=e.air={reserve:0,draft:0,boost:0,hold:false,orbit:false,bank:0,low:0,lift:0,height:4.32,skim:false,back:false};
    let missed=null,expires=0,linger=0,heading=0;
    // Hold quiet to circle without dropping the route. Steering breaks the
    // circle immediately and gives fine control just above the surface.
    air.steer=function(dt,manual){
      const circle=e.flight&&air.hold&&!manual;
      if(circle&&!air.orbit)heading=g.yaw;
      air.orbit=circle;
      const low=e.flight&&!circle&&(g.quiet||air.hold||g.rush);
      air.bank+=((circle?1:0)-air.bank)*(1-Math.exp(-dt*4));
      air.low+=((low?1:0)-air.low)*(1-Math.exp(-dt*5));
      if(!circle)return;
      heading+=dt*1.32;
      return {x:sin(heading),z:cos(heading)};
    };
    function altitude(dt){
      air.skim=false;
      if(!e.flight){air.reserve=air.draft=air.boost=air.lift=air.pitch=0;air.prior=air.diveTop=null;air.height=4.32;return;}
      const {x,z,yaw}=g;
      const rise=map.floor(x+sin(yaw)*4,z+cos(yaw)*4)-map.floor(x,z);
      const thermal=road.hearths.some(p=>!p.doused&&dist(g,p)<4.5);
      // Descending stores a short pull-up. Sustained fast, level flight cannot charge it.
      const diving=g.rush&&!air.orbit&&!air.hold;
      const y=roof.y??map.floor(x,z)+4.32;
      const drop=clamp((air.prior??y)-y,0,dt*11);
      air.prior=y;
      if(diving){
        // Do not bank every downward half of an oscillation at a ledge.
        // Keep the best single descent, ignoring small clearance adjustments.
        if(roof.y!=null){
          air.diveTop=max(air.diveTop??y,y);
          air.reserve=max(air.reserve,T.smooth(.45,1.39,air.diveTop-y));
        }
      }else{
        air.diveTop=null;
        if(air.reserve){air.boost=air.reserve;air.reserve=0;}
      }
      air.pitch=air.pitch||0;
      air.pitch+=((diving?min(.36,drop/max(dt,.0001)*.04):-air.boost*.26)-air.pitch)*(1-Math.exp(-dt*8));
      air.boost=max(0,(air.boost||0)-dt*.63);
      const aligned=e.aerial?.follow||fauna.flock.some(b=>b.cruise&&b.visibility>.52&&dist(g,b)<6&&cos(b.yaw-yaw)>.88);
      air.draft=(air.draft||0)+((aligned?1:0)-(air.draft||0))*(1-Math.exp(-dt*2.6));
      const mist=(1-T.smooth(5,21,dist(g,W.relics[0])))*(2.8+.6*sin(e.age*2));
      const up=max(e.aerial?.gust(x,z)||0,thermal?3.8:0,mist,clamp((rise-.45)*1.8,0,4),air.boost*3.51,air.draft*1.19);
      air.lift+=(up-air.lift)*(1-Math.exp(-dt*(up>air.lift?7:1.65)));
      air.height=.2+(4.12+air.lift-.53*l.rain)*(1-air.low);
    }
    function offer(dt){
      air.back=false;
      if(!e.flight||!e.pin||g.holding||e.returnTo||dist(g,e.pin)<28){missed=e.detour=null;return;}
      // A closer neighbour must not steal a tap just as the player reacts.
      linger=max(0,linger-dt);
      if(missed&&linger>0&&e.detour!==missed){
        air.back=dist(g,missed)>(missed.pass?49:missed.trailStop?24:29);
        e.detour=missed;expires-=dt;return;
      }
      if(e.detour){
        if(e.detour!==missed)linger=3.4;
        missed=e.detour;expires=5;
      }else if(missed&&(expires-=dt)>0&&!lit.has(missed.id)){
        air.back=true;e.detour=missed;
      }else missed=null;
    }
    const roof=e.roof=T.roofs.create(g,e,map,send);
    const outing=e.outing=outings(g,l,e,send);
    const cave=e.cave=T.caves(g,l,e,send);
    const towns=e.towns=T.districts(g,l,e,send,go);
    const road=e.road=T.roads(g,l,e,send,reward,oven);
    const explore=e.explore=T.explore(g,l,e,send,go);
    const fauna=e.fauna=T.wildlife.create(g,l,e,send);
    const routeSite=p=>!p.scenery&&p.kind!=='spring';
    const has=i=>lit.has(W.summits[i].id);
    const crown=p=>p.kind==='summit',post=p=>p.kind==='lamp'||crown(p);
    function next(x,z,r=180,skip=null){
      let winner,best=Infinity;
      W.visit(x,z,r,p=>{
        if(!routeSite(p)||p===skip||p===W.home||lit.has(p.id))return;
        const d=hypot(p.x-x,p.z-z),cost=d*(post(p)?.77:1);
        if(cost<best){best=cost;winner=p;}
      });
      return winner;
    }
    function trial(p){return W.index.get('field-trial'+p.i);}
    function notify(text){send('field',text);}
    // Wind gates sit slightly off a long flight line. Honking near the
    // first one calls the flock and banks through the trio, then rejoins it.
    let course=null,taught=false;
    function clearCourse(){course=null;e.rings=[];e.streak=0;}
    function courseTo(p){
      clearCourse();
      if(!e.flight||dist(p,g)<160)return;
      const yaw=T.angle(g,p),u=sin(yaw),v=cos(yaw);
      course={x:g.x,z:g.z,u,v,p,next:67};
    }
    function currents(call=false){
      if(!course||!e.flight)return false;
      const {x,z,u,v,p,next}=course;
      const travel=(g.x-x)*u+(g.z-z)*v;
      if(!e.rings.length&&travel>next-74&&dist(p,g)>136){
        const sign=sin(next+x+z)>0?1:-1;
        for(let i=0;i<3;i++){
          const side=[6.1,10.4,6.4][i]*sign,d=next+24*i;
          const ring={x:x+d*u+side*v,z:z+d*v-side*u,yaw:Math.atan2(u,v),n:i};
          if(W.inside(ring.x,ring.z))e.rings.push(ring);
        }
        course.next+=380+min(4,e.chains)*64;course.banked=false;e.streak=0;
      }
      const ring=e.rings[0];if(!ring)return false;
      const d=dist(g,ring);
      if(!taught&&d<55){
        taught=true;notify('燕群旁嘎一声 · 随风加速');
      }
      if(call&&d<60&&!course.banked){
        course.banked=true;g.route=[...e.rings,pos(p.x,p.z)];
        send('sound','chirp');return true;
      }
      if(d<2.41){
        e.rings.shift();e.streak++;send('burst', {...ring,h:4.91},'leaf',10);
        send('reward','ring',e.streak===3?(e.chains?2:3):1,{step:e.streak});
        if(e.streak===3){
          e.surge=has(1)?9.2:6.2;e.chains++;e.wind=max(e.wind,14);
          if(e.chains===1)notify('跟上三阵风 · 疾风加速');
          send('save');
        }
      }else if((g.x-ring.x)*u+(g.z-ring.z)*v>4){e.rings.shift();e.streak=0;}
      return false;
    }
    function land(){
      if(!e.flight)return;
      e.flight=false;e.detour=null;clearCourse();
      missed=null;air.orbit=air.hold=air.skim=air.back=false;air.low=0;
      if(!roof.land()&&!roof.under&&map.blocked(g.x,g.z))Object.assign(g,map.near(g,false)||pos(6.7,4.93));
      if(g.route.length)g.route=[];
    }
    function refresh(){
      e.near=W.nearby(g.x,g.z,104);
      e.floats=[];
      for(let i=W.ix(g.x)-2;i<=W.ix(g.x)+2;i++)for(let j=W.iz(g.z)-2;j<=W.iz(g.z)+2;j++){
        for(const p of W.cell(i,j).feathers)if(!plumes.has(p.id))e.floats.push(p);
      }
      refX=g.x;refZ=g.z;
    }
    let refX,refZ,age=0,lastTrack=0,wet=map.wet(g.x,g.z),lastSplash=-10,zoneTime=0;
    let arrival=null;
    function prepare(p){
      if(e.aerial?.ride||e.aerial?.follow)e.aerial.detach();
      arrival=null;missed=e.detour=null;air.back=false;
      if(e.pin&&p!==e.pin)e.pin=null;
      if(roof.on&&dist(g,p)>6){
        const site=W.front.at(g.x,g.z,88);
        const deck=site&&roof.support(p.x,p.z,roof.y);
        if(!site||!W.heritage.connects(site,g,p,roof.y)&&(deck===null||Math.abs(deck-roof.y)>1.4))e.flight=true;
      }
      if(dist(g,p)>(p.relic?122:72)&&(W.edge(g.x,g.z)>0||W.edge(p.x,p.z)>0))e.flight=true;
      courseTo(p);
    }
    function divert(p){
      if(!p||!e.flight||!e.pin||!p.field||p.scenery||e.pin===p)return false;
      const resume=e.returnTo||(arrival?.id.startsWith('field-trial')?W.summits[arrival.i]:e.pin);
      aim(p);e.returnTo=resume;
      return true;
    }
    function aim(p){
      if(!p||l.ride)return;
      if(p.scenery){go(pos(p.x,p.z));return;}
      // Approaching a locked beacon ends at the trial. Leave its solution
      // to the player, even when the whole flight was automatic.
      if(post(p)||p.haven||p.stop||p.pass)e.returnTo=null;
      if(p.cave){
        e.pin=p;e.flight=true;e.still=0;go(p,false);arrival=p;return;
      }
      if(p.trailStop||p.relic||p.kind==='riddle'||p.haven||p.stop){e.pin=p;go(p,false);arrival=p;return;}
      if(crown(p)&&!lit.has(trial(p).id)){
        const q=trial(p);e.pin=q;
        go(q,false);arrival=q;
      }else{
        e.pin=p;go(p,!!p.field);
      }
    }
    function jump(p){
      const roost=p&&e.aerial?.flown.has(p.i)&&W.skyRoutes.regions[p.i]?.end===p;
      if(l.ride||!p||(!roost&&p!==W.home&&(!(post(p)||p.haven||p.stop||p.pass)||!lit.has(p.id))))return false;
      if(e.aerial?.ride||e.aerial?.follow)e.aerial.detach();
      land();roof.reset();e.pin=null;e.returnTo=null;
      const q=p===W.home?pos(6.7,4.93):pos(p.x,p.z+(roost?0:1.38));
      Object.assign(g,q,{speed:0,route:[],yaw:PI});
      go(q);g.route=[];l.dive=0;l.flap=.65;
      refresh();send('sound','chime');send('save');return true;
    }
    function reward(p,puzzleIndex){
      if(lit.has(p.id)){notify(p.label+' · 再次解开');return;}
      lit.add(p.id);e.pin=null;e.recent=p.kind;
      e.wind=max(e.wind,(post(p)?42:24)+(has(3)?10:0));
      const all=crown(p)&&W.summits.every(q=>lit.has(q.id));
      const puzzle=Number.isInteger(puzzleIndex);
      const lastRoad=puzzle&&W.riddles.every(q=>lit.has(q.id));
      const level=all||lastRoad?5:crown(p)?4:puzzle?3:2;
      send('reward',crown(p)?'summit':puzzle?'road':post(p)?'lamp':'stop',level,
        {at:p,zone:puzzle?puzzleIndex:p.i,full:!!(all||lastRoad),priority:4});
      send('burst',p,'gold',puzzle?12:8);
      let label=p.label+' · 顺风';
      if(p.pass)label=p.label+' · 已记下落脚处';
      if(p.stop)label=p.label+' · 已可从街区地图飞回';
      if(crown(p))label=W.regions[p.i].gift+' · '+W.regions[p.i].benefit;
      else if(post(p))label=p.label+' · 已可从地图飞回';
      if(W.summits.every(q=>lit.has(q.id))&&crown(p))label='八方灯火 · 永久顺风';
      if(p.id.startsWith('field-trial')){e.pin=W.summits[p.i];label='灯芯亮了 · 前往'+e.pin.label;}
      if(e.returnTo&&!e.pin){
        e.pin=e.returnTo;e.returnTo=null;
        label+=' · 打开地图续程';
      }
      notify(label);send('save');
    }
    let localStop=null;
    function visitStop(p,action){
      if(lit.has(p.id))return;
      const ok=p.task===action||p.task==='quiet'&&g.quiet||p.task==='still'&&e.still>.97||
        p.task==='run'&&g.rush&&g.speed>=4.86;
      if(!ok){
        if(localStop!==p||action==='use')notify(p.label+' · '+p.cue);
        localStop=p;return;
      }
      if(action==='wing')l.flap=1.16;
      send('sound',['wings','knock','splash','baa','clatter','chirp','rustle','petal2'][p.i]);
      send('burst',p,p.i===2?'blue':p.i===7?'pink':'gold',13);
      l.neighbours?.assist(p);
      reward(p);
    }
    function act(p){
      if(p.pass){
        if(e.flight){aim(p);return;}
        if(!lit.has(p.id))reward(p);
        explore.panorama=explore.panorama?0:6.4;
        if(explore.panorama)send('sound','chime');
        return;
      }
      if(p.haven||p.kind==='riddle'){aim(p);return;}
      if(p.kind==='launch'){
        e.flight=true;l.flap=1;
        const dest=W.index.get('field-near0');
        notify('东坡驿 · 借风出村，按方向键可转向');
        if(lit.has(dest.id))go(pos(dest.x-1.45,dest.z));else aim(dest);
        send('sound','wings');return;
      }
      if(crown(p)&&!lit.has(trial(p).id)){
        land();
        notify('先唤醒山脚的 '+trial(p).label);
        aim(trial(p));return;
      }
      land();arrival=null;e.pin=null;
      if(post(p)&&lit.has(p.id)){send('atlas');return;}
      if(p.stop){visitStop(p,'use');return;}
      if(p.kind==='spring'){
        const q=next(p.x,p.z,200,p);
        if(q){e.flight=true;aim(q);}
        return;
      }
      if(!post(p))return;
      const first=!lit.has(p.id);
      reward(p);
      if(first&&post(p))send('burst',p,'leaf');
    }
    function actions(list){
      if(refX===undefined||hypot(g.x-refX,g.z-refZ)>18)refresh();
      road.actions(list);explore.actions(list);
      outing.actions(list);
      if(towns.active)list.push(...towns.active.targets);
      for(const p of e.near){
        if(p.scenery||road.current?.p===p)continue;
        if(p.pass&&(e.flight||e.pin&&e.pin!==p||dist(g,p)>p.range))continue;
        if(p.haven&&(g.holding||towns.active?.p===p))continue;
        if(dist(g,p)>30||lit.has(p.id)&&!post(p)&&!p.pass&&p.kind!=='spring')continue;
        list.push(p);
      }
    }
    function skill(call){
      if(l.journeys?.voyage||!call&&l.journeys?.fan())return;
      if(l.ride)return;
      if(roof.lift)return;
      if(roof.on){
        if(!call){e.flight=true;e.still=0;l.flap=1;send('sound','wings');}
        return;
      }
      if(towns.active&&call)towns.active.call=true;
      if(call&&currents(true))return;
      if(e.flight&&call)return;
      if(e.flight&&!call){l.stories.landing();const pin=e.pin;go(pos(g.x,g.z));land();e.pin=pin;return;}
      if(road.skill(call)||explore.skill(call))return;
      if(call&&outing.ring())return;
      for(const p of e.near){
        if(p.scenery||dist(g,p)>p.range+.25||lit.has(p.id))continue;
        if(p.stop&&p.task===(call?'call':'wing')){visitStop(p,p.task);return;}
        if(call&&post(p)||!call&&p.kind==='spring'){
          act(p);return;
        }
      }
      if(!call&&W.edge(g.x,g.z)>0&&!map.wet(g.x,g.z)&&!g.holding){
        e.flight=true;e.still=0;outing.lift();send('sound','wings');
      }
    }
    function speed(base){
      if(e.flight){
        if(roof.shelter)return g.quiet?4.8:8.6;
        const cruise=(e.surge>0?42:e.wind>0||W.summits.every(q=>lit.has(q.id))?27:18)+(has(6)?5:0);
        const target=g.quiet||air.hold?7.4:g.rush?max(29,cruise):cruise;
        return cruise+(target-cruise)*air.low+(g.quiet||air.hold?0:(air.boost||0)*6.8+(air.draft||0)*3.4);
      }
      if(!e.inside)return base;
      if(map.wet(g.x,g.z)&&(has(2)||l.trails.current))return base*(l.trails.current?1.94:1.67);
      const path=W.roadNet.nearest(g.x,g.z,0);
      const pace=path&&!g.quiet&&!road.current?[.145,.082,0,.052][path.k]:0;
      return base*(1+pace+(e.wind>0?.37:0)+(has(4)?.21:0)+(has(5)&&g.quiet?.6:0));
    }
    function update(dt,time){
      if(e.flight&&!e.flyingLast&&cave.done(2))e.wind=max(e.wind,6);
      e.flyingLast=e.flight;
      age+=dt;e.surge=max(0,e.surge-dt);
      if(e.resonance>0)e.resonance=max(0,e.resonance-dt);
      if(e.flight)currents();
      e.wind=max(0,e.wind-dt);
      // A crest launch gives real lift, with no pickup or compulsory stop.
      const ridge=W.rangeAt(g.x,g.z);
      if(e.flight&&ridge&&W.ridgeHeight(ridge,g.x,g.z)>ridge.relief*.61){
        if(e.wind<1)send('burst',g,ridge.i===6?'blue':'leaf',8);
        e.wind=max(e.wind,8);
      }
      if(refX===undefined||hypot(g.x-refX,g.z-refZ)>14)refresh();
      const edge=W.edge(g.x,g.z);
      e.inside=edge>0;
      const region=edge>4?W.sector(g.x,g.z):-1;
      if(region>=0&&!visited.has(region)){
        visited.add(region);if(age>zoneTime){notify(W.regions[region].name);zoneTime=age+3;}send('save');
      }
      e.region=region;
      altitude(dt);
      e.still=!air.orbit&&g.speed<.05&&!g.route.length?(e.still||0)+dt:0;
      if(e.flight&&(l.ride||e.still>.8))land();
      if(e.flight){l.braced=false;l.dive=0;l.flap=max(.7,l.flap);}
      if(!air.orbit&&arrival&&dist(g,arrival)<(arrival.trailStop?.69:1.76)){
        land();g.route=[];
        e.pin=arrival.trailStop?e.returnTo:null;
        if(arrival.trailStop)e.returnTo=null;
        arrival=null;
      }
      if(e.pin&&!e.pin.field&&dist(g,e.pin)<.35)e.pin=null;
      if(!outing.tick(dt,time))roof.tick(dt);
      air.skim=e.flight&&air.low>.8&&roof.y-map.floor(g.x,g.z)<.61;
      if(roof.on){
        e.detour=null;towns.active=null;
        fauna.tick(dt,time);e.age=age;towns.tick(dt);return;
      }
      road.tick(dt);explore.tick(dt,time);fauna.tick(dt,time);
      const now=map.wet(g.x,g.z);
      if(now!==wet&&!e.flight&&!l.ride&&age-lastSplash>.28){
        lastSplash=age;send('burst',g,'blue',min(24,6+floorSpeed()));send('sound','splash');
      }
      wet=now;
      if(!now&&!e.flight&&g.speed>1&&g.stride-lastTrack>2.96&&(l.rain>.12||edge>0)&&!l.flour){
        lastTrack=g.stride;
        e.tracks.push({x:g.x,z:g.z,yaw:g.yaw,t:age,sign:Math.floor(g.stride/PI)%2?1:-1});
      }
      while(e.tracks.length&&age-e.tracks[0].t>3.6)e.tracks.shift();
      e.age=age;towns.tick(dt);
      if(edge< -14){e.detour=missed=null;return;}
      if(localStop&&dist(g,localStop)>6)localStop=null;
      let sideCost=Infinity;
      e.detour=null;
      for(const p of e.near){
        const d=dist(g,p);
        if(p.stop&&d<p.range&&!e.flight&&!g.holding&&!l.ride&&(!e.pin||e.pin===p))visitStop(p,'near');
        if(p.pass&&!lit.has(p.id)&&d<p.range&&!e.flight&&!l.ride&&!g.holding&&(!e.pin||e.pin===p))reward(p);
        if(!routeSite(p))continue;
        if(lit.has(p.id)||p===W.home||towns.active?.p===p)continue;
        const value=d*(post(p)?.72:1)*(p.kind===e.recent?1.74:1);
        // Offer one visible side trip. It never takes control until E or a tap.
        if(e.flight&&e.pin&&p!==e.pin&&d<(p.pass?49:29)&&dist(g,e.pin)>max(65,28+g.speed*3.4)&&value<sideCost&&
            !crown(p)&&!p.id.startsWith('field-trial')&&!g.holding){
          e.detour=p;sideCost=value;
        }
      }
      if(e.flight&&!e.detour&&e.pin&&!e.pin.trailStop&&dist(g,e.pin)>max(65,28+g.speed*3.4)&&!e.returnTo){
        const q=W.trailAt(g.x,g.z,24,true);
        if(q?.landing&&!l.trails.done.has(q.id))e.detour=q.landing;
      }
      if(e.flight&&e.pin&&!e.pin.trailStop&&!e.returnTo&&dist(g,e.pin)>55){
        const yard=W.yards.at(g.x,g.z,30);
        if(yard&&!e.detour&&l.encounters.state(yard).live)e.detour=yard.landing;
        const site=W.front.at(g.x,g.z,61);
        if(site&&l.wonders.stage[site.j]!==2)e.detour=site.landing;
      }
      offer(dt);
      for(const p of e.floats){
        if(plumes.has(p.id)||dist(g,p)>(has(7)?4.2:1.68))continue;
        plumes.add(p.id);e.wind=max(e.wind,has(0)?20:10);
        send('reward','plume',plumes.size%10===0?2:1,{at:p});send('burst',p,'gold');
        if(plumes.size===1||plumes.size%10===0)notify('风羽 × '+plumes.size+' · 顺风加速');
        send('save');
      }
      function floorSpeed(){return Math.floor((g.speed||0)*2.4);}
    }
    function flightPlan(){
      const dest=g.route.at(-1);
      if(!e.flight||!dest||!W.inside(dest.x,dest.z)||cave.active||l.rooms.active)return null;
      return {x:dest.x,z:dest.z,yaw:g.yaw,visit:l.journeys.visit,approach:l.sagas.approach?.saga};
    }
    function resumeFlight(data){
      const plan=data?.flightPlan;
      if(!plan||cave.active||l.rooms.active||l.ride||g.minnow||roof.on||l.journeys.voyage||
        !Number.isFinite(plan.x+plan.z+plan.yaw)||!W.inside(plan.x,plan.z))return;
      // Only a known destination can trigger an arrival action. A free
      // map tap is restored as a position. A pin alone is never a command.
      const p=W.index.get(data.pin)||W.yards.byId.get(data.pin)||cave.sites.find(q=>q.id===data.pin);
      e.flight=true;e.still=0;g.yaw=plan.yaw;
      if(p&&!p.scenery&&dist(plan,p)<.1){
        const back=e.returnTo;
        aim(p);e.returnTo=back;
        const q=l.sagas.points[plan.approach];
        if(q?.base===p)l.sagas.approach=q;
        if(Number.isInteger(plan.visit)&&l.journeys.chapters[plan.visit]&&l.journeys.where(plan.visit)===p)
          l.journeys.visit=plan.visit;
      }else go(pos(plan.x,plan.z),false);
    }
    function save(){return {flightPlan:flightPlan(),road:road.snapshot(),cave:cave.save(),rooftop:roof.on&&!roof.lift&&!e.aerial?.ride,roofLevel:roof.on&&!roof.lift&&!e.aerial?.ride?roof.y:null,fauna:[...fauna.seen],finds:explore.save(),towns:towns.save(),chains:e.chains,pin:e.pin?.id||null,resume:e.returnTo?.id||null,lit:[...lit],plumes:[...plumes],visited:[...visited]};}
    function restore(data){
      if(!data)return;
      e.pin=W.index.get(data.pin)||W.yards.byId.get(data.pin)||null;e.returnTo=W.index.get(data.resume)||W.yards.byId.get(data.resume)||null;
      if(e.returnTo?.scenery)e.returnTo=null;
      if(!e.pin&&e.returnTo){e.pin=e.returnTo;e.returnTo=null;}
      if(Number.isSafeInteger(data.chains)&&data.chains>0)e.chains=data.chains;
      for(const key of Array.isArray(data.lit)?data.lit:[])if(W.index.has(key))lit.add(key);
      road.restore(data.road);
      towns.restore(data.towns);explore.restore(data.finds);fauna.restore(data.fauna);
      if(e.pin&&(e.pin.scenery||lit.has(e.pin.id)))e.pin=null;
      for(const key of Array.isArray(data.plumes)?data.plumes:[])if(typeof key==='string'&&/^f-?\d{1,6}$/.test(key))plumes.add(key);
      for(const i of Array.isArray(data.visited)?data.visited:[])if(Number.isInteger(i)&&W.regions[i])visited.add(i);
      refresh();cave.restore(data.cave);
    }
    return Object.assign(e,{resumeFlight,post,actions,act,prepare,aim,divert,jump,skill,speed,update,save,restore,has,next});
  };
})(globalThis.Trail);
