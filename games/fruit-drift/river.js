(function (root, factory) {
 'use strict';
 if (typeof module === 'object' && module.exports) module.exports = factory(require('./fruit-catalog.js'));
 else root.FruitDriftRiver = factory(root.FruitDriftCatalog);
}(typeof window === 'undefined' ? this : window, function (Catalog) {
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
  run.course = {lane:0,basket:{apple:0,pear:0,orange:0},gifts:[],delivered:false,bonus:false,departed:false};
  [
   ['apple',-.40,22,-1],['apple',.40,46,1],
   ['rock',0,143],['pear',-.62,152,-1],['orange',.58,155,1],
   ['log',.20,178],['orange',.58,191,1,true],['pear',-.61,195,-1],
   ['pear',-.61,219,-1],['orange',.58,222,1],
   ['apple',.43,289,1]
  ].forEach(function (thing) { put(run,thing[0],thing[1],thing[2],thing[3],thing[4]); });
  var modes=lessonKinds(progress);
  var recent=progress && progress.recent || [];
  var first=chooseQuestion(run,modes[0],recent);
  var second=chooseQuestion(run,modes[1],recent.concat(first.key),first.answer);
  addLesson(run,91,first,second.answer);
  addLesson(run,265,second,first.answer);
  run.things.sort(function (a,b) { return a.at-b.at; });
  run.rapids.push({x:.58,at:185});
  return run;
 }

 function smooth(lo,hi,value) {
  var t = clamp((value-lo)/(hi-lo),0,1);
  return t*t*(3-2*t);
 }

 function put(run, type, x, at, bank,air) {
  var thing = {type:Catalog.base(type),model:type,x:x,at:at,bank:bank || 0,air:Boolean(air),spent:false,
   market:Boolean(bank && Catalog.whole.indexOf(type)!==-1)};
  run.things.push(thing);
  return thing;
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
   }
   run.events.push({type:'fruit',thing:thing,x:thing.x});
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
  if (run.airborne) {
   var jump = run.airborne;
   jump.time += dt;
   run.lift = jumpRamp.height+jump.speed*jump.time-4.8*jump.time*jump.time;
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
  var course = run.course && !run.course.departed ? run.course : null;
  var current = 0;
  var speedFactor = 1;
  if (course) {
   if (!course.lane && run.distance>=orchard.flowStart+5 &&
     (Math.abs(run.x)>=.29 || run.distance>=orchard.settle)) {
    course.lane = run.x>.05 ? 1 : -1;
    run.events.push({type:'route',lane:course.lane});
   }
   if (course.lane) {
    var split = smooth(orchard.flowStart+8,orchard.settle+3,run.distance) *
     (1-smooth(orchard.join-14,orchard.join+8,run.distance));
    var side = Math.abs(run.x)>.24 ? Math.sign(run.x) : course.lane;
    var driftTarget = Math.abs(run.x)>.37 ? .58 : .34;
    current = clamp((side*driftTarget-run.x)*1.13,-.27,.27)*split;
    speedFactor = 1+split*(-.18+.34*smooth(-.51,.51,run.x));
   }
   var mooringFlow = smooth(orchard.dockStart,orchard.dockStart+12,run.distance);
   current += clamp((.68-run.x)*1.07,-.22,.28)*mooringFlow*(1-Math.abs(aim));
  }
  var desired = run.stun > 0 ? aim * .17 + run.hitSide * .27 : aim * 1.04+current;
  run.velocity += (desired - run.velocity) * Math.min(1, dt * 7.8);
  run.x = clamp(run.x + run.velocity * dt, -.87, .87);

  while (run.rapids.length && run.distance>run.rapids[0].at+23) run.rapids.shift();
  var rapid = run.rapids[0];
  var surge = rapid ? smooth(rapid.at-jumpRamp.lead,rapid.at-19,run.distance) *
   (1-smooth(rapid.at+4,rapid.at+14,run.distance))*(1-smooth(.11,.28,Math.abs(run.x-rapid.x))) : 0;
  run.boost += (surge-run.boost)*Math.min(1,dt*4);
  if (rapid && !rapid.announced && run.boost>.31) {
   rapid.announced = true;
   run.events.push({type:'rapids'});
  }
  var cruise = 7.3+Math.min(2.40,run.distance*.010);
  var endless = 7.8+Math.min(7.8,run.distance*.017);
  var blend = run.course ? smooth(orchard.finish,orchard.finish+42,run.distance) : 1;
  var cruising = (cruise+(endless-cruise)*blend)*speedFactor*(1+run.boost*.54);
  var nextSpeed = cruising * (run.stun > 0 ? .56 : 1);
  run.speed += (nextSpeed - run.speed) * Math.min(1, dt * 4);
  var before = run.distance;
  run.distance += run.speed * dt;
  flight(run,rapid,before,dt);
  landHarvests(run);

  run.lessons.forEach(function (lesson) {
   if (!lesson.started && run.distance>=lesson.at-31) {
    lesson.started=true;
    run.events.push({type:'lesson',lesson:lesson});
   }
  });

  while (!course && run.next < run.distance + reach + 7) addWave(run);

  run.things.forEach(function (thing) {
   if (thing.spent || run.ended) return;
   var x = lateral(run, thing);
   var gap = Math.abs(run.x - x);
   if (thing.bank) {
    if (thing.at>=before-1.85 && thing.at<=run.distance+1.6 && gap<picking.reach &&
      (!thing.air || run.lift>.38) && (!thing.lesson || !thing.lesson.picked)) {
     thing.spent = true;
     thing.pickedAt=run.time;
     if (thing.lesson) thing.lesson.picked=true;
     run.harvests.push(thing);
     run.events.push({type:'pluck',thing:thing,x:x});
    }
    return;
   }
   if (thing.at > run.distance+1.6 || thing.at < before-1.1) return;
   var hazard = obstacles[thing.type];
   if (run.immunity > 0 || gap >= hazard.radius || run.lift>hazard.height) return;
   thing.spent = true;
   var health = Math.max(0, run.health - 1);
   // Keep a nearly empty heart legible after a hit.
   run.health = health > .015 ? health : 0;
   run.hitSide = run.x <= x ? -1 : 1;
   run.unharmed = 0;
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
  if (course && !run.ended && run.distance>=orchard.finish) {
   course.departed = true;
   if (run.x>=.14) {
    var requested = course.lane<0 ? 'pear' : 'orange';
    course.bonus = course.basket.apple>0 && course.basket[requested]>=2;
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
  picking:picking,harvestPose:harvestPose,lessonAt:lessonAt,step:step,lateral:lateral,reach:reach,maxHealth:maxHealth};
}));
