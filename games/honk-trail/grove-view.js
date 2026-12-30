// A crown grows from a branch tip. Outer leaves overlap the shaded core,
// with longer drapes on the banyan and raised, open fans above the cabins.
(function(T,G){
  'use strict';
  const {cos,sin,PI}=Math,tau=2*PI;
  const palettes=[
    [0x294e37,0x3c6936,0x557d37,0x6e953d,0x90ae43,0xb2c952],
    [0x234c40,0x376648,0x437e50,0x669749,0x8db450,0xbaca60],
    [0x354f2e,0x506d32,0x6f8e37,0x8ca540,0xaabc47,0xc5d35e]
  ];
  function crown(panel,x,y,z,w,h,d,level,seed,drape=false){
    const colors=palettes[Math.floor(Math.abs(seed))%3];
    const n=[8,9,11,14][level],s=seed*1.783,ring=[];
    // Keep the same silhouette at the near/far switch. Each ring inherits
    // the previous ring's scallops so the creases lead into leaf clusters.
    const point=(a,r,b,t=0)=>{
      const lobe=sin(3*a+s)*.12+.082*cos(5*a-s)+.038*sin(7*a+2*s);
      const k=r*(1+lobe);
      return [x+w*(k*cos(a)+.12*b),y+h*(b+r*(.113*sin(a*4+s)-.64*lobe)+t),z+d*(k*sin(a)-.08*b)];
    };
    const bands=[[0,-.71],[.66,-.63],[1,-.26],[.91,.31],[.52,.75],[0,.91]];
    for(let i=0;i<n;i++){
      const a=tau*i/n+s;
      ring.push(bands.map(([r,b])=>point(a,r,b)));
    }
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n];
      for(let m=0;m<5;m++)panel(colors[[0,1,2,3,4][m]],a[m],a[m+1],b[m+1],b[m],.9+.112*sin(s+i*2.4+m));

    }
    if(!level)return;
    // Each half of a leaf folds along its midrib. The last vertex in the
    // pair is a common pointed tip. Only free edges move in the wind.
    for(let layer=0;layer<level+1;layer++){
      const count=Math.round(n*(layer===0?1.2:layer===1?1.7:layer===2?1.4:.87));
      for(let i=0;i<count;i++){
        const a=tau*(i+.13*sin(i*17.4+layer))/count+s+layer*1.33;
        const r=[.69,.79,.56,.25][layer],b=[-.29,.19,.53,.78][layer];
        const spread=(.74+.16*cos(i*7+s))*tau/count;
        const span=[.41,.37,.46,.49][layer]*(1+.19*sin(i*2.3+layer+s));
        const fall=(drape?.65:.53)*(.94+.31*sin(5*a-s)+.16*cos(13*a))*(layer>1?.76:1);
        const bend=.115*sin(8*a+layer);
        const root=point(a,r,b),mid=point(a+bend*.6,r+span*.72,b,.075-fall*.22);
        const tip=point(a+bend,r+span,b,-fall);
        const lip=spread*.34;
        const p=point(a+bend-lip,r+span*.97,b,-fall*.84);
        const t=point(a+bend+lip,r+span*.97,b,-fall*.84);
        const l=point(a-spread*.68,r+span*.61,b,-fall*.38);
        const q=point(a+spread*.68,r+span*.61,b,-fall*.38);
        const k=layer+1+(sin(a*5+i)>.12?1:0);
        if(level===1){
          panel(colors[k],root,mid,tip,l,.93,1);
          panel(colors[k],root,q,tip,mid,1.075,1);
        }else{
          panel(colors[k],root,mid,p,l,.93,[0,.46,.86,.4]);
          panel(colors[k],root,q,t,mid,1.075,[0,.4,.86,.46]);
          panel(colors[k],mid,t,tip,p,1.06,[.46,.86,1,.86]);
        }
      }
    }
  }
  // Keep one mesh for the entire foreground grove including upper branches.
  // The branch index also controls fading when standing on a roof.
  function foliage(canopy,mobile){
    const positions=[],colors=[],normals=[],indices=[],centres=[],moves=[],ink=new Map();
    let origin;
    function panel(c,a,b,d,e,light=1,leaf=0){
      if(!ink.has(c))ink.set(c,new G.Color(c).convertSRGBToLinear());
      const rgb=ink.get(c),k=positions.length/3;
      const corners=[a,b,d,e];
      for(let i=0;i<4;i++){
        const point=corners[i],free=leaf[i]||0;
        positions.push(...point);centres.push(...origin);moves.push(free);
        const v=light*(.93+.17*free);
        colors.push(rgb.r*v,rgb.g*v,rgb.b*v);
      }
      if(a[0]!==e[0]||a[2]!==e[2])indices.push(k,k+2,k+3);
      if(b[0]!==d[0]||b[2]!==d[2])indices.push(k,k+1,k+2);
    }
    function add(x,y,z,r,h,d,seed,drape=false){
      origin=[x,y,z];crown(panel,x,y,z,r,h,d,mobile?2:3,seed,drape);
    }
    function finish(){
      // The upper limbs are already in canopy-local coordinates.
      for(const twig of canopy.children){
        const {position,normal}=twig.geometry.attributes,offset=positions.length/3;
        const c=twig.material.color,b=twig.userData.bough;
        for(let i=0;i<position.count;i++){
          positions.push(position.getX(i),position.getY(i),position.getZ(i));
          colors.push(c.r,c.g,c.b);centres.push(b.x,b.y,b.z);moves.push(0);
          normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
        }
        for(const k of twig.geometry.index.array)indices.push(k+offset);
      }
      canopy.clear();
      const geo=new G.BufferGeometry();
      for(const [key,data,n] of [['position',positions,3],['color',colors,3],['bough',centres,3],['flutter',moves,1]])
        geo.setAttribute(key,new G.Float32BufferAttribute(data,n));
      geo.setIndex(indices);geo.computeVertexNormals();
      const N=geo.attributes.normal;
      // Bias the leaf normals towards the sky, keeping each fold legible
      // without harsh black facets where two neighbouring fans meet.
      for(let i=0;i<positions.length/3-normals.length/3;i++){
        N.setXYZ(i,N.getX(i),N.getY(i)+(N.getY(i)<0?-.34:.54),N.getZ(i));
      }
      N.array.set(normals,positions.length-normals.length);geo.normalizeNormals();
      geo.computeBoundingSphere();
      const m=new G.Mesh(geo,new G.MeshLambertMaterial({vertexColors:true,side:G.DoubleSide}));
      m.name='grove-crowns';m.castShadow=m.receiveShadow=true;canopy.add(m);
      return m.material;
    }
    return {add,finish};
  }
  T.grove={crown,foliage};
})(globalThis.Trail,THREE);
