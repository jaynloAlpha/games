// Permanent architecture is batched with each local landmark. Only articulated
// mechanisms, wildlife and weather remain separate after the scenery bake.
(function(T,G){
  'use strict';
  const {sin,cos,PI,max,min,abs,hypot}=Math,{smooth,dist,land}=T;
  const bark=0x673e2f,wood=0xb57041,copper=0xb75b32,bronze=0x875832,gold=0xf5b951,
    stone=0x82928f,iron=0x364651,jade=0x27605b,tile=0x397a75,cream=0xffedce,snow=0xf1faff;
  function arch(kit,wall,x,y,z,span,winter){
    const {node,box,pole,ball,cord}=kit,o=node(wall,x,y,z);
    for(const d of [-1,1]){
      const u=span*d;
      box(o,stone,u,-.36,0,.89,1.78,.9);
      pole(o,winter?copper:jade,u,1.85,0,.268,3.76);
      for(const h of [.48,.67,2.91,3.36])pole(o,h===.67?gold:bronze,u,h,0,.33,.134);
      cord(o,[u,2.66,0],[u-d*.88,3.57,0],.126,wood);
      for(const j of [-1,1])box(o,bark,u,3.38,j*.34,.51,.32,1.54);
      box(o,jade,0,4.24,d*.61,span*2+2.26,.22,1.66).rotation.x=d*.52;
      for(let i=-8;i<=8;i++){
        const a=i*(span+1.08)/8;
        cord(o,[a,4.7,0],[a,3.99,1.36*d],.095,tile);
      }
      if(winter){
        box(o,snow,0,4.45,d*.66,span*2+2.33,.24,1.61).rotation.x=d*.52;
        for(let i=0;i<9;i++)ball(o,snow,(i-4)*.735,4.11,d*1.28,.54,.23+.1*sin(i*3),.34);
      }
      ball(o,gold,d*(span+1.02),4.91,0,.16,.33,.16);
    }
    box(o,bark,0,3.66,0,span*2+1.8,.44,.67);
    box(o,gold,0,3.73,.355,span*2+1.93,.083,.066);
    box(o,jade,0,4.8,0,span*2+2.28,.21,.33);
    box(o,bronze,0,3.58,.41,1.34,.58,.15);
    for(const d of [-1,0,1])box(o,gold,d*.31,3.57,.501,.15,.15,.052).rotation.z=PI/4;
    return o;
  }
  T.bellStreet=function(game,kit,o,root,y,steps){
    const {node,pole,box,cord,ball,mesh,ring,taper}=kit,b=game.stories.basin;
    const bed=y(0,-13.68),street=node(root);
    // The houses face inwards. Their foundations extend into the sloping banks.
    for(const d of [-1,1]){
      for(let j=0;j<4;j++)pole(o,j===3?jade:iron,d*3,-.4-j*1.24,-7,.641,.14);
      for(const q of b.lake.street){
        if(q.s!==-d)continue;
        const x=q.x-b.lake.x,z=q.z-b.lake.z,h=y(x,z);
        const house=kit.building(q.model,2);
        street.add(house);house.position.set(x,h,z);house.rotation.y=q.s*PI/2;house.scale.setScalar(q.size);
        box(street,stone,x,h-.54,z,2.79,1.12,3.35);
        for(let j=0;j<3;j++)box(street,stone,x-d*(1.65+j*.28),h+.06-j*.11,z,.38,.21,1.57);
        const u=d*4.27,v=z-.77;
        pole(street,jade,u,y(u,v)+.4,v,.148,1.23);
        pole(street,gold,u,y(u,v)+1.04,v,.174,.075);
      }
      for(let j=0;j<7;j++){
        const x=d*(.83+.12*sin(j)),z=-8.7-j*1.11;
        box(street,j%3?stone:0xa5aea3,x,y(x,z)-.04,z,1.57,.18,1.05).rotation.y=.043*sin(j*3);
      }
    }
    arch(kit,o,0,bed,-13.68,1.66,false);
    const gong=node(root,0,bed+3.46,-13.68);
    pole(gong,bark,0,-.34,0,.07,.74);
    mesh(gong,taper,bronze,0,-1.1,0,.63,1.15,.63);
    for(const h of [-.64,-1.33,-1.62])pole(gong,gold,0,h,0,h===-.64?.46:.66,.094);
    ball(gong,iron,0,-1.79,0,.17,.19,.17);
    T.bakeScenery(street);
    // Broken timber protrudes from a stone-lined spillway. The loose end,
    // bubbles and wake point to the obstruction even above the waterline.
    const grate=node(o,2,bed,-10.5);
    for(let i=0;i<3;i++)pole(grate,i===2?iron:stone,0,.16+i*.24,0,1.06-i*.091,.29);
    // The same obstruction that caused the flood becomes the canal entrance.
    const grille=node(root,2,bed+.81,-11.285);
    for(let i=-2;i<=2;i++)box(grille,bronze,i*.31,0,.785,.12,.12,1.57);
    for(const d of [.11,1.44])box(grille,bronze,0,.028,d,1.5,.09,.099);
    T.bakeScenery(grille);
    const shaft=node(root,2,bed+.789,-10.5);
    pole(shaft,0x123335,0,0,0,.753,.06);
    pole(shaft,0x247985,0,.043,0,.551,.043);
    for(const d of [-1,1]){
      pole(shaft,copper,.38*d,.286,.55,.052,.578);
      ball(shaft,gold,.38*d,.612,.55,.078);
    }
    box(shaft,wood,0,.254,.55,.818,.072,.09);
    T.bakeScenery(shaft);
    let opening=game.journeys.chapters[2].step>=2?1:0,previous=game.time;
    const limb=node(root,2,-.58,-10.5);
    cord(limb,[-.86,.34,-.22],[.46,-3.45,.21],.23,bark);
    cord(limb,[-.72,.11,-.12],[.64,.31,.22],.152,wood);
    cord(limb,[.16,.18,.13],[.56,.71,.23],.086,bark);
    ball(limb,cream,-.86,.34,-.22,.207,.084,.19);
    for(let i=0;i<4;i++)ball(limb,0x98b748,.59+.16*sin(i*2),.69+i*.04,.24+.15*cos(i*2),.18,.08,.11);
    const foam=Array.from({length:4},()=>mesh(root,ring,0xb8efeb,2,-.48,-10.5,1,1,1));
    const ram=node(root,-5,-.52,-4.9);
    pole(o,stone,-5,-2.59,-4.9,.58,4);
    for(let i=0;i<3;i++)pole(ram,[iron,bronze,copper][i],0,.1+i*.19,0,.79-.125*i,.194);
    for(const d of [-1,1])box(ram,cream,0,.59,0,.73,.036,.095).rotation.y=d*.76;
    const swimmer=beast(kit,root,true);
    steps.push(t=>{
      const water=game.nature.level(b.lake.x,b.lake.z)-b.lake.base;
      street.visible=game.life.dive>0||b.drain>.04;
      const unlocked=game.journeys.chapters[2].step>=2;
      opening=unlocked?min(1,opening+max(0,game.time-previous)*1.21):0;previous=game.time;
      grille.rotation.x=-1.72*smooth(0,1,opening);
      shaft.visible=opening>.03;
      gong.rotation.z=.24*sin(t*6)*(game.trip.resonance||0);
      limb.visible=b.drain<.61;
      const pull=b.pull,dir=T.angle(b.jam,game.goose);
      limb.position.set(2+sin(dir)*pull,water+.04+.052*sin(t*3),-10.5+cos(dir)*pull);
      limb.rotation.z=.19*pull+.036*sin(t*2.8);
      ram.position.y=-.52-smooth(0,.21,b.drain)*.73;
      foam.forEach((m,i)=>{
        const k=(t*.62+i*.25)%1;
        m.visible=!b.method&&k<.84;m.position.y=water+.04;m.rotation.x=PI/2;
        m.scale.set(.33+.84*k,.27+.77*k,.3);
      });
      const a=b.otter;
      swimmer.position.set(a.x-b.lake.x,max(water,y(a.x-b.lake.x,a.z-b.lake.z))+.02+.26*smooth(.72,.97,b.drain),a.z-b.lake.z);
      swimmer.rotation.y=a.yaw;swimmer.animate(a,t);
    });
  };
  T.snowGate=function(game,kit,o,root,y,steps){
    const {node,box,pole,ball,mesh,ring}=kit,q=game.stories.snow;
    const base=y(0,-13.68),door=node(root,0,base,-13.68);
    arch(kit,o,0,base,-13.68,2.2,true);
    // The stone chime sits beyond the doors, in the old station courtyard.
    const altar=node(o,0,y(0,-17.4),-17.4);
    box(altar,stone,0,-.35,0,4.84,1.32,1.53);
    box(altar,iron,0,.33,0,5.16,.22,1.72);
    for(const d of [-1,1]){
      pole(altar,copper,d*1.89,1.57,0,.21,2.61);
      for(const h of [.59,2.48])pole(altar,gold,d*1.89,h,0,.248,.14);
      box(altar,jade,0,3,d*.56,5.94,.22,1.43).rotation.x=.47*d;
      box(altar,snow,0,3.18,d*.61,5.98,.21,1.43).rotation.x=.47*d;
      for(let j=0;j<4;j++){
        const z=-10.24-j*1.63,x=d*1.52,h=y(x,z);
        box(o,stone,x,h+.23,z,.34,.83,.34);
        box(o,iron,x,h+.68,z,.52,.11,.52);
        ball(o,snow,x,h+1.07,z,.37,.15,.36);
        const light=ball(root,gold,x,h+.866,z,.17,.21,.17);
        steps.push(t=>{
          const heard=q.hits&(d<0?1:2);
          light.visible=!!heard;
          light.scale.setScalar((q.visited?.23:.15)+.018*sin(t*4+j));
        });
      }
    }
    for(let j=-3;j<=3;j++){
      const h=1.04+.17*abs(j);
      pole(altar,gold,j*.43,2.46,0,.034,.68);
      pole(altar,bronze,j*.43,1.86,0,.16,h);
      pole(altar,gold,j*.43,1.86-h*.5,0,.184,.094);
    }
    for(let j=0;j<4;j++){
      const z=-13.68-j*.79;
      box(o,stone,0,y(0,z)-.059,z,2.36,.228,.746);
    }
    for(const d of [-1,1]){
      const gate=node(door,d*1.08,0,0);
      for(let j=-2;j<=2;j++)box(gate,j%2?wood:bark,j*.42,1.18,0,.42,4.48,.22);
      for(const h of [.32,2.73])box(gate,iron,0,h,.16,2.11,.16,.11);
      mesh(gate,ring,gold,-d*.73,1.49,.26,.22,.22,.23);
      steps.push(()=>gate.position.x=d*(1.08+1.71*smooth(.45,1,q.open)));
      for(let j=0;j<5;j++){
        const x=d*(3.3+j*1.03),z=-13.61+j*.82,h=y(x,z);
        ball(o,0x687d91,x,h+.7,z,1.79,2.09+.42*sin(j),1.47);
        ball(o,snow,x,h+2.17+.45*sin(j),z,1.69,.92,1.41);
      }
    }
    const mound=node(root,0,y(0,-12.1),-12.1);
    for(let j=-5;j<=5;j++){
      const h=3.85-.29*abs(j);
      ball(mound,j%2?snow:0xd7e8f5,j*.57,-.34,j%2*.28,1.42,h,1.54);
    }
    for(const w of q.walls){
      const x=w.x-q.pass.x,z=w.z-q.pass.z,h=y(x,z),mid=w.i===2;
      if(!mid){
        ball(o,iron,x,h+1,z,1.34,2.34,1.18);ball(o,snow,x,h+2.97,z,1.56,.68,1.46);
        pole(o,bronze,x,h+1.63,z+1.09,.41,.19).rotation.x=PI/2;
      }
      const ripple=mesh(root,ring,mid?0x76ecff:cream,x,h+1.61,z+(mid?1.18:1.24),1,1,1);
      const powder=node(root,x,h+2.26,z+1.12);
      for(let j=0;j<8;j++)ball(powder,snow,.79*sin(j*2.23),.7*cos(j),.57*cos(j*2.23),.089,.074,.107);
      steps.push(()=>{
        const k=w.pulse;
        ripple.visible=powder.visible=k>.04&&!q.method;
        ripple.scale.setScalar(1.47-1.04*k);
        powder.position.y=h+.32+2*k;powder.scale.setScalar(.48+k);
      });
    }
    steps.push(t=>{
      mound.position.x=.09*q.rumble*sin(t*34);mound.scale.y=1-smooth(.06,.92,q.open);
      mound.visible=q.open<.92;
    });
  };
  // Phase follows distance travelled. Each paw plants on its own support
  // interval, the head and tail counterbalance the body independently.
  T.quadPose=function(a,t,swim){
    const low=a.mode==='stalk',running=a.mode==='chase'||a.mode==='flee';
    const wave=sin(a.stride),effort=swim?.74:min(1,a.speed/2.7);
    const legs=[];
    for(const front of [-1,1])for(const side of [-1,1]){
      const phase=a.stride+PI*(side<0)+(front<0?(running?2.13:PI):0);
      legs.push({sweep:sin(phase)*effort*.16,lift:max(0,cos(phase))*effort*.162});
    }
    return {legs,height:(swim?.028:low?.29:a.mode==='rest'?.264:.418)+
        (swim?.034*sin(t*4):.039*effort*cos(2*a.stride))+.009*sin(t*3),
      tilt:swim?.08*sin(t*3):running?.12*wave:low?.13:0,
      nod:swim&&a.chew?.24*sin(t*19):low?.21:.054*sin(t*3.5)-.079*effort*wave,
      tail:(swim?.32:.14)*sin(a.stride-.81)+.13*sin(t*2.34)};
  };
  function beast(kit,root,swim){
    const {node,ball,pole,mesh,taper,cord}=kit,coat=swim?0x885130:0xdb621f,feet=0x402729;
    const p=node(root),chest=node(p),face=node(chest,0,.19,.45),tail=node(chest,0,.05,-.42),legs=[];
    ball(chest,coat,0,0,0,.266,.26,.554);
    ball(chest,cream,0,-.026,.342,.244,.214,.241);
    ball(face,coat,0,0,0,.293,.257,.264);
    for(const d of [-1,1]){
      if(swim)ball(face,feet,d*.22,.181,0,.081,.083,.058);
      else{
        const ear=node(face,d*.17,.166,0);ear.rotation.z=-.23*d;
        mesh(ear,new G.ConeGeometry(.138,.34,8),coat,0,.113,0,1,1,.63);
        mesh(ear,new G.ConeGeometry(.085,.194,7),feet,0,.126,.044,1,1,.46);
      }
      ball(face,cream,d*.082,-.063,.19,.131,.088,swim?.107:.178);
      ball(face,0x241d24,d*.131,.034,.228,.034,.044,.032);
      ball(face,cream,d*.122,.046,.252,.011);
    }
    ball(face,feet,0,-.015,swim?.29:.353,.064,.047,.05);
    ball(tail,coat,0,0,-.298,swim?.108:.172,swim?.104:.193,.39);
    ball(tail,swim?coat:cream,0,.016,-.575,swim?.069:.129,swim?.064:.146,.253);
    for(const f of [-1,1])for(const d of [-1,1]){
      const knee=node(p,d*.152,0,f*.31),paw=node(p);
      ball(knee,coat,0,-.078,0,.093,.149,.087);
      const shin=pole(p,feet,0,0,0,.053,1);
      ball(paw,feet,0,.052,.028,.074,.056,.11);
      legs.push({knee,shin,paw,f,d});
    }
    const v=new G.Vector3();
    p.animate=(a,t)=>{
      const r=T.quadPose(a,t,swim);
      const dx=sin(a.yaw),dz=cos(a.yaw);
      const slope=swim?0:land(a.x+.31*dx,a.z+.31*dz)-land(a.x-.31*dx,a.z-.31*dz);
      chest.position.y=r.height;chest.rotation.x=r.tilt-Math.atan2(slope,.62);face.rotation.x=r.nod;
      face.rotation.y=(a.mode==='rest'?.44:.092)*sin(t*2.12);
      tail.rotation.set(swim?-.16:.19+.08*cos(a.stride),r.tail,.09);
      legs.forEach(({knee,shin,paw,f,d},i)=>{
        const k=r.legs[i];knee.position.set(d*.152,r.height-.036,f*.31+k.sweep*.52);
        paw.position.set(d*.153,swim?-.21+k.lift:k.lift,f*.31+k.sweep);
        if(!swim){
          const u=paw.position.x,w=paw.position.z;
          paw.position.y+=land(a.x+u*dz+w*dx,a.z-u*dx+w*dz)-p.position.y;
          knee.position.y+=slope*f*.36;
        }
        v.copy(paw.position);v.y+=.061;kit.tie(shin,knee.position,v);
      });
    };
    return p;
  }
  T.seasonView=function(scene,game,kit,mobile){
    const {node,ball,mesh,box,pole,cord,ring}=kit,{nature:a,goose:g,life:l}=game;
    const patches=[];
    function local(p,r,create){
      let obj,update;
      patches.push(t=>{
        if(abs(g.x-p.x)>r||abs(g.z-p.z)>r){if(obj)obj.visible=false;return;}
        if(!obj){obj=node(scene);update=create(obj);}
        obj.visible=true;update(t);
      });
    }
    const at=(p,o)=>node(o,p.x,land(p.x,p.z),p.z);
    local(a.fox.home,33,o=>{
      const fox=beast(kit,o,false),seed=at(a.cache,o),f=a.fox;
      pole(seed,wood,0,.46,0,.049,.96);
      for(let j=0;j<6;j++){
        const m=ball(seed,j%2?0x68a536:0xa1ba43,.18*sin(j*2),.56+j*.09,.18*cos(j*2),.123,.089,.284);
        m.rotation.set(-.47,j*2,0,'YXZ');
      }
      return t=>{
        fox.position.set(f.x,game.map.floor(f.x,f.z),f.z);fox.rotation.y=f.yaw;fox.animate(f,t);
        seed.visible=a.cache.age>15;seed.scale.setScalar(.07+smooth(15,98,a.cache.age));
        seed.rotation.z=.052*sin(t*2.21);
      };
    });
    local(a.roost,24,o=>{
      const r=a.roost,nest=at(r,o),twig=node(o),b=at(a.berries,o);
      const chick=T.liveAnimal('pigeon');o.add(chick);chick.scale.multiplyScalar(.55);
      const layers=[];
      for(let i=0;i<3;i++){
        const layer=node(nest,0,.071+i*.043,0);layers.push(layer);
        for(let j=0;j<8;j++){
          const k=(j+.39*i)*PI/4;
          ball(layer,i===1?wood:bark,.338*sin(k),.02,.338*cos(k),.24,.055,.065).rotation.set(.22,k,.12);
        }
        ball(b,0x608b3c,.26*sin(i*2.1),.21,.23*cos(i*2.1),.42,.33,.41);
      }
      const eggs=node(nest),fruits=node(b);
      for(const d of [-1,1])ball(eggs,cream,d*.108,.152,0,.095,.137,.097);
      for(let j=0;j<9;j++)ball(fruits,0xde4937,.39*sin(j*2),.438+.096*sin(j*4),.37*cos(j*2),.081);
      cord(twig,[-.23,0,.19],[.23,.02,.19],.029,wood);
      return t=>{
        layers.forEach((m,i)=>m.visible=r.twigs>i);
        eggs.visible=r.twigs===3&&r.sit<24;
        const hen=a.hen;
        twig.visible=r.carry&&hen.intent==='build';
        twig.position.set(hen.x,land(hen.x,hen.z)+.224+hen.altitude,hen.z);twig.rotation.y=hen.yaw;
        fruits.scale.setScalar(.03+a.berries.ripe);
        chick.visible=r.sit>=24;
        if(chick.visible){
          const v=r.young;
          chick.position.set(v.x,land(v.x,v.z)+.017+.03*abs(sin(t*7)),v.z);
          chick.rotation.y=v.yaw||0;T.animalPose(chick,t,0,max(0,sin(t*4))**4);
        }
      };
    });
    const photo=game.stories.photo;
    local(photo.camera,29,o=>{
      const m=at(photo.camera,o);m.name='PhotoTripod';
      for(let i=0;i<3;i++)cord(m,[0,1.14,0],[.41*sin(i*2.094),.01,.41*cos(i*2.094)],.038,wood);
      box(m,bronze,0,1.17,0,.73,.48,.46);
      box(m,iron,0,1.18,.21,.56,.33,.081);
      for(let j=0;j<4;j++)pole(m,j%2?iron:gold,0,1.18,-.25-j*.065,.17-j*.011,.083).rotation.x=PI/2;
      pole(m,cream,.25,1.44,0,.055,.094);
      const lamp=ball(m,0xff5122,-.24,1.46,0,.068);
      const flash=ball(m,0xffffdb,0,1.23,-.52,.42);
      flash.material=new G.MeshBasicMaterial({color:0xffffe2,transparent:true,depthWrite:false});
      const timer=[];
      for(let i=-1;i<2;i++)timer.push(ball(m,gold,i*.15,1.19,.27,.05));
      return t=>{
        m.visible=!game.legacy.festival.active;
        lamp.visible=photo.active;lamp.scale.setScalar(photo.exposure?1+.54*sin(t*13):1);
        timer.forEach((u,i)=>u.visible=photo.active&&i<photo.ready&&photo.exposure<i+1);
        flash.visible=photo.flash>0;flash.scale.setScalar(1+(.48-photo.flash)*2);
        flash.material.opacity=photo.flash*2;
      };
    });
    local(a.pond,44,o=>{
      const p=a.pond;
      const water=ball(o,0x52a6c3,p.x,a.level(p.x,p.z)-.042,p.z,3.84,.074,2.57);
      water.material=water.material.clone();
      const cracks=node(o,p.x,water.position.y+.082,p.z);
      for(let i=0;i<7;i++){
        const x=sin(i*3.6),z=cos(i*3.6);
        cord(cracks,[x*1.36,0,z*.91],[x*2.74,-.028,z*1.73],.019,cream);
        cord(cracks,[x*1.36,0,z*.91],[x*1.04+.29,.006,z*.71],.016,cream);
      }
      const blue=new G.Color(0x459dc7).convertSRGBToLinear(),white=new G.Color(0xc8faff).convertSRGBToLinear();
      return ()=>{
        water.material.color.copy(blue).lerp(white,a.ice);
        cracks.visible=a.ice>.37;cracks.scale.setScalar(.38+.62*a.ice);
      };
    });
    for(const p of a.hills)local(p,19,o=>{
      const base=at(p,o);
      if(p.cap){
        for(const d of [-1,1]){
          const k=d>0?.72:1;
          pole(base,cream,d*.127,.15*k,0,.054*k,.31*k);
          ball(base,0xd9602c,d*.127,.298*k,0,.17*k,.108*k,.172*k);
          ball(base,cream,d*.127,.398*k,0,.048*k,.019,.046*k);
        }
      }else ball(base,0x84b4b7,0,.017,0,.82,.034,.53);
      return t=>{
        const f=p.cap?a.after:max(a.after,l.rain);
        base.visible=f>.01;base.scale.setScalar(p.size*f);
        if(!p.cap)base.scale.z*=.92+.08*sin(t*3);
      };
    });
    for(const d of a.drops)local(d,25,o=>{
      const m=at(d,o),twig=d.id==='twig';
      if(twig){
        cord(m,[-.51,0,0],[.47,.03,.09],.06,wood);
        cord(m,[.14,0,.06],[.26,.02,.28],.045,bark);
      }else{
        ball(m,d.id==='apple'?0xc83222:bronze,0,.11,0,.154,.156,.143);
        ball(m,0x89b238,.08,.26,0,.12,.048,.054);
      }
      return ()=>{
        m.visible=d.age>0;if(!m.visible)return;
        const k=min(1,d.age/.78);
        m.position.y=land(d.x,d.z)+.037+3*(1-k*k)+.13*max(0,1-abs(d.age-1)*5);
        m.position.x=d.x+.37*(1-k);m.rotation.y=k*4.91;
        m.scale.setScalar(1-smooth(26,28,d.age));
      };
    });
    const glow=new G.MeshBasicMaterial({color:0xfff49c});
    const stars=node(scene),trails=[];
    for(let i=0;i<(mobile?3:6);i++){
      const streak=cord(stars,[0,0,0],[1.5,.44,-.51],.032,cream);streak.material=glow;trails.push(streak);
    }
    const fire=node(scene),swarm=[];
    for(let i=0;i<18;i++){
      const m=ball(fire,cream,0,0,0,.034);m.castShadow=false;m.material=glow;swarm.push(m);
    }
    return t=>{
      for(const patch of patches)patch(t);
      stars.visible=a.shower>.1&&l.rain<.2;
      if(stars.visible)trails.forEach((m,i)=>{
        const k=(t*.29+i*.39)%1;
        m.position.set(g.x+17-k*34,game.map.floor(g.x,g.z)+5-k*3,g.z-11+i*2.71);
        m.scale.x=m.scale.z=.038*a.shower*sin(k*PI);
      });
      fire.visible=l.clock>340&&l.rain<.45;
      if(fire.visible){
        const plant=game.eco.beds.find(b=>dist(g,b)<9&&b.damage<.24&&(b.region===7||b.water>.37));
        if(!plant){fire.visible=false;return;}
        fire.position.set(plant.x,game.map.floor(plant.x,plant.z),plant.z);
        swarm.forEach((m,i)=>{
          const k=t*.81+i;
          m.position.set(1.62*sin(k)+.4*cos(k*2),.83+.42*sin(k*1.34),1.34*cos(k*1.23));
          m.scale.setScalar(.02+.019*cos(t*3+i*3.42));
        });
      }
    };
  };
})(globalThis.Trail,THREE);
