// The town keeps its authored quarter-metre mesh. Outside it the same
// shader continues over a moving window of survey tiles, in world metres.
(function(T,G){
  'use strict';
  const W=T.wild,{PI,sin,cos,hypot,abs,min,max}=Math;
  const color=c=>new G.Color(c).convertSRGBToLinear();
  const wood=0x985533,dark=0x633c30,cream=0xffedb9,gold=0xffb539,red=0xed5d38,green=0x528443,teal=0x276661;
  function landTiles(scene,mobile,surface){
    const chunks=new Map(),tide={value:0};
    const plane=new G.PlaneGeometry(32,32).rotateX(-PI/2);
    const lake=new G.MeshLambertMaterial();
    lake.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{pondTime:tide,brush:{value:T.pigment()}});
      s.vertexShader='varying vec2 pond;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n pond=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader='varying vec2 pond;uniform float pondTime;uniform sampler2D brush;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        vec2 uv=pond*vec2(.091,.19);
        vec3 wave=texture2D(brush,uv+vec2(.024,.031)*pondTime).rgb;
        vec3 ripple=texture2D(brush,uv*vec2(2.5,4.)+.17*wave.rg-vec2(.028,.018)*pondTime).rgb;
        float glint=smoothstep(.684,.769,ripple.g+.28*wave.b-.12);
        diffuseColor.rgb=mix(vec3(.018,.216,.302),vec3(.094,.572,.527),wave.r);
        diffuseColor.rgb+=vec3(.8,.87,.69)*glint+.33*(ripple.r-.48);
      `);
    };
    const herbs=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    const leaves=[T.sprig(0),T.sprig(1)];
    herbs.onBeforeCompile=s=>{
      s.uniforms.now=tide;s.uniforms.foot={value:visitor};
      s.vertexShader='uniform float now;uniform vec2 foot;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 q=instanceMatrix[3].xz;
        vec2 delta=q-foot;
        float touch=1.-smoothstep(.12,.89,length(delta));
        transformed.xz+=position.y*(delta*touch*1.2+vec2(.13,.04)*sin(now*2.6+q.y+q.x*.6));
        transformed.y*=1.-.53*touch;
      `);
    };
    const visitor=new G.Vector2(),tmp=new G.Object3D();
    function scatter(a){
      const rand=W.random(a.x,a.z,935),lists=[[],[]];
      for(let n=0;n<(mobile?47:88);n++){
        const u=a.x+rand()*32,v=a.z+rand()*32;
        if(T.land(u,v)<0||abs(u-10)<1.2&&abs(v)<80||abs(v-3)<1.25&&abs(u)<85)continue;
        for(let j=0;j<4;j++){
          const x=u+sin(j*2.4)*rand(),z=v+cos(j*2.4)*rand(),h=T.land(x,z);
          const b=W.inTown(x,z);
          if(h<-.13||W.refuge(x,z,-4.28)||b&&(W.road(b,x,z)<1.62||b.stops.some(o=>T.dist(o,{x,z})<4)))continue;
          tmp.position.set(x,h-.03,z);tmp.rotation.y=rand()*6.28;tmp.scale.setScalar(.74+rand()*1.41);tmp.updateMatrix();
          lists[n%5===1&&j<2?1:0].push(tmp.matrix.clone());
        }
      }
      a.cover=lists.map((arr,k)=>{
        const mesh=new G.InstancedMesh(leaves[k],herbs,arr.length);
        arr.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
        mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);return mesh;
      });
    }
    function add(x,z){
      const geo=new G.PlaneGeometry(32,32,32,32).rotateX(-PI/2).translate(x+16,0,z+16);
      const attr=geo.attributes.position;
      let low=Infinity;
      for(let n=0;n<attr.count;n++){
        const y=T.land(attr.getX(n),attr.getZ(n));attr.setY(n,y);low=min(low,y);
      }
      geo.computeVertexNormals();
      // Shared, centred samples prevent a grid in the grazing sun.
      const normal=geo.attributes.normal,v=new G.Vector3();
      for(let n=0;n<attr.count;n++){
        if(n%33!==0&&n%33!==32&&n>=33&&n<1056)continue;
        const u=attr.getX(n),w=attr.getZ(n);
        v.set(T.land(u-1,w)-T.land(u+1,w),2,T.land(u,w-1)-T.land(u,w+1)).normalize();
        normal.setXYZ(n,v.x,v.y,v.z);
      }
      const ground=new G.Mesh(geo,surface);ground.receiveShadow=true;scene.add(ground);
      let water;
      if(low<-.27){
        water=new G.Mesh(plane,lake);water.position.set(x+16,-.27,z+16);water.receiveShadow=true;scene.add(water);
      }
      return {x,z,ground,water};
    }
    let lastX,lastZ;
    return (p,t)=>{
      tide.value=t%2048;visitor.set(p.x,p.z);
      const ci=W.ix(p.x),cj=W.iz(p.z),far=mobile?2:3;
      if(ci!==lastX||cj!==lastZ){
        lastX=ci;lastZ=cj;
        const keep=new Set();
        for(let i=ci-far;i<=ci+far;i++)for(let j=cj-far;j<=cj+far;j++){
          if(i>=0&&i<3&&j>=0&&j<2)continue;
          const id=W.code(i,j);keep.add(id);
          if(!chunks.has(id))chunks.set(id,add(W.originX(i),W.originZ(j)));
          const a=chunks.get(id);
          if(!a.cover&&abs(i-ci)<=1&&abs(j-cj)<=1)scatter(a);
        }
        for(const [key,a] of chunks)if(!keep.has(key)){
          scene.remove(a.ground);a.ground.geometry.dispose();
          if(a.water)scene.remove(a.water);
          if(a.cover)for(const m of a.cover){scene.remove(m);m.dispose();}
          chunks.delete(key);
        }
      }
      for(const a of chunks.values())if(a.cover){
        const show=hypot(a.x+16-p.x,a.z+16-p.z)<(mobile?29:37);
        for(const m of a.cover)m.visible=show;
      }
    };
  }

  function workshop(spawn){
    const paints=new Map(),boxes=new Map();
    const globe=new G.SphereGeometry(1,16,11),bar=new G.CylinderGeometry(1,1,1,12);
    const ring=new G.TorusGeometry(1,.064,6,28),stone=T.pebble();
    const taper=new G.CylinderGeometry(.64,1,1,16);
    const up=new G.Vector3(0,1,0),uv=new G.Vector3();
    function node(parent,x=0,y=0,z=0){
      const o=new G.Group();o.position.set(x,y,z);if(parent)parent.add(o);return o;
    }
    function mesh(o,geo,c,x,y,z,w,h,d){
      if(!paints.has(c))paints.set(c,new G.MeshLambertMaterial({color:color(c)}));
      const m=new G.Mesh(geo,paints.get(c));m.castShadow=m.receiveShadow=true;
      m.position.set(x,y,z);m.scale.set(w,h,d);o.add(m);return m;
    }
    const ball=(o,c,x,y,z,w,h=w,d=w)=>mesh(o,globe,c,x,y,z,w,h,d);
    const pole=(o,c,x,y,z,w,h)=>mesh(o,bar,c,x,y,z,w,h,w);
    function box(o,c,x,y,z,w,h,d){
      const id=[w,h,d].join(',');
      if(!boxes.has(id))boxes.set(id,T.roundBlock(w,h,d,min(.045,w*.22,h*.22,d*.22)));
      return mesh(o,boxes.get(id),c,x,y,z,1,1,1);
    }
    function hoop(o,c,y,r){const m=mesh(o,ring,c,0,y,0,r,r,r);m.rotation.x=PI/2;return m;}
    function tie(m,a,b){
      uv.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.y=uv.length();m.quaternion.setFromUnitVectors(up,uv.normalize());
    }
    function cord(o,a,b,w=.016,c=dark){
      const m=pole(o,c,0,0,0,w,1);tie(m,new G.Vector3(...a),new G.Vector3(...b));return m;
    }
    function prop(o,name,x,y,z,size){
      const m=spawn(name);o.add(m);m.position.set(x,y,z);m.scale.multiplyScalar(size);return m;
    }
    function feather(o,c){
      ball(o,c,0,.015,0,.12,.049,.33).rotation.z=-.25;
      ball(o,cream,0,.056,-.038,.017,.017,.337);ball(o,c,.062,0,.14,.093,.028,.186).rotation.y=.29;
    }
    function wheel(o,x,y,z,r){
      const m=node(o,x,y,z);m.rotation.z=PI/2;
      pole(m,dark,0,0,0,r,.137);pole(m,wood,0,0,0,r*.78,.14);pole(m,gold,0,0,0,r*.28,.18);
    }
    function blades(o,y,r,c){
      const spinner=node(o,0,y,.44);spinner.name='fan';spinner.scale.setScalar(r);
      for(let i=0;i<4;i++){
        const blade=node(spinner);blade.rotation.z=i*PI/2;
        box(blade,wood,0,.76,0,.074,1.54,.085);
        box(blade,cream,.138,.92,-.04,.299,1.07,.045);
        box(blade,c,.14,1.34,-.008,.292,.14,.021);
      }
      ball(spinner,gold,0,0,.08,.17,.17,.14);return spinner;
    }
    // Individual curved fabric gores, rigging and a suspended wicker basket.
    const silk=new G.LatheGeometry([
      [.047,-.891],[.246,-.852],[.35,-.721],[.56,-.473],[.724,-.183],[.782,.101],
      [.751,.371],[.645,.624],[.451,.785],[.225,.866],[.015,.894]
    ].map(([x,y])=>new G.Vector2(x,y)),6,0,PI/6);
    const rib=silk.attributes.position;
    for(let j=0;j<rib.count;j++){
      const l=1+.042*sin(PI*(j/11|0)/6);
      rib.setXYZ(j,rib.getX(j)*l,rib.getY(j),rib.getZ(j)*l);
    }
    silk.computeVertexNormals();
    function lantern(o,c){
      const hull=node(o,0,2.17,0);hull.name='hull';
      for(let j=0;j<12;j++){
        const a=j*PI/6,m=node(hull);m.rotation.y=a;
        mesh(m,silk,j%2?cream:c,0,0,0,1,1,1);
        cord(o,[.21*sin(a),.78,.21*cos(a)],[.547*sin(a),1.655,.547*cos(a)],.011);
        if(j%2===0)ball(m,gold,0,-.412,.623,.046,.065,.046);
      }
      ball(hull,c,0,0,0,.57,.78,.57);
      hoop(hull,gold,-.517,.552);pole(hull,wood,0,-.85,0,.272,.116);
      hoop(hull,cream,-.79,.289);ball(hull,gold,0,.87,0,.146,.086,.146);
      pole(o,wood,0,.577,0,.314,.442);
      for(let i=0;i<4;i++)hoop(o,i===3?cream:gold,.4+.119*i,.319);
      for(const s of [-1,1])ball(o,cream,.31*s,.52,.149,.092,.163,.105);
      pole(o,dark,0,.146,0,.381,.32);ball(o,gold,0,1,0,.116,.239,.116).name='light';
    }
    function monument(o,i,c){
      const b=node(o);b.scale.setScalar(1.21);
      for(const s of [-1,1]){
        pole(b,dark,s*1.1,1.76,0,.177,4.42);pole(b,gold,s*1.1,3.67,0,.211,.17);
        mesh(b,stone,0x978880,s*1.1,-.09,0,.74,.53,.79);
        box(b,c,s*1.1,2.48,.21,.47,1.57,.07);
        box(b,cream,s*1.1,1.89,.25,.46,.094,.024);
      }
      box(b,wood,0,3.57,0,3.31,.32,.85);box(b,gold,0,3.35,0,3.06,.115,.66);
      for(const s of [-1,1]){
        box(b,teal,0,4.12,s*.38,3.64,.17,1.14).rotation.x=s*.54;
        box(b,0x3e8277,0,3.84,s*.849,3.77,.125,.13);
        for(let j=-5;j<=5;j++){
          box(b,0x337569,j*.329,4.19,s*.417,.062,.092,1.12).rotation.x=s*.54;
        }
        box(b,wood,s*.878,3.012,0,.149,.986,.163).rotation.z=-s*.72;
        ball(b,gold,s*1.87,3.842,.83,.095);
        pole(b,cream,s*1.539,3.031,.06,.012,.94);
        ball(b,c,s*1.539,2.61,.06,.143,.217,.143);
        ball(b,gold,s*1.539,2.43,.06,.061,.087,.061);
        prop(b,'Verge',s*1.55,-.01,.38,1.23);
        prop(b,'Posy',s*1.908,.01,-.18,1.47);
        prop(b,'Hedge',s*3.75,-.038,-1.19,.96);
        prop(b,'Verge',s*2.93,-.021,-.88,1.51);
      }
      box(b,0x284e45,0,4.44,0,3.852,.192,.21);
      for(let j=-2;j<4;j++){
        for(const s of [-1,1]){
          const tint=[0xc5a17a,0xc9a880,0xdda96b,0xd6ad82,0xb89e73,0xc8a87f][j+2];
          box(b,i===6?0xb7c6cb:tint,s*.474,-.016,j*.828,.92,.097,.799).rotation.y=.014*sin(j);
        }
      }
      // Familiar objects tell the story of each stop from walking height.
      const props=[
        ['Crate','Hay'],['MailboxRoot','Parcel'],['Basket','Bird'],['Hay','Sheep'],
        ['Crate','Lantern'],['Hollow','Mushroom'],['Lantern','Lantern'],['Posy','Kite']
      ][i];
      for(let j=0;j<2;j++){
        const m=prop(b,props[j],(j?1:-1)*2.79,.013,-1.45,1);
        m.rotation.y=j?-.63:.49;
      }
      pole(b,wood,0,2.81,0,.055,1.32);
      ball(b,cream,0,2.19,0,.462,.61,.462).name='light';hoop(b,gold,2.15,.482);
      const crown=node(b,0,4.39,0);
      if(i===0)blades(crown,1.45,1.39,c);
      if(i===1){box(crown,red,0,.95,0,2.36,1.43,.68);prop(crown,'PropLetter',0,.88,.46,2.86);}
      if(i===2)for(let j=-2;j<=2;j++)ball(crown,cream,j*.58,1.64-abs(j)*.58,0,.29,.57,.29);
      if(i===3)prop(crown,'Bell',0,.14,0,3.45);
      if(i===4)for(let j=-2;j<=2;j++)mesh(crown,stone,0xd99150,j*.56,.8-abs(j)*.34,0,.47,1.73-abs(j)*.38,.7).rotation.z=-j*.27;
      if(i===5)prop(crown,'TreeFir',0,0,0,.8);
      if(i===6){
        mesh(crown,taper,cream,0,1.54,0,.861,3.45,.861);
        pole(crown,c,0,2.92,0,.93,.15);ball(crown,gold,0,3.57,0,.56);
        mesh(crown,taper,teal,0,4.29,0,.87,.52,.87);
      }
      if(i===7){
        const dial=mesh(crown,ring,gold,0,1.37,0,1.67,1.67,1.67);dial.name='dial';
        for(let j=0;j<8;j++)ball(dial,j%2?cream:c,cos(j*PI/4),sin(j*PI/4),0,.111);
        ball(crown,c,0,1.37,0,.864);box(crown,cream,0,1.73,.91,.086,.9,.055);
      }
    }

    function build(kind,i){
      const o=node(),c=W.regions[i]?.color||red;
      switch(kind){
        case 'rock':mesh(o,stone,0x9b917e,0,.046,0,.75,.57,.64);ball(o,0x99b644,0,.36,0,.549,.156,.481);break;
        case 'launch':case 'lamp':lantern(o,kind==='launch'?red:c);break;
        case 'summit':monument(o,i,c);break;
        case 'fan':
          mesh(o,taper,cream,0,.926,0,.371,2.39,.371);
          pole(o,wood,0,1.92,0,.35,.18);pole(o,wood,0,.32,0,.404,.21);
          ball(o,c,0,2.12,0,.447,.391,.447);blades(o,1.98,.93,c);break;
        case 'echo':
          pole(o,dark,0,.423,0,.73,1.26);pole(o,wood,0,1.076,0,.698,.078);
          for(let j=0;j<8;j++){
            const a=j*PI*.25;
            pole(o,wood,.67*sin(a),.438,.67*cos(a),.14,1.16);
          }
          ball(o,0x382027,0,.594,.766,.35,.414,.127);
          prop(o,'Bird',0,1.08,0,1.25);break;
        case 'chime':
          for(const x of [-.88,.88])pole(o,wood,x,1.02,0,.107,2.8);
          box(o,dark,0,2.32,0,2.4,.173,.257);
          for(const x of [-.57,0,.57]){
            pole(o,gold,x,1.766,0,.019,1.21);prop(o,'Bell',x,.94+abs(x)*.4,0,.89);
            box(o,x===0?red:cream,x,.638+abs(x)*.4,0,.168,.48,.035);
          }
          break;
        case 'ball':{
          const fruit=node(o,0,.484,0);fruit.name='fruit';
          for(let j=0;j<6;j++){
            const a=j*PI/3;
            ball(fruit,j%2?0xf5692d:0xe95228,.17*cos(a),0,.17*sin(a),.335,.471,.335);
          }
          pole(fruit,dark,0,.498,0,.05,.258).rotation.z=.29;
          ball(fruit,green,.18,.546,0,.23,.051,.113).rotation.z=.4;
          break;
        }
        case 'cart':
          box(o,dark,0,.345,0,1.04,.148,1.24);
          for(const s of [-1,1]){
            wheel(o,s*.53,.293,0,.314);
            for(const y of [.451,.632]){
              box(o,wood,s*.447,y,0,.098,.165,1.21);
              box(o,0xc58343,0,y,s*.54,.878,.165,.09);
            }
            cord(o,[s*.429,.32,.45],[s*.23,.46,1.03],.043,wood);
          }
          prop(o,'Posy',0,.56,.16,1.01);prop(o,'Posy',.04,.51,-.26,.97);
          box(o,c,0,.576,.595,.47,.298,.057);break;
        case 'goal':
          for(let n=0;n<14;n++){
            const a=n*PI/7;
            ball(o,n%2?gold:cream,cos(a),.11,sin(a),.172,.124,.172);
          }
          pole(o,wood,0,.641,-1,.037,1.83);box(o,c,.263,1.38,-1,.54,.36,.049);
          box(o,cream,.269,1.38,-.955,.229,.076,.029);break;
        case 'nest':
          for(let j=0;j<4;j++){
            const m=hoop(o,j%2?wood:dark,.107+j*.079,.48+j*.087);m.rotation.z=.058*sin(j);
          }
          ball(o,0xbb893a,0,.178,0,.711,.176,.711);prop(o,'Bird',0,.29,-.42,1.24);break;
        case 'egg':ball(o,cream,0,.211,0,.17,.233,.17);ball(o,0xf1ae52,0,.23,.157,.045,.052,.024);break;
        case 'stars':{
          pole(o,dark,0,.759,0,.113,2.23);
          pole(o,wood,0,.169,0,.53,.37);
          mesh(o,ring,teal,0,1.82,0,1.13,1.13,1.13);
          const hand=node(o,0,1.82,.12);hand.name='hand';
          box(hand,wood,0,.45,0,.071,1.02,.091);
          ball(hand,cream,0,1.023,0,.212);
          for(let i=0;i<3;i++){
            const star=box(o,gold,(i-1)*.529,2.91-abs(i-1)*.125,.297,.278,.278,.104);
            star.rotation.z=.785;star.name='star'+i;
          }
          break;
        }
        case 'gate':{
          const arc=mesh(o,ring,gold,0,0,0,2.43,2.43,2.43);
          arc.castShadow=false;
          for(let j=0;j<8;j++){
            const m=node(o);m.rotation.z=j*PI/4;
            ball(m,j%2?cream:gold,0,2.426,0,.214,.217,.216);
            if(j%2===0)ball(m,red,0,2.73,0,.085,.239,.082);
          }
          const charm=node(o);feather(charm,gold);charm.rotation.x=-.92;charm.scale.setScalar(2.8);
          break;
        }
        case 'pond':
          for(let j=0;j<6;j++)ball(o,green,.53*cos(j*1.04),.032,.53*sin(j*1.04),.38,.061,.39);
          ball(o,cream,0,.39,0,.279);hoop(o,cream,.06,1.19);break;
        case 'spring':
          for(let n=0;n<3;n++){
            const vane=node(o);vane.rotation.y=n*PI*2/3;
            ball(vane,cream,.51,.073,0,.163,.049,.493);
            ball(vane,teal,.51,.11,0,.077,.026,.318);
          }
          hoop(o,gold,.123,.845);prop(o,'Kite',0,.529,0,.94).rotation.y=-.31;break;
        case 'plume':feather(o,gold);break;
        case 'tip':feather(o,0xffcb38);break;
        case 'beacon':{
          const halo=mesh(o,ring,gold,0,0,0,.54,.54,.54);
          halo.material=halo.material.clone();halo.material.emissive.setHex(0xefa31b);
          for(let n=0;n<4;n++){
            ball(o,cream,.48*sin(n*PI/2),.48*cos(n*PI/2),0,.105);
          }
          break;
        }
        case 'trail':ball(o,0x917543,0,0,0,.094,.018,.115);break;
        case 'friend':prop(o,'Bird',0,0,0,1.14);break;
        case 'rope':pole(o,cream,0,0,0,.031,1);break;
        default:return spawn(kind);
      }
      for(const n of ['fan','fruit','dial','light','hull'])o.userData[n]=o.getObjectByName(n);
      return o;
    }
    return {build,tie,mesh,ball,box,node,hoop,pole,prop,cord,taper,ring,stone,bar};
  }
  T.highlands=function(scene,game,spawn,mobile,surface){
    const draw=landTiles(scene,mobile,surface),kit=workshop(spawn),{build,tie}=kit;
    const district=T.districtView(scene,game,kit,mobile);
    const e=game.trip,g=game.goose,pools=new Map(),a=new G.Vector3(),b=new G.Vector3();
    let veil,u,v,p;
    function take(kind,x,z,y=0,size=1,yaw=0,region=-1){
      const key=kind+region;
      if(!pools.has(key))pools.set(key,{used:0,list:[]});
      const pool=pools.get(key),n=pool.used++;
      const tall=/^(Tree|summit|fan|lamp|launch|chime|Cottage|Barn|Cafe|Clock|Mill|Lantern)/.test(kind);
      if(!pool.list[n]){
        const obj=build(kind,region);
        if(tall)obj.traverse(m=>m.layers.set(2));
        scene.add(obj);pool.list.push({obj,base:obj.scale.clone()});
      }
      const {obj,base}=pool.list[n];
      obj.visible=true;obj.position.set(x,T.floor(x,z)+y,z);
      obj.rotation.set(0,yaw,0);obj.scale.copy(base).multiplyScalar(size);
      if(tall){
        const dx=x-p.x,dz=z-p.z,side=abs(dx*u-dz*v),along=dx*v+dz*u;
        veil=max(veil,(1-T.smooth(1.29*size,3.5*size,side))*T.smooth(-.78,.61,along)*(1-T.smooth(9,15,along)));
      }
      return obj;
    }
    // Colour the leaf vertices, keeping the baked shading and bark intact.
    // Every copy of a tree type in a region shares the same colour buffer.
    const woods=new Map();
    function canopy(o,zone){
      o.traverse(m=>{
        if(!m.isMesh)return;
        const source=m.userData.baseGeo??(m.userData.baseGeo=m.geometry);
        if(![1,3,4,6,7].includes(zone)){m.geometry=source;return;}
        const key=source.id+'/'+zone;
        if(!woods.has(key)){
          const geo=source.clone(),{color:rgb,finish}=geo.attributes;
          if(!rgb||!finish)return;
          for(let i=0;i<rgb.count;i++){
            if(finish.getX(i)!==6)continue;
            const k=.049+rgb.getY(i),a=rgb.getX(i);
            if(zone===1)rgb.setXYZ(i,1.99*k,.14*k+.69*a,.078*k);
            if(zone===3)rgb.setXYZ(i,.89*k,.95*k,.151*k);
            if(zone===4)rgb.setXYZ(i,.47*k,.77*k,.35*k);
            if(zone===6)rgb.setXYZ(i,1.15*k,1.63*k,1.88*k);
            if(zone===7)rgb.setXYZ(i,.42*k,.95*k,1.22*k);
          }
          woods.set(key,geo);
        }
        m.geometry=woods.get(key);
      });
    }
    // Keep the original trim, stone and wall pigments. Reuse each roof
    // colour across a street, including the tonal differences between tiles.
    const roofTints=[0xb87a2f,0xa54132,0x267982,0x795452,0x9a5533,0x286055,0xc4dfe7,0x5e62a0].map(color);
    const roofs=new Map();
    function roofColour(o,model,zone){
      if(o.userData.roof===zone)return;
      o.userData.roof=zone;
      o.traverse(m=>{
        if(!m.isMesh)return;
        const src=m.userData.roofGeo??(m.userData.roofGeo=m.geometry);
        const key=src.id+'-'+zone,tint=roofTints[zone];
        if(!roofs.has(key)){
          const geo=src.clone(),{color:rgb,position:pt}=geo.attributes;
          if(!rgb)return;
          for(let j=0;j<rgb.count;j++){
            if(pt.getY(j)<(model==='Clock'||model==='Mill'?5.46:2.79))continue;
            const r=rgb.getX(j),g=rgb.getY(j),b=rgb.getZ(j);
            const warm=model==='Cafe'||model==='Mill';
            if(!(warm?r>g*2.1&&r>b*2&&r>.21:g>r*1.44&&b>r*1.29))continue;
            const k=warm?.64+r*.68:.59+g*2.7;
            rgb.setXYZ(j,tint.r*k,tint.g*k,tint.b*k);
          }
          roofs.set(key,geo);
        }
        m.geometry=roofs.get(key);
      });
    }
    const trees=[],shrubs=[];
    let lx,lz,treeMax=mobile?24:43;
    function seeds(){
      if(lx!==undefined&&hypot(lx-p.x,lz-p.z)<3.9)return;
      lx=p.x;lz=p.z;trees.length=0;shrubs.length=0;
      for(let i=W.ix(lx-58);i<=W.ix(lx+58);i++)for(let j=W.iz(lz-58);j<=W.iz(lz+58);j++){
        for(const q of W.cell(i,j).props){
          const d=T.dist(q,p);if(d>(q.model.startsWith('Tree')?57:27))continue;
          (q.model.startsWith('Tree')?trees:shrubs).push({q,d});
        }
      }
      trees.sort((a,b)=>a.d-b.d);shrubs.sort((a,b)=>a.d-b.d);
    }
    return function update(point,time,range){
      p=point;veil=0;u=cos(p.yaw);v=sin(p.yaw);
      draw(p,time);seeds();
      for(const pool of pools.values())pool.used=0;
      for(const list of [trees,shrubs]){
        const limit=list===trees?treeMax:mobile?21:43;
        for(let j=0;j<min(list.length,limit);j++){
          const {q}=list[j],{model,x,z,size,yaw}=q,d=T.dist(q,p);
          const tree=list===trees,far=tree?min(range+14,52):22;
          if(d>far)continue;
          const scale=size*(1-T.smooth(far-6,far,d)),hit=1-T.smooth(.32,1.62,d);
          const o=take(model,x,z,tree?-.157:-.035,scale,yaw);
          if(tree){
            const zone=W.sector(x,z);
            if(zone!==o.userData.season){canopy(o,zone);o.userData.season=zone;}
            if(g.honk>0&&d<3)o.rotation.z=.039*sin(g.honk*19)*g.honk;
          }else{
            o.rotation.z=.031*sin(x+time*2)+hit*T.clamp(.27*(x-p.x),-.25,.25);
            o.scale.y*=1-.31*hit;
          }
        }
      }
      const districtPlan=W.inTown(p.x,p.z,43);
      if(districtPlan){
        for(const house of districtPlan.houses){
          const d=T.dist(house,p),far=mobile?43:57;
          if(d>=far)continue;
          const m=take(house.model,house.x,house.z,0,house.size*(1-T.smooth(far-6,far,d)),house.yaw);
          roofColour(m,house.model,districtPlan.i);
          if(house.model==='Mill')m.getObjectByName('Rotor').rotation.z=time*.69;
        }
        for(const q of districtPlan.props){
          const d=T.dist(q,p),tree=q.model.startsWith('Tree'),far=tree?41:mobile?19:26;
          if(d>=far)continue;
          const o=take(q.model,q.x,q.z,tree?-.14:0,q.size*(1-T.smooth(far-4,far,d)),q.yaw);
          if(tree&&o.userData.season!==districtPlan.i){
            canopy(o,districtPlan.i);o.userData.season=districtPlan.i;
          }
          if(q.model==='Lantern'){
            if(!o.userData.glow)T.lamp(o);
            if(o.userData.glow)o.userData.glow.visible=game.life.clock>328;
          }
        }
      }
      for(const gate of e.rings){
        const d=T.dist(gate,g);
        if(d<64){
          const m=take('gate',gate.x,gate.z,5.01,1-T.smooth(46,64,d),gate.yaw);
          m.rotation.order='YXZ';m.rotation.x=-.42*cos(gate.yaw-p.yaw);
          m.rotation.z=.41*time;
        }
      }
      veil=max(veil,district(p,time));
      for(const site of e.near){
        const {kind,x,z,i,id}=site,dist=T.dist(p,site),done=e.lit.has(id);
        if(site.haven||site.stop||W.traces.includes(kind))continue;
        if(dist>(e.post(site)?78:36))continue;
        if(done&&!e.post(site)&&kind!=='spring'&&kind!=='fan'&&kind!=='echo'&&kind!=='chime')continue;
        const obj=e.object(site);
        const o=take(kind,obj.x,obj.z,0,kind==='lamp'?1.45:1,obj.yaw||0,i);
        const {light,hull,fruit,fan,dial}=o.userData;
        if(e.detour===site||done&&e.post(site)){
          const dy=kind==='summit'?3.8:kind==='lamp'?4.96:kind==='fan'?4.16:3.03;
          const halo=take('beacon',x,z,dy+.17*sin(time*3),e.detour===site?1.4:.59,p.yaw);
          halo.rotation.z=.763*time;halo.rotation.x=-.41;
        }
        if(light){
          const amp=done?1.18:.807+.093*sin(time*2.1);
          if(kind==='summit')light.scale.set(.462*amp,.61*amp,.462*amp);
          else light.scale.set(.117*amp,.28*amp,.116*amp);
          if(!light.userData.lit){light.material=light.material.clone();light.userData.lit=true;}
          light.material.emissive.setHex(0xffa427);light.material.emissiveIntensity=done?1.24:.21;
        }
        if(hull){hull.rotation.z=.034*sin(time*1.81+x);hull.position.y=2.17+.057*sin(time*2.1+x);}
        if(fruit)fruit.rotation.x=obj.spin;
        if(fan)fan.rotation.z=time*(done?-2.2:-.49);
        if(dial)dial.rotation.z=time*.168;
        if(kind==='spring')o.rotation.y=.61*time;
        if(kind==='stars'){
          o.getObjectByName('hand').rotation.z=e.starAngle||0;
          for(let i=0;i<3;i++)o.getObjectByName('star'+i).scale.setScalar(i<e.stars-1?1.53:e.aligned?1.13:.74);
        }
        if(obj.target){
          const q=obj.target;take('goal',q.x,q.z,0,1,0,i);
          if(e.tow===obj){
            const rope=take('rope',0,0).children[0];
            tie(rope,a.set(obj.x,T.floor(obj.x,obj.z)+.46,obj.z),b.set(g.x,T.floor(g.x,g.z)+.59,g.z));
          }
        }
        if(kind==='nest'&&!done)for(const egg of e.brood(site))if(!egg.found)take('egg',egg.x,egg.z,.036+.034*sin(3*time+egg.x));
      }
      for(const f of e.floats)if(!e.plumes.has(f.id)&&T.dist(f,p)<28){
        const m=take('plume',f.x,f.z,.76+.118*sin(time*2+f.x),1.59,time);m.rotation.x=-.72;
      }
      for(const k of e.tracks){
        const h=k.sign*.137;
        take('trail',k.x+h*cos(k.yaw),k.z-h*sin(k.yaw),.028,1-T.smooth(1.83,3.6,e.age-k.t),k.yaw);
      }
      const target=e.guide;
      if(target&&!g.holding){
        const angle=T.angle(p,target),d=T.dist(p,target);
        for(let i=0;i<4;i++){
          const r=(e.flight?4:1.59)+(i+(time*1.35)%1)*(e.flight?2.3:.83);
          if(r>d-.47)break;
          const scale=.81*sin(PI*(i+(time*1.35)%1)/4)*(e.flight?1.74:1);
          take('tip',p.x+sin(angle)*r,p.z+cos(angle)*r,(e.flight?3.8:.412)+.15*sin(3*time-i),scale,angle);
        }
        if(!e.towns.active&&!e.towns.friend&&(e.companion>0||e.has(1))&&d>3){
          const r=min(d,4.41);
          const m=take('friend',p.x+sin(angle)*r+.47*cos(angle),p.z+cos(angle)*r-.47*sin(angle),
            (e.flight?4.44:1.6)+.24*sin(time*3.59),1,angle);
          m.rotation.z=.132*sin(time*7);
        }
      }
      for(const pool of pools.values())for(let i=pool.used;i<pool.list.length;i++)pool.list[i].obj.visible=false;
      return veil;
    };
  };
})(globalThis.Trail,THREE);
