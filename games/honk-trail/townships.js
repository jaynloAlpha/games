// Measured in metres, relative to the original workshop. Each road graph
// has its own junctions, approaches and three neighbouring places to visit.
(function(T){
  'use strict';
  const W=T.wild,{dist,clamp,smooth}=T,{PI,abs,min,max,cos,sin,hypot}=Math;
  const styles=['Honey','Post','Reed','Dairy','Forge','Pine','Frost','Moon'];
  const faces={M:'WatchMill',D:'WatchDial',S:'Workshop',R:'PorchRose',B:'PorchBay',L:'PorchLog'};
  const plans=[
    [104,76,[[-42,-21],[-11,-24],[33,-28],[41,3],[27,26],[-16,28],[-41,10]],'01234560 107 367 57',
      [[0,'柚子风车','wing','吹转磨坊的风叶'],[3,'蜜糖集市','use','尝尝新酿的蜜'],[5,'野蜂花坡','still','在花间安静等蜂群落下']],
      'MRBLSRB',['Gardener','Kid','Farmer'],'Bee'],
    [124,90,[[-50,-33],[-34,-11],[-46,26],[-5,34],[19,18],[51,24],[48,-27],[14,-32],[10,-11]],'01234567810 193 849 58',
      [[0,'枫红钟楼','call','嘎叫，让钟楼回应'],[3,'河风画廊','still','站在取景框前停一会儿'],[6,'飞信工场','wing','展翅送出一封信']],
      'DRSLRBR',['Post','Traveler','Kid'],'Bird'],
    [146,106,[[-60,-32],[-21,-42],[24,-37],[56,-22],[57,24],[21,38],[-19,32],[-55,38],[-29,3],[31,-1]],'01239A870 945678 18 29 6A5',
      [[0,'白鹭观台','quiet','轻步接近观鸟台'],[4,'鱼灯码头','call','嘎叫唤醒码头的铃声'],[7,'渔网作坊','use','收起晒好的渔网']],
      'LMBRSLR',['Fisher','Gran','Traveler'],'Egret'],
    [164,120,[[-69,-40],[-23,-47],[20,-44],[66,-31],[72,14],[43,46],[4,40],[-44,48],[-67,14],[-31,-1],[35,5]],'0123456780 89BA4 197 2A5 6B',
      [[1,'风草马场','run','冲过赛场拱门'],[4,'山羊铃坡','call','用叫声摇响牧铃'],[7,'奶酪草仓','use','打开运奶车旁的木箱']],
      'LRMLBSLR',['Shepherd','Farmer','Kid'],'Sheep'],
    [108,76,[[-40,23],[-40,-13],[-15,-27],[24,-28],[42,-2],[34,28],[10,21]],'01234560 174 267',
      [[0,'砂岩货场','use','卸下木箱里的矿样'],[2,'石门回廊','call','在石门下试试回声'],[4,'琥珀风炉','wing','展翅带动风炉的叶片']],
      'LDBRSLM',['Ranger','Shepherd','Farmer'],'Lizard'],
    [140,102,[[-60,-18],[-21,-38],[25,-34],[54,-8],[43,34],[6,41],[-50,36],[-36,6],[20,5]],'0123870 76543 798 19 85',
      [[0,'苔石菌田','quiet','轻步走到红菌旁'],[2,'听松亭','still','停下脚步听松涛'],[5,'松果水磨','wing','吹转松果磨坊']],
      'RLMRSLB',['Ranger','Gran','Gardener'],'Squirrel'],
    [130,98,[[-52,-31],[6,-39],[49,-23],[43,13],[9,34],[-49,34],[-33,2],[11,-15]],'01234560 6173 685 487',
      [[0,'雪顶瞭望台','call','嘎叫，听雪山回声'],[3,'冰晶跑道','run','冲过冰晶门'],[5,'暖炉面包房','use','分一块热面包']],
      'LSDRLBL',['Baker','Traveler','Kid'],'Rabbit'],
    [114,86,[[-45,-19],[-17,-32],[16,-33],[43,-9],[32,26],[-6,34],[-43,21],[3,-14]],'017206 273456 3785 68',
      [[1,'蓝铃花圃','wing','展翅扬起花粉'],[3,'星光琴台','call','叫一声和琴台合奏'],[6,'月蝶花亭','still','停下来等月光蝶靠近']],
      'BMRBSDR',['Gardener','Post','Gran'],'Butterfly']
  ];
  const zones=new Map(),key=(x,z)=>Math.floor(x/16)*1024+Math.floor(z/16);
  const lookup=(x,z)=>zones.get(key(x,z));
  const towns=[];
  const inTown=(x,z,r=0)=>{
    const b=lookup(x,z);
    return b&&abs(x-b.p.x)<=b.w/2+r&&abs(z-b.p.z)<=b.h/2+r?b:null;
  };
  const length2=(x,z)=>x*x+z*z;
  function road(b,x,z){
    let best=100;
    for(const {u,v,dx,dz,q} of b.lines){
      const t=clamp(((x-u)*dx+(z-v)*dz)*q,0,1);
      best=min(best,length2(x-u-t*dx,z-v-t*dz));
    }
    return Math.sqrt(best);
  }
  function build(p){
    const {i}=p,[w,h,layout,links,stops,types,cast,animal]=plans[i];
    const rand=W.random(713,i,163),b={i,w,h,p,cast,animal,lines:[],houses:[],stops:[],props:[],routes:[],trees:[]};
    towns.push(b);
    b.y=W.height(p.x,p.z);
    b.deck=[2,3,5,6].includes(i);
    b.lodge={x:p.x+p.lodge[0],z:p.z+p.lodge[1],level:b.y,c:1,s:0,size:p.lodgeSize,
      w:2.96*p.lodgeSize,d:2.23*p.lodgeSize,model:'Workshop'};
    for(let x=p.x-w/2-45;x<p.x+w/2+60;x+=16)for(let z=p.z-h/2-45;z<p.z+h/2+60;z+=16)zones.set(key(x,z),b);
    const pt=(x,z)=>({x:p.x+x,z:p.z+z});
    const nodes=layout.map(v=>pt(...v));nodes.push(p);
    const nearby=W.nearby(p.x,p.z,hypot(w,h)*.57);
    const free=(a,r)=>nearby.every(q=>dist(a,q)>r+(q.haven?12:6));
    const ponds=i===2?[[-43,-15,10,6],[4,-24,12,6],[36,21,8,7],[-6,21,11,5]]:[];
    b.ponds=ponds.map(([x,z,w,h])=>({...pt(x,z),w,h}));
    for(const [j,name,task,cue] of stops){
      let target=nodes[j];
      if(!free(target,2)){
        for(let k=0;k<24;k++){
          const a=k*2.4,x=nodes[j].x+9*cos(a),z=nodes[j].z+9*sin(a);
          if(free({x,z},2)&&abs(x-p.x)<w/2-6&&abs(z-p.z)<h/2-6){target=nodes[j]={x,z};break;}
        }
      }
      const o=W.place('outpost'+i+'-'+j,target.x,target.z,'stop',name);
      const frame=task==='run'||task==='call'?'gate':task==='wing'&&i!==7&&i!==1?'mill':
        task==='use'||i===1?'stall':'bower';
      Object.assign(o,{task,cue,i,frame,stop:true,h:1.4,range:2.54,slot:b.stops.length});
      if(o.slot===[0,2,1,0,0,0,0,1][i]){
        b.market=o;o.yard='Yard'+styles[i];
      }
      b.stops.push(o);nearby.push(o);
    }
    function link(a,c){
      const dx=c.x-a.x,dz=c.z-a.z;
      if(!dx&&!dz)return;
      b.lines.push({u:a.x,v:a.z,dx,dz,q:1/(dx*dx+dz*dz)});
    }
    for(const path of links.split(' '))for(let k=1;k<path.length;k++){
      const a=nodes[parseInt(path[k-1],16)],c=nodes[parseInt(path[k],16)];
      const mid={x:(a.x+c.x)*.5+rand()*5-2.5,z:(a.z+c.z)*.5+rand()*5-2.5};
      link(a,mid);link(mid,c);
    }
    const space=(a,r)=>free(a,r)&&b.ponds.every(q=>hypot((a.x-q.x)/(q.w+r),(a.z-q.z)/(q.h+r))>1)&&
      b.houses.every(q=>dist(a,q)>r+5.27);
    const prop=(a,model,size,yaw=0)=>b.props.push({...a,model,size,yaw});
    const count=Math.round(w*h/831)+3;
    const trunk=b.lines.slice();
    for(let j=0;j<count;j++){
      let placed=false;
      for(let k=0;k<170;k++){
        const line=trunk[k<42?j*3%trunk.length:Math.floor(rand()*trunk.length)];
        const {dx,dz,q,u,v}=line,s=(rand()>.5?1:-1)*Math.sqrt(q);
        const t=.18+.64*rand(),l=6.08+3.66*rand();
        const door={x:u+t*dx,z:v+t*dz},a={x:door.x+dz*s*l,z:door.z-dx*s*l};
        if(abs(a.x-p.x)>w/2-4||abs(a.z-p.z)>h/2-4||road(b,a.x,a.z)<5.48||!space(a,5.16))continue;
        const yaw=Math.atan2(-dz*s,dx*s),size=.81+.21*rand();
        // Reserve the skyline around the working windmills and the mail
        // quarter's clock. Put a low cottage in a competing tower's plot.
        let model=faces[types[j%types.length]];
        if(model.startsWith('Watch')&&(b.houses.some(q=>q.model.startsWith('Watch')&&dist(a,q)<32)||
           b.stops.some(q=>(q.frame==='mill'||i===1&&q.slot===0)&&dist(a,q)<26)))model='PorchBay';
        const tower=model.startsWith('Watch');
        const home={...a,yaw,size,model,c:cos(yaw),s:sin(yaw),w:(tower?1.73:2.96)*size,d:(tower?1.73:2.23)*size};
        b.houses.push(home);link(a,door);
        const at=(x,z)=>({x:a.x+x*home.c+z*home.s,z:a.z+z*home.c-x*home.s});
        const yard=at(model==='Workshop'?1.59*size:0,3.85);
        b.routes.push([yard,door,{x:u+dx*.84,z:v+dz*.84},door]);
        const shop=model==='Workshop',edge=tower?2.29:3.06;
        if(j%3===0||shop)prop(at(-edge,3.34),'Lantern',.86,yaw);
        prop(at(shop?-1.85:2.08,3.37),['Basket','Crate','Rush','Hay','Crate','Mushroom','Crate','Posy'][i],.92,yaw);
        prop(at(-edge-.42,j%2?-.89:.74),i===2?'Rush':i===4?'rock':'Hedge',.84,yaw);
        prop(at(edge,2.95),j%2?'Posy':'Verge',1.19,yaw);
        placed=true;break;
      }
      if(!placed)break;
    }
    // The central building may sit outside the original circle reserved
    // for the event. Leave space for the whole crown of a mature tree.
    const clearLodge=a=>abs(a.x-b.lodge.x)>5.56||abs(a.z-b.lodge.z)>5.16;
    // Small working plots share the town palette but follow local terrain.
    for(let j=0;j<Math.round(w*h/263);j++){
      const x=(rand()-.5)*(w-5),z=(rand()-.5)*(h-5),a=pt(x,z);
      if(!space(a,2.1)||road(b,a.x,a.z)<3.84)continue;
      const models=['Tree1Root','Tree0Root','Rush','Hay','rock','TreeFir','TreeFir','Posy'];
      const tree=models[i].startsWith('Tree');
      const rows=i===0||i===7;
      for(let k=0;k<(tree?3:7);k++){
        const u=rows?(k%3-1)*(tree?3.4:1.6):cos(k*2.4)*3.45*rand();
        const v=rows?Math.floor(k/3)*1.12:sin(k*2.4)*3.3*rand();
        const pos=pt(x+u,z+v);
        if(!clearLodge(pos)||!space(pos,.96)||road(b,pos.x,pos.z)<1.97||b.trees.some(o=>dist(o,pos)<3.43))continue;
        const model=tree&&i!==0&&k===2?'Hedge':i===3&&k>1?'Verge':models[i];
        if(model.startsWith('Tree'))b.trees.push(pos);
        prop(pos,model,.76+.54*rand(),rows?.062:rand()*PI*2);
      }
    }
    // A verge breaks up long sight lines. Avoid stairs, centre-stage
    // activities and the walking routes used by the residents.
    const edgeRand=W.random(i,171,879);
    for(let j=0;j<Math.floor(w*h/66);j++){
      const x=p.x+(edgeRand()-.5)*w,z=p.z+(edgeRand()-.5)*h;
      if(!clearLodge({x,z})||!space({x,z},.84)||road(b,x,z)<2.64||b.trees.some(q=>length2(x-q.x,z-q.z)<10.24))continue;
      if(b.props.some(q=>length2(x-q.x,z-q.z)<2.14))continue;
      const forest=[.43,.56,.26,.17,.16,.71,.44,.29][i];
      if(edgeRand()<forest){
        const tree={x,z};
        b.trees.push(tree);prop(tree,W.regions[i].tree,.76+.46*edgeRand(),edgeRand()*6.28);
      }else{
        const kind=['Hedge','Posy','Rush','Verge','rock','Mushroom','rock','Posy'][i];
        prop({x,z},kind,.81+.47*edgeRand(),j*2.4);
        for(let k=0;k<3;k++){
          const a={x:x+.86*sin(j+k*1.51),z:z+.78*cos(j+k*1.51)};
          prop(a,i===6?'Verge':i===4?'Mushroom':k%2?'Verge':'Posy',.56+.53*edgeRand(),k+j);
        }
      }
    }
    for(const q of b.ponds)for(let j=0;j<16;j++){
      const angle=2*PI*j/16;
      prop({x:q.x+(q.w+.19)*sin(angle),z:q.z+(q.h+.19)*cos(angle)},j%4?'Rush':'rock',.77+rand()*.37,angle);
    }
    b.buildings=[b.lodge,...b.houses];
    // Keep the default camera's view down the approach clear. Preserve the
    // seeded layout and low planting elsewhere, including the opposite verge.
    const approach=q=>abs(q.x-b.market.x)<4&&q.z>b.market.z&&q.z<b.market.z+9;
    b.trees=b.trees.filter(q=>!approach(q));
    for(const q of b.props)if(approach(q)&&q.model.startsWith('Tree')){
      q.model=i===6?'rock':'Hedge';q.size*=.68;
    }
    // Check final oriented footprints after planting. Side beds must clear
    // the low walls, door swing, downpipes and the full spread of nearby trees.
    const kept=[];
    for(const q of b.props){
      const tree=q.model.startsWith('Tree'),bush=q.model==='Hedge';
      const r=q.size*(tree?1.66:bush?.76:q.model==='Lantern'?.21:.36);
      if(b.buildings.some(h=>{
        const dx=q.x-h.x,dz=q.z-h.z;
        if(abs(dx)>7||abs(dz)>7)return false;
        const u=(dx*h.c-dz*h.s)/h.size,v=(dx*h.s+dz*h.c)/h.size,m=r/h.size;
        const tower=h.model.startsWith('Watch');
        if(abs(u)<(tower?2.17:3.21)+m&&abs(v)<2.22+m)return true;
        if(!tower&&abs(abs(u)-3.86)<.52+m&&abs(v+1.87)<.52+m)return true;
        return v>1.95&&v<4.01+m&&abs(u-(h.model==='Workshop'?1.59:0))<.81+m;
      }))continue;
      if(b.stops.some(p=>abs(q.x-p.x)<3.33+r&&abs(q.z-p.z+1.39)<2.46+r))continue;
      if(kept.some(o=>(q.x-o.x)**2+(q.z-o.z)**2<(.82*(r+o.r))**2))continue;
      kept.push({x:q.x,z:q.z,r,item:q});
    }
    b.props=kept.map(o=>o.item);
    b.trees=b.props.filter(q=>q.model.startsWith('Tree'));
    b.flat=[...b.buildings,...b.stops,...nearby.filter(q=>!q.haven&&!q.stop&&q.kind!=='pond'&&abs(q.x-p.x)<w/2+7&&abs(q.z-p.z)<h/2+7)];
    return b;
  }
  for(const p of W.havens)build(p);
  const marsh=towns[2],reedBridge={...marsh.ponds[2],span:8.6};
  const archHeight=z=>.188+.72*(1-(z/reedBridge.span)**2);
  const onArch=(x,z)=>abs(x-reedBridge.x)<1.49&&abs(z-reedBridge.z)<=reedBridge.span;
  marsh.props=marsh.props.filter(q=>abs(q.x-reedBridge.x)>2||abs(q.z-reedBridge.z)>10);
  Object.assign(W,{reedBridge,archHeight,onArch});
  function height(x,z,base){
    const b=lookup(x,z);
    if(!b)return base;
    const u=x-b.p.x,v=z-b.p.z,margin=max(abs(u)-b.w/2,abs(v)-b.h/2);
    if(margin>=22)return base;
    const rolling=(i,j)=>b.y+((b.i===4?1.88:0)+(b.i===2?.08:b.i===4?1.21:1.14)*(sin(i*.077+.7)*cos(j*.089)-.645+.3*sin((j+i)*.14)))*smooth(11,31,hypot(i,j));
    let y=rolling(u,v);
    let amount=0,sum=0;
    for(const q of b.flat){
      if(abs(x-q.x)>9||abs(z-q.z)>11)continue;
      // The stalls and mills sit behind their interaction points. Grade
      // the whole plot with the same feathered outer margin as a house.
      const d=length2(x-q.x,z-q.z+(q.stop?T.clamp(q.z-z,0,1.95):0));
      if(d>81)continue;
      if(q.level===undefined)q.level=rolling(q.x-b.p.x,q.z-b.p.z);
      if(d<=26){y=q.level;amount=0;break;}
      const w=smooth(26,81,d),k=(1-w)/w;
      amount+=k;sum+=k*q.level;
    }
    if(amount)y=(y+sum)/(1+amount);
    if(b.i===2){
      y=max(y,.12);
      for(const q of b.ponds){
        const r=length2((x-q.x)/q.w,(z-q.z)/q.h);
        if(r<1.14)y-=1.64*(1-smooth(.48,1.14,r));
      }
    }
    return y+(base-y)*smooth(0,22,margin);
  }
  // Character contact only. Terrain, water and camera continue to use the
  // continuous floor underneath. Blend each lip over the length of a foot.
  function footing(x,z){
    const y=T.floor(x,z),b=lookup(x,z);
    if(!b)return y;
    if(b.i===2){
      const u=abs(x-b.market.x),v=abs(z-b.market.z+.504);
      if(u<3.32&&v<3.07)return y+.13*smooth(3.32,3,u)*smooth(3.07,2.75,v);
    }
    for(const q of b.buildings){
      const dx=x-q.x,dz=z-q.z;
      if(abs(dx)>5||abs(dz)>5)continue;
      const u=(dx*q.c-dz*q.s)/q.size,v=(dz*q.c+dx*q.s)/q.size;
      if(v<1.79||v>3.77||abs(u)>3.17)continue;
      const door=abs(u-(q.model==='Workshop'?1.59:0));
      const lower=.11*smooth(1.08,.814,door)*smooth(3.092,2.843,v);
      const upper=.231*smooth(.951,.733,door)*smooth(2.898,2.602,v);
      const deck=q.model==='Workshop'||q.model==='PorchBay'||q.model==='PorchLog';
      const apron=deck?(b.deck?.086:.052)*smooth(3.713,3.433,v)*smooth(3.061,2.78,abs(u))*smooth(2.11,2.358,v):0;
      return y+max(lower,upper,apron)*(q===b.lodge?.96:q.size);
    }
    return y;
  }
  function blocked(x,z,m){
    const b=inTown(x,z,4);
    if(!b)return false;
    if(b===marsh&&abs(abs(x-reedBridge.x)-1.353)<m+.122&&abs(z-reedBridge.z)<reedBridge.span+.12+m)return true;
    for(const q of b.buildings){
      if(abs(x-q.x)>5||abs(z-q.z)>5)continue;
      if(T.inside(q,x,z,m))return true;
      const u=(x-q.x)*q.c-(z-q.z)*q.s,v=(z-q.z)*q.c+(x-q.x)*q.s;
      if(q!==b.lodge&&abs(abs(u)-(q.model.startsWith('Watch')?2.05:3.08)*q.size)<.12*q.size+m&&abs(v)<2.1*q.size+m)return true;
      if(q.model==='PorchLog'&&abs(abs(u)-2.552*q.size)<.14*q.size+m&&abs(v-2.77*q.size)<.16*q.size+m)return true;
      if(q.model==='Workshop'&&abs(u+.87*q.size)<1.58*q.size+m&&v>0&&v<2.77*q.size+m)return true;
      if(q.model.startsWith('Watch')&&abs(u)<q.size+m&&v>0&&v<2.23*q.size+m)return true;
    }
    for(const q of b.stops){
      const u=abs(x-q.x),v=z-q.z;
      if(u>4||abs(v)>6)continue;
      if(q.yard){
        if(q.i===2&&abs(u-3)<.127+m&&v> -3.21-m&&v<2.07+m)return true;
        if(abs(u-2.48)<([3,5,6].includes(q.i)?1.02:.723)+m&&abs(v+1.8)<1.05+m)return true;
        continue;
      }
      if(q.frame==='mill'&&(u<1.34+m&&abs(v+3.08)<1.32+m||u<.76+m&&abs(v+2.21)<.83+m))return true;
      if(q.frame==='stall'&&u<1.41+m&&abs(v+2.32)<.72+m)return true;
      if(q.frame==='gate'){
        if(abs(u-2)<.182+m&&abs(v)<.181+m)return true;
        if(q.i===1&&u<1.38+m&&abs(v+3.41)<1.38+m)return true;
      }
      if(q.frame==='bower'&&abs(u-1.774)<.174+m&&abs(v+3.12)<.18+m)return true;
    }
    return b.trees.some(q=>length2(q.x-x,q.z-z)<(.24+m)**2);
  }
  Object.assign(W,{styles,towns,inTown,footing,townHeight:height,townBlocked:blocked,road});
})(globalThis.Trail);
