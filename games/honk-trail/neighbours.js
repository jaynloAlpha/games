// Errands have durable milestones. A path or a pose can be interrupted at any time.
(function(T){
  'use strict';
  const {pos,dist}=T,{min,max}=Math;
  const trades=[
    ['Gardener','Kid','Apple','Honey','送熟果','接蜂蜜'],
    ['Traveler','Kid','PropLetter','Parcel','寄枫叶信','收邮包'],
    ['Fisher','Traveler','Trout','Basket','卸鲜鱼','接鱼篓'],
    ['Shepherd','Farmer','Milk','Cheese','送鲜奶','取奶酪'],
    ['Ranger','Shepherd','Lantern','Crate','点矿灯','接矿石'],
    ['Ranger','Gran','Mushroom','Basket','送林菇','收菌筐'],
    ['Baker','Traveler','Cup','PropBread','送热汤','送干粮'],
    ['Gran','Post','Posy','Lantern','送夜花','提灯巡谷']
  ];
  T.neighbours=function({g,l,e,eco,map,items,npcs,sites,send,clock,resume,setHome}){
    const {angle,turn}=T;
    const by=Object.fromEntries(npcs.map(n=>[n.key,n]));
    const {Kid,Gran,Shepherd,Baker,Farmer}=by;
    const day=()=>Math.floor((clock()+65)/480),rain=()=>l.rain>.46||l.weather==='小雨';
    const say=(n,s)=>{if(dist(g,n)<9)send('say',n,s);};
    const show=(p,tone,sound)=>{if(dist(g,p)<13){send('burst',p,tone,6);if(sound)send('sound',sound);}};
    const table={...pos(-18.51,15.46),word:'送食材',neighbour:'pantry',range:2.15};
    const seat={...pos(15.69,18.88),word:'赴约',neighbour:'tea',range:1.66};
    const meal={day:-1,water:0,milk:0,fruit:0,baked:false,packed:false,delivered:false,
      feast:false,helper:false,visits:0,invite:-1,shared:-1,guide:-1,shown:-1};
    // 0 still needed, 1 carried by a villager, 2 put down on the bakery table.
    const stage={pail:['water',0],pour:['water',1],dairy:['milk',0],bringMilk:['milk',1],
      orchard:['fruit',0],bringFruit:['fruit',1]};
    const ingredients={milk:'milk',apple:'fruit',pear:'fruit',berry:'fruit'};
    const recipe=()=>meal.water===2&&meal.milk===2&&meal.fruit===2;
    const trusted=n=>n.memory.good>n.memory.bad;
    function begin(){
      if(meal.day===day())return;
      Object.assign(meal,{day:day(),water:0,milk:0,fruit:0,baked:false,packed:false,
        delivered:false,feast:false,helper:false});
    }
    function decide(n,run){
      begin();
      if(n===Farmer&&stray.phase==='garden'&&!stray.called)
        return run('whistleDog',garden,'吹哨叫牧犬','call',2.2,true);
      if(rain()||l.clock>=387)return;
      const nest=l.body.broods[meal.guide];
      if(n===Kid&&nest?.hatched&&meal.shown!==day()&&trustedEnough()&&dist(g,n)<9&&!e.flight){
        if(dist(g,nest)<3.4)return run('showChick',nest,'蹲下看小家伙','bend',4);
        // Walk a short leg, then wait for the goose to catch up.
        if(dist(g,n)>5.6||dist(n,nest)<1.45)return run('beckon',n,'招手等鹅','call',2);
        const path=map.path(n,nest,true),p=path[0];
        if(p){
          const k=min(1,4.1/max(.1,dist(n,p)));
          return run('toChick'+(n.leg||0),pos(n.x+(p.x-n.x)*k,n.z+(p.z-n.z)*k),'带鹅去看雏鸟','call',1.6);
        }
      }
      if(n===Gran&&meal.invite===day()&&meal.shared!==day()&&dist(g,seat)<6)
        return run('host',seat,'招呼小鹅喝茶','call',6);
      if(n===Shepherd&&l.social.kitchen.stage!=='request'&&!stray.phase){
        if(!meal.milk)return run('dairy',sites.trough,'装一壶鲜奶');
        if(meal.milk===1)return run('bringMilk',table,'送奶到面包房');
      }
      if(n!==Baker||l.social.kitchen.stage!=='ready')return;
      if(!meal.water)return run('pail',sites.pump,'提一桶清水');
      if(meal.water===1)return run('pour',table,'把水倒入面盆');
      if(!meal.fruit)return run('orchard',items.apple.home,'去果园挑果子');
      if(meal.fruit===1)return run('bringFruit',table,'背果篮回厨房');
      if(recipe()&&!meal.baked)return run('fruitPie',1,'烤鲜奶果派','warm',5.3);
      if(meal.baked&&!meal.delivered&&l.clock>=245){
        if(!meal.packed)return run('packPie',table,'装好送给婆婆的点心');
        return run('supper',seat,'给婆婆送晚饭','bend',4);
      }
    }
    function trustedEnough(){return Kid.memory.bad<=Kid.memory.good;}
    function applied(n,j){
      begin();
      if(j.id==='whistleDog'&&stray.phase==='garden'){callDog();return;}
      if(rain()||l.clock>=387)return;
      const step=stage[j.id];
      if(step&&meal[step[0]]===step[1]){
        meal[step[0]]++;show(n,step[0]==='water'?'blue':'gold');
        if(j.id==='bringMilk')say(n,meal.visits?'老规矩，给她多留一份。':'今天的鲜奶到了。');
      }else if(j.id==='fruitPie'&&recipe()){
        meal.feast=!!(l.legacy.festival.active||l.feastTime>0);
        meal.baked=true;show(n,'flour','chime');
      }else if(j.id==='packPie'&&meal.baked)meal.packed=true;
      else if(j.id==='supper'&&meal.packed&&!meal.delivered){
        meal.delivered=true;meal.visits++;meal.packed=false;
        if(meal.helper||trusted(Gran))meal.invite=day();
        show(seat,'pink','chime');say(n,meal.invite===day()?'婆婆给你也留了一份！':'晚饭放在门口啦。');
        send('save');
      }else if(j.id==='showChick'&&dist(g,n)<4){
        meal.shown=day();show(n,'pink','chirp');say(n,'看，它会自己找吃的了！');
      }else if(j.id.startsWith('toChick')){n.leg=((n.leg||0)+1)%6;say(n,'小家伙在这边！');}
    }
    function parcel(n){
      if(n.carrying||n.mode!=='walk'&&n.mode!=='work')return;
      if(n.basket)return 'Basket';
      if(n===Baker){
        if(l.social.kitchen.stage==='tray')return 'Croissant';
        if(l.social.kitchen.stage==='carry')return 'Basket';
        if(meal.packed)return meal.feast?'Croissant':'Pie';
        if(meal.water===1)return 'Can';
        if(meal.fruit===1)return 'Apple';
      }
      if(n===Shepherd&&meal.milk===1)return 'Milk';
    }
    function actions(out){
      if(e.flight||e.roof.on)return;
      const part=ingredients[g.holding?.id];
      if(part&&meal[part]!==2&&dist(g,table)<8)out.push(table);
      if(!g.holding&&meal.invite===day()&&meal.shared!==day()&&dist(g,seat)<8)out.push(seat);
      const r=routes[e.towns.street?.b.i];
      if(!g.holding&&r&&present(r)&&dist(g,r.door)<8)out.push(r.door);
    }
    function use(p){
      if(p.neighbour==='door')return collect(p);
      if(p===table){
        const it=g.holding,key=ingredients[it?.id];
        if(!key||meal[key]===2)return;
        meal[key]=2;meal.helper=true;g.holding=null;g.peck=.36;
        const owner=it.owner;
        if(owner.focus===it&&!owner.carrying)resume(owner);
        setHome(it);l.social.help(Baker,'recipe-'+key);
        show(p,'gold','drop');say(Baker,'正好缺这一味！');
      }else if(p===seat&&meal.invite===day()&&meal.shared!==day()){
        meal.shared=day();g.peck=.67;g.full=clock()+15;eco.sow(seat);
        show(seat,'pink','chime');Gran.thanks=clock()+4;say(Gran,'下次再来呀。');
        l.social.help(Gran,'guest');
      }
    }

    // A distracted keeper leaves a gate ajar. Only the adventurous ewe strays.
    const ewe=l.animals.find(a=>a.key==='Sheep'),dog=l.animals.find(a=>a.key==='Dog'&&a.base.z<0);
    const bed=eco.beds[3],garden=map.near(bed,true),stray={phase:'',step:0,dogStep:3,day:-1,called:false,led:false,elapsed:0};
    const gossip={source:'',day:-1,heard:'',at:0};
    let nextTalk=0;
    function record(n,reason,delta,item){
      begin();
      if(reason==='nest'){
        const i=l.body.broods.findIndex(a=>a.hatched&&a.i<2&&dist(a,g)<4);
        if(i>=0){meal.guide=i;meal.shown=-1;}
      }
      if(n===Gran&&delta>0&&trusted(Gran)&&Gran.memory.good>=2&&meal.shared!==day())meal.invite=day();
      if(delta>=0||n!==by[n.key])return;
      if(n.memory.bad>n.memory.good+1)Object.assign(gossip,{source:n.key,day:day(),heard:'',at:clock()});
      if(n===Shepherd&&reason==='theft'&&item&&stray.day!==day()&&!stray.phase&&!l.fold&&!l.active('returning')){
        Object.assign(stray,{phase:'out',step:0,dogStep:3,day:day(),called:false,led:false,elapsed:0});
        map.fold.open=true;ewe.plan=0;show(ewe,'leaf','baa');
      }
    }
    function callDog(){
      stray.phase='drive';stray.called=true;say(Farmer,'小白，来菜园！');show(Farmer,'leaf','bark');
    }
    // The pen latch and the pump lane are narrower than a grid cell at the
    // corners. Follow the same clear waypoints on the return trip.
    const lane=[[-20,-17.24],[-20,-15.6],[-19.21,-15.58],[-17.43,-11.4],[-14.94,-10.15],[-14.74,-6.34],[-15.43,-3.18],[-17.48,-2.93],[-17.5,1.67],[-16.5,2.5]].map(([x,z])=>pos(x,z));
    function along(a,home){
      let step=Math.max(0,min(lane.length-1,Math.floor(a===ewe?stray.step:stray.dogStep)));
      // Approach the latch head-on. A diagonal shortcut can just graze its
      // rounded corner between path samples and strand the ewe at the post.
      if(home&&step>0&&(step>1||dist(a,lane[1])<.18)&&map.clear(a,lane[step-1],true))step--;
      if(!home&&step<lane.length-1&&dist(a,lane[step])<.21)step++;
      if(step!==(a===ewe?stray.step:stray.dogStep))a.plan=0;
      if(a===ewe)stray.step=step;else stray.dogStep=step;
      return lane[step];
    }
    function animal(a,go){
      if(!stray.phase)return;
      if(a===ewe){
        if(stray.phase==='home')return go('rejoin',along(a,true),2.7,0);
        return go(stray.phase==='out'?'escape':'nibble',along(a,false),2.26,0);
      }
      if(a===dog){
        if(stray.phase==='drive')return go('drive',along(a,false),3.98,0);
        if(stray.phase==='home'&&stray.called)return go('escort',stray.dogStep>3?along(a,true):dog.base,3.34,0);
        if(!rain()&&stray.phase!=='home'){
          const print=l.prints.find(p=>p.mud&&p.t>(a.sniffed??-1)&&clock()-p.t<6&&dist(p,a)<7);
          if(print){
            if(dist(a,print)<.65)a.sniffed=print.t;
            return go('sniff',print,2.9,0);
          }
        }
        return go('guard',a.base,1.82,0);
      }
    }
    function roundUp(dt){
      if(!stray.phase)return;
      stray.elapsed+=dt;
      map.fold.open=true;
      if(stray.phase==='out'&&dist(ewe,garden)<1.04){
        stray.phase='garden';bed.damage=max(bed.damage,.61);bed.fruit=0;
        Farmer.nextChoice=0;show(ewe,'leaf','baa');
      }
      if(stray.phase!=='home'){
        const behind=g.z>ewe.z+.1&&dist(g,ewe)<2.7;
        if(ewe.z>-15.42&&!e.flight&&e.roof.y===null&&behind&&(g.honk>.26||g.quiet)){
          stray.led=true;stray.phase='home';show(ewe,'pink','baa');
        }else if(l.active('returning')||stray.phase==='drive'&&dist(ewe,dog)<2.51||stray.elapsed>48)
          stray.phase='home';
        else if(stray.phase==='garden'&&stray.elapsed>26)callDog();
      }
      if((stray.phase==='home'&&ewe.z< -16.81)||stray.elapsed>75){
        stray.phase='';
        if(stray.led&&ewe.z< -16.81){
          l.social.help(Shepherd,'roundUp');say(Shepherd,'多亏你把它带回来了！');show(ewe,'pink','chime');
        }
      }
    }
    function warn(){
      const from=gossip.source&&by[gossip.source];
      if(!from||gossip.heard||day()-gossip.day>1||clock()-gossip.at<2||from.focus||from.memory.bad<=from.memory.good)return;
      const to=npcs.find(n=>n!==from&&!n.focus&&dist(n,from)<4&&map.sight(n,from));
      if(!to)return;
      gossip.heard=to.key;say(from,'当心那只红围巾。');
      from.thanks=clock()+1.4;to.alert=12;
      if(to===Baker)l.high=max(l.high,24);
      if(['Farmer','Post','Gardener'].includes(to.key))to.broom=clock()+18;
    }
    function tick(dt){
      begin();roundUp(dt);
      if(day()-gossip.day>1)gossip.source='';
      if(gossip.source&&!gossip.heard&&clock()>=nextTalk){warn();nextTalk=clock()+.53;}
      if(meal.invite===day()&&meal.shared!==day()&&dist(g,seat)<5&&dist(Gran,seat)<4&&Gran.invited!==day()){
        Gran.invited=day();Gran.thanks=clock()+3;say(Gran,'过来一起吃呀！');
      }
    }

    // Two neighbours leave their own porches, meet at the local landmark, and
    // return separately. Don't advance a handshake while either partner is away.
    const routes=e.towns.streets.map(({b,neighbours})=>{
      const i=b.i,p=b.market,trade=trades[i];
      const pair=[0,1].map(j=>neighbours.filter(n=>n.key===trade[j])
        .sort((u,v)=>dist(u.path[0],p)-dist(v.path[0],p))[0]);
      const spots=pair.map((n,j)=>map.near(pos(p.x+(j?1:-1)*.85,p.z+.92),true));
      const [porch,road]=pair[1].path,face=angle(porch,road);
      const side=i===2?-1.19:1.19;
      const doorstep=pos(porch.x+side*Math.cos(face),porch.z-side*Math.sin(face));
      const door={x:doorstep.x,z:doorstep.z,word:'做客',range:1.58,neighbour:'door',i,
        material:[2,1,3,1,0,0,3,2][i],message:[
          '尝一口刚榨的蜜柚汁','给远方的朋友盖上枫叶邮戳','喝一碗码头鱼汤','分一块新做的奶酪',
          '矿工把旧枕木削成小木条','喝一盅热菌汤','捧着热面包暖暖翅膀','月下的花灯亮了'
        ][i]};
      return {i,p,pair,spots,trade,door,received:false,stage:'idle',day:-1,delivered:false,rounds:0,wait:0};
    });
    function assist(p){
      const r=routes[p.i];
      if(r?.p!==p)return;
      // A favour for one partner is remembered by the household receiving it.
      l.social.help(r.pair[0],'workshop');
      r.pair[1].react=0;
    }
    function welcome(r){
      const [a,b]=r.pair;
      return !r.received&&(e.lit.has(r.p.id)||trusted(a)||trusted(b))&&
        b.memory.bad<=b.memory.good&&a.memory.bad<=a.memory.good;
    }
    function present(r){return r.rounds>0&&welcome(r);}
    function collect(p){
      const r=routes[p.i];if(!r||r.door!==p||!present(r)||g.holding)return;
      r.received=true;g.peck=.51;g.full=clock()+14;
      l.home.stock[p.material]=min(9999,l.home.stock[p.material]+1);
      l.social.help(r.pair[1],'porch');show(p,'pink','chime');
      send('field',p.message+' · '+l.home.names[p.material]+'带回鹅窝',2.6);
    }
    function destination(r,j){
      return r.stage==='meet'?r.spots[j]:r.pair[j].path[0];
    }
    function assign(r){
      r.pair.forEach((n,j)=>{
        n.delivery=r.stage==='idle'?null:{r,j};n.lane=null;n.k=0;n.wait=0;n.bundle=null;
      });
    }
    function district(hub,dt){
      const r=routes[hub.b.i];
      if(r.stage==='idle'){
        if(r.day===day()||dist(r.p,g)>24||e.flight||rain()&&![2,6].includes(r.i)||l.clock>=387&&r.i!==7)return;
        r.stage='load';r.day=day();r.delivered=false;assign(r);
      }
      if(rain()&&![2,6].includes(r.i)){r.wait=0;return;}
      const ready=r.pair.every((n,j)=>!n.react&&!(n.pet?.lostUntil>e.age)&&dist(n,destination(r,j))<.22);
      if(!ready||g.honk>.34&&dist(g,r.p)<5&&!e.flight){r.wait=0;return;}
      r.wait+=dt;
      if(r.wait<(r.stage==='meet'?2.1:1.12))return;
      r.wait=0;
      if(r.stage==='load')r.stage='meet';
      else if(r.stage==='meet'){
        r.stage='return';r.delivered=true;
        show(r.p,'gold',r.i===4?'clatter':'chime');
        if(welcome(r))say(r.pair[1],'跟我回家坐坐吧！');
        else if(r.rounds)say(r.pair[1],'明天也在这儿见！');
      }else{
        r.stage='idle';r.rounds++;
        show(r.pair[1],'pink');
        if(present(r))say(r.pair[1],'给你留在门口啦。');
      }
      assign(r);send('save');
    }
    function worker(n,dt,steer){
      if(!n.delivery)return false;
      const {r,j}=n.delivery,target=destination(r,j),exchange=r.stage==='meet';
      n.bundle=exchange&&!j?r.trade[2]:r.stage==='return'&&j?r.trade[3]:null;
      n.wave=false;n.work=false;n.speed=0;
      n.activity=r.stage==='load'?'回家备货':exchange?r.trade[4+j]:j?'送货上门':'收工回家';
      if(n.react>0||rain()&&![2,6].includes(r.i)){
        n.activity=n.react?'护住货物':'等雨停';n.wave=!!n.react;
        if(n.react)n.yaw=turn(n.yaw,angle(n,g),min(1,dt*5));
        return true;
      }
      if(r.stage==='return'&&j&&welcome(r)&&dist(n,g)<8&&dist(n,g)>4.5&&dist(n,target)>1){
        n.yaw=turn(n.yaw,angle(n,g),min(1,dt*5));
        // Pause briefly at a turn, then carry on if the goose wanders off.
        if(!(n.called>clock())){n.called=clock()+9;n.pause=clock()+1.8;}
        if(n.pause>clock()){n.activity='回头招呼客人';n.wave=true;return true;}
      }
      if(dist(n,target)<.13){
        const peer=r.pair[1-j];
        n.work=r.wait>0;n.wave=exchange&&!n.work&&!n.bundle&&dist(n,peer)<8;
        if(exchange)n.yaw=turn(n.yaw,angle(n,peer),min(1,dt*5));
        return true;
      }
      if(!n.lane?.length){
        if(n.retry>clock())return true;
        n.lane=map.path(n,target,true);n.retry=clock()+.75;
      }
      if(n.lane.length&&steer(n,n.lane[0],(n.key==='Gran'?1.12:1.6)+(n.bundle?0:.21),dt)<.04)n.lane.shift();
      return true;
    }
    function save(){
      const point=n=>pos(n.x,n.z);
      return {meal:{...meal},stray:{...stray,ewe:stray.phase?point(ewe):null,dog:stray.phase?point(dog):null},gossip:{...gossip},
        routes:routes.map(r=>({day:r.day,stage:r.stage,delivered:r.delivered,received:r.received,rounds:r.rounds,
          positions:r.stage==='idle'?null:r.pair.map(point)}))};
    }
    function restore(data){
      if(!data)return;
      function fields(obj,saved){
        for(const key of Object.keys(obj)){
          const value=saved?.[key];
          if(typeof value===typeof obj[key]&&(typeof value==='boolean'||Number.isFinite(value)))obj[key]=value;
        }
      }
      function place(n,q){
        if(Number.isFinite(q?.x)&&Number.isFinite(q.z)&&dist(n,q)<96&&!map.blocked(q.x,q.z,true))
          Object.assign(n,pos(q.x,q.z));
      }
      fields(meal,data.meal);fields(gossip,data.gossip);
      for(const key of ['source','heard'])if(npcs.some(n=>n.key===data.gossip?.[key]))gossip[key]=data.gossip[key];
      if(gossip.heard&&day()===gossip.day)by[gossip.heard].alert=6;
      const v=data.stray;fields(stray,v);
      if(['out','garden','drive','home'].includes(v?.phase)){
        stray.phase=v.phase;map.fold.open=true;place(ewe,v.ewe);place(dog,v.dog);
      }
      for(const r of routes){
        const d=data.routes?.[r.i];
        if(!['idle','load','meet','return'].includes(d?.stage))continue;
        fields(r,d);r.stage=d.stage;
        if(r.stage!=='idle'){r.pair.forEach((n,j)=>place(n,d.positions?.[j]));assign(r);}
      }
    }
    begin();
    return {tick,record,decide,applied,animal,parcel,meal,stray,gossip,seat,table,actions,use,
      routes,assist,present,district,worker,save,restore};
  };
})(globalThis.Trail);
