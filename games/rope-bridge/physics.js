(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('../draw-road/vendor/matter-0.20.0.min.js'),require('./crossing.js'));
 else root.RopeBridgePhysics=factory(root.Matter,root.RopeBridgeCrossing);
}(typeof window==='undefined'?this:window,function(M,C){
 'use strict';
 var W=960,H=540,STEP=1000/120,DYNAMIC=1,FIXTURE=2,TARGET=4;
 var Body=M.Body,Bodies=M.Bodies,Composite=M.Composite,Constraint=M.Constraint,Engine=M.Engine;
 function vector(x,y){return {x:x,y:y};}
 function rotated(x,y,angle){return vector(x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle));}
 function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
 function distanceToSegment(p,a,b){
  var x=b.x-a.x,y=b.y-a.y,d=x*x+y*y;
  var t=d?Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/d)):0;
  return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
 }
 function crossing(a,b,c,d){
  var abx=b.x-a.x,aby=b.y-a.y,cdx=d.x-c.x,cdy=d.y-c.y;
  var det=abx*cdy-aby*cdx;
  if(Math.abs(det)<.0001)return null;
  var dx=c.x-a.x,dy=c.y-a.y;
  var u=(dx*cdy-dy*cdx)/det,v=(dx*aby-dy*abx)/det;
  return u>=0&&u<=1&&v>=0&&v<=1?u:null;
 }
 function connection(spec,body){
  var offset=rotated(spec.dx||0,spec.dy||0,body.angle);
  return vector(body.position.x+offset.x,body.position.y+offset.y);
 }
 function ropePath(rope){
  var a=rope.spec,b=connection(a,rope.piece.body),sag=Math.min(17,Math.max(0,rope.length-distance(a,b))*.6);
  var points=[];
  for(var i=0;i<=12;i++){var t=i/12;points.push(vector(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+4*t*(1-t)*sag));}
  return points;
 }
 function cutRadius(scale,swipe){return Math.min(swipe?36:48,(swipe?15:22)/scale);}
 function hitRope(ropes,a,b,radius){
  var closest=null,limit=radius,first=Infinity;
  ropes.forEach(function(rope){
   if(rope.cut)return;
   var points=ropePath(rope);
   for(var i=1;i<points.length;i++){
    var c=points[i-1],d=points[i];
    var at=crossing(a,b,c,d);
    var gap=at!==null?0:Math.min(distanceToSegment(a,c,d),distanceToSegment(b,c,d),
     distanceToSegment(c,a,b),distanceToSegment(d,a,b));
    if(gap<limit||at!==null&&at<first){
     limit=gap;first=at===null?Infinity:at;closest=rope;
    }
   }
  });
  return closest;
 }
 function make(level,emit){
  var engine=Engine.create({positionIterations:10,velocityIterations:8,constraintIterations:6,enableSleeping:false});
  engine.gravity.y=.91;
  var world=engine.world,pieces={},ropes=[],machines=[],fixtures=[],facts={},events=[];
  var elapsed=0,state='playing';
  var plan=null,walkX=level.start.x,walkSince=null,nextScan=0,started=false;
  function event(kind,x,y,id,strength){
   var e={kind:kind,x:x,y:y,id:id,time:elapsed,strength:strength||1};
   events.push(e);if(emit)emit(e);
  }
  function record(id,kind,x,y){
   if(!Object.prototype.hasOwnProperty.call(facts,id)){facts[id]=elapsed;event(kind,x,y,id);}
  }
  function active(by){
   return !by||(Array.isArray(by)?by.every(active):Object.prototype.hasOwnProperty.call(facts,by));
  }
  function staticRect(spec,role){
   var body=Bodies.rectangle(spec.x,spec.y,spec.w,spec.h,{angle:spec.angle||0,isStatic:true,
    isSensor:role==='sensor',collisionFilter:{category:role==='sensor'?TARGET:FIXTURE,mask:DYNAMIC}});
   body.plugin.bridgeRole=role;body.plugin.bridgeId=spec.id;
   Composite.add(world,body);
   return body;
  }
  (level.solids||[]).forEach(function(s){fixtures.push({spec:s,body:staticRect(s,'solid')});});
  level.pieces.forEach(function(s){
   var options={angle:s.angle||0,density:s.density||.0019,friction:.29,frictionStatic:.62,restitution:s.kind==='ball'?.22:.04,
    frictionAir:s.kind==='ball'?.0015:.006,collisionFilter:{category:DYNAMIC,mask:DYNAMIC|FIXTURE|TARGET}};
   var body=s.r?Bodies.circle(s.x,s.y,s.r,options):Bodies.rectangle(s.x,s.y,s.w,s.h,options);
   body.plugin.bridgeId=s.id;body.plugin.bridgeRole='piece';
   pieces[s.id]={spec:s,body:body,seated:false,removed:false,settled:0};
   Composite.add(world,body);
  });
  (level.machines||[]).forEach(function(s){
   var body=staticRect(s,'machine'),rim=s.rim?staticRect({x:s.x,y:s.y,w:10,h:26},'rim'):null;
   machines.push({spec:s,body:body,rim:rim,progress:0,start:null,done:false});
  });
  (level.sensors||[]).forEach(function(s){staticRect(s,'sensor');});
  (level.ropes||[]).forEach(function(s){
   var piece=pieces[s.body]||machines.find(function(m){return m.spec.id===s.body;});
   var length=s.length||distance(s,connection(s,piece.body)),joint=null;
   if(!piece.body.isStatic){
    joint=Constraint.create({pointA:vector(s.x,s.y),bodyB:piece.body,pointB:rotated(s.dx||0,s.dy||0,piece.body.angle),
     length:length,stiffness:.96,damping:.035});
    Composite.add(world,joint);
   }
   ropes.push({spec:s,piece:piece,constraint:joint,length:length,cut:false});
  });
  function canCut(){return state==='playing'||state==='approaching'||state==='blocked';}
  function cut(id,point){
   if(!canCut())return false;
   var rope=ropes.find(function(r){return r.spec.id===id&&!r.cut;});
   if(!rope)return false;
   var path=ropePath(rope),center=point||path[6];
   rope.cut=true;
   started=true;
   if(rope.constraint)Composite.remove(world,rope.constraint);
   record('cut-'+id,'cut',center.x,center.y);
   return true;
  }
  function positionRim(m,angle,moving){
   if(!m.rim)return;
   var s=m.spec,p=m.body.position,offset=rotated(s.rim*(s.w/2-5),-s.h/2-13,angle);
   Body.setPosition(m.rim,vector(p.x+offset.x,p.y+offset.y),moving);
   Body.setAngle(m.rim,angle,moving);
  }
  machines.forEach(function(m){positionRim(m,m.body.angle,false);});
  function animateMachine(m){
   var s=m.spec,angle=s.angle||0;
   if(m.done)return;
   if(m.start===null){
    if(!active(s.by))return;
    m.start=elapsed;event('machine',s.x,s.y,s.id,.8);
   }
   var t=Math.min(1,(elapsed-m.start)/(s.duration||1250));
   var ease=t*t*(3-2*t),tilt=s.lateTilt?Math.max(0,(t-.65)/.35):ease;
   var rotation=angle+((s.toAngle||0)-angle)*tilt;
   m.progress=t;
   Body.setPosition(m.body,vector(s.x+((s.toX===undefined?s.x:s.toX)-s.x)*ease,s.y+((s.toY===undefined?s.y:s.toY)-s.y)*ease),true);
   Body.setAngle(m.body,rotation,true);
   positionRim(m,rotation,true);
   if(t===1){
    m.done=true;Body.setVelocity(m.body,vector(0,0));Body.setAngularVelocity(m.body,0);
    if(m.rim){Body.setVelocity(m.rim,vector(0,0));Body.setAngularVelocity(m.rim,0);}
    record('at-'+s.id,'dock',m.body.position.x,m.body.position.y);
   }
  }
  function hasSupport(body,allowed){
   return engine.pairs.list.some(function(pair){
    if(!pair.isActive||pair.isSensor)return false;
    var c=pair.collision,ny=c.normal.y;
    if(Math.abs(ny)<.29)return false;
    var upper=ny>0?c.parentB:c.parentA,lower=ny>0?c.parentA:c.parentB;
    return upper===body&&(!allowed||allowed.indexOf(lower.plugin.bridgeId)!==-1);
   });
  }
  function alignDock(s){
   var piece=pieces[s.body],b=piece.body,p=b.position,angle=s.angle||0;
   if(piece.seated||piece.removed||!active(s.by))return;
   var off=Math.atan2(Math.sin(b.angle-angle),Math.cos(b.angle-angle));
   if(Math.abs(p.x-s.x)>(s.dx||24)||Math.abs(p.y-s.y)>(s.dy||15)||
    !piece.spec.r&&Math.abs(off)>(s.da||.21)||b.speed>(s.speed||3.3)||!hasSupport(b,s.supports))return;
   piece.seated={x:p.x,y:p.y,angle:b.angle,time:elapsed};
   record('seat-'+s.body,'seat',s.x,s.y);
  }
  function checkSensor(spec,other){
   var piece=pieces[other.plugin.bridgeId];
   if(!piece||piece.removed||spec.actor&&spec.actor!==piece.spec.id||spec.minMass&&other.mass<spec.minMass||!active(spec.by))return;
   record(spec.id,'switch',spec.x,spec.y);
  }
  var sensors={};
  (level.sensors||[]).forEach(function(s){sensors[s.id]=s;});
  function trackContacts(pairs,first){
   pairs.forEach(function(pair){
    var a=pair.bodyA.parent,b=pair.bodyB.parent;
    if(a.plugin.bridgeRole==='sensor')checkSensor(sensors[a.plugin.bridgeId],b);
    if(b.plugin.bridgeRole==='sensor')checkSensor(sensors[b.plugin.bridgeId],a);
    if(first&&!pair.isSensor&&(!a.isStatic||!b.isStatic)){
     var n=pair.collision.normal,v=(a.velocity.x-b.velocity.x)*n.x+(a.velocity.y-b.velocity.y)*n.y;
     if(Math.abs(v)>3.8){var body=a.isStatic?b:a;event('bump',body.position.x,body.position.y,body.plugin.bridgeId,Math.min(1,Math.abs(v)/16));}
    }
   });
  }
  M.Events.on(engine,'collisionStart',function(e){trackContacts(e.pairs,true);});
  M.Events.on(engine,'collisionActive',function(e){trackContacts(e.pairs,false);});
  function supported(p){
   return hasSupport(p.body)||ropes.some(function(r){
    return r.piece===p&&!r.cut&&distance(r.spec,connection(r.spec,p.body))>=r.length-2;
   });
  }
  function scanRoute(){
   var surfaces=[],obstacles=[];
   fixtures.forEach(function(e){
    if(e.spec.walk)surfaces.push(C.edge(e.body,e.spec.w,e.spec.h));
    if(e.spec.block)obstacles.push(e);
   });
   machines.forEach(function(m){
    if(m.done&&m.spec.walk)surfaces.push(C.edge(m.body,m.spec.w,m.spec.h));
    if(m.spec.block)obstacles.push(m);
   });
   Object.keys(pieces).forEach(function(id){
    var p=pieces[id],s=p.spec;
    if(p.removed)return;
    if(s.kind==='plank'){
     if(p.settled>=150)surfaces.push(C.edge(p.body,s.w,s.h));
    }else if(s.block!==false)obstacles.push(p);
   });
   return C.trace(level.start,level.finish,surfaces,obstacles);
  }
  function piecesHaveSettled(){
   return Object.keys(pieces).every(function(id){
    var p=pieces[id];
    return p.removed||p.spec.block===false||p.body.speed<1.1;
   });
  }
  function updateWalk(){
   if(!started)return;
   if(elapsed>=nextScan){
    nextScan=elapsed+STEP*5;
    var previous=plan;
    plan=scanRoute();
    var next=plan.kind==='finish'?'crossing':'approaching';
    var end=plan.path[plan.path.length-1];
    if(state==='playing'){
     if(!piecesHaveSettled())walkSince=null;
     else{
      if(walkSince===null)walkSince=elapsed;
      if(elapsed-walkSince>=300)state=next;
     }
    }else if(state==='blocked'&&next==='approaching'&&end.x<=walkX+8&&previous.obstacle===plan.obstacle){
     walkX=Math.min(walkX,end.x);
    }else state=next;
   }
   if(state!=='approaching'&&state!=='crossing')return;
   var target=plan.path[plan.path.length-1];
   walkX=Math.min(target.x,walkX+STEP*.142);
   if(walkX<target.x)return;
   if(plan.kind!=='finish'){
    state='blocked';event('blocked',target.x,target.y-32,plan.obstacle?plan.obstacle.spec.id:plan.kind);
   }else{
    state='won';event('win',walkX,level.finish.y-16,'win');
   }
  }
  function step(){
   if(state==='won'||state==='retry')return state;
   elapsed+=STEP;
   machines.forEach(animateMachine);
   ropes.forEach(function(r){
    if(!r.cut&&r.constraint)r.constraint.stiffness=distance(r.spec,connection(r.spec,r.piece.body))>r.length-.45?.96:0;
   });
   Engine.update(engine,STEP);
   (level.docks||[]).forEach(alignDock);
   Object.keys(pieces).forEach(function(id){
    var p=pieces[id],v=p.body.position;
    if(!p.removed&&p.spec.kind==='plank'){
     var still=p.body.speed<1.25&&Math.abs(p.body.angularVelocity)<.025&&supported(p);
     p.settled=still?p.settled+STEP:0;
    }
    if(p.removed||v.y<H+42&&v.x>-130&&v.x<W+130)return;
    p.removed=true;Composite.remove(world,p.body);
    event('splash',Math.max(22,Math.min(W-22,v.x)),level.waterline||H-69,id);
   });
   updateWalk();
   if(state==='blocked'&&plan.kind!=='obstacle'&&(level.requiredPieces||[]).some(function(id){return pieces[id].removed;})){
    state='retry';event('retry',W/2,410,'retry');
   }
   return state;
  }
  return {pieces:pieces,ropes:ropes,machines:machines,facts:facts,events:events,step:step,cut:cut,canCut:canCut,
   get elapsed(){return elapsed;},get state(){return state;},
   get route(){return plan&&plan.path;},get blocker(){return plan&&plan.obstacle;},get stopKind(){return plan&&plan.kind;},
   get walker(){return plan&&state!=='playing'?C.pointAt(plan.path,walkX):level.start;}};
 }
 return {W:W,H:H,STEP:STEP,make:make,ropePath:ropePath,hitRope:hitRope,cutRadius:cutRadius};
}));
