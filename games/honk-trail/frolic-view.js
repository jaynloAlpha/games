(function(T,G){
  'use strict';
  const {sin,cos,min,max,PI}=Math;
  const wood=0x99512d,oak=0xd49350,dark=0x62362c,ink=0x354554,teal=0x238073,
    cream=0xffecb9,red=0xd74329,green=0x71a041,gold=0xffb12c;
  T.frolicView=function(scene,game,{node,box,ball,pole,cord,mesh,ring}){
    const {frolic:f,goose:g,map,sites}=game;
    const floor=p=>map.floor(p.x,p.z);
    const root=node(scene),cart=node(root,f.cart.x,floor(f.cart),f.cart.z),bed=node(cart,0,.48,0);
    const wheels=node(cart);
    for(const d of [-1,1]){
      const w=node(wheels,d*.72,.39,0);w.rotation.z=PI/2;
      mesh(w,ring,ink,0,0,0,.383,.383,.383).rotation.x=PI/2;
      for(let j=0;j<4;j++)box(w,wood,0,0,0,.73,.076,.047).rotation.y=j*PI/4;
      pole(w,gold,0,0,0,.088,.175);
      box(bed,wood,d*.46,-.09,-.86,.098,.11,2.95);
      for(let j=0;j<2;j++){
        box(bed,j?oak:wood,0,.15+j*.18,d*.63,1.42,.155,.08);
        box(bed,j?oak:wood,d*.65,.15+j*.18,0,.08,.155,1.26);
        box(bed,teal,d*.58,.2,j?-.61:.61,.089,.52,.11);
      }
    }
    box(bed,oak,0,0,0,1.38,.12,1.32);
    box(bed,teal,0,.23,.68,.76,.34,.055);
    T.bakeScenery(bed);T.bakeScenery(wheels);
    function apple(o,x,y,z,i=0){
      ball(o,i%3?red:0xeb6b24,x,y,z,.164,.163,.154);
      pole(o,dark,x,y+.16,z,.018,.107).rotation.z=-.33;
      ball(o,green,x-.052,y+.185,z,.094,.024,.045).rotation.z=-.42;
    }
    apple(bed,0,.22,.72);
    const crop=node(bed);
    for(let j=0;j<12;j++)apple(crop,(j%4-1.5)*.3,.31+.051*cos(j*7),.34*(Math.floor(j/4)-1),j);
    T.bakeScenery(crop);
    const refill=[];
    for(let j=0;j<4;j++){
      const a=node(bed);apple(a,(j%2-.5)*.38,.24,j<2?-.2:.2,j);T.bakeScenery(a);refill.push(a);
    }
    // The existing brick oven already has split logs under its arch.
    function glow(o,x,y,z){
      const m=ball(o,0xffcc58,x,y,z,.091,.154,.095);
      m.material=m.material.clone();m.material.emissive.setHex(0xff8e20);
      return m;
    }
    const lamps=f.lights.map(p=>{
      const h=node(root,p.x,floor(p),p.z);
      pole(h,wood,0,.66,0,.061,1.32);
      for(const y of [1.13,1.56])box(h,teal,0,y,0,.37,.077,.37);
      for(const x of [-.129,.129])for(const z of [-.129,.129])pole(h,ink,x,1.33,z,.016,.41);
      ball(h,gold,0,1.66,0,.065);T.bakeScenery(h);
      return glow(h,0,1.34,0);
    });
    const table=node(root,sites.plates.x,floor(sites.plates),sites.plates.z);
    const cup=node(table,.46,1.06,0);
    pole(cup,cream,0,0,0,.144,.226);
    pole(cup,0xb96c29,0,.115,0,.112,.012);
    mesh(cup,ring,cream,.145,0,0,.082,.082,.082);
    pole(cup,red,0,-.057,0,.147,.046);T.bakeScenery(cup);
    const honey=ball(table,0xe59721,1.25,.026,.19,.42,.026,.267);
    const bees=Array.from({length:5},()=>{
      const b=node(table);
      ball(b,gold,0,0,0,.062,.057,.093);
      ball(b,dark,0,0,.052,.057,.055,.06);
      for(const d of [-1,1])ball(b,cream,d*.069,.05,0,.074,.022,.042);
      T.bakeScenery(b);return b;
    });
    function model(parent,type){
      const a=node(parent);
      if(type==='apple')apple(a,0,0,0);
      if(type==='cone'){
        for(let j=0;j<4;j++)ball(a,j%2?wood:dark,0,.074*j-.104,0,.124-j*.012,.088,.123-j*.012);
        ball(a,cream,0,.137,0,.068,.049,.072);
      }
      if(type==='twig'){
        cord(a,[-.47,0,0],[.456,.038,0],.044,wood);
        cord(a,[.145,.023,0],[.355,.16,0],.023,dark);
        for(let j=0;j<3;j++)cord(a,[.29+.063*j,.032,0],[.32+.063*j,.035,0],.056,oak);
      }
      T.bakeScenery(a);
      if(type==='twig')a.userData.flame=glow(a,.446,.151,0);
      return a;
    }
    function burn(a,q,t){
      const fire=a.userData.flame;
      if(!fire)return;
      fire.visible=q.lit>0;
      if(fire.visible){
        fire.scale.y=.163+.027*sin(t*18);
        fire.rotation.z=.17*sin(t*11)+min(.51,g.speed*.066);
      }
    }
    // Soft reflected light near dry kindling, with no extra shadow pass.
    const light=new G.Sprite(new G.SpriteMaterial({map:T.hearthGradient(),color:0xff8628,depthWrite:false,blending:G.AdditiveBlending}));
    f.head.add(light);light.scale.setScalar(1.46);light.position.set(.42,.12,.58);
    const held={};
    f.drawHeld=t=>{
      for(const a of Object.values(held))a.visible=false;
      light.visible=!!f.carry?.lit;
      if(light.visible)light.material.opacity=.47+.067*sin(t*13);
      if(!f.carry||f.carry.type==='linen')return;
      const q=f.carry,a=held[q.type]??=model(f.head,q.type);
      a.visible=true;a.position.set(0,-.094,.571);a.rotation.z=q.type==='twig'?.164:0;
      burn(a,q,t);a.updateMatrixWorld(true);
    };
    const pool=[];
    const wind=node(scene);
    const traces=[-1,1].map(d=>{
      const curve=new G.CatmullRomCurve3([new G.Vector3(.9*d,.04,0),new G.Vector3(1.15*d,.05,-.66),new G.Vector3(1.33*d,.2,-2.16)]);
      const strip=new G.Mesh(new G.TubeGeometry(curve,8,.018,4,false),new G.MeshBasicMaterial({color:0xfffada,transparent:true,depthWrite:false}));
      wind.add(strip);return strip;
    });
    return t=>{
      f.drawHeld(t);
      const air=game.trip.air;
      const strength=max(air.draft*.62,air.boost,air.lift*.18);
      wind.visible=game.trip.flight&&strength>.07;
      if(wind.visible){
        wind.position.set(g.x,f.bill.y-.28,g.z);
        wind.rotation.y=g.yaw;
        traces.forEach((a,i)=>{
          a.material.opacity=.42*strength*(.77+.23*cos(t*7+i));
          a.scale.z=.72+.22*sin(t*5+i);
        });
      }
      root.visible=T.dist(g,cart.position)<42;
      if(root.visible){
        const {age,restored}=f.cart;
        const tipped=T.smooth(0,.5,age)*(1-T.smooth(16,19,age));
        bed.rotation.x=.61*tipped+.036*sin(t*3)*tipped;
        crop.visible=!age||age>27;
        refill.forEach((a,j)=>a.visible=age>0&&!crop.visible&&j<restored);
        lamps.forEach((a,i)=>{a.visible=!!f.lights[i].lit;a.scale.y=.171+.018*sin(t*8+i);});
        const elapsed=21-f.spill,slide=f.tug?f.fabric.cup:0;
        const fall=f.spill&&!f.fabric.clean?T.smooth(0,.55,elapsed)*(1-T.smooth(20,21,elapsed)):0;
        cup.position.set(.46+.37*slide+.91*fall,1.115-.046*!!(f.spill||f.fabric.runner())-.92*fall*fall,.16*fall);
        cup.rotation.z=.13*slide*sin(t*14)-1.56*fall;
        honey.visible=fall>.58;honey.scale.x=.42*fall;
        bees.forEach((b,j)=>{
          b.visible=!f.fabric.clean&&f.spill>2&&elapsed>1.4;
          if(!b.visible)return;
          const a=t*2.9+j*2.47,r=.39+.19*sin(t*3+j)+2*(1-T.smooth(1.4,3,elapsed));
          b.position.set(1.24+sin(a)*r,.6+.29*cos(t*5+j)+.21*j,.21+r*cos(a));
          b.rotation.y=a+PI/2;
        });
      }
      for(const slot of pool)slot.visible=false;
      for(const q of f.loose){
        if(q.item||q.type==='linen'||T.dist(g,q)>29)continue;
        let a=pool.find(b=>!b.visible&&b.name===q.type);
        if(!a){a=model(scene,q.type);a.name=q.type;pool.push(a);}
        a.visible=true;
        const y=q.drift?q.float+.03*sin(4*t):q.type==='twig'?.051:.148;
        a.position.set(q.x,floor(q)+q.h+y,q.z);a.rotation.x=q.type==='twig'?0:q.spin;
        a.rotation.y=q.type==='twig'?q.spin:.1;
        a.scale.setScalar(1-T.smooth(47,48,q.age));burn(a,q,t);
      }
    };
  };
})(globalThis.Trail,THREE);
