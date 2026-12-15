(function (root) {
 'use strict';
 var T=root.THREE, journey=root.FruitDriftJourney;
 if (!T || !journey) return;
 var bend=root.FruitDriftWater.center, lap=journey.span*6;
 // A mill at 34 m on the right, open spans over the two channels, then the
 // produce stand just beyond the delivery pier, the lanterns and a snow lodge.
 var axle=4.21;
 var plan=[
  {name:'Mill',at:34,x:12.42,turn:.11,space:5.1},
  {name:'Footbridge',at:135,x:0,space:3.6},
  {name:'StoneSpan',at:233,x:0,space:3.6},
  {name:'AppleFair',at:356,x:11.76,turn:-1.04,space:5.15},
  {name:'Garland',at:450,x:0,space:2.3},
  {name:'Chalet',at:551,x:-12.30,turn:.91,space:5.8}
 ];

 function shade(x,at,mill) {
  var local=(at%lap+lap)%lap;
  for (var i=0;i<plan.length;i++) {
   var site=plan[i], gap=site.name==='Mill' ? at-mill : local-site.at;
   if (Math.abs(gap)>6) continue;
   var width=site.x ? 4.8 : site.name==='Garland' ? 2.1 : 3.3;
   var dx=(site.x ? x-site.x : Math.abs(x)-10.5)/width;
   var dz=gap/site.space;
   return .65*Math.max(0,1-dx*dx-dz*dz);
  }
  return 0;
 }

 function load(manager) {
  return new Promise(function (resolve,reject) {
   new root.FruitDriftGLTFLoader(manager).load('art/landmarks.glb?v=4',resolve,root.ClayLoad && root.ClayLoad.stream(),reject);
  });
 }

 // Leave a sightline through the trees upstream of each building. Preserve
 // small plants and stones at the waterline except at the wheel itself.
 function reserved(x,at,mill) {
  var ax=Math.abs(x);
  var local=(at%lap+lap)%lap;
  for (var i=0;i<plan.length;i++) {
   var site=plan[i];
   if (site.x*x<0) continue;
   var gap=site.name==='Mill' ? mill-at : site.at-local;
   if (gap < -site.space || gap>site.space+9) continue;
   if (ax<7.78) {
    if (site.name==='Mill' && Math.abs(gap)<5.3) return true;
    continue;
   }
   if (!site.x && ax>12.4 && site.name!=='StoneSpan') continue;
   if (gap<site.space || (ax<10.9 && ax>8.4)) return true;
  }
  return false;
 }

 // In endless play find an empty berth before the mill comes out of the
 // distance fog. Never displace a fruit, ramp or obstacle to fit scenery.
 function berth(at,things) {
  var offsets=[0,-6,6,-9,9];
  for (var i=0;i<offsets.length;i++) {
   var place=at+offsets[i], free=true;
   for (var j=0;j<things.length;j++) {
    if (things[j].bank===1 && Math.abs(things[j].at-place)<5.5) { free=false; break; }
   }
   if (free) return place;
  }
  return null;
 }

 function create(scene,library,water) {
  var source=library.scene;
  var paint=source.getObjectByName('Mill').material;
  root.FruitDriftIllustration.shade(paint,.82,.69,.66,'joinery');
  var silk=new T.MeshStandardMaterial({vertexColors:true,toneMapped:false});
  // Opaque meshes fade through a fine screen-door pattern in distant fog.
  // Keeping depth writes avoids sorting the wheel spokes against the house.
  [paint,silk].forEach(function (material) {
   var original=material.onBeforeCompile;
   material.onBeforeCompile=function (shader) {
    original.call(material,shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',[
     '#ifdef USE_FOG',
     'float grainFade=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));',
     'if(smoothstep(47.,62.,vFogDepth)>grainFade) discard;',
     '#endif',
     material===silk ? [
      'float edge=abs(dot(normal,normalize(vViewPosition)));',
      'outgoingLight*=vec3(1.,.58,.47)*(.54+.55*edge);',
      'outgoingLight+=vec3(.54,.24,.028)*pow(edge,4.);'
     ].join('\n') : '',
     '#include <output_fragment>'
    ].join('\n'));
   };
  });
  var spray=new T.BufferAttribute(new Float32Array(48*3),3);
  var sprayMesh=new T.Points(new T.BufferGeometry().setAttribute('position',spray),
   new T.PointsMaterial({color:0xdaffff,size:.084,transparent:true,opacity:.84,depthWrite:false}));
  sprayMesh.layers.set(1);
  sprayMesh.frustumCulled=false;
  var placements=plan.map(function (site) {
   var group=new T.Group();
   function attach(name) {
    var mesh=source.getObjectByName(name);
    mesh.material=name==='Silk' ? silk : paint;
    mesh.castShadow=mesh.receiveShadow=name!=='Silk';
    group.add(mesh);
    return mesh;
   }
   attach(site.name);
   group.rotation.y=site.turn || 0;
   scene.add(group);
   var item={site:site,group:group};
   if (site.name==='Mill') {
    group.add(sprayMesh);
    item.wheel=attach('Wheel');
    item.wheel.position.set(-axle,1.75,0);
   }
   if (site.name==='Garland') attach('Silk');
   return item;
  });

  // The small bloom stays at the paper lantern centres. It depth-tests
  // against the boat, trees and lantern cord, and uses no extra light pass.
  var glow=new T.BufferGeometry(), centers=[];
  for (var i=-5;i<=5;i++) {
   var x=i*10.7/6;
   centers.push(x,7.94+1.3*Math.pow(x/10.7,2)+Math.abs(i%2)*.22,.49);
  }
  glow.setAttribute('position',new T.Float32BufferAttribute(centers,3));
  var halos=new T.Points(glow,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{viewport:water.uniforms.viewport,strength:{value:1}},
   vertexShader:[
    'uniform vec2 viewport;',
    'void main(){vec4 v=modelViewMatrix*vec4(position,1.);',
    ' gl_PointSize=clamp(viewport.y*3.5/max(1.,-v.z),1.,160.);',
    ' gl_Position=projectionMatrix*v;}'
   ].join('\n'),
   fragmentShader:[
    'uniform float strength;',
    'void main(){vec2 p=gl_PointCoord-.5;',
    ' gl_FragColor=vec4(1.,.46,.10,exp(-dot(p,p)*17.)*.48*strength);}'
   ].join('\n')
  }));
  halos.layers.set(1);
  var garland=placements.find(function (p) { return p.site.name==='Garland'; });
  garland.group.add(halos);

  var wheel=water.uniforms.wheel.value, lamps=water.uniforms.lamps.value;
  return function (run,view) {
   wheel.set(0,-200,-200);
   lamps.set(0,-200);
   var d=run.distance, channel=bend(d), mill=-200;
   for (var i=0;i<placements.length;i++) {
    var item=placements[i], site=item.site, group=item.group;
    var at=site.at+Math.round((d-site.at)/lap)*lap;
    var distance=at-d;
    // Endless waves are generated 71 m ahead. At 55 m all possible
    // berths (up to 9 m ahead plus 5.5 m of clearance) are known.
    group.visible=distance<(item.wheel ? 55 : 60) && distance>-24;
    if (!group.visible) continue;
    if (item.wheel && at>=lap) {
     if (item.run!==run || item.visit!==at) {
      item.run=run;
      item.visit=at;
      item.berth=berth(at,run.things);
     }
     if (item.berth===null) { group.visible=false; continue; }
     at=item.berth;
    }
    group.position.set(site.x+bend(at)-channel,root.FruitDriftVoyage.descent(d)-root.FruitDriftVoyage.descent(at),d-at);
    if (item.wheel) {
     // The lower blades travel downstream with the current.
     mill=at;
     item.wheel.rotation.x=view.reduced ? 0 : (view.waterTime || 0)*1.14;
     sprayMesh.visible=!view.reduced && Math.abs(group.position.z)<26;
     if (sprayMesh.visible) {
      // A blade dips through the surface every sixteenth turn.
      var strokes=item.wheel.rotation.x*16/(2*Math.PI);
      for (var k=0;k<spray.count;k++) {
       var age=strokes+(k%8)*.055;
       age-=Math.floor(age);
       var side=k%2 ? -1 : 1;
       spray.setXYZ(k,-axle+.46*Math.sin(k*2.87)+age*.26*Math.cos(k),
        .02+age*(1-age)*(.49+.82*Math.abs(Math.sin(k*2.1))),
        side*(.94+.19*Math.cos(1.8*k))-age*(.6+.31*Math.sin(k*5)));
      }
      spray.needsUpdate=true;
     }
     wheel.set(group.position.x-axle*Math.cos(site.turn),group.position.z+axle*Math.sin(site.turn),group.position.z);
    }
    if (item===garland) {
     lamps.set(group.position.x,group.position.z);
     halos.material.uniforms.strength.value=Math.min(1,Math.max(0,(54-distance)*.10));
    }
   }
   return mill;
  };
 }
 root.FruitDriftLandmarks={load:load,create:create,reserved:reserved,shade:shade};
}(window));
