// Vertical collision comes from the same upward-facing triangles as the
// Blender buildings. Bucket the projected triangles once, per shared model.
(function(T){
  'use strict';
  const {abs,min,max,floor,hypot}=Math,W=T.wild,shapes=new Map();
  const key=(x,z)=>floor(x*3)*64+floor(z*3);
  function register(name,xyz,indices){
    if(!shapes.has(name))shapes.set(name,{bins:new Map(),peak:0});
    const shape=shapes.get(name);
    for(let i=0;i<indices.length;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      const x=xyz[a],y=xyz[a+1],z=xyz[a+2],u=xyz[b]-x,v=xyz[b+2]-z,r=xyz[c]-x,s=xyz[c+2]-z;
      const det=u*s-v*r;
      if(abs(det)<1e-7||max(y,xyz[b+1],xyz[c+1])<1.54)continue;
      const p={x,y,z,u:s/det,v:-r/det,r:-v/det,s:u/det,h:xyz[b+1]-y,k:xyz[c+1]-y};
      shape.peak=max(shape.peak,y,xyz[b+1],xyz[c+1]);
      for(let j=floor(3*(x+min(0,u,r)));j<=floor(3*(x+max(0,u,r)));j++)
        for(let k=floor(3*(z+min(0,v,s)));k<=floor(3*(z+max(0,v,s)));k++){
          const id=j*64+k;
          if(!shape.bins.has(id))shape.bins.set(id,[]);
          shape.bins.get(id).push(p);
        }
    }
  }
  const matches=name=>/^(Yard|Barn|Cafe|Cottage|Clock|Mill|Stall|Bower|Hall|Crown|Shop|Watch|Porch)/.test(name);
  function load(library){
    shapes.clear();
    for(const obj of library.children){
      if(!matches(obj.name))continue;
      obj.traverse(m=>{
        if(!m.isMesh||!m.geometry.index||m.name==='Rotor')return;
        register(obj.name,m.geometry.attributes.position.array,m.geometry.index.array);
      });
    }
  }
  function sample(id,x,z){
    const tris=shapes.get(id)?.bins.get(key(x,z));
    let high=0;
    if(tris)for(const p of tris){
      const dx=x-p.x,dz=z-p.z,a=p.u*dx+p.v*dz,b=p.r*dx+p.s*dz;
      if(a>=-1e-5&&b>=-1e-5&&a+b<=1.00001)high=max(high,p.y+a*p.h+b*p.k);
    }
    return high;
  }
  const blocks=new Map(),buildings=[];
  function add(q,i=-1,base=null,sy=q.size){
    const parts=[],model=q.model;
    if(i<0||model.startsWith('Watch')||model==='Stall'||model==='Bower')parts.push([model,1]);
    else{
      const suffix=W.styles[i];
      parts.push(['Hall'+suffix,1],[model==='Workshop'?'Shop'+suffix:model,1]);
      if(model==='Workshop'||model==='PorchLog')parts.push(['Crown'+suffix,model==='PorchLog'&&i!==2?-1:1]);
    }
    const b={...q,sy,parts,base:base||q};if(!q.submerged)buildings.push(b);
    for(let u=W.ix(q.x-14);u<=W.ix(q.x+14);u++)for(let v=W.iz(q.z-14);v<=W.iz(q.z+14);v++){
      const k=W.code(u,v);if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push(b);
    }
  }
  const simple=(x,z,model,size=1)=>({x,z,model,size,c:1,s:0});
  for(const q of T.pads)add(q);
  add(simple(14.34,1.12,'Stall',.96));
  for(const b of W.towns){
    add(b.lodge,b.i,b.p,.96);
    for(const q of b.houses)add(q,b.i);
    for(const p of b.stops){
      if(p.yard){add({...simple(p.x,p.z-1.82,p.yard),origin:-1.82},-1,p);continue;}
      if(p.frame==='mill')add(simple(p.x,p.z-3.08,'WatchMill',.757),b.i,p);
      if(p.frame==='stall')add(simple(p.x,p.z-2.32,'Stall',1.44),b.i,p);
      if(p.frame==='gate')add(simple(p.x,p.z,'Bower'),b.i,p);
      if(p.frame==='gate'&&b.i===1)add(simple(p.x,p.z-3.41,'WatchDial',.793),b.i,p);
    }
  }
  for(const q of W.shelters)add(q,q.i);
  for(const q of W.ways[7].street)add(q,2);
  const empty=[],near=(x,z)=>blocks.get(W.code(W.ix(x),W.iz(z)))||empty;
  const level=b=>b.levelY??(b.levelY=b.submerged?T.land(b.x,b.z):T.floor(b.base.x,b.base.z));
  function surface(x,z){
    let y=W.trailRoof(x,z);
    const p=W.passAt(x,z);
    if(p){
      const u=abs(x-p.x),v=z-p.z,n=p.i*3+p.j;
      if(n===16){
        if(abs(v+5)<2&&abs(u-6)<2.04)y=p.base+8.12-.67*abs(u-6);
        else if(abs(v+5)<.87&&u<3.69||abs(v+4.72)<2.51&&abs(u-6)<2.44||
          abs(v+3.95)<1.74&&abs(u-3.13)<.94)y=p.base+4.53;
      }
      if(n===10&&abs(v+5)<1.39&&u<5.96)y=p.base+9.46-.077*u*u;
      if(n===7&&abs(v+7)<1.54&&u<4.67)y=p.base+7.46-.46*abs(v+7);
      if(n===7&&abs(v+13.68)<1.42&&u<2.78)y=T.land(p.x,p.z-13.68)+4.9-.54*abs(v+13.68);
      if(n===20&&abs(v+13.68)<1.49&&u<3.34)y=T.land(p.x,p.z-13.68)+4.94-.51*abs(v+13.68);
      if(n===20&&abs(v+17.4)<1.26&&u<2.99)y=T.land(p.x,p.z-17.4)+3.59-.5*abs(v+17.4);
      if(n===14){
        if(abs(x-p.x-3)<1.52&&abs(v+6)<1.4)y=p.base+7.32;
        if(abs(x-p.x-5.72)<1.95&&abs(v+6.91)<2.12)y=max(y,p.base+6.12);
        if(abs(x-p.x+5.47)<2.09&&abs(v-.69)<2.22)y=p.base+3.12-.105*(v-.69);
      }
      if(n===17){
        if(u<7.1&&abs(v+11.66)<4.97)y=p.base+5.66-.677*abs(u-4.88);
        if(u<3.69&&abs(v+11.77)<5.03)y=p.base+11.36-.96*u;
        const b=max(abs(x-p.x+4.76),abs(v+11.41));
        if(b<2.04)y=p.base+max(13.58,20.26-b*3.34);
      }
    }
    for(const b of near(x,z)){
      const dx=x-b.x,dz=z-b.z;
      if(abs(dx)>6||abs(dz)>6)continue;
      const u=(dx*b.c-dz*b.s)/b.size,v=(dz*b.c+dx*b.s)/b.size;
      for(const [id,sign] of b.parts){
        const h=sample(id,sign*u,sign*v+(b.origin||0));
        if(h>1.54)y=max(y,level(b)+b.sy*h);
      }
    }
    return y;
  }
  function at(x,z){
    // A webbed foot has area. A seam between shingles must not drop the goose.
    const y=max(surface(x,z),surface(x+.14,z),surface(x-.14,z),surface(x,z+.14),surface(x,z-.14));
    return Number.isFinite(y)?y+.018:null;
  }
  function sky(x,z,height=4.32){
    let y=T.floor(x,z)+height;
    const arch=W.trailAt(x,z,12);
    if(arch?.arch)y=max(y,arch.base+5.74-5*T.smooth(4,12,hypot(x-arch.x,z-arch.z)));
    if(arch?.kind==='spring'){
      const d=hypot(max(0,abs(x-arch.x)-1.81),z-arch.z+3.94);
      y=max(y,arch.base+4.37-5*T.smooth(.86,3.91,d));
    }
    const p=W.passAt(x,z);
    if(p){
      const n=p.i*3+p.j,span=[1,4,7,10,13,15,16,17,19,22].includes(n)?12:0;
      if(span)y=max(y,p.base+span*(1-T.smooth(8,21,hypot(x-p.x,z-p.z+5))));
      if(n===17){
        y=max(y,p.base+12.46*(1-T.smooth(7.3,19,hypot(x-p.x,z-p.z+11.7))));
        y=max(y,p.base+21.42*(1-T.smooth(2.8,10,hypot(x-p.x+4.76,z-p.z+11.41))));
      }
      if(n===14)y=max(y,p.base+8.43*(1-T.smooth(3.6,11,hypot(x-p.x-3,z-p.z+6))));
    }
    for(const b of near(x,z)){
      const d=hypot(x-b.x,z-b.z);
      if(d>13)continue;
      let peak=0;
      for(const [id] of b.parts)peak=max(peak,shapes.get(id)?.peak||0);
      const h=level(b)+peak*b.sy+.89;
      y=max(y,y+(h-y)*(1-T.smooth(5.1,12.5,d)));
    }
    return y;
  }
  function create(g,e,map,send){
    const a={on:false,y:null,fall:0,compression:0};
    function support(x,z){
      const y=at(x,z);
      return y!==null&&y>map.floor(x,z)+.06?y:null;
    }
    function land(){
      const h=support(g.x,g.z);
      a.on=h!==null;
      if(a.y==null)a.y=sky(g.x,g.z);
      a.fall=0;
      return a.on;
    }
    function reset(){a.on=false;a.y=null;a.fall=a.compression=0;}
    function tick(dt){
      a.compression=max(0,a.compression-dt);
      const floor=map.footing(g.x,g.z);
      if(e.flight){
        const to=max(floor+e.air.height,sky(g.x,g.z,e.air.height)),solid=support(g.x,g.z);
        a.on=false;a.fall=0;
        a.y=max(floor,solid??-Infinity,(a.y??floor)+T.clamp(to-(a.y??floor),-dt*11,dt*23));
        return;
      }
      if(a.y===null)return;
      const h=a.on?support(g.x,g.z):null;
      if(a.on&&h===null)a.on=false;
      const to=h??floor;
      if(a.y>to+.009){
        a.fall=min(15,a.fall+dt*25);a.y=max(to,a.y-a.fall*dt);
      }else a.y=to;
      if(a.y<=to+.009){
        if(a.fall>4)a.compression=.36;
        if(a.fall>6)send('sound',a.on?'knock':map.wet(g.x,g.z)?'splash':'drop');
        a.fall=0;a.y=a.on?to:null;
      }
    }
    function pass(x,z){
      if(!W.inside(x,z))return false;
      if(e.flight)return true;
      const h=support(x,z);
      if(a.on&&h!==null)return h<=a.y+.54;
      return !map.blocked(x,z)&&(h===null||a.y>h);
    }
    return Object.assign(a,{tick,land,reset,pass,restore(x,z){
      const h=support(x,z);if(h===null)return false;
      Object.assign(g,{x,z});a.on=true;a.y=h;return true;
    }});
  }
  T.roofs={matches,register,load,buildings,surface,at,sky,create};
})(globalThis.Trail);
