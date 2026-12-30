// Courtyard silhouettes, working mechanisms and their load-bearing joints.
// Coordinates use the survey in frontier.js. Keep all user controls in
// wonder-view and the walkable interiors in heritage-view.
(function(T,G){
  'use strict';
  const {cos,sin,PI,abs,max,min,hypot}=Math,tau=2*PI;
  const wood=0xa7663e,oak=0x875036,bark=0x523329,dark=0x603620,iron=0x34454a,
    copper=0xb87239,gold=0xe4ae50,brass=0xd59445,wax=0xffc254,warm=0xffdc83,
    ivory=0xfff2c9,clay=0xae5132,ash=0x807979,rock=0x605b59,bone=0xe9cc9a,
    pale=0xe1effb,patina=0x36736c,leaf=0x597b38,fern=0x8caa44,green=0x385743,
    blue=0x2e8591,red=0xd44935,ice=0xb4deed;
  T.wonderCraft=function(p,game,parent,near,mobile,kit){
    const {space,panel,block:B,turn,drum,rod,orb,curve,wheel,flush,arch,mat,batch}=kit;
    const j=p.j,rng=T.wild.random(p.x,p.z,4567),pair=[-1,1],fine=near&&!mobile;
    const n=fine?16:near?12:8,acts=[];
    const base=(x,z)=>T.land(p.x+x,p.z+z)-p.base;
    function part(name,x,y,z,draw,animate){
      const group=new G.Group();group.name=name;parent.add(group);
      group.position.set(x,y,z);const b=batch(group,mat);draw(b);b.flush();
      acts.push((...args)=>animate(group,...args));return group;
    }
    function foliage(x,y,z,r,k=leaf){
      // Folded leaves rather than a single ball of moss.
      const count=fine?11:6;
      for(let i=0;i<count;i++){
        const t=i*2.4,a=cos(t),b=sin(t),h=r*(.34+.39*rng()),w=.22*r;
        const c=i%3?k:fern,d=r*(.58+rng()*.42);
        const tip=[x+a*d,y+h*.31,z+b*d],mid=[x+d*.52*a,y+h,z+d*.52*b];
        for(const s of pair)panel(c,[x,y-.12*r,z],mid,tip,
          [mid[0]+w*s*b,y+.64*h,mid[2]-w*s*a],s<0?.81:1);
      }
    }
    function vine(x,y,z,len){
      const path=[];
      for(let i=0;i<=7;i++){
        const q=[x+sin(i*.9+z)*.19,y-i/7*len,z+.16*cos(i*.94)];
        path.push(q);if(i<7)foliage(...q,.28+.22*rng(),i%2?green:leaf);
      }
      curve(leaf,path,.055,.014,4);
    }
    function band(x,y,z,r,w,k=brass,N=n){
      turn(k,x,z,[[r-.08,y-w*.6],[r,y-w*.41],[r,y+w*.37],[r-.08,y+w*.57]],N);
    }
    function ring(x,y,z,r,k=brass,count=12){
      wheel(k,x,y,z,r,r*.09,count*2);
      if(!near)return;
      for(let i=0;i<count;i++){
        const a=i*tau/count,u=cos(a),v=sin(a),end=i%3?.94:.8;
        rod(i%3?k:gold,[x+u*r*end,y+v*r*end,z],[x+u*r*1.07,y+v*r*1.07,z],.029*r,.045*r,4);
      }
    }
    // Weather boards are fitted to the actual pitch. Do not layer a
    // second guessed roof on top of the slope used for landings.
    for(const {u,v,w,d,h,roof:r} of p.towers){
      const hot=j===9,bath=j===13;
      if(r.kind==='ridge'){
        const y=r.crest;
        rod(hot?iron:bark,[u,y-.05,v-r.d],[u,y-.05,v+r.d],.13,.13,8);
        for(const s of pair){
          const edge=u+s*r.w;
          for(const f of pair){
            const z=v+f*r.d;
            rod(bath?red:dark,[u,y,z],[edge,y-r.rise,z],.12,.12,6);
            rod(wood,[u+s*(w-.6),h-.83,v+f*d],[edge,h-.33,z],.11,.19);
          }
          if(!near)continue;
          for(let i=1;i<=5;i++){
            const k=i/5,x=u+s*k*r.w,t=y-r.rise*k;
            rod(bath?pale:hot?iron:0x78392a,[x,t-.023,v-r.d],[x,t-.023,v+r.d],.064,.064,5);
            if(!bath&&fine)for(let m=0;m<9;m++){
              const z=v+r.d*(2*(m+.5*(i%2))/9-1);
              rod(0x8e4737,[x,t+.006,z],[x-s*r.w/5,t+r.rise/5+.006,z],.025);
            }
          }
          if(bath){
            for(let k=0;k<9;k++){
              const z=v+r.d*(k-4)*.216;
              orb(pale,edge-s*.16,h-.02,z,.29,.17+rng()*.12,.54,6);
              if(k%3!==1)rod(ice,[edge,h-.11,z],[edge,h-.41-rng()*.55,z],.077,.009);
            }
          }
        }
      }else if(near){
        for(let i=0;i<8;i++){
          const a=i*PI/4;
          rod(copper,[u+r.w*cos(a),r.crest-r.rise,v+r.d*sin(a)],[u,r.crest,v],.086,.041);
        }
      }
      if(!near)continue;
      // Uneven quoins, set on both returns. Leave the door and its step clear.
      for(const s of pair){
        for(let i=0;i<min(10,h/.54);i++)B(hot?0x733d34:0x9d8064,u+s*(w-.15),i*.47+.24,v+d-.13,
          i%2?.49:.71,.445,i%2?.68:.46,.98,.77+rng()*.35);
        const z=v+d+.29;
        if(bath||j===3){
          const b=(w-.73)*s+u,H=min(3.69,h-.36);
          rod(dark,[b,H,z-.38],[b,H,z+.46],.062);
          rod(gold,[b,H,z+.35],[b,H-.25,z+.35],.027);
          turn(red,b,z+.35,[[.113,H-.72],[.218,H-.62],[.245,H-.46],[.218,H-.32],[.113,H-.22]],9);
          for(const y of [H-.75,H-.25])drum(gold,b,z+.35,.14,y,.072);
          rod(red,[b,H-.75,z+.35],[b,H-.97,z+.35],.023,.044,5);
        }else if(!hot&&j!==14)vine(u+s*(w-.43),min(4.65,h-.28),z,1.8+rng());
      }
    }
    // A continuous sweep carries bark around each bend. The old straight
    // cylinders left gaps on the outside of a loaded root.
    function root(color,points,radius,tip,n=7){
      const path=new G.CatmullRomCurve3(points.map(v=>new G.Vector3(...v)));
      const count=(points.length-1)*(fine?4:2);
      const {normals,binormals}=path.computeFrenetFrames(count,false);
      let last;
      for(let k=0;k<=count;k++){
        const t=k/count,c=path.getPointAt(t),ring=[],r=radius+(tip-radius)*t;
        for(let i=0;i<n;i++){
          const a=tau*i/n+.24*t,q=r*(1+.069*cos(3*a+4*t));
          ring.push(c.clone().addScaledVector(normals[k],q*cos(a)).addScaledVector(binormals[k],q*sin(a)).toArray());
        }
        if(last)for(let i=0;i<n;i++){
          const next=(i+1)%n;
          panel(color,last[i],last[next],ring[next],ring[i],.98+.12*sin(i*2.72));
        }
        last=ring;
      }
    }
    function banyan(){
      for(let i=0;i<11;i++){
        const a=i*2.4,r=3.38,dx=cos(a),dz=sin(a);
        const x=dx*r,z=-8+dz*r;
        if(dz>.74||abs(dx)>.71)continue;
        root(i%2?wood:oak,[[x*1.19,-.32,z+dz*.75],[x,2,z],[x*.87,8,z-.53*dz],[x,14,z],[x*1.42,18,z+dz*2]],.76,.23,7);
      }
      for(const s of pair)for(let i=0;i<3;i++){
        const x=s*(9.71+i*1.76),z=1.9-i*.41,y=base(x,z);
        // Spread above the ridge, then descend in front of the eave.
        // The two cottages have different roof heights and front setbacks.
        const path=[[s*2.53,15.68-i*.74,-7],[s*(5.22+i*2.1),13.47-i*.57,-4.48],
          [s*(7.54+i*2.17),10.45-.31*i,-.45],[x*.94,6.26+.31*i,z-.71],
          [x*.97,2.15,z-1],[x,y-.53,z]];
        root(i%2?oak:dark,path,1.36,.79,9);
        root(wood,[[x*.97,2.15,z-1],[x+.37*s,.62,z],[x+s*.79,base(x+s*.79,z+1)-.23,z+1]],.68,.11);
        if(near){
          foliage(x,y+.18,z+.31,1.38);
          root(wood,[[x*.97,2.15,z-1],[x-.42*s,1.24,z-.23],[x-.53*s,.51,z+.93],[x-(1.16+.39*i)*s,base(x-(1.16+.39*i)*s,z+1.83+i*.26)-.24,z+1.83+i*.26]],.38,.09);
        }
        for(let m=0;m<2;m++){
          const u=path[1][0]+s*1.68*m,v=path[1][2]-.47;
          root(oak,[path[1],[u,14,v],[u+s*.84,16.57,v+.31]],.71,.34,7);
          // The living crown is batched with the other moving leaves.
          if(near)vine(u+s*1.84,15.37,v+1.92,3.24+rng()*4);
        }
      }
      if(near){
        for(const s of pair)root(wood,[[s*1.92,0,-4.59],[s*2.14,3,-4.26],[s*1.72,5,-4.21],[0,6.71,-4.23]],.43,.24,8);
        ring(0,8.2,-4.41,1.09);wheel(gold,0,8.2,-4.39,.61,.11);
      }
    }
    function hive(){
      const {step,top,half,last}=p.comb;
      for(const s of pair){
        const u=10.83*s;
        turn(0x91543a,u,-.79,[[0,-.54],[2.03,-.54],[1.83,.67],[1.29,3.48],[1.68,6.55],[0,6.55]],8,.17,1.13);
        for(const k of [1.11,3.69,5.82])band(u,k,-.79,1.85-.43*sin(k*.59),.43,0xc28049,8);
        B(0xb27641,u,top(last)-.33,-.79,3.68,.66,4.34,1.05);
        if(near){
          vine(u+s*.46,6.96,1.49,3.88);
          foliage(u+s*.81,6.96,.17,.94);
        }
      }
      part('wax-crossing',0,0,0,({block,turn,rod})=>{
        for(let k=-last;k<=last;k++){
          const x=step*k,y=top(k),t=1.05-.38*abs(k)/last;
          block(0xb58248,x,y-.5*t-.08,0,step+.03,t,2*half,.96);
          block(wax,x,y-.106,0,step-.022,.212,2*half);
          for(const s of pair){
            turn(k%3?gold:warm,x,.86*s,[[0,y-.66],[.68,y-.66],[.77,y-.056],[0,y-.056]],6);
            if(near){
              const point=(i,r)=>[x+cos(PI*i/3)*r,y-.42+sin(PI*i/3)*r,s*1.53];
              for(let i=0;i<6;i++)rod(warm,point(i,.317),point(i+1,.317),.044,.044,4);
            }
          }
        }
      },(o,t,on)=>{o.visible=on;});
      for(let k=-2;k<=2;k++){
        const x=5*k,z=-7+1.1*abs(k),h=20-2*abs(k);
        T.wonderLandscape.hive(panel,x,z,h,k);
        const R=1.02;
        for(let row=0;row<8;row++)for(let col=-1;col<=1;col++){
          if(row===0&&col!==0||col!==0&&rng()<.21)continue;
          const cx=x+col*R*1.49,cy=h-3.09-1.73*R*(row-.5*abs(col));
          if(cy<1.7)continue;
          const depth=.39+rng()*.41,outer=z+2.35+depth;
          const filled=rng()<.45,glaze=filled?wax:0x794127;
          const v=(i,r,h)=>[cx+r*R*cos(PI*i/3),cy+r*R*sin(PI*i/3),h];
          for(let i=0;i<6;i++){
            const b=i+1;
            panel(0xb58248,v(i,1,outer),v(b,1,outer),v(b,1,z+.95),v(i,1,z+.95));
            panel(i%3?gold:warm,v(i,.984,outer),v(b,.984,outer),v(b,.8,outer+.081),v(i,.8,outer+.081));
            panel(brass,v(i,.8,outer+.081),v(b,.8,outer+.081),v(b,.71,outer-.31),v(i,.71,outer-.31));
            panel(glaze,v(i,.71,outer-.31),v(b,.71,outer-.31),v(b,0,outer-(filled?.09:.38)),v(i,0,outer-(filled?.09:.38)),.87+.041*i);
          }
          if(near&&filled&&row%3===1)orb(wax,cx+.23,cy-.81,outer+.03,.12,.51,.12,6);
        }
        if(near){
          vine(x-1.48,h-.3,z+1.91,1.46+abs(k));
          for(let i=0;i<3;i++)foliage(x+i-1,h+.13,z+1,1.22);
        }
      }
    }
    function viaduct(){
      for(const x of [-10.5,0,10.5]){
        const main=x===0,r=main?4.57:3.08;
        arch(x,5.31,-3,r,3.77,.65,4.06,0xd5a16c,false,near?17:9);
        for(const s of pair){
          const z=-3+s*1.89;
          for(let m=-3;m<=3;m++){
            const u=x+r*m/4,y=5.31+3.77*Math.sqrt(1-(m/4)**2);
            B(clay,u,(y+9.21)/2,z,r*.25,9.47-y,.21);
          }
        }
      }
      for(const x of [-15,-6,6,15]){
        for(const y of [1.03,4.97,5.21,8.53])B(y>5?0xc48d61:rock,x,y,-3,3.17,.24,4.23);
        if(near)for(const s of pair){
          for(let k=0;k<6;k++)B(k%2?0xb07148:0x955035,x+s*1.14,1.46+k*.61,-1.03,k%2?.68:.49,.57,.302);
          if(x*s<0)vine(x+s,5.43,-.77,2.36);
        }
      }
      for(const s of pair){
        const z=-3+s*1.88;
        for(const y of [9.27,10.74])B(iron,0,y,z,36,.19,.29);
        for(let i=-9;i<9;i++){
          const x=i*2;
          rod(i%3?iron:copper,[x,9.34,z],[x+2,10.76,z],.114);
          rod(iron,[x,10.76,z],[x+2,9.34,z],.114);
          if(near){
            B(iron,x,10,z,.138,1.43,.24);
            orb(brass,x,10.63,z+s*.14,.091,.091,.071,5);
          }
        }
      }
      part('timber-car',-15,11.41,-3,({block:b,orb,drum,rod,wheel})=>{
        b(iron,0,.57,0,4.38,.31,2.52);
        b(red,0,1.14,0,4.04,.88,2.26);
        b(bark,0,2.63,0,4.57,.24,2.69);
        b(iron,0,2.84,0,4.04,.18,2.39,.86);
        for(const s of pair){
          for(const x of [-1.42,0,1.42]){
            b(blue,x,1.98,s*1.078,1.27,.86,.12);
            b(gold,x,1.55,s*1.14,1.36,.09,.13);
          }
          for(let k=0;k<4;k++)b(wood,k*1.34-2,1.97,s*1.13,.149,1.11,.145);
          for(const x of [-1.27,1.27]){
            const z=s*.87;
            rod(iron,[x,.374,z-.16],[x,.374,z+.16],.38,.38,12);
            wheel(copper,x,.374,z+.17*s,.16,.19,10);
            orb(iron,x,.374,z+.17*s,.18,.18,.13,6);
          }
          b(bark,2*s,1.81,0,.19,1.44,2.31);
          orb(warm,2.13*s,1.74,0,.13,.21,.21,6);
        }
      },(o,t,on)=>{o.position.x=on?-15*cos(.44*t): -15;});
    }
    function belfry(){
      const water=j===4;
      if(!water){
        // Deflected cord from the pulley to the bell above the lane.
        B(wood,0,13.22,-5.23,4.83,.32,.52);
        for(const s of pair){
          B(dark,s*1.94,13.24,-6.09,.33,.35,2.83);
          rod(wood,[s*1.94,10.28,-7.38],[s*1.94,13.23,-5.06],.172);
          panel(0x903e33,[0,14.33,-7.46],[s*2.53,13.41,-7.46],[s*2.53,13.41,-4.49],[0,14.33,-4.49]);
          rod(bark,[0,14.33,-4.49],[s*2.53,13.41,-4.49],.115);
          rod(brass,[s*1.94,13.22,-5.23],[s*1.94,13.1,-5.23],.114);
        }
        curve(0xc99054,[[0,10.03,-5.23],[0,9.61,-4.7],[0,6.3,1.73],[0,3.87,5]],.041);
        for(const s of pair)for(let k=0;k<3;k++){
          const x=s*(3.78+2.35*k),z=4.91-abs(x)*.2;
          rod(brass,[x,3.89+abs(x)*.21,z],[x,3.12+abs(x)*.21,z],.035);
          panel(k%2?red:wax,[x-.34,3.29+abs(x)*.21,z],[x+.34,3.29+abs(x)*.21,z],
            [x+.29,2.48+abs(x)*.21,z+.22],[x-.23,2.29+abs(x)*.21,z+.21]);
        }
        return;
      }
      ring(0,13.64,-1.72,2.04,brass,24);
      for(const s of pair){
        const x=s*6.25;
        for(const y of [-.32,1.3,7.89,9.08])band(x,y,-3,.71,.24);
        for(const y of [5,11]){
          rod(patina,[s*3.72,y,-1.61],[s*3.72,y-1.82,-2.09],.19);
          for(let k=0;k<5;k++)B(0x678582,x*.49,y-.38-k*.36,-2.06,.86,.287,.28);
        }
        ring(x,8.1,-2.49,.57);
        if(near)vine(3.72*s,10.83,-1.46,2.64);
      }
    }
    function hull(){
      // Loft each strake between the keel and a swept gunwale. The last
      // course follows the 5.1 m walking surface, including the end planks.
      const count=fine?32:20,point=(u,t,s)=>{
        const x=(10.77+3.92*Math.sqrt(t))*u;
        const beam=(1.36+2.31*Math.pow(t,.66))*(1-.11*u*u-.83*Math.pow(abs(u),16));
        return [x,-1.88+6.98*t+.39*(1-t)*u*u,-6+s*beam];
      };
      for(let i=0;i<count;i++){
        const a=2*i/count-1,b=2*(i+1)/count-1;
        panel(i%3?wood:oak,point(a,1,-1),point(b,1,-1),point(b,1,1),point(a,1,1));
        for(const s of pair){
          for(let k=0;k<10;k++){
            const t=k*.1,h=t+.1;
            const c=k<2?0x385743:k===7||k===9?bark:k%2?oak:wood;
            panel(c,point(a,t,s),point(b,t,s),point(b,h,s),point(a,h,s),.84+.17*rng());
          }
          const lip=point(a,1,s);
          rod(dark,lip,point(b,1,s),.137);
          if(i%2===0)curve(dark,[lip,point(a,.75,s),point(a,.48,s),point(a,.16,s)],.137,.093);
          if(abs(a)<.83&&i%3!==0){
            const top=[lip[0],5.85,lip[2]];
            rod(wood,lip,top,.077);
            if(i%3===1){
              const q=point(b,1,s);q[1]=5.85;
              curve(wood,[top,[(q[0]+top[0])/2,5.74,(q[2]+top[2])/2],q],.057);
            }
          }
          if(near&&i%3===1)foliage(lip[0],5.12,lip[2],.68);
        }
      }
      for(const s of pair){
        for(let i=-5;i<=5;i++){
          const x=i*2.04,z=-6+s*(3.38-.27*(i/5)**2);
          orb(iron,x,3.67,z,.44,.44,.17,8);
          wheel(copper,x,3.67,z+s*.171,.38,.114,12);
        }
        for(let i=0;i<10;i++){
          const a=point(s,i*.1,1),b=point(s,(i+1)*.1,1);
          rod(dark,[a[0],a[1],-6],[b[0],b[1],-6],.35);
        }
        if(near)vine(5.49*s,5.08,-2.51,2.51);
      }
      for(const x of [-6,3]){
        const H=x>0?23:16;
        // A single continuous belly replaces strips of flat boards. The
        // clews stay at the yard ends as the cloth pays out after repair.
        part('canvas-'+x,x+1.5,H-2,-6,({panel,rod})=>{
          const cols=fine?12:8;
          const pt=(i,k)=>{
            const u=i/cols*2-1,v=k/9;
            return [u*(4.38-.83*v)-.72*v,-v*(8.69+.44*cos(PI*u)),.31+1.68*sin(PI*v)*(1-u*u)+.26*v+.065*sin(6*PI*u)*v];
          };
          for(let i=0;i<cols;i++)for(let k=0;k<9;k++){
            panel(i===0||i===cols-1?red:k===7?gold:ivory,pt(i,k),pt(i+1,k),pt(i+1,k+1),pt(i,k+1),i%2?.91:1);
            if(!k)rod(bark,pt(i,9),pt(i+1,9),.042);
          }
        },(o,t,on,rise)=>{o.scale.y=.048+.952*rise;o.scale.z=.29+.71*rise+.036*sin(t*1.7);});

        for(let k=0;k<6;k++)band(x+2*(.125+k*.14),3+(H-3)*(.125+k*.14),-6,.31,.16,brass,8);
        if(near){
          const left=[x-2,5.1,-9.36],right=[x+1.2,5.1,-9.36],top=[x+2,H-.49,-6.26];
          for(const a of [left,right])rod(bark,a,top,.058);
          const along=(p,t)=>p.map((u,i)=>u+(top[i]-u)*t);
          for(let k=1;k<15;k++)rod(wood,along(left,k/17),along(right,k/17),.035);
          vine(x+4,4.6,-2.31,2.09);
        }
      }
      // Remnant keel and iron anchor, tied back to the first puzzle handle.
      curve(iron,[[-7,.51,2],[-8.31,.74,1.48],[-9.41,3.38,-2.57]],.081);
      ring(-8.4,1.69,1.21,.245);
      rod(iron,[-8.4,1.62,1.23],[-8.4,-.88,1.23],.114);
      curve(iron,[[-9.38,.35,1.23],[-8.4,-.82,1.23],[-7.42,.35,1.23]],.103);
    }
    function hoist(){
      // Two connected grades instead of flat, buried concentric boxes.
      // Sample the two rails independently across the cross-slope.
      for(const sign of pair){
        const steps=near?58:32;
        function rail(i,offset){
          const t=i/steps,angle=.24+1.63*t,r=11.74+t*8.8+offset;
          const x=sign*r*sin(angle),z=r*cos(angle);
          return [x,base(x,z),z];
        }
        for(let i=0;i<steps;i++){
          for(const side of pair){
            const a=rail(i,side*.69),b=rail(i+1,side*.69);
            a[1]+=.143;b[1]+=.143;
            rod(iron,a,b,.085);
          }
          const left=rail(i,-1.01),right=rail(i,1.01);
          if(i===steps-6){
            const q=rail(i,0),cartY=q[1]+.55;
            space(q[0],q[2],.24*sign+1.63*sign*i/steps+PI/2);
            B(iron,0,cartY,0,2.09,.25,1.51);
            B(wood,0,cartY+.58,0,1.93,1.03,1.34,1.21);
            for(const u of pair)for(const f of pair)orb(iron,.68*u,cartY-.15,.71*f,.29,.29,.12,7);
            for(const f of pair)B(bark,0,cartY+1.12,.76*f,2.37,.14,.19);
            for(let m=-1;m<=1;m++)orb(m?rock:copper,m*.57,cartY+1.19,0,.54,.43,.54,7);
            space();
          }
          rod(i%3?dark:wood,left,right,.136,.136,5);
          if(i%4===0&&rng()>.34){
            const a=rail(i,1.34+rng()*.52);
            rod(bark,[a[0],a[1]-.41,a[2]],[a[0],a[1]+.48,a[2]],.135);
            if(near)orb(0x965d4a,a[0]+.43*sign,a[1]-.11,a[2],.78,.49,.68,6);
          }
        }
        // Bolt both ends into a sleeper stop before the central path.
        for(const i of [0,steps]){
          const a=rail(i,-1.02),b=rail(i,1.02);
          a[1]+=.35;b[1]+=.35;rod(wood,a,b,.25,.25,6);
        }
      }
      // Rails, bearings and sheave share the same vertical over the bucket.
      for(const s of pair){
        const a=7+s*2.55;
        for(let i=0;i<4;i++){
          const y=3.93*i,v=2.55-y*.089;
          rod(wood,[7+s*v,y,-2],[7-s*(v-.35),y+3.93,-2],.13);
          rod(iron,[7,y,-2+s*v],[7+s*(v-.35),y+3.93,-2],.112);
          band(a-.09*y*s,y,-2,.49,.24,iron,8);
        }
        B(iron,7+s*1.61,15.97,0,.47,.66,1.17);
        rod(wood,[7+s*2.56,15.96,0],[7+s*1.12,17.97,0],.22);
      }
      B(bark,7,18.05,0,3.56,.28,.7);
      part('winding-wheel',7,16,0,({wheel,rod,orb})=>{
        wheel(iron,0,0,0,1.82,.33,28);wheel(brass,0,0,.046,1.93,.07,28);
        for(let i=0;i<10;i++)rod(copper,[0,0,0],[1.96*sin(i*PI/5),1.96*cos(i*PI/5),0],.081);
        orb(iron,0,0,.08,.41,.41,.39);
      },(o,t,on)=>{o.rotation.z=on?-2.85*(1-cos(t)):0;});
      part('hoist-chain',5,16,0,({rod})=>rod(iron,[0,0,0],[0,-1,0],.073),
        (o,t,on)=>{o.scale.y=16-3.42-(on?5.67*(1-cos(t)):0);});
      part('ore-skip',6,1.54,0,({block,rod,orb})=>{
        block(iron,0,-.21,0,2.32,1.48,2.03,1.16);
        for(const s of pair){
          rod(iron,[-1,1.88,0],[s*1.26,.61,0],.087);
          block(copper,0,.42,s*1.12,2.85,.17,.17);
          for(let k=-2;k<=2;k++)block(wood,k*.5,-.2,s*1.08,.44,1.12,.1);
        }
        for(let k=-2;k<=2;k++)orb(k%2?0xaa6438:wax,k*.46,.57,sin(k)*.47,.43,.55,.53,6);
      },(o,t,on)=>{o.position.y=1.54+(on?5.67*(1-cos(t)):0);});
    }
    function forge(){
      for(const s of pair){
        const x=7.5*s,z=-2.1;
        arch(x,1.31,z,1.34,1.68,.48,.74,0xc88b57,false,11);
        for(const sign of pair)B(rock,x+sign*1.58,.57,z,.48,1.59,.72);
        for(let i=-3;i<=3;i++)B(iron,x+i*.32,.63,z+.42,.08,1.43,.1);
        B(iron,x,.96,z+.43,3.1,.095,.108);
        if(near)for(let k=0;k<5;k++){
          const y=4.31+k*1.58;
          curve(copper,[[x+s*2.68,y,-2.92],[x+s*2.68,y-.77,-2.35],[x+s*1.88,y-.77,-2.3]],.138);
          band(x+s*2.68,y-.37,-2.65,.16,.086,iron,7);
        }
      }
    }
    function treehouse(){
      for(const x of [-11,0,11]){
        for(const s of pair){
          for(const v of [-10.42,-1.39]){
            if(s===1)B(bark,x,10.29,v,11.14,.54,.43);
            rod(wood,[x,.85+5,-6],[x+s*4.49,10.23,v],.31,.21);
            rod(wood,[x+s*1.17,8,-6],[x+s*2.13,10.27,v],.237,.183);
          }
          if(s===1)for(let i=0;i<4;i++)band(x,6.19+i*.21,-6,1.565-i*.012,.181,i===3?brass:wood);
          if(near){
            const u=x+s*3.2;
            for(const f of pair)rod(wood,[u+f*1.36,13.36,-3.34],[u+f*1.36,14.03,-2.61],.088);
            B(0x50735d,u,14.13,-2.96,3.21,.183,.95);
            vine(u+.99,10.31,-1.12,1.38+2.07*rng());
          }
        }
      }
      ring(3,12.45,.13,.39);
      ring(3,12.45,4.08,.39);
    }
    function sentinels(){
      // A chipped collar, cheek planes, inset eyelids and different broken
      // crowns. Faces turn towards the sound court, away from the rear path.
      for(const side of pair)for(let i=0;i<3;i++){
        const u=(6.5+2.4*i)*side,v=5-i*7,h=12+i*3;
        space(u,v,-side*.81);
        const stone=[0x7e786d,0x847764,0x7a786b][i],gilt=0xba9563;
        turn(stone,0,0,[[0,.36],[2.81,.36],[2.68,2.5],[2.12,h-6.84],
          [2.64,h-6.11],[2.72,h-2.29],[2.41,h-.54],[0,h-.54]],9,.22,.89);
        for(let k=0;k<4;k++)B(k%2?rock:ash,0,.21+k*.45,0,6.5-k*.4,.49,5.66-k*.3,.97);
        band(0,h-6.34,0,2.49,.44,gilt);
        const q=h-3.15;
        for(const f of pair){
          const x=1.14*f;
          orb(rock,x,q,2.1,.86,.56,.34,8);
          curve(gilt,[[f*.21,q+.22,2.36],[x,q+.56,2.52],[f*2.16,q+.39,1.97]],.31,.174);
          curve(0x514640,[[f*.44,q-.05,2.31],[x,q-.16,2.46],[f*1.79,q+.025,2.16]],.086);
          orb(stone,f*1.34,q-1.06,1.76,.92,.89,.57,8);
          orb(ash,f*2.42,q-.34,.34,.49,1.14,.69,7);
          ring(f*2.46,q-1.36,.89,.44,gilt,8);
          if(near){
            for(let n=0;n<5;n++)B(n%2?rock:gilt,f*(1.84-n*.13),q-1.58-n*.17,1.67+n*.1,.31,.092,.28);
            curve(rock,[[f*2.04,h-1,1.58],[f*1.73,h-1.45,2.24],[f*1.93,h-1.63,2.09]],.046,.022);
          }
        }
        B(0x968875,0,q-.51,2.38,.91,2.36,1.04,.46);
        curve(rock,[[-.94,q-2.14,2.19],[0,q-2.25,2.46],[.94,q-2.14,2.19]],.11);
        turn(rock,0,0,[[2.58,h-1.51],[2.93,h-1.28],[2.97,h-.68],[2.61,h-.54],[0,h-.54]],10,0,.9);
        for(let k=-3;k<=3;k++){
          const a=k*.55;
          if(k===side*(1+i))continue;
          const x=2.29*sin(a),z=2*cos(a);
          rod(k%2?ash:stone,[x,h-.81,z],[x*1.14,h-.14+rng()*.29,z*1.14],.61,.44,6);
        }
        orb(leaf,0,h-.31,0,2.54,.34,2.13,9);
        if(near)vine(1.87*side,h-.37,1.64,1.79+i*.89);
        space();
      }
      part('guardian-eyes',0,0,0,b=>{
        for(const s of pair)for(let i=0;i<3;i++){
          b.space((6.5+2.4*i)*s,5-i*7,-s*.81);
          for(const d of pair)b.orb(wax,d*1.14,8.85+i*3,2.38,.49,.26,.14,8);
        }
      },(m,t,on)=>{m.visible=on;});
    }
    function icegate(){
      for(const s of pair){
        B(iron,s*4.39,5.53,-3,.33,11.27,.78);
        for(let n=0;n<6;n++){
          B(copper,s*4.38,.9+n*1.76,-2.76,.56,.22,.69);
          B(ice,s*4.38,1.03+n*1.76,-2.73,.62,.086,.77);
        }
        ring(s*3.95,10.19,-2.49,.52);
        if(near)for(let n=0;n<10;n++){
          const x=s*(4.42+.32*n);
          const a=9.34+.44*cos(n*1.76);
          rod(ice,[x,a,-2.79],[x,a-.33-rng()*.82,-2.79],.118,.012);
          rod(iron,[x,a,-2.79],[s*4.37,9.48,-2.92],.055);
        }
      }
    }
    function baths(){
      // The two feeds and their outlets are built with the valve walk.
      for(const s of pair){
        for(const z of [-5,5]){
          // Warm blinds with offset, folded hems and a cedar lintel.
          const u=s*11;
          rod(wood,[u-2.09,2.41,z+3.17],[u+2.09,2.41,z+3.17],.085);
          for(let i=-2;i<=2;i++){
            const x=u+i*.766,h=1.55+.08*sin(i);
            for(const d of pair)panel(blue,[x,2.39,z+3.16],[x+d*.37,2.39,z+3.16],
              [x+d*.36,h,z+3.41],[x,h-.036,z+3.49],d<0?.84:1);
            if(near)wheel(ivory,x,1.96,z+3.39,.142,.042,12);
          }
        }
      }
    }
    function planets(){
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        space(0,-5,a);
        B(i%3?iron:patina,0,1.91,3.84,.63,3.63,1.06,.66);
        rod(gold,[0,1.14,4.42],[0,2.88,4.09],.074);
        if(near)orb(warm,0,2.17,4.28,.18,.28,.143,6);
      }
      space();
      for(let i=0;i<4;i++)band(0,.92+1.27*i,-5,5.071-i*.57,.21,i%2?brass:copper,32);
      // The axle runs from the bearing into the sun; the moving rings pass
      // beside the shaft instead of appearing balanced on one thin edge.
      turn(iron,0,-5,[[0,4.64],[2.13,4.64],[2.31,5.26],[1.13,6.1],[.51,7.12],[.38,21],[0,21]],12);
      for(let k=0;k<5;k++)band(0,6.4+k*2.6,-5,.78,.32,gold);
      if(near)for(let i=0;i<48;i++){
        const a=i*PI/24;
        rod(brass,[sin(a)*5.21,1.07,-5+cos(a)*5.21],[sin(a)*5.21,1.29+(i%4?0:.24),-5+cos(a)*5.21],.052);
      }
    }
    function moon(){
      for(const s of pair){
        const x=9*s;
        // Twin inlaid crescents. Their tips meet exactly at the top and
        // bottom once the mirror has been aligned.
        part('crescent-'+s,0,11.43,-5,({panel,rod,orb})=>{
          const count=near?36:20;
          const pt=(i,r,z)=>{
            const a=PI*i/count;
            return [s*(7+r*(.13+.64*sin(a)))*sin(a),-(7+r*(.13+.64*sin(a)))*cos(a),z];
          };
          for(let i=0;i<count;i++){
            for(const f of pair){
              panel(f<0?gold:ivory,pt(i,-1,f*.33),pt(i+1,-1,f*.33),pt(i+1,1,f*.33),pt(i,1,f*.33));
              panel(copper,pt(i,f,-.33),pt(i+1,f,-.33),pt(i+1,f,.33),pt(i,f,.33));
              if(near)rod(gold,pt(i,f,.33),pt(i+1,f,.33),.087);
            }
            if(near&&i%3===0&&i>2&&i<count-2){
              const q=pt(i,0,.35);
              orb(i%6?gold:blue,...q,.174,.174,.094,6);
            }
          }
          for(const i of [0,count])orb(warm,...pt(i,0,0),.24,.23,.32,7);
        },(o,t,on,rise)=>{o.position.x=(1-rise)*s*2.11;o.position.y=11.43+.18*sin(t);});
        for(let k=0;k<10;k++){
          const a=k*PI/5,u=x+1.82*sin(a),v=-5+1.82*cos(a);
          rod(k%2?patina:0x3e646c,[u,-1.9,v],[u,11.27,v],.27,.185);
          if(near&&k%2)orb(blue,u,8.34,v,.28,.57,.28,6);
        }
        for(const y of [.71,4.92,9.76,10.72])band(x,y,-5,2.17,.228,brass);
        ring(x,11.54,-2.98,1.05,gold,16);
        orb(blue,x,11.54,-2.98,.92,.92,.27);
        for(const k of [0,1,2]){
          const r=2.36+1.27*k;
          turn(0x61bfc7,x,-5,[[r,-.611],[r+.089-.021*k,-.611]],24);
        }
        for(const f of pair)rod(brass,[x,8.89,-5],[x+f*1.79,11.42,-5],.223);
        if(near)vine(x+s*1.21,10.14,-3.48,3.57);
      }
    }
    switch(j){
      case 0:banyan();break;
      case 1:hive();break;
      case 2:viaduct();break;
      case 3:case 4:belfry();break;
      case 5:hull();break;
      case 6:case 7:break; // Rib cage and silk frames have their own meshes.
      case 8:hoist();break;
      case 9:forge();break;
      case 10:treehouse();break;
      case 11:sentinels();break;
      case 12:icegate();break;
      case 13:baths();break;
      case 14:planets();break;
      case 15:moon();break;
    }
    space();flush();
    if(acts.length){
      const step=parent.userData.step;
      parent.userData.step=()=>{
        step();
        const w=game.wonders,on=w.stage[j]===2;
        const rise=on?(w.active===p?T.smooth(0,2.5,w.age):1):0;
        for(const fn of acts)fn(on&&w.active===p?w.age:game.time,on,rise);
      };
    }
  };
})(globalThis.Trail,THREE);
