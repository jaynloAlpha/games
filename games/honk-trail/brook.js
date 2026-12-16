// The creek shares its channel, water level and all three crossing profiles with world.js.
(function(T,G){
  'use strict';
  const {sin,cos,PI,abs,min,max,floor,hypot}=Math;
  const tint=hex=>new G.Color(hex).convertSRGBToLinear();
  const level=-.27;

  // One seamless tile. R is a slow wave field, G the colour of submerged pebbles,
  // B the broken edge of a ripple and A the grain of a board. Baked once at load.
  function paintTile(rand){
    const n=256,rgba=new Uint8Array(n*n*4);
    const noise=Float32Array.from({length:4096},rand);
    function sample(u,v,k){
      const x=u*k,y=v*k,i=floor(x),j=floor(y),a=T.smooth(0,1,x-i),b=T.smooth(0,1,y-j);
      const s=i%k,t=(i+1)%k,r=(j%k)*64,l=((j+1)%k)*64;
      return (noise[r+s]*(1-a)+noise[r+t]*a)*(1-b)+(noise[l+s]*(1-a)+noise[l+t]*a)*b;
    }
    const centers=Array.from({length:16*16},()=>[.12+.76*rand(),.12+.76*rand(),rand()]);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=(y*n+x)*4,u=x/n,v=y/n;
      const broad=sample(u,v,4),soft=sample(u,v,9),grain=sample(u,v,37);
      const swirl=.46*broad+.33*soft+.14*sample(u,v,18)+.07*grain;
      const px=u*16+.33*broad,py=v*16+.28*soft;
      let d1=9,d2=9,shade=0;
      for(let z=floor(py)-1;z<=floor(py)+1;z++)for(let k=floor(px)-1;k<=floor(px)+1;k++){
        const q=centers[(z&15)*16+(k&15)];
        const dx=k+q[0]-px,dy=z+q[1]-py,d=dx*dx+dy*dy;
        if(d<d1){d2=d1;d1=d;shade=.26+.54*q[2]-.095*dx-.11*dy;}
        else if(d<d2)d2=d;
      }
      const border=T.smooth(.0,.09,d2-d1);
      const wave=.28*soft+.48*sample(u,v,21)+.24*grain;
      const stripe=sin(PI*2*(24*v+.48*broad+.61*soft+.31*grain));
      rgba[i]=255*swirl;
      rgba[i+1]=255*(.62*shade*(.89+.11*border)+.38*grain);
      rgba[i+2]=255*(1-T.smooth(.008,.122,abs(.5-wave)));
      rgba[i+3]=255*(.17+.33*broad+.24*grain+.13*soft+.13*stripe);
    }
    const tex=new G.DataTexture(rgba,n,n);
    tex.wrapS=tex.wrapT=G.RepeatWrapping;
    tex.generateMipmaps=true;tex.minFilter=G.LinearMipmapLinearFilter;tex.magFilter=G.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  }

  // Retain Lambert shadow/fog chunks, including the time-of-day light rig.
  function painted(name,tile,fragment,uniforms={}){
    const m=new G.MeshLambertMaterial({vertexColors:true});
    m.customProgramCacheKey=()=>'brook-'+name;
    m.onBeforeCompile=s=>{
      s.uniforms.creekTile={value:tile};
      Object.assign(s.uniforms,uniforms);
      const shared='varying vec2 creekUV;\nvarying vec3 creekPoint;\n';
      s.vertexShader=shared+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncreekUV=uv; creekPoint=position;');
      s.fragmentShader=shared+'uniform sampler2D creekTile;\n'+
        Object.keys(uniforms).map(n=>'uniform '+(uniforms[n].value.isTexture?'sampler2D':'float')+' '+n+';\n').join('')+
        s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment);
    };
    return m;
  }

  // Signed-distance stamps follow the stream in local coordinates. Ripples bend
  // around the actual line where each rock or piling intersects the surface.
  function contours(){
    const w=128,h=1024,pixels=new Uint8Array(w*h*4).fill(255);
    const texture=new G.DataTexture(pixels,w,h);
    texture.magFilter=texture.minFilter=G.LinearFilter;
    // Green stores sky visibility. The underside of the span and its
    // reflected silhouette stay dark even when the shadow map is disabled.
    for(let j=0;j<h;j++){
      const z=(j+.5-512)/16;
      const distance=min(...T.crossings.map(b=>abs(z-b)));
      const exposure=255*T.smooth(.93,2.35,distance);
      for(let k=0;k<w;k++)pixels[4*(j*w+k)+1]=exposure;
    }
    function stamp(x,z,rx,rz,square=false){
      const a=max(0,floor((z-rz-.6)*16+512)),b=min(h,Math.ceil((z+rz+.6)*16+512));
      for(let j=a;j<b;j++){
        const v=(j+.5-512)/16,mid=T.stream(v);
        const left=max(0,floor((x-mid-rx-.6)*16+64)),right=min(w,Math.ceil((x-mid+rx+.6)*16+64));
        for(let k=left;k<right;k++){
          const dx=(mid+(k+.5-64)/16-x)/rx,dz=(v-z)/rz;
          const norm=square?Math.pow(dx**4+dz**4,.25):hypot(dx,dz);
          const dist=(norm-1)*min(rx,rz);
          const i=4*(j*w+k);
          pixels[i]=min(pixels[i],max(0,255*(dist+.2)/.78));
        }
      }
    }
    return {stamp,texture};
  }
  function water(scene,tile,clock,shore,daylight){
    // The surface is level. Keep triangles only along the channel and lake,
    // with a lip under the terrain to cover its finer tessellation at the bend.
    const geo=new G.PlaneGeometry(26,68,52,136);
    geo.rotateX(-PI/2);geo.translate(-3,level,0);
    const {position:p,uv}=geo.attributes,colors=[];
    const deep=tint(0x236664),pale=tint(0x7db693),c=new G.Color();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),u=x-T.stream(z);
      const depth=max(2.27-abs(u),.36+(1-T.lake(x,z))*5.6);
      c.copy(pale).lerp(deep,T.smooth(-.1,1.72,depth));
      colors.push(c.r,c.g,c.b);uv.setXY(i,.5+u/8,depth);
    }
    const indices=[],original=geo.index.array;
    for(let i=0;i<original.length;i+=3){
      const a=original[i],b=original[i+1],c=original[i+2];
      if(max(uv.getY(a),uv.getY(b),uv.getY(c))>-.55)indices.push(a,b,c);
    }
    geo.setIndex(indices);
    geo.setAttribute('color',new G.Float32BufferAttribute(colors,3));
    shore.texture.needsUpdate=true;
    const mat=painted('water',tile,`
      vec2 q=creekPoint.xz;
      float t=creekTime;
      vec2 flow=vec2(.013,-.046)*t;
      vec4 a=texture2D(creekTile,q*vec2(.13,.21)+flow);
      vec4 b=texture2D(creekTile,q*vec2(.211,.37)-flow.yx*.36+.09*(a.r-.5));
      vec2 wobble=vec2(a.r-.5,b.r-.5);
      vec4 bed=texture2D(creekTile,q*.216+.153*wobble);
      vec2 bank=texture2D(creekShore,vec2(creekUV.x,.5+q.y/64.)).rg;
      float rock=bank.r*.78-.2;
      float sky=clamp(bank.g+.42*wobble.x+.21*wobble.y,0.,1.);
      float shoal=1.-smoothstep(0.,1.74,creekUV.y);
      vec3 base=diffuseColor.rgb*(.93+.64*wobble.x+.83*wobble.y);
      base+=vec3(.27,.26,.078)*(bed.g-.449)*(.33+.87*shoal);
      base=mix(base,vec3(.007,.039,.046),.81*(1.-smoothstep(.0,.42,rock)));
      base*=.34+.66*sky;
      // A bright, interrupted lip at the contact line and an outgoing eddy.
      float crest=rock+.104*wobble.x+.065*wobble.y;
      float inner=1.-smoothstep(.006,.034,abs(crest-.031));
      float outer=1.-smoothstep(.0,.024,abs(crest-.124-.051*sin(2.4*t+6.*q.y)));
      float foam=(inner+outer*smoothstep(.22,.61,bed.g))*smoothstep(.35,.62,b.r);
      float swash=1.-smoothstep(.01,.034,abs(creekUV.y-.076+.16*wobble.y));
      foam+=.54*swash*smoothstep(.46,.72,a.r);
      // Short, wind-stretched patches of sky and gold break up the reflection.
      vec4 sparkle=texture2D(creekTile,q*vec2(.223,1.38)+wobble*.21+flow*.49);
      float light=smoothstep(.48,.78,.52*a.r+.31*b.r+.17*bed.r)*sky*creekDay;
      float fleck=smoothstep(.54,.88,sparkle.r+.23*sparkle.b);
      vec3 sun=mix(vec3(.59,.86,1.),vec3(1.88,.91,.186),smoothstep(.35,.57,bed.r));
      base+=vec3(.044,.098,.159)*(.4+b.r)*sky*sparkle.r;
      float shimmer=sin(q.y*54.+wobble.x*19.+b.r*8.+t*1.7);
      float sparkleEdge=smoothstep(.78,.99,shimmer)*smoothstep(.42,.69,a.b);
      base+=sun*light*(.047+fleck*fleck*(.29+1.32*a.b)+.63*sparkleEdge);
      base+=vec3(.014,.059,.044)*sky*smoothstep(.48,.77,b.b);
      diffuseColor.rgb=mix(max(base,vec3(.004)),vec3(.78,.959,.924)*(.44+.56*sky),min(1.,foam));
    `,{creekTime:clock,creekDay:daylight,creekShore:{value:shore.texture}});
    const mesh=new G.Mesh(geo,mat);mesh.name='Creek surface';mesh.receiveShadow=true;scene.add(mesh);
  }

  // One indexed batch for the whole span and one per bank section.
  function batch(){
    const xyz=[],rgb=[],uv=[],index=[],normals=[];
    function point(x,y,z,c,u,v,k=1){
      xyz.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k);uv.push(u,v);
      return xyz.length/3-1;
    }
    function mesh(material){
      const geo=new G.BufferGeometry();
      for(const [name,values,length] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])
        geo.setAttribute(name,new G.Float32BufferAttribute(values,length));
      geo.setIndex(index);
      if(normals.length)geo.setAttribute('normal',new G.Float32BufferAttribute(normals,3));
      else geo.computeVertexNormals();
      const m=new G.Mesh(geo,material);m.castShadow=m.receiveShadow=true;return m;
    }
    return {point,mesh,index,normals,get length(){return xyz.length/3;}};
  }

  function bridges(scene,tile,shore,rand){
    const wood=painted('oak',tile,`
      if(creekUV.y>=0.0){
        vec4 grain=texture2D(creekTile,creekUV);
        float fibers=texture2D(creekTile,creekUV*vec2(1.9,3.1)).a;
        float wash=texture2D(creekTile,creekPoint.xz*vec2(.155,.238)+.03*grain.r).r;
        float rail=abs(abs(creekPoint.z)-1.29);
        float post=abs(mod(creekPoint.x+.86,1.72)-.86);
        float occlusion=(1.-smoothstep(.12,.58,length(vec2(post,rail))))*
           (1.-smoothstep(.25,.72,creekPoint.y));
        diffuseColor.rgb*=.965+.94*(grain.a-.53)+.31*(grain.r-.5)+.19*(fibers-.5);
        diffuseColor.rgb*=mix(vec3(.69,.62,.58),vec3(1.34,1.18,1.05),smoothstep(.17,.77,wash));
        diffuseColor.rgb*=1.-.42*occlusion;
      }
    `);
    const pieces=batch(),p=new G.Vector3(),n=new G.Vector3();
    const bolt=new G.SphereGeometry(1,8,5);
    function part(geo,x,y,z,color,angle,axis,w=1,h=1,d=1){
      const offset=pieces.length,c=tint(color);
      const {position,normal}=geo.attributes,u=rand(),v=rand()+2;
      const ca=cos(angle),sa=sin(angle);
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
        const a=axis==='x'?p.x:axis==='y'?p.y:p.z;
        const b=axis==='x'?p.y+p.z:axis==='y'?p.x+p.z:p.x+p.y;
        const xx=x+w*p.x*ca-h*p.y*sa,yy=y+w*p.x*sa+h*p.y*ca;
        const k=axis?(.82+.18*T.smooth(-.07,.065,p.y))*(.6+.4*T.smooth(level,.14,yy)):1;
        pieces.point(xx,yy,z+p.z*d,c,u+a*.33,axis?v+b*.94:-1,k);
        pieces.normals.push(n.x*ca-n.y*sa,n.x*sa+n.y*ca,n.z);
      }
      for(const i of geo.index.array)pieces.index.push(offset+i);
    }
    const cache=new Map();
    function block(x,y,z,w,h,d,r,c,ang=0){
      const key=[w,h,d,r].join('/');
      if(!cache.has(key))cache.set(key,T.roundBlock(w,h,d,r));
      part(cache.get(key),x,y,z,c,ang,w>h&&w>d?'x':h>d?'y':'z');
    }
    const step=7.30/23;
    function arch(x){return .062+.19*max(0,1-(x/3.65)**2);}
    // All crossings share a profile. Author once and reuse the geometry.
    for(let j=-11;j<=11;j++){
      const x=j*step,y=arch(x),a=Math.atan(-.38*x/(3.65*3.65));
      block(x,y-.097,0,step-.012,.194,2.71,.022,
        [0xab6d3c,0xe9a75f,0xc38349,0xd39558,0xe7994d][floor(5*rand())],a);
      for(const s of [-1,1])part(bolt,x,y-.001,s*1.095,0x744336,a,null,.019,.009,.019);
    }
    for(const s of [-1,1]){
      const z=s*1.29;
      for(let i=-2;i<=2;i++){
        const x=1.72*i,y=arch(x);
        // Driven posts go below the riverbed. Compact rails leave the player visible.
        block(x,y+.08,z,.222,1.85,.224,.031,0x8d562e);
        block(x,y+1.02,z,.241,.104,.246,.032,0xd69142);
        block(x,y+1.079,z,.193,.036,.196,.017,0xe9ae55);
        for(const h of [.712,-.148]){
          part(bolt,x,y+h,z+s*.113,0x594537,0,null,.048,.048,.028);
        }
        if(i===2)continue;
        const center=x+.86,h=arch(center),a=Math.atan((arch(x+1.72)-y)/1.72);
        block(center,h+.706,z,1.74,.159,.146,.022,0xb87543,a);
        block(center,h-.22,z-.054*s,1.74,.269,.174,.017,0x8c522f,a);
        block(center,h+.026,z-.083*s,1.74,.077,.112,.016,0x885125,a);
      }
    }
    const model=pieces.mesh(wood);
    for(const z of T.crossings){
      const x=T.stream(z),obj=model.clone();
      obj.name='Orchard timber bridge';obj.position.set(x,0,z);scene.add(obj);
      for(const s of [-1,1])for(let i=-1;i<=1;i++)shore.stamp(x+1.72*i,z+s*1.29,.131,.131);
    }
    bolt.dispose();for(const g of cache.values())g.dispose();
  }

  function banks(scene,tile,shore,rand,mobile){
    const material=painted('stone',tile,`
      if(creekUV.y>-.5){
        vec2 st=creekPoint.xz+creekPoint.y*vec2(.29,.87);
        vec4 mottling=texture2D(creekTile,st*.69);
        float fine=texture2D(creekTile,st*1.87).r;
        float moss=smoothstep(.517,.656,creekUV.x+.53*mottling.r+.32*fine-.43);
        vec3 growth=mix(vec3(.055,.144,.019),vec3(.481,.565,.063),mottling.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,growth,moss);
        diffuseColor.rgb*=.979+.68*(mottling.r-.5)+.47*(fine-.5)+.28*(mottling.g-.46);
      }
    `);
    material.side=G.DoubleSide;
    const dry=[0x948583,0x938b99,0x9f9586,0xad9f8e].map(tint),wet=tint(0x333e46);
    const green=[0x659439,0xa7b93c,0x679b41,0x517c37,0x9cb340].map(tint);
    const petals=[0xfff8e3,0x86aaff,0xadbef3].map(tint),pollen=tint(0xffb51d);
    const scratch=new G.Color();
    function stone(b,x,z,w,d,h,big){
      const count=big?11:7,base=dry[floor(rand()*dry.length)],angle=rand()*PI;
      const moss=big?.62+rand()*.28:.21;
      // The head and foot of a slab are slightly offset. Use the same
      // fourth-power profile for the foam so its corners follow the stone.
      const rim=[];
      for(let i=0;i<count;i++){
        const a=i*2*PI/count+angle;
        const r=(.934+.128*rand())/Math.pow(cos(a)**4+sin(a)**4,.25);
        rim.push([w*r*cos(a),d*r*sin(a),.869+.137*rand()+.06*cos(a+angle),rand()]);
      }
      const rings=[[.81,-.287],[1,0],[.99,.047],[.939,.79*h],[.888,.913*h],[.802,.99*h],[.51,h]];
      const start=b.length;
      for(let j=0;j<rings.length;j++){
        const [r,dy]=rings[j];
        rim.forEach(([dx,dz,s,f],i)=>{
          const y=level+(j<3?dy:dy*s);
          const col=scratch.copy(wet).lerp(base,T.smooth(.016,.162,y-level));
          const bevel=j>2?.093*(f-.5):0,tilt=max(0,y-level)*.144;
          const q=b.point(x+dx*(r+bevel)+tilt*cos(angle),y,z+dz*(r+bevel)+tilt*sin(angle),
            col,j>4?moss*(.64+.62*f):j===4?.41*f:0,0,(.76+.32*f)*(j<4?.77:1.06));
          if(j){
            const next=i===count-1?q+1-count:q+1;
            b.index.push(q-count,q,next-count, next-count,q,next);
          }
        });
      }
      const center=b.point(x,level+h*.996,z,base,moss,0);
      const top=start+count*(rings.length-1);
      for(let i=0;i<count;i++)b.index.push(center,top+(i+1)%count,top+i);
      shore.stamp(x,z,.969*w,.969*d,true);
    }
    // The outer leaves roll back, giving each cluster a low, rounded silhouette.
    function tuft(b,x,y,z,h){
      // Advance the generator identically on all devices so rock positions
      // and hero flowers remain stable when the grass budget changes.
      for(let j=0;j<10;j++){
        const a=j*2.4+x,s=sin(a),c=cos(a),col=green[j%green.length];
        const size=h*(.54+.65*rand()),bend=.22+rand()*.95;
        if(mobile&&j>=6)continue;
        const width=size*(j%3?.116:.177);
        for(let k=0;k<6;k++){
          const f=[0,.28,.56,.79,.94,1][k],arc=size*(.064+bend*f*f*.74);
          const w=width*[.37,.82,1,.95,.63,.096][k];
          for(const side of [-1,1]){
            const p=b.point(x+s*arc+c*w*side,y+size*(f-.42*bend*f*f*f),z+c*arc-s*w*side,
              col,0,-1,.48+.63*f);
            if(k&&side===1)b.index.push(p-3,p-2,p-1,p-1,p-2,p);
          }
        }
      }
    }
    function bloom(b,x,z,kind,phase,h,r){
      const y=T.land(x,z)-.021,dx=.104*sin(phase),dz=.109*cos(phase);
      for(let j=0;j<4;j++){
        const t=j/3,u=x+dx*t*t,v=z+dz*t,w=.012-.005*t;
        const k=b.point(u-w,y+t*h,v,green[2],0,-1,.61+.46*t);
        b.point(u+w,y+t*h,v,green[2],0,-1,.61+.46*t);
        if(j)b.index.push(k-2,k-1,k,k,k-1,k+1);
      }
      // Broad rosette at the foot of each spray. The longer leaves droop.
      for(let j=0;j<(mobile?3:5);j++){
        const a=j*2.4+phase,size=.124+.063*cos(j*4+phase),c=cos(a),s=sin(a),leaf=green[j%4];
        const k=b.point(x,y+.012,z,leaf,0,-1,.41);
        for(let pair=0;pair<2;pair++){
          const run=size*(pair?.83:.41),w=size*(pair?.173:.215);
          for(const side of [-1,1])b.point(x+run*c+w*s*side,y+size*(pair?.86:.64),
            z+run*s-w*c*side,leaf,0,-1,pair?1.09:.83);
        }
        b.point(x+size*c,y+size*.768,z+size*s,leaf,0,-1,1.18);
        b.index.push(k,k+1,k+2,k+1,k+3,k+4,k+4,k+2,k+1,k+3,k+5,k+4);
      }
      const head=y+h,tilt=.46+.16*sin(phase),count=kind?7:6;
      const center=b.point(x+dx,head+.017,z+dz+.008,pollen,0,-1);
      for(let j=0;j<count;j++){
        const a=j*PI*2/count+phase;
        const lobe=(t,u,shade)=>b.point(x+dx+r*t*sin(u),head-tilt*r*t*cos(u)+.019*t*t,
          z+dz+.84*r*t*cos(u),shade,0,-1);
        const k=lobe(.33,a-PI/count,pollen);lobe(.33,a+PI/count,pollen);
        b.index.push(center,k,k+1);
        const p=lobe(.272,a-.48,petals[kind]);
        lobe(.873,a-.322,petals[kind]);lobe(1.08,a,petals[kind]);
        lobe(.873,a+.322,petals[kind]);lobe(.272,a+.48,petals[kind]);
        b.index.push(p,p+1,p+2,p,p+2,p+4,p+4,p+2,p+3);
      }
    }
    for(const start of [-30,-18,-6,6]){
      const b=batch();
      for(const sign of [-1,1]){
        // Leave irregular gaps for the goose to get in and out of the stream.
        for(let z=start+.58;z<start+11.6;z+=1.41+1.13*rand()){
          if(T.crossings.some(h=>abs(h-z)<2.25))continue;
          const x=T.stream(z)+2.25*sign;
          if(T.lake(x,z)<1.1)continue;
          const big=rand()<.59;
          const w=big?.47+.19*rand():.268+.111*rand();
          const d=w*(.89+.61*rand());
          stone(b,x,z,w,d,big?.314+.117*rand():.127+.111*rand(),big);
          stone(b,x-.197*sign,z+.94*d,.16+.13*rand(),.19+.11*rand(),.086+.101*rand(),false);
          for(let i=0;i<(big?5:3);i++){
            const u=x+sign*(.35+.33*rand()),v=z+d*(i*.59-1.15);
            if(T.crossings.some(h=>abs(h-v)<1.58))continue;
            tuft(b,u,T.land(u,v)-.04,v,.21+.23*rand());
          }
          if(rand()<.72){
            const kind=rand()<.62?1:0;
            for(let i=0;i<4;i++){
              const u=x+sign*(w+.086+.27*rand()),v=z+.168*i-.25;
              const h=.217+.159*rand(),r=.053+.039*rand();
              bloom(b,u,v,i===1?1:i===3?0:kind,z+2.39*i,h,r);
              if(i===2&&big)bloom(b,u,v-.068,2,z+1.7,h*.79,r*.88);
            }
          }
        }
      }
      if(start===-6){
        // Blue sprays cluster by the bridge feet, leaving both landings clear.
        for(const side of [-1,1])for(const along of [-1,1]){
          const z=2+along*1.644,x=T.stream(z)+side*2.688;
          for(let k=0;k<7;k++){
            const a=k*2.368+along,u=x+side*(.18+.261*sin(a)),v=z+along*k*.103;
            bloom(b,u,v,[0,2,1,1,0,2,1][k],a,.287+.082*cos(k*4),.078+.017*sin(k));
          }
        }
      }
      const bank=b.mesh(material);bank.name='Slate and meadow bank';scene.add(bank);
    }
  }
  T.brook=function(scene,game,mobile){
    let seed=14399;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const tile=paintTile(rand),shore=contours(),clock={value:0},daylight={value:1};
    bridges(scene,tile,shore,rand);
    banks(scene,tile,shore,rand,mobile);
    water(scene,tile,clock,shore,daylight);
    return function update(p,time,range){
      clock.value=time;
      if(game.life){
        const {clock:t,rain}=game.life;
        daylight.value=(1-.94*T.smooth(328,395,t)*(1-T.smooth(465,480,t)))*(1-.91*rain);
      }
    };
  };
})(globalThis.Trail,THREE);

