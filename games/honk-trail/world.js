// The renderers and the simulation share one layout in metres, +Z south.
(function (root) {
  'use strict';
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.z-b.z)**2);
  const pos=(x,z)=>({x,z});
  function smooth(a,b,x){ const q=clamp((x-a)/(b-a),0,1); return q*q*(3-2*q); }
  function stream(z){ return -3+1.18*Math.sin(z*.232); }
  const crossings=[-14,2,16];
  function bridge(x,z){ return crossings.some(v=>Math.abs(z-v)<1.33 && Math.abs(x-stream(v))<3.65); }
  function lake(x,z){return Math.sqrt(((x+4)/8.45)**2+((z-22.56)/4.72)**2);}
  function dock(x,z){return (x+12.1)**2+(z-22)**2<1.52**2||x>=2.1&&x<=5.4&&Math.abs(z-21.32)<.86;}
  // The creek widens into two pools before the survey-grid transition.
  // Signed distance is shared by the ground, water mesh and swim test.
  function springBank(x,z){
    const a=Math.abs(z),sign=z<0?-1:1;
    const u=x-stream(27*sign)+.28*sign,v=a-27.16;
    const angle=Math.atan2(v,u);
    const pond=Math.hypot(.86*u,v)-2.97-.21*Math.sin(3*angle)-.16*Math.cos(5*angle);
    const throat=Math.max(Math.abs(x-stream(z))-2.2,a-27.4);
    return Math.min(throat,pond);
  }
  function wet(x,z){
    if(Math.abs(z)>32||Math.abs(x)>48)return root.Trail.wild.crossing?.(x,z)==null&&land(x,z)<-.27&&root.Trail.wild.roadNet?.deck(x,z)==null;
    if(x>5||x< -13)return false;
    if(Math.abs(z)>24&&Math.abs(x-stream(z))<6.2)return land(x,z)<-.27;
    return !dock(x,z)&&!bridge(x,z)&&(Math.abs(x-stream(z))<1.91||lake(x,z)<1);
  }
  function natural(x,z){
    const d=Math.min(Math.abs(x-stream(z)),1.91+(lake(x,z)-1)*5.6);
    const high=3.4*smooth(8,18,-z)+2.7*smooth(21,31,-x)+2.1*smooth(19,30,x)
      +1.7*smooth(12,21,z)+.26*Math.sin(.46*x+.12*z)*smooth(19,30,Math.abs(x));
    const level=z>11?1.63*smooth(11,14,z):z< -11?3.27*smooth(10,14,-z):0;
    const bank=smooth(1.58,3.05,d);
    const ground= -.52+bank*(.52+high*smooth(3.96,10,d))*(1-smooth(11,14,Math.abs(z)))+
      bank*(level+smooth(24,33,Math.abs(x))*1.8)*smooth(3.96,10,d)*smooth(11,14,Math.abs(z))+
      .52*bank*smooth(11,14,Math.abs(z));
    // The two terraces share a level apron with the bakery tables and post yard.
    const terrace=smooth(8,12,z)*smooth(11.5,15,Math.abs(x))*(1-smooth(24.7,30,Math.abs(x)));
    return ground+(1.32-ground)*terrace;
  }
  // Model origin = top of the pad. Its stone skirt continues below grade.
  // x,z, width/depth at the plinth, scale, rotation, depth of the front step.
  const pads=[
    ['Clock',9.3,-8.25,3,3,.91,0,.22],
    ['Barn',-19.41,-7.42,5.9,4.32,1,-.13,.34],
    ['Cafe',-20.5,12.53,5.9,4.32,.99,0,.66],
    ['Cottage',20,12.25,5.9,4.32,.94,0,.66],
    ['Mill',-15.38,-20.15,3.82,3.82,1,0,.22],
    ['Cottage',32,-20,5.9,4.32,.87,-.19,.66],
    ['Barn',-32,18,5.9,4.32,.86,.14,.34]
  ].map(([model,x,z,w,d,size,yaw,porch])=>{
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return {model,x,z,w:w*size/2,d:d*size/2,c,s,size,yaw,porch:porch*size,y:natural(x,z)};
  });
  function inside(o,x,z,margin=0){
    const dx=x-o.x,dz=z-o.z;
    return Math.abs(dx*o.c-dz*o.s)<o.w+margin && Math.abs(dz*o.c+dx*o.s)<o.d+margin;
  }
  function shoulder(x,z,raw){
    const a=Math.abs(z);
    if(a>=45||a<=24||Math.abs(x)>22)return raw;
    // Take the union of the inlet and the lake, retaining the full boat channel.
    const d=z>0?Math.min(springBank(x,z),(lake(x,z)-1)*5.6):springBank(x,z);
    // Extend the bank beyond the old 32 m boundary to avoid a steep wall.
    const span=1.58+11.74*smooth(25,31,a);
    const bed=-.91+1.14*smooth(-.87,.68,d);
    return raw+(bed-raw)*smooth(24,26,a)*(1-smooth(.47,span,d));
  }
  function land(x,z){
    const w=root.Trail.wild,edge=w.edge(x,z);
    if(edge>0){
      let rim=w.height(x,z);
      if(edge<6){
        const base=natural(x,z);
        rim=base+(rim-base)*smooth(0,6,edge);
      }
      const raw=shoulder(x,z,rim);
      const y=w.roadNet?w.roadNet.grade(x,z,raw):raw;
      const bed=w.plotGrade?w.plotGrade(x,z,y):y;
      const terrace=w.yards?w.yards.grade(x,z,bed):bed;
      return w.skyRoutes?w.skyRoutes.grade(x,z,terrace):terrace;
    }
    const raw=shoulder(x,z,natural(x,z));
    for(const o of pads){
      const dx=x-o.x,dz=z-o.z;
      if(Math.abs(dx)>8||Math.abs(dz)>8)continue;
      const u=Math.abs(dx*o.c-dz*o.s),v=dz*o.c+dx*o.s;
      const dist=Math.hypot(Math.max(0,u-o.w),Math.max(0,-v-o.d,v-o.d-o.porch));
      // One full terrain grid diagonal beyond the rim keeps triangles flat.
      if(dist<3.55)return o.y+(raw-o.y)*smooth(.38,3.55,dist);
    }
    return raw;
  }
  function floor(x,z){
    if(Math.abs(z)>32||Math.abs(x)>48){
      const deck=root.Trail.wild.crossing?.(x,z);
      if(deck!=null)return deck;
      const h=land(x,z);
      return h<-.085?(root.Trail.wild.roadNet?.deck(x,z)??Math.max(h,-.265)):h;
    }
    if(dock(x,z))return .14;
    if(bridge(x,z)) return .062+.19*Math.max(0,1-Math.pow((x-stream(crossings.find(v=>Math.abs(z-v)<1.33)))/3.65,2));
    return wet(x,z)?-.265:land(x,z);
  }
  function zone(p){
    if(root.Trail.wild.edge(p.x,p.z)>0)return root.Trail.wild.regions[root.Trail.wild.sector(p.x,p.z)].name;
    if(Math.abs(p.x-stream(p.z))<2.99&&p.z<17.1) return '溪谷木桥';
    return root.Trail.areas[root.Trail.area(p)][0];
  }
  function world(){
    const W=root.Trail.wild;
    const state={wet,floor,footing:W.footing};
    const decor=[], solids=[], hides=[], cells=new Map();
    function add(model,x,z,size=1,yaw=0,offset=0){decor.push({model,x,z,size,yaw,offset});}
    function box(x,z,w,d,opaque=true,kind='',yaw=0){
      const b={x,z,w:w/2,d:d/2,opaque,kind,open:false,c:Math.cos(yaw),s:Math.sin(yaw)};
      const ew=Math.abs(b.w*b.c)+Math.abs(b.d*b.s),ed=Math.abs(b.d*b.c)+Math.abs(b.w*b.s);
      solids.push(b);
      for(let i=Math.floor(x-ew-1);i<=x+ew+1;i++)for(let j=Math.floor(z-ed-1);j<=z+ed+1;j++){
        const k=i*128+j;
        if(!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(b);
      }
      return b;
    }
    function solid(model,x,z,w,d,s=1,rot=0,opaque=true){add(model,x,z,s,rot);box(x,z,w,d,opaque);}
    function tree(x,z,s=1,apple=false){
      solid(apple?'Tree1Root':z< -10&&x>9?'TreeFir':'Tree0Root',x,z,.56*s,.56*s,s,x*.64);
    }
    function hedge(x,z){add('Hedge',x,z,1.16);hides.push(pos(x,z));}
    add('FountainRoot',9,2);
    box(9,2,2.86,2.86,true,'basin');
    for(const o of pads){
      add(o.model,o.x,o.z,o.size,o.yaw);
      box(o.x,o.z,o.w*2,o.d*2,true,'building',o.yaw);
    }
    solid('MailboxRoot',4.28,.21,.62,.59,1.13,0,false);
    solid('Stall',14.34,1.12,1.82,.96,1,0,false);
    solid('Directions',1.25,.37,.36,.35,1,0,false);
    hedge(13.7,5.43); hedge(2.85,5.67);hedge(18.9,-1);
    tree(1.46,-3.58,1.23);tree(19.21,4.69,1.1,true);
    tree(14.64,-6.28,1.22);tree(4.56,-8.48,1.06);
    for(const [x,z] of [[3.69,-4.15],[15.88,-4.53],[-10.3,-4.59]]){
      solid('OrchardWall',x,z,4,.45,1,.015,false);
      for(let i=0;i<3;i++)add('Verge',x-1.5+i*.66,z+.44,1-i*.126,i);
    }
    for(const [x,z] of [[.22,.74],[1.18,-2.62],[5.04,-4.01],[12.04,-4.47],[16.46,-3.95],[-10.2,-1.56],[-16.2,-5.12],[-7.74,5.37],[-18.35,4.65],[17,7.17]])add('Verge',x,z,.93,x);
    tree(1.87,13.62,.97);tree(15.31,10.4,1.01);


    tree(-10.38,-6.26,1.13,true);tree(-24.42,-4.6,.97);
    solid('Strawman',-18.35,.16,.53,.45,1,0,false);
    solid('Crate',-11.6,.25,.89,.89,1.05,0,false);
    solid('Directions',-8.27,3.57,.43,.37,1,0,false);
    for(const z of [.04,3.91]) solid('Garden',-14.98,z,3.86,1.48,1,0,false);
    for(const z of [-2,-.02,4.02,6.02]) add('Rail',-8.8,z,1,Math.PI/2);
    box(-8.8,-1, .17,4,false);box(-8.8,5,.17,4,false);
    const gate=box(-8.8,2,.2,2,false,'gate');gate.open=true;
    for(let i=0;i<6;i++)if(i!==2)add('Rail',-9.8-i*2,7);
    box(-10.8,7,4,.18,false);box(-17.8,7,6,.18,false);
    const hatch=box(-13.8,7,2,.18,false,'hatch');
    for(let k=0;k<4;k++)add('Rail',-20.8,6-k*2,1,Math.PI/2);
    box(-20.8,3,.18,8,false);
    tree(-10.17,5.77,.875,true);tree(-23.2,5.76,1.04,true);
    hedge(-10.58,-1.84);hedge(-17.54,5.65);hedge(-7.42,-.78);
    solid('Hay',-19.46,-1.54,1.04,1.16);solid('Hay',-20.72,-1.82,1.04,1.16);
    // Neighbouring hills, waystations and orchards.
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)tree(-25.5-4.33*i,-9+j*5.02,.88+((i+j)%3)*.14,true);
    // A clearing between the woods and the lakeside garden.
    for(const [x,z] of [[-23,21],[15.8,22],[-9.1,-18.4],[23,-17.6],[8.8,18.6]])hedge(x,z);
    for(const x of [-22,-18]){
      add('Rail',x,-16.2);box(x,-16.2,2,.14,false);
    }
    const fold=box(-20,-16.2,1.94,.15,false,'fold');
    for(const x of [-23,-17.86])for(const z of [-17.2,-19.2]){
      add('Rail',x,z,1,Math.PI/2);box(x,z,.15,2,false);
    }
    for(const x of [-22,-20,-18]){add('Rail',x,-20.2);box(x,-20.2,2,.15,false);}
    const lock=box(23,18.8,1.95,.2,false,'lock');
    for(const x of [21,25]){add('Rail',x,18.8);box(x,18.8,2,.16,false);}
    for(const [x,z] of [[-17.06,14.61],[-23.67,15.17]])solid('Planter',x,z,.69,.69,.91,.19,false);
    add('Verge',-16.51,14.61,.92,.26);
    add('Verge',-23.94,15.56,.86,-.41);
    // Keep the bakery aisle open while respecting the worktop and tea stands.
    for(const [id,,,x,z] of root.Trail.cargo){
      const stand=root.Trail.foodStands[id];
      if(stand)box(x,z,stand[2],stand[3],false);
    }
    for(const [model,x,z,w,d] of root.Trail.racks){
      if(model==='Laundry')for(const side of [-1,1])box(x+side*1.41,z,.15,.15,false);
      else box(x,z,w,d,false);
    }
    box(-20.1,17,.45,.4,false);
    for(const [x,z,w,d] of [[-22.4,15.26,1.57,1.29],[-17,18.1,1.46,1.46],[17.6,-18,2.3,1.99],[20.7,-17.2,.85,.81],[22.04,15.3,.42,.45]])box(x,z,w,d,false);
    for(const [x,z] of [[-24.5,14.8],[23,14.8],[-12.1,-19.7],[12,-17],[8.8,21.8]])add('Lantern',x,z);
    for(const [x,z] of [[14,-19],[20,-21],[25,-15],[11,-12],[22,-10],[26,-20]])tree(x,z,1.18);
    
    for(const [x,z] of [[12.87,-3.89],[.26,3.78],[-6.88,.52],[-20.96,8.52],[19,5.5],[1.3,-12.2],[-15.92,9.22]]){
      solid('Lantern',x,z,.33,.33,1,0,false);
    }
    for(const [x,z] of [[11.26,-6.51],[22.4,-1.85],[-17.37,-4.45]]){
      solid('Planter',x,z,.77,.77,1,0,false);
    }
    for(const [x,z] of [[3.46,-3.25],[-15.78,12.9],[15.7,14.16]]){
      solid('Bench',x,z,2.1,.71,1,0,false);
    }
    for(const [x,z] of [[-26,19],[25,19],[26,-9],[4,-13],[-13,15],[-12,-16],[30,3],[-31,2],[7,15]]) {
      hedge(x,z);add('Directions',x+1.28,z-.08);
    }
    let seed=17;
    function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for(let i=0;i<215;i++){
      const x=rnd()*84-42,z=rnd()*60-30;
      if(lake(x,z)<1.25||(z>10&&x>-26&&x<27)||(z< -10&&x>-25&&x<26&&z>-22))continue;
      if((x>-24&&x<20&&z>-11&&z<11)||Math.abs(x-stream(z))<4 || (x<-23&&z>-11&&z<9)) continue;
      if((Math.abs(z-3)<3.6&&Math.abs(x)>33)||(Math.abs(x-10)<4.3&&Math.abs(z)>21))continue;
      if(crossings.some(v=>Math.abs(z-v)<1.83)|| Math.abs(Math.abs(x)-14)<1.52||Math.abs(x-8)<1.65)continue;
      if(decor.some(o=>Math.hypot(o.x-x,o.z-z)<(['Cottage','Barn','Cafe'].includes(o.model)?5.6:3.3)))continue;
      // Leave a view down the old barn's central aisle from the village path.
      const size=.82+rnd()*.82;
      if(x>-36&&x< -27&&z>23)continue;
      tree(x,z,size,i%6===0);
    }
    function hidden(p){
      if(W.edge(p.x,p.z)<8)return hides.some(h=>dist(h,p)<.95);
      if(p.quiet&&!p.honk&&Math.abs(W.cover(p.x,p.z))>.68)return true;
      return W.cell(W.ix(p.x),W.iz(p.z)).props.some(o=>o.model==='Hedge'&&dist(o,p)<.89*o.size);
    }
    function blocked(x,z,human=false,margin=.31){
      if(!W.inside(x,z)||(human&&state.wet(x,z))||root.Trail.roofs?.yardBlocked(x,z,margin)||state.blocks?.(x,z,margin))return true;
      const edge=W.edge(x,z);
      if(edge>6)return root.Trail.caveWall(x,z,margin)||W.solid(x,z,margin);
      if(edge>0&&W.ruinWall?.(x,z,margin))return true;
      const list=cells.get(Math.floor(x)*128+Math.floor(z));
      if(!list)return false;
      return list.some(o=>!o.open && inside(o,x,z,margin));
    }
    function sight(a,b){
      const n=Math.ceil(dist(a,b)/.18);
      for(let i=1;i<n;i++){
        const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
        const edge=W.edge(x,z);
        if(edge>6){if(state.blocks?.(x,z,0)||W.solid(x,z,0))return false;continue;}
        if(edge>0&&W.ruinWall?.(x,z,0))return false;
        const list=cells.get(Math.floor(x)*128+Math.floor(z));
        if(list&&list.some(o=>o.opaque&&!(o.kind==='basin'&&b.target==='spring')&&inside(o,x,z)))return false;
      }
      return true;
    }
    function clear(a,b,human){
      const n=Math.ceil(dist(a,b)/.14);
      for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,human))return false;
      return true;
    }
    // Grid A* with a binary heap. Shortcuts and manual movement use identical bounds.
    const width=153, count=width*105;
    // Search one sliding half-metre grid. A long journey never allocates a
    // full-world A* grid. Local detours can go outside the old village bounds.
    let ox=0,oz=0;
    const index=p=>Math.round((p.z-oz+26)*2)*width+Math.round((p.x-ox+38)*2);
    const point=k=>pos(k%width*.5-38+ox,Math.floor(k/width)*.5-26+oz);
    function near(p,human,from){
      let best,score=Infinity;
      const q=pos(Math.round(clamp(p.x,-W.X,W.X)*2)/2,Math.round(clamp(p.z,-W.Z,W.Z)*2)/2);
      for(let r=0;r<=14;r++){
        for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
          if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;
          const t=pos(q.x+u*.5,q.z+v*.5);
          if(blocked(t.x,t.z,human))continue;
          const d=dist(p,t)+(from?dist(t,from)*.19:0);
          if(d<score){score=d;best=t;}
        }
        if(best)break;
      }
      return best;
    }
    // One scratch grid per world. The generation tag avoids clearing
    // 16,065 cells and allocating three typed arrays on every detour.
    const prev=new Int32Array(count),cost=new Float32Array(count);
    const visited=new Uint32Array(count),done=new Uint32Array(count);
    let generation=0;
    function segment(a,b,human){
      ox=Math.round(a.x+b.x)*.5;oz=Math.round(a.z+b.z)*.5;
      if(clear(a,b,human))return [pos(b.x,b.z)];
      const first=near(a,human),last=near(b,human,a);
      if(!first||!last)return [];
      const start=index(first),end=index(last),heap=[];
      if(++generation>0xffffffff){generation=1;done.fill(0);visited.fill(0);}
      prev[start]=-1;visited[start]=generation;
      function push(k,f){
        let i=heap.length;
        while(i>0&&heap[(i-1)>>1].f>f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1;}
        heap[i]={k,f};
      }
      function pop(){
        const top=heap[0],tail=heap.pop();
        if(heap.length){
          let i=0;
          while(2*i+1<heap.length){
            let j=i*2+1;
            if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
            if(heap[j].f>=tail.f)break;
            heap[i]=heap[j];i=j;
          }
          heap[i]=tail;
        }
        return top.k;
      }
      cost[start]=0;push(start,0);
      while(heap.length){
        const k=pop();if(done[k]===generation)continue;done[k]=generation;
        if(k===end)break;
        const p=point(k);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          if(!i&&!j)continue;
          const q=pos(p.x+i*.5,p.z+j*.5),l=k+i+j*width;
          if(l<0||l>=count||done[l]===generation||k%width+i<0||k%width+i>=width||blocked(q.x,q.z,human))continue;
          const c=cost[k]+(i&&j?1.414:1);
          if(visited[l]===generation&&cost[l]<=c||!clear(p,q,human))continue;
          visited[l]=generation;
          cost[l]=c;prev[l]=k;push(l,c+2*dist(q,last));
        }
      }
      if(done[end]!==generation)return [];
      const chain=[];
      for(let i=end;i!==-1;i=prev[i])chain.unshift(point(i));
      if(clear(last,b,human))chain.push(pos(b.x,b.z));
      const result=[];
      for(let i=0;i<chain.length;){
        let j=chain.length-1;
        while(j>i&&!clear(result.at(-1)||a,chain[j],human))j--;
        result.push(chain[j]);i=j+1;
      }
      return result;
    }
    // Recurring work shifts share routes. Include all moving barriers in
    // the key and always return independent waypoints for follow()/shift().
    const patrols=new Map();
    function path(a,b,human=false){
      if(!human||Math.abs(a.x)>38||Math.abs(a.z)>26||Math.abs(b.x)>38||Math.abs(b.z)>26)return plan(a,b,human);
      const key=a.x+','+a.z+','+b.x+','+b.z+','+(+gate.open+2*fold.open+4*lock.open);
      let route=patrols.get(key);
      if(!route){
        route=plan(a,b,human);
        if(patrols.size>=192)patrols.delete(patrols.keys().next().value);
        patrols.set(key,route);
      }
      return route.map(p=>pos(p.x,p.z));
    }
    function plan(a,b,human){
      if(!Number.isFinite(b.x+b.z))return [];
      const goal=pos(clamp(b.x,-W.X,W.X),clamp(b.z,-W.Z,W.Z));
      const n=Math.max(1,Math.ceil(dist(a,goal)/32));
      if(n===1)return segment(a,goal,human);
      // Residents investigate locally and return to their own district.
      if(human&&n>3)return [];
      const route=[];
      for(let i=1;i<=n;i++){
        const end=pos(a.x+(goal.x-a.x)*i/n,a.z+(goal.z-a.z)*i/n);
        const from=route.at(-1)||a;
        const stop=i<n&&blocked(end.x,end.z,human)?near(end,human,from):end;
        if(!stop)return [];
        const leg=segment(from,stop,human);
        if(!leg.length)return [];
        route.push(...leg);
      }
      return route;
    }
    return Object.assign(state,{decor,solids,hides,gate,hatch,fold,lock,blocked,clear,hidden,sight,path,near});
  }
  function boatBob(t){return .029*Math.sin(2.69*t)+.011*Math.sin(4.11*t+.41);}
  // The simulation never changes speed with the GPU budget. Two thresholds
  // keep brief loading spikes and alternating frame times from changing tiers.
  function quality(){
    let slow=0,fast=0,base=1.5;
    const q={tier:0,tiles:0,pending:0};
    function apply(tier){
      q.tier=tier;slow=fast=0;
      q.density=[1,.81,.64][tier];q.ratio=base*[1,.84,.68][tier];
      q.particles=Math.round((q.profile==='pc'?156:84)*q.density);
      q.upload=q.profile==='pc'&&!tier?3:tier===2?1:2;
      return true;
    }
    function configure({tablet=false,touch=false,width=1280,height=720}={}){
      q.profile=tablet||touch&&Math.min(width,height)>=680?'tablet':touch||width<620?'phone':'pc';
      base={pc:1.5,tablet:1.25,phone:1.15}[q.profile];
      q.pixels={pc:4800000,tablet:2600000,phone:1800000}[q.profile];
      apply(0);return q;
    }
    function step(dt){
      if(!(dt>0&&dt<=.125))return false;
      slow=dt>.037?slow+dt:Math.max(0,slow-dt*1.75);
      fast=dt<.023?fast+dt:Math.max(0,fast-dt*5);
      if(slow>=1.2&&q.tier<2)return apply(q.tier+1);
      if(fast>=4.5&&q.tier>0)return apply(q.tier-1);
      return false;
    }
    return Object.assign(configure(),{configure,step});
  }
  root.Trail={quality,boatBob,pads,inside,world,clamp,dist,pos,lake,dock,stream,springBank,crossings,bridge,wet,floor,land,zone,smooth};
})(globalThis);

