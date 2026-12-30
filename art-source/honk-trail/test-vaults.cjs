'use strict';
const assert=require('node:assert/strict');
for(const name of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation'])require('../../games/honk-trail/'+name+'.js');
const T=globalThis.Trail,W=T.wild;
const s=T.newGame(),g=s.goose,e=s.trip,w=s.wonders,v=w.vaults;
function run(n){for(let i=0;i<n;i++)s.tick(.025);}
function place(p,u,z,y=0){
  e.flight=false;e.roof.reset();s.walk(0,0);s.life.dive=0;
  Object.assign(g,{x:p.x+u,z:p.z+z,speed:0,honk:0,route:[]});
  if(y)Object.assign(e.roof,{on:true,y:p.base+y+.018});
  s.tick(.025);
}
function walk(p,x,z,quiet=false){
  x+=p.x;z+=p.z;
  for(let n=0;n<1120;n++){
    const d=Math.hypot(x-g.x,z-g.z);
    if(d<.12){s.walk(0,0,false,quiet);return;}
    s.walk((x-g.x)/d,(z-g.z)/d,false,quiet);s.tick(.025);
  }
  assert.fail(p.label+' stuck at '+(g.x-p.x)+','+(g.z-p.z)+' aiming for '+(x-p.x)+','+(z-p.z));
}
function until(fn,n=540){
  for(let k=0;k<n&&!fn();k++)run(1);
  assert(fn(),'event not reached');
}
for(const p of W.front.list){
  const h=p.hall,j=p.j,Q=h.stations,r=v.states[j];
  const here=i=>place(p,Q[i].u,Q[i].v,Q[i].y);
  const press=i=>{
    here(i);assert.equal(s.nearest()?.station,i,p.label+' '+Q[i].word);s.use();
  };
  const move=(x,z,rush=false,quiet=false)=>{
    until(()=>{
      const d=Math.hypot(p.x+x-g.x,p.z+z-g.z);
      if(d<.36)return true;
      s.walk((p.x+x-g.x)/d,(p.z+z-g.z)/d,rush,quiet);
    },950);s.walk(0,0,false,quiet);
  };
  switch(j){
    case 0:press(1);assert(!v.complete.has(j));press(0);press(1);break;
    case 1:press(0);s.walk(1,0,true);run(4);assert.equal(r.step,0);press(0);
      for(const pt of h.walks[0].pts.slice(1))move(pt[0],pt[1],false,true);
      s.use();break;
    case 2:press(2);assert.equal(r.step,0);press(1);press(0);press(2);run(206);break;
    case 3:press(0);run(110);press(1);assert(!r.step);press(0);run(110);press(2);press(1);press(2);break;
    case 4:here(0);s.life.dive=1;run(2);assert(r.step);here(1);s.honk();break;
    case 5:press(0);press(1);press(1);break;
    case 6:here(0);s.honk();move(0,-43);s.honk();break;
    case 7:press(0);assert(e.flight);for(const q of Q.slice(1))move(q.u,q.v);break;
    case 8:press(0);s.use();assert(!r.step);press(0);until(()=>r.aux>.69);s.use();break;
    case 9:press(0);move(20,-51,true);s.use();break;
    case 10:{
      const t=h.shafts[0];place(p,t.u,t.v);s.use();run(178);walk(p,27,-47.1);s.use();
      assert(r.step);walk(p,t.u,t.v);s.use();run(180);press(1);break;
    }
    case 11:press(0);run(195);s.walk(1,0);run(3);assert(!r.step);press(0);
      for(const [x,z] of [[7,-26],[7,-35],[-7,-36],[-7,-46],[7,-47],[7,-56],[0,-61]]){
        until(()=>{
          const d=Math.hypot(p.x+x-g.x,p.z+z-g.z);
          if(d<.22)return true;
          if(r.open)s.walk(0,0);
          else s.walk((p.x+x-g.x)/d,(p.z+z-g.z)/d,true);
        });
      }break;
    case 12:press(0);here(1);s.honk();run(78);s.honk();run(34);s.honk();break;
    case 13:press(0);press(0);press(1);here(2);run(116);break;
    case 14:here(0);until(()=>Math.abs(r.aux)<.24);s.use();run(6);until(()=>Math.abs(r.aux)<.26);s.use();break;
    case 15:press(0);for(const q of Q.slice(1))move(-q.u,q.v);break;
  }
  assert(v.complete.has(p.j),p.label+JSON.stringify(r));
  assert(s.notebook.cards.has('restore'+p.j));
  console.log('OK',h.title);
}
const restored=T.newGame();
assert(restored.restore(JSON.parse(JSON.stringify(s.save()))));
assert.equal(restored.wonders.vaults.complete.size,16);
