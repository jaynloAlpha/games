(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.RopeBridgeCrossing=factory();
}(typeof window==='undefined'?this:window,function(){
 'use strict';
 // The two feet can straddle a short seam. They still need a surface at every step.
 var STRIDE=5,REACH=4.5,STEP_HEIGHT=24;
 function edge(body,w,h){
  var angle=body.angle||0,c=Math.cos(angle),s=Math.sin(angle),sign=c<0?-1:1,p=body.position;
  c*=sign;s*=sign;
  if(c<.83)return null;
  var x=p.x+h*.5*s,y=p.y-h*.5*c;
  return {x1:x-w*.5*c,y1:y-w*.5*s,x2:x+w*.5*c,y2:y+w*.5*s};
 }
 function obstacleAt(x,y,obstacles){
  return obstacles.find(function(o){
   var dx=x-o.body.position.x,dy=y-30-o.body.position.y;
   if(o.spec.r)return Math.abs(dx)<o.spec.r+8&&Math.abs(dy)<o.spec.r+27;
   var a=o.body.angle||0,c=Math.cos(a),s=Math.sin(a);
   return Math.abs(dx*c+dy*s)<o.spec.w*.5+8*Math.abs(c)+28*Math.abs(s)&&
    Math.abs(-dx*s+dy*c)<o.spec.h*.5+28*Math.abs(c)+8*Math.abs(s);
  });
 }
 function pointsAt(x,surfaces){
  var found=[];
  surfaces.forEach(function(s){
   if(!s||x<s.x1-REACH||x>s.x2+REACH)return;
   var t=Math.max(0,Math.min(1,(x-s.x1)/(s.x2-s.x1)));
   var y=s.y1+(s.y2-s.y1)*t;
   found.push({x:x,y:y,right:s.x2,prev:null});
  });
  return found;
 }
 function routeTo(node,kind,obstacle){
  var right=node.right,points=[];
  while(node){points.push({x:node.x,y:node.y});node=node.prev;}
  points.reverse();
  if(kind!=='finish'&&points.length>1){
   // Keep the beaver's paws clear of the obstruction or the open edge.
   var last=points[points.length-1],margin=obstacle?15:8;
   var x=Math.max(points[0].x,Math.min(last.x,right)-margin);
   var stop=pointAt(points,x);
   points=points.filter(function(p){return p.x<x;}).concat(stop);
  }
  return {path:points,kind:kind,obstacle:obstacle||null};
 }
 function trace(start,end,surfaces,obstacles){
  var firstObstacle=obstacleAt(start.x,start.y,obstacles);
  if(firstObstacle)return routeTo(start,'obstacle',firstObstacle);
  var front=pointsAt(start.x,surfaces).filter(function(p){return Math.abs(p.y-start.y)<3;});
  if(!front.length)return routeTo(start,'gap');
  var count=Math.ceil((end.x-start.x)/STRIDE);
  for(var i=1;i<=count;i++){
   var candidates=pointsAt(start.x+(end.x-start.x)*i/count,surfaces);
   var next=[],obstruction=null,lastBeforeObstacle=null;
   candidates.forEach(function(p){
    var nearest=STEP_HEIGHT;
    front.forEach(function(last){
     var h=Math.abs(p.y-last.y);
     if(h<=nearest){nearest=h;p.prev=last;}
    });
    if(!p.prev)return;
    var obstacle=obstacleAt(p.x,p.y,obstacles);
    if(!obstacle)next.push(p);
    else if(!obstruction){obstruction=obstacle;lastBeforeObstacle=p.prev;}
   });
   if(!next.length){
    if(obstruction)return routeTo(lastBeforeObstacle,'obstacle',obstruction);
    return routeTo(front[0],candidates.length?'step':'gap');
   }
   front=next;
  }
  var goal=front.find(function(p){return Math.abs(p.y-end.y)<3;});
  return goal?routeTo(goal,'finish'):routeTo(front[0],'step');
 }
 function pointAt(path,x){
  if(x<=path[0].x)return path[0];
  for(var i=1;i<path.length;i++)if(x<=path[i].x){
   var a=path[i-1],b=path[i],t=(x-a.x)/(b.x-a.x);
   return {x:x,y:a.y+(b.y-a.y)*t};
  }
  return path[path.length-1];
 }
 return {edge:edge,trace:trace,pointAt:pointAt};
}));
