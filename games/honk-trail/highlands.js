// The town keeps its authored quarter-metre mesh. Outside it the same
// shader continues over a moving window of survey tiles, in world metres.
(function(T,G){
  'use strict';
  const W=T.wild,{PI,sin,cos,hypot,abs,min,max}=Math;
  const color=c=>new G.Color(c).convertSRGBToLinear();
  const wood=0x985533,dark=0x633c30,cream=0xffedb9,gold=0xffb539,red=0xed5d38,green=0x528443,teal=0x276661;
  // One shared tuft mesh per habitat. The seed head bends with the stalk.
  // In local space the tip is a rounded strip, never a triangular billboard.
  function stands(scene,game,mobile,tide,visitor){
    const patch=game.trip.road,center={value:new G.Vector2()},wave={value:0},touch={value:0};
    const material=new G.MeshLambertMaterial({side:G.DoubleSide,vertexColors:true});
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{reedTime:tide,reedGoose:{value:visitor},reedWave:wave,reedOrigin:center,reedTouch:touch});
      s.vertexShader='uniform float reedTime,reedWave,reedTouch; uniform vec2 reedGoose,reedOrigin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 root=instanceMatrix[3].xz,delta=root-reedGoose;
        vec2 gust=root-reedOrigin;
        float bend=smoothstep(.0,1.15,position.y);
        float wind=.119*sin(dot(root,vec2(.83,.51))-reedTime*2.63)+.044*cos(root.y*2.+reedTime*3.21);
        float push=reedTouch*(1.-smoothstep(.18,1.15,length(delta)));
        float sweep=reedWave*(1.-smoothstep(.0,1.54,abs(length(gust)-3.44*(1.-reedWave))));
        vec2 lean=vec2(wind,wind*.57)+push*delta*1.67+sweep*gust*.51;
        // Instances rotate their roots. Resolve the wind in that basis.
        transformed.xz+=bend*vec2(dot(lean,normalize(instanceMatrix[0].xz)),dot(lean,normalize(instanceMatrix[2].xz)));
        transformed.y*=1.-.57*push-.24*sweep;
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(normal*faceDirection);');
    };
    function tuft(reed){
      const pts=[],norm=[],tint=[],tri=[],rand=W.random(reed?45:17,2,65);
      function vertex(x,y,z,u,v,w,c,f){
        pts.push(x,y,z);norm.push(u,v,w);tint.push(c.r*f,c.g*f,c.b*f);
      }
      const green=color(reed?0x88b55c:0xb4ba4c),darkGreen=color(reed?0x4f995d:0x83a53f);
      for(let j=0;j<9;j++){
        const a=j*2.4,dx=cos(a),dz=sin(a),h=(reed?1.34:1.04)*(.5+.55*rand());
        const size=.047+.055*rand(),reach=.27+.35*rand(),first=pts.length/3;
        for(const [t,w] of [[0,.63],[.44,1],[.84,.76],[1,.23]]){
          const len=.065+reach*t*t;
          for(const sign of [-1,1])vertex(dx*len-dz*sign*w*size,h*t-.117,dz*len+dx*sign*w*size,
            dx*.38,.91,dz*.38,j%2?green:darkGreen,.44+.63*t);
        }
        for(let k=first;k<first+6;k+=2)tri.push(k,k+1,k+2,k+2,k+1,k+3);
      }
      const head=color(reed?0xa85728:0xffde84),first=pts.length/3;
      let layer=0;
      for(const [y,rad] of [[0,.021],[1.08,.016],[1.11,.055],[1.38,.049],[1.43,.012]]){
        for(let i=0;i<5;i++){
          const u=cos(2*PI*i/5),v=sin(2*PI*i/5);
          vertex(.125*y*y+rad*u,y*(reed?1:.831)-.087,.052*y+rad*v,u,.34,v,layer<2?darkGreen:head,.7+.097*layer);
          if(layer){
            const a=first+5*(layer-1)+i,b=first+5*(layer-1)+(i+1)%5;
            tri.push(a,a+5,b,b,a+5,b+5);
          }
        }
        layer++;
      }
      const geo=new G.BufferGeometry();
      for(const [name,data] of [['position',pts],['normal',norm],['color',tint]])geo.setAttribute(name,new G.Float32BufferAttribute(data,3));
      geo.setIndex(tri);return geo;
    }
    const geometry=[tuft(false),tuft(true)],temp=new G.Object3D();
    function seed(a){
      const lists=[[],[]],rand=W.random(a.x,a.z,394);
      const n=mobile?36:44;
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const x=a.x+32*(i+.91*rand())/n,z=a.z+32*(j+.91*rand())/n;
        const y=T.land(x,z),strength=W.cover(x,z,y),level=abs(strength);
        if(level<.14||rand()>level*1.48)continue;
        const size=(.48+.71*level)*(.78+.35*rand());
        temp.position.set(x,max(y,-.45)-.032,z);temp.scale.set(size,size*(.8+.4*rand()),size);
        temp.rotation.y=rand()*6.28;temp.updateMatrix();lists[strength<0?1:0].push(temp.matrix.clone());
      }
      lists.forEach((list,i)=>{
        if(!list.length)return;
        const m=new G.InstancedMesh(geometry[i],material,list.length);
        list.forEach((matrix,j)=>m.setMatrixAt(j,matrix));
        T.patchBounds(m);m.frustumCulled=false;m.receiveShadow=true;scene.add(m);a.cover.push(m);
      });
    }
    return {seed,update(){
      wave.value=patch.wave||0;touch.value=game.trip.air.skim?1.35:game.trip.flight?0:1;
      if(patch.center)center.value.set(patch.center.x,patch.center.z);
    }};
  }
  function landTiles(scene,mobile,surface,game,kit){
    const chunks=new Map(),tide={value:0};
    const plane=new G.PlaneGeometry(32,32).rotateX(-PI/2);
    const poolFish={value:Array.from({length:4},()=>new G.Vector4(10000,10000,0,1))};
    const lake=kit.lake=new G.MeshLambertMaterial();
    lake.onBeforeCompile=s=>{
      T.softLight(s);
      Object.assign(s.uniforms,{pondTime:tide,poolFish,brush:{value:T.pigment()}});
      s.vertexShader='varying vec2 pond;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n pond=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader='varying vec2 pond;uniform float pondTime;uniform vec4 poolFish[4];uniform sampler2D brush;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        vec2 uv=pond*vec2(.091,.19);
        vec3 wave=texture2D(brush,uv+vec2(.024,.031)*pondTime).rgb;
        vec3 ripple=texture2D(brush,uv*vec2(2.5,4.)+.17*wave.rg-vec2(.028,.018)*pondTime).rgb;
        float glint=smoothstep(.684,.769,ripple.g+.28*wave.b-.12);
        diffuseColor.rgb=mix(vec3(.018,.216,.302),vec3(.094,.572,.527),wave.r);
        for(int i=0;i<4;i++){
          vec4 f=poolFish[i];
          vec2 off=pond-f.xy+.087*(wave.rg-.5);
          if(dot(off,off)>.35)continue;
          float v=dot(off,f.zw);
          float u=dot(off,vec2(f.w,-f.z))+.105*sin(pondTime*8.+v*4.)*smoothstep(.02,.46,-v);
          float back=1.-smoothstep(.77,1.12,length(vec2(u*(7.9-4.7*v),v*2.69)));
          float tail=(1.-smoothstep(.0,.035,abs(u)+.63*(v+.257)))*smoothstep(-.51,-.43,v-abs(u)*.47);
          diffuseColor.rgb*=1.-.69*back-.43*tail;
          diffuseColor.rgb+=vec3(.15,.19,.12)*back*(1.-smoothstep(.0,.05,abs(u+.04)+abs(v-.073)*.2));
        }
        diffuseColor.rgb+=vec3(.8,.87,.69)*glint+.33*(ripple.r-.48);
      `);
    };
    // The flood plane uses the same diagonals as the terrain underneath it.
    // Interpolate its signed depth, including dry vertices, so a thin band
    // of foam meets the actual shoreline on both sides of every tile seam.
    const shallows=lake.clone();
    shallows.onBeforeCompile=s=>{
      lake.onBeforeCompile(s);
      s.vertexShader='attribute float bedDepth;varying float depthAtBank;\n'+s.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n depthAtBank=bedDepth;');
      s.fragmentShader='varying float depthAtBank;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        float shelf=1.-smoothstep(.02,1.47,depthAtBank+.27*(wave.g-.5));
        float chop=depthAtBank+.13*(ripple.r-.52)+.04*sin(2.1*pondTime+7.*wave.g);
        float foam=(1.-smoothstep(.014,.095,abs(chop-.093)))*smoothstep(.23,.49,wave.r);
        float edge=(1.-smoothstep(.02,.11,abs(chop-.31)))*smoothstep(.42,.68,ripple.g);
        vec3 eddy=texture2D(brush,pond*vec2(.078,.153)+.25*wave.gr+vec2(.014,-.017)*pondTime).rgb;
        float net=1.-smoothstep(.008,.047,abs(eddy.g-.51+.14*(wave.r-.5)));
        float pearl=smoothstep(.64,.76,ripple.b+.16*(eddy.b-.47));
        diffuseColor.rgb*=mix(vec3(.49,.71,.91),vec3(.92,1.09,.84),shelf);
        diffuseColor.rgb+=vec3(.171,.154,.052)*shelf+vec3(.037,.068,.073)*net*(.61+shelf);
        diffuseColor.rgb+=vec3(.76,.82,.69)*(foam*.62+edge*.36+pearl*.53);
      `);
    };
    function waterSheet(attr,index,x,z){
      const points=[],normals=[],depths=[],faces=[],mapped=new Int32Array(attr.count).fill(-1);
      for(let k=0;k<index.count;k+=3){
        const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2);
        if(min(attr.getY(a),attr.getY(b),attr.getY(c))>=-.27)continue;
        for(const id of [a,b,c]){
          if(mapped[id]===-1){
            mapped[id]=depths.length;
            points.push(attr.getX(id)-x-16,0,attr.getZ(id)-z-16);normals.push(0,1,0);
            depths.push(-.27-attr.getY(id));
          }
          faces.push(mapped[id]);
        }
      }
      const geo=new G.BufferGeometry();
      geo.setIndex(faces);
      geo.setAttribute('position',new G.Float32BufferAttribute(points,3));
      geo.setAttribute('normal',new G.Float32BufferAttribute(normals,3));
      geo.setAttribute('bedDepth',new G.Float32BufferAttribute(depths,1));
      return new G.Mesh(geo,shallows);
    }
    const herbs=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    const leaves=[T.sprig(0),T.sprig(1)];
    const distant=[T.sprig(0,true),T.sprig(1,true)];
    herbs.onBeforeCompile=s=>{
      s.uniforms.now=tide;s.uniforms.foot={value:visitor};
      s.vertexShader='uniform float now;uniform vec2 foot;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 q=instanceMatrix[3].xz;
        vec2 delta=q-foot;
        float touch=1.-smoothstep(.12,.89,length(delta));
        transformed.xz+=position.y*(delta*touch*1.2+vec2(.13,.04)*sin(now*2.6+q.y+q.x*.6));
        transformed.y*=1.-.53*touch;
      `);
    };
    const visitor=new G.Vector2(),tmp=new G.Object3D();
    const rushes=stands(scene,game,mobile,tide,visitor);
    function scatter(a){
      const rand=W.random(a.x,a.z,935),lists=[[],[]];
      for(let n=0;n<(mobile?47:88);n++){
        const u=a.x+rand()*32,v=a.z+rand()*32;
        if(W.riddles.some(p=>hypot(u-p.x,v-p.z)<4.45)||T.land(u,v)<0||W.roadNet.on(u,v,.58))continue;
        for(let j=0;j<4;j++){
          const x=u+sin(j*2.4)*rand(),z=v+cos(j*2.4)*rand(),h=kit.groundAt(x,z);
          if(W.reserve(x,z,.2))continue;
          const b=W.inTown(x,z);
          if(h<-.13||W.onArch(x,z)||W.refuge(x,z,-4.28)||b&&(b.buildings.some(q=>T.inside(q,x,z,1.18))||W.road(b,x,z)<1.62||b.stops.some(o=>T.dist(o,{x,z})<4)))continue;
          tmp.position.set(x,h-.03,z);tmp.rotation.y=rand()*6.28;tmp.scale.setScalar(.74+rand()*1.41);tmp.updateMatrix();
          lists[n%5===1&&j<2?1:0].push(tmp.matrix.clone());
        }
      }
      a.cover=lists.map((arr,k)=>{
        const mesh=new G.InstancedMesh(leaves[k],herbs,arr.length);
        arr.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
        T.patchBounds(mesh);mesh.userData.sprig=k;
        mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);return mesh;
      });
      rushes.seed(a);
    }
    function inlet(x,z){
      if(W.yards.at(x+16,z+16,19)?.wet)return true;
      const pool=W.skyRoutes.race;
      if(abs(pool.x-x-16)<21&&abs(pool.z-z-16)<21)return true;
      if(W.front.at(x+16,z+16,39)?.water)return true;
      if(W.trailLocal(x+16,z+16).some(p=>p.kind==='spring'&&abs(p.x-x-16)<22&&abs(p.z-z-16)<24))return true;
      const p=W.passAt(x+16,z+16);
      return p?.water&&abs(x+16-p.x)<=32&&abs(z+23-p.z)<=32;
    }
    function vertex(x,z,fine,u,v){
      let y=T.land(u,v);
      if(fine){
        if(!Number.isInteger(u)&&(v===z||v===z+32)&&!inlet(x,v===z?z-32:z+32))
          y=(T.land(u-.5,v)+T.land(u+.5,v))*.5;
        if(!Number.isInteger(v)&&(u===x||u===x+32)&&!inlet(u===x?x-32:x+32,z))
          y=(T.land(u,v-.5)+T.land(u,v+.5))*.5;
      }
      return Math.fround(y);
    }
    function add(x,z){
      // Only refine the banks of narrow channels and pools. At the outer
      // seam interpolate extra vertices on the neighbouring one-metre edge.
      const fine=inlet(x,z),size=fine?64:32,row=size+1;
      const geo=new G.PlaneGeometry(32,32,size,size).rotateX(-PI/2).translate(x+16,0,z+16);
      const attr=geo.attributes.position;
      let low=Infinity;
      for(let n=0;n<attr.count;n++){
        const u=attr.getX(n),v=attr.getZ(n);
        const y=vertex(x,z,fine,u,v);
        attr.setY(n,y);low=min(low,y);
      }
      geo.computeVertexNormals();
      // Shared, centred samples prevent a grid in the grazing sun.
      const normal=geo.attributes.normal,v=new G.Vector3();
      for(let n=0;n<attr.count;n++){
        if(n%row!==0&&n%row!==size&&n>=row&&n<row*size)continue;
        const u=attr.getX(n),w=attr.getZ(n);
        v.set(T.land(u-1,w)-T.land(u+1,w),2,T.land(u,w-1)-T.land(u,w+1)).normalize();
        normal.setXYZ(n,v.x,v.y,v.z);
      }
      const ground=new G.Mesh(geo,surface);ground.receiveShadow=true;scene.add(ground);
      let water;
      if(low<-.27){
        water=W.front.at(x+16,z+16,52)?.water?waterSheet(attr,geo.index,x,z):new G.Mesh(plane,lake);
        water.position.set(x+16,-.27,z+16);water.receiveShadow=true;scene.add(water);
      }
      return {x,z,ground,water,size};
    }
    // Interpolate the triangle actually rendered under an anchor. A sample
    // of the analytic terrain can be well above a coarse triangle on a ridge.
    kit.groundAt=(x,z)=>{
      const cx=W.ix(x),cz=W.iz(z),a=chunks.get(W.code(cx,cz));
      if(!a&&cx>=0&&cx<3&&cz>=0&&cz<2)return T.land(x,z);
      // Distant landmarks are sometimes requested before the terrain tile.
      // Reproduce its exact diagonal and stitched border even on a cold load.
      const left=W.originX(cx),back=W.originZ(cz),size=a?.size??(inlet(left,back)?64:32);
      const u=(x-left)*size/32,v=(z-back)*size/32,i=Math.floor(u),j=Math.floor(v);
      const w=size+1,k=j*w+i,dx=u-i,dz=v-j,h=a?.ground.geometry.attributes.position;
      const sample=(du,dv)=>h?h.getY(k+du+w*dv):
        vertex(left,back,size===64,left+(i+du)*32/size,back+(j+dv)*32/size);
      const b=sample(1,0),c=sample(0,1);
      return dx+dz<=1?sample(0,0)*(1-dx-dz)+b*dx+c*dz:
        sample(1,1)*(dx+dz-1)+b*(1-dz)+c*(1-dx);
    };
    kit.seat=(x,z,r)=>{
      const level=kit.groundAt(x,z);
      if(!r)return level;
      const low=min(level,kit.groundAt(x-r,z),kit.groundAt(x+r,z),
        kit.groundAt(x,z-r),kit.groundAt(x,z+r));
      return level-min(.52*r,.83*(level-low));
    };
    let lastX,lastZ,lastRadius;
    const pending=[],quality=game.quality;
    return (p,t)=>{
      for(let k=0;k<4;k++){
        const a=game.beak.field[k],v=poolFish.value[k];
        if(!a||a.dry||a.caught||a.hiddenUntil>game.time)v.x=10000;
        else v.set(a.x,a.z,sin(a.yaw),cos(a.yaw));
      }
      tide.value=t%2048;rushes.update();visitor.set(p.x,p.z);
      const ci=W.ix(p.x),cj=W.iz(p.z),far=mobile||quality.tier===2?2:3;
      if(ci!==lastX||cj!==lastZ||lastRadius!==far){
        lastX=ci;lastZ=cj;lastRadius=far;
        const keep=new Set();
        pending.length=0;
        for(let i=ci-far;i<=ci+far;i++)for(let j=cj-far;j<=cj+far;j++){
          if(i>=0&&i<3&&j>=0&&j<2)continue;
          const id=W.code(i,j);keep.add(id);
          // Never defer the floor under the goose or any adjacent tile.
          // A second jump invalidates the old distant work immediately.
          if(abs(i-ci)<=1&&abs(j-cj)<=1){
            if(!chunks.has(id))chunks.set(id,add(W.originX(i),W.originZ(j)));
            const a=chunks.get(id);
            if(!a.cover)scatter(a);
          }else if(!chunks.has(id)){
            const x=W.originX(i),z=W.originZ(j);
            pending.push({id,x,z,d:hypot(x+16-p.x,z+16-p.z)});
          }
        }
        for(const [key,a] of chunks)if(!keep.has(key)){
          scene.remove(a.ground);a.ground.geometry.dispose();
          if(a.water){scene.remove(a.water);if(a.water.geometry!==plane)a.water.geometry.dispose();}
          if(a.cover)for(const m of a.cover){scene.remove(m);m.dispose();}
          chunks.delete(key);
        }
        pending.sort((a,b)=>b.d-a.d);
      }
      for(let i=0;i<quality.upload&&pending.length;i++){
        const {id,x,z}=pending.pop();
        chunks.set(id,add(x,z));
      }
      quality.tiles=chunks.size;quality.pending=pending.length;
      // The water sheet spans several tiles. Move every tile of this basin
      // together, including the fringe where a tile centre lies on dry land.
      for(const a of chunks.values())if(a.water){
        const q=a.water.position,lake=W.ways[7],marsh=W.ways[6];
        const owner=[lake,marsh].find(b=>abs(q.x-b.x)<38&&abs(q.z-b.z+8)<39);
        if(owner)q.y=game.nature.level(owner.x,owner.z);
      }
      const diving=game.life.dive>0&&T.dist(p,W.ways[7])<25;
      if(lake.transparent!==diving){
        lake.transparent=diving;lake.opacity=diving?.49:1;lake.needsUpdate=true;
      }
      for(const a of chunks.values())if(a.cover){
        const d=hypot(a.x+16-p.x,a.z+16-p.z);
        for(const m of a.cover){
          m.visible=d<(mobile?29:37)*Math.sqrt(quality.density);
          const k=m.userData.sprig;
          if(k!==undefined)m.geometry=(d>24*quality.density?distant:leaves)[k];
        }
      }
    };
  }

  function workshop(spawn,game){
    const paints=new Map(),boxes=new Map();
    const globe=new G.SphereGeometry(1,16,11),bar=new G.CylinderGeometry(1,1,1,12);
    const ring=new G.TorusGeometry(1,.064,6,28),stone=T.pebble();
    const taper=new G.CylinderGeometry(.64,1,1,16);
    const up=new G.Vector3(0,1,0),uv=new G.Vector3();
    function node(parent,x=0,y=0,z=0){
      const o=new G.Group();o.position.set(x,y,z);if(parent)parent.add(o);return o;
    }
    function mesh(o,geo,c,x,y,z,w,h,d){
      if(!paints.has(c))paints.set(c,new G.MeshLambertMaterial({color:color(c)}));
      const m=new G.Mesh(geo,paints.get(c));m.castShadow=m.receiveShadow=true;
      m.position.set(x,y,z);m.scale.set(w,h,d);o.add(m);return m;
    }
    const ball=(o,c,x,y,z,w,h=w,d=w)=>mesh(o,globe,c,x,y,z,w,h,d);
    const pole=(o,c,x,y,z,w,h)=>mesh(o,bar,c,x,y,z,w,h,w);
    function box(o,c,x,y,z,w,h,d){
      const id=[w,h,d].join(',');
      if(!boxes.has(id))boxes.set(id,T.roundBlock(w,h,d,min(.045,w*.22,h*.22,d*.22)));
      return mesh(o,boxes.get(id),c,x,y,z,1,1,1);
    }
    function hoop(o,c,y,r){const m=mesh(o,ring,c,0,y,0,r,r,r);m.rotation.x=PI/2;return m;}
    function tie(m,a,b){
      uv.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.y=uv.length();m.quaternion.setFromUnitVectors(up,uv.normalize());
    }
    function cord(o,a,b,w=.016,c=dark){
      const m=pole(o,c,0,0,0,w,1);tie(m,new G.Vector3(...a),new G.Vector3(...b));return m;
    }
    function prop(o,name,x,y,z,size){
      const m=spawn(name);o.add(m);m.position.set(x,y,z);m.scale.multiplyScalar(size);return m;
    }
    function feather(o,c){
      ball(o,c,0,.015,0,.12,.049,.33).rotation.z=-.25;
      ball(o,cream,0,.056,-.038,.017,.017,.337);ball(o,c,.062,0,.14,.093,.028,.186).rotation.y=.29;
    }
    function wheel(o,x,y,z,r){
      const m=node(o,x,y,z);m.rotation.z=PI/2;
      pole(m,dark,0,0,0,r,.137);pole(m,wood,0,0,0,r*.78,.14);pole(m,gold,0,0,0,r*.28,.18);
    }
    function blades(o,y,r,c){
      const spinner=node(o,0,y,.44);spinner.name='fan';spinner.scale.setScalar(r);
      for(let i=0;i<4;i++){
        const blade=node(spinner);blade.rotation.z=i*PI/2;
        box(blade,wood,0,.76,0,.074,1.54,.085);
        game.weave.panel(blade,.138,1.45,-.04,.299,1.07,cream,'stripe',c);
      }
      ball(spinner,gold,0,0,.08,.17,.17,.14);return spinner;
    }
    // Individual curved fabric gores, rigging and a suspended wicker basket.
    const silk=new G.LatheGeometry([
      [.047,-.891],[.246,-.852],[.35,-.721],[.56,-.473],[.724,-.183],[.782,.101],
      [.751,.371],[.645,.624],[.451,.785],[.225,.866],[.015,.894]
    ].map(([x,y])=>new G.Vector2(x,y)),6,0,PI/6);
    const rib=silk.attributes.position;
    for(let j=0;j<rib.count;j++){
      const l=1+.042*sin(PI*(j/11|0)/6);
      rib.setXYZ(j,rib.getX(j)*l,rib.getY(j),rib.getZ(j)*l);
    }
    silk.computeVertexNormals();
    function lantern(o,c){
      const hull=node(o,0,2.17,0);hull.name='hull';
      for(let j=0;j<12;j++){
        const a=j*PI/6,m=node(hull);m.rotation.y=a;
        mesh(m,silk,j%2?cream:c,0,0,0,1,1,1);
        cord(o,[.21*sin(a),.78,.21*cos(a)],[.547*sin(a),1.655,.547*cos(a)],.011);
        if(j%2===0)ball(m,gold,0,-.412,.623,.046,.065,.046);
      }
      ball(hull,c,0,0,0,.57,.78,.57);
      hoop(hull,gold,-.517,.552);pole(hull,wood,0,-.85,0,.272,.116);
      hoop(hull,cream,-.79,.289);ball(hull,gold,0,.87,0,.146,.086,.146);
      pole(o,wood,0,.577,0,.314,.442);
      for(let i=0;i<4;i++)hoop(o,i===3?cream:gold,.4+.119*i,.319);
      for(const s of [-1,1])ball(o,cream,.31*s,.52,.149,.092,.163,.105);
      pole(o,dark,0,.146,0,.381,.32);ball(o,gold,0,1,0,.116,.239,.116).name='light';
    }
    function monument(o,i,c){
      const b=node(o);b.scale.setScalar(1.21);
      for(const s of [-1,1]){
        pole(b,dark,s*1.1,1.76,0,.177,4.42);pole(b,gold,s*1.1,3.67,0,.211,.17);
        mesh(b,stone,0x978880,s*1.1,-.09,0,.74,.53,.79);
        box(b,c,s*1.1,2.48,.21,.47,1.57,.07);
        box(b,cream,s*1.1,1.89,.25,.46,.094,.024);
      }
      box(b,wood,0,3.57,0,3.31,.32,.85);box(b,gold,0,3.35,0,3.06,.115,.66);
      for(const s of [-1,1]){
        box(b,teal,0,4.12,s*.38,3.64,.17,1.14).rotation.x=s*.54;
        box(b,0x3e8277,0,3.84,s*.849,3.77,.125,.13);
        for(let j=-5;j<=5;j++){
          box(b,0x337569,j*.329,4.19,s*.417,.062,.092,1.12).rotation.x=s*.54;
        }
        box(b,wood,s*.878,3.012,0,.149,.986,.163).rotation.z=-s*.72;
        ball(b,gold,s*1.87,3.842,.83,.095);
        pole(b,cream,s*1.539,3.031,.06,.012,.94);
        ball(b,c,s*1.539,2.61,.06,.143,.217,.143);
        ball(b,gold,s*1.539,2.43,.06,.061,.087,.061);
        prop(b,'Verge',s*1.55,-.01,.38,1.23);
        prop(b,'Posy',s*1.908,.01,-.18,1.47);
        prop(b,'Hedge',s*3.75,-.038,-1.19,.96);
        prop(b,'Verge',s*2.93,-.021,-.88,1.51);
      }
      box(b,0x284e45,0,4.44,0,3.852,.192,.21);
      for(let j=-2;j<4;j++){
        for(const s of [-1,1]){
          const tint=[0xc5a17a,0xc9a880,0xdda96b,0xd6ad82,0xb89e73,0xc8a87f][j+2];
          box(b,i===6?0xb7c6cb:tint,s*.474,-.016,j*.828,.92,.097,.799).rotation.y=.014*sin(j);
        }
      }
      // Familiar objects tell the story of each stop from walking height.
      const props=[
        ['Crate','Hay'],['MailboxRoot','Parcel'],['Basket','Rush'],['Hay','Sheep'],
        ['Crate','Lantern'],['Hollow','Mushroom'],['Lantern','Lantern'],['Posy','Kite']
      ][i];
      for(let j=0;j<2;j++){
        const m=prop(b,props[j],(j?1:-1)*2.79,.013,-1.45,1);
        m.rotation.y=j?-.63:.49;
      }
      pole(b,wood,0,2.81,0,.055,1.32);
      ball(b,cream,0,2.19,0,.462,.61,.462).name='light';hoop(b,gold,2.15,.482);
      const crown=node(b,0,4.39,0);
      if(i===0)blades(crown,1.45,1.39,c);
      if(i===1){box(crown,red,0,.95,0,2.36,1.43,.68);prop(crown,'PropLetter',0,.88,.46,2.86);}
      if(i===2)for(let j=-2;j<=2;j++)ball(crown,cream,j*.58,1.64-abs(j)*.58,0,.29,.57,.29);
      if(i===3)prop(crown,'Bell',0,.14,0,3.45);
      if(i===4)for(let j=-2;j<=2;j++)mesh(crown,stone,0xd99150,j*.56,.8-abs(j)*.34,0,.47,1.73-abs(j)*.38,.7).rotation.z=-j*.27;
      if(i===5)prop(crown,'TreeFir',0,0,0,.8);
      if(i===6){
        mesh(crown,taper,cream,0,1.54,0,.861,3.45,.861);
        pole(crown,c,0,2.92,0,.93,.15);ball(crown,gold,0,3.57,0,.56);
        mesh(crown,taper,teal,0,4.29,0,.87,.52,.87);
      }
      if(i===7){
        const dial=mesh(crown,ring,gold,0,1.37,0,1.67,1.67,1.67);dial.name='dial';
        for(let j=0;j<8;j++)ball(dial,j%2?cream:c,cos(j*PI/4),sin(j*PI/4),0,.111);
        ball(crown,c,0,1.37,0,.864);box(crown,cream,0,1.73,.91,.086,.9,.055);
      }
    }

    // The Blender exporter rotates +Z up to +Y up. The complete front
    // and shell share an origin so the same joints work at all street angles.
    function building(kind,i){
      const key=W.styles[i],o=node();
      if(kind.startsWith('Watch')){
        prop(o,kind,0,0,0,1);
        if(kind==='WatchMill')o.userData.sails=prop(o,'Rotor',0,4.571,2.469,1);
        return o;
      }
      prop(o,'Hall'+key,0,0,0,1);
      if(kind==='Workshop'||kind==='PorchLog'){
        const crown=prop(o,'Crown'+key,0,0,0,1);
        if(kind==='PorchLog'&&i!==2)crown.rotation.y=PI;
      }
      if(kind!=='PorchRose')prop(o,W.towns[i].deck?'DoorDeck':'DoorPavers',0,0,0,1);
      if(kind==='Workshop'){
        prop(o,'Shop'+key,0,0,0,1);
        const trim=o.children.length;
        if(i!==4)prop(o,'Goods'+key,0,0,0,1);
        prop(o,'Crest'+key,-.98,3.174,3.239,.883);
        o.userData.trim=o.children.slice(trim);
      }else prop(o,kind,0,0,0,1);
      const life=node(o);
      // Roof run-off drains into a kitchen pot. A lit room behind the
      // crossbars gets a row of silhouettes on the deep window ledge.
      const side=i%2?1:-1;
      pole(life,0x6a6961,side*2.746,1.79,2.19,.071,3.01);
      cord(life,[side*2.746,.44,2.19],[side*2.746,.28,2.46],.072,0x6a6961);
      mesh(life,taper,0xa45638,side*2.746,.17,2.48,.31,.36,.31);
      for(const s of [-1,1]){
        const nook=node(life,3.097*s,1.129,.903);
        nook.rotation.y=s*PI/2;
        box(nook,0x9e623f,0,0,0,1.32,.082,.31);
        for(let j=0;j<3;j++){
          const x=.191*j-.423,h=.23+.068*((j+i)%3);
          box(nook,[0x9e5243,0x40787a,0xe2b86f][j],x,h/2+.047,0,.162,h,.157);
          box(nook,cream,x,.127,.081,.157,.029,.018);
        }
        ball(nook,0xd58049,.325,.178,.01,.133,.154,.139);
        for(const k of [-1,0,1])ball(nook,green,.324+.057*k,.39,.02,.048,.18,.06).rotation.z=-k*.59;
      }
      T.bakeScenery(life);(o.userData.trim??=[]).push(life);
      return o;
    }
    function resident(o,id,y,z=0){
      const m=T.animalModel(id);m.position.set(0,y,z);
      o.add(m);o.userData.resident=m;T.animalPose(m,0);
    }
    function build(kind,i){
      const o=node(),c=W.regions[i]?.color||red;
      switch(kind){
        case 'rock':mesh(o,stone,0x9b917e,0,.046,0,.75,.57,.64);ball(o,0x99b644,0,.36,0,.549,.156,.481);break;
        case 'launch':case 'lamp':lantern(o,kind==='launch'?red:c);break;
        case 'summit':monument(o,i,c);break;
        case 'fan':
          mesh(o,taper,cream,0,.926,0,.371,2.39,.371);
          pole(o,wood,0,1.92,0,.35,.18);pole(o,wood,0,.32,0,.404,.21);
          ball(o,c,0,2.12,0,.447,.391,.447);blades(o,1.98,.93,c);break;
        case 'echo':
          pole(o,dark,0,.423,0,.73,1.26);pole(o,wood,0,1.076,0,.698,.078);
          for(let j=0;j<8;j++){
            const a=j*PI*.25;
            pole(o,wood,.67*sin(a),.438,.67*cos(a),.14,1.16);
          }
          ball(o,0x382027,0,.594,.766,.35,.414,.127);
          resident(o,'pecker',1.12);break;
        case 'chime':
          for(const x of [-.88,.88])pole(o,wood,x,1.02,0,.107,2.8);
          box(o,dark,0,2.32,0,2.4,.173,.257);
          for(const x of [-.57,0,.57]){
            pole(o,gold,x,1.766,0,.019,1.21);prop(o,'Bell',x,.94+abs(x)*.4,0,.89);
            box(o,x===0?red:cream,x,.638+abs(x)*.4,0,.168,.48,.035);
          }
          break;
        case 'ball':{
          const fruit=node(o,0,.484,0);fruit.name='fruit';
          for(let j=0;j<6;j++){
            const a=j*PI/3;
            ball(fruit,j%2?0xf5692d:0xe95228,.17*cos(a),0,.17*sin(a),.335,.471,.335);
          }
          pole(fruit,dark,0,.498,0,.05,.258).rotation.z=.29;
          ball(fruit,green,.18,.546,0,.23,.051,.113).rotation.z=.4;
          break;
        }
        case 'cart':
          box(o,dark,0,.345,0,1.04,.148,1.24);
          for(const s of [-1,1]){
            wheel(o,s*.53,.293,0,.314);
            for(const y of [.451,.632]){
              box(o,wood,s*.447,y,0,.098,.165,1.21);
              box(o,0xc58343,0,y,s*.54,.878,.165,.09);
            }
            cord(o,[s*.429,.32,.45],[s*.23,.46,1.03],.043,wood);
          }
          prop(o,'Posy',0,.56,.16,1.01);prop(o,'Posy',.04,.51,-.26,.97);
          box(o,c,0,.576,.595,.47,.298,.057);break;
        case 'goal':
          for(let n=0;n<14;n++){
            const a=n*PI/7;
            ball(o,n%2?gold:cream,cos(a),.11,sin(a),.172,.124,.172);
          }
          pole(o,wood,0,.641,-1,.037,1.83);box(o,c,.263,1.38,-1,.54,.36,.049);
          box(o,cream,.269,1.38,-.955,.229,.076,.029);break;
        case 'nest':
          for(let j=0;j<4;j++){
            const m=hoop(o,j%2?wood:dark,.107+j*.079,.48+j*.087);m.rotation.z=.058*sin(j);
          }
          ball(o,0xbb893a,0,.178,0,.711,.176,.711);resident(o,'grouse',.29,-.32);break;
        case 'egg':ball(o,cream,0,.211,0,.17,.233,.17);ball(o,0xf1ae52,0,.23,.157,.045,.052,.024);break;
        case 'stars':{
          pole(o,dark,0,.759,0,.113,2.23);
          pole(o,wood,0,.169,0,.53,.37);
          mesh(o,ring,teal,0,1.82,0,1.13,1.13,1.13);
          const hand=node(o,0,1.82,.12);hand.name='hand';
          box(hand,wood,0,.45,0,.071,1.02,.091);
          ball(hand,cream,0,1.023,0,.212);
          for(let i=0;i<3;i++){
            const star=box(o,gold,(i-1)*.529,2.91-abs(i-1)*.125,.297,.278,.278,.104);
            star.rotation.z=.785;star.name='star'+i;
          }
          break;
        }
        case 'pond':
          for(let j=0;j<6;j++)ball(o,green,.53*cos(j*1.04),.032,.53*sin(j*1.04),.38,.061,.39);
          ball(o,cream,0,.39,0,.279);hoop(o,cream,.06,1.19);break;
        case 'spring':
          // The breeze lifts a few leaves. No rotating launcher on the path.
          for(let n=0;n<5;n++){
            const a=n*2.4;
            ball(o,n%2?0xe2af53:0xb0c557,.51*sin(a),.31*n+.09,.51*cos(a),.051,.015,.145).rotation.set(.52,a,.25);
          }
          break;
        case 'plume':feather(o,gold);break;
        case 'beacon':{
          const halo=mesh(o,ring,gold,0,0,0,.54,.54,.54);
          halo.material=halo.material.clone();halo.material.emissive.setHex(0xefa31b);
          for(let n=0;n<4;n++){
            ball(o,cream,.48*sin(n*PI/2),.48*cos(n*PI/2),0,.105);
          }
          break;
        }
        case 'trail':ball(o,0x917543,0,0,0,.094,.018,.115);break;
        case 'friend':return T.animalModel(T.wildlife.perches[i]);
        case 'rope':pole(o,cream,0,0,0,.031,1);break;
        default:return spawn(kind);
      }
      for(const n of ['fan','fruit','dial','light','hull'])o.userData[n]=o.getObjectByName(n);
      return o;
    }
    return {build,building,tie,mesh,ball,box,node,hoop,pole,prop,cord,taper,ring,stone,bar};
  }
  T.highlands=function(scene,game,spawn,mobile,surface,part){
    const kit=workshop(spawn,game),draw=landTiles(scene,mobile,surface,game,kit),{build,tie}=kit;
    kit.canopy=canopy;
    const outposts=T.outpostView(scene,kit,game,mobile);
    const skyView=T.aerialView(scene,kit,game,mobile);
    const roadside=T.roadside(scene,kit,mobile);
    const horizon=T.horizon(scene,kit,game,mobile);
    const wonders=T.wonderView(scene,kit,game,mobile);
    const drawRoad=T.roadView(scene,game,kit,part);
    const ruins=T.exploreView(scene,game,kit,mobile,part);
    const passes=T.wayView(scene,game,kit,mobile);
    const paths=T.trailView(scene,game,kit,mobile);
    const season=T.seasonView(scene,game,kit,mobile);
    const haven=T.havenView(scene,game,kit,part,mobile);
    const district=T.districtView(scene,game,kit,mobile);
    function variety(model,x,z,zone){
      const seed=abs(sin(x*72.187+z*13.18));
      if(model==='rock')return 'Stratum'+(zone===6?2:seed>.63?1:0);
      if(model==='Lantern')return 'Beacon'+W.styles[zone];
      return model.startsWith('Tree')?model+(seed<.39?'Young':seed>.913?'Elder':''):model;
    }
    const e=game.trip,g=game.goose,pools=new Map(),a=new G.Vector3(),b=new G.Vector3();
    let veil,u,v,p;
    function take(kind,x,z,y=0,size=1,yaw=0,region=-1,footprint=size){
      const key=kind+region;
      if(!pools.has(key))pools.set(key,{used:0,list:[]});
      const pool=pools.get(key),n=pool.used++;
      const tall=/^(Tree|summit|fan|lamp|launch|chime|Watch|Porch|Workshop|Lantern|Beacon)/.test(kind);
      if(!pool.list[n]){
        const obj=/^(Watch|Porch|Workshop)/.test(kind)?kit.building(kind,region):build(kind,region);
        if(tall)obj.traverse(m=>m.layers.set(2));
        if(mobile&&/^(Tree|Hedge)/.test(kind))obj.userData.grove=kind.startsWith('Tree')?6.8:1.9;
        scene.add(obj);pool.list.push({obj,base:obj.scale.clone()});
      }
      const {obj,base}=pool.list[n];
      if(obj.position.x!==x||obj.position.z!==z||obj.userData.level==null){
        const r=kind.startsWith('Stratum')?.59:/^(Tree|Hedge)/.test(kind)?.37:/^(Beacon|lamp|Fence|Post)/.test(kind)?.14:0;
        obj.userData.level=r||/^(rock|Hay|Lantern|Crate|Posy|Verge|Mushroom|Rush|Basket)/.test(kind)?
          kit.seat(x,z,r*footprint):T.floor(x,z);
      }
      obj.visible=true;obj.position.set(x,obj.userData.level+y,z);
      obj.rotation.set(0,yaw,0);obj.scale.copy(base).multiplyScalar(size);
      if(tall){
        const dx=x-p.x,dz=z-p.z,side=abs(dx*u-dz*v),along=dx*v+dz*u;
        veil=max(veil,(1-T.smooth(1.29*size,3.5*size,side))*T.smooth(-.78,.61,along)*(1-T.smooth(9,15,along)));
      }
      return obj;
    }
    // Colour the leaf vertices, keeping the baked shading and bark intact.
    // Every copy of a tree type in a region shares the same colour buffer.
    const woods=new Map();
    function canopy(o,zone,coat=zone===6?4:0){
      o.traverse(m=>{
        if(!m.isMesh)return;
        const source=m.userData.baseGeo??(m.userData.baseGeo=m.geometry);
        if(!coat&&![1,3,4,6,7].includes(zone)){m.geometry=source;return;}
        const key=source.id+'/'+zone+'/'+coat;
        if(!woods.has(key)){
          const geo=source.clone(),{color:rgb,finish}=geo.attributes;
          if(!rgb||!finish)return;
          for(let i=0;i<rgb.count;i++){
            if(finish.getX(i)!==6)continue;
            const k=.049+rgb.getY(i),a=rgb.getX(i);
            if(zone===1)rgb.setXYZ(i,1.99*k,.14*k+.69*a,.078*k);
            if(zone===3)rgb.setXYZ(i,.89*k,.95*k,.151*k);
            if(zone===4)rgb.setXYZ(i,.47*k,.77*k,.35*k);

            if(zone===7)rgb.setXYZ(i,.42*k,.95*k,1.22*k);
            if(coat){
              const u=coat*.25*(source.userData.fir?source.attributes.uv.getY(i):1),v=1-u;
              if(source.userData.fir){
                const ice=.71+.23*k;
                rgb.setXYZ(i,v*rgb.getX(i)+u*ice*.82,v*rgb.getY(i)+u*ice*.97,v*rgb.getZ(i)+u*ice*1.1);
                continue;
              }
              rgb.setXYZ(i,v*rgb.getX(i)+u*1.15*k,v*rgb.getY(i)+u*1.63*k,v*rgb.getZ(i)+u*1.88*k);
            }
          }
          woods.set(key,geo);
        }
        m.geometry=woods.get(key);
      });
    }
    const trees=[],shrubs=[];
    let lx,lz,treeMax=mobile?24:43;
    function seeds(){
      if(lx!==undefined&&hypot(lx-p.x,lz-p.z)<3.9)return;
      lx=p.x;lz=p.z;trees.length=0;shrubs.length=0;
      for(let i=W.ix(lx-58);i<=W.ix(lx+58);i++)for(let j=W.iz(lz-58);j<=W.iz(lz+58);j++){
        for(const q of W.cell(i,j).props){
          const shrine=game.stories.snow.pass;
          if(abs(q.x-shrine.x)<3.4&&abs(q.z-shrine.z+16.5)<3.25)continue;
          const d=T.dist(q,p);if(d>(q.model.startsWith('Tree')?57:27))continue;
          (q.model.startsWith('Tree')?trees:shrubs).push({q,d});
        }
      }
      trees.sort((a,b)=>a.d-b.d);shrubs.sort((a,b)=>a.d-b.d);
    }
    return function update(point,time,range){
      p=point;veil=0;u=cos(p.yaw);v=sin(p.yaw);
      draw(p,time);seeds();season(time);haven(time);
      e.canopy=0;
      for(let j=0;j<Math.min(9,trees.length);j++)e.canopy+=1-T.smooth(3,10,T.dist(p,trees[j].q));
      for(const pool of pools.values())pool.used=0;
      for(const list of [trees,shrubs]){
        const limit=Math.round((list===trees?treeMax:mobile?21:43)*game.quality.density);
        for(let j=0;j<min(list.length,limit);j++){
          const {q}=list[j],{model,x,z,size,yaw}=q,d=T.dist(q,p);
          const tree=list===trees,far=tree?min(range+14,52):22*Math.sqrt(game.quality.density);
          if(d>far)continue;
          const scale=size*(1-T.smooth(far-6,far,d)),hit=1-T.smooth(.32,1.62,d);
          const o=take(variety(model,x,z,q.zone??W.sector(x,z)),x,z,tree?-.157:-.035,scale,yaw,-1,size);
          if(tree){
            const zone=q.zone??W.sector(x,z);
            const bare=game.nature.bare&&T.dist(q,game.nature.bare)<.05;
            const coat=bare?0:Math.round((3+game.nature.snow)*W.climate(x,z,6)),season=zone+8*coat;
            if(season!==o.userData.season){canopy(o,zone,coat);o.userData.season=season;}
            if(coat&&!bare)o.scale.y*=1-.073*game.nature.snow;
            o.rotation.z+=game.nature.gale*(.054+.031*sin(x+time*4));
            if(e.road.impact&&e.road.tree&&T.dist(e.road.tree,o.position)<.01)o.rotation.z=.19*sin(e.road.impact*23)*e.road.impact;
            else if(g.honk>0&&d<3)o.rotation.z=.039*sin(g.honk*19)*g.honk;
          }else{
            o.rotation.z=.031*sin(x+time*2)+hit*T.clamp(.27*(x-p.x),-.25,.25);
            o.scale.y*=1-.31*hit;
          }
        }
      }
      const districtPlan=W.inTown(p.x,p.z,43);
      if(districtPlan){
        for(const house of districtPlan.houses){
          const d=T.dist(house,p),far=mobile?43:57;
          if(d>=far)continue;
          const m=take(house.model,house.x,house.z,0,house.size,house.yaw,districtPlan.i);
          if(m.userData.sails)m.userData.sails.rotation.z=time*.69;
          if(!m.userData.court){
            const yard=T.houseYard(kit,m,house.model,districtPlan.i,house.model==='Workshop'?-1:1);
            yard.traverse(q=>q.layers.set(2));m.userData.court=yard;
          }
          m.userData.court.visible=d<(mobile?26:38);
          if(m.userData.trim){
            const detail=d<(mobile?26:37)*game.quality.density*min(1,32/range);
            for(const part of m.userData.trim)part.visible=detail;
          }
        }
        for(const q of districtPlan.props){
          const d=T.dist(q,p),tree=q.model.startsWith('Tree'),far=tree?41:mobile?19:26;
          if(d>=far)continue;
          const o=take(variety(q.model,q.x,q.z,districtPlan.i),q.x,q.z,tree?-.14:0,q.size*(1-T.smooth(far-4,far,d)),q.yaw,-1,q.size);
          if(tree&&o.userData.season!==districtPlan.i){
            canopy(o,districtPlan.i);o.userData.season=districtPlan.i;
          }
          if(tree&&e.road.impact&&e.road.tree===q)o.rotation.z=.19*sin(e.road.impact*23)*e.road.impact;
          if(q.model==='Lantern'){
            if(!o.userData.glow)T.lamp(o);
            if(o.userData.glow)o.userData.glow.visible=game.life.clock>328;
          }
        }
      }
      const scatter=e.road.scatter,roost=e.road.roost;
      if(scatter>0&&roost){
        const k=2.57-scatter;
        for(const sign of [-1,1]){
          const yaw=roost.yaw+sign*.57,x=roost.x+sin(yaw)*k*3.72,z=roost.z+cos(yaw)*k*3.72;
          const bird=take('friend',x,z,roost.y+.64+2.1*k-T.floor(x,z),1-T.smooth(1.84,2.57,k),yaw,W.sector(roost.x,roost.z));
          T.animalPose(bird,k+.26*sign,1,0,0,T.smooth(1.44,2,k));
        }
      }
      horizon(p,time);
      veil=max(veil,wonders(p,time));
      roadside(p);outposts(p,time);skyView(p,time);
      drawRoad(p,time);
      veil=max(veil,ruins(p,time));
      veil=max(veil,passes(p,time));
      veil=max(veil,paths(p,time));
      veil=max(veil,district(p,time));
      for(const site of e.near){
        const {kind,x,z,i,id}=site,dist=T.dist(p,site),done=e.lit.has(id);
        if(site.haven||site.stop||site.pass||site.scenery||kind==='riddle')continue;
        if(dist>(e.post(site)?78:36))continue;
        const o=take(kind,x,z,0,kind==='lamp'?1.45:1,0,i);
        const {light,hull,fan,dial,resident}=o.userData;
        if(resident)T.animalPose(resident,time,0,max(0,sin(time*2.5))**6);
        if(e.detour===site){
          const dy=kind==='summit'?3.8:kind==='lamp'?4.96:kind==='fan'?4.16:3.03;
          const halo=take('beacon',x,z,dy+.17*sin(time*3),e.detour===site?1.4:.59,p.yaw);
          halo.rotation.z=.763*time;halo.rotation.x=-.41;
        }
        if(light){
          const amp=done?1.18:.807+.093*sin(time*2.1);
          if(kind==='summit')light.scale.set(.462*amp,.61*amp,.462*amp);
          else light.scale.set(.117*amp,.28*amp,.116*amp);
          if(!light.userData.lit){light.material=light.material.clone();light.userData.lit=true;}
          light.material.emissive.setHex(0xffa427);light.material.emissiveIntensity=done?1.24:.21;
        }
        if(hull){hull.rotation.z=.034*sin(time*1.81+x);hull.position.y=2.17+.057*sin(time*2.1+x);}
        if(fan)fan.rotation.z=time*(done?-2.2:-.49);
        if(dial)dial.rotation.z=time*.168;
        if(kind==='spring'){
          o.rotation.y=.92*time;
          o.children.forEach((m,k)=>{m.position.y=.12+(k*.29+time*.38)%1.55;m.scale.x=.052*sin(PI*(m.position.y-.12)/1.55);});
        }
      }
      for(const f of e.floats)if(!e.plumes.has(f.id)&&T.dist(f,p)<16){
        const m=take('plume',f.x,f.z,.29+.043*sin(time*2+f.x),.91*(1-T.smooth(10,16,T.dist(f,p))),f.z+.14*sin(time));m.rotation.x=-.41;
      }
      for(const k of e.tracks){
        const h=k.sign*.137;
        take('trail',k.x+h*cos(k.yaw),k.z-h*sin(k.yaw),.028,1-T.smooth(1.83,3.6,e.age-k.t),k.yaw);
      }
      for(const pool of pools.values())for(let i=pool.used;i<pool.list.length;i++)pool.list[i].obj.visible=false;
      return veil;
    };
  };
})(globalThis.Trail,THREE);
