// Three connected routes. Landmarks can be found in any order. Only the
// machinery depends on previous work, and the changes persist on return.
(function(T){
  'use strict';
  const W=T.wild,{dist,clamp,pos}=T,{min,max,abs,PI}=Math;
  T.sagas=function({g,l,e,map,clock,send,go,wait,eco}){
    const h=l.rooms,j=l.journeys,c=e.cave;
    const points={},sites=[];
    function site(id,k,x,z,label,word,r=1.6){
      const base=W.ways[k],p=pos(base.x+x,base.z+z);
      if(map.blocked(p.x,p.z))Object.assign(p,map.near(p,false));
      const q={...p,saga:id,id:'saga-'+id,base,label,word,range:r,h:.87};
      points[id]=q;sites.push(q);return q;
    }
    const bed=site('bed',0,-5.7,4.25,'梯田缺口','拨泥',2);
    const mill=site('mill',9,-6.7,4.1,'干涸磨坊','试转');
    const split=site('split',9,-2.84,4.1,'三岔渠','转槽');
    const head=site('head',7,6.75,2.31,'旧引水井','下井');
    const ferry=site('ferry',8,-1.31,-2.19,'旧渡船','乘船');
    const stations=[site('pine',16,3.18,6.6,'松林站','扯藤蔓'),site('pit',12,.12,9.42,'石炭站','看车轴'),
      site('moor',10,-2.96,6.81,'牧云站','试道岔'),site('maple',5,1.14,6.9,'红枫站','开车库')];
    const plate=site('plate',10,.59,6.81,'吊桥秤台','摇绞盘',1.48);
    const bell=site('bell',10,4.17,6.81,'牧铃','听铃');
    const shadow=site('shadow',20,-5.1,4.55,'雪晷','看影子',2);
    const chime=site('chime',17,6.3,-.66,'羽钟壁','敲钟');
    const basin=site('basin',23,4.96,-4.56,'双月镜池','转池镜');
    const gate=site('gate',22,-5.76,3.76,'流星拱','望星');
    const riders=['Traveler','Farmer','Shepherd','Post'];
    const a={river:0,channel:0,rail:0,bridge:0,stars:0,mirror:0,echo:0,lit:0,weight:0,
      signal:0,pulse:0,ram:0,coach:null,passengers:0,journeys:0,seen:0,flip:0};
    const sound=id=>send('sound',id),tell=t=>send('field',t,2.56),save=()=>send('save');
    const indices=[bed,mill,head],names=['消失的河流','最后一班山谷列车','群星落下的夜晚'];
    const stops=[[bed,mill,head],[...stations],[shadow,chime,basin,gate]];
    const complete=i=>[a.river===7,a.rail===15,a.stars===15][i];
    const visited=(i,n)=>!!([a.river,a.rail,a.stars][i]&(1<<n));
    const clues=[
      [
        ['田埂的水痕在一堆湿土前消失了。','干土太硬，水能让它松动。','在水边弄湿羽毛或等雨天，到柚香梯田的缺口拨泥。也可以冲进泥堆。'],
        ['磨轮上沾着干草，第三条渠留下了水藻。','把槽口朝向长藻的石渠，再检查水轮。','在三磨风坡转槽两次，槽口朝右时拨动磨轮。'],
        ['水井通向两个高度不同的闸口。','水宫里能看到分水轮和地下井塞。水太高也会漫过渠道。','下井，潜过船坞西侧的铁栅，拔塞。回闸台调到中水后，到观鱼台扳引水闸。']
      ],[
        ['林子里两排枕木之间长满藤蔓。','咬住藤蔓，往铁轨外退。','在松林站扯藤蔓，走开两步，别松嘴。'],
        ['站台旁压着一段断车轴。','有锻造痕迹的轮轴，或平衡的矿筐，都能带动齿轮。','先在螺旋采坑配平矿车，或在铁匠铺完成一次淬火，再来装轴。'],
        ['桥板吊在半空，边上有秤台和牧铃。','绞盘、配重和附近的羊都能出力。','连续摇三次绞盘，或冲撞秤台，或在牧铃旁嘎叫后带羊走到秤台。'],
        ['站牌上四格灯只剩最后一格。','车库里很黑，机车正在等一个信号。','修复前三站，在红枫站旁嘎叫，再开车库。']
      ],[
        ['雪地有两道刻线。石针只遮住了一道。','再投下一道影子，试试大鹅的翅膀。','白天站到雪晷旁展翅。夜晚可以先触碰雪晷等天亮。'],
        ['羽钟的回音有一个空拍。','别让钟声和鹅声挤在一起。','触碰羽钟，第一道声波消失后，趁钟下的灯亮时嘎一声。'],
        ['岸上的星和池里的星错开了。','倒影的左右和岸上相反。','在双月镜池转动两次，再站在池边轻步停留一秒。'],
        ['三颗星嵌在拱顶。','收齐三处记录后，等夜空划过流星。','在流星拱等到夜晚。流星划过的数秒内，再触碰拱门。']
      ]
    ];
    const rewards=['活水已通。木轮转动，高脚渔湾的旧渡船重新靠岸。','四站通车。站台左侧是车票，右侧是行李舱。','星阶已经升起。流星拱随时可以回到云上。'];
    function next(i){return complete(i)?[ferry,stations[0],gate][i]:stops[i].find((p,n)=>!visited(i,n));}
    function hint(i,depth=0){
      if(complete(i))return rewards[i];
      return clues[i][stops[i].indexOf(next(i))][depth];
    }
    function progress(i,n,p){
      if(visited(i,n))return;
      a[['river','rail','stars'][i]]|=1<<n;
      a.pulse=1.65;a.focus=p;
      const end=complete(i);
      sound(end?'chime':'knock');
      send('burst',g,i===0?'blue':'gold',end?19:8);
      if(i===0&&end){
        l.home.spin=10;
        for(const b of eco.beds)b.water=1;
        e.fauna.welcome=clock()+90;
      }
      if(end){
        l.notebook.note('saga'+i,names[i],rewards[i]);
        send('reward','ruin',5,{zone:[2,4,7][i],at:g,priority:7});
        tell(rewards[i]);
      }
      save();
    }
    const ground=()=>!h.active&&!h.ride&&!c.active&&!l.ride&&!e.flight&&e.roof.y===null&&!j.voyage&&
      !g.holding&&!g.minnow&&!l.home.held&&!l.frolic.busy()&&!l.body.grip&&!l.trails.pull;
    const close=(p,d=p.range)=>abs(g.x-p.x)<d&&abs(g.z-p.z)<d&&dist(g,p)<d;
    const meteor=()=>j.night()&&l.clock%12<5;
    const stationIndex=p=>stations.indexOf(p);
    function actions(list){
      if(!ground())return;
      for(const p of sites){
        if(!close(p,13))continue;
        if(p===ferry&&!complete(0))continue;
        const n=stationIndex(p);
        if(n>=0)p.word=complete(1)?'上车':visited(1,n)?'看站牌':['扯藤蔓','装车轴','看断桥','开车库'][n];
        if(p===head)p.word=complete(0)?'回水宫':'下井';
        if(p===bed)p.word=complete(0)?'乘船':a.river&1?'看水痕':'拨泥';
        if(p===plate)p.word=a.bridge?'看吊桥':'摇绞盘';
        if(p===gate)p.word=complete(2)||a.stars===7&&meteor()?'登星阶':'望星';
        if(p===shadow)p.word=j.night()?'等天亮':'看影子';
        list.push(p);
      }
    }
    function openBridge(method){
      if(a.bridge)return;
      a.bridge=method;a.weight=3;a.ram=0;
      if(method===2)l.home.stock[0]++;
      if(method===3)l.social.help('Shepherd','drive');
      progress(1,2,plate);sound(method===3?'baa':'clatter');
    }
    function board(n){
      a.coach={from:n,to:(n+1)%4,age:0,mode:0,whistle:false};
      h.enter(h.rooms.coach);
    }
    function coachAction(k){
      const r=a.coach;if(!r)return;
      if(k==='depart'){
        if(r.age){tell((r.age>=9?'已抵达':'下一站')+' · '+stations[r.to].label);return;}
        r.to=(r.to+1)%4;if(r.to===r.from)r.to=(r.to+1)%4;
        sound('knock');tell('下一站 · '+stations[r.to].label);
      }else if(k==='ticket'||k==='stow'){
        if(r.age){tell(['','车票已经打过孔了。','嘘，行李舱里很暖和。','车票还在站台上。'][r.mode]);return;}
        r.mode=k==='ticket'?1:2;g.peck=.27;sound(k==='ticket'?'stamp':'rustle');
        h.hidden=k==='stow';tell(h.hidden?'藏好了，行李舱里有一根绒羽。':'车票已打孔。拉响汽笛就能出发。');
      }else if(k==='whistle'){
        r.whistle=true;sound('bellTower');send('echoWall',g,{distance:18,hollow:true});
        if(!r.age){r.age=.001;r.mode||=3;tell('开往'+stations[r.to].label);}
      }
      save();
    }
    function leaveCoach(){
      const r=a.coach;if(!r)return;
      if(r.age>0&&r.age<9){tell('列车还在行驶。');return;}
      const p=stations[r.age?r.to:r.from];
      if(r.age){
        a.passengers|=1<<r.to;a.journeys++;
        if(r.mode===1)l.social.help(l.neighbours.routes[p.base.i].pair[0],'arrival');
        else if(r.mode===2)l.home.stock[3]++;
      }
      a.coach=null;h.leave(p);
      if(r.age)l.notebook.note('train'+r.mode,p.label,['','持票搭车','藏进行李舱','跳上末班车'][r.mode]+' · '+stations[r.from].label+'出发');
      save();
    }
    function use(p){
      if(!ground()||!close(p,p.range+.21))return;
      const n=stationIndex(p);
      if(n>=0&&complete(1)){board(n);return;}
      if(n>=0&&visited(1,n)){tell(next(1).label+'的灯还没亮。');return;}
      if(complete(0)&&(p===bed||p===ferry)){
        const to=p===bed?ferry:bed;
        l.interrupt();g.route=[];g.speed=0;Object.assign(g,pos(to.x,to.z));h.doorway=.88;sound('paddle');save();return;
      }
      g.peck=.32;
      switch(p.saga){
        case 'bed':
          if(a.river&1){tell(a.river&2?'上游的石闸还没通水。':'水痕一直延伸到三磨风坡。');break;}
          if(l.rain>.3||l.body.water>.12||g.rush){l.body.water=0;progress(0,0,p);}
          else tell('土块晒得又干又硬。');break;
        case 'split':a.channel=(a.channel+1)%3;sound('clatter');break;
        case 'mill':
          if(a.channel===2)progress(0,1,p);
          else{a.flip=1.3;sound('knock');tell('叶片摆了一下，水槽对着空地。');}break;
        case 'head':c.enterBranch(0,'head');break;
        case 'pine':a.tug=5;sound('rustle');break;
        case 'pit':
          if(j.chapters[4].step||h.memo.forge.finished)progress(1,1,p);
          else{sound('clatter');tell('断轴上有铁匠的锤印，旁边是旧矿车的轮毂。');}break;
        case 'moor':tell('钢索另一端系在秤台上。');break;
        case 'plate':
          if(!a.bridge){
            a.weight++;sound('clatter');
            if(a.weight>=3)openBridge(1);
          }break;
        case 'bell':sound('baa');break;
        case 'maple':
          if(a.rail!==7)tell('站牌上还有没亮的灯。');
          else if(a.signal)progress(1,3,p);else tell('汽笛上的铜舌在等一声回应。');break;
        case 'shadow':if(j.night())wait(95);else tell('晷盘上还有一道翅膀形的缺口。');break;
        case 'chime':a.echo=3.6;sound('bellTower');break;
        case 'basin':a.mirror=(a.mirror+1)%3;a.still=0;sound('paddle');break;
        case 'gate':
          if(complete(2)||a.stars===7&&meteor()){progress(2,3,p);h.enter(h.rooms.sky);}
          else if(a.stars===7){wait(348);sound('chime');tell('流星划过了拱门。');}
          else tell('星盘上有三处空白。');break;
      }
      save();
    }
    function waterGate(){
      const s=c.states[0];
      if(!s.drain){tell('水井的木塞还在震动。');return;}
      if(s.level!==1){tell(s.level?'水漫过了渠壁。':'枯叶搁在渠底。');return;}
      progress(0,2,head);sound('splash');
    }
    function call(){
      if(!ground())return;
      if(close(chime,3.1)&&a.echo>0){
        if(a.echo<2.45&&a.echo>.47)progress(2,1,chime);
        else{tell('两个声音撞在了一起。');a.echo=0;}
      }
      if(close(bell,2.65)&&!a.bridge){a.ram=9;a.sheep=pos(bell.x+.74,bell.z);sound('baa');}
      if(close(stations[3],3.56))a.signal=5;
    }
    function fan(){
      if(!ground()||!close(shadow,2.47))return false;
      l.flap=.86;sound('wings');
      if(!j.night())progress(2,0,shadow);else tell('天色太暗，看不清影子。');
      return true;
    }
    function travel(p){
      if(!p)return;
      a.approach=p;
      if(!e.jump(p.base))e.aim(p.base);
    }
    function tick(dt){
      if(a.coach&&h.active?.key==='coach'){
        const r=a.coach;
        if(r.age>0&&r.age<9){
          const old=r.age;r.age=min(9,r.age+dt);
          if(Math.floor(old*1.4)!==Math.floor(r.age*1.4))sound('knock');
          if(r.age===9){h.hidden=false;sound('chime');tell(stations[r.to].label+' · 到站了');save();}
        }
        return;
      }
      if(c.active||h.active)return;
      for(const k of ['pulse','ram','echo','signal','flip','tug'])if(a[k])a[k]=max(0,a[k]-dt);
      if(a.approach&&!e.flight&&!g.route.length&&e.roof.y===null){
        const q=a.approach;a.approach=null;
        if(close(q.base,24)&&!close(q))go(q,false);
      }
      if(complete(0)){
        if(l.home.repaired)l.home.spin=max(l.home.spin,.42);
        for(const b of eco.beds)if(b.region===0||b.region===2)b.water=min(1,b.water+dt*.05);
      }
      if(!ground()){a.tug=a.still=0;return;}
      if(a.tug&&!close(stations[0],2.75)){a.tug=0;progress(1,0,stations[0]);}
      if(!(a.river&1)&&g.rush&&g.speed>3.5&&close(bed,1.28))progress(0,0,bed);
      if(!a.bridge&&a.ram){
        const d=dist(a.sheep,g),u=min(1,dt*3.8/max(.001,d));
        a.sheep.x+=(g.x-a.sheep.x)*u;a.sheep.z+=(g.z-a.sheep.z)*u;
        if(dist(a.sheep,plate)<1.27)openBridge(3);
      }
      if(!a.bridge&&g.rush&&g.speed>3.7&&close(plate,1.1))openBridge(2);
      if(!(a.stars&4)){
        a.still=close(basin,2.23)&&g.quiet&&g.speed<.08&&a.mirror===2?(a.still||0)+dt:0;
        if(a.still>=1)progress(2,2,basin);
      }
    }
    const propKeys={river:7,channel:2,rail:15,bridge:3,stars:15,mirror:2,weight:3,passengers:15,journeys:99999};
    function snapshot(){
      return {...Object.fromEntries(Object.keys(propKeys).map(k=>[k,a[k]])),coach:a.coach?{...a.coach}:null};
    }
    function restore(o){
      if(!o)return;
      for(const [k,cap] of Object.entries(propKeys))a[k]=clamp(o[k]|0,0,cap);
      const r=o.coach;
      if(r&&complete(1)&&Number.isInteger(r.from)&&Number.isInteger(r.to)&&stations[r.from]&&stations[r.to]&&r.from!==r.to)
        a.coach={from:r.from,to:r.to,age:Number.isFinite(r.age)?clamp(r.age,0,9):0,mode:clamp(r.mode|0,0,3),whistle:!!r.whistle};
    }
    return Object.assign(a,{riders,sites,points,stations,stops,names,next,visited,complete,hint,meteor,actions,use,travel,waterGate,
      call,fan,tick,coachAction,leaveCoach,save:snapshot,restore});
  };
})(globalThis.Trail);
