// All drills, including the demonstrations, go through the normal input queue.
// Goals use confirmed combat events. Missing, blocking or dropping a combo won't pass.
class Practice {
  constructor(match, onReset = () => {}, options = {}) {
    this.match = match;
    this.onReset = onReset;
    match.training = true;
    const emit = match.emit;
    match.emit = (event, cat, data) => {
      this.observe(event, cat, data);
      emit(event, cat, data);
    };
    this.style = match.cats[0].style;
    this.lessons = this.makeLessons(this.style);
    this.dummies = ['木桩', '站防', '蹲防', '原地跳跃'];
    this.dummy = options.dummy ?? 0;
    this.reversed = options.reversed ?? false;
    this.slow = options.slow ?? false;
    this.select(options.index ?? 1);
  }

  get options() {
    const {index,dummy,reversed,slow} = this;
    return {index,dummy,reversed,slow};
  }

  makeLessons(s) {
    return [
      {id:'free', title:'自由练习', hint:''},
      {id:'jab', title:'快爪', keys:'J', hint:'近身出快爪，击中陪练。'},
      {id:'smash', title:s.heavy.name, keys:'K', hint:s.band+'重爪，松开方向再出招。', gap:452},
      {id:'rush', title:'突进重爪', keys:'前+K', hint:'按住前进再出重爪，从远处突进命中。', gap:584},
      {id:'sweep', title:'下段扫腿', keys:'S+J', hint:'按住下蹲再出快爪，打穿站防。', guard:1},
      {id:'dive', title:'跳攻破蹲防', keys:'W J', hint:'先跳起，再出快爪，打穿蹲防。', guard:2},
      {id:'toss', title:s.toss.name, keys:'U', hint:'近身投技 · '+s.toss.tip, guard:1, gap:302},
      {id:'art', title:s.art.name, keys:'S+K', hint:'半格绝技 · '+s.art.tip, gap:455},
      {id:'flurry', title:s.ultimate.name, keys:'L', hint:'满格必杀 · '+s.trait, gap:494},
      {id:'double', title:'快爪二连', keys:'J J', sequence:'jab cross', hint:'第一爪命中时再点快爪，两爪要连上。'},
      {id:'combo', title:'轻重三连', keys:'J J K', sequence:'jab cross smash', hint:'快爪连打两次，第二爪命中时接重爪。'},
      {id:'chase', title:s.chaseName, keys:'K J', sequence:'smash chase', hint:'重爪击飞后立刻点快爪，追到空中。', gap:425},
      {id:'chain', title:'浮空四连', keys:'J J K J', sequence:'jab cross smash chase', hint:'两次快爪接重爪，看到浮空马上再按快爪。'},
      {id:'high', title:'防跳攻', keys:'后', defend:true, hint:'按住后退，挡住跳攻。'},
      {id:'low', title:'防扫腿', keys:'S+后', defend:true, hint:'同时按住下蹲和后退。'},
      {id:'tech', title:'近身拆投', keys:'U', defend:true, hint:'等「现在按投」出现，立刻按投拆解。', gap:304},
      ...Duel.commands.map(spec=>{
        const move=s.commands[spec.id];
        return {id:spec.id,title:move.name,keys:Duel.commandKeys(spec).join(' '),
          role:spec.role,gap:spec.gap,hint:spec.role+' · '+move.band+' · '+move.tip};
      })
    ];
  }

  select(index) {
    this.index = index;
    this.lesson = this.lessons[index];
    this.wins = this.hits = this.damage = 0;
    this.reset();
  }

  reset(demo = false, retry = false) {
    const game = this.match;
    // Keep held directions (including a touch guard) between automatic retries.
    const directions = retry ? game.cats[0].keys : null;
    game.startRound();
    game.phase = 'fight';
    const gap = this.lesson.gap || 338;
    const left = this.lesson.defend ? Duel.bounds.left : Duel.bounds.center - gap / 2;
    game.cats.forEach((cat, i) => {
      const x = left + i * gap;
      cat.x = this.reversed ? 2*Duel.bounds.center - x : x;
      if (this.reversed) cat.face *= -1;
      cat.spacing = gap;
      cat.training = true;
      cat.meter = 100;
    });
    if (directions) {
      for (const key of ['down','left','right']) if (directions.has(key)) game.input(0,key,true);
    }
    this.onReset(retry);
    this.demo = demo && !!this.index;
    this.demoHits = this.demoDamage = 0;
    this.age = this.rest = this.progress = 0;
    this.attempt = this.passed = false;
    this.history = [];
    this.demoKeys = [];
    this.litUntil = 0;
    this.notice = '';
    this.guard = this.index ? this.lesson.guard || 0 : this.dummy;
    this.guardDummy();
    const bot = game.cats[1];
    if (bot.stationary) {
      bot.state = 'guard';
      bot.frame = 10;
      bot.brace = 1;
      bot.crouch = this.guard === 2 ? 1 : 0;
    }
  }

