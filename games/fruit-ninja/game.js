(function () {
  "use strict";

  var THREE = window.THREE;
  var Slicer = window.ClayFruitSlicer3D;
  var Catalog = window.ClayFruitCatalog;
  var Sound = window.ClayFruitSound;
  var FRUITS = Slicer.FRUITS;
  var NORMAL_KEYS = Slicer.NORMAL_FRUIT_KEYS;

  var STORAGE_KEY = "clayplay.clayFruitNinja.v1";
  var STAGE_W = 1280;
  var STAGE_H = 800;

  var MODE_META = {
    arcade: { id: "arcade", name: "街机狂欢", sub: "60秒 · 特殊果连斩", duration: 60, fruit: "orange", ringColor: "#ff9419" },
    zen: { id: "zen", name: "禅意纯切", sub: "90秒 · 纯切无炸弹", duration: 90, fruit: "watermelon", ringColor: "#4cd964" },
    classic: { id: "classic", name: "经典挑战", sub: "三颗心 · 冲击纪录", duration: 0, fruit: "apple", ringColor: "#ff5247" },
  };

  // DOM Elements
  var appEl = document.getElementById("app");
  var stageBox = document.getElementById("stageBox");
  var glCanvas = document.getElementById("glCanvas");
  var fxCanvas = document.getElementById("fxCanvas");
  var fxCtx = fxCanvas.getContext("2d");
  fxCanvas.width = STAGE_W;
  fxCanvas.height = STAGE_H;

  var freezeOverlayEl = document.getElementById("freezeOverlay");
  var frenzyOverlayEl = document.getElementById("frenzyOverlay");

  var playHudEl = document.getElementById("playHud");
  var scoreValEl = document.getElementById("scoreVal");
  var bestValEl = document.getElementById("bestVal");
  var effectBannerEl = document.getElementById("effectBanner");
  var timerPillEl = document.getElementById("timerPill");
  var heartsRowEl = document.getElementById("heartsRow");
  var heartImgs = heartsRowEl.querySelectorAll(".heart-ico");
  var pauseBtn = document.getElementById("pauseBtn");

  var homeHeaderEl = document.getElementById("homeHeader");
  var homeBookBtn = document.getElementById("homeBookBtn");
  var homeBookCountEl = document.getElementById("homeBookCount");
  var homeSoundBtn = document.getElementById("homeSoundBtn");

  var overCardEl = document.getElementById("overCard");
  var overModeBadgeEl = document.getElementById("overModeBadge");
  var overHeadlineEl = document.getElementById("overHeadline");
  var finalScoreValEl = document.getElementById("finalScoreVal");
  var bestStatLabelEl = document.getElementById("bestStatLabel");
  var finalBestValEl = document.getElementById("finalBestVal");
  var finalComboValEl = document.getElementById("finalComboVal");
  var overUnlockBannerEl = document.getElementById("overUnlockBanner");
  var overBookBtn = document.getElementById("overBookBtn");
  var overBookBtnTextEl = document.getElementById("overBookBtnText");

  var bookOverlayEl = document.getElementById("bookOverlay");
  var bookBackBtn = document.getElementById("bookBackBtn");
  var bookProgressTextEl = document.getElementById("bookProgressText");
  var bookSoundBtn = document.getElementById("bookSoundBtn");
  var bookSliceToggleBtn = document.getElementById("bookSliceToggleBtn");
  var bookStampBadgeEl = document.getElementById("bookStampBadge");
  var bookSpeakEnBtn = document.getElementById("bookSpeakEnBtn");
  var bookEnWordEl = document.getElementById("bookEnWord");
  var bookTianzigeRowEl = document.getElementById("bookTianzigeRow");
  var bookOuterTagEl = document.getElementById("bookOuterTag");
  var bookOuterTextEl = document.getElementById("bookOuterText");
  var bookInnerTagEl = document.getElementById("bookInnerTag");
  var bookInnerTextEl = document.getElementById("bookInnerText");
  var bookRhymeTextEl = document.getElementById("bookRhymeText");
  var bookSpeakZhBtn = document.getElementById("bookSpeakZhBtn");
  var bookSpeakRhymeBtn = document.getElementById("bookSpeakRhymeBtn");
  var bookStripEl = document.getElementById("bookStrip");

  var pauseOverlayEl = document.getElementById("pauseOverlay");
  var resumeBtn = document.getElementById("resumeBtn");
  var restartBtn = document.getElementById("restartBtn");
  var soundToggleBtn = document.getElementById("soundToggleBtn");
  var backHomeBtn = document.getElementById("backHomeBtn");
  var srStatusEl = document.getElementById("srStatus");

  // Save state
  var save = loadSave();
  var roundNewUnlocks = [];
  var roundDirtySave = false;
  Sound.setEnabled(save.sound !== false);
  syncSoundUI();
  syncBookEntryBadges();

  function loadSave() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          return {
            best: p.best || { arcade: 0, zen: 0, classic: 0 },
            sound: p.sound !== false,
            collected: p.collected && typeof p.collected === "object" ? p.collected : {},
          };
        }
      }
    } catch (e) {
      // Ignore storage error
    }
    return { best: { arcade: 0, zen: 0, classic: 0 }, sound: true, collected: {} };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {
      // Ignore
    }
  }

  function getCollectedCount() {
    var count = 0;
    var list = Catalog.ORDER;
    for (var i = 0; i < list.length; i++) {
      if ((save.collected[list[i]] || 0) > 0) count++;
    }
    return count;
  }

  function syncBookEntryBadges() {
    var total = Catalog.ORDER.length;
    var got = getCollectedCount();
    if (homeBookCountEl) homeBookCountEl.textContent = got + "/" + total;
    if (overBookBtnTextEl) overBookBtnTextEl.textContent = "水果图鉴 " + got + "/" + total;
    if (bookProgressTextEl) bookProgressTextEl.textContent = "已点亮 " + got + "/" + total;
  }

  function resolveAssetUrl(path) {
    return (window.__INLINE_ASSETS && window.__INLINE_ASSETS[path]) || path;
  }

  function announce(text) {
    if (srStatusEl) srStatusEl.textContent = text;
  }

  // ==================== THREE.JS CLEAN WOOD-BOARD 3D STAGE ====================
  var isTouchTablet = "ontouchstart" in window || (navigator && navigator.maxTouchPoints > 0);
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      alpha: true,
      antialias: !isTouchTablet,
      powerPreference: "high-performance",
    });
  } catch (e) {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: false });
  }
  // Cap Retina DPR to 1.5 on iPad/touch GPUs (e.g. iPad 2018 A10 + 2GB RAM) to cut fragment load by 44% while staying crisp
  var maxDpr = isTouchTablet ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  glCanvas.addEventListener(
    "webglcontextlost",
    function (ev) {
      ev.preventDefault();
    },
    false
  );

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 35);
  var CAM_BASE = new THREE.Vector3(0, 0, 7.6);
  camera.position.copy(CAM_BASE);
  camera.lookAt(0, 0, 0);

  // Studio Soft-Clay 3-Point Lighting (Key from upper-left matching bg-board.jpg!)
  var hemiLight = new THREE.HemisphereLight(0xfff8ec, 0xc78346, 0.92);
  scene.add(hemiLight);

  var keyLight = new THREE.DirectionalLight(0xfffdf6, 0.98);
  keyLight.position.set(-3.4, 4.6, 6.4);
  scene.add(keyLight);

  var rimLight = new THREE.DirectionalLight(0xffe2b8, 0.45);
  rimLight.position.set(4.2, -2.4, 3.2);
  scene.add(rimLight);

  function resizeStage() {
    if (!appEl || !stageBox) return;
    var availW = appEl.clientWidth || window.innerWidth;
    var availH = appEl.clientHeight || window.innerHeight;
    if (!availW || !availH) return;
    var ratio = 1.6;
    var w = availW;
    var h = w / ratio;
    if (h > availH) {
      h = availH;
      w = h * ratio;
    }
    w = Math.max(280, Math.floor(w));
    h = Math.max(175, Math.floor(h));
    if (!window.__STANDALONE_ARTIFACT_SIZING) {
      stageBox.style.width = w + "px";
      stageBox.style.height = h + "px";
    } else {
      w = stageBox.clientWidth || w;
      h = stageBox.clientHeight || Math.round(w / ratio);
    }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resizeStage);
  window.addEventListener("orientationchange", function () {
    setTimeout(resizeStage, 60);
    setTimeout(resizeStage, 260);
  });
  if (window.ResizeObserver && appEl) {
    new ResizeObserver(resizeStage).observe(appEl);
  }

  // ==================== MATERIALS, SPLATTERS & POOLS ====================
  var fruitMats = {}; // fruitKey -> [peelMat, fleshMat]
  var bombPeelMat = null;
  var puffFaceTex = null;
  var puffSpriteMat = null;
  var splatTextures = [];

  var splatsGroup = new THREE.Group();
  scene.add(splatsGroup);

  var shadowsGroup = new THREE.Group();
  scene.add(shadowsGroup);

  var entitiesGroup = new THREE.Group();
  scene.add(entitiesGroup);

  var dropletsGroup = new THREE.Group();
  scene.add(dropletsGroup);

  // Shared wall drop-shadow disc (casts soft depth shadow onto wood wall at z = -0.68)
  var shadowGeo = new THREE.CircleGeometry(0.82, 24);
  var shadowMat = new THREE.MeshBasicMaterial({
    color: 0x3b1c06,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });

  var splatPlaneGeo = new THREE.PlaneGeometry(2.15, 2.15);
  var bombSphereGeo = new THREE.SphereGeometry(0.82, 26, 20);

  // Pre-allocated 3D Glossy Clay-Jelly Droplet Pool (64 droplets -> zero GC stutter on iPad 2018!)
  var DROP_POOL_SIZE = 64;
  var dropGeo = new THREE.SphereGeometry(0.088, 9, 7);
  var dropPool = [];
  for (var di = 0; di < DROP_POOL_SIZE; di++) {
    var dm = new THREE.Mesh(
      dropGeo,
      new THREE.MeshStandardMaterial({
        color: 0xff3654,
        roughness: 0.14,
        metalness: 0.03,
        transparent: true,
        opacity: 0.94,
      })
    );
    dm.visible = false;
    dropletsGroup.add(dm);
    dropPool.push({ mesh: dm, active: false, vx: 0, vy: 0, vz: 0, life: 0 });
  }

  // Dynamic arrays
  var menuRingFruits = []; // Sliceable 3D fruits on Home / Game Over boards
  var activeFruits = []; // Tossed fruits & puff-bombs
  var fallingHalves = []; // Real 3D cleaved halves & chunks
  var wallSplats = []; // Glossy jelly splatters on wood board
  var slashFlashes = []; // Crisp 2D blade cleave flashes
  var puffClouds = []; // Goofy purple pepper clouds when puff-bomb is sliced
  var snowFlakes = []; // Shimmering snowflakes during Freeze power-up
  var confettiBits = []; // Celebration confetti
  var popupStamps = []; // Floating "+3 连切！" / "+20 大满贯！" stamps
  var missMarks = []; // Brief "✕" indicator where a fruit dropped in Classic mode
  var bladeTrails = []; // Array of { id, pts: [{x, y, life}] } supporting multi-touch blades on iPad!

  var giantState = null; // Active Giant 10-Slice Watermelon boss!

  // ==================== GAME STATE ====================
  var state = "home"; // 'home' | 'starting' | 'playing' | 'ending' | 'over'
  var currentMode = "arcade";
  var paused = false;
  var stateTransitionTimer = 0;
  var pendingAction = null;

  var score = 0;
  var maxComboThisRound = 0;
  var lives = 3;
  var nextHeartBonusAt = 100;
  var timeLeft = 60;
  var waveCooldown = 0.6;
  var waveNumber = 0;

  var freezeTimer = 0;
  var frenzyTimer = 0;
  var frenzySpawnTick = 0;
  var midGiantTriggered = false;
  var finaleGiantDone = false;
  var nextClassicGiantAt = 45;

  var hitStopTimer = 0;
  var camShake = 0;
  var scorePopTimer = 0;

  // Multi-slice combo window within a single swipe
  var comboChain = {
    count: 0,
    timer: 0,
    lastX: 0,
    lastY: 0,
  };

  function loadHtmlImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("Failed loading " + src));
      };
      img.src = resolveAssetUrl(src);
    });
  }

  function isPowerOfTwo(v) {
    return v > 0 && (v & (v - 1)) === 0;
  }

  function makeThreeTexture(img, isSRGB) {
    var tex = new THREE.Texture(img);
    if (isSRGB !== false) tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    // WebGL1 (iOS 12-14 Safari) requires LinearFilter + no mipmaps on non-POT images
    if (!isPowerOfTwo(img.width) || !isPowerOfTwo(img.height)) {
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
    }
    tex.needsUpdate = true;
    return tex;
  }

  // ==================== 3D ENCYCLOPEDIA SHOWCASE STATE ====================
  var bookState = {
    returnTo: "home",
    selectedKey: "watermelon",
    isCut: false,
    root: null,
    pivot: null,
    wholeGroup: null,
    cutGroup: null,
    posGeo: null,
    negGeo: null,
    shadow: null,
    baseScale: 1.35,
    popScale: 1.0,
    rotX: 0.2,
    rotY: 0.35,
    velY: 0.45,
    dragging: false,
    ringAngle: 0,
    stripBuilt: false,
  };

  function clearBookShowcase() {
    if (bookState.root) {
      entitiesGroup.remove(bookState.root);
      bookState.root = null;
      bookState.pivot = null;
      bookState.wholeGroup = null;
      bookState.cutGroup = null;
    }
    if (bookState.shadow) {
      shadowsGroup.remove(bookState.shadow);
      bookState.shadow = null;
    }
    if (bookState.posGeo) {
      bookState.posGeo.dispose();
      bookState.posGeo = null;
    }
    if (bookState.negGeo) {
      bookState.negGeo.dispose();
      bookState.negGeo = null;
    }
  }

  // ==================== SCENE CLEANUP ====================
  function clearArenaEntities(keepSplats) {
    var i;
    clearBookShowcase();

    for (i = 0; i < menuRingFruits.length; i++) {
      entitiesGroup.remove(menuRingFruits[i].root);
      shadowsGroup.remove(menuRingFruits[i].shadow);
    }
    menuRingFruits = [];

    for (i = 0; i < activeFruits.length; i++) {
      entitiesGroup.remove(activeFruits[i].root);
      shadowsGroup.remove(activeFruits[i].shadow);
    }
    activeFruits = [];

    for (i = 0; i < fallingHalves.length; i++) {
      entitiesGroup.remove(fallingHalves[i].mesh);
      shadowsGroup.remove(fallingHalves[i].shadow);
      if (fallingHalves[i].mesh.geometry) fallingHalves[i].mesh.geometry.dispose();
    }
    fallingHalves = [];

    if (giantState) {
      entitiesGroup.remove(giantState.root);
      shadowsGroup.remove(giantState.shadow);
      giantState = null;
    }

    if (!keepSplats) {
      for (i = 0; i < wallSplats.length; i++) {
        splatsGroup.remove(wallSplats[i].mesh);
        wallSplats[i].mesh.material.dispose();
      }
      wallSplats = [];
    }
  }

  // ==================== HOME & SUMMARY SLICEABLE 3D RINGS ====================
  function createMenuRingFruit(fruitKey, x, y, scaleVal, actionId, ringTitle, ringSub, ringColor, badgeText) {
    var root = new THREE.Group();
    root.position.set(x, y, 0.15);

    var spinGroup = new THREE.Group();
    var bodyGeo = Slicer.getWholeFruitGeometry(fruitKey);
    var bodyMesh = new THREE.Mesh(bodyGeo, fruitMats[fruitKey][0]);
    spinGroup.add(bodyMesh);
    spinGroup.add(Slicer.createFruitStemGroup(fruitKey));
    spinGroup.scale.setScalar(scaleVal || 1.08);
    spinGroup.rotation.set(0.28, Math.random() * Math.PI * 2, -0.18);
    root.add(spinGroup);
    entitiesGroup.add(root);

    var shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.scale.setScalar((FRUITS[fruitKey].radius / 0.82) * (scaleVal || 1.08) * 1.06);
    shadow.position.set(x + 0.22, y - 0.24, -0.68);
    shadowsGroup.add(shadow);

    menuRingFruits.push({
      fruitKey: fruitKey,
      root: root,
      spinGroup: spinGroup,
      shadow: shadow,
      scaleVal: scaleVal || 1.08,
      actionId: actionId,
      ringTitle: ringTitle,
      ringSub: ringSub,
      ringColor: ringColor,
      badgeText: badgeText || "",
      ringAngle: Math.random() * Math.PI * 2,
      sliced: false,
    });
  }

  function enterHomeState() {
    Sound.stopSpeech();
    clearArenaEntities(false);
    state = "home";
    paused = false;
    freezeTimer = 0;
    frenzyTimer = 0;
    syncPowerupOverlays();
    syncBookEntryBadges();

    playHudEl.hidden = true;
    overCardEl.hidden = true;
    bookOverlayEl.hidden = true;
    pauseOverlayEl.hidden = true;
    homeHeaderEl.hidden = false;

    createMenuRingFruit(
      "orange",
      -2.52,
      -0.48,
      1.12,
      "mode:arcade",
      "街机狂欢",
      "60秒 · 特殊道具果",
      "#ff9419",
      save.best.arcade > 0 ? "最高 " + save.best.arcade : "推荐"
    );
    createMenuRingFruit(
      "watermelon",
      0.0,
      -0.42,
      1.08,
      "mode:zen",
      "禅意纯切",
      "90秒 · 无炸弹解压",
      "#36c25b",
      save.best.zen > 0 ? "最高 " + save.best.zen : "低龄友好"
    );
    createMenuRingFruit(
      "apple",
      2.52,
      -0.48,
      1.12,
      "mode:classic",
      "经典挑战",
      "三颗心 · 冲最高分",
      "#ff5247",
      save.best.classic > 0 ? "最高 " + save.best.classic : "经典"
    );
  }

  function startRound(modeId) {
    Sound.stopSpeech();
    currentMode = MODE_META[modeId] ? modeId : "arcade";
    var meta = MODE_META[currentMode];

    clearArenaEntities(false);
    state = "playing";
    paused = false;
    score = 0;
    maxComboThisRound = 0;
    lives = 3;
    nextHeartBonusAt = 100;
    timeLeft = meta.duration;
    waveCooldown = 0.45;
    waveNumber = 0;
    roundNewUnlocks = [];
    roundDirtySave = false;

    freezeTimer = 0;
    frenzyTimer = 0;
    frenzySpawnTick = 0;
    midGiantTriggered = false;
    finaleGiantDone = false;
    nextClassicGiantAt = 45;
    comboChain.count = 0;
    comboChain.timer = 0;
    confettiBits = [];
    missMarks = [];

    homeHeaderEl.hidden = true;
    overCardEl.hidden = true;
    bookOverlayEl.hidden = true;
    pauseOverlayEl.hidden = true;
    playHudEl.hidden = false;

    syncHud();
    syncPowerupOverlays();
    addPopupStamp(STAGE_W * 0.5, STAGE_H * 0.42, meta.name + " · 开始挥刀！", "#ff6b35", 1.15);
    announce("开始" + meta.name);
  }

  function recordFruitSliced(fruitKey, sx, sy) {
    if (!Catalog.ENTRIES[fruitKey]) return;
    var prev = save.collected[fruitKey] || 0;
    save.collected[fruitKey] = prev + 1;
    roundDirtySave = true;
    if (prev === 0) {
      if (roundNewUnlocks.indexOf(fruitKey) === -1) {
        roundNewUnlocks.push(fruitKey);
      }
      persistSave();
      roundDirtySave = false;
      syncBookEntryBadges();
      Sound.bookUnlock();
      addPopupStamp(sx, sy - 58, "📖 图鉴新点亮：" + Catalog.nameOf(fruitKey) + "！", "#d97706", 1.15);
    }
  }

  function mountOverSummaryScene() {
    playHudEl.hidden = true;
    homeHeaderEl.hidden = true;
    bookOverlayEl.hidden = true;
    overCardEl.hidden = false;
    syncBookEntryBadges();
    createMenuRingFruit("watermelon", -1.68, -1.24, 1.0, "replay", "再切一局", MODE_META[currentMode].name, "#ff5247", "");
    createMenuRingFruit("kiwi", 1.68, -1.24, 1.04, "home", "换个模式", "返回主舞台", "#38b856", "");
  }

  function enterGameOverState(reasonHeadline) {
    state = "over";
    freezeTimer = 0;
    frenzyTimer = 0;
    syncPowerupOverlays();

    // Clear remaining unsliced fruits cleanly while keeping the cleaved halves & splatters visible!
    for (var i = 0; i < activeFruits.length; i++) {
      entitiesGroup.remove(activeFruits[i].root);
      shadowsGroup.remove(activeFruits[i].shadow);
    }
    activeFruits = [];
    if (giantState) {
      entitiesGroup.remove(giantState.root);
      shadowsGroup.remove(giantState.shadow);
      giantState = null;
    }

    var prevBest = save.best[currentMode] || 0;
    var isNewBest = score > prevBest && score > 0;
    if (isNewBest) {
      save.best[currentMode] = score;
      roundDirtySave = true;
      spawnConfettiBurst(46);
    }
    if (roundDirtySave) {
      persistSave();
      roundDirtySave = false;
    }
    Sound.roundFinish();

    overModeBadgeEl.textContent = MODE_META[currentMode].name;
    overHeadlineEl.textContent = isNewBest ? "🎉 刷新最高纪录啦！" : reasonHeadline || "本局收获满满！";
    finalScoreValEl.textContent = String(score);
    bestStatLabelEl.textContent = isNewBest ? "★ 新纪录" : "最高纪录";
    finalBestValEl.textContent = String(save.best[currentMode] || 0);
    finalComboValEl.textContent = (maxComboThisRound >= 2 ? maxComboThisRound : 1) + " 连";

    if (overUnlockBannerEl) {
      if (roundNewUnlocks.length > 0) {
        var names = [];
        for (var u = 0; u < Math.min(4, roundNewUnlocks.length); u++) {
          names.push(Catalog.nameOf(roundNewUnlocks[u]));
        }
        var extra = roundNewUnlocks.length > 4 ? " 等" + roundNewUnlocks.length + "种" : "";
        overUnlockBannerEl.textContent = "✨ 本局新点亮图鉴：" + names.join("、") + extra + "！";
        overUnlockBannerEl.hidden = false;
      } else {
        overUnlockBannerEl.hidden = true;
      }
    }

    mountOverSummaryScene();
  }

  // ==================== SCHEME 3: 3D FRUIT LITERACY ENCYCLOPEDIA ====================
  function buildBookStrip() {
    if (!bookStripEl || bookState.stripBuilt) return;
    bookStripEl.innerHTML = "";
    var order = Catalog.ORDER;
    for (var i = 0; i < order.length; i++) {
      (function (fk) {
        var entry = Catalog.ENTRIES[fk];
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "book-thumb-btn";
        btn.setAttribute("data-fruit", fk);

        var img = document.createElement("img");
        img.className = "book-thumb-img";
        img.src = resolveAssetUrl("assets/flesh-" + fk + ".jpg");
        img.alt = "";
        img.draggable = false;
        img.style.borderColor = entry.color;

        var nm = document.createElement("span");
        nm.className = "book-thumb-name";
        nm.textContent = Catalog.nameOf(fk);

        var star = document.createElement("span");
        star.className = "book-thumb-star";
        star.textContent = "★";
        star.hidden = (save.collected[fk] || 0) <= 0;

        btn.appendChild(img);
        btn.appendChild(nm);
        btn.appendChild(star);

        btn.addEventListener("click", function () {
          Sound.bookTap(false);
          selectBookFruit(fk, true);
        });
        bookStripEl.appendChild(btn);
      })(order[i]);
    }
    bookState.stripBuilt = true;
  }

  function refreshBookStripUI() {
    if (!bookStripEl) return;
    var btns = bookStripEl.querySelectorAll(".book-thumb-btn");
    for (var i = 0; i < btns.length; i++) {
      var fk = btns[i].getAttribute("data-fruit");
      var isSel = fk === bookState.selectedKey;
      btns[i].classList.toggle("is-selected", isSel);
      var starEl = btns[i].querySelector(".book-thumb-star");
      if (starEl) starEl.hidden = (save.collected[fk] || 0) <= 0;
    }
  }

  function mountBookFruit3D(fruitKey) {
    clearBookShowcase();
    var spec = FRUITS[fruitKey] || FRUITS.watermelon;
    var root = new THREE.Group();
    root.position.set(-1.90, 0.26, 0.35);

    var pivot = new THREE.Group();
    var maxExtent = Math.max(spec.radius, spec.radius * spec.scaleY * 0.88);
    var baseScale = 1.02 / maxExtent;
    bookState.baseScale = baseScale;
    bookState.popScale = 0.86;
    bookState.isCut = false;
    bookState.rotX = 0.2;
    bookState.rotY = 0.35;
    bookState.velY = 0.55;

    // 1. Whole 3D Soft-Clay Fruit + 3D Stem
    var wholeGroup = new THREE.Group();
    var baseGeo = Slicer.getWholeFruitGeometry(fruitKey);
    wholeGroup.add(new THREE.Mesh(baseGeo, fruitMats[fruitKey][0]));
    wholeGroup.add(Slicer.createFruitStemGroup(fruitKey));
    pivot.add(wholeGroup);

    // 2. Twin Cleaved 3D Halves (hinged open like a freshly sliced toy fruit: left shows outer clay dome + peek of cut face, right shows full glossy cross-section + solid 3D rind!)
    var cutGroup = new THREE.Group();
    cutGroup.scale.setScalar(0.74);
    var sliced = Slicer.sliceFruitGeometry(baseGeo, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1));
    if (sliced) {
      bookState.posGeo = sliced.posGeo;
      bookState.negGeo = sliced.negGeo;

      var sep = spec.radius * 1.08;

      var peelHalfGroup = new THREE.Group();
      peelHalfGroup.add(new THREE.Mesh(sliced.posGeo, fruitMats[fruitKey]));
      peelHalfGroup.add(Slicer.createFruitStemGroup(fruitKey));
      peelHalfGroup.position.set(-sep, 0.06, 0.02);
      peelHalfGroup.rotation.set(0.14, -1.38, 0.12);
      cutGroup.add(peelHalfGroup);

      var fleshHalfMesh = new THREE.Mesh(sliced.negGeo, fruitMats[fruitKey]);
      fleshHalfMesh.position.set(sep * 0.92, -0.05, 0.08);
      fleshHalfMesh.rotation.set(-0.18, -0.42, -0.06);
      cutGroup.add(fleshHalfMesh);
    }
    cutGroup.visible = false;
    pivot.add(cutGroup);

    pivot.scale.setScalar(baseScale * bookState.popScale);
    pivot.rotation.set(bookState.rotX, bookState.rotY, 0);
    root.add(pivot);
    entitiesGroup.add(root);

    var shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.scale.setScalar(1.26);
    shadow.position.set(root.position.x + 0.22, root.position.y - 0.32, -0.68);
    shadowsGroup.add(shadow);

    bookState.root = root;
    bookState.pivot = pivot;
    bookState.wholeGroup = wholeGroup;
    bookState.cutGroup = cutGroup;
    bookState.shadow = shadow;
    syncBookSliceUI();
  }

  function syncBookSliceUI() {
    if (!bookSliceToggleBtn) return;
    if (bookState.isCut) {
      bookSliceToggleBtn.textContent = "🔄 拼回完整果";
      bookSliceToggleBtn.classList.add("is-restore");
    } else {
      bookSliceToggleBtn.textContent = "🔪 切一刀看果肉";
      bookSliceToggleBtn.classList.remove("is-restore");
    }
    if (bookOuterTagEl) bookOuterTagEl.classList.toggle("is-active", !bookState.isCut);
    if (bookInnerTagEl) bookInnerTagEl.classList.toggle("is-active", bookState.isCut);
  }

  function toggleBookFruitCut(playFx) {
    if (!bookState.wholeGroup || !bookState.cutGroup) return;
    bookState.isCut = !bookState.isCut;
    bookState.wholeGroup.visible = !bookState.isCut;
    bookState.cutGroup.visible = bookState.isCut;
    bookState.popScale = 1.12;

    if (bookState.isCut) {
      bookState.rotX = 0.08;
      bookState.rotY = 0.0;
      bookState.velY = 0;
      bookState.shadow.scale.set(1.68, 1.12, 1);
      if (playFx) {
        var fSpec = FRUITS[bookState.selectedKey] || FRUITS.watermelon;
        var scr = worldToScreen(bookState.root.position);
        spawnJellyBurst(bookState.root.position, fSpec.juiceColor, 16, 0.9);
        addSlashFlash(scr.x, scr.y, 0.78, -0.62, "#fff9db");
        Sound.slice(2);
      }
    } else {
      bookState.rotX = 0.2;
      bookState.rotY = 0.35;
      bookState.velY = 0.55;
      bookState.shadow.scale.setScalar(1.26);
      if (playFx) Sound.bookTap(true);
    }
    syncBookSliceUI();
  }

  function pulseCharUnits() {
    if (!bookTianzigeRowEl) return;
    var units = bookTianzigeRowEl.querySelectorAll(".char-unit");
    for (var i = 0; i < units.length; i++) {
      (function (el, idx) {
        setTimeout(function () {
          el.classList.add("is-speaking");
          setTimeout(function () {
            el.classList.remove("is-speaking");
          }, 420);
        }, idx * 240);
      })(units[i], i);
    }
  }

  function renderTianzigeCharacters(fruitKey) {
    if (!bookTianzigeRowEl) return;
    bookTianzigeRowEl.innerHTML = "";
    var entry = Catalog.ENTRIES[fruitKey];
    if (!entry) return;

    for (var i = 0; i < entry.chars.length; i++) {
      (function (ch, py) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "char-unit";
        btn.setAttribute("aria-label", ch + "，拼音 " + py + "，点击朗读");

        var pyEl = document.createElement("span");
        pyEl.className = "pinyin-txt";
        pyEl.textContent = py;

        var boxEl = document.createElement("span");
        boxEl.className = "tianzige-box";

        var hzEl = document.createElement("span");
        hzEl.className = "hanzi-txt";
        hzEl.textContent = ch;

        boxEl.appendChild(hzEl);
        btn.appendChild(pyEl);
        btn.appendChild(boxEl);

        btn.addEventListener("click", function () {
          btn.classList.add("is-speaking");
          setTimeout(function () {
            btn.classList.remove("is-speaking");
          }, 480);
          Sound.bookTap(true);
          Sound.speak(ch, "zh-CN");
        });

        bookTianzigeRowEl.appendChild(btn);
      })(entry.chars[i], entry.pinyin[i] || "");
    }
  }

  function selectBookFruit(fruitKey, autoSpeak) {
    var fk = Catalog.ENTRIES[fruitKey] ? fruitKey : "watermelon";
    bookState.selectedKey = fk;
    var entry = Catalog.ENTRIES[fk];
    var slicedCount = save.collected[fk] || 0;

    mountBookFruit3D(fk);
    renderTianzigeCharacters(fk);
    refreshBookStripUI();

    if (bookStampBadgeEl) {
      if (slicedCount > 0) {
        var stars = slicedCount >= 15 ? "★★★ " : slicedCount >= 5 ? "★★ " : "★ ";
        bookStampBadgeEl.textContent = stars + "已收集 · 累计切开 " + slicedCount + " 颗";
        bookStampBadgeEl.classList.add("is-unlocked");
      } else {
        bookStampBadgeEl.textContent = "待收集 · 快去游戏里切到它盖章";
        bookStampBadgeEl.classList.remove("is-unlocked");
      }
    }

    if (bookEnWordEl) bookEnWordEl.textContent = entry.en;
    if (bookOuterTextEl) bookOuterTextEl.textContent = entry.outer;
    if (bookInnerTextEl) bookInnerTextEl.textContent = entry.inner;
    if (bookRhymeTextEl) bookRhymeTextEl.textContent = entry.rhyme.join("\n");

    if (bookStripEl) {
      var activeThumb = bookStripEl.querySelector('.book-thumb-btn[data-fruit="' + fk + '"]');
      if (activeThumb && activeThumb.scrollIntoView) {
        try {
          activeThumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        } catch (e) {
          activeThumb.scrollIntoView(false);
        }
      }
    }

    var cnName = Catalog.nameOf(fk);
    announce("水果图鉴：" + cnName + "，" + entry.en);
    if (autoSpeak) {
      pulseCharUnits();
      Sound.speak(cnName, "zh-CN");
    }
  }

  function enterBookState(fromState, preferredFruitKey) {
    clearArenaEntities(false);
    state = "book";
    paused = false;
    bookState.returnTo = fromState === "over" ? "over" : "home";
    freezeTimer = 0;
    frenzyTimer = 0;
    syncPowerupOverlays();
    syncBookEntryBadges();

    playHudEl.hidden = true;
    homeHeaderEl.hidden = true;
    overCardEl.hidden = true;
    pauseOverlayEl.hidden = true;
    bookOverlayEl.hidden = false;

    if (bookBackBtn) {
      bookBackBtn.textContent = bookState.returnTo === "over" ? "← 返回结算" : "← 返回切水果";
    }

    buildBookStrip();
    var startKey = preferredFruitKey && Catalog.ENTRIES[preferredFruitKey] ? preferredFruitKey : bookState.selectedKey;
    selectBookFruit(startKey, true);
  }

  function leaveBookState() {
    Sound.stopSpeech();
    clearBookShowcase();
    bookOverlayEl.hidden = true;
    if (bookState.returnTo === "over") {
      state = "over";
      mountOverSummaryScene();
    } else {
      enterHomeState();
    }
  }

  // ==================== HUD & OVERLAYS ====================
  function formatClock(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return m + ":" + (rem < 10 ? "0" + rem : rem);
  }

  function syncHud() {
    scoreValEl.textContent = String(score);
    var best = Math.max(score, save.best[currentMode] || 0);
    bestValEl.textContent = "最高 " + best;

    if (currentMode === "classic") {
      timerPillEl.hidden = true;
      heartsRowEl.hidden = false;
      for (var i = 0; i < heartImgs.length; i++) {
        heartImgs[i].classList.toggle("is-lost", i >= lives);
      }
    } else {
      heartsRowEl.hidden = true;
      timerPillEl.hidden = false;
      if (finaleGiantDone === false && timeLeft <= 0 && giantState) {
        timerPillEl.textContent = "终极连斩！";
      } else {
        timerPillEl.textContent = (freezeTimer > 0 ? "❄️ " : "") + formatClock(timeLeft);
      }
      timerPillEl.classList.toggle("is-frozen", freezeTimer > 0);
      timerPillEl.classList.toggle("is-urgent", freezeTimer <= 0 && timeLeft > 0 && timeLeft <= 10);
    }
  }

  function syncPowerupOverlays() {
    freezeOverlayEl.classList.toggle("is-on", freezeTimer > 0);
    frenzyOverlayEl.classList.toggle("is-on", frenzyTimer > 0);

    if (state !== "playing") {
      effectBannerEl.hidden = true;
      return;
    }
    if (giantState) {
      effectBannerEl.hidden = false;
      effectBannerEl.dataset.kind = "giant";
      effectBannerEl.textContent = "🍉 巨型大西瓜十连斩！连续狂划爆分！（" + giantState.hits + "/" + giantState.maxHits + "）";
    } else if (frenzyTimer > 0) {
      effectBannerEl.hidden = false;
      effectBannerEl.dataset.kind = "frenzy";
      effectBannerEl.textContent = "🌈 彩虹水果喷泉！尽情横扫连切！";
    } else if (freezeTimer > 0) {
      effectBannerEl.hidden = false;
      effectBannerEl.dataset.kind = "ice";
      effectBannerEl.textContent = "❄️ 冰冻慢动作中 · 倒计时已暂停！";
    } else {
      effectBannerEl.hidden = true;
    }
  }

  function addScore(pts) {
    score = Math.max(0, score + pts);
    scorePopTimer = 0.16;
    scoreValEl.classList.add("is-pop");
    if (currentMode === "classic" && score >= nextHeartBonusAt) {
      nextHeartBonusAt += 100;
      if (lives < 3) {
        lives++;
        addPopupStamp(STAGE_W * 0.82, 115, "♥ 满百奖励 +1 颗心！", "#ff4d6d", 1.1);
      }
    }
    syncHud();
  }

  // ==================== SPAWNING FRUITS, BOMBS & GIANT BOSS ====================
  function spawnTossedEntity(kind, fruitKey, startX, startY, vx, vy, customScale) {
    var isBomb = kind === "bomb";
    var sc = customScale || 1.08;
    var root = new THREE.Group();
    root.position.set(startX, startY, isBomb ? 0.25 : (Math.random() - 0.5) * 0.28);

    var spinGroup = new THREE.Group();
    var hitRadiusWorld = 0.88 * sc;

    if (isBomb) {
      // Sculpted Soft-Clay Goofy Purple Pepper Puff-Bomb Sprite + Gentle Wobble!
      if (puffSpriteMat) {
        var faceSprite = new THREE.Sprite(puffSpriteMat);
        faceSprite.scale.set(1.88 * sc, 1.88 * sc, 1);
        spinGroup.add(faceSprite);
      } else {
        spinGroup.add(new THREE.Mesh(bombSphereGeo, bombPeelMat));
      }
      root.add(spinGroup);
      hitRadiusWorld = 0.82 * sc;
    } else {
      var spec = FRUITS[fruitKey] || FRUITS.watermelon;
      var bodyGeo = Slicer.getWholeFruitGeometry(fruitKey);
      var bodyMesh = new THREE.Mesh(bodyGeo, fruitMats[fruitKey][0]);
      spinGroup.add(bodyMesh);
      spinGroup.add(Slicer.createFruitStemGroup(fruitKey));
      spinGroup.scale.setScalar(sc);
      spinGroup.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.8);
      root.add(spinGroup);
      hitRadiusWorld = spec.radius * sc;
    }

    entitiesGroup.add(root);

    var shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.scale.setScalar((hitRadiusWorld / 0.82) * 1.02);
    shadow.position.set(startX + 0.24, startY - 0.26, -0.68);
    shadowsGroup.add(shadow);

    activeFruits.push({
      kind: kind, // 'fruit' | 'bomb'
      fruitKey: fruitKey || "watermelon",
      root: root,
      spinGroup: spinGroup,
      shadow: shadow,
      scaleVal: sc,
      hitRadiusWorld: hitRadiusWorld,
      vx: vx,
      vy: vy,
      vz: 0,
      rotVel: new THREE.Vector3(
        (Math.random() - 0.5) * 2.6,
        (Math.random() - 0.5) * 3.1,
        (Math.random() - 0.5) * 2.2
      ),
      peakReached: false,
      sliced: false,
      spawnDelay: 0,
    });
  }

  var fruitDeck = [];
  function pickRandomNormalFruit() {
    if (fruitDeck.length === 0) {
      fruitDeck = NORMAL_KEYS.slice();
      for (var i = fruitDeck.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = fruitDeck[i];
        fruitDeck[i] = fruitDeck[j];
        fruitDeck[j] = tmp;
      }
    }
    return fruitDeck.pop();
  }

  function spawnWave() {
    waveNumber++;
    var difficulty = Math.min(1, waveNumber / 16);
    var count = 2 + Math.floor(Math.random() * (2 + Math.round(difficulty * 2)));
    if (waveNumber === 1) count = 3; // Welcoming juicy 3-fruit opening salvo!

    var pattern = waveNumber % 3; // 0 = converging arch, 1 = cascade, 2 = twin cross
    var allowBomb = currentMode !== "zen" && waveNumber >= 2 && freezeTimer <= 0 && frenzyTimer <= 0;
    var bombInserted = false;
    var specialInserted = false;

    Sound.toss(count);

    for (var i = 0; i < count; i++) {
      var laneFrac = count === 1 ? 0.5 : i / (count - 1);
      var startX = -2.9 + laneFrac * 5.8 + (Math.random() - 0.5) * 0.55;
      if (pattern === 2) {
        startX = (i % 2 === 0 ? -3.1 : 3.1) + (Math.random() - 0.5) * 0.5;
      }
      var targetPeakX = -startX * 0.32 + (Math.random() - 0.5) * 1.2;
      var vy = 6.95 + Math.random() * 0.85;
      var vx = (targetPeakX - startX) * 0.48;
      var startY = -3.25 - (pattern === 1 ? i * 0.65 : Math.random() * 0.25);

      // Decide if this slot is a special power-up fruit or playful puff-bomb
      if (!specialInserted && waveNumber >= 2 && Math.random() < 0.24) {
        specialInserted = true;
        var sKey = currentMode === "zen" ? "frenzy" : Math.random() < 0.52 ? "ice" : "frenzy";
        spawnTossedEntity("fruit", sKey, startX, startY, vx, vy, 1.12);
      } else if (allowBomb && !bombInserted && i === count - 1 && Math.random() < (currentMode === "classic" ? 0.46 : 0.36)) {
        bombInserted = true;
        spawnTossedEntity("bomb", "watermelon", startX, startY, vx * 0.9, vy * 0.96, 1.04);
      } else {
        spawnTossedEntity("fruit", pickRandomNormalFruit(), startX, startY, vx, vy, 1.08);
      }
    }
  }

  function spawnFrenzySideFruit(fromLeft) {
    var sx = fromLeft ? -4.45 : 4.45;
    var sy = -1.6 + Math.random() * 1.35;
    var vx = (fromLeft ? 1 : -1) * (3.9 + Math.random() * 1.45);
    var vy = 4.6 + Math.random() * 1.45;
    spawnTossedEntity("fruit", pickRandomNormalFruit(), sx, sy, vx, vy, 1.06);
  }

  function spawnGiantWatermelon() {
    if (giantState) return;
    Sound.giantAppear();
    var sc = 1.88;
    var root = new THREE.Group();
    root.position.set(0, -3.5, 0.35);

    var spinGroup = new THREE.Group();
    var bodyGeo = Slicer.getWholeFruitGeometry("watermelon");
    var bodyMesh = new THREE.Mesh(bodyGeo, fruitMats.watermelon[0]);
    spinGroup.add(bodyMesh);
    spinGroup.add(Slicer.createFruitStemGroup("watermelon"));
    spinGroup.scale.setScalar(sc);
    root.add(spinGroup);
    entitiesGroup.add(root);

    var shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.scale.setScalar(2.1);
    shadow.position.set(0.28, -3.7, -0.68);
    shadowsGroup.add(shadow);

    giantState = {
      root: root,
      spinGroup: spinGroup,
      shadow: shadow,
      scaleVal: sc,
      vy: 8.6,
      hoverTimer: 3.7,
      phase: "rising", // 'rising' | 'hover'
      hits: 0,
      maxHits: 10,
      hitCooldown: 0,
      lastCutNormal: new THREE.Vector3(0, 1, 0),
    };
    syncPowerupOverlays();
    syncHud();
    addPopupStamp(STAGE_W * 0.5, STAGE_H * 0.24, "🍉 巨型大西瓜来袭！狂划十连斩！", "#ff3654", 1.25);
  }

  // ==================== JUICE DROPLETS, WALL SPLATS & FX ====================
  function spawnJellyBurst(worldPos, colorHex, count, speedScale) {
    var spawned = 0;
    var spMul = speedScale || 1.0;
    for (var i = 0; i < dropPool.length && spawned < count; i++) {
      var d = dropPool[i];
      if (d.active) continue;
      d.active = true;
      d.life = 1.0;
      d.mesh.visible = true;
      d.mesh.position.copy(worldPos);
      d.mesh.material.color.setHex(colorHex);
      var ang = Math.random() * Math.PI * 2;
      var spd = (2.0 + Math.random() * 4.4) * spMul;
      d.vx = Math.cos(ang) * spd;
      d.vy = Math.sin(ang) * spd + 1.1;
      d.vz = (Math.random() - 0.35) * 2.2;
      d.mesh.scale.setScalar(0.65 + Math.random() * 0.95);
      spawned++;
    }
  }

  function addWallJellySplat(x, y, colorHex, scaleBoost) {
    if (splatTextures.length === 0) return;
    if (wallSplats.length >= 18) {
      var oldest = wallSplats.shift();
      splatsGroup.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }
    var tex = splatTextures[Math.floor(Math.random() * splatTextures.length)];
    var mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    var mesh = new THREE.Mesh(splatPlaneGeo, mat);
    var sc = (0.92 + Math.random() * 0.52) * (scaleBoost || 1.0);
    mesh.scale.set(sc, sc, 1);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(
      Math.max(-3.6, Math.min(3.6, x)),
      Math.max(-2.1, Math.min(2.1, y)),
      -0.72 + wallSplats.length * 0.001
    );
    splatsGroup.add(mesh);
    wallSplats.push({ mesh: mesh, life: 1.0 });
  }

  function addSlashFlash(x, y, ux, uy, colorHexStr) {
    slashFlashes.push({
      x: x,
      y: y,
      ux: ux,
      uy: uy,
      color: colorHexStr || "#ffffff",
      life: 1.0,
    });
  }

  function addPopupStamp(x, y, text, color, scale) {
    popupStamps.push({
      x: Math.max(150, Math.min(STAGE_W - 150, x)),
      y: Math.max(95, Math.min(STAGE_H - 80, y)),
      text: text,
      color: color || "#ff5238",
      scale: scale || 1.0,
      life: 1.0,
    });
  }

  function spawnPuffCloud(screenX, screenY, big) {
    var count = big ? 22 : 14;
    for (var i = 0; i < count; i++) {
      var a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      var spd = (big ? 165 : 115) * (0.4 + Math.random() * 0.8);
      puffClouds.push({
        x: screenX,
        y: screenY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 25,
        r: (big ? 36 : 26) + Math.random() * 24,
        color: i % 3 === 0 ? "#fde047" : i % 2 === 0 ? "#a855f7" : "#d8b4fe",
        life: 1.0,
      });
    }
  }

  function spawnConfettiBurst(count) {
    var cols = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#ff70a6"];
    for (var i = 0; i < count; i++) {
      confettiBits.push({
        x: STAGE_W * (0.15 + Math.random() * 0.7),
        y: STAGE_H * (0.15 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 220,
        vy: -110 - Math.random() * 160,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 7,
        size: 8 + Math.random() * 7,
        color: cols[i % cols.length],
        life: 1.5 + Math.random() * 0.9,
      });
    }
  }

  // ==================== REAL-TIME 3D MESH CLEAVING ====================
  var _projVec = new THREE.Vector3();
  function worldToScreen(pos) {
    _projVec.copy(pos).project(camera);
    return {
      x: (_projVec.x * 0.5 + 0.5) * STAGE_W,
      y: (-_projVec.y * 0.5 + 0.5) * STAGE_H,
      z: _projVec.z,
    };
  }

  function distToSegment2D(px, py, ax, ay, bx, by) {
    var vx = bx - ax;
    var vy = by - ay;
    var len2 = vx * vx + vy * vy;
    if (len2 < 1e-4) return Math.hypot(px - ax, py - ay);
    var t = ((px - ax) * vx + (py - ay) * vy) / len2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
  }

  function computeWorldSwipePlane(scr, ux, uy) {
    var ndcA = new THREE.Vector3(((scr.x - ux * 60) / STAGE_W) * 2 - 1, -((scr.y - uy * 60) / STAGE_H) * 2 + 1, scr.z);
    var ndcB = new THREE.Vector3(((scr.x + ux * 60) / STAGE_W) * 2 - 1, -((scr.y + uy * 60) / STAGE_H) * 2 + 1, scr.z);
    ndcA.unproject(camera);
    ndcB.unproject(camera);

    var worldSwipeDir = ndcB.sub(ndcA).normalize();
    var viewDir = new THREE.Vector3(0, 0, -1);
    var worldCutNormal = new THREE.Vector3().crossVectors(viewDir, worldSwipeDir).normalize();
    if (worldCutNormal.lengthSq() < 0.1) worldCutNormal.set(0, 1, 0);
    return { swipeDir: worldSwipeDir, cutNormal: worldCutNormal };
  }

  function spawnCleaved3DHalves(fruitKey, spinGroup, worldPos, baseVx, baseVy, scaleVal, worldSwipeDir, worldCutNormal, planeOffset) {
    var worldQuat = new THREE.Quaternion();
    spinGroup.getWorldQuaternion(worldQuat);
    var invQuat = worldQuat.clone().invert();
    var localNormal = worldCutNormal.clone().applyQuaternion(invQuat).normalize();
    var pPoint = new THREE.Vector3(0, 0, 0);
    if (planeOffset) pPoint.addScaledVector(localNormal, planeOffset);

    var baseGeo = Slicer.getWholeFruitGeometry(fruitKey);
    var sliced = Slicer.sliceFruitGeometry(baseGeo, pPoint, localNormal);
    if (!sliced) return;

    var mats = fruitMats[fruitKey];
    var halvesData = [
      { geo: sliced.posGeo, sign: 1 },
      { geo: sliced.negGeo, sign: -1 },
    ];

    for (var h = 0; h < 2; h++) {
      var hd = halvesData[h];
      if (planeOffset && h === 1) {
        // When shaving a chunk off the Giant Watermelon, only fling off the outer posGeo chunk!
        hd.geo.dispose();
        continue;
      }
      var mesh = new THREE.Mesh(hd.geo, mats);
      mesh.scale.setScalar(scaleVal);
      mesh.position.copy(worldPos).addScaledVector(worldCutNormal, hd.sign * 0.08 * scaleVal);
      mesh.quaternion.copy(worldQuat);
      entitiesGroup.add(mesh);

      var sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.scale.setScalar(0.62 * scaleVal);
      sh.position.set(mesh.position.x + 0.24, mesh.position.y - 0.26, -0.68);
      shadowsGroup.add(sh);

      fallingHalves.push({
        mesh: mesh,
        shadow: sh,
        vx: baseVx + worldCutNormal.x * hd.sign * 2.55,
        vy: Math.max(0.8, baseVy * 0.42) + worldCutNormal.y * hd.sign * 2.1 + 0.65,
        vz: hd.sign * 0.45,
        rx: worldSwipeDir.y * hd.sign * 3.6 + (Math.random() - 0.5) * 1.5,
        ry: hd.sign * 2.8,
        rz: -worldSwipeDir.x * hd.sign * 3.6,
      });
    }
  }

  function triggerMenuRingAction(rf, ux, uy, scr) {
    rf.sliced = true;
    var plane = computeWorldSwipePlane(scr, ux, uy);
    var fSpec = FRUITS[rf.fruitKey];

    spawnCleaved3DHalves(
      rf.fruitKey,
      rf.spinGroup,
      rf.root.position,
      0,
      1.6,
      rf.scaleVal,
      plane.swipeDir,
      plane.cutNormal,
      0
    );
    spawnJellyBurst(rf.root.position, fSpec.juiceColor, 20, 1.05);
    addWallJellySplat(rf.root.position.x, rf.root.position.y, fSpec.splatColor, 1.15);
    addSlashFlash(scr.x, scr.y, ux, uy, "#fff9db");
    Sound.slice(3);

    // Clear all menu ring fruits and transition smoothly after 0.42s!
    for (var i = 0; i < menuRingFruits.length; i++) {
      entitiesGroup.remove(menuRingFruits[i].root);
      shadowsGroup.remove(menuRingFruits[i].shadow);
    }
    menuRingFruits = [];

    state = "starting";
    stateTransitionTimer = 0.42;
    pendingAction = rf.actionId;
  }

  function finishGiantWatermelonExplosion(scr, ux, uy) {
    if (!giantState) return;
    var gPos = giantState.root.position.clone();
    var plane = computeWorldSwipePlane(scr, ux, uy);

    spawnCleaved3DHalves(
      "watermelon",
      giantState.spinGroup,
      gPos,
      0,
      2.2,
      giantState.scaleVal,
      plane.swipeDir,
      plane.cutNormal,
      0
    );
    spawnJellyBurst(gPos, FRUITS.watermelon.juiceColor, 36, 1.35);
    addWallJellySplat(gPos.x - 0.5, gPos.y + 0.2, FRUITS.watermelon.splatColor, 1.55);
    addWallJellySplat(gPos.x + 0.5, gPos.y - 0.2, FRUITS.watermelon.splatColor, 1.45);
    spawnConfettiBurst(34);

    entitiesGroup.remove(giantState.root);
    shadowsGroup.remove(giantState.shadow);
    giantState = null;

    hitStopTimer = 0.065;
    camShake = 0.14;
    Sound.giantExplode();
    addScore(20);
    addPopupStamp(scr.x, scr.y - 30, "💥 巨型大西瓜爆裂！+20", "#ff2e4c", 1.32);
    recordFruitSliced("watermelon", scr.x, scr.y);
    syncPowerupOverlays();
  }

  function processBladeSegment(x0, y0, x1, y1, overallDx, overallDy) {
    var segLen = Math.hypot(x1 - x0, y1 - y0);
    if (segLen < 2) return;

    var cutDx = Math.hypot(overallDx, overallDy) >= 14 ? overallDx : x1 - x0;
    var cutDy = Math.hypot(overallDx, overallDy) >= 14 ? overallDy : y1 - y0;
    var cLen = Math.hypot(cutDx, cutDy) || 1;
    var ux = cutDx / cLen;
    var uy = cutDy / cLen;

    // 1. Check Home / Summary 3D Ring Fruits!
    if (state === "home" || state === "over") {
      for (var m = 0; m < menuRingFruits.length; m++) {
        var rf = menuRingFruits[m];
        if (rf.sliced) continue;
        var mScr = worldToScreen(rf.root.position);
        if (distToSegment2D(mScr.x, mScr.y, x0, y0, x1, y1) <= 108) {
          triggerMenuRingAction(rf, ux, uy, mScr);
          return;
        }
      }
      return;
    }

    if (state !== "playing") return;

    // 2. Check Giant 10-Slice Boss Watermelon!
    if (giantState && giantState.hitCooldown <= 0) {
      var gScr = worldToScreen(giantState.root.position);
      if (distToSegment2D(gScr.x, gScr.y, x0, y0, x1, y1) <= 185) {
        giantState.hits++;
        giantState.hitCooldown = 0.085;
        giantState.root.scale.setScalar(1.1);

        var gPlane = computeWorldSwipePlane(gScr, ux, uy);
        giantState.lastCutNormal.copy(gPlane.cutNormal);
        addSlashFlash(gScr.x + (Math.random() - 0.5) * 50, gScr.y + (Math.random() - 0.5) * 50, ux, uy, "#fff0f3");

        if (giantState.hits >= giantState.maxHits) {
          finishGiantWatermelonExplosion(gScr, ux, uy);
        } else {
          // Shave a flying 3D watermelon chunk off the outer edge!
          spawnCleaved3DHalves(
            "watermelon",
            giantState.spinGroup,
            giantState.root.position,
            (Math.random() - 0.5) * 2,
            2.4,
            0.95,
            gPlane.swipeDir,
            gPlane.cutNormal,
            0.38
          );
          spawnJellyBurst(giantState.root.position, FRUITS.watermelon.juiceColor, 12, 1.15);
          addWallJellySplat(
            giantState.root.position.x + (Math.random() - 0.5) * 1.4,
            giantState.root.position.y + (Math.random() - 0.5) * 1.1,
            FRUITS.watermelon.splatColor,
            0.95
          );
          camShake = 0.06;
          Sound.slice(giantState.hits);
          addScore(3);
          addPopupStamp(
            gScr.x + (Math.random() - 0.5) * 90,
            gScr.y - 65,
            giantState.hits + " 连斩！+3",
            "#ff3654",
            1.08
          );
          syncPowerupOverlays();
        }
      }
    }

    // 3. Check Tossed 3D Clay Fruits & Playful Puff-Bombs!
    for (var i = activeFruits.length - 1; i >= 0; i--) {
      var af = activeFruits[i];
      if (af.sliced) continue;
      var scr = worldToScreen(af.root.position);
      var hitPx = af.hitRadiusWorld * 116;

      if (distToSegment2D(scr.x, scr.y, x0, y0, x1, y1) <= hitPx) {
        af.sliced = true;
        var wPos = af.root.position.clone();
        entitiesGroup.remove(af.root);
        shadowsGroup.remove(af.shadow);
        activeFruits.splice(i, 1);

        if (af.kind === "bomb") {
          // Playful Goofy Purple Pepper Puff-Bomb!
          comboChain.count = 0;
          camShake = 0.14;
          if (currentMode === "classic") {
            Sound.puffBomb(true);
            spawnPuffCloud(scr.x, scr.y, true);
            addPopupStamp(scr.x, scr.y - 24, "💨 噗——阿嚏！呛到啦！", "#9333ea", 1.25);
            state = "ending";
            stateTransitionTimer = 0.9;
            pendingAction = "bombOver";
            return;
          } else {
            Sound.puffBomb(false);
            spawnPuffCloud(scr.x, scr.y, false);
            addScore(-10);
            addPopupStamp(scr.x, scr.y - 24, "💨 调皮胡椒噗噗果 -10", "#9333ea", 1.12);
            continue;
          }
        }

        // Normal or Special 3D Clay Fruit!
        var fSpec = FRUITS[af.fruitKey] || FRUITS.watermelon;
        var plane = computeWorldSwipePlane(scr, ux, uy);

        spawnCleaved3DHalves(
          af.fruitKey,
          af.spinGroup,
          wPos,
          af.vx,
          af.vy,
          af.scaleVal,
          plane.swipeDir,
          plane.cutNormal,
          0
        );
        spawnJellyBurst(wPos, fSpec.juiceColor, 18, 1.0);
        addWallJellySplat(wPos.x, wPos.y, fSpec.splatColor, 1.0);
        addSlashFlash(scr.x, scr.y, ux, uy, "#ffffff");

        // Update swipe combo chain
        comboChain.count++;
        comboChain.timer = 0.24;
        comboChain.lastX = scr.x;
        comboChain.lastY = scr.y;
        if (comboChain.count > maxComboThisRound) {
          maxComboThisRound = comboChain.count;
        }

        Sound.slice(comboChain.count - 1);
        hitStopTimer = comboChain.count >= 3 ? 0.045 : 0.022;
        camShake = comboChain.count >= 3 ? 0.065 : 0.03;

        addScore(fSpec.points || 1);
        recordFruitSliced(af.fruitKey, scr.x, scr.y);

        // Special Power-up Triggers!
        if (fSpec.special === "ice") {
          freezeTimer = 5.2;
          Sound.freezeActivate();
          addPopupStamp(scr.x, scr.y - 32, "❄️ 冰冻慢放 +3！时间暂停！", "#0ea5e9", 1.18);
          syncPowerupOverlays();
          syncHud();
        } else if (fSpec.special === "frenzy") {
          frenzyTimer = 4.4;
          frenzySpawnTick = 0.05;
          Sound.frenzyActivate();
          addPopupStamp(scr.x, scr.y - 32, "🌈 彩虹水果喷泉开启！", "#ec4899", 1.18);
          syncPowerupOverlays();
        }
      }
    }
  }

  function flushComboChain() {
    if (comboChain.count >= 3) {
      var bonus = comboChain.count;
      Sound.comboBlitz(bonus);
      addScore(bonus);
      var label =
        bonus >= 5
          ? "🔥 " + bonus + " 连切无双！+" + bonus
          : "⚡ " + bonus + " 连切暴击！+" + bonus;
      addPopupStamp(comboChain.lastX, comboChain.lastY - 38, label, "#f59e0b", 1.24);
    }
    comboChain.count = 0;
    comboChain.timer = 0;
  }

  // ==================== UNIFIED MULTI-TOUCH / POINTER / MOUSE INPUT ====================
  // Supports multi-finger slicing on iPad ("双指二刀流") and prevents a thumb resting on the screen edge from locking out slicing!
  var activePointers = {};

  function getOrCreateBladeTrail(id) {
    var key = String(id);
    for (var i = 0; i < bladeTrails.length; i++) {
      if (bladeTrails[i].id === key && bladeTrails[i].active) return bladeTrails[i];
    }
    var tr = { id: key, active: true, pts: [] };
    bladeTrails.push(tr);
    return tr;
  }

  function pushTrailPoint(id, x, y) {
    var tr = getOrCreateBladeTrail(id);
    tr.pts.push({ x: x, y: y, life: 1.0 });
    if (tr.pts.length > 20) tr.pts.shift();
  }

  function toLogicalPoint(ev) {
    var rect = glCanvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / (rect.width || 1)) * STAGE_W,
      y: ((ev.clientY - rect.top) / (rect.height || 1)) * STAGE_H,
    };
  }

  function onGestureDown(ev, id) {
    if (paused) return false;
    var key = String(id);
    if (Object.keys(activePointers).length >= 4 && !activePointers[key]) return false;
    Sound.unlock();
    var p = toLogicalPoint(ev);

    // In 3D Fruit Encyclopedia mode, dragging on the left 3D podium rotates the 3D fruit 360°!
    if (state === "book") {
      if (p.x > STAGE_W * 0.5 || p.y < STAGE_H * 0.09 || p.y > STAGE_H * 0.82) return false;
      activePointers[key] = {
        startX: p.x,
        startY: p.y,
        x: p.x,
        y: p.y,
        movedDist: 0,
        isBookDrag: true,
        history: [{ x: p.x, y: p.y, t: performance.now() }],
      };
      bookState.dragging = true;
      bookState.velY = 0;
      return true;
    }

    activePointers[key] = {
      startX: p.x,
      startY: p.y,
      x: p.x,
      y: p.y,
      movedDist: 0,
      isBookDrag: false,
      history: [{ x: p.x, y: p.y, t: performance.now() }],
    };
    pushTrailPoint(key, p.x, p.y);
    return true;
  }

  function onGestureMove(ev, id) {
    var key = String(id);
    var ptr = activePointers[key];
    if (!ptr || paused) return false;
    var p = toLogicalPoint(ev);
    var dist = Math.hypot(p.x - ptr.x, p.y - ptr.y);
    if (dist < 2) return true;

    ptr.movedDist += dist;

    if (ptr.isBookDrag || state === "book") {
      var dx = p.x - ptr.x;
      var dy = p.y - ptr.y;
      bookState.rotY += dx * 0.011;
      bookState.rotX = Math.max(-0.82, Math.min(0.82, bookState.rotX + dy * 0.009));
      bookState.velY = Math.max(-3.5, Math.min(3.5, dx * 0.06));
      ptr.x = p.x;
      ptr.y = p.y;
      return true;
    }

    var now = performance.now();
    ptr.history.push({ x: p.x, y: p.y, t: now });
    while (ptr.history.length > 8 && now - ptr.history[0].t > 90) {
      ptr.history.shift();
    }
    var anchor = ptr.history[0];
    var overallDx = p.x - anchor.x;
    var overallDy = p.y - anchor.y;

    if (dist > 16) {
      Sound.whoosh(dist / 36);
    }

    pushTrailPoint(key, p.x, p.y);
    processBladeSegment(ptr.x, ptr.y, p.x, p.y, overallDx, overallDy);
    ptr.x = p.x;
    ptr.y = p.y;
    return true;
  }

  function onGestureUp(id) {
    Sound.unlock(); // iOS 12 Safari reliably resumes WebAudio on touchend/pointerup
    if (id === undefined) {
      activePointers = {};
      bookState.dragging = false;
      for (var t = 0; t < bladeTrails.length; t++) bladeTrails[t].active = false;
      comboChain.count = 0;
      comboChain.timer = 0;
      return;
    }
    var key = String(id);
    var ptr = activePointers[key];
    if (!ptr) return;

    if (ptr.isBookDrag) {
      bookState.dragging = false;
      if (ptr.movedDist < 14 && state === "book" && bookState.root) {
        var bScr = worldToScreen(bookState.root.position);
        if (Math.hypot(ptr.startX - bScr.x, ptr.startY - bScr.y) <= 175) {
          toggleBookFruitCut(true);
        }
      }
      delete activePointers[key];
      return;
    }

    // Accessibility & young-kid tap support: tapping a 3D menu ring fruit slices it cleanly!
    if (ptr.movedDist < 12 && (state === "home" || state === "over")) {
      var tx = ptr.startX;
      var ty = ptr.startY;
      pushTrailPoint(key + "_tap", tx - 55, ty + 42);
      pushTrailPoint(key + "_tap", tx + 55, ty - 42);
      for (var k = 0; k < bladeTrails.length; k++) {
        if (bladeTrails[k].id === key + "_tap") bladeTrails[k].active = false;
      }
      processBladeSegment(tx - 55, ty + 42, tx + 55, ty - 42, 110, -84);
    }

    delete activePointers[key];
    for (var i = 0; i < bladeTrails.length; i++) {
      if (bladeTrails[i].id === key) bladeTrails[i].active = false;
    }

    if (Object.keys(activePointers).length === 0) {
      if (comboChain.count >= 3) {
        flushComboChain();
      } else {
        comboChain.count = 0;
        comboChain.timer = 0;
      }
    }
  }

  if (window.PointerEvent) {
    glCanvas.addEventListener("pointerdown", function (ev) {
      if (ev.button !== undefined && ev.button !== 0 && ev.button !== -1) return;
      if (onGestureDown(ev, ev.pointerId)) {
        if (ev.cancelable) ev.preventDefault();
        if (glCanvas.setPointerCapture) {
          try {
            glCanvas.setPointerCapture(ev.pointerId);
          } catch (e) {
            // Ignore Safari capture error
          }
        }
      }
    });
    glCanvas.addEventListener("pointermove", function (ev) {
      if (!activePointers[String(ev.pointerId)]) return;
      if (ev.getCoalescedEvents) {
        var list = ev.getCoalescedEvents();
        for (var i = 0; i < list.length; i++) onGestureMove(list[i], ev.pointerId);
      } else {
        onGestureMove(ev, ev.pointerId);
      }
      if (ev.cancelable) ev.preventDefault();
    });
    window.addEventListener("pointerup", function (ev) {
      onGestureUp(ev.pointerId);
    });
    window.addEventListener("pointercancel", function (ev) {
      onGestureUp(ev.pointerId);
    });
    glCanvas.addEventListener(
      "touchmove",
      function (ev) {
        if (ev.cancelable) ev.preventDefault();
      },
      { passive: false }
    );
  } else {
    glCanvas.addEventListener(
      "touchstart",
      function (ev) {
        var handled = false;
        for (var i = 0; i < ev.changedTouches.length; i++) {
          var t = ev.changedTouches[i];
          if (onGestureDown(t, t.identifier)) handled = true;
        }
        if (handled && ev.cancelable) ev.preventDefault();
      },
      { passive: false }
    );
    window.addEventListener(
      "touchmove",
      function (ev) {
        var handled = false;
        for (var i = 0; i < ev.changedTouches.length; i++) {
          var t = ev.changedTouches[i];
          if (onGestureMove(t, t.identifier)) handled = true;
        }
        if (handled && ev.cancelable) ev.preventDefault();
      },
      { passive: false }
    );
    ["touchend", "touchcancel"].forEach(function (evName) {
      window.addEventListener(
        evName,
        function (ev) {
          for (var i = 0; i < ev.changedTouches.length; i++) {
            onGestureUp(ev.changedTouches[i].identifier);
          }
        },
        { passive: false }
      );
    });
    glCanvas.addEventListener("mousedown", function (ev) {
      if (ev.button === 0 && onGestureDown(ev, "mouse")) ev.preventDefault();
    });
    window.addEventListener("mousemove", function (ev) {
      onGestureMove(ev, "mouse");
    });
    window.addEventListener("mouseup", function () {
      onGestureUp("mouse");
    });
  }

  // ==================== UI BUTTONS ====================
  function syncSoundUI() {
    var on = Sound.isEnabled();
    if (homeSoundBtn) homeSoundBtn.textContent = on ? "🔊" : "🔇";
    if (bookSoundBtn) bookSoundBtn.textContent = on ? "🔊" : "🔇";
    if (soundToggleBtn) soundToggleBtn.textContent = on ? "声音：开 🔊" : "声音：关 🔇";
  }

  function flipSoundToggle() {
    Sound.setEnabled(!Sound.isEnabled());
    save.sound = Sound.isEnabled();
    persistSave();
    syncSoundUI();
    if (Sound.isEnabled()) Sound.unlock();
  }

  function togglePause(force) {
    if (state !== "playing") return;
    var next = force !== undefined ? force : !paused;
    paused = next;
    if (paused) {
      onGestureUp();
      pauseOverlayEl.hidden = false;
    } else {
      pauseOverlayEl.hidden = true;
    }
  }

  pauseBtn.addEventListener("click", function () {
    Sound.unlock();
    togglePause(true);
  });
  resumeBtn.addEventListener("click", function () {
    togglePause(false);
  });
  restartBtn.addEventListener("click", function () {
    Sound.unlock();
    startRound(currentMode);
  });
  backHomeBtn.addEventListener("click", function () {
    Sound.unlock();
    enterHomeState();
  });
  homeSoundBtn.addEventListener("click", flipSoundToggle);
  soundToggleBtn.addEventListener("click", flipSoundToggle);
  if (bookSoundBtn) bookSoundBtn.addEventListener("click", flipSoundToggle);

  if (homeBookBtn) {
    homeBookBtn.addEventListener("click", function () {
      Sound.unlock();
      Sound.bookTap(true);
      enterBookState("home", bookState.selectedKey);
    });
  }
  if (overBookBtn) {
    overBookBtn.addEventListener("click", function () {
      Sound.unlock();
      Sound.bookTap(true);
      var pick = roundNewUnlocks.length > 0 ? roundNewUnlocks[0] : bookState.selectedKey;
      enterBookState("over", pick);
    });
  }
  if (bookBackBtn) {
    bookBackBtn.addEventListener("click", function () {
      Sound.bookTap(false);
      leaveBookState();
    });
  }
  if (bookSliceToggleBtn) {
    bookSliceToggleBtn.addEventListener("click", function () {
      toggleBookFruitCut(true);
    });
  }
  if (bookSpeakEnBtn) {
    bookSpeakEnBtn.addEventListener("click", function () {
      var entry = Catalog.ENTRIES[bookState.selectedKey];
      if (!entry) return;
      Sound.bookTap(true);
      Sound.speak(entry.en, "en-US");
    });
  }
  if (bookSpeakZhBtn) {
    bookSpeakZhBtn.addEventListener("click", function () {
      var cn = Catalog.nameOf(bookState.selectedKey);
      if (!cn) return;
      Sound.bookTap(true);
      pulseCharUnits();
      Sound.speak(cn + "，" + cn, "zh-CN");
    });
  }
  if (bookSpeakRhymeBtn) {
    bookSpeakRhymeBtn.addEventListener("click", function () {
      var entry = Catalog.ENTRIES[bookState.selectedKey];
      if (!entry) return;
      Sound.bookTap(true);
      Sound.speak(entry.rhyme.join(""), "zh-CN");
    });
  }

  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (state === "playing") {
        togglePause();
      } else if (state === "book") {
        leaveBookState();
      }
    }
  });

  // ==================== SIMULATION UPDATE ====================
  function updateSimulation(rawDt, timeSec) {
    var dt = rawDt;
    if (hitStopTimer > 0) {
      hitStopTimer -= rawDt;
      dt *= 0.14;
    }

    if (scorePopTimer > 0) {
      scorePopTimer -= rawDt;
      if (scorePopTimer <= 0) scoreValEl.classList.remove("is-pop");
    }

    if (comboChain.timer > 0) {
      comboChain.timer -= rawDt;
      if (comboChain.timer <= 0) flushComboChain();
    }

    // State Transitions (after slicing a 3D Menu Fruit or Puff-Bomb)
    if (state === "starting") {
      stateTransitionTimer -= rawDt;
      if (stateTransitionTimer <= 0) {
        if (pendingAction && pendingAction.indexOf("mode:") === 0) {
          startRound(pendingAction.split(":")[1]);
        } else if (pendingAction === "replay") {
          startRound(currentMode);
        } else {
          enterHomeState();
        }
        pendingAction = null;
      }
    } else if (state === "ending") {
      stateTransitionTimer -= rawDt;
      if (stateTransitionTimer <= 0) {
        enterGameOverState(pendingAction === "bombOver" ? "噗——被调皮胡椒球呛到啦！" : "三颗爱心用完啦！");
        pendingAction = null;
      }
    }

    // Rotate 3D Menu Ring Fruits gently on Home & Game Over screens
    for (var m = 0; m < menuRingFruits.length; m++) {
      var rf = menuRingFruits[m];
      rf.spinGroup.rotation.y += rawDt * 1.15;
      rf.spinGroup.rotation.x = 0.28 + Math.sin(timeSec * 1.8 + m) * 0.12;
      rf.ringAngle += rawDt * 0.65;
      var bob = Math.sin(timeSec * 2.4 + m * 1.3) * 0.08;
      rf.root.position.y = (state === "home" ? (m === 1 ? -0.42 : -0.48) : -1.24) + bob;
      rf.shadow.position.y = rf.root.position.y - 0.24;
    }

    // Update 3D Encyclopedia Showcase Fruit (smooth drag inertia + gentle turntable + spring scale)
    if (state === "book" && bookState.pivot && bookState.root) {
      bookState.ringAngle += rawDt * 0.42;
      bookState.popScale += (1.0 - bookState.popScale) * Math.min(1, rawDt * 12);
      if (!bookState.dragging) {
        var targetSpin = bookState.isCut ? Math.sin(timeSec * 1.15) * 0.22 : 0.62;
        bookState.velY += (targetSpin - bookState.velY) * Math.min(1, rawDt * 4.5);
        bookState.rotY += bookState.velY * rawDt;
        if (bookState.isCut) {
          // Gently sway around front view when hands-off so both peel and cross-section stay readable
          bookState.rotY *= 1 - Math.min(0.5, rawDt * 0.4);
        }
      }
      bookState.pivot.rotation.set(bookState.rotX, bookState.rotY, 0);
      bookState.pivot.scale.setScalar(bookState.baseScale * bookState.popScale);
      var bookBob = Math.sin(timeSec * 2.1) * 0.05;
      bookState.root.position.y = 0.27 + bookBob;
      if (bookState.shadow) {
        bookState.shadow.position.y = bookState.root.position.y - 0.34;
      }
    }

    // Active Gameplay Timers & Wave Spawning
    var fruitTimeScale = freezeTimer > 0 ? 0.44 : 1.0;
    var fDt = dt * fruitTimeScale;

    if (state === "playing") {
      if (freezeTimer > 0) {
        freezeTimer = Math.max(0, freezeTimer - rawDt);
        if (Math.random() < 0.45) {
          snowFlakes.push({
            x: Math.random() * STAGE_W,
            y: -12,
            vy: 65 + Math.random() * 65,
            vx: (Math.random() - 0.5) * 35,
            r: 3 + Math.random() * 4,
            life: 1.0,
          });
        }
        if (freezeTimer === 0) {
          syncPowerupOverlays();
          syncHud();
        }
      }

      if (frenzyTimer > 0) {
        frenzyTimer = Math.max(0, frenzyTimer - rawDt);
        frenzySpawnTick -= rawDt;
        if (frenzySpawnTick <= 0 && activeFruits.length < 11) {
          spawnFrenzySideFruit(Math.random() < 0.5);
          frenzySpawnTick = 0.24;
        }
        if (frenzyTimer === 0) syncPowerupOverlays();
      }

      // Mode clock & Giant Boss triggers
      if (currentMode === "arcade" || currentMode === "zen") {
        if (freezeTimer <= 0 && timeLeft > 0) {
          var prevCeil = Math.ceil(timeLeft);
          timeLeft = Math.max(0, timeLeft - rawDt);
          if (Math.ceil(timeLeft) !== prevCeil) syncHud();
        }

        // Mid-round Giant Watermelon surprise!
        var midTriggerSec = currentMode === "arcade" ? 22 : 42;
        if (!midGiantTriggered && timeLeft <= midTriggerSec && timeLeft > 6 && !giantState) {
          midGiantTriggered = true;
          spawnGiantWatermelon();
        }

        // End-of-timer Finale Giant Watermelon Blitz before finishing!
        if (timeLeft <= 0) {
          if (!finaleGiantDone) {
            finaleGiantDone = true;
            if (!giantState) {
              spawnGiantWatermelon();
            }
          } else if (!giantState && activeFruits.length === 0 && fallingHalves.length === 0) {
            enterGameOverState("时间到！刀法太帅啦！");
          }
        }
      } else if (currentMode === "classic") {
        if (score >= nextClassicGiantAt && !giantState) {
          nextClassicGiantAt += 55;
          spawnGiantWatermelon();
        }
      }

      // Spawn normal waves while timer > 0 (or in Classic) and no Giant Boss is occupying center stage
      var canSpawnWaves = (currentMode === "classic" || timeLeft > 1.2) && !giantState && frenzyTimer <= 0;
      if (canSpawnWaves && activeFruits.length === 0) {
        waveCooldown -= rawDt;
        if (waveCooldown <= 0) {
          spawnWave();
          waveCooldown = 0.55;
        }
      }
    }

    // Update Giant 10-Slice Boss Watermelon
    if (giantState) {
      if (giantState.hitCooldown > 0) giantState.hitCooldown -= rawDt;
      giantState.root.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, rawDt * 12));
      giantState.spinGroup.rotation.y += rawDt * 1.45;
      giantState.spinGroup.rotation.z = Math.sin(timeSec * 4.5) * 0.14;

      if (giantState.phase === "rising") {
        giantState.vy -= 10.5 * rawDt;
        giantState.root.position.y += giantState.vy * rawDt;
        if (giantState.root.position.y >= 0.18 || giantState.vy <= 0) {
          giantState.phase = "hover";
        }
      } else {
        giantState.hoverTimer -= rawDt;
        giantState.root.position.y = 0.18 + Math.sin(timeSec * 5.0) * 0.12;
        if (giantState.hoverTimer <= 0) {
          if (giantState.hits > 0) {
            var gs = worldToScreen(giantState.root.position);
            finishGiantWatermelonExplosion(gs, 1, -0.3);
          } else {
            entitiesGroup.remove(giantState.root);
            shadowsGroup.remove(giantState.shadow);
            giantState = null;
            syncPowerupOverlays();
          }
        }
      }
      if (giantState) {
        giantState.shadow.position.set(giantState.root.position.x + 0.28, giantState.root.position.y - 0.28, -0.68);
      }
    }

    // Update Active Tossed 3D Fruits & Puff-Bombs
    for (var i = activeFruits.length - 1; i >= 0; i--) {
      var af = activeFruits[i];
      var prevVy = af.vy;
      af.vy -= 6.55 * fDt;
      if (prevVy > 0 && af.vy <= 0) af.peakReached = true;

      af.root.position.x += af.vx * fDt;
      af.root.position.y += af.vy * fDt;
      af.spinGroup.rotation.x += af.rotVel.x * fDt;
      af.spinGroup.rotation.y += af.rotVel.y * fDt;
      af.spinGroup.rotation.z += af.rotVel.z * fDt;

      af.shadow.position.set(af.root.position.x + 0.24, af.root.position.y - 0.26, -0.68);

      if (af.root.position.y < -3.65 && af.vy < 0) {
        var droppedScr = worldToScreen(af.root.position);
        entitiesGroup.remove(af.root);
        shadowsGroup.remove(af.shadow);
        activeFruits.splice(i, 1);

        // Classic Mode missed-fruit penalty (only if fruit actually entered screen & wasn't a bomb!)
        if (state === "playing" && currentMode === "classic" && af.kind === "fruit" && af.peakReached) {
          lives = Math.max(0, lives - 1);
          Sound.heartLost();
          missMarks.push({
            x: Math.max(80, Math.min(STAGE_W - 80, droppedScr.x)),
            y: STAGE_H - 48,
            life: 1.0,
          });
          syncHud();
          if (lives <= 0) {
            state = "ending";
            stateTransitionTimer = 0.65;
            pendingAction = "heartsOut";
          }
        }
      }
    }

    // Update Falling Cleaved 3D Fruit Halves & Chunks
    for (var h = fallingHalves.length - 1; h >= 0; h--) {
      var fh = fallingHalves[h];
      fh.vy -= 9.4 * dt;
      fh.mesh.position.x += fh.vx * dt;
      fh.mesh.position.y += fh.vy * dt;
      fh.mesh.position.z += fh.vz * dt;
      fh.mesh.rotation.x += fh.rx * dt;
      fh.mesh.rotation.y += fh.ry * dt;
      fh.mesh.rotation.z += fh.rz * dt;
      fh.shadow.position.set(fh.mesh.position.x + 0.24, fh.mesh.position.y - 0.26, -0.68);

      if (fh.mesh.position.y < -3.9) {
        entitiesGroup.remove(fh.mesh);
        shadowsGroup.remove(fh.shadow);
        if (fh.mesh.geometry) fh.mesh.geometry.dispose();
        fallingHalves.splice(h, 1);
      }
    }

    // Update Pooled 3D Glossy Jelly Droplets
    for (var di2 = 0; di2 < dropPool.length; di2++) {
      var dp = dropPool[di2];
      if (!dp.active) continue;
      dp.vy -= 10.2 * dt;
      dp.mesh.position.x += dp.vx * dt;
      dp.mesh.position.y += dp.vy * dt;
      dp.mesh.position.z += dp.vz * dt;
      dp.life -= dt * 1.5;
      if (dp.life <= 0 || dp.mesh.position.y < -3.8) {
        dp.active = false;
        dp.mesh.visible = false;
      }
    }

    // Fade Wall Jelly Splatters slowly over ~7 seconds
    for (var sIdx = wallSplats.length - 1; sIdx >= 0; sIdx--) {
      var ws = wallSplats[sIdx];
      ws.life -= rawDt * 0.14;
      if (ws.life <= 0) {
        splatsGroup.remove(ws.mesh);
        ws.mesh.material.dispose();
        wallSplats.splice(sIdx, 1);
      } else if (ws.life < 0.35) {
        ws.mesh.material.opacity = (ws.life / 0.35) * 0.86;
      }
    }

    // Subtle Camera Shake
    if (camShake > 0) {
      camShake = Math.max(0, camShake - rawDt * 0.55);
      camera.position.set(
        CAM_BASE.x + (Math.random() - 0.5) * camShake,
        CAM_BASE.y + (Math.random() - 0.5) * camShake,
        CAM_BASE.z
      );
    } else {
      camera.position.copy(CAM_BASE);
    }
  }

  // ==================== 2D OVERLAY RENDERER (RINGS, BLADE, COMBOS, SPARKS) ====================
  function render2DFx(dt, timeSec) {
    fxCtx.clearRect(0, 0, STAGE_W, STAGE_H);

    // 0. Hand-Crafted Clay Showcase Pedestal Ring in 3D Fruit Encyclopedia Mode
    if (state === "book" && bookState.root) {
      var bPos = worldToScreen(bookState.root.position);
      var bEntry = Catalog.ENTRIES[bookState.selectedKey];
      var bCol = (bEntry && bEntry.color) || "#ff9419";
      var bR = bookState.isCut ? 174 : 152;

      fxCtx.save();
      fxCtx.translate(bPos.x, bPos.y);
      fxCtx.beginPath();
      fxCtx.arc(0, 0, bR + 8, 0, Math.PI * 2);
      fxCtx.fillStyle = "rgba(46, 20, 6, 0.16)";
      fxCtx.fill();

      fxCtx.save();
      fxCtx.rotate(bookState.ringAngle);
      fxCtx.beginPath();
      fxCtx.arc(0, 0, bR, 0, Math.PI * 2);
      fxCtx.lineWidth = 6;
      fxCtx.setLineDash([18, 13]);
      fxCtx.strokeStyle = bCol;
      fxCtx.stroke();
      fxCtx.restore();

      var hintStr = bookState.isCut ? "👆 拖动可360°观察果皮与果肉" : "👆 手指拖动360°旋转 · 点一点切开";
      fxCtx.font = '800 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 4.5;
      fxCtx.strokeStyle = "rgba(46, 20, 6, 0.78)";
      fxCtx.strokeText(hintStr, 0, bR + 30);
      fxCtx.fillStyle = "#fff8ec";
      fxCtx.fillText(hintStr, 0, bR + 30);
      fxCtx.restore();
    }

    // 1. Hand-Crafted Clay Dojo Rings around Home / Game Over 3D Fruits!
    for (var m = 0; m < menuRingFruits.length; m++) {
      var rf = menuRingFruits[m];
      var sc = worldToScreen(rf.root.position);
      var ringR = state === "home" ? 118 : 104;

      fxCtx.save();
      fxCtx.translate(sc.x, sc.y);

      // Soft warm backing halo
      fxCtx.beginPath();
      fxCtx.arc(0, 0, ringR + 10, 0, Math.PI * 2);
      fxCtx.fillStyle = "rgba(42, 18, 6, 0.20)";
      fxCtx.fill();

      // Rotating dashed clay-paint ring
      fxCtx.save();
      fxCtx.rotate(rf.ringAngle);
      fxCtx.beginPath();
      fxCtx.arc(0, 0, ringR, 0, Math.PI * 2);
      fxCtx.lineWidth = 8;
      fxCtx.setLineDash([22, 14]);
      fxCtx.strokeStyle = rf.ringColor;
      fxCtx.stroke();

      fxCtx.beginPath();
      fxCtx.arc(0, 0, ringR - 9, 0, Math.PI * 2);
      fxCtx.setLineDash([]);
      fxCtx.lineWidth = 2.5;
      fxCtx.strokeStyle = "rgba(255, 250, 240, 0.72)";
      fxCtx.stroke();
      fxCtx.restore();

      // Mode title pill right below the ring
      var pillY = ringR + 28;
      fxCtx.font = '900 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 6;
      fxCtx.strokeStyle = "rgba(46, 20, 6, 0.78)";
      fxCtx.strokeText(rf.ringTitle, 0, pillY);
      fxCtx.fillStyle = "#fffaf0";
      fxCtx.fillText(rf.ringTitle, 0, pillY);

      fxCtx.font = '700 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      fxCtx.lineWidth = 4;
      fxCtx.strokeText(rf.ringSub, 0, pillY + 22);
      fxCtx.fillStyle = "#ffe6be";
      fxCtx.fillText(rf.ringSub, 0, pillY + 22);

      if (rf.badgeText) {
        fxCtx.font = '800 13px "PingFang SC", "Microsoft YaHei", sans-serif';
        var bw = Math.max(68, fxCtx.measureText(rf.badgeText).width + 20);
        fxCtx.fillStyle = rf.ringColor;
        fxCtx.beginPath();
        fxCtx.arc(-bw * 0.5 + 11, -ringR - 6, 11, Math.PI * 0.5, Math.PI * 1.5);
        fxCtx.arc(bw * 0.5 - 11, -ringR - 6, 11, -Math.PI * 0.5, Math.PI * 0.5);
        fxCtx.closePath();
        fxCtx.fill();
        fxCtx.fillStyle = "#fff";
        fxCtx.fillText(rf.badgeText, 0, -ringR - 1);
      }

      fxCtx.restore();
    }

    // 2. Sizzling Fuse Sparks on Active Puff-Bombs
    for (var bi = 0; bi < activeFruits.length; bi++) {
      var bf = activeFruits[bi];
      if (bf.kind !== "bomb") continue;
      var bScr = worldToScreen(bf.root.position);
      fxCtx.save();
      // Subtle pulsing purple warning halo
      fxCtx.beginPath();
      fxCtx.arc(bScr.x, bScr.y, 76 + Math.sin(timeSec * 12) * 6, 0, Math.PI * 2);
      fxCtx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      fxCtx.lineWidth = 4;
      fxCtx.stroke();

      // Fuse sparks at top
      for (var sp = 0; sp < 4; sp++) {
        var sa = timeSec * 15 + sp * 1.6;
        var sx = bScr.x + Math.cos(sa) * (10 + sp * 4);
        var sy = bScr.y - 68 + Math.sin(sa * 1.3) * 8;
        fxCtx.fillStyle = sp % 2 === 0 ? "#fde047" : "#fb923c";
        fxCtx.beginPath();
        fxCtx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    // 3. Freeze Snowflakes & Confetti
    for (var sf = snowFlakes.length - 1; sf >= 0; sf--) {
      var fl = snowFlakes[sf];
      fl.x += fl.vx * dt;
      fl.y += fl.vy * dt;
      fl.life -= dt * 0.25;
      if (fl.life <= 0 || fl.y > STAGE_H + 15) {
        snowFlakes.splice(sf, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = Math.min(0.85, fl.life);
      fxCtx.fillStyle = "#e0f7ff";
      fxCtx.beginPath();
      fxCtx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    for (var ci = confettiBits.length - 1; ci >= 0; ci--) {
      var cb = confettiBits[ci];
      cb.vy += 240 * dt;
      cb.x += cb.vx * dt;
      cb.y += cb.vy * dt;
      cb.rot += cb.vRot * dt;
      cb.life -= dt * 0.7;
      if (cb.life <= 0 || cb.y > STAGE_H + 25) {
        confettiBits.splice(ci, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.translate(cb.x, cb.y);
      fxCtx.rotate(cb.rot);
      fxCtx.globalAlpha = Math.min(1, cb.life);
      fxCtx.fillStyle = cb.color;
      fxCtx.fillRect(-cb.size * 0.5, -cb.size * 0.3, cb.size, cb.size * 0.6);
      fxCtx.restore();
    }

    // 4. Goofy Purple Pepper Clouds
    for (var pc = puffClouds.length - 1; pc >= 0; pc--) {
      var cl = puffClouds[pc];
      cl.x += cl.vx * dt;
      cl.y += cl.vy * dt;
      cl.vx *= 0.94;
      cl.vy *= 0.94;
      cl.life -= dt * 1.25;
      if (cl.life <= 0) {
        puffClouds.splice(pc, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = Math.min(0.88, cl.life);
      fxCtx.fillStyle = cl.color;
      fxCtx.beginPath();
      fxCtx.arc(cl.x, cl.y, cl.r * (1.2 - cl.life * 0.3), 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    }

    // 5. Crisp Luminous Cleave Flash Lines
    for (var flIdx = slashFlashes.length - 1; flIdx >= 0; flIdx--) {
      var sf2 = slashFlashes[flIdx];
      sf2.life -= dt * 5.2;
      if (sf2.life <= 0) {
        slashFlashes.splice(flIdx, 1);
        continue;
      }
      var halfLen = 115 * (1.15 - sf2.life * 0.2);
      fxCtx.save();
      fxCtx.globalAlpha = sf2.life;
      fxCtx.strokeStyle = sf2.color;
      fxCtx.lineWidth = 7 * sf2.life;
      fxCtx.lineCap = "round";
      fxCtx.beginPath();
      fxCtx.moveTo(sf2.x - sf2.ux * halfLen, sf2.y - sf2.uy * halfLen);
      fxCtx.lineTo(sf2.x + sf2.ux * halfLen, sf2.y + sf2.uy * halfLen);
      fxCtx.stroke();
      fxCtx.restore();
    }

    // 6. Signature Clay-Ribbon Katana Blade Trails (supports multi-finger dual blades on iPad!)
    var outerHue = freezeTimer > 0 ? "86, 220, 255" : frenzyTimer > 0 ? "255, 105, 180" : "255, 148, 56";
    for (var ti = bladeTrails.length - 1; ti >= 0; ti--) {
      var pts = bladeTrails[ti].pts;
      for (var bp = pts.length - 1; bp >= 0; bp--) {
        pts[bp].life -= dt * 6.4;
        if (pts[bp].life <= 0) pts.splice(bp, 1);
      }
      if (pts.length === 0 && !bladeTrails[ti].active) {
        bladeTrails.splice(ti, 1);
        continue;
      }
      if (pts.length >= 2) {
        fxCtx.save();
        fxCtx.lineCap = "round";
        fxCtx.lineJoin = "round";
        for (var k = 1; k < pts.length; k++) {
          var p0 = pts[k - 1];
          var p1 = pts[k];
          var frac = k / pts.length;
          var alpha = p1.life * frac;

          fxCtx.strokeStyle = "rgba(" + outerHue + ", " + (alpha * 0.65).toFixed(3) + ")";
          fxCtx.lineWidth = 26 * frac;
          fxCtx.beginPath();
          fxCtx.moveTo(p0.x, p0.y);
          fxCtx.lineTo(p1.x, p1.y);
          fxCtx.stroke();

          fxCtx.strokeStyle = "rgba(255, 253, 244, " + (alpha * 0.96).toFixed(3) + ")";
          fxCtx.lineWidth = 10.5 * frac;
          fxCtx.beginPath();
          fxCtx.moveTo(p0.x, p0.y);
          fxCtx.lineTo(p1.x, p1.y);
          fxCtx.stroke();
        }
        fxCtx.restore();
      }
    }

    // 7. Classic Missed-Fruit "✕" Markers
    for (var mi = missMarks.length - 1; mi >= 0; mi--) {
      var mm = missMarks[mi];
      mm.life -= dt * 1.1;
      if (mm.life <= 0) {
        missMarks.splice(mi, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.globalAlpha = Math.min(1, mm.life * 1.4);
      fxCtx.font = '900 34px "PingFang SC", sans-serif';
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 6;
      fxCtx.strokeStyle = "#fffaf0";
      fxCtx.strokeText("✕", mm.x, mm.y);
      fxCtx.fillStyle = "#ef233c";
      fxCtx.fillText("✕", mm.x, mm.y);
      fxCtx.restore();
    }

    // 8. Floating Combo & Bonus Clay Stamps
    for (var pi = popupStamps.length - 1; pi >= 0; pi--) {
      var ps = popupStamps[pi];
      ps.y -= dt * 48;
      ps.life -= dt * 0.95;
      if (ps.life <= 0) {
        popupStamps.splice(pi, 1);
        continue;
      }
      fxCtx.save();
      fxCtx.translate(ps.x, ps.y);
      var popSc = ps.scale * (ps.life > 0.82 ? 1.15 : 1.0);
      fxCtx.scale(popSc, popSc);
      fxCtx.globalAlpha = Math.min(1, ps.life * 1.5);
      fxCtx.font = '900 27px "PingFang SC", "Microsoft YaHei", sans-serif';
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 7;
      fxCtx.strokeStyle = "rgba(255, 251, 242, 0.96)";
      fxCtx.strokeText(ps.text, 0, 0);
      fxCtx.fillStyle = ps.color;
      fxCtx.fillText(ps.text, 0, 0);
      fxCtx.restore();
    }
  }

  // ==================== MAIN LOOP & QA HANDLE ====================
  var lastTime = performance.now();

  document.addEventListener("visibilitychange", function () {
    lastTime = performance.now();
    onGestureUp();
  });

  function animate(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;

    if (!paused) {
      updateSimulation(dt, now * 0.001);
      renderer.render(scene, camera);
      render2DFx(dt, now * 0.001);
    }
    requestAnimationFrame(animate);
  }

  window.__clayFruitNinja = {
    getState: function () {
      return {
        state: state,
        mode: currentMode,
        score: score,
        lives: lives,
        timeLeft: timeLeft,
        activeCount: activeFruits.length,
        hasGiant: Boolean(giantState),
        collectedCount: getCollectedCount(),
        bookFruit: bookState.selectedKey,
        bookIsCut: bookState.isCut,
        menuRings: menuRingFruits.map(function (r) {
          var s = worldToScreen(r.root.position);
          return { action: r.actionId, sx: s.x, sy: s.y };
        }),
      };
    },
    startRound: startRound,
    enterHomeState: enterHomeState,
    enterBookState: enterBookState,
    selectBookFruit: selectBookFruit,
    toggleBookFruitCut: toggleBookFruitCut,
    spawnGiantWatermelon: spawnGiantWatermelon,
    swipeScreen: function (x0, y0, x1, y1) {
      pushTrailPoint("api", x0, y0);
      pushTrailPoint("api", x1, y1);
      for (var i = 0; i < bladeTrails.length; i++) {
        if (bladeTrails[i].id === "api") bladeTrails[i].active = false;
      }
      processBladeSegment(x0, y0, x1, y1, x1 - x0, y1 - y0);
    },
  };

  // Pre-compile all peel, sliced-jelly-flesh, puff-bomb, and splatter shaders on A10 GPU before first slice!
  function warmupGpuShaders() {
    try {
      var warmGroup = new THREE.Group();
      Object.keys(FRUITS).forEach(function (fk) {
        var baseGeo = Slicer.getWholeFruitGeometry(fk);
        var sliced = Slicer.sliceFruitGeometry(baseGeo, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0));
        if (sliced) {
          var m = new THREE.Mesh(sliced.posGeo, fruitMats[fk]);
          m.scale.setScalar(0.001);
          warmGroup.add(m);
          sliced.negGeo.dispose();
        }
      });
      if (puffSpriteMat) {
        var sp = new THREE.Sprite(puffSpriteMat);
        sp.scale.setScalar(0.001);
        warmGroup.add(sp);
      }
      if (splatTextures[0]) {
        var sm = new THREE.Mesh(
          splatPlaneGeo,
          new THREE.MeshBasicMaterial({ map: splatTextures[0], transparent: true, opacity: 0.01 })
        );
        sm.scale.setScalar(0.001);
        warmGroup.add(sm);
      }
      scene.add(warmGroup);
      renderer.compile(scene, camera);
      scene.remove(warmGroup);
      for (var i = 0; i < warmGroup.children.length; i++) {
        var ch = warmGroup.children[i];
        if (ch.geometry && ch.geometry !== splatPlaneGeo) ch.geometry.dispose();
        if (ch.material && ch.material.opacity === 0.01) ch.material.dispose();
      }
    } catch (e) {
      // Ignore warmup fallback
    }
  }

  // ==================== BOOT & ASSET PRELOAD ====================
  function boot() {
    resizeStage();
    var jobs = [];

    // Preload all 18 Soft-Clay & Jelly fruit peel + cross-section textures (16 normal + ice + frenzy)
    Object.keys(FRUITS).forEach(function (fk) {
      jobs.push(
        Promise.all([
          loadHtmlImage("assets/peel-" + fk + ".jpg"),
          loadHtmlImage("assets/flesh-" + fk + ".jpg"),
        ]).then(function (pair) {
          var peelTex = makeThreeTexture(pair[0], true);
          var fleshTex = makeThreeTexture(pair[1], true);
          var isFuzzy = fk === "kiwi" || fk === "peach" || fk === "coconut" || fk === "melon";
          var peelMat = new THREE.MeshStandardMaterial({
            map: peelTex,
            roughness: isFuzzy ? 0.58 : 0.36,
            metalness: 0.02,
          });
          var fleshMat = new THREE.MeshStandardMaterial({
            map: fleshTex,
            roughness: 0.14,
            metalness: 0.02,
            emissive: FRUITS[fk].juiceColor,
            emissiveIntensity: fk === "ice" || fk === "frenzy" ? 0.14 : 0.05,
          });
          fruitMats[fk] = [peelMat, fleshMat];
        })
      );
    });

    // Preload Playful Puff-Bomb clay peel & goofy face sprite
    jobs.push(
      Promise.all([
        loadHtmlImage("assets/peel-bomb.jpg"),
        loadHtmlImage("assets/puff-bomb.png"),
      ]).then(function (pair) {
        bombPeelMat = new THREE.MeshStandardMaterial({
          map: makeThreeTexture(pair[0], true),
          roughness: 0.48,
          metalness: 0.03,
        });
        puffFaceTex = makeThreeTexture(pair[1], true);
        puffSpriteMat = new THREE.SpriteMaterial({
          map: puffFaceTex,
          transparent: true,
        });
      })
    );

    // Preload 4 Glossy Clay-Jelly Wall Splatter Sprites
    for (var si = 0; si < 4; si++) {
      (function (idx) {
        jobs.push(
          loadHtmlImage("assets/splat-" + idx + ".png").then(function (img) {
            splatTextures[idx] = makeThreeTexture(img, true);
          })
        );
      })(si);
    }

    // Ensure inline standalone assets also populate static <img> tags if running as standalone artifact
    if (window.__INLINE_ASSETS) {
      var bgEl = document.getElementById("boardBg");
      if (bgEl) bgEl.src = resolveAssetUrl("assets/bg-board.jpg");
      var wmIco = document.getElementById("hudWatermelonIco");
      if (wmIco) wmIco.src = resolveAssetUrl("assets/ui-watermelon.png");
      for (var hi = 0; hi < heartImgs.length; hi++) {
        heartImgs[hi].src = resolveAssetUrl("assets/ui-heart.png");
      }
    }

    (window.ClayLoad || Promise).all(jobs,"正在下载水果贴图")
      .then(function () {
        warmupGpuShaders();
        enterHomeState();
        if(window.ClayLoad) window.ClayLoad.ready();
        lastTime = performance.now();
        requestAnimationFrame(animate);
      })
      .catch(function (err) {
        if(window.ClayLoad) window.ClayLoad.fail();
        console.error(err);
      });
  }

  boot();
})();
