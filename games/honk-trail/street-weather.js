// The roof registry already knows each building's orientation and ground
// plane. Reuse the same transform for the spouts, fires and shelter sound.
(function(T,G){
  'use strict';
  const {sin,cos,abs,min,max,exp}=Math;
  const edges=[[3.36,2.99],[3.39,3.02],[3.52,3.17],[3.31,2.91],
    [3.31,3.14],[3.46,2.61],[3.56,3.04],[3.28,3.05]];
  function house(b){
    const [crown,sign]=b.parts.find(([name])=>name.startsWith('Crown'))||[];
    const region=b.parts[0][0].startsWith('Hall')?T.wild.styles.indexOf(b.parts[0][0].slice(4)):-1;
    const cafe=b.model==='Cafe',cottage=b.model==='Cottage',barn=b.model==='Barn';
    if(!cafe&&!cottage&&!barn&&region<0)return;
    const [w,h]=region>=0?edges[region]:barn?[3.18,2.85]:[3.298,cafe?3.18:3.43];
    const y=T.floor(b.base.x,b.base.z);
    function point(u,v,up){
      return {x:b.x+(u*b.c+v*b.s)*b.size,z:b.z+(v*b.c-u*b.s)*b.size,y:y+b.sy*up};
    }
    const chimneys=[];
    if(cafe||cottage)chimneys.push(point(-1.794,-1.013,6.01));
    if(crown&&region===4){
      chimneys.push(point(1.61*sign,-.848*sign,6.88),point(-1.891*sign,-1.014*sign,6.03));
    }else if(crown&&[0,5,6].includes(region))chimneys.push(point(-1.944*sign,-.628*sign,region?6.405:6.167));
    const lips=[];
    for(const d of [-1,1])for(const offset of [-1.92,-.67,.65,1.89]){
      const q=point(d*w,offset,h-.06);q.ground=T.land(q.x,q.z);lips.push(q);
    }
    return {b,y,w,h,chimneys,lips,cafe,region};
  }
  function furniture(a){
    const {b,w,h}=a,root=new G.Group();
    const box=new G.BoxGeometry(),cylinder=new G.CylinderGeometry(1,1,1,10);
    const paint=new G.MeshLambertMaterial();
    function piece(geo,c,x,y,z,sx,sy,sz){
      const mat=paint.clone();mat.color.setHex(c).convertSRGBToLinear();
      const m=new G.Mesh(geo,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);
      root.add(m);return m;
    }
    // The downpipe feeds a rain barrel. Keep the porch and steps clear.
    const copper=0x527879,oak=0xa76239,iron=0x453841;
    for(const d of [-1,1]){
      const x=d*w;
      piece(box,copper,x,h-.04,0,.151,.141,4.896);
      for(const z of [-2.2,-.68,.68,2.2])piece(box,iron,x,h-.046,z,.18,.157,.062);
      piece(cylinder,copper,x,(h+1.24)*.5,-1.87,.077,h-1.24,.077);
      piece(cylinder,iron,x,1.25,-1.87,.102,.085,.102);
      piece(cylinder,oak,x,.47,-1.87,.463,.97,.463);
      for(const level of [.184,.722,.937])piece(cylinder,iron,x,level,-1.87,.485,.067,.485);
      piece(cylinder,0x568e97,x,.981,-1.87,.411,.025,.411);
    }
    if(a.cafe||b.model==='Cottage'||a.region===6){
      for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
        const x=-w-.37+.262*(i+.5*j),z=-.18+.081*sin(i*7+j),y=.143+j*.221;
        piece(cylinder,i%2?0x683925:0x794633,x,y,z,.14,1.314,.14).rotation.x=Math.PI/2;
        piece(cylinder,0xe5b575,x,y,z+.66,.112,.024,.112).rotation.x=Math.PI/2;
      }
    }
    T.bakeScenery(root);
    root.name='Rain barrels';root.traverse(m=>{m.castShadow=false;m.layers.set(2);});
    return root;
  }
  T.streetWeather=function(scene,game,low){
    const {goose:g,life:l}=game;
    const homes=T.roofs.buildings.map(house).filter(Boolean),near=[],dummy=new G.Object3D();
    // Identical roofing profiles share their baked geometry across the valley.
    const kits=new Map();
    function place(a){
      const {b}=a,key=a.region<0?b.model:a.region;
      if(!kits.has(key))kits.set(key,furniture(a));
      const root=kits.get(key).clone();
      root.position.set(b.x,a.y,b.z);root.rotation.y=Math.atan2(b.s,b.c);
      root.scale.set(b.size,b.sy,b.size);
      scene.add(root);root.updateMatrixWorld(true);root.userData.fixedWorld=true;
      return root;
    }
    const weather=game.street={rain:0,shelter:0,canopy:0,wind:0};
    const trees=game.map.decor.filter(o=>o.model.startsWith('Tree'));
    function stream(geo,maxCount,color,opacity){
      const m=new G.InstancedMesh(geo,new G.MeshBasicMaterial({color:new G.Color(color).convertSRGBToLinear(),
        transparent:true,depthWrite:false,opacity}),maxCount);
      m.frustumCulled=false;m.visible=false;m.count=0;scene.add(m);
      return m;
    }
    const smoke=stream(new G.IcosahedronGeometry(1,1),low?32:72,0xf4ebdd,.194);
    const drops=stream(new G.SphereGeometry(1,5,3),low?44:92,0xc4e8f5,.71);
    const ripples=stream(new G.RingGeometry(.77,1,10),low?22:42,0xd9f6ff,.52);
    const streams=[smoke,drops,ripples];
    function add(m,x,y,z,r,h,tilt=0){
      if(m.count>=m.instanceMatrix.count||r<.001)return;
      dummy.rotation.set(tilt,0,0);dummy.scale.set(r,h,r);dummy.position.set(x,y,z);dummy.updateMatrix();
      m.setMatrixAt(m.count++,dummy.matrix);
    }
    let px=Infinity,pz=Infinity,last=-1,check=-1;
    return (t,dt)=>{
      if(abs(px-g.x)+abs(pz-g.z)>5){
        for(const a of near)if(a.props)a.props.visible=false;
        near.length=0;px=g.x;pz=g.z;
        for(const a of homes)if(abs(a.b.x-px)<35&&abs(a.b.z-pz)<35)near.push(a);
        check=-1;
      }
      if(t>=check||t<check-.24){
        check=t+.19;
        weather.canopy=game.trip.canopy||0;
        if(abs(g.x)<51&&abs(g.z)<38)for(const o of trees)weather.canopy+=1-T.smooth(2,8,T.dist(g,o));
        const roof=T.roofs.surface(g.x,g.z);
        weather.shelter=!game.trip.flight&&!game.trip.roof.on&&roof>game.map.floor(g.x,g.z)+1.48?1:0;
        for(const a of near){
          const show=T.dist(g,a.b)<(low?19:25);
          if(show&&!a.props)a.props=place(a);
          if(a.props)a.props.visible=show;
        }
      }
      const squall=.81+.13*sin(g.x*.052+t*.54)+.088*cos(g.z*.075-t*.53);
      const goal=min(1,l.rain*(squall+.2*game.nature.storm));
      weather.rain+=(goal-weather.rain)*(dt?1-exp(-dt*4):1);
      weather.wind=.38+.18*sin(t*.54)+.73*game.nature.gale;
      if(t>last&&t-last<(low?.05:.026))return;
      last=t;
      for(const m of streams)m.count=0;
      const wet=max(weather.rain,.58*(l.damp||0));
      for(const a of near){
        const d=T.dist(g,a.b);if(d>(low?19:26))continue;
        const weight=1-T.smooth(low?14:19,low?19:26,d);
        for(const q of a.chimneys){
          const phase=t*.29+q.x*.346+q.z*.235;
          const fire=a.cafe||a.region===4||l.clock<110||l.clock>295||a.region===6||wet>.26;
          if(!fire)continue;
          for(let i=0;i<6;i++){
            const f=phase+i/6,u=f-Math.floor(f),r=(.131+.315*u)*sin(u*Math.PI)**.59*weight;
            const drift=u*u*weather.wind;
            add(smoke,q.x+drift*2.11+.115*sin(phase*9+u*7),q.y+u*2.33,q.z+.794*drift,r,r*.86);
          }
        }
        if(wet<.12||game.trip.flight)continue;
        for(let i=0;i<a.lips.length;i++){
          const q=a.lips[i],f=t*(.57+.85*wet)+i*.37+q.z*.42,u=f-Math.floor(f);
          if(i%4===0||wet<.51&&i%2)continue;
          const y=q.y-(q.y-q.ground)*u*u*1.65;
          if(y>q.ground)add(drops,q.x,y,q.z,.029*weight*wet,.037+.123*u);
          else add(ripples,q.x,q.ground+.042,q.z,(u-.77)*.91*weight,(u-.77)*.91,-Math.PI/2);
        }
      }
      for(const m of streams){
        m.visible=m.count>0;
        if(m.visible)m.instanceMatrix.needsUpdate=true;
      }
    };
  };
})(globalThis.Trail,THREE);
