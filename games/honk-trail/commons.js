// Eyewitnesses, local conversations and a small wet meadow. No global reputation.
(function(T){
  'use strict';
  const {dist,pos,clamp}=T,{min,max,sin,cos,abs}=Math;
  T.commons=function({g,l,e,map,eco,items,npcs,sites,clock,send,see,resume,setHome}){
    const by=Object.fromEntries(npcs.map(n=>[n.key,n]));
    const {Kid,Farmer,Gran,Baker,Post,Fisher}=by;
    const day=()=>Math.floor((clock()+65)/480);
    const friendly=n=>n.memory.good>n.memory.bad;
    const free=n=>!n.focus&&!n.carrying&&!n.seat&&!n.flinch&&['work','walk','listen'].includes(n.mode);
    const fruit=()=>g.holding===items.apple||l.frolic.carry?.type==='apple'||l.frolic.fabric.carried()?.fruit>0;
    const tell=(n,word)=>{if(dist(n,g)<6)send('say',n,word);};
    const cheer=(p,c='gold')=>{send('burst',p,c,7);send('sound','chime');send('save');};
    const c={serial:0,guard:0,play:0,loan:0,visits:0,water:0,steps:0,round:0};
    const offers={Gran:'换点心',Kid:'捉迷藏',Fisher:'看鱼获',Shepherd:'唤牧犬',Traveler:'合照'};
    const invites=Object.entries(offers).map(([key,word])=>({localLife:key,word,range:1.86,h:1.24}));
    const hiding=[pos(-14.3,21.4),pos(-18,19.51),pos(-12.7,15.9)].map(p=>map.near(p,true)||p);
    const give=(n,gesture,t=3)=>{
      n.mood=gesture;n.untilMood=clock()+t;
      if(!n.focus&&!n.carrying){n.nextChoice=0;if(n.task&&!n.task.errand)n.task=null;}
    };
    // Newer news can replace a warning with a correction. Hop delay prevents
    // an entire group hearing a story in the same simulation tick.
    function hear(n,event,from){
      if(n.news?.id>=event.id)return;
      n.news={...event,from:from.key,heard:clock()};
      if(event.kind==='repair'){
        n.broom=0;n.alert=0;
        if(n===Baker){l.high=0;c.loan=0;}
        if(n===Farmer)c.guard=0;
        give(n,'welcome');n.thanks=clock()+2;
      }else{
        if(n===Baker){l.high=max(l.high,46);if(event.kind==='fruit')c.loan=1;}
        if(n===Farmer)c.guard=clock()+52;
        if(n===Post)n.alert=11;
        if(n===Kid&&!friendly(n)){n.helpUntil=clock()+22;n.hint=pos(items.apple.home.x,items.apple.home.z);}
        if(free(n))give(n,'listen',2.3);
      }
    }
    function news(n,kind){
      const event={id:++c.serial,kind,end:clock()+(kind==='repair'?64:143)};
      hear(n,event,n);
      if(!l.rooms?.active)for(const a of npcs)if(a!==n&&dist(a,g)<6&&see(a,g))hear(a,event,n);
    }
    function record(n,reason,delta,item){
      if(by[n.key]!==n)return;
      if(delta<0&&(reason==='theft'||n.memory.bad>=2))news(n,item==='apple'?'fruit':'warning');
      if(delta>0&&['windfall','returned','return','trade','bake','loaf','postbag','nursery','rescue'].includes(reason))news(n,'repair');
    }
    function relay(){
      for(const n of npcs){
        const q=n.news;
        if(!q)continue;
        if(clock()>=q.end){n.news=null;continue;}
        if(!free(n)||clock()-q.heard<1.4||n.chat>clock())continue;
        let to=null,score=Infinity;
        for(const a of npcs){
          if(n===a||!free(a)||a.news?.id>=q.id||a.chat>clock())continue;
          const d=dist(n,a);
          if(d>3.58||!map.sight(n,a))continue;
          const cost=d-(a===Post||n===Post&&a===Baker?4:0);
          if(cost<score){score=cost;to=a;}
        }
        if(!to)continue;
        hear(to,q,n);c.steps++;
        n.chat=to.chat=clock()+1.7;n.talkTo=to;to.talkTo=n;
        n.thanks=clock()+1.24;
        if(dist(n,g)<4.7)tell(n,q.kind==='repair'?'它回来帮忙了。':q.kind==='fruit'?'苹果又少了！':'留意脚边。');
      }
    }
    let previous=null;
    function witness(){
      const it=g.holding||l.frolic.carry||l.frolic.fabric.carried();
      if(it!==previous){previous=it;for(const n of npcs)n.noticed=false;}
      if(!fruit()||e.flight)return;
      for(const n of npcs){
        if(n.noticed||!free(n)||dist(n,g)>6.6||!see(n,g))continue;
        n.noticed=true;
        if(n===Farmer&&it===items.apple)continue;
        const rain=l.rain>.45;
        switch(n.key){
          case 'Traveler':give(n,rain?'listen':'photo');break;
          case 'Kid':give(n,friendly(n)?'cover':'follow',6);break;
          case 'Ranger':give(n,'cut',5);break;
          case 'Gran':give(n,'swap',9);break;
          case 'Farmer':c.guard=clock()+47;give(n,'guard',7);break;
          case 'Baker':c.loan=1;give(n,'borrow',4);break;
          case 'Gardener':give(n,'shield',6);break;
          case 'Post':give(n,'protect',4);break;
          case 'Shepherd':give(n,'whistle',3);break;
          case 'Fisher':give(n,'watch',2);break;
        }
      }
    }
    function decide(n,run){
      const t=clock(),act=n.untilMood>t?n.mood:'';
      if(c.play&&n===Kid)return run('hide'+c.round,hiding[c.round],'躲起来等鹅','rest',16,true);
      if(n===Farmer&&c.guard>t&&map.gate.open)return run('secure',pos(sites.gate.x-1.47,sites.gate.z),'查看菜园门','bend',2.4,true);
      if(n===Post&&n.news?.kind==='fruit'&&!(Baker.news?.id>=n.news.id)&&l.clock<383)
        return run('newsRun',Baker,'把果园的消息带给面包师','call',2.6,true);
      if(n===Baker&&c.loan&&l.social.kitchen.stage==='ready'&&!l.active('bake')&&l.clock<387&&l.rain<.52)
        return c.loan===1?run('borrow',Farmer,'向农夫借苹果','call',2.4,true):run('restock',sites.oven,'带苹果回厨房','bend',2.8,true);
      if(!act||l.clock>=397)return;
      if(act==='cut'){
        const p=pos(g.x+2.65*sin(g.yaw),g.z+2.65*cos(g.yaw));
        return run('headOff',p,'绕到前面拦住鹅','call',2,true);
      }
      if(act==='follow'||act==='cover')return run('tag',act==='cover'?hiding[0]:g,act==='cover'?'跑向另一条路':'追着鹅笑','call',2,true);
      if(act==='swap')return run('exchange',g,'拿点心换苹果','bend',4,true);
      if(act==='photo')return run('portrait',n,'给鹅拍照','look',2.5,true);
      if(act==='protect')return run('protect',1,'拎起邮包','bend',2,true);
      if(act==='shield')return run('shade',eco.beds[0],'把苗扶好','bend',2.2,true);
      if(act==='whistle')return run('signal',n,'叫牧犬回身','call',2,true);
    }
    function applied(n,j){
      switch(j.id){
        case 'borrow':
          if(dist(n,Farmer)<3.5){c.loan=2;Farmer.thanks=clock()+1.7;}
          break;
        case 'restock':c.loan=0;l.neighbours.meal.fruit=2;l.high=0;break;
        case 'secure':
          if(![g,...npcs].some(a=>a!==n&&dist(a,sites.gate)<1.3)&&dist(g,sites.gate)>1.7){
            map.gate.open=false;c.guard=0;if(dist(n,g)<9)send('sound','knock');
          }break;
        case 'shade':eco.beds[0].damage=0;break;
        case 'signal':c.dog=clock()+9;break;
        case 'portrait':if(dist(g,n)<7){send('burst',n,'flour',4);send('sound','pick');}break;
      }
    }
    function actions(out){
      if(e.flight||e.roof.on||l.ride||g.minnow||l.home.held)return;
      for(const p of invites){
        const n=by[p.localLife];if(!free(n)||dist(n,g)>4.8||!map.sight(g,n))continue;
        if(p.localLife==='Gran'){
          if(!fruit())continue;
        }else{
          if(g.holding||l.frolic.busy()||l.clock>=390||!friendly(n)||n.invitedDay===day())continue;
          if(n===Kid){
            if(l.rain>.53&&!c.play)continue;
            if(c.play&&(dist(Kid,hiding[c.round])>1.32||dist(g,Kid)>2.2))continue;
            p.word=c.play?'找到啦':'捉迷藏';
          }
        }
        p.x=n.x;p.z=n.z;out.push(p);
      }
    }
    function use(p){
      const n=by[p.localLife];if(!n||dist(n,g)>2.06||!free(n))return;
      if(n===Gran){
        if(!fruit())return;
        if(g.holding===items.apple){
          if(Farmer.focus===items.apple)resume(Farmer);
          g.holding=null;setHome(items.apple);
        }else if(l.frolic.carry?.type==='apple')l.frolic.carry=null;
        else l.frolic.fabric.carried().fruit--;
        g.full=clock()+38;give(n,'treat',3);l.social.help(Farmer,'trade');
      }else if(n===Kid){
        if(!c.play){c.play=clock()+70;c.round=0;Kid.task=null;Kid.nextChoice=0;tell(Kid,'来找我呀！');return;}
        if(dist(n,hiding[c.round])>1.32)return;
        if(++c.round<3){Kid.task=null;Kid.nextChoice=0;cheer(n,'leaf');return;}
        c.play=0;c.round=0;n.task=null;l.social.help(n,'found');
      }else if(n===Fisher){give(n,'catch',6);l.eco.sow(n);}
      else if(n.key==='Shepherd'){c.dog=clock()+24;give(n,'whistle');}
      else if(n.key==='Traveler'){give(n,'photo',4);send('portrait','石泉合照');}
      n.invitedDay=day();n.thanks=clock()+2;g.peck=.32;cheer(n);
    }
    function parcel(n){
      if(n===Baker&&c.loan===2)return 'Apple';
      if(n.untilMood<=clock()||!n.untilMood)return;
      if(n.mood==='catch')return 'Trout';
      if(n.mood==='swap'||n.mood==='treat')return 'Croissant';
      if(n.mood==='protect')return 'Parcel';
    }
    // Run the life cycles on the same coarse clock even when the camera is
    // elsewhere. Only the nearby meadow has visible visitors.
    const pools=[pos(13.37,19.5),pos(-13.05,5.38),pos(-19.28,21.7)];
    const plots=[0,3,7,10,12,14,16,18,20,22,24].map((i,j)=>{
      const bed=eco.beds[i],nest=map.near(pos(bed.x+1.42,bed.z-1.15),true)||bed;
      return {bed,nest,age:0,phase:0,flight:0,visits:0,alert:0,pool:pools[j]};
    });
    function grow(p,dt){
      const b=p.bed,wet=l.rain>.39,near=abs(g.x-b.x)<13&&abs(g.z-b.z)<13;
      p.flight=max(0,p.flight-dt);
      if(near&&!e.flight&&dist(g,p.nest)<2.78&&(g.honk>.25||g.rush))p.flight=4;
      if(b.damage>.42||b.water<.12){p.age=max(0,p.age-dt);return;}
      const light=l.clock<358||b.region===7;
      if((!light||wet)&&p.phase<3)return;
      p.age+=dt*(b.water>.42?1:.61);
      if(p.phase===1&&b.open>.4&&!p.flight)b.pollen=min(1,b.pollen+.032*dt);
      if(p.phase===2&&b.fruit>.84)p.age=max(p.age,10);
      if(p.age<[9,15,16,9,19,16][p.phase]||p.phase===1&&b.pollen<.39)return;
      p.age=0;p.phase=(p.phase+1)%6;
      if(p.phase===3){
        if(near&&p.bed.i===3)l.frolic.windfall(p.bed);
        p.visits++;
      }
      if(p.phase===4){p.flight=0;b.seed=1;}
      if(p.phase===0){
        const other=eco.beds[b.i+1];
        if(other){other.seed=1;other.pollen=max(other.pollen,.32);}
        if(near)send('burst',p.nest,'leaf',4);
      }
    }
    function avoid(n,to){
      if(c.water<.46||n.focus||n.carrying||!to)return;
      for(const a of pools){
        if(abs(n.x-a.x)>3||abs(n.z-a.z)>3)continue;
        const dx=to.x-n.x,dz=to.z-n.z,d=Math.hypot(dx,dz);
        if(d<1.2||dist(to,a)<1.5)continue;
        const k=clamp(((a.x-n.x)*dx+(a.z-n.z)*dz)/(d*d),0,1);
        if(Math.hypot(n.x+k*dx-a.x,n.z+k*dz-a.z)>1.14)continue;
        for(const s of [-1,1]){
          const v=pos(a.x+s*dz/d*1.65,a.z-s*dx/d*1.65);
          if(!map.blocked(v.x,v.z,true)&&map.sight(n,v)&&map.sight(v,to)){v.bypass=true;return v;}
        }
      }
    }
    let elapsed=0,nextChat=0;
    function tick(dt){
      if(c.play&&(clock()>=c.play||l.clock>=392||Kid.focus)){c.play=0;c.round=0;}
      elapsed+=dt;if(elapsed<.2)return;
      const h=elapsed;elapsed=0;
      c.water=clamp(c.water+h*(l.rain>.39?.088:-.021),0,1);
      witness();
      if(clock()>nextChat){nextChat=clock()+.84;relay();}
      for(const p of plots)grow(p,h);
      if(!e.flight&&c.water>.61&&pools.some(a=>dist(g,a)<1.03&&g.speed>1.9)&&!(c.splash>clock())){
        c.splash=clock()+.77;l.body.water=min(1,l.body.water+.27);send('burst',g,'blue',6);send('sound','paddle');
      }
      const friend=plots.find(p=>p.visits&&dist(p.nest,g)<6);
      if(friend&&!(friend.alert>clock())&&npcs.some(n=>n.mode==='chase'&&dist(g,n)<5)){
        friend.alert=clock()+20;friend.flight=4;send('sound','chirp');send('burst',friend.nest,'leaf',5);
      }
    }
    function save(){
      return {serial:c.serial,guard:c.guard,loan:c.loan,water:c.water,steps:c.steps,play:c.play,round:c.round,
        news:npcs.map(n=>[n.news||null,n.invitedDay]),plots:plots.map(a=>[a.phase,a.age,a.visits])};
    }
    function restore(data){
      if(!data)return;
      const num=(v,cap)=>Number.isFinite(v)?clamp(v,0,cap):0;
      const whole=(v,cap)=>Math.floor(num(v,cap));
      for(const key of ['serial','steps'])c[key]=whole(data[key],1e8);
      c.guard=num(data.guard,clock()+60);c.loan=whole(data.loan,2);c.water=num(data.water,1);
      c.play=num(data.play,clock()+70);c.round=whole(data.round,2);
      npcs.forEach((n,i)=>{
        const a=data.news?.[i],q=a?.[0];
        if(Number.isInteger(a?.[1]))n.invitedDay=min(day(),a[1]);
        if(q&&q.end>clock()&&q.id<=c.serial&&['fruit','warning','repair'].includes(q.kind))
          n.news={id:whole(q.id,c.serial),kind:q.kind,from:by[q.from]?.key,end:num(q.end,clock()+145),heard:num(q.heard,clock())};
      });
      plots.forEach((p,i)=>{
        const a=data.plots?.[i];if(!a)return;
        p.phase=whole(a[0],5);p.age=num(a[1],32);p.visits=whole(a[2],1e6);
      });
    }
    return Object.assign(c,{record,decide,applied,parcel,actions,use,avoid,plots,tick,save,restore,
      shield:n=>friendly(n)&&['Kid','Gran','Traveler'].includes(n.key)});
  };
})(globalThis.Trail);
