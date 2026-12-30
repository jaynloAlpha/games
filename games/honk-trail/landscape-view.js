// Natural edges of the inhabited courts. Keep the silhouettes on a separate
// seed from small details so changing graphics quality cannot move a bank.
(function(T){
  'use strict';
  const {sin,cos,abs,PI,hypot,min,max}=Math,tau=PI*2;
  const sandstone=[0x894c35,0xbd7442,0xd79551,0xa85a36,0xd48b51];
  const shale=[0x4f4a48,0x736963,0x948273,0x61585a,0x887566];
  const chalk=[0x756252,0x978165,0xba9772,0x9d7958,0xb69467];
  const slate=[0x444a56,0x656675,0x827981,0x6a646c,0x76758a];
  const snow=0xe1effb,moss=0x7c963f,grass=0x557c3d,fern=0x8caa44;
  // A jointed stone with a tilted lip. Consecutive beds share a footprint,
  // but the bedding planes retreat into recesses in the face of the rock.
  function ledge(panel,x,y,z,w,h,d,seed,tones,cap,beds=1){
    const n=beds>1?10:7,tilt=sin(seed*3.1)*min(.22*h,.16*w);
    const foot=[];
    for(let i=0;i<n;i++){
      const a=(i+.19*cos(seed+i*19))*tau/n+seed;
      const r=.97+.095*cos(i*7.84+seed);
      const u=cos(a),v=sin(a);
      foot.push([u*r*(1.4-.4*u*u),v*r*(1.4-.4*v*v),cos(i*3.71+seed)]);
    }
    const range=h/beds;
    function loop(t,r,m,top=false){
      return foot.map(([u,v,l],i)=>{
        const k=cos(m*5.3+seed+i*1.13),slant=tilt*u+.072*range*l;
        const s=r*(1+.047*k);
        return [x+w*(u*s+.083*t*cos(seed)),y+h*t+(top&&beds>1?.017:1)*slant,z+d*(v*s+.069*t*sin(seed))];
      });
    }
    function join(a,b,tone,light=1){
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        panel(tone,a[i],b[i],b[k],a[k],light*(.93+.093*cos(i*1.37+seed)));
      }
    }
    let ring=loop(0,1.09,0);
    for(let i=0;i<beds;i++){
      const b=(i+1)/beds,breaks=1+.061*cos(i*2.36+seed)-.062*b;
      const color=tones[1+Math.floor(abs(sin(2.71*i+seed))*3.99)];
      const mid=loop(b-.74/beds,breaks,i),lip=loop(b-.14/beds,breaks*.976,i+1);
      const cut=loop(b,breaks*(beds===1?.74:.86),i+1,i===beds-1);
      join(ring,mid,i?tones[0]:color,i?.83:.73);
      join(mid,lip,color);join(lip,cut,i===beds-1&&cap?cap:color,1.09);
      ring=cut;
    }
    const centre=[x,y+h+(beds===1?.067*h:0),z];
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n],c=ring[(i+2)%n];
      // Fan of small wedges keeps a non-planar cap closed.
      if(i%2===0&&i+1<n)panel(cap||tones[2],centre,c,b,a,1+.067*sin(i+seed));
      else if(i===n-1&&n%2)panel(cap||tones[2],centre,b,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],a);
    }
  }
  function hive(panel,x,z,h,k){
    const seed=4.3*k+5.57;
    ledge(panel,x,-.58,z-.53,2.59,h+.58,2.67,seed,sandstone,k%2?grass:moss,5+(k+2)%3);
    // Broken flutes either side of the comb leave the cells exposed and
    // meet the same top plane that the goose can stand on.
    for(const s of [-1,1]){
      const height=h*(.48+.39*(.5+.5*cos(seed+s)));
      ledge(panel,x+2.06*s,-.5,z+.4,.65,height+.5,1.52,seed+s,sandstone,s===1?moss:0,4);
    }
  }
  function landscape(p,near,mobile,ground,kit){
    const {j,hall}=p,{panel,rod,block,flush}=kit;
    const rng=T.wild.random(p.x,p.z,7163),fine=near&&!mobile;
    const cold=j===12||j===13,rock=j===1?sandstone:j===6?chalk:cold?slate:shale;
    const crop=cold?snow:j===9?0:moss;
    // Seat the lowest ring below the lowest side of the actual triangles.
    function stone(x,z,w,h,d,seed,cap=crop,beds=1){
      const g=ground(x,z);
      const foot=min(g,ground(x-w,z),ground(x+w,z),ground(x,z+d),ground(x,z-d))-.24*w-.11;
      if(beds===1)return ledge(panel,x,foot,z,w,g+h-foot,d,seed,rock,cap);
      const dx=(ground(x+w,z)-ground(x-w,z))/(2*w),dz=(ground(x,z+d)-ground(x,z-d))/(2*d);
      const slope=([a,b,c])=>[a,b+.58*((a-x)*dx+(c-z)*dz)*max(0,(b-foot)/(g+h-foot)),c];
      ledge((k,a,b,c,e,v)=>panel(k,slope(a),slope(b),slope(c),slope(e),v),x,foot,z,w,g+h-foot,d,seed,rock,cap,beds);
    }
    function leaves(x,z,r,k=0,bloom=false){
      const y=ground(x,z),n=fine?11:7;
      if(y< -1.13)return;
      for(let i=0;i<n;i++){
        const t=i*2.4+x+z,u=cos(t),v=sin(t),scale=r*(.77+.23*sin(i*4+z));
        const d=scale*(k===1?.56:.93),w=scale*(k===1?.087:.234);
        const height=scale*(k===1?1.73:.69+.33*cos(i*5+x));
        const root=[x,y-.08,z],top=[x+d*.54*u,y+height*.89,z+d*.54*v];
        const tip=[x+u*d,y+height*(k===1?1.11:.44),z+v*d];
        const c=i%4===0?fern:i%2?grass:0x437747;
        for(const s of [-1,1]){
          const mid=[x+u*d*.6+w*s*v,y+height*.61,z+v*d*.6-w*s*u];
          panel(c,root,top,tip,mid,s>0?.86:1.08);
        }
      }
      if(k===1){
        const a=[x,y-.13,z],b=[x+.19*r,y+1.46*r,z],c=[x+.24*r,y+1.81*r,z];
        rod(fern,a,b,.028,.024,4);rod(0x945538,b,c,.074,.061,6);
      }else if(bloom){
        const a=[x,y-.09,z],b=[x+r*.21,y+r*1.12,z];
        rod(grass,a,b,.026,.023,4);
        for(let i=0;i<5;i++){
          const a=tau*i/5;
          const point=(t,d,h)=>[b[0]+d*cos(t)*r,b[1]+h*r,b[2]+d*sin(t)*r];
          panel(j===3?0xea6644:0xfff2c9,b,point(a-.59,.141,.052),point(a,.228,.15),point(a+.59,.141,.052));
        }
        rod(0xffc254,b,[b[0],b[1]+r*.094,b[2]],.083,.067,5);
      }
    }
    // The steepest side of each bank shows through in broken tiers.
    for(const [x,z,w,d,rise] of hall.banks){
      const sign=Math.sign(x);
      for(let i=-3;i<=3;i++){
        const u=x-sign*w*(.42+.135*cos(i*1.69+x)),v=z+d*i*.192;
        const y=ground(u,v);
        if(y<.19||hall.walks.some(route=>route.steps.some(a=>{
          const dx=u-a.x,dz=v-a.z,t=max(0,min(a.d,dx*a.c+dz*a.s));
          return hypot(dx-a.c*t,dz-a.s*t)<a.w+3.46;
        })))continue;
        const h=min(.55,y*.23),r=1.49+.48*cos(i*3+x);
        stone(u,v,r,h,d*.157,3*i+x,i%3?crop:0,2);
        if(near){
          const a=u-sign*(r+1.01);
          stone(a,v+.54,.71,.35,.63,i+x,0);
          if(!cold&&j!==9)leaves(a+.21,v+1.15,.68);
        }
      }
    }
    if(!near){flush();return;}
    // A broken shoreline follows the rendered waterline including both
    // western inlets. Preserve a swimming lane and the hot spring spouts.
    if(p.water){
      const spring=j===13,oz=spring?1:-2,count=spring?44:91;
      for(let i=0;i<count;i++){
        const a=tau*(i+.23*cos(i*7))/count,dx=cos(a),dz=sin(a);
        if(abs(dx)<(spring?.41:.18)||spring&&abs(dz+.5)<.15)continue;
        const group=cos(a*5+j)+.73*sin(a*11);
        if(group<-.55)continue;
        let lo=0,hi=spring?10:30;
        for(let m=0;m<8;m++){
          const mid=(lo+hi)*.5;
          if(ground(dx*mid,oz+dz*mid)<-.49)lo=mid;else hi=mid;
        }
        const x=dx*hi,z=oz+dz*hi,seed=8.57*i+j;
        const w=(spring?.71:1.04)*(.79+.28*group+.23*sin(seed));
        if(i%3!==1||spring){
          stone(x,z,w,.5*w+.24,w*.74,seed,i%3?crop:0);
          if(fine)stone(x-dx*w,z-dz*w,.387*w,.31*w,.44*w,seed*1.63,0);
        }
        if(i%3!==0&&!spring)leaves(x+.76*dx,z+.76*dz,.62+w*.36,1);
        if(i%4!==1)leaves(x+dx*(w+.65),z+dz*(w+.65),.51+w*.27,0,i%3===0);
      }
    }
    // The actual tower survey determines plinth depth and the position of
    // each sill. Submerged foundations reach the lake bed, with no dry path.
    for(const {u,v,w,d} of p.towers){
      const entry=v+d,wet=ground(u,entry)<-.49;
      const face=cold?0x716e72:j===3?0xad7858:j===0?0x827260:0x746668;
      const low=min(-.19,ground(u-w,entry),ground(u+w,entry),ground(u,v-d),ground(u,v))-.22;
      block(face,u,(low+.32)/2,v,2*w+.23,.32-low,2*d+.23,1,.78);
      for(const side of [-1,1]){
        const a=u+side*(w-.29);
        // Alternate length of the corner stones on the return face.
        for(let i=0;i<3;i++){
          block(face,a,.234+i*.36,entry,.81+i%2*.4,.334,.52,.96,1.06+.1*cos(i+v));
          block(face,u+side*w,.234+i*.36,entry-.57,.48,.334,.96+.36*(i%2),.97,.97);
        }
        if(wet){
          rod(0x385743,[a,low,entry+.36],[a,.38,entry+.36],.33,.27,8);
          for(const h of [-.61,-.08,.31])rod(0xb96c3a,[a,h-.083,entry+.36],[a,h,entry+.36],.31,.31,8);
          continue;
        }
        for(let i=0;i<5;i++){
          const x=a+side*(.28+.46*sin(i*2.4+v)),z=entry+.57+.29*i;
          if(cold&&i%2===0)stone(x,z,.54,.36,.48,i+u,snow);
          else leaves(x,z,.56+.24*cos(i*7+u),0,i%3===0);
        }
      }
      if(wet)continue;
      // Flagstones fan from the doorstep and wear down towards the road.
      for(let row=0;row<3;row++){
        const count=row===1?3:2;
        for(let k=0;k<count;k++){
          const x=u+(k-(count-1)/2)*2.18/count+.094*sin(u+row);
          const z=entry+.95+.61*row,h=ground(x,z);
          if(h<-.14||abs(ground(x,z+.29)-h)>.115)continue;
          block(cold?0x8e8580:0xb99b79,x,h-.045-row*.016,z,2.11/count,.197,.58,.972,.84+.26*rng());
        }
      }
    }
    // Soft seams instead of a matching sphere at every fence post.
    if([0,2,3,12,13,14].includes(j))for(const side of [-1,1]){
      for(let k=0;k<14;k++){
        const t=k*.379;
        if(j===2&&side<0||j===13&&t<2||j===12&&t>3)continue;
        const x=side*(4.3+1.86*t),z=(j===13?11:9)-.12*t*t+.44;
        const a=.54+.22*cos(t*2.1+side*1.2);
        if(k%5===3)continue;
        if(cold||j===14&&k%3===0)stone(x,z,a,.57*a,a*.87,k*7.38,cold?snow:0);
        if(!cold||k%3===1)leaves(x,z+.19,a*1.31,0,k%4===0);
      }
    }
    // Marks of occupation stay against roots and masonry. Leave the rope,
    // the track and all the control positions open.
    if(j===0||j===10){
      for(const x of j===0?[0]:[-11,0,11])for(let i=0;i<25;i++){
        const a=i*2.4,r=(j===0?4.01:2.67)+rng()*.63;
        if(j===0&&sin(a)>.68)continue;
        const u=x+cos(a)*r,v=(j===0?-8:-6)+sin(a)*r;
        if(i%4===0)stone(u,v,.74,.43,.58,i+x);
        else leaves(u,v,.61+rng()*.51,0,i%6===1);
      }
    }
    if(j===6||j===11||j===1)for(const s of [-1,1]){
      const count=j===6?9:j===11?3:2;
      for(let i=0;i<count;i++){
        const u=s*(j===6?(8.4+sin(i*.38)*3)*.98:j===11?6.5+i*2.4:10.83);
        const v=j===6?15-i*4.25:j===11?5-i*7:-.79;
        for(let k=0;k<8;k++){
          const a=k*2.4+i+s,r=j===6?1.22:j===11?2.97:2.01;
          const x=u+s*r*cos(a),z=v+r*sin(a),w=.47+.54*rng();
          if(j===1&&abs(x)<10||j===6&&k%5===2)continue;
          stone(x,z,w,.27+.43*rng(),w*.77,k+i*3.8,k%3?0:moss);
          if(k%2===0)leaves(x+.26*s,z+.67,.52+.27*rng());
        }
      }
    }
    if(j===7||j===2||j===8||j===9){
      const bases=j===7?[-10,10]:j===2?[-15,-6,6,15]:j===8?[5,9]:[-10.7,10.7];
      for(const x of bases)for(let i=0;i<11;i++){
        const z=j===7?5*(i%5)-10+.31*rng():j===2?-1+.58*sin(i):j===8?-1.87+2*cos(i):1-6*rng();
        const u=x+Math.sign(x)*(.27+1.19*rng());
        if(j===7||i%3===0)leaves(u,z,.48+.34*rng(),0,j===7&&i%3===1);
        else stone(u,z,.27+.34*rng(),.19+.23*rng(),.34,i,0);
      }
    }
    flush();
  }
  T.wonderLandscape={landscape,ledge,hive,rockTones:[...sandstone,...shale,...chalk,...slate]};
})(globalThis.Trail);
