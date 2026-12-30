// Lift, gallery and shaft detailing in local tower coordinates.
// All the moving parts in one tower share a single indexed draw. Only a
// changing car updates its mesh, and parked cars require no vertex uploads.
(function(T){
  'use strict';
  const {sin,cos,PI,hypot,abs,min}=Math,tau=2*PI;
  const iron=0x403e4a,bronze=0xb96c3a,gold=0xe4ae50,glow=0xffe9a2,wood=0x875036,
    dark=0x523329,ink=0x253443,teal=0x36736c,red=0xbb4229,pale=0xe1effb,green=0x557c3d;
  const pair=[-1,1];
  function rig(t,p,game,tools){
    const {u:x,v:z,level:L,r,kind}=t,{j}=p;
    const {rod,block:B,drum,turn,panel,roof,trim,space,moving}=tools;
    const rustic=['tree','mast','manor','shed','pagoda'].includes(kind);
    const industrial=['derrick','mill'].includes(kind);
    const casing=industrial?iron:rustic?dark:roof;
    const accent=rustic?bronze:gold;
    const axle=L+4.42,hub=2.21,radius=.51,hook=hub-radius;
    space(x,z);
    // End bearings sit under two ceiling beams, clear of both doorways.
    for(const d of pair){
      B(casing,0,axle+.67,d*.42,r*1.91,.45,.31);
      for(const side of pair){
        const a=side*hub;
        B(casing,a,axle+.24,d*.42,.32,.72,.2);
        rod(accent,[a,axle,d*.28],[a,axle,d*.63],.141,.105,7);
        rod(casing,[a,axle+.12,d*.42],[a+side*.81,axle+.69,d*.42],.089);
      }
      // Guide rails carry the shoes of the car, outside the moving ropes.
      for(const f of pair){
        const a=d*1.755,b=f*.49;
        rod(industrial?iron:dark,[a,0,b],[a,axle+.62,b],.066,.066,5);
        for(const y of [.18,L-.32,axle+.43])B(accent,a,y,b,.18,.21,.18);
      }
    }
    for(const y of [.015,L+.014])turn(accent,0,0,[[1.97,y],[2.115,y]],24);
    // The gallery has an open well. The lip and the car meet at floor level.
    for(let i=0;i<16;i++){
      const a=tau*i/16,at=(v,q,y)=>[q*sin(v),L+y,q*cos(v)];
      const n=a+tau/16;
      panel(i%2?casing:trim,at(a,2.14,.009),at(n,2.14,.009),at(n,2.43,.009),at(a,2.43,.009),.85);
      if(i%2)rod(accent,at(a,2.47,.018),at(a,r-.34,.018),.035,.027,4);
    }
    space();
    let ropes,drums,split;
    const o=moving(x,0,z,b=>{
      const {block,turn,drum,rod,panel,wheel,count}=b;
      // The upper surface is local zero. Its position is the same value
      // used for the feet, including the instant the lift reaches a floor.
      turn(casing,0,0,[[0,-.37],[1.75,-.37],[1.97,-.25],[1.97,-.032],[0,-.032]],24);
      turn(accent,0,0,[[1.98,-.19],[1.98,-.07],[1.91,-.005],[1.74,-.005]],24);
      const pt=(a,q,y=0)=>[q*sin(a),y,q*cos(a)];
      const n=j===1?12:16;
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        panel(rustic?wood:industrial?iron:roof,pt(a,.7),pt(b,.7),pt(b,1.81),pt(a,1.81),i%2?.94:1.12);
        panel(accent,pt(a,.72,.007),pt(b,.72,.007),pt(b,.79,.007),pt(a,.79,.007));
        if(i%2===0)panel(accent,pt(a,1.17,.008),pt(a-.063,1.44,.008),pt(a,1.67,.008),pt(a+.063,1.44,.008));
      }
      drum(casing,0,0,.726,-.062,.064,.726,n);
      for(const d of pair){
        const a=hook*d;
        block(casing,a,.53,0,.243,1.18,1.46);
        for(const f of pair){
          const v=.49*f;
          block(iron,d*1.75,.49,v,.275,1.12,.245);
          block(accent,d*1.75,.96,v,.255,.13,.29);
          rod(accent,[a,.92,v],[a,1.32,0],.066,.066,5);
          rod(casing,[a,.28,v],[d*1.29,.02,v*1.76],.087,.11,5);
        }
        block(accent,a,1.09,0,.33,.123,1.51);
        drum(casing,a,0,.137,1.12,.33,.095,8);
        drum(gold,a,0,.115,1.34,.061,.12,8);
        // Slim hooded position lamp on the outer corner.
        const u=d*1.695;
        drum(ink,u,-.56,.152,1.14,.122,.137,6);
        drum(glow,u,-.56,.105,1.26,.29,.124,6);
        drum(casing,u,-.56,.164,1.55,.14,.033,6);
      }
      ropes=count();
      for(const d of pair)rod(industrial?bronze:wood,[d*hook,1.42,0],[d*hook,axle,0],.054,.054,6);
      drums=count();
      for(const d of pair){
        const u=d*hub;
        if(d===1)split=count();
        rod(casing,[u,axle,-.22],[u,axle,.22],radius,radius,12);
        for(const f of pair){
          const v=f*.255;
          wheel(accent,u,axle,v,radius-.08,.135,12);
          rod(iron,[u,axle,0],[u,axle,v*1.46],.143,.143,8);
          for(let i=0;i<5;i++){
            const a=i*tau/5;
            rod(i===0?glow:accent,[u,axle,v],[u+radius*cos(a),axle+radius*sin(a),v],.061,.039,4);
          }
        }
      }
    },()=>update());
    const geo=o.children[0].geometry,{position,normal}=geo.attributes;
    const src=position.array.slice(),axis=normal.array.slice(drums*3);
    // Union of both travel extrema. The gallery can be visible when the
    // lower landing is outside the view frustum.
    geo.boundingSphere.center.set(0,axle*.5,0);
    geo.boundingSphere.radius=hypot(3.1,axle*.5+1);
    o.name='tower-lift-'+t.i;
    o.userData.rig={ropes,drums,split,axle,hook,hub,radius};
    let last=-1;
    function update(){
      const a=game.trip.roof;
      const up=a.room?.t===t&&a.room.deck===L||a.on&&abs(a.y-p.base-L)<.48&&
        hypot(game.goose.x-x-p.x,game.goose.z-z-p.z)<r*1.14+1;
      const height=a.lift?.t===t?a.y-p.base-.018:up?L:0;
      if(abs(last-height)<.00001)return;
      last=height;o.userData.height=height;
      const y=height+.012;
      for(let i=0;i<drums;i++){
        const v=src[i*3+1];
        position.setY(i,v+(i<ropes||v<axle-.01?y:0));
      }
      const c=cos(y/radius),s=sin(y/radius);
      for(let i=drums;i<position.count;i++){
        const side=i<split?-1:1,q=-side*s,k=3*i,b=k-3*drums;
        const dx=src[k]-side*hub,dy=src[k+1]-axle;
        position.setXY(i,side*hub+c*dx-q*dy,axle+q*dx+c*dy);
        normal.setXY(i,c*axis[b]-q*axis[b+1],q*axis[b]+c*axis[b+1]);
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
  }
  // Each opening uses the two adjacent octagon corners as real bearings.
  // Leave the middle of the bay and the route around the car unobstructed.
  function bay(t,p,i,near,mobile,k){
    const {r,level:y,kind}=t;
    const {block:B,rod,curve,panel,turn,drum,arch,roof,wall,trim}=k;
    const w=r*.414214,j=p.j,plant=kind==='tree',temple=kind==='pagoda',
      frame=['mill','mast','derrick','shed'].includes(kind),night=kind==='dome';
    const post=plant?wood:temple?red:frame?iron:wall,edge=frame?bronze:trim;
    const a=w-.23,top=y+4.98,snow=j===12||j===13;
    // Fascia and upper collars close the space between shafts and eaves.
    B(post,0,top,r,w*2.06,.39,.49);
    B(edge,w,y+2.94,r,.83,.27,.85);
    B(post,w,y+.34,r,.93,.72,.94,.84);
    if(plant||frame||temple){
      for(const d of pair){
        const v=d*a;
        if(plant){
          curve(wood,[[v,y+1.8,r],[v*.85,y+3.54,r],[v*.5,y+4.21,r],[0,top,r]],.29,.115,6);
          if(near)for(let m=1;m<=3;m++){
            const x=v*(.99-.19*m),h=y+3.3+m*.4;
            rod(dark,[v*.94,y+2.8,r],[x,h,r-.22],.122,.057,5);
            // Two folded sides share a midrib. The pairs turn outwards
            // with their bough rather than all pointing the same way.
            const base=[x,h,r-.22],tip=[x-d*.41,h-.56,r-.47];
            const vein=[x-d*.16,h-.29,r-.49],c=m%2?green:0x8caa44;
            for(const side of pair){
              const l=[x-d*(.09+.166*side),h-.14+.094*side,r-.32];
              const b=[x-d*(.24+.124*side),h-.39+.112*side,r-.391];
              panel(c,base,l,b,vein,side<0?.83:1.07);
              panel(c,vein,b,tip,tip,side<0?.91:1.14);
            }
          }
        }else if(temple){
          for(let l=0;l<3;l++)B(l===1?red:dark,d*(w-.21-l*.127),y+3.62+l*.41,r,.93+.39*l,.42,.65);
          rod(trim,[v*.84,y+3.46,r-.19],[v*.23,y+4.67,r-.19],.11);
        }else{
          rod(post,[v,y+2.72,r],[d*.25,top,r],.172,.136,6);
          if(near)rod(edge,[v,y+3.41,r],[v*.43,top,r],.078,.064,5);
        }
      }
    }else if(near){
      arch(0,y+2.94,r,w-.36,1.46,.39,.54,edge,kind==='spire'||kind==='bell',mobile?6:9);
      B(roof,0,y+4.71,r,.43,.54,.64);
    }
    // Uppers are open. Low rails cannot intersect a goose flying out.
    if(plant||kind==='mast'||kind==='shed'){
      for(const d of pair)curve(dark,[[d*w,y+1,r],[d*w*.52,y+.82,r],[0,y+.8,r]],.071,.076,5);
    }else{
      B(post,0,y+.86,r,2*w,.18,.24);
      if(near)B(edge,0,y+.961,r,2*w,.057,.27);
    }
    if(!near)return;
    const n=mobile?2:4;
    for(let l=1;l<n;l++){
      const x=w*(l*2/n-1);
      if(frame)rod(edge,[x-.25,y+.04,r],[x+.25,y+.8,r],.065,.065,4);
      else B(post,x,y+.4,r,.125,.82,.137);
    }
    // Different lintel silhouettes are visible from the platform.
    if(temple||p.j===0||kind==='manor'){
      const h=y+3.66;
      rod(dark,[0,top,r],[0,h,r],.038,.038,4);
      turn(temple?red:glow,0,r,[[.086,h-.5],[.33,h-.27],[.33,h+.174],[.19,h+.42],[.04,h+.43]],8);
      for(const u of [h-.48,h+.36])drum(gold,0,r,.192,u,.087,.192,6);
      rod(gold,[0,h-.46,r],[0,h-.81,r],.028,.075,4);
    }else if(night||kind==='comb'){
      const count=night?8:6,pt=(l,radius)=>[sin(l*tau/count)*radius,y+3.89+cos(l*tau/count)*radius,r-.24];
      for(let l=0;l<count;l++)panel(l%2?gold:trim,pt(l,.33),pt(l,.47),pt(l+1,.47),pt(l+1,.33));
      rod(gold,[0,y+4.22,r-.24],[0,y+4.82,r-.24],.054);
      if(night)for(let m=-1;m<=1;m++)rod(m?gold:glow,pt(m*2,.31),pt(m*2,-.31),.031,.032,4);
    }else if(kind==='bell'||kind==='spire'){
      for(const d of pair){
        const x=d*(w-.48);
        rod(roof,[x,y+3.06,r+.01],[x,y+3.24,r-.42],.081);
        drum(glow,x,r-.42,.106,y+3.22,.39,.094,6);
      }
    }
    if(snow)B(pale,0,y+1.006,r+.06,2*w-.37,.088,.28,.96);
    if((i+t.i)%2===1&&!mobile){
      B(post,w,y+1.26,r-.36,.28,.45,.33);
      drum(glow,w,r-.39,.092,y+1.46,.254,.11,6);
      drum(edge,w,r-.39,.17,y+1.71,.15,.036,6);
    }
  }
  function windowFrame(t,k,y,dy,w,r){
    const {rod,block:B,trim,roof}=k;
    const a=.193*w;
    // Sills and two jambs, including an inner return at the top of the cut.
    B(trim,0,y+1.01,r,w*.49,.173,.92);
    for(const d of pair){
      B(trim,d*a,y+dy*.5+.41,r,.144,dy-.85,.72);
      rod(trim,[d*a,y+dy*.678,r],[0,y+dy-.042,r],.129,.132,5);
    }
    if(t.kind==='spire'||t.kind==='bell'){
      B(roof,0,y+.5*dy+.42,r,.075,dy-.83,.142);
      B(gold,0,y+.52*dy,r,.39*w,.067,.119);
    }
  }
  function crown(t,p,near,mobile,k){
    const {u:x,v:z,r,level:L,H,kind}=t,cap=L+5.42,j=p.j;
    const {panel,block:B,rod,drum,turn,curve,wheel,roof,wall,trim}=k;
    const h=H-cap,fine=near&&!mobile;
    if(kind==='comb'||kind==='crag'){
      // Recess the columns behind a lip and cover the gaps between their
      // bases. The crest has the same height as the surveyed roof.
      const honey=kind==='comb',color=honey?bronze:wall;
      turn(color,x,z,[[0,cap],[r*1.14,cap],[r*1.06,cap+h*.14],[0,cap+.21*h]],10);
      for(let i=0;i<9;i++){
        const a=i*2.4+t.i*.7,d=i===0?0:r*(i%2?.73:.58);
        const u=x+d*sin(a),v=z+d*cos(a),q=i===0?h:h*(.52+.31*cos(a-1.31)+.12*sin(4*a));
        const w=r*(i===0?.54:.42);
        if(honey){
          const y=cap+q;
          turn(i%2?wall:bronze,u,v,[[w,cap],[w*.9,y-.51],[w*.91,y-.25],[w*.77,y],[0,y]],6);
          turn(gold,u,v,[[w*.927,y-.68],[w*.953,y-.28],[w*.8,y+.035],[w*.52,y+.035],[w*.52,y-.07]],6);
          drum(i%3?0xffc254:glow,u,v,w*.505,y-.02,.046,w*.51,6);
          if(near&&i>0)for(let m=0;m<3;m++){
            const b=a+.48*m,dx=u+sin(b)*w*.83,dz=v+cos(b)*w*.83;
            rod(gold,[dx,y-.4,dz],[dx,y-min(q*.77,1.25+m*.64),dz],w*.115,.097,5);
          }
        }else{
          T.wonderLandscape.ledge(panel,u,cap-.05,v,w,q,w*.94,i+3.2, [0x756252,0x978165,0xba9772,0x9d7958,0xb69467],i%3?0x7c963f:0,near?3:1);
        }
      }
    }else if(kind==='idol'){
      // Long, chamfered cheek planes rise out of the broken collar. Scale
      // vertical offsets to each shaft so even the shortest face fits.
      const stone=0x52635d,shade=0x3a4845,capstone=0x75837a;
      const face=(u,q,v)=>[x+r*u,cap+h*q,z+r*v];
      const course=(c,f,q,a,b,light)=>{
        const corners=(s,m)=>[[-.57,.83],[.57,.83],[.8,.57],[.8,-.51],[.51,-.78],[-.51,-.78],[-.8,-.5],[-.8,.57]]
          .map(([u,v])=>face(s*u,m,s*v));
        const bottom=corners(a,f),upper=corners(b,q);
        for(let i=0;i<8;i++){
          const k=(i+1)%8;
          panel(c,bottom[i],bottom[k],upper[k],upper[i],light*(i%2?.94:1.04));
        }
      };
      turn(stone,x,z,[[0,cap],[r*1.14,cap],[r*1.08,cap+h*.12],[r*.88,cap+h*.18],[0,cap+h*.18]],10);
      course(stone,.085,.27,.85,1,.86);
      course(wall,.27,.62,1,1.12,1);
      course(stone,.62,.76,1.12,1.06,.89);
      course(wall,.76,.95,1.06,.99,1);
      for(const d of pair){
        const P=(u,q,v)=>face(u*d,q,v);
        // Recessed eyes, overhanging brows, a triangular plane below the lid.
        panel(ink,P(.066,.64,.929),P(.59,.66,.929),P(.59,.732,.921),P(.065,.737,.925));
        panel(trim,P(.239,.663,.944),P(.31,.67,.944),P(.31,.733,.935),P(.239,.725,.935));
        rod(capstone,P(.05,.74,.96),P(.644,.775,.88),r*.127,r*.083,5);
        panel(capstone,P(.1,.615,.933),P(.606,.645,.914),P(.573,.51,.915),P(.263,.423,.89),.92);
        panel(wall,P(.104,.747,.924),P(.148,.445,.961),P(0,.471,1.263),P(0,.733,1.023));
        panel(stone,P(.148,.445,.961),P(.104,.446,.878),P(0,.404,.913),P(0,.471,1.263));
        const [a,b,c]=P(.858,.55,.1);
        B(stone,a,b,c,.27*r,.32*h,.56*r,.72);
        if(near){
          wheel(bronze,a,b-.117*h,c+.25*r,r*.16,.127,10);
          const cut=[P(.53,.783,.885),P(.39,.86,.872),P(.441,.91,.851),P(.25,.94,.851)];
          curve(shade,cut,.059,.031,4);
        }
      }
      rod(shade,face(-.31,.342,.866),face(.28,.348,.869),.121,.08,5);
      rod(capstone,face(-.23,.312,.864),face(.247,.317,.864),.107,.088,5);
      turn(stone,x,z,[[r*.82,H-h*.115],[r*1.14,H-h*.081],[r*1.1,H-h*.04],[0,H-h*.04]],10);
      for(let m=0;m<10;m++){
        const a=(m+.5)*tau/10,dx=r*.79*sin(a),dz=r*.79*cos(a);
        const y=H-h*(.012+.019*cos(a*3+t.i));
        drum(m%3?capstone:stone,x+dx,z+dz,.34*r,H-h*.056,y-H+h*.056,.31*r,6);
      }
      drum(green,x,z,.776*r,H-.059*h,.061*h,.701*r,9);
    }else if(kind==='mill'){
      const lip=r*.55;
      turn(wall,x,z,[[0,cap],[r*1.02,cap],[r*.82,cap+h*.08],[r*.68,cap+h*.19],
        [r*.452,H-.96],[lip,H-.82],[lip,H-.26],[r*.483,H],[r*.362,H],[r*.362,H-h*.24],[0,H-h*.24]],12);
      for(let m=0;m<4;m++){
        const f=m*.204+.19,y=cap+f*h,a=r*(.68-.228*(f-.19)/(.81-.96/h));
        turn(iron,x,z,[[a-.17,y-.26],[a+.19,y-.19],[a+.19,y+.19],[a-.15,y+.26]],12);
        if(fine)for(let k=0;k<12;k++){
          const b=k*tau/12;
          rod(bronze,[x+(a-.07)*sin(b),y,z+(a-.07)*cos(b)],[x+(a+.21)*sin(b),y,z+(a+.21)*cos(b)],.083,.074,5);
        }
      }
      if(near)for(let k=0;k<12;k++){
        const a=k*tau/12,u=sin(a),v=cos(a);
        rod(wall,[x+r*u*.87,cap+.2,z+r*v*.87],[x+r*u*.642,cap+h*.229,z+r*v*.642],.51,.163,5);
      }
    }else if(kind==='mast'){
      const reach=r*1.27,top=H-min(2,h*.22),fall=min(h*.79,reach*1.08);
      const dx=-.087*h;
      rod(dark,[x,cap,z],[x+dx,H,z],.49,.154,8);
      rod(wood,[x+dx-reach,top+.51,z],[x+dx+reach,top-.51,z],.22,.16,7);
      for(const s of pair){
        rod(dark,[x+s*r*.93,cap,z],[x+dx,top+.16,z],.066,.048,4);
        rod(dark,[x+dx,H,z],[x+dx+s*reach*.93,top-.48*s,z],.057,.04,4);
      }
      // A bowed sail has a catenary foot. The kite village flies split
      // pennants, the dock flies one connected sail.
      const n=fine?20:10;
      const pt=(i,l)=>{
        const a=i/n*2-1,b=l/5,c=j===7?1-.16*cos(a*PI*5):1-.22*a*a;
        return [x+dx+reach*.91*a*(1-b*.127),top-.47*a-fall*b*c,z+.064+fall*(.235-.105*a*a)*sin(b*2.67)];
      };
      for(let i=0;i<n;i++)for(let l=0;l<5;l++){
        const tone=l===4?gold:j===7?(Math.floor(i*5/n)%2?red:glow):l===1?teal:0xfff2c9;
        panel(tone,pt(i,l),pt(i+1,l),pt(i+1,l+1),pt(i,l+1),.9+.083*cos(i*2));
      }
      for(const i of [0,n])curve(dark,[0,1,2,3,4,5].map(l=>pt(i,l)),.055,.031,4);
    }else if(kind==='derrick'){
      const point=(a,s,m)=>[x+a*(r*.97*(1-m)+1.81*m),cap+(h-2.38)*m,z+s*(r*.74*(1-m)+1.49*m)];
      for(const a of pair)for(const s of pair){
        rod(iron,point(a,s,0),point(a,s,1),.4,.24);
        for(let i=0;i<4;i++){
          const m=i/4,b=(i+1)/4;
          rod(wood,point(a,s,m),point(-a,s,b),.128,.127,5);
          rod(iron,point(a,s,m),point(a,-s,b),.115,.124,5);
          if(a>0)rod(bronze,point(a,s,b),point(-a,s,b),.142,.142,5);
        }
      }
      B(wood,x,H-2.45,z,6,.55,4.32);
      rod(iron,[x,H-1.31,z-1.83],[x,H-1.31,z+1.83],.278);
      for(const d of pair){
        const v=z+d*1.37;
        wheel(iron,x,H-1.31,v,1.12,.22,16);
        for(let i=0;i<6;i++)rod(bronze,[x,H-1.31,v],[x+1.23*sin(i*PI/3),H-1.31+1.23*cos(i*PI/3),v],.115,.064,5);
        rod(dark,[x+1.23,H-1.31,v],[x+r*.85,cap,v],.072,.062,5);
      }
    }else if(kind==='dome'){
      const shape=[[1.15,0],[1.17,.08],[1.02,.14],[.99,.42],[.9,.61],[.67,.81],[.33,.94],[.16,.97],[.07,1]];
      turn(roof,x,z,shape.map(([a,b])=>[r*a,cap+b*h]),near?24:16);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        curve(i%3?bronze:gold,shape.map(([d,b])=>[x+d*r*cos(a),cap+h*b,z+d*r*sin(a)]),.132,.048,5);
      }
      drum(gold,x,z,r*.25,H-.042*h,.043*h,r*.12,12);
      rod(bronze,[x,H-.27,z],[x,H+1.12,z],.086);
      wheel(gold,x,H+.71,z,.59,.12,16);
      if(near)for(let i=0;i<12;i++){
        const a=tau*i/12;
        rod(trim,[x+r*1.036*cos(a),cap+.14*h,z+r*1.036*sin(a)],[x+r*1.016*cos(a),cap+.33*h,z+r*1.016*sin(a)],.153,.087,5);
      }
    }else return false;
    return true;
  }
  T.towerView={rig,bay,windowFrame,crown};
})(globalThis.Trail);
