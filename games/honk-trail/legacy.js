// All dates use the valley clock. Keep the survey immutable: two saves may
// have different bridges, families and street life on exactly the same map.
(function(T){
  'use strict';
  const W=T.wild,{pos,dist,clamp}=T,{abs,min,max,cos,sin,PI}=Math;
  const bay=W.ways[8],pit=W.ways[13],lake=W.ways[7],marsh=W.ways[6];
  const deckZ=x=>bay.z-2.25-1.84*cos(x*PI/5.9);
  const deckY=x=>bay.base+.089+.22*cos(x*PI/5.9);
  const plaza=pos(9,5.8);
  const at=(p,x,z)=>pos(p.x+x,p.z+z);
  const point=(p,key,word,h=1,range=1.52)=>({...p,legacy:key,id:'return-'+key,label:word,word,h,range});
  const actor=(x,z,i)=>({x,z,i,yaw:0,speed:0,stride:0,shift:0,react:0,walkMix:0,waveMix:0});
  function walk(a,p,speed,dt,face){
    const d=dist(a,p),step=min(d,dt*speed),k=1-Math.exp(-dt*9);
    if(d>.015){
      a.x+=(p.x-a.x)*step/d;a.z+=(p.z-a.z)*step/d;
      a.stride+=step*4.52;
    }
    a.speed=d>.015?step/dt:0;
    a.walkMix+=(min(1,a.speed*.77)-a.walkMix)*k;
    if(d>.12||face)a.yaw=T.turn(a.yaw,T.angle(a,d>.12?p:face),k);
  }
  T.legacy=function({g,l,e,map,npcs,sites,clock,send,done}){
    const now=()=>Math.floor((clock()+65)/480);
    const fx=(p,c='gold',n=10)=>send('burst',p,c,n);
    const note=(words,t=2.65)=>send('field',words,t);
    const sound=k=>send('sound',k),save=()=>send('save');
    const stage=i=>e.towns.all[i].stage;
    const win=i=>e.lit.has(W.riddles[i].id);
    const allLit=()=>W.summits.every(p=>e.lit.has(p.id));
    const winches=[-1,1].map((d,j)=>point(at(bay,3.65*d,-2.65),'bridge'+j,'绞盘'));
    const launch=point(at(pit,3.46,-2.18),'launch','乘风索');
    const counter=point(pos(16.95,2.82),'stall','尝点心',.92,1.67);
    const flag=point(pos(11.56,7.77),'festival','开节',1.37,1.69);
    const shutter=point(pos(9,6.35),'shutter','拍合影',.28,1.75);
    const doors=[-1,1].map((d,i)=>point(at(lake,4.56*d,-10.91),'door'+i,i?'去渔湾':'歇歇脚'));
    const post=point(at(lake,0,-4.42),'post','挂灯',1.83);
    const roots=Object.create(null);
    const w={roots,winches,launch,counter,doors,post,flag,shutter,plaza,deckZ,deckY,
      half:-1,bridge:false,span:0,crane:false,coast:false,market:false,meal:-1,
      restored:false,settled:0,brood:0,invited:false,attended:0};
    const f=w.festival={active:false,ready:false,roster:[],age:0,count:0,flash:0,hold:0};
    const family=w.family=Array.from({length:4},(_,i)=>({...actor(marsh.x+6,marsh.z-4-i*.31,i),phase:i*1.37,swimmer:true}));
    const locals=w.locals=Array.from({length:4},(_,i)=>actor(lake.x+(i%2?4.32:-4.32),lake.z-(i<2?10.88:6.56),i));
    const hosts=w.hosts=e.towns.all.map(s=>({...actor(0,0,s.i),key:s.people[0].key,name:s.people[0].name}));
    const meals=npcs.find(n=>n.key==='Baker');
    function refresh(migrate=false){
      function days(key,met){
        if(!met)return -1;
        if(roots[key]===undefined)roots[key]=max(0,now()-(migrate?1:0));
        return now()-roots[key];
      }
      // First the well and one household, then the quay, then a whole street.
      const street=days('street',w.restored&&l.stories.basin.visited);
      w.settled=street<0?0:street===0?1:street===1?2:4;
      const hatch=days('ducks',stage(2)>=1||win(11));
      w.brood=hatch<0?0:hatch<1?1:hatch<2?3:4;
      w.coast=stage(2)===2;
      w.market=days('market',meals.memory.good>0||stage(0)>0||done.has('pie'))>=1;
    }
    function blocks(x,z,m){
      return w.market&&abs(x-counter.x)<.94+m&&abs(z-counter.z+1)<.4+m;
    }
    function deck(x,z){
      const u=x-bay.x;
      if(!w.bridge||w.span<1||abs(u)>7.11)return null;
      if(abs(u)>2.95)return abs(z-bay.z+2.25)<.77?deckY(2.95):null;
      return abs(z-deckZ(u))<.76?deckY(u):null;
    }
    function hoist(){
      if(w.crane)return;
      w.crane=true;fx(launch);note('配重就位。矿井东边的风索能送你去余烬炉台。');save();
    }
    function bridge(i){
      if(w.bridge)return;
      if(w.half<0){
        w.half=i;sound('knock');fx(winches[i],'leaf');
        note('绳索拉紧了，去对岸转动另一只绞盘。');
      }else if(w.half!==i){
        w.bridge=true;w.span=0;sound('clatter');
        send('reward','gate',4,{at:at(bay,0,-4),zone:2,priority:6});
      }
      save();
    }
    function party(on){
      f.active=on;f.ready=false;f.age=f.count=f.flash=f.hold=0;f.roster=[];
      if(!on)return;
      const towns=e.towns.all;
      // The hosts of all eight valleys send a lantern. Some can only
      // leave their workshop in person after the goose has helped out.
      f.roster=hosts.filter(a=>[0,1,2,3,7].includes(a.i)||stage(a.i)>0||[4,5,6].includes(a.i)&&e.cave.done(a.i-4));
      f.pals=towns.filter(s=>s.stage===2).map(s=>s.i);
      f.decor=towns.reduce((mask,s)=>mask|(s.stage?1<<s.i:0),0);
      f.sheep=stage(3)||done.has('pen')?3:1;
      f.ducks=w.brood;
      f.roster.forEach((a,j)=>{
        const u=(j-(f.roster.length-1)/2)*1.15;
        a.seat=pos(9+u,4.59+.034*u*u);
        Object.assign(a,{x:9+(u<0?-1:1)*(6.4+abs(u)*.43),z:6.8+.31*(j%3),yaw:u<0?1.65:-1.65,waveMix:0});
      });
      sound('bellTower');fx(flag,'pink',19);
    }
    function snap(){
      if(!f.ready||f.count||f.hold||dist(g,shutter)>1.75||e.flight||l.ride||g.holding||g.minnow)return false;
      f.count=2.64;g.yaw=0;sound('stamp');return true;
    }
    function call(){
      if(f.active&&snap())return true;
      if(w.brood&&dist(g,marsh)<13)w.follow=clock()+7;
      return false;
    }
    function actions(list){
      if(e.flight||e.roof.y!==null||l.ride||g.holding||g.minnow||l.home.held)return;
      const put=p=>{if(dist(p,g)<12)list.push(p);};
      if(!w.bridge)winches.forEach((p,j)=>{if(w.half!==j)put(p);});
      if(w.crane)put(launch);
      if(w.market&&w.meal!==now())put(counter);
      if(l.stories.basin.visited&&!w.restored)put(post);
      if(w.settled)put(doors[0]);
      if(w.settled>=2)put(doors[1]);
      if(w.invited&&!f.active){
        flag.word=w.attended?'再开节':'开归家节';put(flag);
      }
      if(f.ready&&!f.hold&&!f.count)put(shutter);
    }
    function use(q){
      if(q===flag){
        if(l.stories.photo.active){note('先拍好石泉合照，再来开节吧。');return;}
        if(w.invited&&!f.active)party(true);
      }else if(q===shutter)snap();
      else if(winches.includes(q))bridge(winches.indexOf(q));
      else if(q===post&&l.stories.basin.visited&&!w.restored){
        w.restored=true;refresh();sound('chime');fx(post);
        note('旧街的引路灯亮了，摆渡人回家了。过些日子再来看看。');save();
      }else if(q===counter&&w.market&&w.meal!==now()){
        w.meal=now();g.full=clock()+48;g.swallow=clock()+.7;
        fx(counter,'leaf');sound('gulp');note('蜂蜜面包，游水更有劲了。');save();
      }else if(q===doors[0]&&w.settled){
        g.snooze=clock()+3;g.full=clock()+36;fx(q,'pink');sound('pick');
      }else if(q===doors[1]&&w.settled>=2){
        if(!e.jump(bay))e.aim(bay);sound('paddle');
      }else if(q===launch&&w.crane){
        sound('wings');e.surge=max(12,e.surge);e.wind=max(e.wind,30);
        e.aim(W.ways[14]);
      }
    }
    const lens=pos(9,16);
    function festival(dt){
      if(!f.active)return;
      if(dist(g,plaza)>23||e.flight){party(false);return;}
      const t=f.age+=dt;
      f.flash=max(0,f.flash-dt);
      if(f.hold){
        f.hold=max(0,f.hold-dt);
        if(!f.hold){party(false);return;}
      }
      for(const [j,a] of f.roster.entries()){
        if(t<.18*(j%4))continue;
        walk(a,a.seat,2.34,dt,f.count||f.hold?lens:g);
        a.waveMix+=(Number(!!(f.count||f.hold||t>2&&(t+j*.41)%5<1.61))-a.waveMix)*min(1,dt*6);
      }
      if(!f.ready&&t>=4.49){
        f.ready=true;fx(shutter,'pink',6);note('到花圈里嘎一声，大家一起合影。',3.5);
      }
      if(!f.count)return;
      if(dist(g,shutter)>1.81||g.holding||g.minnow){f.count=0;return;}
      const last=f.count;
      f.count=max(0,f.count-dt);
      if(f.count<.65&&g.speed<.1){
        const k=1-Math.exp(-dt*6.4);
        g.x+=(shutter.x-g.x)*k;g.z+=(shutter.z-g.z)*k;
        g.yaw=T.turn(g.yaw,0,k);
      }
      if(Math.floor(f.count)!==Math.floor(last))sound('knock');
      if(!f.count){
        f.hold=6.6;w.attended++;
        g.honk=.58;g.yaw=0;
        send('reward','homecoming',5,{at:shutter,full:true,zone:f.pals.length,priority:12,
          photo:'山谷归家节 · '+l.almanac.season+'日 · '+f.roster.length+'位来客',exposure:.65});
        save();
      }
    }
    let check=0,delay=0;
    function tick(dt){
      check-=dt;
      if(check<=0){
        check=.45;refresh();
        if(!w.invited&&!delay&&allLit())delay=3.87;
      }
      if(delay){
        delay=max(0,delay-dt);
        if(!delay){
          w.invited=true;
          note('山谷归家节 · 石泉广场的花灯在等你，地图可回村。',5);
          sound('chime');save();
        }
      }
      if(w.bridge&&w.span<1){
        w.span=min(1,w.span+dt*.58);
        if(w.span===1&&dist(g,bay)<23){sound('chime');fx(at(bay,0,-4));}
      }
      if(w.settled&&dist(g,lake)<33){
        for(let i=0;i<w.settled;i++){
          const a=locals[i],side=i%2?1:-1,phase=clock()*.43+i*2;
          const target=at(lake,side*(3.78+.78*sin(phase)),(i<2?-10.9:-5.88)+1.24*cos(phase));
          const greeting=dist(g,a)<2.92;
          walk(a,greeting?a:target,1.28,dt,g);
          a.waveMix+=(Number(greeting)-a.waveMix)*min(1,dt*5);
        }
      }
      if(w.brood&&dist(g,marsh)<32){
        for(let i=0;i<w.brood;i++){
          const a=family[i],lead=family[0],t=clock()*.71;
          const dest=i?at(lead,(i%2?1:-1)*.51,-i*.5):
            w.follow>clock()&&dist(g,marsh)<14?at(g,.83,.51):at(marsh,6.13+.89*cos(t),-3.23+1.55*sin(t));
          l.swim(a,dest.x,dest.z,i?1.95:1.37,dt);
        }
      }
      festival(dt);
    }
    function saveData(){
      refresh();
      return {dates:{...roots},bridge:w.bridge,half:w.half,restored:w.restored,crane:w.crane,
        meal:w.meal,invited:w.invited,attended:w.attended};
    }
    function restore(q){
      party(false);delay=check=0;
      for(const key of ['ducks','street','market']){
        delete roots[key];
        const d=q?.dates?.[key];
        if(Number.isSafeInteger(d)&&d>=0&&d<=now())roots[key]=d;
      }
      w.bridge=q?.bridge===true;w.span=Number(w.bridge);
      w.half=[0,1].includes(q?.half)?q.half:-1;
      w.restored=q?.restored===true&&l.stories.basin.visited;
      w.crane=q?.crane===true;w.meal=q?.meal===now()?now():-1;
      w.invited=allLit()&&(!q||q.invited===true);
      w.attended=w.invited&&Number.isSafeInteger(q?.attended)?clamp(q.attended,0,1e6):0;
      refresh(!q);
    }
    Object.defineProperty(w,'serving',{get:()=>w.market&&w.meal!==now()});
    return Object.assign(w,{actions,use,call,save:saveData,restore,hoist,blocks,deck,tick,refresh,cancel:()=>party(false)});
  };
})(globalThis.Trail);
