// Optional encounters follow the footpaths between existing settlements.
// Keep these out of the fast-travel index and the map's journal of puzzles.
(function(T){
  'use strict';
  const W=T.wild,{dist,smooth,clamp}=T,{abs,min,max,sin,cos,hypot}=Math;
  const types=[
    ['bloom','vine','spring','seed','perch'],['vine','echo','seed','perch','den'],
    ['spring','perch','bloom','vine','echo'],['seed','den','perch','spring','vine'],
    ['echo','spring','vine','perch','den'],['den','echo','vine','seed','spring'],
    ['ice','perch','echo','den','spring'],['perch','bloom','seed','echo','spring']
  ];
  const sites=[],blocks=new Map(),none=[];
  const key=(x,z)=>W.code(W.ix(x),W.iz(z));
  const local=(x,z)=>blocks.get(key(x,z))||none;
  function add(p,r){
    sites.push(p);
    for(let i=W.ix(p.x-r);i<=W.ix(p.x+r);i++)for(let j=W.iz(p.z-r);j<=W.iz(p.z+r);j++){
      const k=W.code(i,j);if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push(p);
    }
  }
  for(let i=0;i<8;i++){
    const line=[W.home,W.havens[i],...W.ways.slice(3*i,3*i+3),W.riddles[i]];
    let index=0;
    for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j],length=dist(a,b),dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
      const count=max(2,Math.round(length/122)),rand=W.random(i,j,607);
      function place(d,id,small){
        const sign=rand()<.5?-1:1;
        for(let n=0;n<11;n++){
          const edge=sign*(n%2?-1:1)*(small?3+rand()*2:5+rand()*2),s=d+(n?((n+1)>>1)*7*(n%2?1:-1):0);
          if(s<32||s>length-32)continue;
          const x=Math.round(a.x+dx*s-dz*edge),z=Math.round(a.z+dz*s+dx*edge);
          const margin=small?5:22;
          if(hypot(x,z)<(small?92:113)||!W.inside(x,z)||W.inTown(x,z,margin)||W.passAt(x,z)||W.reserve(x,z,margin))continue;
          if(W.nearby(x,z,margin+5).some(q=>!q.scenery||q.kind==='pond')||
            sites.some(q=>hypot(q.x-x,q.z-z)<(q.small?6:21)+margin))continue;
          const y=T.land(x,z);
          if(y<(small?.2:1.45)||!small&&[[-7,0],[7,0],[0,-7],[0,7]].some(([u,v])=>abs(T.land(x+u,z+v)-y)>3.4))continue;
          const kind=small?'leaf':types[i][index++%5];
          const arch=kind==='echo'||kind==='perch'||kind==='ice';
          const p={id,i,x,z,base:y,kind,arch,small,sign,variant:Math.floor(rand()*3)};
          if(arch||kind==='spring'){
            const name={perch:'高巢岩',spring:'苔间泉',echo:'回音拱',ice:'霜门'}[kind];
            p.landing={field:true,id:'bend-'+id,i,x,z:z+(kind==='spring'?4.1:3.3),label:name,trailStop:true,kind:'bend'};
          }
          add(p,small?18:52);
          return;
        }
      }
      for(let k=1;k<count;k++)place(length*(k+rand()*.26-.13)/count,i+'-'+j+'-'+k,false);
      for(let k=1;k<3*count;k++)if(k%3)place(length*k/(3*count),i+'-'+j+'-f'+k,true);
    }
  }
  // Place flowers along deep crossings only after the land survey, so a
  // new water feature can never displace a saved land encounter.
  for(let i=0;i<8;i++){
    const line=[W.home,W.havens[i],...W.ways.slice(3*i,3*i+3),W.riddles[i]];
    for(let j=1;j<line.length;j++){
      const a=line[j-1],b=line[j],length=dist(a,b);
      for(let d=42;d<length-30;d+=34){
        const x=a.x+(b.x-a.x)*d/length,z=a.z+(b.z-a.z)*d/length;
        if(T.land(x,z)>-1.2||W.passAt(x,z)||W.inTown(x,z,8)||W.nearby(x,z,11).some(p=>!p.scenery)||
          sites.some(p=>hypot(x-p.x,z-p.z)<23))continue;
        add({id:'pool-'+i+'-'+j+'-'+d,kind:'lotus',variant:(d+j)%3,i,x,z,base:-.27,small:true},18);
      }
    }
  }
  function near(x,z,r=6,big=false){
    let best;
    for(const p of local(x,z)){
      if(big&&p.small)continue;
      const d=hypot(x-p.x,z-p.z);
      if(d<r){best=p;r=d;}
    }
    return best;
  }
  // A walkable saddle framed by higher shoulders. The spring cuts through
  // the centre. The same bowl and water plane are used by swimming and art.
  W.trailHeight=function(x,z,y){
    for(const p of local(x,z)){
      if(p.small)continue;
      const u=x-p.x,v=z-p.z,d=hypot(u,v);
      if(d>=20)continue;
      const flat=1-smooth(5,17,d);
      y+=(p.base-y)*flat;
      const shoulder=hypot(u-p.sign*10,v+6);
      y+=(p.arch?6.2:2.8+p.variant)*(1-smooth(1,9,shoulder))*(1-flat*flat);
      if(p.kind==='spring'){
        y-=1.26*(1-smooth(.47,1.04,hypot(u/3.61,(v+.32)/3)));
        y+=3.41*(1-smooth(1,4.72,hypot(u*.77,v+6.2)));
      }
    }
    return y;
  };
  W.trailPool=function(x,z){
    const p=near(x,z,4.2);
    return p?.kind==='spring'?p.base-.31:null;
  };
  // Walkers, descending birds and the cliff mesh all use these shelves.
  // Generate once per silhouette, independently of plant and spray detail.
  W.springRocks=[0,1,2].map(variant=>{
    const random=W.random(672+variant,431),rocks=[];
    function slab(x,y,z,w,h,d,kind,side=0,tier=0){
      rocks.push({x,y,z,w,h,d,kind,side,tier});
    }
    for(let i=0;i<13;i++){
      const t=i*2.4,x=sin(t)*3.16,z=cos(t)*2.46-.35;
      if(z>1.23||abs(x)<1.26)continue;
      slab(x,-.16,z,.58+random()*.42,.36+random()*.49,.63,'rim');
    }
    slab(0,1.27,-3.88,2.22,1.98,1.21,'wall');
    slab(.08,3.39,-5.44,1.77,.49,.64,'wall');
    slab(-.33,3.89,-5.62,1.17,.24,.61,'crest');
    for(const side of [-1,1]){
      const high=side===(variant===1?-1:1);
      for(let j=0;j<(high?5:4);j++){
        const x=side*(1.83+.33*sin(j*2.1+side)+.17*variant),z=-2.31-j*.39;
        const y=.12+.65*j+.15*cos(j+side);
        slab(x,y,z,1.07+.39*random()-.086*j,.62,1.13,'shelf',side,j);
      }
      slab(1.5*side,3.31,-4.59,.61,.42,.86,'lip');
    }
    return rocks;
  });
  function ledge(p,x,z,m){
    const u=x-p.x,v=z-p.z;
    let y=-Infinity;
    for(const a of W.springRocks[p.variant]){
      const dx=abs(u-a.x),dz=abs(v-a.z);
      if(dx>a.w+m||dz>a.d+m)continue;
      // Rounded corners leave a route around the pool and under the spray.
      if((dx/(.87*a.w+m))**3+(dz/(.87*a.d+m))**3<1)y=max(y,a.y+a.h);
    }
    if(abs(u)<1.26+m&&v< -2.84+m&&v> -5.25-m)y=max(y,3.59);
    return p.base+y;
  }
  W.trailBlocked=function(x,z,m){
    const p=near(x,z,7);
    if(!p)return false;
    const u=abs(x-p.x),v=z-p.z;
    if(p.arch)return hypot(u-2.88,v)<.89+m;
    if(p.kind==='spring')return ledge(p,x,z,m)>-Infinity;
    if(p.kind==='vine')return hypot(u,v+1.29)<.68+m;
    return false;
  };
  W.trailRoof=function(x,z){
    const p=near(x,z,7);
    if(p?.kind==='spring')return ledge(p,x,z,0);
    if(!p?.arch)return -Infinity;
    const u=abs(x-p.x);
    return u<3.56&&abs(z-p.z)<.79?p.base+4.74-.078*u*u:-Infinity;
  };
  W.trailLocal=local;W.trailSites=sites;W.trailAt=near;
  const words={spring:'掬水',perch:'察看',bloom:'拢花',vine:'衔藤',seed:'吹絮',den:'刨叶',leaf:'翻找',echo:'听声',ice:'试冰'};
  const gifts={spring:2,perch:3,bloom:2,vine:0,seed:2,den:0,echo:3,ice:1};
  T.trails=function({g,l,e,send,map}){
    for(const p of sites)if(p.kind==='ice')e.road.hearths.push({x:p.x-4.26,z:p.z+2.36,vent:true});
    function blocks(x,z,m){
      const p=near(x,z,3.7);
      return p?.kind==='ice'&&!done.has(p.id)&&abs(x-p.x)<2.15+m&&abs(z-p.z)<.49+m;
    }
    const cues=new Map(),done=new Set(),found=new Set();
    const a={current:0,blocks,done,found,here:null,pull:null,charge:0,t:0,wind:0,echo:0};
    const ground=()=>!e.flight&&!e.cave.active&&e.roof.y===null&&!l.ride;
    const sound=name=>send('sound',name);
    const burst=(p,c,n)=>send('burst',p,c,n);
    const items=p=>p.kind==='lotus'?2:p.small?[0,2,3][p.variant]:gifts[p.kind];
    const live=p=>p&&!done.has(p.id);
    function finish(p){
      if(!live(p))return;
      done.add(p.id);a.pull=null;a.charge=0;a.last=p;a.t=1.3;
      const j=items(p);
      l.home.stock[j]++;
      burst(p,['leaf','gold','pink','flour'][j],p.small?5:13);
      sound(p.small?'pick':'petal2');
      if(!p.small){
        e.wind=max(e.wind,12);
        send('field',l.home.names[j]+' × 1　·　顺风',1.65);
      }
      send('save');
    }
    function actions(list){
      if(!ground()||g.holding||g.minnow||l.home.held||l.body.grip)return;
      const p=near(g.x,g.z,4);
      if(!live(p))return;
      const spring=p.kind==='spring';
      if(!cues.has(p))cues.set(p,{trail:p,range:p.small?1.42:1.96,x:p.x,z:p.z+(spring?2.68:0)});
      const q=cues.get(p);
      q.word=a.pull?'松嘴':p.kind==='lotus'?'潜游':p.small?['拾枝','拨叶','拾绒'][p.variant]:spring&&l.body.water>=.17&&!map.wet(g.x,g.z)?'甩水':words[p.kind];
      list.push(q);
    }
    function gust(){
      const p=near(g.x,g.z,3.65);
      if(!live(p)||!ground())return;
      if(p.kind==='seed'||p.kind==='den'||p.small)finish(p);
      if(p.kind==='bloom'&&l.body.pollen>.28){l.body.pollen=0;finish(p);}
      if(p.kind==='vine'&&a.pull)finish(p);
    }
    function splash(r){
      const p=near(g.x,g.z,r+2.5);
      if(!live(p))return;
      if(p.kind==='bloom'&&dist(g,p)<r+.3||p.kind==='spring'&&hypot(g.x-p.x,g.z-p.z-3.12)<r)finish(p);
    }
    function call(long){
      const p=near(g.x,g.z,4.4);
      if(!ground()||p?.kind!=='echo')return;
      l.body.echo=.78;a.echo=long?.92:.57;
      if(long){a.reply=p;burst(p,'flour',5);}
    }
    function use(q){
      const p=q.trail;if(!live(p)||!ground()||g.holding)return;
      g.yaw=T.angle(g,p);g.peck=.39;
      switch(p.kind){
        case 'lotus':l.ability();break;
        case 'vine':
          a.pull=a.pull?null:{p,start:dist(g,p)};sound('rustle');break;
        case 'spring':
          if(map.wet(g.x,g.z)||l.body.water<.17){l.body.soak();sound('paddle');burst(g,'blue',6);}
          else l.body.shakeOff();
          break;
        case 'seed':l.spread();break;
        case 'bloom':
          if(l.body.water>=.17)l.body.shakeOff();
          else if(l.body.pollen>.28)l.spread();
          else{l.body.pollen=.86;sound('rustle');burst(g,'gold',6);}
          break;
        case 'echo':case 'ice':case 'perch':
          sound(p.kind==='ice'?'knock':'chirp');
          send('field',p.kind==='ice'?'冲撞裂冰，或从左边的地热孔带来热气':p.kind==='perch'?'岩拱顶上，有一窝软绒':'长鸣声会在拱下兜个圈',2.4);break;
        default:finish(p);break;
      }
    }
    function tick(dt){
      a.current=max(0,a.current-dt);
      a.t=max(0,a.t-dt);a.wind=max(0,a.wind-dt);
      if(a.echo>0&&(a.echo-=dt)<=0&&a.reply){
        const p=a.reply;a.reply=null;
        if(dist(g,p)<8){send('voice',T.wildlife.chorus[p.variant],1.18);finish(p);}
      }
      const p=a.here=near(g.x,g.z,8);
      if(a.pull){
        const q=a.pull.p,d=dist(g,q);
        if(!ground()||g.holding||g.minnow||q!==p||d>4.1)a.pull=null;
        else{
          a.charge=clamp((d-a.pull.start)/1.14,0,1);g.yaw=T.angle(g,q);
          if(a.charge>=1){sound('clatter');finish(q);}
        }
      }
      if(!a.pull)a.charge=0;
      if(!p||e.cave.active)return;
      const d=dist(g,p);
      if(!p.small&&d<6&&!found.has(p.id)){
        found.add(p.id);if(!e.flight)sound(p.kind==='spring'?'paddle':p.arch?'chirp':'rustle');
      }
      if(e.flight&&p.arch&&d<3.7&&!a.wind){
        e.wind=max(e.wind,7);a.wind=6;burst(g,'flour',7);sound('wings');
      }
      if(!live(p))return;
      if(p.kind==='perch'&&e.roof.on&&abs(g.x-p.x)<1.15&&abs(g.z-p.z)<.94)finish(p);
      if(!ground())return;
      if(p.kind==='lotus'&&d<1.59&&l.dive>0&&map.wet(g.x,g.z)){
        finish(p);a.current=9;burst(g,'blue',10);sound('paddle');
      }
      if(p.kind==='spring'&&l.rain>.64&&d<4)finish(p);
      if(p.kind==='bloom'&&d<1.56&&l.rain>.64)finish(p);
      if(p.kind==='vine'&&d<1.48||p.kind==='ice'&&abs(g.x-p.x)<2.12&&abs(g.z-p.z)<1.33){
        if(p.kind==='ice'&&e.road.heat){e.road.cool();burst(g,'blue',9);finish(p);}
        else if(g.rush&&g.speed>4.55&&(p.kind!=='ice'||abs(cos(g.yaw))>.5)){
          l.body.brake=.4;sound('knock');if(p.kind==='ice')burst(g,'blue',14);finish(p);
        }
      }
    }
    function restore(q){
      if(Array.isArray(q)){const ids=new Set(q);for(const p of sites)if(ids.has(p.id))done.add(p.id);}
    }
    return Object.assign(a,{tick,actions,use,gust,splash,call,restore,save:()=>[...done]});
  };
})(globalThis.Trail);
