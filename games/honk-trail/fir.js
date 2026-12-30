// One indexed mesh per age. Hanging branch fans overlap the inner mantle;
// only the lit folds collect snow. All forests use the same three meshes.
(function(T,G){
  'use strict';
  const {sin,cos,PI,pow,max}=Math;
  T.firGeometry=function(age){
    const random=T.wild.random(471,91+age,12),pos=[],index=[],rgb=[],surface=[],uv=[];
    const height=[5.87,5.29,6.36][age],lean=[.13,-.29,.32][age];
    const tint=hex=>new G.Color(hex).convertSRGBToLinear();
    const shades=[0x165244,0x206552,0x2c7656,0x388757,0x57964f,0x78ac56,0x8abc63].map(tint);
    const bark=tint(0x985937),needle=tint(0x143f38);
    function vertex(x,y,z,c,v=1,layer=6,snow=0,tip=0){
      pos.push(x+lean*pow(max(0,y/height),2),y,z);
      rgb.push(c.r*v,c.g*v,c.b*v);
      surface.push(layer);
      if(layer===6)uv.push(-14-tip,snow);
      else uv.push(x+.19*z,y+.17*z);
    }
    function tube(n,rings,mat,foliage=false){
      const base=pos.length/3;
      for(let i=0;i<rings.length;i++){
        const [y,r,shade]=rings[i];
        for(let j=0;j<n;j++){
          const a=j*PI*2/n,u=r*(1+.08*sin(3*a+i*.42));
          vertex(sin(a)*u,y,cos(a)*u,mat,shade*(.91+.09*sin(j*4.51)),foliage?6:1);
          const q=base+i*n+j,k=base+i*n+(j+1)%n;
          if(i)index.push(q-n,k-n,q,q,k-n,k);
        }
      }
    }
    tube(12,[[-.74,.46,.54],[.15,.37,.76],[.33,.313,1],[1.49,.226,.62],[height*.79,.08,.41]],bark);
    // Flared root buttresses are part of the silhouette on a sloping bank.
    for(let j=0;j<6;j++){
      const a=j*PI/3+random()*.31,r=.51+random()*.28,q=pos.length/3;
      for(const [u,w,h] of [[.17,.168,-.47],[.16,-.168,-.47],[.19,0,.73],[r,.09,-.34],[r,-.09,-.34],[r,0,.13]]){
        vertex(sin(a)*u+cos(a)*w,h,cos(a)*u-sin(a)*w,bark,h<0?.61:.86,1);
      }
      for(const k of [0,2,5,0,5,3,2,1,4,2,4,5,3,5,4])index.push(q+k);
    }
    tube(14,[[1.35,.47,.64],[1.73,.82,.66],[3.42,.42,.86],[height-.29,.033,1]],needle,true);
    const count=age===1?5:6;
    for(let j=0;j<count;j++){
      const fraction=j/(count-1),n=(age===1?10:12)-j;
      const bottom=1.13+fraction*(height-2.52);
      const reach=(age===1?1.38:1.69)*(1-.71*fraction)+.12*sin(j*2);
      for(let k=0;k<n;k++){
        const angle=(k+random()*.17)*2*PI/n+j*2.397;
        const r=reach*(.907+.17*random()),wide=r*PI/n*1.29;
        const rise=(height-bottom)*.02+1.36+.19*random(),droop=.088*sin(angle*3+j)+random()*.13;
        const c=shades[Math.min(6,j+(random()>.61?1:0))],offset=pos.length/3;
        // A solid bough with a shallow midrib, curved flanks and twin notches.
        const profile=[0,.29,.61,.86,1],N=9;
        for(let t=0;t<profile.length;t++)for(let h=0;h<N;h++){
          const x=2*h/(N-1)-1,m=Math.abs(x),u=profile[t];
          const edge=t===4?([.19,.073,.149,.049,0][4-Math.abs(h-4)]):0;
          const a=angle+.058*sin(2*u+k*2),len=(1-edge)*u;
          const side=x*wide*(.11+.89*sin(u*1.67));
          const d=r*(.033+len*(1-.062*m));
          const y=bottom+rise*pow(1-len,1.44)+.179*(1-m*m)*sin(PI*u)-m*.126*u+droop*u;
          const light=(.55+.41*u+.17*(1-m)+.061*cos(h*2.78))*(.91+.09*sin(k*3.2));
          vertex(d*sin(a)+side*cos(a),Math.min(height+.065,y),d*cos(a)-side*sin(a),c,light,6,
            T.smooth(.1,.65,u)*(.89+.11*cos(x*6+k))*(1-.29*m),len);
          const f=offset+t*N+h;
          if(t&&h)index.push(f-N-1,f-1,f,f-N-1,f,f-N);
        }
        const anchor=pos.length/3;
        vertex(.23*r*sin(angle),bottom+.44,.23*r*cos(angle),c,.39);
        const rim=[];
        for(let t=0;t<5;t++)rim.push(offset+t*N);
        for(let h=1;h<N;h++)rim.push(offset+4*N+h);
        for(let t=3;t>=0;t--)rim.push(offset+t*N+N-1);
        for(let h=N-2;h>0;h--)rim.push(offset+h);
        for(let i=0;i<rim.length;i++)index.push(anchor,rim[(i+1)%rim.length],rim[i]);
      }
    }
    const geo=new G.BufferGeometry();
    for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['finish',surface,1]])geo.setAttribute(key,new G.Float32BufferAttribute(data,n));
    geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
    geo.userData.fir=true;return geo;
  };
})(globalThis.Trail,THREE);
