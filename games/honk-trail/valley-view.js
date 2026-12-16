(function(T){
  'use strict';
  const G=THREE,{sin,cos,PI}=Math;
  // Combine an accessory's coloured primitives once, then share its geometry.
  const cache=new Map(),paint=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
  const wood=0x955739,cream=0xffe5ac,gold=0xffb932,red=0xeb5840,green=0x408a66,ink=0x354055,blue=0x428cac;
  function model(name){
    if(cache.has(name))return cache.get(name).clone();
    const vertices=[],normals=[],colors=[];
    function lump(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
      geo.scale(w,h,d);geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
      const {position,normal}=geo.attributes,c=new G.Color(color).convertSRGBToLinear();
      for(let i=0;i<(geo.index?.count||position.count);i++){
        const k=geo.index?geo.index.getX(i):i;
        vertices.push(position.getX(k),position.getY(k),position.getZ(k));
        normals.push(normal.getX(k),normal.getY(k),normal.getZ(k));colors.push(c.r,c.g,c.b);
      }
      geo.dispose();
    }
    function box(c,x,y,z,w,h,d,rx,ry,rz){
      lump(T.roundBlock(w,h,d,Math.min(w,h,d)*.18),c,x,y,z,1,1,1,rx,ry,rz);
    }
    const orb=(...a)=>lump(new G.SphereGeometry(1,14,8),...a);
    const tube=(...a)=>lump(new G.CylinderGeometry(1,1,1,20),...a);
    const hoop=(c,x,y,z,r,t=.035,a=0)=>lump(new G.TorusGeometry(r,t,6,18),c,x,y,z,1,1,1,a);
    const roof=(c,x,y,z,r,h)=>lump(new G.ConeGeometry(1,1,12),c,x,y,z,r,h,r);
    const sides=[-1,1];
    switch(name){
      case 'Croissant':
        for(let i=-3;i<=3;i++)orb(i%2?0xd88335:0xfab450,i*.107,.113,i*i*.024,.136,.157-Math.abs(i)*.025,.165-Math.abs(i)*.025,0,i*-.34);
        break;
      case 'Cloth':case 'Rug':case 'Ribbon':case 'Picnic':
        {const size=name==='Picnic'?2.58:name==='Ribbon'?.45:.79;
        box(cream,0,.04,0,size,.066,size*.72);
        for(let i=-2;i<=2;i++){
          box(name==='Cloth'?blue:red,i*size*.2,.078,0,size*.078,.022,size*.72);
          box(name==='Cloth'?blue:red,0,.082,i*size*.14,size,.024,size*.056);
        }}break;
      case 'Key':hoop(gold,0,.23,0,.154,.052);box(gold,.25,.23,0,.34,.074,.08);box(gold,.39,.16,0,.07,.142,.08);break;
      case 'Specs':for(const s of sides)hoop(ink,s*.136,.128,0,.12,.025);box(ink,0,.128,0,.1,.033,.034);break;
      case 'Soap':orb(0xffc2b7,0,.119,0,.244,.096,.156);box(0xf59fb0,0,.09,0,.46,.18,.3);orb(cream,0,.18,0,.117,.031,.103);break;
      case 'Parcel':for(const s of sides)hoop(gold,s*.087,.479,0,.075,.024);box(blue,0,.22,0,.58,.44,.46);box(cream,0,.22,0,.094,.46,.48);box(gold,0,.229,0,.6,.081,.48);break;
      case 'Nut':case 'Pear':orb(name==='Nut'?wood:0xb3cb43,0,.187,0,.2,.221,.2);orb(name==='Nut'?0x6f492d:green,0,.336,0,.212,.097,.199);box(wood,0,.42,0,.045,.159,.055,0,0,.42);break;
      case 'Fleece':for(let i=0;i<6;i++)orb(0xfff5de,sin(i)*.176,.212,cos(i)*.176,.21,.207,.209);break;
      case 'Cheese':box(gold,0,.145,0,.53,.29,.383);for(let i=-1;i<=1;i++)orb(0xbd651c,i*.154,.162+.048*cos(i*3),.191,.041,.044,.01);break;
      case 'Kite':box(red,0,.42,0,.533,.533,.06,0,0,.785);box(gold,0,.4,.05,.038,.764,.034);box(cream,0,.43,.05,.75,.037,.03);break;
      case 'Mushroom':tube(cream,0,.128,0,.103,.23,.103);orb(red,0,.31,0,.264,.161,.264);for(let i=0;i<5;i++)orb(cream,.14*sin(1.26*i),.434,.14*cos(1.26*i),.043,.023,.044);break;
      case 'Trout':orb(blue,0,.159,0,.339,.17,.111);orb(green,-.34,.146,0,.107,.183,.056);orb(ink,.216,.205,.092,.037,.037,.037);break;
      case 'Boot':tube(wood,0,.231,0,.143,.375,.14);orb(wood,.101,.089,0,.265,.104,.157);tube(gold,0,.396,0,.152,.067,.152);break;
      case 'Milk':case 'Honey':case 'Cup':
        tube(name==='Honey'?gold:0xfff4db,0,.159,0,.153,.32,.153);tube(blue,0,.274,0,.16,.054,.16);
        if(name==='Cup')hoop(blue,.176,.17,0,.088);else tube(red,0,.359,0,.13,.08,.13);
        break;
      case 'Float':
        hoop(cream,0,.144,0,.31,.115,PI/2);
        for(let j=0;j<4;j++)lump(new G.TorusGeometry(.31,.119,9,8,.56),red,0,.144,0,1,1,1,PI/2,j*PI/2);
        break;
      case 'Ball':orb(cream,0,.306,0,.31,.31,.31);tube(red,0,.3,0,.314,.13,.314);for(const s of sides)orb(blue,0,.3+.265*s,0,.16,.05,.155);break;
      case 'Pie':
        for(let i=-2;i<=2;i++){
          box(cream,.089*i,.219,0,.032,.028,.49-.043*i*i);
          box(cream,0,.221,.089*i,.49-.043*i*i,.028,.032);
        }
        hoop(0xffca67,0,.177,0,.253,.036,PI/2);
        tube(wood,0,.068,0,.286,.135,.286);orb(gold,0,.152,0,.29,.085,.29);break;
      case 'Table':
        tube(wood,0,.44,0,.131,.85,.13);tube(wood,0,.095,0,.54,.137,.54);tube(0xd79c5d,0,.844,0,.97,.125,.97);break;
      case 'Plate':tube(0xfff9eb,0,.03,0,.24,.054,.24);hoop(blue,0,.054,0,.21,.016,PI/2);break;
      case 'Awning':case 'Arch':
        for(const s of sides){
          box(wood,s*1.13,.95,0,.13,1.9,.13);
        }
        if(name==='Awning'){
          for(let i=-3;i<=3;i++)box(i%2?cream:red,.372*i,1.87,0,.37,.12,1.76,.16);
          box(wood,-1, .6,0,.31,1.17,1.34);
        }
        if(name==='Arch'){box(wood,0,1.87,0,2.65,.227,.18);for(let i=-4;i<=4;i++)orb(i%2?green:0x73a548,.31*i,1.99,.019,.269,.231,.235);}
        break;
      case 'Tub':case 'Bowl':case 'Basket':case 'Pot':case 'Nest':{
        const r={Tub:.64,Bowl:.352,Basket:.398,Pot:.48,Nest:1.44}[name],y=name==='Nest'?.09:r*.72;
        tube(name==='Pot'?ink:name==='Bowl'?red:wood,0,y/2,0,r,y,r);
        hoop(name==='Pot'?0x858d99:0xe4ae5d,0,y,0,r,.087,PI/2);
        tube(name==='Tub'?0x7bcde2:name==='Nest'?0xebc87d:0x5b3e29,0,y,0,r*.94,.033,r*.94);
        if(name==='Basket')hoop(wood,0,y,0,r,.05);
        if(name==='Nest')for(let i=0;i<40;i++)box(i%2?0xce9e4c:0xfcd58d,sin(i)*r,.17,cos(i)*r,.72,.17,.165,.1,i,.22);
        break;}
      case 'Pole':case 'Chime':case 'Rod':
        tube(wood,0,1,0,.072,2,.072);box(wood,-.32,1.96,0,.767,.082,.08);
        if(name==='Chime'){roof(gold,-.56,1.625,0,.31,.55);orb(ink,-.56,1.37,0,.09,.09,.09);}
        if(name==='Rod')box(cream,-.706,1,0,.018,2,.019);
        if(name==='Pole')box(red,.427,1.63,0,.82,.478,.034);
        break;
      case 'Horn':lump(new G.CylinderGeometry(.387,.123,1.22,12),0xdc9454,0,.896,0,1,1,1,1);tube(wood,0,.4,0,.073,.8,.073);break;
      case 'Lily':
        for(let i=0;i<6;i++){
          orb(i%2?green:0x6aab64,.48*sin(i),.038,.48*cos(i),.42,.032,.384);
          orb(0xffb0bf,.131*sin(i),.161,.131*cos(i),.094,.126,.156,.49,i);
        }
        orb(gold,0,.246,0,.106,.089,.106);break;
      case 'Boat':
        orb(wood,0,.025,0,.894,.255,1.582);orb(0xe9b377,0,.174,0,.816,.152,1.445);orb(0x845032,0,.23,0,.697,.117,1.299);
        for(const s of sides){box(0xe9bc7a,0,.359,s*.651,1.54,.079,.246);box(cream,s*.889,.426,0,.084,.091,2,.098,s*.21);}
        break;
      case 'Watch':
        tube(gold,0,.056,0,.231,.094,.231);tube(cream,0,.11,0,.192,.027,.192);
        hoop(gold,0,.119,0,.195,.028,PI/2);hoop(gold,0,.063,-.278,.067,.018,PI/2);
        box(ink,0,.137,-.063,.021,.022,.144);box(ink,.045,.139,.019,.109,.024,.023,0,-.43);
        orb(red,0,.154,0,.025,.014,.025);break;
      case 'Wreath':
        hoop(green,0,.074,0,.226,.049,PI/2);
        for(let j=0;j<14;j++){
          const a=j*2*PI/14;
          orb(j%2?0x74b545:green,.236*sin(a),.084,.236*cos(a),.102,.066,.056,0,a+.47);
          if(j%2)orb(j%4===1?cream:gold,.237*sin(a),.137,.237*cos(a),.058,.046,.055);
        }
        break;
      case 'Button':
        tube(gold,0,.047,0,.211,.082,.211);hoop(cream,0,.093,0,.185,.026,PI/2);
        for(const s of sides)orb(ink,s*.066,.088,0,.032,.01,.033);break;
      case 'Shell':for(let i=-2;i<=2;i++)orb(i%2?0xffa691:cream,i*.081,.085,0,.078,.117,.194,0,i*.24);break;
      case 'Star':{
        const shape=new G.Shape();
        for(let j=0;j<10;j++){
          const r=j%2?.126:.26,a=j*PI/5;
          if(j===0)shape.moveTo(0,r);else shape.lineTo(r*sin(a),r*cos(a));
        }
        shape.closePath();
        lump(new G.ExtrudeGeometry(shape,{depth:.049,bevelThickness:.021,bevelSize:.019,bevelSegments:3}),
          gold,0,.081,0,1,1,1,-PI/2);
        break;}
      case 'Gem':lump(new G.OctahedronGeometry(1),0x56c7bd,0,.27,0,.24,.29,.24);break;
      case 'Umbrella':case 'UmbrellaRose':case 'UmbrellaSage':{
        // Eight sewn panels on a shallow dome. A scallop spans each pair of ribs.
        const colors=name.endsWith('Rose')?[0xbb5745,0xd77c54]:name.endsWith('Sage')?[0x337766,0x529884]:[0x346484,0x477fa0];
        for(let j=0;j<8;j++){
          const panel=new G.BufferGeometry(),points=[],idx=[];
          for(let row=0;row<8;row++)for(let i=0;i<=6;i++){
            const t=row/7,u=i/6,a=PI*(j+u)/4,arch=sin(u*PI);
            const r=.91*t*(1-.041*t*arch);
            const y=.314-.379*Math.pow(t,2.17)+.036*arch*t-.075*arch*t**7;
            points.push(r*sin(a),y,r*cos(a));
            const n=points.length/3-1;
            if(row&&i)idx.push(n-8,n-1,n,n-8,n,n-7);
          }
          panel.setAttribute('position',new G.Float32BufferAttribute(points,3));panel.setIndex(idx);panel.computeVertexNormals();
          lump(panel,colors[j%2],0,0,0,1,1,1);
          const trim=points.slice(-21),edge=[];
          for(let k=0;k<21;k+=3)edge.push(new G.Vector3(...trim.slice(k,k+3)));
          lump(new G.TubeGeometry(new G.CatmullRomCurve3(edge),7,.014,5,false),cream,0,0,0,1,1,1);
          orb(gold,edge[0].x,edge[0].y,edge[0].z,.028,.033,.028);
        }
        tube(wood,0,-.419,0,.028,1.42,.028);
        tube(ink,0,-1.143,0,.041,.31,.041);
        orb(gold,0,.344,0,.064,.085,.064);
        break;
      }
      case 'Reed':for(let i=-2;i<=2;i++){box(green,.107*i,.395,.13*cos(i),.049,.96,.056,0,0,-.077*i);orb(wood,.139*i,.913,.13*cos(i),.068,.157,.066);}break;
      default:return null;
    }
    const geo=new G.BufferGeometry();
    for(const [key,v] of [['position',vertices],['normal',normals],['color',colors]])geo.setAttribute(key,new G.Float32BufferAttribute(v,3));
    const obj=new G.Mesh(geo,paint);obj.castShadow=obj.receiveShadow=true;cache.set(name,obj);return obj.clone();
  }
  T.accessory=model;
  T.valleyView=function(scene,game,spawn,actors,sun,sky,burst){
    const {life:l,sites,goose:g}=game;
    function put(obj,p,h=0){obj.position.set(p.x,T.floor(p.x,p.z)+h,p.z);return obj;}
    const near=(p,d=20)=>T.dist(g,p)<d;
    const stations=Object.values(sites).filter(p=>p.shape).map(p=>[p,put(spawn(p.shape),p)]);
    const treats=l.treasures.map(p=>[p,spawn(p.shape)]);
    const pets=l.animals.map(a=>{
      const m=spawn(a.key);m.scale.setScalar(a.scale);
      return {a,m,feet:[0,1,2,3].map(k=>m.getObjectByName(a.key+'Foot'+k)),
        head:m.getObjectByName(a.key+'Head'),tail:m.getObjectByName(a.key+'Tail'),wings:['L','R'].map(k=>m.getObjectByName(a.key+(a.key==='Bird'?'Wing':'')+k))};
    });
    const chairs=[-1,1].map(s=>put(spawn('Plate'),{x:sites.plates.x+.55*s,z:sites.plates.z},.91));
    const locked=put(spawn('Rail'),sites.lock);
    const counter=put(spawn('Table'),game.items.roll.home);counter.scale.set(.57,1.64,.57);
    const treatsOnMat=T.feast.map((id,i)=>[id,put(spawn(game.items[id].model),
      {x:sites.picnic.x+(i%3-1)*.766,z:sites.picnic.z+(i<3?-.412:.412)},.128)]);
    const display=Array.from({length:6},()=>({}));
    for(let i=0;i<17;i++)put(spawn('Reed'),{x:-12.64+1.46*sin(i*.25+2),z:22+1.55*cos(i*.25+2)});
    const parasols=actors.map((_,i)=>spawn(['UmbrellaSage','Umbrella','UmbrellaRose'][i%3]));
    const footprints=Array.from({length:24},()=>{
      const m=new G.Mesh(new G.CircleGeometry(.106,5),new G.MeshBasicMaterial({transparent:true,depthWrite:false}));
      m.rotation.x=-PI/2;scene.add(m);return m;
    });
    const rain=new G.BufferGeometry(),coords=new Float32Array(180*6);
    rain.setAttribute('position',new G.BufferAttribute(coords,3));
    const drops=new G.LineSegments(rain,new G.LineBasicMaterial({color:0xbde8ff,transparent:true,opacity:.6,depthWrite:false}));
    drops.frustumCulled=false;scene.add(drops);
    const rainbow=new G.Group();scene.add(rainbow);
    [0xf88277,0xffb74f,0xffdc6f,0x9dc969,0x68cbd9,0x958be9].forEach((color,i)=>{
      const m=new G.Mesh(new G.RingGeometry(6+i*.16,6.165+i*.16,48,1,0,PI),
        new G.MeshBasicMaterial({color,transparent:true,opacity:.6,fog:false,side:G.DoubleSide,depthWrite:false}));
      rainbow.add(m);
    });
    const fireflies=new G.InstancedMesh(new G.IcosahedronGeometry(.036),new G.MeshBasicMaterial({color:0xffed8a}),44);
    const matrix=new G.Matrix4();scene.add(fireflies);fireflies.frustumCulled=false;
    const dusk=new G.Color(0xffa55e),moon=new G.Color(0x9bbaff),overcast=new G.Color(0xe5eeff);
    const nightColor=new G.Color(0x263658),dayColor=new G.Color(0xffe2aa),cloud=new G.Color(0x91aebe);
    return (t,dt)=>{
      const night=T.smooth(328,395,l.clock)*(1-T.smooth(465,480,l.clock));
      const amber=(1-T.smooth(35,107,l.clock))+T.smooth(245,331,l.clock);
      sun.intensity=(1.20-.95*night)*(1-.59*l.rain);sky.intensity=.52-.104*night+.17*l.rain;
      sky.color.setHex(0xc0d6fe).lerp(nightColor,night*.55);
      sun.color.setHex(0xffe2ae).lerp(dusk,amber).lerp(moon,night).lerp(overcast,l.rain*.72);
      scene.fog.color.copy(dayColor).lerp(nightColor,night).lerp(cloud,l.rain*.66);scene.background.copy(scene.fog.color);
      T.lampTime(night);
      drops.visible=l.rain>.01;
      if(drops.visible){
        drops.material.opacity=.49*l.rain;
        for(let i=0;i<180;i++){
          const x=g.x+sin(i*7.31)*8,y=T.floor(g.x,g.z)+((i*5.71-t*10)%11+11)%11,z=g.z+sin(i*.79)*8;
          coords.set([x,y,z,x-.056,y+.413,z],i*6);
        }rain.attributes.position.needsUpdate=true;
      }
      rainbow.visible=l.weather==='彩虹';rainbow.position.set(g.x+4,T.floor(g.x,g.z)-2,g.z-14);
      fireflies.visible=night>.34;
      if(fireflies.visible){
        for(let i=0;i<44;i++)fireflies.setMatrixAt(i,matrix.makeTranslation(g.x+sin(i*7.72+t*.18)*7,T.floor(g.x,g.z)+1.25+.78*cos(i+t),g.z+cos(i*1.31+t*.27)*7));
        fireflies.instanceMatrix.needsUpdate=true;
      }
      parasols.forEach((m,i)=>{
        const n=game.npcs[i];
        m.visible=l.rain>.34&&actors[i].obj.visible;
        if(!m.visible)return;
        const scale=n.key==='Kid'?.79:1;
        m.scale.setScalar(scale);
        const x=.243*scale,z=.161*scale;
        m.position.set(n.x+x*cos(n.yaw)+z*sin(n.yaw),
          actors[i].obj.position.y+scale*(2.67+.027*sin(n.stride*2)),n.z+z*cos(n.yaw)-x*sin(n.yaw));
        m.rotation.set(-.056,n.yaw,.184+.025*cos(n.stride),'YXZ');
      });
      footprints.forEach((m,i)=>{
        const p=l.prints[l.prints.length-1-i];m.visible=!!p;
        if(!p)return;
        put(m,p,.042);m.position.x+=(i%2?1:-1)*.105;m.material.color.setHex(p.white?0xfff9de:0x72503b);
        m.material.opacity=(p.white?.93:.52)*(1-(game.time-p.t)/6);
      });
      for(const [p,m] of stations){
        m.visible=near(p,25)&&!(p.id==='glint'&&l.foundWatch);
        if(!m.visible)continue;
        put(m,p,p.lift||0);
        if(p.id==='fold'&&game.map.fold.open)m.rotation.y=1.52;
        else m.rotation.y=p.yaw||0;
        if(p.id==='fold'&&game.map.fold.open)m.position.x-=1.04;
        if(p.id==='boat'){m.position.y=-.2+.048*sin(3*t);m.rotation.z=.045*sin(2*t);}
        if(p.id==='glint'){m.rotation.x=.86;m.position.y+=.184+.069*sin(t*4);}
        if(p.roll!==undefined)m.rotation.x=p.roll;
        if(p.id==='chime')m.rotation.z=l.active('returning')?.11*sin(9*t):0;
      }
      locked.visible=!game.map.lock.open&&near(sites.lock);
      counter.visible=l.high>0&&near(game.items.roll.home);
      for(const [p,m] of treats){
        m.visible=!l.memories.has(p.id)&&near(p,10);
        if(!m.visible)continue;
        const nearGoose=1-T.smooth(1.8,4.6,T.dist(g,p));
        const hover=.084+.038*sin(2.48*t+p.kind);
        put(m,p,.012+nearGoose*hover);
        m.rotation.y=p.kind*1.57+.29*nearGoose*sin(t*1.61);
        m.rotation.x=.31*nearGoose;
        m.scale.setScalar((.42+.58*nearGoose)*(p.shape==='Boat'?.199:p.shape==='Bell'?.57:.92));
        if(near(p,3)&&Math.random()<dt*.67)burst(p,'gold',2);
      }
      chairs.forEach((m,i)=>{
        const crash=l.active('crash')?Math.min(1,(5-l.effects.crash+game.time)*2):0;
        m.position.y=T.floor(sites.plates.x,sites.plates.z)+.91-.83*crash;
        m.position.z=sites.plates.z+crash*(i?1:-1)*1.2;m.rotation.x=crash*7.8;
      });
      for(const [id,m] of treatsOnMat)m.visible=l.food.has(id)&&near(sites.picnic);
      for(let i=0;i<display.length;i++){
        const d=display[i],id=l.slots[i];
        if(d.id!==id){
          if(d.m)scene.remove(d.m);d.id=id;d.m=null;
          if(id){
            const o=l.find(id);
            d.m=put(spawn(o.shape),{x:sites.nest.x+sin(i*PI/3)*.84,z:sites.nest.z+cos(i*PI/3)*.84},.23);
            d.m.scale.setScalar(o.shape==='Boat'?.22:.94);
          }
        }
        if(d.m)d.m.visible=near(sites.nest);
      }
      for(const {a,m,feet,tail,wings,head} of pets){
        m.visible=near(a,23);
        if(!m.visible)continue;
        const air=a.key==='Butterfly',floating=T.wet(a.x,a.z),flight=a.key==='Bird'&&l.active('plates');
        const beat=sin(a.stride),walking=a.speed>.12,phase=t+a.phase;
        const rabbit=a.key==='Rabbit',bird=a.key==='Bird',sheep=a.key==='Sheep';
        const hop=walking?(rabbit?.164:.054)*Math.abs(beat):0;
        const h=air?1+.36*sin(t*2+a.phase):flight?1.09+.18*sin(t*6):floating?-.153+.027*sin(3*phase):hop;
        put(m,a,h);m.rotation.y=a.yaw;
        const graze=sheep&&!walking?Math.max(0,sin(phase*1.37)):0;
        if(head){
          const peck=(bird||a.key==='Hen')&&!walking?Math.max(0,sin(phase*4))**5:0;
          head.rotation.x=.92*graze+.78*peck+.071*sin(3*phase)-.083*Number(walking);
          head.rotation.y=.32*sin(phase*2)*(walking?.26:1);
          if(sheep)head.position.y=.602-.246*graze;
        }
        feet.forEach((f,i)=>{
          if(!f)return;
          const sign=(rabbit?i<2:i===0||i===3)?1:-1;
          f.rotation.x=floating?.54+sign*.53*sin(6*t):walking?.54*beat*sign:0;
        });
        if(tail)tail.rotation.y=(a.key==='Dog'?.77:.32)*sin(phase*(walking?9:4));
        wings.forEach((w,i)=>{if(w)w.rotation.z=(i?1:-1)*(air||flight?sin(t*16):-.81+.077*sin(phase*3));});
      }
      for(const [k,id,col] of [['bubbles',game.items.soap.target||'tub','blue'],['pot','pot','flour'],['bake','oven','gold'],['wind','sail','call']])
        if(l.active(k)&&near(sites[id])&&Math.random()<dt*6)burst(sites[id],col,3);
    };
  };
})(globalThis.Trail);
