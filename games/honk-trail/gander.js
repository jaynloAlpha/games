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
    return (open,phase,run,show,glide)=>{
      if(closed&&open===0)return;
      closed=open===0;
      const out=open*open*(3-2*open),fold=4*out*(1-out);
      const beat=sin(phase-side*.052)*open*(1-.61*show)*(1-.86*glide);
      const lag=sin(phase-side*.052-.72)*open*(1-.61*show)*(1-.86*glide);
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
  // Visual beats in seconds, tuned for the follow camera. The feet and
  // collision centre retain their locomotion pose throughout the performance.
  function response(m){
    const p={pitch:0,roll:0,neck:0,turn:0,bill:0,spread:0,tail:0,blink:0,chirp:0,lift:0};
    if(!m||m.level<2)return p;
    const t=m.age,{kind:k,level:n}=m;
    const beat=(start,end)=>sin(PI*unit((t-start)/(end-start)))**2;
    const hold=(a,b,c,d)=>T.smooth(a,b,t)*(1-T.smooth(c,d,t));
    const end=m.duration;
    const w=m.weight*T.smooth(0,.09,t)*(1-T.smooth(end*.78,end,t));
    if(k==='fish'){
      const tug=m.big?beat(.08,.57):.31*beat(0,.27);
      const proud=m.big?hold(.38,.83,end*.79,end):m.level>=3?hold(.12,.53,.84,1.32):beat(.12,.74);
      p.pitch=.23*tug-.124*proud;
      p.roll=.16*tug-.042*proud;
      p.neck=.33*tug-.26*proud;
      p.turn=(m.side||1)*(-.28*tug+.71*proud);
      p.bill=.21*tug-.09*proud;p.blink=tug;
      p.tail=proud*.48*sin(19*t);
      p.lift=-.12*tug+.075*proud;
      p.spread=.57*tug+(m.rare?.95:.42)*proud;
    }else if(k==='homecoming'){
      const up=hold(.12,.55,1.69,2.48);
      // Bend before pushing off. The whole rig leaves the ground, so the
      // shins stay joined to the belly through the jump and landing.
      const air=unit((t-.38)/.56);
      p.leap=.15*4*air*(1-air);
      p.spread=.96*up+.04*beat(1.4,2);
      p.lift=-.062*beat(.08,.39)+.029*up-.061*beat(.89,1.14);
      p.bill=.32*beat(.14,.79)+.33*beat(1.32,1.86);
      p.neck=-.17*up;p.turn=.47*beat(.86,1.31)-.4*beat(1.38,2.32);
      p.tail=.48*sin(16*t)*up;
    }else if(k==='partner'){
      p.turn=(m.look??.51)*hold(0,.41,1.12,1.55);
      p.roll=.12*beat(.1,.93);p.bill=.33*beat(.26,1.21);
      p.neck=.24*beat(.45,.92)-.3*beat(.79,1.34);
      p.chirp=beat(.82,1.16);p.tail=.57*sin(15*t)*beat(.95,2.03);
      p.spread=.47*beat(.99,1.86);
    }else if(k==='gate'||k==='ruin'){
      const watch=hold(.22,.68,1.72,2.2);
      p.bill=-.22*watch;p.neck=-.156*watch;
      p.roll=.071*beat(.09,.87);p.spread=.29*beat(.91,1.74);
      p.turn=m.look||0;p.turn*=watch;
    }else if(k==='gift'||k==='badge'||k==='coffer'){
      const present=hold(.28,.78,1.52,2.15);
      p.blink=beat(.04,.31);p.neck=-.23*present;
      p.bill=-.235*beat(.15,.93);p.spread=(n>=4?.96:.52)*present;
      p.lift=.084*present;p.tail=.53*present*sin(15*t);p.chirp=.66*beat(.66,1.1);
    }else if(k==='picnic'){
      p.turn=.62*sin(t*3.5);const bite=beat(1.28,2.01);
      p.neck=.69*bite;p.pitch=.19*bite;p.chirp=.7*bite;
      p.spread=.74*beat(1.92,3.06);p.blink=beat(1.93,2.65);
    }else if(k==='wildlife'||k==='keepsake'||k==='secret'){
      p.roll=.105;p.turn=.23;p.bill=.39*beat(0,.68);
      p.neck=.16*beat(.02,.34)-.14*beat(.28,.71);
    }else{
      p.neck=.23*beat(0,.34)-.25*beat(.24,1.02);
      p.lift=.07*beat(.28,1.04);p.spread=(n>2?.67:.29)*beat(.18,1.23);
      p.tail=.39*sin(t*17);p.turn=.36*beat(.07,1.13);p.blink=beat(.33,.67);
    }
    if(n===5&&k!=='picnic'){
      const finale=hold(1.48,2.07,2.44,3.18);
      p.spread=Math.max(p.spread,finale);p.pitch-=.15*finale;
      p.neck-=.23*finale;p.turn+=.49*finale*sin((t-1.94)*3);
      p.chirp+=.93*beat(1.82,2.34);p.tail+=.39*sin(17*t)*finale;
    }
    for(const key in p)p[key]*=w;
    return p;
  }
  T.rewardPose=response;
  T.gander=function(game,hero,part,burst){
    const g=game.goose,l=game.life,body=part('Body'),head=part('Head'),neck=part('Neck');
    const throat=part('Throat'),nape=part('Nape'),tail=part('Tail'),scarf=part('Scarf'),top=part('BeakTop'),jaw=part('BeakBottom');
    const halves=[-1,1].map(d=>{
      const j=n=>part(n+(d<0?'L':'R'));
      return {d,leg:j('Leg'),foot:j('Foot'),wing:flightSurface(j('Wing'),d),eye:j('Eye')};
    });
    let floorY, yaw=g.yaw,lean=0,brake=0,pace=0,spread=0,phase=0,alert=0,rest=0,water=0,dip=0,dry=0;
    let ready=0,liftOff=0,look=0,focus=0,quiet=0,drag=0,tuck=0,sleep=0,preen=0;
    const state=game.body||{};
    let paddle=0,lastX=g.x,lastZ=g.z;
    let low=0,roll=0,nest=0,tug=0;
    return function pose(t,dt,wet){
      const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt));
      const flying=l.trip?.flight||['glide','return'].includes(l.trip?.cave?.travel?.style);
      liftOff=smooth(liftOff,flying?1:0,5.6);
      const speed=flying?0:g.speed||0,stride=g.stride,turn=Math.atan2(sin(g.yaw-yaw),cos(g.yaw-yaw));
      lean=smooth(lean,T.clamp(turn/Math.max(.01,dt)*.108,-1,1),9);yaw=g.yaw;
      if((pace>5&&speed<.1||game.frolic?.braking)&&!brake)brake=.32;
      brake=Math.max(0,brake-dt);
      low=state.tucked?1:smooth(low,state.low?1:0,10);
      roll=smooth(roll,state.dead?1:0,8);
      nest=smooth(nest,state.brood?1:0,7);
      tug=smooth(tug,game.frolic?.tug?.48+.52*game.frolic.pull:state.grip?1:game.trails.pull?.6+.4*game.trails.charge:0,14);
      dry=state.shake||0;
      const extend=sin(PI*(state.reach||0)/.69),high=state.high?extend:0;
      const trumpet=sin(PI*(state.long||0)/.91);
      pace=smooth(pace,speed,16);
      const walk=unit(pace*.61),run=T.smooth(4.15,6.35,pace),stop=sin(PI*brake/.32);
      const openingTime=l.trip?.cave?.opening||game.trip.explore?.opening?.t||0;
      const pull=openingTime?T.unlatch(openingTime).pull:0;
      const release=openingTime?sin(PI*T.smooth(.39,.93,openingTime)):0;
      const call=Math.max(trumpet,sin(PI*g.honk/.74)),peck=Math.max(sin(PI*g.peck/.38),pull),defend=l.display;
      const m=game.feedback?.active;
      if(m?.kind==='partner'&&m.look==null&&game.trip.towns.friend){
        const a=T.angle(g,game.trip.towns.friend)-g.yaw;
        m.look=T.clamp(Math.atan2(sin(a),cos(a)),-.94,.94);
      }
      const react=response(m);
      const strut=m?.kind==='task'?sin(PI*unit(m.age/m.duration))*m.weight*(1-walk)*(1-defend):0;
      const reaction=game.trip.road;
      const hop=sin(PI*reaction.impact/.56);
      const startle=Math.max(hop,sin(PI*unit(((g.startled||0)-game.time)/.53)));
      const action=strut+startle+walk+call+peck+l.flap+defend+(g.holding||g.minnow?1:0)+(m?.weight||0);
      rest=action>.04?0:rest+dt;
      sleep=smooth(sleep,g.snooze>game.time?1:0,5);
      preen=smooth(preen,state.preen||!state.low&&!state.grip&&!state.brood&&rest>3.6&&rest%9<1.35&&!wet?1:0,6);
      quiet=smooth(quiet,g.quiet&&!state.low&&(walk||Math.abs(reaction.cover)>.68)&&!wet?1:0,10);
      drag=smooth(drag,g.holding?.drag&&walk?1:0,11);
      tuck=smooth(tuck,l.duck?1:0,10);
      water=smooth(water,wet&&!flying&&!l.ride?1:0,12);
      dip=smooth(dip,l.dive?Math.min(1,l.dive*3):0,8);
      const shakeTime=l.trip?.cave?.shake||0;
      const shake=.88*sin(shakeTime*37)*sin(PI*shakeTime/.84)+sin(dry*39)*sin(PI*dry/.82)+hop*sin(reaction.impact*25)*.68;
      const nearby=(game.intent===undefined?game.nearest():game.intent)||game.almanac?.look;
      const target=nearby&&!state.tucked&&!g.minnow&&!(m?.weight>.08&&m.level>=3)&&T.dist(g,nearby)>.38&&g.honk<=0&&g.peck<=0&&!l.flap&&!g.holding;
      const direction=target?T.angle(g,nearby)-g.yaw:0;
      look=smooth(look,T.clamp(Math.atan2(sin(direction),cos(direction)),-1.04,1.04)*(1-.67*walk),7);
      focus=smooth(focus,target?1-.62*walk:0,7);
      const surprise=game.npcs.some(n=>n.mode==='chase'&&T.dist(n,g)<3.6);
      alert=smooth(alert,surprise&&!defend&&!state.low?1:0,8);
      const impact=sin(PI*(game.trip.roof?.compression||0)/.36)*(1-water);
      const brace=abs(lean)*walk*(1-water)*(1-low);
      const wingBeat=l.flap>0?unit(l.flap*4):0;
      const feel=game.frolic||{},wake=feel.stretch||0,drowsy=feel.drowsy||0,bank=feel.bank||0;
      const opening=Math.max(wake*.81,abs(bank)*.41,Math.min(.73,(game.trip?.roof?.fall||0)*.096),impact*.55,brace*.33,(state.skid||0)*.57,react.spread,liftOff,release*.78,startle*.61,strut*.29,wingBeat,defend,run*.34,stop*.49,call*.24,abs(shake)*.42);
      spread=smooth(spread,opening,opening>spread?12:8);
      if(spread<.001)spread=0;
      const plumage=game.home?.coat||0;
      const rhythm=[5.2,6.2,4.44,5.67][plumage];
      const airState=l.trip.air,glide=flying?Math.max(airState.low,.72*airState.bank,unit(airState.lift*.38)):0;
      phase=spread>.025?phase+dt*(flying?rhythm+(rhythm-.64)*sin((plumage===3?1.37:.96)*t):defend>.4?6.5+run*2:13):0;
      ready=smooth(ready,state.prepare||0,12);
      const push=defend*(.89+.14*call),stretch=Math.max(.27*ready,.95*low,.76*tug,extend-.72*high,liftOff*.87,quiet*.6,.06*walk+.46*run,peck,tuck,drag*.81,push);
      // The pelvis shifts over the supporting foot. A small counter-roll
      // at the base of the neck keeps the bill steady, including carried items.
      const sway=sin(stride)*walk*(1-water)*(1-.37*run);
      const stepRise=.019*sway*sway;
      const curl=Math.max(preen,sleep);
      // Follow the same surface as the foot contacts, including front steps.
      const roof=l.trip?.roof,inside=l.trip?.cave?.active;
      const surface=l.rooms?.active?()=>0:inside?(x,z)=>{const c=l.trip.cave;return c.travel||!c.pass(x,z)?c.ground():c.floor(x,z);}:game.aerial?.ride?(x,z)=>T.wild.skyRoutes.deckHeight(game.aerial.ride,x,z):roof?.on?(x,z)=>T.roofs.at(x,z)??roof.y:flying?game.map.floor:game.map.footing;
      const ground=l.rooms?.ride?surface(g.x,g.z)+.48:inside?l.trip.cave.ground():roof?.y??surface(g.x,g.z);
      if(l.rooms?.active||l.rooms?.ride||inside||roof?.y!=null||floorY===undefined||!dt||l.ride||abs(ground-floorY)>4)floorY=ground;
      else if(flying)floorY=smooth(floorY,ground,6.67);
      else if(abs(ground-floorY)>.72)floorY=ground;
      else floorY+=T.clamp(ground-floorY,-dt*2.65,dt*3.3);
      hero.position.set(g.x,floorY+hop*hop*(reaction.heat?.27:.106)+(roof?flying?.073*sin(t*2.7):0:liftOff*(4.32+.119*sin(t*2.7)))+(l.journeys?.voyage?.27+T.boatBob(t):l.ride?.385+T.boatBob(t):water*(-.466+.032*sin(t*4.6))-.37*dip),g.z);
      hero.rotation.set(1.09*dip,g.yaw+drag*PI,0,'YXZ');
      if(react.leap)hero.position.y+=react.leap;
      body.position.set(-.034*sway,.614-.052*ready-.113*pull+.133*release+.014*sin(t*2.2)+stepRise+.061*call-.106*quiet-.215*sleep-.093*tuck+.045*stop+.065*strut+.149*startle-.052*push+.019*spread*sin(phase-.71),.063*stop-.086*startle);
      body.rotation.set((flying?airState.pitch||0:0)+.092*glide+.206*pull-.21*release+.177*liftOff+.022*walk+.08*run+.114*push+.034*spread*sin(phase-.47)-.195*stop-.163*strut-.14*startle+.081*peck-.137*drag,.075*shake,-.27*airState.bank+.056*sway-.133*lean+.074*shake);
      body.position.y-=impact*.119+.034*brace;
      body.position.x+=lean*.059*walk*(1-water);
      body.rotation.x+=impact*.148;
      body.rotation.z+=lean*liftOff*(plumage===2?-.29:-.14);
      body.rotation.z-=.146*bank;
      body.rotation.x+=(feel.pitch||0)+.12*drowsy-.094*wake;
      body.position.y-=.083*drowsy;
      const gulp=sin(PI*T.clamp(((g.swallow||0)-game.time)/.7,0,1))||0;
      neck.rotation.set(-.38*gulp+.63*stretch+.585*peck-.32*stop-.34*startle-.14*strut-.23*curl-.16*call*(1-defend)-.158*alert,
        look*.215+1.21*curl,.069*shake-.095*lean-.061*sway);
      if(throat.scale)throat.scale.x=throat.scale.z=1+.14*gulp;
      throat.rotation.set(-.16*gulp+.39*stretch+.194*push+.53*peck+.12*focus-.18*alert+.34*curl,look*.24+curl*.8,.19*shake);
      nape.rotation.set(.239*stretch-.234*peck+.26*quiet+.37*curl+.036*sin(2.4*t),.17*look+.24*shake,.004*sway);
      head.rotation.set(-.103-.69*stretch-.49*peck-.37*push+.23*focus-.13*call+.37*curl+.094*sin(t*12)*preen,
        .54*look+.29*sin(1.64*t)*(1-walk)*(g.holding||g.minnow?0:1-(m?.weight||0))+.33*shake,.164*lean+.123*focus*sin(t*2)+.153*curl);
      tail.rotation.set(-.111+.274*stop+.173*run+.147*sin(15*t)*walk,.138*sin(t*4)+.386*shake,0);
      // Compression precedes the sideways roll. Fold the legs towards
      // the breast and leave the bill clear of the ground at full reach.
      body.position.y+=-.185*low-.136*nest+.074*roll+.11*high;
      body.rotation.z+=roll*1.29;
      body.rotation.x+=.084*tug+.088*low-.07*nest;
      if(neck.scale)neck.scale.y=1-.15*low+.44*extend+.16*trumpet+.09*tug;
      neck.rotation.x+=.073*low+.11*extend-.16*high-.16*trumpet+.16*nest;
      head.rotation.x+=.18*roll+.24*tug-.18*high;
      head.rotation.z+=.19*roll+.12*preen*sin(t*15);
      neck.rotation.x+=.51*drowsy-.205*wake+.26*tug;
      head.rotation.z+=.28*drowsy+.14*wake*sin(t*14);
      head.rotation.x+=.24*drowsy-(feel.flick||0)*.44;
      tail.rotation.x+=.3*tug+.13*nest;
      body.position.y+=react.lift;body.rotation.x+=react.pitch;body.rotation.z+=react.roll;
      if(m?.kind==='fish'&&wet){
        // Turn the swimming torso with the display, without steering the player.
        const toward=(T.bearing||0)-g.yaw;
        body.rotation.y+=react.turn*.65*T.smooth(.2,-.9,cos(toward));
      }
      neck.rotation.x+=react.neck;neck.rotation.y+=react.turn*.38;
      head.rotation.y+=react.turn*.62;head.rotation.z+=react.bill;
      tail.rotation.y+=react.tail;
      if(scarf){
        const flutter=.009+.013*walk+.01*spread;
        scarf.rotation.set(-.56*neck.rotation.x-.11*run+flutter*sin(8.3*t+.5*phase)+.08*stop,
          .18*lean+flutter*sin(6.4*t)+.15*shake,.032*cos(5.4*t)-.13*lean);
      }
      const open=unit(.23*tug+.38*extend+react.chirp+.32*pull+.59*release+call*(1+.12*(g.streak||0))+.48*defend);
      top.rotation.x=-.312*open-(g.minnow?.082:0);jaw.rotation.x=.546*open+(feel.carry?.18:g.holding?.1:g.minnow?.285:0);
      paddle+=dt*(2.96+walk*5.58);
      const cy=cos(g.yaw),sy=sin(g.yaw);
      const dx=g.x-lastX,dz=g.z-lastZ;lastX=g.x;lastZ=g.z;
      const travel=Math.hypot(dx,dz);
      const pivot=dt&&travel>.002&&travel<1.2?T.clamp(Math.atan2(dx*cy-dz*sy,dx*sy+dz*cy),-1.3,1.3):0;
      for(const side of halves){
        const {d,leg,foot,wing,eye}=side;
        eye.scale.y=m?.kind==='homecoming'&&m.age<.85?1:Math.max(.055,1-drowsy-sleep-roll-.83*react.blink-unit(1-abs((t+1.21)%3.4-.125)/.094));
        // World-distance phase. The planted foot travels back exactly half a stride.
        const phaseFoot=(stride/PI+(d>0?1:0))%2,air=phaseFoot>=1;
        const swing=air?phaseFoot-1:0;
        // Match the backward speed of the planted foot at both ends of
        // swing. Ease the lift into the ground with zero vertical speed.
        const reach=swing-.5-2*swing*(1-swing)*(1-2*swing);
        const along=(air?reach:.5-phaseFoot)*T.gooseStep*walk;
        let lift=.146*sin(PI*swing)**2*walk;
        const stroke=paddle+d*PI*.5,drive=.28+.72*walk;
        const sweep=.44+(.59-.28*d*lean)*drive*sin(stroke);
        const a=1.12*liftOff-(1-water)*along*2.93+water*sweep;
        // Pivot on the loaded foot in world space. Bleed the small
        // remaining correction away during recovery, before the next plant.
        let sideX=d*.137,fore=along;
        const supporting=!air&&walk>.91&&speed>1.5&&!wet&&!l.ride&&!flying&&
          liftOff<.12&&!low&&!drag&&!tug&&!roll&&!nest&&!startle&&!state.skid;
        if(!supporting||travel>1.2)side.contact=null;
        // During a sudden change of heading, let the incoming web sweep
        // into the new line of travel before loading it. Keep the heel
        // on its own side of the pelvis even on a full reversal.
        if(supporting&&!side.contact){
          const turnIn=T.smooth(.45,1.25,abs(pivot));
          const u=sideX*cos(pivot)+along*sin(pivot);
          const v=along*cos(pivot)-sideX*sin(pivot);
          const touch=turnIn*(1-T.smooth(.08,.4,phaseFoot));
          if(touch>.06)lift+=.063*touch;
          else{
            const across=d*T.clamp(u*d,.048,.263);
            side.contact={x:g.x+across*cy+v*sy,z:g.z-across*sy+v*cy,yaw:g.yaw+pivot*.51};
          }
        }
        const f=side.contact;
        if(f){
          const x=f.x-g.x,z=f.z-g.z;
          const u=x*cy-z*sy,v=x*sy+z*cy;
          side.dx=d*T.clamp(u*d,.044,.271)-sideX;
          side.dz=T.clamp(v,-.386,.386)-along;
          side.twist=T.clamp(Math.atan2(sin(f.yaw-g.yaw),cos(f.yaw-g.yaw)),-.56,.56);
        }else{
          const fade=dt?Math.exp(-dt*31):0;
          side.dx=(side.dx||0)*fade;side.dz=(side.dz||0)*fade;side.twist=(side.twist||0)*fade;
        }
        sideX+=side.dx;fore+=side.dz;
        const slope=wet||l.ride?0:T.clamp(surface(g.x+sideX*cy+fore*sy,g.z-sideX*sy+fore*cy)-floorY,-.129,.149);
        leg.rotation.x=a;leg.position.x=sideX+water*d*.066*drive*cos(stroke);
        leg.position.z=(1-water)*(fore+.297*sin(a))+water*.041;
        leg.position.y=.063+.297*cos(a)+lift*(1-water)+slope+.118*water+.148*startle+.184*liftOff;
        foot.rotation.x=-a+(1-water)*.41*sin(swing*2*PI)*sin(PI*swing)*walk+water*(.63+.57*drive*cos(stroke-.45));
        foot.rotation.y=side.twist+water*d*(.23+.17*cos(stroke));
        leg.position.y+=.09*nest+.065*low+.23*roll;
        leg.rotation.x+=.66*low+.42*nest+.41*roll;
        foot.rotation.x-=.64*low+.4*nest;
        const posing=m?.kind==='homecoming'&&m.age<1;
        const hold=posing?m.weight*(1-T.smooth(.76,1,m.age)):0;
        wing(unit(spread+Math.max(0,-bank*d)*.34+lean*d*.22*spread+d*.11*brace*lean),phase,run,Math.max(defend,hold),glide);
      }
      hero.updateMatrixWorld(true);
    };
  };
})(globalThis.Trail);
