// Cutaway grottoes. Build each island chain lazily, batch masonry and keep
// only hinges, water, signals and instruments alive between frames.
(function(T,G){
  'use strict';
  const {sin,cos,PI,max,min}=Math,TAU=PI*2;
  const gold=0xf4b24e,bronze=0xab643b,ink=0x292e41,wood=0x98583b,ivory=0xffe5ad;
  const notes=[0x5ed9f5,0xffc559,0xef88b7];
  // Rock, ledge, paving, water, glow and lichen.
  const colors=[
    [0x234257,0x577888,0x8cabb2,0x126686,0x58f6e5,0x439877],
    [0x403355,0x796188,0xac8da1,0x452656,0xff9ebf,0xb85d85],
    [0x293f41,0x587268,0xa3b87b,0x184945,0xbcfa7a,0x5a9e48]
  ];
  T.caveView=function(scene,game,renderer,cam,hero,head,low){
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
      mouths.forEach((o,i)=>o.visible=T.dist(g,c.sites[i])<53);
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
    const caches=[],follow=T.cameraFollow();
    let prev,root,updates;
    function build(i){
      const [rock,wall,paving,deep,gem,leaf]=colors[i],rand=T.wild.random(67,33,i+8);
      const o=group(vault),solid=group(o),animate=[];
      const water=bar(o,deep,0,-1.32,-11,130,.21,122);
      const clock={value:0};
      // One moving surface, in world coordinates. The current reverses with
      // the sluice, without teleporting the phase along the channel.
      water.material=new G.ShaderMaterial({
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
          gl_FragColor=vec4(color,1.);
          #include <encodings_fragment>
        }`
      });
      animate.push((t,dt)=>{
        water.position.y=-1.33+.06*sin(t*.86);
        clock.value+=dt*(i===0?c.has(4)?-1.75:1.75:.6);
      });
      function sprig(parent,x,y,z,u,n=5){
        const o=group(parent,x,y,z);
        for(let j=0;j<n;j++){
          const stem=group(o);stem.rotation.y=j*2.4+u;
          const d=.21+.12*rand();
          const l=mesh(stem,stone,j%2?leaf:0x88b559,0,d*.46,d*.71,.109,.079,d);
          l.rotation.x=-.47-rand()*.48;
        }
        if(u%3===0)oval(o,i===2?0xfaa085:gem,0,.36,0,.098,.119,.098);
      }
      // Give paving and cliff faces a fine mineral grain independent of scale.
      function mineral(batch){
        const m=batch.children.find(x=>x.isMesh&&x.material.vertexColors);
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
      for(const p of c.rooms){
        const a=group(solid,p.x,0,p.z),r=p.r+.18;
        disk(a,rock,-2.13,r,3.86);disk(a,wall,-.25,r,.43);disk(a,paving,-.095,r-.19,.19);
        ring(a,wall,.004,r*.79).scale.set(r*.79,r*.79,.207);
        for(let j=0;j<26;j++){
          const theta=j*TAU/26;
          const tile=group(a);tile.rotation.y=theta;
          const len=r*.79-1.48;
          bar(tile,wall,0,.008,1.48+len*.5,.023,.015,len);
          if(j%2)bar(tile,bronze,0,.022,r*.79,.19,.039,.19).rotation.y=.785;
          if(i===2)oval(tile,leaf,0,.019,1.28,.085,.018,.219).rotation.y=.52;
        }
        ring(a,bronze,.011,1.48).scale.set(1.48,1.48,.195);
        ring(a,gold,.014,1.36).scale.set(1.36,1.36,.11);
        for(let j=0;j<22;j++){
          const angle=j*TAU/22,u=sin(angle),v=cos(angle);
          const brick=bar(a,j%3?wall:paving,u*(r-.29),-.14,v*(r-.29),(r-.23)*.273,.34,.47);
          brick.rotation.y=angle;
          const x=p.x+u*(r+.42),z=p.z+v*(r+.42);
          if(c.edges.some(k=>(p.id===k.pair[0]||p.id===k.pair[1])&&Math.cos(angle-T.angle(p,k.pair[0]===p.id?k.b:k.a))>.802))continue;
          const h=.4+rand()*(v<-.3?2.17:.49);
          mesh(solid,stone,j%2?rock:wall,x,-.41,z,1.13,h+.53,1.19).rotation.y=j;
          mesh(solid,stone,wall,x+u*.67,-.61,z+v*.67,1.37,h+.12,1.17).rotation.y=j*.4;
          if(j%2||i===2)sprig(solid,x-u*.71,.091,z-v*.71,j);
          if(j%4===0||i===1&&j%2)crystal(solid,x+.56*v,h*.4,z+.39*u,gem,1.23);
          if(j%3===0)crystal(solid,x,h-.28,z,gem,.53+.61*rand());
          else {
            oval(solid,leaf,x,h-.16,z,.83,.28,.84);
            sprig(solid,x,h+.04,z,j,4);
          }
        }
        for(let j=0;j<28;j++){
          const angle=rand()*TAU,d=rand()*(r-.44);
          oval(a,j%3?wall:ivory,sin(angle)*d,.001,cos(angle)*d,.052+rand()*.11,.007,.046);
        }
      }
      for(let j=0;j<66;j++){
        const angle=TAU*j/66,x=sin(angle)*24,z=cos(angle)*24-13;
        mesh(solid,stone,j%2?rock:wall,x,-.31,z,2.53,2.4+rand()*7,2.46);
      }
      for(const [j,k] of c.edges.entries()){
        const a=group(o,k.x,0,k.z),length=k.d-k.a.r-k.b.r+.65;
        a.rotation.y=k.yaw;
        const bridge=group(a,0,0,(k.a.r-k.b.r)*.5),n=Math.ceil(length/.57);
        for(let m=0;m<n;m++){
          const z=(m+.5)*length/n-length*.5;
          const plank=bar(bridge,m%3===1?0xbd8652:wood,0,-.12,z,2.79,.22,length/n-.022);
          plank.rotation.y=.012*sin(m*4);
          for(const d of [-1,1])oval(bridge,bronze,1.13*d,0,z,.05,.018,.05);
        }
        for(const d of [-1,1]){
          bar(bridge,bronze,1.29*d,-.24,0,.18,.32,length);
          const count=Math.ceil(length/1.63);
          for(let m=0;m<count;m++)mesh(bridge,column,wood,d*1.35,.12,(m+.5)*length/count-length*.5,.11,.94,.11);
          bar(bridge,gold,d*1.35,.44,0,.067,.052,length);
        }
        T.bakeScenery(bridge);
        const gate=group(a),frame=group(a);
        if(k.type!=='walk'&&k.type!=='pontoon'){
          arch(frame,wall,2.13);
          for(let u=-2;u<=2;u++){
            bar(gate,k.type==='vine'?leaf:bronze,u*.52,1.18,0,.16,2.47,.19);
            bar(gate,gold,u*.52,.24,0,.23,.23,.23).rotation.z=.785;
          }
          bar(gate,ink,0,1.28,0,2.91,.27,.13);
          bar(gate,gem,0,1.26,.14,.47,.47,.25).rotation.z=.78;
        }else{
          for(const d of [-1,1])lantern(frame,1.48*d,0,(k.a.r-k.b.r-length)*.5,gem);
        }
        T.bakeScenery(frame);T.bakeScenery(gate);
        const light=oval(a,gem,0,.056,0,.18,.034,.18,true);
        let open=+k.open();
        animate.push((t,dt,reset)=>{
          const edge=c.edges[j],to=+edge.open();
          open+=T.clamp(to-open,-dt*1.6,dt*1.6);if(reset)open=to;
          const f=T.smooth(0,1,open);
          gate.position.y=f*2.83;gate.visible=f<1;
          bridge.position.y=k.type==='pontoon'?-(1-f)*1.98:0;
          light.visible=!!to;light.scale.x=.18+.053*sin(3*t+j);
        });
      }
      for(const [j,p] of c.props.entries()){
        const a=group(o,p.x,0,p.z),base=group(a),pivot=group(a),part=group(pivot),k=p.kind;
        const color=k==='bell'?notes[p.tone]:gem;
        if(k==='exit'){
          for(const d of [-1,1])lantern(base,d*.99,0,0,ivory);
          for(let u=0;u<3;u++)bar(base,wall,0,u*.105,.29*u,1.65,.2,.32);
        }else if(k==='chest'){
          bar(base,wood,0,.39,0,1.53,.77,.99);
          pivot.position.set(0,.77,-.48);
          bar(part,bronze,0,.12,.48,1.58,.27,1.02);
          for(const d of [-1,1]){
            bar(base,gold,d*.56,.43,0,.14,.79,1.04);
            bar(part,gold,d*.56,.13,.48,.147,.32,1.07);
          }
          bar(base,gold,0,.64,.55,.31,.36,.099);
          const prize=group(a);crystal(prize,0,.85,0,gem,.86);T.bakeScenery(prize);
          animate.push(t=>{
            const f=c.done(i)?1:T.smooth(.16,.77,c.opening);
            pivot.rotation.x=f*1.88;prize.visible=f>.4;
            prize.position.y=f*.54+.097*sin(4*t);prize.rotation.y=t*1.48;
          });
        }else if(k==='pool'||k==='soil'||k==='basket'){
          disk(base,bronze,.08,1.01,.17);disk(base,k==='pool'?0x2dadcb:wood,.17,.84,.07);
          ring(base,gold,.2,.89);
          if(k==='pool'){
            for(let u=0;u<3;u++)ring(part,gem,.22+u*.013,.21+u*.22);
            animate.push(t=>pivot.scale.setScalar(.88+.17*sin(t*4)));
          }else{
            oval(part,gold,0,.46,0,.32,.43,.32);
            for(const s of [-1,1])oval(part,leaf,s*.28,.88,0,.21,.47,.17).rotation.z=-s;
            animate.push(t=>{
              pivot.visible=k==='basket'?c.has(32)&&!c.has(16):c.has(16);
              if(k==='basket'){
                const f=c.has(32)?T.smooth(0,1,1-c.ferry/2.27):0;
                pivot.position.set(-p.x*f,.22*f+1.9*sin(PI*f),(-1.5-p.z)*f);
                pivot.rotation.y=f*TAU;
              }
              pivot.scale.setScalar(k==='soil'&&c.has(64)?1+.89*T.smooth(1.43,2.52,2.52-c.gust):1);
              pivot.rotation.z=.093*sin(t*2.2);
            });
          }
        }else{
          disk(base,wall,.13,.79,.29);disk(base,bronze,.32,.61,.14);
          mesh(base,column,rock,0,.68,0,.32,.74,.32);
          disk(base,gold,1,.42,.11);
          pivot.position.y=1.31;
          if(k==='bell'||k==='horn'||k==='echo'||k==='score'){
            if(k==='bell'){
              mesh(part,column,color,0,.12,0,.55,.89,.55);
              oval(part,gold,0,.59,0,.46,.29,.46);
              ring(part,gold,-.29,.59);
              for(let u=0;u<=p.tone;u++)oval(part,ink,(u-p.tone*.5)*.19,.16,.52,.066,.089,.051);
            }else{
              for(let u=-2;u<=2;u++){
                const h=1.39-.31*Math.abs(u),b=group(part,u*.234,-.42,0);
                mesh(b,column,bronze,0,h*.5,0,.11,h,.11);disk(b,gold,h,.14,.1);
              }
              if(k==='score')for(let u=0;u<2;u++)oval(part,notes[c.cipher[p.tone*2+u]],u*.52-.26,.28,.26,.21,.21,.21,true);
            }
          }else if(k==='pod'){
            oval(part,gold,0,.24,0,.47,.67,.47);
            for(let u=0;u<6;u++){
              const leafStem=group(part);leafStem.rotation.y=u*TAU/6;
              oval(leafStem,leaf,0,.08,.51,.21,.58,.14).rotation.x=.61;
            }
            animate.push(()=>pivot.visible=!c.has(8));
          }else{
            if(k==='sail'){
              bar(part,wood,0,.14,0,.16,2.1,.16);
              bar(part,ivory,.45,.36,0,1.06,1.13,.1);
              bar(part,leaf,.45,.34,.08,.42,.42,.12).rotation.z=PI/4;
            }else{
              const fan=k==='fan'||k==='wheel';
              mesh(part,torus,fan?ivory:gold,0,0,.22,.78,.78,.69);
              for(let u=0;u<6;u++){
                const spoke=group(part);spoke.rotation.z=u*TAU/6;
                bar(spoke,fan?leaf:bronze,0,.52,.22,fan?.29:.12,fan?.97:.66,.19);
              }
              oval(part,color,0,0,.31,.24,.24,.17);
            }
          }
          animate.push((t,dt)=>{
            const pulse=c.last===c.props[j]?c.pulse:0;
            if(k==='sail')pivot.rotation.y=c.has(256)?-.58:c.has(2)?1.03:0;
            else if(k==='fan'||k==='wheel')pivot.rotation.z+=dt*(.19+5*pulse+1.7*c.has(p.room==='L'?1:p.room==='A'?4:8));
            else pivot.rotation.z=pulse*.72*sin(12*pulse);
          });
        }
        T.bakeScenery(base);T.bakeScenery(part);
        const pulse=ring(a,color,.05,.86);
        animate.push(t=>{
          const play=c.last===c.props[j]&&c.pulse>0||k==='bell'&&c.flash===p.tone&&c.pulse>0;
          pulse.visible=play||c.nearest()===c.props[j];
          pulse.scale.x=pulse.scale.y=play?1+(1-c.pulse)*.78:.97+.09*sin(t*4);
        });
      }
      if(i===2){
        const root=group(o,0,0,-1.5),corolla=group(root,0,1.99,0);
        for(let j=0;j<8;j++){
          const a=group(corolla);a.rotation.y=j*TAU/8;
          oval(a,j%2?0xf8988e:0xffceb2,0,.13,.37,.218,.159,.39).rotation.x=-.33;
        }
        oval(corolla,gold,0,.23,0,.33,.29,.33);T.bakeScenery(corolla);
        const pollen=group(o),cart=group(o),route=group(o);
        for(let j=0;j<24;j++){
          const a=group(pollen,rand()*.94-.47,rand()*.47,rand()*1.5-.75);
          oval(a,j%3?gold:ivory,0,0,0,.056,.046,.077);
        }
        T.bakeScenery(pollen);
        const basket=c.props.find(p=>p.kind==='basket');
        const angle=T.angle(basket,root.position),len=T.dist(basket,root.position);
        cart.rotation.y=route.rotation.y=angle;
        route.position.set(basket.x,0,basket.z);
        for(const s of [-1,1]){
          for(let j=0;j<16;j++){
            const u=(j+.5)/16;
            const y=1.21+.22*u+1.9*sin(PI*u);
            const cable=bar(route,bronze,s*1.26,y,len*u,.044,.043,len/16+.08);
            cable.rotation.x=-Math.atan((.22+1.9*PI*cos(PI*u))/len);
          }
          bar(cart,bronze,s*1.26,.72,0,.058,1.03,.056);
          oval(cart,gold,s*1.26,1.21,0,.112,.112,.112);
        }
        bar(cart,bronze,0,.2,0,2.56,.08,.07);disk(cart,wood,.122,.57,.17);ring(cart,gold,.257,.54);
        T.bakeScenery(cart);T.bakeScenery(route);
        animate.push(t=>{
          const f=c.has(32)?T.smooth(0,1,1-c.ferry/2.27):0;
          cart.visible=!c.has(16);
          cart.position.set(basket.x*(1-f),.22*f+1.9*sin(PI*f),basket.z*(1-f)-1.5*f);
          const k=T.clamp(1-c.gust/2.52,0,1);
          corolla.visible=c.has(64)&&k>.53;corolla.scale.setScalar(.06+T.smooth(.53,1,k));
          corolla.rotation.y=t*.31;
          pollen.visible=c.has(1)&&(!c.has(64)||c.gust>.51);
          const u=c.gust?T.smooth(0,.85,k):0;
          pollen.position.set(-12.4*(1-u),1.68+.33*sin(3*t),-5.5+4*u);
          pollen.rotation.y=t*1.7;
        });
      }
      if(!i){
        const jet=group(o),valve=group(jet,0,0,-1.64);
        // Flush channels in the paving show which spillway is under pressure.
        for(const d of [-1,1]){
          const duct=group(solid,0,0,-1.64);
          duct.rotation.y=d*1.186;
          bar(duct,bronze,0,.017,2.22,.33,.061,4.36);
          bar(duct,rock,0,.039,2.22,.23,.036,4.36);
          for(const z of [1.08,2.37,3.86])bar(duct,gold,0,.08,z,.37,.072,.098);
        }
        valve.rotation.y=1.186;
        bar(valve,gem,0,.062,2.21,.197,.018,4.35);
        T.bakeScenery(jet);
        animate.push(t=>{
          jet.visible=c.has(2);
          jet.scale.x=c.has(4)?1:-1;
          jet.position.y=.004*sin(t*3);
        });
      }
      if(i===1){
        for(let j=0;j<4;j++){
          const x=(j-1.5)*.83,h=c.cipher[j],m=group(o,x,.052,-.61);
          disk(m,ink,0,.32,.05);disk(m,notes[h],.036,.266,.026);
          for(let u=0;u<=h;u++)oval(m,ink,(u-h*.5)*.132,.068,0,.052,.024,.081);
          T.bakeScenery(m);
          animate.push(()=>{m.visible=c.has(j<2?4:8);m.position.y=c.state.song>j?.19:.052;});
        }
      }
      T.bakeScenery(solid);mineral(solid);
      const seed=oval(o,gold,0,0,0,.145,.195,.145);
      animate.push(()=>{
        seed.visible=c.seed;
        if(c.seed)seed.position.set(0,-.09,.62).applyMatrix4(head.matrixWorld);
      });
      return {o,animate};
    }
    function draw(t,dt,aspect,zoom){
      const i=c.active.i,reset=prev!==c.rooms;
      if(reset){
        if(root)root.visible=false;
        const cache=caches[i]??=build(i);
        root=cache.o;root.visible=true;updates=cache.animate;prev=c.rooms;
        vault.background=new G.Color(colors[i][0]).convertSRGBToLinear();
        vault.fog=new G.Fog(vault.background,15,39);
      }
      for(const update of updates)update(t,dt,reset);
      const aim=follow(g,reset?0:dt,aspect<.9,false);
      const r=zoom*max(14.7,min(25,11/aspect))*(1-.22*sin(PI*c.opening/1.18));
      cam.aspect=aspect;cam.updateProjectionMatrix();
      cam.position.set(aim.x+sin(T.bearing)*r*.65,r*.76,aim.z+cos(T.bearing)*r*.65);
      cam.lookAt(aim.x,.43,aim.z+.39);cam.updateMatrixWorld();
      sun.position.set(g.x-6,13,g.z+5);sun.target.position.set(g.x,0,g.z);
      lamp.position.set(g.x,3.54,g.z+1);
      vault.fog.near=r+3;vault.fog.far=r+22;
      // Keep the exterior rig and attachments intact across the scene switch.
      vault.children.push(hero);
      try{renderer.render(vault,cam);}finally{vault.children.pop();}
    }
    return {draw,outside};
  };
})(globalThis.Trail,THREE);
