// The world clock is the source of truth even when no terrain is loaded.
// Only player interventions, not a roomful of ticking NPCs, need a save.
(function(T){
  'use strict';
  const W=T.wild,Y=W.yards,{max,min,sin,cos,hypot,abs,PI,floor}=Math;
  // [repeat, departure, active seconds]. Time 0 is 65 on the 480s sundial.
  // Rain 115–151, high water during the following rainbow.
  const cycles={
    bear:[143,-6,83],market:[190,-21,126],picnic:[240,28,113],
    bridge:[192,-11,149],linen:[175,91,71],thief:[175,117,31],
    fish:[110,-11,67],flood:[175,138,60],cranes:[240,-19,127],
    lamb:[185,3,123],flock:[123,-14,73],race:[104,-5,79],
    cart:[175,-17,112],rock:[220,14,148],mill:[175,78,90],
    wood:[163,-19,118],fire:[175,118,32],fox:[108,-9,72],
    camp:[480,260,164],snow:[201,21,135],lost:[175,96,89],
    glow:[480,312,146],circus:[128,-13,99],herbs:[154,11,108]
  };
  const lasting=new Set(['bridge','mill','rock','snow']);
  const dawn={fire:'下一场雷雨',thief:'雨天或夜里',camp:'黄昏到夜里',flood:'大雨将停时',glow:'入夜后',linen:'雨前起风时',lost:'山雾升起时'};
  function schedule(p,time){
    let [period,start,duration]=cycles[p.key];
    // A warehouse is also vulnerable on dry nights. Overlapping rain
    // never starts a second raid while the first one is in progress.
    if(p.key==='thief'&&(time+65)%480>=387){
      const night=time-((time+65)%480-387);
      if((night-start)%period>=duration){start=night;duration=53;period=480;}
    }
    const count=floor((time-start)/period),since=start+count*period;
    return {since,age:time-since,duration,period};
  }
  function crossing(p,x,z){
    return p.key==='bridge'&&abs(x-p.x+1.3)<.96&&abs(z-p.z-5.27)<3.86;
  }
  T.encounters=function({g,l,e,send,clock,map}){
    const history=new Map(),seen=new Set(),helped=new Set(),pranks=new Set();
    const wharf=Y.list.find(p=>p.key==='flood'),camp=Y.list.find(p=>p.key==='camp');
    const firepit={x:camp.x+1,z:camp.z,doused:0};
    e.road.hearths.push(firepit);
    const level=()=>-.27+.39*T.smooth(122,146,clock()%175)*(1-T.smooth(153,174,clock()%175));
    let focus,linger=0,task=null,heard=null,nearTime=0,ferry=null;
    function state(p,time=clock()){
      const k=p.key,h=history.get(k),q=schedule(p,time),current=h&&q.since===h.since;
      const saved=helped.has(k)&&lasting.has(k),result=saved?1:current?h.result:0;
      const live=q.age<q.duration&&!result;
      const elapsed=current?time-h.when:saved?99:q.age-q.duration;
      const active=focus===p&&task?.since===q.since&&live?task:null;
      return {...q,p,k,time,origin:current?h.at:null,live,result,elapsed,active,saved,near:focus===p,
        progress:min(1,q.age/q.duration),watch:focus===p?linger:0,delay:Math.ceil(q.period-q.age),
        activity:live?p.hint:result===1?p.good:result===-1?h.text:p.end};
    }
    // The actor and the collision target sample the same path. Coordinates
    // relative to the yard keep airborne cues and the close rig in phase.
    function positions(q){
      const {k,age:a,progress:f,live,result,elapsed,active}=q;
      const s=sin(a*.48),run=T.smooth(0,4,elapsed),help=result===1;
      const step=live?f:1;
      const start=q.origin||[0,0],blend=(x,z)=>[start[0]+(x-start[0])*run,start[1]+(z-start[1])*run];
      switch(k){
        case 'bear':return live?[4-10*(1-T.smooth(0,12,a))-12*T.smooth(.73,1,f),-.8+.68*s]:
          help?blend(-9,3):[-8,1];
        case 'market':return [2.4+1.38*sin(a*.31),.8+.8*cos(a*.31)];
        case 'linen':return [-5+10*step,5.23+.61*s];
        case 'thief':return help?blend(9,1):[live?8-12*T.smooth(0,.52,f)+13*T.smooth(.7,1,f):9,-1+.5*s];
        case 'flood':return ferry?[-2,ferry.z]:help?blend(-2,3.65):[-2,live?6.34-.67*s:7.04];
        case 'lamb':case 'lost':return active?[active.x,active.z]:live?[(k==='lost'?-5.7:5.4)+1.3*s,.96+.66*cos(.81*a)]:help?blend(k==='lost'?5:-5,.98):[-4,1];
        case 'flock':return result?blend(6.2,1.42):[-6.9+13.1*step,1.14+.47*s];
        case 'cart':return live?[-.6+.093*s,.16]:result?blend(result===-1?-3.55:7.24,.16):[-.6+7.84*run,.16];
        case 'fox':return [-6.85*cos(.59*a),1.52+1.94*sin(.59*a)];
        case 'circus':return [4.15*sin(a*PI/3),1.42];
        case 'picnic':return [2.1,.26];
        default:return [0,0];
      }
    }
    function resident(q){
      const [u,v]=positions(q),k=q.k;
      if(k==='lost')return q.live||q.elapsed<3?[u,v]:[4,-1];
      if(k==='wood'&&q.result===-1&&q.elapsed<3)return [T.clamp(g.x-q.p.x,-7,7)-.94,T.clamp(g.z-q.p.z,-1,5)];
      if(k==='cart')return [u-2.18,v];
      if(k==='race'){
        const laps=(q.age%14);
        return [q.active?-6+12*T.clamp((q.time-q.active.start)/4.71,0,1):q.live?-6+12*(T.smooth(0,5,laps)-T.smooth(6,13,laps)):-6,.28];
      }
      if(k==='circus')return [4.1,-.42];
      if(k==='lamb')return [-4,.22];
      if(k==='fire')return [-3+2.77*sin(q.time*.81),-.6];
      if(k==='wood')return [1.52,-1.5];
      if(k==='bridge')return q.saved?[-1.3,1.15+7.7*T.smooth(0,6,q.elapsed)]:[-2.78,.2];
      if(k==='flock')return [max(-8.45,u-2.3),v+2.95];
      if(k==='thief')return [-6.71,-.19];
      const x=(q.p.buildings[0]?.x||q.p.x-4)-q.p.x;
      return [x*.68+1.81*sin(.54*q.time+q.p.j),-.55+.44*cos(q.time*.56+q.p.j)];
    }
    function nearby(){
      if(e.flight||e.roof.y!==null||g.holding||g.minnow||l.ride||l.rooms?.active||e.cave.active)return;
      const p=Y.at(g.x,g.z,3);
      if(p)return state(p);
    }
    function finish(q,result=1,text){
      if(!q.live)return;
      const {k,p,since}=q,first=!helped.has(k);
      history.set(k,{since,result,text,when:clock(),at:positions(q)});
      if(result===1){
        helped.add(k);
        if(['snow','lamb'].includes(k))send('sound',k==='lamb'?'chime':'bellTower');
        if(['bridge','wood','cart'].includes(k))send('sound','knock');
        if(['cranes','fish','bear'].includes(k))send('sound','wings');
        if(first)l.notebook.note('outpost-'+k,p.label,p.good,0,5);
        e.wind=max(e.wind,first?16:7);
        send('reward',lasting.has(k)?'ruin':p.wet?'road':'partner',first?(lasting.has(k)?4:3):1,{at:g,zone:p.i});
      }else{
        pranks.add(k);send('sound','wings');l.flap=.82;
      }
      task=null;linger=0;seen.add(k);
      send('burst',g,result===1?'gold':'leaf',9);
      send('field',text||p.good,2.52);send('save');
    }
    function call(){
      const q=nearby();if(!q?.live||l.dive)return;
      const {p,k}=q,[x,z]=positions(q),u=g.x-p.x,v=g.z-p.z;
      const d=hypot(x-u,z-v);
      if(k==='bear'&&d<4.85||k==='fox'&&d<4.11||k==='thief'&&d<5.23)return finish(q);
      if(k==='snow'&&q.age>5&&hypot(u-4,v+2.2)<3.2)return finish(q);
      if(k==='flock'&&d<4.3)return u<x?finish(q):finish(q,-1,'羊群受惊，牧犬得重新拢队了');
      if(k==='lost'&&d<5.2&&!q.active){follow(q);return;}
      if(k==='glow'&&hypot(u+4,v+3)<6)return finish(q,-1,'一树萤火被惊散，草丛亮了起来');
      if(d<6.3&&['cranes','fish','picnic','market','circus'].includes(k))return finish(q,-1,{
        cranes:'鹤群提早起飞了',fish:'白鹭惊飞，鱼群钻入水底',picnic:'鸟儿带走了整块面包',market:'一筐果子滚得到处都是',circus:'球滚出场了，观众笑成一片'}[k]);
    }
    function follow(q){
      const [x,z]=positions(q);
      task={since:q.since,start:q.time,x,z};
      send('field',q.k==='lost'?'慢点走，带他去东边的路牌':'慢点走，带羊羔去西侧的圈门',2.6);
    }
    function targets(q){
      const [x,z]=positions(q),{p,k,active,age}=q,points=[];
      function add(word,u,v,range=1.93,verb='help'){
        points.push({x:p.x+u,z:p.z+v,word,label:p.label+' · '+word,range,h:.86,verb,yardAction:k});
      }
      if(k==='flood'&&q.result===1&&q.elapsed>3&&q.age<q.duration&&(!ferry||!ferry.moving)){
        const south=ferry?.z>5;
        add('过渡',-2,south?8.79:1.83,2.16,'ferry');
      }
      if(q.live)switch(k){
        case 'market':add('拾柚',x,z,1.7);break;
        case 'picnic':add('分面包',x,z);break;
        case 'bridge':add(active?'铺桥':'叼板',active?-1.3:4,active?1.82:-1);break;
        case 'linen':add('捞布',x,z);break;
        case 'flood':add('牵渡船',-2,1.21);break;
        case 'lamb':case 'lost':if(!active)add(k==='lamb'?'领羊':'带路',x,z);break;
        case 'race':if(!active)add('起跑',-6,1.81);break;
        case 'cart':add('推车',x-1.32,z);add('拔木楔',x+1.4,z,1.36,'prank');break;
        case 'rock':if(age>5)add('取灯',4,-5.84,1.68);break;
        case 'mill':add('松刹绳',-4,-1.71);break;
        case 'wood':add('撬木',4,-1.66);add('偷手套',-1,-1.35,1.58,'prank');break;
        case 'fire':add(active?'泼水':'提桶',active?4:-5,active?-1.82:-1.34,2.41);break;
        case 'camp':add('扇火',1,0);break;
        case 'circus':add('接球',x,z,2.24);break;
        case 'herbs':add('摇种荚',3,-1.2);break;
      }
      const [a,b]=resident(q);add('打听',a,b,1.99,'talk');return points;
    }
    function actions(list){
      const q=nearby();if(!q)return;
      const points=targets(q);
      // An active prop in reach wins over a conversation with its owner.
      if(points.length>1&&points.some(a=>a.verb!=='talk'&&T.dist(a,g)<a.range))points.pop();
      list.push(...points);
    }
    function use(a){
      const q=nearby();
      if(!q||a.yardAction!==q.k)return;
      const b=targets(q).find(p=>p.word===a.word&&T.dist(p,g)<p.range+.2);
      if(!b)return;
      const {k,active,live,p,time,since}=q;
      g.peck=.47;g.yaw=T.angle(g,b);
      if(b.verb==='talk'){
        const next=q.saved?'':dawn[k]?' · '+dawn[k]:' · 约 '+q.delay+' 秒后再来';
        send('field',live?p.hint:q.activity+next,3.11);return;
      }
      if(b.verb==='ferry'){
        const from=ferry?.z||3.65;
        ferry={moving:true,from,z:from,start:time,dir:from>5?-1:1,since};
        send('sound','splash');return;
      }
      if(!live)return;
      if(b.verb==='prank')return finish(q,-1,k==='wood'?'工人追着手套跑，松鼠趁机溜了':'车子往后滑进了另一处泥坑');
      if(k==='lamb'||k==='lost')return follow(q);
      if(k==='race'||!active&&(k==='bridge'||k==='fire')){
        task={since,start:time};send('sound','pick');
        send('field',k==='race'?'沿旗绳跑过东边的终点':k==='bridge'?'把木板带到岸边的桥桩':'去枯松下泼水',2);return;
      }
      if(k==='circus'&&abs(cos(q.age*PI/3))>.54){
        send('field','球在高处，等它落到两侧',1.69);return;
      }
      if(k==='camp'||k==='herbs'){l.flap=.99;send('sound','wings');}
      if(k==='camp')firepit.doused=0;
      if(k==='fire'||k==='linen'||k==='flood')send('sound','splash');
      finish(q);
    }
    function tick(dt){
      const [period,start,duration]=cycles.camp;
      if((clock()-start+period)%period>=duration)firepit.doused=.25;
      if(ferry){
        const at=clock()-ferry.start;
        if(e.flight||l.ride||T.dist(g,wharf)>15||schedule(wharf,clock()).since!==ferry.since)ferry=null;
        else if(ferry.moving){
          const f=T.smooth(0,2.8,at);
          ferry.z=ferry.from+ferry.dir*3.36*f;
          g.route=[];g.speed=0;g.x=wharf.x-2;
          g.z=wharf.z+ferry.z;g.yaw=ferry.dir>0?0:PI;
          if(at>=2.8){
            ferry.moving=false;g.z=wharf.z+(ferry.dir>0?8.78:1.72);
            send('sound','splash');send('save');
          }
        }
      }
      const p=Y.at(g.x,g.z,10);
      if(p!==focus){
        task=null;linger=nearTime=0;focus=p;heard=null;
      }
      if(!p)return;
      const k=p.key,q=state(p),u=g.x-p.x,v=g.z-p.z,d=hypot(u,v);
      if(!seen.has(k)&&d<17){
        seen.add(k);send('field',p.label,1.66);send('save');
      }
      if(q.live&&q.age<5&&heard!==q.since&&['snow','rock','fire'].includes(k)){
        heard=q.since;send('sound','clatter');
      }
      if(!q.live||e.flight||e.roof.y!==null||g.holding||g.minnow||l.ride||l.frolic?.carry){
        task=null;linger=0;return;
      }
      const a=q.active;
      if(task&&!a)task=null;
      if(d>12){task=null;linger=0;return;}
      nearTime+=dt;
      if(nearTime>=1.85&&nearTime-dt<1.85&&
        ['bear','fox','thief','cranes','glow','snow','fish','flock'].includes(k))send('field',p.hint,2.46);
      if(a){
        if(k==='lamb'||k==='lost'){
          const r=hypot(u-a.x,v-a.z);
          if(r>6.7){task=null;send('field','走得太快，没跟上',1.64);return;}
          if(r>1.12){
            const speed=min(r-1.12,dt*(k==='lost'?2.84:3.55))/r;
            const x=a.x+(u-a.x)*speed,z=a.z+(v-a.z)*speed;
            if(!map.blocked(p.x+x,p.z+z,true,.23)){a.x=x;a.z=z;}
          }
          if(hypot(a.x-(k==='lost'?6:-5),a.z-1)<1.63)finish(q);
        }else if(k==='race'){
          if(q.time-a.start>4.71){task=null;send('field','跑手先到了，再试一次',1.64);}
          else if(u>5.94&&abs(v-1.76)<2.28)finish(q);
        }
      }
      if(k==='glow'||k==='cranes'){
        const close=k==='glow'?hypot(u+4,v+3)<4.61:v<2.3&&v>-.51&&abs(u)<5.7&&q.age>8;
        linger=close&&g.quiet&&g.speed<.32?linger+dt:0;
        if(linger>=2.25)finish(q);
      }
      if(k==='fish'&&l.dive>0&&abs(u)<4.21&&abs(v-5.28)<1.8)finish(q);
      if(k==='fire'&&hypot(u-4,v+3)<1.42&&!e.road.heat&&!e.road.lock)e.road.ignite();
    }
    function obstruction(x,z,m){
      const p=Y.at(x,z);
      if(p?.key!=='rock'||abs(x-p.x-4)>1.3+m||abs(z-p.z+3.4)>.46+m)return false;
      const q=state(p);
      return !q.saved&&q.age<4.65;
    }
    function deck(x,z){
      const p=Y.at(x,z,2);
      if(p===wharf&&ferry&&abs(x-p.x+2)<1.43&&abs(z-p.z-ferry.z)<.52)return level()+.39;
      if(p&&crossing(p,x,z)&&helped.has(p.key))return p.base+.093;
      return null;
    }
    function save(){
      return {ferry:ferry&&{...ferry},seen:[...seen],helped:[...helped],pranks:[...pranks],results:[...history],
        task:task&&focus?{...task,key:focus.key}:null};
    }
    function restore(data){
      history.clear();seen.clear();helped.clear();pranks.clear();
      focus=task=heard=null;linger=nearTime=0;
      for(const p of Y.list){
        const k=p.key;
        if(Array.isArray(data?.seen)&&data.seen.includes(k))seen.add(k);
        if(Array.isArray(data?.helped)&&data.helped.includes(k))helped.add(k);
        if(Array.isArray(data?.pranks)&&data.pranks.includes(k))pranks.add(k);
      }
      if(Array.isArray(data?.results))for(const item of data.results){
        if(!Array.isArray(item))continue;
        const [k,h]=item;
        if(seen.has(k)&&h&&[1,-1].includes(h.result)&&Number.isFinite(h.since)&&Number.isFinite(h.when)&&h.when<=clock())
          history.set(k,{result:h.result,since:h.since,when:h.when,at:Array.isArray(h.at)&&h.at.length===2&&h.at.every(v=>Number.isFinite(v)&&abs(v)<18)?h.at:null,text:typeof h.text==='string'?h.text.slice(0,45):''});
      }
      const f=data?.ferry;
      ferry=null;
      if(f&&[1,-1].includes(f.dir)&&Number.isFinite(f.start)&&f.start<=clock()&&T.dist(g,wharf)<15&&
         f.since===schedule(wharf,clock()).since&&history.get('flood')?.result===1){
        const from=f.dir>0?3.65:7.01;
        ferry={from,dir:f.dir,start:f.start,since:f.since,moving:!!f.moving,z:from+f.dir*3.36*T.smooth(0,2.8,clock()-f.start)};
      }
      const a=data?.task,p=Y.at(g.x,g.z,10);
      if(a&&p?.key===a.key&&p&&state(p).live&&a.since===state(p).since&&Number.isFinite(a.start)&&a.start<=clock()&&
         (['race','fire','bridge'].includes(a.key)||['lamb','lost'].includes(a.key)&&Number.isFinite(a.x+a.z)&&abs(a.x)<16&&abs(a.z)<16)){
        focus=p;task={since:a.since,start:a.start,x:a.x,z:a.z};
      }
    }
    return {seen,helped,pranks,aboard:()=>!!ferry?.moving,level,wharf,firepit,obstruction,state,positions,resident,actions,use,call,tick,deck,save,restore};
  };
})(globalThis.Trail);
