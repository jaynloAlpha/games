(function (root) {
  "use strict";

  var STORAGE_KEY = "clayplay.snowtracks.muted";
  var ctx = null;
  var noiseBuf = null;
  var muted = false;
  var stepSide = 0;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === "1";
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    if (!noiseBuf && ctx) {
      var len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(i * 0.09));
      }
    }
    return ctx;
  }

  function playSnowStep(softFactor) {
    var c = ensureCtx();
    if (!c || !noiseBuf) return;
    var now = c.currentTime;
    stepSide = 1 - stepSide;
    var vol = (softFactor || 1) * 0.17;

    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.setValueAtTime(stepSide ? 1.06 : 0.94, now);

    var bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(stepSide ? 1480 : 1280, now);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.095);
    bp.Q.value = 1.6;

    var gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(c.destination);
    src.start(now, (stepSide * 0.17) % 0.4, 0.13);
  }

  function playSnowShake() {
    var c = ensureCtx();
    if (!c || !noiseBuf) return;
    var now = c.currentTime;
    var src = c.createBufferSource();
    src.buffer = noiseBuf;

    var lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.32);

    var gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(c.destination);
    src.start(now, 0, 0.36);
  }

  function tone(freq0, freq1, dur, type, peak, delay) {
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq0, t0);
    if (freq1 && freq1 !== freq0) {
      osc.frequency.exponentialRampToValueAtTime(freq1, t0 + dur);
    }
    g.gain.setValueAtTime(0.0008, t0);
    g.gain.linearRampToValueAtTime(peak || 0.14, t0 + Math.min(0.025, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playAnimalVoice(kind) {
    if (muted) return;
    switch (kind) {
      case "fawn":
        tone(660, 790, 0.18, "triangle", 0.14, 0);
        tone(880, 740, 0.22, "sine", 0.12, 0.14);
        break;
      case "fox":
        tone(520, 880, 0.11, "triangle", 0.15, 0);
        tone(620, 990, 0.12, "triangle", 0.14, 0.12);
        break;
      case "hare":
        tone(440, 720, 0.09, "sine", 0.14, 0);
        tone(587, 960, 0.11, "sine", 0.14, 0.10);
        break;
      case "squirrel":
        tone(1180, 1480, 0.06, "sine", 0.12, 0);
        tone(1320, 1660, 0.06, "sine", 0.12, 0.075);
        tone(1480, 1820, 0.07, "sine", 0.12, 0.15);
        break;
      case "boar":
        tone(210, 165, 0.13, "triangle", 0.17, 0);
        tone(245, 190, 0.14, "triangle", 0.16, 0.15);
        break;
      case "bird":
        tone(980, 1180, 0.11, "sine", 0.12, 0);
        tone(1180, 920, 0.15, "sine", 0.12, 0.12);
        break;
      case "owl":
        // Soft resonant snowy owl "hoo - hoo-hoo"
        tone(392, 370, 0.24, "sine", 0.15, 0);
        tone(392, 365, 0.16, "sine", 0.13, 0.28);
        tone(349.23, 330, 0.28, "sine", 0.14, 0.46);
        break;
      case "lynx":
        // Warm feline chirp-purr glide
        tone(440, 660, 0.14, "triangle", 0.14, 0);
        tone(620, 480, 0.18, "sine", 0.13, 0.13);
        break;
      case "otter":
        // Playful bubbly otter squeak-chirp cascade
        tone(880, 1320, 0.075, "sine", 0.13, 0);
        tone(1046, 1480, 0.075, "sine", 0.13, 0.09);
        tone(1174, 980, 0.10, "triangle", 0.12, 0.18);
        break;
      default:
        tone(587, 784, 0.16, "sine", 0.13, 0);
    }
    // Warm discovery sparkle chime
    tone(523.25, 523.25, 0.22, "sine", 0.08, 0.18);
    tone(659.25, 659.25, 0.24, "sine", 0.08, 0.26);
    tone(783.99, 783.99, 0.30, "sine", 0.09, 0.34);
  }

  function playWoodPickup() {
    tone(330, 392, 0.12, "triangle", 0.14, 0);
    tone(494, 587, 0.18, "sine", 0.11, 0.08);
  }

  function playBuildChime() {
    if (muted) return;
    // Cheerful timber mallet tok-tok + warm triad
    tone(220, 150, 0.07, "triangle", 0.18, 0);
    tone(260, 180, 0.07, "triangle", 0.18, 0.11);
    tone(523.25, 523.25, 0.24, "sine", 0.11, 0.22);
    tone(659.25, 659.25, 0.26, "sine", 0.11, 0.30);
    tone(783.99, 783.99, 0.34, "sine", 0.12, 0.38);
  }

  function playFestivalChime() {
    if (muted) return;
    var notes = [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i], 0.42, "sine", 0.11, i * 0.095);
    }
  }

  function playCabinHome() {
    // Cozy celesta winter hearth chord (C - E - G - A - C6)
    var notes = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i], 0.52, "sine", 0.11, i * 0.09);
    }
  }

  function playSmokePuff() {
    tone(240, 340, 0.14, "sine", 0.08, 0);
  }

  function playClick() {
    tone(540, 660, 0.065, "sine", 0.08, 0);
  }

  function playClueChime() {
    if (muted) return;
    tone(587.33, 587.33, 0.16, "triangle", 0.11, 0);
    tone(783.99, 783.99, 0.18, "sine", 0.11, 0.09);
    tone(1046.5, 1046.5, 0.28, "sine", 0.10, 0.18);
  }

  function playTheaterChime() {
    if (muted) return;
    var notes = [392.0, 493.88, 587.33, 783.99];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i], 0.34, "sine", 0.09, i * 0.075);
    }
  }

  function speak(text) {
    if (muted || !text || !root.speechSynthesis) return;
    try {
      root.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN";
      u.rate = 0.96;
      u.pitch = 1.06;
      root.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function setMuted(next) {
    muted = !!next;
    try {
      localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    } catch (e) {}
    if (muted && root.speechSynthesis) {
      try {
        root.speechSynthesis.cancel();
      } catch (e2) {}
    }
    return muted;
  }

  root.SnowTracksSound = {
    unlock: ensureCtx,
    step: playSnowStep,
    shake: playSnowShake,
    animal: playAnimalVoice,
    wood: playWoodPickup,
    build: playBuildChime,
    festival: playFestivalChime,
    cabinHome: playCabinHome,
    puff: playSmokePuff,
    click: playClick,
    clue: playClueChime,
    theater: playTheaterChime,
    speak: speak,
    isMuted: function () {
      return muted;
    },
    toggleMute: function () {
      return setMuted(!muted);
    },
  };
})(window);
