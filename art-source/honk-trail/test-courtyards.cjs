'use strict';
const assert=require('node:assert/strict');
const root='../../games/honk-trail/';
globalThis.THREE=require(root+'vendor/three-0.149.0.min.js');
const G=globalThis.THREE;
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads',
  'expedition','beak','roofs','caves','ecology','simulation','landscape-view','grove-view','tower-view','heritage-view','craft-view','monument-view'])require(root+name+'.js');
const T=globalThis.Trail,W=T.wild;
function same(a,b,label){assert(Math.abs(a-b)<.001,label+' '+a+' / '+b);}
{
  const p=W.front.list[1],s=T.newGame(),r=s.trip.roof,g=s.goose;
  Object.assign(g,{x:p.x,z:p.z});r.tick(.025);
  assert.equal(r.support(g.x,g.z),null);
  s.wonders.stage[1]=2;
  assert.equal(T.newGame().trip.roof.support(g.x,g.z),null,'bridge leaked to another save');
  r.y=p.base+19;assert(r.land());
  for(let i=0;i<100;i++)r.tick(.025);
  same(r.y,p.base+p.comb.top(0)+.018,'landing');
  const copy=T.newGame();assert(copy.restore(s.save()));assert(copy.trip.roof.on);
  same(copy.trip.roof.y,r.y,'checkpoint');
  for(const sign of [-1,1]){
    g.x=p.x;r.restore(p.x,p.z);
    for(let k=1;k<=p.comb.last;k++){
      const x=p.x+sign*k*p.comb.step;
      assert(r.pass(x,p.z),'walk joint '+k);
      g.x=x;
      for(let i=0;i<12;i++)r.tick(.025);
      same(r.y,p.base+p.comb.top(k)+.018,'stone '+k);
    }
  }
  r.reset();g.x=p.x;s.trip.flight=true;
  for(let i=0;i<30;i++)r.tick(.025);
  assert(r.belowComb&&r.y+2<p.base+p.comb.top(0));
  s.trip.flight=false;r.land();for(let i=0;i<70;i++)r.tick(.025);
  assert(!r.on&&r.y===null);
}
for(const mobile of [false,true]){
  const game=T.newGame(),scene=new G.Scene(),draw=T.monumentView(scene,game,mobile);
  const g=game.goose,w=game.wonders;
  for(const p of W.front.list){
    const {x,z,j}=p;
    for(const near of [false,true]){
      Object.assign(g,{x,z:z+(near?11:142)});
      draw(g);
      const group=scene.children.find(o=>o.visible&&o.position.x===x&&o.position.z===z);
      assert(group,p.label);
      let count=0;
      group.traverse(m=>{
        if(!m.isMesh)return;
        const geo=m.geometry,{color,position,normal,craft}=geo.attributes;
        assert(Number.isFinite(geo.boundingSphere.radius),p.label);
        assert.equal(position.count,normal.count);
        assert.equal(position.count,color.count);
        if(near)assert.equal(position.count,craft.count,p.label);
        assert.equal(geo.index.count%3,0);
        count++;
      });
      assert(count>2);
      if(!near)continue;
      const get=name=>group.getObjectByName(name);
      if(j===1)assert(!get('wax-crossing').visible);
      if(j===11)assert(!get('guardian-eyes').visible);
      if(j===5)assert(get('canvas-3').scale.y<.1);
      w.stage[j]=2;w.active=p;
      for(const age of [0,.65,1.5,Math.PI,5.2]){
        w.age=age;draw(g);
        if(j===1)assert(get('wax-crossing').visible);
        if(j===2)assert(Math.abs(get('timber-car').position.x)<=15);
        if(j===5&&age>=3)assert.equal(get('canvas-3').scale.y,1);
        if(j===8){
          const chain=get('hoist-chain'),bucket=get('ore-skip');
          same(chain.position.y-chain.scale.y,bucket.position.y+1.88,'chain attachment');
          same(chain.position.x,bucket.position.x-1,'horizontal alignment');
          assert(bucket.position.y<13);
        }
        if(j===11)assert(get('guardian-eyes').visible);
      }
    }
  }
}
console.log('OK 16 courtyards, near/far, desktop/mobile, machinery, wax crossing and restore');
