(function () {
 'use strict';
 var ctx, master, waterGain, water;
 var enabled = true;
 var active = false;
 var ashore=false;
 var voiceNames = ['apple','pear','orange'];
 var voiceTracks = {};
 var guideVoice,guideCues;
 var voiceSource;
 var voiceFiles = voiceNames.map(function (name) {
  return fetch('art/voice-'+name+'.wav').then(function (response) {
   return response.ok ? response.arrayBuffer() : null;
  }).catch(function () { return null; });
 });
 var basketNotes = {apple:[314,168,680],pear:[244,126,469],orange:[204,104,536]};
 var guideFiles=Promise.all(['wav','json'].map(function (extension) {
  return fetch('art/voice-field-guide.'+extension).then(function (response) {
   if (!response.ok) throw new Error('Fruit guide audio unavailable');
   return extension==='wav'?response.arrayBuffer():response.json();
  });
 })).catch(function () { return null; });

 function unlock() {
  if (!enabled) return;
  var Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
   if (!ctx) {
    ctx = new Audio();
    master = ctx.createGain();
    master.connect(ctx.destination);
    water = ctx.createBuffer(1, Math.round(ctx.sampleRate * .54), ctx.sampleRate);
    var data = water.getChannelData(0);
    var low = 0;
    for (var i = 0; i < data.length; i++) {
     low = (low + .23 * (Math.random() * 2 - 1)) / 1.23;
     data[i] = low * Math.min(1, i / 300, (data.length - i) / 300);
    }
    waterGain = ctx.createGain();
    waterGain.gain.value = 0;
    waterGain.connect(master);
    voiceFiles.forEach(function (file,index) {
     file.then(function (bytes) {
      if (!bytes) return;
      ctx.decodeAudioData(bytes,function (buffer) { voiceTracks[voiceNames[index]]=buffer; },function () {});
     });
    });
    guideFiles.then(function (files) {
     if (!files) return;
     guideCues=files[1];
     ctx.decodeAudioData(files[0],function (buffer) { guideVoice=buffer; },function () {});
    });
    var current = ctx.createBufferSource();
    current.buffer = water;
    current.loop = true;
    current.connect(waterGain);
    current.start();
   }
   if (ctx.state !== 'running') {
    var result = ctx.resume();
    if (result) result.catch(function () {});
   }
   mix();
  } catch (ignore) {}
 }

 function mix() {
  if (!master || !waterGain) return;
  waterGain.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(enabled && active ? 1 : 0, ctx.currentTime, .05);
  waterGain.gain.setTargetAtTime(enabled && active && !ashore ? .075 : 0, ctx.currentTime, .13);
 }

 function say(name) {
  if (!enabled || !active || !ctx || ctx.state!=='running') return;
  var cue=guideCues && guideCues.cues[name];
  var buffer=cue ? guideVoice : voiceTracks[name];
  if (!buffer) return;
  var duration=cue ? cue[1]/guideCues.rate : buffer.duration;
  if (voiceSource) voiceSource.stop();
  var source=ctx.createBufferSource();
  var gain=ctx.createGain();
  gain.gain.value=.80;
  source.buffer=buffer;
  source.connect(gain);
  gain.connect(master);
  var t=ctx.currentTime;
  waterGain.gain.cancelScheduledValues(t);
  waterGain.gain.setTargetAtTime(.026,t,.07);
  waterGain.gain.setTargetAtTime(.075,t+duration,.18);
  source.onended=function () {
   if (voiceSource===source) voiceSource=null;
   source.disconnect();
   gain.disconnect();
  };
  voiceSource=source;
  source.start(0,cue ? cue[0]/guideCues.rate : 0,duration);
 }

 function chime(hz, endHz, gain, duration, delay, kind) {
  var t = ctx.currentTime + (delay || 0);
  var osc = ctx.createOscillator();
  var env = ctx.createGain();
  osc.type = kind || 'sine';
  osc.frequency.setValueAtTime(hz, t);
  osc.frequency.exponentialRampToValueAtTime(endHz, t + duration);
  env.gain.setValueAtTime(.001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + .012);
  env.gain.exponentialRampToValueAtTime(.001, t + duration);
  osc.connect(env);
  env.connect(master);
  osc.start(t);
  osc.stop(t + duration + .01);
 }

 function splash(volume, duration) {
  var t = ctx.currentTime;
  var sample = ctx.createBufferSource();
  var filter = ctx.createBiquadFilter();
  var gain = ctx.createGain();
  sample.buffer = water;
  sample.playbackRate.value = 1.28;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1350, t);
  filter.frequency.exponentialRampToValueAtTime(260, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(.001, t + duration);
  sample.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  sample.start(t);
  sample.stop(t + duration);
 }

 var scale=[392,494,587,659,784,880,988,1175];
 function play(event,fruit,chain) {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  if (event==='pluck') {
   chime(696,190,.24,.105,.105,'triangle');
   chime(1330,624,.065,.058,.102);
  } else if (event === 'fruit') {
   var notes=basketNotes[fruit] || basketNotes.apple;
   chime(notes[0],notes[1],.28,.16,0,'triangle');
   var bell=chain ? scale[(chain-1)%8] : notes[2];
   chime(bell,bell*.995,.096,.29,.055);
   if (chain>=3) chime(bell*2,bell*1.99,.035,.27,.105);
  } else if (event==='surf' || event==='secret') {
   [659,784,988,1318].forEach(function(note,i) { chime(note,note,.087,.4,.08+i*.083); });
   splash(.59,.52);
  } else if (event==='carve' || event==='skim' || event==='eddy') {
   splash(.54,.24);
   chime(260,event==='eddy'?768:540,.071,.24,.02,'triangle');
  } else if (event==='streak' || event==='current') {
   splash(.42,.22);
   chime(394,590,.058,.23);
   chime(590,784,.054,.22,.105);
  } else if (event==='match') {
   chime(558,555,.092,.20,.10);
   chime(741,742,.10,.24,.19);
  } else if (event === 'hit') {
   chime(102, 48, .36, .31, 0, 'triangle');
   splash(1.8, .35);
  } else if (event === 'heal') {
   chime(410, 430, .065, .34);
   chime(620, 655, .045, .35, .11);
  } else if (event === 'paddle') {
   splash(.42, .22);
  } else if (event==='rapids') {
   splash(.61,.32);
   chime(265,402,.072,.25);
  } else if (event==='jump') {
   chime(350,515,.096,.22);
  } else if (event==='land') {
   splash(.98,.35);
   chime(167,96,.089,.18,0,'triangle');
  } else if (event === 'route') {
   chime(438, 465, .09, .18);
   chime(588, 617, .065, .19, .07);
  } else if (event==='ducks') {
   chime(712,399,.036,.14,0,'triangle');
   chime(815,442,.026,.12,.18,'triangle');
  } else if (event==='fish' || event==='water') {
   splash(.42,.31);
   chime(520,908,.042,.15,.17);
  } else if (event==='pick' || event==='overtake' || event==='rainbow') {
   [523,659,784,1046].forEach(function (hz,i) {chime(hz,hz*1.02,.073,.21,i*.068);});
  } else if (event==='rain' || event==='otter') {
   splash(.38,.54);
  } else if (event==='blend') {
   chime(148,283,.07,.47,0,'triangle');
   chime(355,1024,.062,.2,.51);
  } else if (event === 'dock' || event === 'full-basket') {
   chime(440, 463, .12, .31);
   chime(554, 588, .10, .32, .10);
   if (event === 'full-basket') {
    chime(659, 697, .10, .37, .20);
    chime(880, 932, .065, .40, .31);
   }
  }
 }

 window.FruitDriftSound = {
  unlock: unlock, play: play, say:say,
  activity: function (value,garden) { active = value; ashore=!!garden; mix(); },
  enable: function (value) { enabled = value; mix(); }
 };
}());
