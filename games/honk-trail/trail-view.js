(function(T,G){
  'use strict';
  const W=T.wild,{sin,cos,PI,abs,max,min}=Math;
  T.trailView=function(scene,game,kit,mobile){
    const {node,mesh,stone,cord,pole,box,ring,taper}=kit,a=game.trails;
    const fern=0x629744,sage=0xa6c84b,deep=0x34765a,wood=0x805134,honey=0xffb938,
      cream=0xfff2ce,ice=0xc1eaff,foam=0xe3fff7,slate=0x776e69;
    const bead=new G.SphereGeometry(1,9,6),water=new G.CircleGeometry(1,48);
    const pool=new Map();
    function build(kind,winter,variant){
      const root=node(scene),o=node(root),bud=node(root),motion=[];
      const rand=W.random(kind.charCodeAt(0),kind.length,903);
      const oval=(b,c,x,y,z,w,h=w,d=w)=>mesh(b,bead,c,x,y,z,w,h,d);
      const rock=(b,c,x,y,z,w,h,d)=>mesh(b,stone,c,x,y,z,w,h,d);
      const moss=winter?0xdbeffa:0x83aa40;
      function rosette(b,x,y,z,s,tint=moss,count=7){
        for(let j=0;j<count;j++){
          const t=j*2.4,h=s*(.23+rand()*.37);
          const m=oval(b,j%3===0?tint:winter?0x66879a:j%2?deep:fern,x+.29*s*sin(t),y+h*.33,z+.29*s*cos(t),s*.16,s*.07,h);
          m.rotation.order='YXZ';m.rotation.y=t;m.rotation.x=-.27-rand()*.65;
        }
      }
      function flower(b,x,y,z,c,s){
        const t=rand()*6.28;
        for(let j=0;j<5;j++){
          const u=t+j*1.257;
          oval(b,c,x+.14*s*sin(u),y,z+.14*s*cos(u),.103*s,.058*s,.166*s).rotation.y=u;
        }
        oval(b,honey,x,y+.052*s,z,.093*s,.066*s,.093*s);
      }
      function outcrop(x,y,z,w,h,d){
        rock(o,winter?0x6b788e:0x8d8170,x,y,z,w,h,d).rotation.y=rand()*.35;
        rock(o,moss,x,y+h*.67,z,w*.91,h*.41,d*.93);
      }
      const arch=['echo','perch','ice'].includes(kind);
      if(arch){
        for(const s of [-1,1]){
          for(let i=0;i<4;i++){
            const r=1.03-i*.076,x=s*(2.92-i**2*.041);
            rock(o,[slate,0x978777,0x837774,0x918678][i],x,.38+i*.91,0,r,.82,r).rotation.y=.37*i;
          }
          outcrop(s*3.6,.21,.24,.88,.77,.93);
          for(let i=0;i<4;i++)rosette(o,s*(2.43+.34*i),.02,.92+rand()*.18,.47+rand()*.4);
        }
        for(let j=-3;j<=3;j++){
          const x=j*.876,y=4.74-.078*x*x;
          const k=node(o,x,y-.6,0);k.rotation.z=-.16*x;
          rock(k,j%2?0xa7947a:0x968578,0,-.1,0,.89,.74,.97);
          rock(k,moss,0,.424,0,.86,.25,.93);
          if(j!==0)rosette(k,.26,.54,.34,.61);
          if((j+3)%2===0)for(let t=0;t<7;t++){
            const v=.64+.18*abs(j),f=t/7;
            oval(o,winter?ice:t%2?fern:sage,x+sin(t*2)*.115,y-v*f,.83,.14,.18,.074).rotation.z=.43*sin(t*2);
          }
        }
        if(kind==='perch'){
          bud.position.y=4.71;
          for(let j=0;j<16;j++){
            const t=j*2.4;
            oval(bud,j%2?wood:0xd39851,.47*sin(t),.15+.05*cos(j),.4*cos(t),.37,.076,.082).rotation.y=t;
          }
          for(let j=-1;j<=1;j++)oval(bud,cream,j*.18,.23,.09*j,.137,.092,.33).rotation.x=.47;
        }else if(kind==='echo'){
          const bell=node(root,0,3.68,.09);
          cord(bell,[0,0,0],[0,-.52,0],.044,wood);
          mesh(bell,taper,0xc98831,0,-.72,0,.42,.46,.42);
          pole(bell,honey,0,-.956,0,.46,.077);oval(bell,wood,0,-1.04,0,.095);
          motion.push(t=>bell.rotation.z=.068*sin(t*1.69)+a.echo*.69*sin(t*15));
        }else{
          const pit=node(root,-4.26,0,2.36);
          for(let i=0;i<8;i++){
            const t=i*.785;
            rock(o,slate,-4.26+.57*sin(t),.11,2.36+.57*cos(t),.33,.24,.28);
          }
          oval(pit,0xf37630,0,.15,0,.54,.17,.49);
          for(let j=0;j<4;j++){
            const vapor=oval(pit,cream,0,0,0,.12);
            motion.push((t,p)=>{
              const k=(j*.25+t*.62)%1;
              vapor.position.set(.27*sin(t*2+j),.3+k*1.16,.08*cos(t+j));
              vapor.scale.setScalar(.112*sin(k*PI));
              pit.visible=!game.trip.road.hearths.some(q=>q.vent&&q.doused&&T.dist(q,p)<6);
            });
          }
          for(let j=-3;j<=3;j++){
            const h=1.35+.82*rand();
            const m=rock(bud,j%2?0x88bddd:ice,j*.54,h*.42,0,.59,h,.55);m.rotation.z=-.12*j;
            rock(o,ice,j*.57,3.43-.03*j*j,.51,.17,.37*rand()+.24,.15);
          }
        }
      }else if(kind==='spring'){
        for(let i=0;i<13;i++){
          const t=i*2.4,u=sin(t)*3.16,v=cos(t)*2.46-.35;
          if(v>1.23||abs(u)<1.26)continue;
          outcrop(u,-.16,v,.58+rand()*.42,.36+rand()*.49,.63);
          rosette(o,u*1.12,.03,v*1.11,.7);
        }
        for(let j=-2;j<=2;j++){
          const y=3.24-.29*abs(j);
          outcrop(j*1.05,y*.46,-3.62-.29*abs(j),1.24,y*.65,1.17);
          rosette(o,j*1.04,y+.23,-3.58,.87);
        }
        for(const s of [-1,1]){
          outcrop(s*1.89,.54,-2.79,1.11,1.37,.95);
          rosette(o,s*1.87,1.76,-2.56,.88);
        }
        const body=mesh(root,water,0x4cb7b4,0,-.31,-.32,3.82,3.23,1);
        body.rotation.x=-PI/2;body.castShadow=false;
        body.material=kit.lake;
        for(let i=0;i<7;i++){
          const u=(i-3)*.304,h=3.42-abs(u)*.23;
          const geo=new G.PlaneGeometry(.323,1,1,14),v=geo.attributes.position;
          for(let j=0;j<v.count;j++){
            const k=.5-v.getY(j);
            v.setXYZ(j,v.getX(j)*(1+k*.19),h-(h+.37)*k*k,1.89*k+.11*sin(k*PI));
          }
          geo.computeVertexNormals();
          const m=mesh(root,geo,[0x85d5d2,0x6cbccc,0x9fe5de][i%3],u,0,-3.28+.15*sin(i),1,1,1);
          m.castShadow=false;
          const streak=oval(root,foam,u,0,0,.029,.24,.028);
          motion.push(t=>{
            const k=(t*.97+i*.391)%1;
            streak.position.set(u,h+.03-(h+.32)*k*k,m.position.z+1.94*k+.134*sin(k*PI));
            streak.rotation.x=-Math.atan2(1.92,7.41*k);streak.scale.y=.042+.34*sin(k*PI);
          });
        }
        for(let j=0;j<17;j++){
          const x=rand()*2.45-1.2;
          oval(o,j%2?foam:0xa2e9da,x,-.278,-1.37+rand()*.52,.21+rand()*.33,.091+rand()*.1,.26);
        }
        for(let j=0;j<3;j++){
          const m=mesh(root,ring,foam,0,-.283,-.99,1,1,1);
          m.rotation.x=-PI/2;m.castShadow=false;
          m.material=m.material.clone();m.material.transparent=true;m.material.depthWrite=false;
          motion.push(t=>{
            const k=(j/3+t*.56)%1;
            m.scale.set(.41+k*1.76,.19+k*.95,.061);m.material.opacity=.62*sin(k*PI);
          });
          rosette(o,(j-1)*.47,.03,3.12,.68);
          flower(bud,(j-1)*.47,.38,3.12,0xff9c9f,.94);
        }
      }else if(kind==='vine'){
        outcrop(.38,.09,-1.49,1.63,1.22,1.06);
        cord(o,[-1.42,.34,-.44],[1.43,1.5,-.88],.32,wood);
        cord(o,[.87,1.23,-.78],[1.31,1.91,-.35],.11,wood);
        for(let j=0;j<6;j++)rosette(o,1.29+.05*sin(j),1.96,-.32,.7,.7>rand()?fern:sage,3);
        for(let j=-2;j<=2;j++)rosette(o,j*.54,.61+.19*j,-.92,.77);
        const line=pole(root,0xb99349,0,0,0,.059,1);
        const u=new G.Vector3(0,.94,-.47),v=new G.Vector3();
        motion.push((t,p,done)=>{
          line.visible=!done;
          if(!done){
            const g=game.goose;
            if(a.pull?.p===p)v.set(g.x-p.x+.59*sin(g.yaw),.72,g.z-p.z+.59*cos(g.yaw));
            else v.set(.04,.22,.38);
            kit.tie(line,u,v);
          }
        });
        for(let j=0;j<5;j++)rosette(bud,.058,.25+.14*j,.25-.24*j,.46);
      }else if(kind==='lotus'){
        for(let j=0;j<10;j++){
          const t=2.4*j,r=.61+rand()*1.04;
          const k=node(o,sin(t)*r,.027+rand()*.038,cos(t)*r);
          k.rotation.y=t;
          oval(k,j%2?0x84ac46:0x5b9a49,0,0,0,.42,.036,.34);
          oval(k,0xa6c54b,0,.032,0,.019,.012,.28);
        }
        for(let j=0;j<3;j++){
          const x=.61*sin(j*2),z=.57*cos(j*2);
          oval(o,fern,x,.081,z,.16,.165,.16);
          flower(bud,x,.24,z,[0xff9cba,cream,0xffb7aa][variant],1.41);
          flower(bud,x,.325,z,cream,.76);
        }
        const bubble=mesh(root,ring,foam,0,.041,0,1,1,1);
        bubble.rotation.x=-PI/2;bubble.castShadow=false;
        bubble.material=bubble.material.clone();bubble.material.transparent=true;bubble.material.depthWrite=false;
        motion.push((t,p,done)=>{
          const k=(t*.79+p.x%1+2)%1;
          bubble.visible=!done;bubble.scale.set(.3+k,.28+k,.14);
          bubble.material.opacity=.54*sin(PI*k);
          o.position.y=bud.position.y=.013*sin(t*2.08+p.z);
        });
      }else if(kind==='den'||kind==='leaf'){
        if(kind==='den'){
          for(const s of [-1,1])outcrop(s*.91,.12,-.42,.8,.69,.86);
          outcrop(0,.82,-.58,1.28,.55,.84);
          oval(o,0x422e23,0,.3,-.4,.71,.59,.58);
        }
        if(kind==='leaf'){
          for(const s of [-1,1])rosette(o,s*.61,-.03,-.18,.71);
          for(let j=0;j<3;j++){
            if(variant===0){
              cord(bud,[-.48,.19,.16*j],[.34,.33+.065*j,.2-j*.21],.062,wood);continue;
            }
            if(variant===2){
              const plume=oval(bud,cream,(j-1)*.16,.245,-.18,.116,.073,.44);
              plume.rotation.x=.39;plume.rotation.y=(j-1)*.54;continue;
            }
            const h=.41-j*.086;
            pole(bud,cream,j*.2-.36,h*.5,-.23,.053,h);
            oval(bud,j===0?0xd34d28:0xea8738,j*.2-.36,h,-.23,h*.51,h*.37,h*.51);
          }
        }
        for(let j=0;j<12;j++){
          const t=j*2.4,r=rand()*.69;
          const m=oval(bud,[moss,0xdf8d37,0xb7692e,0xd6b443][j%4],r*sin(t),.042+(.69-r)*.32,r*cos(t),.139,.065,.28);
          m.rotation.y=t;m.rotation.x=-.28;
        }
        rosette(o,-.54,0,-.1,.57);
      }else{
        for(let j=0;j<10;j++){
          const t=j*2.4,x=sin(t)*(.32+rand()),z=cos(t)*(.32+rand()),h=rand()*.43+.51;
          rosette(o,x,.01,z,.54);
          pole(o,fern,x,h*.5,z,.024,h);
          if(kind==='seed'){
            oval(bud,cream,x,h,z,.14);
            for(let k=0;k<5;k++)oval(bud,cream,x+.135*sin(k*1.26),h+.085,z+.135*cos(k*1.26),.074);
          }else{
            flower(o,x,h,z,honey,.46);
            flower(bud,x,h+.054,z,j%2?cream:0xff94b3,1.21);
          }
        }
      }
      T.bakeScenery(o);T.bakeScenery(bud);root.traverse(m=>m.layers.set(2));
      return {root,update(t,p){
        root.position.set(p.x,p.base,p.z);
        const done=a.done.has(p.id),grow=kind==='lotus'||kind==='bloom'||kind==='spring';
        const f=a.last===p?T.smooth(0,.71,1.3-a.t):1;
        const size=grow?(done?f:0):done?1-f:1;
        if(kind==='leaf')bud.rotation.y=p.variant*1.77;
        if(kind==='leaf')bud.position.y=.03*sin(t*2.1+p.x);
        bud.visible=size>.01;bud.scale.setScalar(max(.01,size));
        for(const update of motion)update(t,p,done);
      }};
    }
    return (g,t)=>{
      let veil=0;
      for(const group of pool.values())group.used=0;
      for(const p of W.trailLocal(g.x,g.z)){
        const far=p.small?17:mobile?35:45;
        if(abs(p.x-g.x)>far||abs(p.z-g.z)>far||T.dist(p,g)>far)continue;
        const key=p.kind+(p.i===6?'snow':'')+(p.small?p.variant:'');
        if(!pool.has(key))pool.set(key,{used:0,list:[]});
        const group=pool.get(key),n=group.used++,item=group.list[n]??=build(p.kind,p.i===6,p.variant);
        item.root.visible=true;item.update(t,p);
        if(!p.small&&T.dist(p,g)<13)veil=1;
      }
      for(const {list,used} of pool.values())for(let j=used;j<list.length;j++)list[j].root.visible=false;
      return veil;
    };
  };
})(globalThis.Trail,globalThis.THREE);
