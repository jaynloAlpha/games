// Work yards belong to the same streamed object as the building. Tile seams,
// low garden walls and planting beds stop at the entrance and loading bays.
(function(T,G){
  'use strict';
  const {PI,sin,cos,abs}=Math;
  const slate=0x485963,wood=0x79462c,pine=0x226256,iron=0x403f47,copper=0xb0673c,
    pale=0xe5cf9e,oak=0xb17943,stone=0xa48d70,clay=0x9f5235,brass=0xe3a748,leaf=0x71933a;
  T.houseYard=function(k,parent,model,i,side=1,innerOnly=false){
    const {box,pole,ball,node}=k,o=node(parent);
    const mill=model.startsWith('Watch'),shop=model==='Workshop';
    const x=shop?1.61:0,r=mill?2.05:3.08;
    const cap=[0x88a551,0xc58d61,0x638988,0xae904a,0xc78151,0x53765b,0xd5e2e3,0x9789b2][i];
    const edge=[pine,clay,wood,oak,slate,wood,slate,pine][i];
    for(let j=0;j<4;j++){
      const z=2.23+j*.57;
      for(let d=-1;d<=1;d++)
        box(o,(j+d)%3?0xc3a77f:0xb89a70,x+d*.54,.006+.004*sin(j+d),z,.528,.115,.55);
    }
    for(const sign of [-1,1]){
      if(innerOnly&&sign===side)continue;
      const u=sign*r;
      box(o,stone,u,.055,0,.24,.276,4.36);
      if(sign===side){
        box(o,wood,u,.176,2.6,1.13,.37,.674);
        for(let j=-1;j<=1;j++){
          ball(o,j?leaf:pine,u+j*.38,.475,2.59,.31,.267,.31);
          ball(o,i===6?cap:j?0xf6d598:0xe88b61,u+j*.38,.684,2.58,.141,.128,.133);
        }
      }
      for(let j=0;j<3;j++){
        const z=-2+j*2;
        box(o,edge,u,.416,z,.161,.973,.161);
        box(o,cap,u,.931,z,.213,.103,.217);
        if(j<2){
          if(i===4||i===6||i===7){
            box(o,stone,u,.268,z+1,.226,.663,2);
            box(o,cap,u,.627,z+1,.282,.096,2);
          }else for(const y of [.34,.704])box(o,edge,u,y,z+1,.081,.108,2);
        }
      }
    }
    T.bakeScenery(o);return o;
  };
  T.court=function(k,game,p,o,root,steps,y){
    const {node,mesh,box,cord,ball,pole,prop,ring}=k;
    const foundry=p.i===4;
    const stonework=foundry?[0xae8560,0xb78c61,0xa57c59,0xb18a67]:[0x938f7d,0xa5a393,0x989881,0xa19b80];
    // Embed the flags into the terrain. A broken edge leads back onto the path.
    function pave(){
      for(let r=-12;r<=7;r++){
        const z=r*.73;
        for(let i=-7;i<=7;i++){
          const x=i*1.066+(r%2)*.48;
          if(abs(x)>(z>2.53?1.8+.57*(5.2-z):7.28)+.45*cos(r*11+i))continue;
          if(z< -3.49&&(foundry?abs(x+3)<2.64||abs(x-3)<1.64:z< -6.8))continue;
          const h=y(x,z),j=Math.floor((sin(i*11+r*17)+1)*1.99);
          box(o,stonework[j],x,h-.063-.004*j,z,1.05,.187,.719);
        }
      }
    }
    function fence(u,v,x,z,n,brick=true){
      const dir=Math.atan2(x-u,z-v);
      for(let i=0;i<=n;i++){
        const a=u+(x-u)*i/n,b=v+(z-v)*i/n,h=y(a,b);
        box(o,brick?clay:wood,a,h+.47,b,.345,1.31,.346);
        box(o,brick?stone:oak,a,h+1.148,b,.444,.142,.445);
        if(i===n)break;
        const dx=(x-u)/n,dz=(z-v)/n,m=a+dx*.5,l=b+dz*.5;
        if(brick){
          const len=Math.hypot(dx,dz);
          box(o,clay,m,h+.227,l,.32,.739,len).rotation.y=dir;
          box(o,stone,m,h+.605,l,.372,.112,len).rotation.y=dir;
        }
        for(const j of brick?[.891]:[.368,.795])cord(o,[a,h+j,b],[a+dx,y(a+dx,b+dz)+j,b+dz],.062,brick?iron:oak);
      }
    }
    function streetlamp(x,z){
      const h=y(x,z);
      pole(o,slate,x,h+.944,z,.077,2.06);pole(o,stone,x,h+.188,z,.21,.51);
      box(o,brass,x,h+1.91,z,.365,.558,.367);
      for(const d of [-1,1])box(o,iron,x,h+1.91+d*.285,z,.49,.077,.494);
      ball(o,copper,x,h+2.287,z,.196,.14,.196);
    }
    pave();
    if(foundry){
      for(const d of [-1,1]){
        fence(d*7.92,-9.22,d*7.92,-2.49,3);
        fence(d*7.92,.16,d*7.92,3.12,2);
        fence(d*7.92,3.12,d*3.08,3.12,2);
        streetlamp(d*3.08,3.12);
      }
      fence(-7.92,-9.22,1.22,-9.22,4);
      // Charging gantry, cross-braces, bucket chain and stacked fuel.
      for(const x of [5.34,7.14])for(const z of [-8.83,-5.09]){
        box(o,wood,x,2.949,z,.294,6.23,.291);
        box(o,stone,x,.39,z,.586,.938,.58);
        for(const h of [1,3.4,5.77])box(o,iron,x,h,z,.332,.211,.332);
        cord(o,[x,4.75,z],[x,5.91,z+(z< -7?1:-1)],.111,oak);
      }
      for(const d of [0,1]){
        cord(o,[7.14,1+d*2.38,-8.83],[7.14,3.38+d*2.38,-5.09],.108,oak);
        cord(o,[7.14,3.38+d*2.38,-8.83],[7.14,1+d*2.38,-5.09],.108,oak);
      }
      for(let i=0;i<10;i++)box(o,i%3?oak:wood,5.72,5.99,-8.86+.412*i,3.68,.194,.402);
      for(const z of [-8.9,-5]){
        box(o,iron,5.72,5.83,z,4.08,.319,.226);
        for(let i=0;i<4;i++)box(o,wood,4.06+i*1.09,6.563,z,.108,1.038,.111);
        box(o,oak,5.7,7.03,z,3.58,.132,.142);
      }
      for(let i=0;i<14;i++){
        const a=i*PI/7;
        box(o,clay,3+sin(a)*.87,7.012,-6+.87*cos(a),.411,.577,.276).rotation.y=a;
      }
      box(o,wood,6.21,5.53,-4.03,.318,.274,2.3);
      cord(o,[6.21,4.69,-5.09],[6.21,5.46,-3.5],.119,oak);
      const skip=node(root,6.21,0,-3.34);
      const cable=pole(root,iron,6.21,3,-3.34,.044,4);
      for(let n=0;n<4;n++)pole(skip,n===1?iron:wood,0,.162*n,0,.538+.026*n,.173);
      for(let n=0;n<7;n++)ball(skip,slate,.331*sin(n*3),.57,.262*cos(n*3),.221);
      T.bakeScenery(skip);
      const sparks=node(root,3,7.1,-6);
      const embers=Array.from({length:9},(_,i)=>ball(sparks,i%2?brass:0xffda83,0,0,0,.062));
      steps.push(t=>{
        const v=game.journeys,active=v.heat>.1||v.cart>0;
        sparks.visible=active;
        if(active)embers.forEach((q,i)=>{
          const age=(t*.63+i*.276)%1;
          q.position.set(.42*sin(i*3.71+age)+age*age,age*2.5,.39*cos(i+age*3));
          q.scale.setScalar(.069*(1-age));
        });
        skip.position.y=active?.34+3.69*(.5+.5*cos(t*1.38)):.34;
        const h=5.32-skip.position.y;
        cable.position.y=5.46-h*.5;cable.scale.y=h;
      });
      // End the rail in a covered loading dock, with an open pedestrian side.
      for(let i=-3;i<=3;i++)box(o,i%2?oak:wood,-5.45+.48*i,.282,.67,.467,.654,3.72);
      for(const x of [-7,-3.89])for(const z of [-1.087,2.42]){
        box(o,wood,x,1.3,z,.198,2.847,.198);
        cord(o,[x,2.27,z],[x+(x< -6?.57:-.57),2.79,z],.089,oak);
      }
      for(let i=-6;i<=6;i++)box(o,i%4?slate:0x425563,-5.47+.317*i,3.041,.69,.314,.148,4.41).rotation.x=.105;
      for(let j=0;j<5;j++)prop(o,'Crate',-6.43+(j%3)*.813,j<3?.61:1.363,-.39,.94);
      for(const d of [-1,1])for(let i=0;i<14;i++){
        const x=d*(3.63+i*.36),z=3.57+.32*sin(i*7.86),h=y(x,z);
        ball(o,i%2?stone:slate,x,h+.027,z,.14,.082,.125);
        if(i%4===2)for(let j=-2;j<3;j++)ball(o,j%2?0xb19e47:0x9d873b,x+j*.122,h+.138,z+.14*cos(j),.121,.27,.135).rotation.z=-j*.48;
      }
      for(let j=0;j<6;j++)cord(o,[-7,.17+j*.217,-3.32],[-5.37,.17+j*.217,-3.32],.111,j%2?wood:oak);
      return;
    }
    // The asymmetric belfry, quill rosette and paired echo galleries are
    // built around the old shrine's four surviving piers.
    const limestone=0xd2bd95,trim=0xf2ddac,shadow=0x564d42,verdigris=0x347770;
    const roof=0x2c595c,ink=0x203448,glass=[0x3798a2,0xf0a849,0x6d87c9,0x92c39a];
    function arc(parent,x,h,z,w,c,r){
      for(const sign of [-1,1]){
        let prev=[x+sign*w,h,z];
        for(let i=1;i<=6;i++){
          const u=i/6,next=[x+sign*w*(1-u*u),h+w*1.515*u,z];
          cord(parent,prev,next,r,c);prev=next;
        }
      }
    }
    function lancet(x,h,z,w,height,door=false){
      const c=door?wood:ink;
      box(o,c,x,h+height/2,z,w*2,height,.148);
      for(let i=0;i<8;i++){
        const t=(i+.5)/8;
        box(o,c,x,h+height+t*w*1.51,z,2*w*(1-t*t),.196*w,.146);
      }
      for(const sign of [-1,1]){
        pole(o,pale,x+sign*w,h+height*.5,z+.09,.09,height);
        if(door){
          for(let j=1;j<=4;j++)box(o,j%2?wood:0x8d5031,x+sign*(j-.5)*w/4,h+height*.49,z+.084,w*.231,height*.98,.07);
          for(let j=0;j<3;j++)box(o,iron,x+sign*w*.66,h+.37+j*.812,z+.146,w*.64,.086,.068);
          ball(o,brass,x+sign*.211,h+1.27,z+.168,.086);
        }else{
          for(let i=0;i<3;i++)box(o,glass[(sign+2+i)%4],x+sign*w*.45,h+(i+.5)*height/3,z+.117,w*.686,height*.293,.072);
        }
      }
      arc(o,x,h+height,z+.088,w,trim,.102);
      box(o,trim,x,h,z+.02,w*2+.39,.173,.382);
    }
    function roofPanel(x,h,z,width,depth,rise){
      const slope=Math.atan2(rise,width),len=Math.hypot(rise,width);
      for(const d of [-1,1]){
        box(o,roof,x+d*width*.5,h+rise*.5,z,len,.25,depth).rotation.z=-d*slope;
        for(let j=0;j<=6;j++){
          const k=j/6;
          box(o,verdigris,x+d*width*k,h+rise*(1-k)+.136,z,.114,.147,depth+.12);
        }
        cord(o,[x,h+rise,z+depth/2],[x+d*width,h,z+depth/2],.151,brass);
      }
      box(o,brass,x,h+rise+.164,z,.229,.177,depth+.19);
    }
    for(const d of [-1,1]){
      fence(7.52*d,-5.26,7.52*d,.55,3,false);
      fence(7.52*d,.55,3.69*d,1.54,2,false);
      streetlamp(3.69*d,1.54);
      for(let j=0;j<7;j++){
        const x=(5.79+.54*sin(j*2.17))*d,z=-.44-j*.785;
        ball(o,j%2?pine:leaf,x,y(x,z)+.299,z,.64,.546,.72);
        for(const u of [-1,0,1])ball(o,j%3?pale:0xaf91ce,x+.336*u,.693+.143*cos(5*j+u),z,.149);
      }
      box(o,stone,d*4.8,1.833,-11.56,3.63,4.56,9.19);
      roofPanel(d*4.88,4.11,-11.66,2.13,9.85,1.44);
      for(let j=0;j<3;j++){
        const z=-8.11-j*3.24;
        box(o,limestone,d*6.91,1.82,z,.819,4.32,.81);
        box(o,stone,6.94*d,.43,z,1.08,1.296,1.17);
        box(o,pale,6.94*d,4.08,z,.965,.214,.99);
        cord(o,[d*6.94,3.68,z],[d*3.13,6.87,z],.287,limestone);
        pole(o,verdigris,d*6.94,4.68,z,.21,1.08);ball(o,brass,d*6.94,5.26,z,.189);
      }
      for(let i=0;i<2;i++)lancet(d*(4.04+1.369*i),.86,-6.872,.488,1.84);
      box(o,stone,d*3.21,3.68,-6.914,.637,8.04,.732);
      for(const h of [.368,4.26,7.48])box(o,trim,d*3.21,h,-6.85,.841,.216,.96);
      pole(o,pine,d*3.21,8.23,-6.92,.21,1.31);
      ball(o,brass,d*3.21,8.942,-6.92,.218);
    }
    box(o,limestone,0,3.57,-11.87,6.34,8.29,9.37);
    for(let i=0;i<14;i++)box(o,limestone,0,7.73+i*.217,-11.87,6.34*(1-i/14),.239,9.37);
    roofPanel(0,7.67,-11.77,3.63,10.01,3.49);
    for(const h of [.24,.55,4.36,7.74])box(o,stone,0,h,-7.127,6.41,.193,.371);
    lancet(0,.245,-6.844,1.44,2.354,true);
    arc(o,0,2.61,-6.91,1.797,stone,.174);
    for(const d of [-1,1])pole(o,stone,d*1.797,1.38,-6.91,.174,2.56);
    for(const x of [-2.41,2.41])lancet(x,1.532,-7.032,.364,1.33);
    const wheel=node(root,0,6.732,-6.916),glassWork=node(wheel);
    pole(o,ink,0,6.732,-7.069,1.74,.175).rotation.x=PI/2;
    for(const r of [1.78,1.551,.492])mesh(o,ring,r>1.6?trim:brass,0,6.732,-6.82,r,r,r);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      ball(glassWork,glass[i%4],.986*sin(a),.986*cos(a),0,.218,.531,.081).rotation.z=-a;
      ball(glassWork,pale,1.411*sin(a),1.411*cos(a),.05,.08);
    }
    ball(glassWork,brass,0,0,0,.442,.442,.138);
    T.bakeScenery(glassWork);
    const tower=node(o,-4.76,0,-11.41);
    box(tower,stone,0,4.97,0,3.12,11.18,3.51);
    for(const d of [-1,1])for(const sign of [-1,1])
      box(tower,limestone,d*1.516,5.39,sign*1.69,.32,11.09,.304);
    for(const h of [6.44,10.48,13.36])box(tower,trim,0,h,0,3.77,.346,3.97);
    for(const d of [-1,1])for(const sign of [-1,1])pole(tower,stone,d*1.328,11.922,sign*1.427,.263,2.83);
    arc(tower,0,11.51,1.41,1.29,limestone,.146);
    for(const x of [-5.18,-4.34])lancet(x,7.1,-9.584,.292,1.88);
    const bell=prop(root,'Bell',-4.76,11.78,-11.41,2.65);
    const spire=new G.CylinderGeometry(.067,2.84,5.49,4);
    mesh(tower,spire,verdigris,0,16.24,0,1,1,1).rotation.y=PI/4;
    pole(tower,brass,0,19.21,0,.091,1.72);
    ball(tower,brass,0,20.07,0,.22);
    ball(tower,brass,.41,19.71,0,.509,.152,.126).rotation.z=.46;
    for(let j=0;j<3;j++)box(o,stone,0,.037+j*.087,-5.82-.37*j,4.79-.48*j,.113,.389);
    const rays=node(root,0,0,-4.67);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      ball(rays,glass[i%4],sin(a)*1.196,.073,cos(a)*1.19,.267,.024,.631).rotation.y=a;
    }
    T.bakeScenery(rays);
    steps.push(t=>{
      const v=game.journeys,awake=v.done(5);
      const ringing=awake?Math.max(0,sin(.47*t))*.334:v.answer>0?.82:v.heard>0?.319:0;
      wheel.rotation.z=awake?.21*t:ringing*.16*sin(t*3);
      bell.rotation.z=ringing*sin(t*3.4);
      rays.visible=awake||v.answer>0;rays.rotation.y=wheel.rotation.z;
    });
  };
})(globalThis.Trail,THREE);
