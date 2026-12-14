(function (root) {
 'use strict';
 // A moving 16 x 12 m patch in the current's frame. Shift only whole cells;
 // the UV offset carries the sub-cell part of travel and river bends.
 function create(fine) {
  var T=root.THREE;
  var w=fine ? 160 : 96, h=w*3/4, cell=16/w;
  var dt=1/(fine ? 60 : 30), courant=Math.pow(2.75*dt/cell,2);
  var drag=Math.exp(-2.35*dt), decay=Math.exp(-2.75*dt);
  var height=new Float32Array(w*h), velocity=new Float32Array(w*h);
  var foam=new Float32Array(w*h), edge=new Float32Array(w*h);
  var pixels=new Uint8Array(w*h*4);
  var map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.UnsignedByteType);
  map.minFilter=map.magFilter=T.LinearFilter;
  var origin=new T.Vector2(), ix=0, iz=0, clock=-1, remainder=0;
  var lastX=0, lastZ=0, lastHull=0;
  var old=[{},{}], probes=[{},{}];
  for (var z=0;z<h;z++) for (var x=0;x<w;x++) {
   edge[z*w+x]=Math.min(1,Math.min(x,z,w-1-x,h-1-z)/5);
  }

  function shift(a,dx,dz) {
   if (Math.abs(dx)>=w || Math.abs(dz)>=h) { a.fill(0); return; }
   var n=dz*w+dx;
   a.copyWithin(Math.max(0,-n),Math.max(0,n));
   if (dz>0) a.fill(0,(h-dz)*w);
   if (dz<0) a.fill(0,0,-dz*w);
   if (dx) for (var j=0;j<h;j++) {
    if (dx>0) a.fill(0,(j+1)*w-dx,(j+1)*w);
    else a.fill(0,j*w,j*w-dx);
   }
  }

  // Inject a pressure pulse into the velocity, letting the solver propagate it.
  function push(x,z,radius,force,air) {
   var u=x/cell-ix+w*.5-.5, v=z/cell-iz+h*.5-.5, r=radius/cell;
   var x0=Math.max(1,Math.ceil(u-r)), x1=Math.min(w-2,Math.floor(u+r));
   var z0=Math.max(1,Math.ceil(v-r)), z1=Math.min(h-2,Math.floor(v+r));
   for (var j=z0;j<=z1;j++) for (var i=x0;i<=x1;i++) {
    var weight=1-((u-i)*(u-i)+(v-j)*(v-j))/(r*r);
    if (weight<=0) continue;
    var k=j*w+i;
    velocity[k]+=weight*weight*force*dt;
    foam[k]=Math.min(1,foam[k]+air*weight);
   }
  }

  function step() {
   for (var i=w+1;i<height.length-w-1;i++) {
    if (!edge[i]) continue;
    var lap=height[i-1]+height[i+1]+height[i-w]+height[i+w]-4*height[i];
    velocity[i]=(velocity[i]*drag+courant*lap)*edge[i];
   }
   for (var k=w;k<height.length-w;k++) {
    height[k]=Math.max(-.12,Math.min(.12,height[k]+velocity[k]))*edge[k];
    foam[k]*=decay*edge[k];
   }
  }

  function pack() {
   for (var i=0;i<height.length;i++) {
    var k=i*4, slope=128/cell*edge[i];
    pixels[k]=slope ? Math.max(0,Math.min(255,Math.round(128+(height[i+1]-height[i-1])*slope))) : 128;
    pixels[k+1]=slope ? Math.max(0,Math.min(255,Math.round(128+(height[i+w]-height[i-w])*slope))) : 128;
    pixels[k+2]=255*foam[i];
    pixels[k+3]=Math.round(128+height[i]*1000);
   }
   map.needsUpdate=true;
  }

  function update(run,view,channel,craft,land,hit,contacts,poses) {
   var t=view.time, elapsed=t-clock;
   var reset=clock<0 || elapsed<0 || elapsed>.25 || Math.abs(run.distance-lastDistance)>4 || previousRun!==run;
   var sx=channel, sz=-run.distance+t*2.65, hull=craft.group.position.x+sx;
   var nx=Math.round(sx/cell), nz=Math.round((sz-.75)/cell);
   var moved=nx!==ix || nz!==iz;
   if (reset) {
    velocity.fill(0); height.fill(0); foam.fill(0);
    remainder=0;
   } else if (moved) {
    shift(height,nx-ix,nz-iz); shift(velocity,nx-ix,nz-iz); shift(foam,nx-ix,nz-iz);
   }
   ix=nx; iz=nz;
   origin.set(sx-ix*cell,sz-iz*cell);
   clock=t;
   previousRun=run; lastDistance=run.distance;
   var playing=view.playing && !run.ended && !view.reduced;
   var n=reset || view.reduced ? 0 : Math.floor((remainder+elapsed+1e-7)/dt);
   if (!reset && !view.reduced) remainder+=elapsed-n*dt;
   var fraction=Math.min(1,run.speed/9);
   for (var j=0;j<n;j++) {
    var a=(j+1)/n;
    var x=lastHull+(hull-lastHull)*a, z=lastZ+(sz-lastZ)*a;
    // Upstream pressure and alternating eddies at both shoulders of a rock.
    // A fixed obstacle stays in world space while this patch drifts downstream.
    for (var c=0;c<contacts.length;c++) {
     var shape=contacts[c], pose=poses[c];
     if (!pose.z || shape.y>4 || shape.y< -6) continue;
     var cx=sx+shape.x, cz=sz+shape.y-2.65*(1-a)*elapsed;
     var eddy=Math.sin(t*6.3+cx*3.1);
     var reach=shape.z*.82;
     push(cx,cz+shape.w,.42,.21,dt*1.3);
     push(cx-reach,cz-.12+pose.y*reach,.34,.31*eddy,dt*1.45);
     push(cx+reach,cz-.12-pose.y*reach,.34,-.31*eddy,dt*1.45);
    }
    if (playing && run.lift<.07 && run.speed>.6) {
     for (var s=-1;s<=1;s+=2) {
      var load=fraction*Math.max(.45,1-s*run.velocity*.36);
      push(x+s*.51+run.velocity*.21,z-.58,.32,-.68*load,load*dt*3.8);
      push(x+s*.57-run.velocity*.16,z+.61,.32,.39*load,load*dt*4.3);
     }
    }
    for (var i=0;i<2;i++) {
     var p=probes[i], q=old[i];
     if (!playing || p.depth<=0 || run.lift>.05) continue;
     var plunge=q.depth<=0 && j===0;
     var px=lastX+q.x+(sx+p.x-lastX-q.x)*a, pz=z+q.z+(p.z-q.z)*a;
     push(px,pz,.30,plunge ? -1.5 : -.53,plunge ? .92 : dt*6);
     push(px+(i ? .19 : -.19),pz+.09,.26,.33,dt*3);
    }
    step();
   }
   if (playing && (land || hit)) {
    for (var side=-1;side<=1;side+=2) {
     var strength=land ? 2.4 : side===run.hitSide ? .65 : 1.85;
     push(hull+side*.53,sz+(land ? .08 : -.82),land ? .92 : .65,-strength,1);
    }
   }
   if (reset || n) {
    for (var b=0;b<2;b++) Object.assign(old[b],probes[b]);
    lastHull=hull; lastX=sx; lastZ=sz;
   }
   if (reset || moved || n || land || hit) pack();
  }
  var previousRun, lastDistance;
  return {map:map,origin:origin,probes:probes,update:update};
 }
 root.FruitDriftWaves={create:create};
}(window));
