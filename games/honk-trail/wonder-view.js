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
    const {node,mesh,cord}=kit,w=game.wonders,cache=new Map();
    const monuments=T.monumentView(scene,game,mobile,kit.groundAt);
    const cube=new G.BoxGeometry(),oval=new G.SphereGeometry(1,10,7),
      post=new G.CylinderGeometry(1,1,1,9),conic=new G.ConeGeometry(1,1,8),
      ring=new G.TorusGeometry(1,.077,6,36),tile=new G.CylinderGeometry(1,1,1,6);
    const hip=new G.CylinderGeometry(0,Math.SQRT2,1,4,1,false,PI/4).translate(0,.5,0);
    const gable=new G.CylinderGeometry(1,1,1,3).rotateX(-PI/2).scale(2/Math.sqrt(3),2/3,1).translate(0,1/3,0);
    function build(p,close){
      const {j,x,z}=p,root=node(scene,x,p.base,z),o=node(root),after=node(root),before=node(root);
      const canopy=(j===0||j===10)&&!close?node(root):null;
      const leaves=canopy&&T.grove.foliage(canopy,mobile);
      const updates=[],rand=W.random(x,z,668);
      const put=(geo,c,x,h,z,a,b,d=a,g=o)=>mesh(g,geo,c,x,h,z,a,b,d);
      const box=(...a)=>put(cube,...a),pole=(...a)=>put(post,...a);
      const egg=(c,x,h,z,a,b=a,d=a,g=o)=>put(oval,c,x,h,z,a,b,d,g);
      const link=(a,b,r=.072,c=oak,g=o)=>cord(g,a,b,r,c);
      const hoop=(c,x,h,z,r,g=o)=>put(ring,c,x,h,z,r,r,r,g);
      const rot=(c,x,h,z,a,b,d,yaw,g=o)=>{const m=box(c,x,h,z,a,b,d,g);m.rotation.y=yaw;return m;};
      const ground=(u,v)=>kit.groundAt(x+u,z+v)-p.base;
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
      function cover(u,v,r,color){
        const {w,d,crest,rise}=r;
        if(r.kind==='spire'){
          put(conic,color,u,crest-rise*.5,v,w,rise,d);
        }else if(r.kind==='hip'){
          put(hip,color,u,crest-rise,v,w,rise,d);
          for(const s of [-1,1]){
            box(dark,u+s*w,crest-rise-.06,v,.103,.16,2*d);
            box(dark,u,crest-rise-.06,v+s*d,2*w,.16,.103);
          }
        }else{
          const pitch=Math.atan2(rise,w),half=.142;
          for(const k of [-1,1]){
            box(color,u+k*(w*.5-half*sin(pitch)),crest-rise*.5-half*cos(pitch),v,
              hypot(w,rise),half*2,d*2).rotation.z=-k*pitch;
          }
          // Close both gables, including the underside visible on approach.
          for(const s of [-1,1])put(gable,walls[j],u,crest-rise,v+s*(d-.5),w-.16,rise-.12,.13);
        }
      }
      function tower({u,v,w,d,h,roof:profile},floor=0){
        const wall=walls[j],roof=roofs[j],e=min(w,d)*.78;
        if(!close){
          box(wall,u,(floor+h)/2-.64,v,2*w,h-floor+1.28,2*d);
          cover(u,v,profile,roof);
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
        box(dark,u,floor+2.27,v+d+.21,1.94,.18,.31);
        for(const side of [-1,1]){
          box(oak,u+side*.69,floor+1.17,v+d+.23,.134,2.07,.21);
          box(oak,u,floor+1.13+side*.63,v+d+.248,1.17,.096,.064);
        }
        egg(brass,u+.37,floor+1.09,v+d+.29,.092);
        if(profile.kind==='ridge'){
          const pitch=Math.atan2(profile.rise,profile.w);
          for(const s of [-1,1]){
            box(dark,u+s*profile.w*.5,profile.crest-profile.rise*.5-.127,
              v+profile.d,Math.hypot(profile.w,profile.rise),.239,.17).rotation.z=-pitch*s;
            link([u+s*w*.68,h+.01,v+d+.089],[u,h+profile.rise*.83,v+d+.089],.081,oak);
          }
          box(oak,u,h+profile.rise*.45,v+d+.091,.146,profile.rise*.93,.14);
        }
        if(j===12||j===14||j===4){
          pole(brass,u,h+e+.63,v,.06,1.51);egg(amber,u,h+e+1.38,v,.197);
          for(let k=0;k<3;k++)box(j===12?ice:brass,u,h-.46+k*.28,v,w*2.26,.09,d*2.26);
        }
      }
      for(const b of p.towers)tower(b);
      function trunk(u,v,h,r){
        if(!close){
          pole(oak,u,h*.5-.62,v,r,h+1.31);
          // A high back, low spreading arms and a clear arch over the doorway.
          for(let k=0;k<9;k++){
            const a=k*PI/4.5,t=1+.17*sin(2.4*k);
            leaves.add(u+2.68*r*cos(a),h+1.2+1.32*cos(2*a)-sin(a),v+2.47*r*sin(a),
              5.37*t,3.64*t,4.69*t,k+1,true);
          }
          for(let i=0;i<6;i++){
            const a=i*2.4;
            leaves.add(u+4.2*cos(a)-1.6,h+5.05+1.28*sin(a),v+4*sin(a)-1,6.17,4.16,5.97,i+8);
          }
          for(const s of [-1,1])for(let i=0;i<3;i++){
            const x=s*(5.22+i*2.1);
            for(let m=0;m<2;m++){
              const a=x+s*(.51+1.68*m);
              leaves.add(a,16.94+.67*m+.57*sin(x),-4.71,3.96,2.36,4.31,11+i*2+m+s,true);
            }
          }
        }else for(let i=0;i<9;i++){
          const a=i*PI/4.5;
          if(sin(a)>.74)continue;
          if(abs(cos(a))<.66)link([u+r*.85*cos(a),h*.81,v+r*.85*sin(a)],[u+r*1.44*cos(a),-.7,v+r*1.44*sin(a)],r*.17,i%2?oak:dark);
          link([u,h*.68,v],[u+3.1*r*cos(a),h,v+3.1*r*sin(a)],r*.29,dark);
        }
      }
      function bell(x,h,z,r,g=o){
        // The bronze skirt rolls back into the hollow casting, including
        // the underside visible to a swimming goose.
        const profile=[[.03,-.48],[.52,-.48],[.78,-.72],[.94,-.83],[1.04,-.81],
          [1.042,-.72],[.89,-.59],[.78,-.29],[.69,.51],[.58,.74],[.32,.86],[.02,.89]];
        const shell=new G.LatheGeometry(profile.map(pt=>new G.Vector2(...pt)),mobile?16:24);
        put(shell,brass,x,h,z,r,r,r,g);
        for(const [height,radius] of [[-.69,1.012],[-.42,.848],[.47,.71],[.59,.68]]){
          const rim=hoop(amber,x,h+height*r,z,r*radius,g);
          rim.rotation.x=PI/2;rim.scale.z*=.45;
        }
        pole(dark,x,h-.67*r,z,r*.096,.63*r,r*.096,g);
        egg(0x873e26,x,h-.99*r,z,r*.23,r*.25,r*.23,g);
        pole(iron,x,h+1.065*r,z,.102*r,.57*r,.102*r,g);
        hoop(amber,x,h+1.23*r,z,r*.235,g);
      }
      switch(j){
        case 0:
          trunk(0,-8,18,3.46);
          if(!close){
            egg(dark,0,2.9,-4.74,1.85,3.73,.6);
            egg(amber,0,2.9,-4.51,1.29,2.81,.61,after);
          }else{
            // Vines are attached to individual boughs in the masonry batch.
            for(const s of [-1,1]){
              pole(oak,2*s,2,4,.23,4.52);
              for(const h of [.41,3.64,4.11])pole(h===.41?ash:dark,2*s,h,4,h===.41?.36:.288,h===.41?.88:.19);
              link([2*s,2.94,4],[1.23*s,3.79,4],.121,oak);
              for(let k=0;k<3;k++){
                const u=s*(2-.29*k);
                link([u,3.81,4.22],[u,3.02-.46*k,4.27],.036,leaf,before);
                for(let i=0;i<5;i++)egg(i%2?leaf:moss,u+.125*(i%2?1:-1),3.78-i*(.21+.106*k),
                  4.26,.161,.256,.087,before).rotation.z=i%2?.81:-.82;
              }
            }
            link([-2.53,3.82,4],[2.53,3.82,4],.223,oak);
            link([-2,.91,4],[2,.91,4],.142,oak,before);
            // A diamond lattice follows the curved amber window.
            for(const s of [-1,1])for(let i=-2;i<=2;i++){
              let last;
              for(let k=-18;k<=18;k++){
                const v=k*.151,u=s*v*.56+i*.84;
                const t=1-(u/1.29)**2-(v/2.81)**2;
                if(t<=0)continue;
                const pt=[u,v+2.9,-4.51+.61*Math.sqrt(t)];
                if(last)link(last,pt,.051,dark,after);
                last=pt;
              }
            }
            for(let i=-2;i<=2;i++)box(ash,i*.68,.04,-3.73+.11*cos(i),.65,.24,.87);
          }break;
        case 1:
          if(close)for(let i=0;i<20;i++){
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
          }else{
            for(let k=-17;k<=17;k++)box(oak,k,11.08,-3,.37,.17,3.27);
            link([1,.34,-2],[-8,1.3,5],.036,iron);
          }break;
        case 3:
          if(!close)bell(0,11.29,-5.23,1.31);
          else{
            for(const s of [-1,1]){
              link([s*10,6,3],[0,3.87,5],.058,dark);
              if(s===1){
                link([0,3.87,5],[0,.89,5],.052,brass);
                hoop(brass,0,.89,5,.257);
              }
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
            const b=node(root);bell(0,0,0,1.14,b);T.bakeOutside(b);
            const rope=pole(dark,0,3,2,.083,1,.083,root);rope.name='bell-cable';
            updates.push((t,on,rise)=>{
              b.rotation.z=on?.26*sin(t*2):0;
              b.position.set(1.66*sin(b.rotation.z),-1.74+rise*4.36,2);
              const handle=b.position.y+1.66*cos(b.rotation.z);
              rope.position.y=(4.74+handle)*.5;rope.scale.y=4.74-handle;
            });
            for(const s of [-1,1])link([s*6.25,8,-3],[0,4.74,2],.067,dark);
          }
        }break;
        case 5:{
          if(!close){
            for(const u of [-6,3]){
              const h=u>0?23:16;
              link([u,3,-6],[u+2,h,-6],.26,dark);
              for(const s of [-1,1])link([u+2,h,-6],[13*s,4.37,-6],.05,dark);
              link([u-3,h-2,-6],[u+6,h-2,-6],.22,oak);
            }
          }else{
            for(const s of [-1,1])link([-7,.1,2],[s*8,4.11,-3.18],.084,brass,before);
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
              const kite=node(root),frame=node(kite);
              const point=(i,j)=>{
                const y=1-j/5,w=(1-abs(y))*(1.87+.34*sin(n));
                return [i*w,y*1.78-.22,.59*(1-i*i)*(1-y*y)+.15*y];
              };
              // Bowed paper on crossed bamboo spars. Cut the two faces
              // from the same net so the painted chevrons meet at the keel.
              const cloth=[[],[]];
              for(let j=0;j<10;j++)for(let k=-3;k<3;k++){
                const a=k/3,b=(k+1)/3,P=point(a,j),Q=point(b,j),R=point(b,j+1),S=point(a,j+1);
                const ink=(j===4||j===5||abs(k+.5)<1&&j<7||j===8)?1:0;
                cloth[ink].push(...P,...S,...R,...P,...R,...Q,...R,...S,...P,...Q,...R,...P);
              }
              cloth.forEach((xyz,i)=>{
                const sheet=new G.BufferGeometry();
                sheet.setAttribute('position',new G.Float32BufferAttribute(xyz,3));
                sheet.setIndex(Array.from({length:xyz.length/3},(_,i)=>i));sheet.computeVertexNormals();
                put(sheet,i?(n===3?red:cream):c,0,0,0,1,1,1,frame);
              });
              for(let m=0;m<6;m++)link(point(m/3-1,5),point((m+1)/3-1,5),.038,dark,frame);
              link(point(0,0),point(0,10),.041,oak,frame);
              const tails=node(kite,0,-2,-.15);
              for(let m=0;m<6;m++){
                const pt=a=>[.36*sin(a*.86),-a*.53,.16*a];
                link(pt(m),pt(m+1),.026,c,tails);
                for(const side of [-1,1]){
                  const [x,y,z]=pt(m+1);
                  box(m%2?c:cream,x+side*.14,y,z,.31,.136,.048,tails).rotation.z=.44*side;
                }
              }
              T.bakeOutside(frame);T.bakeOutside(tails);
              const thread=pole(cream,u,4,v,.024,1),start=new G.Vector3(u,4.84,v);
              updates.push((t,on,rise)=>{
                const f=n===0?1:rise,k=t*.84+s+n;
                kite.position.set(u+f*(s*2+sin(k)*3),2.47+f*(10+n*2.7+sin(k*1.7)),v-1-f*(6+2*cos(k)));
                kite.rotation.set(.22+.13*sin(k),s*.36,.22*cos(k));kit.tie(thread,start,kite.position);
                tails.scale.y=.084+.916*f;tails.rotation.z=.35*sin(k*1.72);
              });
            }else{
              box(c,u+.79,4.41,v,1.61,.87,.064);
              for(let i=0;i<4;i++)pole(brass,u,.6+i*.081,v,.17,.052);
            }
          }break;
        case 8:
          if(!close){
            for(const s of [-1,1]){
              link([7+s*2.55,-1,-2],[7+s,16,-2],.41,dark);
              link([7,-1,-2+s*2.5],[7,16,-2+s],.34,oak);
            }
            box(oak,7,15.66,-2,6,.67,6);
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
        case 10:{
          // Sweep a taper along the bend, keeping the broad collar against
          // the trunk. The fine end disappears inside a spray of leaves.
          function limb(points,r,color,group=o){
            const path=new G.CatmullRomCurve3(points.map(pt=>new G.Vector3(...pt)));
            const n=mobile?4:7,sides=mobile?5:7;
            const geo=new G.TubeGeometry(path,n,r,sides),pos=geo.attributes.position;
            const v=new G.Vector3();
            for(let i=0;i<=n;i++){
              const centre=path.getPointAt(i/n);
              for(let side=0;side<=sides;side++){
                const k=i*(sides+1)+side;
                v.fromBufferAttribute(pos,k).lerp(centre,.94*i/n);
                pos.setXYZ(k,v.x,v.y,v.z);
              }
            }
            geo.computeVertexNormals();
            put(geo,color,0,0,0,1,1,1,group);
          }
          for(const u of [-11,0,11]){
            // The upper boughs grow away from the roofs. Keep the approach
            // to the winch on the south side clear of hanging foliage.
            if(!close){
              const taper=new G.CylinderGeometry(.79,1.73,20.5,11);
              put(taper,oak,u,9.74,-6,1,1,1);
              for(let k=0;k<9;k++){
                const a=k*2.4+u*.16,r=2.65+.43*sin(k*1.77),x=u+r*cos(a),z=-6+r*sin(a);
                const foot=ground(x,z)-.38;
                limb([[u+1.04*cos(a),3.36,-6+1.04*sin(a)],
                  [u+1.76*cos(a),.89,-6+1.76*sin(a)],[x,foot,z]],.73,k%3?oak:0x77422d);
                const edge=u+4.83*cos(a),far=-7.45+3.34*sin(a),bend=sin(k*3.4+u*.8)+.49*cos(u);
                const first=canopy.children.length;
                const fork=[u+2.1*cos(a+.24),18.85+.59*bend,-6.5+1.81*sin(a+.24)];
                limb([[u,16.94+.72*bend,-6],fork,[edge,20.97+.65*bend,far]],.62,oak,canopy);
                const tx=edge-1.19*sin(a),tz=far+1.08*cos(a);
                limb([fork,[(fork[0]+tx)/2,19.23+.53*bend,(fork[2]+tz)/2],[tx,20.46+.65*bend,tz]],.24,0x7d422b,canopy);
                const cy=21.19+.76*bend;
                leaves.add(edge,cy,far,3.37+.37*bend,2.41+.36*bend,3.31,k+u);
                leaves.add(tx,20.48+.65*bend,tz,1.66,1.08,1.76,k+u+7,true);
                const centre=new G.Vector3(edge,cy,far);
                for(let m=first;m<canopy.children.length;m++)canopy.children[m].userData.bough=centre;
              }
              for(let m=0;m<3;m++){
                leaves.add(u+2.73*cos(m*2.16+u),23.18+1.61*cos(.23*u+m),-7+2.1*sin(m*2.16+u),
                  4.64,3.1,4.53,2+m+u);
              }
              box(oak,u,10.73,-6,11.31,.53,11.26);
              for(const d of [-1,1])link([u,5,-5],[u+d*4,10,-2],.26,dark);
            }else for(let i=0;i<11;i++)box(oak,u-5+i,11,-6,.95,.059,11);
          }
          for(const hut of p.cabins){
            const {u,v,w,d,bottom,roof:r}=hut;
            if(!close){
              const h=r.crest-r.rise-bottom;
              box(cream,u,bottom+h*.5,v,2*w,h,2*d);
              cover(u,v,r,leaf);
            }else{
              for(const side of [-1,1]){
                box(dark,u+side*w,12.83,v,.14,3.69,.21);
                box(dark,u+side*.67,12.88,v-d,1.06,1.36,.22);
                box(0x385866,u+side*.67,12.88,v-d-.12,.82,1.12,.06);
              }
              // Copper seams follow the same plane used for walking.
              for(const s of [-1,1])for(const k of [-1,1])
                link([u,r.crest,v],[u+s*r.w,r.crest-r.rise,v+k*r.d],.045,jade);
            }
          }
          if(!close){
            box(oak,0,10.69,-1,10,.62,4);
            link([3,12.61,0],[3,12.61,4],.19,dark);link([3,10.7,0],[3,12.6,0],.21,dark);
            const tether=pole(brass,3,7,4,.061,1,.061,root);tether.name='basket-cable';
            const basket=node(root);
            for(let k=0;k<7;k++)pole(k%2?oak:brass,0,.19*k,0,1+.055*k,.2,1+.055*k,basket);
            for(const d of [-1,1])link([1.27*d,1.1,0],[0,2.5,0],.062,brass,basket);
            updates.push((t,on,rise)=>{
              basket.position.set(3,.16+rise*(9.76+.14*sin(t)),4);
              const hook=basket.position.y+2.5;
              tether.position.y=(12.61+hook)*.5;tether.scale.y=12.61-hook;
            });
          }break;
        }
        case 11:break; // The carved faces and lit eyes share one survey.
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
            }
            smoke(0,0,-.64);
          }break;
        case 14:
          if(!close){
            for(let k=0;k<4;k++)pole(k%2?iron:brass,0,k*1.27+.32,-5,5-k*.57,1.34);
            const centre=node(root,0,22.47,-5);centre.scale.setScalar(1.86);
            const orbit=new G.TorusGeometry(1,.022,6,56);
            for(let i=0;i<4;i++){
              const q=node(centre),r=9-i*1.43;
              q.rotation.set(i*1.1,.49*i,i);
              put(orbit,i%2?brass:amber,0,0,0,r,r,r,q);
              for(const side of [-1,1])put(orbit,iron,0,0,side*.21,r*.976,r*.976,r*.976,q);
              for(let k=0;k<24;k++){
                const a=k*PI/12;
                box(k%3?cream:brass,r*cos(a),r*sin(a),0,k%3?.24:.55,.106,.57,q).rotation.z=a;
              }
              egg([ice,red,amber,cream][i],r,0,0,1,1,1,q);
              hoop(brass,r,0,0,1.23,q).rotation.x=1.12;
              T.bakeOutside(q);
            }
            egg(lit,0,0,0,2.54,2.54,2.54,centre);
            updates.push((t,on)=>centre.rotation.y=on?(w.active===p?w.age:t)*.28:0);
          }else for(let i=0;i<12;i++){
            const a=i*PI/6;egg(amber,4.76*sin(a),1.69,-5+4.76*cos(a),.24);
          }break;
        case 15:
          for(const s of [-1,1]){
            if(!close){
              pole(0x537b8d,9*s,4.6,-5,1.91,14);pole(brass,9*s,11.48,-5,2.25,.58);
              link([s*9,11,-5],[s*7,10,-5],.44,brass);
            }else for(let k=0;k<6;k++)pole(k%2?brass:iron,9*s,k*.86,-5,2.14,.29);
          }break;
      }
      if(close){
        // Foundations and local boundaries follow the actual banks. Leave the
        // main approach and the centre of every playable space clear.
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
      if(canopy){
        // Each leaf, branch and crown in a cluster gets the same opacity.
        // A per-pixel hole through the crown would expose clipped twigs.
        const material=leaves.finish(),time={value:0};
        material.transparent=true;material.forceSinglePass=true;
        const focus={value:new G.Vector3()},weight={value:0};
        // Clear only the leaves on the segment from camera to goose.
        // Foliage beyond the player remains solid, including neighbouring trees.
        material.onBeforeCompile=s=>{
          s.uniforms.leafInk={value:T.pigment()};s.uniforms.groveTime=time;s.uniforms.treeFocus=focus;s.uniforms.treeFade=weight;
          const vary='varying float veil;varying vec2 leafUV;\n';
          s.vertexShader=vary+'attribute float flutter;attribute vec3 bough;uniform float groveTime;uniform vec3 treeFocus;\n'+s.vertexShader.replace('#include <begin_vertex>',`
            #include <begin_vertex>
            leafUV=(position.xz+position.y*vec2(.47,.85))*.31;
            float wind=.082*sin(groveTime*1.66+dot(position.xz,vec2(.32,.21)))+.038*sin(groveTime*2.17+position.y);
            transformed+=vec3(wind,wind*.34,wind*.48)*flutter;
            vec3 leafEye=(modelViewMatrix*vec4(bough,1.)).xyz;
            vec3 gooseEye=(viewMatrix*vec4(treeFocus,1.)).xyz;
            float t=dot(leafEye,gooseEye)/max(.01,dot(gooseEye,gooseEye));
            float gap=length(leafEye-t*gooseEye);
            veil=(1.-smoothstep(3.55,4.95,gap))*(1.-smoothstep(.86,1.22,t));
            veil=max(veil,1.-smoothstep(3.6,5.25,length(leafEye)));
          `);
          s.fragmentShader=vary+'uniform float treeFade;uniform sampler2D leafInk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 sap=texture2D(leafInk,leafUV).rg-.5;
            diffuseColor.rgb*=1.+.51*sap.r+.21*sap.g;
            diffuseColor.a*=1.-veil*treeFade;
            if(diffuseColor.a<.015)discard;
          `);
        };
        updates.push(t=>{
          time.value=t;
          const h=game.trip.roof.y??p.base;
          const range=hypot(max(0,abs(game.goose.x-p.x)-15),game.goose.z-p.z+6);
          const fade=(1-T.smooth(7,14,range))*T.smooth(7,13,h-p.base)*(1-T.smooth(23,28,h-p.base));
          focus.value.set(game.goose.x,h+.85,game.goose.z);
          weight.value=fade;
        });
      }
      for(const g of [o,before,after]){
        if(close||j===10)T.bakeOutside(g);else T.bakeScenery(g);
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