  get rate() { return this.demo || this.slow ? .5 : 1; }

  get hint() {
    if (this.passed) return this.demo ? '轮到你了' : '';
    if (this.notice) return this.notice;
    if (!this.index) return this.lesson.hint;
    if (this.lesson.id === 'tech' && this.age >= 51 && this.age <= 75) return '现在按投！';
    if (this.lesson.id==='dart'||this.lesson.id==='riposte') {
      const a=this.match.cats[0];
      if (Duel.skillProgress(a,this.match.tick,this.lesson.id)===2 && a.keys.has('down')) return '松开下蹲，再按快爪！';
    }
    if (Duel.canChase(this.match.cats[0]) && ['chain','chase'].includes(this.lesson.id)) return '立刻按快爪追击！';
    if (this.progress === 1 && this.lesson.id !== 'chase') return '第一爪命中，再按快爪！';
    if (this.progress === 2) return '二连命中，接重爪！';
    return this.lesson.hint;
  }

  pass() {
    if (this.passed) return;
    this.passed = true;
    if (!this.demo) {
      this.wins++;
      this.onPass?.(this.lesson.id);
    }
  }

  observe(event, cat, data) {
    const {id, sequence, defend} = this.lesson;
    if (event === 'tech' && id === 'tech') return this.pass();
    if (event === 'block' || event === 'parry') {
      if (cat.id && (id === 'high' || id === 'low')) this.pass();
      else if (!cat.id) this.notice = this.index ? '被挡住了' : '';
      return;
    }
    if (event !== 'hit') return;
    if (cat.id) {
      this.notice = id === 'tech' ? '没拆开，再试一次。' : id === 'high' ? '需要站防，按住后退。' : '需要蹲防，按住下蹲和后退。';
      return;
    }
    const move = data.toss ? 'toss' : cat.state;
    if (cat.combo <= 1) this.history.length = 0;
    this.history.push(move);
    if (this.demo) {
      this.demoHits = this.history.length;
      this.demoDamage = (this.demoHits === 1 ? 0 : this.demoDamage) + data.damage;
    } else {
      this.hits = this.history.length;
      this.damage = (this.hits === 1 ? 0 : this.damage) + data.damage;
    }
    if (!this.index) {
      this.notice = '';
      return;
    }
    if (defend) {
      this.notice = '让陪练先出招，再防守。';
      return;
    }
    const prefix = this.history.join(' ');
    if (sequence) {
      this.progress = sequence.startsWith(prefix) ? this.history.length : 0;
      if (sequence === prefix) this.pass();
    } else if (move === id) {
      if (!cat.moves[move]?.beats || Duel.strike(cat).finisher) this.pass();
      return;
    }
    this.notice = this.progress ? '' : this.lesson.role && move==='sweep' ?
      '按快爪前先松开下蹲。' : '这一招不对，看看演示再试。';
  }

  guardDummy() {
    const bot = this.match.cats[1];
    bot.stationary = this.guard === 1 || this.guard === 2;
    if (!bot.stationary) return;
    bot.keys.clear();
    bot.keys.add(bot.face > 0 ? 'left' : 'right');
    if (this.guard === 2) bot.keys.add('down');
  }

  tap(id, ...keys) {
    if (!id) {
      this.demoKeys = keys;
      this.litUntil = this.age + 10;
    }
    for (const key of keys) this.match.input(id,key,true);
    for (const key of keys) this.match.input(id,key,false);
  }

