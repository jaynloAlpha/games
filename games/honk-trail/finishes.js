// One draw per animated part. Preserve baked leaf shading and fibre UVs
// while batching glTF primitives. Surface coordinates stay attached to the mesh.
(function(T,G){
  const {PI,cos,sin}=Math;
  // Periodic value noise, mottling and fine flecks, shared by turf and props.
  function pigment(){
    let seed=347;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const n=512,data=new Uint8Array(n*n*4);
    const octaves=[4,8,16,32,64,128,256].map(k=>{
      const samples=Float32Array.from({length:k*k},rand);
      const step=n/k,curve=Float32Array.from({length:step},(_,i)=>{const x=i/step;return x*x*(3-2*x);});
      return (x,y)=>{
        const i=x/step|0,j=y/step|0,u=curve[x%step],v=curve[y%step];
        const a=i+1===k?0:i+1,b=(j+1)%k*k;
        return (samples[j*k+i]*(1-u)+samples[j*k+a]*u)*(1-v)+(samples[b+i]*(1-u)+samples[b+a]*u)*v;
      };
    });
    const [a,b,c,d,e,f,h]=octaves;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=(i+n*j)*4;
      data[k]=255*(.42*a(i,j)+.27*b(i,j)+.18*c(i,j)+.13*d(i,j));
      data[k+1]=255*(.32*d(i,j)+.26*e(i,j)+.22*f(i,j)+.2*h(i,j));
      data[k+2]=255*(.29*f(i,j)+.41*h(i,j)+.3*rand());
      data[k+3]=255*rand();
    }
    const tex=new G.DataTexture(data,n,n);
    tex.wrapS=tex.wrapT=G.RepeatWrapping;
    tex.minFilter=G.LinearMipmapLinearFilter;tex.magFilter=G.LinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  let texture;
  T.pigment=()=>texture??(texture=pigment());
  const wind={value:0},day={value:1},night={value:0},breeze={value:0},water={value:0},scarfWet={value:0};
  // Project the same openings through every layer of a crown, including
  // its closed interior. Trunks and fruit still cast solid shadows.
  let canopyDepth;
  T.castCanopy=function(tree){
    if(!canopyDepth){
      canopyDepth=new G.MeshDepthMaterial({depthPacking:G.RGBADepthPacking});
      canopyDepth.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{canopyClock:wind,canopyNoise:{value:T.pigment()}});
        const bridge='varying vec3 grove;\n';
        s.vertexShader=bridge+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec3 w=(modelMatrix*vec4(position,1.)).xyz;
          grove=vec3(w.xz+w.y*vec2(15.,10.)/21.,finish);
        `);
        s.fragmentShader=bridge+'uniform float canopyClock; uniform sampler2D canopyNoise;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
          if(abs(grove.z-6.)<.25){
            vec2 q=grove.xy;
            q+=.051*vec2(sin(q.y*1.73+canopyClock*1.45),cos(q.x*1.33+canopyClock*1.02));
            vec3 cells=texture2D(canopyNoise,q*.235).rgb;
            if(dot(cells,vec3(.58,.37,.05))>.548) discard;
          }
        `);
      };
    }
    tree.traverse(m=>{if(m.isMesh)m.customDepthMaterial=canopyDepth;});
  };

  // r149 PCFSoft uses 16 comparisons at a fixed radius. Estimate separation
  // in the sun's 84 m depth range and spend those taps on a widening penumbra.
  // Keep the built-in path on coarse displays and in the unshadowed journal.
  const disk=Array.from({length:12},(_,i)=>{
    const r=Math.sqrt((i+.5)/12),a=2.39996*i;
    return 'coverage += texture2DCompare(shadowMap, shadowCoord.xy + spread * vec2('+
      (r*cos(a)).toFixed(5)+','+(r*sin(a)).toFixed(5)+'), shadowCoord.z);';
  }).join('\n');
  const softened=G.ShaderChunk.shadowmap_pars_fragment.replace(
    /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/,`
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 deltaUV=vec2(1.2)/shadowMapSize;
      vec4 blocker=vec4(
        unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+deltaUV)),
        unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy-deltaUV)),
        unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(-deltaUV.x,deltaUV.y))),
        unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(deltaUV.x,-deltaUV.y))));
      vec4 gap=clamp((shadowCoord.z-blocker)*84.,0.,4.);
      float width=dot(gap,vec4(.25));
      vec2 spread=vec2(1.14+min(width*1.64,5.4))/shadowMapSize;
      float coverage=0.;
      ${disk}
      shadow=coverage/12.;
    `);
  // Feather the perimeter of the directional shadow map. A tall tower
  // can project well beyond its edge, even on a small walking camera.
  const feather=s=>s.replace('return shadow;',`
    vec2 margin=min(shadowCoord.xy,vec2(1.)-shadowCoord.xy);
    return mix(1.,shadow,smoothstep(.004,.15,min(margin.x,margin.y)));
  `);
  const softEdge=feather(softened),plainEdge=feather(G.ShaderChunk.shadowmap_pars_fragment);
  T.softLight=s=>{
    const soft=!matchMedia('(pointer:coarse)').matches&&innerWidth>=620;
    s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',soft?softEdge:plainEdge);
  };
  let glow;
  T.lamp=function(model){
    if(!glow){
      const halo=document.createElement('canvas');halo.width=halo.height=96;
      const ctx=halo.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
      for(const [k,c] of [[0,'#ffda93'],[.23,'#ff993a84'],[.56,'#ff862523'],[1,'#ff793400']])g.addColorStop(k,c);
      ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
      glow=new G.SpriteMaterial({map:new G.CanvasTexture(halo),transparent:true,blending:G.AdditiveBlending,depthWrite:false});
    }
    const sprite=new G.Sprite(glow);sprite.position.set(0,2.73,0);sprite.scale.setScalar(1.95);
    sprite.visible=false;model.add(sprite);model.userData.glow=sprite;
  };
  T.lampTime=t=>{night.value=t;if(glow)glow.opacity=.66*t;};
  T.night=night;
  T.artTime=(t,intensity,game)=>{
    wind.value=t;day.value=intensity;
    breeze.value=.31+.77*(game?.nature.gale||0)+.33*(game?.frolic.fabric.wind||0);
    water.value=game?.rooms.active?0:(game?.street?.rain??game?.life.rain??0);scarfWet.value=game?.frolic.fabric.scarf||0;
  };
  function family(mat,node){
    const name=mat.name.replace(/^(Mat|Village)/,'');
    // Fractional IDs share the woven response, but move around different seams.
    if(/Goose(Neck|Scarf)/.test(node)&&/^Scarf/.test(name))return 3.375;
    if(/Table/.test(node)&&/Canvas/.test(name))return 3.25;
    if(/^(Shop|Stall|Porch|Cafe)/.test(node)&&/Canvas/.test(name))return 3.1875;
    if(/^Tent/.test(node)&&/Oat|Peony|Lagoon|Milk/.test(name))return 3.1875;
    if(/Coat|Arm[LR]/.test(node)&&!/Skin|Peach|Boot|Metal|Gold|Brass|Button/.test(name))return 3.125;
    if(/^(PropHat|Flour|Gear|Yard)|Accessory|Leg[LR]/.test(node)&&/Denim|Canvas|Cloth|Jeans/.test(name))return 3.03125;
    if(/Brass|Metal|Gold|Copper|Bell/.test(name))return 4;
    if(/GooseWhite|GooseShade|Quill|Wool/.test(name))return 5;
    if(/Leaf|Petal|Canopy|Ivy|Mossy|Fern|Laurel|Bud|Sprout|Sunleaf|Meadow|Lush|Jade|Juniper|Needle/.test(name))return 6;
    if(/Apple|Fruit|Beak|Enamel|Glass|Window|Ink|LightBlue/.test(name))return 7;
    if(/Coat|Arm|Leg|Accessory|PropHat|GooseNeck/.test(node)&&!/Skin|Peach|Boot/.test(name))return 3;
    if(/Bark|Drift|Wood|Cedar|Timber|Oak|Walnut|Plank/.test(name)&&!/Head|Hair|Tail/.test(node))return 1;
    if(/Stone|Sandstone|Limestone|Slab|Tile|Rock|Plaster|Brick|Rouge|Clay/.test(name))return 2;
    if(/Scarf|Canvas|Cloth|Denim|Jeans|Cloak|Straw/.test(name))return 3;
    if(/Foam/.test(name))return 8;
    if(name==='Lamp')return 9;
    if(/^Pane(High|Low)?$/.test(name))return 11;
    if(/^(Skin|Peach|Blush)$/.test(name))return 10;
    return 0;
  }

  const common=`
    uniform sampler2D fibers;
    uniform float artClock,artSun,lampTime,clothWind,clothRain,clothDamp;
    varying vec3 vObject;
    varying vec2 vThread;
    varying float vSurface;
  `;
  function studio(mat){
    mat.customProgramCacheKey=()=> 'valley-surface-7';
    mat.onBeforeCompile=s=>{
      T.softLight(s);
      Object.assign(s.uniforms,{fibers:{value:T.pigment()},artClock:wind,artSun:day,lampTime:night,clothWind:breeze,clothRain:water,clothDamp:scarfWet});
      s.vertexShader=common+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vSurface=finish;vObject=position;vThread=uv;
        if(finish==3.0625){
          // The centre and eight ribs stay rigid under the wet parasol.
          float edge=smoothstep(.41,.92,length(position.xz));
          float bow=sin(4.*atan(position.x,position.z+.00001));
          transformed.y+=edge*bow*bow*clothWind*.037*sin(artClock*4.+position.x*5.+modelMatrix[3].z);
        }else if(finish>3.1&&finish<3.3){
          vec3 origin=modelMatrix[3].xyz;
          float gust=clothWind*sin(artClock*3.1+origin.x*.48+origin.z*.39+position.x*4.2+position.y*3.8);
          if(finish==3.125){
            float hem=1.-smoothstep(-.43,.19,position.y);
            transformed.z+=.017*gust*hem;
            transformed.x+=.009*hem*sin(artClock*4.2+position.z*8.);
          }else if(finish==3.25){
            transformed.z+=sign(position.z)*.051*gust*(1.-smoothstep(.53,.91,position.y));
          }else{
            transformed.z+=.024*gust*smoothstep(.25,.84,abs(position.z));
          }
        }
        if(finish==6.0&&uv.x<=-14.){
          float tip=-uv.x-14.;
          vec3 p=modelMatrix[3].xyz;
          float phase=artClock*1.56-dot(p.xz,vec2(.43,.21));
          float breeze=.026+.062*clothWind;
          transformed.xz+=tip*breeze*sin(phase+position.y*.41)*vec2(1.,.34);
          transformed.y+=tip*tip*breeze*.45*sin(phase*1.51+position.x+position.z);
        }
        if(finish==6.0&&uv.x>=3.&&uv.x<=5.&&uv.y>=0.&&uv.y<=1.){
          vec3 pivot=modelMatrix[3].xyz;
          float gust=sin(artClock*1.54-dot(pivot.xz,vec2(.43,.21)));
          float sway=gust+.31*sin(3.6*artClock+position.x*2.+position.z);
          float tip=(1.-uv.y)*smoothstep(.1,2.4,position.y);
          transformed.xz+=sway*(.021+.039*clothWind)*tip*vec2(1.,.38);
          transformed.y+=.023*tip*sin(artClock*2.4+position.x*3.+position.z);
        }
      `);
      s.fragmentShader=common+s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 st=vThread;
        vec2 paper=vObject.xy+vObject.z*vec2(.51,.77);
        vec4 fleck=texture2D(fibers,paper*.69);
        float grain=fleck.b-.5;
        float gloss=0.0,exponent=24.0,rim=.04,lightwrap=.0;
        if(vSurface<.5){
          diffuseColor.rgb*=1.+grain*.097;
          rim=.068;
        }else if(vSurface<1.5){
          // Knots and growth rings follow the longest axis of each plank.
          vec4 warp=texture2D(fibers,st*vec2(.63,.84));
          vec2 axis=vec2(st.x*.28,st.y*2.21+.124*warp.r+.017*warp.g);
          vec4 fibres=texture2D(fibers,axis);
          float ring=sin(94.*axis.y+5.*fibres.r+3.*warp.g);
          float streak=(fibres.g-.5)*.39+(fibres.r-.5)*.42+.051*ring+grain*.13;
          diffuseColor.rgb*=1.+streak*vec3(.86,1.,1.13);
          normal=normalize(normal+.066*vec3(fibres.gb-.5,0.));
          float soak=clothRain*clamp(.51+.45*streak+.21*grain,.15,.93);
          diffuseColor.rgb*=1.-vec3(.27,.32,.33)*soak;
          gloss=.049+.146*soak;
        }else if(vSurface<2.5){
          float stain=.32*(fleck.r-.5)+.22*(fleck.g-.5)+.31*grain;
          float seep=clothRain*smoothstep(-.24,.27,stain+.1*sin(13.*paper.x+fleck.g*3.)-.09*vObject.y+.24);
          diffuseColor.rgb*=(1.+stain)*(1.-.28*seep);
          normal=normalize(normal+.15*vec3(fleck.gb-.5,0.));gloss=.03+.18*seep;
        }else if(vSurface<3.5){
          float weave=texture2D(fibers,st*vec2(1.1,2.8)).a-.5;
          float damp=vSurface>3.32?clothDamp:(vSurface>3.01?clothRain*.54:0.);
          diffuseColor.rgb*=(1.+grain*.16+weave*.25+.095*(fleck.g-.5))*(1.-damp*vec3(.41,.35,.28));
          normal=normalize(normal+.052*vec3(weave,grain,0.));
          gloss=.016+.124*damp;rim=.142-.063*damp;lightwrap=.08;
        }else if(vSurface<4.5){
          gloss=.88;exponent=34.;rim=.24;
          diffuseColor.rgb*=.84+grain*.14;
          vec3 reflectDir=reflect(-normalize(vViewPosition),normal);
          diffuseColor.rgb*=.78+.49*smoothstep(-.16,.1,reflectDir.y)+.47*exp(-55.*pow(abs(reflectDir.y+.37),2.));
        }else if(vSurface<5.5){
          diffuseColor.rgb*=vec3(.92,.926,.977)*(1.+grain*.045);
          rim=.092;lightwrap=.12;gloss=.027;
        }else if(vSurface<6.5){
          diffuseColor.rgb*=1.+.18*grain+.27*(fleck.r-.5)+.2*(fleck.g-.5);
          if(st.x>=3.&&st.x<=5.){
            float across=abs(st.x-4.);
            float rib=1.-smoothstep(.013,.066,across);
            float vein=1.-smoothstep(.01,.072,abs(fract(5.2*(st.y-.29*across))-.5));
            float mid=smoothstep(.06,.5,st.y)*(1.-smoothstep(.81,.99,st.y));
            float tip=clamp(1.-st.y,0.,1.);
            float veins=mid*(rib*.39+vein*(1.-across)*.19);
            diffuseColor.rgb*=.66+.67*tip+veins;
            diffuseColor.rgb*=mix(vec3(.73,.9,1.04),vec3(1.24,1.05,.86),tip);
            normal=normalize(normal+vec3((fleck.rg-.5)*.14,0.));
          }
          lightwrap=.18;rim=.133;gloss=.041;
        }else if(vSurface<7.5){
          gloss=.32;exponent=53.;rim=.11;
          if(diffuseColor.r>diffuseColor.g*3.){
            diffuseColor.rgb*=vec3(1.03,.65,.93);
            lightwrap=.22;gloss=.57;exponent=26.;
          }
        }else if(vSurface<8.5){
          diffuseColor.rgb*=.83+.17*sin(vObject.y*42.+artClock*9.);
          gloss=.42;
        }
      `).replace('#include <output_fragment>',`
        #if NUM_DIR_LIGHTS > 0
          vec3 eyeDir=normalize(vViewPosition),keyDir=directionalLights[0].direction;
          float facing=max(0.,dot(eyeDir,normal)),key=max(0.,dot(keyDir,normal));
          float spec=pow(max(0.,dot(normal,normalize(keyDir+eyeDir))),exponent);
          float edge=pow(1.-min(1.,facing),3.);
          float lit=smoothstep(.005,.28,max(max(reflectedLight.directDiffuse.r,reflectedLight.directDiffuse.g),reflectedLight.directDiffuse.b));
          outgoingLight+=artSun*(vec3(1.,.83,.56)*gloss*spec*(.14+.86*lit)
            +diffuseColor.rgb*(lightwrap*(1.-key)*vec3(1.03,.86,.62)+edge*rim));
          // Thin leaves transmit backlight. Retain cool green at the
          // stem while the outer edge catches warm sunlight.
          if(abs(vSurface-6.)<.25&&st.x>=3.&&st.x<=5.){
            float through=pow(max(dot(eyeDir,-keyDir),0.),2.)+.29;
            float margin=pow(abs(st.x-4.),3.);
            float yellow=through*(.42+.8*margin)*clamp(1.-st.y,0.,1.);
            vec3 leaf=diffuseColor.rgb;
            // Light reflected off the lawn lifts the self-shadowed underside.
            float bounce=(1.-lit)*smoothstep(.05,.48,leaf.g)*(1.-.7*clamp(st.y,0.,1.));
            outgoingLight+=artSun*vec3(.095,.102,.014)*bounce;
            outgoingLight+=artSun*(leaf*vec3(.62,.4,.07)*yellow+
               vec3(.063,.087,.011)*yellow*smoothstep(.12,.31,leaf.g));
          }
          if(vSurface>8.5&&vSurface<9.5)outgoingLight+=vec3(1.,.56,.122)*lampTime;
          if(vSurface>10.5){
            // Keep the sill dimmer than the upper panes. They stay cool
            // in the day and turn to an amber gradient after sunset.
            float windowLevel=clamp(diffuseColor.g*2.5,.18,1.);
            float flicker=.021*sin(artClock*3.11+paper.x)+.016*sin(artClock*6.43);
            float glow=(.32+.61*windowLevel+flicker)*(.69+.31*smoothstep(-.2,1.86,vObject.y));
            outgoingLight+=lampTime*vec3(1.,.49,.115)*glow;
          }else if(vSurface>9.5){
            outgoingLight+=artSun*diffuseColor.rgb*vec3(.28,.235,.19)*(1.-lit*.72);
          }
          if(vSurface>4.5&&vSurface<5.5){
            outgoingLight=mix(outgoingLight,vec3(.92,.948,1.04)*outgoingLight,.48*(1.-lit));
            vec3 hot=max(vec3(0.),outgoingLight-.76);
            outgoingLight=min(vec3(.76),outgoingLight)+hot/(1.+hot*3.1);
          }
        #endif
        #include <output_fragment>
      `);
    };
    return mat;
  }
  let parasol;
  T.parasolPaint=()=>parasol??=studio(new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide}));
  function pool(){
    const mat=new G.MeshLambertMaterial({color:0xffffff});
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{artClock:wind,artSun:day,lampTime:night,fibers:{value:T.pigment()}});
      s.vertexShader=common+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vObject=position;');
      s.fragmentShader=common+s.fragmentShader.replace('#include <color_fragment>',`
        vec2 p=vObject.xz;
        vec3 a=texture2D(fibers,p*.49+artClock*vec2(.028,.02)).rgb;
        vec3 b=texture2D(fibers,p.yx*.37-artClock*vec2(.013,.021)).rgb;
        float d=length(vec2(abs(p.x),p.y)-vec2(.785,.56));
        float ring=sin(58.*d-9.*artClock+a.r*3.);
        float caustic=1.-smoothstep(.018,.087,abs(a.g-b.r));
        float band=sin(p.y*69.+a.g*13.+b.b*6.+artClock*2.3);
        float shine=smoothstep(.56,.74,a.r*.6+b.g*.4);
        diffuseColor.rgb=mix(vec3(.019,.177,.193),vec3(.206,.579,.477),.25*a.r+.6*smoothstep(.62,1.19,length(p)));
        diffuseColor.rgb+=vec3(.09,.137,.093)*caustic*(.35+.25*band)+vec3(.45,.47,.37)*smoothstep(.82,1.,band)*shine;
        diffuseColor.rgb+=vec3(.64,.78,.69)*(shine*.65+smoothstep(.71,.98,ring)*(1.-smoothstep(.07,.39,d))*.8+.62*(1.-smoothstep(.05,.12,d)));
      `);
    };
    return mat;
  }
  T.palette=function(scene){
    const paint=studio(new G.MeshLambertMaterial({vertexColors:true}));
    const leaves=studio(new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide}));
    const groups=[];
    scene.traverse(o=>{if(o.isGroup&&o.children.some(m=>m.isMesh))groups.push(o);});
    function add(geo,m){
      const {position:p,color,uv}=geo.attributes,c=m.material.color;
      const rgb=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){
        rgb[3*i]=c.r*(color?color.getX(i):1);
        rgb[3*i+1]=c.g*(color?color.getY(i):1);
        rgb[3*i+2]=c.b*(color?color.getZ(i):1);
      }
      geo.setAttribute('color',new G.BufferAttribute(rgb,3));
      const surface=family(m.material,m.name);
      geo.setAttribute('finish',new G.BufferAttribute(new Float32Array(p.count).fill(surface),1));
      // Broad leaves reserve U=3..5 for the vein shader. A fir's generated
      // planar coordinates also cross that interval, but are not leaf UVs.
      if(surface===6&&uv&&m.parent?.name.startsWith('TreeFir'))uv.array.fill(0);
      if(!uv){
        const arr=new Float32Array(2*p.count);
        for(let i=0;i<p.count;i++){arr[i*2]=p.getX(i)+p.getZ(i)*.34;arr[i*2+1]=p.getY(i)+p.getZ(i)*.66;}
        geo.setAttribute('uv',new G.BufferAttribute(arr,2));
      }
    }
    for(const group of groups){
      const parts=group.children.filter(m=>m.isMesh&&!m.children.length&&/_\d+$/.test(m.name)&&
        m.position.lengthSq()<.00001&&m.scale.distanceTo(new G.Vector3(1,1,1))<.001);
      if(parts.length<2)continue;
      const merged=new G.BufferGeometry(),indices=[];
      for(const m of parts)add(m.geometry,m);
      for(const key of ['position','normal','color','uv','finish']){
        const size=parts[0].geometry.attributes[key].itemSize;
        const len=parts.reduce((a,m)=>a+m.geometry.attributes[key].array.length,0);
        const values=new Float32Array(len);let k=0;
        for(const m of parts){
          const data=m.geometry.attributes[key].array;
          values.set(data,k);k+=data.length;
        }
        merged.setAttribute(key,new G.BufferAttribute(values,size));
      }
      let offset=0;
      for(const m of parts){
        for(const index of m.geometry.index.array)indices.push(index+offset);
        offset+=m.geometry.attributes.position.count;group.remove(m);
      }
      merged.setIndex(indices);
      const mesh=new G.Mesh(merged,paint);mesh.name=group.name+'Paint';group.add(mesh);
    }
    scene.traverse(o=>{
      if(!o.isMesh)return;
      if(o.name==='FountainWater'){o.material=pool();o.receiveShadow=true;return;}
      if(o.material!==paint)add(o.geometry,o);
      o.material=/^(Tree|Hedge|Verge|Posy|GooseWing|Rush|Lily)/.test(o.name)?leaves:paint;
      o.castShadow=!/^SpringJets/.test(o.name);o.receiveShadow=true;
      if(o.name.startsWith('GooseWing')){
        const {position,color}=o.geometry.attributes;
        for(let i=0;i<position.count;i++){
          const k=.73+.197*T.smooth(-.17,.21,position.getY(i))+.065*T.smooth(.96,1.75,Math.abs(position.getX(i)));
          color.setXYZ(i,k*color.getX(i),k*color.getY(i),(.27+.73*k)*color.getZ(i));
        }
      }
    });
  };
})(globalThis.Trail,THREE);
