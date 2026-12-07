(function (root) {
  "use strict";

  var AudioCtx = root.AudioContext || root.webkitAudioContext;
  var ctx = null;
  var sharedNoiseBuf = null;
  var silentBuf = null;
  var enabled = true;
  var lastWhooshAt = 0;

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
        // Ignore Safari resume error outside gesture
      }
    }
    if (!sharedNoiseBuf && ctx) {
      try {
        var len = Math.max(1024, Math.floor(ctx.sampleRate * 0.3));
        sharedNoiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = sharedNoiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        silentBuf = ctx.createBuffer(1, 1, 22050);
      } catch (e) {
        // Ignore buffer init error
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
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.14, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, bandFreq, qVal, vol, delay) {
    var c = ensureCtx();
    if (!c || !sharedNoiseBuf) return;
    var t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = sharedNoiseBuf;
    var filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(bandFreq || 1300, t0);
    filter.Q.value = qVal || 1.3;
    var gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0, 0, Math.min(0.29, dur + 0.01));
  }

  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  root.ClayFruitSound = {
    isEnabled: function () {
      return enabled;
    },
    setEnabled: function (val) {
      enabled = Boolean(val);
      if (!enabled && root.speechSynthesis) {
        try {
          root.speechSynthesis.cancel();
        } catch (e) {
          // Ignore
        }
      }
    },
    unlock: unlock,
    toss: function (count) {
      var n = Math.min(3, count || 1);
      for (var i = 0; i < n; i++) {
        tone(185 + i * 24, 330 + i * 32, 0.11, "sine", 0.045, i * 0.05);
      }
    },
    whoosh: function (intensity) {
      var now = performance.now();
      if (now - lastWhooshAt < 65) return;
      lastWhooshAt = now;
      var p = Math.min(1.4, Math.max(0.5, intensity || 1));
      noiseBurst(0.09, 980 + 520 * p, 1.4, 0.08 * p, 0);
    },
    slice: function (comboIndex) {
      var idx = Math.min(SCALE.length - 1, Math.max(0, comboIndex || 0));
      var base = SCALE[idx];
      // Tactile soft-clay snap + wet jelly squish + bright marimba harmonic!
      noiseBurst(0.075, 1950, 1.0, 0.15, 0);
      tone(base * 0.55, base * 1.18, 0.11, "triangle", 0.16, 0);
      tone(base * 1.5, base * 2.0, 0.08, "sine", 0.08, 0.015);
    },
    comboBlitz: function (count) {
      var steps = Math.min(5, Math.max(3, count));
      for (var i = 0; i < steps; i++) {
        tone(SCALE[(i + 2) % SCALE.length], SCALE[(i + 2) % SCALE.length] * 1.02, 0.18, "triangle", 0.12, i * 0.045);
      }
    },
    freezeActivate: function () {
      var notes = [1046.5, 1318.5, 1568.0, 2093.0];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 0.99, 0.28, "sine", 0.11, i * 0.055);
      }
    },
    frenzyActivate: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.04, 0.22, "triangle", 0.13, i * 0.05);
      }
    },
    giantAppear: function () {
      tone(150, 390, 0.28, "triangle", 0.16, 0);
      tone(220, 523.25, 0.26, "sine", 0.13, 0.08);
    },
    giantExplode: function () {
      noiseBurst(0.22, 1450, 0.85, 0.22, 0);
      var chord = [523.25, 659.25, 783.99, 1046.5, 1568.0];
      for (var i = 0; i < chord.length; i++) {
        tone(chord[i], chord[i] * 1.03, 0.36, "triangle", 0.13, i * 0.045);
      }
    },
    puffBomb: function (isGameOver) {
      // Goofy comical sneeze/puff sound ("噗噜——阿嚏！") — funny, never scary!
      noiseBurst(0.18, 560, 0.9, 0.17, 0);
      tone(320, 115, 0.26, "sawtooth", 0.10, 0);
      tone(440, 175, 0.22, "triangle", 0.12, 0.11);
      if (isGameOver) {
        tone(260, 130, 0.34, "sine", 0.12, 0.22);
      }
    },
    heartLost: function () {
      tone(392, 261.6, 0.22, "triangle", 0.12, 0);
    },
    roundFinish: function () {
      var chord = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < chord.length; i++) {
        tone(chord[i], chord[i], 0.36, "triangle", 0.13, i * 0.075);
      }
    },
    bookUnlock: function () {
      var notes = [783.99, 1046.5, 1318.5, 1568.0];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.02, 0.22, "sine", 0.10, i * 0.05);
      }
    },
    bookTap: function (high) {
      tone(high ? 783.99 : 587.33, high ? 1046.5 : 783.99, 0.09, "triangle", 0.10, 0);
    },
    stopSpeech: function () {
      if (root.speechSynthesis) {
        try {
          root.speechSynthesis.cancel();
        } catch (e) {
          // Ignore
        }
      }
    },
    speak: function (text, lang) {
      if (!enabled || !text) return;
      unlock();
      if (typeof root.speechSynthesis === "undefined" || typeof root.SpeechSynthesisUtterance === "undefined") {
        tone(659.25, 880.0, 0.14, "triangle", 0.12, 0);
        return;
      }
      try {
        root.speechSynthesis.cancel();
        var utter = new root.SpeechSynthesisUtterance(text);
        var targetLang = lang || "zh-CN";
        utter.lang = targetLang;
        utter.rate = targetLang.indexOf("en") === 0 ? 0.88 : 0.86;
        utter.pitch = 1.06;
        var voices = root.speechSynthesis.getVoices ? root.speechSynthesis.getVoices() : [];
        var prefix = targetLang.slice(0, 2).toLowerCase();
        for (var i = 0; i < voices.length; i++) {
          var vLang = (voices[i].lang || "").toLowerCase();
          if (vLang === targetLang.toLowerCase()) {
            utter.voice = voices[i];
            break;
          }
          if (!utter.voice && vLang.indexOf(prefix) === 0) {
            utter.voice = voices[i];
          }
        }
        if (root.speechSynthesis.paused) {
          root.speechSynthesis.resume();
        }
        root.speechSynthesis.speak(utter);
      } catch (e) {
        tone(659.25, 880.0, 0.14, "triangle", 0.12, 0);
      }
    },
  };
})(typeof self !== "undefined" ? self : this);
