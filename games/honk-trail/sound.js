(function (root) {
  "use strict";

  var ctx = null;
  var master = null;
  var muted = false;
  var MUTE_KEY = "clayplay.honktrail.muted";

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (e) {}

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

  // One graph for the life of the tab. No free-running oscillators or noise.
  const levels={music:.62,world:.56,action:.84},bus={},voices=new Set();
  const MIX_KEY='clayplay.honktrail.mix';
  let bank,noise,lastStep=-1,calling=0,under=null,score;
  try{
    const saved=JSON.parse(localStorage.getItem(MIX_KEY));
    for(const key of Object.keys(levels))if(Number.isFinite(saved?.[key]))levels[key]=Math.min(1,Math.max(0,saved[key]));
  }catch{}
  // Fetch in parallel with the models. Decode once, inside the user gesture.
  const recording=typeof fetch==='function'?fetch('art/honk.wav?v=d620441847744588').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null):null;
  function gain(node,v,lag=.025){
    const p=node.gain,t=ctx.currentTime;
    p.cancelScheduledValues(t);p.setTargetAtTime(v,t,lag);
  }
  function volume(key,value){
    if(!Object.hasOwn(levels,key))return;
    if(Number.isFinite(value)){
      levels[key]=Math.min(1,Math.max(0,value));
      if(bus[key])gain(bus[key],levels[key]);
      try{localStorage.setItem(MIX_KEY,JSON.stringify(levels));}catch{}
    }
    return levels[key];
  }
  function init(){
    if(!ctx){
      const AC=root.AudioContext||root.webkitAudioContext;
      if(!AC)return;
      try{ctx=new AC();}catch{return;}
      master=ctx.createGain();master.gain.value=muted?0:.86;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-8;limiter.ratio.value=8;limiter.knee.value=6;
      limiter.attack.value=.003;limiter.release.value=.16;
      master.connect(limiter).connect(ctx.destination);
      under=ctx.createGain();under.connect(master);
      for(const k of Object.keys(levels)){
        bus[k]=ctx.createGain();bus[k].gain.value=levels[k];
        bus[k].connect(k==='action'?master:under);
      }
      score=root.HonkMusic?.create(ctx,bus.music);
      noise=noiseBuffer(.92);
      recording?.then(data=>{if(data)ctx.decodeAudioData(data,b=>{bank=b;},()=>{});}).catch(()=>{});
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden)ctx.suspend().catch(()=>{});
        else if(!muted)ctx.resume().catch(()=>{});
      });
    }
    if(!muted&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function reserve(src){
    voices.add(src);src.onended=()=>voices.delete(src);
  }
  function call(index,rate,vol,delay=0){
    if(!ctx||muted||!levels.action)return;
    const t=ctx.currentTime+delay;
    if(bank){
      const src=ctx.createBufferSource(),amp=ctx.createGain();
      src.buffer=bank;src.playbackRate.value=rate;amp.gain.value=vol;
      src.connect(amp).connect(bus.action);
      src.start(t,index*.4,.394);return;
    }
    // Only if audio decoding is unavailable or the first call precedes it.
    noiseBurst({dur:.058,f0:1800,f1:870,vol:vol*.46,delay});
    for(const [h,a] of [[1,.58],[2,.41],[3,.23],[5,.11]])
      tone({f0:392*h*rate,f1:253*h*rate,attack:.042,dur:.29,vol:a*vol,delay:delay+.017});
  }
  function duck(){
    const t=ctx.currentTime;
    gain(under,.32,.016);
    under.gain.setTargetAtTime(1,t+.33,.18);
  }

  function tone(opts) {
    const channel=opts.bus||'action';
    if (!ctx || muted || !levels[channel] || voices.size>=(channel==='action'?32:22)) return;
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
    reserve(osc);node.connect(g).connect(bus[channel]);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.03);
  }

  function noiseBurst(opts) {
    const channel=opts.bus||'action';
    if (!ctx || muted || !levels[channel] || voices.size>=(channel==='action'?32:22)) return;
    var t0 = ctx.currentTime + (opts.delay || 0);
    var src = ctx.createBufferSource();
    src.buffer=noise;
    var f = ctx.createBiquadFilter();
    f.type = opts.filter || "bandpass";
    f.frequency.setValueAtTime(opts.f0 || 1200, t0);
    if (opts.f1) f.frequency.exponentialRampToValueAtTime(opts.f1, t0 + opts.dur);
    f.Q.value = opts.q || 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.2, t0 + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    reserve(src);src.connect(f).connect(g).connect(bus[channel]);
    src.start(t0,Math.random()*.22);
    src.stop(t0 + opts.dur + 0.03);
  }

  const phrases=[
    {0:12,3:14,4:16,7:19,11:16,14:14,16:12,21:7,24:9,26:12},
    {1:19,4:21,6:19,8:16,12:14,15:16,19:12,22:9,24:7,28:14},
    {0:7,2:12,5:14,8:16,13:19,16:21,18:19,20:16,23:14,26:12},
    {0:16,4:12,7:9,10:7,16:12,18:14,22:7,24:12}
  ];
  const nocturne={0:12,6:19,9:17,13:15,17:10,20:12,27:7};
  var api = {
    volume,
    init: init,
    isMuted: function () { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) {}
      if(master)gain(master,muted?0:.86,.009);
      if(!muted)init();
    },
    toggle: function () {
      api.setMuted(!muted);
      return muted;
    },
    honk: function (streak=0) {
      if (!ctx || muted || !levels.action) return;
      duck();
      const short=streak>0||calling%3===2;
      call(short?1:0,[1,.975,1.052,1.014][calling++%4]+streak*.022,.51);
    },
    hiss: function(){noiseBurst({dur:.56,f0:4200,f1:1800,vol:.115,attack:.055});},
    wings: function(){noiseBurst({dur:.32,f0:860,f1:190,vol:.14});},
    clatter: function(){[990,586,1340].forEach((f,i)=>tone({f0:f,vol:.09,dur:.22,delay:.085*i}));},
    petal0: function(){tone({f0:392,vol:.19,dur:.58});},
    petal1: function(){tone({f0:493.88,vol:.19,dur:.58});},
    petal2: function(){tone({f0:587.33,vol:.19,dur:.58});},
    chime: function(){[660,990,1320].forEach((f,i)=>tone({f0:f,vol:.11,dur:.85,delay:.08*i}));},
    echo(){for(let i=1;i<=2;i++)call(2,.96-.07*i,.19/i,.45*i);},
    nip(){
      noiseBurst({f0:1920,f1:420,dur:.137,vol:.27});
      tone({f0:445,f1:198,dur:.084,vol:.105,type:'triangle',delay:.034});
    },
    rustle(){for(let i=0;i<3;i++)noiseBurst({f0:3100-i*430,f1:890,dur:.19,vol:.11,delay:i*.069});},
    knock(){for(let i=0;i<2;i++)tone({f0:594-i*211,f1:220,dur:.083,vol:.12,delay:.069*i,type:'triangle'});},
    gulp(){
      tone({f0:307,f1:121,dur:.166,vol:.13,delay:.18});
      tone({f0:163,f1:262,dur:.114,vol:.085,delay:.34});
      noiseBurst({dur:.12,f0:820,f1:170,vol:.061});
    },
    bubble(){for(let i=0;i<3;i++)tone({f0:284+i*78,f1:783+i*97,dur:.117,vol:.08,delay:.076*i});},
    bark(){
      for(const [f,delay] of [[208,0],[254,.205]]){
        tone({f0:f*1.5,f1:f*.57,dur:.167,attack:.013,vol:.15,type:'triangle',delay});
        noiseBurst({f0:940,f1:425,dur:.158,vol:.19,delay});
      }
    },
    cluck(){
      for(const delay of [0,.11,.21])tone({f0:592,f1:342,dur:.086,attack:.014,type:'triangle',vol:.123,delay});
    },
    paddle(){
      noiseBurst({dur:.22,f0:1640,f1:582,vol:.161});
      for(const delay of [0,.125])tone({f0:1275,f1:935,dur:.123,vol:.069,delay});
    },
    meow(){tone({f0:592,f1:381,dur:.46,attack:.079,vol:.11,type:'triangle'});},
    score(state){
      if(score&&!document.hidden){
        state.disabled=muted||!levels.music;
        score.update(state);
      }
    },
    music(area,beat,chase,rain,night=false,shore=0){
      if(!ctx||muted||document.hidden)return;
      const step=beat%32,bar=Math.floor(beat/32)%4;
      // Four-bar question and answer. A different second voice at dusk.
      const root=196*2**([0,5,-2,3,2,-4,0,5][area%8]/12);
      const note=(n,dur,vol,type='sine',delay=0)=>{
        if(n===undefined)return;
        tone({bus:'music',type,f0:root*2**(n/12),attack:.014,dur,vol,delay});
      };
      // Keep the small procedural score as a fallback for a failed first
      // download. A late transition keeps playing the previous recording.
      if(levels.music&&(!score||score.fallback())){
        const bass=(night?[0,-5,-9,-7]:[0,-5,-3,-5])[bar];
        if(chase){
          if(beat%2===0)note([0,7,3,7,5,10,7,3][beat/2%8],.29,.092,'triangle');
          else note(beat%4===1?-12:-5,.18,.07);
        }else if(bar!==3||step<16){
          if(step%8===0){
            note(bass-12,1.94,.094,'triangle');
            note(bass+7,1.47,.052,'sine',.072);
          }
          if(step%4===2)note(bass+(step%8===2?12:7),.72,.032,'triangle');
          const score=night?nocturne:phrases[(area+bar)%phrases.length];
          const pitch=score[step];
          if(pitch!=null){
            note(pitch,night?1.63:1.12,.084);
            note(pitch+12,.28,.023,'triangle',.007);
          }
        }
      }
      if(rain&&beat%3===0)noiseBurst({bus:'world',dur:.18,f0:2400,f1:1360,vol:.055});
      if(shore>.05&&beat%5===2)tone({bus:'world',f0:405+step*7,f1:725+step*9,dur:.15,vol:.033*shore});
    },
    step: function (alt,surface) {
      if(!ctx||ctx.currentTime-lastStep<.088)return;
      lastStep=ctx.currentTime;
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
      if (!ctx || muted || !levels.world) return;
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
      osc.connect(filt).connect(g).connect(bus.world);
      osc.start(t0); vib.start(t0);
      osc.stop(t0 + 0.46); vib.stop(t0 + 0.46);
    },
    voice: function (id, gain) {
      const bird=root.Trail?.wildlife?.species.get(id);
      if(!bird)return;
      const tap=id==='pecker',low=bird.notes[0]<550;
      const gap=tap?.085:low?.216:.108;
      bird.notes.forEach((f,i)=>{
        tone({bus:'world',type:tap?'triangle':'sine',f0:f,f1:f*(tap?.38:low?.83:i%2?.78:1.29),
          dur:tap?.079:gap*1.4,vol:(gain||1)*(low?.103:.054),delay:i*gap,attack:tap?.004:.013});
      });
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
