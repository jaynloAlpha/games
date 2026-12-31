// Build with node art-source/cat-duel/build.cjs. Requires Playwright with Chrome.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,140))});
  page.setDefaultTimeout(6000);
  await page.goto(pathToFileURL('target/cat-duel.html').href);
  await page.evaluate(()=>{
    const original=Arena.prototype.draw;
    Arena.prototype.draw=function(g){window.a=this;window.g=g;return original.call(this,g)};
  });
  await page.waitForFunction(()=>window.g?.phase==='menu');
  await page.click('#duo');
  await page.waitForFunction(()=>window.g?.phase==='select');
  for(let i=0;i<4;i++){
    assert.equal(await page.evaluate(()=>a.venue),i);
    await page.click('#nextVenue');
  }
  await page.keyboard.press('q');
  assert.equal(await page.evaluate(()=>a.venue),3);
  await page.screenshot({path:'target/stage-select.png'});
  await page.click('#fight');
  await page.waitForFunction(()=>g.phase==='fight');
  assert.equal(await page.evaluate(()=>a.venue),3);
  await page.keyboard.down('a');await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>g.cats[0].x===Duel.bounds.left&&g.cats[1].x===Duel.bounds.right);
  await page.keyboard.up('a');await page.keyboard.up('ArrowRight');
  await page.waitForFunction(()=>a.zoom<.70);
  await page.screenshot({path:'target/stage-wide.png'});
  const report=await page.evaluate(()=>{
    const all={};
    const sample=(name,mode,w=1280,h=720)=>{
      const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=Math.round(h/w*1440);
      const ctx=sheet.getContext('2d');
      const x=720,y=sheet.height/2;
      for(let i=0;i<4;i++){
        const game=new Duel.Match(()=>{},[2,1]);
        game.solo=false;game.phase='fight';game.tick=120;
        const [b,d]=game.cats;
        a.resize(w,h,1);a.reset();a.venue=i;
        if(mode==='left'){b.x=Duel.bounds.left;d.x=b.x+337}
        if(mode==='right'){d.x=Duel.bounds.right;b.x=d.x-337}
        if(mode==='wide'){b.x=Duel.bounds.left;d.x=Duel.bounds.right}
        if(mode==='air'){b.y=193;b.state='air'}
        if(mode==='close'){b.x=477;d.x=803}
        for(let j=0;j<140;j++)a.step(game);
        a.draw(game);
        if(name==='stages')all['venue-'+i]=a.canvas.toDataURL().split(',')[1];
        ctx.drawImage(a.canvas,(i%2)*x,Math.floor(i/2)*y,x,y);
      }
      all[name]=sheet.toDataURL().split(',')[1];
    };
    sample('stages','default');sample('stage-left','left');sample('stage-right','right');
    sample('stage-apex','air');sample('stage-mobile','close',1570);
    sample('stage-separation','wide');
    return all;
  });
  for(const [name,png] of Object.entries(report))fs.writeFileSync('target/'+name+'.png',Buffer.from(png,'base64'));
  await page.reload();await page.waitForFunction(()=>document.querySelectorAll('#portraits button').length===12);
  await page.click('#practice');
  assert.equal(await page.textContent('#venueName'),'雪灯温泉');
  await page.click('#nextVenue');assert.equal(await page.textContent('#venueName'),'落樱台');
  await page.click('#fight');await page.waitForSelector('#openBook');
  assert.deepEqual(errors,[]);
  console.log('4 venues, 6 framings, mirrored inputs, wall separation and practice selection passed');
 }finally{console.log(errors);await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
