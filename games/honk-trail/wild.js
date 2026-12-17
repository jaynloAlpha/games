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
  const benefits=['风羽顺风延长至 20 秒','引路鸟常伴左右','游水加速 67%','完成活动多获 10 秒顺风',
    '野外陆地移速提高 21%','野外轻步加速 60%','飞行速度提高 5 米每秒','风羽拾取范围扩大到 4.2 米'];
  regions.forEach(r=>r.benefit=benefits[r.i]);
  function bearing(x,z){
    const w=smooth(35,780,hypot(x,z));
    return Math.atan2(z+w*(143*sin(x*.0051)+55*sin(z*.012+x*.024)),
      x+w*(142*sin(z*.0062)+62*cos(x*.015-z*.022)))*4/PI+8;
  }
  const sector=(x,z)=>floor(bearing(x,z)+.5)%8;
  const terraces=new Map(),zoneKey=(x,z)=>floor(x/16)*1024+floor(z/16);
  function terrace(p){
    const size=p.kind==='haven'?11:p.kind==='summit'?7:p.kind==='ball'||p.kind==='cart'?5.5:1.5;
    const radius=size+(p.kind==='haven'?9:5.5),h=p.kind==='haven'&&p.i===2?.19:base(p.x,p.z);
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
    const raw=base(x,z),group=terraces.get(zoneKey(x,z));
    const y=T.wild?.townHeight?T.wild.townHeight(x,z,raw):raw;
    if(group)for(const {p,size,radius,h} of group){
      const d=hypot(p.x-x,p.z-z);
      if(d<radius){
        if(T.wild?.inTown&&T.wild.inTown(x,z)&&p.kind!=='haven'&&p.kind!=='pond')return y;
        if(p.kind==='haven'&&d>11&&T.wild?.inTown)return y;
        // In the marsh the landing is dry and the basin uses real swimming depth.
        if(p.kind==='haven'&&p.i===2){
          const pool=hypot((x-p.x)/5.86,(z-p.z+4.65)/4.23);
          if(pool<1.06)return h-1.36*(1-smooth(.67,1.06,pool));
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
    [47,5,'fan'],[56,-9,'ball'],[76,20,'cart'],[95,6,'echo'],[43,-21,'chime'],
    [-47,1,'cart'],[-56,14,'chime'],[-74,-15,'ball'],[9,-37,'echo'],[-6,-43,'spring'],[14,38,'nest'],[30,49,'fan'],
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
    place('trial'+r.i,r.x-21*cos(a),r.z-21*sin(a),trials[r.i],r.name+' · '+names[trials[r.i]]);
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
  const lodges=[[-5.1,-8.18],[5.46,-8.46],[-5.85,-7.97],[5.39,-8.24],[-5.31,-8.1],[0,-9.27],[-4.78,-8.05],[4.76,-8.69]];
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
    p.haven=true;p.lodge=lodges[r.i];p.h=1.4;havens.push(p);
  }
  function refuge(x,z,margin=0){
    const group=terraces.get(zoneKey(x,z));
    return group?.find(({p})=>p.haven&&hypot(p.x-x,p.z-z-3.7)<margin+10)?.p;
  }
  for(const p of sites)if(edge(p.x,p.z)>8&&p.kind!=='pond')terrace(p);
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
      const type=sector(x0+16,z0+16),r=regions[type],count=[9,13,6,8,4,17,8,11][type];
      const cx=x0+6+rand()*20,cz=z0+6+rand()*20;
      for(let n=0;n<count+18;n++){
        const a=rand()*PI*2,l=rand()*10;
        const x=n<count/2?cx+cos(a)*l:x0+1.4+rand()*29.2,z=n<count/2?cz+sin(a)*l:z0+1.4+rand()*29.2;
        if(x<x0+1.2||x>x0+30.8||z<z0+1.2||z>z0+30.8||edge(x,z)<10)continue;
        if((abs(x)<112&&abs(z-3)<2.9)||(abs(z)<90&&abs(x-10)<3.5))continue;
        const h=height(x,z),size=.67+rand()*.61;
        if(h<.08||T.wild.inTown(x,z,1)||refuge(x,z,1.9)||!free(x,z,6)||props.some(p=>hypot(p.x-x,p.z-z)<(n<count?3.8:1.6)))continue;
        const model=n<count?r.tree:n<count+3?'Hedge':n<count+9?'Verge':n<count+13?'rock':'Posy';
        const o={x,z,model,size,yaw:rand()*6.28};
        props.push(o);if(n<count)trees.push(o);
      }
      const x=x0+5+rand()*22,z=z0+5+rand()*22;
      if(inside(x,z)&&!refuge(x,z)&&free(x,z,5)&&!trees.some(o=>hypot(o.x-x,o.z-z)<1.8))
        feathers.push({x,z,id:'f'+key});
    }
    if(cells.size>=180)cells.delete(cells.keys().next().value);
    cells.set(key,data);return data;
  }
  function solid(x,z,margin){
    if(edge(x,z)<8)return false;
    const group=terraces.get(zoneKey(x,z));
    if(group)for(const {p} of group)if(p.haven){
      if(abs(x-p.x-p.lodge[0])<1.48+margin&&abs(z-p.z-p.lodge[1])<1.03+margin)return true;
    }else if(p.kind==='summit'){
      const u=abs(x-p.x),v=z-p.z;
      if(hypot(u-1.33,v)<.465+margin||hypot(u-3.38,v+1.75)<.45+margin)return true;
    }
    if(T.wild.townBlocked(x,z,margin))return true;
    return cell(ix(x),iz(z)).trees.some(o=>(o.x-x)**2+(o.z-z)**2<(.24*o.size+margin)**2);
  }
  function nearby(x,z,r){
    const result=[];visit(x,z,r,p=>result.push(p));return result;
  }
  T.wild={X,Z,inside,edge,height,regions,bearing,sector,random,ix,iz,originX,originZ,code,cell,solid,
    sites,index,ports,summits,home,havens,place,traces,refuge,nearby,visit,names,cacheSize:()=>cells.size};
})(globalThis.Trail);
