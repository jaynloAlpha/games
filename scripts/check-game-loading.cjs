// Run with Playwright against a running Clay Play server. Set CHROME_PATH for local Chrome.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.CLAY_URL || "http://127.0.0.1:8787";
const useWebkit = process.argv.includes("--webkit");

async function check(browser, slug) {
  const page = await browser.newPage({viewport:{width:768,height:1024},hasTouch:true});
  const errors = [], files = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", res => {
    if (res.status() >= 400) errors.push(res.status()+" "+res.url());
    files.push(new URL(res.url()).pathname);
  });
  // The overlay is transient on localhost. Record the real state changes even
  // if the final image finishes before the test driver gets its first frame.
  await page.addInitScript(() => {
    window.batches = [];
    new MutationObserver(() => {
      const host = document.getElementById("clay-load");
      if (!host || !host.shadowRoot || host.observed) return;
      host.observed = true;
      const bar = host.shadowRoot.querySelector('[role="progressbar"]');
      new MutationObserver(() => {
        if (bar.hasAttribute("aria-valuenow")) {
          window.batches.push([Number(bar.getAttribute("aria-valuenow")),Number(bar.getAttribute("aria-valuemax"))]);
        }
      }).observe(bar, {attributes:true});
    }).observe(document, {childList:true,subtree:true});
  });
  try {
    await page.goto(base + "/play/" + slug,{waitUntil:"domcontentloaded"});
    const frame = await (await page.locator("#frame").elementHandle()).contentFrame();
    await frame.waitForFunction(() => window.ClayLoad && !document.getElementById("clay-load"),null,{timeout:65000});
    await page.locator("#loading.is-hidden").waitFor({state:"attached"});
    const batches = await frame.evaluate(() => window.batches);
    assert.ok(batches.some(([n,total]) => n === total && total > 0),slug);
    assert.ok(batches.every(([n,total]) => n >= 0 && n <= total));
    if (slug==="bucket-captain") {
      const count=files.filter(name => name.includes("/puzzle-") && name.endsWith(".png")).length;
      assert.ok(count>=1 && count<=3,"only load the current puzzle pieces");
    }
    if (slug==="whack-a-mole") assert.ok(!files.some(name => /\/(forest|harbor)\.png$/.test(name)));
    if (slug==="fruit-drift" && await frame.locator("#game").getAttribute("data-renderer")==="3d") {
      assert.ok(!files.some(name=>name.endsWith("/captain-row.png")));
    }
    assert.deepEqual(errors,[]);
    console.log("PASS",slug);
  } finally {
    await page.close();
  }
}

async function retry(browser) {
  const page=await browser.newPage();
  let release;
  const gate=new Promise(resolve => {release=resolve;});
  await page.route("**/games/draw-road/assets/ball.png",async route=>{
    await gate;
    await route.abort();
  },{times:1});
  try {
    await page.goto(base+"/play/draw-road",{waitUntil:"domcontentloaded"});
    const frame=page.frameLocator("#frame");
    const host=frame.locator("#clay-load");
    await host.locator('[role="progressbar"]:not([aria-valuenow="0"])').waitFor();
    await host.getByText(/等待时间较长/).waitFor();
    release();
    await host.getByText("加载遇到问题").waitFor();
    await host.getByRole("button").click();
    await frame.locator("#clay-load").waitFor({state:"detached"});
    const f=await (await page.locator("#frame").elementHandle()).contentFrame();
    await f.waitForFunction(()=>window.DrawRoad && window.DrawRoad.getState().ready);
    console.log("PASS slow request, failure, retry");
  } finally {
    release();
    await page.close();
  }
}

(async () => {
  const browser=await (useWebkit?webkit:chromium).launch(useWebkit?{}:{
    executablePath:process.env.CHROME_PATH,
    args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]
  });
  try {
    const response=await fetch(base+"/api/games");
    assert.ok(response.ok);
    const {games}=await response.json();
    assert.ok(games.length);
    for (const game of games) await check(browser,game.slug);
    await retry(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error);process.exitCode=1;});
