(function (root) {
  "use strict";

  var BV = root.BananzaVoxel3D;
  var SFX = root.DiggerValleySound;
  var STORAGE_KEY = "clayplay_digger_bananza_v2";
  var STORAGE_BLUEPRINT_KEY = "clayplay_digger_blueprint_v1";

  var ATMOS_ORDER = ["meadow", "sunset", "snow", "night"];
  var ATMOS_META = {
    meadow: { icon: "☀️", label: "暖阳晴空", themeColor: "#c6efe4", toast: "☀️ 暖阳晴空 · 碧海暖阳，出发修路挖宝吧！" },
    sunset: { icon: "🌅", label: "琥珀日落", themeColor: "#f4cfa4", toast: "🌅 琥珀日落 · 暖金余晖与旋转灯塔光束开启！" },
    snow: { icon: "❄️", label: "极光飘雪", themeColor: "#d8eef5", toast: "❄️ 极光飘雪 · 银装素裹，雪花飘落大峡谷！" },
    night: { icon: "🌙", label: "萤火星空", themeColor: "#1c2b48", toast: "🌙 萤火星空 · 萤火虫起舞，灯塔与小挖机大灯夜航！" },
  };

  var els = {
    app: document.getElementById("app"),
    canvas: document.getElementById("glCanvas"),
    hud: document.getElementById("hud"),
    dock: document.getElementById("dock"),
    driveStick: document.getElementById("driveStick"),
    stickKnob: document.getElementById("stickKnob"),
    sandboxBar: document.getElementById("sandboxBar"),
    btnSaveBlueprint: document.getElementById("btnSaveBlueprint"),
    btnLoadBlueprint: document.getElementById("btnLoadBlueprint"),
    btnRandSandbox: document.getElementById("btnRandSandbox"),
    startScreen: document.getElementById("startScreen"),
    btnPlay: document.getElementById("btnPlay"),
    btnStartSandbox: document.getElementById("btnStartSandbox"),
    btnIslands: document.getElementById("btnIslands"),
    hudIslandTitle: document.getElementById("hudIslandTitle"),
    hudCrystalText: document.getElementById("hudCrystalText"),
    hudHopperPill: document.getElementById("hudHopperPill"),
    hudHopperText: document.getElementById("hudHopperText"),
    btnCodex: document.getElementById("btnCodex"),
    codexBadge: document.getElementById("codexBadge"),
    btnCamLeft: document.getElementById("btnCamLeft"),
    btnCamRight: document.getElementById("btnCamRight"),
    btnOverview: document.getElementById("btnOverview"),
    btnAtmos: document.getElementById("btnAtmos"),
    btnUndo: document.getElementById("btnUndo"),
    btnReset: document.getElementById("btnReset"),
    btnMute: document.getElementById("btnMute"),
    toastBanner: document.getElementById("toastBanner"),
    toastText: document.getElementById("toastText"),
    fossilCardToast: document.getElementById("fossilCardToast"),
    fossilToastIcon: document.getElementById("fossilToastIcon"),
    fossilToastTitle: document.getElementById("fossilToastTitle"),
    fossilToastFact: document.getElementById("fossilToastFact"),
    btnModeDig: document.getElementById("btnModeDig"),
    btnModeBuild: document.getElementById("btnModeBuild"),
    btnModeGrade: document.getElementById("btnModeGrade"),
    btnSmash: document.getElementById("btnSmash"),
    smashFill: document.getElementById("smashFill"),
    smashLabel: document.getElementById("smashLabel"),
    btnAction: document.getElementById("btnAction"),
    btnActionIco: document.getElementById("btnActionIco"),
    btnActionText: document.getElementById("btnActionText"),
    winModal: document.getElementById("winModal"),
    winConceptTag: document.getElementById("winConceptTag"),
    winTitle: document.getElementById("winTitle"),
    winDiscovery: document.getElementById("winDiscovery"),
    winCrystalBadge: document.getElementById("winCrystalBadge"),
    winFossilBadge: document.getElementById("winFossilBadge"),
    winProgressBadge: document.getElementById("winProgressBadge"),
    btnNextIsland: document.getElementById("btnNextIsland"),
    btnReplayWin: document.getElementById("btnReplayWin"),
    islandsModal: document.getElementById("islandsModal"),
    islandsGrid: document.getElementById("islandsGrid"),
    btnCloseIslands: document.getElementById("btnCloseIslands"),
    codexModal: document.getElementById("codexModal"),
    codexSub: document.getElementById("codexSub"),
    codexGrid: document.getElementById("codexGrid"),
    btnCloseCodex: document.getElementById("btnCloseCodex"),
    srStatus: document.getElementById("srStatus"),
  };

  var state = {
    started: false,
    islandIdx: 0,
    atmosId: "meadow",
    mode: "dig",         // "dig" | "build" | "grade"
    smashArmed: false,
    smashCharge: 35,     // 0..100
    hopperEarth: 6,
    maxHopper: 45,
    digCombo: 0,
    lastDigMs: 0,
    busyCart: false,
    busyDrill: false,
    wonIsland: false,
    completedIds: {},
    collectedFossils: {},
    hasUnseenFossil: false,
    undoStack: [],
    toastTimer: 0,
    fossilToastTimer: 0,
    keys: {},
    stickX: 0,
    stickY: 0,
    stickPointerId: null,
    sculpting: false,
    sculptPointerId: null,
    sculptClientX: 0,
    sculptClientY: 0,
    sculptCooldown: 0,
    grading: false,
    gradePointerId: null,
    gradeStart: null,
    gradeCur: null,
    orbiting: false,
    orbitPointerId: null,
    orbitLastX: 0,
    orbitLastY: 0,
    activeTouches: {},
    twoFingerLastX: 0,
    twoFingerLastY: 0,
    twoFingerLastDist: 0,
    twoFingerActive: false,
    lastWaterStatus: "blocked",
  };

  function hasSavedBlueprint() {
    try {
      return Boolean(root.localStorage && root.localStorage.getItem(STORAGE_BLUEPRINT_KEY));
    } catch (e) {
      return false;
    }
  }

  function applyAtmosphereUI(id) {
    var meta = ATMOS_META[id] || ATMOS_META.meadow;
    state.atmosId = ATMOS_META[id] ? id : "meadow";
    if (els.app) els.app.setAttribute("data-atmos", state.atmosId);
    if (els.btnAtmos) {
      els.btnAtmos.textContent = meta.icon;
      els.btnAtmos.title = "光影与天气：" + meta.label + " (点击切换 / T键)";
    }
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", meta.themeColor);
  }

  function loadProgress() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          if (parsed.completedIds && typeof parsed.completedIds === "object") {
            state.completedIds = parsed.completedIds;
            if (parsed.collectedFossils && typeof parsed.collectedFossils === "object") {
              state.collectedFossils = parsed.collectedFossils;
            }
          } else {
            // Backward compatibility with v1/v2 flat completedIds map
            state.completedIds = parsed;
          }
        }
      }
    } catch (e) {
      // Ignore private browsing storage restrictions
    }
    if (world && world.setCollectedFossilIds) {
      world.setCollectedFossilIds(state.collectedFossils);
    }
  }

  function saveProgress() {
    try {
      if (root.localStorage) {
        root.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          completedIds: state.completedIds,
          collectedFossils: state.collectedFossils,
        }));
      }
    } catch (e) {
      // Ignore
    }
  }

  function getCollectedFossilCount() {
    var list = BV.FOSSIL_CATALOG || [];
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      if (state.collectedFossils[list[i].id]) n++;
    }
    return n;
  }

  function getCompletedCount() {
    var count = 0;
    for (var i = 0; i < BV.ISLANDS.length; i++) {
      if (state.completedIds[BV.ISLANDS[i].id]) count++;
    }
    return count;
  }

  function currentIsland() {
    return BV.ISLANDS[state.islandIdx] || BV.ISLANDS[0];
  }

  function findSandboxIndex() {
    for (var i = 0; i < BV.ISLANDS.length; i++) {
      if (BV.ISLANDS[i].isSandbox) return i;
    }
    return BV.ISLANDS.length - 1;
  }

  function showToast(msg, tone, durationMs) {
    els.toastText.textContent = msg;
    els.toastBanner.className = "toast-banner" + (tone ? " is-" + tone : "");
    els.toastBanner.hidden = false;
    if (els.srStatus) els.srStatus.textContent = msg;
    if (state.toastTimer) root.clearTimeout(state.toastTimer);
    state.toastTimer = root.setTimeout(function () {
      els.toastBanner.hidden = true;
    }, durationMs || 3400);
  }

  function showFossilDiscoveryCard(spec) {
    if (!spec || !els.fossilCardToast) return;
    els.fossilToastIcon.textContent = spec.icon || "🦴";
    els.fossilToastTitle.textContent = "发掘远古遗珍：" + spec.name + "（" + spec.era + "）";
    els.fossilToastFact.textContent = spec.fact;
    els.fossilCardToast.hidden = false;
    els.toastBanner.hidden = true;
    if (els.srStatus) els.srStatus.textContent = "发掘" + spec.name + "：" + spec.fact;
    if (state.fossilToastTimer) root.clearTimeout(state.fossilToastTimer);
    state.fossilToastTimer = root.setTimeout(function () {
      els.fossilCardToast.hidden = true;
    }, 6400);
  }

  function handleFreedFossils(fossilsList) {
    if (!fossilsList || fossilsList.length === 0) return;
    var newlyAdded = false;
    for (var i = 0; i < fossilsList.length; i++) {
      var spec = fossilsList[i];
      if (!state.collectedFossils[spec.id]) {
        state.collectedFossils[spec.id] = true;
        newlyAdded = true;
      }
    }
    if (world && world.setCollectedFossilIds) {
      world.setCollectedFossilIds(state.collectedFossils);
    }
    saveProgress();
    SFX.fossilFound();
    if (newlyAdded) state.hasUnseenFossil = true;
    state.smashCharge = Math.min(100, state.smashCharge + 40 * fossilsList.length);
    showFossilDiscoveryCard(fossilsList[fossilsList.length - 1]);
    updateHud();
  }

  function updateHud() {
    var isl = currentIsland();
    var scaleTag = isl.scaleLabel ? " [" + isl.scaleLabel + "]" : "";
    els.hudIslandTitle.textContent = isl.id + "/" + BV.ISLANDS.length + scaleTag + " · " + isl.title;
    var cp = world.getCrystalProgress();
    els.hudCrystalText.textContent = cp.found + "/" + cp.total;

    if (els.codexBadge) {
      var fTotal = (BV.FOSSIL_CATALOG || []).length;
      var fFound = getCollectedFossilCount();
      els.codexBadge.textContent = fFound + "/" + fTotal;
      if (els.btnCodex) els.btnCodex.classList.toggle("has-new", state.hasUnseenFossil);
    }

    if (els.btnOverview && world && world.isOverview) {
      var isOv = world.isOverview();
      els.btnOverview.classList.toggle("is-active", isOv);
      els.btnOverview.setAttribute("aria-pressed", String(isOv));
      els.btnOverview.title = isOv ? "切回近景跟随小挖机 (V)" : "切换全景鸟瞰整座海岛 (V)";
    }

    if (els.sandboxBar) {
      els.sandboxBar.hidden = !(state.started && isl.isSandbox);
      if (els.btnLoadBlueprint) {
        els.btnLoadBlueprint.classList.toggle("is-saved", hasSavedBlueprint());
      }
    }

    if (isl.isSandbox) {
      els.hudHopperText.textContent = "∞";
      els.hudHopperPill.classList.remove("is-low");
      if (world.setHopperFill) world.setHopperFill(0.85);
    } else {
      els.hudHopperText.textContent = String(state.hopperEarth);
      els.hudHopperPill.classList.toggle("is-low", (state.mode === "build" || state.mode === "grade") && state.hopperEarth === 0);
      if (world.setHopperFill) world.setHopperFill(state.hopperEarth / Math.max(1, state.maxHopper));
    }

    // Tool buttons
    var isDig = state.mode === "dig" && !state.smashArmed;
    var isBuild = state.mode === "build" && !state.smashArmed;
    var isGrade = state.mode === "grade" && !state.smashArmed;
    els.btnModeDig.classList.toggle("is-active", isDig);
    els.btnModeDig.setAttribute("aria-pressed", String(isDig));
    els.btnModeBuild.classList.toggle("is-active", isBuild);
    els.btnModeBuild.setAttribute("aria-pressed", String(isBuild));
    if (els.btnModeGrade) {
      els.btnModeGrade.classList.toggle("is-active", isGrade);
      els.btnModeGrade.setAttribute("aria-pressed", String(isGrade));
    }
    if (world.setToolMode) world.setToolMode(state.mode, state.smashArmed);

    // Smash charge bar & ready pulse
    var pct = Math.min(100, Math.floor(state.smashCharge));
    var scaleStr = "scaleX(" + (pct / 100).toFixed(3) + ")";
    els.smashFill.style.width = "100%";
    els.smashFill.style.transform = scaleStr;
    els.smashFill.style.webkitTransform = scaleStr;
    var ready = pct >= 100;
    els.btnSmash.classList.toggle("is-ready", ready && !state.smashArmed);
    els.btnSmash.classList.toggle("is-armed", state.smashArmed);
    if (state.smashArmed) {
      els.smashLabel.textContent = "点岩冲刺!";
    } else if (ready) {
      els.smashLabel.textContent = "钻头 READY!";
    } else {
      els.smashLabel.textContent = "大砸 " + pct + "%";
    }
    world.setSmashReadyGlow(state.smashArmed ? 1.0 : ready ? 0.75 : 0);

    // Primary island check action button
    if (isl.mode === "water") {
      els.btnActionIco.textContent = "💧";
      els.btnActionText.textContent = "检查蓄水";
    } else if (isl.mode === "crystals") {
      els.btnActionIco.textContent = "📡";
      els.btnActionText.textContent = "晶石声呐";
    } else {
      els.btnActionIco.textContent = "🚂";
      els.btnActionText.textContent = state.busyCart ? "试车中…" : "发车检验";
    }
    els.btnAction.classList.toggle("is-busy", state.busyCart);
    els.btnMute.textContent = SFX.isEnabled() ? "🔊" : "🔇";
  }

  function pushUndoSnapshot() {
    var snap = world.takeSnapshot();
    snap.hopperEarth = state.hopperEarth;
    snap.smashCharge = state.smashCharge;
    state.undoStack.push(snap);
    if (state.undoStack.length > 16) state.undoStack.shift();
  }

  function doUndo() {
    if (state.busyCart || state.undoStack.length === 0) {
      showToast("没有可以撤销的土方操作啦", "", 1800);
      return;
    }
    var snap = state.undoStack.pop();
    world.restoreSnapshot(snap);
    state.hopperEarth = snap.hopperEarth;
    state.smashCharge = snap.smashCharge;
    state.smashArmed = false;
    SFX.undo();
    updateHud();
    showToast("已撤销上一步地形改造", "", 1600);
  }

  function selectIsland(idx, showHintToast) {
    state.islandIdx = (idx + BV.ISLANDS.length) % BV.ISLANDS.length;
    var isl = currentIsland();
    var sc = isl.areaScale || 1.0;
    var hasHardWall = isl.id === 5 || isl.id === 7 || isl.id === 12 || isl.id === 14 || isl.id === 17 || isl.id === 18;
    state.mode = "dig";
    state.smashArmed = false;
    state.smashCharge = isl.isSandbox ? 100 : (hasHardWall ? 45 : 35);
    state.maxHopper = sc > 1.15 ? Math.min(130, Math.round(45 + sc * 11)) : 45;
    state.hopperEarth = isl.isSandbox ? 99 : (sc > 1.15 ? Math.min(30, Math.round(8 + sc * 2.8)) : 6);
    state.undoStack = [];
    state.busyCart = false;
    state.wonIsland = false;
    state.lastWaterStatus = "blocked";

    els.winModal.hidden = true;
    els.islandsModal.hidden = true;
    if (els.codexModal) els.codexModal.hidden = true;
    if (els.fossilCardToast) els.fossilCardToast.hidden = true;
    world.loadIsland(isl);
    applyAtmosphereUI(isl.theme || "meadow");
    updateHud();

    if (showHintToast && state.started) {
      showToast(isl.hint, "", 4800);
    }
  }

  function triggerIslandVictory(customTitle) {
    if (state.wonIsland) return;
    var isl = currentIsland();
    state.wonIsland = true;
    state.completedIds[isl.id] = true;
    saveProgress();
    SFX.levelWin();

    var cp = world.getCrystalProgress();
    var fTotal = (BV.FOSSIL_CATALOG || []).length;
    els.winConceptTag.textContent = "💡 " + isl.concept;
    els.winTitle.textContent = customTitle || "峡谷大通关！";
    els.winDiscovery.textContent = isl.discovery;
    els.winCrystalBadge.textContent = "💎 黄金晶石 " + cp.found + "/" + cp.total;
    if (els.winFossilBadge) {
      els.winFossilBadge.textContent = "🦴 化石图鉴 " + getCollectedFossilCount() + "/" + fTotal;
    }
    els.winProgressBadge.textContent = "已通关 " + getCompletedCount() + "/" + BV.ISLANDS.length + " 岛";
    els.btnNextIsland.textContent = state.islandIdx < BV.ISLANDS.length - 1 ? "下一座峡谷岛 ▶" : "进入自由沙盘 🌋";
    els.winModal.hidden = false;
    updateHud();
  }

  function handleFreedCrystals(freedList) {
    if (!freedList || freedList.length === 0) return;
    var isl = currentIsland();
    var cp = world.getCrystalProgress();
    SFX.crystalFree(cp.found);
    state.smashCharge = Math.min(100, state.smashCharge + 35 * freedList.length);
    showToast("💎 发现深埋黄金晶石！(" + cp.found + "/" + cp.total + ") 蕉力暴涨！", "gold", 3000);
    if (isl.mode === "crystals" && cp.found >= cp.total) {
      root.setTimeout(function () {
        triggerIslandVictory("全部黄金晶石寻获！");
      }, 700);
    }
  }

  function triggerDrillOrSmashAt(wx, wy, wz) {
    if (state.busyDrill) return;
    var isl = currentIsland();
    state.smashArmed = false;
    state.busyDrill = true;
    state.smashCharge = isl.isSandbox ? 100 : 0;
    world.setBrushPreview(false);
    SFX.drillDash();
    updateHud();

    var launch = world.performDrillDash(wx, wy, wz, function (res) {
      state.busyDrill = false;
      if (res.carvedCount > 0 && !isl.isSandbox) {
        state.hopperEarth = Math.min(state.maxHopper, state.hopperEarth + Math.min(18, Math.ceil(res.carvedCount * 0.45)));
      }
      if (res.freedFossils && res.freedFossils.length > 0) {
        handleFreedFossils(res.freedFossils);
      }
      if (res.freedCrystals && res.freedCrystals.length > 0) {
        handleFreedCrystals(res.freedCrystals);
      } else if (!res.freedFossils || res.freedFossils.length === 0) {
        showToast(res.carvedCount > 0 ? "⚡ 黄金钻头冲刺！硬岩山腹应声贯通！" : "💥 轰隆！黄金重击震彻峡谷！", "gold", 2400);
      }
      if (res.waterFlow) handleWaterStatusChange(res.waterFlow, false);
      updateHud();
    });

    if (launch && launch.mode === "smash") {
      state.busyDrill = false;
    }
  }

  function applyCarveResult(res) {
    var isl = currentIsland();
    if (res.carvedCount > 0) {
      var now = performance.now();
      state.digCombo = now - state.lastDigMs < 1300 ? Math.min(10, state.digCombo + 1) : 0;
      state.lastDigMs = now;
      SFX.digChunk(res.dominantMat, state.digCombo);

      if (!isl.isSandbox) {
        state.hopperEarth = Math.min(state.maxHopper, state.hopperEarth + 1);
      }
      var prevCharge = state.smashCharge;
      var gain = 5 + res.goldCount * 11;
      state.smashCharge = Math.min(100, state.smashCharge + gain);
      if (prevCharge < 100 && state.smashCharge >= 100) {
        SFX.smashReady();
        showToast("⚡ 黄金能量爆满！「💥 蕉力钻头」已就绪！", "gold", 2800);
      }
    } else if (res.hitSandstoneHard) {
      SFX.hardRockBounce();
      showToast("🧱 这是陶红硬砂岩！先挖金色矿脉充能「💥 蕉力钻头」才能轰穿！", "warn", 3200);
    } else if (res.hitBedrockOnly) {
      SFX.hardRockBounce();
      showToast("💎 青石基岩挖不动，切「🚜 推平」紧贴它一键推平出盘山斜坡吧！", "", 2800);
    }

    if (res.treesPopped > 0) {
      SFX.treePop();
    }

    if (res.freedFossils && res.freedFossils.length > 0) {
      handleFreedFossils(res.freedFossils);
    }
    handleFreedCrystals(res.freedCrystals);

    if (res.waterFlow) {
      handleWaterStatusChange(res.waterFlow, false);
    }

    updateHud();
  }

  function handleCarveAt(wx, wy, wz, useSmash) {
    if (useSmash) {
      triggerDrillOrSmashAt(wx, wy, wz);
      return;
    }
    // Choreographed 3-stage slow excavation scoop so kids clearly watch the arm reach, bite, and lift dirt!
    if (world.startScoopCarve) {
      if (world.isScoopBusy && world.isScoopBusy()) return;
      SFX.scoopStart();
      world.startScoopCarve(wx, wy, wz, 1.38, 1, applyCarveResult);
      return;
    }
    applyCarveResult(world.performCarve(wx, wy, wz, 1.38, 1));
  }

  function handleBuildAt(wx, wy, wz) {
    var isl = currentIsland();
    if (!isl.isSandbox && state.hopperEarth <= 0) {
      SFX.hardRockBounce();
      showToast("🪨 料斗空啦！切回「⛏️ 挖凿」去旁边山崖挖点土回来！", "warn", 2600);
      updateHud();
      return;
    }
    var res = world.performBuild(wx, wy, wz, 1.32);
    if (res.addedCount > 0) {
      if (!isl.isSandbox) state.hopperEarth = Math.max(0, state.hopperEarth - 1);
      SFX.buildSplat();
      if (res.waterFlow) handleWaterStatusChange(res.waterFlow, false);
      updateHud();
    }
  }

  // Smart kid-friendly endpoint snapping for Dozer Slope-Grader:
  // Snaps cliff walls up onto the plateau/mesa rim, and snaps sea plane clicks to bank elevation!
  function resolveGradeAnchor(hit, fallbackY) {
    var defY = typeof fallbackY === "number" ? fallbackY : 1.78;
    if (!hit) return null;
    var bnd = world.getPlayBounds ? world.getPlayBounds() : { minX: -12.0, maxX: 12.0, minZ: -8.5, maxZ: 8.5 };
    var limX = Math.max(12.0, bnd.maxX + 0.4);
    var limZ = Math.max(8.5, bnd.maxZ + 0.4);
    var px = clamp(hit.point.x, -limX, limX);
    var pz = clamp(hit.point.z, -limZ, limZ);
    var py = hit.point.y;

    if (!hit.onTerrain || py < 0.15) {
      return { x: px, y: defY, z: pz };
    }

    // If pointer landed on a steep cliff wall (e.g. side of turquoise mesa), snap inward onto top rim!
    if (hit.normal && hit.normal.y < 0.48) {
      var inX = clamp(px - hit.normal.x * 0.92, -(limX - 0.2), limX - 0.2);
      var inZ = clamp(pz - hit.normal.z * 0.92, -(limZ - 0.15), limZ - 0.15);
      var rimTop = world.volume.getTopSurfaceHeightAt(inX, inZ);
      if (rimTop !== null && rimTop >= py - 0.25) {
        return { x: inX, y: rimTop, z: inZ };
      }
    }

    var surfY = world.volume.getFloorHeightAt(px, pz, py + 0.75);
    return { x: px, y: surfY !== null && surfY > 0.15 ? surfY : Math.max(0.25, py), z: pz };
  }

  function updateGradeDragPreview(clientX, clientY) {
    if (!state.grading || !state.gradeStart) return;
    var hit = world.raycastWorld(clientX, clientY, true);
    var b = resolveGradeAnchor(hit, state.gradeStart.y);
    if (!b) return;
    var isl = currentIsland();
    var maxSpan = Math.min(26.0, 14.5 * Math.sqrt(isl.areaScale || 1.0));
    var a = state.gradeStart;
    var dx = b.x - a.x;
    var dz = b.z - a.z;
    var hDist = Math.hypot(dx, dz);
    if (hDist > maxSpan) {
      var sc = maxSpan / hDist;
      b.x = a.x + dx * sc;
      b.z = a.z + dz * sc;
      hDist = maxSpan;
    }
    state.gradeCur = b;
    var estNeed = Math.max(0.8, hDist * 0.85 + Math.max(0, b.y - a.y) * 1.4);
    var afford = isl.isSandbox ? 1.0 : clamp((state.hopperEarth + 1.2) / estNeed, 0.08, 1.0);
    world.setGradePreview(true, a.x, a.y, a.z, b.x, b.y, b.z, afford);
  }

  function commitGradeDrag() {
    var a = state.gradeStart;
    var b = state.gradeCur || a;
    state.grading = false;
    state.gradePointerId = null;
    state.gradeStart = null;
    state.gradeCur = null;
    world.setGradePreview(false);
    if (!a || !b) return;

    var isl = currentIsland();
    var hDist = Math.hypot(b.x - a.x, b.z - a.z);
    if (hDist < 0.35 && Math.abs(b.y - a.y) < 0.25) {
      showToast("🚜 按住从起点拖到终点（比如从草地拖向高台或海湾对岸），就能一键推平出斜坡或陆桥！", "", 3400);
      return;
    }

    pushUndoSnapshot();
    var res = world.performGrade(a.x, a.y, a.z, b.x, b.y, b.z, {
      infiniteBudget: Boolean(isl.isSandbox),
      earthBudget: state.hopperEarth,
    });

    if (res.carvedCount === 0 && res.addedCount === 0) {
      state.undoStack.pop();
      if (!isl.isSandbox && state.hopperEarth <= 0) {
        SFX.hardRockBounce();
        showToast("🪨 料斗没有岩土啦！先切「⛏️ 挖凿」挖点土，再拖出陆桥或斜坡吧！", "warn", 3000);
      } else if (res.hitSandstoneHard) {
        SFX.hardRockBounce();
        showToast("🧱 陶红硬砂岩推不动！先用「💥 蕉力钻头」轰开硬岩吧！", "warn", 3000);
      }
      updateHud();
      return;
    }

    if (!isl.isSandbox) {
      state.hopperEarth = clamp(state.hopperEarth + res.netEarthDelta, 0, state.maxHopper);
    }
    if (res.carvedCount > 0) {
      var prevCh = state.smashCharge;
      state.smashCharge = Math.min(100, state.smashCharge + 4 + res.goldCount * 11);
      if (prevCh < 100 && state.smashCharge >= 100) SFX.smashReady();
    }
    if (res.treesPopped > 0) SFX.treePop();
    SFX.gradeSweep(res.completedRatio);

    if (res.freedFossils && res.freedFossils.length > 0) {
      handleFreedFossils(res.freedFossils);
    }
    if (res.freedCrystals && res.freedCrystals.length > 0) {
      handleFreedCrystals(res.freedCrystals);
    } else if (!res.freedFossils || res.freedFossils.length === 0) {
      if (res.completedRatio < 0.94 && !isl.isSandbox) {
        showToast("🚜 已推平前 " + Math.round(res.completedRatio * 100) + "% 路段！再去挖点岩土就能接着铺到底啦！", "warn", 3200);
      } else if (Math.abs(b.y - a.y) > 0.75) {
        showToast("🚜 漂亮！平缓的 3D 盘山斜坡修好啦！", "gold", 2200);
      } else {
        showToast("🚜 夯土卵石大道推平啦！", "gold", 2000);
      }
    }

    if (res.waterFlow) handleWaterStatusChange(res.waterFlow, false);
    updateHud();
  }

  function handleWaterStatusChange(flow, explicitCheck) {
    if (!flow) return;
    if (flow.status === "filled") {
      if (state.lastWaterStatus !== "filled") {
        SFX.waterRush();
        root.setTimeout(function () { SFX.duckQuack(); }, 420);
        showToast("🌊 绿洲蓄满啦！木水车全速旋转，小黄鸭开心游起来了！", "gold", 3400);
        root.setTimeout(function () {
          triggerIslandVictory("热带绿洲蓄水成功！");
        }, 1250);
      }
    } else if (flow.status === "leaking") {
      if (state.lastWaterStatus !== "leaking" || explicitCheck) {
        SFX.waterRush();
        showToast("💦 山泉流进来驱动水车啦，但正从右边峡口漏走！切「🧱 堆筑」或「🚜 推平」筑坝堵住缺口！", "warn", 3800);
      }
    } else if (explicitCheck) {
      showToast("🏔️ 左边山脊还挡着瀑布，先挖开引水渠引入山泉，并堵住右边漏水口！", "", 3600);
    }
    state.lastWaterStatus = flow.status;
  }

  function executeSculptStep(clientX, clientY, dt) {
    if (state.mode === "grade" && !state.smashArmed) {
      var gHit = world.raycastWorld(clientX, clientY, true);
      if (!gHit || state.grading) {
        world.setBrushPreview(false);
      } else {
        world.setBrushPreview(true, gHit.point.x, gHit.point.y, gHit.point.z, 1.25, "grade", gHit.normal.x, gHit.normal.y, gHit.normal.z);
      }
      return;
    }

    var allowPlane = state.mode === "build" && !state.smashArmed;
    var hit = world.raycastWorld(clientX, clientY, allowPlane);
    if (!hit) {
      world.setBrushPreview(false);
      return;
    }

    var p = hit.point;
    var n = hit.normal;
    var targetX = p.x;
    var targetY = p.y;
    var targetZ = p.z;
    if (state.mode === "build" && !state.smashArmed && hit.onTerrain) {
      // Offset build center slightly outward along hit normal so stacking 3D ramps & bridges feels natural!
      targetX += n.x * 0.55;
      targetY += n.y * 0.55;
      targetZ += n.z * 0.55;
    } else if (state.mode === "dig" || state.smashArmed) {
      // Push carve center slightly into the rock face so tunneling straight into cliffs feels effortless!
      targetX -= n.x * 0.42;
      targetY -= n.y * 0.35;
      targetZ -= n.z * 0.42;
    }

    var previewMode = state.smashArmed ? "smash" : state.mode;
    var previewRad = state.smashArmed ? 2.42 : (state.mode === "build" ? 1.32 : 1.38);
    world.setBrushPreview(true, p.x, p.y, p.z, previewRad, previewMode, n.x, n.y, n.z);

    if (!state.sculpting || state.busyCart || state.busyDrill || !state.started) return;

    if (state.smashArmed) {
      handleCarveAt(targetX, targetY, targetZ, true);
      state.sculpting = false;
      state.sculptCooldown = 0.25;
      return;
    }

    // Auto-drive excavator closer at a gentle pace so kids see it pull up and reach its bucket in!
    var dist = Math.hypot(targetX - world.digger.x, targetZ - world.digger.z);
    if (dist > 5.8) {
      var arrivedOrBlocked = world.nudgeDiggerToward(targetX, targetZ, 4.2, dt);
      if (!arrivedOrBlocked) {
        SFX.engineStep();
        return;
      }
    }

    if (state.sculptCooldown > 0) return;

    if (state.mode === "dig") {
      // Deliberate kid-friendly scoop cadence (0.54s) so every arm reach -> bite -> dirt lift is crystal clear!
      if (world.isScoopBusy && world.isScoopBusy()) return;
      handleCarveAt(targetX, targetY, targetZ, false);
      state.sculptCooldown = 0.54;
    } else {
      handleBuildAt(targetX, targetY, targetZ);
      state.sculptCooldown = 0.34;
    }
  }

  // ==================== BUILD 3D WORLD ====================
  var world = root.createBananzaWorld(els.canvas, {
    onTick: function (dt, clockTime) {
      if (state.sculptCooldown > 0) state.sculptCooldown = Math.max(0, state.sculptCooldown - dt);

      if (!state.started) {
        // Gentle storybook diorama breathing sway so lighthouse & island stay perfectly framed
        world.orbitBy(Math.cos((clockTime || 0) * 0.42) * 0.045 * dt, 0);
        return;
      }

      // Keyboard & Virtual Thumbstick Free-Roam Driving
      var kx = 0;
      var kz = 0;
      if (state.keys.KeyA || state.keys.ArrowLeft) kx -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) kx += 1;
      if (state.keys.KeyW || state.keys.ArrowUp) kz += 1;
      if (state.keys.KeyS || state.keys.ArrowDown) kz -= 1;
      if (state.keys.KeyQ) world.orbitBy(-dt * 1.8, 0);
      if (state.keys.KeyE) world.orbitBy(dt * 1.8, 0);

      var moveX = clamp(kx + state.stickX, -1, 1);
      var moveZ = clamp(kz + state.stickY, -1, 1);
      if ((Math.abs(moveX) > 0.08 || Math.abs(moveZ) > 0.08) && !state.busyCart && !state.busyDrill) {
        if (world.driveDigger(moveX, moveZ, dt)) {
          SFX.engineStep();
        }
      }

      if (state.sculpting) {
        executeSculptStep(state.sculptClientX, state.sculptClientY, dt);
      }
    },
    onCrystalProximity: function (prox) {
      if (state.started && !state.busyCart && !state.wonIsland && prox > 0.22) {
        SFX.sonarPing(prox);
      }
    },
    onWaterwheelStart: function () {
      if (state.started) {
        SFX.waterwheelTurn();
      }
    },
    onBoulderThud: function (intensity) {
      if (state.started) {
        SFX.boulderThud(intensity);
      }
    },
    onSwitchTriggered: function (swSpec) {
      if (!state.started) return;
      SFX.switchTrigger();
      state.smashCharge = 100;
      if (!currentIsland().isSandbox) {
        var bonusEarth = Math.round(8 + (currentIsland().areaScale || 1.0) * 3.5);
        state.hopperEarth = Math.min(state.maxHopper, state.hopperEarth + bonusEarth);
      }
      showToast("⚙️ " + ((swSpec && swSpec.rewardLabel) || "滚石机关触发！奖励大量土方与黄金能量！"), "gold", 3600);
      updateHud();
    },
  });

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  // ==================== POINTER & TWO-FINGER ORBIT INPUT ====================
  els.canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  els.canvas.addEventListener("wheel", function (e) {
    if (!state.started || !world.zoomBy) return;
    e.preventDefault();
    world.zoomBy(e.deltaY > 0 ? 0.08 : -0.08);
  }, { passive: false });

  els.canvas.addEventListener("pointerdown", function (e) {
    SFX.unlock();
    if (!state.started || state.busyCart || state.busyDrill) return;
    if (e.pointerType === "touch") {
      state.activeTouches[e.pointerId] = { x: e.clientX, y: e.clientY };
      var touchKeys = Object.keys(state.activeTouches);
      if (touchKeys.length >= 2) {
        // Two-finger smooth 360 camera orbit & pinch zoom on iPad/phone!
        state.sculpting = false;
        if (state.grading) {
          state.grading = false;
          world.setGradePreview(false);
        }
        state.twoFingerActive = true;
        var t0 = state.activeTouches[touchKeys[0]];
        var t1 = state.activeTouches[touchKeys[1]];
        state.twoFingerLastX = (t0.x + t1.x) * 0.5;
        state.twoFingerLastY = (t0.y + t1.y) * 0.5;
        state.twoFingerLastDist = Math.hypot(t1.x - t0.x, t1.y - t0.y);
        return;
      }
    }

    // Right mouse button or Shift+Drag orbits camera freely
    if (e.button === 2 || e.shiftKey) {
      state.orbiting = true;
      state.orbitPointerId = e.pointerId;
      state.orbitLastX = e.clientX;
      state.orbitLastY = e.clientY;
      try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      return;
    }

    // Dozer Slope-Grader Drag-from-A-to-B Mode!
    if (state.mode === "grade" && !state.smashArmed) {
      var gHit = world.raycastWorld(e.clientX, e.clientY, true);
      var anchor = resolveGradeAnchor(gHit, 1.78);
      if (!anchor) return;
      state.grading = true;
      state.gradePointerId = e.pointerId;
      state.gradeStart = anchor;
      state.gradeCur = { x: anchor.x, y: anchor.y, z: anchor.z };
      world.setBrushPreview(false);
      world.setGradePreview(true, anchor.x, anchor.y, anchor.z, anchor.x, anchor.y, anchor.z, 1.0);
      try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      return;
    }

    pushUndoSnapshot();
    state.sculpting = true;
    state.sculptPointerId = e.pointerId;
    state.sculptClientX = e.clientX;
    state.sculptClientY = e.clientY;
    state.sculptCooldown = 0;
    try { els.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    executeSculptStep(e.clientX, e.clientY, 0.016);
  });

  els.canvas.addEventListener("pointermove", function (e) {
    if (!state.started) return;
    if (e.pointerType === "touch" && state.activeTouches[e.pointerId]) {
      state.activeTouches[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (state.twoFingerActive) {
        var touchKeys = Object.keys(state.activeTouches);
        if (touchKeys.length >= 2) {
          var t0 = state.activeTouches[touchKeys[0]];
          var t1 = state.activeTouches[touchKeys[1]];
          var mx = (t0.x + t1.x) * 0.5;
          var my = (t0.y + t1.y) * 0.5;
          var curDist = Math.hypot(t1.x - t0.x, t1.y - t0.y);
          world.orbitBy(-(mx - state.twoFingerLastX) * 0.009, -(my - state.twoFingerLastY) * 0.005);
          if (world.zoomBy && state.twoFingerLastDist > 12) {
            var dPinch = curDist - state.twoFingerLastDist;
            if (Math.abs(dPinch) > 0.6) world.zoomBy(-dPinch * 0.0036);
          }
          state.twoFingerLastX = mx;
          state.twoFingerLastY = my;
          state.twoFingerLastDist = curDist;
        }
        return;
      }
    }

    if (state.orbiting && e.pointerId === state.orbitPointerId) {
      var dx = e.clientX - state.orbitLastX;
      var dy = e.clientY - state.orbitLastY;
      state.orbitLastX = e.clientX;
      state.orbitLastY = e.clientY;
      world.orbitBy(-dx * 0.0085, -dy * 0.005);
      return;
    }

    if (state.grading && e.pointerId === state.gradePointerId) {
      updateGradeDragPreview(e.clientX, e.clientY);
      return;
    }

    state.sculptClientX = e.clientX;
    state.sculptClientY = e.clientY;

    if (!state.sculpting && e.pointerType === "mouse") {
      executeSculptStep(e.clientX, e.clientY, 0.016);
    }
  });

  function endCanvasPointer(e) {
    if (e.pointerType === "touch") {
      delete state.activeTouches[e.pointerId];
      if (Object.keys(state.activeTouches).length < 2) state.twoFingerActive = false;
    }
    if (state.orbiting && e.pointerId === state.orbitPointerId) {
      state.orbiting = false;
      state.orbitPointerId = null;
    }
    if (state.grading && e.pointerId === state.gradePointerId) {
      if (e.type === "pointercancel") {
        state.grading = false;
        state.gradePointerId = null;
        world.setGradePreview(false);
      } else {
        updateGradeDragPreview(e.clientX, e.clientY);
        commitGradeDrag();
      }
    }
    if (state.sculpting && e.pointerId === state.sculptPointerId) {
      state.sculpting = false;
      state.sculptPointerId = null;
    }
  }

  els.canvas.addEventListener("pointerup", endCanvasPointer);
  els.canvas.addEventListener("pointercancel", endCanvasPointer);
  els.canvas.addEventListener("pointerleave", function () {
    if (!state.sculpting && !state.grading) world.setBrushPreview(false);
  });

  // ==================== VIRTUAL THUMBSTICK FOR FREE-ROAM DRIVING ====================
  function updateStickFromEvent(e) {
    var rect = els.driveStick.getBoundingClientRect();
    var cx = rect.left + rect.width * 0.5;
    var cy = rect.top + rect.height * 0.5;
    var maxR = rect.width * 0.36;
    var dx = e.clientX - cx;
    var dy = e.clientY - cy;
    var dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    state.stickX = dx / maxR;
    state.stickY = -dy / maxR; // Up on stick = forward (+Z relative to camera)
    els.stickKnob.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
  }

  els.driveStick.addEventListener("pointerdown", function (e) {
    e.stopPropagation();
    SFX.unlock();
    state.stickPointerId = e.pointerId;
    try { els.driveStick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    updateStickFromEvent(e);
  });

  els.driveStick.addEventListener("pointermove", function (e) {
    if (e.pointerId !== state.stickPointerId) return;
    e.stopPropagation();
    updateStickFromEvent(e);
  });

  function resetStick(e) {
    if (e.pointerId !== state.stickPointerId) return;
    state.stickPointerId = null;
    state.stickX = 0;
    state.stickY = 0;
    els.stickKnob.style.transform = "translate3d(0,0,0)";
  }
  els.driveStick.addEventListener("pointerup", resetStick);
  els.driveStick.addEventListener("pointercancel", resetStick);

  // ==================== BUTTON & KEYBOARD WIRING ====================
  function enterGame(islandIndex) {
    SFX.unlock();
    state.started = true;
    if (world.setSonarEnabled) world.setSonarEnabled(true);
    els.startScreen.hidden = true;
    els.hud.hidden = false;
    els.dock.hidden = false;
    els.driveStick.hidden = false;
    selectIsland(islandIndex, true);
  }

  els.btnPlay.addEventListener("click", function () { enterGame(0); });
  els.btnStartSandbox.addEventListener("click", function () { enterGame(findSandboxIndex()); });

  els.btnModeDig.addEventListener("click", function () {
    SFX.unlock();
    SFX.toolSwap();
    state.mode = "dig";
    state.smashArmed = false;
    state.grading = false;
    world.setGradePreview(false);
    updateHud();
  });

  els.btnModeBuild.addEventListener("click", function () {
    SFX.unlock();
    SFX.toolSwap();
    state.mode = "build";
    state.smashArmed = false;
    state.grading = false;
    world.setGradePreview(false);
    updateHud();
    if (!currentIsland().isSandbox && state.hopperEarth === 0) {
      showToast("🪨 料斗目前是空的，先用「⛏️ 挖凿」挖点土再来堆筑吧！", "warn", 2600);
    }
  });

  if (els.btnModeGrade) {
    els.btnModeGrade.addEventListener("click", function () {
      SFX.unlock();
      SFX.toolSwap();
      state.mode = "grade";
      state.smashArmed = false;
      updateHud();
      showToast("🚜 推土找平铲：按住从起点拖向终点，自动削峰填谷修出平滑斜坡或陆桥！", "", 3400);
    });
  }

  function triggerSmashButton() {
    SFX.unlock();
    if (state.busyCart || state.busyDrill) return;
    if (state.smashCharge < 100 && !currentIsland().isSandbox) {
      SFX.hardRockBounce();
      showToast("⚡ 挖金色矿脉可极速充能「💥 蕉力钻头」！目前 " + Math.floor(state.smashCharge) + "%", "", 2400);
      return;
    }
    if (state.smashArmed) {
      // Second tap immediately launches Golden Drill-Dash right ahead of the excavator!
      pushUndoSnapshot();
      var fx = world.digger.x + Math.sin(world.digger.yaw) * 4.6;
      var fz = world.digger.z + Math.cos(world.digger.yaw) * 4.6;
      triggerDrillOrSmashAt(fx, world.digger.y + 0.9, fz);
      return;
    }
    SFX.smashReady();
    state.smashArmed = true;
    state.grading = false;
    world.setGradePreview(false);
    updateHud();
    showToast("⚡ 黄金钻头已展开！点击任意岩壁发动钻头冲刺轰穿它（再点一次直接向前冲刺）！", "gold", 3400);
  }

  els.btnSmash.addEventListener("click", triggerSmashButton);

  els.btnAction.addEventListener("click", function () {
    SFX.unlock();
    if (state.busyCart) return;
    var isl = currentIsland();

    if (isl.mode === "water") {
      var flow = world.evaluateWater();
      handleWaterStatusChange(flow, true);
      return;
    }

    if (isl.mode === "crystals") {
      var cp = world.getCrystalProgress();
      if (world.triggerSonarPulse) world.triggerSonarPulse();
      SFX.sonarPing(1.0, true);
      showToast("📡 声呐扫描中！柔和光环标出了未发掘的黄金晶石与化石，还剩 " + (cp.total - cp.found) + " 颗晶石！", "gold", 3400);
      return;
    }

    // Cart Test Run!
    state.busyCart = true;
    SFX.trainWhistle();
    updateHud();
    world.startCartRun(function (route) {
      state.busyCart = false;
      updateHud();
      if (route.ok) {
        if (isl.isSandbox) {
          SFX.levelWin();
          showToast("🎉 矿车完美穿过你亲手改造的大峡谷！继续自由创造吧！", "gold", 3600);
        } else {
          triggerIslandVictory("矿车顺利贯通峡谷！");
        }
      } else {
        SFX.trainStopHonk();
        showToast("🚂 " + (route.issue ? route.issue.msg : "前面还没修通哦！"), "warn", 4200);
      }
    });
  });

  function cycleAtmosphere() {
    SFX.unlock();
    var idx = ATMOS_ORDER.indexOf(state.atmosId);
    var nextId = ATMOS_ORDER[(idx + 1) % ATMOS_ORDER.length];
    if (world.setAtmosphere) world.setAtmosphere(nextId, false);
    applyAtmosphereUI(nextId);
    if (SFX.atmosphereShift) SFX.atmosphereShift();
    var meta = ATMOS_META[nextId];
    if (meta) showToast(meta.toast, nextId === "sunset" || nextId === "night" ? "gold" : "", 2800);
  }

  function toggleOverviewView() {
    SFX.unlock();
    if (!world || !world.toggleOverview) return;
    var ov = world.toggleOverview();
    SFX.toolSwap();
    updateHud();
    showToast(
      ov
        ? "🔭 全景鸟瞰开启！俯瞰整座海岛规划路线，滚轮/双指可自由缩放（再点 🔭 或按 V 切回近景）"
        : "🚜 已切回近景跟随视角，看清小挖机每一铲精雕细琢！",
      ov ? "gold" : "",
      2800
    );
  }

  if (els.btnAtmos) {
    els.btnAtmos.addEventListener("click", cycleAtmosphere);
  }
  if (els.btnOverview) {
    els.btnOverview.addEventListener("click", toggleOverviewView);
  }

  var crystalPillEl = document.getElementById("hudCrystalPill");
  if (crystalPillEl) {
    crystalPillEl.title = "深埋黄金晶石（点击发出一道寻宝声呐扫描）";
    crystalPillEl.addEventListener("click", function () {
      SFX.unlock();
      if (!state.started) return;
      if (world.triggerSonarPulse) world.triggerSonarPulse(4.5);
      SFX.sonarPing(1.0, true);
      var cp = world.getCrystalProgress();
      showToast(
        cp.found >= cp.total
          ? "📡 声呐扫描：本岛黄金晶石已全部收齐，柔和青环正标出未发掘的远古化石！"
          : "📡 声呐扫描：柔和金环与青环正标出深埋宝藏，还剩 " + (cp.total - cp.found) + " 颗黄金晶石！",
        "gold",
        3000
      );
    });
  }

  if (els.btnSaveBlueprint) {
    els.btnSaveBlueprint.addEventListener("click", function () {
      SFX.unlock();
      if (!world.volume || !world.volume.serializeStateRLE) return;
      try {
        var rle = world.volume.serializeStateRLE();
        var payload = JSON.stringify({ rle: rle, atmos: state.atmosId, savedAt: Date.now() });
        if (root.localStorage) {
          root.localStorage.setItem(STORAGE_BLUEPRINT_KEY, payload);
        }
        if (SFX.blueprintSave) SFX.blueprintSave();
        updateHud();
        showToast("💾 你的 3D 海岛蓝图已保存！下次点「📂 读取存档」就能一键还原！", "gold", 3400);
      } catch (err) {
        SFX.hardRockBounce();
        showToast("⚠️ 浏览器隐私模式暂不支持本地保存蓝图哦", "warn", 2800);
      }
    });
  }

  if (els.btnLoadBlueprint) {
    els.btnLoadBlueprint.addEventListener("click", function () {
      SFX.unlock();
      if (state.busyCart || state.busyDrill) return;
      try {
        var raw = root.localStorage && root.localStorage.getItem(STORAGE_BLUEPRINT_KEY);
        if (!raw) {
          SFX.hardRockBounce();
          showToast("📂 还没有保存过海岛蓝图呢！先改造地形再点「💾 保存海岛」吧！", "", 3000);
          return;
        }
        var data = JSON.parse(raw);
        if (!data || !data.rle) {
          SFX.hardRockBounce();
          showToast("📂 存档读取失败，试试重新保存一份蓝图吧", "warn", 2600);
          return;
        }
        pushUndoSnapshot();
        if (world.applyBlueprintRLE && world.applyBlueprintRLE(data.rle)) {
          if (data.atmos && ATMOS_META[data.atmos]) {
            if (world.setAtmosphere) world.setAtmosphere(data.atmos, false);
            applyAtmosphereUI(data.atmos);
          }
          if (SFX.blueprintSave) SFX.blueprintSave();
          updateHud();
          showToast("📂 已读取你保存的 3D 沙盘海岛！继续自由创造吧！", "gold", 3200);
        }
      } catch (err) {
        SFX.hardRockBounce();
        showToast("⚠️ 无法读取本地蓝图存档", "warn", 2600);
      }
    });
  }

  if (els.btnRandSandbox) {
    els.btnRandSandbox.addEventListener("click", function () {
      SFX.unlock();
      if (state.busyCart || state.busyDrill) return;
      pushUndoSnapshot();
      if (world.randomizeSandbox) world.randomizeSandbox();
      if (SFX.atmosphereShift) SFX.atmosphereShift();
      updateHud();
      showToast("🎲 随机生成了全新的 3D 群岛峡谷！挖洞、造桥或点「💾 保存海岛」吧！", "gold", 3400);
    });
  }

  els.btnCamLeft.addEventListener("click", function () {
    SFX.unlock();
    world.orbitBy(-Math.PI * 0.25, 0);
  });
  els.btnCamRight.addEventListener("click", function () {
    SFX.unlock();
    world.orbitBy(Math.PI * 0.25, 0);
  });
  els.btnUndo.addEventListener("click", function () {
    SFX.unlock();
    doUndo();
  });
  els.btnReset.addEventListener("click", function () {
    SFX.unlock();
    SFX.undo();
    selectIsland(state.islandIdx, true);
  });
  els.btnMute.addEventListener("click", function () {
    SFX.setEnabled(!SFX.isEnabled());
    if (SFX.isEnabled()) SFX.unlock();
    updateHud();
  });

  // Islands Map Modal (Grouped: 1-8 Classic 1x Archipelago + 9-18 Mega Expedition Continents 2x-8x)
  function renderIslandsGrid() {
    els.islandsGrid.innerHTML = "";
    for (var i = 0; i < BV.ISLANDS.length; i++) {
      if (i === 0) {
        var hdr1 = document.createElement("div");
        hdr1.className = "island-section-title";
        hdr1.innerHTML = "<span>🏝️ 第一篇 · 经典群岛 (1–8)</span><span class=\"island-section-sub\">1× 标准尺度</span>";
        els.islandsGrid.appendChild(hdr1);
      } else if (BV.ISLANDS[i].id === 9) {
        var hdr2 = document.createElement("div");
        hdr2.className = "island-section-title is-mega";
        hdr2.innerHTML = "<span>🗺️ 第二篇 · 远征巨岛 (9–18)</span><span class=\"island-section-sub\">2×–8× 宏大尺度</span>";
        els.islandsGrid.appendChild(hdr2);
      }
      (function (idx) {
        var isl = BV.ISLANDS[idx];
        var done = Boolean(state.completedIds[isl.id]);
        var themeCls = isl.theme === "snow" ? " is-snow" : isl.theme === "sunset" ? " is-sunset" : isl.theme === "night" ? " is-night" : "";
        var themeBadge = isl.theme === "snow" ? "❄️ 雪峰" : isl.theme === "sunset" ? "🌋 日落" : isl.theme === "night" ? "🌙 星夜" : (isl.isSandbox ? "🎲 沙盘" : "☀️ 晴空");
        var scalePill = isl.scaleLabel ? '<span class="island-scale-badge">' + isl.scaleLabel + '</span>' : "";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "island-item" + themeCls + (idx === state.islandIdx ? " is-current" : "") + (done ? " is-done" : "");
        btn.innerHTML =
          '<span class="island-item-top"><span>第 ' + isl.id + ' 岛 · ' + themeBadge + scalePill + '</span><span>' + (done ? "✅ 已通关" : (isl.isSandbox ? "🌋 无限" : "⛏️ 挑战")) + '</span></span>' +
          '<span class="island-item-title">' + isl.title + '</span>' +
          '<span class="island-item-concept">' + isl.concept + '</span>';
        btn.addEventListener("click", function () {
          SFX.unlock();
          SFX.toolSwap();
          selectIsland(idx, true);
        });
        els.islandsGrid.appendChild(btn);
      })(i);
    }
  }

  els.btnIslands.addEventListener("click", function () {
    SFX.unlock();
    renderIslandsGrid();
    els.islandsModal.hidden = false;
  });
  els.btnCloseIslands.addEventListener("click", function () {
    els.islandsModal.hidden = true;
  });
  els.islandsModal.addEventListener("click", function (e) {
    if (e.target === els.islandsModal) els.islandsModal.hidden = true;
  });

  // Prehistoric Fossil & Mineral Field Guide Modal
  function hexCss(num) {
    var s = (num || 0xe6a84c).toString(16);
    while (s.length < 6) s = "0" + s;
    return "#" + s;
  }

  function renderCodexGrid() {
    if (!els.codexGrid) return;
    var list = BV.FOSSIL_CATALOG || [];
    var found = getCollectedFossilCount();
    if (els.codexSub) {
      els.codexSub.textContent = found >= list.length
        ? "🎉 太棒啦！全部 " + list.length + " 件远古自然遗珍已收入地质博物馆！"
        : "已发掘 " + found + "/" + list.length + " 件 · 跟着青金色声呐光环挖掘不同岩层寻宝吧！";
    }
    els.codexGrid.innerHTML = "";
    for (var i = 0; i < list.length; i++) {
      (function (spec) {
        var unlocked = Boolean(state.collectedFossils[spec.id]);
        var card = document.createElement("article");
        card.className = "fossil-card " + (unlocked ? "is-unlocked" : "is-locked");
        var medalBg = unlocked ? "background:linear-gradient(180deg,#ffffff 0%," + hexCss(spec.accent) + " 100%);" : "";
        var html =
          '<div class="fossil-card-head">' +
            '<span class="fossil-medal" style="' + medalBg + '" aria-hidden="true">' + (unlocked ? spec.icon : "🪨") + '</span>' +
            '<div class="fossil-meta">' +
              '<div class="fossil-name">' + (unlocked ? spec.name : "未发掘远古化石") + '</div>' +
              '<div class="fossil-tags">' +
                '<span class="fossil-tag">' + spec.stratum + '</span>' +
                '<span class="fossil-tag is-era">' + (unlocked ? spec.era : "第 " + spec.islandId + " 岛") + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<p class="fossil-fact">' + (unlocked ? spec.fact : "🔍 线索：" + spec.hint) + '</p>';
        card.innerHTML = html;

        if (!unlocked) {
          var goBtn = document.createElement("button");
          goBtn.type = "button";
          goBtn.className = "fossil-go-btn";
          goBtn.textContent = "前往第 " + spec.islandId + " 岛寻宝 ▶";
          goBtn.addEventListener("click", function () {
            SFX.unlock();
            SFX.toolSwap();
            selectIsland(spec.islandId - 1, true);
          });
          card.appendChild(goBtn);
        }
        els.codexGrid.appendChild(card);
      })(list[i]);
    }
  }

  function openCodexModal() {
    SFX.unlock();
    SFX.toolSwap();
    state.hasUnseenFossil = false;
    if (els.fossilCardToast) els.fossilCardToast.hidden = true;
    renderCodexGrid();
    if (els.codexModal) els.codexModal.hidden = false;
    updateHud();
  }

  if (els.btnCodex) {
    els.btnCodex.addEventListener("click", openCodexModal);
  }
  if (els.fossilCardToast) {
    els.fossilCardToast.addEventListener("click", openCodexModal);
  }
  if (els.btnCloseCodex) {
    els.btnCloseCodex.addEventListener("click", function () {
      els.codexModal.hidden = true;
    });
  }
  if (els.codexModal) {
    els.codexModal.addEventListener("click", function (e) {
      if (e.target === els.codexModal) els.codexModal.hidden = true;
    });
  }

  els.btnNextIsland.addEventListener("click", function () {
    SFX.unlock();
    SFX.toolSwap();
    var next = state.islandIdx < BV.ISLANDS.length - 1 ? state.islandIdx + 1 : findSandboxIndex();
    selectIsland(next, true);
  });
  els.btnReplayWin.addEventListener("click", function () {
    SFX.unlock();
    els.winModal.hidden = true;
  });

  // Keyboard shortcuts
  root.addEventListener("keydown", function (e) {
    state.keys[e.code] = true;
    if (!state.started) return;
    if (e.code === "Space") {
      e.preventDefault();
      triggerSmashButton();
    } else if (e.code === "Digit1") {
      state.mode = "dig";
      state.smashArmed = false;
      updateHud();
    } else if (e.code === "Digit2") {
      state.mode = "build";
      state.smashArmed = false;
      state.grading = false;
      world.setGradePreview(false);
      updateHud();
    } else if (e.code === "Digit3") {
      state.mode = "grade";
      state.smashArmed = false;
      updateHud();
    } else if (e.code === "KeyF") {
      openCodexModal();
    } else if (e.code === "KeyT") {
      cycleAtmosphere();
    } else if (e.code === "KeyV") {
      toggleOverviewView();
    } else if ((e.ctrlKey || e.metaKey) && e.code === "KeyZ") {
      e.preventDefault();
      doUndo();
    }
  });

  root.addEventListener("keyup", function (e) {
    state.keys[e.code] = false;
  });

  root.addEventListener("resize", function () {
    world.resize();
  });

  // ==================== BOOT WITH CLAYLOAD ====================
  loadProgress();
  selectIsland(0, false);

  var bootLoader = root.ClayLoad && typeof root.ClayLoad.all === "function" ? root.ClayLoad : null;
  var bootPromise = world.initAssets(bootLoader);

  bootPromise
    .then(function () {
      world.syncDirtyChunks();
      world.resize();
      if (root.ClayLoad && typeof root.ClayLoad.ready === "function") {
        root.ClayLoad.ready();
      }
    })
    .catch(function (err) {
      if (root.ClayLoad && typeof root.ClayLoad.fail === "function") {
        root.ClayLoad.fail("3D 引擎初始化失败，请刷新重试");
      }
      if (root.console && root.console.error) root.console.error(err);
    });
})(typeof self !== "undefined" ? self : this);
