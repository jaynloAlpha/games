(function (root) {
 'use strict';

 function shade(material, pigment, contour, warmth) {
  material.onBeforeCompile = function (shader) {
   shader.uniforms.pigment = {value:pigment};
   shader.uniforms.contour = {value:contour};
   shader.uniforms.warmth = {value:warmth};
   shader.fragmentShader = [
    'uniform float pigment, contour, warmth;',
    shader.fragmentShader.replace('#include <output_fragment>', [
     'vec3 brushLight = normalize(mat3(viewMatrix) * vec3(-.58,.77,.26));',
     'vec3 base=diffuseColor.rgb;',
     'float density=dot(base,vec3(.22,.69,.09));',
     'float paperPlane=dot(normal,brushLight)+(density-.22)*.12;',
     'float turn=smoothstep(-.012,.225,paperPlane);',
     'float lamp=smoothstep(.52,.81,paperPlane);',
     'vec3 indigo=base*vec3(.54,.60,.95)+vec3(.008,.011,.026);',
     'vec3 middle=base*vec3(.94,.98,1.12)+vec3(.005,.007,.014);',
     'vec3 sun=base*mix(vec3(1.32,1.47,1.61),vec3(1.67,1.38,.96),warmth);',
     'sun+=density*mix(vec3(.076,.098,.16),vec3(.34,.19,.079),warmth);',
     'vec3 study=mix(mix(indigo,middle,turn),sun,lamp);',
     'float tangent=abs(dot(normal,normalize(vViewPosition)));',
     'float line=1.0-smoothstep(.034,.148,tangent);',
     'vec3 ink=study*vec3(.21,.29,.46)+vec3(.008,.010,.017);',
     'study=mix(study,ink,line*contour*(.96-.37*lamp));',
     'outgoingLight = mix(outgoingLight,study,pigment);',
     '#include <output_fragment>'
    ].join('\n'))
   ].join('\n');
  };
  return material;
 }

 root.FruitDriftIllustration = {shade:shade};
}(window));
