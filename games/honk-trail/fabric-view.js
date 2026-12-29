// XPBD distance constraints. Each patch owns its buffers; the fixed-step loop
// reuses them. Warp, weft, diagonals and long (bend) links have different give.
(function(T,G){
  'use strict';
  const {sin,cos,min,max,abs,sqrt,PI,exp}=Math,{clamp,smooth}=T;
  function grid(cols,rows,width,length){
    const n=(cols+1)*(rows+1),p=new Float32Array(n*3),prev=p.slice(),goal=p.slice();
    const mass=new Float32Array(n).fill(1),support=new Float32Array(n).fill(-1e5);
    const edges=[],dx=width/cols,dy=length/rows;
    function link(a,b,d,c){edges.push(a,b,d,c);}
    for(let j=0,i=0;j<=rows;j++)for(let k=0;k<=cols;k++,i++){
      if(k)link(i-1,i,dx,.000006);
      if(j)link(i-cols-1,i,dy,.000004);
      if(k&&j){
        const d=Math.hypot(dx,dy);
        link(i-cols-2,i,d,.00012);link(i-cols-1,i-1,d,.00012);
      }
      if(k>1)link(i-2,i,dx*2,.0018);
      if(j>1)link(i-2*(cols+1),i,dy*2,.0024);
    }
    const links=new Float32Array(edges),lambda=new Float32Array(edges.length/4);
    function reset(){p.set(goal);prev.set(goal);}
    function step(dt,iterations,gravity,stiffness,damping,body){
      const dt2=dt*dt,follow=min(.86,stiffness*dt2);
      for(let i=0;i<n;i++){
        const a=i*3;
        for(let k=a;k<a+3;k++){
          const v=clamp((p[k]-prev[k])*damping,-.22,.22);
          prev[k]=p[k];
          p[k]=mass[i]?p[k]+v+(goal[k]-p[k])*follow:goal[k];
        }
        if(mass[i])p[a+1]-=gravity*dt2;
      }
      lambda.fill(0);
      for(let it=0;it<iterations;it++){
        const reverse=it%2,inc=reverse?-4:4;
        for(let k=reverse?links.length-4:0;k>=0&&k<links.length;k+=inc){
          const a=links[k],b=links[k+1],w=mass[a],v=mass[b];
          if(!(w+v))continue;
          const u=3*a,r=3*b,x=p[u]-p[r],y=p[u+1]-p[r+1],z=p[u+2]-p[r+2];
          const len=sqrt(x*x+y*y+z*z)||.000001,alpha=links[k+3]/dt2;
          const dl=(links[k+2]-len-alpha*lambda[k>>2])/(w+v+alpha);
          lambda[k>>2]+=dl;
          const l=dl*w/len,h=dl*v/len;
          p[u]+=x*l;p[u+1]+=y*l;p[u+2]+=z*l;
          p[r]-=x*h;p[r+1]-=y*h;p[r+2]-=z*h;
        }
        for(let i=0,a=0;i<n;i++,a+=3){
          if(!mass[i])continue;
          if(body){
            const x=p[a]-body.x,y=p[a+1]-body.y,z=p[a+2]-body.z,d=x*x+y*y+z*z;
            if(d<body.r2&&d>1e-6){
              const s=sqrt(body.r2/d)-1;
              p[a]+=x*s;p[a+1]+=y*s;p[a+2]+=z*s;
            }
          }
          if(p[a+1]<support[i]){
            p[a+1]=support[i];prev[a+1]=support[i];
            prev[a]+=.47*(p[a]-prev[a]);prev[a+2]+=.47*(p[a+2]-prev[a+2]);
          }
        }
      }
    }
    return {p,prev,goal,mass,support,n,cols,rows,step,reset};
  }
  T.fabricGrid=grid;
  if(!G)return;
  const cream=0xffefd1,teal=0x197f77,red=0xd94b3a,blue=0x428abe;
  function weaveTexture(style,c1,c2){
    const tile=document.createElement('canvas');tile.width=tile.height=128;
    const ctx=tile.getContext('2d');
    const hex=c=>'#'+c.toString(16).padStart(6,'0');
    ctx.fillStyle=hex(style==='check'?c2:c1);ctx.fillRect(0,0,128,128);
    if(style==='check'){
      ctx.globalAlpha=.6;ctx.fillStyle=hex(c1);
      for(let i=0;i<8;i++){
        ctx.fillRect(16*i,0,8,128);ctx.fillRect(0,16*i,128,8);
      }
    }else if(style==='awning'){
      ctx.fillStyle=hex(c2);
      for(let i=1;i<7;i+=2)ctx.fillRect(Math.round(i*128/7),0,19,128);
    }else if(style==='flag'){
      ctx.fillStyle=hex(c2);ctx.beginPath();ctx.arc(61,62,23,0,PI*2);ctx.fill();
      ctx.fillStyle=hex(c1);ctx.beginPath();ctx.arc(69,59,17,0,PI*2);ctx.fill();
    }else if(style==='sock'){
      ctx.fillStyle=hex(c2);ctx.fillRect(0,6,128,14);ctx.fillRect(0,107,128,17);
    }
    ctx.globalAlpha=1;
    for(let k=0;k<128;k+=3){
      ctx.fillStyle='#fff6cd1b';ctx.fillRect(0,k,128,1);
      ctx.fillStyle='#48241a1c';ctx.fillRect(k,0,1,128);
    }
    ctx.strokeStyle='#3c211e49';ctx.lineWidth=3;ctx.strokeRect(1,1,126,126);
    ctx.strokeStyle=hex(c2);ctx.lineWidth=style==='stripe'?4:1.4;ctx.strokeRect(6,5,116,118);
    ctx.lineWidth=1;ctx.strokeStyle='#fff4d5a6';ctx.setLineDash([3,2]);ctx.strokeRect(10,9,108,110);
    const texture=new G.CanvasTexture(tile);
    texture.flipY=false;texture.encoding=G.sRGBEncoding;
    return texture;
  }
  T.fabricView=function(game,scene){
    const {goose:g,quality,life:l,items,map,frolic:f,sites}=game,F=f.fabric;
    const mobile=quality.profile!=='pc',dt=1/(mobile?30:48);
    const texture=new Map(),patches=[],acc=new G.Vector3(),body={};
    const stats={active:0,points:0,steps:0,panels:0,limit:0};
    let timestep=dt;
    let time=0,weather=0;
    function fabric(parent,style,c1,c2,width,height,nx,ny,name){
      const key=style+c1+'/'+c2;
      if(!texture.has(key))texture.set(key,weaveTexture(style,c1,c2));
      const material=new G.MeshLambertMaterial({map:texture.get(key),vertexColors:true,side:G.DoubleSide});
      const a=grid(nx,ny,width,height);
      const geo=new G.BufferGeometry(),idx=[],uv=[],color=[],border=[];
      for(let j=0,i=0;j<=ny;j++)for(let k=0;k<=nx;k++,i++){
        uv.push(k/nx,j/ny);color.push(1,1,1);
        if(k&&j)idx.push(i-nx-2,i-nx-1,i,i-nx-2,i,i-1);
        if(!j)border.push(i);
      }
      // A narrow turned edge keeps the cloth readable edge-on. Stitching
      // and the border use the same mesh and material as the fabric.
      for(let j=1;j<=ny;j++)border.push(j*(nx+1)+nx);
      for(let i=nx-1;i>=0;i--)border.push(ny*(nx+1)+i);
      for(let j=ny-1;j>0;j--)border.push(j*(nx+1));
      for(let j=0;j<border.length;j++){
        const k=(j+1)%border.length,i=border[j];
        uv.push(uv[2*i],uv[2*i+1]);color.push(.6,.57,.54);
        idx.push(i,border[k],a.n+k,i,a.n+k,a.n+j);
      }
      const points=new G.BufferAttribute(new Float32Array(color.length),3);
      points.setUsage(G.DynamicDrawUsage);geo.setAttribute('position',points);
      geo.setAttribute('uv',new G.Float32BufferAttribute(uv,2));
      geo.setAttribute('color',new G.Float32BufferAttribute(color,3));geo.setIndex(idx);
      const m=new G.Mesh(geo,material);
      m.castShadow=!mobile||name==='runner'||name==='carry';m.receiveShadow=true;
      m.frustumCulled=name!=='runner'&&name!=='carry';m.name='Fabric-'+name;parent.add(m);
      function upload(wet){
        points.array.set(a.p);
        for(let j=0;j<border.length;j++){
          const i=border[j]*3;
          points.setXYZ(a.n+j,a.p[i],a.p[i+1]-.009,a.p[i+2]-.004);
        }
        material.color.setRGB(1-.46*wet,1-.39*wet,1-.31*wet);
        points.needsUpdate=true;geo.computeVertexNormals();
      }
      return Object.assign(a,{m,upload,width,height,live:false});
    }
    function advance(a,steps,gravity,elasticity,damp,collider,passes){
      if(!a.live){a.reset();a.live=true;}
      for(let j=0;j<steps;j++)a.step(timestep,passes,gravity,elasticity,damp,collider);
      stats.active++;stats.points+=a.n;stats.steps+=steps;
    }
    // Secondary panels are simulated in their parent's local frame. Their
    // authored supports still move with the cart, rig, beam or windmill.
    function panel(parent,x,y,z,w,h,color,style='flag',second=cream){
      const awning=style==='awning',mat=style==='mat',flag=style==='flag'||style==='pennant';
      const a=fabric(parent,mat?'check':style==='pennant'?'flag':style,color,second,w,h,
        awning?14:mat?8:mobile?4:6,mat?6:mobile?4:6,style);
      a.m.position.set(x,y,z);
      const phase=x*3.7+z*2.8+patches.length*.71;
      a.shape=function(t,force){
        for(let j=0,i=0;j<=a.rows;j++)for(let k=0;k<=a.cols;k++,i++){
          const u=k/a.cols,v=j/a.rows,r=i*3,edge=sin(u*PI),wobble=sin(u*12+phase+v*2.3-t*3.65);
          let x=(u-.5)*w,y=-v*h,z=0,pin=false;
          if(style==='kite'){
            pin=!j||j===a.rows||!k||k===a.cols;
            z=-.038*edge*sin(v*PI)*(1+.44*wobble*force);
          }else if(flag){
            pin=k===0;
            y=h*((.5-v)*(style==='pennant'?1-u*.56:1)-.14*u*u+.067*u*wobble);
            z=u*w*(.18*wobble+.07*cos(t*4+v*4))*(.55+force);
          }else if(awning){
            const r=min(v,.78),drop=max(0,v-.78),scallop=abs(sin(u*PI*7));
            pin=j===0||j===Math.round(.78*a.rows);
            y=h*(.067-r*.17-.057*edge*sin(r*PI/.78)-drop*(.83+.44*scallop));
            z=h*((r-.39)+.24*drop*wobble*force);
          }else if(mat){
            pin=k>0&&k<a.cols&&j>0&&j<a.rows;
            y=.031+.013*wobble+.043*(1-edge)*force;
            z=(v-.5)*h;a.support[i]=.016;
          }else{
            pin=!j;
            y-=.031*edge+.012*v*cos(u*13);
            z=v*h*(.086*wobble+.19*force*(.53+.47*sin(phase-t*2)));
          }
          a.mass[i]=pin?0:1;
          a.goal[r]=x;a.goal[r+1]=y;a.goal[r+2]=z;
        }
      };
      a.shape(0,.5);a.reset();a.upload(0);a.m.geometry.computeBoundingSphere();a.m.geometry.boundingSphere.radius+=h*.5;patches.push(a);
      return a.m;
    }
    function kite(parent){
      const sail=panel(parent,-.188,.608,0,.532,.532,red,'kite');
      sail.rotation.z=PI/4;
      const tail=panel(parent,.01,.067,0,.105,.81,red,'stripe');
      tail.rotation.x=PI/2;
    }
    const pieces=[],fruit=[],lastBill=new G.Vector3();
    let attached=null,lastRunner=null,kiteProp;
    function bind(props,part){
      kiteProp=props.kite;
      const add=(id,w,h,style,c1,c2=cream)=>{
        const a=fabric(scene,style,c1,c2,w,h,w<.4?4:mobile?6:8,mobile?9:14,id==='linen'?'runner':'carry');
        a.id=id;a.prop=props[id];a.m.visible=false;
        pieces.push(a);
      };
      add('linen',.74,2.48,'check',teal);
      add('sheet',1.07,1.64,'check',blue);
      add('cloth',1.33,1.59,'check',red);
      add('sock',.25,.53,'sock',cream,blue);
      add('ribbon',.176,.68,'stripe',red);
      for(let j=0;j<3;j++){
        const m=new G.Mesh(new G.SphereGeometry(.137,10,7),new G.MeshLambertMaterial({color:new G.Color(j?0xe3411c:0xf5771e).convertSRGBToLinear()}));
        const leaf=new G.Mesh(new G.SphereGeometry(1,6,4),new G.MeshLambertMaterial({color:0x59912c}));
        leaf.scale.set(.071,.019,.038);leaf.position.set(.042,.135,0);leaf.rotation.z=.45;
        m.add(leaf);m.visible=false;scene.add(m);fruit.push(m);
      }
      bindScarf(part('Scarf'));
    }
    function pose(a,q,steps,passes){
      const linen=a.id==='linen',laid=linen&&!q,held=q&&(q===f.carry||q===g.holding);
      const laundry=q?.state==='home'&&a.id!=='cloth',pole=q?.target==='pole';
      const hand=q?.state==='carried',loose=linen&&q;
      const p=laid?sites.plates:held?g:hand?q.owner:q;
      const x=p.x,z=p.z,drag=f.tug&&laid;
      const visible=(!laid||!f.spill)&&(held||drag||distToGoose(x,z)<(mobile?18:23))&&(!hand||a.prop.visible);
      if(a.prop)a.prop.visible=false;
      a.m.visible=!!visible;
      if(!visible){a.live=false;return;}
      const stamp=laid?'table':held?'held':hand?'hand':q.state||'loose';
      const sleep=stats.active>=stats.limit;
      if(sleep&&!a.live&&a.stamp===stamp&&x===a.x&&z===a.z)return;
      const base=map.floor(x,z);
      a.m.position.set(0,0,0);
      if(held||drag)attached=a;
      if(abs(x-a.x)+abs(z-a.z)>4||a.stamp!==stamp&&!(linen&&a.stamp==='table'&&loose))a.live=false;
      a.x=x;a.z=z;a.stamp=stamp;
      const wet=laid?l.rain*.6:F.wet(q),payload=F.load(q);
      const lift=held&&F.broad(q)?F.lift:0,vx=sin(g.yaw),vz=cos(g.yaw);
      const bill=f.bill,seat=sites.plates;
      const center=held?bill:hand?a.prop.position:null;
      const pressing=held&&F.contact===q&&!payload&&F.press>0&&distToGoose(F.x,F.z)<2.24;
      const press=pressing?smooth(0,.26,F.press)*smooth(.63,.41,F.press):0;
      const wind=(weather+gustAt(x,z)+(laundry&&a.id==='sheet'?F.flutter*1.6:0))*(1-.63*wet);
      const height=base+(q?.state==='home'&&a.id==='cloth'?0:q?.h||0);
      const air=q?.state==='airborne'||loose&&q.h>.06;
      const turn=q?.spin||0;
      const w=a.width,h=a.height;
      let floor=base,trail=0;
      for(let j=0,i=0;j<=a.rows;j++){
        const v=j/a.rows,s=v*h;
        if(held){
          // A caught lower edge bends around a post instead of pulling the
          // root through it. Terrain probes are shared across a whole row.
          const behind=max(0,s-.65);
          if(!j||!map.blocked(center.x-vx*behind,center.z-vz*behind,false,.06))trail=behind;
          floor=map.floor(center.x-vx*trail,center.z-vz*trail);
        }
        for(let k=0;k<=a.cols;k++,i++){
          const u=k/a.cols-.5,edge=abs(u)*2,r=i*3;
          const wave=sin(12*u+v*4-time*3.1),curl=sin(7*v-time*3.7);
          let X=x,Y=height,Z=z,pin=false,support=floor+.028;
          if(laid){
            // The porcelain contact patch holds the centre down until the
            // edge has slipped out. The fabric beyond the rim falls freely.
            const rim=.917-.065*edge*edge,d=s-.32,slip=f.pull;
            X=x+clamp(rim-d,-rim,rim)+slip*(.29+.59*(1-v))*(1-edge*.36);
            Z=z+w*u;
            Y=base+.932-max(0,-d,d-2*rim)+.006*wave;
            if(d<0)X+=.029+.025*wave;
            if(d>2*rim)X-=.029;
            const catchPoint=drag?smooth(.14,0,v)*(1-edge*.84):0;
            if(catchPoint){
              X+=(bill.x-X)*catchPoint;Y+=(bill.y-Y)*catchPoint;Z+=(bill.z-Z)*catchPoint;
            }
            pin=drag?!j&&k===a.cols/2:j===Math.round(a.rows*.5)||abs(d)<h*.56/a.rows||abs(d-2*rim)<h*.56/a.rows;
            if(!pin&&drag&&slip<.56&&abs(X-x-.46-F.cup*.34)<.1&&abs(u)<.2)pin=true;
            if(X-x<rim&&X-x> -rim&&d>=0&&d<=2*rim)support=base+.928;
          }else if(laundry||pole){
            X=x+u*w;Z=z+.012+v*(wave*.042+wind*(.053+.14*curl));
            Y=base+(pole?1.975:1.505)-s*(pole||a.id!=='sheet'?1:.85)-.058*(1-edge)*sin(PI*v);
            if(a.id==='sock'){X+=.13*smooth(.69,1,v);Z+=.04*v;}
            if(pole){X+=w*.5;pin=k===0;Z+=.21*(u+.5)*wave;}
            else pin=!j&&(a.id!=='sheet'||k===0||k===a.cols);
          }else if(held||hand){
            const fx=held?vx:sin(p.yaw),fz=held?vz:cos(p.yaw);
            let side=u*w*(.12+.88*smooth(0,.44,v)),down=s,forward=-trail;
            const drag=held?min(1,(g.speed||0)*.21):.24;
            forward+=(.058*wave+.13*wind*curl-.24*drag)*v;
            down-=drag*.18*v;
            if(payload){
              // Fold the runner into a sling. Both short ends are held at
              // the bill; the loaded middle hangs below and ahead of it.
              const envelope=sin(PI*v);
              side=u*min(w,1.02)*(.13+.87*envelope);
              down=envelope*(.39+.041*payload-.155*edge*edge);
              forward=.27*sin(2*PI*v)+envelope*(.246+.02*wave);
            }else if(lift>0){
              side+=lift*(u*w-side);
              down+=lift*(s-.49*smooth(0,.3,v)-down);
              forward+=lift*(.21*sin(v*PI)+.103*edge-forward);
            }
            X=center.x+fx*forward+fz*side;Z=center.z+fz*forward-fx*side;
            Y=center.y-down+.032*wave*edge;
            // Dip the loose end into the basin or over the coals while
            // the first row stays attached to the bill.
            if(press){
              const t=press*smooth(0,.68,v),reach=(v-.69)*.78;
              X+=t*(F.x+fx*reach+fz*u*w*.76-X);
              Z+=t*(F.z+fz*reach-fx*u*w*.76-Z);
              Y+=t*(F.y+.048*wave+.09*edge*edge-Y);
              if(v>.58)support=max(support,floor+(F.y-floor-.036)*t);
            }
            pin=!j&&k===a.cols/2||!!payload&&j===a.rows&&k===a.cols/2;
            if(lift>.03&&!j&&edge>.95)pin=true;
            if(held&&pin&&!edge){X=bill.x;Y=bill.y+.024;Z=bill.z;support=-1e5;}
            if(held&&game.trip.flight)support=-1e5;
          }else if(air){
            X=x+u*w;Y=height+(v-.5)*h*cos(turn)*.61;Z=z+(v-.5)*h*sin(turn)+.08*wave;
            pin=j===Math.floor(a.rows/2)&&k===a.cols/2;
          }else{
            const mat=q.state==='home'||q.target==='picnic',flat=mat||q.drift;
            const stride=(v-.5)*h;
            const fold=flat?.013:.103;
            X=x+u*w*(flat?.8:.59);Z=z+stride*(flat?.59:.41)+.041*sin(14*u);
            const foot=height+(q.drift?.08:0);
            Y=foot+.034+fold*(1+sin(v*PI*5+u*1.2))+.013*wave+wind*.035*edge;
            support=foot+.022;
            if(mat)support+=.012;
            if(linen&&T.dist(seat,q)<1.36)X+=max(0,.93-(X-seat.x));
          }
          a.mass[i]=pin?0:1;
          a.support[i]=support;
          a.goal[r]=X;a.goal[r+1]=max(Y,support);a.goal[r+2]=Z;
        }
      }
      body.x=g.x;body.z=g.z;body.y=game.trip.flight?bill.y-.51:base+.72;body.r2=.51*.51;
      const taut=drag||payload||lift>.2||press>0;
      if(sleep){a.reset();a.live=false;}
      else advance(a,steps,laid?4:held?8+wet*4:4,payload?588:taut?284:held?79:laid?201:144,wet>.32?.77:.85,held||laundry||pole?body:null,passes);
      a.upload(wet);
      if(payload){
        const mid=3*(Math.floor(a.rows*.5)*(a.cols+1)+a.cols/2);
        const mid2=mid+(a.rows%2?3*(a.cols+1):0);
        for(let j=0;j<payload;j++){
          const u=j-(payload-1)*.5,m=fruit[j],out=.044-.04*abs(u);
          m.visible=true;
          m.position.set((a.p[mid]+a.p[mid2])*.5+.24*u*vz+out*vx,
            (a.p[mid+1]+a.p[mid2+1])*.5+.189+.029*abs(u)+.12*F.hop,
            (a.p[mid+2]+a.p[mid2+2])*.5-.24*u*vx+out*vz);
        }
      }
    }
    // Keep the original tapered, sewn ends and the player's dye. Sample a
    // small flexible strip along each vertex's original distance from the knot.
    let scarf,lastYaw=g.yaw,turn=0,lag=0,wasCave=false;
    function bindScarf(root){
      if(!root)return;
      const a=scarf=grid(2,7,.14,.425);
      a.layers=[];
      root.traverse(m=>{
        if(!m.isMesh)return;
        const pos=m.geometry.attributes.position,base=pos.array.slice();
        pos.setUsage(G.DynamicDrawUsage);
        const weight=new Float32Array(pos.count),row=new Uint16Array(pos.count);
        for(let i=0;i<pos.count;i++){
          const d=clamp(-base[i*3+2]/.425,0,1)*a.rows;
          const j=min(a.rows-1,Math.floor(d));
          row[i]=(j*3+(base[i*3]<-.028?0:2))*3;weight[i]=d-j;
        }
        a.layers.push({pos,base,row,weight});
      });
      a.offset=a.p.slice();
    }
    function stream(steps,passes,delta){
      const a=scarf;if(!a)return;
      const angle=g.yaw-lastYaw;lastYaw=g.yaw;
      turn+= (clamp(Math.atan2(sin(angle),cos(angle))/max(delta,.01),-5,5)-turn)*(1-exp(-delta*11));
      const wet=F.scarf,speed=min(1,(g.speed||0)*.17);
      const lift=(.33*speed+.32*!!game.trip.flight+.37*F.wind+.1*weather)*(1-.64*wet);
      for(let j=0,i=0;j<=a.rows;j++)for(let k=0;k<3;k++,i++){
        const r=i*3,v=j/a.rows,wave=sin(time*(6+speed*4)-v*4+k*.31);
        a.mass[i]=j?1:0;
        a.goal[r]=.07*(k-1)+v*v*(.033*turn+.034*wave*(weather+.2));
        a.goal[r+1]=v*(.305*lift-.021*wet+(.011+.042*lift)*wave);
        a.goal[r+2]=-.425*v+.067*lift*v*v;
      }
      advance(a,steps,1.37+wet*2,158,wet>.41?.74:.86,null,passes);
      const d=a.offset;
      for(let i=0,r=0;i<a.n;i++,r+=3){
        d[r]=a.p[r]-.07*(i%3-1);d[r+1]=a.p[r+1];d[r+2]=a.p[r+2]+.425*Math.floor(i/3)/a.rows;
      }
      for(const {pos,base,row,weight} of a.layers){
        for(let i=0,r=0;i<pos.count;i++,r+=3){
          const u=row[i],v=weight[i];
          for(let k=0;k<3;k++)pos.array[r+k]=base[r+k]+d[u+k]*(1-v)+d[u+k+9]*v;
        }
        pos.needsUpdate=true;
      }
    }
    function distToGoose(x,z){return Math.hypot(x-g.x,z-g.z);}
    function gustAt(x,z){return F.wind*max(0,1-distToGoose(x,z)/5.4);}
    // Rank by distance without sorting the world. Only a handful of panels
    // may be active. Sleeping cloth retains its last pose and costs no steps.
    const near=[];
    function tick(t,delta,cave=false){
      time=t;weather=.22+.54*(l.nature.gale||0)+.31*l.rain;
      const tier=quality.tier||0;
      stats.limit=mobile?5-tier:10-2*tier;
      const period=mobile&&tier===2?1/20:dt;
      lag+=min(delta,.09);
      timestep=period;
      const steps=min(mobile?1:2,Math.floor(lag/period));
      if(steps)lag%=period;
      const runner=F.runner(),id=(f.tug||runner&&runner===f.carry)?'linen':g.holding?.id;
      if(!steps&&scarf?.live&&wasCave===cave&&runner===lastRunner&&
          (cave||attached?.id===id||!attached&&!F.carried()&&!f.tug)){
        // The bill is animated every display frame. Carry the last solved
        // shape along with it between the less frequent physics updates.
        if(attached&&!cave){
          acc.subVectors(f.bill,lastBill);
          attached.m.position.add(acc);
          for(const m of fruit)if(m.visible)m.position.add(acc);
          lastBill.copy(f.bill);
        }
        stats.steps=0;
        for(const a of pieces)if(a.prop)a.prop.visible=false;
        return;
      }
      wasCave=cave;
      stats.active=stats.points=stats.steps=stats.panels=0;
      const passes=mobile||tier?2:3;
      stream(steps,passes,steps*period);
      if(cave)return;
      for(const m of fruit)m.visible=false;
      attached=null;lastRunner=runner;lastBill.copy(f.bill);
      for(let priority=1;priority>=0;priority--){
        for(const a of pieces){
          const q=a.id==='linen'?runner:items[a.id];
          const first=q?g.holding===q||f.carry===q||q.state==='carried'||q.state==='airborne':f.tug;
          if(Number(!!first)!==priority)continue;
          pose(a,q,steps,passes);
        }
      }
      near.length=0;
      const room=stats.limit-stats.active,radius=mobile?15:23;
      for(const a of patches){
        let p=a.m;
        while(p&&p.visible&&p!==scene)p=p.parent;
        if(p!==scene){a.live=false;continue;}
        a.m.updateWorldMatrix(true,false);acc.setFromMatrixPosition(a.m.matrixWorld);
        const d=distToGoose(acc.x,acc.z);
        if(!room||d>radius){a.live=false;continue;}
        a.distance=d;
        let j=near.length;
        while(j&&near[j-1].distance>d)j--;
        if(j>=room){a.live=false;continue;}
        if(near.length===room)near.pop().live=false;
        near.splice(j,0,a);
      }
      for(const a of near){
        a.shape(t,weather+F.wind*max(0,1-a.distance/5.4));
        advance(a,steps,2,197,.78,null,passes);
        a.upload(a.m.parent===kiteProp?F.wet(items.kite):l.rain*.56);
        stats.panels++;
      }
    }
    return {bind,panel,kite,tick,stats};
  };
})(globalThis.Trail,globalThis.THREE);
