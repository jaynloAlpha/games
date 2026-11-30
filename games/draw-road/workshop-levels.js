(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./workshop-plan.js'));
 else root.DrawRoadWorkshop=factory(root.DrawRoadWorkshopPlan);
}(typeof window==='undefined'?this:window,function(plan){
 'use strict';
 var parts=['balls','beams','walls','cups','pins','gates','movers','bells','switches','toys','launchers','magnets','sheets'];
 function box(x,y,w,h){return {x:x,y:y,w:w,h:h};}
 function rail(x1,y1,x2,y2){return {x1:x1,y1:y1,x2:x2,y2:y2,w:18,material:'wood'};}
 function floor(x1,x2,y){return rail(x1,y+9,x2,y+9);}
 function copy(value){return JSON.parse(JSON.stringify(value));}
 function sharedNest(){
  return {
   balls:[{id:'red',x:173,y:88,r:16,vx:8.4,cup:'nest'},
    {id:'blue',x:851,y:202,r:16,vx:-8.4,cup:'nest'}],
   beams:[floor(95,929,430)],
   cups:[{id:'nest',open:true,x:512,y:430,w:240,h:74}],
   sheets:[box(353,270,318,163)],
   demo:[[[384,316],[413,414],[611,414],[640,316]]]
  };
 }
 function spring(){
  return {
   balls:[{x:304,y:230,r:16,id:'red',cup:'home'}],
   beams:[floor(215,344,387),rail(335,396,506,416),rail(654,425,813,458),floor(93,193,405)],
   walls:[box(980,480,18,156),box(263,365,14,44)],cups:[{id:'home',x:885,y:524,w:172,h:43}],
   switches:[{id:'ready',x:146,y:396,w:77,h:18,role:'ink'}],
   gates:[{id:'dock',x:330,y:362,w:13,h:57,by:'ready'}],
   launchers:[{id:'fired',x:304,y:369,r:36,ball:'red',vx:12,vy:-2,by:'ready',gate:'dock'}],
   requires:['fired'],sheets:[box(92,165,106,139),box(448,357,266,104)],
   demo:[[[113,199],[168,199],[168,257],[113,257],[113,199]],[[474,406],[688,407]]]
  };
 }
 function forge(base){
  var d=copy(base);
  d.balls[0].iron=true;
  d.beams[2].x2=534;d.beams[2].y2=380;
  d.beams.push(rail(656,411,797,451));
  d.cups[0].y=522;d.cups[0].x=890;d.cups[0].w=180;
  d.walls[0].x=981;d.walls[0].y=482;
  d.magnets=[{id:'caught',x:638,y:345,r:197,ball:'red',release:true}];
  d.gates=[{id:'magnet-door',x:490,y:339,w:15,h:79}];
  d.requires=['caught'];
  return d;
 }
 function checkpoint(layout,point){
  var ball=layout.balls[0], id=point.id||'mark';
  layout.bells=(layout.bells||[]).concat([{id:id,x:point[0],y:point[1],r:point[2]||27,ball:ball.id,presence:!!point.presence}]);
  layout.requires=(layout.requires||[]).concat([id]);
 }
 function transform(source,scale,offsetX,offsetY,prefix,flip,palette){
  var station=copy(source),sign=flip?-1:1,index=0;
  var colors={};
  function x(v){return offsetX+scale*(flip?1024-v:v);}
  function y(v){return offsetY+scale*v;}
  function id(v){return v?prefix+v:v;}
  function signals(value){
   if(Array.isArray(value))return value.map(signals);
   if(value&&typeof value==='object'){
    if(value.clear)return {clear:id(value.clear)};
    if(value.any)return {any:value.any.map(signals)};
    return {count:value.count,signals:value.signals.map(signals)};
   }
   return id(value);
  }
  if(!station.sheets){
   var points=[].concat.apply([],station.demo);
   var left=Math.max(24,Math.min.apply(null,points.map(function(p){return p[0];}))-62);
   var right=Math.min(1000,Math.max.apply(null,points.map(function(p){return p[0];}))+62);
   var top=Math.max(65,Math.min.apply(null,points.map(function(p){return p[1];}))-53);
   var bottom=Math.min(541,Math.max.apply(null,points.map(function(p){return p[1];}))+53);
   station.sheets=[box(left,top,right-left,bottom-top)];
  }
  parts.forEach(function(key){
   station[key]=(station[key]||[]).map(function(s){
    if(key==='sheets'){
     return box(x(flip?s.x+s.w:s.x),y(s.y),s.w*scale,s.h*scale);
    }
    if(s.x!==undefined)s.x=x(s.x);
    if(s.y!==undefined)s.y=y(s.y);
    if(s.x1!==undefined){s.x1=x(s.x1);s.x2=x(s.x2);s.y1=y(s.y1);s.y2=y(s.y2);}
    if(s.toX!==undefined){s.toX=x(s.toX);s.toY=y(s.toY);}
    ['w','h','r'].forEach(function(k){if(s[k])s[k]*=scale;});
    if(s.vx)s.vx*=scale*sign;if(s.vy)s.vy*=scale;
    if(s.tilt)s.tilt*=sign;if(s.rim)s.rim*=sign;
    if(s.slide)s.slide={x:s.slide.x*scale*sign,y:s.slide.y*scale};
    s.scale=scale;
    if(s.mass)s.mass*=scale*scale;
    if(s.load)s.load*=scale*scale;
    if(key==='balls'){
     s.color=s.iron?'iron':(palette&&station.balls.length===1?palette[0]:s.id);
     if(s.cup){s.delivery=id('delivery'+index);colors[s.cup]=s.color;}
     index++;
    }
    if(key==='cups')s.color=colors[s.id];
    ['id','ball','actor','cup','signal','gate'].forEach(function(k){if(s[k])s[k]=id(s[k]);});
    if(s.by)s.by=signals(s.by);
    return s;
   });
  });
  station.demo=station.demo.map(function(path){
   return path.map(function(p){return [x(p[0]),y(p[1])];});
  });
  station.requires=signals(station.requires||[]);
  station.deliveries=station.balls.filter(function(s){return !!s.cup;});
  station.link=station.deliveries.length===1?station.deliveries[0].delivery:station.deliveries.map(function(s){return s.delivery;});
  station.firstSignal=(station.bells[0]||station.switches[0]||{}).id||
   (station.beams.find(function(s){return !!s.signal;})||{}).signal||station.link;
  station.localGoal=station.launchers[0]||station.magnets[0]||station.gates[0]||station.movers[0];
  return station;
 }
 function couple(right,left,mode){
  var machine=right.localGoal;
  if(!machine)return;
  var local=machine.by?[machine.by]:[];
  if(mode==='trip')machine.by=local.concat([left.firstSignal]);
  else if(mode==='empty')machine.by=local.concat([{clear:left.firstSignal}]);
  else if(mode==='either')machine.by={any:(local.length?local:[left.firstSignal]).concat([left.link])};
  else if(mode==='count')machine.by={count:2,signals:local.concat([left.firstSignal,left.link])};
  else machine.by=local.concat([left.link]);
  if(right.launchers.length||right.magnets.length)right.gates[0].by=machine.by;
 }
 function compile(base,recipe,number,group){
  var type=recipe[0],left=recipe[1],right=recipe[2],name=recipe[3],tip=recipe[4],variant=recipe[5]||{};
  function source(key,second){
   if(key==='N')return sharedNest();
   if(key==='S')return spring();
   if(key==='M')return forge(base[1]);
   var d=copy(base[key-1]);
   if(key===33||key===35){
    d.movers[0].toY-=24;
    if(!second)d.movers[0].tilt+=.10;
   }
   if(key===35&&second){
    d.movers[0].toY-=10;
    d.movers[0].tilt+=.12;
   }
   if(key===29&&second){
    // The gate overlaps the downhill track, so a waiting ball can roll away after it opens.
    var exit=d.beams[d.beams.length-1],gate=d.gates[0];
    exit.y2+=36;
    d.cups[0].y+=36;d.walls[0].y+=36;
    gate.x=690;gate.h=104;
    gate.y=exit.y1+(exit.y2-exit.y1)*(gate.x-exit.x1)/(exit.x2-exit.x1)-gate.h/2;
   }
   if(key===48){
    d.beams[2].x2=783;
    d.beams[3].x1=849;
    d.demo[1][1][0]=873;
    d.walls.push(box(824,458,15,104));
   }
   return d;
  }
  var one=source(left);
  if(variant.mark)checkpoint(one,variant.mark);
  if(variant.density)one.balls[0].density=variant.density;
  if(variant.width)one.cups[0].w+=variant.width;
  if(variant.small)one.balls[0].r-=variant.small;
  var two=right?source(right,true):null,scale=two ? .485 : (variant.scale||.91);
  var x=two?7:((1024-1024*scale)/2),y=two?112:31;
  if(two&&type==='empty'){
   var sensor=one.switches[0]||one.bells[0];if(sensor)sensor.presence=true;
   if(one.switches[0]&&!one.switches[0].load)one.switches[0].hold=true;
  }
  var a=transform(one,scale,x,y,'a-',!!variant.flip,two?['red','yellow']:null);
  var b=two?transform(two,scale,521,174,'b-',!!variant.reverse,['blue','yellow']):null;
  if(b&&type!=='parallel')couple(b,a,type);
  var spare=number<=110&&[41,43,44,45].indexOf(left)===-1&&[41,43,44,45].indexOf(right)===-1?1:0;
  var level={id:number,group:group,name:name,tip:tip,
   physicsScale:scale,budget:a.demo.length+(b?b.demo.length:0)+spare,ink:740*scale,
   theme:variant.theme||(number<91?'garden':number<141?'workbench':'factory'),
   demo:a.demo.concat(b?b.demo:[]),requires:a.requires.concat(b?b.requires:[]),duration:b?17500:12000};
  parts.forEach(function(k){level[k]=a[k].concat(b?b[k]:[]);});
  if(b){
   level.walls.push(box(512,320,11,348));
   level.links=a.deliveries.map(function(ball){
    var cup=a.cups.find(function(c){return c.id===ball.cup;});
    return {id:ball.delivery,x:cup.x,y:cup.y};
   });
  }
  return level;
 }
 return function(base){
  var out=[],groups=[];
  plan.forEach(function(chapter,g){
   groups.push(chapter[0]);
   chapter[1].forEach(function(recipe){
    out.push(compile(base,recipe,51+out.length,10+g));
   });
  });
  return {levels:out,groups:groups};
 };
}));
