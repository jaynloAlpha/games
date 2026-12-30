// Coarse far terrain shares the same height function as the walking surface.
// Fixed world tiles, no depth writes over the detailed floor near the camera.
(function(T,G){
  'use strict';
  const W=T.wild,{cos,sin,PI,abs,min,max,hypot,floor}=Math;
  const rgb=c=>new G.Color(c).convertSRGBToLinear();
  T.horizon=function(scene,kit,game,mobile){
    const {node,cord,mesh,pole,stone,taper}=kit;
    const tiles=new Map(),queue=[],landmarks=new Map();
    const grass=W.regions.map(r=>rgb(r.grass)),water=rgb(0x458d99),cliff=rgb(0x867e69);
    const colors=[0x588749,0xc46932,0x527f54,0x839346,0x9b6939,0x286353,0xa9c6d4,0x506688].map(rgb);
    const mat=new G.MeshLambertMaterial({vertexColors:true}),origin={value:new G.Vector2()};
    mat.onBeforeCompile=s=>{
      s.uniforms.valleyOrigin=origin;
      s.vertexShader='uniform vec2 valleyOrigin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float range=length(position.xz-valleyOrigin);
        transformed.y-= (1.-smoothstep(35.,81.,range))*7.;
      `);
    };
    function tile(x,z){
      const n=mobile?8:12,step=72/n,pos=[],tint=[],tri=[];
      const put=(x,y,z,c,a)=>{pos.push(x,y,z);tint.push(c.r*a,c.g*a,c.b*a);};
      const c=new G.Color();
      for(let v=0;v<=n;v++)for(let u=0;u<=n;u++){
        const a=x+step*u,b=z+step*v,y=T.land(a,b),i=W.sector(a,b);
        c.copy(grass[i]).lerp(cliff,i===6?0:min(.5,max(0,(y-15)*.014)));
        put(a,max(-.28,y)-.77,b,y<-.21?water:c,.79+.06*sin(b*.49+a*.41));
        const j=u+v*(n+1);
        if(u&&v)tri.push(j-n-2,j-1,j,j-n-2,j,j-n-1);
      }
      // Small clumps break up distant hilltops without individual tree actors.
      const random=W.random(x,z,803);
      for(let k=0;k<(mobile?11:18);k++){
        const a=x+random()*72,b=z+random()*72,y=T.land(a,b);
        if(y<.08||W.front.at(a,b,73)||W.front.approach(a,b)||W.inTown(a,b)||W.passAt(a,b)||W.roadNet.on(a,b,3))continue;
        const region=W.sector(a,b),r=1.12+random()*1.42;
        const leaf=colors[region],h=r*(region===6||region===5?1.54:1.14);
        // Closed trunk and graduated crown. The skirt buries the trunk on slopes.
        const j=pos.length/3;
        const bands=[[.11,-3,.37],[.105,1.21,.5],[.72,1.25,.51],[1,1.76,.76],[.73,2.35,1.08],[.19,2.68,1.32]];
        for(let layer=0;layer<bands.length;layer++){
          const [w,v,light]=bands[layer];
          for(let u=0;u<6;u++){
            const theta=u*PI/3+layer*.26;
            put(a+w*r*cos(theta),y-1+v*h,b+w*r*sin(theta),layer<2?cliff:leaf,light);
            if(layer){
              const m=j+6*layer+u,n=j+6*layer+(u+1)%6;
              tri.push(m-6,m,n,n,n-6,m-6);
            }
          }
        }
        tri.push(j+30,j+35,j+34,j+30,j+34,j+33,j+30,j+33,j+32,j+30,j+32,j+31);
      }
      const geo=new G.BufferGeometry();
      geo.setAttribute('position',new G.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new G.Float32BufferAttribute(tint,3));geo.setIndex(tri);
      geo.computeVertexNormals();const m=new G.Mesh(geo,mat);m.layers.set(2);scene.add(m);return m;
    }
    const cube=new G.BoxGeometry(),egg=new G.SphereGeometry(1,7,5),roof=new G.ConeGeometry(1,1,6);
    const hoop=new G.TorusGeometry(1,.086,5,23);
    const cream=0xffe5af,red=0xa94934,iron=0x434552,oak=0x824835,leaf=0x56893d;
    function vista(p){
      const key=p.pass?p.i*3+p.j:-1,m=node(scene,p.x,p.base??T.land(p.x,p.z),p.z),o=node(m);
      const put=(geo,c,x,h,z,w,b,d=w)=>mesh(o,geo,c,x,h,z,w,b,d);
      let fan,steam;
      const house=(x,z,h,r,c)=>{
        put(cube,cream,x,h*.5-1,z,r*1.55,h+2,r*1.55);
        put(roof,c,x,h+r*.54,z,r*1.47,r*1.31);
        put(cube,iron,x+r*.42,h+r*.63,z,.68,r*1.34,.68);
      };
      if(key<0){
        for(let j=-2;j<=2;j++)house(j*8,-5-6*(j%2),j?4.72:10.3,j?3:4.25,[red,0x286075,0x27716e,0xb77133,iron,0x497465,0x5e7397,0x6b5978][p.i]);
      }else if(key===10){
        for(const d of [-1,1])for(let j=0;j<4;j++)
          put(stone,j%2?0xbb805b:0xd29667,(6-.23*j)*d,.49+1.51*j,-5,2.37-.09*j,1.74,2.28);
        for(let j=-4;j<=4;j++){
          const x=j*1.19,h=7.82-.077*x*x;
          put(stone,j%2?0xca895c:0xda9d69,x,h,-5,1.65,1.69,1.86).rotation.z=-x*.151;
          put(egg,leaf,x,h+1.08,-5,1.58,.67,1.62);
        }
      }else if([0,1,15,16].includes(key)){
        for(const d of [-1,1]){
          put(taper,oak,d*3.77,4,-4,1.73,11);
          put(egg,leaf,d*3.77,9,-4,5.43,4.73);
          if(key===16)house(4*d,-1,6,2.2,red);
        }
      }else if([3,7,8,14,17,20].includes(key)){
        house(0,-7,key===17?12:8,4.3,key===14?red:0x335965);
        if(key===17||key===14)house(-6,-8,14,2.4,iron);
      }else if(key===9){
        put(taper,cream,0,3,-5,2,8);put(roof,red,0,8,-5,2,2.5);
        fan=node(m,0,6,-2.6);
        for(let k=0;k<4;k++){
          const wing=node(fan);wing.rotation.z=k*PI*.5;
          mesh(wing,cube,cream,0,2.3,0,.96,4.6,.27);
        }
      }else if(key===22||key===23){
        put(hoop,0xe2b659,0,6,-8,5,5,5);put(taper,iron,0,.5,-8,2.7,3.4);
      }else if(key===19||key===11||key===2){
        for(const d of [-1,1])for(let n=0;n<4;n++)
          put(stone,key===19?0x97d6ec:0xbe825e,d*(6+n*.5),2,-3-n*3,2.63,3+n*1.65,3);
      }else if([5,13,4,12].includes(key)){
        for(const d of [-1,1]){
          const x=d*5;
          for(const f of [-1,1])cord(o,[x+f*2,-1,-5],[x,9,-5],.36,oak);
        }
        put(cube,oak,0,8.7,-5,13,.83,1.4);
      }else if(key===18){
        steam=new G.Group();m.add(steam);
        for(let j=0;j<4;j++)mesh(steam,egg,0xd8eef3,sin(j*3)*2,j*2.5,-8,1.5,1.85,1.68);
      }else{
        for(let j=0;j<4;j++)put(egg,key===21?0x8d91d5:leaf,j*4-6,.34,-4,3,1.68);
      }
      T.bakeScenery(o);
      m.traverse(q=>{q.layers.set(2);q.castShadow=q.receiveShadow=false;});
      return {m,fan,steam};
    }
    const sites=[...W.ways,...W.havens];
    let prevI,prevJ,previous;
    return (p,t)=>{
      origin.value.set(p.x,p.z);
      const flying=game.trip.flight,radius=flying?(mobile?297:354):142;
      const ci=floor(p.x/72),cj=floor(p.z/72);
      if(ci!==prevI||cj!==prevJ||previous!==radius){
        prevI=ci;prevJ=cj;previous=radius;
        queue.length=0;
        for(const [k,m] of tiles)if(hypot(m.cx-p.x,m.cz-p.z)>radius+174){
          m.removeFromParent();m.geometry.dispose();tiles.delete(k);
        }
        const reach=Math.ceil(radius/72)+1;
        for(let i=ci-reach;i<=ci+reach;i++)for(let j=cj-reach;j<=cj+reach;j++){
          const k=W.code(i,j),cx=i*72+36,cz=j*72+36,d=hypot(cx-p.x,cz-p.z);
          if(!tiles.has(k)&&d<radius+92)queue.push({k,cx,cz,d});
        }
        queue.sort((a,b)=>b.d-a.d);
      }
      // The fog expands while the next rings stream in. Keep the near band
      // complete on a teleport, then amortize the remainder over frames.
      let budget=mobile?3:5;
      while(queue.length&&(budget-->0||queue[queue.length-1].d<104)){
        const {k,cx,cz}=queue.pop(),m=tile(cx-36,cz-36);
        m.cx=cx;m.cz=cz;tiles.set(k,m);
      }
      for(const m of tiles.values())m.visible=hypot(m.cx-p.x,m.cz-p.z)<radius+66;
      for(const site of sites){
        let q=landmarks.get(site);
        const d=T.dist(site,p);
        if(d>radius||d<(site.pass?(mobile?66:82):(mobile?43:57))){if(q)q.m.visible=false;continue;}
        if(!q){q=vista(site);landmarks.set(site,q);}
        q.m.visible=true;
        if(q.fan)q.fan.rotation.z=t*.47;
        if(q.steam)q.steam.position.x=sin(t*.68);
      }
    };
  };
})(globalThis.Trail,THREE);
