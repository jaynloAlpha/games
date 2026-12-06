(function () {
  "use strict";

  var ctx = null;
  var noiseBuf = null;
  var silentBuf = null;
  var enabled = true;
  var unlocked = false;
  var lastDigAt = 0;
  var lastBubbleAt = 0;
  var lastWhooshAt = 0;

  function ensureCtx() {
    if (!enabled) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        var p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {
        // Ignore Safari resume race
      }
    }
    if (!silentBuf && ctx) {
      silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
    }
    if (!noiseBuf && ctx) {
      var sr = ctx.sampleRate || 44100;
      var len = Math.floor(sr * 0.35);
      noiseBuf = ctx.createBuffer(1, len, sr);
      var data = noiseBuf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = (last + 0.12 * white) / 1.12;
        data[i] = last * 2.4;
      }
    }
    return ctx;
  }

  function unlock() {
    var c = ensureCtx();
    if (!c) return;
    if (!unlocked || c.state === "suspended" || c.state === "interrupted") {
      try {
        // iOS 12–14 Safari requires playing a short buffer inside a direct touch gesture
        var src = c.createBufferSource();
        src.buffer = silentBuf;
        src.connect(c.destination);
        if (src.start) src.start(0);
        else if (src.noteOn) src.noteOn(0);
        unlocked = true;
      } catch (e) {
        // Ignore
      }
    }
  }

  function tone(freq, endFreq, dur, type, gainPeak, delay) {
    var c = ensureCtx();
    if (!c || c.state === "suspended" || c.state === "interrupted") return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.12, t0 + Math.min(0.018, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(filterFreq, q, dur, gainPeak, delay) {
    var c = ensureCtx();
    if (!c || !noiseBuf || c.state === "suspended" || c.state === "interrupted") return;
    var t0 = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    var filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.setValueAtTime(q || 1.8, t0);
    var gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.08, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // Unlock iPadOS Safari audio on first touch/click anywhere in document
  ["touchstart", "touchend", "pointerdown", "mousedown"].forEach(function (evName) {
    document.addEventListener(
      evName,
      function () {
        if (enabled) unlock();
      },
      { passive: true }
    );
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && ctx && enabled && (ctx.state === "suspended" || ctx.state === "interrupted")) {
      unlocked = false;
    }
  });

  window.TideSound = {
    setEnabled: function (val) {
      enabled = Boolean(val);
    },
    isEnabled: function () {
      return enabled;
    },
    unlock: unlock,
    dig: function () {
      var now = performance.now();
      if (now - lastDigAt < 68) return;
      lastDigAt = now;
      var pitch = 950 + Math.random() * 420;
      noiseBurst(pitch, 2.2, 0.075, 0.055, 0);
    },
    gateOpen: function () {
      tone(340, 520, 0.11, "triangle", 0.13, 0);
      tone(520, 780, 0.14, "sine", 0.1, 0.04);
      noiseBurst(640, 1.2, 0.22, 0.085, 0.03);
    },
    fishWake: function () {
      tone(440, 680, 0.12, "sine", 0.11, 0);
      tone(660, 880, 0.14, "sine", 0.09, 0.06);
    },
    starfish: function () {
      tone(392, 784, 0.18, "sine", 0.14, 0);
      tone(587, 987, 0.14, "triangle", 0.08, 0.03);
    },
    conchRotate: function () {
      tone(480, 620, 0.08, "triangle", 0.11, 0);
    },
    conchBoost: function () {
      var now = performance.now();
      if (now - lastWhooshAt < 140) return;
      lastWhooshAt = now;
      noiseBurst(760, 1.5, 0.18, 0.075, 0);
      tone(420, 840, 0.16, "sine", 0.09, 0.01);
    },
    starCollect: function () {
      tone(784, 784, 0.18, "sine", 0.11, 0);
      tone(1046.5, 1046.5, 0.24, "sine", 0.11, 0.055);
    },
    crabHappy: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i] * 1.02, 0.16, "triangle", 0.11, i * 0.055);
      }
    },
    bubble: function () {
      var now = performance.now();
      if (now - lastBubbleAt < 150) return;
      lastBubbleAt = now;
      var base = 460 + Math.random() * 220;
      tone(base, base * 1.55, 0.09, "sine", 0.065, 0);
    },
    fishHome: function (index) {
      var notes = [523.25, 587.33, 659.25, 783.99];
      var base = notes[index % 4];
      noiseBurst(720, 1.3, 0.16, 0.07, 0);
      tone(base, base * 1.5, 0.2, "sine", 0.13, 0.02);
    },
    levelWin: function () {
      var chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
      for (var i = 0; i < chord.length; i++) {
        tone(chord[i], chord[i], 0.34, "sine", 0.11, i * 0.075);
        tone(chord[i] * 0.5, chord[i] * 0.5, 0.36, "triangle", 0.05, i * 0.075);
      }
    },
  };
})();
