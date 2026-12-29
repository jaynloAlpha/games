// Props share anchors with the simulation. Changes are readable in the world:
// flags, water, feather dust, ears, plate levels and the lamps themselves.
(function(T){
  'use strict';
  const {sin,cos,min,max,abs,PI}=Math;
  const gold=0xffbf36,wood=0x9f592e,bark=0x5a3127,ivory=0xffefbb,red=0xe54837,
    teal=0x286867,leaf=0x69a147,blue=0x71cefa,white=0xf7fcff,indigo=0x434671;
  T.roadView=function(scene,game,kit,part){
    const {ball,node,box,pole,cord,hoop,mesh,stone,prop,build}=kit;
    const g=game.goose,r=game.trip.road,cache=new Map();
    function glow(m){
      m.material=m.material.clone();
      m.material.emissive.copy(m.material.color);m.material.emissiveIntensity=.72;
      return m;
    }
    function add(o,key,size=1){
      const m=build(key,0);o.add(m);m.scale.multiplyScalar(size);return m;
    }
    function stump(o,h,r){
      pole(o,bark,0,h*.44,0,r*1.05,h*.9);
      pole(o,wood,0,h*.5,0,r,h);pole(o,0xe8b367,0,h,0,r*.85,.052);
      hoop(o,wood,h+.029,r*.54);
    }
    function flower(o,c){
      const head=node(o,0,.79,0);
      pole(o,leaf,0,.38,0,.054,.76);
      for(const d of [-1,1])ball(o,leaf,d*.24,.33,0,.369,.064,.15).rotation.z=.5*d;
      for(let j=0;j<9;j++){
        const a=j*.6981,m=node(head);m.rotation.y=a;
        ball(m,j%2?c:ivory,0,0,.39,.185,.096,.341).rotation.x=-.29;
      }
      ball(head,gold,0,.099,0,.32,.15,.32);
      return head;
    }
    function flame(o){
      const m=node(o,0,.41,0);
      prop(m,'HearthFire',0,.04,0,.93);
      for(const d of [-1,0,1]){
        glow(ball(m,0xff5510,d*.177,.31,.025,.149,d?.341:.521,.162)).rotation.z=.31*d;
        glow(ball(m,gold,d*.139,.27,.127,.094,d?.171:.342,.102));
      }
      return m;
    }
    function buildPart(root,q,s,j){
      const o=node(root),m=node(o),k=q.type;
      const shine=glow(ball(o,gold,0,.075,0,.11));
      let animate=()=>{};
      if(['poppy','lily','iris','bud'].includes(k)){
        const head=flower(m,k==='poppy'?red:k==='lily'?gold:k==='bud'?0xf37c98:0x9172ef);
        const bee=node(m);
        ball(bee,bark,0,0,0,.145,.126,.174);ball(bee,gold,0,0,.044,.148,.127,.091);
        for(const d of [-1,1])ball(bee,white,d*.126,.139,0,.115,.037,.144);
        animate=t=>{
          head.rotation.z=sin(t*1.85+j)*.12;
          head.scale.setScalar(q.on?1:k==='iris'||k==='bud'?.47:.85);
          bee.visible=q.on||s.carry===q;
          bee.position.set(.52*sin(3*t+j),1.35+.15*cos(5*t),.53*cos(3*t+j));
        };
      }
      if(k==='spring'){
        const bubbles=Array.from({length:9},(_,i)=>{
          const a=2.4*i,d=.16+.089*i;
          return ball(m,i%3?0x9ce9ea:0xecffff,d*cos(a),.018,d*sin(a),.04);
        });
        animate=t=>bubbles.forEach((bead,i)=>{
          const u=(t*.72+i*.39)%1;
          bead.position.y=.013+.076*sin(u*PI);
          bead.scale.setScalar((.039+.016*(i%3))*sin(u*PI));
        });
      }
      if(k==='mill'){
        const mill=add(m,'fan',.69),blades=mill.userData.fan;
        for(const sign of [-1,1])box(m,gold,.03+sign*.035,2.796+sign*.098,0,.41,.12,.118).rotation.z=-sign*.61;
        pole(m,wood,-.33,2.43,0,.035,.92);
        box(m,gold,-.16,2.798,0,.34,.3,.086);
        animate=t=>{blades.rotation.z=q.dir?-q.dir*t*2.66:sin(t)*.07;};
      }
      if(k==='letter'){
        const envelope=node(m,0,.26,0);
        box(envelope,ivory,0,.019,0,.924,.131,.655);
        for(const d of [-1,1])cord(envelope,[d*.434,.09,-.27],[0,.09,.08],.025,wood);
        ball(envelope,red,0,.11,.081,.119,.042,.119);
        animate=t=>{m.visible=!s.done;envelope.position.y=.125+(s.dest?.082:0)*sin(5*t);envelope.rotation.z=s.dest?.08*sin(t*3):0;};
      }
      if(k==='post'){
        pole(m,wood,0,.38,0,.074,.8);
        box(m,red,0,.879,0,.74,.58,.52);box(m,bark,0,.956,.273,.55,.11,.046);
        box(m,ivory,0,1.21,0,.837,.113,.619);hoop(m,gold,.07,.579);
        const flag=node(m,.43,1.01,0);
        box(flag,bark,0,.319,0,.051,.761,.081);game.weave.panel(flag,.13,.632,0,.26,.19,gold);
        animate=()=>flag.rotation.z=s.done?0:-1.41;
      }
      if(k==='peg'){
        stump(m,.426,.286);hoop(m,red,.32,.306);
        cord(m,[0,.46,0],[0,.77,0],.039,wood);
        box(m,red,.146,.689,0,.281,.13,.054);
      }
      if(k==='plate'){
        pole(m,bark,0,.052,0,1.02,.163);
        const tray=pole(m,0xc68c44,0,.192,0,.93,.14);
        hoop(m,gold,.274,.817);pole(m,teal,0,.49,-.94,.089,1.03);
        const dots=[];
        for(let i=0;i<3;i++){
          const y=.48+i*.26;
          ball(m,i===1?gold:bark,0,y,-.891,.156,.129,.107);
          dots.push(glow(ball(m,i===2?red:gold,0,y,-.825,.11)));
        }
        animate=()=>{dots.forEach((d,i)=>d.visible=(s.done?2:q.mass)>i);tray.position.y=.21-.04*(q.mass||0);};
      }
      if(k==='gourd')add(m,'ball',.71);
      if(k==='weight'){
        mesh(m,stone,0x637482,0,.33,0,.49,.49,.49);
        for(const x of [-.109,.109])ball(m,ivory,x,.41,.371,.065);
        hoop(m,gold,.68,.152).rotation.x=0;
      }
      if(k==='pen'){
        prop(m,'Hay',0,.05,-1.28,.74);
        for(let i=-2;i<=2;i++){
          const x=i*1.26;
          pole(m,wood,x,.31,-1.09,.091,.71);
          if(i<2)box(m,ivory,x+.63,.51,-1.09,1.26,.13,.13);
        }
      }
      if(k==='grass'){
        for(let i=0;i<11;i++){
          const a=i*2.4;
          ball(m,i%2?0x96b24e:0xb6bc51,.68*cos(a),.054,.68*sin(a),.35,.097,.326);
        }
        ball(m,0xa4b444,0,.041,0,.81,.061,.79);
        const flag=node(m,0,.64,-.956);
        game.weave.panel(flag,.22,.265,0,.44,.275,gold);
        pole(flag,wood,0,0,0,.034,.956);
        animate=()=>{flag.visible=q.on;};
      }
      if(k==='sheep'||k==='duck'){
        const key=k==='duck'?'Duck':'Sheep';
        const pet=prop(m,key,0,0,0,k==='duck'?1.26:.91);
        const feet=[0,1,2,3].map(i=>pet.getObjectByName(key+'Foot'+i));
        const head=pet.getObjectByName(key+'Head');
        if(k==='sheep'&&j===2){
          for(const d of [-1,1])ball(head,teal,d*.243,.051,.02,.105,.17,.14);
          hoop(head,teal,.036,.239).rotation.x=0;
        }
        if(k==='sheep'&&j===1)hoop(pet,red,.55,.307).position.z=.196;
        animate=t=>{
          const walk=abs(q.x-(q.lastX??q.x))+abs(q.z-(q.lastZ??q.z))>.0001;
          q.lastX=q.x;q.lastZ=q.z;
          const beat=walk?sin(q.stride||0):0;
          m.rotation.y=q.yaw||0;m.position.y=.06*abs(beat);if(head)head.rotation.x=.14*sin(t*2);
          feet.forEach((f,i)=>{if(f)f.rotation.x=(i===1||i===2?-1:1)*beat*.51;});
        };
      }
      if(k==='nest'){
        // A brood in a woven rush nest, with room for the returning duck.
        ball(m,0xb78147,0,.054,0,.93,.106,.76);
        for(let i=0;i<23;i++){
          const a=i*PI*2/23;
          ball(m,i%2?0xe7ba60:0xc38942,.78*sin(a),.151+.026*sin(8*a),.62*cos(a),.24,.086,.089).rotation.y=a;
        }
        for(const side of [-1,1]){
          const chick=T.duckCoat(prop(m,'Duck',side*.422,.142,-.21,.74),side===1?1:2);
          chick.rotation.y=side*-.75;
        }
      }
      if(k==='fox'){
        ball(m,0xd95e28,0,.263,0,.73,.314,.484);
        ball(m,0xec7831,-.24,.49,.21,.415,.367,.35);
        ball(m,ivory,-.24,.402,.52,.199,.118,.149);
        ball(m,bark,-.24,.439,.66,.057);
        const eyes=[];
        for(const d of [-1,1]){
          ball(m,0xd95e28,-.24+.26*d,.76,.15,.129,.243,.101).rotation.z=-d*.4;
          eyes.push(ball(m,bark,-.24+.168*d,.535,.555,.055,.018,.043));
        }
        ball(m,0xde6d24,.39,.24,.49,.44,.19,.22);
        ball(m,ivory,.047,.24,.487,.24,.176,.215);
        animate=t=>{
          const wake=T.smooth(0,.34,q.pulse);
          for(const eye of eyes)eye.scale.y=.014+.066*wake;
          m.scale.y=1+.04*sin(3*t)+.46*wake;
          m.rotation.y=wake*T.clamp((q.x-g.x)*.53,-.65,.65)*-1;
        };
      }
      if(k==='owl'){
        stump(m,.54,.357);
        ball(m,wood,0,.976,0,.412,.486,.354);ball(m,bark,0,1.231,0,.435,.286,.368);
        const eyes=[];
        for(const d of [-1,1]){
          ball(m,wood,d*.277,1.471,0,.117,.208,.116).rotation.z=-d*.47;
          ball(m,ivory,d*.173,1.259,.293,.187,.174,.084);
          eyes.push(ball(m,bark,d*.173,1.257,.368,.068,.079,.033));
        }
        ball(m,gold,0,1.103,.386,.071,.099,.084);
        animate=()=>{eyes.forEach(a=>a.scale.y=q.pulse?.092:.011);m.position.y=q.pulse*.267;};
      }
      if(k==='hat'){
        pole(m,red,0,.169,0,.416,.347);pole(m,ivory,0,.097,0,.504,.137);ball(m,ivory,0,.405,0,.124);
      }
      if(k==='bell')add(m,'chime',.89);
      if(k==='stump'){stump(m,1.47,.411);prop(m,'Mushroom',.326,0,.27,1.29);}
      if(k==='hearth'||k==='ember'||k==='ice'){
        pole(m,0x585661,0,.187,0,.544,.367);
        hoop(m,gold,.373,.522);pole(m,bark,0,.39,0,.493,.081);
        const fire=flame(m),ice=mesh(m,stone,0x8edffa,0,.852,0,.574,.82,.541);
        ice.material=ice.material.clone();ice.material.transparent=true;ice.material.opacity=.76;
        if(k==='ice')prop(m,'Lantern',0,.229,0,.479);
        animate=t=>{fire.visible=q.on;fire.scale.y=1+.16*sin(8*t);ice.visible=k==='ice'&&!q.on;};
      }
      if(k==='pine'){
        const tree=prop(m,'TreeFir',0,-.13,0,1);
        kit.canopy(tree,6);
        animate=()=>{m.rotation.z=r.tree===q?.23*r.impact*sin(r.impact*23):0;};
      }
      if(k==='snow'){
        const snow=ball(m,white,0,0,0,1);
        animate=()=>{m.visible=!!s.progress&&!s.done;snow.scale.setScalar(s.radius);snow.position.y=s.radius;};
      }
      if(k==='scarf'){
        const man=node(m);ball(man,white,0,.63,0,.71);ball(man,white,0,1.53,0,.51);
        ball(man,0xff822d,0,1.52,.493,.079,.075,.215);
        for(const d of [-1,1]){
          ball(man,bark,.164*d,1.647,.464,.053);
          cord(man,[.52*d,.84,0],[1.05*d,1.2,0],.043,bark);
        }
        const scarf=hoop(m,red,.13,.526);scarf.scale.z=.86;
        const tail=game.weave.panel(m,.39,1.15,.48,.213,.62,red,'stripe');
        const snowBase=ball(m,white,0,.075,0,.629,.354,.576);
        animate=()=>{
          man.visible=s.done;snowBase.visible=!s.done;
          scarf.position.y=s.done?1.187:.286;
          tail.position.y=s.done?1.17:.28;tail.rotation.set(s.done?-.35:-1.47,-.29,0);
        };
      }
      if(k==='star'){
        pole(m,indigo,0,.116,0,.54,.24);hoop(m,gold,.248,.48);
        const star=node(m,0,.44,0);
        for(let i=0;i<5;i++){
          const a=i*PI*.4;
          glow(ball(star,gold,.188*sin(a),0,.188*cos(a),.159,.14,.296)).rotation.y=a;
        }
        animate=t=>{star.position.y=q.on?.62+.063*sin(t*3+j):.264;star.rotation.y=t*.59;
          star.scale.setScalar(q.on?1:.55);star.visible=q.on;};
      }
      if(['robin','finch','bluebird'].includes(k)){
        const h=[.64,1.12,.84][j];stump(m,h,.356);
        const bird=T.liveAnimal(T.wildlife.chorus[j]);m.add(bird);
        bird.scale.multiplyScalar(1.46);hoop(m,[red,gold,blue][j],h-.136,.377);
        animate=t=>{
          const singing=sin(PI*q.pulse/.62);
          bird.position.y=h+.036+singing*.38;bird.rotation.y=.31*sin(2*t+j);
          T.animalPose(bird,t+j*.27,singing*.79,0,singing);
        };
      }
      if(k==='repeat'){stump(m,.33,.487);prop(m,'Bell',0,.341,0,.778);}
      return t=>{
        const carried=s.carry===q&&[5,9].includes(s.k);
        if(carried){
          const head=part('Head');head.updateWorldMatrix(true,false);
          o.position.set(0,-.28,.635).applyMatrix4(head.matrixWorld);
        }else{
          const shelf=k==='hat'?.47:k==='gourd'||k==='weight'?.183:0;
          const height=q.at?k==='hat'?1.335:.205:shelf;
          o.position.set(q.x,T.floor(q.x,q.z)+height,q.z);
        }
        if(o.userData.beak!==carried){
          o.userData.beak=carried;o.traverse(m=>carried?m.layers.enable(1):m.layers.disable(1));
        }
        shine.visible=q.on&&['mill','plate','poppy','lily','iris','robin','bluebird','finch'].includes(k);
        shine.position.y=k==='mill'?2.35:1.21;
        animate(t);
      };
    }
    // Leave the approach open. Everything at the back of a clearing is
    // seated on the bank, including the ends of rails on uneven ground.
    function surroundings(root,o,s){
      const {p,k}=s,rand=T.wild.random(k,144,35),updates=[];
      const y=(x,z)=>T.land(p.x+x,p.z+z)-o.position.y;
      function put(name,x,z,size=1,angle=0,dy=0){
        const base=name==='Lily'?T.floor(p.x+x,p.z+z)-o.position.y:y(x,z);
        const m=prop(o,name,x,base+dy,z,size);m.rotation.y=angle;return m;
      }
      function rock(x,z,r,moss=true){
        const h=y(x,z);
        mesh(o,stone,0x827e78,x,h-.085,z,r,.794*r,.86*r).rotation.y=rand()*PI;
        if(moss)ball(o,k===6?white:0x87a344,x,h+.41*r,z,.74*r,.25*r,.63*r);
      }
      function rails(x,z,angle,n){
        let last;
        for(let j=0;j<=n;j++){
          const a=x+1.56*cos(angle)*j,b=z+1.56*sin(angle)*j,h=y(a,b);
          pole(o,wood,a,h+.37,b,.078,.97);pole(o,0xe6aa67,a,h+.868,b,.079,.029);
          if(last)for(const dy of [.31,.675])cord(o,[last[0],last[1]+dy,last[2]],[a,h+dy,b],.052,0xb87141);
          last=[a,h,b];
        }
      }
      function garden(x,z,c,n){
        for(let i=0;i<n;i++){
          const angle=2.4*i,r=.94*Math.sqrt(rand());
          const a=x+r*cos(angle),b=z+r*sin(angle),h=y(a,b);
          const bush=node(o,a,h,b);bush.rotation.y=angle;
          for(const d of [-1,1])ball(bush,leaf,.126*d,.112,0,.212,.058,.112).rotation.z=d*.57;
          const head=node(bush,0,.193+rand()*.208,0);
          for(let j=0;j<5;j++)ball(head,i%3?c:ivory,.096*cos(1.257*j),0,.096*sin(1.257*j),.073,.061,.074);
          ball(head,gold,0,.044,0,.067);
        }
      }
      function stall(x,z,c){
        const arbor=node(o,x,y(x,z),z);
        for(const d of [-1,1]){
          pole(arbor,bark,1.15*d,.946,0,.083,2.38);
          pole(arbor,wood,1.15*d,.347,.491,.073,.863);
        }
        box(arbor,wood,0,.759,.21,2.72,.181,.94);
        box(arbor,bark,0,1.95,0,2.65,.16,.16);
        for(let j=-4;j<=4;j++){
          const hue=j%2?ivory:c;
          box(arbor,hue,j*.332,2.18,.17,.342,.109,1.52).rotation.x=.31;
          box(arbor,hue,j*.332,1.844,.881,.337,.274,.073);
          ball(arbor,hue,j*.332,1.719,.881,.169,.106,.042);
        }
        return arbor;
      }
      function hive(x,z){
        const b=node(o,x,y(x,z),z);
        for(let j=0;j<6;j++)pole(b,j%2?0xe89a32:0xfac85a,0,.133+j*.19,0,.55-.009*j*j,.216);
        ball(b,bark,0,.521,.5,.125,.137,.054);
        box(b,wood,0,.34,.514,.434,.07,.219);
      }
      function log(x,z,dx,dz,r){
        const a=[x,y(x,z)+r*.58,z],b=[x+dx,y(x+dx,z+dz)+r*.58,z+dz];
        cord(o,a,b,r,wood);cord(o,a,[b[0]+dx*.019,b[1],b[2]+dz*.019],r*.807,0xd9a467);
      }
      if(k===0){
        rails(-4.58,-2.98,-.28,2);rails(1.48,-3.94,.21,2);
        hive(3.58,-2.92);hive(4.62,-2.16);put('Basket',-3.92,-2.55);
        garden(-2.43,-.58,red,16);garden(2.43,-.58,gold,16);garden(.28,-2.93,0xf2a0b3,9);
        put('Planter',-3.38,-2.51,.76);put('Hedge',4.7,-3.5,.55);
      }
      if(k===1){
        // A wind sorting dock. Continuous wood grain, brass runners, sacks
        // tied to the loading posts and a raised outgoing mail flag.
        const counter=stall(0,-4.27,red);
        prop(counter,'Parcel',-.68,.85,.23,1.14);prop(counter,'PropLetter',.45,.855,.3,1.52);
        put('Crate',-2.61,-4.18,.94);put('Parcel',-1.76,-3.96,1.12);
        put('MailboxRoot',2.71,-4.23,.87,-.23);
        box(o,bark,0,-.098,0,6.61,.229,6.64);
        for(let j=-9;j<=9;j++){
          const z=j*.342;
          box(o,[0xbd7547,0xc28854,0xcf8d57,0xaf6c41][(j+9)%4],0,.024,z,6.52,.069,.334);
          const u=rand()*5-2.5;
          box(o,0x975e38,u,.058,z+.043,.81,.009,.019);
          for(const sign of [-1,1])pole(o,bark,sign*3.01,.065,z,.024,.013);
        }
        for(const d of [-1,1])box(o,bark,d*3.24,.052,0,.116,.126,6.53);
        for(let j=-2;j<=2;j++){
          box(o,0xe5ab5e,j*1.28,.061,0,.043,.013,6.48);
          box(o,0xe5ab5e,0,.067,j*1.28,6.48,.012,.042);
        }
        for(let j=-1;j<=1;j++)box(o,wood,j*.562,.013,3.73,.539,.096,1.04).rotation.x=.056;
        rails(-4.26,-2.54,1.48,2);rails(4.01,-1.04,1.55,2);
        garden(3.96,2.56,gold,7);
      }
      if(k===2){
        put('Lily',-1.18,-3.14,.79,.16,.016);put('Lily',.9,-2.49,.7,-.16,.018);
        for(let j=-3;j<=3;j++){
          const a=j*.42;
          rock(sin(a)*2.76,-2.77-1.81*cos(a),.373+rand()*.36);
        }
        for(const d of [-1,1]){
          put('Rush',d*2.45,-3.26,1.39,.16);
          put('Rush',d*2.73,-2.39,1.11,-.19);rock(d*2.7,-1.69,.38);
          garden(d*2.53,.85,0xad9aff,7);
        }
        put('Rod',3.53,-1.45,.9,.66);put('Basket',3.78,-1.77,.89);
      }
      if(k===3){
        rails(-4.1,-3.39,1.74,3);rails(4.19,-3.37,1.38,3);
        for(const d of [-1,1]){
          put('Hay',3.14*d,-2.56,.91,d*.37);
          put('Hedge',4.84*d,-2.62,.58);
          garden(d*4.18,1.29,ivory,8);
        }
        put('Milk',2.73,-3.77,1.25);put('Tub',3.51,-3.64,.87);
      }
      if(k===4){
        // A cooling race leaves the headgate and spills into a stone sump.
        for(const d of [-1,1]){
          box(o,bark,d*.622,.042,1.34,.149,.209,5.18);
          for(let j=0;j<10;j++)box(o,j%3?0x857771:0x705e56,d*.74,.109,-.927+.51*j,.264,.317,.466);
          pole(o,bark,d*.644,.301,-1.06,.105,.976);
        }
        box(o,wood,0,.71,-1.04,1.63,.156,.214);
        box(o,0x278498,0,.034,1.33,1.19,.106,5.09);
        const ripples=node(root,p.x,o.position.y+.094,p.z);
        for(let j=0;j<14;j++)ball(ripples,j%2?0x8fdeda:0x56bec2,.28*sin(j*2.5),0,0,.22,.009,.028);
        updates.push(t=>ripples.children.forEach((m,i)=>m.position.z=-1.09+((.37*i+t*.76)%4.97)));
        for(let j=0;j<7;j++)rock(1.12*cos(j*.523),3.85+.44*sin(j*.523),.29,false);
        const forge=node(o,-3.5,y(-3.5,-2.23),-2.23);
        box(forge,0x624a41,0,.86,0,1.94,1.95,1.21);
        for(let j=0;j<8;j++)box(forge,j%2?0x9a5642:0xab694a,.12,1.93+j*.217,0,.75,.187,.74);
        box(forge,bark,0,1.93,0,2.19,.177,1.49);
        for(const d of [-1,1])box(forge,0x9f6552,d*.757,.734,.683,.319,1.526,.41);
        box(forge,0x3f312c,0,.69,.641,1.23,1.24,.267);prop(forge,'HearthFire',0,.48,.844,1.17);
        for(let j=0;j<5;j++)rock(2.08+j*.579,-2.66+.14*j,.61+rand()*.36,false);
        put('Crate',-4.73,-.21,.71);put('Tub',4.25,-.63,.83);
      }
      if(k===5){
        rails(-4.6,-3.19,-.148,2);rails(1.5,-3.72,.175,2);
        log(-4.97,-.27,.44,2.68,.26);log(4.7,-.44,-.33,2.54,.32);
        for(const d of [-1,1]){
          put('Hedge',3.08*d,-3.46,.66);
          garden(d*4.11,-.83,0xac8cff,8);put('Mushroom',d*3.49,-.62,1.29);
        }
        put('Basket',-2.7,2.21,1.31);put('Fleece',-2.7,2.21,.89,0,.25);
      }
      if(k===6){
        for(let j=0;j<9;j++)rock(-4.01+j,-3.83+.59*cos(.67*j),.56+rand()*.48);
        rails(3.85,-2.91,1.21,2);put('Lantern',3.68,-2.58,.86);
        for(let j=0;j<6;j++)ball(o,white,-3.34+.49*cos(j),.094,-1+.71*sin(j),.61,.27,.47);
        // A second drift under the scarf shows where the new snowball belongs.
        for(let j=0;j<4;j++)ball(o,white,2.83+.36*cos(j),.043,.94+.41*sin(j),.49,.19,.421);
      }
      if(k===7){
        // Weathered observatory, bronze sight on the meridian.
        pole(o,0x786e71,0,-.094,0,3.19,.228);
        pole(o,0x89848a,0,.019,0,2.97,.082);
        hoop(o,0xc49252,.064,2.86);hoop(o,0xc49252,.066,1.23);
        for(let j=0;j<32;j++){
          const a=j*PI/16;
          box(o,j%4?ivory:gold,2.63*sin(a),.068,2.63*cos(a),.034,.01,j%4?.153:.328).rotation.y=a;
        }
        for(const d of [-1,1]){
          put('Hedge',d*3.82,-1.64,.61);garden(d*3.08,-1.84,0x837df9,13);
          rock(d*2.08,-3.18,.51);
        }
        const scope=node(o,0,.83,-4.02);
        for(const d of [-1,1])cord(scope,[0,.47,0],[d*.51,-.74,.26],.064,wood);
        cord(scope,[0,.46,0],[0,-.75,-.47],.064,wood);
        cord(scope,[.33,.17,.41],[-.81,1.19,-.61],.169,bark);
        cord(scope,[-.61,.99,-.44],[-.92,1.29,-.71],.231,gold);
      }
      if(k===8){
        for(const d of [-1,1]){
          rails(d*1.71,-1.67,d>0?-.21:PI+.21,2);
          put('Hay',d*3.74,-1.13,.66,.27);garden(d*3.29,.37,ivory,9);
          for(const offset of [-.35,0,.35])box(o,wood,d*2.34+offset,.009,.52,.331,.077,1.47);
        }
        const mast=node(o,0,0,-2.27);pole(mast,wood,0,.97,0,.073,2.08);
        for(let j=0;j<5;j++)box(mast,j%2?ivory:red,.118+.184*j,1.972-.038*j,0,.192,.437-.046*j,.097);
        put('Basket',.69,-2.14,.92);
      }
      if(k===9){
        const table=stall(0,-3.05,leaf);
        for(let j=-2;j<=2;j++)prop(table,j%2?'Pear':'Apple',j*.389,.876,.22,.91);
        put('Crate',-2.12,-3.33,.77,-.22);put('Basket',2.26,-3.21,1.26);
        // Low produce trays leave the aisle open for carrying either weight.
        for(const d of [-1,1]){
          for(let k=-2;k<=2;k++)box(o,k%2?wood:0xbc7849,1.23*d+.254*k,.074,1.62,.247,.183,1.23);
          for(const side of [-1,1])box(o,bark,1.23*d+.63*side,.134,1.62,.07,.238,1.29);
        }
        for(const d of [-1,1]){
          put('Planter',d*3.61,-1.46,.86);
          box(o,bark,d*1.31,.062,-.96,2.52,.1,.198);
          garden(d*3.62,-.84,gold,7);
        }
        const balance=node(root,p.x,o.position.y+.56,p.z-1.37);
        pole(o,bark,0,.32,-1.37,.119,.619);box(balance,wood,0,0,0,2.76,.099,.14);
        ball(balance,gold,0,0,0,.164);
        updates.push(()=>balance.rotation.z=s.done?0:((s.parts[0].mass||0)-(s.parts[1].mass||0))*.106);
      }
      if(k===10){
        for(const d of [-1,1]){
          log(d*3.74,-2.57,-d*1.85,-.46,.286);
          put('Hedge',d*3.13,-1.44,.67);garden(d*3.3,.477,red,10);
          put('Nest',d*3.38,-.32,.41);rock(d*1.14,-2.43,.62);
        }
        put('Hollow',.32,-4,.72);put('Mushroom',.75,1.92,.86);
      }
      if(k===11){
        for(let j=0;j<6;j++)rock(.77*cos(j*.63),-.39-.43*sin(j*.63),.43+rand()*.35);
        put('Hollow',.06,-.84,.58,0);
        for(const d of [-1,1]){
          put('Hedge',d*4.12,.16,.61);
          put('Verge',d*4.33,1.78,1.34);
          garden(d*3.88,2.64,ivory,6);
          put('Mushroom',1.22*d,-1.57,.93);
          put('Hedge',1.12*d,-2.18,.79);
        }
        // Two lines of webbed prints lead toward the brood. They stop
        // short of the sleeping fox so there is room to choose a route.
        for(const d of [-1,1])for(let i=0;i<5;i++){
          const x=d*(3.07-i*.33),z=1.28+.107*(i%2)+.17*sin(i*.69);
          for(let j=-1;j<=1;j++)ball(o,0xb88942,x+.044,y(x,z)+.014,z+j*.041,.081,.017,.032).rotation.y=-.52*j;
        }
      }
      T.bakeScenery(o);
      return t=>{for(const fn of updates)fn(t);};
    }
    function buildSite(s){
      const root=node(scene),p=s.p;
      const fixed=node(root,p.x,T.floor(p.x,p.z),p.z);
      const detail=surroundings(root,fixed,s);
      if(s.k===7)for(const [i,a] of s.parts.entries()){
        const b=s.parts[(i+1)%5];
        cord(fixed,[a.x-p.x,.064,a.z-p.z],[b.x-p.x,.064,b.z-p.z],.039,ivory);
      }
      const paint=s.parts.map((q,j)=>buildPart(root,q,s,j));
      const markers=[];
      if(s.k===10)for(let j=0;j<4;j++)markers.push(glow(ball(fixed,gold,(j-1.5)*.28,.159,2.818,.113)));
      root.traverse(m=>m.layers.set(2));
      return {root,s,paint(t){
        detail(t);paint.forEach(draw=>draw(t));
        markers.forEach((m,i)=>m.visible=s.done||i<s.progress);
      }};
    }
    const effects=node(scene),tail=node(part('Tail')),cap=node(part('Head'),0,.232,-.051);
    tail.visible=cap.visible=false;
    for(let j=0;j<3;j++){
      const m=glow(ball(tail,j?0xff8324:gold,(j-1)*.121,.097,0,.115,j===1?.36:.24,.118));m.rotation.z=.25*(j-1);
      ball(cap,white,.094*(j-1),0,.047*sin(j*2.2),.186,.115,.212);
    }
    const flecks=Array.from({length:12},(_,j)=>ball(effects,white,0,0,0,.033+.017*(j%3)));
    const colors=[gold,red,blue,white].map(c=>ball(effects,c,0,0,0,.04));
    for(const m of colors)m.visible=false;
    effects.traverse(m=>{m.layers.enable(1);m.castShadow=false;});
    return (p,t)=>{
      for(const v of cache.values())v.root.visible=false;
      for(const site of game.trip.near){
        if(site.kind!=='riddle'||T.dist(site,p)>36)continue;
        const s=r.state(site);
        let view=cache.get(site);
        if(view&&view.s!==s){scene.remove(view.root);cache.delete(site);view=null;}
        if(!view){view=buildSite(s);cache.set(site,view);}
        view.root.visible=true;view.paint(t);
      }
      const s=r.current,dust=s?.k===0&&s.dust.some(Boolean),water=!dust&&game.trip.roof.y===null&&r.drip&&!game.map.wet(g.x,g.z)?r.drip:0;
      const hot=!!r.heat,cold=!!r.snow;
      effects.visible=!game.trip.flight&&!!(hot||cold||dust||water);
      tail.visible=hot&&effects.visible;cap.visible=cold&&effects.visible;
      if(!effects.visible)return;
      effects.position.set(g.x,game.map.footing(g.x,g.z),g.z);effects.rotation.y=g.yaw;
      tail.position.set(0,.291+.049*sin(14*t),-.291);tail.scale.y=1.06+.19*sin(t*19);
      flecks.forEach((m,i)=>{
        const a=i*2.4+t*1.47,k=(t*1.54+i*.282)%1;
        const flower=dust&&s.dust[i%2];
        m.visible=hot||cold||water>0&&i<2+4*water||!!flower;
        m.material=colors[hot?0:cold?3:water?2:flower?.type==='poppy'?1:0].material;
        if(hot)m.position.set(.24*cos(a),.98+k*.85,-.669-k*.27);
        else if(cold&&r.impact)m.position.set(.878*sin(a),.47+2.66*k,cos(a));
        else if(dust)m.position.set((i%2?1:-1)*(.49+.117*cos(a)),.5+k*.63,.38*sin(a));
        else m.position.set(.62*cos(a),.43+(water?1-k:k)*.75,.56*sin(a));
      });
    };
  };
})(globalThis.Trail);
