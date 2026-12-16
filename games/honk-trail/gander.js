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
  T.gander=function(game,hero,part,burst){
    const g=game.goose,l=game.life,body=part('Body'),head=part('Head'),neck=part('Neck');
    const throat=part('Throat'),nape=part('Nape'),tail=part('Tail'),scarf=part('Scarf'),top=part('BeakTop'),jaw=part('BeakBottom');
    const halves=[-1,1].map(d=>{
      const j=n=>part(n+(d<0?'L':'R'));
      return {d,leg:j('Leg'),foot:j('Foot'),wing:flightSurface(j('Wing'),d),eye:j('Eye')};
    });
    let yaw=g.yaw,lean=0,brake=0,pace=0,spread=0,phase=0,alert=0,rest=0,water=0,dip=0,dry=0;
    let look=0,focus=0,quiet=0,drag=0,tuck=0,sleep=0,preen=0;
    return function pose(t,dt,wet){
      const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt));
      const speed=g.speed||0,stride=g.stride,turn=Math.atan2(sin(g.yaw-yaw),cos(g.yaw-yaw));
      lean=smooth(lean,T.clamp(turn/Math.max(.01,dt)*.108,-1,1),9);yaw=g.yaw;
      if(pace>3.2&&speed<.1&&!brake)brake=.32;
      brake=Math.max(0,brake-dt);
      if(water>.65&&!wet&&!l.ride&&!dry){dry=.82;burst(g,'blue',9);}
      dry=Math.max(0,dry-dt);
      pace=smooth(pace,speed,16);
      const walk=unit(pace*.61),run=unit((pace-3)/3),stop=sin(PI*brake/.32);
      const call=sin(PI*g.honk/.74),peck=sin(PI*g.peck/.38),defend=l.display;
      const proud=unit(((g.proud||0)-game.time)/1.32);
      const strut=sin(PI*proud)*(1-walk)*(1-defend);
      const startle=sin(PI*unit(((g.startled||0)-game.time)/.53));
      const action=strut+startle+walk+call+peck+l.flap+defend+(g.holding?1:0);
      rest=action>.04?0:rest+dt;
      sleep=smooth(sleep,g.snooze>game.time?1:0,5);
      preen=smooth(preen,rest>3.6&&rest%9<1.35&&!wet?1:0,6);
      quiet=smooth(quiet,g.quiet&&walk&&!wet?1:0,10);
      drag=smooth(drag,g.holding?.drag&&walk?1:0,11);
      tuck=smooth(tuck,l.duck?1:0,10);
      water=smooth(water,wet&&!l.ride?1:0,12);
      dip=smooth(dip,l.dive?Math.min(1,l.dive*3):0,8);
      const shake=sin(dry*39)*sin(PI*dry/.82);
      const nearby=game.nearest();
      const target=nearby&&T.dist(g,nearby)>.38&&g.honk<=0&&g.peck<=0&&!l.flap&&!g.holding;
      const direction=target?T.angle(g,nearby)-g.yaw:0;
      look=smooth(look,T.clamp(Math.atan2(sin(direction),cos(direction)),-1.04,1.04),8);
      focus=smooth(focus,target?1:0,8);
      const surprise=game.npcs.some(n=>n.mode==='chase'&&T.dist(n,g)<3.6);
      alert=smooth(alert,surprise&&!defend?1:0,8);
      const wingBeat=l.flap>0?unit(l.flap*4):0;
      const opening=Math.max(startle*.61,strut*.29,wingBeat,defend,run*.34,stop*.49,call*.24,abs(shake)*.42);
      spread=smooth(spread,opening,opening>spread?12:8);
      if(spread<.001)spread=0;
      phase=spread>.025?phase+dt*(defend>.4?6.5+run*2:13):0;
      const push=defend*(.89+.14*call),stretch=Math.max(quiet*.6,run*.52,peck,tuck,drag*.81,push);
      const sway=sin(stride)*walk*(1-water);
      const curl=Math.max(preen,sleep);
      hero.position.set(g.x,T.floor(g.x,g.z)+(l.ride?.39:water*(-.466+.032*sin(t*4.6))-.37*dip),g.z);
      hero.rotation.set(1.09*dip,g.yaw+drag*PI,0,'YXZ');
      body.position.set(-.061*sway,.614+.014*sin(t*2.2)+abs(sway)*.047+.061*call-.106*quiet-.215*sleep-.093*tuck+.045*stop+.065*strut+.149*startle-.052*push+.019*spread*sin(phase-.71),.063*stop-.086*startle);
      body.rotation.set(.102*run+.114*push+.034*spread*sin(phase-.47)-.195*stop-.163*strut-.14*startle+.081*peck-.137*drag,.075*shake,.089*sway-.18*lean+.074*shake);
      neck.rotation.set(.63*stretch+.585*peck-.32*stop-.34*startle-.14*strut-.23*curl-.16*call*(1-defend)-.158*alert,
        look*.215+1.21*curl,.069*shake-.095*lean);
      throat.rotation.set(.39*stretch+.194*push+.53*peck+.12*focus-.18*alert+.34*curl,look*.24+curl*.8,.19*shake);
      nape.rotation.set(.239*stretch-.234*peck+.26*quiet+.37*curl+.036*sin(2.4*t),.17*look+.24*shake,.058*sway);
      head.rotation.set(-.103-.69*stretch-.49*peck-.37*push+.23*focus-.13*call+.37*curl+.094*sin(t*12)*preen,
        .54*look+.29*sin(1.64*t)*(1-walk)*(g.holding?0:1)+.33*shake,.164*lean+.123*focus*sin(t*2)+.153*curl);
      tail.rotation.set(-.111+.274*stop+.173*run+.147*sin(15*t)*walk,.138*sin(t*4)+.386*shake,0);
      if(scarf){
        const flutter=.027+.06*walk+.036*spread;
        scarf.rotation.set(-.56*neck.rotation.x-.11*run+flutter*sin(8.3*t+.5*phase)+.08*stop,
          .18*lean+flutter*sin(6.4*t)+.15*shake,.032*cos(5.4*t)-.13*lean);
      }
      const open=unit(call*(1+.12*(g.streak||0))+.48*defend);
      top.rotation.x=-.312*open;jaw.rotation.x=.546*open+(g.holding?.1:0);
      for(const {d,leg,foot,wing,eye} of halves){
        eye.scale.y=Math.max(.055,1-sleep-unit(1-abs((t+1.21)%3.4-.125)/.094));
        // World-distance phase. The planted foot travels back exactly half a stride.
        const phaseFoot=(stride/PI+(d>0?1:0))%2,air=phaseFoot>=1;
        const swing=air?phaseFoot-1:0;
        const along=(air?-.5+.5*(1-cos(PI*swing)):.5-phaseFoot)*PI/6.2*walk;
        const lift=air?.152*sin(PI*swing)*walk:0;
        const a=-(1-water)*along*2.93+water*(.44+.922*sin(t*8+d*1.57));
        const x=g.x+d*.137*cos(g.yaw)+along*sin(g.yaw),z=g.z-d*.137*sin(g.yaw)+along*cos(g.yaw);
        const slope=wet||l.ride?0:T.clamp(T.floor(x,z)-T.floor(g.x,g.z),-.129,.149);
        leg.rotation.x=a;leg.position.z=along+.297*sin(a);
        leg.position.y=.063+.297*cos(a)+lift+slope+.118*water+.148*startle;
        foot.rotation.x=-a+.41*sin(swing*2*PI)+water*(.37+sin(t*8+d)*.52);
        wing(unit(spread+lean*d*.22*spread),phase,run,defend);
      }
      hero.updateMatrixWorld(true);
    };
  };
})(globalThis.Trail);
