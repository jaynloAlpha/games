// Gallery installations, the sleeper car and two private spaces. Reuse
// the room camera, cutaway walls and input so zoom and touch agree.
(function(T,G){
  'use strict';
  const {cos,sin,PI,min,max,abs}=Math;
  const brass=0xe8b044,cream=0xffedca,mint=0x5fb197,sky=0x80cbe3,teal=0x246e6c,
    oak=0xc07b42,walnut=0x753e2e,ivy=0x648836,plum=0x785480,ink=0x34384e,
    red=0xc44433,indigo=0x3c4776,slate=0x716776;
  const enamel=[teal,ivy,mint,oak,plum,red];
  T.exhibitsView=function(game,k,r,root,updates,helpers){
    const {node,box,pole,ball,prop,mesh,hoop,taper,ring}=k;
    const {wheel,table,arch,lantern}=helpers;
    const {rooms:h,notebook:b,sagas:a}=game;
    const f=node(root),key=r.key;
    function dome(o,c,w,height){
      const glass=box(o,c,0,.77+height*.5,0,w,height,1.18);
      glass.material=glass.material.clone();glass.castShadow=false;
      glass.material.transparent=true;glass.material.opacity=.25;glass.material.depthWrite=false;
      for(const s of [-1,1])for(const d of [-1,1])pole(o,brass,s*w*.49,.76+height*.5,d*.546,.047,height);
      box(o,brass,0,.76+height,0,w+.14,.127,1.28);
    }
    function stand(o,c,w){
      box(o,walnut,0,.346,0,w,.654,1.21);
      box(o,c,0,.39,.611,w-.156,.462,.056);
      box(o,brass,0,.394,.66,.202,.206,.047).rotation.z=.785;
      box(o,oak,0,.702,0,w+.11,.135,1.276);
    }
    function icon(o,i){
      switch(i){
        case 0:prop(o,'Trout',0,.08,0,.71);break;
        case 1:prop(o,'Butterfly',0,0,0,.762);break;
        case 2:prop(o,'Posy',0,0,0,.63);break;
        case 3:prop(o,'Bell',0,.05,0,.669);break;
        case 4:for(let j=-1;j<=1;j++)mesh(o,taper,j?plum:sky,j*.17,.18,0,.123,j?.43:.68,.155).rotation.z=-j*.44;break;
        case 5:prop(o,'PropHat',0,0,0,.8);break;
      }
    }
    function door(q,i){
      const o=node(f,q.x,0,q.z),c=i===undefined?teal:enamel[i];
      box(o,walnut,0,.738,-.225,1.49,1.5,.407);
      ball(o,c,0,1.49,-.114,.712,.756,.195);
      arch(o,0,1.477,-.109,.77,cream);
      for(let j=0;j<6;j++)box(o,c,(j-2.5)*.225,.717,.026,.203,1.411,.066);
      for(const s of [-1,1])box(o,cream,.76*s,.772,-.109,.181,1.594,.31);
      box(o,oak,0,.096,.239,1.74,.196,.771);
      ball(o,brass,.458,.836,.142,.102);
      if(i!==undefined)icon(node(o,0,1.49,.139),i);
      else mesh(o,ring,brass,0,1.678,.143,.334,.334,.334);
    }
    for(const q of r.uses){
      if(q.roomAct==='museum'||q.roomAct.startsWith('below'))door(q);
      if(q.roomAct.startsWith('wing'))door(q,Number(q.roomAct[4]));
    }
    if(key==='foyer'){
      for(const sign of [-1,1]){
        const row=node(f,sign*2.15,0,2.453);
        box(row,teal,0,.328,0,1.53,.634,.468);
        for(let j=0;j<5;j++)ball(row,ivy,j*.265-.531,.727,.047*cos(j),.237,.226,.221);
      }
    }
    if(r.wing!==undefined){
      const i=r.wing,c=enamel[i];
      for(const [n,x] of [-3.12,3.12].entries()){
        const o=node(f,x,0,.78);
        pole(o,walnut,0,.389,0,.525,.769);pole(o,brass,0,.818,0,.634,.091);
        pole(o,c,0,.897,0,.526,.096);
        for(const s of [-1,1])box(o,cream,0,.957,s*.113,.343,.048,.086).rotation.y=(n?1:-1)*s*.68;
      }
      const selectors=[],alive=node(root,0,0,-1.87);
      let list=[],last=-1;
      updates.push(t=>{
        // Re-check on entry, even when a record was beaten in the same slot.
        if(last<0||t-last>.9||t<last){list=b.exhibits(i);last=t;}
        for(const [j,m] of selectors.entries())m.visible=list.length>j;
      });
      if(i===0||i===1){
        for(const j of [-1,0,1]){
          const o=node(f,j*2.436,0,-1.87);
          stand(o,j?teal:indigo,2.25);dome(o,i?mint:j?sky:teal,2.24,1.57);
          for(let n=0;n<5;n++){
            const x=.771*cos(n*2);
            ball(o,i?ivy:slate,x,.842,.283*sin(n),.241,.141,.194);
            ball(o,i?mint:ivy,x,1.041,.287*sin(n),.094,.34,.066).rotation.z=.4*n;
          }
          const moving=node(alive,j*2.43,0,0);
          const obj=i?null:prop(moving,'Trout',0,0,0,.82),coats=obj&&game.troutCoats(obj);
          const insects=new Map();
          let previous,live;
          updates.push(t=>{
            const sample=list[(b.showcase[i]+j+list.length)%list.length];
            moving.visible=!!sample&&(j===0||list.length>(j>0?2:1));
            if(!moving.visible)return;
            const u=t*1.33+j;
            if(sample.key!==previous){
              previous=sample.key;
              if(i){
                const species=sample.key.startsWith('bug-')?sample.key.slice(4):T.wildlife.bugs[sample.key.slice(-1)%4]||'tiger';
                if(!insects.has(species)){
                  const bug=T.liveAnimal(species);insects.set(species,bug);moving.add(bug);
                }
                if(live)live.visible=false;
                live=insects.get(species);live.visible=true;
              }else{
                const shade=Number(sample.key.split('-')[1]);
                for(const paint of coats)paint(shade>=0&&shade<7?shade:0);
              }
            }
            const actor=i?live:obj;
            actor.position.set(.51*sin(u),1.396+.179*sin(u*1.74),.203*cos(u));
            actor.rotation.y=1.364*cos(u);
            if(i)T.animalPose(actor,t+j,1);
            else actor.scale.setScalar(min(1.34,.66+(sample.amount||22)*.008));
          });
        }
      }else{
        for(let n=0;n<5;n++){
          const x=[0,-1.56,1.56,-3.123,3.123][n],o=node(f,x,0,-1.87);
          stand(o,c,1.444);
          if(i===3){
            for(const sign of [-1,1])pole(o,cream,sign*.462,1.315,-.441,.11,1.12);
            arch(o,0,1.808,-.44,.461,brass);
          }
          const sample=node(alive,x,.83,0);
          selectors.push(sample);
          if(i===2){
            mesh(sample,taper,oak,0,.176,0,.327,.373,.324).rotation.z=PI;
            prop(sample,n%2?'Lily':'Posy',0,.36,0,1.21);
          }else if(i===4){
            for(let m=-1;m<=1;m++)mesh(sample,taper,[mint,plum,sky,brass,teal][(m+n+5)%5],
              .247*m,.352,0,.179,m?.744:1.127,.217).rotation.z=-m*.431;
          }else prop(sample,(i===3?['Bell','Clock','Nut','PropLetter','Cup']:['PropHat','Apple','Pie','PropBread','Camera'])[n],0,.12,0,.884);
          T.bakeScenery(sample);
          updates.push(t=>{
            if(i===5)sample.rotation.z=.104*sin(t*4+n);
            else sample.rotation.y=.39*cos(t*1.24+n)+b.showcase[i]*.746;
          });
        }
      }
    }
    if(key==='coach'){
      [-1,1].forEach(s=>{
        const o=node(f,s*3.425,0,-1.27);
        box(o,walnut,0,.31,0,1.608,.61,1.36);
        box(o,teal,0,.682,0,1.639,.257,1.364);
        box(o,teal,0,1.146,-.584,1.654,1.24,.239);
      });
      const riders=new Map();
      const ticket=node(f,-3.22,0,.97);table(ticket);prop(ticket,'PropLetter',0,.844,0,1.183);
      const dial=node(f,-2.25,0,-2.18);stand(dial,red,1.19);
      const pointer=wheel(root,-2.25,1.349,-2.18,.503,brass);
      const needle=box(root,red,-2.25,1.349,-2.034,.131,.92,.117);
      prop(f,'Crate',3.17,0,1.13,1.34);prop(f,'PropLetter',3.15,.946,1.13,.76);
      pole(f,walnut,1.75,1.21,-2.27,.103,2.437);prop(f,'Bell',1.75,1.868,-2.22,.98);
      mesh(f,ring,brass,1.75,1.2,-1.914,.239,.239,.239);
      // Passing trees, tunnel blinds and station lamps are visible through the
      // panorama at the rear of the carriage, without streaming the whole valley.
      box(f,ink,0,2.11,-3.04,8.751,2.21,.31);
      const windows=[];
      for(let i=0;i<4;i++){
        const x=(i-1.5)*2.091;
        box(f,sky,x,2.162,-2.86,1.89,1.626,.154);
        box(f,ivy,x,1.652,-2.761,1.89,.571,.061);
        const scenery=node(root,x,1.513,-2.674);
        pole(scenery,walnut,0,.277,0,.061,.614);
        ball(scenery,i%2?teal:ivy,0,.738,0,.341,.507,.107);
        const blind=box(root,ink,x,2.138,-2.503,1.94,1.765,.081);
        const lamp=ball(root,cream,x,3.098,-2.687,.094);windows.push({x,scenery,blind,lamp});
      }
      updates.push(t=>{
        const q=a.coach;if(!q)return;
        needle.rotation.z=pointer.rotation.z=q.to*PI*.53;
        const id=a.riders[q.from];
        if(!riders.has(id)){
          const rider=prop(root,id,3.38,.534,-1.21,.838);
          for(const side of ['L','R']){
            const leg=rider.getObjectByName(id+'Leg'+side);if(leg)leg.rotation.x=-1.4;
          }
          riders.set(id,rider);
        }
        for(const [name,model] of riders){
          model.visible=name===id;model.rotation.z=q.age&&q.age<9?.041*sin(t*7.2):0;
        }
        for(const [i,w] of windows.entries()){
          w.scenery.position.x=w.x+.587*sin(3.94*q.age+i);
          w.blind.visible=q.age>3.17&&q.age<5.42;
          w.lamp.visible=q.to===i;
        }
      });
    }
    if(key==='sky'){
      // An open-air observatory above the cloud bank.
      box(f,indigo,0,-.275,0,9.12,.523,7.43);
      for(let i=0;i<10;i++)for(let j=0;j<8;j++)
        box(f,(i+j)%2?0x434e85:0x49568b,(i-4.5)*.9,-.064,(j-3.5)*.914,.886,.125,.898);
      for(const d of [-1,1]){
        for(let n=0;n<6;n++){
          const z=n*1.32-3.28;
          pole(f,brass,d*4.318,.254,z,.073,.673);ball(f,cream,d*4.318,.637,z,.105);
          if(n<5)box(f,brass,d*4.318,.534,z+.66,.034,.059,1.32);
        }
        for(let i=0;i<3;i++){
          const x=d*(2.14+i*.882);
          pole(f,indigo,x,.55,-3.328,.225,1.147);
          pole(f,plum,x,1.103,-3.328,.31,.139);
          lantern(f,x,1.517,-3.328);
        }
      }
      for(const r of [1.481,1.55,2.14])hoop(f,brass,.018,r);
      for(let i=0;i<32;i++){
        const u=i*PI/16;
        box(f,i%4?sky:cream,1.84*cos(u),.026,1.84*sin(u),i%4?.125:.43,.036,.055).rotation.y=-u;
      }
      for(let i=0;i<3;i++)box(f,brass,0,-.061-i*.108,3.746+i*.214,1.732,.165,.255);
      const clouds=node(root);
      for(let n=0;n<54;n++){
        const u=n*2.4,h=.427*sin(n*5),x=5.8*sin(u),z=4.924*cos(u);
        ball(clouds,n%2?0x92aad6:0xb6c8ea,x,-1.086+h,z,1.32,1+h*.4,1.19);
      }
      T.bakeScenery(clouds);
      const disk=wheel(root,-2.81,1.647,-.59,.893,brass);
      const halo=node(root,0,1.81,-2.26);
      for(const sign of [-1,1]){
        const arc=mesh(halo,ring,sign<0?sky:brass,0,0,0,1.05,1.05,1.05);
        arc.rotation.x=.927;arc.rotation.y=.54*sign;
        ball(halo,cream,sign*.984,0,0,.126);
      }
      for(const x of [-2.81,2.81,0]){
        const z=x?-.59:-2.26;
        pole(f,indigo,x,.294,z,.879,.597);
        pole(f,brass,x,.681,z,.948,.152);
        if(x>0)for(const sign of [-1,1])for(let i=0;i<5;i++){
          const feather=ball(f,cream,x+sign*(.239+i*.131),1.04+.097*i,z-.139*i,.141,.123,.438);
          feather.rotation.z=sign*.47;feather.rotation.x=.548;
        }
      }
      const comet=ball(root,cream,0,1.69,-2.26,.351);
      const stars=node(root);
      for(let n=0;n<106;n++){
        const u=n*2.399;
        ball(stars,n%4?cream:brass,(5.32+n%11)*sin(u),1.5+1.74*sin(n*7),(4.23+n%8)*cos(u),n%4?.039:.072);
      }
      T.bakeScenery(stars);
      updates.push(t=>{disk.rotation.z=h.star*PI*.35;stars.position.y=.242*sin(t*.72);
        clouds.position.x=.315*sin(.41*t);clouds.position.y=.157*sin(.684*t);
        halo.rotation.z=(h.star-2)*.738+.11*sin(t*1.62);
        comet.position.y=1.825+.168*cos(2*t);comet.scale.setScalar(h.star===2?.453:.183);});
    }
    if(key==='den'){
      for(const side of [-1,1]){
        const o=node(f,side*1.263,0,-2.23);stand(o,indigo,2.23);
        box(o,walnut,0,1.534,-.529,2.245,1.473,.184);
        box(o,brass,0,2.269,-.381,2.28,.083,.644);
        box(o,oak,0,1.496,-.139,2.109,.096,.823);
      }
      const shelf=node(root);
      const tokens=new Map();
      updates.push(()=>{
        for(const m of tokens.values())m.visible=false;
        for(const [i,key] of game.life.slots.entries()){
          if(!key)continue;
          if(!tokens.has(key))tokens.set(key,prop(shelf,game.life.find(key).shape,0,0,0,.611));
          const m=tokens.get(key);m.visible=true;m.position.set((i<3?-1.261:1.261)+(i%3-1)*.645,1.586,-2.234);
        }
      });
      prop(f,'Crate',-3.21,0,1.14,1.241);
      for(let n=-1;n<=1;n++)pole(f,[red,teal,sky][n+1],3.21+n*.422,.271,1.14,.198,.546);
      lantern(f,0,1.712,-2.23);
    }
    T.bakeScenery(f);
  };
})(globalThis.Trail,THREE);
