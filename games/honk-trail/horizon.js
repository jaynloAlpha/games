// Coarse far terrain shares the same height function as the walking surface.
// Fixed world tiles, no depth writes over the detailed floor near the camera.
(function(T,G){
  'use strict';
  const W=T.wild,{cos,sin,PI,abs,min,max,hypot,floor}=Math;
  const rgb=c=>new G.Color(c).convertSRGBToLinear();
  T.horizon=function(scene,kit,game,mobile){
    const tiles=new Map(),queue=[];
    const grass=W.regions.map(r=>rgb(r.grass)),water=rgb(0x458d99),cliff=rgb(0x867e69);
    const colors=[0x588749,0xc46932,0x527f54,0x839346,0x9b6939,0x286353,0xa9c6d4,0x506688].map(rgb);
    const mat=new G.MeshLambertMaterial({vertexColors:true}),origin={value:new G.Vector2()};
    mat.onBeforeCompile=s=>{
      s.uniforms.valleyOrigin=origin;
      s.vertexShader='uniform vec2 valleyOrigin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float range=length(position.xz-valleyOrigin);
        transformed.y-= (1.-smoothstep(35.,81.,range))*7.;
      `);
    };
    function tile(x,z){
      const n=mobile?8:12,step=72/n,pos=[],tint=[],tri=[];
      const put=(x,y,z,c,a)=>{pos.push(x,y,z);tint.push(c.r*a,c.g*a,c.b*a);};
      const c=new G.Color();
      for(let v=0;v<=n;v++)for(let u=0;u<=n;u++){
        const a=x+step*u,b=z+step*v,y=T.land(a,b),i=W.sector(a,b);
        c.copy(grass[i]).lerp(cliff,i===6?0:min(.5,max(0,(y-15)*.014)));
        put(a,max(-.28,y)-.77,b,y<-.21?water:c,.79+.06*sin(b*.49+a*.41));
        const j=u+v*(n+1);
        if(u&&v)tri.push(j-n-2,j-1,j,j-n-2,j,j-n-1);
      }
      // Small clumps break up distant hilltops without individual tree actors.
      const random=W.random(x,z,803);
      for(let k=0;k<(mobile?11:18);k++){
        const a=x+random()*72,b=z+random()*72,y=T.land(a,b);
        if(y<.08||W.front.at(a,b,73)||W.front.approach(a,b)||W.inTown(a,b)||W.passAt(a,b)||W.roadNet.on(a,b,3))continue;
        // Interpolate the actual coarse triangle below the trunk. On a
        // steep ridge the full-resolution height may sit metres above it.
        const u=(a-x)/step,v=(b-z)/step,dx=u-floor(u),dz=v-floor(v);
        const at=floor(u)+floor(v)*(n+1),height=k=>pos[3*(at+k)+1];
        const ground=height(0)*(1-max(dx,dz))+height(n+2)*min(dx,dz)
          +(dx>dz?height(1):height(n+1))*abs(dx-dz);
        if(ground<-.65)continue;
        const region=W.sector(a,b),r=1.12+random()*1.42;
        const leaf=colors[region],fir=region>=4&&region<=6;
        const h=r*(fir?1.37:1.09),lean=sin(a*7+b)*.209,twist=cos(a+b);
        const j=pos.length/3;
        const bands=fir?[[.14,-1,.37],[.091,.59,.48],[.97,.54,.53],[.57,1.13,.84],
          [.81,1.02,.6],[.35,1.69,.99],[.56,1.49,.69],[.04,2.47,1.29]]:
          [[.15,-1,.37],[.125,.77,.5],[.71,.88,.53],[.95,1.45,.76],[.77,2.02,1.04],[.26,2.37,1.23]];
        for(let layer=0;layer<bands.length;layer++){
          const [w,v,light]=bands[layer];
          for(let u=0;u<6;u++){
            const theta=u*PI/3+layer*.17+twist,t=sin(3*theta+b);
            const width=w*r*(1+.125*t),tilt=layer<2?0:lean*v;
            put(a+width*cos(theta)+tilt,ground+v*h+.12*w*t,b+width*sin(theta),
              layer<2?cliff:leaf,light*(1+.081*t));
            if(layer){
              const m=j+6*layer+u,n=j+6*layer+(u+1)%6;
              tri.push(m-6,m,n,n,n-6,m-6);
            }
          }
        }
        // A low, offset spray catches the sun on one shoulder of the tree.
        // Two staggered rings share a single tip and sit inside the main crown.
        if(!fir){
          const angle=a*2.1+b*1.19,rx=a+.73*r*cos(angle),rz=b+.73*r*sin(angle);
          const cy=ground+(1.25+.19*twist)*h,first=pos.length/3;
          put(rx,cy-.62*h,rz,leaf,.44);
          for(let i=0;i<5;i++){
            const t=angle+i*PI*.4;
            put(rx+r*.67*cos(t),cy+.1*h*sin(2*t),rz+r*.67*sin(t),leaf,.66+.08*sin(t));
            put(rx+r*.43*cos(t),cy+.44*h,rz+r*.43*sin(t),leaf,.96+.13*sin(t));
          }
          put(rx-.09*r,cy+.64*h,rz,leaf,1.13);
          for(let i=0;i<5;i++){
            const m=first+1+2*i,n=first+1+2*((i+1)%5);
            tri.push(first,m,n,m,m+1,n+1,n+1,n,m,m+1,first+11,n+1);
          }
        }
        const top=j+(bands.length-1)*6;
        for(let u=1;u<5;u++)tri.push(top,top+u+1,top+u);
      }
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(tint,3));geo.setIndex(tri);
      geo.computeVertexNormals();const m=new G.Mesh(geo,mat);m.layers.set(2);scene.add(m);return m;
    }
    // Cache in model space, once per architecture, rather than guessing
    // a distant roof colour and shape from the district number.
    const patterns=new Map();
    function pattern(q,i,far){
      const id=i+'/'+q.model+'/'+far;
      if(!patterns.has(id)){
        const house=kit.building(q.model,i);
        patterns.set(id,T.survey.reduce(house,far?.46:.21));
      }
      return patterns.get(id);
    }
    const skylines=new Map();
    const split=mobile?84:109;
    function skyline(b,far){
      const plots=[],pos=[],rgb=[],centres=[],indices=[],pt=new G.Vector3();
      for(const q of [b.lodge,...b.houses]){
        const level=q===b.lodge?b.y:T.floor(q.x,q.z);
        const shape=pattern(q,b.i,far),{position,color}=shape.attributes;
        const c=cos(q.yaw||0),s=sin(q.yaw||0),sy=q===b.lodge?.96:q.size;
        const offset=pos.length/3,start=indices.length;
        for(let i=0;i<position.count;i++){
          pt.fromBufferAttribute(position,i);centres.push(q.x,q.z);
          pos.push(q.x+q.size*(pt.x*c+pt.z*s),level+pt.y*sy,q.z+q.size*(pt.z*c-pt.x*s));
          rgb.push(color.getX(i),color.getY(i),color.getZ(i));
        }
        for(const index of shape.index.array)indices.push(offset+index);
        plots.push({q,start,end:indices.length});
      }
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(rgb,3));
      geo.setAttribute('plot',new G.Float32BufferAttribute(centres,2));
      geo.setIndex(indices);geo.computeVertexNormals();
      const m=new G.Mesh(geo,T.survey.townMaterial(origin,split,far)),idx=geo.index,all=idx.array.slice();
      m.name='town-'+b.i+(far?'-skyline':'-middle');
      m.layers.set(2);scene.add(m);
      let last=-1;
      return (p,near,radius)=>{
        if(T.dist(p,b.p)>radius+88){m.visible=false;return;}
        let mask=0;
        for(let i=0;i<plots.length;i++){
          const q=plots[i].q,d=T.dist(q,p);
          if(d>radius||(far?d<split-9:d>split+9))continue;
          const present=q===b.lodge?game.trip.towns.view?.i===b.i:near===b&&d<(mobile?43:57);
          if(!present)mask|=1<<i;
        }
        m.visible=mask!==0;
        if(mask===last)return;
        last=mask;let offset=0;
        for(let i=0;i<plots.length;i++)if(mask&(1<<i)){
          const {start,end}=plots[i];
          idx.array.set(all.subarray(start,end),offset);offset+=end-start;
        }
        geo.setDrawRange(0,offset);idx.needsUpdate=true;
      };
    }
    let prevI,prevJ,previous;
    return (p,t)=>{
      origin.value.set(p.x,p.z);
      const flying=game.trip.flight,radius=flying?(mobile?297:354):142;
      const ci=floor(p.x/72),cj=floor(p.z/72);
      if(ci!==prevI||cj!==prevJ||previous!==radius){
        prevI=ci;prevJ=cj;previous=radius;
        queue.length=0;
        for(const [k,m] of tiles)if(hypot(m.cx-p.x,m.cz-p.z)>radius+174){
          m.removeFromParent();m.geometry.dispose();tiles.delete(k);
        }
        const reach=Math.ceil(radius/72)+1;
        for(let i=ci-reach;i<=ci+reach;i++)for(let j=cj-reach;j<=cj+reach;j++){
          const k=W.code(i,j),cx=i*72+36,cz=j*72+36,d=hypot(cx-p.x,cz-p.z);
          if(!tiles.has(k)&&d<radius+92)queue.push({k,cx,cz,d});
        }
        queue.sort((a,b)=>b.d-a.d);
      }
      // The fog expands while the next rings stream in. Keep the near band
      // complete on a teleport, then amortize the remainder over frames.
      let budget=mobile?3:5;
      while(queue.length&&(budget-->0||queue[queue.length-1].d<104)){
        const {k,cx,cz}=queue.pop(),m=tile(cx-36,cz-36);
        m.cx=cx;m.cz=cz;tiles.set(k,m);
      }
      for(const m of tiles.values())m.visible=hypot(m.cx-p.x,m.cz-p.z)<radius+66;
      const near=W.inTown(p.x,p.z,43);
      for(const b of W.towns){
        const distance=T.dist(p,b.p);
        if(!skylines.has(b)&&distance<radius+88)skylines.set(b,{far:skyline(b,true)});
        const town=skylines.get(b);
        if(!town)continue;
        if(!town.middle&&distance<split+97)town.middle=skyline(b,false);
        town.far(p,near,radius);town.middle?.(p,near,radius);
      }
    };
  };
})(globalThis.Trail,THREE);
