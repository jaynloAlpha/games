// Cutaway spaces use their own walkable floor, with real doors back into the
// landscape. Save room-local coordinates separately from the outdoor checkpoint.
(function(T){
  'use strict';
  const {dist,pos,clamp}=T,{sin,cos,abs,max,min,PI}=Math;
  T.rooms=function({g,l,e,map,send,clock,npcs,items,eco}){
    const {angle,turn}=T;
    const j=l.journeys,P=j.points,W=T.wild;
    const state={active:null,elapsed:0,doorway:0,ride:0,end:false,ore:0,alarm:0,hidden:false,smoke:0,echo:0,reply:0,
      heat:0,cargo:'',spark:0,veil:0,library:0,still:0,water:0,blink:0};
    const doors=[],rooms={},doorsByKey={},outdoors=[],memo={};
    const sound=id=>send('sound',id),save=()=>send('save');
    const hint=word=>send('field',word,2.25);
    const ready=()=>!g.holding&&!g.minnow&&!e.flight&&!l.ride&&e.roof.y===null&&!l.home.held&&
      !l.body.grip&&!l.body.brood&&!l.stories.basin.drag&&!l.trails.pull&&!l.frolic.busy()&&!j.voyage&&!e.cave.active;
    function action(id,word,x,z,range=1.46,h=.77){
      return {id:'house-'+id,roomAct:id,word,label:word,x,z,h,range};
    }
    function building(key,name,x,z,host,region,places){
      const door=action(key,'进'+name,x,z,1.17,1.16);
      if(map.blocked(x,z))Object.assign(door,map.near(door,false));
      door.door=true;door.key=key;door.region=region;doors.push(door);doorsByKey[key]=door;
      const uses=places.map(a=>action(...a));
      const exit=action('outside','出门',0,3.49,1.14,.14);
      const r=rooms[key]={key,name,host,region,door,uses,exit,all:[...uses,exit]};
      memo[key]={step:0,visits:0,finished:0,day:-1,extra:0};
      return r;
    }
    function outside(key,word,p,x,z,range=1.46){
      const a=action(key,word,p.x+x,p.z+z,range);
      if(map.blocked(a.x,a.z))Object.assign(a,map.near(a,false));
      a.outside=true;outdoors.push(a);return a;
    }
    building('bake','面包房',-19.28,15.34,'Baker',-1,[
      ['flour','拍面粉',-3.21,1],['knead','揉面',-2.63,-1.98],['oven','入炉',1.27,-2.12],['tray','取面包',3.26,.86]]);
    building('post','邮局',19.1,14.94,'Post',-1,[
      ['letters','抽信',-3.26,1.12],['leaf','红枫格',-2.64,-2.22],['sun','金叶格',.54,-2.22],['bag','钻邮袋',3.24,.62]]);
    building('farm','农舍',-19.83,-4.52,'Farmer',-1,[
      ['grain','衔谷子',-3.18,-.12],['feed','撒谷',-.79,-2.12],['nest','暖蛋',2.82,-1.91],['cellar','掀地窖',2.86,1.32]]);
    building('inn','客栈',31.52,-17.47,'Traveler',-1,[
      ['shoe','叼拖鞋',-2.83,1.62],['bed','钻床底',-2.69,-1.71],['pair','配成双',2.6,-1.92],['gong','摇铃',3.24,1.41]]);
    building('gallery','自然馆',-31.69,20.72,'Gardener',-1,[
      ['tank','喂鱼',-3.14,.76],['case','翻标本',-2.36,-2.19],['lamp','调暗灯',1.65,-2.21],['lens','看琥珀',3.21,.88]]);
    const hall=W.ways[17],forge=W.ways[14],sky=W.ways[22];
    building('hall','回声堂',hall.x,hall.z-5.43,'Ranger',5,[
      ['glass','转彩窗',-3.17,.98],['rope','牵钟索',-2.56,-2.1],['crypt','下钟室',1.5,-2.33],['tower','登钟楼',3.16,1.11]]);
    building('forge','铁匠铺',forge.x-1.67,forge.z-3.05,'Farmer',4,[
      ['ore','挑矿石',-3.39,-.58],['fuel','装炭',-3.21,1.14],['blast','踩风箱',-2.08,-2.1],['hammer','锻打',1.26,-2.16],['cool','淬火',3.18,1.21]]);
    building('library','星图馆',sky.x+2.53,sky.z+.16,'Gran',7,[
      ['read','翻星图',-3.2,1.24],['blue','蓝书',-2.27,-2.16],['gold','金书',.47,-2.16],['passage','推书架',3.03,-.34]]);
    function lower(key,name,from,places){
      const r=rooms[from];
      rooms[key]={key,name,door:r.door,region:r.region,uses:places.map(a=>action(...a)),parent:from};
      const a=rooms[key];a.exit=action('up','上楼',0,3.49,1.14,.18);a.all=[...a.uses,a.exit];
    }
    lower('bells','旧钟室','hall',[['left','左钟',-2.61,-1.86],['right','右钟',2.61,-1.86],['base','听钟心',0,-1.08]]);
    lower('cell','地窖','farm',[['root','翻草堆',-2.79,-1.25],['store','收种',2.9,.33]]);
    lower('archive','密藏室','library',[['globe','转星仪',0,-1.7],['balcony','上观星台',3.03,1]]);
    lower('duct','检修廊','forge',[['valve','开水闸',-2.73,-1.46],['outlet','出料口',2.7,-.95]]);
    function add(r,row){
      const q=action(...row);r.uses.push(q);r.all.unshift(q);
    }
    add(rooms.duct,['below0','下水宫',-.28,-2.21]);
    add(rooms.bells,['below1','进石窟',-3.23,1.05]);
    add(rooms.cell,['below2','入花窖',-.52,-2.17]);
    add(rooms.gallery,['museum','进展廊',.02,-2.27]);
    const wings=['水族廊','蝴蝶温室','种子庭院','遗迹复原厅','矿物厅','恶作剧小剧场'];
    lower('foyer','六角展廊','gallery',wings.map((name,i)=>['wing'+i,name,...[
      [-3.24,1.41],[-3.25,-.39],[-1.52,-2.17],[1.52,-2.17],[3.25,-.39],[3.24,1.41]][i]]));
    for(let i=0;i<6;i++){
      const key='wing'+i;
      lower(key,wings[i],'gallery',[
        ['previous','上一件',-3.12,.78],['study','看展品',0,-1.87],['following','下一件',3.12,.78]]);
      const r=rooms[key];r.wing=i;r.exit.word='回展廊';r.host=['Kid','Gardener','Gran','Ranger','Farmer','Traveler'][i];
      r.uses[1].h=1.31;
    }
    function separate(key,name,places){
      lower(key,name,'gallery',places);
      const r=rooms[key];r.external=true;r.exit.roomAct='outside';r.exit.word='出去';
    }
    separate('coach','山谷列车',[
      ['ticket','打车票',-3.22,.97],['depart','换终点',-2.25,-2.18],['whistle','拉汽笛',1.75,-2.19],['stow','藏行李舱',3.17,1.13]]);
    rooms.coach.exit.word='下车';
    separate('sky','流星花园',[
      ['nebula','拨星轨',-2.81,-.59],['comet','接星光',0,-2.26],['glide','乘星风',2.81,-.59]]);
    separate('den','鹅窝秘藏室',[
      ['cabinet','翻藏品',-3.21,1.14],['wall','看照片',-1.26,-2.23],['display','换陈列',1.28,-2.23],['paint','换庭院色',3.21,1.14]]);
    const ivy=outside('ivy','拨藤蔓',hall,-3.47,-5.54);
    const rail=outside('tram','搭矿车',P.furnace,-.1,1.03,1.2);
    const hatch=outside('hatch','进检修廊',forge,-4.75,-.3);
    const coals=outside('coals','烤鱼',P.furnace,0,.5,2.12);
    const stops=[
      ['orchard','压果汁',P.queen],['stamp','盖邮戳',P.window0],['tide','放鱼苗',P.jetty],
      ['fold','吹牧哨',P.arch],['wheel','引渠水',P.hoist],['perch','唤归鸟',P.trill],
      ['fire','暖羽',P.spa],['moonpool','映星光',P.reflection]
    ].map(([k,w,p],i)=>Object.assign(outside(k,w,p,2.84,1.85),{i,day:-1,glow:0}));
    const day=()=>Math.floor((clock()+65)/480);
    const posOf=(room=state.active)=>memo[room.parent||room.key];
    const person={x:2,z:-.33,yaw:-.7,stride:0,speed:0};
    function enter(r,restore=false){
      if(!state.active){
        state.returnAt=pos(g.x,g.z);state.yaw=g.yaw;
        state.face=T.bearing||0;T.bearing=0;
        l.interrupt();g.honk=0;l.flap=0;g.snooze=0;
      }
      state.active=r;const m=posOf();
      if(!restore&&!r.parent)m.visits++;
      state.ore=0;
      state.star=0;state.selection=-1;
      state.hidden=false;state.alarm=state.smoke=state.still=state.reply=state.echo=0;
      state.blink=state.heat=state.spark=state.library=0;state.cargo='';state.doorway=.53;
      Object.assign(person,{x:1.84,z:-.19,yaw:-1.23,stride:0,speed:0,work:0,rest:1.1,working:false,stuck:0});
      Object.assign(g,{x:0,z:1.97,yaw:PI,speed:0,route:[],stuck:0});
      if(!restore){sound('knock');save();}
    }
    function leave(where,fly=false){
      if(!state.active)return;
      const p=where||state.returnAt;
      T.bearing=state.face;
      Object.assign(g,{x:p.x,z:p.z,yaw:0,route:[],speed:0,stuck:0,peck:0,honk:0});
      state.active=null;state.doorway=.54;state.cargo='';state.hidden=false;
      if(fly){e.flight=true;e.still=0;e.outing.lift();e.wind=5;sound('wings');}
      else sound('drop');
      save();
    }
    function pass(x,z){
      if(abs(x)>4.03||z< -3.05||z>3.58||z>3.04&&abs(x)>1.08)return false;
      for(const p of state.active.uses){
        if(abs(x-p.x)<.8&&abs(z-p.z)<.64)return false;
      }
      return true;
    }
    // Small indoor paths are solved from scratch only on a tap.
    function route(p){
      const dx=.32,N=53,start={x:g.x,z:g.z,col:0,row:0},queue=[start],seen=new Set([0]);
      const wanted=state.active.all.includes(p)?p.range*.76:.26;
      let best=start,score=dist(start,p);
      for(let i=0;i<queue.length&&score>wanted&&i<610;i++){
        const v=queue[i];
        for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
          if(!x&&!z)continue;
          const col=v.col+x,row=v.row+z,a=start.x+dx*col,b=start.z+dx*row,key=row*N+col;
          if(seen.has(key)||!pass(a,b)||x&&z&&(!pass(a,v.z)||!pass(v.x,b)))continue;
          seen.add(key);const n={x:a,z:b,col,row,prev:v};queue.push(n);
          const d=dist(n,p);if(d<score){best=n;score=d;}
        }
      }
      // Remove the zigzags of an eight-connected path while keeping corners clear.
      const path=[];
      while(best.prev){
        path.unshift(pos(best.x,best.z));
        let prev=best.prev;
        while(prev.prev){
          const p=prev.prev,n=Math.ceil(dist(p,best)/.05);
          let i=1;
          for(;i<n;i++)if(!pass(p.x+(best.x-p.x)*i/n,p.z+(best.z-p.z)*i/n))break;
          if(i<n)break;
          prev=p;
        }
        best=prev;
      }
      return path;
    }
    function actions(out){
      if(state.active){
        const r=state.active,m=posOf();
        for(const a of r.uses){
          if(r.key==='coach'&&l.sagas.coach){
            const ride=l.sagas.coach;
            if(a.roomAct==='depart')a.word=ride.age?'报站':'换终点';
            if(a.roomAct==='ticket')a.word=ride.age?'看票':'取车票';
          }
          if(a.roomAct==='ore')a.word=state.ore===1?'换重矿':state.ore===2?'换轻矿':'挑矿石';
          if(a.roomAct==='oven')a.word=m.step===3?'出炉':'入炉';
          if(a.roomAct==='tray')a.word=m.step===3?'偷吃':m.step===4?'送出炉':'看烤盘';
          if(a.roomAct==='bag'||a.roomAct==='bed')a.word=state.hidden?'钻出来':a.roomAct==='bag'?'钻邮袋':'钻床底';
          if(a.roomAct==='nest')a.word=m.finished?'喂雏鸡':'暖蛋';
          if(a.roomAct==='tower')a.word=m.extra&2||j.done(5)?'迎风起飞':'登钟楼';
        }
        return r.all;
      }
      if(state.ride||e.flight||l.ride||e.roof.on)return;
      if(g.minnow&&!g.minnow.cooked&&dist(g,coals)<4){out.push(coals);return;}
      if(!ready())return;
      for(const a of doors)if(dist(g,a)<6)out.push(a);
      for(const a of outdoors){
        if(dist(g,a)>6||a===coals)continue;
        if(a===hatch&&j.chapters[4].step===2)continue;
        if(a===rail&&j.cart>0)continue;
        if(a===ivy)a.word=memo.hall.extra&1?'穿过彩窗':'拨藤蔓';
        if(a===rail)a.word=state.end?'坐回程车':'搭矿车';
        if(a.i!==undefined)a.word=a.day===day()?'看一看':a.label;
        out.push(a);
      }
    }
    function finish(reason){
      const r=state.active,m=posOf(),first=!m.finished;
      m.finished++;m.step=0;state.cargo='';state.spark=1.4;
      sound(first?'chime':'happy');
      if(m.day!==day()){
        m.day=day();
        const owner=r.region<0?rooms[r.parent||r.key].host:l.neighbours.routes[r.region].pair[0];
        l.social.help(owner,reason);
      }
      save();
    }
    function stop(a){
      const i=a.i;
      if(a.day===day()){a.glow=1.4;sound('rustle');return;}
      a.day=day();a.glow=6;
      const complete=j.done(i);
      switch(i){
        case 0:g.full=clock()+(complete?90:36);break;
        case 1:l.neighbours.routes[1].pair[0].thanks=clock()+8;break;
        case 2:l.eco.sow(a);e.fauna.welcome=clock()+22;break;
        case 3:l.commons.dog=clock()+25;j.calling=1.6;break;
        case 4:state.water=complete?64:28;j.heat=min(.92,j.heat+.17);break;
        case 5:j.heard=2.8;break;
        case 6:e.road.cool();e.road.snow=0;l.body.water=0;l.frolic.fabric.scarf=0;break;
        case 7:state.veil=complete?39:16;break;
      }
      l.social.help(l.neighbours.routes[i].pair[0],'visit');
      send('burst',a,complete?'gold':'leaf',8);sound(['splash','knock','paddle','baa','splash','chirp','rustle','chime'][i]);
      save();
    }
    function noise(){
      if(!state.active||g.honk>.15)return;
      g.honk=.74;sound('honk');
      const r=state.active;
      if(r.key==='hall'||r.key==='bells'){
        state.echo=2.1;sound('echo');
        for(const x of [-4,4])send('echoWall',pos(x,-3),{distance:9+abs(g.x-x)*1.7,hollow:true});
        if(r.key==='bells'&&state.reply===2){
          memo.hall.extra|=2;state.reply=0;finish('bell');
        }else if(j.chapters[5].step===2)hint('回声从前庭的长短铜管传来。');
      }else if(r.key==='gallery'){state.blink=1.9;sound('paddle');}
      else{state.hidden=false;state.alarm=4.2;if(r.key==='library')state.library=0;}
    }
    function fan(){
      if(!state.active)return;
      l.flap=.86;sound('wings');
      const r=state.active;
      if(r.key==='bake'&&dist(g,r.uses[0])<2.56){state.smoke=3.7;l.flour=8;state.alarm=0;}
      if(r.key==='forge'&&memo.forge.step===1&&dist(g,r.uses[2])<2.45)state.heat=min(1.4,state.heat+(state.ore===2?.244:.37));
      if(r.key==='farm'&&memo.farm.step===1)state.blink=1.8;
    }
    function use(a){
      if(!a||!a.roomAct||dist(g,a)>a.range+.2)return;
      if(a.door){if(ready()&&!state.active)enter(rooms[a.key]);return;}
      if(a.outside){
        if(a===coals&&g.minnow){g.minnow.cooked=true;sound('hiss');return;}
        if(!ready())return;
        if(a===rail){
          if(j.cart>0)return;
          state.ride=.001;g.route=[];g.speed=0;state.rideStart=pos(g.x,g.z);sound('clatter');
        }else if(a===hatch)enter(rooms.duct);
        else if(a===ivy){
          if(memo.hall.extra&1)enter(rooms.hall);
          else{memo.hall.extra|=1;send('burst',a,'leaf',14);sound('rustle');save();}
        }else stop(a);
        return;
      }
      const r=state.active;if(!r||!r.all.includes(a))return;
      const m=posOf(),s=m.step,k=a.roomAct;
      g.peck=.32;g.yaw=angle(g,a);
      if(r.key==='coach'){
        if(k==='outside')l.sagas.leaveCoach();else l.sagas.coachAction(k);
        return;
      }
      if(k==='museum'){enter(rooms.foyer);return;}
      if(k.startsWith('wing')){
        const n=Number(k[4]);l.notebook.opened|=1<<n;
        enter(rooms[k]);return;
      }
      if(r.wing!==undefined){
        if(k==='up'){enter(rooms.foyer);return;}
        const item=l.notebook.look(r.wing,k==='previous'?-1:k==='following'?1:0);
        if(item){
          person.work=1;person.rest=0;
          if(k==='study'){
            const response=[item.amount>=50?'这么大的鱼，得用两只手抱！':'看，它在石头后面转弯呢。','花开的时候，它也会来我的菜园。',
              '明年春天，给我留几粒种子吧。','我在山里见过同样的刻纹。','这块石头里藏着好多颜色。','我还记得那天你跑得有多快！'];
            const visitor=npcs.find(n=>n.key===r.host);
            hint(item.title+' · '+visitor.name+'「'+response[r.wing]+'」');
          }
        }
        save();return;
      }
      if(k.startsWith('below')){
        const i=Number(k[5]);leave();e.cave.enterBranch(i,'side');return;
      }
      if(k==='nebula'){state.star=((state.star||0)+1)%3;sound('knock');return;}
      if(k==='comet'){
        if(state.star!==2){hint('星轨还没有交叠。');return;}
        l.notebook.note('comet','掌心的流星','在流星花园接住一片星尘',0,4);
        state.spark=1.41;sound('chime');save();return;
      }
      if(k==='glide'){leave(null,true);return;}
      if(k==='wall'){send('travelAlbum');return;}
      if(k==='paint'){l.notebook.style=(l.notebook.style+1)%3;sound('rustle');save();return;}
      if(k==='cabinet'||k==='display'){
        const all=[...l.memories];
        if(!all.length){hint('先从村里带回一件纪念品吧。');return;}
        if(k==='cabinet'||!all[state.selection])state.selection=((state.selection??-1)+1)%all.length;
        const id=all[state.selection];
        if(k==='display')l.decorate(id,0);
        hint(l.find(id).label);sound('knock');save();return;
      }
      if(k==='outside'){leave();return;}
      if(k==='up'){enter(rooms[r.parent]);return;}
      const next=(v,id='pick')=>{m.step=v;sound(id);state.spark=.44;};
      const wrong=str=>{hint(str);sound('knock');};
      switch(k){
        case 'flour':state.smoke=3.2;l.flour=8;sound('rustle');state.alarm=0;break;
        case 'knead':
          if(s<2)next(s+1,'paddle');else if(s===2)hint('面团够圆了。');break;
        case 'oven':
          if(s===2){next(3,'hiss');state.heat=1.14;}
          else if(s===3&&state.heat<.42)next(4,'happy');
          else wrong(s===3?'炉口还在冒热气。':'木案上还留着软面团。');break;
        case 'tray':
          if(s<3||state.heat>.42){wrong('烤盘还是空的。');break;}
          if(s===3){g.full=clock()+52;state.alarm=5;m.step=0;l.social.offend(npcs[3],'pastry');sound('pick');}
          else{l.neighbours.meal.fruit=2;finish('loaf');}break;
        case 'letters':state.cargo=(s+m.finished)%2?'gold':'red';sound('rustle');break;
        case 'leaf':case 'sun':
          if(!state.cargo){wrong('袋口露出一角火漆。');break;}
          if((state.cargo==='red')===(k==='leaf')){
            state.cargo='';if(s===1)finish('postbag');else next(1,'knock');
          }else{state.alarm=2.5;sound('clatter');}break;
        case 'bag':case 'bed':
          state.hidden=!state.hidden;g.route=[];sound('rustle');if(state.hidden)state.alarm=0;break;
        case 'grain':state.cargo='grain';sound('pick');break;
        case 'feed':
          if(state.cargo==='grain'){state.cargo='';next(1,'chirp');}
          else wrong('母鸡盯着墙边的谷袋。');break;
        case 'nest':
          if(s===1||m.finished){next(2,'chirp');state.still=0;}
          else wrong('母鸡护着窝，不肯走。');break;
        case 'cellar':enter(rooms.cell);return;
        case 'root':state.cargo='root';sound('rustle');break;
        case 'store':
          if(state.cargo){state.cargo='';g.seeds=1;m.extra=1;state.spark=.8;sound('chime');}
          else wrong('草堆里好像有东西。');break;
        case 'shoe':state.cargo='shoe';sound('pick');break;
        case 'pair':
          if(state.cargo==='shoe'&&state.alarm<=0)finish('rescue');
          else wrong(state.alarm?'客人醒了。':'床边还少一只。');break;
        case 'gong':state.alarm=5;sound('bellTower');break;
        case 'tank':state.blink=4;sound('paddle');break;
        case 'case':m.extra=(m.extra+1)%4;hint(l.museum.names[m.extra]+' · '+l.museum.count(m.extra));sound('rustle');break;
        case 'lamp':m.step=s?0:1;sound('knock');break;
        case 'lens':
          if(!s)wrong('琥珀被灯光晃得发亮。');
          else if(!state.blink)wrong('玻璃上没有水波。');
          else finish('specimen');break;
        case 'glass':m.step=(s+1)%3;sound('knock');state.echo=1.5;break;
        case 'rope':
          sound('bellTower');state.echo=2.4;
          if(s===2){m.extra|=4;state.spark=1.4;}else hint('钟室门上有一枚蓝色羽毛。');break;
        case 'crypt':
          if(m.extra&4||j.done(5)){enter(rooms.bells);return;}
          wrong('门后的铁栓连着钟索。');break;
        case 'left':case 'right':{
          const first=l.clock<240?'left':'right';
          state.reply=k===first?1:state.reply===1?2:0;
          state.echo=1.82;sound(k==='left'?'bellTower':'knock');break;
        }
        case 'base':if(state.reply===2)noise();else hint('亮起的钟先响。钟心还少一声回应。');break;
        case 'tower':
          if(m.extra&2||j.done(5)){leave(r.door,true);return;}
          hint('钟室没有回声，楼梯还缩在墙里。');break;
        case 'ore':
          state.ore=state.ore===1?2:1;m.step=0;state.heat=0;
          hint(state.ore===2?'重矿要多鼓风，打成的齿轮能让水车转得更久。':'轻矿升温很快。');sound('clatter');break;
        case 'fuel':if(!state.ore)state.ore=1;next(1,'clatter');state.heat=.14;break;
        case 'blast':if(s===1)fan();else wrong('炉膛里缺了一层炭。');break;
        case 'hammer':
          if(s===1&&state.heat>=.46&&state.heat<=1.01){next(2,'clatter');state.heat=1.38;}
          else wrong(state.heat>1?'铁已经白得刺眼。':'铁还是暗红的。');break;
        case 'cool':
          if(s===2&&state.heat>.09){state.water=max(state.water,state.ore===2?90:52);j.embers=4.8;state.heat=0;finish('smith');sound('hiss');}
          else wrong('水槽上没有热气。');break;
        case 'valve':state.water=90;sound('splash');m.extra|=1;break;
        case 'outlet':if(state.water){leave(doorsByKey.forge);return;}wrong('水轮卡住了。');break;
        case 'read':state.blink=7;sound('rustle');break;
        case 'blue':case 'gold':{
          if(state.alarm||!g.quiet){state.library=0;state.alarm=2;wrong('脚步惊动了管理员。');break;}
          const seq=j.night()?['gold','blue','gold']:['blue','gold','blue'];
          state.library=seq[state.library]===k?state.library+1:0;
          sound(state.library?'pick':'knock');if(state.library===3){m.extra=1;state.spark=1.1;sound('clatter');}break;
        }
        case 'passage':if(m.extra){enter(rooms.archive);return;}wrong('书脊的颜色和桌上的三颗星一样。');break;
        case 'globe':m.step=(s+1)%3;sound('knock');if(m.step===2){state.veil=48;finish('star');}break;
        case 'balcony':if(m.finished){leave(doorsByKey.library,true);return;}wrong('星仪还没有对准。');break;
      }
      save();
    }
    function tick(dt){
      state.doorway=max(0,state.doorway-dt*2.8);
      const r=state.active;
      if(!r){
        state.water=max(0,state.water-dt);state.veil=max(0,state.veil-dt);
        for(const p of stops)if(p.glow)p.glow=max(0,p.glow-dt);
        if(!state.ride)return;
        state.ride=min(1,state.ride+dt/3.7);
        const u=T.smooth(0,1,state.ride);
        g.x=rail.x+(state.end?1:-1)*8.27*u;g.z=rail.z;g.yaw=(state.end?1:-1)*PI/2;g.speed=0;
        if(state.ride>=1){
          state.end=!state.end;rail.x=P.furnace.x-.1-(state.end?8.27:0);
          const p=map.near(pos(rail.x,rail.z+.84),false)||state.rideStart;
          Object.assign(g,p);state.ride=0;sound('clatter');save();
        }
        return;
      }
      state.elapsed+=dt;
      for(const key of ['alarm','smoke','echo','blink','spark'])state[key]=max(0,state[key]-dt);
      const m=posOf();
      state.heat=max(0,state.heat-dt*(r.key==='bake'?.31:.16));
      if(r.key==='forge'&&m.step===2&&!state.heat)m.step=1;
      if(r.key==='coach'&&g.z>3.37&&l.sagas.coach?.age>0&&l.sagas.coach.age<9)g.z=3.25;
      if(g.speed>.06)state.hidden=false;
      if(r.key==='farm'&&m.step===2){
        state.still=dist(g,r.uses[2])<1.64&&g.speed<.13&&!g.honk?state.still+dt:0;
        if(state.still>2.1){finish('nursery');g.seeds=1;}
      }
      if((r.key==='inn'||r.key==='library')&&g.rush&&g.speed>3)state.alarm=3;
      // Advance the host's stride by actual travel along the furniture.
      if(r.host){
        const alarm=state.alarm>0&&!state.hidden&&!state.smoke;
        const goal=alarm?g:r.uses[person.work%r.uses.length];
        const d=dist(person,goal),asleep=!alarm&&r.key==='inn';
        person.rest=max(0,person.rest-dt);
        person.working=!alarm&&!asleep&&d<1.27;
        if(!asleep)person.yaw=turn(person.yaw,angle(person,goal),1-Math.exp(-dt*(alarm?8:4)));
        let speed=alarm&&d>.97?2.1:0;
        if(!alarm&&!asleep&&!person.rest){
          if(person.working||person.stuck>.42){person.rest=3.7;person.work++;person.stuck=0;}
          else speed=r.key==='library'?.87:1.21;
        }
        const x=person.x,z=person.z,dx=sin(person.yaw)*speed*dt,dz=cos(person.yaw)*speed*dt;
        const can=(ax,az)=>pass(ax,az)&&(state.hidden||Math.hypot(ax-g.x,az-g.z)>=min(.94,dist(person,g)));
        if(can(x+dx,z))person.x+=dx;
        if(can(person.x,z+dz))person.z+=dz;
        const stride=Math.hypot(person.x-x,person.z-z);
        person.stride+=stride*4;person.speed=stride/max(.001,dt);
        person.stuck=speed&&person.speed<.12?person.stuck+dt:0;
        if(alarm&&d<1.06&&state.cargo&&r.key!=='farm'){state.cargo='';state.alarm=0;sound('drop');}
      }
      if(g.z>3.39&&abs(g.x)<1.04)use(r.exit);
    }
    function snapshot(){
      return {memo,stops:stops.map(a=>a.day),water:state.water,veil:state.veil,end:state.end,
        inside:state.active&&{key:state.active.key,x:g.x,z:g.z,yaw:g.yaw,heat:state.heat,cargo:state.cargo,age:state.elapsed,
          star:state.star,ore:state.ore,reply:state.reply,blink:state.blink,library:state.library,alarm:state.alarm,hidden:state.hidden}};
    }
    function restore(o){
      if(!o)return;
      const value=(n,h)=>Number.isFinite(n)?clamp(n,0,h):0;
      for(const [key,m] of Object.entries(memo)){
        const data=o.memo?.[key];if(!data)continue;
        for(const k of ['visits','finished','extra','step'])m[k]=Math.floor(value(data[k],k==='step'?4:k==='extra'?7:1e7));
        if(Number.isInteger(data.day))m.day=min(day(),data.day);
      }
      stops.forEach((a,i)=>{const n=o.stops?.[i];if(Number.isInteger(n))a.day=min(day(),n);});
      state.water=value(o.water,90);state.veil=value(o.veil,48);
      state.end=o.end===true;rail.x=P.furnace.x-.1-(state.end?8.27:0);
      const a=o.inside;
      if(!a||!Object.hasOwn(rooms,a.key)||!ready())return;
      const r=rooms[a.key];const q=l.sagas;
      const home=r.key==='den'?l.home.built('den'):r.key==='sky'?(q.complete(2)&&q.points.gate):
        r.key==='coach'?(q.coach&&q.stations[q.coach.from]):r.door;
      if(!home||dist(g,home)>10)return;
      enter(r,true);
      if(Number.isFinite(a.x+a.z)&&pass(a.x,a.z)){g.x=a.x;g.z=a.z;}
      if(Number.isFinite(a.yaw))g.yaw=a.yaw;
      state.heat=value(a.heat,1.4);state.elapsed=value(a.age,1e7);
      state.ore=Math.floor(value(a.ore,2));state.reply=Math.floor(value(a.reply,2));
      state.star=Math.floor(value(a.star,2));
      state.library=Math.floor(value(a.library,3));state.blink=value(a.blink,7);
      state.alarm=value(a.alarm,5);state.hidden=!!a.hidden&&(r.key==='post'||r.key==='inn'||r.key==='coach');
      if(['red','gold','grain','root','shoe'].includes(a.cargo))state.cargo=a.cargo;
    }
    return Object.assign(state,{doors,doorsByKey,rooms,memo,stops,ivy,rail,hatch,coals,person,actions,use,pass,route,
      enter,leave,tick,fan,noise,save:snapshot,restore,posOf});
  };
})(globalThis.Trail);
