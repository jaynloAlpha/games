(function(T){
  'use strict';
  T.bearing=-.236;
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
  T.rewardMotion=()=>!reduced.matches;
  const G=THREE, v=new G.Vector3();
  // Local reactions live in the same coordinate space as the thing that
  // changed. Both scenes reuse a single batch of small illuminated meshes.
  T.rewardView=function(scene,game,inside){
    const g=game.goose,c=game.cave,pi=Math.PI,{sin,cos}=Math;
    const marks=new G.InstancedMesh(new G.OctahedronGeometry(1),new G.MeshBasicMaterial(),40);
    marks.frustumCulled=false;marks.visible=false;scene.add(marks);
    const leaf=new G.Object3D(),palette=[0xffc34c,0xfff9cb,0x66eadd,0xff9174,0xaad55e,0xa8caff,0xfbd6ed,0xf6a340]
      .map(k=>new G.Color(k).convertSRGBToLinear());
    let count;
    function dab(x,y,z,sx,sy,sz,a,b,color){
      leaf.position.set(x,y,z);leaf.scale.set(sx,sy,sz);leaf.rotation.set(0,a,b,'YXZ');leaf.updateMatrix();
      marks.setMatrixAt(count,leaf.matrix);marks.setColorAt(count++,palette[color]);
    }
    return function animate(catchAt){
      count=0;marks.visible=false;
      const m=game.feedback?.active;
      if(!m||m.level<2)return;
      const t=m.age,u=t/m.duration;
      // Signals tied to a fixed mechanism keep playing at their source.
      // A personal flourish fades out as soon as control is taken back.
      const anchored=['gate','summit','road','ruin','picnic','partner'].includes(m.kind);
      const end=(1-T.smooth(.68,1,u))*(anchored?1:m.weight);
      if(end<.002)return;
      const y=inside?c.ground():game.trip.roof.y??game.map.floor(g.x,g.z);
      const h=game.trip.flight&&game.trip.roof.y==null?4.4:0;
      if(inside&&m.kind==='gate'){
        const glow=[2,0,4][m.zone],height=[1.7,1.14,5.8][m.zone];
        // The impulse follows the lock, both bridge halves or the new shoot.
        for(let j=0;j<26;j++){
          const v=j/25,age=t-v*1.11;
          if(age<0||age>.81)continue;
          const k=sin(age*pi/.81),d=j%2?1:-1;
          let x=m.x,z=m.z;
          if(!m.zone){x+=d*(.55+v*1.27);z+=4.55*(1-v);}
          else if(m.zone===1){x+=1.45*d;z+=(1-v)*(j%4<2?-3.6:3.6);}
          else{x+=d*(.75+.27*sin(v*pi*4));z+=2.3-4.6*v;}
          dab(x,height+k*.67,z,.053,.19*k,.09,0,d*k,glow);
        }
      }else if(m.kind==='summit'&&m.full){
        // Eight local beacon echoes. Match the bearings of the peaks from
        // the valley centre and ignite each on its own plucked note.
        const settle=T.rewardMotion()?1:0,base=game.map.floor(m.x,m.z);
        for(let j=0;j<8;j++){
          const peak=T.wild.summits[j],a=Math.atan2(peak.x,peak.z);
          const age=t-.23-j*.17;
          if(age<0)continue;
          const rise=T.smooth(0,.48,age),pulse=sin(pi*T.clamp(age/.4,0,1));
          const r=3.6+settle*(1.8*rise-.69+.38*sin(2.9*age));
          const x=m.x+r*sin(a),z=m.z+r*cos(a),high=base+1.54+settle*(rise*1.3+.1*sin(4*age));
          const size=(.28+.17*pulse)*end*T.smooth(0,.09,age);
          dab(x,high,z,size,size*1.58,size,a,0,j);
          dab(x,high,z,size*.22,size*2.64,size*.22,a,0,1);
          for(let i=1;i<=3;i++){
            const d=.35*i,k=size*(1-i*.21);
            dab(x-d*sin(a),high-.29*i,z-d*cos(a),k*.63,k*1.22,k*.63,a,.16,j%2?1:0);
          }
        }
      }else if(m.kind==='fish'||m.kind==='partner'){
        const friend=game.trip.towns.friend;
        const p=m.kind==='partner'&&friend?friend:g;
        for(let j=0;j<12;j++){
          const a=pi*j/6,r=.33+.68*u;
          const k=.064*end*sin(pi*T.clamp((t-.023*j)*1.85,0,1));
          if(k>0)dab(p.x+sin(a)*r,y+.38+8*k,p.z+cos(a)*r,k,1.7*k,k,a,.64,j%2?1:m.big?2:0);
        }
        if(catchAt&&m.kind==='fish'&&m.level>=3){
          for(let j=0;j<8;j++){
            const v=T.clamp((t-.57-.057*j)/.72,0,1);
            if(!v||v>=1)continue;
            const a=j*2.4,r=.44+v*.36,k=.052*sin(pi*v)*end;
            dab(catchAt.x+sin(a)*r,catchAt.y+.14+v*.57,catchAt.z+cos(a)*r,k,2*k,k,a,v*pi,m.rare?j%2:2);
          }
        }
      }else if(m.level>=3){
        const fixed=m.kind==='road'||m.kind==='ruin'||m.kind==='picnic';
        const point=fixed?m:g;
        const floor=inside?y:fixed?game.map.floor(point.x,point.z):y+h;
        const petals=m.kind==='sample'||m.kind==='picnic';
        const n=m.level===5?32:m.level===4?18:10;
        for(let j=0;j<n;j++){
          const v=(t-(j%8)*.066)/(m.duration*.82);
          if(v<=0||v>=1)continue;
          const crest=m.kind==='summit'||m.kind==='vista';
          const a=2*pi*j/n+(crest?2.81:petals?.94:.34)*v;
          const r=crest?1.17+v*6.2:petals?1.8+.44*sin(4*a):.72+1.37*v;
          const lift=crest?.14+1.75*v:.29+sin(v*pi)*(1.29+.28*sin(j*3));
          const k=(m.level===5?.106:.077)*sin(pi*v)*end;
          dab(point.x+sin(a)*r,floor+lift,point.z+cos(a)*r,k*(crest?5:1),k*(petals?2:1.37),k*.52,a,v*6+j,m.level===5?j%8:petals?4:j%2);
        }
      }
      if(count){marks.visible=true;marks.count=count;marks.instanceMatrix.needsUpdate=true;marks.instanceColor.needsUpdate=true;}
    };
  };
  // Track root translation instead of neck direction or the last simulation
  // substep. Integrate the moving target over dt so mixed frame times give
  // the same offset at a steady gait. Never feed foot lift into the camera.
  T.cameraFollow=function(){
    let prevX,prevZ,trailX=0,trailZ=0,aheadX=0,aheadZ=0;
    const aim={x:0,z:0,run:0};
    return function(g,dt,narrow,riding){
      const dx=g.x-prevX,dz=g.z-prevZ;
      if(!dt||prevX===undefined||Math.hypot(dx,dz)>1+34*dt){
        trailX=trailZ=aheadX=aheadZ=aim.run=0;
      }else{
        const k=-Math.expm1(-9.5*dt),lead=-Math.expm1(-5.5*dt);
        trailX=(1-k)*trailX-dx*k/(9.5*dt);
        trailZ=(1-k)*trailZ-dz*k/(9.5*dt);
        const speed=Math.hypot(dx,dz)/dt;
        const scale=riding?0:Math.min(1,6.35/Math.max(.01,speed))*(narrow?.102:.079)/dt;
        aheadX+=(dx*scale-aheadX)*lead;
        aheadZ+=(dz*scale-aheadZ)*lead;
        aim.run+=((riding?0:T.smooth(4.15,6.35,speed))-aim.run)*lead;
      }
      prevX=g.x;prevZ=g.z;
      aim.x=g.x+trailX+aheadX+.247;aim.z=g.z+trailZ+aheadZ-.91;
      return aim;
    };
  };
  async function view(canvas,game,progress){
    const quality=game.quality.configure({
      tablet:/iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,
      touch:matchMedia("(pointer:coarse)").matches,width:innerWidth,height:innerHeight
    });
    const low=quality.profile!=='pc';
    document.documentElement.dataset.device=quality.profile;
    const renderer=new G.WebGLRenderer({canvas,antialias:!low,alpha:false,powerPreference:'high-performance'});
    renderer.outputEncoding=G.sRGBEncoding;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=G.PCFSoftShadowMap;
    const scene=new G.Scene(),cam=new G.PerspectiveCamera(36,1,low?.42:.1,470);
    cam.layers.enable(2);
    scene.background=new G.Color(0xc6e2e4);
    scene.fog=new G.Fog(0xc6e2e4,14,43);
    const sun=new G.DirectionalLight(0xffefce,.83);
    sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048);
    Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:85});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.radius=2.8;sun.shadow.bias=-.00031;sun.shadow.normalBias=.018;
    const sky=new G.HemisphereLight(0xcde3ff,0xffd2b4,.75);scene.add(sun,sun.target,sky);
    const loader=new G.GLTFLoader();
    const [glb,ruins]=await Promise.all([loader.loadAsync('art/village.glb?v=ef017ee90f1199a7',progress),
      loader.loadAsync('art/grotto.glb?v=77fa3c08b8ce9f9f')]);
    const library=glb.scene;
    // The palette pass bakes all six trout materials into one vertex stream.
    // Keep the two enamel swatches so the eye and markings stay independent.
    const enamel={};
    library.getObjectByName('Trout').traverse(m=>{
      if(m.isMesh&&/^MatEnamel(Fish|Fin)$/.test(m.material.name))enamel[m.material.name]=m.material.color.clone();
    });
    const wool=[];
    library.getObjectByName('GooseRoot').traverse(m=>{
      if(m.isMesh&&m.material.name.startsWith('MatScarf'))wool.push(m.material.color.clone());
    });
    T.roofs.load(library);T.palette(library);
    const roof=game.trip.roof,cave=game.cave;
    if(roof.checkpoint){roof.restore(roof.checkpoint.x,roof.checkpoint.z,roof.checkpoint.level);delete roof.checkpoint;}
    const models=new Map();
    library.traverse(node=>{if(node.name&&!models.has(node.name))models.set(node.name,node);});
    for(const [age,name] of ['TreeFir','TreeFirYoung','TreeFirElder'].entries()){
      const fir=models.get(name+'Paint');
      if(fir)fir.geometry=T.firGeometry(age);
    }
    const keepsakePaint=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    for(const {shape} of T.caveRelics){
      const original=ruins.scene.getObjectByName(shape);
      const model=new G.Mesh(original.geometry,keepsakePaint);
      model.castShadow=model.receiveShadow=true;
      models.set(shape,model);
    }
    function spawn(name){
      const src=models.get(name);
      if(!src){
        const m=T.accessory(name);if(!m)throw new Error('Missing model '+name);
        if(name==='Kite')game.weave.kite(m);
        scene.add(m);return m;
      }
      const o=src.clone();o.position.set(0,0,0);scene.add(o);return o;
    }
    const {goose:g,npcs,items,sites}=game;
    const l=game.life,hero=spawn('GooseRoot');
    const part=name=>hero.getObjectByName('Goose'+name);
    const head=part('Head');
    game.frolic.head=head;
    game.weave=T.fabricView(game,scene);
    const land=T.landscape(scene,game,spawn,part);
    const street=T.streetWeather(scene,game,low);
    // The scarf wraps over the neck as well as the two moving ends.
    // Repaint just those vertices, retaining the folds and the original red.
    const cloth=[],dyes=[null,0x24aa83,0x2684d4,0xf6a324,0xa462c6,0xef6f22,0x46d2df].map(c=>c&&new G.Color(c).convertSRGBToLinear());
    hero.traverse(m=>{
      if(!m.isMesh||!m.geometry.attributes.color)return;
      const src=m.geometry.attributes.color,rows=[];
      for(let i=0;i<src.count;i++){
        const c=wool.find(a=>Math.abs(src.getX(i)-a.r)+Math.abs(src.getY(i)-a.g)+Math.abs(src.getZ(i)-a.b)<.0001);
        if(c)rows.push([i,c]);
      }
      if(!rows.length)return;
      m.geometry=m.geometry.clone();
      const colors=m.geometry.attributes.color;
      cloth.push(dye=>{
        for(const [i,c] of rows){
          const shade=c.r<.65?.48:1;
          if(!dye)colors.setXYZ(i,c.r,c.g,c.b);
          else colors.setXYZ(i,dye.r*shade,dye.g*shade,dye.b*shade);
        }
        colors.needsUpdate=true;
      });
    });
    let worn=0;
    const actors=npcs.map(n=>{
      const obj=spawn(n.key);if(n.key==='Kid')obj.scale.setScalar(.79);
      const bones=new Map();
      obj.traverse(node=>bones.set(node.name,node));
      const get=s=>bones.get(n.key+s);
      return {obj,get,startle:0,suspicion:0,hands:new G.Vector3(),left:get('ArmL'),right:get('ArmR')};
    });
    const props=Object.fromEntries(Object.values(items).map(it=>[it.id,spawn(it.model)]));
    props.letter.scale.multiplyScalar(1.4);props.hat.scale.setScalar(1.38);props.apple.scale.setScalar(1.25);
    game.weave.bind(props,part);
    const catchModel=spawn('Trout');catchModel.scale.multiplyScalar(.86);
    const troutSize=catchModel.scale.clone();
    const fishColors=[0xd5eeff,0xffaa78,0x6ac6ad,0xffc84b,0xd37830,0xfff5de,0xd582ff].map(c=>new G.Color(c).convertSRGBToLinear());
    const fins=[0x719ebe,0xed6545,0x488c87,0xff8431,0x884832,0x97e7ff,0x7049da].map(c=>new G.Color(c).convertSRGBToLinear());
    function troutCoats(obj){
      const coatings=[];
      obj.traverse(m=>{
        if(!m.isMesh)return;
        // Rotate around the bite, not the origin on the fish's belly.
        m.geometry=m.geometry.clone().translate(.043,-.168,0);
        const {color,position}=m.geometry.attributes,paint=new G.Color();
        const skin=[],tail=[];
        for(let i=0;i<color.count;i++){
          paint.fromBufferAttribute(color,i);
          const matches=a=>a&&Math.abs(a.r-paint.r)+Math.abs(a.g-paint.g)+Math.abs(a.b-paint.b)<.0001;
          if(matches(enamel.MatEnamelFish))skin.push(i);
          if(matches(enamel.MatEnamelFin))tail.push(i);
        }
        coatings.push(k=>{
          for(const i of skin){
            const v=T.smooth(-.13,.14,position.getY(i));
            paint.copy(fishColors[k]).lerp(fins[k],v*.56).multiplyScalar(.72+v*.28);
            color.setXYZ(i,paint.r,paint.g,paint.b);
          }
          for(const i of tail)color.setXYZ(i,fins[k].r,fins[k].g,fins[k].b);
          color.needsUpdate=true;
        });
      });
      return coatings;
    }
    const coatings=troutCoats(catchModel);
    game.troutCoats=troutCoats;
    let heldFish=null,roast=false;
    const flecks=new G.InstancedMesh(new G.OctahedronGeometry(1),new G.MeshBasicMaterial(),14);
    flecks.frustumCulled=false;scene.add(flecks);
    const fin=new G.Object3D(),pond=l.animals.filter(a=>a.key==='Minnow');
    function fishMarks(t){
      let n=0;
      for(const list of [pond,game.beak.field])for(const a of list){
        if(a.caught||a.hiddenUntil>game.time||T.dist(g,a)>12||!a.species&&!a.variant)continue;
        const k=a.scaleFish,dx=sin(a.yaw),dz=cos(a.yaw);
        const y=game.map.floor(a.x,a.z)+.024;
        fin.position.set(a.x-dx*.168*k,y,a.z-dz*.168*k);
        fin.rotation.set(0,a.yaw+.34*sin(a.stride),0);
        fin.scale.set(.096*k,.027,.153*k);
        fin.updateMatrix();flecks.setMatrixAt(n,fin.matrix);flecks.setColorAt(n++,fishColors[a.variant||a.species]);
        if(a.species===3){
          fin.scale.setScalar(.036+.023*sin(t*5));fin.position.set(a.x+.08,y+.084,a.z);
          fin.updateMatrix();flecks.setMatrixAt(n,fin.matrix);flecks.setColorAt(n++,fishColors[3]);
        }
      }
      flecks.visible=n>0;flecks.count=n;
      if(n){flecks.instanceMatrix.needsUpdate=true;flecks.instanceColor.needsUpdate=true;}
    }
    const gate=spawn('Rail');
    const birds=[],sheep=[];
    for(const id of T.wildlife.square){
      const bird=T.liveAnimal(id);scene.add(bird);birds.push(bird);sheep.push(spawn('Sheep'));
    }
    const flockParts=sheep.map(m=>{
      const get=k=>m.getObjectByName('Sheep'+k);
      return {head:get('Head'),tail:get('Tail'),feet:[0,1,2,3].map(j=>get('Foot'+j))};
    });
    const cameraProp=spawn('Camera'),mail=spawn('PropLetter'),hoe=spawn('Hoe');
    const tools=[cameraProp,mail,hoe,...['RollingPin','Posy','Bell','Nut','Trout','Cup','Kite'].map(spawn)];
    const carried=new Map(),{seat,meal}=game.neighbours;
    const mealTray=['Basket','Pie','Cup','Croissant'].map(spawn);
    function drawSupper(){
      const invited=meal.invite===meal.day&&meal.shared!==meal.day;
      const mealHere=(meal.delivered||invited)&&T.dist(g,seat)<20&&meal.shared!==meal.day;
      const y=game.map.floor(seat.x,seat.z);
      mealTray.forEach((o,j)=>{
        o.visible=mealHere&&(j===0||j===1||j===2&&invited||j===3&&meal.feast);
        if(!o.visible)return;
        o.position.set(seat.x+[0,0,.42,-.31][j],y+[.01,.38,.07,.41][j],seat.z+[0,-.04,.18,.12][j]);
        o.scale.setScalar([1.13,.68,.89,.63][j]);o.rotation.y=.44;
      });
    }
    const bell=spawn('Bell');bell.scale.setScalar(1.43);
    // The farmhouse pump and stone trough.
    function box(x,y,z,w,h,d,c){
      const m=new G.Mesh(T.roundBlock(w,h,d),new G.MeshLambertMaterial({color:new G.Color(c).convertSRGBToLinear()}));
      m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
    }
    const pump=sites.pump;
    spawn('Pump').position.set(pump.x,0,pump.z);
    const gatePost=box(-8.8,.85,1,.184,1.7,.17,0x87542c);
    // The bouquet has a warm silhouette. Reserve it for the collectible.
    const shade=document.createElement('canvas');
    shade.width=shade.height=64;
    const ctx=shade.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'#090501da');grad.addColorStop(.52,'#09050166');grad.addColorStop(1,'#09050100');
    ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
    const contact=new G.CircleGeometry(1,20),sm=new G.MeshBasicMaterial({map:new G.CanvasTexture(shade),transparent:true,depthWrite:false,opacity:.73});
    const dark=[hero,...actors.map(a=>a.obj),...birds,...sheep,props.apple,props.carrot].map(obj=>{
      const m=new G.Mesh(contact,sm);m.rotation.x=-Math.PI/2;
      const r=birds.includes(obj)?.29:obj===props.apple||obj===props.carrot?.43:.65;m.scale.set(r,r*.72,1);scene.add(m);return {obj,m};
    });
    const ring=new G.Mesh(new G.RingGeometry(.276,.346,32),new G.MeshBasicMaterial({color:0xfffbce,side:G.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);let ringTime=0;
    // The active prop gets a little enamel glint and a ring on its actual surface.
    const cues=[0,1].map(i=>{
      const mat=new G.MeshBasicMaterial({color:i?0xffcb3a:0xfffbdf,transparent:true,side:G.DoubleSide,depthWrite:false});
      const ring=new G.Mesh(new G.RingGeometry(.364,.412,40),mat);
      const glint=new G.Mesh(new G.OctahedronGeometry(.126),mat);
      ring.rotation.x=-Math.PI/2;
      scene.add(ring,glint);return {ring,glint};
    });
    let active,tracked;
    function hint(a,b){active=a;tracked=b;}
    function accent({ring,glint},p,t,i){
      const visible=!!p&&T.dist(g,p)<17;
      ring.visible=glint.visible=visible;if(!visible)return;
      const h=game.map.floor(p.x,p.z),phase=sin(t*3.7);
      ring.position.set(p.x,h+.061,p.z);
      ring.scale.setScalar((p.range>2?1.91:1)+.071*phase);
      ring.material.opacity=.84+.16*phase;
      glint.position.set(p.x,h+(p.h||.56)+(p.model?.58:.67)+.09*phase,p.z);
      glint.rotation.y=t*1.8;glint.scale.set(i?1:.68,i?1.52:.93,i?1:.68);
    }
    const wakes=Array.from({length:4},()=>{
      const m=new G.Mesh(new G.RingGeometry(.92,1,38),
        new G.MeshBasicMaterial({color:0xd4fff2,transparent:true,depthWrite:false,side:G.DoubleSide}));
      m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m;
    });
    // The outer edges of the flight wake stay where each wing passed.
    const fans=Array.from({length:9},()=>{
      const group=new G.Group();
      const mat=new G.MeshBasicMaterial({color:0xd4fff2,transparent:true,depthWrite:false,side:G.DoubleSide});
      for(const sign of [-1,1]){
        const side=new G.Mesh(new G.RingGeometry(.936,1,20,1,Math.PI*.12,Math.PI*.48),mat);
        side.rotation.x=-Math.PI/2;side.scale.x=sign;group.add(side);
      }
      scene.add(group);group.visible=false;return {group,mat,start:0};
    });
    let lastWake=-1,lastSkim=-1;
    const particles=[],fragment=new G.IcosahedronGeometry(1);
    const colors={leaf:0xbdda55,flour:0xfff7e0,pink:0xff6c66,gold:0xffd35a,apple:0xef3720,blue:0x7ce7ff,call:0xfff5ce};
    const paints={};
    function burst(p,col,n=14){
      n=Math.max(0,Math.min(n,quality.particles-particles.length));
      paints[col]??=new G.MeshBasicMaterial({color:new G.Color(colors[col]).convertSRGBToLinear()});
      for(let i=0;i<n;i++){
        const a=i*6.283/n+Math.random()*.32;
        const m=new G.Mesh(fragment,paints[col]),r=col==='apple'?.15:.056+Math.random()*.042;
        m.scale.setScalar(r);if(col==='leaf')m.scale.set(.057,.016,.159);
        m.position.set(p.x,game.map.floor(p.x,p.z)+(col==='apple'?2.39:p.h||.92),p.z);
        scene.add(m);particles.push({m,x:Math.cos(a)*(1+Math.random()),z:Math.sin(a)*1.64,y:1.4+Math.random()*2,life:.87});
      }
    }
    function move(p){ring.position.set(p.x,game.map.floor(p.x,p.z)+.076,p.z);ring.visible=true;ringTime=.46;}
    const sin=Math.sin,cos=Math.cos;
    const animateValley=T.valleyView(scene,game,spawn,actors,sun,sky,burst,props);
    const pose=T.gander(game,hero,part,burst),fauna=T.faunaView(scene,game,low);
    const contacts=T.contactView(scene,game,spawn,part,actors,props);
    const celebrate=T.rewardView(scene,game,false);
    const grotto=T.caveView(scene,game,renderer,cam,hero,head,low,ruins.scene);
    let idle=0;
    const play=game.frolic;
    play.crown=new G.Vector3();play.bill=new G.Vector3();
    function animate(dt){
      const t=game.time+idle,w=roof.y===null&&game.map.wet(g.x,g.z);
      if(worn!==game.museum.scarf){
        worn=game.museum.scarf;
        for(const repaint of cloth)repaint(dyes[worn]);
      }
      grotto.outside(t);
      pose(t,dt,w);
      play.crown.set(0,.302,0).applyMatrix4(head.matrixWorld);
      play.bill.set(0,-.084,.551).applyMatrix4(head.matrixWorld);
      fauna(t);fishMarks(t);
      const bite=g.minnow?1:T.smooth(.49,.79,(g.swallow||0)-game.time);
      catchModel.visible=bite>.01;
      if(catchModel.visible){
        if(g.minnow&&(g.minnow!==heldFish||roast!==g.minnow.cooked)){
          heldFish=g.minnow;
          roast=heldFish.cooked;
          for(const paint of coatings)paint(roast?4:heldFish.variant||heldFish.species);
        }
        catchModel.scale.copy(troutSize).multiplyScalar(bite*(heldFish?.scaleFish||1));
        catchModel.position.set(0,-.099,.235+.279*bite).applyMatrix4(head.matrixWorld);
        catchModel.quaternion.copy(head.getWorldQuaternion(fin.quaternion));
        const hold=game.feedback.active;
        if(hold?.kind==='fish'&&hold.level>=3){
          // The grip stays fixed while a struggling fish rolls broadside.
          const angle=cos(g.yaw-T.bearing);
          const show=T.smooth(.36,.84,hold.age)*(1-T.smooth(.75,1,hold.age/hold.duration));
          catchModel.rotateY(-.69*hold.side*show*hold.weight*T.smooth(.32,.94,Math.abs(angle)));
        }
        if(!roast){catchModel.rotateX(.13*sin(t*17));catchModel.rotateZ(.22*sin(t*13));}
      }
      celebrate(g.minnow?catchModel.position:null);
      const holding=game.feedback.active;
      const presenting=holding?.kind==='fish'&&holding.weight>.1;
      accent(cues[0],presenting||active===tracked?null:active,t,0);accent(cues[1],presenting?null:tracked,t,1);
      const skim=game.trip.air.skim&&game.map.wet(g.x,g.z);
      if(skim&&t-lastSkim>.076){
        const q=fans.find(q=>!q.group.visible);
        if(q){
          q.group.visible=true;q.group.position.set(g.x,game.map.floor(g.x,g.z)+.024,g.z);
          q.group.rotation.y=g.yaw;q.start=lastSkim=t;
        }
      }
      for(const q of fans)if(q.group.visible){
        const age=(t-q.start)/.64;
        q.group.visible=age>=0&&age<1;q.group.scale.set(.27+age*1.42,1,.56+age*.83);
        q.mat.opacity=.54*(1-age);
      }
      if(w&&!l.ride&&t-lastWake>(g.speed>.3?.31:1.36)){
        const m=wakes.find(q=>!q.visible);
        if(m){m.visible=true;m.position.set(g.x,game.map.floor(g.x,g.z)+.024,g.z);lastWake=m.userData.start=t;}
      }
      for(const m of wakes)if(m.visible){
        const age=(t-m.userData.start)/1.14;
        m.visible=age<1&&age>=0;m.scale.setScalar(.29+age*.71);m.material.opacity=.75*(1-age);
      }
      if(l.dive&&Math.random()<dt*9)burst({...g,h:.05},'blue',2);
      drawSupper();
      for(const obj of carried.values())obj.visible=false;
      npcs.forEach((n,i)=>{
        const {obj,get,hands,left,right}=actors[i],stride=sin(n.stride)*Math.min(1,n.speed||0),shocked=n.flinch>0||n.mode==='surprise'||n.mode==='soaked';
        const tool=tools[i];
        obj.visible=T.dist(n,g)<(low?14:23);tool.visible=false;
        if(!obj.visible)return;
        const work=n.mode==='work',doing=work&&n.task?.pose,bend=doing==='bend'?.57+.18*sin(t*3):n.mode==='bend'?sin(n.timer/.58*Math.PI):0;
        const pack=game.neighbours.parcel(n)||game.commons.parcel(n);
        const carry=!!n.carrying||!!pack||i===3&&['carry','tray'].includes(game.social.kitchen.stage), watering=work&&i===2&&(!doing||n.task.id==='water');
        const actor=actors[i],searching=n.mode==='search'||n.mode==='listen';
        // A single recoil when something registers. Don't bounce throughout a long alert.
        const enter=shocked&&!actor.wasShocked;
        actor.wasShocked=shocked;
        actor.startle=enter?.42:Math.max(0,actor.startle-dt);
        const jump=sin(Math.PI*actor.startle/.42);
        obj.position.set(n.x,game.map.floor(n.x,n.z)+jump*.138,n.z);obj.rotation.y=n.yaw;
        const chest=get('Chest');
        const beat=game.feedback.active;
        const cheer=!shocked&&!carry&&!searching&&n.mode!=='chase'&&beat?.level>=3&&T.dist(n,g)<7?
          T.smooth(.16,.52,beat.age)*(1-T.smooth(.62,1,beat.age/beat.duration)):0;
        const watching=!!cheer||game.see(n,g)&&(n.alert>0||shocked||T.dist(n,g)<3.75);
        const delta=T.angle(n,n.chat>t&&n.talkTo||g)-n.yaw;
        const tilt=watching||n.chat>t?T.clamp(Math.atan2(sin(delta),cos(delta)),-.91,.91):
          (n.mode==='search'?.68:n.mode==='listen'?.41:.16)*sin(t*2.5+i);
        const mix=dt?1-Math.exp(-dt*12):1,face=get('Head');
        const inspecting=n.examining;
        const recoil=sin(Math.PI*T.clamp((n.flinch||0)/.68,0,1));
        const chase=n.mode==='chase';
        actor.suspicion+=((searching?1:0)-actor.suspicion)*mix;
        const scan=actor.suspicion,wide=shocked?1:0;
        const eyes=get('Eyes'),gasp=get('Gasp'),smile=get('Smile');
        const blink=Math.min(1,.07+Math.abs((t+i*1.184)%3.973-.1)*15);
        eyes.scale.y=doing==='rest'?.08:shocked?1.22:blink*(1-.16*scan-(chase?.19:0));
        eyes.position.x+=((watching?.016*sin(tilt):.017*scan*sin(t*2.5+i+.63))-eyes.position.x)*mix;
        gasp.visible=shocked||searching;
        gasp.scale.setScalar(shocked?.86+.36*jump:.56);
        smile.visible=!gasp.visible;
        smile.rotation.z=chase?Math.PI:0;
        smile.position.y=n.key==='Farmer'?(chase?-.177:-.199):(chase?-.128:-.164);
        smile.position.z=n.key==='Farmer'?.375:.401;
        gasp.position.y=n.key==='Farmer'?-.193:-.142;
        gasp.position.z=n.key==='Farmer'?.38:.398;
        smile.scale.x=work?1:.82;
        chest.rotation.x=(doing==='rest'?.28:0)+.64*bend+(watering?.16+.13*sin(t*3):0)+.051*Math.abs(stride)
          +(chase?.168:0)-.255*recoil-.16*jump;
        chest.rotation.z=.064*stride;
        chest.position.y=.83+.032*Math.abs(stride)+.011*sin(2*t+i);
        face.rotation.y+=(tilt-face.rotation.y)*mix;
        face.rotation.x+=((chase?-.185:inspecting?.47:searching?-.086:watching?.126:work?.012:-.105)-(shocked?.23:0)-face.rotation.x)*mix;
        const puzzled=n.key==='Traveler'&&n.mode==='surprise'&&n.incidents===1&&n.focus===items.hat?
          T.smooth(.15,.65,n.timer)*(1-T.smooth(2.82,3.4,n.timer)):0;
        face.rotation.z+=((n.mode==='listen'?.17:.22*puzzled*sin(t*5))-face.rotation.z)*mix;

        for(const [side,tag] of [[-1,'L'],[1,'R']]){
          const brow=get('Brow'+tag);
          const lift=.023*wide+scan*(side===1?.032:-.012)-(chase?.022:0);
          brow.position.y+=(.131+lift-brow.position.y)*mix;
          brow.position.z=.379-(brow.position.y-.131)*.37;
          brow.rotation.z+=(side*(chase?.36:shocked?-.29:scan*.24*side-.11)-brow.rotation.z)*mix;
          get('Leg'+tag).rotation.x=side*stride*.55;
          get('Leg'+tag).position.y=.71+.071*Math.max(0,-side*cos(n.stride))*Math.abs(stride);
          const arm=get('Arm'+tag);
          const reach=n.untilMood>t&&n.mood==='photo'&&!shocked?-1.92:puzzled&&side===1?-1.74-1.12*puzzled:shocked?-1.74-.82*jump+.21*side:doing==='call'?-2.09+.34*sin(t*6):doing==='cast'&&side>0?-1.46+.79*sin(t*4):doing==='rest'?-.17:doing==='warm'?-.92+.16*side*sin(t*4):doing==='look'?-2.08:carry||bend?-1.24:work?
            (i===0?-1.79+.12*sin(1.9*t):-1.15+.17*sin(3*t+i)):
            searching&&!inspecting&&side===1?-2.27+sin(t*2.5+i)*.12:chase?-.84-side*stride*.71:-.12-side*stride*.53;
          const greet=side===1&&!pack?(n.posed&&i!==0||n.thanks>t?.92:cheer):0;
          arm.rotation.x+=(reach*(1-greet)+(-2.21+.34*sin(t*10+i))*greet-arm.rotation.x)*mix;
          arm.rotation.y+=(side*(work||carry?-.345:0)-arm.rotation.y)*mix;
          arm.rotation.z+=(side*(shocked?.47+.35*jump:searching&&side===1?.39:work||carry?-.106:chase?.28:.12)-arm.rotation.z)*mix;
        }
        obj.updateMatrixWorld(true);obj.userData.posed=true;

        // The prop follows the midpoint between the two animated palms.
        hands.set(-.066,-.617,.11).applyMatrix4(left.matrixWorld);
        const shooting=n.mood==='photo'&&n.untilMood>t&&!shocked;
        hands.lerp(v.set(.066,-.617,.11).applyMatrix4(right.matrixWorld),.5);
        if(pack&&!n.posed&&!shocked){
          if(!carried.has(pack))carried.set(pack,spawn(pack));
          const packet=carried.get(pack);
          packet.visible=true;packet.position.copy(hands);
          packet.position.y-=.112;packet.scale.setScalar(pack==='Apple'?.97:.72);
          packet.rotation.set(0,n.yaw,0);
        }
        tool.visible=shooting||!n.posed&&!carry&&!(n.broom>t)&&work&&!shocked&&!['rest','call','cast'].includes(doing)&&(i!==3||n.index===0)&&(i!==1||items.letter.state==='home');
        if(tool.visible){
          tool.scale.setScalar(i>=3?.72:1);tool.position.copy(hands);
          tool.position.y+=shooting?.23:i===0?.088:i>=4?-.117:0;
          tool.rotation.set(i===2?-.81+.33*sin(t*3):-.1,n.yaw,0,'YXZ');
        }
      });
      for(const it of Object.values(items)){
        const obj=props[it.id],angle=it.id==='letter'?.27:.07;
        obj.visible=it.state==='held'||T.dist(g,it)<18;
        if(!obj.visible)continue;
        obj.rotation.set(0,angle,0);
        if(it.state==='held'){
          if(it.drag){
            obj.position.set(0,-.115,.65).applyMatrix4(head.matrixWorld);
            obj.position.y=Math.max(game.map.floor(obj.position.x,obj.position.z)+.06,obj.position.y-.247);
          }
          else obj.position.set(0,-.075,it.id==='hat'?.788:.565).applyMatrix4(head.matrixWorld);
          obj.rotation.set(.084,g.yaw*.53,.14);
          if(it.drag)obj.rotation.set(.51,hero.rotation.y,0,'YXZ');
          if(it.id==='carrot')obj.rotation.z=1.31;
        }else if(it.state==='carried'){
          const n=it.owner;
          const handler=actors[npcs.indexOf(n)];
          obj.visible=handler.obj.visible;
          obj.position.copy(handler.hands);obj.position.y-=.129;
          obj.rotation.y=n.yaw;
        }else if(it.id==='hat'&&it.state==='home'){
          const skull=actors[0].get('Head');
          obj.position.set(0,.324,.046).applyMatrix4(skull.matrixWorld);
          skull.getWorldQuaternion(obj.quaternion);
        }else{
          const bob=it.target==='spring'||game.map.wet(it.x,it.z)?.051*sin(3.5*t):0;
          const onGround=(it.state==='home'||it.state==='ground')&&it.h<.1&&it.h>0&&!game.map.wet(it.x,it.z);
          obj.position.set(it.x,game.map.floor(it.x,it.z)+(onGround?.012:it.h)+bob,it.z);
          if(it.id==='letter'&&it.state!=='home')obj.rotation.x=-1;
          if(it.state==='airborne')obj.rotation.z=it.spin;
          if(it.state==='home'){
            if(it.id==='sheet'||it.id==='ribbon')obj.rotation.set(1.57+.08*sin(t*2),0,0);
            if(it.id==='key'||it.id==='glasses')obj.rotation.set(-1.57,0,1.41);
            if(it.id==='cloth')obj.rotation.y=.34;
          }
        }
      }
      gate.rotation.y=T.turn(gate.rotation.y,game.map.gate.open?0:-Math.PI/2,Math.min(1,dt*9));
      gate.position.set(-8.8+cos(gate.rotation.y),0,1-sin(gate.rotation.y));
      gatePost.material.color.setHex(game.map.gate.open?0x226f52:0xdb3f22);
      bell.position.set(9.3,2.55,-6.84);bell.rotation.z=sin(t*18)*game.bell*.22;
      for(let i=0;i<3;i++){
        const a=2.094*i+.61;
        const u=birds[i],fed=items.bread.target==='birds',b=game.trip.fauna.plaza[i];
        const radius=fed?.472:.688;
        const hop=Math.max(0,sin(t*(4.91+i*.63)+i))**2;
        u.position.set(b.x+(radius-.65)*cos(a),game.map.floor(b.x,b.z)+.11*hop+b.lift*(1.47+i*.29),b.z+(radius*.83-.49)*sin(a));
        u.rotation.y=T.angle(u.position,sites.birds)+Math.PI*b.away;
        const peck=Math.max(0,sin((fed?6:3)*t+2*i))**5;
        T.animalPose(u,t+i*.4,b.air,peck*(1-b.air),b.call<.67?Math.sin(b.call*4.68):0);
        const sheepObj=sheep[i],q=Math.min(1,game.scatter)*Math.min(1,(4.4-game.scatter)*1.75);
        sheepObj.position.set(sites.flock.x+(i-1)*(1.24+.66*q),q*.36*Math.abs(sin(9*t+i)),sites.flock.z+(i===1?-.61:.42)-q*(1+i*.26));
        const lamb=flockParts[i],graze=(1-q)*Math.max(0,sin(t*1.14+i*1.7));
        lamb.head.rotation.set(graze*.97-.263*q,.29*sin(t*1.42+i),.072*cos(t*2+i));
        lamb.head.position.y=.602-.24*graze;
        lamb.tail.rotation.y=.48*sin(t*4+i);
        lamb.feet.forEach((foot,j)=>foot.rotation.x=q*(j<2?-.61:.53)*sin(t*13));
        sheepObj.rotation.y=.29*sin(t+i*2)+(1-i)*.44+q*(i-1)*1.42;
      }
      animateValley(t,dt,width,height,ratio);
      contacts(game.time,dt);
      for(const {m,obj} of dark){const {x,y,z}=obj.position,h=game.map.floor(x,z);m.visible=obj.visible&&y<h+.39&&!game.map.wet(x,z);m.position.set(x,h+.028,z);}
      if(game.spray>0&&Math.random()<dt*14)burst(sites.pump,'blue',4);
      if(ring.visible){ringTime-=dt;ring.scale.setScalar(1+ringTime);ring.visible=ringTime>0;}
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.life-=dt;p.y-=dt*10;
        p.m.position.addScaledVector(v.set(p.x,p.y,p.z),dt);
        if(p.m.material===paints.leaf){p.m.rotation.x+=dt*7;p.m.rotation.z+=dt*14;}
        if(p.life<=0){scene.remove(p.m);particles.splice(i,1);}
      }

    }

    let x=5,z=2,lookY=.75,half=6,zoom=1,width=1,height=1,ratio=quality.ratio;
    const ray=new G.Raycaster(),mouse=new G.Vector2();
    let needsDraw=false;
    function resize(){
      needsDraw=true;
      width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
      const pixels=Math.sqrt(quality.pixels/(width*height));
      ratio=Math.min(quality.ratio,pixels,(devicePixelRatio||1)*[1,.88,.76][quality.tier]);
      renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    }
    resize();window.addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(canvas);
    let veil=0;
    const follow=T.cameraFollow();
    const grove=game.map.decor.filter(p=>p.model.startsWith('Tree'));
    // Resolve the entrance angle once. Only steer the portrait title view.
    let welcomeAngle;
    function portraitAngle(){
      if(welcomeAngle!==undefined)return welcomeAngle;
      let best=Infinity;
      const candidates=grove.concat(T.roofs.buildings).filter(p=>T.dist(g,p)<13);
      for(const yaw of [.19,-.24,.74,-.91,1.39,-1.61,2.37,3.03]){
        let cost=.012*Math.abs(yaw-.19);
        for(const p of candidates){
          const dx=p.x-g.x,dz=p.z-g.z,u=dx*sin(yaw)+dz*cos(yaw);
          if(u<-.42||u>10.5)continue;
          const v=Math.abs(dx*cos(yaw)-dz*sin(yaw));
          const r=p.size*(p.model.startsWith('Tree')?2.36:3.21);
          cost+=(1-T.smooth(.74*r,r+1.23,v))*(1-T.smooth(6,10.5,u));
        }
        if(cost<best){best=cost;welcomeAngle=yaw;}
      }
      return welcomeAngle;
    }
    let tilt=0,inspect=0,boom=1,balcony=0;
    let clearance=0,peekX=0,peekZ=0,altitude=0,forest=0,crest=0,manualFor=0,previousYaw=T.bearing,previousZoom=zoom;
    let autoFrame=1,pursuit=0,leadX=0,leadZ=0,kilnFrame=0,hallFrame=0,gorge=0,summitView=0;
    function camera(dt,intro,cover){
      const aspect=width/height,narrow=aspect<.92;
      const aim=follow(g,intro?0:dt,narrow,l.ride);
      const entrance=intro&&narrow&&!cover?portraitAngle():.19;
      x=cover?7.86:intro?g.x-(narrow?.76*sin(entrance):1.31):aim.x;
      z=cover?3.66:intro?g.z-(narrow?.76*cos(entrance):1.04):aim.z;
      const open=T.smooth(-6,18,T.wild.edge(g.x,g.z));
      const manual=previousYaw!==T.bearing||previousZoom!==zoom;
      previousYaw=T.bearing;previousZoom=zoom;
      manualFor=manual?2.1:Math.max(0,manualFor-dt);
      const blend=dt?1-Math.exp(-dt*3.6):1;
      autoFrame+=((manualFor||g.rush?0:1)-autoFrame)*(dt?1-Math.exp(-dt*7):1);
      if(manual&&game.trip.explore.panorama)game.trip.explore.panorama=0;
      const range=T.wild.rangeAt(g.x,g.z);
      const ridge=range?T.wild.ridgeHeight(range,g.x,g.z)/range.relief:0;
      let weight=game.trip.canopy||0;
      if(open<1)for(const tree of grove)weight+=1-T.smooth(3,10,T.dist(g,tree));
      const guide=intro||roof.on?0:autoFrame;
      forest+=(T.smooth(1.42,4.87,weight)*guide*(1-altitude)-forest)*blend;
      crest+=(T.smooth(.58,.91,ridge)*guide*(1-altitude)-crest)*blend;
      altitude+=((game.trip.flight&&!roof.shelter?1-.45*game.trip.air.low:0)-altitude)*(dt?1-Math.exp(-dt*4.3):1);
      const summit=T.wild.summits[T.wild.sector(g.x,g.z)];
      const relic=T.wild.relics.find(q=>T.dist(g,q)<13);
      const clearing=relic||game.trip.near.find(q=>q.kind==='riddle'&&T.dist(g,q)<10);
      const survey=clearing&&!intro?(1-T.smooth(relic?4.75:3.3,relic?13:10,T.dist(g,clearing)))*(1-altitude)*autoFrame:0;
      if(survey){
        x+=(clearing.x-x)*survey*(narrow?.82:.56);
        z+=(clearing.z-z-(relic?2.14:0))*survey*.56;
      }
      const vista=(1-T.smooth(8,28,T.dist(g,summit)))*(1-altitude)*(1-survey)*autoFrame;
      const village=game.trip.towns.view?.p;
      const plaza=village?(1-T.smooth(6,15,Math.hypot(g.x-village.x,g.z-village.z+3.6)))*(1-altitude):0;
      if(plaza&&!intro){
        x+=(village.x-x)*(narrow?.61:.41)*plaza;
        z+=(village.z-4.42-z)*.49*plaza;
      }
      const shop=game.trip.towns.street?.b.market;
      const market=shop&&!cover?(1-T.smooth(4,15,T.dist(shop,g)))*(1-altitude)*guide:0;
      if(market){
        x+=(shop.x-x)*.38*market;
        z+=(shop.z-1.65-z)*.38*market;
      }
      const pass=T.wild.passAt(g.x,g.z);
      const vistaWeight=pass?(1-T.smooth(4,24,T.dist(pass,g)))*(1-altitude):0;
      z-=vistaWeight*2.6;
      const free=!intro&&!manualFor&&!game.cave.active;
      const chase=free&&game.npcs.some(n=>n.mode==='chase'&&T.dist(g,n)<10);
      const ease=dt?1-Math.exp(-dt*4.8):1;
      pursuit+=(Number(chase)-pursuit)*ease;
      const lane=pass===T.wild.ways[11]||pass===T.wild.ways[19];
      gorge+=((lane?vistaWeight*guide:0)-gorge)*blend;
      const entry=game.cave.sites.find(q=>T.dist(g,q)<7.4);
      const passage=entry?guide*(1-T.smooth(2.45,7.4,T.dist(g,entry)))*(1-altitude):0;
      const ahead=chase?Math.min(1.46,g.speed*.26):0;
      const nearby=game.journeys.focus;
      const glance=nearby&&free&&!chase&&!entry?guide*.24*T.smooth(2,5,T.dist(g,nearby))*(1-T.smooth(8,12,T.dist(g,nearby))):0;
      leadX+=((glance?(nearby.x-g.x)*glance:0)+(entry?(entry.x-g.x)*.26*passage:0)+ahead*sin(g.yaw)-leadX)*ease;
      leadZ+=((glance?(nearby.z-g.z)*glance:0)+(entry?(entry.z-g.z)*.26*passage:0)+ahead*cos(g.yaw)-leadZ)*ease;
      x+=leadX;z+=leadZ;
      const church=T.wild.ways[17],distToHall=T.dist(g,church);
      const seeing=free&&g.z>church.z-4&&distToHall<34&&cos(T.bearing)>.54;
      const framingHall=seeing?(1-T.smooth(17,34,distToHall))*T.smooth(-3,5,g.z-church.z)*(1-altitude):0;
      hallFrame+=(framingHall-hallFrame)*blend;
      const yard=T.wild.ways[14];
      const framingYard=free&&cos(T.bearing)>.6?(1-T.smooth(12,23,T.dist(g,yard)))*T.smooth(1,6,g.z-yard.z)*(1-altitude):0;
      kilnFrame+=(framingYard-kilnFrame)*blend;
      z+=(yard.z-1.24-z)*.46*kilnFrame;
      x+=(-1.4+church.x-x)*.4*hallFrame;
      z+=(church.z-4.4-z)*.67*hallFrame;
      summitView+=((free&&game.almanac?.outlook>0?T.smooth(0,1,game.almanac.outlook):0)-summitView)*blend;
      const bend=T.wild.trailAt(g.x,g.z,22);
      const sight=game.trip.detour||(!bend?.small&&bend);
      const peek=sight&&T.rewardMotion()&&!intro&&!game.cave.active?
        autoFrame*(1-T.smooth(7,23,T.dist(sight,g)))*(game.trip.flight?.16:.085):0;
      const drift=dt?1-Math.exp(-dt*3.4):1;
      peekX+=((peek?(sight.x-g.x)*peek:0)-peekX)*drift;
      peekZ+=((peek?(sight.z-g.z)*peek:0)-peekZ)*drift;
      x+=peekX;z+=peekZ;
      const scan=game.aerial.scan*(.65+.35*autoFrame),subject=game.aerial.subject;
      if(scan&&subject&&T.dist(g,subject)<32){
        x+=(subject.x-x)*scan*.61;z+=(subject.z-z)*scan*.61;
      }
      const normal=cover?3.06:intro?(narrow?2.82/aspect:4.38):Math.min(21,Math.max(3.94,(3.74+.22*aim.run)/aspect)*zoom+open*1.78+plaza*(narrow?3.75:.62)+vistaWeight*(narrow?3.83:2.21)+altitude*6.21+vista*(summit.i===6?4.36:3.12));
      const sceneWidth=relic?6.36:4.94;
      const panorama=game.trip.explore.panorama;
      const overlook=smoothView(panorama);
      function smoothView(t){return T.smooth(0,.91,t)*T.smooth(6.4,5.18,t);}
      const framing=sceneWidth/(narrow?aspect:1);
      const base=normal+(Math.max(framing,relic?8.75:0,normal*.79)-normal)*survey;
      const chest=game.trip.explore.opening;
      const reveal=chest?T.smooth(0,.47,chest.t)*(1-T.smooth(1.33,1.91,chest.t))*(1-T.smooth(1.7,3.87,T.dist(g,chest.a.box))):0;
      if(reveal){
        x+=(chest.a.box.x*.55+g.x*.45-x)*reveal;
        z+=(chest.a.box.z*.55+g.z*.45-z-.11)*reveal;
      }
      const m=game.feedback.active;
      const focus=T.rewardMotion()&&!intro&&!chest&&m&&m.level>=3&&!game.trip.flight?
        m.weight*T.smooth(.02,.43,m.age)*(1-T.smooth(.61,1,m.age/m.duration)):0;
      let extra=0;
      if(focus>0){
        const friend=game.trip.towns.friend;
        const at=m.kind==='partner'&&friend?friend:m;
        const distance=T.dist(at,g);
        if(distance<10&&['road','ruin','partner','picnic'].includes(m.kind)){
          x+=(at.x-x)*.38*focus;z+=(at.z-z)*.38*focus;
        }
        extra=focus*(m.kind==='fish'?-base*.24:m.kind==='partner'?-base*.12:m.kind==='summit'?(m.full?1.92:3.12):
          m.kind==='picnic'?1.39:m.level===5&&!panorama?1.3:0);
      }
      let target=base+extra+(Math.min(base,Math.max(2.78,2.06/aspect))-base)*reveal+overlook*6.41;
      target+=(crest*(narrow?2.74:2.12)-forest*base*.101)*(1-survey)*(1-overlook)*(1-reveal);
      target+=market*(1-reveal)*(narrow?1.51:1.23);
      target+=pursuit*(narrow?1.69:1.16)+.67*passage+1.74*kilnFrame+summitView*3.26;
      target+=Math.max(0,(narrow?Math.max(16.2,10.4/aspect):15.98)-target)*hallFrame;
      const festival=game.legacy.festival;
      if(festival.active&&!intro){
        const k=autoFrame*T.smooth(0,1.9,festival.age)*(1-T.smooth(7,15,T.dist(g,game.legacy.plaza)));
        target+=(Math.max(target,7.18/aspect,4.65)-target)*k;
        x+=(9-x)*k*.67;z+=(5.26-z)*k*.68;
      }
      // Keep a pedestrian scale inside. Let the skyline extend beyond the frame.
      const sightline=!intro&&T.wild.front.at(g.x,g.z,127);
      let skyline=0;
      if(sightline){
        const d=Math.hypot(g.x-sightline.x,g.z-sightline.z+21);
        skyline=(1-T.smooth(65,103,d));
        const walk=(narrow?5.26:4.56)*zoom;
        target+=(walk+(target-walk)*altitude-target)*skyline;
      }
      cam.fov=36+skyline*(1-altitude)*(narrow?25:24);
      cam.userData.monument=skyline;
      if(!skyline||intro||game.trip.flight)tilt=0;
      else if(g.speed>.45)tilt*=Math.exp(-dt*4);
      inspect+=(tilt*skyline-inspect)*(dt?1-Math.exp(-dt*15):1);
      // On portrait screens show both ends of the railway or walkway.
      // Ease back to the normal chase view as soon as the goose leaves it.
      if(narrow&&vistaWeight>0&&!intro){
        const n=pass.i*3+pass.j;
        if(n===4||n===5||n===16){
          const width=n===4?10.64:8.76;
          const weight=vistaWeight*(1-overlook);
          x+=(pass.x-x)*weight*.51;
          target+=weight*Math.max(0,Math.min(24,width*zoom/aspect)-target);
        }
      }
      const k=dt===0||intro?1:1-Math.exp(-dt*7);
      half+=(target-half)*k;
      // A rising bank and the bell gate can both obscure a swimmer after draining.
      const basin=game.stories.basin;
      const deepStreet=(1-T.smooth(6.8,13,T.dist(g,basin.jam)))*basin.drain*(1-altitude);
      const elev=intro?(narrow?.692:.475):(narrow?.69:.567)+scan*.74+deepStreet*(narrow?.22:.34)+.14*(zoom-1)+.044*forest-.123*crest-.133*gorge-(narrow?.492:.467)*skyline*(1-altitude)-.162*hallFrame-.126*summitView-(narrow?.407:.334)*altitude+.111*plaza+(relic?.047:.298)*survey-.167*reveal-(narrow?.33:.253)*overlook;
      if(!intro&&game.trip.flight&&(game.aerial.follow||game.trip.pin&&g.route.length)&&!game.trip.air.orbit&&!manualFor&&dt){
        const delta=g.yaw+Math.PI-T.bearing;
        T.bearing+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*1.6))*altitude;
        previousYaw=T.bearing;
      }
      const yaw=intro?entrance:T.bearing+overlook*(3.2-panorama)*.364;
      lookY+=((intro?game.map.floor(g.x,g.z)+1.04:(roof.y??game.map.floor(g.x,g.z))+.75+market*.82+5.06*hallFrame+.56*kilnFrame+.91*summitView+vistaWeight*(1.57-1.46*deepStreet)-altitude*.45+(relic?2.21*survey*(1-reveal):0)+vista*(summit.i===6?3.71:2.92))-lookY)*k;
      if(roof.lift)lookY=roof.y+.75;
      // Lower the gaze as the car reaches the lookout. The goose stays
      // below centre and the landscape appears beneath the roof beam.
      const shaft=skyline&&T.wild.heritage.towerAt(sightline,g.x-sightline.x,g.z-sightline.z,.42);
      const onDeck=shaft&&roof.y!=null?T.smooth(-5,0,roof.y-sightline.base-shaft.level)*
        (1-T.smooth(1.6,3.8,roof.y-sightline.base-shaft.level))*(1-altitude):0;
      balcony+=(onDeck-balcony)*k;
      const y=lookY+skyline*(1.38+.62*altitude)-.37*balcony;
      const distance=half/Math.tan(cam.fov*Math.PI/360);
      // An oblique view must not put the camera inside the far rim of a
      // caldera. Rise quickly on approach, relax slowly after the crest.
      const lead=altitude*half*.46;
      x-=lead*sin(yaw);z-=lead*cos(yaw);
      let desiredPitch=elev+.207*balcony;
      if(altitude>.02||open>.6){
        const flat=distance*cos(elev);
        for(let n=1;n<=12;n++){
          const t=lead+(flat-lead)*n/12;
          const h=T.land(x+t*sin(yaw),z+t*cos(yaw));
          const clear=(h+Math.min(3.72,t*.23)-y)/t;
          if(clear>0)desiredPitch=Math.max(desiredPitch,Math.atan(clear));
        }
      }
      desiredPitch=Math.min(1.24,desiredPitch);
      const raise=Math.max(0,desiredPitch-elev);
      clearance=dt?Math.max(raise,clearance*Math.exp(-dt*2.86)):raise;
      const angle=elev+clearance;
      const r=distance*cos(angle);
      cam.aspect=aspect;cam.updateProjectionMatrix();
      cam.position.set(x+r*sin(yaw),y+distance*sin(angle),z+r*cos(yaw));
      let lift=y;
      if(skyline>.12&&altitude<.22){
        const c=cam.position,b=sightline;
        const anchor=(roof.y??game.map.floor(g.x,g.z))+1.29;
        const fraction=T.wild.monuments.clearance(b,g.x-b.x,anchor-b.base,g.z-b.z,c.x-g.x,c.y-anchor,c.z-g.z);
        const limit=Math.min(1,Math.max(2.19/distance,fraction<1?fraction-.028:1));
        boom=dt?Math.min(limit,boom+(limit-boom)*(1-Math.exp(-dt*5.5))):limit;
        if(boom<1){
          c.set(g.x+(c.x-g.x)*boom,anchor+(c.y-anchor)*boom,g.z+(c.z-g.z)*boom);
          lift=anchor+(y-anchor)*boom;
        }
      }else boom=1;
      cam.lookAt(x,lift,z);
      if(inspect)cam.rotateX(inspect);
      cam.updateMatrixWorld();
      const dawn=1-T.smooth(11,84,l.clock);
      const haze=(game.street.rain*.51+game.nature.mist*.74)*T.smooth(2,18,lookY);
      scene.fog.near=distance+5.2+open*6+altitude*25+balcony*9-2.9*dawn-2.4*haze;
      scene.fog.far=distance+36+balcony*(low?36:61)*(1-.6*haze)+skyline*36*(1-altitude)-18*game.nature.mist+open*(low?37:53)+altitude*(low?197:239)*(1-.23*haze)+crest*15-dawn*7-haze*6;
      // Snap the light in its own texel grid. Moving one metre at a time
      // made high-contrast leaf shadows crawl each time the camera followed.
      const span=half*aspect>20?72:skyline>.2||half*aspect>11?46:low&&half<8?21:28;
      const shadow=sun.shadow.camera;
      if(shadow.right!==span*.5){
        Object.assign(shadow,{left:-span*.5,right:span*.5,top:span*.5,bottom:-span*.5});
        shadow.updateProjectionMatrix();
      }
      const pitch=span/sun.shadow.mapSize.x;
      const u=Math.round((10*x-15*z)/(Math.sqrt(325)*pitch))*pitch;
      const v=Math.round((15*x+10*z)*21/(Math.sqrt(325*766)*pitch))*pitch*Math.sqrt(766)/21;
      const sx=(10*u+15*v)/Math.sqrt(325),sz=(10*v-15*u)/Math.sqrt(325);
      const high=Math.round(open*lookY/pitch)*pitch;
      sun.position.set(sx-15,21+high,sz-10);sun.target.position.set(sx,high,sz);
      veil=land({x:g.x,z:g.z,yaw,elev:angle},game.time+idle,Math.max(22,half*aspect+10));
    }
    function screen(p,h=0){
      // A destination beyond the far plane is still ahead. Project a
      // direction on the ground instead of reversing the clipped point.
      if(T.dist(g,p)>52){
        const dx=p.x-g.x,dz=p.z-g.z,c=cos(T.bearing),s=sin(T.bearing);
        return {x:width/2+(dx*c-dz*s)*width,y:height/2+(dx*s+dz*c)*width*.72,behind:false};
      }
      v.set(p.x,(game.rooms.active?0:cave.active?cave.floor(p.x,p.z):game.map.floor(p.x,p.z))+h,p.z).applyMatrix4(cam.matrixWorldInverse);
      const behind=v.z>=0;v.applyMatrix4(cam.projectionMatrix);
      return {x:(v.x+1)*width/2,y:(1-v.y)*height/2,behind};
    }
    function ground(u,w){
      mouse.set(2*u/width-1,1-2*w/height);ray.setFromCamera(mouse,cam);
      const {origin:a,direction:b}=ray.ray;
      if(game.rooms.active)return T.pos(a.x-b.x*a.y/b.y,a.z-b.z*a.y/b.y);
      if(cave.active){
        // Hit the first visible walkable surface, including raised bridges.
        for(let t=.1;t<90;t+=.12){
          const p=ray.ray.at(t,v);
          if(cave.pass(p.x,p.z)&&Math.abs(p.y-cave.floor(p.x,p.z))<.16)return T.pos(p.x,p.z);
        }
        return T.pos(g.x,g.z);
      }
      if(b.y>=0&&inspect>.05)return T.pos(g.x,g.z);
      const surface=p=>roof.y!==null?roof.support(p.x,p.z)??game.map.floor(p.x,p.z):game.map.floor(p.x,p.z);
      let p;
      // March to the first intersection, then bisect. Fixed point iteration
      // oscillates if a slope is steeper than the camera ray.
      let lo=0,hi=0;
      do{lo=hi;hi+=.25;p=ray.ray.at(hi,v);}while(hi<115&&p.y>surface(p));
      for(let i=0;i<9;i++){
        const m=(lo+hi)*.5;p=ray.ray.at(m,v);
        if(p.y>surface(p))lo=m;else hi=m;
      }
      return T.pos(T.clamp(p.x,-T.wild.X,T.wild.X),T.clamp(p.z,-T.wild.Z,T.wild.Z));
    }
    const daylight=T.daylight(renderer,scene,cam,sun,low,hero,sky);
    const frustum=new G.Frustum(),projection=new G.Matrix4(),clipped=[];
    // A caster out of shot can still shade the road. Bound the entire sweep
    // from its crown to the ground along the sunlight, including terrain relief.
    const groveBox=new G.Box3();
    function projectShade(box){
      const drop=box.max.y-box.min.y+1.35;
      box.max.x+=drop*15/21;box.max.z+=drop*10/21;
      box.min.y-=1.35;
      return box;
    }
    function outside(obj){
      const data=obj.userData;
      if(data.streetProp&&!data.patchBox){
        data.patchBox=projectShade(new G.Box3().setFromObject(obj).expandByScalar(.38));
      }
      if(data.patchBox)return !frustum.intersectsBox(data.patchBox);
      if(!data.grove)return false;
      const {x,y,z}=obj.position,h=data.grove*obj.scale.y,r=.48*h+.34;
      groveBox.min.set(x-r,y-.41,z-r);groveBox.max.set(x+r,y+h,z+r);
      return !frustum.intersectsBox(projectShade(groveBox));
    }
    scene.matrixWorldAutoUpdate=false;
    function draw(output=null,focus=half/Math.tan(cam.fov*Math.PI/360)){
      // Character rigs have already been updated before attaching hand props.
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      for(const obj of scene.children){
        if(obj.visible&&outside(obj)){
          clipped.push(obj);obj.visible=false;continue;
        }
        if(obj.visible&&!obj.userData.fixedWorld&&obj!==hero&&!obj.userData.posed)obj.updateMatrixWorld();
      }
      daylight(focus,ratio>1,g.minnow?catchModel:g.holding?props[g.holding.id]:null,veil,output,quality.density);
      for(const m of clipped)m.visible=true;
      clipped.length=0;
    }
    function render(dt,intro,cover){
      needsDraw=false;
      if(!intro&&quality.step(dt))resize();
      if(game.rooms.active){
        const t=game.time+game.rooms.elapsed;
        pose(t,dt,false);game.weave.tick(t,dt,true);T.artTime(t,.84,game);
        game.halls.draw(renderer,cam,hero,t,width/height,zoom);return;
      }
      if(cave.active){
        const t=game.time+cave.clock;
        pose(t,dt,!!l.dive||cave.wet());game.frolic.drawHeld(t);game.weave.tick(t,dt,true);grotto.draw(t,dt,width/height,zoom);return;
      }
      if(intro)idle+=dt;
      const wake=idle+game.time;
      const waking=!cover&&!play.awake&&game.time<5&&!g.speed&&!g.honk;
      play.stretch=waking?Math.sin(Math.PI*T.smooth(.24,1.65,wake)):0;
      play.drowsy=waking?1-T.smooth(.04,.81,wake):0;
      const perch=waking?T.smooth(1.45,2.36,wake):0;
      play.perch=perch||Math.max(0,play.perch-dt*1.96);
      HonkStyle.uniforms.uTime.value=game.time+idle;
      street(wake,dt);
      animate(dt);game.weave.tick(wake,dt);T.artTime(game.time+idle,sun.intensity,game);camera(dt,intro,cover);draw();
    }
    function postcard(group=false,past=false,festival=false){
      const historic=past&&scene.getObjectByName('OldLanding');
      // A fixed landscape exposure even when the player is in portrait.
      // Never replace the live framebuffer, resize the canvas or steer the rig.
      const old=cam.clone(),w=960,h=600;
      // Expose from the lens, excluding the photographer and anything worn
      // behind it. Restore visibility even if reading the GPU target fails.
      const omit=(festival?[
        scene.getObjectByName('PhotoTripod'),scene.getObjectByName('Countdown'),
        ...actors.map(a=>a.obj),...tools,...birds,...sheep,...Object.values(props),
        ...particles.map(p=>p.m),...cues.flatMap(q=>[q.ring,q.glint]),
        ...scene.children.filter(m=>m.userData.bystander),...dark.slice(1).map(a=>a.m)
      ]:group?[scene.getObjectByName('PhotoTripod'),actors[0].obj,tools[0],
        items.hat.state==='home'&&props.hat,dark[1].m]:
        past?[scene.getObjectByName('GooseYard'),hero,dark[0].m]:[]).filter(m=>m&&m.visible);
      for(const obj of omit)obj.visible=false;
      const print=new G.WebGLRenderTarget(w,h,{depthBuffer:false,encoding:G.sRGBEncoding});
      try{
        if(historic)historic.visible=true;
        const feast=l.feastTime>0&&T.dist(g,sites.picnic)<4;
        const at=group?game.stories.photo.seats[1]:feast?sites.picnic:g;
        const lift=group?game.map.floor(at.x,at.z)+1.06:(feast?game.map.floor(at.x,at.z):hero.position.y)+.81;
        const centre=festival?new G.Vector3(9,1.45,5.16):past?new G.Vector3(-9.31,.81,22.36):new G.Vector3(at.x,lift,at.z);
        const yaw=festival?0:past?.76:group?0:feast?.34:T.bearing,angle=festival?.22:past?.33:group?.23:feast?.712:.565,focus=festival?13.1:past?10:group?8.6:feast?12.2:13.6;
        const r=focus*cos(angle);
        cam.aspect=w/h;cam.fov=37;cam.updateProjectionMatrix();
        cam.position.set(centre.x+r*sin(yaw),centre.y+focus*sin(angle),centre.z+r*cos(yaw));
        cam.lookAt(centre);cam.updateMatrixWorld();
        draw(print,focus);
        const raw=new Uint8Array(w*h*4);
        renderer.readRenderTargetPixels(print,0,0,w,h,raw);
        const out=document.createElement('canvas');out.width=w;out.height=h;
        const ctx=out.getContext('2d'),pixels=ctx.createImageData(w,h);
        for(let j=0;j<h;j++)pixels.data.set(raw.subarray(j*w*4,(j+1)*w*4),(h-1-j)*w*4);
        if(past)for(let i=0,d=pixels.data;i<d.length;i+=4){
          const y=.32*d[i]+.57*d[i+1]+.11*d[i+2];
          d[i]=y*.93+27;d[i+1]=y*.85+21;d[i+2]=y*.68+16;
        }
        ctx.putImageData(pixels,0,0);
        return out.toDataURL('image/jpeg',.91);
      }finally{
        renderer.setRenderTarget(null);print.dispose();cam.copy(old);
        if(historic)historic.visible=false;
        for(const obj of omit)obj.visible=true;
      }
    }
    // A single offscreen contact sheet, rendered only on first opening the diary.
    // Use the same artwork as the objects the player needs to find.
    let stamps;
    function stamp(id){
      if(!stamps){
        stamps=new Map();
        const names={tree:'Apple',clock:'Bell',flowers:'Hedge',pump:'Pump',gate:'Rail',flock:'Sheep',
          birds:'wild/jay',spring:'FountainRoot',plates:'Plate',sail:'Mill',fold:'Sheep',nest:'Nest',
          picnic:'Basket',tunnel:'TreeFir',pot:'Mushroom'};
        const catalog=new Map();
        for(const it of Object.values(items))catalog.set(it.id,it.model);
        for(const j of T.jobs){
          const k=j[3]||j[4];
          if(!catalog.has(k))catalog.set(k,names[k]||sites[k]?.shape||'Posy');
        }
        for(const [,shape] of T.treasures)catalog.set(shape,shape);
        for(const {shape} of T.caveRelics)catalog.set(shape,shape);
        for(const s of T.wildlife.list)catalog.set('wild/'+s.id,'wild/'+s.id);
        const catalogScene=new G.Scene(),tile=72,cols=Math.ceil(Math.sqrt(catalog.size)),size=cols*tile;
        const light=new G.DirectionalLight(0xfff1ce,.84);light.position.set(-7,10,6);
        catalogScene.add(light,new G.HemisphereLight(0xfff8ff,0xffe3bb,.88));
        const sheet=new G.WebGLRenderTarget(size,size),eye=new G.OrthographicCamera(0,cols,cols,0,.01,45);
        eye.position.z=20;
        let i=0;
        for(const model of catalog.values()){
          const animal=model.startsWith('wild/');
          const obj=animal?T.animalModel(model.slice(5)):spawn(model);
          if(animal)T.animalPose(obj,.19);
          catalogScene.add(obj);
          obj.rotation.set(.39,-.43,-.11,'XYZ');
          const bounds=new G.Box3().setFromObject(obj),s=bounds.getSize(new G.Vector3());
          const f=.84/Math.max(s.x,s.y,.01);
          obj.scale.multiplyScalar(f);
          obj.position.copy(bounds.getCenter(new G.Vector3())).multiplyScalar(-f);
          obj.position.x+=i%cols+.5;obj.position.y+=Math.floor(i/cols)+.5;i++;
        }
        const alpha=renderer.getClearAlpha();
        renderer.setRenderTarget(sheet);renderer.setClearAlpha(0);
        renderer.render(catalogScene,eye);
        const pixels=new Uint8Array(size*size*4);
        renderer.readRenderTargetPixels(sheet,0,0,size,size,pixels);
        renderer.setRenderTarget(null);renderer.setClearAlpha(alpha);sheet.dispose();
        const out=document.createElement('canvas');out.width=out.height=tile;
        const c=out.getContext('2d'),data=c.createImageData(tile,tile);
        i=0;
        for(const key of catalog.keys()){
          for(let row=0;row<tile;row++){
            const a=4*((Math.floor(i/cols)*tile+row)*size+(i%cols)*tile);
            data.data.set(pixels.subarray(a,a+4*tile),4*(tile-1-row)*tile);
          }
          for(let p=0;p<data.data.length;p+=4)if(data.data[p+3]){
            for(let n=0;n<3;n++)data.data[p+n]=255*Math.pow(data.data[p+n]/255,.4545);
          }
          c.putImageData(data,0,0);stamps.set(key,out.toDataURL());i++;
        }
      }
      return stamps.get(id);
    }
    function scale(f){zoom=T.clamp(zoom*f,.71,1.83);}
    return {tilt(d){if(cam.userData.monument>.1&&!game.trip.flight&&!cave.active&&!game.rooms.active)tilt=T.clamp(tilt+d,-.32,1.12);},render,screen,ground,burst,move,warm:grotto.warm,scale,postcard,hint,stamp,redraw(){if(needsDraw)render(0,false,false);},resetCamera(){tilt=0;zoom=1;T.bearing=0;}};
  }
  T.view=view;
})(globalThis.Trail);

