// Shared by the game entries. Track the promises the game actually awaits.
// Never fetch an asset a second time to estimate its size.
(function () {
  "use strict";
  const host = document.createElement("div");
  host.id = "clay-load";
  host.style.cssText = "position:fixed;inset:0;top:0;left:0;right:0;bottom:0;z-index:2147483647;touch-action:manipulation";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host{font:600 15px/1.4 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color:#493d36}
      section{height:100%;display:flex;align-items:center;justify-content:center;flex-direction:column;
        background:radial-gradient(ellipse at 50% 45%,#fffdf7,#fff3da);text-align:center}
      img{width:clamp(62px,21vmin,126px);height:auto;animation:float 2.6s ease-in-out infinite}
      .line{display:flex;align-items:center;justify-content:space-between;width:min(78vw,344px);margin:12px 0 9px}
      b{font-size:clamp(15px,3.5vmin,19px)}
      output{font-variant-numeric:tabular-nums;color:#246b59}
      .track{overflow:hidden;width:min(78vw,344px);height:15px;padding:3px;border-radius:20px;background:#f1e2c9;box-shadow:inset 0 2px 3px #8b572b24}
      .fill{height:100%;border-radius:20px;background:linear-gradient(#6bd7af,#34b890);box-shadow:inset 0 -2px 0 #21766240;transition:width .15s}
      .waiting{width:34%;animation:scan 1.6s ease-in-out infinite alternate}
      small{display:block;font-weight:500;font-size:13px;color:#725c49;margin:10px 12px 0;font-variant-numeric:tabular-nums}
      button{border:0;border-radius:22px;padding:10px 24px;min-height:44px;font:inherit;color:white;background:#237960;box-shadow:0 3px #175847;margin-top:15px}
      @keyframes float{50%{transform:translateY(-5px) rotate(3deg)}}
      @keyframes scan{to{transform:translateX(194%)}}
      @media(max-height:340px){img{width:54px}.line,button{margin-top:7px}}
      @media(prefers-reduced-motion:reduce){img,.waiting{animation:none}.fill{transition:none}}
    </style>
    <section>
      <img src="/assets/img/mascot.svg" alt="">
      <div class="line"><b role="status"></b><output></output></div>
      <div class="track" role="progressbar" aria-label="游戏加载进度"><div class="fill waiting"></div></div>
      <small></small><button type="button" hidden>重新加载</button>
    </section>`;
  const $ = selector => root.querySelector(selector);
  const title = $("b"), detail = $("small"), count = $("output"), retry = $("button");
  const bar = $(".track"), fill = $(".fill");
  let active = false, failed = false, lastChange, start, timer, batch = 0;
  let name, total, done, bytes, busy;
  const loaderScript = document.currentScript;
  const now = () => performance.now();
  const mb = n => n < 1048576 ? Math.ceil(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";

  function paint() {
    if (!active) return;
    const idle = now() - lastChange;
    const seconds = Math.floor((now() - start) / 1000);
    const offline = navigator.onLine === false;
    const slow = idle >= 12000;
    title.textContent = failed ? "加载遇到问题" : offline ? "网络已断开" : busy ? "正在准备画面" : name;
    count.textContent = failed ? "" : total ? done + " / " + total : done ? done + " 个文件" : "";
    detail.textContent = failed ? "部分内容没有加载成功，请重试" :
      offline ? "连接网络后可以重新加载" :
      slow ? "等待时间较长，可以继续等或重试" :
      [bytes ? "已读取 " + mb(bytes) : busy ? "马上就好" : "正在加载，请稍候",
       seconds >= 2 ? "已用 " + seconds + " 秒" : ""].filter(Boolean).join(" · ");
    retry.hidden = !(failed || offline || slow);
    bar.hidden = failed;
    fill.classList.toggle("waiting", !done);
    if (!done) fill.style.width = "";
    if (total) {
      if (done) fill.style.width = (100 * done / total) + "%";
      bar.setAttribute("aria-valuemax",total);
      bar.setAttribute("aria-valuenow",done);
    } else {
      fill.style.width = "";
      bar.removeAttribute("aria-valuenow");
    }
  }

  function begin(label, size) {
    if (failed) return;
    if (!active) {
      active = true;
      start = now();
      bytes = 0;
      // Avoid flashing the screen on already cached room / puzzle changes.
      if (batch) {
        host.style.opacity = "0";
        setTimeout(() => { host.style.opacity = "1"; }, 150);
      }
      document.body.appendChild(host);
      timer = setInterval(paint, 500);
    }
    batch++;
    name = label;
    total = size || 0;
    done = 0;
    busy = false;
    lastChange = now();
    paint();
  }

  function advance() {
    lastChange = now();
    if (!total || done < total) done++;
    busy = total && done === total;
    paint();
  }

  // FileLoader supplies streamed bytes even before the first model is decoded.
  function stream() {
    let loaded = 0;
    // Three.js registers callbacks just before the promises are grouped in all().
    let token;
    return function (event) {
      if (token === undefined) token = batch;
      if (!active || token !== batch || event.loaded <= loaded) return;
      bytes += event.loaded - loaded;
      loaded = event.loaded;
      lastChange = now();
    };
  }

  function account(src) {
    if (!src || !performance.getEntriesByName) return;
    const entries = performance.getEntriesByName(src);
    const entry = entries[entries.length - 1];
    if (entry) bytes += entry.decodedBodySize || 0;
  }

  function all(jobs, label) {
    begin(label || "正在下载游戏图片", jobs.length);
    const token = batch;
    return Promise.all(jobs.map(job => Promise.resolve(job).then(result => {
      if (token === batch) {
        account(result && result.currentSrc);
        advance();
      }
      return result;
    })));
  }

  function ready() {
    if (!active || failed) return;
    active = false;
    clearInterval(timer);
    host.remove();
  }

  function fail() {
    if (!active || failed) return;
    failed = true;
    clearInterval(timer);
    paint();
  }

  retry.onclick = () => location.reload();
  window.ClayLoad = { all, begin, ready, fail, stream };
  begin("正在下载游戏程序");
  window.addEventListener("error", event => {
    const node = event.target;
    if (node === window || node.tagName === "SCRIPT" || (node.tagName === "LINK" && node.rel === "stylesheet")) fail();
  }, true);
  document.addEventListener("load", event => {
    if (!active || batch !== 1 || event.target.tagName !== "SCRIPT" || event.target === loaderScript) return;
    // Parser-blocking scripts can finish before later tags even exist.
    if (document.readyState !== "loading") total = document.querySelectorAll("script[src]").length - 1;
    account(event.target.src);
    advance();
  }, true);
  // The outer page can hand over before iframe.load, which may be delayed by media.
  if (parent !== window) parent.postMessage({ type:"clay-loading" }, location.origin === "null" ? "*" : location.origin);
}());
