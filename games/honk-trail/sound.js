(function (root) {
  "use strict";

  var ctx = null;
  var master = null;
  var ambientGain = null;
  var muted = false;
  var started = false;
  var MUTE_KEY = "clayplay.honktrail.muted";

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.82;
    master.connect(ctx.destination);
    return ctx;
  }

  function noiseBuffer(seconds) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06;
      d[i] = last * 2.2;
    }
    return buf;
  }

  function startAmbient() {
    if (!ctx || started) return;
    started = true;
    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.0;
    ambientGain.connect(master);

    // soft high mountain wind
    var wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer(3.2);
    wind.loop = true;
    var windFilter = ctx.createBiquadFilter();
    windFilter.type = "lowpass";
    windFilter.frequency.value = 620;
    windFilter.Q.value = 0.4;
    var windGain = ctx.createGain();
    windGain.gain.value = 0.16;
    wind.connect(windFilter).connect(windGain).connect(ambientGain);
    wind.start();

    // slow breathing of the wind
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(windGain.gain);
    lfo.start();

    // fountain trickle
    var water = ctx.createBufferSource();
    water.buffer = noiseBuffer(2.4);
    water.loop = true;
    water.playbackRate.value = 1.35;
    var wf = ctx.createBiquadFilter();
    wf.type = "bandpass";
    wf.frequency.value = 2100;
    wf.Q.value = 0.8;
    var wg = ctx.createGain();
    wg.gain.value = 0.055;
    water.connect(wf).connect(wg).connect(ambientGain);
    water.start();

    var t = ctx.currentTime;
    ambientGain.gain.setValueAtTime(0.0001, t);
    ambientGain.gain.linearRampToValueAtTime(1.0, t + 1.6);
  }

  function init() {
    var ac = ensure();
    if (!ac) return;
    if (ac.state === "suspended") {
      try { ac.resume(); } catch (e) {}
    }
    startAmbient();
  }

  function tone(opts) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (opts.delay || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.f0, t0);
    if (opts.f1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.f1), t0 + (opts.glide || opts.dur));
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.2, t0 + (opts.attack || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    var node = osc;
    if (opts.filter) {
      var f = ctx.createBiquadFilter();
      f.type = opts.filter;
      f.frequency.value = opts.filterFreq || 1000;
      f.Q.value = opts.q || 0.7;
      osc.connect(f);
      node = f;
    }
    node.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.03);
  }

  function noiseBurst(opts) {
    if (!ctx || muted) return;
    var t0 = ctx.currentTime + (opts.delay || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(opts.dur + 0.05);
    var f = ctx.createBiquadFilter();
    f.type = opts.filter || "bandpass";
    f.frequency.setValueAtTime(opts.f0 || 1200, t0);
    if (opts.f1) f.frequency.exponentialRampToValueAtTime(opts.f1, t0 + opts.dur);
    f.Q.value = opts.q || 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.2, t0 + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    src.connect(f).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + opts.dur + 0.03);
  }

  var api = {
    init: init,
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
      if (master) master.gain.value = muted ? 0 : 0.82;
    },
    toggle: function () {
      api.setMuted(!muted);
      return muted;
    },
    honk: function (streak=0) {
      if (!ctx || muted) return;
      // grumpy goose: two brassy syllables with a bent pitch
      tone({ type: "sawtooth", f0: 250+streak*24, f1: 210+streak*11, glide: 0.26, dur: 0.30, vol: 0.26, filter: "lowpass", filterFreq: 1500 });
      tone({ type: "square", f0: 124, f1: 106, glide: 0.26, dur: 0.28, vol: 0.08, filter: "lowpass", filterFreq: 900 });
      tone({ type: "sawtooth", f0: 310+streak*18, f1: 240+streak*9, glide: 0.24, dur: 0.26, vol: 0.22, delay: 0.20-streak*.027, filter: "lowpass", filterFreq: 1700 });
      noiseBurst({ dur: 0.16, f0: 1400, f1: 600, vol: 0.06, delay: 0.02 });
    },
    hiss: function(){noiseBurst({dur:.56,f0:4200,f1:1800,vol:.115,attack:.055});},
    wings: function(){noiseBurst({dur:.32,f0:860,f1:190,vol:.14});},
    clatter: function(){[990,586,1340].forEach((f,i)=>tone({f0:f,vol:.09,dur:.22,delay:.085*i}));},
    petal0: function(){tone({f0:392,vol:.19,dur:.58});},
    petal1: function(){tone({f0:493.88,vol:.19,dur:.58});},
    petal2: function(){tone({f0:587.33,vol:.19,dur:.58});},
    chime: function(){[660,990,1320].forEach((f,i)=>tone({f0:f,vol:.11,dur:.85,delay:.08*i}));},
    echo: function(){for(let i=1;i<=2;i++)tone({f0:350,f1:225,dur:.34,vol:.16/i,delay:.48*i,type:'triangle'});},
    music: function(area,beat,chase,rain){
      if(!ctx||muted)return;
      if(chase)tone({type:'triangle',f0:[196,294,233,392,196,294,220,330][beat%8],dur:.19,vol:.082});
      else if(beat%4===0)tone({f0:[392,440,523,587,659,784][(area+beat/4)%6],dur:.84,vol:.035});
      if(beat%8===0){
        if(area===5)api.chirp();
        if(area===2)noiseBurst({dur:.64,f0:2700,f1:610,vol:.048});
        if(area===6||rain)noiseBurst({dur:1.56,f0:rain?3200:820,f1:620,vol:.066});
      }
    },
    step: function (alt,surface) {
      if(surface==='water'){noiseBurst({dur:.15,f0:1050,f1:295,vol:.076});return;}
      if(surface==='wood'){tone({f0:154,f1:95,dur:.1,vol:.064,type:'triangle'});return;}
      if(surface==='stone'){tone({f0:423,f1:172,dur:.061,vol:.038});return;}
      noiseBurst({ dur: 0.055, f0: alt ? 260 : 210, f1: 110, vol: 0.055, filter: "lowpass", q: 1.2 });
    },
    pick: function () {
      tone({ type: "triangle", f0: 540, f1: 860, dur: 0.14, vol: 0.15, glide: 0.08 });
      noiseBurst({ dur: 0.07, f0: 2200, vol: 0.05 });
    },
    drop: function () {
      noiseBurst({ dur: 0.14, f0: 900, f1: 380, vol: 0.06 });
    },
    splash: function () {
      noiseBurst({ dur: 0.42, f0: 1700, f1: 420, vol: 0.20, attack: 0.008 });
      noiseBurst({ dur: 0.26, f0: 700, f1: 250, vol: 0.10, delay: 0.03 });
      tone({ type: "sine", f0: 420, f1: 180, dur: 0.16, vol: 0.12 });
      tone({ type: "sine", f0: 640, f1: 240, dur: 0.14, vol: 0.06, delay: 0.08 });
    },
    stamp: function () {
      tone({ type: "sine", f0: 190, f1: 110, dur: 0.16, vol: 0.2 });
      noiseBurst({ dur: 0.09, f0: 700, f1: 240, vol: 0.09, filter: "lowpass" });
      tone({ type: "triangle", f0: 784, dur: 0.16, vol: 0.09, delay: 0.08 });
      tone({ type: "triangle", f0: 1046, dur: 0.20, vol: 0.085, delay: 0.15 });
    },
    baa: function () {
      if (!ctx || muted) return;
      // wobbly sheep bleat
      var t0 = ctx.currentTime;
      var osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(330, t0);
      osc.frequency.linearRampToValueAtTime(290, t0 + 0.36);
      var vib = ctx.createOscillator();
      vib.frequency.value = 11;
      var vibGain = ctx.createGain();
      vibGain.gain.value = 18;
      vib.connect(vibGain).connect(osc.frequency);
      var filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = 950;
      filt.Q.value = 1.1;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.13, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
      osc.connect(filt).connect(g).connect(master);
      osc.start(t0); vib.start(t0);
      osc.stop(t0 + 0.46); vib.stop(t0 + 0.46);
    },
    chirp: function () {
      tone({ type: "sine", f0: 1300, f1: 1900, dur: 0.09, vol: 0.06, glide: 0.06 });
      tone({ type: "sine", f0: 1500, f1: 2100, dur: 0.08, vol: 0.05, delay: 0.11, glide: 0.05 });
    },
    happy: function () {
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (f, i) {
        tone({ type: "triangle", f0: f, dur: 0.24, vol: 0.13, delay: i * 0.11 });
      });
    },
  };

  root.HonkSound = api;
})(window);
