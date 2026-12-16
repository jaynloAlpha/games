// Filter contact shadows separately so only nearby surfaces share a shadow.
// The diary, click coordinates, silhouettes and sprite overlays stay in the same camera.
(function(T,G){
  T.daylight=function(renderer,scene,cam,sun,low){
    const direct=()=>renderer.render(scene,cam);
    if(!renderer.capabilities.isWebGL2)return direct;
    const buffer=new G.WebGLRenderTarget(1,1,{depthTexture:new G.DepthTexture(1,1,G.UnsignedIntType)});
    buffer.samples=low?0:Math.min(4,renderer.capabilities.maxSamples);
    const shadow=new G.WebGLRenderTarget(1,1,{depthBuffer:false,magFilter:G.NearestFilter,minFilter:G.NearestFilter});
    const size=new G.Vector2(),lens=new G.Vector2();
    const shadeScene=new G.Scene(),final=new G.Scene(),ortho=new G.OrthographicCamera(-1,1,1,-1,.1,4);
    ortho.position.z=1;
    const uniforms={ambient:{value:shadow.texture},texel:{value:new G.Vector2()},plate:{value:buffer.texture},distanceMap:{value:buffer.depthTexture},
      lens:{value:lens},clip:{value:new G.Vector2(cam.near,cam.far)},pixel:{value:new G.Vector2()},
      intensity:{value:1},detail:{value:1},focus:{value:10}};
    const vertexShader=`varying vec2 vTex;
        void main(){
          vTex=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`;
    const shared=`
        uniform sampler2D plate,distanceMap;
        uniform vec2 lens,clip,pixel;
        uniform float intensity,detail,focus;
        varying vec2 vTex;
        float eyeZ(vec2 u){
          float depth=texture2D(distanceMap,u).x;
          return clip.y*clip.x/(clip.y-(clip.y-clip.x)*depth);
        }
        vec3 eye(vec2 u){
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
            vec3 d=eye(vTex+ray*(pixel*1.6+radius*r*r))-p;
            float d2=dot(d,d);
            float angle=max(0.,dot(n,d)*inversesqrt(.000007+d2)-.082);
            sum+=angle*(1.-smoothstep(.023,.39,d2));
            count+=1.;
            ray=turn*ray;
          }
          return clamp(1.-sum*2.18/count,.36,1.);
        }
        void main(){
          vec3 p=eye(vTex);
          float z=-p.z/64.;
          gl_FragColor=vec4(contact(p),floor(z*255.)/255.,fract(z*255.),1.);
        }`
    });
    const mat=new G.ShaderMaterial({
      vertexShader,uniforms,depthTest:false,depthWrite:false,fragmentShader:shared+`
        uniform sampler2D ambient;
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
          float lensBlur=smoothstep(.56,1.31,abs(-p.z-focus)/focus)*.55;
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
          gl_FragColor=vec4(max(color,vec3(.0)),1.);
          #include <encodings_fragment>
        }`
    });
    const quad=new G.PlaneGeometry(2,2);
    final.add(new G.Mesh(quad,mat));shadeScene.add(new G.Mesh(quad,occlusion));
    return function draw(focus,quality){
      renderer.getDrawingBufferSize(size);
      if(!size.x||!size.y)return;
      const scale=low?.45:.61;
      shadow.setSize(Math.ceil(size.x*scale),Math.ceil(size.y*scale));
      uniforms.texel.value.set(1/shadow.width,1/shadow.height);
      buffer.setSize(size.x,size.y);
      const tan=Math.tan(cam.fov*Math.PI/360);
      lens.set(tan*cam.aspect,tan);
      uniforms.pixel.value.set(1/size.x,1/size.y);
      uniforms.intensity.value=sun.intensity;
      uniforms.detail.value=quality?low?7:14:6;
      uniforms.focus.value=focus;
      renderer.setRenderTarget(buffer);renderer.render(scene,cam);
      renderer.setRenderTarget(shadow);renderer.render(shadeScene,ortho);
      renderer.setRenderTarget(null);renderer.render(final,ortho);
    };
  };
})(globalThis.Trail,THREE);
