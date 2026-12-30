// Only the named sites and the collection are permanent. A tile may be
// evicted and rebuilt without changing its plants, keepsakes or architecture.
(function(T){
  'use strict';
  const W=T.wild,{min,max,abs,hypot,sin,cos,floor}=Math,{dist,smooth}=T;
  const titles=['东 · 悬泉水道','西 · 落叶空村','北 · 叠云钟寺','南 · 沉船渡口'];
  const relics=[[84,2],[-88,1],[10,-82],[12,81]].map(([x,z],i)=>({
    x,z,i,id:'relic'+i,relic:true,label:titles[i],base:i===3?.58:W.height(x,z)
  }));
  const names=['金翅蜂','枫叶邮戳','露水莲','卷角羊','琥珀心','夜枭','雪花','五角星',
    '麦风轮','南瓜扣','知更鸟','鸭脚印','水车','铜钥匙','云钟','船锚'];
  const colors=[0xe59727,0xe45a37,0x249e9e,0xbb723c,0xc94f21,0x268067,0x579eca,0x866ac0];
  const plants=[
    '蜜露菌 金羽雀 柚绒果 虎纹蝶 黄晶 蜜釉陶片',
    '红伞菌 枫尾雀 纸枫籽 朱砂蝶 赤玉 印泥封片',
    '水灯菌 鱼鹰羽 芦絮 水蓝蝶 水晶 贝纹瓷片',
    '奶油菇 牧笛雀 绵花籽 晚霞蝶 玫瑰石 羊角瓦',
    '砂岩菌 岩鸽羽 灯笼籽 沙金蝶 火欧泊 熔铜片',
    '松露 林鸮羽 云松果 苔纹蝶 孔雀石 松纹瓦',
    '霜伞菌 雪雀羽 冰绒籽 霜白蝶 冰石 雪釉瓷',
    '月光菇 星尾雀 蓝风籽 月影蝶 紫晶 星纹砖'
  ].map(v=>v.split(' '));
  const hints=['在树根和灌丛下翻找','在树洞旁嘎叫','对着绒球扇翅','切换轻步，停在蝶花旁','冲刺擦过岩缝里的矿石','翻找断墙和屋脚的碎陶'];
  // The same footprint table clears trees, flattens foundations, blocks
  // movement and locates the walls in the renderer. Keep the approach open.
  const plots=new Map(),hills=new Map(),remains=[],peaks=[];
  function index(table,p,r){
    for(let i=W.ix(p.x-r);i<=W.ix(p.x+r);i++)for(let j=W.iz(p.z-r);j<=W.iz(p.z+r);j++){
      const k=W.code(i,j);
      if(!table.has(k))table.set(k,[]);
      table.get(k).push(p);
    }
  }
  function plot(p){
    p.walls=[];
    // Half extents of the stone footings, including the broken house's
    // intact plinth. The same bounds are used for grading and collision.
    const wall=(x,z,w,d,type)=>p.walls.push({x,z,w,d,type});
    switch(p.style){
      case 0:case 2:case 4:
        for(const x of [-7.5,-2.5,2.5,7.5])wall(x,0,.98,1.145,'pier');break;
      case 1:case 3:
        wall(-4.93,-.31,2.26,1.78,'gable');wall(.38,-1.51,2.26,1.78,'broken');
        wall(5.31,.17,1.575,1.41,'tower');break;
      case 5:case 6:
        for(const x of [-2.66,2.66])wall(x,0,.8,.945,'pillar');
        for(const x of [-6.5,6.5])wall(x,-.4,1.575,1.41,'tower');break;
      case 7:
        for(const x of [-3.79,3.79])wall(x,0,.935,1.18,'arm');break;
      case 8:
        wall(-5,0,2.26,1.78,'gable');wall(5,0,2.26,1.78,'broken');
        for(const x of [-1.62,1.62])wall(x,-.62,.198,.198,'pole');break;
    }
    // At the village boundary a whole slope can run beneath a single
    // building. Balance cut and fill before fitting the surrounding bank.
    if(W.edge(p.x,p.z)<7){
      let lo=Infinity,hi=-Infinity;
      for(const a of p.walls)for(const u of [-a.w,a.w])for(const v of [-a.d,a.d]){
        const y=T.land(p.x+(a.x+u)*p.scale,p.z+(a.z+v)*p.scale);
        lo=min(lo,y);hi=max(hi,y);
      }
      p.base=(lo+hi)*.5;
    }
    index(plots,p,15);remains.push(p);
  }
  for(const [j,p] of [...W.riddles,...relics].entries()){
    const style=[0,1,2,3,4,5,6,7,3,1,5,8,2,1,5,8][j];
    // Behind the clearing, never under the existing puzzle or the arrival.
    const z=p.z-(j<12?10.25:5.8);
    plot({x:p.x,z,style,j,scale:j<8?1.21:j<12?.74:1,base:j<12?T.land(p.x,z):p.base});
  }
  const at=(x,z)=>W.code(W.ix(x),W.iz(z));
  // Apply after the lakeshore, village seam and puzzle banks. Support all
  // vertices of the one-metre triangles straddling a footing. Leave the
  // shipwreck's excavated inlet open between its two buildings.
  function plotGrade(x,z,y){
    const area=plots.get(at(x,z));
    if(!area)return y;
    for(const p of area){
      const dx=x-p.x,dz=z-p.z;
      if(abs(dx)>15||abs(dz)>8.3)continue;
      const wreck=p.j===15,rim=wreck?.47:1;
      // The village mesh has quarter-metre triangles until the tile seam.
      // Use the finer grid on the downhill side towards the dock.
      const rimZ=abs(p.z)<32&&abs(p.x)<47&&dz<0?.5:rim;
      const blend=wreck?1:3.26;
      let gap2=blend*blend;
      for(const a of p.walls){
        const u=max(0,abs(dx-a.x*p.scale)-a.w*p.scale-rim);
        const v=max(0,abs(dz-a.z*p.scale)-a.d*p.scale-rimZ);
        gap2=min(gap2,u*u+v*v);
      }
      if(gap2<blend*blend)y=p.base+(y-p.base)*smooth(0,blend,Math.sqrt(gap2));
    }
    return y;
  }
  // The landing is at the open end of each composition. Survey points,
  // ground cuts, building footprints and the renderer all use this origin.
  const routes=[
    [[573,33,'柚香梯田'],[1074,52,'双根古榕'],[1576,71,'荒蜂坡']],
    [[485,429,'枫顶老街'],[800,726,'红枫悬桥'],[1272,1171,'断轨坡']],
    [[-94,694,'鹭影苇荡'],[-133,1189,'沉钟水殿'],[-149,1391,'高脚渔湾']],
    [[-544,423,'三磨风坡'],[-1065,829,'牧云石拱'],[-1471,1144,'落霞峡谷']],
    [[-742,-56,'螺旋采坑'],[-1042,-70,'天车矿井'],[-1566,-95,'余烬炉台']],
    [[-600,-584,'雾杉门'],[-863,-840,'树冠驿舍'],[-1179,-1147,'千羽回声堂']],
    [[55,-822,'雪窝暖泉'],[64,-989,'蓝冰裂谷'],[79,-1268,'雪埋旧驿']],
    [[711,-556,'蓝铃花海'],[953,-755,'月轮星台'],[1378,-1103,'双月湖']]
  ];
  const cuts=new Map(),ways=[],shelters=[];
  for(const [i,row] of routes.entries())for(const [j,[x,z,label]] of row.entries()){
    const q=W.place('pass'+i+'-'+j,x,z,'landmark',label);
    const water=i===2||i===7&&j!==0||i===6&&!j;
    const p=Object.assign(q,{pass:true,relic:true,j,water,range:3.8,word:'远眺',
      base:water?.26:max(3,W.height(x,z)),walls:[],houses:[]});
    index(cuts,p,48);ways.push(p);
    const wall=(x,z,w,d=w)=>p.walls.push([x,z,w,d]);
    function house(model,x,z,size){
      const h={model,x:p.x+x,z:p.z+z,size,c:1,s:0,i};
      p.houses.push(h);shelters.push(h);
      wall(x,z,(model.startsWith('Watch')?1.9:2.51)*size,2.12*size);
      if(![8,14].includes(i*3+j)){
        const r=model.startsWith('Watch')?2.05:3.08;
        for(const d of [-1,1]){
          // Keep the listening trail open between the snow wall and the huts.
          if(i===6&&j===2&&x*d>0)continue;
          wall(x+d*r*size,z,.12*size,2.1*size);
        }
      }
    }
    switch(i*3+j){
      case 0:for(const side of [-1,1])for(const z of [-3,-8,-13])wall(side*6,z,.37);break;
      case 1:case 15:for(const side of [-1,1])wall(2.8*side,-5,1.12);break;
      case 2:house('PorchBay',-5,-6,.82);for(let k=0;k<3;k++)wall(3+k*1.51,-4,.52);break;
      case 3:house('PorchBay',-5,-5,.94);house('PorchRose',.57,-7,.86);house('WatchDial',6,-6,.8);break;
      case 4:for(const side of [-1,1])wall(0,-5+side*1.24,9,.056);break;
      case 5:house('PorchLog',-6,-7,.74);break;
      case 7:case 17:
        // Leave room for the eaves of the houses on the submerged street.
        p.piers=i*3+j===7?[-10.95,-3,3,10.95]:[-7,-3,3,7];
        for(const x of p.piers)wall(x,-7,.67);
        if(i*3+j===7){
          p.street=[];
          for(const d of [-1,1]){
            for(const [k,z] of [-6.5,-11,-15].entries()){
              const model=['PorchBay','PorchLog','PorchRose'][d>0?k:2-k];
              p.street.push({x:p.x+7.8*d,z:p.z+z,c:0,s:-d,size:.59,model,submerged:true});
              wall(7.8*d,z,1.62,1.76);
            }
            wall(1.66*d,-13.68,.34);
          }
        }else{
          wall(0,-11.67,6.61,4.76);
          for(const d of [-1,1]){
            wall(d*7.5,-2.38,.14,2.93);wall(d*5.66,1.03,1.94,.19);
          }
        }
        break;
      case 8:
        house('PorchLog',-6,-6,.91);house('PorchBay',6,-6,.8);
        // Half-widths of the two timber decks, including the doorstep
        // and the fixed end of the winch bridge.
        p.decks=p.houses.map(h=>{
          const deck={u:h.x-p.x,v:-5.39,w:3*h.size,d:3.18,top:0};
          deck.rows=[-1,1].map(s=>({u:deck.u+s*(deck.w-.32),
            posts:[-1,0,1].map(d=>deck.v+d*(deck.d-.31)),embed:.31}));
          h.stilts=deck;
          return deck;
        });
        for(const s of [-1,1])p.decks.push({u:5.01*s,v:-2.25,w:2.07,d:.765,top:.089});
        break;
      case 9:house('WatchMill',0,-7,1.12);house('WatchMill',-8,-4,.71);house('WatchMill',8,-5,.83);break;
      case 10:for(const d of [-1,1])wall(d*6,-5,2.15,2.1);break;
      case 11:house('PorchBay',-6,-6,.92);break;
      case 13:
        p.beams=[[0,8.92,-6,6.83,.23,.61]];
        for(const s of [-1,1]){
          for(const z of [-3,-9])wall(s*3,z,.35);
          p.beams.push([0,8.09,-6+3*s,7.56,.51,.62],[s*3.15,8.62,-6,.86,.47,7.62]);
        }
        break;
      case 14:
        house('Workshop',-3,-6,1);wall(3,-6,1.88);
        wall(-5.45,.67,1.683,1.91);wall(6.21,-5.96,1.04,3.14);
        wall(-3.35,-9.22,4.67,.14);
        for(const d of [-1,1]){
          wall(d*7.92,-5.855,.16,3.38);wall(d*7.92,1.64,.16,1.54);
          wall(d*5.5,3.12,2.46,.16);
        }break;
      case 16:for(const d of [-1,1])wall(d*6,-5.51,.93,1.67);break;
      case 18:house('PorchLog',-7,-5,.85);break;
      case 19:for(const d of [-1,1])for(let a=0;a<4;a++)wall(d*(4+a%2),-3-a*4,1.44);break;
      case 20:house('PorchLog',-4,-7,.9);house('WatchDial',4,-6,.86);
        for(const d of [-1,1]){
          wall(d*2.2,-13.68,.48);wall(d*6.7,-9.05,1.21);
          for(let j=0;j<5;j++)wall(d*(3.3+j*1.03),-13.61+j*.82,1.19,1.01);
        }
        wall(0,-17.4,2.41,.68);
        break;
      case 22:wall(0,-8,2.23);for(const x of [-6,6])wall(x,-8,.57);break;
    }
  }
  const passAt=(x,z)=>cuts.get(at(x,z))?.find(p=>abs(p.x-x)<48&&abs(p.z-z)<48);
  // A single continuous surface, including the stream banks and the
  // winding path through the reeds. The old survey sites stay outside it.
  function shape(p,x,z,y){
    const u=x-p.x,v=z-p.z,d=hypot(u,v),a=abs(u),n=p.i*3+p.j;
    if(d>=43)return y;
    const lip=smooth(10,22,d),bend=sin(v*.26+.21*u)*1.45;
    const rim=smooth(10,24,a+bend)*smooth(-24,-9,-v);
    let h=p.base;
    if(p.water){
      const channel=n===6?abs(u-3.4*sin(.25*v)):0;
      const wet=n===6?smooth(1.4,2.6,channel)*(.28+.72*smooth(4,6.3,channel))*smooth(14,9,a):
        n===18?1-smooth(.73,1.1,hypot((u-1)/6,(v+8)/5)):
        n===8?smooth(1.81,4.4,-v+.25*sin(u*1.36))*smooth(11.65,7.76,a+.59*sin(.83*v))*smooth(17,11,-v+.65*sin(.68*u)):
        n===23?1-smooth(.67,1.06,hypot((abs(u+.96*sin(v*.33))-7.3)/6.26,(v+9.1+1.23*sin(u*.27))/8.7)):
        smooth(1.45,4.5,-v+sin(u*.72)*.52)*smooth(16,10,abs(u+bend)+.013*(v+8)**2);
      h-=wet*(n===18?1.25:n===7?4.48:2.45);
      if(n===22)h+=(p.base-h)*(1-smooth(1.27,2.07,hypot(u,max(0,-v-4.76))));
      h+=rim*(n===18?10:2.4);
    }else{
      const flank=smooth(9.5,25,a+1.75*bend);
      switch(n){
        case 0:case 21:
          for(let k=0;k<4;k++)h+=(n===0?1.61:.84)*smooth(0,2.5,-v-4-5*k+.93*sin(u*.49+k));
          break;
        case 4:h+=5*smooth(3,9,a)*smooth(10,2,abs(v+5));break;
        case 5:h+=.21*max(0,-v-6)*smooth(3,7,a);break;
        case 10:case 11:case 19:
          h+=(n===19?20:13)*flank*(.9+.18*cos(.48*v+u*.11))+.31*max(0,-v-10);
          if(n===19)h-=.83*(1-smooth(.79,1.04,hypot(u/3.83,(v-6)/2.57)));
          break;
        case 12:case 13:
          for(let k=0;k<4;k++)h+=2.48*smooth(0,2.85,hypot(u,v+4)-9-k*4)*smooth(0,7,a+2-v*.45);
          break;
        case 20:h+=3*smooth(0,6,-v-7+sin(u*.62))+rim*11;break;
        default:h+=rim*(p.i===5?9:5);
      }
    }
    let ground=y+(h+.51*lip*sin(.45*u)*cos(.61*v)-y)*(1-smooth(16,43,d));
    // Flatten the footprint and front steps, then blend the uphill cut
    // back into the slope. The channel between the fishing huts stays open.
    if(n===8)return ground;
    for(const q of p.houses){
      const tower=q.model.startsWith('Watch'),dx=abs(x-q.x),dz=z-q.z;
      const edge=max(dx-(tower?2.15:3.16)*q.size,-dz-2.34*q.size,dz-3.82*q.size);
      if(edge<3.7)ground+=(p.base-ground)*(1-smooth(.83,3.7,edge));
    }
    return ground;
  }
  // Deck is above the ravine. Match its sag and the two uphill approaches.
  function crossing(x,z){
    if(W.onArch(x,z))return W.archHeight(z-W.reedBridge.z);
    const bay=ways[8];
    if(abs(x-bay.x)<10&&abs(z-bay.z+5)<5){
      let deck=null;
      for(const q of bay.decks)if(abs(x-bay.x-q.u)<=q.w&&abs(z-bay.z-q.v)<=q.d)
        deck=max(deck??-Infinity,bay.base+q.top);
      if(deck!==null)return deck;
    }
    const p=ways[4],u=abs(x-p.x);
    if(u>9.8||abs(z-p.z+5)>1.27)return null;
    return p.base+3.72+1.35*(u/9.8)**2;
  }
  function border(x,z){
    const p=passAt(x,z);
    if(!p)return;
    const u=x-p.x,v=z-p.z;
    if(p.decks&&p.decks.some(q=>abs(u-q.u)<q.w+.49&&abs(v-q.v)<q.d+.55))return 0;
    if(p.i===6&&p.j===0&&hypot(u-1,v+8)<16)return 0;
    if(p.i===2&&!p.j&&abs(v)<15&&abs(u)<14&&abs(u-3.4*sin(v*.25))>1.6){
      return -.96*smooth(-.83,.42,sin(.58*v+.25*u)+.64*sin(.65*u-.4*v));
    }
  }
  // Distant ridges have a climbable saddle and a second, lower shoulder.
  // Avoid towns and waterways, whose shore profiles are used for gameplay.
  function peak(x,z,h,r){
    const q={x,z,r,h,i:W.sector(x,z)};index(hills,q,r*1.4);peaks.push(q);
  }
  for(const p of W.sites){
    if(!p.scenery||!p.id.startsWith('field-d')||p.kind==='pond'||W.edge(p.x,p.z)<100||
       W.inTown(p.x,p.z,44)||W.nearby(p.x,p.z,54).some(a=>!a.scenery))continue;
    const rand=W.random(Math.round(p.x),Math.round(p.z),3867);
    const y=W.height(p.x,p.z);
    if(y<1.9)continue;
    if(rand()<[.25,.26,.1,.21,.54,.43,.67,.32][p.i]){
      const r=24+rand()*18;
      peak(p.x,p.z,r*(.35+rand()*.24),r);
    }else if(!W.traces.includes(p.kind)&&rand()<.15){
      const style=[0,1,8,3,4,5,6,7][p.i];
      plot({x:p.x,z:p.z-4.36,base:y,style,scale:.61+.48*rand(),j:-1});
    }
  }
  peak(-9,-104,16,25);peak(30,-112,21,32);
  peak(94,-24,12,21);peak(-114,-11,13,22);
  const titlesHigh=['蜜色断崖','霜叶台','千湖角','逐风脊','琥珀天阶','松海屏风','雪顶天门','夜蓝山'];
  const lookouts=titlesHigh.map((label,i)=>{
    const list=peaks.filter(q=>q.i===i&&q.h>11&&W.edge(q.x,q.z)>110);
    const score=q=>q.h-.008*hypot(q.x,q.z)+.23*W.height(q.x,q.z);
    const p=list.sort((a,b)=>score(b)-score(a))[0];
    return {...p,label,id:'lookout'+i,findable:true,lookout:true,relic:true,word:'远眺',range:2.2};
  });
  // Larger shoulders on the far side of the passes. Each saddle is an
  // actual low route across the massif. Use a separate grid so there is
  // no mountain scan in the terrain or motion hot path.
  const spurs=new Map();
  const ranges=[
    [892,131,32],[1036,844,42],[-164,882,29],[-671,618,38],
    [-1412,-174,54],[-961,-1055,48],[146,-901,74],[1087,-963,44]
  ].map(([x,z,relief],i)=>{
    const yaw=Math.atan2(z,x)+.49;
    const p={x,z,relief,i,c:cos(yaw),s:sin(yaw)};
    index(spurs,p,108);return p;
  });
  function rangeAt(x,z){
    return spurs.get(at(x,z))?.find(p=>(p.x-x)**2+(p.z-z)**2<108*108);
  }
  function ridgeHeight(p,x,z){
    const dx=x-p.x,dz=z-p.z;
    const u=dx*p.c+dz*p.s,v=dz*p.c-dx*p.s;
    const axis=v+6*sin(.077*u)+4*sin(.069*v);
    const spine=1-smooth(1,84,abs(axis));
    const saddle=.51+.49*smooth(2,39,abs(u-17));
    return p.relief*spine*saddle*(1-smooth(35,108,hypot(dx,dz)));
  }
  function terrain(x,z,y){
    if(W.front)y=W.front.relief(x,z,y);
    const key=at(x,z),ridge=hills.get(key);
    if(ridge&&y>0){
      let top=0;
      for(const p of ridge){
        const dx=(x-p.x)/p.r,dz=(z-p.z)/p.r;
        if(abs(dx)>1.35||abs(dz)>1.35)continue;
        const d=hypot(dx+.1*sin(4*dz),dz+.07*sin(5*dx));
        const second=hypot(dx-.59,dz+.19);
        const crest=max(1-smooth(.02,1,d),.66*(1-smooth(.07,.72,second)));
        top=max(top,crest*p.h);
      }
      y+=top*smooth(0,3.4,y);
    }
    const mountain=rangeAt(x,z);
    if(mountain)y+=ridgeHeight(mountain,x,z);
    const nearby=plots.get(key);
    if(nearby)for(const p of nearby){
      const dx=abs(x-p.x),dz=abs(z-p.z);
      const w=max(dx/p.scale-8.4,dz/p.scale-2.41);
      if(w<4)y+=(p.base-y)*(1-smooth(0,4,w));
    }
    if(abs(x)<110&&abs(z)<103)for(const p of relics){
      const dx=x-p.x,dz=z-p.z;
      if(abs(dx)>17||abs(dz)>17)continue;
      const d=hypot(dx,dz);
      y+=(p.base-y)*(1-smooth(7.9,16,d));
      if(p.i===3)y-=1.92*(1-smooth(.71,1.14,hypot(dx/3.96,(dz+1.43)/2.57)));
    }
    const cut=cuts.get(key);
    if(cut)for(const p of cut)y=shape(p,x,z,y);
    if(W.front)y=W.front.landform(x,z,y);
    return W.trailHeight?W.trailHeight(x,z,y):y;
  }
  function reserve(x,z,m){
    if(W.skyRoutes?.reserved(x,z,m))return true;
    const site=W.front?.at(x,z,92);
    if(W.trailAt?.(x,z,7+m)||site&&abs(x-site.x)<44+m&&z-site.z> -70-m&&z-site.z<21+m)return true;
    const pass=passAt(x,z);
    if(pass){
      const u=x-pass.x,v=z-pass.z;
      if(abs(u)<11+m&&abs(v+4)<9+m||abs(u)<5+m&&v>2&&v<11+m)return true;
      if(pass.i===4&&pass.j===0&&hypot(u,v+4)<22+m)return true;
      if(pass.i===2&&pass.j===0&&abs(v)<16&&abs(u-3.4*sin(v*.25))<2+m)return true;
    }
    if(W.yards?.at(x,z,m)||W.roadNet?.on(x,z,m))return true;
    if(lookouts.some(q=>abs(x-q.x)<4+m&&abs(z-q.z)<4+m))return true;
    if(abs(x)<104&&abs(z)<99&&relics.some(p=>hypot(x-p.x,z-p.z)<7.3+m))return true;
    const area=plots.get(at(x,z));
    return !!area&&area.some(p=>abs(x-p.x)<9*p.scale+m&&abs(z-p.z)<2.18*p.scale+m);
  }
  const chests=[[4.86,1.91],[4.32,.11],[-4.49,-2.32],[4.58,1.08]];
  function ruinWall(x,z,m){
    const p=passAt(x,z);
    if(p&&p.walls.some(([u,v,w,d])=>abs(x-p.x-u)<w+m&&abs(z-p.z-v)<d+m))return true;
    if(abs(x)<100&&abs(z)<92){
      // Struts and load-bearing parts, leaving the middle of each aisle clear.
      for(const p of relics){
        const u=x-p.x,v=z-p.z;
        if(abs(u)>8||abs(v)>7)continue;
        const pier=(x,z,w,d)=>abs(u-x)<w+m&&abs(v-z)<d+m;
        if(pier(...chests[p.i],.63,.42))return true;
        if(p.i===0&&(pier(-4.49,-3.63,.76,.71)||pier(4.44,-.68,.91,.55)))return true;
        if(p.i===1&&(pier(-4.46,-.57,.102,.102)||pier(-.46,-.57,.102,.102)))return true;
        if(p.i===2&&pier(u<0?-1.57:1.57,-2.16,.362,.34))return true;
      }
    }
    const area=plots.get(at(x,z));
    if(!area)return false;
    for(const p of area){
      if(abs(z-p.z)>3.3*p.scale+m)continue;
      const dx=(x-p.x)/p.scale,dz=(z-p.z)/p.scale;
      for(const a of p.walls)if(abs(dx-a.x)<a.w+m/p.scale&&abs(dz-a.z)<a.d+m/p.scale)return true;
    }
    return false;
  }
  const words=['翻找','唤鸟','扇风','观蝶','撞石','拾陶'];
  function populate(cell,central){
    const finds=cell.finds=[];
    if(central)return;
    const key=W.code(cell.i,cell.j),rand=W.random(cell.i,cell.j,82264);
    const cx=cell.x+16,cz=cell.z+16;
    function add(x,z,k,habitat){
      if(W.ix(x)!==cell.i||W.iz(z)!==cell.j||!W.inside(x,z)||W.edge(x,z)<11||
         (habitat!=='yard'&&W.inTown(x,z,2))||reserve(x,z,.48)||ruinWall(x,z,.4))return false;
      const y=T.land(x,z),wet=y<-.27;
      const dryFloor=habitat==='yard'?.1:.18; // Lakeside foundations sit at .12.
      if(wet?habitat!=='pool'||y>-.64:habitat==='pool'||y<dryFloor)return false;
      if(!wet&&(abs(T.land(x+.5,z)-T.land(x-.5,z))>.52||abs(T.land(x,z+.5)-T.land(x,z-.5))>.52))return false;
      if(abs(x-10)<2.4&&abs(z)<100||abs(z-3)<2.1&&abs(x)<110||
         cell.props.some(p=>hypot(p.x-x,p.z-z)<.94)||
         W.nearby(x,z,9).some(p=>!p.scenery)||finds.some(p=>hypot(p.x-x,p.z-z)<10))return false;
      if(!wet&&abs(W.cover(x,z))>.66)return false;
      const i=W.sector(x,z);
      finds.push({x,z,i,k,id:'specimen'+key+'_'+finds.length,token:i*6+k,wet,habitat,
        findable:true,label:plants[i][k],word:wet?'潜寻':words[k],range:1.57,h:.58});
      return true;
    }
    // A fallen sherd belongs to a wall or an inhabited yard. Use a
    // fixed offset from its source so neighbouring tiles cannot duplicate it.
    for(const p of plots.get(key)||[]){
      if(p.j>=0&&p.j<12)continue;
      if(add(p.x+4.65*p.scale,p.z+3.52*p.scale,5,'masonry'))break;
    }
    const town=W.inTown(cx,cz,23);
    if(town&&!finds.length){
      for(const q of town.houses.slice(0,3)){
        for(const side of [-1,1]){
          const u=side*(q.w+1.12),v=.53*q.d;
          const x=q.x+u*q.c+v*q.s,z=q.z-u*q.s+v*q.c;
          if(W.road(town,x,z)<1.85||W.townBlocked(x,z,.46)||town.props.some(a=>hypot(a.x-x,a.z-z)<1.2)||
             W.nearby(x,z,9).some(p=>!p.scenery)||abs(W.cover(x,z))>.66||T.land(x,z)<.1)continue;
          add(x,z,5,'yard');
          break; // Keep the same wall even when the other side falls in another tile.
        }
        if(finds.length)break;
      }
    }
    // One main group near the middle, occasionally a second in a
    // different habitat. Prefer a real host to dressing an empty patch.
    const limit=rand()<.32?2:1;
    const hosts=cell.props.map(p=>({p,score:hypot(p.x-cx,p.z-cz)+rand()*9})).sort((a,b)=>a.score-b.score);
    for(const {p} of hosts){
      if(finds.length>=limit)break;
      const tree=p.model.startsWith('Tree'),stone=p.model==='rock';
      const k=tree?(rand()<.5?0:1):stone?4:p.model==='Verge'?2:p.model==='Posy'?3:0;
      if(finds.some(q=>q.k===k))continue;
      const a=rand()*6.28,r=tree?1.77:1.23;
      add(p.x+sin(a)*r,p.z+cos(a)*r,k,tree?'wood':stone?'stone':p.model);
    }
    if(!finds.length){
      for(let j=0;j<9;j++){
        const x=cx+rand()*15-7.5,z=cz+rand()*15-7.5;
        if(T.wet(x,z)?add(x,z,4,'pool'):add(x,z,rand()<.5?2:3,'meadow'))break;
      }
    }
    // Wind feathers have a roost. Leave open ground and fields of water clear.
    const perch=cell.trees.find(q=>q.size>.89);
    if(perch&&rand()<.46&&!W.inTown(perch.x,perch.z,3)){
      const x=perch.x+1.05,z=perch.z+.86;
      if(W.inside(x,z)&&T.land(x,z)>.15&&!reserve(x,z,1)&&!finds.some(q=>hypot(q.x-x,q.z-z)<2.5)&&
         !cell.props.some(q=>hypot(q.x-x,q.z-z)<1))
        cell.feathers.push({x,z,id:'f'+key});
    }
  }
  Object.assign(W,{ways,shelters,passAt,ranges,rangeAt,ridgeHeight,border,crossing,terrain,plotGrade,reserve,populate,ruinWall,plots,remains,peaks,relics,lookouts,album:{names,plants,colors,hints}});
  // The lock, bill, lid and emerging enamel share this single timeline.
  T.unlatch=function(t){
    const pull=smooth(.05,.39,t)*(1-smooth(.39,.64,t));
    const rise=smooth(.39,.88,t),spring=sin((t-.88)*15)*Math.exp(-max(0,t-.88)*7);
    return {pull,lid:rise*1.94+(t>.88?.23*spring:0),glint:smooth(.56,1.02,t)*(1-smooth(1.48,1.91,t))};
  };
  T.explore=function(g,l,e,send,go){
    const badges=new Set(),samples=new Set(),solved=new Set();
    const seen=new Set();
    const f={seen,panorama:0,badges,samples,solved,display:-1,local:null,opening:null,near:[],finds:[],age:0};
    const busy=()=>!!f.opening&&f.opening.t<.65;
    const vaults=[...W.riddles,...relics].map((p,j)=>{
      const a={p,j,steps:[],flow:[0,0,0],key:0,swing:0,velocity:0,ropes:[true,true]};
      function add(x,z,word,range=1.55){
        const item={x:p.x+x,z:p.z+z,id:'vault'+j+'-'+a.steps.length,findable:true,a,word,range,h:.72};
        a.steps.push(item);return item;
      }
      const [cx,cz]=chests[j-12]||[3.72,3.06];
      a.box=add(cx,cz,'开箱',1.68);
      if(j===12)for(const x of [-2.68,0,2.68])add(x,-.84,'转闸');
      if(j===13)add(-2.61,-.57,'取匙',2.27);
      if(j===14)add(0,-2.16,'撞钟',2.42);
      if(j===15)for(const x of [-1.92,1.92])add(x,-1.43,'解缆',1.48);
      return a;
    });
    f.vaults=vaults;
    const unlocked=a=>a.j<12?e.lit.has(a.p.id):solved.has(a.j);
    const text=['三道闸共用传动杆。转动左闸会带动右闸，蓝槽朝向水流就能接通。','旧钥匙挂在晾衣绳上。扇起风，再去捡。','在钟下嘎叫。等钟摆回红线附近，再叫一声。','两根绳子系在水下。游到浮标下潜水解开。'];
    const sound=k=>send('sound',k);
    function spark(q,c='gold',n=10,h=.74){send('burst',{x:q.x,z:q.z,h},c,n);}
    function unlock(a){
      if(unlocked(a))return;
      solved.add(a.j);send('reward','ruin',4,{at:a.box,zone:a.j-12});spark(a.box,'gold',18);
      send('field','锁开了 · '+a.p.label,1.9);send('save');
    }
    function collect(q){
      if(samples.has(q.token))return;
      samples.add(q.token);spark(q,q.wet?'blue':'gold');
      l.notebook?.sample(q);
      const first=q.token-q.token%6;
      const regionDone=[0,1,2,3,4,5].every(j=>samples.has(first+j));
      send('reward','sample',samples.size===48?5:regionDone?3:1,{at:q,full:samples.size===48});
      send('field',q.label+'　'+samples.size+' / 48',1.63);send('save');
    }
    function inspect(q){
      if(q.wet)return '在水光处潜水';
      return hints[q.k];
    }
    function use(q){
      if(busy()||e.flight||l.ride||dist(g,q)>q.range+.19)return;
      g.yaw=T.angle(g,q);
      const a=q.a;
      if(q.lookout){
        f.panorama=f.panorama?0:6.4;
        if(f.panorama){
          g.yaw=Math.PI;
          const first=!seen.has(q.i);seen.add(q.i);spark(q,'leaf');
          send('reward','vista',first?(seen.size===8?5:3):1,{at:q,full:first&&seen.size===8});
          send('field',q.label+'　'+seen.size+' / 8',1.72);send('save');
        }
        return;
      }
      if(!a){
        if(!q.wet&&(q.k===0||q.k===5)){g.peck=.38;collect(q);}
        else send('field',inspect(q));
        return;
      }
      if(q===a.box&&unlocked(a)){
        if(badges.has(a.j)||f.opening)return;
        g.route=[];g.yaw=T.angle(g,q);f.opening={a,t:0};sound('drop');return;
      }
      if(unlocked(a))return;
      if(q===a.box){send('field',text[a.j-12]);return;}
      if(a.j===12){
        const k=a.steps.indexOf(q)-1;
        g.peck=.38;
        // One quarter turn also rotates the next gate by half a turn.
        a.flow[k]=(a.flow[k]+1)%4;
        if(k<2)a.flow[k+1]=(a.flow[k+1]+2)%4;
        spark(q,'blue',5);sound('clatter');
        if(a.flow.every(v=>v===1))unlock(a);
      }else if(a.j===13&&a.key===1){g.peck=.38;a.key=2;unlock(a);}
      else send('field',text[a.j-12]);
    }
    function actions(list){
      if(e.flight||l.ride||busy())return;
      for(const p of lookouts)if(dist(g,p)<16)list.push(p);
      for(const a of f.near){
        if(badges.has(a.j))continue;
        const open=unlocked(a);
        if(a.j<12&&!open)continue;
        a.box.word=open?'开箱':'看锁';list.push(a.box);
        if(!open)for(let i=1;i<a.steps.length;i++){
          if(a.j===15&&!a.ropes[i-1])continue;
          if(a.j===13)a.steps[i].word=a.key?'取匙':'看绳';
          list.push(a.steps[i]);
        }
      }
      for(const q of f.finds)if(!samples.has(q.token)&&dist(g,q)<15)list.push(q);
    }
    function skill(call){
      if(busy())return true;
      const a=f.local;
      if(a&&!unlocked(a)){
        const q=a.steps[1];
        if(!call&&a.j===13){
          l.spread();
          if(!a.key&&dist(g,q)<2.82){a.key=1;spark(q,'leaf');sound('drop');}
          return true;
        }
        if(call&&a.j===14&&dist(g,q)<2.84){
          if(abs(a.swing)<.39){
            a.velocity=(a.velocity<0?-1:1)*(abs(a.velocity)+2.26);
            sound('chime');spark(q,'gold',7,1.65);
          }else sound('clatter');
          return true;
        }
      }
      for(const q of f.finds)if(!q.wet&&!samples.has(q.token)&&dist(g,q)<2.16&&q.k===(call?1:2)){
        if(!call)l.spread();
        collect(q);return true;
      }
      return false;
    }
    let refX=Infinity,refZ=Infinity,still=0;
    function refresh(){
      refX=g.x;refZ=g.z;f.finds.length=0;
      for(let i=W.ix(g.x)-2;i<=W.ix(g.x)+2;i++)for(let j=W.iz(g.z)-2;j<=W.iz(g.z)+2;j++){
        const cell=W.cell(i,j);f.finds.push(...cell.finds);
      }
      f.near=vaults.filter(a=>dist(a.p,g)<35);
    }
    function tick(dt,time){
      f.age+=dt;
      f.panorama=g.speed>.25||e.flight?0:max(0,f.panorama-dt);
      if(hypot(g.x-refX,g.z-refZ)>11)refresh();
      const o=f.opening;
      if(o){
        o.t+=dt;
        if(o.t>=.55&&!badges.has(o.a.j)){
          badges.add(o.a.j);f.display=o.a.j;
          send('reward','badge',badges.size===16?5:o.a.j>=12?4:3,{at:o.a.box,full:badges.size===16,zone:o.a.j%4,priority:5});
          spark(o.a.box,'gold',21,1.08);send('save');
          send('field','获得胸针 · '+names[o.a.j]+'　'+badges.size+' / 16',2.1);
        }
        if(o.t>1.98)f.opening=null;
      }
      if(e.flight||l.ride||g.holding){f.local=null;return;}
      const a=f.near.find(a=>a.j>=12&&dist(g,a.p)<7.85)||null;
      if(a!==f.local){
        if(a&&!unlocked(a))send('field',a.p.label+' · '+['水道断流了','风吹得衣架直晃','钟声需要再响一些','水下有什么拉着浮标'][a.j-12],2.6);
        f.local=a||null;
      }
      if(a?.j===14){
        a.velocity-=dt*(9.81*a.swing+.92*a.velocity);
        a.swing+=dt*a.velocity;
        if(abs(a.swing)>.86)unlock(a);
      }
      if(a?.j===15&&!unlocked(a)&&l.dive>0&&T.wet(g.x,g.z)){
        for(let i=0;i<2;i++)if(a.ropes[i]&&dist(a.steps[i+1],g)<1.34){
          a.ropes[i]=false;sound('splash');spark(a.steps[i+1],'blue');
          if(!a.ropes.some(Boolean))unlock(a);
        }
      }
      still=g.quiet&&g.speed<.14&&!g.honk?still+dt:0;
      for(const q of f.finds){
        if(samples.has(q.token)||dist(g,q)>q.range)continue;
        if(q.wet?l.dive>0:q.k===3?still>.57:q.k===4&&g.rush&&g.speed>4.63)collect(q);
      }
    }
    function listen(){
      if(e.pin){e.aim(e.pin);return;}
      if(f.local&&!unlocked(f.local)){send('field',text[f.local.j-12]);return;}
      let q,d=19;
      for(const p of f.finds)if(!samples.has(p.token)&&dist(g,p)<d){q=p;d=dist(g,p);}
      if(q){spark(q,'gold',6);sound('pick');send('field',inspect(q),1.88);}
      else send('field','地图里可以查看附近的遗迹');
    }
    function wear(j){if(badges.has(j)){f.display=f.display===j?-1:j;send('save');}}
    function save(){return {seen:[...seen],badges:[...badges],samples:[...samples],solved:[...solved],display:f.display};}
    function restore(data){
      if(!data)return;
      for(const [key,set,limit,first] of [['seen',seen,8,0],['badges',badges,16,0],['samples',samples,48,0],['solved',solved,16,12]]){
        for(const j of Array.isArray(data[key])?data[key]:[])if(Number.isInteger(j)&&j>=first&&j<limit)set.add(j);
      }
      if(badges.has(data.display))f.display=data.display;
      if(solved.has(12))vaults[12].flow.fill(1);
      if(solved.has(13))vaults[13].key=2;
      if(solved.has(15))vaults[15].ropes.fill(false);
    }
    return Object.assign(f,{actions,tick,use,skill,save,restore,wear,collect,unlocked,busy,listen});
  };
})(globalThis.Trail);
