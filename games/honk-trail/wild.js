// All distances, from the goose's stride to the survey grid, are in metres.
(function(T){
  'use strict';
  const {abs,max,min,sin,cos,hypot,PI,floor}=Math,{smooth,dist}=T;
  const X=2500,Z=2000,edge=(x,z)=>max(abs(x)-38,abs(z)-26);
  const inside=(x,z)=>abs(x)<=X&&abs(z)<=Z;
  const regions=[
    // Homeward edge, signature destination, sky ink, sod, tree, name of gift
    ['蜜柚原','金蜜风车',2134,92,0xeeb14b,0xb1c65b,'Tree1Root','蜜糖顺风'],
    ['红枫坞','枫叶邮亭',1576,1458,0xe47847,0xc1ae56,'Tree0Root','落叶信使'],
    ['白鹭泽','水镜浮灯',-148,1735,0x60bec6,0x7fc483,'Tree0Root','白鹭水蹼'],
    ['霞草甸','晚霞牧铃',-1748,1360,0xcf7198,0xb5bd63,'Tree1Root','铃声加速'],
    ['琥珀峡','琥珀石门',-2224,-126,0xe49052,0xd9ac65,'TreeFir','岩坡疾跑'],
    ['松雾岭','高松回声台',-1536,-1495,0x58ada0,0x619875,'TreeFir','林间轻步'],
    ['雪绒峰','星雪灯塔',106,-1762,0x83b9eb,0xd3e4db,'TreeFir','雪峰长翼'],
    ['蓝花谷','蓝花天文钟',1788,-1440,0x9481ce,0x88ac94,'Tree0Root','花谷寻宝']
  ].map(([name,title,x,z,color,grass,tree,gift],i)=>({name,title,x,z,color,grass,tree,gift,i}));
  // Let ridges and inlets interrupt the borders. The meadow shader uses
  // the same two displacements and interpolates the colour across the pass.
  const benefits=['风羽顺风延长至 20 秒','穿环疾风延长 3 秒','游水加速 67%','完成活动多获 10 秒顺风',
    '野外陆地移速提高 21%','野外轻步加速 60%','飞行速度提高 5 米每秒','风羽拾取范围扩大到 4.2 米'];
  regions.forEach(r=>r.benefit=benefits[r.i]);
  function bearing(x,z){
    const w=smooth(35,780,hypot(x,z));
    return Math.atan2(z+w*(143*sin(x*.0051)+55*sin(z*.012+x*.024)),
      x+w*(142*sin(z*.0062)+62*cos(x*.015-z*.022)))*4/PI+8;
  }
  const sector=(x,z)=>floor(bearing(x,z)+.5)%8;
  // A patch of transition habitat, shared by snow, tree colour and the
  // ground shader. Sector ownership itself stays unambiguous for saves.
  const habitat=(x,z)=>bearing(x,z)+.019*sin(.158*x+.104*z)+.013*cos(.067*x-.192*z);
  const bandAt=(x,z)=>.138+.128*(1-smooth(180,820,hypot(x,z)));
  function climate(x,z,i){
    const a=habitat(x,z),band=bandAt(x,z);
    const gap=abs(a-i-8*Math.round((a-i)/8));
    return 1-smooth(.5-band,.5+band,gap);
  }
  // Blend tree density per tile, then choose each tree individually.
  const density=[9,13,6,8,4,17,8,11];
  function woodsAt(x,z,seed){
    const a=habitat(x,z),k=floor(a),band=bandAt(x,z);
    const t=smooth(.5-band,.5+band,a-k);
    const left=k%8,right=(k+1)%8;
    return seed===undefined?Math.round(density[left]*(1-t)+density[right]*t):seed<t?right:left;
  }
  function rise(x,z,y){
    if(y<.16||edge(x,z)<16)return 0;
    const ridge=sin(.121*x+.087*z+1.13*sin(z*.097))+.69*cos(.185*z-.053*x)+.35*sin(.236*x+.173*z);
    return smooth(.16,2.34,y)*smooth(16,59,edge(x,z))*
      (1.19*smooth(.11,1.78,ridge)-.54*smooth(.1,1.75,-ridge));
  }
  const terraces=new Map(),zoneKey=(x,z)=>floor(x/16)*1024+floor(z/16);
  function terrace(p){
    const size=p.kind==='riddle'?5.55:p.kind==='haven'?11:p.kind==='summit'?7:p.kind==='ball'||p.kind==='cart'?5.5:1.5;
    const radius=size+(p.kind==='haven'?9:5.5),h=p.riddle===2?.32:p.kind==='haven'&&p.i===2?.19:base(p.x,p.z);
    for(let i=floor((p.x-radius)/16);i<=floor((p.x+radius)/16);i++){
      for(let j=floor((p.z-radius)/16);j<=floor((p.z+radius)/16);j++){
        const id=i*1024+j;
        if(!terraces.has(id))terraces.set(id,[]);
        terraces.get(id).push({p,size,radius,h});
      }
    }
  }
  function random(a,b,salt=0){
    let v=Math.imul(a,15485863)^Math.imul(b,287017745)^Math.imul(salt,0x9e3779b9);
    return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};
  }
  // A slow ridge line with low saddles, flooded flats and crests. The 8
  // signature sites sit on dry promontories, approached from several sides.
  function base(x,z){
    const d=hypot(x,z),s=smooth(92,480,d);
    const basin=sin(.006*x+.009*z)+cos(.013*x-.004*z)+sin(.025*z+.005*x)*.57;
    const south=smooth(100,1100,z-abs(x)*.56),north=smooth(100,1150,-z-abs(x)*.68);
    const crest=1-abs(sin(x*.014+z*.008+sin(z*.021)*.48));
    const valley=sin(x*.046+sin(.023*z)*2.1)*cos(z*.054-x*.021);
    const bank=5.6+2.1*sin(x*.044+z*.022)+1.39*cos(z*.078-x*.034);
    let y=bank+(1.05+1.78*s)*valley+.39*sin(.136*x+.075*z)*cos(.11*z);
    y+=s*(5+basin*6.4+crest*crest*(5+12*north)+19*north-8*south);
    const r=regions[sector(x,z)],h=hypot(x-r.x,z-r.z);
    if(h<67)y+=(max(12,y+7)-y)*(1-smooth(8,67,h));
    return y;
  }
  function height(x,z){
    const foundation=base(x,z),raw=foundation+(T.wild?rise(x,z,foundation):0),group=terraces.get(zoneKey(x,z));
    const hill=T.wild?.terrain?T.wild.terrain(x,z,raw):raw;
    const y=T.wild?.townHeight?T.wild.townHeight(x,z,hill):hill;
    if(group)for(const {p,size,radius,h} of group){
      const d=hypot(p.x-x,p.z-z);
      if(d<radius){
        if(T.wild?.inTown&&T.wild.inTown(x,z)&&p.kind!=='haven'&&p.kind!=='pond')return y;
        if(p.kind==='haven'&&d>11&&T.wild?.inTown)return y;
        if(p.riddle===2){
          const basin=hypot((x-p.x)/2.68,(z-p.z+2.77)/1.92);
          if(basin<1.12)return h-1.65*(1-smooth(.63,1.12,basin));
        }
        // In the marsh the landing is dry and the basin uses real swimming depth.
        if(p.kind==='haven'&&p.i===2){
          const pool=hypot((x-p.x)/5.86,(z-p.z+4.65)/4.23);
          if(pool<1.06)return h-1.36*(1-smooth(.67,1.06,pool));
        }
        if(p.kind==='riddle'){
          // A sheltered back bank and two low shoulders, open on the path side.
          const dx=x-p.x,dz=z-p.z,roll=.5+.29*sin(dx*.74+p.i)+.17*cos(dz*1.26);
          const bank=smooth(3.94,6.35,d)*(1-smooth(7.1,radius,d));
          return h+(y-h)*smooth(size,radius,d)+bank*(.19+roll*1.47)*smooth(-3,3,-dz+.43*dx);
        }
        return h+(y-h)*smooth(size,radius,d);
      }
    }
    return y;
  }
  const tile=32,ix=x=>floor((x+48)/tile),iz=z=>floor((z+32)/tile);
  const originX=i=>i*tile-48,originZ=j=>j*tile-32;
  const code=(i,j)=>i*1024+j;
  const names={stars:'对齐三颗星',chime:'摇响风铃',fan:'展翅转风车',echo:'嘎叫唤醒树洞',nest:'寻回鸟蛋',
    ball:'推果入篮',cart:'拉车送花',pond:'潜水寻珠',spring:'踏上风眼',lamp:'点亮驿灯',summit:'点亮大灯',launch:'乘风出村'};
  const sites=[],index=new Map(),buckets=new Map(),ports=[],summits=[];
  function place(id,x,z,kind,label=names[kind]){
    const i=sector(x,z),p={id:'field-'+id,field:true,x,z,kind,label,i,verb:kind,range:kind==='summit'?3.25:2.15,h:1.06};
    sites.push(p);index.set(p.id,p);
    const key=code(ix(x),iz(z));if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(p);
    if(kind==='lamp'||kind==='summit')ports.push(p);
    return p;
  }
  const home=place('home',12.41,3.67,'launch','纸鸢驿 · 乘风出村');
  for(const r of regions)summits.push(place('crown'+r.i,r.x,r.z,'summit',r.title));
  const near=[
    [63,4,'lamp','东坡驿'],[-65,1,'lamp','西岭驿'],[8,-56,'lamp','北松驿'],[12,55,'lamp','南泽驿'],
    [51,4,'fan'],[56,-9,'ball'],[76,20,'cart'],[95,6,'echo'],[43,-21,'chime'],
    [-51,1,'cart'],[-56,14,'chime'],[-74,-15,'ball'],[9,-42,'echo'],[-6,-43,'spring'],[14,42,'nest'],[30,49,'fan'],
    [26,3,'spring'],[-28,2,'spring'],[9,-23,'spring'],[13,24,'spring']
  ];
  near.forEach(([x,z,kind,name],j)=>place('near'+j,x,z,kind,name));
  function visit(x,z,r,cb){
    for(let i=ix(x-r);i<=ix(x+r);i++)for(let j=iz(z-r);j<=iz(z+r);j++){
      const points=buckets.get(code(i,j));
      if(points)for(const p of points)if((p.x-x)**2+(p.z-z)**2<=r*r)cb(p);
    }
  }
  function free(x,z,r){
    if(!inside(x+Math.sign(x)*6,z+Math.sign(z)*6))return false;
    let ok=true;visit(x,z,r,()=>{ok=false;});return ok;
  }
  // Each named peak has a short hand-placed finale in the colours of its region.
  const trials=['fan','cart','echo','chime','ball','nest','spring','stars'];
  for(const r of regions){
    const a=Math.atan2(r.z,r.x);
    // The diving pool needs a natural low point, clear of the peak's camera.
    place('trial'+r.i,r.i===2?-171:r.x-21*cos(a),r.i===2?1668:r.z-21*sin(a),trials[r.i],r.name+' · '+names[trials[r.i]]);
  }
  // A sparse relay network, with irregularly spaced local detours between stations.
  for(let j=-4;j<=4;j++)for(let i=-5;i<=5;i++){
    if(!i&&!j)continue;
    const rand=random(i,j,524);
    for(let n=0;n<36;n++){
      const x=i*449+rand()*198-99,z=j*437+rand()*192-96;
      if(height(x,z)<1.1||!free(x,z,130))continue;
      place('lamp'+i+'_'+j,x,z,'lamp',regions[sector(x,z)].name+' · '+String.fromCharCode(70+i)+(j+5)+' 驿');break;
    }
  }
  // Each region has its own mix of wayside encounters. Named trials, relay
  // positions and legacy site ids stay stable for existing save files.
  const kinds=[
    ['fan','ball','spring','nectar'],['cart','chime','leaves','ball'],
    ['nest','reed','echo','spring'],['chime','cart','wool','nest'],
    ['ball','amber','echo','fan'],['nest','echo','cone','chime'],
    ['spring','frost','fan','cart'],['echo','chime','moth','spring']
  ];
  const traces=['nectar','leaves','reed','wool','amber','cone','frost','moth'];
  traces.forEach((kind,i)=>names[kind]=['花蜜蜂群','风中信笺','芦苇白鹭','草间羊羔','琥珀矿脉','林间松果','雪地足迹','月光蝶'][i]);
  for(let i=-22;i<=22;i++)for(let j=-18;j<=18;j++){
    const rand=random(i,j,31541);
    let x=111*i+rand()*65-32,z=110*j+rand()*65-32;
    if(edge(x,z)<27||!free(x,z,39))continue;
    const h=height(x,z),region=sector(x,z),k=kinds[region][floor(rand()*4)];
    if(h>1.2)place('d'+i+'_'+j,x,z,k);
    else if(h<-.95)place('d'+i+'_'+j,x,z,'pond');
  }
  const havens=[];
  // Shared by settlement rendering, occlusion and player collisions.
  const lodges=[[-6.22,-8.97],[5.46,-9.94],[-7.56,-10.78],[6.19,-9.18],[-6.26,-8.85],[0,-10.22],[-5.79,-10.36],[5.57,-9.29]];
  const titles=['金盏蜂园','枫渡邮所','芦湾浅滩','晚霞牧场','棱光矿坊','雾松林舍','冰湖暖屋','月下花房'];
  for(const r of regions){
    const yaw=Math.atan2(r.z,r.x);
    let pick,best=Infinity;
    for(let gap=215;gap<450;gap+=9)for(let j=-11;j<=11;j++){
      const x=Math.round(gap*cos(yaw)-j*9*sin(yaw)),z=Math.round(gap*sin(yaw)+j*9*cos(yaw));
      const h=base(x,z);
      if(sector(x,z)!==r.i||h<1.1||!free(x,z,42))continue;
      const fit=Math.abs(gap-324)*.043+abs(j)*.42+(r.i===2?h:abs(h-base(x-10,z+8)));
      if(fit<best){pick={x,z};best=fit;}
    }
    const p=place('haven'+r.i,pick.x,pick.z,'haven',titles[r.i]);
    p.haven=true;p.lodge=lodges[r.i];p.lodgeSize=.86;p.h=1.4;havens.push(p);
  }
  // Move the original habitats clear of the new courts only after the
  // seeded survey has finished. Keep their ids, types and spatial index.
  for(const [id,x,z] of [
    ['-12_-9',-1310,-1003],['-10_10',-1104,1043],['-7_-9',-798,-992],
    ['-8_-3',-841,-381], // The mine terrace displaced this pond to the northern inlet.
    ['-2_-9',-179,-1003],['-2_-8',-263,-899],['1_8',125,835],
    ['3_-12',296,-1288],['6_8',739,921]
  ]){
    const p=index.get('field-d'+id);
    const old=buckets.get(code(ix(p.x),iz(p.z)));
    old.splice(old.indexOf(p),1);
    p.x=x;p.z=z;
    const key=code(ix(x),iz(z));
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(p);
  }
  // Keep the survey grid, terrain and old save keys. Ordinary meadows and
  // ponds are habitats now. Only authored clearings can offer a puzzle.
  const riddles=['借一身花粉','逆风邮棋','藏在翅下的雨','两只倔羊','隔水传火','松林消声室','滚出雪朋友','五瓣星图',
    '东路 · 双生风轮','西路 · 秤上的鹅','北路 · 林间合唱','南路 · 小鸭过岗'].map((label,k)=>{
      const p=index.get(k<8?'field-trial'+k:'field-near'+[4,9,12,14][k-8]);
      return Object.assign(p,{kind:'riddle',riddle:k,label,verb:'riddle',range:1.36});
    });
  for(const p of sites)if(p.id.startsWith('field-d')||p.id.startsWith('field-near')&&
    p.kind!=='riddle'&&p.kind!=='lamp'&&Number(p.id.slice(10))<16)p.scenery=true;
  function refuge(x,z,margin=0){
    const group=terraces.get(zoneKey(x,z));
    return group?.find(({p})=>p.haven&&hypot(p.x-x,p.z-z-3.7)<margin+10)?.p;
  }
  for(const p of sites)if(edge(p.x,p.z)>8&&p.kind!=='pond'&&!p.scenery)terrace(p);
  const cells=new Map();
  // Only the local collision and scenery neighbourhood survives a long trip.
  function cell(i,j){
    const key=code(i,j);
    if(cells.has(key))return cells.get(key);
    const x0=originX(i),z0=originZ(j),rand=random(i,j,8731);
    const props=[],trees=[],feathers=[];
    const data={props,trees,feathers,x:x0,z:z0,i,j};
    const insideTown=abs(x0+16)<48&&abs(z0+16)<32;
    if(!insideTown){
      const count=woodsAt(x0+16,z0+16);
      const cx=x0+6+rand()*20,cz=z0+6+rand()*20;
      for(let n=0;n<count+18;n++){
        const a=rand()*PI*2,l=rand()*10;
        const x=n<count/2?cx+cos(a)*l:x0+1.4+rand()*29.2,z=n<count/2?cz+sin(a)*l:z0+1.4+rand()*29.2;
        if(x<x0+1.2||x>x0+30.8||z<z0+1.2||z>z0+30.8||edge(x,z)<10)continue;
        if(T.wild.roadNet?.on(x,z,n<count?1.7:.61))continue;
        const yard=T.wild.yards?.at(x,z,11);
        if(yard&&n<count&&Math.abs(x-yard.x)<6.7&&z>yard.z+6)continue;
        if(yard?.join){
          const [u,v]=yard.join,l=T.clamp(((x-yard.x)*u+(z-yard.z)*v)/(u*u+v*v),0,1);
          if(hypot(x-yard.x-u*l,z-yard.z-v*l)<(n<count?2.41:.69))continue;
        }
        const h=T.land(x,z),size=.67+rand()*.61;
        if(h<.08||T.wild.inTown(x,z,1)||refuge(x,z,1.9)||!free(x,z,6)||props.some(p=>hypot(p.x-x,p.z-z)<(n<count?3.8:1.6)))continue;
        const yaw=rand()*6.28,zone=n<count?woodsAt(x,z,(size-.67)/.61):null;
        const model=n<count?regions[zone].tree:n<count+3?'Hedge':n<count+9?'Verge':n<count+13?'rock':'Posy';
        const o={x,z,model,size,yaw,zone};
        if(n<count&&riddles.some(p=>hypot(x-p.x,z-p.z)<10.4))continue;
        if(T.wild.reserve?.(x,z,1)||n<count&&T.wild.front?.approach(x,z))continue;
        props.push(o);if(n<count)trees.push(o);
      }
    }
    if(T.wild.populate)T.wild.populate(data,insideTown);
    if(cells.size>=180)cells.delete(cells.keys().next().value);
    cells.set(key,data);return data;
  }
  // Signed density. A negative patch is wetland reed, a positive patch
  // is long grass. The renderer and line-of-sight queries sample this same
  // field, including the breaks for paths and the sloping lips of ponds.
  function cover(x,z,y=T.land(x,z)){
    if(edge(x,z)<8||y<-.54||!inside(x,z))return 0;
    if(T.wild.roadNet?.on(x,z,.54))return 0;
    if(T.wild.skyRoutes?.reserved(x,z,0))return 0;
    const site=T.wild.front?.at(x,z,85);
    if(site&&abs(x-site.x)<42&&z-site.z<19&&z-site.z> -69)return 0;
    const marsh=T.wild.border?.(x,z);
    if(marsh!==undefined)return marsh;
    const yard=T.wild.yards?.at(x,z,3);
    if(yard){
      const u=x-yard.x,v=z-yard.z;
      // Leave a ragged grass fringe instead of cutting a rectangular lawn.
      const edge=max(abs(u)-7,abs(v)-5.4)+.74*sin(1.33*u+.78*v)+.63*cos(2.11*v);
      const growth=smooth(.1,3.32,edge)*smooth(-1.27,1.16,sin(u*.88-v)+.58*cos(v+u*.43));
      return (yard.wet&&v>2.1?-.88:.58)*growth;
    }
    if(T.wild.reserve?.(x,z,0))return 0;
    const town=T.wild.inTown(x,z,1);
    if(town?.i===2&&Math.abs(x-T.wild.reedBridge.x)<2.08&&Math.abs(z-T.wild.reedBridge.z)<12)return 0;
    if(town&&(town.i!==2||T.wild.road(town,x,z)<1.73||
      town.stops.some(q=>Math.abs(q.x-x)<3.47&&Math.abs(q.z-z-.07)<3.89)||y>.32||hypot(x-town.p.x,z-town.p.z+4.65)<4.3))return 0;
    const wave=sin(.327*x+.228*z+1.17*cos(.164*z))+.79*sin(.483*z-.374*x)+.44*cos(.93*x+.72*z);
    const group=terraces.get(zoneKey(x,z));
    if(group)for(const {p} of group){
      const d=hypot(p.x-x,p.z-z);
      if(p.kind==='riddle'){
        if(p.riddle===2&&z<p.z-1.22){
          const pool=hypot((x-p.x)/2.68,(z-p.z+2.77)/1.92);
          if(pool>.81&&pool<1.42&&abs(x-p.x)>1.74)return -.93;
        }
        if(d<4.88)return 0;
        const reeds=p.riddle===2;
        if(d<8.5&&(z<p.z-.66+.56*wave||p.riddle===11&&abs(x-p.x)>4.73)){
          const density=(reeds?-.98:p.riddle===6||p.riddle===10?.51:.96)*smooth(-1.54,.37,wave);
          return density*smooth(7.51+.44*wave,5.24,d)*smooth(4.88,5.27,d);
        }
      }else if(!p.scenery&&d<5)return 0;
    }
    const bank=(1-smooth(.083,1.02,y))*smooth(-.54,-.1,y)*smooth(-1.37,.04,wave);
    if(bank>.065)return -bank;
    const wetland=climate(x,z,2);
    const patch=smooth(.69,1.65,wave+.46*wetland);
    if(patch<.01)return 0;
    const value=patch;
    if(wetland>.72&&y<2.76)return -value;
    return value*(1-.63*climate(x,z,6));
  }
  function solid(x,z,margin){
    // The lakeside cottages straddle the village seam. Their foundations
    // continue across it even where procedural roads and trees are disabled.
    if(edge(x,z)<8)return !!T.wild.ruinWall?.(x,z,margin);
    const group=terraces.get(zoneKey(x,z));
    if(group)for(const {p} of group)if(p.kind==='summit'){
      const u=abs(x-p.x),v=z-p.z;
      if(hypot(u-1.33,v)<.465+margin||hypot(u-3.38,v+1.75)<.45+margin)return true;
    }
    if(group)for(const {p} of group){
      if(p.kind!=='riddle')continue;
      const u=x-p.x,v=z-p.z;
      if(p.riddle===1||p.riddle===9){
        const counter=p.riddle===1?-4.27:-3.05;
        if(abs(u)<1.36+margin&&abs(v-counter-.21)<.47+margin)return true;
      }
      if(p.riddle===4&&abs(u+3.5)<.97+margin&&abs(v+2.23)<.61+margin)return true;
      if(p.riddle===8&&hypot(abs(u)-2.35,v+.34)<.24+margin)return true;
      if(p.riddle===6&&hypot(u+2.55,v+1.22)<.33+margin)return true;
      if(p.riddle===5&&[-1,1].some(sign=>hypot(x-p.x-sign*1.55,z-p.z+.2)<.42+margin))return true;
    }
    if(T.wild.yards?.blocked(x,z,margin)||T.wild.front?.solid(x,z,margin)||T.wild.trailBlocked?.(x,z,margin)||T.wild.townBlocked(x,z,margin)||T.wild.ruinWall?.(x,z,margin))return true;
    return cell(ix(x),iz(z)).trees.some(o=>(o.x-x)**2+(o.z-z)**2<(.24*o.size+margin)**2);
  }
  function nearby(x,z,r){
    const result=[];visit(x,z,r,p=>result.push(p));return result;
  }
  T.wild={X,Z,inside,edge,height,regions,bearing,sector,random,ix,iz,originX,originZ,code,cell,solid,
    climate,cover,sites,index,ports,summits,home,havens,riddles,place,traces,refuge,nearby,visit,names,cacheSize:()=>cells.size};
})(globalThis.Trail);
