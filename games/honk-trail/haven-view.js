// Small-scale details use the same village palette and terrain samples.
// Bake stationary woodwork together. Animated cloth, rain and moving parts
// remain independent, and each piece in the yard has a single living model.
(function(T,G){
  'use strict';
  const {cos,sin,PI,abs,min,max,hypot}=Math,{dist,smooth,land}=T;
  const oak=0xb07347,wood=0x754633,brass=0xedb351,cream=0xffefc2,mint=0x60a785,
    green=0x68913d,pine=0x236055,rope=0xe1c180,red=0xc54d32,sky=0x468ea3,iron=0x40565b;
  const shades=[0xeaa926,0xd96c38,0x4bb9ac,0xe47794,0xb66b37,0x79a454,0xaecedf,0x9271d7];
  T.havenView=function(scene,game,k,part,mobile){
    const {node,ball,box,mesh,cord,pole,ring,taper,prop}=k;
    const {home:h,goose:g,life:l,sites}=game;
    const yard=node(scene),past=node(scene),fixed=node(yard);
    yard.name='GooseYard';past.name='OldLanding';past.visible=false;
    function cloth(o,x,y,z,width){
      const laundry=node(o,x,y,z);
      laundry.rotation.y=PI*.5;
      for(const d of [-1,1]){
        pole(laundry,wood,d*width/2,.87,0,.054,1.93);
        pole(laundry,rope,d*width/2,1.66,0,.068,.14);
        cord(laundry,[0,1.56,0],[width*d/2,1.72,0],.016,rope);
      }
      const pieces=[];
      for(const d of [-1,0,1]){
        const top=node(laundry,d*width*.29,1.57+.09*abs(d),0);
        const tint=[mint,cream,red][d+1],w=width*.246,drop=d===0?.88:.61;
        game.weave.panel(top,0,0,0,w,drop,tint,'stripe',d===0?red:cream);
        for(const s of [-1,1]){
          box(top,oak,s*w*.36,0,.024,.046,.146,.05);
        }
        T.bakeScenery(top);pieces.push(top);
      }
      return t=>pieces.forEach((m,i)=>{m.visible=i!==1||h.available(h.line);m.rotation.x=.13+(.082+.19*game.nature.gale)*sin(2.8*t+i*.6);});
    }
    const laundry=cloth(yard,h.line.x,land(h.line.x,h.line.z),h.line.z,2.13);
    const p=h.wheel,axle=node(yard,p.x,.68,p.z),mill=node(axle),repairs=node(mill);
    axle.rotation.y=-.58;
    for(const d of [-1,1]){
      const post=node(axle,0,0,.34*d);
      pole(post,wood,0,-.49,0,.081,1.46);pole(post,rope,0,.108,0,.094,.094);
      mesh(mill,ring,oak,0,0,d*.152,.78,.78,.78);
    }
    for(let i=0;i<12;i++){
      const m=node(i>8?repairs:mill);m.rotation.z=i*PI/6;
      if(i%2===0)box(m,wood,0,.4,0,.071,.78,.09);
      box(m,oak,0,.77,0,.25,.065,.52).rotation.z=.32;
      ball(m,brass,0,.77,.19,.04);
    }
    const pin=pole(repairs,brass,0,0,0,.178,.97);pin.rotation.x=PI/2;
    // The photograph reconstructs the ferry landing at this same bend.
    for(let j=0;j<12;j++)box(past,j%3===0?wood:oak,-10.8+.29*j,.16,22.5,.278,.15,1.79);
    for(const d of [-1,1])for(const j of [0,1,2])
      pole(past,wood,-10.8+1.57*j,-.15,22.5+d*.83,.098,1.61);
    const ferry=prop(past,'Boat',-7.95,-.24,20.77,.86);ferry.rotation.y=1.32;
    for(const d of [-1,1]){
      pole(past,oak,-10.58,1.19,22.5+d*.82,.081,2.81);
      box(past,pine,-10.58,2.67,22.5+d*.53,1.74,.14,1.23).rotation.x=.42*d;
    }
    prop(past,'Lantern',-9.18,.27,22.81,.71);
    T.bakeScenery(past);
    for(let j=0;j<6;j++){
      const x=-14.71+.19*cos(j*2),z=23.16+.16*sin(j);
      cord(fixed,[x-.36,land(x,z)+.03+j*.029,z],[x+.4,land(x,z)+.03+j*.029,z+.1*sin(j)],.048,oak);
    }
    T.bakeScenery(fixed);
    const tuft=node(yard,h.down.x,land(h.down.x,h.down.z)+.073,h.down.z);
    for(let i=0;i<5;i++){
      const x=.086*sin(i*2.38),z=.157*cos(i*2.38);
      ball(tuft,cream,x,.012*i,z,.064,.038,.184).rotation.set(-.23,i*.74,.19);
    }
    T.bakeScenery(tuft);
    const bouquet=node(yard,h.flowers.x,land(h.flowers.x,h.flowers.z),h.flowers.z);
    for(let j=0;j<5;j++){
      const x=.168*cos(j*2.4),z=.157*sin(j*2.4),y=.24+.16*sin(j*1.95);
      pole(bouquet,green,x,y/2,z,.021,y);
      ball(bouquet,mint,x+.047,y*.4,z,.064,.046,.135).rotation.y=j;
      for(let i=0;i<5;i++)ball(bouquet,j%2?cream:0xff9c81,x+.064*sin(i*1.257),y,z+.064*cos(i*1.257),.057);
      ball(bouquet,brass,x,y+.041,z,.053);
    }
    T.bakeScenery(bouquet);
    const models=new Map();
    const paints=[pine,0xbb4b27,0x4765a2];
    function paint(o){
      o.material=o.material.clone();
      o.material.color.setHex(paints[l.notebook.style]).convertSRGBToLinear();
      return o;
    }
    const welcomeMat=paint(box(yard,pine,-13.59,land(-13.59,22.71)+.052,22.71,1.23,.062,.96));
    const border=node(yard,-13.59,land(-13.59,22.71)+.089,22.71);
    for(const d of [-1,1]){
      box(border,cream,d*.51,0,0,.054,.014,.96);
      for(let i=-4;i<=4;i++)box(border,rope,d*.651,-.031,i*.1,.114,.036,.046);
    }
    T.bakeScenery(border);
    function piece(r){
      const root=node(yard),o=node(root);
      if(r.shape)prop(o,r.shape,0,.025,0,r.shape==='Boat'?.19:r.shape==='Bell'?.52:.94);
      else if(r.kind==='plant'){
        const c=shades[r.i];
        for(let i=0;i<7;i++){
          const a=i*2.39;
          ball(o,i%2?green:mint,.218*sin(a),.102,.21*cos(a),.103,.088,.242).rotation.set(-.3,a,0,'YXZ');
        }
        for(let j=-1;j<2;j++){
          const x=j*.214,z=.104*sin(5*j),y=(r.cap?.42:.82)-.143*abs(j);
          pole(o,r.cap?cream:green,x,y/2,z,r.cap?.064:.026,y);
          if(r.cap){
            ball(o,c,x,y,z,.181,.124,.18);
            for(let i=0;i<3;i++)ball(o,cream,x+.084*sin(i*2.1),y+.1,z+.08*cos(i*2.1),.029);
          }else{
            for(let i=0;i<5;i++)ball(o,c,x+.109*sin(i*1.257),y,z+.116*cos(i*1.257),.079,.074,.129).rotation.y=i*1.257;
            ball(o,brass,x,y+.053,z,.086);
          }
        }
      }else if(r.key==='pier'){
        // A small spring feeds the garden jetty, even in the inland plots.
        ball(o,0x59afbc,0,.085,.335,.962,.077,.754);
        for(let j=0;j<16;j++){
          const a=j*PI/8;
          ball(o,j%2?0x908f83:0xb7a792,.946*sin(a),.123,.346+.723*cos(a),.175,.143,.157);
        }
        for(let i=0;i<5;i++)box(o,i%2?oak:wood,0,.179,-.957+i*.251,1.262,.175,.236);
        for(const x of [-.561,.561])for(const z of [-.955,.067]){
          pole(o,wood,x,.23,z,.098,.715);
          pole(o,rope,x,.475,z,.114,.08);
        }
        prop(o,'Basket',-.36,.288,-.64,.512);
        prop(o,'Lily',.52,.157,.56,.349);
        root.fish=prop(root,'Trout',0,.267,.61,.634);
      }else if(r.key==='channel'){
        for(let i=0;i<9;i++){
          const x=.126*cos(i*.623),z=(i-4)*.191;
          ball(o,0x4d9eab,x,.093,z,.416,.067,.271);
          for(const s of [-1,1])ball(o,i%2?0x899792:0xa49778,x+s*.407,.119,z,.148,.094+.032*sin(i),.126);
          if(i%3===0)ball(o,cream,x+.12,.168,z,.02,.014,.079);
        }
        prop(o,'Lily',-.11,.154,.473,.412);
      }else if(['hutch','duckhouse','den'].includes(r.key)){
        const den=r.key==='den',width=den?1.76:1.18;
        for(let i=0;i<5;i++)box(o,i%2?wood:oak,0,.129+i*.183,0,width,.191,1.104);
        for(const d of [-1,1]){
          const tile=paint(box(root,pine,width*.272*d,1.117,0,width*.729,.146,1.536));
          tile.rotation.z=-d*.519;(root.trim??=[]).push(tile);
        }
        box(o,iron,0,.379,.577,.667,.764,.112);
        ball(o,brass,.203,.481,.655,.063);
        if(den){
          box(o,wood,-.578,.886,.696,.128,.101,.312);
          pole(o,brass,-.578,.713,.791,.109,.293);
          ball(o,cream,-.578,.703,.791,.125,.118,.125);
          ball(o,brass,-.578,.543,.791,.054);
        }else root.pet=prop(root,r.key==='hutch'?'Rabbit':'Duck',0,0,.851,.728);
      }else if(r.key==='perch'){
        const perch=node(o);
        cord(perch,[-.19,0,0],[.04,1.43,-.12],.105,wood);
        cord(perch,[-.09,.72,0],[-.61,1.11,.22],.072,oak);
        box(o,oak,0,1.31,0,1.09,.095,.76);
        for(const d of [-1,1]){
          pole(o,wood,.388*d,1.64,0,.055,.656);
          const tile=paint(box(root,pine,0,1.94,d*.252,1.37,.116,.638));
          tile.rotation.x=d*.48;(root.trim??=[]).push(tile);
          cord(o,[d*.42,1.39,-.33],[d*.42,1.39,.33],.043,rope);
        }
        pole(o,brass,0,2.09,0,.063,1.44).rotation.z=PI/2;
        ball(o,mint,.34,.142,.313,.367,.169,.29);
        const grain=root.grain=node(root);
        for(let i=0;i<16;i++)ball(grain,i%2?brass:cream,.34+.204*sin(4*i),.286+.04*cos(i),.313+.12*cos(4*i),.049);
        T.bakeScenery(grain);
      }else if(r.key==='shop'){
        const wheel=root.spindle=node(root,-.55,.649,.244);
        for(let i=0;i<10;i++){
          const a=i*PI/5;
          box(wheel,i%2?wood:oak,.527*sin(a),.527*cos(a),0,.352,.114,.322).rotation.z=-a;
          if(i%2)cord(wheel,[0,0,0],[.49*sin(a),.49*cos(a),0],.044,oak);
        }
        pole(wheel,brass,0,0,0,.138,.526).rotation.x=PI/2;
        T.bakeScenery(wheel);
        box(o,wood,0,.078,0,1.64,.144,.791);
        for(const x of [-.55,-.016,.712])pole(o,oak,x,.675,-.157,.082,1.348);
        for(const y of [.44,1.17])cord(o,[-.106,y,-.113],[.84,y,-.113],.082,wood);
        for(let j=0;j<10;j++)cord(o,[.061+j*.064,1.19,-.082],[.061+j*.064,.31,.18],.031,j%4<2?mint:cream);
        root.shuttle=ball(root,brass,.32,.71,.107,.27,.047,.058);
        for(let j=0;j<3;j++)pole(o,[pine,cream,red][j],.174+j*.197,.23,.38,.089,.198);
      }else if(r.key==='patio'){
        for(let j=-4;j<=4;j++)box(o,j%3?oak:0xc48d57,j*.245,.017,0,.239,.174,1.94-.062*abs(j));
        for(const d of [-1,1]){
          pole(o,wood,.98*d,.947,-.77,.061,2.04);
          ball(o,brass,.98*d,1.99,-.77,.094);
          ball(o,d>0?red:mint,.685*d,.193,.237,.314,.139,.361);
        }
        for(let i=-3;i<=3;i++){
          const x=i*.28,y=1.64+x*x*.32;
          cord(o,[x-.14,y-.079*x,-.77],[x+.14,y+.079*x,-.77],.016,rope);
          if(i%2===0)prop(o,'Lantern',x,y-.352,-.77,.48);
          else ball(o,cream,x,y-.086,-.77,.072);
        }
        pole(o,wood,0,.246,0,.235,.339);pole(o,oak,0,.428,0,.486,.078);
        for(const d of [-1,1])prop(o,'Cup',.25*d,.469,.066,.49);
        prop(o,'Apple',0,.47,-.13,.46);
        const tea=root.tea=node(root);
        for(let i=0;i<5;i++)ball(tea,brass,.083*i-.18,.526,.238+.041*cos(4*i),.066);
        T.bakeScenery(tea);
      }else if(r.key==='mat'){
        game.weave.panel(o,0,.036,0,1.59,1.23,red,'mat');
        ball(o,green,.41,.187,-.33,.39,.136,.267);
        prop(o,'Cup',-.43,.09,.26,.65);
      }else if(r.key==='pool'){
        ball(o,0x59b4b1,0,.074,0,.98,.094,.76);
        for(let i=0;i<14;i++){
          const a=i*PI/7;
          ball(o,i%2?0xb6a28c:0x957e6a,sin(a)*.91,.108,cos(a)*.71,.246,.14,.155).rotation.y=a;
        }
        prop(o,'Lily',-.34,.178,-.16,.71);
      }else if(r.key==='shed'){
        for(let j=-4;j<=4;j++)box(o,oak,j*.26,.069,0,.246,.166,1.66);
        for(const d of [-1,1]){
          for(const q of [-1,1]){
            pole(o,wood,.98*d,1,.68*q,.084,2.1);
            pole(o,rope,.98*d,1.64,.68*q,.096,.16);
          }
          box(o,wood,.98*d,1.88,0,.16,.16,2.1);
          box(o,pine,0,2.16,.55*d,2.79,.164,1.34).rotation.x=.45*d;
          for(let j=-8;j<=8;j++)cord(o,[j*.166,2.49,0],[j*.166,1.92,1.22*d],.089,j%3?0xcda04e:0xe4b960);
        }
        pole(o,wood,0,2.53,0,.112,2.94).rotation.z=PI/2;
        prop(o,'Lantern',.73,1.43,.69,.56);
        for(let i=-1;i<=1;i++)ball(o,i===0?cream:mint,.418*i,.246,-.46,.379,.142,.24);
      }else{
        pole(o,wood,0,1,0,.06,2.04);
        cord(o,[-.16,1.92,0],[.71,1.92,0],.05,oak);
        const bells=root.chimes=node(root,.41,1.89,0);
        mesh(bells,taper,pine,0,-.16,0,.24,.23,.24);
        for(const i of [-1,0,1]){
          const h=.34+.132*(i+1);
          pole(bells,brass,i*.126,-h*.5-.23,0,.034,h);
          ball(bells,cream,i*.126,-h-.26,0,.052);
        }
      }
      T.bakeScenery(o);models.set(r.key,root);return root;
    }
    const guide=new G.Mesh(ring,new G.MeshBasicMaterial({color:0xffd683,transparent:true,opacity:.73,depthWrite:false}));
    guide.rotation.x=PI/2;scene.add(guide);
    const parcel=node(scene);
    box(parcel,oak,0,0,0,.39,.31,.31);box(parcel,rope,0,0,0,.087,.318,.32);
    box(parcel,rope,0,0,0,.393,.071,.319);
    for(const d of [-1,1])ball(parcel,mint,d*.067,.171,0,.084,.04,.057);
    const plumes=[];
    for(const sign of [-1,1])for(let j=0;j<3;j++){
      const feather=ball(part('Tail'),cream,sign*(.065+j*.059),.111,-.153+j*.037,.066,.038,.19);
      feather.rotation.set(.22,-sign*(.16+j*.14),0);
      feather.material=feather.material.clone();plumes.push(feather);
    }
    const gallery=game.museum,head=part('Head');
    const hats=[null,node(head,0,.178,-.031),node(head,0,.171,0),node(head,0,.184,-.011)];
    prop(hats[1],'PropHat',0,0,0,.927);
    pole(hats[1],pine,0,.086,0,.232,.056);
    ball(hats[2],0x23557e,0,.035,0,.249,.144,.252);
    ball(hats[2],0x244669,0,.007,.205,.247,.029,.161);
    ball(hats[2],brass,0,.083,.237,.051,.057,.014);
    ball(hats[2],brass,0,.179,0,.025);
    for(let i=0;i<16;i++){
      const a=i*PI/8,x=.216*sin(a),z=.208*cos(a);
      ball(hats[3],i%3?green:pine,x,.01,z,.056,.031,.095).rotation.set(-.22,a+1.176,0,'YXZ');
      if(i%4===0){
        for(let k=0;k<5;k++)ball(hats[3],cream,x+.049*sin(k*1.257),.054,z+.046*cos(k*1.257),.031,.023,.031);
        ball(hats[3],brass,x,.075,z,.037);
      }
    }
    for(const hat of hats.slice(1))T.bakeScenery(hat);
    const town=T.livedView(scene,game,k,mobile);
    let angle=0,last=0;
    function show(r,t,preview){
      const obj=models.get(r.key)||piece(r);
      obj.visible=true;obj.position.set(r.x,land(r.x,r.z)+(preview?.14+.041*sin(t*4):0),r.z);
      obj.rotation.y=r.yaw;
      if(obj.trim&&obj.style!==l.notebook.style){
        obj.style=l.notebook.style;
        for(const tile of obj.trim)tile.material.color.setHex(paints[obj.style]).convertSRGBToLinear();
      }
      if(obj.pet){
        obj.pet.visible=h[r.key]>game.time;
        obj.pet.position.x=.42*sin(t*1.6);obj.pet.position.y=.127*max(0,sin(t*7));obj.pet.rotation.y=cos(t*1.6);
      }
      if(obj.fish){obj.fish.visible=h.fishing>game.time;obj.fish.position.y=.25+.19*sin(t*5);obj.fish.rotation.y=t;}
      if(obj.spindle){
        obj.spindle.rotation.z=angle*2.1;
        obj.shuttle.position.x=.354+.237*sin(angle*9);
      }
      if(obj.grain)obj.grain.visible=gallery.fed>game.time;
      if(obj.tea)obj.tea.visible=gallery.party();
      if(r.kind==='plant')obj.scale.setScalar(.38+.62*(gallery.plants[r.key]?.age||.05));
      if(obj.chimes)obj.chimes.rotation.z=(.088+.19*h.flutter)*sin(3.8*t);
    }
    return t=>{
      town(t);
      for(let i=1;i<hats.length;i++)hats[i].visible=gallery.hat===i;
      for(const m of plumes){
        m.visible=h.coat>0;
        if(m.visible)m.material.color.setHex([0xffffff,brass,0x38c6a1,0xc87ccf][h.coat]).convertSRGBToLinear();
      }
      const r=h.held;
      yard.visible=dist(sites.nest,g)<36;
      parcel.visible=guide.visible=!!r;
      if(!yard.visible)return;
      welcomeMat.visible=border.visible=l.notebook.guest>=0&&!h.built('mat')&&!h.built('patio');
      if(welcomeMat.style!==l.notebook.style){
        welcomeMat.style=l.notebook.style;
        welcomeMat.material.color.setHex(paints[welcomeMat.style]).convertSRGBToLinear();
      }
      laundry(t);repairs.visible=h.repaired;
      fixed.visible=h.available(h.bundle);tuft.visible=h.available(h.down);bouquet.visible=h.available(h.flowers);
      angle-=min(.1,t-last)*(h.spin?2.67:.21);last=t;
      mill.rotation.z=h.repaired?angle:-.49;
      for(const m of models.values())m.visible=false;
      for(const q of h.layout)if(q.key!==r?.key)show(q,t,false);
      if(r){
        parcel.position.set(0,-.112,.582).applyMatrix4(part('Head').matrixWorld);parcel.rotation.y=g.yaw;
        guide.position.set(r.x,game.map.floor(r.x,r.z)+.192,r.z);
        guide.scale.setScalar(r.radius);guide.material.color.setHex(r.ok?0xaaf988:0xff6841);
        if(r.ok)show(r,t,true);
      }
    };
  };

  // The village and regional kits use different gable, pane and flue
  // positions. Share three small instance pools across all loaded houses.
  T.livedView=function(scene,game,k,mobile){
    const {goose:g,life:l}=game;
    const dummy=new G.Object3D(),capacity=mobile?7:13;
    function pool(geometry,tint,count){
      const m=new G.InstancedMesh(geometry,new G.MeshBasicMaterial({color:tint,transparent:true,depthWrite:false}),count);
      m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(G.DynamicDrawUsage);scene.add(m);return m;
    }
    const panes=pool(new G.BoxGeometry(1,1,1),0xffbc53,capacity*6);
    const smoke=pool(new G.SphereGeometry(1,9,6),0xf2ebe5,4*capacity);
    const rain=pool(new G.SphereGeometry(1,5,4),0xbbeaff,capacity*10);
    const local=T.pads.filter(p=>['Cottage','Cafe','Barn'].includes(p.model));
    const props=k.node(scene);
    for(const p of local){
      const o=k.node(props,p.x,p.y,p.z);
      o.rotation.y=p.yaw;o.scale.setScalar(p.size);
      const x=p.model==='Cafe'?1.48:-.81;
      if(p.model==='Barn'){
        for(let j=0;j<5;j++)k.cord(o,[2.28,.08,2.55],[2.07+.11*j,1.53,2.28],.038,rope);
        k.pole(o,wood,2.28,.64,2.46,.063,.18);
      }else{
        for(let j=0;j<7;j++){
          const u=.37*sin(j*2.41);
          k.ball(o,0xbb946c,x+u,.157,2.58+.13*cos(j*2),.115,.007,.049);
        }
        k.prop(o,'Hoe',-2.61,.01,2.24,.83).rotation.z=.2;
      }
    }
    // Leaf drifts stay clear of paths and have no item sheen.
    let n=0;
    for(const p of game.map.decor)if(/^Tree/.test(p.model)&&n++%3===0){
      for(let j=0;j<(mobile?7:12);j++){
        const a=j*2.4+p.z,r=.066*j,x=p.x+.73+r*sin(a),z=p.z+.35+r*cos(a);
        if(T.wet(x,z))continue;
        k.ball(props,[0x8b792b,0x9d9b32,0xb47628,0xb49737][j%4],x,land(x,z)+.032,z,.064,.022,.132).rotation.set(.08,a,.17);
      }
    }
    T.bakeScenery(props);
    const rim=new G.DirectionalLight(0xffab6b,0);rim.position.set(-16,6,-14);scene.add(rim);
    function put(m,p,x,y,z,w,h,d){
      const s=p.size;
      dummy.position.set(p.x+s*(p.c*x+p.s*z),(p.level??p.y)+s*y,p.z+s*(p.c*z-p.s*x));
      dummy.rotation.y=p.yaw;dummy.scale.set(s*w,s*h,s*d);dummy.updateMatrix();
      m.setMatrixAt(m.count++,dummy.matrix);
    }
    const pools=[panes,smoke,rain];
    return t=>{
      for(const m of pools)m.count=0;
      const wet=l.rain,dusk=smooth(296,339,l.clock)*(1-smooth(350,389,l.clock));
      rim.intensity=.48*dusk*(1-wet);
      panes.material.opacity=.78*smooth(293,354,l.clock)*(1-smooth(452,478,l.clock));
      smoke.material.opacity=.124-.049*wet;rain.material.opacity=.62*wet;
      const town=T.wild.inTown(g.x,g.z,35);
      let count=0;
      for(const p of town?town.houses:local){
        if(p.model.startsWith('Watch')||dist(g,p)>30)continue;
        if(count++>=capacity)break;
        const i=town?.i,cafe=p.model==='Cafe',barn=p.model==='Barn',log=p.model==='PorchLog';
        if(panes.material.opacity>.02){
          if(town){
            for(const d of [-1,1]){
              put(panes,p,d*1.483,1.764,-2.242,1.01,1.25,.012);
              for(const q of [-1,1])put(panes,p,d*3.052,1.764,q*.903,.012,1.25,1.01);
            }
          }else put(panes,p,barn?0:cafe?-1.02:1.22,barn?4.05:cafe?1.57:1.706,2.251,barn?1.25:cafe?2.36:1.38,barn?1.10:1.24,.009);
        }
        if((!town&&!barn||town&&(p.model==='Workshop'||log)&&[0,4,5,6].includes(i))&&l.clock<423){
          const sign=log?-1:1,x=town?sign*(i===4?1.61:-1.944):-1.794;
          const z=town?sign*(i===4?-.848:-.628):-1.013,top=town?(i===4?6.87:i===0?6.16:6.4):6;
          for(let j=0;j<4;j++){
            const a=(t*.42+j*.25+abs(p.x))%1,r=(.15+.36*a)*smooth(1,.71,a)*smooth(0,.09,a);
            put(smoke,p,x+a*a*(.87+game.nature.gale)+.072*sin(t*3+j),top+2.37*a,z+.14*a*sin(t),r,r*.9,r);
          }
        }
        if(wet>.27)for(let j=0;j<10;j++){
          const a=(t*1.51+j*.417+abs(p.z))%1;
          put(rain,p,(j%2?1:-1)*(town?3.27:3.31),2.84*(1-a*a),.43*(j-4.5),.019,.041+a*.092,.019);
        }
      }
      for(const m of pools){m.visible=!!m.count;if(m.visible)m.instanceMatrix.needsUpdate=true;}
    };
  };
})(globalThis.Trail,THREE);
