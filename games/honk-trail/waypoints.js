// The distant silhouette, walkable floor and local detail share one survey.
// Only build an overlook when the terrain streamer can actually show it.
(function(T,G){
  'use strict';
  const W=T.wild,{abs,sin,cos,PI,max,min,sqrt}=Math;
  const oak=0xb87344,bark=0x664135,rope=0xe1b979,brass=0xd69842,gold=0xffc65b,
    leaf=0x749743,moss=0x607643,cream=0xffeed2,pine=0x285c51,red=0xc55737,
    iron=0x52505a,stone=0x887874,sand=0xc29a70,snow=0xecfaff,blue=0x548ca2;
  T.wayView=function(scene,game,kit,mobile){
    const {node,prop,mesh,box,pole,cord,ring,taper}=kit;
    const sphere=new G.SphereGeometry(1,9,6),chip=new G.IcosahedronGeometry(1,0);
    const patches=new Map();
    function build(p){
      const key=p.i*3+p.j,rand=W.random(p.x,p.z,8293);
      const root=node(scene,p.x,p.base,p.z),o=node(root),steps=[],play=game.trip.outing;
      const y=(x,z)=>kit.groundAt(p.x+x,p.z+z)-p.base;
      const oval=(g,c,x,h,z,w,b=w,d=w)=>mesh(g,sphere,c,x,h,z,w,b,d);
      const rock=(g,c,x,h,z,w,b=w,d=w)=>mesh(g,kit.stone,c,x,h,z,w,b,d);
      const link=(a,b,r,c=oak,g=o)=>cord(g,a,b,r,c);
      const set=(name,x,z,size=1,angle=0,offset=0)=>{
        const base=name.startsWith('Tree')?kit.seat(p.x+x,p.z+z,.38*size)-p.base:y(x,z);
        const m=prop(o,name,x,base+offset,z,size);
        m.rotation.y=angle;
        if(name.startsWith('Tree'))kit.canopy(m,p.i);
        return m;
      };
      const ledge=T.crags(root,p.i===6,key);
      function boulder(x,z,r,color=stone,cap=0){
        const h=kit.seat(p.x+x,p.z+z,.57*r)-p.base;rand(); // Preserve the seeded positions of neighbouring plants.
        ledge(x,h+.13*r,z,r,.71*r,r*.89,color,cap);
      }
      function fence(x,z,dx,dz,n){
        let last;
        for(let k=0;k<=n;k++){
          const u=x+dx*k,v=z+dz*k,h=kit.seat(p.x+u,p.z+v,.09)-p.base;
          pole(o,bark,u,h+.39,v,.086,1.18);
          pole(o,oak,u,h+.98,v,.102,.086);
          if(last)for(const a of [.36,.77])link([last.x,last.y+a,last.z],[u,h+a,v],.069,oak);
          last={x:u,y:h,z:v};
        }
      }
      function bank(x,z,r,count,color){
        for(let j=0;j<count;j++){
          const a=j*2.4,d=r*sqrt(rand()),u=x+d*sin(a),v=z+d*cos(a);
          const h=y(u,v),b=.19+rand()*.33;
          if(h+p.base<-.16)continue;
          link([u,h-.09,v],[u,h+b,v],.025,leaf);
          oval(o,leaf,u+.075,h+.087,v,.16,.04,.055).rotation.z=.52;
          for(let k=0;k<5;k++){
            const angle=k*1.257;
            oval(o,j%5?color:cream,u+.088*sin(angle),h+b,v+.088*cos(angle),.085,.073,.109).rotation.y=angle;
          }
          oval(o,gold,u,h+b+.048,v,.064);
        }
      }
      function pillar(x,z,h,c){
        const base=y(x,z)-.32;
        pole(o,c,x,(h+base)/2,z,.613,h-base);
        for(let k=1;k<h-base;k+=1.18)pole(o,stone,x,base+k,z,.63,.065);
        for(const t of [h-.33,h])box(o,c,x,t,z,1.65,.27,1.65);
        box(o,brass,x,h-.173,z,1.54,.1,1.54);
        for(let j=0;j<4;j++){
          const u=x+(j-1.5)*.27,l=.41+.93*rand();
          link([u,h,z+.78],[u,h-l,z+.75],.034,moss);
          for(let k=0;k<5;k++)oval(o,k%2?moss:leaf,u+.091*cos(k*PI),h-l*k/5,z+.81,.132,.203,.063).rotation.z=cos(k*PI)*.6;
        }
      }
      function rails(length,z=0){
        for(let j=-length;j<=length;j++){
          const x=j*.68;
          const lo=y(x,z-.71),hi=y(x,z+.71),slope=Math.atan2(hi-lo,1.42);
          const tie=box(o,j%3?bark:oak,x,(lo+hi)*.5+.043,z,.209,.14,2.22/cos(slope));
          tie.rotation.x=-slope;
          if(j<length)for(const d of [-.71,.71]){
            link([x,y(x,z+d)+.15,z+d],[x+.68,y(x+.68,z+d)+.15,z+d],.071,iron);
          }
        }
      }
      // Caught leaves reveal a rising current before the player enters it.
      if(key===1||key===10){
        for(let k=0;k<12;k++){
          const m=oval(root,k%3?leaf:gold,0,0,0,.083,.026,.199);
          steps.push(t=>{
            const v=(t*.39+k*.273)%1,a=v*5.3+k*2.4;
            const r=(key===1?.76:1.64)+v*.64;
            m.position.set(r*sin(a),.18+v*v*4.1,-5+r*cos(a));
            m.rotation.set(a*.69,a,.66);m.visible=v<.97;
          });
        }
      }
      // Only moving elements stay outside the baked static group.
      for(const h of p.houses){
        const m=kit.building(h.model,h.i),x=h.x-p.x,z=h.z-p.z;
        m.position.set(x,T.floor(h.x,h.z)-p.base,z);m.scale.setScalar(h.size);root.add(m);
        if(![8,14].includes(key))T.houseYard(kit,m,h.model,h.i,x<0?-1:1,key===20);
        if(m.userData.sails)steps.push(t=>m.userData.sails.rotation.z=t*.55+x);
        if(key===8){
          const deck=h.stilts,n=14;
          for(let j=0;j<n;j++){
            const v=deck.v+deck.d*(2*(j+.5)/n-1);
            box(o,j%3?oak:0x955339,deck.u,deck.top-.078,v,deck.w*2,.156,2*deck.d/n-.013);
          }
          for(const {u,posts,embed} of deck.rows){
            box(o,bark,u,-.234,deck.v,.27,.24,2*deck.d);
            let last;
            for(const v of posts){
              const foot=y(u,v)-embed;
              pole(o,bark,u,(foot-.078)/2,v,.186,-.078-foot);
              if(foot<-.86)pole(o,iron,u,-.44,v,.205,.119);
              if(last){
                link([u,last.h,last.v],[u,-.24,v],.091,bark);
                link([u,-.24,last.v],[u,max(-1.42,foot),v],.09,oak);
              }
              last={h:max(-1.42,foot),v};
            }
          }
        }
      }
      switch(key){
        case 0: // Orchard contour rows, low retaining walls, ladders
          for(const d of [-1,1]){
            for(let k=0;k<3;k++){
              set('Tree1Root',6*d,-3-5*k,1.25+k*.18,.88*k,-.19);
              for(let i=0;i<9;i++){
                const x=d*(2.21+i*1.2),z=-4.67-5*k+.93*sin(x*.49+k);
                rock(o,i%2?sand:0xac8860,x,y(x,z)-.23,z,.78,.59,.73);
              }
            }
            bank(5*d,.35,1.87,9,gold);
          }
          set('Basket',4.69,-2.7,.98);
          for(let j=0;j<4;j++)set('Apple',4.69+.15*sin(j*2),-2.7+.14*cos(j*2),.83,0,.42);
          break;
        case 1:case 15:{ // Walk between the two living roots
          const fir=key===15;
          for(const d of [-1,1]){
            const x=d*2.8;
            set(fir?'TreeFir':'Tree0Root',x,-5,fir?2.9:2.65,d*.91,-.39);
            for(let j=0;j<7;j++){
              const a=j*.91;
              const u=x+d*1.47+2.18*cos(a),z=-5+2.8*sin(a);
              link([x,2.25,-5],[u,-.29,z],.31,bark);
              oval(o,moss,u,.09,z,.68,.23,.53);
            }
            bank(x,-1.91,1.16,7,fir?0xa994dc:cream);
          }
          if(!fir){
            link([-2.81,4,-5],[0,5.68,-5],.586,bark);
            link([0,5.68,-5],[2.83,3,-5],.61,bark);
            for(let k=0;k<11;k++){
              const x=k*.52-2.63,h=.91+rand()*2.72;
              link([x,6.1,-4.86],[x,h,-4.86],.036,bark);
              for(let j=0;j<4;j++)oval(o,j%2?moss:leaf,x+.127*cos(j*PI),h+j*.24,-4.8,.14,.212,.072).rotation.z=cos(j*PI)*.56;
            }
          }else for(const d of [-1,1])for(let k=0;k<3;k++)set('TreeFir',d*(6+k),-7-k*2.2,1.8+rand(),d,-.19);
          break;
        }
        case 2:
          fence(2,-5.72,1.5,.22,4);
          for(let k=0;k<3;k++){
            const hive=node(o,3+k*1.51,0,-4);
            if(k===2)hive.rotation.z=-.52;
            for(let j=0;j<6;j++)pole(hive,j%2?oak:brass,0,.104+.183*j,0,.59-.011*j*j,.2);
            oval(hive,bark,0,.23,.55,.121,.095,.052);
            bank(3.43+k*1.61,-3.28,1.13,6,cream);
          }
          set('Hedge',-1.9,-3.34,.86);
          break;
        case 3:
          for(const h of p.houses){
            const x=h.x-p.x,z=h.z-p.z+(h.model.startsWith('Watch')?2:2.63)*h.size;
            for(let v=-1.44;v>z;v-=.59)for(const d of [-1,1]){
              box(o,rand()<.5?0xb69677:0xc4a884,x+d*.41,y(x,v)+.022,v,.79,.067,.55);
            }
          }
          for(let j=-10;j<=10;j++)for(let k=0;k<3;k++)
            box(o,k%2?0xb78a69:0xc59973,j*.91+k*.2,y(j*.91,-1)+.018,-1+k*.53,.89,.071,.51);
          for(const d of [-1,1]){
            set('Tree0Root',d*9,-3,1.57,d,-.12);
            set('Lantern',d*3.01,-2.2,.92);
            set('Planter',d*4,-2.1,.89);
          }
          break;
        case 4:{ // Plank top follows the same quadratic as the foot solver.
          const top=x=>W.crossing(p.x+x,p.z-5)-p.base;
          for(let j=-17;j<=17;j++){
            const x=j*.56;
            box(o,j%3?oak:0x955135,x,top(x)-.085,-5,.549,.17,2.68).rotation.z=1.35*2*x/(9.8**2);
          }
          for(const d of [-1,1]){
            const z=-5+1.24*d;
            for(let j=-9;j<=9;j++){
              const x=j*1.06,h=top(x);
              const cable=x=>5.13+3.5*(x/9.54)**2;
              if(abs(j)===9){
                pole(o,bark,x,6.3,z,.211,5.83);pole(o,red,x,9.13,z,.274,.31);
                link([x,cable(x),z],[x*1.46,y(x*1.46,z),z],.09,bark);
              }else link([x,h-.07,z],[x,cable(x),z],.035,rope);
              if(j<9)for(const s of [0,1]){
                const y=x=>s?cable(x):top(x)+.05;
                link([x,y(x),z],[x+1.06,y(x+1.06),z],s?.088:.106,bark);
              }
            }
          }
          for(const d of [-1,1])set('Tree0Root',d*9.4,-10,1.8,d,-.13);
          break;
        }
        case 5:{
          rails(11,-2);
          for(const d of [-1,1]){
            pole(o,bark,7.4,.56,-2+d*.76,.136,1.41);
            bank(-6*d,-3.56,1.18,6,cream);
          }
          box(o,red,7.4,1,-2,.23,.37,1.99);
          const handle=node(root,7.4,1,-2);
          pole(handle,bark,0,.53,0,.087,1.1);
          box(handle,red,0,1.11,0,.59,.19,.22);
          const reel=node(root,-6.79,.67,-2);
          for(const d of [-1,1]){
            box(o,oak,-6.79,.46,-2+d*.68,.36,.92,.24);
            pole(reel,iron,0,0,d*.5,.59,.12).rotation.x=PI/2;
          }
          pole(reel,rope,0,0,0,.38,.96).rotation.x=PI/2;
          box(reel,brass,0,0,.868,.67,.12,.11);
          const cable=box(root,rope,0,.32,-2,1,.071,.071);
          const wagon=cart(root,-2.46,.21,-2);
          steps.push(()=>{
            wagon.position.x=play.cartX;
            reel.rotation.z=play.cartX/.38;
            cable.scale.x=play.cartX+5.85;
            cable.position.x=-6.79+cable.scale.x*.5;
            const t=play.race-2.65;
            wagon.rotation.z=!play.brake&&t>0?.22*sin(t*28)*Math.exp(-t*5.6):0;
            handle.rotation.z=play.brake?.62:-.62;
          });
          break;
        }
        case 6:case 8:
          for(const d of [-1,1]){
            for(let j=0;j<13;j++){
              const z=2-j*.97,x=key===6?3.4*sin(z*.25)+d*(2.2+rand()*1.7):d*(2.98+rand()*.31);
              if(key===6&&W.cover(p.x+x,p.z+z)>-.34)continue;
              if(key===8&&z< -1.14)continue;
              const h=y(x,z);
              if(h>-.93)prop(o,'Rush',x,h,z,1.19+rand()*.52).rotation.y=j;
            }
            if(key===8){
              const deck=p.decks.find(q=>q.top>0&&q.u*d>0),width=2*deck.w/9;
              for(let k=0;k<9;k++)
                box(o,k%3?oak:bark,deck.u+(k-4)*width,deck.top-.055,deck.v,width-.016,.11,2*deck.d);
            }
          }
          if(key===8){
            const boat=prop(root,'Boat',.53,-.53,-6.9,.84);boat.rotation.y=.76;
            steps.push(t=>{boat.position.y=-.53+.037*sin(1.76*t);boat.rotation.z=.046*cos(1.86*t);});
            link([.6,-.3,-6.3],[3.06,.47,-2.37],.037,rope);
            pole(o,bark,3.06,-.55,-2.37,.115,2.34);
          }
          break;
        case 17:T.court(kit,game,p,o,root,steps,y);break;
        case 7:{
          const pool=key===7,c=pool?0x7a9591:0x9c967a;
          const canopy=pool?node(root):o;
          for(const x of p.piers)pillar(x,-7,abs(x)>3?(x<0?2.7:1.05):5.47,c);
          box(canopy,c,0,5.88,-7,8.05,.65,1.46);
          box(canopy,stone,0,6.29,-7,8.56,.28,1.91);
          if(pool){
            T.bellStreet(game,kit,o,root,y,steps);
            for(const d of [-1,1]){
              box(canopy,pine,0,6.86,-7+d*.71,9.26,.29,1.82).rotation.x=.46*d;
              for(let j=-12;j<=12;j++)
                link([j*.37,7.34,-7],[j*.37,6.62,-7+1.56*d],.088,0x347270,canopy);
              pole(o,brass,d*3,5.08,-7,.737,.14);
            }
            box(canopy,brass,0,7.37,-7,9.5,.21,.29);
          }else{
            box(o,moss,0,6.55,-7,8.71,.31,2.16);
            set('TreeFir',-5.42,-10.21,1.48);set('TreeFir',4.7,-11.23,2.15);
          }
          for(const d of [-1,1]){
            link([d*3,3.56,-7],[d*1.22,5.61,-7],.25,bark,canopy);
            for(let i=0;i<4;i++)boulder(d*(2.1+rand()*4.7),-2-rand()*4,.54+rand()*.7,c,moss);
          }
          if(pool){
            const grate=node(root,0,0,-8.17);
            for(const d of [-1,1]){
              link([d*2.6,-1.08,-8.17],[d*2.6,5.62,-8.17],.114,pine,canopy);
              link([d*2.6,4.52,-8.17],[d*3,4.91,-7],.152,bark,canopy);
            }
            for(let j=-5;j<=5;j++)pole(grate,pine,j*.46,.28,0,.06,2.08);
            for(const h of [-.72,1.22])box(grate,brass,0,h,0,5.12,.15,.19);
            steps.push(()=>grate.position.y=2.92*T.smooth(0,1,play.gate));
            const bell=node(root,0,5.62,-7);
            pole(bell,bark,0,-.67,0,.087,1.55);
            mesh(bell,taper,brass,0,-2.06,0,1.1,1.83,1.1);
            for(const h of [-1.26,-2.68,-2.98])pole(bell,h===-2.68?pine:gold,0,h,0,h===-1.26?.82:1.18,.14);
            oval(bell,bark,0,-3.23,0,.22,.39,.22);
            for(let k=0;k<10;k++){
              const a=k*.628;
              oval(bell,gold,.846*sin(a),-2.26,.846*cos(a),.073,.073,.073);
            }
            // After the lake drains the old street is a floor below the
            // gate. Fade its upper assembly while looking under the roof.
            const paints=[];
            for(const group of [canopy,bell,grate]){
              T.bakeOutside(group);
              group.traverse(m=>{if(m.isMesh)paints.push(m.material);});
            }
            steps.push(t=>{
              const g=game.goose;
              const depth=T.smooth(-.43,-3.32,game.map.floor(g.x,g.z));
              const weight=(1-T.smooth(6.4,11,T.dist(g,game.stories.basin.jam)))*game.stories.basin.drain*depth;
              for(const m of paints){
                m.opacity=1-weight*.874;
                if(m.transparent!==(weight>.001)){m.transparent=weight>.001;m.needsUpdate=true;}
              }
              const echo=game.trip.resonance||0;
              bell.rotation.z=.052*sin(t*1.32)+.21*sin((1.7-echo)*7)*echo;
            });
            const pads=node(root);
            for(const d of [-1,1])for(let j=0;j<5;j++){
              const x=d*(1.93+rand()*5),z=-4-rand()*2.51;
              if(d<0&&abs(x+5)<1.5)continue;
              prop(pads,'Lily',x,-.53,z,.53+rand()*.41);
            }
            steps.push(()=>{
              pads.position.y=game.nature.level(p.x,p.z)+.27;
              pads.visible=game.stories.basin.drain<.68;
            });
          }else{
            for(let k=0;k<6;k++)box(o,c,.17*sin(k),.01,-k*1.12,2.18,.12,1.03).rotation.y=.073*cos(k);
            for(let k=0;k<3;k++)rock(o,k===2?moss:c,0,.47+.72*k,-6.86,1.34-.25*k,.54,1.03-.16*k);
            for(const d of [-1,1])bank(d*2.16,-3,1.31,9,cream);
          }
          break;
        }
        case 9:case 11:
          for(const d of [-1,1]){
            fence(d*3.8,-.77,d*1.76,.42,4);
            bank(4.5*d,-1.84,1.38,9,key===9?gold:0xf09ca0);
          }
          if(key===11){
            for(let k=0;k<4;k++)set('Hay',3.2+k*1.08,-4.71,.97,k*.18);
            set('Hay',4.1,-4.71,.94,.25,1);
          }
          break;
        case 10:{
          // Interlocking weathered sandstone, open below the keystone.
          for(const d of [-1,1]){
            for(let j=0;j<4;j++){
              const x=(6-.23*j)*d,h=.49+1.51*j;
              rock(o,j%2?0xbb805b:0xd29667,x,h,-5,2.37-.09*j,1.74,2.28).rotation.y=rand()*.41;
            }
            boulder(d*7.48,-3.76,1.61,sand,moss);
            bank(5.63*d,-2,1.17,7,cream);
          }
          for(let j=-4;j<=4;j++){
            const x=j*1.19,h=7.82-.077*x*x;
            rock(o,j%2?0xca895c:0xda9d69,x,h,-5,1.65,1.69,1.86).rotation.z=-x*.151;
            oval(o,leaf,x,h+1.08,-5,1.58,.67,1.62).rotation.z=-x*.151;
          }
          break;
        }
        case 12:case 13:case 14:
          if(key===12)for(let j=0;j<39;j++){
            const a=j*.351,r=10+.25*j,x=r*sin(a),z=r*cos(a)-4;
            if(z>1&&abs(x)<6)continue;
            const m=rock(o,j%3?sand:0x9b6143,x,y(x,z)-.72,z,2.31,1.96,3.32);
            m.rotation.y=a+PI/2;
          }
          if(key===13){
            rails(11,-6);
            for(const d of [-1,1]){
              for(const z of [-3,-9]){
                const x=d*3;
                box(o,bark,x,4,z,.49,8.42,.49);
                for(const h of [.45,4,7.53])box(o,iron,x,h,z,.566,.29,.563);
                link([x,6.21,z],[x-d*1.83,8.07,z],.16,oak);
              }
              for(let j=0;j<2;j++)for(const e of [-1,1])link([d*3,j*3.78,-6+e*3],[d*3,j*3.78+3.91,-6-e*3],.115,oak);
            }
            for(const beam of p.beams)box(o,beam[1]>8.8?iron:beam[1]>8.5?red:oak,...beam);
            const hook=node(root,0,8.86,-6),ropeGroup=node(root,0,8.86,-6);
            for(const d of [-1,1])link([0,0,0],[d*.69,-3.55,0],.048,iron,ropeGroup);
            mesh(hook,taper,iron,0,-3.94,0,.831,1.06,.831).rotation.x=PI;
            pole(hook,oak,0,-3.39,0,.887,.154);
            cart(o,-1.75,.21,-6);
            const crank=node(root,-3.01,1.16,-2.56);
            mesh(crank,ring,brass,0,0,0,.5,.5,.51);
            box(crank,iron,0,0,0,.11,1.04,.12);
            box(crank,red,0,.43,.17,.14,.14,.43);
            const load=node(hook,0,-3.39,0);
            for(let k=0;k<5;k++)mesh(load,chip,gold,.54*sin(k*1.26),.06,.55*cos(k*1.26),.26,.64,.27).rotation.z=.35*sin(k*1.26);
            const beam=node(root,-1.76,5.65,-6);
            for(let k=-2;k<=2;k++){
              const x=3+k*.94;
              link([0,0,0],[x,-5.61,3.6],.028,[0xffad62,0xffdc6a,0xbbf18a,0x96d8ff,0xc499ff][k+2],beam);
            }
            steps.push(()=>{
              const t=play.hoist;
              const down=(play.caught?2.69:4.04)*(T.smooth(0,1.2,t)-T.smooth(1.48,2.8,t));
              hook.position.x=ropeGroup.position.x=beam.position.x=play.swing;
              hook.position.y=8.86-down;ropeGroup.scale.y=1+down/3.55;
              load.visible=play.caught&&t>1.19;load.scale.setScalar(1-T.smooth(5.4,6.1,t));
              beam.visible=play.caught&&t>2.8;beam.scale.setScalar(T.smooth(2.8,3.36,t)*(1-T.smooth(5.2,5.8,t)));
              crank.rotation.z=down*1.87;
            });
          }else if(key===14){
            T.court(kit,game,p,o,root,steps,y);
            for(let i=0;i<12;i++){
              const r=1.9-i*.098,h=.27+.56*i;
              pole(o,i%2?0xb86540:0x985036,3,h,-6,r,.564);
              // Offset refractory brick courses and iron ties around the stack.
              for(let j=0;j<12;j++){
                const a=(j+.5*(i%2))*PI/6;
                box(o,[(i+j)%3?0xa75332:0xbb6842,0xb56341][i%2],3+sin(a)*r,h,-6+cos(a)*r,
                  r*.499,.502,.117).rotation.y=a;
                if(i===3||i===7)oval(o,brass,3+sin(a)*(r+.154),i===3?1.67:3.92,-6+cos(a)*(r+.154),.052);
              }
            }
            for(const h of [1.67,3.92,6.71])pole(o,iron,3,h,-6,2.08-h*.17,.27);
            box(o,bark,3,.679,-4.32,1.71,1.45,.37);
            const flame=prop(o,'HearthFire',3,.19,-4.06,1.24);
            steps.push(()=>flame.visible=!game.trip.road.campfire.doused);
          }else{
            for(const d of [-1,1])for(let i=0;i<6;i++){
              const x=d*(5.8+rand()*3),z=-1-rand()*6;
              boulder(x,z,.87+rand()*.71,stone);
              mesh(o,chip,brass,x,y(x,z)+.81,z,.44,.94,.48).rotation.z=d*.47;
            }
          }
          break;
        case 16:{
          for(const d of [-1,1]){
            const x=d*6;
            // The crown grows behind and above the front of the cabin.
            set('TreeFir',x,-7.71,2.32,d,4.87);
            pole(o,bark,x,4.39,-6.38,.774,8.98);
            link([x,.34,-5],[x,5.82,-5.9],.83,bark);
            link([x,4.25,-6.42],[x,9.28,-7.74],.42,bark);
            box(o,oak,x,4.34,-4.72,4.89,.39,5.02);
            box(o,bark,3.13*d,4.27,-3.95,1.88,.34,3.48);
            for(let j=0;j<6;j++)box(o,oak,2.34*d+j*.29*d,4.46,-3.21,.272,.14,1.96);
            link([x,1.25,-5.2],[2.55*d,4.24,-2.73],.184,bark);
            for(const sign of [-1,1])link([x,1.72,-5],[x+sign*2.1,4.27,-5],.185,oak);
            for(let j=0;j<7;j++)box(o,j%2?oak:0xae6940,x,4.72+.326*j,-5,3.34,.333,2.86);
            box(o,bark,x,5.44,-3.49,1.41,1.84,.21);
            box(o,gold,x,5.71,-3.35,.79,.57,.11);
            box(o,oak,x,5.71,-3.27,.81,.079,.05);
            box(o,oak,x,5.71,-3.27,.081,.57,.05);
            for(let j=0;j<4;j++)box(o,oak,x,6.96+.23*j,-5,3.22-.79*j,.25,2.83);
            for(let j=-6;j<=6;j++)for(const k of [-1,1])
              link([x,8.14,-5+j*.31],[x+k*1.93,6.84,-5+j*.31],.078,0x38675a);
            for(const sign of [-1,1]){
              box(o,pine,x+sign*.94,7.35,-5,2.46,.27,3.9).rotation.z=-.59*sign;
              pole(o,oak,x+sign*.73,2.29,-2.17,.073,4.58);
              box(o,oak,x+sign*1.01,5.9,-3.53,.43,.56,.142);
              box(o,cream,x+sign*.42,5.09,-3.391,.076,.99,.04);
              pole(o,oak,x+sign*2.12,4.76,-3.07,.072,1.17);
            }
            for(let i=0;i<12;i++)box(o,rope,x,.24+i*.365,-2.17,1.54,.084,.145);
          }
          for(let i=-6;i<=6;i++)box(o,i%2?bark:oak,i*.55,4.45,-5,.524,.151,1.76);
          for(const d of [-1,1]){
            const end=d===1?2:3;
            link([-end,5.53,-5+d*.81],[end,5.53,-5+d*.81],.054,rope);
            for(let j=-end;j<=end;j++)link([j,4.39,-5+d*.81],[j,5.53,-5+d*.81],.042,rope);
          }
          break;
        }
        case 18:{
          for(let j=0;j<24;j++){
            const a=j*PI/12;
            boulder(1+5.3*cos(a),-8+4.5*sin(a),.43+.48*rand(),stone,snow);
          }
          const mist=new G.SpriteMaterial({map:T.hearthGradient(),color:0xdceff3,opacity:.29,transparent:true,depthWrite:false});
          for(let j=0;j<11;j++){
            const puff=new G.Sprite(mist);root.add(puff);
            steps.push(t=>{
              const v=(.31*t+j*.372)%1;
              puff.scale.setScalar((2.3+v*1.12)*sin(PI*v));
              puff.position.set(1+3*sin(j*2.4)+v,-.29+3.67*v,-8+1.9*cos(j*1.86));
            });
          }
          break;
        }
        case 19:
          for(const d of [-1,1])for(let k=0;k<4;k++){
            const x=d*(4+k%2),z=-3-k*4,h=5+rand()*6;
            for(let j=0;j<3;j++){
              const c=[0x83bddb,0xb7e4ee,0x69a7cd][j],u=x+d*j*1.42;
              const m=mesh(o,chip,c,u,y(u,z)+h*.14,z,1.91,h*.83,2.95);
              m.rotation.set(.09*cos(k),.25*j,-d*(.15+j*.09));
            }
            boulder(x,-1.86-k*4,1.51,blue,snow);
          }
          break;
        case 20:
          T.snowGate(game,kit,o,root,y,steps);
          for(let j=0;j<21;j++){
            const x=rand()*16-8,z=-3-rand()*4;
            if(abs(x)>1.46)oval(o,snow,x,y(x,z)-.13,z,1.74,.56+rand()*1.26,1.49);
          }
          fence(3,.21,1.47,.23,4);break;
        case 21:{
          // Five scalloped lobes and a low calyx share one small flower mesh.
          // Tilt the open faces toward the path, away from the taller stalks.
          const shades=[0x9587fa,0x6474e3,0xb9a5ff,0x7e92ef];
          const night=node(root);
          for(let j=0;j<28;j++){
            const z=3-j*.57,x=(j%2?1:-1)*(2.16+rand()*1.91)+sin(z*.51);
            const head=node(night,x,y(x,z)+.43,z);
            link([x,y(x,z)-.06,z],[x,y(x,z)+.42,z],.033,moss);
            for(let k=0;k<5;k++)oval(head,cream,.15*sin(k*1.257),0,.15*cos(k*1.257),.09,.074,.16).rotation.y=k*1.257;
            oval(head,gold,0,.04,0,.087);
            steps.push(t=>{
              const h=game.life.clock,open=T.smooth(330,386,h)*(1-T.smooth(438,480,h));
              head.scale.set(.27+.88*open+.41*game.nature.bloom,.81+.32*open,.27+.88*open+.41*game.nature.bloom);
              head.rotation.set(.36+.13*sin(t*.74+j),j,0);
            });
          }
          const petals=new G.SphereGeometry(1,10,4),blade=new G.SphereGeometry(1,5,3);
          const vert=petals.attributes.position;
          for(let k=0;k<vert.count;k++){
            const j=Math.floor(k/11),tip=k%11%2;
            const radius=[0,.42,tip?1:.66,.52,0][j],angle=(k%11)*PI/5;
            vert.setXYZ(k,-radius*cos(angle),[.02,.12,tip?.42:.27,-.16,-.47][j],radius*sin(angle));
          }
          petals.computeVertexNormals();
          for(let j=0;j<9;j++)for(const d of [-1,1]){
            const z=4-j*2.19+rand()*.94,x=d*(4.76+rand()*3.24)+1.64*sin(z*.61);
            const tint=shades[(j+(d>0?1:0))%4];
            for(let k=0;k<(mobile?26:41);k++){
              const a=rand()*PI*2,r=sqrt(rand());
              const u=x+r*cos(a)*3.8,v=z+r*sin(a)*1.92+.97*cos(u*.48);
              if(abs(u-1.46*sin(v*.51))<1.4)continue;
              const h=y(u,v),t=.28+rand()*.27,w=t*.51;
              const flower=node(o,u,h,v);
              flower.rotation.y=sin(a)-d*.39;
              for(const side of [-1,1]){
                mesh(flower,blade,side===1?0x518e61:0x80a457,side*.12,.069,0,.11,t*.52,.095).rotation.z=-side*.98;
              }
              mesh(flower,blade,leaf,0,t*.36,0,.03,t*.64,.03);
              mesh(flower,petals,k%11?tint:cream,0,t,0,w,w,w).rotation.x=.62;
              mesh(flower,blade,gold,0,t+.06*w,.05*w,.25*w,.23*w,.25*w);
            }
          }
          break;
        }
        case 22:case 23:
          if(key===22){
            for(const x of [-6,6])pillar(x,-8,3.48,0x8f8ba6);
            for(let j=0;j<6;j++)pole(o,j%2?0xa19aae:0x625671,0,-1.85+.628*j,-8,2.47-j*.17,.665);
            const globe=node(root,0,5.04,-8);
            for(let k=0;k<3;k++){
              const r=3.37-.36*k;
              mesh(globe,ring,k===1?brass:0xdfac60,0,0,0,r,r,r*.56).rotation.set(k*.74,k*.43,.52);
            }
            link([-.67,-3.46,0],[.71,3.62,0],.07,brass,globe);
            oval(globe,gold,0,0,0,.83);oval(globe,cream,2.63,0,0,.34);
            const stars=node(root,0,5.08,-7.81);
            for(let k=0;k<8;k++){
              const a=k*PI/4;
              oval(stars,cream,sin(a)*3.37,cos(a)*3.37,0,.18);
              if(k%2===0)link([0,0,0],[sin(a)*3.37,cos(a)*3.37,0],.026,gold,stars);
            }
            // A stone sight line leads from the path to the viewing terrace.
            for(let j=0;j<8;j++)box(o,j%3?stone:0x908792,0,-.052,-.57-j*.55,2.04,.18,.54);
            for(const d of [-1,1])for(let j=0;j<3;j++)boulder(d*1.36,-3.21-j*.81,.51,stone,moss);
            steps.push(t=>{
              const aligned=max(T.smooth(0,1,play.focus),T.smooth(0,1,play.stars));
              const a=.17*t;
              globe.rotation.y=sin(a)*PI*(1-aligned);
              stars.visible=aligned>.3;stars.scale.setScalar(T.smooth(.3,1,aligned));
              stars.rotation.z=PI*(1-aligned);
            });
          }
          for(const d of [-1,1]){
            for(let j=0;j<2;j++)bank(d*(2.94+rand()*6.4),.81-j*1.53,1.96,mobile?9:15,j%3?0x7884ff:0xbb91ec);
            if(key===23){
              for(let k=0;k<13;k++){
                const u=d*(3.52+rand()*5.1),v=-4.33-rand()*7.8;
                if(y(u,v)<-.85)prop(o,'Lily',u,-.533,v,.46+rand()*.71);
              }
              bank(d*1.29,-8+d*1.77,.79,6,0xb5a8ff);
              set('Tree0Root',d*8.11,.43,1.77,d,-.14);
            }
          }
          break;
      }
      function cart(g,x,y,z){
        const body=node(g,x,y,z);
        for(const sign of [-1,1]){
          box(body,oak,0,.92,sign*.646,2.01,.96,.126);
          box(body,bark,sign*.95,.92,0,.136,.96,1.38);
          for(const side of [-1,1]){
            const m=pole(body,iron,sign*.635,.32,side*.714,.347,.176);m.rotation.x=PI/2;
            pole(body,brass,sign*.635,.32,side*.819,.093,.094).rotation.x=PI/2;
          }
        }
        for(let j=-1;j<=1;j++)rock(body,stone,j*.52,1.26,0,.48,.44,.55);
        return body;
      }
      ledge.finish();
      T.bakeOutside(o);
      root.traverse(m=>m.layers.set(2));
      return {root,steps,show:T.survey.tiers(scene,root,mobile,'pass-'+key)};
    }
    return (g,t)=>{
      let veil=0;
      const limit=game.trip.flight?(mobile?297:354):142;
      for(const p of W.ways){
        const d=T.dist(p,g);
        let a=patches.get(p);
        if(d>limit){a?.show(Infinity);continue;}
        if(!a){a=build(p);patches.set(p,a);}
        for(const step of a.steps)step(t);
        a.show(d);
        if(d<21)veil=1;
      }
      return veil;
    };
  };
})(globalThis.Trail,THREE);
