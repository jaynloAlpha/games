// The same silhouette survives from the skyline into the courtyard. Join the
// static architecture once. Add joinery, controls and moving parts up close.
(function(T,G){
  'use strict';
  const W=T.wild,{sin,cos,PI,max,min,hypot,abs}=Math;
  const oak=0x995032,dark=0x513433,brass=0xd48a3d,amber=0xffc254,lit=0xffe09c,
    cream=0xffedc3,red=0xb74028,jade=0x276763,blue=0x36668c,iron=0x424150,
    ash=0x827672,bone=0xf7e4ba,moss=0x779535,leaf=0x537738,ice=0xa4dbea;
  const walls=[0xe5bd78,0x9c5537,0xd9bd92,0xe18452,0xc2a990,0xbb8c58,cream,oak,
    0xb96d43,0xa2533c,0xb57744,ash,0x92b5c6,0xe6aa6b,0x646290,0x7093aa];
  const roofs=[jade,red,red,0x903e33,0x377d7e,leaf,bone,red,iron,iron,leaf,ash,
    0x35567c,0xa63e32,0x37335c,jade];
  T.wonderView=function(scene,kit,game,mobile){
    const {node,mesh,cord,stone}=kit,w=game.wonders,cache=new Map();
    const monuments=T.monumentView(scene,game,mobile);
    const cube=new G.BoxGeometry(),oval=new G.SphereGeometry(1,10,7),
      post=new G.CylinderGeometry(1,1,1,9),conic=new G.ConeGeometry(1,1,8),
      ring=new G.TorusGeometry(1,.077,6,36),tile=new G.CylinderGeometry(1,1,1,6);
    function build(p,close){
      const {j,x,z}=p,root=node(scene,x,p.base,z),o=node(root),after=node(root),before=node(root);
      const updates=[],rand=W.random(x,z,668);
      const put=(geo,c,x,h,z,a,b,d=a,g=o)=>mesh(g,geo,c,x,h,z,a,b,d);
      const box=(...a)=>put(cube,...a),pole=(...a)=>put(post,...a);
      const egg=(c,x,h,z,a,b=a,d=a,g=o)=>put(oval,c,x,h,z,a,b,d,g);
      const rock=(...a)=>put(stone,...a);
      const link=(a,b,r=.072,c=oak,g=o)=>cord(g,a,b,r,c);
      const hoop=(c,x,h,z,r,g=o)=>put(ring,c,x,h,z,r,r,r,g);
      const rot=(c,x,h,z,a,b,d,yaw,g=o)=>{const m=box(c,x,h,z,a,b,d,g);m.rotation.y=yaw;return m;};
      const ground=(u,v)=>T.land(x+u,z+v)-p.base;
      function chimney(x,h,z,r=1){
        pole(red,x,h,z,r,4);pole(dark,x,h+1.8,z,r*1.23,.41);
        if(close)for(let i=0;i<5;i++)pole(oak,x,h-1.6+i*.62,z,r*1.025,.06);
      }
      function smoke(u,v,y,owner=after){
        const steam=new G.SpriteMaterial({map:T.hearthGradient(),color:0xfff3d7,opacity:.36,transparent:true,depthWrite:false});
        for(let i=0;i<(mobile?4:7);i++){
          const m=new G.Sprite(steam);owner.add(m);
          updates.push(t=>{
            const s=(t*.115+i*.283)%1;
            m.position.set(u+s*s*5+sin(i)*s,y+12*s,v+s*cos(i));
            m.scale.setScalar((4+7*s)*sin(s*PI));
          });
        }
      }
      function tower({u,v,w,d,h},floor=0){
        const wall=walls[j],roof=roofs[j],e=min(w,d)*.78;
        if(!close){
          box(wall,u,(floor+h)/2-.64,v,2*w,h-floor+1.28,2*d);
          if(j===12||j===4||j===14){
            put(conic,roof,u,h+e*.52,v,w*1.54,e*1.19,d*1.54);
          }else for(const k of [-1,1]){
            box(roof,u+k*w*.55,h+e*.46,v,hypot(w*1.16,e),.34,d*2+.94).rotation.z=-k*.606;
          }
          box(dark,u,h-.21,v,w*2.22,.51,d*2.22);
          return;
        }
        box(ash,u,floor+.26,v,2*w+.21,.54,2*d+.21);
        const floors=Math.max(1,Math.floor((h-floor)/3.1));
        for(let n=0;n<floors;n++){
          const y=floor+(n+.54)*(h-floor)/floors;
          box(dark,u,y-1.21,v,2*w+.096,.13,2*d+.096);
          for(const sign of [-1,1]){
            box(oak,u+sign*(w-.22),y,v+d,.22,(h-floor)/floors,.23);
            for(const side of [0,1]){
              const a=node(o,u+sign*w*(side?1.008:.51),y,v+d*(side?.28:1.008));
              a.rotation.y=side?sign*PI/2:0;
              box(dark,0,0,0,1.19,1.62,.17,a);
              box(0x335058,0,0,.096,.88,1.32,.11,a);
              box(cream,0,-.72,.18,1.42,.18,.41,a);
              const b=node(after);b.position.copy(a.position);b.rotation.copy(a.rotation);
              box(lit,0,0,.14,.88,1.32,.08,b);
              box(brass,0,0,.208,.062,1.36,.08,a);
              box(brass,0,.13,.208,.96,.076,.08,a);
            }
          }
        }
        box(dark,u,floor+1.11,v+d,1.46,2.29,.19);
        box(roof,u,floor+1.02,v+d+.12,1.19,1.97,.21);
        box(ash,u,floor+.089,v+d+.4,1.98,.22,.87);
        if(j===12||j===14||j===4){
          pole(brass,u,h+e+.63,v,.06,1.51);egg(amber,u,h+e+1.38,v,.197);
          for(let k=0;k<3;k++)box(j===12?ice:brass,u,h-.46+k*.28,v,w*2.26,.09,d*2.26);
        }else{
          box(dark,u,h+e*.99,v,.31,.28,2*d+1.17);
          for(let i=0;i<4;i++)for(const s of [-1,1]){
            const r=w*(.18+i*.265);
            box(j===13?cream:roof,u+r*s,h+e+.14-r*.689,v,.44,.135,d*2+1.04).rotation.z=-s*.606;
          }
        }
      }
      for(const b of p.towers)tower(b);
      function trunk(u,v,h,r){
        if(!close){
          pole(oak,u,h*.5-.62,v,r,h+1.31);
          for(let i=0;i<7;i++){
            const a=PI*i/3,k=i===6?0:r*1.89;
            egg(i%2?leaf:moss,u+k*cos(a),h+1.44+(i===6?3:sin(i*3.4)),v+k*sin(a),r*2.26,r*1.54,r*2.16);
          }
        }else for(let i=0;i<9;i++){
          const a=i*PI/4.5;
          link([u+r*.85*cos(a),h*.81,v+r*.85*sin(a)],[u+r*1.44*cos(a),-.7,v+r*1.44*sin(a)],r*.17,i%2?oak:dark);
          link([u,h*.68,v],[u+3.1*r*cos(a),h,v+3.1*r*sin(a)],r*.29,dark);
        }
      }
      function bell(x,h,z,r,g=o){
        pole(brass,x,h,z,r,1.62*r,r,g);
        egg(amber,x,h+r*.69,z,r,r*.82,r,g);
        pole(amber,x,h-r*.81,z,r*1.24,r*.27,r*1.24,g);
        egg(dark,x,h-r,z,r*.31,r*.4,r*.31,g);
      }
      switch(j){
        case 0:
          trunk(0,-8,18,3.46);
          if(!close){
            for(const s of [-1,1])for(let i=0;i<3;i++){
              const a=[s*3,14-i*1.2,-6],b=[s*(6+i*2),10-i*1.8,-3],c=[s*(10+i*1.72),-.3,2];
              link(a,b,1.3,oak);link(b,c,1.14,oak);
            }
            egg(dark,0,2.9,-4.74,1.85,3.73,.6);
            egg(amber,0,2.9,-4.51,1.29,2.81,.61,after);
          }else{
            for(let i=0;i<21;i++){
              const u=rand()*22-11,v=rand()*7-5;
              link([u,18,v],[u,6+rand()*8,v],.044,leaf);
            }
            for(const s of [-1,1])pole(oak,2*s,2,4,.23,4.52);
            link([-2,3.62,4],[2,3.62,4],.21,oak);
            for(let i=0;i<8;i++)egg(leaf,i*.52-1.8,3.58+sin(i)*.3,4,.53,.32,.43,before);
          }break;
        case 1:
          for(let k=-2;k<=2;k++){
            const h=20-abs(k)*2,u=k*5,v=-7+abs(k)*1.1;
            if(!close){
              put(tile,0xb58248,u,h*.5-1,v,3,h+2);put(tile,moss,u,h,v,3.18,.81);
            }
            for(let n=0;n<(close?6:3);n++){
              const y=3+n*(close?2:4)+sin(k)*.67;
              const m=put(tile,n%2?amber:brass,u+.58*(n%2),y,v+2.54,close?1.14:1.95,.59);
              m.rotation.x=PI/2;
              const hole=put(tile,0x834121,m.position.x,y,v+2.86,close?.82:1.35,.11);hole.rotation.x=PI/2;
            }
          }
          if(!close)for(let i=-7;i<=7;i++)put(tile,amber,i*1.47,9-i*i*.09,0,1.29,1.33,1.24,after);
          else for(let i=0;i<20;i++){
            const a=i*2.4,u=-4+cos(a)*(1+rand()),v=4+sin(a)*(1+rand());
            link([u,0,v],[u,.89,v],.032,leaf);
            for(let k=0;k<5;k++)egg(cream,u+.18*cos(k*1.257),.86,v+.18*sin(k*1.257),.142,.09);
            egg(amber,u,.93,v,.129);
            if(i>7)continue;
            const bee=node(root);egg(amber,0,0,0,.21,.15,.14,bee);egg(iron,.076,0,0,.068,.16,.145,bee);
            for(const s of [-1,1])egg(cream,0,.114,s*.126,.13,.08,.12,bee);
            updates.push(t=>bee.position.set(5*sin(a+t),2.76+sin(t*3+a),1.6*cos(a+t)));
          }break;
        case 2:
          if(!close){
            for(const x of [-15,-6,6,15]){
              box(0xb4613a,x,4,-3,2.86,12,4);
              for(const y of [.66,8.84])box(ash,x,y,-3,3.38,.61,4.52);
            }
            box(dark,0,10,-3,36,2,3.7);
            for(const s of [-1,1])box(iron,0,11.26,-3+s*.84,36,.3,.18);
            const cart=node(root);
            box(red,0,0,0,4,1.82,2.21,cart);box(iron,0,1,0,4.22,.23,2.41,cart);
            for(const s of [-1,1])box(lit,s*.87,.22,1.13,1.33,.8,.13,cart);
            updates.push((t,on)=>cart.position.set(on?15*sin(.44*t):-15,12.42,-3));
          }else{
            for(const s of [-1,1])for(let k=0;k<17;k++){
              const a=k*PI/16;
              box(0xd5a16c,s*4.4*cos(a),5.16+4.43*sin(a),-3,1.05,1.04,4.19).rotation.z=-a*s;
            }
            for(let k=-17;k<=17;k++)box(oak,k,11.08,-3,.37,.17,3.27);
            link([1,.34,-2],[-8,1.3,5],.036,iron);
          }break;
        case 3:
          if(!close)bell(0,11.35,-6.8,1.52);
          else{
            for(const s of [-1,1]){
              link([s*10,6,3],[0,3.87,5],.058,dark);link([0,3.87,5],[0,.69,5],.07,brass);
              for(let i=0;i<10;i++){
                const u=(i+.38)*s;
                egg(i%2?red:amber,u,3.38+.214*abs(u),5-abs(u)*.2,.31,.46,.31,after);
              }
            }
            for(let k=0;k<64;k++)egg(k%3?red:amber,rand()*3.4-1.7,.05+rand()*.22,3.9+rand()*2.26,.31,.081,.24,before).rotation.y=k*1.8;
          }break;
        case 4:{
          if(!close){
            for(const h of [5,11,16])box(0x538078,0,h,-6,9,.42,9);
            hoop(brass,0,13.64,-1.97,2.22);egg(iron,0,13.64,-2,2.21,2.21,.19);
            for(const s of [-1,1])pole(ash,s*6.25,3.57,-3,.55,11);
          }else{
            for(let i=0;i<12;i++)egg(cream,sin(i*PI/6)*1.86,13.64+cos(i*PI/6)*1.86,-1.81,.102);
            link([0,13.64,-1.73],[0,15.36,-1.73],.093,brass);
            link([0,13.64,-1.73],[1.23,13.31,-1.73],.11,brass);
            const b=node(root);bell(0,0,0,1.14,b);
            updates.push((t,on,rise)=>{b.position.set(0,-1.74+rise*4.36,2);b.rotation.z=on?.26*sin(t*2):0;});
            for(const s of [-1,1])link([s*6.25,8,-3],[0,4.74,2],.067,dark);
            link([0,4.74,2],[0,-1.67,2],.083,dark,before);link([0,4.74,2],[0,3.33,2],.083,dark,after);
          }
        }break;
        case 5:{
          if(!close){
            for(let k=0;k<8;k++){
              const r=10.71+Math.sqrt(k)*1.39;
              box(k%2?0x935034:0x87442b,0,k*.76-1,-6,r*1.68,.81,4.94+k*.292);
              for(const d of [-1,1])egg(oak,d*r*.82,k*.76-1,-6,2.48,.53,2.45+k*.146);
            }
            box(dark,0,4.63,-6,27,.45,7.27);
            for(const u of [-6,3]){
              const h=u>0?23:16;
              link([u,3,-6],[u+2,h,-6],.26,dark);
              for(const s of [-1,1])link([u+2,h,-6],[13*s,4.37,-6],.05,dark);
              link([u-3,h-2,-6],[u+6,h-2,-6],.22,oak);
              for(let k=0;k<8;k++)box(k%3===1?0xffd39c:cream,u+1.5-k*.1,h-2.6-k*1.15,-6+sin(k*.43),8-k*.13,1.37,.29,after).rotation.x=cos(k*.43)*.37;
            }
          }else{
            for(let k=-5;k<=5;k++)hoop(brass,k*2,3.03,-2.38,.44);
            for(const s of [-1,1])link([-7,.1,2],[s*8,4.11,-3.18],.084,brass,before);
            for(let k=0;k<56;k++)rock(moss,rand()*20-10,4.66+rand(),rand()*2-4,.58,.48,.52);
          }
        }break;
        case 6:
          if(!close)for(const s of [-1,1])egg(amber,s*4.57,15.27,-8.66,1.23,1.66,.39,after);
          break;
        case 7:
          for(const s of [-1,1])for(let n=0;n<5;n++){
            const u=10*s,v=n*5-10,c=[red,amber,jade,cream,blue][(n+(s+1))%5];
            if(!close){
              pole(oak,u,2,v,.13,6);
              const kite=node(root);
              box(c,0,0,0,2.85,2.85,.12,kite).rotation.z=PI/4;
              box(cream,0,0,.084,.13,4,.079,kite);
              box(brass,0,0,.088,4,.12,.075,kite);
              link([0,-2,0],[.34,-4,0],.042,c,kite);
              const thread=pole(cream,u,4,v,.024,1),start=new G.Vector3(u,4.84,v);
              updates.push((t,on,rise)=>{
                const f=n===0?1:rise,k=t*.84+s+n;
                kite.position.set(u+f*(s*2+sin(k)*3),2.34+f*(10+n*2.7+sin(k*1.7)),v-1-f*(6+2*cos(k)));
                kite.rotation.set(.22+.13*sin(k),s*.36,.22*cos(k));kit.tie(thread,start,kite.position);
              });
            }else{
              box(c,u+.79,4.41,v,1.61,.87,.064);
              for(let i=0;i<4;i++)pole(brass,u,.6+i*.081,v,.17,.052);
            }
          }break;
        case 8:
          if(!close){
            for(let i=0;i<5;i++)for(let n=0;n<21;n++){
              const a=.59+n*.255,r=11.7+i*4,u=r*sin(a),v=r*cos(a),h=ground(u,v);
              rot(i%2?0xbf7346:0x9f573d,u,h-2.04,v,r*.268,3.8,1.14,a);
              rot(oak,u,h-.18,v,r*.267,.25,1.38,a);
            }
            for(const s of [-1,1]){
              link([7+s*2.55,-1,-2],[7+s,16,-2],.41,dark);
              link([7,-1,-2+s*2.5],[7,16,-2+s],.34,oak);
            }
            box(oak,7,15.66,-2,6,.67,6);hoop(iron,7,16,-2,2.16);
            link([6,15,0],[6,0,0],.096,iron);
            const bin=node(root);box(iron,0,0,0,2.7,2.14,2.34,bin);
            egg(amber,0,.99,0,1.1,.61,.96,bin);
            updates.push((t,on)=>bin.position.set(6,1.54+(on?5.67*(1+sin(t)):0),0));
          }else{
            box(iron,-4,.067,4,2.6,.18,2.02);
            for(const d of [-1,1])link([-4+d,.13,5],[5+d,.12,0],.091,brass);
          }break;
        case 9:
          if(!close){
            for(const s of [-1,1]){
              const h=s===1?15:11;chimney(s*7.5,h+1,-6,1.76);
              smoke(s*7.5,-6,h+3.1);
              box(iron,7.5*s,2,-2.55,3.72,4,.66);egg(0xff8739,7.5*s,1,-2.08,1.44,1.03,.34,after);
            }
            for(let i=0;i<5;i++)link([-7,6+i*.52,-6],[7,6+i*.52,-6],.36,i%2?dark:brass);
          }else{
            for(const s of [-1,1]){
              link([7.5*s,.42,-2],[1.2*s,.28,6],.28,iron);
              link([7.5*s,.56,-2],[1.2*s,.44,6],.18,0xff992f,after);
            }
            pole(iron,0,.06,6,1.6,.45);pole(amber,0,.33,6,1.35,.19,1.35,after);
            for(let i=0;i<5;i++)box(i%2?oak:dark,-4,.23+i*.28,0,1.56,.25,1.72);
          }break;
        case 10:
          for(const u of [-11,0,11]){
            trunk(u,-6,20,2.15);
            if(!close){
              box(oak,u,10.73,-6,11.31,.53,11.26);
              for(const d of [-1,1]){
                link([u,5,-5],[u+d*4,10,-2],.26,dark);
                box(cream,u+d*3.2,12.84,-6,3.1,3.74,5.12);
                put(conic,jade,u+d*3.2,15.61,-6,3.62,2.78);
              }
            }else for(let i=0;i<11;i++)box(oak,u-5+i,11,-6,.95,.059,11);
          }
          if(!close){
            box(oak,0,10.69,-1,10,.62,4);
            link([3,12.61,0],[3,12.61,4],.19,dark);link([3,10.7,0],[3,12.6,0],.21,dark);
            link([3,12.6,4],[3,.93,4],.061,brass,before);
            const basket=node(root);
            for(let k=0;k<7;k++)pole(k%2?oak:brass,0,.19*k,0,1+.055*k,.2,1+.055*k,basket);
            for(const d of [-1,1])link([1.27*d,1.1,0],[0,2.5,0],.062,brass,basket);
            updates.push((t,on,rise)=>basket.position.set(3,.16+rise*(9.76+.14*sin(t)),4));
          }break;
        case 11:
          for(const s of [-1,1])for(let i=0;i<3;i++){
            const u=(6.5+i*2.4)*s,v=5-i*7,h=12+i*3;
            const statue=node(o,u,0,v);statue.rotation.y=-s*.81;
            if(!close){
              box(ash,0,h/2-.3,0,5.39,h,4.42,statue);
              box(0x70655c,0,h-.54,0,6.21,1.17,5,statue);
              rock(moss,0,h+.27,0,3.74,.78,3.08,statue);
              box(0xa59675,0,h-4,2.5,1.19,3.22,1.06,statue);
              box(dark,0,h-6,2.26,2.38,.36,.26,statue);
              for(const d of [-1,1]){
                box(0x5e544e,d*1.42,h-3.15,2.23,1.6,.45,.47,statue);
                box(0xb0a485,d*1.32,h-2.32,2.23,2.44,.64,.83,statue).rotation.z=d*.19;
                const b=node(after,u,0,v);b.rotation.y=statue.rotation.y;
                egg(amber,d*1.42,h-3.15,2.44,.89,.62,.34,b);
              }
            }else for(let k=0;k<5;k++)box(k%2?ash:0x695f56,0,.26+k*.39,0,7-k*.28,.41,6-k*.22,statue);
          }break;
        case 12:
          if(!close){
            const gate=node(root);
            for(let i=-8;i<=8;i++){
              box(iron,i*.5,5,-3,.168,10,.31,gate);
              put(conic,brass,i*.5,.32,-3,.24,.81,.24,gate).rotation.z=PI;
            }
            for(const y of [1.3,5.7,8.3])box(brass,0,y,-3,8.61,.27,.5,gate);
            for(const d of [-1,1])for(let n=0;n<3;n++)egg(lit,d*9,9+4*n,1.51,.61,1.29,.21,after);
            updates.push((t,on,rise)=>gate.position.y=rise*9.45);
          }else for(let n=0;n<12;n++)put(conic,ice,rand()*3.1-1.55,.35,4+rand()*.73,.46,1+rand()*1.67,.42,before).rotation.z=rand()-.5;
          break;
        case 13:
          if(!close){
            for(const s of [-1,1]){
              chimney(11*s,7,-5,.61);smoke(11*s,-5,9);
              link([s*7,1.37,3],[s*5,.53,3],.21,moss);
              link([s*5,.53,3],[s*5,-.73,3],.116,ice,after);
            }
            smoke(0,0,-.64);
          }else for(let n=0;n<45;n++){
            const a=n*PI/22.5,u=6.48*cos(a),v=1+6.8*sin(a);
            rock(n%3?ash:0x756352,u,-.41,v,.64,.39+rand()*.34,.67);
          }break;
        case 14:
          if(!close){
            for(let k=0;k<4;k++)pole(k%2?iron:brass,0,k*1.27+.32,-5,5-k*.57,1.34);
            const centre=node(root,0,21,-5);centre.scale.setScalar(1.86);
            for(let i=0;i<4;i++){
              const q=node(centre);q.rotation.set(i*1.1,.49*i,i);
              hoop(i%2?brass:amber,0,0,0,9-i*1.43,q);
              egg([ice,red,amber,cream][i],9-i*1.43,0,0,1,1,1,q);
            }
            egg(lit,0,0,0,2.54,2.54,2.54,centre);
            updates.push((t,on)=>centre.rotation.y=on?t*.28:0);
          }else for(let i=0;i<12;i++){
            const a=i*PI/6;egg(amber,4.76*sin(a),1.69,-5+4.76*cos(a),.24);
          }break;
        case 15:
          for(const s of [-1,1]){
            if(!close){
              pole(0x537b8d,9*s,4.6,-5,1.91,14);pole(brass,9*s,11.48,-5,2.25,.58);
              const moon=node(root);
              for(let i=0;i<19;i++){
                const a=i*.175-1.57,b=a+.175;
                link([cos(a)*7*s,7*sin(a),0],[cos(b)*7*s,7*sin(b),0],.22+.65*cos(a),lit,moon);
              }
              updates.push((t,on,rise)=>moon.position.set((2.11-rise*2.11)*s,11.43+sin(t)*.18,-5));
              link([s*9,11,-5],[s*7,10,-5],.44,brass);
            }else for(let k=0;k<6;k++)pole(k%2?brass:iron,9*s,k*.86,-5,2.14,.29);
          }break;
      }
      if(close){
        // Foundations and local boundaries follow the actual banks. Leave the
        // main approach and the centre of every playable space clear.
        if(p.water){
          for(let i=0;i<68;i++){
            const a=i*2.4,u=cos(a)*(j===13?6.94:14.67),v=(j===13?1:-2)+sin(a)*(j===13?7.48:12.75);
            const h=ground(u,v);
            if(abs(u)<3||h< -1.49||i%7===1)continue;
            const r=.37+rand()*.79;
            rock(i%3?0x796b63:0x8c8779,u,h-.13,v,r,r*.76,r*.84);
            if(i%3===0)rock(j===13?cream:moss,u,h+.29*r,v,r*.89,.43*r,r*.73);
            if(i%2===0)for(let n=0;n<4;n++)egg(j===13?leaf:0x71a04f,u,h+.32,v,.091,.91*rand()+.25,.12).rotation.z=.42*rand()-.21;
          }
        }
        if([0,2,3,12,13,14].includes(j)){
          for(const s of [-1,1]){
            const z=j===13?11:9;
            for(let k=0;k<6;k++){
              const u=s*(4.3+1.86*k),v=z-.12*k*k,h=ground(u,v);
              if(j===2&&s<0||j===13&&k<2||j===12&&k>3)continue;
              const masonry=j===12||j===14,c=masonry?0x87878a:oak;
              if(k>0&&!(k===2&&j===13)){
                const a=u-s*1.86,b=z-.12*(k-1)**2;
                if(masonry){
                  const m=box(c,(a+u)/2,h+.38,(v+b)/2,hypot(1.86,b-v),.78,.51);
                  m.rotation.y=Math.atan2(b-v,u-a);
                }else for(const y of [.42,.84])link([u,h+y,v],[a,ground(a,b)+y,b],.088,oak);
              }
              box(c,u,h+.52,v,.39,1.36,.36);
              box(masonry?cream:dark,u,h+1.19,v,.5,.156,.51);
              if(k===0||j===13&&k===2){
                box(brass,u,h+1.41,v,.22,.6,.22);
                box(lit,u,h+1.93,v,.53,.62,.52);
                put(conic,roofs[j],u,h+2.41,v,.59,.46);
              }
              for(let n=0;n<3;n++){
                const x=u+rand()*.88-.44;
                egg(n%2?leaf:moss,x,h+.21,v+.37,.5,.32+rand()*.42,.56);
                if(j===12)egg(ice,x,h+.63,v+.37,.49,.23,.47);
              }
            }
          }
        }
        if(j===10)for(const u of [-11,0,11]){
          for(const d of [-1,1]){
            const a=u+d*3.2;
            for(const h of [11.41,13.02,14.46])box(oak,a,h,-3.37,3.23,.19,.22);
            for(const r of [-1,1])box(dark,a+r*1.36,12.92,-3.35,.16,3.76,.21);
            box(dark,a,12.26,-3.29,1.36,2.41,.18);
            egg(lit,a,13.96,-3.23,.45,.45,.12);
            for(let i=0;i<6;i++)pole(oak,a-1.5+i*.61,11.49,-1.16,.087,1.07);
            link([a-1.58,12,-1.16],[a+1.58,12,-1.16],.09,oak);
            for(let k=0;k<13;k++){
              const x=u+cos(k*2.4)*5,v=-6+sin(k*2.4)*5;
              egg(k%3?leaf:moss,x,20+rand()*2,v,2+rand(),2.5,2+rand());
            }
          }
        }
      }
      if(close){
        // At a water feature the fittings are supported by piles under the waterline.
        for(const q of w.points[j]){
          const u=q.x-x,v=q.z-z,y=max(-.62,ground(u,v));
          if(['潜水','泡汤','鸣叫','低飞','轻步','冲刺','扇风'].includes(q.word)){
            if(q.word==='潜水')for(let k=0;k<4;k++){
              const m=egg(ice,u,-.6,v,.101);
              updates.push(t=>{const r=(t*.67+k*.25)%1;m.position.set(u+.26*cos(k),-1.01+.68*r,v+.25*sin(k));m.scale.setScalar(.115*sin(PI*r));});
            }
            if(j===14||j===11)for(let k=0;k<16;k++){
              const a=PI*k/8;
              rot(k%4?ash:brass,u+1.76*sin(a),y+.034,v+1.76*cos(a),.57,.085,.39,a);
            }
            continue;
          }
          const h=q.word==='收绳'?11:y;
          const fitting=node(root,u,h,v);
          if(q.word==='转镜'){
            pole(jade,0,0,0,.19,4,.19,fitting);
            hoop(brass,0,1.4,0,.93,fitting);
            egg(ice,0,1.4,0,.86,.86,.14,fitting);
            updates.push((t,on,r)=>fitting.rotation.y=-r*2.04);
          }else if(['拉钟','解藤','系绳','解锚','解线'].includes(q.word)){
            pole(dark,0,-.17,0,.137,2.43,.137,fitting);
            for(let i=0;i<6;i++)pole(i%2?brass:cream,0,.41+i*.079,0,.183,.078,.183,fitting);
            hoop(red,0,1.08,0,.29,fitting);
            updates.push(()=>fitting.visible=w.stage[j]===q.step);
          }else{
            box(iron,0,-.37,0,.62,2.31,.54,fitting);
            const wheel=node(fitting,0,.91,.28);
            if(['绞盘','引水','校准'].includes(q.word)){
              hoop(red,0,0,0,.63,wheel);
              for(let i=0;i<4;i++)box(brass,0,0,0,.089,1.26,.07,wheel).rotation.z=i*PI/4;
            }else{
              link([0,-.46,0],[0,.59,0],.083,brass,wheel);egg(red,0,.62,0,.212,.212,.212,wheel);
            }
            updates.push(()=>{wheel.rotation.z=w.stage[j]>q.step?-.78:.69;fitting.visible=j!==12||w.stage[j]>0;});
          }
          T.bakeOutside(fitting.children.find(m=>m.isGroup)||fitting);
        }
      }
      if(!close){
        // A pair of webbed prints survives on the inlay after taking a rubbing.
        const seal=node(root,p.hall.mx,.218,p.hall.mz);
        for(const d of [-1,1]){
          const foot=node(seal,d*.36,0,d*.24);
          foot.rotation.y=-d*.32;
          egg(dark,0,0,0,.24,.028,.22,foot);
          for(let i=-1;i<=1;i++)egg(dark,i*.16,0,-.23+.049*abs(i),.101,.031,.2,foot);
        }
        const band=hoop(lit,0,-.072,0,1.12,seal);band.rotation.x=-PI/2;
        T.bakeScenery(seal);
        updates.push(()=>seal.visible=w.seals.has(j));
      }
      for(const g of [o,before,after]){
        if(close)T.bakeOutside(g);else T.bakeScenery(g);
      }
      root.traverse(m=>m.layers.set(2));
      return {root,show(d,t){
        const on=w.stage[j]===2,rise=on?(w.active===p?T.smooth(0,2.5,w.age):1):0;
        after.visible=on;before.visible=!on;
        if([0,3,5,12].includes(j))before.visible=!w.stage[j];
        for(const fn of updates)fn(t,on,rise);
      }};
    }
    return (g,t)=>{
      monuments(g);
      let veil=W.front.at(g.x,g.z,89)?1:0;
      for(const [k,q] of cache){
        q.root.visible=false;
        if(T.dist(W.front.list[k>>1],g)<(k%2?156:415))continue;
        // Only dispose the merged buffers, never the workshop’s shared meshes.
        q.root.traverse(m=>{
          if(m.isMesh&&m.material.vertexColors){m.geometry.dispose();m.material.dispose();}
          if(m.isSprite)m.material.dispose();
        });
        q.root.removeFromParent();cache.delete(k);
      }
      for(const p of W.front.list){
        const d=T.dist(p,g);
        if(d>(game.trip.flight?(mobile?310:370):157))continue;
        if(d<22)veil=1;
        for(const close of [false,true]){
          if(close&&d>(mobile?52:73))continue;
          const k=2*p.j+Number(close);
          if(!cache.has(k))cache.set(k,build(p,close));
          const q=cache.get(k);q.root.visible=true;q.show(d,t);
        }
      }
      return veil;
    };
  };
})(globalThis.Trail,THREE);
