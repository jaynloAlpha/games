// Cutaway grottoes. Build each vault lazily, batch masonry and keep
// only hinges, water, signals and instruments alive between frames.
(function(T,G){
  'use strict';
  const {sin,cos,PI,max,min,hypot,abs}=Math,TAU=PI*2;
  const gold=0xf4b24e,red=0xb14935,bronze=0xab643b,ink=0x292e41,wood=0x98583b,ivory=0xffe5ad;

  // Rock, ledge, paving, water, glow and lichen.
  const colors=[
    [0x234257,0x577888,0x8cabb2,0x126686,0x58f6e5,0x439877],
    [0x403355,0x796188,0xac8da1,0x452656,0xff9ebf,0xb85d85],
    [0x293f41,0x587268,0xa3b87b,0x184945,0xbcfa7a,0x5a9e48]
  ];
  T.caveView=function(scene,game,renderer,cam,hero,head,low,kit){
    const {goose:g,cave:c}=game,materials=new Map();
    const box=new G.BoxGeometry(),stone=new G.SphereGeometry(1,8,5),sphere=new G.SphereGeometry(1,12,8);
    const disc=new G.CylinderGeometry(1,1,1,32),column=new G.CylinderGeometry(.86,1,1,9);
    const prism=new G.CylinderGeometry(.04,1,1,5),torus=new G.TorusGeometry(1,.089,6,32);
    function add(o,m,x,y,z,w=1,h=1,d=1){
      m.position.set(x,y,z);m.scale.set(w,h,d);o.add(m);return m;
    }
    const group=(o,x=0,y=0,z=0)=>add(o,new G.Group(),x,y,z);
    function mesh(o,geo,color,x,y,z,w,h,d,lit=false){
      const key=lit?~color:color;
      if(!materials.has(key)){
        const paint=new G.Color(color).convertSRGBToLinear();
        materials.set(key,lit?new G.MeshBasicMaterial({color:paint}):new G.MeshLambertMaterial({color:paint}));
      }
      const m=add(o,new G.Mesh(geo,materials.get(key)),x,y,z,w,h,d);
      m.castShadow=m.receiveShadow=!lit;return m;
    }
    const oval=(o,k,x,y,z,w,h,d,lit=false)=>mesh(o,sphere,k,x,y,z,w,h,d,lit);
    const bar=(o,k,x,y,z,w,h,d)=>mesh(o,box,k,x,y,z,w,h,d);
    const ring=(o,k,y,r)=>{const m=mesh(o,torus,k,0,y,0,r,r,r);m.rotation.x=PI/2;return m;};
    const disk=(o,k,y,r,h)=>mesh(o,disc,k,0,y,0,r,h,r);
    function crystal(o,x,y,z,k,h){
      for(let j=-1;j<=1;j++){
        const a=group(o,x+j*.18,y,z+.09*j),s=h*(1-.44*Math.abs(j));
        a.rotation.z=-j*.39;
        mesh(a,column,k,0,s*.35,0,.165,s*.7,.165);
        mesh(a,prism,k,0,s*.85,0,.14,s*.33,.14);
      }
    }
    function lantern(o,x,y,z,k){
      const a=group(o,x,y,z);
      mesh(a,column,ink,0,.4,0,.14,.8,.14);
      disk(a,bronze,.8,.25,.11);
      oval(a,k,0,1.06,0,.19,.31,.19,true);
      mesh(a,prism,gold,0,1.41,0,.28,.26,.28);
    }
    function arch(o,k,h=2.6){
      for(const j of [-1,1]){
        const a=group(o,j*1.4,0,0);
        mesh(a,column,k,0,h*.46,0,.28,h,.28);
        disk(a,bronze,.23,.37,.45);disk(a,gold,h-.18,.36,.13);
      }
      for(let i=-3;i<=3;i++){
        const b=bar(o,k,i*.47,h+.26-.052*i*i,0,.49,.62,.63);
        b.rotation.z=-i*.19;
      }
      bar(o,gold,0,h+.31,.34,.42,.42,.16).rotation.z=.785;
    }
    function mouth(p){
      const o=group(scene,p.x,T.floor(p.x,p.z)-.05,p.z-1.56);
      const [,wall,,,gem,moss]=colors[p.i];
      oval(o,0x070d13,0,.4,-.45,1.75,2.54,.82);
      for(let a=-4;a<=4;a++){
        const u=a*.54;
        oval(o,wall,u,-.036,1.76+.4*sin(7*a),.6,.127,.48);
        for(let j=0;j<5;j++){
          const x=u+.16*sin(a+j),y=3.42-.19*Math.abs(a)-.22*j;
          oval(o,moss,x,y,-.43+.114*j,.21,.17,.164).rotation.z=a+j;
        }
      }
      for(let j=0;j<17;j++){
        const a=TAU*j/17,x=sin(a)*2.47,z=cos(a)*1.45-1.45;
        if(z>-.92&&Math.abs(x)<1.8)continue;
        const h=2+.49*sin(j*13.7);
        mesh(o,stone,wall,x,.05,z,1.42,h,1.32).rotation.y=j;
        mesh(o,stone,moss,x,h*.79,z,1.19,.56,1.13);
      }
      mesh(o,stone,wall,0,1.52,-1.94,3,2.17,2.2);
      mesh(o,stone,moss,0,3.34,-1.94,2.32,.58,1.83);
      arch(o,wall);
      for(const j of [-1,1]){
        lantern(o,j*1.65,0,.79,gem);crystal(o,2.34*j,.24,.97,gem,1.24);
      }
      T.bakeScenery(o);return o;
    }
    const mouths=c.sites.map(mouth);
    function bed(p){
      const o=group(scene,p.x,T.floor(p.x,p.z),p.z),leaves=group(o),bloom=group(o),pods=group(o);
      for(let j=0;j<7;j++){
        const x=.45*sin(j*2.45),z=.36*cos(j*2.45),y=.31+.11*sin(j*8);
        const stem=group(leaves,x,0,z);
        mesh(stem,column,0x478338,0,y/2,0,.027,y,.027);
        for(const d of [-1,1])oval(stem,0x91b83a,.11*d,.15,0,.08,.21,.07).rotation.z=-d;
        const flower=group(bloom,x,y,z);
        for(let i=0;i<5;i++)oval(flower,[ivory,0xff9085,0xd9baff][p.i%3],sin(i*1.257)*.088,0,cos(i*1.257)*.088,.07,.066,.07);
        oval(flower,gold,0,.035,0,.061,.05,.061);
        oval(pods,0xe76a38,x,y,z,.108,.124,.108);
      }
      [leaves,bloom,pods].forEach(T.bakeScenery);
      return {p,o,leaves,bloom,pods};
    }
    const beds=game.eco.beds.map(bed);
    function outside(t){
      mouths.forEach((o,i)=>{
        o.visible=T.dist(g,c.sites[i])<53;
        relics[i].visible=c.done(i);
      });
      garden.visible=c.done(2);
      relics[0].rotation.z=-t*.74;
      relics[1].rotation.z=sin(t*2.6)*.22;
      if(c.done(1)&&T.dist(g,c.sites[1])<8&&g.honk>.5&&t-lastReply>1.8){
        lastReply=t;HonkSound.petal1();
      }
      for(const {p,o,leaves,bloom,pods} of beds){
        o.visible=T.dist(p,g)<24;if(!o.visible)continue;
        o.scale.y=(.78+.22*p.water)*(1-.78*p.damage);
        o.rotation.z=.063*sin(t*2+p.i)+.39*p.damage;
        bloom.visible=p.open>.03&&p.fruit<.75;bloom.scale.set(p.open,.95,p.open);
        pods.visible=p.fruit>.12;pods.scale.set(p.fruit,1,p.fruit);
        leaves.scale.x=1+.42*p.seed;
      }
    }
    const vault=new G.Scene(),ambient=new G.HemisphereLight(0xb6d6ff,0x9783b3,.55);
    const sun=new G.DirectionalLight(0xffe3b7,.62),lamp=new G.PointLight(0xffd899,.65,8,1.52);
    sun.castShadow=true;sun.shadow.mapSize.setScalar(low?512:1024);
    Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.2,far:47});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.033;sun.shadow.bias=-.00045;
    vault.add(ambient,sun,sun.target,lamp);
    let lastReply=-2;
    const caches=[],follow=T.cameraFollow();
    let prev,root,updates;
    // All library pieces share their pivot, pigment and geometry between visits.
    const pigment=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    function part(root,id,x=0,y=0,z=0,k=1){
      const m=add(root,new G.Mesh(kit.getObjectByName(id).geometry,pigment),x,y,z,k,k,k);
      m.castShadow=m.receiveShadow=true;return m;
    }
    function pole(o,a,b,r,col,r2=r){
      const v=new G.Vector3(...b).sub(new G.Vector3(...a));
      const m=mesh(o,column,col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),r2);
      m.quaternion.setFromUnitVectors(new G.Vector3(0,1,0),v.normalize());return m;
    }
    const outsidePaint=pigment.clone();
    const relics=mouths.map((o,i)=>part(o,['PaddleWheel','TempleBell','Petal'][i],i?0:-2.6,i===1?3.07:1.58,.33,i===1?.42:.6));
    const garden=group(mouths[2],0,1.58,.33);
    for(let j=0;j<7;j++)part(garden,'Petal',0,0,0,.77).rotation.z=j*TAU/7;
    for(const o of mouths)o.traverse(m=>{if(m.material===pigment)m.material=outsidePaint;});
    const soot=new G.Vector3();
    // A perforated cutaway on the camera side of the bird only. No wall popping.
    function cutaway(m){
      if(m.userData.cut)return;
      m.userData.cut=true;
      const old=m.onBeforeCompile;
      m.onBeforeCompile=function(shader,renderer){
        old.call(this,shader,renderer);
        shader.uniforms.birdEye={value:soot};
        shader.vertexShader='varying vec3 cavernEye;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\ncavernEye=mvPosition.xyz;');
        shader.fragmentShader='varying vec3 cavernEye;uniform vec3 birdEye;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          if(cavernEye.z > birdEye.z+.56){
            float r=length((cavernEye.xy*birdEye.z/cavernEye.z-birdEye.xy)*vec2(1.,.83));
            float dither=fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)));
            if(dither>.16+.84*smoothstep(.73,1.49,r))discard;
          }`);
      };
      m.customProgramCacheKey=()=>old.toString()+'ruin';
    }
    function instances(root){
      root.updateWorldMatrix(true,true);
      const inv=root.matrixWorld.clone().invert(),sets=new Map();
      root.traverse(m=>{
        if(m.material!==pigment)return;
        if(!sets.has(m.geometry))sets.set(m.geometry,[]);
        sets.get(m.geometry).push(m);
      });
      for(const [geo,list] of sets){
        if(list.length<2)continue;
        const batch=new G.InstancedMesh(geo,pigment,list.length);
        batch.castShadow=batch.receiveShadow=true;
        list.forEach((m,j)=>{batch.setMatrixAt(j,m.matrixWorld.clone().premultiply(inv));m.removeFromParent();});
        root.add(batch);
      }
    }
    // Give paving and cliff faces a fine mineral grain independent of scale.
    function mineral(batch){
      const m=batch.children.find(x=>x.isMesh&&x.material!==pigment&&x.material.vertexColors);
      if(!m)return;
      m.material.onBeforeCompile=sh=>{
        sh.vertexShader='varying vec3 vRock;\n'+sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n vRock=position;');
        sh.fragmentShader='varying vec3 vRock;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 q=vRock.xz+vec2(.59,.37)*vRock.y;
          float mottled=sin(q.x*4.3+q.y*1.3)*sin(q.y*7.35)+sin(q.y*12.6+q.x*8.4)*.54;
          vec2 a=fract(floor(q*58.)*vec2(.1031,.11379));
          a+=dot(a,a.yx+19.19);
          float fleck=fract((a.x+a.y)*a.x);
          diffuseColor.rgb*=.83+.084*mottled+.18*fleck;
        `);
      };
    }
    function channel(clock,deep,gem){
      return new G.ShaderMaterial({transparent:true,depthWrite:false,
        uniforms:{flow:clock,deep:{value:new G.Color(deep).convertSRGBToLinear()},
          lit:{value:new G.Color(gem).convertSRGBToLinear()}},
        vertexShader:`varying vec2 space;
        void main(){space=(modelMatrix*vec4(position,1.)).xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform float flow;uniform vec3 deep,lit;varying vec2 space;
        void main(){
          vec2 p=space*vec2(2.5,6.7);
          p.x+=flow*.54+sin(p.y*.74+p.x*.3)*.52;
          float wave=sin(p.y+sin(p.x*.63)+.5*sin(p.y+flow*.34))*.5+.5;
          float foam=pow(wave,12.)*smoothstep(.61,.98,sin(p.x*.73+cos(p.y*.57)+flow*.57));
          float v=sin(p.x*.61+sin(p.y*1.42))*sin(p.y*.67-p.x*.4);
          vec3 color=deep*(.53+.28*wave+.16*v)+lit*(.028*wave+.21*foam);
          gl_FragColor=vec4(color,.77);
          #include <encodings_fragment>
        }`
      });
    }
    function build(i){
      const [rock,wall,paving,deep,gem,leaf]=colors[i],rand=T.wild.random(67,33,i+8);
      const o=group(vault),solid=group(o),animate=[];
      const rise=q=>c.elevation(q);
      const hall=id=>c.nodes[id];
      const cliff='Strata'+i;
      const strata=(x,y,z,w,h,d)=>{
        const m=part(solid,cliff,x,y,z);m.scale.set(w,h/2.12,d);m.rotation.y=rand()*.52;return m;
      };
      // Broken ridges and recessed side aisles keep the ceiling out of the camera.
      for(let j=0;j<(low?37:59);j++){
        const a=TAU*j/(low?37:59),r=1+rand()*.18;
        const x=sin(a)*r*28,z=cos(a)*r*20-10;
        strata(x,-14,z,2.7+rand()*3,14+rand()*12,2.9+rand()*2.4);
        if(j%4===0)strata(x*.91,-14,z*.91-1,2,12+rand()*6,2);
      }
      if(!i){
        const water=bar(o,deep,0,-1.32,-11,130,.21,122);
        const clock={value:0};
        water.material=channel(clock,deep,gem);
        animate.push(t=>{water.position.y=c.water+.022*sin(t*1.6);clock.value=t*1.12;});
      }
      function fern(parent,x,y,z,k){
        for(let n=0;n<(low?2:4);n++){
          const m=part(parent,'Frond',x,y,z,k*(.37+rand()*.23));
          m.rotation.order='YXZ';m.rotation.y=n*1.81+x;m.rotation.x=.6+rand()*.81;
        }
      }
      function deck(q){
        const {x,z,w,d,h}=q;
        if(q.style==='pool'){
          bar(solid,0x655643,x,-2.16,z,2*w,.55,2*d);
          return;
        }
        const a=group(solid,x,h,z),timber=q.style==='timber';
        const tint=[0xa5b5b1,0xb89b95,0xb3b479][i];
        const footprint=[[w-.64,d],[-w+.64,d],[-w,d-.64],[-w,-d+.64],[-w+.64,-d],[w-.64,-d],[w,-d+.64],[w,d-.64]];
        const shape=new G.Shape(footprint.map(([u,v])=>new G.Vector2(u,-v)));
        const floor=new G.ExtrudeGeometry(shape,{depth:.45,bevelThickness:.05,bevelSize:.07,bevelSegments:2});
        const slab=mesh(a,floor,timber?0x774128:wall,0,-.53,0,1,1,1);
        slab.rotation.x=-PI/2;
        if(!timber){
          bar(a,rock,0,-6.56,0,w*1.82,12.2,d*1.82);
          for(const u of [-1,1])for(const v of [-1,1])
            strata(x+u*(w-1.01),h-11.4,z+v*(d-.84),1.16,10.95,1.03);
        }else{
          for(const u of [-1,1])for(const v of [-1,1]){
            bar(a,wood,u*(w-.55),-6.4,v*(d-.48),.41,12.7,.41);
            pole(a,[u*(w-.55),-3,v*(d-.48)],[0,-.46,v*(d-.48)],.15,bronze);
          }
        }
        const rows=Math.ceil(2*d/(timber?.48:.9));
        for(let j=0;j<rows;j++){
          const len=2*d/rows,cz=-d+(j+.5)*len,end=w-max(0,abs(cz)+len/2-d+.64);
          const n=timber?1:4+(j%2);
          for(let b=0;b<n;b++){
            const cx=-end+2*end*(b+.5)/n;
            bar(a,timber?[0xb57442,0xc18753,0xad7141][j%3]:[paving,tint,paving,[0x7e9fa8,0xa58286,0x96a778][i]][Math.floor(rand()*4)],cx,-.061,cz,2*end/n-.024,.12,len-.02);
          }
        }
        for(const u of [-1,1])for(const v of [-1,1]){
          const ax=(w-.56)*u,az=(d-.53)*v;
          if(v<0&&u<0)lantern(a,ax,0,az,0xffda71);
          else if(!timber||i===2)fern(a,ax,0,az,.86);
          else{bar(a,wood,ax,.26,az,.32,.82,.32);bar(a,gold,ax,.5,az,.34,.09,.34);}
          for(let j=0;j<(low?3:6);j++)oval(a,j%3?wall:leaf,ax-u*rand(),.03,az-v*rand(),.14,.06,.11);
        }
        if(q.id==='V'||q.id==='H'&&!i){
          const r=q.id==='V'?1.78:2.25;
          ring(a,bronze,.012,r).scale.set(r,r,.102);
          for(let j=0;j<12;j++){
            const b=j*PI/6;
            bar(a,j%3?bronze:gold,r*sin(b),.025,r*cos(b),.14,.04,.32).rotation.y=b;
          }
        }
      }
      for(const q of c.rooms)deck(q);
      // Natural shelves between the engineered platforms. Stop below the
      // walkable surface, leaving the actual paths and their edges legible.
      for(const q of c.rooms){
        if(q.style==='pool'||q.style==='timber')continue;
        for(const side of [-1,1]){
          const x=q.x+side*(q.w-.1),z=q.z-q.d+.36;
          const y=q.h-.6-rand()*.75;
          strata(x,-11,z,1.12+rand()*.78,11+y,1.47);
          if(i===2){
            fern(solid,x,y,z,1.74);
            for(let j=0;j<5;j++)oval(solid,j%2?0x72a45a:leaf,x+.69*sin(j*3),y-.13,z+cos(j*2)*.54,.53,.34,.56);
          }else if(rand()<.67)crystal(solid,x,y,z,gem,.63+rand()*.89);
        }
      }
      function bridge(k){
        const {a,b,ux,uz,start,end,width,type}=k,span=end-start+.24,mid=(start+end)*.5;
        const x=a.x+ux*mid,z=a.z+uz*mid;
        if(type==='channel'){
          bar(solid,0x74654f,x,-2.19,z,span+.16,.59,width*2);
          const arch=part(solid,'Aqueduct',0,1.11,z,1.27);
          arch.rotation.y=PI*.5;return;
        }
        const moving=type!=='walk'||a.style==='pool'||b.style==='pool';
        const base=group(moving?o:solid,x,0,z);base.rotation.y=k.yaw;
        const ramp=group(base),vine=type==='vine',draw=type==='drawbridge';
        const plank=(parent,len)=>{
          const masonry=!i&&a.style!=='timber'&&b.style!=='timber';
          const n=Math.ceil(len/(masonry?.61:.4));
          for(let j=0;j<n;j++){
            const color=masonry?[wall,paving][j%2]:i===1?[0xa55535,0xad6945,0x965434][j%3]:[0xbc804e,0xbb7548,0xd49454][j%3];
            bar(parent,color,0,masonry?-.197:-.102,(j+.5)*len/n,width*2+.09*rand(),masonry?.39:.19,len/n-.021);
          }
          for(const u of [-1,1]){
            const ax=u*(width-.06),size=masonry?.25:.15;
            bar(parent,masonry?rock:wood,ax,-.19,len/2,.17,.29,len);
            for(let j=0;j<=2;j++){
              const at=.15+(len-.3)*j/2;
              bar(parent,masonry?rock:[wood,red,0x587438][i],ax,.27,at,size,.88,size);
              bar(parent,brassTone,ax,.59,at,size+.02,.057,size+.02);
            }
            bar(parent,masonry?wall:i===1?red:0xc59b65,ax,.49,len/2,.102,.102,len-.19);
            if(i===1)bar(parent,red,ax,.2,len/2,.069,.081,len-.19);
          }
        };
        const halves=[],gusts=[];
        if(draw){
          for(const u of [-1,1]){
            const hinge=group(ramp,0,0,span*u*.5);hinge.rotation.y=u>0?PI:0;
            const half=group(hinge);plank(half,span*.5);T.bakeScenery(half);halves.push(half);
          }
        }else if(type==='draft'){
          for(let j=0;j<(low?8:14);j++){
            const fleck=oval(base,ivory,0,0,0,.025,.31,.025,true);
            gusts.push(fleck);
          }
        }else if(vine){
          for(let n=-2;n<=2;n++){
            for(let j=0;j<8;j++){
              const at=step=>[n*.46+.078*sin(step*2+n),-.18+.054*sin(step+n),span*step/8];
              pole(ramp,at(j),at(j+1),.163,n%2?0x698d32:0x588240);
              if(abs(n)===2&&j%2===0)fern(ramp,...at(j),.84);
            }
          }
          ramp.position.z=-span*.5;
          // Fronds have their own pivot for each growing span.
          T.bakeScenery(ramp);
        }else{
          plank(group(ramp,0,0,-span*.5),span);
          if(moving)T.bakeScenery(ramp);
        }
        function align(t){
          const dh=rise(b)-rise(a);
          base.position.y=(rise(a)+rise(b))*.5;
          ramp.rotation.x=-Math.atan2(dh,span);
          ramp.scale.z=hypot(span,dh)/span;
          if(draw){
            halves.forEach((half,j)=>{
              const diff=c.call?c.call.t-(j?c.call.right:c.call.left)*.47:-1;
              const twitch=diff>=0&&diff<.68&&(j?c.call.clear:c.call.live)?sin(diff*PI/.68):0;
              half.rotation.x=1.18*(1-c.lift)*(1-.65*twitch);
            });
          }else{
            if(type==='draft'){
              for(const [j,f] of gusts.entries()){
                const v=(t*.67+j*.382)%1;
                f.visible=c.state.up||c.state.open;
                f.position.set(sin(j*3.72+t)*.87,v*6-3,cos(j*2.71)*span*.42);
                f.scale.y=.39*sin(PI*v);
              }
            }else if(vine){
              ramp.visible=c.lift>.01;
              ramp.position.y=-dh*.5;
              ramp.scale.z*=max(.001,c.lift);
            }else ramp.visible=k.open();
          }
        }
        align(0);if(moving)animate.push(align);
        if(!['walk','ramp','channel','draft','drawbridge','vine'].includes(type)){
          // Every closed gallery has a fixed sill, anchored to its bank.
          // Bars retract into the sill. Pool gates track the local waterline.
          for(const side of [-1,1]){
            const bank=side<0?a:b;
            const stop=group(base,0,0,side*(span*.5-.16));
            for(const u of [-1,1]){
              bar(stop,wood,u*width,.38,0,.22,1.7,.28);
              bar(stop,brassTone,u*width,1.13,0,.26,.11,.31);
            }
            bar(stop,ironTone,0,-.12,0,width*2+.26,.27,.31);
            T.bakeScenery(stop);
            const rail=group(stop);
            for(let j=-2;j<=2;j++)bar(rail,ironTone,j*.35*width,.56,0,.084,1.18,.08);
            bar(rail,bronze,0,1.1,0,width*2,.16,.14);
            T.bakeScenery(rail);
            animate.push((t,dt,reset)=>{
              stop.position.y=rise(bank)-base.position.y;
              const target=k.open()?.001:1;
              rail.scale.y+=(target-rail.scale.y)*(reset?1:1-Math.exp(-dt*9));
              rail.visible=rail.scale.y>.009;
            });
          }
        }
      }
      const brassTone=0xf5bb54,ironTone=0x384452;
      for(const k of c.edges)bridge(k);
      const active=(p)=>c.last?.id===p.id?c.pulse:0;
      // Moving assemblies: model origins are the actual axle, hinge and stem.
      for(const p of c.props){
        const q=hall(p.room),a=group(o,p.x,rise(q),p.z);
        if(q.style==='pool')animate.push(()=>a.position.y=rise(q));
        if(p.kind==='chest'){
          const main=p.id==='vault',k=main?1.28:.83;
          a.scale.setScalar(k);part(a,'Coffer');
          const lid=part(a,'CofferLid',0,.65,-.5);
          const shape=main?T.caveGifts[i]:T.caveRelics[4*i+Number(p.id.at(-1))].shape;
          const jewel=part(a,shape,0,0,0,main?1.61:1.81);
          const glow=oval(a,0xffdc81,0,.64,.512,.53,.035,.028,true);
          const rays=group(a);
          for(let j=0;j<9;j++)oval(rays,j%2?gold:ivory,0,0,0,.047,.1,.047,true);
          animate.push(t=>{
            const old=c.collected(p),age=c.box?.id===p.id?c.opening:0;
            lid.rotation.x=-(age?T.unlatch(age).lid:old?1.94:0);
            glow.visible=!old;glow.scale.x=.52+.04*sin(4*t);
            const m=game.feedback?.active;
            const show=m&&c.box===p&&(main?m.kind==='gift':m.kind==='coffer'||m.kind==='museum');
            const fade=show?m.weight*(1-T.smooth(.5,.86,m.age/m.duration)):1;
            jewel.visible=rays.visible=age>.47||!!show&&fade>.03;
            if(age||show){
              jewel.scale.setScalar((main?1.61:1.81)*fade);
              const time=show?m.age+.72:age;
              jewel.rotation.y=(time-1.01)*3.1;jewel.position.y=.75+T.smooth(.47,1,time)*1.34+.07*sin(time*6);
              rays.children.forEach((m,j)=>m.position.set(sin(3*j)*min(time,1.25)*fade,1+.93*min(time,1.25)+sin(time*4+j)*.37,cos(3*j)*min(time,1.25)*fade));
            }
          });
          continue;
        }
        const spot=oval(a,gold,0,1,0,.068,.094,.068,true);
        animate.push(t=>{
          spot.visible=c.available(p)&&T.dist(g,p)<6.7;
          spot.position.y=p.h+.38+.061*sin(3*t);
        });
        if(p.kind==='exit'||p.kind==='home'||p.kind==='slide'||p.kind==='side'){
          const door=group(a);
          if(p.kind==='exit'){
            for(const side of [-1,1]){
              bar(door,wood,1.36*side,.63,.47,.26,1.36,.25);
              lantern(door,1.36*side,1.12,.47,0xffd879);
            }
            for(let j=0;j<3;j++)bar(door,bronze,0,-j*.12,.37+j*.34,2.68,.14,.39);
          }else{
            for(let j=0;j<4;j++)ring(door,j%2?gem:gold,j*.19,.47+j*.064);
            animate.push(t=>{door.visible=c.available(p);door.rotation.y=t;door.scale.y=.9+.24*sin(t*3);});
          }
        }else if(p.kind==='aqueduct'||p.kind==='valve'||p.kind==='fork'||p.kind==='inlet'){
          for(let j=0;j<3;j++)disk(a,[wall,bronze,wood][j],.14+.22*j,.72-.155*j,.25);
          const crank=part(a,'Crank',0,.94,.16,.86);
          crank.rotation.x=-.44;
          animate.push(()=>crank.rotation.z=(p.kind==='fork'?+c.state.loop:p.kind==='inlet'?+c.state.drain:c.state.level)*1.91+active(p)*3);
          if(!i&&p.kind==='valve'){
            bar(a,ink,1.06,.91,0,.16,1.98,.21);
            for(let j=0;j<3;j++){
              const flag=bar(a,gold,1.19,.52*j+.48,0,.33,.074,.22);
              animate.push(()=>flag.scale.x=c.state.level===j?.76:.25);
            }
          }
        }else if(p.kind==='rope'){
          const post=group(o,p.x,-2.11,p.z);
          bar(post,wood,0,.41,0,.24,1.1,.24);
          for(let j=0;j<4;j++)ring(post,ivory,.61+j*.07,.19);
          const cord=pole(post,[0,.73,0],[1,1,1],.047,ivory);
          animate.push(()=>{
            cord.visible=!c.state.free;
            const v=new G.Vector3(-6-p.x-1.46,max(-1.55,c.water)+1.94,-11.41-p.z);
            cord.position.copy(v).multiplyScalar(.5);cord.position.y+=.73;
            cord.scale.y=v.length();cord.quaternion.setFromUnitVectors(new G.Vector3(0,1,0),v.normalize());
          });
        }else if(p.kind==='shake'||p.kind==='glide'||p.kind==='down'){
          const takeoff=p.kind!=='shake',swirl=group(a),n=takeoff?5:7;
          for(let j=0;j<n;j++){
            const blade=group(swirl);blade.rotation.y=j*TAU/n;
            const m=part(blade,takeoff?'Frond':'Petal',0,.04,0,.54);
            m.rotation.x=1.6;m.rotation.z=takeoff?.37:.09;
          }
          oval(a,takeoff?leaf:gold,0,.127,0,.26,.14,.26);
          if(takeoff)animate.push((t,dt)=>{
            if(c.state.up||c.state.open||p.kind==='down')swirl.rotation.y+=dt*1.91;
          });
        }else if(p.kind==='call'){
          disk(a,bronze,.034,.84,.078);disk(a,ink,.09,.72,.056);
          ring(a,gold,.123,.63);
          for(let j=0;j<3;j++)bar(a,ivory,(j-1)*.21,.14,-.09,.095,.028,.42).rotation.y=(j-1)*.48;
        }else if(p.kind==='hollow'||p.kind==='decoy'){
          part(a,'Resonator',0,0,0,1.12);
          for(let j=-1;j<=1;j+=2)part(a,'Resonator',j*.71,0,.41,.58);
        }else if(p.kind==='silk'||p.kind==='mist'||p.kind==='pool'){
          if(i===2)disk(a,0x40abaf,.024,1.13,.052);
          if(p.kind==='silk'){
            const web=group(a);
            for(let u=0;u<4;u++)bar(web,ivory,0,.083,0,.026,.029,1.87).rotation.y=PI*u/4;
            for(const r of [.28,.47,.76])ring(web,ivory,.083,r).scale.z=.16;
            T.bakeScenery(web);
            animate.push(()=>web.visible=!c.state.root);
          }
          for(let j=0;j<3;j++){
            const wave=ring(a,ivory,.063+j*.019,.67);
            animate.push(t=>{const r=.23+((t*.44+j/3)%1)*.87;wave.scale.set(r,r,.12);});
          }
          if(p.kind==='mist')for(let j=0;j<7;j++){
            const drop=oval(a,0x9ce3ff,0,0,0,.035,.092,.035,true);
            animate.push(t=>drop.position.set(sin(j)*.45,3.5*(1-((t*1.12+j/7)%1)),cos(j)*.47));
          }
        }else if(p.kind==='pod'){
          const husk=group(a);
          for(let j=0;j<6;j++)oval(husk,0xce8845,.29*sin(j*1.047),.28,.29*cos(j*1.047),.21,.42,.21);
          animate.push(()=>husk.visible=c.available(p));
        }else if(p.kind==='vane'){
          const frame=group(a,0,1.21,0);
          bar(a,wood,0,1,0,.14,2.1,.14);
          for(const u of [-1,1]){
            bar(frame,ivory,u*.51,.22,0,.94,1.35,.09).rotation.y=u*.27;
            bar(frame,red,u*.51,.59,0,.96,.16,.105).rotation.y=u*.27;
          }
          animate.push((t,dt,reset)=>frame.rotation.y+=(c.state.up?1.57-frame.rotation.y:-frame.rotation.y)*(reset?1:1-Math.exp(-dt*5)));
        }
      }
      if(!i){
        const wheel=part(o,'PaddleWheel',-15.3,3.38,-13.82,1.31);
        const vessel=part(o,'Barge',-6,0,-11.41,1.03);
        for(const side of [-1,1]){
          const x=-15.3+side*2.42;
          strata(x,-10,-15.2,1.1,14,1.05);
          bar(solid,wood,x,1.61,-14.98,.26,8.41,.37);
          bar(solid,bronze,x,5.42,-14.98,.4,.21,.44);
          pole(solid,[x,3.67,-14.98],[-15.3,5.86,-14.98],.16,wood);
          bar(solid,wood,-15.3+side*.59,6.16,-20.4,.21,.8,11.57);
        }
        bar(solid,wood,-15.3,5.81,-14.98,5.27,.25,.49);
        bar(solid,0x469ba3,-15.3,6.05,-20.4,1.13,.24,11.5);
        pole(solid,[-15.3,3.38,-13.94],[-15.3,3.38,-16],.29,ironTone);
        for(const x of [-8.32,8.32]){
          for(const z of [-13.34,-6.69]){
            bar(solid,wood,x,-.74,z,.32,5.41,.32);
            const cleat=group(solid,x,1.74,z);
            for(let j=0;j<3;j++)ring(cleat,ivory,-j*.09,.24);
          }
        }
        part(solid,'Aqueduct',6,4.78,-15.92,1.14);
        const door=group(o,6,0,-15.96);
        for(let j=-4;j<=4;j++)bar(door,j%2?wood:bronze,j*.43,2.84,0,.41,4,.39);
        for(const h of [1.49,4.3])bar(door,ironTone,0,h,.25,4,.25,.34);
        const tripArm=group(o,6,1.42,-15.96);
        bar(tripArm,gold,0,0,2.27,.38,.26,4.81);
        bar(tripArm,bronze,0,0,4.55,1.56,.29,.87);
        bar(tripArm,ironTone,0,1.77,.54,.24,3.61,.23);
        for(let n=0;n<8;n++)bar(tripArm,gold,.16,.31+n*.44,.54,.23,.12,.19);
        T.bakeScenery(tripArm);
        // The feeder runs high along the back wall, down into the wheel.
        for(let j=0;j<4;j++)part(solid,'Aqueduct',-15+j*5.55,5.48,-26,1.18);
        for(let j=0;j<6;j++)strata(-2.5+j*2,-10,-21,1.32,12+rand()*2,1.7);
        for(const x of [-12.5,12.5]){
          for(let j=0;j<3;j++)bar(solid,ivory,x,heightsForView(j),-12.8,.73,.076,.13);
          bar(solid,wood,x,-.17,-12.89,.29,5.77,.31);
        }
        function heightsForView(j){return [-2.12,-.45,1.28][j];}
        const millRace=group(o,-15.3,5.78,-14.86);
        for(let j=0;j<9;j++)bar(millRace,j%2?0x7cddda:0x33929d,(j-4)*.107,-3.06,0,.11,6.65,.19);
        T.bakeScenery(door);T.bakeScenery(millRace);
        animate.push((t,dt)=>{
          if(c.state.drain)wheel.rotation.z-=.67*dt;
          millRace.visible=c.state.drain;
          const progress=c.ship*c.ship*(3-2*c.ship);
          vessel.position.set(progress*12-6,max(-1.55,c.water)+.08+.04*sin(3*t),-11.41);
          const release=T.smooth(0,.76,c.lift);
          tripArm.position.y=max(1.42,c.ship>.98?c.water+1.77:0)-release*1.82;
          tripArm.rotation.y=release*1.34;
          vessel.rotation.x=c.state.level?.041*sin(2*t):.097;
          if(c.last?.kind==='boat'&&c.pulse>0){
            const kick=c.pulse*sin((.84-c.pulse)*12);
            vessel.rotation.z=.087*kick;
            if(!c.state.free||c.state.level!==1)vessel.position.x+=kick*.18*(c.state.right?-1:1);
          }else vessel.rotation.z=0;
          // A rising slab masks the entire treasure chamber from this camera.
          // Retract the sluice into the sill and leave the stone arch intact.
          door.position.y=-4.76*T.smooth(.08,1,c.lift);
        });
      }else if(i===1){
        const motes=group(o,-11.7,3.28,-.75);
        for(let j=0;j<(low?6:12);j++)oval(motes,0xd9bc93,0,0,0,.099,.089,.093);
        animate.push(()=>{
          motes.visible=c.last?.kind==='hollow'&&c.pulse>0;
          if(!motes.visible)return;
          const t=.84-c.pulse;
          motes.children.forEach((m,j)=>{
            m.position.set((.26+t)*sin(3*j),t*(1.3+cos(j)),.37*cos(3.1*j));
            m.scale.setScalar(.144*sin(PI*t/.84));
          });
        });
        const stations=[[-11,2.86,-2.43],[13,3.72,-11.93]];
        for(const [j,[x,y,z]] of stations.entries()){
          part(solid,'Belfry',x,y,z,1.12);
          const bell=group(o,x,y+3.44,z);part(bell,'TempleBell',0,0,0,1.12);
          const wrap=group(bell);
          disk(wrap,red,-1.87,1.089,.35);
          for(const h of [-1.74,-1.98])ring(wrap,0xf79f62,h,1.08).scale.z=.32;
          for(const u of [-1,1]){
            const knot=oval(wrap,0xcc5940,.21*u,-1.91,1.07,.29,.132,.12);
            knot.rotation.z=u*.36;
            bar(wrap,red,.145*u,-2.17,1.08,.17,.58,.088).rotation.z=u*.34;
          }
          T.bakeScenery(wrap);
          const pulse=ring(bell,0xffdc76,-2.15,1);
          animate.push(()=>{
            const a=c.call,trial=!j&&c.last?.kind==='hollow'&&c.pulse>0;
            const hit=trial?.84-c.pulse:a?a.t-(j?a.right:a.left)*.47:-1;
            const loud=hit>=0&&(trial||(j?a.clear:a.live));
            bell.rotation.z=loud?.61*sin(hit*9)*Math.exp(-hit*3):0;
            wrap.visible=!!j&&!c.state.cleared;
            pulse.visible=loud&&hit<.78;pulse.scale.set(1+hit,1+hit,.19);
          });
          // The instruments sit on sounding boards. Brass tubes link
          // each bank to its own bell instead of markers hovering in space.
          const side=j?1:-1,pots=[];
          const table=group(solid,side*4.74,1,-3.59);
          for(const u of [-1,1]){
            const x=u*2.21;
            bar(table,wood,x,-5,0,.24,10.6,.38);
            pole(table,[x,-1.79,0],[x*.45,0,0],.12,bronze);
            bar(table,gold,x,.19,0,.28,.12,.41);
          }
          bar(table,wood,0,.09,0,5.04,.28,.88);
          bar(table,bronze,0,.12,.43,5.12,.086,.083);
          const elbow=[side*7,1.09,-3.6],joint=[x,y-.24,z-.17];
          pole(solid,elbow,joint,.147,bronze);
          pole(solid,joint,[x,y+1,z],.134,brassTone);
          for(let n=0;n<5;n++){
            const m=group(o,side*(2.82+n*.94),1.25,-3.59);
            part(m,'Resonator',0,0,0,.73);
            const note=oval(m,0xffdb71,0,.83,0,.13,.13,.13,true);
            const plug=oval(m,0x877383,0,.73,0,.24,.13,.24);
            pots.push({m,note,plug});
          }
          animate.push(()=>{
            const a=c.call,offset=clampOffset(g.x);
            const count=j?(a?.right??4-offset):(a?.left??(c.state.loop?4:2)+offset);
            pots.forEach(({m,note,plug},n)=>{
              m.visible=n<count;
              plug.visible=!j&&!c.state.beams;
              note.visible=!!a&&a.t>.47*n&&a.t<.47*(n+1);
              m.rotation.z=note.visible?.12*sin(21*a.t):0;
            });
          });
          function clampOffset(x){return x>1.57?1:x<-1.57?-1:0;}
        }
        for(let j=0;j<5;j++){
          part(solid,'Belfry',-16+8*j,1.72+sin(j),-27.66,1.28);
          if(j!==2)part(solid,'TempleBell',-16+8*j,5.57+sin(j),-27.66,.71);
        }
        for(let j=0;j<8;j++){
          const x=-16+j*.59;
          part(solid,'Resonator',x,-.84,-12.6,.51+.33*rand());
        }
        const pipes=group(o,-14,-1,-11);
        for(let j=0;j<3;j++)pole(pipes,[0,.43,j*.43],[6,0,j*.43],.14,bronze);
        animate.push(()=>pipes.rotation.y=c.state.loop?.47:0);
      }else{
        // A broken glazed roof and twisted ribs surround the tree, leaving the skylight clear.
        const glass=new G.MeshBasicMaterial({color:0x88dec8,transparent:true,opacity:.16,side:G.DoubleSide,depthWrite:false});
        // Broken conservatory hoops frame the wind shaft. Leave a skylight
        // along the centre line so the paths still read on a narrow screen.
        for(const side of [-1,1]){
          const x=side*3.94;
          for(const z of [-2.96,2.98]){
            const y=.84;
            strata(x,-9,z,1.1,9.68,1.12);
            fern(solid,x,y,z,1.86);
            for(let j=0;j<8;j++){
              const m=part(solid,'Petal',x,y+.45,z,.43);
              m.rotation.order='YXZ';m.rotation.y=j*PI/4;m.rotation.x=1.5-j%2*.49;
            }
            oval(solid,gold,x,y+.49,z,.19,.23,.19);
            if(z>0)continue;
            for(let j=0;j<2;j++){
              const zz=z-.41*j;
              const rib=[[x,.76,zz],[x+side*.28,3.86,zz],[x*.81,5.03,zz],[x*.44,5.71,zz]];
              for(let n=1;n<rib.length;n++){
                pole(solid,rib[n-1],rib[n],.101,j?bronze:ironTone);
                oval(solid,gold,...rib[n],.165,.165,.165);
              }
            }
            for(let j=0;j<5;j++){
              const u=x*(.47+.11*j),h=5.65-.27*j;
              pole(solid,[u,h,z],[u+.15,h-1.6,z],.034,leaf);
              for(let n=0;n<4;n++){
                const m=part(solid,'Frond',u+.05*n,h-n*.39,z,.244+.14*rand());
                m.rotation.z=2.13*(n%2?1:-1);m.rotation.x=.3;
              }
            }
          }
          for(let j=0;j<14;j++){
            const u=(j-7)*.22;
            const y=.74+rand()*.07;
            oval(solid,j%2?0x8da641:0x639445,side*(2.88+.16*cos(j)),y,u,.32,.088,.24);
            if(j%3===0)fern(solid,side*3,y,u,.82);
          }
        }
        for(let j=0;j<12;j++){
          const x=-23+4*j,h=6+sin(j*.7)*1.26;
          pole(solid,[x,-4,-25],[x,h,-25],.17,ironTone);
          pole(solid,[x,h,-25],[x,h+2,-29],.11,bronze);
          if(j!==3&&j!==6&&j!==9){
            const pane=add(solid,new G.Mesh(box,glass),x+2,h+1,-27,3.94,.068,4.49);pane.rotation.x=.48;
          }
        }
        for(const x of [-18,-5,17])for(let j=0;j<5;j++){
          let last=[x,15,-17];
          for(let u=0;u<7;u++){
            const next=[x+sin(j+u*.67)*(1+u*.42),13-u*3,-17+cos(j+u*.44)*(1+u*.52)];
            pole(solid,last,next,.68-u*.082,0x694734);last=next;
            if(u%2)fern(solid,...next,1.66);
          }
        }
        for(const [x,y,z,main] of [[-13.1,.85,-10.79,false],[11.62,5.12,-10.8,true]]){
          const plant=group(o,x,y,z);
          const petals=[];
          for(let j=0;j<14;j++){
            const b=group(plant,0,.28,0);b.rotation.y=j*TAU/14;
            petals.push(part(b,'Petal',0,0,0,j%2?.92:1.16));
          }
          oval(plant,gold,0,.45,0,.59,.39,.59);
          for(let j=0;j<13;j++)oval(plant,ivory,.41*sin(j*2.4),.67+.16*rand(),.43*cos(j*2.4),.09,.13,.09);
          const wedge=oval(plant,bronze,-.84,.34,.15,.46,.39,.35);
          animate.push(t=>{
            const open=!main||c.state.up||c.state.prop||c.state.open;
            petals.forEach((v,j)=>v.rotation.x=(open?1.33-.24*(j%2):.19)+sin(t*1.74+j)*.06);
            wedge.visible=main&&c.state.prop;
          });
        }
        const pollen=group(o);
        for(let j=0;j<(low?26:48);j++)oval(pollen,0xffdc63,0,0,0,.056,.05,.061,true);
        animate.push(t=>pollen.children.forEach((m,j)=>{
          const u=c.state.up?0:(t*.29+j*.067)%1;
          m.position.set(-13+u*24+sin(t+j)*.9,2+u*4.31+1.41*sin(PI*u)+sin(t*2+j)*.65,-10.8+cos(j*3.1+t));
        }));
        const shell=oval(o,0xcd8746,0,0,0,.21,.17,.22);
        animate.push(()=>{
          shell.visible=c.state.shell;
          if(shell.visible)shell.position.set(0,-.09,.62).applyMatrix4(head.matrixWorld);
        });
        for(let j=0;j<10;j++){
          const grain=oval(o,0xffd04e,0,0,0,.047,.047,.047,true);
          animate.push(t=>{
            grain.visible=c.state.dust;
            grain.position.set(.41*sin(j*2.4),.95+.053*sin(t*3+j),.26*cos(j)).applyMatrix4(hero.matrixWorld);
          });
        }
      }
      // Three small guilds per habitat. Use local clocks so leaving the cave
      // freezes the roost and the whole school together.
      for(let j=0;j<(low?9:15);j++){
        const kind=j%3,flier=i!==0?kind!==2:kind===2;
        const a=group(o),body=group(a);
        const shade=[[0xed9150,0x6fbfb7,0xffe58c],[0x61415c,0x5183ac,0xd99d5e],[ivory,0xe09127,0x419868]][i][kind];
        oval(body,shade,0,0,0,.126,.124,flier?.188:.26);
        for(const sign of [-1,1])oval(body,ink,sign*.08,.05,.118,.042,.045,.045);
        const wings=[];
        if(flier){
          for(const sign of [-1,1]){
            const pivot=group(a,sign*.083,.034,0);
            const width=i===1?.22:.14;
            oval(pivot,kind?ivory:shade,width*sign,0,0,width*1.16,.034,.124);
            oval(pivot,kind?0x75baba:shade,width*1.72*sign,.028,-.045,width*.73,.022,.069).rotation.z=.21*sign;
            T.bakeScenery(pivot);wings.push(pivot);
          }
          if(i===1&&!kind)for(const u of [-1,1])mesh(body,prism,shade,u*.066,.128,.081,.062,.14,.063);
        }else if(!i){
          const tail=group(a,0,0,-.19);wings.push(tail);
          oval(tail,shade,0,0,-.112,.045,.145,.134);
        }else for(const u of [-1,1])for(let h=-1;h<=1;h++)bar(body,bronze,.136*u,0,.106*h,.19,.039,.032).rotation.z=u*.31;
        T.bakeScenery(body);
        let alarm=0,phase=j*1.26;
        const home=!i?hall(j%2?'E':'D'):i===1?hall(['R','H','J'][kind]):hall(['F','L','D'][kind]);
        animate.push((t,dt)=>{
          if(g.honk>.52&&T.dist(g,a.position)<8)alarm=1;
          alarm=max(0,alarm-dt*.24);
          const scare=i===1&&!kind&&c.bats?1:alarm;
          phase+=dt*(.44+scare*.92+j%4*.064);
          const perch=flier&&!scare&&sin(t*.48+j)>.65;
          const wander=1.22+scare*1.22;
          a.visible=(i!==0||flier||c.state.level>0)&&T.dist(g,home)<(low?14:22);
          if(!a.visible)return;
          a.position.set(home.x+sin(phase)*wander+(i===1&&c.bats&&!kind?-3:0),
            rise(home)+(flier?(perch?.31:1.46+sin(t*2+j)*.32+scare*1.3):i?.135:-.14),home.z+cos(phase)*1.1);
          a.rotation.y=phase+PI/2;
          if(flier)wings.forEach((w,k)=>w.rotation.z=(k?-1:1)*(perch?1.31:.17+.88*sin(t*(i===1?15:26)+j)));
          else if(!i)wings[0].rotation.y=.69*sin(t*(9+alarm*13)+j);
        });
      }
      // Keep dust and flecks in a single point draw. No fullscreen weather in the interior.
      const specks=new G.BufferGeometry(),coords=[];
      for(let j=0;j<(low?116:265);j++)coords.push(rand()*45-22,rand()*9-1,rand()*34-27);
      specks.setAttribute('position',new G.Float32BufferAttribute(coords,3));
      const dust=new G.Points(specks,new G.PointsMaterial({color:ivory,size:.065,transparent:true,opacity:.57,depthWrite:false}));
      o.add(dust);animate.push(t=>{dust.position.y=sin(.53*t)*.63;dust.position.x=cos(.21*t)*1.7;});
      const foot=mesh(o,new G.CircleGeometry(1,24),ink,0,0,0,1,1,1);
      foot.material=new G.MeshBasicMaterial({color:0x142633,transparent:true,opacity:.36,depthWrite:false});
      foot.rotation.x=-PI/2;foot.scale.set(.61,.44,1);
      animate.push(()=>{
        foot.visible=!c.wet()&&!c.travel;
        foot.position.set(g.x,c.ground()+.051,g.z);
      });
      instances(solid);T.bakeScenery(solid);mineral(solid);
      o.traverse(m=>{if(m.isMesh&&m.material.isMeshLambertMaterial)cutaway(m.material);});
      return {o,animate};
    }
    const celebrate=T.rewardView(vault,game,true);
    let trackingHeight=0;
    let corridor=0;
    function draw(t,dt,aspect,zoom){
      const i=c.active.i,reset=prev!==c.rooms;
      if(reset){
        if(root)root.visible=false;
        const cache=caches[i]??=build(i);
        root=cache.o;root.visible=true;updates=cache.animate;prev=c.rooms;
        vault.background=new G.Color(colors[i][0]).convertSRGBToLinear();
        vault.fog=new G.Fog(vault.background,15,39);
        ambient.color.setHex([0xc2f3ff,0xe1cbff,0xe6ffe1][i]);
        sun.color.setHex([0xffe0aa,0xffb378,0xffeda6][i]);
      }
      for(const update of updates)update(t,dt,reset);
      celebrate();
      const aim=follow(g,reset?0:dt,aspect<.9,false);
      const y=c.ground(),m=game.feedback?.active;
      const gate=m?.kind==='gate',gift=m?.kind==='gift';
      const frame=(gate||gift)&&T.rewardMotion()?m.weight*T.smooth(0,.53,m.age)*(1-T.smooth(.61,1,m.age/m.duration)):0;
      const dx=gate?m.x-g.x:0,dz=gate?m.z-g.z:0;
      if(gate){
        const a=T.angle(g,m)-g.yaw;
        m.look=T.clamp(Math.atan2(sin(a),cos(a)),-.85,.85);
      }
      const projected=Math.abs(dx*cos(T.bearing)-dz*sin(T.bearing))/aspect;
      const depth=Math.abs(dx*sin(T.bearing)+dz*cos(T.bearing));
      const range=zoom*max(16.4,min(29,12/aspect));
      const away=gate?T.smooth(range*.13,range*.3,Math.max(projected,depth*.8)):0;
      const pan=frame*away*.49;
      // Keep both endpoints of the mechanism inside the frame on rotation.
      const wide=min(55,max(range,2*projected+depth*.4+5,depth*1.73+5));
      const r=range*(1-.19*sin(PI*c.opening/1.18)-.119*frame*Number(gift))+(wide-range)*pan*2;
      trackingHeight+=(y-trackingHeight)*(reset?1:1-Math.exp(-dt*10));
      cam.aspect=aspect;cam.updateProjectionMatrix();
      const h=trackingHeight;
      const ax=aim.x+dx*pan,az=aim.z+dz*pan;
      // Look over the water gate once the goose has passed underneath.
      const beyond=i===0&&T.rewardMotion()?T.smooth(-16,-19.4,g.z)*(1-T.smooth(3.4,6.8,Math.abs(g.x-6))):0;
      corridor+=(Number(!c.room()||!!c.travel)-corridor)*(1-Math.exp(-dt*5));
      const elevation=.788+.109*corridor+.204*beyond,reach=r*cos(elevation);
      cam.position.set(ax+sin(T.bearing)*reach,h+r*sin(elevation),az+cos(T.bearing)*reach);
      cam.lookAt(ax,h+.52,az+.39);cam.updateMatrixWorld();
      soot.set(g.x,y+.8,g.z).applyMatrix4(cam.matrixWorldInverse);
      sun.position.set(g.x-6,h+13,g.z+5);sun.target.position.set(g.x,h,g.z);
      lamp.position.set(g.x,y+3.54,g.z+1);
      const torch=game.frolic.carry?.lit;
      lamp.intensity=torch?1.58+.083*sin(t*14):.65;
      lamp.distance=torch?12:8;
      vault.fog.near=r+3;vault.fog.far=r+22;
      vault.children.push(hero);
      try{renderer.render(vault,cam);}finally{vault.children.pop();}
      if(temporary.length){
        for(const paint of temporary)paint.dispose();
        temporary.length=0;queue=null;
      }
    }
    // Warm just the program variants, without building an unvisited temple.
    // Use the real scene lights and let the first draw take over the references.
    const temporary=[];
    let waiting=false,queue;
    function previews(){
      const list=[],used=new Set();
      cutaway(pigment);
      // glTF stores RGBA vertex colours. A plain box would warm the RGB
      // shader twice and leave both real variants cold.
      const sample=relics[0].geometry;
      list.push(new G.Mesh(sample,pigment),new G.InstancedMesh(sample,pigment,1));
      const stone=new G.Mesh(box,new G.MeshLambertMaterial({vertexColors:true}));
      mineral({children:[stone]});
      for(const shell of [stone,new G.Mesh(box,new G.MeshLambertMaterial()),
          new G.Mesh(box,new G.MeshLambertMaterial({vertexColors:true})),
          new G.Mesh(box,new G.MeshBasicMaterial()),
          new G.Mesh(box,new G.MeshBasicMaterial({transparent:true})),
          new G.Points(box,new G.PointsMaterial({transparent:true})),
          new G.Mesh(box,channel({value:0},colors[0][3],colors[0][4]))]){
        if(shell.material.isMeshLambertMaterial)cutaway(shell.material);
        temporary.push(shell.material);list.push(shell);
      }
      hero.traverse(m=>{
        if(!m.isMesh||!m.material||Array.isArray(m.material))return;
        const p=m.material;
        const key=[p.type,p.side,p.vertexColors,!!p.map,p.transparent,p.customProgramCacheKey()].join('|');
        if(!used.has(key)){used.add(key);list.push(m);}
      });
      return list;
    }
    function warm(allowed){
      if(prev||queue?.length===0)return true;
      if(waiting||!allowed()||document.hidden)return false;
      waiting=true;
      const work=budget=>{
        waiting=false;
        if(prev||!allowed()||document.hidden||renderer.getContext().isContextLost())return;
        if((!budget||budget.timeRemaining()>9)&&!navigator.scheduling?.isInputPending?.()){
          queue??=previews();
          const preview=new G.Scene();
          preview.fog=new G.Fog(0x484051,15,39);
          preview.children.push(ambient,sun,lamp,queue.shift());
          renderer.compile(preview,cam);
        }
        warm(allowed);
      };
      if(window.requestIdleCallback)window.requestIdleCallback(work);
      else setTimeout(work,210);
      return false;
    }
    return {draw,outside,warm};
  };
})(globalThis.Trail,THREE);
