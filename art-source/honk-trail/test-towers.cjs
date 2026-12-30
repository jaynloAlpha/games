'use strict';
const assert=require('node:assert/strict');
const root='../../games/honk-trail/';
const G=globalThis.THREE=require(root+'vendor/three-0.149.0.min.js');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads',
  'expedition','beak','roofs','caves','ecology','simulation','district-view','landscape-view',
  'grove-view','tower-view','heritage-view','craft-view','monument-view','wonder-view'])require(root+name+'.js');
const T=globalThis.Trail,W=T.wild;
function same(a,b,label){assert(Math.abs(a-b)<.001,label+' '+a+' / '+b);}

let spans=0;
for(const p of W.front.list)for(const route of p.hall.walks)for(const a of route.steps){
  spans++;
  for(let i=0;i<=24;i++)for(const side of [-1,0,1]){
    const x=p.x+a.x+a.c*a.d*i/24+a.s*a.w*side;
    const z=p.z+a.z+a.s*a.d*i/24-a.c*a.w*side;
    const surface=p.base+a.y+(a.b-a.y)*i/24;
    assert(T.land(x,z)<surface+.01,'terrain above walk at '+[p.j,x,z]);
  }
}
assert(spans>0);
for(const mobile of [false,true]){
  const s=T.newGame(),scene=new G.Scene(),render=T.monumentView(scene,s,mobile);
  const a=s.trip.roof,g=s.goose;
  let cars=0;
  for(const p of W.front.list){
    Object.assign(g,{x:p.x,z:p.z});
    render(g);
    const root=scene.children.find(o=>o.visible&&o.position.x===p.x&&o.position.z===p.z);
    const step=root.userData.step;
    if(p.j===13){
      const hot=root.getObjectByName('spring-hot'),cold=root.getObjectByName('spring-cold');
      const book=s.wonders.vaults;
      for(const bits of [0,4,9]){
        book.states[p.j].bits=bits;step();
        if(bits===4)assert(Math.abs(hot.scale.x-cold.scale.x)<.05);
        else assert.equal(hot.scale.x>cold.scale.x,bits>4);
      }
      book.complete.add(p.j);step();
      assert(Math.abs(hot.scale.x-cold.scale.x)<.05);
    }
    for(const t of p.hall.shafts){
      cars++;
      a.reset();
      Object.assign(g,{x:p.x+t.u,z:p.z+t.v});
      step();
      const o=root.getObjectByName('tower-lift-'+t.i);
      assert(o&&o.children.length===1,'one lift mesh at '+[p.j,t.i]);
      const {position:v,normal:n}=o.children[0].geometry.attributes;
      const {ropes,drums,split,axle,hub,radius}=o.userData.rig;
      const drumPoints=[drums,split].map(i=>[v.getX(i),v.getY(i)]);
      const floor=v.getY(0);
      function verify(h){
        step();
        same(o.userData.height,h,'car');
        same(v.getY(0),floor+h,'deck');
        for(const [k,i] of [drums,split].entries()){
          let low=Infinity,high=-Infinity;
          for(let j=ropes;j<drums;j++){
            if((v.getX(j)>0)!==!!k)continue;
            low=Math.min(low,v.getY(j));high=Math.max(high,v.getY(j));
          }
          same(low,h+1.432,'rope hook');
          same(high,axle,'rope winding point');
          const side=k?1:-1,u=side*hub,angle=-side*h/radius;
          const dx=drumPoints[k][0]-u,dy=drumPoints[k][1]-axle;
          same(v.getX(i),u+dx*Math.cos(angle)-dy*Math.sin(angle),'spool x');
          same(v.getY(i),axle+dx*Math.sin(angle)+dy*Math.cos(angle),'spool y');
        }
        const versions=[v.version,n.version];
        step();
        assert.deepEqual([v.version,n.version],versions,'no upload when stationary');
      }
      verify(0);
      for(const down of [false,true]){
        a.board(p,t,down);
        assert(a.lift);
        for(let frame=0;frame<240&&a.lift;frame++){
          a.tick(.025);
          if(a.lift&&frame%15===0)verify(a.y-p.base-.018);
        }
        assert(!a.lift);
        verify(down?0:t.level);
        if(!down){
          a.room={p,t,deck:t.level};
          a.on=false;a.y+=2;
          verify(t.level);
          a.room=null;a.y=p.base+t.level+.018;a.on=true;
        }
      }
    }
  }
  assert.equal(cars,W.front.list.reduce((n,p)=>n+p.hall.shafts.length,0));
  console.log(mobile?'mobile':'desktop',cars,'lifts up and down,',spans,'walks clear');
}
