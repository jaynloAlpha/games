// Coordinates are local to the fighter, with the floor at y = 0 and the nose pointing right.
const Cats = (() => {
  const { ease, clamp } = Duel;
  const roll = new Image();
  roll.src = 'roll.webp';
  const studio = new Image();
  studio.src = 'studio.webp?v=2';
  const atlas = Object.fromEntries(Roster.map(({kind},i) => [kind,i]));
  const lerp = (a, b, t) => a + (b - a) * t;
  function blend(point, x, y, weight) {
    point.x = lerp(point.x, x, weight);
    point.y = lerp(point.y, y, weight);
  }

  function pose(cat, clock) {
    const { style } = cat;
    const time = clock * style.tempo + cat.id * 2.7;
    const breath = Math.sin(time * 3.8);
    const attack = Duel.strike(cat);
    const f = cat.frame;
    const state = cat.state;
    const win = state === 'win' ? ease(f / 18) : 0;
    const down = state === 'down' ? ease(f / 10) : 0;
    const air = ease(cat.y / 62);
    const rise = clamp(cat.vy / 16, -1, 1);
    const dash = state === 'dash' ? Math.sin(Math.PI * f / 11) : 0;
    const guard = cat.brace;
    const launched = state === 'hurt' ? air : 0;
    const recoil = cat.reaction * (cat.heavy ? 1.3 : .82) + (state === 'stagger' ? .6 : 0);
    const coil = state === 'coil' ? (f + 1) / 4 : 0;
    const weight = air * .40 + coil + cat.landing * .82 + guard * .65 + dash;
    let load = 0, thrust = 0, lift = 0, swipe = 0, stretch = 0;
    if (attack) {
      const { t, heavy, index } = attack;
      const wind = attack.power ? attack.move.start-2 : (attack.art || attack.skill) && !index ? Math.max(5,attack.move.start-2) :
        state === 'flurry' && !index ? 10 : 4;
      load = ease((t + wind + 2) / wind) * (1 - ease((t + 4) / 4));
      const gap = attack.move.beats?.[index+1]?.[0] - attack.move.beats?.[index]?.[0];
      const release = gap ? Math.max(2, gap-4) : state === 'flurry' ? 6 : 11;
      thrust = ease((t + 3) / 3) * (1 - ease((t - 2) / release));
      stretch = (heavy ? 1.25 : .8) * attack.extension / attack.reach;
      lift = load * stretch;
      swipe = ease((t + 3) / 3) * (1 - ease((t - 3) / (heavy ? 13 : 8)));
      if (gap) swipe = thrust;
      if (state === 'dive') swipe = ease((f - 1) / 5) * (1 - ease((t - 14) / 10));
    }
    const lean = 34 * thrust * stretch - 28 * lift - 40 * recoil - 24 * guard + 17 * dash;
    const base = Stances.stance(cat,time,attack);
    const { hip, shoulder, head, paws } = base;
    const upright = base.tall || style.kind === 'snow';
    const pressure = Math.max(swipe,thrust);
    const armStrike = !(attack?.signature || attack?.chase) || !['bamboo','tank','volt','calico','sand'].includes(style.kind);
    const extension = (attack?.extension || 0) / style.width;
    const fall = Math.max(air,dash,.64 * guard,.7 * recoil);
    const fold = clamp(Math.max(fall,pressure * (upright ? .32 : .58)),0,1);
    blend(hip, -61, -91, fold);
    blend(shoulder, 44, -108, fold);
    blend(head, 91, -125, fold);
    hip.x += lean*.28 + 28*pressure - air*7;
    hip.y += weight*16 + lift*13 + 25*rise*air + 17*launched;
    shoulder.x += lean;
    shoulder.y += weight*21 - lift*18 - 20*recoil - 31*win - 24*rise*air - 32*launched;
    head.x += lean*.82 - 5*lift - 22*launched;
    head.y += weight*19 - lift*13 - 16*thrust - 10*rise*air - 28*recoil - 20*win - 39*launched;
    head.angle += .09*thrust - .35*recoil - .23*lift - .2*win - .21*rise*air - .48*launched;
    if (attack && state !== 'dive' && armStrike) {
      const reach = ['baby','box','tiger'].includes(style.kind) ? 115 : 132;
      const forward = Math.max(0,extension - reach - shoulder.x) * pressure;
      shoulder.x += forward;
      hip.x += forward*.46;
      head.x += forward*.73;
      if (upright) {
        blend(paws[attack.far ? 3 : 1],shoulder.x+25,shoulder.y+35,pressure);
        blend(paws[0],29,-20,pressure);
      }
    }
    const tuckJump=base.tall && state!=='dive';
    if (tuckJump) {
      blend(hip,-24,-82,air);
      blend(shoulder,25,-137,air);
      blend(head,60,-175,air);
      blend(paws[0],39,-65+24*rise,air);
      blend(paws[2],-85-18*rise,-46+20*rise,air);
      blend(paws[1],112,-122-42*rise,air);
      blend(paws[3],36,-82-16*rise,air);
    } else {
      blend(paws[0], -100 - 33 * rise, -55 + 23 * rise, air);
      blend(paws[2], -147 - 24 * rise, -37 + 16 * rise, air);
      blend(paws[1], 182 + 20 * rise, -80 - 60 * rise, air);
      blend(paws[3], 118 + 38 * rise, -37 - 30 * rise, air);
    }
    blend(paws[1], head.x + 62, head.y + 25, guard);
    blend(paws[3], head.x + 35, head.y + 39, guard);
    blend(paws[3], 19, -45, clamp(recoil, 0, 1));
    blend(paws[1], 85, -49, clamp(recoil, 0, 1));
    blend(paws[0], -46, -35, launched);
    blend(paws[2], -101, -32, launched);
    blend(paws[1], 147, -105 - 66 * rise, launched);
    blend(paws[3], 88, -49 - 24 * rise, launched);
    if (attack && (armStrike || state === 'dive')) {
      const paw = paws[attack.far ? 1 : 3];
      const raised = attack.heavy || state === 'smash' || (state === 'flurry' && !attack.index);
      blend(paw, raised ? -13 : 56, raised ? -202 : -103, load);
      const arc = clamp(attack.t / 6, 0, 1);
      const y = attack.signature ? -attack.level + (attack.far ? -1 : 1) * 48 * arc :
        state === 'dive' ? -43 : (attack.far ? -78 - 51 * arc : -95 + 53 * arc);
      blend(paw, (attack.extension - 14 - arc * 20) / style.width, y / style.height, swipe);
      if (state === 'dive') blend(paws[1], 158, -62, swipe);
    }
    if (down) {
      blend(hip, -69, -39, down);
      blend(shoulder, 39, -35, down);
      blend(head, 103, -53*style.head, down);
      head.angle += down * .34;
      blend(paws[0], -68, -17, down);
      blend(paws[1], 82, -18, down);
      blend(paws[2], -139, -10, down);
      blend(paws[3], 155, -10, down);
    }
    const p = { ...base, time, attack, swipe, load, thrust, dash, recoil, guard, down, win,
      arch: 2*breath - 11*thrust + 6*lift - 9*down + 8*recoil,
      flow: cat.tailFlow, launched, twist: 0, tuck: 0, kick: 0 };
    stylePose(cat, p);
    if (attack?.art) artPose(cat,p);
    if (attack?.form) commandPose(cat,p);
    else if (attack?.skill) skillPose(cat,p);
    else if (attack?.signature || attack?.chase) travelPose(cat,p);
    if (state === 'dash' || state === 'guard' || state === 'block') footwork(cat,p);
    if (cat.crouch>.01 && !cat.grip) crouchPose(cat,p);
    if(cat.grip || state==='grab' || state==='release' || state==='throwing' || state==='caught') clinchPose(cat,p);
    if (win) celebrate(cat,p);
    if (state === 'jab' || state === 'cross') quickPose(style.kind, p);
    if (state === 'hurt') hitPose(cat, p);
    if (!p.tuck && !p.kick && !down) {
      // Bring the trailing leg under the pelvis on a long lunge instead of stretching
      // the shin. The planted stride phase remains independent of this recovery step.
      for (const i of [0,2]) {
        const paw=paws[i];
        const dx=paw.x-hip.x, dy=paw.y-hip.y;
        const limit=style.kind==='baby'?103:style.kind==='tank'?111:141;
        const distance=Math.hypot(dx,dy);
        if (distance>limit && (attack || air || recoil>.1)) {
          const k=limit/distance;
          paw.x=hip.x+dx*k;
          paw.y=hip.y+dy*k;
        }
      }
      if (attack && armStrike && !air) {
        // Move the shoulder rather than shortening the active contact.
        const paw=paws[attack.far?1:3];
        const gap=paw.x-shoulder.x;
        const follow=Math.max(0,gap-139)*pressure;
        shoulder.x+=follow;
        head.x+=follow*.68;
      }
    }
    if (p.kick < .01 && !p.tuck) {
      if (attack && cat.lift<26) for (const paw of paws) paw.y=Math.min(-12,paw.y);
      const bound = Math.min(-29,hip.y,shoulder.y);
      hip.y = Math.min(hip.y, -base.belly*.82);
      shoulder.y = Math.min(shoulder.y, -base.chest*.75);
      head.y = Math.min(head.y, -54*style.head, bound + 32);
    }
    articulate(cat,p);
    return p;
  }

  // Rest proportions in rig space. Length of the loin, waist depth, neck reach,
  // poll elevation, shoulder mass. The stocky cats keep a softer waist.
  const build = {
    cream:  [13,.62, 8,18,1.00], shadow:[ 7,.57, 6,23,.89],
    tiger:  [14,.69,11,17,1.24], baby:  [ 6,.80, 4,13,1.04],
    snow:   [ 8,.77, 7,19,1.06], tank:  [ 9,.83, 7,20,1.23],
    calico: [ 9,.65, 8,25,.97], tux:   [10,.63, 7,15,.94],
    sand:   [16,.58, 9,16,.84], bamboo:[10,.61, 6,17,.98],
    box:    [12,.63, 6,14,1.00], volt:  [10,.56, 8,22,.94]
  };

  // All secondary motion is sampled from the same frame as the contact pose.
  // No springs with render-time state: hit stop, replay and LAN sample identically.
  function articulate(cat,p) {
    const {hip:h,shoulder:s,head,attack:a,time,load,thrust,guard}=p;
    const [loin,waist,reach,lift,mass]=build[cat.style.kind];
    const open=(1-p.down)*(1-p.tuck)*(cat.grip ? 0 : 1);
    const rise=clamp(cat.vy/16,-1,1)*ease(cat.y/70);
    const breath=Math.sin(time*3.8-.74);
    const stride=Math.sin(cat.stride*Math.PI*2)*cat.walk;
    const hit=cat.state==='hurt'?cat.reaction:0;
    const swept=['bamboo','shadow','chase','tiger','volt'].includes(cat.hitBy);
    const recoil=hit*(swept?-.6:1);
    const follow=a ? ease((a.t+1)/3)*(1-ease((a.t-2)/7)) : 0;
    const roll=thrust-follow;
    const fall=cat.state==='hurt'?ease(cat.frame/4)*hit:0;
    const free=open*(1-.56*cat.crouch)*(1-.46*guard);
    const drive=open*(1-p.kick)*(1-p.twist);
    // Push from the hips first. The shoulder blade travels towards the target;
    // the chin finishes its arc two frames later, then catches up on recovery.
    h.x+=(-loin+9*load+4*roll-5*fall)*free;
    h.y+=(-4+4*load+2*stride)*free;
    s.x+=(6*thrust-4*load+3*stride-7*hit)*drive;
    s.y+=(-5-2*breath-6*load+4*follow+3*rise)*free;
    head.x+=reach*free+(9*follow-6*roll-6*load-16*recoil-8*fall)*drive;
    head.y-=lift*free+(5*thrust-4*follow+2*breath+9*recoil+4*rise)*drive;
    head.angle+=(-.055*load+.075*follow+.055*roll-.16*recoil+.13*fall+.018*breath)*drive;
    // Open a little space below the jaw when a high shoulder would hide the
    // entire throat. Preserve throws and tightly rolled poses as authored.
    const room=Math.max(0,76*cat.style.head-Math.hypot(head.x-s.x,head.y-s.y))*free;
    head.x+=room*.29;
    head.y-=room*.65;
    head.y=Math.min(head.y,(-54-18*free)*cat.style.head);
    const axis=Math.atan2(s.y-h.y,s.x-h.x), len=Math.max(1,Math.hypot(s.x-h.x,s.y-h.y));
    const cos=Math.cos(axis),sin=Math.sin(axis);
    const local=(x,y)=>({x:h.x+x*cos-y*sin,y:h.y+x*sin+y*cos});
    const flatten=1-.36*p.down-.12*guard-.1*cat.crouch;
    const hip=p.belly*.90*flatten, chest=p.chest*.94*flatten;
    const back=(p.back*.66+p.belly*.28)*flatten;
    const flex=(p.arch*.56+11*load-5*follow-15*recoil+4*rise+2*stride+breath)*open;
    const curve=-Math.min(21,len*.22)*Math.tanh(flex/23);
    const tuck=clamp((len-76)/116,0,1);
    const depth=(hip+chest)*.5*(waist-.11*tuck+.035*breath);
    const rib=.81*len, lumbar=.38*len;
    const dx=head.x-s.x,dy=head.y-s.y;
    const turn=clamp(Math.atan2(dy*cos-dx*sin,dx*cos+dy*sin),-1.04,1.04);
    const neck=Math.max(12,Math.hypot(dx,dy)*.73);
    const nx=len+neck*Math.cos(turn), ny=neck*Math.sin(turn);
    p.spine={axis,len,back,hip,chest,lumbar,rib,curve,depth,nx,ny,turn,
      waist:local(lumbar,curve),thorax:local(rib,curve*.32),neck:local(nx,ny)};
    p.limbs=p.paws.map((paw,i)=>{
      const rear=i%2===0,far=i<2;
      const active=p.kick>0 ? i===(a?.skill&&a.far?0:2) :
        !!a&&!rear&&!p.twist&&far===a.far&&!(a.signature&&['tank','volt','calico'].includes(cat.style.kind));
      const push=(active?thrust*12-load*7:0)+(far?-1:1)*stride*4;
      const root=rear ? {x:h.x+(far?12:-hip*.30),y:h.y+1} :
        {x:s.x+(far?12:-9)+push,y:s.y+6-.22*push};
      const x=paw.x-root.x,y=paw.y-root.y;
      const d=Math.max(.01,Math.hypot(x,y)),angle=Math.atan2(y,x);
      const fold=1-ease((d/mass-44)/(rear?98:91));
      const freedom=(1-p.down)*(.48+.52*ease(d/42));
      const flexion=Math.min(d*(rear?.142:.265),(rear?4+11*fold:4+22*fold)*mass)*freedom;
      // Keep the elbow from breaking through the floor during a low guard.
      const clearance=-(root.y+y*.48)-mass*17;
      const bend=rear?-flexion:x>0&&cat.y+cat.lift<2?
        Math.min(flexion,Math.max(0,clearance)*d/x):flexion;
      const heel=rear ? (3+2*fold)*mass*freedom*ease(d/85) : .29*bend;
      const joint=rear?.365:.48;
      const wrist=rear?.705:.79;
      const u=Math.cos(angle),v=Math.sin(angle);
      const at=(t,b)=>({x:root.x+d*t*u-b*v,y:root.y+d*t*v+b*u});
      const elbow=at(joint,bend),ankle=at(wrist,heel);
      const lift=active?p.swipe:0;
      return {rear,far,active,root,d,angle,mass,elbow,ankle,bend,heel,joint,wrist,
        upper:(rear?28:20)*mass, lower:(rear?11:12)*mass, end:(10+4*lift)*mass};
    });
  }

  // Compress the hindquarters and move the wrists to the protecting plane.
  function crouchPose(cat,p) {
    const d=cat.crouch;
    const {hip,head,shoulder,paws,guard}=p;
    blend(hip,-61,-52,d);
    blend(shoulder,27,-69,d);
    blend(head,68,-88,d);
    head.angle-=.13*d;
    blend(paws[2],-124,-15,d);
    blend(paws[0],2,-20,d);
    blend(paws[1],125,-21-18*guard,d);
    blend(paws[3],55+53*guard,-14-9*guard,d);
    if(cat.state==='sweep') {
      const w=ease((cat.frame-3)/5)*ease((23-cat.frame)/10);
      blend(hip,-78,-59,w);
      blend(shoulder,81,-55,w);
      blend(head,112,-63,w);
      blend(paws[3],(p.attack.extension-11)/cat.style.width,-32/cat.style.height,w);
      blend(paws[1],88,-21,w);
      blend(paws[2],-161,-41,w);
      head.angle-=.22*w;
    }
  }

  // A shared two-body clock controls the hold. Aim at the other cat's shoulder,
  // then follow through with a different support and release for each throw.
  function clinchPose(cat,p) {
    const {paws,hip,shoulder,head}=p;
    const {kind}=cat.style, f=cat.frame;
    if(cat.state==='caught'){
      const curl=ease(f/8);
      blend(hip,-52,-83,curl);
      blend(shoulder,28,-113,curl);
      blend(head,63,-131,curl);
      blend(paws[2],-104,-51,curl);
      blend(paws[0],-19,-43,curl);
      blend(paws[1],127,-154,curl);
      blend(paws[3],68,-57,curl);
      head.angle-=.4*curl;
      p.flow=.9;
      return;
    }
    const grab=cat.state==='grab', out=cat.state==='release';
    const w=grab?ease(f/6)*ease((26-f)/14):out?ease((18-f)/16):1;
    const offset=cat.grip?.offset??210;
    const dy=cat.grip?.dy??0;
    const t=cat.grip?.progress??(out?1:0);
    const lift=Math.sin(Math.PI*t)*w;
    const x=clamp(offset*.58,-111,134);
    const y=clamp(-106-dy*.64,-241,-34);
    const side=offset<0?-1:1;
    const low=kind==='baby'||kind==='shadow'||kind==='bamboo';
    const lean=low?27:0;
    blend(hip,-42+20*lift,-75+lean*.4,w);
    blend(shoulder,x*.51,-95+lean-53*lift,w);
    blend(head,x*.55+26,-125+lean-52*lift,w);
    blend(paws[0],44,-17,w);
    blend(paws[2],-112,-16,w);
    blend(paws[1],x+side*24,y-18,w);
    blend(paws[3],x-side*13,y+24,w);
    head.angle+=w*(.28-.55*Math.sin(t*4));
    if(out){
      blend(paws[1],151,-32,w);
      blend(paws[3],100,-29,w);
      head.y+=24*w;
    } else if(!grab) {
      switch(kind){
        case 'cream':
          head.x-=44*lift;
          hip.x+=47*lift;
          head.angle-=.44*lift;
          break;
        case 'shadow':
          hip.y+=23*lift;
          shoulder.y+=52*lift;
          head.y+=54*lift;
          blend(paws[2],-176,-18,lift);
          blend(paws[3],x,-48,lift);
          break;
        case 'tiger':
          blend(shoulder,21,-161,lift);
          blend(head,7,-189,lift);
          blend(paws[3],96,-268,lift);
          blend(paws[1],-26,-243,lift);
          break;
        case 'baby':
          blend(hip,-17,-95,lift);
          blend(shoulder,-65,-52,lift);
          blend(head,-72,-77,lift);
          blend(paws[2],81,-142,lift);
          blend(paws[0],40,-170,lift);
          head.angle-=.91*lift;
          break;
        case 'snow':
          blend(paws[2],-145,-78,lift);
          blend(paws[0],-9,-56,lift);
          head.y-=33*lift;
          break;
        case 'tank': {
          const stride=Math.sin(f*.63);
          head.angle+=.36*lift;
          blend(paws[2],-91+62*stride,-29-14*stride,lift);
          blend(paws[0],-17-62*stride,-31+15*stride,lift);
          break;
        }
        case 'calico':
          p.rollAngle=t*Math.PI*2;
          blend(hip,-38,-117,lift);
          blend(paws[2],-49,-36,lift);
          blend(paws[0],9,-54,lift);
          break;
        case 'tux':
          head.x-=65*lift;
          head.angle-=.68*lift;
          blend(paws[2],-135,-16,lift);
          blend(paws[1],head.x-36,head.y-51,lift);
          break;
        case 'sand':
          p.rollAngle=-Math.PI*2*ease((t-.15)/.77);
          blend(paws[2],x+12,y-24,lift);
          blend(paws[0],x,y+52,lift);
          break;
        case 'bamboo':
          p.twist=w;
          p.rope=clamp(offset-48,80,279);
          p.hook=lift;
          blend(paws[1],97,-20,w);
          blend(paws[3],21,-33,w);
          head.x-=43*lift;
          break;
        case 'box':
          blend(paws[3],150,-60-178*ease((t-.64)/.36),w);
          shoulder.x+=23*Math.sin(f*.5);
          break;
        case 'volt':
          hip.y-=37*lift;
          blend(paws[2],-138,-91,lift);
          blend(paws[0],-51,-59,lift);
          p.rollAngle=.4*Math.sin(t*6.28);
          break;
      }
    }
  }

  // Keep the hips, planted leg and leading shoulder on different beats. Airborne
  // poses use the derivative of the actual flight path, including its descent.
  // Command techniques use the ordinary skeleton. Root travel and the contact
  // plane come from combat, while the limbs anticipate or trail that motion.
  function commandPose(cat,p) {
    const {hip,shoulder,head,paws,attack:s,thrust:hit}=p;
    const {kind,width,height}=cat.style, {form,move,t}=s;
    const f=cat.frame, dt=f-move.start;
    const lead=paws[s.far?1:3], off=paws[s.far?3:1];
    const foot=paws[2], heel=paws[0];
    const air=ease(cat.lift/62), rise=clamp(cat.rise/24,-1,1);
    const tip=(s.extension-13)/width, plane=-s.level/height;
    const pre=ease(f/4)*ease(-dt/5), turn=ease(t/6);
    const speed=ease((Math.abs(cat.vx)-4)/20);
    const low=s.band==='下段', up=form==='upper', drop=form==='pounce';
    const trunk=(w,hx,hy,sx,sy,nx,ny,tilt)=>{
      blend(hip,hx,hy,w);blend(shoulder,sx,sy,w);blend(head,nx,ny,w);
      head.angle=lerp(head.angle,tilt,w);
    };
    // Break the silhouette on the retreat, compress before an uppercut,
    // and let the hind legs lead on the drop before the forepaws land.
    if(kind==='calico') {
      const roll=ease(f/Math.min(8,move.start))*ease(cat.locked/13);
      p.tuck=roll;
      p.flow=Math.max(roll,p.flow);
      blend(hip,-34,-116,roll);blend(shoulder,7,-122,roll);
      blend(head,61,-86,roll);
      for(const paw of paws)blend(paw,21,-54,roll);
      return;
    }
    if(kind!=='sand') {
      blend(foot,-171,-21-19*speed,speed*(1-air));blend(heel,-42,-15,speed*(1-air));
      blend(foot,-116,-75+rise*30,air);blend(heel,-31,-33+rise*18,air);
    }
    if(form==='dart') {
      const run=ease(f/4)*ease((move.beats.at(-1)[0]+11-f)/9);
      trunk(run*.86,-72,low?-60:-83,68,low?-51:-93,112,low?-81:-132,low?-.18:.09);
      blend(off,24,-38,run);blend(lead,tip,plane+turn*24,hit);
      p.arch-=(low?24:13)*run;
    } else if(form==='riposte') {
      const evade=ease(f/6)*ease(-dt/7);
      trunk(evade,-66,-82,-6,-151,18,-193,-.26);
      blend(lead,8,-119,evade);blend(off,87,-152,evade);
      blend(heel,24,-16,evade*(1-air));
      blend(foot,-89,-33,evade);
      trunk(hit*.82,-51,-83,75,-93,106,-126,.23);
      blend(lead,tip-38*turn,plane-51*turn,hit);
      p.arch+=19*(hit-evade);
    } else if(up) {
      const extend=ease((dt+3)/6)*ease((21-dt)/11);
      trunk(pre,-55,-61,35,-56,87,-91,.22);
      trunk(extend,-30,-94,56,-151,92,-193,-.33);
      blend(lead,57,-26,pre);
      blend(lead,tip-58*turn,plane-83*turn,hit);
      blend(off,54,-64,extend);
      blend(foot,-117,-17,extend);
      p.arch-=26*extend;
    } else {
      const slam=ease((dt+5)/5)*ease((14-dt)/10);
      trunk(air,-67,-94+rise*47,53,-115-rise*36,94,-139-rise*47,.19-.58*rise);
      trunk(slam,-57,-96,78,-56,117,-93,.31);
      blend(lead,-5,-196,air*(1-hit)); blend(off,97,-205,air*(1-hit));
      blend(lead,tip,plane+turn*31,hit);blend(off,tip-54,plane+turn*24,hit);
      p.arch+=20*slam-14*air;
    }
    // Keep each cat's contact limb, head attitude and follow-through even
    // when two characters use the same input.
    const wind=pre*(1-hit), fly=drop ? air*(1-hit) : 0;
    switch(kind) {
      case 'cream':
        blend(lead,123,-46,fly);
        blend(off,-26,-162,fly);
        blend(heel,11,-37,fly);
        blend(off,35,-171+76*Number(drop),hit);
        head.angle-=.19*hit;
        break;
      case 'shadow':
        trunk(wind,-91,-64,54,-49,108,-74,-.16);
        blend(lead,165,-56,wind);blend(off,18,-33,wind);
        blend(foot,-193,-42,wind);
        p.arch-=22*wind;
        blend(foot,-181,-15,hit*(1-air));
        p.flow=Math.max(pre,p.flow);
        break;
      case 'tiger':
        trunk(fly,-56,-88,22,-174,67,-190,-.13);
        blend(lead,-18,-269,fly);blend(off,103,-273,fly);
        blend(foot,-77,-11,fly);
        blend(off,tip-42,plane+(up?-51:29)*turn,hit);
        head.x-=13*hit;head.angle+=.22*hit;
        break;
      case 'baby':
        trunk(fly,-44,-136,60,-98,92,-162,.52);
        blend(lead,124,-35,fly);blend(off,79,-28,fly);
        head.y-=28*hit;
        blend(heel,-72,-103,air); blend(foot,-97,-91,air);
        blend(off,tip-30,plane+14,hit);
        if(move.exit<-50) p.rollAngle=-Math.PI*2*ease((f-move.beats.at(-1)[0]-1)/(cat.frame+cat.locked-move.beats.at(-1)[0]-5));
        break;
      case 'snow':
        trunk(fly,-62,-91,21,-158,44,-201,-.08);
        blend(lead,112,-149,fly);blend(off,117,-121,fly);
        blend(foot,-96,-6,fly);
        shoulder.y-=14*hit;head.y-=21*hit;head.angle-=.17*hit;
        blend(off,62,-30,hit);break;
      case 'tank':
        trunk(fly,-69,-116,77,-83,107,-87,.64);
        blend(lead,47,-38,fly);blend(off,9,-53,fly);
        blend(foot,-42,-48,fly);blend(heel,-34,-93,fly);
        trunk(hit,-79,-79,89,plane+5,tip-50,plane,.42-(up?.67:0));
        blend(lead,121,-22,hit);blend(off,31,-35,hit);
        break;
      case 'tux':
        trunk(fly,-41,-65,55,-147,69,-184,-.13);
        blend(off,-73,-137,wind);blend(lead,167,-169,fly);
        head.y-=32*hit;
        blend(off,-2,-118,hit);head.x-=20*hit;head.angle-=.21*pre;
        blend(lead,tip,plane+(up?-61:drop?36:0)*turn,hit);break;
      case 'sand':
        // stylePose already solved the foot against a rotated pelvis.
        // Keep that solution intact as the two front legs counterbalance.
        blend(lead,43,-36,hit+fly);blend(off,62,-84,hit+fly);
        blend(foot,53,-195,fly);blend(heel,-106,-116,fly);
        trunk(fly,-11,-113,51,-113,94,-126,-.44);
        head.angle+=.67*hit;
        blend(heel,-133,drop?24:-37,hit);break;
      case 'bamboo':
        p.twist=Math.max(.77*fly,ease((t+4)/4)*ease((13-t)/9));
        p.hook=up?turn*hit:form==='riposte'?hit*.63:0;
        p.rope=s.extension+47*p.hook;
        blend(lead,59,-23,fly);blend(off,157,-59,fly);
        blend(foot,-191,-45,fly);
        blend(lead,94,-16,hit);blend(off,126,-19,hit);
        head.y+=19*hit;hip.y-=21*hit;
        break;
      case 'box':
        trunk(fly,-53,-82,62,-150,75,-182,-.24);
        blend(lead,33,-249,fly);blend(off,152,-140,fly);
        head.y-=22*hit;
        blend(off,79,-122,hit);
        head.y+=hit*(s.far?-14:14);head.angle+=hit*(s.far?-.18:.18);
        break;
      case 'volt':
        trunk(fly,-49,-142,47,-101,93,-103,.76);
        blend(lead,161,-53,fly);blend(off,127,-27,fly);
        blend(foot,-105,-177,fly);
        blend(lead,tip,plane,hit);blend(off,tip-51,plane-24,hit);
        p.arch+=20*hit;break;
    }
  }

  function skillPose(cat,p) {
    const {hip,shoulder,head,paws,attack:s,load,thrust:hit}=p;
    const {kind,width,height}=cat.style;
    const f=cat.frame, tip=(s.extension-14)/width, plane=-s.level/height;
    const [back,,rear]=paws, lead=paws[s.far?1:3], off=paws[s.far?3:1];
    const phase=(start,peak,end,stop)=>ease((f-start)/(peak-start))*ease((stop-f)/(stop-end));
    const float=ease(cat.lift/68), rise=clamp(cat.rise/28,-1,1);
    const turn=ease(s.t/5), skid=ease((Math.abs(cat.vx)-3)/17);
    const body=(w,hx,hy,sx,sy,x,y,tilt)=>{
      blend(hip,hx,hy,w); blend(shoulder,sx,sy,w); blend(head,x,y,w);
      head.angle=lerp(head.angle,tilt,w);
    };
    if(kind!=='calico' && kind!=='sand') {
      const step=skid*(1-float);
      blend(rear,-161,-16-13*step,step);
      blend(back,-40,-16,step);
      blend(rear,-105,-58,float);
      blend(back,-65,-26,float);
    }
    switch(kind) {
      case 'cream': {
        const recoil=phase(24,30,38,45);
        body(recoil,-82,-119,37,-91,93,-110,.22);
        head.angle+=.19*(s.far?-1:1)*hit;
        blend(off,50,-162+88*Number(s.far),hit);
        blend(lead,tip-turn*37,plane+(s.far?-1:1)*turn*94,hit);
        blend(rear,-55,-9,recoil);
        blend(back,-7,-54,recoil);
        p.arch-=15*load;
        break;
      }
      case 'shadow': {
        const slip=phase(1,8,20,26), pass=phase(11,15,20,24);
        const cut=phase(20,25,28,37);
        body(slip,-68,-60,78,-52,133,-81,-.15);
        body(cut,-68,-87,68,-113,103,-136,-.25);
        blend(rear,-198,-19,slip); blend(back,-93,-19,slip);
        blend(lead,tip-31*cut*turn,plane-62*cut*turn,hit);
        blend(off,6,-28,slip);
        blend(lead,118,-17,pass);
        p.arch-=27*slip; p.flow=Math.max(p.flow,slip);
        break;
      }
      case 'tiger': {
        const hammer=phase(8,13,18,23), sink=phase(19,23,29,43);
        body(hammer,-54,-85,32,-179,54,-195,-.35);
        body(sink,-64,-105,81,-67,131,-106,.4);
        for (const i of [1,3]) {
          blend(paws[i],i===1?111:0,-267,hammer);
          blend(paws[i],tip-(i===1?39:0),plane+turn*36,sink);
        }
        blend(rear,-158,-14,sink);
        p.arch+=30*sink;
        break;
      }
      case 'baby': {
        const hop=phase(7,12,28,33), flip=phase(29,34,43,49);
        body(hop,-50,-141,81,-107,121,-151,.23-.42*rise);
        blend(lead,tip,plane,hit); blend(off,tip-60,plane-8,hit);
        blend(rear,-112,-162,hop); blend(back,-12,-102,hop);
        blend(lead,80,-108,float*(1-hit)); blend(off,48,-98,float*(1-hit));
        p.rollAngle=-Math.PI*2*ease((f-29)/19);
        p.arch+=22*flip;
        break;
      }
      case 'snow': {
        const bloom=phase(18,30,34,47);
        body(load,-80,-63,15,-82,59,-110,.19);
        body(bloom,-38,-99,58,-163,89,-208,-.22);
        blend(lead,tip-turn*57,plane-turn*(58+25*s.index),hit);
        blend(off,46,-36-58*bloom,hit);
        blend(rear,-119,-12,bloom);
        p.arch-=21*bloom;
        break;
      }
      case 'tank': {
        const ram=phase(3,14,26,43);
        body(ram,-65,-77,87,-81,127,-101,.44);
        blend(lead,126,-18,ram); blend(off,41,-38,ram);
        blend(back,-40+42*Math.sin(f*.69),-15,ram);
        blend(rear,-161+36*Math.cos(f*.69),-21,ram);
        p.arch+=23*ram;
        break;
      }
      case 'calico':
        p.tuck=phase(0,10,39,50);
        p.flow=Math.max(p.flow,p.tuck);
        break;
      case 'tux': {
        const flick=phase(8,16,22,34);
        body(flick,-59,-96,27,-146,54,-183,-.08);
        blend(off,-14,-106,flick); blend(lead,tip,plane-25*turn,flick);
        blend(back,-9,-14,flick); blend(rear,-148,-12,flick);
        head.angle-=.34*float;
        break;
      }
      case 'sand': {
        const split=phase(7,14,17,21);
        blend(back,-124,23,split);
        blend(paws[1],47,-146,split);
        blend(paws[3],32,-49,split);
        head.angle+=.42*split+.67*hit;
        blend(rear,-78,-151,float*(1-hit));
        // The second heel cuts down across the first. Preserve the strike
        // point computed in the rotated pelvis coordinate system.
        if(s.far) {
          const heel={...rear};
          blend(rear,-68,-29,hit);
          blend(back,heel.x,heel.y,hit);
        }
        p.arch-=26*float;
        break;
      }
      case 'bamboo': {
        const coil=phase(9,17,29,40), pull=phase(17,23,27,35);
        body(coil,-58,-119,55,-57,108,-90,-.11);
        blend(lead,83,-18,coil); blend(off,148,-16,coil);
        p.twist=coil;
        p.rope=s.extension+55*pull;
        p.hook=pull;
        p.arch+=18*pull;
        break;
      }
      case 'box': {
        const guard=phase(0,6,31,44);
        const weave=Math.sin((f-8)*Math.PI/6)*guard;
        hip.x+=weave*14; shoulder.y+=weave*27; head.y+=weave*35;
        head.angle+=weave*.23;
        blend(off,85,-120+weave*27,guard);
        blend(lead,tip-turn*20,plane-(s.finisher?96:17)*turn,hit);
        blend(back,-26,-12,guard*(1-float));
        break;
      }
      case 'volt': {
        const skid=phase(1,9,17,23), snap=phase(18,26,29,38);
        body(skid,-78,-52,80,-55,136,-78,.06);
        body(snap,-69,-90,19,-115,74,-136,-.33);
        blend(lead,173,-30,skid); blend(off,26,-21,skid);
        blend(lead,146,-53,snap); blend(off,76,-97,snap);
        p.arch-=23*skid;
        break;
      }
    }
  }

  function travelPose(cat,p) {
    const {hip,shoulder,head,paws,attack:s,thrust} = p;
    const {kind,width,height}=cat.style;
    const f=cat.frame, speed=cat.vx*cat.face;
    const flight=ease(cat.lift/58), rise=clamp(cat.rise/24,-1,1);
    const high=flight*(1-thrust);
    const charge=ease((f-cat.lead)/4)*ease((s.move.start-f)/5);
    const push=ease((speed-4)/21)*(1-thrust);
    const brake=ease((-speed-2)/13);
    const curl=ease(cat.landing)*ease(cat.locked/5);
    const rear=paws[2], heel=paws[0], lead=paws[s.far?1:3], off=paws[s.far?3:1];
    if (s.chase && (kind==='calico' || kind==='sand')) {
      // Preserve the rolling sprite and the kick's hip rotation all the way through contact.
      if(kind==='calico') p.tuck=ease(f/7)*ease((26-f)/8);
      else {
        blend(heel,-106,-62,high);
        blend(rear,52,-183,high);
        head.angle-=.28*high;
      }
    } else if (s.chase) {
      const arc=ease(f/6)*ease((24-f)/6);
      const sweep=ease((f-6)/5)*ease((23-f)/7);
      const fall=ease((f-11)/6);
      const palm=(s.extension-14)/width;
      const plane=-s.level/height;
      blend(hip,-74,-88+46*rise,arc);
      blend(shoulder,65,-133-51*rise,arc);
      blend(head,100,-172-55*rise,arc);
      head.angle+=(-.37*rise+.36*fall)*arc;
      blend(heel,-111,-36+33*rise,arc);
      blend(rear,-176,-57+62*rise,arc);
      blend(off,67,-232,arc);
      blend(lead,8,-239,arc);
      blend(lead,palm,plane+85*fall,sweep);
      blend(off,palm-35,plane-46+83*fall,sweep);
      p.arch+=24*arc*(1-2*fall);
      switch(kind) {
        case 'cream':
          blend(off,palm-12,plane+66-142*fall,sweep);
          head.angle-=.28*sweep;
          break;
        case 'tank':
          blend(head,palm-60,plane+58*fall,sweep);
          head.angle+=.5*sweep;
          blend(lead,48,-23,arc);
          blend(off,87,-51,arc);
          break;
        case 'shadow':
          blend(off,-19,-81,arc);
          blend(head,113,-109,arc);
          blend(rear,-181,-91,arc);
          break;
        case 'baby':
          blend(heel,hip.x+56,hip.y+38,arc);
          blend(rear,hip.x-21,hip.y+69,arc);
          head.angle+=.33*arc;
          blend(off,palm-18,plane+92*fall,sweep);
          break;
        case 'snow':
          blend(off,66,-49,arc);
          blend(lead,palm-35*fall,plane+106*fall,sweep);
          shoulder.y-=29*arc;
          break;
        case 'bamboo':
          p.twist=sweep;
          p.hook=fall*sweep;
          blend(hip,-40,-146,arc);
          blend(off,152,-139,arc);
          blend(lead,98,-61,arc);
          break;
        case 'box':
          blend(off,head.x+13,head.y+12,arc);
          blend(lead,palm,plane+93*fall,sweep);
          head.angle+=.28*sweep;
          break;
        case 'tux':
          blend(off,head.x-23,head.y-42,arc);
          blend(rear,-169,-38,arc);
          head.angle-=.25*arc;
          break;
        case 'volt':
          blend(lead,palm-17,plane+66*fall,sweep);
          blend(off,palm-56,plane+66*fall,sweep);
          hip.y-=35*sweep;
          break;
      }
    } else if(!p.tuck) {
      const drive=charge*(1-flight);
      // Set back onto the haunches, extend into the first step, then brace.
      hip.x+=-23*drive+17*brake;
      hip.y+=19*drive;
      shoulder.x+=32*push-29*brake;
      head.x+=38*push-42*brake;
      head.angle+=-.27*brake+.14*push;
      shoulder.y+=23*drive;
      head.y+=29*drive;
      p.arch+=15*drive-13*push;
      if (!flight && (push || brake)) {
        // Distance, not the animation clock, drives the two running supports.
        const w=Math.max(push,brake);
        for (const i of [0,2]) {
          const phase=((cat.stepPhase+(i===0?.5:0))%1+1)%1;
          const swing=clamp((phase-.46)/.54,0,1);
          const dx=phase<.46?.23-phase:(ease(swing)-.5)*.46;
          blend(paws[i],hip.x+dx*212-26,-17-48*Math.sin(swing*Math.PI),w);
        }
      }
      const float=high*(1-p.kick);
      blend(heel,hip.x+47-57*rise,hip.y+48+33*rise,float);
      blend(rear,hip.x-94-25*rise,hip.y+12+59*rise,float);
      if (kind==='sand') {
        // The high knee rises first, then the leg opens into the diagonal kick.
        blend(rear,46,-209+47*rise,float);
        blend(heel,-116,-49,float);
        blend(off,99,-77,float);
        shoulder.x-=37*float;
        head.x-=42*float;
        head.angle-=.51*float;
      } else if (kind==='volt' || kind==='tiger') {
        const hammer=kind==='volt';
        const leap=high*(s.art && !s.index && !hammer ? 0 : 1);
        blend(hip,-71,-84+44*rise,leap);
        blend(shoulder,38,-133-49*rise,leap);
        blend(head,80,-155-57*rise,leap);
        blend(lead,hammer?41:-29,-257-29*rise,leap);
        blend(off,hammer?141:91,-232-18*rise,leap);
        head.angle-=.47*leap*rise;
        p.arch+=38*rise*leap;
      } else if (kind==='baby' || kind==='cream') {
        const spring=kind==='baby'?1:.78;
        blend(hip,-50,-76+rise*41,high);
        blend(shoulder,40,-116-48*rise,high);
        blend(head,77,-165-58*rise,high);
        blend(lead,125,-122-98*rise,high*spring);
        blend(off,-12,-153+41*rise,high);
        head.angle+=(-.39*rise+.18*Math.sign(speed))*high;
        if (brake) {
          blend(rear,hip.x+76,hip.y+43,brake);
          blend(heel,hip.x+31,hip.y+74,brake);
        }
      } else if (kind==='snow' || kind==='box') {
        const upper=high*ease((f-s.move.start)/6);
        blend(hip,-22,-67,upper);
        blend(shoulder,49,-164,upper);
        blend(head,55,-211,upper);
        blend(lead,104,-294+64*(1-rise),upper);
        blend(off,29,-115,upper);
        head.angle-=.43*upper;
      } else if (kind==='tank' || kind==='shadow') {
        const glide=push*(kind==='tank'?.75:1);
        blend(hip,-80,-58,glide);
        blend(shoulder,55,-62,glide);
        blend(head,109,-75,glide);
        blend(off,125,-22,glide);
        blend(lead,20,-32,glide);
        if (cat.pass) {
          blend(rear,-180,-39,glide);
          blend(heel,-118,-24,glide);
        }
      } else if (kind==='tux') {
        blend(off,head.x+25,head.y-46,brake);
        blend(lead,9,-57,brake);
        blend(rear,hip.x-104,-19,push);
        blend(heel,hip.x+94,-31,push);
        shoulder.y+=37*push;
        head.y+=44*push;
      } else if (kind==='bamboo') {
        blend(lead,head.x+76,-34,float);
        blend(off,-56,-157,float);
        head.angle-=.43*float;
      }
    }
    // Sink into the landing before unfolding. Keep the striking tip on target.
    if (!p.tuck && !p.kick) {
      hip.y+=23*curl;
      shoulder.y+=30*curl;
      head.y+=34*curl;
      head.angle+=.15*curl;
      p.arch-=18*curl;
    }
  }

  // Drive the brace and the first stride from the supporting leg. Mirroring is done in draw().
  function footwork(cat,p) {
    const {head,hip,shoulder,paws,dash,guard} = p;
    const forward = cat.vx * cat.face >= 0 ? 1 : -1;
    const lead = dash * forward;
    const stride = Math.sin(cat.frame * Math.PI * 2 / 11)*dash;
    const kind = cat.style.kind;
    if (p.tall) {
      blend(paws[2], hip.x-88*forward+stride*25,-24-17*stride,dash);
      blend(paws[0], hip.x+75*forward-stride*33,-38+20*stride,dash);
    } else {
      for (let i=0;i<4;i++) {
        const sign=i<2?1:-1;
        const rear=i%2===0;
        const anchor=rear?hip:shoulder;
        blend(paws[i],anchor.x+(rear?-1:1)*(66+32*sign*stride),-24-19*sign*stride,dash);
      }
    }
    switch(kind){
      case 'shadow':
        head.y+=39*dash-41*guard;shoulder.y+=33*dash-22*guard;
        hip.y+=23*dash;head.x+=17*lead;head.angle-=.17*lead;
        blend(paws[1],head.x+68,head.y+14,guard);
        blend(paws[3],head.x+24,head.y+39,guard);
        break;
      case 'tiger': case 'tank':
        head.x+=24*lead;head.angle+=.32*guard+.16*dash;
        hip.y+=14*guard;shoulder.y+=19*guard;
        if (kind==='tank') {
          head.y-=34*guard;
          shoulder.y-=29*guard;
        }
        blend(paws[3],head.x+14,head.y+39,guard);
        blend(paws[1],head.x+62,head.y+25,guard);
        break;
      case 'baby': case 'calico':
        hip.y-=31*dash; head.angle+=stride*.4;
        if (kind==='calico') { head.y-=30*guard; shoulder.y-=16*guard; }
        blend(paws[3],head.x+25,head.y+17,guard);
        blend(paws[1],head.x+77,head.y+7,guard);
        break;
      case 'tux': case 'sand':
        head.x-=31*guard;head.y-=23*guard;head.angle-=.15*guard;
        head.x+=28*lead;hip.x-=16*lead;
        blend(paws[3],shoulder.x+33,shoulder.y+38,guard);
        break;
      case 'box':
        head.x+=28*stride;head.y+=14*dash;shoulder.x+=13*stride;
        blend(paws[3],head.x+6,head.y+33,guard);
        blend(paws[1],head.x+75,head.y+20,guard);
        break;
      case 'snow': case 'bamboo':
        hip.y+=13*guard;head.angle-=.19*guard;
        blend(paws[1],head.x+75,head.y+8,guard);
        blend(paws[3],head.x+28,head.y+68,guard);
        break;
      case 'volt':
        hip.y-=26*dash;head.angle+=.25*stride;head.y-=18*guard;
        shoulder.y-=14*guard;
        blend(paws[1],head.x+69,head.y+14,guard);
        blend(paws[3],head.x+31,head.y+46,guard);
        break;
      case 'cream':
        head.x+=14*lead;
        blend(paws[3],head.x+24,head.y+54,guard);
        break;
    }
  }

  // Half-bar techniques have their own line of action, follow-through and recovery.
  function artPose(cat,p) {
    const {head,hip,shoulder,paws,attack:s,load,thrust:hit} = p;
    const {index,t,level,extension,far} = s;
    const {width,height,kind}=cat.style;
    const x=(extension-16)/width,y=-level/height;
    const arc=hit*ease(t/5), spring=ease(cat.lift/42);
    const lead=paws[far?1:3], off=paws[far?3:1];
    switch(kind) {
      case 'cream':
        head.angle+=.26*hit*(index?-1:1);
        shoulder.y+=(index?-19:18)*hit;
        blend(lead,28,index?-38:-186,load);
        blend(lead,x,y+(index?-71:51)*arc,hit);
        blend(off,shoulder.x-11,shoulder.y+43,hit);
        hip.x+=20*hit;
        break;
      case 'shadow':
        hip.y+=24*hit;head.y+=41*hit;shoulder.y+=28*hit;
        blend(paws[3],48,-25,load);
        blend(paws[1],112,-21,load);
        head.angle-=.23*load;
        blend(paws[3],x,y+15*arc,hit);
        blend(paws[1],head.x+18,-17,hit);
        blend(paws[2],hip.x-116,-25,hit);
        break;
      case 'tiger':
        hip.x-=23*load;head.angle+=.21*arc;
        if (!index) {
          blend(paws[1],99,-18,hit);
          blend(paws[3],x,y+25*arc,hit);
          shoulder.x+=15*hit;
        } else {
          for(const i of [1,3])blend(paws[i],x-(i===1?44:0),y+49*arc,hit);
          shoulder.y+=39*arc;head.y+=43*arc;
        }
        break;
      case 'baby': {
        const back=ease((cat.frame-26)/6)*ease((42-cat.frame)/7);
        head.angle+=.39*hit*(index===1?-1:1)-.55*back;
        blend(off,head.x-52,head.y-7,hit);
        blend(lead,x,y+26*arc,hit);
        blend(paws[1],123,-155,back);
        blend(paws[3],76,-133,back);
        blend(paws[2],7,-55,back);
        break;
      }
      case 'snow':
        hip.y-=36*spring;shoulder.y-=38*spring;head.y-=42*spring;
        blend(paws[0],-14,-78,spring);blend(paws[2],-93,-57,spring);
        blend(paws[3],x-24*arc,y-98*arc,hit);
        head.angle-=.38*arc;
        break;
      case 'tank':
        head.x-=25*hit;head.y-=19*hit;hip.x+=18*hit;
        shoulder.x+=45*hit;shoulder.y+=18*hit;
        blend(paws[3],shoulder.x+18,-37,hit);
        blend(paws[1],shoulder.x+56,-23,hit);
        break;
      case 'calico':
        p.tuck=ease(cat.frame/9)*ease(cat.locked/10);
        break;
      case 'tux': {
        const dip=ease(cat.frame/8)*(1-ease((cat.frame-9)/6));
        head.x-=48*dip;head.angle-=.39*dip;
        blend(paws[1],72,-178,dip);
        blend(paws[3],x,y,hit);blend(paws[1],-32,-163,hit);
        shoulder.x+=16*hit;head.y+=23*hit;
        break;
      }
      case 'sand': {
        const raise=spring*(1-hit);
        head.angle-=.35*raise;shoulder.x-=24*raise;
        blend(paws[0],-60,-40,raise);
        blend(paws[2],56,-195,raise);
        // Local -X becomes screen-down as the torso turns into the heel drop.
        paws[2].x-=53*arc;
        break;
      }
      case 'bamboo':
        p.twist=hit;
        hip.x-=22*arc;head.x-=39*arc;
        p.hook=arc;
        break;
      case 'box':
        shoulder.y+=(index===2?-18:22)*hit;
        head.angle+=.24*hit*(index===1?-1:1);
        blend(off,head.x+45,head.y+37,hit);
        blend(lead,x,y-(index===2?91:15)*arc,hit);
        break;
      case 'volt':
        hip.y+=19*hit;head.y+=27*hit;head.angle+=.31*hit;
        if(index) blend(paws[3],146,-17,hit);
        break;
    }
  }

  // Preserve the support pattern of each stance for the round-end flourish.
  function celebrate(cat,p) {
    const {paws,head,shoulder,hip,win} = p;
    const wave=Math.sin(cat.frame*.22), hop=Math.max(0,wave);
    const hand=(index,x,y)=>blend(paws[index],x,y,win);
    const nod=(angle,amount)=>{
      head.angle+=win*angle;
      head.y+=win*amount;
    };
    switch(cat.style.kind){
      case 'cream':
        hand(1,112+12*wave,-212);
        hand(3,60,-125);
        nod(-.04,4*wave);
        break;
      case 'shadow':
        // A long feline stretch, hindquarters lifted and forepaws still planted.
        hip.y-=46*win;
        shoulder.y+=27*win;
        hand(3,171,-13);
        nod(.17,17);
        break;
      case 'tiger':
        shoulder.y-=14*win;
        hand(3,21,-91-30*wave);
        nod(-.15,-22+6*wave);
        break;
      case 'baby':
        hand(1,111+15*wave,-179-23*wave);
        hand(3,-64+14*wave,-175+23*wave);
        nod(.16*wave,-10*hop);
        hip.y-=13*win*hop;
        break;
      case 'snow':
        hand(3,80,-122-19*wave);
        nod(.34,12*wave+18);
        break;
      case 'tank':
        hip.y+=12*win;
        shoulder.y+=43*win;
        hand(3,67,-16);
        nod(.14,43);
        break;
      case 'calico':
        hand(3,62,-61+21*wave);
        hip.y+=47*win;
        nod(-.25+wave*.12,-25);
        break;
      case 'tux':
        shoulder.x+=45*win;
        shoulder.y+=64*win;
        head.x+=63*win;
        hand(1,-38,-131);
        hand(3,29,-113);
        nod(.91,94+wave*6);
        break;
      case 'sand':
        hand(3,-60,-160);
        hand(1,125,-189);
        hand(0,106,-83-13*wave);
        nod(.07,3*wave);
        break;
      case 'bamboo':
        hand(1,95,-87);
        hand(3,87,-84);
        nod(.24,12+wave*5);
        break;
      case 'box':
        hand(1,124,-251-18*wave);
        hand(3,-53,-249+18*wave);
        nod(.14*wave,7*wave);
        break;
      case 'volt':
        shoulder.y-=16*win*hop;
        hand(1,164,-144-35*hop);
        nod(-.15,-18*hop);
        break;
    }
  }

  // The quick chain shares frame data. Vary the wind-up, shoulder line and follow-through
  // while keeping the striking paw on the same plane on the first active frame.
  function quickPose(kind, p) {
    const { hip, head, shoulder, paws, attack, load, thrust } = p;
    const strike = paws[attack.far ? 1 : 3], other = paws[attack.far ? 3 : 1];
    const follow = clamp(attack.t / 4, 0, 1) * p.swipe;
    const pull = load + thrust;
    switch (kind) {
      case 'shadow':
        hip.y += 21 * pull;
        shoulder.y += 31 * pull;
        head.y += 27 * pull;
        p.arch -= 27 * pull;
        strike.y += 43 * load - 24 * follow;
        break;
      case 'tiger':
        head.angle += .28 * thrust;
        shoulder.x += 17 * thrust;
        blend(strike, 59, -175, load);
        blend(other, 116, -47, thrust);
        strike.y += 26 * follow;
        break;
      case 'baby':
        hip.y -= 24 * thrust;
        head.angle -= .32 * thrust;
        blend(paws[2], -83, -58, thrust);
        blend(other, 141, -65, thrust);
        break;
      case 'snow':
        blend(strike, 89, -25, load);
        strike.y -= (attack.far ? 31 : 89) * follow;
        shoulder.y -= 28 * thrust;
        head.y -= 25 * thrust;
        break;
      case 'tank':
        head.x += 19 * thrust;
        hip.y += 18 * pull;
        head.angle += .23 * thrust;
        blend(other, 35, -19, thrust);
        break;
      case 'calico':
        head.angle += .37 * load - .28 * thrust;
        p.arch += 21 * load;
        blend(other, 56, -57, pull);
        hip.x -= 20 * load;
        break;
      case 'tux':
        head.x -= 37 * load;
        head.y -= 17 * pull;
        shoulder.y -= 14 * pull;
        blend(other, 8, -70, pull);
        break;
      case 'sand':
        hip.y -= 20 * thrust;
        head.y += 22 * thrust;
        blend(paws[0], -138, -74, thrust);
        blend(other, 117, -37, thrust);
        break;
      case 'bamboo':
        head.angle -= .26 * load;
        shoulder.y += 28 * load;
        p.arch -= 22 * thrust;
        p.flow *= 1 - .85 * pull;
        blend(other, 124, -13, thrust);
        break;
      case 'box':
        blend(other, 132, -86, pull);
        blend(strike, 87, -76, load);
        strike.y -= (attack.far ? -34 : 36) * follow;
        head.x -= 23 * pull;
        break;
      case 'volt':
        p.arch += 26 * load;
        shoulder.y += 22 * thrust;
        head.angle += .33 * thrust;
        blend(other, 136, -11, thrust);
        break;
    }
  }

  function hitPose(cat, p) {
    const { head, hip, shoulder, paws } = p;
    const hit = Math.min(1, cat.reaction + p.launched * .52);
    if (cat.hitBy==='chase') {
      hip.y-=52*hit;
      shoulder.y+=36*hit;
      head.angle+=.7*hit;
      blend(paws[2],-82,-155,hit);
      blend(paws[0],-142,-121,hit);
    } else if (cat.hitBy === 'bamboo' || cat.hitBy === 'shadow') {
      // Swept feet fly up first, then the chin falls toward the boards.
      hip.y -= 41 * hit;
      shoulder.y += 35 * hit;
      head.y += 63 * hit;
      head.angle += .68 * hit;
      blend(paws[2], -143, -108, hit);
      blend(paws[0], -88, -91, hit);
    } else if (cat.hitBy === 'snow' || cat.hitBy === 'box') {
      head.angle -= .34 * hit;
      head.x -= 28 * hit;
      shoulder.y -= 18 * hit;
      blend(paws[3], 61, -96, hit);
    } else if (cat.hitBy === 'tiger' || cat.hitBy === 'volt') {
      const squash = cat.reaction;
      hip.y += 29 * squash;
      shoulder.y += 59 * squash;
      head.y += 66 * squash;
      p.arch -= 40 * squash;
      head.angle += .54 * squash;
      blend(paws[3], 116, -18, squash);
    }
  }

  function stylePose(cat, p) {
    const { hip, shoulder, head, paws, time, attack, load, thrust, down } = p;
    const style = cat.style;
    const idle = (1 - cat.walk) * (cat.state === 'ready' ? 1 : 0);
    const beat = Math.sin(time * 5);
    const action = attack?.signature || attack?.chase && (style.kind==='sand'||style.kind==='calico');
    const wind = action ? load : 0;
    const hit = action ? thrust : 0;
    const airborne = ease(cat.lift / 28);
    const tip = action ? attack.extension / style.width : 0;
    if (down) return;
    switch (style.kind) {
      case 'shadow':
        head.y += 8 + wind * 33;
        shoulder.y += wind * 37 + hit * 17;
        hip.y += 16 * wind;
        p.arch -= 21 * wind;
        head.angle -= hit * .27;
        break;
      case 'tiger':
        shoulder.y -= wind * 24;
        head.angle += .18 * hit;
        head.y -= 28 * hit;
        head.x -= 18 * hit;
        hip.x -= 11 * wind;
        for (const i of [1,3]) {
          blend(paws[i], i === 1 ? 92 : -29, i===1 ? -203 : -224, wind);
          blend(paws[i], tip - (i === 1 ? 41 : 15), -91 + 61 * clamp(attack?.t / 5 || 0,0,1), hit);
        }
        break;
      case 'baby':
        blend(paws[2], hip.x-50, hip.y+41, airborne);
        blend(paws[0], hip.x-4, hip.y+46, airborne);
        blend(paws[1], tip - 25, -101, hit);
        blend(paws[3], tip - 15, -98, hit);
        break;
      case 'snow':
        shoulder.y -= 29 * hit;
        head.y -= 9 + 15 * hit;
        head.angle -= .28 * hit;
        blend(paws[3], 75, -24, wind);
        blend(paws[attack?.far?1:3], tip - 18, -143 - 53 * ease((attack?.t || 0) / 4), hit);
        blend(paws[attack?.far?3:1], 124, -62, airborne);
        break;
      case 'tank':
        head.y += 5;
        hip.y += 13 * wind;
        head.angle += hit * .41;
        head.x += hit * 39;
        shoulder.x += hit * 19;
        blend(paws[3], 26, -42, hit + wind);
        blend(paws[1], 95, -20, hit);
        break;
      case 'calico':
        head.angle += idle * .11 * beat + wind * .44;
        if (action) {
          p.tuck = ease(cat.frame / 11) * ease(cat.locked / 12);
          p.arch += 18 * p.tuck;
          blend(hip,-38,-129,p.tuck);
          blend(shoulder,15,-133,p.tuck);
          blend(head,54,-99,p.tuck);
          head.angle+=1.05*p.tuck;
          for (let i = 0; i < 4; i++) blend(paws[i],i%2 ? 53 : -4,-48,p.tuck);
        }
        break;
      case 'tux':
        head.y -= 8 * wind;
        head.x -= 18 * wind;
        head.angle += .36 * wind;
        blend(paws[3], 35, -180, wind);
        blend(paws[attack?.far?3:1], 124, -91, hit * .8);
        break;
      case 'sand': {
        hip.y -= airborne * 25;
        shoulder.y += 14 * airborne;
        head.angle += airborne * .28;
        blend(paws[2], -113, -110, airborne);
        if (!action) break;
        // Roll the trunk back into the kick, keeping the hind paw on the strike plane.
        p.kick = hit;
        const turn = 1.16 * hit;
        const dx = tip - 14 - 60 * hit;
        const dy = 94 + 54 * hit - attack.level / style.height;
        blend(hip,-42,-84,hit);
        blend(shoulder,26,-115,hit);
        blend(head,67,-119,hit);
        blend(paws[2], dx * Math.cos(turn) - dy * Math.sin(turn),
          dx * Math.sin(turn) + dy * Math.cos(turn) - 94, hit);
        blend(paws[1], 92, -42, hit);
        blend(paws[3], 57, -57, hit);
        blend(paws[0], -12, -8, hit);
        break;
      }
      case 'bamboo':
        shoulder.y += 21 * hit;
        head.y += 24 * hit;
        hip.y -= 18 * hit;
        head.angle -= .32 * wind;
        p.twist = attack?.power ? ease((attack.t+3)/3)*ease((attack.move.active+8-attack.t)/9) : hit;
        blend(paws[3], 63, -12, hit);
        blend(paws[1], 135, -19, hit);
        break;
      case 'box':
        head.y -= 8 * hit;
        shoulder.y -= 5 * hit;
        blend(paws[3], 57, -56, wind);
        blend(paws[attack?.far?1:3], tip - 23, -125 - 42 * ease((attack?.t || 0) / 5), hit * Number(!!attack?.heavy));
        break;
      case 'volt':
        head.angle += .14 * beat * idle;
        head.y += 9 * hit;
        shoulder.y += 27 * hit;
        p.arch += 12 * Math.abs(beat) * idle;
        blend(paws[0], -44, -69, airborne);
        blend(paws[2], -82, -48, airborne);
        for (const i of [1,3]) {
          blend(paws[i], i === 1 ? 150 : 84, -156, airborne);
          blend(paws[i], i === 1 ? 182 : 140, -16, hit);
        }
        break;
    }
  }

  function draw(ctx, cat, clock, scale = 1, portrait = false, p = pose(cat,clock)) {
    const { style } = cat;
    const { kind, coat: c } = style;
    const row = atlas[kind];
    const { shoulder: s, hip: h, head, paws, time, attack } = p;
    const dark = kind === 'shadow' || kind === 'tux';
    ctx.save();
    ctx.scale(cat.face * scale, scale);
    const spin=cat.grip?.rotation*cat.face || p.rollAngle;
    if(spin) {
      ctx.translate(0,-103);
      ctx.rotate(spin);
      ctx.translate(0,103);
    }
    if (cat.state==='hurt' && cat.heavy && cat.y>0) {
      const pitch=cat.slam?.7:-.69*clamp(cat.vy/14,-.65,1);
      ctx.translate(0,-99);
      ctx.rotate(pitch*ease(cat.y/104));
      ctx.translate(0,99);
    }
    if (p.tuck && !portrait) {
      const alpha = ease((p.tuck - .46) / .47);
      const progress = attack.form ? ease((cat.frame-3)/(attack.move.start+9)) :
        attack.skill ? ease((cat.frame-3)/29)-.5*ease((cat.frame-32)/18) :
        ease((cat.frame-7)/(cat.frame+cat.locked-15));
      const turns = cat.state==='flurry' ? 3 : 2;
      const frame = Math.floor(16*progress*turns)%16;
      const x = 15 + p.swipe * (attack.extension - 131);
      ctx.save();
      ctx.globalAlpha *= alpha;
      const size=294-48*(1-p.tuck);
      ctx.drawImage(roll, (frame % 4) * 352, Math.floor(frame / 4) * 352, 352, 352, x-size/2,-106-size/2,size,size);
      ctx.restore();
      if (alpha === 1) {
        ctx.restore();
        return;
      }
      ctx.globalAlpha *= 1 - alpha;
    }
    if (!portrait) ctx.scale(style.width, style.height);
    if (p.kick) {
      ctx.translate(60 * p.kick,-94 - 54 * p.kick);
      ctx.rotate(-1.16 * p.kick);
      ctx.translate(0,94);
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    function paint(fill, line = c.ink, width = 3.6) {
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (line && width) {
        ctx.strokeStyle = line;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    function shape(path, fill, line = null, width = 2) {
      const outline = new Path2D(path);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(outline);
      }
      if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = width;
        ctx.stroke(outline);
      }
    }
    function oval(x, y, rx, ry, fill, line, width = 2, angle = 0) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      paint(fill, line || null, width);
    }
    function grad(y0, y1, ...colors) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }

    function tail() {
      const baseY = h.y - p.spine.back*.42;
      const wall=cat.face<0?Duel.bounds.right-cat.x:cat.x-Duel.bounds.left;
      const free=(p.tailRoom??1000)+h.x-style.tail*195;
      const edge=1-Math.min(ease(wall/138),ease((free+47)/138));
      const fold = Math.max(edge, p.down, p.kick, cat.grip ? .96 : 0);
      let x = h.x - 12, y = baseY;
      const points = [];
      // Travel the tail from the sacrum to the tip. Distal segments lag behind the base.
      for (let i = 0; i < 18; i++) {
        const u = i / 17;
        const wave = Math.sin(time * 3.65 - u * 3.2);
        let alert = -2.94 + 1.32 * ease(u * 1.9) + 1.68 * ease((u - .44) / .56);
        if (kind === 'tiger') alert -= .58 * Math.sin(u * 5);
        if (kind === 'volt') alert = [-2.5,-.46,-2.05,-.62][Math.floor(u * 3.99)];
        if (kind === 'calico' || kind === 'tank') alert += 1.58*ease(u);
        if (kind === 'shadow') alert = -3.13 + .22*Math.sin(5*u + time*2) + .75*ease((u-.65)*3);
        if (kind === 'sand') alert -= .56 * Math.sin(5 * u + time * 2);
        if (kind === 'snow' || kind === 'tux') alert = -3.3 + 1.5*ease(u*1.19);
        if (kind === 'cream' || kind==='box') alert = -3.25 + .72 * ease(u*1.5) + 1.85*ease((u-.5)*2);
        if (kind === 'bamboo') alert -= .62 * Math.cos(6 * u);
        const trailing = -3.24 + .5 * Math.sin(u * 6 + time * 4) + .13 * u;
        const lively = lerp(alert, trailing, p.flow) + wave * (.13 + u * .12);
        const tucked = -2.6 + 3.35 * ease(u * 1.13) + .21 * wave;
        const fallen = -3.23 + .18 * Math.cos(u * 5) + edge * 2.9 * ease(u * 1.3);
        const angle = lerp(lively, lerp(tucked, fallen, p.down), fold);
        x += Math.cos(angle) * 10.7 * style.tail;
        y += Math.sin(angle) * 10.7 * style.tail;
        const hook = p.hook || 0;
        const tx = lerp(x, h.x - 24 + u * ((p.rope || attack?.extension || 240)/style.width - h.x + 24)
          - hook * 73 * ease((u-.81)/.19), p.twist);
        const target = baseY*(1-u) - u*(attack?.level || style.heavy.level) + 51*Math.sin(Math.PI*u);
        const ty = Math.min(-13,lerp(y, target-hook*65*ease((u-.73)/.27), p.twist));
        points.push([tx,ty]);
      }
      // Fit offset splines to the articulated chain. A narrow base swelling
      // into a brush for snow, a long taper for the sprinters.
      const fluffy=kind==='snow';
      const size=fluffy?33:kind==='tank'?19:kind==='bamboo'||kind==='sand'?11:kind==='shadow'?12:15;
      const edges=[[],[]];
      for(let i=0;i<points.length;i++) {
        const pt=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(17,i+1)];
        const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const u=i/17;
        pt[2]=ang;
        pt[3]=size*(fluffy?.65+.49*Math.sin(u*2.76):
          kind==='calico'?1.11+.32*u:1.23-.53*u+.08*Math.sin(u*3.9));
        for(let k=0;k<2;k++) {
          const r=(k?1:-1)*pt[3];
          edges[k].push([pt[0]-Math.sin(ang)*r,pt[1]+Math.cos(ang)*r]);
        }
      }
      for(const edge of edges)edge.unshift([h.x-2,h.y-.12*p.spine.back]);
      const [tx,ty,dir,tip]=points.at(-1);
      const curve=(path,pts)=>{
        for(let j=1;j<pts.length-1;j++){
          const a=pts[j],b=pts[j+1];
          path.quadraticCurveTo(a[0],a[1],(a[0]+b[0])*.5,(a[1]+b[1])*.5);
        }
        path.lineTo(...pts.at(-1));
      };
      const brush=new Path2D();
      brush.moveTo(...edges[0][0]);
      curve(brush,edges[0]);
      brush.arc(tx,ty,tip,dir-Math.PI/2,dir+Math.PI/2);
      curve(brush,edges[1].reverse());
      brush.closePath();
      ctx.save();
      ctx.lineWidth=5.6;ctx.strokeStyle=c.ink;ctx.stroke(brush);
      ctx.fillStyle=grad(Math.min(baseY,ty)-tip,Math.max(baseY,ty)+tip,c.dark,c.fur,c.shade);
      ctx.fill(brush);ctx.clip(brush);
      const strip=(from,to,color,first=0,last=17)=>{
        const line=r=>points.slice(first,last+1).map(([px,py,a,w])=>[px-Math.sin(a)*w*r,py+Math.cos(a)*w*r]);
        const b=new Path2D(),near=line(from),far=line(to).reverse();
        b.moveTo(...near[0]);curve(b,near);b.lineTo(...far[0]);curve(b,far);
        ctx.fillStyle=color;ctx.fill(b);
      };
      strip(-1.1,-.51,c.shade);
      strip(.49,.84,c.top+'bc');
      if (['tiger','baby','calico','snow','tux','bamboo','volt'].includes(kind)) {
        for (const i of [5,10,15]) {
          const [px,py,a,w]=points[i];
          ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.scale(1,w/16);
          if(i===15 && kind!=='bamboo') {
            shape('M-4 -21 Q4 -10 -2 -3 L4 -5 Q1 3 -5 6 L2 5 Q3 14 -6 22 L58 22 L58 -21Z',
              fluffy||kind==='calico'?c.top:kind==='tiger'?c.dark:c.foot);
          } else {
            shape('M-6 -19 Q4 -5 -5 18 L4 19 Q11 0 6 -20Z',fluffy?c.shade:c.foot);
          }
          ctx.restore();
        }
      }
      strip(.66,.8,dark?'#ffb387b0':c.glint+'a6',9,16);
      ctx.restore();
      if(kind==='bamboo'){
        ctx.save();ctx.translate(tx,ty);ctx.rotate(dir);
        shape('M-12 -10 Q-4 -12 1 -9 L1 9 Q-5 11 -12 10Z','#ffbe39',c.ink,2);
        shape('M0 0 Q9 -18 31 -11 Q21 3 0 0 M1 1 Q18 0 22 14 Q7 13 1 1',c.ribbon,c.ink,2);
        ctx.restore();
      }
    }

    // Build each flank as two independently tapered curves. The stifle leads
    // the hock. A foreleg instead bends at the elbow and narrows into the carpus.
    // Work in root-to-paw coordinates so even a tightly folded leg stays ordered.
    function limb(i,outline=false) {
      const {rear,far,active:hitting,root,d,angle,mass:heft,bend,heel,joint,wrist,
        upper:u,lower:l,end:e}=p.limbs[i];
      const paw=paws[i];
      const j=d*joint, w=d*wrist;
      const broad=(rear?.85:.8)*u;
      const ankle=rear?l*.9:l*.80;
      const outer=bend+broad,inner=bend-broad;
      const top=heel+ankle, bottom=heel-ankle;
      const peak=u*(rear?1.13:1.02);
      ctx.save();
      ctx.translate(root.x,root.y);
      ctx.rotate(angle);
      const side=(path,k)=>{
        // Different tangents on the flexor and extensor side. Don't make a
        // bulge at every joint when the wrist folds back under the elbow.
        const mid=bend+k*broad,tip=heel+k*ankle;
        const sweep=(tip-k*u)*.15;
        const exit=(k*e-mid)*.16;
        const tj=clamp((mid-k*u)*.27+sweep,-.1*d,.1*d);
        const tw=clamp((k*e-tip)*.36+exit,-.08*d,.08*d);
        if(k<0){
          path.moveTo(-peak,0);
          path.bezierCurveTo(-peak,-u*.64,-u*.54,-u,0,-u);
          path.bezierCurveTo(j*.43,-u,j*.68,mid-tj,j,mid);
          path.bezierCurveTo(j+(w-j)*.38,mid+tj*1.25,w-(w-j)*.34,tip-tw,w,tip);
          path.bezierCurveTo(w+(d-w)*.34,tip+tw*.68,d*.93,-e,d,-e);
        }else{
          path.lineTo(d,e);
          path.bezierCurveTo(d*.93,e,w+(d-w)*.34,tip+tw*.68,w,tip);
          path.bezierCurveTo(w-(w-j)*.34,tip-tw,j+(w-j)*.38,mid+tj*1.25,j,mid);
          path.bezierCurveTo(j*.68,mid-tj,j*.43,u,0,u);
          path.bezierCurveTo(-u*.54,u,-peak,u*.64,-peak,0);
        }
      };
      // Use the same path for the silhouette, coat mask and tapered interior ink.
      const limbPath=new Path2D();
      side(limbPath,-1);
      side(limbPath,1);
      limbPath.closePath();
      if(outline){
        ctx.lineWidth=5.6;ctx.strokeStyle=c.ink;
        ctx.stroke(limbPath);
        ctx.fillStyle=c.fur;ctx.fill(limbPath);
        ctx.restore();
        return;
      }
      if(far) {
        ctx.fillStyle=grad(-u,u,c.far,c.far,c.shade);
        ctx.fill(limbPath);
        ctx.lineWidth=3.25;ctx.strokeStyle=c.ink;ctx.stroke(limbPath);
      } else {
        // Ease into the underlying coat above the elbow. Painting starts at
        // the lower scapula instead of cutting a round hole into the flank.
        const light=ctx.createLinearGradient(-.91*u,0,d,0);
        const value=x=>clamp((x+.91*u)/(d+.91*u),0,1);
        light.addColorStop(0,c.fur+'00');
        const raised=!rear&&(p.attack||p.guard>.18||p.tall);
        light.addColorStop(value(raised?-.48*u:-.15*u),c.fur+'aa');
        light.addColorStop(value(raised?-.12*u:.22*j),c.fur);
        light.addColorStop(value(.74*d),c.fur);
        light.addColorStop(1,c.shade);
        ctx.fillStyle=light;ctx.fill(limbPath);
        ctx.save();ctx.clip(limbPath);
        ctx.beginPath();
        ctx.moveTo(-.62*u,.97*u);
        ctx.bezierCurveTo(.17*u,.84*u,.46*j,outer-.24*u,j,outer-.32*u);
        ctx.bezierCurveTo(lerp(j,w,.42),outer-.4*u,lerp(j,w,.55),heel+.39*l,w,heel+.44*l);
        ctx.quadraticCurveTo(lerp(w,d,.5),.57*l,d,e*.37);
        ctx.lineTo(d,u*3);ctx.lineTo(-u,u*3);
        const shade=ctx.createLinearGradient(-.72*u,0,j,0);
        shade.addColorStop(0,c.shade+'00');shade.addColorStop(1,c.shade);
        paint(shade,null);
        ctx.beginPath();
        ctx.moveTo(-.48*u,-.61*u);
        ctx.bezierCurveTo(-u*.19,-u*.96,j*.45,inner+.04*u,j,inner+.055*u);
        ctx.bezierCurveTo(lerp(j,w,.38),inner+.09*u,lerp(j,w,.42),bottom+.08*u,w,bottom+.085*u);
        ctx.bezierCurveTo(lerp(j,w,.43),bottom+.13*u,lerp(j,w,.38),inner+.33*u,j,inner+.27*u);
        ctx.bezierCurveTo(j*.54,inner+.23*u,-u*.09,-u*.76,-.48*u,-.61*u);
        paint(c.top,null);
        if (kind==='tiger'||kind==='tank'||kind==='volt') {
          ctx.save();
          ctx.translate(j,bend);
          ctx.scale(heft,heft);
          shape('M-19 33 Q-9 17 -12 -4 Q-3 8 -4 27 M-1 28 Q7 12 6 2 Q17 22 12 30',c.dark);
          ctx.restore();
        } else if (kind==='baby'||kind==='calico'||kind==='tux') {
          oval(d,0,24,27,kind==='calico'?c.dark:c.cheek);
        } else if (kind==='sand') {
          for (let k=0;k<3;k++) oval(j+(k-1)*11,bend*.7+3*(k%2),4.5,3,c.dark,null,0,-.57);
        }
        ctx.restore();
        // Taper the ink into the coat at the muscle insertion. The exterior
        // silhouette was inked in a single pass behind every near shape.
        const contour=ctx.createLinearGradient(-.32*u,0,Math.max(j,12),0);
        contour.addColorStop(0,c.ink+'00');contour.addColorStop(.58,c.ink+'66');contour.addColorStop(1,c.ink);
        ctx.strokeStyle=contour;ctx.lineWidth=2.15;ctx.stroke(limbPath);
      }
      if (d>42 && rear===(kind==='sand') && !['calico','baby','snow'].includes(kind)) {
        // Align each cuff with the forearm, clear of the elbow.
        ctx.save();
        ctx.translate(lerp(w,j,.10),lerp(heel,bend,.08));
        ctx.rotate(Math.atan2(heel-bend,w-j)*.5);
        ctx.scale(Math.min(.84,d/94),l/15);
        const metal=kind==='tank'||kind==='tiger', silk=kind==='tux'||kind==='box';
        const band=metal?['#80645d','#443144','#2a1e37']:silk?['#ffffff','#fff1d0','#c99182']:[c.trim,c.ribbon,c.fold];
        shape('M-11 -20 Q-3 -24 11 -19 Q5 -2 10 19 Q-1 23 -12 20 Q-18 0 -11 -20Z',
          grad(-19,20,...band),c.ink,2.7);
        shape('M-8 -19 Q-13 -1 -8 20 M6 -19 Q1 -4 5 20',null,metal?'#ffbd3a':silk?'#ad6a68':c.trim,2);
        if (metal) for(const k of [-10,3,14])oval(-2,k,3.3,3,'#ffdc66',c.ink,1.2);
        else if (silk) shape('M-10 -11 L5 4 M-9 1 L5 13',null,'#bf8275',1.2);
        ctx.restore();
      }
      ctx.restore();
      const size=(hitting?1+.19*p.load+.32*p.swipe:1)*heft;
      ctx.save();
      ctx.translate(paw.x,paw.y);
      const flex=clamp(angle+Math.atan2(-heel,d-w),-1.2,1.2);
      const raised=ease((-paw.y-30)/42);
      if(hitting) ctx.rotate(-.48*p.load+.10*p.swipe+.28*flex*raised);
      else if(!rear && p.tall && kind!=='box') ctx.rotate((-.68+.21*flex)*raised);
      else ctx.rotate(.31*flex*raised);
      ctx.scale(size,size);
      if (!rear && kind === 'box') {
        shape('M-20 4 Q-27 -18 -13 -29 Q0 -41 18 -31 Q31 -22 28 -5 Q28 13 6 12 L-11 12Z',grad(-34,10,'#ff7749','#ef153a','#aa1235'),c.ink,3);
        oval(-11,-5,11,12,'#e62339',c.ink,2);
        shape('M-21 -11 Q-3 -23 14 -12 Q24 -8 27 -16 Q30 2 13 9 L-10 11Z','#a21836');
        shape('M-18 6 Q-2 -4 20 3 M-2 -24 Q-8 -21 -12 -14',null,'#521530',2.1);
        shape('M-7 -26 Q6 -36 18 -22 L4 -25Z','#fff2bd');
        oval(-10,-22,3,2,'#ffffff');
        ctx.restore();
        return;
      }
      const pad = !rear && paw.y<-53 && (p.guard>.3 || p.win>.5 || (p.tall && !attack));
      ctx.drawImage(studio,3600,row*288+(pad?144:0),144,144,-32,-32,64,64);
      if (hitting && p.swipe > .25) {
        for (let j = -1; j <= 1; j++) {
          ctx.save();
          ctx.translate(18 - Math.abs(j) * 2, j * 7);
          shape('M0 -3 Q11 -2 14 3 Q7 1 0 3Z', '#fffbe0', c.ink, 1.5);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // A single contour from the sacrum over the withers to the base of
    // the skull, returning along the throat, brisket and abdominal tuck.
    function body(outline) {
      const {axis,len,back,hip,chest,lumbar:w,rib:r,curve,depth,nx,ny,turn}=p.spine;
      const round=kind==='baby'||kind==='snow'||kind==='tank';
      const rump=hip*.858;
      const waistY=.80*curve-lerp(back,chest,.38)*(round?.975:.914);
      const flank=curve+depth+hip*.062;
      const peak=curve*.27-chest*.94;
      const bib=chest+.22*curve;
      const radius=Math.min(36,chest*.65);
      const vx=Math.cos(turn),vy=Math.sin(turn);
      const napeX=nx+radius*vy,napeY=ny-radius*vx;
      const jawX=nx-radius*vy, jawY=ny+radius*vx;
      ctx.save();
      ctx.translate(h.x,h.y);
      ctx.rotate(axis);
      ctx.beginPath();
      ctx.moveTo(-rump,0);
      ctx.bezierCurveTo(-rump,-back*.68,-.23*len,-back,0,-back);
      ctx.bezierCurveTo(.18*len,-back,w-.12*len,waistY,w,waistY);
      ctx.bezierCurveTo(w+.15*len,waistY,r-.18*len,peak,r,peak);
      ctx.bezierCurveTo(r+.18*len,peak,napeX-vx*24,napeY-vy*24,napeX,napeY);
      ctx.lineTo(jawX,jawY);
      ctx.bezierCurveTo(jawX-vx*19,jawY-vy*19,r+.34*len,bib,r,bib);
      ctx.bezierCurveTo(r-.24*len,bib,w+.18*len,flank,w,flank);
      ctx.bezierCurveTo(w-.16*len,flank,.16*len,hip,0,hip);
      ctx.bezierCurveTo(-.66*rump,hip,-rump,.52*hip,-rump,0);
      ctx.closePath();
      if(outline){
        paint(null,c.ink,5.6);
        ctx.restore();
        return;
      }
      paint(grad(-back,hip,c.top,c.fur,c.fur,c.shade),null);
      ctx.clip();
      // Keep the light planes attached to the same moving landmarks as the contour.
      ctx.beginPath();
      ctx.moveTo(-rump,0);
      ctx.bezierCurveTo(0,-back*1.19,w-.12*len,waistY+.54*back,w+.21*len,waistY+.35*back);
      ctx.bezierCurveTo(r,peak+.18*chest,len,peak+.56*chest,nx+58,ny);
      ctx.lineTo(nx+80,-210);ctx.lineTo(-rump,-210);
      paint(c.top,null);
      ctx.beginPath();
      ctx.moveTo(-rump,hip*.2);
      ctx.bezierCurveTo(-5,hip*1.19,w*.6,flank-15,w+.12*len,flank-18);
      ctx.bezierCurveTo(r,flank-22,r,chest*.03,nx+38,ny-9);
      ctx.lineTo(nx+90,205);ctx.lineTo(-rump,205);
      paint(c.shade,null);
      ctx.beginPath();
      ctx.moveTo(-9,hip);
      ctx.bezierCurveTo(w*.31,hip,w*.65,flank-7,w,flank-8);
      ctx.bezierCurveTo(w+.31*len,flank-10,r-.08*len,-.24*chest,nx+26,ny-12);
      ctx.lineTo(nx+48,164);ctx.lineTo(-15,164);
      paint(grad(-3,hip,c.cheek,c.cheek,c.shade),null);
      if (kind==='tiger'||kind==='volt') {
        for (let i=0;i<4;i++) {
          ctx.save();
          ctx.translate((i-.37)*len*.31,[-back,-back,waistY,peak][i]-6);
          ctx.scale(.86-i*.08,(kind==='tiger'?1.12:.78)*(1-i*.09));
          shape('M-8 -13 L25 -13 Q20 16 -14 57 Q1 24 -1 20 L-11 31 Q1 4 -8 -13Z',c.dark);
          ctx.restore();
        }
      } else if (kind==='baby'||kind==='calico') {
        oval(-5,-back*.72,38,47,kind==='baby'?'#fc9b36':c.dark);
        oval(len*.7,peak+6,34,36,'#ff9436');
        if (kind==='calico') oval(w,curve+4,11,8,'#df7128');
      } else if (kind==='sand') {
        for (let i=0;i<10;i++) oval((i%5)*len/5,curve+Math.floor(i/5)*14-24+i%2*7,5,3.5,c.dark,null,0,-.64);
      } else if (kind==='tank') {
        for (let i=0;i<3;i++) oval(len*i*.28,-back,10,34-i*4,c.dark,null,0,.38);
      } else if (kind==='bamboo'){
        shape('M-17 18 Q17 -23 24 -20 Q26 -7 -17 18 M11 8 Q34 4 40 -6 Q26 -6 11 8',c.shade);
      }
      const occlusion=ctx.createRadialGradient(nx,ny,2,nx,ny,chest*1.72);
      occlusion.addColorStop(0,'#31142b77');occlusion.addColorStop(1,'#3d1a2c00');
      ctx.fillStyle=occlusion;ctx.fillRect(nx-2*chest,ny-2*chest,4*chest,4*chest);
      ctx.beginPath();
      ctx.moveTo(-rump+2,-6);
      ctx.bezierCurveTo(-rump*.84,-back*.81,-.18*len,-back-1,0,-back+1);
      ctx.bezierCurveTo(w*.53,-back+2,w*.58,waistY+1,w,waistY+1);
      ctx.bezierCurveTo(w*.58,waistY+5,w*.34,-back+7,0,-back+7);
      ctx.bezierCurveTo(-.14*len,-back+7,-rump*.7,-back*.82,-rump+2,-6);
      ctx.globalAlpha*=dark?.46:.86;
      paint(c.glint,null);
      ctx.restore();
    }

    function scarf() {
      ctx.save();
      const n=p.spine.neck;
      ctx.translate(lerp(s.x,n.x,.45)-4,lerp(s.y,n.y,.45)-p.chest*.34);
      const collar=clamp(p.chest/54,.76,1.02);
      ctx.scale(collar,collar*(1-.47*p.down));
      ctx.rotate(.21*head.angle+.13*p.spine.turn+.04*Math.sin(time*4));
      if (kind === 'snow' || kind === 'tiger') {
        shape('M-7 -30 L-48 -23 L-33 -13 L-54 0 L-35 4 L-52 28 L-33 26 L-36 47 L-16 42 L-14 66 L3 56 L14 81 L47 53 L69 47 L49 -6Z', c.cheek,c.ink,3.5);
        shape('M-37 10 L-17 14 L-22 32 L2 27 L0 49 L30 43 L-6 -4Z',c.top);
      }
      if (!['cream','shadow','box','volt'].includes(kind)) {
        shape('M4 -21 C-29 8 -13 63 36 69 L48 54 Q-5 45 14 -15Z',
          kind === 'tank' || kind === 'tiger' ? '#322735' : c.ribbon,c.ink,3.4);
        if (kind === 'tank' || kind === 'tiger' || kind === 'sand') {
          for (let j=0;j<5;j++) oval(3+j*j*1.8,10+13*j,5,5,'#ffda53',c.ink,1.7);
        } else if (kind === 'tux' || kind === 'baby') {
          shape('M25 53 L-4 38 Q-16 51 -9 75 L24 65 L49 78 L56 47Z',c.ribbon,c.ink,3);
          oval(22,59,10,11,c.fold,c.ink,2.5);
        }
        if (kind !== 'tank' && kind !== 'tiger' && kind !== 'tux') {
          oval(30,72,12,12,'#ffbd2e',c.ink,3);
          oval(27,67,6,3,'#ffffcb');
          shape('M19 75 L41 75 M30 75 L30 83',null,c.ink,2.5);
        }
        ctx.restore();
        return;
      }
      const wave = Math.sin(time * 5) * 7 - p.flow * 11 + p.recoil*26 + p.load*15 - p.swipe*13;
      ctx.beginPath();
      ctx.moveTo(5, -5);
      ctx.bezierCurveTo(-31, -48, -71, -3 + wave, -121, -38 + wave);
      ctx.lineTo(-109, -20 + wave);
      ctx.lineTo(-122, -16 + wave);
      ctx.bezierCurveTo(-72, 12 + wave, -49, -25, -5, 9);
      paint(c.ribbon, c.ink, 3.3);
      ctx.beginPath();ctx.moveTo(-19,-14);
      ctx.bezierCurveTo(-50,-34,-79,-5+wave,-112,-30+wave);
      paint(null,c.trim,2.5);
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.quadraticCurveTo(-53, -9, -89, 19 - wave * .6);
      ctx.lineTo(-67, 17 - wave * .5);
      ctx.lineTo(-65, 25 - wave * .5);
      ctx.quadraticCurveTo(-20, 5, -1, 10);
      paint(c.fold, c.ink, 3);
      shape('M-1 -14 Q-30 12 17 65 L46 73 L30 15Z', c.fold, c.ink, 3);
      shape('M-2 -19 C-26 20 17 53 41 62 L46 41 Q9 17 10 -12Z', c.ribbon, c.ink, 2.7);
      shape('M-7 6 Q1 34 27 46 Q2 25 -7 6', c.trim);
      shape('M-10 -13 Q-19 -6 -9 8 L3 8 Q9 -2 4 -12Z', c.ribbon, c.ink, 2.5);
      ctx.restore();
    }

    function face() {
      ctx.save();
      if (!portrait) {
        ctx.translate(head.x, head.y);
        ctx.rotate(head.angle);
        ctx.scale(style.head,style.head);
      }
      const blink = Math.sin(time * 2.05) > .996;
      const frame = portrait ? 0 : p.win>.4 ? 3 : p.down>.4 ? 4 :
        cat.flash || cat.state==='caught' || p.launched>.3 ? 2 : p.guard>.4 ? 7 :
        p.load>.42 ? 5 : p.swipe>.7 && (attack.heavy || attack.art) ? 6 :
        p.swipe>.22 ? 1 : p.dash>.4 ? 7 : blink ? 4 : 0;
      const tile = row * 8 + frame;
      ctx.drawImage(studio,(tile%10)*360,Math.floor(tile/10)*360,360,360,-111,-123,222,222);
      ctx.restore();
    }

    if (portrait) {
      face();
      ctx.restore();
      return;
    }
    if (!p.twist) tail();
    limb(0);
    limb(1);
    body(true);
    limb(2,true);
    limb(3,true);
    body(false);
    const kick = p.kick > 0;
    if (!kick) limb(2);
    const pawForward = p.down<.3 && ((cat.state==='throwing') || (attack && !p.twist && kind!=='shadow') || p.guard >= .18 || (p.tall && kind!=='tux'));
    scarf();
    if(!pawForward) limb(3);
    face();
    if(pawForward) limb(3);
    if (kick) limb(2);
    if (p.twist) tail();
    ctx.restore();
  }
  return { draw, pose, roll, studio };
})();
