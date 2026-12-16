(function () {
  "use strict";

  var T = window.THREE;
  var Style = window.HonkStyle;
  var Sound = window.HonkSound;
  var Icons = window.HonkIcons || {};
  if (!T || !Style) return;

  var SAVE_KEY = "clayplay.honktrail.save.v1";
  var COVER = /(?:\?|&)cover=1(?:&|$)/.test(window.location.search);
  var TASK_IDS = ["hat", "letter", "sheep", "bread"];
  var TASKS = [
    { id: "hat", emoji: "🎩", label: "帽子进泉" },
    { id: "letter", emoji: "✉️", label: "信藏花丛" },
    { id: "sheep", emoji: "🐑", label: "吓散云羊" },
    { id: "bread", emoji: "🥖", label: "面包喂鸟" },
  ];
  var ITEM_TO_ZONE = { hat: "fountain", letter: "flowers", bread: "birds" };
  var ITEM_HINTS = {
    hat: "把帽子丢进石泉",
    letter: "把信藏进花丛",
    bread: "点小鸟，给它们喂面包",
  };

  var LAYOUT = {
    fountain: { x: 0.25, z: -0.25 },
    hiker: { x: -2.05, z: 0.35 },
    mailbox: { x: -3.86, z: 0.28 },
    goose: { x: -2.5, z: 2.35, yaw: 1.08 },
    walk: { rx: 5.9, rz: 4.55 },
  };
  var GOOSE_RADIUS = 0.3;

  var COLLIDERS = [
    { x: 0.25, z: -0.25, r: 1.55 },
    { x: -2.05, z: 0.35, r: 0.36 },
    { x: -3.86, z: 0.28, r: 0.32 },
    { x: -4.6, z: -2.9, r: 0.38 },
    { x: 4.6, z: -2.9, r: 0.33 },
    { x: 3.53, z: -0.14, r: 0.28 },
    { x: -4.35, z: 3.15, r: 0.26 },
    { x: -0.2, z: -4.35, r: 1.1 },
    { x: -3.5, z: -4.0, r: 0.85 },
    { x: 3.45, z: -4.0, r: 0.85 },
  ];
  (function fenceColliders() {
    var pts = [
      [-4.55, -0.75], [-4.62, -0.92], [-4.7, -1.1], [-4.78, -1.28],
      [-4.85, -1.45], [-4.87, -1.6], [-4.9, -1.78], [-4.92, -1.94],
      [-4.95, -2.1],
    ];
    pts.forEach(function (p) { COLLIDERS.push({ x: p[0], z: p[1], r: 0.16 }); });
  })();

  var state = {
    mode: "start",
    loaded: false,
    time: 0,
    tasks: { hat: false, letter: false, sheep: false, bread: false },
    holding: null,
    celebrateAt: 0,
    postcards: 0,
    swayBoost: 0,
  };

  var cam = { focusX: 0.0, focusZ: 0.35, halfH: 7.5 };
  var isLowPower = /iPad|iPhone|Android/i.test(navigator.userAgent || "") && (navigator.hardwareConcurrency || 4) <= 4;

  var scene, camera, renderer, clock;
  var worldRoot = null;
  var sun;
  var raycaster = new T.Raycaster();
  var groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  var ndc = new T.Vector2();
  var tmpVec = new T.Vector3();
  var tmpVec2 = new T.Vector3();

  var goose = {
    root: null, rig: null,
    x: LAYOUT.goose.x, z: LAYOUT.goose.z, yaw: LAYOUT.goose.yaw,
    dest: null, path: [], pending: null, dropMode: false, action: null,
    walkPhase: 0, lastStepIdx: 0, stuckT: 0,
    honkT: 0, honkCooldown: 0, _moving: false,
  };
  var hiker = { root: null, rig: null, x: LAYOUT.hiker.x, z: LAYOUT.hiker.z, rootYaw: 0.78, reactT: 0, reactMax: 1, lookYaw: 0 };
  var items = {};
  var zones = {};
  var sheep = [];
  var birds = [];
  var swayParts = [];
  var flights = [];
  var effects = [];
  var particles = [];
  var particleMats = {};
  var shockPool = null;
  var droplets = [];
  var butterflies = [];

  var el = {};
  var markers = {};
  var taskEls = {};
  var hintTimer = 0;
  var loadedFrames = 0;

  // ---------------------------------------------------------------------------
  // Save / load
  // ---------------------------------------------------------------------------
  function loadSave() {
    var save = { postcards: 0 };
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return save;
      var parsed = JSON.parse(raw);
      if (parsed && Number(parsed.postcards) > 0) save.postcards = Math.max(1, Math.min(9, Math.floor(Number(parsed.postcards))));
    } catch (e) {}
    return save;
  }
  function writeSave() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({ postcards: state.postcards }));
    } catch (e) {}
  }

  // ---------------------------------------------------------------------------
  // Math helpers
  // ---------------------------------------------------------------------------
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrapAngle(a) {
    a = (a + Math.PI) % (Math.PI * 2);
    if (a < 0) a += Math.PI * 2;
    return a - Math.PI;
  }
  function lerpAngle(a, b, t) { return a + wrapAngle(b - a) * t; }
  function dist2(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function angleTo(ax, az, bx, bz) { return Math.atan2(bx - ax, bz - az); }

  function clampWalk(x, z) {
    var rx = LAYOUT.walk.rx, rz = LAYOUT.walk.rz;
    var e = (x * x) / (rx * rx) + (z * z) / (rz * rz);
    if (e > 1) {
      var s = 1 / Math.sqrt(e);
      x *= s; z *= s;
    }
    return { x: x, z: z };
  }

  function resolvePosition(x, z, radius) {
    for (var iter = 0; iter < 4; iter++) {
      var p = clampWalk(x, z);
      x = p.x; z = p.z;
      for (var i = 0; i < COLLIDERS.length; i++) {
        var c = COLLIDERS[i];
        var dx = x - c.x, dz = z - c.z;
        var d = Math.hypot(dx, dz);
        var rr = c.r + radius;
        if (d < rr) {
          if (d < 0.0001) { dx = 1; dz = 0; d = 1; }
          x = c.x + (dx / d) * rr;
          z = c.z + (dz / d) * rr;
        }
      }
    }
    return clampWalk(x, z);
  }

  function standNear(px, pz, radius) {
    var dx = goose.x - px, dz = goose.z - pz;
    var len = Math.hypot(dx, dz);
    if (len < 0.001) { dx = 0; dz = 1; len = 1; }
    return resolvePosition(px + (dx / len) * radius, pz + (dz / len) * radius, GOOSE_RADIUS);
  }

  // ---------------------------------------------------------------------------
  // Navigation: 8-way A* on a coarse nav grid, then line-of-sight smoothing.
  // Keeps target taps reliable even when the straight line crosses the fountain.
  // ---------------------------------------------------------------------------
  var NAV = { cell: 0.3, x0: -5.9, z0: -4.55, nx: 40, nz: 31 };

  function navWalkOk(x, z) {
    var rx = LAYOUT.walk.rx - 0.06, rz = LAYOUT.walk.rz - 0.06;
    return (x * x) / (rx * rx) + (z * z) / (rz * rz) <= 1;
  }
  function navBlocked(x, z, extra) {
    for (var i = 0; i < COLLIDERS.length; i++) {
      var c = COLLIDERS[i];
      var rr = c.r + GOOSE_RADIUS + extra;
      var dx = x - c.x, dz = z - c.z;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  }
  function navSegmentClear(ax, az, bx, bz) {
    for (var i = 0; i < COLLIDERS.length; i++) {
      var c = COLLIDERS[i];
      var rr = c.r + GOOSE_RADIUS + 0.07;
      var dx = bx - ax, dz = bz - az;
      var len2 = dx * dx + dz * dz;
      var t = len2 > 1e-9 ? ((c.x - ax) * dx + (c.z - az) * dz) / len2 : 0;
      t = clamp(t, 0, 1);
      var qx = ax + dx * t - c.x, qz = az + dz * t - c.z;
      if (qx * qx + qz * qz < rr * rr) return false;
    }
    for (var s = 1; s <= 6; s++) {
      var u = s / 7;
      if (!navWalkOk(ax + (bx - ax) * u, az + (bz - az) * u)) return false;
    }
    return true;
  }
  function navCellCenter(ix, iz) {
    return { x: NAV.x0 + (ix + 0.5) * NAV.cell, z: NAV.z0 + (iz + 0.5) * NAV.cell };
  }
  function navCellFree(ix, iz) {
    if (ix < 0 || iz < 0 || ix >= NAV.nx || iz >= NAV.nz) return false;
    var p = navCellCenter(ix, iz);
    if (!navWalkOk(p.x, p.z)) return false;
    return !navBlocked(p.x, p.z, 0.16);
  }
  function navNearestFreeCell(x, z) {
    var cx = clamp(Math.floor((x - NAV.x0) / NAV.cell), 0, NAV.nx - 1);
    var cz = clamp(Math.floor((z - NAV.z0) / NAV.cell), 0, NAV.nz - 1);
    var best = null, bestD = Infinity;
    for (var r = 0; r <= 7; r++) {
      for (var iz = cz - r; iz <= cz + r; iz++) {
        for (var ix = cx - r; ix <= cx + r; ix++) {
          if (Math.max(Math.abs(ix - cx), Math.abs(iz - cz)) !== r) continue;
          if (!navCellFree(ix, iz)) continue;
          var p = navCellCenter(ix, iz);
          var d = dist2(p.x, p.z, x, z);
          if (d < bestD) { bestD = d; best = { ix: ix, iz: iz }; }
        }
      }
      if (best) return best;
    }
    return null;
  }
  function planPath(sx, sz, tx, tz) {
    if (navSegmentClear(sx, sz, tx, tz)) return [{ x: tx, z: tz }];
    var start = navNearestFreeCell(sx, sz);
    var goal = navNearestFreeCell(tx, tz);
    if (!start || !goal) return [{ x: tx, z: tz }];

    var n = NAV.nx * NAV.nz;
    var gScore = new Float32Array(n);
    var came = new Int32Array(n);
    var closed = new Uint8Array(n);
    gScore.fill(Infinity);
    came.fill(-1);
    var sIdx = start.iz * NAV.nx + start.ix;
    var gIdx = goal.iz * NAV.nx + goal.ix;
    function heuristic(ix, iz) {
      var dx = Math.abs(ix - goal.ix), dz = Math.abs(iz - goal.iz);
      var mn = Math.min(dx, dz);
      return (dx + dz - 2 * mn + mn * 1.4142) * NAV.cell;
    }
    var open = [];
    function push(f, idx) {
      open.push({ f: f, i: idx });
      var c = open.length - 1;
      while (c > 0) {
        var p = (c - 1) >> 1;
        if (open[p].f <= open[c].f) break;
        var tmp = open[p]; open[p] = open[c]; open[c] = tmp;
        c = p;
      }
    }
    function pop() {
      var top = open[0];
      var last = open.pop();
      if (open.length) {
        open[0] = last;
        var c = 0;
        while (true) {
          var l = c * 2 + 1, r = l + 1, m = c;
          if (l < open.length && open[l].f < open[m].f) m = l;
          if (r < open.length && open[r].f < open[m].f) m = r;
          if (m === c) break;
          var tmp = open[m]; open[m] = open[c]; open[c] = tmp;
          c = m;
        }
      }
      return top;
    }
    gScore[sIdx] = 0;
    push(heuristic(start.ix, start.iz), sIdx);
    var dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142],
    ];
    var found = false;
    while (open.length) {
      var cur = pop();
      if (closed[cur.i]) continue;
      closed[cur.i] = 1;
      if (cur.i === gIdx) { found = true; break; }
      var cix = cur.i % NAV.nx, ciz = (cur.i - cix) / NAV.nx;
      for (var d = 0; d < dirs.length; d++) {
        var dx = dirs[d][0], dz = dirs[d][1], costMul = dirs[d][2];
        var nix = cix + dx, niz = ciz + dz;
        if (!navCellFree(nix, niz)) continue;
        if (dx !== 0 && dz !== 0) {
          if (!navCellFree(cix + dx, ciz) || !navCellFree(cix, ciz + dz)) continue;
        }
        var ni = niz * NAV.nx + nix;
        if (closed[ni]) continue;
        var ng = gScore[cur.i] + NAV.cell * costMul;
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          came[ni] = cur.i;
          push(ng + heuristic(nix, niz), ni);
        }
      }
    }
    if (!found) return [{ x: tx, z: tz }];

    var cells = [];
    var walk = gIdx;
    var guard = 0;
    while (walk !== sIdx && walk >= 0 && guard++ < 4000) {
      cells.push(walk);
      walk = came[walk];
    }
    cells.reverse();
    var pts = [{ x: sx, z: sz }];
    cells.forEach(function (idx) {
      var ix = idx % NAV.nx, iz = (idx - ix) / NAV.nx;
      pts.push(navCellCenter(ix, iz));
    });
    pts.push({ x: tx, z: tz });
    // Greedy line-of-sight smoothing using exact target checks.
    var out = [];
    var i = 0;
    while (i < pts.length - 1) {
      var j = pts.length - 1;
      while (j > i + 1 && !navSegmentClear(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  function rig(obj) {
    if (!obj) return null;
    obj.rotation.order = "XYZ";
    return { obj: obj, pos: obj.position.clone(), rot: obj.rotation.clone(), scale: obj.scale.clone() };
  }
  function resetRig(r) {
    if (!r) return;
    r.obj.position.copy(r.pos);
    r.obj.rotation.copy(r.rot);
    r.obj.scale.copy(r.scale);
  }

  function worldToScreen(v) {
    var p = tmpVec2.copy(v).project(camera);
    if (p.z > 1 || p.z < -1) return null;
    var rect = el.canvas.getBoundingClientRect();
    return {
      x: (p.x * 0.5 + 0.5) * rect.width + rect.left,
      y: (-p.y * 0.5 + 0.5) * rect.height + rect.top,
      z: p.z,
    };
  }
  function pointerToGround(clientX, clientY) {
    var rect = el.canvas.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    var out = new T.Vector3();
    var hit = raycaster.ray.intersectPlane(groundPlane, out);
    if (!hit) return null;
    return { x: out.x, z: out.z };
  }

  // ---------------------------------------------------------------------------
  // DOM / UI helpers
  // ---------------------------------------------------------------------------
  function showBubble(text, worldPos, kind) {
    if (state.mode === "cover" || state.mode === "start") return;
    var p = worldToScreen(worldPos);
    if (!p) return;
    if (p.x < -60 || p.x > window.innerWidth + 60 || p.y < -40 || p.y > window.innerHeight + 40) return;
    var b = document.createElement("div");
    b.className = "bubble" + (kind ? " bubble--" + kind : "");
    b.textContent = text;
    b.style.left = p.x + "px";
    b.style.top = p.y + "px";
    el.bubbles.appendChild(b);
    window.setTimeout(function () {
      if (b.parentNode) b.parentNode.removeChild(b);
    }, 1200);
  }
  function clearBubbles() {
    if (el.bubbles) el.bubbles.innerHTML = "";
  }
  function showHint(text, ms) {
    if (state.mode !== "play") return;
    el.hint.textContent = text;
    el.hint.hidden = false;
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(function () { el.hint.hidden = true; }, ms || 3200);
  }
  function hideHint() {
    window.clearTimeout(hintTimer);
    if (el.hint) el.hint.hidden = true;
  }
  function updateChecklist() {
    TASK_IDS.forEach(function (id) {
      var node = taskEls[id];
      if (node) node.classList.toggle("done", !!state.tasks[id]);
    });
  }
  function refreshPostcardNote() {
    if (!el.postcardNote) return;
    if (state.postcards > 0) {
      el.postcardNote.hidden = false;
      el.postcardNote.textContent = "已收集 " + state.postcards + " 张明信片";
    } else {
      el.postcardNote.hidden = true;
    }
  }
  function updateMuteUI() {
    if (!el.btnMute || !Sound) return;
    var m = Sound.isMuted();
    el.btnMute.innerHTML = m ? (Icons.soundOff || "×") : (Icons.soundOn || "♪");
    el.btnMute.setAttribute("aria-label", m ? "打开声音" : "静音");
  }
  function setMode(mode) {
    state.mode = mode;
  }

  function buildTaskUI() {
    TASKS.forEach(function (t) {
      var d = document.createElement("div");
      d.className = "task";
      d.dataset.task = t.id;
      d.setAttribute("role", "listitem");
      d.innerHTML =
        '<span class="task-icon" aria-hidden="true">' + (Icons[t.id] || "") + "</span>" +
        "<span>" + t.label + "</span>" +
        '<i class="check" aria-hidden="true">✓</i>';
      el.taskList.appendChild(d);
      taskEls[t.id] = d;
    });
  }

  function createMarker(id, iconKey, isZone, label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "marker" + (isZone ? " marker--zone" : "");
    b.dataset.target = id;
    b.style.display = "none";
    var ariaNames = { hat: "帽子", letter: "信", bread: "面包", fountain: "石泉", flower: "花丛", bird: "小鸟" };
    b.setAttribute("aria-label", label || ariaNames[iconKey] || iconKey);
    b.innerHTML =
      '<span class="marker-emoji" aria-hidden="true">' + (Icons[iconKey] || "") + "</span>" +
      (label ? '<span class="marker-label">' + label + "</span>" : "");
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      handleTarget(id);
    });
    el.markers.appendChild(b);
    markers[id] = { el: b };
  }

  function buildMarkers() {
    createMarker("item:hat", "hat", false, "");
    createMarker("item:letter", "letter", false, "");
    createMarker("item:bread", "bread", false, "");
    createMarker("zone:fountain", "fountain", true, "丢进石泉");
    createMarker("zone:flowers", "flower", true, "藏进花丛");
    createMarker("zone:birds", "bird", true, "喂小鸟");
  }

  // ---------------------------------------------------------------------------
  // Scene setup
  // ---------------------------------------------------------------------------
  function setupRenderer() {
    scene = new T.Scene();

    var canvas = el.canvas;
    renderer = new T.WebGLRenderer({
      canvas: canvas,
      antialias: !isLowPower,
      alpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(1);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    camera = new T.OrthographicCamera(-8, 8, 5.6, -5.6, 0.1, 120);

    var ambient = new T.AmbientLight(0xb8d2e8, 0.68);
    scene.add(ambient);
    var hemi = new T.HemisphereLight(0xd8eaf9, 0x53704a, 0.24);
    scene.add(hemi);

    sun = new T.DirectionalLight(0xfff1d8, 1.12);
    sun.position.set(-10, 16, 9);
    sun.target.position.set(0, 0, 0);
    sun.castShadow = true;
    var shadowRes = isLowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -10.5;
    sun.shadow.camera.right = 10.5;
    sun.shadow.camera.top = 10.5;
    sun.shadow.camera.bottom = -10.5;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    scene.add(sun.target);

    clock = new T.Clock();
  }

  function outlineWidthFor(mesh) {
    var n = mesh.name || "";
    if (n === "FountainWater" || n === "FountainText") return 0;
    if (/^(Terrain|SpringJets|WaterLilies|Hills|RocksCliff)/.test(n)) return 0;
    if (/^(Fountain|TrailStairs)/.test(n)) return 0.009;
    if (/^(PathTop|PathEdges|PavingStones|FlowerBedPatch|GroundDetails)$/.test(n)) return 0;
    if (/^Goose/.test(n)) {
      if (/Beak|Leg/.test(n)) return 0.012;
      if (/Wing|Tail/.test(n)) return 0.018;
      if (/Neck|Head|Body/.test(n)) return 0.018;
      return 0.022;
    }
    if (/^Hiker/.test(n)) {
      if (/Arm|Leg|Staff/.test(n)) return 0.012;
      if (/Head/.test(n)) return 0.018;
      return 0.026;
    }
    if (/^Prop/.test(n)) return 0.018;
    if (/^Sheep/.test(n)) return 0.012;
    if (/^Bird/.test(n)) return 0.012;
    if (/^SwayTree/.test(n)) return 0.012;
    if (/^Sway/.test(n)) return 0;
    if (/^Tree/.test(n)) return 0.02;
    if (/^Mailbox/.test(n)) return 0.022;
    if (/^Picnic/.test(n)) return 0.018;
    if (/^Rocks/.test(n)) return 0.016;
    if (/^Bushes/.test(n)) return 0.022;
    if (/^FenceSign/.test(n)) return 0.02;
    return 0.02;
  }

  function loadScene() {
    return new Promise(function (resolve, reject) {
      var Loader = T.GLTFLoader || window.FruitDriftGLTFLoader;
      if (!Loader) {
        reject(new Error("GLTFLoader missing"));
        return;
      }
      var loader = new Loader();
      loader.load("art/scene.glb?v=6", function (gltf) {
        resolve(gltf.scene);
      }, undefined, reject);
    });
  }

  function onSceneLoaded(root) {
    worldRoot = root;
    scene.add(worldRoot);
    Style.stylizeHierarchy(worldRoot, outlineWidthFor);

    var waterMesh = worldRoot.getObjectByName("FountainWater");
    if (waterMesh) {
      waterMesh.material = Style.createWaterMaterial();
      waterMesh.castShadow = false;
      waterMesh.receiveShadow = false;
      waterMesh.userData.isWater = true;
    }

    initWorldRefs();
    initEffects();
    addMeadowGrass();
    if (Style.setDetailTexture) {
      new T.TextureLoader().load("art/brush-detail.png?v=1", function (texture) {
        Style.setDetailTexture(texture);
      });
    }

    state.loaded = true;
    updateChecklist();
    if (COVER) {
      setupCoverMode();
    } else {
      el.btnStart.disabled = false;
      el.btnStart.textContent = state.postcards > 0 ? "再玩一遍" : "开玩";
    }
    window.__honk = debugApi();
  }

  function onSceneError(err) {
    console.error(err);
    if (el.errorBox) {
      el.errorBox.hidden = false;
      el.errorText.textContent = "场景加载失败，请刷新页面";
    }
    if (el.btnStart) {
      el.btnStart.disabled = true;
      el.btnStart.textContent = "加载失败";
    }
  }

  function initWorldRefs() {
    var getName = function (name) { return worldRoot.getObjectByName(name); };

    goose.root = getName("GooseRoot");
    goose.rig = {
      body: rig(getName("GooseBody")),
      neck: rig(getName("GooseNeck")),
      head: rig(getName("GooseHead")),
      beakTop: rig(getName("GooseBeakTop")),
      beakBottom: rig(getName("GooseBeakBottom")),
      wingL: rig(getName("GooseWingL")),
      wingR: rig(getName("GooseWingR")),
      legL: rig(getName("GooseLegL")),
      legR: rig(getName("GooseLegR")),
      tail: rig(getName("GooseTail")),
    };

    hiker.root = getName("HikerRoot");
    hiker.rig = {
      body: rig(getName("HikerBody")),
      head: rig(getName("HikerHead")),
      armL: rig(getName("HikerArmL")),
      armR: rig(getName("HikerArmR")),
      staff: rig(getName("HikerStaff")),
    };
    hiker.x = hiker.root.position.x;
    hiker.z = hiker.root.position.z;
    hiker.rootYaw = hiker.root.rotation.y;

    items = {};
    [["hat", "PropHat", "hiker"], ["letter", "PropLetter", "free"], ["bread", "PropBread", "free"]].forEach(function (def) {
      var obj = getName(def[1]);
      items[def[0]] = {
        key: def[0],
        obj: obj,
        state: def[2],
        initialPos: obj.position.clone(),
        initialQuat: obj.quaternion.clone(),
        flight: null,
      };
    });

    zones = {
      fountain: {
        item: "hat",
        center: new T.Vector3(LAYOUT.fountain.x, 0, LAYOUT.fountain.z),
        stand: { x: 0.25, z: 1.62 },
        drop: new T.Vector3(0.51, 0.91, 0.39),
        restQuat: new T.Quaternion().setFromEuler(new T.Euler(0.06, 0.85, 0.08)),
        markerPoint: new T.Vector3(0.72, 1.62, 0.34),
        radius: 2.0,
        flightDur: 0.56,
        arc: 0.62,
        ring: { x: 0.25, z: 1.48, r: 0.62 },
      },
      flowers: {
        item: "letter",
        center: new T.Vector3(2.6, 0, 1.75),
        stand: { x: 2.24, z: 1.42 },
        drop: new T.Vector3(2.62, 0.54, 1.78),
        restQuat: new T.Quaternion().setFromEuler(new T.Euler(1.12, 0.32, 0.42)),
        markerPoint: new T.Vector3(2.6, 1.02, 1.75),
        radius: 1.35,
        flightDur: 0.42,
        arc: 0.34,
        ring: { x: 2.46, z: 1.48, r: 0.82 },
      },
      birds: {
        item: "bread",
        center: new T.Vector3(2.6, 0, -2.05),
        stand: { x: 2.2, z: -1.56 },
        drop: new T.Vector3(2.6, 0.16, -2.02),
        restQuat: new T.Quaternion().setFromEuler(new T.Euler(0, 0.7, 0.12)),
        markerPoint: new T.Vector3(2.6, 0.82, -2.05),
        radius: 1.35,
        flightDur: 0.42,
        arc: 0.28,
        ring: { x: 2.4, z: -1.72, r: 0.82 },
      },
    };

    sheep = ["SheepA", "SheepB", "SheepC"].map(function (name, i) {
      var root = getName(name);
      var p = root.position;
      return {
        root: root,
        x: p.x, z: p.z,
        homeX: p.x, homeZ: p.z,
        yaw: root.rotation.y,
        homeYaw: root.rotation.y,
        state: "idle", tx: p.x, tz: p.z,
        hopT: 0, hopMax: 0.42, phase: i * 1.6,
      };
    });

    birds = ["BirdA", "BirdB", "BirdC"].map(function (name, i) {
      var root = getName(name);
      var p = root.position;
      return {
        root: root,
        x: p.x, z: p.z,
        homeX: p.x, homeZ: p.z,
        yaw: root.rotation.y, homeYaw: root.rotation.y,
        state: "idle", tx: p.x, tz: p.z,
        flutterT: 0, phase: i * 2.1,
        wingL: rig(getName(name + "WingL")),
        wingR: rig(getName(name + "WingR")),
        homeY: p.y,
      };
    });

    swayParts = [];
    worldRoot.traverse(function (o) {
      if (!o.name || o.name.indexOf("Sway") !== 0) return;
      o.rotation.order = "XYZ";
      var amp = 0.045;
      var speed = 1.3;
      if (o.name.indexOf("SwayTree") === 0) { amp = 0.02; speed = 0.8; }
      else if (o.name.indexOf("SwayGrass") === 0) { amp = 0.07; speed = 1.55; }
      else if (o.name.indexOf("SwayFlower") === 0) { amp = 0.04; speed = 1.25; }
      swayParts.push({
        obj: o,
        pos: o.position.clone(),
        rot: o.rotation.clone(),
        amp: amp,
        speed: speed,
        phase: (swayParts.length * 1.37) % (Math.PI * 2),
      });
    });

    // Reset goose to start position
    goose.x = LAYOUT.goose.x;
    goose.z = LAYOUT.goose.z;
    goose.yaw = LAYOUT.goose.yaw;
    goose.root.position.set(goose.x, 0, goose.z);
    goose.root.rotation.order = "XYZ";
    goose.root.rotation.y = goose.yaw;
    hiker.root.rotation.order = "XYZ";
    hiker.root.rotation.y = hiker.rootYaw;
  }

  // ---------------------------------------------------------------------------
  // World extras: meadow blades, rings, particles, spout water, butterflies
  // ---------------------------------------------------------------------------
  function addMeadowGrass() {
    if (scene.getObjectByName("MeadowGrass")) return;
    var rngState = 0x9e3779b9;
    function rnd() {
      rngState = (rngState + 0x6D2B79F5) | 0;
      var t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function distSeg(px, pz, ax, az, bx, bz) {
      var dx = bx - ax, dz = bz - az;
      var len2 = dx * dx + dz * dz;
      var t = len2 > 1e-9 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
      t = clamp(t, 0, 1);
      return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
    }
    var pathLines = [
      { pts: [[-4.02,3.6],[-3.16,2.68],[-2.17,2.33],[-1.16,1.73],[-0.50,0.86]], half: 0.63 },
      { pts: [[-1.55,1.97],[-1.94,1.18],[-2.61,0.81],[-3.28,0.70],[-3.85,0.45]], half: 0.43 },
      { pts: [[-1.13,1.66],[0.15,1.63],[1.36,1.24],[2.10,0.60],[2.93,0.38]], half: 0.51 },
      { pts: [[1.64,1.02],[2.04,0.15],[1.97,-1.11],[2.55,-2.07]], half: 0.36 },
    ];
    var blockers = [
      [0.25, -0.25, 1.85], [2.6, 1.75, 0.92], [3.05, 0.22, 1.05], [LAYOUT.mailbox.x, LAYOUT.mailbox.z, 0.50],
      [-2.05, 0.35, 0.55], [-4.6, -2.9, 0.85], [4.6, -2.9, 0.75], [-4.35, 3.15, 0.40],
      [2.6, -2.05, 0.65], [-2.77, -2.94, 0.55], [-3.59, -1.87, 0.55], [-1.78, -2.36, 0.55],
      [-4.55, -0.75, 0.35], [-4.85, -1.45, 0.35], [-4.95, -2.10, 0.35],
    ];
    function allowed(x, z) {
      if ((x * x) / (6.02 * 6.02) + (z * z) / (4.72 * 4.72) > 1) return false;
      for (var p = 0; p < pathLines.length; p++) {
        var line = pathLines[p];
        for (var q = 0; q < line.pts.length - 1; q++) {
          var a = line.pts[q], b = line.pts[q + 1];
          if (distSeg(x, z, a[0], a[1], b[0], b[1]) < line.half) return false;
        }
      }
      for (var i = 0; i < blockers.length; i++) {
        var b0 = blockers[i];
        var dx = x - b0[0], dz = z - b0[1];
        if (dx * dx + dz * dz < b0[2] * b0[2]) return false;
      }
      return true;
    }
    function lin(hex) {
      var c = new T.Color(hex).convertSRGBToLinear();
      return [c.r, c.g, c.b];
    }
    var palettes = [
      [lin(0x315d28), lin(0x9bb650)],
      [lin(0x3a662b), lin(0xa9bd5b)],
      [lin(0x2a5125), lin(0x779b43)],
      [lin(0x446a2e), lin(0xb6bf66)],
      [lin(0x6b6430), lin(0xd2b65d)],
    ];
    var count = isLowPower ? 1250 : 2350;
    var positions = [];
    var colors = [];
    var indices = [];
    var levels = [0.0, 0.42, 0.76, 1.0];
    function emitBlade(x, z, h, w0, pal) {
      var bendAng = rnd() * Math.PI * 2;
      var bendAmt = h * (0.10 + rnd() * 0.30);
      var tipX = x + Math.cos(bendAng) * bendAmt;
      var tipZ = z + Math.sin(bendAng) * bendAmt;
      var faceAng = rnd() * Math.PI;
      var wx = Math.cos(faceAng), wz = Math.sin(faceAng);
      var baseCol = pal[0], tipCol = pal[1];
      var baseIdx = positions.length / 3;
      for (var li = 0; li < levels.length; li++) {
        var t = levels[li];
        var cx = x + (tipX - x) * t * t;
        var cz = z + (tipZ - z) * t * t;
        var cy = h * t;
        var w = w0 * (1 - t * 0.82) * 0.5;
        var r = baseCol[0] + (tipCol[0] - baseCol[0]) * t;
        var g = baseCol[1] + (tipCol[1] - baseCol[1]) * t;
        var b = baseCol[2] + (tipCol[2] - baseCol[2]) * t;
        var shade = 0.86 + 0.28 * rnd();
        positions.push(cx - wx * w, cy, cz - wz * w, cx + wx * w, cy, cz + wz * w);
        colors.push(r * shade, g * shade, b * shade, r * shade, g * shade, b * shade);
      }
      for (var seg = 0; seg < levels.length - 1; seg++) {
        var k = baseIdx + seg * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    for (var bi = 0; bi < count; bi++) {
      var x = 0, z = 0, ok = false;
      for (var tries = 0; tries < 10; tries++) {
        x = (rnd() * 2 - 1) * 6.15;
        z = (rnd() * 2 - 1) * 4.86;
        if (allowed(x, z)) { ok = true; break; }
      }
      if (!ok) continue;
      var h = 0.12 + Math.pow(rnd(), 1.6) * 0.21;
      if (rnd() < 0.10) h += 0.13;
      var w0 = 0.024 + rnd() * 0.020;
      var pal = palettes[rnd() < 0.09 ? 4 : Math.floor(rnd() * 4)];
      emitBlade(x, z, h, w0, pal);
    }
    // taller accent clumps that frame the scene, especially at the front rim
    var clumps = [
      [-2.5, 4.2, 0.28], [-0.6, 4.35, 0.25], [1.1, 4.25, 0.28], [3.6, 3.15, 0.26],
      [-3.25, 3.8, 0.25], [4.85, 1.35, 0.24], [-4.9, 1.0, 0.26], [2.1, 3.65, 0.22],
      [3.9, 2.25, 0.22], [-1.4, 3.55, 0.22], [-3.9, -0.55, 0.22], [2.0, -3.35, 0.22],
    ];
    for (var ci = 0; ci < clumps.length; ci++) {
      var cc = clumps[ci];
      for (var ck = 0; ck < 14; ck++) {
        var ca = rnd() * Math.PI * 2;
        var cr = Math.pow(rnd(), 0.7) * cc[2];
        var cxp = cc[0] + Math.cos(ca) * cr;
        var czp = cc[1] + Math.sin(ca) * cr;
        if (!allowed(cxp, czp)) continue;
        var chh = 0.30 + rnd() * 0.24;
        emitBlade(cxp, czp, chh, 0.032 + rnd() * 0.024, palettes[Math.floor(rnd() * 4)]);
      }
    }
    var geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    var mat = Style.createBladeMaterial();
    var mesh = new T.Mesh(geom, mat);
    mesh.name = "MeadowGrass";
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }

  function basicMat(hex) {
    return new T.MeshBasicMaterial({ color: Style.srgbColor(hex) });
  }

  function initEffects() {
    // Zone ground rings
    var ringGeom = new T.RingGeometry(0.66, 0.78, 40);
    zones._rings = {};
    Object.keys(zones).forEach(function (zid) {
      var z = zones[zid];
      if (!z || !z.ring) return;
      var mat = Style.createRingMaterial(0xfff0c2, 0.55);
      var ring = new T.Mesh(ringGeom, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(z.ring.x, 0.075, z.ring.z);
      var base = z.ring.r / 0.72;
      ring.scale.setScalar(base);
      ring.userData.baseScale = base;
      ring.visible = false;
      ring.renderOrder = 3;
      scene.add(ring);
      zones._rings[zid] = ring;
    });

    // Particle pool
    particleMats = {
      water: basicMat(0xbfeaf3),
      foam: basicMat(0xf4fcfa),
      petalA: basicMat(0xef7a63),
      petalB: basicMat(0xffd56b),
      petalC: basicMat(0xfff6df),
      petalD: basicMat(0x8fb8ec),
      crumb: basicMat(0xc58a45),
      dust: basicMat(0xfff1cf),
    };
    var pGeom = new T.SphereGeometry(0.055, 6, 4);
    for (var pi = 0; pi < 72; pi++) {
      var mesh = new T.Mesh(pGeom, particleMats.dust);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      particles.push({ mesh: mesh, active: false, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, gravity: 5, spin: 0, player: 0 });
    }

    // Shared ring geometry for splash / shockwave effects
    var fxRingGeom = new T.RingGeometry(0.48, 0.58, 36);

    function spawnRingEffect(x, y, z, opts) {
      var mat = new T.MeshBasicMaterial({
        color: Style.srgbColor(opts.color || 0xffe9b0),
        transparent: true,
        opacity: opts.opacity === undefined ? 0.8 : opts.opacity,
        side: T.DoubleSide,
        depthWrite: false,
      });
      var mesh = new T.Mesh(fxRingGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      var startScale = (opts.startRadius || 0.5) / 0.53;
      var endScale = (opts.endRadius || 1.4) / 0.53;
      mesh.scale.setScalar(startScale);
      mesh.renderOrder = 4;
      scene.add(mesh);
      effects.push({
        mesh: mesh,
        age: 0,
        dur: opts.dur || 0.6,
        startScale: startScale,
        endScale: endScale,
        opacity: mat.opacity,
        update: null,
      });
    }
    goose._spawnRingEffect = spawnRingEffect;

    // Spout droplets
    var dGeom = new T.SphereGeometry(0.028, 5, 3);
    var dMat = basicMat(0xcdeef6);
    for (var side = -1; side <= 1; side += 2) {
      for (var k = 0; k < 5; k++) {
        var dm = new T.Mesh(dGeom, dMat);
        dm.frustumCulled = false;
        dm.visible = true;
        scene.add(dm);
        droplets.push({
          mesh: dm,
          sx: LAYOUT.fountain.x + side * 0.47,
          sy: 1.745,
          sz: LAYOUT.fountain.z + 0.46,
          ex: LAYOUT.fountain.x + side * 0.80,
          ey: 0.835,
          ez: LAYOUT.fountain.z + 0.60,
          phase: k / 5 + (side > 0 ? 0.08 : 0),
        });
      }
    }

    // Butterflies
    var bfGeom = new T.CircleGeometry(0.085, 7);
    var bfColors = [0xfff0c2, 0xffb347, 0xa7ccf2, 0xf28b7a, 0xffffff];
    var bfSpots = [
      { x: 2.6, z: 1.75, r: 1.1, h: 0.9 },
      { x: -0.7, z: 2.8, r: 1.2, h: 1.0 },
      { x: 3.2, z: 0.95, r: 1.1, h: 0.85 },
      { x: -3.2, z: 0.7, r: 1.0, h: 1.0 },
      { x: 1.3, z: -2.7, r: 1.3, h: 1.0 },
    ];
    bfSpots.forEach(function (spot, i) {
      var group = new T.Group();
      var mat = new T.MeshBasicMaterial({
        color: Style.srgbColor(bfColors[i % bfColors.length]),
        side: T.DoubleSide,
      });
      for (var w = -1; w <= 1; w += 2) {
        var wing = new T.Mesh(bfGeom, mat);
        wing.rotation.x = -Math.PI / 2;
        wing.position.x = w * 0.06;
        wing.scale.x = 0.8;
        group.add(wing);
      }
      group.userData = { spot: spot, phase: i * 1.7, wings: group.children.slice() };
      group.position.set(spot.x, spot.h, spot.z);
      scene.add(group);
      butterflies.push(group);
    });
  }

  function spawnParticle(opts) {
    var p = null;
    for (var i = 0; i < particles.length; i++) {
      if (!particles[i].active) { p = particles[i]; break; }
    }
    if (!p) return;
    p.active = true;
    p.mesh.visible = true;
    p.mesh.material = particleMats[opts.mat] || particleMats.dust;
    p.mesh.position.copy(opts.pos);
    p.mesh.scale.set(opts.size || 0.06, opts.size || 0.06, opts.size || 0.06);
    if (opts.flat) p.mesh.scale.y *= 0.35;
    p.baseScale = opts.size || 0.06;
    p.flat = !!opts.flat;
    p.vx = opts.vx || 0;
    p.vy = opts.vy || 0;
    p.vz = opts.vz || 0;
    p.gravity = opts.gravity === undefined ? 5 : opts.gravity;
    p.life = 0;
    p.maxLife = opts.life || 0.7;
    p.spin = opts.spin || 0;
    p.rotX = Math.random() * 2;
    p.rotZ = Math.random() * 2;
    p.mesh.rotation.set(p.rotX, 0, p.rotZ);
    p.drag = opts.drag || 0;
  }

  function spawnSplash(x, y, z, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 0.6 + Math.random() * 1.5;
      spawnParticle({
        pos: new T.Vector3(x + (Math.random() - 0.5) * 0.2, y, z + (Math.random() - 0.5) * 0.2),
        vx: Math.cos(a) * sp,
        vy: 1.7 + Math.random() * 1.7,
        vz: Math.sin(a) * sp,
        gravity: 6.6,
        life: 0.65 + Math.random() * 0.35,
        size: 0.035 + Math.random() * 0.04,
        mat: Math.random() < 0.65 ? "water" : "foam",
      });
    }
  }

  function spawnPetals(x, y, z, count) {
    var mats = ["petalA", "petalB", "petalC", "petalD"];
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 1.0 + Math.random() * 2.4;
      spawnParticle({
        pos: new T.Vector3(x + (Math.random() - 0.5) * 1.2, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 1.2),
        vx: Math.cos(a) * sp,
        vy: 2.0 + Math.random() * 2.8,
        vz: Math.sin(a) * sp,
        gravity: 1.5,
        life: 1.9 + Math.random() * 1.2,
        size: 0.055 + Math.random() * 0.05,
        mat: mats[i % mats.length],
        flat: true,
        spin: 3 + Math.random() * 4,
        drag: 0.6,
      });
    }
  }

  function spawnCrumbs(x, y, z, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      spawnParticle({
        pos: new T.Vector3(x, y, z),
        vx: Math.cos(a) * (0.4 + Math.random() * 0.8),
        vy: 1.2 + Math.random() * 1.2,
        vz: Math.sin(a) * (0.4 + Math.random() * 0.8),
        gravity: 6.5,
        life: 0.6 + Math.random() * 0.3,
        size: 0.028 + Math.random() * 0.03,
        mat: "crumb",
      });
    }
  }

  function spawnDust(x, z, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 0.8 + Math.random() * 1.6;
      spawnParticle({
        pos: new T.Vector3(x + Math.cos(a) * 0.3, 0.12, z + Math.sin(a) * 0.3),
        vx: Math.cos(a) * sp,
        vy: 0.3 + Math.random() * 0.6,
        vz: Math.sin(a) * sp,
        gravity: 0.7,
        life: 0.45 + Math.random() * 0.35,
        size: 0.05 + Math.random() * 0.04,
        mat: "dust",
        flat: true,
        drag: 1.2,
      });
    }
  }

  function spawnShockwave(x, z) {
    if (goose._spawnRingEffect) {
      goose._spawnRingEffect(x, 0.075, z, {
        color: 0xffedba, opacity: 0.85, startRadius: 0.42, endRadius: 2.35, dur: 0.55,
      });
    }
    spawnDust(x, z, 6);
  }

  function spawnWaterRing(x, z, radiusScale, delay) {
    if (!goose._spawnRingEffect) return;
    goose._spawnRingEffect(x, 0.845, z, {
      color: 0xe6f8fa, opacity: 0.85, startRadius: 0.18 * (radiusScale || 1), endRadius: 0.95 * (radiusScale || 1), dur: 0.75,
    });
  }

  function tickEffects(dt) {
    // flights
    for (var i = flights.length - 1; i >= 0; i--) {
      var f = flights[i];
      f.t += dt;
      var u = clamp(f.t / f.dur, 0, 1);
      var e = u * u * (3 - 2 * u);
      f.item.obj.position.lerpVectors(f.from, f.to, e);
      f.item.obj.position.y += Math.sin(Math.PI * u) * f.arc;
      f.item.obj.quaternion.copy(f.fromQ).slerp(f.toQ, e);
      if (u >= 1) {
        flights.splice(i, 1);
        f.item.flight = null;
        if (f.onDone) f.onDone();
      }
    }

    // particles
    for (var pi = 0; pi < particles.length; pi++) {
      var p = particles[pi];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= p.gravity * dt;
      if (p.drag) {
        var d = Math.max(0, 1 - p.drag * dt);
        p.vx *= d; p.vz *= d;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.mesh.position.y < 0.03) {
        p.mesh.position.y = 0.03;
        p.vy = 0;
        p.vx *= 0.8; p.vz *= 0.8;
      }
      if (p.spin) {
        p.mesh.rotation.x += p.spin * dt;
        p.mesh.rotation.z += p.spin * 0.7 * dt;
      }
      var k = 1 - p.life / p.maxLife;
      var sc = p.baseScale * (0.45 + 0.55 * k);
      p.mesh.scale.set(sc, p.flat ? sc * 0.3 : sc, sc);
    }

    // ring effects
    for (var ei = effects.length - 1; ei >= 0; ei--) {
      var fx = effects[ei];
      fx.age += dt;
      var t = clamp(fx.age / fx.dur, 0, 1);
      var s = fx.startScale + (fx.endScale - fx.startScale) * (1 - (1 - t) * (1 - t));
      fx.mesh.scale.setScalar(s);
      fx.mesh.material.opacity = fx.opacity * (1 - t);
      if (t >= 1) {
        scene.remove(fx.mesh);
        fx.mesh.material.dispose();
        effects.splice(ei, 1);
      }
    }

    // spout droplets
    for (var di = 0; di < droplets.length; di++) {
      var dr = droplets[di];
      var cyc = (state.time * 1.15 + dr.phase) % 1;
      dr.mesh.position.set(
        dr.sx + (dr.ex - dr.sx) * cyc,
        dr.sy + (dr.ey - dr.sy) * cyc * cyc + 0.07 * Math.sin(Math.PI * cyc),
        dr.sz + (dr.ez - dr.sz) * cyc
      );
      var ds = cyc > 0.84 ? 1 - (cyc - 0.84) / 0.16 : 0.35 + 0.65 * Math.min(1, cyc * 5);
      dr.mesh.scale.setScalar(Math.max(0.05, ds));
    }

    // butterflies
    for (var bi = 0; bi < butterflies.length; bi++) {
      var bf = butterflies[bi];
      var spot = bf.userData.spot;
      var ph = bf.userData.phase;
      var tt = state.time * 0.35 + ph;
      bf.position.x = spot.x + Math.cos(tt) * spot.r * 0.8 + Math.cos(tt * 2.3) * 0.3;
      bf.position.z = spot.z + Math.sin(tt * 1.25) * spot.r;
      bf.position.y = spot.h + Math.sin(state.time * 1.7 + ph) * 0.16;
      bf.rotation.y = tt * 0.5;
      var flap = 0.35 + 0.65 * Math.abs(Math.cos(state.time * 12 + ph));
      for (var wi = 0; wi < bf.userData.wings.length; wi++) {
        bf.userData.wings[wi].scale.x = flap;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Game logic
  // ---------------------------------------------------------------------------
  function isInputMode() {
    return state.mode === "play" || state.mode === "done";
  }

  function itemAvailable(key) {
    var it = items[key];
    if (!it) return false;
    if (key === "hat") return it.state === "hiker" || it.state === "dropped";
    return it.state === "free" || it.state === "dropped";
  }

  function itemMarkerPoint(key) {
    var it = items[key];
    var v = new T.Vector3();
    it.obj.getWorldPosition(v);
    v.y += key === "hat" ? 0.77 : key === "letter" ? 0.84 : 0.60;
    return v;
  }

  function gooseHeadPoint() {
    var v = new T.Vector3();
    if (goose.rig && goose.rig.head) goose.rig.head.obj.getWorldPosition(v);
    else v.set(goose.x, 1.4, goose.z);
    v.y += 0.42;
    return v;
  }
  function hikerHeadPoint() {
    var v = new T.Vector3();
    if (hiker.rig && hiker.rig.head) hiker.rig.head.obj.getWorldPosition(v);
    else v.set(hiker.x, 1.4, hiker.z);
    v.y += 0.32;
    return v;
  }
  function sheepPoint(s) {
    return new T.Vector3(s.x, 0.98, s.z);
  }

  function activeTargets() {
    var list = [];
    if (state.holding) {
      var zid = ITEM_TO_ZONE[state.holding];
      if (zid) {
        var z = zones[zid];
        list.push({ id: "zone:" + zid, pos: z.markerPoint, radius: 82 });
      }
    } else {
      ["hat", "letter", "bread"].forEach(function (key) {
        if (itemAvailable(key)) {
          var pos = items[key].obj.getWorldPosition(new T.Vector3());
          list.push({ id: "item:" + key, pos: pos, radius: 45 });
        }
      });
      sheep.forEach(function (s, i) {
        list.push({ id: "sheep:" + i, pos: sheepPoint(s), radius: 62 });
      });
    }
    return list;
  }

  function findScreenTarget(clientX, clientY) {
    var list = activeTargets();
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var s = worldToScreen(list[i].pos);
      if (!s) continue;
      var d = Math.hypot(s.x - clientX, s.y - clientY);
      if (d <= list[i].radius && d < bestD) {
        bestD = d;
        best = list[i].id;
      }
    }
    return best;
  }

  function startPeck(faceYaw, midFn, doneFn) {
    goose.dest = null;
    goose.path = [];
    goose.pending = null;
    goose.dropMode = false;
    goose.action = {
      type: "peck", t: 0, dur: 0.56, faceYaw: faceYaw,
      midFn: midFn, doneFn: doneFn, midFired: false,
    };
  }

  function goTo(x, z, pending, dropMode) {
    goose.showHat = false;
    var p = resolvePosition(x, z, GOOSE_RADIUS);
    goose.dest = { x: p.x, z: p.z };
    goose.path = planPath(goose.x, goose.z, p.x, p.z);
    goose.pending = pending || null;
    goose.dropMode = !!dropMode;
    goose.stuckT = 0;
  }

  function handleTarget(id) {
    if (state.mode !== "play" || goose.action) return;
    var parts = String(id).split(":");
    var kind = parts[0];
    var key = parts[1];
    if (kind === "item") {
      if (state.holding) return;
      if (!itemAvailable(key)) return;
      var stand;
      if (key === "hat" && items.hat.state === "hiker") {
        stand = { x: hiker.x - 0.64, z: hiker.z + 0.92 };
      } else {
        items[key].obj.getWorldPosition(tmpVec);
        stand = standNear(tmpVec.x, tmpVec.z, 0.62);
      }
      var face = angleTo(stand.x, stand.z, items[key].obj.position.x, items[key].obj.position.z);
      goTo(stand.x, stand.z, { type: "pickup", item: key, faceYaw: face }, false);
    } else if (kind === "zone") {
      var zid = key;
      if (!state.holding) return;
      var z = zones[zid];
      if (!z || z.item !== state.holding) return;
      var faceZ = angleTo(z.stand.x, z.stand.z, z.center.x, z.center.z);
      goTo(z.stand.x, z.stand.z, { type: "deliver", zone: zid, item: state.holding, faceYaw: faceZ }, false);
    } else if (kind === "sheep") {
      var idx = parseInt(key, 10);
      var s = sheep[idx];
      if (!s) return;
      var st = standNear(s.x, s.z, 0.8);
      goTo(st.x, st.z, null, !!state.holding);
    }
  }

  function pickupNow(itemKey) {
    if (state.holding) return;
    var it = items[itemKey];
    if (!it || !itemAvailable(itemKey)) return;
    it.state = "held";
    state.holding = itemKey;
    if (Sound) Sound.pick();
    if (itemKey === "hat") {
      hikerReact(1.15);
      showBubble("！", hikerHeadPoint(), "alert");
    }
    showHint(ITEM_HINTS[itemKey], 4200);
  }

  function launchDelivery(zoneId, itemKey) {
    if (state.holding !== itemKey) return;
    var z = zones[zoneId];
    var it = items[itemKey];
    if (!z || !it) return;
    state.holding = null;
    it.state = "flying";
    var toPos = z.drop.clone();
    var toQuat = z.restQuat.clone();
    startFlight(it, toPos, toQuat, z.flightDur || 0.5, z.arc || 0.4, function () {
      finishDelivery(zoneId, itemKey);
    });
  }

  function startFlight(it, toPos, toQuat, dur, arc, onDone) {
    var f = {
      item: it,
      from: it.obj.position.clone(),
      to: toPos.clone(),
      fromQ: it.obj.quaternion.clone(),
      toQ: toQuat.clone(),
      t: 0, dur: dur, arc: arc, onDone: onDone,
    };
    it.flight = f;
    flights.push(f);
  }

  function groundRestQuat(key) {
    var yaw = goose.yaw + (Math.random() - 0.5) * 0.9;
    if (key === "hat") return new T.Quaternion().setFromEuler(new T.Euler(0.03, yaw, 0.05));
    if (key === "letter") return new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + 0.06, 0, yaw));
    return new T.Quaternion().setFromEuler(new T.Euler(0.02, yaw, 0.08));
  }
  var GROUND_REST_Y = { hat: 0.045, letter: 0.06, bread: 0.13 };

  function dropHeldAtCurrent() {
    if (!state.holding) return;
    var key = state.holding;
    var zoneId = ITEM_TO_ZONE[key];
    var z = zones[zoneId];
    if (dist2(goose.x, goose.z, z.center.x, z.center.z) < z.radius) {
      startPeck(angleTo(goose.x, goose.z, z.center.x, z.center.z), function () {
        launchDelivery(zoneId, state.holding || key);
      }, null);
      return;
    }
    var fx = goose.x + Math.sin(goose.yaw) * 0.5;
    var fz = goose.z + Math.cos(goose.yaw) * 0.5;
    var p = resolvePosition(fx, fz, GOOSE_RADIUS);
    state.holding = null;
    var it = items[key];
    it.state = "flying";
    var toPos = new T.Vector3(p.x, GROUND_REST_Y[key], p.z);
    startFlight(it, toPos, groundRestQuat(key), 0.36, 0.20, function () {
      it.state = "dropped";
      if (Sound) Sound.drop();
      if (state.mode === "play") showHint(ITEM_HINTS[key], 3200);
    });
  }

  function arriveGoose() {
    var pending = goose.pending;
    var dropMode = goose.dropMode;
    goose.pending = null;
    goose.dropMode = false;
    goose.dest = null;
    goose.path = [];
    if (pending && pending.type === "pickup") {
      var stealingHat = pending.item === "hat" && items.hat.state === "hiker";
      startPeck(pending.faceYaw, function () { pickupNow(pending.item); }, function () {
        if (stealingHat) goose.showHat = true;
      });
      goose.action.reachUp = stealingHat;
    } else if (pending && pending.type === "deliver") {
      startPeck(pending.faceYaw, function () {
        launchDelivery(pending.zone, pending.item);
      }, null);
    } else if (dropMode && state.holding) {
      var zid = ITEM_TO_ZONE[state.holding];
      var z = zones[zid];
      if (dist2(goose.x, goose.z, z.center.x, z.center.z) < z.radius) {
        startPeck(angleTo(goose.x, goose.z, z.center.x, z.center.z), function () {
          launchDelivery(zid, state.holding);
        }, null);
      } else {
        dropHeldAtCurrent();
      }
    }
  }

  function finishDelivery(zoneId, itemKey) {
    var it = items[itemKey];
    var z = zones[zoneId];
    it.state = "done";
    if (itemKey === "hat") {
      spawnSplash(z.drop.x, 0.85, z.drop.z, 18);
      spawnWaterRing(z.drop.x, z.drop.z, 1.0);
      spawnWaterRing(z.drop.x, z.drop.z, 1.5);
      if (Sound) Sound.splash();
      hikerReact(1.45);
      showBubble("！", hikerHeadPoint(), "alert");
    } else if (itemKey === "letter") {
      spawnPetals(z.drop.x, 0.55, z.drop.z, 12);
      if (Sound) Sound.drop();
    } else if (itemKey === "bread") {
      if (Sound) Sound.chirp();
      birdFeast(z.drop);
      spawnCrumbs(z.drop.x, z.drop.y + 0.05, z.drop.z, 10);
    }
    completeTask(itemKey);
  }

  function completeTask(id) {
    if (state.tasks[id]) return;
    state.tasks[id] = true;
    var node = taskEls[id];
    if (node) {
      node.classList.add("done", "pop");
      window.setTimeout(function () { node.classList.remove("pop"); }, 260);
    }
    if (Sound) Sound.stamp();
    if (TASK_IDS.every(function (x) { return state.tasks[x]; }) && !state.celebrateAt && state.mode === "play") {
      state.celebrateAt = state.time + 1.25;
    }
  }

  function hikerReact(dur) {
    if (!hiker.rig) return;
    hiker.reactT = Math.max(hiker.reactT || 0, dur || 1);
    hiker.reactMax = Math.max(hiker.reactMax || 1, hiker.reactT);
  }

  function scareSheep() {
    if (state.tasks.sheep) return;
    sheep.forEach(function (s, i) {
      s.hopT = 0.42;
      s.hopMax = 0.42;
      // Give each sheep its own clearing, away from the rocks and mailbox.
      var clearings = [[-1.89, -3.02], [-3.02, -0.80], [1.42, -2.65]];
      var p = resolvePosition(clearings[i][0], clearings[i][1], 0.39);
      s.tx = p.x; s.tz = p.z;
      s.state = "run";
      showBubble("咩！", sheepPoint(s), "baa");
      window.setTimeout(function () { if (Sound) Sound.baa(); }, i * 130);
    });
    state.swayBoost = Math.max(state.swayBoost, 0.8);
    completeTask("sheep");
  }

  function birdFeast(dropPos) {
    birds.forEach(function (b, i) {
      var ang = i * (Math.PI * 2 / birds.length) + 0.4;
      b.tx = dropPos.x + Math.cos(ang) * 0.36;
      b.tz = dropPos.z + Math.sin(ang) * 0.36;
      b.state = "feeding";
    });
  }

  function inHonkRange(s) {
    return dist2(goose.x, goose.z, s.x, s.z) < 3.5;
  }

  function doHonk() {
    if (!isInputMode() || goose.action) return;
    if (goose.honkCooldown > 0) return;
    goose.honkT = 0.64;
    goose.honkCooldown = 0.72;
    if (Sound) { Sound.init(); Sound.honk(); }
    showBubble("嘎！", gooseHeadPoint(), "honk");
    spawnShockwave(goose.x, goose.z);
    state.swayBoost = 1;
    if (dist2(goose.x, goose.z, hiker.x, hiker.z) < 5.4) {
      if (hiker.reactT <= 0) {
        hikerReact(0.95);
        showBubble("！", hikerHeadPoint(), "alert");
      }
    }
    if (!state.tasks.sheep) {
      var near = sheep.some(inHonkRange);
      if (near) scareSheep();
    } else {
      sheep.forEach(function (s) {
        if (inHonkRange(s)) {
          s.hopT = Math.max(s.hopT || 0, 0.3);
          s.hopMax = 0.3;
        }
      });
    }
    // A finished prank remains a toy, including after collecting the postcard.
    if (items.hat.state === "done" && dist2(goose.x, goose.z, zones.fountain.center.x, zones.fountain.center.z) < 2.65) {
      items.hat.bounce = 0.7;
      var water = zones.fountain.drop;
      spawnSplash(water.x, water.y, water.z, 12);
      spawnWaterRing(water.x, water.z, 0.85);
      if (Sound) Sound.splash();
    }
    var flower = zones.flowers.drop;
    if (dist2(goose.x, goose.z, flower.x, flower.z) < 1.65) {
      spawnPetals(flower.x, flower.y, flower.z, 17);
      if (items.letter.state === "done") items.letter.bounce = 0.8;
    }
    birds.forEach(function (b) {
      if (dist2(goose.x, goose.z, b.x, b.z) < 3.4) b.flutterT = Math.max(b.flutterT || 0, 0.7);
    });
  }

  // ---------------------------------------------------------------------------
  // Per-frame updates
  // ---------------------------------------------------------------------------
  function tickGoose(dt) {
    var g = goose;
    g._moving = false;
    if (g.honkCooldown > 0) g.honkCooldown = Math.max(0, g.honkCooldown - dt);
    if (g.honkT > 0) g.honkT = Math.max(0, g.honkT - dt);
    if (state.mode === "cover") return;
    if (g.action) return;
    if (g.showHat) g.yaw = lerpAngle(g.yaw, 1.08, 1 - Math.exp(-dt * 9));

    if (g.path && g.path.length) {
      var tgt = g.path[0];
      var dx = tgt.x - g.x;
      var dz = tgt.z - g.z;
      var dist = Math.hypot(dx, dz);
      if (dist <= 0.1) {
        g.path.shift();
        if (!g.path.length) arriveGoose();
        return;
      }
      var targetYaw = Math.atan2(dx, dz);
      g.yaw = lerpAngle(g.yaw, targetYaw, 1 - Math.exp(-dt * 11));
      var speed = 2.5;
      var step = Math.min(dist, speed * dt);
      var nx = g.x + (dx / dist) * step;
      var nz = g.z + (dz / dist) * step;
      var p = resolvePosition(nx, nz, GOOSE_RADIUS);
      var moved = Math.hypot(p.x - g.x, p.z - g.z);
      g.x = p.x;
      g.z = p.z;
      if (moved > 0.0004) {
        g._moving = true;
        g.stuckT = 0;
        g.walkPhase += moved * 6.2;
        var stepIdx = Math.floor(g.walkPhase / Math.PI);
        if (stepIdx !== g.lastStepIdx) {
          g.lastStepIdx = stepIdx;
          if (Sound) Sound.step(stepIdx % 2 === 0);
        }
      } else {
        g.stuckT += dt;
        if (g.stuckT > 0.9) {
          g.dest = null;
          g.path = [];
          g.pending = null;
          g.dropMode = false;
        }
      }
    }
  }

  function tickAction(dt) {
    var a = goose.action;
    if (!a) return;
    a.t += dt;
    if (a.faceYaw !== undefined) {
      goose.yaw = lerpAngle(goose.yaw, a.faceYaw, 1 - Math.exp(-dt * 18));
    }
    if (!a.midFired && a.t >= a.dur * 0.46) {
      a.midFired = true;
      if (a.midFn) a.midFn();
    }
    if (a.t >= a.dur) {
      goose.action = null;
      if (a.doneFn) a.doneFn();
    }
  }

  function poseGoose(dt) {
    var r = goose.rig;
    if (!r || !r.body) return;
    resetRig(r.body); resetRig(r.neck); resetRig(r.head);
    resetRig(r.beakTop); resetRig(r.beakBottom);
    resetRig(r.wingL); resetRig(r.wingR);
    resetRig(r.legL); resetRig(r.legR); resetRig(r.tail);

    goose.root.position.set(goose.x, 0, goose.z);
    goose.root.rotation.y = goose.yaw;
    goose.root.rotation.x = 0;
    goose.root.rotation.z = 0;

    var t = state.time;
    var moving = goose._moving;
    var phase = goose.walkPhase;

    r.body.obj.position.y += Math.sin(t * 1.8 + 0.4) * 0.015;
    r.body.obj.rotation.z = Math.sin(t * 0.9) * 0.015;
    r.neck.obj.rotation.y = Math.sin(t * 1.1) * 0.065;
    r.neck.obj.rotation.x = r.neck.rot.x + Math.sin(t * 0.8) * 0.025;
    r.head.obj.rotation.y = Math.sin(t * 0.63 + 1.0) * 0.1;
    r.head.obj.rotation.x = r.head.rot.x + Math.sin(t * 1.3) * 0.015;
    r.tail.obj.rotation.y = Math.sin(t * 2.2) * 0.08;

    if (!moving && !goose.action && !state.holding) {
      r.head.obj.rotation.y += 0.29 * Math.sin(t * 1.2);
    }
    if (moving) {
      var s = Math.sin(phase);
      r.body.obj.position.y += Math.abs(s) * 0.035;
      r.body.obj.rotation.z += s * 0.1;
      r.body.obj.rotation.x = r.body.rot.x + 0.03 + Math.sin(phase * 2) * 0.02;
      // A webbed foot swings forward, lifts clear, then plants on the return stroke.
      r.legL.obj.rotation.x = r.legL.rot.x - s * 0.59;
      r.legR.obj.rotation.x = r.legR.rot.x + s * 0.59;
      r.legL.obj.position.y += Math.max(0, Math.cos(phase)) * 0.098;
      r.legR.obj.position.y += Math.max(0, -Math.cos(phase)) * 0.098;
      r.neck.obj.rotation.x += Math.sin(phase * 2) * 0.05;
      r.neck.obj.rotation.y += Math.sin(phase) * 0.04;
      r.head.obj.rotation.x += Math.sin(phase * 2 + 0.6) * 0.04;
    }

    if (goose.action && goose.action.type === "peck") {
      var pp = clamp(goose.action.t / goose.action.dur, 0, 1);
      var pe = Math.sin(Math.PI * pp);
      var up = goose.action.reachUp;
      r.neck.obj.rotation.x += (up ? -0.09 : 0.95) * pe;
      r.head.obj.rotation.x += (up ? -0.18 : 0.4) * pe;
      r.body.obj.position.y += (up ? 0.08 : -0.07) * pe;
      r.body.obj.rotation.x += (up ? -0.08 : 0.12) * pe;
      r.wingL.obj.rotation.z += 0.2 * pe;
      r.wingR.obj.rotation.z -= 0.2 * pe;
      r.beakTop.obj.rotation.x -= 0.12 * pe;
      r.beakBottom.obj.rotation.x += 0.12 * pe;
    }

    var honkEnv = 0;
    if (state.mode === "cover") {
      honkEnv = 0.18 + 0.04 * Math.sin(state.time * 2.2);
    } else if (goose.honkT > 0) {
      var hp = 1 - goose.honkT / 0.64;
      honkEnv = Math.sin(Math.PI * clamp(hp, 0, 1));
    }
    if (honkEnv > 0) {
      r.body.obj.rotation.x -= 0.08 * honkEnv;
      r.body.obj.position.y += 0.035 * honkEnv;
      r.neck.obj.rotation.x -= 0.22 * honkEnv;
      r.neck.obj.scale.y = 1 + 0.1 * honkEnv;
      r.head.obj.rotation.x -= 0.16 * honkEnv;
      r.beakTop.obj.rotation.x -= 0.42 * honkEnv;
      r.beakBottom.obj.rotation.x += 0.46 * honkEnv;
      r.wingL.obj.rotation.y += 0.85 * honkEnv;
      r.wingR.obj.rotation.y -= 0.85 * honkEnv;
      r.wingL.obj.rotation.x -= 0.15 * honkEnv;
      r.wingR.obj.rotation.x -= 0.15 * honkEnv;
      r.tail.obj.rotation.x -= 0.3 * honkEnv;
      r.tail.obj.rotation.y += Math.sin(state.time * 30) * 0.05 * honkEnv;
    }
  }

  function tickHiker(dt) {
    if (!hiker.rig || !hiker.rig.body) return;
    if (hiker.reactT > 0) hiker.reactT = Math.max(0, hiker.reactT - dt);
    var p = hiker.reactT > 0 ? clamp(1 - hiker.reactT / (hiker.reactMax || 1), 0, 1) : 1;
    var env = hiker.reactT > 0 ? Math.sin(Math.PI * p) : 0;
    if (state.mode === "cover") env = 0.82 + 0.08 * Math.sin(state.time * 2.6);

    resetRig(hiker.rig.body);
    resetRig(hiker.rig.head);
    resetRig(hiker.rig.armL);
    resetRig(hiker.rig.armR);
    resetRig(hiker.rig.staff);

    hiker.root.rotation.y = hiker.rootYaw;
    var t = state.time;
    hiker.rig.body.obj.position.y += Math.sin(t * 1.6) * 0.008;
    hiker.rig.body.obj.rotation.z = Math.sin(t * 0.8) * 0.01;

    var ang = Math.atan2(goose.x - hiker.x, goose.z - hiker.z);
    var local = clamp(wrapAngle(ang - hiker.rootYaw), -0.85, 0.85);
    hiker.lookYaw += (local - hiker.lookYaw) * Math.min(1, dt * 4);
    hiker.rig.head.obj.rotation.y = hiker.lookYaw * 0.55;
    hiker.rig.head.obj.rotation.x = hiker.rig.head.rot.x + Math.sin(t * 1.1) * 0.02;

    if (env > 0) {
      hiker.rig.body.obj.position.y += 0.22 * env;
      hiker.rig.body.obj.rotation.x = hiker.rig.body.rot.x - 0.1 * env;
      hiker.rig.armL.obj.rotation.x = hiker.rig.armL.rot.x - 2.05 * env;
      hiker.rig.armR.obj.rotation.x = hiker.rig.armR.rot.x - 1.7 * env;
      hiker.rig.armL.obj.rotation.z = hiker.rig.armL.rot.z - 0.55 * env;
      hiker.rig.armR.obj.rotation.z = hiker.rig.armR.rot.z + 0.45 * env;
      hiker.rig.head.obj.rotation.x -= 0.1 * env;
      hiker.rig.staff.obj.rotation.z = hiker.rig.staff.rot.z + Math.sin(t * 34) * 0.12 * env;
      hiker.rig.staff.obj.rotation.x = hiker.rig.staff.rot.x + 0.15 * env;
    }
  }

  function tickSheep(dt) {
    for (var i = 0; i < sheep.length; i++) {
      var s = sheep[i];
      if (s.hopT > 0) s.hopT = Math.max(0, s.hopT - dt);
      if (s.state === "idle" && state.tasks.sheep) {
        s.yaw = lerpAngle(s.yaw, angleTo(s.x, s.z, goose.x, goose.z), 1 - Math.exp(-dt * 2));
      }
      if (s.state === "run") {
        var dx = s.tx - s.x, dz = s.tz - s.z;
        var dist = Math.hypot(dx, dz);
        if (dist < 0.08) {
          s.state = "idle";
        } else {
          var targetYaw = Math.atan2(dx, dz);
          s.yaw = lerpAngle(s.yaw, targetYaw, 1 - Math.exp(-dt * 12));
          var step = Math.min(dist, 2.9 * dt);
          var p = resolvePosition(s.x + (dx / dist) * step, s.z + (dz / dist) * step, 0.35);
          s.x = p.x;
          s.z = p.z;
        }
      }
      var hopY = 0;
      if (s.hopT > 0) {
        var hp = 1 - s.hopT / (s.hopMax || 0.42);
        hopY = Math.sin(Math.PI * clamp(hp, 0, 1)) * 0.38;
      }
      var bob = s.state === "idle" ? Math.sin(state.time * 1.5 + s.phase) * 0.012 : 0;
      s.root.position.set(s.x, hopY + bob, s.z);
      s.root.rotation.y = s.yaw;
    }
  }

  function tickBirds(dt) {
    for (var i = 0; i < birds.length; i++) {
      var b = birds[i];
      if (b.flutterT > 0) b.flutterT = Math.max(0, b.flutterT - dt);
      resetRig(b.wingL);
      resetRig(b.wingR);
      var hop = 0;
      if (b.state === "feeding") {
        var dx = b.tx - b.x, dz = b.tz - b.z;
        var dist = Math.hypot(dx, dz);
        if (dist > 0.05) {
          b.yaw = lerpAngle(b.yaw, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12));
          var step = Math.min(dist, 2.35 * dt);
          b.x += (dx / dist) * step;
          b.z += (dz / dist) * step;
          hop = Math.abs(Math.sin(state.time * 12 + b.phase)) * 0.09;
          b.flutterT = Math.max(b.flutterT, 0.15);
        } else {
          hop = Math.abs(Math.sin(state.time * 7 + b.phase)) * 0.025;
        }
      } else {
        hop = Math.max(0, Math.sin(state.time * 0.9 + b.phase)) * 0.015;
        b.root.rotation.y = b.yaw + Math.sin(state.time * 0.6 + b.phase) * 0.15;
      }
      if (b.state === "feeding" && b.flutterT > 0.15) {
        hop += Math.sin(Math.PI * (b.flutterT - 0.15) / 0.55) * 0.73;
      }
      b.root.position.set(b.x, hop, b.z);
      if (b.state !== "idle") b.root.rotation.y = b.yaw;
      var flap = (b.flutterT > 0 ? 1 : 0.18) * (0.5 + 0.5 * Math.abs(Math.sin(state.time * 16 + b.phase)));
      if (b.wingL) b.wingL.obj.rotation.y = b.wingL.rot.y + 0.7 * flap;
      if (b.wingR) b.wingR.obj.rotation.y = b.wingR.rot.y - 0.7 * flap;
    }
  }

  function tickSway(dt) {
    state.swayBoost = Math.max(0, state.swayBoost - dt * 1.7);
    var boost = 1 + state.swayBoost * 2.1;
    for (var i = 0; i < swayParts.length; i++) {
      var s = swayParts[i];
      var w = state.time * s.speed + s.phase;
      s.obj.rotation.x = s.rot.x + Math.sin(w) * s.amp * boost;
      s.obj.rotation.z = s.rot.z + Math.sin(w * 1.37 + 0.7) * s.amp * 0.8 * boost;
    }
  }

  function updateItems(dt) {
    if (items.hat.state === "hiker") {
      // Anchor the brim to the moving hairline, including the startled hop.
      var head = hiker.rig.head.obj;
      items.hat.obj.position.set(0, 0.149, 0.01).applyMatrix4(head.matrixWorld);
      head.getWorldQuaternion(items.hat.obj.quaternion);
    }
    if (state.holding) {
      var it = items[state.holding];
      if (it && it.state === "held") {
        var yaw = goose.yaw;
        // Follow the local bill tip through head turns and the peck arc.
        var extension = state.holding === "bread" ? 0.63 : state.holding === "hat" ? 0.68 : 0.49;
        tmpVec.set(0, -0.065, extension).applyMatrix4(goose.rig.head.obj.matrixWorld);
        if (state.holding === "hat") tmpVec.y -= 0.045;
        it.obj.position.lerp(tmpVec, 1 - Math.exp(-dt * 28));
        var e;
        if (state.holding === "hat") e = new T.Euler(0.12, yaw * 0.35 + 0.25, 0.18);
        else if (state.holding === "letter") e = new T.Euler(0.1, yaw * 0.3 + 0.35, 0.35);
        else e = new T.Euler(0.1, yaw * 0.4 + 0.7, 0.32);
        var q = new T.Quaternion().setFromEuler(e);
        it.obj.quaternion.slerp(q, Math.min(1, dt * 14));
      }
    }
    if (items.hat && items.hat.state === "done") {
      var hat = items.hat;
      hat.bounce = Math.max(0, (hat.bounce || 0) - dt);
      var jump = Math.sin(Math.PI * hat.bounce / 0.7);
      hat.obj.position.y = 0.90 + Math.sin(state.time * 2.1) * 0.018 + jump * 0.66;
      hat.obj.rotation.z = Math.sin(state.time * 1.6) * 0.035 + jump * 0.53;
    }
    var letter = items.letter;
    if (letter.state === "done" && letter.bounce > 0) {
      letter.bounce = Math.max(0, letter.bounce - dt);
      letter.obj.position.y = zones.flowers.drop.y + 0.88 * Math.sin(Math.PI * letter.bounce / 0.8);
    }
  }

  function updateMarkers() {
    var play = state.mode === "play";
    var actionable = play && !goose.action;
    var notHolding = !state.holding;
    var active = [];
    var seen = {};
    function place(id, show, worldPos) {
      var m = markers[id];
      if (!m) return;
      seen[id] = true;
      if (!show) {
        if (m.el.style.display !== "none") m.el.style.display = "none";
        return;
      }
      if (!worldPos) {
        m.el.style.display = "none";
        return;
      }
      var s = worldToScreen(worldPos);
      if (!s) {
        m.el.style.display = "none";
        return;
      }
      // Keep the icon above the silhouette even on small screens.
      if (id.indexOf("item:") === 0) {
        var origin = items[id.split(":")[1]].obj.getWorldPosition(tmpVec);
        var base = worldToScreen(origin);
        if (base) {
          s.y = Math.min(s.y, base.y - 37);
          if (id === "item:hat" && items.hat.state === "hiker") {
            s.x = base.x + 39;
            s.y = base.y - 32;
          } else if (id === "item:letter" && items.letter.state === "free") {
            s.x = base.x - 28;
            s.y = base.y - 28;
          }
        }
      }
      active.push({ m: m, x: s.x, y: s.y });
    }
    place("item:hat", actionable && notHolding && itemAvailable("hat"), actionable && itemAvailable("hat") ? itemMarkerPoint("hat") : null);
    place("item:letter", actionable && notHolding && itemAvailable("letter"), actionable && itemAvailable("letter") ? itemMarkerPoint("letter") : null);
    place("item:bread", actionable && notHolding && itemAvailable("bread"), actionable && itemAvailable("bread") ? itemMarkerPoint("bread") : null);
    place("zone:fountain", actionable && state.holding === "hat", zones.fountain.markerPoint);
    place("zone:flowers", actionable && state.holding === "letter", zones.flowers.markerPoint);
    place("zone:birds", actionable && state.holding === "bread", zones.birds.markerPoint);

    // Keep markers from stacking on top of each other on narrow screens.
    var minD = window.innerWidth < 480 ? 49 : 54;
    for (var iter = 0; iter < 3; iter++) {
      for (var i = 0; i < active.length; i++) {
        for (var j = i + 1; j < active.length; j++) {
          var a = active[i], b = active[j];
          var dx = b.x - a.x, dy = b.y - a.y;
          var d = Math.hypot(dx, dy);
          if (d >= minD) continue;
          if (d < 0.01) { dx = 0; dy = 1; d = 1; }
          var push = (minD - d) * 0.5;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
    }
    var margin = 30;
    active.forEach(function (it) {
      var x = clamp(it.x, margin, window.innerWidth - margin);
      var y = clamp(it.y, margin, window.innerHeight - margin);
      it.m.el.style.display = "";
      it.m.el.style.left = x + "px";
      it.m.el.style.top = y + "px";
    });
  }

  function updateGroundCues() {
    var activeZone = state.holding ? ITEM_TO_ZONE[state.holding] : null;
    var rings = zones._rings || {};
    Object.keys(rings).forEach(function (zid) {
      var ring = rings[zid];
      var on = state.mode === "play" && activeZone === zid;
      ring.visible = on;
      if (on) {
        var base = ring.userData.baseScale || 1;
        var pulse = 0.94 + 0.09 * Math.sin(state.time * 3.6);
        ring.scale.setScalar(base * pulse);
        ring.material.opacity = 0.42 + 0.2 * Math.sin(state.time * 3.6);
      }
    });
  }

  function updateSheepCue() {
    var near = false;
    if (state.mode === "play" && !state.tasks.sheep) {
      for (var i = 0; i < sheep.length; i++) {
        if (inHonkRange(sheep[i])) { near = true; break; }
      }
    }
    if (el.sheepCue) el.sheepCue.hidden = !near;
    if (el.btnHonk) el.btnHonk.classList.toggle("ready", near);
  }

  function updateCamera(dt) {
    var w = window.innerWidth, h = Math.max(1, window.innerHeight);
    var aspect = w / h;
    var targetHalfH;
    if (state.mode === "cover") {
      targetHalfH = Math.max(3.31, 5.6 / aspect);
    } else if (state.mode === "start") {
      targetHalfH = aspect >= 1.2 ? Math.max(5.2, 8.55 / aspect) : Math.max(6.1, 5.65 / aspect);
    } else if (aspect < 0.68) {
      targetHalfH = Math.max(5.2, 4.22 / aspect);
    } else {
      targetHalfH = Math.max(4.45, 6.0 / aspect);
    }
    if (state.mode === "cover") cam.halfH = targetHalfH;
    else cam.halfH += (targetHalfH - cam.halfH) * (1 - Math.exp(-dt * 3.6));

    camera.top = cam.halfH;
    camera.bottom = -cam.halfH;
    camera.left = -cam.halfH * aspect;
    camera.right = cam.halfH * aspect;
    camera.updateProjectionMatrix();

    var fx, fz;
    if (state.mode === "cover") {
      fx = -0.24; fz = 0.08;
    } else if (state.mode === "start") {
      fx = aspect >= 1.2 ? -2.84 : 0;
      fz = aspect >= 1.2 ? -0.76 : 2.03;
    } else {
      var follow = aspect < 0.9 ? 0.32 : 0.18;
      var maxOff = aspect < 0.9 ? 2.6 : 1.8;
      fx = clamp(goose.x * follow, -maxOff, maxOff);
      fz = clamp(goose.z * follow, -maxOff, maxOff) - 0.64;
    }
    var k = 1 - Math.exp(-dt * 3.8);
    cam.focusX += (fx - cam.focusX) * k;
    cam.focusZ += (fz - cam.focusZ) * k;
    camera.position.set(cam.focusX, 22.5, cam.focusZ + 29);
    camera.lookAt(cam.focusX, 0.30, cam.focusZ);
    camera.updateMatrixWorld(true);
  }

  function checkComplete() {
    if (state.mode === "play" && state.celebrateAt > 0 && state.time >= state.celebrateAt) {
      openComplete();
    }
  }

  // Photograph this run without the HUD, independently of the play viewport.
  // The next frame renders the normal camera again before presenting the canvas.
  var landscape = new Image();
  landscape.src = "backdrop.jpg?v=3";
  function takePostcard() {
    if (!landscape.naturalWidth) return;
    var photo = document.createElement("canvas");
    photo.width = 960;
    photo.height = 600;
    var ctx = photo.getContext("2d");
    if (!ctx) return;
    var shot = camera.clone();
    shot.left = -7.6;
    shot.right = 7.6;
    shot.top = 4.75;
    shot.bottom = -4.75;
    shot.position.set(0, 22.5, 28.22);
    shot.lookAt(0, 0.30, -0.78);
    shot.updateProjectionMatrix();
    renderer.render(scene, shot);
    ctx.drawImage(landscape, 0, 0, photo.width, photo.height);
    ctx.drawImage(el.canvas, 0, 0, photo.width, photo.height);
    el.postcardImg.src = photo.toDataURL("image/jpeg", 0.91);
  }

  function openComplete() {
    state.celebrateAt = 0;
    state.mode = "complete";
    state.holding = null;
    goose.dest = null;
    goose.path = [];
    goose.pending = null;
    goose.dropMode = false;
    goose.action = null;
    el.hint.hidden = true;
    el.sheepCue.hidden = true;
    el.btnHonk.classList.remove("ready");
    if (state.postcards < 1) {
      state.postcards = 1;
      writeSave();
    }
    refreshPostcardNote();
    spawnPetals(goose.x, 0.6, goose.z, 26);
    takePostcard();
    el.completeScreen.hidden = false;
    if (Sound) Sound.happy();
  }

  function resetLevel() {
    state.tasks = { hat: false, letter: false, sheep: false, bread: false };
    state.holding = null;
    state.celebrateAt = 0;
    state.swayBoost = 0;

    goose.dest = null;
    goose.path = [];
    goose.pending = null;
    goose.dropMode = false;
    goose.action = null;
    goose.honkT = 0;
    goose.honkCooldown = 0;
    goose.x = LAYOUT.goose.x;
    goose.z = LAYOUT.goose.z;
    goose.yaw = LAYOUT.goose.yaw;
    goose.showHat = false;
    goose.walkPhase = 0;
    goose.lastStepIdx = 0;
    goose.stuckT = 0;
    goose._moving = false;

    Object.keys(items).forEach(function (key) {
      var it = items[key];
      it.flight = null;
      it.bounce = 0;
      it.state = key === "hat" ? "hiker" : "free";
      it.obj.position.copy(it.initialPos);
      it.obj.quaternion.copy(it.initialQuat);
      it.obj.visible = true;
    });
    flights.length = 0;

    hiker.reactT = 0;
    hiker.reactMax = 1;
    hiker.lookYaw = 0;

    sheep.forEach(function (s) {
      s.x = s.homeX; s.z = s.homeZ;
      s.yaw = s.homeYaw;
      s.state = "idle";
      s.tx = s.homeX; s.tz = s.homeZ;
      s.hopT = 0;
      s.root.position.set(s.homeX, 0, s.homeZ);
      s.root.rotation.y = s.homeYaw;
    });

    birds.forEach(function (b) {
      b.x = b.homeX; b.z = b.homeZ;
      b.yaw = b.homeYaw;
      b.tx = b.homeX; b.tz = b.homeZ;
      b.state = "idle";
      b.flutterT = 0;
      b.root.position.set(b.homeX, b.homeY, b.homeZ);
      b.root.rotation.y = b.homeYaw;
    });

    // clear particles and short-lived effects
    for (var i = 0; i < particles.length; i++) {
      particles[i].active = false;
      particles[i].mesh.visible = false;
    }
    for (var e = effects.length - 1; e >= 0; e--) {
      scene.remove(effects[e].mesh);
      effects[e].mesh.material.dispose();
      effects.splice(e, 1);
    }

    clearBubbles();
    hideHint();
    updateChecklist();
    el.completeScreen.hidden = true;
  }

  // ---------------------------------------------------------------------------
  // Mode transitions / input
  // ---------------------------------------------------------------------------
  function beginPlay() {
    state.mode = "play";
    el.startScreen.hidden = true;
    el.completeScreen.hidden = true;
    el.hud.hidden = false;
    el.btnHonk.hidden = false;
    if (Sound) Sound.init();
    showHint("点点草地，带大鹅去捣蛋", 4200);
  }

  function onStartClick() {
    if (!state.loaded) return;
    if (Sound) Sound.init();
    resetLevel();
    beginPlay();
  }

  function onResetClick() {
    if (!state.loaded) return;
    resetLevel();
    state.mode = "play";
    el.hud.hidden = false;
    el.btnHonk.hidden = false;
    el.startScreen.hidden = true;
    showHint("重新开始，继续捣蛋", 2400);
  }

  function onKeepClick() {
    el.completeScreen.hidden = true;
    state.mode = "done";
    hideHint();
  }

  function onReplayClick() {
    if (Sound) Sound.init();
    resetLevel();
    state.mode = "play";
    el.completeScreen.hidden = true;
    el.hud.hidden = false;
    el.btnHonk.hidden = false;
    showHint("点点草地，带大鹅去捣蛋", 3600);
  }

  function onCanvasPointerDown(ev) {
    if (!isInputMode()) return;
    if (goose.action) return;
    if (ev.button !== undefined && ev.button !== 0 && ev.pointerType === "mouse") return;
    var hit = findScreenTarget(ev.clientX, ev.clientY);
    if (hit) {
      handleTarget(hit);
      return;
    }
    var g = pointerToGround(ev.clientX, ev.clientY);
    if (!g) return;
    var p = resolvePosition(g.x, g.z, GOOSE_RADIUS);
    if (state.holding) goTo(p.x, p.z, null, true);
    else goTo(p.x, p.z, null, false);
  }

  function setupInput() {
    el.canvas.addEventListener("pointerdown", onCanvasPointerDown);
    el.btnHonk.addEventListener("click", function () {
      if (Sound) Sound.init();
      doHonk();
    });
    el.btnStart.addEventListener("click", onStartClick);
    el.btnReset.addEventListener("click", onResetClick);
    el.btnKeep.addEventListener("click", onKeepClick);
    el.btnReplay.addEventListener("click", onReplayClick);
    el.btnMute.addEventListener("click", function () {
      if (!Sound) return;
      Sound.toggle();
      updateMuteUI();
    });
    el.btnReload.addEventListener("click", function () { window.location.reload(); });

    window.addEventListener("keydown", function (ev) {
      if (ev.key === " " || ev.code === "Space") {
        if (!isInputMode()) return;
        ev.preventDefault();
        if (Sound) Sound.init();
        doHonk();
        return;
      }
      if (!isInputMode() || goose.action) return;
      var map = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0],
      };
      var mv = map[ev.code];
      if (!mv) return;
      ev.preventDefault();
      var p = resolvePosition(goose.x + mv[0] * 1.25, goose.z + mv[1] * 1.25, GOOSE_RADIUS);
      if (state.holding) goTo(p.x, p.z, null, true);
      else goTo(p.x, p.z, null, false);
    });
  }

  function setupCoverMode() {
    document.body.classList.add("cover-mode");
    state.mode = "cover";
    resetLevel();
    state.mode = "cover";
    if (el.startScreen) el.startScreen.hidden = true;
    if (el.hud) el.hud.hidden = true;
    if (el.btnHonk) el.btnHonk.hidden = true;
    if (el.hint) el.hint.hidden = true;
    if (el.completeScreen) el.completeScreen.hidden = true;
    goose.x = -1.33;
    goose.z = 2.82;
    goose.yaw = 1.28;
    goose.showHat = false;
    goose.walkPhase = 0;
    state.holding = "hat";
    items.hat.state = "held";
    items.hat.obj.position.set(goose.x + 0.3, 1.18, goose.z + 0.5);
    items.hat.obj.quaternion.setFromEuler(new T.Euler(0.1, 0.45, 0.1));
    hiker.reactT = 0;
    cam.focusX = 0.10;
    cam.focusZ = 0.0;
  }

  function debugApi() {
    return {
      state: state,
      goose: goose,
      hiker: hiker,
      items: items,
      zones: zones,
      sheep: sheep,
      birds: birds,
      doHonk: doHonk,
      handleTarget: handleTarget,
      resetLevel: resetLevel,
      openComplete: openComplete,
      beginPlay: beginPlay,
      findScreenTarget: findScreenTarget,
    };
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------
  function frame() {
    window.requestAnimationFrame(frame);
    var dt = Math.min(clock.getDelta(), 0.05);
    state.time += dt;
    Style.uniforms.uTime.value = state.time;

    if (!state.loaded) {
      updateCamera(dt);
      renderer.render(scene, camera);
      return;
    }

    updateCamera(dt);
    tickGoose(dt);
    tickAction(dt);
    poseGoose(dt);
    tickHiker(dt);
    tickSheep(dt);
    tickBirds(dt);
    tickSway(dt);

    goose.root.updateMatrixWorld(true);
    hiker.root.updateMatrixWorld(true);
    updateItems(dt);
    tickEffects(dt);

    updateMarkers();
    updateGroundCues();
    updateSheepCue();
    checkComplete();

    renderer.render(scene, camera);
    loadedFrames++;
    if (!window.__honkReady && loadedFrames > 2) window.__honkReady = true;
  }

  function resize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.5 : 2));
    renderer.setSize(w, h, false);
  }

  function boot() {
    el = {
      canvas: document.getElementById("scene-canvas"),
      backdrop: document.getElementById("backdrop"),
      hud: document.getElementById("hud"),
      taskList: document.getElementById("task-list"),
      btnHonk: document.getElementById("btn-honk"),
      hint: document.getElementById("hint"),
      sheepCue: document.getElementById("sheep-cue"),
      startScreen: document.getElementById("start-screen"),
      btnStart: document.getElementById("btn-start"),
      postcardNote: document.getElementById("postcard-note"),
      completeScreen: document.getElementById("complete-screen"),
      btnKeep: document.getElementById("btn-keep"),
      btnReplay: document.getElementById("btn-replay"),
      btnMute: document.getElementById("btn-mute"),
      btnReset: document.getElementById("btn-reset"),
      markers: document.getElementById("markers"),
      bubbles: document.getElementById("bubbles"),
      errorBox: document.getElementById("error-box"),
      errorText: document.getElementById("error-text"),
      btnReload: document.getElementById("btn-reload"),
      postcardImg: document.getElementById("postcard-img"),
    };

    buildTaskUI();
    buildMarkers();
    if (Icons.reset) el.btnReset.innerHTML = Icons.reset;
    var postcardIcons = document.querySelector(".postcard-icons");
    if (postcardIcons) {
      postcardIcons.innerHTML = ["hat", "letter", "sheep", "bread"].map(function (key) {
        return '<span class="postcard-icon" aria-hidden="true">' + (Icons[key] || "") + "</span>";
      }).join("");
    }

    var save = loadSave();
    state.postcards = save.postcards;
    refreshPostcardNote();
    updateMuteUI();

    setupRenderer();
    setupInput();
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", function () { window.setTimeout(resize, 120); });
    window.addEventListener("pointerdown", function () { if (Sound) Sound.init(); }, { once: true });

    loadScene().then(onSceneLoaded).catch(onSceneError);

    window.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
