// Cross-country flight. Air currents, routes and perch coordinates are shared
// by the simulation, atlas and renderer. Only discoveries survive a reload.
(function(T){
  'use strict';
  const W=T.wild,{min,max,abs,hypot,sin,cos,PI}=Math,{dist,clamp,smooth}=T,angle=(u,v)=>T.angle(u,v);
  const trail=id=>W.trailSites.find(p=>p.id===id);
  // Shorelines and clearings are not interchangeable. Each approach
  // fans out onto five dry, surveyed pads with a passage for the player.
  const perches=[
    [[3.5,5.27],[-2.61,5.46],[1.79,6.85],[-4.31,3.81],[-.81,8]],
    [[3.11,5.85],[2.39,3.58],[.17,7.75],[-1.92,3.56],[-2.42,8.53]],
    [[3.94,1.72],[-2.71,2.05],[2.88,4.54],[-4.31,4.61],[.68,6.84]],
    [[1.43,10],[2.8,6.6],[-2.1,8.8],[3.69,3.82],[-4.34,7.14]],
    [[-3.2,4.3],[-.54,6.7],[-2.14,1.72],[2.1,7.86],[2.84,2.82]],
    [[-2.9,7.4],[.4,8.8],[-3.84,5.16],[3.3,8.9],[2.87,5.41]],
    [[3.37,1.71],[-2.83,2.37],[2.64,4.58],[-4.31,4.71],[.44,6.8]],
    [[3.28,1.93],[-2.7,3.17],[2.04,6.08],[-4.31,5.42],[-1.2,7.58]]
  ];
  const regions=[
    [270,-103,'羽纹林','柚木桩从高处看像一根羽毛。绕着它盘旋，听哪一头是空的。','空芯哨','oriole','0-1-2'],
    [W.towns[1].lodge.x,W.towns[1].lodge.z,'屋脊来信','邮所高处有封没寄出的信。先停在屋脊，再解绳。','枫糖橙围巾','magpie','1-1-2'],
    [trail('2-1-1').x,trail('2-1-1').z,'逆游的银鳞','低飞掠过瀑布前的泉池，顺着跳鱼找水底的蚌。','凫水起飞','egret','2-1-2'],
    [-182,252,'暮角草场','黄昏顺着蹄印找白鹿。轻步接近，停下来等它低头。','白鹿归群','kestrel','3-1-2'],
    [-336,43,'合影石窟','正午两片石影合到门前时，在石门外叫醒回声。','常明风井','swallow','4-1-2'],
    [-211,-96,'雨帘磨坊','溪流从旧水渠落下，贴地穿过水帘，看看背后的窗。','点亮老磨坊','pecker','5-1-1'],
    [W.ways[19].x,W.ways[19].z+6,'蓝冰琴湖','雪峰深处的浅湖结冰后，循冰花从大到小滑过三道裂纹。','冰川青围巾','crane','6-3-1'],
    [182,-152,'守夜花','月亮升起时来照看它。连续三夜，它才会结一枚果实。','长明花圃','sunbird','7-1-1']
  ].map(([x,z,title,hint,gift,bird,id],i)=>{
    const p=trail(id),d=hypot(x-p.x,z-p.z);
    const start={x:p.x,z:p.z+5,i,trailStop:true,field:true,label:'候鸟 · '+title,id:'flock-'+i};
    const end={x,z:z+[4,5,3,7,4,6,3,4][i],i,trailStop:true,field:true,label:title,id:'hide-'+i};
    return {i,x,z,title,hint,gift,bird,start,end,pads:perches[i],d:dist(start,end),bend:min(27,d*.16)*(i%2?-1:1)};
  });
  // Post coach, ore tram and produce wagon. Follow existing surveyed, dry
  // sections only. The same arc length drives wheel spin and rider position.
  const services=[[0,30,209,6.4,'蜂园邮车',0],[18,36,285,9.4,'琥珀矿车',4],[10,41,140,4.6,'牧场货车',3]]
    .map(([id,from,to,speed,label,i],j)=>({j,from,to,speed,label,i,road:W.roadNet.spans.filter(p=>p.id===id)}));
  function point(line,d){
    const p=line.road.find(s=>s.mileage+s.d>=d)||line.road.at(-1),t=clamp(d-p.mileage,0,p.d);
    return {x:p.x+t*p.c,z:p.z+t*p.b};
  }
  function timetable(line,time,observer,floor=T.floor){
    const ramp=1.14,span=line.to-line.from,run=span/line.speed+ramp,half=run+3.8;
    const t=(time+line.j*9)%(2*half),out=t<half,k=t%half;
    // Integrate a trapezoidal speed curve so the axles and their passenger
    // coast into a station instead of dropping to zero velocity in one tick.
    const d=k<ramp?.5*k*k*line.speed/ramp:k>run-ramp?
      span-.5*max(0,run-k)**2*line.speed/ramp:(k-.5*ramp)*line.speed;
    const m=out?line.from+d:line.to-d,p=point(line,m);
    if(observer&&dist(p,observer)>86)return p;
    const yaw=angle(point(line,m-1.24),point(line,m+1.24)),cs=cos(yaw),sn=sin(yaw);
    const wheels=[],tram=line.j===1;
    // Sample the curve on both rails at exactly the same cross sections
    // used to build the sleepers. Each wheel has its own suspension travel.
    for(const s of [-1,1])for(const k of [-1,1]){
      let x=s*.795,z=k*.95,h;
      if(tram){
        const u=m+z,a=line.from-3+.8*Math.floor((u-line.from+3)/.8);
        const q=rail(line,a,s,floor),r=rail(line,a+.8,s,floor),v=(u-a)/.8;
        const dx=q.x+v*(r.x-q.x)-p.x,dz=q.z+v*(r.z-q.z)-p.z;
        x=cs*dx-sn*dz;z=sn*dx+cs*dz;h=q.h+v*(r.h-q.h)+.055;
      }else h=floor(p.x+x*cs+z*sn,p.z+z*cs-x*sn);
      wheels.push({x,z,h});
    }
    const [bl,fl,br,fr]=wheels.map(q=>q.h);
    const pitch=Math.atan2(bl+br-fl-fr,3.8),roll=Math.atan2(br+fr-bl-fl,3.18);
    const y=(bl+fl+br+fr)*.25;
    return {...p,yaw,y,pitch,roll,wheels,
      deck:(tram?1.34:2.12)/(cos(pitch)*cos(roll)),m,
      turn:PI*((out?0:1)+smooth(run+.3,run+3.48,k)),waiting:k>=run};
  }
  function rail(line,m,s,floor){
    const p=point(line,m),yaw=angle(point(line,m-.84),point(line,m+.84));
    const x=p.x+s*.79*cos(yaw),z=p.z-s*.79*sin(yaw);
    return {x,z,h:floor(x,z)+.063};
  }
  function deckHeight(c,x,z){
    const dx=x-c.x,dz=z-c.z,u=dx*cos(c.yaw)-dz*sin(c.yaw),v=dx*sin(c.yaw)+dz*cos(c.yaw);
    return c.y+c.deck+u*Math.tan(c.roll)/cos(c.pitch)-v*Math.tan(c.pitch);
  }
  for(const line of services){
    line.stations=[line.from,line.to].map(d=>{
      const p=point(line,d),yaw=Math.atan2(p.x-point(line,d-1).x,p.z-point(line,d-1).z);
      return {x:p.x-2.05*cos(yaw),z:p.z+2.05*sin(yaw),yaw,d};
    });
    line.stop={...point(line,line.from),i:line.i,trailStop:true,field:true,label:line.label,id:'coach-'+line.j};
  }
  const winds=[...W.trailSites.filter(p=>p.kind==='spring'||p.arch).map(p=>({x:p.x+ (p.arch?p.sign*7:0),z:p.z-5,i:p.i,r:p.arch?8:6,force:p.arch?5.5:4.4})),
    ...[10,11,12,18,19].map(n=>{const p=W.ways[n];return {x:p.x+(n===18?1:7),z:p.z-(n===18?8:4),i:p.i,r:11,force:7.6};})];
  const portals=[...W.trailSites.filter(p=>p.arch).map(p=>({x:p.x,z:p.z,r:1.64,span:1.18,id:p.id,kind:'岩门',ice:p.kind==='ice'})),
    ...[1,4,10,15].map((n,j)=>({x:W.ways[n].x,z:W.ways[n].z-5,r:[1.32,4.2,3.08,1.32][j],
      span:2,id:'pass-'+n,kind:['榕根','悬桥','巨拱','杉门'][j],bridge:n===4})),
    {x:regions[5].x,z:regions[5].z,r:1.93,span:.58,id:'veil',kind:'水帘'}];
  const mill=regions[5],sun=regions[4];
  mill.base=T.floor(mill.x,mill.z);sun.base=T.floor(sun.x,sun.z);
  const race={x:mill.x,z:mill.z+1.85,y:mill.base-.21};
  // A shallow cut for the mill pool. Its hidden rim and the bank share the
  // same height. The western shoulder carries the spring and its stone race.
  function grade(x,z,h){
    if(abs(x-mill.x)<15&&abs(z-mill.z)<13){
      const u=x-mill.x,v=z-mill.z;
      const pad=1-smooth(5.4,10.8,max(abs(u),abs(v+2)*.84));
      const r=hypot((u+.23*sin(v*1.65))/3.38,(v-1.85)/2.31);
      const bowl=(1-smooth(.57,1.07,r))*.98;
      const shoulder=5.38*(1-smooth(.48,1.32,hypot((u+7.68)/4.39,(v+.74)/4.63)));
      // The buckets sweep a 2.9 m circle beside the building. Cut the
      // bed back far enough for the interpolated ground between vertices.
      const recess=smooth(0,1.55,max(-u-5.35,abs(v+2.45)-.96));
      return h+(mill.base-h)*pad-bowl+shoulder*recess;
    }
    if(abs(x-sun.x)<11&&abs(z-sun.z)<10){
      const d=max(abs(x-sun.x),abs(z-sun.z+1.51)*1.25);
      return h+(sun.base-h)*(1-smooth(5.74,10,d));
    }
    return h;
  }
  function level(x,z){
    return abs(x-race.x)<=3.97&&abs(z-race.z)<=2.78?race.y:null;
  }
  // Measured footprints also support landings on the lintel and mill.
  function structure(x,z){
    let u=abs(x-regions[5].x),v=z-regions[5].z;
    if(u<6&&abs(v)<9){
      const base=mill.base;
      if(x-mill.x< -2.16&&x-mill.x> -5.1&&v< -1&&v> -3.55){
        if(v> -1.93&&abs(x-mill.x+4.26)<.47)return base+4.82;
        return base+1.57+Math.sqrt(max(0,1.46**2-(x-mill.x+3.63)**2));
      }
      if(abs(x-mill.x-1.67)<.43&&abs(v+6.97)<.43)return base+5.39;
      if(u<3.15&&abs(v+5.93)<2.32)return base+4.94-.55*u;
      if(u<4.51&&abs(v)<1.07)return base+(u<2.25?4.92:5.24);
    }
    u=abs(x-regions[4].x);v=z-regions[4].z;
    if(u<5.5&&abs(v)<5){
      const base=sun.base;
      if(abs(u-3.85)<1.17&&abs(v+.84)<1.12)return base+(abs(u-3.85)<.45?5.98:4.87);
      if(u<2.7&&abs(v+2.1)<1.1)return base+1.87+Math.sqrt(max(0,1.93**2-u*u));
    }
    return -Infinity;
  }
  function headroom(x,z){
    // Lift before reaching the eaves. The deliberate low flight through
    // the wheelhouse portal is handled separately by roofs.tick.
    if(abs(x-mill.x)<18&&abs(z-mill.z)<18){
      const r=hypot(max(0,abs(x-mill.x)-4.5),max(0,abs(z-mill.z+3.52)-4.72));
      return mill.base+6.31-12*smooth(0,11.5,r);
    }
    if(abs(x-sun.x)<18&&abs(z-sun.z)<16){
      const r=hypot(max(0,abs(x-sun.x)-4.92),max(0,abs(z-sun.z+1.36)-2.32));
      return sun.base+6.83-12*smooth(0,11.5,r);
    }
    return -Infinity;
  }
  function solid(x,z,m=.28){
    if(abs(x-regions[4].x)>7&&abs(x-regions[5].x)>7)return false;
    const p=regions[5];
    if(abs(x-p.x)<2.34&&abs(z-p.z)<1.08)return false;
    for(const dx of [-m,m])for(const dz of [-m,m])if(structure(x+dx,z+dz)>-Infinity)return true;
    return false;
  }
  // Leave the working footprints and the birds' landing pads clear.
  // Keep an uneven edge where the tall field grass meets a clearing.
  const radii=[6.15,0,0,4.4,5.32,6.84,3.08,3.49];
  function reserved(x,z,m=0){
    if(abs(x)>360+m||z>277+m||z< -174-m&&abs(z-regions[6].z)>12+m)return false;
    for(const p of regions){
      const u=x-p.x,v=z-p.z;
      if(abs(u)>14+m||abs(v)>12+m)continue;
      if(abs(u)<2.45+m&&abs(z-p.end.z)<1.69+m)return true;
      for(const [a,b] of p.pads)if(abs(u-a)<1.24+m&&abs(v-b)<1.24+m)return true;
      if(p===mill&&u<0&&hypot(u+7.68,v+.74)<5.33+m)return true;
      const r=radii[p.i];
      if(r&&hypot(u,v+(p===mill?2:0))<r+m+.36*sin(u*1.5+v))return true;
    }
    return false;
  }
  W.skyRoutes={headroom,reserved,regions,services,point,portals,winds,timetable,rail,deckHeight,structure,solid,grade,level,race};
  function curve(p,t){
    const {start:a,end:b}=p,u=b.x-a.x,v=b.z-a.z,w=p.bend*sin(PI*t)/p.d;
    return {x:a.x+u*t+v*w,z:a.z+v*t-u*w};
  }
  T.aerial=function(ctx){
    const {g,e,l,map,clock,send}=ctx,air=e.air,roof=e.roof;
    const seen=new Set(),crossed=new Set(),flown=new Set(),tickets=new Set(),shoals=[];
    const cars=services.map(line=>({line,...timetable(line,0)}));
    const a=e.aerial={roost:null,scatter:[],seen,flown,crossed,tickets,shoals,cars,ride:null,follow:null,arrival:null,subject:null,scan:0};
    const lore=a.lore=T.skyLore(ctx,a);
    let boarding=null,grace=0,dismount=0,stage=null,skim=0,reach=0,chirped=-1,windTime=0,firstDip=true;
    const clear=()=>!g.holding&&!g.minnow&&!l.ride&&!l.rooms.active&&!l.rooms.ride&&!l.journeys.voyage&&!e.cave.active;
    function gust(x,z){
      let force=0;
      for(const w of winds){
        if(abs(x-w.x)>w.r||abs(z-w.z)>w.r)continue;
        force=max(force,w.force*(1-smooth(w.r*.35,w.r,hypot(x-w.x,z-w.z))));
      }
      if(lore.done.has(4))force=max(force,8*(1-smooth(2,7,dist(g,regions[4]))));
      return force;
    }
    function opening(x,z){
      if(!e.flight||air.low<.61&&!stage)return;
      const p=stage?.p||portals.find(q=>abs(q.x-x)<q.r+2&&abs(q.z-z)<12);
      if(p?.id==='veil'&&z-p.z< -2.92)return;
      if(!p||abs(x-p.x)>p.r+1.5||abs(z-p.z)>11||p.ice&&!l.trails.done.has(p.id))return;
      return p;
    }
    function cross(){
      const p=opening(g.x,g.z);
      if(!p||abs(g.x-p.x)>p.r||roof.y-map.floor(g.x,g.z)>1.78){stage=null;return;}
      const v=g.z-p.z;
      if(p.id==='veil'&&v< -2.84){stage=null;return;}
      if(!stage&&abs(v)>p.span&&abs(v)<7)stage={p,sign:Math.sign(v)};
      if(!stage||stage.sign*v>=-p.span)return;
      stage=null;
      if(p.id==='veil')lore.soak();
      if(crossed.has(p.id))return;
      crossed.add(p.id);e.surge=max(e.surge,3.7);
      send('sound',p.id==='veil'?'splash':'wings');send('burst',g,'leaf',7);
      send('reward','ring',2,{at:g});l.notebook.note('gate-'+p.id,'穿过'+p.kind,'收低翅膀，从另一边跃出');
      send('save');
    }
    function dip(dt){
      for(let j=shoals.length-1;j>=0;j--)if((shoals[j].age+=dt)>1.26)shoals.splice(j,1);
      skim=max(0,skim-dt);
      if(!air.skim||!map.wet(g.x,g.z)||g.speed<2)return;
      if(dist(g,regions[2])<2.7)lore.fish();
      if(skim>0)return;
      skim=.84;
      const y=map.floor(g.x,g.z);
      for(let j=-1;j<=1;j++){
        const yaw=g.yaw+j*1.14,x=g.x+sin(yaw)*.65,z=g.z+cos(yaw)*.65;
        if(map.wet(x,z)&&map.wet(x+sin(yaw)*1.7,z+cos(yaw)*1.7))shoals.push({x,z,y,yaw,age:-.09*(j+1)});
      }
      send('burst',g,'blue',5);send('sound',firstDip?'splash':'bubble');firstDip=false;
    }
    function flock(p,t){
      const f=a.follow,b=p.start,k=t*.75+p.i;
      const x=b.x+sin(k)*5,z=b.z+cos(k)*5,yaw=k+PI/2;
      if(f&&p===f.p){
        // Peel out of the circle on a tangent. Unwrap the heading so the
        // outside of the V does not whip around when crossing north.
        const u=min(1,(f.d+5)/p.d),q=curve(p,u),w=smooth(0,1.64,t-f.started);
        const turn=angle(curve(p,u-.02),q)-f.bearing;
        const heading=f.bearing+Math.atan2(sin(turn),cos(turn));
        return {x:x+(q.x-x)*w,z:z+(q.z-z)*w,yaw:yaw+w*(heading-yaw),bank:.39-.31*w,approach:smooth(13,0,p.d-f.d)};
      }
      if(flown.has(p.i)&&dist(g,p.end)<36){
        const elapsed=a.arrival?.p===p?t-a.arrival.time:6;
        return {...p.end,yaw:angle(curve(p,.98),p.end),elapsed,bank:.08,approach:1};
      }
      return {x,z,yaw,bank:.39};
    }
    // A startled flock keeps going until the player leaves the clearing.
    // This is local movement, never part of a fast-travel checkpoint.
    function flush(){
      if(a.roost&&dist(g,a.roost.end)>36){a.roost=null;a.scatter=[];}
      if(e.flight||!flown.size)return;
      const p=a.roost||regions.find(q=>flown.has(q.i)&&dist(g,q.end)<16);
      if(!p)return;
      a.roost=p;
      for(let k=0;k<p.pads.length;k++){
        if(a.scatter[k])continue;
        const [x,z]=p.pads[k],dx=p.x+x-g.x,dz=p.z+z-g.z;
        if(hypot(dx,dz)<(g.honk>0?9:g.rush?3:1.81))
          a.scatter[k]={time:clock(),yaw:Math.atan2(dx,dz)};
      }
    }
    function detach(){
      boarding=null;grace=0;
      if(a.ride){dismount=1.6;a.ride=null;roof.on=false;e.flight=true;e.still=0;l.flap=.86;}
      a.follow=null;
    }
    function enter(){
      e.pin=e.returnTo=e.detour=null;g.route=[];e.prepare(g);e.still=0;
      air.orbit=false;air.low=air.bank=0;
    }
    function board(car){
      enter();a.follow=null;a.ride=car;reach=0;grace=.46;
      boarding={x:g.x,z:g.z,yaw:g.yaw,y:roof.y??map.floor(g.x,g.z)};l.flap=.58;
      e.flight=false;roof.reset();perch(car);
      send('sound','knock');send('field','搭上'+car.line.label+' · 展翅离车',2.3);
    }
    function perch(car){
      const f=smooth(0,.39,reach),w=1-f;
      const target=car.yaw+car.turn,delta=(boarding.yaw??target)-target;
      Object.assign(g,{x:car.x*f+boarding.x*w,z:car.z*f+boarding.z*w,yaw:target+w*Math.atan2(sin(delta),cos(delta)),speed:0});
      roof.on=true;roof.y=(car.y+car.deck)*f+boarding.y*w+sin(f*PI)*.67;roof.fall=0;
    }
    function mount(){
      if(a.ride){detach();return true;}
      if(!clear())return false;
      const car=!dismount&&cars.find(c=>dist(g,c)<(e.flight?3.1:1.95));
      if(car){board(car);return true;}
      if(!e.flight&&lore.done.has(2)&&map.wet(g.x,g.z)&&l.dive<=0&&g.speed>1.4&&W.edge(g.x,g.z)>0){
        e.flight=true;e.still=0;l.flap=1;send('sound','wings');send('burst',g,'blue',7);return true;
      }
      return false;
    }
    function control(dt,manual,move){
      if(!a.ride&&!a.follow)return false;
      grace=manual?max(0,grace-dt):0;
      if(manual&&!grace||g.route.length||!clear()){detach();return false;}
      if(a.ride)return true;
      const f=a.follow;
      if(!f)return false;
      if(!e.flight||air.hold){a.follow=null;return false;}
      const target=curve(f.p,min(1,f.d/f.p.d)),d=dist(g,target);
      if(d<2.6)f.d=min(f.p.d,f.d+dt*12.7);
      if(f.d===f.p.d&&dist(g,f.p.end)<1.3){
        a.arrival={p:f.p,time:clock()};a.roost=null;a.scatter=[];
        a.follow=null;flown.add(f.p.i);seen.add(f.p.i);
        send('sound','chirp');send('field',f.p.title+' · 归巢捷径已记下',2.4);
        l.notebook.note('migrant-'+f.p.i,'跟着候鸟 · '+f.p.title,'雁行尽头的栖息地');send('save');
        return true;
      }
      const q=curve(f.p,f.d/f.p.d);
      move(g,q.x-g.x,q.z-g.z,dt,16);
      return true;
    }
    function near(){
      if(!clear()||a.follow)return;
      const prompt=(p,word,action,range,h=1)=>({x:p.x,z:p.z,label:p.title||p.line?.label||word,skyAct:action,range,word,h});
      if(a.ride)return prompt(g,'离车','off',2);
      for(const c of cars)if(!dismount&&!roof.on&&dist(g,c)<(e.flight?4.3:1.95))return prompt(c,'搭车',c,4.4,c.deck);
      if(e.flight||!roof.on)for(const p of regions)if(dist(g,p.start)<(e.flight?22:3.4))return prompt(p.start,'伴飞',p,23,4.6);
      return lore.near();
    }
    function use(p){
      if(!p||near()?.skyAct!==p.skyAct)return;
      const q=p.skyAct;
      if(q==='off'){detach();return;}
      if(q.line){board(q);return;}
      if(q.start){
        enter();grace=.51;e.flight=true;
        const started=clock(),yaw=started*.75+q.i+PI/2,delta=angle(q.start,curve(q,.02))-yaw;
        a.follow={p:q,d:0,started,bearing:yaw+Math.atan2(sin(delta),cos(delta))};
        l.flap=1;send('sound','chirp');return;
      }
      lore.use(q);
    }
    function tick(dt){
      const time=clock();dismount=max(0,dismount-dt);
      for(const c of cars)Object.assign(c,timetable(c.line,time,g,a.surface));
      if(a.ride){
        const c=a.ride;perch(c);reach+=dt;
        if(reach>3.6&&!tickets.has(c.line.j)&&!c.waiting){
          tickets.add(c.line.j);l.notebook.note('ride-'+c.line.j,c.line.label+'的车票','第一次停在行进的车顶');
          send('reward','road',2,{at:g});send('save');
        }
      }
      cross();dip(dt);flush();
      if(!e.flight)a.follow=null;
      a.scan=clamp(a.scan+dt*(air.orbit?.81:-1.45),0,1);
      if(!a.scan)a.subject=null;
      else if(!a.subject){
        a.subject=regions.find(p=>dist(g,p)<22&&!lore.done.has(p.i));
        if(!a.subject)for(const q of e.fauna.active.values()){
          if(q.visibility>.43&&dist(g,q)<12){a.subject=q;break;}
        }
        if(!a.subject)a.subject=W.trailAt(g.x,g.z,14,true);
      }
      windTime=max(0,windTime-dt);
      if(e.flight&&air.lift>2.8&&windTime===0&&gust(g.x,g.z)>2){
        windTime=4;e.wind=max(e.wind,5);send('sound','wings');send('burst',g,'leaf',8);
      }
      for(const p of regions){
        if(dist(g,p.start)<30&&chirped!==p.i){chirped=p.i;send('sound','chirp');}
        if(!seen.has(p.i)&&dist(g,p)<(a.scan>.7?48:15)){
          seen.add(p.i);send('field',p.title+' · '+p.hint,3.6);send('save');
        }
      }
      lore.tick(dt);
    }
    function save(){return {perch:a.ride?.line.j,seen:[...seen],flown:[...flown],tickets:[...tickets],crossed:[...crossed],...lore.save()};}
    function restore(data){
      const q=data||{};
      for(const [set,key,valid] of [[seen,'seen',regions.map(p=>p.i)],[flown,'flown',regions.map(p=>p.i)],
        [tickets,'tickets',[0,1,2]],[crossed,'crossed',portals.map(p=>p.id)]]){
        set.clear();if(Array.isArray(q[key]))for(const id of q[key])if(valid.includes(id))set.add(id);
      }
      a.roost=null;a.scatter=[];
      a.arrival=a.subject=a.follow=a.ride=boarding=stage=null;grace=0;shoals.length=0;a.scan=skim=dismount=0;lore.restore(q);
      for(const c of cars)Object.assign(c,timetable(c.line,clock(),null,a.surface));
      const c=Number.isInteger(q.perch)&&cars[q.perch];
      if(c&&dist(g,c)<1.7&&!e.flight&&clear()){
        a.ride=c;reach=.4;boarding={x:c.x,y:c.y,z:c.z};perch(c);
      }
    }
    return Object.assign(a,{near,use,tick,control,gust,opening,mount,detach,flock,save,restore});
  };
})(globalThis.Trail);
