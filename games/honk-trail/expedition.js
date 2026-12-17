// World progress is independent of the seven village journal pages.
(function(T){
  'use strict';
  const {sin,cos,hypot,abs,max,min,PI}=Math,{dist,pos,clamp}=T,W=T.wild;
  T.expedition=function(g,l,map,send,go,noise){
    const lit=new Set(),plumes=new Set(),visited=new Set(),moving=new Map(),eggs=new Map();
    const e={lit,plumes,visited,flight:false,wind:0,pin:null,tow:null,region:-1,guide:null,companion:0,
      detour:null,returnTo:null,near:[],floats:[],tracks:[],inside:false,rings:[],streak:0,surge:0,chains:0,stars:0};
    const towns=e.towns=T.districts(g,l,e,send,go);
    const tasks=['按 F 展翅转动风车','按 E 拉车，把花送入花环','对树洞嘎叫一声','嘎一声，唤醒牧铃','按 E 推果，或用身体撞进花环','沿风羽找回三只蛋','站在风眼上按 F','按 E 启动星盘，再对准星星嘎叫'];
    const has=i=>lit.has(W.summits[i].id);
    const crown=p=>p.kind==='summit',post=p=>p.kind==='lamp'||crown(p);
    function next(x,z,r=180,skip=null){
      let winner,best=Infinity;
      W.visit(x,z,r,p=>{
        if(p===skip||p===W.home||lit.has(p.id))return;
        const d=hypot(p.x-x,p.z-z),cost=d*(post(p)?.77:1);
        if(cost<best){best=cost;winner=p;}
      });
      return winner;
    }
    function trial(p){return W.index.get('field-trial'+p.i);}
    function rolling(p){return p.kind==='cart'||p.kind==='ball';}
    function object(p){
      if(!rolling(p))return p;
      if(!moving.has(p.id)){
        const a=(p.x*.17+p.z*.27)%6.28;
        let target;
        for(let j=0;j<12;j++){
          const v=a+j*PI/6;
          target=pos(p.x+4.15*sin(v),p.z+4.15*cos(v));
          if(!T.wet(target.x,target.z)&&map.clear(p,target,false))break;
        }
        moving.set(p.id,{...p,anchor:p,target,vx:0,vz:0,yaw:T.angle(p,target),spin:0});
      }
      return moving.get(p.id);
    }
    function brood(p){
      if(!eggs.has(p.id))eggs.set(p.id,[0,1,2].map(j=>{
        const a=j*PI*2/3+p.x;
        return {...pos(p.x+3.74*sin(a),p.z+3.74*cos(a)),found:false};
      }));
      return eggs.get(p.id);
    }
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
        taught=true;notify('金环旁嘎一声 · 跟鸟群抄近路');
      }
      if(call&&d<60&&!course.banked){
        course.banked=true;g.route=[...e.rings,pos(p.x,p.z)];
        e.companion=5;send('sound','chirp');return true;
      }
      if(d<2.41){
        e.rings.shift();e.streak++;send('burst', {...ring,h:4.91},'gold',10);
        send('sound',e.streak===3?'chime':'pick');
        if(e.streak===3){
          e.surge=6.2;e.chains++;e.wind=max(e.wind,14);
          if(e.chains===1)notify('三环连穿 · 疾风加速');
          send('save');
        }
      }else if((g.x-ring.x)*u+(g.z-ring.z)*v>4){e.rings.shift();e.streak=0;}
      return false;
    }
    function land(){
      if(!e.flight)return;
      e.flight=false;e.detour=null;clearCourse();
      if(map.blocked(g.x,g.z))Object.assign(g,map.near(g,false)||pos(6.7,4.93));
      if(g.route.length)g.route=[];
    }
    function release(){
      if(e.tow){send('sound','drop');e.tow=null;}
    }
    function refresh(){
      e.near=W.nearby(g.x,g.z,104);
      e.floats=[];
      for(let i=W.ix(g.x)-2;i<=W.ix(g.x)+2;i++)for(let j=W.iz(g.z)-2;j<=W.iz(g.z)+2;j++){
        for(const p of W.cell(i,j).feathers)if(!plumes.has(p.id))e.floats.push(p);
      }
      for(const [id,o] of moving)if(dist(o,g)>130&&o!==e.tow)moving.delete(id);
      for(const [id] of eggs)if(dist(W.index.get(id),g)>130)eggs.delete(id);
      refX=g.x;refZ=g.z;
    }
    let refX,refZ,age=0,lastTrack=0,wet=T.wet(g.x,g.z),lastSplash=-10,zoneTime=0;
    let arrival=null;
    function prepare(p){
      arrival=null;
      if(e.pin&&p!==e.pin)e.pin=null;
      if(!e.tow&&dist(g,p)>72&&(W.edge(g.x,g.z)>0||W.edge(p.x,p.z)>0))e.flight=true;
      courseTo(p);
    }
    function divert(p){
      if(!p||!e.flight||!e.pin||!p.field||e.pin===p)return false;
      const resume=arrival&&!arrival.haven&&!arrival.stop?W.summits[arrival.i]:e.pin;
      aim(p);e.returnTo=resume;
      return true;
    }
    function aim(p){
      if(!p||l.ride)return;
      // Approaching a locked beacon ends at the trial. Leave its solution
      // to the player, even when the whole flight was automatic.
      if(post(p)||p.haven||p.stop)e.returnTo=null;
      if(p.haven||p.stop){e.pin=p;go(p,false);arrival=p;return;}
      if(crown(p)&&!lit.has(trial(p).id)){
        const q=trial(p);e.pin=q;
        go(q,false);arrival=q;
      }else{
        e.pin=p;go(p,!!p.field);
      }
    }
    function jump(p){
      if(l.ride||!p||(p!==W.home&&(!(post(p)||p.haven||p.stop)||!lit.has(p.id))))return false;
      release();land();e.pin=null;e.returnTo=null;
      const q=p===W.home?pos(6.7,4.93):pos(p.x,p.z+1.38);
      Object.assign(g,q,{speed:0,route:[],yaw:PI});
      go(q);g.route=[];l.dive=0;l.flap=.65;
      refresh();send('sound','chime');send('save');return true;
    }
    function reward(p){
      if(lit.has(p.id))return;
      lit.add(p.id);e.pin=null;e.recent=p.kind;
      e.wind=max(e.wind,(post(p)?42:24)+(has(3)?10:0));e.companion=11;
      send('sound',post(p)?'chime':'happy');send('burst',p,'gold',16);
      let label=p.label+' · 顺风';
      if(p.stop)label=p.label+' · 已可从街区地图飞回';
      if(crown(p))label=W.regions[p.i].gift+' · '+W.regions[p.i].benefit;
      else if(post(p))label=p.label+' · 已可从地图飞回';
      else if(p.kind==='nest')label='三只蛋都回家了 · 顺风';
      if(W.summits.every(q=>lit.has(q.id))&&crown(p))label='八方灯火 · 永久顺风';
      if(p.id.startsWith('field-trial')){e.pin=W.summits[p.i];label='灯芯亮了 · 前往'+e.pin.label;}
      if(e.returnTo&&!e.pin){
        e.pin=e.returnTo;e.returnTo=null;
        label+=' · 点箭头续程';
      }
      notify(label);send('save');
    }
    // A field encounter has one local cue. Pause, pass through, use an
    // ability or handle a prop. On arrival E can repeat the cue at any time.
    const cues=['在蜜蜂旁停一会儿','靠近落信按 E 拾起','对芦苇边的白鹭嘎叫',
      '切换轻步，在小羊身旁停下','按 E 敲两下矿石，听回声','轻步靠近松果，按 E 拾取',
      '沿着雪兔的脚印冲刺','在月光蝶身边展翅'];
    let observed=null,tapped=null,tapTime=0;
    function encounter(p,action){
      if(lit.has(p.id))return;
      const j=p.i;
      let ok=false;
      switch(p.kind){
        case 'nectar':ok=e.still>.91;break;
        case 'leaves':ok=action==='use';break;
        case 'reed':ok=action==='call';break;
        case 'wool':ok=g.quiet&&e.still>.36;break;
        case 'amber':
          if(action==='use'){
            ok=tapped===p&&age-tapTime<3.2;
            if(!ok){
              tapped=p;tapTime=age;send('sound','clatter');send('burst',p,'gold',4);
              notify('再敲一下，震落琥珀');return;
            }
          }
          break;
        case 'cone':ok=g.quiet&&action==='use';break;
        case 'frost':ok=g.speed>5.78;break;
        case 'moth':ok=action==='wing';break;
      }
      if(!ok){
        if(action==='use'||observed!==p)notify(cues[j]);
        observed=p;return;
      }
      if(j===7)l.flap=1.01;
      send('sound',['wings','pick','splash','baa','clatter','chirp','drop','chime'][j]);
      send('burst',p,['gold','leaf','blue','flour','gold','leaf','flour','pink'][j]);
      reward(p);e.companion=24;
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
      send('sound',['wings','chime','splash','baa','clatter','chirp','pick','petal2'][p.i]);
      send('burst',p,p.i===2?'blue':p.i===7?'pink':'gold',13);
      reward(p);
    }
    function act(p){
      if(p.haven){aim(p);return;}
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
      if(W.traces.includes(p.kind)){encounter(p,'use');return;}
      if(rolling(p)){
        const o=object(p.anchor||p);
        if(o.kind==='cart'){
          e.tow=o;notify('拉到花环里 · 再按 E 或松绳放开');
        }else{
          const dx=o.target.x-o.x,dz=o.target.z-o.z,d=hypot(dx,dz)||1;
          const v=min(7,1.6+d*1.05);
          o.vx=dx/d*v;o.vz=dz/d*v;
          noise(o,7);send('sound','drop');
        }
        return;
      }
      if(p.kind==='nest'){
        const q=brood(p).find(o=>!o.found);
        if(q){notify('沿草丛找回三只蛋');aim(q);}return;
      }
      if(p.kind==='stars'){
        if(!e.stars){
          e.stars=1;e.beat=age;notify('星星重合时嘎叫 · 连点三颗星');return;
        }
        if(e.aligned){
          e.stars++;send('burst',p,'gold');send('sound','chime');
          if(e.stars<=3){e.beat=age;return;}
        }else{send('sound','drop');return;}
      }
      if(p.kind==='pond'){
        if(!T.wet(g.x,g.z)){aim(pos(p.x,p.z));return;}
        l.dive=1.38;send('sound','splash');
      }
      if(p.kind==='fan'||p.kind==='spring'){l.flap=1.12;send('sound','wings');send('burst',g,'leaf');}
      if(p.kind==='echo'){g.honk=.74;noise(p,12);send('sound','echo');}
      if(p.kind==='chime')send('sound','chime');
      const first=!lit.has(p.id);
      reward(p);
      if(!e.pin&&p.kind==='spring'&&!p.id.startsWith('field-trial')){
        const q=next(p.x,p.z,200,p);
        if(q){e.flight=true;aim(q);}
      }
      if(first&&post(p))send('burst',p,'leaf');
    }
    function actions(list){
      if(refX===undefined||hypot(g.x-refX,g.z-refZ)>18)refresh();
      if(e.tow)return;
      if(towns.active)list.push(...towns.active.targets);
      for(const p of e.near){
        if(p.haven&&(g.holding||towns.active?.p===p))continue;
        if(dist(g,p)>30||lit.has(p.id)&&!post(p)&&p.kind!=='spring')continue;
        list.push(object(p));
      }
    }
    function skill(call){
      if(l.ride)return;
      if(towns.active&&call)towns.active.call=true;
      if(e.tow&&call){release();return;}
      if(call&&currents(true))return;
      if(e.flight&&call)return;
      if(e.flight&&!call){const pin=e.pin;go(pos(g.x,g.z));land();e.pin=pin;return;}
      for(const p of e.near){
        if(dist(g,p)>p.range+.25||lit.has(p.id))continue;
        if(p.stop&&p.task===(call?'call':'wing')){visitStop(p,p.task);return;}
        if(call&&p.kind==='reed'||!call&&p.kind==='moth'){
          encounter(p,call?'call':'wing');return;
        }
        if(call&&['echo','chime','lamp','summit','stars'].includes(p.kind)||!call&&['fan','spring','pond'].includes(p.kind)){
          act(p);return;
        }
      }
      if(!call&&W.edge(g.x,g.z)>0&&!T.wet(g.x,g.z)&&!e.tow&&!g.holding){
        e.flight=true;e.still=0;send('sound','wings');
      }
      if(call&&e.inside){e.companion=9;send('sound','chirp');}
    }
    function pull(o,dt){
      let dx=o.x-g.x,dz=o.z-g.z,d=hypot(dx,dz)||.001;
      const towing=o===e.tow;
      if(towing&&d>4){release();return;}
      // Tension only pulls a taut rope. A loose cart rolls a short distance.
      const force=towing?max(0,d-1.23)*71:0;
      const bump=!towing&&d<.92&&g.speed>.5&&!e.flight;
      if(bump&&o.kind==='ball'&&age>(o.next||0)){
        o.vx+=dx/d*2.9;o.vz+=dz/d*2.9;o.next=age+.42;noise(o,6);
      }
      const k=Math.exp(-dt*(o.kind==='cart'?6.3:1.19));
      const slope=(x,z)=>clamp((T.floor(o.x-x,o.z-z)-T.floor(o.x+x,o.z+z))*4,-1.1,1.1);
      const glide=!towing&&hypot(o.vx,o.vz)>.16;
      o.vx=k*o.vx+dt*((glide?slope(.23,0):0)-dx/d*force);
      o.vz=k*o.vz+dt*((glide?slope(0,.23):0)-dz/d*force);
      const u=o.x+o.vx*dt,v=o.z+o.vz*dt;
      if(!map.blocked(u,o.z)&&!T.wet(u,o.z))o.x=u;else o.vx*=-.42;
      if(!map.blocked(o.x,v)&&!T.wet(o.x,v))o.z=v;else o.vz*=-.42;
      const speed=hypot(o.vx,o.vz);
      if(speed>.05)o.yaw=T.turn(o.yaw,Math.atan2(o.vx,o.vz),1-k);
      o.spin+=speed*dt/.39;
      if(dist(o,o.target)<1.12){
        if(towing)release();
        reward(o);noise(o,9);
      }else if(dist(o,o.anchor)>14){
        if(towing)release();moving.delete(o.id);
      }
    }
    function speed(base){
      if(e.tow)return min(3.46,base);
      if(e.flight)return (e.surge>0?42:e.wind>0||W.summits.every(q=>lit.has(q.id))?27:18)+(has(6)?5:0);
      if(!e.inside)return base;
      if(T.wet(g.x,g.z)&&has(2))return base*1.67;
      return base*(1+(e.wind>0?.37:0)+(has(4)?.21:0)+(has(5)&&g.quiet?.6:0));
    }
    function update(dt){
      age+=dt;e.surge=max(0,e.surge-dt);
      if(e.stars){
        e.starAngle=(age-e.beat)*(2.31+e.stars*.39)-PI;
        e.aligned=cos(e.starAngle)>.72;
      }
      if(e.flight)currents();
      e.wind=max(0,e.wind-dt);e.companion=max(0,e.companion-dt);
      if(refX===undefined||hypot(g.x-refX,g.z-refZ)>14)refresh();
      const edge=W.edge(g.x,g.z);
      e.inside=edge>0;
      const region=edge>4?W.sector(g.x,g.z):-1;
      if(region>=0&&!visited.has(region)){
        visited.add(region);if(age>zoneTime){notify(W.regions[region].name);zoneTime=age+3;}send('save');
      }
      e.region=region;
      e.still=g.speed<.05&&!g.route.length?(e.still||0)+dt:0;
      if(e.flight&&(l.ride||e.tow||e.still>.8))land();
      if(e.flight){l.braced=false;l.dive=0;l.flap=max(.7,l.flap);}
      if(arrival&&dist(g,arrival)<1.76){
        land();g.route=[];
        if(arrival.haven||arrival.stop)e.pin=null;
        else notify(tasks[arrival.i]);
        arrival=null;
      }
      if(e.pin&&!e.pin.field&&dist(g,e.pin)<.35)e.pin=null;
      for(const o of moving.values())if(!lit.has(o.id))pull(o,dt);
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
      if(edge< -14){e.guide=e.pin;return;}
      if(observed&&dist(g,observed)>7)observed=null;
      if(localStop&&dist(g,localStop)>6)localStop=null;
      let focus=null,cost=Infinity,sideCost=Infinity;
      e.detour=null;
      for(const p of e.near){
        const d=dist(g,p);
        if(p.stop&&d<p.range&&!e.flight&&!g.holding&&!e.tow&&!l.ride&&(!e.pin||e.pin===p))visitStop(p,'near');
        if(!e.flight&&!g.holding&&!e.tow&&!l.ride&&d<p.range&&W.traces.includes(p.kind)&&(!e.pin||e.pin===p)){
          encounter(p,'near');
        }
        if(!e.flight&&p.kind==='nest'&&d<7&&!lit.has(p.id)){
          const group=brood(p);
          for(const q of group)if(!q.found&&dist(g,q)<1.02){
            q.found=true;send('sound','chirp');send('burst',q,'gold');
            if(group.every(o=>o.found))reward(p);
          }
        }
        if(lit.has(p.id)||p===W.home||towns.active?.p===p)continue;
        const value=d*(post(p)?.72:1)*(p.kind===e.recent?1.74:1);
        // Offer one visible side trip. It never takes control until E or a tap.
        if(e.flight&&e.pin&&p!==e.pin&&d<29&&dist(g,e.pin)>65&&value<sideCost&&
            !crown(p)&&!p.id.startsWith('field-trial')&&!g.holding){
          e.detour=p;sideCost=value;
        }
        if(value<cost){focus=p;cost=value;}
      }
      const nest=focus?.kind==='nest'&&dist(g,focus)<6?brood(focus).find(q=>!q.found):null;
      e.guide=e.tow?.target||e.pin||(towns.active&&towns.active.stage<2?towns.active.focus:nest||focus||next(g.x,g.z,215));
      for(const p of e.floats){
        if(plumes.has(p.id)||dist(g,p)>(has(7)?4.2:1.68))continue;
        plumes.add(p.id);e.wind=max(e.wind,has(0)?20:10);
        send('sound','pick');send('burst',p,'gold');
        if(plumes.size===1||plumes.size%10===0)notify('风羽 × '+plumes.size+' · 顺风加速');
        send('save');
      }
      function floorSpeed(){return Math.floor((g.speed||0)*2.4);}
    }
    function save(){return {towns:towns.save(),chains:e.chains,pin:e.pin?.id||null,resume:e.returnTo?.id||null,lit:[...lit],plumes:[...plumes],visited:[...visited]};}
    function restore(data){
      if(!data)return;
      e.pin=W.index.get(data.pin)||null;e.returnTo=W.index.get(data.resume)||null;
      if(Number.isSafeInteger(data.chains)&&data.chains>0)e.chains=data.chains;
      for(const key of Array.isArray(data.lit)?data.lit:[])if(W.index.has(key))lit.add(key);
      towns.restore(data.towns);
      if(e.pin&&lit.has(e.pin.id))e.pin=null;
      for(const key of Array.isArray(data.plumes)?data.plumes:[])if(typeof key==='string'&&/^f-?\d{1,6}$/.test(key))plumes.add(key);
      for(const i of Array.isArray(data.visited)?data.visited:[])if(Number.isInteger(i)&&W.regions[i])visited.add(i);
      refresh();
    }
    return Object.assign(e,{post,actions,act,prepare,aim,divert,jump,release,skill,speed,update,object,brood,save,restore,has,next});
  };
})(globalThis.Trail);
