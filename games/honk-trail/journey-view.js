// Compact, location-streamed additions to the original landmarks.
(function(T,G){
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math,{dist}=T,W=T.wild;
  const wood=0x99522e,oak=0xc7834c,dark=0x5f372a,ink=0x384a54,teal=0x22746c,gold=0xf2ae36,
    cream=0xffecb9,ice=0x9ddff4,red=0xd34632,green=0x71a041,pink=0xeb8198,iris=0x7367d1;
  T.journeyView=function(scene,game,k,{animal,inhabitant}){
    const {node,box,prop,ball,pole,cord,mesh,ring}=k;
    const {goose:g,journeys:v,museum:m,life:l,trip:e}=game,P=v.points,s=v.state;
    const step=i=>v.chapters[i].step;
    const all=[];
    const floor=p=>game.map.floor(p.x,p.z);
    function zone(p,build,r=26){
      let root,update;
      all.push(t=>{
        const show=dist(g,p)<r;
        if(!root&&show){root=node(scene,p.x,floor(p),p.z);update=build(root);}
        if(!root)return;
        root.visible=show;if(show&&update)update(t);
      });
    }
    function lamp(o,x,y,z,c){
      pole(o,dark,x,y,z,.116,.64);pole(o,gold,x,y+.28,z,.153,.069);
      const light=ball(o,c,x,y+.53,z,.187,.221,.187);
      light.material=light.material.clone();light.material.emissive.copy(light.material.color);
      light.material.emissiveIntensity=.61;
      pole(o,teal,x,y+.76,z,.236,.085);ball(o,gold,x,y+.838,z,.073);return light;
    }
    function flowers(o,c,n=7){
      for(let i=0;i<n;i++){
        const a=2.4*i,x=.33*sin(a),z=.31*cos(a),y=.41+.17*sin(i*1.1);
        pole(o,green,x,y/2,z,.021,y);
        ball(o,green,x+.073,y*.48,z,.126,.038,.075).rotation.z=.52;
        for(let j=0;j<5;j++)ball(o,c,x+.106*sin(j*1.257),y,z+.106*cos(j*1.257),.092,.05,.096);
        ball(o,gold,x,y+.047,z,.078,.051,.078);
      }
      T.bakeScenery(o);
    }
    function live(o,id,size=1){
      const b=T.liveAnimal(id);o.add(b);b.scale.multiplyScalar(size);return b;
    }
    function skep(o){
      box(o,wood,0,.267,0,1.21,.127,1.12);
      for(const d of [-1,1])box(o,dark,.47*d,.128,0,.137,.35,.87);
      for(let i=0;i<6;i++){
        const r=.543-.012*i*i;
        ball(o,i%2?0xd89231:0xf4b945,0,.411+.145*i,0,r,.148,r);
      }
      ball(o,dark,0,.515,.523,.108,.096,.034);T.bakeScenery(o);
    }
    zone(P.scent,o=>{
      flowers(node(o),gold,9);flowers(node(o,.85,0,.61),cream);
      const f=animal(node(o,-P.scent.x,-floor(P.scent),-P.scent.z),'Bee',1.3);
      return t=>f({x:P.scent.x+.54*sin(t*2),z:P.scent.z+.4*cos(t*2),yaw:t*2+1.57},t,.82);
    });
    zone(P.hive,o=>{
      skep(node(o));
      const bees=[0,1,2].map(()=>animal(node(o,-P.hive.x,-floor(P.hive),-P.hive.z),'Bee',1.32));
      return t=>bees.forEach((draw,i)=>{
        const p=s.buds&(1<<i)?P.hive:v.flowers[i],a=t*1.81+i*2.094;
        draw({x:p.x+.76*sin(a),z:p.z+.62*cos(a),yaw:a+1.57},t,1.02+.22*sin(t+i));
      });
    });
    v.flowers.forEach((q,i)=>zone(q,o=>{
      const f=node(o);flowers(f,cream);
      const honey=node(o);flowers(honey,gold);
      return ()=>{honey.visible=!!(s.buds&(1<<i));f.visible=!honey.visible;};
    }));
    zone(P.queen,o=>{
      prop(o,'Hollow',0,0,0,1.11);const b=animal(node(o,-P.queen.x,-floor(P.queen),-P.queen.z),'Bee',1.86);
      return t=>{o.visible=step(0)>=2;b({x:P.queen.x+.59*sin(t),z:P.queen.z+.64*cos(t),yaw:t+1.57},t,v.done(0)?1.54:.7);};
    });
    zone(P.mail,o=>{
      prop(o,'Mailbox',0,0,0,.86);const envelope=prop(o,'PropLetter',0,1.13,.29,1.17);
      return t=>{envelope.visible=!step(1);envelope.rotation.z=.19+.11*sin(t*2);};
    });
    zone(P.cord,o=>{
      for(const x of [0,16.08]){
        pole(o,wood,x,.78,-.77,.101,1.56);
        pole(o,gold,x,1.48,-.77,.14,.089);
        const reel=pole(o,teal,x,1.18,-.599,.21,.31);reel.rotation.x=PI/2;
      }
      const line=box(o,0xbe7a36,0,1.18,-.58,1,.032,.042);
      const slip=prop(o,'PropLetter',0,.95,-.577,1.4);
      return t=>{
        const d=step(1)>=2?16.08:s.end?T.clamp(g.x-P.cord.x,.1,16.08):.11;
        line.position.x=d/2;line.scale.x=d;
        slip.position.x=step(1)>=2?8.04+7.46*sin(t*.37):d;
        slip.rotation.z=.14*cos(t*2);slip.visible=step(1)>0;
      };
    },36);
    v.sites.filter(q=>q.journey.startsWith('window')).forEach((q,i)=>zone(q,o=>{
      box(o,dark,0,.519,0,.149,1.1,.19);box(o,wood,0,1.01,0,.86,.54,.59);
      box(o,i?red:gold,0,1.318,0,1,.105,.73);
      for(let j=-1;j<=1;j++)ball(o,i?red:gold,j*.091,1.059,.326,.077,.16,.031).rotation.z=-.58*j;
      const letter=prop(o,'PropLetter',0,1.23,.316,1);
      T.bakeScenery(o);
      return ()=>{letter.visible=!!i&&step(1)>=3;};
    }));
    zone(P.reply,o=>{
      const post=node(o,.87,0,0);
      pole(post,wood,0,.564,0,.074,1.187);
      box(post,red,0,1.147,0,.672,.482,.477);
      box(post,dark,0,1.172,.241,.447,.085,.024);
      box(post,oak,0,1.427,0,.81,.11,.566);
      T.bakeScenery(post);
      const letter=prop(post,'PropLetter',0,1.11,.287,.83);
      return t=>{
        o.visible=step(1)>=3;letter.visible=step(1)===3;
        letter.rotation.z=.112*sin(t*3);
      };
    });
    for(const q of [P.keel,P.jetty])zone(q,o=>{
      const boat=prop(o,'Boat',0,0,0,.62),post=node(o,-1.45,0,.35);
      pole(post,wood,0,.02,0,.122,2.51);
      for(let j=0;j<5;j++)pole(post,j===2?cream:teal,0,.55-j*.162,0,.133,.08);
      const light=lamp(post,0,1.23,0,gold);
      const reeds=Array.from({length:4},(_,i)=>prop(o,'Rush',-1.8-.3*i,-.12,.56-.38*i,1.49));
      const log=prop(o,'Rail',1.85,0,0,.51);
      const crane=live(o,'egret',1.25);
      const shoal=node(o);
      ball(shoal,0xb99763,.175,-.056,-.19,.836,.222,1.34);
      for(let i=0;i<6;i++)ball(shoal,0x887d6a,.8*sin(1.5*i),.043,cos(1.5*i),.178,.132,.202);
      T.bakeScenery(shoal);
      return t=>{
        const ride=v.voyage,aboard=ride&&(ride.age<1.44?ride.from:ride.to)===q;
        const wet=game.nature.level(q.x,q.z)??floor(q);
        o.visible=q===P.keel||step(2)>=3;
        const y=wet-o.position.y;
        const grounded=q===P.keel&&step(2)<2;
        shoal.visible=grounded;shoal.position.y=y;
        boat.position.set(aboard?g.x-q.x:0,grounded?y+.025:y-.124+.034*sin(t*2),aboard?g.z-q.z:0);
        boat.rotation.z=step(2)<2?-.19:.046*sin(t*1.38);boat.rotation.y=aboard?g.yaw:.19;
        light.visible=step(2)>=3;
        log.visible=q===P.keel;log.position.y=y-.21;log.position.z=1.36+.76*v.level+.2*sin(.82*t);
        log.rotation.y=1.19+.17*sin(.85*t);
        for(const a of reeds)a.rotation.z=.15+.13*sin(t*2+a.position.z)+v.level*.26;
        crane.visible=q===P.keel;crane.position.set(-1.96-v.level,.018+y,1+cos(t*.76)*.23);
        T.animalPose(crane,t,0,.76*max(0,sin(t*1.2)));
      };
    });
    function bell(o){
      for(const d of [-1,1])pole(o,wood,.59*d,.95,0,.083,1.91);
      box(o,oak,0,1.87,0,1.67,.147,.32);
      for(let j=-1;j<=1;j++)game.weave.panel(o,j*.376,1.765,-.14,.28,.47,j?red:gold,'stripe');
      return prop(o,'Bell',0,1.32,.27,1.25);
    }
    for(const q of [P.lead,P.flag])zone(q,o=>{
      const a=bell(o);T.bakeScenery(o);
      return t=>{a.rotation.x=(nearby(q)&&g.honk?.78:.086)*sin(t*6);};
    });
    function nearby(q){return dist(g,q)<6;}
    zone(P.arch,o=>{
      const animals=v.sheep.map(()=>animal(node(o,-P.arch.x,-floor(P.arch),-P.arch.z),'Sheep',.79));
      for(const d of [-1,1]){
        const gate=node(o,d*3.41,0,0);gate.rotation.y=-.63*d;
        for(let j=-1;j<=1;j++)pole(gate,wood,j,.468,0,.093,1.07);
        for(const y of [.39,.78])box(gate,oak,0,y,0,2.24,.137,.131);
      }
      T.bakeScenery(o);
      return t=>{o.visible=step(3)>0;animals.forEach((paint,i)=>paint(v.sheep[i],t));};
    });
    zone(P.load,o=>{
      for(const d of [-1,1]){
        box(o,ink,0,.063,.47*d,7.88,.092,.091);
        prop(o,'Crate',2.16*d,0,-.79,.83);
        for(let j=0;j<4;j++)ball(o,d<0?0xe8af41:0x67667b,2.16*d+.21*sin(j*2.4),.64,-.77+.2*cos(j*2.4),d<0?.119:.194);
      }
      for(let j=-5;j<=5;j++)box(o,wood,j*.711,.031,0,.183,.087,1.36);
      const truck=node(o);
      box(truck,0x914931,0,.52,0,1.42,.53,1.04);
      for(const d of [-1,1])for(const x of [-.43,.43]){
        pole(truck,ink,x,.27,d*.502,.221,.122).rotation.x=PI/2;
        ball(truck,gold,x,.27,d*.58,.062);
      }
      const stones=Array.from({length:4},(_,i)=>ball(truck,0xe5a344,i*.294-.42,.861,0,.159));
      const lumps=[-.275,.275].map(x=>ball(truck,0x5f6379,x,.922,.04,.254));
      const frame=node(o,0,0,-.73),beam=node(o,0,1.86,-.61);
      for(const s of [-1,1])pole(frame,wood,1.33*s,1.08,0,.086,2.16);
      box(beam,oak,0,0,0,3.22,.167,.21);
      for(let i=1;i<=3;i++)box(frame,cream,1.33,2.04-i*.19,.108,.254,.066,.072);
      const latch=box(o,teal,1.33,2.04,-.55,.181,.126,.147);
      for(const x of [-1.04,1.04])cord(beam,[x,0,0],[x,-.974,.372],.029,dark);
      T.bakeScenery(beam);T.bakeScenery(frame);
      return t=>{
        const visible=step(4)===0,failed=v.jam&&!s.weight;
        frame.visible=beam.visible=truck.visible=latch.visible=visible;
        if(!visible)return;
        const w=failed?3+v.tilt:s.weight,h=failed?(w===3?0:Math.floor(w/2)):s.heavy;
        const tilt=(w===3&&!h?-.21:(w-3)*.068)+(failed?.054*sin(14*t):0);
        beam.rotation.z=tilt;latch.position.y=2.04-w*.19;
        truck.position.y=.245-w*.069;truck.rotation.z=tilt*.51;
        stones.forEach((p,i)=>{p.visible=i<w-h*2;p.position.x=(i-(w-h*2-1)*.5)*.32-(h?.297:0);});
        lumps.forEach((p,i)=>{p.visible=i<h;p.position.x=h===1?.297:i*.55-.275;});
      };
    });
    zone(P.hoist,o=>{
      const load=prop(o,'Crate',0,0,0,1.16);
      const strap=prop(o,'Bell',0,1.18,0,.77);
      return t=>{o.visible=step(4)>0;load.position.y=s.hook?.54+.06*sin(t*3):0;strap.rotation.z=.21*cos(t*2);};
    });
    zone(P.furnace,o=>{
      // The bellows and brake share the foundry's brick flue and cart track.
      const fixed=node(o),heat=node(o,0,.37,0);
      const offset=P.brake.x-P.furnace.x;
      for(let i=0;i<4;i++){
        const z=-.82-i*.61;
        box(fixed,0x914931,-.096*i,.32,z,1.33,.638,.634);
        box(fixed,ink,-.096*i,.665,z,1.36,.107,.142);
      }
      for(let j=0;j<3;j++){
        box(fixed,j%2?0x904230:0xbb6a40,0,.15+.24*j,-.46,2.26-j*.167,.263,1.33);
        for(const d of [-1,1])box(fixed,ink,d*.953,.63,-.06,.213,.94,.861);
      }
      box(fixed,dark,0,.623,.248,1.86,.731,.126);
      box(fixed,ink,0,1.06,-.27,2.26,.157,1.34);
      const embers=[];
      for(let i=-2;i<=2;i++){
        const a=ball(heat,red,i*.337,.204,.362,.235,.317,.158);
        a.material=a.material.clone();embers.push(a);
        if(i<2)pole(fixed,ink,(i+.5)*.337,.632,.506,.044,.699);
      }
      box(fixed,ink,offset,.229,0,.712,.4,.62);
      for(const z of [-.31,.31])pole(fixed,oak,offset,.46,z,.24,.072).rotation.x=PI/2;
      cord(fixed,[offset,.151,0],[-.82,.148,0],.092,ink);
      for(const z of [.686,1.324])box(fixed,ink,-4.01,.088,z,9.34,.076,.085);
      for(let i=0;i<13;i++)box(fixed,wood,.48-i*.715,.031,1,.161,.069,.95);
      T.bakeScenery(fixed);
      const handle=node(o,offset,.46,0);
      pole(handle,ink,0,.362,0,.063,.76);ball(handle,red,0,.76,0,.139);
      const cart=node(o);
      prop(cart,'Crate',0,.24,0,.98);
      for(const x of [-.34,.34])for(const z of [-.34,.34])pole(cart,ink,x,.18,z,.164,.087).rotation.x=PI/2;
      T.bakeScenery(cart);
      return t=>{
        const lit=step(4)>=2||v.embers>0,temp=v.embers>0?.61:v.done(4)?.31:v.heat;
        heat.visible=lit;handle.rotation.z=v.done(4)?1.03:-.47;
        for(const [i,a] of embers.entries()){
          const c=temp>1?cream:temp>=.5?0xff9b11:red;
          a.scale.y=.1+min(.31,temp*.37)+.048*sin(t*8+i*5);
          a.material.color.setHex(c).convertSRGBToLinear();
          a.material.emissive.copy(a.material.color).multiplyScalar(.18+temp*.5);
        }
        const h=game.rooms;
        cart.position.set(h.ride?g.x-P.furnace.x:v.cart>0?-2.76*(3.2-v.cart):h.rail.x-P.furnace.x,.084,1);
      };
    });
    for(const [i,p] of [P.tap,P.trill].entries())zone(p,o=>{
      prop(o,i?'Nest':'Hollow',0,0,0,.89);
      const bird=live(o,i?'oriole':'pecker',1.48);
      return t=>{
        const alert=nearby(p)&&!g.quiet?1:0;
        bird.position.set(.21,.63+.08*sin(t*2)+alert*.76,0);
        bird.rotation.y=-.9+sin(t*.84)*.32;T.animalPose(bird,t,alert,.86*max(0,sin(t*(i?4:12))));
      };
    });
    zone(P.echo,o=>{
      const pipes=[];
      pole(o,0x87775e,0,.161,0,1.39,.36);
      pole(o,teal,0,.368,0,1.23,.13);
      box(o,wood,0,.61,0,2.28,.306,.44);
      for(let j=-2;j<=2;j++)ball(o,j%2?cream:gold,j*.387,.631,.245,.098,.083,.043);
      for(let i=-2;i<=2;i++){
        const x=i*.39,y=1.65-.28*i;
        pole(o,wood,x,y/2,0,.157,y);
        pole(o,gold,x,y-.18,0,.174,.079);
        pipes.push(ball(o,teal,x,y,.056,.136,.027,.128));
      }
      return t=>pipes.forEach((m,i)=>{m.scale.y=.024+.089*(v.answer||v.heard?.5+.5*sin(t*11-i):0);});
    });
    zone(P.spa,o=>{prop(o,'Cup',1.34,.27,.61,1.16);prop(o,'Stratum0',1.34,-.14,.61,.76);});
    zone(P.rail,o=>{
      for(const d of [-1,1])for(let n=0;n<9;n++){
        const y=floor({x:P.rail.x,z:P.rail.z-n})-floor(P.rail);
        box(o,n%3?ice:cream,1.53*d,y+.06,-n,.14,.164,.94);
      }
      T.bakeScenery(o);return ()=>{o.visible=s.melt;};
    });
    zone(P.seal,o=>{
      for(let i=-2;i<=2;i++)ball(o,i%2?ice:0xe6f9ff,.47*i,.26,0,.37,.86-.16*abs(i),.35);
      T.bakeScenery(o);return ()=>{o.visible=step(6)<2;};
    });
    zone(P.scope,o=>{
      for(let j=0;j<3;j++)cord(o,[0,1.29,0],[.6*sin(2.09*j),0,.6*cos(2.09*j)],.064,wood);
      const tube=node(o,0,1.46,0);
      pole(tube,teal,0,0,0,.242,1.85);pole(tube,gold,0,.86,0,.289,.14);
      ball(tube,ice,0,.953,0,.224,.12,.224);
      const snow=ball(o,0xf8fcfe,0,1.81,0,.92,.29,.32);
      return t=>{snow.visible=!v.done(6);tube.rotation.z=v.done(6)?1.1+.136*sin(.48*t):PI/2;};
    });
    zone(P.moon,o=>{
      prop(o,'Bench',1.93,0,.21,.78);flowers(node(o),iris,11);
      const lit=lamp(o,-.38,.29,0,ice);return ()=>{lit.visible=v.night();};
    });
    zone(P.reflection,o=>{
      const orbs=[-1,0,1].map(i=>ball(o,i?ice:cream,i*1.16,.047,-.3*abs(i),.46,.06,.46));
      return t=>{o.visible=step(7)>0;orbs.forEach((a,i)=>{a.scale.y=.031+.088*max(0,sin(4*t-i));});};
    });
    const mirrors=[P.mirror0,P.mirror1];
    mirrors.forEach((p,i)=>zone(p,o=>{
      pole(o,wood,0,.67,0,.119,1.34);
      const disc=node(o,0,1.44,0);
      mesh(disc,ring,gold,0,0,0,.67,.67,.67);
      ball(disc,ice,0,0,0,.58,.58,.073);
      const beam=node(o,0,1.39,0);
      for(let a=0;a<10;a++)ball(beam,cream,0,-a*.072,.34*a,.05);
      T.bakeScenery(beam);
      return ()=>{
        const d=i?s.right-1:s.left-2;
        beam.rotation.y=T.angle(p,P.star)+d*.67;disc.rotation.y=beam.rotation.y;
        beam.visible=step(7)>=2;
      };
    }));
    zone(P.star,o=>{
      pole(o,teal,0,.33,0,.711,.71);
      const glow=lamp(o,0,.57,0,cream);
      return ()=>{glow.visible=s.left===2&&s.right===1;};
    });
    // The barn opens onto four human-scale cases. Only specimens that have
    // actually been recorded are placed on the shelves.
    zone(m.station,o=>{
      const fixed=node(o),show=node(o),old=node(o);
      const body={x:m.guide.x,z:m.guide.z,key:'Traveler',yaw:1.6,shift:0,stride:0,react:0,workMix:0,waveMix:0};
      const scholar=inhabitant(node(o,-o.position.x,-o.position.y,-o.position.z),body,{i:1,cheer:0});
      for(let j=-8;j<=8;j++)box(fixed,j%3?oak:wood,j*.419,-.031,-.11,.402,.18,2.38);
      for(const d of [-1,1]){
        box(fixed,dark,d*3.48,1.37,-1.18,.177,3,.167);
        cord(fixed,[d*3.48,1.9,-1.18],[d*2.8,2.71,-1.18],.083,wood);
        lamp(fixed,d*3.46,1.43,-.88,gold);
        prop(old,'Crate',d*1.83,.08,-.43,1.14);
        box(old,wood,d*1.38,.386,-.16,2.1,.166,.24).rotation.z=.32*d;
      }
      box(fixed,teal,0,2.83,-1.28,7.54,.23,1.67).rotation.x=.083;
      for(let i=-8;i<=8;i++)box(fixed,i%2?teal:0x367f77,i*.431,2.645,-.51,.425,.289,.113);
      for(let i=-2;i<=2;i++)ball(fixed,cream,i*.15,2.636,-.391,.091,.036,.126).rotation.z=-i*.44;
      const origins=m.cases.map((p,i)=>{
        const b=node(show,p.x-m.station.x,0,p.z-m.station.z);
        box(b,wood,0,.389,0,1.32,.734,.87);
        box(b,oak,0,.756,0,1.39,.112,.91);
        box(b,teal,0,.412,.45,.93,.361,.068);
        ball(b,gold,0,.41,.498,.071);
        return b;
      });
      const [tank,bugs,garden,history]=origins;
      const glass=box(tank,0x65dbeb,0,1.195,0,1.25,.78,.772);
      glass.material=glass.material.clone();glass.material.transparent=true;glass.material.opacity=.32;
      glass.material.depthWrite=false;glass.castShadow=false;
      for(const d of [-1,1]){
        pole(tank,teal,d*.61,1.19,.33,.043,.83);
        box(bugs,oak,d*.58,1.41,-.34,.06,1.24,.14);
      }
      box(tank,teal,0,1.63,0,1.35,.092,.841);
      box(bugs,cream,0,1.34,-.34,1.16,1.02,.094);
      const fish=Array.from({length:4},(_,i)=>prop(tank,'Trout',0,1.05+.112*i,0,.42));
      const specimens=['tiger','darter','morpho','moon'].map((id,i)=>{
        const b=live(bugs,id,.69);b.position.set(i%2?.23:-.23,i<2?1.59:1.11,-.05);return b;
      });
      const plants=[0,1,2].map((a,i)=>{
        const b=node(garden,(i-1)*.356,.799,0);b.scale.setScalar(.51);
        pole(b,wood,0,.212,0,.33,.43);flowers(node(b,0,.376,0),[pink,cream,iris][i]);return b;
      });
      const relic=['Honey','PropLetter','Bell','Bell','Nut','Bird','Camera','Lily'].map((id,i)=>
        prop(history,id,0,1.023,0,i===5?.56:.75));
      const awards=origins.map(q=>ball(q,gold,.49,.382,.481,.117,.147,.047));
      const planters=node(o),arcade=node(o),crown=node(o);
      for(const d of [-1,1]){
        const pot=node(planters,d*3.31,.075,.72);
        pole(pot,wood,0,.25,0,.361,.47);pole(pot,oak,0,.49,0,.4,.105);
        flowers(node(pot,0,.506,0),d<0?pink:iris);
        for(let n=0;n<7;n++){
          const b=n*PI/12;
          box(arcade,n%2?oak:gold,d*3.5*cos(b),2.83+1.385*sin(b),-.83,.19,.48,.25).rotation.z=d*Math.atan2(3.5*sin(b),1.385*cos(b));
        }
        for(let i=0;i<3;i++){
          const x=d*(1.31+i*.51);
          box(crown,teal,x,3.07,-1.04,.445,.48,.096);
          ball(crown,gold,x,3.12,-.98,.091,.114,.061);
        }
      }
      mesh(crown,ring,gold,0,3.63,-.88,.618,.618,.618);
      for(let i=0;i<8;i++)box(crown,cream,0,3.63,-.886,.067,1.098,.116).rotation.z=i*PI/8;
      ball(crown,teal,0,3.63,-.789,.263,.26,.149);
      for(const wing of [planters,arcade,crown])T.bakeScenery(wing);
      let check=-1;
      T.bakeScenery(fixed);T.bakeScenery(old);
      return t=>{
        if(t>=check||t<check-1){
          check=t+.83;
          const stage=game.notebook.stage();
          planters.visible=stage>=1;arcade.visible=stage>=2;crown.visible=stage>=3;
        }
        const watch=dist(g,body)<4;
        body.yaw=T.turn(body.yaw,watch?T.angle(body,g):1.73,.098);
        body.waveMix=watch?.89:0;body.workMix=watch?0:.71;scholar(t);
        old.visible=!m.full();show.visible=m.full();if(!show.visible)return;
        for(const [i,o] of fish.entries()){
          o.visible=!!game.feedback.fish[i];
          const a=t*(1+i*.12)+1.76*i;
          o.position.x=.345*sin(a);o.position.z=.176*cos(a);o.rotation.y=a+PI/2;
        }
        specimens.forEach((q,i)=>{
          q.visible=e.fauna.seen.has(['tiger','darter','morpho','moon'][i])||(i===3&&!!(m.specimens&4))||(i===1&&!!(m.specimens&1));
          if(q.visible)T.animalPose(q,t,.35,0);
        });
        const total=m.count(2);
        plants.forEach((q,i)=>q.visible=total>[0,4,9][i]);
        const id=m.display<0?Math.log2(m.relics&-m.relics):m.display;
        relic.forEach((q,i)=>{q.visible=i===id&&!!m.relics;q.rotation.y=.57*sin(t*.84);});
        awards.forEach((q,i)=>q.visible=m.count(i)===m.goals[i]);
      };
    },39);
    for(const a of m.guests){
      let parent,pose;
      all.push(t=>{
        if(!a.visible){if(parent)parent.visible=false;return;}
        if(!parent){parent=node(scene);pose=animal(parent,a.key,[.86,.73,.94,1.3,.57][a.i],a.i===4?1:0);}
        parent.visible=true;pose(a,t,a.lift);
      });
    }
    // A row of keepsake plinths on the north edge, clear of building plots.
    zone({x:-15.75,z:19.07},o=>{
      const pieces=['Trout','morpho','Lily','Bell'].map((id,i)=>{
        const b=node(o,(i-1.5)*.887,0,0);
        b.scale.setScalar(.745);
        b.position.y=game.map.floor(o.position.x+b.position.x,o.position.z)-o.position.y;
        const stand=node(b);
        for(const d of [-1,1])pole(stand,dark,d*.38,.38,0,.076,.82);
        box(stand,wood,0,.731,0,1.116,.19,.694);
        box(stand,teal,0,.514,.29,.68,.282,.097);
        ball(stand,gold,0,.513,.35,.097,.096,.036);
        pole(stand,gold,0,.854,0,.317,.081);
        T.bakeScenery(stand);
        if(i===1)live(b,id,1.04).position.y=1.21;
        else prop(b,id,0,i===3?1.36:.96,0,i===3?.83:.89);
        return b;
      });
      return ()=>pieces.forEach((q,i)=>q.visible=m.count(i)>=m.goals[i]);
    });
    for(const a of m.rare)zone(a.base,o=>{
      const bird=live(o,a.id,1.41);
      // Rare morphs have a different wing sheen from the common species.
      const tint=new G.Color([0xff9d24,0xc9f5ff,0x7dede3,0xe66939][a.i]).convertSRGBToLinear();
      bird.traverse(q=>{
        if(!q.isSkinnedMesh)return;
        q.geometry=q.geometry.clone();
        const rgb=q.geometry.attributes.color,c=new G.Color();
        for(let i=0;i<rgb.count;i++){
          c.fromBufferAttribute(rgb,i);
          const light=max(c.r,c.g,c.b);
          if(light<.045)continue;
          c.lerp(tint,a.i%2?.38:.62).multiplyScalar(.65+.43*light);
          rgb.setXYZ(i,c.r,c.g,c.b);
        }
      });
      return t=>{
        o.visible=a.visible;if(!o.visible)return;
        o.position.set(a.x,floor(a)+a.height,a.z);bird.rotation.y=a.yaw;
        T.animalPose(bird,t,a.i%2?a.lift:1,0);
      };
    },37);
    const year=game.almanac;
    zone(game.sites.spring,o=>{
      const b=live(o,'robin',.78),festoons=node(o);
      const flags=[];
      for(const d of [-1,1]){
        const x=d*4;
        pole(festoons,wood,x,1.51,2.34,.058,3.4);
        ball(festoons,gold,x,3.25,2.34,.139);
        for(let i=0;i<4;i++){
          const u=d*(.5+i);
          cord(festoons,[u-.5,2.48+.038*(u-.5)**2,2.34],[u+.5,2.48+.038*(u+.5)**2,2.34],.021,cream);
          const flag=node(festoons,u,2.48+.038*u*u,2.34);
          game.weave.panel(flag,0,0,0,.58,.54,[pink,teal,red,ice][i],'stripe',gold);
          flags.push(flag);
        }
      }
      return t=>{
        festoons.visible=l.legacy.festival.active;
        if(festoons.visible)flags.forEach((q,i)=>{
          q.visible=v.done(i)||year.quarter===i%4;
          q.rotation.x=.23*sin(2.9*t+i);
        });
        b.visible=!festoons.visible&&l.period!=='夜晚'&&l.rain<.68;
        if(!b.visible)return;
        const u=7-year.startled,fly=T.smooth(0,1.42,u)*(1-T.smooth(5.45,7,u));
        const arc=4*fly*(1-fly),bob=max(0,sin(t*3.2))**9;
        b.position.set(-1.41-3.38*fly,.074+.072*fly+1.54*arc+.112*bob,1.16+2.51*fly);
        const f=game.frolic,perch=f.perch;
        if(perch){
          // The outbound arc ends at the last perch, even if the player runs away.
          if(!f.awake||!b.userData.perch)(b.userData.perch??=new G.Vector3()).copy(f.crown).sub(o.position);
          const start=b.userData.perch;
          b.position.lerp(start,perch);
          b.position.y+=4*perch*(1-perch)*1.42;
        }
        b.rotation.y=perch>.91?.89+.14*sin(3*t):fly>.04&&fly<.96?(u<4?-.93:2.21):2.61+.41*sin(2.2*t);
        T.animalPose(b,t,max(T.smooth(0,.37,arc),4*perch*(1-perch)),arc>.12?0:max(0,sin(t*1.94)));
      };
    });
    // A small handcart with cloth rolls, a folding canopy and an attendant.
    for(const p of year.stops)zone(p,o=>{
      const cart=node(o,0,0,-.68),goods=node(o,0,0,-.68);
      const seller={x:p.x-.93,z:p.z+.06,key:'Post',yaw:1.2,shift:0,stride:0,react:0,workMix:0,waveMix:0};
      const show=inhabitant(node(o,-o.position.x,-o.position.y,-o.position.z),seller,{i:1,cheer:0});
      for(const d of [-1,1]){
        pole(cart,dark,d*.77,1.16,0,.052,1.91);
        pole(cart,wood,d*.82,.34,0,.345,.119).rotation.z=PI/2;
        pole(cart,gold,d*.89,.34,0,.107,.124).rotation.z=PI/2;
        box(cart,oak,0,.687,d*.392,1.68,.207,.062);
      }
      box(cart,wood,0,.53,0,1.67,.162,.846);
      game.weave.panel(cart,0,2.04,0,1.96,1.45,cream,'awning',teal);
      for(let i=-3;i<=3;i++){
        pole(goods,[red,green,gold,cream,iris,teal,pink][i+3],.212*i,.82,0,.11,.676).rotation.x=PI/2;
      }
      T.bakeScenery(cart);T.bakeScenery(goods);
      return t=>{
        o.visible=year.shop===p;if(!o.visible)return;
        goods.visible=year.sold!==year.day;
        seller.waveMix=dist(g,p)<4.21?.78:0;seller.workMix=seller.waveMix?0:.68;
        seller.yaw=T.turn(seller.yaw,seller.waveMix?T.angle(seller,g):2.17,.12);show(t);
      };
    });
    const frolic=T.frolicView(scene,game,k);
    const meadow=T.commonsView(scene,game,k);
    const halls=game.halls=T.roomsView(scene,game,k);
    const routes=T.sagasView(scene,game,k);
    return t=>{for(const draw of all)draw(t);frolic(t);meadow(t);routes(t);halls.outside(t);};
  };
})(globalThis.Trail,THREE);
