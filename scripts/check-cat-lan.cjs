// Start cat-lan --no-open, then run with Node and Playwright (Chrome).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8790/';
const errors = [];

async function test(browser) {
  async function player(mobile = false) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
      isMobile: mobile, hasTouch: mobile
    });
    page.setDefaultTimeout(6500);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    return page;
  }
  async function observe(page) {
    await page.evaluate(() => {
      const draw = Arena.prototype.draw, step = Arena.prototype.step;
      window.trace = [];
      Arena.prototype.draw = function (game) {
        window.game = game;
        draw.call(this, game);
      };
      Arena.prototype.step = function (game) {
        if (game.localSeat !== undefined) trace.push(JSON.stringify([
          game.phase, game.tick, game.freeze, game.time, game.wins, game.cats.map(c => [
            c.hp,c.meter,c.x,c.y,c.vy,c.lift,c.face,c.state,c.frame,c.grip,c.crouch,
            c.launched,c.knockdown,c.airFollow,c.wake,c.motion
          ]), this.venue
        ]));
        step.call(this, game);
      };
    });
  }
  const shot = async (page, name) => {
    if (process.env.CAT_SHOTS) await page.screenshot({path: 'target/lan-' + name + '.png'});
  };
  const host = await player(), guest = await player(true), third = await player();
  const both = async fn => Promise.all([host, guest].map(fn));
  const checkSync = async () => {
    const [a, b] = await both(p => p.evaluate(() => trace));
    assert(a.length > 60);
    assert.deepEqual(a, b);
    console.log(a.length, 'identical frames');
  };
  await host.goto(base);
  await host.waitForSelector('#portraits button', {state:'attached'});
  await shot(host, 'menu');
  await host.click('#lan');
  await shot(host, 'entry');
  await host.click('#create');
  await host.waitForSelector('#qr');
  await shot(host, 'invite');
  const code = await host.textContent('#number');
  const url = 'http://' + await host.inputValue('#address');
  assert.match(code, /^\d{4}$/);
  assert(url.endsWith('/cat/' + code));
  console.log('Invite', url);
  await guest.goto(url);
  await both(p => p.waitForSelector('#connected'));
  await both(observe);
  await host.click('#nextVenue');
  await both(p=>p.waitForSelector('#venueName:has-text("晴海栈桥")'));
  assert(await guest.isDisabled('#nextVenue'));
  await third.goto(url);
  await third.waitForSelector('#roomStatus:has-text("已满")');
  await third.close();
  await host.click('#portraits button:nth-child(3)');
  await guest.tap('#portraits button:nth-child(4)');
  await both(p => p.waitForFunction(() => game.lineup.join() === '2,3'));
  await guest.tap('#fight');
  await host.waitForSelector('#connected:has-text("对方已准备")');
  await shot(host, 'select');
  await shot(guest, 'mobile');
  assert(await guest.isDisabled('#portraits button:nth-child(5)'));
  await guest.tap('#fight');
  await host.waitForSelector('#connected:has-text("选猫")');
  await host.keyboard.press('Enter');
  await host.waitForSelector('#nextVenue:disabled',{state:'attached'});
  await guest.tap('#fight');
  await both(p => p.waitForSelector('#connected:has-text("双方已准备")'));
  await shot(host, 'count');
  await both(p => p.waitForFunction(() => game.phase === 'fight'));
  assert.equal(await guest.locator('.pad').count(), 1);
  await guest.tap('[data-key="heavy"]');
  await host.waitForFunction(() => game.cats[1].state === 'smash');
  // Let the guest's opening pounce finish. Walking toward an active pounce
  // can stun the host before the keyboard attack gets its turn.
  await host.waitForFunction(() => game.cats[1].state === 'ready');
  await host.keyboard.down('d');
  await host.waitForFunction(() => game.cats[1].x - game.cats[0].x < 328);
  await host.keyboard.up('d');
  await host.keyboard.press('k');
  await guest.waitForFunction(() => game.cats[1].hp < 100);
  await shot(guest, 'battle');
  await guest.tap('#pause');
  await both(p => p.waitForSelector('#heading:has-text("暂停")'));
  await checkSync();
  await shot(guest, 'pause');
  await host.click('#resume');
  await guest.waitForSelector('#overlay', {state:'hidden'});
  // Fast-forward only the round timer, keeping input, damage, KO and replay on the real clock.
  await host.click('#pause');
  await both(p => p.waitForSelector('#overlay'));
  await both(p => p.evaluate(() => { game.time = 2; }));
  await guest.tap('#resume');
  await both(p => p.waitForFunction(() => game.round === 2 && game.phase === 'fight'));
  await host.keyboard.down('d');
  await host.waitForFunction(() => game.cats[1].x - game.cats[0].x < 328);
  await host.keyboard.up('d');
  await host.keyboard.press('j');
  await guest.waitForFunction(() => game.cats[1].hp < 100);
  await host.keyboard.press('Escape');
  await both(p => p.waitForSelector('#overlay'));
  await both(p => p.evaluate(() => { game.time = 2; }));
  await host.click('#resume');
  await both(p => p.waitForSelector('#heading:has-text("获胜")'));
  await checkSync();
  await host.click('#resume');
  await guest.waitForSelector('#netMessage:has-text("对方想")');
  await guest.tap('#resume');
  await both(p => p.waitForFunction(() => game.round === 1 && game.phase === 'fight'));
  // Use the real input paths for both chords. The two fighters are still out of reach.
  await host.click('#pause');
  await both(p=>p.waitForSelector('#overlay'));
  await both(p=>p.evaluate(()=>{for(const cat of game.cats)cat.meter=100;}));
  await guest.tap('#resume');
  await both(p=>p.waitForSelector('#overlay',{state:'hidden'}));
  await host.keyboard.down('s');
  await host.keyboard.press('k');
  await host.keyboard.up('s');
  await guest.waitForFunction(()=>game.cats[0].state==='art' && game.cats[0].meter===50);
  await guest.waitForFunction(()=>game.cats[0].state==='ready');
  const cdp=await guest.context().newCDPSession(guest);
  const points=[];
  for(const key of ['down','heavy']){
    const box=await guest.locator('[data-key="'+key+'"]').boundingBox();
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:points.length+1});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    if(key==='down')await guest.waitForSelector('[data-key="heavy"].charged');
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await host.waitForFunction(()=>game.cats[1].state==='art' && game.cats[1].meter===50);
  await host.waitForFunction(()=>game.cats.every(c=>c.state==='ready' && !c.y && !c.locked));
  await guest.tap('#pause');
  await both(p=>p.waitForSelector('#overlay'));
  await checkSync();
  console.log('Keyboard and multi-touch half-bar techniques passed');
  // Restore the opening spacing while paused, then use only network inputs.
  await both(p=>p.evaluate(()=>{
    for(const c of game.cats) Object.assign(c,{x:c.id?935:345,hp:100,slide:0,vx:0});
  }));
  await host.click('#resume');
  await both(p=>p.waitForSelector('#overlay',{state:'hidden'}));
  await host.keyboard.down('d');
  await host.waitForFunction(()=>game.cats[0].keys.has('right'));
  await host.keyboard.press('k');
  await host.keyboard.up('d');
  await guest.waitForFunction(()=>game.cats[0].state==='rush').catch(async e=>{
    console.error(await guest.evaluate(()=>trace.slice(-390).filter((_,i)=>i%30===0)));
    throw e;
  });
  await host.waitForFunction(()=>Duel.canChase(game.cats[0]));
  await host.keyboard.press('j');
  await guest.waitForFunction(()=>game.cats[0].state==='chase' && game.cats[0].combo===2);
  await shot(guest,'air');
  await host.waitForFunction(()=>game.cats.every(c=>c.state==='ready'));
  await host.click('#pause');
  await both(p=>p.waitForSelector('#overlay'));
  await checkSync();
  await both(p=>p.evaluate(()=>{
    for(const c of game.cats) Object.assign(c,{x:c.id?935:345,hp:100,slide:0,vx:0});
  }));
  await guest.tap('#resume');
  await both(p=>p.waitForSelector('#overlay',{state:'hidden'}));
  points.length=0;
  for(const key of ['left','heavy']){
    const box=await guest.locator('[data-key="'+key+'"]').boundingBox();
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:points.length+1});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    if(key==='left')await guest.waitForSelector('[data-key="heavy"].rushing');
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  // Poll on animation frames. Locator retries can skip the entire chase window.
  const quick=await guest.locator('[data-key="light"]').boundingBox();
  await guest.waitForFunction(()=>document.querySelector('[data-key="light"].chasing')).catch(async e=>{
    console.error(await guest.evaluate(()=>trace.slice(-394).filter((_,i)=>i%30===0)));
    throw e;
  });
  await guest.touchscreen.tap(quick.x+quick.width/2,quick.y+quick.height/2);
  await host.waitForFunction(()=>game.cats[1].state==='chase' && game.cats[1].combo===2);
  await guest.tap('#pause');
  await both(p=>p.waitForSelector('#overlay'));
  await checkSync();
  console.log('Keyboard and mobile rush, launcher and follow-up passed');
  async function setupClose() {
    // Both clients use the same training fixture before resuming the room clock.
    await both(p=>p.evaluate(()=>{
      game.startRound();
      game.phase='fight';
      game.tick=80;
      for (const c of game.cats) Object.assign(c,{x:c.id?791:489,meter:100});
    }));
    await host.click('#resume');
    await both(p=>p.waitForSelector('#overlay',{state:'hidden'}));
  }
  async function pauseAndCompare() {
    await host.click('#pause');
    await both(p=>p.waitForSelector('#overlay'));
    await checkSync();
  }
  await setupClose();
  const downBack=await guest.locator('[data-key="lowGuard"]').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
    x:downBack.x+downBack.width/2,y:downBack.y+downBack.height/2,id:1
  }]});
  await host.waitForFunction(()=>Duel.guardBand(game.cats[1])==='蹲防' && game.cats[1].frame>=6);
  await shot(guest,'guard');
  await host.keyboard.down('s');
  await host.keyboard.press('j');
  await host.keyboard.up('s');
  await guest.waitForFunction(()=>game.cats[0].state==='sweep' && game.cats[0].blocked);
  assert.equal(await host.evaluate(()=>game.cats[1].hp),100);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await pauseAndCompare();
  for(const id of [0,1]){
    await setupClose();
    if(id) await guest.tap('[data-key="throw"]');
    else await host.keyboard.press('u');
    await both(p=>p.waitForFunction(n=>game.pair?.id===n,id));
    await both(p=>p.waitForFunction(n=>game.cats[1-n].hp===100-game.cats[n].style.toss.damage,id));
    await pauseAndCompare();
  }
  await setupClose();
  await host.keyboard.press('l');
  await guest.waitForFunction(()=>game.cats[1].hp===71 && game.freeze>0);
  await shot(guest,'ultimate');
  await pauseAndCompare();
  console.log('Directional crouch block, sweep, both throws and super freeze in sync');
  // Hold away on the phone while the keyboard player buffers heavy attacks.
  await both(p=>p.evaluate(()=>{
    game.startRound();
    game.phase='fight';
    game.tick=90;
    game.cats[0]=Duel.fighter(0,Duel.bounds.right-306,Roster.find(c=>c.kind==='snow'));
    game.cats[1].x=Duel.bounds.right;
    window.airStart=trace.length;
  }));
  await host.click('#resume');
  await both(p=>p.waitForSelector('#overlay',{state:'hidden'}));
  await host.keyboard.press('k');
  await guest.waitForFunction(()=>game.cats[1].hp===81);
  const back=await guest.locator('[data-key="right"]').boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
    x:back.x+back.width/2,y:back.y+back.height/2,id:1
  }]});
  for(let i=0;i<2;i++){
    await host.waitForFunction(()=>game.cats[0].locked<=8);
    await host.keyboard.press('k');
    if(!i) await guest.waitForFunction(()=>game.cats[1].knockdown==='drop');
  }
  await guest.waitForFunction(()=>game.cats[0].blocked);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await pauseAndCompare();
  const states=await host.evaluate(()=>trace.slice(airStart).map(row=>JSON.parse(row)[5][1]));
  assert.ok(states.some(c=>c[0]===75 && c[4]<0 && c[12]==='drop'));
  assert.ok(states.some(c=>c[0]===75 && !c[3] && c[14]>0));
  assert.equal(states.at(-1)[0],75);
  console.log('Snow corner double heavy, forced landing and guard in sync');
  const commands={dart:'sdj',riposte:'saj',upper:'ssk',pounce:'dsdk',skill:'sdsdj'};
  const pos={};
  for(const [key,control] of Object.entries({s:'down',d:'left',a:'right',j:'light',k:'heavy'})) {
    const box=await guest.locator('[data-key="'+control+'"]').boundingBox();
    pos[key]={x:box.x+box.width/2,y:box.y+box.height/2,id:4};
  }
  const touch=(type,key)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:key?[pos[key]]:[]});
  for(const id of [0,1])for(const [state,keys] of Object.entries(commands)) {
    await setupClose();
    if (id===0) {
      for(const key of keys) await host.keyboard.press(key,{delay:24});
    } else {
      for(let i=0;i<keys.length-1;i++) {
        if(i && keys[i]===keys[i-1]) await touch('touchEnd');
        await touch(!i||keys[i]===keys[i-1]?'touchStart':'touchMove',keys[i]);
      }
      await touch('touchEnd');
      const button=pos[keys.at(-1)];
      await guest.touchscreen.tap(button.x,button.y);
    }
    await both(p=>p.waitForFunction(([n,state])=>game.cats[n].state===state &&
      game.cats[n].connected===game.cats[n].moves[state].beats.length-1,[id,state]));
    await pauseAndCompare();
  }
  console.log('Five commands via keyboard and mirrored touch in sync');
  await guest.close();
  await host.waitForSelector('#roomStatus:has-text("已离开")');
  assert.equal(await host.textContent('#number'), code);
  const rejoin = await player();
  await rejoin.goto(base);
  await rejoin.click('#lan');
  await rejoin.fill('#code', '0000');
  await rejoin.click('#enter');
  await rejoin.waitForSelector('#roomStatus:has-text("找不到")');
  await rejoin.fill('#code', code);
  await rejoin.click('#enter');
  await host.waitForSelector('#connected');
  assert.equal(await host.locator('.readiness.done').count(), 0);
  await host.click('#back');
  await rejoin.waitForSelector('#roomStatus:has-text("房主已离开")');
  await host.click('#duo');
  await host.click('#fight');
  await host.waitForSelector('#controls');
  assert.equal(await host.locator('.pad').count(), 2);
  assert.deepEqual(errors, []);
  console.log('LAN selection, inputs, pause, rematch, disconnect, rejoin and local mode passed');
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless:true });
  try { await test(browser); }
  finally { await browser.close(); }
})().catch(e => { console.error(errors, e); process.exitCode = 1; });
