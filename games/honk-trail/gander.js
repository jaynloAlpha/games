// GooseWing is authored fully spread. Deform in body space so the feather
// roots follow the shoulder and the distal feathers lag without a hinge seam.
(function(T){
  const {sin,cos,abs,PI}=Math, unit=x=>T.clamp(x,0,1);
  function flightSurface(node,side){
    const surfaces=[];
    node.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geo=mesh.geometry=mesh.geometry.clone(),p=geo.attributes.position;
      mesh.frustumCulled=false;
      const bind=new Float32Array(p.count*7);
      for(let i=0;i<p.count;i++){
        const x=side*p.getX(i),z=p.getZ(i),h=p.getY(i);
        const r=unit((x-.129)/1.623);
        const f=.383+.054*sin(PI*(r+.045))-.264*r*r-.32*z*z;
        bind.set([x,z,h,r,f+h*.87,.052+.472*z+.081*r,.267-.917*r+.077*z],7*i);
      }
      surfaces.push({geo,p,bind});
    });
    let closed=false;
    return (open,phase,run,show)=>{
      if(closed&&open===0)return;
      closed=open===0;
      const out=open*open*(3-2*open),fold=4*out*(1-out);
      const beat=sin(phase-side*.052)*open*(1-.61*show);
      const lag=sin(phase-side*.052-.72)*open*(1-.61*show);
      const lift=.194+.253*show+.315*beat-.081*run;
      const sweep=.055-.094*run-.044*show-.049*lag;
      for(const {geo,p,bind:b} of surfaces){
        for(let i=0,j=0;i<p.count;i++,j+=7){
          const x=b[j],z=b[j+1],h=b[j+2],r=b[j+3],arch=sin(PI*r);
          const xx=.247+(x-.247)*(1-.16*lift*lift);
          const yy=.082+.205*arch+lift*r+(.193*lag-.061)*r*r+h+z*(.24-.29*show-.115*lag);
          p.setXYZ(i,side*(b[j+4]*(1-out)+xx*out+fold*(.142*arch+.124*r)),
            b[j+5]*(1-out)+yy*out+fold*.084*arch,
            b[j+6]*(1-out)+(z+sweep*r)*out-fold*.21*r);
        }
        p.needsUpdate=true;
        geo.computeVertexNormals();
      }
    };
  }
  // Paddling is independent of the walking poses. Keep a continuous phase
  // through turns and short glides and let the head stay level with the lake.
  T.duckPose=function(a,t){
    const phase=t+a.phase,effort=T.smooth(.03,1.55,a.speed||0);
    const stroke=phase*2.1+a.stride,turn=T.clamp((a.spin||0)/3.5,-1,1);
    return {
      lift:-.153+.018*sin(phase*2.48)+.004*effort*cos(stroke),
      pitch:.024*sin(phase*2.48-.53)-.045*effort,
      roll:-.057*turn+.023*effort*sin(stroke),
      nod:.044*sin(phase*2.48+.36)-.038*effort,
      pan:(.182-.112*effort)*sin(phase*1.72)+.134*turn,
      kick:(.19+.42*effort)*sin(stroke)
    };
  };
  T.gander=function(game,hero,part,burst){
    const g=game.goose,l=game.life,body=part('Body'),head=part('Head'),neck=part('Neck');
    const throat=part('Throat'),nape=part('Nape'),tail=part('Tail'),scarf=part('Scarf'),top=part('BeakTop'),jaw=part('BeakBottom');
    const halves=[-1,1].map(d=>{
      const j=n=>part(n+(d<0?'L':'R'));
      return {d,leg:j('Leg'),foot:j('Foot'),wing:flightSurface(j('Wing'),d),eye:j('Eye')};
    });
    let floorY, yaw=g.yaw,lean=0,brake=0,pace=0,spread=0,phase=0,alert=0,rest=0,water=0,dip=0,dry=0;
    let liftOff=0,look=0,focus=0,quiet=0,drag=0,tuck=0,sleep=0,preen=0;
    return function pose(t,dt,wet){
      const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt));
      const flying=l.trip?.flight;
      liftOff=smooth(liftOff,flying?1:0,5.6);
      const speed=flying?0:g.speed||0,stride=g.stride,turn=Math.atan2(sin(g.yaw-yaw),cos(g.yaw-yaw));
      lean=smooth(lean,T.clamp(turn/Math.max(.01,dt)*.108,-1,1),9);yaw=g.yaw;
      if(pace>5&&speed<.1&&!brake)brake=.32;
      brake=Math.max(0,brake-dt);
      if(water>.65&&!wet&&!l.ride&&!dry){dry=.82;burst(g,'blue',9);}
      dry=Math.max(0,dry-dt);
      pace=smooth(pace,speed,16);
      const walk=unit(pace*.61),run=T.smooth(4.15,6.35,pace),stop=sin(PI*brake/.32);
      const chest=game.trip.explore?.opening;
      const pull=chest?T.unlatch(chest.t).pull:0;
      const release=chest?sin(PI*T.smooth(.39,.93,chest.t)):0;
      const call=sin(PI*g.honk/.74),peck=Math.max(sin(PI*g.peck/.38),pull),defend=l.display;
      const proud=unit(((g.proud||0)-game.time)/1.32);
      const strut=sin(PI*proud)*(1-walk)*(1-defend);
      const reaction=game.trip.road;
      const hop=sin(PI*reaction.impact/.56);
      const startle=Math.max(hop,sin(PI*unit(((g.startled||0)-game.time)/.53)));
      const action=strut+startle+walk+call+peck+l.flap+defend+(g.holding?1:0);
      rest=action>.04?0:rest+dt;
      sleep=smooth(sleep,g.snooze>game.time?1:0,5);
      preen=smooth(preen,rest>3.6&&rest%9<1.35&&!wet?1:0,6);
      quiet=smooth(quiet,g.quiet&&(walk||Math.abs(reaction.cover)>.68)&&!wet?1:0,10);
      drag=smooth(drag,g.holding?.drag&&walk?1:0,11);
      tuck=smooth(tuck,l.duck?1:0,10);
      water=smooth(water,wet&&!flying&&!l.ride?1:0,12);
      dip=smooth(dip,l.dive?Math.min(1,l.dive*3):0,8);
      const shake=sin(dry*39)*sin(PI*dry/.82)+hop*sin(reaction.impact*25)*.68;
      const nearby=game.nearest();
      const target=nearby&&T.dist(g,nearby)>.38&&g.honk<=0&&g.peck<=0&&!l.flap&&!g.holding;
      const direction=target?T.angle(g,nearby)-g.yaw:0;
      look=smooth(look,T.clamp(Math.atan2(sin(direction),cos(direction)),-1.04,1.04)*(1-.67*walk),7);
      focus=smooth(focus,target?1-.62*walk:0,7);
      const surprise=game.npcs.some(n=>n.mode==='chase'&&T.dist(n,g)<3.6);
      alert=smooth(alert,surprise&&!defend?1:0,8);
      const wingBeat=l.flap>0?unit(l.flap*4):0;
      const opening=Math.max(release*.78,startle*.61,strut*.29,wingBeat,defend,run*.34,stop*.49,call*.24,abs(shake)*.42);
      spread=smooth(spread,opening,opening>spread?12:8);
      if(spread<.001)spread=0;
      phase=spread>.025?phase+dt*(flying?5.2+4.6*sin(.96*t):defend>.4?6.5+run*2:13):0;
      const push=defend*(.89+.14*call),stretch=Math.max(liftOff*.87,quiet*.6,.06*walk+.46*run,peck,tuck,drag*.81,push);
      // The pelvis shifts over the supporting foot. A small counter-roll
      // at the base of the neck keeps the bill steady, including carried items.
      const sway=sin(stride)*walk*(1-water)*(1-.37*run);
      const stepRise=.019*sway*sway;
      const curl=Math.max(preen,sleep);
      // Follow the same surface as the foot contacts, including front steps.
      const roof=l.trip?.roof,inside=l.trip?.cave?.active;
      const surface=inside?()=>0:roof?.on?(x,z)=>T.roofs.at(x,z)??roof.y:flying?T.floor:T.wild.footing;
      const ground=inside?0:roof?.y??surface(g.x,g.z);
      if(inside||roof?.y!=null||floorY===undefined||!dt||l.ride||abs(ground-floorY)>4)floorY=ground;
      else if(flying)floorY=smooth(floorY,ground,6.67);
      else if(abs(ground-floorY)>.72)floorY=ground;
      else floorY+=T.clamp(ground-floorY,-dt*2.65,dt*3.3);
      hero.position.set(g.x,floorY+hop*hop*(reaction.heat?.27:.106)+(roof?flying?.073*sin(t*2.7):0:liftOff*(4.32+.119*sin(t*2.7)))+(l.ride?.385+T.boatBob(t):water*(-.466+.032*sin(t*4.6))-.37*dip),g.z);
      hero.rotation.set(1.09*dip,g.yaw+drag*PI,0,'YXZ');
      body.position.set(-.034*sway,.614-.113*pull+.133*release+.014*sin(t*2.2)+stepRise+.061*call-.106*quiet-.215*sleep-.093*tuck+.045*stop+.065*strut+.149*startle-.052*push+.019*spread*sin(phase-.71),.063*stop-.086*startle);
      body.rotation.set(.206*pull-.21*release+.177*liftOff+.022*walk+.08*run+.114*push+.034*spread*sin(phase-.47)-.195*stop-.163*strut-.14*startle+.081*peck-.137*drag,.075*shake,.056*sway-.133*lean+.074*shake);
      const gulp=sin(PI*T.clamp(((g.swallow||0)-game.time)/.7,0,1))||0;
      neck.rotation.set(-.38*gulp+.63*stretch+.585*peck-.32*stop-.34*startle-.14*strut-.23*curl-.16*call*(1-defend)-.158*alert,
        look*.215+1.21*curl,.069*shake-.095*lean-.061*sway);
      if(throat.scale)throat.scale.x=throat.scale.z=1+.14*gulp;
      throat.rotation.set(-.16*gulp+.39*stretch+.194*push+.53*peck+.12*focus-.18*alert+.34*curl,look*.24+curl*.8,.19*shake);
      nape.rotation.set(.239*stretch-.234*peck+.26*quiet+.37*curl+.036*sin(2.4*t),.17*look+.24*shake,.004*sway);
      head.rotation.set(-.103-.69*stretch-.49*peck-.37*push+.23*focus-.13*call+.37*curl+.094*sin(t*12)*preen,
        .54*look+.29*sin(1.64*t)*(1-walk)*(g.holding?0:1)+.33*shake,.164*lean+.123*focus*sin(t*2)+.153*curl);
      tail.rotation.set(-.111+.274*stop+.173*run+.147*sin(15*t)*walk,.138*sin(t*4)+.386*shake,0);
      if(scarf){
        const flutter=.027+.06*walk+.036*spread;
        scarf.rotation.set(-.56*neck.rotation.x-.11*run+flutter*sin(8.3*t+.5*phase)+.08*stop,
          .18*lean+flutter*sin(6.4*t)+.15*shake,.032*cos(5.4*t)-.13*lean);
      }
      const open=unit(.32*pull+.59*release+call*(1+.12*(g.streak||0))+.48*defend);
      top.rotation.x=-.312*open;jaw.rotation.x=.546*open+(g.holding?.1:0);
      for(const {d,leg,foot,wing,eye} of halves){
        eye.scale.y=Math.max(.055,1-sleep-unit(1-abs((t+1.21)%3.4-.125)/.094));
        // World-distance phase. The planted foot travels back exactly half a stride.
        const phaseFoot=(stride/PI+(d>0?1:0))%2,air=phaseFoot>=1;
        const swing=air?phaseFoot-1:0;
        // Match the backward speed of the planted foot at both ends of
        // swing. Ease the lift into the ground with zero vertical speed.
        const reach=swing-.5-2*swing*(1-swing)*(1-2*swing);
        const along=(air?reach:.5-phaseFoot)*T.gooseStep*walk;
        const lift=.146*sin(PI*swing)**2*walk;
        const a=1.12*liftOff-(1-water)*along*2.93+water*(.44+.922*sin(t*8+d*1.57));
        const x=g.x+d*.137*cos(g.yaw)+along*sin(g.yaw),z=g.z-d*.137*sin(g.yaw)+along*cos(g.yaw);
        const slope=wet||l.ride?0:T.clamp(surface(x,z)-floorY,-.129,.149);
        leg.rotation.x=a;leg.position.z=along+.297*sin(a);
        leg.position.y=.063+.297*cos(a)+lift+slope+.118*water+.148*startle+.184*liftOff;
        foot.rotation.x=-a+.41*sin(swing*2*PI)*sin(PI*swing)*walk+water*(.37+sin(t*8+d)*.52);
        wing(unit(spread+lean*d*.22*spread),phase,run,defend);
      }
      hero.updateMatrixWorld(true);
    };
  };
})(globalThis.Trail);
