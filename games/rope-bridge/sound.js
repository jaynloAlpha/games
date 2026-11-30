(function(){
 'use strict';
 var ctx=null,noise=null,enabled=true,lastImpact=-1000;
 function unlock(){
  if(!enabled)return;
  try{
   var Audio=window.AudioContext||window.webkitAudioContext;
   if(!ctx&&Audio){
    ctx=new Audio();noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate);
    var a=noise.getChannelData(0);
    for(var i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   }
   if(ctx&&ctx.state!=='running')ctx.resume().catch(function(){});
  }catch(ignore){}
 }
 function tone(freq,end,gain,duration,delay,wave){
  if(!ctx||!enabled||ctx.state!=='running')return;
  var t=ctx.currentTime+(delay||0),s=ctx.createOscillator(),v=ctx.createGain();
  s.type=wave||'sine';s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(end,t+duration);
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.005);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);
  s.connect(v);v.connect(ctx.destination);
  s.onended=function(){s.disconnect();v.disconnect();};
  s.start(t);s.stop(t+duration+.01);
 }
 function texture(freq,gain,duration,type){
  if(!noise||!enabled||ctx.state!=='running')return;
  var t=ctx.currentTime,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();
  s.buffer=noise;f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=.86;
  v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
  s.connect(f);f.connect(v);v.connect(ctx.destination);
  s.onended=function(){s.disconnect();f.disconnect();v.disconnect();};
  s.start(t);s.stop(t+duration);
 }
 function play(e){
  if(!enabled||!ctx)return;
  if(e.kind==='cut'&&ctx.state!=='running'){
   ctx.resume().then(function(){if(ctx.state==='running')play(e);}).catch(function(){});
   return;
  }
  if(e.kind==='cut'){
   texture(2450,.23,.057);tone(540,188,.11,.12,0,'triangle');
  }else if(e.kind==='bump'&&e.time-lastImpact>100){
   lastImpact=e.time;texture(490,.055*e.strength,.065);tone(153,86,.12*e.strength,.081,0,'triangle');
  }else if(e.kind==='seat'||e.kind==='dock'){
   texture(885,.16,.07);tone(246,126,.15,.09,0,'triangle');tone(521,468,.056,.13,.049);
  }else if(e.kind==='switch'){
   tone(640,541,.094,.19,0,'triangle');tone(959,908,.038,.23,.012);
  }else if(e.kind==='machine'){
   texture(320,.052,.19);tone(207,265,.046,.20,0,'triangle');
  }else if(e.kind==='splash'){
   texture(800,.10,.23,'lowpass');tone(290,145,.055,.16);
  }else if(e.kind==='blocked'){
   if(e.id==='gap'||e.id==='step')tone(392,280,.051,.18,0,'triangle');
   else{texture(430,.085,.08);tone(228,151,.084,.13,0,'triangle');tone(390,303,.051,.19,.08);}
  }else if(e.kind==='win'){
   [392,494,587,784].forEach(function(f,i){tone(f,f*.97,.077,.28,i*.09,'triangle');});
  }
 }
 window.RopeBridgeSound={unlock:unlock,play:play,enable:function(on){enabled=on;},reset:function(){lastImpact=-1000;}};
}());
