(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory;
 else root.RopeBridgeExtraLevels=factory;
}(typeof window==='undefined'?this:window,function(B,chapter){
 'use strict';
 function series(name,theme,tip,rows,build){
  chapter(name,theme,rows.map(function(row){return [row[0],tip,build(row.slice(1))];}));
 }
 function deckPlan(row){
  var xs=row[0],heights=row[1]||xs.slice(1).map(function(){return 424;});
  return B.deny(B.bridges(xs,heights),row[2]||'far');
 }
 function sign(level,flip){return flip?B.mirror(level):level;}
 function guidedLift(row,drop){
  return B.raised({left:row[0],right:row[1],top:row[2],modes:row[3],width:row[4],shift:row[5],
   drop:drop,block:row[6]||'far',gate:row[7]});
 }
 function ferryPlan(row,seams,two){
  return {left:row[0],right:row[1],width:row[2],shift:row[3],seams:seams,two:two,clearance:true,
   block:row[4]?'near':'far',duration:row[5]||1550};
 }
 function trayBridge(row){
  var l=deckPlan([row[0],row[1],row[2]]);
  B.controls(l,row[3],row[4]||'exit');return l;
 }

 series('看清桥墩','brook','让每块板的两端都落在岸边或桥墩上。留出走路的位置。',[
  ['一长一短',[302,442,657],null,'far'],['短板先靠岸',[275,404,659],null,'near'],
  ['中间留空',[285,483,673],null,'center'],['靠右的桥墩',[278,548,677],null,'far'],
  ['窄河上的三块板',[287,414,542,673],null,'near'],['长板跨中间',[267,386,558,697],null,'far'],
  ['两端都是长板',[257,430,548,711],null,'center'],['弯道外侧的出口',[295,420,571,707],null,'far'],
  ['桥墩挨得近',[274,496,591,706],null,'near'],['宽河的三处落点',[248,392,531,712],null,'center']
 ],deckPlan);

 series('台阶桥','brook','木板落平之后，看看桥墩上的小台阶能不能接住两边。',[
  ['往上一步',[284,477,674],[421,407],'far'],['往下两次',[277,405,547,690],[399,410,426],'near'],
  ['从高处到高处',[264,438,572,683],[410,427,414],'far'],['中间高一截',[278,439,561,712],[428,413,429],'center'],
  ['矮台阶藏在右边',[261,403,550,714],[418,418,431],'far'],['先上再上',[295,416,553,690],[431,418,405],'near'],
  ['两个平台一样高',[250,397,553,710],[407,423,423],'center'],['高低交替',[252,369,475,584,711],[409,424,411,425],'far'],
  ['四段走向低岸',[248,361,478,602,718],[394,407,422,436],'near'],['从河心爬到岸边',[248,358,481,604,713],[432,430,416,402],'far']
 ],deckPlan);

 series('只松开一头','brook','长绳拉住还没落下的那一端。剪开它，留着另一端的短绳当支点。',[
  ['短绳在左边',false,303,278,329,.39,'far'],['短绳在右边',true,293,278,332,.39,'near'],
  ['缓坡过小河',false,319,306,305,.34,'far'],['窄岸的斜板',true,310,285,324,.37,'far'],
  ['大木板慢慢转',false,276,258,383,.40,'near'],['桥头上行',true,283,258,373,.41,'near'],
  ['先看木板压哪儿',false,288,272,360,.37,'far'],['斜板下到高台',false,307,267,338,.43,'near'],
  ['反方向摆过去',true,287,276,373,.36,'far'],['远岸箱子留在空中',false,274,270,386,.36,'far']
 ],function(r){return sign(B.incline({left:r[1],top:r[2],w:r[3],angle:r[4],block:r[5],clearance:true}),r[0]);});

 series('两扇斜桥','brook','每块板都留一根支点绳，让两头分别落到河心桥墩。',[
  ['两边各留一根',250,289,242,.46,'far'],['高岸的双斜桥',248,276,245,.46,'far'],
  ['河心略深',254,282,238,.45,'near'],['两板迎面落下',251,302,241,.46,'near'],
  ['窄水道的双扣绳',259,292,232,.44,'far'],['低桥墩接住两头',245,268,248,.46,'far'],
  ['对岸要留出口',249,298,243,.45,'far'],['给队伍留起步处',253,304,240,.44,'near'],
  ['更长的斜桥',244,277,250,.47,'near'],['再找一次两根短绳',256,285,234,.44,'far']
 ],function(r){return B.centerSwing({left:r[0],top:r[1],width:r[2],angle:r[3],block:r[4]});});

 series('开门再过桥','mill','放下配重压开关。桥板接好、路障抬起之后，小动物就能过河。',[
  ['一道门两块板',[285,461,674],null,'center',['weight']],['开关在高岸',[274,465,684],[406,421],'far',['heavy']],
  ['重袋留在托盘',[298,502,686],null,'near',['heavy']],['浅滩旁的木门',[284,400,548,667],null,'far',['weight']],
  ['三块板过闸',[265,404,548,695],null,'center',['heavy']],['让出开始的位置',[286,417,565,712],null,'near',['weight']],
  ['先放桥也可以',[276,492,685],[427,413],'center',['weight']],['窄墩和高门',[265,472,609,712],[417,431,418],'far',['heavy']],
  ['两次上台阶',[253,386,540,713],[428,416,405],'near',['weight']],['最后才碰到门',[245,371,498,610,717],null,'center',['heavy']]
 ],trayBridge);

 series('两处开关','mill','顺着线看每个配重控制哪里。有的门需要两个开关都按下。',[
  ['两边都要放配重',[284,483,676],null,'center',['weight','weight']],['各管一扇门',[283,481,690],null,'center',['heavy','weight'],'pair'],
  ['左边重右边轻',[266,414,569,686],null,'far',['heavy','weight']],['重袋在出口外边',[283,467,679],[416,430],'near',['weight','heavy']],
  ['两道门三片板',[267,402,554,708],null,'center',['weight','heavy'],'pair'],['高岸低岸都接线',[262,430,550,708],[409,423,430],'far',['heavy','heavy']],
  ['一边少了就不开',[257,403,585,718],[429,414,426],'near',['weight','weight']],['两门夹住短桥',[291,511,691],[423,413],'far',['heavy','heavy'],'pair'],
  ['下坡之后还有门',[259,384,490,604,720],[404,413,421,431],'center',['weight','weight'],'pair'],['四段桥双钥匙',[243,370,494,613,722],[432,418,412,427],'near',['heavy','heavy']]
 ],trayBridge);

 series('让球跑去按开关','mill','斜面会让球往低处滚。放开球，看它有没有碰到与门相连的开关。',[
  ['球比队伍先出发',[285,487,677],null,'far',['ball']],['球去门才开',[282,456,695],[415,429],'center',['ball']],
  ['远岸还有个配重',[274,402,549,692],null,'near',['ball','weight']],['球与重袋各开一门',[288,467,687],null,'center',['ball','heavy'],'pair'],
  ['左袋右球',[280,409,554,690],null,'near',['weight','ball']],['远岸球滚下坡',[262,459,624,719],[412,427,419],'far',['heavy','ball']],
  ['两球相向滚',[271,424,555,699],null,'far',['ball','ball']],['双球各开一道门',[270,487,704],[427,411],'center',['ball','ball'],'pair'],
  ['球过斜面人过台阶',[253,386,499,610,718],[408,422,431,419],'center',['ball','weight']],['两球和四段路',[251,366,488,602,713],[420,429,414,402],'far',['ball','ball'],'pair']
 ],trayBridge);

 series('把平台升到踏脚处','mill','开关启动升降台。它顺着桥墩导轨升到码头边，小动物才能迈过去。',[
  ['宽平台填一段河',[291,667,421,['weight'],174,0,'far']],['平台偏左',[278,685,422,['heavy'],158,-21,'near']],
  ['右侧码头短',[298,685,414,['weight'],132,23,'far']],['球滚过来升平台',[284,678,422,['ball'],154,0,'near']],
  ['双开关升起宽桥',[276,687,421,['weight','weight'],197,0,'far']],['两边都重',[263,694,425,['heavy','heavy'],184,18,'near']],
  ['球和配重要合作',[273,701,416,['ball','weight'],153,-21,'far',true]],['右岸的球控制升降',[267,705,421,['heavy','ball'],174,19,'near',true]],
  ['两个球抬起桥',[264,718,420,['ball','ball'],200,0,'far']],['窄台还有一道门',[278,704,422,['ball','ball'],151,25,'near',true]]
 ],function(r){return guidedLift(r[0],false);});

 series('先升桥墩，再放桥板','mill','桥墩升稳才有地方接住板。先放板会让没有支撑的一头翻下去。',[
  ['短板搭上升降台',[293,665,420,['weight'],136,0,'far']],['另一边是长板',[274,693,420,['heavy'],125,-27,'near']],
  ['先让平台到右边',[278,690,420,['weight'],152,31,'far']],['听球碰到开关',[282,686,420,['ball'],144,0,'near']],
  ['两个配重举桥墩',[267,698,425,['weight','weight'],138,0,'far']],['压舱袋与短板',[266,697,416,['heavy','weight'],146,20,'near']],
  ['球从远岸来接力',[272,705,425,['weight','ball'],135,-25,'far']],['球开门也升台',[265,709,421,['ball','heavy'],146,20,'near',true]],
  ['两球后才有支点',[259,711,423,['ball','ball'],152,0,'far']],['偏心桥墩和最后的门',[251,720,424,['ball','ball'],155,-23,'far',true]]
 ],function(r){return guidedLift(r[0],true);});

 series('浮桥到码头','mill','系绳和牵引绳各有用途。剪开系绳，绞盘会把木排拉到码头之间。',[
  ['近岸的窄木排',293,667,202,0,false,1450,false],['从右侧进来',287,675,209,0,true,1570,true],
  ['右码头更近',279,688,220,22,false,1550,false],['左码头更长',281,688,218,24,false,1620,true],
  ['长浮桥过宽河',273,697,238,0,true,1730,false],['木排靠左停',272,697,229,-18,false,1660,false],
  ['两根绳都系牢',289,678,219,0,false,1550,false,true],['两根系绳都在右岸',285,687,219,0,true,1600,true,true],
  ['错开两个码头',270,711,229,28,false,1760,false,true],['长路到岸前还有箱子',260,710,232,-16,false,1800,true,true]
 ],function(r){return sign(B.ferry(ferryPlan(r,false,r[7])),r[6]);});

 series('码头少了接板','mill','先把浮桥拉到接板的位置。看清哪块板的另一头还悬空。',[
  ['浮桥接左板和右板',291,667,170,0,false,1550,false],['从对岸拉到中间',283,671,169,0,false,1550,true],
  ['靠左位置接板',281,686,165,-19,true,1570,false],['靠右位置接板',280,686,172,22,false,1550,false],
  ['两道系绳和两片板',280,686,185,0,true,1550,false,true],['靠岸方向反过来',286,679,176,-13,false,1600,true,true],
  ['更窄的浮桥',271,703,148,0,false,1620,false],['大缺口靠两边补',265,708,171,0,true,1620,true],
  ['短板长板各搭一边',261,708,162,-25,false,1700,false,true],['双系绳接宽河',252,710,158,16,false,1730,true,true]
 ],function(r){return sign(B.ferry(ferryPlan(r,true,r[7])),r[6]);});

 series('给绞盘接上开关','mill','配重或滚来的球能按下开关。既要打开开关，也要解开系在岸上的绳。',[
  ['左岸配重开船',288,678,207,0,false,1550,['weight']],['重袋和两根系绳',287,681,214,0,false,1550,['heavy'],true],
  ['小球启动卷绳',280,691,217,0,true,1600,['ball']],['接板先等船到',284,692,175,0,false,1550,['weight'],false,true],
  ['两个开关启动',275,701,225,12,false,1660,['weight','weight']],['先滚一个球',267,699,232,0,false,1590,['ball','heavy'],true],
  ['压两边再搭板',274,699,163,14,true,1560,['heavy','weight'],false,true],['远岸有斜坡和门',282,697,216,-12,true,1720,['heavy','ball'],true,false,true],
  ['两个球和两块板',263,708,164,-15,false,1610,['ball','ball'],false,true],['双开关双系绳',257,712,176,14,false,1650,['ball','heavy'],true,true,true]
 ],function(r){return B.poweredFerry(ferryPlan(r,r[8],r[7]),r[6],r[9]);});

 series('两段浮桥拼起来','mill','两边的绞盘拉各自的木排，等它们碰到一起再走。',[
  ['左宽右窄',281,679,150,137,421],['左窄右宽',286,683,135,151,423],
  ['两段都窄一点',279,686,130,133,416],['右岸码头长',280,707,146,141,419],
  ['左岸码头长',254,685,150,152,422],['左段要先通电',265,697,147,141,421,'west'],
  ['右段有独立开关',265,701,139,149,425,'east'],['右短左长',264,698,163,129,420,'east',true],
  ['长河的两头',255,705,154,156,419,'west',true],['让开右岸下船处',246,709,148,160,421,'east',true]
 ],function(r){return B.twoBoats({left:r[0],right:r[1],west:r[2],east:r[3],top:r[4],press:r[5],far:r[6]});});

 series('斜板送球以后铺路','lantern','先留短绳让板变成斜坡。让球沿坡碰到开关，最后再把板放平。',[
  ['斜坡朝右',false,408,300,false,false,false],['斜坡朝左',true,414,307,false,true,false],
  ['落点在靠前的位置',false,399,311,false,true,false],['右侧多了个箱子',false,426,304,false,false,true],
  ['换岸观察短绳',true,427,300,false,false,true],['轻重两道信号',false,415,309,true,false,false],
  ['先让配重就位',true,404,304,true,true,false],['保留桥头的空间',false,431,298,true,true,false],
  ['让球先穿过箱子下边',true,421,306,true,false,true],['两岸都有东西悬着',false,417,301,true,true,true]
 ],function(r){return sign(B.ramp({runnerX:r[1],left:r[2],weight:r[3],crate:r[4],crateFar:r[5]}),r[0]);});

 series('把分开的机关连起来','lantern','顺着两边的线看看信号都去了哪里，再安排能放下的木板。',[
  ['上坡前先抬门',[265,403,567,710],[426,415,400],'center',['heavy','ball'],'pair'],
  ['三步下到岸边',[258,389,501,615,717],[394,405,419,433],'far',['ball','heavy'],'pair'],
  ['先下后上走过两门',[253,371,485,595,719],[418,432,426,411],'center',['weight','ball'],'pair'],
  ['高墩先接长板',[253,435,580,717],[413,424,410],'far',['ball','ball'],'pair'],
  ['球送信后才有踏板',null,[283,708,421,['ball','weight'],126,36,'near',true]],
  ['两岸配重控制偏心桥墩',null,[258,707,424,['heavy','heavy'],148,-32,'far',true]],
  ['让球按下相对的开关',null,[256,715,421,['ball','ball'],134,24,'near',true]],
  ['升降加上两侧台阶',null,[269,713,417,['ball','heavy'],173,18,'far',true]],
  ['先给水中的桥墩升起来',null,[254,717,417,['heavy','ball'],161,-19,'near',true]],
  ['配重和球各走各的路',null,[267,720,427,['weight','ball'],155,17,'far',true]]
 ],function(r){return r[0]?trayBridge(r):guidedLift(r[1],true);});

 series('河口的联合工事','lantern','码头、开关、绞盘和接板都有各自的作用。从能看得见的支撑开始。',[
  ['左岸球和右岸沙袋',265,697,182,0,false,1540,['ball','weight'],true,true,true],
  ['长码头双闸',267,709,229,16,true,1680,['ball','ball'],true,false,true],
  ['球从另一边接力',270,708,161,-13,false,1680,['heavy','ball'],true,true,true],
  ['两只重袋和两根绳',261,707,168,14,false,1670,['heavy','heavy'],true,true,true],
  ['船停在靠右的一侧',254,712,179,27,true,1650,['ball','heavy'],true,true,true],
  ['先挂着右岸的箱子',260,704,163,-21,false,1590,['weight','ball'],true,true,true],
  ['宽河仍然要补两板',254,712,164,1,false,1680,['ball','ball'],true,true,true],
  ['斜坡朝里送出信号',248,705,157,-7,true,1660,['ball','heavy'],true,true,true],
  ['一边近一边远',249,716,166,23,false,1700,['heavy','ball'],true,true,true],
  ['两个开关和一条窄木排',249,714,154,12,false,1710,['ball','ball'],true,true,true]
 ],function(r){return B.poweredFerry(ferryPlan(r,r[8],r[7]),r[6],r[9]);});

 series('小小修桥师','lantern','先看每个零件要做什么，再决定什么时候动手。留住当支点和挡不住路的绳。',[
  ['从高台到低台','stairs',[251,361,479,601,720],[396,408,421,432],'center',['ball','ball'],'pair'],
  ['两扇斜桥的终点','swing',250,279,243,.46,'near'],
  ['窄升降台补足河心','lift',[250,720,424,['ball','heavy'],134,-13,'far',true]],
  ['接好两边的浮桥','twin',249,711,152,157,421,'west',true],
  ['斜板送球，沙袋开门','ramp',true,406,302,true,true,true],
  ['船靠岸之前留住接板','float',251,715,158,-16,false,1740,['ball','ball'],true,true,true],
  ['最后一段先升起来','end',false,409,302,false],
  ['东西都得用在正确位置','end',true,414,303,false],
  ['斜桥旁还有货箱','end',false,417,309,true],
  ['河岸工坊完工','end',true,404,300,true]
 ],function(r){
  var kind=r[0],a=r.slice(1);
  if(kind==='stairs')return trayBridge(a);
  if(kind==='swing')return B.centerSwing({left:a[0],top:a[1],width:a[2],angle:a[3],block:a[4]});
  if(kind==='lift')return guidedLift(a[0],true);
  if(kind==='twin')return B.twoBoats({left:a[0],right:a[1],west:a[2],east:a[3],top:a[4],press:a[5],far:a[6]});
  if(kind==='float')return B.poweredFerry(ferryPlan(a,a[8],a[7]),a[6],a[9]);
  if(kind==='ramp')return sign(B.ramp({runnerX:a[1],left:a[2],weight:a[3],crate:a[4],crateFar:a[5]}),a[0]);
  return sign(B.ramp({hoist:true,runnerX:a[1],left:a[2],far:700+(a[2]-302)*2,crateFar:a[3]}),a[0]);
 });
}));
