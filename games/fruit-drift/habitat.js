(function (root) {
 'use strict';
 var T=root.THREE, route=root.FruitDriftJourney;
 if (!T || !route) return;
 var tau=Math.PI*2, descent=root.FruitDriftVoyage.descent;
 var bend=root.FruitDriftWater.center;
 function repeat(value,span) { return value-span*Math.floor(value/span); }
 function fract(value) { return value-Math.floor(value); }

 // A separate submerged pass lets the current refract the stream bed and swimmers
 // without making the surface transparent or redrawing any above-water objects.
 function pool(kit,renderer,water,high) {
  var size=new T.Vector2();
  var bed=new T.Scene();
  var target=new T.WebGLRenderTarget(4,4);
  var shift=new T.Object3D();
  var fish=kit.object('Minnow'), scale=high ? .44 : .28;
  var scales=new T.MeshBasicMaterial({map:fish.material.map,vertexColors:true});
  scales.onBeforeCompile=function (shader) {
   route.bind(shader.uniforms);
   shader.vertexShader='uniform vec3 moment;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\ntransformed.x+=.064*smoothstep(-.13,.37,position.z)*sin(moment.x*10.-position.z*8.+instanceMatrix[3].x);');
  };
  var school=new T.InstancedMesh(fish.geometry,scales,high ? 12 : 6);
  school.frustumCulled=false;
  var pebbles=kit.object('StreamBed');
  var floor=new T.InstancedMesh(pebbles.userData.distant,
   new T.MeshBasicMaterial({map:pebbles.material.map,vertexColors:true}),high ? 24 : 12);
  floor.frustumCulled=false;
  bed.add(school,floor);
  water.uniforms.submerged.value=target.texture;
  var clear=new T.Color();
  return function (camera,d,t,frame) {
   renderer.getDrawingBufferSize(size);
   water.uniforms.viewport.value.copy(size);
   var w=Math.round(size.x*scale), h=Math.round(size.y*scale);
   if (!high && frame%2 && target.width===w && target.height===h) return;
   target.setSize(w,h);
   var channel=bend(d);
   for (var j=0;j<floor.count;j++) {
    var side=(j%2===0 ? 1 : -1);
    var z=5-repeat(5-d+j*1.771,21);
    var x=side*(5.4+.72*Math.sin(j*1.8))+bend(d-z)-channel;
    shift.position.set(x,-.44+descent(d)-descent(d-z),z);
    shift.scale.setScalar(.82+.4*fract(j*.38));
    shift.rotation.set(0,j*1.8,0);
    shift.updateMatrix();
    floor.setMatrixAt(j,shift.matrix);
   }
   for (var i=0;i<school.count;i++) {
    var shoal=Math.floor(i/3), lane=shoal%2 ? -1 : 1;
    var phase=t*.97+shoal*3.1+i*.27;
    var depth=repeat(11+shoal*7.2+i%3*.96+t*1.18-d,36)-6;
    var offset=lane*(4.49+.46*(i%3)+.64*Math.cos(phase));
    shift.position.set(offset+bend(d+depth)-channel,descent(d)-descent(d+depth)-.31+.05*Math.sin(phase*2),-depth);
    shift.rotation.y=lane*.46*Math.sin(phase);
    shift.scale.setScalar(.68+.29*fract(i*.31));
    shift.updateMatrix();
    school.setMatrixAt(i,shift.matrix);
   }
   floor.instanceMatrix.needsUpdate=school.instanceMatrix.needsUpdate=true;
   var alpha=renderer.getClearAlpha();
   renderer.getClearColor(clear);
   renderer.setClearColor(0,0);
   renderer.setRenderTarget(target);
   renderer.render(bed,camera);
   renderer.setRenderTarget(null);
   renderer.setClearColor(clear,alpha);
  };
 }

 function flights(scene,kit,high) {
  var bird=kit.object('RiverTern');
  var feathers=new T.MeshBasicMaterial({map:bird.material.map,vertexColors:true,fog:true});
  feathers.onBeforeCompile=function (shader) {
   route.bind(shader.uniforms);
   shader.vertexShader='uniform vec3 moment;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'float span=max(0.,abs(position.x)-.08);',
    'float beat=moment.x*15.+instanceMatrix[3].x*.63;',
    'float wing=.14+.79*sin(beat-span*.89)*smoothstep(-.52,.27,sin(moment.x*1.72));',
    'transformed.x=position.x+sign(position.x)*span*(cos(wing)-1.);',
    'transformed.y+=span*sin(wing);'
   ].join('\n'));
  };
  var flock=new T.InstancedMesh(bird.geometry,feathers,3);
  flock.frustumCulled=false;
  scene.add(flock);
  // The two halves of a wing share a hinge along the insect's thorax.
  function sprites(butterfly,n) {
   var g=new T.PlaneGeometry(1,1,butterfly ? 2 : 1,1);
   var mat=new T.MeshBasicMaterial({map:kit.foliage,alphaTest:.44,side:T.DoubleSide});
   var uv=g.attributes.uv;
   for (var i=0;i<uv.count;i++) {
    var u=uv.getX(i),v=uv.getY(i);
    // This atlas is embedded in glTF, so V starts at its top edge.
    uv.setXY(i,butterfly ? .515+.477*u : .013+.469*u,1-(butterfly ? .104+.348*v : .048+.485*v));
   }
   if (butterfly) mat.onBeforeCompile=function (shader) {
    route.bind(shader.uniforms);
    shader.vertexShader='uniform vec3 moment;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
     '#include <begin_vertex>',
     'float beat=moment.x*21.+instanceMatrix[3].x;',
     'float fold=.16+.97*sin(beat)*smoothstep(-.97,-.22,cos(beat*.098));',
     'transformed.z=abs(position.x)*sin(fold); transformed.x*=cos(fold);'
    ].join('\n'));
   };
   var mesh=new T.InstancedMesh(g,mat,n);
   mesh.layers.set(1);
   mesh.frustumCulled=false;
   scene.add(mesh);
   return mesh;
  }
  var butterflies=sprites(true,high ? 21 : 12),leaves=sprites(false,high ? 37 : 19);
  var temp=new T.Object3D();
  return function (d,t,climate,visit) {
   var flocking=visit && visit.kind==='butterflies' ? Math.sin(Math.PI*visit.p) : 0;
   butterflies.count=flocking ? (high ? 21 : 12) : (high ? 8 : 4);
   var channel=bend(d);
   var flight=repeat(d*.39+22,42);
   var open=Math.max(0,1-climate.x-climate.w-climate.z);
   flock.visible=open>.01 && flight<35;
   for (var k=0;k<3 && flock.visible;k++) {
    var turn=.17*flight+.53;
    temp.position.set(3.5*Math.cos(turn)+k*1.12-1.2,3.78+.34*k+.23*Math.sin(turn*2+k),flight-39-k*1.9);
    temp.rotation.set(.071,.68*Math.sin(turn),-.28*Math.cos(turn),'YXZ');
    temp.scale.setScalar(.65*open*Math.min(1,flight*.21,(35-flight)*.15));
    temp.updateMatrix();
    flock.setMatrixAt(k,temp.matrix);
   }
   flock.instanceMatrix.needsUpdate=flock.visible;
   for (var i=0;i<butterflies.count;i++) {
    var a=i*7.54+t*1.49;
    var z=repeat(d-7.3*i+1.41*Math.sin(a*.7)+2,31)-27;
    var side=i%2 ? 1 : -1;
    var x=side*(5.67+1.23*Math.cos(a))+bend(d-z)-channel;
    if (flocking) {
     z=-4-1.43*(i%6)+Math.sin(a);
     x=side*(6.4-5.7*flocking+Math.cos(a)*1.3)+bend(d-z)-channel;
    }
    temp.position.set(x,1.54+.51*Math.cos(a*1.6)+.22*Math.sin(a*3),z);
    temp.rotation.set(-.64+.22*Math.sin(a),.4*Math.cos(a),.98*Math.sin(a+.6));
    temp.scale.set(.46,.34,.39).multiplyScalar((1-climate.w)*(1-climate.z));
    temp.updateMatrix();
    butterflies.setMatrixAt(i,temp.matrix);
   }
   for (var j=0;j<leaves.count;j++) {
    var p=fract(j*.618+t*.131), fall=Math.min(1,p/.69);
    var bank=j%2 ? 1 : -1;
    var depth=repeat(d-j*7.35-Math.max(0,p-.69)*14+3,35)-31;
    var dx=bank*(6.61-3.6*fall*fract(j*.533)+.72*Math.sin(11*p+j));
    var y=(1-fall)*(3+fract(j*.373)*2);
    temp.position.set(dx+bend(d-depth)-channel,y+.082,depth);
    temp.rotation.set(-1.57+(1-fall)*Math.sin(j+p*17),p*4+j,.6*Math.cos(j+p*26)*(1-fall),'YXZ');
    temp.scale.setScalar(.39*climate.z*Math.min(1,13*p,13*(1-p)));
    temp.updateMatrix();
    leaves.setMatrixAt(j,temp.matrix);
   }
   butterflies.visible=climate.w+climate.z<.98;
   leaves.visible=climate.z>.02;
   butterflies.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
  };
 }

 function sparks(scene,high) {
  var count=high ? 118 : 54;
  var g=new T.BufferGeometry();
  var positions=new T.BufferAttribute(new Float32Array(count*3),3);
  g.setAttribute('position',positions);
  var mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:route.bind({}),
   vertexShader:[
    route.atmosphere,
    'varying float light;',
    'void main(){',
    ' vec4 p=modelViewMatrix*vec4(position,1.);',
    ' light=climate.w*(.52+.48*sin(moment.x*3.+position.x*5.))*(1.-smoothstep(14.,35.,-p.z));',
    ' gl_PointSize=clamp((220.+light*220.)/max(1.,-p.z),2.,46.);gl_Position=projectionMatrix*p;',
    '}'
   ].join('\n'),
   fragmentShader:[
    'varying float light;',
    'void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);',
    ' gl_FragColor=vec4(1.,.94,.35,light*(exp(-r*205.)+exp(-r*22.)*.44));}'
   ].join('\n')
  });
  var swarm=new T.Points(g,mat);
  swarm.frustumCulled=false;
  swarm.layers.set(1);
  scene.add(swarm);
  return function (d,t,climate) {
   swarm.visible=climate.w>.003;
   for (var i=0;i<count && swarm.visible;i++) {
    var z=repeat(d+i*11.59+Math.cos(t*.53+i),36)-32;
    positions.setXYZ(i,(i%2 ? 1 : -1)*(4.3+fract(i*.618)*4.55+Math.sin(i+t))+bend(d-z)-bend(d),
     .3+3.5*fract(i*.37)+.26*Math.sin(i+t*1.66),z);
   }
   positions.needsUpdate=swarm.visible;
  };
 }

 // Short side cascades run down a ledge and throw spray into the shallows.
 var falls=[{at:207,side:1},{at:240,side:-1},{at:287,side:-1}];
 function cascades(scene,kit,water) {
  var cloth=new T.PlaneGeometry(1,1,12,16);
  var pos=cloth.attributes.position;
  for (var i=0;i<pos.count;i++) {
   var u=pos.getX(i),v=.5-pos.getY(i);
   pos.setXYZ(i,-.33-v*2.4-.30*Math.cos(u*3),4.65-4.78*v*v,u*(2.08+v*.54));
  }
  var mat=new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,
   uniforms:route.bind({stroke:water.uniforms.stroke}),
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:[
    route.atmosphere,
    'varying vec2 st;uniform sampler2D stroke;',
    'void main(){',
    ' float fall=1.-st.y;',
    ' float flow=texture2D(stroke,vec2(st.x*.74,st.y*.25+moment.x*.35)).g;',
    ' float threads=texture2D(stroke,vec2(st.x*1.55+flow*.12,st.y*.28+moment.x*.52)).r;',
    ' float edge=smoothstep(.0,.19,min(st.x,1.-st.x)+flow*.37-.16);',
    ' float foam=smoothstep(.48,.81,flow*.79+threads*.36+fall*fall*.23);',
    ' vec3 veil=mix(vec3(.079,.47,.68),vec3(.95,1.,1.),foam);',
    ' gl_FragColor=vec4(veil,edge*(.55+.43*foam)*smoothstep(0.,.17,fall));',
    ' #include <encodings_fragment>',
    '}'
   ].join('\n')
  });
  var mist=new T.PointsMaterial({size:.115,color:0xdaffff,transparent:true,opacity:.60,depthWrite:false});
  var spray=new T.BufferGeometry();
  var drops=new T.BufferAttribute(new Float32Array(84*3),3);
  spray.setAttribute('position',drops);
  var clusters=falls.map(function (f) {
   var group=new T.Group();
   group.scale.x=f.side;
   var curtain=new T.Mesh(cloth,mat);
   if (f.at===207) curtain.scale.x=1.87;
   group.add(curtain);
   var foam=new T.Points(spray,mist);
   if (f.at===207) foam.position.x=-2.59;
   foam.frustumCulled=false;
   foam.layers.set(1);
   group.add(foam);
   for (var i=-1;i<=1;i++) {
    var ledge=kit.object('GorgeLedge');
    ledge.scale.set(1.65,i===0 ? 4.2 : 5.2,1.82);
    ledge.position.set(.66,i===0 ? .79 : .44,i*2.18);
    ledge.rotation.y=i*.38;
    group.add(ledge);
   }
   scene.add(group);
   return group;
  });
  return function (d,t) {
   for (var j=0;j<drops.count;j++) {
    var age=fract(j*.0741+t*(.82+fract(j*.61)));
    drops.setXYZ(j,-2.82-age*(.32+fract(j*.33)),.04+age*(1-age)*(1.+2.1*fract(j*.801)),
     (fract(j*.618)-.5)*(1.95+age*1.65));
   }
   drops.needsUpdate=true;
   falls.forEach(function (f,i) {
    var group=clusters[i], z=repeat(d-f.at+100,route.span*6)-100;
    group.visible=z>=-68 && z<11;
    group.position.set(f.side*8.83+bend(d-z)-bend(d),descent(d)-descent(d-z),z);
    water.uniforms.foothills.value[i].set(group.position.x-f.side*(f.at===207 ? 5.57 : 2.98),z);
   });
  };
 }

 function create(scene,renderer,kit,river,high) {
  var bed=pool(kit,renderer,river,high);
  var wildlife=flights(scene,kit,high);
  var glow=sparks(scene,high);
  var streams=cascades(scene,kit,river);
  return function (run,view,camera,climate,frame) {
   var d=run.distance, t=view.reduced ? 0 : (view.waterTime || view.time);
   wildlife(d,t,climate,view.reduced ? null : run.visit);
   glow(d,t,climate);
   streams(d,t);
   bed(camera,d,t,frame);
  };
 }
 root.FruitDriftHabitat={create:create,falls:falls};
}(window));
