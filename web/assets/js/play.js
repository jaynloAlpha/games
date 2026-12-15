/* eslint-disable no-undef */
(function () {
  const { toast } = window.Clay;

  const body = document.body;
  const slug = body.dataset.slug;
  const stage = document.getElementById("stage");
  const frame = document.getElementById("frame");
  const loading = document.getElementById("loading");
  const opening = document.getElementById('opening');
  const retry = document.getElementById('retryBtn');
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const restartBtn = document.getElementById("restartBtn");

  const entry = frame.dataset.entry.split("/").map(encodeURIComponent).join("/");
  const gameUrl = `/games/${encodeURIComponent(slug)}/${entry}`;
  let slow;
  function showRetry() {
    opening.textContent = "还在等待游戏响应，可以继续等或重试";
    retry.hidden = false;
  }
  function openGame(url) {
    clearTimeout(slow);
    opening.textContent = "正在下载「" + body.dataset.title + "」…";
    retry.hidden = true;
    loading.classList.remove("is-hidden");
    slow = setTimeout(showRetry, 12000);
    frame.src = url;
  }
  function restartGame() {
    openGame(gameUrl + "?r=" + Date.now());
  }
  function handover() {
    clearTimeout(slow);
    loading.classList.add("is-hidden");
    retry.hidden = true;
  }
  function failed() {
    clearTimeout(slow);
    loading.classList.remove("is-hidden");
    opening.textContent = "游戏没有打开，请检查网络后重试";
    retry.hidden = false;
  }
  retry.addEventListener("click", restartGame);
  window.addEventListener("message", event => {
    if (event.origin === location.origin && event.source === frame.contentWindow &&
        event.data && event.data.type === "clay-loading") handover();
  });
  frame.addEventListener("load", () => {
    // Standalone HTML games can still use the default iframe lifecycle.
    const doc = frame.contentDocument;
    if (doc && doc.URL === "about:blank") return;
    if (!doc || doc.contentType !== "text/html") failed();
    else handover();
  });
  frame.addEventListener("error", failed);

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  const canFullscreen = Boolean(
    stage && (stage.requestFullscreen || stage.webkitRequestFullscreen)
  );

  if (fullscreenBtn && !canFullscreen) {
    fullscreenBtn.hidden = true;
  } else if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", async () => {
      if (!getFullscreenElement()) {
        try {
          if (stage.requestFullscreen) {
            await stage.requestFullscreen();
          } else if (stage.webkitRequestFullscreen) {
            stage.webkitRequestFullscreen();
          }
        } catch (err) {
          toast("这个浏览器不支持全屏", "error");
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    });
  }

  function syncFullscreenLabel() {
    const isFull = Boolean(getFullscreenElement());
    const label = fullscreenBtn && fullscreenBtn.querySelector(".label");
    if (label) label.textContent = isFull ? "退出全屏" : "全屏";
  }

  document.addEventListener("fullscreenchange", syncFullscreenLabel);
  document.addEventListener("webkitfullscreenchange", syncFullscreenLabel);

  if (restartBtn) restartBtn.addEventListener("click", restartGame);

  openGame(gameUrl);
})();
