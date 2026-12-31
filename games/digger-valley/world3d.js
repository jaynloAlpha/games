(function (root) {
  "use strict";

  var THREE = root.THREE;
  var BV = root.BananzaVoxel3D;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function damp(a, b, lambda, dt) {
    return lerp(a, b, 1 - Math.exp(-lambda * dt));
  }

  function angleLerp(a, b, t) {
    var diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  // Convert hex color cleanly from sRGB to Linear space (fixes Three.js r149 double-gamma washout!)
  function srgb(hex) {
    return new THREE.Color(hex).convertSRGBToLinear();
  }

  // ==================== PROCEDURAL PAINTERLY TEXTURES & GEOMETRY HELPERS ====================
  function makeContactShadowTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 6, 64, 64, 61);
    g.addColorStop(0, "rgba(24, 38, 22, 0.68)");
    g.addColorStop(0.52, "rgba(26, 44, 28, 0.34)");
    g.addColorStop(1, "rgba(26, 44, 28, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function makeLeafSprigTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "#ffffff";
    // Hand-painted cluster of 5 overlapping olive/cypress gouache leaf dabs
    var leaves = [
      [64, 52, 22, 36, 0.0],
      [40, 66, 19, 32, -0.52],
      [88, 66, 19, 32, 0.52],
      [48, 86, 18, 28, -0.88],
      [80, 86, 18, 28, 0.88],
      [64, 78, 24, 26, 0.0],
    ];
    for (var i = 0; i < leaves.length; i++) {
      var lf = leaves[i];
      ctx.save();
      ctx.translate(lf[0], lf[1]);
      ctx.rotate(lf[4]);
      ctx.beginPath();
      ctx.ellipse(0, 0, lf[2], lf[3], 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    var tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeBrushReticleTexture() {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    var g = ctx.createRadialGradient(128, 128, 10, 128, 128, 114);
    g.addColorStop(0, "rgba(255, 255, 255, 0.34)");
    g.addColorStop(0.68, "rgba(255, 255, 255, 0.14)");
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();

    // Soft painterly gouache dashed outer ring
    ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    var segs = 12;
    for (var i = 0; i < segs; i++) {
      var a0 = (i / segs) * Math.PI * 2 + 0.08;
      var a1 = ((i + 0.58) / segs) * Math.PI * 2 + 0.08;
      ctx.beginPath();
      ctx.arc(128, 128, 106, a0, a1);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeStumpRingTexture() {
    var c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#d5c7a8";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#a38f6d";
    ctx.lineWidth = 3.2;
    for (var r = 9; r <= 56; r += 10) {
      ctx.beginPath();
      ctx.arc(64, 64, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#8f7b5c";
    ctx.beginPath();
    ctx.arc(64, 64, 4.5, 0, Math.PI * 2);
    ctx.fill();
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeSoftCloudPuffTexture() {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    // Two-tone watercolor clouds matching A Monster's Expedition: cool sea-teal underside + creamy sunlit billows
    var puffs = [
      [128, 156, 100, "rgba(88, 166, 162, 0.64)", "rgba(88, 166, 162, 0)"],
      [82, 150, 74, "rgba(102, 178, 172, 0.54)", "rgba(102, 178, 172, 0)"],
      [174, 148, 72, "rgba(102, 178, 172, 0.52)", "rgba(102, 178, 172, 0)"],
      [126, 112, 92, "rgba(253, 255, 250, 0.95)", "rgba(248, 254, 249, 0)"],
      [82, 120, 70, "rgba(251, 255, 249, 0.88)", "rgba(246, 253, 248, 0)"],
      [172, 120, 68, "rgba(251, 255, 249, 0.86)", "rgba(246, 253, 248, 0)"],
    ];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var g = ctx.createRadialGradient(p[0], p[1], p[2] * 0.16, p[0], p[1], p[2]);
      g.addColorStop(0, p[3]);
      g.addColorStop(0.58, p[3].replace(/[\d.]+\)$/, "0.48)"));
      g.addColorStop(1, p[4]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2);
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeTreadMarkTexture() {
    var c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = "rgba(74, 46, 22, 0.55)";
    for (var y = 10; y <= 46; y += 18) {
      ctx.beginPath();
      ctx.rect(8, y, 48, 10);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(52, 31, 14, 0.35)";
    ctx.fillRect(14, 6, 6, 52);
    ctx.fillRect(44, 6, 6, 52);
    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Handcrafted chamfered rounded-box geometry (eliminates sharp 90-deg Lego corners on excavator & mine-cart!)
  function makeRoundedBoxGeo(w, h, d, radius) {
    var r = Math.min(radius || 0.08, w * 0.38, h * 0.38, d * 0.38);
    var hw = Math.max(0.01, w * 0.5 - r);
    var hh = Math.max(0.01, h * 0.5 - r);
    var shape = new THREE.Shape();
    shape.moveTo(-hw, -hh - r);
    shape.lineTo(hw, -hh - r);
    shape.absarc(hw, -hh, r, -Math.PI * 0.5, 0, false);
    shape.lineTo(hw + r, hh);
    shape.absarc(hw, hh, r, 0, Math.PI * 0.5, false);
    shape.lineTo(-hw, hh + r);
    shape.absarc(-hw, hh, r, Math.PI * 0.5, Math.PI, false);
    shape.lineTo(-hw - r, -hh);
    shape.absarc(-hw, -hh, r, Math.PI, Math.PI * 1.5, false);

    var depthInner = Math.max(0.01, d - r * 2);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depthInner,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: r * 0.55,
      bevelThickness: r,
      curveSegments: 4,
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  }

  // Organic ruffled gouache foliage billow (soft botanical lobes + outward dome normals, zero sharp low-poly origami cones!)
  function createPainterlyLeafBillowGeo(seedOffset) {
    var sd = seedOffset || 0;
    var geo = new THREE.IcosahedronGeometry(0.54, 2);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var ang = Math.atan2(z, x);
      var lobe = 1.0 + 0.14 * Math.sin(ang * 5.0 + y * 3.2 + sd) + 0.08 * Math.cos(ang * 3.0 - y * 4.5 - sd);
      // Slight umbrella droop on bottom skirt for painterly bough silhouette
      var ySquash = y < 0 ? 0.72 : 0.90;
      pos.setXYZ(i, x * lobe, y * ySquash * lobe, z * lobe);
    }
    geo.computeVertexNormals();
    // Blend 68% spherical dome normal so the whole leaf cluster shades like smooth gouache brush volumes!
    var nrm = geo.attributes.normal;
    for (var j = 0; j < pos.count; j++) {
      var px = pos.getX(j), py = pos.getY(j) + 0.12, pz = pos.getZ(j);
      var pl = Math.hypot(px, py, pz) || 1;
      var nx = nrm.getX(j) * 0.32 + (px / pl) * 0.68;
      var ny = nrm.getY(j) * 0.32 + (py / pl) * 0.68;
      var nz = nrm.getZ(j) * 0.32 + (pz / pl) * 0.68;
      var nl = Math.hypot(nx, ny, nz) || 1;
      nrm.setXYZ(j, nx / nl, ny / nl, nz / nl);
    }
    return geo;
  }

  // Compute smooth averaged vertex normals for subtle storybook contour hulls
  function attachSmoothNormals(geo) {
    if (geo.attributes.aSmoothN) return geo;
    var pos = geo.attributes.position;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    var nrm = geo.attributes.normal;
    var map = {};
    var i, key, acc;
    for (i = 0; i < pos.count; i++) {
      key = Math.round(pos.getX(i) * 1000) + "," + Math.round(pos.getY(i) * 1000) + "," + Math.round(pos.getZ(i) * 1000);
      acc = map[key];
      if (!acc) {
        acc = [0, 0, 0];
        map[key] = acc;
      }
      acc[0] += nrm.getX(i);
      acc[1] += nrm.getY(i);
      acc[2] += nrm.getZ(i);
    }
    var out = new Float32Array(pos.count * 3);
    for (i = 0; i < pos.count; i++) {
      key = Math.round(pos.getX(i) * 1000) + "," + Math.round(pos.getY(i) * 1000) + "," + Math.round(pos.getZ(i) * 1000);
      acc = map[key];
      var l = Math.hypot(acc[0], acc[1], acc[2]) || 1;
      out[i * 3] = acc[0] / l;
      out[i * 3 + 1] = acc[1] / l;
      out[i * 3 + 2] = acc[2] / l;
    }
    geo.setAttribute("aSmoothN", new THREE.BufferAttribute(out, 3));
    return geo;
  }

  function makeInkHullMaterial(width, hexCol) {
    var mat = new THREE.MeshBasicMaterial({
      color: srgb(hexCol || 0x4d311d),
      side: THREE.BackSide,
    });
    var w = width || 0.014;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uInkW = { value: w };
      shader.vertexShader =
        "attribute vec3 aSmoothN;\nuniform float uInkW;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "vec3 transformed = position + normalize(aSmoothN) * uInkW;"
        );
    };
    mat.customProgramCacheKey = function () {
      return "dv-ink-" + w.toFixed(4);
    };
    return mat;
  }

  function addOutlinedMesh(parent, geo, mat, inkMat, castShadow, receiveShadow) {
    attachSmoothNormals(geo);
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = Boolean(castShadow);
    m.receiveShadow = Boolean(receiveShadow);
    if (inkMat) {
      var hull = new THREE.Mesh(geo, inkMat);
      m.add(hull);
    }
    parent.add(m);
    return m;
  }

  // Build soft rounded-top vertical gouache brush-stroke grass clusters (zero sharp prickly dark V-needles!)
  function createGrassTuftGeometry() {
    var positions = [];
    var normals = [];
    var colors = [];
    var blades = [
      { ox: 0.0, oz: 0.0, ang: 0.10, lean: 0.07, h: 0.34, w: 0.088 },
      { ox: -0.09, oz: 0.04, ang: 1.55, lean: 0.10, h: 0.29, w: 0.078 },
      { ox: 0.09, oz: 0.03, ang: 3.10, lean: 0.09, h: 0.31, w: 0.082 },
      { ox: 0.01, oz: -0.08, ang: 4.65, lean: 0.10, h: 0.27, w: 0.076 },
    ];
    var cRoot = new THREE.Color(0.96, 0.96, 0.94);
    var cMid = new THREE.Color(1.03, 1.02, 0.98);
    var cTip = new THREE.Color(1.12, 1.08, 0.92);

    for (var b = 0; b < blades.length; b++) {
      var bl = blades[b];
      var ca = Math.cos(bl.ang);
      var sa = Math.sin(bl.ang);
      var nx = -sa, nz = ca;

      var x0L = bl.ox - ca * bl.w, z0L = bl.oz - sa * bl.w;
      var x0R = bl.ox + ca * bl.w, z0R = bl.oz + sa * bl.w;

      var mOff = bl.lean * 0.55;
      var x1L = bl.ox - ca * (bl.w * 0.78) + nx * mOff;
      var z1L = bl.oz - sa * (bl.w * 0.78) + nz * mOff;
      var x1R = bl.ox + ca * (bl.w * 0.78) + nx * mOff;
      var z1R = bl.oz + sa * (bl.w * 0.78) + nz * mOff;
      var y1 = bl.h * 0.72;

      // Soft rounded gouache brush-stroke cap (wide rounded arch instead of a sharp spike!)
      var x2L = bl.ox - ca * (bl.w * 0.42) + nx * bl.lean;
      var z2L = bl.oz - sa * (bl.w * 0.42) + nz * bl.lean;
      var x2R = bl.ox + ca * (bl.w * 0.42) + nx * bl.lean;
      var z2R = bl.oz + sa * (bl.w * 0.42) + nz * bl.lean;
      var y2 = bl.h;

      positions.push(
        x0L, 0, z0L, x0R, 0, z0R, x1R, y1, z1R,
        x0L, 0, z0L, x1R, y1, z1R, x1L, y1, z1L,
        x1L, y1, z1L, x1R, y1, z1R, x2R, y2, z2R,
        x1L, y1, z1L, x2R, y2, z2R, x2L, y2, z2L
      );
      for (var k = 0; k < 12; k++) {
        normals.push(0.0, 1.0, 0.0);
      }
      colors.push(
        cRoot.r, cRoot.g, cRoot.b, cRoot.r, cRoot.g, cRoot.b, cMid.r, cMid.g, cMid.b,
        cRoot.r, cRoot.g, cRoot.b, cMid.r, cMid.g, cMid.b, cMid.r, cMid.g, cMid.b,
        cMid.r, cMid.g, cMid.b, cMid.r, cMid.g, cMid.b, cTip.r, cTip.g, cTip.b,
        cMid.r, cMid.g, cMid.b, cTip.r, cTip.g, cTip.b, cTip.r, cTip.g, cTip.b
      );
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geo;
  }

  function createBananzaWorld(canvas, callbacks) {
    var cb = callbacks || {};
    var isTouch = "ontouchstart" in root || (navigator && navigator.maxTouchPoints > 0);
    var maxDpr = isTouch ? 1.5 : 2.0;

    // ==================== RENDERER & TRUE LINEAR-SRGB STORYBOOK PIPELINE ====================
    var renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, maxDpr));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    scene.background = srgb(0xc6efe4);

    // Telephoto Miniature Diorama Camera (30 deg FOV -> A Monster's Expedition tabletop feel, 520m far for 8x continents!)
    var camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.8, 520);

    // ==================== TOP-LEFT SUNLIT STORYBOOK LIGHTING RIG (Aligned to Reference Painting!) ====================
    var hemiLight = new THREE.HemisphereLight(srgb(0xfff7df), srgb(0x3f5949), 0.56);
    scene.add(hemiLight);

    var sunLight = new THREE.DirectionalLight(srgb(0xfff4d2), 0.96);
    sunLight.position.set(-15, 28, -9);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = isTouch ? 1024 : 2048;
    sunLight.shadow.mapSize.height = isTouch ? 1024 : 2048;
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 160;
    var sBound = 20.5;
    sunLight.shadow.camera.left = -sBound;
    sunLight.shadow.camera.right = sBound;
    sunLight.shadow.camera.top = sBound;
    sunLight.shadow.camera.bottom = -sBound;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);
    var curShadowBound = sBound;

    // ==================== PAINTERLY GOUACHE CEL SHADER FACTORY ====================
    var blankRockTex = new THREE.DataTexture(new Uint8Array([215, 215, 215, 255]), 1, 1, THREE.RGBAFormat);
    blankRockTex.needsUpdate = true;

    var sharedStyleUniforms = {
      uTime: { value: 0.0 },
      uRockDetail: { value: blankRockTex },
      uCartTrack: { value: new THREE.Vector4(0, 0, 0, 0) },
      uCutawayTarget: { value: new THREE.Vector4(0, -20, 0, 0) },
      uCutawayCam: { value: new THREE.Vector3(0, 25, 35) },
      uSnowAmount: { value: 0.0 },
      uAtmosTint: { value: new THREE.Color(1.0, 1.0, 1.0) },
      uAtmosShadow: { value: new THREE.Color(0.0, 0.0, 0.0) },
      uWorldSpan: { value: 1.0 },
    };

    var ATMOSPHERES = {
      meadow: {
        id: "meadow",
        icon: "☀️",
        label: "暖阳晴空",
        bg: 0xc6efe4,
        hemiSky: 0xfff7df,
        hemiGnd: 0x3f5949,
        hemiInt: 0.56,
        sunCol: 0xfff4d2,
        sunInt: 0.96,
        sunPos: [-15, 28, -9],
        snow: 0.0,
        tint: [1.0, 1.0, 1.0],
        shadowAdd: [0.0, 0.0, 0.0],
        seaTint: [1.0, 1.0, 1.0],
        sunWash: [0.46, 0.85, 0.65],
        mistCol: [0.86, 0.98, 0.92],
        beamAlpha: 0.0,
        headlightBase: 0.95,
      },
      sunset: {
        id: "sunset",
        icon: "🌅",
        label: "琥珀日落",
        bg: 0xf4cfa4,
        hemiSky: 0xffd2a0,
        hemiGnd: 0x5c3642,
        hemiInt: 0.62,
        sunCol: 0xffad66,
        sunInt: 1.08,
        sunPos: [-22, 18, -12],
        snow: 0.0,
        tint: [1.08, 0.92, 0.80],
        shadowAdd: [0.05, 0.01, 0.04],
        seaTint: [1.08, 0.86, 0.78],
        sunWash: [0.95, 0.66, 0.44],
        mistCol: [0.97, 0.82, 0.67],
        beamAlpha: 0.30,
        headlightBase: 1.35,
      },
      snow: {
        id: "snow",
        icon: "❄️",
        label: "极光飘雪",
        bg: 0xd8eef5,
        hemiSky: 0xeaf7ff,
        hemiGnd: 0x4f6d82,
        hemiInt: 0.68,
        sunCol: 0xf0f8ff,
        sunInt: 0.90,
        sunPos: [-12, 26, -12],
        snow: 1.0,
        tint: [0.96, 1.0, 1.05],
        shadowAdd: [0.01, 0.03, 0.06],
        seaTint: [0.84, 0.96, 1.12],
        sunWash: [0.56, 0.86, 0.94],
        mistCol: [0.88, 0.95, 0.99],
        beamAlpha: 0.16,
        headlightBase: 1.15,
      },
      night: {
        id: "night",
        icon: "🌙",
        label: "萤火星空",
        bg: 0x1c2b48,
        hemiSky: 0x5c7eb8,
        hemiGnd: 0x162238,
        hemiInt: 0.48,
        sunCol: 0x9fc2ff,
        sunInt: 0.62,
        sunPos: [-14, 24, -10],
        snow: 0.0,
        tint: [0.58, 0.66, 0.84],
        shadowAdd: [0.01, 0.025, 0.075],
        seaTint: [0.34, 0.48, 0.72],
        sunWash: [0.20, 0.36, 0.56],
        mistCol: [0.13, 0.21, 0.36],
        beamAlpha: 0.56,
        headlightBase: 2.35,
      },
    };
    var atmosState = {
      currentId: "meadow",
      target: ATMOSPHERES.meadow,
      curBg: srgb(0xc6efe4),
      curHemiSky: srgb(0xfff7df),
      curHemiGnd: srgb(0x3f5949),
      curSunCol: srgb(0xfff4d2),
      curBeamAlpha: 0.0,
      curHeadlightBase: 0.95,
    };

    // Rich storybook gouache cel-shading for props, trees, lighthouse, excavator & boulders
    function makeGouacheMaterial(hex, opts) {
      var o = opts || {};
      var mat = new THREE.MeshLambertMaterial({
        color: o.vertexColors ? new THREE.Color(0xffffff) : srgb(hex),
        vertexColors: Boolean(o.vertexColors),
        side: o.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        map: o.map || null,
        alphaTest: o.alphaTest || 0,
        transparent: Boolean(o.transparent),
      });
      var kind = o.kind || "solid"; // "solid" | "foliage" | "stone" | "wood" | "grass"
      mat.onBeforeCompile = function (shader) {
        shader.uniforms.uTime = sharedStyleUniforms.uTime;
        shader.uniforms.uSnowAmount = sharedStyleUniforms.uSnowAmount;
        shader.uniforms.uAtmosTint = sharedStyleUniforms.uAtmosTint;
        shader.uniforms.uAtmosShadow = sharedStyleUniforms.uAtmosShadow;
        shader.uniforms.uWorldSpan = sharedStyleUniforms.uWorldSpan;
        var vert = shader.vertexShader;
        if (kind === "grass") {
          vert = vert
            .replace("#include <common>", "#include <common>\nuniform float uTime;\nvarying float vBladeH;")
            .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = vec3(0.0, 1.0, 0.0);")
            .replace(
              "#include <begin_vertex>",
              [
                "#include <begin_vertex>",
                "vBladeH = clamp(position.y * 2.8, 0.0, 1.0);",
                "vec4 dvInstW = vec4(transformed, 1.0);",
                "#ifdef USE_INSTANCING",
                "  dvInstW = instanceMatrix * dvInstW;",
                "#endif",
                "float breeze = sin(uTime * 1.9 + dvInstW.x * 0.65 + dvInstW.z * 0.55) * 0.065;",
                "transformed.x += breeze * vBladeH;",
              ].join("\n")
            );
        }
        shader.vertexShader =
          "varying vec3 vDvWorld;\n" +
          vert.replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvec4 dvWp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  dvWp = instanceMatrix * dvWp;\n#endif\nvDvWorld = (modelMatrix * dvWp).xyz;"
          );

        var extraFrag = [];
        if (kind === "foliage") {
          extraFrag.push(
            "float lfN = dvNoise(vDvWorld.xz * 2.1 + vDvWorld.y * 1.6);",
            "float lfDab = dvNoise(vDvWorld.xz * 4.8 - vDvWorld.y * 2.4 + 7.0);",
            "celCol = mix(celCol, celCol * vec3(1.22, 1.14, 0.72), smoothstep(0.48, 0.76, lfN) * 0.52);",
            "celCol = mix(celCol, celCol * vec3(0.62, 0.80, 0.68), smoothstep(0.56, 0.84, lfDab) * 0.36);",
            "if (uSnowAmount > 0.01) {",
            "  celCol = mix(celCol, vec3(0.16, 0.36, 0.38), uSnowAmount * 0.52);",
            "  celCol = mix(celCol, vec3(0.84, 0.92, 0.97), smoothstep(0.38, 0.78, lfN) * uSnowAmount * 0.78);",
            "}"
          );
        } else if (kind === "stone") {
          extraFrag.push(
            "float stN = dvNoise(vDvWorld.xz * 2.0 + vDvWorld.y * 2.4) * 0.6 + dvNoise(vDvWorld.xy * 4.8) * 0.4;",
            "celCol *= 0.88 + 0.22 * stN;"
          );
        } else if (kind === "wood") {
          extraFrag.push(
            "float wdN = dvNoise(vec2(vDvWorld.x * 3.0 + vDvWorld.z * 3.0, vDvWorld.y * 12.0));",
            "celCol *= 0.88 + 0.22 * wdN;"
          );
        }

        var grassBaseOverride = kind === "grass"
          ? [
              "float gGold = dvNoise(vDvWorld.xz * 0.28 + vec2(2.1, 5.7));",
              "float gMoss = dvNoise(vDvWorld.xz * 0.50 + vec2(11.3, 17.9));",
              "vec3 gSwath = vec3(0.64, 0.49, 0.040);",
              "gSwath = mix(gSwath, vec3(0.88, 0.59, 0.036), smoothstep(0.32, 0.68, gGold) * 0.92);",
              "gSwath = mix(gSwath, vec3(0.43, 0.43, 0.044), smoothstep(0.46, 0.78, gMoss) * 0.78);",
              "gSwath = mix(gSwath, vec3(0.76, 0.87, 0.94), uSnowAmount * 0.92);",
              "base = gSwath * mix(vec3(0.95, 0.95, 0.92), vec3(1.12, 1.08, 0.90), vBladeH);",
            ].join("\n")
          : "";

        var shadeCurve = kind === "grass"
          ? [
              "vec3 coolShade = base * vec3(0.55, 0.63, 0.43);",
              "vec3 midTone   = base * vec3(0.93, 0.91, 0.83);",
              "vec3 warmSun   = base * vec3(1.09, 1.04, 0.89);",
            ].join("\n")
          : [
              "vec3 coolShade = base * vec3(0.44, 0.55, 0.62) + vec3(0.004, 0.010, 0.012);",
              "vec3 midTone   = base * vec3(0.80, 0.84, 0.83);",
              "vec3 warmSun   = base * vec3(1.10, 1.04, 0.92);",
            ].join("\n");

        shader.fragmentShader =
          [
            "uniform float uSnowAmount;",
            "uniform vec3 uAtmosTint;",
            "uniform vec3 uAtmosShadow;",
            "uniform float uWorldSpan;",
            "varying vec3 vDvWorld;",
            kind === "grass" ? "varying float vBladeH;" : "",
            "float dvHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
            "float dvNoise(vec2 p) {",
            "  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
            "  return mix(mix(dvHash(i), dvHash(i + vec2(1.0, 0.0)), f.x), mix(dvHash(i + vec2(0.0, 1.0)), dvHash(i + vec2(1.0, 1.0)), f.x), f.y);",
            "}",
          ].join("\n") +
          "\n" +
          shader.fragmentShader.replace(
            "#include <output_fragment>",
            [
              "float lumBase = max(0.10, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));",
              "float sig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b)) / lumBase;",
              "float lit1 = smoothstep(0.05, 0.24, sig);",
              "float lit2 = smoothstep(0.28, 0.60, sig);",
              "vec3 base = diffuseColor.rgb;",
              grassBaseOverride,
              shadeCurve,
              "vec3 celCol = mix(coolShade, midTone, lit1);",
              "celCol = mix(celCol, warmSun, lit2);",
              extraFrag.join("\n"),
              "float macroSun = smoothstep(15.0 * uWorldSpan, -14.0 * uWorldSpan, vDvWorld.x * 0.62 + vDvWorld.z * 0.78);",
              "celCol *= mix(vec3(0.93, 0.96, 0.98), vec3(1.07, 1.04, 0.96), macroSun);",
              "celCol = celCol * uAtmosTint + uAtmosShadow * (1.0 - lit1 * 0.55);",
              "outgoingLight = celCol;",
              "#include <output_fragment>",
            ].join("\n")
          );
      };
      mat.customProgramCacheKey = function () {
        return "dv-gouache-v6-" + kind + "-" + Boolean(o.vertexColors) + "-" + Boolean(o.map) + "-" + (o.alphaTest || 0);
      };
      return mat;
    }

    // Custom Painterly Gouache Terrain Material:
    // Radiant golden-marigold & sage-olive meadow + pebble cart trail + blocky chiseled rock facets + crisp freshly-carved inner sandstone!
    function makeTerrainGouacheMaterial() {
      var mat = new THREE.MeshLambertMaterial({
        color: 0xffffff,
        vertexColors: true,
      });
      mat.onBeforeCompile = function (shader) {
        shader.uniforms.uTime = sharedStyleUniforms.uTime;
        shader.uniforms.uRockDetail = sharedStyleUniforms.uRockDetail;
        shader.uniforms.uCartTrack = sharedStyleUniforms.uCartTrack;
        shader.uniforms.uCutawayTarget = sharedStyleUniforms.uCutawayTarget;
        shader.uniforms.uCutawayCam = sharedStyleUniforms.uCutawayCam;
        shader.uniforms.uSnowAmount = sharedStyleUniforms.uSnowAmount;
        shader.uniforms.uAtmosTint = sharedStyleUniforms.uAtmosTint;
        shader.uniforms.uAtmosShadow = sharedStyleUniforms.uAtmosShadow;
        shader.uniforms.uWorldSpan = sharedStyleUniforms.uWorldSpan;

        shader.vertexShader =
          "attribute vec2 aMatInfo;\nvarying vec2 vMatInfo;\nvarying vec3 vTerrWorld;\nvarying vec3 vTerrNormal;\n" +
          shader.vertexShader
            .replace(
              "#include <beginnormal_vertex>",
              "#include <beginnormal_vertex>\nvTerrNormal = normalize(mat3(modelMatrix) * objectNormal);"
            )
            .replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nvMatInfo = aMatInfo;"
            )
            .replace(
              "#include <worldpos_vertex>",
              "#include <worldpos_vertex>\nvTerrWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
            );

        shader.fragmentShader =
          [
            "uniform float uTime;",
            "uniform sampler2D uRockDetail;",
            "uniform vec4 uCartTrack;",
            "uniform vec4 uCutawayTarget;",
            "uniform vec3 uCutawayCam;",
            "uniform float uSnowAmount;",
            "uniform vec3 uAtmosTint;",
            "uniform vec3 uAtmosShadow;",
            "uniform float uWorldSpan;",
            "varying vec2 vMatInfo;",
            "varying vec3 vTerrWorld;",
            "varying vec3 vTerrNormal;",
            "float trHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
            "float trNoise(vec2 p) {",
            "  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
            "  return mix(mix(trHash(i), trHash(i + vec2(1.0, 0.0)), f.x), mix(trHash(i + vec2(0.0, 1.0)), trHash(i + vec2(1.0, 1.0)), f.x), f.y);",
            "}",
          ].join("\n") +
          "\n" +
          shader.fragmentShader.replace(
            "#include <output_fragment>",
            [
              "float rawGrass = clamp(vMatInfo.x, 0.0, 1.0);",
              "float scallop = (trNoise(vTerrWorld.xz * 2.3) - 0.5) * 0.25;",
              "// Crisp hand-painted scalloped turf-to-rock rim boundary (A Monster's Expedition style!)",
              "float grassMask = smoothstep(0.37, 0.49, rawGrass + scallop);",
              "float turfLipShadow = (1.0 - grassMask) * smoothstep(0.16, 0.37, rawGrass + scallop);",
              "float matId = vMatInfo.y * 8.0;",
              "vec3 base = diffuseColor.rgb;",
              "vec3 wn = normalize(vTerrNormal);",
              "",
              "// 1. Radiant Sunlit Marigold-Gold & Soft Sage-Olive Gouache Meadow (or Cream-Glacier Snow Blankets!)",
              "if (grassMask > 0.01) {",
              "  float swathGold = trNoise(vTerrWorld.xz * 0.28 + vec2(2.1, 5.7));",
              "  float swathMoss = trNoise(vTerrWorld.xz * 0.50 + vec2(11.3, 17.9));",
              "  vec3 gCol = vec3(0.64, 0.49, 0.040);",
              "  gCol = mix(gCol, vec3(0.88, 0.59, 0.036), smoothstep(0.32, 0.68, swathGold) * 0.92);",
              "  gCol = mix(gCol, vec3(0.43, 0.43, 0.044), smoothstep(0.46, 0.78, swathMoss) * 0.78);",
              "  // Soft broad gouache brush strokes",
              "  vec2 bUv = vTerrWorld.xz * 4.6;",
              "  vec2 bCell = floor(bUv);",
              "  vec2 bLoc = fract(bUv) - 0.5 + vec2(trHash(bCell + 1.3) - 0.5, trHash(bCell + 4.7) - 0.5) * 0.42;",
              "  float dab = 1.0 - smoothstep(0.08, 0.20, abs(bLoc.y) * 1.45 + abs(bLoc.x) * 0.45);",
              "  vec3 dabTint = trHash(bCell + 8.2) > 0.46 ? vec3(1.10, 1.06, 0.86) : vec3(0.86, 0.92, 0.78);",
              "  gCol = mix(gCol, gCol * dabTint, dab * step(0.46, trHash(bCell + 3.9)) * 0.22);",
              "  // Delicate sunlit cream & coral-pink wildflower dabs",
              "  vec2 fUv = vTerrWorld.xz * 4.1;",
              "  vec2 fCell = floor(fUv);",
              "  vec2 fLoc = fract(fUv) - 0.5 + vec2(trHash(fCell + 2.7) - 0.5, trHash(fCell + 6.3) - 0.5) * 0.4;",
              "  float fDot = 1.0 - smoothstep(0.05, 0.12, length(fLoc));",
              "  float fPick = trHash(fCell + 5.1);",
              "  vec3 fPaint = fPick > 0.988 ? vec3(0.90, 0.42, 0.34) : vec3(0.97, 0.94, 0.80);",
              "  gCol = mix(gCol, fPaint, fDot * step(0.976, fPick) * grassMask * 0.82 * (1.0 - uSnowAmount));",
              "  if (uSnowAmount > 0.01) {",
              "    vec3 snowBlanket = mix(vec3(0.75, 0.86, 0.94), vec3(0.96, 0.98, 1.0), smoothstep(0.24, 0.74, swathGold));",
              "    gCol = mix(gCol, snowBlanket, uSnowAmount);",
              "  }",
              "  // Worn sandy-pebble cart footpath hinting the route between depots!",
              "  if (uCartTrack.w > 0.5 && vTerrWorld.y < 2.2) {",
              "    float zDist = abs(vTerrWorld.z - uCartTrack.z + (trNoise(vTerrWorld.xz * 0.9) - 0.5) * 0.18);",
              "    float inSpan = smoothstep(uCartTrack.x - 0.4, uCartTrack.x + 0.6, vTerrWorld.x) * (1.0 - smoothstep(uCartTrack.y - 0.6, uCartTrack.y + 0.4, vTerrWorld.x));",
              "    float rut = (1.0 - smoothstep(0.10, 0.32, abs(zDist - 0.36))) * 0.65 + (1.0 - smoothstep(0.0, 0.68, zDist)) * 0.45;",
              "    float pathMask = clamp(rut, 0.0, 0.82) * inSpan;",
              "    vec3 pathCol = mix(vec3(0.66, 0.46, 0.15), vec3(0.54, 0.68, 0.78), uSnowAmount * 0.82) * (0.92 + 0.16 * trNoise(vTerrWorld.xz * 6.5));",
              "    gCol = mix(gCol, pathCol, pathMask * 0.72);",
              "  }",
              "  base = mix(base, gCol, grassMask);",
              "}",
              "",
              "// 2. Blocky Chiseled Stone Facets, Discontinuous Gouache Fissures, Fresh Inner Subrock & Cobble Causeways!",
              "float rockMask = 1.0 - grassMask;",
              "if (rockMask > 0.01) {",
              "  vec3 tw = pow(abs(wn), vec3(4.0));",
              "  tw /= (tw.x + tw.y + tw.z + 0.0001);",
              "  float rTex = texture2D(uRockDetail, vTerrWorld.zy * 0.30).r * tw.x +",
              "               texture2D(uRockDetail, vTerrWorld.xz * 0.30).r * tw.y +",
              "               texture2D(uRockDetail, vTerrWorld.xy * 0.30).r * tw.z;",
              "  // 3D planar block-face contrast (replaces uniform horizontal pancake contour stripes!)",
              "  vec3 qn = floor(wn * 3.5 + 0.5) / 3.5;",
              "  float blockTone = clamp(dot(qn, normalize(vec3(-0.65, 0.55, -0.45))) * 0.5 + 0.5, 0.0, 1.0);",
              "  vec3 rCol = base * (0.86 + 0.18 * rTex) * (0.91 + 0.18 * blockTone);",
              "  // Cool glacial blue-slate tint on cliff faces in Snow biome (preserving gold veins & terracotta sandstone!)",
              "  if (uSnowAmount > 0.01 && abs(matId - 4.0) > 0.45 && abs(matId - 3.0) > 0.45 && abs(matId - 6.0) > 0.45) {",
              "    vec3 slateTint = mix(vec3(0.32, 0.43, 0.54), vec3(0.56, 0.67, 0.78), blockTone);",
              "    rCol = mix(rCol, slateTint, uSnowAmount * 0.58);",
              "  }",
              "  // Short broken hand-drawn rock fissures (only in patchy clusters, never continuous rings!)",
              "  float crackPatch = smoothstep(0.54, 0.78, trNoise(vTerrWorld.xz * 1.15 + vTerrWorld.y * 0.6 + 4.1));",
              "  float hSeam = (1.0 - smoothstep(0.018, 0.095, abs(fract(vTerrWorld.y * 1.55 + trNoise(vTerrWorld.xz * 0.55) * 0.75) - 0.5)));",
              "  float vSeam = (1.0 - smoothstep(0.02, 0.10, abs(trNoise(vec2(atan(wn.z, wn.x) * 3.2 + vTerrWorld.y * 0.35, vTerrWorld.y * 0.9)) - 0.5)));",
              "  rCol *= 1.0 - clamp(hSeam * crackPatch * 0.22 + vSeam * crackPatch * 0.16, 0.0, 0.26) * (1.0 - abs(wn.y) * 0.7);",
              "  // Crisp warm sunlit bevel highlight on upper rock rim ledges + warm sienna turf overhang shadow",
              "  float rimBevel = smoothstep(0.42, 0.85, wn.y) * (1.0 - turfLipShadow);",
              "  rCol = mix(rCol, rCol * vec3(1.14, 1.07, 0.88), rimBevel * 0.42);",
              "  rCol = mix(rCol, rCol * vec3(0.68, 0.58, 0.48), turfLipShadow * 0.42);",
              "  // Freshly chiseled inner sandstone craters & caves (MAT.SUBROCK == 7): extra crisp fracture chips!",
              "  if (abs(matId - 7.0) < 0.45) {",
              "    float chip = trNoise(vTerrWorld.xy * 3.4 + vTerrWorld.z * 2.7);",
              "    float chipEdge = 1.0 - smoothstep(0.02, 0.11, abs(chip - 0.5));",
              "    rCol *= (0.94 + 0.18 * step(0.52, chip)) * (1.0 - chipEdge * 0.16);",
              "  }",
              "  // Player-built compacted cobble-earth causeway & dry-stone bridge (MAT.BUILT == 6)!",
              "  if (abs(matId - 6.0) < 0.45) {",
              "    vec2 cUv = wn.y > 0.52 ? vTerrWorld.xz * 3.4 : vec2(vTerrWorld.x + vTerrWorld.z, vTerrWorld.y * 2.2) * 2.4;",
              "    vec2 cCell = floor(cUv);",
              "    vec2 cLoc = fract(cUv) - 0.5 + (trHash(cCell + 2.3) - 0.5) * 0.28;",
              "    float cobble = 1.0 - smoothstep(0.26, 0.42, length(cLoc));",
              "    float mortar = smoothstep(0.34, 0.46, length(cLoc));",
              "    rCol *= (1.0 + cobble * (0.06 + 0.10 * trHash(cCell + 9.1))) * (1.0 - mortar * 0.16);",
              "  }",
              "  float wetLine = 1.0 - smoothstep(-0.24, 0.14, vTerrWorld.y);",
              "  rCol = mix(rCol, rCol * vec3(0.42, 0.58, 0.55), wetLine * 0.58);",
              "  base = mix(base, rCol, rockMask);",
              "}",
              "",
              "// 3. Warm Sunlit Meadow vs Cool Viridian-Umber Cliff 3-Tone Gouache Lighting + Dynamic Storybook Atmosphere!",
              "float lumBase = max(0.08, max(base.r, max(base.g, base.b)));",
              "float sig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b)) / lumBase;",
              "float lit1 = smoothstep(0.05, 0.23, sig);",
              "float lit2 = smoothstep(0.28, 0.56, sig);",
              "vec3 shadeTint = mix(vec3(0.43, 0.54, 0.62), mix(vec3(0.56, 0.64, 0.43), vec3(0.55, 0.67, 0.82), uSnowAmount), grassMask);",
              "vec3 midTint   = mix(vec3(0.81, 0.84, 0.82), mix(vec3(0.94, 0.91, 0.83), vec3(0.92, 0.96, 1.00), uSnowAmount), grassMask);",
              "vec3 sunTint   = mix(vec3(1.13, 1.05, 0.91), mix(vec3(1.10, 1.04, 0.89), vec3(1.06, 1.08, 1.10), uSnowAmount), grassMask);",
              "vec3 coolShade = base * shadeTint + vec3(0.004, 0.010, 0.011) * rockMask;",
              "vec3 midTone   = base * midTint;",
              "vec3 warmSun   = base * sunTint;",
              "vec3 celCol = mix(coolShade, midTone, lit1);",
              "celCol = mix(celCol, warmSun, lit2);",
              "",
              "// Global Top-Left Warm Sunlight Wash -> Bottom-Right Deep Contrast + Dynamic Atmosphere Tint!",
              "float macroSun = smoothstep(15.0 * uWorldSpan, -14.0 * uWorldSpan, vTerrWorld.x * 0.62 + vTerrWorld.z * 0.78);",
              "celCol *= mix(vec3(0.92, 0.95, 0.98), vec3(1.08, 1.05, 0.95), macroSun);",
              "celCol = celCol * uAtmosTint + uAtmosShadow * (1.0 - lit1 * 0.55);",
              "",
              "// 4. Razor-Sharp Gleaming Golden Mineral Veins & Nuggets Embedded in Rock!",
              "if (abs(matId - 4.0) < 0.44 && rockMask > 0.25) {",
              "  float vNoise1 = trNoise(vTerrWorld.xy * 2.6 + vTerrWorld.z * 2.1);",
              "  float vNoise2 = trNoise(vTerrWorld.zy * 4.4 - vTerrWorld.x * 2.8 + 3.1);",
              "  float seam = 1.0 - smoothstep(0.018, 0.075, abs(vNoise1 - 0.50));",
              "  float nugget = smoothstep(0.74, 0.86, vNoise2);",
              "  float goldMask = clamp(seam + nugget * 0.85, 0.0, 1.0) * smoothstep(0.18, 0.44, 0.45 - abs(matId - 4.0));",
              "  float sparkle = 0.85 + 0.35 * pow(0.5 + 0.5 * sin(uTime * 4.0 + vTerrWorld.x * 6.0 + vTerrWorld.y * 8.0), 3.0);",
              "  celCol = mix(celCol, vec3(0.97, 0.70, 0.06) * sparkle, goldMask);",
              "}",
              "",
              "// 5. Painterly Storybook Tunnel X-Ray Cutaway Window (reveals excavator & mine-cart inside caves!)",
              "if (uCutawayTarget.w > 0.01 && vTerrWorld.y > uCutawayTarget.y + 0.48) {",
              "  vec3 cFocus = uCutawayTarget.xyz + vec3(0.0, 0.82, 0.0);",
              "  vec3 cVec = cFocus - uCutawayCam;",
              "  float cDist = length(cVec);",
              "  vec3 cDir = cVec / max(0.001, cDist);",
              "  vec3 fVec = vTerrWorld - uCutawayCam;",
              "  float fAlong = dot(fVec, cDir);",
              "  if (fAlong > 1.2 && fAlong < cDist - 0.28) {",
              "    float fPerp = length(fVec - cDir * fAlong);",
              "    float cutR = 2.28 * uCutawayTarget.w;",
              "    float cutWob = (trNoise(vTerrWorld.xz * 2.1 + vTerrWorld.y * 1.8) - 0.5) * 0.26;",
              "    float effP = fPerp + cutWob;",
              "    if (effP < cutR * 0.76) {",
              "      discard;",
              "    } else if (effP < cutR) {",
              "      float rimT = (effP - cutR * 0.76) / max(0.01, cutR * 0.24);",
              "      float dth = fract(sin(dot(floor(gl_FragCoord.xy * 0.5), vec2(12.9898, 78.233))) * 43758.5453);",
              "      if (dth > rimT) discard;",
              "    }",
              "    if (effP < cutR + 0.38) {",
              "      float lip = 1.0 - smoothstep(cutR * 0.76, cutR + 0.38, effP);",
              "      celCol = mix(celCol, vec3(0.84, 0.53, 0.16), lip * 0.52 * uCutawayTarget.w);",
              "    }",
              "  }",
              "}",
              "",
              "outgoingLight = celCol;",
              "#include <output_fragment>",
            ].join("\n")
          );
      };
      mat.customProgramCacheKey = function () {
        return "dv-terrain-gouache-v10";
      };
      return mat;
    }

    // ==================== TEXTURES ====================
    var texLoader = new THREE.TextureLoader();
    var textures = {
      contactShadow: makeContactShadowTexture(),
      stumpTop: makeStumpRingTexture(),
      cloudPuff: makeSoftCloudPuffTexture(),
      leafSprig: makeLeafSprigTexture(),
      brushReticle: makeBrushReticleTexture(),
      treadMark: makeTreadMarkTexture(),
    };

    function loadTex(key, url, repeatX, repeatY, isColor) {
      var srcUrl = (root.__INLINE_ASSETS && root.__INLINE_ASSETS[url]) || url;
      return new Promise(function (resolve) {
        texLoader.load(
          srcUrl,
          function (tex) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
            if (isColor && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
            textures[key] = tex;
            resolve(tex);
          },
          undefined,
          function () {
            resolve(null);
          }
        );
      });
    }

    // ==================== LIVE DYNAMIC SHORE-DISTANCE FIELD + A MONSTER'S EXPEDITION OCEAN SHADER ====================
    var volume = BV.createVoxelVolume();
    var shoreW = volume.nx + 1;
    var shoreH = volume.nz + 1;
    var shoreData = new Uint8Array(shoreW * shoreH * 4);
    var shoreTex = new THREE.DataTexture(shoreData, shoreW, shoreH, THREE.RGBAFormat);
    shoreTex.magFilter = THREE.LinearFilter;
    shoreTex.minFilter = THREE.LinearFilter;
    shoreTex.wrapS = THREE.ClampToEdgeWrapping;
    shoreTex.wrapT = THREE.ClampToEdgeWrapping;
    shoreTex.needsUpdate = true;

    var oceanUniforms = {
      uTime: { value: 0.0 },
      uShoreTex: { value: shoreTex },
      uGridCells: { value: new THREE.Vector2(volume.nx, volume.nz) },
      uGridTexels: { value: new THREE.Vector2(shoreW, shoreH) },
      uVolOrigin: { value: new THREE.Vector2(volume.originX, volume.originZ) },
      uVolSize: { value: new THREE.Vector2(volume.nx * volume.voxel, volume.nz * volume.voxel) },
      uLighthousePos: { value: new THREE.Vector2(14.2, 6.2) },
      uLighthouseRad: { value: 1.85 },
      uIsletB: { value: new THREE.Vector3(-15.8, -10.4, 3.4) },
      uIsletC: { value: new THREE.Vector3(15.8, -9.8, 3.1) },
      uHorizonRad: { value: new THREE.Vector2(23.5, 46.0) },
      uSunSpan: { value: 1.0 },
      uSeaTint: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
      uSunWashCol: { value: new THREE.Vector3(0.46, 0.85, 0.65) },
      uMistCol: { value: new THREE.Vector3(0.86, 0.98, 0.92) },
    };

    function ensureShoreResources() {
      var wantW = volume.nx + 1;
      var wantH = volume.nz + 1;
      if (wantW !== shoreW || wantH !== shoreH) {
        if (shoreTex) shoreTex.dispose();
        shoreW = wantW;
        shoreH = wantH;
        shoreData = new Uint8Array(shoreW * shoreH * 4);
        shoreTex = new THREE.DataTexture(shoreData, shoreW, shoreH, THREE.RGBAFormat);
        shoreTex.magFilter = THREE.LinearFilter;
        shoreTex.minFilter = THREE.LinearFilter;
        shoreTex.wrapS = THREE.ClampToEdgeWrapping;
        shoreTex.wrapT = THREE.ClampToEdgeWrapping;
        shoreTex.needsUpdate = true;
        oceanUniforms.uShoreTex.value = shoreTex;
      }
      oceanUniforms.uGridCells.value.set(volume.nx, volume.nz);
      oceanUniforms.uGridTexels.value.set(shoreW, shoreH);
      oceanUniforms.uVolOrigin.value.set(volume.originX, volume.originZ);
      oceanUniforms.uVolSize.value.set(volume.nx * volume.voxel, volume.nz * volume.voxel);
    }

    function refreshShoreField() {
      ensureShoreResources();
      volume.computeShoreField(shoreData);
      shoreTex.needsUpdate = true;
    }

    var oceanVert = [
      "varying vec3 vWorldPos;",
      "void main() {",
      "  vec4 wp = modelMatrix * vec4(position, 1.0);",
      "  vWorldPos = wp.xyz;",
      "  gl_Position = projectionMatrix * viewMatrix * wp;",
      "}",
    ].join("\n");

    // Authentic A Monster's Expedition Watercolor Sea Shader with Dynamic Biome/Atmosphere Palettes!
    var oceanFrag = [
      "uniform float uTime;",
      "uniform sampler2D uShoreTex;",
      "uniform vec2 uGridCells;",
      "uniform vec2 uGridTexels;",
      "uniform vec2 uVolOrigin;",
      "uniform vec2 uVolSize;",
      "uniform vec2 uLighthousePos;",
      "uniform float uLighthouseRad;",
      "uniform vec3 uIsletB;",
      "uniform vec3 uIsletC;",
      "uniform vec2 uHorizonRad;",
      "uniform float uSunSpan;",
      "uniform vec3 uSeaTint;",
      "uniform vec3 uSunWashCol;",
      "uniform vec3 uMistCol;",
      "varying vec3 vWorldPos;",
      "",
      "float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
      "float seaNoise(vec2 p) {",
      "  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
      "  return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), f.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), f.x), f.y);",
      "}",
      "",
      "// Curved, broken watercolor caustic wisps confined near coastal reefs",
      "float watercolorWisp(vec2 xz, float t) {",
      "  vec2 warp = vec2(seaNoise(xz * 0.36 + t * 0.08), seaNoise(xz * 0.36 - t * 0.07 + 5.2)) * 2.2;",
      "  vec2 p = xz * 0.75 + warp;",
      "  float w1 = sin(p.x * 1.35 + sin(p.y * 1.2 + t * 0.45));",
      "  float w2 = cos(p.y * 1.45 - cos(p.x * 1.15 - t * 0.38));",
      "  float fil = 1.0 - smoothstep(0.02, 0.18, abs(w1 + w2));",
      "  float mask = smoothstep(0.40, 0.74, seaNoise(xz * 0.48 - t * 0.05 + 11.0));",
      "  return fil * mask;",
      "}",
      "",
      "float sampleShore(vec2 uv) {",
      "  vec2 tc = (clamp(uv, 0.0, 1.0) * uGridCells + 0.5) / uGridTexels;",
      "  return texture2D(uShoreTex, tc).r;",
      "}",
      "",
      "float organicHalo(vec2 xz, vec2 center, float rad, float seed) {",
      "  vec2 delta = xz - center;",
      "  float ang = atan(delta.y, delta.x);",
      "  float wob = 0.28 * sin(ang * 3.0 + seed) + 0.18 * cos(ang * 5.0 - seed * 1.4);",
      "  return clamp((length(delta) - (rad + wob)) / 5.6, 0.0, 1.0);",
      "}",
      "",
      "void main() {",
      "  vec2 xz = vWorldPos.xz;",
      "  vec2 uv = (xz - uVolOrigin) / uVolSize;",
      "  float dMain = 1.0;",
      "  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {",
      "    dMain = sampleShore(uv);",
      "  } else {",
      "    vec2 clamped = clamp(xz, uVolOrigin, uVolOrigin + uVolSize);",
      "    vec2 cUv = (clamped - uVolOrigin) / uVolSize;",
      "    float edgeD = sampleShore(cUv);",
      "    float outDist = length(xz - clamped) / 5.8;",
      "    dMain = clamp(edgeD + outDist, 0.0, 1.0);",
      "  }",
      "",
      "  float dLight = organicHalo(xz, uLighthousePos, uLighthouseRad, 1.2);",
      "  float dIB = organicHalo(xz, uIsletB.xy, uIsletB.z * 0.85, 4.1);",
      "  float dIC = organicHalo(xz, uIsletC.xy, uIsletC.z * 0.85, 5.7);",
      "  float coastD = min(dMain, min(dLight, min(dIB, dIC)));",
      "",
      "  float waveWarp = 0.010 * sin(xz.x * 0.78 + uTime * 0.90) + 0.009 * cos(xz.y * 0.84 - uTime * 0.78);",
      "  float d = clamp(coastD + waveWarp, 0.0, 1.0);",
      "",
      "  // High-contrast jewel sea calibrated to A Monster's Expedition reference + atmosphere palette:",
      "  vec3 colDeep    = vec3(0.032, 0.218, 0.252) * uSeaTint;",
      "  vec3 colTeal    = vec3(0.118, 0.435, 0.415) * uSeaTint;",
      "  vec3 colEmerald = vec3(0.325, 0.735, 0.505) * mix(vec3(1.0), uSeaTint, 0.78);",
      "  vec3 colSpring  = vec3(0.595, 0.915, 0.495) * mix(vec3(1.0), uSeaTint, 0.65);",
      "  vec3 colFoam    = mix(vec3(0.955, 0.995, 0.915), uMistCol * 1.15, 0.30);",
      "",
      "  // Dreamy top-left warm sunlit wash -> bottom-right deep tranquil shadow sea!",
      "  float sunSweep = smoothstep(9.5 * uSunSpan, -16.0 * uSunSpan, xz.y * 0.76 + xz.x * 0.46);",
      "  vec3 deepTinted = mix(colDeep, uSunWashCol, sunSweep * 0.82);",
      "  vec3 tealTinted = mix(colTeal, min(vec3(1.0), uSunWashCol * 1.12), sunSweep * 0.66);",
      "",
      "  // Tighter shallow-to-deep transition so the warm golden island pops off dark jewel water!",
      "  vec3 col = mix(colSpring, colEmerald, smoothstep(0.015, 0.135, d));",
      "  col = mix(col, tealTinted, smoothstep(0.11, 0.36, d));",
      "  col = mix(col, deepTinted, smoothstep(0.30, 0.78, d));",
      "",
      "  // Subtle broad gouache paper mottling",
      "  float gouache = seaNoise(xz * 0.19 + vec2(uTime * 0.014, -uTime * 0.01));",
      "  col *= 0.95 + 0.09 * gouache;",
      "",
      "  // Tight reef glow hugging submerged rock ledges",
      "  float skirtGlow = 1.0 - smoothstep(0.0, 0.078, d);",
      "  col = mix(col, vec3(0.76, 0.96, 0.66) * mix(vec3(1.0), uSeaTint, 0.55), skirtGlow * 0.65);",
      "",
      "  // Crisp hand-drawn irregular cream-white surf foam border + gentle rhythmic ripple!",
      "  float foamWob = seaNoise(xz * 2.3 + vec2(uTime * 0.28, -uTime * 0.22));",
      "  float foamEdge = 0.022 + 0.015 * foamWob;",
      "  float foamRim = 1.0 - smoothstep(foamEdge * 0.55, foamEdge, d);",
      "  float pulse = fract(uTime * 0.24);",
      "  float lap2 = (1.0 - smoothstep(0.0, 0.016, abs(d - (0.038 + pulse * 0.068)))) * sin(pulse * 3.14159) * (0.5 + 0.5 * foamWob);",
      "  col = mix(col, colFoam, clamp(foamRim * 0.88 + lap2 * 0.26, 0.0, 0.94));",
      "",
      "  // Organic shallow-water sun wisps near reefs",
      "  float wisp = watercolorWisp(xz, uTime);",
      "  float wispMask = (1.0 - smoothstep(0.05, 0.44, d)) * smoothstep(0.015, 0.045, d);",
      "  col += vec3(0.16, 0.29, 0.18) * uSeaTint * wisp * (0.03 + wispMask * 0.28);",
      "",
      "  // Beneath solid island footprints (dMain ~ 0), mask off bright surf foam into warm earthen cavern floor so X-Ray cutaways look solid!",
      "  float underLand = 1.0 - smoothstep(0.001, 0.009, dMain);",
      "  col = mix(col, vec3(0.35, 0.23, 0.14) * mix(vec3(1.0), uSeaTint, 0.45), underLand);",
      "",
      "  // Distant upper-horizon sunlit sea-mist blend!",
      "  float rad = length(xz - vec2(1.0 * uSunSpan, 1.5 * uSunSpan));",
      "  float horizonMist = smoothstep(uHorizonRad.x, uHorizonRad.y, rad) * (0.38 + 0.62 * sunSweep);",
      "  col = mix(col, uMistCol, horizonMist * 0.94);",
      "",
      "  gl_FragColor = vec4(col, 1.0);",
      "}",
    ].join("\n");

    var envGroup = new THREE.Group();
    scene.add(envGroup);

    var oceanMat = new THREE.ShaderMaterial({
      uniforms: oceanUniforms,
      vertexShader: oceanVert,
      fragmentShader: oceanFrag,
      depthWrite: true,
    });
    var oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), oceanMat);
    oceanMesh.rotation.x = -Math.PI * 0.5;
    oceanMesh.position.y = -0.25;
    envGroup.add(oceanMesh);

    // ==================== SHARED TERRAIN & PROP MATERIALS ====================
    var terrainMat = makeTerrainGouacheMaterial();
    var contactShadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
    });
    // Subtle warm roasted-umber storybook contour (no harsh black Lego/clip-art outline!)
    var heroInkMat = makeInkHullMaterial(0.014, 0x4d311d);

    // ==================== WEATHERED VENETIAN-TERRACOTTA & SANDSTONE COASTAL LIGHTHOUSE ====================
    var lighthouseGroup = new THREE.Group();
    lighthouseGroup.position.set(14.2, -0.42, 6.2);
    envGroup.add(lighthouseGroup);
    var lighthouseBeamPivot = new THREE.Group();
    var lighthouseBeamMat = null;
    var lighthouseBeamCoreMat = null;
    var lighthouseLanternMat = null;

    (function buildLighthouse() {
      var creamMat = makeGouacheMaterial(0xded0b2, { kind: "stone" });
      var redMat = makeGouacheMaterial(0x9d4a34, { kind: "stone" });
      var stoneMat = makeGouacheMaterial(0x8e795c, { kind: "stone" });
      var wetReefMat = makeGouacheMaterial(0x6d5336, { kind: "stone" });
      var dryReefMat = makeGouacheMaterial(0x9a6b34, { kind: "stone" });
      var darkWood = makeGouacheMaterial(0x54402f, { kind: "wood" });
      var windowMat = makeGouacheMaterial(0x30363a, { kind: "solid" });
      var lanternGlass = new THREE.MeshBasicMaterial({ color: srgb(0xfff1ba) });
      lighthouseLanternMat = lanternGlass;
      var copperRoof = makeGouacheMaterial(0xc67244, { kind: "solid" });

      // Natural asymmetric coastal reef boulders emerging from surf foam (replaces geometric 11-sided disk!)
      var reefGeo = new THREE.DodecahedronGeometry(0.75, 0);
      var reefRocks = [
        [-1.65, 0.20, 0.95, 1.35, 0.65, 1.15, 0.4],
        [-0.85, 0.24, 1.72, 1.20, 0.58, 1.05, 1.1],
        [0.65, 0.18, 1.80, 1.30, 0.55, 1.10, 2.0],
        [1.75, 0.22, 0.75, 1.25, 0.62, 1.00, 2.8],
        [-1.78, 0.18, -0.55, 1.15, 0.56, 1.20, 3.7],
        [1.45, 0.16, -1.15, 1.25, 0.52, 1.10, 4.5],
      ];
      for (var rf = 0; rf < reefRocks.length; rf++) {
        var rr = reefRocks[rf];
        var rMesh = new THREE.Mesh(reefGeo, rf % 2 === 0 ? dryReefMat : wetReefMat);
        rMesh.position.set(rr[0], rr[1], rr[2]);
        rMesh.scale.set(rr[3], rr[4], rr[5]);
        rMesh.rotation.set(0.2, rr[6], 0.15);
        rMesh.receiveShadow = true;
        rMesh.castShadow = true;
        lighthouseGroup.add(rMesh);
      }

      var plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 2.16, 0.76, 18), stoneMat);
      plinth.position.y = 0.46;
      plinth.receiveShadow = true;
      lighthouseGroup.add(plinth);

      // 6 tapered alternating sun-baked Venetian terracotta & warm sandstone-parchment masonry bands
      var bandH = 1.04;
      var curY = 0.78;
      for (var b = 0; b < 6; b++) {
        var rBot = 1.80 - b * 0.095;
        var rTop = 1.80 - (b + 1) * 0.095;
        var band = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, bandH + 0.02, 20),
          b % 2 === 0 ? redMat : creamMat
        );
        band.position.y = curY + bandH * 0.5;
        band.castShadow = true;
        band.receiveShadow = true;
        lighthouseGroup.add(band);

        // Relief masonry stone blocks (matching reference painting!)
        for (var bk = 0; bk < 4; bk++) {
          var bang = b * 1.45 + bk * 1.55 - 0.6;
          var br = (rBot + rTop) * 0.5 + 0.01;
          var brick = new THREE.Mesh(
            new THREE.BoxGeometry(0.34, 0.10, 0.07),
            b % 2 === 0 ? creamMat : stoneMat
          );
          brick.position.set(Math.sin(bang) * br, curY + 0.28 + (bk % 2) * 0.36, Math.cos(bang) * br);
          brick.rotation.y = bang;
          lighthouseGroup.add(brick);
        }
        curY += bandH;
      }

      // Soft slate-umber recessed arched windows with weathered limestone sills
      var winSpecs = [
        { ang: -0.45, y: 1.95, w: 0.40, h: 0.74 },
        { ang: -0.88, y: 4.15, w: 0.35, h: 0.60 },
        { ang: 0.32, y: 5.18, w: 0.33, h: 0.54 },
      ];
      for (var wi = 0; wi < winSpecs.length; wi++) {
        var ws = winSpecs[wi];
        var wr = 1.74 - ((ws.y - 0.78) / 6.24) * 0.56;
        var wg = new THREE.Group();
        wg.position.set(Math.sin(ws.ang) * wr, ws.y, Math.cos(ws.ang) * wr);
        wg.rotation.y = ws.ang;
        var pane = new THREE.Mesh(new THREE.BoxGeometry(ws.w, ws.h, 0.15), windowMat);
        wg.add(pane);
        var arch = new THREE.Mesh(new THREE.CylinderGeometry(ws.w * 0.5, ws.w * 0.5, 0.15, 10), windowMat);
        arch.rotation.x = Math.PI * 0.5;
        arch.position.y = ws.h * 0.5;
        wg.add(arch);
        var sill = new THREE.Mesh(new THREE.BoxGeometry(ws.w + 0.16, 0.10, 0.22), stoneMat);
        sill.position.y = -ws.h * 0.5 - 0.04;
        wg.add(sill);
        lighthouseGroup.add(wg);
      }

      // 16 Crenellated Stone Corbel Brackets (Machicolations) under Watch Gallery!
      var collar = new THREE.Mesh(new THREE.CylinderGeometry(1.40, 1.24, 0.36, 20), stoneMat);
      collar.position.y = curY + 0.16;
      lighthouseGroup.add(collar);

      for (var cbIdx = 0; cbIdx < 16; cbIdx++) {
        var ca = (cbIdx / 16) * Math.PI * 2;
        var bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.25), stoneMat);
        bracket.position.set(Math.sin(ca) * 1.36, curY + 0.15, Math.cos(ca) * 1.36);
        bracket.rotation.y = ca;
        bracket.castShadow = true;
        lighthouseGroup.add(bracket);
      }

      // Circular Timber Watch Gallery & Double Iron Balustrade
      var deck = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.56, 0.20, 22), darkWood);
      deck.position.y = curY + 0.44;
      deck.castShadow = true;
      lighthouseGroup.add(deck);

      var railTop = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.044, 8, 28), darkWood);
      railTop.rotation.x = Math.PI * 0.5;
      railTop.position.y = curY + 0.98;
      lighthouseGroup.add(railTop);
      var railMid = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.032, 6, 28), darkWood);
      railMid.rotation.x = Math.PI * 0.5;
      railMid.position.y = curY + 0.74;
      lighthouseGroup.add(railMid);
      for (var p = 0; p < 16; p++) {
        var pa = (p / 16) * Math.PI * 2;
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.48, 6), darkWood);
        post.position.set(Math.sin(pa) * 1.56, curY + 0.72, Math.cos(pa) * 1.56);
        lighthouseGroup.add(post);
      }

      // Paned Lantern Room + Warm Beacon Core
      var lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.08, 0.32, 18), darkWood);
      lanternBase.position.y = curY + 0.68;
      lighthouseGroup.add(lanternBase);

      var lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.96, 0.96, 18), lanternGlass);
      lantern.position.y = curY + 1.24;
      lighthouseGroup.add(lantern);

      for (var m = 0; m < 10; m++) {
        var ma = (m / 10) * Math.PI * 2;
        var mul = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.98, 0.075), darkWood);
        mul.position.set(Math.sin(ma) * 0.96, curY + 1.24, Math.cos(ma) * 0.96);
        mul.rotation.y = ma;
        lighthouseGroup.add(mul);
      }

      // Sweeping Silky Volumetric Storybook Lighthouse Beam (Fresnel + axial feathering -> zero hard cone edges!)
      lighthouseBeamPivot.position.set(0, curY + 1.24, 0);
      lighthouseBeamPivot.rotation.y = -2.18;
      var beamVert = [
        "varying vec2 vUv;",
        "varying vec3 vViewN;",
        "varying vec3 vViewDir;",
        "void main() {",
        "  vUv = uv;",
        "  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);",
        "  vViewN = normalize(normalMatrix * normal);",
        "  vViewDir = normalize(-mvPos.xyz);",
        "  gl_Position = projectionMatrix * mvPos;",
        "}",
      ].join("\n");
      var beamFrag = [
        "uniform vec3 uColor;",
        "uniform float uAlpha;",
        "varying vec2 vUv;",
        "varying vec3 vViewN;",
        "varying vec3 vViewDir;",
        "void main() {",
        "  if (uAlpha <= 0.004) discard;",
        "  // vUv.y = 0 at narrow lantern origin, 1 at far wide end -> smoothly feather to 0.0 before cylinder tip!",
        "  float nearFade = smoothstep(0.0, 0.14, vUv.y);",
        "  float farFade = pow(max(0.0, 1.0 - smoothstep(0.05, 0.98, vUv.y)), 1.95);",
        "  float edgeSoft = pow(abs(dot(normalize(vViewN), normalize(vViewDir))), 1.75);",
        "  float a = uAlpha * nearFade * farFade * edgeSoft;",
        "  if (a <= 0.002) discard;",
        "  vec3 col = mix(uColor, vec3(1.0, 0.98, 0.88), (1.0 - vUv.y) * 0.45);",
        "  gl_FragColor = vec4(col, a);",
        "}",
      ].join("\n");
      lighthouseBeamMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: srgb(0xffe084) },
          uAlpha: { value: 0.0 },
        },
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
      });
      lighthouseBeamCoreMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: srgb(0xfff4c2) },
          uAlpha: { value: 0.0 },
        },
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
      });
      var beamOuterGeo = new THREE.CylinderGeometry(3.85, 0.34, 21.0, 20, 1, true);
      beamOuterGeo.rotateX(Math.PI * 0.5);
      beamOuterGeo.translate(0, 0, 10.9);
      var beamOuter = new THREE.Mesh(beamOuterGeo, lighthouseBeamMat);
      beamOuter.rotation.x = 0.14;
      beamOuter.renderOrder = 6;
      lighthouseBeamPivot.add(beamOuter);

      var beamCoreGeo = new THREE.CylinderGeometry(1.75, 0.20, 16.5, 16, 1, true);
      beamCoreGeo.rotateX(Math.PI * 0.5);
      beamCoreGeo.translate(0, 0, 8.6);
      var beamCore = new THREE.Mesh(beamCoreGeo, lighthouseBeamCoreMat);
      beamCore.rotation.x = 0.14;
      beamCore.renderOrder = 7;
      lighthouseBeamPivot.add(beamCore);

      // Opposite gentle counter-beam for authentic twin Fresnel lens silhouette
      var beamBack = new THREE.Mesh(beamCoreGeo, lighthouseBeamMat);
      beamBack.rotation.y = Math.PI;
      beamBack.rotation.x = -0.08;
      beamBack.scale.set(0.70, 0.70, 0.56);
      beamBack.renderOrder = 6;
      lighthouseBeamPivot.add(beamBack);

      lighthouseBeamPivot.visible = false;
      lighthouseGroup.add(lighthouseBeamPivot);

      // Domed Patinated Copper-Terracotta Roof & Finial
      var cornice = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.06, 0.16, 20), darkWood);
      cornice.position.y = curY + 1.76;
      lighthouseGroup.add(cornice);

      var dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.98, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        copperRoof
      );
      dome.position.y = curY + 1.78;
      dome.castShadow = true;
      lighthouseGroup.add(dome);

      var finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), copperRoof);
      finial.position.y = curY + 2.77;
      lighthouseGroup.add(finial);
    })();

    // ==================== 64-PARTICLE ZERO-ALLOC STORYBOOK WEATHER & FIREFLY POOL (1 DRAW CALL) ====================
    var WEATHER_COUNT = 64;
    var weatherPositions = new Float32Array(WEATHER_COUNT * 3);
    var weatherColors = new Float32Array(WEATHER_COUNT * 3);
    var weatherSizes = new Float32Array(WEATHER_COUNT);
    var weatherAlphas = new Float32Array(WEATHER_COUNT);
    var weatherSeeds = [];
    for (var wp = 0; wp < WEATHER_COUNT; wp++) {
      var sx = ((wp * 37.13) % 28) - 14;
      var sy = 0.8 + ((wp * 19.7) % 11.2);
      var sz = ((wp * 23.41) % 20) - 10;
      weatherPositions[wp * 3] = sx;
      weatherPositions[wp * 3 + 1] = sy;
      weatherPositions[wp * 3 + 2] = sz;
      weatherColors[wp * 3] = 1.0;
      weatherColors[wp * 3 + 1] = 0.98;
      weatherColors[wp * 3 + 2] = 0.90;
      weatherSizes[wp] = 0.65;
      weatherAlphas[wp] = 0.0;
      weatherSeeds.push({
        bx: sx,
        by: sy,
        bz: sz,
        phase: wp * 1.37,
        spd: 0.72 + (wp % 7) * 0.16,
        drift: 0.45 + (wp % 5) * 0.22,
        scale: 0.75 + (wp % 6) * 0.14,
      });
    }
    var weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute("position", new THREE.BufferAttribute(weatherPositions, 3));
    weatherGeo.setAttribute("aColor", new THREE.BufferAttribute(weatherColors, 3));
    weatherGeo.setAttribute("aSize", new THREE.BufferAttribute(weatherSizes, 1));
    weatherGeo.setAttribute("aAlpha", new THREE.BufferAttribute(weatherAlphas, 1));
    var weatherMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(root.devicePixelRatio || 1, maxDpr) },
      },
      vertexShader: [
        "attribute vec3 aColor;",
        "attribute float aSize;",
        "attribute float aAlpha;",
        "uniform float uPixelRatio;",
        "varying vec3 vColor;",
        "varying float vAlpha;",
        "void main() {",
        "  vColor = aColor;",
        "  vAlpha = aAlpha;",
        "  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);",
        "  gl_PointSize = clamp(aSize * uPixelRatio * (410.0 / max(8.0, -mvPosition.z)), 2.5, 32.0);",
        "  gl_Position = projectionMatrix * mvPosition;",
        "}",
      ].join("\n"),
      fragmentShader: [
        "varying vec3 vColor;",
        "varying float vAlpha;",
        "void main() {",
        "  if (vAlpha <= 0.01) discard;",
        "  vec2 d = gl_PointCoord - vec2(0.5);",
        "  float r = length(d);",
        "  if (r > 0.5) discard;",
        "  float halo = smoothstep(0.5, 0.10, r);",
        "  float core = smoothstep(0.24, 0.0, r);",
        "  vec3 col = mix(vColor, vec3(1.0, 1.0, 0.98), core * 0.55);",
        "  gl_FragColor = vec4(col, vAlpha * halo);",
        "}",
      ].join("\n"),
      transparent: true,
      depthWrite: false,
    });
    var weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    weatherPoints.renderOrder = 8;
    scene.add(weatherPoints);

    // ==================== PAINTERLY LAYERED GOUACHE LEAF-CLUSTER TREES & CUSHION SHRUBS ====================
    var trunkMat = makeGouacheMaterial(0x61442a, { kind: "wood" });
    var leafDeepMat = makeGouacheMaterial(0x4b6326, { kind: "foliage" });
    var leafMidMat = makeGouacheMaterial(0x779434, { kind: "foliage" });
    var leafSunMat = makeGouacheMaterial(0xaec442, { kind: "foliage" });
    var leafSprigMidMat = makeGouacheMaterial(0x88a638, {
      kind: "foliage",
      map: textures.leafSprig,
      alphaTest: 0.44,
      doubleSide: true,
    });
    var leafSprigSunMat = makeGouacheMaterial(0xbcd047, {
      kind: "foliage",
      map: textures.leafSprig,
      alphaTest: 0.44,
      doubleSide: true,
    });
    var boulderDarkMat = makeGouacheMaterial(0x764925, { kind: "stone" });
    var boulderMidMat = makeGouacheMaterial(0x915b2f, { kind: "stone" });

    var billowGeoA = createPainterlyLeafBillowGeo(0.4);
    var billowGeoB = createPainterlyLeafBillowGeo(2.1);
    var sprigCardGeo = new THREE.PlaneGeometry(0.74, 0.74);
    // Point sprig card normals gently upward/outward so alpha leaf cards never shade dark on backfaces!
    (function fixSprigNormals() {
      var nrm = sprigCardGeo.attributes.normal;
      for (var i = 0; i < nrm.count; i++) {
        nrm.setXYZ(i, -0.25, 0.94, 0.22);
      }
    })();

    function buildStorybookTreeMesh(scale) {
      var g = new THREE.Group();
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.85), contactShadowMat);
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = 0.05;
      g.add(sh);

      // Tapered warm oak trunk + subtle root flare
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.24, 9), trunkMat);
      trunk.position.y = 0.58;
      trunk.castShadow = true;
      g.add(trunk);
      for (var r = 0; r < 3; r++) {
        var ra = (r / 3) * Math.PI * 2 + 0.35;
        var rootButt = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.40, 6), trunkMat);
        rootButt.position.set(Math.cos(ra) * 0.17, 0.18, Math.sin(ra) * 0.17);
        rootButt.rotation.z = -Math.cos(ra) * 0.36;
        rootButt.rotation.x = Math.sin(ra) * 0.36;
        g.add(rootButt);
      }

      // Soft Layered Gouache Leaf Billows + Fluttering Alpha-Cutout Leaf Sprigs (matches reference painting!)
      var crown = new THREE.Group();
      crown.position.y = 0.98;
      var puffs = [
        // Deep moss shadow base skirt
        { geo: billowGeoA, x: 0.0, y: 0.28, z: 0.0, sx: 1.58, sy: 1.05, sz: 1.52, mat: leafDeepMat },
        { geo: billowGeoB, x: 0.34, y: 0.24, z: 0.30, sx: 1.05, sy: 0.88, sz: 1.05, mat: leafDeepMat },
        { geo: billowGeoA, x: -0.36, y: 0.30, z: 0.26, sx: 1.08, sy: 0.90, sz: 1.04, mat: leafDeepMat },
        // Lush mid-olive bough layer
        { geo: billowGeoB, x: -0.10, y: 0.78, z: -0.06, sx: 1.38, sy: 1.08, sz: 1.34, mat: leafMidMat },
        { geo: billowGeoA, x: 0.30, y: 0.70, z: -0.22, sx: 0.98, sy: 0.92, sz: 0.96, mat: leafMidMat },
        { geo: billowGeoB, x: -0.32, y: 0.76, z: 0.18, sx: 1.02, sy: 0.94, sz: 1.00, mat: leafMidMat },
        // Sunlit chartreuse-gold top crown (offset slightly toward top-left sun!)
        { geo: billowGeoA, x: -0.14, y: 1.24, z: -0.10, sx: 1.06, sy: 0.98, sz: 1.04, mat: leafSunMat },
        { geo: billowGeoB, x: -0.04, y: 1.54, z: -0.04, sx: 0.72, sy: 0.76, sz: 0.72, mat: leafSunMat },
      ];
      for (var p = 0; p < puffs.length; p++) {
        var pf = puffs[p];
        var pm = new THREE.Mesh(pf.geo, pf.mat);
        pm.position.set(pf.x, pf.y, pf.z);
        pm.scale.set(pf.sx, pf.sy, pf.sz);
        pm.rotation.y = p * 0.9;
        pm.castShadow = true;
        pm.receiveShadow = true;
        crown.add(pm);
      }

      // Fluttering painterly leaf-cluster sprigs around silhouette perimeter
      for (var s = 0; s < 9; s++) {
        var sa = (s / 9) * Math.PI * 2 + 0.2;
        var tier = s % 3;
        var sr = tier === 0 ? 0.86 : tier === 1 ? 0.68 : 0.44;
        var sy = tier === 0 ? 0.32 : tier === 1 ? 0.82 : 1.32;
        var sprig = new THREE.Mesh(sprigCardGeo, tier === 2 ? leafSprigSunMat : leafSprigMidMat);
        sprig.position.set(Math.cos(sa) * sr, sy, Math.sin(sa) * sr);
        sprig.rotation.set(-0.42, -sa + Math.PI * 0.5, (s % 2 === 0 ? 0.22 : -0.22));
        crown.add(sprig);
      }

      g.add(crown);
      g.scale.setScalar(scale || 1.0);
      return { group: g, crown: crown };
    }

    function buildStorybookShrubMesh(scale) {
      var g = new THREE.Group();
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), contactShadowMat);
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = 0.04;
      g.add(sh);

      var p1 = new THREE.Mesh(billowGeoA, leafMidMat);
      p1.position.set(0, 0.28, 0);
      p1.scale.set(1.05, 0.72, 0.98);
      p1.castShadow = true;
      p1.receiveShadow = true;
      g.add(p1);

      var p2 = new THREE.Mesh(billowGeoB, leafSunMat);
      p2.position.set(-0.14, 0.42, -0.10);
      p2.scale.set(0.76, 0.62, 0.74);
      p2.castShadow = true;
      g.add(p2);

      g.scale.setScalar(scale || 1.0);
      return g;
    }

    // ==================== 2 DISTANT UPPER FRAMING ISLETS (Leaves Foreground Sea Open for UI!) ====================
    var neighborIslets = [];
    (function buildNeighborIslets() {
      var defs = [
        { x: -15.8, z: -10.4, rx: 3.6, rz: 2.6, haloR: 3.4, seed: 3.1, trees: [[-0.8, -0.2, 0.92]], shrub: [0.9, 0.3], rock: [-1.4, 0.5] },
        { x: 15.8, z: -9.8, rx: 3.2, rz: 2.3, haloR: 3.1, seed: 5.2, trees: [[0.4, -0.2, 0.88]], shrub: [-0.7, 0.3], rock: [-1.0, 0.2] },
      ];
      for (var i = 0; i < defs.length; i++) {
        var d = defs[i];
        var ig = new THREE.Group();
        ig.position.set(d.x, 0.0, d.z);
        var isletGeo = BV.buildDecorativeIsletGeometry(d.rx, d.rz, d.seed);
        var isletMesh = new THREE.Mesh(isletGeo, terrainMat);
        isletMesh.castShadow = true;
        isletMesh.receiveShadow = true;
        ig.add(isletMesh);

        for (var t = 0; t < d.trees.length; t++) {
          var tr = buildStorybookTreeMesh(d.trees[t][2]);
          tr.group.position.set(d.trees[t][0], 1.12, d.trees[t][1]);
          ig.add(tr.group);
        }
        if (d.shrub) {
          var sb = buildStorybookShrubMesh(0.85);
          sb.position.set(d.shrub[0], 1.12, d.shrub[1]);
          ig.add(sb);
        }
        if (d.rock) {
          var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), boulderDarkMat);
          rk.scale.set(1.2, 0.8, 0.95);
          rk.position.set(d.rock[0], 1.34, d.rock[1]);
          rk.castShadow = true;
          ig.add(rk);
        }
        envGroup.add(ig);
        neighborIslets.push({ group: ig, baseX: d.x, baseZ: d.z, haloR: d.haloR });
      }
    })();

    // ==================== FOREGROUND-CORNER & OUTER-HORIZON WATERCOLOR CLOUD BANKS (Zero Islet Overlap!) ====================
    var mistSprites = [];
    (function buildPerimeterClouds() {
      var cloudGeo = new THREE.PlaneGeometry(1, 1);
      var spots = [
        // Lush bottom-left foreground watercolor cloud vignette (clear of main island & upper-left islet!)
        [-17.2, 0.65, 10.6, 13.8, 0.92],
        [-13.0, 0.78, 13.8, 12.8, 0.90],
        [-8.2, 0.62, 15.8, 11.4, 0.78],
        [-21.5, 0.82, 5.2, 13.2, 0.82],
        // Lush bottom-right foreground watercolor cloud vignette around outer sea beyond lighthouse boulders
        [10.6, 0.58, 17.8, 11.2, 0.74],
        [18.8, 0.45, 15.6, 12.2, 0.84],
        [23.6, 0.72, 10.8, 12.8, 0.82],
        // Far outer-horizon sunlit mist (strictly >= 7.5m clear of upper-left & upper-right neighbor islets!)
        [-25.5, 0.95, -3.2, 14.0, 0.58],
        [25.2, 0.95, -2.5, 14.0, 0.60],
        [-22.5, 1.05, -19.5, 16.0, 0.52],
        [22.5, 1.05, -19.0, 16.0, 0.52],
      ];
      for (var i = 0; i < spots.length; i++) {
        var ms = spots[i];
        var cMat = new THREE.MeshBasicMaterial({
          map: textures.cloudPuff,
          transparent: true,
          opacity: ms[4],
          depthWrite: false,
        });
        var cp = new THREE.Mesh(cloudGeo, cMat);
        cp.rotation.x = -Math.PI * 0.5;
        cp.rotation.z = (i % 5) * 0.42 - 0.6;
        cp.position.set(ms[0], ms[1], ms[2]);
        cp.scale.set(ms[3], ms[3] * 0.82, 1);
        cp.renderOrder = 3;
        cp.userData = {
          origX: ms[0],
          origZ: ms[2],
          origScale: ms[3],
          baseX: ms[0],
          baseZ: ms[2],
          phase: i * 1.1,
          amp: 0.55 + (i % 3) * 0.22,
          baseOp: ms[4],
        };
        envGroup.add(cp);
        mistSprites.push(cp);
      }
    })();

    function getPlayBounds() {
      var halfW = volume.nx * volume.voxel * 0.5;
      var halfD = volume.nz * volume.voxel * 0.5;
      var baseHalfW = 52 * 0.52 * 0.5;
      var baseHalfD = 40 * 0.52 * 0.5;
      return {
        minX: -(halfW - 1.9),
        maxX: halfW - 1.9,
        minZ: -(halfD - 2.2),
        maxZ: halfD - 2.2,
        halfW: halfW,
        halfD: halfD,
        scaleX: halfW / baseHalfW,
        scaleZ: halfD / baseHalfD,
        areaScale: volume.areaScale || 1.0,
      };
    }

    function syncIslandScaleLayout() {
      var b = getPlayBounds();
      var sx = b.scaleX;
      var sz = b.scaleZ;
      var sMax = Math.max(sx, sz);

      // Reposition & majestically scale lighthouse outside active island coastline
      var lhX = 14.2 * sx;
      var lhZ = 6.2 * sz;
      var lhScale = 1.0 + (sMax - 1.0) * 0.36;
      lighthouseGroup.position.set(lhX, -0.42, lhZ);
      lighthouseGroup.scale.setScalar(lhScale);
      oceanUniforms.uLighthousePos.value.set(lhX, lhZ);
      oceanUniforms.uLighthouseRad.value = 1.85 * lhScale;

      // Reposition distant upper framing islets
      var isletScale = 1.0 + (sMax - 1.0) * 0.42;
      for (var ii = 0; ii < neighborIslets.length; ii++) {
        var ni = neighborIslets[ii];
        var nxI = ni.baseX * sx;
        var nzI = ni.baseZ * sz;
        ni.group.position.set(nxI, 0.0, nzI);
        ni.group.scale.setScalar(isletScale);
        if (ii === 0) oceanUniforms.uIsletB.value.set(nxI, nzI, ni.haloR * isletScale);
        if (ii === 1) oceanUniforms.uIsletC.value.set(nxI, nzI, ni.haloR * isletScale);
      }

      // Expand perimeter watercolor clouds around outer sea rim
      var cloudScaleMul = 1.0 + (sMax - 1.0) * 0.65;
      for (var ci = 0; ci < mistSprites.length; ci++) {
        var cp = mistSprites[ci];
        var ud = cp.userData;
        ud.baseX = ud.origX * sx;
        ud.baseZ = ud.origZ * sz;
        cp.position.x = ud.baseX;
        cp.position.z = ud.baseZ;
        var cs = ud.origScale * cloudScaleMul;
        cp.scale.set(cs, cs * 0.82, 1);
      }

      oceanUniforms.uHorizonRad.value.set(23.5 * sMax, 46.0 * sMax);
      oceanUniforms.uSunSpan.value = sMax;
      sharedStyleUniforms.uWorldSpan.value = sMax;
      ensureShoreResources();
    }

    // ==================== VOXEL CHUNK MANAGER ====================
    var terrainGroup = new THREE.Group();
    scene.add(terrainGroup);

    var chunkMeshes = new Array(volume.chunksX * volume.chunksY * volume.chunksZ);

    function ensureChunkSlots() {
      var wantTotal = volume.chunksX * volume.chunksY * volume.chunksZ;
      if (chunkMeshes.length !== wantTotal) {
        for (var i = 0; i < chunkMeshes.length; i++) {
          var om = chunkMeshes[i];
          if (om) {
            terrainGroup.remove(om);
            if (om.geometry) om.geometry.dispose();
          }
        }
        chunkMeshes = new Array(wantTotal);
      }
    }

    function chunkFlatIdx(cx, cy, cz) {
      return cx + volume.chunksX * (cz + volume.chunksZ * cy);
    }

    function syncDirtyChunks() {
      ensureChunkSlots();
      var rebuilt = 0;
      for (var cy = 0; cy < volume.chunksY; cy++) {
        for (var cz = 0; cz < volume.chunksZ; cz++) {
          for (var cx = 0; cx < volume.chunksX; cx++) {
            var ci = chunkFlatIdx(cx, cy, cz);
            if (!volume.dirtyChunks[ci]) continue;
            volume.dirtyChunks[ci] = 0;

            var oldMesh = chunkMeshes[ci];
            if (oldMesh) {
              terrainGroup.remove(oldMesh);
              if (oldMesh.geometry) oldMesh.geometry.dispose();
              chunkMeshes[ci] = null;
            }

            var geo = volume.buildChunkGeometry(cx, cy, cz);
            if (geo) {
              var mesh = new THREE.Mesh(geo, terrainMat);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.userData = { isTerrain: true, chunkIdx: ci };
              terrainGroup.add(mesh);
              chunkMeshes[ci] = mesh;
            }
            rebuilt++;
          }
        }
      }
      if (rebuilt > 0) refreshShoreField();
      return rebuilt;
    }

    // ==================== HERO STORYBOOK CARTOON EXCAVATOR (SCULPTED + INK OUTLINE!) ====================
    var digger = {
      root: new THREE.Group(),
      bodyPivot: new THREE.Group(),
      turret: new THREE.Group(),
      boomPivot: new THREE.Group(),
      dipperPivot: new THREE.Group(),
      bucketPivot: new THREE.Group(),
      leftEye: null,
      rightEye: null,
      leftPupil: null,
      rightPupil: null,
      leftBrow: null,
      rightBrow: null,
      headLight: null,
      beacon: null,
      hopperMound: null,
      hopperGold: null,
      dozerPivot: null,
      drillPivot: null,
      drillCone: null,
      treadBars: [],
      smokePuffs: [],
      smokeTimer: 0,
      x: -6.5,
      y: 1.52,
      z: 4.4,
      lastTrackX: -999,
      lastTrackZ: -999,
      yaw: -Math.PI * 0.35,
      turretYaw: 0,
      pitch: 0,
      roll: 0,
      boomAngle: -0.45,
      dipperAngle: 1.2,
      bucketAngle: 0.5,
      targetBoom: -0.45,
      targetDipper: 1.2,
      targetBucket: 0.5,
      targetTurretYaw: 0,
      squint: 0,
      blinkTimer: 2.5,
      recoil: 0,
      strikeTimer: 0,
      treadPhase: 0,
      moving: false,
      smashGlow: 0,
      smashArmed: false,
      toolMode: "dig",
      hopperRatio: 0.13,
      targetHopperRatio: 0.13,
      drillScale: 0,
      bucketClod: null,
      bucketClodMat: null,
      scoopAnim: {
        active: false,
        t: 0,
        biteAt: 0.19,
        dur: 0.56,
        bitten: false,
        wx: 0, wy: 0, wz: 0,
        radius: 1.38,
        power: 1,
        reachYaw: 0,
        reachBoom: -0.45,
        reachDipper: 1.2,
        onBite: null,
      },
      drillDash: {
        active: false,
        t: 0,
        dur: 0.85,
        sx: 0, sy: 0, sz: 0,
        ex: 0, ey: 0, ez: 0,
        lastCarveDist: -99,
        totalCarved: 0,
        totalGold: 0,
        freedCrystals: [],
        freedFossils: [],
        onDone: null,
      },
    };

    var diggerMats = {
      yellow: makeGouacheMaterial(0xe6a128, { kind: "solid" }),
      red: makeGouacheMaterial(0xac452d, { kind: "solid" }),
      cream: makeGouacheMaterial(0xefe3c6, { kind: "solid" }),
      brass: makeGouacheMaterial(0xd29732, { kind: "solid" }),
      goldDrill: makeGouacheMaterial(0xf8c628, { kind: "solid" }),
      earthLoad: makeGouacheMaterial(0xc88232, { kind: "stone" }),
      woodBox: makeGouacheMaterial(0x7d5333, { kind: "wood" }),
      darkSteel: makeGouacheMaterial(0x3d4246, { kind: "solid" }),
      silver: makeGouacheMaterial(0xd8e0e6, { kind: "solid" }),
      rubber: makeGouacheMaterial(0x2f2c2a, { kind: "solid" }),
      glass: makeGouacheMaterial(0x639391, { kind: "solid" }),
      lamp: new THREE.MeshBasicMaterial({ color: srgb(0xfff3b8) }),
      white: new THREE.MeshBasicMaterial({ color: srgb(0xfaf6eb) }),
      pupil: new THREE.MeshBasicMaterial({ color: srgb(0x221c18) }),
      goldGlow: new THREE.MeshBasicMaterial({ color: srgb(0xffd638) }),
      smoke: new THREE.MeshBasicMaterial({ color: srgb(0xf6f3e8), transparent: true, opacity: 0.76 }),
    };

    (function buildExcavator() {
      scene.add(digger.root);
      digger.root.add(digger.bodyPivot);

      var diggerShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 2.85), contactShadowMat);
      diggerShadow.rotation.x = -Math.PI * 0.5;
      diggerShadow.position.y = 0.05;
      digger.bodyPivot.add(diggerShadow);

      // Chamfered Undercarriage Axle Frame
      addOutlinedMesh(digger.bodyPivot, makeRoundedBoxGeo(1.18, 0.28, 1.28, 0.07), diggerMats.darkSteel, heroInkMat, true, true).position.set(0, 0.32, 0);

      // Sculpted Rounded Caterpillar Track Pods (Left & Right)
      var treadSides = [-0.69, 0.69];
      var beltPodGeo = makeRoundedBoxGeo(0.40, 0.45, 1.28, 0.11);
      for (var s = 0; s < 2; s++) {
        var tx = treadSides[s];
        var beltCore = addOutlinedMesh(digger.bodyPivot, beltPodGeo, diggerMats.rubber, heroInkMat, true, true);
        beltCore.position.set(tx, 0.27, 0);

        for (var endZ = -0.62; endZ <= 0.63; endZ += 1.24) {
          var drumGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.39, 16);
          drumGeo.rotateZ(Math.PI * 0.5);
          addOutlinedMesh(digger.bodyPivot, drumGeo, diggerMats.rubber, heroInkMat, true, false).position.set(tx, 0.27, endZ);

          var sprockGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.43, 12);
          sprockGeo.rotateZ(Math.PI * 0.5);
          var sp = new THREE.Mesh(sprockGeo, diggerMats.brass);
          sp.position.set(tx, 0.27, endZ);
          digger.bodyPivot.add(sp);

          var hubGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 10);
          hubGeo.rotateZ(Math.PI * 0.5);
          var hb = new THREE.Mesh(hubGeo, diggerMats.red);
          hb.position.set(tx, 0.27, endZ);
          digger.bodyPivot.add(hb);
        }

        var midRoll = new THREE.CylinderGeometry(0.105, 0.105, 0.43, 10);
        midRoll.rotateZ(Math.PI * 0.5);
        var mr = new THREE.Mesh(midRoll, diggerMats.brass);
        mr.position.set(tx, 0.19, 0);
        digger.bodyPivot.add(mr);

        for (var l = 0; l < 5; l++) {
          var lug = new THREE.Mesh(makeRoundedBoxGeo(0.41, 0.055, 0.10, 0.02), diggerMats.darkSteel);
          lug.position.set(tx, 0.50, -0.58 + l * 0.29);
          digger.bodyPivot.add(lug);
          digger.treadBars.push({ mesh: lug, side: s, idx: l });
        }
      }

      // Rotating Handcrafted Turret Body
      digger.turret.position.set(0, 0.51, 0);
      digger.bodyPivot.add(digger.turret);

      // Rounded Marigold Engine Deck + Curved Terracotta Rear Counterweight
      addOutlinedMesh(digger.turret, makeRoundedBoxGeo(1.40, 0.48, 1.36, 0.13), diggerMats.yellow, heroInkMat, true, true).position.set(0, 0.25, 0.02);

      var cwGeo = new THREE.CylinderGeometry(0.69, 0.72, 0.48, 18, 1, false, Math.PI * 0.5, Math.PI);
      addOutlinedMesh(digger.turret, cwGeo, diggerMats.red, heroInkMat, true, true).position.set(0, 0.25, -0.54);

      var grille = new THREE.Mesh(makeRoundedBoxGeo(0.70, 0.20, 0.10, 0.03), diggerMats.darkSteel);
      grille.position.set(0, 0.29, -1.21);
      digger.turret.add(grille);

      // Curved Brass-Collared Exhaust Stack
      var pipe = addOutlinedMesh(digger.turret, new THREE.CylinderGeometry(0.075, 0.095, 0.62, 10), diggerMats.darkSteel, heroInkMat, true, false);
      pipe.position.set(-0.44, 0.70, -0.62);
      var pipeCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), diggerMats.brass);
      pipeCap.scale.set(1.1, 0.55, 1.1);
      pipeCap.position.set(-0.44, 1.03, -0.62);
      digger.turret.add(pipeCap);

      // Rounded Storybook Cab + Cream-Parchment Overhanging Sun-Visor Roof
      addOutlinedMesh(digger.turret, makeRoundedBoxGeo(1.04, 0.76, 0.96, 0.14), diggerMats.yellow, heroInkMat, true, true).position.set(-0.10, 0.76, 0.04);
      addOutlinedMesh(digger.turret, makeRoundedBoxGeo(1.16, 0.16, 1.12, 0.06), diggerMats.cream, heroInkMat, true, false).position.set(-0.10, 1.19, 0.08);
      var roofTrim = new THREE.Mesh(makeRoundedBoxGeo(1.06, 0.08, 0.98, 0.03), diggerMats.red);
      roofTrim.position.set(-0.10, 1.27, 0.05);
      digger.turret.add(roofTrim);

      // Recessed Windshield Frame + Celadon Tinted Glass
      var winFrame = new THREE.Mesh(makeRoundedBoxGeo(0.90, 0.52, 0.08, 0.04), diggerMats.darkSteel);
      winFrame.position.set(-0.10, 0.81, 0.49);
      digger.turret.add(winFrame);
      var windshield = new THREE.Mesh(makeRoundedBoxGeo(0.80, 0.43, 0.09, 0.03), diggerMats.glass);
      windshield.position.set(-0.10, 0.81, 0.50);
      digger.turret.add(windshield);

      // Sculpted 3D Visor-Hooded Expressive Eyes (warm storybook charm, not flat stickers!)
      function makeEye(ex) {
        var eyeGroup = new THREE.Group();
        eyeGroup.position.set(ex, 0.82, 0.53);
        var white = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), diggerMats.white);
        white.scale.set(1.0, 1.12, 0.52);
        eyeGroup.add(white);
        var pupil = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), diggerMats.pupil);
        pupil.scale.set(1.0, 1.10, 0.62);
        pupil.position.set(0, -0.01, 0.058);
        eyeGroup.add(pupil);
        var glint = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), diggerMats.white);
        glint.position.set(-0.028, 0.034, 0.10);
        eyeGroup.add(glint);
        var brow = new THREE.Mesh(makeRoundedBoxGeo(0.26, 0.075, 0.11, 0.03), diggerMats.red);
        brow.position.set(0, 0.16, 0.04);
        eyeGroup.add(brow);
        digger.turret.add(eyeGroup);
        return { group: eyeGroup, pupil: pupil, brow: brow };
      }
      var eyeL = makeEye(-0.27);
      var eyeR = makeEye(0.07);
      digger.leftEye = eyeL.group;
      digger.rightEye = eyeR.group;
      digger.leftPupil = eyeL.pupil;
      digger.rightPupil = eyeR.pupil;
      digger.leftBrow = eyeL.brow;
      digger.rightBrow = eyeR.brow;

      // Dual Brass Roof Headlamps + Real Cave-Illuminating Warm PointLight
      for (var hx = -0.34; hx <= 0.16; hx += 0.48) {
        var lampPod = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.11, 0.16, 12), diggerMats.darkSteel);
        lampPod.rotation.x = Math.PI * 0.5;
        lampPod.position.set(hx, 1.34, 0.46);
        digger.turret.add(lampPod);
        var lampLens = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), diggerMats.lamp);
        lampLens.position.set(hx, 1.34, 0.53);
        digger.turret.add(lampLens);
      }

      var caveLight = new THREE.PointLight(srgb(0xffe18c), 0.95, 12.5, 1.6);
      caveLight.position.set(0, 1.75, 1.5);
      digger.turret.add(caveLight);
      digger.headLight = caveLight;

      var beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), diggerMats.goldGlow);
      beacon.position.set(-0.10, 1.44, -0.04);
      digger.turret.add(beacon);
      digger.beacon = beacon;

      // Rounded 2-Bone IK Hydraulic Arm with Brass Pivot Pins & Forged Iron Scoop Bucket
      digger.boomPivot.position.set(0.46, 0.44, 0.52);
      digger.turret.add(digger.boomPivot);

      addOutlinedMesh(digger.boomPivot, makeRoundedBoxGeo(0.28, 0.34, 1.56, 0.08), diggerMats.yellow, heroInkMat, true, false).position.set(0, 0.08, 0.72);

      var cylBarrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.70, 10), diggerMats.red);
      cylBarrel1.rotation.x = Math.PI * 0.43;
      cylBarrel1.position.set(0, 0.31, 0.44);
      digger.boomPivot.add(cylBarrel1);
      var cylRod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.64, 8), diggerMats.silver);
      cylRod1.rotation.x = Math.PI * 0.43;
      cylRod1.position.set(0, 0.37, 0.86);
      digger.boomPivot.add(cylRod1);

      var pin1Geo = new THREE.CylinderGeometry(0.17, 0.17, 0.36, 14);
      pin1Geo.rotateZ(Math.PI * 0.5);
      addOutlinedMesh(digger.boomPivot, pin1Geo, diggerMats.brass, heroInkMat, true, false).position.set(0, 0.08, 1.46);

      digger.dipperPivot.position.set(0, 0.08, 1.46);
      digger.boomPivot.add(digger.dipperPivot);

      addOutlinedMesh(digger.dipperPivot, makeRoundedBoxGeo(0.24, 0.28, 1.30, 0.07), diggerMats.yellow, heroInkMat, true, false).position.set(0, 0, 0.62);

      var cylBarrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.56, 10), diggerMats.red);
      cylBarrel2.rotation.x = Math.PI * 0.5;
      cylBarrel2.position.set(0, 0.22, 0.38);
      digger.dipperPivot.add(cylBarrel2);
      var cylRod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.52, 8), diggerMats.silver);
      cylRod2.rotation.x = Math.PI * 0.5;
      cylRod2.position.set(0, 0.22, 0.78);
      digger.dipperPivot.add(cylRod2);

      digger.bucketPivot.position.set(0, 0, 1.24);
      digger.dipperPivot.add(digger.bucketPivot);

      // Rounded Forged-Iron Scoop Bucket + Terracotta Side Cheeks + 4 Brass-Tipped Teeth
      var scoopBack = addOutlinedMesh(digger.bucketPivot, makeRoundedBoxGeo(0.78, 0.52, 0.18, 0.05), diggerMats.darkSteel, heroInkMat, true, false);
      scoopBack.position.set(0, -0.14, 0.14);
      var scoopFloor = addOutlinedMesh(digger.bucketPivot, makeRoundedBoxGeo(0.78, 0.15, 0.56, 0.05), diggerMats.darkSteel, heroInkMat, true, false);
      scoopFloor.position.set(0, -0.36, 0.38);

      for (var bSide = -0.35; bSide <= 0.36; bSide += 0.70) {
        var cheek = addOutlinedMesh(digger.bucketPivot, makeRoundedBoxGeo(0.10, 0.50, 0.54, 0.04), diggerMats.red, heroInkMat, true, false);
        cheek.position.set(bSide, -0.16, 0.36);
      }
      for (var tIdx = 0; tIdx < 4; tIdx++) {
        var tooth = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.24, 6), diggerMats.brass);
        tooth.rotation.x = Math.PI * 0.5;
        tooth.position.set(-0.255 + tIdx * 0.17, -0.37, 0.73);
        digger.bucketPivot.add(tooth);
      }

      // Visible 3D Scooped Earth / Gold Clod tucked inside the bucket during each dig lift!
      var clodMat = makeGouacheMaterial(0xc88232, { kind: "stone" });
      var bucketClod = new THREE.Group();
      bucketClod.position.set(0, -0.14, 0.42);
      bucketClod.visible = false;
      var clodMain = addOutlinedMesh(bucketClod, new THREE.DodecahedronGeometry(0.28, 0), clodMat, heroInkMat, true, false);
      clodMain.scale.set(1.22, 0.86, 1.05);
      var clodSide = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), clodMat);
      clodSide.position.set(0.16, 0.08, -0.05);
      bucketClod.add(clodSide);
      digger.bucketPivot.add(bucketClod);
      digger.bucketClod = bucketClod;
      digger.bucketClodMat = clodMat;

      // 1. Rear Timber-Slatted Earth Hopper Basket + Dynamic 3D Earth & Gold Heap!
      var trayGroup = new THREE.Group();
      trayGroup.position.set(0.06, 0.56, -0.82);
      digger.turret.add(trayGroup);
      var trayFloor = new THREE.Mesh(makeRoundedBoxGeo(0.90, 0.08, 0.58, 0.03), diggerMats.woodBox);
      trayGroup.add(trayFloor);
      var trayBack = new THREE.Mesh(makeRoundedBoxGeo(0.92, 0.26, 0.07, 0.025), diggerMats.woodBox);
      trayBack.position.set(0, 0.12, -0.27);
      trayGroup.add(trayBack);
      for (var ts = -0.43; ts <= 0.44; ts += 0.86) {
        var traySide = new THREE.Mesh(makeRoundedBoxGeo(0.07, 0.26, 0.56, 0.025), diggerMats.woodBox);
        traySide.position.set(ts, 0.12, 0);
        trayGroup.add(traySide);
      }

      var moundGroup = new THREE.Group();
      moundGroup.position.set(0, 0.10, 0);
      var mainHeap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), diggerMats.earthLoad);
      mainHeap.scale.set(1.16, 0.78, 0.86);
      mainHeap.castShadow = true;
      moundGroup.add(mainHeap);
      var subHeap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), diggerMats.earthLoad);
      subHeap.position.set(-0.15, 0.07, 0.06);
      subHeap.scale.set(1.02, 0.84, 0.88);
      moundGroup.add(subHeap);

      var goldGroup = new THREE.Group();
      var gSpots = [[-0.13, 0.23, -0.06], [0.16, 0.20, 0.06], [0.02, 0.28, -0.02]];
      for (var gi = 0; gi < gSpots.length; gi++) {
        var gn = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), diggerMats.goldGlow);
        gn.position.set(gSpots[gi][0], gSpots[gi][1], gSpots[gi][2]);
        gn.rotation.set(gi * 0.7, gi * 1.1, 0.3);
        goldGroup.add(gn);
      }
      moundGroup.add(goldGroup);
      trayGroup.add(moundGroup);
      digger.hopperMound = moundGroup;
      digger.hopperGold = goldGroup;

      // 2. Front Folding Dozer Leveling Blade (lowers onto terrain in Grade Mode!)
      var dozerPivot = new THREE.Group();
      dozerPivot.position.set(0, 0.26, 0.56);
      digger.bodyPivot.add(dozerPivot);
      for (var da = -0.36; da <= 0.37; da += 0.72) {
        var pushArm = new THREE.Mesh(makeRoundedBoxGeo(0.11, 0.10, 0.44, 0.03), diggerMats.darkSteel);
        pushArm.position.set(da, 0.0, 0.20);
        dozerPivot.add(pushArm);
      }
      var bladeMain = addOutlinedMesh(dozerPivot, makeRoundedBoxGeo(1.56, 0.34, 0.14, 0.05), diggerMats.yellow, heroInkMat, true, false);
      bladeMain.position.set(0, 0.03, 0.43);
      bladeMain.rotation.x = -0.14;
      var bladeLip = new THREE.Mesh(makeRoundedBoxGeo(1.60, 0.09, 0.16, 0.03), diggerMats.darkSteel);
      bladeLip.position.set(0, -0.11, 0.46);
      dozerPivot.add(bladeLip);
      dozerPivot.rotation.x = -0.38;
      digger.dozerPivot = dozerPivot;

      // 3. Front Transforming Golden Bananza Spiral Drill (pops out & spins during Smash / Drill-Dash!)
      var drillPivot = new THREE.Group();
      drillPivot.position.set(-0.08, 0.44, 0.68);
      drillPivot.visible = false;
      drillPivot.scale.setScalar(0.01);
      digger.turret.add(drillPivot);

      var drillCollar = addOutlinedMesh(drillPivot, new THREE.CylinderGeometry(0.42, 0.48, 0.24, 12), diggerMats.red, heroInkMat, true, false);
      drillCollar.rotation.x = Math.PI * 0.5;
      drillCollar.position.z = 0.10;

      var drillSpin = new THREE.Group();
      drillPivot.add(drillSpin);
      var coneMesh = addOutlinedMesh(drillSpin, new THREE.ConeGeometry(0.45, 1.32, 10), diggerMats.goldDrill, heroInkMat, true, false);
      coneMesh.rotation.x = Math.PI * 0.5;
      coneMesh.position.z = 0.84;
      for (var dr = 0; dr < 3; dr++) {
        var rFrac = dr / 3;
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.37 - rFrac * 0.11, 0.045, 6, 14), diggerMats.goldGlow);
        ring.position.z = 0.42 + dr * 0.30;
        ring.rotation.y = 0.32;
        drillSpin.add(ring);
      }
      digger.drillPivot = drillPivot;
      digger.drillCone = drillSpin;

      // Soft Gouache Exhaust Smoke Puff Pool (6 puffs)
      var puffGeo = new THREE.IcosahedronGeometry(0.18, 1);
      for (var spIdx = 0; spIdx < 6; spIdx++) {
        var spMat = diggerMats.smoke.clone();
        var spMesh = new THREE.Mesh(puffGeo, spMat);
        spMesh.visible = false;
        scene.add(spMesh);
        digger.smokePuffs.push({ mesh: spMesh, mat: spMat, life: 0, maxLife: 0.9, vy: 0, vx: 0, vz: 0 });
      }
    })();

    // ==================== GROUND CATERPILLAR TREAD TRACK DECALS (Zero-Alloc Ring Buffer) ====================
    var treadPool = [];
    var treadCursor = 0;
    var treadUpVec = new THREE.Vector3(0, 0, 1);
    var treadNormVec = new THREE.Vector3(0, 1, 0);
    (function initTreadPool() {
      var trGeo = new THREE.PlaneGeometry(0.38, 0.30);
      for (var i = 0; i < 56; i++) {
        var trMat = new THREE.MeshBasicMaterial({
          map: textures.treadMark,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        var trMesh = new THREE.Mesh(trGeo, trMat);
        trMesh.visible = false;
        trMesh.renderOrder = 2;
        scene.add(trMesh);
        treadPool.push({ mesh: trMesh, mat: trMat, life: 0, maxLife: 9.5 });
      }
    })();

    function clearTreadMarks() {
      for (var i = 0; i < treadPool.length; i++) {
        treadPool[i].life = 0;
        treadPool[i].mesh.visible = false;
      }
      digger.lastTrackX = -999;
      digger.lastTrackZ = -999;
    }

    function stampTreadPair() {
      var distMoved = Math.hypot(digger.x - digger.lastTrackX, digger.z - digger.lastTrackZ);
      if (distMoved < 0.44) return;
      digger.lastTrackX = digger.x;
      digger.lastTrackZ = digger.z;

      var cosY = Math.cos(digger.yaw);
      var sinY = Math.sin(digger.yaw);
      var offsets = [-0.66, 0.66];
      for (var s = 0; s < 2; s++) {
        var off = offsets[s];
        var wx = digger.x + off * cosY;
        var wz = digger.z - off * sinY;
        var fy = volume.getFloorHeightAt(wx, wz, digger.y + 0.4);
        if (fy === null || fy < 0.05) continue;
        var sn = volume.getSurfaceNormalWorld(wx, fy, wz);
        if (sn.y < 0.55) continue;

        var slot = treadPool[treadCursor];
        treadCursor = (treadCursor + 1) % treadPool.length;
        treadNormVec.set(sn.x, sn.y, sn.z).normalize();
        slot.mesh.position.set(wx + sn.x * 0.03, fy + sn.y * 0.032, wz + sn.z * 0.03);
        slot.mesh.quaternion.setFromUnitVectors(treadUpVec, treadNormVec);
        slot.mesh.rotateZ(-digger.yaw);
        slot.maxLife = 9.5;
        slot.life = 9.5;
        slot.mat.opacity = 0.42;
        slot.mesh.visible = true;
      }
    }

    // ==================== 3D DOZER RAMP & BRIDGE BLUEPRINT PREVIEW ====================
    var gradePreviewGroup = new THREE.Group();
    gradePreviewGroup.visible = false;
    scene.add(gradePreviewGroup);

    var gradeRibbonOkMat = new THREE.MeshBasicMaterial({
      color: srgb(0x7be8a2),
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    var gradeRibbonLowMat = new THREE.MeshBasicMaterial({
      color: srgb(0xffb545),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    var gradePostMat = new THREE.MeshBasicMaterial({
      color: srgb(0xfff4b2),
      transparent: true,
      opacity: 0.88,
    });

    var gradeDeckOk = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.10, 1.0), gradeRibbonOkMat);
    var gradeDeckLow = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.08, 1.0), gradeRibbonLowMat);
    var gradePostStart = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.72, 10), gradePostMat);
    var gradePostEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.72, 10), gradePostMat);
    var gradeSlats = [];
    for (var gsi = 0; gsi < 7; gsi++) {
      var sl = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.11, 0.14), gradePostMat);
      gradePreviewGroup.add(sl);
      gradeSlats.push(sl);
    }
    gradePreviewGroup.add(gradeDeckOk);
    gradePreviewGroup.add(gradeDeckLow);
    gradePreviewGroup.add(gradePostStart);
    gradePreviewGroup.add(gradePostEnd);
    var gradeDirVec = new THREE.Vector3();
    var gradeZAxis = new THREE.Vector3(0, 0, 1);

    function setGradePreview(visible, ax, ay, az, bx, by, bz, affordRatio) {
      gradePreviewGroup.visible = Boolean(visible);
      if (!visible) return;
      var ratio = clamp(typeof affordRatio === "number" ? affordRatio : 1.0, 0.05, 1.0);
      var dx = bx - ax, dy = by - ay, dz = bz - az;
      var fullLen = Math.max(0.25, Math.hypot(dx, dy, dz));
      gradeDirVec.set(dx, dy, dz).normalize();
      var quat = new THREE.Quaternion().setFromUnitVectors(gradeZAxis, gradeDirVec);

      var okLen = fullLen * ratio;
      gradeDeckOk.position.set(
        ax + dx * ratio * 0.5,
        ay + dy * ratio * 0.5 + 0.08,
        az + dz * ratio * 0.5
      );
      gradeDeckOk.quaternion.copy(quat);
      gradeDeckOk.scale.set(1, 1, Math.max(0.15, okLen));

      if (ratio < 0.98) {
        var rem = 1.0 - ratio;
        gradeDeckLow.visible = true;
        gradeDeckLow.position.set(
          ax + dx * (ratio + rem * 0.5),
          ay + dy * (ratio + rem * 0.5) + 0.08,
          az + dz * (ratio + rem * 0.5)
        );
        gradeDeckLow.quaternion.copy(quat);
        gradeDeckLow.scale.set(1, 1, Math.max(0.12, fullLen * rem));
      } else {
        gradeDeckLow.visible = false;
      }

      gradePostStart.position.set(ax, ay + 0.36, az);
      gradePostEnd.position.set(bx, by + 0.36, bz);

      for (var i = 0; i < gradeSlats.length; i++) {
        var st = (i + 0.5) / gradeSlats.length;
        var slMesh = gradeSlats[i];
        slMesh.visible = fullLen > 0.9;
        slMesh.position.set(ax + dx * st, ay + dy * st + 0.12, az + dz * st);
        slMesh.quaternion.copy(quat);
      }
    }

    // ==================== 3D CURVED RAILWAY WOODEN SLEEPERS POOL ====================
    var cartSleepersPool = [];
    (function initCartSleepersPool() {
      var slGeo = makeRoundedBoxGeo(0.20, 0.065, 0.98, 0.02);
      var slMat = makeGouacheMaterial(0x744d30, { kind: "wood" });
      for (var i = 0; i < 150; i++) {
        var sm = new THREE.Mesh(slGeo, slMat);
        sm.visible = false;
        sm.receiveShadow = true;
        scene.add(sm);
        cartSleepersPool.push(sm);
      }
    })();

    function clearCartSleepers() {
      for (var i = 0; i < cartSleepersPool.length; i++) {
        cartSleepersPool[i].visible = false;
      }
    }

    function layoutCartSleepers(pts) {
      clearCartSleepers();
      if (!pts || pts.length < 2) return;
      var step = Math.max(1, Math.ceil(pts.length / cartSleepersPool.length));
      var slot = 0;
      for (var i = 0; i < pts.length - 1 && slot < cartSleepersPool.length; i += step) {
        var pa = pts[i];
        var pb = pts[Math.min(pts.length - 1, i + 1)];
        var dx = pb.x - pa.x;
        var dy = pb.y - pa.y;
        var dz = pb.z - pa.z;
        var hLen = Math.hypot(dx, dz);
        if (hLen < 1e-4 && i > 0) {
          dx = pa.x - pts[i - 1].x;
          dy = pa.y - pts[i - 1].y;
          dz = pa.z - pts[i - 1].z;
          hLen = Math.hypot(dx, dz) || 1;
        }
        var tie = cartSleepersPool[slot++];
        tie.position.set(pa.x, pa.y + 0.035, pa.z);
        tie.rotation.set(0, Math.atan2(-dz, dx), clamp(Math.atan2(dy, hLen), -0.6, 0.6));
        tie.visible = true;
      }
    }

    function spawnExhaustPuff(big) {
      for (var i = 0; i < digger.smokePuffs.length; i++) {
        var p = digger.smokePuffs[i];
        if (p.life <= 0) {
          var totalYaw = digger.yaw + digger.turretYaw;
          var lx = -0.44, lz = -0.62;
          var wx = digger.x + lx * Math.cos(totalYaw) + lz * Math.sin(totalYaw);
          var wz = digger.z - lx * Math.sin(totalYaw) + lz * Math.cos(totalYaw);
          p.mesh.position.set(wx, digger.y + 1.62, wz);
          p.maxLife = big ? 0.95 : 0.72;
          p.life = p.maxLife;
          p.vy = big ? 2.0 : 1.3;
          p.vx = (Math.random() - 0.5) * 0.55;
          p.vz = (Math.random() - 0.5) * 0.55;
          p.mesh.scale.setScalar(big ? 1.12 : 0.62);
          p.mat.opacity = 0.76;
          p.mesh.visible = true;
          return;
        }
      }
    }

    function aimArmAtWorld(wx, wy, wz, strongStrike) {
      var dx = wx - digger.x;
      var dz = wz - digger.z;
      var worldAngle = Math.atan2(dx, dz);
      var rel = ((worldAngle - digger.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      digger.targetTurretYaw = rel;

      var horiz = Math.hypot(dx, dz);
      var dy = wy - (digger.y + 0.96);
      var L1 = 1.46;
      var L2 = 1.38;
      var dist = clamp(Math.hypot(horiz - 0.55, dy), 0.75, L1 + L2 - 0.15);
      var elev = Math.atan2(dy, Math.max(0.35, horiz - 0.3));
      var cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
      var cosB = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
      var angA = Math.acos(cosA);
      var angB = Math.acos(cosB);

      digger.targetBoom = -(elev + angA);
      digger.targetDipper = Math.PI - angB;
      digger.targetBucket = strongStrike ? 0.95 : 0.45;
      digger.squint = strongStrike ? 1.0 : 0.72;
      digger.strikeTimer = strongStrike ? 0.34 : 0.20;
      digger.recoil = strongStrike ? 1.0 : 0.55;
      spawnExhaustPuff(strongStrike);
    }

    // ==================== DYNAMIC ISLAND PROPS, PAINTERLY GRASS, STATIONS & MINE-CART ====================
    var propsGroup = new THREE.Group();
    scene.add(propsGroup);

    var islandTrees = [];
    var islandDecorProps = [];
    var grassData = [];
    var grassMesh = null;
    var crystals = [];
    var fossilNodes = [];
    var collectedFossilIds = {};
    var boulderNodes = [];
    var pressureSwitchNode = null;
    var sharedGrassTuftGeo = createGrassTuftGeometry();
    var sharedGrassMat = makeGouacheMaterial(0xffffff, { kind: "grass", vertexColors: true, doubleSide: true });

    // Gouache Animated Canal Water Shader (WebGL1-safe, seamless silky watercolor stream along carved rivers!)
    var canalWaterUniforms = {
      uTime: { value: 0 },
      uLevel: { value: 0 },
    };
    var canalWaterMat = new THREE.ShaderMaterial({
      uniforms: canalWaterUniforms,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      vertexShader: [
        "uniform float uTime;",
        "varying vec3 vWPos;",
        "void main() {",
        "  vec3 p = position;",
        "  p.y += sin(p.x * 1.45 - uTime * 2.8 + p.z * 0.7) * 0.024 + cos(p.z * 1.85 - uTime * 2.2) * 0.018;",
        "  vec4 wp = modelMatrix * vec4(p, 1.0);",
        "  vWPos = wp.xyz;",
        "  gl_Position = projectionMatrix * viewMatrix * wp;",
        "}",
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "uniform float uLevel;",
        "varying vec3 vWPos;",
        "float cwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
        "float cwNoise(vec2 p) {",
        "  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
        "  return mix(mix(cwHash(i), cwHash(i + vec2(1.0, 0.0)), f.x), mix(cwHash(i + vec2(0.0, 1.0)), cwHash(i + vec2(1.0, 1.0)), f.x), f.y);",
        "}",
        "void main() {",
        "  vec2 fp = vec2(vWPos.x * 0.58 - uTime * 0.72, vWPos.z * 0.85);",
        "  float w1 = cwNoise(fp * 1.45 + vec2(0.0, sin(vWPos.x * 0.7 + uTime * 0.9) * 0.35));",
        "  float w2 = cwNoise(fp * 2.9 - vec2(uTime * 0.55, 1.7));",
        "  float streak = smoothstep(0.46, 0.80, w1 * 0.65 + w2 * 0.35);",
        "  float foam = smoothstep(0.76, 0.92, w1 * 0.5 + w2 * 0.55);",
        "  vec3 deepCol = vec3(0.20, 0.68, 0.56);",
        "  vec3 brightCol = vec3(0.46, 0.88, 0.72);",
        "  vec3 foamCol = vec3(0.94, 0.99, 0.93);",
        "  vec3 col = mix(deepCol, brightCol, 0.32 + streak * 0.52 + uLevel * 0.14);",
        "  col = mix(col, foamCol, foam * 0.68);",
        "  gl_FragColor = vec4(col, 0.88);",
        "}",
      ].join("\n"),
    });

    var waterFX = {
      group: new THREE.Group(),
      ribbons: [],
      fallMat: null,
      liveWaterMesh: null,
      basinMesh: null,
      duckGroup: null,
      lilypads: [],
      wheelGroup: null,
      wheelRotor: null,
      wheelFlag: null,
      wheelPos: null,
      wheelSpinning: false,
      wheelSpeed: 0,
      wheelChimeTimer: 0,
      splashTimer: 0,
      flowFront: null,
      leakStream: null,
      status: "blocked",
      targetBasinY: -0.25,
      curBasinY: -0.25,
    };
    scene.add(waterFX.group);

    var stationGroup = new THREE.Group();
    scene.add(stationGroup);

    var cartState = {
      group: new THREE.Group(),
      wheels: [],
      active: false,
      running: false,
      route: null,
      progress: 0,
      onDone: null,
      issueMarker: null,
      issueTimer: 0,
    };
    scene.add(cartState.group);

    // Build Rounded Handcrafted Timber & Forged-Iron Storybook Mine-Cart
    (function buildMineCart() {
      var woodMat = makeGouacheMaterial(0xa6442c, { kind: "wood" });
      var trimMat = makeGouacheMaterial(0xdfa32c, { kind: "wood" });
      var ironMat = makeGouacheMaterial(0x3d4246, { kind: "solid" });

      var cartShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.65), contactShadowMat);
      cartShadow.rotation.x = -Math.PI * 0.5;
      cartShadow.position.y = 0.05;
      cartState.group.add(cartShadow);

      addOutlinedMesh(cartState.group, makeRoundedBoxGeo(1.34, 0.66, 0.94, 0.11), woodMat, heroInkMat, true, true).position.set(0, 0.61, 0);
      addOutlinedMesh(cartState.group, makeRoundedBoxGeo(1.46, 0.14, 1.06, 0.05), trimMat, heroInkMat, true, false).position.set(0, 0.96, 0);

      for (var sx = -0.48; sx <= 0.49; sx += 0.48) {
        var strap = new THREE.Mesh(makeRoundedBoxGeo(0.08, 0.68, 1.00, 0.02), ironMat);
        strap.position.set(sx, 0.60, 0);
        cartState.group.add(strap);
      }

      for (var g = 0; g < 5; g++) {
        var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), diggerMats.goldGlow);
        gem.position.set(-0.30 + g * 0.15, 1.04 + (g % 2) * 0.10, (g % 3 - 1) * 0.16);
        gem.rotation.set(g * 0.5, g * 0.7, 0.3);
        cartState.group.add(gem);
      }

      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), diggerMats.lamp);
      lamp.position.set(0.71, 0.66, 0);
      cartState.group.add(lamp);

      var wheelGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.14, 16);
      wheelGeo.rotateX(Math.PI * 0.5);
      var wheelPos = [[-0.43, 0.23, 0.47], [0.43, 0.23, 0.47], [-0.43, 0.23, -0.47], [0.43, 0.23, -0.47]];
      for (var w = 0; w < 4; w++) {
        var wh = addOutlinedMesh(cartState.group, wheelGeo, ironMat, heroInkMat, true, false);
        wh.position.set(wheelPos[w][0], wheelPos[w][1], wheelPos[w][2]);
        cartState.wheels.push(wh);
      }
      cartState.group.visible = false;

      var ring = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 2.1),
        new THREE.MeshBasicMaterial({
          map: textures.brushReticle,
          color: srgb(0xe0482d),
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI * 0.5;
      ring.visible = false;
      scene.add(ring);
      cartState.issueMarker = ring;
    })();

    // ==================== SURFACE-ALIGNED PAINTERLY RETICLE & BILLOWING GOUACHE DUST PUFFS ====================
    var brushCursor = new THREE.Group();
    scene.add(brushCursor);
    var brushSphereMat = new THREE.MeshBasicMaterial({
      color: srgb(0xf5b942),
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    var brushSphere = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), brushSphereMat);
    brushCursor.add(brushSphere);

    var brushRingMat = new THREE.MeshBasicMaterial({
      map: textures.brushReticle,
      color: srgb(0xfff0a6),
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    var brushRing = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), brushRingMat);
    brushCursor.add(brushRing);
    brushCursor.visible = false;
    var cursorUpVec = new THREE.Vector3(0, 0, 1);
    var cursorNormVec = new THREE.Vector3(0, 1, 0);

    // Replace clinical floating plastic Torus shockwaves with warm billowing gouache clay-dust cloud puffs!
    var shockwaves = [];
    var dustGeo = new THREE.IcosahedronGeometry(0.28, 1);
    for (var sw = 0; sw < 28; sw++) {
      var swMat = new THREE.MeshBasicMaterial({
        color: srgb(0xf5e7c4),
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      var swMesh = new THREE.Mesh(dustGeo, swMat);
      swMesh.visible = false;
      scene.add(swMesh);
      shockwaves.push({
        mesh: swMesh,
        mat: swMat,
        life: 0,
        maxLife: 0.55,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 0.7,
        maxScale: 1.9,
      });
    }
    var dustCursorIdx = 0;

    function spawnShockwave(x, y, z, colorHex, maxScale) {
      var isBig = (maxScale || 2.0) > 3.2;
      var puffCnt = isBig ? 10 : 5;
      var dustCol = colorHex === 0x70df9e ? 0xe8dec2 : (isBig ? 0xfff0b5 : 0xf2dfc0);
      for (var i = 0; i < puffCnt; i++) {
        var s = shockwaves[dustCursorIdx];
        dustCursorIdx = (dustCursorIdx + 1) % shockwaves.length;
        var ang = (i / puffCnt) * Math.PI * 2 + Math.random() * 0.5;
        var rad = 0.25 + Math.random() * (isBig ? 0.85 : 0.45);
        s.mesh.position.set(x + Math.cos(ang) * rad, y + 0.12 + Math.random() * 0.25, z + Math.sin(ang) * rad);
        s.vx = Math.cos(ang) * (1.1 + Math.random() * (isBig ? 2.4 : 1.3));
        s.vy = 0.9 + Math.random() * (isBig ? 1.8 : 1.1);
        s.vz = Math.sin(ang) * (1.1 + Math.random() * (isBig ? 2.4 : 1.3));
        s.baseScale = isBig ? 0.95 : 0.62;
        s.maxScale = (isBig ? 2.3 : 1.45) * (0.85 + Math.random() * 0.3);
        s.mesh.scale.setScalar(s.baseScale);
        s.mat.color.copy(srgb(dustCol));
        s.mat.opacity = 0.76;
        s.maxLife = 0.46 + Math.random() * 0.22;
        s.life = s.maxLife;
        s.mesh.visible = true;
      }
    }

    // ==================== 96-CHUNK BOUNCING 3D POLYGONAL ROCK DEBRIS POOL ====================
    var debrisPool = [];
    var debrisGeo = new THREE.DodecahedronGeometry(0.23, 0);
    for (var dp = 0; dp < 96; dp++) {
      var dMat = makeGouacheMaterial(0xc68236, { kind: "stone" });
      var dMesh = new THREE.Mesh(debrisGeo, dMat);
      dMesh.visible = false;
      scene.add(dMesh);
      debrisPool.push({
        mesh: dMesh,
        mat: dMat,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        life: 0, maxLife: 1.0,
        baseScale: 1.0,
      });
    }
    var debrisCursorIdx = 0;

    function matColorHex(matId) {
      if (matId === BV.MAT.TURF) return Math.random() < 0.35 ? 0xd9bf38 : 0xc68234;
      if (matId === BV.MAT.SUBROCK) return Math.random() < 0.5 ? 0xd48c3b : 0xb56f2a;
      if (matId === BV.MAT.SAND) return 0xe8c75e;
      if (matId === BV.MAT.SANDSTONE) return 0xad4329;
      if (matId === BV.MAT.GOLD) return 0xffcf33;
      if (matId === BV.MAT.BEDROCK) return 0x3b6e6c;
      if (matId === BV.MAT.BUILT) return 0xd29c54;
      return 0xc47e32;
    }

    function spawnDebrisBurst(x, y, z, matId, count, speedMul, customHex) {
      var n = count || 12;
      var spd = speedMul || 1.0;
      for (var i = 0; i < n; i++) {
        var p = debrisPool[debrisCursorIdx];
        debrisCursorIdx = (debrisCursorIdx + 1) % debrisPool.length;
        var ang = Math.random() * Math.PI * 2;
        var up = (2.8 + Math.random() * 4.4) * spd;
        var out = (1.6 + Math.random() * 3.8) * spd;
        p.mesh.position.set(
          x + (Math.random() - 0.5) * 0.7,
          y + (Math.random() - 0.5) * 0.6,
          z + (Math.random() - 0.5) * 0.7
        );
        p.vx = Math.cos(ang) * out;
        p.vy = up;
        p.vz = Math.sin(ang) * out;
        p.rx = (Math.random() - 0.5) * 11;
        p.ry = (Math.random() - 0.5) * 11;
        p.rz = (Math.random() - 0.5) * 11;
        p.maxLife = 0.75 + Math.random() * 0.55;
        p.life = p.maxLife;
        p.baseScale = (0.62 + Math.random() * 0.82) * (spd > 1.25 ? 1.22 : 1.0);
        p.mesh.scale.setScalar(p.baseScale);
        p.mat.color.copy(srgb(customHex || matColorHex(matId)));
        p.mesh.visible = true;
      }
    }

    // ==================== CURATED STORYBOOK FOLIAGE, OPEN VELVET MEADOW & TIMBER DEPOTS ====================
    function clearGroup(grp) {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
    }

    var dummyObj = new THREE.Object3D();

    function populateStorybookFoliage(island) {
      islandTrees = [];
      islandDecorProps = [];
      grassData = [];

      var b = getPlayBounds();
      var sx = b.scaleX;
      var sz = b.scaleZ;
      var isGiant = (b.areaScale || 1.0) > 1.15;

      var seed = island.id * 131 + 19;
      function nextRand() {
        seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
        return seed / 0x7fffffff;
      }

      // 1. Focal Hierarchy: Hero Gouache Trees on Scenic Headlands & Bluffs (5 on 1x; 10-26 across 2x-8x continents!)
      var treeCandidates = [
        [-2.2, -4.8, 1.06],
        [8.4, -5.3, 0.98],
        [-8.6, -4.8, 0.88],
        [8.0, 4.3, 0.92],
        [2.4, 5.4, 0.82],
      ];
      if (isGiant) {
        treeCandidates = [];
        var wantTrees = Math.min(24, Math.round(6 + b.areaScale * 2.4));
        var placedTrees = [];
        for (var ta = 0; ta < wantTrees * 14 && placedTrees.length < wantTrees; ta++) {
          var cxT = (nextRand() - 0.5) * (b.halfW * 1.72);
          var czT = (nextRand() - 0.5) * (b.halfD * 1.68);
          var tooClose = false;
          for (var ptI = 0; ptI < placedTrees.length; ptI++) {
            if (Math.hypot(cxT - placedTrees[ptI][0], czT - placedTrees[ptI][1]) < 4.8) {
              tooClose = true;
              break;
            }
          }
          if (tooClose) continue;
          if (island.pressureSwitch && Math.hypot(cxT - island.pressureSwitch.x, czT - island.pressureSwitch.z) < 3.0) continue;
          treeCandidates.push([cxT, czT, 0.84 + nextRand() * 0.34]);
          placedTrees.push([cxT, czT]);
        }
      }
      for (var i = 0; i < treeCandidates.length; i++) {
        var tx = treeCandidates[i][0];
        var tz = treeCandidates[i][1];
        var tScale = treeCandidates[i][2];
        if (Math.hypot(tx - island.startPos.x, tz - island.startPos.z) < 2.9) continue;
        if (island.cart) {
          if (Math.hypot(tx - island.cart.startX, tz - island.cart.z) < 3.2) continue;
          if (Math.hypot(tx - island.cart.endX, tz - island.cart.z) < 3.2) continue;
          if (Math.abs(tz - island.cart.z) < 2.1) continue;
        }
        var fy = volume.getTopSurfaceHeightAt(tx, tz);
        if (fy === null || fy < 1.2) continue;
        var tNorm = volume.getSurfaceNormalWorld(tx, fy, tz);
        if (tNorm.y < 0.80) continue;
        var mat = volume.getMaterialAtWorld(tx, fy - 0.25, tz);
        if (mat !== BV.MAT.TURF && mat !== BV.MAT.SAND) continue;
        var built = buildStorybookTreeMesh(tScale);
        built.group.position.set(tx, fy - 0.06, tz);
        built.group.rotation.y = i * 1.45;
        propsGroup.add(built.group);
        islandTrees.push({
          group: built.group,
          crown: built.crown,
          x: tx, y: fy, z: tz,
          alive: true,
          falling: false,
          fallVel: 0,
          phase: i * 0.85,
        });
      }

      // 2. Ringed Tree Stumps, Nestled Roasted-Umber Boulders & Low Cushion Olive Shrubs!
      var stumpSideMat = makeGouacheMaterial(0x857159, { kind: "wood" });
      var stumpTopMat = makeGouacheMaterial(0xffffff, { kind: "solid", map: textures.stumpTop });
      var decorSpots = [
        { x: -8.2, z: 2.6, kind: "stump" },
        { x: 1.5, z: 3.4, kind: "boulder_shrub" },
        { x: -1.6, z: 5.0, kind: "stump" },
        { x: -4.1, z: 3.0, kind: "boulder" },
        { x: 1.9, z: -2.9, kind: "boulder_shrub" },
        { x: -4.6, z: 5.3, kind: "shrub" },
      ];
      if (isGiant) {
        decorSpots = [];
        var kinds = ["stump", "boulder_shrub", "boulder", "shrub"];
        var wantDecor = Math.min(26, Math.round(7 + b.areaScale * 2.5));
        for (var da = 0; da < wantDecor * 6 && decorSpots.length < wantDecor; da++) {
          var dxP = (nextRand() - 0.5) * (b.halfW * 1.72);
          var dzP = (nextRand() - 0.5) * (b.halfD * 1.66);
          if (island.pressureSwitch && Math.hypot(dxP - island.pressureSwitch.x, dzP - island.pressureSwitch.z) < 2.6) continue;
          decorSpots.push({ x: dxP, z: dzP, kind: kinds[da % kinds.length] });
        }
      }
      for (var d = 0; d < decorSpots.length; d++) {
        var ds = decorSpots[d];
        if (Math.hypot(ds.x - island.startPos.x, ds.z - island.startPos.z) < 2.2) continue;
        if (island.cart && Math.abs(ds.z - island.cart.z) < 1.7) continue;
        var dfy = volume.getTopSurfaceHeightAt(ds.x, ds.z);
        if (dfy === null || dfy < 1.25) continue;
        var dm = volume.getMaterialAtWorld(ds.x, dfy - 0.25, ds.z);
        if (dm !== BV.MAT.TURF) continue;

        var dg = new THREE.Group();
        var sh = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), contactShadowMat);
        sh.rotation.x = -Math.PI * 0.5;
        sh.position.y = 0.05;
        dg.add(sh);

        if (ds.kind === "stump") {
          var st = new THREE.Mesh(
            new THREE.CylinderGeometry(0.33, 0.41, 0.56, 12),
            [stumpSideMat, stumpTopMat, stumpSideMat]
          );
          st.position.y = 0.26;
          st.castShadow = true;
          st.receiveShadow = true;
          dg.add(st);
        } else if (ds.kind === "shrub") {
          dg.add(buildStorybookShrubMesh(0.92));
        } else {
          var rk1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), boulderDarkMat);
          rk1.scale.set(1.18, 0.86, 0.96);
          rk1.position.y = 0.32;
          rk1.rotation.set(0.25, d * 1.1, 0.15);
          rk1.castShadow = true;
          rk1.receiveShadow = true;
          dg.add(rk1);
          var rk2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boulderMidMat);
          rk2.scale.set(1.1, 0.78, 1.0);
          rk2.position.set(0.38, 0.19, 0.22);
          rk2.rotation.set(0.4, d * 0.7, 0.2);
          rk2.castShadow = true;
          dg.add(rk2);
          if (ds.kind === "boulder_shrub") {
            var bShrub = buildStorybookShrubMesh(0.76);
            bShrub.position.set(-0.48, 0.0, 0.24);
            dg.add(bShrub);
          }
        }
        dg.position.set(ds.x, dfy - 0.04, ds.z);
        propsGroup.add(dg);
        islandDecorProps.push({ group: dg, x: ds.x, y: dfy, z: ds.z, alive: true });
      }

      // 3. Soft Rounded Gouache Grass Strokes ONLY Along Swath Borders & Rock Edges (1 Instanced Draw Call!)
      var maxGrass = isGiant ? Math.min(720, Math.round(235 * Math.pow(b.areaScale, 0.56))) : 235;
      var maxAttempts = Math.round(maxGrass * 7.2);
      var spanX = 23.0 * sx;
      var spanZ = 16.5 * sz;

      for (var gAttempt = 0; gAttempt < maxAttempts && grassData.length < maxGrass; gAttempt++) {
        var gx = (nextRand() - 0.5) * spanX;
        var gz = (nextRand() - 0.5) * spanZ;
        // Keep the sandy-pebble cart footpath & excavator spawn completely clean!
        if (island.cart && Math.abs(gz - island.cart.z) < 1.15) continue;
        if (Math.hypot(gx - island.startPos.x, gz - island.startPos.z) < 1.8) continue;

        // Concentrate tufts into lush ribbons along meadow color-patch transitions (just like reference image.png!)
        var bandWave = Math.sin(gx * 0.56 + 1.1) * Math.cos(gz * 0.58 - 0.6);
        if (Math.abs(bandWave) > 0.34 && nextRand() < 0.90) continue;

        var gfy = volume.getTopSurfaceHeightAt(gx, gz);
        if (gfy === null || gfy < 1.15) continue;
        var gmat = volume.getMaterialAtWorld(gx, gfy - 0.25, gz);
        if (gmat !== BV.MAT.TURF) continue;
        var gn = volume.getSurfaceNormalWorld(gx, gfy, gz);
        if (gn.y < 0.84) continue;
        if (volume.sampleDensityWorld(gx + 0.78, gfy - 0.35, gz) < 0.1 ||
            volume.sampleDensityWorld(gx - 0.78, gfy - 0.35, gz) < 0.1 ||
            volume.sampleDensityWorld(gx, gfy - 0.35, gz + 0.78) < 0.1 ||
            volume.sampleDensityWorld(gx, gfy - 0.35, gz - 0.78) < 0.1) continue;

        grassData.push({
          x: gx, y: gfy - 0.03, z: gz,
          rotY: nextRand() * Math.PI * 2,
          scale: 0.82 + nextRand() * 0.44,
          alive: true,
        });
      }

      if (grassData.length > 0) {
        grassMesh = new THREE.InstancedMesh(sharedGrassTuftGeo, sharedGrassMat, grassData.length);
        for (var gi = 0; gi < grassData.length; gi++) {
          var gd = grassData[gi];
          dummyObj.position.set(gd.x, gd.y, gd.z);
          dummyObj.rotation.set(0, gd.rotY, 0);
          dummyObj.scale.setScalar(gd.scale);
          dummyObj.updateMatrix();
          grassMesh.setMatrixAt(gi, dummyObj.matrix);
        }
        grassMesh.instanceMatrix.needsUpdate = true;
        propsGroup.add(grassMesh);
      } else {
        grassMesh = null;
      }
    }

    function createCrystalNodes(island) {
      crystals = [];
      var list = island.crystals || [];
      var bodyMat = new THREE.MeshBasicMaterial({ color: srgb(0xffda3d) });
      var coreGeo = new THREE.OctahedronGeometry(0.56, 0);
      var shardGeo = new THREE.OctahedronGeometry(0.28, 0);

      for (var i = 0; i < list.length; i++) {
        var spec = list[i];
        var g = new THREE.Group();
        var main = addOutlinedMesh(g, coreGeo, bodyMat, heroInkMat, true, false);
        main.scale.set(0.88, 1.38, 0.88);
        for (var s = 0; s < 3; s++) {
          var sh = new THREE.Mesh(shardGeo, bodyMat);
          var ang = (s / 3) * Math.PI * 2;
          sh.position.set(Math.cos(ang) * 0.38, -0.18, Math.sin(ang) * 0.38);
          sh.rotation.z = 0.45 * Math.cos(ang);
          sh.rotation.x = 0.45 * Math.sin(ang);
          sh.scale.set(0.8, 1.3, 0.8);
          g.add(sh);
        }
        g.position.set(spec.x, spec.y, spec.z);
        propsGroup.add(g);

        var sonarMat = new THREE.MeshBasicMaterial({
          color: srgb(0xffe65e),
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthTest: false,
          depthWrite: false,
        });
        var sonarMesh = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.57, 28), sonarMat);
        sonarMesh.position.set(spec.x, spec.y, spec.z);
        propsGroup.add(sonarMesh);

        crystals.push({
          id: spec.id,
          x: spec.x,
          y: spec.y,
          z: spec.z,
          group: g,
          sonarMesh: sonarMesh,
          sonarMat: sonarMat,
          collected: false,
          popTimer: 0,
        });
      }
    }

    // ==================== 10 HAND-CRAFTED 3D PREHISTORIC FOSSILS & RELICS ====================
    function buildFossilMesh(spec) {
      var g = new THREE.Group();
      var mainMat = makeGouacheMaterial(spec.color, { kind: "stone" });
      var accMat = makeGouacheMaterial(spec.accent, { kind: "solid" });
      var darkMat = makeGouacheMaterial(0x3a2a1e, { kind: "solid" });

      if (spec.id === "ammonite") {
        // Coiled ribbed spiral shell
        for (var a = 0; a < 9; a++) {
          var t = a / 8;
          var ang = t * Math.PI * 2.55;
          var rad = 0.08 + t * 0.34;
          var sz = 0.09 + t * 0.14;
          var seg = addOutlinedMesh(g, new THREE.SphereGeometry(sz, 8, 7), a % 2 === 0 ? mainMat : accMat, heroInkMat, true, false);
          seg.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0);
          seg.scale.set(1.0, 1.0, 0.65);
        }
      } else if (spec.id === "trex_tooth") {
        // Curved ivory dinosaur fang embedded in warm stone root
        var rootBlock = addOutlinedMesh(g, new THREE.DodecahedronGeometry(0.32, 0), accMat, heroInkMat, true, false);
        rootBlock.position.set(0, -0.24, 0);
        rootBlock.scale.set(1.1, 0.72, 0.9);
        var fang = addOutlinedMesh(g, new THREE.ConeGeometry(0.22, 0.78, 8), mainMat, heroInkMat, true, false);
        fang.position.set(0.06, 0.22, 0);
        fang.rotation.z = -0.28;
        fang.scale.set(0.82, 1.0, 0.52);
      } else if (spec.id === "trilobite") {
        // Three-lobed segmented ancient sea arthropod on slate slab
        var slab = addOutlinedMesh(g, new THREE.CylinderGeometry(0.46, 0.50, 0.16, 8), accMat, heroInkMat, true, false);
        slab.rotation.x = Math.PI * 0.25;
        for (var rb = -2; rb <= 2; rb++) {
          var lobe = new THREE.Mesh(new THREE.BoxGeometry(0.54 - Math.abs(rb) * 0.07, 0.10, 0.12), mainMat);
          lobe.position.set(0, rb * 0.12, 0.10);
          slab.add(lobe);
        }
        var head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mainMat);
        head.scale.set(1.25, 0.55, 0.85);
        head.position.set(0, 0.30, 0.10);
        slab.add(head);
      } else if (spec.id === "fern_fossil") {
        // Fossilized emerald fern frond imprint on ochre tablet
        var tablet = addOutlinedMesh(g, makeRoundedBoxGeo(0.76, 0.92, 0.18, 0.05), accMat, heroInkMat, true, false);
        var stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.08), mainMat);
        stem.position.z = 0.09;
        tablet.add(stem);
        for (var lf = -2; lf <= 2; lf++) {
          var wLf = 0.26 - Math.abs(lf) * 0.035;
          var leafL = new THREE.Mesh(new THREE.BoxGeometry(wLf, 0.09, 0.08), mainMat);
          leafL.position.set(-wLf * 0.55, lf * 0.13, 0.09);
          leafL.rotation.z = 0.38;
          tablet.add(leafL);
          var leafR = new THREE.Mesh(new THREE.BoxGeometry(wLf, 0.09, 0.08), mainMat);
          leafR.position.set(wLf * 0.55, lf * 0.13, 0.09);
          leafR.rotation.z = -0.38;
          tablet.add(leafR);
        }
      } else if (spec.id === "amethyst_geode") {
        // Cracked stone geode bursting with violet crystal spires
        var shell = addOutlinedMesh(g, new THREE.SphereGeometry(0.45, 10, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), darkMat, heroInkMat, true, false);
        shell.position.y = -0.05;
        for (var sp = 0; sp < 5; sp++) {
          var ang2 = (sp / 5) * Math.PI * 2;
          var spire = addOutlinedMesh(g, new THREE.OctahedronGeometry(sp === 0 ? 0.26 : 0.18, 0), sp % 2 === 0 ? mainMat : accMat, heroInkMat, true, false);
          spire.scale.set(0.68, 1.65, 0.68);
          spire.position.set(sp === 0 ? 0 : Math.cos(ang2) * 0.22, 0.16, sp === 0 ? 0 : Math.sin(ang2) * 0.22);
          spire.rotation.z = sp === 0 ? 0 : -Math.cos(ang2) * 0.32;
          spire.rotation.x = sp === 0 ? 0 : Math.sin(ang2) * 0.32;
        }
      } else if (spec.id === "ancient_turtle") {
        // Domed hexagonal scute shell
        var rim = addOutlinedMesh(g, new THREE.CylinderGeometry(0.48, 0.52, 0.14, 8), accMat, heroInkMat, true, false);
        rim.position.y = -0.06;
        var dome = addOutlinedMesh(g, new THREE.SphereGeometry(0.44, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mainMat, heroInkMat, true, false);
        dome.scale.set(1.0, 0.82, 1.15);
        dome.position.y = -0.04;
        var ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.64), accMat);
        ridge.position.y = 0.28;
        g.add(ridge);
      } else if (spec.id === "amber_gem") {
        // Translucent glowing honey amber dome with preserved tiny dark prehistoric insect inside!
        var amberMat = new THREE.MeshBasicMaterial({ color: srgb(spec.color), transparent: true, opacity: 0.86 });
        var gem = addOutlinedMesh(g, new THREE.DodecahedronGeometry(0.46, 0), amberMat, heroInkMat, true, false);
        gem.scale.set(1.0, 1.18, 0.78);
        var bugBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), darkMat);
        bugBody.scale.set(0.8, 1.5, 0.8);
        g.add(bugBody);
        for (var ws = -1; ws <= 1; ws += 2) {
          var wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.04), accMat);
          wing.position.set(ws * 0.14, 0.04, 0.04);
          wing.rotation.z = ws * 0.35;
          g.add(wing);
        }
      } else if (spec.id === "mammoth_tusk") {
        // Twin curved ivory woolly-mammoth tusks mounted on glacial ice-stone base
        var iceBase = addOutlinedMesh(g, new THREE.DodecahedronGeometry(0.32, 0), accMat, heroInkMat, true, false);
        iceBase.position.set(0, -0.24, 0);
        iceBase.scale.set(1.25, 0.68, 0.95);
        for (var side = -1; side <= 1; side += 2) {
          for (var ts = 0; ts < 5; ts++) {
            var u = ts / 4;
            var rSeg = 0.11 * (1 - u * 0.62);
            var tx = side * (0.14 + Math.sin(u * 2.15) * 0.34);
            var ty = -0.14 + u * 0.64 - Math.pow(u, 2.2) * 0.10;
            var tz = Math.sin(u * 2.5) * 0.14;
            var segT = addOutlinedMesh(g, new THREE.SphereGeometry(rSeg, 8, 7), mainMat, heroInkMat, true, false);
            segT.position.set(tx, ty, tz);
            segT.scale.set(1.0, 1.35, 1.0);
          }
        }
      } else if (spec.id === "archaeopteryx") {
        // Feathered winged prehistoric bird relief fossil on warm volcanic sandstone tablet
        var vSlab = addOutlinedMesh(g, makeRoundedBoxGeo(0.88, 0.90, 0.17, 0.05), accMat, heroInkMat, true, false);
        var spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), mainMat);
        spine.position.set(0, -0.02, 0.09);
        vSlab.add(spine);
        var skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mainMat);
        skull.position.set(0.06, 0.28, 0.10);
        skull.scale.set(1.3, 0.85, 0.8);
        vSlab.add(skull);
        for (var fw = 0; fw < 4; fw++) {
          var lenW = 0.34 - fw * 0.04;
          var angW = 0.22 + fw * 0.22;
          var fL = new THREE.Mesh(new THREE.BoxGeometry(lenW, 0.075, 0.07), mainMat);
          fL.position.set(-0.18 - fw * 0.02, 0.12 - fw * 0.09, 0.09);
          fL.rotation.z = angW;
          vSlab.add(fL);
          var fR = new THREE.Mesh(new THREE.BoxGeometry(lenW, 0.075, 0.07), mainMat);
          fR.position.set(0.18 + fw * 0.02, 0.12 - fw * 0.09, 0.09);
          fR.rotation.z = -angW;
          vSlab.add(fR);
        }
        var tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.30, 5), mainMat);
        tail.position.set(0, -0.30, 0.09);
        vSlab.add(tail);
      } else if (spec.id === "stegosaurus_plate") {
        // Armored twin kite-shaped Stegosaurus dorsal plates anchored in warm sandstone ridge
        var ridgeBase = addOutlinedMesh(g, makeRoundedBoxGeo(0.76, 0.24, 0.42, 0.06), accMat, heroInkMat, true, false);
        ridgeBase.position.y = -0.24;
        var plateSpecs = [[-0.18, 0.14, 0.06, 0.92, 0.14], [0.16, 0.20, -0.06, 1.12, -0.12]];
        for (var pi = 0; pi < plateSpecs.length; pi++) {
          var ps = plateSpecs[pi];
          var plate = addOutlinedMesh(g, new THREE.OctahedronGeometry(0.32 * ps[3], 0), mainMat, heroInkMat, true, false);
          plate.scale.set(0.86, 1.38, 0.32);
          plate.position.set(ps[0], ps[1], ps[2]);
          plate.rotation.z = ps[4];
        }
      } else if (spec.id === "triceratops_horn") {
        // Iconic armored Triceratops bony frill crest + 3 ivory horns!
        var frill = addOutlinedMesh(g, new THREE.CylinderGeometry(0.52, 0.46, 0.14, 9), accMat, heroInkMat, true, false);
        frill.rotation.x = Math.PI * 0.42;
        frill.position.set(0, 0.06, -0.12);
        var brow = addOutlinedMesh(g, new THREE.DodecahedronGeometry(0.28, 0), accMat, heroInkMat, true, false);
        brow.position.set(0, -0.06, 0.08);
        brow.scale.set(1.15, 0.85, 1.0);
        for (var hs = -1; hs <= 1; hs += 2) {
          var horn = addOutlinedMesh(g, new THREE.ConeGeometry(0.11, 0.64, 8), mainMat, heroInkMat, true, false);
          horn.position.set(hs * 0.22, 0.18, 0.30);
          horn.rotation.x = 0.82;
          horn.rotation.z = -hs * 0.22;
        }
        var noseHorn = addOutlinedMesh(g, new THREE.ConeGeometry(0.08, 0.32, 7), mainMat, heroInkMat, true, false);
        noseHorn.position.set(0, -0.14, 0.36);
        noseHorn.rotation.x = 1.1;
      } else if (spec.id === "pterosaur_wing") {
        // Elongated winged Pterosaur skeleton relief on crimson sandstone slab
        var pSlab = addOutlinedMesh(g, makeRoundedBoxGeo(0.96, 0.84, 0.17, 0.05), accMat, heroInkMat, true, false);
        var crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 5), mainMat);
        crest.position.set(0, 0.24, 0.10);
        crest.rotation.z = -0.75;
        pSlab.add(crest);
        for (var pw = -1; pw <= 1; pw += 2) {
          var wingArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.07), mainMat);
          wingArm.position.set(pw * 0.22, 0.04, 0.10);
          wingArm.rotation.z = pw * 0.34;
          pSlab.add(wingArm);
          var wingTip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.06), mainMat);
          wingTip.position.set(pw * 0.34, -0.14, 0.10);
          wingTip.rotation.z = -pw * 0.58;
          pSlab.add(wingTip);
        }
      } else if (spec.id === "meteorite_core") {
        // Starlight-veined cosmic indigo-obsidian meteor stone with glowing crystal core!
        var coreMat = new THREE.MeshBasicMaterial({ color: srgb(spec.color) });
        var rockShell = addOutlinedMesh(g, new THREE.DodecahedronGeometry(0.44, 0), accMat, heroInkMat, true, false);
        rockShell.scale.set(1.08, 0.96, 1.02);
        var starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), coreMat);
        starCore.scale.set(1.32, 0.68, 1.32);
        starCore.rotation.set(0.4, 0.5, 0.3);
        g.add(starCore);
        var starSpike = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), coreMat);
        starSpike.scale.set(0.65, 1.65, 0.65);
        g.add(starSpike);
      } else if (spec.id === "giant_clam") {
        // Fluted giant prehistoric Tridacna clam shell cradling a luminous pink pearl!
        var botShell = addOutlinedMesh(g, new THREE.CylinderGeometry(0.48, 0.32, 0.18, 9), mainMat, heroInkMat, true, false);
        botShell.position.y = -0.14;
        var topShell = addOutlinedMesh(g, new THREE.CylinderGeometry(0.46, 0.32, 0.16, 9), mainMat, heroInkMat, true, false);
        topShell.position.set(0, 0.16, -0.18);
        topShell.rotation.x = -0.78;
        var pearl = addOutlinedMesh(g, new THREE.SphereGeometry(0.18, 12, 10), accMat, heroInkMat, true, false);
        pearl.position.set(0, 0.02, 0.06);
      } else if (spec.id === "coral_crown") {
        // Branching turquoise-teal & gold prehistoric coral reef crown!
        var crownRing = addOutlinedMesh(g, new THREE.TorusGeometry(0.30, 0.09, 7, 14), accMat, heroInkMat, true, false);
        crownRing.rotation.x = Math.PI * 0.5;
        crownRing.position.y = -0.16;
        for (var cb2 = 0; cb2 < 5; cb2++) {
          var ca2 = (cb2 / 5) * Math.PI * 2;
          var br = addOutlinedMesh(g, new THREE.ConeGeometry(0.10, 0.58, 6), cb2 % 2 === 0 ? mainMat : accMat, heroInkMat, true, false);
          br.position.set(Math.cos(ca2) * 0.24, 0.12, Math.sin(ca2) * 0.24);
          br.rotation.z = -Math.cos(ca2) * 0.38;
          br.rotation.x = Math.sin(ca2) * 0.38;
        }
        var centerGem = addOutlinedMesh(g, new THREE.OctahedronGeometry(0.18, 0), mainMat, heroInkMat, true, false);
        centerGem.position.y = 0.22;
      } else {
        // dino_egg: Twin speckled prehistoric eggs nestled in rocky nest
        var nest = addOutlinedMesh(g, new THREE.TorusGeometry(0.38, 0.14, 7, 12), accMat, heroInkMat, true, false);
        nest.rotation.x = Math.PI * 0.5;
        nest.position.y = -0.18;
        for (var ei = 0; ei < 2; ei++) {
          var egg = addOutlinedMesh(g, new THREE.SphereGeometry(0.25, 10, 8), mainMat, heroInkMat, true, false);
          egg.scale.set(0.85, 1.30, 0.85);
          egg.position.set(ei === 0 ? -0.16 : 0.18, 0.08, ei === 0 ? 0.06 : -0.08);
          egg.rotation.z = ei === 0 ? 0.22 : -0.26;
        }
      }

      return g;
    }

    function createFossilNodes(island) {
      fossilNodes = [];
      var list = BV.getFossilsForIsland ? BV.getFossilsForIsland(island.id) : [];
      for (var i = 0; i < list.length; i++) {
        var spec = list[i];
        var g = buildFossilMesh(spec);
        g.position.set(spec.x, spec.y, spec.z);
        propsGroup.add(g);

        var sonarMat = new THREE.MeshBasicMaterial({
          color: srgb(0x4bf0d8),
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthTest: false,
          depthWrite: false,
        });
        var sonarMesh = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.57, 28), sonarMat);
        sonarMesh.position.set(spec.x, spec.y, spec.z);
        propsGroup.add(sonarMesh);

        fossilNodes.push({
          spec: spec,
          id: spec.id,
          x: spec.x,
          y: spec.y,
          z: spec.z,
          group: g,
          sonarMesh: sonarMesh,
          sonarMat: sonarMat,
          collected: false,
          alreadyCataloged: Boolean(collectedFossilIds[spec.id]),
          popTimer: 0,
        });
      }
    }

    // ==================== ROLLING QUARRY BOULDERS & MECHANICAL PRESSURE SWITCH ====================
    function buildBouldersAndSwitch(island) {
      boulderNodes = [];
      pressureSwitchNode = null;

      var rockMat = makeGouacheMaterial(0x7c7465, { kind: "stone" });
      var mossMat = makeGouacheMaterial(0x7a9632, { kind: "foliage" });
      var bList = island.boulders || [];
      for (var i = 0; i < bList.length; i++) {
        var bs = bList[i];
        var r = bs.radius || 0.68;
        var fy = volume.getFloorHeightAt(bs.x, bs.z, 7.5);
        if (fy === null || fy < 0.2) continue;

        var bg = new THREE.Group();
        var body = addOutlinedMesh(bg, new THREE.DodecahedronGeometry(r, 0), rockMat, heroInkMat, true, true);
        body.scale.set(1.06, 0.94, 1.02);
        var mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.56, 0), mossMat);
        mossCap.position.set(0.12, r * 0.56, -0.06);
        mossCap.scale.set(1.2, 0.45, 1.1);
        bg.add(mossCap);
        bg.position.set(bs.x, fy + r * 0.88, bs.z);
        propsGroup.add(bg);

        boulderNodes.push({
          id: bs.id,
          group: bg,
          x: bs.x,
          y: fy + r * 0.88,
          z: bs.z,
          homeY: fy,
          radius: r,
          vx: 0,
          vy: 0,
          vz: 0,
          rolling: false,
          sunk: false,
          dustTimer: 0,
          thudCooldown: 0,
        });
      }

      if (island.pressureSwitch) {
        var sw = island.pressureSwitch;
        var swY = volume.getFloorHeightAt(sw.x, sw.z, 5.0);
        if (swY !== null && swY > 0.2) {
          var sg = new THREE.Group();
          sg.position.set(sw.x, swY + 0.04, sw.z);
          var timberBase = addOutlinedMesh(sg, new THREE.CylinderGeometry(sw.radius * 0.96, sw.radius * 1.06, 0.16, 12), makeGouacheMaterial(0x7d5333, { kind: "wood" }), heroInkMat, true, true);
          timberBase.position.y = 0.08;
          var plateMat = makeGouacheMaterial(0xd84e32, { kind: "solid" });
          var plate = addOutlinedMesh(sg, new THREE.CylinderGeometry(sw.radius * 0.72, sw.radius * 0.78, 0.22, 12), plateMat, heroInkMat, true, true);
          plate.position.y = 0.24;
          var ringDec = new THREE.Mesh(new THREE.TorusGeometry(sw.radius * 0.46, 0.055, 6, 16), diggerMats.goldGlow);
          ringDec.rotation.x = Math.PI * 0.5;
          ringDec.position.y = 0.36;
          plate.add(ringDec);
          propsGroup.add(sg);

          pressureSwitchNode = {
            spec: sw,
            group: sg,
            plate: plate,
            plateMat: plateMat,
            x: sw.x,
            y: swY,
            z: sw.z,
            radius: sw.radius,
            triggered: false,
            pressDepth: 0,
          };
        }
      }
    }

    // Build Grounded Pegged-Timber Plank Loading Platforms & Route Signposts (inspired by image.png timber plank!)
    function buildStations(island) {
      clearGroup(stationGroup);
      if (!island.cart) {
        cartState.group.visible = false;
        cartState.active = false;
        sharedStyleUniforms.uCartTrack.value.set(0, 0, 0, 0);
        return;
      }
      cartState.active = true;
      cartState.running = false;
      cartState.group.visible = true;
      cartState.group.position.set(island.cart.startX, island.cart.startY, island.cart.z);
      cartState.group.rotation.set(0, 0, 0);
      sharedStyleUniforms.uCartTrack.value.set(island.cart.startX, island.cart.endX, island.cart.z, 1.0);

      var plankMat = makeGouacheMaterial(0x967c5e, { kind: "wood" });
      var oakMat = makeGouacheMaterial(0x7c502d, { kind: "wood" });
      var signBoardMat = makeGouacheMaterial(0xe6d4ae, { kind: "wood" });
      var railIron = makeGouacheMaterial(0x474d54, { kind: "solid" });
      var redRoofMat = makeGouacheMaterial(0xa8432c, { kind: "solid" });
      var goldFlagMat = makeGouacheMaterial(0xf2be35, { kind: "solid", doubleSide: true });

      var deckPlankGeo = makeRoundedBoxGeo(2.42, 0.14, 0.44, 0.04);

      function makeDepot(wx, wy, wz, isGoal) {
        var dg = new THREE.Group();
        dg.position.set(wx, wy, wz);

        var platShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.3), contactShadowMat);
        platShadow.rotation.x = -Math.PI * 0.5;
        platShadow.position.y = 0.03;
        dg.add(platShadow);

        // 3 wide pegged weathered-timber deck planks (cohesive solid platform instead of scattered grey sticks!)
        for (var pz = -1; pz <= 1; pz++) {
          var plank = new THREE.Mesh(deckPlankGeo, plankMat);
          plank.position.set(0, 0.06, pz * 0.48);
          plank.receiveShadow = true;
          plank.castShadow = true;
          dg.add(plank);
        }

        // Twin forged-iron rails nested into the timber deck
        for (var rz = -0.46; rz <= 0.47; rz += 0.92) {
          var rail = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.07, 0.08), railIron);
          rail.position.set(0, 0.14, rz);
          dg.add(rail);
        }

        // Rounded oak end-buffer beam
        var stopX = isGoal ? 1.06 : -1.06;
        var bumper = new THREE.Mesh(makeRoundedBoxGeo(0.24, 0.44, 1.42, 0.05), oakMat);
        bumper.position.set(stopX, 0.28, 0);
        bumper.castShadow = true;
        dg.add(bumper);

        // Wooden lantern post + directional arrow sign
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.45, 8), oakMat);
        post.position.set(stopX * 0.65, 1.22, -1.08);
        post.castShadow = true;
        dg.add(post);

        var signArrow = new THREE.Mesh(makeRoundedBoxGeo(0.68, 0.30, 0.09, 0.03), signBoardMat);
        signArrow.position.set(stopX * 0.65 + (isGoal ? -0.18 : 0.22), 1.48, -1.02);
        signArrow.castShadow = true;
        dg.add(signArrow);

        var arm = new THREE.Mesh(makeRoundedBoxGeo(0.13, 0.13, 1.05, 0.03), oakMat);
        arm.position.set(stopX * 0.65, 2.30, -0.64);
        arm.castShadow = true;
        dg.add(arm);

        var lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.19, 7), redRoofMat);
        lanternCap.position.set(stopX * 0.65, 2.12, -0.20);
        dg.add(lanternCap);
        var lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), diggerMats.lamp);
        lanternBulb.position.set(stopX * 0.65, 1.95, -0.20);
        dg.add(lanternBulb);

        if (isGoal) {
          var flag = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.88, 3), goldFlagMat);
          flag.rotation.z = -Math.PI * 0.5;
          flag.position.set(stopX * 0.65 + 0.42, 2.58, -1.08);
          flag.userData = { flutter: true };
          dg.add(flag);

          var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), diggerMats.goldGlow);
          star.position.set(stopX * 0.65, 2.75, -1.08);
          star.userData = { spin: true };
          dg.add(star);
        }
        stationGroup.add(dg);
      }

      makeDepot(island.cart.startX, island.cart.startY, island.cart.z, false);
      makeDepot(island.cart.endX, island.cart.endY, island.cart.z, true);
    }

    function buildWaterfalls(island) {
      clearGroup(waterFX.group);
      waterFX.ribbons = [];
      waterFX.liveWaterMesh = null;
      waterFX.basinMesh = null;
      waterFX.duckGroup = null;
      waterFX.lilypads = [];
      waterFX.wheelGroup = null;
      waterFX.wheelRotor = null;
      waterFX.wheelFlag = null;
      waterFX.wheelPos = null;
      waterFX.wheelSpinning = false;
      waterFX.wheelSpeed = 0;
      waterFX.wheelChimeTimer = 0;
      waterFX.splashTimer = 0;
      waterFX.flowFront = null;
      waterFX.leakStream = null;
      waterFX.status = "blocked";

      var fallMat = waterFX.fallMat;
      if (!fallMat) {
        fallMat = new THREE.MeshBasicMaterial({
          color: srgb(0x9ef5cb),
          transparent: true,
          opacity: 0.80,
          side: THREE.DoubleSide,
        });
        waterFX.fallMat = fallMat;
      }
      if (textures.waterfall && !fallMat.map) {
        fallMat.map = textures.waterfall;
        fallMat.needsUpdate = true;
      }

      function addWaterfallCurtain(x, yTop, yBot, z, w, rotY) {
        var h = Math.max(0.5, yTop - yBot);
        var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fallMat);
        mesh.position.set(x, (yTop + yBot) * 0.5, z);
        mesh.rotation.y = rotY || 0;
        waterFX.group.add(mesh);

        var splash = new THREE.Mesh(
          new THREE.TorusGeometry(w * 0.48, 0.13, 8, 16),
          new THREE.MeshBasicMaterial({ color: srgb(0xebfff2), transparent: true, opacity: 0.82 })
        );
        splash.rotation.x = Math.PI * 0.5;
        splash.position.set(x, yBot + 0.10, z);
        waterFX.group.add(splash);
        waterFX.ribbons.push({ mesh: mesh, splash: splash, phase: Math.random() * 6 });
      }

      if (island.waterGoal) {
        var wfSpec = island.waterGoal.waterfall || { x: -10.8, yTop: 5.0, yBot: 0.4, z: 0.0, w: 2.5 };
        addWaterfallCurtain(wfSpec.x, wfSpec.yTop, wfSpec.yBot, wfSpec.z, wfSpec.w, Math.PI * 0.5);

        // Live Dynamic Voxel-Flooded Canal Water Mesh (conforms 100% to every canal & dam the player sculpts!)
        var liveGeo = new THREE.BufferGeometry();
        liveGeo.setAttribute("position", new THREE.Float32BufferAttribute([], 3));
        var liveWaterMesh = new THREE.Mesh(liveGeo, canalWaterMat);
        liveWaterMesh.frustumCulled = false;
        waterFX.group.add(liveWaterMesh);
        waterFX.liveWaterMesh = liveWaterMesh;
        waterFX.curBasinY = 0.0;
        waterFX.targetBasinY = 0.0;

        // Storybook 3D Wooden Waterwheel & Timber Mill Frame on the north oasis bank!
        if (island.waterGoal.wheel) {
          var wh = island.waterGoal.wheel;
          var wg = new THREE.Group();
          wg.position.set(wh.x, wh.y, wh.z);
          var timberMat = makeGouacheMaterial(0x965f32, { kind: "wood" });
          var paddleMat = makeGouacheMaterial(0xde9e46, { kind: "wood" });
          var flagGreenMat = makeGouacheMaterial(0x45bd5c, { kind: "solid" });

          // Sturdy timber A-frame supporting the axle on the rock bank
          for (var pz = -0.58; pz <= 0.59; pz += 1.16) {
            var post = addOutlinedMesh(wg, makeRoundedBoxGeo(0.24, 1.85, 0.24, 0.04), timberMat, heroInkMat, true, false);
            post.position.set(0, 0.35, pz);
          }
          var crossBeam = addOutlinedMesh(wg, makeRoundedBoxGeo(0.26, 0.24, 1.48, 0.04), timberMat, heroInkMat, true, false);
          crossBeam.position.set(0, 1.24, 0);

          // Spinning 8-paddle wooden waterwheel rotor dipping into the flowing channel!
          var rotor = new THREE.Group();
          rotor.position.set(0, 0.55, 0.0);
          var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.32, 10), diggerMats.brass);
          axle.rotation.x = Math.PI * 0.5;
          rotor.add(axle);
          for (var side = -0.34; side <= 0.35; side += 0.68) {
            var rim = addOutlinedMesh(rotor, new THREE.TorusGeometry(0.92, 0.085, 7, 16), timberMat, heroInkMat, true, false);
            rim.position.z = side;
          }
          for (var pi = 0; pi < 8; pi++) {
            var ang = (pi / 8) * Math.PI * 2;
            var spoke = new THREE.Mesh(makeRoundedBoxGeo(0.10, 1.82, 0.10, 0.02), timberMat);
            spoke.rotation.z = ang;
            rotor.add(spoke);
            var paddle = addOutlinedMesh(rotor, makeRoundedBoxGeo(0.12, 0.38, 0.80, 0.02), paddleMat, heroInkMat, true, false);
            paddle.position.set(Math.cos(ang) * 0.94, Math.sin(ang) * 0.94, 0);
            paddle.rotation.z = ang;
            rotor.add(paddle);
          }
          wg.add(rotor);

          // Mechanical Power Indicator Flag atop mill frame (flips upright & bright when water drives the wheel!)
          var flagPivot = new THREE.Group();
          flagPivot.position.set(0, 1.34, -0.52);
          var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8), timberMat);
          pole.position.y = 0.55;
          flagPivot.add(pole);
          var flagTri = addOutlinedMesh(flagPivot, new THREE.ConeGeometry(0.28, 0.74, 3), flagGreenMat, heroInkMat, true, false);
          flagTri.rotation.z = -Math.PI * 0.5;
          flagTri.position.set(0.36, 0.96, 0);
          flagPivot.rotation.z = -1.25;
          wg.add(flagPivot);

          waterFX.group.add(wg);
          waterFX.wheelGroup = wg;
          waterFX.wheelRotor = rotor;
          waterFX.wheelFlag = flagPivot;
          waterFX.wheelPos = { x: wh.x, y: wh.y, z: wh.z };
        }

        // Buoyant Storybook Lilypads + Pink Lotus Blossoms floating with the rising water!
        var padMat = makeGouacheMaterial(0x529b47, { kind: "foliage" });
        var lotusMat = makeGouacheMaterial(0xf58ca6, { kind: "solid" });
        var padSpecs = (island.waterGoal.lilypads && island.waterGoal.lilypads.length) ? island.waterGoal.lilypads : [
          { x: -1.6, z: -1.5, r: 0.52, phase: 0.4 },
          { x: 1.9, z: 1.4, r: 0.46, phase: 2.1 },
          { x: -1.1, z: 1.8, r: 0.40, phase: 4.0 },
        ];
        for (var lpi = 0; lpi < padSpecs.length; lpi++) {
          var ps = padSpecs[lpi];
          var pg = new THREE.Group();
          var pad = new THREE.Mesh(new THREE.CylinderGeometry(ps.r, ps.r, 0.07, 12, 1, false, 0.35, Math.PI * 1.82), padMat);
          pg.add(pad);
          if (lpi < 2 || lpi === 3) {
            var blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), lotusMat);
            blossom.position.set(0.06, 0.11, 0);
            blossom.scale.set(1.1, 0.72, 1.1);
            pg.add(blossom);
          }
          pg.position.set(ps.x, -0.02, ps.z);
          waterFX.group.add(pg);
          waterFX.lilypads.push({ group: pg, bx: ps.x, bz: ps.z, phase: ps.phase });
        }

        var duck = new THREE.Group();
        var duckYellow = makeGouacheMaterial(0xf5c636, { kind: "solid" });
        var beakMat = makeGouacheMaterial(0xd95a2b, { kind: "solid" });
        addOutlinedMesh(duck, new THREE.SphereGeometry(0.62, 12, 10), duckYellow, heroInkMat, true, false).position.y = 0.42;
        duck.children[0].scale.set(1.25, 0.85, 0.95);
        addOutlinedMesh(duck, new THREE.SphereGeometry(0.40, 12, 10), duckYellow, heroInkMat, true, false).position.set(0.44, 0.98, 0);
        var beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), beakMat);
        beak.rotation.z = -Math.PI * 0.5;
        beak.position.set(0.84, 0.94, 0);
        duck.add(beak);
        for (var ez = -0.18; ez <= 0.19; ez += 0.36) {
          var eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), diggerMats.pupil);
          eye.position.set(0.66, 1.08, ez);
          duck.add(eye);
        }
        var dStart = island.waterGoal.duckStart || { x: 0.2, z: 0.0 };
        duck.position.set(dStart.x, 0.0, dStart.z);
        waterFX.duckHome = { x: dStart.x, z: dStart.z };
        waterFX.duckSwimSpan = 1.35 * Math.sqrt(Math.max(1.0, volume.areaScale || 1.0));
        waterFX.group.add(duck);
        waterFX.duckGroup = duck;
      } else if (island.id === 1 || island.id === 6) {
        addWaterfallCurtain(8.3, 3.4, -0.25, -7.4, 2.0, 0.25);
      }
    }

    function rebuildLiveCanalWater(flow) {
      if (!waterFX.liveWaterMesh || !flow || !flow.wetCells) return;
      var cells = flow.wetCells;
      var count = Math.floor(cells.length / 3);
      var pos = new Float32Array(count * 18);
      var vox = volume.voxel || BV.VOXEL;
      var ox = volume.originX;
      var oz = volume.originZ;
      var springZoneX = (currentIsland && currentIsland.waterGoal && typeof currentIsland.waterGoal.springZoneX === "number")
        ? currentIsland.waterGoal.springZoneX
        : -5.8;
      var half = vox * 0.506;
      var pIdx = 0;
      var filledMode = flow.status === "filled";
      for (var i = 0; i < count; i++) {
        var gx = cells[i * 3];
        var gz = cells[i * 3 + 1];
        var wx = ox + gx * vox;
        var wz = oz + gz * vox;
        // Seamless flat elevation per hydraulic zone so adjacent cells join smoothly with zero cracks or seams!
        var wy = (filledMode || wx < springZoneX) ? 1.12 : 0.78;
        var x0 = wx - half, x1 = wx + half;
        var z0 = wz - half, z1 = wz + half;
        pos[pIdx++] = x0; pos[pIdx++] = wy; pos[pIdx++] = z0;
        pos[pIdx++] = x0; pos[pIdx++] = wy; pos[pIdx++] = z1;
        pos[pIdx++] = x1; pos[pIdx++] = wy; pos[pIdx++] = z1;
        pos[pIdx++] = x0; pos[pIdx++] = wy; pos[pIdx++] = z0;
        pos[pIdx++] = x1; pos[pIdx++] = wy; pos[pIdx++] = z1;
        pos[pIdx++] = x1; pos[pIdx++] = wy; pos[pIdx++] = z0;
      }
      var geo = waterFX.liveWaterMesh.geometry;
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.computeBoundingSphere();
    }

    // ==================== TELEPHOTO MINIATURE DIORAMA & MEGA-CONTINENT FOLLOW/OVERVIEW CAMERA RIG ====================
    var camState = {
      azimuth: 0.12,
      targetAzimuth: 0.12,
      polar: 0.77,
      targetPolar: 0.77,
      distance: 41.2,
      targetDistance: 41.2,
      baseDist: 41.2,
      overviewDist: 41.2,
      zoomMul: 1.0,
      overview: false,
      focusX: 1.5,
      focusY: 1.6,
      focusZ: 0.9,
      portraitBiasZ: 0.0,
      shakeMag: 0,
      hitStop: 0,
    };

    function computeCameraTargets(snapFocus) {
      var b = getPlayBounds();
      var isGiant = (b.areaScale || 1.0) > 1.15;
      var sx = b.scaleX;
      var sz = b.scaleZ;
      var sMax = Math.max(sx, sz);

      var wantX, wantY, wantZ, wantDist, wantPol;
      if (camState.overview) {
        wantX = 1.2 * sx;
        wantY = 1.8;
        wantZ = 0.6 * sz + camState.portraitBiasZ * Math.max(1.0, sx * 0.62);
        wantDist = camState.overviewDist * camState.zoomMul;
        wantPol = isGiant ? 0.69 : 0.77;
      } else if (isGiant) {
        var trX = cartState.running ? cartState.group.position.x : digger.x;
        var trY = cartState.running ? cartState.group.position.y : digger.y;
        var trZ = cartState.running ? cartState.group.position.z : digger.z;
        var maxPanX = Math.max(2.0, b.halfW - 6.5);
        var maxPanZ = Math.max(2.0, b.halfD - 4.8);
        wantX = clamp(trX * 0.94, -maxPanX, maxPanX);
        wantY = clamp(trY + 0.40, 1.1, 4.6);
        wantZ = clamp(trZ * 0.94, -maxPanZ, maxPanZ) + camState.portraitBiasZ * 0.85;
        var closeMul = clamp(1.0 + (sMax - 1.0) * 0.24, 1.0, 1.44);
        wantDist = camState.baseDist * closeMul * camState.zoomMul;
        wantPol = camState.targetPolar;
      } else {
        wantX = digger.x * 0.17 + 2.15;
        wantY = clamp(digger.y + 0.35, 1.1, 4.2);
        wantZ = digger.z * 0.22 + 0.75 + camState.portraitBiasZ;
        wantDist = camState.baseDist * camState.zoomMul;
        wantPol = camState.targetPolar;
      }

      camState.targetDistance = clamp(wantDist, 24.0, 260.0);
      if (snapFocus) {
        camState.focusX = wantX;
        camState.focusY = wantY;
        camState.focusZ = wantZ;
        camState.distance = camState.targetDistance;
      }
      return { x: wantX, y: wantY, z: wantZ, pol: wantPol, b: b };
    }

    function updateCamera(dt) {
      var tgt = computeCameraTargets(false);
      var followRate = (tgt.b.areaScale > 1.15 && !camState.overview) ? 5.2 : 4.2;
      camState.focusX = damp(camState.focusX, tgt.x, followRate, dt);
      camState.focusY = damp(camState.focusY, tgt.y, followRate, dt);
      camState.focusZ = damp(camState.focusZ, tgt.z, followRate, dt);

      camState.azimuth = damp(camState.azimuth, camState.targetAzimuth, 9.5, dt);
      camState.polar = damp(camState.polar, tgt.pol, 7.5, dt);
      camState.distance = damp(camState.distance, camState.targetDistance, 7.5, dt);

      var sinP = Math.sin(camState.polar);
      var cosP = Math.cos(camState.polar);
      var cx = camState.focusX + Math.sin(camState.azimuth) * sinP * camState.distance;
      var cy = camState.focusY + cosP * camState.distance;
      var cz = camState.focusZ + Math.cos(camState.azimuth) * sinP * camState.distance;

      var sx = 0, sy = 0, sz = 0;
      if (camState.shakeMag > 0.005) {
        sx = (Math.random() - 0.5) * camState.shakeMag;
        sy = (Math.random() - 0.5) * camState.shakeMag;
        sz = (Math.random() - 0.5) * camState.shakeMag;
        camState.shakeMag = Math.max(0, camState.shakeMag - dt * 3.8);
      }

      camera.position.set(cx + sx, Math.max(2.0, cy + sy), cz + sz);
      camera.lookAt(camState.focusX, camState.focusY, camState.focusZ);

      // Keep crisp directional shadows centered around the camera focus across 1x-8x continents!
      var wantBound = camState.overview
        ? clamp(Math.max(tgt.b.halfW, tgt.b.halfD) * 1.18, 20.5, 52.0)
        : clamp(20.5 + (Math.max(tgt.b.scaleX, tgt.b.scaleZ) - 1.0) * 4.5, 20.5, 29.0);
      if (Math.abs(wantBound - curShadowBound) > 1.2) {
        curShadowBound = wantBound;
        sunLight.shadow.camera.left = -curShadowBound;
        sunLight.shadow.camera.right = curShadowBound;
        sunLight.shadow.camera.top = curShadowBound;
        sunLight.shadow.camera.bottom = -curShadowBound;
        sunLight.shadow.camera.updateProjectionMatrix();
      }
      var sOff = atmosScratch.curSunOffset;
      var sDistMul = curShadowBound > 30 ? 1.55 : 1.0;
      sunLight.target.position.set(camState.focusX, 1.0, camState.focusZ);
      sunLight.position.set(
        camState.focusX + sOff.x * sDistMul,
        sOff.y * sDistMul,
        camState.focusZ + sOff.z * sDistMul
      );
      sunLight.target.updateMatrixWorld();
    }

    // ==================== RAYCASTING & FREEFORM BRUSH QUERIES ====================
    var raycaster = new THREE.Raycaster();
    var buildFallbackPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.52);

    function raycastWorld(clientX, clientY, allowBridgePlane) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      var ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      var ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

      var meshes = [];
      for (var i = 0; i < chunkMeshes.length; i++) {
        if (chunkMeshes[i]) meshes.push(chunkMeshes[i]);
      }
      var hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        var h = hits[0];
        var n = h.face ? h.face.normal.clone() : new THREE.Vector3(0, 1, 0);
        return {
          point: h.point.clone(),
          normal: n,
          onTerrain: true,
        };
      }

      if (allowBridgePlane) {
        var pt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(buildFallbackPlane, pt)) {
          var b = getPlayBounds();
          if (Math.abs(pt.x) <= b.halfW - 1.2 && Math.abs(pt.z) <= b.halfD - 1.4) {
            return {
              point: pt,
              normal: new THREE.Vector3(0, 1, 0),
              onTerrain: false,
            };
          }
        }
      }
      return null;
    }

    // ==================== PROP, GRASS, TREE SUPPORT, FOSSIL & CRYSTAL DISCOVERY ====================
    function checkPropsAndCrystals() {
      var newlyFreed = [];
      for (var i = 0; i < crystals.length; i++) {
        var cr = crystals[i];
        if (cr.collected) continue;
        var d = volume.sampleDensityWorld(cr.x, cr.y, cr.z);
        if (d <= 0.06) {
          cr.collected = true;
          cr.popTimer = 1.15;
          spawnDebrisBurst(cr.x, cr.y, cr.z, BV.MAT.GOLD, 22, 1.25, 0xffe44d);
          spawnShockwave(cr.x, cr.y, cr.z, 0xffe44d, 3.6);
          newlyFreed.push(cr);
        }
      }

      var newlyFreedFossils = [];
      for (var fi = 0; fi < fossilNodes.length; fi++) {
        var fn = fossilNodes[fi];
        if (fn.collected) continue;
        var fd = volume.sampleDensityWorld(fn.x, fn.y, fn.z);
        if (fd <= 0.08) {
          fn.collected = true;
          fn.popTimer = 1.55;
          collectedFossilIds[fn.id] = true;
          spawnDebrisBurst(fn.x, fn.y, fn.z, BV.MAT.GOLD, 24, 1.20, fn.spec.accent || 0x4bf0d8);
          spawnShockwave(fn.x, fn.y, fn.z, 0x4bf0d8, 4.0);
          newlyFreedFossils.push(fn.spec);
        }
      }

      // Wake perched quarry boulders whenever terrain beneath them is undermined!
      for (var bi = 0; bi < boulderNodes.length; bi++) {
        var bn = boulderNodes[bi];
        if (bn.sunk) continue;
        var curFy = volume.getFloorHeightAt(bn.x, bn.z, bn.y + 0.5);
        if (curFy === null || bn.y - bn.radius * 0.88 - curFy > 0.16) {
          bn.rolling = true;
        }
      }

      var treesPopped = 0;
      for (var t = 0; t < islandTrees.length; t++) {
        var pt = islandTrees[t];
        if (!pt.alive) continue;
        if (volume.sampleDensityWorld(pt.x, pt.y - 0.22, pt.z) < 0.0 ||
            volume.sampleDensityWorld(pt.x, pt.y + 0.55, pt.z) > 0.12 ||
            volume.getMaterialAtWorld(pt.x, pt.y, pt.z) === BV.MAT.BUILT ||
            volume.getMaterialAtWorld(pt.x, pt.y - 0.35, pt.z) === BV.MAT.BUILT) {
          pt.alive = false;
          pt.falling = true;
          pt.fallVel = 1.2;
          spawnDebrisBurst(pt.x, pt.y + 1.6, pt.z, BV.MAT.TURF, 14, 1.0, 0x7a9632);
          treesPopped++;
        }
      }

      for (var dp = 0; dp < islandDecorProps.length; dp++) {
        var dec = islandDecorProps[dp];
        if (!dec.alive) continue;
        if (volume.sampleDensityWorld(dec.x, dec.y - 0.20, dec.z) < 0.0 ||
            volume.sampleDensityWorld(dec.x, dec.y + 0.50, dec.z) > 0.12 ||
            volume.getMaterialAtWorld(dec.x, dec.y, dec.z) === BV.MAT.BUILT ||
            volume.getMaterialAtWorld(dec.x, dec.y - 0.35, dec.z) === BV.MAT.BUILT) {
          dec.alive = false;
          dec.group.visible = false;
          spawnDebrisBurst(dec.x, dec.y + 0.4, dec.z, BV.MAT.TURF, 8, 0.85, 0x7a4e28);
        }
      }

      if (grassMesh && grassData.length > 0) {
        var grassDirty = false;
        for (var gi = 0; gi < grassData.length; gi++) {
          var gd = grassData[gi];
          if (!gd.alive) continue;
          if (volume.sampleDensityWorld(gd.x, gd.y - 0.25, gd.z) < -0.02 ||
              volume.sampleDensityWorld(gd.x, gd.y + 0.55, gd.z) > 0.25) {
            gd.alive = false;
            dummyObj.position.set(0, -50, 0);
            dummyObj.scale.set(0.001, 0.001, 0.001);
            dummyObj.updateMatrix();
            grassMesh.setMatrixAt(gi, dummyObj.matrix);
            grassDirty = true;
          }
        }
        if (grassDirty) grassMesh.instanceMatrix.needsUpdate = true;
      }

      return { freedCrystals: newlyFreed, freedFossils: newlyFreedFossils, treesPopped: treesPopped };
    }

    // ==================== EXCAVATOR FREE-ROAM MOVEMENT ====================
    function placeDiggerOnSurface(wx, wz, refY) {
      var b = getPlayBounds();
      var clampedX = clamp(wx, b.minX, b.maxX);
      var clampedZ = clamp(wz, b.minZ, b.maxZ);
      var fy = volume.getFloorHeightAt(clampedX, clampedZ, refY !== undefined ? refY : digger.y);
      if (fy === null || fy < -0.22) return false;
      if (refY !== undefined && fy - refY > 0.72) return false;
      if (!volume.hasHeadroomAt(clampedX, fy, clampedZ, 1.35)) return false;

      digger.x = clampedX;
      digger.y = fy;
      digger.z = clampedZ;
      return true;
    }

    function driveDigger(inputX, inputZ, dt) {
      var mag = Math.hypot(inputX, inputZ);
      if (mag < 0.08) {
        digger.moving = false;
        return false;
      }
      var nx = inputX / Math.max(1, mag);
      var nz = inputZ / Math.max(1, mag);

      var sinA = Math.sin(camState.azimuth);
      var cosA = Math.cos(camState.azimuth);
      var wxDir = nx * cosA - nz * sinA;
      var wzDir = -nx * sinA - nz * cosA;
      var dirLen = Math.hypot(wxDir, wzDir) || 1;
      wxDir /= dirLen;
      wzDir /= dirLen;

      var speedMul = clamp(1.0 + (Math.sqrt(volume.areaScale || 1.0) - 1.0) * 0.42, 1.0, 1.78);
      var speed = 5.4 * speedMul * Math.min(1, mag);
      var stepX = wxDir * speed * dt;
      var stepZ = wzDir * speed * dt;

      var targetYaw = Math.atan2(wxDir, wzDir);
      digger.yaw = angleLerp(digger.yaw, targetYaw, clamp(dt * 11, 0, 1));

      var moved = placeDiggerOnSurface(digger.x + stepX, digger.z + stepZ, digger.y);
      if (!moved) {
        moved = placeDiggerOnSurface(digger.x + stepX, digger.z, digger.y) ||
                placeDiggerOnSurface(digger.x, digger.z + stepZ, digger.y);
      }
      digger.moving = moved;
      if (moved) {
        digger.treadPhase += dt * speed * 2.2;
        stampTreadPair();
        digger.smokeTimer -= dt;
        if (digger.smokeTimer <= 0) {
          digger.smokeTimer = 0.28;
          spawnExhaustPuff(false);
        }
      }
      return moved;
    }

    function nudgeDiggerToward(tx, tz, minStopDist, dt) {
      var dx = tx - digger.x;
      var dz = tz - digger.z;
      var dist = Math.hypot(dx, dz);
      if (dist <= minStopDist) {
        digger.moving = false;
        return true;
      }
      var ux = dx / dist;
      var uz = dz / dist;
      var targetYaw = Math.atan2(ux, uz);
      digger.yaw = angleLerp(digger.yaw, targetYaw, clamp(dt * 10, 0, 1));
      var speedMul = clamp(1.0 + (Math.sqrt(volume.areaScale || 1.0) - 1.0) * 0.45, 1.0, 1.82);
      var speed = 5.8 * speedMul;
      var moved = placeDiggerOnSurface(digger.x + ux * speed * dt, digger.z + uz * speed * dt, digger.y);
      if (!moved) {
        moved = placeDiggerOnSurface(digger.x + ux * speed * dt, digger.z, digger.y) ||
                placeDiggerOnSurface(digger.x, digger.z + uz * speed * dt, digger.y);
      }
      digger.moving = moved;
      if (moved) {
        digger.treadPhase += dt * speed * 2.2;
        stampTreadPair();
      }
      return !moved;
    }

    // ==================== DYNAMIC STORYBOOK ATMOSPHERE, LIGHTHOUSE BEAM & WEATHER ====================
    var atmosScratch = {
      bg: srgb(0xc6efe4),
      hemiSky: srgb(0xfff7df),
      hemiGnd: srgb(0x3f5949),
      sunCol: srgb(0xfff4d2),
      curSunOffset: new THREE.Vector3(-15, 28, -9),
      mistCol: new THREE.Color(1, 1, 1),
      curMistCol: new THREE.Color(1, 1, 1),
      curMistOpScale: 1.0,
      targetMistOpScale: 1.0,
      lanternDay: srgb(0xfff1ba),
      lanternGlow: srgb(0xfff8cf),
    };

    function updateAtmosphere(dt, snap) {
      var p = atmosState.target;
      var k = snap ? 1.0 : clamp(1 - Math.exp(-3.4 * dt), 0, 1);

      atmosState.curBg.lerp(atmosScratch.bg, k);
      scene.background.copy(atmosState.curBg);
      atmosState.curHemiSky.lerp(atmosScratch.hemiSky, k);
      hemiLight.color.copy(atmosState.curHemiSky);
      atmosState.curHemiGnd.lerp(atmosScratch.hemiGnd, k);
      hemiLight.groundColor.copy(atmosState.curHemiGnd);
      hemiLight.intensity = lerp(hemiLight.intensity, p.hemiInt, k);

      atmosState.curSunCol.lerp(atmosScratch.sunCol, k);
      sunLight.color.copy(atmosState.curSunCol);
      sunLight.intensity = lerp(sunLight.intensity, p.sunInt, k);
      atmosScratch.curSunOffset.set(
        lerp(atmosScratch.curSunOffset.x, p.sunPos[0], k),
        lerp(atmosScratch.curSunOffset.y, p.sunPos[1], k),
        lerp(atmosScratch.curSunOffset.z, p.sunPos[2], k)
      );

      sharedStyleUniforms.uSnowAmount.value = lerp(sharedStyleUniforms.uSnowAmount.value, p.snow, k);
      var uT = sharedStyleUniforms.uAtmosTint.value;
      uT.setRGB(lerp(uT.r, p.tint[0], k), lerp(uT.g, p.tint[1], k), lerp(uT.b, p.tint[2], k));
      var uS = sharedStyleUniforms.uAtmosShadow.value;
      uS.setRGB(lerp(uS.r, p.shadowAdd[0], k), lerp(uS.g, p.shadowAdd[1], k), lerp(uS.b, p.shadowAdd[2], k));

      var sT = oceanUniforms.uSeaTint.value;
      sT.set(lerp(sT.x, p.seaTint[0], k), lerp(sT.y, p.seaTint[1], k), lerp(sT.z, p.seaTint[2], k));
      var sW = oceanUniforms.uSunWashCol.value;
      sW.set(lerp(sW.x, p.sunWash[0], k), lerp(sW.y, p.sunWash[1], k), lerp(sW.z, p.sunWash[2], k));
      var sM = oceanUniforms.uMistCol.value;
      sM.set(lerp(sM.x, p.mistCol[0], k), lerp(sM.y, p.mistCol[1], k), lerp(sM.z, p.mistCol[2], k));

      atmosState.curBeamAlpha = lerp(atmosState.curBeamAlpha, p.beamAlpha, k);
      atmosState.curHeadlightBase = lerp(atmosState.curHeadlightBase, p.headlightBase, k);

      atmosScratch.curMistCol.lerp(atmosScratch.mistCol, k);
      atmosScratch.curMistOpScale = lerp(atmosScratch.curMistOpScale, atmosScratch.targetMistOpScale, k);
      for (var mi = 0; mi < mistSprites.length; mi++) {
        var ms = mistSprites[mi];
        ms.material.color.copy(atmosScratch.curMistCol);
        ms.material.opacity = (ms.userData.baseOp || 0.5) * atmosScratch.curMistOpScale;
      }

      if (lighthouseBeamMat && lighthouseBeamCoreMat) {
        var ba = atmosState.curBeamAlpha;
        lighthouseBeamPivot.visible = ba > 0.008;
        if (lighthouseBeamPivot.visible) {
          lighthouseBeamMat.uniforms.uAlpha.value = ba;
          lighthouseBeamCoreMat.uniforms.uAlpha.value = Math.min(0.68, ba * 0.85);
          lighthouseBeamPivot.rotation.y = -2.18 + Math.sin(clockTime * 0.46) * 0.56;
        }
        if (lighthouseLanternMat) {
          lighthouseLanternMat.color.copy(ba > 0.08 ? atmosScratch.lanternGlow : atmosScratch.lanternDay);
        }
      }
    }

    function setAtmosphere(id, instant) {
      var preset = ATMOSPHERES[id] || ATMOSPHERES.meadow;
      atmosState.currentId = preset.id;
      atmosState.target = preset;
      atmosScratch.bg.copy(srgb(preset.bg));
      atmosScratch.hemiSky.copy(srgb(preset.hemiSky));
      atmosScratch.hemiGnd.copy(srgb(preset.hemiGnd));
      atmosScratch.sunCol.copy(srgb(preset.sunCol));
      if (preset.id === "night") {
        atmosScratch.mistCol.setRGB(0.18, 0.28, 0.48);
        atmosScratch.targetMistOpScale = 0.36;
      } else if (preset.id === "sunset") {
        atmosScratch.mistCol.setRGB(1.0, 0.82, 0.66);
        atmosScratch.targetMistOpScale = 0.86;
      } else if (preset.id === "snow") {
        atmosScratch.mistCol.setRGB(0.95, 0.99, 1.0);
        atmosScratch.targetMistOpScale = 0.92;
      } else {
        atmosScratch.mistCol.setRGB(1.0, 1.0, 1.0);
        atmosScratch.targetMistOpScale = 1.0;
      }
      if (instant) updateAtmosphere(10.0, true);
      return preset;
    }

    function updateWeatherParticles(dt, t) {
      var id = atmosState.currentId;
      var fxC = camState.focusX;
      var fzC = camState.focusZ;
      var bW = getPlayBounds();
      var spread = camState.overview ? clamp(Math.max(bW.scaleX, bW.scaleZ), 1.0, 2.75) : clamp(1.0 + (Math.max(bW.scaleX, bW.scaleZ) - 1.0) * 0.28, 1.0, 1.45);
      var sizeBoost = camState.overview ? clamp(1.0 + (spread - 1.0) * 0.65, 1.0, 2.15) : 1.0;

      for (var i = 0; i < WEATHER_COUNT; i++) {
        var sd = weatherSeeds[i];
        var i3 = i * 3;
        var px = weatherPositions[i3];
        var py = weatherPositions[i3 + 1];
        var pz = weatherPositions[i3 + 2];

        if (id === "snow") {
          py -= (1.55 + sd.spd * 0.95) * dt;
          px += Math.sin(t * 1.15 + sd.phase) * sd.drift * dt * 1.4;
          pz += Math.cos(t * 0.92 + sd.phase) * sd.drift * dt * 1.1;
          if (py < 0.25 || Math.abs(px - fxC) > 18 * spread || Math.abs(pz - fzC) > 14 * spread) {
            py = 11.8 + (i % 4) * 0.5;
            px = fxC + sd.bx * spread;
            pz = fzC + sd.bz * spread;
          }
          weatherColors[i3] = 0.96;
          weatherColors[i3 + 1] = 0.99;
          weatherColors[i3 + 2] = 1.0;
          weatherSizes[i] = 0.72 * sd.scale * sizeBoost;
          weatherAlphas[i] = 0.78 * clamp((py - 0.25) / 1.5, 0, 1);
        } else if (id === "sunset") {
          py += (0.72 + sd.spd * 0.65) * dt;
          px += Math.sin(t * 1.35 + sd.phase) * sd.drift * dt * 1.25;
          pz += Math.cos(t * 1.05 + sd.phase) * sd.drift * dt * 1.0;
          if (py > 10.8 || Math.abs(px - fxC) > 18 * spread || Math.abs(pz - fzC) > 14 * spread) {
            py = 0.6 + (i % 5) * 0.45;
            px = fxC + sd.bx * 0.85 * spread;
            pz = fzC + sd.bz * 0.85 * spread;
          }
          var emberMix = (i % 3 === 0) ? 1.0 : 0.45;
          weatherColors[i3] = 1.0;
          weatherColors[i3 + 1] = lerp(0.56, 0.88, emberMix);
          weatherColors[i3 + 2] = lerp(0.18, 0.36, emberMix);
          weatherSizes[i] = (i < 48 ? 0.68 : 0.0) * sd.scale * sizeBoost;
          weatherAlphas[i] = i < 48 ? (0.45 + 0.42 * Math.sin(t * 3.8 + sd.phase)) * clamp((10.8 - py) / 2.2, 0, 1) : 0.0;
        } else if (id === "night") {
          px = fxC + sd.bx * 0.78 * spread + Math.sin(t * (0.48 + sd.spd * 0.25) + sd.phase) * (1.35 + sd.drift);
          py = 1.45 + (sd.by % 5.0) + Math.sin(t * 1.15 + sd.phase * 1.4) * 0.65;
          pz = fzC + sd.bz * 0.78 * spread + Math.cos(t * (0.42 + sd.spd * 0.22) + sd.phase) * (1.15 + sd.drift);
          var pulse = 0.5 + 0.5 * Math.sin(t * (2.2 + sd.spd * 1.4) + sd.phase);
          var glow = Math.pow(pulse, 1.8);
          var isTeal = (i % 4 === 0);
          weatherColors[i3] = isTeal ? 0.48 : 0.98;
          weatherColors[i3 + 1] = isTeal ? 0.98 : 0.94;
          weatherColors[i3 + 2] = isTeal ? 0.84 : 0.36;
          weatherSizes[i] = (0.72 + glow * 0.55) * sd.scale * sizeBoost;
          weatherAlphas[i] = 0.14 + glow * 0.84;
        } else {
          // Subtle sunlit meadow breeze pollen motes
          if (i < 26) {
            px = fxC + sd.bx * 0.85 * spread + Math.sin(t * 0.35 + sd.phase) * 1.4;
            py = 1.5 + (sd.by % 6.2) + Math.cos(t * 0.55 + sd.phase) * 0.45;
            pz = fzC + sd.bz * 0.85 * spread + Math.cos(t * 0.32 + sd.phase) * 1.2;
            weatherColors[i3] = 1.0;
            weatherColors[i3 + 1] = 0.98;
            weatherColors[i3 + 2] = 0.80;
            weatherSizes[i] = 0.44 * sd.scale * sizeBoost;
            weatherAlphas[i] = 0.24 + 0.18 * Math.sin(t * 1.8 + sd.phase);
          } else {
            weatherAlphas[i] = 0.0;
          }
        }

        weatherPositions[i3] = px;
        weatherPositions[i3 + 1] = py;
        weatherPositions[i3 + 2] = pz;
      }
      weatherGeo.attributes.position.needsUpdate = true;
      weatherGeo.attributes.aColor.needsUpdate = true;
      weatherGeo.attributes.aSize.needsUpdate = true;
      weatherGeo.attributes.aAlpha.needsUpdate = true;
    }

    // ==================== MAIN ANIMATION LOOP ====================
    var currentIsland = BV.ISLANDS[0];
    var clockTime = 0;
    var lastFrameMs = performance.now();
    var rafId = 0;

    function animate(nowMs) {
      rafId = root.requestAnimationFrame(animate);
      var rawDt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      if (camState.hitStop > 0) {
        camState.hitStop -= rawDt;
        updateCamera(rawDt);
        renderer.render(scene, camera);
        return;
      }

      var dt = rawDt;
      clockTime += dt;
      oceanUniforms.uTime.value = clockTime;
      sharedStyleUniforms.uTime.value = clockTime;
      canalWaterUniforms.uTime.value = clockTime;

      updateAtmosphere(dt, false);
      updateWeatherParticles(dt, clockTime);

      if (cb.onTick) cb.onTick(dt, clockTime);

      if (textures.waterfall) {
        textures.waterfall.offset.y = (clockTime * 1.25) % 1;
      }

      // Gently drift perimeter sea-clouds
      for (var mi = 0; mi < mistSprites.length; mi++) {
        var ms = mistSprites[mi];
        var ud = ms.userData;
        ms.position.x = ud.baseX + Math.sin(clockTime * 0.20 + ud.phase) * ud.amp;
        ms.position.z = ud.baseZ + Math.cos(clockTime * 0.16 + ud.phase) * (ud.amp * 0.7);
      }

      // Animate Exhaust Smoke Puffs
      for (var spi = 0; spi < digger.smokePuffs.length; spi++) {
        var spf = digger.smokePuffs[spi];
        if (spf.life <= 0) continue;
        spf.life -= dt;
        var st = 1 - Math.max(0, spf.life) / spf.maxLife;
        spf.mesh.position.y += spf.vy * dt;
        spf.mesh.position.x += spf.vx * dt;
        spf.mesh.position.z += spf.vz * dt;
        spf.mesh.scale.setScalar(0.55 + st * 1.25);
        spf.mat.opacity = (1 - st) * 0.72;
        if (spf.life <= 0) spf.mesh.visible = false;
      }

      // Animate Waterfalls, Live Canal Hydraulics, 3D Wooden Waterwheel, Lilypads & Swimming Duck!
      for (var wi = 0; wi < waterFX.ribbons.length; wi++) {
        var wr = waterFX.ribbons[wi];
        wr.splash.scale.setScalar(0.92 + Math.sin(clockTime * 7.5 + wr.phase) * 0.14);
      }
      if (waterFX.liveWaterMesh) {
        waterFX.curBasinY = damp(waterFX.curBasinY, waterFX.targetBasinY, 3.6, dt);
        canalWaterUniforms.uLevel.value = clamp(waterFX.curBasinY / 1.14, 0, 1);

        // Spinning 3D Wooden Waterwheel + Raising Power Pennant + Sparkling Spray
        if (waterFX.wheelRotor) {
          var wantSpd = waterFX.wheelSpinning ? (waterFX.status === "filled" ? 3.2 : 2.35) : 0;
          waterFX.wheelSpeed = damp(waterFX.wheelSpeed, wantSpd, 3.5, dt);
          waterFX.wheelRotor.rotation.z -= waterFX.wheelSpeed * dt;
          if (waterFX.wheelFlag) {
            var wantFlagZ = waterFX.wheelSpinning ? (Math.sin(clockTime * 4.5) * 0.08) : -1.25;
            waterFX.wheelFlag.rotation.z = damp(waterFX.wheelFlag.rotation.z, wantFlagZ, 5.0, dt);
          }
          if (waterFX.wheelSpeed > 0.8 && waterFX.wheelPos) {
            waterFX.splashTimer -= dt;
            if (waterFX.splashTimer <= 0) {
              waterFX.splashTimer = 0.24;
              spawnDebrisBurst(waterFX.wheelPos.x, waterFX.wheelPos.y + 0.12, waterFX.wheelPos.z + 0.55, BV.MAT.AIR, 3, 0.42, 0xdffef2);
            }
          }
        }

        // Buoyant Storybook Lilypads rising & bobbing with the oasis water level
        for (var lpi = 0; lpi < waterFX.lilypads.length; lpi++) {
          var lp = waterFX.lilypads[lpi];
          var padY = Math.max(-0.04, waterFX.curBasinY + 0.03) + Math.sin(clockTime * 2.4 + lp.phase) * 0.035;
          lp.group.position.set(
            lp.bx + Math.sin(clockTime * 0.65 + lp.phase) * 0.10,
            padY,
            lp.bz + Math.cos(clockTime * 0.55 + lp.phase) * 0.10
          );
          lp.group.rotation.y = Math.sin(clockTime * 0.5 + lp.phase) * 0.35;
        }

        // Joyful Buoyant Rubber Duck (swims gentle figure-8 once oasis fills!)
        if (waterFX.duckGroup) {
          var duckY = Math.max(-0.02, waterFX.curBasinY + 0.02) + Math.sin(clockTime * 3.1) * 0.055;
          waterFX.duckGroup.position.y = duckY;
          if (waterFX.status === "filled") {
            var swT = clockTime * 0.55;
            var dHome = waterFX.duckHome || { x: 0.25, z: 0.0 };
            var dSpanX = waterFX.duckSwimSpan || 1.35;
            var dSpanZ = dSpanX * 0.46;
            var nxD = dHome.x + Math.sin(swT) * dSpanX;
            var nzD = dHome.z + Math.sin(swT * 2.0) * dSpanZ;
            var vxD = Math.cos(swT) * dSpanX;
            var vzD = Math.cos(swT * 2.0) * dSpanZ * 2.0;
            waterFX.duckGroup.position.x = damp(waterFX.duckGroup.position.x, nxD, 2.5, dt);
            waterFX.duckGroup.position.z = damp(waterFX.duckGroup.position.z, nzD, 2.5, dt);
            waterFX.duckGroup.rotation.y = angleLerp(waterFX.duckGroup.rotation.y, Math.atan2(-vzD, vxD), clamp(dt * 4, 0, 1));
          } else {
            waterFX.duckGroup.rotation.y = Math.sin(clockTime * 0.7) * 0.45;
          }
          waterFX.duckGroup.rotation.z = Math.sin(clockTime * 2.4) * 0.07;
        }
      }

      // Spin Goal Star & Flutter Pennant
      for (var si = 0; si < stationGroup.children.length; si++) {
        var stn = stationGroup.children[si];
        for (var sj = 0; sj < stn.children.length; sj++) {
          var ch = stn.children[sj];
          if (ch.userData && ch.userData.spin) ch.rotation.y = clockTime * 2.2;
          if (ch.userData && ch.userData.flutter) ch.rotation.y = Math.sin(clockTime * 4.5) * 0.18;
        }
      }

      // Gentle breeze sway for Storybook Olive Trees
      for (var ti = 0; ti < islandTrees.length; ti++) {
        var pt = islandTrees[ti];
        if (pt.alive) {
          pt.crown.rotation.z = Math.sin(clockTime * 1.5 + pt.phase) * 0.038;
          pt.crown.rotation.x = Math.cos(clockTime * 1.2 + pt.phase) * 0.030;
        } else if (pt.falling) {
          pt.fallVel += dt * 11;
          pt.group.rotation.z += dt * 3.6;
          pt.group.position.y -= dt * pt.fallVel * 0.35;
          pt.group.scale.multiplyScalar(Math.max(0.01, 1 - dt * 1.7));
          if (pt.group.scale.x < 0.08) {
            pt.falling = false;
            pt.group.visible = false;
          }
        }
      }

      // Animate Crystals & Fossils + Ultra-Calm Single-Target Sonar (never overlaps multiple rings while digging; full scan on manual ping!)
      if (sonarBoostTimer > 0) sonarBoostTimer = Math.max(0, sonarBoostTimer - dt);
      var boostActive = sonarBoostTimer > 0;
      var boostFade = boostActive ? clamp(sonarBoostTimer / 0.85, 0, 1) : 0;

      // Pass 1: find the single closest buried treasure within 3.8m so passive hints NEVER pile 2-3 circles over the dig face!
      var nearestCrystalDist = 99;
      var bestPassiveType = null; // "crystal" | "fossil"
      var bestPassiveIdx = -1;
      var bestPassiveDist = 3.85;
      for (var c0 = 0; c0 < crystals.length; c0++) {
        var cr0 = crystals[c0];
        if (cr0.collected) continue;
        var d0 = Math.hypot(cr0.x - digger.x, cr0.y - (digger.y + 1.0), cr0.z - digger.z);
        if (d0 < nearestCrystalDist) nearestCrystalDist = d0;
        if (d0 < bestPassiveDist) {
          bestPassiveDist = d0;
          bestPassiveType = "crystal";
          bestPassiveIdx = c0;
        }
      }
      for (var f0 = 0; f0 < fossilNodes.length; f0++) {
        var fn0 = fossilNodes[f0];
        if (fn0.collected || fn0.alreadyCataloged) continue;
        var df0 = Math.hypot(fn0.x - digger.x, fn0.y - (digger.y + 1.0), fn0.z - digger.z);
        if (df0 < nearestCrystalDist) nearestCrystalDist = df0;
        if (df0 < bestPassiveDist) {
          bestPassiveDist = df0;
          bestPassiveType = "fossil";
          bestPassiveIdx = f0;
        }
      }

      for (var cri = 0; cri < crystals.length; cri++) {
        var cr = crystals[cri];
        cr.group.rotation.y = clockTime * (cr.collected ? 8.5 : 2.1) + cri;
        if (cr.collected) {
          if (cr.popTimer > 0) {
            cr.popTimer -= dt;
            cr.group.position.y += dt * 3.2;
            cr.group.scale.setScalar(1 + (1.15 - cr.popTimer) * 0.6);
            if (cr.popTimer <= 0) cr.group.visible = false;
          }
          cr.sonarMesh.visible = false;
        } else {
          var showPassiveC = sonarEnabled && bestPassiveType === "crystal" && bestPassiveIdx === cri;
          if (boostActive || showPassiveC) {
            var cPeriod = boostActive ? 2.4 : 4.8;
            var cPhase = ((clockTime + (boostActive ? cri * 0.55 : 0)) % cPeriod) / cPeriod;
            var cDuty = boostActive ? 0.58 : 0.28;
            if (cPhase < cDuty) {
              var ct = cPhase / cDuty;
              var cEnv = Math.sin(ct * Math.PI); // Silky 0 -> 1 -> 0 breath (zero harsh flashing!)
              var cOp = boostActive ? (0.48 * Math.max(0.45, boostFade)) : clamp((3.85 - bestPassiveDist) / 2.8, 0.10, 0.26);
              cr.sonarMesh.visible = true;
              cr.sonarMesh.lookAt(camera.position);
              cr.sonarMesh.scale.setScalar(0.55 + ct * (boostActive ? 1.15 : 0.55));
              cr.sonarMat.opacity = cEnv * cOp;
            } else {
              cr.sonarMesh.visible = false;
            }
          } else {
            cr.sonarMesh.visible = false;
          }
        }
      }

      for (var fni = 0; fni < fossilNodes.length; fni++) {
        var fn = fossilNodes[fni];
        fn.group.rotation.y = clockTime * (fn.collected ? 7.2 : 1.5) + fni * 1.3;
        if (fn.collected) {
          if (fn.popTimer > 0) {
            fn.popTimer -= dt;
            fn.group.position.y += dt * 2.6;
            fn.group.scale.setScalar(1.0 + Math.sin(clamp(1 - fn.popTimer / 1.55, 0, 1) * Math.PI) * 0.85);
            if (fn.popTimer <= 0) fn.group.visible = false;
          }
          fn.sonarMesh.visible = false;
        } else {
          var showPassiveF = sonarEnabled && bestPassiveType === "fossil" && bestPassiveIdx === fni;
          if ((boostActive && !fn.alreadyCataloged) || showPassiveF) {
            var fPeriod = boostActive ? 2.4 : 4.8;
            var fPhase = ((clockTime + (boostActive ? 0.35 + fni * 0.55 : 0)) % fPeriod) / fPeriod;
            var fDuty = boostActive ? 0.58 : 0.28;
            if (fPhase < fDuty) {
              var ft = fPhase / fDuty;
              var fEnv = Math.sin(ft * Math.PI);
              var fOp = boostActive ? (0.48 * Math.max(0.45, boostFade)) : clamp((3.85 - bestPassiveDist) / 2.8, 0.10, 0.26);
              fn.sonarMesh.visible = true;
              fn.sonarMesh.lookAt(camera.position);
              fn.sonarMesh.scale.setScalar(0.55 + ft * (boostActive ? 1.15 : 0.55));
              fn.sonarMat.opacity = fEnv * fOp;
            } else {
              fn.sonarMesh.visible = false;
            }
          } else {
            fn.sonarMesh.visible = false;
          }
        }
      }
      if (nearestCrystalDist < 3.6 && cb.onCrystalProximity) {
        cb.onCrystalProximity(clamp(1 - (nearestCrystalDist - 1.1) / 2.5, 0, 1));
      }

      var curBounds = getPlayBounds();

      // Animate Rolling Quarry Boulders & Mechanical Wooden Pressure Switch!
      for (var bni = 0; bni < boulderNodes.length; bni++) {
        var bn = boulderNodes[bni];
        if (bn.sunk) continue;
        if (bn.thudCooldown > 0) bn.thudCooldown -= dt;
        var bFloor = volume.getFloorHeightAt(bn.x, bn.z, bn.y + 0.6);
        var restY = (bFloor !== null ? bFloor : -3.0) + bn.radius * 0.88;

        if (!bn.rolling) {
          if (bFloor === null || bn.y - restY > 0.16) {
            bn.rolling = true;
          }
        }
        if (bn.rolling) {
          if (bn.y > restY + 0.04) {
            bn.vy -= 14.5 * dt;
            bn.y += bn.vy * dt;
            if (bn.y <= restY && bFloor !== null && bFloor > 0.1) {
              bn.y = restY;
              if (bn.vy < -2.4 && bn.thudCooldown <= 0) {
                bn.thudCooldown = 0.28;
                spawnDebrisBurst(bn.x, bFloor + 0.1, bn.z, BV.MAT.SUBROCK, 8, 0.72);
                camState.shakeMag = Math.max(camState.shakeMag, 0.20);
                if (cb.onBoulderThud) cb.onBoulderThud(Math.min(1.0, Math.abs(bn.vy) / 6.0));
              }
              bn.vy = -bn.vy * 0.22;
              if (Math.abs(bn.vy) < 0.8) bn.vy = 0;
            }
          } else if (bFloor !== null && bFloor > 0.1) {
            bn.y = damp(bn.y, restY, 16, dt);
            bn.vy = 0;
            // Roll downhill along voxel surface normal gradient
            var snB = volume.getSurfaceNormalWorld(bn.x, bFloor + 0.12, bn.z);
            bn.vx += snB.x * 13.5 * dt;
            bn.vz += snB.z * 13.5 * dt;
            // Gentle nudge toward nearby pressure switch if rolling close to it
            if (pressureSwitchNode && !pressureSwitchNode.triggered) {
              var sdx = pressureSwitchNode.x - bn.x;
              var sdz = pressureSwitchNode.z - bn.z;
              var sDist = Math.hypot(sdx, sdz);
              if (sDist > 0.2 && sDist < 4.5 * Math.sqrt(Math.max(1.0, curBounds.areaScale))) {
                bn.vx += (sdx / sDist) * 2.4 * dt;
                bn.vz += (sdz / sDist) * 2.4 * dt;
              }
            }
            var dampB = Math.max(0, 1 - dt * 1.15);
            bn.vx *= dampB;
            bn.vz *= dampB;
          } else {
            // Splashed into sea!
            bn.vy -= 11.0 * dt;
            bn.y += bn.vy * dt;
            if (bn.y < 0.35 && bn.thudCooldown <= 0) {
              bn.thudCooldown = 1.0;
              spawnDebrisBurst(bn.x, 0.42, bn.z, BV.MAT.AIR, 12, 0.75, 0xe8fff5);
              spawnShockwave(bn.x, 0.42, bn.z, 0xb8ffe4, 2.8);
              if (cb.onBoulderThud) cb.onBoulderThud(0.65);
            }
            if (bn.y < -2.2) {
              bn.sunk = true;
              bn.group.visible = false;
            }
          }

          var nxB = clamp(bn.x + bn.vx * dt, -curBounds.halfW, curBounds.halfW);
          var nzB = clamp(bn.z + bn.vz * dt, -curBounds.halfD, curBounds.halfD);
          var nextFl = volume.getFloorHeightAt(nxB, nzB, bn.y + 0.5);
          if (nextFl !== null && nextFl - (bn.y - bn.radius * 0.88) > 0.65) {
            // Bounced off a steep rock wall
            bn.vx *= -0.35;
            bn.vz *= -0.35;
          } else {
            bn.x = nxB;
            bn.z = nzB;
          }

          var spdB = Math.hypot(bn.vx, bn.vz);
          bn.group.position.set(bn.x, bn.y, bn.z);
          if (spdB > 0.08) {
            bn.group.rotation.z -= (bn.vx * dt) / Math.max(0.3, bn.radius);
            bn.group.rotation.x += (bn.vz * dt) / Math.max(0.3, bn.radius);
            bn.dustTimer -= dt;
            if (bn.dustTimer <= 0 && bFloor !== null && bFloor > 0.1) {
              bn.dustTimer = 0.16;
              spawnDebrisBurst(bn.x, bFloor + 0.08, bn.z, BV.MAT.SAND, 2, 0.35);
            }
          }
        }

        // Check Mechanical Wooden Pressure Switch Trigger!
        if (pressureSwitchNode && !pressureSwitchNode.triggered) {
          var dSw = Math.hypot(bn.x - pressureSwitchNode.x, bn.z - pressureSwitchNode.z);
          if (dSw <= pressureSwitchNode.radius + bn.radius * 0.45 && Math.abs(bn.y - bn.radius - pressureSwitchNode.y) < 1.1) {
            pressureSwitchNode.triggered = true;
            pressureSwitchNode.plateMat.color.copy(srgb(0x45bd5c));
            bn.vx *= 0.15;
            bn.vz *= 0.15;
            spawnDebrisBurst(pressureSwitchNode.x, pressureSwitchNode.y + 0.4, pressureSwitchNode.z, BV.MAT.GOLD, 24, 1.15, 0xffe44d);
            spawnShockwave(pressureSwitchNode.x, pressureSwitchNode.y + 0.3, pressureSwitchNode.z, 0xffe44d, 4.2);
            camState.shakeMag = Math.max(camState.shakeMag, 0.35);
            if (cb.onSwitchTriggered) cb.onSwitchTriggered(pressureSwitchNode.spec);
          }
        }
      }
      if (pressureSwitchNode) {
        var wantDep = pressureSwitchNode.triggered ? 0.13 : 0.0;
        pressureSwitchNode.pressDepth = damp(pressureSwitchNode.pressDepth, wantDep, 14, dt);
        pressureSwitchNode.plate.position.y = 0.24 - pressureSwitchNode.pressDepth;
      }

      // Active Choreographed 3-Stage Slow Visible Excavation Scoop ("伸臂对准 → 落斗咬岩 → 抬斗运土入斗")!
      if (digger.scoopAnim.active && !digger.drillDash.active) {
        var sa = digger.scoopAnim;
        sa.t += dt;
        if (sa.t < sa.biteAt) {
          // Stage 1: Swing turret cleanly toward cliff, reach open bucket out so child watches aim!
          var p1 = clamp(sa.t / sa.biteAt, 0, 1);
          digger.targetTurretYaw = sa.reachYaw;
          digger.targetBoom = lerp(-0.55, sa.reachBoom - 0.14, p1);
          digger.targetDipper = lerp(1.25, sa.reachDipper - 0.18, p1);
          digger.targetBucket = lerp(0.45, -0.36, p1); // Bucket opens wide before biting!
          digger.squint = 0.45 + p1 * 0.35;
          if (digger.bucketClod) digger.bucketClod.visible = false;
        } else {
          if (!sa.bitten) {
            sa.bitten = true;
            var biteRes = performCarve(sa.wx, sa.wy, sa.wz, sa.radius, sa.power, true);
            if (digger.bucketClod && digger.bucketClodMat) {
              if (biteRes.carvedCount > 0) {
                digger.bucketClodMat.color.copy(srgb(matColorHex(biteRes.goldCount > 0 ? BV.MAT.GOLD : biteRes.dominantMat)));
                digger.bucketClod.visible = true;
                digger.bucketClod.scale.setScalar(1.0);
              } else {
                digger.bucketClod.visible = false;
              }
            }
            if (sa.onBite) {
              var cbBite = sa.onBite;
              sa.onBite = null;
              cbBite(biteRes);
            }
          }
          var afterT = sa.t - sa.biteAt;
          var biteHold = 0.15;
          if (afterT < biteHold) {
            // Stage 2: Bucket teeth plunge & curl tightly around scooped soil clod!
            var p2 = clamp(afterT / biteHold, 0, 1);
            digger.targetTurretYaw = sa.reachYaw;
            digger.targetBoom = sa.reachBoom + 0.08 * p2;
            digger.targetDipper = sa.reachDipper + 0.14 * p2;
            digger.targetBucket = lerp(-0.20, 1.18, p2);
            digger.squint = 0.92;
          } else {
            // Stage 3: Lift filled bucket proudly high & carry dirt clod back toward rear hopper!
            var p3 = clamp((afterT - biteHold) / Math.max(0.08, sa.dur - sa.biteAt - biteHold), 0, 1);
            var ease3 = p3 * p3 * (3 - 2 * p3);
            digger.targetTurretYaw = angleLerp(sa.reachYaw, 0, ease3 * 0.72);
            digger.targetBoom = lerp(sa.reachBoom, -0.96, ease3);
            digger.targetDipper = lerp(sa.reachDipper + 0.14, 1.62, ease3);
            digger.targetBucket = lerp(1.18, 0.52, ease3);
            digger.squint = lerp(0.85, 0.1, ease3);
            if (digger.bucketClod && digger.bucketClod.visible) {
              var clodS = p3 > 0.72 ? Math.max(0.01, 1 - (p3 - 0.72) / 0.28) : 1.0;
              digger.bucketClod.scale.setScalar(clodS);
              if (p3 >= 0.98) digger.bucketClod.visible = false;
            }
          }
          if (sa.t >= sa.dur) {
            sa.active = false;
            if (digger.bucketClod) digger.bucketClod.visible = false;
          }
        }
      }

      // Active Golden Bananza Drill-Dash Lunge!
      if (digger.drillDash.active) {
        var dd = digger.drillDash;
        dd.t += dt;
        var prog = clamp(dd.t / dd.dur, 0, 1);
        var ease = 1 - Math.pow(1 - prog, 1.65);
        var dnx = lerp(dd.sx, dd.ex, ease);
        var dny = lerp(dd.sy, dd.ey, ease);
        var dnz = lerp(dd.sz, dd.ez, ease);
        var curDashDist = Math.hypot(dnx - dd.sx, dnz - dd.sz);

        digger.yaw = Math.atan2(dd.ex - dd.sx, dd.ez - dd.sz);
        digger.targetTurretYaw = 0;
        digger.turretYaw = damp(digger.turretYaw, 0, 22, dt);
        digger.targetBoom = -1.05;
        digger.targetDipper = 2.05;
        digger.squint = 1.0;
        digger.treadPhase += dt * 22;

        if (curDashDist - dd.lastCarveDist >= 0.44 || prog >= 1.0) {
          dd.lastCarveDist = curDashDist;
          var cRes = volume.carveSphere(dnx, dny + 1.46, dnz, 1.68, 2);
          if (cRes.carvedCount > 0) {
            dd.totalCarved += cRes.carvedCount;
            dd.totalGold += cRes.goldCount;
            syncDirtyChunks();
            spawnDebrisBurst(dnx, dny + 1.0, dnz, cRes.dominantMat, 14, 1.15);
            spawnShockwave(dnx, dny + 0.85, dnz, 0xffdf54, 3.6);
            camState.shakeMag = Math.max(camState.shakeMag, 0.48);
          }
          var sideRes = checkPropsAndCrystals();
          if (sideRes.freedCrystals.length > 0) {
            for (var fci = 0; fci < sideRes.freedCrystals.length; fci++) {
              dd.freedCrystals.push(sideRes.freedCrystals[fci]);
            }
          }
          if (sideRes.freedFossils && sideRes.freedFossils.length > 0) {
            for (var ffi = 0; ffi < sideRes.freedFossils.length; ffi++) {
              dd.freedFossils.push(sideRes.freedFossils[ffi]);
            }
          }
        }

        var dashFloor = volume.getFloorHeightAt(dnx, dnz, digger.y + 0.8);
        if (dashFloor !== null && dashFloor > 0.05 && dnx >= curBounds.minX && dnx <= curBounds.maxX && dnz >= curBounds.minZ && dnz <= curBounds.maxZ) {
          digger.x = dnx;
          digger.y = dashFloor;
          digger.z = dnz;
          stampTreadPair();
        }

        if (prog >= 1.0) {
          dd.active = false;
          camState.hitStop = 0.028;
          var wfDone = currentIsland.waterGoal ? volume.evaluateWaterFlow(currentIsland.waterGoal) : null;
          if (wfDone) updateWaterVisuals(wfDone);
          if (dd.onDone) {
            var cbDone = dd.onDone;
            dd.onDone = null;
            cbDone({
              carvedCount: dd.totalCarved,
              goldCount: dd.totalGold,
              freedCrystals: dd.freedCrystals,
              freedFossils: dd.freedFossils,
              waterFlow: wfDone,
            });
          }
        }
      }

      // Update Excavator Transforms, Terrain Pitch/Roll, IK Arm, Eyes & Squash/Stretch
      var curFloor = volume.getFloorHeightAt(digger.x, digger.z, digger.y);
      if (curFloor !== null && curFloor > -0.3) {
        digger.y = damp(digger.y, curFloor, 15, dt);
      }
      digger.root.position.set(digger.x, digger.y, digger.z);
      digger.root.rotation.y = digger.yaw;

      var surfN = volume.getSurfaceNormalWorld(digger.x, digger.y + 0.1, digger.z);
      var sinY = Math.sin(digger.yaw);
      var cosY = Math.cos(digger.yaw);
      var localNx = surfN.x * cosY - surfN.z * sinY;
      var localNz = surfN.x * sinY + surfN.z * cosY;
      digger.pitch = damp(digger.pitch, clamp(localNz * 0.65, -0.45, 0.45), 10, dt);
      digger.roll = damp(digger.roll, clamp(-localNx * 0.65, -0.45, 0.45), 10, dt);
      digger.bodyPivot.rotation.x = digger.pitch;
      digger.bodyPivot.rotation.z = digger.roll;

      if (digger.recoil > 0.005) {
        digger.recoil = Math.max(0, digger.recoil - dt * 3.8);
      }
      var sq = Math.sin(digger.recoil * Math.PI) * 0.14;
      digger.bodyPivot.scale.set(1 + sq, 1 - sq * 0.9, 1 + sq);

      for (var li = 0; li < digger.treadBars.length; li++) {
        var tb = digger.treadBars[li];
        var tz = ((tb.idx * 0.3 + digger.treadPhase * 0.25) % 1.32) - 0.66;
        tb.mesh.position.z = tz;
      }

      // Visual Rear Hopper Earth Load Mound + Folding Dozer Blade + Transforming Golden Drill
      digger.hopperRatio = damp(digger.hopperRatio, digger.targetHopperRatio, 8, dt);
      if (digger.hopperMound) {
        if (digger.hopperRatio <= 0.015) {
          digger.hopperMound.visible = false;
        } else {
          digger.hopperMound.visible = true;
          var hr = digger.hopperRatio;
          var jiggle = digger.moving ? Math.sin(clockTime * 18) * 0.025 : 0;
          digger.hopperMound.scale.set(0.56 + hr * 0.52, 0.24 + hr * 0.92 + jiggle, 0.56 + hr * 0.48);
          digger.hopperMound.position.y = 0.06 + hr * 0.14;
          if (digger.hopperGold) digger.hopperGold.visible = hr > 0.32;
        }
      }
      if (digger.dozerPivot) {
        var wantBladeX = digger.toolMode === "grade" ? 0.05 : -0.38;
        digger.dozerPivot.rotation.x = damp(digger.dozerPivot.rotation.x, wantBladeX, 12, dt);
      }
      if (digger.drillPivot) {
        var wantDrill = (digger.smashArmed || digger.drillDash.active) ? 1.0 : 0.0;
        digger.drillScale = damp(digger.drillScale, wantDrill, 14, dt);
        digger.drillPivot.visible = digger.drillScale > 0.025;
        if (digger.drillPivot.visible) {
          digger.drillPivot.scale.setScalar(Math.max(0.02, digger.drillScale));
          digger.drillCone.rotation.z += dt * (digger.drillDash.active ? 30 : 11);
        }
      }

      if (digger.strikeTimer > 0) {
        digger.strikeTimer -= dt;
      } else if (!digger.drillDash.active && !digger.scoopAnim.active) {
        var armTuck = (digger.smashArmed || digger.toolMode === "grade") ? -0.82 : -0.52;
        digger.targetBoom = armTuck + Math.sin(clockTime * 2.4) * 0.04;
        digger.targetDipper = (digger.smashArmed || digger.toolMode === "grade") ? 1.65 : 1.25;
        digger.targetBucket = 0.55;
        digger.targetTurretYaw = damp(digger.targetTurretYaw, 0, 2.2, dt);
        digger.squint = damp(digger.squint, digger.smashArmed ? 0.45 : 0, 5, dt);
      }
      var armRate = digger.scoopAnim.active ? 10.5 : 14.0;
      digger.turretYaw = angleLerp(digger.turretYaw, digger.targetTurretYaw, clamp(dt * (digger.scoopAnim.active ? 9.5 : 12), 0, 1));
      digger.boomAngle = damp(digger.boomAngle, digger.targetBoom, armRate, dt);
      digger.dipperAngle = damp(digger.dipperAngle, digger.targetDipper, armRate, dt);
      digger.bucketAngle = damp(digger.bucketAngle, digger.targetBucket, armRate + 2.0, dt);

      digger.turret.rotation.y = digger.turretYaw;
      digger.boomPivot.rotation.x = digger.boomAngle;
      digger.dipperPivot.rotation.x = digger.dipperAngle;
      digger.bucketPivot.rotation.x = digger.bucketAngle;

      digger.blinkTimer -= dt;
      var eyeScaleY = 1.0;
      if (digger.blinkTimer <= 0) {
        eyeScaleY = 0.14;
        if (digger.blinkTimer < -0.11) digger.blinkTimer = 2.6 + Math.random() * 2.8;
      }
      var browTilt = digger.squint * 0.34;
      digger.leftEye.scale.y = eyeScaleY * (1 - digger.squint * 0.22);
      digger.rightEye.scale.y = eyeScaleY * (1 - digger.squint * 0.22);
      digger.leftBrow.rotation.z = -browTilt;
      digger.rightBrow.rotation.z = browTilt;
      digger.leftBrow.position.y = 0.18 - digger.squint * 0.05;
      digger.rightBrow.position.y = 0.18 - digger.squint * 0.05;

      if (digger.beacon) {
        digger.beacon.rotation.y = clockTime * (2.5 + digger.smashGlow * 8.0);
        var bs = 1 + digger.smashGlow * (0.28 + Math.sin(clockTime * 10) * 0.14);
        digger.beacon.scale.setScalar(bs);
      }

      // Age Ground Caterpillar Tread Decals
      for (var tri = 0; tri < treadPool.length; tri++) {
        var trd = treadPool[tri];
        if (trd.life <= 0) continue;
        trd.life -= dt;
        if (trd.life <= 0) {
          trd.mesh.visible = false;
        } else {
          trd.mat.opacity = 0.42 * clamp(trd.life / 2.6, 0, 1);
        }
      }

      // Animate 3D A* Mine-Cart Test Run (Full 360-deg curved switchback & tunnel steering!)
      if (cartState.running && cartState.route && cartState.route.points.length > 1) {
        var pts = cartState.route.points;
        var cartSpeedMul = clamp(1.0 + (Math.sqrt(curBounds.areaScale || 1.0) - 1.0) * 0.48, 1.0, 1.92);
        cartState.progress += dt * 8.6 * cartSpeedMul;
        var segIdx = Math.floor(cartState.progress);
        var frac = cartState.progress - segIdx;
        if (segIdx >= pts.length - 1) {
          var lastPt = pts[pts.length - 1];
          cartState.group.position.set(lastPt.x, lastPt.y, lastPt.z);
          cartState.running = false;
          if (!cartState.route.ok && cartState.route.issue) {
            cartState.issueMarker.position.set(
              cartState.route.issue.x,
              cartState.route.issue.y + 0.3,
              cartState.route.issue.z
            );
            cartState.issueMarker.visible = true;
            cartState.issueTimer = 3.2;
          }
          if (cartState.onDone) {
            var fn = cartState.onDone;
            cartState.onDone = null;
            fn(cartState.route);
          }
        } else {
          var pa = pts[segIdx];
          var pb = pts[segIdx + 1];
          var cx = lerp(pa.x, pb.x, frac);
          var cy = lerp(pa.y, pb.y, frac);
          var cz = lerp(pa.z, pb.z, frac);
          cartState.group.position.set(cx, cy, cz);
          var dx = pb.x - pa.x;
          var dy = pb.y - pa.y;
          var dz = pb.z - pa.z;
          var hStep = Math.hypot(dx, dz);
          if (hStep > 0.001) {
            var wantCartYaw = Math.atan2(-dz, dx);
            cartState.group.rotation.y = angleLerp(cartState.group.rotation.y, wantCartYaw, clamp(dt * 18, 0, 1));
          }
          cartState.group.rotation.z = clamp(Math.atan2(dy, Math.max(0.01, hStep)), -0.65, 0.65);
          for (var w = 0; w < cartState.wheels.length; w++) {
            cartState.wheels[w].rotation.z -= dt * 10;
          }
        }
      }
      if (cartState.issueTimer > 0) {
        cartState.issueTimer -= dt;
        var imScale = 0.85 + Math.sin(clockTime * 11) * 0.22;
        cartState.issueMarker.scale.setScalar(imScale);
        if (cartState.issueTimer <= 0) cartState.issueMarker.visible = false;
      }

      // Animate Billowing Gouache Dust Cloud Puffs
      for (var swi = 0; swi < shockwaves.length; swi++) {
        var swObj = shockwaves[swi];
        if (swObj.life <= 0) continue;
        swObj.life -= dt;
        var tSw = 1 - Math.max(0, swObj.life) / swObj.maxLife;
        swObj.mesh.position.x += swObj.vx * dt;
        swObj.mesh.position.y += swObj.vy * dt;
        swObj.mesh.position.z += swObj.vz * dt;
        swObj.vx *= 1 - Math.min(0.9, dt * 3.6);
        swObj.vz *= 1 - Math.min(0.9, dt * 3.6);
        swObj.mesh.scale.setScalar(lerp(swObj.baseScale, swObj.maxScale, tSw));
        swObj.mat.opacity = Math.pow(1 - tSw, 1.35) * 0.72;
        if (swObj.life <= 0) swObj.mesh.visible = false;
      }

      // Animate Bouncing 3D Polygonal Chunks (gentle readable gravity so kids clearly watch clods tumble!)
      for (var di = 0; di < debrisPool.length; di++) {
        var p = debrisPool[di];
        if (p.life <= 0) continue;
        p.life -= dt;
        p.vy -= 12.6 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;

        if (p.vy < 0 && p.mesh.position.y < 6.5) {
          var groundY = volume.getFloorHeightAt(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y + 0.5);
          var floorBounce = groundY !== null ? groundY + 0.16 : -0.25;
          if (p.mesh.position.y < floorBounce) {
            p.mesh.position.y = floorBounce;
            p.vy = -p.vy * 0.42;
            p.vx *= 0.68;
            p.vz *= 0.68;
          }
        }

        var fade = clamp(p.life / 0.28, 0, 1);
        p.mesh.scale.setScalar(p.baseScale * fade);
        if (p.life <= 0) p.mesh.visible = false;
      }

      if (brushCursor.visible) {
        var bp = (brushCursor.userData.baseRadius || 1.25) * (1 + Math.sin(clockTime * 5.5) * 0.04);
        brushRing.scale.setScalar(bp);
        brushRing.rotation.z = clockTime * 0.65;
      }

      updateCamera(dt);

      // Update Painterly Tunnel X-Ray Cutaway Window (tracks running mine-cart inside tunnels, or occluded excavator!)
      var cutFx = cartState.running ? cartState.group.position.x : digger.x;
      var cutFy = cartState.running ? cartState.group.position.y : digger.y;
      var cutFz = cartState.running ? cartState.group.position.z : digger.z;
      var wantCut = volume.isOccludedOrInCave(
        camera.position.x, camera.position.y, camera.position.z,
        cutFx, cutFy, cutFz
      );
      var prevCut = sharedStyleUniforms.uCutawayTarget.value.w;
      var nextCut = damp(prevCut, wantCut, 8.5, dt);
      sharedStyleUniforms.uCutawayCam.value.copy(camera.position);
      sharedStyleUniforms.uCutawayTarget.value.set(cutFx, cutFy, cutFz, nextCut < 0.005 ? 0 : nextCut);
      if (digger.headLight) {
        var hlBase = atmosState.curHeadlightBase || 0.95;
        digger.headLight.intensity = lerp(hlBase, Math.max(1.85, hlBase + 0.72), clamp(nextCut, 0, 1));
      }

      renderer.render(scene, camera);
    }

    // ==================== RESIZE HANDLER (TELEPHOTO DIORAMA PORTRAIT + LANDSCAPE + 8x OVERVIEW) ====================
    var didInitialResize = false;
    function refreshCameraDistances(snap) {
      var parent = canvas.parentElement;
      var w = (parent && parent.clientWidth) || root.innerWidth || canvas.clientWidth || 1024;
      var h = (parent && parent.clientHeight) || root.innerHeight || canvas.clientHeight || 768;
      var aspect = w / Math.max(1, h);
      var fovDeg = aspect < 0.75 ? 40 : aspect < 1.15 ? 35 : 30;
      var halfTan = Math.tan((fovDeg * Math.PI) / 360);

      // Base close-up diorama span (~31m horizontal)
      var minHorizSpan = aspect < 0.75 ? 30.5 : 32.5;
      var distForWidth = minHorizSpan / (2 * halfTan * Math.max(0.40, aspect));
      camState.baseDist = Math.max(41.2, Math.min(92.0, distForWidth));
      camState.portraitBiasZ = aspect < 0.85 ? 3.2 : aspect < 1.15 ? 1.4 : 0.0;

      // Full-continent panoramic overview distance (frames entire 1x..8x island + lighthouse cleanly!)
      var b = getPlayBounds();
      var fullW = b.halfW * 2.18;
      var fullD = b.halfD * 2.15;
      var distW = fullW / (2 * halfTan * Math.max(0.40, aspect));
      var distH = (fullD * Math.cos(0.69) + 6.0) / (2 * halfTan);
      camState.overviewDist = clamp(Math.max(camState.baseDist, distW, distH), 41.2, 235.0);

      computeCameraTargets(Boolean(snap));
    }

    function resize() {
      var parent = canvas.parentElement;
      var w = (parent && parent.clientWidth) || root.innerWidth || canvas.clientWidth || 1024;
      var h = (parent && parent.clientHeight) || root.innerHeight || canvas.clientHeight || 768;
      var aspect = w / Math.max(1, h);
      var dpr = Math.min(root.devicePixelRatio || 1, maxDpr);
      renderer.setPixelRatio(dpr);
      if (weatherMat && weatherMat.uniforms && weatherMat.uniforms.uPixelRatio) {
        weatherMat.uniforms.uPixelRatio.value = dpr;
      }
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      var fovDeg = aspect < 0.75 ? 40 : aspect < 1.15 ? 35 : 30;
      camera.fov = fovDeg;
      camera.updateProjectionMatrix();

      var prevDist = camState.distance;
      refreshCameraDistances(!didInitialResize);
      if (!didInitialResize || Math.abs(prevDist - camState.targetDistance) > 6.0) {
        camState.distance = camState.targetDistance;
        didInitialResize = true;
      }
    }

    // ==================== PUBLIC WORLD API ====================
    function initAssets(loader) {
      var jobs = [
        loadTex("bananzaRock", "assets/tex-bananza-rock.jpg", 1, 1, false),
        loadTex("water", "assets/tex-water.jpg", 2, 2, true),
      ];
      var waitAll = loader && typeof loader.all === "function"
        ? loader.all(jobs, "正在加载 3D 峡谷群岛…")
        : Promise.all(jobs);
      return waitAll.then(function () {
        if (textures.bananzaRock) {
          sharedStyleUniforms.uRockDetail.value = textures.bananzaRock;
        }
        if (textures.water) {
          var wf = textures.water.clone();
          wf.wrapS = THREE.RepeatWrapping;
          wf.wrapT = THREE.RepeatWrapping;
          wf.repeat.set(1.5, 2.6);
          wf.needsUpdate = true;
          textures.waterfall = wf;
          if (waterFX.fallMat) {
            waterFX.fallMat.map = wf;
            waterFX.fallMat.needsUpdate = true;
          }
        }
      });
    }

    var sonarEnabled = false;
    var sonarBoostTimer = 0;

    function loadIsland(island) {
      currentIsland = island;
      sonarBoostTimer = 0;
      volume.loadIsland(island);
      syncIslandScaleLayout();
      syncDirtyChunks();
      setAtmosphere(island.theme || "meadow", true);

      clearTreadMarks();
      clearCartSleepers();
      setGradePreview(false);
      digger.drillDash.active = false;
      digger.scoopAnim.active = false;
      if (digger.bucketClod) digger.bucketClod.visible = false;

      clearGroup(propsGroup);
      populateStorybookFoliage(island);
      createCrystalNodes(island);
      createFossilNodes(island);
      buildBouldersAndSwitch(island);
      buildStations(island);
      buildWaterfalls(island);

      var sf = volume.getTopSurfaceHeightAt(island.startPos.x, island.startPos.z);
      digger.x = island.startPos.x;
      digger.z = island.startPos.z;
      digger.y = sf !== null ? sf : 1.52;
      digger.yaw = 0.68;
      digger.turretYaw = -0.22;
      digger.targetTurretYaw = -0.22;
      digger.strikeTimer = 0;
      digger.recoil = 0;

      camState.overview = false;
      camState.zoomMul = 1.0;
      camState.targetAzimuth = 0.13;
      camState.targetPolar = 0.77;
      refreshCameraDistances(true);
      cartState.issueMarker.visible = false;
      cartState.issueTimer = 0;
      cartState.group.rotation.set(0, 0, 0);

      if (island.waterGoal) {
        updateWaterVisuals(volume.evaluateWaterFlow(island.waterGoal));
      }
    }

    function updateWaterVisuals(flow) {
      if (!flow) return;
      var prevWet = waterFX.lastWetCount || 0;
      var wasWheel = waterFX.wheelSpinning;
      waterFX.status = flow.status;
      waterFX.wheelSpinning = Boolean(flow.wheelSpinning);
      waterFX.flowFront = flow.flowFront || null;
      waterFX.lastWetCount = flow.wetCount || 0;

      rebuildLiveCanalWater(flow);

      if (flow.status === "filled") {
        waterFX.targetBasinY = 1.12;
      } else if (flow.status === "leaking") {
        waterFX.targetBasinY = 0.62 + (flow.basinFillRatio || 0) * 0.18;
      } else {
        waterFX.targetBasinY = 0.0;
      }

      // Burst sparkling foam spray whenever spring water surges into freshly carved trenches!
      if (flow.wetCount > prevWet + 4 && flow.flowFront) {
        spawnDebrisBurst(flow.flowFront.x, 0.95, flow.flowFront.z, BV.MAT.AIR, 10, 0.65, 0xdffef2);
        spawnShockwave(flow.flowFront.x, 0.92, flow.flowFront.z, 0x8ef5d4, 2.5);
      }
      if (!wasWheel && waterFX.wheelSpinning && waterFX.wheelPos) {
        spawnShockwave(waterFX.wheelPos.x, waterFX.wheelPos.y + 0.3, waterFX.wheelPos.z, 0x8ef5d4, 3.0);
        if (cb.onWaterwheelStart) cb.onWaterwheelStart();
      }
    }

    function performCarve(wx, wy, wz, radius, power, fromScoop) {
      var res = volume.carveSphere(wx, wy, wz, radius, power);
      if (!fromScoop) {
        aimArmAtWorld(wx, wy, wz, power >= 2);
      } else {
        digger.recoil = power >= 2 ? 0.95 : 0.48;
        spawnExhaustPuff(power >= 2);
      }
      if (res.carvedCount > 0) {
        syncDirtyChunks();
        var burstCount = power >= 2 ? 30 : Math.min(18, 8 + res.carvedCount);
        spawnDebrisBurst(wx, wy, wz, res.dominantMat, burstCount, power >= 2 ? 1.25 : 0.78);
        spawnShockwave(wx, wy, wz, power >= 2 ? 0xffdf54 : (res.goldCount > 0 ? 0xffe46b : 0xe88a38), power >= 2 ? 4.8 : 2.0);
        camState.shakeMag = Math.max(camState.shakeMag, power >= 2 ? 0.62 : 0.16);
        camState.hitStop = power >= 2 ? 0.032 : 0.012;
      } else if (res.hitSandstoneHard || res.hitBedrockOnly) {
        spawnDebrisBurst(wx, wy, wz, res.hitSandstoneHard ? BV.MAT.SANDSTONE : BV.MAT.BEDROCK, 6, 0.62);
        camState.shakeMag = Math.max(camState.shakeMag, 0.13);
      }

      var side = checkPropsAndCrystals();
      var waterFlow = currentIsland.waterGoal ? volume.evaluateWaterFlow(currentIsland.waterGoal) : null;
      if (waterFlow) updateWaterVisuals(waterFlow);

      return {
        carvedCount: res.carvedCount,
        goldCount: res.goldCount,
        hitSandstoneHard: res.hitSandstoneHard,
        hitBedrockOnly: res.hitBedrockOnly,
        dominantMat: res.dominantMat,
        freedCrystals: side.freedCrystals,
        freedFossils: side.freedFossils,
        treesPopped: side.treesPopped,
        waterFlow: waterFlow,
      };
    }

    // Choreographed 3-Stage Kid-Friendly Excavation Scoop (Reach -> Bite & Scoop Visible Clod -> Lift to Hopper!)
    function startScoopCarve(wx, wy, wz, radius, power, onBite) {
      // Compute IK reach posture toward target cliff so arm extends smoothly before biting
      var dx = wx - digger.x;
      var dz = wz - digger.z;
      var worldAngle = Math.atan2(dx, dz);
      var rel = ((worldAngle - digger.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      var horiz = Math.hypot(dx, dz);
      var dy = wy - (digger.y + 0.96);
      var L1 = 1.46;
      var L2 = 1.38;
      var dist = clamp(Math.hypot(horiz - 0.55, dy), 0.75, L1 + L2 - 0.15);
      var elev = Math.atan2(dy, Math.max(0.35, horiz - 0.3));
      var cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
      var cosB = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);

      var sa = digger.scoopAnim;
      sa.active = true;
      sa.t = 0;
      sa.biteAt = 0.20;
      sa.dur = 0.58;
      sa.bitten = false;
      sa.wx = wx;
      sa.wy = wy;
      sa.wz = wz;
      sa.radius = radius || 1.38;
      sa.power = power || 1;
      sa.reachYaw = rel;
      sa.reachBoom = -(elev + Math.acos(cosA));
      sa.reachDipper = Math.PI - Math.acos(cosB);
      sa.onBite = onBite || null;

      // Subtle warm aim ripple on the rock face so kids know right where the bucket is about to bite!
      spawnShockwave(wx, wy, wz, 0xffd27a, 1.35);
      return true;
    }

    function performBuild(wx, wy, wz, radius) {
      var res = volume.buildSphere(wx, wy, wz, radius, BV.MAT.BUILT);
      aimArmAtWorld(wx, wy, wz, false);
      if (res.addedCount > 0) {
        syncDirtyChunks();
        spawnDebrisBurst(wx, wy, wz, BV.MAT.BUILT, 10, 0.75);
        spawnShockwave(wx, wy, wz, 0x70df9e, 2.0);
        camState.shakeMag = Math.max(camState.shakeMag, 0.11);
      }
      var waterFlow = currentIsland.waterGoal ? volume.evaluateWaterFlow(currentIsland.waterGoal) : null;
      if (waterFlow) updateWaterVisuals(waterFlow);
      return {
        addedCount: res.addedCount,
        waterFlow: waterFlow,
      };
    }

    // Dozer Cut-and-Fill Slope & Bridge Grader Execution + Dust Sweep FX!
    function performGrade(ax, ay, az, bx, by, bz, opts) {
      var res = volume.gradeRamp(ax, ay, az, bx, by, bz, opts);
      var ex = res.endReached.x;
      var ey = res.endReached.y;
      var ez = res.endReached.z;
      digger.yaw = Math.atan2(bx - ax, bz - az);
      aimArmAtWorld(ex, ey, ez, false);

      if (res.carvedCount > 0 || res.addedCount > 0) {
        syncDirtyChunks();
        for (var i = 0; i <= 3; i++) {
          var st = (i / 3) * Math.max(0.15, res.completedRatio);
          var px = ax + (bx - ax) * st;
          var py = ay + (by - ay) * st;
          var pz = az + (bz - az) * st;
          spawnShockwave(px, py + 0.12, pz, 0x70df9e, 2.1);
          if (i % 2 === 1) spawnDebrisBurst(px, py + 0.25, pz, BV.MAT.BUILT, 7, 0.85);
        }
        // Position excavator proudly at the base/entry of the newly graded ramp if reachable
        var nearFloor = volume.getFloorHeightAt(ax, az, ay + 0.7);
        var bGrade = getPlayBounds();
        if (nearFloor !== null && nearFloor > 0.05 && ax >= bGrade.minX && ax <= bGrade.maxX && az >= bGrade.minZ && az <= bGrade.maxZ &&
            volume.hasHeadroomAt(ax, nearFloor, az, 1.35)) {
          digger.x = ax;
          digger.y = nearFloor;
          digger.z = az;
          stampTreadPair();
        }
        camState.shakeMag = Math.max(camState.shakeMag, 0.22);

        // Clear any trees, bushes, boulders or grass standing inside the newly bulldozed roadbed corridor
        var segDx = ex - ax;
        var segDz = ez - az;
        var segLenSq = segDx * segDx + segDz * segDz;
        var clearRad = ((opts && opts.halfW) || (1.28 * Math.sqrt((volume.voxel || 0.52) / 0.52))) + 0.45;
        var clearRadSq = clearRad * clearRad;
        function distSqToGradeSeg(px, pz) {
          if (segLenSq < 1e-4) {
            var ox = px - ax, oz = pz - az;
            return ox * ox + oz * oz;
          }
          var t = clamp(((px - ax) * segDx + (pz - az) * segDz) / segLenSq, 0, 1);
          var cx = ax + segDx * t;
          var cz = az + segDz * t;
          var rx = px - cx, rz = pz - cz;
          return rx * rx + rz * rz;
        }
        var corridorTreesPopped = 0;
        for (var cti = 0; cti < islandTrees.length; cti++) {
          var ct = islandTrees[cti];
          if (!ct.alive) continue;
          if (distSqToGradeSeg(ct.x, ct.z) <= clearRadSq) {
            ct.alive = false;
            ct.falling = true;
            ct.fallVel = 1.6;
            spawnDebrisBurst(ct.x, ct.y + 1.4, ct.z, BV.MAT.TURF, 12, 1.0, 0x7a9632);
            corridorTreesPopped++;
          }
        }
        for (var cdi = 0; cdi < islandDecorProps.length; cdi++) {
          var cd = islandDecorProps[cdi];
          if (!cd.alive) continue;
          if (distSqToGradeSeg(cd.x, cd.z) <= clearRadSq) {
            cd.alive = false;
            cd.group.visible = false;
            spawnDebrisBurst(cd.x, cd.y + 0.35, cd.z, BV.MAT.TURF, 8, 0.85, 0x7a4e28);
          }
        }
        if (grassMesh && grassData.length > 0) {
          var gDirty = false;
          for (var cgi = 0; cgi < grassData.length; cgi++) {
            var cg = grassData[cgi];
            if (!cg.alive) continue;
            if (distSqToGradeSeg(cg.x, cg.z) <= clearRadSq) {
              cg.alive = false;
              dummyObj.position.set(0, -50, 0);
              dummyObj.scale.set(0.001, 0.001, 0.001);
              dummyObj.updateMatrix();
              grassMesh.setMatrixAt(cgi, dummyObj.matrix);
              gDirty = true;
            }
          }
          if (gDirty) grassMesh.instanceMatrix.needsUpdate = true;
        }
      }

      var side = checkPropsAndCrystals();
      var waterFlow = currentIsland.waterGoal ? volume.evaluateWaterFlow(currentIsland.waterGoal) : null;
      if (waterFlow) updateWaterVisuals(waterFlow);

      return {
        carvedCount: res.carvedCount,
        addedCount: res.addedCount,
        goldCount: res.goldCount,
        netEarthDelta: res.netEarthDelta,
        completedRatio: res.completedRatio,
        hitSandstoneHard: res.hitSandstoneHard,
        freedCrystals: side.freedCrystals,
        freedFossils: side.freedFossils,
        treesPopped: side.treesPopped + (typeof corridorTreesPopped === "number" ? corridorTreesPopped : 0),
        waterFlow: waterFlow,
      };
    }

    // Heroic Golden Bananza Drill-Dash (punches a full horizontal tunnel straight through red sandstone ridges!)
    function performDrillDash(tx, ty, tz, onDone) {
      var dx = tx - digger.x;
      var dz = tz - digger.z;
      var horizDist = Math.hypot(dx, dz);
      var bDash = getPlayBounds();
      var maxTriggerDist = 14.5 * clamp(Math.sqrt(bDash.areaScale || 1.0), 1.0, 2.2);

      if (horizDist >= 0.7 && horizDist <= maxTriggerDist) {
        var ux = dx / horizDist;
        var uz = dz / horizDist;
        var maxDash = clamp(10.2 * Math.sqrt((volume.voxel || 0.52) / 0.52), 10.2, 13.8);
        var dashLen = Math.min(maxDash, Math.max(5.8, horizDist + 2.85));
        var dd = digger.drillDash;
        digger.scoopAnim.active = false;
        if (digger.bucketClod) digger.bucketClod.visible = false;
        dd.active = true;
        dd.t = 0;
        dd.dur = clamp(0.68 + dashLen * 0.055, 0.78, 1.38);
        dd.sx = digger.x;
        dd.sy = digger.y;
        dd.sz = digger.z;
        dd.ex = clamp(digger.x + ux * dashLen, bDash.minX, bDash.maxX);
        dd.ey = digger.y;
        dd.ez = clamp(digger.z + uz * dashLen, bDash.minZ, bDash.maxZ);
        dd.lastCarveDist = -99;
        dd.totalCarved = 0;
        dd.totalGold = 0;
        dd.freedCrystals = [];
        dd.freedFossils = [];
        dd.onDone = onDone || null;
        spawnExhaustPuff(true);
        return { mode: "drill" };
      }

      var immediate = performCarve(tx, ty, tz, 2.45, 2);
      if (onDone) onDone(immediate);
      return { mode: "smash" };
    }

    function startCartRun(onDone) {
      if (!currentIsland.cart) return null;
      var route = volume.evaluateCartRoute(currentIsland.cart);
      cartState.route = route;
      cartState.progress = 0;
      cartState.running = true;
      cartState.onDone = onDone;
      cartState.issueMarker.visible = false;
      cartState.group.position.set(currentIsland.cart.startX, currentIsland.cart.startY, currentIsland.cart.z);
      if (route && route.points && route.points.length > 1) {
        var p0 = route.points[0], p1 = route.points[1];
        cartState.group.rotation.y = Math.atan2(-(p1.z - p0.z), p1.x - p0.x);
        layoutCartSleepers(route.points);
      }
      return route;
    }

    function setBrushPreview(visible, wx, wy, wz, radius, mode, nx, ny, nz) {
      brushCursor.visible = Boolean(visible);
      if (!visible) return;
      if (typeof nx === "number" && typeof ny === "number" && typeof nz === "number") {
        cursorNormVec.set(nx, ny, nz);
      } else {
        var sn = volume.getSurfaceNormalWorld(wx, wy, wz);
        cursorNormVec.set(sn.x, sn.y, sn.z);
      }
      if (cursorNormVec.lengthSq() < 0.05) cursorNormVec.set(0, 1, 0);
      else cursorNormVec.normalize();

      brushCursor.position.set(
        wx + cursorNormVec.x * 0.08,
        wy + cursorNormVec.y * 0.08,
        wz + cursorNormVec.z * 0.08
      );
      brushCursor.quaternion.setFromUnitVectors(cursorUpVec, cursorNormVec);
      var rad = radius || 1.25;
      brushCursor.userData.baseRadius = rad;
      brushSphere.scale.setScalar(rad * 0.85);
      brushRing.scale.setScalar(rad);
      if (mode === "smash") {
        brushSphereMat.color.copy(srgb(0xffdf4a));
        brushRingMat.color.copy(srgb(0xfff49c));
        brushSphereMat.opacity = 0.14;
      } else if (mode === "build" || mode === "grade") {
        brushSphereMat.color.copy(srgb(0x6ad896));
        brushRingMat.color.copy(srgb(0xc8ffe0));
        brushSphereMat.opacity = 0.11;
      } else {
        brushSphereMat.color.copy(srgb(0xf2a844));
        brushRingMat.color.copy(srgb(0xfff0b0));
        brushSphereMat.opacity = 0.09;
      }
    }

    function getCrystalProgress() {
      var found = 0;
      for (var i = 0; i < crystals.length; i++) {
        if (crystals[i].collected) found++;
      }
      return { found: found, total: crystals.length };
    }

    function getFossilProgress() {
      var catalog = BV.FOSSIL_CATALOG || [];
      var found = 0;
      for (var i = 0; i < catalog.length; i++) {
        if (collectedFossilIds[catalog[i].id]) found++;
      }
      return { found: found, total: catalog.length };
    }

    function setCollectedFossilIds(map) {
      collectedFossilIds = {};
      if (map && typeof map === "object") {
        var keys = Object.keys(map);
        for (var i = 0; i < keys.length; i++) {
          if (map[keys[i]]) collectedFossilIds[keys[i]] = true;
        }
      }
    }

    function restoreSnapshot(snap) {
      volume.restore(snap);
      syncDirtyChunks();
      clearCartSleepers();
      digger.scoopAnim.active = false;
      if (digger.bucketClod) digger.bucketClod.visible = false;
      if (snap.crystalsCollected) {
        for (var i = 0; i < crystals.length; i++) {
          var wasCol = Boolean(snap.crystalsCollected[i]);
          crystals[i].collected = wasCol;
          crystals[i].popTimer = 0;
          crystals[i].group.visible = !wasCol;
          crystals[i].group.position.set(crystals[i].x, crystals[i].y, crystals[i].z);
          crystals[i].group.scale.setScalar(1);
        }
      }
      if (snap.fossilsCollected) {
        for (var fi = 0; fi < fossilNodes.length; fi++) {
          var wasF = Boolean(snap.fossilsCollected[fi]);
          fossilNodes[fi].collected = wasF;
          fossilNodes[fi].popTimer = 0;
          fossilNodes[fi].group.visible = !wasF;
          fossilNodes[fi].group.position.set(fossilNodes[fi].x, fossilNodes[fi].y, fossilNodes[fi].z);
          fossilNodes[fi].group.scale.setScalar(1);
        }
      }
      if (currentIsland.waterGoal) {
        updateWaterVisuals(volume.evaluateWaterFlow(currentIsland.waterGoal));
      }
    }

    function takeSnapshot() {
      var snap = volume.snapshot();
      snap.crystalsCollected = [];
      for (var i = 0; i < crystals.length; i++) {
        snap.crystalsCollected.push(crystals[i].collected);
      }
      snap.fossilsCollected = [];
      for (var fi = 0; fi < fossilNodes.length; fi++) {
        snap.fossilsCollected.push(fossilNodes[fi].collected);
      }
      return snap;
    }

    function rebuildCurrentIslandProps(resetDiggerToStart) {
      clearTreadMarks();
      clearCartSleepers();
      setGradePreview(false);
      digger.drillDash.active = false;
      digger.scoopAnim.active = false;
      if (digger.bucketClod) digger.bucketClod.visible = false;

      clearGroup(propsGroup);
      populateStorybookFoliage(currentIsland);
      createCrystalNodes(currentIsland);
      createFossilNodes(currentIsland);
      buildBouldersAndSwitch(currentIsland);
      buildStations(currentIsland);
      buildWaterfalls(currentIsland);

      var tx = resetDiggerToStart ? currentIsland.startPos.x : digger.x;
      var tz = resetDiggerToStart ? currentIsland.startPos.z : digger.z;
      var sf = volume.getTopSurfaceHeightAt(tx, tz);
      if (sf === null || sf < 0.25) {
        tx = currentIsland.startPos.x;
        tz = currentIsland.startPos.z;
        sf = volume.getTopSurfaceHeightAt(tx, tz);
      }
      digger.x = tx;
      digger.z = tz;
      digger.y = sf !== null ? sf : 1.52;
      if (currentIsland.waterGoal) {
        updateWaterVisuals(volume.evaluateWaterFlow(currentIsland.waterGoal));
      }
    }

    function applyBlueprintRLE(b64) {
      if (!volume.deserializeStateRLE || !b64) return false;
      if (!volume.deserializeStateRLE(b64)) return false;
      syncDirtyChunks();
      rebuildCurrentIslandProps(false);
      spawnShockwave(digger.x, digger.y + 0.4, digger.z, 0x70df9e, 3.6);
      return true;
    }

    function randomizeSandbox(seed) {
      if (!volume.generateRandomSandbox) return 0;
      var usedSeed = volume.generateRandomSandbox(seed);
      syncIslandScaleLayout();
      syncDirtyChunks();
      rebuildCurrentIslandProps(true);
      refreshCameraDistances(true);
      spawnShockwave(0, 2.2, 0, 0xffe46b, 5.2);
      spawnDebrisBurst(0, 3.0, 0, BV.MAT.GOLD, 16, 1.0);
      return usedSeed;
    }

    function setOverview(flag, instant) {
      camState.overview = Boolean(flag);
      camState.zoomMul = 1.0;
      refreshCameraDistances(Boolean(instant));
      return camState.overview;
    }

    function toggleOverview() {
      return setOverview(!camState.overview, false);
    }

    function zoomBy(delta) {
      camState.zoomMul = clamp(camState.zoomMul + delta, 0.62, 1.68);
      computeCameraTargets(false);
      return camState.zoomMul;
    }

    resize();
    rafId = root.requestAnimationFrame(animate);

    return {
      volume: volume,
      digger: digger,
      initAssets: initAssets,
      loadIsland: loadIsland,
      syncDirtyChunks: syncDirtyChunks,
      raycastWorld: raycastWorld,
      getPlayBounds: getPlayBounds,
      performCarve: performCarve,
      startScoopCarve: startScoopCarve,
      isScoopBusy: function () {
        return digger.scoopAnim.active && !digger.scoopAnim.bitten;
      },
      performBuild: performBuild,
      performGrade: performGrade,
      performDrillDash: performDrillDash,
      driveDigger: driveDigger,
      nudgeDiggerToward: nudgeDiggerToward,
      startCartRun: startCartRun,
      setBrushPreview: setBrushPreview,
      setGradePreview: setGradePreview,
      getCrystalProgress: getCrystalProgress,
      getFossilProgress: getFossilProgress,
      setCollectedFossilIds: setCollectedFossilIds,
      takeSnapshot: takeSnapshot,
      restoreSnapshot: restoreSnapshot,
      setAtmosphere: setAtmosphere,
      getAtmosphereId: function () {
        return atmosState.currentId;
      },
      getAtmosphereMeta: function () {
        return atmosState.target;
      },
      applyBlueprintRLE: applyBlueprintRLE,
      randomizeSandbox: randomizeSandbox,
      setOverview: setOverview,
      toggleOverview: toggleOverview,
      isOverview: function () {
        return camState.overview;
      },
      zoomBy: zoomBy,
      orbitBy: function (dAz, dPol) {
        camState.targetAzimuth += dAz;
        if (dPol) camState.targetPolar = clamp(camState.targetPolar + dPol, 0.54, 1.18);
      },
      setSmashReadyGlow: function (val) {
        digger.smashGlow = clamp(val || 0, 0, 1);
      },
      setHopperFill: function (ratio) {
        digger.targetHopperRatio = clamp(ratio || 0, 0, 1);
      },
      setToolMode: function (mode, smashArmed) {
        digger.toolMode = mode || "dig";
        digger.smashArmed = Boolean(smashArmed);
      },
      setSonarEnabled: function (val) {
        sonarEnabled = Boolean(val);
      },
      triggerSonarPulse: function (dur) {
        sonarBoostTimer = Math.max(sonarBoostTimer, dur || 4.5);
      },
      evaluateWater: function () {
        if (!currentIsland.waterGoal) return null;
        var fl = volume.evaluateWaterFlow(currentIsland.waterGoal);
        updateWaterVisuals(fl);
        return fl;
      },
      resize: resize,
      dispose: function () {
        if (rafId) root.cancelAnimationFrame(rafId);
        renderer.dispose();
      },
    };
  }

  root.createBananzaWorld = createBananzaWorld;
})(typeof self !== "undefined" ? self : this);
