// Fabric state belongs to the simulation. It must not depend on the visible
// cloth resolution, the camera, draw distance or the player's frame rate.
(function(T){
  'use strict';
  const {sin,cos,hypot,min,max,abs}=Math,{dist,clamp}=T;
  T.fabricRules=function({g,l,e,map,sites,items,clock,send},play,spawn,deliver){
    const textiles=[items.sheet,items.cloth,items.ribbon,items.sock,items.kite];
    const broad=q=>!!q&&(q===items.sheet||q===items.cloth||q.type==='linen');
    const held=()=>play.carry||g.holding;
    const open=()=>!e.flight&&!e.cave.active&&!l.ride&&e.roof.y===null;
    const wet=q=>q?.damp||0;
    const load=q=>q?.fruit||0;
    const dryFire={frolic:'smother',word:'扑火',range:1.96,h:.46};
    const rinse={...sites.tub,frolic:'soak',word:'浸湿',range:1.64};
    const returnFruit={...play.cart,frolic:'unload',word:'还苹果'};
    const bake={...sites.oven,frolic:'pie',word:'烤派',range:2.06};
    const state={lift:0,scarf:0,wind:0,clean:false,cup:0,hop:0,flutter:0,press:0};
    const burst=(p,c,n=6)=>send('burst',p,c,n);
    function carried(){const q=held();return broad(q)?q:null;}
    function runner(){
      if(play.carry?.type==='linen')return play.carry;
      return play.loose.find(q=>q.type==='linen'&&!q.gone);
    }
    function releaseFruit(q){
      const n=load(q);
      if(!n)return false;
      for(let i=0;i<n;i++){
        const a=g.yaw+(i-(n-1)*.5)*.49;
        const p=spawn('apple',g,1.02,4.3*sin(a),4.3*cos(a),2.73);
        p.returnable=true;p.shaken=true;
      }
      q.fruit=0;state.hop=.45;play.flick=1;g.peck=.27;
      send('sound','rustle');return true;
    }
    function fireAt(p){
      return e.road.hearths.find(a=>!a.vent&&!a.doused&&dist(a,p)<1.95);
    }
    function press(q,p,h){
      if(q!==carried())return;
      state.contact=q;state.press=.63;
      state.x=p.x;state.z=p.z;state.y=map.floor(p.x,p.z)+h;
      g.yaw=T.angle(g,p);g.peck=.36;
    }
    function smother(q,p){
      if(!p||wet(q)<.32)return false;
      p.doused=12;if(dist(p,g)<2)e.road.cool();
      q.damp=max(0,q.damp-.62);q.wetUntil=0;
      press(q,p,p===e.road.hearths[0]?.89:.32);
      state.hop=.48;burst(p,'flour',13);send('sound','hiss');
      return true;
    }
    function actions(list){
      const q=carried();if(!q||!open())return;
      if(load(q)){
        list.push(returnFruit);
        if(!l.batch&&items.pie.state==='home')list.push(bake);
      }
      if(wet(q)<.32)list.push(rinse);
      else{
        const p=fireAt(g);
        if(p)list.push(Object.assign(dryFire,{x:p.x,z:p.z}));
      }
    }
    function use(p){
      const q=carried();if(!q||!open())return;
      if(p===dryFire)smother(q,fireAt(g));
      else if(p===rinse){q.damp=1;press(q,p,.475);burst(p,'blue');send('sound','splash');}
      else if(load(q)&&(p===returnFruit||p===bake)){
        const n=p===returnFruit?q.fruit:1;
        q.fruit-=n;
        if(!deliver(p===returnFruit?play.cart:play.oven,n))q.fruit+=n;
        else{state.hop=.39;g.peck=.27;}
      }
    }
    function screen(n){
      if(!open()||g.honk>.1||dist(n,g)<1.5)return false;
      const dx=n.x-g.x,dz=n.z-g.z;
      if(state.lift>.62&&carried()&&!load(held())&&dx*sin(g.yaw)+dz*cos(g.yaw)>hypot(dx,dz)*.49)return true;
      // A hanging sheet only cuts the actual line of sight across its width.
      if(abs(dz)<.01)return false;
      for(const sheet of sheets){
        const pole=sheet.target==='pole';
        if(!pole&&(sheet!==items.sheet||sheet.state!=='home'))continue;
        const k=(sheet.z-g.z)/dz,half=sheet===items.sheet?.535:.665;
        if(k>0&&k<1&&abs(g.x+k*dx-sheet.x-(pole?half:0))<half)return true;
      }
      return false;
    }
    const sheets=[items.sheet,items.cloth];
    let touching=false;
    function brush(dt,ground){
      state.flutter=max(0,state.flutter-dt);
      const q=items.sheet;
      const pass=ground&&q.state==='home'&&abs(q.x-g.x)<.71&&abs(q.z-g.z)<.33;
      if(pass&&!touching&&g.speed>.28&&!state.flutter){
        state.flutter=.68;
        send('sound','rustle');
        if(wet(q)>.45){
          q.damp-=.19;
          l.body.water=min(1,l.body.water+.32);
          state.scarf=min(1,state.scarf+.22);
          burst(g,'blue',7);
        }
      }
      touching=pass;
    }
    function soak(q,p,dt){
      const inWater=map.wet(p.x,p.z);
      const rain=l.rain>.2;
      const prev=wet(q);
      if(inWater||q.target==='tub'||q.wetUntil>clock())q.damp=1;
      else if(rain&&T.roofs?.at(p.x,p.z)==null)q.damp=min(1,prev+dt*l.rain*.46);
      else{
        const hung=q.target==='pole'||q.state==='home';
        const gust=state.wind*max(0,1-dist(g,p)/5);
        q.damp=max(0,prev-dt*(hung?.087:.036)*(1+(l.nature.gale||0)+3*gust));
      }
    }
    function tick(dt){
      state.wind=max(0,state.wind-dt);state.hop=max(0,state.hop-dt);
      const q=carried(),a=runner(),ground=open();
      state.press=ground&&q===state.contact?max(0,state.press-dt):0;
      if(!state.press)state.contact=null;
      brush(dt,ground);
      state.lift+=((q&&ground&&g.quiet&&!load(q)?1:0)-state.lift)*(1-Math.exp(-dt*10));
      state.scarf=clamp(state.scarf+dt*(ground&&(l.dive||map.wet(g.x,g.z))?1.7:l.rain>.28?.18:-.085),0,1);
      for(const it of textiles){
        if(!it)continue;
        if(it.state==='home'&&!wet(it)&&l.rain<.2)continue;
        if(it.state==='held'&&!ground)continue;
        soak(it,it.state==='held'?g:it.state==='carried'?it.owner:it,dt);
      }
      if(a&&(a!==q||ground))soak(a,a===q?g:a,dt);
      if(!q||!ground)return;
      if(g.quiet&&load(q)<3){
        const dx=.67*sin(g.yaw),dz=.67*cos(g.yaw);
        for(const fruit of play.loose){
          if(fruit.type!=='apple'||fruit.gone||fruit.shaken&&fruit.age<.55||fruit.h>1.6||
             hypot(fruit.x-g.x-dx,fruit.z-g.z-dz)>.96||!map.sight(g,fruit))continue;
          fruit.gone=true;q.fruit=load(q)+1;state.hop=.43;
          burst(fruit,'leaf',3);send('sound','pick');
          if(q.fruit===3)break;
        }
      }
      if(wet(q)>.38&&e.road.heat>0)smother(q,fireAt(g));
    }
    function gust(){
      state.wind=.84;
      const q=carried();
      if(q&&open())smother(q,fireAt(g));
    }
    function begin(){state.cup=0;state.clean=false;state.slip=0;}
    function tension(dt){
      // A heavy ceramic cup can only accelerate as fast as friction allows.
      // The same speed must be maintained through the pull, not just at release.
      const pull=play.pull,old=state.cup;
      const friction=5.8+4*l.rain;
      if(pull>old)state.slip=min(state.slip+dt*friction,(pull-old)/dt);
      else state.slip=max(0,state.slip-dt*friction);
      state.cup=clamp(old+state.slip*dt,0,pull);
      if(pull<1)return;
      state.clean=state.cup<.31&&l.rain<.58;
      const q=spawn('linen',g,.73,.67*sin(g.yaw+Math.PI),.67*cos(g.yaw+Math.PI),.24);
      q.damp=l.rain*.72;
      if(state.clean){burst(sites.plates,'gold');send('sound','chime');}
    }
    function save(){
      const stateOf=q=>[wet(q),load(q)];
      return {items:textiles.map(stateOf),clean:state.clean,cup:state.cup,scarf:state.scarf};
    }
    function restore(data){
      const valid=(a,lim=1)=>Number.isFinite(a)?clamp(a,0,lim):0;
      state.scarf=valid(data?.scarf);state.clean=data?.clean===true;state.cup=valid(data?.cup);
      textiles.forEach((q,i)=>{
        const pair=data?.items?.[i];if(!q||!pair)return;
        q.damp=valid(pair[0]);q.fruit=broad(q)?Math.floor(valid(pair[1],3)):0;
      });
    }
    return Object.assign(state,{broad,carried,runner,wet,load,screen,tick,actions,use,begin,tension,gust,smother,fireAt,releaseFruit,save,restore,
      drag(){const q=carried();return q?(1+.29*wet(q)+.093*load(q))*(q.type==='linen'?1.24:1):1;}
    });
  };
})(globalThis.Trail);
