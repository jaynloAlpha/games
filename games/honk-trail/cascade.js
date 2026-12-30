// One static batch per outcrop. Each slab has its own outline, cut faces,
// bedding plane and a chipped bevel rather than an oval sitting on a sphere.
(function(T,G){
  'use strict';
  const {cos,sin,PI,pow,abs,max}=Math;
  T.crags=function(parent,winter,seed=0){
    const rnd=T.wild.random(151,seed,411),pos=[],rgb=[],idx=[];
    function slab(x,y,z,w,h,d,color,cap){
      const n=10,angle=rnd()*6.28,tilt=rnd()*.21-.105;
      const tint=new G.Color(color).convertSRGBToLinear(),top=new G.Color(cap||color).convertSRGBToLinear();
      const foot=pos.length/3;
      const edges=Array.from({length:n},(_,i)=>{
        const u=angle+PI*2*(i+rnd()*.28)/n;
        const bevel=a=>Math.sign(a)*pow(abs(a),.73);
        return [bevel(cos(u))*(.86+.12*rnd()),bevel(sin(u))*(.86+.12*rnd()),rnd()];
      });
      for(const [s,v,k] of [[.76,-1,.42],[1,-.59,.63],[.99,.53,.96],[.94,.79,1],[.76,.98,1.13],[.31,1.01,1.14]]){
        for(const [u,b,f] of edges){
          const r=s*(.954+.073*rnd()),shade=k*(.9+.14*f);
          pos.push(x+w*(u*r+.058*v),y+h*(v+tilt*u+(f-.5)*.122),z+d*(b*r+.036*v));
          const c=v>.91?top:tint;
          rgb.push(c.r*shade,c.g*shade,c.b*shade);
        }
      }
      for(let j=0;j<5;j++)for(let i=0;i<n;i++){
        const a=foot+n*j+i,b=foot+n*j+(i+1)%n;
        idx.push(a,a+n,b,b,a+n,b+n);
      }
      const topRow=foot+n*5;
      for(let i=1;i<n-1;i++)idx.push(topRow,topRow+i+1,topRow+i);
    }
    slab.finish=()=>{
      if(!idx.length)return;
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(rgb,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      const stone=new G.MeshLambertMaterial({vertexColors:true});
      stone.onBeforeCompile=s=>{
        s.uniforms.cragInk={value:T.pigment()};
        s.vertexShader='varying vec3 cut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=position;');
        s.fragmentShader='varying vec3 cut;uniform sampler2D cragInk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 q=cut.xz+vec2(.34,.67)*cut.y;
          vec3 grain=texture2D(cragInk,q*.41).rgb;
          float vein=fract(cut.y*3.11+.32*grain.b+.31*q.x);
          diffuseColor.rgb*=.84+.34*grain.g+.38*(grain.r-.5)-.14*smoothstep(.91,.99,vein);
          diffuseColor.rgb*=.68+.32*smoothstep(-.29,.34,cut.y+grain.r*.17);
        `);
      };
      const obj=new G.Mesh(geo,stone);obj.castShadow=obj.receiveShadow=true;parent.add(obj);
    };
    return slab;
  };

  // Streamlines start at the source, curl over the shelf, then accelerate
  // under gravity. All three strands share one clock, texture and draw.
  T.cascade=function(root,kit,mobile,winter,variant,bank,plant,motion,game,fixed){
    const random=T.wild.random(672+variant,431);
    const moss=winter?0xd4e9f8:0x819e40;
    const palette=winter?[0x575d73,0x747d91,0x868d9e]:[0x595c61,0x827b73,0x938b81];
    const icicle=winter?new G.CylinderGeometry(1,.035,1,7):null;
    for(const rock of T.wild.springRocks[variant]){
      const {x,y,z,w,h,d:depth,kind,side:d,tier:j}=rock;
      const tone=kind==='wall'?0:kind==='lip'?2:kind==='shelf'?(j+1)%3:1;
      bank(x,y,z,w,h,depth,palette[tone],j%2?palette[2]:moss);
      if(kind==='rim')plant(x*1.08,y+h-.07,z*1.08,.53);
      if(kind==='crest')plant(-.85,4.07,-5.38,.69);
      if(kind==='shelf'){
        if(j%2===0)plant(x+d*.27,y+.55,z+.45,.67+.24*random());
        if(j!==2&&j!==3)continue;
        if(winter)kit.mesh(fixed,kit.stone,0xd6ecfb,x,y+.45,z+.91,.55,.14,.34);
        for(let n=0;n<3;n++){
          const side=x+d*(n-1)*.27,h=y+.58,b=z+1.07+.093*cos(n);
          const length=.53+.58*random();
          if(winter){
            const r=.067+.042*random(),drop=length*(n===1?.92:.68);
            const fang=kit.mesh(fixed,icicle,n===1?0xb6dfed:0xc9e8f1,side,y+.45-drop*.5,z+1.09+.032*cos(n),r,drop,r);
            fang.rotation.z=.052*cos(j*n);
          }else{
            for(let t=0;t<6;t++){
              const f=t/5;
              const leaf=kit.mesh(fixed,kit.stone,t<2?0x7da83b:t%2?0x377047:0x528934,
                side+.093*sin(t*2.49),h-length*f,b-.24*(1-f)**4,.16-f*.067,.17-f*.038,.083);
              leaf.rotation.z=.66*sin(t*2.49);
            }
          }
        }
      }
    }
    for(const d of [-1,1]){
      for(let i=0;i<7;i++){
        const u=d*(1.14+random()*.82),v=-1.46-random()*.76;
        bank(u,-.29+random()*.15,v,.14+random()*.33,.12+random()*.27,.36,palette[i%3],i%4?null:moss);
      }
    }
    for(let i=0;i<4;i++)bank((i-1.5)*.57,3.22,-3.26,.46,.29,.51,palette[i%3]);
    T.runoff(root,mobile,variant,motion,game,random);
  };
  // Shared hydraulic profile for the springs and the high mill sluice.
  T.runoff=function(root,mobile,variant,motion,game,random){
    const ink={value:T.pigment()},clock={value:0},rain={value:0};
    const geo=new G.BufferGeometry(),xyz=[],uv=[],idx=[];
    const lanes=variant===4?[[0,.318,.014]]:variant===3?[[-1.04,.49,.03],[-.23,.36,.18],[.43,.31,.08],[1.07,.42,.15]]:
      variant===1?[[-.84,.21,.035],[.15,.72,.12],[1.09,.084,-.07]]:
      variant===2?[[-.78,.32,.13],[-.11,.29,.058],[.63,.4,.06]]:
        [[-.79,.24,-.04],[-.04,.46,.16],[.76,.28,.018]];
    for(const [cx,width,offset] of lanes){
      const start=xyz.length/3,N=mobile?9:15,M=mobile?17:25;
      for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
        const v=j/M,u=i/N,k=max(0,(v-.28)/.72),a=u*2-1;
        const x=cx+a*width*(1+.17*k+.072*sin(7*v+cx))+.036*sin(cx*8+v*3);
        const pleat=sin(x*16+v*1.24)*.034+.022*cos(x*27+v*4);
        const y=3.61-.037*v-4.09*k*k+pleat*(1-k);
        const z=-5.24+2.35*Math.min(v/.28,1)+k*(1.27+offset)+pleat*(1+1.24*k);
        xyz.push(x,y,z);uv.push(u,v);
        const m=start+j*(N+1)+i;
        if(j<M&&i<N)idx.push(m,m+N+1,m+1,m+1,m+N+1,m+N+2);
      }
    }
    geo.setAttribute('position',new G.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new G.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const water=new G.MeshLambertMaterial({side:G.DoubleSide});
    water.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{runoff:clock,rillInk:ink,swell:rain});
      s.vertexShader='uniform float runoff,swell;varying vec3 creek;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        creek=vec3(uv,position.x);
        float air=smoothstep(.26,.94,uv.y);
        transformed.x+=air*(.036+.021*swell)*sin(uv.y*15.-runoff*7.+position.x*9.);
        transformed.z+=air*(.031*sin(uv.y*22.-runoff*11.+position.x*13.)+.086*swell);
      `);
      s.fragmentShader='uniform float runoff,swell;uniform sampler2D rillInk;varying vec3 creek;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float v=creek.y,edge=abs(2.*creek.x-1.);
        vec2 uv=vec2(creek.z*.68,(v-runoff*.63)*.41);
        vec3 m=texture2D(rillInk,uv).rgb;
        vec3 d=texture2D(rillInk,uv*vec2(3.7,2.)+vec2(m.r*.053,-runoff*.31)).rgb;
        float streak=.55*m.g+.45*d.r;
        float aerate=smoothstep(.59,.76,streak)+.47*smoothstep(.73,1.,edge+.17*d.g);
        aerate+=.67*smoothstep(.78,1.,v+.21*(m.r-.5))+.31*d.g*(1.-smoothstep(.01,.064,abs(v-.28+.052*(d.r-.5))));
        vec3 aqua=mix(vec3(.009,.185,.276),vec3(.21,.76,.77),clamp(.22+2.65*(streak-.38),0.,1.));
        diffuseColor.rgb=mix(aqua,vec3(.84,.99,1.),clamp(aerate+.05*swell,0.,1.));
      `);
    };
    const curtain=new G.Mesh(geo,water);curtain.receiveShadow=true;root.add(curtain);
    if(variant===4){
      // The mill's side chute ends in the moving buckets, above the pool.
      motion.push(t=>{clock.value=t;rain.value=game.street?.rain||0;});
      return;
    }
    // Broken crests spread over the real pool. The centre stirs faster
    // than the perimeter, with slower eddies breaking up the returning wave.
    const foam=new G.MeshBasicMaterial({transparent:true,depthWrite:false});
    foam.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{runoff:clock,rillInk:ink});
      s.vertexShader='varying vec2 eddy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\neddy=position.xy;');
      s.fragmentShader='varying vec2 eddy;uniform float runoff;uniform sampler2D rillInk;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=eddy*vec2(.53,.97);
        vec3 a=texture2D(rillInk,p*.77+vec2(.07,.21)*runoff).rgb;
        vec3 b=texture2D(rillInk,eddy*1.51+vec2(-.08,.3)*runoff+.21*a.rg).rgb;
        float radius=length(p)+.26*(a.r-.5)+.14*(b.r-.5);
        float ring=fract(radius*2.33-.75*runoff);
        float crest=smoothstep(.81,.96,ring)*(1.-smoothstep(.98,1.,ring));
        float froth=1.-smoothstep(.23,.72,radius+.35*(b.g-.55));
        diffuseColor.rgb=mix(vec3(.22,.82,.79),vec3(.94,1.,.96),smoothstep(.26,.65,b.r+.24*crest));
        diffuseColor.a=(1.-smoothstep(.49,1.18,radius))*(.24+.6*crest+.76*froth)*smoothstep(.2,.49,b.g);
      `);
    };
    const pool=new G.Mesh(new G.PlaneGeometry(5,2.68),foam);
    pool.rotation.x=-PI/2;pool.position.set(0,-.287,-1.49);root.add(pool);
    // A soft, shallow veil just above the impact, depth-tested against
    // the bird and the banks. One plane faces the lens from either bank.
    const mist=new G.Mesh(new G.PlaneGeometry(3.57,1.48),new G.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{ink,clock},
      vertexShader:`varying vec2 v;
        void main(){v=uv;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy;gl_Position=projectionMatrix*q;}`,
      fragmentShader:`varying vec2 v;uniform sampler2D ink;uniform float clock;
        void main(){
          float grain=texture2D(ink,v*.73-vec2(.04,.23)*clock).g;
          float d=length((v-.5)*vec2(1.9,2.3))+.5*(grain-.5);
          gl_FragColor=vec4(.65,.91,.93,.36*(1.-smoothstep(.09,.94,d)));
          #include <encodings_fragment>
        }`
    }));
    mist.position.set(0,.13,-1.18);root.add(mist);
    // Local spray uses one instanced draw. No extra lights or offscreen passes.
    const count=mobile?30:64,dummy=new G.Object3D();
    const spray=new G.InstancedMesh(new G.IcosahedronGeometry(1,0),
      new G.MeshBasicMaterial({color:0xc3eeed,transparent:true,opacity:.7,depthWrite:false}),count);
    root.add(spray);spray.frustumCulled=false;
    const flecks=Array.from({length:count},()=>[random()*2-1,random(),random(),random()]);
    let last=-1;
    motion.push(t=>{
      clock.value=t;rain.value=game.street?.rain||0;
      if(t>last&&t-last<(mobile?.054:.029))return;
      last=t;
      for(let i=0;i<count;i++){
        const [x,b,c,d]=flecks[i],u=(t*(.98+.79*c)+b)%1,r=(.011+d*.045)*sin(PI*u);
        dummy.position.set(x*(1.13+.43*u),-.29+4*u*(1-u)*(.16+.56*d),-1.69+u*(.28+.67*b));
        dummy.scale.set(r,r*(1+1.9*abs(.5-u)),r);dummy.rotation.z=x*(u-.5);dummy.updateMatrix();
        spray.setMatrixAt(i,dummy.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    });
  };
})(globalThis.Trail,THREE);
