// Walkable monuments. Fixed architecture is batched by bay. Only lift cars,
// moving machinery and the changing parts of each restoration get transforms.
(function(T,G){
  'use strict';
  const {abs,min,max,sin,cos,PI,hypot,atan2,ceil,floor}=Math,tau=PI*2;
  T.heritageView=function(p,game,parent,near,mobile,tools){
    const {j,hall:h}=p;
    const {space,panel,block:B,turn,drum,rod,orb,curve,wheel,flush,arch,rose,roofPeak,lancet,wall,trim,roof,mat,batch}=tools;
    const gold=0xe4ae50,glow=0xffe9a2,iron=0x403e4a,wood=0x875036,bark=0x523329,red=0xbb4229,blue=0x48abb3,
      bone=0xe9cc93,green=0x557c3d,moss=0x8b9a3d,grey=0x7c7065,ink=0x253443,snow=0xe1effb,copper=0xb96c3a;
    const rng=T.wild.random(p.x,p.z,810),pick=a=>a[floor(rng()*a.length)];
    const animations=[],book=game.wonders.vaults;
    const vine=[0,1,3,4,5,6,10,11,13,15].includes(j),cold=j===12||j===13;
    function moving(x,y,z,draw,update){
      if(!near)return;
      const obj=new G.Group();obj.position.set(x,y,z);parent.add(obj);
      const kit=batch(obj,mat);draw(kit);kit.flush();
      animations.push((r,done,t)=>update(obj,r,done,t));
      return obj;
    }
    function ivy(x,y,z,n,span=1){
      if(!near)return;
      for(let k=0;k<n;k++){
        let u=x+(rng()-.5)*span,v=y+rng()*.27;
        const l=2+floor(rng()*5);
        for(let i=0;i<l;i++){
          const a=u+.27*sin(i+k),b=v-.34-rng()*.25;
          rod(cold?0xb9dbe4:bark,[u,v,z],[a,b,z+.046],.057,.034,4);
          if(cold)rod(snow,[a,v,z],[a+.08,b-.42,z],.109,.016,5);
          else{
            const d=i%2?1:-1;
            panel(i%3?green:moss,[a,b,z],[a+.09*d,b+.19,z+.18],[a+.48*d,b-.06,z+.12],[a+.31*d,b-.27,z+.21]);
          }
          u=a;v=b;
        }
      }
    }
    function crack(x,y,z,len){
      if(!near)return;
      for(let i=0;i<6;i++){
        const u=x+.56*(rng()-.5),v=y-len*(.08+rng()*.23);
        rod(ink,[x,y,z],[u,v,z],.039,.027,4);
        if(i===2)rod(ink,[u,v,z],[u-.37,v-.3,z],.034,.009,4);
        x=u;y=v;
      }
    }
    // Each bay uses the trade or ritual of its own site. The lift stays
    // clear, with pieces attached to the inside wall above the footpath.
    function bay(t,i,r,L){
      const left=i===2,offset=left?0:L;
      const y=offset+1.57,d=r-.74;
      B(wood,0,y-.31,d,2.48,.16,.68);
      const lanterns=j===3||j===13;
      for(const s of [-1,1]){
        const top=lanterns?4.4:1.27;
        B(bark,s*.88,offset+top*.5,d+.26,.19,top+.12,.2);
        rod(bark,[s*.88,y-.94,d+.26],[s*.88,y-.39,d-.33],.101);
      }
      if(lanterns)B(wood,0,offset+4.31,d+.11,2.47,.18,.39);
      switch(j){
        case 0:
          for(let k=0;k<6;k++){
            const a=k*.33-.82,b=.72+.5*rng();
            B(pick([red,bark,wall,green]),a,y-.23+b/2,d,.29,b,.47);
            B(gold,a,y+.07,d-.248,.25,.064,.056);
          }break;
        case 1:
          for(let k=0;k<3;k++){
            const x=(k-1)*.68;
            drum(roof,x,d,.26,y-.21,.95,.21,6);drum(gold,x,d,.28,y+.69,.18,.18,6);
            orb(glow,x,y+.87,d,.11,.28,.13,5);
          }break;
        case 2:case 8:case 9:{
          const c=j===2?iron:j===8?copper:gold;
          wheel(c,0,y+.91,d,1,.184,16);
          for(let k=0;k<10;k++){
            const a=k*PI/5;
            rod(c,[0,y+.91,d],[1.34*sin(a),y+.91+1.34*cos(a),d],j===2?.06:.114);
          }
          orb(j===9?red:trim,0,y+.91,d,.34,.34,.27);
          if(j===8)for(let k=-1;k<=1;k++)rod(glow,[k*.52,y-.2,d-.31],[k*.68,y+.39+rng()*.33,d-.33],.171,.017);
          break;
        }
        case 3:case 13:
          for(let k=-1;k<=1;k++){
            const u=k*.74,H=y+1.37-.48*abs(k);
            rod(wood,[u,H,d],[u,offset+4.31,d],.038);
            orb(k?red:glow,u,H,d,.39,.61,.34,8);
            for(const s of [-1,1])drum(bark,u,d,.22,H+s*.54,.09);
            rod(gold,[u,H-.55,d],[u,H-1,d],.048,.099);
          }break;
        case 4:case 12:
          for(let k=-2;k<=2;k++){
            const len=1.29+abs(k)*.58;
            drum(k%2?trim:gold,k*.43,d,.18,y-.21,len);
            drum(iron,k*.43,d,.138,y+len-.205,.029);
            B(ink,k*.43,y+.13,d-.19,.121,.26,.04);
          }break;
        case 5:case 7:
          for(let k=0;k<5;k++)drum(k%2?gold:wood,0,d,.44,y-.18+.116*k,.11);
          rod(wood,[0,y+.16,d],[0,y+2.03,d],.061);
          panel(j===7?red:trim,[-1,y+1,d],[0,y+2.32,d],[1,y+1,d],[0,y+.36,d]);
          break;
        case 6:case 11:
          orb(bone,0,y+.69,d,.84,.94,.42);
          for(const s of [-1,1]){
            orb(ink,s*.31,y+.87,d-.34,.19,.25,.065);
            curve(trim,[[s*.51,y+1.3,d],[s*.91,y+1.82,d],[s*.96,y+2.66,d]],.22,.017);
          }break;
        case 10:
          drum(wall,0,d,.39,y-.21,.74,.51);
          for(let k=-2;k<=2;k++){
            rod(wood,[0,y+.33,d],[k*.37,y+1.73-abs(k)*.32,d],.075);
            orb(k%2?moss:green,k*.37,y+1.73-abs(k)*.32,d,.29,.56,.29,6);
          }break;
        case 14:case 15:
          wheel(gold,0,y+1,d,1,.087,18);
          orb(j===15?glow:blue,0,y+1,d,.39,.39,.23);
          for(let k=0;k<5;k++)orb(k%2?trim:blue,cos(k*1.25),y+1+sin(k*1.25),d,.16,.16,.16,5);
          break;
      }
    }
    // Missing tiles, iron repairs, joint vegetation and chipped basal blocks.
    function skirt(t,r,H,i,w,hue,rustic){
      if(!near)return;
      const n=ceil(w/1.09);
      const face=i%4===0;
      for(let k=0;k<n;k++){
        const a=(k+.5)*w/n-w/2;
        if(face&&abs(a)<2.13)continue;
        const y=.45+rng()*.24;
        B(rng()<.29?trim:hue,a,y*.5,r+.35,w/n-.036,y+.14,.48,.86,.67+.32*rng());
      }
      if(!face){
        for(let k=0;k<5;k++){
          const x=(rng()-.5)*w*.72,y=1+rng()*3.35;
          B(k%3?hue:trim,x,y,r+.336,.43+rng()*.74,.19+rng()*.18,.094,.93,.69+.41*rng());
        }
        if(!rustic&&rng()<.41){
          for(let k=0;k<3;k++){
            const y=1.6+k*.43;
            B(iron,-w*.32,y,r+.429,.78,.12,.077);
            for(const s of [-1,1])orb(copper,-w*.32+s*.26,y,r+.48,.076,.066,.064,5);
          }
        }
      }
      if(i%2&&rustic)for(const s of [-1,1]){
        rod(bark,[s*w*.42,.55,r+.41],[0,4.91,r+.41],.11);
      }
      if(i%2===1&&(vine||cold))ivy(0,5.39,r+.63,3,w*.8);
    }
    function shell(t){
      const {u:x,v:z,r,H,kind,level:L}=t;
      const tree=kind==='tree',frame=['derrick','mast'].includes(kind),rock=kind==='crag'||kind==='idol';
      const hue=tree?wood:frame?bark:wall,cap=L+5.42,w=r*.82843;
      const rustic=tree||kind==='shed'||kind==='pagoda'||frame||kind==='manor';
      const worn=rock||j===4||j===5||j===15;
      const profile=(c,y,a,d,b=a)=>{
        const inside=min(a-.16,r*1.052);
        turn(c,x,z,[[inside,y],[a,y],[a,y+d*.16],[b,y+d],[inside,y+d],[inside,y]],8);
      };
      // A continuous hollow shaft. Opposing openings remain clear at ground
      // level. Broken traceries above the waist frame the view from the lift.
      drum(hue,x,z,r*1.08,-.42,.426,r*1.08,8);
      for(let i=0;i<8;i++){
        space(x,z,i*PI/4);
        const face=i%4===0,open=frame||worn&&i===((t.i+1)%3+1);
        const edge=face?max(.1,(w-3.46)*.5):.32;
        if(face){
          for(const d of [-1,1]){
            B(hue,d*(1.73+edge*.5),2.57,r,edge,5.31,.68);
            B(trim,d*1.75,1.76,r,.32,3.61,.94);
            B(roof,d*1.76,.42,r,.48,.91,1.12);
          }
          arch(0,3.31,r,1.61,1.34,.42,1.06,trim,!rustic,near?10:6);
          B(hue,0,5.17,r,3.5,1.06,.67);
          if(near){
            orb(glow,0,4.89,r+.63,.26,.41,.17,6);
            for(let k=0;k<4;k++)B(k%2?trim:hue,0,.037,r+.45+k*.83,3.68-k*.22,.106,.78);
          }
        }else if(!open){
          B(hue,0,2.79,r,w,5.83,.65);
          if(near){
            B(roof,0,1.01,r-.36,w,.23,.22);
            B(roof,0,.7,r+.36,w,.58,.25);
            if(!rustic)crack(-w*.32,4.7,r+.354,3.3);
            if(i%2){
              B(roof,0,2.53,r-.38,1.4,2.38,.15);
              wheel(gold,0,2.59,r-.5,.43,.11,9);
              B(gold,0,2.6,r-.5,.12,1.74,.09);
            }
          }
        }
        if(near&&(i===2||i===6))bay(t,i,r,L);
        skirt(t,r,H,i,w,hue,rustic);
        const a=w*.49;
        B(hue,a,cap*.5,r,.79,cap+.39,.82,.78,.81+rng()*.31);
        if(open||frame){
          const f=ceil((L-4)/5);
          for(let k=0;k<f;k++){
            const y=5+(L-5)*k/f;
            rod(wood,[-a,y,r],[a,y+(L-5)/f,r],.172);
            rod(iron,[a,y,r],[-a,y+(L-5)/f,r],.124);
          }
        }else{
          const n=ceil((L-5.7)/6.2);
          for(let k=0;k<n;k++){
            const dy=(L-5.7)/n,y=5.7+k*dy;
            if((k+i+t.i)%3===0||kind==='spire'){
              for(const s of [-1,1])B(hue,s*w*.348,y+.5*dy,r,w*.31,dy,.58);
              B(trim,0,y+.55,r,w,.99,.74);
              if(near)T.towerView.windowFrame(t,tools,y,dy,w,r);
            }else{
              B(hue,0,y+dy*.5,r,w,dy,.59,1,.83+rng()*.25);
              if(near&&rng()<.43)B(roof,-.17,y+dy*.47,r+.34,w*.57,.28,.16);
            }
            if(near&&vine&&rng()<.45)ivy(a-.48,y+1,r+.42,2,1.4);
          }
        }
        if(near){
          for(const y of [1.4,5.49,L-.36,L+4.75]){
            B(trim,a,y,r,.93,.37,1.15);
            if(y===5.49&&cold)ivy(a,y,r+.54,3);
          }
          if(rock||tree)rod(hue,[a,-.2,r+1.3],[a,7,r],.92,.3,6);
        }
        T.towerView.bay(t,p,i,near,mobile,tools);
        space();
      }
      profile(trim,5.38,r*1.21,.37,r*1.13);
      profile(roof,L-.8,r*1.11,.76,r*1.34);
      profile(trim,L-.32,r*1.35,.35);
      profile(trim,cap-.53,r*1.16,.55,r*1.32);
      // Annular gallery floor, hoisting ropes, guide rails and winch.
      turn(hue,x,z,[[1.98,L-.39],[r*1.31,L-.39],[r*1.31,L],[1.98,L],[1.98,L-.39]],16);
      drum(roof,x,z,r*1.15,cap-.1,.51,r*1.16,8);
      if(near)T.towerView.rig(t,p,game,{...tools,moving});
      const top=max(cap+.5,H);
      // District-specific crowns, deliberately off-axis or missing bays.
      if(T.towerView.crown(t,p,near,mobile,tools)){flush();return;}
      if(tree){
        for(let i=0;i<11;i++){
          const a=i*2.4,u=x+sin(a)*r*1.14,v=z+cos(a)*r*1.14,y=cap+max(r*.96,2+(top-cap)*(.44+.24*sin(i*8)));
          curve(bark,[[x,cap+.37,z],[x+(u-x)*.49,cap+r*.65,z+(v-z)*.49],[u,y-.43,v]],r*.156,.42);
          T.grove.crown(panel,u,y,v,r*1.13,r*.85,r*1.03,near&&!mobile?1:0,i);
          if(near&&i<5)ivy(u,y-2,v+r*.86,4,3);
        }
        B(wall,x,cap+2,z+r*.8,r,4.23,4);roofPeak(x,z+r*.8,r*.64,cap+4,4,'pagoda');
      }else{
        if(kind==='bell'){
          // A bell in a seaward bay leaves both the ropes and the hatch free.
          const v=z-r+.49;
          B(wood,x,L+4.29,v,r*.88,.29,1.21);
          for(const s of [-1,1]){
            const u=x+s*r*.361;
            rod(wood,[u,L+3.25,z-r],[x+s*r*.214,L+4.26,v],.117);
            B(gold,u,L+4.29,v,.146,.34,1.26);
          }
          rod(iron,[x,L+1.96,v],[x,L+4.51,v],.081);
          turn(gold,x,v,[[.49,L+2.19],[.91,L+2.01],[.94,L+2.13],[.71,L+2.36],[.54,L+3.43],[.24,L+3.67],[0,L+3.69]],12);
          orb(iron,x,L+1.96,v,.221);
        }
        if(kind==='pagoda'){
          // An open skirt around the shaft. A full second roof crosses the car.
          turn(roof,x,z,[[r*1.05,L-1.11],[r*1.51,L-2.58],[r*1.54,L-2.34],[r*1.29,L-2.07],[r*1.06,L-.69]],8);
          for(let i=0;i<8;i++){
            const a=(i+.5)*PI/4;
            curve(cold?snow:trim,[1.53,1.29,1.06].map((u,k)=>[x+r*u*cos(a),L-[2.34,2.07,.69][k],z+r*u*sin(a)]),.123,.081,5);
          }
          pavilion(x,z,r*1.37,r*1.37,cap,roof);
        }
        roofPeak(x,z,r*1.18,cap+.26,max(2,top-cap),rustic?'pagoda':kind);
        if(kind==='spire')for(let k=0;k<4;k++){
          const u=x+r*cos(k*PI/2),v=z+r*sin(k*PI/2);
          drum(wall,u,v,.69,cap-.24,2.62);roofPeak(u,v,1.16,cap+2,6,'spire');
        }
      }
      flush();
    }
    const decks=h.walks.flatMap(route=>route.steps);
    const pads=new Set();
    function span(a,index){
      const {x,z,y,u,v,b,c,s,w,d}=a;
      const wooden=[0,2,3,5,7,8,10,13].includes(j),works=[2,8,9].includes(j),rope=wooden&&!works;
      const base=wooden?wood:wall,k=works?iron:roof;
      const pt=(t,e,dy=0)=>[x+(u-x)*t+e*s,y+(b-y)*t+dy,z+(v-z)*t-e*c];
      const n=near?ceil(d/(wooden?.71:1.25)):1;
      for(let i=0;i<n;i++){
        const left=i/n,right=(i+1)/n,paint=i%6===0?trim:base;
        panel(paint,pt(left,-w),pt(left,w),pt(right,w),pt(right,-w),.72+.42*rng());
        if(near)rod(k,pt(left,-w,.008),pt(left,w,.008),.024,.024,4);
      }
      for(const end of [0,1]){
        panel(base,pt(end,-w),pt(end,w),pt(end,w,-.65),pt(end,-w,-.65),.71);
        const q=end?b:y;
        if(q>0)continue;
        // Anchor the ramp where it reaches grade. Never extend a thin
        // floating slab past the last tread on a bank.
        const foot=end?1-min(.5,2.32/d):min(.5,2.32/d);
        for(const side of [-w,w]){
          const [U,H,V]=pt(foot,side),floor=tools.sample(p.x+U,p.z+V)-p.base;
          panel(base,pt(end,side),pt(foot,side),[U,floor-.19,V],pt(end,side,-.19),.81);
          if(H-floor>.57)rod(base,[U,floor-.31,V],[U,H-.21,V],.24,.175,6);
        }
      }
      for(const side of [-w,w]){
        panel(base,pt(0,side,-.67),pt(0,side),pt(1,side),pt(1,side,-.67),.7);
        rod(k,pt(0,side,-.54),pt(1,side,-.54),.19);
        if(!near)continue;
        rod(trim,pt(0,side*.93,.021),pt(1,side*.93,.021),.042);
        // Test both ends and the midpoint of every rail. At a fork either
        // span may be the one that terminates, including a branch halfway
        // along another span. A crossing on a different floor stays closed.
        const clear=t=>{
          const [U,H,V]=pt(t,side);
          for(const z of decks){
            if(a===z)continue;
            const dx=U-z.x,dz=V-z.z,along=max(0,min(z.d,dx*z.c+dz*z.s));
            if(abs(H-z.y-(z.b-z.y)*along/z.d)>1.41)continue;
            if(hypot(dx-z.c*along,dz-z.s*along)<z.w-.04)return false;
          }
          return true;
        };
        const count=ceil(d/2.61),openings=[];
        for(let i=0;i<=count;i++){
          const t=i/count;
          openings.push(clear(t));
        }
        for(let i=0;i<=count;i++){
          if(!openings[i])continue;
          const t=i/count,ht=.94+.064*sin(2.4*i+index);
          rod(k,pt(t,side,-.43),pt(t,side,ht+.14),.131,.099,6);
          rod(trim,pt(t,side,ht+.08),pt(t,side,ht+.18),.149,.147,5);
          if(works||!wooden)rod(trim,pt(t,side,-.14),pt(t,side,.125),.184,.158,5);
          if((i+index)%4===0){
            rod(glow,pt(t,side,ht+.163),pt(t,side,ht+.491),.117,.129,6);
            rod(k,pt(t,side,ht+.482),pt(t,side,ht+.62),.194,.06,6);
          }
          if(i===count||!openings[i+1]||!clear((i+.5)/count))continue;
          const end=(i+1)/count,last=.94+.064*sin(2.4*(i+1)+index);
          if(rope){
            const sag=r=>ht+(last-ht)*r-.76*r*(1-r);
            curve(bark,[0,.33,.67,1].map(q=>pt((i+q)/count,side,sag(q))),.066,.066,5);
          }else{
            rod(trim,pt(t,side,ht),pt(end,side,last),.099,.099,5);
            if(works)rod(iron,pt(t,side,.18),pt(end,side,last-.12),.046,.046,4);
            else rod(k,pt(t,side,.44),pt(end,side,.44),.053,.053,4);
          }
        }
      }
      panel(k,pt(0,-w,-.66),pt(1,-w,-.66),pt(1,w,-.66),pt(0,w,-.66));
      const key=u+','+v+','+b;
      if(b>.3&&!pads.has(key)){
        pads.add(key);
        turn(k,u,v,[[0,b-.86],[w-.12,b-.86],[w+.13,b-.57],[w+.13,b-.102],[0,b-.102]],16);
        drum(base,u,v,w+.12,b-.103,.079,w+.09,16);
        // Plank ends and socket rings follow the bend. Clear the centre of
        // the junction for a turning player.
        if(near)turn(trim,u,v,[[w+.135,b-.43],[w+.135,b-.32]],16);
      }
      for(const {t,x,z,y,r} of a.braces){
        const ground=tools.sample(x+p.x,z+p.z)-p.base;
        rod(k,[x,ground-.47,z],[x,y-.5,z],r*1.21,r*.86,8);
        drum(wooden?iron:wall,x,z,r*1.56,ground-.21,.76,r*1.32,8);
        drum(trim,x,z,r*1.26,ground+.55,.116,r*1.25,8);
        // Each beam is supported underneath both sides. Keep the lower
        // bearing inside the pier even on the first short sloping section.
        const start=[x,max(ground+.26,y-2.51),z];
        rod(base,start,pt(max(0,t-1.61/d),0,-.66),.185);
        rod(base,start,pt(t,-w*.76,-.53),.18);
        rod(base,start,pt(t,w*.76,-.53),.18);
        rod(k,pt(t,-w,-.68),pt(t,w,-.68),.19,.19,6);
        if(near)drum(trim,x,z,r*1.11,y-1.16,.32,r*1.32,7);
      }
    }
    function barrier(b){
      const {u:x,v:z,w,d,h:H,type}=b;
      const side=d>w,half=max(w,d),deep=min(w,d);
      space(x,z,side?PI/2:0);
      if(type==='shelf'){
        B(bark,0,H*.49,0,half*2,H,deep*1.31);
        for(let k=0;k<7;k++){
          const y=k*H/7;
          B(wood,0,y+.17,0,half*2,.27,deep*2);
          if(near)for(let a=-half+.31;a<half-.25;a+=.46){
            if(rng()<.17)continue;
            const h=.31+.46*rng();
            B(pick([wall,bark,green,red,wood,roof,trim]),a,y+.29+h/2,0,.41,h,deep*1.78);
            if(rng()<.48)B(gold,a,y+.42,0,.36,.048,deep*1.8);
          }
        }
        for(let a=-half;a<=half;a+=3.45)B(wood,a,H/2,0,.27,H,deep*2.1);
      }else{
        const k=type==='bench'?wood:type==='rock'?grey:type==='screen'?red:wall;
        B(k,0,H*.4,0,half*2,H*.83,deep*1.94,.94);
        const rows=type==='bench'?1:3;
        for(let n=0;n<rows;n++){
          const count=ceil(half/1.26);
          for(let i=0;i<count;i++){
            const a=2*half*((i+.5)/count-.5),y=H*(.78+n*.069);
            if(n===2&&rng()<.29)continue;
            B(n===rows-1?trim:k,a,y,0,2*half/count-.055,H*.109,deep*(1.9+rng()*.16),.91,.74+.36*rng());
            if(near&&rng()<.42)ivy(a,y,deep*1.08,2,1.3);
          }
        }
        if(type==='relief'||type==='screen')for(let a=1-half;a<=half;a+=3.17){
          B(roof,a,H*.43,deep,.82,H*.73,.23);
          wheel(gold,a,H*.59,deep+.16,.59,.11,8);
          B(trim,a,H*.38,deep+.17,.11,H*.36,.11);
        }
        if(near)for(let i=0;i<5;i++)crack((rng()-.5)*half*1.8,H*.8,deep+.015,H*.48);
      }
      space();
    }
    function column(b){
      const {u:x,v:z,h:H,w:r,type:k}=b;
      if(k==='oven'){
        turn(0x8f422e,x,z,[[r,0],[r*1.03,3],[r*.87,7],[r*.51,H-2],[r*.66,H],[r*.48,H],[r*.48,H-2]],12);
        for(let i=0;i<4;i++)drum(iron,x,z,r*(1.04-.126*i),2+3.4*i,.51);
        B(iron,x,2,z+r,4,4,.45);B(0xff7f2c,x,1.6,z+r+.28,3.05,2.92,.21);
        for(let i=-2;i<=2;i++)B(iron,x+i*.64,1.5,z+r+.46,.15,3.1,.16);return;
      }
      if(k==='root'||k==='stump'){
        drum(wood,x,z,r*1.29,-.62,H+.56,r*.78);
        for(let i=0;i<7;i++){
          const a=i*tau/7;
          curve(bark,[[x+cos(a)*r*2.1,.06,z+sin(a)*r*2],[x+cos(a)*r,2+rng()*2,z+sin(a)*r],[x+cos(a)*r*.66,H,z+sin(a)*r*.66]],.63,.21);
        }
        if(k==='root')for(let i=0;i<6;i++)T.grove.crown(panel,x+5*sin(i),H+2*cos(i),z+4*cos(i),5.6,3.83,5.61,near&&!mobile?1:0,i,true);
        return;
      }
      if(k==='rib'||k==='bone'){
        const cx=k==='rib'?-15:0,boneColor=k==='rib'?wood:bone;
        curve(boneColor,[[x,-.36,z],[cx+(x-cx)*1.18,H*.47,z+.54],[x,H*.79,z],[cx+.43*(x-cx),H,z-1.4],[cx+.14*(x-cx),H+1.34,z-1.82]],r*1.5,.23,8);
        orb(boneColor,x,.7,z,1.22*r,1.68*r,1.24*r);return;
      }
      if(k==='crag'){
        for(let i=0;i<8;i++)drum(i%2?wall:grey,x+sin(i)*r,z+cos(i)*r,r*.92,-.51,H*(.27+.69*rng()),r*.69,6);
        return;
      }
      const worn=['flute','idol','moon'].includes(k);
      const taper=k==='rig'?.21:.86,base=k==='iron'?iron:k==='lacquer'?red:k==='rig'||k==='cedar'?wood:wall;
      drum(base,x,z,r,-.4,H+.38,r*taper,k==='wax'?6:9);
      for(const y of [.42,H*.22,H-.38])drum(y>.5?trim:roof,x,z,r*1.32,y,.44,r*1.2);
      if(worn){
        if(k==='idol'){
          B(trim,x,H*.84,z,5,4,4,.86);
          for(const d of [-1,1])B(ink,x+d,H*.85,z+2,.75,.35,.27);
          B(wall,x,H*.78,z+2,.94,2.53,1);
        }
        for(let i=0;i<4;i++){
          const d=i*1.57;
          rod(trim,[x+r*cos(d),.21,z+r*sin(d)],[x+r*.88*cos(d),H*(.57+rng()*.42),z+r*.88*sin(d)],.17,.12);
        }
        ivy(x,H,z+r,4,r*2);
      }
    }
    function ribbon(a,b,k,width,sag){
      const pt=(t,d)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*sag*t*(1-t)+d,a[2]+(b[2]-a[2])*t+.52*sin(t*PI)];
      for(let i=0;i<10;i++){
        const t=i/10;
        panel(i%4?k:trim,pt(t,0),pt(t+.1,0),pt(t+.1,-width),pt(t,-width));
        if(near)rod(bark,pt(t,0),pt(t+.1,0),.087);
      }
      return pt;
    }
    function pavilion(x,z,w,d,y,color){
      // Swept tiles rise at the hips, with shadowed purlins below the eave.
      const pt=(a,b,s)=>[x+w*a*(1-.32*b),y+b*3.7+a*a*(1-b)*1.19-1.31*sin(PI*b),z+s*d*(1-b)];
      for(const s of [-1,1]){
        for(let i=0;i<16;i++){
          const a=i/8-1;
          for(let k=0;k<4;k++){
            const b=k/4;
            panel(color,pt(a,b,s),pt(a+.125,b,s),pt(a+.125,b+.25,s),pt(a,b+.25,s),.8+rng()*.25);
            if(!k)rod(trim,pt(a,b,s),pt(a+.125,b,s),.22);
          }
          if(near)curve(cold?snow:roof,[0,.25,.5,.75,1].map(b=>pt(a,b,s)),.13);
        }
        for(let i=0;i<4;i++){
          const a=i/4;
          panel(color,pt(s,a,1),pt(s,a+.25,1),pt(s,a+.25,-1),pt(s,a,-1));
        }
        B(wood,x,y-.5,z+s*d*.71,w*1.88,.68,.44);
      }
      B(trim,x,y+3.77,z,1.53*w,.42,.51);
    }
    // Follow the two alleys between the bathhouse and the side cottages.
    // Stations are at different heights. Both courses fall all the way to
    // the pool, with a timber bent under each bend instead of a free pipe.
    function flume(q){
      const {u:x,v:z,y}=q,d=Math.sign(x),hot=q.kind==='hot';
      const channel=hot?0x9fded6:0x65bfd3,reed=0x979148;
      const path=[[x,y-.53,z+.32],[x,y-.89,z+2.55],[6.2*d,hot?5.32:3.77,-26],
        [6.2*d,hot?3.73:3,-18],[6.2*d,2.16,-9],[5.48*d,1.08,-3.35],[4.58*d,.61,-1.25]];
      rod(copper,[x,y+.99,z-.23],[x,y-.58,z-.23],.21);
      rod(copper,[x,y-.53,z-.23],path[0],.22);
      for(let i=1;i<path.length;i++){
        const [u,h,v]=path[i],a=path[i-1];
        const edge=(pt,s,dy)=>[pt[0]+s,pt[1]+dy,pt[2]];
        for(const s of [-1,1]){
          rod(reed,edge(a,s*.31,0),[u+s*.31,h,v],.122,.122,7);
          if(near)rod(bark,[u+s*.31,h,v],[u+s*.31,h-.07,v+.17],.141,.141,7);
        }
        panel(wood,edge(a,-.31,-.09),edge(a,.31,-.09),[u+.31,h-.09,v],[u-.31,h-.09,v]);
        panel(channel,edge(a,-.24,.022),edge(a,.24,.022),[u+.24,h+.022,v],[u-.24,h+.022,v]);
        if(i===path.length-1)break;
        B(wood,u,h-.18,v,1.22,.19,.39);
        for(const s of [-1,1]){
          const f=u+s*.413,base=tools.sample(p.x+f,p.z+v)-p.base-.26;
          rod(bark,[f,base,v],[f,h-.2,v],.121,.105,6);
          if(h>2.5){
            rod(wood,[f,h-1.87,v],[u-s*.41,h-.23,v],.072);
            rod(wood,[f,h-1.21,v],[u+(path[i+1][0]-u)*.18,h-.35,v+1],.082);
          }
        }
      }
      const [u,h,v]=path.at(-1);
      if(!near){
        rod(channel,[u,h,v],[u,-.65,v+.32],.162,.119,5);
        return;
      }
      const flow=moving(u,h,v,({rod,orb})=>{
        rod(channel,[0,.02,0],[0,-.25,.24],.243,.204,7);
        rod(channel,[0,-.23,.23],[0,-1.34,.39],.205,.161,7);
        orb(0xc4eee6,0,-1.23,.39,.49,.156,.47,8);
      },(o,r,done,t)=>{
        const balance=done?4:r.bits;
        o.scale.x=o.scale.z=.43+.123*(hot?balance:8-balance)+.023*sin(t*5+d);
      });
      flow.name='spring-'+q.kind;
    }
    function identity(){
      switch(j){
        case 0:
          for(let i=0;i<=5;i++){
            const x=-24+i*6.24;
            curve(wood,[[x-1,1,-64],[x+1,13,-63],[x-1,20,-54],[x+3,22,-38],[x,16,-31]],1.17,.62,8);
            if(near)ivy(x,17,-31,6,4);
          }
          for(let k=0;k<5;k++)ribbon([-26,17,-31-k*6],[9,18,-31-k*6],green,.26,5);
          break;
        case 1:
          for(const [x,z] of [[-6,-31],[9,-31],[1.5,-44],[16.5,-44],[9,-57],[24,-57]]){
            const y=14.2+2.31*sin(z+x);
            turn(gold,x,z,[[8,y],[8,y+1],[5,y+3],[4.63,y+3],[7.55,y]],6,PI/6);
            for(let i=0;i<6;i++){
              const s=sin(i*PI/3),c=cos(i*PI/3);
              const support=h.pillars.find(b=>hypot(b.u-x-7.97*s,b.v-z-7.97*c)<2);
              if(support)rod(roof,[support.u,support.h-.68,support.v],[x+7.97*s,y+.32,z+7.97*c],.27);
              if(near&&rng()<.6)orb(gold,x+6*s,y-1,z+6*c,.61,1.86,.61,6);
            }
          }break;
        case 2:
          for(const z of [-24,-33,-44,-55,-64]){
            for(const d of [-1,1]){
              rod(iron,[-12,19,z],[-12+13*d,12.84,z],.47);
              rod(iron,[-12,12.84,z],[-12+6.5*d,16,z],.21);
            }
            B(iron,-12,12.8,z,27,.32,.49);
          }
          for(let i=0;i<19;i++)for(const d of [-1,1]){
            const z=-65+i*2.3;
            if(d<0&&[3,4,5,11].includes(i))continue;
            panel(i%3?roof:wall,[-12,19,z],[-12,19,z+2.27],[-12+14*d,12.74,z+2.27],[-12+14*d,12.74,z]);
          }
          for(let i=0;i<32;i++){
            const z=-20-i*1.31,x=-11+5*sin((z+23)*.15);
            B(bark,x,.048,z,3,.113,.31);
            for(const d of [-1,1])rod(iron,[x+.86*d,.16,z],[-11+5*sin((z+21.69)*.15)+.86*d,.16,z-1.31],.082);
          }break;
        case 3:
          pavilion(0,-54,17,11,15,roof);
          // The first two poles stand inside the outer benches. Each lamp
          // hangs from the same curve as the cable across the audience.
          {
            const cables=[[-10.6,12,-27.88],[15.9,14,-26.48]];
            for(const [x,H,z] of cables){
              rod(red,[x,.45,z],[x,H+.55,z],.21,.133);
              drum(gold,x,z,.24,H,.22,.22);
            }
            const side=cables.map(([x,H,z],i)=>{
              const end=[i?15:-16,15.74,-46];
              rod(bark,[x,H,z],end,.114);
              return t=>[x+(end[0]-x)*t,H+(end[1]-H)*t,z+(end[2]-z)*t];
            });
            for(let k=0;k<4;k++){
              const t=k/3,path=ribbon(side[0](t),side[1](t),red,.17,2.76);
              for(let i=1;i<10;i++){
                const [x,y,z]=path(i/10,0);
                rod(bark,[x,y,z],[x,y-.73,z],.045);
                turn(i%3?red:glow,x,z,[[.18,y-1.91],[.46,y-1.68],[.51,y-1.13],[.35,y-.74],[.15,y-.68]],8);
                for(const d of [.77,1.99])drum(gold,x,z,.23,y-d,.13,.21,6);
                rod(red,[x,y-1.94,z],[x+.08,y-2.46,z],.044,.079,4);
              }
            }
          }break;
        case 4:
          for(let i=0;i<14;i++){
            if([0,2,3,5,6,8,9,12,13].includes(i))continue;
            const a=(i+.5)*tau/14;
            space(14+12.1*sin(a),-53+12.1*cos(a),a);
            arch(0,11,0,2.05,3.48,.71,1.51);
            B(wall,0,15.61,0,5.53,1.22,1.41);ivy(0,15,1,5,4);
            space();
          }
          for(let i=0;i<3;i++)arch(-9+i*8,3,-33,3.35,3.81,.71,2.37);
          // The ruined roof springs only from existing pillars. Different
          // fracture lengths retain the break in the seaward side.
          for(const b of h.pillars){
            if(b.v> -39)continue;
            const dx=b.u-14,dz=b.v+53,H=b.h-.42;
            const q=[14+dx*.81,H+4.1,-53+dz*.81];
            const broken=dx<0&&dz>0;
            const end=broken?[14+dx*.65,H+5.1,-53+dz*.65]:[14,26.1,-53];
            curve(trim,[[b.u,H,b.v],q,end],.54,broken?.32:.21,7);
          }
          turn(trim,14,-53,[[.21,25.54],[1.33,25.98],[1.12,26.39],[0,26.74]],10);break;
        case 5:
          for(const d of [-1,1]){
            for(let n=0;n<6;n++)for(let k=0;k<7;k++){
              const pt=(i,t)=>[-15+d*(9.6-abs(i-3.5)*1.24)*(1+.19*sin(t*.44)),.82+t*.91,-28-i*5];
              if(k===1&&d===1&&n>2||n===5&&k>4)continue;
              panel(n%2?wood:roof,pt(k,n),pt(k+1,n),pt(k+1,n+.92),pt(k,n+.92));
            }
            ribbon([-15+d*6,13,-28],[-15+d*6,19,-60],bark,.13,4);
          }break;
        case 6:
          for(let i=0;i<16;i++){
            const z=-23-2.57*i,y=18+4.52*sin(i*.26);
            orb(bone,0,y,z,2.59,1.91,1.72,7);
            rod(bone,[0,y,z],[.68,y+4+rng()*3,z-1.9],1.32,.03,7);
          }
          for(let i=0;i<6;i++){
            const a=i*PI/3;
            rod(bone,[10*sin(a),0,-60+8*cos(a)],[7*sin(a),7+rng()*4,-60+7*cos(a)],1.45,.11);
          }break;
        case 7:
          for(let i=1;i<h.pillars.length;i++){
            const b=h.pillars[i-1],c=h.pillars[i];
            ribbon([b.u,b.h,b.v],[c.u,c.h,c.v],i%2?red:roof,2.79,2.6);
            for(const d of [-1,1])rod(bark,[b.u,b.h,b.v],[b.u+d*2.3,1,b.v-3],.081);
          }break;
        case 8:
          for(let i=0;i<19;i++){
            const x=-26+i*2.72,z=-66.83+sin(i)*2.78,H=6+12*rng();
            drum(i%2?grey:wall,x,z,3,-1,H,2.04,6);
            for(let k=0;k<3;k++)rod(k?trim:glow,[x,H*.58,z+2],[x+1-k,H*.71+rng()*3,z+2.1],.59,.02,5);
          }
          for(const d of [-1,1])rod(iron,[-25+d*2.51,0,-47],[-25+d*1.51,21,-47],.29);
          B(wood,-25,21,-47,6,.56,1.39);wheel(copper,-25,21.7,-47,1.57,.34);break;
        case 9:
          for(let i=0;i<3;i++){
            const b=h.pillars[i],c=h.pillars[(i+1)%3];
            const pt=t=>[b.u+t*(c.u-b.u),min(b.h,c.h)-1-4*sin(t*PI),b.v+t*(c.v-b.v)];
            for(let k=0;k<13;k++)rod(k%3?iron:copper,pt(k/13),pt((k+1)/13),.27);
          }
          for(const d of [-1,1])rod(iron,[-6,.14,-39+d*.44],[20,.14,-51+d*.44],.18);
          break;
        case 10:
          // Hang the two unsupported bends from the living fork of the tree.
          for(const [x,z,y,a,b,c] of [[9,-27,7,-8,-32,12],[-9,-60,15,-20,-48,15],[-24,-34,11,-20,-48,15]]){
            for(const d of [-1,1]){
              const tip=[a+(x-a)*.71,c+4.2,b+(z-b)*.67+d*1.58];
              curve(wood,[[a,c,b],[a+(x-a)*.32,c+3.4,b+(z-b)*.3],tip],.61,.27,7);
              const end=[x+d*1.66,y-.41,z];
              rod(bark,tip,end,.098,.081,5);
              rod(wood,end,[x,y-.52,z],.201);
            }
          }
          for(const [x,z,y] of [[-8,-32,12],[-20,-48,15],[9,-57,13]]){
            drum(bark,x,z,5.5,y-.62,.61,5.56,12);
            for(let i=0;i<8;i++){
              const a=i*PI/4,u=x+4.5*cos(a),v=z+4.5*sin(a);
              rod(wood,[x,y-5,z],[u,y-.65,v],.62,.25);
              const end=[u,y+6+sin(i)*1.51,v];
              curve(bark,[[x,y,z],[x+1.7*cos(a),y+3,z+1.7*sin(a)],end],.63,.28,6);
              T.grove.crown(panel,...end,4.51,3,4.2,near&&!mobile?1:0,i);
              if(near)ivy(u,y+6,v+3,3,4);
            }
          }break;
        case 11:
          for(const b of h.pillars){
            for(let i=0;i<4;i++)B(i%2?grey:wall,b.u,.44+i*.83,b.v,7-i,.83,7-i);
            B(moss,b.u,b.h,b.v,5.76,.54,5.48);
            for(const d of [-1,1])rod(wood,[b.u+d*2,4,b.v],[b.u+d*4,b.h+4,b.v+2],.32);
          }break;
        case 13:
          for(const [x,z] of [[-14,-26],[15,-46],[2,-58]]){
            pavilion(x,z,8.23,7,9,roof);
            turn(grey,x,z,[[3.31,.15],[3.84,.34],[3.65,.68],[3.12,.59],[3.11,.06]],14);
            drum(blue,x,z,3.11,.08,.19,3.11,14);
          }
          for(const q of h.stations)if(q.kind==='hot'||q.kind==='cold')flume(q);
          break;
        case 14:
          for(const d of [-1,1]){
            space(0,-48,PI/4*d);
            for(const side of [-1,1]){
              B(roof,side*12.46,.52,0,2.56,1.27,2.51,.8);
              B(gold,side*12.46,1.07,0,2.34,.29,2.23,.96);
            }
            arch(0,1,0,12,23,.97,1.42,gold,false,26);
            for(let i=1;i<12;i++)orb(i%2?glow:blue,12*cos(i*PI/12),1+23*sin(i*PI/12),0,.57);
            space();
          }
          for(const d of [-1,1]){
            // At 45 degrees along the vault, and on the upper walk.
            for(const side of [-1,1])rod(gold,[0,27,-48],[d*6,17.26,-48+side*6],.29);
            const [u,v,y]=h.walks[0].pts[d>0?15:9];
            rod(iron,[0,27,-48],[u-d*1.8,y-.2,v],.14);
          }
          for(const [x,z,y] of h.walks[0].pts.slice(-4)){
            rod(gold,[0,27,-48],[x,y-.22,z],.16);
            orb(trim,x,y-.6,z,.51);
          }
          wheel(gold,0,27,-48,3,.6);
          for(let i=0;i<8;i++)rod(copper,[0,27,-48],[3.24*cos(i*PI/4),27+3.24*sin(i*PI/4),-48],.116);
          orb(glow,0,27,-48,1.45);break;
        case 15:
          for(const d of [-1,1])for(let k=0;k<3;k++){
            const r=8+k*3.1,x=17*d,z=-66+k*1.31;
            for(let i=0;i<26;i++){
              const pt=a=>[x+d*r*cos(a),r+1+r*sin(a),z];
              rod(k===1?trim:roof,pt(-1.83+i*.166),pt(-1.83+(i+1)*.166),.21+.18*sin(i*.12));
            }
          }
          for(const d of [-1,1])rod(gold,[d,.12,-25],[d,.12,-66],.129);
          break;
      }
      flush();
    }
    // Weathering collects at the foot of the structures. Keep the wear
    // asymmetric and embed every foundation in the sampled hillside.
    function deposits(){
      if(!near)return;
      const wet=[4,5,13,15].includes(j),ironworks=[2,8,9].includes(j);
      const deck=[0,3,5,7,10,13].includes(j);
      const foot=(x,z)=>T.land(p.x+x,p.z+z)-p.base;
      const ground=deck?wood:ironworks?grey:wall;
      function edge(x,z,r,angle){
        const y=foot(x,z);
        if(y<-.2||y>1||hypot(x-h.mx,z-h.mz)<3.62||h.stations.some(q=>hypot(q.u-x,q.v-z)<1.65))return;
        const s=sin(angle),c=cos(angle);
        space(x,z,angle);
        const count=mobile?3:6;
        for(let i=0;i<count;i++){
          const w=r*(.11+rng()*.26),u=(rng()-.5)*r*1.86,v=rng()*r*.57;
          const k=foot(x+c*u+s*v,z+c*v-s*u);
          if(abs(k-y)>.26)continue;
          const a=w*(.39+.28*rng());
          orb(ironworks?pick([grey,iron,copper]):pick([wall,grey,ground]),u,k,v,w,a,w*.78,5);
          if(rng()<.6)orb(cold?snow:ironworks?wall:moss,u,k+a*.71,v,w*.78,a*.44,w*.57,5);
          if((vine||cold)&&rng()<.56){
            for(let d=-1;d<=1;d++){
              const l=.28+.53*rng();
              const b=u+.41*d;
              panel(d?green:moss,[u-.06,k,v],[b-.146,k+l*.76,v+.16],[b,k+l,v+.27],[b+.14,k+l*.7,v+.23]);
              if(wet&&d===0)rod(bark,[b,k+.52,v+.23],[b,k+1.13,v+.16],.067);
            }
          }
        }
        space();
      }
      for(const b of h.walls){
        for(const d of [-1,1]){
          edge(b.u+(rng()-.5)*b.w,b.v+d*b.d,2.53,d<0?PI:0);
          edge(b.u+d*b.w,b.v,1.61,d*PI*.5);
        }
      }
      for(const b of h.pillars)edge(b.u,b.v+b.w,1.83+rng(),rng()*PI);
      for(const t of h.shafts){
        for(const n of [1,3,5,7]){
          const a=n*PI*.25;
          edge(t.u+(t.r+.3)*sin(a),t.v+(t.r+.3)*cos(a),2.84,a);
        }
      }
      if(j!==12){
        const sectors=32,extent=j===14?13:j===11?6.2:8.6;
        const gap=deck?.08:.042;
        // Incomplete radial setts, broken brick paving or warped decking.
        for(let i=0;i<sectors;i++)for(let n=0;n<4;n++){
          if(rng()<n*.19)continue;
          const a=tau*i/sectors,da=tau/sectors;
          const r=3.45+n*(extent-3.45)/4,w=(extent-3.45)/4;
          const X=h.mx+r*sin(a),Z=h.mz+r*cos(a);
          if(abs(foot(X,Z))>.13)continue;
          const pt=(ang,rad)=>[h.mx+rad*sin(ang),.025+.019*sin(ang*13),h.mz+rad*cos(ang)];
          const k=ironworks?pick([wall,copper,iron,grey]):deck?pick([bark,wood,wall]):pick([grey,wall,trim]);
          panel(k,pt(a,r),pt(a+da-.009,r),pt(a+da-.009,r+w-gap),pt(a,r+w-gap),.59+.27*rng());
        }
        for(let i=0;i<16;i++){
          const a=i*tau/16;
          if(rng()<.59)edge(h.mx+extent*sin(a),h.mz+extent*cos(a),1.6,a);
        }
      }
      // Foot-worn broken paving marks each stair foot, never a line to loot.
      for(const walk of h.walks){
        const b=walk.steps[0];if(b.y)continue;
        for(let i=0;i<7;i++)for(let n=-1;n<=1;n++){
          if(i>2&&rng()<.31)continue;
          const u=b.x-b.c*(i+.5)*1.02+b.s*(1.24*n+rng()*.14),v=b.z-b.s*(i+.5)*1.02-b.c*(1.24*n+rng()*.14);
          const y=foot(u,v);
          if(abs(y)>.04)continue;
          space(u,v,atan2(b.c,b.s)+rng()*.12);
          B(deck?wood:ground,0,-.08,0,1.14,.24,.92,.91,.66+rng()*.29);
          space();
        }
      }
      flush();
    }
    // The restored landmark remains changed when it streams back in.
    function aftermath(){
      const {mx,mz}=h;
      if(!near)return;
      moving(0,0,0,kit=>{
        const {rod,orb,block:B,wheel,drum,panel}=kit;
        const flag=(x,y,z,k)=>{
          rod(bark,[x,y,z],[x,y+5,z],.071);
          for(let i=0;i<6;i++){
            const pt=(a,b)=>[x+a*.59,y+5-.11*a-b*(1.74-.11*a),z+.28*sin(a*1.34)];
            panel(i%3?k:trim,pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1));
          }
        };
        switch(j){
          case 0:
            for(let k=0;k<7;k++){
              const a=k*.32-1;
              B(wall,-14+a,2.16,-43.06,.29,1.55,.22);
              B(glow,-14+a,2.24,-43.19,.23,1.31,.065);
            }
            wheel(gold,-14,2.19,-43.29,.75,.11,10);break;
          case 1:
            for(let k=0;k<11;k++){
              const a=2.4*k,x=20+3*sin(a),z=-57+3*cos(a),y=10+.23*k;
              orb(gold,x,y,z,.28,.22,.43,6);
              orb(ink,x,y,z+.23,.26,.21,.23,5);
              for(const d of [-1,1])orb(glow,x+.26*d,y+.24,z,.24,.13,.25,5);
            }break;
          case 2:flag(-6,6,-39,green);flag(-22,6,-39,green);break;
          case 3:
            for(let i=-8;i<=8;i++){
              const x=i*1.45,y=10+.038*i*i;
              rod(gold,[x,14,-47],[x,y,-47],.038);
              orb(glow,x,y,-47,.48,.69,.47,7);
            }break;
          case 4:
            for(let i=0;i<7;i++){
              const a=i*.897;
              drum(gold,mx+8*cos(a),mz+8*sin(a),.68,11,.82,.38);
              rod(gold,[mx+8*cos(a),11,mz+8*sin(a)],[mx,19,mz],.062);
            }
            for(const b of h.pillars)rod(trim,[b.u,b.h,b.v],[mx,19,mz],.13);
            break;
          case 5:flag(-15,24,-58,blue);flag(-15,19,-29,red);break;
          case 6:
            for(let i=0;i<11;i++)orb(glow,0,16.71+4.52*sin(i*.26),-23-2.57*i,.63,.51,.63,7);
            break;
          case 7:
            for(let k=0;k<3;k++){
              const x=-8+k*10,y=25+4*sin(k*3.81),z=-36+k*5;
              rod(wood,[10,14,-43],[x,y,z],.041);
              panel([red,blue,gold][k],[x-2,y,z],[x,y+3,z],[x+2,y,z],[x,y-2,z]);
              for(const s of [-1,1])rod(trim,[x,y-1,z],[x+s,y-6,z+1],.119);
            }break;
          case 8:
            for(let k=0;k<9;k++)rod(glow,[-25+sin(k),14.12,-47+cos(k)],[-25+1.4*sin(k),15.71+.53*sin(2*k),-47+1.31*cos(k)],.28,.04,6);
            break;
          case 9:
            for(let k=-4;k<=4;k++)rod(gold,[20,.91,-51],[20+.33*k,1.69+.21*(4-abs(k)),-51],.11,.057);
            break;
          case 10:
            for(const d of [-1,1])orb(red,-4+d*.71,2.34,-42,.26,.31,.26);
            break;
          case 11:
            for(const b of h.pillars)wheel(gold,b.u,b.h+1.96,b.v,2.41,.32,18);
            break;
          case 12:
            for(let i=-6;i<=6;i++){
              B(glow,.427*i,2.62,-62.74,.14,2.12,.05);
              orb(glow,4.4*sin(i*.48),10.93+4.4*cos(i*.48),-63.07,.23);
            }break;
          case 13:
            for(const [x,z] of [[-14,-26],[15,-46],[2,-58]])for(let i=-2;i<=2;i++){
              rod(wood,[x+i*2,8.22,z+5],[x+i*2,6.97,z+5],.051);
              orb(glow,x+i*2,6.42,z+5,.51,.69,.51,7);
            }break;
          case 14:
            for(let i=0;i<6;i++){
              const a=i*PI/3,x=8*cos(a),z=mz+8*sin(a);
              rod(gold,[0,26,mz],[x,20,z],.063);orb(i%2?glow:blue,x,20,z,.84);
            }break;
          case 15:
            orb(glow,0,12,-63,6.5,6.5,1.27,22);
            wheel(gold,0,12,-63,7.04,.37,42);break;
        }
      },(o,r,done,t)=>{
        o.visible=done;
        if(j===1||j===7||j===15)o.position.y=.24*sin(t*1.49);
      });
      if(j===11){
        // A visible warning survives turning away from the statue's face.
        moving(0,.19,0,({orb,rod})=>{
          for(const b of h.walls)for(const side of [-1,1]){
            const x=b.u+side*b.w;
            rod(red,[x,0,b.v+1.5],[x,6,b.v+1.5],.129);
            orb(red,x,6,b.v+1.56,.58,.37,.42);
          }
        },(o,r,d,t)=>{
          o.visible=!!r.step&&!d&&r.open;
          o.scale.y=.88+.1*sin(t*8);
        });
      }
    }
    function fittings(){
      const {mx,mz}=h;
      if(j!==12){
        drum(roof,mx,mz,3.42,.01,.076,3.42,24);
        for(let i=0;i<24;i++){
          const pt=(k,r)=>[mx+r*cos(k*tau/24),.098,mz+r*sin(k*tau/24)];
          panel(i%2?gold:trim,pt(i,3),pt(i+.47,1.27),pt(i+1,3),pt(i+.47,3.26));
        }
        drum(gold,mx,mz,1.37,.094,.07,1.37,12);
      }
      if(!near)return;
      const Q=h.stations;
      for(const q of Q){
        const {u:x,v:z,y,station:k,kind}=q;
        const up=kind==='dive'?-.45:y;
        if(!['moon','gate','dip'].includes(kind)){
          turn(gold,x,z,[[1.19,up+.08],[1.36,up+.085]],16);
          moving(x,up,z,({orb})=>orb(glow,0,0,0,.161,.22,.16,6),(o,r,done,t)=>{
            o.visible=!done;o.position.y=up+1.72+.19*sin(2.82*t+k);
          });
        }
        if(kind==='sail'){
          rod(wood,[x,y,z],[x,y+13,z],.22,.14);
          const d=k?-1:1;
          panel(red,[x,y+13,z],[x+3*d,y+12.33,z],[x+d,y+12,z],[x,y+11.71,z]);
          moving(x,y+10,z,({rod,panel})=>{
            rod(bark,[-4,0,0],[4,0,0],.15);
            for(let i=0;i<8;i++)for(let m=0;m<6;m++){
              const a=(n,k)=>[n-4,-k,1.1*sin(k*.51)*sin(n*.39)+.2];
              panel(i%3?trim:roof,a(i,m),a(i+1,m),a(i+1,m+1),a(i,m+1));
            }
          },(o,r,done)=>o.rotation.y=PI*.5*(done?(k?3:1):(k?r.aux:r.bits)));
        }else if(kind==='gate'){
          const prev=Q[k-1];
          const ang=atan2(q.u-prev.u,q.v-prev.v);
          space(x,z,ang);
          for(const d of [-1,1]){
            rod(wood,[d*3.52,0,0],[d*3.52,15,0],.125);
            for(let i=0;i<k;i++)B(i%2?trim:red,d*3.52,11+i,0,1.23,.83,.21);
          }
          space();
          moving(x,0,z,({rod})=>rod(glow,[-3.52,12,0],[3.52,12,0],.14),(o,r,done)=>{
            o.rotation.y=ang;o.visible=done||r.step&&r.bits>=k;
          });
        }else if(kind==='drum'||kind==='eye'||kind==='moon'){
          if(kind==='drum'){
            drum(bark,x,z,1.08,y,.98,1.14);drum(trim,x,z,1.21,y+.96,.16,1.21);
            for(let i=0;i<12;i++)orb(gold,x+1.12*cos(i*.524),y+.77,z+1.12*sin(i*.524),.11);
          }
          if(kind==='eye'){
            B(grey,x,1.19,z-.81,1.04,2.44,.63);
            B(roof,x,.31,z-.81,2.31,.66,1.2,.82);
            wheel(roof,x,2.61,z-.81,1,.39);
            orb(ink,x,2.61,z-.89,1.08,1.03,.29);
          }
          moving(x,y,z,({orb,drum})=>{
            if(kind==='eye'){
              orb(red,0,2.61,-.66,.97,.48,.35);
              orb(ink,0,2.61,-.38,.18,.37,.15,7);
            }
            else drum(glow,0,0,1.21,kind==='drum'?1.14:.13,.15);
          },(o,r,done)=>{
            if(kind==='eye')o.visible=!done&&(!r.step||r.open);
            else o.visible=done||(kind==='moon'?k<=r.bits:r.step&&r.t% .8<.59&&[2,1,2][floor(r.t/.8)]===k);
          });
          if(kind==='moon')turn(trim,x,z,[[1.21,.11],[1.51,.12]],18);
        }else if(kind==='bell'||kind==='dive'){
          for(const d of [-1,1])B(wood,x+d*1.48,up+1.92,z, .24,4.09,.28);
          B(bark,x,up+4,z,3.51,.29,.34);
          turn(gold,x,z,[[1.15,up+1.71],[.82,up+2],[.62,up+3.42],[0,up+3.73]],10);
          orb(iron,x,up+1.42,z,.3,.49,.31);
        }else if(kind==='bloom'||kind==='sprout'||kind==='seed'||kind==='comb'){
          for(let i=0;i<7;i++){
            const dx=x+.82*cos(i*.9),dz=z+.82*sin(i*.9);
            rod(green,[dx,y,dz],[dx,y+.6,dz],.067);
            orb(kind==='bloom'?0xfff8e2:kind==='sprout'?green:gold,dx,y+.62,dz,.32,.35,.28,5);
          }
        }else if(kind==='book'||kind==='page'){
          B(bark,x,y+.44,z,1.81,.86,1.14);
          for(const d of [-1,1])B(trim,x+d*.34,y+.94,z,.66,.15,.91);
          for(let i=0;i<4;i++)B(ink,x+.31,y+1.024,z-.26+.15*i,.49,.026,.046);
        }else if(kind==='horn'){
          curve(bone,[[x+1,.08,z],[x+1,1,z],[x+.74,1.48,z],[x+.21,1.6,z]],.26,.74);
        }else if(kind==='dial'||kind==='mirror'){
          B(iron,x,y+1.7,z-1.21,.24,3.52,.42);
          wheel(gold,x,y+2.21,z-1.11,1.46,.21);
          if(kind==='mirror')orb(blue,x,y+2.21,z-1.12,1.41,1.41,.13);
          else{
            B(gold,x,y+3.69,z-.81,.12,.93,.17);
            for(let i=0;i<2;i++)moving(x,y+2.21,z-.77,({orb})=>orb(i?blue:glow,0,1.26-i*.49,0,.26),
              (o,r,done)=>o.rotation.z=done||r.step>i?0:r.step===i?r.aux:r.clock*-1.93);
          }
        }else if(!['dip','pipes'].includes(kind)){
          B(bark,x,y+.37,z,1.52,.74,1.12);
          if(kind==='switch'||kind==='cog'){
            moving(x,y+.75,z,({rod,orb})=>{rod(iron,[0,0,0],[0,1.34,0],.116);orb(red,0,1.37,0,.29);},
              (o,r,done)=>o.rotation.z=done||(kind==='cog'?r.step:r.bits&(1<<k))?-.7:.7);
          }else if(kind==='hot'||kind==='cold'){
            rod(iron,[x,y+1.1,z-.32],[x,y+1.1,z+.19],.137);
            wheel(kind==='hot'?red:blue,x,y+1.1,z,.61,.18);
            for(let i=0;i<4;i++)rod(gold,[x,y+1.1,z],[x+.67*sin(i*PI/2),y+1.1+.67*cos(i*PI/2),z],.081);
          }else if(kind==='bellows'){
            for(let i=0;i<6;i++)B(i%2?wood:red,x,y+.81+i*.11,z,1.64-i*.11,.11,1.12-i*.04);
          }else if(kind==='kite'){
            rod(bark,[x,y,z],[x,y+3,z],.074);
            panel(red,[x-1,y+2,z],[x,y+3,z],[x+1,y+2,z],[x,y+.67,z]);
          }else orb(glow,x,y+1,z,.39,.56,.39);
        }
      }
      if(j===2)moving(0,0,0,({block:B,orb})=>{
        B(roof,0,.89,0,2,1.24,3);B(trim,0,1.81,-.63,1.83,.83,1.3);
        for(const d of [-1,1])for(const s of [-1,1])orb(iron,d,.42,s,.36,.39,.39);
      },(o,r,done)=>{
        const z=done?-59:-20-(r.step?min(39,r.t*7.8):0);
        o.position.set(-11+5*sin((z+23)*.15),.07,z);o.rotation.y=atan2(.75*cos((z+23)*.15),1);
      });
      if(j===6)moving(0,1,-27,({wheel})=>wheel(glow,0,0,0,1.57,.13),
        (o,r,d)=>{o.visible=!!r.step&&!d;o.position.z=-27-16*min(1,r.t/3);});
      if(j===8){
        B(gold,-25,14,-47,5,.51,1.46);
        moving(-25,0,-47,({block:B,rod})=>{
          B(iron,0,0,0,2.5,2.12,2,.77);
          for(const d of [-1,1])rod(iron,[d,0,0],[0,2.21,0],.074);
        },(o,r,d)=>o.position.y=1+17.8*(d?.73:r.aux));
      }
      if(j===9)moving(-6,.17,-39,({rod})=>rod(0xff9122,[0,0,0],[26,0,-12],.31),
        (o,r,d)=>o.visible=d||!!r.step);
      if(j===10)moving(-4,.07,-43,({rod,orb})=>{rod(bark,[0,0,0],[0,3,0],.17);orb(green,0,3,0,1.64);},(o,r,d)=>o.visible=d);
      if(j===11)for(const b of h.pillars)moving(b.u,b.h*.85,b.v+2.31,({orb})=>{
        for(const d of [-1,1])orb(red,d,0,0,.49,.22,.21);
      },(o,r,d)=>o.visible=!d&&r.open);
      if(j===15)moving(0,.14,0,({orb})=>{
        orb(blue,0,.49,0,.58,.47,.71);
        orb(blue,0,1,.51,.24,.62,.28);orb(glow,0,1.54,.51,.31);orb(gold,0,1.51,.87,.22,.1,.21);
      },(o,r,d)=>{
        const g=game.goose;
        o.visible=!!r.step&&!d&&g.x<p.x&&g.z<p.z-19;
        o.position.x=p.x-g.x;o.position.z=g.z-p.z;o.rotation.y=-g.yaw;
      });
      moving(mx,.1,mz,({orb})=>{
        for(let i=0;i<12;i++)orb(glow,3.01*cos(i*PI/6),0,3.01*sin(i*PI/6),.19,.27,.19,5);
      },(o,r,d,t)=>{o.visible=d;o.position.y=.31+.12*sin(t*2);});
      flush();
    }
    for(const t of h.shafts)shell(t);
    if(j!==12){
      for(const route of h.walks){route.steps.forEach(span);flush();}
      h.walls.forEach(barrier);h.pillars.forEach(column);flush();identity();
    }
    deposits();fittings();aftermath();
    parent.userData.step=()=>{
      const r=book.states[j],done=book.complete.has(j);
      for(const fn of animations)fn(r,done,game.time);
    };
  };
})(globalThis.Trail,THREE);
