(function (root) {
  "use strict";

  var AudioCtx = root.AudioContext || root.webkitAudioContext;
  var ctx = null;
  var sharedNoiseBuf = null;
  var silentBuf = null;
  var enabled = true;
  var lastChugAt = 0;
  var lastDigAt = 0;
  var lastSonarAt = 0;

  function ensureCtx() {
    if (!enabled || !AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        ctx.resume();
      } catch (e) {
        // Ignore outside gesture
      }
    }
    if (!sharedNoiseBuf && ctx) {
      try {
        var len = Math.max(2048, Math.floor(ctx.sampleRate * 0.55));
        sharedNoiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = sharedNoiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        silentBuf = ctx.createBuffer(1, 1, 22050);
      } catch (e) {
        // Ignore
      }
    }
    return ctx;
  }

  function unlock() {
    var c = ensureCtx();
    if (!c || c.state === "running") return;
    try {
      c.resume();
      if (silentBuf) {
        var src = c.createBufferSource();
        src.buffer = silentBuf;
        src.connect(c.destination);
        src.start(0);
      }
    } catch (e) {
      // Ignore
    }
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  function noise(dur, bandFreq, qVal, vol, delay, filterType) {
    var c = ensureCtx();
    if (!c || !sharedNoiseBuf) return;
    var t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = sharedNoiseBuf;
    var filter = c.createBiquadFilter();
    filter.type = filterType || "bandpass";
    filter.frequency.setValueAtTime(bandFreq || 900, t0);
    filter.Q.value = qVal || 1.2;
    var gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0, 0, Math.min(0.54, dur + 0.02));
  }

  root.DiggerValleySound = {
    isEnabled: function () {
      return enabled;
    },
    setEnabled: function (val) {
      enabled = Boolean(val);
    },
    unlock: unlock,

    engineStep: function () {
      var now = performance.now();
      if (now - lastChugAt < 145) return;
      lastChugAt = now;
      tone(88, 66, 0.09, "triangle", 0.04, 0);
      noise(0.05, 300, 1.3, 0.025, 0, "lowpass");
    },

    // Juicy Donkey Kong Bananza rock/turf chunk carving crunch!
    digChunk: function (matId, combo) {
      var now = performance.now();
      if (now - lastDigAt < 65) return;
      lastDigAt = now;
      var step = Math.min(8, combo || 0);
      var pitch = 1 + step * 0.055;
      if (matId === 2) {
        // Sand whoosh
        noise(0.16, 2100 * pitch, 0.85, 0.11, 0);
        tone(220 * pitch, 310 * pitch, 0.10, "triangle", 0.06, 0);
      } else if (matId === 4) {
        // Gold vein crisp crunch + sparkle!
        noise(0.15, 1100, 1.2, 0.12, 0);
        tone(155 * pitch, 82, 0.12, "triangle", 0.13, 0);
        this.goldChime(step);
      } else {
        // Chunky sculpted terracotta rock punch + crackle!
        tone(150 * pitch, 64, 0.13, "triangle", 0.15, 0);
        noise(0.14, 720 * pitch, 1.05, 0.14, 0);
        tone(310 * pitch, 460 * pitch, 0.07, "sine", 0.06, 0.03);
      }
    },

    goldChime: function (combo) {
      var scale = [659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98];
      var base = scale[(combo || 0) % scale.length];
      tone(base, base * 1.02, 0.18, "sine", 0.095, 0);
      tone(base * 1.5, base * 1.52, 0.16, "triangle", 0.065, 0.04);
    },

    // Seismic Donkey Kong Bananza SMASH blast!
    smashBlast: function () {
      tone(140, 34, 0.36, "sawtooth", 0.18, 0);
      tone(98, 28, 0.42, "triangle", 0.22, 0);
      noise(0.38, 420, 0.7, 0.22, 0, "lowpass");
      noise(0.28, 1650, 0.9, 0.15, 0.03, "bandpass");
      // Bright banana-gold heroic ring out
      tone(523.25, 783.99, 0.22, "triangle", 0.11, 0.06);
      tone(1046.5, 1318.5, 0.26, "sine", 0.09, 0.12);
    },

    smashReady: function () {
      tone(523.25, 523.25, 0.12, "triangle", 0.10, 0);
      tone(659.25, 659.25, 0.12, "triangle", 0.10, 0.07);
      tone(783.99, 1046.5, 0.24, "sine", 0.12, 0.14);
    },

    hardRockBounce: function () {
      tone(920, 620, 0.09, "triangle", 0.13, 0);
      tone(480, 360, 0.12, "sawtooth", 0.07, 0.04);
      noise(0.08, 2600, 2.2, 0.09, 0);
    },

    buildSplat: function () {
      tone(180, 280, 0.10, "sine", 0.12, 0);
      tone(240, 140, 0.13, "triangle", 0.11, 0.02);
      noise(0.11, 520, 1.0, 0.10, 0, "lowpass");
    },

    crystalFree: function (found) {
      var shift = 1 + Math.min(4, found || 0) * 0.06;
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i] * shift, notes[i] * shift * 1.01, 0.28, i % 2 === 0 ? "triangle" : "sine", 0.11, i * 0.055);
      }
    },

    sonarPing: function (proximity, force) {
      var now = performance.now();
      var interval = 2400 - Math.min(1, Math.max(0, proximity || 0)) * 800;
      if (!force && now - lastSonarAt < interval) return;
      lastSonarAt = now;
      var freq = 720 + (proximity || 0) * 340;
      var vol = force ? 0.055 : 0.034;
      tone(freq, freq * 1.04, 0.20, "sine", vol, 0);
      tone(freq * 1.5, freq * 1.52, 0.15, "sine", vol * 0.55, 0.06);
    },

    treePop: function () {
      tone(290, 540, 0.11, "triangle", 0.10, 0);
      noise(0.16, 1800, 0.9, 0.09, 0.03);
    },

    waterRush: function () {
      noise(0.42, 1250, 0.7, 0.13, 0);
      tone(392, 587.33, 0.22, "sine", 0.09, 0.06);
      tone(523.25, 783.99, 0.25, "sine", 0.09, 0.16);
    },

    duckQuack: function () {
      tone(620, 420, 0.09, "sawtooth", 0.065, 0);
      tone(660, 440, 0.10, "sawtooth", 0.065, 0.14);
    },

    trainWhistle: function () {
      tone(523.25, 518, 0.24, "triangle", 0.11, 0);
      tone(659.25, 654, 0.24, "sine", 0.09, 0);
      tone(523.25, 520, 0.34, "triangle", 0.11, 0.28);
      tone(659.25, 655, 0.34, "sine", 0.09, 0.28);
    },

    trainStopHonk: function () {
      tone(340, 290, 0.15, "sawtooth", 0.075, 0);
      tone(275, 220, 0.20, "sawtooth", 0.075, 0.17);
    },

    toolSwap: function () {
      tone(440, 660, 0.085, "triangle", 0.09, 0);
    },

    undo: function () {
      tone(520, 360, 0.10, "sine", 0.08, 0);
    },

    // Smooth dozer blade cut-and-fill road compacting sweep + bright wood confirmation chime!
    gradeSweep: function (completedRatio) {
      tone(92, 138, 0.24, "triangle", 0.13, 0);
      noise(0.26, 480, 0.9, 0.13, 0, "lowpass");
      noise(0.18, 1350, 1.1, 0.08, 0.05, "bandpass");
      if ((completedRatio || 1) >= 0.95) {
        tone(523.25, 659.25, 0.16, "triangle", 0.10, 0.10);
        tone(783.99, 1046.5, 0.20, "sine", 0.09, 0.18);
      } else {
        tone(392, 440, 0.15, "triangle", 0.09, 0.10);
      }
    },

    // Heroic Bananza Golden Drill-Dash turbine rev + cascading rock-shatter roar!
    drillDash: function () {
      tone(150, 420, 0.32, "sawtooth", 0.15, 0);
      tone(110, 48, 0.44, "triangle", 0.20, 0.04);
      noise(0.42, 520, 0.75, 0.20, 0, "lowpass");
      noise(0.34, 1850, 1.0, 0.14, 0.06, "bandpass");
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.03, 0.20, "triangle", 0.095, 0.08 + i * 0.055);
      }
    },

    // Gentle hydraulic boom extension cue so kids hear & watch the arm reach out before biting rock
    scoopStart: function () {
      tone(210, 285, 0.13, "sine", 0.055, 0);
      noise(0.08, 950, 1.6, 0.032, 0.01, "bandpass");
    },

    // Paleontology Museum Discovery Fanfare (warm marimba + sparkling harp arpeggio!)
    fossilFound: function () {
      var notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.012, 0.36, i < 3 ? "triangle" : "sine", 0.115, i * 0.062);
      }
      tone(196.0, 293.66, 0.34, "triangle", 0.09, 0);
    },

    // Wooden waterwheel paddle splash & cheerful wooden clack
    waterwheelTurn: function () {
      tone(320, 440, 0.11, "triangle", 0.075, 0);
      noise(0.24, 1500, 0.85, 0.075, 0.02, "bandpass");
      tone(587.33, 659.25, 0.16, "sine", 0.065, 0.08);
    },

    // Chunky mossy quarry boulder rolling thud & rumble
    boulderThud: function (intensity) {
      var g = Math.min(1.2, Math.max(0.35, intensity || 0.8));
      tone(112, 46, 0.20, "triangle", 0.16 * g, 0);
      noise(0.18, 360, 0.8, 0.14 * g, 0, "lowpass");
    },

    // Mechanical wooden pressure-switch latch + golden cache chime!
    switchTrigger: function () {
      tone(180, 115, 0.12, "square", 0.09, 0);
      tone(523.25, 523.25, 0.20, "triangle", 0.12, 0.07);
      tone(659.25, 659.25, 0.22, "triangle", 0.12, 0.14);
      tone(1046.5, 1055.0, 0.42, "sine", 0.13, 0.22);
    },

    // Dreamy chime whoosh when shifting storybook atmosphere / weather
    atmosphereShift: function () {
      noise(0.22, 1600, 1.2, 0.045, 0, "bandpass");
      tone(523.25, 659.25, 0.24, "sine", 0.075, 0.02);
      tone(783.99, 1046.5, 0.28, "triangle", 0.070, 0.09);
    },

    // Tactile wooden latch + bright confirmation chime for saving/loading 3D Sandbox Blueprints
    blueprintSave: function () {
      tone(392.0, 523.25, 0.14, "triangle", 0.10, 0);
      tone(659.25, 783.99, 0.18, "triangle", 0.10, 0.08);
      tone(1046.5, 1046.5, 0.26, "sine", 0.11, 0.16);
    },

    levelWin: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.01, 0.34, "triangle", 0.12, i * 0.08);
      }
    },
  };
})(typeof self !== "undefined" ? self : this);
