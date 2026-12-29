// Stream small habitats near the camera. Growth is simulated in commons.js,
// so leaving the area never resets a plant or freezes a chick mid-flight.
(function(T){
  'use strict';
  const {sin,cos,min,max,abs,PI}=Math;
  T.commonsView=function(scene,game,k){
    const {ball,pole,hoop,node,prop}=k,{commons:c,goose:g}=game;
    function visitor(root,id,scale){
      const a=T.liveAnimal(id);a.scale.setScalar(scale);root.add(a);return a;
    }
    const ground=p=>node(scene,p.x,game.map.floor(p.x,p.z),p.z);
    function meadow(p){
      const root=ground(p.nest),nest=node(root);
      prop(nest,'Nest',0,.01,0,.83);
      const young=visitor(root,'magpie',.51),bee=visitor(root,'morpho',.64);
      const eggs=node(root);
      for(const x of [-.115,.115])ball(eggs,0xfff1c8,x,.21,0,.088,.143,.101);
      const b=p.bed,shoot=node(root,b.x-p.nest.x,game.map.floor(b.x,b.z)-root.position.y,b.z-p.nest.z);
      pole(shoot,0x66953c,0,.29,0,.027,.58);
      for(let i=-1;i<=1;i+=2)ball(shoot,0x8da537,i*.139,.345,0,.202,.083,.108).rotation.z=i*.48;
      const blossom=node(shoot,0,.58,0);
      for(let i=0;i<5;i++)ball(blossom,0xffdc94,.114*cos(1.257*i),.031,.114*sin(1.257*i),.103,.059,.108);
      ball(blossom,0xdf7c1e,0,.108,0,.091);
      const fruit=ball(shoot,0xec7645,0,.613,0,.174,.202,.162);
      const puddle=p.pool&&ground(p.pool);
      let frogs,heron,ripple,previous=game.time;
      if(puddle){
        const water=ball(puddle,0x699fa0,0,.02,0,1.56,.042,1.059);water.castShadow=false;
        ripple=hoop(puddle,0xb5dbca,.066,.52);
        frogs=[visitor(puddle,'frog',.91),visitor(puddle,'frog',.7)];
        if(b.i===0)heron=visitor(puddle,'egret',.9);
      }
      return (t,show)=>{
        root.visible=show;
        if(puddle)puddle.visible=show&&c.water>.15;
        if(!show)return;
        const stage=p.phase;
        shoot.scale.y=stage===0?.22+min(.77,p.age*.073):stage>3?.41:1;
        blossom.visible=stage===1;fruit.visible=stage===2;
        nest.visible=stage>=3;eggs.visible=stage===3;
        bee.visible=stage===1&&!p.flight;
        if(bee.visible){
          bee.position.set(shoot.position.x+.42*sin(t*2),shoot.position.y+.86+.21*cos(3*t),shoot.position.z+.42*cos(t*2));
          T.animalPose(bee,t,1);
        }
        young.visible=stage>=4;
        if(young.visible){
          const flight=stage===4?0:min(1,p.age*.29),s=sin(t*3+b.i);
          young.position.set(2*sin(t)*flight,.24+max(0,s)*.067+flight*(1.15+.26*s)+max(0,p.age-11)*flight,1.61*cos(t)*flight);
          young.rotation.y=flight?t+PI/2:.37*s;
          T.animalPose(young,t,flight,.31*max(0,s));
        }
        if(!puddle?.visible)return;
        const size=T.smooth(.1,.74,c.water);puddle.scale.setScalar(size);
        ripple.scale.setScalar(.32+.26*sin(t*3));
        for(const [i,f] of frogs.entries()){
          f.visible=c.water>.34+.31*i;
          const a=t*(1.8+i*.327)+i*PI,u=max(0,sin(2*a));
          f.position.set(.757*cos(a),.067+.293*u,.683*sin(a));
          f.rotation.y=-a;T.animalPose(f,t,u);
        }
        if(heron){
          const spook=T.dist(g,p.pool)<2.97||p.flight>0;
          heron.visible=c.water>.58;
          const dt=T.clamp(game.time-previous,0,.12);previous=game.time;
          const air=T.clamp(heron.position.y+dt*(spook?2.35:-1.41),0,1);
          heron.position.set(-.97-.58*air,air,.29);heron.rotation.y=1.72;
          T.animalPose(heron,t,air,max(0,sin(t*2.7)));
        }
      };
    }
    const patches=c.plots.map(p=>({p}));
    return t=>{
      for(const a of patches){
        const p=a.p;
        const show=abs(g.x-p.nest.x)<19&&abs(g.z-p.nest.z)<19;
        if(!a.draw&&show)a.draw=meadow(p);
        if(a.draw)a.draw(t,show);
      }
    };
  };
})(globalThis.Trail);
