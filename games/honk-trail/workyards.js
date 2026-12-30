// Sites are authored against the final road survey. Buildings, landing tests,
// gardens, water and collision all use the same plot coordinates, in metres.
(function(T){
  'use strict';
  const W=T.wild,{abs,max,min,hypot}=Math;
  const places=[
    ["bear","蜜林蜂舍",157,-16,"PorchBay",-5,"Farmer","蜂房边传来嗡嗡声","黑熊丢下蜜罐跑了","熊带着蜜跑了，蜂群守在箱口"],
    ["market","金柚集",737,109,"Stall",-5,"Baker","开市时，分拣风吹落的柚子","柚子滚回了货筐","摊主收起了最后一个果筐"],
    ["picnic","日光果园",1663,160,"PorchRose",5,"Kid","等一家人在果树下铺好餐布","雏鸟也分到了面包","午餐结束了，篮里还留了小半块面包"],
    ["bridge","短木桥工棚",328,113,"PorchLog",-6,"Ranger","工匠在北岸等最后一段木板","两岸通了，木匠沿新桥过了河","木匠把木板收到了北岸"],
    ["linen","红叶浣衣埠",806,542,"PorchRose",6,"Gran","风把河边的衣服卷进水里了","湿布又挂上了晾衣绳","浣衣人顺着水流找回了衣服"],
    ["thief","枫仓",1121,1050,"Workshop",-5,"Post","雨天和夜里，仓门外的小脚印越来越多","粮袋保住了，仓门重新锁好","偷粮的小贼从篱墙缺口溜了"],
    ["fish","芦滩鱼梁",42,417,"PorchLog",-6,"Fisher","水鸟落下时，潜到鱼跃的地方","鱼群穿过鱼梁，鹭鸟跟了上去","最后一条鱼游过了芦滩"],
    ["flood","旧村渡口",-137,561,"",0,"Fisher","雨后，旧屋前会开临时渡船","把末班船牵到了近岸","摆渡人把船收回了旧码头"],
    ["cranes","雁回湾",-70,1467,"",0,"Traveler","候鸟落水后，在岸边轻步等一等","鹤群带着幼鸟又飞了一圈","鹤群向南飞走了"],
    ["lamb","小铃牧场",-124,121,"PorchBay",-5,"Shepherd","听草垛外的羊铃，带小羊回到西侧的圈门","小羊回到了妈妈身边","牧人找到了羊，羊铃又响了"],
    ["flock","赶羊垭口",-666,494,"",0,"Shepherd","羊群过垭口时，在队尾帮牧犬赶羊","羊群顺利进了牧栏","牧犬把羊赶回了草场"],
    ["race","双旗草场",-1307,976,"Stall",-6,"Kid","从西边彩旗起跑，和两村的跑手比一场","你第一个冲过了东边的彩旗","两村的跑手在终点交换了旗子"],
    ["cart","红泥车辙",-151,17,"",0,"Traveler","车轮陷进红泥，试试从车后推一把","车子爬出了泥坑","商队铺上木板，慢慢离开泥坑"],
    ["rock","断岩矿棚",-901,-38,"Workshop",-5,"Ranger","听到石响，等塌方露出矿洞","从岩缝里带出了矿工的铜灯","落石下露出了老矿道"],
    ["mill","西风残磨",-1654,-186,"",0,"Baker","来风时，试着解开风磨的刹绳","残磨又转了，面粉装满了袋子","风小了，磨坊的帆垂了下来"],
    ["wood","松锯场",-126,-104,"PorchLog",-5,"Farmer","看滚木旁那条一直在动的尾巴","松鼠跳出木堆，抱走了一颗松果","伐木人搬开了木头，松鼠溜了"],
    ["fire","烟松瞭望台",-678,-619,"WatchDial",-6,"Ranger","雷雨打中枯松时，水桶就在塔旁","及时扑灭了火，新松保住了","雨浇灭了火，留下一截焦木"],
    ["fox","山兔猎舍",-1237,-1253,"PorchLog",6,"Ranger","狐狸闻到了兔子的气味","兔子钻进了矮篱下的洞","狐狸追到了洞口，扑了个空"],
    ["camp","薄雪营地",-1,-172,"",0,"Traveler","暮色降下，旅人在等一堆火","炭火烧旺了，旅人分来一杯热茶","巡山人收起了火种"],
    ["snow","白岭小祠",74,-634,"",0,"Gran","雪浪停下后，找找从前的祈福铃","埋在雪下的铜铃重新响起","积雪滑落，露出了旧石龛"],
    ["lost","吹雪路牌",50,-1445,"PorchLog",5,"Traveler","雪雾里迷路的旅人，正四处找路牌","旅人顺着指示走进了暖屋","旅人等到雾散才找到路"],
    ["glow","星屑树下",112,-115,"",0,"Gardener","夜里到树下，轻步停留，留意枝间的微光","萤火聚成了一树灯笼","天亮了，光点藏进树皮"],
    ["circus","蓝花戏班",541,-389,"",0,"Kid","看杂耍球到哪儿了，落下时帮忙接住","戏班把最后一球抛上了帐顶","掌声过后，戏班在收拾彩球"],
    ["herbs","苔泉药圃",1549,-1187,"PorchRose",-6,"Gardener","花田起风时，顺风摇动种荚","带绒毛的种子落进了另一畦","晚开的花合上了花瓣"]
  ];
  const grid=new Map(),list=[],byId=new Map(),cell=(x,z)=>W.code(W.ix(x),W.iz(z));
  function at(x,z,m=0){
    const p=grid.get(cell(x,z));
    if(p&&abs(x-p.x)<10+m&&abs(z-p.z)<8+m)return p;
  }
  for(const [j,[key,label,x,z,model,dx,host,hint,good,end]] of places.entries()){
    const wet=['bridge','linen','fish','flood','cranes'].includes(key);
    const p={j,key,label,x,z,i:W.sector(x,z),base:wet?.23:T.land(x,z),wet,host,hint,good,end,buildings:[],walls:[]};
    const landing=p.landing={x,z:z+.49,id:'yard-'+key,field:true,trailStop:true,yard:true,label,i:p.i};
    byId.set(landing.id,landing);
    if(model){
      const size=model==='Stall'?1.09:model==='WatchDial'?.92:.83;
      p.buildings.push({x:x+dx,z:z-4.4,model,size,c:1,s:0,i:p.i});
      p.walls.push([dx,-4.4,(model==='Stall'?1.48:model==='WatchDial'?1.98:2.9)*size,model==='Stall'?1.13:2.27*size]);
    }
    // Keep the centre lane open through the works and down to the water.
    switch(key){
      case 'bear':p.walls.push([4,-2.8,2,.72]);break;
      case 'picnic':case 'glow':p.walls.push([-4,-3,.77,.77]);break;
      case 'fire':p.walls.push([4,-3,.52,.52]);break;
      case 'market':case 'race':p.walls.push([5,-4.5,2,1.55]);break;
      case 'wood':p.walls.push([4,-3,1.93,.92]);break;
      case 'rock':p.walls.push([1.71,-5.22,1.07,2.21],[6.29,-5.22,1.07,2.21],[4,-7.02,1.43,.18]);break;
      case 'snow':p.walls.push([4,-5,3.55,1.82]);break;
      case 'flood':p.walls.push([-5,-4,2.37,1.52]);break;
      case 'mill':p.walls.push([-4,-4,1.87,1.68]);break;
      case 'camp':case 'cranes':case 'cart':p.walls.push([-5,-4,2,1.59]);break;
      case 'circus':p.walls.push([0,-5,3.18,1.7]);break;
      case 'lamb':case 'flock':p.walls.push([6,-3,1.55,.96]);break;
    }
    // Join the nearest path only if it actually serves this yard.
    let d=32;
    for(const s of W.roadNet.spans){
      const a=T.clamp((x-s.x)*s.c+(z-s.z)*s.b,0,s.d),u=s.x+s.c*a-x,v=s.z+s.b*a-z;
      if(hypot(u,v)<d&&(!wet||v<0)){d=hypot(u,v);p.join=[u,v];}
    }
    list.push(p);
    for(let a=W.ix(x-31);a<=W.ix(x+31);a++)for(let b=W.iz(z-31);b<=W.iz(z+31);b++)grid.set(W.code(a,b),p);
  }
  function grade(x,z,h){
    const p=at(x,z,9);
    if(!p)return h;
    const u=x-p.x,v=z-p.z;
    const d=max(0,abs(u)-10,abs(v)-8);
    let mix=1-T.smooth(.2,8.8,d);
    if(d)for(const q of W.roadNet.local(x,z)){
      const a=T.clamp((x-q.x)*q.c+(z-q.z)*q.b,0,q.d);
      const gap=hypot(x-q.x-a*q.c,z-q.z-a*q.b)-q.r;
      mix=min(mix,T.smooth(0,3.6,gap));
    }
    if(!mix)return h;
    let y=p.base;
    if(p.wet){
      // A narrow bridge crossing, an elbow behind the laundry and
      // a broad roosting bay. The ferry's water stays inside its floodplain.
      let bend=.44*Math.sin(.55*u),width=3.22,length=11;
      if(p.key==='bridge'){bend=.88*Math.sin(.51*(u+1.3));width=2.22+.89*abs(Math.sin(.27*(u+1.3)));length=12.62;}
      if(p.key==='linen'){bend=.87*Math.sin(.56*u)-.47*Math.cos(.29*u);width=2.81+.53*Math.sin(.58*u);length=9.74;}
      if(p.key==='cranes'){bend=.88*Math.cos(u*.56);width=3.47+.29*Math.sin(.65*u);length=12.98;}
      if(p.key==='fish'){bend=.79*Math.sin(.49*u);width=2.81+.56*Math.cos(.51*u);length=13.71;}
      const bank=hypot(u/length,(v-5.29-bend)/width);
      y-=1.8*(1-T.smooth(.69,1.12,bank));
    }
    return mix===1?y:h+(y-h)*mix;
  }
  function blocked(x,z,m){
    const p=at(x,z,m);
    return !!p&&p.walls.some(([u,v,w,d])=>abs(x-p.x-u)<w+m&&abs(z-p.z-v)<d+m);
  }
  function roof(x,z){
    const p=at(x,z);
    if(p){
      const u=x-p.x,v=z-p.z;
      if((p.key==='rock'||p.key==='snow')&&abs(u-4)<3.34&&v< -3&&v> -7.2)return p.base+4.91;
      if(['camp','cranes','cart'].includes(p.key)&&abs(u+5)<2.16&&abs(v+4)<1.84)return p.base+2.91-1.24*abs(u+5);
      if(p.key==='circus'&&abs(u)<3.51&&abs(v+5)<1.96)return p.base+5.5-.743*abs(u);
      if(p.key==='mill'&&hypot(u+4,v+4)<2.09)return p.base+6.17-.61*hypot(u+4,v+4);
    }
    return -Infinity;
  }
  W.yards={list,at,byId,blocked,grade,roof};
  for(const p of list)for(const b of p.buildings)T.roofs.addOutpost(b);
})(globalThis.Trail);
