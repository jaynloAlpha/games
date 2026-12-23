// Stages are streamed by location. A visit builds a set once, never a
// new set per day, photo, repair or festival replay.
(function(T,G){
  'use strict';
  const {sin,cos,abs,min,max,PI}=Math,{dist,smooth}=T,W=T.wild;
  const oak=0xb77440,dark=0x714134,brass=0xe69d37,ivory=0xffedc1,teal=0x227769,red=0xce4734,leaf=0x77aa41;
  T.returnView=function(scene,game,k,{animal,inhabitant,critters,dyes},mobile){
    const {ball,box,prop,node,pole,cord,mesh,ring}=k;
    const {legacy:w,goose:g,trip:e}=game,f=w.festival;
    const groups=[];
    function zone(where,r,enabled,build){
      let root,update;
      groups.push(t=>{
        const show=dist(where,g)<r&&enabled();
        if(!root&&show){root=node(scene);update=build(root);}
        if(!root)return;
        root.visible=show;
        if(show)update(t);
      });
    }
    function baked(o){T.bakeScenery(o);return o;}
    function ground(parent,p){return node(parent,p.x,game.map.floor(p.x,p.z),p.z);}
    function lamp(o,c,x,y,z,r){
      pole(o,dark,x,y+.055,z,r*.52,2.9*r);
      ball(o,c,x,y,z,r,r*1.21,r);
      for(const d of [-1,1])pole(o,brass,x,y+d*r,z,.61*r,.34*r);
      ball(o,ivory,x-.12*r,y+.16*r,z+.88*r,.41*r,.46*r,.14*r);
    }
    function flower(o,x,y,z,c,r){
      for(let i=0;i<5;i++){
        const a=i*PI*.4;
        ball(o,c,x+r*sin(a),y,z+r*cos(a),r*.78,r*.68,r*.78);
      }
      ball(o,brass,x,y+.034,z,r*.81);
    }
    function visitor(parent,a,key,i,shift=0,cargo){
      const o=node(parent);
      Object.assign(a,{key,shift,cargo});
      const anim=inhabitant(o,a,{i,cheer:0});
      return t=>anim(t);
    }
    zone(W.ways[8],36,()=>true,o=>{
      const p=W.ways[8];
      const hubs=w.winches.map((q,i)=>{
        const stand=node(o,q.x,p.base,q.z),hand=node(stand,0,.89,.04);
        for(const d of [-1,1])pole(stand,dark,.22*d,.51,0,.061,1.02);
        mesh(hand,ring,brass,0,0,.16,.383,.383,.383);
        for(let j=0;j<3;j++)box(hand,oak,0,0,.16,.067,.77,.09).rotation.z=j*PI/3;
        pole(hand,red,0,.34,.28,.071,.32).rotation.x=PI/2;
        return baked(hand);
      });
      const planks=[];
      for(let j=-7;j<=7;j++){
        const x=j*.394,y=w.deckY(x),m=node(o,p.x+x,y,w.deckZ(x));
        box(m,j%3?oak:0xd99958,0,-.073,0,.387,.146,1.55);
        for(const d of [-1,1]){
          pole(m,dark,0,-.18,d*.69,.043,.38);
          if(j%3===0){
            pole(m,dark,0,-.15,d*.76,.061,1.62);
            pole(m,brass,0,.51,d*.76,.076,.11);
          }
          if(j<6&&j%3===0){
            const z=w.deckZ(x+1.182)-w.deckZ(x),h=w.deckY(x+1.182)-y;
            cord(m,[0,.48,d*.76],[1.182,.48+h,d*.76+z],.028,ivory);
          }
        }
        planks.push({m:baked(m),y,j});
      }
      return ()=>{
        hubs.forEach((m,i)=>m.rotation.z=w.bridge?PI*(1+2*w.span):w.half===i?2.86:.53);
        for(const {m,j,y} of planks){
          const u=smooth(0,.56,w.span-.43*(1-abs(j)/7));
          m.visible=u>0;
          if(m.visible){m.position.y=y-1.57*(1-u);m.rotation.z=(1-u)*.27;}
        }
      };
    });
    zone(w.launch,29,()=>w.crane,o=>{
      const base=ground(o,w.launch),pulley=node(base,0,2.5,0);
      for(const d of [-1,1]){
        pole(base,dark,.84*d,1.35,0,.102,2.75);
        cord(base,[d*.84,2.66,0],[d*.84,4.27,-4.47],.041,brass);
        lamp(base,teal,d*.84,2.72,.13,.171);
      }
      box(base,oak,0,2.42,0,2.24,.17,.25);
      mesh(pulley,ring,brass,0,0,.28,.52,.52,.52);
      for(const d of [-1,1])box(pulley,ivory,0,0,.28,.12,.99,.19).rotation.z=d*PI/4;
      return t=>pulley.rotation.z=t*1.34;
    });
    zone(W.ways[7],33,()=>game.stories.basin.visited,o=>{
      const mast=ground(o,w.post);
      pole(mast,dark,0,1.14,0,.092,2.67);
      box(mast,oak,0,2.34,0,1.22,.14,.17);
      const glow=node(mast);
      for(const d of [-1,1])lamp(glow,brass,.46*d,1.82,0,.193);
      baked(glow);
      const residents=w.locals.map((a,i)=>{
        const front=node(o),side=i%2?1:-1;
        const porch=node(front,W.ways[7].x+5.58*side,game.map.floor(a.x,a.z),a.z);
        pole(porch,oak,0,1,0,.055,2.19);
        lamp(porch,i%2?red:teal,0,1.97,0,.23);
        prop(porch,['Bench','Basket','Planter','Crate'][i],-.28*side,0,1.02,.66).rotation.y=-side*PI/2;
        prop(porch,'Posy',0,.14,-.59,.84);
        baked(porch);
        const paint=visitor(front,a,['Gran','Fisher','Kid','Post'][i],2,i%2,['Cup','Rod','Kite','PropLetter'][i]);
        return t=>{front.visible=i<w.settled;if(front.visible)paint(t);};
      });
      return t=>{glow.visible=w.restored;for(const update of residents)update(t);};
    });
    zone(W.ways[6],31,()=>w.brood,o=>{
      const ducks=w.family.map((a,i)=>{
        const branch=node(o),draw=animal(branch,'Duck',i?.54:1.03,i%3);
        return t=>{branch.visible=i<w.brood;if(branch.visible)draw(a,t);};
      });
      return t=>{for(const draw of ducks)draw(t);};
    });
    zone(w.counter,25,()=>w.market,o=>{
      const tray=ground(o,{x:w.counter.x,z:w.counter.z-.39}),buns=node(tray);
      box(tray,teal,0,.62,-.61,1.89,.73,.83);
      box(tray,oak,0,1.02,-.61,2.12,.13,1.02);
      for(const d of [-1,1]){
        pole(tray,dark,d*.93,1.26,-.74,.061,2.63);
        pole(tray,dark,d*.88,.28,-.57,.28,.56).rotation.x=PI/2;
      }
      for(let j=-4;j<=4;j++){
        box(tray,j%2?ivory:teal,j*.251,2.52,-.71,.259,.134,1.44).rotation.x=.19;
        ball(tray,j%2?ivory:teal,j*.251,2.36,-.016,.135,.141,.093);
      }
      prop(tray,'Honey',-.61,1.1,-.61,.79);
      for(let i=0;i<4;i++)ball(buns,0xe6a154,.08+i%2*.448,1.16,-.45-.34*(i>>1),.206,.128,.147);
      baked(buns);
      const seller={x:w.counter.x,z:w.counter.z-1.57,yaw:0,stride:0,react:0};
      const paint=visitor(o,seller,'Kid',0,1,'Honey');
      return t=>{seller.waveMix=dist(w.counter,g)<4?1:0;buns.visible=w.serving;paint(t);};
    });
    zone(w.plaza,31,()=>w.invited,o=>{
      const flag=ground(o,w.flag);
      flag.name='FestivalBell';
      for(const d of [-1,1]){
        pole(flag,dark,.57*d,.94,0,.074,2.1);
        lamp(flag,red,.56*d,2.03,0,.148);
      }
      box(flag,teal,0,1.87,0,1.58,.16,.31);
      prop(flag,'Bell',0,1.28,0,2);
      const garland=node(o);
      const poles=[-5.68,5.68];
      for(const x of poles){
        pole(garland,dark,9+x,2,4.09,.081,4.16);
        ball(garland,brass,9+x,4.21,4.09,.156);
      }
      const top=x=>3.43+.66*(x/5.68)**2;
      for(let j=0;j<16;j++){
        const x=-5.68+j*.71;
        cord(garland,[9+x,top(x),4.09],[9+x+.71,top(x+.71),4.09],.028,ivory);
        if(j%2)lamp(garland,dyes[(j-1)/2],x+9,top(x)-.273,4.09,.224);
        else if(j)box(garland,ivory,x+9,top(x)-.23,4.09,.24,.484,.034).rotation.z=.17*sin(j);
      }
      baked(garland);
      const blooms=node(o);
      for(let j=0;j<24;j++){
        const a=j*PI/12;
        flower(blooms,9+1.37*sin(a),.047,6.35+1.06*cos(a),j%2?ivory:dyes[j%8],.069);
      }
      baked(blooms);
      const wait=node(o),timer=[];
      wait.name='Countdown';
      for(let j=0;j<3;j++)timer.push(ball(wait,ivory,8.66+j*.34,2.69,6.27,.121));
      const guests=w.hosts.map(a=>{
        const branch=node(o),paint=visitor(branch,a,a.key,a.i,0,
          ['Honey','PropLetter','Trout','Bell','Nut','Mushroom','Cup','Posy'][a.i]);
        if(a.i===7){
          // The florist wears a wreath woven from the same flowers as the stage.
          const head=branch.getObjectByName('GardenerHead');
          const cap=branch.getObjectByName('GardenerAccessory');
          if(cap)cap.visible=false;
          const wreath=node(head,0,.316,0);
          for(let i=0;i<12;i++){
            const u=i*PI/6;
            const bunch=node(wreath,.421*sin(u),.012*cos(u*3),.421*cos(u));
            bunch.rotation.set(1.19,u,0,'YXZ');
            flower(bunch,0,0,0,i%2?ivory:dyes[7],.088);
          }
          baked(wreath);
        }
        const pin=node(branch);
        flower(pin,0,0,0,dyes[a.i],.113);pin.rotation.x=1.25;baked(pin);
        return t=>{
          branch.visible=f.roster.includes(a);
          if(!branch.visible)return;
          paint(t);pin.visible=!!(f.decor&(1<<a.i));
          const c=cos(a.yaw),u=sin(a.yaw);
          pin.position.set(a.x+.26*c+.397*u,a.walkMix*.04+1.17,a.z+.397*c-.26*u);
          pin.rotation.order='YXZ';pin.rotation.y=a.yaw;
        };
      });
      const pets=Array.from({length:7},(_,j)=>{
        const flock=j<3,i=flock?j:j-3,branch=node(o);
        const draw=animal(branch,flock?'Sheep':'Duck',flock?.66:i?.5:.86,i%3);
        return t=>{
          branch.visible=i<(flock?f.sheep:f.ducks);
          if(!branch.visible)return;
          const u=f.age-.37*i,k=smooth(.1,3.7,u);
          draw({x:9+(flock?1:-1)*(2.65+i*.74+4.17*(1-k)),z:6.52+.31*sin(i*3.8),
            yaw:(flock?-1:1)*(1.6-1.27*k),stride:k*18,speed:k<.96?1.7:0},t);
        };
      });
      // One tiny board, drawn from the local album. Never fetch outside
      // resources or recursively include a festival print in its own photo.
      const card=node(o,3.67,0,5.61);card.rotation.y=.56;
      for(const d of [-1,1])pole(card,oak,.75*d,.81,0,.065,1.86);
      box(card,dark,0,1.37,0,1.93,1.1,.12);
      const sheet=document.createElement('canvas');sheet.width=384;sheet.height=216;
      const ctx=sheet.getContext('2d'),tex=new G.CanvasTexture(sheet);tex.encoding=G.sRGBEncoding;
      const board=new G.Mesh(new G.PlaneGeometry(1.8,.96),new G.MeshBasicMaterial({map:tex}));
      board.position.set(0,1.37,.07);card.add(board);
      let previous;
      function album(){
        if(previous===w.cards)return;
        previous=w.cards;
        ctx.fillStyle='#bb7848';ctx.fillRect(0,0,384,216);
        for(let j=0;j<2;j++){
          const x=14+184*j,src=w.cards?.[j];
          ctx.fillStyle='#ffefce';ctx.fillRect(x,37,170,149);
          ctx.fillStyle=j?'#d96439':'#66a0ad';ctx.fillRect(x+9,46,152,103);
          ctx.fillStyle='#ffce57';ctx.beginPath();ctx.arc(x+81,81,17,0,2*PI);ctx.fill();
          if(!src)continue;
          const img=new Image();
          img.onload=()=>{if(w.cards?.[j]===src){ctx.drawImage(img,x+9,46,152,103);tex.needsUpdate=true;}};
          img.src=src;
        }
        tex.needsUpdate=true;
      }
      return t=>{
        flag.visible=!f.active;
        card.visible=garland.visible=blooms.visible=wait.visible=f.active;
        if(f.active){
          album();
          for(const update of guests)update(t);
          for(const update of pets)update(t);
          timer.forEach((m,i)=>{
            m.visible=f.count>i*.88||f.flash>0;
            m.scale.setScalar(.121*(1+f.flash*1.86));
          });
          blooms.visible=!f.hold;
        }else for(const child of o.children)child.visible=child===flag;
      };
    });
    zone(game.sites.nest,22,()=>w.invited,o=>{
      const friends=critters.map((key,i)=>{
        const m=node(o),paint=animal(m,key,i===0?1.14:.81);
        return t=>{
          m.visible=e.towns.all[i].stage===2&&e.towns.buddy!==i&&game.home.invite!==i;
          if(!m.visible)return;
          const phase=i*2.4+t*.49;
          const p={x:-12.26+1.48*sin(i*.72-2.54)+.22*sin(phase),z:22.49+1.32*cos(i*.72-2.54)+.27*cos(phase),
            yaw:0,stride:phase*3,speed:.21};
          p.yaw=T.angle(p,dist(p,g)<4?g:game.sites.nest);
          paint(p,t,[0,1,7].includes(i)?1.13+.19*sin(t*3+i):0);
        };
      });
      return t=>{for(const update of friends)update(t);};
    });
    return t=>{for(const update of groups)update(t);};
  };
})(globalThis.Trail,THREE);
