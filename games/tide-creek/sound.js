(function () {
  "use strict";

  let ctx = null;
  let noiseBuf = null;
  let enabled = true;
  let lastDigAt = 0;
  let lastBubbleAt = 0;
  let lastWhooshAt = 0;

  function ensureCtx() {
    if (!enabled) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf && ctx) {
      const len = Math.floor(ctx.sampleRate * 0.35);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.12 * white) / 1.12;
        data[i] = last * 2.4;
      }
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, gainPeak, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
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
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const t0 = c.currentTime + (delay || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.setValueAtTime(q || 1.8, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak || 0.08, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  const TideSound = {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    isEnabled() {
      return enabled;
    },
    unlock() {
      ensureCtx();
    },
    dig() {
      const now = performance.now();
      if (now - lastDigAt < 68) return;
      lastDigAt = now;
      const pitch = 950 + Math.random() * 420;
      noiseBurst(pitch, 2.2, 0.075, 0.055, 0);
    },
    gateOpen() {
      tone(340, 520, 0.11, "triangle", 0.13, 0);
      tone(520, 780, 0.14, "sine", 0.1, 0.04);
      noiseBurst(640, 1.2, 0.22, 0.085, 0.03);
    },
    fishWake() {
      tone(440, 680, 0.12, "sine", 0.11, 0);
      tone(660, 880, 0.14, "sine", 0.09, 0.06);
    },
    starfish() {
      tone(392, 784, 0.18, "sine", 0.14, 0);
      tone(587, 987, 0.14, "triangle", 0.08, 0.03);
    },
    conchRotate() {
      tone(480, 620, 0.08, "triangle", 0.11, 0);
    },
    conchBoost() {
      const now = performance.now();
      if (now - lastWhooshAt < 140) return;
      lastWhooshAt = now;
      noiseBurst(760, 1.5, 0.18, 0.075, 0);
      tone(420, 840, 0.16, "sine", 0.09, 0.01);
    },
    starCollect() {
      tone(784, 784, 0.18, "sine", 0.11, 0);
      tone(1046.5, 1046.5, 0.24, "sine", 0.11, 0.055);
    },
    crabHappy() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => tone(n, n * 1.02, 0.16, "triangle", 0.11, idx * 0.055));
    },
    bubble() {
      const now = performance.now();
      if (now - lastBubbleAt < 150) return;
      lastBubbleAt = now;
      const base = 460 + Math.random() * 220;
      tone(base, base * 1.55, 0.09, "sine", 0.065, 0);
    },
    fishHome(index) {
      const base = [523.25, 587.33, 659.25, 783.99][index % 4];
      noiseBurst(720, 1.3, 0.16, 0.07, 0);
      tone(base, base * 1.5, 0.2, "sine", 0.13, 0.02);
    },
    levelWin() {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
      chord.forEach((n, i) => {
        tone(n, n, 0.34, "sine", 0.11, i * 0.075);
        tone(n * 0.5, n * 0.5, 0.36, "triangle", 0.05, i * 0.075);
      });
    },
  };

  window.TideSound = TideSound;
})();
