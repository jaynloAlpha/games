// Combat runs in 60 Hz frames. The active frames drive both contact tests and the paw rig.
const Duel = (() => {
  // World coordinates are independent of the viewport. Keep the original
  // midpoint and opening distance so a change of venue never affects reach.
  const bounds = Object.freeze({left:-60, right:1340, center:640});
  const moves = {
    sweep:  { start: 8, active: 5, end: 27, reach: 254, damage: 9, stun: 20, push: 12, stop: 6 },
    jab:    { start: 5,  active: 4, end: 18, reach: 216, damage: 6, stun: 17, push: 5, stop: 4 },
    cross:  { start: 5,  active: 4, end: 20, reach: 234, damage: 7, stun: 20, push: 6, stop: 5 },
    chase:  { start: 11, active: 6, end: 34, reach: 235, damage: 7, stun: 27, push: 32, stop: 8 },
    dive:   { start: 6,  active: 14, end: 34, reach: 216, damage: 12, stun: 22, push: 12, stop: 7 }
  };
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const gravity = .83;
  const ease = x => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };

  function fighter(id, x, style = Roster[id]) {
    return {
      style, moves: { ...moves, smash: style.heavy, rush: style.rush, flurry: style.ultimate, art: style.art, ...style.commands },
      grip: null, brace: 0, armorSpent: false, lift: 0, rise: 0, lead: 0, driving: false, pass: null,
      takeoff: 0, pursuit: 0, peak: 0, rebound: false, slam: false, stepPhase: 0,
      launched: false, knockdown: '', wake: 0, airFollow: false,
      id, x, face: id ? -1 : 1, y: 0, vx: 0, vy: 0, slide: 0, hp: 100, trailHp: 100, meter: 0,
      state: 'ready', frame: 0, locked: 0, jumpDir: 0, connected: -1, blocked: false,
      keys: new Set(), buffer: [], tap: {}, motion: null, walk: 0, stride: 0, crouch: 0, landing: 0,
      combo: 0, comboTime: 0, flash: 0, guardHits: 0, guardTime: 0, parryLock: 0,
      reaction: 0, heavy: false, aiWait: 32, tailFlow: 0, spacing: 590
    };
  }

  function change(cat, state, locked = 0) {
    if (cat.lift && (state === 'hurt' || state === 'stagger')) cat.y += cat.lift;
    if (['hurt','stagger','block','caught','air','coil'].includes(state)) cat.motion = null;
    cat.lift = cat.lead = cat.rise = 0;
    cat.driving = cat.rebound = cat.slam = false;
    cat.pass = cat.grip = null;
    cat.armorSpent = false;
    cat.state = state;
    cat.frame = 0;
    cat.locked = locked;
    cat.connected = -1;
    cat.blocked = false;
    cat.airFollow = false;
    if (cat.wake && !['ready','guard','crouch'].includes(state)) cat.wake = 0;
  }

  // A single command chart drives detection, previews and the practice coach.
  // F/B always refer to the opponent, not the player's seat.
  const commands = [
    {id:'dart',    path:'DF',   button:'light', role:'抢攻', gap:439},
    {id:'riposte', path:'DB',   button:'light', role:'回避', gap:382},
    {id:'upper',   path:'DD',   button:'heavy', role:'对空', gap:328},
    {id:'pounce',  path:'FDF',  button:'heavy', role:'跃袭', gap:472},
    {id:'skill',   path:'DFDF', button:'light', role:'专属', gap:465}
  ];
  function commandKeys(spec,front='前',back='后') {
    const symbols={D:'S',F:front,B:back};
    return [...spec.path].map(c=>symbols[c]).concat(spec.button==='light'?'J':'K');
  }
  const prefixes=new Set(commands.flatMap(({path})=>Array.from(path,(_,i)=>path.slice(0,i+1))));
  function motionPath(cat,tick) {
    const m=cat.motion;
    return m && m.face===cat.face && tick>=m.last && tick-m.last<=18 && tick-m.start<=60 ? m.path : '';
  }
  function skillProgress(cat,tick,id='skill') {
    const path=motionPath(cat,tick);
    const spec=commands.find(move=>move.id===id);
    if(!spec)return 0;
    for(let i=Math.min(path.length,spec.path.length);i>0;i--)
      if(path.endsWith(spec.path.slice(0,i)))return i;
    return 0;
  }
  function motionReady(cat,tick,button) {
    const path=motionPath(cat,tick);
    if(!path || cat.y || cat.state==='air')return null;
    // A held crouch + light is still a sweep, including on the shield pad.
    // Deliberate long commands and double down can finish with down held.
    // A walk into a short command can leave a leading F in the buffer.
    // Prefer the longest completed motion for this attack button.
    const spec=commands.findLast(c=>c.button===button && path.endsWith(c.path));
    if(!spec || (button==='light' && canChase(cat)))return null;
    if((spec.id==='dart'||spec.id==='riposte') && cat.keys.has('down'))return null;
    return spec.id;
  }
  function readMotion(cat,key,tick) {
    if(key!=='down' && key!=='left' && key!=='right') {
      const id=motionReady(cat,tick,key);
      cat.motion=null;
      return id;
    }
    const symbol=key==='down'?'D':key===(cat.face===1?'right':'left')?'F':'B';
    const prior=motionPath(cat,tick);
    let path=prior+symbol;
    const times=prior?[...cat.motion.times,tick]:[tick];
    while(path && !prefixes.has(path)) {path=path.slice(1);times.shift()}
    cat.motion=path && !cat.y && cat.state!=='air' ?
      {face:cat.face,start:times[0],last:tick,path,times,count:path.length} : null;
    return null;
  }

  function press(cat, key, tick, fight=true) {
    if (cat.keys.has(key)) return;
    cat.keys.add(key);
    const special=fight ? readMotion(cat,key,tick) : null;
    if (key === 'left' || key === 'right') {
      const path=motionPath(cat,tick);
      if (path==='DFDF' || path==='FDF' || cat.keys.has('down')) cat.tap[key]=-100;
      else if (path==='DF'||path==='DB') cat.tap[key]=tick;
      else if (tick >= cat.tap[key] && tick - cat.tap[key] <= 13) {
        cat.buffer.push({ key: 'dash', dir: key === 'left' ? -1 : 1, life: 5 });
        cat.tap[key] = -100;
      } else cat.tap[key] = tick;
    } else if (key !== 'down') {
      // Latch the chord on press, even when a touch tap ends inside one network tick.
      const down = cat.keys.has('down') && !cat.y && cat.state !== 'air';
      const art = key==='heavy' && down;
      const low = key==='light' && down && !canChase(cat);
      const toward = (Number(cat.keys.has('right'))-Number(cat.keys.has('left')))*cat.face;
      cat.buffer.push({ key: special || (art ? 'art' : low ? 'sweep' : key), rush: key==='heavy' && toward>0, life: 9 });
    }
    if (cat.buffer.length > 3) cat.buffer.shift();
  }

  // Each beat has an independent contact latch. A single-hit super is also a finisher.
  function strike(cat) {
    const move = cat.moves[cat.state];
    if (!move) return null;
    const beats = move.beats;
    let index = 0;
    while (beats && index + 1 < beats.length && cat.frame >= beats[index + 1][0] - 2) index++;
    const t = cat.frame - (beats ? beats[index][0] : move.start);
    const finisher = beats && index === beats.length - 1;
    const chase = cat.state === 'chase';
    const power = cat.state === 'smash' || cat.state === 'rush';
    const form=move.form;
    const heavy = power || chase || (finisher && form!=='dart');
    const art = cat.state === 'art';
    const skill = !!form || cat.state === 'skill';
    const signature = skill || art || power || cat.state === 'flurry';
    const card = cat.state==='skill' && cat.style.kind==='tux';
    const reach = card ? 162 + (move.reach-162)*clamp(t/(move.active-1),0,1) : move.reach + (finisher && beats.length > 1 ? 18 : 0);
    const damage = beats ? beats[index][1] : move.damage;
    const band=skill ? beats[index][3] || move.band : cat.state==='sweep' ? '下段' : cat.state==='dive' ? '上段' :
      signature ? cat.style.band : '普通';
    const level = cat.state==='sweep' ? 34 : chase ? 94 : art || skill ? beats[index][2] : signature ? cat.style.heavy.level : cat.state === 'dive' ? 50 : 98;
    // Foreshorten the arm when the fighters are already nose to nose.
    const extension = card ? 162 : Math.min(reach, Math.max(176, cat.spacing - 88));
    return { move, index, t, heavy, finisher, damage, signature, art, skill, form, card, level, power, chase, band,
      far: cat.state === 'cross' || index % 2 === 1,
      reach, extension, active: t >= 0 && t < move.active };
  }

  // Travel and elevation belong to the simulator. The renderer reads the same path
  // as the hit test. Integrate authored displacements so that walls absorb blocked motion.
  function drive(cat, s, emit) {
    const {kind} = cat.style, {move, t, art} = s;
    const f = cat.frame, first = move.start, dt = f-first;
    const ult = cat.state === 'flurry', rush = cat.state === 'rush';
    const step = (a,b,d) => d*(ease((f-a)/(b-a))-ease((f-1-a)/(b-a)));
    const arc = (a,b,h) => {
      const u = clamp((f-a)/(b-a),0,1);
      return 4*h*u*(1-u);
    };
    const old = cat.lift;
    let y = 0, dx = 0;
    if (cat.state === 'chase') {
      // Retain the launcher's current height when the follow-up interrupts recovery.
      y = cat.takeoff*(1-ease(f/22)) + arc(0,22,cat.peak);
      dx = step(0,14,cat.pursuit);
    } else if (s.form) {
      const {travel,slip,exit,hop}=move;
      const last=move.beats.at(-1)[0];
      // Integrate each phase separately so a retreat limited by a wall
      // never shortens the next strike or moves the opponent through it.
      if (s.form==='dart') {
        dx=step(1,first,travel);
        y=arc(1,first,hop);
      } else if(s.form==='riposte') {
        const turn=Math.floor(first*.48);
        dx=step(0,turn,-slip)+step(turn,first,travel+slip);
        y=arc(0,turn+2,hop);
      } else if(s.form==='upper') {
        dx=step(0,first-4,-17)+step(first-4,first+2,travel+17);
        y=arc(first,first+21,hop);
      } else {
        const coil=Math.floor(first*.36);
        dx=step(0,coil,-31)+step(coil,first,travel+31);
        y=arc(coil,first,hop);
      }
      if(last>first) {
        dx+=step(first,last,s.form==='pounce'?58:32);
        if(kind==='baby' && s.form==='pounce')y+=arc(first,last,86);
      }
      dx+=step(last+1,move.end-5,exit);
      if(exit<-50)y+=arc(last+1,move.end-4,Math.abs(exit)*.72);
    } else if (s.skill) {
      const d=move.travel;
      switch(kind) {
        case 'cream':
          dx=step(0,5,-47)+step(5,13,d+47)+step(15,23,68)-step(25,44,174);
          y=arc(4,13,43)+arc(23,44,85);
          break;
        case 'shadow':
          dx=step(2,first,d)+step(18,25,44)+step(26,33,32);
          break;
        case 'tiger':
          dx=step(0,8,-31)+step(8,23,d+31)+step(23,28,23);
          y=arc(8,23,183);
          break;
        case 'baby':
          dx=step(6,16,d)+step(16,27,86)-step(28,50,215);
          y=arc(7,18,125)+arc(18,29,111)+arc(29,50,151);
          break;
        case 'snow':
          dx=step(0,7,-55)+step(7,14,d+55)+step(14,29,64);
          y=arc(25,47,68);
          break;
        case 'tank':
          dx=step(0,8,22)+step(8,21,d)+step(21,32,95);
          break;
        case 'calico':
          dx=step(2,14,d)+step(14,30,149)-step(31,49,145);
          y=arc(14,22,28)+arc(22,30,37)+arc(30,49,112);
          break;
        case 'tux':
          dx=step(0,9,d-53)+step(9,16,53);
          y=arc(0,11,55);
          break;
        case 'sand':
          dx=step(6,17,d)+step(17,26,105)+step(27,36,34);
          y=arc(8,19,126)+arc(19,26,76);
          break;
        case 'bamboo':
          dx=step(2,17,d)-step(18,28,56)+step(29,39,47);
          break;
        case 'box':
          dx=step(0,5,-36)+step(5,12,d+36)+step(12,18,49)+step(18,24,47)+step(24,31,91);
          y=arc(30,44,66);
          break;
        case 'volt':
          dx=step(4,12,d)+step(12,18,49)-step(18,26,68);
          y=arc(21,36,42);
          break;
      }
    } else {
      const retreat = kind==='tux' ? (art?138:ult?118:rush?82:72) :
        kind==='cream' ? 42 : kind==='box' ? 28 : kind==='tiger' ? 21 : 0;
      const wind = kind==='tux' ? Math.floor(first*.46) : kind==='shadow' ? 2 :
        ['tank','calico','sand','volt','baby'].includes(kind) ? 3 : Math.min(6,Math.floor(first*.32));
      const start = cat.lead;
      const go = Math.max(wind,start);
      dx = (start ? 0 : step(0,wind,-retreat)) + step(go,first,move.travel+(start?0:retreat));
      const load = Math.max(start,wind-1);
      // The last step ends in a skid, a leaping follow-through or a retreat.
      const last = move.beats?.at(-1)[0] ?? first;
      const finish = (distance,frames=12) => step(last+1,last+frames,distance);
      switch (kind) {
        case 'cream':
          if (ult) {
            dx += step(14,27,93)+step(28,34,-74)+step(34,41,140);
            y = arc(5,15,57)+arc(19,34,60)+arc(36,54,96);
          } else if (art) {
            dx += step(10,14,-78)+step(14,19,152)-finish(71,17);
            y = arc(4,11,55)+arc(18,34,130);
          } else {
            dx += finish(38,7);
            y = arc(load,first+2,rush?90:58);
          }
          break;
        case 'shadow':
          dx += ult ? step(24,29,-138)+step(29,35,221) : finish(54,7)-step(first+7,first+21,art?153:95);
          if (ult) y=arc(24,35,107);
          break;
        case 'tiger':
          if (art) {
            dx += step(16,26,116);
            y = arc(15,26,157);
          } else y = arc(load,first,ult?235:rush?154:105);
          dx += finish(39,7);
          break;
        case 'baby':
          if (ult) {
            y=arc(1,10,105)+arc(10,19,124)+arc(19,28,155)+arc(28,37,182)+arc(37,55,112);
            dx+=step(10,19,88)+step(19,28,102)+step(28,37,97)-finish(209,18);
          } else if (art) {
            y=arc(2,9,76)+arc(9,17,97)+arc(17,25,118)+arc(25,45,128);
            dx+=step(9,17,99)+step(17,25,101)-finish(220,20);
          } else {
            y=arc(load,first,rush?137:103)+arc(first,first+17,93);
            dx-=finish(144,17);
          }
          break;
        case 'snow':
          // Claws catch the target at board level, then rise alongside it.
          y=ult ? arc(13,39,151) : arc(first-1,first+21,art?174:rush?159:123);
          dx+=ult ? step(15,27,81) : finish(61);
          break;
        case 'tank':
          dx+=ult ? step(16,30,205)+finish(78) : finish(art?119:81);
          y=ult ? arc(18,30,52) : 0;
          break;
        case 'calico':
          if (ult) {
            y=arc(14,24,211)+arc(24,34,94);
            dx+=step(24,34,126)+finish(45,8);
          } else if (art) {
            y=arc(11,23,166)+arc(23,40,78);
            dx+=step(11,23,128)-finish(113,17);
          } else {
            y=arc(load,first,rush?91:46)+arc(first,first+17,119);
            dx-=finish(128,17);
          }
          break;
        case 'tux':
          if (ult) dx+=step(18,23,-148)+step(23,28,247);
          else dx-=step(first+4,first+21,art?191:129);
          y=start ? 0 : arc(0,go,art?105:86);
          break;
        case 'sand':
          y=arc(load,first,art?222:ult?175:rush?213:148);
          if (ult) {
            y+=arc(16,28,216);
            dx+=step(16,21,-102)+step(21,28,191);
          }
          dx+=finish(58,9);
          break;
        case 'bamboo':
          if (ult) {
            dx+=step(15,21,-85)+step(21,30,192);
            y=arc(15,30,111);
          } else if(art) dx-=finish(121,18);
          else {
            dx-=finish(70,17);
            y=arc(load,first,rush?91:53);
          }
          break;
        case 'box':
          if (ult) {
            for(let j=10;j<40;j+=6) dx+=step(j,j+6,47);
            y=arc(39,56,142);
          } else if (art) {
            dx+=step(8,14,66)+step(14,21,75);
            y=arc(20,40,154);
          } else y=arc(first-1,first+18,rush?142:107);
          break;
        case 'volt':
          y=arc(load,first,ult?274:art?209:rush?233:178);
          if(art) {
            y+=arc(13,26,147);
            dx+=step(13,26,122);
          }
          break;
      }
      if (s.index && t === 0) cat.slide *= .3;
    }
    if (cat.pass) {
      // A confirmed through-strike has room on the far side. Turn only on exit.
      const p=cat.pass, u=(f-p.start)/(p.end-p.start);
      cat.vx = p.from+(p.to-p.from)*ease(u)-cat.x;
      if (u>=1) cat.pass=null;
    } else cat.vx=cat.face*dx;
    cat.lift=y;
    cat.rise=y-old;
    if (!old && y) emit('jump',cat);
    if (old && !y) {
      cat.landing=1;
      emit('land',cat);
    }
    if (dt<0 && Math.abs(cat.vx)>12 && !cat.driving) {
      emit('dash',cat);
      cat.driving=true;
    }
  }

  function canChase(cat) {
    return (cat.state==='smash' || cat.state==='rush') && cat.connected===0 &&
      !cat.blocked && !cat.airFollow && cat.frame-cat.moves[cat.state].start<=12;
  }

  function command(cat, action, emit) {
    if (action.key==='light' && canChase(cat)) {
      cat.takeoff = cat.lift;
      cat.peak = clamp(158-cat.lift*.36,106,158);
      cat.pursuit = clamp(cat.spacing-174,80,302);
      change(cat,'chase',cat.moves.chase.end);
      emit('chase',cat);
      return true;
    }
    const hit = cat.connected >= 0 && !cat.blocked;
    const link = hit && (cat.state === 'jab' || cat.state === 'cross') && cat.frame >= 9;
    if (cat.locked > 0 && !link) return false;
    const airborne = cat.y > 0 || cat.state === 'air';
    const axis = Number(cat.keys.has('right')) - Number(cat.keys.has('left'));
    switch (action.key) {
      case 'throw':
        if (airborne || link) return false;
        change(cat,'grab',30);
        cat.vx=0;
        return true;
      case 'dart':
      case 'riposte':
      case 'upper':
      case 'pounce':
      case 'skill':
        if (airborne || (link && action.key!=='dart')) return false;
        change(cat,action.key,cat.moves[action.key].end);
        emit('skill',cat);
        return true;
      case 'sweep':
        if (airborne || link) return false;
        change(cat,'sweep',cat.moves.sweep.end);
        return true;
      case 'art':
        if (airborne || link) return false;
        if (cat.meter < cat.style.art.cost) {
          emit('empty', cat, {art:true});
          return true;
        }
        cat.meter -= cat.style.art.cost;
        change(cat, 'art', cat.moves.art.end);
        emit('art', cat);
        return true;
      case 'jump':
        if (airborne || link) return false;
        cat.jumpDir = axis * 7;
        change(cat, 'coil', 4);
        return true;
      case 'dash':
        if (airborne || link || cat.keys.has('down')) return false;
        change(cat, 'dash', 11);
        cat.vx = 15 * action.dir;
        emit('dash', cat);
        return true;
      case 'super':
        if (airborne) return false;
        if (cat.meter < 100) {
          emit('empty', cat);
          return true;
        }
        cat.meter = 0;
        change(cat, 'flurry', cat.moves.flurry.end);
        emit('super', cat);
        return true;
      case 'light':
      case 'heavy': {
        if (link && cat.state === 'cross' && action.key === 'light') return false;
        let state = action.key === 'heavy' ? 'smash' : 'jab';
        if (airborne) state = 'dive';
        else if (link && state === 'jab') state = 'cross';
        else if (!link && action.rush && state==='smash') state='rush';
        // The previous swipe has already wound up the shoulder for a linked smash.
        const lead = link && state === 'smash' ? cat.moves.smash.start - 10 : 0;
        change(cat, state, cat.moves[state].end - lead);
        cat.frame = cat.lead = lead;
        return true;
      }
    }
    return false;
  }

  function moveCat(cat, emit) {
    const keys = cat.keys;
    const dir = Number(keys.has('right')) - Number(keys.has('left'));
    cat.frame++;
    if (cat.wake && !cat.locked) cat.wake--;
    if (cat.locked) cat.locked--;
    if (cat.guardTime && --cat.guardTime === 0) cat.guardHits = 0;
    if (cat.parryLock) cat.parryLock--;
    if (cat.comboTime) cat.comboTime--;
    if (cat.flash) cat.flash--;
    cat.landing *= .78;
    cat.reaction *= .88;
    cat.trailHp = Math.max(cat.hp, cat.trailHp - .45);

    if (cat.state === 'coil' && !cat.locked) {
      cat.vy = cat.style.jump;
      cat.vx = cat.jumpDir;
      change(cat, 'air');
      emit('jump', cat);
    }
    if (!cat.locked && cat.state !== 'guard' && cat.state !== 'crouch' && cat.state !== 'ready' && cat.state !== 'air') {
      change(cat, cat.y ? 'air' : 'ready');
    }
    cat.buffer = cat.buffer.filter(action => --action.life >= 0);
    for (const action of cat.buffer) {
      if (command(cat, action, emit)) {
        cat.buffer.splice(cat.buffer.indexOf(action), 1);
        break;
      }
    }
    if (!cat.locked && !cat.y && !cat.vy) {
      const back=dir*cat.face<0;
      const stance=back?'guard':keys.has('down')?'crouch':'ready';
      if(cat.state!==stance) change(cat,stance);
      const speed=cat.style.speed*(back ? .64 : 1);
      const desired=keys.has('down') || cat.stationary ? 0 : dir*speed;
      cat.vx += clamp(desired - cat.vx, -2.6, 2.6);
    } else if (cat.state === 'air') {
      cat.vx += clamp(dir * 7 - cat.vx, -.45, .45);
    } else if (cat.state !== 'dash') cat.vx *= .65;

    const s = strike(cat);
    if (s) {
      if (s.t === -2) emit('swing', cat, s);
      if (cat.state === 'dive' && cat.frame >= 3 && cat.y) {
        cat.vy = -17;
        cat.vx = cat.face * 16;
      }
      if (s.signature || s.chase) drive(cat,s,emit);
      else if (cat.state==='sweep') {
        cat.vx=cat.face*82*(ease(cat.frame/9)-ease((cat.frame-1)/9));
      }
      else if (cat.state==='jab' || cat.state==='cross') {
        const dist = cat.state==='cross' ? 78 : 51;
        cat.vx = cat.face*dist*(ease(cat.frame/6)-ease((cat.frame-1)/6));
      }
    }
    const momentum = Math.min(1, Math.abs(cat.vx + cat.slide) / 14);
    const tailTarget = Math.max(momentum, cat.y > 0 ? .83 : 0, s && s.t >= -3 && s.t < 5 ? .84 : 0);
    cat.tailFlow += (tailTarget - cat.tailFlow) * (tailTarget > cat.tailFlow ? .24 : .085);
    cat.x += cat.vx + cat.slide;
    cat.slide *= .89;
    cat.y += cat.vy;
    if (cat.y > 0) cat.vy -= cat.knockdown==='drop' ? 1.48 : gravity;
    else if (cat.vy < 0) {
      cat.y = cat.vy = 0;
      cat.landing = 1;
      if (cat.slam && cat.hp) {
        cat.slam=false;
        cat.vy=8;
        cat.slide*=.56;
        emit('bounce',cat);
      } else if (cat.launched) {
        // Only a settled landing resets the juggle. Protect the first actionable
        // ticks, including at a wall. An attack, dash or jump spends the protection.
        if (!cat.moves[cat.state]) cat.wake = cat.knockdown ? 10 : 5;
        cat.launched = false;
        cat.knockdown = '';
      }
      if (cat.state === 'air') change(cat, 'ready');
      emit('land', cat);
    }
    const guard=guardBand(cat);
    const low=guard==='蹲防' || cat.state==='crouch' || cat.state==='sweep';
    cat.crouch+=((low?1:0)-cat.crouch)*.46;
    cat.brace+=((guard?1:0)-cat.brace)*.46;
  }

  function separate(cats, before, emit) {
    const pass = cats.find(c=>c.pass);
    // Fighters normally keep their order. Only an unblocked, confirmed vault
    // can exchange sides. Slot IDs, inputs and HUD anchors never swap.
    const [a,b] = pass || cats[0].x<cats[1].x ? cats : [cats[1],cats[0]];
    if (!pass) {
      const limit = 277 - 64 * ease(Math.abs(a.y + a.lift - b.y - b.lift) / 156);
      const overlap = Math.max(0, limit - (b.x - a.x));
      // A vault should not push the target to the corner before its first hit.
      const vault=c=>(c.state==='flurry'||c.state==='skill' && c.style.kind==='shadow') && c.frame<=c.moves[c.state].start &&
        (c.style.kind==='shadow' || c.style.kind==='calico');
      const weight=vault(a)===vault(b) ? .5 : vault(a)?1:0;
      a.x = clamp(a.x - overlap*weight, bounds.left, bounds.right - limit);
      b.x = clamp(b.x + overlap*(1-weight), a.x + limit, bounds.right);
      a.x = Math.min(a.x, b.x - limit);
      a.face=1;
      b.face=-1;
    }
    for (const c of cats) {
      if (c.rebound && c.y>0 && (c.x===bounds.left || c.x===bounds.right) && c.face*c.slide<0) {
        c.rebound=false;
        c.slide=c.face*18;
        c.vy=clamp(Math.abs(c.vy)*.52+4,6,10);
        c.reaction=1;
        emit('wall',c);
      }
      c.spacing = Math.abs(b.x - a.x);
      const dx = c.x - before[c.id];
      if(c.moves[c.state]) c.stepPhase+=dx*c.face/(212*c.style.width);
      const walking = (c.state==='ready' || c.state==='guard' && !c.keys.has('down')) && Math.abs(dx) > .3;
      c.walk += ((walking ? 1 : 0) - c.walk) * .33;
      if (walking) c.stride += c.face * dx / (Stances.length[c.style.kind] * c.style.width);
    }
  }

  function contact(a, b) {
    const s = strike(a);
    if (!s?.active || a.pass || a.connected === s.index || b.knockdown || b.wake) return null;
    if (b.state === 'flurry' && b.frame < Math.min(b.moves.flurry.start, 12)) return null;
    // Sweep the active paw through the head and shoulder volume.
    const gap = Math.abs(a.x - b.x);
    if (s.band==='下段' && b.y+b.lift>64) return null;
    const targetY = b.y + b.lift + 99 - b.crouch * (s.band==='上段'?0:25);
    const pawY = a.y + a.lift + s.level;
    const radius = s.form==='upper' ? 130 : s.signature && a.style.kind === 'snow' ? 128 : s.heavy ? 99 : 77;
    if (b.style.kind==='shadow' && a.state==='jab' &&
        ['smash','rush','art','skill','riposte'].includes(b.state) &&
        b.frame >= (b.state==='art'||b.state==='riposte'?3:7) && b.frame < b.moves[b.state].start) return null;
    if (s.card && gap < s.reach-68) return null;
    if (Math.abs(targetY - pawY) > radius || gap > s.reach + 159) return null;
    return { a, b, s, x: a.x + a.face * Math.min(s.reach, gap - 116), y: (targetY + pawY) / 2 };
  }

  function impact({ a, b, s, x, y }, emit) {
    const move = s.move;
    // Record the victim's status once per move, not once per beat. Authored
    // multi-hit attacks (notably Snow's two rising hits) share this decision.
    if (a.connected < 0) a.airFollow = b.launched;
    a.connected = s.index;
    const defense=guardBand(b);
    const guarding=!!defense && (s.band==='普通' || (s.band==='下段')===(defense==='蹲防'));
    const parry = guarding && b.state === 'guard' && b.frame < 5 && !b.parryLock;
    const guardWeight=s.form==='dart'?1:s.form==='pounce'?3:2;
    const force = s.skill || a.state==='flurry' ? (s.finisher?guardWeight:0) : s.heavy ? 2 : 1;
    const crush = !s.skill && s.finisher && a.style.kind === 'tiger';
    const broken = guarding && !parry && (crush || b.guardHits + force >= 5);
    if (guarding && !broken) {
      a.blocked = true;
      b.guardHits = parry ? 0 : b.guardHits + force;
      b.guardTime = 85;
      b.parryLock = 36;
      b.slide = a.face * (parry ? 1 : Math.max(1,force) * 4);
      a.slide = -a.face * (parry ? 12 : 3);
      change(b, 'block', parry ? 4 : 10);
      if (parry) change(a, 'stagger', 22);
      b.meter = Math.min(100, b.meter + (parry ? 30 : 6));
      emit(parry ? 'parry' : 'block', a, { x, y, stop: parry ? 8 : 3, heavy: s.heavy, defense });
      return;
    }
    if (b.style.kind === 'tank' && !b.armorSpent && !s.heavy &&
        (b.state === 'smash' || b.state === 'rush' || b.state === 'flurry' || b.state === 'art' || b.state === 'skill') && b.frame >= 5 && b.frame < b.moves[b.state].start && b.hp > 4) {
      b.hp -= Math.min(4, Math.ceil(s.damage / 2));
      b.armorSpent = true;
      emit('armor', a, { x, y, stop: 3 });
      return;
    }
    const counter = b.moves[b.state] && b.frame < b.moves[b.state].start;
    a.blocked=false;
    const repeatHeavy = s.power && a.airFollow;
    const endJuggle = a.airFollow && (!move.beats || s.finisher);
    const damage = repeatHeavy ? Math.round(s.damage * .3) : s.damage + (counter ? 3 : 0);
    a.combo = b.state === 'hurt' || b.launched ? a.combo + 1 : 1;
    a.comboTime = 48;
    b.guardHits = 0;
    b.hp = Math.max(b.training ? 1 : 0, b.hp - damage);
    b.meter = Math.min(100, b.meter + damage * 1.45);
    if (a.state !== 'flurry' && !s.art && !s.skill && !s.chase) a.meter = Math.min(100, a.meter + damage * 2);
    b.vx = 0;
    const shove = s.signature && a.style.kind === 'tank';
    const kind = a.style.kind;
    const artPush = kind === 'bamboo' ? -34 : kind === 'tank' ? 44 : kind === 'box' || kind === 'snow' ? 16 : 26;
    const shoveForce = s.power ? (shove ? 28 : 21) : move.push;
    const finishPush = s.skill ? move.shove : s.art ? artPush : 39;
    const beatPush = a.state==='skill' && kind==='bamboo' ? -21 : shoveForce;
    b.slide = a.face * (s.finisher ? finishPush : beatPush);
    b.heavy = s.heavy || b.hp === 0;
    b.hitBy = s.signature ? kind : s.chase ? 'chase' : null;
    b.reaction = 1;
    b.flash = s.heavy ? 5 : 3;
    const ult = a.state==='flurry';
    if (s.chase) b.vy=-21;
    else if (endJuggle) b.vy=Math.min(b.vy,-10);
    else if (!b.hp) b.vy=15;
    else if (s.skill && s.finisher) b.vy=move.launch;
    else if (s.power) b.vy=(kind==='box' || kind==='snow') ? 19 : 15;
    else if (s.art && s.finisher) {
      b.vy = {bamboo:5,tank:9,snow:20,box:19,tiger:6,volt:16,cream:17,sand:7}[kind] ?? 13;
    } else if (ult && s.finisher) b.vy=kind==='snow' || kind==='box' ? 20 : 15;
    else if (ult && kind==='snow') b.vy=15;
    else if (b.y) b.vy=2;
    b.buffer.length = 0;
    const hitStun=s.finisher ? move.finishStun ?? (s.skill ? 23 : s.art ? 27 : 37) : move.stun;
    change(b, 'hurt', repeatHeavy ? 16 : broken ? 36 : hitStun);
    // Heavy launchers get one follow-up move, including through hitstun expiry.
    // Keep the authored chase bounce separate from a forced fast fall.
    b.launched = !!(s.skill && s.finisher && move.launch) || s.power || a.airFollow || s.chase;
    b.knockdown = s.chase ? 'slam' : endJuggle ? 'drop' : '';
    b.rebound=!!b.hp && !b.knockdown && !!s.finisher && (ult || (kind==='tank' && !s.form));
    b.slam=s.chase;
    // Pin the target only during a true combo. At the wall, use a short
    // recoil instead of teleporting either fighter through the boundary.
    if (s.index===0 && b.hp && ((ult && (kind==='shadow' || kind==='calico')) || (a.state==='skill' && kind==='shadow'))) {
      const target=clamp(b.x+a.face*302,bounds.left,bounds.right);
      if ((target-b.x)*a.face>=172) {
        a.pass={from:a.x,to:target,start:a.frame,end:move.beats[1][0]-2};
        a.slide=0;
        const pull=target-b.x-a.face*302;
        b.slide=pull*.11/(1-Math.pow(.89,a.pass.end-a.pass.start));
      } else {
        b.slide=0;
      }
    }
    const finishStop=ult ? 27 : s.form==='dart' ? 4 : s.form==='riposte' ? 6 :
      s.form==='pounce' || (s.skill && (kind==='tiger'||kind==='tank')) ? 11 : 8;
    emit('hit', a, { x, y, damage, stop: s.finisher ? finishStop : move.stop,
      ultimate:ult, final:ult && s.finisher, wrong:!!defense&&!guarding?s.band:'', heavy: b.heavy, chase:s.chase, launch:s.power&&!repeatHeavy, counter, broken, ko: !b.hp });
  }

  function guardBand(cat) {
    if (cat.state!=='guard' && cat.state!=='block') return '';
    return cat.keys.has('down') ? '蹲防' : '站防';
  }

  function tech(game) {
    game.pair=null;
    for(const c of game.cats) {
      change(c,'stagger',15);
      c.slide=-c.face*14;
      c.vx=c.vy=c.y=0;
      c.buffer.length=0;
    }
    game.freeze=7;
    game.emit('tech',game.cats[0],{x:(game.cats[0].x+game.cats[1].x)/2,y:110});
  }

  function catchFoe(game) {
    for (const a of game.cats) {
      if(a.state!=='grab' || a.frame<6 || a.frame>8) continue;
      const b=game.cats[1-a.id];
      if(a.spacing>342 || b.y || b.lift || b.knockdown || b.wake || ['coil','air','hurt','block','stagger','flurry','release'].includes(b.state)) continue;
      if(b.state==='grab' && b.frame<=8) return tech(game);
      const dir=a.face;
      game.pair={id:a.id,dir,x:a.x,gap:a.spacing,frame:0};
      change(a,'throwing',a.style.toss.end);
      change(b,'caught',a.style.toss.end);
      for(const c of [a,b]) {
        c.buffer.length=0;
        c.walk=c.slide=c.vx=c.vy=c.landing=c.crouch=0;
        c.combo=c.comboTime=0;
      }
      game.emit('catch',a,{x:a.x+dir*a.spacing*.5,y:106});
      return;
    }
  }

  // Sample both bodies in a single facing space. A shared boundary correction
  // preserves the grip instead of clamping the two cats independently at a wall.
  function throwFrame(game) {
    const pair=game.pair;
    const {id,dir}=pair,a=game.cats[id],b=game.cats[1-id],move=a.style.toss;
    const f=++pair.frame;
    if(f<=8 && b.buffer.some(k=>k.key==='throw')) return tech(game);
    const i=move.path.findIndex(k=>k[0]>=f);
    const [prev,...p]=move.path[i-1], [next,...q]=move.path[i];
    if(!prev) p[2]=pair.gap;
    const w=ease((f-prev)/(next-prev));
    const [travel,y,offset,v,roll]=q.map((n,j)=>p[j]+w*(n-p[j]));
    const gap=dir*offset;
    a.x=clamp(pair.x+dir*travel,bounds.left-Math.min(0,gap),bounds.right-Math.max(0,gap));
    b.x=a.x+gap;
    a.lift=y;
    b.lift=v;
    a.frame=b.frame=f;
    a.locked=b.locked=move.end-f;
    a.grip={offset,dy:v-y,progress:f/move.end};
    b.grip={rotation:dir*roll,progress:f/move.end};
    if(f===move.path[2][0]) game.emit('heave',a);
    if(f<move.end) return;
    game.pair=null;
    a.face=Math.sign(gap);
    b.face=-a.face;
    a.spacing=b.spacing=Math.abs(gap);
    b.hp=Math.max(b.training ? 1 : 0,b.hp-move.damage);
    b.meter=Math.min(100,b.meter+move.damage*1.45);
    a.meter=Math.min(100,a.meter+18);
    b.flash=5;
    b.heavy=true;
    b.hitBy=a.style.kind;
    b.reaction=1;
    b.slide=a.face*move.push;
    b.vy=move.launch;
    b.guardHits=0;
    change(b,'hurt',33);
    b.rebound=a.style.kind==='tank';
    a.y=a.lift;
    change(a,'release',18);
    a.landing=1;
    a.buffer.length=b.buffer.length=0;
    game.freeze=11;
    game.emit('hit',a,{heavy:true,toss:true,damage:move.damage,x:b.x-a.face*51,y:b.y+65,ko:!b.hp,stop:11});
  }

  function think(cpu, player, tick) {
    // Spend time inputting a technique just like a player. Getting hit or
    // changing sides cancels the remaining inputs.
    if (cpu.aiMotion && !motionPath(cpu,tick)) cpu.aiMotion=null;
    if (cpu.aiMotion) {
      if (tick-cpu.motion.last<4) return;
      const key=cpu.aiMotion.shift();
      press(cpu,key,tick);
      cpu.keys.delete(key);
      if(!cpu.aiMotion.length) cpu.aiMotion=null;
      return;
    }
    if(cpu.state==='caught' && cpu.frame===4 && Math.random()<.28) {
      press(cpu,'throw',tick);
      return;
    }
    if (--cpu.aiWait > 0) return;
    cpu.keys.clear();
    cpu.aiWait = 11 + Math.floor(Math.random() * 11);
    const roll = Math.random();
    const distance = Math.abs(cpu.x - player.x);
    const toward = cpu.face===1 ? 'right' : 'left';
    const away = cpu.face===1 ? 'left' : 'right';
    const incoming = player.moves[player.state] && distance < 465;
    const act = key => {
      // Consecutive movement decisions are a held direction, not a second tap.
      if (key === 'left' || key === 'right') cpu.keys.add(key);
      else press(cpu, key, tick);
    };
    if (['caught','throwing','hurt','stagger'].includes(cpu.state)) return;
    if (canChase(cpu) && roll<.65) return act('light');
    if (cpu.comboTime > 28 && cpu.combo >= 2) {
      act(away);
      return;
    }
    if (!cpu.y && distance<327 && !cpu.locked && roll<(guardBand(player) ? .54 : .14)) return act('throw');
    if (cpu.state === 'jab' && cpu.connected >= 0 && roll < .65) act('heavy');
    else if (incoming && roll < .42) {
      act(away);
      if (strike(player)?.band==='下段' && roll<.32) act('down');
    }
    else if (!cpu.y && cpu.meter >= 50 && cpu.meter < 100 && distance < 420 && roll < .23) {
      act('down'); act('heavy');
    }
    else if (cpu.meter === 100 && distance < 580 && roll < .67) act('super');
    else if (!cpu.y && !cpu.locked && roll>.76 && distance<550) {
      const id=player.y>40 && distance<403 ? 'upper' :
        incoming && distance<421 ? 'riposte' : player.crouch>.5 ? 'pounce' :
        distance<448 && roll>.86 ? 'dart' : roll>.83?'skill':'pounce';
      const spec=commands.find(c=>c.id===id);
      const seq=[...spec.path].map(k=>k==='D'?'down':k==='F'?toward:away);
      cpu.aiMotion=[...seq.slice(1),spec.button];
      press(cpu,seq[0],tick);
      cpu.keys.delete(seq[0]);
    }
    else if (distance > 420) {
      act(toward);
      if (roll < .16) act('jump');
      else if (distance < 675 && roll > .65) act('heavy');
    } else if (cpu.y) act('light');
    else if (roll < .19) act(away);
    else if (roll < .27) {act(away);act('down')}
    else if (roll<.35) {act('down');act('light')}
    else if (roll < .45) { act(toward); act('jump'); }
    else if (roll < .66 || distance > 375) act('heavy');
    else act('light');
  }

  class Match {
    constructor(emit, lineup = [0, 1]) {
      this.emit = emit;
      this.lineup = [...lineup];
      this.wins = [0, 0];
      this.round = 0;
      this.solo = true;
      this.startRound();
    }

    startRound() {
      this.cats = this.lineup.map((slot, id) => fighter(id, id ? 935 : 345, Roster[slot]));
      this.pair=null;
      this.tick = this.freeze = 0;
      this.time = 3600;
      this.round++;
      this.winner = -1;
      this.phase = 'intro';
    }

    input(id, key, down) {
      const cat = this.cats[id];
      if (id && this.solo && !this.training) return;
      if (!down) cat.keys.delete(key);
      else if (this.phase === 'fight' || this.phase === 'intro') press(cat, key, this.tick, this.phase==='fight');
    }

    release() {
      for (const cat of this.cats) {
        cat.keys.clear();
        cat.buffer.length = 0;
        cat.tap = {};
        cat.motion = null;
      }
    }

    showThrow(id) {
      const demo=this.demo=new Match(()=>{},this.lineup);
      demo.solo=false;
      demo.phase='fight';
      demo.cats[0].x=490;
      demo.cats[1].x=790;
      demo.input(id,'throw',true);
    }

    preview(id, superMove, quick = false, art = false, rush = false, skill = false) {
      this.demo=null;
      const cat = fighter(id, id ? 935 : 345, Roster[this.lineup[id]]);
      this.cats[id] = cat;
      cat.meter = 100;
      command(cat, { rush, key: skill ? (skill===true?'skill':skill) : art ? 'art' : quick ? 'light' : superMove ? 'super' : 'heavy' }, () => {});
    }

    step() {
      if (this.phase === 'menu' || this.phase === 'result') return;
      if (this.phase === 'select') {
        if(this.demo){
          this.demo.step();
          if(this.demo.tick>87)this.demo=null;
        }
        for (const cat of this.cats) {
          if (cat.locked) moveCat(cat, () => {});
          else if (cat.frame) change(cat, 'ready');
          // Compress the world trajectory into the selection lane, including recovery.
          const origin=cat.id ? 935 : 345;
          if (!cat.locked) cat.vx=cat.previewX=0;
          cat.previewX=(cat.previewX||0)+cat.vx;
          cat.stepPhase+=cat.vx*cat.face/(212*cat.style.width);
          const x=cat.previewX*cat.face;
          const shift=Math.sign(x)*135*Math.tanh(Math.abs(x)/260)*ease(cat.locked/12);
          cat.x=origin+shift*cat.face;
          cat.tailFlow *= cat.locked ? 1 : .90;
        }
        return;
      }
      if (this.freeze > 0) {
        this.freeze--;
        return;
      }
      this.tick++;
      const [a, b] = this.cats;
      if (this.phase === 'intro') {
        if (this.tick < 63) return;
        this.emit('go');
        this.phase = 'fight';
        this.tick = 0;
      }
      if (this.phase === 'finish') {
        if (this.tick < 36 && this.tick % 2) return;
        const before = this.cats.map(cat => cat.x);
        for (const cat of this.cats) {
          if (cat.state !== 'down' && cat.state !== 'win') {
            moveCat(cat, this.emit);
            if (!cat.y && this.tick >= 34) change(cat, cat.id === this.winner ? 'win' : 'down');
          } else cat.frame++;
        }
        separate(this.cats, before, this.emit);
        if (this.tick >= 138) {
          if (this.wins.includes(2)) this.phase = 'result';
          else {
            this.startRound();
            this.emit('round');
          }
        }
        return;
      }
      if (this.solo && !this.training) think(b, a, this.tick);
      if(this.pair) {
        throwFrame(this);
      } else {
        const before = [a.x,b.x];
        for (const c of this.cats) moveCat(c,this.emit);
        separate(this.cats,before,this.emit);
        if(this.cats.some(c=>c.state==='flurry' && !c.frame)) this.freeze=20;
        const hits=[contact(a,b),contact(b,a)].filter(Boolean);
        for(const hit of hits) {
          impact(hit,(event,cat,data)=>{
            this.freeze=Math.max(this.freeze,data.ko?15:0,data.stop);
            this.emit(event,cat,data);
          });
        }
        if(!hits.length) catchFoe(this);
        if(!this.pair && !this.training) this.time--;
      }
      if (this.training) return;
      if (this.time <= 0 || !a.hp || !b.hp) {
        this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
        if (this.winner !== -1) this.wins[this.winner]++;
        this.release();
        this.phase = 'finish';
        this.tick = 0;
        this.emit('finish');
      }
    }
  }

  return { Match, fighter, strike, canChase, commands, commandKeys, motionReady, skillProgress, guardBand, gravity, ease, clamp, bounds };
})();
