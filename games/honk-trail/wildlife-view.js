// Joint-local meshes, +Z forward. Each rigid part is baked once per species.
// Shoulder sweep folds the flight feathers back alongside the body at rest.
(function(T,G){
  'use strict';
  const {species,bugs,waders}=T.wildlife,{sin,cos,max,min,PI}=Math;
  const ink=0x242036,white=0xfff6db,coal=0x213044,red=0xe4492f,orange=0xff9434,gold=0xffcb35;
  // Mantle, breast, wing, patch, crown, beak, overall scale, tail length, bill, span.
  const plumage={
    oriole:[0xfcb718,gold,coal,gold,gold,0xf37248,1.08,.46,.22,.74],
    finch:[0x9c6437,white,ink,gold,white,0xf09c4a,.94,.33,.14,.57],
    magpie:[coal,white,0x194b6e,white,coal,ink,1.14,.78,.23,.84],
    robin:[0x886447,0xffeaaf,0x674631,0xc49762,0x8a6244,ink,.99,.33,.14,.61],
    pecker:[coal,white,ink,white,coal,coal,1.06,.5,.32,.66],
    egret:[white,white,0xf5f5eb,white,white,gold,1.08,.34,.56,1.17],
    king:[0x047eab,0xff8624,0x134b7a,0x44e1dd,0x148fb0,ink,.98,.28,.44,.63],
    swallow:[0x173350,white,0x192d4c,0x387299,coal,ink,.92,.74,.09,.94],
    quail:[0xb78353,0xffce88,0x935537,0xf1bc74,0x714732,coal,1.11,.2,.136,.57],
    hoopoe:[0xd78240,0xffca84,ink,white,0xe19a4d,ink,1.03,.49,.38,.78],
    kestrel:[0xb35129,0xffdb99,0x974427,coal,0x939591,gold,1.18,.62,.17,.99],
    pigeon:[0x8295aa,0xa5aebe,0x738ba2,coal,0x485676,0x79494c,1.11,.43,.14,.74],
    owl:[0x6c4732,0xf2bd7b,0x513a2b,0xb38759,0x845330,orange,1.31,.33,.1,.91],
    jay:[0x67a292,0xecdb46,0x185b9c,white,0x298ed5,ink,.95,.38,.14,.65],
    tit:[0x504552,white,0x403345,0xf19985,white,ink,.84,.73,.094,.58],
    grouse:[0xf4efe5,white,white,0x989fac,white,ink,1.2,.32,.149,.71],
    crane:[white,0xf7f0ea,white,ink,ink,0xa5a357,1.19,.41,.49,1.25],
    snowowl:[white,white,0xf8f4ec,0x75859d,white,ink,1.17,.32,.11,.94],
    sunbird:[0x0f7369,0xfbc83b,0x20637a,0x3ec3a4,0x138c86,ink,.88,.58,.35,.74]
  };
  const sphere=new G.SphereGeometry(1,12,9),cone=new G.CylinderGeometry(.14,1,1,10).rotateX(PI/2);
  const mats=new Map(),templates=new Map(),rigs=new WeakMap();
  function group(parent,name,x=0,y=0,z=0){
    const o=new G.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
  }
  function oval(o,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,geo=sphere){
    if(!mats.has(c))mats.set(c,new G.MeshLambertMaterial({color:new G.Color(c).convertSRGBToLinear()}));
    const m=new G.Mesh(geo,mats.get(c));o.add(m);
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);return m;
  }
  function bead(o,c,x,y,z,r){oval(o,c,x,y,z,r);}
  function eye(head,x,y,z,r,iris){
    const dx=Math.sign(x),edge=iris?.78:.24;
    if(iris)bead(head,iris,x,y,z,r*1.33);
    const u=x+dx*r*edge*.68,v=z+r*edge*.86;
    bead(head,ink,u,y,v,r);bead(head,0xffffff,u+dx*r*.53,y+r*.44,v+r*.677,r*.306);
  }
  function bird(root,id){
    const [back,belly,wing,patch,cap,bill,scale,length,beak,span]=plumage[id];
    const owl=id==='owl'||id==='snowowl',tall=waders.includes(id),short=id==='quail'||id==='grouse';
    const height=tall?(id==='egret'?.71:.88):owl?.383:short?.31:.333;
    const w=owl?.3:short?.281:tall?.235:.223,h=owl?.334:tall?.235:short?.242:.216,d=tall?.453:owl?.283:.332;
    root.scale.setScalar(scale);
    const chest=group(root,'chest',0,height),shell=group(chest,'mantle');
    oval(shell,back,0,0,-.024,w,h,d);
    oval(shell,belly,0,-.052,.069,w*.933,h*.858,d*.801);
    if(['kestrel','quail','owl','snowowl'].includes(id)){
      for(let j=-1;j<2;j++)for(const k of [0,1]){
        oval(shell,id==='snowowl'?0x8e98ab:0x794533,j*.083+(k?.023:0),-.05-.075*k,d*.983-.023*j*j-.037*k,.023,.041,.021,.22);
      }
    }
    const r=tall?.147:owl?.288:short?.179:id==='tit'?.24:.202;
    const neck=group(chest,'neck',0,tall?.09:.017,tall?.213:0);
    if(tall){
      const arc=new G.CatmullRomCurve3(Array.from({length:9},(_,j)=>new G.Vector3(0,.086*j,.084*sin(.67*j))));
      const tube=new G.TubeGeometry(arc,20,.085,12,false);
      const pos=tube.attributes.position;
      for(let k=0;k<pos.count;k++){
        const y=pos.getY(k),z=.084*sin(7.79*y),s=1.38-.57*T.smooth(0,.68,y);
        pos.setXYZ(k,pos.getX(k)*s,y,z+(pos.getZ(k)-z)*s);
      }
      tube.computeVertexNormals();
      oval(neck,id==='crane'?ink:white,0,0,0,1,1,1,0,0,0,tube);
    }
    const head=group(neck,'face',0,tall?.708:owl?.284:short?.139:.158,tall?-.043:owl?.066:.193);
    oval(head,cap,0,0,0,r,r*.956,r*1.01);
    if(id==='robin'||id==='swallow'||id==='sunbird'){
      oval(head,id==='robin'?0xf96726:id==='sunbird'?0xc51445:0xb43421,0,-.076,.107,.174,.15,.112);
    }
    if(id==='pigeon')oval(shell,0x177662,0,.047,.178,.195,.135,.167);
    if(id==='finch')oval(head,red,0,.013,.133,.15,.164,.105);
    if(id==='pecker'||id==='crane')oval(head,red,0,r*.816,-.01,r*.771,r*.329,r*.81);
    if(id==='king')for(let j=0;j<3;j++)oval(head,cap,0,.102+j*.028,-.149,.122-j*.026,.056,.19-j*.019,.23);
    if(id==='quail'){
      oval(head,0x3f2b29,0,-.044,.132,.142,.145,.069);
      oval(head,ink,0,.187,.075,.023,.158,.026,-.32);
      oval(head,ink,0,.305,.043,.057,.057,.109);
    }
    const crest=group(head,'crest',0,.129,-.076);
    if(id==='hoopoe'){
      for(let i=0;i<8;i++){
        const a=-1.16+.234*i;
        oval(crest,0xff9b38,0,.172*cos(a),.172*sin(a),.044,.19,.052,a);
        oval(crest,ink,0,.331*cos(a),.331*sin(a),.044,.069,.051,a);
      }
    }
    for(const sign of [-1,1]){
      if(owl){
        oval(head,id==='owl'?0xffdda1:white,sign*.121,-.018,.186,.148,.17,.099,0,sign*.21);
        if(id==='owl')oval(head,back,sign*.205,.188,-.017,.071,.167,.079,0,0,-sign*.47);
        eye(head,sign*.122,.013,.261,.062,id==='owl'?orange:gold);
        oval(head,id==='owl'?0x654429:0x9da6b3,sign*.124,.122,.263,.135,.023,.029,0,0,sign*.26);
      }else{
        const mask=['finch','oriole','jay','pecker','king','quail'].includes(id);
        if(mask)oval(head,id==='oriole'?ink:white,sign*r*.79,-.022,.043,r*.239,.083,.133,0,sign*.3);
        if(['oriole','jay','pecker','king','finch'].includes(id))
          oval(head,ink,sign*r*.76,.035,.022,.048,.044,r*.847,.033,sign*.21);
        if(id==='grouse'||id==='kestrel')oval(head,id==='grouse'?red:ink,sign*r*.704,.077,r*.573,.069,.034,.038,0,0,sign*.22);
        eye(head,sign*r*.683,r*.126,r*.733,tall?.032:.039,['kestrel','magpie','oriole','swallow','quail','pigeon','crane','pecker','sunbird'].includes(id)?gold:null);
      }
    }
    const billWidth=tall?.05:owl?.047:beak>.29?.038:.072;
    oval(head,bill,0,-.027,r*.87+beak*.45,billWidth,billWidth*.73,beak,owl?.57:.087,0,0,cone);
    const lower=group(head,'bill',0,-.034,r*.822);
    oval(lower,bill,0,-.021,beak*.437,billWidth*.831,billWidth*.445,beak*.879,.1,0,0,cone);
    if(['sunbird','hoopoe','kestrel'].includes(id))oval(head,ink,0,-.077,r*.87+beak*.94,.024,.021,.108,id==='kestrel'?1.28:.65,0,0,cone);
    const tail=group(chest,'train',0,.022,-d*.57);
    const fork=id==='swallow'||id==='sunbird';
    for(let j=-1;j<=1;j++){
      const l=length*(j===0&&fork?.4:j&&id==='tit'?.74:1);
      oval(tail,id==='crane'||id==='grouse'?ink:wing,j*(fork?.109:.062),0,-l*.45,fork?.046:.076,.039,l*.57,0,j*(fork?-.29:-.108));
      if(id==='kestrel'||id==='hoopoe'||id==='finch')oval(tail,patch,.07*j,.009,-l*.81,.063,.04,.047);
    }
    for(const sign of [-1,1]){
      const side=sign===1?'R':'L';
      const shoulder=group(chest,'wing'+side,sign*w*.823,.044,.105);
      oval(shoulder,wing,sign*span*.275,0,-.047,span*.333,.084,.186,0,sign*.133);
      const tip=group(shoulder,'tip'+side,sign*span*.416,0,-.062);
      const count=id==='swallow'?3:5;
      for(let i=0;i<count;i++){
        const long=span*(.346-.025*i),x=sign*long*.744,z=.086-.053*i;
        oval(tip,id==='crane'||id==='kestrel'?ink:wing,x,-.009*i,z,long,.045,.063,0,sign*(.16+.085*i));
        if(['hoopoe','pecker','snowowl','magpie','king'].includes(id))
          oval(tip,patch,x*.78,.022-.009*i,z-.021,.053,.029,.051);
      }
      if(!tall||id==='crane'){
        for(let j=0;j<(id==='pigeon'||id==='hoopoe'||id==='pecker'?2:1);j++){
          oval(shoulder,patch,sign*(span*.262+.087*j),.065,-.031,.047,.031,.143,0,sign*-.23);
        }
      }
      const foot=group(chest,'foot'+side,sign*.098,-.085,0),leg=height-.1;
      const footColor=tall?coal:id==='grouse'?white:0xdf8127;
      oval(foot,footColor,0,-leg*.5,0,id==='grouse'?.065:.025,leg*.54,.027);
      oval(foot,tall?0x696044:footColor,0,-leg,.034,.05,.023,.091);
    }
  }
  function other(root,id){
    const frog=id==='frog',dart=id==='darter',moon=id==='moon';
    const hue=frog?0x75bc3d:dart?0xd63827:moon?0x81eac2:id==='morpho'?0x3189ee:orange;
    const chest=group(root,'chest',0,frog?.165:0),face=group(chest,'face',0,frog?.03:0,.174);
    if(frog){
      oval(chest,hue,0,0,0,.214,.147,.291);oval(face,hue,0,0,0,.259,.133,.165);
      oval(face,white,0,-.074,.04,.211,.089,.137);
      for(const s of [-1,1]){
        bead(face,hue,s*.159,.085,.056,.093);eye(face,s*.155,.102,.118,.045,gold);
        oval(chest,0x8dc946,s*.143,-.081,.178,.044,.12,.047,.41);
        const leg=group(chest,'foot'+(s===1?'R':'L'),s*.192,-.044,-.111);
        oval(leg,0x54a133,0,0,0,.095,.087,.168,.3);
        oval(leg,hue,0,-.077,-.036,.074,.041,.218,-.08);
      }
      return;
    }
    oval(chest,dart?red:ink,0,0,dart?-.183:0,.044,.048,dart?.394:.189);
    bead(face,dart?hue:ink,0,0,0,dart?.079:.051);
    for(const s of [-1,1]){
      const wing=group(chest,'wing'+(s===1?'R':'L'),s*.031,.015,0);
      if(dart){
        bead(face,0x452e2c,s*.052,.019,.035,.041);
        for(const z of [-.082,.094]){
          oval(wing,0xc3ebec,s*.26,0,z,.284,.017,.068,0,s*(z>0?-.111:.161));
          oval(wing,ink,s*.445,.013,z+(z>0?.021:-.027),.041,.012,.017);
        }
      }else{
        oval(face,ink,s*.056,.052,.036,.01,.078,.011,.34,0,-s*.632);
        for(const z of [.115,-.113]){
          const w=z>0?.225:.168,x=w*s,base=moon?0x277d62:ink;
          oval(wing,base,x,0,z,w,.032,.144,0,-s*z*3);
          oval(wing,hue,x*.964,0,z,w*.878,.039,.123,0,-s*z*3);
          for(const side of [-1,1]){
            oval(wing,base,x*1.15,side*.037,z,.041,.011,.045);
            oval(wing,moon?gold:white,x*1.15,side*.046,z,.023,.007,.024);
            for(let j=0;j<3;j++)bead(wing,white,s*(w*1.59+.012*j),side*.029,z+.071*(j-1),.014);
          }
        }
        if(moon)oval(wing,hue,s*.24,0,-.286,.045,.028,.226,0,-s*.245);
      }
    }
  }
  const partNames=['chest','neck','face','train','crest','bill','footL','footR','wingL','wingR','tipL','tipR'];
  function model(id){
    if(!templates.has(id)){
      const root=new G.Group();root.name=id;
      if(plumage[id])bird(root,id);else other(root,id);
      // Bake only rigid primitives, never the neighbouring joint.
      for(const key of partNames.slice().reverse()){
        const part=root.getObjectByName(key);if(part)T.bakeScenery(part);
      }
      templates.set(id,root);
    }
    return templates.get(id).clone();
  }
  function animate(m,t,air=0,peck=0,song=0,glide=0,bank=0,flare=0){
    let r=rigs.get(m);
    if(!r){
      r={};
      for(const k of partNames)r[k]=m.getObjectByName(k);
      rigs.set(m,r);
    }
    const id=m.name,owl=id==='owl'||id==='snowowl';
    const bug=bugs.includes(id),tall=waders.includes(id);
    const flap=sin(2*PI*t*species.get(id).hz),wave=1-glide;
    if(bug){
      const up=id==='darter'?.273*flap:1.31+air*(-.638+.794*flap);
      r.wingL.rotation.z=-up;r.wingR.rotation.z=up;
      r.chest.rotation.set(.24*sin(t*4.3),0,bank);return;
    }
    if(id==='frog'){
      r.footL.rotation.x=r.footR.rotation.x=-1.39*air;
      r.chest.rotation.x=-.29*air;
      r.face.scale.y=1+.068*sin(t*5.4)+.43*song;return;
    }
    r.chest.rotation.set(.231*peck-.133*air-.169*song-.21*flare,.017*sin(t*1.9),bank,'YXZ');
    r.face.rotation.set(.717*peck-.159*song+.051*sin(t*3),sin(t*(owl?.9:2.4))*(owl?1.19:.337)*(1-air),.139*cos(t*1.73)*(1-air));
    r.neck.rotation.x=tall?.89*peck+.53*air:.26*peck;
    r.train.rotation.x=.155+.166*sin(t*3.85)*(1-air)+.289*peck-.32*air+.24*flare;
    r.crest.rotation.x=-.756+.87*peck+.536*song;
    r.bill.rotation.x=.48*song+.081*peck;
    const lift=air*(.181+.877*flap*wave*(1-.82*flare)+.34*flare)-(1-air)*.237;
    for(const s of [-1,1]){
      const wing=s===1?r.wingR:r.wingL,tip=s===1?r.tipR:r.tipL;
      wing.rotation.set(1.49*(1-air)+.093*air,s*(1.46-1.38*air),s*lift,'YZX');
      wing.scale.x=.82+.18*air;
      tip.rotation.z=s*(.163*air*wave*sin(2*PI*t*species.get(id).hz-.81));
      tip.rotation.y=s*(.092*(1-air)+.145*air*wave*max(0,-flap));
      const foot=s===1?r.footR:r.footL;
      foot.rotation.x=air*(tall?1.46:1.08)*(1-flare)-.24*flare;
    }
  }
  // The lake brood shares the original paddling skeleton. Recolour the down
  // on private geometry, leaving beaks, eyes and feet untouched.
  T.duckCoat=function(root,pattern){
    if(!pattern)return root;
    const brown=pattern===1;
    const coat=new G.Color(brown?0x704531:0xe1a044).convertSRGBToLinear();
    const bib=new G.Color(brown?0xffd783:0xfff3cc).convertSRGBToLinear();
    root.traverse(m=>{
      if(!m.isMesh||!m.geometry.attributes.color)return;
      const head=m.name.startsWith('DuckHead'),tail=m.name.startsWith('DuckTail');
      m.geometry=m.geometry.clone();
      const {position:p,color:c}=m.geometry.attributes;
      for(let j=0;j<c.count;j++){
        if(c.getY(j)<.38)continue;
        const x=Math.abs(p.getX(j)),y=p.getY(j),z=p.getZ(j);
        const stripe=head&&brown&&z<.26&&Math.abs(y-.168-.107*z)<.039;
        const crown=head&&y>.242+.17*z&&x<(brown?.2:.093);
        const back=!head&&y>.313+.22*z;
        const dark=tail||crown||stripe||back||head&&z<-.043&&y<.069;
        const tint=dark?coat:bib,shade=dark?1:.93;
        c.setXYZ(j,tint.r*shade,tint.g*shade,tint.b*shade);
      }
    });
    return root;
  };
  // One draw per animal, including its eyes and feather tips. Each vertex
  // follows exactly one existing joint so animated poses stay identical.
  // Share the bind data, never the skeleton's current pose, across instances.
  const skins=new Map(),plumageMat=new G.MeshLambertMaterial({vertexColors:true});
  T.liveAnimal=function(id){
    const m=model(id),parts=[];
    m.traverse(o=>{if(o.isMesh)parts.push(o);});
    if(!skins.has(id)){
      m.updateMatrixWorld(true);
      const inverse=m.matrixWorld.clone().invert(),geo=new G.BufferGeometry();
      const positions=[],normals=[],colors=[],joints=[],weights=[],indices=[],bind=[];
      const v=new G.Vector3();
      for(const [k,obj] of parts.entries()){
        const M=inverse.clone().multiply(obj.matrixWorld),N=new G.Matrix3().getNormalMatrix(M);
        bind.push(inverse.clone().multiply(obj.parent.matrixWorld).invert());
        const {position,normal,color}=obj.geometry.attributes,offset=positions.length/3;
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(position,i).applyMatrix4(M);positions.push(v.x,v.y,v.z);
          v.fromBufferAttribute(normal,i).applyNormalMatrix(N);normals.push(v.x,v.y,v.z);
          colors.push(color.getX(i),color.getY(i),color.getZ(i));
          joints.push(k,0,0,0);weights.push(1,0,0,0);
        }
        for(const j of obj.geometry.index.array)indices.push(j+offset);
      }
      geo.setIndex(indices);
      for(const [key,data] of [['position',positions],['normal',normals],['color',colors]])
        geo.setAttribute(key,new G.Float32BufferAttribute(data,3));
      geo.setAttribute('skinIndex',new G.Uint16BufferAttribute(joints,4));
      geo.setAttribute('skinWeight',new G.Float32BufferAttribute(weights,4));
      geo.computeBoundingSphere();geo.boundingSphere.radius+=1.4;
      skins.set(id,{geo,bind});
    }
    const {geo,bind}=skins.get(id),body=new G.SkinnedMesh(geo,plumageMat);
    const rig=new G.Skeleton(parts.map(obj=>obj.parent),bind);
    for(const part of parts)part.removeFromParent();
    body.bind(rig,new G.Matrix4());body.castShadow=body.receiveShadow=true;
    body.frustumCulled=true;m.add(body);return m;
  };
  T.animalModel=model;
  T.animalPose=animate;
  T.faunaView=function(scene,game,low){
    const zoo=game.trip.fauna,cache=new Map(),g=game.goose;
    function draw(a,t){
      if(a.visibility<.024)return;
      const q=a.home,d=T.dist(g,a),limit=low?17:24;
      if(d>=limit)return;
      if(!cache.has(a.id))cache.set(a.id,{used:0,items:[]});
      const pool=cache.get(a.id),i=pool.used++;
      if(!pool.items[i]){
        const m=T.liveAnimal(a.id);m.userData.bystander=true;scene.add(m);
        pool.items.push({m,size:m.scale.x});
      }
      const {m,size}=pool.items[i];
      m.visible=true;
      m.scale.setScalar(size*a.visibility*(1-T.smooth(limit-5,limit,d))*(q?.log?.88:1));
      const lift=a.id==='frog'?T.clamp(a.y*3,0,1):a.air;
      const ground=game.map.floor(a.x,a.z),wet=game.map.wet(a.x,a.z);
      const sink=wet?(waders.includes(a.id)?.247:a.id==='frog'?.091:0)*(1-lift):0;
      m.position.set(a.x,ground+a.y-sink,a.z);m.rotation.y=a.yaw;
      const song=a.call?T.smooth(0,.15,a.call)*(.59+.41*sin(a.call*23)):0;
      animate(m,t+a.phase,lift,a.peck,song,a.glide,a.bank);
    }
    return t=>{
      for(const pool of cache.values())pool.used=0;
      for(const a of zoo.active.values())draw(a,t);
      for(const a of zoo.flock)draw(a,t);
      for(const pool of cache.values())for(let j=pool.used;j<pool.items.length;j++)pool.items[j].m.visible=false;
    };
  };
})(globalThis.Trail,THREE);
