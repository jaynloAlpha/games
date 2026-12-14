(function (root) {
 'use strict';
 var T=root.THREE;
 if (!T) return;

 // Six 102 m reaches. The last 38 m dissolve into the next lighting setup.
 // Fog, key, shallows, deep water, glints, sunlight direction in the sky plate.
 var palettes=[
  [0xb8d7cd,0xffedb5,0x68d2ad,0x157f97,0xffeeb0,-.102],
  [0x82b5ae,0xffdb88,0x40aa86,0x08576a,0xffefab,-.184],
  [0xc0ddea,0xfff7e6,0x55d6c8,0x196590,0xbefaff,-.034],
  [0xd99b86,0xffaf6c,0x919d74,0x365b76,0xffb04a,0],
  [0x494c92,0x9ecaff,0x256783,0x111a4b,0x8ceaff,0],
  [0xc3dcf0,0xfff5de,0x49cacc,0x065f9e,0xd1faff,.088]
 ].map(function (row) {
  return row.map(function (value,i) { return i===5 ? value : new T.Color(value); });
 });
 var span=102;
 function reach(d) { return ((Math.floor(d/span)%6)+6)%6; }
 function smooth(t) { t=Math.min(1,Math.max(0,t)); return t*t*(3-2*t); }
 var route={value:new T.Vector3()}, climate={value:new T.Vector4()}, clock={value:new T.Vector3()};
 var glint={value:new T.Color()}, bearing={value:0};
 function update(run,view,water,fog,sun) {
  var d=run.distance+17, id=reach(d), next=(id+1)%6, t=smooth((d%span-64)/38);
  var a=palettes[id], b=palettes[next];
  function mix(color,i) { color.copy(a[i]).lerp(b[i],t); }
  function weight(i) { return id===i ? 1-t : next===i ? t : 0; }
  route.value.set(id,next,t);
  climate.value.set(weight(1),weight(2),weight(3),weight(4));
  clock.value.set(view.reduced ? 0 : view.waterTime || view.time,run.distance,weight(5));
  mix(fog.color,0);
  mix(sun.color,1);
  mix(water.shallows.value,2);
  mix(water.deep.value,3);
  mix(glint.value,4);
  bearing.value=a[5]+(b[5]-a[5])*t;
  return climate.value;
 }
 function bind(uniforms) {
  uniforms.reaches=route;
  uniforms.climate=climate;
  uniforms.moment=clock;
  uniforms.glintColor=glint;
  uniforms.bearing=bearing;
  return uniforms;
 }
 // The desktop pass samples the resolved, antialiased colour buffer. Work in
 // display space here, after the renderer has done its single sRGB conversion.
 function lens(renderer) {
  var screen=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  var size=new T.Vector2(), zero=new T.Vector2(), texture;
  var uniforms=bind({frame:{value:null},px:{value:new T.Vector2()},axis:{value:new T.Vector2()}});
  var material=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms:uniforms,
   vertexShader:'varying vec2 screenUV; void main(){ screenUV=uv; gl_Position=vec4(position.xy,0.,1.); }',
   fragmentShader:[
    root.FruitDriftJourney.atmosphere,
    'varying vec2 screenUV; uniform vec2 px,axis; uniform sampler2D frame;',
    'vec3 shine(vec2 p){vec3 c=texture2D(frame,p).rgb;return max(c-.74,vec3(0.));}',
    'void main(){',
    ' vec2 uv=screenUV; vec3 image=texture2D(frame,uv).rgb;',
    ' vec2 span=px*1.25;',
    ' vec3 distant=texture2D(frame,uv+span).rgb+texture2D(frame,uv-span).rgb;',
    ' span.y=-span.y;',
    ' distant+=texture2D(frame,uv+span).rgb+texture2D(frame,uv-span).rgb;',
    ' image=mix(image,distant*.25,.27*smoothstep(.53,.86,uv.y));',
    ' vec3 glow=vec3(0.);',
    ' for(int j=0;j<8;j++){float f=float(j);',
    '  glow+=shine(uv+px*(3.+f*1.19)*vec2(cos(f*2.4),sin(f*2.4)));',
    ' }',
    ' image+=glow*.059;',
    ' float ray=(uv.x-axis.x)/max(.21,1.39-uv.y);',
    ' float pulse=.5+.5*sin(ray*29.+moment.x*.21+sin(ray*81.));',
    ' float haze=(.034+climate.x*.22)*smoothstep(.32,1.,uv.y)*exp(-abs(ray)*2.7);',
    ' image+=vec3(1.,.87,.52)*pulse*haze*(1.-climate.w);',
    ' vec2 edge=uv-.5; image*=1.-.27*dot(edge,edge);',
    ' gl_FragColor=vec4((image-.44)*1.055+.44,1.);',
    '}'
   ].join('\n')
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  var light=new T.Vector3();
  return function (eye) {
   renderer.getDrawingBufferSize(size);
   if (!texture || size.x!==texture.image.width || size.y!==texture.image.height) {
    if (texture) texture.dispose();
    texture=new T.FramebufferTexture(size.x,size.y,T.RGBAFormat);
    texture.minFilter=texture.magFilter=T.LinearFilter;
    uniforms.frame.value=texture;
    uniforms.px.value.set(1/size.x,1/size.y);
   }
   light.set(bearing.value,.103,-1).add(eye.position).project(eye);
   uniforms.axis.value.set(.5+.5*light.x,.5+.5*light.y);
   renderer.copyFramebufferToTexture(zero,texture);
   renderer.render(screen,camera);
  };
 }
 root.FruitDriftJourney={reach:reach,update:update,bind:bind,span:span,lens:lens,
  atmosphere:'uniform vec4 climate; uniform vec3 moment, reaches, glintColor; uniform float bearing;',
  foliage:[
   'vec3 season(vec3 green){',
   ' float l=dot(green,vec3(.28,.6,.12));',
   ' vec3 maple=mix(vec3(.40,.028,.013),vec3(1.38,.46,.028),smoothstep(.04,.4,l));',
   ' return mix(green*(1.0+vec3(-.3,.03,.4)*climate.x),maple*(l*2.6+.06),climate.z);',
   '}'
  ].join('\n')};
}(window));
