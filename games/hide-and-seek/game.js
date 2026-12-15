(function () {
 'use strict';

 var $ = function (id) { return document.getElementById(id); };
 var stage = $('stage');
 var artworkWidth = 1536;
 var artworkHeight = 1024;
 var characters = [
  { id: 'fox', name: '小狐狸', center: .59, face: .62, tail: [0,258,129,151] },
  { id: 'rabbit', name: '小兔', center: .51, face: .66, tail: [24,294,72,89] },
  { id: 'bear', name: '小熊', center: .50, face: .56 },
  { id: 'raccoon', name: '小浣熊', center: .57, face: .54, tail: [0,189,116,181] },
  { id: 'panda', name: '大熊猫', center: .50, face: .52 },
  { id: 'deer', name: '小鹿', center: .51, face: .53, tail: [29,273,62,98] }
 ];
 var rooms = window.HideRooms;
 var levels = window.HideLevels.levels;
 var chapters = window.HideLevels.chapters;
 var settings = readSettings();
 var phase = 'meet';
 var paused = false;
 var ready = false;
 var roster = [];
 var hiders = [];
 var roundRooms = [];
 var roomIndex = 0;
 var decoys = [];
 var selected = null;
 var searchTimer = 0;
 var hintTimer = 0;
 var fxTimer = 0;
 var selectButtons = [];
 var images = {};
 var backgrounds = {};
 var backgroundLoads = {};
 var loadFailed = false;
 var audioContext;
 var activeVoice;
 var voiceFiles = {};
 var audioBuffers = {};
 var start = $('start');

 function readSettings() {
  try {
   var saved = JSON.parse(localStorage.getItem('storybook-hide-v2') || '{}') || {};
   var legacy = JSON.parse(localStorage.getItem('storybook-hide-v1') || '{}') || {};
   return {
    level: Number.isInteger(saved.level) && levels[saved.level] ? saved.level : 0,
    sound: saved.sound === undefined ? legacy.sound !== false : saved.sound !== false,
    completed: Array.isArray(saved.completed) ? saved.completed.filter(function (level) {
     return Number.isInteger(level) && !!levels[level];
    }) : []
   };
  } catch (ignore) {
   return { level: 0, sound: true, completed: [] };
  }
 }

 function saveSettings() {
  try { localStorage.setItem('storybook-hide-v2', JSON.stringify(settings)); } catch (ignore) {}
 }

 function shuffle(items, random) {
  random = random || Math.random;
  var result = items.slice();
  for (var i = result.length - 1; i > 0; i--) {
   var j = Math.floor(random() * (i + 1));
   var item = result[i];
   result[i] = result[j];
   result[j] = item;
  }
  return result;
 }

 function characterImage(animal) {
  var art = document.createElement('img');
  art.src = 'art/' + animal.id + '.png';
  art.alt = '';
  art.draggable = false;
  return art;
 }

 function makeButton(className, label) {
  var button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
 }

 function fit() {
  var width = Math.min(window.innerWidth, window.innerHeight * artworkWidth / artworkHeight);
  var height = width * artworkHeight / artworkWidth;
  stage.style.width = width + 'px';
  stage.style.height = height + 'px';
  var paths = $('paths');
  var below = width < 540 && window.innerHeight - height >= 108;
  paths.classList.toggle('below', below);
  paths.style.left = (window.innerWidth - width) / 2 + 'px';
  paths.style.top = (window.innerHeight - height) / 2 + (below ? height : 0) + 'px';
  paths.style.width = width + 'px';
  paths.style.height = (below ? 54 : height) + 'px';
  hiders.forEach(function (hider) {
   if (!hider.hit) return;
   var scale = width / artworkWidth;
   hider.hit.style.width = Math.max(44, (hider.side ? hider.exposed + 22 : hider.clueWidth) * scale) + 'px';
   hider.hit.style.height = Math.max(44, (hider.side ? hider.clueHeight : hider.peek) * scale + 14) + 'px';
  });
 }

 function place(node, x, y) {
  node.style.left = x / artworkWidth * 100 + '%';
  node.style.top = y / artworkHeight * 100 + '%';
 }

 function setPhase(value) {
  phase = value;
  stage.dataset.phase = value;
  $('meet').hidden = value !== 'meet';
  $('countdown').hidden = value !== 'countdown';
  $('guess').hidden = value !== 'guess';
  $('won').hidden = value !== 'won';
  $('pause').hidden = !ready || value === 'countdown' || value === 'guess' || value === 'reveal';
  $('progress').hidden = value === 'meet' || value === 'countdown' || value === 'won';
  $('paths').hidden = paused || value !== 'search' || roundRooms.length < 2;
  $('paths').setAttribute('aria-hidden', paused || $('paths').hidden);
  Array.prototype.forEach.call($('paths').children, function (button) { button.disabled = paused; });
  decoys.forEach(function (decoy) { decoy.button.disabled = paused || value !== 'search'; });
  hiders.forEach(function (hider) {
   if (hider.hit) hider.hit.disabled = paused || value !== 'search';
  });
 }

 function announce(text) {
  $('status').textContent = text;
 }

 function castIn(element, cast) {
  element.textContent = '';
  cast.forEach(function (animal, index) {
   var button = makeButton('friend', animal.name);
   button.style.setProperty('--delay', index * .073 + 's');
   button.appendChild(characterImage(animal));
   button.addEventListener('click', function () {
    unlockSound();
    say(animal.id);
    button.classList.remove('bounce');
    void button.offsetWidth;
    button.classList.add('bounce');
   });
   element.appendChild(button);
  });
 }

 function planRound(rules, random) {
  if (rules.intro) {
   return rules.intro.map(function (entry) {
    return { animal: characters.find(function (animal) { return animal.id === entry[0]; }),
     spot: roundRooms[0].spots.find(function (spot) { return spot.name === entry[1]; }),
     room: 0, tail: !!entry[2] };
   });
  }
  var available = roundRooms.map(function (room, index) {
   return shuffle(room.spots, random).map(function (spot) { return { room: index, spot: spot }; });
  });
  var placements = available.map(function (places) { return places.shift(); });
  var remaining = shuffle([].concat.apply([], available), random);
  placements = placements.concat(remaining.slice(0, rules.count - placements.length));
  var sides = placements.filter(function (entry) { return entry.spot.tail; }).length;
  for (var i = 0; i < placements.length && sides < rules.tails; i++) {
   if (placements[i].spot.tail) continue;
   var room = placements[i].room;
   var replacement = available[room].find(function (entry) { return entry.spot.tail && placements.indexOf(entry) < 0; });
   if (replacement) {
    placements[i] = replacement;
    sides++;
   }
  }
  var tailPlaces = placements.filter(function (entry) { return entry.spot.tail; }).slice(0, rules.tails);
  var tailCast = shuffle(characters.filter(function (animal) { return animal.tail; }), random).slice(0, tailPlaces.length);
  var headCast = shuffle(characters.filter(function (animal) { return tailCast.indexOf(animal) < 0; }), random);
  return placements.map(function (entry) {
   var tailIndex = tailPlaces.indexOf(entry);
   entry.tail = tailIndex >= 0;
   entry.animal = entry.tail ? tailCast[tailIndex] : headCast.shift();
   return entry;
  });
 }

 function prepareRound() {
  var rules = levels[settings.level];
  var seed = (settings.level + 1) * 48271;
  function random() {
   seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
   return seed / 4294967296;
  }
  roundRooms = rules.rooms.map(function (id) { return rooms.find(function (room) { return room.id === id; }); });
  var route = roundRooms;
  hiders = planRound(rules, random).map(function (entry) {
   var art = images[entry.animal.id];
   var hider = {
    animal: entry.animal, spot: entry.spot, room: entry.room, found: false, misses: 0,
    width: entry.spot.height * art.naturalWidth / art.naturalHeight
   };
   setClue(hider, entry.tail, rules.peek);
   return hider;
  });
  roster = shuffle(hiders.map(function (hider) { return hider.animal; }), random);
  selected = null;
  stage.dataset.level = settings.level + 1;
  $('level-label').textContent = '第 ' + (settings.level + 1) + ' / ' + levels.length + ' 关';
  decoys = [];
  $('spots').textContent = '';
  $('progress').textContent = '';
  castIn($('cast'), roster);
  setPhase('meet');
  start.disabled = true;
  start.firstChild.nodeValue = '开始躲藏 ';
  loadFailed = false;
  (window.ClayLoad || Promise).all(route.map(loadRoom),"正在下载藏身场景").then(function () {
   if (roundRooms !== route) return;
   showRoom(0);
   start.disabled = false;
   if(window.ClayLoad) window.ClayLoad.ready();
  }).catch(function () {
   if (roundRooms === route) showLoadError();
  });
 }

 function countdown() {
  if (!ready || start.disabled || paused || phase !== 'meet') return;
  unlockSound();
  $('number').textContent = '3';
  setPhase('countdown');
  var count = 3;
  var voices = ['one', 'two', 'three'];
  function step() {
   if (!count) {
    buildSpots();
    setPhase('search');
    announce('小动物藏好啦。');
    remindLater();
    return;
   }
   var number = $('number');
   number.textContent = count;
   number.classList.remove('bump');
   void number.offsetWidth;
   number.classList.add('bump');
   say(voices[count - 1], 510 + (3 - count) * 105);
   count--;
   window.setTimeout(step, 1000);
  }
  window.setTimeout(step, 180);
 }

 function setClue(hider, tail, amount) {
  var animal = hider.animal;
  var art = images[animal.id];
  hider.side = tail ? hider.spot.tail : null;
  hider.slice = tail ? animal.tail : [0, 0, art.naturalWidth, art.naturalHeight];
  hider.clueHeight = hider.spot.height * (tail ? .48 : 1);
  hider.clueWidth = hider.clueHeight * hider.slice[2] / hider.slice[3];
  hider.peek = hider.clueHeight * animal.face * amount;
  hider.exposed = hider.clueWidth * (.33 + amount * .49);
 }

 function updateClue(hider) {
  var spot = hider.spot;
  var frameWidth = hider.clueWidth * 1.34;
  var headroom = 40;
  var side = hider.side;
  var frameHeight = (side ? hider.clueHeight : hider.peek + 30) + headroom;
  var top = side ? side[1] - hider.clueHeight / 2 : spot.y - hider.peek;
  var center = side
   ? side[0] + side[2] * (hider.exposed - hider.clueWidth / 2)
   : spot.x + (.5 - hider.animal.center) * hider.clueWidth;
  var pose = hider.view.querySelector('.pose');
  var art = pose.querySelector('img');
  place(hider.view, center - frameWidth / 2, top - headroom);
  hider.view.dataset.clue = side ? 'tail' : 'head';
  hider.view.style.width = frameWidth / artworkWidth * 100 + '%';
  hider.view.style.height = frameHeight / artworkHeight * 100 + '%';
  pose.style.top = headroom / frameHeight * 100 + '%';
  pose.style.width = hider.clueWidth / frameWidth * 100 + '%';
  pose.style.height = hider.clueHeight / frameHeight * 100 + '%';
  pose.classList.toggle('flip', !!side && side[2] === 1);
  var sprite = images[hider.animal.id];
  var slice = hider.slice;
  art.style.left = -slice[0] / slice[2] * 100 + '%';
  art.style.top = -slice[1] / slice[3] * 100 + '%';
  art.style.width = sprite.naturalWidth / slice[2] * 100 + '%';
  place(hider.hit, side ? side[0] + side[2] * hider.exposed / 2 : spot.x,
   side ? side[1] : spot.y - hider.peek * .46);
 }

 function buildSpots() {
  var decoyCount = levels[settings.level].decoys;
  if (decoyCount) {
   decoys = roundRooms.reduce(function (all, room, index) {
    return all.concat(room.decoys.slice(0, decoyCount).map(function (spot) {
     var button = makeButton('decoy', '看看' + spot.name);
     place(button, spot.x, spot.y);
     button.addEventListener('click', function () {
      if (phase !== 'search' || paused) return;
      unlockSound();
      button.classList.remove('rustle');
      void button.offsetWidth;
      button.classList.add('rustle');
      tone(205, .13, 294);
      announce('原来是' + spot.name + '。');
      remindLater();
     });
     $('spots').appendChild(button);
     return { button: button, room: index };
    }));
   }, []);
  }
  hiders.forEach(function (hider, index) {
   var spot = hider.spot;
   var glimpse = document.createElement('div');
   glimpse.className = 'glimpse';
   glimpse.style.zIndex = propDepth(spot) - 1;
   var crop = document.createElement('div');
   crop.className = 'peek';
   var pose = document.createElement('div');
   pose.className = 'pose';
   var sprite = document.createElement('div');
   sprite.className = 'sprite';
   var art = characterImage(hider.animal);
   pose.style.setProperty('--delay', -(index + 1) * 1.85 + 's');
   pose.style.setProperty('--direction', index % 2 === 0 ? 'normal' : 'reverse');
   pose.style.setProperty('--tempo', (7.8 + levels[settings.level].chapter * 1.6 + index * .47) + 's');
   sprite.appendChild(art);
   pose.appendChild(sprite);
   crop.appendChild(pose);
   glimpse.appendChild(crop);
   $('spots').appendChild(glimpse);
   hider.view = glimpse;

   hider.hit = makeButton('hit', '看看' + spot.name + '后面的线索');
   hider.hit.addEventListener('click', function () { inspect(hider); });
   $('spots').appendChild(hider.hit);
   updateClue(hider);
   hider.token = document.createElement('span');
   hider.token.className = 'token';
   $('progress').appendChild(hider.token);
  });
  showRoom(0);
  fit();
 }

 function propDepth(spot) {
  return 2 * Math.max.apply(null, spot.outline.map(function (point) { return point[1]; }));
 }

 function propImage(room, spot, className) {
  var prop = document.createElement('img');
  prop.className = className;
  prop.alt = '';
  prop.draggable = false;
  prop.src = backgrounds[room.id].src;
  var outline = 'polygon(' + spot.outline.map(function (point) {
   return point[0] / artworkWidth * 100 + '% ' + point[1] / artworkHeight * 100 + '%';
  }).join(',') + ')';
  prop.style.webkitClipPath = outline;
  prop.style.clipPath = outline;
  return prop;
 }

 function paintFurniture(room) {
  var container = $('furniture');
  if (!container) {
   container = document.createElement('div');
   container.id = 'furniture';
   $('spots').appendChild(container);
  }
  container.textContent = '';
  room.spots.forEach(function (spot) {
   var prop = propImage(room, spot, 'furniture-prop');
   prop.style.zIndex = propDepth(spot);
   container.appendChild(prop);
  });
 }

 function showRoom(index) {
  var changed = roomIndex !== index;
  roomIndex = index;
  var room = roundRooms[index];
  stage.dataset.room = room.id;
  $('room').src = backgrounds[room.id].src;
  paintFurniture(room);
  hiders.forEach(function (hider) {
   if (!hider.hit) return;
   hider.view.hidden = hider.hit.hidden = hider.found || hider.room !== index;
  });
  decoys.forEach(function (decoy) { decoy.button.hidden = decoy.room !== index; });
  var paths = $('paths');
  paths.textContent = '';
  [index - 1, index + 1].forEach(function (destination) {
   if (destination < 0 || destination >= roundRooms.length) return;
   var target = roundRooms[destination];
   var button = makeButton('path-sign ' + (destination < index ? 'previous-room' : 'next-room'), '去' + target.name);
   var icon = document.createElement('span');
   icon.setAttribute('aria-hidden', 'true');
   icon.textContent = target.icon;
   button.appendChild(icon);
   button.appendChild(document.createTextNode(target.name));
   button.addEventListener('click', function () {
    if (phase !== 'search' || paused) return;
    unlockSound();
    tone(310, .2, 436);
    showRoom(destination);
    announce('来到' + target.name + '。');
    remindLater();
   });
   paths.appendChild(button);
  });
  if (changed) {
   stage.classList.remove('room-arrival');
   void stage.offsetWidth;
   stage.classList.add('room-arrival');
  }
 }

 function clearReminder() {
  window.clearTimeout(searchTimer);
  window.clearTimeout(hintTimer);
  hiders.forEach(function (hider) {
   if (hider.view) hider.view.classList.remove('hint');
  });
  $('paths').classList.remove('hint');
 }

 function remindLater() {
  clearReminder();
  searchTimer = window.setTimeout(function () {
   if (paused || phase !== 'search') return;
   var waiting = hiders.filter(function (hider) { return !hider.found && hider.room === roomIndex; });
   var hider = waiting[Math.floor(Math.random() * waiting.length)];
   if (hider) hider.view.classList.add('hint');
   else $('paths').classList.add('hint');
   hintTimer = window.setTimeout(remindLater, 2700);
  }, 12500);
 }

 function showSample(hider) {
  var art = images[hider.animal.id];
  var slice = hider.slice;
  var crop = document.createElement('canvas');
  crop.width = hider.side ? Math.round(slice[2] * hider.exposed / hider.clueWidth) : slice[2];
  crop.height = hider.side ? slice[3] : Math.round(slice[3] * hider.peek / hider.clueHeight);
  var ctx = crop.getContext('2d');
  if (hider.side && hider.side[2] === 1) {
   ctx.translate(crop.width, 0);
   ctx.scale(-1, 1);
  }
  ctx.drawImage(art, slice[0], slice[1], crop.width, crop.height, 0, 0, crop.width, crop.height);
  $('sample').src = crop.toDataURL();
 }

 function inspect(hider) {
  if (paused || phase !== 'search' || hider.found || hider.room !== roomIndex) return;
  clearReminder();
  unlockSound();
  selected = hider;
  showSample(hider);
  var choices = $('choices');
  choices.textContent = '';
  shuffle(roster).forEach(function (animal) {
   var button = makeButton('choice', animal.name);
   button.appendChild(characterImage(animal));
   button.addEventListener('click', function () { answer(animal, button); });
   choices.appendChild(button);
  });
  setPhase('guess');
  say('guess', 410);
  choices.firstElementChild.focus();
 }

 function closeGuess() {
  if (phase !== 'guess') return;
  var last = selected;
  selected = null;
  setPhase('search');
  last.hit.focus();
  remindLater();
 }

 function answer(animal, button) {
  if (!selected || phase !== 'guess') return;
  if (selected.animal !== animal) {
   button.classList.remove('miss');
   void button.offsetWidth;
   button.classList.add('miss');
   tone(328, .18, 244);
   selected.misses++;
   if (selected.misses === 2) {
    setClue(selected, null, .80);
    updateClue(selected);
    showSample(selected);
    fit();
   }
   announce('再看看露出来的线索。');
   return;
  }
  var hider = selected;
  selected = null;
  hider.found = true;
  hider.view.hidden = true;
  hider.hit.hidden = true;
  setPhase('reveal');
  tone(490, .18, 760);
  say(animal.id);
  announce('找到' + animal.name + '了。');
  var pop = document.createElement('div');
  var height = hider.spot.height * 1.40;
  pop.className = 'pop';
  place(pop, hider.spot.x, hider.spot.y - height);
  pop.style.width = hider.width * 1.58 / artworkWidth * 100 + '%';
  pop.style.height = height / artworkHeight * 100 + '%';
  var initialPeek = hider.side ? 0 : hider.peek;
  pop.style.setProperty('--peek', (1 - initialPeek / hider.spot.height) * 100 + '%');
  var art = characterImage(animal);
  art.style.height = hider.spot.height / height * 100 + '%';
  pop.appendChild(art);
  var reveal = $('reveal');
  reveal.appendChild(pop);
  // The jumping animal comes forward. Only its own hiding prop stays in front of it.
  reveal.appendChild(propImage(roundRooms[roomIndex], hider.spot, 'reveal-prop'));
  reveal.hidden = false;
  fxTimer = window.setTimeout(function () {
   reveal.textContent = '';
   reveal.hidden = true;
   hider.token.classList.add('found');
   hider.token.appendChild(characterImage(animal));
   if (hiders.every(function (entry) { return entry.found; })) {
    if (settings.completed.indexOf(settings.level) < 0) {
     settings.completed.push(settings.level);
     saveSettings();
    }
    var finalLevel = settings.level === levels.length - 1;
    $('next').firstChild.nodeValue = finalLevel ? '再玩一次 ' : '下一关 ';
    $('next').lastElementChild.textContent = finalLevel ? '↻' : '▶';
    castIn($('reunion'), roster);
    setPhase('won');
    say('found', 740);
    announce('都找到啦！');
    $('next').focus();
   } else {
    setPhase('search');
    remindLater();
   }
  }, 1150);
 }

 function showSettings() {
  clearReminder();
  paused = true;
  setPhase(phase);
  selectButtons.forEach(function (button, index) {
   button.setAttribute('aria-current', index === settings.level ? 'step' : 'false');
   button.classList.toggle('cleared', settings.completed.indexOf(index) >= 0);
  });
  Array.prototype.forEach.call($('level-select').children, function (section, index) {
   section.open = index === levels[settings.level].chapter;
  });
  $('sound').textContent = settings.sound ? '声音开' : '声音关';
  $('sound').setAttribute('aria-pressed', settings.sound);
  $('resume').firstChild.nodeValue = phase === 'search' ? '继续找 ' : '返回 ';
  $('settings').hidden = false;
  $('resume').focus();
 }

 function resume() {
  $('settings').hidden = true;
  paused = false;
  setPhase(phase);
  if (phase === 'search') remindLater();
  $('pause').focus();
 }

 function goToLevel(index) {
  settings.level = index;
  saveSettings();
  clearReminder();
  window.clearTimeout(fxTimer);
  paused = false;
  $('settings').hidden = true;
  prepareRound();
  start.focus();
 }

 chapters.forEach(function (chapter) {
  var section = document.createElement('details');
  var title = document.createElement('summary');
  title.textContent = chapter.name + ' · ' + (chapter.first + 1) + '–' + (chapter.first + chapter.rounds.length);
  section.appendChild(title);
  var grid = document.createElement('div');
  grid.className = 'level-grid';
  chapter.rounds.forEach(function (round, offset) {
   var index = chapter.first + offset;
   var button = makeButton('', '第 ' + (index + 1) + ' 关');
   button.textContent = index + 1;
   button.dataset.level = index + 1;
   button.addEventListener('click', function () {
    if (index === settings.level) resume();
    else goToLevel(index);
   });
   grid.appendChild(button);
   selectButtons.push(button);
  });
  section.appendChild(grid);
  $('level-select').appendChild(section);
 });

 function unlockSound() {
  if (!settings.sound) return;
  var Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audioContext) {
   audioContext = new Audio();
   Object.keys(voiceFiles).forEach(decodeVoice);
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(function () {});
 }

 function loadVoice(id) {
  var request = new XMLHttpRequest();
  request.open('GET', 'art/' + id + '.wav');
  request.responseType = 'arraybuffer';
  request.onload = function () {
   if (request.status !== 200) return;
   voiceFiles[id] = request.response;
   if (audioContext) decodeVoice(id);
  };
  request.send();
 }

 function decodeVoice(id) {
  audioContext.decodeAudioData(voiceFiles[id], function (clip) {
   audioBuffers[id] = clip;
   delete voiceFiles[id];
  }, function () {});
 }

 function quiet() {
  if (!activeVoice) return;
  activeVoice.stop();
  activeVoice = null;
 }

 function say(id, fallback) {
  if (!settings.sound || !audioContext) return;
  quiet();
  if (!audioBuffers[id]) {
   if (fallback) tone(fallback, .24, fallback);
   return;
  }
  var source = audioContext.createBufferSource();
  source.buffer = audioBuffers[id];
  source.connect(audioContext.destination);
  source.onended = function () { if (activeVoice === source) activeVoice = null; };
  source.start();
  activeVoice = source;
 }

 function tone(from, duration, to) {
  if (!settings.sound || !audioContext) return;
  var now = audioContext.currentTime;
  var note = audioContext.createOscillator();
  var gain = audioContext.createGain();
  note.type = 'sine';
  note.frequency.setValueAtTime(from, now);
  note.frequency.exponentialRampToValueAtTime(to, now + duration);
  gain.gain.setValueAtTime(.001, now);
  gain.gain.exponentialRampToValueAtTime(.17, now + .023);
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  note.connect(gain);
  gain.connect(audioContext.destination);
  note.start(now);
  note.stop(now + duration);
 }

 function loadRoom(room) {
  if (!backgroundLoads[room.id]) {
   backgroundLoads[room.id] = new Promise(function (resolve, reject) {
    var art = new Image();
    art.onload = function () {
     backgrounds[room.id] = art;
     resolve(art);
    };
    art.onerror = reject;
    art.src = 'art/' + room.id + '.jpg';
   });
  }
  return backgroundLoads[room.id];
 }

 function showLoadError() {
  if(window.ClayLoad) window.ClayLoad.fail();
  loadFailed = true;
  start.firstChild.nodeValue = '图片加载失败，点这里重试 ';
  start.disabled = false;
 }

 start.addEventListener('click', function () {
  if (loadFailed) window.location.reload();
  else countdown();
 });
 $('back').addEventListener('click', closeGuess);
 $('pause').addEventListener('click', showSettings);
 $('resume').addEventListener('click', resume);
 $('next').addEventListener('click', function () { goToLevel(Math.min(settings.level + 1, levels.length - 1)); });
 $('sound').addEventListener('click', function () {
  settings.sound = !settings.sound;
  if (!settings.sound) quiet();
  saveSettings();
  unlockSound();
  $('sound').textContent = settings.sound ? '声音开' : '声音关';
  $('sound').setAttribute('aria-pressed', settings.sound);
 });
 window.addEventListener('keydown', function (event) {
  if (event.key !== 'Escape') return;
  if (paused) resume();
  else closeGuess();
 });
 window.addEventListener('resize', fit);
 fit();
 characters.map(function (animal) { return animal.id; })
  .concat(['three', 'two', 'one', 'guess', 'found']).forEach(loadVoice);

 var sprites = characters.map(function (animal) { return animal.id; });
 var loading = sprites.map(function (id) {
  return new Promise(function (resolve, reject) {
   var art = new Image();
   images[id] = art;
   art.onload = function () { resolve(art); };
   art.onerror = reject;
   art.src = 'art/' + id + '.png';
  });
 });
 (window.ClayLoad || Promise).all(loading,"正在下载小动物").then(function () {
  ready = true;
  prepareRound();
 }).catch(showLoadError);
}());
