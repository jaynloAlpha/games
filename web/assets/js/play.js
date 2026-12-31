/* The catalog and standalone game links share one player. */
(function () {
  const byId = id => document.getElementById(id);
  const body = document.body;
  const host = byId("gameHost");
  const stage = byId("stage");
  const safe = stage.querySelector(".safe-view");
  const view = stage.querySelector(".game-view");
  const frame = byId("frame");
  const loading = byId("loading");
  const opening = byId("opening");
  const retry = byId("retryBtn");
  const fullscreenBtn = byId("fullscreenBtn");
  const expand = byId("expandGame");
  const tools = byId("toolsBtn");
  const menu = byId("toolsMenu");
  const originalTitle = document.title;
  const landscapeGames = new Set([
    "cat-duel", "draw-road", "fruit-drift", "fruit-ninja", "hide-and-seek",
    "rolling-lab", "rope-bridge", "tide-creek", "whack-a-mole"
  ]);
  const mobile = matchMedia("(pointer: coarse)").matches ||
    (navigator.maxTouchPoints > 1 && /Macintosh|iPad|iPhone|Android/.test(navigator.userAgent));
  const request = stage.requestFullscreen || stage.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const canFullscreen = request && exit && document.fullscreenEnabled !== false &&
    document.webkitFullscreenEnabled !== false;
  const standalone = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  let gameUrl, slow, landscape, pendingGesture, locked;

  function setMenu(open) {
    menu.hidden = !open;
    tools.setAttribute("aria-expanded", String(open));
  }

  function fit() {
    if (!gameUrl) return;
    const sideways = landscape && safe.clientHeight > safe.clientWidth;
    view.classList.toggle("sideways", sideways);
    view.style.width = sideways ? safe.clientHeight + "px" : "";
    view.style.height = sideways ? safe.clientWidth + "px" : "";
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(safe);
  window.addEventListener("resize", fit);

  function isFull() {
    return (document.fullscreenElement || document.webkitFullscreenElement) === stage;
  }

  function syncScreen() {
    const full = isFull();
    body.classList.toggle("is-playing", Boolean(gameUrl && (mobile || full)));
    expand.textContent = full ? "退出全屏" : "全屏";
    expand.hidden = !canFullscreen || standalone;
    if (fullscreenBtn) fullscreenBtn.querySelector(".label").textContent = expand.textContent;
    fit();
    // Some browsers only allow locking after the fullscreenchange event.
    // A rejected or missing lock still leaves a usable rotated viewport.
    const shouldLock = Boolean(gameUrl && landscape && (full || standalone));
    if (shouldLock && !locked && screen.orientation && screen.orientation.lock) {
      locked = true;
      screen.orientation.lock("landscape").catch(() => { locked = false; });
    } else if (!shouldLock && locked) {
      locked = false;
      screen.orientation.unlock();
    }
  }
  document.addEventListener("fullscreenchange", syncScreen);
  document.addEventListener("webkitfullscreenchange", syncScreen);

  async function toggleScreen() {
    setMenu(false);
    pendingGesture = false;
    if (!canFullscreen || standalone) return;
    try {
      if (isFull()) await exit.call(document);
      else await request.call(stage);
    } catch (error) {
      if (!mobile) window.Clay.toast("浏览器未能切换全屏", "error");
    }
  }

  function onGameTouch(event) {
    if (!menu.hidden) setMenu(false);
    if (pendingGesture && event.isTrusted && !isFull()) toggleScreen();
  }

  function showRetry() {
    opening.textContent = "还在等待游戏响应，可以继续等或重试";
    retry.hidden = false;
  }
  function openGame(url) {
    setMenu(false);
    clearTimeout(slow);
    opening.textContent = "正在下载「" + frame.title + "」…";
    retry.hidden = true;
    loading.classList.remove("is-hidden");
    slow = setTimeout(showRetry, 12000);
    // Reloading must not add iframe entries to the catalog's back stack.
    frame.contentWindow.location.replace(url);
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
    if (gameUrl && event.origin === location.origin && event.source === frame.contentWindow &&
        event.data && event.data.type === "clay-loading") handover();
  });
  frame.addEventListener("load", () => {
    // Standalone HTML games can still use the default iframe lifecycle.
    const doc = frame.contentDocument;
    if (!gameUrl || (doc && doc.URL === "about:blank")) return;
    if (doc && mobile) {
      doc.addEventListener("pointerup", onGameTouch, true);
      doc.addEventListener("touchend", onGameTouch, true);
      doc.addEventListener("click", onGameTouch, true);
    }
    if (!doc || doc.contentType !== "text/html") failed();
    else handover();
  });
  frame.addEventListener("error", failed);

  function start(game, fromTap) {
    const entry = game.entry.split("/").map(encodeURIComponent).join("/");
    gameUrl = `/games/${encodeURIComponent(game.slug)}/${entry}`;
    frame.title = game.title;
    landscape = mobile && landscapeGames.has(game.slug);
    pendingGesture = mobile && !fromTap;
    if (host) {
      document.title = game.title + " · " + originalTitle;
      host.className = window.Clay.accentClass(game.accent);
      host.hidden = false;
    }
    syncScreen();
    // Keep the original trusted tap. Navigating to another document first
    // loses the browser's transient user activation.
    if (fromTap) toggleScreen();
    openGame(gameUrl);
  }

  tools.addEventListener("click", () => setMenu(menu.hidden));
  expand.addEventListener("click", toggleScreen);
  byId("reloadGame").addEventListener("click", restartGame);

  if (host) {
    window.Clay.playFromCatalog = (event, game, url) => {
      if (!mobile || !game || event.defaultPrevented || event.button ||
          event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      history.pushState({ game }, "", url);
      start(game, true);
    };
    byId("leaveGame").addEventListener("click", event => {
      event.preventDefault();
      history.back();
    });
    window.addEventListener("popstate", event => {
      if (event.state && event.state.game) return start(event.state.game, false);
      clearTimeout(slow);
      gameUrl = null;
      if (isFull()) toggleScreen();
      frame.contentWindow.location.replace("about:blank");
      host.hidden = true;
      document.title = originalTitle;
      syncScreen();
    });
  } else {
    fullscreenBtn.hidden = !canFullscreen || standalone;
    fullscreenBtn.addEventListener("click", toggleScreen);
    byId("restartBtn").addEventListener("click", restartGame);
    start({ ...body.dataset, entry: stage.parentElement.dataset.entry }, false);
  }
})();
