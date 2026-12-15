(function (root,factory) {
 'use strict';
 if (typeof module==='object' && module.exports) module.exports=factory();
 else root.FruitDriftVoyage=factory();
}(typeof window==='undefined' ? this : window,function () {
 'use strict';

 var lap=612;
 function clamp(x,a,b) { return Math.max(a,Math.min(b,x)); }
 function smooth(a,b,x) { var t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }
 function span(d,a,b,r) { return smooth(a-r,a,d)*(1-smooth(b,b+r,d)); }
 function center(d) { return Math.sin(d*.052)*6.4+Math.sin(d*.113)*1.42; }
 function slope(d) { return .3328*Math.cos(d*.052)+.16046*Math.cos(d*.113); }
 // Keep a continuous world height across the 612 m scenery wrap.
 function descent(d) {
  var i=Math.floor(d/lap);
  return 1.38*(i+smooth(229,233,d-lap*i));
 }

 // Use a long chord through the bend rather than steering the view with the
 // hull. Its direction only depends on distance, even on a slow device.
 function cameraTrack(run,dock,out) {
  var d=run.distance, s=d%lap;
  out.slope=(center(d+24)-center(d-24))/48;
  // The scene is rebased at water level every frame. Spread the 4 m ledge
  // over 24 m for the observer while the boat still follows its own arc.
  out.rise=descent(d)-1.38*(Math.floor(d/lap)+smooth(219,243,s));
  // Slide towards the receiving basket without pitching down or zooming.
  out.shift=run.x*1.12+(run.course ? 2.25*span(s,dock-2,dock+6,31) : 0);
 }

 // Slow the whole simulation together so ramp landings, harvests and
 // moving obstacles retain their timing relative to the boat.
 function pace(speed) {
  return .9-.20*smooth(7,21,speed);
 }
 function island(d) { return span(d%lap,133,154,8); }
 function firefly(d) { return .53*Math.sin((d-417)*.102); }
 function init(run) {
  run.chain=run.bestChain=run.surf=run.kick=run.drift=run.slip=run.flow=run.skims=0;
  run.fork=0;
  run.secret=false;
  run.comboEpoch=0;
  run.lastCatch=-100;
  run.lastFlow=-100;
  run.flowTime=0;
  run.lastEddy=-100;
 }

 // Most inputs are in river coordinates. Curvature pushes the hull outward;
 // steering back through the bend banks the hull and earns an exit boost.
 function steer(run,aim,dt) {
  var d=run.distance, s=d%lap, x=run.x;
  run.kick=Math.max(0,run.kick-dt);
  run.surf=Math.max(0,run.surf-dt);
  var curve=clamp((slope(d+6)-slope(d-4))*3.3,-1,1);
  var carving=Math.max(0,curve*aim);
  var snow=span(s,520,592,14);
  var sliding=run.speed>6 && !run.stun && !run.lift;
  run.drift+=((sliding ? curve*(.42+.58*Math.abs(aim)) : 0)-run.drift)*dt*5;
  if (sliding && carving>.24) run.slip+=dt*carving;
  else if (run.slip>.28) {
   kick(run,.73,'carve');
   run.slip=0;
  } else run.slip=Math.max(0,run.slip-dt);
  var force=-curve*.115*smooth(5,12,run.speed);
  var rapid=span(s,31,52,6)*(1-smooth(.11,.28,Math.abs(x-.46)));
  var night=span(s,416,480,6);
  var trail=night*(1-smooth(.12,.27,Math.abs(x-firefly(s))));
  var gate=span(s,125,177,10);
  var swift=gate*smooth(.23,.52,x);
  var flow=Math.max(rapid,swift,trail);
  if (flow>.58 && d-run.lastFlow>30) {
   run.lastFlow=d;
   run.events.push({type:'current'});
  }
  run.flowTime=clamp(run.flowTime+(flow>.62 ? dt : -dt*2),0,3);
  run.flow=flow*(.72+.64*run.flowTime/3);
  force+=(firefly(s+4)-x)*trail*.56;
  force+=.29*Math.sin((s-306)*.19)*span(s,307,338,9);
  var eddy=s<100 ? 64 : 493;
  if (Math.abs(s-eddy)<5) {
   var radius=Math.abs(x);
   force+=span(s,eddy-2,eddy+2,3)*(.39*Math.sign(eddy-s)-x*.46);
   if (Math.abs(s-eddy)<1.4 && radius>=.19 && radius<.51 && d-run.lastEddy>10) {
    run.lastEddy=d;
    kick(run,1.38,'eddy');
   }
  }
  if (s<106 || s>170) run.fork=0;
  if (!run.fork && s>=118 && s<162) {
   run.fork=Math.abs(x)>.09 ? Math.sign(x) : aim>.1 ? 1 : -1;
   if (run.course && !run.course.departed) run.course.lane=run.fork;
   run.events.push({type:'route',lane:run.fork});
  }
  if (run.fork) force+=clamp((.56*run.fork-x)*1.3,-.34,.34);
  if (run.course && !run.course.departed) {
   force+=smooth(303,315,s)*clamp((.68-x)*1.07,-.22,.28)*(1-Math.abs(aim));
  }
  var wheel=run.stun ? aim*.17+run.hitSide*.27 : aim*1.12+force;
  run.velocity+=(wheel-run.velocity)*Math.min(1,dt*(8.4-4.3*snow));
  var next=x+run.velocity*dt;
  var boundary=.43*span(s,129,157,11);
  if (run.fork && next*run.fork<boundary) {
   next=run.fork*boundary;
   run.velocity=Math.max(0,run.velocity*run.fork)*run.fork;
  }
  run.x=clamp(next,-.87,.87);
  var slow=gate*smooth(.15,.5,-run.x);
  var core=(1-smooth(.04,.2,Math.abs(x)))*span(s,eddy-1,eddy+1,3);
  return 1-.16*slow-.25*core;
 }

 function kick(run,duration,type) {
  if (run.stun) return;
  run.kick=Math.max(run.kick,duration);
  run.events.push({type:type});
 }

 function breakChain(run) {
  run.chain=0;
  run.comboEpoch++;
 }

 // Only give a close pass once the stern has cleared the entire hit window.
 function skim(run,thing,gap,radius) {
  if (thing.spent || thing.passed || thing.at-run.distance>1.6) return;
  if (thing.at-run.distance>=-1.1) {
   thing.closest=Math.min(thing.closest===undefined ? 2 : thing.closest,gap-radius);
   if (run.lift>.12 || run.immunity) thing.ineligible=true;
  } else {
   thing.passed=true;
   if (!thing.ineligible && thing.closest>=0 && thing.closest<.105 && !run.stun) {
    run.skims++;
    kick(run,.84,'skim');
   }
  }
 }

 function reward(run,thing) {
  if (thing.epoch!==run.comboEpoch || thing.bonus) return;
  if (run.time-run.lastCatch>6.5) run.chain=0;
  run.lastCatch=run.time;
  run.chain++;
  run.bestChain=Math.max(run.bestChain,run.chain);
  if (run.chain%8===5) kick(run,1.25,'streak');
  if (run.chain%8===0 && run.surf<=0) {
   run.surf=5;
   run.events.push({type:'surf'});
   return true;
  }
  return false;
 }

 return {lap:lap,descent:descent,center:center,slope:slope,island:island,firefly:firefly,init:init,
  cameraTrack:cameraTrack,pace:pace,
  steer:steer,skim:skim,reward:reward,breakChain:breakChain,kick:kick};
}));
