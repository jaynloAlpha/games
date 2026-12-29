// Residents remember particular incidents. Walking, arriving and doing a job
// remain distinct, so a chase can interrupt a delivery without completing it.
(function(T){
  'use strict';
  const {dist,pos,clamp}=T,{min,max,sin,cos}=Math;
  const hours=[0,50,150,200,325,387];
  const day={
    Traveler:[[0,'摊开地图'],[3,'看钟楼'],[1,'拍泉水','look'],[2,'临水写生','rest'],[0,'核对归途']],
    Post:[[1,'分拣邮袋'],[0,'盖邮戳'],[3,'送午间邮包'],[4,'在摊边喝茶','rest'],[1,'收回空邮袋']],
    Farmer:[[0,'清晨灌溉'],[1,'松土除草'],[3,'装果箱'],[4,'查看熟果','look'],[2,'关水清沟']],
    Baker:[[0,'筛面粉'],[1,'烤可颂'],[2,'送点心到茶桌'],[2,'喝茶歇脚','rest'],[0,'收拾台面']],
    Gardener:[[0,'修剪新芽'],[2,'浇花'],[1,'收晾衣绳'],[0,'收集花种'],[1,'收好花篮']],
    Shepherd:[[0,'清点羊群','look'],[2,'检查羊栏'],[1,'搬运谷袋'],[0,'给羊梳毛'],[1,'摇铃归圈','call']],
    Ranger:[[0,'整备帐篷'],[2,'巡看林缘','look'],[1,'给松鼠喂食','cast'],[2,'检查树根'],[0,'扎紧帐绳']],
    Fisher:[[1,'备好鱼饵'],[0,'下竿','cast'],[1,'分鱼入篓'],[2,'收线','cast'],[1,'晒网']],
    Gran:[[0,'绕毛线','warm'],[1,'撒谷喂鸟','cast'],[2,'晒太阳','rest'],[0,'织围巾','warm'],[1,'唤猫回家','call']],
    Kid:[[0,'捡回足球'],[1,'追蝴蝶','look'],[2,'等点心','rest'],[0,'带狗踢球','call'],[2,'收拾茶杯']]
  };
  T.community=function({g,l,e,npcs,items,sites,eco,map,send,clock,see,mode,resume}){
    const {angle}=T;
    const byKey=Object.fromEntries(npcs.map(n=>[n.key,n])),all=new Map();
    function bind(n,id){
      all.set(id,n);n.memory={good:0,bad:0,fooled:0,events:[],offer:false,gift:false};
    }
    for(const n of npcs)bind(n,n.key);
    for(const [i,s] of e.towns.streets.entries())s.neighbours.forEach((n,j)=>bind(n,'street'+i+'.'+j));
    for(const [i,s] of e.towns.all.entries())s.people.forEach((n,j)=>bind(n,'square'+i+'.'+j));
    const kitchen={stage:'ready',day:-1,flour:2,bag:false},farmer=byKey.Farmer,kid=byKey.Kid;
    const shelter=pos(-16.42,16.44),mill=pos(-15.12,-14.82),bench=pos(-15.46,13.36);
    const nearby=n=>dist(g,n)<10, say=(n,s)=>{if(nearby(n))send('say',n,s);};
    function phase(){
      for(let i=hours.length-1;i>0;i--)if(l.clock>=hours[i])return i;
      return 0;
    }
    const forgetful=n=>n.memory.bad>n.memory.good+1;
    function record(n,reason,delta,item){
      const m=n?.memory;if(!m)return false;
      const last=m.events.at(-1),at=clock();
      if(last?.reason===reason&&last.item===(item??null)&&at-last.at<3)return false;
      m.events.push({at,reason,item:item??null});if(m.events.length>5)m.events.shift();
      if(delta>0){m.good+=delta;m.bad=max(0,m.bad-1);n.grudge=n.broom=0;n.thanks=at+3;}
      if(delta<0)m.bad-=delta;
      l.neighbours?.record(n,reason,delta,item);
      l.commons?.record(n,reason,delta,item);
      return true;
    }
    function help(key,reason,bed){
      let n=typeof key==='string'?byKey[key]:key;
      if(bed?.region!=null){
        const group=e.towns.streets[bed.region].neighbours;
        n=group.find(a=>['Farmer','Gardener','Gran'].includes(a.key))||group[0];
      }
      if(!n||!record(n,reason,1))return;
      if(n.key==='Fisher'&&n===byKey.Fisher)n.memory.offer=true;
      if(reason==='nest')kid.visit=clock()+26;
      if(reason==='water')say(n,'苗又挺起来了！');
      send('save');
    }
    function offend(n,reason,it){
      if(!record(n,reason,-1,it?.id))return;
      const t=clock();
      if(reason==='theft'){
        if(n===farmer&&it===items.apple){
          kid.helpUntil=t+36;
          if(see(kid,g)&&!l.commons?.shield(kid)){
            kid.helpUntil=t+36;kid.hint=pos(it.home.x,it.home.z);
            kid.nextChoice=0;kid.task=null;say(kid,'我去果树下找！');
          }
        }
        if(n===byKey.Baker&&forgetful(n))l.high=max(l.high,45);
      }else n.grudge=(n.routine?t:e.age)+min(46,8+n.memory.bad*6);
      if(forgetful(n)&&['Farmer','Post','Gardener'].includes(n.key))n.broom=t+22;
      send('save');
    }
    function splash(n){
      if(!n.memory||n.soaked>clock()+4)return;
      n.soaked=clock()+10;n.wetUntil=e.age+10;n.react=1.2;
      if(n.key==='Kid'&&!forgetful(n)){
        help(n,'play');say(n,'再来一次！');n.visit=clock()+13;
      }else{
        offend(n,'splash');say(n,n.key==='Gardener'?'刚晒干的呀！':'好凉！');
        if(n.routine&&!n.carrying&&!n.focus)mode(n,'soaked',1.38);
      }
      send('burst',n,'blue',6);
    }
    function gift(o){
      if(o!==items.fish||!byKey.Fisher.memory.gift)return false;
      byKey.Fisher.memory.gift=false;o.given=true;say(o.owner,'留给你的。');send('save');return true;
    }
    function returned(o){
      const n=o.owner;
      if(!n.missing.has(o.id)||n.carrying)return;
      record(n,'return',1,o.id);n.cool=4;n.broom=0;say(n,'还回来就好。');
      n.focus=o;mode(n,'bend',.58);send('save');
    }
    function hear(){
      const dog=l.animals.find(p=>p.key==='Dog'&&dist(p,g)<13&&!(p.wary>clock()));
      if(dog)dog.answer=clock()+4;
      if(dist(kid,g)<12&&!forgetful(kid))kid.visit=clock()+12;
    }
    function track(n,p){
      if(!p.mud)return;
      if(n===farmer&&kid.helpUntil>clock())kid.hint=pos(p.x,p.z);
      if(!n.lastTrack||clock()-n.lastTrack>6)say(n,'这串泥脚印…');
      n.lastTrack=clock();
    }
    function observe(n){
      const t=clock(),d=dist(g,n);
      if(g.holding?.given&&g.holding.owner===n)return true;
      if(l.body.dead&&d<3.6&&!n.focus&&see(n,g)&&!(n.inspect>t)){
        n.inspect=t+12;
        if(n.memory.fooled<2){
          n.memory.fooled++;record(n,'feign',0);
          n.last=pos(g.x,g.z);mode(n,'listen',4.8,n.last);say(n,n===kid?'睡着了？':'小鹅？');return true;
        }
        say(n,'又来这招？');
      }
      if(n===kid&&n.news?.kind==='fruit'&&!l.commons?.shield(n)&&n.helpUntil>t&&g.holding===items.apple&&see(n,g)&&farmer.mode==='search'){
        n.helpUntil=0;farmer.last=pos(g.x,g.z);mode(farmer,'search',8,farmer.last);
        say(kid,'苹果在这儿！');eco.event('grass',kid);return true;
      }
      if(n.broom>t&&d<2.12&&d>.1&&see(n,g)&&!(n.sweep>t-2.8)&&!e.flight&&!T.wet(g.x,g.z)){
        n.sweep=t;n.yaw=angle(n,g);g.startled=t+.42;
        const x=g.x+sin(n.yaw)*.45,z=g.z+cos(n.yaw)*.45;
        if(!map.blocked(x,z)&&!map.blocked((g.x+x)/2,(g.z+z)/2)){g.x=x;g.z=z;}
        send('sound','rustle');send('burst',g,'leaf',4);
      }
      return false;
    }
    function spill(){
      if(kitchen.stage==='request'||kitchen.stage==='carry')return;
      kitchen.flour=0;kitchen.stage='request';
      say(byKey.Baker,'得去磨坊借点面粉。');
    }
    function decide(n,job){
      const t=clock(),key=n.key,h=phase(),rain=l.rain>.46||l.weather==='小雨';
      const run=(id,p,act,pose='bend',hold=2.8,urgent=false)=>{
        const q=job(id,p,act,pose,hold,urgent,true);
        if(q)n.task.errand=true;
        return q;
      };
      if(n.soaked>t&&key!=='Kid')return run('towel',0,'拧干衣角','warm',3);
      if(n===kid&&n.news?.kind==='fruit'&&!l.commons?.shield(n)&&n.helpUntil>t&&items.apple.state!=='home')
        return run('lookApple',n.hint,'循着脚印找苹果','look',3);
      const event=l.commons?.decide(n,run);if(event)return event;
      const shared=l.neighbours?.decide(n,run);if(shared)return shared;
      const outing=l.museum?.visit(n,run);if(outing)return outing;
      if(n===kid&&n.visit>t&&dist(g,n)<16&&!forgetful(n)&&!e.flight&&map.sight(n,g))
        return run('meetGoose',g,'跑来陪鹅玩','call',3);
      if(key==='Fisher'&&n.memory.offer&&items.fish.state==='home')
        return run('treat',1,'挑一条鱼留给鹅','bend',3);
      if(rain||h===5)return;
      if(key==='Baker'){
        switch(kitchen.stage){
          case 'request':return run('fetchFlour',mill,'到磨坊取面粉');
          case 'carry':return run('knead',0,'背面粉回案板');
          case 'dough':return run('stove',1,'送面团入炉','warm',5);
          case 'tray':return run('serve',2,'端可颂去茶桌');
        }
        if(h===2&&kitchen.served!==kitchen.day)return run('serve',2,'端可颂去茶桌');
        if(h===3)return run('teaBreak',bench,'在长椅旁歇脚','rest',7);
      }
      if(key==='Shepherd'&&kitchen.stage==='request'&&!kitchen.bag)
        return run('millBag',mill,'替面包师装面粉','bend',4);
      if(key==='Post'&&kitchen.trayUntil>t&&n.breadRun!==kitchen.day)
        return run('collectBread',shelter,'到面包房取货');
      if(key==='Post'&&n.basket)return run('breadStall',4,'把新面包送到摊位');
      if(key==='Gardener'&&items.sheet.wetUntil>t)return run('hang',items.sheet,'重新晾床单','warm',4);
      if(key==='Gran'&&n.memory.good>n.memory.bad&&dist(g,n)<6&&!e.flight)
        return run('share',g,'在鹅旁撒谷子','cast',3);
      const a=day[key][h];
      if(n.period!==kitchen.day*6+h&&t>8){
        const p=run('daily'+h,a[0],a[1],a[2],4);
        if(p)n.task.period=kitchen.day*6+h;
        return p;
      }
    }
    function applied(n,j){
      const t=clock();
      l.neighbours?.applied(n,j);
      l.commons?.applied(n,j);
      if(j.id==='museum')l.museum?.arrived(n,j);
      if(j.period!=null)n.period=j.period;
      switch(j.id){
        case 'millBag':if(kitchen.stage==='request')kitchen.bag=true;break;
        case 'fetchFlour':
          if(kitchen.stage!=='request')break;
          kitchen.stage='carry';kitchen.flour=kitchen.bag?3:1;kitchen.bag=false;
          if(nearby(n))send('burst',n,'flour',5);break;
        case 'knead':
          kitchen.stage='dough';l.dusted=false;
          if(nearby(n))send('burst',n,'flour',6);break;
        case 'stove':if(kitchen.stage!=='dough')break;kitchen.stage='tray';kitchen.flour=max(0,kitchen.flour-1);break;
        case 'serve':
          if(kitchen.stage==='request')break;
          kitchen.stage='ready';kitchen.served=kitchen.day;kitchen.trayUntil=t+45;
          eco.sow(sites.plates);if(nearby(n))send('sound','chime');break;
        case 'collectBread':n.breadRun=kitchen.day;n.basket=true;break;
        case 'breadStall':n.basket=false;items.bread.wetUntil=0;break;
        case 'hang':items.sheet.wetUntil=0;break;
        case 'treat':
          if(items.fish.state==='home'){
            n.memory.offer=false;n.memory.gift=true;say(n,'这条鱼给你。');send('save');
          }break;
        case 'share':eco.sow(n);send('burst',n,'gold',6);break;
        case 'lookApple':eco.event('grass',n);break;
        case 'meetGoose':if(dist(n,g)<3)send('burst',n,'pink',4);break;
      }
    }
    function tick(){
      const t=clock(),today=Math.floor((t+65)/480);
      if(kitchen.day!==today){
        kitchen.day=today;
        if(kitchen.stage==='ready'&&l.clock<50)kitchen.stage=kitchen.flour?'dough':'request';
      }
      if(items.apple.state==='home')kid.helpUntil=0;
      if(l.rain>.46&&items.roll.state==='home')l.high=max(l.high,2.8);
      if(items.fish.state!=='held')items.fish.given=false;
      if(items.fish.state==='home'&&byKey.Fisher.memory.gift)items.fish.word='收下';
      else if(items.fish.word)delete items.fish.word;
      if(!e.flight&&l.body.brood){
        const a=l.body.brood;
        if(a.warm>.23&&!a.guard&&a.i<2){
          const dog=l.animals.find(p=>p.key==='Dog'&&p.base.z>0);
          dog.inspectNest=a;dog.inspectUntil=t+.44;
        }
      }
    }
    function save(){
      const memories=[];
      for(const [id,n] of all)if(n.memory.events.length)memories.push([id,{...n.memory,events:n.memory.events.slice()}]);
      return {memories,kitchen:{...kitchen},gifted:!!items.fish.given};
    }
    function restore(data){
      if(!data)return;
      if(Array.isArray(data.memories))for(const pair of data.memories){
        if(!Array.isArray(pair))continue;
        const [id,m]=pair,n=all.get(id);
        if(!n||!Array.isArray(m?.events))continue;
        for(const k of ['good','bad','fooled'])if(Number.isSafeInteger(m[k]))n.memory[k]=clamp(m[k],0,1e6);
        n.memory.events=m.events.filter(v=>Number.isFinite(v?.at)&&typeof v.reason==='string').slice(-5);
        n.memory.gift=m.gift===true;n.memory.offer=m.offer===true;
        if(forgetful(n)){
          if(n===byKey.Baker)l.high=35;
          else if(['Farmer','Gardener','Post'].includes(n.key))n.broom=clock()+18;
        }
      }
      const k=data.kitchen;
      if(k&&['ready','request','carry','dough','tray'].includes(k.stage)){
        kitchen.stage=k.stage;kitchen.bag=k.bag===true;
        for(const field of ['day','served','trayUntil','flour'])if(Number.isFinite(k[field]))kitchen[field]=k[field];
      }
      if(data.gifted===true)items.fish.given=true;
    }
    return {kitchen,phase,offend,help,hear,splash,gift,returned,track,observe,spill,decide,applied,tick,save,restore};
  };
})(globalThis.Trail);
