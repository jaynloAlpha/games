// A small set of working structures beside existing landmarks. Stream the
// sites, and merge all immutable timber, masonry and fittings once on approach.
(function(T){
  'use strict';
  const {sin,cos,PI,max,min,abs}=Math;
  const oak=0xc38451,wood=0x955236,bark=0x643937,iron=0x384354,red=0xaa3930,
    cream=0xffefbe,teal=0x256865,brass=0xe7ad45,stone=0x958d8b,leaf=0x528343,
    water=0x4baebe,foam=0x9ce5dc,blue=0x4c6399,night=0x41457b;
  T.sagasView=function(scene,game,k){
    const {box,pole,ball,node,prop,cord,mesh,ring,hoop,taper}=k;
    const {sagas:a,life:l,goose:g}=game,p=a.points,views=[];
    const ready=i=>a.complete(i);
    function zone(q,fn){
      let root,run;
      views.push(t=>{
        const near=abs(g.x-q.x)<33&&abs(g.z-q.z)<33;
        if(!near){if(root)root.visible=false;return;}
        if(!root){
          root=node(scene,q.x,game.map.floor(q.x,q.z),q.z);
          const f=node(root);run=fn(f,root);T.bakeOutside(f);
        }
        root.visible=true;run?.(t);
      });
    }
    function wheel(o,x,y,z,r,c){
      const w=node(o,x,y,z);
      mesh(w,ring,c,0,0,0,r,r,r);
      for(let i=0;i<6;i++){
        const b=i*PI/6;
        box(w,c,0,0,0,r*2,.087,.121).rotation.z=b;
        for(const j of [-1,1])box(w,oak,j*r*cos(b),j*r*sin(b),0,.124,.24,.495).rotation.z=b;
      }
      pole(w,brass,0,0,0,.174,.694).rotation.x=PI/2;
      T.bakeOutside(w);return w;
    }
    function stream(f,o,x,z,n){
      const wet=node(o,x,.078,z);
      for(let i=0;i<n;i++){
        const u=i-(n-1)/2;
        box(f,bark,x+u,.024,z,1,.087,1.31);
        for(const s of [-1,1])box(f,stone,x+u,.104,z+s*.721,.957,.342,.257);
        box(wet,water,u,.063,0,1.01,.049,1.274);
        for(let j=0;j<2;j++)ball(wet,foam,u+.19*cos(i+j),.092,.37*cos(i*4+j),.17,.013,.034);
      }
      T.bakeOutside(wet);return wet;
    }
    zone(p.bed,(f,o)=>{
      const wet=stream(f,o,0,-.68,6),crops=node(o),jam=node(o);
      for(let i=-3;i<=3;i++){
        const x=i*.754;
        box(f,wood,x,.127,-2.22,.634,.273,1.35);
        for(let j=0;j<2;j++){
          const z=-1.93-j*.58;
          for(const d of [-1,1])ball(crops,leaf,x+.12*d,.394,z,.216,.249,.12).rotation.z=-d*.71;
          ball(crops,brass,x,.652,z,.114,.129,.125);
        }
        ball(jam,wood,x*.27,.27+.071*cos(i),-.71+.24*sin(i),.31,.27,.35);
      }
      T.bakeOutside(crops);T.bakeOutside(jam);
      return ()=>{jam.visible=!(a.river&1);wet.visible=ready(0);crops.scale.y=ready(0)?1:.38;};
    });
    zone(p.mill,(f,o)=>{
      const wet=stream(f,o,1.1,-1.23,6);
      for(let j=-3;j<=3;j++)box(f,j%2?wood:oak,-1.76,.84,-1.35+.258*j,1.46,1.91,.251);
      for(const s of [-1,1])box(f,teal,-1.76+.545*s,2.09,-1.35,1.341,.173,2.43).rotation.z=-s*.626;
      box(f,bark,-1.76,.565,-.386,.748,1.144,.172);
      ball(f,brass,-1.51,.661,-.265,.066);
      for(const d of [-1,1])pole(f,wood,d*.82,.674,-1.6,.114,1.44);
      const w=wheel(o,0,1.21,-.96,1.13,wood);
      return t=>{wet.visible=ready(0);w.rotation.z=ready(0)?-t*1.75:a.flip*.24*sin(t*7);};
    });
    zone(p.split,(f,o)=>{
      pole(f,stone,0,.31,-.94,.74,.641);
      const swivel=node(o,0,.786,-.94);
      for(let i=-1;i<=1;i++){
        const u=node(f,0,0,-.94);u.rotation.y=-i*1.17;
        box(u,i===1?leaf:stone,0,.397,-1.3,.64,.41,1.42);
        for(const s of [-1,1])box(u,stone,.37*s,.624,-1.3,.097,.3,1.41);
      }
      box(swivel,oak,0,0,-.45,.683,.111,1.68);
      for(const s of [-1,1])box(swivel,bark,s*.34,.145,-.45,.092,.267,1.71);
      pole(swivel,brass,0,.124,.136,.168,.23);T.bakeOutside(swivel);
      return ()=>swivel.rotation.y=(1-a.channel)*1.17;
    });
    zone(p.head,(f,o)=>{
      for(let i=0;i<14;i++){
        const b=i*PI/7;
        box(f,i%2?stone:0x857271,1.1*cos(b),.375,-.84+1.1*sin(b),.437,.753,.486).rotation.y=-b;
      }
      for(const s of [-1,1])box(f,wood,s*1.081,1.12,-.84,.164,2.49,.169);
      box(f,bark,0,2.283,-.84,2.81,.179,.207);
      pole(f,brass,0,1.45,-.841,.042,1.738);
      const surface=pole(o,water,0,0,-.84,.93,.094);
      return t=>surface.position.y=ready(0)?.635+.053*sin(t*3):.13;
    });
    zone(p.ferry,(f,o)=>{
      for(let i=0;i<6;i++)box(f,oak,0,.098,-.359*i,2.47,.233,.341);
      for(const s of [-1,1])pole(f,bark,s*1.13,.324,-.63,.12,.973);
      const fish=prop(o,'Trout',0,0,-3.41,.76);
      const lines=node(o);
      for(const s of [-1,1]){
        pole(lines,bark,s*.941,.714,-1.52,.068,1.34);
        ball(lines,brass,s*.941,1.39,-1.52,.109);
        box(lines,teal,s*.941,1.16,-1.447,.253,.335,.074);
      }
      T.bakeOutside(lines);
      return t=>{
        lines.visible=fish.visible=ready(0);
        fish.position.x=.945*sin(t*1.8);fish.position.y=.116+.21*sin(t*4);
      };
    });
    function engine(o){
      const car=node(o,0,0,-1.826);
      box(car,iron,0,.551,0,3.53,.279,1.34);
      pole(car,teal,.472,1.146,0,.551,1.952).rotation.z=PI/2;
      pole(car,brass,1.459,1.146,0,.499,.13).rotation.z=PI/2;
      ball(car,cream,1.553,1.36,0,.133);
      pole(car,iron,.915,1.86,0,.181,.68);
      mesh(car,taper,iron,.915,2.138,0,.31,.341,.31).rotation.z=PI;
      box(car,red,-1.04,1.12,0,1.3,.924,1.26);
      for(const u of [-1,1]){
        for(const v of [-1,1])box(car,red,-1.04+.552*u,1.818,v*.544,.129,1,.136);
        box(car,brass,-1.04,1.56,u*.624,1.33,.13,.08);
        for(let i=-1;i<=1;i++){
          const x=i*1.12;
          pole(car,iron,x,.475,u*.625,.398,.182).rotation.x=PI/2;
          pole(car,red,x,.475,u*.723,.287,.067).rotation.x=PI/2;
          ball(car,brass,x,.47,u*.771,.108);
        }
        box(car,brass,0,.433,u*.792,2.462,.092,.101);
      }
      box(car,iron,-1.04,2.373,0,1.737,.18,1.735);
      T.bakeOutside(car);return car;
    }
    for(const [n,q] of a.stations.entries())zone(q,(f,o)=>{
      const dye=[teal,iron,0xab623d,red][n];
      // Leave a gap for the hinged deck at the pasture.
      const end=n===2?3.55:6.66;
      for(let i=-10;i<=(n===2?5:10);i++){
        box(f,bark,i*.62,.027,-1.81,.22,.157,1.87);
        if(abs(i)<=4)box(f,oak,i*.552,.067,.36,.538,.184,1.893);
      }
      function track(x,width){
        box(f,stone,x,-.111,-1.81,width,.216,1.99);
        for(const d of [-1,1])box(f,iron,x,.116,-1.81+.582*d,width,.108,.106);
      }
      function tunnel(x){
        const side=Math.sign(x),portal=node(f,n===1?side*3.68:x,0,-1.81);
        // A stone retaining wall and planted embankment surround the arch.
        for(let i=-1;i<=1;i++){
          const radius=i?1.617:2.164;
          ball(portal,n===1?0xb18569:0x788846,side*2.2,.49,i*1.39,2.08,radius+1.064,2.06);
          ball(portal,n===1?0xc09a74:0x739340,side*2.165,radius+.994,i*1.39,1.942,.774,1.791);
        }
        box(portal,0x242131,0,.95,0,.47,1.98,2.94);
        ball(portal,0x242131,0,1.89,0,.26,1.49,1.44);
        for(const d of [-1,1]){
          box(portal,stone,0,.938,d*1.54,1.16,1.91,.45);
          box(portal,cream,0,1.859,d*1.54,1.31,.198,.53);
          for(let i=0;i<3;i++)ball(portal,n===1?stone:leaf,.18*i-.21,.58,d*(1.96+i*.41),.774,.95-i*.24,.63);
        }
        for(let i=0;i<11;i++){
          const b=(i+.5)*PI/11;
          box(portal,i===5?cream:stone,0,1.91+1.54*sin(b),1.54*cos(b),1.15,.447,.41).rotation.x=-b;
        }
        for(const d of [-1,1])ball(portal,brass,d*.618,3.41,0,.126,.178,.186);
      }
      track((end-6.64)/2,end+6.64);
      tunnel(-6.52);
      if(n===2){
        track(8.93,3.21);
        for(let i=0;i<5;i++)box(f,bark,7.62+i*.62,.027,-1.81,.22,.157,1.87);
        tunnel(10.31);
      }else tunnel(6.55);
      for(const d of [-1,1]){
        box(f,bark,-2.07,.985,.401+d*.63,.177,2.22,.158);
        box(f,dye,-2.07,2.14,.39+.54*d,1.827,.169,1.34).rotation.x=d*.514;
      }
      box(f,wood,-2.07,1.32,.36,1.356,.95,.218);
      const lamps=[];
      for(let i=0;i<4;i++){
        const x=-2.48+i*.269;
        ball(f,bark,x,1.39,.49,.121);lamps.push(ball(o,cream,x,1.39,.526,.122));
      }
      const vines=node(o),car=engine(o);
      for(let i=0;i<19;i++)ball(vines,leaf,-1.61+i*.177,.281+.21*cos(i*3),-1.14+.58*sin(i),.199,.253,.463).rotation.y=i;
      T.bakeOutside(vines);
      const rider=a.riders[n],passenger=prop(o,rider,1.83,.172,.053,.849);
      const legs=['L','R'].map(side=>passenger.getObjectByName(rider+'Leg'+side));
      return t=>{
        for(let k=0;k<4;k++)lamps[k].visible=!!(a.rail&(1<<k));
        vines.visible=n===0&&!(a.rail&1);vines.rotation.y=a.tug?.12*sin(t*8):0;
        car.visible=ready(1)||n===3;
        passenger.visible=ready(1);
        if(passenger.visible){
          // The coach comes back into the platform before passengers get off.
          const u=(t+n*4)%32,go=T.smooth(8,12,u)*(1-T.smooth(24,28,u));
          passenger.position.set(1.79-go*2.83,.172+go*.72,.34-go*2.08);
          passenger.rotation.y=-1.32-.87*go+PI*(T.smooth(21,24,u)-T.smooth(28,31,u));
          for(const [j,leg] of legs.entries())if(leg)leg.rotation.x=go>0&&go<1?(j?1:-1)*.37*sin(t*6):0;
          car.position.x=(n===2?-1:1)*(n===1?1.5:4.37)*(T.smooth(12.4,17,u)-T.smooth(18,23,u));
          passenger.position.x+=car.position.x;
        }
      };
    });
    zone(p.plate,(f,o)=>{
      box(f,iron,0,.131,0,1.62,.228,1.435);
      const deck=node(o,0,.207,-1.81);
      for(let i=0;i<7;i++)box(deck,oak,i*.534+.274,0,0,.51,.182,1.68);
      for(const s of [-1,1]){
        box(deck,bark,1.883,-.14,.727*s,3.857,.263,.18);
        box(deck,iron,1.88,.111,.582*s,3.76,.091,.106);
        box(f,wood,-.238,1.37,-1.81+1.01*s,.191,2.92,.192);
        ball(f,brass,-.238,2.86,-1.81+1.01*s,.162);
      }
      box(f,bark,-.238,2.676,-1.81,.21,.161,2.316);
      const weight=node(o,-.57,1.98,-.77);
      box(weight,iron,0,0,0,.633,.72,.533);
      for(const y of [-.27,.27])box(weight,brass,0,y,0,.674,.085,.586);
      const rope=pole(o,wood,-.57,2.31,-.77,.038,1);
      const w=wheel(o,0,1.131,-.46,.418,iron);
      pole(f,wood,0,.73,-.712,.159,1.536);T.bakeOutside(deck);
      const sheep=prop(o,'Sheep',0,.243,0,.768);
      return t=>{
        const lift=a.bridge?(a.focus===p.plate?max(0,a.pulse-.9)*1.13:0):(3-a.weight)*.36;
        deck.rotation.z=lift;weight.position.y=.53+lift*1.44;
        rope.position.y=(2.78+weight.position.y)*.5;rope.scale.y=2.78-weight.position.y;
        w.rotation.z=a.weight*1.421;sheep.visible=!!a.ram||a.bridge===3;
        if(a.ram){sheep.position.set(a.sheep.x-p.plate.x,.138+.063*abs(sin(8*t)),a.sheep.z-p.plate.z);sheep.rotation.y=T.angle(a.sheep,g);}
        else sheep.position.set(0,.263,0);
      };
    });
    zone(p.bell,f=>{pole(f,wood,0,.81,0,.11,1.68);prop(f,'Bell',0,1.231,0,.921);});
    zone(p.shadow,(f,o)=>{
      pole(f,stone,0,.187,0,1.51,.386);pole(f,cream,0,.389,0,1.34,.113);
      for(let i=0;i<12;i++)box(f,brass,1.14*cos(i*PI/6),.464,1.14*sin(i*PI/6),.288,.046,.077).rotation.y=-i*PI/6;
      pole(f,iron,0,1.126,0,.065,1.32);
      const w=node(o,0,.48,0);
      box(w,night,.56,0,0,1.11,.028,.093);const wings=node(o);
      for(const d of [-1,1])for(let i=0;i<4;i++)ball(wings,brass,(.28+.17*i)*d,.497,.12*i,.128,.043,.255);
      T.bakeOutside(wings);return ()=>{w.rotation.y=l.clock*.0131;wings.visible=!!(a.stars&1);};
    });
    zone(p.chime,(f,o)=>{
      for(const s of [-1,1])box(f,stone,.701*s,1.12,0,.326,2.29,.385);
      box(f,teal,0,2.32,0,2.094,.254,.911);
      const b=prop(o,'Bell',0,1.24,0,1.21),cue=ball(o,cream,0,.56,0,.174);
      return t=>{b.rotation.z=.16*a.echo*sin(t*8);cue.visible=!!(a.stars&2)||a.echo<2.45&&a.echo>.47;};
    });
    zone(p.basin,(f,o)=>{
      pole(f,night,0,.236,0,1.36,.441);pole(f,water,0,.48,0,1.282,.074);
      hoop(f,brass,.51,1.33);
      const plate=node(o,0,.556,0);
      for(let i=0;i<3;i++){
        const b=i*1.811;
        ball(f,cream,cos(b)*1.317,.61,sin(b)*1.317,.137);
        ball(plate,brass,cos(b)*.885,0,sin(b)*.885,.133,.06,.133);
      }
      return ()=>plate.rotation.y=(a.mirror-2)*.953;
    });
    zone(p.gate,(f,o)=>{
      for(let i=0;i<13;i++){
        const b=i*PI/12;
        box(f,i%2?blue:night,1.51*cos(b),1.4+1.51*sin(b),-.68,.45,.412,.69).rotation.z=b;
      }
      for(const d of [-1,1])box(f,night,1.529*d,.71,-.68,.42,1.52,.7);
      const stars=[-1,0,1].map(i=>ball(o,cream,i*.746,2.89-i*i*.175,-.287,.155));
      const dust=node(o);
      for(let i=0;i<9;i++)ball(dust,i%2?brass:cream,cos(i*2.4),i*.291,-.46,.034,.139,.041);
      T.bakeOutside(dust);
      return t=>{stars.forEach((s,i)=>s.visible=!!(a.stars&1<<i));dust.visible=ready(2)||a.meteor();dust.position.y=.281*sin(3*t);};
    });
    return t=>{for(const v of views)v(t);};
  };
})(globalThis.Trail);
