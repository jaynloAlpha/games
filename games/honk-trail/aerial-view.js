// Local batches for the eight clearings. Moving pieces never share a baked
// transform with the ground, a perch or the vehicle's unsprung wheels.
(function(T,G){
  'use strict';
  const {sin,cos,abs,max,min,PI}=Math,{smooth,dist,wild:W}=T;
  const {regions,services,point,winds}=W.skyRoutes;
  const oak=0x955637,bark=0x58372e,cedar=0xc77b46,brass=0xffbe49,ivory=0xffefd2,white=0xf5ffff,
    soot=0x29363b,teal=0x1f6867,red=0xc83626,moss=0x8ba944,leaf=0x488449,water=0x86deeb,slate=0x766e69;
  T.aerialView=function(scene,kit,game,mobile){
    const {node,mesh,box,pole,cord,stone,hoop,ring,groundAt}=kit;
    const a=game.aerial,e=game.trip,b=a.lore,bake=T.bakeOutside;
    a.surface=groundAt;
    const seed=new G.SphereGeometry(1,9,6),cube=new G.BoxGeometry(),disc=new G.CylinderGeometry(1,1,1,10);
    const dot=(o,c,x,y,z,r,h=r,d=r)=>mesh(o,seed,c,x,y,z,r,h,d);
    const beam=(o,c,x,y,z,w,h,d)=>mesh(o,cube,c,x,y,z,w,h,d);
    const layer=o=>o.traverse(q=>q.layers.set(2));
    function tuft(o,x,y,z,size,c=leaf){
      for(let j=0;j<5;j++){
        const t=j*2.4,r=size*(.29+.092*cos(j));
        const m=dot(o,j%2?c:moss,x+sin(t)*r,y+size*.19,z+cos(t)*r,size*.17,size*.092,size*.42);
        m.rotation.order='YXZ';m.rotation.set(-.69+.23*sin(t),t,0);
      }
    }
    function daisy(o,x,y,z,r,c){
      for(let k=0;k<6;k++){
        const u=k*PI/3;
        dot(o,c,x+r*sin(u),y+.024,z+r*cos(u),r*.58,r*.32,r*.88).rotation.y=u;
      }
      dot(o,brass,x,y+.06,z,r*.68,r*.49,r*.68);
    }
    function wheel(root,x,y,z,r,tram){
      const w=node(root,x,y,z);
      const rim=mesh(w,ring,tram?soot:bark,0,0,0,r,r,r);rim.rotation.y=PI/2;
      for(let k=0;k<5;k++)beam(w,tram?slate:cedar,0,0,0,.1,.062,r*2).rotation.x=PI*k/5;
      pole(w,brass,0,0,0,r*.3,.19).rotation.z=PI/2;
      bake(w);return w;
    }
    function coach(c){
      const root=node(scene),o=node(root),axles=[],j=c.line.j,tram=j===1,ink=[teal,soot,red][j],wheels=[];
      const r=tram?.28:.39,y=r+.12;
      root.name='ValleyCar'+j;o.name='CoachBody';
      for(let k=0;k<2;k++)axles.push(pole(root,soot,0,r,0,.065,1));
      box(o,bark,0,y,0,1.46,.19,2.86);
      for(const s of [-1,1]){
        for(const k of [-1,1]){
          wheels.push(wheel(root,.795*s,r,k*.95,r,tram));
          box(o,brass,s*.62,y+.28,k*1.4,.13,.17,.086);
        }
        beam(o,bark,.51*s,r+.028,0,.145,.121,2.43);
        for(let i=0;i<3;i++)box(o,i===1?cedar:oak,.699*s,y+.18+i*.17,0,.09,.166,2.7);
        for(const u of [-1.22,0,1.22])beam(o,ink,.74*s,y+.35,u,.066,.67,.1);
        box(o,ink,0,y+.36,s*1.298,1.41,.55,.12);
      }
      if(tram){
        for(let j=-2;j<=2;j++)for(const k of [-1,1]){
          mesh(o,stone,j%2?slate:0x9d6341,.29*k,1.021,j*.46,.33,.22+.08*sin(j),.31);
        }
        box(o,oak,0,1.28,0,1.24,.12,1.49);
        for(const s of [-1,1])box(o,brass,s*.54,1.339,0,.074,.015,1.44);
      }else if(j===2){
        // Produce runs use an open rack of crates and a small plank seat.
        for(const s of [-1,1]){
          for(const z of [-1.16,1.16]){
            box(o,bark,s*.63,1.5,z,.094,1.11,.094);
            box(o,red,s*.6,1.93,z,.26,.16,.12);
          }
          for(const z of [-.79,.01,.81]){
            box(o,cedar,.311*s,1.24,z,.613,.45,.72);
            for(const y of [1.14,1.36])box(o,oak,.624*s,y,z,.046,.088,.72);
            for(const k of [-1,1])for(const l of [-1,1]){
              const x=s*.313+.133*k,v=z+.164*l;
              dot(o,z<0?0xf3a731:z<.1?0xbc4324:0x82a532,x,1.51,v,.151);
              dot(o,leaf,x+.04,1.663,v,.095,.033,.044).rotation.z=.54;
            }
          }
          beam(o,red,s*.64,1.84,0,.083,.08,2.41);
        }
        for(const k of [-1,0,1])box(o,oak,0,2.058,k*.34,1.49,.124,.337);
        for(const s of [-1,1])box(o,bark,0,1.78,.33*s,1.34,.46,.113);
      }else{
        for(const s of [-1,1]){
          for(const v of [-1.07,1.07])beam(o,bark,.62*s,1.51,v,.108,1.05,.11);
          for(let k=0;k<9;k++){
            const x=(k-4)*.171;
            if(s===1)box(o,k%2===1?ivory:ink,x,1.99-.13*x*x,0,.174,.194,2.51);
            dot(o,k%2===1?ivory:ink,x,1.873-.13*x*x,s*1.226,.09,.122,.039);
          }
          box(o,ink,0,1.453,s*1.13,1.21,.81,.08);
          box(o,0x3f5c63,0,1.51,s*1.181,.93,.47,.047);
          for(const k of [-1,1])beam(o,brass,k*.175,1.51,s*1.21,.04,.5,.028);
        }
        box(o,cedar,0,2.078,0,.99,.082,1.49);
        for(const s of [-1,1]){
          box(o,ink,.649*s,1.44,0,.064,.86,2.1);
          box(o,ivory,.688*s,1.43,0,.043,.48,.79);
          for(const k of [-1,1])beam(o,red,.715*s,1.48,k*.16,.031,.035,.49).rotation.x=k*.53;
        }
      }
      bake(o);layer(root);
      return {root,pose(){
        root.position.set(c.x,c.y,c.z);root.rotation.y=c.yaw;
        o.rotation.set(c.pitch,0,c.roll,'YXZ');
        for(const [i,w] of wheels.entries()){
          const q=c.wheels[i];
          w.rotation.x=c.m/(r*1.064);
          w.position.set(q.x,q.h-c.y+r*1.064,q.z);
        }
        for(let i=0;i<2;i++)kit.tie(axles[i],wheels[i].position,wheels[i+2].position);
      }};
    }
    // A wheel and semaphore mark each terminus; the signal pivots
    // as the vehicle nears, so the stop is readable without a countdown.
    function station(line,q){
      const root=node(scene,q.x,groundAt(q.x,q.z),q.z),o=node(root),arm=node(root,0,2.2);
      root.rotation.y=q.yaw;
      const c=[teal,slate,red][line.j];
      pole(o,bark,0,1,0,.093,2.67);pole(o,brass,0,2.43,0,.142,.13);
      pole(o,slate,0,.14,0,.22,.61);
      box(o,c,0,1.58,0,.81,.81,.148);
      mesh(o,ring,ivory,0,1.57,.086,.296,.296,.47);
      for(let k=0;k<4;k++)beam(o,ivory,0,1.57,.086,.042,.554,.038).rotation.z=k*PI/4;
      dot(o,brass,0,1.57,.143,.078);
      box(arm,bark,.36,0,0,1.12,.083,.118);
      box(arm,c,.73,0,0,.46,.21,.125);
      box(arm,ivory,.734,0,0,.083,.23,.128);
      tuft(o,-.24,.013,.27,.62);tuft(o,-.32,0,-.22,.46);
      if(line.j===1){
        const end=q.d===line.from?-2.46:2.46;
        for(const sign of [-1,1])box(o,oak,2.05+sign*.8,.085,end,.22,.99,.21);
        box(o,soot,2.05,.56,end,1.95,.16,.24);
      }
      bake(o);bake(arm);layer(root);return {root,arm};
    }
    const stops=services.flatMap(line=>line.stations.map(q=>({line,q})));
    const tracks=[];
    // Each track panel uses the road's curved centreline and rendered slope.
    const line=services[1];
    for(let d=line.from-3;d<line.to+3;d+=16)tracks.push({d,...point(line,d+8)});
    function rails(q){
      const root=node(scene,q.x,0,q.z);
      for(let k=0;k<20&&q.d+k*.8<line.to+3;k++){
        // Keep the sleeper under both rails on a cambered section.
        const d=q.d+k*.8;
        const joint=(t,s)=>{
          const v=W.skyRoutes.rail(line,t,s,groundAt);
          return [v.x-q.x,v.h,v.z-q.z];
        };
        const l=joint(d,-1),r=joint(d,1),dy=r[1]-l[1];
        const tie=beam(root,bark,(l[0]+r[0])*.5,(l[1]+r[1])*.5-.102,(l[2]+r[2])*.5,
          Math.hypot(1.58,dy)+.56,.113,.16);
        tie.rotation.set(0,Math.atan2(l[2]-r[2],r[0]-l[0]),Math.atan2(dy,1.58),'YXZ');
        cord(root,l,joint(d+.8,-1),.055,soot);
        cord(root,r,joint(d+.8,1),.055,soot);
      }
      bake(root);layer(root);return root;
    }
    // Fore and hind legs have opposite phases. In stance the hoof stays
    // under the animal while the shoulder, neck and rack move independently.
    function stag(root){
      const rig=node(root),body=node(rig,0,1.013,0),legs=[],ears=[],cream=0xe5c99f;
      rig.name='WhiteStag';body.name='StagSpine';
      dot(body,ivory,0,0,0,.341,.376,.77);
      dot(body,cream,0,-.115,-.33,.328,.266,.41);
      dot(body,ivory,0,.007,-.461,.363,.367,.431);
      dot(body,white,0,-.08,.36,.318,.352,.385);
      for(const s of [-1,1])for(let k=0;k<6;k++){
        dot(body,white,s*(.32-.018*cos(k)),.133-.056*(k%2),-.562+k*.128,.033,.041,.051);
      }
      bake(body);
      const tail=node(body,0,.116,-.773);
      dot(tail,ivory,0,.05,-.143,.125,.104,.213);
      dot(tail,white,0,-.019,-.151,.118,.07,.18);bake(tail);
      const neck=node(body,0,.104,.42);
      neck.name='StagNeck';
      dot(neck,ivory,0,.28,.159,.209,.528,.22).rotation.x=.524;
      dot(neck,white,0,.191,.309,.146,.304,.104).rotation.x=.382;
      bake(neck);
      const head=node(neck,0,.653,.372);
      dot(head,ivory,0,.026,0,.236,.256,.297);
      dot(head,cream,0,-.046,.165,.186,.172,.223);
      dot(head,white,0,-.11,.236,.155,.115,.181);
      dot(head,soot,0,-.086,.397,.086,.066,.056);
      for(const s of [-1,1]){
        dot(head,soot,s*.189,.063,.14,.045,.064,.057);
        dot(head,white,s*.218,.084,.175,.017);
        dot(head,cream,s*.133,.156,.128,.059,.023,.104).rotation.z=-s*.26;
        const ear=node(head,s*.144,.135,-.09);
        dot(ear,ivory,0,.16,.004,.099,.211,.065);
        dot(ear,0xdc9b78,0,.17,.044,.058,.138,.036);bake(ear);
        ears.push({s,ear});
        let prev=[s*.116,.176,-.035];
        const rack=[[.174,.33,-.101],[.337,.45,-.172],[.427,.633,-.212],[.413,.764,-.179]];
        for(const [j,[x,h,z]] of rack.entries()){
          const end=[s*x,h,z],r=.047-.008*j;
          cord(head,prev,end,r,cedar);dot(head,cedar,...end,r);
          if(j<3){
            const tip=[s*(x-.057),h+.19+j*.015,z+.114];
            cord(head,end,tip,r*.67,0xd39452);dot(head,brass,...tip,r*.67);
          }
          prev=end;
        }
        for(const k of [-1,1]){
          const thigh=node(rig),shin=node(rig),hoof=node(rig);
          dot(thigh,ivory,0,-.153,0,k<0?.141:.113,.286,k<0?.181:.134);
          cord(thigh,[0,-.2,0],[0,-.49,0],.062,cream);
          dot(thigh,cream,0,-.48,0,.075,.077,.083);
          cord(shin,[0,0,0],[0,-.42,0],.047,ivory);
          dot(shin,cream,0,-.39,0,.064,.082,.062);
          dot(hoof,bark,0,0,.017,.063,.062,.095);
          bake(thigh);bake(shin);
          hoof.name='StagHoof'+(s<0?'L':'R')+(k<0?'Back':'Fore');
          legs.push({thigh,shin,hoof,x:s*.201,z:k*.467,s,k});
        }
      }
      bake(head);
      const q=b.deer,down=new G.Vector3(0,-1,0),dir=new G.Vector3();
      function segment(m,x,y,z,dx,dy,dz,length){
        m.position.set(x,y,z);dir.set(dx,dy,dz);
        m.scale.y=dir.length()/length;
        m.quaternion.setFromUnitVectors(down,dir.normalize());
      }
      let last=-1;
      return (p,t)=>{
        rig.visible=q.visible;
        if(!q.visible){last=-1;return;}
        const dt=t-last,reset=last<0||dt<0||dt>.25;last=t;
        const h=groundAt(q.x,q.z),run=smooth(.14,2.72,q.speed),sniff=smooth(.14,1.96,q.wait);
        const cs=cos(q.yaw),sn=sin(q.yaw),stride=q.phase,weight=sin(stride*2-.93);
        rig.position.set(q.x-p.x,h-root.position.y,q.z-p.z);rig.rotation.y=q.yaw;
        body.position.y=1.027+.012*sin(t*2.7)+(.014+.044*run)*weight*min(1,q.speed*1.8)-.049*sniff;
        body.rotation.set(.07*run*sin(stride*2)+.096*sniff,0,.037*sin(stride)*min(1,q.speed));
        neck.rotation.set(1.043*sniff+.049*sin(3*t)-.215*run,.116*sin(t*1.6)*(1-run),0);
        head.rotation.set(.021*sniff+.123*run-.047*sin(t*3.72),.217*sin(t*1.58)*(1-run),.12*sniff*sin(t*3.6));
        tail.rotation.set(.34+run*.61+.131*sin(stride),.2*sin(t*3.1),0);
        for(const {s,ear} of ears)ear.rotation.set(-.19-.41*run,.32*s,-s*(.66+.086*sin(t*2.31+s)+.46*max(0,sin(t*3.17+s))**18));
        // Keep a stance target in world coordinates. During a swing the
        // landing point is predicted from speed, then corrected for turning.
        for(const leg of legs){
          const {x,z,s,k,thigh,shin,hoof}=leg;
          const f=((stride/(2*PI))+(s<0?.5:0)+(k<0?.27+.23*run:0))%1;
          const duration=.39+.116*run,baseX=q.x+x*cs+z*sn,baseZ=q.z+z*cs-x*sn;
          if(reset||!leg.contact){
            leg.contact={x:baseX,z:baseZ};leg.swing=null;
          }
          const contact=leg.contact,dist=Math.hypot(contact.x-baseX,contact.z-baseZ);
          if(!leg.swing&&((f<duration*.38&&(q.speed>.031||dist>.079))||dist>.51)){
            leg.swing={time:t,span:Math.min(.33,duration*2*PI/max(4,q.rate||0)),x:contact.x,z:contact.z};
          }
          let lift=0;
          if(leg.swing){
            const a=leg.swing,u=min(1,(t-a.time)/a.span),w=smooth(0,1,u);
            const lead=min(.43,q.speed*(a.span*(1-u)+.5*(1-duration)*2*PI/max(q.rate||0,3)));
            contact.x=a.x+(baseX+lead*sn-a.x)*w;contact.z=a.z+(baseZ+lead*cs-a.z)*w;
            lift=(.096+.177*run)*sin(PI*u);
            if(u>=1)leg.swing=null;
          }
          const dx=contact.x-q.x,dz=contact.z-q.z;
          const X=dx*cs-dz*sn,Z=dx*sn+dz*cs,Y=groundAt(contact.x,contact.z)-h+.058+lift;
          hoof.position.set(X,Y,Z);hoof.rotation.x=lift*.69;hoof.userData.planted=!leg.swing;
          const hip=body.position.y-.081-body.rotation.x*z,du=X-x,dv=Z-z,dy=Y-hip;
          const bend=k*Math.sqrt(max(.003,.474**2-.25*(du*du+dv*dv+dy*dy)));
          const kneeX=x+du*.5,kneeZ=z+dv*.5+bend,kneeY=hip+dy*.5+dv*bend/max(.35,-dy);
          segment(thigh,x,hip,z,kneeX-x,kneeY-hip,kneeZ-z,.49);
          segment(shin,kneeX,kneeY,kneeZ,X-kneeX,Y-kneeY,Z-kneeZ,.42);
        }
      };
    }

    function mill(o,root,rock,y,steps){
      const rand=W.random(713,511,103);
      const sill=0x716354,shale=0x686361,tile=[0x235256,0x28706e,0x356c60,0x347975];
      const windowAt=(x,h,z,yaw)=>{
        const w=node(o,x,h,z);w.rotation.y=yaw;
        box(w,bark,0,0,0,1.41,1.65,.16);
        box(w,0x537884,0,.02,.078,1.14,1.32,.074);
        beam(w,cedar,0,.02,.14,1.17,.078,.068);
        beam(w,cedar,0,.02,.14,.07,1.36,.068);
        box(w,oak,0,-.82,.08,1.69,.169,.38);
        box(w,teal,0,.89,.13,1.74,.153,.62).rotation.x=.23;
      };
      // Four closed sides, stone footings deep enough to meet the bank,
      // and a ridge cap over the true gable instead of a hollow stage flat.
      for(const d of [-1,1]){
        const x=d*2.37;
        for(let k=0;k<10;k++){
          const h=.61+k*.272;
          box(o,k%3?oak:cedar,x,h,-5.94,.22,.276,3.75);
          box(o,k%3?0xaa6d45:0x8a5035,0,h,-5.93+d*1.82,4.73,.276,.23);
        }
        for(let k=0;k<6;k++){
          const w=5.16-k*.857;
          beam(o,k%2?0xa35f39:oak,0,3.32+k*.25,-5.93+d*1.82,w,.263,.25);
          rock(x,.15,-7.55+k*.654,.34,.73,.535,sill,k%2?sill:moss);
        }
        for(let k=-4;k<=4;k++)rock(k*.57,.16,-5.93+d*1.83,.51,.82,.47,k%3?sill:slate,k%3?sill:moss);
        for(const z of [-7.82,-4.04])box(o,bark,x,1.71,z,.25,3.48,.27);
        box(o,bark,x,3.04,-5.93,.31,.261,4.6);
        windowAt(x*1.05,1.98,-5.93,d*PI/2);
        beam(o,bark,d*1.51,3.925,-5.93,3.45,.16,4.55).rotation.z=-d*.51;
        for(let k=0;k<7;k++){
          const u=(k+.48)*d*.44;
          for(let v=-4;v<=4;v++)box(o,tile[(k+v+6)%4],u,4.86-.55*abs(u),-5.92+v*.505,.56,.16,.49).rotation.z=-d*.51;
        }
        for(const z of [-8.23,-3.59]){
          box(o,bark,d*1.49,4.03,z,3.63,.267,.26).rotation.z=-d*.51;
          if(d<0)continue;
          box(o,cedar,0,3.29,z,4.89,.148,.18);
          box(o,oak,0,3.98,z,.16,1.29,.195);
        }
        box(o,cedar,d*1.54,1.83,-3.98,.22,3.43,.22);
        windowAt(d*1.12,1.94,-7.91,PI);
      }
      box(o,teal,0,4.922,-5.93,.285,.206,5.07);
      box(o,sill,1.67,4.39,-6.97,.67,1.83,.7);
      for(const h of [4.92,5.29])box(o,slate,1.67,h,-6.97,.85,.157,.86);
      box(o,bark,1.67,5.37,-6.97,.51,.03,.56);
      beam(o,bark,0,1.98,-3.925,2.49,1.72,.26);
      beam(o,cedar,0,1.18,-3.72,2.8,.13,.53);
      const glow=node(root,0,2,-3.758);
      const pane=beam(glow,0xffcf60,0,0,0,2.19,1.39,.046);
      pane.material=pane.material.clone();pane.material.emissive.setHex(0xe88123);
      for(const s of [-1,0,1])beam(glow,bark,.69*s,0,.057,.069,1.41,.069);
      beam(glow,oak,0,0,.082,2.19,.09,.09);bake(glow);
      const shutters=[];
      for(const s of [-1,1]){
        const m=node(root,s*1.148,2,-3.6);
        for(let k=0;k<5;k++)box(m,k%2?teal:0x236159,-s*(k+.5)*.226,0,0,.221,1.47,.12);
        beam(m,oak,-s*.55,0,.09,1.53,.099,.087).rotation.z=s*.77;
        for(const h of [-.5,.5])beam(m,soot,-s*.13,h,.09,.48,.094,.06);
        bake(m);shutters.push({m,s});
      }
      // The axle is carried by two timber A-frames beside the bypass.
      const wheel=node(root,-3.63,1.57,-2.44);
      for(const s of [-1,1]){
        mesh(wheel,ring,bark,0,0,.31*s,1.32,1.32,1);
        for(let k=0;k<6;k++)beam(wheel,oak,0,0,.31*s,2.68,.111,.12).rotation.z=PI*k/6;
        for(const d of [-1,1])cord(o,[-3.63+d*.88,-.5,-2.44+.63*s],[-3.63,1.71,-2.44+.63*s],.109,bark);
        dot(o,brass,-3.63,1.57,-2.44+.79*s,.116);
      }
      for(let k=0;k<18;k++){
        const t=k*PI/9;
        beam(wheel,cedar,sin(t)*1.39,cos(t)*1.39,0,.32,.09,.8).rotation.z=-t;
      }
      pole(wheel,brass,0,0,0,.22,1.61).rotation.x=PI/2;bake(wheel);
      // Broken spillway, mossy abutments and a spring tucked into the hill.
      for(const s of [-1,1]){
        for(let k=0;k<5;k++){
          const x=s*(3.59+.17*sin(k*3.14+s)+.14*rand()),z=.14+rand()*.37;
          rock(x,k*1.025+.14,z,1.48-k*.086,.83,1.39-.04*k,k%2?sill:shale,k===4?moss:slate);
          if(k<3)rock(x+s*.73,.18+k*.81,z+1.03,.91,.75,.81,sill,moss);
        }
        for(let j=0;j<10;j++){
          const u=(j+.8)*.122,x=s*(2.07+1.86*cos(u))+.17*rand(),z=1.33+sin(u)*2.28;
          const v=y(x,z);
          rock(x,v-.04,z,.41+rand()*.34,.46,.53,sill,moss);
          tuft(o,x,v+.286,z,.49+rand()*.36);
        }
        for(let j=0;j<5;j++){
          if(s<0&&j>1)continue;
          const x=-7.1+.61*j,z=1.4*s-.25,h=y(x,z);
          rock(x,h-.26,z,1.12,.76,1.07,j%2?slate:sill,moss);
          tuft(o,x,h+.43,z,.72);
        }
      }
      // The central opening stays clear across the full low-flight span.
      box(o,bark,-1.18,4.39,0,10.54,.37,1.38);
      box(o,oak,-1.16,4.176,.38,10.49,.164,.133);
      box(o,0x3ba3ab,-1.47,4.643,0,9.07,.091,1.15);
      box(o,bark,-4.26,4.47,-1.143,.92,.204,1.49);
      box(o,0x389aa5,-4.26,4.622,-.68,.62,.11,.77);
      for(const s of [-1,1])box(o,oak,-4.26+s*.384,4.637,-1.16,.144,.389,1.58);
      for(let j=-9;j<=5;j++)for(const s of [-1,1]){
        if(s<0&&(j===-6||j===-7))continue;
        if(s===1&&abs(j)<3)continue;
        rock(j*.65,4.67,s*.689,.51,.34,.38,slate,moss);
        if(rand()>.4)tuft(o,j*.65,4.93,s*.67,.32+.29*rand());
      }
      for(const x of [-3.13,-2.69,-2.16,-1.69,1.76,2.14,2.53,2.92]){
        const h=.66+rand()*1.66,z=1.25+rand()*.12;
        cord(o,[x,4.85,.89],[x+.08,4.83-h,z],.028,leaf);
        for(let j=0;j<8;j++){
          const v=j/7;
          dot(o,j%3?leaf:moss,x+(j%2?.105:-.076),4.81-h*v,.927+(z-.89)*v,.113,.178,.062).rotation.z=j%2?.72:-.62;
        }
      }
      // Expose the bedrock below the spring on the downhill side.
      for(let k=0;k<15;k++){
        const t=k*.298,x=-7.68+sin(t)*3.69,z=-.74+cos(t)*3.33;
        if(x> -6.22&&z<-.57)continue;
        const h=y(x,z);
        rock(x,h-.41,z,.94+rand()*.45,1.34+rand()*.76,1.33,k%3?sill:shale,k%4?moss:slate);
        if(k%3)tuft(o,x,h+1.15,z,.59+rand()*.32);
      }
      for(let k=0;k<11;k++){
        const t=k*.27-1.39,x=-7.68+sin(t)*4.57,z=-.74+cos(t)*4.66,h=y(x,z);
        const r=.73+rand()*.68;
        rock(x,h-.26,z,1.06,r,1.09,k%2?slate:sill,moss);
        if(k%3)tuft(o,x,h+r*.64,z,.42+rand()*.34);
      }
      for(let j=0;j<19;j++){
        const a=(j-9)*.158,x=3.23*sin(a),z=1.83+2.3*cos(a);
        if(abs(x)<1.49)continue;
        const h=y(x,z);
        rock(x,h-.122,z,.33+rand()*.28,.284,.423,sill,moss);
        tuft(o,x,h+.131,z,.5+rand()*.41);
      }
      const basin=new G.Mesh(new G.PlaneGeometry(7.94,5.56).rotateX(-PI/2),kit.lake);
      basin.position.set(0,-.21,1.85);basin.receiveShadow=true;root.add(basin);
      const fall=node(root,0,.16,2.67),updates=[];
      fall.scale.set(1.04,1.267,.62);
      T.runoff(fall,mobile,3,updates,game,rand);
      const chute=node(root,-4.26,2.682,-3.15);
      chute.rotation.y=PI;chute.scale.set(.89,.556,.42);
      T.runoff(chute,mobile,4,updates,game,rand);
      let open=0,last;
      steps.push((_,t)=>{
        const dt=last==null?0:min(.12,max(0,t-last));
        for(const fn of updates)fn(t);
        glow.visible=b.done.has(5);
        const target=glow.visible?2.74:b.veil?.48:.03;
        open+=(target-open)*(last==null?1:1-Math.exp(-dt*4.2));
        for(const {m,s} of shutters)m.rotation.y=s*open;
        wheel.rotation.z+=dt*(.13+open*.29);
        last=t;
      });
    }
    function sundial(o,root,rock,y,steps){
      const cut=0xc38858,pale=0xe4bb83,rust=0x995333,bronze=0xb57b36;
      const rand=W.random(134,79,36),z=-1.09;
      const ringAt=(o,x,y,z,r,c)=>{
        const m=mesh(o,ring,c,x,y,z,r,r,r*.64);return m;
      };
      // Wedge courses share spring points. The keystone stands a little
      // proud of the neighbouring voussoirs on both sides.
      const course=(parent,x,y,z,r,w,d,n,start,span,colors,flat=false)=>{
        const outer=r+w,delta=span/n;
        for(let j=0;j<n;j++){
          const angle=start+delta*(j+.5),top=j===Math.floor(n/2)&&!flat;
          const m=node(parent,x,y,z);if(flat)m.rotation.x=-PI/2;
          m.rotation.z=-angle;
          const geo=new G.BoxGeometry(1,1,1),v=geo.attributes.position;
          for(let k=0;k<v.count;k++){
            const h=v.getY(k)<0?r:outer+(top?.115:0);
            v.setXYZ(k,v.getX(k)*(2*h*Math.tan(delta*.48)),h,v.getZ(k)*(d+(top?.12:0)));
          }
          geo.computeVertexNormals();
          mesh(m,geo,colors[j%colors.length],0,0,0,1,1,1);
        }
      };
      const rays=[];
      // Inlaid stone apron with two brass sighting pins. The apparent
      // shadows slide across the actual paved plane, even on a slope.
      pole(o,0x9a7353,0,-.082,.37,2.16,.226);
      course(o,0,.042,.37,.52,1.53,.091,21,0,2*PI,[0xb98860,0xc49468,0xc18f60],true);
      for(const r of [.47,1.77,2.12]){
        const m=ringAt(o,0,.092,.37,r,bronze);m.rotation.x=-PI/2;
        m.scale.z=.21;m.scale.y=r;
      }
      for(let j=0;j<32;j++){
        const a=j*PI/16;
        beam(o,j%4?pale:brass,1.54*sin(a),.095,.37+1.54*cos(a),j%4?.04:.085,.03,j%4?.18:.33).rotation.y=a;
      }
      for(const s of [-1,1]){
        const x=s*3.84;
        for(let j=0;j<10;j++){
          const k=j*.62,u=s*(3.69+.3*j+.19*sin(k*4)),v=-2.51+.69*sin(k);
          const h=.45+rand()*.51+1.59*(1-j*.098);
          rock(u,y(u,v)+.19,v,.83+rand()*.3,h,1.07,j%2?0x9a6147:0xad7350,0xbe8c56);
          tuft(o,u,y(u,v)+h+.071,v,.57);
        }
        for(let j=0;j<9;j++){
          const k=j*.76,u=s*(3.07+rand()*2.61),v=1.1+sin(k);
          rock(u,y(u,v)-.06,v,.44+rand()*.21,.21+.21*rand(),.52,slate,cut);
          if(j%2)tuft(o,u,y(u,v)+.21,v,.54,0x8a892d);
        }
        for(const [h,w,l,c] of [[.06,2.12,.65,rust],[.51,1.93,.31,pale],[.76,1.72,.21,bronze],
          [2.49,1.54,3.36,cut],[4.22,1.73,.17,bronze],[4.46,2,.34,pale],[4.72,1.77,.21,rust]]){
          box(o,c,x,h,-.86,w,l,w);
        }
        for(const u of [-1,0,1]){
          box(o,rust,x+.31*u,2.52,-.084,.134,2.75,.03);
          box(o,pale,x+.31*u+.054,2.52,-.051,.048,2.76,.028);
        }
        box(o,teal,x,3.32,.013,.65,.65,.12).rotation.z=PI/4;
        dot(o,brass,x,3.32,.114,.172,.172,.085);
        pole(o,bronze,x,4.91,-.86,.59,.17);
        const top=node(o,x,5.43,-.86);top.rotation.y=s*-.53;
        ringAt(top,0,0,0,.556,brass);dot(top,bronze,0,0,0,.217);
        for(let n=0;n<3;n++)beam(top,bronze,0,0,0,.049,1.24,.06).rotation.z=n*PI/3;
        // Support blocks sit below the arch and carry the cross-wall.
        for(let j=0;j<4;j++){
          box(o,[cut,rust,cut,pale][j],1.56*s,.194+j*.5,-2.05,.79,.491,1.94);
          rock(2.22*s,.06+j*.67,-2.51,.704,.58,.79,0xac7147,cut);
        }
        const ray=node(root,x,.105,-.86);
        const shadow=beam(ray,soot,0,0,2.016,.205,.017,4.1);
        shadow.material=new G.MeshBasicMaterial({color:0x492816,transparent:true,opacity:.37,depthWrite:false});
        shadow.castShadow=false;rays.push({ray,s});
      }
      course(o,0,1.87,-2.06,1.19,.71,1.88,13,-PI/2,PI,[cut,pale,0xd39968]);
      course(o,0,1.87,z,1.14,.123,.19,17,-PI/2,PI,[bronze]);
      box(o,bark,0,1.09,-2.86,2.58,2.46,.36);
      dot(o,bark,0,1.86,-2.78,1.21,1.23,.26);
      const door=node(root,0,0,-1.59);
      for(let j=-5;j<=5;j++){
        const x=.212*j,h=1.85+Math.sqrt(max(0,1.18**2-x*x));
        box(door,j%2?teal:0x19585b,x,h*.5,0,.21,h,.15);
      }
      for(const h of [.31,.64,2.16])beam(door,bronze,0,h,.115,2.19,.096,.082);
      for(let j=0;j<8;j++)beam(door,brass,0,1.66,.19,.057,1.85,.059).rotation.z=j*PI/8;
      dot(door,bronze,0,1.66,.23,.65,.65,.095);
      ringAt(door,0,1.66,.32,.49,brass);
      dot(door,brass,0,1.66,.37,.252,.252,.112);bake(door);
      const flame=node(root,0,0,-2);
      for(let j=0;j<7;j++){
        const m=dot(flame,j%2?brass:0xff6623,.39*cos(j*3),.56+.12*sin(j),.276*sin(j),.218,.52,.22);
        m.material=m.material.clone();m.material.emissive.setHex(j%2?0xed8519:0xc63a12);
      }
      let open=0,last;
      steps.push((_,t)=>{
        const target=b.done.has(4)?1:0;
        for(const {s,ray} of rays)ray.rotation.y=-s*(1.26-(1-b.shade)*.83);
        open=last==null?target:min(1,open+max(0,t-last)*.83)*target;last=t;
        door.position.y=-3.26*smooth(0,1,open);
        flame.visible=open>.28;flame.scale.y=smooth(.28,1,open)*(1.44+.227*sin(t*7));
      });
    }
    // Off-centre growth rings, broken bark and roots share one indexed
    // surface. The hollow tree at the quill tip has a real recessed throat.
    function quill(o,root,y,steps,active){
      const rand=W.random(19,11,77),pos=[],rgb=[],idx=[];
      const colors=[0x392826,0x704130,0x985734,0xb17145,0xf4c77b,0xdaa15a,0x432415,0x1a1916].map(c=>new G.Color(c).convertSRGBToLinear());
      function stump(x,z,r,h,special=false){
        const n=special?24:14,base=y(x,z),tilt=.16*rand()-.08,rot=rand()*PI,stretch=.84+rand()*.22;
        const first=pos.length/3;
        const profile=[[-.61,1.23,0],[.04,1.16,1],[h-.119,1.02,2],[h,1,1],[h,.88,3],
          [h-.024,.86,4],[h-.023,.72,4],[h-.024,.67,5],[h-.024,.63,4],[h-.024,.49,4],[h-.024,.45,5],
          [h-.024,.37,special?2:4],[h-(special?.34:.024),.28,special?7:5],[h-(special?.34:.024),0,special?7:3]];
        for(let j=0;j<n;j++){
          const a=rot+j*PI*2/n,u=sin(a),v=cos(a),rough=rand()*.086;
          const notch=rand()<.185?-.081:0,ridge=.91+rand()*.22,flare=.32*max(0,sin(a*5))**3;
          for(let k=0;k<profile.length;k++){
            const [dy,w,tone]=profile[k];
            const d=r*w*(.958+rough+sin(a*3+rot)*.064+(k<2?flare:0));
            const dx=r*(1-w)*.12+u*d,dz=stretch*v*d;
            pos.push(x+dx,base+dy+tilt*dx+(k===3||k===4?notch:0),z+dz);
            const c=colors[tone],s=k<5?ridge:1;
            rgb.push(s*c.r,s*c.g,s*c.b);
            if(k){
              const l=first+j*profile.length+k,m=first+((j+1)%n)*profile.length+k;
              idx.push(l-1,m-1,l,m-1,m,l);
            }
          }
        }
        const roots=special?7:3;
        for(let j=0;j<roots;j++){
          const a=rot+j*2.39,dx=sin(a)*r,dz=cos(a)*r;
          const u=x+dx*1.62,v=z+dz*1.62;
          cord(o,[x+.7*dx,base+.46*h,z+.7*dz],[u,y(u,v)-.061,v],r*.21,bark);
          if(rand()>.54)tuft(o,u,y(u,v)-.05,v,.24+.3*rand());
        }
        if(r>.38&&rand()>.42)for(let k=0;k<3;k++){
          const u=x+r*sin(rot+.29*k),v=z+r*cos(rot+.29*k);
          dot(o,k%2?cedar:0xeea644,u,base+h*.4+k*.063,v,.128,.047,.133);
        }
      }
      for(let j=0;j<8;j++){
        const z=4.8-j*1.4;
        for(const k of j===0||j===7?[0]:[-1,0,1]){
          const x=k*(1.26+1.48*sin(j*PI/7))+.53*sin(j*.6),v=z-abs(k)*1.36;
          if(k)stump(x*.58+.21*sin(j*.6),v+.53,.245+rand()*.074,.18+rand()*.15);
          stump(x,v,j===0?.76:.42+.11*sin(j*5+k),j===0?.53:.29+rand()*.32,!j);
        }
      }
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();
      const logs=new G.Mesh(geo,new G.MeshLambertMaterial({vertexColors:true}));
      logs.castShadow=logs.receiveShadow=true;root.add(logs);
      const shoot=node(root,.061,y(0,4.8)+.17,4.8);
      cord(shoot,[0,0,0],[.13,1.06,0],.045,leaf);
      tuft(shoot,.14,.89,0,.95);daisy(shoot,.12,1.11,0,.18,ivory);bake(shoot);
      let rise=0,last;
      steps.push((_,t)=>{
        const target=active()?1.18:b.scan===1?.81:0;
        rise=last==null?target:target+(rise-target)*Math.exp(-max(0,t-last)*5);last=t;
        shoot.visible=rise>.03;shoot.scale.setScalar(rise);shoot.rotation.z=.096*sin(3*t);
      });
    }

    function clearing(p){
      const base=p.base??T.floor(p.x,p.z),root=node(scene,p.x,base,p.z),o=node(root),steps=[],i=p.i;
      const y=(x,z)=>groundAt(x+p.x,z+p.z)-base;
      const rock=T.crags(root,i===6,i*157+72);
      const active=()=>b.done.has(i);
      if(i===0){
        quill(o,root,y,steps,active);
      }else if(i===1){
        const y=T.roofs.at(p.x,p.z+1.52);
        const envelope=node(root,0,y===null?4.5:y-base+.02,1.52);
        for(let k=0;k<13;k++){
          const r=k*2.4;
          dot(envelope,k%2?oak:cedar,.324*sin(r),k*.015,.307*cos(r),.094,.078,.267).rotation.y=r;
        }
        const mail=node(envelope,0,.348,0);mail.rotation.x=-.44;
        box(mail,ivory,0,0,0,.646,.428,.091);
        for(const s of [-1,1])beam(mail,bark,.14*s,.09,.047,.37,.018,.018).rotation.z=s*.58;
        dot(mail,red,0,0,.063,.083,.076,.043);
        bake(envelope);steps.push(()=>envelope.visible=!active());
      }else if(i===2){
        const shell=node(root,.84,-.328,-.62);
        for(let k=-3;k<=3;k++)dot(shell,0xe5897d,0,0,0,.112,.138,.454).rotation.y=k*.36;
        dot(shell,ivory,0,.21,0,.196);bake(shell);
        steps.push((_,t)=>{shell.visible=b.shell&&!active();shell.position.y=-.328+.03*sin(3*t);});
      }else if(i===3){
        for(let j=0;j<13;j++){
          const x=1.27*sin(.68*j),z=8.2-.63*j;
          for(const k of [-1,1])dot(o,0x916c42,x+.062*k,y(x,z)+.016,z,.05,.03,.13).rotation.y=.23*k;
        }
        for(let j=0;j<34;j++){
          const t=j*2.4,r=4.1+sin(j)*1.6,x=sin(t)*r,z=cos(t)*r;
          tuft(o,x,y(x,z),z,.61);daisy(o,x,y(x,z)+.26,z,.113,j%3?ivory:0xe99ca9);
        }
        steps.push(stag(root));
      }else if(i===4){
        sundial(o,root,rock,y,steps);
      }else if(i===5)mill(o,root,rock,y,steps);
      else if(i===6){
        for(const [j,[x,z]] of b.ice.entries()){
          const m=node(root,x,W.ways[19].base-.097-base,z),r=.66-j*.12;
          for(let k=0;k<6;k++){
            const t=k*PI/3;
            cord(m,[0,0,0],[r*sin(t),0,r*cos(t)],.034,white);
            for(const s of [-1,1])cord(m,[r*.5*sin(t),0,r*.5*cos(t)],[r*.8*sin(t+s*.34),0,r*.8*cos(t+s*.34)],.024,water);
          }
          bake(m);
          const bud=dot(m,brass,0,.041,0,.123,.064,.123);
          steps.push(()=>{m.visible=game.nature.frozen(p.x+x,p.z+z);bud.visible=j<b.keys||active();});
        }
      }else if(i===7){
        const rand=W.random(83,7,57);
        for(let k=0;k<19;k++){
          const a=2.4*k,r=1.69+.48*sin(a*3)+.37*rand(),x=sin(a)*r,z=cos(a)*r;
          const h=y(x,z),w=.31+rand()*.38;
          if(z<.94||abs(x)>1)rock(x,h-.14,z,w,.19+.29*rand(),w*.83,slate,moss);
          tuft(o,x,y(x,z)-.045,z,.4+.55*rand(),k%2?teal:leaf);
        }
        // A folded corolla on a curved stem. Even while the stem sways,
        // the fruit grows from the same calyx as the petals and stamens.
        const stem=node(root,0,y(0,0)-.092,0),head=node(stem,.13,1.32,0);
        const petals=node(head),bud=node(head),fruit=node(head,0,.28,0);
        const shoot=[[0,0,0],[-.095,.57,.04],[.05,1,.07],[.13,1.32,0]];
        for(let j=1;j<4;j++)cord(stem,shoot[j-1],shoot[j],.091-j*.009,teal);
        for(let j=0;j<12;j++){
          const a=j*2.4,r=.49+.08*cos(j),h=.21+.067*(j%3);
          const blade=node(stem,0,h,0);blade.rotation.y=a;
          dot(blade,j%2?0x459666:0x227367,0,.06,r,.21,.083,r+.08).rotation.x=-.23;
          cord(blade,[0,.058,.075],[0,.229,1.76*r],.016,0xa4c573);
        }
        for(let j=0;j<5;j++){
          const a=j*2.4;
          const blade=node(stem,-.077,.49+j*.13,.046);blade.rotation.y=a;
          dot(blade,j%2?0x429997:0x70bd80,0,.107,.26,.136,.072,.348).rotation.x=-.41;
        }
        for(let j=0;j<15;j++){
          const petal=node(petals);petal.rotation.y=j*2.4;
          const inner=j>=9,r=inner?.217:.395;
          const point=dot(petal,inner?0xf0ccff:j%2?0x9f94ff:0x75c6f6,0,inner?.21:.081,r,inner?.178:.211,.087,r+.082);
          point.rotation.x=inner?-.68:-.29;
          if(!inner)dot(petal,ivory,0,.133,.296,.034,.031,.26).rotation.x=-.29;
        }
        dot(bud,0xffba38,0,.132,0,.221,.131,.221);
        for(let j=0;j<8;j++)dot(bud,0xfff0ab,.177*sin(j*.785),.25,.177*cos(j*.785),.045,.057,.045);
        dot(fruit,0xff984c,0,.08,0,.242,.301,.242);
        dot(fruit,ivory,-.092,.199,.199,.043,.061,.029);
        tuft(fruit,0,.298,0,.31);
        for(const q of [petals,bud,fruit,stem])bake(q);
        const heart=dot(head,0xffde75,0,.226,0,.139,.12,.139);
        heart.material=heart.material.clone();heart.material.emissive.setHex(0xffc954);
        const garden=node(root);
        for(let j=0;j<19;j++){
          const a=j*2.4,r=2.37+rand()*.9,x=sin(a)*r,z=cos(a)*r;
          const m=node(garden,x,y(x,z)-.044,z);
          tuft(m,0,0,0,.67,teal);m.rotation.y=a;
          const h=.43+.37*rand();
          cord(m,[0,0,0],[.19,h,0],.036,leaf);
          daisy(m,.19,h,0,.114+.066*rand(),j%2?0x88f3ec:0xc69aff);
        }
        bake(garden);garden.visible=false;
        steps.push((_,t)=>{
          const f=b.bloom;
          stem.rotation.z=.055*sin(2*t)+.091*(1-f);
          stem.scale.setScalar(.78+.099*b.days+.12*f);
          petals.scale.set(.29+.71*f,1.87-.87*f,.29+.71*f);
          fruit.visible=b.days===2&&game.life.clock>=387&&b.last<game.museum.day();
          heart.visible=!fruit.visible;
          heart.material.emissiveIntensity=f*(.86+.26*sin(3*t));
          garden.visible=active();
        });
      }
      if(i===4||i===5||i===7)rock.finish();
      bake(o);layer(root);return {root,pose(t){for(const fn of steps)fn(p,t);}};
    }

    const scenery=[],rolling=[],flights=new Map(),fish=[],currents=[];
    const leafGeo=new G.SphereGeometry(1,6,4);
    // One spiral of drifting leaves is one draw, including on mobile.
    function eddy(j){
      if(currents[j])return currents[j];
      const m=node(scene),n=mobile?13:21;
      for(let k=0;k<n;k++){
        const t=k*2.39,r=1.12+1.03*cos(k*1.37)+k*.047;
        mesh(m,leafGeo,[brass,moss,ivory,leaf][k%4],sin(t)*r,k/n*5.74,cos(t)*r,.074,.046,.24).rotation.set(t,.7*t,1);
      }
      bake(m);layer(m);return currents[j]=m;
    }
    function bird(id,j,x,y,z,yaw,t,scale,bank,air=1,flare=0){
      const key=id+j;
      if(!flights.has(key)){
        const m=T.liveAnimal(id);m.userData.size=m.scale.x;m.userData.bystander=true;
        layer(m);scene.add(m);flights.set(key,m);
      }
      const m=flights.get(key);
      m.visible=true;m.position.set(x,y,z);m.rotation.y=yaw;m.scale.setScalar(m.userData.size*scale);
      T.animalPose(m,t+j*.26,air,(1-air)*max(0,sin(t*2+j)),0,air*(.43+.41*sin(t*1.89+j)),bank*air*(1-flare),flare);
    }
    function minnow(j){
      if(fish[j])return fish[j];
      const m=node(scene);
      dot(m,j%2?0x60b5c3:0xffaf47,0,0,0,.096,.147,.294);
      dot(m,ivory,0,-.041,.021,.092,.116,.263);
      for(const s of [-1,1]){
        dot(m,teal,0,.07*s,-.286,.036,.057,.134).rotation.x=.64*s;
        dot(m,soot,s*.073,.039,.132,.023);
      }
      bake(m);layer(m);return fish[j]=m;
    }
    return (g,t)=>{
      const far=mobile?44:64;
      for(const m of flights.values())m.visible=false;
      for(const m of fish)m.visible=false;
      for(const m of currents)m.visible=false;
      for(const p of regions){
        const d=dist(g,p),j=p.i;
        if(d<far){
          const r=scenery[j]??(scenery[j]=clearing(p));r.root.visible=true;r.pose(t);
        }else if(scenery[j])scenery[j].root.visible=false;
        if(a.follow?.p!==p&&dist(g,p.start)>far&&(!a.flown.has(j)||d>36))continue;
        const f=a.flock(p,game.time),range=dist(g,f),roost=f.elapsed!=null;
        const scale=roost?1-smooth(25,35,range):1-smooth(far-14,far,range);
        if(scale<=0)continue;
        const span=p.bird==='crane'||p.bird==='egret'?2.26:1.64;
        for(let k=0;k<(mobile?3:5);k++){
          // Brake in sequence, spread the tail and reach for the perch
          // before folding. Descent, wing load and V spacing are independent.
          const sec=roost?max(0,f.elapsed-.183*k):0;
          const side=Math.ceil(k/2)*(k%2?1:-1),back=abs(side)*1.32;
          const settle=smooth(.05,2.21,sec),spread=f.approach||0;
          let air=1-smooth(2.01,2.68,sec);
          let flare=smooth(.92,1.96,sec)*(1-smooth(2.02,2.52,sec));
          const [u,v]=p.pads[k],cs=cos(f.yaw),sn=sin(f.yaw);
          let x=f.x+(side*span*cs-back*sn)*(1-spread)+u*spread;
          let z=f.z+(-side*span*sn-back*cs)*(1-spread)+(v+p.z-p.end.z)*spread;
          let yaw=f.yaw+settle*sin(k*3.71),lift=1-settle,fade=1;
          const depart=roost&&a.roost===p&&a.scatter[k];
          if(depart){
            const elapsed=max(0,game.time-depart.time);
            if(elapsed>=3.65)continue;
            const turn=depart.yaw-yaw,flight=smooth(.06,.74,elapsed);
            const travel=flight*(.62+max(0,elapsed-.37)*6.28);
            air=max(air,smooth(0,.23,elapsed));
            yaw+=Math.atan2(sin(turn),cos(turn))*smooth(0,.57,elapsed);
            x+=travel*sin(depart.yaw);z+=travel*cos(depart.yaw);
            lift+=(1-lift)*smooth(.06,1.02,elapsed);
            flare*=1-flight;fade=1-smooth(2.37,3.65,elapsed);
          }
          const h=groundAt(x,z);
          const cruise=lift===0?h:max(T.roofs.sky(x,z,4.24),h+4.73)+.24*sin(t*2.36+k);
          const y=h+(cruise-h)*lift;
          bird(p.bird,k,x,y,z,yaw,t,scale*fade*(k?1:1.17),f.bank,air,flare);
        }
      }
      let n=0;
      for(const w of winds)if(abs(g.x-w.x)<far&&dist(g,w)<far){
        const m=eddy(n++);m.visible=true;m.position.set(w.x,T.floor(w.x,w.z)+.73+.38*sin(t*2),w.z);
        m.rotation.y=t*1.67+w.x;m.scale.setScalar(1-smooth(far-14,far,dist(g,w)));
      }
      for(const k of e.rings){
        const d=dist(g,k);if(d>=far)continue;
        const y=T.roofs.sky(k.x,k.z,4.91)+.41*sin(t*1.9);
        bird('swallow',6+k.n,k.x,y,k.z,k.yaw,t,1.38*(1-smooth(far-15,far,d)),.24);
        const m=eddy(n++);m.visible=true;m.position.set(k.x,y-1.7,k.z);
        m.rotation.y=-t*1.4;m.scale.setScalar(.66*(1-smooth(far-15,far,d)));
      }
      for(const c of a.cars){
        const j=c.line.j;
        if(dist(g,c)<far){
          const m=rolling[j]??(rolling[j]=coach(c));m.root.visible=true;m.pose();
        }else if(rolling[j])rolling[j].root.visible=false;
      }
      for(const stop of stops){
        const {line,q}=stop;
        if(dist(g,q)<far){
          const v=stop.view??(stop.view=station(line,q));
          v.root.visible=true;v.arm.rotation.z=smooth(3,32,abs(a.cars[line.j].m-q.d))*.91;
        }else if(stop.view)stop.view.root.visible=false;
      }
      for(const q of tracks){
        if(dist(g,q)<far+11)(q.root??(q.root=rails(q))).visible=true;
        else if(q.root)q.root.visible=false;
      }
      a.shoals.forEach((q,j)=>{
        if(q.age<0||q.age>.78)return;
        const m=minnow(j),u=q.age/.78;m.visible=true;
        m.position.set(q.x+1.7*u*sin(q.yaw),q.y-.14+3.42*u*(1-u),q.z+1.7*u*cos(q.yaw));
        m.rotation.set(Math.atan(3.42*(2*u-1)/1.7),q.yaw,.18,'YXZ');
      });
    };
  };
})(globalThis.Trail,THREE);
