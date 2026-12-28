// A place keeps its residents and completed changes even after the terrain
// streams out. Only a nearby place runs steering, timers and interactions.
(function(T){
  'use strict';
  const W=T.wild,{clamp,dist,pos}=T,{sin,cos,PI,hypot,abs,min,max}=Math;
  const stories=[
    [['Gardener','养蜂人阿梨'],['Kid','果农小柚'],'送粉开花','护住蜂蜜','蜜蜂',
      '沾上黄花粉，再走过两丛白花','靠近扑向蜂箱的鸟，嘎叫赶走它们'],
    [['Post','邮差秋枝'],['Traveler','画师一叶'],'分送枫信','追风纸飞机','枫鸟',
      '从分信桌叼信，投进同色邮箱','截住盘旋的纸飞机，再交给画师'],
    [['Fisher','摆渡人芦生'],['Gran','织网人阿苇'],'小鸭归队','水下解网','小鸭',
      '靠近两只小鸭嘎叫，带它们游回南岸草巢','游到冒泡的渔网旁潜水，让鱼儿游出去'],
    [['Shepherd','牧人晚灯'],['Kid','驯犬师阿杏'],'赶羊归栏','牧犬接力','牧犬',
      '从羊身后逼近，赶进北边木栏，嘎叫可催赶','和牧犬赛跑，依次穿过亮旗，先到终点'],
    [['Ranger','矿工岩叔'],['Shepherd','修轨师砾子'],'折光开矿','矿车换轨','岩蜥',
      '转动两块棱镜，把光送到琥珀矿柱','在扳手旁切轨，让两车矿石驶向同色矿筐'],
    [['Ranger','守林人雾松'],['Gran','采菇婆婆松香'],'松鼠密道','树桩躲猫猫','松鼠',
      '用轻步跟上松鼠，别追太紧，找到松果窖','留意树桩后晃动的尾巴，找出松鼠两次'],
    [['Traveler','滑冰教练阿凌'],['Baker','炭火师绒绒'],'破冰滑行','雪人缺顶','雪兔',
      '助跑滑上冰面，撞碎三座蓝色冰堆','滚动小雪球，滚大后推到围巾雪人身旁'],
    [['Gardener','花艺师蓝铃'],['Post','提灯人星野'],'听花回奏','萤火归灯','月光蝶',
      '看花朵亮起的顺序，按顺序走上花盘。嘎叫重听','在萤火丛静候，然后轻步带萤火回灯笼']
  ];
  for(const p of W.havens)p.story=stories[p.i];
  const world=(p,x,z)=>pos(p.x+x,p.z+z);
  function steer(a,b,speed,dt){
    const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);
    const step=min(d,dt*speed);
    if(step>.00001){
      a.x+=dx/d*step;a.z+=dz/d*step;
      a.yaw=T.turn(a.yaw||0,Math.atan2(dx,dz),1-Math.exp(-dt*11));
      a.stride=(a.stride||0)+step*4.8;
    }
    a.speed=step/dt;
    return d-step;
  }
  function create(p){
    const i=p.i,point=(x,z)=>world(p,x,z);
    const people=p.story.slice(0,2).map(([key,name],j)=>({
      ...point(j?5.6:-5.4,j?-3.8:-5.3),key,name,shift:j,yaw:j?-1:1,stride:0,speed:0,react:0,
      local:true,id:p.id+'-host'+j,range:1.89,h:1.73,word:'带路',label:W.regions[i].title
    }));
    const s={p,i,point,people,stage:0,age:0,t:0,mark:null,hintAt:0,cheer:0,met:false,
      count:0,bits:0,wait:0,held:-1,targets:[],props:[],animals:[],focus:null};
    const kind=['Bee','Bird',null,null,'Lizard',null,'Rabbit','Butterfly'][i];
    if(kind){
      const home=i===6?point(5.97,-2.21):point(p.lodge[0]>0?-5.37:5.32,-7.12);
      s.visitor={...home,key:kind,home,speed:0,stride:0,yaw:0,phase:i,fright:0,altitude:0};
    }
    function anchor(x,z,word='',id=0,range=1.34){
      const o={...point(x,z),id:p.id+'-'+id,local:true,label:word,word,range,h:.83,slot:id};
      s.props.push(o);return o;
    }
    function animal(x,z,key,yaw=0){
      const a={...point(x,z),key,stride:0,speed:0,yaw,home:point(x,z)};
      s.animals.push(a);return a;
    }
    switch(i){
      case 0:
        anchor(-3,-1.4);anchor(.26,-5.4);anchor(3.67,-2.16);anchor(-2.49,-6.37);
        animal(4,-7,'Bird');s.raid=0;break;
      case 1:
        anchor(-.42,-3.12,'叼信',0,1.64);anchor(-4.36,-1.94,'投递',1,1.57);anchor(4.24,-4.1,'投递',2,1.57);
        s.paper=point(0,-5);break;
      case 2:
        anchor(.16,-.93);anchor(-2.73,-4.9);anchor(2.83,-3.46);
        animal(-3,-5.8,'Duck');animal(3.42,-4.6,'Duck');break;
      case 3:
        anchor(.05,-7.8);
        for(const [x,z] of [[-4.41,-2.16],[-2.5,-6.27],[3.22,-5.8],[4.43,-.9]])anchor(x,z);
        animal(-1.47,-2.97,'Sheep');animal(1.63,-3.31,'Sheep');animal(4.9,-1.12,'Dog');break;
      case 4:
        anchor(-2.4,-2.9,'转镜',0,1.64);anchor(2.35,-2.9,'转镜',1,1.64);
        anchor(2.35,-6.65);anchor(-.05,-1.24,'换轨',3,2.36);
        s.turns=[0,3];s.rail=0;s.wagon=point(0,-6.8);break;
      case 5:
        for(const [x,z] of [[-2,-2.9],[-3.6,-5.62],[.8,-6.36],[3.65,-3.12]])anchor(x,z);
        for(let j=0;j<3;j++)anchor(-3.33+j*3.33,-3.96,'找找',4+j,1.55);
        animal(-2,-2.9,'Squirrel');s.trail=0;s.shy=0;break;
      case 6:
        for(const [x,z] of [[-2.84,-3.7],[2.52,-5.77],[3.65,-1.72],[2.41,-6.73]])anchor(x,z);
        s.snow={...point(-2.86,-1.43),vx:0,vz:0,r:.26,spin:0};s.glide={x:0,z:0};break;
      case 7:
        for(const [x,z] of [[-3.55,-3.42],[0,-5.48],[3.55,-3.42],[-3.54,-1.2],[3.61,-5.7]])anchor(x,z);
        s.notes=[1,0,2,1];s.playhead=-1;s.tile=-1;s.glow=0;break;
    }
    return s;
  }
  T.districts=function(g,l,e,send,go){
    const all=W.havens.map(create);
    const d={all,active:null,buddy:-1,view:null,friend:null,traces:new Map()};
    const traceKinds=['Bee','Bird','Egret','Sheep','Lizard','Squirrel','Rabbit','Butterfly'];
    let tracesAt=-1;
    function traces(dt){
      if(e.age>=tracesAt){
        tracesAt=e.age+.46;
        for(const [id,a] of d.traces)if(dist(g,a.home)>47)d.traces.delete(id);
        for(const p of e.near)if(W.traces.includes(p.kind)&&dist(g,p)<37&&!d.traces.has(p.id)){
          d.traces.set(p.id,{x:p.x,z:p.z,home:p,key:traceKinds[p.i],phase:p.x,
            fright:0,altitude:0,yaw:0,speed:0,stride:0});
        }
      }
      for(const a of d.traces.values())visitor(a,dt);
    }
    // Each game owns its walkers. Distant streets keep their last state.
    const streets=W.towns.map(b=>{
      const neighbours=[],fauna=[];
      const cargo=['Honey','PropLetter','Basket','Bell','Lantern','Mushroom','Cup','Posy'];
      const safe=(u,v)=>{
        for(let j=0;j<=12;j++){
          const x=u.x+(v.x-u.x)*j/12,z=u.z+(v.z-u.z)*j/12;
          if(W.solid(x,z,.36)||T.wet(x,z)||W.refuge(x,z,1))return false;
        }
        return true;
      };
      for(const [k,route] of b.routes.entries()){
        const [a,h,c]=route;
        if(!safe(a,h))continue;
        const path=safe(h,c)?route:[a,h];
        const key=b.cast[k%b.cast.length],shift=k%2;
        const walker={...path[shift],key,shift,yaw:b.houses[k].yaw,react:0,speed:0,stride:0,
          cargo:cargo[b.i],path,k:shift,wait:k%4,phase:2.37*k};
        neighbours.push(walker);
        if(k%2===0){
          const animal={...h,key:b.animal,home:h,yaw:walker.yaw,speed:0,stride:0,phase:k,fright:0,keeper:neighbours.length-1};
          fauna.push(animal);walker.pet=animal;
        }
      }
      return {b,neighbours,fauna};
    });
    function blendPose(n,dt){
      const k=1-Math.exp(-dt*13);
      n.walkMix=(n.walkMix||0)+(min(1,n.speed)-(n.walkMix||0))*k;
      n.workMix=(n.workMix||0)+(+n.work-(n.workMix||0))*k;
      n.waveMix=(n.waveMix||0)+(+n.wave-(n.waveMix||0))*k;
    }
    function visitor(a,dt){
      const r=dist(a,g),t=e.age+a.phase;
      const insect=a.key==='Butterfly'||a.key==='Bee',bird=a.key==='Bird'||a.key==='Egret';
      const active=a.key==='Butterfly'?l.period==='夜晚'||l.period==='黄昏':l.period!=='夜晚';
      if(!e.flight&&r<3.6&&(g.honk>.28||g.rush||a.fright>1.38)){
        a.threat=e.age+(bird?16:8);a.away=T.angle(g,a);
      }
      a.fright=max(0,a.fright-dt);
      if(a.threat<e.age)a.threat=0;
      if(a.threat&&dist(g,a.home)<3.6)a.threat=max(a.threat,e.age+3);
      const retreat=a.threat>e.age,rest=!active||l.rain>.44;
      let dest=pos(a.home.x+sin(.76*t)*1.13,a.home.z+.68*cos(.85*t));
      if(retreat)dest=pos(a.home.x+3.73*sin(a.away),a.home.z+3.73*cos(a.away));
      else if(rest||a.key==='Lizard'&&sin(t*.64)<.51)dest=a.home;
      else if(bird&&l.eco.get('grain')&&dist(a,l.eco.get('grain'))<6)dest=l.eco.get('grain');
      if(!insect&&!bird&&W.solid(dest.x,dest.z,.22))dest=a.home;
      steer(a,dest,retreat?3.87:insect?1.64:1.22,dt);
      const high=a.key==='Egret'&&!retreat?0:bird||insect?retreat&&a.speed>.2?2.13:rest||retreat?.13:1.03+.16*sin(3*t):0;
      a.altitude+=(high-a.altitude)*min(1,dt*4.41);
    }
    function streetsTick(dt){
      const b=W.inTown(g.x,g.z,37);
      const hub=d.street=b?streets[b.i]:null;
      if(!hub)return;
      l.neighbours?.district(hub,dt);
      for(const n of hub.neighbours){
        const r=dist(g,n);
        if(r>43&&!n.delivery)continue;
        if(g.honk>.34&&r<6&&!e.flight)n.react=1.37;
        n.react=max(0,n.react-dt);n.wait=max(0,n.wait-dt);
        const patrol=n.key==='Ranger'||n.key==='Shepherd',rain=l.rain>.48;
        const outside=patrol||n.key==='Fisher'&&l.period==='清晨';
        const period=l.social?.phase(),early=period===0&&['Kid','Traveler','Gran'].includes(n.key);
        const lunch=period===2&&['Baker','Post','Farmer','Kid'].includes(n.key);
        const close=period===4&&['Gardener','Farmer','Baker','Gran'].includes(n.key);
        const rest=(l.period==='夜晚'&&b.i!==7&&!patrol)||early||close;
        const wary=n.grudge>e.age||n.memory?.bad>n.memory?.good+1;
        const shelter=!outside&&(rain||n.wetUntil>e.age||wary&&r<5);
        const disturb=hub.fauna.find(a=>a.fright>.24&&dist(a,n)<8);
        if(disturb&&patrol){n.help=disturb;n.until=e.age+6;}
        // Go back along the checked lane to the last place they met.
        // A keeper never walks through a house to reach a fleeing animal.
        const pet=n.pet,lost=pet?.lostUntil>e.age&&!(pet.calm>e.age);
        if(lost&&!shelter&&!rest){
          n.activity='找回走散的动物';n.wait=0;
          n.lane=null;n.bundle=null;
          n.work=false;n.wave=false;
          if(steer(n,n.path[1],1.76,dt)<.15){
            n.k=1;n.wave=true;n.speed=0;n.yaw=T.turn(n.yaw,T.angle(n,pet),min(1,dt*5));
            if(dist(pet,n)<1.54&&pet.fright<.1){
              pet.calm=e.age+7;pet.lostUntil=0;n.wait=2.7;
              if(pet.led>e.age){l.social?.help(n,'reunion');send('burst',pet,'pink',6);}
            }
          }
          continue;
        }
        if(l.neighbours?.worker(n,dt,steer))continue;
        n.wave=n.react>.3||!shelter&&r<(n.memory?.good>n.memory?.bad?4.5:2.8)&&!e.flight&&!wary;
        n.activity=rest?'回家':shelter?(wary?'避开大鹅':'避雨'):n.until>e.age?'安抚':lunch?(n.key==='Baker'?'送午饭':'歇脚'):patrol?'巡逻':n.key==='Post'?'投递':'赶集';
        n.work=!n.wave&&n.wait>.1;
        const garden=l.eco?.yards[b.i]?.find(p=>dist(p,n)<2.41);
        if(garden&&!n.wave&&n.wait>0&&!rest&&['Farmer','Gardener','Ranger','Gran'].includes(n.key)){
          n.yaw=T.turn(n.yaw,T.angle(n,garden),min(1,dt*4));
          if(garden.damage>.1){n.activity='扶苗';garden.damage=max(0,garden.damage-dt*.76);}
          else if(garden.water<.63){n.activity='浇水';garden.water=min(1,garden.water+dt*.65);}
          else if(garden.fruit>.9&&n.key==='Gran'){
            n.activity='收籽';garden.fruit=garden.pollen=0;l.eco.sow(n);
          }
        }
        if(n.wave||n.wait>0){
          n.speed=0;
          if(n.wave)n.yaw=T.turn(n.yaw,T.angle(n,g),min(1,dt*6));
        }else{
          const home=rest||shelter;
          if(n.until>e.age&&dist(n,n.help)<4){
            n.wave=true;n.speed=0;n.help.calm=e.age+4;
            n.yaw=T.turn(n.yaw,T.angle(n,n.help),min(1,dt*6));continue;
          }
          if(home&&n.k===0){n.wait=1.1;n.speed=0;continue;}
          if(!home&&n.k===n.path.length-1)n.reverse=true;
          if(!n.k)n.reverse=false;
          const next=home||n.reverse?max(0,n.k-1):n.k+1;
          if(steer(n,n.path[next],(shelter?1.96:n.key==='Gran'?.78:n.key==='Kid'?1.69:n.key==='Post'?1.48:1.05)+.13*cos(n.phase),dt)<.06){
            n.k=next;n.wait=lunch&&next===1?6:next===0?4.4:1.17;
          }
        }
      }
      for(const n of hub.neighbours)if(dist(g,n)<=43)blendPose(n,dt);
      for(const a of hub.fauna){
        const r=dist(g,a);
        if(r>36)continue;
        if(!e.flight&&r<4.3&&(g.honk>.29||g.speed>5&&!g.quiet))a.fright=1.42;
        if(a.fright>1.25){a.memory=e.age+8+a.phase%6;a.bearing=T.angle(g,a);}
        if(a.fright>1.25&&['Sheep','Dog','Rabbit','Squirrel'].includes(a.key)){
          a.lostUntil=e.age+18;a.calm=0;a.led=0;
        }
        a.fright=max(0,a.fright-dt*(a.calm>e.age?2:1));
        const v=e.age*.61+a.phase,away=T.angle(g,a),k=a.fright*.93;
        const shy=a.memory>e.age&&!(a.calm>e.age);
        const insect=a.key==='Butterfly'||a.key==='Bee',den=a.key==='Rabbit'||a.key==='Squirrel';
        const rest=insect&&(l.rain>.33||(a.key==='Butterfly'?!['夜晚','黄昏'].includes(l.period):l.period==='夜晚'))||den&&l.rain>.53||a.key==='Lizard'&&l.weather!=='晴';
        let next=pos(a.home.x+sin(v)*1.31+k*sin(away),a.home.z+.83*cos(v*1.42)+k*cos(away));
        const owner=hub.neighbours[a.keeper];
        const coax=a.lostUntil>e.age&&!a.fright&&r<3.8&&g.quiet&&!e.flight&&!rest;
        if(coax)a.led=e.age+2.2;
        if(coax&&dist(g,owner)>1.6)next=pos(g.x+.78*sin(away),g.z+.78*cos(away));
        else if(a.lostUntil>e.age&&!a.fright&&(!shy||a.led>e.age))next=a.home;
        else if(shy)next=pos(a.home.x+2.64*sin(a.bearing),a.home.z+2.64*cos(a.bearing));
        else if(rest&&owner)next=owner.path[0];
        else if(a.bed&&insect&&a.bed.open>.62){
          next=pos(a.bed.x+.28*sin(v),a.bed.z+.23*cos(v));
          if(dist(a,a.bed)<.63)a.bed.pollen=min(1,a.bed.pollen+dt*.19);
        }
        else if(a.key==='Bird'&&l.eco?.get('grain')&&dist(a,l.eco.get('grain'))<7)next=l.eco.get('grain');
        else if(a.key==='Egret'&&g.minnow&&r<5)next=pos(g.x+1.44*sin(away),g.z+1.44*cos(away));
        else if(a.key==='Sheep'&&owner&&(l.rain>.42||l.period==='夜晚'))next=owner.path[0];
        else if(den&&a.bed?.fruit>.76){
          next=a.bed;
          if(dist(a,next)<.52){a.bed.fruit=a.bed.pollen=0;l.eco.sow(a);}
        }
        else if(a.key==='Dog'&&owner&&dist(a,owner)>1.43)next=owner;
        else if(a.key==='Lizard'&&sin(v*.74)<.68)next=a.home;
        else if(insect&&owner&&sin(v*.46)>0)next=owner.path[1];
        else if(den&&sin(v)>.6)next=a.home;
        a.resting=rest||shy;
        if(insect||a.key==='Bird'||a.key==='Egret'){
          const height=shy&&a.speed>.2?1.95:a.resting?.14:a.key==='Egret'?0:a.bed?.open>.5&&insect?.56:1.08+.21*sin(e.age*2+a.phase);
          a.altitude=(a.altitude||0)+(height-(a.altitude||0))*min(1,dt*5);
        }
        if(W.solid(next.x,next.z,.31)||T.wet(next.x,next.z))next=a.home;
        steer(a,next,a.fright?2.86:1.04,dt);
      }
    }
    const sound=key=>send('sound',key);
    function feedback(p,c='gold',key='pick'){
      send('burst',p,c,9);sound(key);
    }
    function say(s,text,force=false){
      if(!force&&s.t<s.hintAt)return;
      s.hintAt=s.t+3;send('field',text,3.35);
    }
    function explain(s){
      const n=s.people[min(1,s.stage)];
      return s.stage===2?s.p.label+' · '+s.p.story[4]+'愿意同行':n.name+' · '+s.p.story[5+s.stage];
    }
    function reset(s){
      s.count=s.bits=s.t=s.hintAt=s.wait=0;s.held=-1;s.focus=s.mark=null;s.targets=[];
      s.race=0;s.raid=0;s.tile=-1;s.playhead=-1;s.glow=0;s.ready=false;
    }
    function finish(s){
      if(s.stage>=2)return;
      const title=s.p.story[2+s.stage];
      s.stage++;reset(s);s.cheer=1.6;s.next=2.55;
      l.social?.help(s.people[s.stage-1],'village');
      e.wind=max(e.wind,38);e.pin=null;
      const party=s.stage===2&&all.every(q=>q.stage===2);
      send('reward',s.stage===1?'village':'partner',s.stage===1?3:party?5:4,
        {zone:s.i,at:g,full:party,priority:6});
      send('burst',s.people[s.stage-1],'leaf',10);
      if(s.stage===1){
        if(s.i===3)for(const a of s.animals.slice(0,2))a.speed=0;
        e.lit.add(s.p.id);
        say(s,title+' · 可从地图回访',true);
      }else{
        d.buddy=s.i;
        // Join from the side of the host, then turn to face the goose.
        const a=T.angle(g,s.people[1]);
        let from=pos(g.x,g.z);
        for(const u of [a,a+1.34,a-1.34,a+PI]){
          const step=r=>pos(g.x+sin(u)*r,g.z+cos(u)*r);
          if([.65,1.3,1.95,2.6].some(r=>{const p=step(r);return W.solid(p.x,p.z,.16);}))continue;
          from=step(2.6);break;
        }
        d.friend={...from,yaw:T.angle(from,g),stride:0,speed:0,hello:2.36};
        say(s,title+' · '+s.p.story[4]+'加入旅途',true);
        if(e.returnTo){e.pin=e.returnTo;e.returnTo=null;}
      }
      send('save');
    }
    function select(i){
      if(!all[i]||all[i].stage!==2)return;
      d.buddy=d.buddy===i?-1:i;d.friend=null;sound('chirp');send('save');
    }
    function enter(s){
      s.met=true;s.hintAt=0;
      if(e.pin===s.p)e.pin=null;
      if(s.stage<2)say(s,explain(s),true);
      if(s.i===7&&s.stage===0){s.t=0;s.count=0;s.tile=s.playhead=-1;}
    }
    function villagers(s,dt,call){
      const {point,people,i,stage,t}=s;
      for(const n of people){
        const j=n.shift,lead=stage===j;
        const offset=(s.age+4.1*j+i*.61)%13,side=j?1:-1;
        const rest=l.period==='夜晚'&&i!==7;
        let goal=point(side*(rest?4.16:5.6+.49*sin(s.age*.7)),rest?-6.06:offset<6?-2.81:-6.04);
        if(!rest&&i===0)goal=j?point(5.1,-3.54+1.67*cos(t*.63)):point(-4.6,offset<6?-5.56:-2.53);
        if(!rest&&i===1&&!j)goal=point(offset<6?-1.85:-5.32,offset<6?-3.82:-2.55);
        if(i===2)goal=point(side*6.22,offset<6?-2:-5.53);
        if(i===7)goal=j?point(5.31,-6.04+.8*sin(t*.5)):point(-5.24,-1.68-3.95*(offset<6));
        if(i===1&&j&&stage===1)goal=point(3.91+.41*sin(t),-6.46);
        if(i===3&&!j&&stage===0)goal=point(-3.63,-6.02);
        if(i===4&&lead)goal=point(stage?4.62:-3.78,stage?-3.27:-4.84);
        if(i===5){
          goal=point(side*4.92,j?-2.69-1.46*sin(s.age*.51):-2.19-1.03*s.trail);
        }
        if(i===6&&j)goal=point(4.83,stage===1?-6.49:offset<6?-1.26:-5.57);
        if(i===4&&!lead)goal=point(4.89*side,-3.93+1.36*sin(s.age*.46));
        const near=dist(n,g);
        const patrol=['Shepherd','Ranger','Fisher'].includes(n.key);
        const wary=(n.grudge>e.age||n.memory?.bad>n.memory?.good+1)&&near<4;
        if(!lead&&s.cheer<=0){
          if(wary||n.wetUntil>e.age)goal=point(side*5.53,-6.4);
          else if(l.rain>.42&&!patrol)goal=point(side*3.48,-6.35);
          else if(patrol&&s.animals.some(a=>a.fright>0))goal=point(side*4,-2.25);
          else if(n.key==='Kid'&&near<6&&g.quiet)goal=point(side*2.8,-1.42);
        }
        if(call&&near<6.6)n.react=1.2;
        n.react=max(0,n.react-dt);
        const watching=near<(n.memory?.good>n.memory?.bad?3.5:2.43)&&(!wary||lead)||n.react>0||s.cheer>0;
        // The work spot drifts slowly. One stop radius used to restart a
        // whole stride every other tick. Finish an approach before resting.
        const gap=dist(n,goal);
        n.approach=!watching&&gap>(n.approach?.075:.53);
        if(n.approach)steer(n,goal,min(1.26,.38+gap*2.6),dt);
        else{
          n.speed=0;
          n.yaw=T.turn(n.yaw,T.angle(n,watching?g:s.focus||s.props[0]),1-Math.exp(-7*dt));
        }
        n.work=!watching&&!n.approach;
        n.wave=s.cheer>0||n.react>.34||lead&&near<5.9&&offset<2.74;
        n.lead=lead;
      }
    }
    function ready(s,targets,focus){
      s.targets=targets;s.focus=focus;
    }
    // Gold pollen is picked up by contact. A call alarms the swarm.
    function garden(s,dt,call){
      const {props:q,point}=s;
      if(!s.stage){
        if(call&&s.wait>0){s.wait=0;say(s,'蜂群散开了，回黄花田再沾点花粉');}
        if(dist(g,q[0])<1.25&&s.wait<.1){s.wait=14;feedback(g);}
        if(s.wait>0){
          for(let i=1;i<=2;i++)if(!(s.bits&1<<i)&&dist(g,q[i])<1.16){
            s.bits|=1<<i;feedback(q[i],'pink','chirp');
            if(s.bits===6){finish(s);return;}
          }
        }
        ready(s,[],s.wait>0?q[s.bits&2?2:1]:q[0]);
      }else{
        const a=s.animals[0],left=s.count%2===0;
        const start=point(left?5.1:-6.1,left?-4.7:-.42);
        const k=T.smooth(.35,4.3,s.raid);
        a.x=start.x+(q[3].x-start.x)*k;a.z=start.z+(q[3].z-start.z)*k;
        a.yaw=T.angle(start,q[3]);a.lift=1.39+.84*(1-k);
        if(s.wait<=0)s.raid+=dt;
        if(call&&s.raid>1.18&&dist(g,a)<3.25){
          feedback(a,'leaf','chirp');s.raid=0;s.wait=.72;
          if(++s.count===3){finish(s);return;}
        }
        if(s.raid>7.9){s.raid=.2;say(s,'守在蜂箱旁，等鸟靠近再嘎叫');}
        ready(s,[],q[3]);
      }
    }
    function post(s,dt){
      const q=s.props,artist=s.people[1];
      if(!s.stage){
        ready(s,s.held<0?[q[0]]:[q[1],q[2]],s.held<0?q[0]:null);
      }else{
        const a=s.t*1.06;
        s.paper.x=s.p.x+4.26*sin(a);s.paper.z=s.p.z-3.09+1.86*sin(2*a);
        s.paper.yaw=Math.atan2(4.26*cos(a),3.72*cos(2*a));
        if(s.held<0&&dist(g,s.paper)<1.05){s.held=2;feedback(g);say(s,'送到枫树下的画师手中',true);}
        if(s.held===2&&dist(g,artist)<1.56){finish(s);return;}
        ready(s,[],s.held===2?artist:null);
      }
    }
    function marsh(s,dt,call){
      const q=s.props;
      let last=g;
      for(const [j,a] of s.animals.entries()){
        if(call&&dist(a,g)<2.89&&!a.joined&&!s.stage){a.joined=true;feedback(a,'blue','chirp');}
        const follow=a.joined&&!s.stage;
        const dest=s.stage?s.point(j?1.46:-1.46,-2.04):a.home;
        const goal=follow?last:pos(dest.x+.37*sin(s.t*1.24+j),dest.z+.24*cos(s.t*1.72+j));
        if(dist(a,goal)>(follow?.99:.09))steer(a,goal,follow?3.27:1.17,dt);
        else a.speed*=Math.exp(-dt*8);
        if(follow)last=a;
      }
      if(s.stage===2)return;
      if(!s.stage){
        const next=s.animals.find(a=>!a.joined);
        if(!next&&dist(g,q[0])<1.87&&s.animals.every(a=>dist(a,q[0])<3.7)){finish(s);return;}
        ready(s,[],next||q[0]);
      }else{
        for(let j=1;j<=2;j++)if(!(s.bits&1<<j)&&l.dive>.08&&dist(g,q[j])<1.46){
          s.bits|=1<<j;feedback(q[j],'blue','splash');
          if(s.bits===6){finish(s);return;}
        }
        ready(s,[],q[s.bits&2?2:1]);
      }
    }
    function pasture(s,dt,call){
      const q=s.props,dog=s.animals[2];
      if(!s.stage){
        for(let j=0;j<2;j++){
          const a=s.animals[j],r=max(.08,dist(g,a));
          if(a.penned){steer(a,s.point(j?1.12:-1.12,-7.61),1.8,dt);continue;}
          if(call&&r<4.52)a.bolt=.73;
          a.bolt=max(0,(a.bolt||0)-dt);
          const spook=a.bolt>0||r<2.74;
          if(spook){
            const x=(a.x-g.x)/r,z=(a.z-g.z)/r;
            const home=(a.x-s.p.x)*.19;
            const next=s.point(clamp(a.x-s.p.x+x*.64-home,-5,5),clamp(a.z-s.p.z+z,-8.27,1.76));
            if(abs(next.x-s.p.x)>2.6)next.z=max(s.p.z-5.74,next.z);
            steer(a,next,a.bolt?4.2:2.58,dt);
          }else a.speed=0;
          if(a.z<s.p.z-6.34&&abs(a.x-s.p.x)<2.63){
            a.penned=true;feedback(a,'gold','baa');
          }
        }
        const lost=s.animals.slice(0,2).find(a=>!a.penned);
        if(!lost){finish(s);return;}
        steer(dog,s.point(4.57,-2.56+sin(s.t)*1.81),2,dt);
        ready(s,[],q[0]);
      }else{
        if(!s.race){
          steer(dog,q[1],3.62,dt);
          if(dist(g,q[1])<1.33){s.race=1;s.count=1;s.clock=0;sound('chime');}
        }else{
          s.clock+=dt;
          if(steer(dog,q[s.race+1],1.53,dt)<.12&&++s.race===4){
            s.race=s.count=0;say(s,'小狗先到了，从第一面旗再来',true);
          }else if(dist(g,q[s.count+1])<1.42){
            feedback(q[s.count+1]);if(++s.count===4){finish(s);return;}
          }
        }
        ready(s,[],q[s.count+1]);
      }
    }

    function mine(s,dt,call){
      const q=s.props;
      if(!s.stage){
        const first=s.turns[0]===1;
        if(first&&s.turns[1]===0){finish(s);return;}
        ready(s,[q[0],q[1]],first?q[1]:q[0]);
      }else{
        s.clock=(s.clock||0)+dt;
        if(call&&dist(g,q[3])<q[3].range){s.rail^=1;sound('clatter');}
        if(s.clock<3.5)s.path=s.rail;
        const k=T.smooth(3.5,5.25,s.clock);
        s.wagon.x=s.p.x+(s.path?3.17:-3.17)*k;
        s.wagon.z=s.p.z-6.83+3.18*min(1,s.clock/3.5)+1.48*k;
        if(s.clock>5.47){
          if(s.path===(s.count===0?1:0)){
            feedback(s.wagon,'gold','clatter');
            if(++s.count===2){finish(s);return;}
          }else say(s,'车到岔道之前切轨，红往右，蓝往左',true);
          s.clock=0;
        }
        ready(s,[q[3]],q[3]);
      }
    }
    function forest(s,dt,call){
      const q=s.props,a=s.animals[0];
      if(!s.stage){
        const r=dist(g,a);
        s.shy=max(0,s.shy-dt);
        if((call||!g.quiet&&g.speed>3.36)&&r<4.32&&!s.shy){
          s.shy=1.53;s.trail=max(0,s.trail-1);say(s,'松鼠被吓到了，按 X 或点轻步跟上');
        }
        const close=r<4.8&&!s.shy;
        const left=steer(a,q[s.trail],s.shy?3.81:close?1.53:0,dt);
        if(!close&&!s.shy)a.yaw=T.turn(a.yaw,T.angle(a,g),dt*4);
        if(close&&left<.1&&r<3.02){
          if(s.trail===3){finish(s);return;}
          s.trail++;sound('chirp');
        }
        ready(s,[],a);
      }else{
        s.hole=(Math.floor(s.t/5.7)+s.count*2+1)%3;
        Object.assign(a,pos(q[4+s.hole].x,q[4+s.hole].z-.54),{speed:0,yaw:PI});
        ready(s,q.slice(4),null);
      }
    }
    function winter(s,dt){
      const q=s.props;
      if(!s.stage){
        for(let i=0;i<3;i++)if(!(s.bits&1<<i)&&dist(g,q[i])<1.09){
          if(g.speed>2.28){
            s.bits|=1<<i;feedback(q[i],'blue','clatter');
            if(s.bits===7){finish(s);return;}
          }else say(s,'退后几步，跑起来再撞冰块');
        }
        ready(s,[],q.find((_,i)=>!(s.bits&1<<i)));
      }else{
        const o=s.snow,r=max(.01,dist(o,g));
        if(r<o.r+.57&&g.speed>.31){
          // Resolve penetration before damping. A running goose must not
          // overtake a stationary ball during its first few contact frames.
          const nx=(o.x-g.x)/r,nz=(o.z-g.z)/r;
          const closing=g.speed*(sin(g.yaw)*nx+cos(g.yaw)*nz);
          const push=max(0,closing+.39-o.vx*nx-o.vz*nz);
          o.x+=nx*(o.r+.57-r);o.z+=nz*(o.r+.57-r);
          o.vx+=nx*push;o.vz+=nz*push;
        }
        const damp=Math.exp(-dt*2.79);
        o.vx*=damp;o.vz*=damp;
        const move=hypot(o.vx,o.vz)*dt;
        o.x+=o.vx*dt;o.z+=o.vz*dt;o.spin+=move/o.r;o.r=min(.73,o.r+move*.07);
        if(abs(o.x-s.p.x)>5.19){o.x=s.p.x+Math.sign(o.x-s.p.x)*5.19;o.vx*=-.74;}
        if(o.z<s.p.z-7.21||o.z>s.p.z+1.83){o.z=clamp(o.z,s.p.z-7.2,s.p.z+1.82);o.vz*=-.74;}
        if(o.r>.58&&dist(o,q[3])<1.57){finish(s);return;}
        ready(s,[],o.r>.58?q[3]:o);
      }
    }
    function music(s,dt,call){
      const q=s.props;
      if(!s.stage){
        if(call){s.t=0;s.playhead=-1;s.count=0;}
        const k=Math.floor((s.t-.61)/.71);
        s.note=k>=0&&k<4&&(s.t-.61)%.71<.58?s.notes[k]:-1;
        if(k>=0&&k<4&&s.playhead!==k){s.playhead=k;sound('petal'+s.notes[k]);}
        const tile=q.findIndex((p,i)=>i<3&&dist(p,g)<1.03);
        if(k>=4&&tile!==s.tile&&tile>=0){
          sound('petal'+tile);
          if(tile===s.notes[s.count]){
            feedback(q[tile],'pink','pick');
            if(++s.count===4){finish(s);return;}
          }else{
            s.t=s.count=0;s.playhead=-1;say(s,'再看一次，按亮起的顺序踩花',true);
          }
        }
        s.tile=tile;
        if(k>=4)s.note=tile;
        ready(s,[],null);
      }else{
        if(!s.ready&&dist(g,q[3])<1.38&&g.speed<.21){
          s.glow=min(1,s.glow+dt*.71);
          if(s.glow>=1){s.ready=true;feedback(g);say(s,'萤火聚齐，轻步送到灯笼旁',true);}
        }
        if(s.ready&&(call||g.speed>3.36&&!g.quiet)){
          s.ready=false;s.glow=0;say(s,'别惊动萤火，点轻步再出发');
        }
        if(s.ready&&dist(g,q[4])<1.37){finish(s);return;}
        ready(s,[],q[s.ready?4:3]);
      }
    }
    const tickStory=[garden,post,marsh,pasture,mine,forest,winter,music];
    function interact(p){
      const s=d.active;if(!s||!s.targets.includes(p))return;
      if(s.stage===2){
        const dest=W.summits[s.i];
        if(!e.lit.has(dest.id)){
          say(s,p.name+' · 去'+dest.label+'，点亮它能获得'+W.regions[s.i].gift,true);
          e.aim(dest);
        }
        return;
      }
      const k=p.slot;
      if(s.i===1){
        if(!k){s.held=s.count?1:0;feedback(p);say(s,s.held?'蓝封蜡，找蓝色信箱':'红封蜡，找红色信箱',true);}
        else if(k===s.held+1){
          s.held=-1;feedback(p,'pink','chime');
          if(++s.count===2){finish(s);return;}
        }else say(s,'信封和信箱要同色',true);
      }
      if(s.i===4){
        if(k===3)s.rail^=1;
        else s.turns[k]=(s.turns[k]+1)%4;
        sound('clatter');
      }
      if(s.i===5){
        if(k===4+s.hole){
          feedback(p,'leaf','chirp');s.t=0;
          if(++s.count===2){finish(s);return;}
        }else say(s,'看哪棵树桩后面有尾巴在动',true);
      }
    }
    // After a rescue, keep the lake and pasture inhabited. Avoid leaving
    // the last walking pose running in place when a chapter finishes.
    function settle(s,dt){
      // The hosts offer a lead, leaving a detour's return destination intact.
      const onward=!e.pin&&!e.lit.has(W.summits[s.i].id);
      s.targets=onward?s.people:[];
      if(s.i===2)marsh(s,dt,false);
      if(s.i===3){
        const dog=s.animals[2];
        steer(dog,s.point(3.28+1.41*sin(s.t*.82),-3.38+1.26*cos(s.t*.82)),1.82,dt);
      }
      if(s.i===5)steer(s.animals[0],s.point(.54+1.41*sin(s.t*.97),-4.61+.93*cos(s.t*.97)),1.39,dt);
    }
    function tick(dt){
      traces(dt);streetsTick(dt);
      const s=d.view=all.find(s=>abs(s.p.x-g.x)<38&&abs(s.p.z-g.z)<40)||null;
      const active=s&&dist(s.point(0,-3.6),g)<12.54&&!e.flight&&e.roof.y===null&&!l.ride&&!g.holding?s:null;
      const occupied=s&&g.holding&&!e.flight&&dist(s.p,g)<8;
      if(occupied&&!d.occupied)send('field','按 E 放下嘴里的东西，就能帮忙了',3);
      d.occupied=occupied;
      if(active!==d.active){
        if(active)enter(active);
        if(d.active?.glide)d.active.glide={x:0,z:0};
        d.active=active;
      }
      if(s){
        if(s.visitor)visitor(s.visitor,dt);
        s.age+=dt;s.cheer=max(0,s.cheer-dt);
        if(active){
          s.t+=dt;s.wait=max(0,s.wait-dt);
          if(s.next>0&&(s.next-=dt)<=0&&s.stage<2)say(s,explain(s),true);
          if(s.stage<2)tickStory[s.i](s,dt,!!s.call);
          else settle(s,dt);
          if(s.call&&s.stage===2){
            s.people.forEach(n=>n.react=1.29);
            if(s.targets.length)say(s,'靠近居民请他们带路，前往'+W.summits[s.i].label);
          }
        }
        for(const a of s.animals)if(a.fright>0){
          a.fright=max(0,a.fright-dt);
          if(a.fleeTo&&s.stage===2&&a.key!=='Duck'&&!W.solid(a.fleeTo.x,a.fleeTo.z,.2))steer(a,a.fleeTo,2.14,dt);
        }
        villagers(s,dt,!!s.call);s.call=false;
        for(const n of s.people)blendPose(n,dt);
      }
      if(d.buddy>=0&&!e.flight&&!e.roof.on&&(!active||active.stage===2&&active.i===d.buddy)){
        if(!d.friend||dist(d.friend,g)>12)d.friend={...pos(g.x-1.21,g.z+.48),yaw:g.yaw,stride:0};
        const a=d.friend;
        if(l.home?.assist(a,d.buddy,dt,steer))a.hello=0;
        else if(a.hello>0){
          a.hello=max(0,a.hello-dt);
          const gap=dist(a,g);
          if(gap>1.17)steer(a,g,min(3.22,(gap-1.17)/dt),dt);
          else{a.speed=0;a.yaw=T.turn(a.yaw,T.angle(a,g),1-Math.exp(-dt*8));}
        }
        else if(a.playUntil>e.age&&a.fleeTo&&!W.solid(a.fleeTo.x,a.fleeTo.z,.22))steer(a,a.fleeTo,3.78,dt);
        else if(d.buddy===5&&l.eco?.get('fallen')&&dist(a,l.eco.get('fallen'))<6)
          steer(a,l.eco.get('fallen'),2.97,dt);
        else if([0,7].includes(d.buddy)&&g.speed<.4&&l.rain<.44&&l.eco?.beds.some(p=>p.open>.68&&dist(g,p)<4)){
          const p=l.eco.beds.find(p=>p.open>.68&&dist(g,p)<4);
          steer(a,p,2.11,dt);if(dist(a,p)<.52)p.pollen=min(1,p.pollen+dt*.31);
        }
        else if(dist(g,a)>1.53)steer(a,g,min(10,(dist(a,g)-1.13)*4.1),dt);
        else{a.speed=0;a.yaw=T.turn(a.yaw,T.angle(a,g),min(1,dt*4));}
        if(g.honk>.59&&!(a.reply>0)&&!(a.wait>0)){a.reply=.48;a.wait=2.5;}
        a.wait=max(0,(a.wait||0)-dt);
        if(a.reply>0&&(a.reply-=dt)<=0){
          a.nod=.59;sound(['rustle','chirp','paddle','bark','knock','rustle','drop','petal1'][d.buddy]);
        }
        a.nod=max(0,(a.nod||0)-dt);
      }else d.friend=null;
    }
    function assist(){
      const s=d.active;
      if(!s||s.stage===2)return false;
      say(s,explain(s),true);return true;
    }
    function slide(dt,manual){
      const s=d.active;
      if(!s||s.i!==6||s.stage||g.route.length)return null;
      const inside=hypot((g.x-s.p.x)/5.47,(g.z-s.p.z+3.53)/3.93)<1;
      const v=s.glide;
      if(!inside){v.x=v.z=0;return null;}
      const f=1-Math.exp(-dt*(manual?3.9:2.24));
      v.x+=((manual?.x||0)-v.x)*f;v.z+=((manual?.z||0)-v.z)*f;
      return hypot(v.x,v.z)>.047?v:null;
    }
    function save(){return {stages:all.map(s=>s.stage),buddy:d.buddy};}
    function restore(data){
      if(!data)return;
      for(const s of all){
        const k=data.stages?.[s.i];
        if(k===1||k===2){s.stage=k;e.lit.add(s.p.id);}
        if(s.i===3&&s.stage)for(const a of s.animals.slice(0,2))Object.assign(a,s.point(a===s.animals[0]?-1.12:1.12,-7.61),{penned:true});
      }
      if(Number.isInteger(data.buddy)&&all[data.buddy]?.stage===2)d.buddy=data.buddy;
    }
    return Object.assign(d,{streets,tick,interact,assist,slide,select,save,restore});
  };
})(globalThis.Trail);
