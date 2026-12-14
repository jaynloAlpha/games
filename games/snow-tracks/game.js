(function (root) {
  "use strict";

  var Catalog = root.SnowTracksCatalog;
  var Levels = root.SnowTracksLevels;
  var Sound = root.SnowTracksSound;
  var World3D = root.SnowTracksWorld3D;
  if (!Catalog || !Levels || !World3D) return;

  var SAVE_KEY = "clayplay.snowtracks.save.v1";

  function loadSave() {
    var def = {
      currentLevel: 1,
      completed: [],
      metSpecies: ["fawn"],
    };
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return def;
      var parsed = JSON.parse(raw);
      return {
        currentLevel: Math.max(1, Math.min(Levels.COUNT, Number(parsed.currentLevel) || 1)),
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        metSpecies: Array.isArray(parsed.metSpecies) && parsed.metSpecies.length ? parsed.metSpecies : ["fawn"],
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

  // DOM Elements
  var elCanvas = document.getElementById("snow-canvas");
  var elHud = document.getElementById("hud");
  var elHudLevel = document.getElementById("hud-level-label");
  var elHudGuideCount = document.getElementById("hud-guide-count");
  var elTicket = document.getElementById("mission-ticket");
  var elHint = document.getElementById("hint-banner");

  var elStartScreen = document.getElementById("start-screen");
  var elStartSub = document.getElementById("start-subtitle");
  var elBtnStart = document.getElementById("btn-start");
  var elBtnStartText = document.getElementById("btn-start-text");

  var elPauseModal = document.getElementById("pause-modal");
  var elPauseInfo = document.getElementById("pause-level-info");
  var elWinModal = document.getElementById("win-modal");
  var elWinTitle = document.getElementById("win-title");
  var elWinDesc = document.getElementById("win-desc");
  var elWinStrip = document.getElementById("win-rescued-strip");
  var elBtnNextLevel = document.getElementById("btn-next-level");

  var elLevelsModal = document.getElementById("levels-modal");
  var elLevelsContainer = document.getElementById("levels-container");

  var elGuideModal = document.getElementById("guide-modal");
  var elGuideTabs = document.getElementById("guide-tabs");
  var elGuideCanvas = document.getElementById("guide-canvas");
  var elGuidePinyin = document.getElementById("guide-pinyin");
  var elGuideName = document.getElementById("guide-animal-name");
  var elGuideEn = document.getElementById("guide-en");
  var elGuideSvg = document.getElementById("guide-track-svg");
  var elGuideTrackTitle = document.getElementById("guide-track-title");
  var elGuideGait = document.getElementById("guide-gait-tip");
  var elGuideFact = document.getElementById("guide-fact");

  var elBtnZoom = document.getElementById("btn-zoom");
  var elZoomLabel = document.getElementById("zoom-label");
  var elBtnMute = document.getElementById("btn-mute");

  var world = null;
  var guideViewer = null;
  var activeLevelNum = save.currentLevel;
  var activeLevelData = null;
  var playing = false;
  var selectedGuideSpecies = "fawn";
  var hintTimer = null;

  function showHint(msg, durationMs) {
    if (!msg) return;
    elHint.textContent = msg;
    elHint.hidden = false;
    if (hintTimer) clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      elHint.hidden = true;
    }, durationMs || 4200);
  }

  function updateMuteUI() {
    var m = Sound ? Sound.isMuted() : false;
    elBtnMute.textContent = m ? "🔇" : "🔊";
    elBtnMute.setAttribute("aria-label", m ? "声音已关，点击开启" : "声音已开，点击静音");
  }

  function updateZoomUI() {
    if (!world) return;
    var far = world.isFarView();
    elBtnZoom.setAttribute("aria-pressed", far ? "true" : "false");
    elZoomLabel.textContent = far ? "近景看印" : "远景看烟";
  }

  function updateGuideCountUI() {
    elHudGuideCount.textContent = save.metSpecies.length + "/" + Catalog.LIST.length;
  }

  function renderMissionTicket(animals) {
    elTicket.innerHTML = "";
    if (!activeLevelData) return;

    if (activeLevelData.id === 0) {
      var yardSpan = document.createElement("span");
      yardSpan.className = "ticket-home-call";
      yardSpan.textContent = "🏡 暖屋雪院：点小动物跟队，点小木屋添柴吐烟圈";
      elTicket.appendChild(yardSpan);
      return;
    }

    var allFound = animals.length > 0 && animals.every(function (a) {
      return a.state !== "hiding";
    });

    animals.forEach(function (a) {
      var done = a.state !== "hiding";
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "ticket-item" + (done ? " done" : "");
      chip.title = "点击打开足迹图鉴对照 " + a.meta.name;
      chip.innerHTML =
        '<span class="ticket-track-icon">' + a.meta.svgTrack + "</span>" +
        "<span>" + a.meta.name + (done ? " ✓" : " · " + a.meta.clueShort) + "</span>";
      chip.addEventListener("click", function () {
        if (Sound) Sound.click();
        openGuide(a.meta.id);
      });
      elTicket.appendChild(chip);
    });

    if (allFound) {
      var homeCall = document.createElement("span");
      homeCall.className = "ticket-home-call";
      homeCall.textContent = "🏡 顺着炊烟回暖木屋吧！";
      elTicket.appendChild(homeCall);
    }
  }

  function startLevel(num, enterPlay) {
    activeLevelNum = num;
    if (num > 0) {
      save.currentLevel = num;
      writeSave(save);
    }
    activeLevelData = Levels.build(num);
    if (world) {
      world.toggleFarView(false);
      world.loadLevel(activeLevelData, save.metSpecies);
      updateZoomUI();
      renderMissionTicket(world.getState().animals);
    }

    elHudLevel.textContent = num === 0 ? "暖屋雪院" : "第 " + num + " 关";
    updateGuideCountUI();

    if (enterPlay) {
      playing = true;
      elStartScreen.hidden = true;
      elPauseModal.hidden = true;
      elWinModal.hidden = true;
      elLevelsModal.hidden = true;
      elHud.hidden = false;
      showHint(activeLevelData.subtitle, 5200);
    } else {
      elStartSub.textContent =
        "当前进度：第 " + save.currentLevel + " 关《" + activeLevelData.title + "》—— " + activeLevelData.subtitle;
    }
  }

  function onRescueAnimal(meta, allAnimals) {
    if (save.metSpecies.indexOf(meta.id) === -1) {
      save.metSpecies.push(meta.id);
      writeSave(save);
      updateGuideCountUI();
    }
    renderMissionTicket(allAnimals);
    var remaining = allAnimals.filter(function (a) {
      return a.state === "hiding";
    }).length;
    if (remaining === 0) {
      showHint("找到 " + meta.name + " 啦！伙伴都齐了，抬头看炊烟飘来的方向回小木屋吧！", 5200);
    } else {
      showHint("找到 " + meta.name + " 啦！它正踩着你的脚印跟在身后，还有 " + remaining + " 位伙伴。", 4200);
    }
  }

  function onLevelComplete(lvl) {
    if (lvl.id > 0 && save.completed.indexOf(lvl.id) === -1) {
      save.completed.push(lvl.id);
    }
    if (lvl.id > 0 && lvl.id < Levels.COUNT) {
      save.currentLevel = lvl.id + 1;
    }
    writeSave(save);

    elWinTitle.textContent = lvl.id === Levels.COUNT ? "十八关冬日寻踪圆满通关！" : "第 " + lvl.id + " 关 · 平安归家！";
    elWinDesc.textContent = "木门推开，壁炉暖洋洋，小动物们围在火边烤干绒毛，烟囱噗噗吐出了欢快的烟圈。";
    elWinStrip.innerHTML = "";

    var st = world.getState();
    st.animals.forEach(function (a) {
      var badge = document.createElement("div");
      badge.className = "rescued-badge";
      badge.innerHTML =
        '<span class="ticket-track-icon">' + a.meta.svgTrack + "</span>" +
        "<span>" + a.meta.name + " · " + a.meta.trackTitle + "</span>";
      elWinStrip.appendChild(badge);
      selectedGuideSpecies = a.meta.id;
    });

    if (lvl.id >= Levels.COUNT) {
      elBtnNextLevel.textContent = "去暖屋雪院和大家玩 ›";
    } else {
      elBtnNextLevel.textContent = "下一关（第 " + (lvl.id + 1) + " 关）›";
    }

    setTimeout(function () {
      elWinModal.hidden = false;
    }, 650);
  }

  // ==================== Level Selector Modal ====================
  function openLevelsModal() {
    elLevelsContainer.innerHTML = "";
    var chapters = [
      { id: 1, title: "第一章 · 晴日初雪（认识六种动物脚印）" },
      { id: 2, title: "第二章 · 起风松林（交叉足迹与炊烟导航）" },
      { id: 3, title: "第三章 · 暮色归途（雪原路灯与风雪归家）" },
    ];

    chapters.forEach(function (ch) {
      var sec = document.createElement("div");
      sec.className = "chapter-group";
      var h3 = document.createElement("h3");
      h3.textContent = ch.title;
      sec.appendChild(h3);

      var grid = document.createElement("div");
      grid.className = "chapter-grid";

      Levels.ALL.filter(function (l) {
        return l.chapter === ch.id;
      }).forEach(function (l) {
        var isDone = save.completed.indexOf(l.id) !== -1;
        var isCur = l.id === activeLevelNum;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-btn" + (isCur ? " current" : "") + (isDone ? " completed" : "");
        btn.innerHTML =
          "<span>" + l.id + ". " + l.title + "</span>" +
          '<span class="lvl-check">' + (isDone ? "✓" : "›") + "</span>";
        btn.addEventListener("click", function () {
          if (Sound) {
            Sound.unlock();
            Sound.click();
          }
          startLevel(l.id, true);
        });
        grid.appendChild(btn);
      });

      sec.appendChild(grid);
      elLevelsContainer.appendChild(sec);
    });

    elLevelsModal.hidden = false;
  }

  // ==================== 360° 3D Field Guide Modal ====================
  function renderGuideTabs() {
    elGuideTabs.innerHTML = "";
    Catalog.LIST.forEach(function (sp) {
      var met = save.metSpecies.indexOf(sp.id) !== -1;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "guide-tab";
      btn.setAttribute("aria-selected", sp.id === selectedGuideSpecies ? "true" : "false");
      btn.innerHTML =
        '<span class="tab-svg">' + sp.svgTrack + "</span>" +
        "<span>" + sp.name + (met ? " ✓" : "") + "</span>";
      btn.addEventListener("click", function () {
        if (Sound) Sound.click();
        selectGuideSpecies(sp.id);
      });
      elGuideTabs.appendChild(btn);
    });
  }

  function selectGuideSpecies(spId) {
    selectedGuideSpecies = spId;
    var sp = Catalog.byId(spId);
    renderGuideTabs();
    elGuidePinyin.textContent = sp.pinyin;
    elGuideName.textContent = sp.name;
    elGuideEn.textContent = sp.enName + (save.metSpecies.indexOf(sp.id) !== -1 ? " · 已接回暖屋 ✓" : " · 待在雪原寻踪");
    elGuideSvg.innerHTML = sp.svgTrack;
    elGuideTrackTitle.textContent = "足迹特征：" + sp.trackTitle;
    elGuideGait.textContent = sp.gaitTip + " 常藏在：" + sp.hideHint + "。";
    elGuideFact.textContent = sp.fact;

    if (guideViewer) {
      guideViewer.resetSpin();
      guideViewer.showSpecies(spId);
      guideViewer.resize();
    }
  }

  function openGuide(initialSpeciesId) {
    elGuideModal.hidden = false;
    selectGuideSpecies(initialSpeciesId || selectedGuideSpecies || "fawn");
    requestAnimationFrame(function () {
      if (guideViewer) guideViewer.resize();
    });
  }

  function isModalOpen() {
    return !elStartScreen.hidden || !elPauseModal.hidden || !elWinModal.hidden || !elLevelsModal.hidden || !elGuideModal.hidden;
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
    if (!playing || isModalOpen() || !world) return;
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
        updateZoomUI();
        pinchStartDist = curDist;
      } else if (pinchStartDist - curDist > 36) {
        world.toggleFarView(true);
        updateZoomUI();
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
        if (wasTap && playing && !isModalOpen()) {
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
      if (!playing || isModalOpen() || !world) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) > 6) {
        world.toggleFarView(e.deltaY > 0);
        updateZoomUI();
      }
    },
    { passive: false }
  );

  // Keyboard Controls
  var keysDown = {};
  root.addEventListener("keydown", function (e) {
    keysDown[e.code] = true;
    if (e.code === "Escape") {
      if (!elGuideModal.hidden) elGuideModal.hidden = true;
      else if (!elLevelsModal.hidden) elLevelsModal.hidden = true;
      else if (!elPauseModal.hidden) elPauseModal.hidden = true;
      else if (playing && elWinModal.hidden) openPause();
    } else if ((e.code === "KeyZ" || e.code === "Space") && playing && !isModalOpen() && world) {
      e.preventDefault();
      world.toggleFarView();
      updateZoomUI();
    } else if (e.code === "KeyG" && playing && elWinModal.hidden) {
      if (elGuideModal.hidden) openGuide();
      else elGuideModal.hidden = true;
    }
  });
  root.addEventListener("keyup", function (e) {
    keysDown[e.code] = false;
  });

  function getKeyboardVector() {
    if (!playing || isModalOpen()) return null;
    var kx = 0, kz = 0;
    if (keysDown.ArrowLeft || keysDown.KeyA) kx -= 1;
    if (keysDown.ArrowRight || keysDown.KeyD) kx += 1;
    if (keysDown.ArrowUp || keysDown.KeyW) kz -= 1;
    if (keysDown.ArrowDown || keysDown.KeyS) kz += 1;
    if (kx === 0 && kz === 0) return null;
    var l = Math.hypot(kx, kz);
    return { x: kx / l, z: kz / l };
  }

  // ==================== UI Button Wiring ====================
  function openPause() {
    if (!activeLevelData) return;
    elPauseInfo.textContent =
      activeLevelData.id === 0
        ? "暖屋雪院 · 自由漫步模式"
        : activeLevelData.chapterName + " · 第 " + activeLevelData.id + " 关《" + activeLevelData.title + "》";
    elPauseModal.hidden = false;
  }

  elBtnStart.addEventListener("click", function () {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    startLevel(save.currentLevel, true);
  });

  document.getElementById("btn-open-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    openLevelsModal();
  });
  document.getElementById("btn-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    openLevelsModal();
  });
  document.getElementById("btn-pause-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    elPauseModal.hidden = true;
    openLevelsModal();
  });
  document.getElementById("btn-close-levels").addEventListener("click", function () {
    if (Sound) Sound.click();
    elLevelsModal.hidden = true;
  });

  function enterYard() {
    if (Sound) {
      Sound.unlock();
      Sound.click();
    }
    startLevel(0, true);
  }
  document.getElementById("btn-yard").addEventListener("click", enterYard);
  document.getElementById("btn-pause-yard").addEventListener("click", enterYard);
  document.getElementById("btn-levels-yard").addEventListener("click", enterYard);

  document.getElementById("btn-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide();
  });
  document.getElementById("btn-start-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide();
  });
  document.getElementById("btn-win-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    openGuide(selectedGuideSpecies);
  });
  document.getElementById("btn-close-guide").addEventListener("click", function () {
    if (Sound) Sound.click();
    elGuideModal.hidden = true;
  });
  document.getElementById("btn-guide-speak").addEventListener("click", function () {
    var sp = Catalog.byId(selectedGuideSpecies);
    if (Sound) {
      Sound.unlock();
      Sound.animal(sp.soundType);
      Sound.speak(sp.name + "。" + sp.trackTitle + "。" + sp.fact);
    }
  });

  elBtnZoom.addEventListener("click", function () {
    if (!world) return;
    if (Sound) Sound.click();
    world.toggleFarView();
    updateZoomUI();
  });

  elBtnMute.addEventListener("click", function () {
    if (!Sound) return;
    Sound.toggleMute();
    updateMuteUI();
  });

  document.getElementById("btn-pause").addEventListener("click", function () {
    if (Sound) Sound.click();
    openPause();
  });
  document.getElementById("btn-resume").addEventListener("click", function () {
    if (Sound) Sound.click();
    elPauseModal.hidden = true;
  });
  document.getElementById("btn-restart").addEventListener("click", function () {
    if (Sound) Sound.click();
    startLevel(activeLevelNum, true);
  });

  elBtnNextLevel.addEventListener("click", function () {
    if (Sound) Sound.click();
    if (activeLevelNum >= Levels.COUNT) {
      startLevel(0, true);
    } else {
      startLevel(activeLevelNum + 1, true);
    }
  });

  root.addEventListener("resize", function () {
    if (world) world.resize();
    if (guideViewer && !elGuideModal.hidden) guideViewer.resize();
  });

  // ==================== Boot 3D Assets & Main Loop ====================
  updateMuteUI();
  updateGuideCountUI();

  World3D.loadAssets()
    .then(function (assets) {
      world = World3D.createWorld(elCanvas, assets, {
        onRescue: onRescueAnimal,
        onLevelComplete: onLevelComplete,
        onHint: function (msg) {
          showHint(msg, 4000);
        },
      });
      guideViewer = World3D.createGuideViewer(elGuideCanvas, assets);

      startLevel(save.currentLevel, false);
      elBtnStart.disabled = false;
      elBtnStartText.textContent =
        save.completed.length > 0 ? "继续踏雪（第 " + save.currentLevel + " 关）›" : "踏雪出发 ›";

      var lastTime = performance.now();
      function frame(now) {
        requestAnimationFrame(frame);
        var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // If holding pointer down continuously without moving mouse, keep walking toward pointer!
        if (primaryPointer && primaryPointer.moved && playing && !isModalOpen()) {
          updateDragToward(primaryPointer.lastX, primaryPointer.lastY);
        }

        if (!elGuideModal.hidden && guideViewer) {
          guideViewer.renderStep(dt);
          return;
        }

        if (elPauseModal.hidden) {
          world.update(dt, getKeyboardVector());
        }
        world.render();
      }
      requestAnimationFrame(frame);
    })
    .catch(function (err) {
      console.error("Failed to load 3D snow-tracks assets:", err);
      elBtnStartText.textContent = "加载失败，请刷新重试";
    });
})(window);
