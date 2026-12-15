(function(){
 'use strict';
 var P=window.RopeBridgePhysics,C=window.RopeBridgeCrossing,S=window.RopeBridgeSound,data=window.RopeBridgeLevels;
 var levels=data.levels,W=P.W,H=P.H,canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
 var $=function(id){return document.getElementById(id);};
 var palette={coral:'#b95745',mint:'#347c70',purple:'#806197'};
 var names=['brook','mill','lantern','beaver','rabbit','duck','plank','weight','ball','log-raft','winch','bolt','post','flag','crate','bank'];
 var art={},world=null,ready=false,index=0,done={},slow=false,sound=true,paused=false;
 var scale=1,offsetX=0,offsetY=0,dpr=1,frame=0,last=0,acc=0,clock=0,changed=0,winAt=0,blockedAt=0;
 var gesture=null,frays=[],effects=[],ropeButtons={},buttons=[],panels=[];
 var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 var persistence='rope-bridge-v1';
 var saved=null;
 try{saved=JSON.parse(localStorage.getItem(persistence)||'null');}catch(ignore){}
 if(saved){
  if(Number.isInteger(saved.index))index=Math.max(0,Math.min(levels.length-1,saved.index));
  if(saved.done&&typeof saved.done==='object'&&!Array.isArray(saved.done))done=saved.done;
  slow=saved.slow===true;sound=saved.sound!==false;
 }
 S.enable(sound);
 function level(){return levels[index];}
 function keep(){
  try{localStorage.setItem(persistence,JSON.stringify({index:index,done:done,slow:slow,sound:sound}));}catch(ignore){}
 }
 function status(text){$('status').textContent=text;}
 function change(){
  changed=clock;
 }
 function sync(){
  var l=level();
  $('game').dataset.scene=l.theme;
  $('shade').hidden=!paused;
  $('retry').hidden=paused||!world||world.state==='won'||!world.ropes.some(function(r){return r.cut;});
  $('next').hidden=paused||!world||world.state!=='won';
  $('next').setAttribute('aria-label',index===levels.length-1?'回到第一关':'下一关');
  $('title').textContent=l.name;$('hint').textContent=l.tip;
  $('progress').textContent=(index+1)+' / '+levels.length+' · '+data.chapters[l.chapter];
  $('slow').textContent='慢速 '+(slow?'开':'关');$('slow').setAttribute('aria-pressed',String(slow));
  $('sound').textContent='声音 '+(sound?'开':'关');$('sound').setAttribute('aria-pressed',String(sound));
  buttons.forEach(function(button,i){
   button.dataset.done=String(!!done[i+1]);
   if(i===index)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
  });
  panels[l.chapter].open=true;
  Object.keys(ropeButtons).forEach(function(id){
   var r=world.ropes.find(function(item){return item.spec.id===id;});
   ropeButtons[id].disabled=paused||!ready||!world.canCut()||r.cut;
  });
 }
 function playEvent(event){
  S.play(event);
  if(['seat','dock','switch','splash','win'].indexOf(event.kind)!==-1)effects.push({event:event,at:clock});
  if(event.kind==='win'){
   done[level().id]=true;winAt=clock;keep();status('小河狸走到对岸啦。');
  }else if(event.kind==='blocked'){
   blockedAt=clock;change();
   if(world.blocker)status(world.blocker.spec.kind==='crate'?'箱子挡住了小河狸的路。':'路障挡住了小河狸的路。');
   else status(world.stopKind==='step'?'这里太高，小河狸迈不过去。':'小河狸走到了桥断开的地方。');
  }else if(event.kind==='retry')status('零件掉进水里了。点左下角的箭头再试一次。');
 }
 function enter(i){
  index=i;paused=false;gesture=null;frays=[];effects=[];winAt=0;acc=0;change();S.reset();
  world=P.make(level(),playEvent);
  var controls=$('rope-controls');controls.textContent='';ropeButtons={};
  world.ropes.forEach(function(r,n){
   var button=document.createElement('button');
   button.type='button';button.textContent='剪第 '+(n+1)+' 根绳';
   button.onclick=function(){snip(r,P.ropePath(r)[6]);};
   controls.appendChild(button);ropeButtons[r.spec.id]=button;
  });
  panels.forEach(function(panel,n){panel.open=n===level().chapter;});
  sync();keep();status(level().name);draw();
 }
 function resize(){
  var rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
  if(w<1||h<1)return;
  dpr=Math.min(window.devicePixelRatio||1,1.7);
  if(w*h*dpr*dpr>3200000)dpr=Math.sqrt(3200000/(w*h));
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  scale=Math.min(w/W,h/H);offsetX=(w-W*scale)/2;offsetY=(h-H*scale)/2;
  draw();
 }
 function sprite(name,x,y,w,h){
  if(art[name])ctx.drawImage(art[name],x,y,w,h);
 }
 function box(name,x,y,w,h,angle){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle||0);
  sprite(name,-w/2,-h/2,w,h);ctx.restore();
 }
 function path(points){
  if(!points.length)return;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(var i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
 }
 function thread(points,color,width,opacity,dashOffset){
  if(points.length<2)return;
  ctx.save();ctx.globalAlpha=opacity===undefined?1:opacity;ctx.lineCap='round';ctx.lineJoin='round';
  path(points);ctx.strokeStyle='#594a36a6';ctx.lineWidth=width+3;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  ctx.strokeStyle='#fff3ca';ctx.lineWidth=1.3;ctx.setLineDash([2,6]);ctx.lineDashOffset=dashOffset||0;ctx.stroke();
  ctx.restore();
 }
 function drawRope(line,color){
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  path(line);ctx.strokeStyle='#574639';ctx.lineWidth=8;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=6.5;ctx.stroke();
  // Lay the twisted strands along the same curve the finger can cut.
  ctx.beginPath();
  var next=4;
  for(var i=1;i<line.length;i++){
   var a=line[i-1],dx=line[i].x-a.x,dy=line[i].y-a.y,length=Math.hypot(dx,dy);
   if(length===0)continue;
   var ux=dx/length,uy=dy/length;
   for(;next<length;next+=7){
    var x=a.x+ux*next,y=a.y+uy*next;
    ctx.moveTo(x-uy*2-ux*1.3,y+ux*2-uy*1.3);
    ctx.lineTo(x+uy*2+ux*1.3,y-ux*2+uy*1.3);
   }
   next-=length;
  }
  ctx.strokeStyle='#f2ddb2';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
 }
 function drawLashing(rope){
  var s=rope.spec,body=rope.piece.body,h=rope.piece.spec.h;
  ctx.save();ctx.translate(body.position.x,body.position.y);ctx.rotate(body.angle);
  ctx.translate(s.dx||0,0);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-3,-h/2+1);ctx.lineTo(0,h/2-1);
  ctx.moveTo(1,-h/2+1);ctx.lineTo(4,h/2-1);
  ctx.strokeStyle='#574639';ctx.lineWidth=4.5;ctx.stroke();
  ctx.strokeStyle=palette[s.tone];ctx.lineWidth=3;ctx.stroke();ctx.restore();
 }
 function friendly(name,x,feet,height,tilt){
  var img=art[name];if(!img)return;
  var width=height*img.width/img.height;
  ctx.save();ctx.translate(x,feet);ctx.rotate(tilt||0);
  ctx.fillStyle='#385a4830';ctx.beginPath();ctx.ellipse(0,0,width*.41,4,0,0,Math.PI*2);ctx.fill();
  sprite(name,-width/2,-height,width,height);ctx.restore();
 }
 function friends(){
  var l=level(),walking=world.state==='crossing'||world.state==='approaching';
  var won=world.state==='won',leader=world.walker;
  var stopped=world.state==='blocked'||world.state==='retry';
  var recoil=stopped&&world.blocker&&!reduced?Math.max(0,1-(clock-blockedAt)/480):0;
  var lean=stopped&&!world.blocker&&!reduced?.1*Math.min(1,(clock-blockedAt)/210):0;
  var order=index%2?['beaver','duck','rabbit']:['beaver','rabbit','duck'];
  if(l.chapter<2)order=order.slice(0,2);
  order.slice().reverse().forEach(function(name,i){
   var lag=order.length-1-i,x=leader.x-43*lag;
   if(won)x=Math.min(l.finish.x-26*lag,x+Math.max(0,clock-winAt)*.16);
   var point=world.route&&x>=l.start.x?C.pointAt(world.route,x):{x:x,y:l.start.y};
   var moving=walking||won&&x<l.finish.x-26*lag;
   var hop=moving&&!reduced?Math.abs(Math.sin(clock/80-lag))*3:0;
   var jolt=name==='beaver'?recoil:0;
   var tilt=moving&&!reduced?Math.sin(clock/88+lag)*.037:0;
   if(name==='beaver')tilt+=lean-jolt*.12;
   friendly(name,point.x-jolt*5,point.y-hop-jolt*2,name==='beaver'?66:49,tilt);
  });
 }
 function drawStop(){
  if(world.state!=='blocked'&&world.state!=='retry')return;
  var obstacle=world.blocker,age=clock-blockedAt,feet=world.walker;
  if(obstacle){
   var p=obstacle.body.position,s=obstacle.spec;
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(obstacle.body.angle);
   ctx.strokeStyle='#b35339';ctx.lineWidth=3;
   ctx.globalAlpha=reduced?.75:.5+.2*Math.cos(age/190);
   ctx.beginPath();ctx.ellipse(0,0,(s.w||2*s.r)*.57+5,(s.h||2*s.r)*.56+4,0,0,Math.PI*2);ctx.stroke();
   ctx.restore();
  }
  var alpha=Math.max(0,1-age/(obstacle?630:1080));
  if(!reduced&&alpha>0){
   var x=feet.x+(obstacle?24:13),y=feet.y-(obstacle?53:9);
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=obstacle?'#b35339':'#2f7767';ctx.lineCap='round';ctx.lineWidth=3;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+3,y-9);
   ctx.moveTo(x+7,y+4);ctx.lineTo(x+14,y-2);ctx.stroke();ctx.restore();
  }
 }
 function drawTargets(l){
  l.machines.forEach(function(m){
   if(m.kind==='raft')return;
   var x=m.toX===undefined?m.x:m.toX,y=m.toY===undefined?m.y:m.toY;
   if(x===m.x&&y===m.y)return;
   ctx.save();ctx.strokeStyle='#416f6680';ctx.lineWidth=2.5;ctx.setLineDash([7,8]);
   ctx.beginPath();ctx.moveTo(m.x,m.y+8);ctx.lineTo(x,y+8);ctx.stroke();ctx.restore();
   sprite('flag',x+m.w/2-11,y-44,28,41);
  });
  l.docks.forEach(function(s){
   var p=world.pieces[s.body];
   if(p.seated||p.removed)return;
   var w=p.spec.w;
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle||0);ctx.lineWidth=2;ctx.setLineDash([6,7]);
   ctx.strokeStyle='#458477b0';
   ctx.beginPath();ctx.moveTo(-w/2,-10);ctx.lineTo(-w/2+28,-10);
   ctx.moveTo(w/2-28,-10);ctx.lineTo(w/2,-10);ctx.stroke();
   ctx.restore();
  });
 }
 function drawCords(l){
  l.sensors.forEach(function(s){
   l.machines.forEach(function(m){
    if(m.by!==s.id&&!(Array.isArray(m.by)&&m.by.indexOf(s.id)!==-1))return;
    if(m.kind==='raft'){
     var winch=drivePoint(m,l),x=winch.x+(m.sharedWinch?0:26);
     var across=s.x<l.shore[0]&&x>l.shore[1]||s.x>l.shore[1]&&x<l.shore[0];
     var floor=across?H-24:Math.max(s.y,winch.base)+7;
     ctx.save();ctx.strokeStyle=world.facts[s.id]!==undefined?'#d7ae49':'#67544b';ctx.lineWidth=3;
     ctx.beginPath();ctx.moveTo(s.x,s.y+8);ctx.lineTo(s.x,floor);
     ctx.lineTo(x,floor);ctx.lineTo(x,winch.base-11);ctx.stroke();ctx.restore();
     return;
    }
    var low=Math.max(s.y,m.y)+37;
    ctx.save();ctx.lineWidth=2.5;ctx.strokeStyle=world.facts[s.id]!==undefined?'#3f8e72a8':'#ad8065a4';
    ctx.setLineDash([4,7]);ctx.beginPath();ctx.moveTo(s.x,s.y);
    ctx.bezierCurveTo(s.x,low,m.x,low,m.x,m.y);ctx.stroke();ctx.restore();
   });
  });
 }
 function drawPieces(){
  Object.keys(world.pieces).forEach(function(id){
   var p=world.pieces[id],s=p.spec,b=p.body;
   if(p.removed)return;
   var w=s.r?s.r*2:s.w,h=s.r?s.r*2:s.h;
   box(s.kind,b.position.x,b.position.y,w,h,b.angle);
  });
 }
 function drawEffects(){
  if(reduced)return;
  frays=frays.filter(function(f){return clock-f.time<410;});
  frays.forEach(function(f){
   var t=(clock-f.time)/410,end=Math.max(1,Math.round(f.point*(1-t*.58)));
   thread(f.points.slice(0,end+1),f.color,4,1-t);
   var off=28*t*t;
   thread(f.points.slice(f.point).map(function(p){return {x:p.x+f.dx*t,y:p.y+off};}),f.color,4,1-t);
  });
  effects=effects.filter(function(e){return clock-e.at<850;});
  effects.forEach(function(item){
   var t=(clock-item.at)/850,e=item.event;
   ctx.save();ctx.globalAlpha=Math.max(0,1-t);
   var n=e.kind==='win'?13:7;
   for(var i=0;i<n;i++){
    var angle=i*2.399,tint=['#e4c36f','#ffdf92','#d9826f','#85b5a3'][i%4];
    ctx.fillStyle=e.kind==='splash'?'#88c3d0':tint;
    ctx.beginPath();ctx.ellipse(e.x+Math.cos(angle)*t*(25+i*3),e.y+Math.sin(angle)*t*(34+i*2)-13*t,3.5,2.8,angle+t,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  });
 }
 function drawTerrain(l){
  var shore=l.shore,waterline=l.waterline||H-69;
  var bottom=H+offsetY/scale,edge=offsetX/scale;
  var river=art[l.theme],width=shore[1]-shore[0];
  var sourceY=l.theme==='brook'?.93:l.theme==='mill'?.56:.83;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(shore[0],waterline);
  ctx.bezierCurveTo(shore[0]+width*.32,waterline+7,shore[0]+width*.67,waterline-9,shore[1],waterline);
  ctx.lineTo(shore[1],bottom);ctx.lineTo(shore[0],bottom);ctx.closePath();ctx.clip();
  ctx.fillStyle='#a3cbd3';ctx.fillRect(shore[0],waterline-12,width,bottom-waterline+12);
  if(river)ctx.drawImage(river,river.width*.35,river.height*sourceY,river.width*.3,
   river.height*Math.min(.22,1-sourceY),shore[0],waterline-12,width,bottom-waterline+12);
  if(l.waterline){
   ctx.fillStyle='#245d8024';ctx.fillRect(shore[0],waterline-12,width,bottom-waterline+12);
  }
  ctx.restore();
  l.solids.forEach(function(s){
   if(s.dockSide)return;
   if(s.kind!=='bank'){box(s.kind,s.x,s.y,s.w,s.h,s.angle);return;}
   var left=s.x<W/2,inner=shore[left?0:1],outer=left?-edge-3:W+edge+3,top=s.y-s.h/2;
   sprite('bank',Math.min(inner,outer),top,Math.abs(inner-outer),bottom-top+8);
  });
  l.solids.forEach(function(s){
   if(!s.dockSide)return;
   var side=s.dockSide,bank=shore[side>0?1:0];
   box('post',bank+side*13,s.y+22,10,61,-side*.76);
   box('plank',s.x,s.y,s.w,s.h);
  });
 }
 function drivePoint(s,l){
  var side=s.toX>s.x?1:-1,bank=l.shore[side>0?1:0];
  if(s.sharedWinch)return {x:W/2,base:l.shore[2]+5,side:side};
  return {x:bank+side*110,base:l.shore[side>0?3:2],side:side,guide:bank-side*4};
 }
 function drawHaulLine(m,l){
  var s=m.spec,g=drivePoint(s,l),b=m.body.position;
  var points=[{x:b.x+g.side*(s.w/2-9),y:l.waterline-9}];
  if(g.guide!==undefined)points.push({x:g.guide,y:l.waterline-9});
  points.push({x:g.x,y:g.base-32});
  thread(points,'#a98358',3,.92,-Math.abs(b.x-s.x));
  if(g.guide!==undefined)box('bolt',g.guide,l.waterline-9,14,14);
 }
 function drawWinch(m,l){
  var s=m.spec,g=drivePoint(s,l);
  if(s.sharedWinch&&s.id!=='west')return;
  if(s.sharedWinch)box('post',g.x,g.base+55,27,113);
  else{
   box('plank',g.x+24,g.base-2,30,6);
   ctx.save();ctx.fillStyle='#487067';ctx.fillRect(g.x+12,g.base-19,25,14);
   ctx.fillStyle='#71958a';ctx.fillRect(g.x+12,g.base-19,25,4);
   ctx.fillStyle=m.start!==null||world.facts.press!==undefined?'#f6d66e':'#b4c8a5';
   ctx.beginPath();ctx.arc(g.x+32,g.base-12,2.7,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  sprite('winch',g.x-26,g.base-51,60,52);
  var travel=m.body.position.x-s.x;
  if(s.sharedWinch){
   var other=world.machines[1];travel+=Math.abs(other.body.position.x-other.spec.x);
  }
  if(travel){
   ctx.save();ctx.translate(g.x,g.base-32);
   ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.clip();
   ctx.rotate(travel/13);sprite('winch',-26,-19,60,52);ctx.restore();
  }
 }
 function drawRaft(m,l){
  var s=m.spec,b=m.body.position,x=b.x-s.w/2,top=b.y-s.h/2,y=l.waterline;
  ctx.save();
  ctx.beginPath();ctx.rect(x,top,s.w,y-top);ctx.clip();
  sprite('log-raft',x,top,s.w,s.h);
  ctx.restore();
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,s.w,top+s.h-y);ctx.clip();
  ctx.globalAlpha=.49;sprite('log-raft',x,top,s.w,s.h);
  ctx.restore();
  var direction=s.toX>s.x?1:-1;
  box('bolt',b.x+direction*(s.w/2-9),y-9,11,11);
  ctx.save();ctx.strokeStyle='#e1f7ed';ctx.lineCap='round';ctx.lineWidth=2;
  ctx.globalAlpha=.83;
  for(var i=0;i<3;i++){
   var a=x+s.w*(.04+i*.33),w=s.w*.23;
   ctx.beginPath();ctx.moveTo(a,y+1);ctx.quadraticCurveTo(a+w*.52,y+4,a+w,y);ctx.stroke();
  }
  if(m.start!==null&&!m.done){
   var wake=direction>0?x:x+s.w,dir=-direction;
   ctx.globalAlpha=.6;
   ctx.beginPath();ctx.moveTo(wake,y+3);ctx.quadraticCurveTo(wake+dir*15,y+7,wake+dir*30,y+6);ctx.stroke();
  }
  ctx.restore();
 }
 function draw(){
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle=level().theme==='lantern'?'#ded7e8':level().theme==='mill'?'#dce9e3':'#e3eccf';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  var l=level(),landscape=canvas.width>canvas.height*1.15;
  if(landscape)sprite(l.theme,0,0,canvas.width,canvas.height);
  ctx.setTransform(scale*dpr,0,0,scale*dpr,offsetX*dpr,offsetY*dpr);
  if(!landscape)sprite(l.theme,0,0,W,H);
  if(!world||!ready)return;
  drawTerrain(l);
  drawTargets(l);drawCords(l);
  sprite('flag',l.finish.x-14,l.finish.y-58,39,57);
  world.machines.forEach(function(m){if(m.spec.kind==='raft')drawHaulLine(m,l);});
  world.machines.forEach(function(m){
   var s=m.spec,b=m.body;
   if(s.kind==='raft'){drawWinch(m,l);drawRaft(m,l);}
   else{
    if(s.id==='hoist'){
     for(var edge=-1;edge<=1;edge+=2){
      var railTop=s.toY-1,railX=s.x+edge*(s.w/2-13);
      sprite('post',railX-8,railTop,16,H-railTop);
      box('bolt',railX,b.position.y,16,16);
     }
    }
    if(l.id>30&&s.kind==='post'&&s.block){
     var frameTop=s.toY-24;
     sprite('post',s.x-16,frameTop,12,s.y+s.h/2-frameTop+5);
    }
    box(s.kind==='lift'?'plank':s.kind,b.position.x,b.position.y,s.w,s.h,b.angle);
   }
   if(m.rim)box('post',m.rim.position.x,m.rim.position.y,10,26,m.rim.angle);
  });
  l.sensors.forEach(function(s){
   var lit=world.facts[s.id]!==undefined;
   ctx.save();ctx.globalAlpha=lit?.77:.42;
   box('plank',s.x,s.y+5,s.w,12);
   ctx.restore();
   if(lit){
    ctx.fillStyle='#f7d77765';ctx.beginPath();ctx.ellipse(s.x,s.y,27,17,0,0,Math.PI*2);ctx.fill();
   }
   box('bolt',s.x,s.y-(lit?0:3),23,lit?14:19,0);
  });
  var idle=clock-changed;
  var hint=world.canCut()&&!gesture&&idle>=10000&&(idle-10000)%10000<3000;
  world.ropes.forEach(function(r){
   var s=r.spec;
   if(s.mooring){
    var ground=l.shore[s.x<W/2?2:3];
    box('post',s.x,(s.y+ground)/2,20,ground-s.y+12);
   }
   box('bolt',s.x,s.y,24,24,0);
   if(r.cut)return;
   var line=P.ropePath(r);
   if(hint||gesture&&gesture.highlight===r){
    ctx.save();ctx.lineCap='round';ctx.lineWidth=13;ctx.strokeStyle='#fff2a3';
    ctx.globalAlpha=hint&&!reduced?.23+.17*Math.sin(clock/165):.42;path(line);ctx.stroke();ctx.restore();
   }
   drawRope(line,palette[s.tone]||palette.coral);
  });
  drawPieces();
  world.ropes.forEach(function(r){
   if(!r.cut&&!r.piece.removed&&r.piece.spec.kind==='plank')drawLashing(r);
  });
  friends();drawStop();drawEffects();
 }
 function tick(t){
  var dt=last?Math.min(62,t-last):0;last=t;
  if(ready&&!paused&&!document.hidden){
   clock+=dt;var before=world.state;
   if(before!=='won'&&before!=='retry'){
    acc+=dt*(slow?.52:1);
    while(acc>=P.STEP){
     world.step();acc-=P.STEP;
     if(world.state==='won'||world.state==='retry'){acc=0;break;}
    }
   }
   if(before!==world.state)sync();
   draw();
  }
  frame=requestAnimationFrame(tick);
 }
 function coords(event){
  var r=canvas.getBoundingClientRect();
  return {x:(event.clientX-r.left-offsetX)/scale,y:(event.clientY-r.top-offsetY)/scale};
 }
 function snip(rope,point){
  if(!ready||paused||!rope||rope.cut||!world.canCut())return false;
  S.unlock();
  var pts=P.ropePath(rope),hit=1,best=Infinity;
  for(var i=1;i<pts.length-1;i++){
   var gap=Math.hypot(pts[i].x-point.x,pts[i].y-point.y);
   if(gap<best){hit=i;best=gap;}
  }
  if(!world.cut(rope.spec.id,point))return false;
  frays.push({points:pts,point:hit,time:clock,dx:pts[hit].x<pts[0].x?-14:14,color:palette[rope.spec.tone]});
  status('剪断了一根绳。');change();sync();
  return true;
 }
 function down(event,id){
  if(!ready||paused||!world.canCut()||gesture)return false;
  var p=coords(event);change();S.unlock();
  gesture={id:id,start:p,last:p,moved:false,cut:false,highlight:P.hitRope(world.ropes,p,p,P.cutRadius(scale,false))};
  return true;
 }
 function move(event,id){
  if(!gesture||gesture.id!==id)return false;
  var p=coords(event),g=gesture;
  if(Math.hypot(p.x-g.start.x,p.y-g.start.y)*scale>=6)g.moved=true;
  if(g.moved&&!g.cut){
   var r=P.hitRope(world.ropes,g.last,p,P.cutRadius(scale,true));
   if(r)g.cut=snip(r,p);
  }
  g.highlight=g.cut?null:P.hitRope(world.ropes,p,p,P.cutRadius(scale,false));
  g.last=p;return true;
 }
 function up(event,id,cancel){
  if(!gesture||gesture.id!==id)return;
  var g=gesture;
  if(event&&!cancel&&!g.cut){
   var p=coords(event),dragged=Math.hypot(p.x-g.start.x,p.y-g.start.y)*scale>=6;
   var a=g.moved?g.last:dragged?g.start:p;
   snip(P.hitRope(world.ropes,a,p,P.cutRadius(scale,dragged)),p);
  }
  gesture=null;change();
 }
 if(window.PointerEvent){
  canvas.addEventListener('pointerdown',function(e){
   if((e.button===0||e.button===-1)&&down(e,e.pointerId)){
    e.preventDefault();
    if(canvas.setPointerCapture)try{canvas.setPointerCapture(e.pointerId);}catch(ignore){}
   }
  });
  canvas.addEventListener('pointermove',function(e){
   if(!gesture||gesture.id!==e.pointerId)return;
   if(e.getCoalescedEvents)e.getCoalescedEvents().forEach(function(p){move(p,e.pointerId);});
   move(e,e.pointerId);if(e.cancelable)e.preventDefault();
  });
  window.addEventListener('pointerup',function(e){up(e,e.pointerId,false);});
  window.addEventListener('pointercancel',function(e){up(e,e.pointerId,true);});
  canvas.addEventListener('lostpointercapture',function(e){up(e,e.pointerId,true);});
 }else{
  canvas.addEventListener('touchstart',function(e){
   var t=e.changedTouches[0];if(t&&down(t,t.identifier))e.preventDefault();
  },{passive:false});
  window.addEventListener('touchmove',function(e){
   for(var i=0;i<e.changedTouches.length;i++){
    var t=e.changedTouches[i];if(move(t,t.identifier)){e.preventDefault();break;}
   }
  },{passive:false});
  ['touchend','touchcancel'].forEach(function(type){
   window.addEventListener(type,function(e){
    for(var i=0;i<e.changedTouches.length;i++){
     var t=e.changedTouches[i];if(gesture&&t.identifier===gesture.id){up(t,t.identifier,type==='touchcancel');if(e.cancelable)e.preventDefault();break;}
    }
   },{passive:false});
  });
  canvas.addEventListener('mousedown',function(e){if(e.button===0&&down(e,'mouse'))e.preventDefault();});
  window.addEventListener('mousemove',function(e){move(e,'mouse');});
  window.addEventListener('mouseup',function(e){up(e,'mouse',false);});
 }
 function pause(value){
  if(!ready||paused===value)return;
  paused=value;gesture=null;change();sync();
  if(paused)$('resume').focus({preventScroll:true});
  else{$('pause').focus({preventScroll:true});draw();}
 }
 data.chapters.forEach(function(name,n){
  var panel=document.createElement('details'),label=document.createElement('summary'),grid=document.createElement('div');
  var group=levels.filter(function(l){return l.chapter===n;});
  panel.className='level-group';grid.className='levels';label.textContent=group[0].id+'–'+group[group.length-1].id+' · '+name;
  panel.appendChild(label);panel.appendChild(grid);
  group.forEach(function(l){
   var b=document.createElement('button');b.type='button';b.dataset.level=l.id;b.textContent=l.id;
   b.setAttribute('aria-label',l.id+' '+l.name);
   b.onclick=function(){S.unlock();enter(l.id-1);};
   buttons.push(b);grid.appendChild(b);
  });
  panels.push(panel);$('chapters').appendChild(panel);
 });
 $('pause').onclick=function(){S.unlock();pause(true);};
 $('resume').onclick=function(){S.unlock();pause(false);};
 $('retry').onclick=$('restart').onclick=function(){if(ready){S.unlock();enter(index);}};
 $('next').onclick=function(){if(ready&&world.state==='won'){S.unlock();enter((index+1)%levels.length);}};
 $('slow').onclick=function(){slow=!slow;keep();sync();};
 $('sound').onclick=function(){sound=!sound;S.enable(sound);if(sound)S.unlock();keep();sync();};
 document.addEventListener('keydown',function(e){if(e.key==='Escape')pause(!paused);});
 window.addEventListener('resize',resize);
 if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
 document.addEventListener('visibilitychange',function(){last=0;gesture=null;});
 enter(index);resize();
 (window.ClayLoad || Promise).all(names.map(function(name){
  return new Promise(function(resolve,reject){
   var img=new Image();
   img.onload=function(){art[name]=img;resolve(img);};img.onerror=reject;
   img.src='assets/'+name+(['brook','mill','lantern'].indexOf(name)!==-1?'.jpg':'.png');
  });
 })).then(function(){
  ready=true;sync();draw();if(window.ClayLoad) window.ClayLoad.ready();if(!frame)frame=requestAnimationFrame(tick);
 }).catch(function(){if(window.ClayLoad) window.ClayLoad.fail();status('图片加载失败，请刷新再试。');});
 window.RopeBridge={getState:function(){
  return {ready:ready,level:level().id,state:world.state,elapsed:world.elapsed,paused:paused,slow:slow,
   ropes:world.ropes.map(function(r){return {id:r.spec.id,cut:r.cut,path:P.ropePath(r)};}),
   x:offsetX,y:offsetY,scale:scale,completed:Object.keys(done).length,walker:world.walker,
   blockedBy:world.blocker?world.blocker.spec.id:null,stopKind:world.stopKind};
 }};
}());
