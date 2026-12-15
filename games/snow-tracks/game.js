(function (root) {
  "use strict";

  var Catalog = root.SnowTracksCatalog;
  var Levels = root.SnowTracksLevels;
  var Sound = root.SnowTracksSound;
  var World3D = root.SnowTracksWorld3D;
  if (!Catalog || !Levels || !World3D) return;

  var SAVE_KEY = "clayplay.snowtracks.valley.v3";

  function defaultSave() {
    return {
      metSpecies: [],
      woodStock: 1,
      builtStructures: [],
      stakeProgress: {},
      pushedBridges: [],
      litLanterns: [],
      solsticeActive: false,
      seenBiomes: { courtyard: true },
    };
  }

  function loadSave() {
    var def = defaultSave();
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      var p = JSON.parse(raw);
      return {
        metSpecies: Array.isArray(p.metSpecies) ? p.metSpecies : [],
        woodStock: typeof p.woodStock === "number" && !isNaN(p.woodStock) ? Math.max(0, Math.floor(p.woodStock)) : 1,
        builtStructures: Array.isArray(p.builtStructures) ? p.builtStructures : [],
        stakeProgress: p.stakeProgress && typeof p.stakeProgress === "object" ? p.stakeProgress : {},
        pushedBridges: Array.isArray(p.pushedBridges) ? p.pushedBridges : [],
        litLanterns: Array.isArray(p.litLanterns) ? p.litLanterns : [],
        solsticeActive: !!p.solsticeActive,
        seenBiomes: p.seenBiomes && typeof p.seenBiomes === "object" ? p.seenBiomes : { courtyard: true },
      };
    } catch (e) {
      return def;
    }
  }

  function writeSave(s) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) {}
  }

  var save = loadSave();

  // DOM Elements (Minimal & Visual-First)
  var elCanvas = document.getElementById("snow-canvas");
  var elHud = document.getElementById("hud");
  var elHudGuideCount = document.getElementById("hud-guide-count");
  var elHudWoodCount = document.getElementById("hud-wood-count");

  var elBtnGuide = document.getElementById("btn-guide");
  var elBtnSolstice = document.getElementById("btn-solstice");
  var elBtnHome = document.getElementById("btn-home");
  var elBtnZoom = document.getElementById("btn-zoom");
  var elBtnMute = document.getElementById("btn-mute");

  var elToast = document.getElementById("stamp-toast");
  var elToastIcon = document.getElementById("stamp-toast-icon");
  var elToastText = document.getElementById("stamp-toast-text");

  var elStartScreen = document.getElementById("start-screen");
  var elBtnStart = document.getElementById("btn-start");
  var elBtnStartText = document.getElementById("btn-start-text");
  var elBtnNewSnow = document.getElementById("btn-new-snow");

  var elGuideModal = document.getElementById("guide-modal");
  var elMapPins = document.getElementById("valley-map-pins");
  var elGuideCanvas = document.getElementById("guide-canvas");
  var elGuideSvg = document.getElementById("guide-track-svg");
  var elGuideName = document.getElementById("guide-animal-name");
  var elGuideRegion = document.getElementById("guide-region-tag");
  var elGuideCue = document.getElementById("guide-track-cue");
  var elSketchYardStat = document.getElementById("sketch-yard-progress");

  var world = null;
  var guideViewer = null;
  var assetsReady = false;
  var playing = false;
  var selectedSpecies = "fawn";
  var toastTimer = null;

  var BIOME_STAMPS = {
    south: { icon: "🌲", label: "南麓 · 初雪松林" },
    east: { icon: "🧊", label: "东湾 · 冰封镜湖" },
    west: { icon: "🌊", label: "西涧 · 白桦冰溪" },
    north: { icon: "🌬️", label: "北岭 · 风口雪脊" },
  };

  function showStamp(text, iconHtmlOrEmoji, durationMs) {
    if (!text) return;
    elToastIcon.innerHTML = iconHtmlOrEmoji || "";
    elToastText.textContent = text;
    elToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      elToast.hidden = true;
    }, durationMs || 2000);
  }

  function hasSolsticeUnlocked() {
    return (
      save.builtStructures.indexOf("woodshed") !== -1 ||
      save.metSpecies.length >= Catalog.LIST.length
    );
  }

  function syncHud() {
    elHudGuideCount.textContent = save.metSpecies.length + "/" + Catalog.LIST.length;
    elHudWoodCount.textContent = String(save.woodStock);

    var m = Sound ? Sound.isMuted() : false;
    elBtnMute.textContent = m ? "🔇" : "🔊";

    if (world) {
      var far = world.isFarView();
      elBtnZoom.setAttribute("aria-pressed", far ? "true" : "false");
    }

    var canSolstice = hasSolsticeUnlocked();
    elBtnSolstice.hidden = !canSolstice;
    if (canSolstice) {
      elBtnSolstice.setAttribute("aria-pressed", save.solsticeActive ? "true" : "false");
      elBtnSolstice.textContent = save.solsticeActive ? "☀️" : "🏮";
    }
  }

  function enterValley() {
    if (!assetsReady || playing) return;
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    playing = true;
    elStartScreen.hidden = true;
    elHud.hidden = false;
    syncHud();
  }

  function resetFreshValley() {
    if (!world) return;
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    save = defaultSave();
    writeSave(save);
    world.toggleFarView(false);
    world.loadValley(Levels.buildValley(), save);
    elGuideModal.hidden = true;
    playing = true;
    elStartScreen.hidden = true;
    elHud.hidden = false;
    syncHud();
    showStamp("新雪铺满冬林雪谷", "❄️", 2000);
  }

  // ==================== Visual 4-Biome Compass Map & 360° 3D Sketchbook ====================
  function renderMapPins() {
    elMapPins.innerHTML = "";
    Catalog.LIST.forEach(function (sp) {
      var met = save.metSpecies.indexOf(sp.id) !== -1;
      var pin = document.createElement("button");
      pin.type = "button";
      pin.className =
        "map-pin-btn" +
        (met ? " met" : "") +
        (sp.id === selectedSpecies ? " selected" : "");
      var pos = sp.compassPos || [120, 120];
      pin.style.left = ((pos[0] / 240) * 100).toFixed(1) + "%";
      pin.style.top = ((pos[1] / 240) * 100).toFixed(1) + "%";
      pin.title = sp.name + " · " + (sp.regionName || "");
      pin.innerHTML = sp.svgTrack;
      pin.addEventListener("click", function () {
        if (Sound) Sound.click();
        selectGuideSpecies(sp.id);
      });
      elMapPins.appendChild(pin);
    });
  }

  function selectGuideSpecies(spId) {
    selectedSpecies = spId;
    var sp = Catalog.byId(spId);
    var met = save.metSpecies.indexOf(sp.id) !== -1;
    renderMapPins();

    elGuideSvg.innerHTML = sp.svgTrack;
    elGuideName.textContent = sp.name + (met ? " ✓" : "");
    elGuideRegion.textContent = met ? "已归暖屋 · " + sp.regionName : sp.regionName;
    elGuideRegion.className = "region-tag" + (met ? " met" : "");
    elGuideCue.textContent = sp.trackTitle + " · " + sp.clueShort;
    elSketchYardStat.textContent = "🏡 庭院木屋 " + save.builtStructures.length + "/" + Catalog.YARD_BUILDINGS.length;

    if (guideViewer) {
      guideViewer.resetSpin();
      guideViewer.showSpecies(spId);
      guideViewer.resize();
    }
  }

  function openGuide(spId) {
    elGuideModal.hidden = false;
    // Default to first unrescued species or most recently met species
    var pick = spId || selectedSpecies;
    if (!spId && save.metSpecies.indexOf(pick) !== -1) {
      for (var i = 0; i < Catalog.LIST.length; i++) {
        if (save.metSpecies.indexOf(Catalog.LIST[i].id) === -1) {
          pick = Catalog.LIST[i].id;
          break;
        }
      }
    }
    selectGuideSpecies(pick);
    requestAnimationFrame(function () {
      if (guideViewer) guideViewer.resize();
    });
  }

  function isOverlayBlocking() {
    return !elGuideModal.hidden;
  }

  // ==================== World Event Callbacks (Zero Pop-up Modals!) ====================
  function onRescueAnimal(meta) {
    selectedSpecies = meta.id;
    showStamp(meta.name + " · 跟上回暖屋吧", meta.svgTrack, 2400);
  }

  function onAnimalsHome(newlyHomedMetas) {
    var addedNew = false;
    newlyHomedMetas.forEach(function (meta) {
      if (save.metSpecies.indexOf(meta.id) === -1) {
        save.metSpecies.push(meta.id);
        addedNew = true;
      }
      selectedSpecies = meta.id;
    });
    if (addedNew) writeSave(save);
    syncHud();

    if (save.metSpecies.length >= Catalog.LIST.length && !save.solsticeActive) {
      save.solsticeActive = true;
      writeSave(save);
      if (world) world.setSolsticeNight(true, false);
      syncHud();
      showStamp("九只冬林伙伴团圆 · 冬至灯笼夜点亮！", "🏮", 3600);
      return;
    }

    var lead = newlyHomedMetas[newlyHomedMetas.length - 1];
    showStamp(
      lead.name + " 入住暖屋庭院 (" + save.metSpecies.length + "/" + Catalog.LIST.length + ")",
      lead.svgTrack,
      2400
    );
  }

  function onWoodChange(newStock) {
    save.woodStock = newStock;
    writeSave(save);
    syncHud();
  }

  function onStakeProgress(bDef, current, cost) {
    save.stakeProgress[bDef.id] = current;
    writeSave(save);
    if (current < cost) {
      showStamp(bDef.name + " " + current + "/" + cost, "🪵", 1400);
    }
  }

  function onBuildingBuilt(bDef) {
    if (save.builtStructures.indexOf(bDef.id) === -1) {
      save.builtStructures.push(bDef.id);
    }
    save.stakeProgress[bDef.id] = bDef.cost;
    writeSave(save);
    syncHud();
    showStamp(bDef.name + " 建成", bDef.icon, 2400);
  }

  function onBridgePushed(bridgeId) {
    if (save.pushedBridges.indexOf(bridgeId) === -1) {
      save.pushedBridges.push(bridgeId);
      writeSave(save);
    }
    showStamp("雪松独木桥已架通", "🌲", 2000);
  }

  function onLanternLit(lIdx) {
    if (save.litLanterns.indexOf(lIdx) === -1) {
      save.litLanterns.push(lIdx);
      writeSave(save);
    }
  }

  function onBiomeEnter(biomeId) {
    var b = BIOME_STAMPS[biomeId];
    if (!b) return;
    if (!save.seenBiomes[biomeId]) {
      save.seenBiomes[biomeId] = true;
      writeSave(save);
      showStamp(b.label, b.icon, 2100);
    }
  }

  function toggleSolstice() {
    if (!world) return;
    if (Sound) Sound.unlock();
    var on = world.setSolsticeNight();
    save.solsticeActive = on;
    writeSave(save);
    syncHud();
    showStamp(on ? "冬至灯笼夜" : "晴日冬林", on ? "🏮" : "☀️", 2000);
  }

  // ==================== Pointer, Touch Pinch, Wheel & Keyboard Input ====================
  var activePointers = new Map();
  var primaryPointer = null;
  var pinchStartDist = 0;

  function updateDragToward(clientX, clientY) {
    if (!world) return;
    var hit = world.screenToGround(clientX, clientY);
    if (!hit) return;
    var st = world.getState();
    var dx = hit.x - st.ranger.x;
    var dz = hit.z - st.ranger.z;
    var d = Math.hypot(dx, dz);
    if (d < 0.25) {
      world.setMoveVector(0, 0, true);
    } else {
      var strength = Math.min(1, d / 1.4);
      world.setMoveVector((dx / d) * strength, (dz / d) * strength, true);
    }
  }

  elCanvas.addEventListener("pointerdown", function (e) {
    if (!assetsReady || isOverlayBlocking() || !world) return;
    // Touching the snowfield directly from the title plaque smoothly starts the adventure immediately!
    if (!playing) {
      enterValley();
    }
    if (Sound) Sound.unlock();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      elCanvas.setPointerCapture(e.pointerId);
    } catch (err) {}

    if (activePointers.size === 2) {
      var pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      world.setMoveVector(0, 0, false);
      primaryPointer = null;
      return;
    }

    if (activePointers.size === 1) {
      primaryPointer = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        time: performance.now(),
        moved: false,
      };
    }
  });

  elCanvas.addEventListener("pointermove", function (e) {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2 && pinchStartDist > 10 && world) {
      var pts = Array.from(activePointers.values());
      var curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (curDist - pinchStartDist > 36) {
        world.toggleFarView(false);
        syncHud();
        pinchStartDist = curDist;
      } else if (pinchStartDist - curDist > 36) {
        world.toggleFarView(true);
        syncHud();
        pinchStartDist = curDist;
      }
      return;
    }

    if (primaryPointer && primaryPointer.id === e.pointerId) {
      primaryPointer.lastX = e.clientX;
      primaryPointer.lastY = e.clientY;
      var dist = Math.hypot(e.clientX - primaryPointer.startX, e.clientY - primaryPointer.startY);
      if (dist > 10 || performance.now() - primaryPointer.time > 160) {
        primaryPointer.moved = true;
        updateDragToward(e.clientX, e.clientY);
      }
    }
  });

  function onPointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (primaryPointer && primaryPointer.id === e.pointerId) {
      var wasTap = !primaryPointer.moved && performance.now() - primaryPointer.time < 360;
      var tx = primaryPointer.lastX;
      var ty = primaryPointer.lastY;
      primaryPointer = null;
      if (world) {
        world.setMoveVector(0, 0, false);
        if (wasTap && playing && !isOverlayBlocking()) {
          var hit = world.screenToGround(tx, ty);
          if (hit) world.handleTapAt(hit.x, hit.z);
        }
      }
    }
  }
  elCanvas.addEventListener("pointerup", onPointerEnd);
  elCanvas.addEventListener("pointercancel", onPointerEnd);

  elCanvas.addEventListener(
    "wheel",
    function (e) {
      if (!playing || isOverlayBlocking() || !world) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) > 6) {
        world.toggleFarView(e.deltaY > 0);
        syncHud();
      }
    },
    { passive: false }
  );

  // Keyboard Controls
  var keysDown = {};
  root.addEventListener("keydown", function (e) {
    keysDown[e.code] = true;
    if (!playing && assetsReady && (e.code === "Space" || e.code === "Enter" || e.code.indexOf("Arrow") === 0 || /^Key[WASD]$/.test(e.code))) {
      enterValley();
    }
    if (e.code === "Escape" && !elGuideModal.hidden) {
      elGuideModal.hidden = true;
    } else if ((e.code === "KeyZ" || e.code === "Space") && playing && !isOverlayBlocking() && world) {
      e.preventDefault();
      world.toggleFarView();
      syncHud();
    } else if (e.code === "KeyG" && playing) {
      if (elGuideModal.hidden) openGuide();
      else elGuideModal.hidden = true;
    }
  });
  root.addEventListener("keyup", function (e) {
    keysDown[e.code] = false;
  });

  function getKeyboardVector() {
    if (!playing || isOverlayBlocking()) return null;
    var kx = 0, kz = 0;
    if (keysDown.ArrowLeft || keysDown.KeyA) kx -= 1;
    if (keysDown.ArrowRight || keysDown.KeyD) kx += 1;
    if (keysDown.ArrowUp || keysDown.KeyW) kz -= 1;
    if (keysDown.ArrowDown || keysDown.KeyS) kz += 1;
    if (kx === 0 && kz === 0) return null;
    var l = Math.hypot(kx, kz);
    return { x: kx / l, z: kz / l };
  }

  // ==================== Minimal Button Wiring ====================
  elBtnStart.addEventListener("click", enterValley);
  elBtnNewSnow.addEventListener("click", resetFreshValley);
  document.getElementById("btn-reset-valley").addEventListener("click", resetFreshValley);

  elBtnGuide.addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide();
  });
  document.getElementById("btn-close-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    elGuideModal.hidden = true;
  });
  elGuideModal.addEventListener("click", function (e) {
    if (e.target === elGuideModal) {
      if (Sound) Sound.click();
      elGuideModal.hidden = true;
    }
  });
  document.getElementById("btn-guide-speak").addEventListener("click", function () {
    var sp = Catalog.byId(selectedSpecies);
    if (Sound) {
      Sound.unlock();
      Sound.animal(sp.soundType);
    }
  });

  elBtnSolstice.addEventListener("click", toggleSolstice);

  elBtnHome.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.unlock();
    world.returnToCabin();
  });

  elBtnZoom.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.click();
    world.toggleFarView();
    syncHud();
  });

  elBtnMute.addEventListener("click", function () {
    if (!Sound) return;
    Sound.toggleMute();
    syncHud();
  });

  root.addEventListener("resize", function () {
    if (world) world.resize();
    if (guideViewer && !elGuideModal.hidden) guideViewer.resize();
  });

  // ==================== Boot Seamless 3D Winter Valley ====================
  syncHud();

  World3D.loadAssets()
    .then(function (assets) {
      world = World3D.createWorld(elCanvas, assets, {
        onRescue: onRescueAnimal,
        onAnimalsHome: onAnimalsHome,
        onWoodChange: onWoodChange,
        onStakeProgress: onStakeProgress,
        onBuildingBuilt: onBuildingBuilt,
        onBridgePushed: onBridgePushed,
        onLanternLit: onLanternLit,
        onBiomeEnter: onBiomeEnter,
        onToggleSolstice: toggleSolstice,
      });
      guideViewer = World3D.createGuideViewer(elGuideCanvas, assets);

      world.loadValley(Levels.buildValley(), save);
      assetsReady = true;
      elBtnStart.disabled = false;

      var hasProgress = save.metSpecies.length > 0 || save.builtStructures.length > 0;
      elBtnStartText.textContent = hasProgress ? "▶ 继续踏雪" : "▶ 踏雪出发";
      elBtnNewSnow.hidden = !hasProgress;

      var lastTime = performance.now();
      function frame(now) {
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        if (primaryPointer && primaryPointer.moved && playing && !isOverlayBlocking()) {
          updateDragToward(primaryPointer.lastX, primaryPointer.lastY);
        }

        if (!elGuideModal.hidden && guideViewer) {
          guideViewer.renderStep(dt);
          return;
        }

        world.update(dt, getKeyboardVector());
        world.render();
      }
      requestAnimationFrame(frame);
      if (window.ClayLoad) window.ClayLoad.ready();
    })
    .catch(function (err) {
      if (window.ClayLoad) window.ClayLoad.fail();
      console.error("Failed to load 3D snow-tracks assets:", err);
      elBtnStartText.textContent = "请刷新重试";
    });
})(window);
