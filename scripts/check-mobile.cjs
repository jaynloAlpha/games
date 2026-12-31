// Run against Clay Play with Playwright. Pass --webkit to check WebKit touch handling.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.CLAY_URL || "http://127.0.0.1:8787";
const useWebkit = process.argv.includes("--webkit");
const phone = {width:375, height:812};
const tablet = {width:768, height:1024};

async function ready(page, slug) {
  await page.waitForFunction(slug => {
    const win = document.querySelector("#frame").contentWindow;
    return win.location.pathname.startsWith("/games/" + slug + "/") &&
      win.ClayLoad && !win.document.getElementById("clay-load");
  }, slug, {timeout:65000});
}

async function layout(page, size, landscape) {
  await page.setViewportSize(size);
  await page.waitForFunction(({width, height, rotate}) => {
    const frame = document.querySelector("#frame");
    const box = frame.getBoundingClientRect();
    return Math.abs(box.x) < 1 && Math.abs(box.y) < 1 &&
      Math.abs(box.width - width) < 1 && Math.abs(box.height - height) < 1 &&
      frame.contentWindow.innerWidth === (rotate ? height : width) &&
      frame.contentWindow.innerHeight === (rotate ? width : height);
  }, {...size, rotate:landscape && size.height > size.width}, {timeout:6000});
}

async function checkTouch(browser, fromCatalog) {
  const page = await browser.newPage({viewport:phone, isMobile:true, hasTouch:true});
  // Simulate a browser refusing fullscreen and verify the actual touch target
  // through the rotated iframe, even when a user opens a shared game link.
  await page.addInitScript(() => {
    window.attempts = 0;
    Object.defineProperty(document, "fullscreenEnabled", {value:true});
    Object.defineProperty(document, "webkitFullscreenEnabled", {value:true});
    Element.prototype.requestFullscreen = () => {
      window.attempts++;
      return Promise.reject(new Error("Not allowed"));
    };
    document.exitFullscreen = () => Promise.resolve();
  });
  try {
    await page.goto(base + (fromCatalog ? "/" : "/play/draw-road"));
    if (fromCatalog) await page.locator('[href="/play/draw-road"]').tap();
    await ready(page, "draw-road");
    await layout(page, phone, true);
    assert.equal(await page.evaluate(()=>window.attempts), Number(fromCatalog));
    const [x,y] = await page.evaluate(() => {
      const frame = document.querySelector("#frame");
      const r = frame.contentDocument.querySelector("#pause").getBoundingClientRect();
      return [innerWidth - r.y - r.height/2, r.x + r.width/2];
    });
    await page.touchscreen.tap(x,y);
    await page.waitForFunction(()=>document.querySelector("#frame").contentWindow.DrawRoad.getState().paused);
    assert.equal(await page.evaluate(()=>window.attempts), 1);
    await layout(page, {width:812,height:375}, true);
    assert.ok(await page.frameLocator("#frame").locator("#resume").isVisible());
    if (fromCatalog) {
      await page.locator("#toolsBtn").tap();
      await page.locator("#reloadGame").tap();
      await page.waitForFunction(()=>document.querySelector("#frame").contentWindow.location.search.startsWith("?r="));
      await ready(page,"draw-road");
      await page.locator("#toolsBtn").tap();
      await page.locator("#leaveGame").tap();
      await page.waitForURL(base + "/");
      await page.locator("#gameHost").waitFor({state:"hidden"});
      await page.goForward();
      await ready(page,"draw-road");
    }
    console.log("PASS",fromCatalog ? "catalog, restart, back and forward" : "direct link", "rotated touch");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await (useWebkit ? webkit : chromium).launch(useWebkit ? {} : {
    executablePath: process.env.CHROME_PATH,
    args:["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]
  });
  try {
    await checkTouch(browser,true);
    await checkTouch(browser,false);
    const {games} = await (await fetch(base + "/api/games")).json();
    for (const {slug} of games) {
      const page = await browser.newPage({viewport:tablet,hasTouch:true,isMobile:true});
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const landscape = !["bucket-captain","snow-tracks","honk-trail","digger-valley"].includes(slug);
      await page.goto(base+"/play/"+slug);
      await ready(page,slug);
      for (const size of [tablet,{width:1024,height:768},phone,{width:667,height:320}]) {
        await layout(page,size,landscape);
      }
      assert.deepEqual(errors,[]);
      console.log("PASS",slug);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