  script() {
    const id = this.lesson.id, f = this.age;
    const [a,b] = this.match.cats;
    if (!this.index && this.guard === 3 && !b.y && !b.locked && f % 60 === 1) this.tap(1,'jump');
    if (this.lesson.defend) {
      if (f === 61) {
        if (id === 'tech') this.tap(1,'throw');
        if (id === 'high') this.tap(1,'jump');
        if (id === 'low') this.tap(1,'down','light');
        this.attempt = true;
      }
      if (f === 75 && id === 'high') this.tap(1,'light');
      if (this.demo && f === 62) {
        if (id === 'tech') this.tap(0,'throw');
        else {
          if (id === 'low') this.match.input(0,'down',true);
          this.match.input(0,a.face > 0 ? 'left' : 'right',true);
        }
      }
      return;
    }
    if (!this.demo) return;
    const moves = {J:'light', K:'heavy', L:'super', S:'down', W:'jump', U:'throw',
      前:a.face>0?'right':'left', 后:a.face>0?'left':'right'};
    const keys = this.lesson.keys.split(' ');
    if (this.match.freeze) return;
    if (this.lesson.role) {
      const key=keys[(f-20)/10];
      if (key) this.tap(0,moves[key]);
      return;
    }
    // Read the same contact window players see. Heavy startup varies by fighter.
    if (f === 20) this.tap(0,...keys[0].split('+').map(k => moves[k]));
    else if (id === 'dive' && f === 34) this.tap(0,'light');
    else if (this.lesson.sequence && !this.passed && this.progress && !a.buffer.length &&
      (Duel.canChase(a) || (a.frame >= 9 && a.connected >= 0))) this.tap(0,moves[keys[this.progress]]);
  }

  step() {
    this.age++;
    this.guardDummy();
    this.script();
    this.match.step();
    const cats = this.match.cats;
    for (const cat of cats) {
      cat.meter = 100;
      if (!cat.locked && !cat.y) cat.hp = cat.trailHp = 100;
    }
    if (!this.index) return;
    if (!this.lesson.defend && (cats[0].locked || cats[0].y)) this.attempt = true;
    if (!this.attempt) return;
    if (cats.some(c => c.locked || c.y || c.vy) || this.match.freeze) {
      this.rest = 0;
      return;
    }
    if (!this.passed && !this.notice) {
      this.notice = this.progress ? '连击中断，命中时就按下一招。' :
        this.lesson.defend ? '等陪练出招，试着挡下来。' : '没有打中，再试一次。';
    }
    if (++this.rest >= (this.demo ? 22 : 49)) this.reset(false,!this.demo);
  }
}

