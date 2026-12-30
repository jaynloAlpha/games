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
  // The gutters, barrels and firewood use the same local offsets in the
  // renderer and in pathfinding, even when a house faces a diagonal street.
  const edges=[[3.36,2.99],[3.39,3.02],[3.52,3.17],[3.31,2.91],
    [3.31,3.14],[3.46,2.61],[3.56,3.04],[3.28,3.05]];
  function fittings(b,i){
    const regional=b.parts[0][0].startsWith('Hall'),barn=b.model==='Barn',cafe=b.model==='Cafe';
    if(!regional&&!barn&&!cafe&&b.model!=='Cottage')return;
    const [w,h]=regional?edges[i]:barn?[3.18,2.85]:[3.298,cafe?3.18:3.43];
    const narrow=W.shelters.includes(b.base);
    const barrel=narrow?0:regional?3.86:w+.27;
    const logs=!narrow&&(!regional&&!barn||i===6)?-w-.288:0;
    return {w,h,barrel,back:-1.87,logs,region:regional?i:-1};
  }
  function yardBlocked(x,z,margin){
    for(const b of near(x,z)){
      const a=b.eaves;
      if(!a?.barrel||abs(x-b.x)>6||abs(z-b.z)>6)continue;
      const dx=(x-b.x)/b.size,dz=(z-b.z)/b.size,r=margin/b.size;
      const u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c;
      if((abs(u)-a.barrel)**2+(v-a.back)**2<(.477+r)**2)return true;
      if(a.logs&&abs(u-a.logs)<.41+r&&abs(v+.18)<.688+r)return true;
    }
    return false;
  }
  function add(q,i=-1,base=null,sy=q.size){
    const parts=[],model=q.model;
    if(i<0||model.startsWith('Watch')||model==='Stall'||model==='Bower')parts.push([model,1]);
    else{
      const suffix=W.styles[i];
      parts.push(['Hall'+suffix,1],[model==='Workshop'?'Shop'+suffix:model,1]);
      if(model==='Workshop'||model==='PorchLog')parts.push(['Crown'+suffix,model==='PorchLog'&&i!==2?-1:1]);
    }
    const b={...q,sy,parts,base:base||q};if(!q.submerged)buildings.push(b);
    if(!q.submerged)b.eaves=fittings(b,i);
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
    let y=max(W.skyRoutes?.structure(x,z)??-Infinity,W.yards?.roof(x,z)??-Infinity,W.trailRoof(x,z),W.front?.top(x,z)??-Infinity);
    const p=W.passAt(x,z);
    if(p){
      const u=abs(x-p.x),v=z-p.z,n=p.i*3+p.j;
      if(p.beams)for(const [a,h,b,w,l,d] of p.beams)
        if(abs(x-p.x-a)<=w*.5&&abs(v-b)<=d*.5)y=max(y,p.base+h+l*.5);
      if(n===16){
        if(abs(v+5)<1.956&&abs(u-6)<1.947)y=p.base+8.21-.674*abs(u-6);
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
    let y=max(T.floor(x,z)+height,W.skyRoutes?.headroom(x,z)??-Infinity);
    const yard=W.yards?.at(x,z,4);
    if(yard&&!yard.buildings.length)y=max(y,yard.base+7.3*(1-T.smooth(6,12,hypot(x-yard.x,z-yard.z+4))));
    const wonder=W.front?.at(x,z,105);
    if(wonder)for(const b of wonder.blocks){
      const d=hypot(max(0,abs(x-wonder.x-b.u)-b.w),max(0,abs(z-wonder.z-b.v)-b.d));
      if(b.stair)continue;
      const clear=b.monument?min(28,b.h*.43+5):wonder.j===6?2.54:12;
      if(wonder.j===6&&abs(x-wonder.x)<4&&z-wonder.z> -19&&z-wonder.z<20&&height<4.4)continue;
      y=max(y,wonder.base+(b.h+1.1)*(1-T.smooth(.1,clear,d)));
    }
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
    const a={on:false,y:null,fall:0,compression:0,shelter:null,room:null,lift:null};
    function support(x,z,level=a.on?a.y:null){
      // Pick the balcony instead of snapping to the outer roof over it.
      if(level!==null){
        const p=W.front?.at(x,z,89);
        if(p){
          const u=x-p.x,v=z-p.z,local=level-p.base;
          const t=W.heritage.towerAt(p,u,v,.6);
          if(t&&abs(local-t.level)<.65)return p.base+t.level+.018;
          const deck=W.heritage.level(p,u,v,local);
          if(deck!==null&&abs(local-deck)<.68)return p.base+deck+.018;
          if(abs(local-p.hall.y)<.7&&W.monuments.gallery(p,u,v))return p.base+p.hall.y+.018;
        }
      }
      const y=at(x,z),comb=a.combAt?.(x,z);
      if(comb!=null)return max(y??-Infinity,comb);
      return y!==null&&y>map.floor(x,z)+.06?y:null;
    }
    // Manual take-off inside a nave uses the space below the vault. A
    // cross-country flight approaching from above still clears the roof.
    // Launching inside a lift shaft must never pull the goose through the
    // roof. A low flight leaves through a doorway, a high flight via a bay.
    function towerRoom(){
      if(g.route.length&&e.pin)return null;
      if(a.room)return a.room;
      if(!a.on&&a.y!==null)return null;
      const p=W.front?.at(g.x,g.z,88);
      if(!p)return null;
      const t=W.heritage.towerAt(p,g.x-p.x,g.z-p.z);
      if(!t||a.on&&abs(a.y-p.base-t.level)>.6)return null;
      return {p,t,deck:a.on?t.level:0};
    }
    function sheltered(){
      if(g.route.length&&e.pin)return null;
      if(a.shelter)return a.shelter;
      if(a.y!==null&&!a.on)return null;
      const p=W.front?.at(g.x,g.z,80);
      if(!p)return null;
      const h=p.hall,u=g.x-p.x,v=g.z-p.z;
      if(p.j===7||!a.on&&W.heritage.towerAt(p,u,v))return null;
      if(v<h.back-1||v>h.z+3||abs(u-h.x)>h.r+5||a.on&&a.y>p.base+h.y+.6)return null;
      return p;
    }
    function upper(p){
      const u=g.x-p.x,v=g.z-p.z;
      if(p.j!==12){
        const d=W.heritage.level(p,u,v,a.y-p.base);
        return d!==null&&a.y>=p.base+d-.1?d:0;
      }
      return a.y>p.base+p.hall.y-.1&&(W.monuments.gallery(p,u,v)||abs(v-p.hall.z)<3.12&&abs(u)<=33);
    }
    const bridge=W.skyRoutes?.portals.find(p=>p.bridge),grove=W.front?.list[10];
    function below(x,z){
      if(!bridge||abs(x-bridge.x)>=bridge.r||abs(z-bridge.z)>2.12||a.on)return false;
      // Enter the ravine from either bank, never from the deck above.
      return a.under||(a.y??map.floor(g.x,g.z))<W.ways[4].base+2.35;
    }
    function underTrees(x,z){
      return grove&&abs(x-grove.x)<16.91&&abs(z-grove.z+6)<5.83;
    }
    function land(){
      if(a.grove||a.belowComb){a.grove=a.belowComb=false;a.on=false;a.fall=0;return false;}
      if(a.room){
        const {p,deck}=a.room;
        a.on=deck>0;a.shelter=a.room=null;a.fall=0;
        if(a.on)a.y=p.base+deck+.018;
        return a.on;
      }
      if(a.shelter){
        const p=a.shelter;
        const deck=upper(p);a.on=!!deck;a.shelter=null;a.fall=0;
        if(a.on)a.y=p.base+(p.j===12?p.hall.y:deck)+.018;
        return a.on;
      }
      const gate=W.skyRoutes?.portals.find(p=>abs(p.x-g.x)<p.r&&abs(p.z-g.z)<p.span);
      if(gate&&a.y!==null&&a.y<(gate.bridge?W.ways[4].base:map.floor(g.x,g.z))+2.1){
        // Folding under a lintel must not teleport the player on top of it.
        a.on=false;a.fall=0;
        if(gate.bridge)a.under=true;
        return false;
      }
      const h=support(g.x,g.z);
      a.on=h!==null;
      if(a.y==null)a.y=sky(g.x,g.z);
      a.fall=0;
      return a.on;
    }
    function board(p,t,down){
      if(a.lift||e.flight)return;
      a.lift={p,t,down,elapsed:0,duration:1.48+t.level*.067,x:g.x,z:g.z};
      a.on=true;a.fall=0;g.route=[];send('sound','knock');
    }
    function carry(dt){
      const r=a.lift,{p,t,down}=r;
      const progress=min(1,(r.elapsed+=dt)/r.duration);
      const fraction=T.smooth(.12,1,progress),snap=T.smooth(0,.18,progress);
      Object.assign(g,{x:r.x+(p.x+t.u-r.x)*snap,z:r.z+(p.z+t.v-r.z)*snap,speed:0});
      a.y=p.base+.018+t.level*(down?1-fraction:fraction);
      a.on=true;a.fall=0;
      if(progress<1)return;
      a.lift=null;
      if(down){a.on=false;a.y=null;}
      send('sound',down?'knock':'happy');send('save');
    }
    function reset(){a.belowComb=a.grove=a.under=false;a.room=a.lift=null;a.shelter=null;a.on=false;a.y=null;a.fall=a.compression=0;}
    let priorX=g.x,priorZ=g.z;
    function tick(dt){
      // A relocation between distant peaks is not a vertical dive. Forget
      // the previous flight height, but preserve a restored landing or lift.
      if(e.flight&&!a.lift&&hypot(g.x-priorX,g.z-priorZ)>48)reset();
      priorX=g.x;priorZ=g.z;
      a.compression=max(0,a.compression-dt);
      if(e.aerial?.ride)return;
      if(a.lift){e.flight=false;carry(dt);return;}
      const under=below(g.x,g.z);
      const floor=under?T.land(g.x,g.z):map.footing(g.x,g.z);
      if(!under)a.under=false;
      if(e.flight){
        if(under&&(a.under||abs(g.z-bridge.z)<1.41)){
          a.under=true;a.on=false;a.fall=0;
          a.y=max(floor,(a.y??floor)+T.clamp(floor+min(1.42,e.air.height)-(a.y??floor),-dt*17,dt*12));
          return;
        }
        const span=a.combAt?.(g.x,g.z);
        if(span!=null&&!a.on&&(a.belowComb||a.y===null||a.y<span-2.8&&e.air.low>.6)){
          a.belowComb=true;a.fall=0;
          const target=min(span-3.08,floor+e.air.height);
          a.y=max(floor,(a.y??floor)+T.clamp(target-(a.y??floor),-dt*11,dt*13));
          return;
        }
        a.belowComb=false;
        // A take-off beneath the treehouses stays in the lower storey.
        // The basket at the open edge is a clear ascent to the upper deck.
        if(underTrees(g.x,g.z)&&!a.on&&(a.grove||a.y===null&&g.z<grove.z-1.5||
          a.y!==null&&a.y<grove.base+8.6&&e.air.low>.6)){
          a.grove=true;a.fall=0;
          const target=min(grove.base+8.3,floor+e.air.height);
          a.y=max(floor,(a.y??floor)+T.clamp(target-(a.y??floor),-dt*11,dt*13));
          return;
        }
        a.grove=false;
        // A deliberate low approach enters the opening, including the
        // ravine below the bridge. Through traffic clears the roof as usual.
        const gate=e.aerial?.opening(g.x,g.z);
        if(gate&&abs(g.x-gate.x)<gate.r&&(!gate.ice||e.air.low>.6)){
          const ground=gate.bridge?W.ways[4].base:floor;
          const target=ground+min(1.42,e.air.height);
          a.y=max(ground,(a.y??ground)+T.clamp(target-(a.y??ground),-dt*17,dt*12));
          a.on=false;a.fall=0;return;
        }
        const local=towerRoom();
        if(local){
          const {p,t,deck}=local;
          if(W.heritage.towerAt(p,g.x-p.x,g.z-p.z,.7)===t){
            a.shelter=p;a.room=local;a.fall=0;a.on=false;
            const base=p.base+deck;
            const target=base+min(1.52,e.air.height+(deck?1:0));
            a.y=max(base,(a.y??base)+T.clamp(target-(a.y??base),-dt*9,dt*9));
            return;
          }
        }
        if(a.room)a.shelter=a.room=null;
        const p=sheltered();
        a.shelter=null;
        if(p&&g.z-p.z>=p.hall.back-4&&g.z-p.z<=p.hall.z+4.1&&abs(g.x-p.x-p.hall.x)<p.hall.r+6){
          a.shelter=p;
          const deck=upper(p);
          const base=deck?p.base+(p.j===12?p.hall.y:deck):floor;
          const to=base+min(e.air.height,base>floor+5?1.36:3.14);
          a.on=false;a.fall=0;
          a.y=max(base,(a.y??base)+T.clamp(to-(a.y??base),-dt*12,dt*15));
          return;
        }
        const to=max(floor+e.air.height,sky(g.x,g.z,e.air.height)),solid=support(g.x,g.z);
        a.on=false;a.fall=0;
        a.y=max(floor,solid??-Infinity,(a.y??floor)+T.clamp(to-(a.y??floor),-dt*11,dt*23));
        return;
      }
      if(under){
        a.under=true;
        if(a.y===null)a.y=floor;
      }
      const site=W.front?.at(g.x,g.z,89);
      const incline=!site?null:site.j===12?W.monuments.stairs(site,g.x-site.x,g.z-site.z):
        W.heritage.level(site,g.x-site.x,g.z-site.z,a.on?a.y-site.base:0);
      if(incline!==null&&(a.on?abs(a.y-site.base-incline)<.68:incline<.54)){
        a.y=site.base+incline+.04;a.on=true;a.fall=0;return;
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
        a.fall=0;a.y=a.on||under?to:null;
      }
    }
    function pass(x,z){
      if(a.lift||!W.inside(x,z))return false;
      if(a.under&&bridge&&abs(z-bridge.z)<1.78)return abs(x-bridge.x)<bridge.r;
      if(e.flight){
        if(a.belowComb&&a.combAt(x,z)!=null)return !W.front.solid(x,z,.33);
        if(a.grove&&underTrees(x,z))return !W.front.solid(x,z,.33);
        const mill=W.skyRoutes?.regions[5];
        if(mill&&abs(x-mill.x)<2.86&&z-mill.z< -3.24&&z-mill.z> -8.28&&
           abs(g.z-mill.z)<3.31&&a.y<T.floor(mill.x,mill.z)+3)return false;
        const gate=e.aerial?.opening(x,z);
        if(gate&&abs(z-gate.z)<gate.span&&abs(x-gate.x)>=gate.r&&
          abs(x-gate.x)<gate.r+1.4&&a.y<map.floor(x,z)+3)return false;
        const room=towerRoom();
        if(room){
          const {p,t,deck}=room;
          if(deck){
            const u=x-p.x-t.u,v=z-p.z-t.v;
            return !W.heritage.towerAt(p,x-p.x,z-p.z,.4)||abs(u)<t.r-.66&&abs(v)<t.r-.66||
              abs(Math.sin(4*Math.atan2(v,u)))<.88;
          }
          return !W.front.solid(x,z,.28);
        }
        const p=sheltered();
        if(!p)return true;
        const u=x-p.x,v=z-p.z,h=(a.y??p.base)-p.base;
        return !p.blocks.some(b=>!b.stair&&b.h>h+.1&&b.bottom<h+1.29&&abs(b.u-u)<b.w+.28&&abs(b.v-v)<b.d+.28);
      }
      if(!a.on&&a.y!==null&&a.y+2.7<(a.combAt?.(x,z)??-Infinity))return !map.blocked(x,z);
      if(!a.on&&underTrees(x,z)&&a.y<grove.base+8.6)return !map.blocked(x,z);
      if(a.on){
        const p=W.front?.at(x,z,90);
        if(p){
          const t=W.heritage.towerAt(p,g.x-p.x,g.z-p.z,.05);
          if(t&&abs(a.y-p.base-t.level)<.6)return W.heritage.towerAt(p,x-p.x,z-p.z,-.39)===t;
        }
        if(p&&p.j===12&&a.y<=p.base+p.hall.y+.6){
          const u=abs(x-p.x),v=z-p.z-p.hall.z;
          const walk=p.hall.gallery,du=abs(x-p.x-walk.u);
          if(u<26.48&&abs(abs(v)-2.94)<.48&&(v>0||du>walk.w-.48))return false;
          if(v< -2.65&&z-p.z>=walk.end-.3&&du<=walk.w+.2&&(du>walk.w-.48||z-p.z<walk.end+.5))return false;
          if(v>2.68&&v<25.29&&abs(abs(u-30)-2.55)<.41)return false;
        }
      }
      const h=support(x,z);
      if(a.on&&h!==null){
        return h<=a.y+.54;
      }
      return !map.blocked(x,z)&&(h===null||a.y>h);
    }
    return Object.assign(a,{tick,land,reset,pass,support,board,below,restore(x,z,level=null){
      const h=support(x,z,level);if(h===null)return false;
      Object.assign(g,{x,z});a.on=true;a.y=h;return true;
    }});
  }
  T.roofs={addOutpost:b=>add(b,b.i),matches,register,load,yardBlocked,buildings,surface,at,sky,create};
})(globalThis.Trail);
