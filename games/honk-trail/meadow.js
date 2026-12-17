// Rounded timber, hand-shaped pebbles and compact instanced ground cover.
(function(T,G){
  const {PI,cos,sin}=Math;
  T.roundBlock=function(w=1,h=1,d=1,r=.035){
    // Four rings per axis leave a flat centre and a small rolled edge.
    const geo=new G.BoxGeometry(w,h,d,3,3,3);
    const {position:p,normal:n}=geo.attributes;
    r=Math.min(r,w*.32,h*.32,d*.32);
    const a=new G.Vector3(),b=new G.Vector3();
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i);
      b.set(Math.sign(a.x)*(w/2-r),Math.sign(a.y)*(h/2-r),Math.sign(a.z)*(d/2-r));
      a.set(Math.abs(a.x)>w*.4?Math.sign(a.x):0,Math.abs(a.y)>h*.4?Math.sign(a.y):0,
            Math.abs(a.z)>d*.4?Math.sign(a.z):0).normalize();
      n.setXYZ(i,a.x,a.y,a.z);
      b.addScaledVector(a,r);
      p.setXYZ(i,b.x,b.y,b.z);
    }
    return geo;
  };
  T.pebble=function(){
    const geo=new G.SphereGeometry(1,12,7),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const k=1+.13*sin(4*x+2*z+.8*y)-.11*y;
      p.setXYZ(i,x*k+.12*y,y*(1-.17*y)+.11*x-.06*z,z*k);
    }
    geo.computeVertexNormals();return geo;
  };
  function sprig(kind){
    const pos=[],idx=[],col=[];
    const bloom=kind===1,reed=kind===2;
    function oval(a,tilt,w,h,d,rise,tint,curve=0){
      const base=pos.length/3,c=new G.Color(tint).convertSRGBToLinear();
      for(let j=0;j<=4;j++){
        const t=j*PI/4,k=sin(t),u=-cos(t);
        for(let i=0;i<6;i++){
          const f=i*PI/3,x=k*cos(f)*w*(1+.18*u),y=(u+.81)*h,z=k*sin(f)*d+curve*(u+1)**2;
          const l=y*sin(tilt)+z*cos(tilt),light=.81+u*.17;
          pos.push(cos(a)*x+sin(a)*l,rise+y*cos(tilt)-z*sin(tilt),-sin(a)*x+cos(a)*l);
          col.push(c.r*light,c.g*light,c.b*light);
          if(j){
            const m=base+(j-1)*6+i,n=base+(j-1)*6+(i+1)%6;
            idx.push(m,m+6,n,n,m+6,n+6);
          }
        }
      }
    }
    for(let i=0;i<(reed?6:4);i++){
      const a=i*2.4;
      oval(a,reed?.17+.082*i:.756+.286*cos(a),reed?.05:.043+.009*sin(i),reed?.27+.094*cos(a):.085+.019*sin(a),
        reed?.023:.016,.01,[0x86b74e,0xa2c760,0x78b662,0x6aa053][i%4],reed?.026:.008);
    }
    if(bloom){
      for(let i=0;i<5;i++)oval(i*PI*.4,1.34,.034,.039,.015,.132,0xfffbe2);
      oval(0,0,.032,.025,.032,.13,0xffb435);
    }
    const geo=new G.BufferGeometry();
    geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new G.Float32BufferAttribute(col,3));
    geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  T.sprig=sprig;
  T.groundCover=function(scene,groups){
    const mat=new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide});
    const temp=new G.Object3D(),cells=[];
    groups.forEach((list,i)=>{
      const geometry=sprig(i),bins=new Map();
      for(const entry of list){
        const key=Math.floor(entry[0]/12)+16*Math.floor(entry[1]/12);
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(entry);
      }
      for(const points of bins.values()){
        const m=new G.InstancedMesh(geometry,mat,points.length);
        const x=Math.floor(points[0][0]/12)*12+6,z=Math.floor(points[0][1]/12)*12+6;
        points.forEach(([u,v,scale,yaw],j)=>{
          temp.position.set(u,T.land(u,v)+.004,v);
          temp.rotation.y=yaw;temp.scale.set(1.19*scale,scale,1.19*scale);
          temp.updateMatrix();m.setMatrixAt(j,temp.matrix);
        });
        m.receiveShadow=true;m.frustumCulled=false;scene.add(m);cells.push({x,z,m});
      }
    });
    return (p,range)=>{for(const {x,z,m} of cells)m.visible=Math.hypot(x-p.x,z-p.z)<range+8.6;};
  };
})(globalThis.Trail,THREE);
