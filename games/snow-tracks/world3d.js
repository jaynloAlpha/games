(function (root) {
  "use strict";

  var T = root.THREE;
  var LC = root.SnowTracksLigneClaire;
  var Catalog = root.SnowTracksCatalog;
  var Sound = root.SnowTracksSound;
  if (!T || !LC || !Catalog) return;

  var MAX_PRINTS_PER_TYPE = 360;
  var SNOW_FLAKES = 220;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerpAngle(a, b, t) {
    var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + d * t;
  }

  function groundHeight(x, z) {
    return 0.05 * Math.sin(x * 0.24) * Math.cos(z * 0.22);
  }

  // Clone a character or prop hierarchy cleanly
  function cloneAsset(src) {
    var c = src.clone(true);
    c.traverse(function (n) {
      if (n.isMesh) {
        n.userData = Object.assign({}, n.userData);
      }
    });
    return c;
  }

  function bindCharacterRig(rootObj) {
    var rig = {
      root: rootObj,
      body: null,
      head: null,
      tail: null,
      earL: null,
      earR: null,
      armL: null,
      armR: null,
      wingL: null,
      wingR: null,
      legL: null,
      legR: null,
      legFL: null,
      legFR: null,
      legBL: null,
      legBR: null,
      woodCarry: null,
      rest: new Map(),
    };
    rootObj.traverse(function (n) {
      if (n === rootObj) return;
      rig.rest.set(n, {
        pos: n.position.clone(),
        rot: n.rotation.clone(),
      });
      var nm = n.name || "";
      if (nm.indexOf("InkHull") !== -1) return;
      if (!rig.body && nm.indexOf("Body") === 0) rig.body = n;
      else if (!rig.head && nm.indexOf("Head") === 0) rig.head = n;
      else if (!rig.tail && nm.indexOf("Tail") === 0) rig.tail = n;
      else if (!rig.earL && nm.indexOf("EarL") === 0) rig.earL = n;
      else if (!rig.earR && nm.indexOf("EarR") === 0) rig.earR = n;
      else if (!rig.armL && nm.indexOf("ArmL") === 0) rig.armL = n;
      else if (!rig.armR && nm.indexOf("ArmR") === 0) rig.armR = n;
      else if (!rig.wingL && nm.indexOf("WingL") === 0) rig.wingL = n;
      else if (!rig.wingR && nm.indexOf("WingR") === 0) rig.wingR = n;
      else if (!rig.legFL && nm.indexOf("LegFL") === 0) rig.legFL = n;
      else if (!rig.legFR && nm.indexOf("LegFR") === 0) rig.legFR = n;
      else if (!rig.legBL && nm.indexOf("LegBL") === 0) rig.legBL = n;
      else if (!rig.legBR && nm.indexOf("LegBR") === 0) rig.legBR = n;
      else if (!rig.legL && nm.indexOf("LegL") === 0) rig.legL = n;
      else if (!rig.legR && nm.indexOf("LegR") === 0) rig.legR = n;
      else if (!rig.woodCarry && nm.indexOf("WoodCarry") === 0) rig.woodCarry = n;
    });
    return rig;
  }

  function animateRig(rig, kind, phase, speedNorm, time, state) {
    var rest = rig.rest;
    function rRot(node) {
      return node && rest.get(node) ? rest.get(node).rot : { x: 0, y: 0, z: 0 };
    }
    function rPos(node) {
      return node && rest.get(node) ? rest.get(node).pos : { x: 0, y: 0, z: 0 };
    }

    var moving = clamp(speedNorm, 0, 1);
    var shiver = state === "hiding" ? Math.sin(time * 24.0) * 0.045 : 0;

    if (kind === "ranger") {
      var stride = Math.sin(phase) * 0.62 * moving;
      if (rig.legL) rig.legL.rotation.x = rRot(rig.legL).x + stride;
      if (rig.legR) rig.legR.rotation.x = rRot(rig.legR).x - stride;
      if (rig.armL) rig.armL.rotation.x = rRot(rig.armL).x - stride * 0.72;
      if (rig.armR) rig.armR.rotation.x = rRot(rig.armR).x + stride * 0.72;
      if (rig.body) {
        var bp = rPos(rig.body);
        rig.body.position.y = bp.y + Math.abs(Math.sin(phase)) * 0.045 * moving + Math.sin(time * 2.4) * 0.008;
        rig.body.rotation.z = Math.sin(phase) * 0.05 * moving;
      }
      if (rig.head) {
        rig.head.rotation.y = Math.sin(time * 1.4) * 0.08 * (1 - moving * 0.6);
      }
      return;
    }

    // Quadruped / bird / hopper animations
    var isHopper = kind === "hare" || kind === "squirrel";
    if (rig.body) {
      var bp2 = rPos(rig.body);
      var hop = isHopper ? Math.max(0, Math.sin(phase)) * 0.12 * moving : Math.abs(Math.sin(phase)) * 0.038 * moving;
      rig.body.position.y = bp2.y + hop + Math.sin(time * 3.1) * 0.008;
      rig.body.rotation.z = shiver + Math.sin(phase) * 0.04 * moving;
      rig.body.rotation.x = rRot(rig.body).x + (isHopper ? -Math.sin(phase) * 0.16 * moving : 0);
    }

    if (rig.legFL && rig.legFR && rig.legBL && rig.legBR) {
      if (isHopper) {
        var sF = Math.sin(phase) * 0.55 * moving;
        var sB = -Math.sin(phase) * 0.65 * moving;
        rig.legFL.rotation.x = rRot(rig.legFL).x + sF;
        rig.legFR.rotation.x = rRot(rig.legFR).x + sF;
        rig.legBL.rotation.x = rRot(rig.legBL).x + sB;
        rig.legBR.rotation.x = rRot(rig.legBR).x + sB;
      } else {
        var q = Math.sin(phase) * 0.56 * moving;
        rig.legFL.rotation.x = rRot(rig.legFL).x + q;
        rig.legBR.rotation.x = rRot(rig.legBR).x + q;
        rig.legFR.rotation.x = rRot(rig.legFR).x - q;
        rig.legBL.rotation.x = rRot(rig.legBL).x - q;
      }
    } else if (rig.legBL && rig.legBR) {
      var sq = -Math.sin(phase) * 0.48 * moving;
      rig.legBL.rotation.x = rRot(rig.legBL).x + sq;
      rig.legBR.rotation.x = rRot(rig.legBR).x + sq;
    } else if (rig.legL && rig.legR) {
      var bd = Math.sin(phase) * 0.55 * moving;
      rig.legL.rotation.x = rRot(rig.legL).x + bd;
      rig.legR.rotation.x = rRot(rig.legR).x - bd;
    }

    if (rig.wingL && rig.wingR) {
      var flap = state === "celebrate" ? Math.abs(Math.sin(time * 18.0)) * 0.65 : Math.abs(Math.sin(phase)) * 0.22 * moving;
      rig.wingL.rotation.z = rRot(rig.wingL).z - flap;
      rig.wingR.rotation.z = rRot(rig.wingR).z + flap;
    }

    if (rig.tail) {
      var wagSpeed = state === "following" || state === "celebrate" ? 11.0 : 4.2;
      var wagAmp = state === "following" || state === "celebrate" ? 0.28 : 0.10;
      rig.tail.rotation.y = rRot(rig.tail).y + Math.sin(time * wagSpeed) * wagAmp;
    }

    if (rig.earL && rig.earR) {
      var twitch = Math.sin(time * 3.7) > 0.92 ? Math.sin(time * 28.0) * 0.16 : 0;
      rig.earL.rotation.z = rRot(rig.earL).z + twitch;
      rig.earR.rotation.z = rRot(rig.earR).z - twitch;
    }

    if (rig.head) {
      rig.head.rotation.y = rRot(rig.head).y + Math.sin(time * 2.1) * 0.10 + shiver * 1.4;
    }
  }

  // Multi-primitive InstancedMesh batcher (for SnowPines & 3D Footprint Stamps)
  function createMultiPrimitiveInstancer(templateRoot, capacity, outlineWidth, isShadowCaster, enableSnowCover) {
    var container = new T.Group();
    var batches = [];
    templateRoot.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(templateRoot.matrixWorld).invert();

    templateRoot.traverse(function (node) {
      if (!node.isMesh || node.userData.isInkHull) return;
      var relMat = new T.Matrix4().multiplyMatrices(rootInv, node.matrixWorld);
      var mats = Array.isArray(node.material)
        ? node.material.map(LC.toCelMaterial)
        : LC.toCelMaterial(node.material);
      var allInk = Array.isArray(mats)
        ? mats.every(function (m) { return m.userData && m.userData.isInk; })
        : mats.userData && mats.userData.isInk;

      var baseGeom = enableSnowCover ? node.geometry.clone() : node.geometry;
      var geom = outlineWidth > 0 && !allInk ? LC.computeSmoothNormals(baseGeom) : baseGeom;
      var coverAttr = null;
      if (enableSnowCover) {
        coverAttr = new T.InstancedBufferAttribute(new Float32Array(capacity), 1);
        geom.setAttribute("aSnowCover", coverAttr);
      }

      var inst = new T.InstancedMesh(geom, mats, capacity);
      inst.castShadow = !!isShadowCaster && !allInk;
      inst.receiveShadow = !!isShadowCaster && !allInk;
      inst.frustumCulled = false;
      inst.count = 0;
      container.add(inst);

      var hull = null;
      if (outlineWidth > 0 && !allInk) {
        hull = new T.InstancedMesh(geom, LC.makeInkOutlineMaterial(outlineWidth), capacity);
        hull.castShadow = false;
        hull.receiveShadow = false;
        hull.frustumCulled = false;
        hull.count = 0;
        container.add(hull);
      }

      batches.push({ mesh: inst, hull: hull, rel: relMat, coverAttr: coverAttr });
    });

    var scratch = new T.Matrix4();
    return {
      group: container,
      capacity: capacity,
      setAt: function (idx, worldMat, snowCover) {
        var cv = snowCover || 0;
        for (var i = 0; i < batches.length; i++) {
          scratch.multiplyMatrices(worldMat, batches[i].rel);
          batches[i].mesh.setMatrixAt(idx, scratch);
          if (batches[i].hull) batches[i].hull.setMatrixAt(idx, scratch);
          if (batches[i].coverAttr) batches[i].coverAttr.array[idx] = cv;
        }
      },
      commit: function (count) {
        var c = Math.min(capacity, count);
        for (var i = 0; i < batches.length; i++) {
          batches[i].mesh.count = c;
          batches[i].mesh.instanceMatrix.needsUpdate = true;
          if (batches[i].hull) {
            batches[i].hull.count = c;
            batches[i].hull.instanceMatrix.needsUpdate = true;
          }
          if (batches[i].coverAttr) {
            batches[i].coverAttr.needsUpdate = true;
          }
        }
      },
    };
  }

  function loadAssets() {
    var Loader = T.GLTFLoader || root.FruitDriftGLTFLoader;
    var loader = new Loader();
    function loadOne(url) {
      return new Promise(function (resolve, reject) {
        loader.load(url, resolve, root.ClayLoad && root.ClayLoad.stream(), reject);
      });
    }
    return (root.ClayLoad || Promise).all([
      loadOne("art/snow-world.glb?v=3"),
      loadOne("art/characters.glb?v=3"),
    ],"正在下载雪地和动物模型").then(function (res) {
      var worldScene = res[0].scene;
      var charScene = res[1].scene;
      var lib = { world: {}, chars: {} };
      worldScene.children.forEach(function (ch) {
        lib.world[ch.name] = ch;
      });
      charScene.children.forEach(function (ch) {
        lib.chars[ch.name] = ch;
      });
      return lib;
    });
  }

  function createWorld(canvas, assets, callbacks) {
    var isLowPower = /iPad|iPhone|Android/i.test(navigator.userAgent || "") && (navigator.hardwareConcurrency || 4) <= 4;
    var dpr = Math.min(root.devicePixelRatio || 1, isLowPower ? 1.5 : 2.0);

    var renderer = new T.WebGLRenderer({
      canvas: canvas,
      antialias: !isLowPower,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.setClearColor(0xf4f5f8, 1);

    var scene = new T.Scene();

    // Orthographic 3/4 Isometric Camera matching the reference painting
    var zoomView = 11.2; // Near view half-height in meters; far view = 17.8
    var targetZoom = 11.2;
    var farMode = false;
    var camera = new T.OrthographicCamera(-12, 12, 12, -12, 1.0, 130.0);
    var camOffset = new T.Vector3(0, 25.0, 35.5); // ~35.1 deg elevation looking toward -Z

    // Winter Lighting: Soft ambient + crisp upper-left directional sun casting right-SE #7A93AD shadows
    var ambient = new T.AmbientLight(0x7a93ad, 0.52);
    scene.add(ambient);

    var sun = new T.DirectionalLight(0xfff5e8, 1.15);
    sun.castShadow = true;
    var shadowRes = isLowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 2.0;
    sun.shadow.camera.far = 95.0;
    var shSpan = 24.0;
    sun.shadow.camera.left = -shSpan;
    sun.shadow.camera.right = shSpan;
    sun.shadow.camera.top = shSpan;
    sun.shadow.camera.bottom = -shSpan;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    scene.add(sun.target);
    // Sun vector from W-NW (-24, +14, -7) -> casts long shadow toward E-SE (+X, +Z)
    var sunOffset = new T.Vector3(-24.0, 14.2, -7.2);

    // Snowfield Ground Mesh ( gently undulating, receives crisp slate-blue shadows )
    var groundGeom = new T.PlaneGeometry(96, 96, 64, 64);
    groundGeom.rotateX(-Math.PI * 0.5);
    var gPos = groundGeom.attributes.position;
    for (var gi = 0; gi < gPos.count; gi++) {
      var gx = gPos.getX(gi);
      var gz = gPos.getZ(gi);
      gPos.setY(gi, groundHeight(gx, gz));
    }
    groundGeom.computeVertexNormals();
    var groundMesh = new T.Mesh(groundGeom, LC.createSnowGroundMaterial());
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Dynamic Level Container
    var levelGroup = new T.Group();
    scene.add(levelGroup);

    // 10 Ring-buffered 3D Footprint Instancers (zero runtime allocation, per-instance snow cover!)
    var trackTypes = [
      "TrackBoot", "TrackFawn", "TrackFox", "TrackHare", "TrackSquirrel",
      "TrackBoar", "TrackBird", "TrackOwl", "TrackLynx", "TrackOtter",
    ];
    var trackPools = {};
    var dummy = new T.Object3D();

    trackTypes.forEach(function (tName) {
      var instancer = createMultiPrimitiveInstancer(assets.world[tName], MAX_PRINTS_PER_TYPE, 0, false, true);
      scene.add(instancer.group);
      trackPools[tName] = {
        instancer: instancer,
        entries: [],
        cursor: 0,
        dirty: false,
      };
    });

    function clearAllTracks() {
      trackTypes.forEach(function (tName) {
        var pool = trackPools[tName];
        pool.entries.length = 0;
        pool.cursor = 0;
        pool.instancer.commit(0);
      });
    }

    function addFootprint(tName, x, z, yaw, scale, permanent, snowCover) {
      var pool = trackPools[tName];
      if (!pool) return;
      var entry = {
        x: x,
        y: groundHeight(x, z) + 0.014,
        z: z,
        yaw: yaw,
        scale: scale || 1.0,
        life: 1.0,
        permanent: !!permanent,
        baseCover: snowCover || 0.0,
      };
      if (pool.entries.length < MAX_PRINTS_PER_TYPE) {
        pool.entries.push(entry);
      } else {
        // Prefer overwriting non-permanent old footsteps first so animal clue trails stay legible!
        var tries = 0;
        while (tries < MAX_PRINTS_PER_TYPE && pool.entries[pool.cursor].permanent) {
          pool.cursor = (pool.cursor + 1) % MAX_PRINTS_PER_TYPE;
          tries++;
        }
        pool.entries[pool.cursor] = entry;
        pool.cursor = (pool.cursor + 1) % MAX_PRINTS_PER_TYPE;
      }
      pool.dirty = true;
    }

    function updateFootprints(dt, fadeRate, lanterns) {
      trackTypes.forEach(function (tName) {
        var pool = trackPools[tName];
        var n = pool.entries.length;
        if (n === 0) return;
        if (fadeRate > 0) {
          for (var i = 0; i < n; i++) {
            var e = pool.entries[i];
            // Animal clue tracks fade much slower than player footsteps, and lit lanterns protect nearby tracks!
            var rate = e.permanent ? fadeRate * 0.22 : fadeRate;
            for (var l = 0; l < lanterns.length; l++) {
              if (lanterns[l].lit && Math.hypot(e.x - lanterns[l].x, e.z - lanterns[l].z) < 4.5) {
                rate = 0;
                break;
              }
            }
            if (rate > 0) {
              var minLife = e.permanent ? 0.46 : 0.0;
              var next = Math.max(minLife, e.life - dt * rate);
              if (next !== e.life) {
                e.life = next;
                pool.dirty = true;
              }
            }
          }
        }
        if (pool.dirty) {
          for (var j = 0; j < n; j++) {
            var p = pool.entries[j];
            var oldShrink = 1.0 - p.baseCover * 0.10;
            var sc = p.scale * oldShrink * (p.life < 0.08 ? 0 : 0.45 + 0.55 * p.life);
            var effCover = clamp(p.baseCover + (1.0 - p.life) * 0.86, 0.0, 0.94);
            dummy.position.set(p.x, p.y - p.baseCover * 0.003, p.z);
            dummy.rotation.set(0, p.yaw, 0);
            dummy.scale.set(sc, 1.0, sc);
            dummy.updateMatrix();
            pool.instancer.setAt(j, dummy.matrix, effCover);
          }
          pool.instancer.commit(n);
          pool.dirty = false;
        }
      });
    }

    // 3D Snow Burst Particles (for shaking pines, brushing mounds, rescuing animals)
    var burstPool = [];
    var puffGeom = new T.SphereGeometry(0.11, 7, 6);
    var puffMat = new T.MeshBasicMaterial({ color: 0xf7f8fa });
    for (var bi = 0; bi < 38; bi++) {
      var pm = new T.Mesh(puffGeom, puffMat);
      pm.visible = false;
      scene.add(pm);
      burstPool.push({ mesh: pm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    var burstCursor = 0;

    function spawnSnowBurst(x, y, z, count) {
      var n = count || 12;
      for (var i = 0; i < n; i++) {
        var b = burstPool[burstCursor];
        burstCursor = (burstCursor + 1) % burstPool.length;
        var ang = Math.random() * Math.PI * 2;
        var spd = 0.7 + Math.random() * 1.9;
        b.mesh.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.4);
        b.vx = Math.cos(ang) * spd;
        b.vy = 1.4 + Math.random() * 2.2;
        b.vz = Math.sin(ang) * spd;
        b.life = 0.001;
        b.maxLife = 0.55 + Math.random() * 0.35;
        b.mesh.visible = true;
      }
    }

    // Gentle 3D Falling Snowflakes System
    var snowPositions = new Float32Array(SNOW_FLAKES * 3);
    for (var si = 0; si < SNOW_FLAKES; si++) {
      snowPositions[si * 3] = (Math.random() - 0.5) * 34;
      snowPositions[si * 3 + 1] = Math.random() * 14;
      snowPositions[si * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    var snowFlakeGeom = new T.BufferGeometry();
    snowFlakeGeom.setAttribute("position", new T.BufferAttribute(snowPositions, 3));
    var snowFlakeMat = new T.PointsMaterial({
      color: 0xffffff,
      size: isLowPower ? 3.5 : 4.5,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.0,
    });
    var snowPoints = new T.Points(snowFlakeGeom, snowFlakeMat);
    snowPoints.frustumCulled = false;
    scene.add(snowPoints);

    // Destination Soft Tap Ring on Snow
    var ringMarkerGeom = new T.RingGeometry(0.24, 0.34, 24);
    ringMarkerGeom.rotateX(-Math.PI * 0.5);
    var ringMarkerMat = new T.MeshBasicMaterial({
      color: 0x5c7c9e,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.0,
    });
    var tapMarker = new T.Mesh(ringMarkerGeom, ringMarkerMat);
    scene.add(tapMarker);

    // Warm Cabin + Smoke Ribbon + Winter Ranger
    var cabinYaw = -0.58;
    var cabin = LC.stylizeHierarchy(cloneAsset(assets.world.WarmCabin), 0.036);
    cabin.rotation.y = cabinYaw;
    cabin.position.set(0, groundHeight(0, 0), 0);
    scene.add(cabin);

    var cabinDoorPivot = cabin.getObjectByName("CabinDoorPivot");
    var cabinWinGlow = cabin.getObjectByName("CabinWindowGlow");
    var chimneyTip = cabin.getObjectByName("ChimneyTip");
    var chimneyWorldPos = new T.Vector3();
    var doorFrontWorld = new T.Vector3(0, 0, 2.55).applyAxisAngle(new T.Vector3(0, 1, 0), cabinYaw);
    LC.uniforms.uCabinPos.value.set(0, 0, 0);

    var smoke = LC.createSmokeSystem();
    scene.add(smoke.group);

    // Hero Ranger + carried firewood prop on backpack
    var rangerObj = LC.stylizeHierarchy(cloneAsset(assets.chars.WinterRanger), 0.028);
    scene.add(rangerObj);
    var rangerRig = bindCharacterRig(rangerObj);
    var carriedWoodMesh = LC.stylizeHierarchy(cloneAsset(assets.world.WoodBundle), 0.020);
    carriedWoodMesh.scale.set(0.55, 0.55, 0.55);
    carriedWoodMesh.visible = false;
    if (rangerRig.woodCarry) {
      rangerRig.woodCarry.add(carriedWoodMesh);
    } else {
      rangerObj.add(carriedWoodMesh);
      carriedWoodMesh.position.set(0, 0.85, -0.24);
    }

    var clueOuterRingGeom = new T.RingGeometry(0.56, 0.70, 28);
    clueOuterRingGeom.rotateX(-Math.PI * 0.5);
    var clueInnerRingGeom = new T.RingGeometry(0.34, 0.39, 24);
    clueInnerRingGeom.rotateX(-Math.PI * 0.5);

    var dayBgColor = new T.Color(0xf4f5f8);
    var duskBgColor = new T.Color(0xd5d2e3);
    var workBgColor = new T.Color();

    // Runtime Level State
    var state = {
      level: null,
      mode: "mission", // "mission" | "yard" | "hide_setup" | "hide_seek"
      time: 0,
      paused: false,
      completed: false,
      doorAngle: 0,
      targetDoorAngle: 0,
      hearthLevel: 1.0,
      carriedWood: 0,
      currentDusk: 0.0,
      targetDusk: 0.0,
      windVec: new T.Vector2(0.88, -0.25),
      camFocus: new T.Vector3(0, 0, 2.5),
      ranger: {
        x: doorFrontWorld.x,
        z: doorFrontWorld.z,
        yaw: 0.2,
        speed: 0,
        phase: 0,
        stepDist: 0,
        stepSide: 1,
        targetX: null,
        targetZ: null,
        dragDirX: 0,
        dragDirZ: 0,
        dragging: false,
      },
      breadcrumb: [], // trail history for rescued animals to follow smoothly!
      animals: [],
      woods: [],
      lanterns: [],
      decoys: [],
      oldSpots: [],
      clues: [],
      yardPlots: [],
      homesteadBuilt: [],
      solsticeActive: false,
      obstacles: [],
      shakingTrees: [],
      hider: null,
      hidePuzzle: null,
      seekStartTime: 0,
      decoysChecked: 0,
    };

    var pineBatches = {};

    function stampTrailAlongWaypoints(trackName, speciesMeta, waypoints, opts) {
      var o = opts || {};
      var baseStride = (speciesMeta ? speciesMeta.stride : 0.62) * (o.strideMult || 1.0);
      var lateral = speciesMeta ? speciesMeta.lateral : 0.0;
      var snowCover = o.snowCover || 0.0;
      var stopMargin = typeof o.stopMargin === "number" ? o.stopMargin : 0.78;
      var sprintFromSeg = typeof o.sprintFromSeg === "number" ? o.sprintFromSeg : -1;
      var stepIdx = 0;
      var carry = 0;
      var lastPt = waypoints[waypoints.length - 1];
      for (var i = 0; i < waypoints.length - 1; i++) {
        var ax = waypoints[i][0], az = waypoints[i][1];
        var bx = waypoints[i + 1][0], bz = waypoints[i + 1][1];
        var segSprint = (sprintFromSeg >= 0 && i >= sprintFromSeg) || !!waypoints[i][2] || !!waypoints[i + 1][2];
        var stride = segSprint ? baseStride * 1.86 : baseStride;
        var pScale = (o.scale || 1.06) * (segSprint ? 1.10 : 1.0);
        var dx = bx - ax, dz = bz - az;
        var segLen = Math.hypot(dx, dz);
        if (segLen < 0.01) continue;
        var ux = dx / segLen, uz = dz / segLen;
        var px = -uz, pz = ux;
        var yaw = Math.atan2(ux, uz) + Math.PI;
        var d = carry;
        while (d <= segLen) {
          var side = stepIdx % 2 === 0 ? -1 : 1;
          var latSpread = segSprint ? lateral * 1.35 : lateral;
          var fx = ax + ux * d + px * side * latSpread;
          var fz = az + uz * d + pz * side * latSpread;
          var distEnd = Math.hypot(fx - lastPt[0], fz - lastPt[1]);
          if (distEnd > stopMargin) {
            addFootprint(trackName, fx, fz, yaw, pScale, true, snowCover);
          }
          stepIdx++;
          d += stride;
        }
        carry = Math.min(stride * 0.85, Math.max(0, d - segLen));
      }
    }

    function buildCoverPropForAnimal(coverKind, hx, hy, hz) {
      var hideProp = null;
      var animalOffset = { x: 0, y: 0, z: 0, yaw: 0.35 };
      if (coverKind === "rock") {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.CragRockA), 0.030);
        hideProp.position.set(hx - 0.35, hy - 0.05, hz + 0.28);
        hideProp.rotation.y = 0.5;
        animalOffset = { x: 0.32, y: 0, z: -0.22, yaw: 0.65 };
      } else if (coverKind === "log") {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.FallenLog), 0.030);
        hideProp.position.set(hx, hy, hz + 0.18);
        hideProp.rotation.y = 0.35;
        animalOffset = { x: 0.45, y: 0, z: -0.18, yaw: -1.1 };
      } else if (coverKind === "mound") {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.SnowMound), 0.030);
        hideProp.position.set(hx, hy, hz);
        animalOffset = { x: 0.0, y: 0.08, z: 0.05, yaw: 0.2 };
      } else if (coverKind === "pine") {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.SnowPineTall), 0.032);
        hideProp.position.set(hx, hy, hz);
        for (var c = 0; c < 2; c++) {
          var cone = LC.stylizeHierarchy(cloneAsset(assets.world.PineConeProp), 0.020);
          cone.position.set(hx - 0.55 + c * 0.9, groundHeight(hx, hz + 0.7), hz + 0.75);
          cone.scale.setScalar(1.35);
          levelGroup.add(cone);
        }
        animalOffset = { x: 0.48, y: 0.78, z: 0.58, yaw: 0.4 };
      } else if (coverKind === "mound_root") {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.SnowMound), 0.028);
        hideProp.scale.set(0.88, 0.75, 0.88);
        hideProp.position.set(hx - 0.22, hy, hz + 0.15);
        animalOffset = { x: 0.35, y: 0, z: -0.12, yaw: 2.5 };
      } else {
        hideProp = LC.stylizeHierarchy(cloneAsset(assets.world.TreeStump), 0.028);
        hideProp.position.set(hx - 0.32, hy, hz - 0.15);
        animalOffset = { x: 0.32, y: 0, z: 0.22, yaw: -0.35 };
      }
      if (hideProp) levelGroup.add(hideProp);
      return { hideProp: hideProp, animalOffset: animalOffset };
    }

    // Spawn a newly attracted visitor's 3D footprint trail + hiding spot at the edge of the Cabin Yard!
    function spawnYardVisitorEvent(buildingDef) {
      if (!buildingDef || !buildingDef.visitor) return null;
      var exists = state.animals.some(function (a) {
        return a.meta.id === buildingDef.visitor;
      });
      if (exists) return null;

      var meta = Catalog.byId(buildingDef.visitor);
      stampTrailAlongWaypoints(meta.trackName, meta, buildingDef.visitorWaypoints, {
        snowCover: 0.0,
        stopMargin: 0.72,
      });

      var hx = buildingDef.visitorHidePos[0];
      var hz = buildingDef.visitorHidePos[1];
      var hy = groundHeight(hx, hz);
      var coverKind = meta.hideType || "stump";
      var builtCover = buildCoverPropForAnimal(coverKind, hx, hy, hz);

      var aObj = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
      aObj.scale.setScalar(meta.scale);
      aObj.position.set(hx + builtCover.animalOffset.x, hy + builtCover.animalOffset.y, hz + builtCover.animalOffset.z);
      aObj.rotation.y = builtCover.animalOffset.yaw;
      levelGroup.add(aObj);

      var entry = {
        index: state.animals.length,
        meta: meta,
        coverKind: coverKind,
        isYardVisitor: true,
        homeX: buildingDef.pos[0],
        homeZ: buildingDef.pos[1] + 1.1,
        mesh: aObj,
        rig: bindCharacterRig(aObj),
        spotX: hx,
        spotZ: hz,
        x: hx + builtCover.animalOffset.x,
        y: hy + builtCover.animalOffset.y,
        z: hz + builtCover.animalOffset.z,
        yaw: builtCover.animalOffset.yaw,
        phase: state.animals.length * 1.4,
        stepDist: 0,
        state: "hiding",
        wanderTimer: 2.5,
        goalX: buildingDef.pos[0],
        goalZ: buildingDef.pos[1] + 1.1,
        timer: 0,
        hideProp: builtCover.hideProp,
        orderInLine: -1,
      };
      state.animals.push(entry);
      return meta;
    }

    function populateYardPlotVisual(plot, isBuilt) {
      while (plot.group.children.length > 0) {
        plot.group.remove(plot.group.children[0]);
      }
      plot.ring = null;
      if (isBuilt) {
        var modelName = plot.def.modelName;
        if (assets.world[modelName]) {
          var bm = LC.stylizeHierarchy(cloneAsset(assets.world[modelName]), 0.028);
          plot.group.add(bm);
        }
      } else {
        if (assets.world.YardBuildStake) {
          var sm = LC.stylizeHierarchy(cloneAsset(assets.world.YardBuildStake), 0.024);
          plot.group.add(sm);
        }
        var ringMat = new T.MeshBasicMaterial({
          color: 0xd89643,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.78,
        });
        var ringMesh = new T.Mesh(clueOuterRingGeom, ringMat);
        ringMesh.position.y = 0.025;
        ringMesh.scale.setScalar(1.25);
        plot.group.add(ringMesh);
        plot.ring = ringMesh;
      }
    }

    function constructYardBuilding(buildingId) {
      if (state.mode !== "yard") return { ok: false };
      var plot = null;
      for (var i = 0; i < state.yardPlots.length; i++) {
        if (state.yardPlots[i].def.id === buildingId) {
          plot = state.yardPlots[i];
          break;
        }
      }
      if (!plot || plot.built) return { ok: false };

      plot.built = true;
      plot.popTimer = 0.46;
      if (state.homesteadBuilt.indexOf(buildingId) === -1) {
        state.homesteadBuilt.push(buildingId);
      }
      populateYardPlotVisual(plot, true);

      var px = plot.def.pos[0], pz = plot.def.pos[1];
      spawnSnowBurst(px, groundHeight(px, pz) + 0.45, pz, 20);
      chimneyTip.getWorldPosition(chimneyWorldPos);
      smoke.spawnRing(chimneyWorldPos);

      if (plot.def.smokeBoost) {
        state.hearthLevel = Math.max(state.hearthLevel, 1.92);
        setTimeout(function () {
          smoke.spawnRing(chimneyWorldPos);
        }, 220);
      }
      if (Sound) {
        if (Sound.build) Sound.build();
        else Sound.cabinHome();
      }

      var visitorMeta = null;
      if (plot.def.visitor) {
        visitorMeta = spawnYardVisitorEvent(plot.def);
        // If visitor was already unlocked earlier, call it happily over to its brand-new home!
        if (!visitorMeta) {
          state.animals.forEach(function (a) {
            if (a.meta.id === plot.def.visitor && a.state === "yard") {
              a.homeX = px;
              a.homeZ = pz + 1.1;
              a.goalX = px;
              a.goalZ = pz + 1.1;
              a.wanderTimer = 5.0;
            }
          });
        }
      }

      return {
        ok: true,
        def: plot.def,
        spawnedVisitor: visitorMeta,
      };
    }

    function setSolsticeNight(forceActive) {
      if (state.mode !== "yard") return false;
      state.solsticeActive = typeof forceActive === "boolean" ? forceActive : !state.solsticeActive;
      if (state.solsticeActive) {
        state.targetDusk = 0.86;
        state.hearthLevel = 2.35;
        state.animals.forEach(function (a) {
          if (a.state === "following") a.state = "yard";
        });
        state.lanterns.forEach(function (ln) {
          ln.lit = true;
          spawnSnowBurst(ln.x, 1.1, ln.z, 5);
        });
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.spawnRing(chimneyWorldPos);
        setTimeout(function () { smoke.spawnRing(chimneyWorldPos); }, 240);
        setTimeout(function () { smoke.spawnRing(chimneyWorldPos); }, 480);
        if (Sound) {
          if (Sound.festival) Sound.festival();
          else Sound.cabinHome();
        }
      } else {
        state.targetDusk = state.level ? state.level.dusk : 0.10;
        state.hearthLevel = state.homesteadBuilt.indexOf("woodshed") !== -1 ? 1.52 : 1.10;
        if (Sound) Sound.click();
      }
      return state.solsticeActive;
    }

    function loadLevel(levelData, unlockedIds, homesteadCfg) {
      // Clear previous level objects & tracks
      while (levelGroup.children.length > 0) {
        levelGroup.remove(levelGroup.children[0]);
      }
      clearAllTracks();

      if (homesteadCfg && Array.isArray(homesteadCfg.built)) {
        state.homesteadBuilt = homesteadCfg.built.slice();
      }
      var hasWoodshed = state.homesteadBuilt.indexOf("woodshed") !== -1;

      state.level = levelData;
      state.mode = levelData.id === 0 ? "yard" : "mission";
      state.completed = false;
      state.solsticeActive = false;
      state.doorAngle = 0;
      state.targetDoorAngle = 0;
      state.hearthLevel = hasWoodshed ? 1.48 : 1.0;
      state.carriedWood = 0;
      carriedWoodMesh.visible = false;
      rangerObj.visible = true;
      state.hider = null;
      state.hidePuzzle = null;
      state.decoysChecked = 0;
      state.animals = [];
      state.woods = [];
      state.lanterns = [];
      state.decoys = [];
      state.oldSpots = [];
      state.clues = [];
      state.yardPlots = [];
      state.obstacles = [
        // Cabin collision box approximated by two overlapping circles
        { x: -0.9, z: -0.5, r: 2.05 },
        { x: 0.9, z: 0.5, r: 2.05 },
      ];
      state.shakingTrees = [];

      var wlen = Math.hypot(levelData.wind[0], levelData.wind[1]) || 1;
      state.windVec.set(levelData.wind[0] / wlen, levelData.wind[1] / wlen);
      state.currentDusk = levelData.dusk;
      state.targetDusk = levelData.dusk;
      LC.uniforms.uDusk.value = levelData.dusk;
      LC.uniforms.uHearthWarmth.value = state.hearthLevel;

      // Update sky clear color for day vs twilight dusk
      workBgColor.copy(dayBgColor).lerp(duskBgColor, levelData.dusk);
      renderer.setClearColor(workBgColor, 1);

      // Position Ranger on cabin front snow path
      state.ranger.x = doorFrontWorld.x + 0.3;
      state.ranger.z = doorFrontWorld.z + 0.9;
      state.ranger.yaw = 0.15;
      state.ranger.speed = 0;
      state.ranger.targetX = null;
      state.ranger.targetZ = null;
      state.ranger.dragging = false;
      state.breadcrumb = [];
      for (var bi = 0; bi < 80; bi++) {
        state.breadcrumb.push({ x: state.ranger.x, z: state.ranger.z, yaw: state.ranger.yaw });
      }
      rangerObj.position.set(state.ranger.x, groundHeight(state.ranger.x, state.ranger.z), state.ranger.z);
      rangerObj.rotation.y = state.ranger.yaw;
      state.camFocus.set(state.ranger.x * 0.5, 0, state.ranger.z * 0.5);

      // Batch background SnowPines via InstancedMesh (3 pine types -> 6 total draw calls!)
      var groupedPines = { SnowPineTall: [], SnowPineMid: [], SnowPineSmall: [] };
      levelData.trees.forEach(function (t) {
        groupedPines[t.type].push(t);
        state.obstacles.push({ x: t.x, z: t.z, r: t.radius * 0.72, isTree: true });
      });

      Object.keys(groupedPines).forEach(function (pType) {
        var list = groupedPines[pType];
        if (!list.length) return;
        var batch = createMultiPrimitiveInstancer(assets.world[pType], list.length, 0.032, true, false);
        for (var i = 0; i < list.length; i++) {
          var t = list[i];
          dummy.position.set(t.x, groundHeight(t.x, t.z), t.z);
          dummy.rotation.set(0, t.rot, 0);
          dummy.scale.set(t.scale, t.scale, t.scale);
          dummy.updateMatrix();
          batch.setAt(i, dummy.matrix);
        }
        batch.commit(list.length);
        levelGroup.add(batch.group);
        pineBatches[pType] = batch;
      });

      // Rocks
      levelData.rocks.forEach(function (rk) {
        var rockMesh = LC.stylizeHierarchy(cloneAsset(assets.world[rk.type]), 0.032);
        rockMesh.position.set(rk.x, groundHeight(rk.x, rk.z) - 0.05, rk.z);
        rockMesh.rotation.y = rk.rot;
        rockMesh.scale.setScalar(rk.scale);
        levelGroup.add(rockMesh);
        state.obstacles.push({ x: rk.x, z: rk.z, r: rk.radius * 0.78 });
      });

      // Extra Static Scene Props (e.g. WoodBirdFeeder outside cabin)
      (levelData.extraProps || []).forEach(function (ep) {
        if (!assets.world[ep.type]) return;
        var pm = LC.stylizeHierarchy(cloneAsset(assets.world[ep.type]), 0.026);
        pm.position.set(ep.x, groundHeight(ep.x, ep.z), ep.z);
        pm.rotation.y = ep.rot || 0;
        if (ep.scale) pm.scale.setScalar(ep.scale);
        levelGroup.add(pm);
        if (ep.radius) {
          state.obstacles.push({ x: ep.x, z: ep.z, r: ep.radius });
        }
      });

      // Collectible Firewood Bundles
      levelData.woods.forEach(function (wp) {
        var wm = LC.stylizeHierarchy(cloneAsset(assets.world.WoodBundle), 0.026);
        wm.position.set(wp[0], groundHeight(wp[0], wp[1]), wp[1]);
        wm.rotation.y = (wp[0] * 1.7 + wp[1]) % Math.PI;
        levelGroup.add(wm);
        state.woods.push({ x: wp[0], z: wp[1], mesh: wm, collected: false, respawnTimer: 0 });
      });

      // Trail Lanterns (light up warm circles in dusk levels!)
      levelData.lanterns.forEach(function (lp) {
        var lm = LC.stylizeHierarchy(cloneAsset(assets.world.TrailLantern), 0.026);
        lm.position.set(lp[0], groundHeight(lp[0], lp[1]), lp[1]);
        lm.rotation.y = Math.atan2(-lp[0], -lp[1]);
        levelGroup.add(lm);
        state.lanterns.push({ x: lp[0], z: lp[1], mesh: lm, lit: levelData.dusk < 0.5 });
      });

      // Decoy Trails (rolling pine cones or empty snow mounds)
      levelData.decoys.forEach(function (d) {
        stampTrailAlongWaypoints("TrackBoot", { stride: 0.46, lateral: 0.0 }, d.waypoints, { scale: 0.82 });
        var propName = d.kind === "mound" ? "SnowMound" : "PineConeProp";
        var dm = LC.stylizeHierarchy(cloneAsset(assets.world[propName]), 0.026);
        var ex = d.end[0], ez = d.end[1];
        dm.position.set(ex, groundHeight(ex, ez), ez);
        if (d.kind === "cone") dm.scale.setScalar(1.45);
        levelGroup.add(dm);
        state.decoys.push({ kind: d.kind, x: ex, z: ez, mesh: dm, checked: false });
      });

      // Snow-Dusted OLD Animal Trails (yesterday's pale snow-covered tracks leading to abandoned spots!)
      (levelData.oldTrails || []).forEach(function (ot) {
        var oMeta = Catalog.byId(ot.species);
        stampTrailAlongWaypoints(oMeta.trackName, oMeta, ot.waypoints, {
          snowCover: typeof ot.snowCover === "number" ? ot.snowCover : 0.78,
          stopMargin: 0.55,
        });
        var ox = ot.end[0], oz = ot.end[1];
        var propName = ot.prop || "TreeStump";
        var om = null;
        if (assets.world[propName]) {
          om = LC.stylizeHierarchy(cloneAsset(assets.world[propName]), 0.026);
          om.position.set(ox, groundHeight(ox, oz), oz);
          om.rotation.y = ot.rot || 0.4;
          if (propName === "SnowMound") om.scale.set(0.95, 0.55, 0.95);
          levelGroup.add(om);
        }
        state.oldSpots.push({
          species: ot.species,
          x: ox,
          z: oz,
          mesh: om,
          hint: ot.hint || ("这串" + oMeta.name + "脚印已经被新雪盖得浅浅发白啦，是更早留下的旧脚印，去找颜色深的新脚印吧！"),
          checked: false,
        });
      });

      // Interactive 3D Story Theater & Detective Clues
      (levelData.clues || []).forEach(function (cl) {
        var cx = cl.pos[0], cz = cl.pos[1];
        var cy = groundHeight(cx, cz);
        var propMesh = null;
        if (cl.prop && assets.world[cl.prop]) {
          var isFlatStamp = cl.prop.indexOf("Track") === 0;
          propMesh = LC.stylizeHierarchy(cloneAsset(assets.world[cl.prop]), isFlatStamp ? 0 : 0.024);
          propMesh.position.set(cx, cy + (isFlatStamp ? 0.016 : 0), cz);
          propMesh.rotation.y = typeof cl.rot === "number" ? cl.rot : 0.35;
          if (cl.scale) propMesh.scale.setScalar(cl.scale);
          levelGroup.add(propMesh);
        }
        var ringGroup = new T.Group();
        var outerMat = new T.MeshBasicMaterial({
          color: 0xd89643,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        var innerMat = new T.MeshBasicMaterial({
          color: 0x141920,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.55,
        });
        ringGroup.add(new T.Mesh(clueOuterRingGeom, outerMat));
        ringGroup.add(new T.Mesh(clueInnerRingGeom, innerMat));
        ringGroup.position.set(cx, cy + 0.026, cz);
        levelGroup.add(ringGroup);

        state.clues.push({
          id: cl.id,
          x: cx,
          z: cz,
          title: cl.title,
          detail: cl.detail,
          icon: cl.icon || "🔍",
          mesh: propMesh,
          ring: ringGroup,
          outerMat: outerMat,
          innerMat: innerMat,
          found: false,
        });
      });

      // Cabin Yard Homestead Mode (level 0): Bird Feeder + 4 Buildable Plots + Rescued & Attracted Visitor Animals!
      if (levelData.id === 0) {
        if (assets.world.WoodBirdFeeder) {
          var feeder = LC.stylizeHierarchy(cloneAsset(assets.world.WoodBirdFeeder), 0.026);
          feeder.position.set(2.85, groundHeight(2.85, 2.35), 2.35);
          feeder.rotation.y = -0.45;
          levelGroup.add(feeder);
          state.obstacles.push({ x: 2.85, z: 2.35, r: 0.48 });
        }

        // Spawn the 4 Homestead Building Plots
        var yardDefs = Catalog.YARD_BUILDINGS || [];
        yardDefs.forEach(function (bDef) {
          var px = bDef.pos[0], pz = bDef.pos[1];
          var isBuilt = state.homesteadBuilt.indexOf(bDef.id) !== -1;
          var pGroup = new T.Group();
          pGroup.position.set(px, groundHeight(px, pz), pz);
          pGroup.rotation.y = bDef.rot || 0;
          levelGroup.add(pGroup);

          var plotObj = {
            def: bDef,
            group: pGroup,
            built: isBuilt,
            ring: null,
            popTimer: 0,
          };
          populateYardPlotVisual(plotObj, isBuilt);
          state.yardPlots.push(plotObj);
          state.obstacles.push({ x: px, z: pz, r: bDef.radius || 0.85 });
        });

        var metSet = (unlockedIds && unlockedIds.length ? unlockedIds : ["fawn", "fox", "hare", "squirrel", "boar", "bird"]);
        metSet.forEach(function (spId, idx) {
          var meta = Catalog.byId(spId);
          var homeB = meta.yardStructure ? Catalog.buildingById(meta.yardStructure) : null;
          var hasHomeB = homeB && state.homesteadBuilt.indexOf(homeB.id) !== -1;
          var ang = (idx / Math.max(1, metSet.length)) * Math.PI * 2 + 0.5;
          var ax = hasHomeB ? homeB.pos[0] + 0.4 : Math.cos(ang) * 4.4;
          var az = hasHomeB ? homeB.pos[1] + 1.2 : Math.sin(ang) * 4.4 + 1.4;
          var aObj = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
          aObj.scale.setScalar(meta.scale);
          aObj.position.set(ax, groundHeight(ax, az), az);
          levelGroup.add(aObj);
          state.animals.push({
            meta: meta,
            mesh: aObj,
            rig: bindCharacterRig(aObj),
            homeX: hasHomeB ? homeB.pos[0] : 0,
            homeZ: hasHomeB ? homeB.pos[1] + 1.1 : 1.5,
            x: ax,
            z: az,
            yaw: ang + Math.PI,
            phase: idx * 1.3,
            stepDist: 0,
            state: "yard",
            wanderTimer: 1.0 + idx * 0.8,
            goalX: ax,
            goalZ: az,
            hideProp: null,
            bounce: 0,
          });
        });

        // If any visitor-attracting building is ALREADY built, but its visitor hasn't been found yet, stamp its tracks!
        yardDefs.forEach(function (bDef) {
          if (bDef.visitor && state.homesteadBuilt.indexOf(bDef.id) !== -1 && metSet.indexOf(bDef.visitor) === -1) {
            spawnYardVisitorEvent(bDef);
          }
        });
        return;
      }

      // Mission Target Animals + Their Hiding Spots + Authentic Snow Footprint Trails!
      levelData.targets.forEach(function (tgt, idx) {
        var meta = Catalog.byId(tgt.species);
        stampTrailAlongWaypoints(meta.trackName, meta, tgt.waypoints, {
          sprintFromSeg: typeof tgt.sprintFromSeg === "number" ? tgt.sprintFromSeg : -1,
          strideMult: tgt.strideMult || 1.0,
        });

        var hx = tgt.pos[0];
        var hz = tgt.pos[1];
        var hy = groundHeight(hx, hz);

        var coverKind = tgt.coverKind || meta.hideType;
        var builtCover = buildCoverPropForAnimal(coverKind, hx, hy, hz);
        var hideProp = builtCover.hideProp;
        var animalOffset = builtCover.animalOffset;

        var aObj = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
        aObj.scale.setScalar(meta.scale);
        aObj.position.set(hx + animalOffset.x, hy + animalOffset.y, hz + animalOffset.z);
        aObj.rotation.y = animalOffset.yaw;
        levelGroup.add(aObj);

        state.animals.push({
          index: idx,
          meta: meta,
          coverKind: coverKind,
          mesh: aObj,
          rig: bindCharacterRig(aObj),
          spotX: hx,
          spotZ: hz,
          x: hx + animalOffset.x,
          y: hy + animalOffset.y,
          z: hz + animalOffset.z,
          yaw: animalOffset.yaw,
          phase: idx * 1.9,
          stepDist: 0,
          state: "hiding", // "hiding" -> "celebrate" -> "following" -> "home"
          timer: 0,
          hideProp: hideProp,
          orderInLine: -1,
        });
      });
    }

    // ==================== 2-Phase Parent-Child Hide & Seek 3D Engine ====================
    function startHideSetup(arenaLevel, options) {
      var opts = options || {};
      loadLevel(arenaLevel);
      state.mode = "hide_setup";
      rangerObj.visible = false;

      var meta = Catalog.byId(opts.species || "fox");
      var hMesh = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
      hMesh.scale.setScalar(meta.scale);
      var startX = doorFrontWorld.x + 0.4;
      var startZ = doorFrontWorld.z + 1.1;
      state.ranger.x = startX;
      state.ranger.z = startZ;
      state.ranger.yaw = 0.2;
      state.ranger.stepDist = 0;
      hMesh.position.set(startX, groundHeight(startX, startZ), startZ);
      hMesh.rotation.y = state.ranger.yaw;
      levelGroup.add(hMesh);

      var defaultCover = meta.hideType === "log" ? "log" : meta.hideType === "stump" ? "stump" : "mound";
      state.hider = {
        meta: meta,
        mesh: hMesh,
        rig: bindCharacterRig(hMesh),
        sprinting: false,
        coverKind: defaultCover,
        points: [[Number(startX.toFixed(2)), Number(startZ.toFixed(2)), 0]],
        decoys: [],
      };
    }

    function setHiderSprint(nextSprint) {
      if (!state.hider) return false;
      state.hider.sprinting = typeof nextSprint === "boolean" ? nextSprint : !state.hider.sprinting;
      return state.hider.sprinting;
    }

    function cycleHiderCover() {
      if (!state.hider) return "mound";
      var order = ["mound", "log", "stump"];
      var idx = (order.indexOf(state.hider.coverKind) + 1) % order.length;
      state.hider.coverKind = order[idx];
      return state.hider.coverKind;
    }

    function stampHideDecoyBranch(meta, dec) {
      var midX = (dec.x + dec.endX) * 0.5 + (dec.endZ - dec.z) * 0.22;
      var midZ = (dec.z + dec.endZ) * 0.5 - (dec.endX - dec.x) * 0.22;
      var wps = [[dec.x, dec.z], [midX, midZ], [dec.endX, dec.endZ]];
      if (dec.kind === 0) {
        // Pale snow-dusted fake animal footprints leading to an empty snow mound!
        stampTrailAlongWaypoints(meta.trackName, meta, wps, { snowCover: 0.78, stopMargin: 0.55 });
        var dm0 = LC.stylizeHierarchy(cloneAsset(assets.world.SnowMound), 0.026);
        dm0.position.set(dec.endX, groundHeight(dec.endX, dec.endZ), dec.endZ);
        dm0.scale.set(0.92, 0.58, 0.92);
        levelGroup.add(dm0);
        state.decoys.push({ kind: "old_mound", x: dec.endX, z: dec.endZ, mesh: dm0, checked: false });
      } else {
        // Rolling pinecone pits leading to a fallen pinecone!
        stampTrailAlongWaypoints("TrackBoot", { stride: 0.46, lateral: 0.0 }, wps, { scale: 0.78, stopMargin: 0.45 });
        var dm1 = LC.stylizeHierarchy(cloneAsset(assets.world.PineConeProp), 0.024);
        dm1.position.set(dec.endX, groundHeight(dec.endX, dec.endZ), dec.endZ);
        dm1.scale.setScalar(1.45);
        levelGroup.add(dm1);
        state.decoys.push({ kind: "cone", x: dec.endX, z: dec.endZ, mesh: dm1, checked: false });
      }
    }

    function spawnHiderDecoy() {
      if (state.mode !== "hide_setup" || !state.hider) return { ok: false, count: 0 };
      if (state.hider.decoys.length >= 3) {
        return { ok: false, reason: "已经布置了 3 条迷惑假岔路啦，快找地方藏起来吧！", count: 3 };
      }
      var r = state.ranger;
      var idx = state.hider.decoys.length;
      var turn = idx % 2 === 0 ? 1.12 : -1.12;
      var ang = r.yaw + turn;
      var len = 5.8 + (idx % 2) * 1.1;
      var R = (state.level ? state.level.radius : 21) - 1.5;
      var ex = clamp(r.x + Math.sin(ang) * len, -R, R);
      var ez = clamp(r.z + Math.cos(ang) * len, -R, R);
      if (Math.hypot(ex, ez - 0.8) < 4.5) {
        ex = clamp(r.x - Math.sin(ang) * len, -R, R);
        ez = clamp(r.z - Math.cos(ang) * len, -R, R);
      }
      var dec = {
        x: Number(r.x.toFixed(2)),
        z: Number(r.z.toFixed(2)),
        endX: Number(ex.toFixed(2)),
        endZ: Number(ez.toFixed(2)),
        kind: idx % 2, // 0 = old snow-dusted trail + mound, 1 = rolling pinecone trail
      };
      state.hider.decoys.push(dec);
      stampHideDecoyBranch(state.hider.meta, dec);
      spawnSnowBurst(r.x, 0.28, r.z, 10);
      if (Sound) Sound.shake();
      return { ok: true, count: state.hider.decoys.length, kind: dec.kind };
    }

    function finishHiding() {
      if (state.mode !== "hide_setup" || !state.hider) return { ok: false, reason: "当前不在藏踪模式" };
      var r = state.ranger;
      if (Math.hypot(r.x, r.z - 1.2) < 5.2 || state.hider.points.length < 3) {
        return { ok: false, reason: "离暖木屋太近啦，再往松林深处多踩几步脚印藏起来吧！" };
      }
      var pts = state.hider.points.slice();
      var last = pts[pts.length - 1];
      if (!last || Math.hypot(r.x - last[0], r.z - last[1]) > 0.15) {
        pts.push([Number(r.x.toFixed(2)), Number(r.z.toFixed(2)), state.hider.sprinting ? 1 : 0]);
      }
      var puzzle = {
        seed: state.level.hideSeed || 2026,
        weather: state.level.hideWeather || 0,
        species: state.hider.meta.id,
        coverKind: state.hider.coverKind || "mound",
        hideX: Number(r.x.toFixed(2)),
        hideZ: Number(r.z.toFixed(2)),
        points: pts,
        decoys: state.hider.decoys.slice(),
      };
      return { ok: true, puzzle: puzzle };
    }

    function startHideSeek(arenaLevel, puzzle) {
      loadLevel(arenaLevel);
      state.mode = "hide_seek";
      state.hidePuzzle = puzzle;
      state.seekStartTime = state.time;
      state.decoysChecked = 0;

      var meta = Catalog.byId(puzzle.species || "fox");
      // Replay exact recorded trail (with normal vs sprint stride segments!)
      if (puzzle.points && puzzle.points.length >= 2) {
        stampTrailAlongWaypoints(meta.trackName, meta, puzzle.points, {
          snowCover: 0.0,
          stopMargin: 0.75,
        });
      }
      // Replay hider's fake decoy branches
      (puzzle.decoys || []).forEach(function (dec) {
        stampHideDecoyBranch(meta, dec);
      });

      // Place hiding spot cover & tuck animal completely inside so far-zoom doesn't spoil its location!
      var hx = puzzle.hideX;
      var hz = puzzle.hideZ;
      var hy = groundHeight(hx, hz);
      var coverKind = puzzle.coverKind || "mound";
      var built = buildCoverPropForAnimal(coverKind, hx, hy, hz);

      var aObj = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
      aObj.scale.setScalar(meta.scale);
      aObj.position.set(hx + built.animalOffset.x, hy + built.animalOffset.y, hz + built.animalOffset.z);
      aObj.rotation.y = built.animalOffset.yaw;
      aObj.visible = false; // stays hidden under snow mound / hollow log until Seeker finds it!
      levelGroup.add(aObj);

      state.animals.push({
        index: 0,
        meta: meta,
        coverKind: coverKind,
        tuckedHidden: true,
        mesh: aObj,
        rig: bindCharacterRig(aObj),
        spotX: hx,
        spotZ: hz,
        x: hx + built.animalOffset.x,
        y: hy + built.animalOffset.y,
        z: hz + built.animalOffset.z,
        yaw: built.animalOffset.yaw,
        phase: 0.5,
        stepDist: 0,
        state: "hiding",
        timer: 0,
        hideProp: built.hideProp,
        orderInLine: -1,
      });
    }

    // Raycasting from screen pointer onto ground plane y = 0
    var raycaster = new T.Raycaster();
    var ndc = new T.Vector2();
    var hitPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
    var hitVec = new T.Vector3();

    function screenToGround(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      var hit = raycaster.ray.intersectPlane(hitPlane, hitVec);
      return hit ? { x: hit.x, z: hit.z } : null;
    }

    function inspectClue(cl) {
      if (cl.found) return;
      cl.found = true;
      cl.outerMat.color.setHex(0x3a7554);
      cl.outerMat.opacity = 0.42;
      cl.innerMat.opacity = 0.25;
      spawnSnowBurst(cl.x, groundHeight(cl.x, cl.z) + 0.25, cl.z, 10);
      if (Sound) {
        if (Sound.clue) Sound.clue();
        else Sound.wood();
      }
      if (callbacks && callbacks.onClueFound) {
        callbacks.onClueFound(cl, state.clues);
      }
    }

    function rescueAnimal(a) {
      if (a.state !== "hiding") return;
      a.state = "celebrate";
      a.mesh.visible = true;
      a.timer = 0.65;
      var rescuedSoFar = state.animals.filter(function (x) {
        return x.state === "following" || x.state === "celebrate";
      }).length;
      a.orderInLine = rescuedSoFar;

      spawnSnowBurst(a.spotX, groundHeight(a.spotX, a.spotZ) + 0.35, a.spotZ, 16);
      if (a.hideProp) {
        state.shakingTrees.push({ obj: a.hideProp, timer: 0.55, baseRot: a.hideProp.rotation.z });
        if ((a.coverKind || a.meta.hideType) === "mound") {
          a.hideProp.scale.set(1.05, 0.42, 1.05);
        }
      }
      if (Sound) {
        Sound.shake();
        Sound.animal(a.meta.soundType);
      }
      if (callbacks && callbacks.onRescue) {
        callbacks.onRescue(a.meta, state.animals);
      }
    }

    function handleTapAt(wx, wz) {
      if (!state.level || state.completed) return;
      // In Yard mode, tapping cabin stokes smoke rings, tapping plots builds/interacts, tapping animals toggles follow!
      if (state.mode === "yard") {
        if (Math.hypot(wx, wz) < 2.9) {
          chimneyTip.getWorldPosition(chimneyWorldPos);
          smoke.spawnRing(chimneyWorldPos);
          state.hearthLevel = Math.min(2.4, state.hearthLevel + 0.25);
          if (Sound) Sound.puff();
          if (callbacks && callbacks.onHint) callbacks.onHint("给暖木屋添了一把柴，烟囱吐出圆圆的烟圈啦！");
          return;
        }
        if (Math.hypot(wx - 2.85, wz - 2.35) < 1.35) {
          spawnSnowBurst(2.85, 1.15, 2.35, 10);
          state.animals.forEach(function (ya, idx) {
            if (ya.state === "yard") {
              var ang = (idx / Math.max(1, state.animals.length)) * Math.PI * 2;
              ya.goalX = 2.85 + Math.cos(ang) * 1.5;
              ya.goalZ = 2.35 + Math.sin(ang) * 1.5;
              ya.wanderTimer = 4.5;
            }
          });
          if (Sound) Sound.wood();
          if (callbacks && callbacks.onHint) callbacks.onHint("往木屋喂鸟台撒了一把松子，小动物们围过来吃点心啦！");
          return;
        }
        for (var pi2 = 0; pi2 < state.yardPlots.length; pi2++) {
          var yp = state.yardPlots[pi2];
          var px = yp.def.pos[0], pz = yp.def.pos[1];
          if (Math.hypot(wx - px, wz - pz) < (yp.def.radius || 0.9) + 0.85) {
            if (!yp.built) {
              if (callbacks && callbacks.onTapYardPlot) {
                callbacks.onTapYardPlot(yp.def);
              }
              return;
            } else {
              spawnSnowBurst(px, 0.8, pz, 10);
              if (yp.def.unlocksSolstice && callbacks && callbacks.onToggleSolstice) {
                callbacks.onToggleSolstice();
                return;
              }
              if (yp.def.visitor) {
                var vMeta = Catalog.byId(yp.def.visitor);
                var resident = null;
                for (var ri = 0; ri < state.animals.length; ri++) {
                  if (state.animals[ri].meta.id === yp.def.visitor) resident = state.animals[ri];
                }
                if (resident && resident.state === "hiding") {
                  if (Sound) Sound.clue();
                  if (callbacks && callbacks.onHint) {
                    callbacks.onHint("快看！「" + yp.def.name + "」旁有一串新鲜的" + vMeta.trackTitle + "，顺着脚印去林间迎接" + vMeta.name + "吧！");
                  }
                } else if (resident) {
                  resident.state = "yard";
                  resident.goalX = px + 0.3;
                  resident.goalZ = pz + 1.1;
                  resident.wanderTimer = 5.0;
                  if (Sound) Sound.animal(vMeta.soundType);
                  if (callbacks && callbacks.onHint) {
                    callbacks.onHint(vMeta.name + "特别喜欢你搭的「" + yp.def.name + "」，正跑过来玩耍呢！");
                  }
                }
                return;
              }
            }
          }
        }
        for (var yi = 0; yi < state.animals.length; yi++) {
          var ya = state.animals[yi];
          if (ya.state !== "hiding" && Math.hypot(wx - ya.x, wz - ya.z) < 1.55) {
            ya.state = ya.state === "following" ? "yard" : "following";
            ya.orderInLine = yi + 1;
            spawnSnowBurst(ya.x, 0.3, ya.z, 10);
            if (Sound) Sound.animal(ya.meta.soundType);
            if (callbacks && callbacks.onHint) {
              callbacks.onHint(ya.meta.name + (ya.state === "following" ? "开心地跟在你身后啦！" : "去雪院里自由玩耍啦！"));
            }
            return;
          }
        }
      }

      if (state.mode !== "hide_setup") {
        // Tapping near an unfound clue when Ranger is close (< 3.5m) inspects it directly
        for (var ci = 0; ci < state.clues.length; ci++) {
          var cl = state.clues[ci];
          if (!cl.found && Math.hypot(wx - cl.x, wz - cl.z) < 1.65) {
            if (Math.hypot(state.ranger.x - cl.x, state.ranger.z - cl.z) < 3.5) {
              inspectClue(cl);
              return;
            }
          }
        }

        // If tapping near a hiding animal and Ranger is reasonably close (< 3.6m), trigger rescue directly; else walk right to it!
        for (var i = 0; i < state.animals.length; i++) {
          var a = state.animals[i];
          if (a.state === "hiding" && Math.hypot(wx - a.spotX, wz - a.spotZ) < 1.85) {
            if (Math.hypot(state.ranger.x - a.spotX, state.ranger.z - a.spotZ) < 3.5) {
              rescueAnimal(a);
              return;
            }
          }
        }
      }

      var R = state.level.radius + 1.0;
      var d = Math.hypot(wx, wz);
      if (d > R) {
        wx = (wx / d) * R;
        wz = (wz / d) * R;
      }
      state.ranger.targetX = wx;
      state.ranger.targetZ = wz;
      tapMarker.position.set(wx, groundHeight(wx, wz) + 0.03, wz);
      ringMarkerMat.opacity = 0.72;
    }

    function setMoveVector(dx, dz, active) {
      state.ranger.dragging = !!active;
      state.ranger.dragDirX = dx;
      state.ranger.dragDirZ = dz;
      if (active) {
        state.ranger.targetX = null;
        state.ranger.targetZ = null;
      }
    }

    function resize() {
      var rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: root.innerWidth, height: root.innerHeight };
      var w = Math.max(320, Math.floor(rect.width));
      var h = Math.max(240, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      var aspect = w / h;
      // On narrow portrait mobile screens, widen zoom slightly so horizontal view stays generous
      var portraitBoost = aspect < 0.85 ? (0.85 / Math.max(0.48, aspect)) * 0.78 : 1.0;
      var v = zoomView * Math.max(1.0, portraitBoost);
      camera.left = -v * aspect;
      camera.right = v * aspect;
      camera.top = v;
      camera.bottom = -v;
      camera.updateProjectionMatrix();
    }

    function toggleFarView(forceState) {
      farMode = typeof forceState === "boolean" ? forceState : !farMode;
      targetZoom = farMode ? 17.6 : 11.2;
      return farMode;
    }

    function resolveCollisions(nx, nz) {
      var R = state.level ? state.level.radius + 0.8 : 20;
      var dist0 = Math.hypot(nx, nz);
      if (dist0 > R) {
        nx = (nx / dist0) * R;
        nz = (nz / dist0) * R;
      }
      for (var i = 0; i < state.obstacles.length; i++) {
        var ob = state.obstacles[i];
        var dx = nx - ob.x;
        var dz = nz - ob.z;
        var minR = ob.r + 0.36;
        var d2 = dx * dx + dz * dz;
        if (d2 < minR * minR && d2 > 1e-6) {
          var d = Math.sqrt(d2);
          nx = ob.x + (dx / d) * minR;
          nz = ob.z + (dz / d) * minR;
        }
      }
      return { x: nx, z: nz };
    }

    function update(dt, keysVec) {
      if (!state.level) return;
      state.time += dt;
      LC.uniforms.uTime.value = state.time;

      // Smooth dusk / Winter Solstice twilight transition
      if (Math.abs(state.currentDusk - state.targetDusk) > 0.002) {
        state.currentDusk += (state.targetDusk - state.currentDusk) * Math.min(1, dt * 2.6);
        LC.uniforms.uDusk.value = state.currentDusk;
        workBgColor.copy(dayBgColor).lerp(duskBgColor, state.currentDusk);
        renderer.setClearColor(workBgColor, 1);
      }

      // Yard Homestead Plot Ring Pulse & Construction Elastic Pop
      for (var ypi = 0; ypi < state.yardPlots.length; ypi++) {
        var ypl = state.yardPlots[ypi];
        if (ypl.ring) {
          var rsc = 1.22 + 0.09 * Math.sin(state.time * 3.4 + ypi);
          ypl.ring.scale.set(rsc, 1, rsc);
        }
        if (ypl.popTimer > 0) {
          ypl.popTimer = Math.max(0, ypl.popTimer - dt);
          var pt = 1.0 - ypl.popTimer / 0.46;
          var popScale = pt < 0.7 ? (0.35 + (pt / 0.7) * 0.77) : (1.12 - ((pt - 0.7) / 0.3) * 0.12);
          ypl.group.scale.setScalar(popScale);
        } else {
          ypl.group.scale.setScalar(1.0);
        }
      }

      // Smooth zoom transition
      if (Math.abs(zoomView - targetZoom) > 0.01) {
        zoomView += (targetZoom - zoomView) * Math.min(1, dt * 7.5);
        resize();
      }

      // Tap marker fade
      if (ringMarkerMat.opacity > 0.01) {
        ringMarkerMat.opacity = Math.max(0, ringMarkerMat.opacity - dt * 1.1);
        var ms = 1.0 + (0.72 - ringMarkerMat.opacity) * 0.6;
        tapMarker.scale.set(ms, 1, ms);
      }

      // Cabin door smooth hinge & hearth window pulse
      state.doorAngle += (state.targetDoorAngle - state.doorAngle) * Math.min(1, dt * 6.0);
      if (cabinDoorPivot) {
        cabinDoorPivot.rotation.y = -state.doorAngle;
      }
      LC.uniforms.uHearthWarmth.value = state.hearthLevel + 0.08 * Math.sin(state.time * 4.5);
      if (cabinWinGlow) {
        cabinWinGlow.traverse(function (m) {
          if (m.isMesh && m.material && m.material.color) {
            var pulse = 0.92 + 0.08 * Math.sin(state.time * 5.2);
            m.material.color.setRGB(0.98 * pulse, 0.71 * pulse, 0.28 * pulse);
          }
        });
      }

      // 1. Move Winter Ranger (keyboard, drag, or tap-target)
      var r = state.ranger;
      var moveX = 0, moveZ = 0;
      if (!state.completed) {
        if (keysVec && (keysVec.x !== 0 || keysVec.z !== 0)) {
          moveX = keysVec.x;
          moveZ = keysVec.z;
          r.targetX = null;
          r.targetZ = null;
        } else if (r.dragging && (Math.abs(r.dragDirX) > 0.05 || Math.abs(r.dragDirZ) > 0.05)) {
          moveX = r.dragDirX;
          moveZ = r.dragDirZ;
        } else if (r.targetX !== null && r.targetZ !== null) {
          var tdx = r.targetX - r.x;
          var tdz = r.targetZ - r.z;
          var tdist = Math.hypot(tdx, tdz);
          if (tdist < 0.24) {
            r.targetX = null;
            r.targetZ = null;
          } else {
            moveX = tdx / tdist;
            moveZ = tdz / tdist;
          }
        }
      }

      var mag = Math.hypot(moveX, moveZ);
      var isHideSetup = state.mode === "hide_setup" && !!state.hider;
      var maxSpeed = isHideSetup && state.hider.sprinting ? 5.75 : 4.15;
      if (mag > 0.01) {
        if (mag > 1) {
          moveX /= mag;
          moveZ /= mag;
          mag = 1;
        }
        var spd = maxSpeed * mag;
        var nextPos = resolveCollisions(r.x + moveX * spd * dt, r.z + moveZ * spd * dt);
        var actualDist = Math.hypot(nextPos.x - r.x, nextPos.z - r.z);
        r.x = nextPos.x;
        r.z = nextPos.z;
        r.speed = actualDist / Math.max(0.001, dt);
        r.yaw = lerpAngle(r.yaw, Math.atan2(moveX, moveZ), Math.min(1, dt * 13.0));
        r.phase += actualDist * (isHideSetup && state.hider.sprinting ? 4.8 : 3.8);
        r.stepDist += actualDist;

        if (isHideSetup) {
          var hMeta = state.hider.meta;
          var hStride = hMeta.stride * (state.hider.sprinting ? 1.85 : 1.0);
          if (r.stepDist >= hStride) {
            r.stepDist = 0;
            r.stepSide = -r.stepSide;
            var hPerpX = -Math.cos(r.yaw);
            var hPerpZ = Math.sin(r.yaw);
            var hLat = hMeta.lateral * (state.hider.sprinting ? 1.35 : 1.0);
            addFootprint(
              hMeta.trackName,
              r.x + hPerpX * r.stepSide * hLat,
              r.z + hPerpZ * r.stepSide * hLat,
              r.yaw + Math.PI,
              state.hider.sprinting ? 1.14 : 1.05,
              true,
              0.0
            );
            if (Sound) Sound.step(0.85);
          }
          var pts = state.hider.points;
          var lastRec = pts[pts.length - 1];
          if (!lastRec || Math.hypot(r.x - lastRec[0], r.z - lastRec[1]) >= 1.15) {
            pts.push([Number(r.x.toFixed(2)), Number(r.z.toFixed(2)), state.hider.sprinting ? 1 : 0]);
            if (pts.length > 90) {
              // Gently thin middle points while preserving entire trail shape
              var compact = [pts[0]];
              for (var k = 1; k < pts.length - 1; k += 2) compact.push(pts[k]);
              compact.push(pts[pts.length - 1]);
              state.hider.points = compact;
            }
          }
        } else {
          // Push breadcrumb every 0.18m so rescued animals follow smoothly along your exact footsteps!
          var headCrumb = state.breadcrumb[0];
          if (!headCrumb || Math.hypot(r.x - headCrumb.x, r.z - headCrumb.z) >= 0.18) {
            state.breadcrumb.unshift({ x: r.x, z: r.z, yaw: r.yaw });
            if (state.breadcrumb.length > 160) state.breadcrumb.pop();
          }

          // Stamp crisp 3D Bootprint & play snow crunch every 0.62m!
          if (r.stepDist >= 0.62) {
            r.stepDist = 0;
            r.stepSide = -r.stepSide;
            var perpX = -Math.cos(r.yaw);
            var perpZ = Math.sin(r.yaw);
            addFootprint(
              "TrackBoot",
              r.x + perpX * r.stepSide * 0.11,
              r.z + perpZ * r.stepSide * 0.11,
              r.yaw + Math.PI,
              1.0,
              false,
              0.0
            );
            if (Sound) Sound.step(1.0);
          }
        }
      } else {
        r.speed *= Math.max(0, 1 - dt * 12);
      }

      if (isHideSetup) {
        state.hider.mesh.position.set(r.x, groundHeight(r.x, r.z), r.z);
        state.hider.mesh.rotation.y = r.yaw;
        animateRig(state.hider.rig, state.hider.meta.id, r.phase, r.speed / maxSpeed, state.time, "following");
      } else {
        rangerObj.position.set(r.x, groundHeight(r.x, r.z), r.z);
        rangerObj.rotation.y = r.yaw;
        animateRig(rangerRig, "ranger", r.phase, r.speed / maxSpeed, state.time, "walk");
      }

      // 2. Check Firewood Pickups & Cabin Hearth Drop-off (skipped while setting up hide spot)
      if (!isHideSetup) {
        for (var wi = 0; wi < state.woods.length; wi++) {
          var wd = state.woods[wi];
          if (wd.collected && state.mode === "yard" && wd.respawnTimer > 0) {
            wd.respawnTimer -= dt;
            if (wd.respawnTimer <= 0) {
              wd.collected = false;
              wd.mesh.visible = true;
              spawnSnowBurst(wd.x, 0.25, wd.z, 6);
            }
          }
          if (!wd.collected && Math.hypot(r.x - wd.x, r.z - wd.z) < 1.30) {
            wd.collected = true;
            wd.mesh.visible = false;
            spawnSnowBurst(wd.x, 0.25, wd.z, 8);
            if (Sound) Sound.wood();
            if (state.mode === "yard") {
              wd.respawnTimer = 14.0;
              if (callbacks && callbacks.onYardWoodPickup) {
                callbacks.onYardWoodPickup();
              }
            } else {
              state.carriedWood++;
              carriedWoodMesh.visible = true;
              if (callbacks && callbacks.onWoodChange) callbacks.onWoodChange(state.carriedWood, state.hearthLevel);
              if (callbacks && callbacks.onHint) callbacks.onHint("捡到一捆干木柴！回小木屋时可以添进柴火堆让炊烟更旺。");
            }
          }
        }

        // Drop carried wood onto cabin hearth when passing near cabin door or woodpile!
        if (state.carriedWood > 0 && Math.hypot(r.x, r.z - 0.8) < 3.4) {
          var added = state.carriedWood;
          state.carriedWood = 0;
          carriedWoodMesh.visible = false;
          state.hearthLevel = Math.min(2.35, state.hearthLevel + added * 0.38);
          chimneyTip.getWorldPosition(chimneyWorldPos);
          for (var pi = 0; pi < added; pi++) {
            smoke.spawnRing(chimneyWorldPos);
          }
          if (Sound) Sound.puff();
          if (callbacks && callbacks.onWoodChange) callbacks.onWoodChange(0, state.hearthLevel);
          if (callbacks && callbacks.onHint) callbacks.onHint("木柴添进炉膛啦，木屋暖洋洋，炊烟飘得更高了！");
        }
      }

      // 3. Light up Trail Lanterns when character walks near them
      for (var li = 0; li < state.lanterns.length; li++) {
        var ln = state.lanterns[li];
        if (!ln.lit && Math.hypot(r.x - ln.x, r.z - ln.z) < 2.2) {
          ln.lit = true;
          spawnSnowBurst(ln.x, 1.1, ln.z, 6);
          if (Sound) Sound.wood();
          if (!isHideSetup && callbacks && callbacks.onHint) {
            callbacks.onHint("雪地小路灯点亮啦，周围的脚印不会被风雪盖住！");
          }
        }
      }

      // 4. Check Decoys, Abandoned Old-Track Spots, and Interactive 3D Story Clues
      if (!isHideSetup) {
        for (var di = 0; di < state.decoys.length; di++) {
          var dc = state.decoys[di];
          if (!dc.checked && Math.hypot(r.x - dc.x, r.z - dc.z) < 1.55) {
            dc.checked = true;
            state.decoysChecked++;
            spawnSnowBurst(dc.x, 0.25, dc.z, 8);
            if (Sound) Sound.shake();
            if (callbacks && callbacks.onHint) {
              callbacks.onHint(
                dc.kind === "old_mound"
                  ? "识破假岔路啦！这串浅白脚印通向空雪包，快回去追颜色深的新脚印吧！"
                  : dc.kind === "mound"
                  ? "这个空雪包里只有松针，再对照上面的脚印卡片找找真脚印吧！"
                  : "原来是一颗滚落的松果留下的印子，去追另一串小动物脚印吧！"
              );
            }
          }
        }

        for (var oi = 0; oi < state.oldSpots.length; oi++) {
          var os = state.oldSpots[oi];
          if (!os.checked && Math.hypot(r.x - os.x, r.z - os.z) < 1.75) {
            os.checked = true;
            spawnSnowBurst(os.x, 0.25, os.z, 8);
            if (Sound) Sound.shake();
            if (callbacks && callbacks.onHint) {
              callbacks.onHint(os.hint);
            }
          }
        }

        for (var ci2 = 0; ci2 < state.clues.length; ci2++) {
          var cl2 = state.clues[ci2];
          if (!cl2.found) {
            var pulseSc = 1.0 + 0.085 * Math.sin(state.time * 4.0 + ci2 * 1.3);
            cl2.ring.scale.set(pulseSc, 1, pulseSc);
            if (Math.hypot(r.x - cl2.x, r.z - cl2.z) < 1.95) {
              inspectClue(cl2);
            }
          } else {
            cl2.ring.scale.set(0.92, 1, 0.92);
          }
        }
      }

      // 5. Update Animals (Hiding breathing/shivering, Proximity Rescue, Celebration, Parade Following, or Free Yard)
      var allFollowing = !isHideSetup && state.mode !== "yard" && state.animals.length > 0;
      for (var ai = 0; ai < state.animals.length; ai++) {
        var a = state.animals[ai];
        if (a.state === "hiding") {
          allFollowing = false;
          // Breathing snow mound cue!
          if (a.hideProp && (a.coverKind || a.meta.hideType) === "mound") {
            var br = 1.0 + 0.045 * Math.sin(state.time * 4.2 + ai);
            a.hideProp.scale.set(1.0, br, 1.0);
          }
          animateRig(a.rig, a.meta.id, a.phase, 0, state.time, "hiding");
          // Automatic friendly rescue when Ranger walks right up to hiding spot (< 2.05m)!
          if (!isHideSetup && Math.hypot(r.x - a.spotX, r.z - a.spotZ) < 2.05) {
            rescueAnimal(a);
          }
        } else if (a.state === "celebrate") {
          a.timer -= dt;
          var jumpT = 1.0 - Math.max(0, a.timer) / 0.65;
          var arc = Math.sin(jumpT * Math.PI) * 0.55;
          a.x += (a.spotX - a.x) * Math.min(1, dt * 6);
          a.z += (a.spotZ + 0.7 - a.z) * Math.min(1, dt * 6);
          a.mesh.position.set(a.x, groundHeight(a.x, a.z) + arc, a.z);
          a.yaw = lerpAngle(a.yaw, Math.atan2(r.x - a.x, r.z - a.z), Math.min(1, dt * 10));
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, state.time * 12, 0.8, state.time, "celebrate");
          if (a.timer <= 0) {
            a.state = "following";
          }
        } else if (a.state === "following") {
          var crumbIdx = Math.min(state.breadcrumb.length - 1, a.orderInLine * 8);
          var goal = state.breadcrumb[crumbIdx] || { x: r.x, z: r.z };
          var fdx = goal.x - a.x;
          var fdz = goal.z - a.z;
          var fdist = Math.hypot(fdx, fdz);
          var fspd = 0;
          if (fdist > 0.22) {
            var stepMove = Math.min(fdist - 0.16, 4.3 * dt);
            a.x += (fdx / fdist) * stepMove;
            a.z += (fdz / fdist) * stepMove;
            fspd = stepMove / Math.max(0.001, dt);
            a.yaw = lerpAngle(a.yaw, Math.atan2(fdx, fdz), Math.min(1, dt * 11));
            a.phase += stepMove * 4.6;
            a.stepDist += stepMove;
            if (a.stepDist >= a.meta.stride) {
              a.stepDist = 0;
              addFootprint(a.meta.trackName, a.x, a.z, a.yaw + Math.PI, 0.96, false, 0.0);
            }
          }
          a.mesh.position.set(a.x, groundHeight(a.x, a.z), a.z);
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, a.phase, fspd / 3.8, state.time, "following");
        } else if (a.state === "yard") {
          if (state.solsticeActive) {
            // Winter Solstice Lantern Night: animals happily circle and dance around the warm cabin front courtyard!
            var circleAng = (ai / Math.max(1, state.animals.length)) * Math.PI * 2 + state.time * 0.32;
            a.goalX = Math.cos(circleAng) * 3.75;
            a.goalZ = 3.15 + Math.sin(circleAng) * 2.85;
          } else {
            a.wanderTimer -= dt;
            if (a.wanderTimer <= 0) {
              a.wanderTimer = 2.6 + Math.random() * 3.5;
              var wang = Math.random() * Math.PI * 2;
              if (a.homeX || a.homeZ) {
                var hrad = 1.6 + Math.random() * 3.8;
                a.goalX = (a.homeX || 0) + Math.cos(wang) * hrad;
                a.goalZ = (a.homeZ || 1.5) + Math.sin(wang) * hrad;
              } else {
                var wrad = 3.6 + Math.random() * 6.0;
                a.goalX = Math.cos(wang) * wrad;
                a.goalZ = Math.sin(wang) * wrad + 1.5;
              }
            }
          }
          var ydx = a.goalX - a.x;
          var ydz = a.goalZ - a.z;
          var yd = Math.hypot(ydx, ydz);
          var yspd = 0;
          var moveRate = state.solsticeActive ? 2.15 : 1.75;
          if (yd > 0.25) {
            var ym = Math.min(yd, moveRate * dt);
            a.x += (ydx / yd) * ym;
            a.z += (ydz / yd) * ym;
            yspd = ym / Math.max(0.001, dt);
            a.yaw = lerpAngle(a.yaw, Math.atan2(ydx, ydz), Math.min(1, dt * 7));
            a.phase += ym * 4.4;
            a.stepDist += ym;
            if (a.stepDist >= a.meta.stride) {
              a.stepDist = 0;
              addFootprint(a.meta.trackName, a.x, a.z, a.yaw + Math.PI, 0.96, false, 0.0);
            }
          }
          var festHop = state.solsticeActive ? Math.abs(Math.sin(state.time * 5.2 + ai * 1.1)) * 0.08 : 0;
          a.mesh.position.set(a.x, groundHeight(a.x, a.z) + festHop, a.z);
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, a.phase, yspd / 2.4, state.time, state.solsticeActive ? "following" : "yard");
        }
      }

      // Open Cabin Door enticingly as soon as all lost animals are following you!
      if (allFollowing && !state.completed) {
        state.targetDoorAngle = 0.45;
        var distDoor = Math.hypot(r.x - doorFrontWorld.x, r.z - doorFrontWorld.z);
        if (distDoor < 2.45) {
          state.completed = true;
          state.targetDoorAngle = 1.22;
          state.hearthLevel = 2.2;
          chimneyTip.getWorldPosition(chimneyWorldPos);
          smoke.spawnRing(chimneyWorldPos);
          setTimeout(function () {
            smoke.spawnRing(chimneyWorldPos);
          }, 260);
          setTimeout(function () {
            smoke.spawnRing(chimneyWorldPos);
          }, 520);
          if (Sound) Sound.cabinHome();
          if (callbacks && callbacks.onLevelComplete) {
            callbacks.onLevelComplete(state.level, {
              mode: state.mode,
              seekSeconds: Math.max(1, Math.round(state.time - state.seekStartTime)),
              decoysChecked: state.decoysChecked,
              puzzle: state.hidePuzzle,
            });
          }
        }
      }

      // 6. Shaking Pine / Prop elastic wiggle
      for (var si2 = state.shakingTrees.length - 1; si2 >= 0; si2--) {
        var st = state.shakingTrees[si2];
        st.timer -= dt;
        if (st.timer <= 0) {
          st.obj.rotation.z = st.baseRot;
          state.shakingTrees.splice(si2, 1);
        } else {
          st.obj.rotation.z = st.baseRot + Math.sin(st.timer * 38.0) * 0.11 * (st.timer / 0.55);
        }
      }

      // 7. Update 3D Snow Bursts
      for (var bi2 = 0; bi2 < burstPool.length; bi2++) {
        var bp = burstPool[bi2];
        if (bp.life <= 0) continue;
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          bp.life = 0;
          bp.mesh.visible = false;
          continue;
        }
        bp.vy -= 5.8 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y = Math.max(0.03, bp.mesh.position.y + bp.vy * dt);
        bp.mesh.position.z += bp.vz * dt;
        var bsc = 1.0 - bp.life / bp.maxLife;
        bp.mesh.scale.setScalar(0.5 + bsc * 0.9);
      }

      // 8. Update 3D Chimney Smoke Ribbon & Rings
      if (chimneyTip) {
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.update(state.time, dt, chimneyWorldPos, state.windVec, (state.hearthLevel - 0.8) * 0.85);
      }

      // 9. Update Footprints & Falling Snow (pause fading while setting up Hide & Seek trail!)
      updateFootprints(dt, isHideSetup ? 0 : state.level.trackFade || 0, state.lanterns);

      var activeSnowRate = state.solsticeActive ? 0.62 : (state.level.snowRate || 0);
      snowFlakeMat.opacity = clamp(activeSnowRate * 0.82, 0, 0.85);
      if (snowFlakeMat.opacity > 0.02) {
        var sArr = snowFlakeGeom.attributes.position.array;
        for (var sf = 0; sf < SNOW_FLAKES; sf++) {
          var idx3 = sf * 3;
          sArr[idx3] += state.windVec.x * dt * 2.2 + Math.sin(state.time * 1.8 + sf) * dt * 0.4;
          sArr[idx3 + 1] -= dt * (2.2 + (sf % 5) * 0.25);
          sArr[idx3 + 2] += state.windVec.y * dt * 2.2;
          if (sArr[idx3 + 1] < 0) {
            sArr[idx3] = state.camFocus.x + (Math.random() - 0.5) * 32;
            sArr[idx3 + 1] = 12 + Math.random() * 3;
            sArr[idx3 + 2] = state.camFocus.z + (Math.random() - 0.5) * 32;
          }
        }
        snowFlakeGeom.attributes.position.needsUpdate = true;
      }

      // 10. Smooth Camera Follow + Texel-Snapped Directional Shadow Frustum
      var desiredX = farMode ? r.x * 0.55 : r.x;
      var desiredZ = farMode ? r.z * 0.55 : r.z;
      state.camFocus.x += (desiredX - state.camFocus.x) * Math.min(1, dt * 5.2);
      state.camFocus.z += (desiredZ - state.camFocus.z) * Math.min(1, dt * 5.2);

      camera.position.set(
        state.camFocus.x + camOffset.x,
        camOffset.y,
        state.camFocus.z + camOffset.z
      );
      camera.lookAt(state.camFocus.x, 0.35, state.camFocus.z);

      // Snap shadow target to 0.25m grid to prevent shadow edge shimmer on paper snow
      var snapX = Math.round(state.camFocus.x * 4) * 0.25;
      var snapZ = Math.round(state.camFocus.z * 4) * 0.25;
      sun.target.position.set(snapX, 0, snapZ);
      sun.position.set(snapX + sunOffset.x, sunOffset.y, snapZ + sunOffset.z);
      sun.target.updateMatrixWorld();
    }

    function render() {
      renderer.render(scene, camera);
    }

    resize();

    return {
      loadLevel: loadLevel,
      constructYardBuilding: constructYardBuilding,
      setSolsticeNight: setSolsticeNight,
      startHideSetup: startHideSetup,
      setHiderSprint: setHiderSprint,
      cycleHiderCover: cycleHiderCover,
      spawnHiderDecoy: spawnHiderDecoy,
      finishHiding: finishHiding,
      startHideSeek: startHideSeek,
      update: update,
      render: render,
      resize: resize,
      screenToGround: screenToGround,
      handleTapAt: handleTapAt,
      setMoveVector: setMoveVector,
      toggleFarView: toggleFarView,
      isFarView: function () {
        return farMode;
      },
      getState: function () {
        return state;
      },
    };
  }

  // ============================================================================
  // Dedicated 360-Degree Rotatable 3D Field Guide Turntable Viewer
  // ============================================================================
  function createGuideViewer(canvas, assets) {
    var renderer = new T.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;

    var scene = new T.Scene();
    var camera = new T.OrthographicCamera(-1.15, 1.15, 1.05, -0.85, 0.1, 20);
    camera.position.set(0, 1.75, 3.4);
    camera.lookAt(0, 0.36, 0);

    scene.add(new T.AmbientLight(0x7a93ad, 0.55));
    var key = new T.DirectionalLight(0xfff6ea, 1.15);
    key.position.set(-3.5, 4.2, 2.5);
    scene.add(key);

    var turntable = new T.Group();
    scene.add(turntable);

    // Circular Ligne Claire Snow Pedestal Disk + Ink Rim
    var baseGeom = LC.computeSmoothNormals(new T.CylinderGeometry(0.82, 0.86, 0.11, 28));
    var baseMat = new T.MeshBasicMaterial({ color: 0xf4f6f9 });
    var baseDisk = new T.Mesh(baseGeom, baseMat);
    baseDisk.position.y = -0.055;
    baseDisk.add(new T.Mesh(baseGeom, LC.makeInkOutlineMaterial(0.024)));
    turntable.add(baseDisk);

    // Subtle slate-blue shadow ellipse under character
    var shGeom = new T.CircleGeometry(0.46, 22);
    shGeom.rotateX(-Math.PI * 0.5);
    var shMesh = new T.Mesh(shGeom, new T.MeshBasicMaterial({ color: 0x7a93ad }));
    shMesh.position.set(0.10, 0.004, 0.04);
    turntable.add(shMesh);

    var activeGroup = new T.Group();
    turntable.add(activeGroup);
    var activeRig = null;
    var activeId = "fawn";
    var yaw = 0.48;
    var pitch = 0.0;
    var autoSpin = true;
    var time = 0;

    function showSpecies(speciesId) {
      activeId = speciesId;
      var meta = Catalog.byId(speciesId);
      while (activeGroup.children.length > 0) {
        activeGroup.remove(activeGroup.children[0]);
      }
      var charObj = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.022);
      var fitMap = { fawn: 1.18, fox: 1.32, lynx: 1.26, owl: 1.34, otter: 1.32 };
      var fitScale = fitMap[speciesId] || 1.48;
      charObj.scale.setScalar(fitScale);
      charObj.position.set(-0.10, 0.0, 0.0);
      activeGroup.add(charObj);
      activeRig = bindCharacterRig(charObj);

      // Place actual 3D snow footprint stamp right beside the animal on the pedestal!
      var stampObj = LC.stylizeHierarchy(cloneAsset(assets.world[meta.trackName]), 0);
      stampObj.scale.setScalar(1.55);
      stampObj.position.set(0.46, 0.008, 0.18);
      stampObj.rotation.y = Math.PI;
      activeGroup.add(stampObj);
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, Math.floor(rect.width || 280));
      var h = Math.max(180, Math.floor(rect.height || 240));
      renderer.setSize(w, h, false);
      var aspect = w / h;
      var v = 0.96;
      camera.left = -v * aspect;
      camera.right = v * aspect;
      camera.top = v * 1.15;
      camera.bottom = -v * 0.85;
      camera.updateProjectionMatrix();
    }

    // Drag to rotate 360 degrees
    var dragging = false;
    var lastX = 0;
    var lastY = 0;
    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      autoSpin = false;
      lastX = e.clientX;
      lastY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw += dx * 0.014;
      pitch = clamp(pitch + dy * 0.008, -0.25, 0.35);
    });
    function endDrag() {
      dragging = false;
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    function renderStep(dt) {
      time += dt;
      if (autoSpin && !dragging) {
        yaw += dt * 0.65;
      }
      turntable.rotation.y = yaw;
      turntable.rotation.x = pitch;
      if (activeRig) {
        animateRig(activeRig, activeId, time * 4.5, 0.35, time, "following");
      }
      renderer.render(scene, camera);
    }

    return {
      showSpecies: showSpecies,
      resize: resize,
      renderStep: renderStep,
      resetSpin: function () {
        autoSpin = true;
        pitch = 0;
      },
    };
  }

  root.SnowTracksWorld3D = {
    loadAssets: loadAssets,
    createWorld: createWorld,
    createGuideViewer: createGuideViewer,
  };
})(window);
