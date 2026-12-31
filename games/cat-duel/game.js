(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const arena = new Arena(byId('arena'));
  const overlay = byId('overlay');
  const touch = matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 1 && /Macintosh|iPad|iPhone|Android/.test(navigator.userAgent));
  const controls = ['left', 'right', 'jump', 'down', 'light', 'heavy', 'super', 'throw'];
  const bindings = [
    ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyL', 'KeyU'],
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Digit1', 'Digit2', 'Digit3', 'Digit4']
  ];
  const held = new Map();
  const previewKeys = new Map();
  let dialog = '', ready = false;
  let match;
  let last = 0, elapsed = 0;
  let specialButtons = [], heavyButtons = [], lightButtons = [];
  let lineup = [0,1], editing = 0;
  const portraits = [];
  const net = new LanRoom(roomChanged, networkFrame, menu);
  const directions = [new Set(), new Set()];
  const fight = byId('fight');
  const fightLabel = fight.innerHTML;
  const normalRules = byId('ruleHint').textContent;
  let training = false, practice = null, panel = null, practiceOptions;
  const status = byId('connected');
  const seats = document.querySelectorAll('.readiness');

  function feedback(name, cat, data) {
    arena.event(name, cat, data);
    Sound.play(name, cat, data);
    if (name === 'round') {
      byId('hints').hidden = !!match.training || training || match.round > 1;
      byId('announce').textContent = '第' + match.round + '回合';
      if (net.paired) {
        // Held directions are replayed by the same simulation on both machines.
        directions.forEach((keys, id) => { for (const key of keys) match.input(id, key, true); });
        return;
      }
      for (const {id, key} of held.values()) {
        if (key === 'left' || key === 'right' || key === 'down') match.input(id, key, true);
      }
    }
    if (name === 'go') byId('hints').hidden = true;
  }

  function resize() {
    const portrait = innerHeight > innerWidth;
    const width = portrait ? innerHeight : innerWidth;
    const height = portrait ? innerWidth : innerHeight;
    const scale = Math.min(width / 1280, height / 720);
    stage.style.width = width / scale + 'px';
    stage.style.height = height / scale + 'px';
    stage.style.transform = (portrait ? 'translateX(' + height + 'px) rotate(90deg) ' : '') + 'scale(' + scale + ')';
    arena.resize(width / scale, height / scale, scale);
    if (ready) arena.draw(match);
  }

  function clearInput() {
    previewKeys.clear();
    if (net.paired) {
      for (const {key} of held.values()) routeInput(net.seat, key, false);
    } else if (!practice?.demo) match.release();
    for (const key of held.values()) key.button?.classList.remove('pressed');
    held.clear();
  }

  function routeInput(id, key, down) {
    if (!net.paired) match.input(id, key, down);
    else if (net.state.phase === 'play') net.send('input', { key: controls.indexOf(key), down });
  }

  function hold(code, id, key, button) {
    if (held.has(code) || dialog) return;
    if (practice && id) return;
    if (practice?.demo) practice.reset();
    held.set(code, { id, key, button });
    button?.classList.add('pressed');
    routeInput(id, key, true);
  }

  function release(code) {
    if(typeof code==='number') release('back'+code);
    const input = held.get(code);
    if (!input) return;
    held.delete(code);
    if (![...held.values()].some(k => k.key === input.key && k.id === input.id)) {
      input.button?.classList.remove('pressed');
      routeInput(input.id, input.key, false);
    }
  }

  function displayControls() {
    if (touch) stage.classList.add('touch');
    arena.touch = stage.classList.contains('touch');
    const hints = byId('hints');
    const pads = byId('pads');
    hints.replaceChildren();
    pads.replaceChildren();
    specialButtons = [];
    heavyButtons = [];
    lightButtons = [];
    const keyLabels = [['A', 'D', 'W', 'S', 'J', 'K', 'L', 'U'], ['←', '→', '↑', '↓', '1', '2', '3', '4']];
    for (const id of net.paired ? [net.seat] : match.solo ? [0] : [0, 1]) {
      const hint = document.createElement('button');
      hint.className = match.solo || net.paired ? '' : 'duo';
      hint.innerHTML = '<b>' + (net.paired ? '你 · ' : '') + (id + 1) + 'P</b>';
      const labels = ['', '移动', '跳跃', '蹲', '快', '重', '必杀', '投'];
      for (let index = 1; index < labels.length; index++) {
        const keys = keyLabels[net.paired ? 0 : id].slice(index === 1 ? 0 : index, index + 1);
        hint.innerHTML += '<span>' + keys.map(key => '<kbd>' + key + '</kbd>').join('') + labels[index] + '</span>';
      }
      hint.onclick = pause;
      hints.appendChild(hint);

      const pad = document.createElement('div');
      pad.className = match.solo || net.paired ? 'pad' : 'pad compact';
      const names = ['◀', '▶', '跳', '蹲', '快', '重', '必杀', '投', '蹲防'];
      for (const group of [[0, 3, 1, 2], [8, 7, 4, 5, 6]]) {
        const row = document.createElement('div');
        for (const index of group) {
          const key = controls[index] || 'lowGuard';
          const button = document.createElement('button');
          button.dataset.key = key;
          button.textContent = names[index];
          if (key==='lowGuard') button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 32 32"><use href="#shield"/></svg>';
          if (key==='jump' || key==='down') button.textContent=key==='jump'?'▲':'▼';
          button.setAttribute('aria-label', match.cats[id].style.name + (['向左', '向右'][index] || names[index]));
          button.addEventListener('pointerdown', event => {
            event.preventDefault();
            button.setPointerCapture(event.pointerId);
            if(key==='lowGuard') {
              hold(event.pointerId,id,'down',button);
              hold('back'+event.pointerId,id,match.cats[id].face>0?'left':'right');
            } else hold(event.pointerId, id, key, button);
          });
          // Keep the original pointer capture while sliding across the direction pad.
          if (index===0 || index===1 || index===3) button.onpointermove = event => {
            const input=held.get(event.pointerId);
            if (!input || !button.hasPointerCapture(event.pointerId)) return;
            const next=document.elementFromPoint(event.clientX,event.clientY);
            if (next?.parentElement!==row || input.button===next || next.dataset.key==='jump') return;
            release(event.pointerId);
            hold(event.pointerId,id,next.dataset.key,next);
          };
          button.onlostpointercapture = event => release(event.pointerId);
          if (key === 'super') specialButtons[id] = button;
          if (key === 'heavy') heavyButtons[id] = button;
          if (key === 'light') lightButtons[id] = button;
          row.appendChild(button);
        }
        pad.appendChild(row);
      }
      pads.appendChild(pad);
    }
  }

  function showDialog(mode) {
    clearInput();
    dialog = mode;
    byId('book').hidden = true;
    overlay.hidden = !mode || mode === 'book';
    if (mode === 'book') return panel.open();
    stage.classList.toggle('dialog', Boolean(mode));
    if (!mode) return;
    const finish = mode === 'result';
    byId('manual').hidden = finish;
    byId('restart').hidden = mode === 'help' || finish || net.paired;
    byId('repick').hidden = mode === 'help' || (net.paired && !finish);
    byId('netMessage').hidden = !net.paired;
    byId('netMessage').textContent = '两边已同步暂停，任一方可继续';
    byId('manual').querySelector('tbody th').textContent = net.paired ? '你' : '1P';
    byId('ruleHint').textContent = practice ? '练习场无限能量。Q 招式单 · V 演示 · F 换边 · R 重置 · E 下一招' : normalRules;
    byId('exit').firstElementChild.textContent = net.paired ? '退出房间' : '返回标题';
    byId('moveNames').textContent = mode === 'pause' ? match.cats.map(({style}) =>
      style.name + '　' + style.band + '重爪　·　' + style.toss.name + '　' + style.toss.tip).join('\n') : '';
    byId('exit').hidden = mode === 'help';
    byId('restart').firstElementChild.textContent = practice ? '重新练习' : '重新对战';
    byId('resume').firstElementChild.textContent = finish ? '再来一场' : mode === 'help' ? '知道了' : practice ? '继续练习' : '继续对战';
    let heading = mode === 'help' ? '操作说明' : practice ? '练习暂停' : '对战暂停';
    if (finish) {
      heading = match.cats[match.winner].style.name + ' 获胜！  2 比 ' + match.wins[1 - match.winner];
      byId('announce').textContent = heading;
    }
    byId('heading').textContent = heading;
    byId('resume').focus({ preventScroll: true });
  }

  function makePortraits() {
    Roster.forEach((style, slot) => {
      const button = document.createElement('button');
      button.style.setProperty('--swatch', style.coat.ribbon);
      button.innerHTML = '<canvas width="208" height="194"></canvas><span>' + style.name + '</span>';
      const context = button.firstChild.getContext('2d');
      context.translate(97, 99);
      Cats.draw(context, Duel.fighter(0,345,style), .12, 1.19, true);
      button.onclick = () => choose(slot);
      portraits.push(button);
      byId('portraits').appendChild(button);
    });
  }

  function refreshPicks() {
    const labels = ['1P', training ? '陪练' : match.solo ? 'CPU' : '2P'];
    document.querySelectorAll('.side').forEach((button, id) => {
      const style = Roster[lineup[id]];
      const skills = byId(id ? 'rightSkill' : 'leftSkill');
      button.disabled = net.paired;
      button.setAttribute('aria-pressed', String(id === editing));
      const owner = net.paired ? (id === editing ? ' 你' : ' 对方') : '';
      button.innerHTML = '<b>' + labels[id] + owner + '</b>' + style.name + '<small>' + style.role + '</small>';
      skills.dataset.side = id;
      const key = id && !net.paired ? ['2','3'] : ['K','L'];
      const simple = (net.paired && id !== editing) || (match.solo && id) || touch || stage.classList.contains('touch');
      const keys = simple ? ['重','必'] : key;
      const chord = simple ? '蹲+重' : (id && !net.paired ? '↓+2' : 'S+K');
      const rush = simple ? '前+重' : id && !net.paired ? '←+2' : id ? 'A+K' : 'D+K';
      const grab=simple?'投':id&&!net.paired?'4':'U';
      const labelsByKey=simple?{S:'↓',A:'←',D:'→',J:'快',K:'重'}:
        id&&!net.paired?{S:'↓',A:'←',D:'→',J:'1',K:'2'}:null;
      const motion=spec=>Duel.commandKeys(spec,id?'A':'D',id?'D':'A')
        .map(k=>labelsByKey?.[k] || k).join(labelsByKey?'':' ');
      skills.innerHTML = '<button><kbd>' + keys[0] + '</kbd>' + style.heavy.name + '<small>'+style.band+'</small></button>' +
        '<button><kbd>' + keys[1] + '</kbd>' + style.ultimate.name + '</button>' +
        '<button class="art"><kbd>' + chord + '</kbd>' + style.art.name + '</button>' +
        '<button class="rush"><kbd>' + rush + '</kbd>突进重爪</button>' +
        '<button class="toss"><kbd>'+grab+'</kbd>'+style.toss.name+'</button>' +
        '<button class="skill open-motions">指令技<small>5 招　›</small></button><p>后退站防 · 斜后下蹲防</p>';
      const basics=[...skills.children];
      basics[5].onclick=()=>{
        const note=document.createElement('p');
        const back=document.createElement('button');
        back.className='skill open-motions';
        back.textContent='‹　基础招式';
        back.onclick=()=>skills.replaceChildren(...basics);
        const list=Duel.commands.map(spec=>{
          const move=style.commands[spec.id];
          const b=document.createElement('button');
          b.className='skill tech';
          b.dataset.command=spec.id;
          b.innerHTML='<kbd>'+motion(spec)+'</kbd>'+move.name+'<small>'+spec.role+'</small>';
          b.onclick=()=>{
            for(const row of list)row.setAttribute('aria-pressed',String(row===b));
            note.textContent=move.band+' · '+move.tip;
            match.preview(id,false,false,false,false,spec.id);
          };
          return b;
        });
        skills.replaceChildren(...list,back,note);
        list.at(-1).click();
      };
      for (let i=0; i<5; i++) basics[i].onclick = () => {
        skills.lastChild.textContent = i===4 ? '近身投 · '+style.toss.tip : i===3 ? '命中接快爪 · '+style.chaseName : i===2 ? '半格 · ' + style.art.tip : i===1 ? '满格 · ' + style.trait :
          style.heavy.start + ' 帧起手 · ' + style.heavy.damage + ' 伤害';
        if(i===4)match.showThrow(id);
        else match.preview(id,i===1,false,i===2,i===3);
      };
    });
    portraits.forEach((button, slot) => {
      const id = lineup.indexOf(slot);
      button.disabled = net.paired && (net.state.ready[editing] || id === 1 - editing);
      if (id < 0) delete button.dataset.side;
      else button.dataset.side = id;
      button.dataset.label = labels[id] || '';
      button.setAttribute('aria-pressed', String(id === editing));
    });
    byId('switch').textContent = editing ? '改选 1P' : '改选 ' + labels[1];
  }

  function choose(slot, side = editing) {
    if (net.paired) {
      if (!net.state.ready[net.seat] && slot !== lineup[1-net.seat]) net.send('pick', {slot});
      return;
    }
    match.demo=null;
    editing = side;
    if (lineup[1 - side] === slot) lineup[1 - side] = lineup[side];
    lineup[side] = slot;
    match.lineup = [...lineup];
    match.cats = lineup.map((pick,id) => Duel.fighter(id, id ? 935 : 345, Roster[pick]));
    match.preview(side,false);
    refreshPicks();
  }

  function setTraining(value) {
    training = value;
    practiceOptions = value ? practice?.options : undefined;
    panel?.destroy();
    practice = panel = null;
    byId('dojo').hidden = true;
    stage.classList.remove('training');
    byId('random').textContent = training ? '随机陪练' : '随机对手';
    fight.innerHTML = training ? '<span><svg><use href="#target"/></svg>开始练习</span>' : fightLabel;
    byId('select').querySelector('h1').textContent = training ? '练习场' : '选择角色';
  }

  let localVenue=0;
  try{localVenue=Number(localStorage.getItem('cat-duel.venue'))||0}catch{}
  function showVenue(slot) {
    arena.venue=Scenery.names[slot]?slot:0;
    const guest=net.paired&&net.seat===1;
    const locked=guest||net.paired&&(net.state.phase!=='select'||net.state.ready[0]);
    byId('venue').classList.toggle('locked',locked);
    byId('venue').classList.toggle('guest',guest);
    byId('prevVenue').disabled=byId('nextVenue').disabled=locked;
    byId('venueName').textContent=Scenery.names[arena.venue];
  }
  function cycleVenue(delta) {
    if(byId('nextVenue').disabled)return;
    const n=Scenery.names.length,slot=(arena.venue+delta+n)%n;
    if(net.paired)net.send('venue',{slot});
    else {
      showVenue(slot);
      localVenue=slot;
      try{localStorage.setItem('cat-duel.venue',String(slot))}catch{}
    }
    Sound.play('click');
  }
  byId('prevVenue').onclick=()=>cycleVenue(-1);
  byId('nextVenue').onclick=()=>cycleVenue(1);

  function select(solo, train = false) {
    if (!ready) return;
    Sound.unlock();
    showDialog('');
    setTraining(train);
    editing = net.paired ? net.seat : 0;
    match = new Duel.Match(feedback, lineup);
    match.solo = solo;
    match.phase = 'select';
    showVenue(net.paired?net.state.venue:localVenue);
    arena.reset();
    specialButtons = [];
    stage.classList.remove('playing');
    byId('menu').hidden = byId('controls').hidden = true;
    byId('select').hidden = false;
    refreshPicks();
  }

  function start() {
    if (!ready) return;
    Sound.unlock();
    showDialog('');
    const solo = match.solo;
    match = new Duel.Match(feedback, lineup);
    match.solo = solo;
    if (net.paired) match.localSeat = net.seat;
    feedback('round');
    if (training) {
      practice = new Practice(match, retry => {
        if (!retry) clearInput();
        const {clock,motion} = arena;
        arena.reset();
        arena.clock = clock;
        arena.motion = motion;
        arena.camera = (match.cats[0].x+match.cats[1].x)/2;
      }, practiceOptions);
      panel = new PracticePanel(practice, byId, () => stage.classList.contains('touch'), () => showDialog(''));
      stage.classList.add('training');
      byId('dojo').hidden = false;
    }
    stage.classList.add('playing');
    byId('menu').hidden = true;
    byId('select').hidden = true;
    byId('controls').hidden = false;
    displayControls();
    window.focus();
  }
  function menu() {
    if (match) showDialog('');
    setTraining(false);
    match = new Duel.Match(feedback);
    match.phase = 'menu';
    showVenue(localVenue);
    arena.reset();
    stage.classList.remove('playing', 'online');
    byId('switch').hidden = byId('random').hidden = false;
    status.hidden = true;
    seats.forEach(el => { el.hidden = true; });
    fight.classList.add('gold');
    fight.disabled = false;
    byId('back').setAttribute('aria-label', '返回标题');
    byId('select').hidden = true;
    byId('controls').hidden = true;
    byId('menu').hidden = false;
    specialButtons = [];
  }
  function pause() {
    if (!dialog && ['intro', 'fight'].includes(match.phase)) {
      if (net.playing) net.send('pause');
      else showDialog('pause');
    }
  }
  function leave() {
    if (net.paired || !net.panel.hidden) net.close();
    else menu();
  }
  function toggleReady() {
    if (!net.paired) return start();
    net.send('ready', {value: !net.state.ready[net.seat]});
  }
  function resume() {
    if (dialog === 'result') toggleReady();
    else if (net.paired) net.send('resume');
    else showDialog('');
  }

  function roomChanged(room, previous) {
    showVenue(room.venue);
    const mine = room.ready[net.seat], other = room.ready[1-net.seat];
    if (room.phase === 'paused') {
      directions.forEach(keys => keys.clear());
      match.release();
      showDialog('pause');
      return;
    }
    if (room.phase === 'play') {
      if (previous.phase === 'paused') showDialog('');
      else {
        directions.forEach(keys => keys.clear());
        start();
        if (document.hidden) pause();
      }
      return;
    }
    if (room.phase === 'result') {
      if (dialog !== 'result') showDialog('result');
      byId('netMessage').textContent = mine ? '已准备，等待对方再战' :
        other ? '对方想再来一场，接受后自动开始' : '双方都选择再来一场后开打';
      byId('resume').firstElementChild.textContent = mine ? '取消准备' : '再来一场';
      return;
    }
    if (!previous || previous.phase === 'result') {
      lineup = room.lineup;
      select(false);
      stage.classList.add('online');
      byId('back').setAttribute('aria-label', '退出房间');
      byId('switch').hidden = byId('random').hidden = true;
      status.hidden = false;
      Sound.play('click');
    } else {
      match.lineup = room.lineup;
      room.lineup.forEach((pick, id) => { if (pick !== lineup[id]) match.preview(id, false); });
      lineup = room.lineup;
      refreshPicks();
    }
    const counting = room.phase === 'countdown';
    byId('select').querySelector('h1').textContent = counting ? '即将开战' : '选择角色';
    status.textContent = counting ? '已连接 · 双方已准备' :
      '已连接 · ' + (mine ? '等待对方准备' : other ? '对方已准备' : '选猫后点准备');
    seats.forEach((el, id) => {
      el.hidden = false;
      el.classList.toggle('done', room.ready[id]);
      el.textContent = (id + 1) + 'P ' + (net.seat === id ? '你' : '对方') + (room.ready[id] ? ' · 已准备' : ' · 未准备');
    });
    fight.disabled = counting;
    fight.classList.toggle('gold', counting || !mine);
    fight.innerHTML = '<span>' + (counting ? room.count + ' 秒后开打' : mine ? '取消准备' : '准备好了') + '</span>';
    if (counting) Sound.play('click');
  }

  // Only the room clock can advance an online match. Rendering still follows the display.
  function networkFrame(events) {
    if (net.state?.phase !== 'play' || match.phase === 'result') return;
    for (const [id, index, down] of events) {
      const key = controls[index];
      if (key === 'left' || key === 'right' || key === 'down') {
        if (down) directions[id].add(key);
        else directions[id].delete(key);
      }
      match.input(id, key, down);
    }
    match.step();
    arena.step(match);
    if (match.phase === 'result') {
      arena.draw(match);
      net.send('result');
    }
  }
  byId('guide').onclick = () => showDialog('help');
  byId('sound').onclick = () => {
    const enabled = Sound.toggle();
    byId('sound').querySelector('use').setAttribute('href', enabled ? '#volume' : '#muted');
    const label = enabled ? '关闭声音' : '打开声音';
    byId('sound').title = label;
    byId('sound').setAttribute('aria-label', label);
  };
  byId('solo').onclick = () => select(true);
  byId('duo').onclick = () => select(false);
  byId('practice').onclick = () => select(true,true);
  byId('openBook').onclick = () => showDialog('book');
  byId('closeBook').onclick = () => showDialog('');
  byId('repick').onclick = () => net.paired ? net.send('select') : select(match.solo,training);
  fight.onclick = toggleReady;
  byId('back').onclick = leave;
  byId('switch').onclick = () => { editing = 1 - editing; refreshPicks(); };
  document.querySelectorAll('.side').forEach((button, id) => {
    button.onclick = () => { editing = id; refreshPicks(); };
  });
  byId('random').onclick = () => {
    const slots = portraits.map((_,i) => i).filter(i => !lineup.includes(i));
    const previous = editing;
    choose(slots[Math.floor(Math.random() * slots.length)], 1);
    editing = previous;
    refreshPicks();
  };
  byId('pause').onclick = pause;
  byId('resume').onclick = resume;
  byId('restart').onclick = () => {
    if (!practice) return start();
    showDialog('');
    practice.select(practice.index);
  };
  byId('exit').onclick = leave;
  document.addEventListener('click', e => {
    if (e.target.closest('button') && !e.target.closest('#sound')) {
      Sound.unlock();
      Sound.play('click');
    }
  });
  document.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') {
      stage.classList.add('touch');
      arena.touch = true;
    }
  });
  window.addEventListener('pointerup', e => release(e.pointerId));
  window.addEventListener('pointercancel', e => release(e.pointerId));
  function movePick(id, delta) {
    let slot = (lineup[id] + delta + Roster.length) % Roster.length;
    if (slot === lineup[1-id]) slot = (slot + Math.sign(delta) + Roster.length) % Roster.length;
    choose(slot,id);
  }
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !ready) return;
    const code = event.code.replace('Numpad', 'Digit');
    if (dialog === 'book') {
      if (code === 'Escape' || code === 'KeyQ') {
        event.preventDefault();
        if (!event.repeat) showDialog('');
      } else if (code === 'Tab') {
        const all = [...byId('book').querySelectorAll('button')];
        const next = all.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1);
        all[(next+all.length)%all.length].focus();
        event.preventDefault();
      }
      return;
    }
    if (panel && !dialog && !event.repeat && panel.shortcut(code)) {
      event.preventDefault();
      return;
    }
    if (!net.panel.hidden) {
      if (code === 'Escape') leave();
      return;
    }
    if (match.phase === 'select') {
      if (code === 'Tab') return;
      if(code==='KeyQ'||code==='KeyE'){
        if(!event.repeat)cycleVenue(code==='KeyQ'?-1:1);
        event.preventDefault();
        return;
      }
      const layout = bindings.findIndex(keys => keys.includes(code));
      const id = net.paired ? net.seat : layout;
      if (code === 'Escape') leave();
      else if (code === 'Enter' || code === 'Space') {
        if (!event.repeat) toggleReady();
      } else if (layout >= 0) {
        const key = bindings[layout].indexOf(code);
        if (key === 3 || key === 1-id) {
          // Consume the direction on a chord. A tap alone still changes the pick.
          if (!event.repeat) previewKeys.set(code,{id,delta:key===3?6:id?-1:1});
        } else if (key < 3) {
          movePick(id,[-1,1,-6][key]);
        } else if (!event.repeat) {
          const side = byId(id ? 'rightSkill' : 'leftSkill');
          if (key === 4) match.preview(id,false,true);
          else {
            const keys=bindings[layout];
            const skill=key===7 ? 4 : key===6 ? 1 : previewKeys.delete(keys[3]) ? 2 : previewKeys.delete(keys[1-id]) ? 3 : 0;
            if(side.querySelector('.tech'))side.querySelector('.open-motions').click();
            side.children[skill].click();
          }
        }
      } else return;
      event.preventDefault();
      return;
    }
    if (code === 'Escape' || code === 'KeyP') {
      event.preventDefault();
      if (event.repeat) return;
      if (dialog === 'pause' || dialog === 'help') resume();
      else if (dialog === 'result') leave();
      else pause();
      return;
    }
    if (code === 'Enter' || code === 'Space') {
      if (document.activeElement instanceof HTMLButtonElement && document.activeElement.offsetWidth &&
          (!dialog || overlay.contains(document.activeElement))) return;
      event.preventDefault();
      if (event.repeat) return;
      if (dialog) byId('resume').click();
      else if (match.phase === 'menu') select(true);
      else pause();
      return;
    }
    if (dialog || match.phase === 'menu') return;
    const player = bindings.findIndex(keys => keys.includes(code));
    if (player < 0) return;
    event.preventDefault();
    if (!event.repeat) hold(event.code, net.paired ? net.seat : player, controls[bindings[player].indexOf(code)]);
  });
  window.addEventListener('keyup', e => {
    const pick=previewKeys.get(e.code);
    if (match.phase==='select' && pick) movePick(pick.id,pick.delta);
    previewKeys.delete(e.code);
    release(e.code);
  });
  window.addEventListener('blur', () => { clearInput(); if (!net.paired) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('resize', resize);

  function frame(now) {
    elapsed += Math.min(100, now - last) * (practice?.rate ?? 1);
    last = now;
    if (!dialog) {
      if (net.playing) elapsed = 0;
      while (elapsed >= 1000 / 60) {
        elapsed -= 1000 / 60;
        if (practice) practice.step();
        else match.step();
        arena.step(match);
        if (match.phase === 'result') {
          showDialog('result');
          break;
        }
      }
      if(match.phase==='select' && byId('venue').hidden!==!!match.demo)byId('venue').hidden=!!match.demo;
      specialButtons.forEach((button, id) => {
        const cat=match.cats[id], heavy=heavyButtons[id];
        button.classList.toggle('full', cat.meter === 100);
        const drill=practice?.lesson.role && practice.lesson.id;
        const heavyMotion=Duel.motionReady(cat,match.tick,'heavy');
        const heavyReady=!!heavyMotion && (!drill || heavyMotion===drill);
        heavy.classList.toggle('primed',heavyReady);
        const chord=!heavyReady && cat.meter>=cat.style.art.cost && cat.keys.has('down') && !cat.y;
        const forward=!heavyReady && !cat.y && !cat.keys.has('down') && cat.keys.has(cat.face>0?'right':'left');
        if (chord !== heavy.classList.contains('charged') || forward !== heavy.classList.contains('rushing')) {
          heavy.classList.toggle('charged',chord);
          heavy.classList.toggle('rushing',forward);
          heavy.textContent=chord ? '绝' : forward?'突':'重';
        }
        const light=lightButtons[id], follow=Duel.canChase(cat);
        const lightMotion=Duel.motionReady(cat,match.tick,'light');
        const primed=!!lightMotion && (!drill || lightMotion===drill);
        light.classList.toggle('primed',primed);
        const low=!cat.y && cat.keys.has('down') && !follow && !primed;
        if(follow!==light.classList.contains('chasing') || low!==light.classList.contains('low')) {
          light.classList.toggle('low',low);
          light.classList.toggle('chasing',follow);
          light.textContent=follow?'追':low?'扫':'快';
        }
      });
      byId('pause').hidden = match.phase === 'finish';
      panel?.render();
      arena.draw(match);
    } else elapsed = 0;
    requestAnimationFrame(frame);
  }

  async function init() {
    menu();
    resize();
    const jobs = [...arena.scenery.load(), byId('title').decode(), Cats.roll.decode(), Cats.studio.decode()];
    await (window.ClayLoad || Promise).all(jobs, '正在准备擂台');
    makePortraits();
    ready = true;
    arena.draw(match);
    window.ClayLoad?.ready();
    net.init();
    if (location.hash === '#practice') select(true,true);
    last = performance.now();
    requestAnimationFrame(frame);
  }
  init().catch(error => {
    console.error(error);
    window.ClayLoad?.fail();
  });
})();
