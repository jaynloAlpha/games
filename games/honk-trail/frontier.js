if(typeof module==='object'&&module.exports)require('./monuments.js');
// World positions, relief and footprints are shared by navigation, the map
// and the two levels of scenery. Coordinates within a wonder face south.
(function(T){
  'use strict';
  const W=T.wild,{abs,cos,sin,hypot,min,max,floor}=Math,{smooth,dist}=T;
  const cells=new Map(),list=[],empty=[];
  const protectedSites=new Map();
  function spread(obj,r,grid=cells){
    for(let i=W.ix(obj.x-r);i<=W.ix(obj.x+r);i++)for(let j=W.iz(obj.z-r);j<=W.iz(obj.z+r);j++){
      const k=W.code(i,j);
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(obj);
    }
  }
  const local=(x,z)=>cells.get(W.code(W.ix(x),W.iz(z)))||empty;
  for(const p of W.sites)if(!p.scenery||p.kind==='pond'||p.i===2)spread(p,17,protectedSites);
  function transition(x,z){
    let r=1;
    for(const p of protectedSites.get(W.code(W.ix(x),W.iz(z)))||empty){
      const d=(p.x-x)**2+(p.z-z)**2;
      if(d<289)r=min(r,smooth(p.kind==="pond"?8:4,17,Math.sqrt(d)));
    }
    return r;
  }
  const names=[
    [835,-130,'榕根庄园','门闩缠着藤。拉开它，再到树洞里喊一声。','沉睡的窗灯依次亮起'],
    [1406,343,'金蜡蜂崖','轻步靠近野花，沾上花粉再往蜂房扇风。','蜂群在崖间筑起金色蜂桥'],
    [667,897,'断轨天桥','在桥下扳回道岔，到值班室鸣笛。','第一班运木小车驶过高架桥'],
    [1410,944,'枫叶山城','把院门前的枫叶扇开，拉一拉露出的钟索。','满城挂起秋灯'],
    [141,931,'没水钟楼','潜到沉钟边解开水草，再浮出水面鸣叫。','水下的旧钟重新报时'],
    [-425,1373,'青苔大船','在浅水里解开锚绳，再去船首鼓起风帆。','沉船升起了白帆'],
    [-773,532,'白脊兽谷','从尾骨一侧低飞穿过肋骨，在头骨下叫一声。','风穿过骨笛，唤醒远古回响'],
    [-1080,1143,'百鸢坪','拉出缠住的风筝线，在旗阵里扇风。','断线的纸鸢重回风中'],
    [-874,-289,'旋层矿城','推动矿斗上的制动杆，冲过下层的压轨板。','运矿提升机重新开动'],
    [-1418,195,'熔脉铸庭','给风箱送风，趁炉膛亮起拉开浇口。','铜液顺着铸槽流向模具'],
    [-726,-924,'千枝树村','在吊篮旁系好绳索，飞到树冠的木台上收绳。','树屋之间升起货篮'],
    [-1306,-911,'雾隐石像群','在面朝彼此的两尊石像前先后鸣叫。','石像睁眼，照亮苔阶'],
    [-207,-903,'冰冠古堡','冲碎城门前的薄冰，再拨动露出的绞盘。','旧城门升起，窗中透出暖光'],
    [376,-1288,'雪谷汤町','打开竹筒水阀，下到暖池里泡一会儿。','温泉重开，汤屋冒出热气'],
    [830,-851,'群星仪','扳动赤道仪，在星环中心仰天鸣叫。','星环转动，行星回到轨道'],
    [1456,-831,'镜天湖','从水下找到月镜，在对岸把它转向湖心。','两弯月影在水上重合']
  ];
  for(const [j,[x,z,label,hint,story]] of names.entries()){
    const water=[4,5,13,15].includes(j);
    const base=water?.36:max(4,T.land(x,z));
    const p={j,i:j>>1,x,z,label,base,hint,story,water,blocks:[],towers:[]};
    const block=(u,v,w,d,h,bottom=0)=>p.blocks.push({u,v,w,d,h,bottom});
    // A roof is a surface above the wall, not a solid column extending
    // through the walkway below it. The renderer reads these same profiles.
    const tower=(u,v,w,d,h)=>{
      const peak=min(w,d)*.78,round=j===12||j===4||j===14;
      const roof=round?{kind:'spire',w:w*1.54,d:d*1.54,crest:h+peak*1.115,rise:peak*1.19}:
        {kind:'ridge',w:w*1.13,d:d+.47,crest:h+peak+.19,rise:peak*1.13};
      p.towers.push({u,v,w,d,h,roof});block(u,v,w,d,roof.crest);
      p.blocks.at(-1).roof=roof;
    };
    switch(j){
      case 0:tower(-8,-5,4,3.4,5.2);tower(7,-6,3.4,3.3,6);block(0,-8,3.8,3,21);break;
      case 1:
        for(let k=-2;k<=2;k++)block(k*5,-7+abs(k)*1.1,2.45,2.7,20-2*abs(k));
        // Both cantilevers remain when the bees have yet to make the span.
        p.comb={step:1.39,half:1.28,last:7,top:k=>8.34-.027*k*k};
        for(const s of [-1,1])block(10.83*s,-.79,1.83,2.18,p.comb.top(7));
        break;
      case 2:for(const u of [-15,-6,6,15])block(u,-3,1.43,2,11);block(0,-3,18,1.83,11.4,9);
        tower(-11,5,2.7,2,3.3);break;
      case 3:for(let n=-2;n<=2;n++)tower(6.6*n,-10+1.4*abs(n),2.8,2.7,n?7+abs(n%2)*3:15);
        for(const d of [-1,1])tower(d*10,2,3,2.8,5.1);break;
      case 4:tower(0,-6,3.88,3.88,18);break;
      case 5:block(0,-6,13.8,3,5.1);break;
      case 6:break;
      case 7:for(let k=-2;k<=2;k++)for(const d of [-1,1])block(10*d,k*5,.25,.25,5);break;
      case 8:block(7,-2,2.5,2.4,16);for(const u of [-14,14])tower(u,-11,2,2,4);break;
      case 9:for(const d of [-1,1])tower(7.5*d,-6,3.5,3.5,d<0?11:15);break;
      case 10:{
        p.cabins=[];
        for(const x of [-11,0,11]){
          block(x,-6,1.76,1.8,20);block(x,-6,5.66,5.59,11,10.4);
          for(const side of [-1,1]){
            const roof={kind:'hip',w:1.94,d:2.94,crest:16.82,rise:2.13};
            block(x+side*3.2,-6,1.55,2.56,roof.crest,11);
            const hut=p.blocks.at(-1);hut.roof=roof;p.cabins.push(hut);
          }
        }
        block(0,-1,5,2,11,10.4);break;
      }
      case 11:for(const d of [-1,1])for(let k=0;k<3;k++)block((6.5+k*2.4)*d,5-k*7,2.65,2.21,12+3*k);break;
      case 12:break;
      case 13:for(const d of [-1,1]){tower(d*11,-5,3,3,5.3);tower(d*11,5,3,3,3.6);}tower(0,-13,4,2.7,7);break;
      case 14:block(0,-5,4.87,4.87,4.8);for(const d of [-1,1])tower(d*11,-6,2.56,2.56,10);break;
      case 15:for(const d of [-1,1])block(9*d,-5,1.75,2,12);break;
    }
    p.hall=W.monuments.plan(p);
    const q=p.landing={id:'wonder-'+j,label,x,z:z+16,field:true,trailStop:true,wonder:j,kind:'wonder',i:p.i};
    W.sites.push(q);W.index.set(q.id,q);list.push(p);spread(p,124);
  }
  const at=(x,z,r=32)=>local(x,z).find(p=>(x-p.x)**2+(z-p.z)**2<r*r);
  // These entrances are viewed down a long, narrow notch. Leave the view
  // along the notch open even for a portrait camera behind a flying goose.
  function approach(x,z){
    for(const p of local(x,z)){
      if(p.j!==6&&p.j!==8&&p.j!==12)continue;
      const d=z-p.z;
      if(d>18&&d<68&&abs(x-p.x)<3.7+d*.041)return true;
    }
    return false;
  }
  function solid(x,z,m=0){
    const p=at(x,z,92);
    if(!p)return false;
    const u=x-p.x,v=z-p.z;
    // Enter at the foot of a flight. Its masonry sides are solid from the court.
    if(W.heritage.shell(p,u,v,m))return true;
    if(p.j===12&&abs(abs(u)-30)<2.65+m&&v>p.hall.z+3-m&&v<p.hall.z+24.1)return true;
    return p.blocks.some(b=>!b.bottom&&abs(u-b.u)<b.w+m&&abs(v-b.v)<b.d+m);
  }
  function roofTop(r,dx,dz){
    const x=abs(dx)/r.w,z=abs(dz)/r.d;
    if(max(x,z)>1)return -Infinity;
    // An octagonal cone has a flat bevel between successive radii.
    const slope=r.kind==='ridge'?x:r.kind==='hip'?max(x,z):max(x,z)+(Math.SQRT2-1)*min(x,z);
    return slope>1?-Infinity:r.crest-slope*r.rise;
  }
  function top(x,z){
    const p=at(x,z,92);if(!p)return -Infinity;
    let h=W.heritage.level(p,x-p.x,z-p.z)??-Infinity;
    for(const b of p.blocks){
      const dx=abs(x-p.x-b.u),dz=abs(z-p.z-b.v);
      if(b.roof){h=max(h,roofTop(b.roof,dx,dz));continue;}
      if(dx>b.w||dz>b.d)continue;
      if(b.shaft&&dx+dz>1.414*b.shaft.r)continue;
      if(b.stair){h=max(h,W.monuments.stairs(p,x-p.x,z-p.z)??0);continue;}
      h=max(h,b.h);
    }
    return p.base+h;
  }
  function landform(x,z,y){
    // A wind-cut saddle opens the approach to the sandstone arch.
    if(abs(x+1018)<48&&abs(z-757)<54){
      const d=hypot((x+1018+.65*(z-757))/32,(z-757)/54);
      y-=max(0,y-14)*(1-smooth(.36,1,d));
    }
    const p=at(x,z,123);
    if(!p)return y;
    const u=x-p.x,v=z-p.z;
    const edge=max(abs(u)-46,-v-71,v-24);
    if(edge>=26)return y;
    const a=(1-smooth(0,26,edge))*(edge<=0?1:1-(1-transition(x,z))*smooth(0,8,edge));
    return y+(W.monuments.court(p,u,v)-y)*a;
  }
  // Broad landforms follow the eight climates. Keep coastlines and the town
  // pads intact. Existing paths, springs and puzzle cuts are applied later.
  function relief(x,z,y){
    if(y<=.12||abs(x)+abs(z)<164)return y;
    const reach=smooth(145,420,hypot(x,z))*smooth(.12,3.6,y);
    if(!reach)return y;
    const i=W.sector(x,z),along=x*.048+z*.024,across=z*.044-x*.023;
    const f=sin(along+.72*sin(across))+.43*cos(across*1.74);
    const g=cos(across+.8*sin(along*.57))+.34*cos(along*2.27);
    let change=0;
    switch(i){
      case 0:for(const k of [-.66,0,.66])change+=1.78*smooth(k-.063,k+.063,f);break;
      case 1:change=9*smooth(.08,.68,abs(f))*(.64+.32*g);break;
      case 2:change=1.5*g-(y+1.6)*(1-smooth(.057,.29,abs(f)))*smooth(14,4,y);break;
      case 3:change=3.2*f+13*smooth(.53,.96,g)*smooth(.22,.75,f);break;
      case 4:change=4.6*smooth(-.18,-.08,g)+7.7*smooth(.57,.74,f)-3.6*smooth(-.62,-.9,f);break;
      case 5:change=9*smooth(-1.4,1.2,f+g)+2*sin(across*2.3);break;
      case 6:change=19*smooth(-.7,1.46,f+.5*g)+9*smooth(.65,1.01,abs(g));break;
      case 7:change=3.6*f+8.4*smooth(.6,1.17,abs(g));break;
    }
    return y+max(i===2?-y-2:-y+.1,change)*reach*W.climate(x,z,i)*transition(x,z);
  }
  W.front={list,at,approach,solid,top,roofTop,landform,relief};
})(globalThis.Trail);
