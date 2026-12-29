(function(T){
  'use strict';
  const G=THREE,{sin,cos,PI}=Math;
  // Combine an accessory's coloured primitives once, then share its geometry.
  const cache=new Map(),paint=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
  const wood=0x955739,cream=0xffe5ac,gold=0xffb932,red=0xeb5840,green=0x408a66,ink=0x354055,blue=0x428cac;
  function model(name){
    if(cache.has(name))return cache.get(name).clone();
    const vertices=[],normals=[],colors=[];let canopy=0;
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
      case 'Laundry':
        for(const d of sides){
          tube(wood,d*1.41,.86,0,.071,1.88,.071);
          tube(cream,d*1.41,1.81,0,.08,.05,.08);
        }
        tube(cream,0,1.51,0,.022,2.84,.022,0,0,PI/2);
        for(const x of [-1.25,-.29,.08,.74])box(wood,x,1.52,.063,.066,.194,.061,0,0,.1);
        break;
      case 'Sock':
        box(cream,0,.307,0,.229,.43,.078);
        box(blue,0,.456,0,.248,.079,.084);
        orb(cream,-.071,.111,0,.185,.106,.054);
        orb(blue,-.209,.116,0,.085,.093,.059);break;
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
      case 'Kite':box(gold,0,.4,.05,.038,.764,.034);box(cream,0,.43,.05,.75,.037,.03);break;
      case 'Mushroom':tube(cream,0,.128,0,.103,.23,.103);orb(red,0,.31,0,.264,.161,.264);for(let i=0;i<5;i++)orb(cream,.14*sin(1.26*i),.434,.14*cos(1.26*i),.043,.023,.044);break;
      case 'Boot':tube(wood,0,.231,0,.143,.375,.14);orb(wood,.101,.089,0,.265,.104,.157);tube(gold,0,.396,0,.152,.067,.152);break;
      case 'RollingPin':
        tube(wood,0,0,0,.045,1.12,.045,0,0,PI/2);
        tube(0xd79a58,0,0,0,.126,.718,.126,0,0,PI/2);
        for(const sign of sides){
          tube(0xf6c378,.33*sign,0,0,.129,.042,.129,0,0,PI/2);
          orb(wood,.548*sign,0,0,.06,.053,.053);
        }
        break;
      case 'Milk':
        tube(0xfff4db,0,.159,0,.153,.32,.153);tube(blue,0,.274,0,.16,.054,.16);
        tube(red,0,.359,0,.13,.08,.13);break;
      case 'Float':
        hoop(cream,0,.144,0,.31,.115,PI/2);
        for(let j=0;j<4;j++)lump(new G.TorusGeometry(.31,.119,9,8,.56),red,0,.144,0,1,1,1,PI/2,j*PI/2);
        break;
      case 'Ball':orb(cream,0,.306,0,.31,.31,.31);tube(red,0,.3,0,.314,.13,.314);for(const s of sides)orb(blue,0,.3+.265*s,0,.16,.05,.155);break;
      case 'Arch':
        for(const s of sides)box(wood,s*1.13,.95,0,.13,1.9,.13);
        box(wood,0,1.87,0,2.65,.227,.18);
        for(let i=-4;i<=4;i++)orb(i%2?green:0x73a548,.31*i,1.99,.019,.269,.231,.235);
        break;
      case 'Tub':case 'Bowl':case 'Basket':case 'Pot':{
        const r={Tub:.64,Bowl:.352,Basket:.398,Pot:.48}[name],y=r*.72;
        tube(name==='Pot'?ink:name==='Bowl'?red:wood,0,y/2,0,r,y,r);
        hoop(name==='Pot'?0x858d99:0xe4ae5d,0,y,0,r,.087,PI/2);
        tube(name==='Tub'?0x7bcde2:0x5b3e29,0,y,0,r*.94,.033,r*.94);
        if(name==='Basket')hoop(wood,0,y,0,r,.05);
        break;}
      case 'Pole':case 'Chime':
        tube(wood,0,1,0,.072,2,.072);box(wood,-.32,1.96,0,.767,.082,.08);
        if(name==='Chime'){roof(gold,-.56,1.625,0,.31,.55);orb(ink,-.56,1.37,0,.09,.09,.09);}
        break;
      case 'Horn':lump(new G.CylinderGeometry(.387,.123,1.22,12),0xdc9454,0,.896,0,1,1,1,1);tube(wood,0,.4,0,.073,.8,.073);break;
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
        canopy=vertices.length/3;
        tube(wood,0,-.419,0,.028,1.42,.028);
        tube(ink,0,-1.143,0,.041,.31,.041);
        orb(gold,0,.344,0,.064,.085,.064);
        break;
      }
      default:return null;
    }
    const geo=new G.BufferGeometry();
    for(const [key,v] of [['position',vertices],['normal',normals],['color',colors]])geo.setAttribute(key,new G.Float32BufferAttribute(v,3));
    if(canopy){
      const uv=new Float32Array(vertices.length/3*2);
      for(let i=0;i<canopy;i++){uv[2*i]=vertices[3*i];uv[2*i+1]=vertices[3*i+2];}
      geo.setAttribute('uv',new G.BufferAttribute(uv,2));
      geo.setAttribute('finish',new G.BufferAttribute(new Float32Array(vertices.length/3).fill(3.0625,0,canopy),1));
    }
    const obj=new G.Mesh(geo,canopy?T.parasolPaint():paint);obj.castShadow=obj.receiveShadow=true;cache.set(name,obj);return obj.clone();
  }
  T.accessory=model;
  let gradient;
  T.hearthGradient=function(){
    if(gradient)return gradient;
    const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d'),fade=ctx.createRadialGradient(32,32,1,32,32,32);
    fade.addColorStop(0,'#fff');fade.addColorStop(.5,'#ffffff66');fade.addColorStop(1,'#ffffff00');
    ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
    return gradient=new G.CanvasTexture(c);
  };
  function bakery(scene,game,spawn,put,near,props){
    const {life:l,sites:{plates,oven,awning},goose:g,items}=game;
    const dishes=[-1,1].map(s=>put(spawn('Plate'),{x:plates.x+.54*s,z:plates.z},.902));
    const furniture=Object.entries(T.foodStands).map(([id,[mesh]])=>put(spawn(mesh),items[id].home));
    const shelf=put(spawn('TopShelf'),items.roll.home,.836);
    const roof=put(new G.Group(),awning);scene.add(roof);
    game.weave.panel(roof,0,1.989,0,2.45,1.84,0xbe3827,'awning');
    const fire=put(spawn('HearthFire'),{x:oven.x,z:oven.z+.707},.835);
    const tray=put(spawn('BakingTray'),oven,.824);
    // A small additive halo lights only the mouth of the oven. No per-frame shadow lights.
    const map=T.hearthGradient();
    const glow=new G.Sprite(new G.SpriteMaterial({map,color:0xff7a15,blending:G.AdditiveBlending,depthWrite:false}));
    scene.add(glow);glow.position.copy(fire.position);glow.position.y+=.123;glow.position.z+=.114;
    const wisps=Array.from({length:6},()=>{
      const w=new G.Sprite(new G.SpriteMaterial({map,color:0xfff1d7,depthWrite:false}));
      scene.add(w);return w;
    });
    return (t,dt)=>{
      const visible=near(plates,26);
      for(const m of furniture)m.visible=visible;
      shelf.visible=visible&&l.high>0&&items.roll.state==='home';
      roof.visible=near(awning,25);
      const crash=l.active('crash')?5-l.effects.crash+game.time:0;
      dishes.forEach((m,i)=>{
        m.visible=visible;
        if(!visible)return;
        const s=i?1:-1,age=Math.max(0,crash-i*.083);
        // Clear the rim before descending, bounce once and rock to a stop.
        const u=Math.min(1,age/.74),returning=T.smooth(4.18,4.89,age);
        const bounce=T.smooth(.74,.99,age);
        const p=u-returning;
        const roll=2*PI*p+s*.34*sin(PI*bounce);
        const support=(game.frolic.spill||game.frolic.fabric.runner()) ? .895 : .935;
        const y=support*(1-p)+2.36*p*(1-p)+.135*sin(PI*bounce)+.013;
        const x=plates.x+s*(.54+.68*p),z=plates.z+s*(1.03*p+.13*bounce*(1-returning));
        put(m,{x,z},y);
        m.rotation.set(roll,s*.47*p,s*.49*sin(PI*p));
      });
      const hot=l.active('bake'),batch=l.batch;
      fire.visible=glow.visible=near(oven,24)&&!game.trip.road.hearths[0].doused;
      tray.visible=near(oven,24)&&batch?.target==='oven';
      const wave=sin(t*14)+.67*sin(t*21.7);
      fire.scale.set(1+.04*wave,(hot?1.43:.89)+.131*wave,1);
      glow.scale.set(hot?1.84:1.26,hot?1.42:1.07,1);
      glow.material.opacity=(hot?.88:.59)+.07*wave;
      if(tray.visible){
        const age=7-l.effects.bake+game.time;
        const pull=T.smooth(0,.48,age)-T.smooth(1.56,2.09,age);
        tray.position.z=batch.z-.61*pull;
        const food=props[batch.id];
        food.position.z=tray.position.z;
        food.visible=food.visible&&pull<.89;
      }
      wisps.forEach((w,i)=>{
        const steam=i<3;
        w.visible=steam?fire.visible&&hot&&l.served:near(oven,48)&&!game.trip.road.hearths[0].doused;
        if(!w.visible)return;
        const a=(t*(steam?.84:.46)+i/3)%1;
        const origin=steam?tray.position:fire.position;
        w.position.set(origin.x+(steam?(i-1)*.161:.50)+.073*sin(8*a+i)+.31*a*a,
          origin.y+(steam?.24:1.48)+a*(steam?.76:hot?5.2:3.64),origin.z+(steam?0:-.741));
        w.scale.setScalar((.133+.45*a)*(steam?.78:hot?2.28:1.72));
        w.material.opacity=sin(PI*a)*(steam?.48:hot?.39:.19);
      });
    };
  }
  function footprint(){
    const outline=new G.Shape();
    outline.moveTo(0,.11);
    outline.bezierCurveTo(-.057,.096,-.061,.022,-.143,-.103);
    outline.quadraticCurveTo(-.054,-.049,0,-.171);
    outline.quadraticCurveTo(.054,-.049,.143,-.103);
    outline.bezierCurveTo(.061,.022,.057,.096,0,.11);
    return new G.ShapeGeometry(outline,7);
  }
  // A foreground veil in clip space keeps the corners covered even on
  // ultrawide displays. Camera displacement gives each depth a different
  // parallax. The second layer lives on the ground and respects occlusion.
  T.atmosphere=function(scene,game){
    const {goose:g,life:l}=game;
    const seed=T.wild.random(225,94,926);
    // A stable position per seed. Changing the visible count during takeoff
    // or a shower must never rescale the positions of surviving particles.
    const seeds=Array.from({length:1120},()=>[seed(),seed(),seed()]);
    const coords=new Float32Array(seeds.length*6),rain=new G.BufferGeometry();
    rain.setAttribute('position',new G.BufferAttribute(coords,3));
    const streak=new G.ShaderMaterial({
      uniforms:{weight:{value:0}},transparent:true,depthTest:false,depthWrite:false,
      vertexShader:`varying float alpha;
        void main(){alpha=position.z;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform float weight;varying float alpha;
        void main(){gl_FragColor=vec4(.78,.9,1.,alpha*weight);}`
    });
    const drops=new G.LineSegments(rain,streak);
    drops.renderOrder=21;drops.frustumCulled=false;scene.add(drops);
    // Far flakes are in the same clip space as rain. The second, near
    // layer below still passes behind trunks. Zoom and altitude cannot
    // expose the edge of the snow volume.
    const flakes=new G.BufferGeometry(),snowXY=new Float32Array(860*3);
    flakes.setAttribute('position',new G.BufferAttribute(snowXY,3));flakes.setDrawRange(0,0);
    const flurry=new G.Points(flakes,new G.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,
      uniforms:{weight:{value:0},pixel:{value:1}},
      vertexShader:`uniform float pixel;varying float glow;
        void main(){glow=position.z;gl_PointSize=(1.48+3.27*glow)*pixel;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform float weight;varying float glow;
        void main(){float fade=1.-smoothstep(.16,.49,length(gl_PointCoord-.5));
          gl_FragColor=vec4(.98,.996,1.,weight*fade*(.46+.49*glow));}`
    }));
    flurry.name='Sky snow';drops.name='Sky rain';
    flurry.renderOrder=22;flurry.frustumCulled=false;scene.add(flurry);
    const specks=new G.BufferGeometry(),dots=new Float32Array(184*3);
    specks.setAttribute('position',new G.BufferAttribute(dots,3));
    const insects=new G.Points(specks,new G.ShaderMaterial({
      uniforms:{light:{value:0},pixel:{value:1}},transparent:true,depthWrite:false,depthTest:false,
      vertexShader:`uniform float pixel;varying float glow;
        void main(){glow=position.z;gl_PointSize=(6.+8.*glow)*pixel;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`uniform float light;varying float glow;
        void main(){float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(1.,.964,.56,light*glow*(.86*(1.-smoothstep(.036,.122,r))+.14*(1.-smoothstep(.04,.49,r))));}`
    }));
    insects.renderOrder=20;insects.frustumCulled=false;scene.add(insects);
    const swarm=new G.InstancedMesh(new G.IcosahedronGeometry(.04),new G.MeshBasicMaterial({color:0xffed8a}),720);
    const pose=new G.Matrix4();
    scene.add(swarm);swarm.frustumCulled=false;
    const rainbow=new G.Group();rainbow.name='After rain';rainbow.visible=false;scene.add(rainbow);
    [0x958be9,0x68cbd9,0x9dc969,0xffdc6f,0xffb74f,0xf88277].forEach((color,i)=>{
      rainbow.add(new G.Mesh(new G.RingGeometry(10+i*.211,10.214+i*.211,88,1,0,PI),
        new G.MeshBasicMaterial({color,transparent:true,side:G.DoubleSide,depthWrite:false})));
    });
    const wrap=v=>v-Math.floor(v);
    let born=0;
    // Stable strata per row and column keep the sides of the frame
    // populated even in portrait, at maximum zoom or during a speed boost.
    const flight=()=>game.trip.flight?1.16:1;

    return (t,night,snow,width,height,ratio)=>{
      const aspect=width/height,area=T.clamp(width*height/830000,.67,3.6);
      const frost=Number(snow),wet=Math.min(1,(game.street?.rain??l.rain)+game.nature.storm*.27)*(1-.89*frost);
      const amount=flight(),drift=.004*g.x/aspect;
      drops.visible=wet>.01;
      if(drops.visible){
        const n=Math.min(seeds.length,Math.floor((354+280*game.nature.storm)*area*amount*game.quality.density));
        rain.setDrawRange(0,n*2);streak.uniforms.weight.value=wet;
        for(let i=0;i<n;i++){
          const [u,v,k]=seeds[i],d=.61+.91*k,j=i*6;
          const x=wrap(u+t*.043/aspect-drift)*2.06-1.03;
          const y=wrap(v-t*.91*d+.003*g.z)*2.17-1.11;
          coords[j]=x;coords[j+1]=y;coords[j+2]=.59*d;
          coords[j+3]=x-.009*d/aspect;coords[j+4]=y+.061*d;coords[j+5]=.044;
        }
        rain.attributes.position.needsUpdate=true;
      }
      flurry.visible=frost>.01;
      if(flurry.visible){
        const n=Math.min(860,Math.floor((94+219*l.rain)*area*amount*game.quality.density));
        flakes.setDrawRange(0,n);
        flurry.material.uniforms.weight.value=frost*(.63+.34*l.rain);
        flurry.material.uniforms.pixel.value=ratio;
        for(let i=0;i<n;i++){
          const [u,v,k]=seeds[i],d=.54+.79*k;
          snowXY[3*i]=2.04*wrap(u+(.018*t+.028*sin(t*1.13+i))*d/aspect-drift)-1.02;
          snowXY[3*i+1]=2.04*wrap(v-.147*d*t+.001*g.z)-1.02;
          snowXY[3*i+2]=k;
        }
        flakes.attributes.position.needsUpdate=true;
      }
      if(l.weather==='彩虹'&&!rainbow.visible){
        const x=g.x+3,z=g.z-21;
        rainbow.position.set(x,game.map.floor(x,z)-.72,z);
        born=t;
      }
      rainbow.visible=l.weather==='彩虹';
      if(rainbow.visible){
        const d=T.dist(g,rainbow.position);
        const strength=.43*T.smooth(0,1.8,t-born)*T.smooth(7,16,d)*(1-T.smooth(32,54,d));
        for(const m of rainbow.children)m.material.opacity=strength;
      }
      swarm.visible=insects.visible=night>.12;
      if(!swarm.visible)return;
      const weight=T.smooth(.12,.78,night),m=Math.floor(46*area);
      insects.material.uniforms.light.value=.77*weight;
      insects.material.uniforms.pixel.value=ratio;
      specks.setDrawRange(0,m);
      for(let i=0;i<m;i++){
        const [u,v,k]=seeds[740+i],d=1+k;
        dots[3*i]=2*wrap(u+(.033*sin(t*.53+i)-.016*g.x)*d/aspect)-1;
        dots[3*i+1]=2*wrap(v+.037*cos(t*.68+i*4.11)+.009*d*g.z)-1;
        dots[3*i+2]=.52+.42*sin(i*2.7+t*(.98+k));
      }
      specks.attributes.position.needsUpdate=true;
      const radius=game.trip.flight?65:34;
      for(let i=0;i<720;i++){
        const [u,v,k]=seeds[i];
        const x=g.x+2*radius*(wrap(u-g.x/(2*radius))-.5)+.61*sin(i+t*.63);
        const z=g.z+2*radius*(wrap(v-g.z/(2*radius))-.5)+.68*cos(i+t*.51);
        const r=(.72+.45*sin(i*3.73+t*(1.2+k)))*weight*(1-T.smooth(radius*.78,radius,Math.max(Math.abs(x-g.x),Math.abs(z-g.z))));
        pose.makeScale(r,r,r).setPosition(x,game.map.floor(x,z)+.39+1.66*k+.32*cos(i+t),z);
        swarm.setMatrixAt(i,pose);
      }
      swarm.instanceMatrix.needsUpdate=true;
    };
  };
  T.valleyView=function(scene,game,spawn,actors,sun,sky,burst,props){
    const {life:l,sites,goose:g}=game;
    function put(obj,p,h=0){obj.position.set(p.x,game.map.floor(p.x,p.z)+h,p.z);return obj;}
    const near=(p,d=20)=>T.dist(g,p)<d;
    const stations=Object.values(sites).filter(p=>p.shape).map(p=>{
      if(p.shape!=='Picnic'){
        const m=put(spawn(p.shape),p);
        if(p.id==='pole')m.userData.flag=game.weave.panel(m,.42,1.66,0,.84,.51,0xdd4234);
        if(p.id==='plates')m.traverse(part=>{
          // Only the café has a removable cloth. Leave the shared gingham
          // geometry intact on the post table and dairy table.
          const geo=part.geometry,finish=geo?.attributes.finish;
          if(!finish||!geo.index||!finish.array.includes(3.25))return;
          const keep=geo.index.array.filter(i=>finish.getX(i)!==3.25);
          part.geometry=geo.clone().setIndex(new G.BufferAttribute(keep,1));
        });
        return [p,m];
      }
      const mat=put(new G.Group(),p);scene.add(mat);
      game.weave.panel(mat,0,.012,0,2.58,1.86,0xd94b3a,'mat');
      return [p,mat];
    });
    const racks=T.racks.map(([model,x,z])=>put(spawn(model),{x,z}));
    const treats=l.treasures.map(p=>[p,spawn(p.shape)]);
    // Fish are drawn below the highlights in the water material.
    const pets=l.animals.filter(a=>a.key!=='Minnow').map(a=>{
      const m=a.species?T.liveAnimal(a.species):spawn(a.key);
      if(a.species)scene.add(m);
      m.userData.bystander=true;
      if(a.key==='Duck')T.duckCoat(m,a.coat);
      m.scale.multiplyScalar(a.scale);
      return {a,m,feet:[0,1,2,3].map(k=>m.getObjectByName(a.key+'Foot'+k)),
        head:m.getObjectByName(a.key+'Head'),tail:m.getObjectByName(a.key+'Tail')};
    });
    const animateBakery=bakery(scene,game,spawn,put,near,props);
    const locked=put(spawn('Rail'),sites.lock);
    const treatsOnMat=T.feast.filter(id=>id!=='cloth').map((id,i)=>[id,put(spawn(game.items[id].model),
      {x:sites.picnic.x+(i%3-1)*.766,z:sites.picnic.z+(i<3?-.412:.412)},.128)]);
    const display=Array.from({length:6},()=>({}));
    // A living wreath outside the six player-owned slots. Derive it from
    // the existing album on each visit, including pre-upgrade saves.
    const trip=game.trip;
    const honours=[
      ()=>game.done.size===T.jobs.length,()=>l.stamps.size===T.secrets.length,
      ()=>trip.explore.samples.size===48,()=>trip.explore.badges.size===16,
      ()=>trip.fauna.seen.size===T.wildlife.list.length,()=>trip.explore.seen.size===8,
      ()=>trip.towns.all.every(q=>q.stage===2),()=>T.wild.summits.every(q=>trip.lit.has(q.id)),
      ()=>game.cave.sites.every(p=>game.cave.done(p.i)),()=>Object.keys(game.feedback.fish).length===4,
      ()=>l.memories.size===l.treasures.length+T.caveRelics.length,()=>T.wild.riddles.every(q=>trip.lit.has(q.id))
    ];
    const buds=honours.map((test,i)=>{
      const a=2*PI*i/honours.length;
      const stem=new G.Group();
      put(stem,{x:sites.nest.x+sin(a)*1.37,z:sites.nest.z+cos(a)*1.28});scene.add(stem);
      const hue=[0xf5ac31,0xf48d73,0x87b2e4,0xf3d277,0xc382c4,0x88c997][i%6];
      const oval=(c,x,y,z,w,h,d)=>{
        const o=new G.Mesh(new G.SphereGeometry(1,8,5),new G.MeshLambertMaterial({color:new G.Color(c).convertSRGBToLinear()}));
        o.position.set(x,y,z);o.scale.set(w,h,d);stem.add(o);return o;
      };
      oval(green,0,.166,0,.027,.207,.028);
      for(const u of [-1,1])oval(green,.078*u,.121,0,.061,.147,.049).rotation.z=-u*.79;
      for(let j=0;j<5;j++){
        const b=j*PI*.4;
        oval(hue,.105*cos(b),.38,.105*sin(b),.082,.064,.092);
      }
      oval(cream,0,.416,0,.073,.071,.073);
      T.bakeScenery(stem);stem.visible=false;
      return {stem,test,i};
    });
    // Leave a walkable gap at the west of the nest and at the pier landing.
    const rushes=[
      [-12.61,20.57,1.14],[-12,20.51,.9],[-11.46,20.56,.68],[-13.39,21.23,.87],
      [-13.18,23.06,.98],[-12.65,23.51,.72],[-11.93,23.54,.63],
      [-10.39,19.44,.68],[-9.81,19.12,.84],[-7.84,18.17,.54],
      [1.73,18.99,.73],[2.24,19.31,1.02],[2.67,19.5,.57],
      [4.44,22.91,.65],[4.64,23.82,.89],[4.28,24.09,.71],
      [-.57,26.45,.66],[-1.23,26.77,.86],[-8.4,26.27,.66],[-8.91,26.12,1.04]
    ].map(([x,z,k],i)=>{
      const m=spawn('Rush');
      m.position.set(x,Math.max(T.land(x,z)-.032,-.339),z);
      m.rotation.y=i*2.38;m.scale.setScalar(k);return m;
    });
    const parasols=actors.map((_,i)=>spawn(['UmbrellaSage','Umbrella','UmbrellaRose'][i%3]));
    for(const m of parasols)m.userData.bystander=true;
    const web=footprint();
    const footprints=Array.from({length:24},()=>{
      const m=new G.Mesh(web,new G.MeshBasicMaterial({transparent:true,depthWrite:false}));
      m.rotation.x=-PI/2;scene.add(m);return m;
    });
    // Hoof pairs and small pads fade as wet soil dries. This trail is
    // visual only, separate from the goose prints that residents investigate.
    const paw=new G.InstancedMesh(new G.CircleGeometry(1,6),
      new G.MeshBasicMaterial({color:0x492816,transparent:true,depthWrite:false,opacity:.34}),96);
    paw.frustumCulled=false;paw.count=0;scene.add(paw);
    const print=new G.Object3D(),traces=[],last=new WeakMap();
    const animals=[game.nature.fox,...l.animals.filter(a=>['Dog','Sheep','Cat'].includes(a.key))];
    function pawprints(){
      const now=game.time;
      if(l.damp>.22)for(const a of animals){
        if(!near(a,14)||a.speed<.28||a.caught||a.hiddenUntil>now)continue;
        const old=last.get(a);
        if(old&&T.dist(a,old)<.52)continue;
        const hoof=a.key==='Sheep',side=old?-old.side:1;
        const p={x:a.x,z:a.z,side,yaw:a.yaw,t:now,hoof};
        last.set(a,p);
        if(game.map.wet(a.x,a.z)||T.bridge(a.x,a.z))continue;
        p.y=game.map.floor(a.x,a.z)+.036;traces.push(p);
      }
      while(traces.length&&(now-traces[0].t>5||traces.length>24))traces.shift();
      paw.count=0;
      for(const p of traces){
        const c=cos(p.yaw),s=sin(p.yaw),k=1-T.smooth(1.9,5,now-p.t);
        print.rotation.set(-PI/2,p.yaw,0,'YXZ');
        for(let j=0;j<(p.hoof?2:4);j++){
          const x=.13*p.side+(p.hoof?.041*(j*2-1):j?(j-2)*.053:0),z=p.hoof?0:j?.064:0;
          const u=p.x+x*c+z*s,v=p.z+z*c-x*s;
          print.position.set(u,p.y,v);
          const r=p.hoof?.032:j?.026:.051;
          print.scale.set(k*r,k*(p.hoof?.079:r),1);print.updateMatrix();
          paw.setMatrixAt(paw.count++,print.matrix);
        }
      }
      paw.visible=!!paw.count;if(paw.visible)paw.instanceMatrix.needsUpdate=true;
    }
    const weather=T.atmosphere(scene,game);
    const dust=new G.InstancedMesh(new G.IcosahedronGeometry(.055),new G.MeshBasicMaterial({
      transparent:true,depthWrite:false,color:0xffffff
    }),126);
    dust.frustumCulled=false;scene.add(dust);
    const matrix=new G.Matrix4(),tmpScale=new G.Vector3();
    const dusk=new G.Color(0xffa55e),moon=new G.Color(0x9bbaff),overcast=new G.Color(0xe5eeff);
    const nightColor=new G.Color(0x263658),dayColor=new G.Color(0xffe2aa),cloud=new G.Color(0x91aebe);
    return (t,dt,width,height,ratio)=>{
      const night=T.smooth(328,395,l.clock)*(1-T.smooth(465,480,l.clock));
      const amber=(1-T.smooth(35,107,l.clock))+T.smooth(245,331,l.clock);
      const squall=game.street?.rain??l.rain;
      const shade=.5+.5*sin(g.x*.139+g.z*.089-t*.17);
      sun.intensity=(1.18-.93*night)*(1-.56*squall-.165*game.nature.storm)*(1-.084*shade);
      sky.intensity=.546-.126*night+.184*squall+.038*shade;
      sky.groundColor.setHex(0xffdbb3).lerp(nightColor,.75*night).lerp(cloud,.31*squall);
      sky.color.setHex(0xc7deff).lerp(nightColor,night*.61);
      sun.color.setHex(0xffe2ae).lerp(dusk,amber).lerp(moon,night).lerp(overcast,l.rain*.72);
      scene.fog.color.copy(dayColor).lerp(nightColor,night).lerp(cloud,l.rain*.66);scene.background.copy(scene.fog.color);
      if(game.frolic.drowsy){
        const dawn=game.frolic.drowsy;
        sun.intensity*=1-.3*dawn;sun.color.lerp(dusk,.38*dawn);
      }
      T.lampTime(night);
      const altitude=T.smooth(178,318,Math.hypot(g.x,g.z));
      const highland=T.wild.climate(g.x,g.z,6)*altitude;
      const maple=T.wild.climate(g.x,g.z,1)*altitude;
      const groundY=game.map.floor(g.x,g.z);
      dust.visible=(highland>.01||maple>.01)&&!game.trip.flight;
      if(dust.visible){
        dust.material.opacity=maple?.74*maple:highland*(.46+.46*l.rain);
        dust.material.color.setHex(maple?0xf58728:0xfffbef);
        dust.count=maple?32:Math.floor(49+77*l.rain);
        for(let i=0;i<dust.count;i++){
          const wrap=x=>x-32*Math.floor(x/32+.5);
          const x=wrap(i*9.992-g.x+1.26*sin(.87*t+i));
          const z=wrap(i*17.714-g.z+.706*cos(.62*t+i));
          const y=((i*7.49-t*(maple?1.29:1.93))%12+12)%12;
          matrix.makeRotationX(i+t*1.89);
          if(maple)matrix.scale(tmpScale.set(1.83,.26,1.07));
          matrix.setPosition(g.x+x,groundY+y,g.z+z);
          dust.setMatrixAt(i,matrix);
        }
        dust.instanceMatrix.needsUpdate=true;
      }
      weather(t,night,highland,width,height,ratio);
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
      pawprints();
      footprints.forEach((m,i)=>{
        const p=l.prints[l.prints.length-1-i];m.visible=!!p;
        if(!p)return;
        put(m,p,.041);
        const offset=.119*p.side;
        m.position.x+=offset*cos(p.yaw);m.position.z-=offset*sin(p.yaw);
        m.rotation.set(-PI/2,p.yaw+offset*1.6,0,'YXZ');
        m.material.color.setHex(p.white?0xfff9de:p.mud?0x66371e:0x492a1a);
        m.material.opacity=(p.white?.97:p.mud?.88:.52)*(p.strength??1)*(1-T.smooth(2,6,game.time-p.t));
      });
      for(const [p,m] of stations){
        m.visible=near(p,25)&&!(p.id==='glint'&&l.foundWatch);
        if(p.id==='pole')m.userData.flag.visible=!['sheet','cloth','ribbon','sock'].some(id=>game.items[id].target==='pole');
        if(p.id==='picnic')m.children[0].scale.setScalar(l.food.has('cloth')?1:.78);
        if(!m.visible)continue;
        put(m,p,p.lift||0);
        if(p.id==='fold'&&game.map.fold.open)m.rotation.y=1.52;
        else m.rotation.y=p.yaw||0;
        if(p.id==='fold'&&game.map.fold.open)m.position.x-=1.04;
        if(p.id==='boat'){
          m.position.y=-.27+T.boatBob(t);
          m.rotation.z=.028*sin(2*t)+.015*sin(t*3.1);
          m.rotation.x=.02*sin(t*1.62);
        }
        if(p.id==='lily'){m.position.y=-.272+.009*sin(t*2.2);m.rotation.x=.021*sin(t*1.7);}
        if(p.id==='rod')m.position.y=-.173;
        if(p.id==='glint'){m.rotation.x=.86;m.position.y+=.184+.069*sin(t*4);}
        if(p.roll!==undefined)m.rotation.x=p.roll;
        if(p.id==='chime')m.rotation.z=l.active('returning')?.11*sin(9*t):0;
      }
      locked.visible=!game.map.lock.open&&near(sites.lock);
      for(const m of rushes){
        m.visible=near(m.position,21);
        if(m.visible)m.rotation.z=.023+.053*sin(1.78*t+m.position.x*.707+m.position.z);
      }
      animateBakery(t,dt);
      for(const m of racks)m.visible=near(m.position,25);
      for(const [p,m] of treats){
        const distance=T.dist(g,p);
        m.visible=!l.memories.has(p.id)&&distance<3.8&&!game.trip.flight;
        if(!m.visible)continue;
        const reveal=1-T.smooth(1.32,3.8,distance);
        put(m,p,.008);
        m.rotation.y=p.kind*1.57;
        m.scale.setScalar(reveal*(p.shape==='Boat'?.142:p.shape==='Bell'?.45:.69));
      }
      for(const [id,m] of treatsOnMat)m.visible=l.food.has(id)&&near(sites.picnic);
      const home=near(sites.nest,22);
      for(const {stem,test,i} of buds){
        stem.visible=home&&test();
        if(stem.visible)stem.rotation.z=.14*sin(t*2.21+i*.82);
      }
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
      for(const {a,m,feet,tail,head} of pets){
        m.visible=near(a,23);
        if(!m.visible)continue;
        if(a.key==='Duck'){
          const p=T.duckPose(a,t);
          put(m,a,p.lift);m.rotation.set(p.pitch,a.yaw,p.roll,'YXZ');
          head.rotation.set(p.nod-p.pitch,p.pan,-p.roll*.72);
          feet[0].rotation.x=.54+p.kick;feet[1].rotation.x=.54-p.kick;
          tail.rotation.y=.13*p.kick;
          continue;
        }
        const air=a.key==='Butterfly',floating=game.map.wet(a.x,a.z),flight=a.altitude>0;
        const beat=sin(a.stride),walking=a.speed>.12,phase=t+a.phase;
        const rabbit=a.key==='Rabbit',sheep=a.key==='Sheep';
        const hop=walking?(rabbit?.164:.054)*Math.abs(beat):0;
        const h=air?.42+(1-(a.fold||0))*(.58+.36*sin(t*2+a.phase)):flight?a.altitude*(1+.088*sin(phase*6)):floating?-.153+.027*sin(3*phase):hop;
        put(m,a,h);m.rotation.y=a.yaw;
        if(a.species){
          const lift=air?1-(a.fold||0):T.smooth(0,.37,h);
          T.animalPose(m,phase,lift,walking||flight?0:Math.max(0,sin(phase*4))**5);
          continue;
        }
        const graze=sheep&&!walking?Math.max(0,sin(phase*1.37)):0;
        if(head){
          const peck=a.key==='Hen'&&!walking?Math.max(0,sin(phase*4))**5:0;
          head.rotation.x=(a.resting?.37:a.intent==='beg'?-.39:0)+.92*graze+.78*peck+.071*sin(3*phase)-.083*Number(walking);
          head.rotation.y=.32*sin(phase*2)*(walking?.26:1);
          if(sheep)head.position.y=.602-.246*graze;
        }
        feet.forEach((f,i)=>{
          if(!f)return;
          const sign=(rabbit?i<2:i===0||i===3)?1:-1;
          f.rotation.x=floating?.54+sign*.53*sin(6*t):walking?.54*beat*sign:0;
        });
        if(tail)tail.rotation.y=(a.resting?.09:a.intent==='drive'?1:a.key==='Dog'?.77:.32)*sin(phase*(walking?9:4));
      }
      for(const [k,id,col] of [['bubbles',game.items.soap.target||'tub','blue'],['pot','pot','flour'],['wind','sail','call']])
        if(l.active(k)&&near(sites[id])&&Math.random()<dt*6)burst(sites[id],col,3);
    };
  };
})(globalThis.Trail);
