// Playable cutaways. Only the current room draws, with its own lighting and
// camera. Static joinery is batched separately from moving parts and shutters.
(function(T,G){
  'use strict';
  const {sin,cos,PI,min,max,abs}=Math,wood=0x995538,oak=0xcf8650,bark=0x603638,
    brass=0xedb149,cream=0xffe6ac,milk=0xfff7dc,red=0xc74135,blue=0x348bd0,
    teal=0x28726e,indigo=0x39416a,dark=0x39313c,leaf=0x609348,ice=0x8ad5df,
    stone=0x90787a,iron=0x464655,violet=0x845888;
  const shades={bake:red,post:teal,inn:0x923b54,farm:0x727932,cell:wood,forge:0xab492c,
    gallery:0x23668a,library:indigo,archive:indigo,hall:teal,bells:0x604778,duct:iron,foyer:teal,coach:red,sky:indigo,den:wood,
    wing0:blue,wing1:leaf,wing2:teal,wing3:oak,wing4:iron,wing5:red};
  T.roomsView=function(scene,game,k){
    const {node,box,pole,ball,cord,mesh,taper,ring,prop,hoop}=k;
    const {goose:g,rooms:h,life:l,journeys:j}=game;
    function wheel(o,x,y,z,r,c=brass){
      const a=node(o,x,y,z);
      mesh(a,ring,c,0,0,0,r,r,r);pole(a,c,0,0,0,r*.22,.21).rotation.x=PI/2;
      for(let i=0;i<4;i++)box(a,c,0,0,0,r*1.96,.057,.06).rotation.z=PI*i/4;
      return a;
    }
    function lantern(o,x,y,z){
      pole(o,bark,x,y,z,.152,.44);
      pole(o,0xffcd58,x,y,z,.17,.36);
      mesh(o,taper,brass,x,y+.237,z,.233,.16,.233);
      ball(o,brass,x,y-.26,z,.074);
    }
    function forgeFire(o,x,z){
      const a=node(o,x,0,z);
      for(let i=-1;i<=1;i++){
        ball(a,0xfe6822,i*.18,.18,0,.136,.26-.047*abs(i),.093).rotation.z=-i*.26;
        ball(a,0xffdc44,i*.18,.127,.057,.083,.17,.069);
      }
      T.bakeScenery(a);return a;
    }
    function bookcase(o,c){
      box(o,bark,0,1,-.36,1.63,2,.25);
      for(const i of [-1,1])box(o,wood,i*.784,1,0,.12,2.05,.83);
      for(let j=0;j<=3;j++){
        box(o,oak,0,.138+.604*j,0,1.67,.103,.83);
        if(j===3)break;
        for(let i=0;i<7;i++){
          const a=.39+.063*sin(i*4+j*7),x=i*.202-.604;
          box(o,i%4===j?cream:c,x,.19+.604*j+a/2,.07,.171,a,.49);
          box(o,brass,x,.277+.604*j,.32,.133,.033,.026);
        }
      }
    }
    function table(o,c=oak){
      box(o,c,0,.72,0,1.68,.145,1.12);
      box(o,wood,0,.56,0,1.47,.196,.87);
      for(const x of [-.63,.63])for(const z of [-.363,.363])pole(o,bark,x,.29,z,.087,.58);
      for(const x of [-.34,.34])ball(o,brass,x,.565,.453,.054);
    }
    function bin(o,c){
      mesh(o,taper,wood,0,.38,0,.66,.68,.66).rotation.z=PI;
      for(const y of [.14,.65])hoop(o,bark,y,.425+y*.33);
      pole(o,c,0,.73,0,.58,.081);
    }
    function slipper(o,x,z){
      ball(o,red,x,.091,z,.165,.085,.362);
      ball(o,cream,x,.135,z+.073,.143,.052,.211);
      ball(o,red,x,.175,z-.17,.19,.164,.216);
      ball(o,brass,x,.346,z-.18,.055);
    }
    function bell(o,c,x,y,z){
      const a=node(o,x,y,z);
      mesh(a,taper,c,0,-.52,0,.439,.85,.439);
      pole(a,c,0,-.95,0,.544,.144);
      ball(a,brass,0,-1.1,0,.137);
      ball(a,c,0,-.17,0,.273,.186,.273);
      hoop(a,cream,-.76,.402);
      return a;
    }
    function arch(o,x,y,z,w,c){
      for(let i=0;i<11;i++){
        const a=i*PI/10;
        box(o,i===5?brass:c,x+cos(a)*w,y+sin(a)*w,z,.23,w*.325,.28).rotation.z=a;
      }
    }
    // Each room has a fixed back, cut away along whichever walls face the lens.
    function shell(root,key){
      const c=shades[key],masonry=key.startsWith('wing')||['sky','foyer','forge','hall','gallery','bells','duct','archive'].includes(key);
      const sky=key==='archive'||key==='library',f=node(root);
      box(f,bark,0,-.29,0,9.74,.55,7.95);
      const tile=masonry?[0xbfa69a,0xd5baa1,0xcbb09d]:[0xd9955f,0xc47c50,0xcf8958];
      for(let i=0;i<12;i++){
        const n=masonry?10:3;
        for(let j=0;j<n;j++){
          const w=9.32/n,x=(j-(n-1)*.5)*w;
          box(f,tile[(i*7+j*4+i*j)%3],x,-.058,(i-5.5)*.63,w-.012,.116,.62);
        }
      }
      for(const [i,col] of [brass,c,cream,c].entries()){
        box(f,col,0,.009+i*.006,.29,2.72-i*.186,.012,4.51-i*.185);
      }
      for(const z of [-1.45,2.04])for(let i=-3;i<=3;i++)
        box(f,brass,.32*i,.049,z,.127,.018,.127).rotation.y=.785;
      for(const x of [-1.08,1.08])for(const z of [-1.1,1.71])
        box(f,cream,x,.054,z,.18,.028,.18).rotation.y=.785;
      box(f,oak,0,.028,3.54,2.03,.076,.69);
      for(let i=0;i<3;i++)box(f,brass,0,.08,3.38+i*.16,.76-i*.19,.034,.066);
      for(const z of [-1.99,2.57])for(let i=-8;i<=8;i++)
        box(f,cream,i*.151,.024,z,.076,.026,.147);
      T.bakeScenery(f);
      const walls=[];
      for(let i=0;i<4;i++){
        const a=i*PI/2,w=i%2?7.52:9.56,d=i%2?4.66:3.77;
        const o=node(root,-d*sin(a),0,-d*cos(a));o.rotation.y=a;
        if(i===2){
          for(const s of [-1,1]){
            box(o,bark,s*2.9,.14,0,3.63,.34,.28);
            pole(o,oak,s*1.12,.26,0,.17,.61);
            ball(o,brass,s*1.12,.62,0,.135);
          }
          T.bakeScenery(o);continue;
        }
        walls.push({o,a});
        const high=key==='hall'||sky?3.95:3.24;
        box(o,sky?0x4c5076:masonry?0x94818a:0xf7cca0,0,high*.5,0,w,high,.26);
        for(const y of [.18,.97,high-.06])box(o,masonry?stone:bark,0,y,.1,w,.16,.32);
        for(let j=-6;j<=6;j++){
          box(o,masonry?0x77636a:wood,j*w/13,.53,.17,w/13-.025,.77,.16);
        }
        for(const s of [-1,0,1]){
          const x=s*(w*.5-.13);
          box(o,masonry?0xcbac8e:bark,x,high*.5,.18,.255,high,.376);
          for(const y of [.21,high-.25])box(o,oak,x,y,.19,.39,.255,.433);
        }
        for(const s of [-1,1]){
          const x=s*w*.251,y=high-.883;
          if(i===0||s===1){
            const col=sky?indigo:l.clock>340?0x6993bc:0xffe2a1;
            box(o,bark,x,y-.438,.17,1.66,1.58,.164);
            for(const j of [-1,1])for(const m of [-1,1])
              box(o,key==='hall'?(m===j?ice:brass):col,x+j*.326,y-.43+m*.316,.269,.552,.556,.078);
            ball(o,sky?0x756ba0:col,x,y+.16,.196,.677,.66,.1);
            arch(o,x,y+.142,.243,.745,masonry?cream:oak);
            box(o,oak,x,y-1.24,.24,1.93,.146,.49);
            mesh(o,ring,brass,x,y+.2,.346,.283,.283,.283);
            if(!masonry)for(const edge of [-1,1]){
              const xx=x+edge*.862;
              for(let fold=0;fold<3;fold++){
                const dx=fold*.085*edge;
                ball(o,c,xx+dx,y-.13,.365,.106,.83,.108).rotation.z=.116*edge;
              }
              box(o,brass,xx+.169*edge,y-.749,.424,.337,.091,.162);
            }
            box(o,brass,x,y+.19,.34,.166,.168,.064).rotation.z=.785;
          }else{
            box(o,c,x,high-1.2,.157,1.55,1.92,.09);
            wheel(o,x,high-1.1,.24,.49);
            for(const s of [-1,1])box(o,brass,x+.648*s,high-1.2,.207,.03,1.82,.02);
          }
        }
        lantern(o,0,high-.82,.49);
        T.bakeScenery(o);
      }
      return ()=>{for(const {o,a} of walls)o.visible=cos(a-T.bearing)>-.21;};
    }
    function station(o,id,m,updates){
      const f=node(o);
      const when=(obj,fn)=>updates.push(t=>{obj.visible=!!fn(t);});
      function pantry(c){
        box(f,bark,0,1.11,0,1.82,2.23,.792);
        for(const x of [-.4,.4])for(const y of [.58,1.19,1.8]){
          box(f,oak,x,y,.46,.743,.511,.2);
          box(f,dark,x,y,.574,.54,.13,.034);
          box(f,c,x,y-.153,.596,.34,.09,.03);
        }
        ball(f,c,0,2.29,0,.31,.296,.165);
      }
      switch(id){
        case 'knead':{
          table(f);prop(f,'RollingPin',-.05,.8,-.32,.83);
          const dough=ball(o,cream,-.15,.944,.16,.33,.18,.26);
          updates.push(t=>{dough.visible=m.step<3;dough.scale.y=.122+m.step*.081+.019*sin(4*t);});break;
        }
        case 'flour':case 'grain':case 'root':case 'fuel':case 'cool':{
          const c={flour:milk,grain:brass,root:oak,fuel:iron,cool:ice}[id];
          bin(f,c);
          if(id!=='cool')for(let i=0;i<8;i++)ball(f,i%3?c:id==='fuel'?dark:cream,
            .37*sin(i*5),.79+i*.018,.37*cos(i*5),.156,.14,.177);
          if(id==='cool')hoop(f,milk,.777,.397);
          if(id==='flour'){
            for(let i=0;i<9;i++){
              const puff=ball(o,milk,0,0,0,.22);
              updates.push(t=>{
                puff.visible=h.smoke>0;if(!puff.visible)return;
                const a=(t*.55+i*.17)%1;
                puff.position.set(.32+.97*sin(i*2)*a,.74+a*1.63,cos(i)*a);
                puff.scale.setScalar((.15+.26*a)*min(h.smoke,1)*sin(a*PI));
              });
            }
          }
          break;
        }
        case 'ore':{
          box(f,bark,0,.221,0,1.39,.403,1.01);
          for(const s of [-1,1])box(f,oak,0,.377,.447*s,1.484,.175,.161);
          for(const i of [0,1]){
            const ore=mesh(o,k.stone,i?iron:stone,i*.644-.332,.5,0,.237+i*.103,.207+i*.132,.247);
            updates.push(()=>ore.position.y=h.ore===i+1?.795:.507);
          }
          break;
        }
        case 'oven':case 'blast':{
          box(f,0xa75136,0,1,-.24,1.97,2,1.15);
          box(f,bark,0,2,-.24,2.14,.197,1.29);
          box(f,0x93452b,.18,2.58,-.34,.92,1.065,.872);
          box(f,dark,0,.89,.38,1.36,1.38,.15);
          for(const x of [-.76,.76])box(f,stone,x,.48,.44,.24,.98,.42);
          arch(f,0,.91,.476,.76,0xd1986a);
          box(f,iron,0,.4,.47,1.596,.166,.65);
          const flame=forgeFire(o,0,.49);flame.position.y=.5;
          updates.push(t=>{flame.scale.y=.36+h.heat*1.52+.091*sin(14*t);});
          if(id==='blast')for(let i=0;i<3;i++)box(f,i===1?red:oak,-.73,.16+i*.12,.87,.61,.128,.712).rotation.x=.11;
          break;
        }
        case 'tray':
          table(f);prop(f,'Plate',0,.79,0,1.1);prop(f,'Cup',-.59,.8,-.29,.75);
          when(prop(o,'PropBread',0,.88,0,.83),()=>m.step>=3&&h.heat<.42);break;
        case 'letters':
          table(f);for(let i=0;i<3;i++)prop(f,'PropLetter',.37*i-.39,.81+i*.042,0,.74).rotation.y=i*.36;break;
        case 'leaf':case 'sun':pantry(id==='leaf'?red:brass);break;
        case 'bag':
          ball(f,teal,0,.631,0,.68,.69,.594);pole(f,cream,0,1.08,0,.5,.23);pole(f,bark,0,1.202,0,.38,.035);
          prop(f,'PropLetter',.03,.616,.577,.75).rotation.x=1.37;break;
        case 'nest':case 'feed':{
          if(id==='nest'){
            prop(f,'Nest',0,.04,0,1.38);
            for(const x of [-.175,.175])when(ball(o,milk,x,.34,0,.137,.211,.137),()=>!m.finished);
            when(prop(o,'Duck',0,.24,0,.54),()=>m.finished);
          }else{
            prop(f,'Basket',0,0,0,1.06);
            for(let i=0;i<7;i++)ball(f,brass,sin(i*3)*.55,.063,.66+cos(i)*.19,.055);
          }
          const hen=prop(o,'Duck',.69,0,.07,.91);
          when(hen,()=>id==='nest'?!m.step:!!m.step);updates.push(t=>hen.rotation.x=.29*max(0,sin(5*t)));break;
        }
        case 'cellar':case 'crypt':case 'tower':case 'balcony':case 'outlet':{
          const open=()=>id==='cellar'||(id==='crypt'?m.extra&4||j.done(5):id==='tower'?m.extra&2||j.done(5):
            id==='balcony'?m.finished:h.water);
          if(id!=='cellar'){
            box(f,bark,0,.93,-.341,1.61,1.82,.469);
            arch(f,0,1.51,-.1,.796,cream);
            for(const s of [-1,1])box(f,stone,s*.798,.75,-.09,.233,1.55,.47);
            box(f,id==='crypt'?blue:brass,0,1.26,-.086,.422,.422,.21).rotation.z=.785;
            when(box(o,iron,0,.78,.11,1.59,.18,.21),()=>!open());
          }
          for(let i=0;i<4;i++)box(f,i%2?oak:wood,0,.08+i*.106,.66-i*.234,1.55,.154,.303);
          when(box(o,cream,0,.51,0,.853,.05,.24),open);break;
        }
        case 'store':prop(f,'Crate',0,0,0,1.4);when(prop(o,'Nut',0,.84,0,.8),()=>m.extra);break;
        case 'bed':case 'pair':
          box(f,bark,0,.407,0,1.95,.277,1.51);box(f,cream,0,.646,0,1.91,.252,1.48);
          box(f,wood,0,.71,-.702,2.04,1.38,.18);box(f,id==='bed'?red:teal,0,.756,.246,1.93,.164,.956);
          ball(f,milk,0,.807,-.382,.675,.159,.227);
          if(id==='pair'){slipper(f,-.27,.947);const a=node(o);slipper(a,.27,.947);when(a,()=>m.finished);}
          break;
        case 'shoe':{
          box(f,wood,0,.064,0,1.29,.106,.88);
          const a=node(o,0,.116,0);slipper(a,0,0);when(a,()=>!h.cargo);break;
        }
        case 'gong':case 'lamp':case 'lens':case 'case':
          table(f);
          if(id==='gong')bell(f,brass,0,1.96,0);
          else if(id==='lamp'){
            pole(f,wood,0,1.15,0,.11,.82);
            mesh(f,taper,brass,0,1.71,0,.529,.46,.529);
            when(ball(o,milk,0,1.42,0,.254),()=>!m.step);
          }else if(id==='lens'){
            ball(f,0xdf7a2a,0,1.104,0,.353,.415,.341);
            mesh(f,ring,brass,0,1.259,.442,.495,.495,.495);
            when(prop(o,'Butterfly',0,1.27,.41,.65),()=>m.step&&h.blink||m.finished);
          }else{
            ['Trout','Butterfly','Mushroom','Posy'].forEach((id,i)=>when(prop(o,id,0,.925,0,.98),()=>m.extra===i));
          }break;
        case 'tank':{
          box(f,wood,0,.349,0,1.82,.662,1.197);box(f,teal,0,1.153,-.45,1.81,1.07,.166);
          box(f,ice,0,.675,0,1.82,.098,1.19);box(f,brass,0,1.662,0,1.86,.092,1.21);
          for(const x of [-.84,.84])pole(f,oak,x,1.17,.508,.049,1.05);
          const fish=prop(o,'Trout',0,1.134,0,.86);
          updates.push(t=>{fish.position.x=.324*sin(t*2);fish.position.y=1.05+.148*cos(t*(h.blink?6:2));fish.rotation.y=1.39*cos(t*2);});
          break;
        }
        case 'glass':case 'globe':case 'valve':{
          pole(f,stone,0,.34,0,.55,.68);pole(f,brass,0,.681,0,.637,.113);
          const a=wheel(o,0,1.52,0,.754,id==='valve'?red:brass);
          if(id==='globe'){
            ball(a,indigo,0,0,0,.581);
            for(const r of [-.68,.68])mesh(a,ring,brass,0,0,0,.669,.669,.669).rotation.x=r;
            ball(a,cream,0,.746,0,.132);
          }else if(id==='glass'){
            for(let i=0;i<3;i++)ball(a,[red,brass,blue][i],.452*sin(i*PI*2/3),.452*cos(i*PI*2/3),0,.247,.246,.111);
          }
          T.bakeScenery(a);
          updates.push(t=>{a.rotation.z=id==='valve'?(h.water?t*1.64:0):m.step*PI*2/3;});
          break;
        }
        case 'rope':case 'right':case 'left':{
          for(const s of [-1,1])box(f,bark,s*.76,1.33,0,.18,2.69,.28);
          box(f,wood,0,2.61,0,1.86,.275,.378);
          const b=bell(o,id==='right'?0x90b1bb:brass,0,2.52,0);
          if(id==='rope'){
            pole(b,cream,0,-1.56,0,.043,.97);
            mesh(b,ring,brass,0,-1.996,0,.198,.198,.198);
          }
          T.bakeScenery(b);
          const cue=ball(o,milk,0,2.857,0,.156);
          when(cue,()=>id==='rope'?m.step===2:h.reply<2&&((l.clock<240)!==!!h.reply)===(id==='left'));
          updates.push(t=>b.rotation.z=.238*h.echo*sin(t*7));break;
        }
        case 'base':
          pole(f,indigo,0,.28,0,.66,.56);hoop(f,brass,.57,.63);
          when(ball(o,cream,0,.76,0,.293),()=>h.reply===2||m.extra&2);break;
        case 'hammer':{
          pole(f,bark,0,.346,0,.579,.692);hoop(f,iron,.55,.586);
          box(f,iron,0,.92,0,1.503,.437,.892);
          [iron,red,0xff8d21,milk].forEach((c,i)=>when(box(o,c,0,1.221,0,1.17,.162,.282),
            ()=>(!m.step?0:h.heat>1.01?3:h.heat>=.46?2:1)===i));break;
        }
        case 'blue':case 'gold':bookcase(f,id==='blue'?blue:brass);break;
        case 'passage':
          bookcase(f,indigo);updates.push(()=>f.position.z=m.extra?-.885:0);break;
        case 'read':
          table(f);box(f,indigo,0,.831,0,1.479,.094,.849);
          for(let i=0;i<3;i++)for(const col of [blue,brass]){
            const dot=box(o,col,.423*(i-1),.94,0,.248,.137,.248);
            dot.rotation.y=.785;
            updates.push(t=>{
              dot.visible=((i===1)!==j.night())===(col===brass);
              dot.position.y=h.blink?1.52+.09*sin(t*4+i):.94;
              dot.scale.setScalar(h.library>i?1.42:1);});
          }break;
      }
      T.bakeScenery(f);
    }
    function build(r){
      const root=node(interior),m=h.posOf(r),updates=r.key==='sky'?[]:[shell(root,r.key)];
      for(const a of r.uses)station(node(root,a.x,0,a.z),a.roomAct,m,updates);
      T.exhibitsView(game,k,r,root,updates,{wheel,table,arch,lantern});
      if(r.host){
        const model=prop(root,r.host,0,0,0,.94),get=id=>model.getObjectByName(r.host+id);
        const head=get('Head'),legs=[get('LegL'),get('LegR')],arms=[get('ArmL'),get('ArmR')];
        updates.push(t=>{
          const a=h.person,step=sin(a.stride)*min(1,a.speed),alarm=h.alarm>0;
          model.position.set(a.x,.041*abs(step),a.z);model.rotation.y=a.yaw;
          head.rotation.y=alarm?0:.27*sin(t*1.23);
          head.rotation.x=.064*cos(t*2)+(r.key==='inn'&&!alarm?.29:.03);
          for(let i=0;i<2;i++){
            legs[i].rotation.x=(i?1:-1)*step*.51;
            arms[i].rotation.x=(alarm?-1.04:a.working?-.97+.31*sin(5*t):-.13)+(i?-1:1)*step*.42;
          }
        });
      }
      if(r.key==='hall'){
        const light=node(root);
        for(const i of [-1,0,1]){
          const pane=ball(light,[blue,brass,red][i+1],i*.69,.065,-.62,.298,.006,1.298);
          pane.castShadow=false;pane.material=pane.material.clone();pane.material.transparent=true;pane.material.opacity=.39;
        }
        updates.push(()=>{light.rotation.y=.49*cos(l.clock*PI/240);light.position.x=1.2*sin(l.clock*PI/240);});
      }
      return {root,updates};
    }
    const interior=new G.Scene(),cache=new Map();
    // A soft falloff frames the cutaway in the spare space on tall phones.
    function backdrop(){
      const bg=document.createElement('canvas');bg.width=bg.height=128;
      const brush=bg.getContext('2d'),gradient=brush.createRadialGradient(64,55,9,64,64,88);
      gradient.addColorStop(0,'#805c53');gradient.addColorStop(.48,'#354753');gradient.addColorStop(1,'#132330');
      brush.fillStyle=gradient;brush.fillRect(0,0,128,128);
      const tex=new G.CanvasTexture(bg);tex.encoding=G.sRGBEncoding;return tex;
    }
    const hemi=new G.HemisphereLight(0xfff4dc,0xffac93,.83),sun=new G.DirectionalLight(0xffedcb,1.08);
    const honeyLight=new G.Color(0xffbf7b),cloudLight=new G.Color(0xc6d8f5);
    sun.position.set(-3.7,7.9,3.54);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7,near:.5,far:21});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(512,512);
    sun.shadow.bias=-.00075;sun.shadow.normalBias=.032;sun.shadow.radius=2;
    interior.add(hemi,sun);
    const hand=node(interior),goods={};
    for(const [id,c] of [['red',red],['gold',brass]]){
      const o=goods[id]=node(hand);
      box(o,cream,0,0,0,.591,.361,.073);
      ball(o,c,0,0,.049,.124,.119,.067);
    }
    goods.shoe=node(hand);slipper(goods.shoe,0,0);
    goods.root=ball(hand,oak,0,0,0,.176);
    goods.grain=ball(hand,brass,0,0,0,.167,.113,.243);
    const wave=hoop(interior,cream,0,1),heroLight=node(interior);
    for(let i=0;i<5;i++)box(heroLight,brass,cos(i*1.257)*.674,0,sin(i*1.257)*.674,.109,.167,.109).rotation.z=.72;
    T.bakeScenery(heroLight);
    let current;
    function draw(renderer,cam,hero,t,aspect,zoom){
      const r=h.active;
      if(!interior.background)interior.background=backdrop();
      if(!cache.has(r))cache.set(r,build(r));
      const item=cache.get(r);
      if(current!==item){
        if(current)current.root.visible=false;
        current=item;current.root.visible=true;
      }
      for(const fn of item.updates)fn(t);
      const dim=r.key==='gallery'&&h.memo.gallery.step;
      const late=T.smooth(298,392,l.clock)*(1-T.smooth(461,480,l.clock));
      const wet=(game.street?.rain??l.rain)*(1-late);
      sun.color.setHex(0xffedcb).lerp(cloudLight,wet*.53).lerp(honeyLight,late*.8);
      hemi.color.setHex(0xfff4dc).lerp(cloudLight,late*.45+wet*.36);
      hemi.intensity=dim?.341:.664-.055*late+.052*wet;
      sun.intensity=dim?.462:.814-.21*wet-.13*late+.012*late*sin(t*4.7);
      hand.visible=!!h.cargo;
      if(hand.visible){
        for(const id in goods)goods[id].visible=id===h.cargo;
        hand.position.set(g.x+.78*sin(g.yaw),1.161+.043*sin(t*5),g.z+.78*cos(g.yaw));hand.rotation.y=g.yaw;
      }
      wave.visible=h.echo>0;
      if(wave.visible){
        wave.position.set(g.x,.12,g.z);
        wave.scale.setScalar(.53+2.56*((2.4-h.echo)%.8));
      }
      heroLight.visible=h.spark>0;heroLight.position.set(g.x,1.85+.17*cos(h.spark*6),g.z);heroLight.rotation.y=t*3;
      const yaw=T.bearing||0,side=abs(sin(yaw*2));
      // Frame all four worktops by default. Follow the goose only after a pinch in.
      const half=max(4.78,4.99/max(.29,aspect))*(1+side*.18)*min(1.29,zoom);
      const d=half/Math.tan(cam.fov*PI/360);
      const track=T.clamp((1-zoom)*2.39,0,.78),x=g.x*track,z=g.z*track;
      cam.position.set(x+sin(yaw)*d*.67,.73+d*.742,z+cos(yaw)*d*.67);
      cam.aspect=aspect;cam.lookAt(x,.73,z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
      const visible=hero.visible;hero.visible=!h.hidden;hero.updateMatrixWorld(true);
      interior.children.push(hero);
      try{renderer.render(interior,cam);}
      finally{interior.children.pop();hero.visible=visible;}
    }
    // The same lamp and brass sill mark an entrance, from the village to the
    // distant stops. Distant buildings never instantiate their interiors.
    const views=[];
    function zone(p,build,range=22){
      let root,animate;
      views.push(t=>{
        const show=abs(g.x-p.x)<range&&abs(g.z-p.z)<range;
        if(!root&&show){
          root=node(scene,p.x,game.map.floor(p.x,p.z),p.z);
          animate=build(root);
        }
        if(root)root.visible=show;
        if(show&&animate)animate(t);
      });
    }
    for(const d of h.doors)zone(d,o=>{
      const base=node(o),c=shades[d.key];
      if(d.key==='library'){
        // A submerged archive under the old observatory, entered through the bank.
        box(base,stone,0,.097,-.743,2.79,.292,1.66);
        for(const s of [-1,1]){
          box(base,indigo,s*1.154,.69,-.774,.38,1.32,1.62);
          box(base,0xc8b2a1,s*1.154,1.33,-.774,.53,.216,1.66);
          pole(base,brass,s*1.154,1.689,-1.24,.144,.699);
          ball(base,ice,s*1.154,2.102,-1.24,.238);
        }
        for(let i=0;i<5;i++)box(base,i%2?indigo:iron,0,.14+.076*i,-1.39+i*.23,1.979,.095,.22);
        arch(base,0,1.25,-1.323,1.141,stone);
        wheel(base,0,1.929,-1.34,.396);
      }
      if(d.key==='inn'){
        pole(base,brass,.01,3.84,-.194,.82,.213).rotation.x=PI/2;
        pole(base,indigo,.01,3.84,-.052,.741,.112).rotation.x=PI/2;
        ball(base,brass,.01,3.84,.038,.469,.471,.056);
        ball(base,indigo,.18,3.957,.062,.414,.416,.068);
      }
      box(base,oak,0,.051,0,1.59,.108,.796);
      box(base,c,0,.118,0,1.48,.045,.71);
      for(const s of [-1,1])box(base,brass,s*.602,.145,0,.043,.032,.67);
      box(base,cream,0,.152,0,.223,.028,.223).rotation.y=.785;
      pole(base,bark,-.875,.685,-.24,.069,1.47);lantern(base,-.875,1.47,-.24);
      T.bakeScenery(base);
      if(d.key!=='hall')return;
      const flock=Array.from({length:4},()=>{const a=T.liveAnimal('pigeon');o.add(a);return a;});
      const guests=[prop(o,'Post',-1.32,0,1.54,.9),prop(o,'Gran',1.42,0,1.41,.89)];
      let away=-20;
      return t=>{
        if(g.honk>.3&&T.dist(d,g)<8&&t-away>13)away=t;
        const a=T.clamp((t-away)/12,0,1),fly=min(1,sin(a*PI)*3.2);
        for(let i=0;i<flock.length;i++){
          const m=flock[i],s=i%2?1:-1;
          m.position.set(s*(.85+.58*i+4.1*fly),fly*(3+i*.42),2.4+.85*sin(i*4)+1.4*fly);
          m.rotation.y=s*(1.4+sin(t*.85+i));T.animalPose(m,t+.17*i,fly,max(0,sin(t*3+i))*(1-fly));
        }
        const event=j.done(5)&&(abs(l.clock-77)<22||abs(l.clock-319)<23);
        guests.forEach((a,i)=>{
          a.visible=event;a.rotation.y=i?2.48:-2.48;
          a.position.y=.14*max(0,sin(4*t+i));
        });
      };
    });
    zone(h.ivy,o=>{
      box(o,stone,0,.09,0,1.78,.22,.91);
      const leaves=node(o);
      for(let i=0;i<18;i++)ball(leaves,i%2?teal:leaf,sin(i*3.74)*.75,.27+i*.086,-.21,.197,.234,.134).rotation.z=sin(i)*.7;
      T.bakeScenery(leaves);wheel(o,0,1.04,-.41,.66,blue);
      return ()=>leaves.scale.y=h.memo.hall.extra&1?.19:1;
    });
    zone(h.hatch,o=>{
      for(let i=0;i<5;i++)box(o,wood,0,.091,.281*i-.56,1.62,.18,.258);
      for(const s of [-1,1])box(o,iron,s*.55,.191,0,.13,.08,1.42);
      mesh(o,ring,brass,0,.249,.497,.142,.142,.142);
      T.bakeScenery(o);
    });
    zone(j.points.furnace,o=>{
      const actor=prop(o,'Farmer',0,0,0,.91),load=prop(actor,'Crate',0,.84,.531,.68);
      const gear=wheel(o,-1.61,.671,-.692,.642,iron);
      const left=actor.getObjectByName('FarmerLegL'),right=actor.getObjectByName('FarmerLegR');
      const arm=actor.getObjectByName('FarmerArmL'),other=actor.getObjectByName('FarmerArmR');
      return t=>{
        const shift=l.clock<356||j.done(4),u=t%18;
        const a=T.smooth(0,6,u)-T.smooth(8,14,u),walk=(u<6||u>8&&u<14)&&shift;
        load.visible=u<6.73&&shift;actor.position.x=shift?-6+3.97*a:-6;
        actor.position.z=2.37;
        const turn=T.smooth(5.8,7.88,u)-T.smooth(13.92,16.43,u);
        actor.rotation.y=!shift?-.75:1.57+PI*turn;
        left.rotation.x=walk?.49*sin(12.57*a)*min(1,12*a,12*(1-a)):0;right.rotation.x=-left.rotation.x;
        arm.rotation.x=other.rotation.x=load.visible?-1.31:-.27;
        if(h.water||j.done(4))gear.rotation.z=t*(h.water?1.5:.69);
      };
    });
    for(const a of h.stops)zone(a,o=>{
      const f=node(o);let part;
      switch(a.roomAct){
        case 'orchard':
          bin(f,cream);for(const s of [-1,1])box(f,bark,s*.625,.88,0,.138,1.84,.166);
          box(f,oak,0,1.71,0,1.65,.193,.239);
          for(let i=-1;i<2;i++)prop(f,'Apple',i*.29,.79,.156,.75);
          part=wheel(o,0,1.785,0,.461);part.rotation.x=1.2;break;
        case 'stamp':
          table(f,red);prop(f,'PropLetter',0,.813,0,.86);
          for(const s of [-1,1])box(f,bark,s*.78,1.14,-.4,.157,2.28,.243);
          box(f,red,0,2.16,0,2.02,.192,1.32).rotation.x=.18;
          part=pole(o,red,0,1.26,0,.174,.523);break;
        case 'tide':
          for(let i=0;i<5;i++)box(f,oak,0,.128,.297*i-.554,1.87,.181,.28);
          for(const s of [-1,1])pole(f,bark,s*.855,.36,-.452,.113,.85);
          prop(f,'Basket',0,.251,0,1.13);part=prop(o,'Trout',0,.58,0,.91);break;
        case 'fold':
          for(const s of [-1,1])box(f,stone,s*.669,.38,0,.48,.79,.66);
          box(f,oak,0,.88,0,1.94,.18,.423);
          part=mesh(o,taper,brass,0,1.169,0,.371,1.56,.377);part.rotation.z=1.47;break;
        case 'wheel':
          for(const s of [-1,1])box(f,0xad5238,s*.751,.62,-.68,.478,1.37,.69);
          box(f,iron,0,1.37,-.68,2.04,.24,.86);
          part=wheel(o,0,.823,0,.834,oak);break;
        case 'perch':
          pole(f,wood,0,.96,0,.109,1.98);
          box(f,oak,0,1.71,0,.888,.924,.872);
          for(const s of [-1,1])box(f,teal,s*.28,2.26,0,.809,.122,1.21).rotation.z=-s*.61;
          pole(f,dark,0,1.76,.451,.186,.043).rotation.x=PI/2;
          part=T.liveAnimal('magpie');o.add(part);break;
        case 'fire':
          bin(f,iron);part=forgeFire(o,0,0);part.position.y=.81;break;
        case 'moonpool':
          pole(f,indigo,0,.149,0,1.13,.347);pole(f,ice,0,.34,0,1.082,.047);
          hoop(f,brass,.36,1.083);part=wheel(o,0,.38,0,.785);part.rotation.x=PI/2;break;
      }
      T.bakeScenery(f);
      return t=>{
        const u=min(1,a.glow);
        switch(a.i){
          case 0:case 7:if(u||h.veil&&a.i===7)part.rotation.z=t*1.6;break;
          case 1:part.position.y=1.26-.174*u*abs(sin(a.glow*3));break;
          case 2:part.position.y=.65+u*abs(sin(t*4))*.59;part.rotation.x=u*sin(t*4);break;
          case 3:part.rotation.z=1.47+.38*u*sin(t*3);break;
          case 4:if(h.water)part.rotation.z=t*1.32;break;
          case 5:part.position.set(0,2.54+u*1.43,.06);T.animalPose(part,t,u,0,u);break;
          case 6:part.scale.y=.87+.12*sin(13*t)+u*.54;break;
        }
      };
    });
    return {draw,outside(t){for(const fn of views)fn(t);}};
  };
})(globalThis.Trail,THREE);
