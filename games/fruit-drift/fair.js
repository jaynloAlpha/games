(function (root,factory) {
 'use strict';
 if (typeof module==='object' && module.exports) module.exports=factory(require('./fruit-catalog.js'));
 else root.FruitDriftFair=factory(root.FruitDriftCatalog);
}(typeof window==='undefined'?this:window,function (catalog) {
 'use strict';
 // Concrete examples are also the suggested pickups for the colour order.
 var recipes=[
  {guest:0,items:['apple','apple'],hue:5},
  {guest:2,items:['strawberry','banana'],hue:-31},
  {guest:1,items:['watermelon'],hue:-36},
  {guest:3,items:['apple','banana'],colors:['红','黄'],hue:-14},
  {guest:2,items:['banana','banana'],hue:22},
  {guest:0,items:['grape','pear'],hue:-102},
  {guest:1,items:['orange','strawberry','orange'],hue:-16},
  {guest:3,items:['banana','grape'],colors:['黄','紫'],hue:-107}
 ];
 var palette={'红':['apple','strawberry','cherry','lychee','pomegranate'],
  '黄':['banana','pear-yellow','pineapple','mango'],'紫':['grape','plum']};
 var crops=['apple','strawberry','pear','grape','orange','peach'];
 var guests=['小兔','小熊','小猴','小浣熊'];

 function course(index,base,random) {
  var animal=Math.floor(random()*3),sky=Math.floor(random()*3);
  var events=[
   {kind:['ducks','fish','otter'][animal],start:6,end:55},
   sky===0 ? {kind:'rainbow',start:193,end:228} :
    {kind:sky===1?'butterflies':'rain',start:110,end:160},
   random()<.55 ? {kind:'apples',start:286,end:338} :
    {kind:['fish','otter','ducks'][animal],start:366,end:411}
  ];
  var recipe=recipes[index%recipes.length];
  return {lane:0,base:base,index:index,recipe:recipe,slots:recipe.items.map(function () {return null;}),
   visits:events,basket:{apple:0,pear:0,orange:0},gifts:[],delivered:false,bonus:false,departed:false};
 }

 function collect(c,model) {
  var r=c.recipe;
  for (var i=0;i<r.items.length;i++) {
   if (c.slots[i]) continue;
   if (r.colors ? palette[r.colors[i]].indexOf(model)>=0 : catalog.base(model)===r.items[i]) {
    c.slots[i]=model;
    return;
   }
  }
 }

 function step(run) {
  var c=run.course,d=run.distance-c.base;
  var e=c.visits[c.visitIndex || 0];
  if (!e || d<e.start) { run.visit=null; return; }
  if (!e.started) {
   e.started=run.time;
   e.side=run.x>0?-1:1;
   if (e.start>300) {
    var jump=run.rapids.find(function (r) {return r.at===c.base+396;});
    if (jump) e.side=jump.x>0?-1:1;
   }
   e.follower=run.x;
   run.events.push({type:e.kind});
  }
  e.p=Math.min(1,(d-e.start)/(e.end-e.start));
  e.age=run.time-e.started;
  e.follower+=(run.x-e.follower)*(1-Math.exp(-3*(run.time-(e.last || run.time))));
  e.last=run.time;
  if (e.kind==='otter') {
   // A head start and an independent pace. A catch or current boost helps overtake.
   e.lead=3.6+e.age*(e.start>300 ? 14.6 : c.base ? 15.4 : 7.68)-(d-e.start);
   if (!e.won && e.lead<=0) {
    e.won=true;
    run.events.push({type:'overtake'});
   }
  }
  run.visit=e;
  if (d>=e.end) {
   run.visit=null;
   c.visitIndex=(c.visitIndex || 0)+1;
  }
 }

 function number(x) { return Number.isSafeInteger(x) && x>=0 ? x : 0; }
 function restore(data) {
  data=data || {};
  return {next:number(data.next),drinks:number(data.drinks),picked:number(data.picked),
   plots:crops.map(function (id,i) {
    var p=data.plots && data.plots[i] || (!data.plots && id==='peach' ? {stage:1,water:true} : {});
    return {id:id,stage:Math.min(4,number(p.stage)),water:!!p.water};
   })};
 }

 function deliver(farm,c) {
  if (!c.delivered || !c.gifts.length || c.reward) return;
  if (c.bonus) farm.drinks++;
  // One growth step per delivery, and one watering opportunity. Ripe fruit waits.
  farm.plots.forEach(function (p) {
   if (p.stage && p.stage<4) p.stage++;
   p.water=p.stage>0 && p.stage<4;
  });
  var empty=farm.plots.filter(function (p) {return !p.stage;});
  var plot=empty.find(function (p) {return c.basket[p.id];}) || empty[0];
  if (plot) {
   plot.stage=1;
   plot.water=true;
  }
  c.reward=plot ? plot.id : 'water';
 }
 function tend(farm,i) {
  var p=farm.plots[i];
  if (p.stage===4) {
   p.stage=3;
   p.water=false;
   farm.picked++;
   return 'pick';
  }
  if (!p.water || !p.stage) return '';
  p.stage++;
  p.water=false;
  return 'water';
 }

 return {course:course,collect:collect,step:step,restore:restore,deliver:deliver,tend:tend,
  guests:guests,recipes:recipes,palette:palette};
}));
