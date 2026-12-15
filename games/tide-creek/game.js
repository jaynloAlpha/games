(function () {
  "use strict";

  const P = window.TidePhysics;
  const { chapters, levels } = window.TideLevels;
  const Sound = window.TideSound;

  const STORAGE_KEY = "clayplay.tideCreek.v1";

  const appEl = document.getElementById("app");
  const stageBox = document.getElementById("stageBox");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const levelBadgeBtn = document.getElementById("levelBadgeBtn");
  const levelNumEl = document.getElementById("levelNum");
  const levelTitleEl = document.getElementById("levelTitle");
  const hudStarsEl = document.getElementById("hudStars");
  const hintBannerEl = document.getElementById("hintBanner");
  const releaseBtn = document.getElementById("releaseBtn");
  const retryBtn = document.getElementById("retryBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  const winOverlay = document.getElementById("winOverlay");
  const winSubEl = document.getElementById("winSub");
  const winHeadingEl = document.getElementById("winHeading");
  const winShellsEl = document.getElementById("winShells");
  const winReplayBtn = document.getElementById("winReplayBtn");
  const winNextBtn = document.getElementById("winNextBtn");

  const menuOverlay = document.getElementById("menuOverlay");
  const menuProgressEl = document.getElementById("menuProgress");
  const menuHintEl = document.getElementById("menuHint");
  const resumeBtn = document.getElementById("resumeBtn");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const menuRestartBtn = document.getElementById("menuRestartBtn");
  const chapterListEl = document.getElementById("chapterList");
  const srStatusEl = document.getElementById("srStatus");

  // Explicit 16:10 fit calculation so iPad Safari 12+ (even without CSS min()) sizes pixel-perfectly
  function resizeStage() {
    if (!appEl || !stageBox) return;
    const availW = appEl.clientWidth || window.innerWidth;
    const availH = appEl.clientHeight || window.innerHeight;
    if (!availW || !availH) return;
    const targetRatio = 1.6; // 1280 / 800
    let w = availW;
    let h = w / targetRatio;
    if (h > availH) {
      h = availH;
      w = h * targetRatio;
    }
    stageBox.style.width = Math.floor(w) + "px";
    stageBox.style.height = Math.floor(h) + "px";
  }

  window.addEventListener("resize", resizeStage);
  window.addEventListener("orientationchange", function () {
    setTimeout(resizeStage, 60);
    setTimeout(resizeStage, 260);
  });
  if (window.ResizeObserver && appEl) {
    new ResizeObserver(resizeStage).observe(appEl);
  }
  resizeStage();

  // Persistent save state
  const save = loadSave();
  Sound.setEnabled(save.sound !== false);
  syncSoundBtn();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            currentLevel: Math.min(Math.max(1, parsed.currentLevel || 1), levels.length),
            starsByLevel: parsed.starsByLevel || {},
            sound: parsed.sound !== false,
          };
        }
      }
    } catch (e) {
      // Ignore storage errors in restricted iframes / Private Browsing
    }
    return { currentLevel: 1, starsByLevel: {}, sound: true };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      // Ignore storage errors
    }
  }

  // Preload all generated art assets
  const ASSET_PATHS = {
    bgSunny: "assets/bg-sunny.jpg",
    bgCoral: "assets/bg-coral.jpg",
    bgSunset: "assets/bg-sunset.jpg",
    sandDry: "assets/sand-dry.jpg",
    sandWet: "assets/sand-wet.jpg",
    waterTex: "assets/water-tex.jpg",
    fishClown: "assets/fish-clown.png",
    fishTang: "assets/fish-tang.png",
    fishPuffer: "assets/fish-puffer.png",
    fishGold: "assets/fish-gold.png",
    gateClosed: "assets/gate-closed.png",
    gateOpen: "assets/gate-open.png",
    crabBlock: "assets/crab-block.png",
    crabHappy: "assets/crab-happy.png",
    starfish: "assets/starfish.png",
    conch: "assets/conch.png",
    anemone: "assets/anemone.png",
    sponge: "assets/sponge.png",
    rock1: "assets/rock-1.png",
    rock2: "assets/rock-2.png",
    driftwood: "assets/driftwood.png",
    pearl: "assets/pearl.png",
    seaglassStar: "assets/seaglass-star.png",
    shovel: "assets/shovel-cursor.png",
    foam: "assets/foam-puff.png",
  };

  const images = {};
  let waterPattern = null;

  function loadImage(key, src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () {
        images[key] = img;
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("Failed to load " + src));
      };
      img.src = src;
    });
  }

  // Offscreen layered texture compositors (total < 15MB, safe for 2GB RAM iPad 2018)
  const sandDryCanvas = document.createElement("canvas");
  sandDryCanvas.width = P.W;
  sandDryCanvas.height = P.H;
  const sandDryCtx = sandDryCanvas.getContext("2d");

  const wetRimCanvas = document.createElement("canvas");
  wetRimCanvas.width = P.W;
  wetRimCanvas.height = P.H;
  const wetRimCtx = wetRimCanvas.getContext("2d");

  const WSCALE = 0.5;
  const WW = P.W * WSCALE; // 640
  const WH = P.H * WSCALE; // 400
  const waterMaskCanvas = document.createElement("canvas");
  waterMaskCanvas.width = WW;
  waterMaskCanvas.height = WH;
  const waterMaskCtx = waterMaskCanvas.getContext("2d");

  const waterRenderCanvas = document.createElement("canvas");
  waterRenderCanvas.width = WW;
  waterRenderCanvas.height = WH;
  const waterRenderCtx = waterRenderCanvas.getContext("2d");

  // Runtime state
  let currentLevelIdx = save.currentLevel - 1;
  let world = null;
  let paused = false;
  let winDelayTicks = 0;
  let winShown = false;
  let playerHasDug = false;
  let sandFlecks = [];
  let foamBursts = [];

  const pointer = {
    active: false,
    id: null,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    movedDist: 0,
    pendingGate: null,
    pendingConch: null,
    scoopActive: false,
  };

  function announce(msg) {
    if (srStatusEl) srStatusEl.textContent = msg;
  }

  function buildCoastalBandPath(c, yTop, yBottom, seedShift) {
    c.beginPath();
    c.moveTo(0, yTop);
    for (let x = 0; x <= P.W; x += 32) {
      const wave = Math.sin(x * 0.012 + seedShift) * 6 + Math.cos(x * 0.027 - seedShift) * 3;
      c.lineTo(x, yTop + wave);
    }
    c.lineTo(P.W, yBottom);
    for (let x = P.W; x >= 0; x -= 32) {
      const wave = Math.sin(x * 0.014 - seedShift * 0.7) * 8 + Math.cos(x * 0.031 + seedShift) * 4;
      c.lineTo(x, yBottom + wave);
    }
    c.closePath();
  }

  function rebuildSandLayers(scene) {
    // 1. Wet sculpted sand rim layer
    wetRimCtx.clearRect(0, 0, P.W, P.H);
    wetRimCtx.save();
    buildCoastalBandPath(wetRimCtx, P.SAND_TOP - 4, P.OCEAN_Y + 6, 0.8);
    wetRimCtx.clip();
    wetRimCtx.drawImage(images.sandWet, 0, 0, P.W, P.H);
    wetRimCtx.restore();

    // 2. Sunlit dry sand top layer
    sandDryCtx.clearRect(0, 0, P.W, P.H);
    sandDryCtx.save();
    buildCoastalBandPath(sandDryCtx, P.SAND_TOP + 2, P.OCEAN_Y - 2, 0.8);
    sandDryCtx.clip();
    sandDryCtx.drawImage(images.sandDry, 0, 0, P.W, P.H);
    if (scene === "coral") {
      sandDryCtx.fillStyle = "rgba(255, 205, 190, 0.11)";
      sandDryCtx.fillRect(0, 0, P.W, P.H);
    } else if (scene === "sunset") {
      sandDryCtx.fillStyle = "rgba(242, 168, 98, 0.14)";
      sandDryCtx.fillRect(0, 0, P.W, P.H);
    }
    sandDryCtx.restore();

    // Punch out all initial pre-carved puddles, spouts, and driftwood flumes
    for (let i = 0; i < world.initialCarves.length; i++) {
      const c = world.initialCarves[i];
      punchSandVisual(c.x, c.y, c.r);
    }
  }

  // Bake 3D sand-table bevel shadow directly at carve time so 60Hz renderFrame needs ZERO ctx.shadowBlur!
  function punchSandVisual(x, y, r) {
    // 1. Dry sand outer lip (feathered 3px for velvety hand-sculpted edge)
    sandDryCtx.save();
    sandDryCtx.globalCompositeOperation = "destination-out";
    const gDry = sandDryCtx.createRadialGradient(x, y, Math.max(2, r - 2), x, y, r + 3);
    gDry.addColorStop(0, "rgba(0,0,0,1)");
    gDry.addColorStop(0.75, "rgba(0,0,0,0.92)");
    gDry.addColorStop(1, "rgba(0,0,0,0)");
    sandDryCtx.fillStyle = gDry;
    sandDryCtx.beginPath();
    sandDryCtx.arc(x, y, r + 3, 0, Math.PI * 2);
    sandDryCtx.fill();
    sandDryCtx.restore();

    // 2. Bake subtle warm trench bevel shading onto wetRimCanvas around inner lip (zero per-frame blur!)
    const innerR = Math.max(6, r - 9);
    wetRimCtx.save();
    wetRimCtx.globalCompositeOperation = "source-atop";
    const gShade = wetRimCtx.createRadialGradient(x, y - 2, Math.max(2, innerR - 2), x, y, r + 3);
    gShade.addColorStop(0, "rgba(46, 24, 6, 0.34)");
    gShade.addColorStop(0.65, "rgba(62, 34, 10, 0.16)");
    gShade.addColorStop(1, "rgba(62, 34, 10, 0)");
    wetRimCtx.fillStyle = gShade;
    wetRimCtx.beginPath();
    wetRimCtx.arc(x, y, r + 3, 0, Math.PI * 2);
    wetRimCtx.fill();

    // 3. Cut out center of wetRimCanvas to reveal pebble streambed underneath
    wetRimCtx.globalCompositeOperation = "destination-out";
    const gWet = wetRimCtx.createRadialGradient(x, y, Math.max(1, innerR - 3), x, y, innerR + 2);
    gWet.addColorStop(0, "rgba(0,0,0,1)");
    gWet.addColorStop(1, "rgba(0,0,0,0)");
    wetRimCtx.fillStyle = gWet;
    wetRimCtx.beginPath();
    wetRimCtx.arc(x, y, innerR + 2, 0, Math.PI * 2);
    wetRimCtx.fill();
    wetRimCtx.restore();
  }

  function spawnFoam(x, y, count, speed) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 1.2) * (speed || 1);
      foamBursts.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.3,
        size: 24 + Math.random() * 26,
        alpha: 0.85,
        rot: Math.random() * Math.PI * 2,
      });
    }
  }

  function updateHudStars(count) {
    const imgs = hudStarsEl.querySelectorAll("img");
    for (let idx = 0; idx < imgs.length; idx++) {
      const lit = idx < count;
      imgs[idx].src = lit ? "assets/badge-shell-on.png" : "assets/badge-shell-off.png";
      imgs[idx].classList.toggle("is-lit", lit);
    }
  }

  function updateReleasePulse() {
    const anyClosed = world && world.gates.some(function (g) { return !g.open; });
    const anyOpen = world && world.gates.some(function (g) { return g.open; });
    releaseBtn.classList.toggle("is-pulsing", Boolean(anyClosed && playerHasDug));
    releaseBtn.style.opacity = anyClosed ? "1" : "0.55";
    hintBannerEl.classList.toggle("is-faded", Boolean(playerHasDug || anyOpen));
  }

  function startLevel(idx) {
    currentLevelIdx = ((idx % levels.length) + levels.length) % levels.length;
    const lv = levels[currentLevelIdx];
    save.currentLevel = lv.id;
    persistSave();

    appEl.dataset.scene = lv.scene || "sunny";
    levelNumEl.textContent = "第 " + lv.id + " 关";
    levelTitleEl.textContent = lv.title;
    hintBannerEl.textContent = lv.hint || "";
    hintBannerEl.classList.remove("is-faded");
    menuHintEl.textContent = "第 " + lv.id + " 关「" + lv.title + "」：" + (lv.hint || "");

    winOverlay.hidden = true;
    menuOverlay.hidden = true;
    paused = false;
    winDelayTicks = 0;
    winShown = false;
    playerHasDug = false;
    sandFlecks = [];
    foamBursts = [];

    world = P.createWorld(lv, {
      onCarve: function (x, y, r, changed) {
        punchSandVisual(x, y, r);
        if (changed) {
          playerHasDug = true;
          Sound.dig();
          for (let i = 0; i < 2; i++) {
            sandFlecks.push({
              x: x + (Math.random() - 0.5) * r,
              y: y + (Math.random() - 0.5) * r,
              vx: (Math.random() - 0.5) * 2.6,
              vy: -1.2 - Math.random() * 1.8,
              life: 1,
              r: 2 + Math.random() * 2.5,
            });
          }
          updateReleasePulse();
        }
      },
      onGateOpen: function () {
        Sound.gateOpen();
        updateReleasePulse();
      },
      onFishWake: function (f) {
        Sound.fishWake();
        spawnFoam(f.x, f.y, 4, 1.1);
      },
      onStarfish: function (sf) {
        Sound.starfish();
        spawnFoam(sf.x, sf.y, 5, 1.4);
      },
      onConchRotate: function (co) {
        Sound.conchRotate();
        spawnFoam(co.x, co.y, 3, 0.8);
      },
      onConchBoost: function (co) {
        Sound.conchBoost();
        spawnFoam(co.x, co.y, 4, 1.5);
      },
      onStarCollect: function (st) {
        Sound.starCollect();
        updateHudStars(world.starsCollected);
        spawnFoam(st.x, st.y, 4, 1.0);
      },
      onCrabHappy: function (cr) {
        Sound.crabHappy();
        spawnFoam(cr.x, cr.y, 6, 1.3);
        announce("红小蟹收到珍珠开心让路啦！");
      },
      onBubble: function () {
        Sound.bubble();
      },
      onFishHome: function (f, index) {
        Sound.fishHome(index);
        spawnFoam(f.x, P.OCEAN_Y + 8, 8, 1.8);
      },
      onWin: function () {
        const prevBest = save.starsByLevel[lv.id] || 0;
        if (world.starsCollected > prevBest) {
          save.starsByLevel[lv.id] = world.starsCollected;
        } else if (save.starsByLevel[lv.id] === undefined) {
          save.starsByLevel[lv.id] = Math.max(1, world.starsCollected);
        }
        if (lv.id < levels.length) {
          save.currentLevel = lv.id + 1;
        }
        persistSave();
        winDelayTicks = 44;
        Sound.levelWin();
        announce("第 " + lv.id + " 关过关！收集了 " + world.starsCollected + " 枚海贝星章。");
      },
    });

    rebuildSandLayers(lv.scene || "sunny");
    updateHudStars(0);
    updateReleasePulse();
  }

  function showWinModal() {
    winShown = true;
    const lv = levels[currentLevelIdx];
    const isLast = lv.id === levels.length;
    winSubEl.textContent = isLast ? "30 关海岸沙盘全部通关！" : "第 " + lv.id + " 关 · " + lv.title;
    winHeadingEl.textContent = world.fishes.length > 1 ? "小鱼们都回到大海啦！" : "小鱼顺利冲进大海啦！";
    winNextBtn.textContent = isLast ? "从第一关再玩 ↻" : "下一关 ➜";

    const shells = winShellsEl.querySelectorAll("img");
    for (let i = 0; i < shells.length; i++) {
      shells[i].src = i < world.starsCollected ? "assets/badge-shell-on.png" : "assets/badge-shell-off.png";
    }
    winOverlay.hidden = false;
    try {
      winNextBtn.focus({ preventScroll: true });
    } catch (e) {
      winNextBtn.focus();
    }
  }

  function renderChapterMenu() {
    let totalStars = 0;
    const keys = Object.keys(save.starsByLevel);
    for (let i = 0; i < keys.length; i++) {
      totalStars += save.starsByLevel[keys[i]] || 0;
    }
    const curCh = chapters[levels[currentLevelIdx].chapter];
    menuProgressEl.textContent = curCh.title + " · 已收集 " + totalStars + " / " + levels.length * 3 + " 枚海贝";

    chapterListEl.innerHTML = "";
    for (let c = 0; c < chapters.length; c++) {
      const ch = chapters[c];
      const sec = document.createElement("section");
      sec.className = "chapter-block";
      const h3 = document.createElement("h3");
      h3.innerHTML = ch.title + " <small>" + ch.subtitle + "</small>";
      sec.appendChild(h3);

      const grid = document.createElement("div");
      grid.className = "level-grid";

      const chLevels = levels.filter(function (l) { return l.chapter === ch.id; });
      chLevels.forEach(function (lv) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lv-btn" + (lv.id === levels[currentLevelIdx].id ? " is-current" : "");
        const earned = save.starsByLevel[lv.id] || 0;
        let shellsHtml = "";
        for (let s = 0; s < 3; s++) {
          const src = s < earned ? "assets/badge-shell-on.png" : "assets/badge-shell-off.png";
          shellsHtml += '<img src="' + src + '" alt="" draggable="false">';
        }
        btn.innerHTML =
          '<span class="lv-btn-top"><span>' +
          lv.id +
          '</span><span class="lv-btn-shells">' +
          shellsHtml +
          '</span></span><span class="lv-btn-name">' +
          lv.title +
          "</span>";
        btn.addEventListener("click", function () {
          Sound.unlock();
          startLevel(lv.id - 1);
        });
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      chapterListEl.appendChild(sec);
    }
  }

  function toggleMenu(forceState) {
    const next = forceState !== undefined ? forceState : menuOverlay.hidden;
    if (next) {
      paused = true;
      cancelGesture();
      renderChapterMenu();
      menuOverlay.hidden = false;
      try {
        resumeBtn.focus({ preventScroll: true });
      } catch (e) {
        resumeBtn.focus();
      }
    } else {
      paused = false;
      menuOverlay.hidden = true;
    }
  }

  function syncSoundBtn() {
    const on = Sound.isEnabled();
    soundToggleBtn.setAttribute("aria-pressed", String(on));
    soundToggleBtn.textContent = on ? "声音：开 🔊" : "声音：关 🔇";
  }

  // Unified Pointer + Touch + Mouse input (supports iOS 12 TouchEvents & iPadOS 13-17 PointerEvents)
  function toStagePoint(clientOffset) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientOffset.clientX - rect.left) / (rect.width || 1)) * P.W,
      y: ((clientOffset.clientY - rect.top) / (rect.height || 1)) * P.H,
    };
  }

  function beginGesture(pointEvent, id) {
    if (paused || winShown || !world || pointer.active) return false;
    Sound.unlock();
    const pt = toStagePoint(pointEvent);
    const hitG = world.hitGate(pt.x, pt.y);
    const hitC = !hitG ? world.hitConch(pt.x, pt.y) : null;

    pointer.active = true;
    pointer.id = id;
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.startX = pt.x;
    pointer.startY = pt.y;
    pointer.movedDist = 0;
    pointer.pendingGate = hitG && !hitG.open ? hitG : null;
    pointer.pendingConch = hitC;
    pointer.scoopActive = false;

    if (!pointer.pendingGate && !pointer.pendingConch && pt.y >= P.SAND_TOP - 10 && pt.y <= P.OCEAN_Y + 18) {
      pointer.scoopActive = true;
      world.digCircle(pt.x, pt.y, P.DIG_RADIUS);
    }
    return true;
  }

  function moveGesture(pointEvent, id) {
    if (!pointer.active || pointer.id !== id || !world) return false;
    const pt = toStagePoint(pointEvent);
    const segDist = Math.hypot(pt.x - pointer.x, pt.y - pointer.y);
    pointer.movedDist += segDist;

    if ((pointer.pendingGate || pointer.pendingConch) && pointer.movedDist > 16) {
      pointer.pendingGate = null;
      pointer.pendingConch = null;
      pointer.scoopActive = true;
      world.digSegment(pointer.startX, Math.max(P.SAND_TOP, pointer.startY), pt.x, pt.y, P.DIG_RADIUS);
      pointer.x = pt.x;
      pointer.y = pt.y;
      return true;
    }

    if (!pointer.pendingGate && !pointer.pendingConch && segDist >= 2) {
      pointer.scoopActive = true;
      world.digSegment(pointer.x, pointer.y, pt.x, pt.y, P.DIG_RADIUS);
    }
    pointer.x = pt.x;
    pointer.y = pt.y;
    return true;
  }

  function endGesture(id, cancelled) {
    if (!pointer.active || (id !== undefined && pointer.id !== id)) return;
    if (!cancelled && pointer.movedDist <= 16 && world) {
      if (pointer.pendingGate) {
        world.openGate(pointer.pendingGate.id);
      } else if (pointer.pendingConch) {
        world.rotateConch(pointer.pendingConch.id);
      }
    }
    cancelGesture();
  }

  function cancelGesture() {
    pointer.active = false;
    pointer.id = null;
    pointer.pendingGate = null;
    pointer.pendingConch = null;
    pointer.scoopActive = false;
  }

  if (window.PointerEvent) {
    canvas.addEventListener("pointerdown", function (ev) {
      if (ev.button !== undefined && ev.button !== 0 && ev.button !== -1) return;
      if (beginGesture(ev, ev.pointerId)) {
        if (ev.cancelable) ev.preventDefault();
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(ev.pointerId);
          } catch (e) {
            // Ignore Safari pointer capture edge cases
          }
        }
      }
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!pointer.active || ev.pointerId !== pointer.id) return;
      if (ev.getCoalescedEvents) {
        const list = ev.getCoalescedEvents();
        for (let i = 0; i < list.length; i++) {
          moveGesture(list[i], ev.pointerId);
        }
      } else {
        moveGesture(ev, ev.pointerId);
      }
      if (ev.cancelable) ev.preventDefault();
    });

    window.addEventListener("pointerup", function (ev) {
      endGesture(ev.pointerId, false);
    });
    window.addEventListener("pointercancel", function (ev) {
      endGesture(ev.pointerId, true);
    });
    canvas.addEventListener("lostpointercapture", function (ev) {
      endGesture(ev.pointerId, true);
    });

    // Prevent iPadOS Safari rubber-band scrolling during downward sand strokes inside iframe
    canvas.addEventListener(
      "touchmove",
      function (ev) {
        if (ev.cancelable) ev.preventDefault();
      },
      { passive: false }
    );
  } else {
    // Full TouchEvent + MouseEvent fallback for iOS 12 Safari on iPad 2018
    canvas.addEventListener(
      "touchstart",
      function (ev) {
        const t = ev.changedTouches[0];
        if (t && beginGesture(t, t.identifier)) {
          if (ev.cancelable) ev.preventDefault();
        }
      },
      { passive: false }
    );

    window.addEventListener(
      "touchmove",
      function (ev) {
        for (let i = 0; i < ev.changedTouches.length; i++) {
          const t = ev.changedTouches[i];
          if (moveGesture(t, t.identifier)) {
            if (ev.cancelable) ev.preventDefault();
            break;
          }
        }
      },
      { passive: false }
    );

    ["touchend", "touchcancel"].forEach(function (evName) {
      window.addEventListener(
        evName,
        function (ev) {
          for (let i = 0; i < ev.changedTouches.length; i++) {
            const t = ev.changedTouches[i];
            if (pointer.active && t.identifier === pointer.id) {
              endGesture(t.identifier, evName === "touchcancel");
              if (ev.cancelable) ev.preventDefault();
              break;
            }
          }
        },
        { passive: false }
      );
    });

    canvas.addEventListener("mousedown", function (ev) {
      if (ev.button === 0 && beginGesture(ev, "mouse")) ev.preventDefault();
    });
    window.addEventListener("mousemove", function (ev) {
      moveGesture(ev, "mouse");
    });
    window.addEventListener("mouseup", function () {
      endGesture("mouse", false);
    });
  }

  // HUD & Modal button listeners
  releaseBtn.addEventListener("click", function () {
    Sound.unlock();
    if (world) world.openGate();
  });

  retryBtn.addEventListener("click", function () {
    Sound.unlock();
    startLevel(currentLevelIdx);
  });

  pauseBtn.addEventListener("click", function () {
    Sound.unlock();
    toggleMenu(true);
  });

  levelBadgeBtn.addEventListener("click", function () {
    Sound.unlock();
    toggleMenu(true);
  });

  resumeBtn.addEventListener("click", function () {
    toggleMenu(false);
  });

  menuRestartBtn.addEventListener("click", function () {
    startLevel(currentLevelIdx);
  });

  soundToggleBtn.addEventListener("click", function () {
    Sound.setEnabled(!Sound.isEnabled());
    save.sound = Sound.isEnabled();
    persistSave();
    syncSoundBtn();
    if (Sound.isEnabled()) Sound.unlock();
  });

  winReplayBtn.addEventListener("click", function () {
    Sound.unlock();
    startLevel(currentLevelIdx);
  });

  winNextBtn.addEventListener("click", function () {
    Sound.unlock();
    startLevel(currentLevelIdx + 1);
  });

  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (!winOverlay.hidden) return;
      toggleMenu();
    } else if (ev.key === "r" || ev.key === "R") {
      if (menuOverlay.hidden) startLevel(currentLevelIdx);
    } else if (ev.key === " " || ev.key === "Enter") {
      if (!winOverlay.hidden) {
        ev.preventDefault();
        startLevel(currentLevelIdx + 1);
      } else if (menuOverlay.hidden && world && world.gates.some(function (g) { return !g.open; })) {
        ev.preventDefault();
        Sound.unlock();
        world.openGate();
      }
    }
  });

  // ==================== MULTI-LAYER GENERATED ART RENDERER ====================

  function getSceneBg(scene) {
    if (scene === "coral") return images.bgCoral;
    if (scene === "sunset") return images.bgSunset;
    return images.bgSunny;
  }

  function getFishImg(species) {
    if (species === "tang") return images.fishTang;
    if (species === "puffer") return images.fishPuffer;
    if (species === "gold") return images.fishGold;
    return images.fishClown;
  }

  function drawSprite(img, x, y, w, h, rot, flipX) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  function renderWaterLayer(timeSec) {
    waterMaskCtx.clearRect(0, 0, WW, WH);
    waterMaskCtx.fillStyle = "#000";
    waterMaskCtx.strokeStyle = "#000";
    waterMaskCtx.lineCap = "round";

    for (let i = 0; i < world.gates.length; i++) {
      const g = world.gates[i];
      waterMaskCtx.beginPath();
      waterMaskCtx.arc(g.x * WSCALE, (g.y + 18) * WSCALE, 16, 0, Math.PI * 2);
      waterMaskCtx.fill();
    }
    for (let i = 0; i < world.fishes.length; i++) {
      const f = world.fishes[i];
      if (!f.rescued && !f.awake) {
        waterMaskCtx.beginPath();
        waterMaskCtx.arc(f.startX * WSCALE, f.startY * WSCALE, (f.puddleR - 9) * WSCALE, 0, Math.PI * 2);
        waterMaskCtx.fill();
      }
    }

    waterMaskCtx.lineWidth = 17;
    waterMaskCtx.beginPath();
    for (let i = 0; i < world.drops.length; i++) {
      const d = world.drops[i];
      if (d.airborne > 0) continue;
      const sx = d.x * WSCALE;
      const sy = d.y * WSCALE;
      waterMaskCtx.moveTo(sx - d.vx * 0.85, sy - d.vy * 0.85);
      waterMaskCtx.lineTo(sx + d.vx * 0.45, sy + d.vy * 0.45);
    }
    waterMaskCtx.stroke();

    waterRenderCtx.clearRect(0, 0, WW, WH);
    waterRenderCtx.globalCompositeOperation = "source-over";
    waterRenderCtx.drawImage(waterMaskCanvas, 0, 0);
    waterRenderCtx.globalCompositeOperation = "source-in";
    if (waterPattern) {
      waterRenderCtx.save();
      const ox = Math.sin(timeSec * 0.8) * 16;
      const oy = (timeSec * 38) % 256;
      waterRenderCtx.translate(ox, oy);
      waterRenderCtx.fillStyle = waterPattern;
      waterRenderCtx.fillRect(-64, -300, WW + 128, WH + 400);
      waterRenderCtx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 0.86;
    ctx.drawImage(waterRenderCanvas, 0, 0, P.W, P.H);
    ctx.restore();

    for (let i = 0; i < world.gates.length; i++) {
      const g = world.gates[i];
      if (!g.open) continue;
      const pulse = 36 + Math.sin(timeSec * 7 + g.x) * 5;
      ctx.save();
      ctx.globalAlpha = 0.65;
      drawSprite(images.foam, g.x, g.y + 30, pulse, pulse, timeSec * 0.7, false);
      ctx.restore();
    }

    for (let i = 0; i < world.drops.length; i += 5) {
      const d = world.drops[i];
      if (d.airborne > 0) continue;
      if (d.y > P.OCEAN_Y - 16) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        drawSprite(images.foam, d.x, P.OCEAN_Y + 4, 34, 34, i, false);
        ctx.restore();
      }
    }
  }

  function renderFrame(nowMs) {
    const timeSec = nowMs * 0.001;
    if (!world) return;

    const lv = world.level;
    const bgImg = getSceneBg(lv.scene);

    // 1. Generated Diorama Background
    ctx.drawImage(bgImg, 0, 0, P.W, P.H);

    // Subtle animated ocean surf shimmer
    ctx.save();
    ctx.globalAlpha = 0.28 + Math.sin(timeSec * 2.1) * 0.08;
    for (let wx = 80; wx < P.W; wx += 180) {
      const wy = P.OCEAN_Y + 18 + Math.sin(timeSec * 1.8 + wx * 0.01) * 7;
      drawSprite(images.foam, wx, wy, 92, 54, 0, false);
    }
    ctx.restore();

    // 2. Sculpted Wet-Sand Rim + Sunlit Dry-Sand Layer (zero per-frame shadowBlur -> locked 60fps on iPad A10!)
    ctx.drawImage(wetRimCanvas, 0, 0);
    ctx.drawImage(sandDryCanvas, 0, 0);

    // 3. Porous Sea Sponges & Bubble Anemones
    for (let i = 0; i < world.sponges.length; i++) {
      const sp = world.sponges[i];
      const sScale = 1 + sp.swell * 0.16 + Math.sin(timeSec * 2.4 + sp.x) * 0.02;
      const sz = sp.r * 2.15 * sScale;
      drawSprite(images.sponge, sp.x, sp.y, sz, sz, 0, false);
    }

    for (let i = 0; i < world.anemones.length; i++) {
      const an = world.anemones[i];
      for (let b = 0; b < 4; b++) {
        const prog = (timeSec * 0.55 + b * 0.25) % 1;
        const by = an.y - prog * an.liftH;
        const bx = an.x + Math.sin(prog * 7 + b) * 8 + (prog > 0.72 ? (prog - 0.72) * an.pushX * 42 : 0);
        ctx.save();
        ctx.globalAlpha = (1 - prog) * 0.58;
        const bSz = 22 + prog * 18;
        drawSprite(images.foam, bx, by, bSz, bSz, prog * 3, false);
        ctx.restore();
      }
      const sway = 1 + Math.sin(timeSec * 3.2 + an.x) * 0.04;
      drawSprite(images.anemone, an.x, an.y, 78 * sway, 78 / sway, Math.sin(timeSec * 1.4) * 0.06, false);
    }

    // 4. Flowing Watercolor Water Layer
    renderWaterLayer(timeSec);

    // 5. Solid Rocks & Sun-Bleached Driftwood Flumes (fast contact ellipse instead of shadowBlur)
    for (let i = 0; i < world.solids.length; i++) {
      const s = world.solids[i];
      const img = s.kind === "driftwood" ? images.driftwood : s.kind === "rock2" ? images.rock2 : images.rock1;
      const isTallRock = s.kind !== "driftwood" && s.h > s.w * 1.25;
      const drawW = isTallRock ? s.h * 1.08 : s.kind === "driftwood" ? s.w * 1.04 : s.w * 1.1;
      const drawH = isTallRock ? s.w * 1.16 : s.kind === "driftwood" ? s.h * 1.35 : s.h * 1.14;
      const drawAng = isTallRock ? s.angle + Math.PI * 0.5 : s.angle;

      ctx.save();
      ctx.translate(s.x, s.y + 5);
      if (s.angle) ctx.rotate(s.angle);
      ctx.fillStyle = "rgba(48, 28, 12, 0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, s.w * 0.51, s.h * 0.51, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawSprite(img, s.x, s.y, drawW, drawH, drawAng, false);
    }

    // 6. Starfish Bounce Pads & Trajectory Dots
    for (let i = 0; i < world.starfishes.length; i++) {
      const sf = world.starfishes[i];
      ctx.save();
      for (let k = 1; k <= 5; k++) {
        const t = (k / 6) * sf.airFrames;
        const gx = sf.x + sf.launchVx * t;
        const gy = sf.y + sf.launchVy * t + 0.5 * 0.16 * t * t;
        const pulseDot = ((timeSec * 2.2 - k * 0.15) % 1 + 1) % 1;
        ctx.globalAlpha = 0.25 + (1 - pulseDot) * 0.25;
        drawSprite(images.foam, gx, gy, 15, 15, 0, false);
      }
      ctx.restore();

      const bounceScale = 1 + sf.pulse * 0.28 + Math.sin(timeSec * 2.8 + sf.x) * 0.03;
      drawSprite(images.starfish, sf.x, sf.y, 78 * bounceScale, 76 / Math.max(0.85, bounceScale * 0.92), 0, false);
    }

    // 7. Spiral Conch Boosters
    for (let i = 0; i < world.conches.length; i++) {
      const co = world.conches[i];
      const ang = co.angles[co.angleIndex] || 0;

      ctx.save();
      for (let k = 1; k <= 4; k++) {
        const t = k * 5;
        const gx = co.x + Math.cos(ang) * (20 + co.power * t);
        const gy = co.y + Math.sin(ang) * (20 + co.power * t) + 0.5 * 0.04 * t * t;
        ctx.globalAlpha = 0.34 - k * 0.05;
        drawSprite(images.foam, gx, gy, 16, 16, 0, false);
      }
      ctx.restore();

      if (co.rotatable) {
        ctx.save();
        ctx.translate(co.x, co.y);
        ctx.rotate(timeSec * 0.5);
        ctx.strokeStyle = "rgba(23, 148, 165, 0.72)";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const cScale = 1 + co.pulse * 0.22;
      drawSprite(images.conch, co.x, co.y, 88 * cScale, 54 * cScale, ang, false);
    }

    // 8. Frosted Sea-Glass Stars
    for (let i = 0; i < world.stars.length; i++) {
      const st = world.stars[i];
      if (st.collected && st.popAnim >= 1) continue;
      const bob = Math.sin(timeSec * 3.1 + st.x * 0.02) * 3;
      const scale = st.collected ? 1 + st.popAnim * 0.55 : 1 + (st.wetness / 8) * 0.14;
      ctx.save();
      ctx.globalAlpha = st.collected ? 1 - st.popAnim : 1;
      drawSprite(images.seaglassStar, st.x, st.y + bob, 50 * scale, 50 * scale, st.popAnim * 0.6, false);
      ctx.restore();
    }

    // 9. Red Beach Crabs & Rolling Pearls
    for (let i = 0; i < world.crabs.length; i++) {
      const cr = world.crabs[i];
      const rockAng = cr.happy ? Math.sin(timeSec * 4) * 0.05 : Math.sin(timeSec * 5.2 + cr.baseX) * 0.08;
      const img = cr.happy ? images.crabHappy : images.crabBlock;
      drawSprite(img, cr.x, cr.y, cr.happy ? 84 : 92, cr.happy ? 56 : 62, rockAng, false);

      if (!cr.happy) {
        const by = cr.y - 50 + Math.sin(timeSec * 3) * 3;
        ctx.save();
        ctx.fillStyle = "rgba(255, 252, 244, 0.9)";
        ctx.strokeStyle = "rgba(110, 82, 58, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cr.x, by, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawSprite(images.pearl, cr.x, by, 26, 25, 0, false);
        ctx.restore();
      }
    }

    for (let i = 0; i < world.pearls.length; i++) {
      const p = world.pearls[i];
      if (p.delivered) continue;
      const jumpFrac = p.airborne > 0 ? Math.sin((1 - p.airborne / p.airTotal) * Math.PI) : 0;
      if (jumpFrac > 0.01) {
        ctx.save();
        ctx.fillStyle = "rgba(45, 28, 12, 0.22)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 12, 14, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const sc = 1 + jumpFrac * 0.28;
      drawSprite(images.pearl, p.x, p.y - jumpFrac * 24, 42 * sc, 40 * sc, p.awake ? p.x * 0.03 : 0, false);
    }

    // 10. Scallop Sluice Gates
    for (let i = 0; i < world.gates.length; i++) {
      const g = world.gates[i];
      if (!g.open && playerHasDug) {
        const ringR = 44 + ((timeSec * 28) % 16);
        const ringA = 0.55 * (1 - ((timeSec * 28) % 16) / 16);
        ctx.save();
        ctx.strokeStyle = "rgba(23, 148, 165, " + ringA.toFixed(3) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(g.x, g.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const gImg = g.open ? images.gateOpen : images.gateClosed;
      const bob = !g.open ? Math.sin(timeSec * 3.4 + g.x) * 2 : 0;
      drawSprite(gImg, g.x, g.y + bob, 92, 92, 0, false);
    }

    // 11. Airborne water droplets
    for (let i = 0; i < world.drops.length; i++) {
      const d = world.drops[i];
      if (d.airborne <= 0) continue;
      const jumpFrac = Math.sin((1 - d.airborne / Math.max(1, d.airTotal)) * Math.PI);
      ctx.save();
      ctx.globalAlpha = 0.78;
      drawSprite(images.foam, d.x, d.y - jumpFrac * 18, 24 + jumpFrac * 8, 24 + jumpFrac * 8, d.age * 0.1, false);
      ctx.restore();
    }

    // 12. Little Fish Friends
    for (let i = 0; i < world.fishes.length; i++) {
      const f = world.fishes[i];
      const fImg = getFishImg(f.species);
      const jumpFrac = f.airborne > 0 ? Math.sin((1 - f.airborne / Math.max(1, f.airTotal)) * Math.PI) : 0;
      const wiggle = Math.sin(timeSec * (f.awake ? 11 : 5.5) + f.wigglePhase) * (f.awake ? 0.08 : 0.11);

      if (jumpFrac > 0.01) {
        ctx.save();
        ctx.fillStyle = "rgba(32, 22, 10, 0.25)";
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 16, 24 * (1 - jumpFrac * 0.25), 10 * (1 - jumpFrac * 0.25), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const scale = 1 + jumpFrac * 0.34;
      const rot = (f.facing < 0 ? -f.angle : f.angle) + wiggle;
      drawSprite(fImg, f.x, f.y - jumpFrac * 30, 66 * scale, 46 * scale, rot, f.facing < 0);
    }

    // 13. Foam splash bursts & scooped sand flecks
    for (let i = foamBursts.length - 1; i >= 0; i--) {
      const fb = foamBursts[i];
      fb.x += fb.vx;
      fb.y += fb.vy;
      fb.alpha -= 0.032;
      if (fb.alpha <= 0) {
        foamBursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = fb.alpha;
      drawSprite(images.foam, fb.x, fb.y, fb.size, fb.size, fb.rot, false);
      ctx.restore();
    }

    for (let i = sandFlecks.length - 1; i >= 0; i--) {
      const sf = sandFlecks[i];
      sf.x += sf.vx;
      sf.y += sf.vy;
      sf.vy += 0.18;
      sf.life -= 0.055;
      if (sf.life <= 0) {
        sandFlecks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = sf.life;
      ctx.fillStyle = "#c99757";
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 14. Level 1 Shovel Tutorial & Live Toy-Shovel Scoop Cursor
    if (lv.guide && !playerHasDug && world.gates.every(function (g) { return !g.open; })) {
      const cycle = (timeSec * 0.55) % 1.35;
      if (cycle <= 1.0) {
        const pts = lv.guide;
        const seg = cycle * (pts.length - 1);
        const idx = Math.min(pts.length - 2, Math.floor(seg));
        const frac = seg - idx;
        const gx = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * frac;
        const gy = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * frac;

        ctx.save();
        ctx.strokeStyle = "rgba(255, 250, 236, 0.75)";
        ctx.lineWidth = 8;
        ctx.setLineDash([12, 12]);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();
        ctx.restore();

        drawSprite(images.shovel, gx + 18, gy - 16, 68, 66, 0, false);
      } else {
        const g0 = world.gates[0];
        const bob = Math.sin(timeSec * 8) * 5;
        drawSprite(images.shovel, g0.x + 36, g0.y + 18 + bob, 64, 62, -0.35, false);
      }
    } else if (pointer.active && pointer.scoopActive) {
      drawSprite(images.shovel, pointer.x + 20, pointer.y - 18, 62, 60, -0.12, false);
    }
  }

  let lastTime = performance.now();
  let accum = 0;
  const STEP_MS = 1000 / 60;

  document.addEventListener("visibilitychange", function () {
    lastTime = performance.now();
    accum = 0;
    cancelGesture();
  });

  window.addEventListener("blur", function () {
    cancelGesture();
  });

  function frameLoop(now) {
    const dt = Math.min(50, Math.max(0, now - lastTime));
    lastTime = now;

    if (!paused && world) {
      accum += dt;
      while (accum >= STEP_MS) {
        world.step();
        if (world.state === "won" && !winShown) {
          if (winDelayTicks > 0) {
            winDelayTicks--;
            if (winDelayTicks === 0) showWinModal();
          }
        }
        accum -= STEP_MS;
      }
    }

    renderFrame(now);
    requestAnimationFrame(frameLoop);
  }

  window.__tideCreek = {
    getWorld: function () { return world; },
    startLevel: startLevel,
    levels: levels,
  };

  // Boot
  const assetEntries = Object.keys(ASSET_PATHS).map(function (k) {
    return loadImage(k, ASSET_PATHS[k]);
  });

  (window.ClayLoad || Promise).all(assetEntries)
    .then(function () {
      waterPattern = waterRenderCtx.createPattern(images.waterTex, "repeat");
      resizeStage();
      startLevel(currentLevelIdx);
      if(window.ClayLoad) window.ClayLoad.ready();
      requestAnimationFrame(function (t) {
        lastTime = t;
        requestAnimationFrame(frameLoop);
      });
    })
    .catch(function (err) {
      if(window.ClayLoad) window.ClayLoad.fail();
      console.error(err);
      hintBannerEl.textContent = "美术资源加载失败，请刷新页面重试。";
    });
})();
