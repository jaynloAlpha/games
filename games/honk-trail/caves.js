// Heights are in metres. Routes, contact, cutaways and the atlas share this survey.
(function(T){
  'use strict';
  const {pos,dist,clamp}=T,{abs,min,max,hypot}=Math;
  const sites=[
    ['落潮水宫',58,28,'碧潮珠','潜水延长两秒','旧船的桅柱上有一道磨痕。'],
    ['暮钟石窟',-55,-26,'鸣玉','野鸟能从更远处应答','两口钟各拴着半座桥。'],
    ['乘风花窖',50,-58,'风绒果','乘风起飞时获得顺风','风一转，花瓣又合上了。']
  ].map(([label,x,z,gift,bonus,clue],i)=>({id:'cave'+i,i,label,x,z,gift,bonus,clue,cave:true,word:'入洞',range:2.04,h:1.56}));
  const relics=[
    ['沉船舷灯','螺纹船钉','夜光贝','水车铜轴'],
    ['响石','钟楼铃铛','蝠翼瓦','织声梭'],
    ['玻璃花','金蛾茧','风铃果','初生芽']
  ];
  const heights=[-2.12,-.45,1.28];
  const fresh=()=>({level:1,free:false,right:false,open:false,claimed:false,cache:0,seen:1,
    drain:false,loop:false,cleared:false,beams:false,up:false,prop:false,shell:false,dust:false,wet:false,root:false});
  T.caves=function(g,l,e,send){
    const states=sites.map(fresh),c={sites,relics,states,active:null,clock:0,opening:0,beat:0};
    const done=i=>states[i].claimed;
    const sound=id=>send('sound',id),note=str=>send('field',str,2.25),save=()=>send('save');
    let s,i;
    function build(site){
      i=site.i;s=states[i];
      Object.assign(c,{active:site,state:s,nodes:{},rooms:[],edges:[],props:[],water:heights[s.level],
        ship:s.right?1:0,lift:s.open?1:0,call:null,cool:0,pulse:0,last:null,opening:0,box:null,
        dive:0,shake:0,echo:0,bats:0,travel:null,help:0,soak:0,draft:0});
      function hall(id,name,x,z,h,w=3.1,d=2.8,style='stone'){
        const r={id,name,x,z,h,w,d,style,bit:1<<c.rooms.length};
        c.rooms.push(r);c.nodes[id]=r;
      }
      function edge(pair,type='walk',ready=()=>true,width=1.16){
        const a=c.nodes[pair[0]],b=c.nodes[pair[1]],d=dist(a,b),ux=(b.x-a.x)/d,uz=(b.z-a.z)/d;
        const border=q=>min(q.w/abs(ux),q.d/abs(uz),(q.w+q.d-.64)/(abs(ux)+abs(uz)));
        const start=border(a),end=d-border(b);
        c.edges.push({a,b,pair,d,ux,uz,type,start,end,width,yaw:T.angle(a,b),
          open:()=>ready()||c.travel?.pair===pair});
      }
      function prop(id,r,x,z,word,key='use',kind=id,h=1){
        const q=c.nodes[r];
        c.props.push({id,x:q.x+x,z:q.z+z,room:r,kind,key,word,h,cave:true,range:kind==='call'||kind==='exit'?1.42:kind==='chest'?1.37:1.83});
      }
      function cache(r,j,x=0,z=0){prop('box'+j,r,x,z,'开箱','use','chest',.88);}
      if(!i){
        hall('H','闸台',0,0,2.15,4.3,3.1);
        hall('L','旧码头',-10,0,1.92,3.2,2.5,'timber');
        hall('D','船坞',-6,-10,0,3.8,3.4,'pool');
        hall('E','浮闸',6,-10,0,3.8,3.4,'pool');
        hall('S','水车井',-16,-10,1.8,2.9,3.3);
        hall('U','检修廊',-19,0,3.56,2.4,2.2,'timber');
        hall('W','退潮洞',-7,-20,-1.95);
        hall('R','上闸',16,-10,2.74);
        hall('F','观鱼台',11,0,2.3,3,2.6,'timber');
        hall('V','藏珠阁',6,-20,3.1,4.4,3.1);
        hall('K','泄洪槽',17,-20,4.6,2.6,2.5);
        hall('P','船底舱',-17,-20,2.2,2.4,2.2,'timber');
        edge('HL');edge('LD','ramp');edge('DE','channel',()=>true,2.45);
        edge('DS','grate',()=>s.drain||c.dive>0);
        edge('SU','ramp');edge('UL','rope',()=>s.drain);
        edge('DW','shoal',()=>s.level===0);edge('SP','sluice',()=>s.level===2);
        edge('ER','ramp');edge('RF','walk');edge('FH');
        edge('EV','gate',()=>s.open&&c.lift>.94);
        edge('VK','ramp');edge('KR','rope',()=>s.open);
        prop('dive','D',-2.45,0,'潜过','wing','pool',.4);
        prop('inlet','S',-1,-.5,'拔塞','nip');
        prop('valve','H',0,-1.68,'分水');prop('east','R',.9,-.7,'分水','use','valve');
        prop('rope','D',-.95,1.22,'解缆','nip','rope',.52);
        prop('boat','D',1.59,-1.3,'推船','wing','boat',1.2);
        prop('return','E',-1.6,-1.3,'推船','wing','boat',1.2);
        prop('slide','K',1.2,1,'滑回');cache('U',0);cache('P',1);cache('W',2);cache('K',3,-1,-1);
      }else if(i===1){
        hall('H','试音台',0,0,1,4.95,3.42);
        hall('L','西廊',-11,0,2.86,2.8,2.5,'timber');
        hall('J','空瓮窑',-15,-10,-.86,3.14,3.37);
        hall('B','回声底井',-7,-13,-2.3,2.42,2.6);
        hall('W','落灰龛',-15,-20,.24);
        hall('T','栖鸟梁',11,0,2.4,3,2.75,'timber');
        hall('R','东钟楼',14,-11,3.72,3.36,3.6,'timber');
        hall('K','蝠窟',22,-12,1.1);
        hall('P','纺声阁',15,-21,5);
        hall('A','合桥',0,-14,1,3.5,3.1,'timber');
        hall('V','鸣玉殿',0,-24,3.46,4,3.3);
        edge('HL','ramp');edge('LJ','ramp');edge('JB');edge('JW','veil',()=>s.beams);
        edge('HT');edge('TR','walk');edge('RK','veil',()=>s.cleared);
        edge('RP','rope',()=>s.open);edge('HA','drawbridge',()=>s.open&&c.lift>.94,1.48);
        edge('AV','ramp');edge('AP','rope',()=>s.open);edge('AB','rope',()=>s.open);
        prop('fork','J',0,-1,'拨铜舌','nip');
        prop('hollow','L',-.7,-.75,'试声','call');
        prop('decoy','T',1,0,'唤蝠','call');
        prop('felt','R',-1,-.92,'揭毡','nip');
        for(let j=0;j<3;j++)prop('call'+j,'H',(j-1)*3.14,-1.22,'应声','call','call',.18);
        cache('B',0);cache('W',1);cache('K',2);cache('P',3);
      }else{
        hall('H','风井',0,0,.7,4,3.3);
        hall('D','滴水潭',-10,0,-1.27,3.4,2.76,'timber');
        hall('L','母花',-12,-10,.85,3.4,3.3);
        hall('J','温室遗址',-13,-20,3.7,3,2.7,'timber');
        hall('C','分风台',0,-10,1,3.6,3.1);
        hall('F','花萼',11,-10,5.12,3.7,3.32,'timber');
        hall('T','空果园',10,0,1.68,2.77,3.1);
        hall('R','倒挂根',19,0,3.08);
        hall('B','夜蛾巢',-20,-1,.5);
        hall('A','天窗',11,-20,6.4,3.55,2.66);
        hall('V','新枝',0,-21,4.5,3.71,3.1);
        hall('K','云台',21,-18,7.5,2.5,2.25);
        edge('HD','ramp');edge('DL','ramp');edge('LC');edge('HC');
        edge('LJ','wind',()=>s.up);edge('DB','veil',()=>s.root);
        edge('HT');edge('TR','wind',()=>!s.up);
        // Airborne crossing only. It must never be added to the walking graph.
        edge('CF','draft',()=>false);
        edge('FT','rope',()=>s.prop||s.open);
        edge('FA','vine',()=>s.open&&c.lift>.94);edge('AV');edge('VJ','vine',()=>s.open);
        edge('AK','vine',()=>s.open);
        prop('mist','D',-1.2,-.68,'沾水','wing');prop('pollen','L',-1.09,-.79,'接粉','wing');
        prop('silk','D',1.09,1.45,'抖水','wing');
        prop('vane','C',-.8,-1.33,'转帆');prop('pod','T',1,-1,'叼果壳','nip');
        prop('glide','C',2.48,0,'乘风','wing');prop('down','F',-2.41,0,'滑回','wing');
        prop('cup','F',.62,-.8,'托花','nip');prop('shake','F',1.4,1.55,'抖羽','wing','shake',.34);
        cache('J',0);cache('B',1);cache('R',2);cache('K',3);
      }
      const side=['U','J','D'][i];
      prop('side',side,i===2?-1.84:1.54,1.19,['回炉台','回声堂','去农舍'][i],'use','side');
      if(!i)prop('aqueduct','F',1.15,-1.16,'引水','use','aqueduct');
      prop('exit','H',0,2.03,'出洞');prop('vault','V',0,-.71,'开箱','use','chest');
      prop('home','V',2.35,1.23,'归巢');
    }
    function room(p=g){
      return c.rooms.find(q=>{
        const x=abs(q.x-p.x),z=abs(q.z-p.z);
        return x<=q.w&&z<=q.d&&x+z<=q.w+q.d-.64;
      });
    }
    function lane(p){
      for(const k of c.edges){
        if(k.type==='draft'||!k.open())continue;
        const x=p.x-k.a.x,z=p.z-k.a.z,t=x*k.ux+z*k.uz;
        if(t>=0&&t<=k.d&&abs(x*k.uz-z*k.ux)<=k.width)return {k,t};
      }
    }
    const pass=(x,z)=>{const p={x,z};return !!(room(p)||lane(p));};
    function elevation(q){return q.style==='pool'?max(-1.87,c.water):q.h;}
    function floor(x,z){
      const p={x,z},a=room(p);
      if(a)return elevation(a);
      const hit=lane(p);
      if(!hit)return -14;
      const {k,t}=hit,v=clamp((t-k.start)/(k.end-k.start),0,1);
      return elevation(k.a)*(1-v)+elevation(k.b)*v;
    }
    function wet(p=g){
      if(i!==0||s.level===0)return false;
      const q=room(p);
      return q?q.style==='pool':lane(p)?.k.type==='channel';
    }
    function link(p){
      const q=room(p);if(q)return q;
      const h=lane(p);if(h)return h.t<h.k.d/2?h.k.a:h.k.b;
    }
    function direct(a,b){
      const n=max(1,Math.ceil(dist(a,b)*8));
      for(let j=1;j<=n;j++)if(!pass(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n))return false;
      return true;
    }
    function route(p){
      const start=link(g),dest=link(p);
      if(!start||!dest)return [];
      if(direct(g,p))return [pos(p.x,p.z)];
      const queue=[start],prev=new Map([[start,null]]);
      for(const q of queue){
        if(q===dest)break;
        for(const k of c.edges){
          if(k.type==='draft'||!k.open()||k.a!==q&&k.b!==q)continue;
          const next=k.a===q?k.b:k.a;
          if(!prev.has(next)){prev.set(next,q);queue.push(next);}
        }
      }
      if(!prev.has(dest))return [];
      const path=[pos(p.x,p.z)];
      for(let q=dest;q;q=prev.get(q))path.unshift(pos(q.x,q.z));
      return path;
    }
    function collected(p){return p.id==='vault'?s.claimed:!!(s.cache&(1<<+p.id.at(-1)));}
    function available(p){
      switch(p.id){
        case 'side':return s.open||[s.drain,s.beams,s.up||s.root][i]||c.active?.branch==='side';
        case 'home':return s.claimed;
        case 'rope':return !s.free;
        case 'inlet':case 'dive':return !s.drain;
        case 'felt':return !s.cleared;
        case 'boat':case 'return':return !s.open&&s.right===(p.id==='return');
        case 'pod':return !s.shell&&!s.prop&&!s.open;
        case 'cup':case 'shake':return !s.open;
        case 'silk':return !s.root;
      }
      return p.kind!=='chest'||!collected(p);
    }
    function actions(){
      if(!c.active)return sites.filter(p=>dist(g,p)<18);
      if(c.opening||c.travel)return [];
      return c.props.filter(available);
    }
    function nearest(){return actions().filter(p=>dist(p,g)<p.range).sort((a,b)=>dist(g,a)-dist(g,b))[0];}
    function hint(more=false){
      if(s.claimed)return '主箱已经打开。还有地方没去过吗？';
      if(s.open)return ['闸下的水道通向藏珠阁。','走过合拢的桥，看看钟后面。','沿新藤蔓去看看天窗。'][i];
      if(!i){
        if(!s.drain)return more?'在船坞西侧潜水，顺水道去拔开水车井的塞子。':'水车停了，鱼群却能游过西面的铁栅。';
        if(!s.free)return more?'退水到最低一档，在船尾叼开绳结。':'水线之下还有东西拉住船尾。';
        if(!s.right)return more?'中水时，从船坞朝矮拱扇风推船。':'搁浅时船太重，满水时桅柱太高。';
        return more?'用上闸或入口的分水轮升到满水。':'桅柱正对横梁，还差一点高度。';
      }
      if(i===1){
        if(!s.beams)return more?'在西廊的空瓮前叫一声，或去窑底拨动铜舌。':'西边的陶罐积满了灰，叫声传不到钟楼。';
        if(!s.cleared)return more?'轻步靠近东钟楼，或先在栖鸟梁引走蝠群，再揭毡。':'东边的钟只发出闷响，钟舌上裹了东西。';
        return more?(s.loop?'西钟绕道下层，站在中央的石板上试试。':'西声道较短，往东移一块石板再叫。'):'陶罐每过一拍亮一只，两端的钟要同时摆动。';
      }
      if(s.prop)return more?'从花萼滑回分风台，把风帆转回横风。':'果壳已经托住花瓣，还缺金粉。';
      if(s.dust)return more?'到分风台转成上升风，乘风到花心抖羽。':'花粉粘在身上，滑翔时也不会掉。';
      if(s.shell)return more?'借上升风去花萼，用果壳垫住它，再转横风。':'果壳的弧线很像花萼上的缺口。';
      return more?'带空果壳去撑花，或者先到滴水潭打湿羽毛，再迎横风接粉。':'花瓣需要风托着，花粉也要风才能送过去。';
    }
    function enter(site){
      if(g.holding||g.minnow||e.flight||e.roof.y!==null||l.ride)return;
      build(site);e.pin=null;e.detour=null;
      Object.assign(g,{x:0,z:.36,yaw:Math.PI,route:[],speed:0});
      if(site.branch==='side'){
        const r=c.nodes[['U','J','D'][i]];
        g.x=r.x;g.z=r.z+.86;
      }
      l.dive=l.flap=l.display=0;l.braced=false;
      sound('echo');note(site.label);save();
    }
    function exit(){
      if(!c.active)return;
      Object.assign(g,{x:c.active.x,z:c.active.z+.69,yaw:0,route:[],speed:0});
      c.active=null;c.opening=0;c.travel=null;c.shake=0;l.dive=l.flap=0;l.braced=false;sound('wings');save();
    }
    function complete(){
      if(s.open)return;
      s.open=true;c.help=0;
      const target=[{x:6,z:-15.96},{x:0,z:-7.2},{x:11,z:-15}][i];
      send('reward','gate',4,{zone:i,at:target,priority:7});save();
    }
    function moveTo(id,duration,style,pair){
      const q=c.nodes[id];
      c.travelY=floor(g.x,g.z);c.travel={x:g.x,z:g.z,y:floor(g.x,g.z),dest:q,duration,t:0,style,pair};
      g.route=[];g.yaw=T.angle(g,q);
    }
    function action(p){
      switch(p.kind){
        case 'exit':exit();return;
        case 'side':c.active=branch(i,'side');exit();return;
        case 'aqueduct':l.sagas.waterGate();return;
        case 'home':moveTo('H',2.6,'return');sound('wings');return;
        case 'slide':moveTo('H',2.8,'slide');sound('splash');return;
        case 'chest':
          c.opening=.001;c.box=p;sound('knock');return;
        case 'pool':
          l.dive=c.dive=2.14;moveTo('S',2.14,'dive','DS');sound('splash');return;
        case 'inlet':s.drain=true;sound('splash');break;
        case 'valve':
          if(!s.drain){note('水车没动。西墙下面冒着一串气泡。');return;}
          s.level=(s.level+1)%3;sound('splash');note(['退潮','中水','满水'][s.level]);break;
        case 'rope':
          if(s.level){note('绳子绷得太紧，缆桩淹在水下。');return;}
          s.free=true;sound('rustle');break;
        case 'boat':
          if(!s.level){note('船底在刮泥。');return;}
          if(!s.free){note('船尾的绳结猛地一紧。');return;}
          if(s.level===2){sound('knock');note('桅柱撞到了拱顶。');return;}
          s.right=!s.right;sound('splash');break;
        case 'hollow':s.beams=true;sound('echo');note('灰尘散开，西钟响了。');break;
        case 'decoy':c.bats=16;sound('echo');return;
        case 'felt':
          if(!g.quiet&&!c.bats){sound('rustle');note('蝠群扑着翅膀。脚步轻一点试试。');return;}
          s.cleared=true;sound('petal2');break;
        case 'fork':s.beams=true;s.loop=!s.loop;sound('clatter');note(s.loop?'西声道接入下层。':'西声道直通钟楼。');break;
        case 'call':{
          if(c.call)return;
          const offset=+p.id.at(-1)-1;
          c.call={t:0,left:2+offset+(s.loop?2:0),right:4-offset,origin:p.x,live:s.beams,clear:s.cleared};
          return;
        }
        case 'mist':s.wet=true;c.soak=1;sound('splash');break;
        case 'silk':
          if(!s.wet){note('丝网上全是干燥的灰。');return;}
          s.root=true;c.shake=.84;sound('rustle');break;
        case 'pollen':
          if(s.up){note('空气静了，花粉还在花蕊里。');return;}
          if(!s.wet){note('金粉从干羽毛上滑落了。');return;}
          s.dust=true;sound('pick');break;
        case 'vane':
          s.up=!s.up;sound('rustle');note(s.up?'风从天井下方吹起。':'花粉飘向对岸。');
          if(!s.up&&s.prop&&!s.open)c.draft=2.16;
          break;
        case 'pod':s.shell=true;sound('pick');break;
        case 'glide':
          if(!s.up&&!s.open){note('横风托不起大鹅。');return;}
          moveTo('F',1.65,'glide','CF');break;
        case 'down':moveTo('C',1.56,'glide','CF');break;
        case 'cup':
          if(!s.shell&&!s.prop){note('花萼合拢的缝隙刚好卡得下半个果壳。');return;}
          s.prop=!s.prop;s.shell=!s.prop;sound('knock');break;
        case 'shake':
          c.shake=.84;
          if(!s.dust){note('羽毛上没有花粉。');return;}
          s.dust=false;complete();return;
      }
      c.help=0;save();
    }
    function act(p=nearest(),input='use'){
      if(!c.active){if(sites.includes(p)&&dist(g,p)<=p.range+.18)enter(p);return;}
      if(c.opening||c.travel||c.cool>0)return;
      if(input==='use'&&p)input=p.key;
      if(input==='call'){g.honk=.74;sound('honk');send('caveEcho',i);}
      if(input==='wing'){l.flap=.83;sound('wings');}
      if(!p||!available(p)||dist(g,p)>p.range+.18){
        if(input==='use')note(hint(false));
        if(input==='wing'&&s.wet)c.shake=.84;
        return;
      }
      if(input!==p.key){
        if(input==='call')sound('echo');
        return;
      }
      if(c.draft||!i&&(abs(c.ship-Number(s.right))>.01||abs(c.water-heights[s.level])>.02)){
        note(c.draft?'花粉还在空中。':'等水面平稳。');return;
      }
      c.cool=.34;c.pulse=.84;c.last=p;
      if(input==='use'||input==='nip')g.peck=.38;
      if(dist(g,p)>.12)g.yaw=T.angle(g,p);
      action(p);
    }
    function tick(dt){
      c.clock+=dt;
      for(const key of ['pulse','cool','shake','bats','soak','dive'])c[key]=max(0,c[key]-dt);
      const approach=(a,b,v)=>a+clamp(b-a,-dt*v,dt*v);
      c.water=approach(c.water,heights[s.level],2.5);
      c.ship=approach(c.ship,+s.right,.414);
      if(!i&&s.right&&c.ship===1&&c.water===heights[2])complete();
      if(c.draft&&(c.draft=max(0,c.draft-dt))===0&&s.prop&&!s.up)complete();
      c.lift=approach(c.lift,+s.open,.84);
      const run=c.travel;
      if(run){
        run.t+=dt;
        const v=min(1,run.t/run.duration),u=v*v*(3-2*v);
        g.x=run.x+(run.dest.x-run.x)*u;g.z=run.z+(run.dest.z-run.z)*u;
        g.speed=0;
        c.travelY=run.y+(elevation(run.dest)-run.y)*u+Math.sin(Math.PI*v)*
          ({dive:-1,glide:1.8,return:7,slide:1.45}[run.style]);
        if(v===1){c.travel=null;l.dive=0;save();}
      }
      const q=room();if(q)s.seen|=q.bit;
      const a=c.call;
      if(a){
        const prev=a.t;a.t+=dt;
        for(const [n,f] of [[a.left,a.live?'petal0':'rustle'],[a.right,a.clear?'petal2':'knock']]){
          if(prev<n*.47&&a.t>=n*.47)sound(f);
        }
        const end=max(a.left,a.right)*.47;
        if(prev<end&&a.t>=end){
          if(!a.live)note('西廊的空瓮咳出一团灰。');
          else if(!a.clear)note('东钟只发出一声闷响。');
          else if(a.left===a.right)complete();
          else note((a.left<a.right?'西':'东')+'钟早了 '+abs(a.left-a.right)+' 拍。');
        }
        if(a.t>end+1.02)c.call=null;
      }
      if(c.opening&&c.opening<.34&&c.opening+dt>=.34)sound('clatter');
      // Credit the prize at the reveal, even if the player leaves the
      // room or reloads while the lid is still settling.
      if(c.opening&&c.opening<.72&&c.opening+dt>=.72){
        const p=c.box;
        if(p.id==='vault'){
          s.claimed=true;
          const last=states.every(state=>state.claimed);
          send('reward','gift',last?5:4,{zone:i,at:p,full:last,priority:8});
          note(c.active.gift+' · '+c.active.bonus);
        }else{
          const j=+p.id.at(-1);s.cache|=1<<j;
          l.collect(T.caveRelics[4*i+j],true);
          send('reward','coffer',s.cache===15?4:3,{at:p,zone:i,priority:2});
          note('收藏了'+relics[i][j]);
        }
        save();
      }
      if(c.opening&&(c.opening+=dt)>=1.18){c.opening=0;g.peck=0;}
    }
    function snapshot(){
      return {layout:2,branch:c.active?.branch,canal:!!c.active?.canal,states:states.map(v=>({...v})),inside:c.active?.i,
        motion:c.active?{bats:c.bats,draft:c.draft,call:c.call&&{...c.call},water:c.water,ship:c.ship,
          chest:c.opening?c.box?.id:null,opening:c.opening}:null,
        x:c.travel?c.travel.dest.x:g.x,z:c.travel?c.travel.dest.z:g.z};
    }
    function restore(data){
      if(!Array.isArray(data?.states))return;
      for(const [n,v] of states.entries()){
        const q=data.states[n];if(!q)continue;
        if(data.layout===2){
          for(const k in v)if(typeof v[k]==='boolean')v[k]=q[k]===true;
          v.seen=(q.seen&4095)|1;v.level=clamp(q.level|0,0,2);v.cache=q.cache&15;
          for(let j=0;j<4;j++)if(v.cache&(1<<j))l.memories.add('cave-'+n+'-'+j);
        }else{
          const f=q.flags|0;
          v.claimed=!!(f&128);
          if(!n){v.drain=!!(f&3);v.free=!!(f&8);v.right=!!(f&16);v.open=v.right&&!(f&4);}
          if(n===1){v.cleared=!!(f&8);v.beams=!!(f&4);v.open=!!(f&16);}
          if(n===2){v.shell=!!(f&8);v.wet=!!(f&16);v.dust=!!(f&256);v.open=!!(f&64);}
        }
        v.open=v.open||v.claimed||(n===0&&v.right&&v.level===2)||(n===2&&v.prop&&!v.up);
      }
      if(Number.isInteger(data.inside)&&sites[data.inside]){
        const name=data.branch;
        if(name==='side'||name==='head'&&data.inside===0)build(branch(data.inside,name));
        else build(data.canal&&data.inside===0?canal(l.journeys.points.well):sites[data.inside]);
        const safe=data.layout===2&&Number.isFinite(data.x+data.z)&&pass(data.x,data.z);
        Object.assign(g,safe?pos(data.x,data.z):pos(0,.36),{route:[],speed:0});
        const m=data.motion;
        if(m){
          const read=(n,hi,lo=0)=>Number.isFinite(n)?clamp(n,lo,hi):lo;
          if(i===1){
            c.bats=read(m.bats,16);
            const a=m.call;
            if(a&&[a.t,a.left,a.right,a.origin].every(Number.isFinite)&&!s.open)
              c.call={t:read(a.t,5),left:read(a.left,8),right:read(a.right,8),origin:read(a.origin,20,-20),live:s.beams,clear:s.cleared};
          }
          if(i===0){c.water=read(m.water,heights[2],heights[0]);c.ship=read(m.ship,1);}
          if(i===2&&m.draft>0&&s.prop&&!s.up){s.open=!!data.states[2].open;c.draft=read(m.draft,2.16);}
          const box=c.props.find(q=>q.id===m.chest&&/^(vault|box[0-3])$/.test(q.id)&&available(q));
          if(box&&dist(box,g)<box.range+.18&&m.opening>0&&m.opening<.72){
            c.box=box;c.opening=m.opening;
          }
        }
      }
    }
    function canal(p){return {...sites[0],x:p.x,z:p.z,canal:true};}
    function branch(i,key){
      const p=key==='head'?l.sagas.points.head:[l.rooms.hatch,l.rooms.doorsByKey.hall,l.rooms.doorsByKey.farm][i];
      return {...sites[i],x:p.x,z:p.z,branch:key};
    }
    return Object.assign(c,{enterBranch:(i,key)=>enter(branch(i,key)),enterCanal:p=>enter(canal(p)),pass,route,room,actions,nearest,act,tick,exit,done,hint,save:snapshot,restore,
      elevation,floor,wet,collected,available,ground:()=>c.travel?c.travelY:floor(g.x,g.z)});
  };
  T.caveSites=sites;
  const keepsakes=[
    ['TideLantern','TideBolt','TideShell','TideAxle'],
    ['EchoStone','EchoBell','EchoTile','EchoShuttle'],
    ['BloomGlass','BloomSilk','BloomFruit','BloomSprout']
  ];
  T.caveGifts=['PearlGift','JadeGift','WindGift'];
  T.caveRelics=relics.flatMap((list,i)=>list.map((label,j)=>({id:'cave-'+i+'-'+j,label,shape:keepsakes[i][j]})));
  T.caveWall=(x,z,r)=>sites.some(p=>Math.abs(x-p.x)<3.13+r&&z<p.z-1.01+r&&z>p.z-5.24-r);
})(globalThis.Trail);
