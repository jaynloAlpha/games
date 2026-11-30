const P=require('../games/draw-road/physics.js');

// Fixed seeds make it possible to compare the same drawing errors across builds.
function handwritingCases(level,amount,count=24,seed=0){
 return Array.from({length:count},(_,trial)=>{
  let state=(trial+1)*8159+seed;
  function jitter(){
   state=(Math.imul(state,1664525)+1013904223)>>>0;
   return state/4294967296*2-1;
  }
  return level.demo.map(raw=>{
   const closed=raw.length>=4&&Math.hypot(raw[0][0]-raw.at(-1)[0],raw[0][1]-raw.at(-1)[1])<1;
   const points=closed?raw.slice(0,-1):raw;
   const mid=[0,1].map(coord=>{
    const values=points.map(p=>p[coord]);
    return (Math.min(...values)+Math.max(...values))/2;
   });
   const dx=jitter()*amount,dy=jitter()*amount;
   const sx=1+jitter()*amount*.012,sy=1+jitter()*amount*.009;
   const cornerError=amount*.48;
   const sheet=P.containingSheet(level,{x:raw[0][0],y:raw[0][1]})||{x:12,y:58,w:1000,h:500};
   const bound=(value,min,max)=>Math.max(min,Math.min(max,value));
   // A finger that crosses a sheet edge is clamped by the game during drawing.
   const clamp=([x,y])=>[
    bound(x,Math.max(12,sheet.x)+.1,Math.min(1012,sheet.x+sheet.w)-.1),
    bound(y,Math.max(58,sheet.y)+.1,Math.min(558,sheet.y+sheet.h)-.1)
   ];
   const vertices=points.map(([x,y])=>[
    mid[0]+dx+(x-mid[0])*sx+cornerError*jitter(),
    mid[1]+dy+(y-mid[1])*sy+cornerError*jitter()
   ]);
   if(closed){
    const [first,last]=[vertices[0],vertices.at(-1)];
    const fraction=Math.min(.74,(amount*.4+2)/(Math.hypot(first[0]-last[0],first[1]-last[1])||1));
    vertices.push([first[0]+(last[0]-first[0])*fraction,first[1]+(last[1]-first[1])*fraction]);
   }
   const path=[clamp(vertices[0])];
   for(let i=1;i<vertices.length;i++){
    const [a,b]=[vertices[i-1],vertices[i]],vx=b[0]-a[0],vy=b[1]-a[1];
    const length=Math.hypot(vx,vy),bend=jitter()*amount*.65;
    if(length>=30)for(const t of [.25,.5,.75]){
     const arc=Math.sin(t*Math.PI)*bend;
     path.push(clamp([a[0]+vx*t-vy/length*arc,a[1]+vy*t+vx/length*arc]));
    }
    path.push(clamp(b));
   }
   return path;
  });
 });
}

module.exports={handwritingCases};
