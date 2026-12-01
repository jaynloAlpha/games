(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./extra-levels.js'));
 else root.RopeBridgeLevels=factory(root.RopeBridgeExtraLevels);
}(typeof window==='undefined'?this:window,function(expand){
 'use strict';
 var W=960,levels=[];
 var chapters=['先看桥缺哪一段','有些绳子要留着','用旁边的机关修桥','船也是桥的一段','一块板做两件事'];
 function rect(id,x,y,w,h,kind){return {id:id,x:x,y:y,w:w,h:h,kind:kind};}
 function board(id,x,y,w){return rect(id,x,y,w,22,'plank');}
 function layout(left,right,high,low){
  return {shore:[left||294,right||666,high||424,low||high||424],
   pieces:[],solids:[],ropes:[],docks:[],sensors:[],machines:[],requiredPieces:[],demo:[]};
 }
 function terrain(l,id,x1,x2,top,walk,kind){
  var h=kind==='bank'?Math.max(112,562-top):Math.max(24,531-top);
  var piece=rect(id,(x1+x2)/2,top+h/2,x2-x1,h,kind||'post');
  piece.walk=!!walk;
  l.solids.push(piece);return piece;
 }
 function tie(l,id,body,x,y,dx,dy,tone){
  l.ropes.push({id:id,body:body.id,x:x,y:y,dx:dx||0,dy:dy||0,tone:tone||'coral'});
 }
 function suspend(l,body,id,top,tone){
  l.pieces.push(body);
  tie(l,id,body,body.x,top,0,-(body.r||body.h/2)+3,tone);
  return body;
 }
 function preview(l,p,x,y,angle){
  l.docks.push({body:p.id,x:x,y:y,angle:angle||0,dx:44,dy:19,da:.24});
 }
 function fallingBoard(l,id,left,right,y,top,tone){
  var p=suspend(l,board(id,(left+right)/2,y,right-left),id,top,tone);
  l.requiredPieces.push(id);
  return p;
 }
 function hazard(l,id,x,y,top,w,h){
  var p=rect(id,x,y,w||48,h||58,'crate');p.density=.0026;
  suspend(l,p,id,top,'purple');return p;
 }
 function blockBank(l,x,far,raised){
  var s=l.shore;
  hazard(l,'crate',x===undefined?(far?s[1]+30:s[0]-31):x,Math.min(raised?137:196,s[far?3:2]-101),raised?51:69,51,59);
 }
 function mirror(l){
  var s=l.shore;l.shore=[W-s[1],W-s[0],s[3],s[2]];
  ['pieces','solids','ropes','docks','sensors','machines'].forEach(function(k){
   l[k].forEach(function(p){
    p.x=W-p.x;
    if(p.toX!==undefined)p.toX=W-p.toX;
    if(p.dx&&k==='ropes')p.dx=-p.dx;
    if(p.angle)p.angle=-p.angle;
    if(p.dockSide)p.dockSide=-p.dockSide;
   });
  });
  return l;
 }
 function add(name,tip,l,chapter,theme){
  var s=l.shore,id=levels.length+1;
  terrain(l,'near-bank',-8,s[0],s[2],true,'bank');
  terrain(l,'far-bank',s[1],968,s[3],true,'bank');
  l.start={x:s[0]-79,y:s[2]};
  l.finish={x:s[1]+74,y:s[3]};
  var colors=['coral','mint','purple'],offset=(id+Math.floor(id/4))%3;
  l.ropes.forEach(function(r){r.tone=colors[(colors.indexOf(r.tone)+offset)%3];});
  l.id=id;l.name=name;l.tip=tip;l.chapter=chapter===undefined?Math.floor((id-1)/6):chapter;
  l.theme=theme||(id<=12?'brook':id<=24?'mill':'lantern');
  levels.push(l);
 }
 function flat(left,right,block){
  var l=layout(left,right),s=l.shore;
  var p=fallingBoard(l,'span',s[0]-24,s[1]+24,235,79,'coral');
  preview(l,p,p.x,s[2]-11);
  if(block)blockBank(l);
  l.demo=[['span',120]];return l;
 }
 function segmented(opts){
  opts=opts||{};
  var l=layout(opts.left||294,opts.right||666,opts.high||424,opts.low||424),s=l.shore,m=opts.mid||480;
  var separation=opts.step?15:5;
  if(opts.step){
   terrain(l,'left-pier',m-47,m-separation/2,s[2],false);
   terrain(l,'right-pier',m+separation/2,m+49,s[3],false);
   terrain(l,'middle-step',m-6,m+6,s[2]-1,true,'plank');
  }else terrain(l,'pier',m-29,m+29,s[2],true);
  var a=fallingBoard(l,'west',s[0]-12,m-separation/2,218,77,'coral');
  var b=fallingBoard(l,'east',m+separation/2,s[1]+12,254,106,'mint');
  preview(l,a,a.x,s[2]-11);preview(l,b,b.x,s[3]-11);
  if(opts.block==='center')hazard(l,'crate',m,134,45,45,62);
  else if(opts.block)blockBank(l,undefined,opts.block==='far');
  l.demo=[['west',130],['east',970]];return l;
 }
 function swingLeaf(l,id,from,top,w,theta,reverse,openAngle){
  var edge=w/2-12,axis=from+15,bodyY=top+7,sign=reverse?-1:1,opening=openAngle||0;
  var center=axis+edge*Math.cos(opening);
  function x(a){return reverse?W-a:a;}
  var p=board(id,x(center),bodyY+edge*Math.sin(opening),w);p.angle=opening*sign;
  l.pieces.push(p);l.requiredPieces.push(id);
  tie(l,id+'-short',p,x(axis),bodyY-90,-edge*sign,0,'mint');
  tie(l,id+'-long',p,x(axis+edge*2*Math.cos(opening)),77,edge*sign,0,'coral');
  return {
   far:axis+(w-23)*Math.cos(theta),
   y:Math.round(bodyY+(w-23)*Math.sin(theta)+10*Math.cos(theta)),
   p:p
  };
 }
 function incline(opts){
  opts=opts||{};
  var l=layout(),left=opts.left||302,top=opts.top||282,width=opts.w||327,theta=opts.angle||.39;
  var f=swingLeaf(l,'leaf',left,top,width,theta);
  l.shore=[left,Math.round(f.far-11),top,f.y];
  if(opts.block){
   var far=opts.block==='far';
   blockBank(l,opts.clearance?l.shore[far?1:0]+(far?88:-48):undefined,far,opts.clearance);
  }
  l.demo=[['leaf-long',125]];
  return l;
 }
 function centerSwing(opts){
  opts=opts||{};
  var left=opts.left||252,top=opts.top||291,w=opts.width||240,theta=opts.angle||.46;
  var l=layout(),f=swingLeaf(l,'west',left,top,w,theta,false,-.55);
  swingLeaf(l,'east',left,top,w,theta,true,-.55);
  l.shore=[left,W-left,top,top];
  terrain(l,'meeting',450,510,f.y-25,true);
  blockBank(l,undefined,opts.block!=='near');
  l.demo=[['west-long',120],['east-long',850]];
  return l;
 }
 function ball(id,x,y,r){return {id:id,x:x,y:y,r:r,kind:'ball',block:false};}
 function pressureTray(l,id,x,top,actor,mass){
  var floor=rect(id+'-rest',x,top+8,116,16,'plank');
  l.solids.push(floor);
  l.sensors.push({id:id,x:x,y:top-5,w:88,h:18,actor:actor,minMass:mass});
 }
 function weight(l,id,x,y,top,size,density){
  var p=rect(id,x,y,size||52,size||52,'weight');p.density=density||.004;
  suspend(l,p,id,top,'purple');return p;
 }
 function gate(l,id,x,y,by){
  l.machines.push({id:id,kind:'post',x:x,y:y-23,toY:y-149,w:24,h:46,by:by,block:true,duration:880});
 }
 function finishSensor(l,id,actor){
  var s=l.shore;
  l.sensors.push({id:id,actor:actor,x:s[1]+31,y:s[3]-22,w:115,h:51});
  l.solids.push(Object.assign(rect(id+'-rim',s[1]+149,s[3]-13,15,26,'post'),{block:true}));
 }
 function swingWithGate(double){
  var l=incline({left:302,top:282,w:327,angle:.39}),s=l.shore;
  l.sensors.push({id:'toe',actor:'leaf',x:s[1]+7,y:s[3]-21,w:51,h:60});
  var by='toe';
  if(double){
   weight(l,'load',110,175,67);
   pressureTray(l,'press',110,s[2]-1,'load');
   by=['toe','press'];
  }
  gate(l,'barrier',s[1]+58,s[3],by);
  l.demo=[['leaf-long',130]];
  if(double)l.demo.unshift(['load',100]);
  return l;
 }
 function bridgeLift(l,id,x,y,w,by,opts){
  var a=l.shore[2];opts=opts||{};
  var m={id:id,kind:opts.kind||'lift',x:x,y:y,w:w,h:20,toY:opts.endY||a+10,by:by,duration:opts.duration||1200,walk:true};
  if(opts.toX!==undefined)m.toX=opts.toX;
  l.machines.push(m);return m;
 }
 function liftMode(opts){
  opts=opts||{};
  var l=layout(opts.left||294,opts.right||666,opts.top||422),s=l.shore;
  var by;
  if(opts.ball){
   suspend(l,ball('runner',100,129,17),'runner',60,'coral');
   l.solids.push(Object.assign(rect('ramp',155,291,195,16,'plank'),{angle:.4}));
   l.sensors.push({id:'press',actor:'runner',x:251,y:s[2]-23,w:85,h:50});
   by='press';l.demo=[['runner',120]];
  }else if(opts.dual){
   weight(l,'load-west',126,188,70,51);
   weight(l,'load-east',826,202,77,54);
   pressureTray(l,'press-west',126,s[2]-1,'load-west');
   pressureTray(l,'press-east',826,s[3]-1,'load-east');
   by=['press-west','press-east'];l.demo=[['load-west',120],['load-east',730]];
  }else{
   weight(l,'load',122,194,75,opts.mass?62:55,opts.mass?.005:.004);
   pressureTray(l,'press',122,s[2]-1,opts.mass?null:'load',opts.mass?12:0);
   by='press';l.demo=[['load',120]];
  }
  if(opts.pier){
   var mid=opts.pier;
   bridgeLift(l,'pier',mid-134,494,100,by,{toX:mid,endY:s[2]+5});
   var a=fallingBoard(l,'western',s[0]-12,mid-3,219,78,'mint');
   var b=fallingBoard(l,'eastern',mid+3,s[1]+12,248,85,'coral');
   preview(l,a,a.x,s[2]-11);preview(l,b,b.x,s[3]-11);
   l.demo.push(['western',2210],['eastern',2960]);
  }else bridgeLift(l,'bridge',480,484,s[1]-s[0]+6,by);
  if(opts.block!==false)blockBank(l,undefined,opts.dual?'far':false);
  return l;
 }
 function boat(l,id,x,w,to,by,duration){
  var top=l.shore[2],h=43,y=top+h/2;
  var m=bridgeLift(l,id,x,y,w,by,{toX:to,endY:y,kind:'raft',duration:duration||1550});
  m.h=h;l.waterline=top+21;
  return m;
 }
 function moor(l,m,id,side,offset,tone){
  var bank=l.shore[side>0?1:0],x=bank+side*offset;
  var ropeY=l.shore[2]-(offset>55?100:62);
  var attachment=offset>55?-side:side;
  tie(l,id,m,x,ropeY,attachment*(m.w/2-12),-m.h/2+7,tone||'mint');
  l.ropes[l.ropes.length-1].mooring=true;
 }
 function landing(l,side,tip){
  var s=l.shore,bank=s[side>0?1:0],land=bank+side*36;
  var plank=rect(side>0?'east-dock':'west-dock',(tip+land)/2,s[2]-13,Math.abs(tip-land),14,'plank');
  plank.walk=true;plank.dockSide=side;l.solids.push(plank);
 }
 function ferry(opts){
  opts=opts||{};
  var l=layout(opts.left||294,opts.right||666,opts.top||421),s=l.shore;
  var home=(s[0]+s[1])/2+(opts.shift||0),w=opts.width||(opts.seams?172:224);
  var by=opts.two?['cut-tow','cut-lock']:'cut-tow';
  var m=boat(l,'raft',s[0]+w/2+7,w,home,by,opts.duration);
  moor(l,m,'tow',-1,22);
  if(opts.two)moor(l,m,'lock',-1,85,'coral');
  if(opts.press){
   var loadX=opts.loadX||828;
   weight(l,'load',loadX,185,75,53);
   pressureTray(l,'press',loadX,s[3]-1,'load');
   m.by=['press'].concat(by);
  }
  blockBank(l,undefined,opts.block==='far',opts.clearance);
  l.demo=opts.two?[['tow',110],['lock',620]]:opts.press?[['tow',780]]:[['tow',130]];
  if(opts.press)l.demo.unshift(['load',100]);
  if(opts.seams){
   var a=fallingBoard(l,'near',s[0]-10,home-w/2+7,230,87,'coral');
   var b=fallingBoard(l,'far',home+w/2-7,s[1]+10,225,73,'mint');
   l.demo.push(['near',2470+(opts.duration||1550)-1550],['far',3200+(opts.duration||1550)-1550]);
   preview(l,a,a.x,s[2]-11);preview(l,b,b.x,s[3]-11);
  }else{
   landing(l,-1,home-w/2+3);landing(l,1,home+w/2-3);
  }
  return l;
 }
 function twoBoats(opts){
  opts=opts||{};
  var l=layout(opts.left||284,opts.right||676,opts.top||422),s=l.shore;
  var aw=opts.west||144,bw=opts.east||144;
  var a=boat(l,'west',s[0]+aw/2+3,aw,480-aw/2,'cut-west-tow',1500);
  var b=boat(l,'east',s[1]-bw/2-3,bw,480+bw/2,'cut-east-tow',1700);
  a.sharedWinch=b.sharedWinch=true;
  moor(l,a,'west-tow',-1,22);
  moor(l,b,'east-tow',1,22,'coral');
  landing(l,-1,483-aw);landing(l,1,477+bw);
  blockBank(l,undefined,opts.far);
  l.demo=[['west-tow',120],['east-tow',790]];
  if(opts.press){
   var loadX=opts.press==='west'?118:842,drive=opts.press==='west'?a:b;
   weight(l,'drive-load',loadX,185,65,56);
   pressureTray(l,'drive-switch',loadX,s[2]-1,'drive-load');
   drive.by=[drive.by,'drive-switch'];l.demo.unshift(['drive-load',50]);
  }
  return l;
 }
 function changing(opts){
  opts=opts||{};
  var l=layout(opts.left||304,opts.right||575,424),s=l.shore;
  var p=board('leaf',458,261,286),edge=130;
  l.pieces.push(p);l.requiredPieces.push(p.id);
  tie(l,'stay',p,p.x-edge,p.y-90,-edge,0,'mint');
  tie(l,'lower',p,p.x+edge,76,edge,0,'coral');
  terrain(l,'turn-stop',512,590,s[3]-1,true);
  suspend(l,ball('runner',opts.runnerX||413,150,16),'runner',55,'purple');
  finishSensor(l,'bell','runner');
  var by='bell';
  if(opts.weight){
   weight(l,'load',118,197,66,50);
   pressureTray(l,'press',118,s[2]-1,'load');
   by=['bell','press'];
  }
  gate(l,'barrier',s[1]+40,s[3],by);
  if(opts.crate)blockBank(l);
  preview(l,p,440,s[2]-11);
  l.demo=[['lower',130],['runner',990],['stay',3100]];
  if(opts.weight)l.demo.unshift(['load',90]);
  return l;
 }
 function storehouse(opts){
  opts=opts||{};
  var l=changing({weight:true,crate:true,runnerX:opts.runnerX||405,left:opts.left}),s=l.shore;
  var far=opts.far||700;
  l.shore[1]=far;
  // First land the temporary slope on the pier. The lift connects the pier to the far bank.
  terrain(l,'mid-deck',536,607,s[3]-1,true);
  var lift=bridgeLift(l,'last-piece',(600+far)/2,490,far-600+15,['bell','press'],{endY:s[3]+10});
  var bell=l.sensors.find(function(p){return p.id==='bell';});
  bell.x=562;bell.y=s[3]-20;bell.w=85;
  l.solids.find(function(p){return p.id==='bell-rim';}).x=836;
  l.machines=l.machines.filter(function(m){return m===lift;});
  hazard(l,'far-box',far+46,198,79,49,60);
  l.demo=[['lower',110],['load',710],['runner',1060],['stay',3220]];
  return l;
 }

 function bridges(points,tops){
  var last=points.length-1,l=layout(points[0],points[last],tops[0],tops[last-1]);
  for(var i=1;i<last;i++){
   var x=points[i];
   if(tops[i-1]===tops[i])terrain(l,'pier-'+i,x-24,x+24,tops[i],true);
   else{
    terrain(l,'west-step-'+i,x-27,x,tops[i-1],true);
    terrain(l,'east-step-'+i,x,x+27,tops[i],true);
   }
  }
  for(var j=0;j<last;j++){
   var left=points[j]+(j===0?-14:3),right=points[j+1]+(j===last-1?14:-3);
   var p=fallingBoard(l,'deck-'+j,left,right,198+j%2*49,70+j%3*15,j%2?'mint':'coral');
   preview(l,p,p.x,tops[j]-11);
   l.demo.push([p.id,160+j*710]);
  }
  return l;
 }
 function deny(l,zone){
  if(zone==='near'||zone==='far')blockBank(l,undefined,zone==='far',true);
  else if(zone==='center'){
   var pier=l.solids.filter(function(s){return s.walk;})[0];
   hazard(l,'cargo',pier?pier.x:(l.shore[0]+l.shore[1])/2,148,50,45,60);
  }
  return l;
 }
 function station(l,id,side,mode){
  var near=side==='near',y=l.shore[near?2:3],sign=near?1:-1;
  var transform=function(x){return near?x:W-x;};
  var actor=id+'-actor';
  if(mode==='ball'){
   var run=74,angle=.33;
   var ramp=rect(id+'-ramp',transform(64),y-47-run*Math.tan(angle)/2,run/Math.cos(angle),16,'plank');
   ramp.angle=angle*sign;l.solids.push(ramp);
   [41,90].forEach(function(x,i){
    var top=ramp.y+(x-64)*Math.tan(angle)+8;
    l.solids.push(rect(id+'-leg-'+i,transform(x),(top+y)/2,12,y-top,'post'));
   });
   suspend(l,ball(actor,transform(52),y-242,16),actor,y-324,'purple');
   l.solids.push(rect(id+'-catch',transform(149),y-39,11,78,'post'));
   l.sensors.push({id:id,actor:actor,x:transform(126),y:y-19,w:44,h:38});
  }else{
   var x=transform(mode==='heavy'?104:98),size=mode==='heavy'?64:50;
   weight(l,actor,x,y-230,70,size,mode==='heavy'?.005:undefined);
   pressureTray(l,id,x,y-1,actor);
  }
  return [actor,100];
 }
 function controls(l,modes,doors){
  var prep=modes.map(function(mode,i){return station(l,'switch-'+i,i?'far':'near',mode);});
  var signals=modes.map(function(_,i){return 'switch-'+i;});
  var s=l.shore;
  if(doors==='pair'){
   gate(l,'entry',s[0]-35,s[2],signals[0]);
   gate(l,'exit',s[1]+42,s[3],signals[signals.length-1]);
  }else if(doors)gate(l,'exit',s[1]+42,s[3],signals.length===1?signals[0]:signals);
  prep.forEach(function(a,i){a[1]=100+650*i;});
  l.demo=prep.concat(l.demo.map(function(a){return [a[0],a[1]+prep.length*780];}));
  return signals;
 }
 function raised(opts){
  var s=[opts.left,opts.right,opts.top,opts.top],l=layout.apply(null,s);
  var home=(s[0]+s[1])/2+(opts.shift||0),width=opts.width||136;
  var signals=controls(l,opts.modes,opts.gate?'exit':false);
  if(opts.drop){
   var a=fallingBoard(l,'near-deck',s[0]-14,home-width/2+18,224,76,'coral');
   var b=fallingBoard(l,'far-deck',home+width/2-18,s[1]+14,244,95,'mint');
   preview(l,a,a.x,s[2]-11);preview(l,b,b.x,s[2]-11);
   l.demo.push([a.id,2670+600*(opts.modes.length-1)],[b.id,3370+600*(opts.modes.length-1)]);
  }else{
   landing(l,-1,home-width/2+3);landing(l,1,home+width/2-3);
  }
  bridgeLift(l,'hoist',home,s[2]+87,width,signals,{endY:s[2]+10});
  return deny(l,opts.block);
 }
 function poweredFerry(opts,modes,gateAtExit){
  var l=ferry(opts),m=l.machines[0];
  var signals=controls(l,modes,gateAtExit?'exit':false);
  m.by=signals.concat(m.by);
  return l;
 }
 function combinedRamp(opts){
  var l=opts.hoist?storehouse(opts):changing(opts);
  if(opts.crateFar){
   if(opts.hoist){
    l.pieces.find(function(p){return p.id==='far-box';}).y=159;
   }else hazard(l,'cargo',l.shore[1]+54,167,56,47,48);
  }
  return l;
 }

 add('一块板接通两岸','木板要同时搭住两岸，小河狸才敢走过去。',flat());
 add('木板下去，箱子留高','留住岸上箱子的绳，把下面的路腾出来。',flat(286,675,true));
 add('借中间的桥墩','两块板接在同一个桥墩上。桥墩上面那件货物要继续吊着。',segmented({block:'center'}));
 var choose=flat(297,659,false);
 hazard(choose,'bundle',513,142,52,64,66);
 add('桥中间要留空','长板搭起来以后，悬着的货包应留在空中。',choose);
 add('给右边留下出口','两块桥板都要接上。出口上方的箱子留在原处。',segmented({left:270,right:685,mid:495,block:'far'}));
 add('两岸高低不一样','中间的小踏步能把高桥板和低桥板连起来。',segmented({high:399,low:441,step:true,block:'center'}));

 add('短绳当支点','剪长绳，让木板向低岸摆过去。短绳还要拉住高的一端。',incline({}));
 add('从低岸往上过','找另一边的短绳。桥是斜的，小河狸也能顺着走上去。',mirror(incline({left:289,top:282,w:345,angle:.38})));
 add('短绳和岸上的箱子','既要留住高处的支点，也要让起步处空着。',incline({left:308,top:275,w:335,angle:.43,block:true}));
 add('两片斜板在低处碰头','让两片板各留外侧短绳，分别摆到中间桥墩。',centerSwing());
 add('桥板自己能开门','低的一头搭到岸边时，也会压下触点，把前方的路障升起来。',swingWithGate(false));
 add('对岸门还等一个配重','桥板和岸边配重各压一处。两处都碰到，岸上的门才会打开。',mirror(swingWithGate(true)));

 add('升起来才能迈过去','放下配重，把河中平台抬到岸边的高度。注意别挡住岸上的出入口。',liftMode({}));
 add('两块重量抬同一座桥','左右托盘各需要一块配重，路口的箱子留在上面。',liftMode({dual:true,left:310,right:650}));
 add('砝码和岸上的箱子','让大软袋压动秤盘。下桥处要留给小河狸。',mirror(liftMode({mass:true,left:300,right:660})));
 add('用滚下去的球开升降台','放球走旁边的槽，让它去按桥的开关。',liftMode({ball:true}));
 add('把桥墩送到中间','先把托板送到中间，再让左右桥板落下来。留住岸上的箱子。',liftMode({pier:480}));
 add('偏在一边的桥墩','两份重量抬起偏心桥墩，再给两侧补上长度不同的桥板。',liftMode({dual:true,pier:429,left:272,right:685}));

 add('把浮桥拉到中间','剪开系船绳，绞盘会把浮桥拉到两个码头之间。岸上的箱子别放下来。',ferry({}));
 add('浮桥从对岸来','绞盘从左岸收绳，把浮桥拉到两个码头之间。',mirror(ferry({left:310,right:650,block:'far'})));
 add('先让浮桥接住桥板','等浮桥到中间再放两边的板。下面还没东西撑着时，板会翻进水里。',ferry({seams:true}));
 add('给浮桥的绞盘通电','配重压下开关，给岸上的绞盘通电。解开系船绳后，绞盘收绳，把浮桥拉到两个码头之间。',ferry({press:true,left:300,right:660,block:'far'}));
 add('两道系绳扣住浮桥','两根系绳都要解开。等浮桥就位，再给它补齐两边的接板。',mirror(ferry({two:true,seams:true})));
 add('两段浮桥拼在中间','桥墩上的绞盘把两段浮桥拉到一起，贴紧后才能走过去。',twoBoats());

 add('先当斜坡，再当桥板','让木球先沿斜板去开门，再剪短绳，让同一片板落平。',changing({}));
 add('向另一边放球','先让板朝左送球，等门打开，再把那片板落平。',mirror(changing({runnerX:421,crate:true})));
 add('斜坡之外还要配重','木球负责报信，旁路配重提供另一份动力，板落平才通岸。',changing({weight:true}));
 add('桥做好了也要留出脚步','用斜板送球和配重一起开门，并给入口留一块空地。',mirror(changing({weight:true,crate:true,runnerX:416})));
 add('从大桥的另一端开始','先让岸边重量就位，再从斜板发球。两次剪板绳的作用不同。',changing({weight:true,crate:true,runnerX:431,left:300}));
 add('最后一段从河里升起来','先用斜板送球敲铃，再让板落平。球和配重把最后一段桥抬到对岸。',storehouse());
 expand({
  bridges:bridges,deny:deny,incline:incline,centerSwing:centerSwing,mirror:mirror,controls:controls,
  raised:raised,ferry:ferry,twoBoats:twoBoats,poweredFerry:poweredFerry,ramp:combinedRamp
 },function(name,theme,entries){
  var chapter=chapters.length;
  chapters.push(name);
  entries.forEach(function(entry){add(entry[0],entry[1],entry[2],chapter,theme);});
 });
 return {levels:levels,chapters:chapters};
}));
