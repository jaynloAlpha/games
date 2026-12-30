// Build a survey mesh from the same placed parts as the close model.
// Work in site space. Rotated roofs, uneven hill foundations and the gaps
// under arches survive both reductions. No textures or second asset download.
(function(T,G){
  'use strict';
  const {min,max,round}=Math;
  function reduce(root,size,skip){
    const points=[],weights=[],colors=[],faces=[],bins=new Map(),seen=new Set();
    const rel=new G.Matrix4(),pt=new G.Vector3();
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert();
    root.traverseVisible(o=>{
      if(!o.isMesh||o.isInstancedMesh||skip?.has(o)||!o.material.color||o.material.opacity<.12)return;
      const g=o.geometry,{position:p,color:c}=g.attributes,m=o.material.color;
      if(!p)return;
      rel.multiplyMatrices(inverse,o.matrixWorld);
      const map=new Uint32Array(p.count);
      // Aligning cells across the entire site welds both ends of a beam
      // to its posts even when they came from different source meshes.
      for(let i=0;i<p.count;i++){
        pt.fromBufferAttribute(p,i).applyMatrix4(rel);
        const x=pt.x,y=pt.y,z=pt.z;
        const key=(round(x/size)*4096+round(y/size))*4096+round(z/size);
        let k=bins.get(key);
        if(k===undefined){
          k=weights.length;bins.set(key,k);
          weights.push(0);points.push(0,0,0);colors.push(0,0,0);
        }
        map[i]=k;weights[k]++;
        const a=k*3;
        points[a]+=x;points[a+1]+=y;points[a+2]+=z;
        colors[a]+=c?c.getX(i):m.r;
        colors[a+1]+=c?c.getY(i):m.g;
        colors[a+2]+=c?c.getZ(i):m.b;
      }
      const idx=g.index?.array;
      for(let i=0,n=idx?idx.length:p.count;i<n;i+=3){
        const a=map[idx?idx[i]:i],b=map[idx?idx[i+1]:i+1],d=map[idx?idx[i+2]:i+2];
        if(a===b||a===d||b===d)continue;
        // Thin walls can collapse to a double-sided sheet. Discard duplicate
        // triangles before they cancel out each other's vertex normals.
        const lo=min(a,b,d),hi=max(a,b,d),mid=a+b+d-lo-hi;
        const id=hi<131072?(lo*131072+mid)*131072+hi:lo+'/'+mid+'/'+hi;
        if(!seen.has(id)){seen.add(id);faces.push(a,b,d);}
      }
    });
    for(let i=0;i<points.length;i++){
      const n=weights[(i/3)|0];points[i]/=n;colors[i]/=n;
    }
    const geometry=new G.BufferGeometry();
    geometry.setAttribute('position',new G.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new G.Float32BufferAttribute(colors,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    return geometry;
  }
  function material(){
    return new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
  }
  // Complementary screen-door masks leave the original depth buffer
  // intact. The two transition bands never overlap.
  const noise='float sampleId=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));';
  function masked(m,band){
    const old=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'/survey';
    m.onBeforeCompile=function(s,renderer){
      old.call(this,s,renderer);
      s.uniforms.surveyBand=band;
      s.fragmentShader='uniform vec2 surveyBand;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        ${noise}
        if(sampleId<surveyBand.x||sampleId>=surveyBand.y)discard;
      `);
    };
    return m;
  }
  // Batched houses need a range per plot. The two variants of a house
  // carry its identical centre, so even the top of a spire changes in sync.
  function townMaterial(origin,split,far){
    const m=material();
    m.customProgramCacheKey=()=>'town-range-'+split+'-'+far;
    m.onBeforeCompile=s=>{
      s.uniforms.townOrigin=origin;
      s.vertexShader='attribute vec2 plot;uniform vec2 townOrigin;varying float fadeTown;\n'+
        s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          fadeTown=smoothstep(${split-9}.0,${split+9}.0,distance(townOrigin,plot));
        `);
      s.fragmentShader='varying float fadeTown;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        ${noise}
        if(sampleId${far?'>=':'<'}fadeTown)discard;
      `);
    };
    return m;
  }
  function tiers(scene,root,mobile,name){
    const inner= mobile?37:51,outer=mobile?87:110;
    const bands=[0,1,2].map(()=>({value:new G.Vector2(0,1)}));
    const models=[root],paint=new Map(),skip=new Set();
    root.name=name+'-near';
    // Rotor blades continue to turn at long range. Keep their original
    // pivots in the animated graph and leave them out of the baked copy.
    const rotors=[];
    root.traverse(o=>{
      const blades=o.userData.sails;
      if(blades){
        blades.traverse(m=>skip.add(m));rotors.push({o,blades});
      }
    });
    function build(tier){
      const mesh=new G.Mesh(reduce(root,tier===1?.164:.433,skip),masked(material(),bands[tier]));
      mesh.name=name+(tier===1?'-middle':'-far');
      mesh.layers.set(2);mesh.position.copy(root.position);
      mesh.visible=false;scene.add(mesh);models[tier]=mesh;
    }
    // Only allocate a simplified level when it is first needed.
    let prepared=false;
    function prepare(){
      if(prepared)return;
      prepared=true;
      root.traverse(o=>{
        if(!o.isMesh||!o.material.isMeshLambertMaterial||skip.has(o))return;
        const m=o.material;
        if(!paint.has(m)){
          const copy=m.clone();
          copy.onBeforeCompile=m.onBeforeCompile;
          copy.customProgramCacheKey=()=>m.customProgramCacheKey();
          paint.set(m,masked(copy,bands[0]));
        }
        o.material=paint.get(m);
      });
    }
    const pivots=[];
    for(const {o,blades} of rotors){
      root.updateWorldMatrix(true,true);
      const pivot=new G.Group();scene.add(pivot);
      o.matrixWorld.decompose(pivot.position,pivot.quaternion,pivot.scale);
      pivot.add(blades);pivots.push(pivot);
    }
    return (d)=>{
      for(const pivot of pivots)pivot.visible=d<Infinity;
      if(d===Infinity){for(const m of models)if(m)m.visible=false;return;}
      const middle=T.smooth(inner-6,inner+6,d),far=T.smooth(outer-12,outer+12,d);
      if(middle<1){
        prepare();
        for(const [m,c] of paint){
          c.opacity=m.opacity;
          if(c.transparent!==m.transparent){c.transparent=m.transparent;c.needsUpdate=true;}
        }
      }
      root.visible=true;
      if(middle>0&&far<1&&!models[1])build(1);
      if(far>0&&!models[2])build(2);
      bands[0].value.set(middle,1);
      bands[1].value.set(far,middle);
      bands[2].value.set(0,far);
      for(let i=0;i<models.length;i++)if(models[i])models[i].visible=bands[i].value.x<bands[i].value.y;
    };
  }
  T.survey={reduce,tiers,townMaterial};
})(globalThis.Trail,THREE);
