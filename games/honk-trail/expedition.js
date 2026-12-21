// World progress is independent of the seven village journal pages.
(function(T){
  'use strict';
  const {sin,cos,hypot,abs,max,min,PI}=Math,{dist,pos,clamp}=T,W=T.wild;
  T.expedition=function(g,l,map,send,go,oven){
    const lit=new Set(),plumes=new Set(),visited=new Set();
    const e={lit,plumes,visited,flight:false,wind:0,pin:null,region:-1,
      detour:null,returnTo:null,near:[],floats:[],tracks:[],inside:false,rings:[],streak:0,surge:0,chains:0};
    const roof=e.roof=T.roofs.create(g,e,map,send);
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
        course.next+=231;course.banked=false;e.streak=0;
      }
      const ring=e.rings[0];if(!ring)return false;
      const d=dist(g,ring);
      if(!taught&&d<55){
        taught=true;notify('金环旁嘎一声 · 借风穿环');
      }
      if(call&&d<60&&!course.banked){
        course.banked=true;g.route=[...e.rings,pos(p.x,p.z)];
        send('sound','chirp');return true;
      }
      if(d<2.41){
        e.rings.shift();e.streak++;send('burst', {...ring,h:4.91},'gold',10);
        send('reward','ring',e.streak===3?(e.chains?2:3):1,{step:e.streak});
        if(e.streak===3){
          e.surge=has(1)?9.2:6.2;e.chains++;e.wind=max(e.wind,14);
          if(e.chains===1)notify('三环连穿 · 疾风加速');
          send('save');
        }
      }else if((g.x-ring.x)*u+(g.z-ring.z)*v>4){e.rings.shift();e.streak=0;}
      return false;
    }
    function land(){
      if(!e.flight)return;
      e.flight=false;e.detour=null;clearCourse();
      if(!roof.land()&&map.blocked(g.x,g.z))Object.assign(g,map.near(g,false)||pos(6.7,4.93));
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
    let refX,refZ,age=0,lastTrack=0,wet=T.wet(g.x,g.z),lastSplash=-10,zoneTime=0;
    let arrival=null;
    function prepare(p){
      arrival=null;
      if(e.pin&&p!==e.pin)e.pin=null;
      if(roof.on&&dist(g,p)>6)e.flight=true;
      if(dist(g,p)>(p.relic?122:72)&&(W.edge(g.x,g.z)>0||W.edge(p.x,p.z)>0))e.flight=true;
      courseTo(p);
    }
    function divert(p){
      if(!p||!e.flight||!e.pin||!p.field||p.scenery||e.pin===p)return false;
      const resume=arrival?.id.startsWith('field-trial')?W.summits[arrival.i]:e.pin;
      aim(p);e.returnTo=resume;
      return true;
    }
    function aim(p){
      if(!p||l.ride)return;
      if(p.scenery){go(pos(p.x,p.z));return;}
      // Approaching a locked beacon ends at the trial. Leave its solution
      // to the player, even when the whole flight was automatic.
      if(post(p)||p.haven||p.stop)e.returnTo=null;
      if(p.cave){
        e.pin=p;e.flight=true;e.still=0;go(p,false);arrival=p;return;
      }
      if(p.relic||p.kind==='riddle'||p.haven||p.stop){e.pin=p;go(p,false);arrival=p;return;}
      if(crown(p)&&!lit.has(trial(p).id)){
        const q=trial(p);e.pin=q;
        go(q,false);arrival=q;
      }else{
        e.pin=p;go(p,!!p.field);
      }
    }
    function jump(p){
      if(l.ride||!p||(p!==W.home&&(!(post(p)||p.haven||p.stop)||!lit.has(p.id))))return false;
      land();roof.reset();e.pin=null;e.returnTo=null;
      const q=p===W.home?pos(6.7,4.93):pos(p.x,p.z+1.38);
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
        p.task==='run'&&g.speed>=5.91;
      if(!ok){
        if(localStop!==p||action==='use')notify(p.label+' · '+p.cue);
        localStop=p;return;
      }
      if(action==='wing')l.flap=1.16;
      send('sound',['wings','knock','splash','baa','clatter','chirp','rustle','petal2'][p.i]);
      send('burst',p,p.i===2?'blue':p.i===7?'pink':'gold',13);
      reward(p);
    }
    function act(p){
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
      if(towns.active)list.push(...towns.active.targets);
      for(const p of e.near){
        if(p.scenery||road.current?.p===p)continue;
        if(p.haven&&(g.holding||towns.active?.p===p))continue;
        if(dist(g,p)>30||lit.has(p.id)&&!post(p)&&p.kind!=='spring')continue;
        list.push(p);
      }
    }
    function skill(call){
      if(l.ride)return;
      if(roof.on){
        if(!call){e.flight=true;e.still=0;l.flap=1;send('sound','wings');}
        return;
      }
      if(towns.active&&call)towns.active.call=true;
      if(call&&currents(true))return;
      if(e.flight&&call)return;
      if(e.flight&&!call){const pin=e.pin;go(pos(g.x,g.z));land();e.pin=pin;return;}
      if(road.skill(call)||explore.skill(call))return;
      for(const p of e.near){
        if(p.scenery||dist(g,p)>p.range+.25||lit.has(p.id))continue;
        if(p.stop&&p.task===(call?'call':'wing')){visitStop(p,p.task);return;}
        if(call&&post(p)||!call&&p.kind==='spring'){
          act(p);return;
        }
      }
      if(!call&&W.edge(g.x,g.z)>0&&!T.wet(g.x,g.z)&&!g.holding){
        e.flight=true;e.still=0;send('sound','wings');
      }
    }
    function speed(base){
      if(e.flight)return (e.surge>0?42:e.wind>0||W.summits.every(q=>lit.has(q.id))?27:18)+(has(6)?5:0);
      if(!e.inside)return base;
      if(T.wet(g.x,g.z)&&has(2))return base*1.67;
      return base*(1+(e.wind>0?.37:0)+(has(4)?.21:0)+(has(5)&&g.quiet?.6:0));
    }
    function update(dt,time){
      if(e.flight&&!e.flyingLast&&cave.done(2))e.wind=max(e.wind,6);
      e.flyingLast=e.flight;
      age+=dt;e.surge=max(0,e.surge-dt);
      if(e.flight)currents();
      e.wind=max(0,e.wind-dt);
      if(refX===undefined||hypot(g.x-refX,g.z-refZ)>14)refresh();
      const edge=W.edge(g.x,g.z);
      e.inside=edge>0;
      const region=edge>4?W.sector(g.x,g.z):-1;
      if(region>=0&&!visited.has(region)){
        visited.add(region);if(age>zoneTime){notify(W.regions[region].name);zoneTime=age+3;}send('save');
      }
      e.region=region;
      e.still=g.speed<.05&&!g.route.length?(e.still||0)+dt:0;
      if(e.flight&&(l.ride||e.still>.8))land();
      if(e.flight){l.braced=false;l.dive=0;l.flap=max(.7,l.flap);}
      if(arrival&&dist(g,arrival)<1.76){
        land();g.route=[];
        e.pin=null;
        arrival=null;
      }
      if(e.pin&&!e.pin.field&&dist(g,e.pin)<.35)e.pin=null;
      roof.tick(dt);
      if(roof.on){
        e.detour=null;towns.active=null;
        fauna.tick(dt,time);e.age=age;towns.tick(dt);return;
      }
      road.tick(dt);explore.tick(dt,time);fauna.tick(dt,time);
      const now=T.wet(g.x,g.z);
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
      if(edge< -14)return;
      if(localStop&&dist(g,localStop)>6)localStop=null;
      let sideCost=Infinity;
      e.detour=null;
      for(const p of e.near){
        const d=dist(g,p);
        if(p.stop&&d<p.range&&!e.flight&&!g.holding&&!l.ride&&(!e.pin||e.pin===p))visitStop(p,'near');
        if(!routeSite(p))continue;
        if(lit.has(p.id)||p===W.home||towns.active?.p===p)continue;
        const value=d*(post(p)?.72:1)*(p.kind===e.recent?1.74:1);
        // Offer one visible side trip. It never takes control until E or a tap.
        if(e.flight&&e.pin&&p!==e.pin&&d<29&&dist(g,e.pin)>65&&value<sideCost&&
            !crown(p)&&!p.id.startsWith('field-trial')&&!g.holding){
          e.detour=p;sideCost=value;
        }
      }
      for(const p of e.floats){
        if(plumes.has(p.id)||dist(g,p)>(has(7)?4.2:1.68))continue;
        plumes.add(p.id);e.wind=max(e.wind,has(0)?20:10);
        send('reward','plume',plumes.size%10===0?2:1,{at:p});send('burst',p,'gold');
        if(plumes.size===1||plumes.size%10===0)notify('风羽 × '+plumes.size+' · 顺风加速');
        send('save');
      }
      function floorSpeed(){return Math.floor((g.speed||0)*2.4);}
    }
    function save(){return {cave:cave.save(),rooftop:roof.on,fauna:[...fauna.seen],finds:explore.save(),towns:towns.save(),chains:e.chains,pin:e.pin?.id||null,resume:e.returnTo?.id||null,lit:[...lit],plumes:[...plumes],visited:[...visited]};}
    function restore(data){
      if(!data)return;
      e.pin=W.index.get(data.pin)||null;e.returnTo=W.index.get(data.resume)||null;
      if(e.returnTo?.scenery)e.returnTo=null;
      if(Number.isSafeInteger(data.chains)&&data.chains>0)e.chains=data.chains;
      for(const key of Array.isArray(data.lit)?data.lit:[])if(W.index.has(key))lit.add(key);
      towns.restore(data.towns);explore.restore(data.finds);fauna.restore(data.fauna);
      if(e.pin&&(e.pin.scenery||lit.has(e.pin.id)))e.pin=null;
      for(const key of Array.isArray(data.plumes)?data.plumes:[])if(typeof key==='string'&&/^f-?\d{1,6}$/.test(key))plumes.add(key);
      for(const i of Array.isArray(data.visited)?data.visited:[])if(Number.isInteger(i)&&W.regions[i])visited.add(i);
      refresh();cave.restore(data.cave);
    }
    return Object.assign(e,{post,actions,act,prepare,aim,divert,jump,skill,speed,update,save,restore,has,next});
  };
})(globalThis.Trail);
