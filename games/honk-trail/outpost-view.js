// A work yard is a single static weathered batch. Walking joints, cargo,
// turning sails and the distant evidence of an event remain independent.
(function(T,G){
  'use strict';
  const {PI,sin,cos,abs,hypot,max,min}=Math,{smooth,clamp}=T,Y=T.wild.yards;
  const wood=0xb57141,bark=0x633b30,wheat=0xe3aa59,cream=0xffedc7,iron=0x394350,leaf=0x64983f,
    jade=0x247273,red=0xc94633,gold=0xffb12b,blue=0x4777ad,pink=0xdc6d88,slate=0x778086,white=0xf0f9ff;
  const dye=[gold,red,jade,0xc16f36,0xbf5637,0x277353,blue,0x8962ae];
  T.outpostView=function(scene,kit,game,mobile){
    const {node,prop,mesh,box,ball,cord,pole,hoop,taper,ring,stone}=kit,E=game.encounters;
    // The floodplain rises locally. Its rim stays higher than the raised
    // water plane, so a distant lake in the same terrain tile is unaffected.
    const flood=new G.Mesh(new G.PlaneGeometry(22.8,9.16).rotateX(-PI/2),kit.lake);
    flood.receiveShadow=true;flood.position.set(E.wharf.x,-.27,E.wharf.z+5.36);scene.add(flood);
    const cache=new Map(),far=new Map(),cube=new G.BoxGeometry(),bud=new G.SphereGeometry(1,8,5);
    const cone=new G.ConeGeometry(1,1,10);
    const brick=(o,c,x,y,z,w,h,d)=>mesh(o,cube,c,x,y,z,w,h,d);
    const dot=(o,c,x,y,z,r,h=r,d=r)=>mesh(o,bud,c,x,y,z,r,h,d);
    function bake(o,grain=true){
      (grain?T.bakeOutside:T.bakeScenery)(o);
      for(const m of o.children)if(m.isMesh&&m.material.vertexColors)m.userData.yardBatch=true;
    }
    function wheel(o,x,y,z,r){
      const w=node(o,x,y,z);
      mesh(w,ring,bark,0,0,0,r,r,r);mesh(w,ring,wheat,0,0,0,.892*r,.892*r,.892*r);
      for(let i=0;i<5;i++)brick(w,wood,0,0,0,r*1.86,.069,.061).rotation.z=PI*i/5;
      pole(w,iron,0,0,0,.16*r,.21).rotation.x=PI/2;return w;
    }
    function pennant(o,x,y,z,c){
      pole(o,bark,x,y*.5,z,.064,y);ball(o,gold,x,y,z,.11);
      for(let j=0;j<5;j++)brick(o,c,x+.092+.167*j,y-.42+.053*sin(j*1.5),z+.084*sin(j),.18,.72-j*.11,.063);
    }
    function rail(o,x,z,u,v,n=3){
      for(let j=0;j<=n;j++){
        const a=x+(u-x)*j/n,b=z+(v-z)*j/n,h=1.11+.08*sin(21*a+4*b);
        box(o,wood,a,h/2-.065,b,.174,h+.16,.187);
        box(o,wheat,a,h+.027,b,.22,.095,.225);
        if(j)for(const level of [.37,.82])cord(o,[a,level,b],[a-(u-x)/n,level+.06,b-(v-z)/n],.084,bark);
      }
    }
    function log(o,x,y,z,len,r=.23){
      pole(o,bark,x,y,z,r,len).rotation.z=PI/2;
      for(const d of [-1,1]){
        const u=x+d*(len/2+.011);
        pole(o,wheat,u,y,z,r*.87,.021).rotation.z=PI/2;
        pole(o,wood,u+d*.012,y+.023,z,r*.44,.023).rotation.z=PI/2;
      }
    }
    function tub(o,x,z,r=.47){
      mesh(o,taper,wood,x,.32,z,r,.72,r).rotation.z=PI;
      for(let j=1;j<=2;j++)pole(o,bark,x,j*.28-.085,z,r*(.69+.13*j),.065);
      pole(o,jade,x,.674,z,r*.83,.036);
      cord(o,[x-r,.81,z],[x+r,.81,z],.045,bark);
    }
    function stall(o,x,z,c){
      const a=node(o,x,0,z);
      for(const u of [-1.9,1.9])for(const v of [-1.25,1.25]){
        pole(a,bark,u,1.38,v,.078,2.92);pole(a,gold,u,2.71,v,.111,.082);
      }
      for(let j=-4;j<=4;j++){
        for(const d of [-1,1])brick(a,j%2?c:cream,j*.49,3.01,d*.78,.51,.13,1.78).rotation.x=d*.397;
        dot(a,j%2?c:cream,j*.49,2.62,1.58,.252,.24,.074);
      }
      box(a,wood,0,.47,.84,3.72,.88,.85);
      for(let i=-1;i<=1;i++){
        box(a,bark,1.18*i,.98,.85,1.14,.18,.86);
        for(let j=0;j<6;j++)dot(a,[red,gold,leaf][i+1],1.18*i+.32*(j%3-1),1.16,.69+.3*(j>2),.181);
      }
      pennant(a,-1.9,4.52,0,c);
    }
    function tent(o,x,z,c,circus){
      const w=circus?3.51:2.16,peak=circus?5.5:2.91,wall=circus?2.89:.23;
      for(const d of [-1,1]){
        cord(o,[x,peak+.03,z+d*1.8],[x-w,.04+wall,z+d*1.8],.071,bark);
        cord(o,[x,peak+.03,z+d*1.8],[x+w,.04+wall,z+d*1.8],.071,bark);
        for(let j=-4;j<=4;j++){
          brick(o,j%2?c:cream,x+d*w*.5,(peak+wall)/2,z+j*.42,hypot(w,peak-wall)+.08,.099,.441).rotation.z=-d*Math.atan2(peak-wall,w);
          if(circus)brick(o,j%2?c:cream,x+d*(w-.2),wall/2,z+j*.42,.12,wall+.21,.447);
        }
        if(circus){
          for(let j=0;j<5;j++)brick(o,j%2?cream:c,x+d*(3.04-j*.5),1.45,z+1.77,.53,2.94,.16);
        }
        cord(o,[x+d*w,wall+.07,z+1.6],[x+d*(w+.67),.1,z+2.3],.036,wheat);
      }
      // Close the back with a stepped gable, leave the canvas entrance open.
      for(let j=0;j<11;j++)brick(o,circus?red:bark,x,wall+(j+.5)*(peak-wall)/11,
        -1.61+z,w*2*(11-j)/11,(peak-wall)/11+.017,.13);
      if(circus)brick(o,bark,x,wall/2,z-1.61,w*2,wall,.14);
      pennant(o,x,peak+.92,z,c);
      if(!circus)for(let j=-3;j<=3;j++)brick(o,j%2?c:cream,x+j*.44,.038,z+.84,.43,.085,2.34);
    }
    function tree(o,x,z,s=1,bare=false){
      if(!bare){
        const i=o.userData.region,model=i===5||i===6?'TreeFir':i===7?'Tree0Root':'Tree1Root';
        const tree=prop(o,model,x,-.16,z,s*1.19);kit.canopy(tree,i);
        return;
      }
      const a=node(o,x,0,z);a.scale.setScalar(s);
      mesh(a,taper,bark,0,1.71,0,.55,3.82,.55);
      for(let j=0;j<7;j++){
        const u=1.16*sin(j*2.4),v=1.26*cos(j*2.4),h=3.22+j*.34;
        cord(a,[0,0,0],[u,.05,v],.21,bark);cord(a,[0,1.66,0],[u,h,v],.19,bark);
      }
    }
    function garden(o,u,v,c,n){
      for(let j=0;j<n;j++){
        const x=u+.41*sin(j*1.66)*Math.sqrt(j),z=v+.33*cos(j*1.66)*Math.sqrt(j);
        for(let k=-1;k<=1;k++)dot(o,leaf,x+.092*k,.153,z,.084,.27,.086).rotation.z=-k*.59;
        for(let k=0;k<5;k++)dot(o,c,x+.113*sin(k*1.257),.47,z+.11*cos(k*1.257),.091,.065,.084);
        dot(o,gold,x,.495,z,.079);
      }
    }
    function setting(o,p){
      const k=p.key,c=dye[p.i];
      if(p.buildings.length){
        const x=p.buildings[0].x-p.x;
        garden(o,x+(x<0?-2.55:2.55),-1.65,p.i===6?white:cream,6);
        for(let i=0;i<4;i++)box(o,i%2?0xc7af87:0x9f8d7e,x+.09*sin(i),.003,-2.34+i*.49,1.28,.087,.45).rotation.y=.08*cos(i*2);
      }
      if(p.wet){
        for(const d of [-1,1])for(let j=0;j<8;j++){
          const x=d*(6.77+.96*sin(j*2.4+p.j)),z=5.22+1.16*cos(j*1.4+p.j);
          const y=-.51;
          for(let l=-1;l<=1;l++)cord(o,[x,y-1.45,z],[x+.23*l,y+1.13+.36*sin(j+l),z+.18*l],.044,leaf);
          dot(o,0x954628,x,y+1.24+.36*sin(j),z,.073,.29,.073);
          const a=x+.42*d,b=z+1.38,ground=T.land(p.x+a,p.z+b)-p.base;
          if(ground>-.88){
            const r=.34+.19*sin(4*j);
            mesh(o,stone,slate,a,ground-.09,b,r+.08,r,r*.89);
            dot(o,leaf,a,ground+r*.62-.09,b,r*.83,.117,r*.76);
          }
        }
      }
      switch(k){
        case 'bear':
          rail(o,1.2,-5.52,8,-5.45);
          for(let j=0;j<3;j++){
            const x=2.41+j*1.63;
            for(let i=0;i<4;i++)box(o,i%2?wheat:wood,x,.2+.348*i,-2.97,1.23,.339,1.08);
            box(o,j===1?jade:red,x,1.49,-2.97,1.44,.186,1.29);
            box(o,bark,x,.64,-2.42,.44,.113,.056);
            box(o,wheat,x,.55,-2.31,.69,.045,.32);
          }
          garden(o,7,-1,gold,10);garden(o,-5,3.86,cream,9);break;
        case 'market':case 'race':
          stall(o,5,-4.5,k==='race'?blue:jade);
          if(k==='race'){
            for(const d of [-1,1]){
              for(const a of [-1,1])pennant(o,6*d,3.35,1.7+a*2.13,d===1?red:jade);
              cord(o,[6*d,2.84,-.42],[6*d,2.84,3.81],.047,cream);
              for(let n=0;n<9;n++)brick(o,n%2?cream:red,6*d,2.74,-.18+n*.47,.072,.28,.47);
            }
          }else{
            cord(o,[-5,3.34,-3.4],[5,3.62,-3.4],.031,bark);
            for(let n=0;n<12;n++)dot(o,n%2?gold:red,-4.4+n*.8,3.13,-3.4,.18,.263,.17);
            tub(o,-1,.32);
          }break;
        case 'picnic':case 'glow':
          tree(o,-4,-3,k==='glow'?1.55:1);
          if(k==='picnic'){
            for(let x=0;x<7;x++)for(let z=0;z<5;z++)brick(o,(x+z)%2?red:cream,x*.53-1,.021,z*.53-1,.535,.047,.54);
            tub(o,.47,-.13,.34);tree(o,-7,3,.81);
          }else{garden(o,-6,1,0xb29cd9,16);garden(o,2,-4,pink,10);}
          break;
        case 'bridge':
          for(const x of [-2.23,-.37])for(const z of [1.94,4.06,6.36,8.38]){
            pole(o,bark,x,-.51,z,.125,3.08);pole(o,wheat,x,.86,z,.144,.168);
          }
          for(let i=0;i<3;i++)log(o,4,.21+.41*i,-2.04,3.13);
          break;
        case 'linen':
          for(const x of [-7.2,.69])pole(o,bark,x,1.56,-2.67,.088,3.25);
          cord(o,[-7.2,2.99,-2.67],[.69,2.99,-2.67],.043,cream);
          for(let i=0;i<4;i++)box(o,[blue,cream,pink,jade][i],-6.41+1.42*i,2.19,-2.64,1.26,1.67,.068);
          tub(o,-4,.52);tub(o,5,.12);break;
        case 'thief':
          rail(o,-2,-5,7,-5,4);rail(o,7,-5,8,-1,2);
          for(let i=0;i<7;i++)dot(o,i%2?wheat:cream,-1+i*.69,.43,-2.56+.21*sin(i),.399,.54,.383);
          break;
        case 'fish':
          for(let i=0;i<10;i++){
            const a=i*.58;pole(o,bark,4.5+.58*sin(a),-.65,2.72+i*.47,.064,2.32);
          }
          tub(o,-1.54,-.61);tub(o,-2.57,-.5);
          for(let d of [-1,1])cord(o,[3,.06,-4],[3+d*2.4,2.47,-4],.075,wood);
          for(let j=0;j<7;j++)cord(o,[.63+j*.36,2.42-j*.35,-4],[5.37-j*.36,2.42-j*.35,-4],.032,wheat);
          break;
        case 'flood':
          for(let i=0;i<5;i++)for(let j=0;j<6-i;j++)box(o,i%2?slate:0xb59a79,-7+i*1.02,.26+j*.48,-4,1,.48,.68);
          wheel(o,-4,1.06,-3.4,1.18).rotation.x=.58;
          for(let j=0;j<3;j++){
            const x=-7.37+j*1.94;
            box(o,bark,x,1.84-j*.38,-4.66,.27,3.71-j*.76,.29);
            box(o,wood,x,2.94-j*.65,-4.66,.42,.14,.49);
            cord(o,[x,1.82-j*.36,-4.64],[x+.9,2.95-j*.33,-4.64],.123,wood);
          }
          box(o,bark,-5.19,2.95,-4.66,5.36,.22,.23).rotation.z=-.35;
          for(let j=0;j<8;j++){
            const x=-7.53+.32*j;
            box(o,j%2?jade:0x3c8180,x,3.98-.11*j,-4.35,.346,.21,2.01+.21*sin(j)).rotation.x=.3;
          }
          for(let j=0;j<9;j++)log(o,4+.41*sin(j*3.14),.19,j*.31-5.61,1.6+.35*sin(j),.16);
          for(let j=0;j<6;j++)dot(o,leaf,-6.83+.24*j,2.91-.49*j,-3.59,.19,.31,.11);
          garden(o,-6.72,-1.74,cream,5);
          for(const x of [-3,-1])pole(o,wood,x,.036,2.14,.12,2.1);
          rail(o,1.4,-2.23,6.8,-3.11);break;
        case 'lamb':case 'flock':
          if(k==='lamb'){rail(o,-8,2.47,-2.1,2.46);rail(o,-7.93,-.33,-7.96,2.47,2);}
          else rail(o,-7,5.1,1,5.48,4);
          if(k==='flock'){rail(o,-8,-4.06,-1,-4.09);rail(o,3.5,-4.87,8,-4.88);pennant(o,-7.4,3.87,-4,red);}
          for(let j=0;j<3;j++){
            const x=5.14+j*.8;
            pole(o,wheat,x,.72,-3,.728,1.71).rotation.x=PI/2;
            mesh(o,ring,wood,x,.72,-2.13,.54,.54,.54);
          }break;
        case 'rock':case 'snow':
          for(let j=0;j<12;j++){
            const x=4+3.12*cos(j*1.87),y=1.44+.52*sin(j*1.87);
            if(k==='rock'&&abs(x-4)<2.65)continue;
            mesh(o,stone,k==='rock'?0x825344:0x8facc2,x,y,-5.63,1.72,2.58+sin(j),1.55);
            if(k==='snow')ball(o,white,x,y+2.1+.8*sin(j),-5.63,1.72,.94,1.44);
          }
          for(const d of [-1,1])box(o,bark,4+1.52*d,1.64,-3.38,.34,3.38,.34);
          box(o,k==='snow'?red:wood,4,3.29,-3.38,4.09,.41,.59);
          if(k==='rock'){
            box(o,iron,4,1.67,-7.15,3.61,3.52,.31);
            for(const x of [2.5,5.5])box(o,bark,x,1.56,-5.34,.32,3.28,3.83);
            for(let j=0;j<8;j++){
              const z=-6.71+j*.47;
              box(o,wood,4,.032,z,2.03,.106,.17);
              box(o,bark,4,3.28,z,3.53,.26,.51);
            }
            for(const x of [3.36,4.64])box(o,iron,x,.123,-5,.07,.093,3.87);
            for(const d of [-1,1])cord(o,[4+1.49*d,2.06,-3.14],[4+d*.63,3.15,-3.14],.118,wheat);
            for(let j=0;j<6;j++)mesh(o,stone,0x896452,2.24+j*.71,3.74,-5.13,.94,.94+.23*sin(j),2.14);
            cord(o,[4,3.21,-5.79],[4,1.37,-5.79],.051,iron);
          }else box(o,iron,4,1.52,-3.65,2.86,3.22,.21);
          if(k==='snow'){box(o,jade,4,3.62,-3.49,4.56,.26,1.18);box(o,white,4,3.79,-3.49,4.65,.19,1.27);tree(o,-5,-4);}
          break;
        case 'mill':
          mesh(o,taper,0xaf8b6d,-4,2.5,-4,2.24,5,2.24);
          mesh(o,cone,jade,-4,5.45,-4,2.07,1.43,2.07);
          for(let n=0;n<4;n++)pole(o,n%2?bark:wood,-4,.24+n*1.56,-4,2.29-.245*n,.157);
          for(let j=0;j<14;j++){
            const a=PI*j/7;
            cord(o,[-4+1.94*sin(a),4.81,-4+1.94*cos(a)],[-4,6.2,-4],.065,0x498a7c);
            const w=node(o,-4,0,-4);w.rotation.y=a;
            if(j%2===0&&j){
              box(w,bark,0,2.82,1.81,.61,1.03,.2);
              box(w,0xffce6b,0,2.82,1.94,.48,.83,.08);
              box(w,wood,0,2.82,2.01,.068,.86,.063);
            }
            box(w,slate,0,.14,2.14,.94,.44,.32);
          }
          box(o,bark,-4,1.01,-1.89,1.19,2.06,.29);
          for(let j=-2;j<=2;j++)box(o,wood,-4+j*.2,.94,-1.71,.18,1.83,.11);
          garden(o,-6.74,-2.37,cream,9);
          for(let i=0;i<9;i++)box(o,i%2?slate:0xbda184,1+i*.68,.25+.105*(i%4),-3.04,.67,.54+.21*(i%4),.71);
          wheel(o,4,.87,-2.43,1.16).rotation.x=-.81;break;
        case 'wood':
          for(let n=0;n<4;n++)for(let j=0;j<4-n;j++)log(o,4,.24+n*.42,-3.61+j*.51+n*.24,3.54+.29*cos(n+j));
          for(let j=0;j<6;j++){
            const x=-7+j*2.5,z=4.21+1.13*sin(5*j);
            pole(o,bark,x,.28,z,.44,.59);pole(o,wheat,x,.57,z,.392,.038);
            pole(o,wood,x,.594,z,.217,.019);
          }
          log(o,-1,.31,-1.42,1.37,.32);break;
        case 'fire':
          tree(o,4,-3,1.18,true);tree(o,7,-5,.9);
          for(let j=0;j<4;j++){
            const a=1.57*j;
            mesh(o,stone,0x523c32,4+.75*sin(a),-.082,-3+.71*cos(a),.91,.171,.84);
          }
          rail(o,-2.1,-4.29,1,-4.47,2);log(o,-.49,.22,-3.8,2.45);
          break;
        case 'fox':
          rail(o,-8,-4,-1,-4);garden(o,-6,2.91,cream,9);
          for(let j=0;j<7;j++){
            const x=-5.93+cos(PI*j/6);
            mesh(o,stone,slate,x,.16+.84*sin(PI*j/6),3.68,.38,.36,.61);
            dot(o,leaf,x,.34+.96*sin(PI*j/6),3.64,.36,.21,.53);
          }
          dot(o,bark,-5.93,.03,3.71,.82,.77,.3);break;
        case 'lost':pennant(o,6,3.12,1,red);box(o,wood,6,2.16,1,1.68,.42,.19);break;
        case 'circus':
          tent(o,0,-5,red,true);
          for(const d of [-1,1]){
            const x=d*5.6;
            pennant(o,x,3.53,-.89,gold);
            cord(o,[0,5.61,-5],[x,3.27,-.89],.036,wheat);
            for(let j=1;j<8;j++)dot(o,j%2?red:cream,j*x/8,5.46-.293*j,-5+.515*j,.133,.29,.15);
            for(let n=0;n<2;n++){
              pole(o,n?red:cream,x+.55*d,.26+n*.45,-1.32,.61,.47);
              pole(o,gold,x+.55*d,.459+n*.45,-1.32,.63,.077);
            }
          }
          break;
        case 'cranes':case 'cart':case 'camp':
          tent(o,-5,-4,c,false);
          if(k==='camp'){
            for(let j=0;j<10;j++)mesh(o,stone,slate,1+.9*sin(j*.628),.16,.9*cos(j*.628),.36,.211,.313);
            for(let j=0;j<3;j++)log(o,1,.13,.3*(j-1),1.1,.11);
            log(o,3.64,.28,-2.13,2.57,.28);
          }
          if(k==='cart')for(let j=0;j<3;j++)dot(o,0x79412f,-.56+.51*j,.008,j%2?-.8:.75,1.78,.041,.53);
          break;
        case 'herbs':
          for(let j=0;j<3;j++){
            box(o,bark,3+j*1.44,.068,-4,1.28,.21,4.69);
            for(let i=0;i<8;i++)garden(o,3+j*1.44,-5.84+.52*i,[gold,pink,cream][j],2);
          }break;
      }
    }
    // Distant batches share the same anchors and clock as the close rig.
    function signal(p){
      const m=node(scene,p.x,p.base,p.z),o=node(m),smoke=node(m),event=node(m);
      const c=dye[p.i],k=p.key;
      for(const b of p.buildings){
        const x=b.x-p.x,h=b.model==='WatchDial'?6:b.model==='Stall'?1.18:2.76;
        brick(o,wood,x,h*.5-1,-4.4,4.54,h+2,3.91);
        for(const d of [-1,1])brick(o,c,x+1.35*d,h+.61,-4.4,3.04,.34,4.7).rotation.z=-d*.45;
      }
      if(k==='mill')mesh(o,taper,bark,-4,2,-4,2.1,6,2.1);
      if(k==='glow'||k==='picnic'){pole(o,bark,-4,2.6,-3,.62,7);dot(o,leaf,-4,5,-3,3.78,3.74,3.78);}
      if(['cranes','cart','camp','circus'].includes(k))mesh(o,cone,c,k==='circus'?0:-5,1.1,-4,3.87,6.2,3.78);
      if(k==='rock'||k==='snow')for(let j=0;j<4;j++)
        mesh(o,stone,k==='snow'?white:0x99674b,1.56*j+1.48,1.61,-5,1.74,3.29+.4*cos(j),2.31);
      if(k==='market'||k==='race'){
        brick(o,wood,5,.11,-4.5,4,1.94,3.41);
        brick(o,c,5,2.75,-4.5,4.57,.59,3.41);
      }
      if(k==='flock'||k==='flood'){
        for(let j=0;j<5;j++)brick(o,bark,j*2.37-4,0,-3,.33,3.22,.29);
        brick(o,wood,0,1,-3,12,.27,.29);
      }
      if(k==='bridge'&&E.helped.has(k))brick(o,wood,-1.3,0,5.27,2.11,.29,7.61);
      bake(o,false);
      const birds=k==='cranes'||k==='fish',herd=k==='flock'||k==='lamb';
      if(birds){
        for(let j=-4;j<=4;j++)for(const d of [-1,1])
          brick(event,cream,2.25*j+.45*d,.22*sin(j*2),1.64*abs(j),1.17,.16,.44).rotation.z=.32*d;
      }else if(['fire','rock','snow','camp','mill'].includes(k)){
        for(let j=0;j<6;j++)dot(smoke,k==='fire'?0x544c4e:k==='rock'?0xceac82:0xe9eff5,0,0,0,.84+j*.14);
      }else if(k==='glow'){
        for(let j=0;j<25;j++)dot(event,0xffec79,4*sin(j*1.91),3*sin(j*2.49),4*cos(j*1.91),.24);
      }else if(herd||k==='fox'||k==='bear'){
        for(let j=0;j<(herd?5:1);j++){
          const x=(j-2)*.97,z=.88*(j%2?1:-1);
          dot(event,herd?cream:k==='fox'?red:bark,x,.78,z,.77,.61,.55);
          dot(event,bark,x+.71,1.06,z,.42,.41,.38);
          for(const d of [-1,1])brick(event,bark,x+d*.43,.33,z,.17,.61,.18);
        }
      }else if(k==='cart'){
        brick(event,wood,0,1,0,3.55,1.17,1.72);
        brick(event,red,0,2.24,0,3.68,.49,2.39);
        for(const d of [-1,1])for(const f of [-1,1])dot(event,bark,d,.62,f,.62,.62,.14);
      }else if(k==='flood'){
        dot(event,wood,0,0,0,2,.45,.72);
      }else{
        // The travelling party and village workers are visible moving
        // between buildings in the distance, even before their rigs load.
        dot(event,c,0,.94,0,.46,.69,.41);dot(event,wheat,0,1.86,0,.51);
        pole(event,bark,0,2.22,0,.61,.17);
      }
      bake(event,false);
      m.traverse(a=>{a.layers.set(2);a.castShadow=a.receiveShadow=false;});
      return {m,draw(q,d,near){
        const t=q.time;
        m.visible=true;o.visible=!near;event.visible=!near&&q.live;
        smoke.visible=q.live&&(k!=='rock'&&k!=='snow'||q.age<7)&& (k!=='fire'||d>3);
        if(smoke.visible)smoke.children.forEach((s,j)=>{
          const h=(j*1.87+t*1.98)%11;
          s.position.set((k==='fire'||k==='rock'||k==='snow'?4:k==='camp'?1:-4)+h*.37,2+h,k==='camp'?0:-3+.69*sin(h*.72));
          s.scale.setScalar((.28+h*.097)*(1-smooth(7,11,h))*(k==='fire'?smooth(0,.78,q.age):1));
        });
        if(event.visible){
          if(birds){
            const fly=1-smooth(1,9,q.age)+smooth(.79,1,q.progress);
            event.position.set(3*sin(t*.76)*fly,-.39+6.35*fly,4.27+fly*7*cos(t*.76));
            event.scale.set(.68,1,.3+fly*.43);
          }
          else if(k==='glow')event.position.set(-4,5.14+.8*sin(t),-3);
          else{
            const [x,z]=(herd||['cart','flood','bear','fox'].includes(k))?E.positions(q):E.resident(q);
            event.position.set(x,k==='flood'?-.46:0,z);
          }
        }
      }};
    }
    // The root carries the physical position. Opposing diagonals support a
    // trot. A rabbit gathers both hind legs and springs with a short hang.
    function mammal(parent,type,size){
      const m=node(parent),o=node(m),head=node(o,0,.83,.57),tail=node(o,0,.65,-.49),feet=[];
      m.name='yard-'+type;head.name='look';tail.name='tail';
      m.scale.setScalar(size);
      const bear=type==='bear',wool=type==='sheep',hare=type==='rabbit',fox=type==='fox',squirrel=type==='squirrel';
      const coat=bear?0x7e4a2e:wool?cream:hare?0xc7ada0:fox?0xe07832:squirrel?0xb35124:0x413132;
      const paw=wool?bark:bear?0x563224:hare?cream:iron;
      ball(o,coat,0,.68,0,.46,.44,.69);ball(o,bear?wood:cream,0,.587,.347,.343,.32,.275);
      if(wool)for(let j=0;j<11;j++)dot(o,white,.31*sin(j*2.44),.72+.236*cos(j*2.44),.46*sin(j*4.71),.264);
      ball(head,wool?bark:coat,0,0,0,.4,.355,.37);
      ball(head,wool?wood:cream,0,-.099,.253,.271,.175,.204);
      dot(head,iron,0,-.033,.437,.084,.067,.066);
      for(const d of [-1,1]){
        ball(head,iron,d*.191,.035,.316,.054);dot(head,white,d*.185,.05,.362,.016);
        if(fox||type==='dog'){
          mesh(head,cone,coat,d*.223,.341,-.09,.171,.405,.161).rotation.z=-d*.25;
          dot(head,cream,d*.225,.309,.037,.065,.106,.031);
        }else{
          const ear=node(head,d*.233,.21,-.071);ear.rotation.z=-d*(wool?1.89:hare?.22:.75);
          ball(ear,coat,0,.164,0,.143,hare?.39:.163,.103);
          dot(ear,pink,0,.17,.091,.081,hare?.291:.094,.025);
        }
        for(const s of [-1,1]){
          const foot=node(o,d*.263,.547,s*.354);
          ball(foot,paw,0,-.208,0,.133,.258,.142);dot(foot,paw,0,-.443,.041,.153,.106,.177);
          foot.name='paw'+feet.length;bake(foot,false);feet.push({foot,d,s});
        }
      }
      if(fox||type==='dog'){
        ball(tail,coat,0,.077,-.416,.21,.18,.49);
        dot(tail,cream,0,.111,-.781,.15,.139,.24);
      }else if(squirrel){
        ball(tail,coat,0,.464,-.274,.24,.69,.23).rotation.x=.24;
        ball(tail,coat,0,1,-.443,.276,.32,.351);
        dot(tail,wheat,0,.91,-.697,.206,.187,.145);
      }else dot(tail,cream,0,.035,-.155,.143);
      bake(tail,false);bake(head,false);bake(o,false);
      let lastX,lastZ,lastT,yaw=0,phase=0;
      return (q,x,z,heading=0,running=0)=>{
        const dt=q.time-lastT,dx=x-lastX,dz=z-lastZ,d=hypot(dx,dz);
        if(dt===0&&d===0)return;
        const fresh=!(dt>0&&dt<.4)||d>2.1;
        if(!fresh&&d>.001)heading=Math.atan2(dx,dz);
        const gait=max(running,fresh?0:min(1,d/dt/(1.56*size)));
        if(fresh)yaw=heading;
        else{yaw=T.turn(yaw,heading,min(1,dt*12));phase+=d/(size*.312);}
        lastT=q.time;lastX=x;lastZ=z;
        m.position.set(x,0,z);m.rotation.y=yaw;
        const hop=max(0,sin(phase));
        o.position.y=(hare?hop*.34:abs(sin(phase))*.058)*gait;
        head.rotation.x=.11*sin(phase)*gait+.12+.15*sin(q.time*2.1)*(1-gait);
        head.rotation.y=.22*sin(q.time*1.59);tail.rotation.y=.56*sin(q.time*4+phase*.44);
        for(const {foot,d,s} of feet){
          const u=hare?s:d*s;
          foot.rotation.x=u*.61*sin(phase)*gait;
          // Cancel the trunk bob and the projected toe radius on the
          // stance diagonal. Only the opposing paws are lifted.
          const c=cos(foot.rotation.x),h=sin(foot.rotation.x);
          const contact=.443*c+.041*h+hypot(.106*c,.177*h);
          foot.position.y=contact-(hare?0:o.position.y)+.103*max(0,-u*cos(phase))*gait;
        }
      };
    }
    function keeper(parent,key,size=1){
      const m=prop(parent,key,0,0,0,key==='Kid'?.79:size),bone=id=>m.getObjectByName(key+id);
      const legs=['L','R'].map(s=>bone('Leg'+s)),arms=['L','R'].map(s=>bone('Arm'+s));
      const face=bone('Head'),chest=bone('Chest');bone('Gasp').visible=false;
      let prev=0,u,v,phase=0,yaw=0;
      return (q,x,z,look,gesture=false)=>{
        const t=q.time,dt=t-prev,dx=x-u,dz=z-v,d=hypot(dx,dz),walk=dt>0&&dt<.5&&d<2?min(1,d/dt):0;
        if(dt===0&&d===0)return;
        const heading=walk>.19?Math.atan2(dx,dz):look;
        if(dt>0&&dt<.5)yaw=T.turn(yaw,heading,min(1,dt*9));else yaw=heading;
        if(walk)phase+=d*3.42;
        u=x;v=z;prev=t;
        const step=sin(phase)*walk;
        m.position.set(x,game.map.footing(q.p.x+x,q.p.z+z)-q.p.base+.055*abs(step),z);m.rotation.y=yaw;
        chest.rotation.x=.09+.051*sin(t*3.16);face.rotation.y=.21*sin(t*1.9);
        for(let j=0;j<2;j++){
          legs[j].rotation.x=(j?1:-1)*step*.56;
          arms[j].rotation.x=gesture?-2.14+.44*sin(t*7+j):-.24+(j?-1:1)*step*.49;
          arms[j].rotation.z=(j?1:-1)*(gesture?.5:.12);
        }
      };
    }
    function ensemble(m,p){
      const k=p.key,h=keeper(m,p.host),extra=[];
      const effects=node(m),fixed=node(m),cloud=[],small=node(m),cargo=node(m);
      let lights,bolt;
      const moving=[],fliers=[],wheels=[];
      function bird(id){
        const a=T.liveAnimal(id);m.add(a);fliers.push(a);return a;
      }
      function beast(id,size=1){const a=node(m);moving.push({a,run:mammal(a,id,size)});}
      function person(id){extra.push(keeper(m,id));}
      function spots(n,color,size){
        for(let j=0;j<n;j++)cloud.push(dot(effects,Array.isArray(color)?color[j%color.length]:color,0,0,0,size));
      }
      const lamp=()=>{box(small,iron,0,0,0,.45,.8,.45);box(small,gold,0,0,.212,.34,.59,.16);hoop(small,wheat,.44,.21);};
      switch(k){
        case 'bear':
          beast('bear',1.58);spots(13,gold,.097);
          for(const s of cloud)s.scale.z=.167;
          tub(small,0,0,.31);break;
        case 'market':case 'picnic':
          person(k==='market'?'Post':'Gran');
          if(k==='picnic')for(let j=0;j<4;j++)bird('finch');
          spots(7,k==='market'?gold:cream,k==='market'?.201:.098);break;
        case 'bridge':
          for(let i=0;i<18;i++)box(small,i%2?wheat:wood,-1.3,.014,1.64+i*.431,2.02,.159,.421);
          for(let i=0;i<3;i++)box(cargo,wood,0,i*.147,0,2.79,.146,.47);
          break;
        case 'linen':
          for(let i=-3;i<=3;i++)brick(small,i%2?cream:red,.192*i,.054*sin(i*1.33),0,.207,.063,1.41);
          break;
        case 'thief':
          person('Kid');dot(small,wheat,0,0,0,.34,.423,.312);pole(small,bark,0,.33,0,.193,.081);
          for(let j=0;j<4;j++)brick(cargo,wood,j*.58,.22,0,.55,.61,.72);
          break;
        case 'fish':case 'cranes':
          for(let j=0;j<(k==='fish'?3:mobile?6:9);j++)bird(k==='fish'?'egret':'crane');
          if(k==='fish')for(let j=0;j<6;j++){
            const a=prop(m,'Trout',0,0,0,.87);cloud.push(a);
          }break;
        case 'flood':
          ball(small,wood,0,0,0,1.96,.33,.69);
          ball(small,bark,0,.14,0,1.72,.247,.51);
          for(let j=-1;j<=1;j++)box(small,wheat,1.11*j,.335,0,.27,.068,1.01);
          cord(small,[-1.24,.41,-.59],[1.56,.53,.77],.045,cream);break;
        case 'lamb':beast('sheep');beast('sheep',.676);break;
        case 'flock':for(let j=0;j<6;j++)beast(j===5?'dog':'sheep',j%2?.76:.92);break;
        case 'race':person('Post');break;
        case 'cart':
          box(small,wood,0,.688,0,3.53,.318,1.65);
          for(const d of [-1,1]){
            for(let j=0;j<3;j++)box(small,j%2?wood:wheat,0,.95+j*.224,.79*d,3.48,.217,.125);
            for(const x of [-1.08,1.08]){
              const w=wheel(small,x,.61,d*.988,.605);bake(w);wheels.push(w);
            }
            pole(small,bark,d*1.58,1.56,0,.096,2.28);
          }
          for(let j=-5;j<=5;j++)for(const d of [-1,1])
            brick(small,j%2?cream:red,.343*j,2.41,.59*d,.346,.11,1.39).rotation.x=.47*d;
          for(let j=-1;j<=1;j++)dot(small,j%2?leaf:gold,j,1.41,0,.559,.511,.57);
          brick(cargo,wheat,0,.123,0,.51,.244,.343);break;
        case 'rock':case 'snow':
          for(let j=0;j<13;j++){
            const a=mesh(effects,stone,k==='rock'?j%2?0x9c6950:0x8e7165:white,0,0,0,.72,.89,.718);
            cloud.push(a);
          }
          if(k==='snow'){
            pole(small,gold,0,0,0,.393,.64);pole(small,wood,0,-.33,0,.466,.091);ball(small,bark,0,-.42,0,.118);
            cord(fixed,[4,3.22,-3],[4,2.17,-3],.04,wheat);
          }else lamp();
          break;
        case 'mill':
          for(let j=0;j<4;j++){
            const blade=node(small);blade.rotation.z=j*PI/2;
            brick(blade,bark,0,1.92,0,.163,3.88,.184);
            if(j===2)continue;
            for(let n=0;n<9;n++)brick(blade,n%4?cream:jade,.44,1.07+n*.338,0,.87,.297,.107);
          }
          ball(small,wheat,0,0,.134,.37,.37,.184);spots(7,cream,.44);break;
        case 'wood':
          beast('squirrel',.68);
          box(small,red,0,0,0,.47,.201,.39);
          for(let i=0;i<4;i++)dot(small,red,.236,.019,.107*(i-1.5),.141,.087,.054);
          log(cargo,0,.21,0,3.28);break;
        case 'fire':case 'camp':
          spots(11,[0xfe6227,0xf99121,0xffda38],.29);
          for(const a of cloud){a.material=a.material.clone();a.material.emissive.copy(a.material.color);a.userData.localLight=true;}
          if(k==='fire'){
            tub(small,0,0,.411);bolt=node(m,4,3.22,-3);
            let x=0;
            for(let j=0;j<8;j++){
              const u=1.21*sin((j+1)*3.17+.72);
              cord(bolt,[x,2*j,0],[u,2*j+2,0],.084,white);x=u;
            }
            bake(bolt,false);
          }
          else person('Ranger');
          break;
        case 'fox':beast('fox',.874);beast('rabbit',.669);break;
        case 'lost':lamp();break;
        case 'glow':
          spots(mobile?25:47,0xfff585,.076);

          break;
        case 'circus':
          person('Baker');ball(small,red,0,0,0,.407);
          pole(small,cream,0,0,0,.412,.131);
          spots(9,[red,jade,gold],.127);break;
        case 'herbs':spots(19,cream,.084);bird('sunbird');break;
      }
      // A whole swarm uses one instanced draw, including on phones.
      if(['glow','bear','herbs','market','circus','picnic'].includes(k)){
        const glow=k==='glow',mat=glow?new G.MeshBasicMaterial():new G.MeshLambertMaterial();
        lights=new G.InstancedMesh(bud,mat,cloud.length);
        lights.userData.localLight=true;lights.frustumCulled=false;
        lights.instanceMatrix.setUsage(G.DynamicDrawUsage);
        cloud.forEach((b,j)=>{lights.setColorAt(j,b.material.color);b.removeFromParent();});
        effects.add(lights);
      }
      bake(fixed);bake(small);bake(cargo);
      function held(q,x,z,dy){
        const g=game.goose;
        return q.active?[g.x-p.x+.83*sin(g.yaw),dy,g.z-p.z+.83*cos(g.yaw)]:[x,.047,z];
      }
      function animal(j,q,x,z,yaw,run=0,show=true){
        const a=moving[j];a.a.visible=show;
        if(show)a.run(q,x,z,yaw,run);
      }
      return q=>{
        const {time:t,age:a,progress:f,live,elapsed:r,result,active}=q;
        const [x,z]=E.positions(q),[u,v]=E.resident(q),ok=result===1,prank=result===-1;
        const to=smooth(0,3,r);
        const looking=prank&&r<6||ok&&r<3;
        const face=looking?Math.atan2(game.goose.x-p.x-u,game.goose.z-p.z-v):Math.atan2(x-u,z-v);
        h(q,u,v,face,looking||live&&(k==='lost'||k==='thief'||k==='lamb'));
        switch(k){
          case 'bear':
            animal(0,q,x,z,PI,0,live||r<3);
            small.position.set(3.35,.009,-.56);
            cloud.forEach((b,i)=>b.position.set(x+.91*sin(t*5.4+i*3.89),1.9+.62*cos(t*4+i*2),z+sin(t*4.37+i)));
            effects.visible=live||r<3;break;
          case 'market':case 'picnic':
            extra[0](q,k==='market'?5:2.73,-.86,-.91,prank);
            cloud.forEach((b,i)=>{
              const scatter=prank?to*3.8:1;
              b.position.set((k==='market'?x:1.63)+.84*sin(i*2.38)*scatter,k==='market'?.18:.11,z+.45*cos(i*1.98)*scatter);
            });
            effects.visible=live||prank;
            fliers.forEach((m,i)=>{
              const air=live?1-smooth(1,8,a):to;
              m.position.set(2.61+sin(i*2)+air*5,air*(6+sin(i)),1.42+cos(i*2)+air*4);
              T.animalPose(m,t+.24*i,air,.57*max(0,sin(t*4+i)));
            });break;
          case 'bridge':
            small.visible=ok;cargo.visible=!ok;cargo.position.set(...held(q,4,-1,1.15));break;
          case 'linen':
            small.position.set(live?x:-.72,live?-.433+.05*sin(t*3):2.18,live?z:-2.64);
            small.rotation.x=live?.108*sin(2*t):PI/2;break;
          case 'thief':
            extra[0](q,x,z,PI,ok);small.visible=live&&f>.49||ok;
            small.position.set(ok?-3.28:x,ok?.41:.831,ok?-1.71:z+.33);
            cargo.visible=live&&f<=.49||ok;cargo.position.set(-2.4,.051,-2.08);break;
          case 'fish':case 'cranes':{
            const birds=k==='cranes';
            const fly=live?1-smooth(1,9,a)+smooth(.79,1,f):ok&&birds?sin(PI*to):to;
            fliers.forEach((b,j)=>{
              const n=j-(fliers.length-1)/2,span=birds?1.42:2.69;
              b.visible=live||r<3||ok&&birds;
              b.position.set(n*span+fly*3*sin(t*.76),-.39+fly*(6+.17*j),4.27+.46*abs(n)+fly*(7*cos(t*.76)+abs(n)));
              b.rotation.y=fly>.12?PI/2+t*.76:PI+.33*sin(j+t);
              T.animalPose(b,t+j*.29,fly,max(0,sin(t*2.47+j))*(1-fly),0,.37*fly);
            });
            cloud.forEach((b,i)=>{
              const phase=(t*.234+i*.179)%1;
              b.visible=live;
              b.position.set(phase*12-6,-.561+max(0,sin(phase*PI*6))*.665,5.26+.49*sin(i*4.77+t*2.63));
              b.rotation.set(0,PI/2,cos(phase*PI*6)*.58);
            });break;
          }
          case 'flood':
            small.position.set(x,E.level()-p.base+.052+.046*sin(t*2.8),z);
            small.rotation.set(.056*sin(t*1.12),.12*sin(t*.88),.042*sin(t*2));
            break;
          case 'lamb':animal(0,q,-4.7,1.26,1.14);animal(1,q,x,z,-PI/2);break;
          case 'flock':
            for(let j=0;j<5;j++){
              const row=j%2?1:-1,spread=prank?to*1.77:0;
              animal(j,q,x+(j-2)*.97,z+row*(.86+spread)+.22*sin(j*.91+t*1.68),PI/2);
            }
            animal(5,q,max(-9.42,x-3.55),z+.95*sin(t*2.56),PI/2);break;
          case 'race':extra[0](q,active?-6+12*clamp((t-active.start)/5.06,0,1):-5.91,3.34,PI/2,ok);break;
          case 'cart':
            small.position.set(x,live?-.166:0,z);small.rotation.z=live?-.123+.027*sin(t*4):0;
            for(const w of wheels)w.rotation.z=-x/.605;
            cargo.visible=live;cargo.position.set(x+1.56,.009,.94);break;
          case 'rock':case 'snow':
            small.position.set(4,k==='snow'?1.86:1,k==='snow'?-2.974:-5.79);
            small.rotation.z=ok?.44*sin(7*t)*max(0,1-r/6):0;
            small.visible=k==='snow'||!ok;
            cloud.forEach((m,i)=>{
              const slide=q.saved?1:smooth(0,3.67,a-i*.12),d=i%2?-1:1;
              m.position.set(4+ (i%4-1.5)*.47*(1-slide)+d*slide*(2+.33*(i%5)),(1-slide)*(1.04+.235*i)+.38+.35*abs(sin(slide*10)), -2.67+slide*(1.1+i*.153));
              m.rotation.x=slide*5.1;
            });break;
          case 'mill':
            small.position.set(-4,3.92,-1.75);
            small.rotation.z=ok?.26+.81*t:live?.21+.07*sin(3*t):.17;
            effects.visible=ok;cloud.forEach((m,i)=>m.position.set(-1.1+.62*i,.27,-1.83+.28*sin(i*2)));
            break;
          case 'wood':
            animal(0,q,4-6*to,.13+to*1.4,-PI/2,0,live||r<3);
            small.position.set(prank?game.goose.x-p.x+.74*sin(game.goose.yaw):-1,prank?1.19:.71,prank?game.goose.z-p.z+.74*cos(game.goose.yaw):-1.43);
            small.visible=!prank||r<3;
            cargo.position.set(4,0,-.48+to*1.45);
            break;
          case 'fire':case 'camp':{
            const fire=k==='fire',scale=fire?2.03:ok?1.43:.58;
            if(bolt)bolt.visible=live&&(a<.09||a>.21&&a<.33);
            effects.visible=fire?live:(live||ok&&a<q.duration)&&!E.firepit.doused;
            cloud.forEach((m,i)=>{
              const l=(t*1.51+i*.193)%1;
              m.position.set((fire?4:1)+.43*sin(i*2.4)+.34*l,.31+l*scale,(fire?-3:0)+.61*cos(i*2.38));
              m.scale.set(.279*(1-l*.66),(.43-.38*l)*scale,.26*(1-l*.5));
            });
            if(fire){small.position.set(...held(q,-5,-1.34,.814));small.visible=!ok;}
            else extra[0](q,3,-1.13,-1.2,ok);
            break;
          }
          case 'fox':
            animal(0,q,x*(1-to)-8.66*to,z*(1-to)-2.91*to,PI/2,.82,live||r<3);
            animal(1,q,-6.85*cos(.59*a+.48)*(1-to)-5.96*to,(1.52+1.94*sin(.59*a+.48))*(1-to)+2.88*to,PI/2,.89,live||r<3);break;
          case 'lost':small.position.set(u+.53,1,v+.43);break;
          case 'glow':
            effects.visible=a<q.duration;
            cloud.forEach((m,i)=>{
              const rise=ok?1:prank?0:q.watch/2.25;
              const phase=t*.56+i*2.4;
              m.position.set(-4+(prank?5.6:3.49)*sin(phase),.57+(prank?.41:2.87)*(.5+.5*cos(t*.71+i)) +rise*4.12,-3+2.4*sin(i+t*.33));
              m.scale.setScalar(.07+.054*sin(i+t*3.14));
            });break;
          case 'circus':
            extra[0](q,-4.1,-.42,1.29,live);
            small.position.set(x,live?1.46+4.1*abs(cos(a*PI/3)):ok?6.23:.424,z);
            effects.visible=ok&&r<5;
            cloud.forEach((m,i)=>m.position.set(3*sin(i)*to,2+sin(to*PI)*4,1+cos(i)*to*3));break;
          case 'herbs':
            effects.visible=ok;cloud.forEach((m,i)=>{
              const l=(t*.31+i*.19)%1;
              m.position.set(3+4.2*l,.48+sin(PI*l)*(1.1+.58*sin(i)),-2.51+1.02*cos(i*3.5));
            });
            fliers[0].position.set(4.37+1.6*sin(t*.86),1.11+.38*cos(t*3),-2.6+cos(t));
            T.animalPose(fliers[0],t,1);break;
        }
        if(lights&&effects.visible){
          cloud.forEach((b,j)=>{b.updateMatrix();lights.setMatrixAt(j,b.matrix);});
          lights.instanceMatrix.needsUpdate=true;
        }
      };
    }
    function near(p){
      const m=node(scene,p.x,p.base,p.z),o=node(m);
      for(const b of p.buildings){
        const house=b.model==='Stall'?prop(m,b.model,0,0,0,1):kit.building(b.model,p.i);
        m.add(house);house.position.set(b.x-p.x,0,b.z-p.z);house.scale.setScalar(b.size);
      }
      o.userData.region=p.i;setting(o,p);bake(o);
      const draw=ensemble(m,p);
      m.traverse(a=>a.layers.set(2));
      return {m,draw,dispose(){
        m.removeFromParent();
        m.traverse(a=>{
          if(a.userData.yardBatch){a.geometry.dispose();a.material.dispose();}
          if(a.userData.localLight)a.material.dispose();
          if(a.isInstancedMesh)a.dispose();
          if(a.isSkinnedMesh)a.skeleton.dispose();
        });
      }};
    }
    return g=>{
      flood.position.y=E.level();
      flood.visible=flood.position.y>-.268&&T.dist(g,E.wharf)<82;
      for(const f of far.values())f.m.visible=false;
      for(const a of cache.values())a.m.visible=false;
      const reach=game.trip.flight?(mobile?223:291):104;
      for(const p of Y.list){
        if(abs(p.x-g.x)>reach||abs(p.z-g.z)>reach)continue;
        const d=T.dist(p,g);if(d>reach)continue;
        const q=E.state(p),close=d<(mobile?51:68);
        if(!far.has(p))far.set(p,signal(p));
        far.get(p).draw(q,d,close);
        if(close){
          const a=cache.get(p)||near(p);
          cache.delete(p);cache.set(p,a);
          a.m.visible=true;a.draw(q);
        }
      }
      while(cache.size>(mobile?2:4)){
        const [p,entry]=cache.entries().next().value;
        entry.dispose();cache.delete(p);
      }
    };
  };
})(globalThis.Trail,THREE);
