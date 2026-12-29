// Each line follows events at existing places. State belongs to the valley,
// not to the streamed scene, the current route, or the homecoming festival.
(function(T){
  'use strict';
  const W=T.wild,{dist,pos,clamp}=T,{sin,cos,PI,hypot,min,max,abs}=Math;
  const names=['沉睡的蜂后','寄不出去的最后一封信','消失的白鹭渡口','迷失的迁徙之路','熔炉的最后一班矿车','森林里失去的声音','暴雪下的旧观测站','没有月亮的夜晚'];
  const relics=['蜂蜡印玺','枫叶邮戳','渡船铜铃','领羊颈环','黄铜车轮','鹊形陶哨','观雪镜片','月相星盘'];
  const history=[
    '旧果园每年留出一垄花，专给越冬的蜂后。','山邮停运那天，画师把回信托给了过桥的孩子。',
    '旧街的钟声曾是水宫放水的信号。','岩拱下的两根木桩，原来是一道只许小羊通过的矮门。',
    '矿工用一车废石的重量把最后一炉铜送上山。','守林人把鸟鸣烧进陶哨，教迷路的人听声回家。',
    '旧驿守望员用温泉的蒸汽替观雪镜除霜。','星盘缺的一半，一直藏在双月湖的倒影里。'
  ];
  const stops=[[0,2,1],[1,4,3,1],[6,7,7,8,6],[9,10,11],[12,13,14],[15,16,17],[18,19,20],[21,23,22]];
  const clues=[
    ['靠近梯田的金蕊，轻步让蜜蜂落在羽毛上。','绕到三株白花的外侧，面向蜂巢扇风。','跟着蜂群回古榕，轻声唤醒树洞里的蜂后。'],
    ['飞信工场的信箱里露出一角褪色的信。','红枫悬桥西端的信索松了。咬住绳扣，带着旧信走过桥面。','老街有两扇窗，信封上盖着半枚红枫印。','收货人回到飞信工场附近的家。把回信留在门边。'],
    ['芦苇里的船搁浅了。潜到船尾找旧水线。','让旧街露出水面，敲响旧街深处的迎客钟。','从迎客钟右侧打开的排水口下水宫，送船到浮闸，满水开门后调回中水。','渔湾的桥修好后，靠近泊位，嘎叫让船靠岸。','在苇荡和渔湾之间可以坐渡船了。'],
    ['在风坡的牧铃下长鸣，召回领头羊。','从羊后面靠近，轻步把三只羊赶过石拱。叫声会把它们推远。','峡谷的铃声传不过山谷，站在高处的风旗旁长鸣。'],
    ['矿筐有轻重之分，天车的配重上有三道刻痕。','把空斗降到井底，等车挂稳再提起来。','在炉边扇风升温，趁火色橙亮拉开出车闸。'],
    ['轻步靠近雾杉门的啄木鸟，等它敲完。','到树冠驿舍的巢边静听另一声回应。','苔衣石祠的千羽回声堂先回响高处的声音，再回响低处的声音。试试长短鸣。'],
    ['在雪窝暖泉装一壶热水。','把热水浇到结冰的滑轨上，再从入口直滑撞开冰封。','唤醒旧驿石磬后，在瞭望镜旁扇去余雪。'],
    ['入夜后轻步靠近蓝铃花。白天可以在长椅上等月亮。','潜到双月湖的倒影下，让三道涟漪依次亮起。','转动星台两侧的镜片，让两束光汇在湖中记下的位置，嘎叫回应。']
  ];
  T.journeys=function({g,l,e,map,send,clock,go,waitNight}){
    const {angle,turn}=T;
    const chapters=names.map((name,i)=>({name,i,step:0,relic:relics[i],history:history[i],end:clues[i].length}));
    const done=i=>chapters[i].step>=chapters[i].end;
    const where=(i,step=chapters[i].step)=>i===1&&(step===0||step===3)?W.towns[1].market:W.ways[stops[i][min(step,stops[i].length-1)]];
    const observations=[
      ['蜂群停在金色花心上。','三株白花都朝着蜂巢。','树洞传出很轻的嗡鸣。'],
      ['信卡在箱口。','信索两端各有一道磨痕。','邮戳只剩半片叶子。','门缝里夹着半封回信。'],
      ['船尾没在水下。','水底传来钟声。','排水口刻着一道不高不低的水线。','桥桩旁挂着船铃。','两处泊位亮起了灯。'],
      ['坡下的铃声拖得很长。','羊群往安静的地方挪。','谷底的风盖过了铃声。'],
      ['天车有三道刻痕，矿筐悬在两侧。','井底传来碰撞声。','炉膛的颜色在变。'],
      ['树干里传来短促的敲击声。','树冠深处有个空巢。','彩窗上有一道长纹，下面是一个小点。'],
      ['泉眼冒着热气。','冰墙上有道顺着滑轨的裂缝。','镜筒蒙了雪。'],
      ['蓝铃花在等月升。','倒影沉到湖底。','两束光还没相遇。']
    ];
    function hint(i,depth=0){
      const n=chapters[i].step;
      if(done(i))return history[i];
      if(!depth)return observations[i][n];
      if(i===4&&!n)return depth===1?'看车轮压下几格，留意车斗有没有向一侧歪。':'左筐取一块轻矿，右筐取一块重矿，再到车头发车。';
      if(i===7&&n===2&&depth===2)return '左镜转到第二格，右镜转到第一格，回星盘嘎一声。';
      if(i===1&&n===2&&depth===2)return '把有红枫印的旧信交给右边的窗口。';
      if(depth===1)return ['看看蜜蜂愿意靠近谁。','找出信封和沿途设施的共同标记。','岸上和水下留下了不同的线索。','从羊群的位置听一听声音。','对照悬斗、轨道和炉火。','长短声可以组成一句话。','温度和惯性都能改变冰面。','白天看不见的东西，会在夜里留下倒影。'][i];
      return clues[i][n];
    }
    const sites=[],points={};
    function spot(id,i,n,x,z,word,range=1.61){
      const base=typeof n==='number'?W.ways[n]:n;
      const q=points[id]={x:base.x+x,z:base.z+z,word,label:word,id:'journey-'+id,journey:id,i,base,range,h:1.08};
      sites.push(q);return q;
    }
    const source=spot('scent',0,0,4,1.8,'闻花香'),hive=spot('hive',0,2,0,2.87,'看蜂巢');
    const flowers=[-1,0,1].map((d,j)=>spot('bloom'+j,0,hive,3.12*sin(d*1.89),3.12*cos(d*1.89),'扇花粉',2.32));
    const queen=spot('queen',0,1,2.28,-2.31,'听蜂鸣');
    const mail=spot('mail',1,W.towns[1].market,-2.47,.12,'取旧信');
    const cord=spot('cord',1,4,-8.04,-5,'牵信索',1.64);
    const boxes=[-1,1].map((d,j)=>spot('window'+j,1,3,4.2*d,-1.72,'对邮戳'));
    const door=spot('reply',1,l.neighbours.routes[1].door,0,0,'送回信');
    const keel=spot('keel',2,6,4,-4.42,'探船尾',2.1),well=spot('well',2,l.stories.basin.jam,0,0,'下水宫');
    const ferries=[keel,spot('jetty',2,8,2.18,-4.37,'等渡船',2.3)];
    const lead=spot('lead',3,9,3.68,1.42,'听牧铃'),arch=spot('arch',3,10,0,1.86,'听羊铃');
    const flag=spot('flag',3,11,3.42,-2.23,'望风旗');
    const ores=[-1,1].map((d,j)=>spot('ore'+j,4,12,2.16*d,2.76,j?'装重矿':'装轻矿'));
    const cart=spot('load',4,12,0,2.76,'发车'),hoist=spot('hoist',4,13,3.09,-1.88,'挂斗');
    const furnace=spot('furnace',4,14,4.67,.61,'鼓风',1.97),brake=spot('brake',4,14,1.85,.61,'开闸');
    const birds=[spot('tap',5,15,3.68,-1.78,'听叩木',3.2),spot('trill',5,16,-4.9,.14,'听长啼',3.3)];
    const echo=spot('echo',5,17,0,-3.11,'听回声',3.12);
    const spa=spot('spa',6,18,0,-5.17,'汲热水',2.36),rail=spot('rail',6,19,0,-1.24,'浇水化冰');
    const seal=spot('seal',6,19,0,-10.5,'看裂纹'),scope=spot('scope',6,20,4.41,-1.71,'扫雪');
    const flower=spot('moon',7,21,3.51,2.81,'等月升'),moon=spot('reflection',7,23,-4.14,-5.59,'看倒影',2.44);
    const mirrors=[-1,1].map((d,j)=>spot('mirror'+j,7,22,d*3.47,-2.42,'转镜片'));
    const star=spot('star',7,22,0,-3.21,'观星',2.1);
    const sheep=[-1,0,1].map((d,i)=>({...pos(arch.x+2.1*d,arch.z+3.51+.79*cos(i*2)),stride:i,yaw:PI,speed:0,safe:false}));
    const state={buds:0,end:0,weight:0,heavy:0,hook:false,melt:false,left:0,right:0,};
    const v={chapters,sites,points,flowers,sheep,state,done,hint,where,heat:0,cart:0,answer:0,heard:0,listen:0,
      level:0,calling:0,boat:0,run:0,night:()=>l.clock>=335||l.clock<45};
    const near=(q,r=q.range)=>dist(g,q)<=r,ground=()=>!e.flight&&!l.ride&&e.roof.y===null;
    const cue=str=>send('field',str,2.84),sound=id=>send('sound',id),burst=(q,c='gold')=>send('burst',q,c,9);
    const save=()=>send('save');
    function advance(i,p){
      if(done(i))return;
      const c=chapters[i];c.step++;
      const end=done(i);
      burst(p,end?'pink':'gold');sound(end?'chime':'pick');
      if(end){
        send('reward','ruin',4,{zone:i,at:p,priority:6});
        l.social.help(l.neighbours.routes[i].pair[1],'journey');
        cue(c.name+' · 找回'+c.relic);
      }else cue(where(i).label+' · '+hint(i));
      save();
    }
    const step=i=>chapters[i].step;
    const active=p=>{
      switch(p.journey){
        case 'scent':return !step(0);
        case 'hive':case 'bloom0':case 'bloom1':case 'bloom2':return step(0)===1;
        case 'queen':return step(0)===2;
        case 'cord':return step(1)===1;
        case 'mail':return !step(1);
        case 'window0':case 'window1':return step(1)===2;
        case 'reply':return step(1)===3;
        case 'keel':return !step(2)||step(2)>=4;
        case 'well':return step(2)>=2;
        case 'jetty':return step(2)>=3;
        case 'lead':return !step(3);
        case 'arch':return step(3)===1;
        case 'flag':return step(3)===2;
        case 'ore0':case 'ore1':case 'load':return !step(4);
        case 'hoist':return step(4)===1;
        case 'furnace':return true;
        case 'brake':return step(4)===2;
        case 'tap':return !step(5);
        case 'trill':return step(5)===1;
        case 'echo':return true;
        case 'spa':return !step(6);
        case 'rail':return step(6)===1&&!state.melt;
        case 'seal':return step(6)===1;
        case 'scope':return step(6)===2;
        case 'moon':return !step(7);
        case 'reflection':return step(7)===1;
        case 'mirror0':case 'mirror1':case 'star':return step(7)===2;
      }
    };
    function actions(list){
      if(!ground()||g.holding||g.minnow||l.home.held||v.voyage)return;
      keel.word=!step(2)?'探船尾':'去渔湾';
      ferries[1].word=step(2)===3?'听水声':'去苇荡';
      flower.word=v.night()?'听花开':'等月升';hoist.word=state.hook?'提斗':'挂斗';
      cart.word=state.weight>3?'卸矿':'发车';
      furnace.word=step(4)===2?'鼓风':'拨炉灰';
      for(const p of sites)if(abs(g.x-p.x)<10&&abs(g.z-p.z)<10&&active(p))list.push(p);
    }

    function canFan(){
      return ground()&&(step(0)===1&&near(hive,6)||step(4)===2&&near(furnace,2.14)||step(6)===2&&near(scope,2.26));
    }
    function fan(){
      if(!ground())return false;
      if(step(0)===1&&near(hive,6)){
        let hit=false;
        for(let j=0;j<3;j++){
          const q=flowers[j];
          if(state.buds&(1<<j)||!near(q,2.47)||dist(g,hive)<dist(q,hive)+.22)continue;
          if(cos(g.yaw-angle(g,q))<.51||cos(g.yaw-angle(q,hive))<.63)continue;
          state.buds|=1<<j;hit=true;burst(q,'gold');sound('petal'+j);
        }
        if(state.buds===7)advance(0,hive);
        else if(!hit)cue('花粉往另一边飘走了。');
        else save();
      }else if(step(4)===2&&near(furnace,2.14)){
        v.heat=min(1.33,v.heat+.385);sound('wings');burst(furnace,v.heat>1?'flour':'gold');
        if(v.heat>1)cue('炉火发白了，等一等。');
      }else if(step(6)===2&&near(scope,2.26)){
        if(!l.stories.snow.visited)cue('雪后面传来空响，先找出驿站的石磬。');
        else{burst(scope,'flour');advance(6,scope);}
      }else return false;
      l.flap=1.07;return true;
    }
    function call(long){
      if(!ground())return;
      if(step(0)===2&&near(queen,2.86)&&!long){
        if(g.quiet)advance(0,queen);else cue('蜂群受惊了。');
      }
      if(step(2)===3&&near(ferries[1],3.14)){
        if(!l.legacy.bridge)cue('两岸的栈桥还没连上。');
        else{l.legacy.restored=true;l.legacy.refresh();advance(2,ferries[1]);}
      }
      if(step(3)===0&&near(lead,3.6)&&long)advance(3,lead);
      if(step(3)===1&&near(arch,13))v.calling=.7;
      if(step(3)===2&&near(flag,3)&&long)advance(3,flag);
      if(step(5)!==2&&near(echo,4.4)){
        v.heard=long?2.4:1.2;sound('echo');burst(echo,'leaf');
      }
      if(step(5)===2&&near(echo,3.45)){
        if(!long&&v.answer>0){v.answer=0;advance(5,echo);}
        else if(long){v.answer=4.5;sound('echo');burst(echo,'leaf');}
        else{sound('knock');cue('只听到一声短响，长纹没有亮。');}
      }
      if(step(7)===2&&near(star,2.64)){
        if(state.left===2&&state.right===1){e.resonance=3;advance(7,star);}
        else cue('镜片上的月光还没有在星盘中心相遇。');
      }
    }
    function use(p){
      if(!active(p)||!ground()||!near(p,p.range+.18))return;
      g.peck=.36;
      switch(p.journey){
        case 'furnace':
          if(step(4)===2){fan();return;}
          v.embers=2.8;l.flap=.83;sound('rustle');burst(furnace,'flour');
          if(!done(4))cue('炉底还温着，轨道的另一头却没有矿车。');
          return;
        case 'bloom0':case 'bloom1':case 'bloom2':case 'scope':fan();return;
        case 'cord':state.end=1;sound('pick');cue('沿桥走到东端，别让信索掉下去。');save();return;
        case 'mail':advance(1,p);return;
        case 'window0':case 'window1':
          if(p===boxes[1])advance(1,p);else{sound('rustle');cue('窗上是银杏，和信封对不上。');}return;
        case 'reply':
          l.social.help(l.neighbours.routes[1].pair[1],'lastLetter');advance(1,p);return;
        case 'keel':
          if(!step(2)){if(!l.dive)l.ability();return;}
          break;
        case 'jetty':if(step(2)===3){cue(hint(2));return;}break;
        case 'well':
          e.cave.enterCanal(p);return;
        case 'ore0':case 'ore1':
          if(state.weight>=4){cue('车斗满了，去车头卸矿。');return;}
          state.weight+=p===ores[0]?1:2;if(p===ores[1])state.heavy++;
          sound('clatter');burst(p,'flour');save();return;
        case 'load':
          if(state.weight===3&&state.heavy===1){advance(4,p);return;}
          v.tilt=state.weight-3;v.jam=1.67;
          sound(state.weight>3?'rustle':state.weight===3?'knock':'clatter');
          state.weight=state.heavy=0;save();return;
        case 'hoist':
          if(!state.hook){
            if(!e.outing.caught||e.outing.hoist<2.8){cue('吊钩还在车轴上方摆动。');return;}
            state.hook=true;sound('knock');save();return;
          }
          advance(4,p);return;
        case 'brake':
          if(v.heat<.5||v.heat>1){cue(v.heat<.5?'闸爪冻住了。':'炉火发白，铁片弯了。');return;}
          v.cart=3.2;advance(4,p);return;
        case 'spa':if(map.wet(g.x,g.z))advance(6,p);else cue('站进温泉里才能装水。');return;
        case 'rail':state.melt=true;burst(rail,'blue');sound('splash');save();return;
        case 'seal':cue('从滑轨起点直滑过来，撞碎裂纹。');return;
        case 'moon':if(!v.night()){waitNight();sound('rustle');return;}cue('轻步站在花旁，等夜蝶靠拢。');return;
        case 'reflection':if(!l.dive)l.ability();return;
        case 'mirror0':case 'mirror1':{
          const k=p===mirrors[0]?'left':'right';state[k]=(state[k]+1)%3;
          sound('petal'+state[k]);burst(p,'blue');save();return;
        }
        case 'echo':sound('echo');v.heard=2.2;break;
        default:cue(hint(p.i));return;
      }
      if(ferries.includes(p)){
        // Embark on the short local leg first. Only cross the long stretch
        // after the boat leaves the slip, keeping both landings on the water.
        v.voyage={from:p,to:ferries[Number(p===keel)],age:0};
        g.route=[];g.speed=0;l.dive=0;sound('paddle');
      }
    }
    function sail(dt){
      const trip=v.voyage;if(!trip)return;
      trip.age+=dt;
      const out=trip.age<1.44,p=out?trip.from:trip.to,z=out?trip.age:2.88-trip.age;
      if(!out&&!trip.arrival){
        trip.arrival=true;
        if(!done(2))advance(2,p);
        else sound('paddle');
      }
      Object.assign(g,{x:p.x+.37,z:p.z-max(0,z)*.66,yaw:out?PI:0,speed:0,route:[]});
      if(trip.age>=2.88){v.voyage=null;burst(p,'blue');save();}
    }
    function herd(dt){
      for(const [i,a] of sheep.entries()){
        const r=dist(g,a),dx=a.x-arch.x,dz=a.z-arch.z;
        const scare=v.calling>0&&r<5.4;
        const pressure=scare?4.41:r<3.16?min(3.35,(3.16-r)*(g.quiet?1.16:1.74)):0;
        const push=angle(g,a);
        let x=pressure*sin(push)-dx*(pressure?.29:.56),z=pressure*cos(push);
        // Once a ewe crosses the narrow throat she follows the lead bell.
        if(a.safe){
          const target=(i-1)*1.58+.23*sin(clock()*.73+i);
          x=clamp(target-dx,-.86,.86);z=clamp(-4.24-.63*cos(i*2)-dz,-1,1);
        }
        else if(abs(dx)>2.6||dz>6.43||dz<0&&abs(dx)>1.97)z+=clamp(3.4-dz,-2,2);
        const speed=hypot(x,z);
        if(speed>.1){
          const u=a.x+x*dt,w=a.z+z*dt;
          if(!map.blocked(u,w,true)){
            a.x=u;a.z=w;a.stride+=speed*dt*5.3;
            a.yaw=turn(a.yaw,Math.atan2(x,z),1-Math.exp(-dt*9));
          }
        }
        a.speed+=((speed>.1?speed:0)-a.speed)*min(1,dt*10);
        if(!a.safe&&dz<-.92&&abs(dx)<2.4){a.safe=true;burst(a,'leaf');sound('baa');save();}
      }
      if(step(3)===1&&sheep.every(a=>a.safe))advance(3,arch);
    }

    // Only an explicit chapter trip includes the last few metres on foot.
    // Manual steering cancels it, and reaching the object never solves a puzzle.
    function travel(i){
      const p=where(i);
      if(!e.jump(p))e.aim(p);
      if(!done(i))v.visit=i;
    }
    let noticed=null,cool=0;
    function observe(dt){
      cool=max(0,cool-dt);
      if(v.visit!=null&&!g.route.length&&!e.flight&&(e.roof.y===null||e.roof.on)){
        const i=v.visit;v.visit=null;
        if(near(where(i),14)&&ground()){
          const q=sites.find(q=>q.i===i&&active(q)&&near(q,14));
          if(q&&!near(q,q.range*.8)){
            const a=angle(q,g),r=q.range*.53;
            for(const da of [0,1,-1,PI]){
              const to=pos(q.x+r*sin(a+da),q.z+r*cos(a+da));
              if(!map.blocked(to.x,to.z)){go(to,false);break;}
            }
          }
        }
      }
      if(!ground()||g.holding||g.minnow){v.focus=null;return;}
      const p=sites.find(q=>abs(g.x-q.x)<12&&abs(g.z-q.z)<12&&active(q)&&near(q,12)&&
        (!done(q.i)||q===echo||q===furnace));
      v.focus=p;
      if(!p){noticed=null;return;}
      if(p===noticed||cool>0)return;
      noticed=p;cool=6;
      if(p===echo){v.heard=1.7;sound('echo');}
      else if(p===furnace){v.embers=1.86;sound('rustle');}
      else if(p.i===3)sound('baa');
      else if(p.i===4)sound('knock');
      else send('voice',['oriole','swallow','egret','finch','pecker',p===birds[0]?'pecker':'oriole','snowowl','owl'][p.i],.57,p);
      if(!near(p,2.65))send('burst',p,['leaf','leaf','blue','leaf','flour','leaf','flour','pink'][p.i],5);
    }
    function tick(dt){
      v.embers=max(0,(v.embers||0)-dt);observe(dt);
      for(const k of ['heat','cart','answer','heard','calling'])v[k]=max(0,v[k]-dt*(k==='heat'?.071:1));
      if(v.jam)v.jam=max(0,v.jam-dt);
      const water=e.cave.states[0];
      const level=step(2)>=2?(step(2)>=3?.8:water.drain?[0,.8,1.26][water.level]:0):0;
      v.level+=clamp(level-v.level,-dt*.35,dt*.35);
      if(v.voyage){sail(dt);return;}
      if(!ground()){state.end=0;v.crossed=false;v.listen=v.run=0;return;}
      if(step(1)===1&&state.end){
        const x=g.x-cord.x;
        if(abs(g.z-cord.z)>1.36||x< -1.94||x>18){state.end=0;v.crossed=false;}
        else if(x>15.4&&v.crossed){advance(1,g);state.end=0;}
        else if(x>4&&x<12)v.crossed=true;
      }
      if(step(2)===1&&l.stories.basin.visited&&near(W.ways[7],26))advance(2,g);
      if(step(2)===2&&water.open&&water.level===1&&near(well,8))advance(2,g);
      if(step(3)>=1&&near(arch,16))herd(dt);
      if(step(4)===1&&!state.hook&&e.outing.caught&&e.outing.hoist>2.8){
        state.hook=true;burst(hoist);cue('抓住了！去井口另一侧提斗。');save();
      }
      if(step(6)===1&&state.melt){
        const slip=e.outing.slip;
        if(abs(g.x-rail.x)<2.31&&g.z<rail.z+.6&&g.z>seal.z-1&&slip.z<-.42)v.run+=dt;
        else v.run=0;
        if(v.run>.69&&near(seal,1.73)&&slip.z<-.68){
          burst(g,'flour');sound('clatter');advance(6,seal);
        }
      }
      const hush=g.quiet&&g.speed<.24&&g.honk<.04;
      const bird=birds[step(5)];
      let listen=null;
      if(!step(0)&&near(source,2.3)&&hush)listen=source;
      if(!step(2)&&near(keel,2.4)&&l.dive)listen=keel;
      if(bird&&near(bird,3.31)&&hush)listen=bird;
      if(!step(7)&&near(flower,2.44)&&hush&&v.night())listen=flower;
      if(step(7)===1&&near(moon,2.63)&&l.dive)listen=moon;
      if(listen!==v.listening){v.listen=0;v.listening=listen;}
      if(listen){
        const old=v.listen;v.listen+=dt;
        if(old<.22&&v.listen>=.22){
          if(listen===bird)send('voice',step(5)?'oriole':'pecker',.8,bird);
          else sound(l.dive?'bubble':'rustle');
        }
        if(v.listen>=(listen===bird?1.7:1.14)){
          if(listen===source)l.body.pollen=1;
          if(listen===moon)e.resonance=2;
          advance(listen.i,listen);v.listen=0;
        }
      }
      if(v.listen&&!listen)v.listen=0;
      if(v.prompt&&near(v.prompt,4.6)&&!done(v.prompt.i)&&!g.speed){
        const before=v.linger||0;
        v.linger=before+dt;
        if(before<6&&v.linger>=6&&where(v.prompt.i)===v.prompt.base)cue(hint(v.prompt.i));
      }
      if(!v.prompt||!active(v.prompt)||!near(v.prompt,11)){
        v.prompt=sites.find(p=>active(p)&&near(p,4.6));
        v.linger=0;
      }
    }
    function snapshot(){
      return {steps:chapters.map(c=>c.step),...state,heat:v.heat,answer:v.answer,listening:v.listening?.journey,listen:v.listen,flock:sheep.map(a=>[a.x,a.z,a.safe])};
    }
    function restore(data){
      if(!data)return;
      for(const c of chapters)c.step=clamp(data.steps?.[c.i]|0,0,c.end);
      for(const key of ['weight','heavy','buds','end','left','right'])state[key]=clamp(data[key]|0,key==='end'?-1:0,
        {weight:5,heavy:2,buds:7,end:1,left:2,right:2}[key]);
      v.crossed=state.end&&g.x>cord.x+4&&near(W.ways[4],13);state.hook=data.hook===true;state.melt=data.melt===true;
      v.heat=Number.isFinite(data.heat)?clamp(data.heat,0,1.33):0;
      v.answer=Number.isFinite(data.answer)?clamp(data.answer,0,4.5):0;
      v.listening=sites.find(p=>p.journey===data.listening&&active(p));
      v.listen=v.listening&&Number.isFinite(data.listen)?clamp(data.listen,0,1.7):0;
      v.level=step(2)>=3?.8:0;
      sheep.forEach((a,i)=>{
        const q=data.flock?.[i];
        if(Array.isArray(q)&&Number.isFinite(q[0]+q[1])&&hypot(q[0]-arch.x,q[1]-arch.z)<15)
          Object.assign(a,{x:q[0],z:q[1],safe:q[2]===true});
      });
    }
    return Object.assign(v,{travel,actions,use,call,fan,canFan,active,tick,save:snapshot,restore});
  };
})(globalThis.Trail);
