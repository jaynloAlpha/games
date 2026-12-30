(function(T,G){
  'use strict';
  const W=T.wild,R=W.roadNet,{abs,min,max,hypot,cos,sin,PI}=Math;
  // One moving, world-locked mask. Repaint only after crossing a 48m cell,
  // never per road or per frame. Red = bed, green = stone, blue = rut.
  T.roadPaint=function(mobile){
    const canvas=document.createElement('canvas'),n=mobile?768:1024;
    canvas.width=canvas.height=n;
    const c=canvas.getContext('2d'),tex=new G.CanvasTexture(canvas),centre=new G.Vector2(1e6,1e6);
    tex.flipY=false;tex.anisotropy=2;
    function roll(p){
      const x=Math.round(p.x/48)*48,z=Math.round(p.z/48)*48;
      if(x===centre.x&&z===centre.y)return;
      centre.set(x,z);tex.needsUpdate=true;
      c.globalCompositeOperation='source-over';c.setTransform(1,0,0,1,0,0);
      c.fillStyle='black';c.fillRect(0,0,n,n);
      c.scale(n/240,n/240);c.translate(120-x,120-z);c.globalCompositeOperation='lighten';c.lineCap='round';
      function line(s,width,color,offset=0){
        const u=s.x+offset*s.b,v=s.z-offset*s.c;
        c.beginPath();c.moveTo(u,v);c.lineTo(u+s.u,v+s.v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      for(const s of R.spans){
        if(abs(x-s.x)>144||abs(z-s.z)>144)continue;
        const narrow=s.k>1;
        for(let j=0;j<6;j++){
          const strength=Math.round((53+40*j)*(narrow?.83:1));
          line(s,s.r*(2.44-j*.235),'rgb('+strength+','+(s.k===1?strength:s.k===3?strength>>1:0)+',0)');
        }
        if(!narrow)for(const d of [-1,1])line(s,s.k?.225:.32,s.k?'#0000ef':'#00008c',d*(s.k?.66:.77));
      }
      // A street ends in a forecourt, towpath or loading bay. Unconnected
      // sites only show local wear around doorways, never a false exit.
      c.lineJoin='round';
      function wear(site,pts,width,hard=false){
        for(let pass=0;pass<4;pass++){
          c.beginPath();
          for(let i=0;i<pts.length;i+=2)c.lineTo(site.x+pts[i],site.z+pts[i+1]);
          c.strokeStyle='rgb('+(63+pass*48)+','+(hard?53+pass*38:0)+',0)';
          c.lineWidth=width*(1.53-pass*.25);c.stroke();
        }
      }
      for(const a of W.yards.list){
        if(abs(a.x-x)>149||abs(a.z-z)>149)continue;
        const door=a.buildings[0];
        if(door)wear(a,[door.x-a.x,-2,door.x-a.x,-1,0,.6],1.32);
        if(a.join){
          const [u,v]=a.join,side=Math.sign(u)||1;
          const bend=v< -6&&abs(u)>4?[side*9,0,side*10,-6]:[.25*u,.31*v];
          wear(a,[0,.6,...bend,u,v],a.key==='cart'?2.55:1.18);
        }
        if(a.key==='wood'||a.key==='cart')for(const v of [-.43,.43])wear(a,[-7,1+v,-3,.8+v,1,.3+v,5,v],.41);
        if(a.wet)wear(a,[-4,-1,0,0,4,1],1.55);
        else if(a.key==='race')for(const v of [.32,1.83,3.26])wear(a,[-6,v,0,v+.12,6,v],.56);
        else if(a.key==='lamb'||a.key==='flock')wear(a,[-8,1,-4,.71,2,1,6,-1],1.67);
        else if(a.key==='mill'||a.key==='rock'||a.key==='snow')wear(a,[-4,-1,0,1,3,0,4,-3],2.48,a.key==='rock');
        else if(a.key==='glow'||a.key==='camp'||a.key==='wood')wear(a,[-4,-2,-2,-.35,2,-.22,4,-1],1.58);
        else if(a.key==='herbs'||a.key==='bear')wear(a,[0,.6,2,0,6,-.87],1.42);
      }
      for(const a of W.front.list){
        if(abs(a.x-x)>150||abs(a.z-z)>150)continue;
        // Store contact shade in the existing rut channel. Off the road
        // these soft feet darken turf, with no overlay plane on the hillside.
        function shade(u,v,w,d){
          c.save();c.translate(a.x+u,a.z+v);c.scale(w,d);
          const ink=c.createRadialGradient(0,0,.29,0,0,1);
          ink.addColorStop(0,'#0000fe');ink.addColorStop(.7,'#00008d');ink.addColorStop(1,'black');
          c.fillStyle=ink;c.fillRect(-1,-1,2,2);c.restore();
        }
        for(const q of a.towers){
          const {u,v,w,d}=q,entry=v+d;
          shade(u,v,w*1.71,d*1.8);
          if(a.j===3&&v<0)wear(a,[u,entry,u,entry+1.63,.94*u,1-.21*abs(u)],1.57,true);
          if(a.j===8)wear(a,[u,entry,u-.22,entry+2.91,.67*u,-3,.39*u,2.81],1.61,true);
          if(a.j===9)wear(a,[u,entry,u,entry+3,.69*u,1.45],1.61,true);
        }
        for(const t of a.hall.shafts)shade(t.u,t.v,t.r*1.52,t.r*1.52);
        for(const [u,v,w,d] of a.hall.banks)shade(.91*u,v,.91*w,d);
        if(a.j===0)for(const s of [-1,1])shade(s*11,1,5.11,3.81);
        if(a.j===10)for(const u of [-11,0,11])shade(u,-6,5.81,5.27);
        if(a.j===6)for(let i=0;i<9;i++)for(const s of [-1,1])shade(s*(8.4+sin(i*.38)*3),15-i*4.25,3,3.88);
        if(a.j===11)for(let i=0;i<3;i++)for(const s of [-1,1])shade(s*(6.5+2.4*i),5-i*7,5.89,5.76);
        switch(a.j){
          case 0:wear(a,[0,16,1,11,0,4,0,0],2.61);wear(a,[-8,-1,-4,2,4,2,8,-1],2.14);break;
          case 2:wear(a,[0,16,-6,11,-10,9,-4,5,0,-2],2.57,true);break;
          case 3:case 12:
            wear(a,[-13,-1.86,-8,0,0,1,9,0,13,-2],3.14,true);
            wear(a,[0,-3,0,2,0,9],4.61,true);
            if(a.j===3)wear(a,[-10,5,-3,7,5,7,10,5],2.3);break;
          case 7:wear(a,[0,16,-1,10,-5,6,-8,5],1.66);break;
          case 8:case 9:wear(a,[0,16,-1,10,1,4,5,1],3.21,true);
            wear(a,[-6,0,-4,4,2,4,5,0],2,true);break;
          case 10:wear(a,[0,16,3,9,3,4],1.82);
            wear(a,[3,5,7,3,13,2,16.3,-.52],1.46);break;
          case 13:
            wear(a,[0,16,0,10],2.41);
            for(const s of [-1,1]){
              wear(a,[0,10,6*s,9,11*s,8],1.93);
              wear(a,[6*s,9,7*s,5,7.39*s,0,11*s,-1.36],1.33);
              wear(a,[7.39*s,0,6.48*s,-5.62,3.66*s,-8.28,0,-9.47],1.53,true);
            }
            break;
          case 14:wear(a,[0,16,0,4,0,1],3.11,true);
            wear(a,[-11,-3,-7,1,0,2,7,1,11,-3],2.22,true);break;
        }
      }
      for(const a of W.ways){
        if(abs(a.x-x)>139||abs(a.z-z)>139)continue;
        if(W.roadNet.on(a.x,a.z+5,1)&&![4,6,7,18,19,23].includes(a.i*3+a.j))
          wear(a,[0,5,.5,2,-.6,0],2.13,a.i===4);
      }
    }
    return {roll,tex,centre};
  };
  T.roadside=function(scene,kit,mobile){
    const {node,box,pole,mesh,stone,ball,cord}=kit;
    const oak=0x975530,dark=0x543530,cream=0xffdda0,iron=0x3f444b,slate=0x777675;
    const built=new Map(),low=R.spans.filter(q=>q.low);
    function post(q){
      const m=node(null),y=kit.groundAt(q.x,q.z);
      if(q.k===0){
        // Mason's milepost with an enamel waymark, a timber finial and a lamp.
        box(m,slate,0,.07,0,.74,.45,.71);
        box(m,0xc4aa82,0,.5,0,.47,.79,.53);
        box(m,0xdac9a4,0,.93,0,.6,.15,.63);
        pole(m,oak,0,1.59,0,.081,1.52);
        for(const d of [-1,1]){
          const a=node(m,0,d>0?1.98:1.55,0);
          a.rotation.y=d<0?PI:0;
          box(a,d>0?0x28665f:0x975433,.267,0,.08,1.21,.325,.138);
          for(const sign of [-1,1]){
            box(a,cream,.658,sign*.043,sign*.16,.17,.054,.024).rotation.z=-sign*.55;
            box(a,cream,.22,sign*.043,sign*.16,.48,.035,.023);
          }
        }
        box(m,dark,0,2.29,0,.41,.079,.41);box(m,0xffbf57,0,2.46,0,.26,.29,.26);
        mesh(m,kit.taper,0x26645a,0,2.67,0,.32,.19,.32);
      }else if(q.k===1){
        // Narrow-gauge freight verge: stacked sleepers bound with iron,
        // a loading crane, ore or a coal basket.
        for(let j=0;j<5;j++)box(m,j%2?oak:dark,0,.085+.193*j,0,2.02,.186,.61);
        for(const x of [-.68,.68])box(m,iron,x,.49,0,.095,1,.638);
        pole(m,oak,-.71,1.23,0,.124,2.68);
        box(m,dark,-.17,2.5,0,1.37,.14,.18);
        cord(m,[-.69,1.75,0],[-.11,2.45,0],.095,oak);
        cord(m,[.28,2.46,0],[.28,1.46,0],.023,iron);
        mesh(m,kit.taper,iron,.28,1.3,0,.359,.45,.359);
        for(let i=0;i<7;i++)ball(m,i%3?0x925432:0xffb734,.28+.18*sin(i*2.4),1.55,.16*cos(i*2.4),.137,.163,.146);
      }else if(q.k===2){
        for(let j=0;j<4;j++)mesh(m,stone,[slate,0xa58f7c,0xc2a98e,0xbfc39d][j],.042*sin(j*4),.09+j*.238,0,.54-j*.096,.18,.407-j*.066);
        for(let i=0;i<7;i++)ball(m,i%2?0x74993f:0x628035,.41*sin(i*2.4),.064,.38*cos(i*2.4),.124,.08,.25).rotation.y=i*2.4;
      }else{
        for(const d of [-1,1])pole(m,oak,d*.7,.82,0,.082,1.94);
        for(let j=0;j<8;j++)cord(m,[-.7,1.57-.098*j,0],[.7,1.27-.128*j,0],.015,cream);
        for(let j=0;j<10;j++)cord(m,[-.7+.15*j,1.57-.03*j,0],[-.7+.15*j,.82-.057*j,0],.014,cream);
        for(let j=0;j<6;j++)ball(m,j%2?cream:0xec6a3a,-.63+j*.25,1.6-.054*j,0,.081);
      }
      T.bakeOutside(m);m.position.set(q.x,y-.026,q.z);m.rotation.y=Math.atan2(-q.b,q.c);return m;
    }
    function deck(s){
      const m=node(null),count=Math.ceil(s.d/.435),step=s.d/count;
      for(let j=-1;j<=count;j++){
        const a=(j+.5)*step;
        box(m,[0x945536,0xac6745,0xc78956][(j+3)%3],a,-.188+.004*sin(s.x+j),0,step-.012,.205,s.r*2+.09*sin(j));
        if(j%6===0)for(const d of [-1,1]){
          const z=d*(s.r+.085);
          pole(m,dark,a,-.61,z,.117,2.14);pole(m,cream,a,.32,z,.125,.074);
          pole(m,oak,a,.475,z,.119,.055);
        }
      }
      for(const d of [-1,1])box(m,dark,s.d*.5,-.31,d*(s.r-.21),s.d+.6,.19,.18);
      T.bakeOutside(m);m.position.set(s.x,0,s.z);m.rotation.y=Math.atan2(-s.b,s.c);return m;
    }
    return p=>{
      for(const [q,m] of built)m.visible=false;
      for(const arr of [low,R.markers])for(const q of arr){
        if(abs(q.x-p.x)>65||abs(q.z-p.z)>65||T.dist(q,p)>(q.low?63:mobile?33:43))continue;
        if(!built.has(q)){
          const m=q.low?deck(q):post(q);
          m.traverse(o=>o.layers.set(2));scene.add(m);built.set(q,m);
        }
        built.get(q).visible=true;
      }
    };
  };
})(globalThis.Trail,THREE);
