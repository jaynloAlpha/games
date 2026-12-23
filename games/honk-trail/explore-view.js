// Reuse one baked silhouette per architectural family. Each visible copy
// gets a separate transform, while the mechanisms stay independent.
(function(T,G){
  'use strict';
  const W=T.wild,{sin,cos,max,min,abs,PI,hypot}=Math,{smooth,dist}=T;
  const wood=0x99512d,oak=0xc77f42,bark=0x583731,gold=0xf4ad38,light=0xffe29b,cream=0xffedc8,
    blue=0x338eaa,teal=0x166562,moss=0x7f9e41,leaf=0x45904a,red=0xc84529,shade=0x453948;
  const dyes=[0x267271,0xba5533,0x327b80,0xa5442b,0xb04a2b,0x285e58,0x486987,0x4a517f,0x497e85];
  const walls=[0xeec88d,0xe5b083,0xd0be97,0xd8ae7b,0xe08c53,0xb3ada0,0xabc6d8,0xabacc5,0xbda784];
  // Three lightweight silhouettes beyond the streamed terrain. The lower
  // edges disappear in the same haze as the valley, including at dusk.
  function skyline(scene){
    const positions=[],index=[],colors=[],n=384;
    for(let k=0;k<3;k++){
      const r=118-27*k;
      for(let i=0;i<=n;i++){
        const a=2*PI*i/n,b=a+k*1.79;
        const ridge=.56*sin(7*b)+.26*sin(13*b)+.15*cos(29*b)+.069*sin(83*b)+.026*sin(144*b);
        const h=4-6.8*k+(10-1.85*k)*ridge;
        const peak=smooth(2,14,h),start=positions.length/3;
        for(const [y,w] of [[-26,0],[-15.5+.36*h,.22],[h-1.2-peak*3,.87],[h,1]]){
          positions.push(r*sin(a),y,-r*cos(a));
          const shade=.31+.165*k+.053*cos(23*b);
          const frost=y===h?peak*.32:0;
          colors.push(1-w*(shade-frost),1-w*(shade*.58-frost),1+w*(.046+frost));
        }
        if(i)for(let j=start;j<start+3;j++)index.push(j-4,j,j+1,j-4,j+1,j-3);
      }
    }
    const geo=new G.BufferGeometry();
    geo.setAttribute('position',new G.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new G.Float32BufferAttribute(colors,3));geo.setIndex(index);
    const mat=new G.MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,depthWrite:false});
    const m=new G.Mesh(geo,mat);m.renderOrder=-10;scene.add(m);
    let last;
    return (t,g)=>{
      m.visible=t>0;
      if(!m.visible)return;
      const q=W.lookouts.find(p=>dist(p,g)<4);
      if(!q){m.visible=false;return;}
      m.position.set(q.x,T.floor(q.x,q.z),q.z);m.rotation.y=q.i*1.71;
      if(last!==q){
        // Fade the skyline before it intersects the terrain at each azimuth.
        const tint=geo.attributes.color,c=cos(m.rotation.y),s=sin(m.rotation.y);
        for(let j=0;j<positions.length;j+=12){
          const x=positions[j],z=positions[j+2];
          const foot=T.floor(q.x+x*c+z*s,q.z+z*c-x*s)-m.position.y;
          for(let v=j;v<j+12;v+=3){
            const w=smooth(1.5,12,positions[v+1]-foot);
            for(let l=0;l<3;l++)tint.array[v+l]=1+(colors[v+l]-1)*w;
          }
        }
        tint.needsUpdate=true;last=q;
      }
      mat.color.copy(scene.fog.color);mat.opacity=smooth(0,1,t)*smooth(6.4,5.24,t);
    };
  }
  T.exploreView=function(scene,game,kit,mobile,part){
    const {ball,node,prop,pole,hoop,box,mesh,cord,ring,stone,taper}=kit;
    const f=game.trip.explore,g=game.goose;
    const models=new Map(),sites=new Map(),tokens=new Map();
    const lowPoly=new G.SphereGeometry(1,8,6);
    const oval=(o,c,x,y,z,w,h=w,d=w)=>mesh(o,lowPoly,c,x,y,z,w,h,d);
    const rock=(o,c,x,y,z,w,h,d)=>mesh(o,stone,c,x,y,z,w,h,d);
    const disk=(o,c,x,y,z,r,d)=>{const m=pole(o,c,x,y,z,r,d);m.rotation.x=PI/2;return m;};
    function rim(o,c,x,y,z,r,w=.066){
      const m=mesh(o,ring,c,x,y,z,r,r,r*w/.064);return m;
    }
    function pennant(o,x,y,z,c,w=1){
      const root=node(o,x,y,z);root.scale.setScalar(w);
      cord(root,[0,0,0],[0,1.54,0],.039,bark);ball(root,gold,0,1.54,0,.073);
      for(let i=0;i<6;i++)box(root,c,.084+i*.155,1.27-.045*sin(i*.74),.05*sin(i*.84),.174,.59-i*.047,.056);
      box(root,light,.36,1.22,.11,.21,.21,.036).rotation.z=PI/4;
    }
    function ivy(o,x,y,z,l){
      for(let k=0;k<l;k++){
        const a=k%2?1:-1,scale=1-.46*k/l;
        oval(o,k%3?moss:leaf,x+a*.13*scale,y-k*.226,z+.04*sin(k),.225*scale,.12*scale,.14).rotation.z=a*.73;
      }
    }
    // Dressed wedges leave a genuinely open arch, including for a low camera.
    function arch(o,x,y,z,r,c){
      for(let i=-6;i<=6;i++){
        const a=i*PI/13,block=node(o,x+sin(a)*r,y+cos(a)*r,z);
        block.rotation.z=-a;
        box(block,i===0?cream:i%3?c:0xe3ccac,0,0,0,r*.249,i?.76:.99,i?1.38:1.61);
      }
    }
    function roof(o,c,y,w,d){
      for(const side of [-1,1]){
        const m=node(o,side*w*.25,y,0);m.rotation.z=-side*.52;
        box(m,bark,0,-.126,0,w*.59,.19,d);
        for(let k=-1;k<=1;k++){
          box(m,c,side*k*w*.186,.03-k*.042,0,w*.204,.219,d+.13);
          box(m,oak,side*k*w*.186,-.044-k*.042,d*.5+.084,w*.209,.13,.121);
        }
      }
      box(o,c,0,y+.154*w,0,.288,.26,d+.34);
    }
    function cottage(o,c,paint,broken){
      box(o,0x796058,0,.08,0,4.52,.83,3.56);
      for(let i=-3;i<=3;i++)box(o,i%2?c:0xb89178,i*.615,.332,1.811,.6,.406,.196);
      if(broken){
        for(let i=-3;i<=3;i++){
          const n=[5,4,2,1,1,2,3][i+3];
          for(let j=0;j<n;j++)box(o,j%2?c:0xc79269,i*.582,.621+j*.416,-.74,.565,.393,1.47);
          if(n>1)oval(o,moss,i*.582,.482+n*.416,-.73,.46,.148,.697);
        }
        box(o,bark,-1.94,1.62,.42,.246,2.9,.231);
        box(o,wood,-.42,2.08,.46,3.67,.192,.224).rotation.z=-.46;
        for(let j=0;j<7;j++)rock(o,j%2?c:0x987668,-1.66+j*.51,.53,.73+.29*sin(j*5),.36,.28,.4);
        return;
      }
      box(o,c,0,1.59,0,4.11,2.35,3.17);
      box(o,wood,0,2.625,0,4.38,.266,3.37);
      for(const x of [-1.96,-.48,1.94])box(o,bark,x,1.58,1.61,.173,2.49,.18);
      box(o,shade,-1.21,1.33,1.608,1.08,1.86,.148);
      for(let i=0;i<4;i++)box(o,i%2?wood:oak,-1.58+.24*i,1.21,1.7,.227,1.54,.107);
      box(o,bark,-1.26,1.5,1.766,1.19,.18,.1).rotation.z=.32;
      box(o,teal,.74,1.65,1.618,1.32,1.23,.16);
      for(let i=-1;i<=1;i++)box(o,oak,.74+.617*i,1.65,1.731,.098,1.29,.12);
      for(const d of [-1,1])box(o,bark,.74,1.65+.582*d,1.76,1.58,.143,.17);
      box(o,c,0,3,0,2.47,.7,3.03);roof(o,paint,3.29,5.24,4.08);
      box(o,0x965948,-1.62,3.83,-.76,.595,2,.678);box(o,c,-1.62,4.73,-.76,.774,.228,.781);
      ivy(o,1.69,2.69,1.899,7);ivy(o,1.39,2.7,1.95,4);
    }
    function spire(o,paint,height,c){
      box(o,0x736060,0,.31,0,3.15,1.44,2.82);
      for(let i=0;i<height;i++){
        const y=i*2.48+1;
        const level=node(o,0,y,0);level.scale.setScalar(1-i*.062);
        box(level,c,0,.93,0,2.64,2.26,2.4);
        for(const d of [-1,1]){
          box(level,bark,1.15*d,1.24,1.203,.154,2.58,.155);
          box(level,teal,.48*d,1.28,1.259,.51,1.22,.129);
          box(level,gold,.48*d,1.31,1.34,.073,1.28,.066);
        }
        box(level,wood,0,2.12,0,3.27,.28,2.94);
        for(let j=0;j<3;j++)box(level,paint,0,2.29+j*.212,0,4.08-j*.76,.234,3.72-j*.71);
        for(const d of [-1,1])box(level,paint,d*2,2.422,0,.74,.234,3.74).rotation.z=d*.29;
      }
      const y=height*2.48+1.22;
      mesh(o,taper,paint,0,y+.35,0,1.28,1.16,1.26);
      pole(o,oak,0,y+1.19,0,.086,1.68);ball(o,gold,0,y+1.43,0,.308);
    }
    function build(o,p){
      const k=p.style,c=walls[k],paint=dyes[k];
      for(const wall of p.walls){
        const {x,z,type}=wall,a=node(o,x,0,z);
        if(type==='pier'){
          const h=k===4?5.37:3.72;
          box(a,0x796460,0,.3,0,1.96,1.34,2.29);
          for(let j=0;j<6;j++)box(a,j%3?c:0xb89068,0,.77+h*(j+.5)/6,0,1.47-.048*j,h/6-.025,1.88-.069*j);
          box(a,paint,0,h+.7,0,1.77,.22,2.01);
          box(a,c,0,h+.913,0,1.98,.214,2.26);
          box(a,paint,0,h*.6+.51,.92,.598,.598,.119).rotation.z=.785;
          disk(a,gold,0,h*.6+.51,1.01,.116,.08);
          if(abs(x)>4)ivy(a,.52,h+.76,1.09,13);
        }else if(type==='tower'){
          spire(a,paint,k===5?3:k===6?4:2,c);
        }else if(type==='arm'){
          for(let i=0;i<7;i++)box(a,i%2?c:paint,0,i*.681+.29,0,1.87-.129*i,.655,2.36-.135*i);
          ball(a,gold,0,4.91,0,.43);
        }else if(type==='pillar'){
          box(a,c,0,.42,0,1.6,1.43,1.89);
          pole(a,red,0,3,0,.445,5);
          for(const y of [1.12,4.25,5])pole(a,gold,0,y,0,.572,.224);
        }else if(type==='pole')pole(a,wood,0,2.62,0,.198,5.68);
        else cottage(a,c,paint,type==='broken');
      }
      if([0,2,4].includes(k)){
        const h=k===4?5.37:3.72;
        for(let j=-1;j<=1;j++)arch(o,j*5,h+.81,0,2.42,c);
        box(o,c,0,h+3.67,0,16.83,.592,1.63);
        box(o,paint,0,h+4.04,0,17.28,.24,1.82);
        for(let j=-7;j<=7;j++){
          box(o,j%3?c:cream,j*1.14,h+4.37,0,1.08,.432,1.53);
          if(j%4===0)ivy(o,j*1.14,h+4.47,.974,6);
        }
        if(k===4)for(let j=0;j<4;j++)box(o,c,0,h+4.86+j*.51,0,8-1.72*j,.474,1.51);
        if(k===0)for(let j=-1;j<=1;j++)pennant(o,5*j,h+4.57,.37,red,1.83);
      }
      if(k===5||k===6){
        box(o,bark,0,4.36,0,7.24,.42,.75);box(o,red,0,5.31,0,7.9,.43,1.07);
        box(o,paint,0,5.67,0,8.54,.42,1.47);
        for(const d of [-1,1]){
          box(o,paint,4.38*d,5.8,0,1.18,.44,1.5).rotation.z=.26*d;
          cord(o,[0,3.46,0],[2.62*d,4.12,0],.059,oak);
          for(let i=1;i<=4;i++)box(o,i%2?cream:gold,d*i*.497,3.193+.13*i,0,.176,.545,.055).rotation.z=.16*d;
        }
        box(o,bark,0,4.88,.68,1.12,1.46,.19);box(o,gold,0,4.88,.79,.63,.63,.105).rotation.z=.785;
      }
      if(k===7){
        for(const side of [-1,1]){
          const arc=rim(o,side>0?gold:paint,0,5.12,0,3.88);arc.rotation.y=.36*side;
          rim(o,paint,0,5.12,0,2.57).rotation.x=.49*side;
        }
        ball(o,0xffcb6c,0,5.12,0,1.13);
        for(let j=0;j<12;j++)ball(o,cream,3.86*sin(j*.524),5.12+3.86*cos(j*.524),0,.207);
      }
      if(k===8){cord(o,[-1.62,4.67,-.62],[1.62,4.67,-.62],.054,bark);pennant(o,1.62,4.26,-.64,red);}
      T.bakeScenery(o);
    }
    function statue(p,n){
      const key=p.style;
      if(!models.has(key)){
        const root=node(null);build(root,p);root.traverse(m=>m.layers.set(2));
        models.set(key,{root,list:[],used:0});
      }
      const pool=models.get(key),i=pool.used++;
      if(!pool.list[i]){const m=pool.root.clone();scene.add(m);pool.list.push(m);}
      const m=pool.list[i];m.visible=true;m.position.set(p.x,p.base-.085,p.z);
      m.scale.set(p.scale,p.scale*n,p.scale);
    }
    // Enamel pin silhouettes are shared by the chest reveal and the scarf.
    const pins=[];
    function pin(parent,j){
      if(!pins[j]){
        const p=node(null),c=W.album.colors[j%8];
        disk(p,gold,0,0,0,.43,.113);disk(p,c,0,0,.062,.365,.062);rim(p,light,0,0,.115,.396);
        const bead=(x,y,w,h,a=0,tint=cream)=>oval(p,tint,x,y,.134,w,h,.046).rotation.z=a;
        const line=(x,y,u,v,w=.037)=>cord(p,[x,y,.159],[u,v,.159],w,light);
        if([0,1,2,6,7,8,12].includes(j)){
          const n=({0:4,1:5,2:7,6:6,7:5,8:4,12:8})[j];
          for(let i=0;i<n;i++){
            const a=i*2*PI/n;
            bead(.175*sin(a),.175*cos(a),j===6?.033:.078,.126,-a+(j===8?.62:0));
          }
          if(j===12)rim(p,cream,0,0,.14,.269);
          bead(0,0,.091,j===0?.202:.091,0,gold);
        }else if(j===3||j===5){
          for(const d of [-1,1]){bead(.131*d,.049,.131,.143);bead(.133*d,.063,.056,.057,0,shade);}
          bead(0,-.09,.133,.124,0,gold);
          if(j===5)for(const d of [-1,1])bead(d*.16,.17,.061,.119,-d*.66);
        }else if(j===4||j===9){
          for(const d of [-1,0,1])bead(.105*d,-.021,.112,.198,j===4?-d*.48:0);
          if(j===9)line(0,.118,.039,.245);
        }else if(j===10||j===11){
          for(let i=-1;i<=1;i++)bead(i*.12,.074,.072,.142,-i*.52);
          bead(0,-.107,.143,.096);
          if(j===10)bead(.176,.155,.107,.087,0,light);
        }else if(j===13||j===15){
          rim(p,cream,0,.148,.16,.09,.264);
          line(0,.058,0,-.233);line(0,-.18,.129,-.18);
          if(j===15){line(-.17,-.129,0,-.233);line(0,-.233,.17,-.129);line(-.141,0,.141,0);}
        }else{
          bead(0,.036,.171,.211);bead(0,-.122,.242,.066);bead(0,-.203,.048,.05,0,gold);
        }
        T.bakeScenery(p);pins[j]=p;
      }
      const item=pins[j].clone();parent.add(item);return item;
    }
    const clasp=node(part('Neck'),-.132,.193,.236);
    clasp.rotation.y=-.41;clasp.rotation.x=-.33;clasp.scale.setScalar(.238);
    let worn=-1;
    function chest(o,a){
      const q=a.box,c=dyes[a.j%8];
      const base=node(o,q.x,T.floor(q.x,q.z)+.021,q.z);
      const trunk=node(base),lid=node(base,0,.566,-.419);
      for(let j=0;j<3;j++)box(trunk,j===1?oak:wood,0,.131+j*.174,0,1.39,.17,.85);
      for(const d of [-1,1]){
        box(trunk,bark,.63*d,.275,0,.16,.564,.95);
        box(trunk,gold,.506*d,.285,0,.099,.58,.936);
        for(const y of [.117,.461])disk(trunk,light,.506*d,y,.471,.037,.033);
      }
      box(trunk,c,0,.569,0,1.37,.055,.911);
      box(trunk,shade,0,.605,0,1.205,.044,.743);
      for(let i=0;i<13;i++)oval(trunk,i%3?gold:light,.48*sin(i*8),.657+.027*sin(i*5),.217*cos(i*7),.144,.071,.14);
      // Curved slats rotate about a real rear hinge.
      for(let i=-4;i<=4;i++){
        const a=i*.349,z=.419+.443*sin(a),y=.057+.348*cos(a);
        box(lid,i%2?c:teal,0,y,z,1.42,.123,.18).rotation.x=a;
        for(const d of [-1,1])box(lid,gold,.508*d,y+.024,z,.125,.167,.18).rotation.x=a;
      }
      box(lid,gold,0,.031,.931,.249,.34,.086);
      disk(lid,bark,0,.025,.991,.057,.061);
      const lock=node(base,0,.447,.524);
      rim(lock,light,0,.102,0,.115,.23);box(lock,gold,0,-.054,0,.325,.242,.114);
      box(lock,bark,0,-.045,.067,.044,.122,.028);
      T.bakeScenery(trunk);T.bakeScenery(lid);T.bakeScenery(lock);
      const reward=pin(base,a.j);
      const twinkles=[];
      for(let j=0;j<5;j++)twinkles.push(oval(base,light,0,0,0,.054,.09,.049));
      return t=>{
        const opened=f.badges.has(a.j),ready=f.unlocked(a);
        const time=f.opening?.a===a?f.opening.t:opened?2:0;
        const {pull,lid:angle,glint}=T.unlatch(time);
        base.visible=a.j>=12||ready;
        if(!base.visible)return;
        lid.rotation.x=-angle;
        lid.position.y=.566+.055*pull;
        lock.visible=!ready;
        reward.visible=glint>.001;
        reward.scale.setScalar(glint*1.58);reward.position.y=.84+glint*(1.38+.111*sin(time*8));
        reward.rotation.set(-.42,T.bearing+.61*sin(time*5),0);
        twinkles.forEach((m,i)=>{
          const u=(t*.7+i*.2)%1;m.visible=ready&&!opened||glint>0;
          m.position.set(.69*sin(i*2.4),.8+u*1.09,.44*cos(i*2.4));m.scale.setScalar(.074*sin(u*PI));
        });
      };
    }
    function buildSite(a){
      const root=node(scene),p=a.p,y=T.floor(p.x,p.z),j=a.j,draw=[chest(root,a)];
      const o=node(root,p.x,j===15?p.base:y,p.z),fixed=node(o);
      function tuft(x,z,r=1){
        const m=node(fixed,x,0,z);m.scale.setScalar(r);
        for(let i=0;i<9;i++){
          const b=node(m);b.rotation.y=i*2.4;
          oval(b,i%2?leaf:moss,.21,.17,0,.323,.065,.107).rotation.z=.5+.36*sin(i*9);
        }
      }
      function trail(x,z,count,angle){
        for(let i=0;i<count;i++){
          const dx=x+sin(angle)*i*.68,dz=z+cos(angle)*i*.68;
          box(fixed,i%2?0xab9780:0xc5af8e,dx,.002,dz,.93+.1*sin(i),.089,.528).rotation.y=angle+.097*sin(i*3);
        }
      }
      const q=a.box;
      if(j>=12){
        const rail=node(fixed,q.x-p.x,0,q.z-p.z);
        for(let k=-2;k<=2;k++)box(rail,k%2?wood:oak,.386*k,.014,0,.365,.061,1.38);
        for(const d of [-1,1]){
          tuft(q.x-p.x+d*1.068,q.z-p.z-.411,.91);
          rock(rail,0x968775,d*.91,.13,-.486,.273,.25,.327);
        }
      }
      if(j===12){
        // The water comes down the western pier and turns into the channel.
        for(let i=0;i<6;i++){
          box(fixed,i%2?0xae9072:0xd6bb8a,-4.49,.49+i*.842,-3.63,1.52,.83,1.43);
          if(i%2===1)ivy(fixed,-5.04,1.013+i*.842,-2.91,4);
        }
        box(fixed,0xc9ae83,-4.49,5.39,-4.62,2.04,.327,3.02);
        box(fixed,shade,-4.49,4.51,-2.871,.884,.833,.279);
        for(const d of [-1,1]){
          box(fixed,wood,-4.49+d*.39,.324,-1.968,.156,.488,2.36);
          box(fixed,wood,4.42,.717,-.63+d*.77,.227,1.604,.234);
        }
        box(fixed,blue,-4.49,.401,-1.91,.703,.092,2.46);
        box(fixed,0x5bbace,-4.49,2.36,-2.56,.661,4.14,.238);
        for(let i=0;i<8;i++)oval(fixed,0xd2efdf,-4.46+.374*sin(i*3.8),.44,-2.58+.18*cos(i),.174,.133,.17);
        const drops=Array.from({length:12},(_,i)=>oval(o,0xb8f2ff,-4.5+.271*sin(i*3.7),0,-2.438,.037,.209,.034));
        draw.push(t=>drops.forEach((m,i)=>m.position.y=4.36-((i*.367+3.5*t)%3.94)));
        for(let i=0;i<7;i++)tuft(3.24+i*.432,-2.68+.562*sin(i*.821),1.4);
        trail(1.57,1.33,5,.81);
        // A narrow raised flume with jointed bronze taps and an undershot wheel.
        for(let i=0;i<17;i++)box(fixed,i%3?walls[2]:0x948473,-4.16+i*.52,.144,-.84,.511,.429,1.43);
        for(const d of [-1,1])box(fixed,wood,0,.395,-.84+d*.63,9.12,.197,.13);
        box(fixed,teal,0,.387,-.84,8.82,.046,.61);
        const wheel=node(o,4.44,1.41,-.68);
        rim(wheel,oak,0,0,0,1.174);disk(wheel,gold,0,0,.38,.26,1.08);
        for(let i=0;i<10;i++){
          const r=node(wheel);r.rotation.z=i*PI/5;
          box(r,wood,0,.637,0,.112,1.26,.18);box(r,oak,0,1.144,0,.32,.171,.997);
        }
        T.bakeScenery(wheel);
        const gates=a.steps.slice(1).map(q=>{
          const m=node(o,q.x-p.x,.472,-.84);
          pole(m,bark,0,.036,0,.715,.17);pole(m,gold,0,.144,0,.665,.094);
          pole(m,teal,0,.21,0,.589,.077);
          box(m,0x81e3ec,0,.26,0,.283,.061,1.22);
          for(const d of [-1,1])box(m,cream,d*.114,.31,.302,.108,.055,.43).rotation.y=-d*.74;
          T.bakeScenery(m);return m;
        });
        const flow=[0,1,2,3].map((_,i)=>box(o,0x4dd7ee,[-3.91,-1.34,1.34,3.65][i],.446,-.84,i===0||i===3?1.24:1.33,.071,.31));
        draw.push((t,dt)=>{
          flow[0].visible=true;
          gates.forEach((m,k)=>{
            const diff=a.flow[k]*PI/2-m.rotation.y;
            m.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*15));
            flow[k+1].visible=flow[k].visible&&a.flow[k]===1;
          });
          if(f.unlocked(a))wheel.rotation.z-=dt*1.58;
        });
      }else if(j===13){
        // A footpath from the shuttered front door to the wash line.
        trail(-6.15,-3.94,7,.128);trail(-4.65,.97,6,1.41);
        for(let i=0;i<9;i++)tuft(-1.83+i*.519,-3.97+.56*cos(3.6*i),1.4);
        for(const [x,z,r] of [[-5.47,-2.84,.74],[2.27,-2.26,.96],[-4.96,-1.56,.69]]){
          prop(fixed,'Crate',x,.061,z,r).rotation.y=sin(x);
          tuft(x-.476,z+.285,1.25);
        }
        prop(fixed,'Tub',-3.94,-.032,-1.79,.88);
        prop(fixed,'Basket',.39,0,-.91,1.019);prop(fixed,'Fleece',.39,.46,-.91,1.07);
        for(let i=0;i<37;i++){
          const x=2.67*cos(i*3.42)-2.41,z=2.44*sin(i*.926);
          oval(fixed,i%3?0xd46e28:gold,x,.047,z,.16,.032,.071).rotation.y=i*1.67;
        }
        for(const x of [-4.46,-.46])pole(fixed,wood,x,1.41,-.57,.099,3.08);
        for(const x of [-4.46,-.46])cord(fixed,[x,2.74,-.57],[-2.55,2.41,-.57],.043,oak);
        const key=node(o,-2.61,2.08,-.57);
        rim(key,gold,0,.114,0,.198,.166);box(key,light,0,-.223,0,.103,.46,.115);
        box(key,gold,.104,-.404,0,.263,.101,.118);
        const strips=[-3.84,-3.18,-1.68,-.94].map((x,i)=>{
          const r=node(o,x,2.47+.06*abs(x+2.52),-.57);
          box(r,[teal,cream,red,cream][i],0,-.49,0,.547,.965,.057);
          box(r,gold,0,-.888,.041,.554,.064,.057);return r;
        });
        draw.push((t,dt)=>{
          const gust=game.life.flap;
          strips.forEach((m,i)=>m.rotation.x=.18*sin(2.4*t+i)+.97*gust);
          key.visible=a.key<2;key.rotation.z=.23*sin(2*t);
          key.position.y=max(.464,key.position.y-(a.key?dt*3.96:0));
        });
      }else if(j===14){
        for(let i=0;i<9;i++){
          const z=3.14-i*.903;
          for(const d of [-1,1])box(fixed,i%3?0x859197:0x94a7ac,.509*d,.01,z,.968,.107,.86);
        }
        for(const d of [-1,1]){
          for(let i=0;i<3;i++){
            const x=d*(2.93+.242*i),z=-3.87+i*2.19;
            box(fixed,0x7e8488,x,.128,z,.71,.319,.71);
            pole(fixed,0x767b7c,x,.693,z,.149,.885);
            box(fixed,0xffbc5a,x,1.367,z,.494,.538,.496);
            box(fixed,teal,x,1.691,z,.887,.127,.85);
            oval(fixed,0xe4f7ff,x,1.798,z,.428,.151,.443);
            rock(fixed,0x9db0c0,x+.28*d,.049,z+.34,.48,.337,.39);
          }
          for(let k=0;k<9;k++)oval(fixed,0xe6f5ff,d*(5.45+.39*k),.101,-4.2+.15*sin(k),.536,.181,.44);
        }
        trail(-3.32,-1.06,5,1.56);
        for(const d of [-1,1]){
          pole(fixed,red,1.57*d,1.91,-2.16,.145,4.01);
          box(fixed,walls[5],d*1.57,.28,-2.16,.731,.68,.7);
          box(fixed,gold,d*1.57,1.57,-2.16,.377,.116,.378);
        }
        box(fixed,wood,0,3.87,-2.16,4.28,.283,.389);
        box(fixed,red,0,3.92,-1.932,.186,.429,.08);
        const bell=node(o,0,3.73,-2.16);
        pole(bell,bark,0,-.59,0,.064,1.18);
        mesh(bell,taper,teal,0,-1.54,0,.738,1.13,.738);ball(bell,teal,0,-1.019,0,.45,.286,.45);
        for(const h of [1.99,2.13])pole(bell,gold,0,-h,0,.819,.091);
        ball(bell,gold,0,-2.19,0,.179);
        box(bell,light,0,-1.559,.655,.346,.346,.085).rotation.z=.785;
        T.bakeScenery(bell);draw.push(()=>bell.rotation.z=a.swing);
      }else if(j===15){
        // A grounded stern and wet bow, tied to pilings below the broken ferry.
        for(let i=0;i<10;i++){
          const z=-3.81+.553*i;
          box(fixed,i%3?oak:wood,4.41,.086,z,1.811,.154,.531).rotation.y=.015*sin(i*2.31);
          if(i%3===0)for(const d of [-1,1])pole(fixed,bark,4.41+d*.886,-.15,z,.103,1.27);
        }
        for(let i=0;i<8;i++){
          const x=-3.18+i*.797;
          rock(fixed,0x8e8580,x,-.097,-4.13+.332*sin(i),.642,.621,.636);
          tuft(x,-4.41,1.41);
        }
        cord(fixed,[1.83,-.33,-3.16],[3.512,.408,-3.76],.045,oak);
        const hull=node(o,0,-.719,-3.01);
        hull.rotation.z=.094;hull.rotation.y=-.14;
        for(let i=-4;i<=4;i++){
          box(hull,i%2?oak:wood,i*.569,0,0,.536,.162,1.371-.051*i*i);
          for(const d of [-1,1])box(hull,wood,i*.569,.238,d*(.664-.028*i*i),.584,.493,.091);
        }
        pole(hull,bark,.76,1.4,0,.101,3.41);pennant(hull,.76,2.88,0,red);
        T.bakeScenery(hull);
        for(let i=0;i<2;i++){
          const x=i?1.92:-1.92,b=node(o,x,0,-1.43);
          oval(b,red,0,0,0,.26,.39,.26);pole(b,cream,0,0,0,.272,.121);
          const line=pole(b,bark,0,-.627,0,.028,1.08);
          draw.push(t=>{line.visible=a.ropes[i];b.position.y=-.21-p.base+(a.ropes[i]?0:.236)+.062*sin(3*t+i);});
        }
        for(const d of [-1,1])for(let i=0;i<4;i++)prop(fixed,'Rush',d*(3.97+.24*sin(i*3)),0,-3.61+i*1.16,1.38);
      }
      T.bakeScenery(fixed);root.traverse(m=>m.layers.set(2));
      return {root,update(t,dt){for(const fn of draw)fn(t,dt);}};
    }
    function habitat(q){
      const o=node(null),c=W.album.colors[q.i];
      const bed=node(o),mark=node(o);
      if(q.wet){
        for(let j=0;j<5;j++)oval(bed,leaf,.46*cos(j*1.33),.037,.45*sin(j*1.33),.29,.04,.21);
        for(let j=0;j<6;j++)oval(mark,cream,.18*cos(j*1.05),.113,.18*sin(j*1.05),.113,.107,.113);
        ball(mark,c,0,.18,0,.155);
      }else{
        if(q.k<4)for(let j=0;j<7;j++){
          const m=node(bed);m.rotation.y=j*2.4;
          oval(m,j%2?leaf:moss,.41,.13,0,.287,.082,.13).rotation.z=.44;
        }
        switch(q.k){
          case 0:
            for(let i=0;i<3;i++){
              const r=node(bed,i*.286-.27,0,i%2?-.13:.11),h=i===1?.59:.275;
              pole(r,cream,0,h*.5,0,.106,h);oval(r,i===1?c:oak,0,h,0,.248,.166,.247);
              for(let d=-1;d<=1;d++)oval(r,light,d*.119,h+.089,.154,.043);
            }break;
          case 1:
            pole(bed,bark,0,.586,0,.463,1.283);pole(bed,oak,0,1.23,0,.44,.062);
            disk(bed,shade,0,.788,.439,.24,.09);rim(bed,oak,0,.788,.494,.249);
            // The resident on the cut surface is part of the local flock.
            for(const d of [-1,1])oval(mark,light,.064*d,.771,.53,.063,.088,.061);break;
          case 2:
            for(let i=0;i<4;i++){
              const r=node(bed,.221*sin(i*2),0,.225*cos(i*2)),h=.53+.21*i;
              pole(r,moss,0,h*.5,0,.031,h);oval(mark,cream,r.position.x,h,r.position.z,.199,.214,.19);
              oval(mark,c,r.position.x,h,r.position.z+.143,.125,.13,.094);
            }break;
          case 3:
            for(let j=0;j<7;j++)oval(bed,0xf4ac86,.24*sin(j*.9),.316,.24*cos(j*.9),.166,.151,.185);
            oval(mark,gold,0,.379,0,.189,.095,.186);break;
          case 4:
            rock(bed,0x76696a,0,.099,0,.773,.524,.625);
            for(const i of [-1,0,1]){
              const s=node(bed,i*.201,.234,.206);s.rotation.z=-i*.48;
              mesh(s,new G.IcosahedronGeometry(1),c,0,.126,0,.147,i?.219:.374,.143);
            }break;
          case 5:
            // The remains of a glazed vessel, tucked into the collapsed footing.
            for(let j=0;j<4;j++){
              const u=j*.381-.59;
              rock(bed,j%2?0x817769:0xa59b80,u,.019,-.223+.056*cos(j),.374,.236,.274);
              oval(bed,moss,u,.163,-.217,.312,.082,.237);
            }
            for(let j=0;j<3;j++){
              const sherd=node(mark,.24*j-.22,.071,.087+.074*cos(j));
              sherd.rotation.set(.19*j,j*.69,.27-j*.31);
              box(sherd,oak,0,0,0,.257,.088,.233);
              box(sherd,j?c:cream,0,.046,0,.247,.021,.213);
              box(sherd,cream,0,.061,-.053,.247,.016,.026);
            }
        }
      }
      T.bakeScenery(bed);T.bakeScenery(mark);
      o.traverse(m=>m.layers.set(2));return o;
    }
    const shine=new G.Mesh(lowPoly);
    const sparkle=new G.MeshBasicMaterial({color:0xfff5b6});
    shine.material=sparkle;
    function specimen(q,p,t,d){
      const id=q.wet?48+q.i:q.token;
      if(!tokens.has(id))tokens.set(id,{template:habitat(q),used:0,list:[]});
      const group=tokens.get(id),index=group.used++;
      if(!group.list[index]){
        const o=group.template.clone();scene.add(o);
        const bit=shine.clone();o.add(bit);group.list.push(o);
      }
      const o=group.list[index],mark=o.children[1],bit=o.children[2],newOne=!f.samples.has(q.token);
      const phase=t*3.2+q.x*.4+q.z;
      o.visible=true;o.position.set(q.x,T.floor(q.x,q.z)-.012,q.z);
      o.scale.setScalar((.92+.12*sin(q.z))*(1-smooth(21,29,d)));
      o.rotation.y=.39*sin(q.x*.67);
      mark.visible=newOne||q.k===2||q.k===3;
      bit.visible=newOne&&d<5.5;
      bit.position.set(.15*cos(phase),q.wet?.46:([.69,1.47,1.39,.72,.92,.41][q.k]+.084*sin(phase)),.19);
      bit.scale.setScalar(.061*max(0,sin(phase))**5);
      if(q.wet)mark.position.y=.046*sin(phase);
    }
    const horizon=skyline(scene),markers=new Map();
    let last=0,prevX,prevZ,around=[];
    return (p,t)=>{
      let veil=0;
      const dt=Math.min(.1,max(0,t-last));last=t;
      horizon(f.panorama,g);
      if(worn!==f.display){
        worn=f.display;clasp.clear();
        if(worn>=0)pin(clasp,worn).traverse(m=>m.layers.enable(1));
      }
      for(const q of W.lookouts){
        const d=dist(p,q);
        if(d>61){
          const old=markers.get(q);if(old?.parent)scene.remove(old);
          continue;
        }
        if(!markers.has(q)){
          const x=q.x+.82,z=q.z-.84,post=node(scene,x,T.floor(x,z),z);
          for(let i=0;i<4;i++)rock(post,i%2?0x9d8a76:0x7e746c,0,.174*i,0,.69-.078*i,.217,.54-.058*i);
          pennant(post,0,.492,0,dyes[q.i],1.78);
          T.bakeScenery(post);post.traverse(m=>m.layers.set(2));markers.set(q,post);
        }
        if(!markers.get(q).parent)scene.add(markers.get(q));
        markers.get(q).scale.setScalar(1-smooth(49,61,d));
      }
      for(const pool of models.values())pool.used=0;
      if(prevX===undefined||hypot(prevX-p.x,prevZ-p.z)>10){
        prevX=p.x;prevZ=p.z;
        const seen=new Set();
        for(let x=W.ix(p.x-114);x<=W.ix(p.x+114);x++){
          for(let z=W.iz(p.z-114);z<=W.iz(p.z+114);z++){
            const list=W.plots.get(W.code(x,z));
            if(list)for(const a of list)if(dist(p,a)<114)seen.add(a);
          }
        }
        around=[...seen];
      }
      const range=(mobile?68:96)*Math.sqrt(game.quality.density);
      for(const a of around){
        const d=dist(p,a);
        if(d>=range)continue;
        statue(a,1-smooth(range-16,range,d));
        if(d<17)veil=1;
      }
      for(const pool of models.values())for(let i=pool.used;i<pool.list.length;i++)pool.list[i].visible=false;
      for(const [a,s] of sites)if(s.root.parent&&(!f.near.includes(a)||a.j<12&&!f.unlocked(a)))scene.remove(s.root);
      for(const a of f.near){
        if(a.j<12&&!f.unlocked(a))continue;
        if(!sites.has(a))sites.set(a,buildSite(a));
        const s=sites.get(a);
        if(!s.root.parent)scene.add(s.root);
        s.root.visible=true;s.update(t,dt);
        if(dist(g,a.p)<9)veil=1;
      }
      for(const pool of tokens.values())pool.used=0;
      for(const q of f.finds){
        const d=dist(p,q);
        if(d<29)specimen(q,p,t,d);
      }
      for(const pool of tokens.values())for(let i=pool.used;i<pool.list.length;i++)pool.list[i].visible=false;
      return veil;
    };
  };
})(globalThis.Trail,THREE);
