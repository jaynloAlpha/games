// Inspect the actual fighter renderer, independently from the camera and FX.
const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const tag=process.argv[2]||'rig';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL(process.argv[3]||'target/cat-duel-visuals.html').href);
 await page.waitForFunction(()=>frames.length>0,null,{timeout:8000});
 const sheet=async(name,list,cols=3,w=454,h=312)=>{
   const png=await page.evaluate(({list,cols,w,h})=>{
     const cv=document.createElement('canvas');
     cv.width=w*cols;cv.height=h*Math.ceil(list.length/cols);
     const c=cv.getContext('2d');
     for(const [index,[i,m,at,delta=0,fighter=0]] of list.entries()){
       if(slot!==i||move!==m){slot=i;move=m;prepare()}
       const time=(at==='hit'?contact:at==='end'?frames.findLastIndex(x=>x.game.freeze===1):at)+delta;
       const snap=frames[Math.max(0,Math.min(time,frames.length-1))], cat=snap.game.cats[fighter];
       const pose=Cats.pose(cat,snap.view.motion);
       c.save();c.translate(w*(index%cols),h*Math.floor(index/cols));
       c.beginPath();c.rect(0,0,w,h);c.clip();
       const sky=c.createLinearGradient(0,0,0,h);
       sky.addColorStop(0,'#526484');sky.addColorStop(.89,'#b8bad1');sky.addColorStop(.9,'#898eae');sky.addColorStop(1,'#7786a5');
       c.fillStyle=sky;c.fillRect(0,0,w-1,h-1);
       c.fillStyle='#eef6ff';c.font='bold 15px Microsoft YaHei';
       c.fillText(cat.style.name+' / '+cat.state+' '+cat.frame,14,23);
       c.translate(w*.497,h*.898);c.scale(w/592,w/592);
       if(cat.face<0)c.scale(-1,1);
       if(!cat.y&&!cat.lift){c.fillStyle='#31214b42';c.beginPath();c.ellipse(0,0,140,10,0,0,Math.PI*2);c.fill()}
       Cats.draw(c,cat,snap.view.motion,1,false,pose);
       c.restore();
     }
     return cv.toDataURL('image/png').split(',')[1];
   },{list,cols,w,h});
   fs.writeFileSync('target/'+tag+'-'+name+'.png',Buffer.from(png,'base64'));
 };
 const all=Array.from({length:12},(_,i)=>i);
 await sheet('idle',all.map(i=>[i,-1,10]));
 await sheet('strike',all.map(i=>[i,0,'hit']));
 await sheet('reach',all.map(i=>[i,4,'hit']));
 await sheet('walk',all.map(i=>[i,-1,79]));
 await sheet('guard',all.map(i=>[i,-1,176]));
 await sheet('hurt',all.map(i=>[i,1,'hit',11,1]));
 await sheet('low',all.map(i=>[i,-1,199]));
 await sheet('arcs',[[0,1],[1,9],[2,12],[6,1],[8,11],[10,8]].flatMap(([i,m])=>[-6,-2,0,12].map(d=>[i,m,'hit',d])),4,350,245);
 await sheet('detail',[[0,-1,10],[1,0,'hit'],[2,-1,10],[8,1,'hit']],2,674,464);
 assert.deepEqual(errors,[]);
 console.log(tag,'rig renders passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
