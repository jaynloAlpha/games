// Paint the ground once. Roads, masonry and meadows share continuous terrain UVs.
(function(T){
  const G=THREE;
  // Loose leaves only come from the plant the goose actually disturbs.
  // One bounded batch, no separate colliders or persistent scene objects.
  function litter(scene,mobile){
    const count=mobile?12:24;
    const geo=new G.BufferGeometry();
    geo.setAttribute('position',new G.Float32BufferAttribute([
      0,0,-.105,-.052,.013,-.02,0,.031,-.015,.052,.013,-.02,
      -.043,.015,.051,.042,.014,.05,0,0,.11],3));
    geo.setIndex([0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,4,6,5]);
    geo.computeVertexNormals();
    const leaves=new G.InstancedMesh(geo,new G.MeshLambertMaterial({side:G.DoubleSide}),count);
    leaves.frustumCulled=false;leaves.visible=false;leaves.receiveShadow=true;
    leaves.instanceMatrix.setUsage(G.DynamicDrawUsage);
    const slots=Array.from({length:count},()=>({end:0}));
    const pivot=new G.Object3D(),color=new G.Color();
    const {sin,cos}=Math;
    let next=0;
    scene.add(leaves);
    function shake(o,time,tree){
      for(let i=0;i<(tree?6:4);i++){
        const slot=slots[next],a=i*2.4+time,r=tree?1.04+.51*sin(5*i):.48;
        const height=tree?2.48+.24*cos(i):.68;
        Object.assign(slot,{x:o.x+cos(a)*r*o.size,z:o.z+sin(a)*r*o.size,
          y:T.floor(o.x,o.z)+height*o.size,phase:a,tree,start:time,
          end:time+(tree?2.76:1.45)+.22*sin(i),speed:.51+.24*sin(1.7*i)});
        leaves.setColorAt(next,color.setHex(!tree&&i===0?0xfff3c2:i%2?0xbdd353:0xe4cc43).convertSRGBToLinear());
        next=(next+1)%count;
      }
      leaves.instanceColor.needsUpdate=true;
    }
    function draw(t){
      let any=false;
      for(let i=0;i<count;i++){
        const s=slots[i];
        if(s.end<=t){
          if(s.shown){
            pivot.scale.setScalar(0);pivot.updateMatrix();leaves.setMatrixAt(i,pivot.matrix);
            s.shown=false;
          }
          continue;
        }
        any=s.shown=true;
        const a=s.phase,age=t-s.start,u=age/(s.end-s.start),f=age*s.speed;
        const x=s.x+f*(.59+cos(a))+.22*sin(6*age)*u;
        const z=s.z+f*sin(a)+.137*sin(8*age);
        const land=T.floor(x,z)+.039;
        const y=Math.max(land,s.y+age*(s.tree?.21:1.78)-age*age*(s.tree?.78:2.87));
        const airborne=T.smooth(.0,.27,y-land);
        pivot.position.set(x,y,z);
        pivot.rotation.set(airborne*sin(9*age+a),a+age*3.45,airborne*1.52*sin(6*age+a));
        pivot.scale.setScalar((s.tree?.91:.66)*(1-T.smooth(.74,1,u)));
        pivot.updateMatrix();leaves.setMatrixAt(i,pivot.matrix);
      }
      leaves.visible=any;
      if(any)leaves.instanceMatrix.needsUpdate=true;
    }
    // Unused instances must not appear at the origin on the first shake.
    pivot.scale.setScalar(0);pivot.updateMatrix();
    for(let i=0;i<count;i++)leaves.setMatrixAt(i,pivot.matrix);
    return {draw,shake};
  }

  function landscape(scene,game,spawn){
    let seed=123;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const map=game.map;
    const mobile=matchMedia("(pointer:coarse)").matches||innerWidth<620;
    const terrain=T.turf(scene,game,mobile);
    const roads=[];
    function road(nodes,w){
      roads.push([nodes,w]);
      terrain.road(nodes,w);
    }
    road([[-15.3,14.7],[-13.4,11.7],[-11.8,10.56],[-9.1,9.11],[-7.55,7.45],[-7.12,6.11],[-7.45,4.3],[-7.36,3.3],[-6.4,2.03]],1.18);
    road([[-37,1],[-30,2],[-23,1.3],[-19,2],[-8,2],[1,2],[6,2],[13,2],[17,3.42],[24,2.14],[30,2.4],[37,4]],1.91);
    road([[-31,-14],[-22,-14],[-15,-13.82],[-10,-14],[4,-14],[11,-15],[18,-14],[25,-10]],1.51);
    road([[-25,19],[-19,18],[-13,16],[-7,16],[2,16],[11,17],[18,18],[26,19],[32,18]],1.47);
    road([[-17,-17],[-14,-13.7],[-13.94,-8],[-14.24,-3],[-16.5,-2.56],[-17.4,2],[-17.8,5.41],[-21.86,6.75],[-20,12],[-14,16]],1.23);
    road([[9,-15],[6.5,-10],[.2,-8],[.37,-2],[1.67,2],[3,4.3],[3.32,10],[6,15],[10,17]],1.47);
    road([[18,-14],[20,-9],[19,-2],[17,3.42],[16,8],[12.4,12],[11,17]],1.61);
    road([[8.9,1],[8.53,-1.94],[9.08,-4.51],[9.32,-6.88]],1.69);
    road([[19.24,14.59],[18.48,16.07],[18,18]],1.31);
    road([[-19.07,14.59],[-19.34,16.82],[-19,18]],1.53);
    road([[-15.4,-18.12],[-15.4,-16.8],[-15,-13.82]],1.22);
    road([[-18.9,-5.2],[-18,-3],[-17,1.8]],1.52);
    // Mountain paths, a band of trees and an undulating ridge frame the walkable world.
    const geom=new G.PlaneGeometry(96,68,384,272);geom.rotateX(-Math.PI/2);
    const p=geom.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),edge=Math.max(Math.abs(x)-38,Math.abs(z)-26,0);
      p.setY(i,T.land(x,z)+edge*(.54+.21*Math.cos(x*.79+z*.62)));
    }
    geom.computeVertexNormals();
    // Share boundary normals and vertex buffers. Only upload a distinct
    // index list per terrain tile so the camera can cull the rest of the valley.
    const surface=terrain.material(),grid=geom.index.array;
    for(let z=0;z<272;z+=48)for(let x=0;x<384;x+=48){
      const tile=new G.BufferGeometry(),rows=Math.min(48,272-z);
      const ids=new Uint32Array(rows*48*6),box=new G.Box3(),pt=new G.Vector3();
      for(let j=0;j<rows;j++){
        const off=((z+j)*384+x)*6;
        ids.set(grid.subarray(off,off+48*6),j*48*6);
      }
      for(let j=0;j<=rows;j++)for(let i=0;i<=48;i++)box.expandByPoint(pt.fromBufferAttribute(p,(z+j)*385+x+i));
      tile.setAttribute('position',p);tile.setAttribute('normal',geom.attributes.normal);
      tile.setIndex(new G.BufferAttribute(ids,1));tile.boundingSphere=box.getBoundingSphere(new G.Sphere());
      const ground=new G.Mesh(tile,surface);ground.receiveShadow=true;scene.add(ground);
    }
    const drawBrook=T.brook(scene,game,mobile);
    function batch(geo,data,shadow=true){
      const b=new G.InstancedMesh(geo,new G.MeshLambertMaterial({side:G.DoubleSide}),data.length);
      const t=new G.Object3D();
      data.forEach(([x,y,z,w,h,d,yaw,color,rot=0],i)=>{
        t.position.set(x,y,z);t.scale.set(w,h,d);t.rotation.set(0,yaw,rot);t.updateMatrix();
        b.setMatrixAt(i,t.matrix);b.setColorAt(i,new G.Color(color).convertSRGBToLinear());
      });
      b.castShadow=shadow;b.receiveShadow=true;b.frustumCulled=false;scene.add(b);return b;
    }
    const wood=[],stones=[],grass=[],flowers=[],reeds=[];
    for(let k=0;k<12;k++)wood.push([2.21+.28*k,.042,21.32,.267,.19,1.77,0,k%2?0xd29a5b:0xcd8a54]);
    for(const x of [2.23,4.6])for(const z of [20.55,22.09])wood.push([x,0,z,.16,1.38,.16,0,0x885134]);
    for(let i=0;i<83;i++){
      const a=i*2.4,r=1.012+rand()*.033,x=-4+8.45*r*Math.cos(a),z=22.56+4.72*r*Math.sin(a);
      if(T.dock(x,z)||T.wet(x,z)||Math.abs(x-T.stream(z))<2.24||z>26)continue;
      if(i%3)stones.push([x,T.land(x,z),z,.198+rand()*.21,.147,.214,rand()*6,0xb5ac8c]);
      else reeds.push([x,z,.84+rand()*.41,a]);
    }
    function meadow(x,z){
      if(T.lake(x,z)<1.06||Math.abs(x-T.stream(z))<2.4||Math.hypot(x-9,z-2)<3.8||map.blocked(x,z,false,.15))return false;
      for(const [ps,w] of roads)for(let i=1;i<ps.length;i++){
        const [a,b]=ps[i-1],dx=ps[i][0]-a,dz=ps[i][1]-b;
        const t=T.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
        if(Math.hypot(x-a-dx*t,z-b-dz*t)<w*.55)return false;
      }return true;
    }
    let gx,gz;
    // Keep long sight lines clear. Grass grows in irregular islands.
    for(let i=0;i<(mobile?760:1240);i++){
      if(i%7===0){gx=rand()*77-38.5;gz=rand()*52-26;}
      const x=gx+Math.cos(i*2.4)*rand()*1.4,z=gz+Math.sin(i*2.4)*rand()*.93;
      if(!meadow(x,z))continue;
      const y=T.land(x,z);
      (i%9===0?flowers:grass).push([x,z,.57+.47*rand(),rand()*6.28]);
      if(i%39===0)stones.push([x,y+.015,z,.26,.157,.225,rand()*6,0xb2a88a]);
    }
    for(let i=0;i<72;i++){
      const x=i%2?-38.87:38.87,z=-26+i*.744;
      for(const [u,v] of [[x,z],[z*1.47,Math.sign(x)*26.86]])
        stones.push([u,T.land(u,v)+.34,v,1.1,.52+rand()*1.6,1.06,rand(),i%2?0x889271:0x668154]);
    }
    batch(T.roundBlock(1,1,1,.066),wood);
    batch(T.pebble(),stones);
    const drawTurf=terrain.seed(meadow,grass,flowers);
    const drawGrass=T.groundCover(scene,[grass,flowers,reeds]);
    // A single cut on the camera side avoids stacking translucent leaves.
    // The original opaque meshes still cast their full shadows.
    const cutaways=new Map();
    function cutaway(mat,tree){
      if(!cutaways.has(mat))cutaways.set(mat,{});
      const cache=cutaways.get(mat),key=tree?'trunk-'+mat.id:'foundation';
      if(!cache[key]){
        const m=mat.clone();
        m.customProgramCacheKey=()=>key;
        m.onBeforeCompile=(shader,renderer)=>{
          mat.onBeforeCompile(shader,renderer);
          shader.vertexShader='varying float localHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n localHeight=position.y;');
          shader.fragmentShader='varying float localHeight;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\n if('+(tree?'localHeight>1.23 || (localHeight>.72 && vSurface>5.5)':'localHeight>.45')+') discard;');
        };
        cache[key]=m;
      }
      return cache[key];
    }
    const fixed=[];let rotor;
    for(const o of map.decor){
      const m=spawn(o.model);if(o.model==="Mill")rotor=m.getObjectByName("Rotor");m.scale.multiplyScalar(o.size);m.rotation.y=o.yaw;
      m.position.set(o.x,T.floor(o.x,o.z)+o.offset,o.z);
      const tall=['Cafe','Cottage','Barn','Clock','Mill','TreeFir','Tree1Root','Tree0Root'].includes(o.model);
      if(o.model==='Hedge'){
        m.scale.y*=1+.091*Math.cos(o.x);m.rotation.y+=.179*Math.sin(o.x);
      }
      if(o.model==='Lantern')T.lamp(m);
      const orchard=/^Tree[01]Root$/.test(o.model);
      if(orchard)T.castCanopy(m);
      fixed.push({o,m,tall,orchard,base:m.scale.y,bend:0,speed:0});
    }
    const loose=litter(scene,mobile);
    let prev=0,wasCalling=false;
    return function update(p,time,range){
      const dt=T.clamp(time-prev,0,.05);prev=time;
      T.canopyFocus(p);
      drawGrass(p,Math.min(range,mobile?10:15));
      if(rotor)rotor.rotation.z+=Math.min(.1,time-(rotor.userData.last??time))*(game.life.active('wind')?2.31:.42);
      if(rotor)rotor.userData.last=time;
      drawBrook(p,time,range);
      drawTurf(p,time);
      const calling=game.goose.honk>0,call=calling&&!wasCalling;
      wasCalling=calling;
      for(const plant of fixed){
        const {o,m,tall}=plant;
        const dx=Math.abs(p.x-o.x),dz=o.z-p.z;
        m.visible=dx<range+6&&Math.abs(dz)<range+8;
        if(!m.visible)continue;
        if(plant.orchard){
          if(call&&T.dist(o,game.goose)<2.93*o.size&&!m.userData.faded){
            plant.shaken=time;
            loose.shake(o,time,true);
          }
          if(plant.shaken!==undefined){
            const age=time-plant.shaken;
            m.rotation.z=.043*Math.sin(17*age)*Math.exp(-4.7*age);
            if(age>1.14){m.rotation.z=0;plant.shaken=undefined;}
          }
        }
        if(o.model==='Hedge'){
          const g=game.goose,dist=T.dist(o,g);
          const contact=1-T.smooth(.49,1.46,dist);
          if(contact>.85)plant.occupied=true;
          if(plant.occupied&&contact<.28){
            loose.shake(o,time,false);
            plant.occupied=false;
          }
          // A damped spring lets the crown rebound as the player leaves.
          plant.speed+=(contact-plant.bend)*119*dt;
          plant.speed*=Math.exp(-10*dt);plant.bend+=plant.speed*dt;
          const bend=plant.bend;
          m.scale.set(o.size*(1+.14*bend),plant.base*(1-.31*bend),o.size*(1+.08*bend));
          m.rotation.z=.016*Math.sin(time*1.7+o.x)+bend*T.clamp((g.x-o.x)*.21,-.16,.16);
          m.rotation.x=bend*T.clamp((o.z-g.z)*.14,-.13,.13);
        }
        if(m.userData.glow)m.userData.glow.visible=!m.userData.faded&&game.life.clock>328&&dx<14&&Math.abs(dz)<14;
        if(!tall&&o.model!=='Lantern')continue;
        const tree=o.model.startsWith('Tree');
        const side=(o.x-p.x)*Math.cos(p.yaw)-dz*Math.sin(p.yaw);
        const front=(o.x-p.x)*Math.sin(p.yaw)+dz*Math.cos(p.yaw);
        const fade=o.model==='Lantern'?Math.abs(side)<.91&&front>0&&front<3.55/Math.tan(p.elev)+1:Math.abs(side)<(tree?2.77*o.size:o.model==='Clock'?1.88:3.62)&&front>1.14&&front<(tree?5.9*o.size:8.5)/Math.tan(p.elev)+1;
        if(fade!==!!m.userData.faded){
          m.userData.faded=fade;
          m.traverse(q=>{
            if(!q.isMesh)return;
            q.userData.solid??=q.material;
            q.material=fade?cutaway(q.userData.solid,tree):q.userData.solid;
          });
        }
      }
      loose.draw(time);
    };
  }
  T.landscape=landscape;
})(globalThis.Trail);

