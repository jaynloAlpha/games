(function () {
 'use strict';
 var $ = function (id) { return document.getElementById(id); };
 var River = window.FruitDriftRiver, V=window.FruitDriftVoyage;
 var Catalog = window.FruitDriftCatalog;
 var Sound = window.FruitDriftSound;
 var game = $('game');
 var canvas = $('river');
 var ctx = canvas.getContext('2d', { alpha: false });
 var W = 1536;
 var H = 1024;
 var boatY = 812;
 var riverHalf = 620;
 var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 var pictures = {};
 var world3d = null;
 var run = River.createOrchard();
 var phase = 'loading';
 var best = read('best', 0);
 var audible = read('sound', true);
 var gentle = read('gentle', true);
 var target = null;
 var gesture = null;
 var keyLeft = false;
 var keyRight = false;
 var tickTime = 0;
 var oarPhase = 0;
 var oarSound = 0;
 var wakeBeat = 0;
 var waterTime = 0;
 var lastIntroFrame = 0;
 var hitTime = 0;
 var healTime = 0;
 var landTime = 0;
 var basketTime = 0;
 var cue = null;
 var animations = [];
 var heartFills = [];
 var displayed = {};
 var fruitNames = Catalog.names;
 var Fair=window.FruitDriftFair;
 var farm=Fair.restore(read('farm-v1',{}));
 var garden=window.FruitDriftGarden.create(pictures,farm,function () { save('farm-v1',farm); });
 var returnTo;
 var guide=read('fruit-guide',{}) || {};
 if (!Array.isArray(guide.recent)) guide.recent=[];
 guide.answered=Number.isFinite(guide.answered)?Math.max(0,Math.floor(guide.answered)):0;
 guide.passes=Number.isFinite(guide.passes)?Math.max(0,Math.floor(guide.passes)):0;
 var scales = { ice:[236,78,14], rock: [203, 143, 17], log: [342, 115, 17], crate: [184, 167, 16] };

 function read(key, fallback) {
  try {
   var value = JSON.parse(localStorage.getItem('fruit-drift:' + key));
   return typeof value === typeof fallback ? value : fallback;
  } catch (ignore) { return fallback; }
 }

 function save(key, value) {
  try { localStorage.setItem('fruit-drift:' + key, JSON.stringify(value)); } catch (ignore) {}
 }

 function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
 }

 function size() {
  var ratio = W / H;
  var width = Math.min(window.innerWidth, window.innerHeight * ratio);
  var height = width / ratio;
  game.style.width = width + 'px';
  game.style.height = height + 'px';
  var pixelWidth = Math.min(W, Math.round(width * Math.min(1.5, window.devicePixelRatio || 1)));
  canvas.width = Math.max(1, pixelWidth);
  canvas.height = Math.max(1, Math.round(pixelWidth / ratio));
  if (world3d) world3d.resize(canvas.width, canvas.height);
  if (phase !== 'loading') render();
 }

 function setupHearts() {
  for (var i = 0; i < River.maxHealth; i++) {
   var heart = document.createElement('span');
   heart.className = 'heart';
   var shadow = document.createElement('img');
   shadow.className = 'empty-heart';
   shadow.alt = '';
   shadow.src = 'art/heart.png';
   heart.appendChild(shadow);
   var fill = shadow.cloneNode();
   fill.className = 'fill';
   heart.appendChild(fill);
   heartFills.push(fill);
   $('health').appendChild(heart);
  }
 }

 function updateHud() {
  var meters = Math.floor(run.distance);
  var hearts = Math.round(run.health * 100);
  if (hearts !== displayed.hearts) {
   displayed.hearts = hearts;
   $('health').setAttribute('aria-valuenow', hearts / 100);
   heartFills.forEach(function (img, index) {
    var empty = (100 - clamp(hearts - index * 100, 0, 100)) + '%';
    img.style.clipPath = 'inset(' + empty + ' 0 0 0)';
    img.style.webkitClipPath = img.style.clipPath;
   });
  }
  if (meters !== displayed.meters) {
   displayed.meters = meters;
   $('distance').textContent = meters;
  }
  if (run.fruit !== displayed.fruit) {
   displayed.fruit = run.fruit;
   $('fruit').textContent = run.fruit;
  }
  $('health').classList.toggle('heal', healTime > 0 || run.unharmed > 4 && run.health < River.maxHealth);
  var hint = cue && run.time<cue.until ? cue.text : run.distance<20 && !run.fruit ? '向两侧划船，靠近树枝摘果' : '';
  if (hint!==displayed.hint) {
   displayed.hint=hint;
   $('hint').textContent=hint;
  }
  $('hint').hidden = phase !== 'playing' || !hint;
  updateOrder();
 }

 function updateOrder() {
  garden.ticket(run,Boolean(River.lessonAt(run)));
 }

 function status(message) {
  $('status').textContent = message;
 }

 function state(name) {
  phase = name;
  game.dataset.phase = name;
  $('start-screen').hidden = name !== 'intro' && name !== 'loading';
  $('pause-screen').hidden = name !== 'paused';
  $('end-screen').hidden = name !== 'ended';
  $('hud').hidden = name !== 'playing';
  $('controls').hidden = name !== 'playing';
  $('hint').hidden = name !== 'playing';
  $('garden').hidden=name!=='garden';
  $('garden-open').hidden=name!=='intro' && name!=='paused' && name!=='ended';
  $('garden-open').classList.toggle('ready',farm.plots.some(function (p) {return p.water || p.stage===4;}));
  Sound.activity((name==='playing' || name==='garden') && !document.hidden,name==='garden');
 }

 function start() {
  Sound.unlock();
  run = River.createOrchard(Math.random,Object.assign({},guide,{orderIndex:farm.next++}));
  save('farm-v1',farm);
  resetInput();
  animations = [];
  oarPhase = 0;
  oarSound = 0;
  wakeBeat = 0;
  hitTime = 0;
  healTime = 0;
  landTime = 0;
  basketTime = 0;
  cue = null;
  displayed = {};
  state('playing');
  updateHud();
 }

 function pause() {
  if (phase !== 'playing') return;
  resetInput();
  state('paused');
  $('resume').focus();
 }

 function resume() {
  if (phase !== 'paused') return;
  Sound.unlock();
  state('playing');
 }

 function end() {
  if (run.fruit > best) {
   best = run.fruit;
   save('best', best);
  }
  $('result').textContent = '摘了 '+run.fruit+' 个果子 · 漂了 '+Math.floor(run.distance)+' 米'+(run.bestChain>=3?' · 最长 '+run.bestChain+' 连摘':'');
  resetInput();
  state('ended');
  $('again').focus();
 }

 function steering() {
  if (keyLeft || keyRight) return Number(keyRight) - Number(keyLeft);
  if (target === null) return 0;
  if (!gesture && Math.abs(target - run.x) < .025) {
   target = null;
   return 0;
  }
  return clamp((target - run.x) * 4.6, -1, 1);
 }

 function resetInput() {
  gesture = null;
  keyLeft = keyRight = false;
  target = null;
 }

 function queueFruit(event) {
  animations.push({
   thing:event.thing, time:0
  });
 }

 function celebrate(text) {
  cue = {text:text,until:run.time+1.38};
  status(text);
 }

 function advance(dt) {
  River.step(run, dt, steering());
  hitTime = Math.max(0, hitTime - dt);
  healTime = Math.max(0, healTime - dt);
  landTime = Math.max(0,landTime-dt);
  basketTime = Math.max(0,basketTime-dt);
  run.events.forEach(function (event) {
   if (event.type!=='match' || event.lesson.correct) {
    Sound.play(event.type==='dock' && event.bonus ? 'full-basket' : event.type,event.thing && event.thing.type,event.chain);
   }
   if (event.type==='pluck') {
    queueFruit(event);
   } else if (event.type === 'fruit') {
    basketTime=.29;
    if (event.thing.air) celebrate('空中摘果！');
    else if (!event.thing.bonus && event.chain===3) celebrate('三连摘！');
    else status('摘到了'+fruitNames[event.thing.type]);
   } else if (event.type==='lesson') {
    Sound.say(event.lesson.prompt);
    guide.recent.push(event.lesson.key);
    guide.recent=guide.recent.slice(-80);
    if (event.lesson===run.lessons[1]) guide.passes++;
    save('fruit-guide',guide);
    status('看看小动物手里的水果');
   } else if (event.type==='match') {
    Sound.say(event.lesson.answer);
    status((event.lesson.correct?'认对了，是':'小动物找的是')+fruitNames[event.lesson.answer]);
    guide.answered++;
    save('fruit-guide',guide);
   } else if (event.type === 'hit') {
    hitTime = .72;
    status('撞到了。体力剩 ' + Math.ceil(run.health));
   } else if (event.type === 'heal') {
    healTime = .8;
    status('恢复了一颗心');
   } else if (event.type==='surf') {
    celebrate('丰收冲浪！');
   } else if (event.type==='secret') {
    celebrate('发现水帘小路！');
   } else if (event.type==='skim') {
    celebrate('擦边冲刺！');
   } else if (event.type==='streak') {
    celebrate('连摘加速！');
   } else if (event.type==='route') {
    status(event.lane<0 ? '慢水道，摘两颗梨' : '快水道，摘两颗橙子');
   } else if (event.type==='order') {
    farm.next=run.course.index+1;
    save('farm-v1',farm);
   } else if (event.type==='overtake' && !reduced) {
    celebrate('追上小水獭啦！');
   } else if (event.type==='dock') {
    Fair.deliver(farm,run.course);
    save('farm-v1',farm);
    if (run.course.reward && !event.bonus) celebrate('水果送到啦');
   } else if (event.type==='rapids') {
    celebrate('顺流加速！');
   } else if (event.type==='jump') {
    celebrate('飞起来啦！');
   } else if (event.type==='land') {
    landTime=.64;
   }
  });
  run.events.length = 0;
  animations.forEach(function (part) { part.time=run.time-part.thing.pickedAt; });
  animations = animations.filter(function (part) { return part.time < River.picking.duration; });
  updateHud();
 }

 function projection(x, z) {
  var scale = 1 / (1 + Math.max(-9, z) * .074);
  return {
   x: W / 2 + x * riverHalf * scale + (V.center(run.distance+z)-V.center(run.distance))*26*scale,
   y: 367 + (boatY - 367) * scale,
   scale: scale
  };
 }

 function sprite(name, x, y, width, height, angle, mirror) {
  var art = pictures[name];
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(art, -width / 2, -height / 2, width, height);
  ctx.restore();
 }

 function riverside() {
  var chapter = run.distance % V.lap;
  var gorge = clamp((chapter - 218) / 28, 0, 1) * clamp((500 - chapter) / 28, 0, 1);
  ctx.drawImage(pictures.river, 0, 0, W, H);
  if (gorge > 0) {
   ctx.save();
   ctx.globalAlpha = gorge;
   ctx.drawImage(pictures.gorge, 0, 0, W, H);
   ctx.restore();
  }
 }

 function movingWater() {
  var range = River.reach + 8;
  var traveled = run.distance - waterTime * 2.1;
  for (var i = 0; i < 19; i++) {
   var z = ((range + (i * 4.57 - traveled) % range) % range) - 7;
   var visible = clamp((River.reach - z) / 15, 0, 1);
   var lane = Math.sin((i + 1) * 41.73) * .96;
   var p = projection(lane, z);
   if (p.y > H + 20) continue;
   var s = p.scale;
   ctx.save();
   ctx.globalAlpha = visible * (.23 + (i % 3) * .041);
   sprite('foam', p.x, p.y, (65 + i % 3 * 23) * s, 21 * s, lane * .19);
   ctx.restore();
  }
  for (var j = 0; j < 7; j++) {
   var depth = ((range + (j * 10.8 - (run.distance + 19)) % range) % range) - 6;
   var side = j % 2 ? -1 : 1;
   var leaf = projection(side * (1.07 + (j % 3) * .048), depth);
   if (leaf.y > H + 36) continue;
   ctx.save();
   ctx.globalAlpha = clamp((River.reach - depth) / 12, 0, 1);
   sprite('reeds', leaf.x, leaf.y - leaf.scale * 24, leaf.scale * 120, leaf.scale * 81,
    reduced ? 0 : Math.sin(wakeBeat * 1.5 + j) * .048, side < 0);
   ctx.restore();
  }
 }

 function orchardScene() {
  if (!run.course) return;
  var layout = River.orchard;
  var loop=Math.floor(run.distance/V.lap)*V.lap;
  if (run.distance-loop<layout.join+14) {
   var markerDepth = loop+layout.marker-run.distance;
   if (markerDepth>-4 && markerDepth<55) [-1,1].forEach(function (side) {
    var p = projection(side*.78,markerDepth);
    var size = p.scale;
    var type = side<0 ? 'pear' : 'orange';
    sprite('crate',p.x,p.y-30*size,116*size,87*size,0);
    sprite(type,p.x,p.y-61*size,53*size,61*size,0);
   });
   for (var i=0;i<9;i++) {
    var swift = i%3!==0;
    var base = loop+layout.flowStart+i*14;
    var displacement = (waterTime*(swift?5.3:1.9)+i*2)%12;
    var depth = base+displacement-run.distance;
    if (depth<0 || depth>46) continue;
    var lane = projection(swift ? .58 : -.54,depth);
    ctx.save();
    ctx.globalAlpha = (swift ? .53 : .23)*clamp((46-depth)/11,0,1);
    sprite('foam',lane.x,lane.y,35*lane.scale,112*lane.scale,swift ? .19 : -.12);
    ctx.restore();
   }
  }
  drawCourse(loop);
  var dockDepth = loop+layout.finish-run.distance;
  if (dockDepth<-9 || dockDepth>58) return;
  var dock = projection(1.14,dockDepth);
  var art = pictures['orchard-dock'];
  var width = 536*dock.scale;
  var height = width*art.height/art.width;
  sprite('orchard-dock',dock.x,dock.y-height*.36,width,height,0);
  if (!run.course.delivered) return;
  var ship = projection(run.course.handoffX,dockDepth);
  var age = run.time-run.course.deliveredAt;
  run.course.gifts.slice(-8).forEach(function (type,count) {
    var t = clamp((age-count*.071)/.71,0,1);
    var bowlX = dock.x+(-.015+(count%3-1)*.031)*width;
    var bowlY = dock.y-height*(.576+Math.floor(count/3)*.03);
    sprite(Catalog.image(type),ship.x+(bowlX-ship.x)*t,ship.y-77+(bowlY-ship.y+77)*t-
     (reduced?0:Math.sin(t*Math.PI)*81),34*dock.scale,36*dock.scale,t*.57);
  });
 }

 function drawLesson() {
  var lesson=River.lessonAt(run);
  if (!lesson) return;
  var depth=lesson.at+13-run.distance;
  var host=projection(1.16,depth);
  var size=host.scale;
  var age=run.time-lesson.shownAt;
  var wave=lesson.correct && !reduced && age<1.4 ? Math.sin(age*12)*Math.sin(age/1.4) : 0;
  sprite('crate',host.x,host.y-25*size,123*size,90*size,0);
  sprite('lesson-raccoon',host.x,host.y-(152+Math.abs(wave)*7)*size,190*size,202*size,wave*.14);
  var badgeX=Math.min(W-115,host.x-82*size);
  var badgeY=host.y-288*size;
  var radius=42+61*size;
  ctx.save();
  ctx.fillStyle=lesson.correct?'#73914c':'#987448';
  ctx.beginPath();
  ctx.arc(badgeX,badgeY,radius+4,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='#ffebba';
  ctx.beginPath();
  ctx.arc(badgeX,badgeY,radius,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
  var image=lesson.shownAt===null ? lesson.clue : Catalog.image(lesson.model);
  var art=pictures[image];
  var scale=radius*1.53/Math.max(art.height,art.width);
  sprite(image,badgeX,badgeY,art.width*scale,art.height*scale,0);
 }

 function drawCourse(loop) {
  var local=run.distance-loop, t=reduced?0:waterTime;
  for (var at=161;at>=126;at-=2) {
   var gap=at-local;
   if (gap>55 || gap< -4) continue;
   var p=projection(0,gap), width=(40+195*V.island(at))*p.scale;
   sprite('rock',p.x,p.y-13*p.scale,width,width*.46,.09*Math.sin(at));
   sprite('reeds',p.x,p.y-width*.22,width*.75,width*.48);
  }
  for (var j=0;j<28;j++) {
   var way=local+54-2*j;
   var night=way>411 && way<482;
   if (!night && (way<28 || way>54)) continue;
   var line=projection(night?V.firefly(way):.46,way-local);
   ctx.save();
   ctx.globalAlpha=.62+.18*Math.sin(way+t*3);
   sprite(night?'gold-fern':'foam',line.x,line.y,58*line.scale,(night?38:110)*line.scale);
   ctx.restore();
  }
  if (local>162 && local<214) {
   var spray=projection(.61,207-local);
   ctx.save();
   ctx.globalAlpha=.77;
   for (var drop=0;drop<9;drop++) {
    var f=(drop/9+t*1.33)%1;
    sprite('foam',spray.x+(1-f)*298*spray.scale,spray.y-(1-f*f)*265*spray.scale,
     155*spray.scale,74*spray.scale,-Math.atan(1.83*f));
   }
   ctx.restore();
  }
  if (local>173 && local<241) {
   for (var n=0;n<15;n++) {
    var lip=projection((n-7)*.15,231-local+Math.sin(n+4*t));
    sprite('foam',lip.x,lip.y,182*lip.scale,82*lip.scale);
   }
  }
  var vortex=local<100?64:493;
  if (Math.abs(local-vortex)<38) for (var i=0;i<12;i++) {
   var a=i*Math.PI/6+t*1.86;
   var eddy=projection(.31*Math.cos(a),vortex-local+1.65*Math.sin(a));
   sprite('foam',eddy.x,eddy.y,108*eddy.scale,51*eddy.scale,-a-1.1);
  }
 }

 function fruitPosition(thing, p) {
  if (thing.loose) return {x:p.x,y:p.y-(31+(thing.falling ? 43*(1-River.falling(run,thing)) : 0))*p.scale};
  if (thing.market) return {x:p.x+thing.bank*32*p.scale,y:p.y-57*p.scale};
  var swing = reduced || thing.spent ? 0 : Math.sin(wakeBeat * 2.2 + thing.at) * 7 * p.scale;
  return { x:p.x+swing, y:p.y-(thing.air?135:86)*p.scale+(thing.falling?River.falling(run,thing):River.harvestPose(run,thing))*62*p.scale };
 }

 function rapidScene() {
  run.rapids.forEach(function (rapid) {
   var depth=rapid.at-run.distance;
   if (depth<-9 || depth>56) return;
   for (var i=0;i<4;i++) {
    var z=depth-6-i*5+(waterTime*5.4+i)%5;
    var streak=projection(rapid.x+(i%2?-.05:.05),z);
    ctx.save();
    ctx.globalAlpha=.40*clamp((z+10)/8,0,1);
    sprite('foam',streak.x,streak.y,71*streak.scale,115*streak.scale,.035);
    ctx.restore();
   }
   var toe=projection(rapid.x,depth-River.jumpRamp.length);
   var lip=projection(rapid.x,depth);
   if (toe.y>H+180) return;
   var art=pictures['rapid-ramp'];
   // Align the painted toe and lip with the points where the boat climbs and leaves the wood.
   var toeX=art.width*.26, toeY=art.height*.92;
   var sourceX=art.width*.51, sourceY=art.height*-.83;
   var dx=lip.x-toe.x, dy=lip.y-toe.y-32*lip.scale;
   var length=Math.hypot(dx,dy)/Math.hypot(sourceX,sourceY);
   ctx.save();
   if (rapid.ice) ctx.filter='hue-rotate(155deg) brightness(1.28)';
   ctx.translate(toe.x,toe.y);
   ctx.rotate(Math.atan2(dy,dx));
   ctx.scale(length,360*toe.scale/art.width);
   ctx.rotate(-Math.atan2(sourceY,sourceX));
   ctx.drawImage(art,-toeX,-toeY);
   ctx.restore();
  });
 }

 function drawThing(thing, p) {
  var s = p.scale;
  if (thing.bank || thing.loose) {
   var fruit = fruitPosition(thing, p);
   if (thing.loose) {
    sprite('foam',p.x,p.y,101*s,23*s);
   } else if (thing.market) {
    var shoreX=W/2+thing.bank*riverHalf*1.37*s;
    var span=Math.abs(shoreX-p.x);
    sprite('market-pier',p.x+thing.bank*span*.51,p.y-8*s,span*1.16,span*.43,0,thing.bank<0);
   } else {
    var endY=p.y-171*s;
    var bankEdge=Math.min(W/2+90,(endY-367)*4.6+90*s);
    var endX=W/2+thing.bank*bankEdge;
    var tipX=fruit.x-thing.bank*23*s;
    var width=Math.abs(endX-tipX);
    var tipY=thing.falling?p.y-121*s:fruit.y-35*s;
    var tilt=Math.atan2(endY-tipY,width)*thing.bank;
    sprite('branch',(endX+tipX)/2,(endY+tipY)/2,width+16*s,Math.min(width*.51,168*s),tilt,thing.bank<0);
   }
   if (!thing.spent || run.time-thing.pickedAt<River.picking.detach) {
    var image=Catalog.image(thing.model);
    var art = pictures[image];
    var diameter = 98 * s;
    sprite(image, fruit.x, fruit.y, diameter * art.width / art.height,
     diameter, Math.sin(wakeBeat * 2.4 + thing.at) * .085);
   }
   return;
  }
  var shape = scales[thing.type];
  var bob = thing.type === 'rock' || reduced ? 0 : Math.sin(wakeBeat * 2.2 + thing.at) * 4 * s;
  var angle = thing.type === 'rock' || reduced ? 0 : Math.sin(wakeBeat * 1.8 + thing.at) * .045;
  sprite('foam', p.x, p.y - s * 2, shape[0] * 1.20 * s, 37 * s, angle);
  if (thing.type==='ice') ctx.filter='brightness(1.85) saturate(.52) hue-rotate(8deg)';
  sprite(thing.type==='ice'?'rock':thing.type, p.x, p.y - (shape[1] / 2 - shape[2]) * s + bob,
   shape[0] * s, shape[1] * s, angle);
 }

 function drawThings(behind) {
  for (var index = run.things.length - 1; index >= 0; index--) {
   var thing = run.things[index];
   var distance = thing.at - run.distance;
   if (distance > River.reach || distance < -8 || (distance >= -1) !== behind) continue;
   var p = projection(River.lateral(run, thing), distance);
   if (p.y > H + 150) continue;
   ctx.save();
   ctx.globalAlpha = clamp((River.reach - distance) / 14, 0, 1);
   drawThing(thing, p);
   ctx.restore();
  }
 }

 // The stern basket projects 54 px below the center of the 384 x 320 frame.
 var basketY=18;
 function hull() {
  var position = projection(run.x, 0);
  var stun = run.stun > 0 && !reduced ? Math.sin((.94-run.stun)*12) * run.stun * .17 : 0;
  var heading = run.velocity * .21 + stun + (reduced?0:run.drift*.10);
  var bob = reduced ? 0 : Math.sin(wakeBeat * 2) * 1.8;
  var boat = pictures['captain-row'];
  if (phase==='playing' && (run.lift<.34 || landTime)) {
   ctx.save();
   ctx.globalAlpha = .48+run.boost*.26+landTime*.22;
   if (run.chain>=5 || run.surf) ctx.filter='sepia(1) saturate(5) hue-rotate('+Math.floor((reduced?0:waterTime)*140%360)+'deg)';
   sprite('foam',position.x+4-run.velocity*23,position.y+60,
    230+run.speed*2+landTime*56,255+run.speed*3,heading*.38);
   ctx.restore();
  }
  ctx.save();
  ctx.translate(position.x,position.y+bob-run.lift*71);
  ctx.rotate(heading);
  ctx.scale(1,1-.13*run.pitch);
  var frame=Math.floor(oarPhase*6/Math.PI+.5)%12;
  ctx.drawImage(boat,frame%4*384,Math.floor(frame/4)*320,384,320,-163.2,-164,326.4,272);
  var bump=Math.sin(Math.PI*basketTime/.29);
  run.recentFruit.forEach(function (name,index) {
   var image=Catalog.image(name);
   var art=pictures[image];
   sprite(image,(index-1)*15,basketY+bump*6,23*art.width/art.height,23,(index-1)*.20);
  });
  if (run.stun > 0) {
   for (var i = 0; i < 3; i++) {
    var angle = wakeBeat * 6 + i * Math.PI * 2 / 3;
    ctx.globalAlpha = clamp(run.stun * 2, 0, 1);
    ctx.fillStyle = i % 2 ? '#fff4ba' : '#ffce62';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 52, -59 + Math.sin(angle) * 18, 6 - i, 0, Math.PI * 2);
    ctx.fill();
   }
  }
  ctx.restore();
 }

 function drawEffects() {
  var boat = projection(run.x, 0);
  animations.forEach(function (part) {
   if (part.time<River.picking.detach) return;
   var fruit=part.thing;
   var from=projection(fruit.x,fruit.at-run.distance);
   var startY=from.y-(fruit.loose||fruit.falling?31:fruit.market?57:(fruit.air?135:86)-27)*from.scale;
   var progress=(part.time-River.picking.detach)/(River.picking.duration-River.picking.detach);
   var ease=progress*(2-progress);
   var arc=Math.sin(progress*Math.PI);
   var fromX=from.x+(fruit.market?fruit.bank*32*from.scale:0);
   var x=fromX+(boat.x-fromX)*ease+fruit.bank*arc*44;
   var y=startY+(boat.y+basketY-run.lift*71-startY)*ease-arc*69;
   var w=98*from.scale*(1-ease)+23*ease;
   var image=Catalog.image(fruit.model);
   var art=pictures[image];
   sprite(image,x,y,w*art.width/art.height,w,progress*.95);
   if (!reduced && !fruit.market && !fruit.loose) for (var i=0;i<2;i++) {
    var side=i?1:-1;
    ctx.save();
    ctx.globalAlpha=1-progress;
    sprite('gold-fern',from.x+side*(21+progress*46),startY-14+progress*47,20,12,side*(.4+progress*1.6));
    ctx.restore();
   }
  });
  if (hitTime > 0) {
   ctx.save();
   ctx.globalAlpha = hitTime * .42;
   sprite('foam', boat.x, boat.y - 3, 395 - hitTime * 110, 160, run.hitSide * .31);
   ctx.restore();
  }
 }

 function render(frameDuration) {
  if (!world3d && !canvasReady) return;
  if (world3d) {
   world3d.render(run, {
    playing: phase === 'playing', intro: phase === 'intro',
    time: wakeBeat, waterTime: waterTime, oar: oarPhase, hit: hitTime, fruit: animations,
    land:landTime,basket:basketTime,reduced:reduced,frameDuration:frameDuration
   });
   return;
  }
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  riverside();
  movingWater();
  orchardScene();
  rapidScene();
  if (phase!=='intro' && !reduced) window.FruitDriftVisitors.canvas(run,ctx,pictures,projection,sprite);
  if (phase !== 'intro') drawThings(true);
  drawLesson();
  hull();
  if (phase !== 'intro') drawThings(false);
  drawEffects();
 }

 function frame(now) {
  var elapsed = tickTime ? (now-tickTime)/1000 : 0;
  var dt = Math.min(.080,elapsed);
  tickTime = now;
  if (phase==='playing' && gentle) dt *= V.pace(run.speed);
  if (!document.hidden && (phase==='playing' || phase==='intro')) waterTime += dt;
  if (phase === 'playing') {
   if (!run.ended) {
    var steps = Math.max(1, Math.ceil(dt / .030));
    for (var i = 0; i < steps && !run.ended; i++) advance(dt / steps);
   }
   else {
    run.stun = Math.max(0, run.stun - dt);
    hitTime = Math.max(0, hitTime - dt);
    if (hitTime <= 0) end();
   }
   wakeBeat += dt;
   if (phase==='playing') oarPhase += dt * (3.05 + run.speed * .17 + Math.abs(run.velocity) * 1.08);
   var stroke = Math.floor(oarPhase / Math.PI);
   if (stroke !== oarSound) {
    oarSound = stroke;
    if (!world3d && !run.ended && run.stun <= 0) Sound.play('paddle');
   }
   render(elapsed);
  } else if (phase==='intro' && !document.hidden && now-lastIntroFrame>=42) {
   lastIntroFrame = now;
   render();
  }
  window.requestAnimationFrame(frame);
 }

 function press(id, x) {
  if (phase !== 'playing' || gesture || run.ended) return false;
  gesture = { id: id, x: x, anchor: run.x };
  target = run.x;
  return true;
 }

 function move(id, x) {
  if (!gesture || gesture.id !== id) return;
  var width = canvas.getBoundingClientRect().width;
  target = clamp(gesture.anchor + (x - gesture.x) / (width * .405), -.87, .87);
 }

 function release(id) {
  if (gesture && gesture.id === id) gesture = null;
 }

 if (window.PointerEvent) {
  canvas.addEventListener('pointerdown', function (event) {
   if (event.button !== 0 || !press(event.pointerId, event.clientX)) return;
   event.preventDefault();
   canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', function (event) { move(event.pointerId, event.clientX); });
  canvas.addEventListener('pointerup', function (event) { release(event.pointerId); });
  canvas.addEventListener('pointercancel', function (event) { release(event.pointerId); });
  canvas.addEventListener('lostpointercapture', function (event) { release(event.pointerId); });
 } else {
  canvas.addEventListener('touchstart', function (event) {
   var touch = event.changedTouches[0];
   if (press(touch.identifier, touch.clientX)) event.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchmove', function (event) {
   if (!gesture) return;
   Array.prototype.forEach.call(event.changedTouches, function (touch) { move(touch.identifier, touch.clientX); });
   event.preventDefault();
  }, { passive: false });
  function endTouch(event) {
   Array.prototype.forEach.call(event.changedTouches, function (touch) { release(touch.identifier); });
  }
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);
  canvas.addEventListener('mousedown', function (event) { if (event.button === 0) press('mouse', event.clientX); });
  window.addEventListener('mousemove', function (event) { move('mouse', event.clientX); });
  window.addEventListener('mouseup', function () { release('mouse'); });
 }

 function sideButton(side) {
  if (phase !== 'playing' || run.ended) return;
  var from = target === null ? run.x : target;
  target = clamp(from + side * .53, -.87, .87);
 }

 $('left').addEventListener('click', function () { sideButton(-1); });
 $('right').addEventListener('click', function () { sideButton(1); });
 $('pause').addEventListener('click', pause);
 $('resume').addEventListener('click', resume);
 $('again').addEventListener('click', start);
 $('restart').addEventListener('click',start);
 $('gentle').addEventListener('click',function () {
  gentle=!gentle;
  save('gentle',gentle);
  $('gentle').setAttribute('aria-pressed',gentle);
 });
 $('sound').addEventListener('click', function () {
  audible = !audible;
  save('sound', audible);
  soundSetting();
 });
 function soundSetting() {
  Sound.enable(audible);
  $('sound').textContent = audible ? '声音开' : '声音关';
  $('sound').setAttribute('aria-pressed', audible);
 }
 $('garden-open').addEventListener('click',function () {
  Sound.unlock();
  returnTo=phase;
  state('garden');
  garden.show();
  $('garden-close').focus();
 });
 $('garden-close').addEventListener('click',function () {
  state(returnTo);
  $('garden-open').focus();
 });
 window.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') {
   if (phase === 'playing') pause();
   else if (phase === 'paused') resume();
   else if (phase === 'garden') $('garden-close').click();
   return;
  }
  if (phase !== 'playing') return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
   event.preventDefault();
   target = null;
   if (event.key === 'ArrowLeft') keyLeft = true;
   else keyRight = true;
  }
 });
 window.addEventListener('keyup', function (event) {
  if (event.key === 'ArrowLeft') keyLeft = false;
  if (event.key === 'ArrowRight') keyRight = false;
 });
 window.addEventListener('blur', resetInput);
 window.addEventListener('resize', size);
 document.addEventListener('visibilitychange', function () {
  if (document.hidden) pause();
  if (phase==='garden') Sound.activity(!document.hidden,true);
 });

 function load(id, format) {
  return new Promise(function (resolve, reject) {
   var art = new Image();
   pictures[id] = art;
   art.onload = function () { resolve(art); };
   art.onerror = reject;
   art.src = 'art/' + id + '.' + format + (id==='captain-row' ? '?v=3' : '');
  });
 }

 function loadAtlas(kind) {
  return load('orchard-'+kind,'png').then(function (atlas) {
   var cell=atlas.width/5;
   Catalog.atlases[kind].forEach(function (id,index) {
    var tile=document.createElement('canvas');
    tile.width=tile.height=cell;
    var x=index%5*cell,y=Math.floor(index/5)*cell;
    tile.getContext('2d').drawImage(atlas,x,y,cell,cell,0,0,cell,cell);
    pictures[id]=tile;
   });
   delete pictures['orchard-'+kind];
   return atlas;
  });
 }

 size();
 setupHearts();
 soundSetting();
 $('gentle').setAttribute('aria-pressed',gentle);
 if (best > 0) {
  $('record').textContent = '最多摘了 ' + best + ' 个';
  $('record').hidden = false;
 }
 var assets = ['apple','orange','garden-plants','garden-market','apple-red','apple-green','pear-green','pear-yellow','orange-cut']
  .map(function (id) { return load(id, 'png'); });
 assets.push(load('garden','jpg'),load('material-alder-paint','jpg'));
 assets=assets.concat(Object.keys(Catalog.atlases).map(loadAtlas));
 var fallbackAssets;
 var canvasReady=false;
 function loadCanvas() {
  if (!fallbackAssets) {
   var jobs=['captain-row','foam','pear','rock','log','crate','branch','reeds','orchard-dock','rapid-ramp',
    'woodland','visitor-otter','visitor-duck','visitor-minnow','lesson-raccoon','gold-fern','market-pier']
    .map(function (id) {return load(id,'png');});
   jobs.push(load('river','jpg'),load('gorge','jpg'));
   fallbackAssets=(window.ClayLoad || Promise).all(jobs,'正在下载二维场景').then(function () {canvasReady=true;});
  }
  return fallbackAssets;
 }
 function switchToCanvas() {
  world3d=null;
  if (phase==='loading') return;
  pause();
  $('river-3d').hidden=true;
  game.dataset.renderer='2d';
  loadCanvas().then(function () {
   render();
   if (window.ClayLoad) window.ClayLoad.ready();
  }).catch(function () {if (window.ClayLoad) window.ClayLoad.fail();});
 }
 (window.ClayLoad || Promise).all(assets,'正在下载水果和图鉴').then(function () {
  if (window.FruitDrift3D) {
   world3d=window.FruitDrift3D.create($('river-3d'),switchToCanvas,function () { Sound.play('paddle'); },pictures);
  }
  return world3d && world3d.ready;
 }).catch(function (error) {
  if (!world3d) throw error;
  console.warn('果果漂流记切换到二维模式',error);
  world3d=null;
 }).then(function () {
  if (!world3d) return loadCanvas();
 }).then(function () {
  game.dataset.renderer = world3d ? '3d' : '2d';
  if (world3d) {
   $('river-3d').hidden = false;
   world3d.resize(canvas.width, canvas.height);
  }
  state('intro');
  render();
  if (window.ClayLoad) window.ClayLoad.ready();
  $('start').disabled = false;
  $('start').addEventListener('click', start);
  window.requestAnimationFrame(frame);
 }).catch(function () {
  if (window.ClayLoad) window.ClayLoad.fail();
  $('start').textContent = '加载出错，点这里重试';
  $('start').disabled = false;
  $('start').addEventListener('click', function () { window.location.reload(); });
 });
}());
