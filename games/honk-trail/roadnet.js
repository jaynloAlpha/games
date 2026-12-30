(function(T){
  'use strict';
  const W=T.wild,{max,min,hypot,abs}=Math;
  const spans=[],markers=[],cells=new Map(),none=[];
  const local=(x,z)=>cells.get(W.code(W.ix(x),W.iz(z)))||none;
  function index(s){
    const m=s.r+5;
    for(let i=W.ix(min(s.x,s.x+s.u)-m);i<=W.ix(max(s.x,s.x+s.u)+m);i++)
      for(let j=W.iz(min(s.z,s.z+s.v)-m);j<=W.iz(max(s.z,s.z+s.v)+m);j++){
        const key=W.code(i,j);
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(s);
      }
  }
  for(const [id,[name,k,points]] of W.lanes.entries()){
    let mileage=0,next=45+id%3*23;
    const r=[1.89,1.52,.83,1.13][k];
    for(let n=2;n<points.length;n+=2){
      const x=points[n-2],z=points[n-1],u=points[n]-x,v=points[n+1]-z;
      const d=hypot(u,v),c=u/d,b=v/d;
      const y=T.land(x,z),end=T.land(x+u,z+v);
      const s={id,name,x,z,u,v,k,r,c,b,d,y,end,mileage};
      s.low=min(y,end,T.land(x+u*.5,z+v*.5),T.land(x+u*.25,z+v*.25),T.land(x+u*.75,z+v*.75))<.21;
      index(s);spans.push(s);mileage+=d;
      if(mileage<next)continue;
      next+=64+(n*47+id*29)%107;
      const side=(n+id)%4<2?-1:1,px=x+b*(r+1.03)*side,pz=z-c*(r+1.03)*side;
      if(W.inTown(px,pz,7)||W.reserve(px,pz,3)||W.edge(px,pz)<18||W.passAt(px,pz)||T.land(px,pz)<.2||
          abs(T.land(px+1,pz)-T.land(px-1,pz))>.75||abs(T.land(px,pz+1)-T.land(px,pz-1))>.75)continue;
      markers.push({x:px,z:pz,k,c,b,id,side,n,name,mileage:s.mileage});
    }
  }
  // Plankways have rounded ends and overlap at bends. They are solid on
  // top while the stream and its bed continue under the timber.
  function gap(s,x,z){
    const dx=x-s.x,dz=z-s.z,t=T.clamp(dx*s.c+dz*s.b,0,s.d);
    return (dx-s.c*t)**2+(dz-s.b*t)**2;
  }
  const on=(x,z,m=0)=>local(x,z).some(s=>gap(s,x,z)<(s.r+m)**2);
  const deck=(x,z)=>local(x,z).some(s=>s.low&&gap(s,x,z)<s.r*s.r)?-.085:null;
  function nearest(x,z,m=2){
    let best,r=m;
    for(const s of local(x,z)){
      const d=Math.sqrt(gap(s,x,z))-s.r;
      if(d<r){best=s;r=d;}
    }
    return best;
  }
  // Smooth cuts across a bend using a common elevation at shared nodes.
  // Crossings retain the existing bank, and villages retain their own pads.
  for(const [id] of W.lanes.entries()){
    const line=spans.filter(s=>s.id===id);
    const length=line.reduce((n,s)=>n+s.d,0);
    for(const q of markers)if(q.id===id&&q.k===0){
      const [from,to]=q.name.split('—');
      Object.assign(q,{post:true,word:'看路牌',label:q.name,range:2.19,h:1.91,
        sign:'蓝牌　'+to+' '+Math.round(length-q.mileage)+' 米　·　棕牌　'+from+' '+Math.round(q.mileage)+' 米'});
    }
    const h=line.map(s=>s.y);h.push(line[line.length-1].end);
    const fixed=(q,n)=>!q||q.low||W.inTown(q.x,q.z,5)||W.front.at(q.x,q.z,22)||
      W.passAt(q.x,q.z)||W.edge(q.x,q.z)<16||n===0;
    const active=h.map((_,n)=>!fixed(line[n],n)&&!line[n-1].low);
    for(let k=0;k<4;k++){
      const a=h.slice();
      for(let i=1;i<line.length;i++)if(active[i]){
        const m=line[i-1],n=line[i];
        const midpoint=(a[i-1]*n.d+a[i+1]*m.d)/(m.d+n.d);
        h[i]=.38*a[i]+.62*midpoint;
      }
    }
    for(const [n,q] of line.entries()){
      q.cut=!q.low&&(active[n]||active[n+1]);
      q.a=h[n];q.bed=h[n+1]-h[n];
    }
  }
  function grade(x,z,y){
    let sum=0,weight=0,f=0;
    for(const s of local(x,z)){
      if(!s.cut)continue;
      const dx=x-s.x,dz=z-s.z,t=T.clamp(dx*s.c+dz*s.b,0,s.d);
      const d2=(dx-s.c*t)**2+(dz-s.b*t)**2;
      if(d2>(s.r+4.7)**2)continue;
      const blend=1-T.smooth(s.r*.65,s.r+4.7,Math.sqrt(d2)),w=blend/(1+d2);
      sum+=(s.a+s.bed*t/s.d)*w;weight+=w;f=max(f,blend);
    }
    if(!weight||y<.1||W.edge(x,z)<9||W.inTown(x,z,2)||W.passAt(x,z)||W.front.at(x,z,86))return y;
    // Retain excavated inlets and the original triangle heights at footings.
    const plots=W.plots.get(W.code(W.ix(x),W.iz(z)));
    if(plots)for(const p of plots)f*=T.smooth(1,1.42,max(abs(x-p.x)/13,abs(z-p.z)/7));
    return y+(sum/weight-y)*f*T.smooth(.1,.8,y);
  }
  W.roadNet={grade,spans,markers,on,deck,nearest,local};
})(globalThis.Trail);
