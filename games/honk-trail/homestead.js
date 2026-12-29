// Home layout and travelling companions belong to one save. A placement
// is a transaction: keep the old position and stock until the bill lets go.
(function(T){
  'use strict';
  const {dist,clamp,pos}=T,W=T.wild,{sin,cos,PI,abs,min,max}=Math;
  const projects=[
    ['bell','竹风铃',.39,[1,0,0,1]],
    ['mat','野餐垫',.84,[0,1,1,0]],
    ['pool','睡莲浅池',1.03,[2,0,2,0]],
    ['shed','芦顶小棚',1.38,[3,2,0,1]],
    ['perch','动物歇脚架',.74,[2,0,0,1]],
    ['shop','水车织机',.87,[2,1,0,0]],
    ['patio','湖边露台',1.18,[3,1,1,0]],
    ['pier','钓鱼木栈桥',1.04,[2,0,0,1]],
    ['channel','引水浅溪',.88,[1,0,1,0]],
    ['hutch','长耳兔舍',.81,[2,1,0,0]],
    ['duckhouse','水鸟小屋',.88,[1,1,1,0]],
    ['den','鹅窝秘藏室',1.16,[3,2,1,0]]
  ];
  const names=['树枝','布料','花朵','绒羽'];
  const talents=['授粉催花','寻羽辨音','汲水寻宝','召回离群羊','掘矿推石','钻缝安抚','试冰探雪','循光辨星'];
  const tunes=['原声','沉钟引','石磬调','暮钟和鸣'];
  const coats=['白羽','金梢','翠翼','暮霞'];
  T.homestead=function({g,l,e,eco,map,npcs,resume,mode,sites,clock,send,complete}){
    const h={names,projects,talents,tunes,coats,layout:[],stock:[0,0,0,0],held:null,tune:0,coat:0,
      invite:-1,visitor:null,repaired:false,grip:0,flutter:0,spin:0};
    const nest=sites.nest,wheel=h.wheel={...pos(-10.35,22.87),id:'mill-wheel',homeAct:'wheel',word:'修水车',range:1.07,h:.91};
    const say=msg=>send('field',msg,2.4),save=()=>send('save'),noise=k=>send('sound',k);
    const changed=(p,kind='leaf')=>{g.peck=.36;noise('pick');send('burst',p,kind,6);save();};
    const sources=h.sources=[],used=new Set();
    const add=(i,p,word,count=1)=>sources.push({...p,id:'forage'+sources.length,i,word,count,range:1.18,h:.35,homeAct:'gather'});
    // Interaction anchors are on real trees, flower beds, cloth racks and
    // nesting places. Windfall and freshly cut flowers renew the next day.
    for(const q of map.decor)if(q.model.startsWith('Tree')&&abs(q.x)<32&&abs(q.z)<23){
      const at=map.near(pos(q.x+.61,q.z+.63),true);
      if(at&&dist(q,at)<1.85)add(0,at,'捡枝');
    }
    for(const b of eco.beds)if(b.region===undefined||b.i%2===0)add(2,{x:b.x,z:b.z,iBed:b.i},'剪花');
    add(0,pos(-14.7,23.2),'捡枝',2);
    h.bundle=sources.at(-1);
    add(1,pos(-21.1,22.6),'取布',2);
    h.line=sources.at(-1);
    add(1,pos(-22.73,16.86),'取布',2);
    add(3,pos(-13.74,21.03),'拾绒',2);
    h.down=sources.at(-1);
    add(3,pos(-3.04,20.58),'拾绒');
    add(2,pos(-14.93,21.54),'剪花',2);
    h.flowers=sources.at(-1);
    const day=()=>Math.floor((clock()+65)/480);
    let lastDay=day();
    const yard=h.yard=(x,z)=>x>=-23.14&&x<=-10.93&&z>=18.15&&z<=26.12;
    const built=id=>h.layout.find(q=>q.key===id);
    const ownsPart=()=>l.memories.has('cave-0-3')||e.explore.samples.has(29)||[...e.explore.samples].filter(k=>k%6===5).length>=2;
    const learned=i=>[true,l.stories.basin.visited,l.stories.snow.visited,e.cave.done(1)][i];
    const unlocked=i=>[true,e.plumes.size>=3,e.explore.samples.has(13)||e.plumes.size>=12,e.explore.samples.has(37)||e.plumes.size>=32][i];
    const gifts=['souvenir26','souvenir02','souvenir61','souvenir40','souvenir13','souvenir54','souvenir50','souvenir23'];
    const guestOK=i=>e.towns.all[i]?.stage===2||l.memories.has(gifts[i]);
    function recipe(key){
      const project=projects.find(p=>p[0]===key);
      if(project)return {key,label:project[1],radius:project[2],cost:project[3],kind:'build'};
      if(l.memories.has(key)&&l.find(key)){
        const q=l.find(key);
        return {key,label:q.label,shape:q.shape,radius:.37,kind:'keepsake'};
      }
      if(/^plant\d+$/.test(key)){
        const token=Number(key.slice(5)),i=Math.floor(token/6);
        if(e.explore.samples.has(token)&&[0,2].includes(token%6)&&i<8)
          return {key,label:W.album.plants[i][token%6],i,cap:token%6===0,radius:.47,kind:'plant'};
      }
    }
    function afford(r){return !r.cost||built(r.key)||r.cost.every((n,i)=>h.stock[i]>=n);}
    function begin(key){
      const r=recipe(key);
      if(!r||!afford(r)||g.holding||g.minnow||e.flight||e.cave.active||l.rooms?.active||dist(nest,g)>13)return false;
      h.held={...r,yaw:built(key)?.yaw||0};g.route=[];g.peck=.29;noise('pick');
      preview();return true;
    }
    const hedges=map.decor.filter(q=>q.model==='Hedge'&&dist(nest,q)<15);
    function valid(r){
      const {x,z,radius:a}=r;
      if(!yard(x,z)||dist(nest,r)>12.94||dist(nest,r)<a+1.26||dist(wheel,r)<a+.71||map.blocked(x,z,true,a*.7))return false;
      if(dist(h.line,r)<a+.44||dist(h.bundle,r)<a+.22||dist(l.nature.roost,r)<a+.45||dist(l.nature.berries,r)<a+.55)return false;
      if(r.key==='pier'&&hedges.some(q=>dist(q,r)<a+1.21))return false;
      if(h.layout.some(q=>q.key!==r.key&&dist(r,q)<a+q.radius+.11))return false;
      for(let i=0;i<8;i++){
        const u=x+a*sin(i*PI/4),v=z+a*cos(i*PI/4);
        if(map.wet(u,v)||abs(T.land(u,v)-T.land(x,z))>.34)return false;
      }
      return true;
    }
    function preview(){
      const r=h.held;if(!r)return;
      const reach=.88+r.radius*.72;
      r.x=g.x+reach*sin(g.yaw);r.z=g.z+reach*cos(g.yaw);r.ok=valid(r);
    }
    function rotate(){
      if(!h.held)return;
      h.held.yaw=(h.held.yaw+PI/4)%(2*PI);noise('knock');
    }
    function store(key){
      const index=h.layout.findIndex(q=>q.key===key);
      if(index!==-1){
        const r=h.layout.splice(index,1)[0];
        if(r.cost)r.cost.forEach((n,i)=>h.stock[i]+=n);
      }
      h.held=null;
    }
    function drop(){
      preview();
      const r=h.held;if(!r)return;
      if(dist(g,nest)<1.17){store(r.key);changed(nest);say('已收回鹅窝');return;}
      if(!r.ok){say('沿湖往西找块空地，回窝可以收起。');return;}
      store(r.key);
      if(r.cost)r.cost.forEach((n,i)=>h.stock[i]-=n);
      const slot=l.slots.indexOf(r.key);
      if(slot>=0)l.slots[slot]=null;
      h.layout.push({...r,id:'yard-'+r.key,homeAct:'pick',range:max(1.36,r.radius+.72),word:'搬动',h:.43});
      if(r.kind==='keepsake')complete('nest');
      if(r.key==='bell')noise('chime');
      if(r.kind==='build')send('reward','home',3,{at:r});
      changed(r,'gold');
    }
    // Walk the invited resident here. Festival seating, errands and
    // emergencies take priority over an informal visit.
    const welcome=h.welcome={id:'welcome',homeAct:'welcome',word:'招待',h:1.02,range:1.47};
    function visit(n,dt,follow){
      const invited=npcs[l.notebook.guest]===n&&dist(g,nest)<17&&!n.focus&&!n.carrying&&
        !n.flinch&&!n.task?.errand&&!n.seat&&(n.mode==='walk'||n.mode==='work')&&g.holding?.owner!==n;
      if(!invited){
        if(n.visiting){
          n.visiting=null;
          if(!n.focus&&!n.carrying&&!n.seat&&(n.mode==='work'||n.mode==='walk'))resume(n);
        }
        return false;
      }
      if(!n.visiting){
        if(n.retryVisit>clock())return false;
        const host=built('patio')||built('mat')||nest,seat=map.near(pos(host.x-1.49,host.z+.71),true);
        if(!seat)return false;
        n.task=n.activity=null;
        mode(n,'walk',24,seat);
        n.visiting=seat;
      }
      if(n.route.length){
        follow(n,dt,2.57,true);
        if((n.timer-=dt)>0)return true;
      }
      if(dist(n,n.visiting)>.78){
        n.retryVisit=clock()+5;n.visiting=null;resume(n);return false;
      }
      if(n.mode!=='work'){mode(n,'work',8);n.thanks=clock()+2.31;}
      n.yaw=T.turn(n.yaw,T.angle(n,dist(n,g)<3?g:nest),min(1,dt*5));n.speed=0;
      return true;
    }
    function actions(list){
      if(e.flight||e.roof.y!==null||l.ride||h.held)return;
      for(const p of sources){
        if(abs(g.x-p.x)>3||abs(g.z-p.z)>3||used.has(p.id))continue;
        if(p.i===2&&p.iBed!==undefined&&eco.beds[p.iBed]?.open<.35)continue;
        list.push(p);
      }
      if(dist(nest,g)>13)return;
      const guest=npcs[l.notebook.guest];
      if(guest?.visiting&&guest.mode==='work'&&!guest.posed){
        welcome.x=guest.x;welcome.z=guest.z;welcome.word='招待'+guest.name;list.push(welcome);
      }
      wheel.word=h.repaired?'拨水车':'修水车';
      list.push(wheel);
      for(const q of h.layout)if(!list.some(p=>p.museum&&p.x===q.x&&p.z===q.z)){
        q.word=({den:'进秘藏室',pier:'撒鱼饵',channel:'引水',hutch:'唤兔子',duckhouse:'唤水鸟'})[q.key]||'搬动';
        list.push(q);
      }
    }
    function use(q){
      if(q===welcome){
        const i=l.notebook.guest,n=npcs[i];
        if(!n?.visiting||dist(n,g)>1.68)return;
        n.thanks=clock()+2.26;
        const gift=[3,1,0,1,2,3,0,0,2,3][i];
        if(h.greeted!==day()){
          h.greeted=day();h.stock[gift]++;l.social.help(n,'visit');
          say(n.name+'带来了'+names[gift]+'。');
        }else say(n.name+'和你一起看了一会儿湖。');
        l.notebook.note('visit'+i,'湖边来客 · '+n.name,'在芦苇鹅窝招待了'+n.name);
        changed(n,'gold');return;
      }
      if(q.homeAct==='pick'){
        if(q.key==='den'){l.rooms.enter(l.rooms.rooms.den);return;}
        if(q.key==='pier'){eco.sow(q);e.fauna.welcome=clock()+34;h.fishing=clock()+11;changed(q,'blue');return;}
        if(q.key==='channel'){l.body.water=1;for(const a of Object.values(l.museum.plants))a.water=1;changed(q,'blue');return;}
        if(q.key==='hutch'||q.key==='duckhouse'){h[q.key]=clock()+28;noise(q.key==='hutch'?'rustle':'paddle');changed(q);return;}
        begin(q.key);return;
      }
      if(q.homeAct==='wheel'){
        if(!h.repaired&&!ownsPart()){say('轴心空了。找水宫铜轴、熔铜片，或两块遗址碎陶。');return;}
        if(!h.repaired){h.repaired=true;send('reward','home',4,{at:q});send('portrait','旧渡口 · 水车初转');}
        if(built('shop')&&h.stock[2]&&l.almanac.spun!==l.almanac.day){
          l.almanac.spun=l.almanac.day;h.stock[2]--;h.stock[1]++;
          say('织机用一朵花染出了一匹'+['桃粉','湖青','枫红','霜白'][l.almanac.quarter]+'布');noise('stamp');
        }
        h.spin=9;e.wind=max(35,e.wind);changed(wheel,'blue');noise('paddle');return;
      }
      if(used.has(q.id))return;
      used.add(q.id);h.stock[q.i]+=q.count;changed(q,q.i===3?'flour':'leaf');
      say(names[q.i]+' × '+h.stock[q.i]+'　带回芦苇鹅窝');
    }
    function choose(type,i){
      if(type==='song'&&learned(i)){h.tune=i;if(i)send('melody',i);else noise('honk');}
      else if(type==='coat'&&unlocked(i)){h.coat=i;noise('wings');}
      else if(type==='invite'&&guestOK(i)){h.invite=h.invite===i?-1:i;h.visitor=null;noise('chirp');}
      else return false;
      save();return true;
    }
    function call(long){
      if(long&&h.tune)send('melody',h.tune);
      const bell=built('bell');
      if(bell&&dist(g,bell)<4){h.flutter=2;noise('chime');}
      if(h.visitor&&dist(g,nest)<8){h.visitor.wave=2.1;noise('chirp');}
      if(!e.flight&&e.towns.buddy>=0)signal(e.towns.buddy);
    }
    function signal(i){
      const f=e.explore,ice=l.nature.pond,q=l.stories.snow,b=l.stories.basin;
      const task=e.road.request(i);
      if(task){h.job={...task,i,until:clock()+7};return;}
      const near=(list,test,range=10)=>list.filter(p=>dist(p,g)<range&&test(p)).sort((a,b)=>dist(g,a)-dist(g,b))[0];
      let target;
      if(i===0)target=near(eco.beds,p=>p.damage<.3&&p.water>.1);
      if(i===1)target=near(e.floats,p=>!e.plumes.has(p.id),11);
      if(i===2&&dist(g,b.lake)<13&&!b.method)target=b.otter;
      if(i===3)target=near(l.animals,a=>a.key==='Sheep',14);
      if(i===5&&!map.hatch.open&&dist(g,l.body.hatch)<7)target=l.body.hatch;
      if(i===6){
        if(dist(g,ice)<11){target=ice;h.grip=9;}
        else if(dist(g,q.walls[2])<14&&!q.method)target=q.walls.find(w=>w.i<2&&!(q.hits&(1<<w.i)))||q.walls[2];
      }
      if(!target)target=near(f.finds,p=>!f.samples.has(p.token)&&
        (i===2?p.wet:i===7?l.clock>330&&p.k===3:p.k===[2,1,-1,-1,4,5,-1,-1][i]));
      if(!target)return;
      h.job={i,target,until:clock()+7};
      send('burst',target,'gold',4);
    }
    function assist(a,i,dt,steer){
      const j=h.job;
      if(!j||i!==j.i||clock()>j.until||dist(g,j.target)>13){h.job=null;return false;}
      const p=j.target;
      if(j.site&&(j.site!==e.road.current||j.site.done)){h.job=null;return false;}
      if(steer(a,p,3.86,dt)>.53)return true;
      h.job=null;a.nod=.59;send('burst',p,'leaf',6);
      if(j.site)e.road.help(j);
      else if(p===l.body.hatch){
        map.hatch.open=true;l.body.grip=null;l.body.pull=0;noise('clatter');save();
      }else if(p.token!==undefined)e.explore.collect(p);
      else if(i===0){p.pollen=1;p.water=max(p.water,.73);p.fruit=1;noise('petal1');}
      else if(i===1&&!e.plumes.has(p.id)){e.plumes.add(p.id);e.wind=max(14,e.wind);send('reward','plume',2,{at:p});save();}
      else if(i===2){p.follow=14;noise('paddle');}
      else if(i===3){
        for(const sheep of l.animals)if(sheep.key==='Sheep')sheep.plan=0;
        l.fold=0;map.fold.open=true;l.effects.returning=clock()+9;noise('bark');
      }else if(i===6){
        if(p.i<2)l.stories.snow.echoes.push({w:p,d:dist(p,g),delay:.41,heard:true});
        noise('rustle');send('burst',p,'flour',9);
      }
      return true;
    }
    function tick(dt){
      if(day()!==lastDay){used.clear();lastDay=day();}
      if(h.held){
        if(dist(g,nest)>13||g.holding||g.minnow||e.flight||l.ride)h.held=null;
        else preview();
      }
      h.grip=max(0,(h.grip||0)-dt);h.spin=max(0,h.spin-dt);h.flutter=max(0,h.flutter-dt);
      if(h.repaired&&h.spin)for(const p of eco.beds)p.water=min(1,p.water+dt*.094);
      if(dist(g,nest)>17){h.resting=false;h.visitor=null;return;}
      const pond=built('pool'),mat=built('mat'),shed=built('shed');
      if(pond&&dist(g,pond)<.97){l.body.mud=0;l.body.water=1;e.road.heat=0;}
      h.resting=!!(mat&&dist(g,mat)<.89||shed&&dist(g,shed)<1.03);
      if(h.resting&&g.speed<.05&&!g.honk)g.snooze=clock()+.29;
      if(h.invite<0||e.towns.buddy===h.invite){h.visitor=null;return;}
      const a=h.visitor??={x:-17.7,z:22.9,stride:0,yaw:1,wave:0};
      a.wave=max(0,a.wave-dt);
      const goal=a.wave?g:l.rain>.31&&shed?shed:h.invite===2&&pond?pond:mat||nest;
      const t=clock()*.58;
      const radius=a.wave?1.23:goal===nest?1.53:.41;
      const point=pos(goal.x+sin(t)*radius,goal.z+cos(t)*radius);
      const gap=dist(a,point),step=min(dt*(a.wave?3.1:1.56),gap);
      if(gap>.08)a.yaw=T.turn(a.yaw,T.angle(a,point),min(1,dt*8));
      a.x+=step*sin(a.yaw);a.z+=step*cos(a.yaw);a.stride+=step*5;a.speed=dt?step/dt:0;
    }
    function saveData(){
      return {stock:h.stock.slice(),day:lastDay,used:[...used],layout:h.layout.map(({key,x,z,yaw})=>({key,x,z,yaw})),
        greeted:h.greeted,repaired:h.repaired,tune:h.tune,coat:h.coat,invite:h.invite};
    }
    function restore(q){
      if(!q)return;
      lastDay=day();
      h.greeted=q.greeted===lastDay?lastDay:undefined;
      if(lastDay===q.day&&Array.isArray(q.used))for(const p of sources)if(q.used.includes(p.id))used.add(p.id);
      h.stock=names.map((_,i)=>Number.isInteger(q.stock?.[i])?clamp(q.stock[i],0,9999):0);
      h.layout.length=0;
      for(const p of Array.isArray(q.layout)?q.layout:[]){
        if(!p||typeof p.key!=='string'||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(p.yaw))continue;
        const r=recipe(p.key);
        if(!r||built(p.key)||l.slots.includes(p.key)||!yard(p.x,p.z))continue;
        const item={...r,x:p.x,z:p.z,yaw:p.yaw,id:'yard-'+r.key,homeAct:'pick',range:max(1.36,r.radius+.72),word:'搬动',h:.43};
        if(valid(item))h.layout.push(item);
      }
      h.repaired=q.repaired===true;
      h.tune=Number.isInteger(q.tune)&&learned(q.tune)?q.tune:0;
      h.coat=Number.isInteger(q.coat)&&unlocked(q.coat)?q.coat:0;
      h.invite=Number.isInteger(q.invite)&&q.invite>=0&&q.invite<8&&guestOK(q.invite)?q.invite:-1;
    }
    return Object.assign(h,{afford,recipe,begin,drop,rotate,store,built,choose,learned,unlocked,guestOK,gifts,ownsPart,
      visit,actions,use,call,assist,tick,save:saveData,restore,available:q=>!used.has(q.id)});
  };
})(globalThis.Trail);
