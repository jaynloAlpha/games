// Measured in metres, relative to the original workshop. Each road graph
// has its own junctions, approaches and three neighbouring places to visit.
(function(T){
  'use strict';
  const W=T.wild,{dist,clamp,smooth}=T,{PI,abs,min,max,cos,sin,hypot}=Math;
  const plans=[
    [104,76,[[-42,-21],[-11,-24],[33,-28],[41,3],[27,26],[-16,28],[-41,10]],'01234560 107 367 57',
      [[0,'柚子风车','wing','吹转磨坊的风叶'],[3,'蜜糖集市','use','尝尝新酿的蜜'],[5,'野蜂花坡','still','在花间安静等蜂群落下']],
      ['Mill','Barn','Cottage','Cafe'],['Gardener','Kid','Farmer'],'Bee'],
    [124,90,[[-50,-33],[-34,-11],[-46,26],[-5,34],[19,18],[51,24],[48,-27],[14,-32],[10,-11]],'01234567810 193 849 58',
      [[0,'枫红钟楼','call','嘎叫，让钟楼回应'],[3,'河风画廊','still','站在取景框前停一会儿'],[6,'飞信工场','wing','展翅送出一封信']],
      ['Clock','Cottage','Cafe','Cottage'],['Post','Traveler','Kid'],'Bird'],
    [146,106,[[-60,-32],[-21,-42],[24,-37],[56,-22],[57,24],[21,38],[-19,32],[-55,38],[-29,3],[31,-1]],'01239A870 945678 18 29 6A5',
      [[0,'白鹭观台','quiet','轻步接近观鸟台'],[4,'鱼灯码头','call','嘎叫唤醒码头的铃声'],[7,'渔网作坊','use','收起晒好的渔网']],
      ['Cottage','Mill','Cafe','Barn'],['Fisher','Gran','Traveler'],'Egret'],
    [164,120,[[-69,-40],[-23,-47],[20,-44],[66,-31],[72,14],[43,46],[4,40],[-44,48],[-67,14],[-31,-1],[35,5]],'0123456780 89BA4 197 2A5 6B',
      [[1,'风草马场','run','冲过赛场拱门'],[4,'山羊铃坡','call','用叫声摇响牧铃'],[7,'奶酪草仓','use','打开运奶车旁的木箱']],
      ['Barn','Mill','Barn','Cottage'],['Shepherd','Farmer','Kid'],'Sheep'],
    [108,76,[[-40,23],[-40,-13],[-15,-27],[24,-28],[42,-2],[34,28],[10,21]],'01234560 174 267',
      [[0,'砂岩货场','use','卸下木箱里的矿样'],[2,'石门回廊','call','在石门下试试回声'],[4,'琥珀风炉','wing','展翅带动风炉的叶片']],
      ['Barn','Clock','Cottage','Mill'],['Ranger','Shepherd','Farmer'],'Lizard'],
    [140,102,[[-60,-18],[-21,-38],[25,-34],[54,-8],[43,34],[6,41],[-50,36],[-36,6],[20,5]],'0123870 76543 798 19 85',
      [[0,'苔石菌田','quiet','轻步走到红菌旁'],[2,'听松亭','still','停下脚步听松涛'],[5,'松果水磨','wing','吹转松果磨坊']],
      ['Cottage','Barn','Mill','Cottage'],['Ranger','Gran','Gardener'],'Squirrel'],
    [130,98,[[-52,-31],[6,-39],[49,-23],[43,13],[9,34],[-49,34],[-33,2],[11,-15]],'01234560 6173 685 487',
      [[0,'雪顶瞭望台','call','嘎叫，听雪山回声'],[3,'冰晶跑道','run','冲过冰晶门'],[5,'暖炉面包房','use','分一块热面包']],
      ['Cottage','Cafe','Clock','Barn'],['Baker','Traveler','Kid'],'Rabbit'],
    [114,86,[[-45,-19],[-17,-32],[16,-33],[43,-9],[32,26],[-6,34],[-43,21],[3,-14]],'017206 273456 3785 68',
      [[1,'蓝铃花圃','wing','展翅扬起花粉'],[3,'星光琴台','call','叫一声和琴台合奏'],[6,'月蝶花亭','still','停下来等月光蝶靠近']],
      ['Cafe','Mill','Cottage','Clock'],['Gardener','Post','Gran'],'Butterfly']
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
      Object.assign(o,{task,cue,i,stop:true,h:1.4,range:2.54,slot:b.stops.length});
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
        const model=types[j%types.length],small=model==='Clock'||model==='Mill';
        const home={...a,yaw,size,model,c:cos(yaw),s:sin(yaw),w:(small?2.02:2.96)*size,d:(small?2.02:2.23)*size};
        b.houses.push(home);link(a,door);
        const at=(x,z)=>({x:a.x+x*home.c+z*home.s,z:a.z+z*home.c-x*home.s});
        const yard=at(0,3.85);
        b.routes.push([yard,door,{x:u+dx*.84,z:v+dz*.84},door]);
        prop(at(-2.48,3.37),'Lantern',.88,yaw);
        prop(at(2.06,2.97),['Basket','Crate','Rush','Hay','Crate','Mushroom','Crate','Posy'][i],1.03,yaw);
        prop(at(-3.14,-.4),'Hedge',.84,yaw);
        prop(at(2.95,2.98),'Verge',1.32,yaw);
        placed=true;break;
      }
      if(!placed)break;
    }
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
        if(!space(pos,.96)||road(b,pos.x,pos.z)<1.97||b.trees.some(o=>dist(o,pos)<3.43))continue;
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
      if(!space({x,z},.84)||road(b,x,z)<2.64||b.trees.some(q=>length2(x-q.x,z-q.z)<10.24))continue;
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
    b.flat=[...b.houses,...b.stops,...nearby.filter(q=>!q.haven&&!q.stop&&q.kind!=='pond'&&abs(q.x-p.x)<w/2+7&&abs(q.z-p.z)<h/2+7)];
    return b;
  }
  for(const p of W.havens)build(p);
  function height(x,z,base){
    const b=lookup(x,z);
    if(!b)return base;
    const u=x-b.p.x,v=z-b.p.z,margin=max(abs(u)-b.w/2,abs(v)-b.h/2);
    if(margin>=22)return base;
    const rolling=(i,j)=>b.y+((b.i===4?1.88:0)+(b.i===2?.08:b.i===4?1.21:1.14)*(sin(i*.077+.7)*cos(j*.089)-.645+.3*sin((j+i)*.14)))*smooth(11,31,hypot(i,j));
    let y=rolling(u,v);
    let amount=0,sum=0;
    for(const q of b.flat){
      if(abs(x-q.x)>9||abs(z-q.z)>9)continue;
      const d=length2(x-q.x,z-q.z);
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
  function blocked(x,z,m){
    const b=inTown(x,z,4);
    if(!b)return false;
    for(const q of b.houses){
      if(abs(x-q.x)<5&&abs(z-q.z)<5&&T.inside(q,x,z,m))return true;
    }
    return b.trees.some(q=>length2(q.x-x,q.z-z)<(.24+m)**2);
  }
  Object.assign(W,{towns,inTown,townHeight:height,townBlocked:blocked,road});
})(globalThis.Trail);
