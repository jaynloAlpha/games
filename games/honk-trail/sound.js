(function (root) {
  "use strict";

  var ctx = null;
  var master = null;
  let chamber=null,lastPulse=-1;
  const songs=[
    // Plucked minor sixths between splashes, open fifths, fluttering pentatonic runs.
    [146.83,.46,[0,null,7,10,14,null,12,null,7,null,null,5,3,7,null,null]],
    [110,.64,[0,null,null,7,null,null,14,null,12,null,null,null,5,null,7,null]],
    [196,.355,[0,4,7,null,11,14,16,null,12,11,7,4,null,2,7,null]]
  ];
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
  let bank,noise,lastStep=-1,calling=0,air,under=null,score;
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
      bed=ctx.createGain();bed.connect(master);
      under=ctx.createGain();under.connect(bed);
      // Only distant sounds go through the walls. Keep the beak and UI close.
      air=ctx.createBiquadFilter();air.type='lowpass';air.frequency.value=18000;
      air.Q.value=-3;air.connect(under);
      for(const k of Object.keys(levels)){
        bus[k]=ctx.createGain();bus[k].gain.value=levels[k];
        bus[k].connect(k==='action'?master:k==='world'?air:under);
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
  function call(index,rate,vol,delay=0,pan=0){
    if(!ctx||muted||!levels.action)return;
    const t=ctx.currentTime+delay;
    if(bank){
      const src=ctx.createBufferSource(),amp=ctx.createGain();
      src.buffer=bank;src.playbackRate.value=rate;amp.gain.value=vol;
      if(pan&&ctx.createStereoPanner){
        const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
        src.connect(amp).connect(stereo).connect(bus.action);
      }else src.connect(amp).connect(bus.action);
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

  function spatial(source,channel,pan){
    if(pan&&ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));
      source.connect(p).connect(bus[channel]);
    }else source.connect(bus[channel]);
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
    reserve(osc);spatial(node.connect(g),channel,opts.pan);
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
    reserve(src);spatial(src.connect(f).connect(g),channel,opts.pan);
    src.start(t0,Math.random()*.22);
    src.stop(t0 + opts.dur + 0.03);
  }

  // Score on the simulation clock. Only schedule the next 60 ms into Web
  // Audio, so another achievement or leaving a cave can take over cleanly.
  let line=null,bed=null;
  function compose(m){
    const notes=[];
    const note=(t,f0,dur=.44,vol=.094,type='sine',f1)=>notes.push({t,f0,dur,vol,type,f1,attack:.014});
    const brush=(t,f0,f1,dur,vol=.14)=>notes.push({t,f0,f1,dur,vol,noise:true,attack:.022});
    const play=(t,id)=>notes.push({t,id});
    const pluck=(t,f,d=.54,v=.104)=>{
      note(t,f,d,v,'triangle');note(t+.004,f*2.004,d*.61,v*.22);note(t+.095,f,d*.88,v*.14);
    };
    function phrase(t,base,steps,beat){
      steps.forEach((step,i)=>pluck(t+beat*i,base*2**(step/12),i===steps.length-1?.86:.44));
    }
    const {kind,level,zone=0}=m;
    if(kind==='homecoming'){
      note(0,196,1.3,.071);phrase(.11,392,[0,4,7,12,9],.19);
      pluck(1.21,293.66,1.32);phrase(1.34,392,zone>3?[7,9,14,16,19]:[4,7,9,12],.23);
      note(2.41,392,1.17,.095);
    }else if(kind==='oldTown'){
      note(0,146.83,2,.13);pluck(.11,293.66,1.61);phrase(.4,440,[0,3,7,10,12],.21);
    }else if(kind==='sanctuary'){
      brush(0,1750,320,.77,.16);note(.35,196,1.8,.14);phrase(.52,392,[0,7,14,19],.31);
    }else if(kind==='picture'){
      phrase(.16,523.25,[0,4,7,12],.14);pluck(.58,659.25);
    }else if(kind==='fish'){
      play(0,'bubble');
      if(m.big){
        brush(.024,1670,431,.38,.165);
        note(.245,218,.15,.123,'triangle',134);brush(.32,698,1700,.19,.14);
      }
      if(level>=3){
        phrase(.53,440,m.rare?[0,7,11,14,19]:[0,7,9,12],m.rare?.19:.164);
        note(1.04,329.63,.55,.07);
      }else if(m.first)pluck(.34,784);
    }else if(kind==='ring'){
      pluck(0,[0,440,554.37,659.25][m.step]);
      if(m.step===3){pluck(.14,880);brush(.13,1440,270,.64);}
    }else if(level===1)play(0,'pick');
    else if(kind==='gate'){
      if(zone===0){
        play(0,'knock');note(.13,183,.46,.135,'triangle',86);
        for(let j=0;j<4;j++){const t=.28+j*.128;brush(t,1200,548,.134,.13);note(t,360+j*37,.126,.054,'triangle',185);}
        brush(.72,1780,247,.86,.23);pluck(.51,293.66);pluck(.86,440);
        pluck(1.04,659.25);pluck(1.2,880,1.08);note(1.205,293.66,1.03,.115);
      }else if(zone===1){
        // The player's two bells have just sounded. Resolve their fifth.
        note(.23,196,1.44,.102);note(.36,293.66,1.24,.079);
        brush(.65,640,113,.53,.134);play(1.13,'knock');
        for(const f of [392,493.88,587.33,987.8])note(1.17,f,1.35,.062);
      }else{
        brush(0,540,2340,1.32,.18);
        phrase(.18,392,[0,4,7,12,16],.247);note(1.17,196,.99,.085);
      }
    }else if(kind==='gift'){
      if(!zone){note(0,436,.195,.084,'sine',1137);note(.17,515,.193,.082,'sine',1270);}
      if(zone===2)brush(0,1880,490,.56);
      const root=[293.66,220,392][zone];
      phrase(.27,root,[[0,7,12,16],[7,12,19,24],[0,4,9,14]][zone],.18);
      note(.86,root,1.24,.092);note(.91,root*3,1.07,.052);
    }else if(kind==='hatch'){
      play(.04,'knock');play(.18,'chirp');
      phrase(.32,zone===0?392:440,[0,4,7,12],.137);play(.92,'answer');
    }else if(kind==='partner'){
      pluck(0,392);pluck(.19,493.88);
      play(.47,['rustle','chirp','paddle','bark','knock','rustle','drop','petal1'][zone]);
      play(.88,'answer');pluck(1.25,587.33,.76);note(1.26,392,.69,.07);
    }else if(kind==='secret'){
      play(0,'stamp');
      if(m.key==='bridge'||m.key==='echo'){play(.35,'reply');play(.86,'reply');}
      else if(level>2)phrase(.31,523.25,[7,12],.16);
    }else if(kind==='road'||kind==='ruin'){
      const root=[329.63,392,293.66,440][zone%4];
      phrase(.12,root,[[0,7,12],[4,7,9],[7,4,12],[0,9,16]][zone%4],.18);
      if(kind==='ruin'){brush(.44,306,144,.76);pluck(.95,root*2,.99);}
    }else if(kind==='sample'&&m.full){
      play(0,'pick');phrase(.35,329.63,[0,3,7,10,5,7,12,15],.156);
    }else if(kind==='summit'||kind==='vista'){
      brush(0,440,1560,.88,.1);
      if(kind==='summit'&&m.full)phrase(.23,392,[0,7,4,9,7,14,12,19],.17);
      else phrase(.23,392,[0,7,14,19],.214);
    }else if(kind==='picnic'){
      play(.11,'drop');phrase(.34,349.23,[0,4,7,9,12],.187);play(1.36,'chirp');
    }else if(kind==='coffer'||kind==='badge'){
      phrase(0,[293.66,329.63,392,440][zone%4],level===3?[7,12,16]:[0,7,12,16,19],.141);
    }else if(kind==='village')phrase(0,392,[0,4,7],.145);
    else if(kind==='task'){
      if(m.key==='bell')phrase(.48,392,[7,12],.22);
      else{play(0,'stamp');if(level>=3)phrase(.24,392,[4,7,12],.14);}
    }
    else if(kind==='wildlife')phrase(.06,493.88,[0,7],.102);
    else if(level>1)phrase(0,440,level>2?[0,4,7,12]:[0,7],.132);
    if(level===5){
      // A recurring cadence links the long-term achievements.
      pluck(1.67,987.77,.94,.081);pluck(1.92,783.99,1.06,.09);
      note(1.68,246.94,.82,.062);note(1.92,196,1.19,.101);
      note(1.92,392,1.11,.06);note(2.2,587.33,1.04,.064);pluck(2.54,1174.66,.98,.052);
    }
    return notes.sort((a,b)=>a.t-b.t);
  }
  function perform(m){
    if(!ctx||muted||document.hidden||!levels.action)return;
    if(line&&line.m.level>=3&&m.level<3)gain(bed,1,.16);
    line={m,notes:compose(m),cursor:0};
    if(m.level>=3){
      gain(bed,m.level===5?.28:.47,.052);
      bed.gain.setTargetAtTime(1,ctx.currentTime+m.duration*.8,.29);
    }
    advance(m);
  }
  function advance(m){
    if(!line)return;
    if(m!==line.m||document.hidden||muted||!levels.action){line=null;gain(bed,1,.16);return;}
    const {notes}=line;
    while(line.cursor<notes.length&&notes[line.cursor].t<=m.age+.06){
      const q=notes[line.cursor++],delay=Math.max(0,q.t-m.age);
      if(q.id==='answer'||q.id==='reply')call(2,q.id==='reply'?.71:1.14,.16,delay);
      else if(q.id)api[q.id]();
      else (q.noise?noiseBurst:tone)({...q,delay});
    }
  }
  const phrases=[
    {0:12,3:14,4:16,7:19,11:16,14:14,16:12,21:7,24:9,26:12},
    {1:19,4:21,6:19,8:16,12:14,15:16,19:12,22:9,24:7,28:14},
    {0:7,2:12,5:14,8:16,13:19,16:21,18:19,20:16,23:14,26:12},
    {0:16,4:12,7:9,10:7,16:12,18:14,22:7,24:12}
  ];
  const nocturne={0:12,6:19,9:17,13:15,17:10,20:12,27:7};
  const airs=[[0],[0,4,7,4],[7,3,0,5,3],[0,-5,0,7,12]];
  const echoes=[[[.145,.82,.23],[.34,.75,.11]],[[.24,.97,.22],[.45,.9,.158],[.71,.87,.082]],[[.118,1.027,.17]]];
  let nextSound=0,nextTheme=0,region=-1,partner=-1;
  const tower={x:9.3,z:-8.25};
  let cutoff=18000,nextDrip=0,clockStrike=-1;
  function listen(game,bearing){
    const {life,street,rooms,cave}=game;
    const inside=!!rooms.active,roof=inside||street?.shelter;
    const leaves=!roof&&!game.trip.flight&&street?.canopy>.48;
    const hz=life.dive?680:inside?1170:cave.active?4600:roof?2880:leaves?9200:18000;
    const now=ctx.currentTime;
    if(hz!==cutoff){
      air.frequency.setTargetAtTime(hz,now,.16);cutoff=hz;
    }
    if(!levels.world||cave.active||life.dive||game.journeys.listening||line)return;
    const strike=Math.floor(life.clock/80);
    if(!inside&&strike!==clockStrike){
      clockStrike=strike;
      if(strike>0&&strike<5&&life.clock%80<1&&root.Trail.dist(game.goose,tower)<32){
        const {pan,level}=api.hearing(game,tower,32);
        if(level)for(const h of [1,2.06,3.76])
          tone({bus:'world',pan,f0:461*h,f1:458*h,dur:2.2/h,vol:.057*level/h});
      }
    }
    const rain=street?.rain??life.rain;
    if(now<nextDrip||rain<.16)return;
    nextDrip=now+(.44+Math.random()*.81)/(rain+.38);
    const pan=inside?.53:(Math.random()-.5)*1.64;
    const vol=rain*(game.trip.flight?.024:inside?.047:.059);
    noiseBurst({bus:'world',pan,dur:roof?.12:.39,f0:roof?1030:leaves?3550:2320,
      f1:roof?360:1220,vol,attack:roof?.006:.094});
    if(roof||leaves)tone({bus:'world',pan,delay:.046+.193*Math.random(),
      f0:leaves?1160:476,f1:leaves?1910:207,dur:.084,vol:vol*.63,type:'triangle'});
  }
  const themes={
    Traveler:[7,14,11],Farmer:[-5,2,0],Gran:[0,7,9,4],Fisher:[4,2,9],birthday:[4,11,9,16],
    pal:[12,7,14],land:[[4,7,14],[2,9,16],[9,4,11],[0,5,9],[-5,0,7],[7,2,11],[14,11,7],[0,9,16,11]]
  };
  var api = {
    perform,advance,volume,
    melody(i){
      const notes=airs[i];if(!notes)return;
      notes.forEach((v,j)=>{
        const rate=2**(v/12),delay=.202*j;
        call(1,rate,.19,delay);
        tone({f0:392*rate,delay,dur:.51,attack:.016,vol:.067});
      });
    },
    caveEcho(i){
      echoes[i]?.forEach(([delay,rate,vol],j)=>call(1,rate,vol,delay,j%2?.55:-.36));
    },
    hearing(game,p,r){
      const T=root.Trail,g=game.goose,d=T.dist(p,g);
      if(!(d<r))return {level:0};
      const clear=game.map.sight(g,p);
      const level=Math.min(1,1.34*(1-d/r)**1.24)*(clear?1:.33)*(game.trip.flight?.57:1);
      return {level,pan:Math.sin(T.angle(g,p)-T.bearing)*.86};
    },
    signature(id,where={level:1,pan:0}){
      if(!ctx||muted||!levels.world||!where.level||line)return;
      const notes=typeof id==='number'?themes.land[id]:themes[id];
      if(!Array.isArray(notes)||ctx.currentTime<nextTheme&&id!=='birthday')return;
      nextTheme=ctx.currentTime+(typeof id==='number'?16:7);
      notes.forEach((v,i)=>tone({bus:'world',pan:where.pan,type:id==='Farmer'?'triangle':'sine',
        f0:293.66*2**(v/12),delay:i*.127+(i===2?.061:0),dur:i===notes.length-1?.51:.23,
        attack:.012,vol:.047*where.level}));
    },
    bump(surface){
      const soft=['snow','mud','leaves','grass'].includes(surface);
      noiseBurst({dur:soft?.22:.125,f0:soft?570:1350,f1:141,vol:.103,filter:'lowpass'});
      tone({type:'triangle',f0:surface==='stone'?289:165,f1:68,dur:.114,vol:soft?.046:.098});
    },
    landscape(game,bearing){
      if(!ctx||muted||document.hidden)return;
      listen(game,bearing);
      if(!levels.world||ctx.currentTime<nextSound||game.cave.active||game.rooms.active||game.journeys.listening||line)return;
      const {goose:g,home}=game,T=root.Trail;
      nextSound=ctx.currentTime+.47;
      if(game.trip.region!==region){
        region=game.trip.region;
        if(region>=0&&!game.trip.flight)api.signature(region);
      }
      const buddy=game.trip.towns?.buddy??-1;
      if(partner!==buddy){
        partner=buddy;
        if(partner>=0)api.signature('pal');
      }
      const [falls,village]=T.wild.relics;
      function source(p,r,water){
        if(!p)return false;
        const d=T.dist(p,g);
        if(d>=r)return false;
        const pan=Math.sin(T.angle(g,p)-bearing)*.89;
        const blocked=!game.map.sight(g,p)||[.25,.5,.75].some(a=>
          game.map.floor(g.x+(p.x-g.x)*a,g.z+(p.z-g.z)*a)>game.map.floor(g.x,g.z)+2.7);
        const vol=(1-d/r)**1.35*(blocked?.33:1)*(game.trip.flight?.41:1);
        if(water){
          noiseBurst({bus:'world',pan,dur:.82,attack:.29,filter:'lowpass',f0:blocked?430:2240,f1:520,vol:.084*vol});
          tone({bus:'world',pan,f0:430,f1:860,vol:.013*vol,delay:.26,dur:.106});
        }else{
          const hz=p===village?587.33:783.99;
          for(const [i,scale] of [1,1.5,2.005].entries())
            tone({bus:'world',pan,f0:hz*scale,delay:i*.176,dur:1.29-i*.22,vol:vol*.042/(1+i)});
        }
        nextSound=ctx.currentTime+(water?1.13:5.29+2.38*Math.random());
        return true;
      }
      if(source(home.built('bell'),8,false)||source(home.repaired&&home.wheel,7,true))return;
      const spring=T.wild.trailAt(g.x,g.z,14,true);
      if(spring?.kind==='spring'&&source(spring,14,true))return;
      source(falls,32,true)||source(village,23,false);
    },
    reflection(pan,{distance,hollow}){
      const volume=.24/(1+.093*distance);
      call(1,hollow?.71:.93,volume,0,pan*.91);
      if(hollow)call(1,.62,.52*volume,.18,pan*.65);
    },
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
    starRush(){
      noiseBurst({bus:'world',dur:.66,f0:3800,f1:720,attack:.29,vol:.078,delay:.84});
    },
    starImpact(){
      noiseBurst({bus:'world',f0:790,f1:105,dur:.38,vol:.19});
      tone({bus:'world',type:'triangle',f0:227,f1:54,vol:.15,dur:.34});
      noiseBurst({bus:'world',f0:3700,f1:1530,vol:.073,delay:.13,dur:.39});
    },
    starEcho({level,pan}){
      if(!level)return;
      for(const h of [1,2.56,4.19])tone({bus:'world',pan,f0:937*h,f1:929*h,
        delay:.42,dur:1.11/h,vol:.118*level/h});
    },
    slack(){
      for(let i=0;i<3;i++)noiseBurst({f0:2120-i*340,f1:860,dur:.077,delay:i*.105,vol:.117});
    },
    jam(){
      noiseBurst({f0:540,f1:136,dur:.13,vol:.23});
      tone({type:'triangle',f0:146,f1:62,delay:.12,dur:.26,vol:.13});
    },
    strain(){
      tone({type:'triangle',f0:213,f1:674,attack:.21,dur:.39,vol:.073});
      noiseBurst({f0:440,f1:85,delay:.29,dur:.29,vol:.19});
    },
    petal0: function(){tone({f0:392,vol:.19,dur:.58});},
    petal1: function(){tone({f0:493.88,vol:.19,dur:.58});},
    petal2: function(){tone({f0:587.33,vol:.19,dur:.58});},
    bellTower(){
      for(const [i,f] of [392,784,1178,2104].entries())
        tone({f0:f,dur:1.81-i*.39,vol:.147/(i+1),delay:.09,attack:.007});
    },
    bounce(){
      for(let j=0;j<3;j++)tone({f0:303+31*j,f1:96,dur:.14,vol:.16/(1+j),delay:[0,.21,.35][j],type:'triangle'});
    },
    chime: function(){[660,990,1320].forEach((f,i)=>tone({f0:f,vol:.11,dur:.85,delay:.08*i}));},
    echo(){for(let i=1;i<=2;i++)call(2,.96-.07*i,.19/i,.45*i);},
    longHonk(){call(0,.78,.34);call(0,.86,.19,.32);},
    echoGoose(){call(2,.76,.19);call(2,.72,.09,.36);},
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
    grotto(cave){
      if(!ctx||muted||document.hidden)return;
      const i=cave.active.i,[base,interval,melody]=songs[i];
      const pulse=Math.floor(cave.clock/interval);
      if(chamber===i&&lastPulse===pulse)return;
      lastPulse=pulse;chamber=i;
      if(cave.call||cave.opening||cave.dive||line?.m.level>=4)return;
      const k=pulse%16,bar=(pulse>>4)%4;
      const root=base*2**([0,-5,3,-2][bar]/12);
      const n=melody[k],vel=cave.state.open?.086:.065;
      if(n!==null){
        const pitch=root*2**((n+(cave.state.open?12:0))/12);
        tone({bus:'music',f0:pitch,vol:vel,dur:i===1?1.92:1.09,attack:.04});
        tone({bus:'music',f0:pitch*2.004,vol:.017,dur:.66,attack:.035,delay:i===0?.147:.044});
      }
      if(k%8===0)tone({bus:'music',f0:root*.5,type:'triangle',vol:.067,attack:.24,dur:interval*6});
      if(!i&&k===13)tone({bus:'world',f0:765,f1:1340,dur:.148,vol:.043});
      if(i===2&&k===6)noiseBurst({bus:'world',dur:.44,f0:1300,f1:320,vol:.018,attack:.15});
    },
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
      if(shore>.05&&beat%5===2)tone({bus:'world',f0:405+step*7,f1:725+step*9,dur:.15,vol:.033*shore});
    },
    step: function (alt,surface) {
      if(!ctx||ctx.currentTime-lastStep<.088)return;
      lastStep=ctx.currentTime;
      if(surface==='water'){noiseBurst({dur:.15,f0:1050,f1:295,vol:.076});return;}
      if(surface==='wood'){tone({f0:154,f1:95,dur:.1,vol:.064,type:'triangle'});return;}
      if(surface==='stone'){tone({f0:423,f1:172,dur:.061,vol:.038});return;}
      if(surface==='snow'||surface==='leaves'){
        const snow=surface==='snow';
        noiseBurst({dur:snow?.157:.098,f0:snow?2250:3300,f1:snow?420:1260,vol:.046});
        noiseBurst({delay:.053,dur:.067,f0:783,f1:341,vol:.033});return;
      }
      if(surface==='mud'){
        noiseBurst({dur:.1,f0:611,f1:139,vol:.058});
        tone({delay:.062,f0:149,f1:294,dur:.068,vol:.037});return;
      }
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
    voice: function (id, gain=1, where={level:1,pan:0}) {
      if(!where.level)return;
      const bird=root.Trail?.wildlife?.species.get(id);
      if(!bird)return;
      const tap=id==='pecker',low=bird.notes[0]<550;
      const gap=tap?.085:low?.216:.108;
      bird.notes.forEach((f,i)=>{
        tone({bus:'world',type:tap?'triangle':'sine',f0:f,f1:f*(tap?.38:low?.83:i%2?.78:1.29),
          dur:tap?.079:gap*1.4,pan:where.pan,vol:gain*where.level*(low?.103:.054),delay:i*gap,attack:tap?.004:.013});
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
