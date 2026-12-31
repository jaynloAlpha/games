const Sound = (() => {
  let context, noise, master;
  let enabled = true;
  function unlock() {
    if (!window.AudioContext || !enabled) return;
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      master = context.createGain();
      master.gain.value = .54;
      const limit = context.createDynamicsCompressor();
      limit.threshold.value = -10;
      limit.ratio.value = 5;
      master.connect(limit).connect(context.destination);
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function play(event, cat, data = {}) {
    if (!enabled || !context) return;
    const t0 = context.currentTime;
    const heavy = data.heavy;
    const pan = context.createStereoPanner();
    pan.pan.value = cat ? (cat.x - 640) / 1100 : 0;
    pan.connect(master);
    // Short noise transients give the slap its edge. Frequency sweeps carry its weight.
    function layer(type, start, end, seconds, gain, delay = 0, attack = .002) {
      const t = t0 + delay;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(.0001, t);
      envelope.gain.linearRampToValueAtTime(gain, t + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + seconds);
      envelope.connect(pan);
      let source, pitch;
      if (type === 'noise') {
        source = context.createBufferSource();
        source.buffer = noise;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = .72;
        source.connect(filter).connect(envelope);
        pitch = filter.frequency;
      } else {
        source = context.createOscillator();
        source.type = type;
        source.connect(envelope);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(start, t);
      pitch.exponentialRampToValueAtTime(end, t + seconds * .72);
      source.start(t);
      source.stop(t + seconds);
    }
    function mew() {
      const base = 385 * cat.style.tempo;
      for (let i = 1; i < 5; i++) {
        const voice = context.createOscillator();
        const volume = context.createGain();
        voice.frequency.setValueAtTime(base * i, t0 + .045);
        voice.frequency.exponentialRampToValueAtTime(base * i * 1.5, t0 + .115);
        voice.frequency.exponentialRampToValueAtTime(base * i * .72, t0 + .33);
        volume.gain.setValueAtTime(.0001, t0 + .045);
        volume.gain.linearRampToValueAtTime(.15 / i, t0 + .096);
        volume.gain.exponentialRampToValueAtTime(.001, t0 + .34);
        voice.connect(volume).connect(pan);
        voice.start(t0 + .045);
        voice.stop(t0 + .35);
      }
    }
    switch (event) {
      case 'catch':
        layer('noise',1100,360,.12,.65);
        layer('triangle',295,103,.16,.61);
        break;
      case 'heave':
        layer('noise',311,2880,.29,.51);
        layer('sine',103,236,.21,.48);
        break;
      case 'tech':
        layer('noise',470,3200,.23,.7);
        layer('triangle',1360,559,.32,.29);
        break;
      case 'hit': {
        const pitch = .91 + Math.random() * .18;
        layer('noise', 3700, 670, .105, 1.2);
        layer('triangle', 355 * pitch, 63, heavy ? .31 : .16, .82);
        layer('sine', heavy ? 160 : 219, heavy ? 33 : 62, heavy ? .49 : .22, 1.4);
        layer('noise', 1150, 260, heavy ? .46 : .21, .84, .018);
        if (heavy) {
          if(data.final || data.toss) {
            const k=cat.style.tempo;
            layer('sine',117*k,30,.68,.87,.06);
            layer('noise',860*k,153,.55,.58,.105);
            if(data.final)layer('noise',3490,490*k,.38,.44,.34);
          }
          layer('noise', 5800, 1400, .18, .5, .043);
          layer('sine', 97, 38, .42, .7, .063);
          mew();
        }
        break;
      }
      case 'parry':
      case 'armor':
      case 'block':
        layer('noise', 5200, 1200, .16, .67);
        layer('triangle', 660, 309, .12, .6);
        layer('sine', 1410, 1402, .33, .24);
        if (event === 'parry') layer('sine', 2130, 2100, .58, .18, .038);
        break;
      case 'swing':
        layer('noise', heavy ? 600 : 1320, 5600, heavy ? .24 : .14, .42, 0, .032);
        layer('noise', 3200, 250, heavy ? .31 : .18, .61, .02, .015);
        break;
      case 'jump':
      case 'dash':
        layer('noise', 360, 1850, .23, .34, 0, .018);
        break;
      case 'chase':
        layer('noise',380,4200,.24,.48,0,.034);
        layer('triangle',240,1160,.19,.31,.009,.02);
        break;
      case 'bounce':
      case 'wall':
        layer('sine',178,38,.30,.96);
        layer('noise',1570,220,.18,.79);
        if(event==='wall') layer('triangle',910,149,.24,.29,.02);
        break;
      case 'land':
        layer('noise', 530, 220, .17, .58);
        layer('sine', 125, 52, .15, .45);
        break;
      case 'skill': {
        const {kind,tempo}=cat.style;
        const move=cat.moves[cat.state], charge=move.start/60;
        if(move.form==='dart') {
          layer('noise',1500,5800,.095,.34);
          break;
        }
        if(move.form==='upper') layer('triangle',149,1070,charge+.08,.21);
        if(move.form==='pounce') layer('sine',206,51,charge,.52);
        if(move.form==='riposte') layer('noise',2800,230,charge*.56,.52);
        layer('noise',440*tempo,3100*tempo,charge,.39,0,charge*.4);
        if(kind==='tank'||kind==='tiger') layer('sine',130,47,charge+.09,.64);
        else if(kind==='volt'||kind==='snow') layer('triangle',1640,320,charge,.16);
        else layer('triangle',190*tempo,680*tempo,.16,.22);
        break;
      }
      case 'art': {
        const pitch=cat.style.tempo;
        layer('noise',480*pitch,3200*pitch,.17,.32);
        layer('triangle',280*pitch,1150*pitch,.22,.32,.015);
        if (cat.style.art.beats.length===1) layer('sine',148,46,.26,.54);
        break;
      }
      case 'super':
        layer('triangle', 185*cat.style.tempo, 1120*cat.style.tempo, .58, .34, 0, .12);
        layer('noise', 430, 3500*cat.style.tempo, .57, .52, 0, .125);
        mew();
        break;
      case 'finish':
        layer('sine', 90, 32, .8, .92, .2);
        layer('noise', 1500, 120, .86, .74, .2);
        break;
      case 'go':
      case 'round':
        layer('noise', 680, 143, .36, .9);
        layer('sine', 170, 47, .55, 1);
        if (event === 'go') {
          for (const freq of [649, 984, 1460]) layer('sine', freq, freq * .99, .8, .18);
        }
        break;
      case 'click':
        layer('triangle', 710, 430, .12, .28);
        layer('noise', 2400, 680, .07, .24);
        break;
    }
  }
  function toggle() {
    enabled = !enabled;
    unlock();
    if (master) master.gain.value = enabled ? .54 : 0;
    play('click');
    return enabled;
  }
  return { play, toggle, unlock };
})();
