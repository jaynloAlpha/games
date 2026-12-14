(function (root) {
 'use strict';

 function shade(material, pigment, contour, warmth, kind) {
  var journey=root.FruitDriftJourney;
  var mantle=kind==='canopy', plant=kind==='plant'||mantle, fruit=typeof kind==='number';
  var hero=kind==='hero', wet=hero || kind==='reef' || kind==='hazard' || kind==='rock';
  var textile=hero && /canvas|scarf|weave|tee/i.test(material.name);
  material.customProgramCacheKey=function () { return fruit ? 'skin' : kind || 'paint'; };
  material.onBeforeCompile = function (shader) {
   journey.bind(shader.uniforms);
   shader.uniforms.gloss={value:fruit ? kind : 0};
   if (hero) {
    shader.uniforms.fabric={value:textile ? 1 : 0};
    shader.uniforms.cotton={value:/^(Star tee|Tee |Marigold|Indigo canvas|Russet jacket canvas)/i.test(material.name) ? 1 : 0};
    shader.uniforms.complexion={value:/Peach skin|Rose/.test(material.name) ? 1 : 0};
    shader.uniforms.hairTint={value:/hair/.test(material.name) ? 1 : 0};
   }
   shader.vertexShader = 'varying vec3 site; uniform vec3 moment;\n'+shader.vertexShader.replace(
    '#include <project_vertex>',[
     'vec4 localSite=vec4(transformed,1.0);',
     '#ifdef USE_INSTANCING',
     'localSite=instanceMatrix*localSite;',
     '#endif',
     'site=(modelMatrix*localSite).xyz;',
     plant ? 'transformed.x+=.036*smoothstep(.32,3.8,position.y)*sin(moment.x*1.76+site.z-moment.y+position.x);' : '',
     mantle ? 'transformed.x+=.088*(1.-uv.y)*sin(moment.x*2.9+site.x*2.+site.z-moment.y);' : '',
     '#include <project_vertex>'
    ].join('\n'));
   shader.uniforms.pigment = {value:pigment};
   shader.uniforms.contour = {value:contour};
   shader.uniforms.warmth = {value:warmth};
   shader.fragmentShader = [
    journey.atmosphere,journey.foliage,
    hero ? 'uniform float fabric, complexion, hairTint, cotton;' : '',
    'uniform float pigment, contour, warmth, gloss; varying vec3 site;',
    shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
     '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <output_fragment>', [
     'vec3 brushLight = normalize(mat3(viewMatrix) * vec3(-.52,.81,-.29));',
     'vec3 base=diffuseColor.rgb;',
     mantle ? 'base=season(base);' : plant || kind==='ground' ? 'base=mix(base,season(base),smoothstep(.0,.026,base.g-base.r));' : '',
     kind==='rock' ? 'base=mix(base,vec3(.58,.75,.87),moment.z*smoothstep(.46,.85,normal.y)*smoothstep(.3,1.32,site.y));' : '',
     'float density=dot(base,vec3(.22,.69,.09));',
     'float paperPlane=dot(normal,brushLight)+(density-.22)*.12;',
     'float turn=smoothstep(-.31,.29,paperPlane);',
     'float lamp=smoothstep(.36,.89,paperPlane);',
     'vec3 indigo=base*vec3(.39,.49,.78)+vec3(.009,.012,.030);',
     'vec3 middle=base*vec3(.89,.92,1.04)+vec3(.005,.007,.014);',
     'vec3 sun=base*mix(vec3(1.32,1.47,1.61),vec3(1.75,1.28,.83),warmth);',
     'sun+=density*mix(vec3(.076,.098,.16),vec3(.34,.19,.079),warmth);',
     'vec3 study=mix(mix(indigo,middle,turn),sun,lamp);',
     'float tangent=abs(dot(normal,normalize(vViewPosition)));',
     'float line=1.0-smoothstep(.012,.095,tangent);',
     'vec3 ink=study*vec3(.21,.29,.46)+vec3(.008,.010,.017);',
     'study=mix(study,ink,line*contour*(.96-.37*lamp));',
     'float rim=pow(max(0.0,1.0-tangent),2.2)*smoothstep(-.18,.79,paperPlane);',
     'study+=rim*vec3(.62,.29,.088)*(.33+.67*warmth);',
     'study+=vec3(.005,.022,.026)*max(-paperPlane,0.0);',
     'outgoingLight = mix(outgoingLight,study,pigment);',
     'float canopy=sin(site.x*2.7+sin(site.z-moment.y)+moment.x*.66)+cos((site.z-moment.y)*3.2-site.x*.61+moment.x*.71);',
     'float shade=1.0-smoothstep(-.93,.14,canopy);',
     'float shadow=0.0;',
     '#ifdef USE_SHADOWMAP',
     'shadow=1.0-getShadowMask();',
     '#endif',
     'outgoingLight*=mix(vec3(1.),vec3(.40,.55,.74),max(shadow*.81,shade*(.17+.49*climate.x)));',
     fruit ? [
      'vec3 halfSun=normalize(normalize(vViewPosition)+normalize(mat3(viewMatrix)*vec3(-.52,.85,.43)));',
      'float sh=clamp(dot(normal,halfSun),0.,1.);',
      'float detail=1.-smoothstep(5.,15.,length(vViewPosition));',
      'vec2 pores=vUv*vec2(58.,42.);',
      'vec2 cell=floor(pores);',
      'float seed=fract(sin(dot(cell,vec2(31.6,7.37)))*937.3);',
      'float pore=1.-smoothstep(0.,.28,length(fract(pores)-.5));',
      'outgoingLight*=1.-detail*.22*seed*pore;',
      'vec2 dew=fract(vUv*vec2(10.,9.))-.5;',
      'float bead=1.-smoothstep(.09,.17,length(dew));',
      'float odds=fract(sin(dot(floor(vUv*vec2(10.,9.)),vec2(58.1,11.))) * 913.);',
      'outgoingLight+=detail*step(.88,odds)*gloss*bead*(vec3(.32,.45,.54)-dew.y*3.);',
      'outgoingLight+=gloss*(vec3(.95,.86,.67)*pow(sh,62.)+base*pow(sh,7.)*.54);',
      'outgoingLight+=base*(.25+.32*rim);'
     ].join('\n') : '',
     kind==='glow' ? 'outgoingLight+=vec3(.02,.78,1.12)*climate.w*smoothstep(.08,.32,base.b);' : '',
     wet ? [
      'float wetBand=.046+.028*sin(site.x*2.1+moment.x*2.7+site.z-moment.y);',
      'float damp=1.-smoothstep(wetBand,wetBand+.17,site.y);',
      'float shine=clamp(dot(normal,normalize(normalize(vViewPosition)+brushLight)),0.,1.);',
      'outgoingLight*=mix(vec3(1.),vec3(.51,.66,.77),damp);',
      'outgoingLight+=damp*(pow(shine,47.)*glintColor*.82+vec3(.02,.085,.126)*(.5+rim));'
     ].join('\n') : '',
     hero ? [
      'float fuzz=pow(1.-clamp(tangent,0.,1.),2.6)*smoothstep(-.38,.6,paperPlane);',
      'vec3 keyTint=mix(glintColor,vec3(.37,.78,1.),climate.w);',
      'outgoingLight+=keyTint*mix(.37*pow(shine,52.)+.11*rim, .53*fuzz+.052*lamp,fabric);',
      // Warm bounce under the hat brim and a broad highlight on the dark braids.
      'vec3 peach=base*vec3(1.14,.91,.80)*(.62+.38*turn+.18*lamp);',
      'outgoingLight=mix(outgoingLight,peach+vec3(.104,.026,.009)*fuzz,.78*complexion);',
      'outgoingLight+=hairTint*vec3(.14,.062,.019)*(.16+.54*lamp+fuzz);',
      // Warm bounce under the chin keeps the shirt print readable in river light.
      'vec3 clothLight=base*vec3(1.24,1.12,.91)*(.79+.22*turn+.09*lamp);',
      'outgoingLight=mix(outgoingLight,clothLight,.68*cotton);',
      'float caustics=sin(13.*site.x+5.*site.z+moment.x*3.8)*cos(5.*site.x-7.*site.z+moment.x*2.);',
      'outgoingLight+=vec3(.024,.139,.152)*smoothstep(.24,.95,caustics)*(1.-smoothstep(.02,.55,site.y));'
     ].join('\n') : '',
     'outgoingLight*=mix(vec3(1.),vec3(.19,.30,.68),climate.w*'+(fruit ? '.41' : kind==='hero' ? '.60' : '1.')+');',
     'outgoingLight*=mix(vec3(1.),vec3(1.19,.83,.68),climate.z);',
     'outgoingLight+=climate.w*rim*vec3(.015,.18,.31);',
     kind==='hazard' || kind==='reef' ?
      'outgoingLight+=climate.w*(base*vec3(.64,.56,.32)+vec3(.055,.14,.19)*smoothstep(.28,.82,normal.y));' : '',
     '#include <output_fragment>'
    ].join('\n'))
   ].join('\n');
  };
  return material;
 }

 root.FruitDriftIllustration = {shade:shade};
}(window));
