// Measured in metres from the original landmark entrance. Each walk is a
// polyline [east,south,height]; its top, edges and landings also drive physics.
(function(T){
  'use strict';
  const W=T.wild,{sin,cos,PI,abs,min,max,hypot}=Math;
  const outlines=[
    ['夹层藏卷',-14,-56,'沿书架尽头的木梯上楼，找一页被风卷走的书。','旧书回到了长着榕根的书架。'],
    ['蜜脾花粉',9,-44,'在蜂房的白花里沾上花粉，轻步送往高处的蜂后。','蜂后育房里孵出了新蜂。'],
    ['错轨末班车',-14,-56,'机车在等信号。到扳道房接通两段断轨，再放车。','末班车从双岔道开进了车库。'],
    ['台前与幕后',-2,-48,'站上戏台开幕，记住两面鼓亮起的先后次序，跟着敲三拍。','一曲收场，整座山城亮起灯笼。'],
    ['溺水的钟声',14,-53,'潜入沉钟旁听第一声，在断桥上方的铜钟前用嘎声回应。','水下和岸上的钟声连成一片。'],
    ['逆风入坞',-15,-47,'从船尾登上龙骨，按桅顶的旗向调整前后两面帆。','风灌进了修好的双帆。'],
    ['腹中回声',0,-59,'在喉骨下叫一声。等回声传到胸腔，再叫一声。','骨笛奏出了远古的呼吸。'],
    ['穿云三线',17,-57,'登上放鸢台，向南飞，顺着彩旗穿过三道风门。','三只纸鸢一同越过山脊。'],
    ['井架刹车',-20,-49,'沿西侧坑壁登上制动台，拉闸让吊斗停在铜色卸货口。','一斗琥珀沿滑槽滚进工坊。'],
    ['余火铸印',13,-46,'熔炉鼓风后，趁铜液没冷，沿引槽跑到模具旁。','余火铸出了一枚羽形铜印。'],
    ['树冠归种',-4,-49,'坐东边大树里的吊篮上去，捡一颗种子，送回树心。','老树旁抽出了一株新芽。'],
    ['守望者的目光',0,-61,'从石像足边的眼纹出发。眼睛睁开时停下，闭上后前进。','石像收起目光，让出了归路。'],
    ['冰封的管风琴',0,-52,'在二层高廊松开风箱，再到管风琴前按慢、快的间隔鸣叫三次。','霜羽圣堂的风琴再次奏响。'],
    ['分泉浴场',14,-49,'调节冷、热两股山泉，等温度落在绿区，回到露天池泡汤。','热泉沿竹渠流过了整个浴场。'],
    ['逆行星盘',0,-48,'爬到环形观星台，在星珠经过金线时依次锁住两道星环。','两颗行星在金线上相遇。'],
    ['月下重影',-15,-53,'左岸的月镜会映出另一只鹅。让倒影依次踩亮右岸的三轮月相。','两岸的月光合成了满月。']
  ];
  function plan(p,h,solid){
    const [title,mx,mz,hint,story]=outlines[p.j];
    const walks=[],walls=[],pillars=[],stations=[],towers=[];
    Object.assign(h,{title,mx,mz,hint,story,walks,walls,pillars,stations,shafts:towers});
    const source=h.towers.slice();
    if(p.j===12)source.push([-9,-3,5.05,52,'spire'],[9,-3,5.05,52,'spire']);
    for(const [u,v,r,H,kind] of source){
      const radius=r*.86,level=Math.round(H*(kind==='spire'?.52:kind==='tree'?.61:.56));
      const tower={u,v,r:radius,H,level,kind,i:towers.length};
      towers.push(tower);
      solid(u,v,radius,radius,H,level+4.6).shaft=tower;
    }
    function path(width,...pts){
      const steps=[];
      for(let i=1;i<pts.length;i++){
        const [x,z,y]=pts[i-1],[u,v,b]=pts[i],d=hypot(u-x,v-z);
        const span={x,z,y,u,v,b,d,c:(u-x)/d,s:(v-z)/d,w:width*.5};
        steps.push(span);
      }
      walks.push({width,pts,steps});
    }
    function wall(x,z,w,d,H,type='ruin'){
      walls.push(Object.assign(solid(x,z,w/2,d/2,H),{type}));
    }
    function post(x,z,H,r=1,type='stone'){
      pillars.push(Object.assign(solid(x,z,r,r,H),{type}));
    }
    function circle(x,z,r,n,H,kind,omit=[]){
      for(let i=0;i<n;i++){
        if(omit.includes(i))continue;
        const a=i*PI*2/n;
        post(x+sin(a)*r,z+cos(a)*r,H*(.84+.16*cos(i*5)),.79,kind);
      }
    }
    function act(word,kind,u,v,y=0){
      stations.push({x:p.x+u,z:p.z+v,u,v,y,word,kind,label:title,site:p.j,h:y+.96,range:2.54,
        wonderAct:true,station:stations.length});
    }
    switch(p.j){
      case 0: // Two interlocking catalogue aisles, a reading loft over the stacks.
        path(4,[12,-17,0],[12,-37,8],[-3,-37,8],[-3,-59,10],[-21,-59,10]);
        for(const [x,z,w,d] of [[-15,-30,20,1.8],[-24,-43,2,18],[-10,-42,20,2],[-5,-51,2,9],[6,-53,2,21],[-16,-64,20,2]])
          wall(x,z,w,d,7.4,'shelf');
        for(const [x,z] of [[-26,-31],[5,-34],[-25,-60],[9,-61]])post(x,z,22,1.74,'root');
        act('拾残页','page',-20,-59,10);act('归卷','book',-14,-44);break;
      case 1: // Offset comb cells share edges. The nursery sits on a diagonal stitch.
        path(4.3,[-13,-23,0],[-4,-37,6],[9,-50,9],[20,-57,9]);
        for(const [x,z] of [[-6,-31],[9,-31],[1.5,-44],[16.5,-44],[9,-57],[24,-57]]){
          for(let i=0;i<6;i++){
            const a=i*PI/3,dx=x+7.94*sin(a),dz=z+7.94*cos(a);
            if(pillars.some(q=>hypot(q.u-dx,q.v-dz)<2))continue;
            if(hypot(dx-9,dz+50)<4||hypot(dx+13,dz+23)<3.5||hypot(dx-9,dz+44)<3)continue;
            post(dx,dz,10+4*sin(x+z)+4,.62,'wax');
          }
        }
        act('沾粉','bloom',-13,-23);act('授粉','comb',20,-57,9);break;
      case 2: // Long engine bays and a dog-leg signal bridge crossing the branch line.
        path(3.8,[20,-13,0],[6,-24,6],[6,-39,6],[-22,-39,6],[-22,-26,2],[-22,-19,0]);
        for(const x of [-25,1])for(const z of [-24,-33,-44,-55,-64])post(x,z,13,.7,'iron');
        wall(-11,-65,28,1.4,12,'brick');wall(-25,-53,1.3,18,8,'brick');
        act('扳左岔','switch',-16,-31);act('扳右岔','switch',-6,-47);act('发车','lantern',-6,-39,6);break;
      case 3: // A fan of spectator terraces facing a raised stage, with backstage wings.
        path(4,[-20,-23,0],[-19,-48,6],[-12,-55,6],[10,-55,6],[17,-48,6],[23,-33,0]);
        path(6,[-12,-55,6],[-10,-50,6],[10,-50,6],[10,-55,6]);
        for(const x of [-16,15])for(const z of [-46,-54,-62])post(x,z,16,.82,'lacquer');
        wall(0,-61,24,1,11,'screen');
        for(let i=-3;i<=3;i++)if(i&&i!==-3)wall(i*5.3,-29+.28*i*i,4.3,2.16,1.29,'bench');
        act('开幕','lantern',0,-50,6);act('左鼓','drum',-6,-50,6);act('右鼓','drum',6,-50,6);break;
      case 4: // A ruined aqueduct ends abruptly above a circular bell court.
        path(4.6,[21,0,0],[21,-22,9],[12,-33,9],[-9,-33,9],[-17,-26,9]);
        circle(14,-53,12.4,14,20,'flute',[0,3,6,9,13]);
        for(let i=0;i<4;i++)post(-13+i*8,-33,8.4,1.12,'flute');
        act('听钟','dive',-6,1);act('应钟','bell',-17,-26,9);break;
      case 5: // Sloping dry dock and a single spine between bent ship ribs.
        path(3.95,[-24,-12,0],[-15,-28,6],[-15,-44,10],[-15,-61,11],[-15,-66,11]);
        for(let i=0;i<8;i++)for(const d of [-1,1])post(-15+d*(9.4-abs(i-3.5)*1.23),-28-i*5,14+sin(i*.8)*4,.55,'rib');
        act('转前帆','sail',-15,-29,6.25);act('转后帆','sail',-15,-58,10.82);break;
      case 6: // Spine forks at the skull; asymmetric horns taper above an open bowl.
        path(3.9,[-21,-15,0],[-23,-35,7],[-24,-52,11],[-17,-63,11]);
        path(3.7,[23,-24,0],[20,-43,9],[12,-58,14],[7,-62,14]);
        for(let i=0;i<6;i++)for(const d of [-1,1])post(d*(12+5*sin(i*.78)),-26-i*7,13+7*sin(i*.64),1,'bone');
        act('唤响','horn',0,-27);act('回应','horn',0,-43);break;
      case 7: // Launch path folds back into the wind. The return line is airborne.
        path(4,[-20,-13,0],[-6,-27,7],[-17,-43,12],[0,-51,12],[10,-43,12]);
        for(const [x,z] of [[-23,-20],[-15,-30],[-21,-48],[4,-56],[24,-49],[16,-25]])
          post(x,z,19+5*sin(x),.45,'rig');
        act('放鸢','kite',10,-43,12);
        for(const [x,z] of [[13,-34],[5,-25],[-5,-17]])act('穿过','gate',x,z,6);break;
      case 8: // A terraced open mine wrapping a pearl pool.
        path(4,[-23,-20,0],[-23,-42,8],[-11,-59,13],[11,-59,13],[23,-47,9],[22,-28,5],[8,-22,0]);
        for(const [x,z] of [[-27,-33],[-26,-56],[-3,-64],[17,-62],[26,-32]])post(x,z,17,1.44,'crag');
        wall(-7,-43,4,15,11,'rock');wall(-15,-62,19,4,12,'rock');
        act('松制动','cog',-23,-42,8);break;
      case 9: // Three separate kiln courts fed by a crooked casting gutter.
        path(4,[23,-13,0],[14,-29,7],[0,-37,9],[-13,-28,9],[-21,-21,9]);
        for(const [x,z,H] of [[-6,-45,19],[7,-58,23],[24,-37,16]])post(x,z,H,4.1,'oven');
        wall(-2,-59,1.8,14,9,'brick');wall(18,-63,13,1.3,8,'brick');
        act('鼓风','bellows',-6,-39);act('浇铸','mold',20,-51);break;
      case 10: // Three crowns and a hanging fork returning to the seed bed.
        path(3.7,[17,-12,0],[9,-27,7],[-8,-32,12],[-20,-48,15],[-9,-60,15],[9,-57,13],[9,-27,7]);
        path(3.7,[-20,-48,15],[-24,-34,11]);
        for(const [x,z] of [[-8,-32],[-20,-48],[9,-57]])post(x,z,x===9?11.75:10.25,1.68,'stump');
        act('取种','seed',27,-47.1,towers[0].level);act('埋种','sprout',-4,-43);break;
      case 11: // Alternating blind walls split the sanctuary into three sight lines.
        path(4,[-20,-20,0],[-21,-41,9],[-15,-61,12],[12,-66,12]);
        for(const [x,z] of [[-7,-30],[7,-41],[-7,-52]])wall(x,z,19,2.62,9,'relief');
        for(const [x,z] of [[16,-27],[-17,-36],[16,-52],[-20,-65]])post(x,z,18,1.95,'idol');
        act('屏息','eye',0,-23);act('觐见','eye',0,-61);break;
      case 12: // The only site to retain the old crossing, nave and organ loft.
        act('送风','bellows',h.gallery.u,h.gallery.end+1.55,h.y);
        act('试音','pipes',0,-60);break;
      case 13: // Split-level bath houses with a crooked bamboo flume between them.
        path(4,[19,-10,0],[21,-25,5],[9,-35,5],[-9,-35,8],[-15,-50,8],[-7,-60,8]);
        for(const [x,z] of [[-14,-26],[15,-46],[2,-58]]){
          for(const a of [-1,1])for(const d of [-1,1])post(x+6*a,z+5*d,9,.51,'cedar');
        }
        act('添热','hot',-10,-35,8);act('添凉','cold',9,-35,5);act('入浴','dip',0,1);break;
      case 14: // Rising helical observatory, open to the sky.
        {
          const turns=[];
          for(let i=0;i<=15;i++){
            const a=i*PI/6,x=17*sin(a),z=-48+17*cos(a);
            turns.push([x,z,min(14,i*1.4)]);
            if(i>1&&i<12)post(x,z,min(13.35,i*1.4-.65),.64,'flute');
          }
          path(4.36,...turns);act('锁星','dial',...turns[13]);
        }break;
      case 15: // The original is on the west bank. Only the reflection visits the east.
        path(3.8,[-21,-23,0],[-12,-34,5],[-19,-48,9],[-14,-62,9],[-3,-65,9]);
        path(3.8,[20,-24,0],[13,-36,6],[21,-49,9],[15,-60,9]);
        for(const d of [-1,1])for(let i=0;i<5;i++)post(d*(22+sin(i)*3),-28-i*8,10+i*2,.66,'moon');
        act('照月','mirror',-6,-26);
        for(const [x,z] of [[12,-34],[5,-46],[13,-58]])act('映月','moon',x,z);break;
    }
    // Space structural supports by load and span. Short crossings hang from
    // their ends; a pier must never obstruct the lower winding ramp.
    for(const route of walks)for(const a of route.steps){
      a.braces=[];
      const materials=[0,2,3,5,7,8,10,13].includes(p.j);
      if(p.j===14||p.j===4&&a.z===-33||p.j===10)continue;
      const n=Math.ceil(a.d/12);
      for(let k=1;k<=n;k++){
        const t=k/n,y=a.y+(a.b-a.y)*t;
        if(y<1.84)continue;
        const side=(k+p.j)%2===0?1:-1;
        const x=a.x+t*a.d*a.c+a.s*side*a.w*.82,z=a.z+t*a.d*a.s-a.c*side*a.w*.82;
        if(pillars.some(b=>hypot(b.u-x,b.v-z)<b.w+1.77)||stations.some(q=>hypot(q.u-x,q.v-z)<2.55)||
          towers.some(b=>hypot(b.u-x,b.v-z)<b.r+1.82)||hypot(x-h.mx,z-h.mz)<3.7)continue;
        const r=materials?.33:.45;
        const support=solid(x,z,r,r,y-.56);
        a.braces.push({t,x,z,y,r,support});
      }
    }
  }
  function towerAt(p,u,v,margin=0){
    return p.hall.shafts.find(t=>abs(u-t.u)<=t.r+margin&&abs(v-t.v)<=t.r+margin&&
      abs(u-t.u)+abs(v-t.v)<=1.414*t.r+1.4*margin);
  }
  function shell(p,u,v,m){
    const t=towerAt(p,u,v,.45+m);
    if(!t)return false;
    const x=abs(u-t.u),z=abs(v-t.v);
    if(x<=1.62-m&&z>x)return false;
    return max(x,z,(x+z)*.7071)>t.r-.49-m;
  }
  // The closest walkable surface in the current vertical band wins, even
  // when a second, higher path crosses overhead. Round caps join bends.
  function level(p,u,v,at=Infinity){
    let out=null,gap=Infinity;
    for(const route of p.hall.walks)for(const a of route.steps){
      const x=u-a.x,z=v-a.z,t=max(0,min(a.d,x*a.c+z*a.s));
      if((x-t*a.c)**2+(z-t*a.s)**2>a.w*a.w)continue;
      const y=a.y+(a.b-a.y)*t/a.d,k=abs(at-y);
      if(at===Infinity?out===null||y>out:k<gap){out=y;gap=k;}
    }
    return out;
  }
  function connects(p,g,target,height){
    const n=Math.ceil(T.dist(g,target)/.54);
    let y=height-p.base;
    for(let i=1;i<=n;i++){
      const u=g.x-p.x+(target.x-g.x)*i/n,v=g.z-p.z+(target.z-g.z)*i/n;
      const next=level(p,u,v,y);
      if(next===null||abs(next-y)>.62)return false;
      y=next;
    }
    return true;
  }
  W.heritage={plan,towerAt,shell,level,connects};
})(globalThis.Trail);
