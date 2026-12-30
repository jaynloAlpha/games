// A meteor has a fixed destination from the moment it enters the sky.
// One unresolved fall survives travel, sleep and reload. No countdown to loot it.
(function(T){
  'use strict';
  const W=T.wild,{sin,cos,abs,round}=Math;
  T.starNames=['蜜金星石','枫火星石','碧潮星石','晚霞星石','琥珀星石','松露星石','霜月星石','蓝花星石'];
  T.starColors=[0xffcf4c,0xff6853,0x5ee8ce,0xff91b9,0xff9442,0x9edf7a,0x99dcff,0xc799ff];
  T.starfall=function({g,l,e,map,send,clock,npcs}){
    const found=new Set();
    const a={found,fall:null,last:-1,pulse:0,show:0,watch:0,echo:0};
    let retry=0;
    function clear(x,z){
      if(!W.inside(x,z)||map.blocked(x,z,false,.77)||map.wet(x,z)||T.land(x,z)<-.14||
        T.roofs.surface(x,z)>T.floor(x,z)+.6||W.onArch(x,z)||T.dock(x,z)||T.bridge(x,z))return false;
      const y=T.land(x,z);
      for(const [u,v] of [[.61,0],[-.61,0],[0,.61],[0,-.61]]){
        if(map.wet(x+u,z+v)||abs(T.land(x+u,z+v)-y)>.19)return false;
      }
      return true;
    }
    function locate(day){
      const random=W.random(day,Math.floor(g.x),871),view=T.bearing||0;
      for(let j=0;j<48;j++){
        const yaw=view+(random()-.5)*(j<18?1.96:5.94);
        const r=3.36+random()*2.81,x=round((g.x-sin(yaw)*r)*4)/4,z=round((g.z-cos(yaw)*r)*4)/4;
        if(!clear(x,z))continue;
        const p={x,z};
        // Reject a landing under the foreground crown even if the trunk
        // itself is out of the way. Keep the approach on the visible side.
        const screened=o=>{
          if(!o.model.startsWith('Tree'))return false;
          const u=o.x-x,v=o.z-z,d=u*sin(view)+v*cos(view);
          return d>-.9&&d<8&&abs(u*cos(view)-v*sin(view))<2.1*o.size;
        };
        if(j<34&&(map.decor.some(screened)||W.inTown(x,z)?.props.some(screened)))continue;
        if(npcs.some(o=>T.dist(o,p)<1.52)||l.treasures.some(o=>T.dist(o,p)<1.23)||
          map.decor.some(o=>T.dist(o,p)<(o.model.startsWith('Tree')?2.5:.95))||
          W.inTown(x,z)?.props.some(o=>T.dist(o,p)<(o.model.startsWith('Tree')?2.4:1.14))||
          W.nearby(x,z,2).some(q=>T.dist(q,p)<1.75)||!map.clear(g,p,false)||!map.sight(g,p))continue;
        let i=W.sector(x,z);
        while(found.has(i))i=(i+1)%8;
        const side=(x-g.x)*cos(view)-(z-g.z)*sin(view);
        return {...p,i,yaw:view,sign:side<0?1:-1,age:0};
      }
    }
    function install(q){
      a.fall={...q,starStone:true,range:1.72,word:'拾星',label:T.starNames[q.i],h:.49};
    }
    const free=()=>!e.flight&&!e.roof.on&&!g.holding&&!g.minnow&&!l.dive&&!l.ride&&!l.rooms.ride&&
      !l.journeys.voyage&&!l.legacy.festival.active&&!l.home.held&&!l.frolic.busy();
    function tick(dt){
      a.pulse=Math.max(0,a.pulse-dt);a.show=Math.max(0,a.show-dt);a.echo=Math.max(0,a.echo-dt);
      const p=a.fall;
      if(p){
        const age=p.age;
        p.age=Math.min(6,p.age+dt);
        if(age<1.68&&p.age>=1.68){
          if(T.dist(g,p)<29){send('sound','starImpact');send('burst',p,'gold',9);}
          send('save');
        }
        return;
      }
      const day=Math.floor((clock()+65)/480);
      if(day<=a.last||found.size===8||l.nature.shower<.27||l.rain>.16||!free()||g.route.length||g.speed>4.7){
        a.watch=0;return;
      }
      a.watch+=dt;
      if(a.watch<3.6||clock()<retry)return;
      retry=clock()+3.1;
      const target=locate(day);
      if(!target)return;
      a.last=day;a.watch=0;install(target);send('sound','starRush');send('save');
    }
    function call(){
      if(a.echo>0)return;
      if(a.fall&&a.fall.age>=1.68&&T.dist(g,a.fall)<29){
        a.pulse=1.75;a.echo=2.1;send('starEcho',a.fall);
      }else if(found.size===8&&l.period==='夜晚'){
        a.lastStone=null;a.show=3.3;a.echo=6;
      }
    }
    function actions(list){
      if(a.fall?.age>=1.85&&free()&&T.dist(g,a.fall)<9)list.push(a.fall);
    }
    function take(p){
      if(p!==a.fall||!free()||p.age<1.85||T.dist(g,p)>p.range+.18||found.has(p.i))return;
      const {i}=p;
      g.yaw=T.angle(g,p);g.peck=.46;found.add(i);
      a.lastStone=p;a.show=found.size===8?3.3:1.81;a.echo=found.size===8?3.3:0;a.pulse=0;a.fall=null;
      l.notebook.note('skystone'+i,T.starNames[i],'循着落星的回响拾起',0,4);
      send('reward','sample',found.size===8?5:found.size===1?4:3,{zone:i,full:found.size===8,at:p});
      send('field',found.size===8?'八星齐聚 · 在夜晚嘎叫，唤出星座':T.starNames[i]+'  ·  '+found.size+' / 8',2.45);
      send('save');
    }
    function save(){
      const p=a.fall;
      return {found:[...found],last:a.last,fall:p&&{x:p.x,z:p.z,yaw:p.yaw,sign:p.sign,age:p.age,i:p.i}};
    }
    function restore(state){
      if(!state)return;
      found.clear();a.fall=null;
      const valid=i=>Number.isInteger(i)&&i>=0&&i<8;
      if(Array.isArray(state.found))for(const i of state.found)if(valid(i))found.add(i);
      if(Number.isInteger(state.last))a.last=T.clamp(state.last,-1,Math.floor((clock()+65)/480));
      const p=state.fall;
      if(p&&valid(p.i)&&!found.has(p.i)&&[p.x,p.z,p.age,p.yaw].every(Number.isFinite)&&
         W.inside(p.x,p.z)&&!map.blocked(p.x,p.z)&&T.land(p.x,p.z)>-.16)
        install({x:p.x,z:p.z,i:p.i,yaw:p.yaw,sign:p.sign===-1?-1:1,age:T.clamp(p.age,0,6)});
    }
    return Object.assign(a,{actions,call,take,tick,save,restore});
  };
})(globalThis.Trail);
