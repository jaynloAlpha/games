// Static masonry and carpentry are emitted directly into indexed, coloured
// buffers. No per-brick scene nodes. Each batch has a bounded local extent.
(function(T,G){
  'use strict';
  const {sin,cos,PI,abs,min,max,hypot,floor}=Math,TAU=PI*2;
  const W=T.wild,ink=new Map();
  // Classification is per face. A metal hoop, a timber frame and stone
  // foundations can share a draw without sharing their grain or mortar.
  const surfaces=new Map();
  function finish(kind,...tones){for(const c of tones)surfaces.set(c,kind);}
  finish(1,0x87482d,0x51302b,0x875036,0x523329,0x995032,0x74472c,0x74432d,0x814333,0x945538,0xa7663e,0x603620,0x9a522d,0xca8854);
  finish(2,0xe4ae50,0xe3a755,0xb87b39,0xb96c3a,0xd48a3d,0xd59445,0x9d6746,0xb87239,0xc99054);
  finish(3,0x437747,0x7c963f,0x557c3d,0x8b9a3d,0xe0f2f6,0xe1effb,0xffdf90,0xffe9a2,0xe9cc93,0xe1c594,0xe9cc9a,0xffebbe,0x61bfc7,0x48abb3,0x385743,0x8caa44,0x597b38,0xffc254,0xffdc83,0xfcd998,0xb58248,0xfff2c9,0xd44935,0xe98d47,0x2e8591,0x91543a,0xb27641,0xc28049,0x9d5f3e,0x794127);
  finish(4,0x403e4a,0x343745,0x44454b,0x34454a,0x263e45);
  finish(5,...T.wonderLandscape.rockTones);
  function rgb(hex){
    if(!ink.has(hex))ink.set(hex,new G.Color(hex).convertSRGBToLinear());
    return ink.get(hex);
  }
  function batch(parent,material){
    const points=[],tones=[],faces=[],finishes=[];
    let dx=0,dz=0,c=1,s=0;
    function space(x=0,z=0,a=0){dx=x;dz=z;c=cos(a);s=sin(a);}
    function vert(p,k,b){
      const [x,y,z]=p;
      points.push(dx+c*x+s*z,y,dz+c*z-s*x);
      tones.push(k.r*b,k.g*b,k.b*b);
    }
    function panel(color,a,b,c,d,light=1){
      const k=rgb(color),i=points.length/3;
      vert(a,k,light);vert(b,k,light);vert(c,k,light);vert(d,k,light);
      if(material.userData.lens){
        const kind=surfaces.get(color)||0;
        finishes.push(kind,kind,kind,kind);
      }
      faces.push(i,i+1,i+2,i,i+2,i+3);
    }
    function block(color,x,y,z,w,h,d,bevel=1,light=1){
      const a=w*.5,b=d*.5,r=y-h*.5,t=y+h*.5;
      const l=[x-a,r,z+b],m=[x+a,r,z+b],n=[x+a,r,z-b],o=[x-a,r,z-b];
      const u=[x-a*bevel,t,z+b*bevel],v=[x+a*bevel,t,z+b*bevel],q=[x+a*bevel,t,z-b*bevel],i=[x-a*bevel,t,z-b*bevel];
      panel(color,l,m,v,u,light);panel(color,m,n,q,v,.94*light);
      panel(color,n,o,i,q,light);panel(color,o,l,u,i,.94*light);
      panel(color,u,v,q,i,light);panel(color,l,o,n,m,.68*light);
    }
    // Ring profiles also describe stepped drums, mouldings, and bell roofs.
    function turn(color,x,z,profile,N=12,offset=0,depth=1){
      for(let i=0;i<N;i++){
        const a=offset+(i+.5)*TAU/N,b=a+TAU/N;
        const pt=([r,y],t)=>[x+sin(t)*r,y,z+cos(t)*r*depth];
        for(let n=1;n<profile.length;n++){
          const u=profile[n-1],v=profile[n];
          panel(color,pt(u,a),pt(u,b),pt(v,b),pt(v,a),1-.026*(i%3));
        }
      }
    }
    function drum(k,x,z,r,y,h,t=r,n=10){
      turn(k,x,z,[[0,y],[r,y],[t,y+h],[0,y+h]],n);
    }
    function rod(k,A,B,r,t=r,n=6){
      const [x,y,z]=A,u=B[0]-x,v=B[1]-y,w=B[2]-z,l=hypot(u,v,w);
      if(l<.0001)return;
      const m=hypot(u,w),a=m?w/m:1,b=m?-u/m:0;
      const pt=(q,d,i)=>{
        const f=d*cos(i*TAU/n),g=d*sin(i*TAU/n);
        return [q[0]+a*f+b*v/l*g,q[1]+m/l*g,q[2]+b*f-a*v/l*g];
      };
      for(let i=0;i<n;i++)panel(k,pt(A,r,i),pt(A,r,i+1),pt(B,t,i+1),pt(B,t,i));
    }
    function orb(k,x,y,z,w,h=w,d=w,n=10){
      const rows=[];
      for(let i=0;i<=6;i++)rows.push([w*sin(i*PI/6),y-h*cos(i*PI/6)]);
      turn(k,x,z,rows,n,0,d/w);
    }
    function curve(k,path,r,t=r,n=6){
      const R=i=>r+(t-r)*i/(path.length-1);
      for(let i=1;i<path.length;i++)rod(k,path[i-1],path[i],R(i-1),R(i),n);
    }
    function wheel(k,x,y,z,r,thick,n=28){
      for(let i=0;i<n;i++){
        const pt=(j,d)=>[x+d*cos(TAU*j/n),y+d*sin(TAU*j/n),z];
        panel(k,pt(i,r),pt(i+1,r),pt(i+1,r+thick),pt(i,r+thick));
      }
    }
    function flush(){
      if(!faces.length)return;
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(points,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(tones,3));
      if(finishes.length)geo.setAttribute('craft',new G.Uint8BufferAttribute(finishes,1));
      geo.setIndex(faces);geo.computeVertexNormals();geo.computeBoundingSphere();
      const m=new G.Mesh(geo,material);
      if(material.userData.lens)m.onBeforeRender=(_r,_s,camera)=>material.userData.lens.value.copy(camera.position);
      m.layers.set(2);m.castShadow=m.receiveShadow=true;parent.add(m);
      points.length=tones.length=faces.length=finishes.length=0;
    }
    return {space,panel,block,turn,drum,rod,orb,curve,wheel,flush,count:()=>points.length/3};
  }
  function material(near,eye,p){
    const m=new G.MeshLambertMaterial({side:G.DoubleSide,vertexColors:true});
    m.shadowSide=G.DoubleSide;
    if(near)m.userData.lens={value:new G.Vector3()};
    if(near)m.onBeforeCompile=s=>{
      T.softLight(s);
      s.uniforms.lens= m.userData.lens;
      s.uniforms.surfaceInk={value:T.pigment()};s.uniforms.walkEye=eye;
      s.uniforms.siteBase={value:p.base};
      s.uniforms.siteStain={value:rgb([2,8,9].includes(p.j)?0x954d2b:[12,13].includes(p.j)?0x94acbb:0x627541)};
      const common='varying vec3 workPos;varying vec3 objectPos;varying vec3 facing;varying float surfaceKind;\n';
      s.vertexShader=common+'attribute float craft;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        workPos=(modelMatrix*vec4(position,1.)).xyz;
        objectPos=position;facing=normal;surfaceKind=craft;
      `);
      s.fragmentShader=common+'uniform sampler2D surfaceInk;uniform vec4 walkEye;uniform float siteBase;uniform vec3 siteStain;uniform vec3 lens;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 n=abs(facing);
        vec2 uv=n.y>.69?objectPos.xz:vec2(n.x>n.z?objectPos.z:objectPos.x,objectPos.y);
        float distToEye=length(workPos-lens);
        float detail=1.-smoothstep(16.,61.,distToEye);
        vec3 wear=texture2D(surfaceInk,uv*.219).rgb;
        vec3 stains=texture2D(surfaceInk,uv*vec2(.122,.037)).rgb;
        float damp=1.-smoothstep(-.2,3.3,workPos.y-siteBase+2.3*(stains.r-.46));
        float chip=smoothstep(.48,.84,wear.b*stains.r+.4*wear.g);
        float streak=smoothstep(.36,.75,.62*stains.g+.26*stains.r+.32*wear.r);
        vec3 paint=diffuseColor.rgb;
        if(surfaceKind<.5){
          // Staggered ashlar with a broken sunlit lip above each mortar bed.
          vec2 stone=uv*vec2(.615,1.53)+.047*(wear.gb-.5);
          stone.x+=.5*mod(floor(stone.y),2.);
          vec2 joint=fract(stone);
          float edge=max(abs(joint.x-.5),abs(joint.y-.5));
          float line=smoothstep(.445,.496,edge)*(1.-.68*chip);
          float tone=fract(52.982*fract(dot(floor(stone),vec2(.06711,.005837))));
          float course=(1.-smoothstep(.16,.4,n.y))*detail;
          paint*=1.+.39*(wear.r-.46)+course*(.138*(tone-.5)-.41*line+.14*smoothstep(.895,.955,joint.y)*(1.-line));
          paint=mix(paint,siteStain,.55*damp*streak*detail);
          paint*=1.-detail*(.18*streak+.16*chip+.14*damp);
        }else if(surfaceKind<1.5){
          float grain=texture2D(surfaceInk,uv*vec2(.82,.055)+.045*wear.rg).g;
          float grove=abs(fract(uv.x*1.88+.025*wear.r)-.5);
          paint*=1.+detail*(.53*(grain-.52)+.16*(stains.r-.5)-.22*smoothstep(.458,.499,grove)-.27*damp);
        }else if(surfaceKind>4.5){
          // Curved bedding follows the bluff around corners, without brick
          // mortar crossing the stone or the roots of its moss.
          float layers=objectPos.y*.88+.058*objectPos.x-.032*objectPos.z+.25*stains.g+.094*wear.g;
          float grain=smoothstep(.03,.12,abs(fract(layers)-.49));
          paint*=1.+.53*(wear.r-.5)+.36*(stains.g-.47)-.17*(1.-grain)*detail-.18*chip;
          paint=mix(paint,siteStain,.35*damp*streak*detail);
        }else if(abs(surfaceKind-3.)>.5){
          float oxide=smoothstep(.54,.76,.74*stains.r+.41*wear.g+.15*damp);
          vec3 bloom=surfaceKind<2.5?vec3(.085,.27,.209):vec3(.31,.096,.043);
          paint=mix(paint,bloom,oxide*.74*detail);
          paint*=1.+detail*(.26*(wear.g-.46)-.22*streak);
        }else paint*=1.+detail*(.33*(wear.g-.48)-.16*damp);
        diffuseColor.rgb=paint;
        // Reveal only the part directly between the lens and the goose.
        vec3 ray=walkEye.xyz-lens;
        float t=dot(workPos-lens,ray)/max(.01,dot(ray,ray));
        if(t>0. && t<.974 && walkEye.w>0.){
          float gap=length(workPos-lens-ray*t);
          float hole=(1.-smoothstep(.79,1.96,gap))*smoothstep(-.74,-.36,workPos.y-walkEye.y);
          if(fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.5698403)))<hole*.77*walkEye.w) discard;
        }
      `);
    };
    return m;
  }
  const stone=0x807979,gold=0xe3a755,light=0xffdf90,brass=0xb87b39,wood=0x87482d,
    bark=0x51302b,inkwell=0x233545,iron=0x343745,leaf=0x437747,moss=0x7c963f,
    glass=0x61bfc7,brick=0xae5132,snow=0xe0f2f6,ivory=0xe9cc9a,bone=0xe1c594;
  const paint=[
    [0x99765b,0xdfbb77,0x315850],[0xae6635,0xf3b447,0x773e2d],[0xa4543d,0xe8b784,0x384b50],[0x843a29,0xf9ce8b,0x3e4f54],
    [0x547b84,0xefd3a5,0x256566],[0x74432d,0xce9660,0x235153],[0xb58b63,0xffebbe,0x684636],[0x945538,0xffd689,0x387373],
    [0x995731,0xf0ab63,0x374352],[0x934733,0xdb9653,0x363946],[0x74472c,0xeac18a,0x3b6955],[0x66726a,0xc7bba0,0x385450],
    [0x587497,0xbad6e3,0x263d62],[0x814333,0xffd294,0x992c28],[0x534876,0xebc796,0x33325a],[0x426e7f,0xcce8d5,0x295674]
  ];
  function build(p,near,mobile,parent,eye,game,sample){
    const {j}=p,H=p.hall,{x:X,z:Z,y:Y,h:height,r:R,style}=H;
    const [wall,trim,roof]=paint[j],frost=j===12||j===13;
    const timber=['grove','hull','silk','rail','pagoda','bath','mine'].includes(style);
    const ornate=['gothic','stars','moon'].includes(style);
    const rand=W.random(p.x,p.z,191),mat=material(near,eye,p);
    const {space,panel,block:B,turn,drum,rod,orb,curve,wheel,flush}=batch(parent,mat);
    // A wedge arch has a true opening and a soffit, with a separate
    // keystone and a raised archivolt on either face.
    function arch(x,y,z,r,h,w,depth,k=trim,pointed=ornate,N=near?16:8){
      const position=(i,out,front)=>{
        const a=i*PI/N,t=sin(a);
        const q=pointed?t*(1-.29*abs(cos(a))):t;
        return [x+(r+out)*cos(a),y+(h+out)*q,z+front];
      };
      for(let i=0;i<N;i++){
        const gap=near?.014:0;
        const stone=i%2?k:wall;
        const d=depth*.5;
        for(const side of [-1,1]){
          const a=position(i+gap,0,d*side),b=position(i+1-gap,0,d*side);
          const m=position(i+1-gap,w,d*side),n=position(i+gap,w,d*side);
          panel(stone,a,b,m,n);
          if(near)rod(k,[a[0],a[1],a[2]+.04*side],[b[0],b[1],b[2]+.04*side],.091,.091,5);
        }
        panel(k,position(i,0,d),position(i+1,0,d),position(i+1,0,-d),position(i,0,-d),.74);
        panel(wall,position(i,w,d),position(i+1,w,d),position(i+1,w,-d),position(i,w,-d));
      }
      B(gold,x,y+h+w*.47,z,w*.86,w*1.33,depth+.21,1.4);
    }
    function rose(x,y,z,r){
      const n=near?16:10;
      for(let i=0;i<n;i++){
        const a=i*TAU/n,b=a+TAU/n;
        const pt=(a,t,d)=>[x+r*cos(a)*t,y+r*sin(a)*t,z+d];
        panel(i%2?0x387997:0x214362,pt(a,0,0),pt(a,1,0),pt(b,1,0),pt(b,0,0));
        if(!near)continue;
        const c=(a+b)*.5;
        panel([0x59cacb,0xe8a968,0xc77d55,0x8dafe2][i%4],pt(c,.19,.04),pt(a,.57,.04),pt(c,.9,.04),pt(b,.57,.04));
        rod(gold,pt(a,.19,.1),pt(a,1,.1),.055);
        const u=pt(c,.76,.082);
        wheel(trim,...u,r*.11,.055,9);
      }
      wheel(roof,x,y,z+.06,r*.94,r*.18);wheel(trim,x,y,z+.13,r*.96,r*.075);
      wheel(gold,x,y,z+.14,r*.21,r*.042);orb(light,x,y,z+.12,r*.17,r*.17,r*.076,8);
    }
    function pier(x,z,w,h,k=wall){
      B(k,x,h*.49,z,w*1.67,h*1.02,w*1.67,.91);
      B(trim,x,h-.44,z,w*2.04,.88,w*2.04);
      B(k,x,.43,z,w*2.1,1.14,w*2.1);
      if(!near)return;
      for(const h1 of [1.06,1.43,h-1.17])B(h1===1.43?brass:trim,x,h1,z,w*1.95,.17,w*1.95);
      for(const a of [-1,1])for(const b of [-1,1])
        drum(trim,x+a*w*.72,z+b*w*.72,.149,1.32,h-2.34,.126,7);
    }
    function roofPeak(x,z,r,y,h,kind){
      const N=kind==='pagoda'?4:8;
      const scale=kind==='pagoda'?1.45:1.14;
      const a=r*scale;
      turn(roof,x,z,[[0,y-.22],[a,y-.22],[a,y+.13],[a*.67,y+h*.21],[a*.21,y+h*.74],[.092,y+h]],N);
      turn(frost?snow:gold,x,z,[[a*1.012,y-.19],[a*1.012,y+.11],[a*.89,y+h*.096]],N);
      if(!near)return;
      for(let n=0;n<N;n++){
        const u=sin((n+.5)*TAU/N),v=cos((n+.5)*TAU/N);
        curve(frost?trim:brass,[[x+u*a,y,z+v*a],[x+u*a*.66,y+h*.23,z+v*a*.66],[x,y+h,z]],.115,.035,5);
      }
      drum(brass,x,z,.098,y+h-.6,1.68,.06);orb(light,x,y+h+.86,z,.25);
    }
    function lancet(x,y,z,w,h,k=inkwell){
      const e=y+h*.74;
      B(trim,x,y+h*.37,z,w+.34,h*.74,.22);
      B(k,x,y+h*.37+.05,z+.12,w,h*.72,.17);
      panel(k,[x-w*.5,e,z+.16],[x,e+h*.24,z+.16],[x+w*.5,e,z+.16],[x,e-.02,z+.16]);
      for(const s of [-1,1])rod(trim,[x+s*w*.51,e,z+.19],[x,e+h*.24,z+.19],.115);
      B(brass,x,y+.48*h,z+.23,.078,h*.91,.13);
      B(trim,x,y,z+.16,w+.56,.23,.51);
      B(gold,x,y+h*.46,z+.21,w,.075,.1);
    }
    // Enter from the viaduct. The last bay opens onto the interior so
    // looking down from the rail reveals the seal and the lower route.
    function gallery(){
      const {u:x,w,end}=H.gallery,z=Z-3,len=z-end,mid=(z+end)/2;
      const industrial=[2,8,9].includes(j),rigged=timber||j===6,wooden=timber?wood:wall;
      B(wooden,x,Y-.52,mid,2*w,1.0,len+.12);
      const n=Math.ceil(len/1.32),bays=Math.ceil(len/5);
      if(near)for(let i=0;i<n;i++){
        const v=z-(i+.5)*len/n;
        B(i%4===0?trim:wooden,x,Y-.059,v,2*w,.117,len/n-.022,1,.81+rand()*.24);
        for(const d of [-1,1])B(gold,x+d*(w-.41),Y+.007,v,.092,.018,len/n-.02);
      }
      for(const d of [-1,1]){
        const a=x+d*(w-.11);
        B(roof,a,Y-.73,mid,.39,.57,len+.14);
        B(trim,a,Y+.92,mid,.24,.21,len);
        for(let i=0;i<=n;i++){
          if(i%3&&!near)continue;
          const v=z-len*i/n;
          B(wooden,a,Y+.41,v,.27,.96,.26,.8);
        }
        for(let i=0;i<=bays;i++){
          const v=z-len*i/bays;
          B(trim,a,Y+.52,v,.41,1.14,.42);
          if(near){
            drum(brass,a,v,.25,Y+1,.26,.17);
            orb(light,a,Y+1.43,v,.2,.35,.2,6);
          }
          if(i===bays)continue;
          const back=v-len/bays;
          if(industrial){
            for(const sign of [-1,1])rod(iron,[a,Y-.9+sign*.79,v],[a,Y-.9-sign*.79,back],.135);
          }else if(rigged){
            for(const s of [-1,1])rod(wood,[a,Y-.71,(back+v)*.5],[a,Y-2.34,s>0?v:back],.21);
          }else{
            space(a,(v+back)*.5,PI*.5);
            arch(0,Y-2.71,0,len/bays*.49,1.7,.41,.45,trim,false,near?10:5);
            space();
          }
        }
      }
      B(trim,x,Y+.89,end,2*w,.19,.25);
      for(let i=-2;i<=2;i++)B(wall,x+.68*i,Y+.43,end,.21,.93,.22);
      // A threshold treatment local to the building.
      for(const d of [-1,1]){
        const u=x+(w-.055)*d;
        drum(wooden,u,-39,.286,Y-1,5.12,.21,8);
        drum(trim,u,-39,.346,Y+3.93,.39,.31);
        if(!near)continue;
        for(const z of [-39,-45.5]){
          const out=X+H.gallery.side*R;
          B(wooden,(out+x)/2,Y-.76,z,abs(out-x)+4,.58,.78);
          rod(wooden,[out,1.88,z],[u,Y-.96,z],.36,.27);
        }
      }
      if(timber){
        B(bark,x,Y+4.32,-39,5.4,.59,.83);
        for(const s of [-1,1]){
          rod(roof,[x+s*2.87,Y+4.12,-39],[x,Y+5.54,-39],.38);
          for(let n=0;n<3;n++)rod(brass,[x+s*1.46,Y+4,-39+n*.16],[x+s*.58,Y+4.3,-39+n*.16],.1);
        }
      }else arch(x,Y+4.24,-39,w-.26,1.42,.38,.77,trim);
      flush();
    }
    function crossing(){
      const k=timber?wood:wall;
      for(const b of H.spans)pier(b.u,Z,1.45,Y-1,k);
      for(let i=-2;i<=2;i++){
        const u=i*12;
        if(timber){
          for(const s of [-1,1])for(const f of [-1,1]){
            rod(bark,[u+s*5,Y*.37,Z+f*2],[u+s*.9,Y-.86,Z+f*2],.34);
          }
        }else arch(u,Y-6,Z,4.98,4.1,.97,5.95,j===6?bone:trim,false);
      }
      B(k,0,Y-.68,Z,66,1.26,6.32);
      for(const s of [-1,1]){
        B(trim,0,Y-.41,Z+s*3.15,66,.36,.44);
        const n=near?42:1;
        if(near&&s===1)for(let i=0;i<42;i++){
          B(i%7===0?trim:k,-32.19+i*1.57,Y-.074,Z,1.53,.139,6.24,1,.79+.28*rand());
        }
        for(let i=0;i<n;i++){
          const q=(i+.5)/n,t=Y*(1-q),v=Z+3+22*q;
          if(near)B(i%6?k:trim,30*s,t*.5-.04,v,5.31,t+.22,22/n+.03,1,.81+rand()*.26);
          else{
            panel(k,[30*s-2.65,0,Z+25],[30*s+2.65,0,Z+25],[30*s+2.65,Y,Z+3],[30*s-2.65,Y,Z+3]);
            for(const u of [30*s-2.65,30*s+2.65])panel(k,[u,0,Z+25],[u,0,Z+3],[u,Y,Z+3],[u,Y,Z+3]);
          }
        }
        for(const d of [-1,1]){
          const x=s*30+2.55*d;
          rod(k,[x,Y+.68,Z+3],[x,.68,Z+25],.129);
          rod(trim,[x,Y+.34,Z+3],[x,.34,Z+25],.057);
          if(d===s){
            rod(trim,[x,Y+.87,Z+3],[x,Y+.87,Z-2.94],.139);
            for(const v of [-2.94,0,2.96]){
              B(k,x,Y+.41,Z+v,.52,1.17,.55);
              B(snow,x,Y+1.01,Z+v,.6,.12,.62,.87);
            }
            rod(trim,[x,Y+.87,Z-2.94],[s*26,Y+.93,Z-2.94],.137);
          }else rod(trim,[x,Y+.76,Z+3],[s*26,Y+.93,Z+2.94],.13);
          for(let i=0;i<8;i++){
            const y=Y*(1-i/7);
            B(trim,x,y+.23,Z+3+i*22/7,.31,1.47,.31);
            if(near)orb(gold,x,y+1.02,Z+3+i*22/7,.174);
          }
        }
        for(let u=-26;u<=26;u+=2){
          const v=Z+s*2.94;
          if(s<0&&abs(u-H.gallery.u)<H.gallery.w+.22)continue;
          if(near||u%6===0)B(k,u,Y+.4,v,.39,.98,.36);
          if(near&&u%6===0){
            B(roof,u,Y+1.12,v,.51,.59,.52);
            B(light,u,Y+1.72,v,.43,.71,.47);
            drum(brass,u,v,.49,Y+2.08,.42,.04,6);
          }
        }
        if(s>0)B(trim,0,Y+.93,Z+s*2.94,52,.24,.22);
        else for(const d of [-1,1]){
          const end=H.gallery.u+d*H.gallery.w;
          B(trim,(26*d+end)/2,Y+.93,Z-2.94,abs(26*d-end),.24,.22);
        }
      }
      if(near&&j===2)for(const s of [-1,1]){
        B(iron,0,Y+.09,Z+s*.87,66,.16,.13);
        for(let i=0;i<21;i++)B(bark,i*3-30,Y+.055,Z,.12,.09,2.3);
      }
      flush();
    }
    // The rear wall has two open exits. Recesses and the reverse side are
    // visible from outside as well as through the length of the nave.
    function apse(){
      const h=height,x=X,z=-65;
      B(wall,x,4.8,z,8,9.7,1.86);
      B(wall,x,h*.35+5,z,2*R,h*.7-9.7,1.85);
      for(const s of [-1,1]){
        const u=x+s*(R+8)*.5;
        B(wall,u,4.79,z,R-8,9.78,1.86);
        arch(x+6*s,5,z,2,3.41,.61,2.06);
        B(wall,x+6*s,9.26,z,4.04,1.7,1.86);
        for(const d of [-1,1])pier(x+s*6+d*2.11,z,.44,5.12);
        if(near)for(const side of [-1,1]){
          lancet(u,2,z+side*.96,1.3,4.62);
          B(roof,u,9.55,z+side,2.38,4.21,.24);
          B(gold,u,9.55,z+side*1.16,.18,4.2,.09);
          B(brass,u,7.36,z+side*1.13,2.48,.19,.22);
        }
        // Window bays with a walkable opening in the middle of each aisle.
        for(const v of [-42.25,-61.75]){
          space(x+(R+5)*s,v,PI*.5);
          B(wall,0,h*.26,0,6.43,h*.52,.89);
          if(near){
            for(const q of [-1,1])lancet(q*1.28,2,.49,1.64,h*.316,glass);
            B(brass,0,1.46,0,6.5,.2,1.17);
          }
          space();
        }
      }
      B(trim,x,h*.646,z,2*R,.61,2.37);
      if(!near){rose(x,9,z+1,3.18);return;}
      for(const s of [-1,1]){
        const u=X+s*3.6;
        pier(u,z+1,.71,h*.62);
        drum(gold,u,z+1,.74,1.52,.45);
        B(brass,u,4.71,z+1.66,.19,5.31,.22);
        for(const y of [2.3,6.42])orb(light,u,y,z+1.91,.37,.58,.28,8);
      }
      for(let n=0;n<3;n++)B(n===1?trim:roof,x,.23+n*.47,z+1.83,7.15-n*.29,.46,2.64-n*.45);
      if(j===12||j===4){
        // Carved pipes, two choirs of different lengths and a glass oculus.
        rose(x,10.92,z+1.14,3.14);
        for(let i=-6;i<=6;i++){
          const h=3.5+abs(i)*.47+cos(i)*.71;
          drum(i%2?brass:trim,x+.427*i,z+1.95,.187,1.42,h);
          drum(gold,x+.427*i,z+1.95,.216,h+1.29,.14);
          B(inkwell,x+.427*i,2.38,z+2.14,.17,.38,.045);
        }
      }else if(j===0||j===7||j===10){
        for(let i=0;i<8;i++){
          B(wood,x,1.5+i*.78,z+1.38,6.6,.17,1.03);
          for(let m=-9;m<=9;m++){
            const h=.32+rand()*.39;
            B([brick,roof,gold,trim,bark][(m+i+10)%5],x+m*.32,1.58+i*.78+h/2,z+1.47,.28,h,.6);
            B(gold,x+m*.32,1.72+i*.78,z+1.79,.22,.043,.016);
          }
        }
        rose(x,10.37,z+1.21,2.21);
      }else if(j===2||j===8||j===9){
        for(const s of [-1,1]){
          const y=s===1?4.32:7.17,u=x+s*1.19;
          wheel(brass,u,y,z+1.76,1.37,.37);
          for(let n=0;n<16;n++){
            const a=n*PI/8;
            rod(iron,[u+1.64*sin(a),y+1.64*cos(a),z+1.76],[u+2*sin(a),y+2*cos(a),z+1.76],.19);
            if(!(n%2))rod(brass,[u,y,z+1.76],[u+1.39*sin(a),y+1.39*cos(a),z+1.76],.11);
          }
          orb(gold,u,y,z+1.84,.51,.51,.27);
        }
      }else if(j===6||j===11){
        for(const d of [-1,1]){
          orb(roof,x+1.72*d,6,z+1.6,1.13,1.96,.79);
          orb(gold,x+1.72*d,6,z+2.37,.55,1,.29);
          curve(trim,[[x,7,z+1.81],[x+2.4*d,9.32,z+2],[x+3.21*d,12,z+1.91]],.74,.031);
          for(let n=0;n<4;n++)rod(ivory,[x+d*(.45+n*.73),4.08,z+1.7],[x+d*(.46+n*.65),2.46+rand()*.66,z+1.7],.33,.06);
        }
      }else{
        rose(x,6.54,z+1.32,3.07);
        for(let i=-2;i<=2;i++){
          const a=x+i*1.14;
          drum(brass,a,z+2,.39,1.38,1.09,.19,7);
          orb(light,a,2.87,z+2,.22,.44,.22);
        }
      }
      for(const s of [-1,1]){
        const u=X+s*(R-3.82);
        for(const v of [-44,-59]){
          B(bark,u,.31,v,1.67,.67,4.12);
          B(brass,u,.69,v,1.82,.17,4.25);
          if(j===3||j===7||j===13){
            for(let n=0;n<3;n++){
              drum(roof,u,v+n-1,.47,.76,.81,.39);
              orb(n%2?gold:brick,u,1.82,v+n-1,.66,.63,.61);
            }
          }else for(let n=0;n<8;n++){
            const a=u+rand()-.5,b=v+rand()*3.55-1.77;
            drum(j===12?glass:j===9?brick:trim,a,b,.16,.74,.48+rand()*.69,.11);
            orb(light,a,1.69,b,.089,.23,.089,6);
          }
        }
      }
    }
    function walks(){
      if(!near)return;
      // Surface of the approaches continues beneath the raised crossing.
      for(const d of [-1,1]){
        const t=30*d;
        for(let k=0;k<9;k++){
          const u=(14.8+k*1.66)*d,v=Z+26.7;
          if(ground(u,v)<-.1)continue;
          B(k%2?wall:trim,u,.011,v,1.57,.101,3.04,1,.73+rand()*.17);
        }
        if(j===12)for(let n=0;n<7;n++){
          const x=4.27*d,v=13.6+n*1.29;
          drum(stone,x,v,.29,.02,.68,.24,8);
          drum(snow,x,v,.32,.64,.16,.27,8);
          if(n!==6)rod(iron,[x,.51,v],[x,.51,v+1.29],.048);
        }
      }
      function ground(x,z){return T.land(p.x+x,p.z+z)-p.base;}
      const center=12*Math.round(X/12);
      for(let k=0;k<13;k++){
        const v=-37+k*1.45;
        for(let n=-1;n<=1;n++){
          const u=center+1.62*n;
          if(abs(ground(u,v))>.03)continue;
          B(n?wall:trim,u,.02,v,1.58,.082,1.4,1,rand()*.26+.56);
        }
      }
      if(j===12||j===14)for(let i=-6;i<=6;i++)for(let n=0;n<17;n++){
        const x=i*1.11,v=-8+1.63*n;
        const k=abs(i)===3?roof:abs(i)===4?brass:i%2?wall:trim;
        B(k,x,.006,v,1.078,.076,1.58,1,.79+rand()*.21);
      }
      // Exposed strata at the edges of the settlement.
      for(let i=0;i<102;i++){
        const u=(i%2?1:-1)*(36.1+rand()*7),v=rand()*74-51;
        const h=ground(u,v),r=.42+rand()*1.83;
        if(h<-.5)continue;
        T.wonderLandscape.ledge(panel,u,h-r,v,r,r*1.68,r*.87,i*.74,[stone,wall,stone,wall,stone],frost?snow:moss);
      }
      flush();
    }
    function nave(){
      const y=height,r=R,f=H.front,z=-52;
      // Pier spacing is kept human-scaled even under a thirty-metre vault.
      for(const b of H.posts)pier(b.u,b.v,1.31,abs(b.u-X)>r+1?y*.51:y*.76,timber?bark:wall);
      for(const d of [-1,1]){
        const u=X+r*d;
        B(wall,u+2.41*d,y*.504,z,5.7,.89,28);
        for(let i=0;i<4;i++){
          const v=f-i*6.5-3.25;
          space(u,v,PI*.5);
          if(!timber)arch(0,y*.41,0,2.44,3,.61,1.61);
          else for(const sign of [-1,1])rod(wood,[0,y*.57,0],[sign*2.74,y*.41,0],.21);
          B(wall,0,y*.632,0,6.55,y*.28,1.74);
          for(const a of [-1,1])if(near){
            lancet(0,y*.54,.94*a,1.41,y*.162,glass);
            B(gold,0,y*.745,a,6.52,.19,.29);
          }
          space();
          if(near&&i!==1&&i!==2){
            const t=u+5*d;
            for(const q of [-1,1])rod(trim,[t,y*.4,v+q*2.73],[t,y*.47,v],.2);
            B(roof,t,1.11,v,.35,2.22,4.81);
            B(gold,t,2.26,v,.45,.14,4.84);
          }
        }
        // Raked roof, copper cap and shadowed underside.
        const eave=y*.754;
        for(let i=0;i<(near?13:1);i++){
          const n=near?13:1;
          const pt=(m,b)=>[X+d*(r+2)*m/n,y+4-(y+4-eave)*m/n,z+b*14.41];
          panel(i%3?roof:wall,pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1));
          if(near)rod(frost?snow:roof,pt(i,-1),pt(i,1),.16);
        }
        B(trim,u,eave,z,3.2,.48,28.4);
        for(const sign of [-1,1]){
          const v=z+sign*13.41;
          panel(wall,[X,y+4,v],[X,y*.68,v],[u,y*.68,v],[u,eave+.8,v]);
          rod(trim,[X,y+4,v+sign*.31],[u+2*d,eave,v+sign*.31],.43);
        }
      }
      for(let i=0;i<=4;i++){
        if(!near&&i>0&&i<4)continue;
        const v=f-i*6.5;
        if(timber){
          B(wood,X,y*.72,v,2*r,.84,.91);
          for(const d of [-1,1]){
            rod(wood,[X+d*r,y*.56,v],[X+d*r*.46,y*.723,v],.45);
            rod(trim,[X+d*r,y*.74,v],[X,y+3.3,v],.42);
          }
        }else{
          arch(X,y*.58,v,r-1,y*.32,1.13,1.16,trim,true,near?24:10);
          for(const d of [-1,1])rod(trim,[X+d*(r-.26),y*.54,v],[X+d*(r-.26),y*.74,v],.37);
        }
        if(near&&i>0&&i<4){
          const h=y*.48;
          rod(brass,[X,h,v],[X,y+3,v],.051);
          turn(brass,X,v,[[2.61,h-.26],[2.73,h],[2.57,h+.27],[2.61,h-.27]],16);
          for(let j=0;j<8;j++){
            const x=X+2.62*cos(j*PI/4),z=v+2.62*sin(j*PI/4);
            rod(gold,[X,h+3,v],[x,h,z],.029);
            orb(light,x,h+.3,z,.21,.54,.21,6);
          }
        }
      }
      B(trim,X,y+4,z,.76,.61,29);
      for(const d of [-1,1]){
        const v=z+d*14;
        if(ornate){
          rose(X,y*.889,v+.21,y*.144);
          for(const s of [-1,1]){
            const u=X+s*(r-1);
            drum(wall,u,v,1.55,y*.7,y*.22);
            roofPeak(u,v,1.65,y*.92,7,'spire');
          }
        }else if(timber){
          for(let i=-4;i<=4;i++)B(i%2?bark:trim,X+i*2.14,y*.796,v,.36,(6-abs(i))*1.41,.39);
          roofPeak(X,v,2.44,y+4,4.1,'spire');
        }
      }
      if(style==='stars'||style==='moon'||style==='wax'){
        const k=style==='wax'?gold:roof;
        turn(k,X,z,[[11,y*.82],[10,y+2],[9,y+6],[6,y+10],[0,y+13]],16);
        for(let n=0;n<12;n++){
          const p=n*PI/6;
          curve(gold,[[11,-1],[10,2],[9,6],[6,10],[0,13]].map(([r,h])=>[X+r*sin(p),y+h,z+r*cos(p)]),.132);
        }
      }
      if(near){
        // Paving, different at each threshold, with a bronze compass sunk
        // into the floor and an open centre for moving about the sanctuary.
        const w=2*(R+5)/14;
        for(let i=0;i<14;i++)for(let n=0;n<14;n++){
          const x=X+(i-6.5)*w,v=z+(n-6.5)*2;
          const k=(i===3||i===10||n===0||n===13)?roof:(i+n)%2?wall:trim;
          B(k,x,-.032,v,w-.034,.162,1.962,1,.61+rand()*.28);
        }
        for(const d of [-1,1]){
          B(brass,X+d*5.55,.058,z,.14,.02,27.6);
          for(let n=0;n<=4;n++){
            const u=X+d*(R-1.1),v=f-6.5*n;
            B(roof,u,2.16,v,.92,4.24,.92);
            drum(gold,u,v,.81,4.22,.37,.49,8);
            orb(light,u,5,v,.44,.82,.44,8);
            drum(brass,u,v,.51,5.66,.76,.051,8);
          }
        }
        for(let i=0;i<36;i++){
          const a=TAU*i/36,b=a+TAU/36;
          const P=(t,r)=>[X+sin(t)*r,.07,z+cos(t)*r];
          panel(i%3?brass:light,P(a,4.32),P(a,4.69),P(b,4.69),P(b,4.32));
          panel(i%3?roof:gold,P(a,3.94),P((a+b)/2,i%3?3.2:1.34),P(b,3.94),P((a+b)/2,4.12));
        }
        drum(roof,X,z,1.34,.058,.07,1.32,24);
        drum(gold,X,z,.93,.136,.05,.93,16);
        for(let i=0;i<6;i++){
          const a=i*PI/3;
          orb(roof,X+.59*sin(a),.19,z+.59*cos(a),.126,.025,.13,6);
        }
      }
      flush();
    }
    function citadel(){
      for(const s of [-1,1]){
        B(wall,18.7*s,7.81,-3,9.97,16.29,4.95);
        for(const h of [1,7,15.6])B(trim,18.7*s,h,-3,10.23,.43,5.36);
        for(let i=0;i<6;i++){
          const x=(14.36+i*1.71)*s;
          B(wall,x,16.71,-3,1,1.81,5);B(snow,x,17.65,-3,1.18,.23,5.31);
          if(near){
            lancet(x,9,-.44,.72,4);
            B(trim,x,3.56,-.4,.39,7.24,.96);
          }
        }
        for(const d of [-1,1]){
          const x=4.71*s,z=-3+d*4.13;
          pier(x,z,.816,10.32);
          for(let i=0;i<3;i++)rod(i===2?gold:trim,[x+s*.28*i,10,z],[x+s*.28*i,29-2*i,z],.147);
          roofPeak(x,z,1.06,28,6,'spire');
        }
        // Stepped, outward flying buttresses bracing the outer wall.
        for(let i=0;i<3;i++){
          const u=(14.7+3.6*i)*s;
          B(wall,u,3.12,1.93,1.36,6.42,1.47,.78);
          B(trim,u,6.38,1.93,1.48,.47,1.34);
          rod(trim,[u,5.97,1.96],[u,9.76,-.61],.48);
        }
        if(near)for(let i=0;i<5;i++){
          const u=s*(4.79+i*.82);
          drum(wall,u,1.3,1.08,0,1.16,.95);
          drum(trim,u,1.3,1.16,1.23,.27);
          drum(roof,u,1.3,.73,1.46,.31);
        }
      }
      B(wall,0,22.4,-3,9.15,13.3,8.52);
      for(const d of [1,-1]){
        const v=-3+d*4.32;
        for(let n=0;n<3;n++)arch(0,8.21,v+d*n*.29,4.13+n*.42,7.8+n*.38,.53,.54,n===1?gold:trim,true,20);
        for(const s of [-1,1]){
          B(wall,4.38*s,12.82,v-.14,2.51,7.03,.4);
          if(near){
            B(roof,s*3.24,20.71,v+.49,1.17,7.72,.19);
            B(gold,s*3.24,20.71,v+.61,.2,6.49,.14);
            orb(light,s*3.24,21.43,v+.74,.41,.74,.17);
          }
        }
        B(trim,0,25,v,9.63,.62,1.14);
        for(let i=-3;i<=3;i++)lancet(i*1.14,25.49,v+.2,.57,2.43);
      }
      rose(0,20.85,1.56,3.25);
      for(let i=0;i<5;i++)arch(0,8.21,-6.61+i*1.79,4.11,7.88,.76,1.91,trim,true);
      roofPeak(0,-3,5.8,28.8,11.36,'spire');
      for(const s of [-1,1])for(const f of [-1,1]){
        const x=s*12.05,v=-3+f*3.11;
        drum(wall,x,v,1.24,17,15);roofPeak(x,v,1.69,32,8,'spire');
      }
      flush();
    }
    function skeleton(){
      const k=near?17:10;
      for(let i=0;i<9;i++){
        const z=15-i*4.25,r=8.4+sin(i*.38)*3,h=20+sin(i*.38)*6;
        for(const s of [-1,1]){
          const path=[];
          for(let n=0;n<=k;n++){
            const t=n/k,a=t*1.94-.37;
            const bow=sin(PI*t),lean=.56*sin(i*2.41+s*3);
            path.push([s*r*(cos(a)+.05*(1-t))+lean*bow,h*(sin(a)+.36)/1.36,z+bow*(1.44+.63*cos(i*3.9+s))]);
          }
          // A fracture leaves a rooted stump and a suspended half-rib
          // attached to its vertebra. The flight lane stays open between them.
          const broken=i===2&&s<0||i===5&&s>0;
          const joint=path[floor(.18*k)],cut=floor(.44*k);
          if(broken){
            curve(ivory,path.slice(0,cut),.96,.53,8);
            curve(bone,path.slice(cut+2),.51,1.16,8);
          }else{
            curve(i%2?ivory:bone,path.slice(0,floor(.18*k)+1),1.07,.65,9);
            curve(i%2?ivory:bone,path.slice(floor(.18*k)),.65,1.14,9);
          }
          orb(ivory,joint[0],joint[1],joint[2],.74,.85,.69,7);
          if(near){
            const contact=path[2];
            for(let m=0;m<4;m++){
              const a=path[m+1],b=path[m+2];
              rod(0xb58b63,[a[0]-.62*s,a[1],a[2]+.31],[b[0]-.59*s,b[1],b[2]+.35],.048,.026,4);
            }
            orb(moss,contact[0]+s*.54,contact[1],contact[2],.27,.91,.39,6);
          }
        }
        orb(trim,0,h,z,1.82,1.61,2.91);
        rod(bone,[0,h,z],[0,h+3.24,z-1.56],1.03,.14);
      }
      // Hollow skull. Follow the water-smoothed jaw down either side, or
      // go between the tusks into the passage beneath the cranium.
      orb(bone,0,15.36,-15,8.76,6.3,6.32,18);
      // Narrow, hollow nasal arch, with a recessed cavity between the
      // two premaxillae. Long cheek bones taper into the upper jaw.
      orb(bone,0,12.62,-10.72,3.96,3.13,3.55,14);
      const nose=[[0,13.32,-6.64],[-1.31,10.27,-6.02],[-.67,9.61,-6.08],
        [0,10.18,-6.02],[.67,9.61,-6.08],[1.31,10.27,-6.02],[0,13.32,-6.64]];
      for(let i=1;i<nose.length;i++){
        const a=nose[i-1],b=nose[i];
        panel(0x392c29,a,b,[0,10.82,-6.84],[0,10.82,-6.84]);
        rod(ivory,a,b,.15,.15,7);
      }
      for(const s of [-1,1]){
        orb(bone,s*5.64,6.76,-15,2.16,7.15,3.94);
        orb(0x402e35,s*4.57,15.27,-9.94,2.39,3,1.45,14);
        curve(ivory,[[s*3.12,14.88,-8.23],[s*2.44,12.38,-6.91],[s*1.52,10.34,-6.56],[s*.79,9.25,-6.9]],1.1,.64,10);
        curve(bone,[[s*5.41,12.23,-9.36],[s*3.35,10.17,-8.84],[s*1.31,9.06,-7.26]],.94,.73,10);
        orb(trim,s*4.36,18.01,-9.93,3.39,.92,1.31);
        curve(ivory,[[s*4.45,11.2,-10],[s*5.69,8.9,-7.62],[s*5.93,6.17,-5.14],[s*4.92,4.3,-3.4]],1.01,.08,10);
        const horn=[[s*5,19,-15],[s*11,24,-17],[s*16,27,-17],[s*19,34,-15],[s*16,39,-13]];
        curve(bone,horn,1.72,.135,11);
        for(let n=1;n<=3;n++){
          const a=horn[n];
          curve(trim,[a,[a[0]+s*4,a[1]+5,a[2]+.11],[a[0]+s*5,a[1]+10,a[2]+1]],1.14,.07,9);
        }
      }
      for(let n=-3;n<=3;n++){
        if(n===-2)continue;
        const x=n*.63;
        rod(ivory,[x,9.36,-7.07],[x*.86,8.1+.51*cos(n),-6.79],.39,.119);
      }
      if(near){
        for(const s of [-1,1]){
          const cheek=[[s*1.14,14.51,-7.14],[s*2.47,13.43,-7.79],[s*4.27,12.26,-8.37],[s*6.11,13.48,-9.61]];
          curve(ivory,cheek,.48,.81,9);
          curve(bone,[[0,19.53,-9.47],[s*2.3,18.76,-8.91],[s*4,17.92,-8.29],[s*6.26,17.73,-9.09]],.74,.49,8);
          for(let k=0;k<6;k++){
            const a=k*.28;
            curve(0xb58b63,[[s*(.45+a),18.71-a,-9.13],[s*(1.11+a),18.23-a,-8.77],[s*(1.42+a),17.95-a,-8.62]],.062,.018,4);
          }
        }
      }
      flush();
    }
    T.heritageView(p,game,parent,near,mobile,{space,panel,block:B,turn,drum,rod,orb,curve,wheel,flush,arch,rose,roofPeak,lancet,wall,trim,roof,mat,batch,sample});
    space();flush();
    T.wonderLandscape.landscape(p,near,mobile,(x,z)=>sample(x+p.x,z+p.z)-p.base,{panel,block:B,rod,flush});
    T.wonderCraft(p,game,parent,near,mobile,{space,panel,block:B,turn,drum,rod,orb,curve,wheel,flush,arch,mat,batch});
    if(j===12){crossing();gallery();citadel();apse();nave();walks();}
    if(j===6)skeleton();
    return mat;
  }
  T.monumentView=function(scene,game,mobile,sample=T.land){
    const cache=new Map(),eye={value:new G.Vector4()};
    function release(q){
      q.root.removeFromParent();
      q.root.traverse(m=>{if(m.isMesh)m.geometry.dispose();});
      q.mat.dispose();
    }
    return g=>{
      const e=game.trip;
      eye.value.set(g.x,(e.roof.y??game.map.floor(g.x,g.z))+.84,g.z,1);
      for(const p of W.front.list){
        const d=hypot(g.x-p.x,g.z-p.z+22);
        let q=cache.get(p);
        if(d>(e.flight?397:205)){
          if(q)q.root.visible=false;
          if(q&&d>435){release(q);cache.delete(p);}
          continue;
        }
        const near=d<(q?.near?(mobile?112:150):(mobile?93:128));
        if(!q||q.near!==near){
          if(q)release(q);
          const root=new G.Group();root.position.set(p.x,p.base,p.z);
          scene.add(root);q={root,near,mat:build(p,near,mobile,root,eye,game,sample)};
          cache.set(p,q);
        }
        q.root.visible=true;q.root.userData.step();
      }
    };
  };
})(globalThis.Trail,THREE);