class PracticePanel {
  constructor(session, byId, isTouch, close) {
    this.session = session;
    this.el = byId;
    this.isTouch = isTouch;
    this.close = close;
    this.completed = new Set();
    const key = 'cat-duel.practice.' + session.style.kind;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]');
      for (const item of session.lessons.slice(1)) if (saved.includes(item.id)) this.completed.add(item.id);
    } catch { /* Progress stays in memory if storage is unavailable. */ }
    session.onPass = id => {
      this.completed.add(id);
      try { localStorage.setItem(key,JSON.stringify([...this.completed])); } catch {}
    };
    this.actions = {
      demo: () => { if (session.index) session.reset(!session.demo); },
      reverse: () => { session.reversed = !session.reversed; session.reset(); },
      resetPose: () => { session.hits = session.damage = 0; session.reset(); },
      nextMove: () => session.select(session.index % (session.lessons.length - 1) + 1)
    };
    for (const [id,action] of Object.entries(this.actions)) byId(id).onclick = () => {
      action();
      this.render();
    };
    byId('slow').onclick = () => {
      session.slow = !session.slow;
      byId('slow').setAttribute('aria-pressed', String(session.slow));
    };
    this.render();
  }

  shortcut(code) {
    const id = {KeyQ:'openBook',KeyV:'demo',KeyF:'reverse',KeyR:'resetPose',KeyE:'nextMove'}[code];
    if (!id) return false;
    this.el(id).click();
    return true;
  }

  destroy() {
    for (const id of Object.keys(this.actions)) this.el(id).onclick = null;
    this.el('slow').onclick = null;
    this.el('lessons').replaceChildren();
    const dummies = this.el('dummies');
    dummies.replaceChildren(dummies.firstElementChild);
  }

  keys(item) {
    const labels = this.isTouch() ? {S:'▼',W:'▲',J:'快',K:'重',L:'必杀',U:'投',A:'◀',D:'▶'} : {};
    const forward = this.el('book').hidden && !item.role ? this.session.match.cats[0].face > 0 : !this.session.reversed;
    if (this.isTouch() && item.id === 'low') return '<kbd aria-label="蹲防"><svg viewBox="0 0 32 32"><use href="#shield"/></svg></kbd>';
    return (item.keys || '').replaceAll('前',forward?'D':'A').replace('后',forward?'A':'D')
      .split('').map(k => k === '+' ? '+' : k === ' ' ? '→' : '<kbd>'+(labels[k] || k)+'</kbd>').join('');
  }

  open() {
    const p = this.session, el = this.el;
    el('book').hidden = false;
    el('bookProgress').textContent = p.style.name+'  ·  已完成 '+this.completed.size+' / '+(p.lessons.length-1);
    el('slow').setAttribute('aria-pressed', String(p.slow));
    el('lessons').replaceChildren(...p.lessons.map((lesson,index) => {
      const button = document.createElement('button');
      button.innerHTML = lesson.title + '<span>'+(index ? this.keys(lesson) : '无限能量')+'</span>';
      button.setAttribute('aria-pressed', String(index === p.index));
      button.dataset.num = index ? String(index).padStart(2,'0') : '∞';
      if(lesson.role) button.dataset.role=lesson.role;
      if (this.completed.has(lesson.id)) {
        button.classList.add('cleared');
        button.setAttribute('aria-label', lesson.title+' 已完成');
      }
      button.onclick = () => { p.select(index); this.close(); };
      return button;
    }));
    const dummies = el('dummies');
    dummies.replaceChildren(dummies.firstElementChild,...p.dummies.map((name,index) => {
      const button = document.createElement('button');
      button.textContent = name;
      button.setAttribute('aria-pressed', String(index === p.dummy));
      button.onclick = () => { p.dummy = index; p.select(0); this.close(); };
      return button;
    }));
    el('lessons').children[p.index].focus({preventScroll:true});
  }

  render() {
    const p = this.session, el = this.el, a = p.match.cats[0];
    const text = (id,value) => {
      if (el(id).textContent !== String(value)) el(id).textContent = value;
    };
    const hint = p.hint;
    const mode = p.demo ? 'demo' : p.passed ? 'pass' : hint.endsWith('！') ? 'cue' : '';
    if (el('dojo').dataset.state !== mode) el('dojo').dataset.state = mode;
    text('mastery',p.style.name+' · '+this.completed.size+' / '+(p.lessons.length-1));
    text('moveTitle',p.lesson.title);
    text('coach',(p.age<155 && !p.attempt) || hint!==p.lesson.hint ? hint : '');
    text('coachTag',p.demo ? '半速演示' : !p.index ? (p.slow?'半速':'') :
      (p.slow?'半速  ':'')+(p.wins?'✓ ×'+p.wins:''));
    text('hitCount',p.demo ? p.demoHits : p.hits);
    text('damage',p.demo ? p.demoDamage : p.damage);
    el('demo').hidden = !p.index;
    const demoText = p.demo ? '停止' : '演示';
    const label = el('demo').lastElementChild;
    if (label.textContent !== demoText) label.textContent = demoText;
    const motion=!!p.lesson.role;
    const key = [p.index,motion?p.reversed:a.face,this.isTouch()].join('/');
    if (key !== this.lastKey) {
      this.lastKey = key;
      el('command').innerHTML = this.keys(p.lesson);
    }
    const codes = {A:'left',D:'right',S:'down',W:'jump',J:'light',K:'heavy',U:'throw',L:'super'};
    const keys = p.lesson.keys?.replaceAll('前',a.face>0?'D':'A').replace('后',a.face>0?'A':'D').replace(/[+ ]/g,'');
    const count=motion ? (a.state===p.lesson.id ? keys.length : Duel.skillProgress(a,p.match.tick,p.lesson.id)) : p.progress;
    [...el('command').children].forEach((kbd,i) => {
      const key = codes[keys[i]];
      const lit = a.keys.has(key) || (p.age < p.litUntil && p.demoKeys.includes(key));
      kbd.classList.toggle('done',p.passed || i<count);
      const ready=motion && i===keys.length-1 && Duel.motionReady(a,p.match.tick,key)===p.lesson.id;
      kbd.classList.toggle('down',motion ? ready : lit && (!p.lesson.sequence || i === p.progress));
    });
  }
}
