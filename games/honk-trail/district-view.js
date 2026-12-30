// Workshop props share the valley's meshes. Moving parts stay separate, while
// stationary, single-colour pieces are joined once when the player visits.
(function(T,G){
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math,W=T.wild;
  const honey=0xffb536,cream=0xffedc1,white=0xfff7e6,clay=0xcd673a,wood=0x915433,bark=0x583935,
    pine=0x256761,red=0xdc4234,blue=0x3885bb,iris=0x7762bc,pink=0xe97f92,ice=0x9cdeef,leaf=0x6c9938;
  const dyes=[honey,red,0x399692,pink,0xc27a39,pine,blue,iris];
  const critters=['Bee','Bird','Duck','Dog','Lizard','Squirrel','Rabbit','Butterfly'];
  // Local coordinates keep the grain attached to carts, bells and shutters.
  // The same two pigment samples cover an entire batch, with no extra draws.
  function weathered(shader){
    shader.uniforms.yardInk={value:T.pigment()};
    shader.vertexShader='varying vec3 timber;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntimber=position;');
    shader.fragmentShader='uniform sampler2D yardInk;varying vec3 timber;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 plank=vec2(timber.x+.76*timber.z,timber.y+.067*timber.x-.113*timber.z);
      vec3 glaze=texture2D(yardInk,plank*.317).rgb;
      vec3 fibres=texture2D(yardInk,plank*vec2(.28,2.11)+.061*glaze.rg).rgb;
      vec3 tone=diffuseColor.rgb;
      float warm=smoothstep(.035,.165,tone.r-tone.b)*(1.-smoothstep(.56,.89,tone.g));
      float grain=sin(plank.y*116.+5.6*glaze.g+1.92*fibres.r);
      float rough=(glaze.g-.5)*.32+(glaze.r-.5)*.15+(fibres.r-.5)*.18;
      diffuseColor.rgb*=1.+rough+warm*(.05*grain+.33*(fibres.g-.5));
    `);
  }
  function bake(root,outdoor=true){
    const fixed=[],verts=[],norms=[],col=[],index=[];
    const pt=new G.Vector3(),nm=new G.Matrix3();
    root.updateWorldMatrix(true,true);
    const inv=root.matrixWorld.clone().invert();
    root.traverse(o=>{
      if(!o.isMesh||!o.material.isMeshLambertMaterial||o.material.vertexColors||
        o.material.transparent||o.material.emissive.getHex()||!o.geometry.index)return;
      const mat=inv.clone().multiply(o.matrixWorld),color=o.material.color;
      nm.getNormalMatrix(mat);
      const {position,normal}=o.geometry.attributes,offset=verts.length/3;
      for(let i=0;i<position.count;i++){
        pt.fromBufferAttribute(position,i).applyMatrix4(mat);verts.push(pt.x,pt.y,pt.z);
        pt.fromBufferAttribute(normal,i).applyNormalMatrix(nm);norms.push(pt.x,pt.y,pt.z);
        col.push(color.r,color.g,color.b);
      }
      for(const j of o.geometry.index.array)index.push(j+offset);
      fixed.push(o);
    });
    if(!fixed.length)return;
    const geo=new G.BufferGeometry();
    for(const [key,list] of [['position',verts],['color',col],['normal',norms]])geo.setAttribute(key,new G.Float32BufferAttribute(list,3));
    geo.setIndex(index);
    const mesh=new G.Mesh(geo,new G.MeshLambertMaterial({vertexColors:true}));
    if(outdoor)mesh.material.onBeforeCompile=weathered;
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
    for(const o of fixed)o.removeFromParent();
  }
  T.bakeScenery=root=>bake(root,false);
  T.bakeOutside=root=>bake(root,true);
  T.districtView=function(scene,game,kit,mobile){
    const {ball,box,node,prop,pole,hoop,cord,mesh,taper,stone}=kit;
    const e=game.trip,d=e.towns,g=game.goose;
    const lodges=new Map(),encounters=new Map(),friends=new Map();
    const crystal=new G.OctahedronGeometry(1),disk=new G.CylinderGeometry(1,1,1,48);
    function gem(o,c,x,y,z,w,h,d=w){
      return mesh(o,crystal,c,x,y,z,w,h,d);
    }
    function glow(m,v=.54){
      m.material=m.material.clone();m.material.emissive.copy(m.material.color);m.material.emissiveIntensity=v;return m;
    }
    function bloom(o,x,y,z,c,r=1){
      const m=node(o,x,y,z);m.scale.setScalar(r);
      for(let j=0;j<7;j++){
        const a=j*PI*2/7;
        ball(m,c,.157*sin(a),.013,.157*cos(a),.104,.052,.162).rotation.y=a;
      }
      ball(m,honey,0,.056,0,.118,.071,.118);return m;
    }
    function flowerbed(o,x,z,c){
      for(let j=0;j<10;j++){
        const u=x+cos(2.4*j)*.28*Math.sqrt(j),v=z+sin(2.4*j)*.28*Math.sqrt(j);
        const h=.31+.13*sin(j*2.7);
        pole(o,leaf,u,h/2,v,.023,h);ball(o,leaf,u,.148,v,.19,.052,.081).rotation.z=.61;
        const b=bloom(o,u,h,v,c,.77+.15*sin(j*5.1));b.rotation.x=.35;b.rotation.z=.4*sin(j);
      }
    }
    function animal(o,key,size=1,coat=0){
      if(key==='Bird'||key==='Butterfly'||key==='Egret'){
        const bird=T.liveAnimal(key==='Bird'?'magpie':key==='Egret'?'egret':'morpho');
        o.add(bird);bird.scale.multiplyScalar(size);
        return (a,t,lift=0)=>{
          bird.position.set(a.x,game.map.footing(a.x,a.z)+lift,a.z);bird.rotation.y=a.yaw||0;
          const air=T.smooth(.12,.59,lift);
          T.animalPose(bird,t,air,(1-air)*max(0,sin(2.3*t))**4);
        };
      }
      const m=node(o);m.scale.setScalar(size);
      const wings=[],feet=[];let head,tail;
      if(key==='Bee'){
        ball(m,honey,0,0,0,.151,.148,.256);
        for(const z of [-.119,.023])ball(m,bark,0,0,z,.152,.15,.051);
        head=ball(m,bark,0,.031,.191,.128,.114,.128);
        for(const side of [-1,1]){
          const w=node(m,side*.09,.107,0);wings.push(w);
          ball(w,white,side*.14,0,-.05,.192,.031,.101);
          ball(m,white,side*.069,.072,.291,.026);
        }
      }else if(key==='Lizard'){
        ball(m,0x629984,0,.144,0,.151,.119,.371);
        head=node(m,0,.217,.31);ball(head,0x89aa4b,0,0,0,.192,.146,.201);
        tail=node(m,0,.111,-.239);ball(tail,0x588773,0,0,-.264,.081,.059,.38);
        for(const side of [-1,1]){
          ball(head,bark,.102*side,.086,.128,.046);
          for(const z of [-.16,.16])feet.push(ball(m,leaf,side*.16,.073,z,.086,.054,.14));
        }
        for(let j=0;j<4;j++)ball(m,honey,0,.24,.145-j*.104,.046);
      }else{
        const body=prop(m,key,0,0,0,1),part=id=>body.getObjectByName(key+id);
        if(key==='Duck')T.duckCoat(body,coat);
        head=part('Head');tail=part('Tail');
        for(let k=0;k<4;k++)feet.push(part('Foot'+k));
        for(const side of ['L','R'])wings.push(part(side));
      }
      return (a,t,lift=0)=>{
        if(key==='Duck'&&a.swimmer){
          const p=T.duckPose(a,t);
          m.position.set(a.x,game.map.footing(a.x,a.z)+p.lift*size,a.z);
          m.rotation.set(p.pitch,a.yaw,p.roll,'YXZ');
          head.rotation.set(p.nod-p.pitch,p.pan,-p.roll*.72);
          feet[0].rotation.x=.54+p.kick;feet[1].rotation.x=.54-p.kick;
          tail.rotation.y=.13*p.kick;
          for(const wing of wings)if(wing)wing.rotation.z=-.79;
          return;
        }
        const walk=min(1,(a.speed||0)*1.47),beat=sin(a.stride||0)*walk;
        const fly=key==='Bee';
        if(a.nipped>game.time)lift+=.25*sin(PI*(a.nipped-game.time)/.46);
        m.position.set(a.x,game.map.footing(a.x,a.z)+lift+(fly?.073*sin(t*4.46):key==='Duck'&&game.map.wet(a.x,a.z)?-.142+.017*sin(3*t):abs(beat)*(key==='Rabbit'?.168:.043)),a.z);
        m.rotation.set(.026*beat,a.yaw||0,fly?.09*sin(2.6*t):.022*beat,'YXZ');
        const graze=key==='Sheep'?(1-walk)*max(0,sin(t*1.67)):0;
        if(head){head.rotation.x=graze*.83+.091*sin(t*2.54);head.rotation.y=.26*sin(t*1.83);if(key==='Sheep')head.position.y=.602-.246*graze;}
        if(tail)tail.rotation.y=sin(t*(walk?8.85:3))*(key==='Dog'||key==='Squirrel'?.71:.36);
        for(const [j,f] of feet.entries())if(f)f.rotation.x=(j===0||j===3?1:-1)*.49*beat;
        for(const [j,w] of wings.entries())if(w)w.rotation.z=(j?1:-1)*(fly?.24+.87*sin(t*(key==='Bee'?39:14)):-.79);
      };
    }
    function inhabitant(parent,n,s){
      const m=prop(parent,n.key,0,0,0,n.key==='Kid'?.78:n.shift?.939:1.018);
      const bone=tag=>m.getObjectByName(n.key+tag);
      const face=bone('Head'),chest=bone('Chest'),eyes=bone('Eyes');
      const arms=['L','R'].map(x=>bone('Arm'+x)),legs=['L','R'].map(x=>bone('Leg'+x));
      const color=dyes[s.i];
      bone('Gasp').visible=false;
      if(s.i===4||s.i===6){
        const cap=bone('Accessory');
        if(cap)cap.visible=false;
        if(s.i===4){
          ball(face,n.shift?0x48827f:honey,0,.391,0,.521,.332,.501);
          pole(face,n.shift?pine:clay,0,.33,0,.546,.077);
          ball(face,bark,0,.503,.459,.154,.154,.089);
          glow(ball(face,cream,0,.503,.524,.11,.11,.05));
        }else{
          ball(face,n.shift?red:blue,0,.411,0,.506,.39,.5);
          pole(face,cream,0,.336,0,.518,.141);
          ball(face,cream,0,.828,0,.169);
          for(const side of [-1,1])ball(face,n.shift?red:blue,side*.449,.046,0,.11,.167,.171);
        }
      }
      // A profession pin at the collar, with the resident's regional colours.
      const badge=node(chest,.18,.149,.303);
      ball(badge,n.shift?color:cream,0,0,0,.096,.091,.041);
      ball(badge,n.shift?cream:color,0,.005,.036,.05);
      const item=(n.cargo==='Lantern'?'Nut':n.cargo)||[['Honey','Posy'],['PropLetter','Camera'],['Rod','Basket'],['Bell','Nut'],
        ['Lantern','Hoe'],['Mushroom','Basket'],['Cup','RollingPin'],['Posy','Bell']][s.i][n.shift];
      const tool=prop(arms[0],item,0,-.485,.046,item==='Rod'?.63:.73);
      tool.rotation.x=1;
      const route=game.neighbours.routes[s.i],role=route.pair.indexOf(n);
      const cargo=role<0?null:prop(chest,route.trade[role+2],0,.029,.629,route.trade[role+2]==='Lantern'?.31:route.trade[role+2]==='Crate'?.55:.81);
      const smile=bone('Smile');
      return t=>{
        const step=sin(n.stride)*(n.walkMix||0);
        const hop=n.nipped>game.time?.214*sin(PI*(n.nipped-game.time)/.48):0;
        m.position.set(n.x,game.map.footing(n.x,n.z)+hop+.046*abs(step)+s.cheer*.079*abs(sin(t*8)),n.z);m.rotation.y=n.yaw;
        chest.rotation.x=(n.workMix||0)*(.14+.071*sin(3.43*t))+.042*abs(step);
        chest.rotation.z=.049*step;
        face.rotation.x=.08+.076*sin(t*2.16);face.rotation.y=.167*sin(t*1.41+n.shift);
        eyes.scale.y=min(1,.11+abs((t+n.shift)%4.1-.2)*13);
        const loaded=!!n.bundle;
        tool.visible=!n.delivery;
        if(cargo){
          cargo.visible=loaded;
          const pass=route.stage==='meet'&&route.wait>0?sin(PI*route.wait/2.1):0;
          cargo.position.z=.62+pass*.32;cargo.position.y=.047+pass*.15;
          if(pass)face.rotation.x+=pass*.26;
        }
        smile.visible=n.react<.87;bone('Gasp').visible=!smile.visible;
        for(let j=0;j<2;j++){
          legs[j].rotation.x=(j?1:-1)*step*.55;
          arms[j].rotation.x=j?-.22-.59*step+(n.waveMix||0)*(-2.37+.24*sin(t*10)+.59*step):-.98+.17*sin(t*2.7);
          arms[j].rotation.z=j?.143+(n.waveMix||0)*(.497+.26*sin(t*10)):-.26;
          if(loaded||n.delivery&&n.work){
            arms[j].rotation.x=-1.29-(n.work?.16:0);
            arms[j].rotation.y=j?-.39:.39;
          }else arms[j].rotation.y=0;
        }
      };
    }
    // Each active flue has its own socket in the scaled workshop mesh.
    // Share the bakery's gradient texture, with no extra lights or shadows.
    function hearth(main,i){
      if(![0,4,5,6].includes(i))return ()=>{};
      const map=T.hearthGradient(),forge=i===4;
      const x=forge?1.85:-1.944,y=forge?6.864:i===0?6.154:6.392,z=forge?-.848:-.628;
      const cloud=Array.from({length:mobile?3:5},()=>{
        const m=new G.Sprite(new G.SpriteMaterial({map,color:0xfff2d9,depthWrite:false}));
        main.add(m);return m;
      });
      let glow;
      if(forge){
        glow=new G.Sprite(new G.SpriteMaterial({map,color:0xff6718,depthWrite:false,blending:G.AdditiveBlending}));
        glow.position.set(-.87,1.081,2.88);glow.scale.set(2.22,1.68,1);main.add(glow);
      }
      return t=>{
        const heat=.24+.069*sin(9.8*t)+.045*sin(14.1*t);
        if(glow)glow.material.opacity=heat;
        for(let j=0;j<cloud.length;j++){
          const f=(t*.393+j/cloud.length)%1,m=cloud[j];
          m.position.set(x+f*f*(1.193+.34*sin(t*1.41))+.122*sin(j*2+f*6)*f,y+f*2.08,z+f*.244);
          m.scale.setScalar(.48+f*1.51);
          m.material.opacity=(mobile?.38:.283)*sin(PI*f);
        }
      };
    }
    function house(o,p){
      const [x,z]=p.lodge,hut=node(o,x,0,z),i=p.i;
      const main=kit.building('Workshop',i);
      hut.add(main);
      main.scale.set(p.lodgeSize,.96,p.lodgeSize);
      // Two offset stepping stones meet the door on the right of the shop.
      for(let j=0;j<2;j++){
        const slab=box(hut,j?0xb29a7b:0xceb18a,1.33-j*.18,.018,3.218+.384*j,1.37,.076,.354);
        slab.rotation.y=.047-.14*j;
      }
      const left=-3.06;
      prop(hut,['Posy','Parcel','Rush','Hay','Crate','Mushroom','Lantern','Posy'][i],left,0,1.96,.96);
      if(i!==2&&i!==3)prop(hut,i===4?'Crate':'Posy',2.73,.01,1.83,.79);
      if(i===0||i===1||i===7){
        prop(hut,'Planter',-2.486,0,2.981,.87);
        prop(hut,'Posy',-1.962,0,3.032,.75);
      }
      return hearth(main,i);
    }

    function surrounds(o,p){
      const i=p.i,rand=W.random(i,12,888),[u,v]=p.lodge;
      // Keep the playable space open. Clumps sit on an arc, with gaps at
      // the path and around each workshop, instead of a uniform enclosure.
      if(i===0||i===3){
        for(let j=0;j<4;j++)prop(o,'Rail',1.69*j-(i?2.54:2.49),.01,-9.1,.87);
      }
      if(i===1){
        const a=node(o,-3.3,0,-7.73);
        for(const k of [-1,1])pole(a,wood,k*1.96,1.01,0,.071,2.05);
        for(const k of [-1,1])cord(a,[0,1.51,0],[k*1.96,1.88,0],.019,bark);
        for(let j=-2;j<=2;j++){
          const x=j*.68,y=1.5+abs(x)*.19;
          box(a,j%2?cream:0xd3e7ea,x,y-.218,0,.539,.461,.031).rotation.z=.09*j;
          box(a,bark,x,y,0,.065,.14,.076);
          ball(a,j%2?red:wood,x,y-.238,.022,.072,.072,.023);
        }
      }
      if(i===6){
        for(let j=0;j<3;j++){
          const pineTree=prop(o,'TreeFir',4.83+1.151*j,-.14,-9.26+.711*j,.87-.141*j);
          kit.canopy(pineTree,i);
        }
      }
      for(let j=0;j<19;j++){
        const a=-2.2+(j+rand()*.7)*.242,r=7.39+.82*rand();
        const x=r*sin(a),z=-3.2-5.93*cos(a)+rand()*.73;
        if(abs(x-u)<3.46&&abs(z-v)<3.75||Math.hypot(x,z)>10.68)continue;
        const patch=node(o,x,0,z);patch.rotation.y=rand()*PI;
        if(i===4){
          const h=.59+rand()*(z< -6?1.72:.57);
          if(abs(x-u)<3.96&&abs(z-v)<5.34)continue;
          const r=.68+.191*cos(j*5.21);
          mesh(patch,stone,j%3?0xac7758:0x90502c,0,.062,0,r,h*.83,r*.79);
          mesh(patch,stone,0xc78d65,.426,.013,.225,.499,.327,.56);
          mesh(patch,stone,0x986548,-.464,.017,.36,.274,.229,.327);
          if(j%3===0)for(let k=-1;k<2;k++)gem(patch,k?honey:clay,k*.28,.23,.75,.262,.45+rand()*.58).rotation.z=-k*.42;
        }else if(i===6){
          if(j%4===1)continue;
          const h=.29+rand()*.61;
          ball(patch,0xe5f3fc,0,.01,0,.82,h,1.21);
          ball(patch,white,.56,.043,.33,.64,h*.62,.74);
          if(j%3===2)mesh(patch,stone,0x7b8994,-.21,.031,-.35,.57,.86,.81);
        }else if(i===5){
          if(j%4===0)prop(patch,'TreeFir',0,-.07,0,.58);
          else if(j%2===1)mesh(patch,stone,0x778861,0,.16,0,.91,.45+rand(),.88);
          for(let k=0;k<3;k++)prop(patch,'Mushroom',rand()*1.36,.017,rand()*.96,.47+rand()*.78);
        }else if(i===2){
          if(j%3)prop(patch,'Rush',0,0,0,.98+rand()*.35);
          if(j%4===2)mesh(patch,stone,0x7c9795,0,.17,.29,.93,.65,.81);
        }else if(i===3){
          if(j%5===0)prop(patch,'Hay',0,0,0,.77);
          else if(j%3===0)prop(patch,'Verge',0,0,0,1.64);
        }else if(i===1){
          for(let k=0;k<9;k++)ball(patch,k%2?0xb8542a:0xe99235,rand()*1.48,.035,rand(),.157,.028,.073).rotation.y=rand()*PI;
        }else{
          if(j%3===2)prop(patch,'Hedge',0,0,0,.92);
          if(j%3!==0)for(let k=0;k<(i?6:3);k++){
            const h=.28+rand()*.19,b=rand()*1.13,c=rand()*.88;
            pole(patch,leaf,b,h/2,c,.018,h);
            bloom(patch,b,h,c,i?(k%2?iris:0x86a5fa):pink,.58);
          }
        }
      }
    }
    function haven(s){
      const root=node(scene),base=node(root,s.p.x,T.floor(s.p.x,s.p.z),s.p.z);
      const fixed=node(base),changing=node(base),actors=node(root),first=node(base),second=node(base),after=node(base);
      const {i,p,props:q}=s;
      const at=(o,k,h=0)=>node(o,q[k].x-p.x,h,q[k].z-p.z);
      const place=(m,a,h=0)=>m.position.set(a.x,T.floor(a.x,a.z)+h,a.z);
      const chimney=house(fixed,p);
      surrounds(fixed,p);
      const people=s.people.map(n=>inhabitant(actors,n,s));
      const pets=s.animals.map((a,i)=>animal(actors,a.key,a.key==='Duck'?.94:1,i%3));
      const carol=[];
      const bearing=node(actors);
      for(let k=0;k<2;k++)box(bearing,honey,k?.107:-.107,0,0,.32,.075,.086).rotation.z=(k?-1:1)*.64;
      let animate=()=>{};
      if(i===0){
        const blooms=[];
        for(let j=0;j<3;j++){
          const bed=at(fixed,j);
          flowerbed(bed,0,0,j?cream:honey);
          const a=at(changing,j,.436);blooms.push(a);bloom(a,0,0,0,j?pink:honey,1.12);
        }
        for(let j=0;j<2;j++){
          const hive=at(fixed,3);hive.position.x+=j*1.53;
          box(hive,bark,0,.13,0,1.142,.26,1.02);
          for(let k=0;k<4;k++)box(hive,k%2?0xf4b13e:cream,0,.43+.21*k,0,.94,.194,.914);
          for(const sign of [-1,1]){
            box(hive,wood,sign*.423,.714,.463,.074,.058,.809);
            box(hive,pine,sign*.28,1.247,0,.619,.119,1.108).rotation.z=-sign*.306;
          }
          box(hive,wood,0,1.354,0,.138,.122,1.137);
          box(hive,bark,0,.59,.46,.368,.091,.041);
          box(hive,wood,0,.53,.54,.53,.051,.23);
        }
        for(let j=0;j<4;j++)carol.push(animal(actors,'Bee',.77));
        for(let j=0;j<3;j++)prop(after,'Honey',2.57+.53*j,.01,-6.68,1.02);
        animate=t=>{
          for(let j=0;j<3;j++)blooms[j].visible=!!s.stage||!!(s.bits&1<<j);
          for(const [j,fly] of carol.entries()){
            const a=t*1.64+j*1.62,goal=!s.stage&&s.wait>0?g:q[j];
            fly({x:goal.x+.69*sin(a),z:goal.z+.48*cos(a),yaw:a+PI/2},t+j,.926+.166*cos(a*3));
          }
        };
      }else if(i===1){
        const table=at(fixed,0);
        box(table,wood,0,.79,0,1.91,.15,.923);
        for(const k of [-1,1])box(table,bark,k*.72,.389,0,.134,.78,.68);
        for(let j=0;j<2;j++){
          const o=at(fixed,j+1),c=j?blue:red;
          pole(o,wood,0,.664,0,.112,1.34);box(o,c,0,1.3,0,.97,.69,.684);
          ball(o,c,0,1.56,0,.489,.316,.349);
          box(o,bark,0,1.44,.351,.68,.093,.051);box(o,cream,0,1.21,.347,.494,.167,.046);
          box(o,c,.44,1.89,0,.354,.25,.053);pole(o,bark,.31,1.713,0,.027,.54);
          prop(table,'PropLetter',j?.49:-.49,.913,0,1.24).rotation.x=-1.47;
          ball(table,c,j?.49:-.49,1.042,0,.124,.052,.124);
        }
        const parcel=node(actors);
        prop(parcel,'PropLetter',0,0,0,1.25);
        const seal=[red,blue].map(c=>ball(parcel,c,0,.071,.109,.137,.137,.037));
        const plane=node(actors);
        for(const k of [-1,1])box(plane,cream,k*.24,0,0,.474,.056,.74).rotation.z=k*.37;
        box(plane,red,0,-.091,0,.052,.29,.91);
        prop(after,'Parcel',-.57,.877,-3.1,.85);
        animate=t=>{
          parcel.visible=s.held>=0;seal[0].visible=!s.held;seal[1].visible=!!s.held;
          place(parcel,g,1.986+.058*sin(t*3.57));
          plane.visible=s.stage===1&&s.held<0;place(plane,s.paper,1.14+.272*cos(s.t*2));
          plane.rotation.set(.05,s.paper.yaw,.337*sin(s.t),'YXZ');
        };
      }else if(i===2){
        for(let j=0;j<9;j++){
          const x=-3.3+j*.816;
          box(fixed,wood,x,.061,-.25,.787,.19,1.29);
          if(j%4===0)pole(fixed,bark,x,.18,.244,.083,.58);
        }
        for(let j=0;j<12;j++){
          const a=j*PI/6;
          if(abs(sin(a))>.39)prop(fixed,'Rush',5.6*sin(a),-.17,-4.65+3.97*cos(a),1.126);
        }
        prop(fixed,'Nest',.18,.069,-.778,.76);
        const heron=animal(actors,'Egret'),nets=[];
        for(const j of [1,2]){
          const net=at(second,j,-.361);nets.push(net);
          hoop(net,cream,0,.744);
          for(let k=-2;k<=2;k++)for(const b of [0,PI/2])box(net,wood,.19*k*cos(b),0,.19*k*sin(b),.027,.041,1.21).rotation.y=-b;
        }
        const bubbles=Array.from({length:12},()=>ball(changing,white,0,0,0,.07));
        const fish=Array.from({length:4},()=>prop(after,'Trout',0,-.392,0,.74));
        animate=t=>{
          heron({...s.point(5.13,-6.48),yaw:-1.19},t);
          for(let j=0;j<2;j++)nets[j].visible=!(s.bits&1<<(j+1));
          bubbles.forEach((b,j)=>{
            const a=nets[j%2],k=(t*.89+j*.219)%1;
            b.visible=s.stage===1&&a.visible;b.position.set(a.position.x+.29*cos(j*2),-.41+.87*k,a.position.z+.29*sin(j*2));b.scale.setScalar(.108*sin(k*PI));
          });
          fish.forEach((m,j)=>{const a=t*.71+1.57*j;m.position.set(3.14*sin(a),-.423,-4.6+1.98*cos(a));m.rotation.y=a+1.57;});
        };
      }else if(i===3){
        for(const sign of [-1,1]){
          prop(fixed,'Rail',2.69*sign,.007,-7.59,1.37).rotation.y=PI/2;
          if(sign<0)prop(fixed,'Hay',-4.64,.006,-7.34,.96);
        }
        const flags=[];
        for(let j=1;j<5;j++){
          const m=at(second,j);flags.push(m);
          pole(m,wood,0,.788,0,.048,1.71);
          game.weave.panel(m,.33,1.421,0,.66,.394,j===4?red:cream,'flag',honey);
          hoop(m,honey,.063,.942);ball(m,honey,0,1.689,0,.101);
        }
        for(const side of [-1,1])pole(after,wood,.81*side,1.054,-8.88,.074,2.13);
        box(after,bark,0,2.09,-8.88,2.05,.16,.25);
        cord(after,[0,1.46,-8.88],[0,2.12,-8.88],.041,bark);
        prop(after,'Bell',0,1.42,-8.88,1.1);
        animate=t=>flags.forEach((m,j)=>m.scale.y=s.count===j?1.24+.064*cos(t*5):s.count>j?.26:.68);
      }else if(i===4){
        const mirrors=[],beams=[];
        const source=node(first,-2.4,0,-6.4);pole(source,wood,0,.489,0,.442,1);
        glow(gem(source,honey,0,1.38,0,.451,.704));
        box(first,honey,-2.4,1.23,-4.65,.079,.074,3.5);
        for(let j=0;j<2;j++){
          const m=at(first,j),b=node(m);mirrors.push(b);
          pole(m,bark,0,.468,0,.378,.998);pole(m,honey,0,.911,0,.442,.11);
          box(b,pine,0,1.293,-.11,1.04,.769,.124);box(b,ice,0,1.292,-.022,.881,.59,.069);
          box(b,cream,0,1.29,.49,.086,.089,1.11);
          const len=j===0?4.76:3.75;
          beams.push(glow(box(b,honey,0,1.276,len/2,.095,.084,len),.94));
        }
        for(let j=-1;j<=1;j++)gem(fixed,j?0xf0a43e:honey,2.38+j*.65,1,-6.72,.69,j?1.28:2.32).rotation.z=-j*.36;
        for(const k of [-1,1]){
          box(second,bark,.35*k,.087,-5.38,.087,.132,3.782);
          for(const m of [-1,1])cord(second,[.35*m,.132,-3.66],[3.17*k+.35*m,.132,-2.17],.057,wood);
          const bin=node(second,3.54*k,0,-2.13),c=k>0?red:blue;
          box(bin,bark,0,.084,0,1.251,.152,1.24);
          for(const m of [-1,1]){
            for(let j=0;j<3;j++){
              box(bin,c,0,.24+.162*j,m*.549,1.11,.148,.096);
              box(bin,c,m*.575,.24+.162*j,0,.096,.148,1.09);
            }
            for(const side of [-1,1])box(bin,wood,m*.557,.379,side*.556,.117,.74,.126);
            box(bin,wood,0,.702,m*.562,1.277,.124,.135);
            box(bin,wood,m*.571,.702,0,.135,.124,1.062);
          }
          gem(bin,cream,0,.421,.619,.153,.195,.041);
        }
        for(let j=0;j<7;j++)box(second,wood,0,.032,-3.63-j*.493,1.14,.068,.174);
        const crank=at(second,3),lever=pole(crank,bark,0,.577,0,.079,1.114);
        const knob=ball(crank,honey,0,1.13,0,.214);
        const cart=node(second);box(cart,wood,0,.48,0,1.026,.49,.94);
        const load=[red,blue].map(c=>gem(cart,c,0,.84,0,.452,.44));
        for(const k of [-1,1])ball(cart,bark,k*.48,.243,0,.129,.216,.239);
        prop(after,'Crate',-.22,.01,-5.64,1);gem(after,honey,-.22,1.11,-5.64,.44,.587);
        animate=t=>{
          mirrors.forEach((m,j)=>m.rotation.y=PI-s.turns[j]*PI/2);
          beams[0].visible=true;beams[1].visible=s.turns[0]===1;
          lever.rotation.z=s.rail?-.56:.56;knob.position.x=s.rail?.284:-.284;
          cart.position.set(s.wagon.x-p.x,0,s.wagon.z-p.z);
          load.forEach((m,j)=>m.visible=s.count===j);
        };
      }

      else if(i===5){
        for(let j=0;j<4;j++){
          const patch=at(first,j,.051);
          for(let k=0;k<3;k++)prop(patch,'Nut',.276*cos(2*k),.02,.263*sin(2*k),.74);
        }
        for(let j=4;j<=6;j++){
          const stump=at(second,j);
          pole(stump,bark,0,.389,0,.614,.791);
          pole(stump,0xd4a469,0,.791,0,.556,.043);hoop(stump,wood,.814,.39);
          for(let k=0;k<5;k++)pole(stump,wood,.518*sin(1.26*k),.35,.518*cos(1.26*k),.135,.756);
          prop(stump,'Mushroom',-.57,.023,.4,.701);
        }
        for(let k=0;k<8;k++)prop(fixed,'Mushroom',3.34+cos(k*2.39)*k*.18,.019,-6.98+sin(k*2.39)*k*.18,.643+.25*sin(k));
        prop(after,'Basket',.46,.01,-3.7,1.38);prop(after,'Nut',.46,.32,-3.7,1.23);
      }else if(i===6){
        mesh(fixed,disk,0xd5f2f7,0,.009,-3.53,5.58,.024,4.027);
        mesh(fixed,disk,0x80c3d8,0,.013,-3.53,5.47,.032,3.93);
        for(let k=0;k<10;k++)ball(fixed,0xbfe2e9,sin(k*5.12)*2.94,.038,-3.53+cos(k*2.3)*2.36,.24+k*.068,.008,.065);
        const chunks=[];
        for(let j=0;j<3;j++){
          const pile=at(first,j);chunks.push(pile);
          for(const k of [-1,0,1]){
            mesh(pile,stone,k?0x64a6d4:0x4083b4,k*.311,.3,0,.41,k?.56:.94,.35);
            ball(pile,white,k*.311,k?.631:.94,0,.32,.137,.29);
          }
        }
        const body=at(fixed,3);ball(body,white,0,.624,0,.714,.784,.714);
        pole(body,red,0,1.143,0,.564,.19);box(body,red,.24,.962,.58,.197,.58,.117).rotation.z=.279;
        for(const k of [-1,1])cord(body,[0,.68,0],[k*1.15,1.34,0],.061,bark);
        const face=at(after,3,1.68);ball(face,white,0,0,0,.541);
        for(const k of [-1,1])ball(face,bark,k*.171,.079,.494,.062);
        ball(face,clay,0,-.031,.611,.082,.074,.204);
        pole(face,pine,0,.51,0,.404,.268);ball(face,honey,0,.713,0,.114);
        const roll=node(second);
        ball(roll,white,0,0,0,1);ball(roll,ice,.086,.391,.791,.19);
        animate=()=>{
          chunks.forEach((o,j)=>o.visible=!(s.bits&1<<j));
          const a=s.snow;roll.position.set(a.x-p.x,a.r,a.z-p.z);roll.scale.setScalar(a.r);roll.rotation.x=a.spin;
        };
      }else{
        const pans=[],fire=[];
        for(let j=0;j<3;j++){
          const pad=at(first,j,.058),flower=bloom(pad,0,.043,0,[0x83c9ea,pink,iris][j],3.32);
          const dot=glow(ball(pad,honey,0,.34,0,.326,.119,.326));
          const edge=node(pad);
          glow(hoop(edge,honey,.23,1.16),1.1);
          for(let k=0;k<5;k++)glow(gem(edge,cream,.84*sin(k*1.257),.79+.24*sin(k*3),.84*cos(k*1.257),.061,.148));
          pans.push({flower,dot,edge});
        }
        const patch=at(changing,3);flowerbed(patch,0,0,0x696ee0);
        const lamp=at(changing,4);pole(lamp,wood,0,.849,0,.092,1.72);
        const light=glow(ball(lamp,cream,0,1.906,0,.36,.496,.36));
        mesh(lamp,taper,pine,0,2.361,0,.471,.22,.47);hoop(lamp,honey,1.931,.371);
        for(let j=0;j<18;j++)fire.push(glow(ball(changing,honey,0,0,0,.057),1.7));
        animate=t=>{
          pans.forEach(({flower,dot,edge},j)=>{
            const on=s.note===j;
            edge.visible=on;edge.rotation.y=t*1.7;flower.position.y=on?.283:0;dot.position.y=on?.649:.311;
            dot.material.emissiveIntensity=on?2:.12;
          });
          light.material.emissiveIntensity=s.stage===2?2:.14;
          const a=s.stage===2?q[4]:s.ready?g:q[3];
          fire.forEach((m,j)=>{
            const k=j*2.4+t*(.74+.023*j),r=(1-.63*s.glow)*(.79+.54*sin(j));
            m.position.set(a.x-p.x+r*sin(k),1.16+sin(k*2.4)*.63+(s.stage===2?.67:0),a.z-p.z+r*cos(k));
            m.visible=s.stage>0;
          });
        };
      }
      // The hero sees a different local animal even before the event starts.
      const localAnimal=[2,3,5].includes(i)?null:animal(actors,critters[i],i===6?1.14:.95);
      bake(fixed);
      fixed.traverse(n=>n.layers.set(2));
      return {root,paint(t){
        chimney(t);
        first.visible=s.stage===0;second.visible=s.stage===1;after.visible=s.stage===2;
        people.forEach(f=>f(t));
        pets.forEach((f,j)=>{
          const a=s.animals[j];
          const lift=i===0?(s.stage===1?a.lift||1.63:1.3+.12*sin(3*t)):i===5&&s.stage===1?.116+.089*sin(5.3*t):0;
          if(i===0&&s.stage!==1){a.x=p.x+3.96+sin(t*.85);a.z=p.z-7.07+.67*cos(t*.85);a.yaw=t*.85+1.57;}
          f(a,t+.53*j,lift);
        });
        if(localAnimal)localAnimal(s.visitor,t,s.visitor.altitude);
        bearing.visible=d.active===s&&s.stage!==2&&!!s.focus;
        if(bearing.visible)place(bearing,s.focus,1.65+.127*sin(t*4.14));
        animate(t);
      }};
    }
    function workplace(p){
      const i=p.i,root=node(scene,p.x,T.floor(p.x,p.z),p.z);
      const sockets=[[0,4.56,-.43],[0,2.23,-.99],[0,2.31,-.84],[0,2.83,-.88],
        [.94,6.32,-.47],[1.25,3.16,-.74],[0,6.55,-1.81],[0,4.41,-1.16]];
      prop(root,p.yard,0,0,0,1);
      const gear=prop(root,'Gear'+W.styles[i],...sockets[i],1);
      const sides=node(root),stock=node(root,2.17,0,.65),blooms=node(root);
      for(const d of [-1,1]){
        const x=d*3.44;
        if(i===0){
          prop(sides,'Basket',x,.008,-1.04,1.14);
          for(let j=0;j<3;j++)prop(blooms,'Apple',x+.14*sin(j*2.09),.48,-1+.16*cos(j*2.09),.75);
        }
        if(i===1){
          prop(sides,'Hedge',x,.02,-1.74,.832);
          for(let k=0;k<7;k++)ball(sides,k%2?red:clay,x+.39*cos(k*2.3),.029,-.63+.48*sin(k*2.3),.113,.023,.061).rotation.y=k;
        }
        if(i===2){
          for(let j=0;j<3;j++)prop(sides,'Rush',x+.41*sin(j*2),-.014,-1.12-j*.57,1.43);
          pole(sides,wood,2.35*d,.35,-.18,.106,.89);
          for(let j=0;j<3;j++)pole(sides,cream,2.35*d,.68+.044*j,-.18,.129,.036);
        }
        if(i===3)prop(sides,'Hay',x,0,-.07,.84);
        if(i===4){
          for(let j=0;j<3;j++)gem(sides,honey,x-.24*d,.14,.23*j,.14,.28+.135*j,.11);
          prop(sides,'Verge',x,.01,-.49,.81);
          // A collapsed spur ends at the shaft, with one buckled rail.
          for(let k=0;k<5;k++)box(sides,wood,x,.037,-2.42+.46*k,1.24,.095,.18).rotation.y=.08*sin(k);
          for(const a of [-1,1])box(sides,0x54505c,x+.384*a,.116,-1.58,.105,.106,a===d?1.62:2.27).rotation.x=a===d?-.087:0;
        }
        if(i===5)for(let j=0;j<4;j++)prop(sides,'Mushroom',x+.45*cos(j*2),.02,-.2-j*.41,1.29-.17*j);
        if(i===6)prop(sides,'Stratum2',x,0,-.31,.74);
        if(i===7)for(let j=0;j<9;j++){
          const u=d*(1.9+.83*(1+sin(2.41*j))),v=-.76-1.04*cos(2.41*j);
          bloom(sides,u,.132,v,j%3?iris:blue,.83);
          if(j%2===0)glow(ball(blooms,cream,u,.237,v,.042),.82);
        }
      }
      const flag=node(root,-2.33,0,.61);
      pole(flag,wood,0,1.08,0,.048,2.24);
      game.weave.panel(flag,.38,1.86,0,.76,.47,dyes[i]);
      const produce=['Honey','PropLetter','Basket','Bell','Crate','Mushroom','Cup','Posy'][i];
      // Unpacked goods sit inside the crate. Keep the centre line clear.
      prop(stock,'Crate',0,0,0,.89);
      if(i===4){
        for(let j=-1;j<=1;j++)gem(stock,honey,.19*j,.64,.03,.13,j?.26:.39,.153);
      }else if(i===2){
        prop(stock,'Trout',0,.74,0,.68).rotation.y=1.44;
      }else for(let j=-1;j<=1;j++)prop(stock,produce,j*.234,.69,.036,j?.49:.58);
      // Short boardwalk planks interrupt the reeds. The matching contact
      // surface is shared by the goose, customers and returning porters.
      if(i===2){
        for(let j=0;j<15;j++){
          const z=-3.22+.388*j,w=6.32+.12*cos(j*4.7);
          box(sides,[0xab6e43,0xbc8658,0xb4774c][j%3],0,.048,z,w,.164,.371);
          for(const d of [-1,1])pole(sides,bark,2.86*d,.133,z,.032,.013);
        }
        for(const o of [flag,stock])o.position.y+=.13;
        for(const d of [-1,1]){
          for(const z of [-3.21,-.28,2.07]){
            pole(sides,bark,3*d,.328,z,.132,.93);
            pole(sides,wood,3*d,.81,z,.147,.085);
            pole(sides,cream,3*d,.628,z,.14,.071);
          }
          for(const z of [-3.21,-.28]){
            const span=z< -1?2.93:2.35;
            for(let j=0;j<4;j++){
              const pt=k=>[3*d,.64-.21*sin(PI*k/4),z+k*span/4];
              cord(sides,pt(j),pt(j+1),.035,0xe3b87d);
            }
          }
        }
      }
      // Lit windows and moving reflections are reserved for dusk or a working yard.
      const night=node(root),stars=[];
      if(i===1||i===2||i===5){
        for(const d of [-1,1]){
          const lantern=node(sides,d*1.83,2.59,-.62);
          cord(lantern,[0,0,0],[0,.51,0],.023,bark);
          pole(lantern,bark,0,.124,0,.143,.084);
          pole(lantern,bark,0,-.183,0,.108,.067);
          pole(lantern,0xf6bf6a,0,-.024,0,.108,.238);
          glow(ball(night,honey,d*1.83,2.56,-.62,.119,.133,.119),1.04);
        }
      }
      if(i===7){
        for(let j=0;j<12;j++){
          const x=(j%2?1:-1)*(2.78+.87*cos(j*4.71)),z=.76+1.12*sin(j*2.346);
          stars.push(glow(ball(night,j%3?ice:cream,x,.29,z,.043),1.6));
        }
      }
      if(i===6){
        for(const d of [-1,1]){
          const post=node(sides,2.28*d,0,-.61);
          box(post,bark,0,.63,0,.48,1.21,.45);
          box(post,wood,0,1.18,0,.66,.095,.62);
          pole(post,wood,0,1.51,0,.18,.47);
          pole(post,white,0,1.82,0,.28,.16);
          glow(ball(night,honey,2.28*d,1.49,-.61,.209,.224,.209),1.18);
        }
      }
      bake(sides);bake(flag);root.traverse(m=>m.layers.set(2));
      let phase=0,last=null;
      return {root,draw(t){
        const done=e.lit.has(p.id),job=game.life.neighbours?.routes[i];
        stock.visible=!!job?.delivered;flag.visible=done;
        const evening=game.life.clock>323||game.life.clock<39;
        night.visible=evening||i===7&&done;
        blooms.visible=i===7&&evening||done||!!job?.rounds;
        if(night.visible)for(const [j,m] of stars.entries()){
          m.position.y=.71+.46*sin(t*.83+j);
          m.scale.setScalar(.021+.018*(1+cos(t*2.05+j*1.51)));
        }
        const dt=last===null?0:T.clamp(t-last,0,.12);last=t;
        phase+=dt*(done||job?.delivered?1.33:.33);
        const gust=T.dist(p,g)<5?game.life.flap*.33+g.honk*.17:0;
        if(i===0)gear.rotation.z=phase;
        if(i===1){gear.position.x=1.48*sin(phase);gear.rotation.z=.086*cos(phase);}
        if(i===2){gear.rotation.z=.091*sin(t*2)+gust*sin(t*9);gear.rotation.y=.25*sin(phase);}
        if(i===3||i===5)gear.rotation.z=(.14+gust)*sin(phase*3.3);
        if(i===4)gear.rotation.z=.23*sin(t*1.62);
        if(i===6)gear.rotation.y=.46*sin(2.54*t)+.18*cos(1.63*t);
        if(i===7){gear.rotation.z=phase*.41;gear.rotation.y=.61*sin(phase*.51);}
      }};
    }
    function outpost(p){
      if(p.yard)return workplace(p);
      const root=node(scene,p.x,T.floor(p.x,p.z),p.z);
      const o=node(root),motion=node(root),i=p.i,c=dyes[i],k=p.slot;
      const good=['Honey','PropLetter','Basket','Bell','Crate','Mushroom','Cup','Posy'][i];
      const yard=k===0?['Rail','Posy','Rush','Hay','Crate','Mushroom','Lantern','Posy'][i]:'Verge';
      const light=glow(ball(root,cream,0,3.7,-1.51,.168),.48);
      const pet=animal(node(root,-p.x,-root.position.y,-p.z),i===2?'Egret':i===3?'Sheep':critters[i],i===0?1.24:1);
      for(const sign of [-1,1]){
        prop(o,yard,sign*3.83,0,-1.19,1.12);
        prop(o,i===6?'Lantern':i===2?'Rush':'Hedge',sign*3.24,0,-2.63,.87);
      }
      const crest=(x,y,z,size)=>prop(o,'Crest'+W.styles[i],x,y,z,size);
      if(p.frame==='gate'){
        prop(o,'Bower',0,0,0,1);
        crest(0,3.78,1.032,.914);
        for(const sign of [-1,1]){
          if(i===6||i===4){
            for(let j=0;j<4;j++)gem(o,i===6?ice:honey,sign*(2.34+.29*j),.7,-.42,.39,1.21+.83*sin(j)).rotation.z=-sign*.18*j;
          }else prop(o,good,sign*2.58,0,-.39,1.07);
        }
        for(let j=-4;j<=4;j++){
          const m=node(o,.396*j,3.31,0);
          if(p.task==='run')box(m,j%2?c:cream,0,-.23,0,.388,.43,.048);
          else if(i===7)pole(m,j%2?honey:iris,0,-.48,0,.074,.81+.231*cos(j));
          else if(!(j%2))prop(m,'Bell',0,-.67,0,1.18);
        }
        light.position.set(0,4.458,0);
        if(i===1)prop(o,'WatchDial',0,.01,-3.41,.793);
        if(i===2)prop(o,'Basket',2.98,0,.52,1.14);
      }else if(p.frame==='mill'){
        const size=.757;
        prop(o,'WatchMill',0,0,-3.08,size);
        motion.position.set(0,4.571*size,-3.08+2.469*size);
        prop(motion,'Rotor',0,0,0,size);
        crest(0,4.571*size,motion.position.z+.26,.518);
        prop(o,good,-1.88,0,-1.22,1.44);
        light.position.set(0,6.536,-3.08);
      }else if(p.frame==='stall'){
        prop(o,'Stall',0,0,-2.32,1.44);
        prop(o,'Bench',2.26,0,-1.31,.93).rotation.y=-.76;
        prop(o,'Crate',-2.43,0,-.09,1.12);
        for(let j=0;j<3;j++)prop(o,good,-2.72+j*.303,.931,-.09,.72);
        crest(0,2.893,-1.303,.83);
        if(i===1){
          for(const sign of [-1,1])cord(o,[sign*1.57,0,-.59],[sign*1.57,2.56,-.59],.076,wood);
          box(o,wood,0,2.46,-.59,3.39,.145,.13);
          for(let j=-2;j<=2;j++)prop(o,'PropLetter',j*.542,2.257,-.59,1.3).rotation.z=.17*j;
        }
        if(i===6)prop(o,'Oven',-2.19,0,-2.351,.79);
        if(i===2){
          for(let j=0;j<5;j++)for(const sign of [-1,1]){
            cord(o,[-1.29+j*.462,1.44,-1.44],[-1.29+j*.462+sign*.548,.426,-1.44],.021,cream);
          }
        }
        light.position.set(0,3.488,-2.38);
      }else{
        for(let j=0;j<7;j++){
          const x=3.05*cos(j*PI/6),z=-2.57*sin(j*PI/6);
          if(i===2||i===5)prop(o,i===2?'Rush':'Mushroom',x,0,z,1.21);
          else flowerbed(o,x,z,j%2?cream:c);
        }
        prop(o,'Bower',0,0,-3.12,.887);
        crest(0,3.347,-2.181,.87);
        prop(o,'Bench',0,0,-3.13,1);
        light.position.set(0,3.96,-3.12);
      }
      motion.traverse(m=>m.layers.set(2));
      bake(o);o.traverse(m=>m.layers.set(2));
      const pennant=node(root,-2.18,0,1.24);
      pole(pennant,wood,0,1.04,0,.052,2.13);
      game.weave.panel(pennant,.48,1.8,0,.96,.553,c);
      return {root,draw(t){
        const done=e.lit.has(p.id);
        pennant.visible=done;
        motion.rotation.z=t*(done?1.34:.19);
        light.material.emissiveIntensity=done?1.86:.31+.18*sin(t*4);
        const a=t*.83+p.x;
        const fly=[0,1,7].includes(i),r=done?1.14:1.85;
        pet({x:p.x+r*sin(a),z:p.z+1.9+.84*cos(a),speed:1,stride:a*5.11,yaw:a+PI/2},t,fly?1.21:0);
      }};
    }
    const citizens=new Map(),booths=new Map();
    const gifts=new Map();
    // Plank tops, rail joints and walking height follow one shallow arch.
    function buildFootbridge(){
      const q=W.reedBridge,o=node(scene,q.x,0,q.z),fixed=node(o),lanterns=[];
      const top=z=>W.archHeight(z),postSpan=q.span/4;
      for(let j=-20;j<20;j++){
        const gap=q.span/20,z=(j+.5)*gap;
        const board=box(fixed,[0xae7447,0xc58a56,0xb37a4b][(j+21)%3],0,top(z)-.085,z,2.98,.17,gap-.012);
        board.rotation.x=Math.atan2(top(z-gap/2)-top(z+gap/2),gap);
        for(const d of [-1,1])pole(fixed,bark,d*1.064,top(z),z,.031,.012);
      }
      for(const d of [-1,1]){
        const x=d*1.353;
        for(let j=-4;j<=4;j++){
          const z=j*postSpan,h=top(z),rim=abs(j)===4;
          pole(fixed,bark,x,(h-.89)/2,z,.112,h+2.05);
          pole(fixed,pine,x,h+.47,z,.146,.139);
          pole(fixed,wood,x,h+.617,z,.156,.093);
          if(j%2===0&&!rim){
            box(fixed,wood,0,h-.245,z,3.29,.23,.32);
            for(const k of [-1,1])cord(fixed,[x,-.22,z],[x,h-.21,z+1.27*k],.089,bark);
          }
          if(j<4){
            const end=z+postSpan,h2=top(end);
            for(const lift of [-.282,.48]){
              box(fixed,lift>0?0xb15230:bark,x,lift+(h+h2)/2,z+postSpan/2,.146,.15,Math.hypot(postSpan,h-h2)+.04)
                .rotation.x=Math.atan2(h-h2,postSpan);
            }
            for(let k=0;k<4;k++){
              const pt=v=>[x,h+.347+(h2-h)*v/4-.156*sin(v*PI/4),z+postSpan*v/4];
              cord(fixed,pt(k),pt(k+1),.024,0xe5c28d);
            }
          }
          if(rim||j===0){
            const lantern=node(fixed,x,h+.94,z);
            pole(lantern,bark,0,-.199,0,.16,.24);
            pole(lantern,bark,0,.234,0,.208,.093);
            ball(lantern,pine,0,.321,0,.286,.111,.286);
            ball(lantern,honey,0,.439,0,.061);
            lanterns.push(glow(ball(o,0xffce75,x,h+.989,z,.163,.198,.163)));
          }
        }
      }
      bake(fixed);
      return {o,draw(t){
        for(const lamp of lanterns)lamp.material.emissiveIntensity=game.life.clock>326||game.life.clock<39?1.32+.08*cos(2*t):.08;
      }};
    }
    let footbridge;
    function drawStreets(p,t){
      let veil=0;
      for(const n of citizens.values())n.o.visible=false;
      for(const m of booths.values())m.root.visible=false;
      for(const m of gifts.values())m.visible=false;
      const hub=d.street;
      if(footbridge)footbridge.o.visible=false;
      if(hub?.b.i===2&&T.dist(W.reedBridge,p)<53){
        footbridge??=buildFootbridge();
        footbridge.o.visible=true;footbridge.draw(t);
      }
      if(!hub)return 0;
      const {b}=hub;
      const r=game.neighbours.routes[b.i];
      if(game.neighbours.present(r)&&T.dist(r.door,p)<26){
        if(!gifts.has(r)){
          const {x,z}=r.door,parcel=node(scene,x,game.map.footing(x,z),z);
          prop(parcel,'Basket',0,0,0,1.02);
          prop(parcel,['Honey','PropLetter','Trout','Cheese','Nut','Mushroom','PropBread','Posy'][b.i],0,.34,.05,.81);
          for(const d of [-1,1]){
            const tip=game.weave.panel(parcel,.19,.56,.32,.108,.36,red,'stripe',honey);
            tip.rotation.set(-.26,0,.47*d);
          }
          gifts.set(r,parcel);
        }
        gifts.get(r).visible=true;
      }
      for(const stop of b.stops){
        const r=T.dist(p,stop);
        if(r>(stop.yard?55:38))continue;
        if(!booths.has(stop))booths.set(stop,outpost(stop));
        const m=booths.get(stop);
        m.root.visible=true;m.draw(t);
        veil=max(veil,1-T.smooth(4,9,r));
      }
      for(const n of hub.neighbours.concat(hub.fauna)){
        const r=T.dist(p,n);
        if(r>(mobile?19:26))continue;
        if(!citizens.has(n)){
          const o=node(scene);
          const f=n.cargo?inhabitant(o,n,d.all[b.i]):animal(o,n.key,.96);
          citizens.set(n,{o,f});
        }
        const m=citizens.get(n);
        m.o.visible=true;
        if(n.cargo)m.f(t+n.phase);
        else m.f(n,t,n.altitude||0);
      }
      return veil;
    }
    function wayside(i){
      const root=node(scene),ground=node(root),fixed=node(ground),moving=node(ground);
      const fauna=animal(root,i===2?'Egret':i===3?'Sheep':critters[i],i===0?1.44:1);
      if(i===0||i===7)flowerbed(fixed,0,0,i?iris:honey);
      let letter;
      if(i===1){
        for(let j=0;j<8;j++)ball(fixed,j%2?red:clay,.65*sin(j*2.41),.031,.59*cos(j*2.41),.249,.041,.158).rotation.y=j;
        letter=prop(moving,'PropLetter',0,.67,0,1.08);
      }
      if(i===2){prop(fixed,'Rush',-.49,0,0,1.42);prop(fixed,'Rush',.63,0,.29,1.16);}
      if(i===3){prop(fixed,'Hay',-.54,0,-.47,.75);ball(fixed,cream,0,.22,.45,.26);}
      if(i===4)for(let j=-1;j<=1;j++)gem(fixed,j?honey:0xe68a2b,j*.398,.26,0,.39,j?.7:1.02).rotation.z=-j*.31;
      if(i===5){prop(fixed,'Mushroom',-.59,.013,-.24,1.24);prop(fixed,'Nut',0,.04,0,1.47);}
      if(i===6)for(let j=-2;j<=2;j++)ball(fixed,0x73999f,j*.36,.026,j%2*.31,.101,.041,.163);
      bake(fixed);
      return {root,paint(site,t){
        const {x,z}=site;ground.position.set(x,T.floor(x,z),z);
        const a=d.traces.get(site.id);
        if(letter)letter.visible=!e.lit.has(site.id);
        moving.position.y=sin(t*2.31)*.113;
        if(a)fauna(a,t,a.altitude);
        else root.visible=false;
      }};
    }
    const returnees=T.returnView(scene,game,kit,{animal,inhabitant,critters,dyes},mobile);
    const fieldwork=T.journeyView(scene,game,kit,{animal,inhabitant});
    return (p,t)=>{
      returnees(t);fieldwork(t);
      const s=d.view;
      for(const [k,h] of lodges)h.root.visible=s?.i===k;
      if(s){
        if(!lodges.has(s.i))lodges.set(s.i,haven(s));
        lodges.get(s.i).paint(t);
      }
      for(const m of encounters.values())m.root.visible=false;
      const use=new Map();
      for(const site of e.near){
        if(!W.traces.includes(site.kind)||T.dist(p,site)>31)continue;
        const n=use.get(site.i)||0;use.set(site.i,n+1);
        const key=n*8+site.i;
        if(!encounters.has(key))encounters.set(key,wayside(site.i));
        const m=encounters.get(key);
        m.root.visible=true;m.paint(site,t);
      }
      for(const m of friends.values())m.o.visible=false;
      for(const [i,a] of [[d.buddy,d.friend],[game.home.invite,game.home.visitor]]){
        if(!a)continue;
        if(!friends.has(i)){
          const o=node(scene);friends.set(i,{o,f:animal(o,critters[i],i===0?1.2:.86)});
        }
        const {o,f}=friends.get(i);o.visible=true;
        const answer=(a.nod||0)/.59;
        const greet=sin(PI*min(1,max(0,((a.hello||0)-.56)/1.22)));
        const hop=sin(PI*answer)+greet;
        const flying=[0,1,7].includes(i);
        f(a,t,flying?1.27+.27*sin(t*2.41)+.24*hop:(i===2?.061:.19)*hop);
        const body=o.children[0];
        body.rotation.z=.17*hop*sin(t*8);
        body.rotation.x=.16*hop*cos(t*8);
      }
      const veil=drawStreets(p,t);
      return s&&T.dist(s.point(...s.p.lodge),p)<6?1:veil;
    };
  };
})(globalThis.Trail,THREE);
