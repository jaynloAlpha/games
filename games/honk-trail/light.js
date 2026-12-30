// Filter contact shadows separately so only nearby surfaces share a shadow.
// The diary, click coordinates, silhouettes and sprite overlays stay in the same camera.
(function(T,G){
  T.daylight=function(renderer,scene,cam,sun,low,hero,sky){
    // A camera crop sees the very same animated meshes as the main camera.
    // Only the goose and the item in its beak are in layer 1, never its shadow.
    const portrait=cam.clone(),center=new G.Vector3();
    // Small render list sharing already computed world matrices. Never
    // reparent the live objects, or traverse the landscape to draw the goose.
    const closeup=new G.Scene();
    closeup.matrixWorldAutoUpdate=false;closeup.fog=scene.fog;
    closeup.children.push(sun,sky,hero);
    let carried=null;
    const include=m=>m.layers.enable(1),exclude=m=>m.layers.disable(1);
    hero.traverse(include);include(sun);include(sky);
    function subject(item){
      if(item===carried)return;
      if(carried)carried.traverse(exclude);
      if(item)item.traverse(include);
      closeup.children.length=3;
      if(item)closeup.children.push(item);
      carried=item;
    }
    function renderCrop(target,material=null){
      const pass=portrait.layers.mask===2?closeup:scene;
      const old=renderer.shadowMap.autoUpdate,clear=renderer.autoClear,bg=pass.background;
      const override=pass.overrideMaterial,alpha=renderer.getClearAlpha();
      try{
        renderer.shadowMap.autoUpdate=false;
        renderer.autoClear=!!target;pass.background=null;pass.overrideMaterial=material;
        if(target)renderer.setClearAlpha(0);
        renderer.setRenderTarget(target);renderer.render(pass,portrait);
      }finally{
        renderer.autoClear=clear;pass.background=bg;pass.overrideMaterial=override;
        renderer.setClearAlpha(alpha);renderer.shadowMap.autoUpdate=old;
      }
    }
    if(!renderer.capabilities.isWebGL2&&!renderer.extensions.has('WEBGL_depth_texture')){
      // Older WebGL 1 hardware can still show a light silhouette behind scenery.
      const wash=new G.MeshBasicMaterial({color:0xffe4ae,transparent:true,opacity:.21,
        depthFunc:G.GreaterDepth,depthWrite:false});
      return (focus,quality,item)=>{
        subject(item);renderer.render(scene,cam);
        portrait.copy(cam);portrait.layers.set(1);
        if(hero.position.y>-.35)renderCrop(null,wash);
      };
    }
    const cut=new G.WebGLRenderTarget(1,1,{depthTexture:new G.DepthTexture(1,1,G.UnsignedIntType)});

    const path=new G.WebGLRenderTarget(low?144:240,low?144:240,{depthTexture:new G.DepthTexture(1,1,G.UnsignedIntType)});
    const buffer=new G.WebGLRenderTarget(1,1,{depthTexture:new G.DepthTexture(1,1,G.UnsignedIntType)});
    buffer.samples=low?0:Math.min(4,renderer.capabilities.maxSamples);
    const shadow=new G.WebGLRenderTarget(1,1,{depthBuffer:false,magFilter:G.NearestFilter,minFilter:G.NearestFilter});
    const size=new G.Vector2(),lens=new G.Vector2();
    const shadeScene=new G.Scene(),final=new G.Scene(),ortho=new G.OrthographicCamera(-1,1,1,-1,.1,4);
    ortho.position.z=1;
    const uniforms={birdZ:{value:0},trailColor:{value:path.texture},trailDepth:{value:path.depthTexture},veil:{value:0},
      birdDepth:{value:cut.depthTexture},birdColor:{value:cut.texture},crop:{value:new G.Vector4()},
      worldY:{value:new G.Vector4()},stroke:{value:2},ambient:{value:shadow.texture},texel:{value:new G.Vector2()},plate:{value:buffer.texture},distanceMap:{value:buffer.depthTexture},
      lens:{value:lens},clip:{value:new G.Vector2(cam.near,cam.far)},pixel:{value:new G.Vector2()},
      monument:{value:0},intensity:{value:1},detail:{value:1},focus:{value:10}};
    const vertexShader=`varying vec2 vTex;
        void main(){
          vTex=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`;
    const shared=`
        uniform sampler2D plate;
        // A lowp depth read on mobile turns a smooth incline into horizontal
        // steps. Reconstruct normals and compare depths at full precision.
        uniform highp sampler2D distanceMap;
        uniform vec2 lens,clip,pixel;
        uniform float intensity,detail,focus,monument;
        varying vec2 vTex;
        float eyeZ(vec2 u){
          float depth=texture2D(distanceMap,u).x;
          return clip.y*clip.x/(clip.y-(clip.y-clip.x)*depth);
        }
        vec3 eye(vec2 u){
          // A nearest depth sample belongs to its texel centre. Otherwise
          // the lower resolution contact pass darkens an entire scan line
          // whenever two adjacent rays round to the same depth sample.
          u=(floor(u/pixel)+.5)*pixel;
          return vec3((u*2.-1.)*lens,-1.)*eyeZ(u);
        }
    `;
    const occlusion=new G.ShaderMaterial({
      vertexShader,uniforms,depthWrite:false,depthTest:false,fragmentShader:shared+`
        float contact(vec3 p){
          vec3 u=eye(vTex+vec2(pixel.x,0.))-p,v=eye(vTex+vec2(0.,pixel.y))-p;
          vec3 a=p-eye(vTex-vec2(pixel.x,0.)),b=p-eye(vTex-vec2(0.,pixel.y));
          vec3 n=normalize(cross(abs(a.z)<abs(u.z)?a:u,abs(b.z)<abs(v.z)?b:v));
          vec2 radius=vec2(.335)/(-2.*p.z*lens);
          float theta=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
          vec2 ray=vec2(cos(theta),sin(theta));
          mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
          float sum=0.,count=0.;
          for(int i=0;i<14;i++){
            if(float(i)>=detail)break;
            float r=(float(i)+.63)/detail;
            vec2 sampleUV=vTex+ray*(pixel*1.6+radius*r*r);
            // Don't extrapolate edge texels into the contact kernel.
            if(any(greaterThan(abs(sampleUV-.5),vec2(.49999))))continue;
            vec3 d=eye(sampleUV)-p;
            float d2=dot(d,d);
            float angle=max(0.,dot(n,d)*inversesqrt(.000007+d2)-.082);
            sum+=angle*(1.-smoothstep(.023,.39,d2));
            count+=1.;
            ray=turn*ray;
          }
          return clamp(1.-sum*2.18/max(count,1.),.36,1.);
        }
        void main(){
          vec3 p=eye(vTex);
          float z=-p.z/64.;
          gl_FragColor=vec4(contact(p),floor(z*255.)/255.,fract(z*255.),1.);
        }`
    });
    const mat=new G.ShaderMaterial({
      vertexShader,uniforms,depthTest:false,depthWrite:false,fragmentShader:shared+`
        uniform highp sampler2D birdDepth;
        uniform sampler2D birdColor;
        uniform vec4 crop,worldY;
        uniform sampler2D trailColor;
        uniform highp sampler2D trailDepth;
        uniform float stroke,veil,birdZ;
        float coverage(vec2 uv){
          // Bilinear alpha gives the stroke a soft subpixel edge at all zoom levels.
          return texture2D(birdColor,uv).a;
        }
        vec3 uncover(vec3 base,float frontZ){
          vec2 uv=(vTex-crop.xy)*crop.zw+.5;
          if(any(greaterThan(abs(uv-.5),vec2(.499))))return base;
          float d=texture2D(birdDepth,uv).x;
          float z=clip.y*clip.x/(clip.y-(clip.y-clip.x)*d);
          float mask=1.-step(.99999,d);
          // The tiny depth bias ignores coincident feathers, shadows and MSAA edges.
          float behind=smoothstep(.043,.23,z-frontZ);
          // Only at a real overlap, softly transmit some of the path around
          // the player. Never accumulate opacity per leaf, wall or roof tile.
          if(veil>.005&&mask<.5){
            float t=texture2D(trailDepth,uv).r;
            float pathZ=clip.y*clip.x/(clip.y-(clip.y-clip.x)*t);
            float weight=.255*veil*(1.-smoothstep(.12,.46,length(uv-.5)));
            weight*=smoothstep(.16,.83,pathZ-frontZ)*(1.-step(.99999,t));
            weight*=1.-smoothstep(birdZ-.32,birdZ+.85,frontZ);
            return mix(base,texture2D(trailColor,uv).rgb,weight);
          }
          if(mask*behind<.001)return base;
          vec3 ray=vec3((vTex*2.-1.)*lens,-1.);
          float y=worldY.w+dot(ray,worldY.xyz)*z;
          // A dive should hide the submerged part of the animal.
          behind*=smoothstep(-.28,-.21,y);
          vec2 r=stroke*pixel*crop.zw;
          vec2 s=r*.7071;
          float ring=min(min(coverage(uv+vec2(r.x,0.)),coverage(uv-vec2(r.x,0.))),
                         min(coverage(uv+vec2(0.,r.y)),coverage(uv-vec2(0.,r.y))));
          ring=min(ring,min(min(coverage(uv+s),coverage(uv-s)),
                            min(coverage(uv+vec2(s.x,-s.y)),coverage(uv+vec2(-s.x,s.y)))));
          float inner=min(min(coverage(uv+vec2(r.x*.58,0.)),coverage(uv-vec2(r.x*.58,0.))),
                          min(coverage(uv+vec2(0.,r.y*.58)),coverage(uv-vec2(0.,r.y*.58))));
          vec4 subject=texture2D(birdColor,uv);
          vec3 plumage=subject.rgb/max(.01,subject.a);
          // Soften bright roof seams within the silhouette without bleaching
          // dark leaves or changing the uncovered side of a feather.
          vec3 scenery=base/(1.+.98*base);
          vec3 through=mix(scenery,plumage*.95+vec3(.045,.032,.015),.47);
          // Two tones stay legible on both pale walls and dark trees. Outline only
          // the outer silhouette, never the borders of individual feathers.
          vec3 ink=mix(vec3(1.,.877,.53),vec3(.034,.093,.076),inner);
          return mix(base,mix(through,ink,.90*(1.-ring)),behind*smoothstep(.13,.88,subject.a));
        }
        uniform highp sampler2D ambient;
        uniform vec2 texel;
        float filtered(float depth){
          vec2 accum=vec2(.015);
          for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec2 pos=vTex+texel*vec2(float(i),float(j));
            vec3 a=texture2D(ambient,pos).rgb;
            float z=64.*(a.g+a.b/255.);
            float dz=(depth-z)/(.067+.005*depth);
            float wt=1./((1.+4.*dz*dz)*(1.+float(i*i+j*j)*.71));
            accum+=vec2(a.r,1.)*wt;
          }
          return accum.x/accum.y;
        }
        void main(){
          vec3 p=eye(vTex);
          vec3 color=texture2D(plate,vTex).rgb;
          float ao=filtered(-p.z);
          float dist=length((vTex-.5)*vec2(1.,.91));
          float lensBlur=smoothstep(.56,1.31,abs(-p.z-focus)/focus)*(.55-.49*monument);
          vec2 blur=pixel*(1.04+1.59*lensBlur);
          vec3 halo=texture2D(plate,vTex+blur).rgb+texture2D(plate,vTex-blur).rgb
                   +texture2D(plate,vTex+vec2(-blur.x,blur.y)).rgb+texture2D(plate,vTex+vec2(blur.x,-blur.y)).rgb;
          color=mix(color,halo*.25,lensBlur);
          color+=max(halo*.25-.59,vec3(0.))*.13*intensity;
          color*=mix(vec3(.91,.94,1.),vec3(1.),ao)*ao;
          // Warm light bleeds into the middle tones. Roll off near-white
          // feathers instead of clipping the sunlit side of the goose.
          float tea=smoothstep(.23,.94,vTex.y)*(1.-smoothstep(.07,.79,vTex.x));
          color+=vec3(.024,.016,.003)*tea*intensity*intensity;
          float lum=dot(color,vec3(.246,.688,.066));
          float sunlit=smoothstep(.21,.71,lum)*intensity;
          color=mix(vec3(lum),color,1.036);
          color*=mix(vec3(.965,.995,1.018),vec3(1.149,1.056,.942),sunlit);
          color+=vec3(.012,.004,.007)*sunlit;
          vec3 excess=max(color-.835,vec3(0.));
          color=min(color,vec3(.835))+excess/(1.+2.98*excess);
          color*=1.-smoothstep(.34,.77,dist)*.196;
          gl_FragColor=vec4(uncover(max(color,vec3(.0)),-p.z),1.);
          #include <encodings_fragment>
        }`
    });
    const quad=new G.PlaneGeometry(2,2);
    final.add(new G.Mesh(quad,mat));shadeScene.add(new G.Mesh(quad,occlusion));
    return function draw(focus,quality,item,veil,output=null,density=1){
      if(output)size.set(output.width,output.height);
      else renderer.getDrawingBufferSize(size);
      if(!size.x||!size.y)return;
      const scale=output?.61:(low?.45:.61)*Math.sqrt(density);
      shadow.setSize(Math.ceil(size.x*scale),Math.ceil(size.y*scale));
      uniforms.texel.value.set(1/shadow.width,1/shadow.height);
      buffer.setSize(size.x,size.y);
      const tan=Math.tan(cam.fov*Math.PI/360);
      lens.set(tan*cam.aspect,tan);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      uniforms.intensity.value=sun.intensity;
      uniforms.detail.value=quality?low?7:14:6;
      uniforms.focus.value=focus;
      uniforms.monument.value=cam.userData.monument||0;
      renderer.setRenderTarget(buffer);renderer.render(scene,cam);
      subject(item);
      portrait.copy(cam);portrait.layers.set(1);
      center.copy(hero.position);center.y+=.87;
      center.applyMatrix4(cam.matrixWorldInverse);
      uniforms.birdZ.value=-center.z;
      const span=Math.max(64,16*Math.ceil(size.y*2.48/(16*tan*Math.max(1,-center.z-1.65))));
      center.applyMatrix4(cam.projectionMatrix);
      const cx=Math.round((center.x+1)*size.x*.5)/size.x;
      const cy=Math.round((center.y+1)*size.y*.5)/size.y;
      const sx=size.x/span,sy=size.y/span;
      uniforms.crop.value.set(cx,cy,sx,sy);
      const e=portrait.projectionMatrix.elements;
      e[0]*=sx;e[5]*=sy;e[8]=(e[8]+2*cx-1)*sx;e[9]=(e[9]+2*cy-1)*sy;
      portrait.projectionMatrixInverse.copy(portrait.projectionMatrix).invert();
      const y=cam.matrixWorld.elements;
      uniforms.worldY.value.set(y[1],y[5],y[9],y[13]);
      uniforms.stroke.value=T.clamp(size.y/(focus*tan)*.018,2.25,5.2);
      const edge=Math.min(low?288:576,Math.max(128,Math.ceil(span/32)*32));
      cut.setSize(edge,edge);renderCrop(cut);
      uniforms.veil.value=veil;
      if(veil>.005){portrait.layers.set(0);renderCrop(path);}
      renderer.setRenderTarget(shadow);renderer.render(shadeScene,ortho);
      renderer.setRenderTarget(output);renderer.render(final,ortho);
    };
  };
})(globalThis.Trail,THREE);
