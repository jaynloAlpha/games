(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;
 var swells = [[.035,.54,.73,.71],[.018,1.6,-1.43,.46]];
 var swellDrift = 2.65;

 function center(distance) {
  return Math.sin(distance * .035) * 3.45 + Math.sin(distance * .096) * .42;
 }

 function create(manager,shoreline) {
  var loader = new T.TextureLoader(manager);
  var bed = loader.load('art/riverbed.jpg');
  var stroke = loader.load('art/water-gouache.jpg');
  bed.wrapS = bed.wrapT = stroke.wrapS = stroke.wrapT = T.RepeatWrapping;
  bed.encoding = T.sRGBEncoding;
  var geometry = new T.PlaneGeometry(52, 118, 38, 78);
  geometry.rotateX(-Math.PI / 2);
  var uniforms = {
   time:{value:0}, travel:{value:0}, channel:{value:0}, boatX:{value:0}, flowStrength:{value:1},
   pace:{value:0}, canyon:{value:0}, reflection:{value:null}, reflectMix:{value:0},
   reflectMatrix:{value:new T.Matrix4()}, bed:{value:bed}, stroke:{value:stroke},
   shoreProfile:{value:shoreline.map}, shoreLayout:{value:shoreline.layout},
   orchardRoute:{value:new T.Vector3()},
   rapids:{value:Array.from({length:3},function () { return new T.Vector3(); })},
   wake:{value:Array.from({length:6}, function () { return new T.Vector3(0, -20, 0); })},
   contacts:{value:Array.from({length:8}, function () { return new T.Vector4(0,0,1,1); })},
   contactPose:{value:Array.from({length:8}, function () { return new T.Vector3(1,0,0); })},
   shallows:{value:new T.Color(0x559d8c)}, deep:{value:new T.Color(0x194f6c)},
   light:{value:new T.Vector3(-.38,.43,-.82).normalize()}
  };
  var vertex = [
   'uniform float time,travel;',
   'varying vec3 surface;',
   'float surfaceHeight(vec2 p){',
   '  float s=p.y-travel+time*'+swellDrift+';',
   '  return '+swells.map(function (wave) {
    return wave[0]+'*sin('+wave[1]+'*p.x+('+wave[2]+')*s+'+wave[3]+'*time)';
   }).join('+')+';',
   '}',
   'void main(){',
   '  vec4 p=modelMatrix*vec4(position,1.0);',
   '  p.y+=surfaceHeight(p.xz);',
   '  surface=p.xyz;',
   '  gl_Position=projectionMatrix*viewMatrix*p;',
   '}'
  ].join('\n');
  var fragment = [
   'uniform float time,travel,channel,boatX,flowStrength,pace,canyon,reflectMix;',
   'uniform vec3 shallows,deep,light,wake[6];',
   'uniform vec4 contacts[8],shoreLayout;',
   'uniform vec3 orchardRoute,rapids[3];',
   'uniform vec3 contactPose[8];',
   'uniform sampler2D reflection,bed,stroke,shoreProfile;',
   'uniform mat4 reflectMatrix;',
   'varying vec3 surface;',
   'float riverCenter(float s){return sin(s*.035)*3.45+sin(s*.096)*.42;}',
   'float edgeDistance(float reach,float side,float elevation){',
   '  float section=(.5-fract(-reach/shoreLayout.x))*shoreLayout.x;',
   '  float row=(section-shoreLayout.y)*shoreLayout.z;',
   '  vec2 edge=texture2D(shoreProfile,vec2((row+.5)/shoreLayout.w,.5)).rg;',
   '  return 6.0+mix(edge.x,edge.y,clamp(.5+elevation/.12,0.0,1.0))-abs(side);',
   '}',
   'vec4 contactWater(vec2 water,float reach,float fleck){',
   '  vec4 result=vec4(0.0);',
   '  float slope=.12075*cos(reach*.035)+.04032*cos(reach*.096);',
   '  for(int i=0;i<8;i++){',
   '   vec4 shape=contacts[i]; vec3 pose=contactPose[i];',
   '   vec2 q=water-shape.xy;',
   '   if(pose.z<.5 || abs(q.x)>2.85 || q.y>1.95 || q.y<-4.75) continue;',
   '   vec2 local=vec2(dot(q,pose.xy*vec2(1.0,-1.0)),dot(q,pose.yx));',
   '   float distanceToHull=(length(local/shape.zw)-1.0)*min(shape.z,shape.w);',
   '   if(pose.z>1.5 && pose.z<2.5){',
   '    distanceToHull=length(vec2(max(abs(local.x)-shape.z+shape.w,0.0),local.y))-shape.w;',
   '   } else if(pose.z>2.5 && pose.z<3.5){',
   '    vec2 box=abs(local)-shape.zw;',
   '    distanceToHull=length(max(box,0.0))+min(max(box.x,box.y),0.0);',
   '   }',
   '   float down=-q.y;',
   '   float crossRiver=q.x-down*slope;',
   '   float beating=.75+.25*sin(time*3.5+q.x*5.0-q.y*2.7+shape.x);',
   '   float facing=smoothstep(-.34,.43,q.y);',
   '   float edge=1.0-smoothstep(.018,.108,abs(distanceToHull-.059));',
   '   float fragments=smoothstep(.28,.63,fleck+.16*sin(q.x*15.9+q.y*12.4+time*1.7));',
   '   float advance=fract(time*.82+shape.x*.094);',
   '   float spreading=(1.0-smoothstep(.021,.11,abs(distanceToHull-(.14+.31*advance))))*sin(advance*3.14159);',
   '   result.x+=(edge*.70+spreading*.39)*beating*(.19+.81*facing)*(.40+.60*fragments);',
   '   float width=shape.z*.85+min(down,3.8)*.12;',
   '   float tail=smoothstep(.09,.50,down)*(1.0-smoothstep(1.4,4.25,down));',
   '   float curl=sin(down*3.22-time*4.05+2.0*sign(crossRiver)+shape.x*.17);',
   '   float branch=abs(abs(crossRiver)-width-.155*curl*tail);',
   '   float bubbles=smoothstep(-.42,.88,cos(down*5.3-time*5.1+crossRiver*6.5));',
   '   result.x+=tail*(1.0-smoothstep(.025,.155,branch))*(.29+.71*bubbles)*(.45+.28*fragments);',
   '   result.y=max(result.y,1.0-smoothstep(.015,.32,distanceToHull));',
   '   float pressure=(1.0-smoothstep(.05,.91,abs(distanceToHull)))*facing;',
   '   result.z+=sign(crossRiver)*(.076*pressure+.054*curl*tail*(1.0-smoothstep(.09,.62,branch)));',
   '   result.w+=pressure*.10*sin(distanceToHull*7.4-time*3.9);',
   '  }',
   '  return result;',
   '}',
   'void main(){',
   '  vec2 water=surface.xz;',
   '  float reach=water.y-travel;',
   '  float lateral=water.x-riverCenter(-reach)+channel;',
   '  float bank = abs(lateral);',
   '  float fromBank=edgeDistance(reach,lateral,surface.y);',
   '  float shore=1.0-smoothstep(.035,2.48,fromBank);',
   '  float centerFlow=reach+time*3.88;',
   '  float bankFlow=reach+time*1.19;',
   '  float margin=smoothstep(3.28,6.43,bank);',
   '  float swell=reach+time*'+swellDrift+';',
   '  float bendLine=sin(reach*.43+lateral*.38)*.047;',
   '  float fastPaint=texture2D(stroke,vec2(lateral*.166+bendLine,centerFlow*.071)).g;',
   '  float bankPaint=texture2D(stroke,vec2(lateral*.203+bendLine+.41,bankFlow*.093)).g;',
   '  float fastFleck=texture2D(stroke,vec2(-lateral*.34-.16,centerFlow*.157)).g;',
   '  float grain=mix(fastPaint,bankPaint,margin);',
   '  float fleck=mix(fastFleck,bankPaint,margin);',
   '  vec4 contact=contactWater(water,reach,fleck);',
   '  float pull=sin(.88*lateral+reach*.48)+.48*sin(1.63*lateral-reach*.28);',
   '  float first=.73*swell+.54*water.x+time*.71;',
   '  float second=1.6*water.x-1.43*swell+time*.46;',
   '  float ribbon=mix(sin(centerFlow*1.81+.67*lateral+1.42*pull+fastPaint*2.1),',
   '    sin(bankFlow*2.02+.92*lateral+1.27*pull+bankPaint*2.6),margin);',
   '  float ripple=mix(sin(centerFlow*3.58-.89*lateral+1.62*pull+fastFleck*2.9),',
   '    sin(bankFlow*3.83-.58*lateral+1.03*pull+bankPaint*2.7),margin);',
   '  vec2 bevel=vec2(.018*cos(first)+.019*cos(second)+.016*ribbon,',
   '    .021*cos(first)-.019*cos(second)+.036*ribbon+.017*ripple)+contact.zw*flowStrength;',
   '  vec3 N=normalize(vec3(-bevel.x,1.0,-bevel.y));',
   '  vec3 V=normalize(cameraPosition-surface);',
   '  float facing=clamp(dot(N,V),0.0,1.0);',
   '  float fresnel=pow(1.0-facing,2.4);',
   '  vec3 pebbles=texture2D(bed,vec2(lateral,reach)*.28+bevel*.13).rgb;',
   '  vec3 green=mix(deep*vec3(.77,.91,1.14),shallows,shore*.85);',
   '  green=mix(green,pebbles*vec3(.46,.63,.50)+green*.48,shore*(1.0-fresnel)*.83);',
   '  vec3 sky=mix(vec3(.26,.41,.41),vec3(.65,.37,.26),canyon);',
   '  vec3 bankTint=mix(vec3(.050,.108,.077),vec3(.23,.100,.067),canyon);',
   '  vec3 reflected=mix(sky,bankTint,shore*.83);',
   '  vec4 projected=reflectMatrix*vec4(surface,1.0);',
   '  vec2 uv=projected.xy/max(.01,projected.w);',
   '  vec2 warped=uv+bevel*vec2(.10,.14)*(1.0-.38*shore);',
   '  vec3 painted=texture2D(reflection,clamp(warped,.001,.999)).rgb;',
   '  float valid=step(.002,uv.x)*step(uv.x,.998)*step(.002,uv.y)*step(uv.y,.998);',
   '  float mirrorFade=1.0-smoothstep(27.0,62.0,-water.y);',
   '  reflected=mix(reflected,painted*vec3(.74,.87,.86),valid*reflectMix*mirrorFade);',
   '  vec3 col=mix(green,reflected,.12+fresnel*.54);',
   '  col+=vec3(.014,.038,.038)*(grain-.39)+vec3(.015,.032,.037)*ribbon*(.48+.52*fleck);',
   '  col*=1.0-.20*smoothstep(.36,.78,-ribbon)*(.47+.53*fleck);',
   '  float lightPatch=exp(-abs(lateral+1.1+.031*water.y)*.42);',
   '  float sun=max(0.0,dot(N,normalize(light+V)));',
   '  float glass=pow(sun,76.0)*.43+pow(sun,22.0)*.09;',
   '  float glints=smoothstep(.32,.66,fleck+.21*ribbon+.12*ripple);',
   '  float paintedCrest=smoothstep(.82,.98,ripple)*smoothstep(.33,.62,grain+.14*pull);',
   '  float gildedCrest=smoothstep(.93,.993,ripple)*smoothstep(.49,.71,fleck+.13*ribbon)*lightPatch;',
   '  col+=glass*(.32+.68*glints)*lightPatch*mix(vec3(1.0,.86,.57),vec3(1.0,.67,.39),canyon);',
   '  col+=paintedCrest*mix(vec3(.056,.131,.134),vec3(.17,.114,.069),canyon)*(.57+.43*lightPatch);',
   '  col+=gildedCrest*vec3(.36,.24,.102);',
   '  float routeFoam=0.0;',
   '  if(orchardRoute.z>.5){',
   '   float riverAt=-reach;',
   '   float fork=smoothstep(orchardRoute.x-19.0,orchardRoute.x+12.0,riverAt)',
   '     *(1.0-smoothstep(orchardRoute.y-19.0,orchardRoute.y+9.0,riverAt));',
   '   if(fork>.01){',
   '    float offset=.21*sin(reach*.12)+.11*pull;',
   '    float slowLane=1.0-smoothstep(.25,1.82,abs(lateral+2.85+offset));',
   '    float swiftLane=1.0-smoothstep(.21,1.83,abs(lateral-2.98-offset));',
   '    float pearl=texture2D(stroke,vec2(lateral*.28-.16,(reach+time*5.3)*.105)).g;',
   '    float line=sin(lateral*14.9+pull*.38);',
   '    float silver=smoothstep(.71,1.0,line)*smoothstep(.40,.67,pearl);',
   '    col+=fork*(slowLane*vec3(.019,.060,.036)+swiftLane*vec3(.028,.057,.068));',
   '    routeFoam=fork*(swiftLane*silver*.35+slowLane*.06*bankPaint);',
   '   }',
   '  }',
   '  for(int i=0;i<3;i++){',
   '   vec3 rapid=rapids[i];',
   '   float approach=rapid.y+reach;',
   '   if(rapid.z<.5 || approach<-1.0 || approach>29.0) continue;',
   '   float across=lateral-rapid.x;',
   '   float strip=(1.0-smoothstep(.37,1.34,abs(across)))',
   '    *smoothstep(-.25,2.5,approach)*(1.0-smoothstep(20.0,27.0,approach));',
   '   float racing=sin(lateral*16.8+.62*pull);',
   '   float flowPaint=texture2D(stroke,vec2(lateral*.28-.16,(reach+time*6.4)*.113)).g;',
   '   float spume=smoothstep(.58,.96,racing)*smoothstep(.29,.64,flowPaint);',
   '   routeFoam+=strip*(.13+.43*spume);',
   '   col+=strip*vec3(.021,.058,.064);',
   '  }',
   '  float caustic=sin(reach*3.2+lateral*5.8+1.7*pull)*sin(reach*5.9-lateral*2.1+.75*ribbon);',
   '  col+=vec3(.08,.15,.12)*smoothstep(.64,.96,caustic)*shore*(1.0-fresnel);',
   '  float seam=.064+.067*sin(bankFlow*2.2+pull*.62)+.044*bankPaint;',
   '  float wash=(1.0-smoothstep(.029,.143,abs(fromBank-seam)))*smoothstep(.26,.59,bankPaint+ripple*.17);',
   '  float peel=.27+.095*sin(bankFlow*2.71+pull*.93)+.082*bankPaint;',
   '  wash+=(1.0-smoothstep(.019,.117,abs(fromBank-peel)))*smoothstep(.34,.65,bankPaint+.10*ribbon)*.62;',
   '  float brokenShore=.52+.48*smoothstep(.05,.84,sin(reach*4.8+bankFlow*1.1)*.35+bankPaint);',
   '  wash*=smoothstep(-.045,.035,fromBank)*brokenShore;',
   '  float ribbonLane=cos(lateral*6.3+pull*.93+grain*.86);',
   '  float crest=smoothstep(.83,.984,ribbonLane)*smoothstep(.43,.65,fleck+.095*ripple);',
   '  float depthFade=1.0-smoothstep(30.0,72.0,-water.y);',
   '  float flowingCreases=crest*depthFade*flowStrength*(.13+.14*shore);',
   '  float trail=0.0;',
   '  for(int i=0;i<6;i++){',
   '   vec3 w=wake[i]; float apart=abs(water.y-w.y);',
   '   float crest=abs(abs(water.x-w.x)-(.47+float(i)*.13+.053*ribbon));',
   '   trail+=w.z*(1.0-smoothstep(.017,.23+float(i)*.022,crest))*(1.0-smoothstep(.14,1.19,apart));',
   '  }',
   '  float shadow=(1.0-smoothstep(.30,1.20,abs(water.x-boatX)))*(1.0-smoothstep(.75,2.05,abs(water.y)));',
   '  col*=1.0-shadow*.41-contact.y*.32;',
   '  float foam=wash*.72+flowingCreases+contact.x*.86+trail*pace*(.41+.48*glints)+routeFoam;',
   '  col=mix(col,mix(vec3(.62,.91,.88),vec3(.97,.85,.63),canyon),clamp(foam,0.0,.91));',
   '  float haze=smoothstep(45.0,100.0,-water.y);',
   '  vec3 air=mix(vec3(.32,.39,.49),vec3(.58,.34,.31),canyon);',
   '  gl_FragColor=vec4(mix(max(vec3(.010,.019,.023),col),air,haze*.91),1.0);',
   '  #include <encodings_fragment>',
   '}'
  ].join('\n');
  var material = new T.ShaderMaterial({ uniforms:uniforms,vertexShader:vertex,fragmentShader:fragment });
  var mesh = new T.Mesh(geometry,material);
  mesh.position.z=-45;
  return {
   mesh:mesh,uniforms:uniforms,
   heightAt:function (x,z) {
    var s=z-uniforms.travel.value+uniforms.time.value*swellDrift;
    return swells.reduce(function (height,wave) {
     return height+wave[0]*Math.sin(wave[1]*x+wave[2]*s+wave[3]*uniforms.time.value);
    },0);
   }
  };
 }

 function mirror(renderer, water) {
  var target = new T.WebGLRenderTarget(2,2,{ minFilter:T.LinearFilter,magFilter:T.LinearFilter });
  var camera = new T.PerspectiveCamera();
  var reflectedAim = new T.Vector3();
  var bias = new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  var clip = [new T.Plane(new T.Vector3(0,1,0),.035)];
  var previous = renderer.clippingPlanes;
  var last = -1;
  var coarse = root.matchMedia('(pointer: coarse)').matches;
  var step = coarse ? 4 : 3;
  water.uniforms.reflection.value = target.texture;

  function render(scene, eye, aim, frame) {
   last = frame;
   camera.copy(eye,false);
   camera.layers.set(0);
   camera.position.y = -eye.position.y;
   reflectedAim.copy(aim);
   reflectedAim.y = -aim.y;
   camera.up.set(0,-1,0);
   camera.lookAt(reflectedAim);
   camera.updateMatrixWorld(true);
   water.uniforms.reflectMatrix.value.copy(bias).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
   water.mesh.visible = false;
   renderer.clippingPlanes = clip;
   renderer.setRenderTarget(target);
   renderer.render(scene,camera);
   renderer.setRenderTarget(null);
   renderer.clippingPlanes = previous;
   water.mesh.visible = true;
   water.uniforms.reflectMix.value = .70;
  }

  return {
   render:render,
   due:function (frame) { return last<0 || frame-last>=step; },
   resize:function (width,height,slower) {
    step = (coarse ? 4 : 3) + (slower ? 2 : 0);
    var limit = coarse ? (slower ? 192 : 235) : (slower ? 345 : 435);
    var scale = Math.min(.49,limit/width);
    target.setSize(Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale)));
    last=-1;
   }
  };
 }

 root.FruitDriftWater = {create:create,center:center,mirror:mirror};
}(window));
