// The numbers belong to the original cue sheet. Times are seconds in the
// supplied masters. Pick a matching phrase, not the end of the MP3 container.
(function(root){
  'use strict';
  const cues={
    1: {url:'art/music/01-goose-adventure.mp3?v=85ae3ace84576b77', bpm:96, beat:.125, bars:29, overlap:1.24, correlation:0,   level:.39},
    8: {url:'art/music/08-lakeside-village.mp3?v=7422b9ef6d8c2c8e',bpm:72, beat:.73,  bars:34, overlap:.82,  correlation:0,   level:.37, lift:.53, intro:8, outro:104},
    13:{url:'art/music/13-amber-mine.mp3?v=163a3ceb31c96fb0',      bpm:105,beat:.125, bars:44, overlap:.44,  correlation:.93, level:.36},
    24:{url:'art/music/24-goose-chase.mp3?v=0e13551912edd1ea',     bpm:110,beat:.39,  bars:20, overlap:.46,  correlation:.5,  level:.41},
    25:{url:'art/music/25-feather-flight.mp3?v=ec57446400777f59',   bpm:110,beat:.045, bars:44, overlap:.64,  correlation:.65, level:.39, lift:.33, intro:8, outro:86, entryBar:12}
  };

  // Bake only the join into the tail. The original pickup still plays once.
  // The next sample after the loop is the one after the blended head.
  function prepare(id,buffer){
    const cue=cues[id],hz=buffer.sampleRate;
    const head=Math.round(hz*Math.max(0,cue.beat-.08));
    const period=Math.round(hz*240*cue.bars/cue.bpm);
    const length=Math.round(hz*cue.overlap),tail=head+period;
    if(!(tail+length<=buffer.length))throw Error('Incomplete music cue '+id);
    const channels=[];
    for(let c=0;c<buffer.numberOfChannels;c++)channels.push(buffer.getChannelData(c));
    // The sparse guitar bookends are much quieter than the ensemble.
    // Ride those phrases gently, leaving the rest of the dynamics intact.
    if(cue.lift){
      const ramp=Math.round(6*hz),intro=Math.round(cue.intro*hz),outro=Math.round(cue.outro*hz);
      for(const data of channels){
        for(let j=0;j<intro+ramp;j++)data[j]*=1+cue.lift*Math.min(1,(intro+ramp-j)/ramp);
        for(let j=outro;j<tail+length;j++)data[j]*=1+cue.lift*Math.min(1,(j-outro)/ramp);
      }
    }
    for(let j=0;j<length;j++){
      const angle=Math.PI*.5*j/(length-1);
      const a=Math.cos(angle),b=Math.sin(angle);
      // Near-identical reprises (especially the mine) would swell by 3 dB.
      const weight=1/Math.sqrt(1+2*cue.correlation*a*b);
      for(const data of channels)data[tail+j]=(a*data[tail+j]+b*data[head+j])*weight;
    }
    return {buffer,start:(head+length)/hz,end:(tail+length)/hz};
  }

  function scene({flight,chase,region,area}){
    if(flight)return 25;
    if(chase)return 24;
    if(region===4)return 13;
    if(region===2||region<0&&area===6)return 8;
    return 1;
  }

  // Use the audio clock for the whole handoff. Render stalls cannot interrupt
  // a loop or leave either song at half volume.
  function fade(param,time,duration,level,incoming,power){
    const steps=32;
    param.setValueAtTime(incoming?0:level,time);
    for(let k=1;k<=steps;k++){
      const t=k/steps;
      const gain=Math.sin(Math.PI*.5*(incoming?t:1-t))**power;
      param.linearRampToValueAtTime(level*gain,time+duration*t);
    }
  }

  function create(ctx,bus){
    const mix=ctx.createGain();
    mix.connect(bus);
    const buffers=new Map(),retry=new Map(),positions=new Map();
    let decoder,loading=0,active=null,busyUntil=0,candidate=0,since=0,trim=1;
    let quiet=false,nextUpdate=0,entered=0,lastAction=0;
    async function load(id){
      loading=id;
      // Keep only the playing song and one neighbour. A short outing usually
      // leaves the original ground track ready for an instant return.
      for(const key of buffers.keys())if(key!==active?.id)buffers.delete(key);
      const abort=typeof AbortController==='function'?new AbortController():null;
      const timeout=setTimeout(()=>abort?.abort(),15000);
      try{
        const res=await fetch(cues[id].url,{signal:abort?.signal,cache:'force-cache'});
        if(!res.ok)throw Error('Music unavailable');
        const bytes=await res.arrayBuffer();
        if(!decoder){
          // Limit resident stereo PCM even on devices running at 96 kHz.
          const Offline=root.OfflineAudioContext||root.webkitOfflineAudioContext;
          try{decoder=new Offline(2,1,32000);}catch{decoder=ctx;}
        }
        const audio=await new Promise((ok,fail)=>decoder.decodeAudioData(bytes,ok,fail));
        // Decoding can finish long after the goose left. Only update() plays.
        buffers.set(id,prepare(id,audio));
        retry.delete(id);
      }catch{
        retry.set(id,ctx.currentTime+25);
      }finally{
        clearTimeout(timeout);
        loading=0;
      }
    }
    function change(id,now){
      const prev=active,cue=cues[id],next=buffers.get(id);
      const old=prev&&cues[prev.id];
      const duration=!prev ? 1.05 : id===24 ? .82 : id===25 ? 1.42 : prev.id>=25 ? 1.88 : 2.35;
      const power=old?.bpm===cue.bpm?1.08:1.55;
      const beat=60/cue.bpm;
      // Resume on the next beat of the old phrase, even after eviction.
      // Feather Flight enters on its first full phrase after the intro.
      const savedBeat=positions.has(id)?Math.ceil(positions.get(id)/beat):(cue.entryBar||0)*4;
      const pickup=Math.min(.08,cue.beat);
      let offset=cue.beat-pickup+savedBeat*beat;
      const span=next.end-next.start;
      let time=now+.035;
      if(prev){
        // Align the two closest pulses near the centre of the crossfade.
        // Neither recording is stretched or pitch shifted.
        const step=60/old.bpm;
        const middle=pickup+Math.round((duration*.5-pickup)/beat)*beat;
        const phase=time+middle-prev.time+prev.offset-old.beat;
        const wait=Math.ceil(phase/step)*step-phase;
        if(wait<=(id===24 ? .19 : .42))time+=wait;
        else offset+=step-wait; // Pick up inside the silent end of the fade.
        const end=time+duration;
        const pos=prev.offset+end-prev.time;
        positions.set(prev.id,(pos-old.beat)%(prev.src.loopEnd-prev.src.loopStart));
        fade(prev.gain.gain,time,duration,old.level,false,power);
        prev.src.stop(end+.01);
      }
      if(offset>=next.end)offset-=span;
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=next.buffer;
      src.loop=true;src.loopStart=next.start;src.loopEnd=next.end;
      gain.gain.value=0;
      src.connect(gain).connect(mix);
      fade(gain.gain,time,duration,cue.level,true,power);
      src.start(time,offset);
      active={src,gain,id,time,offset};
      busyUntil=time+duration+.02;
    }
    function update(state){
      const now=ctx.currentTime;
      const silent=!!(state.cave||state.disabled);
      if(now<nextUpdate&&quiet===silent)return;
      nextUpdate=now+.07;
      if(!quiet&&silent)entered=now;
      quiet=silent;
      // A small rest between stretches of free roaming. Keep cues and chases intact.
      const rest=!state.listen&&!state.dive&&!state.chase&&!state.flight&&now%188>174;
      const target=quiet ? 0 : state.listen ? .17 : state.dive ? .48 : rest ? .035 : state.room ? .58 : state.night ? .74 : 1;
      if(target!==trim){
        trim=target;
        mix.gain.setTargetAtTime(trim,now,rest ? 1.38 : trim<.2 ? .105 : .38);
      }
      if(quiet){
        candidate=0;
        // Let the room tone and bells stand alone. Stop the muted loop too.
        if(active&&now>=busyUntil&&now-entered>.8){
          positions.set(active.id,(active.offset+now-active.time-cues[active.id].beat)%(active.src.loopEnd-active.src.loopStart));
          active.src.stop(now);
          active=null;
        }
        return;
      }
      let id=scene(state);
      // Don't strand the goose in a chase if a regional file is unavailable.
      if(id<24&&now<retry.get(id))id=1;
      if(id>=24)lastAction=now;
      if(candidate!==id){candidate=id;since=now;}
      if(active?.id===id||now<busyUntil)return;
      // Release a chase/flight even when landing across a region boundary.
      const returning=active?.id>=24&&id<24;
      const dwell=!active ? 0 : id===24 ? .13 : id===25 ? .55 : returning ? .18 : 1.55;
      if(!buffers.has(id)){
        if(!loading&&now>=(retry.get(id)||0)&&now-since>=Math.min(dwell,.12))return load(id);
        return;
      }
      if(now-since>=dwell&&(!returning||now-lastAction>=1.2))change(id,now);
    }
    return {update,fallback:()=>!quiet&&!active&&retry.has(candidate)};
  }
  root.HonkMusic={create};
})(window);
