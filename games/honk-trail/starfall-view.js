(function(T,G){
  'use strict';
  const {sin,cos,PI,max,min,hypot}=Math;
  // The head and trail share one camera-facing quad. The head has a hot
  // white centre, a short corona, then a taper that fades all the way out.
  function light(root){
    const mat=new G.ShaderMaterial({
      transparent:true,depthWrite:false,blending:G.AdditiveBlending,side:G.DoubleSide,
      uniforms:{tail:{value:new G.Vector3()},tint:{value:new G.Color()},power:{value:1},radius:{value:1}},
      vertexShader:`uniform vec3 tail; uniform float radius;
        varying vec2 xy;varying float span;
        void main(){
          vec4 head=modelViewMatrix*vec4(0.,0.,0.,1.);
          vec2 offset=(viewMatrix*vec4(tail,0.)).xy;
          span=length(offset)/radius;
          vec2 u=span>.001?normalize(offset):vec2(1.,0.);
          xy=vec2(mix(-1.,1.+span,uv.x),uv.y*2.-1.);
          head.xy+=radius*(u*xy.x+vec2(-u.y,u.x)*xy.y);
          gl_Position=projectionMatrix*head;
        }`,
      fragmentShader:`uniform vec3 tint;uniform float power; varying vec2 xy;varying float span;
        void main(){
          float r=length(xy),k=clamp(xy.x/max(span,.001),0.,1.);
          float w=abs(xy.y)/(.04+.96*(1.-k));
          float trail=step(0.,xy.x)*smoothstep(.01,.44,span)*pow(1.-k,1.72);
          float hot=1.-smoothstep(.042,.154,r);
          float halo=pow(max(0.,1.-r),4.);
          float crosslight=pow(max(0.,1.-r),2.)*exp(-44.*min(abs(xy.x),abs(xy.y)));
          vec3 color=vec3(1.,.99,.92)*(hot+trail*exp(-29.*w)*.86)+
            tint*(.86*halo+.58*crosslight+trail*(.63*exp(-8.*w)+.12*exp(-3.*w)));
          gl_FragColor=vec4(color*power,1.);
          #include <encodings_fragment>
        }`
    });
    const m=new G.Mesh(new G.PlaneGeometry(1,1),mat);
    root.add(m);m.frustumCulled=false;m.renderOrder=4;
    m.set=(x,y,z,u,v,w,r,col,power)=>{
      m.visible=power>.003;
      m.position.set(x,y,z);
      const a=mat.uniforms;
      a.tail.value.set(u,v,w);a.tint.value.setHex(col).convertSRGBToLinear();
      a.radius.value=r;a.power.value=power;
    };
    return m;
  }
  // Facets meet at a small bevel. Placing the facets in vertex colour space
  // keeps the luminous core visible even between two very dark trees.
  function shard(){
    const xyz=[],rgb=[],geo=new G.BufferGeometry();
    function point(i,r,y){
      const a=i*PI/3;
      return [cos(a)*r,y,sin(a)*r];
    }
    function face(a,b,c,u,v,w){
      xyz.push(...a,...b,...c);
      for(const k of [u,v,w])rgb.push(k,k,k);
    }
    for(let i=0;i<6;i++){
      const a=point(i,.17,0),b=point(i+1,.17,0),c=point(i,.15,.39),d=point(i+1,.15,.39),k=i%2?.61:1;
      face(a,c,b,.15,k,.24);face(b,c,d,.24,k,k*.86);face(c,[.033,.59,.024],d,k,1.75,.65*k);
    }
    geo.setAttribute('position',new G.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new G.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();return geo;
  }
  T.starView=function(scene,game,kit,mobile){
    const {starfall:a,goose:g,nature:weather,life:l}=game;
    const {node,mesh,stone}=kit;
    const far=light(scene),head=light(scene),flare=light(scene);
    const rock=node(scene),rim=node(rock),jewel=node(scene);
    const gem=shard(),paint=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    for(const [x,z,s,angle] of [[0,0,1,.09],[-.16,.07,.57,.62],[.117,.04,.71,-.52]]){
      const bit=new G.Mesh(gem,paint);jewel.add(bit);
      bit.position.set(x,0,z);bit.scale.setScalar(s);bit.rotation.z=angle;bit.castShadow=true;
    }
    const rand=T.wild.random(71,23,983);
    mesh(rim,stone,0x443343,0,-.034,0,.48,.108,.39);
    for(let i=0;i<13;i++){
      const angle=i*2.4,r=.31+rand()*.19,k=.071+.113*rand();
      const m=mesh(rim,stone,i%3?0x655974:0xa19493,r*sin(angle),.009,r*cos(angle),k,k*.66,k*.84);
      m.rotation.set(rand(),angle,.4);
    }
    T.bakeScenery(rim);
    const dust=new G.InstancedMesh(new G.OctahedronGeometry(1),
      new G.MeshBasicMaterial(),mobile?11:19);
    dust.frustumCulled=false;scene.add(dust);
    const dummy=new G.Object3D();
    const stars=node(scene),jewels=T.starColors.map((c,i)=>{
      const m=new G.Mesh(gem,new G.MeshBasicMaterial({color:c,vertexColors:true,side:G.DoubleSide}));
      stars.add(m);m.rotation.z=i*.785;m.scale.setScalar(.39);return m;
    });
    let track,slot=-1;
    return t=>{
      far.visible=head.visible=rock.visible=jewel.visible=dust.visible=flare.visible=stars.visible=false;
      const motion=T.rewardMotion();
      const event=Math.floor(t/7.9);
      // Choose world-space endpoints just once. Real geometry occludes
      // a distant star. On a steep downward view only local falls are seen.
      if(event!==slot){
        slot=event;
        const u=T.wild.random(event,712),angle=(T.bearing||0)+(u()-.5)*.75;
        const x=g.x-sin(angle)*44,z=g.z-cos(angle)*44,sign=u()>.5?-1:1;
        track={x,z,y:game.map.floor(g.x,g.z)+13,dx:sign*cos(angle)*13,dz:-sign*sin(angle)*13};
      }
      const f=t/7.9-event;
      if(motion&&weather.shower>.1&&l.rain<.2&&f<.19&&(!a.fall||a.fall.age>3)){
        const u=f/.19,k=u-.5;
        far.set(track.x+k*track.dx,track.y-6*k,track.z+k*track.dz,-track.dx*.21,1.26,-track.dz*.21,.69,0xffdab0,sin(u*PI));
      }
      if(a.show>0&&a.found.size===8){
        const y=game.map.floor(g.x,g.z),k=1-a.show/3.3;
        stars.visible=true;
        const size=T.smooth(0,.23,k)*(1-T.smooth(.77,1,k));
        stars.position.set(g.x,y+1.72+size*.77,g.z);
        jewels.forEach((m,i)=>{
          const u=i*PI/4+(motion?k*2.35:0);
          m.position.set(sin(u)*1.67*size,.47*cos(u),cos(u)*1.67*size);
        });
        stars.scale.setScalar(size);
      }
      const p=a.fall||(a.show>0&&a.lastStone);
      if(!p||hypot(g.x-p.x,g.z-p.z)>55)return;
      const x=p.x,z=p.z,y=kit.groundAt(x,z),color=T.starColors[p.i],age=p.age;
      const dx=cos(p.yaw)*p.sign,dz=-sin(p.yaw)*p.sign;
      if(age<1.68){
        const u=age/1.68,k=1-u,span=motion?1:0;
        const drift=k*11*span,height=k*(16-5*k)*span;
        head.set(x+dx*drift,y+.21+height,z+dz*drift,dx*1.72*span,(2.51-1.57*k)*span,dz*1.72*span,
          .76,color,T.smooth(.07,.31,u));
        return;
      }
      const ageHit=age-1.68,pick=a.fall?0:T.clamp((a.found.size===8?3.3:1.81)-a.show,0,1);
      const flash=1-T.smooth(.02,.54,ageHit),ring=a.pulse/1.75;
      rock.visible=!pick;rock.position.set(x,y,z);
      let u=x,v=z,h=y+.026;
      if(pick){
        const q=T.smooth(.22,.85,pick);
        u+=(g.x-x)*q;v+=(g.z-z)*q;
        h+=(game.map.floor(g.x,g.z)+1.64-y)*q+sin(pick*PI)*(motion?1.34:.33);
      }
      if(pick<1){
        jewel.visible=true;jewel.position.set(u,h,v);
        jewel.rotation.y=p.i*1.71+pick*4;
        jewel.scale.setScalar((1-T.smooth(.71,1,pick))*(1+.19*ring));
        paint.color.setHex(color).convertSRGBToLinear();paint.emissive.copy(paint.color).multiplyScalar(.39+ring*.33);
        head.set(u,h+.58,v,0,0,0,.35+.17*sin(t*3.86)+ring*.52,color,.93+ring);
        flare.set(u,h+.31,v,0,0,0,1.08+flash*.75+ring,color,.144+.68*flash+.25*ring);
      }
      if(!motion||pick>=1)return;
      dust.visible=true;dust.material.color.setHex(color);
      for(let i=0;i<dust.count;i++){
        const angle=i*2.4,k=(t*.54+i*.68)%1,spread=T.clamp(ageHit/.84,0,1);
        const r=.31+.18*sin(i*4+k*2)+.72*ring+1.16*spread*(1-spread);
        dummy.position.set(u+sin(angle)*r,h+.15+k*(.89+ring*1.72)+sin(spread*PI)*(.81+.53*sin(i)),v+cos(angle)*r);
        dummy.scale.setScalar((.023+.036*ring+.04*flash)*sin(k*PI));dummy.updateMatrix();
        dust.setMatrixAt(i,dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    };
  };
})(globalThis.Trail,THREE);
