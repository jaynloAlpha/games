// A field guide shared by the simulation, the articulated models and the journal.
// Three resident species per region. Visitors can also turn up in the village.
(function(T){
  'use strict';
  const W=T.wild,{sin,cos,PI,max,min,abs,hypot}=Math,{dist,smooth}=T;
  const list=[
    ['oriole','金黄鹂','黑眼罩，金羽毛。隔几步嘎叫，它会回一串长音。',[1120,1640,1360],4.6],
    ['finch','红额金翅雀','翅上一道黄，落地爱连跳两步。',[1890,2270,1980,2510],6],
    ['tiger','虎斑蝶','橘黑相间的圆翅。有太阳才爱绕花飞。',[],4.1],
    ['magpie','喜鹊','白肩，墨蓝长尾。留意它落地时翘起的尾巴。',[920,660,940],3.6],
    ['robin','欧亚鸲','橙红的围兜。常停下歪头，随后低头觅食。',[1480,1790,1290,1710],5.4],
    ['pecker','大斑啄木鸟','红帽黑背。找找空心树桩，听三声短促的敲击。',[565,488,571],4.9],
    ['egret','白鹭','细腿、长颈，在浅滩收起脖子等鱼。',[710,534],2.35],
    ['king','翠鸟','蓝背橙腹，低飞时会突然扎向水面。',[2640,2190],6.5],
    ['frog','雨蛙','趴在草间，跳跃时才伸开后腿。雨天也爱出门。',[374,286,361],0],
    ['swallow','家燕','看剪刀尾。它会在草尖上方画出两道弧线。',[1750,2030,2280],5.7],
    ['quail','花鹌鹑','短尾、圆肚，先蹲下，再从草里急急扑起。',[1130,940,1180],7.1],
    ['darter','赤蜻','两对透明感的细翼，悬停片刻再突然转向。',[],10],
    ['hoopoe','戴胜','头上有一把黑边折扇，啄地时会竖起来。',[472,438,394],4.3],
    ['kestrel','红隼','斑点胸、钩嘴。拍几下翅膀就顺着风滑翔。',[1560,1490,1470],3.45],
    ['pigeon','岩鸽','颈侧泛绿光，灰翅上有两条深色横纹。',[347,421,305],4.4],
    ['owl','雕鸮','两簇耳羽。夜里活动，白天蹲着转头张望。',[315,243],2.6],
    ['jay','蓝山雀','蓝帽子，白脸颊。广场上也能遇到它。',[2150,1930,1880,1770],5.8],
    ['tit','银喉长尾山雀','像一团雪，身后的尾羽比身体还长。',[2490,2820,2620],6.75],
    ['grouse','雪鸡','眼上两抹红，脚下裹着厚厚的白羽。',[708,493,538],5.6],
    ['crane','丹顶鹤','头顶朱红，展开黑边长翼时会把双腿拖在身后。',[638,864,692],2.1],
    ['snowowl','雪鸮','圆脸金眼，白色翅膀上点着灰斑。',[402,328],2.65],
    ['sunbird','花蜜鸟','长弯喙和分叉的尾羽，在花前短暂停留。',[1910,2260,2380,2110],7.4],
    ['moon','长尾水青蛾','浅绿的翅膀拖着两条飘带，等黄昏再寻。',[],3.3],
    ['morpho','蓝闪蝶','黑边蓝翅，合翅时只剩窄窄一线。',[],3.65]
  ].map(([id,name,clue,notes,hz],i)=>({id,name,clue,notes,hz,zone:Math.floor(i/3)}));
  const species=new Map(list.map(o=>[o.id,o]));
  const chorus=['robin','finch','jay'],square=['jay','finch','robin'];
  const perches=['oriole','pecker','king','finch','hoopoe','owl','tit','sunbird'];
  const bugs=['tiger','moon','morpho','darter'];
  const waders=['egret','crane'];
  const village=[
    ['egret',-7.15,20.48],['king',-2.64,11],['frog',-2.7,-5.31],['darter',-5.83,17.9],
    ['swallow',4.69,5.86],['oriole',17.7,3.23],['quail',-11.32,-10.2],['hoopoe',-18.6,-4],
    ['owl',20.2,-13.6],['tit',15.34,-12.18],['sunbird',20,16],['moon',8.63,5.3],['finch',11.76,15.28]
  ];
  // Pick homes once per tile. The player can leave and return without
  // rerolling a whole flock, even when the terrain cache has been evicted.
  function homes(cell){
    if(cell.homes)return cell.homes;
    const out=cell.homes=[],rand=W.random(cell.i,cell.j,774);
    if(abs(cell.x+16)<48&&abs(cell.z+16)<32)return out;
    for(const q of cell.finds)if(!q.wet&&(q.k===1||q.k===3)){
      const id=q.k===1?perches[q.i]:['tiger','tiger','darter','darter','tiger','morpho','morpho','morpho'][q.i];
      out.push({id,x:q.x,z:q.z,log:q.k===1,token:q.token,seed:rand()});
    }
    const start=Math.floor(rand()*3);
    // Spread the residents across the clearing. A fourth visitor uses an
    // adjacent habitat and changes with the hour, at the same home.
    for(let j=0;j<4;j++)for(let n=0;n<5;n++){
      const x=cell.x+2+16*(j%2)+12*rand(),z=cell.z+2+16*Math.floor(j/2)+12*rand();
      if(!W.inside(x,z)||W.edge(x,z)<6||W.inTown(x,z,2)||W.reserve(x,z,.5)||
        out.some(o=>hypot(o.x-x,o.z-z)<6)||W.nearby(x,z,6).some(o=>!o.scenery)||
        cell.trees.some(o=>hypot(o.x-x,o.z-z)<1.5))continue;
      const region=W.sector(x,z);
      let id=list[region*3+(start+j)%3].id;
      if(T.wet(x,z))id=['egret','king','darter','frog'][j];
      else if(id==='pecker')id='magpie'; // drummers use the tree holes
      if(id==='egret'&&!T.wet(x,z)&&abs(W.cover(x,z))<.25)id='frog';
      // Birds sharing the clearing use different flight phases.
      if(j===3&&!T.wet(x,z)){
        const guest=['sunbird','tit','swallow','robin','finch','pigeon','jay','oriole'][region];
        out.push({id:guest,x,z,seed:rand(),visit:'day'});
        out.push({id:region===2?'frog':region===6?'snowowl':region%2?'moon':'owl',x,z,seed:rand(),visit:'night'});
      }else if(!out.some(o=>o.id===id))out.push({id,x,z,seed:rand()});
      break;
    }
    return out;
  }
  // Smooth periodic excursions have distinct acceleration and recovery.
  function move(a,t){
    const {id,home:q,phase}=a,b=t+phase;
    const hover=id==='sunbird'||bugs.includes(id);
    const circle=id==='kestrel'||id==='swallow';
    const frog=id==='frog',owl=id==='owl'||id==='snowowl';
    const forage=max(0,sin(b*(id==='pecker'?9.8:2.11)))**5;
    const jog=max(0,sin(b*1.92))**3;
    const startle=a.escape>0?1-smooth(2.38,4.36,a.escape):0;
    const lift=smooth(0,.49,a.escape)*startle*(1-(a.perched||0));
    const aboutFace=smooth(2.36,2.98,a.escape);
    let dx=0,dz=0,y=q.log?1.26:0,air=0,yaw=.88*sin(b*1.1),bank=0,glide=0;
    if(!q.log){
      if(hover){
        const u=b*(id==='darter'?2.19:1.4),dart=id==='darter'?Math.tanh(3.37*sin(u)):.59*sin(u);
        dx=.58*dart;dz=.34*cos(.77*u);y=.85+.19*sin(2*u)+.22*sin(u*.71);
        yaw=1.4*cos(u);air=1;bank=.14*sin(u);
      }else if(circle||id==='king'){
        const swift=id==='swallow',u=b*(swift?1.32:id==='king'?.86:.58);
        const r=swift?3.14:id==='king'?1.51:3.79;
        dx=r*sin(u);dz=swift?1.16*sin(2*u):.52*r*cos(u);
        yaw=Math.atan2(r*cos(u),swift?2.32*cos(2*u):-.52*r*sin(u));
        bank=(swift?.48*sin(2*u):.29)*cos(.25*u);
        y=swift?1.36+.46*cos(2*u):id==='king'?1.66-1.42*max(0,sin(u))**8:3.64+.56*sin(2*u);
        glide=id==='kestrel'?smooth(-.52,.09,sin(2.4*u)):smooth(.46,.84,cos(2*u))*.85;
        air=1;
      }else if(frog){
        const leap=(b%4.6)/4.6,slide=leap<.5?smooth(.08,.17,leap):1-smooth(.54,.63,leap);
        dx=slide*.94;dz=-slide*.52;y=1.83*slide*(1-slide);
        yaw=2.08-PI*smooth(.32,.43,leap)+PI*smooth(.75,.96,leap);
      }else if(!waders.includes(id)&&!owl){
        const step=(b%4.5),along=smooth(.1,.4,step)+smooth(.51,.82,step)-smooth(2.5,2.81,step)-smooth(2.95,3.25,step);
        dx=.226*along;dz=.124*along;
        y=.149*abs(sin(PI*along));
        yaw=1.049-PI*smooth(1.6,2.38,step)+PI*smooth(3.47,4.31,step);
      }
    }
    if(a.rest>0){
      const open=1-a.rest;
      dx*=open;dz*=open;
      y=.457+(y-.457)*open;air*=open;
    }
    if(a.escape>0){
      const dash=smooth(.12,1.69,a.escape)*startle;
      const r=frog?1.32:hover?1.92:4.14;
      dx+=sin(a.away)*dash*r;dz+=cos(a.away)*dash*r;
      y+=frog?2.1*dash*(1-dash):lift*(hover?1.18:2.22+.26*sin(b*4));
      const heading=a.away+aboutFace*PI;
      yaw+=Math.atan2(sin(heading-yaw),cos(heading-yaw))*smooth(0,.25,a.escape)*startle;
      if(!frog)air=max(air,smooth(0,.2,a.escape)*(1-smooth(3.99,4.36,a.escape)));
      glide=max(glide,smooth(.94,1.68,a.escape)*(1-smooth(2.41,2.94,a.escape))*.82);
    }
    const rest=a.perched||0;
    if(rest){
      dx+=(sin(a.away)*4.14-dx)*rest;dz+=(cos(a.away)*4.14-dz)*rest;
      air*=1-rest;y*=1-rest;glide*=1-rest;
    }
    if(a.interest){
      dx+=a.seekX;dz+=a.seekZ;
      yaw=T.turn(yaw,Math.atan2(a.seekX,a.seekZ),a.interest);
      y*=1-a.interest*.55;
    }
    a.x=q.x+dx;a.z=q.z+dz;a.y=y;a.air=air;a.yaw=T.turn(a.yaw,yaw,a.turn);
    a.glide=glide;a.bank=bank;a.peck=air?0:q.log&&id!=='pecker'?0:owl?0:forage*(.28+.72*jog);
  }
  function create(g,l,e,send){
    const seen=new Set(),active=new Map(),flock=[];
    const yards=village.map(([id,x,z],j)=>({id,x,z,seed:(.055+j*.078)%1}));
    const plaza=square.map((id,i)=>({id,x:12.16+.65*cos(i*2.094+.61),z:-.59+.49*sin(i*2.094+.61),air:0,call:0,lift:0,away:0}));
    const watchers=[...plaza,...l.animals.filter(a=>a.species)];
    let refX=Infinity,refZ=Infinity,previous=0,voice=0,focus=null,still=0,crossing=14;
    function load(){
      refX=g.x;refZ=g.z;
      for(const [q] of active)if(dist(g,q)>39)active.delete(q);
      function add(q){
        if(dist(g,q)>37||active.has(q))return;
        const a={home:q,id:q.id,phase:q.seed*17.68,x:q.x,z:q.z,yaw:0,escape:0,away:0,
          reply:0,cool:0,wait:1.66+11*q.seed,call:0,visibility:0,turn:PI};
        active.set(q,a);
      }
      if(W.edge(g.x,g.z)<38)yards.forEach(add);
      const u=W.ix(g.x),v=W.iz(g.z);
      for(let i=u-2;i<=u+2;i++)for(let j=v-2;j<=v+2;j++)homes(W.cell(i,j)).forEach(add);
    }
    function pass(dt){
      crossing-=dt;
      if(crossing<=0){
        crossing=23+8*(1+sin(e.age));flock.length=0;
        if(l.rain>.55)return;
        if(e.flight){
          // Cross into the same air current, coast beside the player, then
          // peel away on the original bearing. No steering or route marker.
          if(e.air.low>.5||e.air.orbit||g.speed<10)return;
          const id=['swallow','magpie','egret','swallow','kestrel','pigeon','crane','swallow'][W.sector(g.x,g.z)];
          for(let j=0;j<(id==='kestrel'?2:4);j++){
            const side=(j%2?1:-1)*(2.4+(j>>1)*1.7),yaw=g.yaw,along=-6-abs(side)*1.4;
            flock.push({id,yaw,side,x:g.x+sin(yaw)*along+cos(yaw)*side,z:g.z+cos(yaw)*along-sin(yaw)*side,
              phase:j*.73,age:0,air:1,bank:0,peck:0,cruise:g.speed,visibility:0,y:4});
          }
          return;
        }
        const i=W.sector(g.x,g.z),season=l.almanac?.quarter;
        const migration=l.period!=='夜晚'&&[dist(g,W.ways[6])<64,hypot(g.x+7,g.z-19)<27,
          dist(g,W.ways[6])<64,dist(g,W.ways[23])<64][season];
        const yaw=migration?[2.78,.81,-.36,-1.8][season]:1.13+1.74*sin(e.age*.317);
        const id=migration?'egret':l.period==='清晨'?'crane':l.period==='夜晚'?'owl':['swallow','magpie','egret','swallow','kestrel','pigeon','crane','swallow'][i];
        const number=migration?6:l.period==='清晨'?7:id==='owl'||id==='kestrel'?1:id==='swallow'?5:3;
        for(let j=0;j<number;j++){
          const side=(j%2?1:-1)*Math.ceil(j/2)*1.36,along=-23-abs(side)*1.36;
          flock.push({id,x:g.x+sin(yaw)*along+cos(yaw)*side,z:g.z+cos(yaw)*along-sin(yaw)*side,
            yaw,phase:j*.41,age:0,air:1,bank:0,peck:0});
        }
      }
      for(const a of flock){
        a.age+=dt;
        if(a.cruise){
          const k=smooth(5.6,8.6,a.age),ahead=(g.x-a.x)*sin(a.yaw)+(g.z-a.z)*cos(a.yaw);
          const along=dt*(a.cruise+(1-k)*T.clamp((ahead+1-abs(a.side)*.56)*.84,-5,6)),side=dt*k*a.side*1.16;
          a.x+=along*sin(a.yaw)+side*cos(a.yaw);a.z+=along*cos(a.yaw)-side*sin(a.yaw);
          a.glide=.6+.4*sin(a.age*1.71+a.phase);a.bank=.1*a.side*k;
          a.y=4.58+.69*sin(a.age+a.phase)+k*2;
          a.visibility=smooth(0,1,a.age)*(1-smooth(7.1,9.3,a.age));
          if(a.age>2.1&&a.age-dt<=2.1&&a.phase===0&&dist(g,a)<6&&e.flight){
            e.wind=max(e.wind,6);send('sound','chirp');
          }
          continue;
        }
        const d=dt*(waders.includes(a.id)?4.32:6.47);
        a.x+=sin(a.yaw)*d;a.z+=cos(a.yaw)*d;
        const clearance=W.edge(a.x,a.z)<12||W.inTown(a.x,a.z,9)?5.8:3.55;
        a.height??=clearance;a.height+=(clearance-a.height)*min(1,dt*1.9);
        a.y=a.height+.26*sin(a.age*1.64+a.phase);
        a.glide=smooth(.05,.6,sin(a.age*2+a.phase));
        a.visibility=smooth(0,1,a.age)*(1-smooth(9,11,a.age));
      }
      if(flock[0]?.age>11)flock.length=0;
    }
    function tick(dt,t){
      if(hypot(g.x-refX,g.z-refZ)>6)load();
      const call=g.honk>previous,quiet=g.quiet&&g.speed<.32&&!g.honk&&!e.flight&&!l.ride;
      previous=g.honk;voice-=dt;pass(dt);
      const night=smooth(335,391,l.clock)*(1-smooth(461,480,l.clock));
      // The flock lands elsewhere and waits for the square to clear.
      const gap=hypot(g.x-12.16,g.z+.59);
      if(gap<12||plaza.some(b=>b.flee)){
        if(!l.almanac?.startled&&call&&gap>=3&&gap<8&&voice<=0){
          const singer=plaza[Math.floor(t)%plaza.length];
          singer.call=1.09;voice=2.36;
        }
        for(const [i,b] of plaza.entries()){
          if((call&&gap<3||g.rush&&gap<1.67)&&!b.flee)b.flee=.01;
          if(b.flee){
            if(!b.clearAt)b.clearAt=t+10+i*2;
            if(gap<3.7||dist(g,b)<2.3)b.clearAt=max(t+4.7,b.clearAt);
            if(b.flee<2.34||t>=b.clearAt)b.flee+=dt;
            const s=b.flee-i*.094,u=s>2.1?s-2.38:s;
            b.air=smooth(0,.17,u)*(1-smooth(1.66,1.96,u));
            b.lift=smooth(0,.57,u)*(1-smooth(1.14,1.96,u));
            b.away=smooth(.14,1.67,s)*(1-smooth(2.52,4.07,s));
            if(b.flee>4.68){b.flee=0;b.clearAt=0;}
          }
          b.x=12.16+.65*cos(i*2.094+.61)+[3.8,1.7,-1.3][i]*b.away;
          b.z=-.59+.49*sin(i*2.094+.61)+[-2.12,-4.04,-3.72][i]*b.away;
          if(b.call>.67&&b.call-dt<=.67)send('voice',b.id,1,b);
          b.call=max(0,b.call-dt);
        }
      }
      let best=5.4,next=null;
      function watch(id,p){
        if(!quiet||seen.has(id))return;
        const d=dist(p,g);
        if(d<best){best=d;next=id;}
      }
      for(const a of active.values()){
        const q=a.home,d=dist(g,q);
        if(d>33){a.visibility=0;continue;}
        const nocturnal=a.id==='moon',fair=['tiger','morpho'].includes(a.id);
        const dusk=smooth(300,360,l.clock)*(1-smooth(455,480,l.clock));
        a.rest=fair&&q.token!==undefined?max(night,l.rain):0;
        const strength=nocturnal||q.visit==='night'?dusk:q.visit==='day'?1-dusk:
          fair&&q.token===undefined?(1-night)*(1-l.rain):1;
        a.visibility+=(strength*(1-smooth(22,32,d))-a.visibility)*min(1,dt*4.9);
        if(a.visibility<.012&&strength===0)continue;
        // Feeding opportunities depend on actual fish, open flowers and seed.
        if(d<15&&t>=(a.scan||0)){
          a.scan=t+.41;
          const pollinator=fair||a.id==='sunbird',hunter=a.id==='king'||a.id==='egret';
          const grain=l.eco?.get('grain');
          const food=pollinator?l.eco?.beds:hunter?l.animals:grain?[grain]:null;
          let best=hunter?3.6:4.7;a.food=null;
          if(food)for(const p of food){
            if(pollinator&&p.open<.55||hunter&&(p.key!=='Minnow'||p.caught||p.hiddenUntil>t))continue;
            const r=dist(q,p);
            if(r<best){best=r;a.food=p;}
          }
        }
        const to=!a.escape&&a.food&&d<15?a.food:null;
        const k=min(1,dt*1.43);
        a.interest=(a.interest||0)+((to?1:0)-(a.interest||0))*k;
        a.seekX=(a.seekX||0)+((to?to.x-q.x:0)-(a.seekX||0))*k;
        a.seekZ=(a.seekZ||0)+((to?to.z-q.z:0)-(a.seekZ||0))*k;
        if(to?.open&&dist(a,to)<.78)to.pollen=min(1,to.pollen+dt*.2);
        a.turn=min(1,dt*6.8);move(a,t);
        if(a.escape>0){
          if(!a.clearAt)a.clearAt=t+(a.id==='frog'?4:bugs.includes(a.id)?6:11)+q.seed*10;
          if(d<3.51||dist(a,g)<2.17)a.clearAt=max(a.clearAt,t+(call?10:3.6));
          const wait=t<a.clearAt;
          if(a.escape<1.83||!wait&&!(a.perched>.025))a.escape+=dt;
          if(!bugs.includes(a.id)&&a.id!=='frog')
            a.perched=T.clamp((a.perched||0)+(wait&&a.escape>1.78?dt*1.12:-dt*1.88),0,1);
          if(a.escape>=4.36){a.escape=0;a.clearAt=0;a.wait=2.63+a.phase*.4;}
        }
        if(a.visibility<.41||e.flight||d>13)continue;
        const r=dist(g,a);
        if(r>(e.cave.done(1)?13:10))continue;
        const song=species.get(a.id).notes.length>0;
        a.cool-=dt;a.wait-=dt;a.call=max(0,a.call-dt);
        if(!a.escape&&a.y<2.7&&a.cool<=0&&((call&&r<3.36)||(!g.quiet&&g.speed>3.3&&r<(g.rush?3.11:1.6)))){
          a.cool=6;a.away=T.angle(g,a);a.escape=.001;a.reply=0;
        }
        if(!a.escape){
          watch(a.id,a);
          if(call&&song&&r>=3.36&&r<(e.cave.done(1)?12.8:8.4))a.reply=.44+q.seed*.45;
          const answer=a.reply>0&&(a.reply-=dt)<=0;
          if(song&&voice<=0&&e.road.current?.k!==10&&(answer||a.wait<=0&&r<6.5&&
            (a.id==='frog'||l.rain<.53)&&(night<.54||['owl','frog','snowowl'].includes(a.id)))){
            a.call=.65;a.wait=8.2+q.seed*11;voice=answer?1.43:3.87;
            send('voice',a.id,answer?.89:.48,a);
          }
        }
      }
      if(quiet){
        for(const a of watchers)watch(a.species||a.id,a);
        const district=e.towns.view;
        if(district){
          for(const p of district.animals)if(p.key==='Bird')watch('magpie',p);
          if(district.i===2)watch('egret',district.point(5.13,-6.48));
        }
        for(const p of e.near){
          if(p.kind==='echo')watch('pecker',p);
          if(p.kind==='nest')watch('grouse',p);
          if(p.kind===W.traces[p.i]&&[1,2,7].includes(p.i))watch(p.i===2?'egret':p.i===1?'magpie':'morpho',p);
        }
        const s=e.road.current;
        if(s?.k===10)chorus.forEach((id,i)=>watch(id,s.parts[i]));
        if(s?.k===5)for(const p of s.parts)if(p.type==='owl')watch('owl',p);
      }
      if(next!==focus){still=0;focus=next;}
      if(next&&(still+=dt)>.79){
        seen.add(next);
        if(bugs.includes(next))l.notebook?.note('bug-'+next,species.get(next).name,'安静观察',0,1);
        send('reward','wildlife',seen.size===list.length?5:2,{full:seen.size===list.length,key:next});
        send('save');send('field','观察到 · '+species.get(next).name,1.53);
      }
    }
    function restore(ids){
      if(Array.isArray(ids))for(const id of ids)if(species.has(id))seen.add(id);
      active.clear();flock.length=0;refX=Infinity;focus=null;
    }
    function imitate(){
      let best=9,target=null;
      for(const a of active.values()){
        const d=dist(g,a);
        if(d<best&&!a.escape&&a.visibility>.54&&seen.has(a.id)&&species.get(a.id)?.notes.length){
          best=d;target=a;
        }
      }
      if(!target)return false;
      send('voice',target.id,.86,target);
      target.reply=.88;voice=.78;return true;
    }
    return {tick,active,seen,flock,restore,plaza,imitate};
  }
  T.wildlife={list,species,chorus,square,perches,bugs,waders,create,homes};
})(globalThis.Trail);
