// Three places with their own spatial rules. Coordinates of moving mechanisms
// belong to a single save, never to the shared procedural world.
(function(T){
  'use strict';
  const W=T.wild,{pos,dist,clamp}=T,{abs,min,max,cos,sin}=Math;
  T.stories=function({g,l,e,map,npcs,items,sites,send,clock,resume}){
    const lake=W.ways[7],pass=W.ways[20];
    const at=(p,x,z)=>pos(p.x+x,p.z+z);
    const point=(id,p,word,label,range=1.56,h=.72)=>({...p,id:'story-'+id,word,label,range,h,story:id});
    const jam=point('jam',at(lake,2,-10.5),'拖树枝','泄水口的断木',1.8);
    const lever=point('lever',at(lake,-5,-4.9),'查看','生锈的配重');
    const hall=point('bell',at(lake,0,-12.4),'敲钟','旧街的迎客钟',1.7);
    const den=at(lake,4.84,-5.26);
    const otter={...den,yaw:0,stride:0,follow:0,chew:0};
    const basin={lake,jam,lever,hall,den,otter,drain:0,method:'',air:0,drag:false,pull:0,visited:false};
    const entry=point('temple',at(pass,0,-15.68),'鸣磬','旧驿的石磬',1.65);
    const walls=[[-6.7,-8.8],[6.8,-9.3],[0,-11.6]].map(([x,z],i)=>({...at(pass,x,z),i,pulse:0}));
    const snow={pass,entry,walls,hits:0,echoes:[],open:0,method:'',visited:false,rumble:0};
    const camera=point('camera',pos(8.9,7.54),'合照','旅人的三脚架',1.38,1.34);
    const guests=[npcs[1],npcs[8],npcs[9]];
    const photographer=npcs[0],tripod=pos(camera.x,camera.z+.91);
    const gifts=[['letter','parcel'],['bouquet','rose','glasses'],['pie','apple','roll','bread','tea']];
    const seats=[pos(7.3,4.43),pos(8.95,4.31),pos(10.6,4.46)];
    const photo={camera,guests,seats,active:false,exposure:0,flash:0,count:0,photobomb:false,ready:0};
    const sound=k=>send('sound',k),burst=(p,c,n=10)=>send('burst',p,c,n);
    const hint=msg=>send('field',msg,2.7);
    const saveNow=()=>send('save');
    const close=(p,d)=>abs(p.x-g.x)<d&&abs(p.z-g.z)<d;
    function reward(key,q,zone){
      send('reward',key,4,{zone,at:q,priority:5});e.wind=max(e.wind,22);saveNow();
    }
    function actions(list){
      if(e.flight||l.ride||e.roof.y!==null)return;
      if(close(lake,23)){
        if(!basin.method){
          jam.word=basin.drag?'松嘴':l.dive?'咬住':'潜看';
          list.push(jam,lever);
        }else if(basin.drain===1)list.push(hall);
      }
      if(close(pass,20)&&snow.open===1)list.push(entry);
      if(close(camera,15)){
        camera.word=photo.active?'看取景':photo.count?'再拍':'合照';
        list.push(camera);
      }
    }
    function use(p){
      switch(p.story){
        case 'jam':
          if(basin.method)return;
          if(!l.dive){l.ability();hint('水流冲不开断木，咬住后往后拉。');return;}
          basin.drag=!basin.drag;basin.slack=dist(g,jam);g.peck=.37;sound('pick');return;
        case 'lever':
          hint('脚踩不动，配重上却有深深的撞痕。');sound('knock');return;
        case 'bell':
          if(basin.drain<1)return;
          e.resonance=2;sound('chime');burst(hall,'gold');
          if(!basin.visited){basin.visited=true;reward('oldTown',hall,2);}return;
        case 'temple':
          if(snow.open<1)return;
          sound('chime');snow.rumble=1.1;burst(entry,'blue');
          if(!snow.visited){snow.visited=true;reward('sanctuary',entry,6);}return;
        case 'camera':
          if(!photo.active)startPhoto();
          else hint(photo.ready===3?'快站进镜头里！':'邮差听钟，奶奶喜欢花，孩子跟着点心和小狗跑。');
      }
    }
    function drain(method){
      if(basin.method)return;
      basin.method=method;basin.drag=false;basin.pull=1;
      e.outing.sluice=7;sound('clatter');burst(jam,'blue',18);saveNow();
    }
    function landing(){
      if(!basin.method&&basin.air>.62&&dist(g,lever)<1.7){
        drain('impact');g.startled=clock()+.51;burst(lever,'flour',14);
      }
    }
    function lakeTick(dt){
      if(!basin.method&&close(lake,12)&&!e.flight&&!basin.noticed&&map.wet(g.x,g.z)){
        basin.noticed=true;hint('闸后有气泡。水獭竖起耳朵，像在等一声长鸣。');
      }
      if(basin.method){
        otter.chew=0;otter.follow=0;
        if(basin.drain<1){
          basin.drain=min(1,basin.drain+dt/5.8);
          if(!map.wet(g.x,g.z))l.dive=0;
          if(basin.drain===1){sound('chime');burst(hall,'gold',12);saveNow();}
        }
        return;
      }
      basin.air=e.flight?basin.air+dt:0;
      if(!close(lake,28)){basin.drag=false;return;}
      if(basin.drag){
        const d=dist(g,jam);
        if(!l.dive||e.flight||g.holding||d>4.5)basin.drag=false;
        else{
          g.yaw=T.angle(g,jam);
          basin.pull=clamp((d-basin.slack)/1.36,0,1);
          if(basin.pull>=1){drain('pull');return;}
        }
      }else basin.pull=max(0,basin.pull-dt*1.8);
      if(!e.flight&&g.minnow&&dist(g,otter)<6)otter.follow=7;
      otter.follow=max(0,otter.follow-dt);
      const chewing=otter.follow&&dist(g,jam)<2.63;
      let target=chewing?jam:otter.follow&&dist(g,lake)<17?g:den;
      // Go round the pair of supports on the near side of the sluice.
      const side=Math.sign(otter.x-lake.x),outside=abs(otter.x-lake.x)>3;
      const across=target.z<lake.z-8.4&&otter.z>lake.z-8.4;
      const back=target.z>lake.z-5.6&&otter.z<lake.z-5.6;
      if(across||back){
        const lane=side*(outside?4.89:1.08);
        const approach=across?-5.16:-8.86;
        const turn=abs(abs(otter.x-lake.x)-3)<1.47;
        target=at(lake,lane,turn?approach:across?-9.01:-5.13);
      }
      const d=dist(otter,target),stride=min(max(0,d-(target===g?1:.31)),dt*(otter.follow?3.25:1.08));
      if(stride){
        otter.yaw=T.turn(otter.yaw,T.angle(otter,target),min(1,dt*7));
        const x=otter.x+(target.x-otter.x)*stride/d,z=otter.z+(target.z-otter.z)*stride/d;
        if(!map.blocked(x,z,false,.39)&&map.wet(x,z)){
          otter.x=x;otter.z=z;otter.stride+=stride*5;
        }
      }
      if(chewing&&target===jam&&d<.85){
        const prev=otter.chew;otter.chew+=dt;
        if(Math.floor(prev*3)!==Math.floor(otter.chew*3)){sound('knock');burst(jam,'leaf',4);}
        if(otter.chew>2.18)drain('otter');
      }else otter.chew=max(0,otter.chew-dt);
    }
    function uncover(method){
      if(snow.method)return;
      snow.echoes.length=0;snow.method=method;snow.rumble=2.6;sound('clatter');burst(entry,'flour',23);saveNow();
    }
    function call(long=false){
      if(e.flight||e.roof.y!==null)return;
      if(!basin.method&&dist(g,otter)<5.8&&long){
        otter.follow=9;sound('chirp');burst(otter,'blue',5);
      }
      if(!snow.method&&close(entry,15)){
        const cavity=dist(g,walls[2]);
        if(long&&snow.hits===3&&cavity<3.18){uncover('voice');return;}
        if(!long)for(const w of walls){
          const d=dist(w,g);
          if(d<14)snow.echoes.push({w,d,delay:.19+d*.086,heard:d<4.75});
        }
        if(long&&snow.hits!==3&&cavity<3.18)hint('左右岩壁都在回响，靠近听听差别。');
      }
      if(photo.active&&dist(g,sites.clock)<3.2)invite(0);
      if(photo.active&&long&&dist(g,camera)<6)guests.forEach((n,i)=>{
        if(dist(n,g)<11&&!n.grudge)invite(i);
      });
    }
    function snowTick(dt){
      snow.rumble=max(0,snow.rumble-dt);
      if(!snow.method&&!snow.noticed&&!e.flight&&close(walls[2],8)){
        snow.noticed=true;hint('雪下传来一声闷响。对着两边的岩壁叫几声试试。');
      }
      if(snow.method){
        const prev=snow.open;snow.open=min(1,snow.open+dt*.42);
        if(prev<1&&snow.open===1){sound('chime');saveNow();}
        return;
      }
      for(let j=snow.echoes.length-1;j>=0;j--){
        const v=snow.echoes[j],w=v.w;
        if((v.delay-=dt)>0)continue;
        snow.echoes.splice(j,1);
        if(!close(entry,20))continue;
        const hollow=w.i===2;
        w.pulse=1;
        send('echoWall',w,{distance:v.d,hollow});
        burst(w,hollow?'blue':'flour',hollow?12:6);
        if(v.heard&&!hollow){
          const before=snow.hits;snow.hits|=1<<w.i;
          if(before!==snow.hits){saveNow();hint(snow.hits===3?'两声相遇了。试着在空腔前长鸣，或冲撞震动的岩壁。':'一侧的雪松动了，另一侧呢？');}
        }
      }
      for(const w of walls)w.pulse=max(0,w.pulse-dt*.85);
      const wall=walls.find(w=>w.i!==2&&dist(g,w)<2.26);
      if(wall&&g.rush&&g.speed>4.5&&snow.hits===3){
        uncover('charge');g.startled=clock()+.46;e.road.snow=4.5;
      }
    }
    function invite(i){
      const n=i===-1?photographer:guests[i],seat=i===-1?tripod:seats[i];
      if(n.photoSpot||n.focus||n.carrying||n.seat||n.mode==='chase'||n.flinch>0)return;
      const route=map.path(n,seat,true);
      if(!route.length&&dist(n,seat)>.48)return;
      n.route=route;n.photoSpot=seat;n.task=null;n.activity='赶去合照';n.mode='walk';
    }
    function startPhoto(){
      photo.active=true;photo.ready=photo.exposure=0;photo.until=clock()+105;
      invite(-1);sound('stamp');hint('旅人要拍邮差、奶奶和孩子。帮他们收工，或到跟前长鸣邀请。');
    }
    function releasePhoto(){
      photo.active=false;photo.ready=photo.exposure=0;
      for(const n of [photographer,...guests])if(n.photoSpot){
        n.photoSpot=null;n.posed=false;resume(n);
      }
    }
    function photoTick(dt){
      if(!photo.active)return;
      if(clock()>photo.until||!close(camera,45)){releasePhoto();return;}
      if(!photographer.photoSpot)invite(-1);
      const dog=l.animals.some(a=>a.key==='Dog'&&dist(a,camera)<6);
      for(const [i,n] of guests.entries()){
        if(n.photoSpot)continue;
        const present=gifts[i].some(k=>{
          const p=items[k];return p&&p.state!=='home'&&p.state!=='carried'&&(dist(p,n)<4.6||dist(p,camera)<4.8);
        });
        const near=dist(g,n)<4.35&&map.sight(n,g);
        if(present||(near&&l.body.long>.1)||n.thanks>clock()||(i===2&&dog))invite(i);
      }
      photo.ready=guests.filter(n=>n.posed).length;
      if(photo.ready<3||!photographer.posed||dist(g,camera)>8){photo.exposure=0;return;}
      if(!photo.exposure)sound('stamp');
      const prev=photo.exposure;photo.exposure+=dt;
      if(Math.floor(prev)!==Math.floor(photo.exposure))sound('knock');
      if(photo.exposure<3.18)return;
      photo.photobomb=abs(g.x-camera.x)<2.68&&g.z>4.7&&g.z<7.42;
      photo.count++;photo.flash=.48;photo.exposure=0;
      sound('stamp');send('portrait','石泉合照 · '+(photo.photobomb?'不速之鹅':'好不容易到齐了'));
      reward('picture',camera,0);
    }
    function guest(n,dt,follow){
      if(!n.photoSpot)return false;
      if(!photo.active||n.flinch>0||n.focus||n.carrying){
        n.posed=false;n.photoSpot=null;return false;
      }
      if(n.route.length)follow(n,dt,n.key==='Gran'?1.89:2.73,true);
      else if(dist(n,n.photoSpot)>.68){n.photoSpot=null;n.posed=false;return false;}
      else{
        n.speed=0;n.posed=true;n.mode='work';n.activity=n===photographer?'调整镜头':'等快门';
        n.yaw=T.turn(n.yaw,T.angle(n,camera),min(1,dt*7));
      }
      return true;
    }
    function tick(dt){
      lakeTick(dt);snowTick(dt);
      if(photo.flash>0){photo.flash=max(0,photo.flash-dt);if(!photo.flash)releasePhoto();}
      else photoTick(dt);
    }
    function blocks(x,z,m){
      if(!snow.method||snow.open<.87){
        if(abs(x-entry.x)<1.87+m&&abs(z-walls[2].z+.5)<1.04+m)return true;
      }
      return false;
    }
    function save(){
      return {lake:basin.method,street:basin.visited,reflections:snow.hits,snow:snow.method,temple:snow.visited,photos:photo.count};
    }
    function restore(data){
      if(!data)return;
      if(['impact','otter','pull'].includes(data.lake)){
        basin.method=data.lake;basin.drain=basin.pull=1;basin.visited=data.street===true;
      }
      if(Number.isInteger(data.reflections))snow.hits=data.reflections&3;
      if(['charge','voice'].includes(data.snow)){
        snow.method=data.snow;snow.open=1;snow.hits=3;snow.visited=data.temple===true;
      }
      if(Number.isSafeInteger(data.photos))photo.count=max(0,data.photos);
    }
    return {basin,snow,photo,tick,call,landing,actions,use,guest,blocks,save,restore};
  };
})(globalThis.Trail);
