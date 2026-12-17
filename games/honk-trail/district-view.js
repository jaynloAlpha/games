// Workshop props share the valley's meshes. Moving parts stay separate, while
// stationary, single-colour pieces are joined once when the player visits.
(function(T,G){
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math,W=T.wild;
  const honey=0xffb536,cream=0xffedc1,white=0xfff7e6,clay=0xcd673a,wood=0x915433,bark=0x583935,
    pine=0x256761,red=0xdc4234,blue=0x3885bb,iris=0x7762bc,pink=0xe97f92,ice=0x9cdeef,leaf=0x6c9938;
  const dyes=[honey,red,0x399692,pink,0xc27a39,pine,blue,iris];
  const critters=['Bee','Bird','Duck','Dog','Lizard','Squirrel','Rabbit','Butterfly'];
  function bake(root){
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
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
    for(const o of fixed)o.removeFromParent();
  }
  T.districtView=function(scene,game,kit,mobile){
    const {ball,box,node,prop,pole,hoop,cord,mesh,ring,taper,stone}=kit;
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
    function animal(o,key,size=1){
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
      }else if(key==='Egret'){
        for(const side of [-1,1])feet.push(pole(m,bark,.097*side,.34,0,.026,.69));
        ball(m,white,0,.73,0,.24,.25,.499);
        for(let j=0;j<7;j++)ball(m,white,0,.82+j*.095,.264+.091*sin(j*.92),.109,.147,.109);
        head=node(m,0,1.47,.26);
        ball(head,white,0,0,0,.159,.15,.209);ball(head,honey,0,-.02,.295,.066,.052,.26);
        for(const side of [-1,1])ball(head,bark,side*.121,.043,.105,.03);
      }else{
        const body=prop(m,key,0,0,0,1),part=id=>body.getObjectByName(key+id);
        head=part('Head');tail=part('Tail');
        for(let k=0;k<4;k++)feet.push(part('Foot'+k));
        for(const side of ['L','R'])wings.push(part((key==='Bird'?'Wing':'')+side));
      }
      return (a,t,lift=0)=>{
        const walk=min(1,(a.speed||0)*1.47),beat=sin(a.stride||0)*walk;
        const fly=key==='Bee'||key==='Butterfly'||key==='Bird'&&lift>.12;
        m.position.set(a.x,T.floor(a.x,a.z)+lift+(fly?.073*sin(t*4.46):key==='Duck'&&T.wet(a.x,a.z)?-.142+.017*sin(3*t):abs(beat)*(key==='Rabbit'?.168:.043)),a.z);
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
      const item=n.cargo||[['Honey','Posy'],['PropLetter','Camera'],['Rod','Basket'],['Bell','Nut'],
        ['Lantern','Hoe'],['Mushroom','Basket'],['Cup','RollingPin'],['Posy','Bell']][s.i][n.shift];
      const tool=prop(arms[0],item,0,-.485,.046,item==='Rod'?.63:.73);
      tool.rotation.x=1;
      const smile=bone('Smile');
      return t=>{
        const step=sin(n.stride)*min(1,n.speed||0);
        m.position.set(n.x,T.floor(n.x,n.z)+.046*abs(step)+s.cheer*.079*abs(sin(t*8)),n.z);m.rotation.y=n.yaw;
        chest.rotation.x=n.work?.14+.071*sin(3.43*t):.042*abs(step);
        chest.rotation.z=.049*step;
        face.rotation.x=.08+.076*sin(t*2.16);face.rotation.y=.167*sin(t*1.41+n.shift);
        eyes.scale.y=min(1,.11+abs((t+n.shift)%4.1-.2)*13);
        smile.visible=n.react<.87;bone('Gasp').visible=!smile.visible;
        for(let j=0;j<2;j++){
          legs[j].rotation.x=(j?1:-1)*step*.55;
          arms[j].rotation.x=j?(n.wave?-2.59+.24*sin(t*10):-.22-.59*step):-.98+.17*sin(t*2.7);
          arms[j].rotation.z=j?(n.wave?.64+.26*sin(t*10):.143):-.26;
        }
      };
    }
    function roof(o,x,z,c,h=2.18){
      for(const k of [-1,1]){
        box(o,c,x,h+.33,z+k*.681,3.93,.18,1.69).rotation.x=k*.51;
        box(o,bark,x,h-.082,z+k*1.395,4.03,.164,.176);
        for(let j=-6;j<=6;j++)box(o,c,x+j*.306,h+.431,z+k*.694,.092,.099,1.688).rotation.x=k*.51;
      }
      box(o,bark,x,h+.851,z,4.14,.16,.184);
    }
    function house(o,i){
      const [x,z]=W.havens[i].lodge,hut=node(o,x,0,z),c=dyes[i];
      if(i!==7&&i!==5)for(const side of [-1,1])for(const z of [-.92,.96]){
        pole(hut,wood,side*1.42,1.21,z,.111,2.49);
        pole(hut,bark,side*1.42,.172,z,.151,.39);
      }
      if(i===4){
        for(const j of [-1,1])cord(hut,[1.44*j,0,-.7],[-1.44*j,2.6,-.7],.094,wood);
        box(hut,bark,0,2.54,.98,3.51,.26,.341);
        pole(hut,bark,0,1.98,1.13,.036,1.22);
        gem(hut,honey,0,1.1,1.11,.537,.851);hoop(hut,wood,1.14,.53).position.z=1.11;
        prop(hut,'Crate',-1.16,0,1.22,.7);
      }else if(i===7){
        box(hut,pine,0,.32,0,3,.64,2);
        ball(hut,0x4984a0,0,.64,0,1.61,2.54,1.28);
        for(let j=0;j<12;j++){
          const rail=node(hut);rail.rotation.y=j*PI/6;
          const m=mesh(rail,ring,honey,0,.66,0,1.649,2.58,.3);
          m.scale.x=1.65-.335*abs(sin(j*PI/6));
          if(j%2===0)ball(rail,cream,1.11,2.1,0,.092);
        }
        ball(hut,honey,0,3.31,0,.214);box(hut,bark,0,.99,1.24,.87,1.74,.211);
        box(hut,0x72bcc2,0,1.21,1.36,.61,.83,.093);
      }else if(i===5){
        for(const k of [-1,1]){
          box(hut,pine,k*.902,1.497,0,3.61,.172,3.29).rotation.z=-k*1.02;
          cord(hut,[1.8*k,0,1.58],[0,3.08,1.58],.098,wood);
        }
        box(hut,bark,0,.84,0,1.42,1.68,2);
        prop(hut,'Lantern',-1.66,0,1.52,.91);
      }else{
        const open=i===2||i===0;
        for(let k=0;k<8;k++){
          box(hut,open?wood:i===6?0x9f6d49:i===3?0xae4838:cream,0,.165+.27*k,open?-.881:0,2.84,.28,open?.186:1.93);
        }
        roof(hut,0,0,i===6?0xe4f5fc:i===2?0x9c7446:i===1?pine:i===3?0x5d7880:0xd4862c);
        if(open){
          for(let j=-3;j<=3;j++)box(hut,0xb57b43,j*.461,.065,.28,.455,.188,2.76);
          box(hut,wood,0,.91,.31,2.73,.153,.84);
          for(let j=-1;j<=1;j++)prop(hut,i===0?'Honey':'Basket',j*.83,1,.26,1.1);
          if(i===2)prop(hut,'Rod',1.27,.3,1.23,1.33);
        }else{
          box(hut,bark,-.51,.94,1.04,1.04,1.88,.13);
          for(let j=0;j<4;j++)box(hut,i===6?red:wood,-.84+.22*j,.869,1.13,.199,1.66,.059);
          ball(hut,honey,-.22,.84,1.19,.059);
          box(hut,wood,.71,1.21,1.051,1.074,1.069,.178);
          for(const x of [.489,.931])for(const y of [.991,1.433])glow(box(hut,0xffce73,x,y,1.15,.353,.352,.063),.35);
          box(hut,wood,.712,.687,1.184,1.21,.11,.36);
          if(i===6)box(hut,bark,.92,2.98,-.41,.51,1.57,.45);
          if(i===1)prop(hut,'PropLetter',-.51,1.28,1.24,.84);
        }
      }
      for(let j=0;j<3;j++)box(hut,0xbd995f,-.34,.037,1.56+.38*j,1.51,.085,.342);
      if(i!==6&&i!==4)prop(hut,'Posy',1.61,.015,1.37,1.19);
      prop(hut,i===3?'Hay':'Crate',-1.55,.012,1.45,.84);
    }

    function surrounds(o,p){
      const i=p.i,rand=W.random(i,12,888),[u,v]=p.lodge;
      // Keep the playable space open. Clumps sit on an arc, with gaps at
      // the path and around each workshop, instead of a uniform enclosure.
      if(i===0||i===3){
        for(let j=0;j<5;j++)prop(o,'Rail',1.69*j-(i?4.21:2.96),.01,-9.1,.87);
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
          const x=4.21+.77*j,z=-8.31+.48*j,h=1.48-j*.24;
          pole(o,bark,x,.71,z,.105,1.45);
          for(let k=0;k<3;k++){
            const r=.96-.19*k,y=h+k*.61;
            mesh(o,taper,pine,x,y,z,r,.69,r);
            mesh(o,taper,0xf5faff,x,y+.114,z,r*1.04,.54,r*1.04);
          }
          ball(o,white,x,h+1.61,z,.439,.362,.439);
        }
      }
      for(let j=0;j<19;j++){
        const a=-2.2+(j+rand()*.7)*.242,r=7.39+.82*rand();
        const x=r*sin(a),z=-3.2-5.93*cos(a)+rand()*.73;
        if(abs(x-u)<2.44&&abs(z-v)<2.09||Math.hypot(x,z)>10.68)continue;
        const patch=node(o,x,0,z);patch.rotation.y=rand()*PI;
        if(i===4){
          const h=.59+rand()*(z< -6?1.72:.57);
          mesh(patch,stone,j%3?0xb17b5a:0x955731,0,.19,0,1.16,h,.92);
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
      house(fixed,i);
      surrounds(fixed,p);
      const people=s.people.map(n=>inhabitant(actors,n,s));
      const pets=s.animals.map(a=>animal(actors,a.key,a.key==='Duck'?.94:1));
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
          box(hive,pine,0,1.217,0,1.102,.17,1.04);box(hive,bark,0,.59,.46,.368,.091,.041);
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
          pole(m,wood,0,.788,0,.048,1.71);box(m,j===4?red:cream,.29,1.421,0,.673,.394,.074);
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
      const home=i===6?s.point(5.97,-2.21):s.point(p.lodge[0]>0?-5.37:5.32,-7.12);
      bake(fixed);
      fixed.traverse(n=>n.layers.set(2));
      return {root,paint(t){
        first.visible=s.stage===0;second.visible=s.stage===1;after.visible=s.stage===2;
        people.forEach(f=>f(t));
        pets.forEach((f,j)=>{
          const a=s.animals[j];
          const lift=i===0?(s.stage===1?a.lift||1.63:1.3+.12*sin(3*t)):i===5&&s.stage===1?.116+.089*sin(5.3*t):0;
          if(i===0&&s.stage!==1){a.x=p.x+3.96+sin(t*.85);a.z=p.z-7.07+.67*cos(t*.85);a.yaw=t*.85+1.57;}
          f(a,t+.53*j,lift);
        });
        const stop=g.honk>.21&&T.dist(g,home)<5;
        const orbit=t*.593,a={x:home.x+sin(orbit)*1.13,z:home.z+.68*cos(orbit),yaw:orbit+PI/2,speed:.79,stride:4.47*orbit};
        if(localAnimal)localAnimal(a,t,(i===0||i===1||i===7?1.151+.17*sin(orbit*4.73):0)+(stop?.24:0));
        bearing.visible=d.active===s&&s.stage!==2&&!!s.focus;
        if(bearing.visible)place(bearing,s.focus,1.65+.127*sin(t*4.14));
        animate(t);
      }};
    }
    function outpost(p){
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
      const gate=p.task==='run'||p.task==='call',mill=p.task==='wing'&&i!==7;
      if(gate){
        for(const sign of [-1,1]){
          pole(o,bark,sign*2,1.79,0,.154,3.62);
          for(let j=0;j<4;j++)pole(o,j%2?c:cream,sign*2,2.71+.21*j,0,.184,.18);
          if(i===6||i===4){
            for(let j=0;j<4;j++)gem(o,i===6?ice:honey,sign*(1.54+.31*j),.7,-.28,.54,1.21+.83*sin(j)).rotation.z=-sign*.18*j;
          }else prop(o,good,sign*2.58,0,-.39,1.07);
        }
        box(o,wood,0,3.47,0,4.84,.225,.42);
        for(let j=-4;j<=4;j++){
          const m=node(o,.42*j,3.31,0);
          if(p.task==='run')box(m,j%2?c:cream,0,-.23,0,.401,.43,.048);
          else if(i===7)pole(m,j%2?honey:iris,0,-.48,0,.074,.81+.231*cos(j));
          else if(!(j%2))prop(m,'Bell',0,-.67,0,1.18);
        }
        light.position.set(0,3.84,0);
        if(i===1){prop(o,'Clock',0,.01,-3.41,.73);}
        if(i===2)prop(o,'Basket',2.98,0,.52,1.14);
      }else if(mill){
        motion.position.set(0,3.07,-1.2);
        mesh(o,taper,i===4?bark:cream,0,1.61,-2.28,1.12,3.34,1.12);
        mesh(o,taper,c,0,3.76,-2.28,1.09,1.28,1.09);
        ball(motion,honey,0,0,.11,.29);
        for(let j=0;j<4;j++){
          const w=node(motion);w.rotation.z=j*PI*.5;
          box(w,wood,0,1.26,0,.096,2.64,.108);
          for(let l=0;l<5;l++)box(w,l%2?c:cream,.274,.79+l*.356,0,.553,.331,.082);
        }
        prop(o,good,-1.88,0,-1.22,1.44);
        light.position.set(0,4.55,-2.28);
      }else if(p.task==='use'||i===1){
        prop(o,'Stall',0,0,-2.32,1.44);
        prop(o,'Bench',2.26,0,-1.31,.93).rotation.y=-.76;
        prop(o,'Crate',-2.43,0,-.09,1.12);
        for(let j=0;j<3;j++)prop(o,good,-2.72+j*.303,.997,-.09,.72);
        if(i===1){
          for(const sign of [-1,1])cord(o,[sign*1.57,0,-.59],[sign*1.57,2.56,-.59],.076,wood);
          box(o,wood,0,2.46,-.59,3.39,.145,.13);
        }
        light.position.set(0,3.38,-2.38);
      }else{
        for(let j=0;j<7;j++){
          const x=3.05*cos(j*PI/6),z=-2.57*sin(j*PI/6);
          if(i===2||i===5)prop(o,i===2?'Rush':'Mushroom',x,0,z,1.21);
          else flowerbed(o,x,z,j%2?cream:c);
        }
        if(i===2||i===5||k===2){
          roof(o,0,-3.12,c,2.47);
          for(const sign of [-1,1])pole(o,wood,sign*1.57,1.21,-2.65,.093,2.51);
          prop(o,'Bench',0,0,-3.13,1);
        }
        light.position.set(0,2.14,-1.56);
      }
      bake(o);o.traverse(m=>m.layers.set(2));
      const mark=hoop(root,honey,.062,1.59);
      const pennant=node(root,-2.18,0,1.24);
      pole(pennant,wood,0,1.04,0,.052,2.13);
      box(pennant,c,.48,1.8,0,1.01,.553,.062);
      ball(pennant,cream,.51,1.8,.045,.143,.144,.041);
      return {root,draw(t){
        const done=e.lit.has(p.id);
        mark.visible=!done;pennant.visible=done;
        motion.rotation.z=t*(done?1.34:.19);
        light.material.emissiveIntensity=done?1.86:.31+.18*sin(t*4);
        const a=t*.83+p.x;
        const fly=[0,1,7].includes(i),r=done?1.14:1.85;
        pet({x:p.x+r*sin(a),z:p.z+1.9+.84*cos(a),speed:1,stride:a*5.11,yaw:a+PI/2},t,fly?1.21:0);
      }};
    }
    const citizens=new Map(),booths=new Map();
    function drawStreets(p,t){
      let veil=0;
      for(const n of citizens.values())n.o.visible=false;
      for(const m of booths.values())m.root.visible=false;
      const hub=d.street;
      if(!hub)return 0;
      const {b}=hub;
      for(const stop of b.stops){
        const r=T.dist(p,stop);
        if(r>38)continue;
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
        else m.f(n,t,[0,1,7].includes(b.i)?1.08+.21*sin(2*t+n.phase):0);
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
        const a=t*.91+x,quiet=g.quiet||e.flight;
        const scare=!quiet?(1-T.smooth(1.1,3.3,T.dist(g,site)))*min(1,g.honk*2+(g.speed||0)*.102):0;
        const done=e.lit.has(site.id);
        if(letter)letter.visible=!done;
        const r=(done?2.29:.91)+scare*1.5;
        moving.position.y=sin(t*2.31)*.113;
        fauna({x:x+r*sin(a),z:z+.52*r*cos(a),yaw:PI/2+a,speed:1,stride:a*5.24},t,
          [0,1,7].includes(i)?1.1+scare+.29*sin(t*1.71):scare*.129);
      }};
    }
    return (p,t)=>{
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
      if(d.friend){
        const i=d.buddy;
        if(!friends.has(i)){
          const o=node(scene);friends.set(i,{o,f:animal(o,critters[i],i===0?1.2:.86)});
        }
        const {o,f}=friends.get(i);o.visible=true;
        f(d.friend,t,[0,1,7].includes(i)?1.27+.27*sin(t*2.41):0);
      }
      const veil=drawStreets(p,t);
      return s&&T.dist(s.point(...s.p.lodge),p)<6?1:veil;
    };
  };
})(globalThis.Trail,THREE);
