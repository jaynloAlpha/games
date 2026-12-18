const path=require('node:path'),dir=path.resolve(process.argv[2]||path.join(__dirname,'../../games/honk-trail'));
for(const f of ['world','wild','townships','explore','wildlife','chapter','life','districts','roads','expedition','beak','roofs','caves','ecology','simulation']){
  const file=path.join(dir,f+'.js');
  if(['beak','roofs','caves','ecology'].includes(f)&&!require('node:fs').existsSync(file))continue; // previous baselines
  require(file);
}
const T=Trail, g=T.newGame(),map=g.map;
const median=r=>r.sort((a,b)=>a-b)[r.length>>1];
function bench(name,n,fn){
  const runs=[];
  for(let j=0;j<6;j++){
    const start=performance.now();let check=0;
    for(let k=0;k<n;k++)check+=fn(k)||0;
    if(j)runs.push(performance.now()-start);
    if(j===5)console.log(name,n,median(runs).toFixed(2)+' ms',Math.round(check));
  }
}
const routes=g.npcs.flatMap(n=>n.routine.map(([x,z],i,a)=>({x,z,b:{x:a[(i+1)%a.length][0],z:a[(i+1)%a.length][1]}})));
bench('villager patrols',routes.length*5,k=>{const p=routes[k%routes.length];return map.path(p,p.b,true).length;});
for(const [name,x,z] of [['village',6,5],['upland',325,417]]){
 const game=T.newGame();Object.assign(game.goose,{x,z});
 bench(name,1800,k=>{if(k%120===0)game.walk(k%240?1:-1,0);game.tick(1/60);return game.goose.x});
}
