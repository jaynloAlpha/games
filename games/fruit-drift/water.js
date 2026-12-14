(function (root) {
 'use strict';
 var T = root.THREE;
 if (!T) return;
 var swells = [[.035,.54,.73,.71],[.018,1.6,-1.43,.46]];
 var swellDrift = 2.65;

 var center=root.FruitDriftVoyage.center;

 // Shared projection keeps the painted valley and distant water exactly registered.
 var valleyShader=[
  root.FruitDriftJourney.atmosphere,
  'uniform sampler2D panorama;',
  'vec3 plate(float id,vec2 uv){',
  ' float horizon=id>=4.0 ? .298 : .166;',
  ' uv.y+=horizon;',
  ' vec2 cell=vec2(mod(id,2.),2.-floor(id*.5));',
  ' return texture2D(panorama,(cell+clamp(uv,vec2(.009,.015),vec2(.991,.985)))/vec2(2.,3.)).rgb;',
  '}',
  'vec3 valley(vec3 dir){',
  ' float angle=atan(dir.x,-dir.z);',
  ' float az=1.34*angle;',
  ' vec2 uv=vec2(.5+az/sqrt(1.+3.84*az*az),.115+2.06*dir.y/max(.68,-dir.z));',
  ' uv.x+=.008*sin(moment.x*.14)*smoothstep(.15,.48,uv.y);',
  ' vec3 col=plate(reaches.x,uv);',
  ' if(reaches.z>0.) col=mix(col,plate(reaches.y,uv),reaches.z);',
  ' vec3 overhead=mix(vec3(.20,.45,.76),vec3(.57,.22,.18),climate.z);',
  ' overhead=mix(overhead,vec3(.014,.025,.11),climate.w);',
  ' return mix(col,overhead,smoothstep(.39,.78,uv.y));',
  '}'
 ].join('\n');

 function create(manager,shoreline,panorama,fine,vertexTextures) {
  var loader = new T.TextureLoader(manager);
  var bed = loader.load('art/riverbed.jpg');
  var stroke = loader.load('art/water-gouache.jpg');
  bed.wrapS = bed.wrapT = stroke.wrapS = stroke.wrapT = T.RepeatWrapping;
  bed.encoding = T.sRGBEncoding;
  var waves=root.FruitDriftWaves.create(fine);
  // Concentrate vertices where a blade can displace the surface. Same mesh
  // through the horizon, so there is no seam between local and distant waves.
  var geometry = new T.PlaneGeometry(52,118,fine ? 118 : 66,fine ? 140 : 91);
  geometry.rotateX(-Math.PI / 2);
  var pos=geometry.attributes.position;
  for (var i=0;i<pos.count;i++) {
   var u=pos.getX(i)/26, v=pos.getZ(i)/59;
   pos.setX(i,u*12+Math.sign(u)*14*Math.pow(Math.max(0,(Math.abs(u)-.6)/.4),2));
   pos.setZ(i,45+v*14-90*Math.pow(Math.max(0,(-v-.43)/.57),2));
  }
  var uniforms = {
   panorama:{value:panorama}, time:{value:0}, travel:{value:0}, channel:{value:0}, boatX:{value:0}, flowStrength:{value:1},
   submerged:{value:null},viewport:{value:new T.Vector2()},
   sunMask:{value:null},sunSpace:{value:new T.Matrix4()},sunAmount:{value:0},
   wheel:{value:new T.Vector3()},lamps:{value:new T.Vector2()},
   foothills:{value:[new T.Vector2(),new T.Vector2(),new T.Vector2()]},
   pace:{value:0}, canyon:{value:0}, reflection:{value:null}, reflectMix:{value:0},
   reflectMatrix:{value:new T.Matrix4()}, bed:{value:bed}, stroke:{value:stroke},
   shoreProfile:{value:shoreline.map}, shoreLayout:{value:shoreline.layout},
   ride:{value:new T.Vector4()},
   orchardRoute:{value:new T.Vector3()},
   rapids:{value:Array.from({length:3},function () { return new T.Vector3(); })},
   ripples:{value:waves.map}, rippleOrigin:{value:waves.origin},
   contacts:{value:Array.from({length:8}, function () { return new T.Vector4(0,0,1,1); })},
   contactPose:{value:Array.from({length:8}, function () { return new T.Vector3(1,0,0); })},
   shallows:{value:new T.Color(0x52b898)}, deep:{value:new T.Color(0x146c83)},
   light:{value:new T.Vector3(-.38,.43,-.82).normalize()}
  };
  root.FruitDriftJourney.bind(uniforms);
  var patch=[
   'uniform sampler2D ripples; uniform vec2 rippleOrigin;',
   'vec2 fieldUV(vec2 p){ return .5+(p+rippleOrigin)/vec2(16.,12.); }'
  ].join('\n');
  var vertex = [
   vertexTextures ? patch : '',
   'uniform float time,travel;',
   'varying vec3 surface;',
   'float descent(float d){return 1.38*(floor(d/612.)+smoothstep(229.,233.,mod(d,612.)));}',
   'float surfaceHeight(vec2 p){',
   '  float s=p.y-travel+time*'+swellDrift+';',
   '  return '+swells.map(function (wave) {
    return wave[0]+'*sin('+wave[1]+'*p.x+('+wave[2]+')*s+'+wave[3]+'*time)';
   }).join('+')+';',
   '}',
   'void main(){',
   '  vec4 p=modelMatrix*vec4(position,1.0);',
   '  p.y+=surfaceHeight(p.xz)+descent(travel)-descent(travel-p.z);',
   vertexTextures ? '  p.y+=(texture2D(ripples,fieldUV(p.xz)).a*255.-128.)*.001;' : '',
   '  surface=p.xyz;',
   '  gl_Position=projectionMatrix*viewMatrix*p;',
   '}'
  ].join('\n');
  var fragment = [
   patch,
   'uniform float time,travel,channel,boatX,flowStrength,pace,canyon,reflectMix;',
   'uniform vec3 shallows,deep,light;',
   'uniform vec4 contacts[8],shoreLayout;',
   'uniform vec3 orchardRoute,rapids[3];',
   'uniform vec3 contactPose[8];',
   'uniform sampler2D reflection,bed,stroke,shoreProfile;',
   'uniform vec4 ride; uniform vec2 viewport,foothills[3],lamps;uniform vec3 wheel; uniform sampler2D submerged;',
   '#include <packing>',
   'uniform sampler2D sunMask; uniform mat4 sunSpace; uniform float sunAmount;',
   'float projectedShade(vec3 p){',
   ' vec3 coord=(sunSpace*vec4(p,1.)).xyz;',
   ' vec2 border=min(coord.xy,1.-coord.xy);',
   ' float weight=smoothstep(.005,.09,min(border.x,border.y));',
   ' if(weight<=0. || coord.z<0. || coord.z>1.) return 0.;',
   ' float shade=0.;',
   ' for(int i=0;i<4;i++){',
   '  vec2 du=(vec2(mod(float(i),2.),floor(float(i)*.5))-.5)*.002;',
   '  float depth=unpackRGBAToDepth(texture2D(sunMask,coord.xy+du));',
   '  shade+=step(depth+.0016,coord.z);',
   ' }',
   ' return .25*weight*shade;',
   '}',
   valleyShader,
   'uniform mat4 reflectMatrix;',
   'varying vec3 surface;',
   'float riverCenter(float s){return sin(s*.052)*6.4+sin(s*.113)*1.42;}',
   'float edgeDistance(float reach,float side,float elevation){',
   '  float section=(.5-fract(-reach/shoreLayout.x))*shoreLayout.x;',
   '  float row=(section-shoreLayout.y)*shoreLayout.z;',
   '  vec2 edge=texture2D(shoreProfile,vec2((row+.5)/shoreLayout.w,.5)).rg;',
   '  return 6.0+mix(edge.x,edge.y,clamp(.5+elevation/.12,0.0,1.0))-abs(side);',
   '}',
   'vec4 contactWater(vec2 water,float reach,float fleck){',
   '  vec4 result=vec4(0.0);',
   '  float slope=.3328*cos(reach*.052)+.16046*cos(reach*.113);',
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
   '  if(lateral>0. && abs(water.y-wheel.z)<5.1){',
   '   float cove=1.-smoothstep(2.1,5.1,abs(water.y-wheel.z));',
   '   fromBank+=cove*(2.57+riverCenter(travel-wheel.z)-riverCenter(-reach));',
   '  }',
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
   '  vec4 field=texture2D(ripples,fieldUV(water));',
   '  vec2 slope=(field.rg*255.-128.)/256.;',
   '  bevel+=slope*.93;',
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
   '  vec2 border=min(uv,1.-uv);',
   '  float valid=smoothstep(.003,.09,min(border.x,border.y));',
   '  float mirrorFade=(1.0-smoothstep(27.0,62.0,-water.y))*(1.-.74*smoothstep(.28,.59,V.y));',
   '  reflected=mix(reflected,painted*vec3(.74,.87,.86),valid*reflectMix*mirrorFade);',
   '  vec3 col=mix(green,reflected,.091+fresnel*.50);',
   '  vec4 swimmers=texture2D(submerged,gl_FragCoord.xy/viewport+bevel*.072);',
   '  col=mix(col,swimmers.rgb*vec3(.65,.89,.84)+green*.32,swimmers.a*(1.-fresnel)*.69);',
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
   // Break the reflection into bands following the current and the local surface normal.
   '  float sight=(water.x-cameraPosition.x)/max(1.0,cameraPosition.z-water.y);',
   '  float track=abs(sight-bearing+bevel.x*.83+.012*pull);',
   '  float beam=(1.0-smoothstep(.012,.158,track))*smoothstep(1.0,25.0,-water.y);',
   '  float scatter=sin(centerFlow*5.7+pull*1.7+grain*9.0+ripple);',
   '  float sparkle=smoothstep(.60,.98,scatter*.59+.43*glints+.28*fleck);',
   '  col+=glintColor*beam*(.088+.75*sparkle)*(1.0-.52*shore);',
   '  float routeFoam=0.0;',
   '  float way=mod(-reach,612.);',
   '  if(way>223. && way<240.){',
   '   float whitewater=smoothstep(224.,229.,way)*(1.-smoothstep(233.,239.,way));',
   '   float jet=sin(6.6*lateral+1.7*ripple+pull*1.1);',
   '   routeFoam+=whitewater*(.21+.46*glints+.27*jet+.14*fleck);',
   '   col+=vec3(.02,.32,.40)*whitewater;',
   '  }',
   '  float orchard=smoothstep(25.,31.,way)*(1.-smoothstep(52.,58.,way));',
   '  float night=smoothstep(410.,416.,way)*(1.-smoothstep(480.,486.,way));',
   '  if(orchard+night>.0){',
   '   float lane=night>.0 ? 2.809*sin((way-417.)*.102) : 2.44;',
   '   float across=abs(lateral-lane+.12*pull);',
   '   float fast=(night+orchard)*(1.-smoothstep(.42,1.38,across));',
   '   float curl=sin(across*15.+pull*1.7+reach*1.65+time*9.);',
   '   float crest=smoothstep(.35,.94,curl*.66+glints*.67);',
   '   col+=fast*(.21+.37*crest)*mix(vec3(.07,.74,.64),vec3(.44,1.,.25),night);',
   '   routeFoam+=fast*crest*.68;',
   '  }',
   '  float whirl=way<100. ? 64. : 493.;',
   '  vec2 q=vec2(lateral,way-whirl);',
   '  if(abs(q.y)<3.6 && abs(q.x)<3.6){',
   '   float radius=length(q);',
   '   float swirl=sin(3.*atan(q.y,q.x+.0001)+radius*7.-time*5.6+pull*.6);',
   '   float whirlEdge=(1.-smoothstep(2.1,3.3,radius));',
   '   col*=1.-.48*whirlEdge*(1.-smoothstep(.1,1.6,radius));',
   '   routeFoam+=whirlEdge*smoothstep(.45,.98,swirl)*(.57+.32*glints);',
   '  }',
   '  if(way>121. && way<166.){',
   '   float shoal=smoothstep(125.,133.,way)*(1.-smoothstep(154.,162.,way));',
   '   routeFoam+=shoal*.72*(1.-smoothstep(.02,.39,abs(abs(lateral)-1.18*shoal+.16*pull)));',
   '  }',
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
   '  float lace=smoothstep(.20,.73,fleck+.20*ripple+.23*sin(16.0*lateral+centerFlow*4.2));',
   '  float crestSlope=length(slope);',
   '  float trail=field.b*(.48+.72*lace)+smoothstep(.068,.24,crestSlope)*(.24+.51*lace);',
   '  col*=1.-smoothstep(.01,.19,-slope.y)*.33;',
   '  col+=vec3(.21,.45,.48)*smoothstep(.015,.145,dot(slope,vec2(-.5,.86)))*(.35+.65*glints);',
   '  float shadow=(1.0-smoothstep(.30,1.20,abs(water.x-boatX)))*(1.0-smoothstep(.75,2.05,abs(water.y)));',
   '  col*=1.0-shadow*.41-contact.y*.32;',
   '  float stern=water.y+1.39;',
   '  float pressure=abs(abs(water.x-boatX)-.12-.57*sqrt(max(0.0,stern))-.045*ripple-.063*ribbon);',
   '  float bowWave=(1.0-smoothstep(.03,.18,pressure))*smoothstep(.0,.36,stern)',
   '    *(1.0-smoothstep(1.2,3.7,stern))*(.12+.27*glints+.52*lace);',
   '  col+=vec3(.018,.118,.087)*(pace*bowWave+trail);',
   '  float foam=wash*.92+flowingCreases+contact.x+pace*bowWave+trail+routeFoam;',
   '  for(int i=0;i<3;i++){',
   '   vec2 delta=water-foothills[i];',
   '   float dist=length(delta*vec2(1.,.57))+.19*ripple;',
   '   foam+=(1.-smoothstep(.12,1.33,dist))*(.64+.49*glints);',
   '   foam+=(1.-smoothstep(.41,2.,dist))*smoothstep(.82,.96,sin(dist*13.-time*6.))*.6;',
   '  }',
   // The mill turns with the -Z current. Foam paths start at the two
   // blade crossings and break into smaller flecks behind the wheel.
   '  if(wheel.y>-55.){',
   '   vec2 q=water-wheel.xy;',
   '   float crest=sin(18.24*moment.x+q.y*5.1+pull);',
   '   float paddle=1.-smoothstep(.0,.55,abs(abs(q.y)-.94)+.11*crest);',
   '   float tail=smoothstep(-5.2,-.86,q.y)*(1.-smoothstep(-1.,.4,q.y));',
   '   float lane=1.-smoothstep(.26,.69+.37*tail,abs(q.x+.16*pull));',
   '   foam+=lane*(paddle*(.7+.25*crest)+tail*(.12+.47*lace));',
   '  }',
   '  col=mix(col,mix(vec3(.62,.91,.88),vec3(.97,.85,.63),canyon),clamp(foam,0.0,.91));',
   '  float dapples=sin(2.7*water.x+sin(reach)+moment.x*.66)+cos(reach*3.2-water.x*.61+moment.x*.71);',
   '  col*=1.-(.26+climate.x*.53)*margin*(1.-smoothstep(-.85,.37,dapples));',
   '  if(sunAmount>.0) col*=mix(vec3(1.),vec3(.45,.66,.81),sunAmount*projectedShade(surface+vec3(bevel.x,0.,bevel.y)));',
   '  col=mix(col,col*vec3(1.31,.86,.81)+vec3(.093,.018,.005),climate.z);',
   '  col*=mix(vec3(1.),vec3(.20,.31,.72),climate.w);',
   '  col+=climate.w*beam*vec3(.053,.28,.43)*(.34+sparkle);',
   // Intersect the sightline with the virtual, mirrored light chain.
   // One closest lantern per fragment, even on the light rendering path.
   '  if(lamps.y>-55. && lamps.y<cameraPosition.z){',
   '   float range=cameraPosition.z-lamps.y;',
   '   float across=cameraPosition.x+sight*range-lamps.x+bevel.x*range*.22;',
   '   float idx=clamp(floor(across/1.78333+.5),-5.,5.);',
   '   float rise=7.94+1.3*idx*idx/36.+mod(idx,2.)*.22;',
   '   float depth=range*cameraPosition.y/(cameraPosition.y+rise);',
   '   float lobe=1.-smoothstep(.01,.75+range*.013,abs(across-idx*1.78333));',
   '   float streak=1.-smoothstep(.04,.47,abs((cameraPosition.z-water.y)/depth-1.+bevel.y*.84));',
   '   vec3 amber=mix(vec3(1.,.19,.028),vec3(1.,.61,.076),mod(idx,2.));',
   '   col+=amber*lobe*streak*(.12+.8*sparkle+.24*glints)*climate.w;',
   '  }',
   '  if(ride.x>0. && water.y>0.){',
   '   float back=water.y;',
   '   float side=abs(water.x-boatX+back*ride.y+.064*ripple);',
   '   float stripe=(side-.3-.24*back)/(.32+.095*back);',
   '   vec3 tint=.56+.46*cos(vec3(.0,2.1,4.2)+stripe*3.4+time*.67);',
   '   float wake=smoothstep(.54,1.51,back)*(1.-smoothstep(2.,6.4,back));',
   '   col+=ride.x*wake*(1.-smoothstep(.55,1.1,abs(stripe)))*tint*(.51+.54*glints);',
   '  }',
   '  float haze=smoothstep(34.0,76.0,-water.y);',
   '  if(haze>0.0) col=mix(col,valley(-V),haze);',
   '  gl_FragColor=vec4(max(vec3(.010,.019,.023),col),1.0);',
   '  #include <encodings_fragment>',
   '}'
  ].join('\n');
  var material = new T.ShaderMaterial({ uniforms:uniforms,vertexShader:vertex,fragmentShader:fragment });
  var mesh = new T.Mesh(geometry,material);
  mesh.position.z=-45;
  return {
   mesh:mesh,uniforms:uniforms,waves:waves,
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

 root.FruitDriftWater = {create:create,center:center,mirror:mirror,valleyShader:valleyShader};
}(window));
