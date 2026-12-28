// Gesture props are attached after the animated hands and bill have moved.
(function(T){
  'use strict';
  const G=THREE,{sin,cos,PI,min,max}=Math;
  T.contactView=function(scene,game,spawn,part,actors,props){
    const {body:b,goose:g,npcs,items,social}=game;
    const sphere=new G.SphereGeometry(1,10,7),cube=new G.BoxGeometry(),up=new G.Vector3(0,1,0);
    const paint=new Map();
    function add(parent,geo,color,x,y,z,w=1,h=w,d=w){
      if(!paint.has(color))paint.set(color,new G.MeshLambertMaterial({color}));
      const q=new G.Mesh(geo,paint.get(color));q.scale.set(w,h,d);
      q.position.set(x,y,z);parent.add(q);q.receiveShadow=true;return q;
    }
    const group=p=>{
      const m=new G.Group();scene.add(m);
      if(p)m.position.set(p.x,T.floor(p.x,p.z),p.z);
      return m;
    };
    const near=q=>T.dist(q,g)<23;
    const pits=b.pits.map(p=>{
      const root=group(p);
      // Drape the lip across the local terrain, including the slope by the mill.
      for(const [size,color,h] of [[1.07,0x9d7449,.019],[1,0x795036,.026],[.77,0xa87a55,.033]]){
        const verts=[0,h,0],idx=[];
        for(let i=0;i<30;i++){
          const r=i*PI/15,k=size*(.91+.13*sin(3*r)+.038*cos(7*r));
          const x=p.w*cos(r)*k,z=p.d*sin(r)*k;
          verts.push(x,T.floor(p.x+x,p.z+z)-root.position.y+h,z);
          idx.push(0,1+(i+1)%30,1+i);
        }
        const geo=new G.BufferGeometry();
        geo.setAttribute('position',new G.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
        add(root,geo,color,0,0,0);
      }
      for(let j=0;j<5;j++)add(root,sphere,0x69462b,.76*p.w*cos(j*.73),.05,p.d*.8*sin(.73*j),.074,.048,.06);
      add(root,sphere,0xd6aa7b,-.25,.044,-.08,.2,.006,.019);
      add(root,sphere,0xe6bb87,-.48,.046,-.019,.053,.005,.014);
      return root;
    });
    const h=b.hatch,frame=group(h),board=new G.Group();
    frame.add(board);
    for(const side of [-1,1]){
      const post=add(frame,cube,0x85522e,side*.927,.58,0,.148,1.26,.17);
      post.castShadow=true;
      add(frame,cube,0xc99453,side*.927,1.21,0,.172,.085,.195);
      const plank=add(board,cube,0xb8793b,0,1.12+side*.099,0,1.87,.169,.116);
      plank.castShadow=true;
      for(const d of [-1,1])add(board,sphere,0x65442f,side*.76,1.12+d*.099,.054,.029);
    }
    const spool=add(board,new G.TorusGeometry(.089,.026,6,14),0xe2b462,0,1.06,.087);
    const cord=add(frame,new G.CylinderGeometry(.021,.023,1,6),0xeac47f,0,0,0);
    const end=add(frame,new G.TorusGeometry(.072,.025,6,12),0xffce78,0,0,0);
    const tip=new G.Vector3(),anchor=new G.Vector3(),dir=new G.Vector3();
    const nests=b.broods.map(q=>{
      const root=group(q);
      add(root,sphere,0x8c5129,0,.054,0,.44,.057,.38);
      for(let j=0;j<3;j++){
        const rim=add(root,new G.TorusGeometry(.385+.03*j,.062,6,16),[0x956331,0xc18b42,0xd7a752][j],0,.081+j*.042,0);
        rim.rotation.x=PI/2+.07*sin(j*2);rim.rotation.y=.052*cos(j*2);
      }
      for(let j=0;j<10;j++){
        const r=j*2.4;
        const straw=add(root,sphere,j%2?0xf8d576:0xc58d38,.41*cos(r),.194,.41*sin(r),.023,.024,.157);
        straw.rotation.set(.23,-r,.3,'YXZ');
      }
      const eggs=[0,1,2].map(i=>add(root,sphere,i?0xffedbf:0xfffae7,.144*cos(i*2.09),.186,.143*sin(i*2.09),.108,.153,.109));
      const chick=spawn(q.i?'Duck':'Hen');chick.scale.multiplyScalar(q.i?.6:.39);chick.userData.hatchScale=chick.scale.clone();chick.visible=false;
      const leaves=new G.Group();root.add(leaves);
      if(q.i===2)for(let i=0;i<8;i++){
        const r=i*2.39;
        add(leaves,sphere,[0xc4a84d,0x949c3d,0xba7540][i%3],.27*cos(r),.31+.053*sin(3*r),.27*sin(r),.12,.04,.324).rotation.set(.28,-r,.2,'YXZ');
      }
      return {root,eggs,chick,q,leaves};
    });
    const skin=['Body','WingL','WingR'].flatMap(name=>{const q=part(name);return [q,...q.children];}).filter(m=>m.isMesh&&m.material?.color);
    const swatches=skin.map(m=>{
      m.material=m.material.clone();return m.material.color.clone();
    });
    const shade=new G.Color(),water=new G.Color(0xb8dbec),gold=new G.Color(0xf3c145),mud=new G.Color(0x94603d);
    const droplets=Array.from({length:13},(_,i)=>add(scene,sphere,i%2?0xbbeafa:0x88cfdf,0,0,0,.034,.055,.034));
    const cargo=[spawn('PropBread'),spawn('Flour'),spawn('PropBread')];
    const brooms=[1,2,4].map(i=>{
      const root=group();
      add(root,new G.CylinderGeometry(.026,.031,1.28,7),0x905129,0,.02,0);
      add(root,new G.CylinderGeometry(.074,.185,.385,9),0xd49738,0,-.65,0,1,1,.58);
      add(root,new G.CylinderGeometry(.1,.11,.08,8),0xaa4821,0,-.52,0,1,1,.73);
      return {root,i};
    });
    const rain=npcs.map(()=>[0,1,2].map(()=>add(scene,sphere,0x78cff1,0,0,0,.032,.068,.032)));
    const damp=[];
    for(const item of Object.values(items)){
      const m=props[item.id];
      m.traverse(o=>{
        if(!o.isMesh||!o.material?.color)return;
        o.material=o.material.clone();damp.push([item,o.material.color,o.material.color.clone()]);
      });
    }
    return function animate(t,dt){
      pits.forEach((root,i)=>root.visible=near(b.pits[i]));
      frame.visible=near(h);
      if(frame.visible){
        const open=game.map.hatch.open?1:b.pull;
        board.position.x+=(open*1.92-board.position.x)*min(1,dt*15);
        board.rotation.z=.048*sin(open*PI);
        spool.position.z=g.z<h.z?-.087:.087;
        anchor.copy(spool.position).applyQuaternion(board.quaternion).add(board.position);
        if(b.grip)tip.set(0,-.065,.48).applyMatrix4(part('Head').matrixWorld).sub(frame.position);
        else tip.copy(anchor).add(dir.set(.03*sin(t*2),-.33,spool.position.z));
        end.position.copy(tip);
        cord.position.lerpVectors(tip,anchor,.5);
        dir.subVectors(tip,anchor);cord.scale.y=dir.length();cord.quaternion.setFromUnitVectors(up,dir.normalize());
      }
      for(const {root,eggs,chick,q,leaves} of nests){
        root.visible=near(q);chick.visible=root.visible&&q.hatched&&!!q.chick;
        leaves.visible=!!q.covered;
        if(!root.visible)continue;
        eggs.forEach((m,i)=>{
          m.visible=!q.hatched;
          m.rotation.z=(i-1)*.31+sin(18*t+i)*q.warm*.42;
          m.position.y=.19+.08*q.warm*max(0,sin(t*14+i));
        });
        if(chick.visible){
          const p=q.chick;
          const age=Math.max(0,game.time-game.almanac.hatch[q.i]);
          chick.scale.copy(chick.userData.hatchScale).multiplyScalar(1+.61*T.smooth(0,1440,age));
          chick.position.set(p.x,T.floor(p.x,p.z)+(p.walk?.058*Math.abs(sin(t*11)):0),p.z);
          chick.rotation.set(.087*sin(t*6),p.yaw,p.walk?.13*sin(t*11):0,'YXZ');
        }
      }
      shade.setRGB(1,1,1).lerp(water,b.water*.56);
      shade.lerp(gold,b.pollen*.67).lerp(mud,b.mud*.7);
      skin.forEach((m,i)=>m.material.color.copy(swatches[i]).multiply(shade));
      for(const [p,color,base] of damp)color.copy(base).multiplyScalar(1-.36*T.clamp((p.wetUntil-t)/5||0,0,1));
      droplets.forEach((m,i)=>{
        const k=(.84-b.shake)*1.6-(i%3)*.09;
        m.visible=b.shake>0&&k>0&&k<1;
        if(m.visible)m.position.set(g.x+(.32+1.67*k)*cos(i*2.4),T.floor(g.x,g.z)+.55+2.6*k-3.14*k*k,g.z+(.32+1.67*k)*sin(i*2.4));
      });
      rain.forEach((drops,i)=>drops.forEach((m,j)=>{
        const n=npcs[i],r=j*2.33,k=(t*1.65+j/3)%1;
        m.visible=actors[i].obj.visible&&n.soaked>t;
        if(m.visible)m.position.set(n.x+.39*cos(r),actors[i].obj.position.y+(1-k)*1.43+.09,n.z+.39*sin(r));
      }));
      brooms.forEach(({root,i})=>{
        const n=npcs[i],a=actors[i];
        root.visible=a.obj.visible&&n.broom>t&&!n.carrying;
        if(!root.visible)return;
        root.position.set(.06,-.61,0).applyMatrix4(a.right.matrixWorld);
        const sweep=T.clamp((t-n.sweep)/.52||0,0,1);
        root.rotation.set(-.57,n.yaw+.83*sin(sweep*PI*2),.39,'YXZ');
      });
      cargo.forEach((m,j)=>{
        const i=j?3:1,n=npcs[i],a=actors[i];
        m.visible=a.obj.visible&&!n.carrying&&(j===0?!!n.basket:j===1?social.kitchen.stage==='carry':social.kitchen.stage==='tray');
        if(m.visible){m.position.copy(a.hands);m.rotation.y=n.yaw;m.scale.setScalar(j===1?.59:1);}
      });
    };
  };
})(globalThis.Trail);
