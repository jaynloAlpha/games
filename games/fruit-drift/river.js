(function (root, factory) {
 'use strict';
 if (typeof module === 'object' && module.exports) module.exports = factory(require('./fruit-catalog.js'),require('./voyage.js'),require('./fair.js'));
 else root.FruitDriftRiver = factory(root.FruitDriftCatalog,root.FruitDriftVoyage,root.FruitDriftFair);
}(typeof window === 'undefined' ? this : window, function (Catalog,V,Fair) {
 'use strict';

 var maxHealth = 3;
 var reach = 64;
 var safeTime = 4;
 var lanes = [-.60, 0, .60];
 var treeFruits = ['apple', 'pear', 'orange'];
 var fruits = Object.keys(Catalog.names);
 var orchard = {flowStart:102, settle:124, join:231, marker:108, dockStart:303, finish:352};
 var jumpRamp = {length:3.72,height:.56,halfLane:.20,lead:27};
 var picking = {reach:.284, approach:5.4, detach:.105, duration:.47};
 var obstacles = {
  ice: { radius:.22, drift:.14, height:.40 },
  rock: { radius: .19, drift: 0, height:.70 },
  log: { radius: .27, drift: .045, height:.39 },
  crate: { radius: .17, drift: .085, height:.79 }
 };

 function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
 }

 function create(random) {
  random = random || Math.random;
  var run = {
   distance: 0, time: 0, x: 0, velocity: 0, health: maxHealth,
   fruit: 0, speed: 0, stun: 0, immunity: 0, unharmed: 0,
   hitSide: 1, ended: false, things: [], next: 81, wave: 0, events: [], random: random,
   rapids:[], ramp:null, airborne:null, lift:0, pitch:0, boost:0, harvests:[], recentFruit:[], lessons:[]
  };
  V.init(run);
  put(run, 'apple', .39, 22, 1);
  put(run, 'pear', -.45, 39, -1);
  put(run, 'rock', 0, 56);
  put(run, 'orange', .60, 59, 1);
  put(run, 'log', -.62, 75);
  return run;
 }

 function createOrchard(random,progress) {
  var run = create(random);
  run.things.length = 0;
  run.next = orchard.finish+32;
  run.course=Fair.course(progress && progress.orderIndex || 0,0,run.random);
  put(run,'apple',-.40,22,-1);
  put(run,'apple',.40,46,1);
  ingredients(run,run.course);
  fork(run,0);
  gorge(run,0);
  maple(run,0);
  put(run,'grape',-.57,167,-1);
  put(run,'banana',-.57,373,-1);
  var modes=lessonKinds(progress);
  var recent=progress && progress.recent || [];
  var first=chooseQuestion(run,modes[0],recent);
  var second=chooseQuestion(run,modes[1],recent.concat(first.key),first.answer);
  addLesson(run,91,first,second.answer);
  addLesson(run,265,second,first.answer);
  run.things.sort(byDistance);
  return run;
 }

 function smooth(lo,hi,value) {
  var t = clamp((value-lo)/(hi-lo),0,1);
  return t*t*(3-2*t);
 }

 function put(run, type, x, at, bank,air) {
  var thing = {type:Catalog.base(type),model:type,x:x,at:at,bank:bank || 0,air:Boolean(air),spent:false,
   market:Boolean(bank && Catalog.whole.indexOf(type)!==-1)};
  if (type==='coconut') thing.falling=true;
  run.things.push(thing);
  return thing;
 }

 // Loose fruit can float, fall from a branch or form a harvest trail.
 function loose(run,type,x,at,kind) {
  var item=put(run,type,x,at,0);
  item.loose=kind || 'float';
  return item;
 }

 function ingredients(run,c,millFruit) {
  var items=c.recipe.items;
  // The right-hand drift offers a second chance after the two listening games.
  loose(run,items[0],.46,c.base+(millFruit===34 ? 46 : 36));
  loose(run,items[1] || 'orange',.35,c.base+59);
  items.forEach(function (id,i) {
   loose(run,id,.34,c.base+294+16*i);
  });
  if (c.visits[2].kind==='apples') {
   [304,319,334].forEach(function (at,i) {
    // In the apple shower each bough bears a second apple half way to shore.
    var s=i===1 ? -1 : 1;
    loose(run,'apple',s*.79,c.base+at,'shower').falling=true;
   });
  }
 }

 function fork(run,base) {
  put(run,'pear',-.62,base+152,-1);
  put(run,'orange',.58,base+155,1);
  loose(run,'pear',-.48,base+134);
  loose(run,'orange',.55,base+132);
  loose(run,'orange',.63,base+143);
  put(run,'log',.12,base+175);
  put(run,'orange',.58,base+191,1,true);
  put(run,'pear',-.61,base+195,-1);
  run.rapids.push({x:.58,at:base+185});
 }

 function gorge(run,base) {
  // A line of gold pears leads into the spray behind the right-hand rock.
  put(run,'rock',.31,base+207);
  loose(run,'pear-yellow',.79,base+204,'secret');
  loose(run,'pear-yellow',.80,base+210,'secret');
  put(run,'pear',-.61,base+219,-1);
  put(run,'orange',.58,base+222,1);
  put(run,'apple',.43,base+289,1);
 }

 function maple(run,base) {
  [304,319,334].forEach(function (at,i) {
   var x=i===1 ? -.19-.23*run.random() : .37+.21*run.random();
   var item=put(run,i===1?'apple-green':'apple',x,base+at,Math.sign(x));
   item.falling=true;
  });
 }

 // Reserve the whole set piece before generating its hazards. The night
 // path and the safe gaps between ice floes are also the fruit positions.
 function nextReach(run) {
  var base=Math.floor(run.next/V.lap)*V.lap;
  var at=run.next-base, dir=run.random()<.5 ? -1 : 1;
  var shuffle=run.random;
  if (at===0) {
   put(run,'apple',-.40,base+22,-1);
   run.upcoming=Fair.course(run.course.index+1,base,run.random);
   var millFruit=run.random()<.5 ? 34 : 46;
   put(run,'apple',.40,base+millFruit,1);
   ingredients(run,run.upcoming,millFruit);
   put(run,shuffle()<.5?'rock':'crate',-.38,base+54);
   put(run,'log',dir*.56,base+78);
   put(run,fruits[Math.floor(run.random()*fruits.length)],-dir*.57,base+83,-dir);
   run.next=base+102;
  } else if (at===102) {
   fork(run,base);
   put(run,shuffle()<.5?'banana':'grape',-.57,167+base,-1);
   run.next=base+204;
  } else if (at===204) {
   gorge(run,base);
   put(run,run.random()<.5 ? 'crate' : 'log',dir*.57,base+242);
   var lane=-dir*.52;
   run.rapids.push({x:lane,at:base+249});
   put(run,'apple',lane,base+255,-dir,true);
   put(run,shuffle()<.5?'log':'rock',dir*.48,base+278);
   put(run,fruits[Math.floor(shuffle()*fruits.length)],-dir*.57,base+274,-dir);
   run.next=base+303;
  } else if (at===303) {
   maple(run,base);
   put(run,run.random()<.5 ? 'log' : 'crate',-.58,base+343);
   put(run,shuffle()<.5?'coconut':'grape',.54,base+365,1);
   run.next=base+384;
  } else if (at===384) {
   run.rapids.push({x:dir*.53,at:base+396});
   put(run,'orange',dir*.53,base+402,dir,true);
   for (var k=0;k<5;k++) {
    var d=420+14*k, x=V.firefly(d);
    loose(run,k%2?'apple-green':'pear-yellow',x,base+d,'glow');
    put(run,k%2?'log':shuffle()<.5?'rock':'crate',x<0 ? .53 : -.53,base+d);
   }
   run.next=base+510;
  } else {
   var fruit=fruits[Math.floor(run.random()*fruits.length)];
   put(run,fruit,dir*.56,base+514,dir);
   put(run,'ice',-dir*.42,base+522);
   put(run,'ice',dir*(.36+.21*shuffle()),base+542);
   loose(run,'apple',-.48*dir,base+542);
   run.rapids.push({x:-dir*.52,at:base+563,ice:true});
   put(run,'ice',0,base+568);
   put(run,'pear',-dir*.52,base+569,-dir,true);
   put(run,'ice',-dir*.42,base+596);
   put(run,'strawberry',dir*.57,base+600,dir);
   run.next=base+V.lap;
  }
  run.things.sort(byDistance);
 }

 function byDistance(a,b) { return a.at-b.at; }

 function harvestTrail(run) {
  var sign=run.x>0 ? 1 : -1;
  var start=run.x;
  for (var n=0;n<10;n++) {
   var at=run.distance+6+n*6;
   var local=at%V.lap;
   if (run.lessons.some(function (q) { return at>q.at-23 && at<q.at+11; })) continue;
   var x=start*.64+sign*.24*Math.cos(n*.67);
   if (local>110 && local<199) x=(run.fork||sign)*(.56+.09*Math.sin(n));
   if (local>410 && local<483) x=V.firefly(local);
   if (local>309 && local<361) x=.47+.14*Math.cos(n*.67);
   if (run.rapids.some(function (r) { return at>r.at-5 && at<r.at+10 && Math.abs(r.x-x)<.38; })) continue;
   var taken=run.things.some(function (t) {
    if (Math.abs(t.at-at)>3.5) return false;
    return Math.abs(t.x-x)<(t.bank || t.loose ? .24 : .52);
   });
   if (taken) continue;
   var bonus=loose(run,['apple','orange','pear-yellow'][n%3],x,at,'rainbow');
   bonus.bonus=true;
   bonus.expires=run.time+5;
  }
  run.things.sort(byDistance);
 }

 function falling(run,thing) {
  return thing.fellAt!==undefined ? smooth(0,.53,run.time-thing.fellAt) : 0;
 }

 function lessonKinds(progress) {
  var count=progress && progress.answered || 0;
  if (count<2) return ['shape','shape'];
  if (count<5) return ['shape','cut'];
  if (count<9) return ['cut','peel'];
  return [['shape','cut','peel'][(progress.passes || 0)%3],'pit'];
 }

 function chooseQuestion(run,kind,recent,exclude) {
  var options=Catalog.groups[kind].filter(function (id) { return id!==exclude; });
  var fresh=options.filter(function (id) { return recent.indexOf(kind+'/'+id)===-1; });
  // A small pool, such as pits, cycles back to its oldest questions only after using every clue.
  if (!fresh.length) {
   var ordered=options.sort(function (a,b) { return recent.lastIndexOf(kind+'/'+a)-recent.lastIndexOf(kind+'/'+b); });
   fresh=ordered.slice(0,2);
  }
  var recentFruit=recent.slice(-5).map(function (key) { return key.split('/')[1]; });
  var varied=fresh.filter(function (id) { return recentFruit.indexOf(id)===-1; });
  var pool=varied.length ? varied : fresh;
  return Catalog.question(kind,pool[Math.floor(run.random()*pool.length)]);
 }

 function addLesson(run,at,question,exclude) {
  var choice=fruits.filter(function (id) { return id!==question.answer && id!==exclude; });
  var other=choice[Math.floor(run.random()*choice.length)];
  var lesson={at:at,key:question.key,clue:question.clue,answer:question.answer,model:question.model,prompt:question.voice,
   started:false,picked:false,shownAt:null,correct:false};
  var side=run.random()<.5 ? -1 : 1;
  // Both offers use the same kind of landing, including apples, pears and oranges in quizzes.
  var answer=put(run,question.model,side*.54,at,side);
  var distractor=put(run,other,-side*.54,at,-side);
  answer.lesson=distractor.lesson=lesson;
  answer.falling=distractor.falling=false;
  answer.market=distractor.market=true;
  run.lessons.push(lesson);
 }

 function lessonAt(run) {
  return run.lessons.find(function (lesson) { return lesson.started && run.distance<lesson.at+15; });
 }

 function harvestPose(run,thing) {
  if (thing.pickedAt!==undefined) {
   var age=run.time-thing.pickedAt;
   if (age<picking.detach) return .33+.105*smooth(0,picking.detach,age);
   var rebound=age-picking.detach;
   if (rebound<.48) return .435*Math.exp(-rebound*7.8)*Math.cos(rebound*21);
   return 0;
  }
  var distance=thing.at-run.distance;
  if (distance>picking.approach || distance<-1.8 || (thing.air && run.lift<.38)) return 0;
  return .33*(1-smooth(1.4,picking.approach,distance))*(1-smooth(.14,.42,Math.abs(run.x-thing.x)));
 }

 function landHarvests(run) {
  while (run.harvests.length && run.time>=run.harvests[0].pickedAt+picking.duration) {
   var thing=run.harvests.shift();
   run.fruit++;
   run.recentFruit.push(thing.model);
   if (run.recentFruit.length>3) run.recentFruit.shift();
   if (run.course && !run.course.departed) {
    var course=run.course;
    course.basket[thing.type]=(course.basket[thing.type] || 0)+1;
    course.gifts.push(thing.model);
    Fair.collect(course,thing.model);
   }
   var surf=V.reward(run,thing);
   if (surf) harvestTrail(run);
   run.events.push({type:'fruit',thing:thing,x:thing.x,chain:run.chain});
   if (thing.lesson && thing.lesson.shownAt===null) {
    var lesson=thing.lesson;
    lesson.correct=thing.type===lesson.answer;
    lesson.shownAt=run.time;
    run.events.push({type:'match',lesson:lesson});
   }
  }
 }

 function lateral(run, thing) {
  var shape = obstacles[thing.type];
  return shape ? thing.x + Math.sin(run.time * 1.12 + thing.at) * shape.drift : thing.x;
 }

 function addWave(run) {
  var rand = run.random;
  var at = run.next;
  var first = Math.floor(rand() * lanes.length);
  var open = (first + (rand() < .5 ? 1 : 2)) % lanes.length;
  var level = Math.min(3, Math.floor(at / 142));
  var kinds = ['rock', 'log', 'crate'];
  var fruit = fruits[Math.floor(rand() * fruits.length)];
  var side = lanes[open] === 0 ? (rand() < .5 ? -1 : 1) : Math.sign(lanes[open]);
  var variant = run.wave++ % 5;
  if (lanes[open]===0 && level>=2 && variant>=3) fruit=treeFruits[Math.floor(rand()*treeFruits.length)];
  if (variant===0 && run.course && run.course.departed) {
   var x = side*.56;
   var lip = at+12;
   run.rapids.push({x:x,at:lip});
   var highFruit=treeFruits[Math.floor(rand()*treeFruits.length)];
   put(run,fruit,x,at,side);
   put(run,highFruit,x,lip+5.9,side,true);
   run.next += 31+rand()*5;
   return;
  }
  if (variant !== 0) {
   put(run, kinds[Math.floor(rand() * (level ? 3 : 2))], lanes[first], at);
  }
  if (level >= 2 && variant >= 3) {
   put(run, kinds[Math.floor(rand() * kinds.length)], lanes[3 - first - open], at + 1.9);
  }
  var fruitLane=Catalog.whole.indexOf(fruit)!==-1 ? side*.57 : lanes[open];
  // Shore stations never occupy the center lane or share a lane with an obstacle.
  if (fruitLane!==lanes[open] && first===lanes.indexOf(side*.60)) fruitLane=-fruitLane;
  var bank=Math.sign(fruitLane) || side;
  put(run, fruit, fruitLane, at + (variant === 0 ? 0 : 2), bank);
  if (variant === 0 || (level > 0 && variant === 2)) {
   put(run, treeFruits[Math.floor(rand() * treeFruits.length)], fruitLane*.94, at+5.1,bank);
  }
  run.next += 16 + level * 1.7 + rand() * 4.5;
 }

 function flight(run,rapid,before,dt) {
  if (!run.airborne && run.course && before%V.lap<229 && run.distance%V.lap>=229) {
   run.airborne={time:0,speed:.42,lip:V.descent(before)};
   run.events.push({type:'jump'});
  }
  if (run.airborne) {
   var jump = run.airborne;
   jump.time += dt;
   var height=jump.lip===undefined ? jumpRamp.height : V.descent(run.distance)-jump.lip;
   run.lift=height+jump.speed*jump.time-4.8*jump.time*jump.time;
   run.pitch = clamp((jump.speed-9.6*jump.time)*.115,-.29,.26);
   if (run.lift<=0) {
    run.lift = run.pitch = 0;
    run.airborne = null;
    run.events.push({type:'land'});
   }
   return;
  }
  var toe = rapid ? rapid.at-jumpRamp.length : 0;
  if (rapid && before<toe && run.distance>=toe && Math.abs(run.x-rapid.x)<jumpRamp.halfLane) {
   run.ramp = rapid;
  }
  if (run.ramp && Math.abs(run.x-run.ramp.x)<jumpRamp.halfLane+.06) {
   var progress = clamp((run.distance-toe)/jumpRamp.length,0,1);
   run.lift = jumpRamp.height*progress;
   run.pitch = .16*smooth(0,.39,progress);
   if (run.distance>=rapid.at) {
    run.ramp = null;
    run.airborne = {time:0,speed:clamp(run.speed*.23,1.95,3.70)};
    run.events.push({type:'jump'});
   }
  } else {
   run.ramp = null;
   run.lift = Math.max(0,run.lift-dt*2.6);
   run.pitch = Math.max(0,run.pitch-dt*1.4);
  }
 }

 function step(run, dt, steering) {
  if (run.ended) return;
  dt = clamp(dt, 0, .05);
  run.time += dt;
  run.stun = Math.max(0, run.stun - dt);
  run.immunity = Math.max(0, run.immunity - dt);
  run.unharmed += dt;
  var aim = clamp(steering, -1, 1);
  if (run.upcoming && run.distance>=run.upcoming.base) {
   run.course=run.upcoming;
   run.upcoming=null;
   run.events.push({type:'order'});
  }
  var course = run.course && !run.course.departed ? run.course : null;
  var speedFactor=V.steer(run,aim,dt);
  while (run.rapids.length && run.distance>run.rapids[0].at+23) run.rapids.shift();
  var rapid = run.rapids[0];
  var surge = rapid ? smooth(rapid.at-jumpRamp.lead,rapid.at-19,run.distance) *
   (1-smooth(rapid.at+4,rapid.at+14,run.distance))*(1-smooth(.11,.28,Math.abs(run.x-rapid.x))) : 0;
  var extra=Math.max(.63*run.flow,.65*smooth(0,.55,run.kick),smooth(0,.7,run.surf));
  // Give speech and choice targets their full approach window.
  if (run.lessons.some(function (q) { return q.at-run.distance<33 && q.at-run.distance>-5; })) extra=0;
  run.boost+=(Math.max(extra,surge)-run.boost)*Math.min(1,dt*4);
  if (rapid && !rapid.announced && surge>.31) {
   rapid.announced = true;
   run.events.push({type:'rapids'});
  }
  var cruise = 7.3+Math.min(2.40,run.distance*.010);
  var endless = 7.8+Math.min(7.8,run.distance*.017);
  var blend = run.course ? smooth(orchard.finish,orchard.finish+42,run.distance) : 1;
  var cruising = (cruise+(endless-cruise)*blend)*speedFactor*(1+run.boost*.54);
  var nextSpeed = Math.min(21,cruising) * (run.stun > 0 ? .56 : 1);
  run.speed += (nextSpeed - run.speed) * Math.min(1, dt * 4);
  var before = run.distance;
  run.distance += run.speed * dt;
  if (run.course) Fair.step(run);
  flight(run,rapid,before,dt);
  landHarvests(run);

  run.lessons.forEach(function (lesson) {
   if (!lesson.started && run.distance>=lesson.at-31) {
    lesson.started=true;
    run.events.push({type:'lesson',lesson:lesson});
   }
  });

  while (run.next<run.distance+reach+7) {
   if (run.course) nextReach(run);
   else addWave(run);
  }
  if (run.chain && run.time-run.lastCatch>6.5) run.chain=0;
  if (run.distance%V.lap<100) run.secret=false;

  run.things.forEach(function (thing) {
   if (thing.spent || run.ended) return;
   var x = lateral(run, thing);
   var gap = Math.abs(run.x - x);
   if (thing.bonus && !run.surf) { thing.spent=true; return; }
   if (thing.bank || thing.loose) {
    if (thing.falling && thing.fellAt===undefined && thing.at-run.distance<run.speed*(thing.loose==='shower'?.94:.74)) thing.fellAt=run.time;
    if (thing.expires && thing.expires<=run.time) { thing.spent=true; return; }
    if (thing.loose==='secret' && run.x<.62) return;
    if (thing.at>=before-1.85 && thing.at<=run.distance+1.6 && gap<(thing.bonus ? .34 : picking.reach) &&
      (!thing.air || run.lift>.38) && (!thing.lesson || !thing.lesson.picked)) {
     thing.spent = true;
     thing.pickedAt=run.time;
     thing.epoch=run.comboEpoch;
     if (thing.loose==='secret' && !run.secret) {
      run.secret=true;
      V.kick(run,1.48,'secret');
     }
     if (thing.lesson) thing.lesson.picked=true;
     run.harvests.push(thing);
     run.events.push({type:'pluck',thing:thing,x:x});
    }
    return;
   }
   var hazard = obstacles[thing.type];
   V.skim(run,thing,gap,hazard.radius);
   if (thing.at > run.distance+1.6 || thing.at < before-1.1) return;
   if (run.immunity > 0 || gap >= hazard.radius || run.lift>hazard.height) return;
   thing.spent = true;
   var health = Math.max(0, run.health - 1);
   // Keep a nearly empty heart legible after a hit.
   run.health = health > .015 ? health : 0;
   run.hitSide = run.x <= x ? -1 : 1;
   run.unharmed = 0;
   V.breakChain(run);
   run.kick=run.surf=run.slip=0;
   run.stun = .94;
   run.immunity = 1.55;
   run.ended = run.health <= 0;
   run.events.push({ type: 'hit', thing: thing, x: x });
  });

  if (!run.ended && run.unharmed > safeTime && run.health < maxHealth) {
   var previous = run.health;
   run.health = Math.min(maxHealth, previous + dt * .29);
   if (Math.floor(previous) < Math.floor(run.health)) run.events.push({ type: 'heal' });
  }
  if (course && !run.ended && run.distance>=course.base+orchard.finish) {
   course.departed = true;
   if (run.x>=.14) {
    course.bonus=course.slots.every(Boolean);
    course.delivered = true;
    course.deliveredAt = run.time;
    course.handoffX = run.x;
    run.recentFruit.length=0;
    run.events.push({type:'dock',bonus:course.bonus});
   }
  }
  while (run.things.length && run.things[0].at < run.distance - 13) run.things.shift();
 }

 return {create:create,createOrchard:createOrchard,orchard:orchard,jumpRamp:jumpRamp,
  falling:falling,picking:picking,harvestPose:harvestPose,lessonAt:lessonAt,step:step,lateral:lateral,reach:reach,maxHealth:maxHealth};
}));
