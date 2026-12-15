(function (root) {
  "use strict";

  var T = root.THREE;
  var LC = root.SnowTracksLigneClaire;
  var Catalog = root.SnowTracksCatalog;
  var Levels = root.SnowTracksLevels;
  var Sound = root.SnowTracksSound;
  if (!T || !LC || !Catalog || !Levels) return;

  var MAX_PRINTS_PER_TYPE = 420;
  var SNOW_FLAKES = 260;
  var Terrain = Levels.terrain;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerpAngle(a, b, t) {
    var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + d * t;
  }

  function groundHeight(x, z) {
    return Terrain.valleyHeight(x, z);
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

  function animateRig(rig, kind, phase, speedNorm, time, modeState) {
    var rest = rig.rest;
    function rRot(node) {
      return node && rest.get(node) ? rest.get(node).rot : { x: 0, y: 0, z: 0 };
    }
    function rPos(node) {
      return node && rest.get(node) ? rest.get(node).pos : { x: 0, y: 0, z: 0 };
    }

    var moving = clamp(speedNorm, 0, 1);
    var shiver = modeState === "hiding" ? Math.sin(time * 24.0) * 0.045 : 0;

    if (kind === "ranger") {
      if (modeState === "glide" && moving > 0.12) {
        // Joyful forward-leaning ice-skating glide pose on the Frozen Mirror Lake!
        var skateSway = Math.sin(time * 4.2) * 0.16 * moving;
        if (rig.legL) rig.legL.rotation.x = rRot(rig.legL).x + 0.28 * moving + skateSway;
        if (rig.legR) rig.legR.rotation.x = rRot(rig.legR).x - 0.36 * moving - skateSway;
        if (rig.armL) {
          rig.armL.rotation.x = rRot(rig.armL).x - 0.22 * moving;
          rig.armL.rotation.z = rRot(rig.armL).z - 0.32 * moving;
        }
        if (rig.armR) {
          rig.armR.rotation.x = rRot(rig.armR).x + 0.18 * moving;
          rig.armR.rotation.z = rRot(rig.armR).z + 0.32 * moving;
        }
        if (rig.body) {
          var bpg = rPos(rig.body);
          rig.body.position.y = bpg.y + 0.02 * Math.sin(time * 4.2);
          rig.body.rotation.x = rRot(rig.body).x + 0.14 * moving;
          rig.body.rotation.z = skateSway * 0.45;
        }
        if (rig.head) rig.head.rotation.y = skateSway * 0.35;
        return;
      }

      var stride = Math.sin(phase) * 0.62 * moving;
      if (rig.legL) rig.legL.rotation.x = rRot(rig.legL).x + stride;
      if (rig.legR) rig.legR.rotation.x = rRot(rig.legR).x - stride;
      if (rig.armL) {
        rig.armL.rotation.x = rRot(rig.armL).x - stride * 0.72;
        rig.armL.rotation.z = rRot(rig.armL).z;
      }
      if (rig.armR) {
        rig.armR.rotation.x = rRot(rig.armR).x + stride * 0.72;
        rig.armR.rotation.z = rRot(rig.armR).z;
      }
      if (rig.body) {
        var bp = rPos(rig.body);
        rig.body.position.y = bp.y + Math.abs(Math.sin(phase)) * 0.045 * moving + Math.sin(time * 2.4) * 0.008;
        rig.body.rotation.x = rRot(rig.body).x;
        rig.body.rotation.z = Math.sin(phase) * 0.05 * moving;
      }
      if (rig.head) {
        rig.head.rotation.y = Math.sin(time * 1.4) * 0.08 * (1 - moving * 0.6);
      }
      return;
    }

    // Otter belly-sliding pose on lake ice!
    if (kind === "otter" && modeState === "glide" && moving > 0.15) {
      if (rig.body) {
        var bpo = rPos(rig.body);
        rig.body.position.y = bpo.y - 0.06;
        rig.body.rotation.x = rRot(rig.body).x + 0.12;
        rig.body.rotation.z = Math.sin(time * 6.0) * 0.06;
      }
      if (rig.legFL) rig.legFL.rotation.x = rRot(rig.legFL).x - 0.55;
      if (rig.legFR) rig.legFR.rotation.x = rRot(rig.legFR).x - 0.55;
      if (rig.legBL) rig.legBL.rotation.x = rRot(rig.legBL).x + 0.55;
      if (rig.legBR) rig.legBR.rotation.x = rRot(rig.legBR).x + 0.55;
      if (rig.tail) rig.tail.rotation.y = rRot(rig.tail).y + Math.sin(time * 9.0) * 0.25;
      return;
    }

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
      var flap = modeState === "celebrate" ? Math.abs(Math.sin(time * 18.0)) * 0.65 : Math.abs(Math.sin(phase)) * 0.22 * moving;
      rig.wingL.rotation.z = rRot(rig.wingL).z - flap;
      rig.wingR.rotation.z = rRot(rig.wingR).z + flap;
    }

    if (rig.tail) {
      var wagSpeed = modeState === "following" || modeState === "celebrate" ? 11.0 : 4.2;
      var wagAmp = modeState === "following" || modeState === "celebrate" ? 0.28 : 0.10;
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

  // Multi-primitive InstancedMesh batcher (for SnowPines, WhiteBirchTrees & 3D Footprint Stamps)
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

  // Ligne Claire Mirror Ice Shader Material (East Frozen Mirror Lake)
  function createMirrorIceMaterial() {
    var mat = new T.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uDusk = LC.uniforms.uDusk;
      shader.vertexShader =
        "varying vec3 vIceWorld;\n" +
        shader.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvIceWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
        );
      shader.fragmentShader =
        "uniform float uDusk;\nvarying vec3 vIceWorld;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          [
            "float sunSig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));",
            "float sunSt = smoothstep(0.04, 0.17, sunSig);",
            "vec3 iceDay = vec3(0.745, 0.858, 0.938);",
            "vec3 iceShdDay = vec3(0.365, 0.505, 0.655);",
            "vec3 iceDusk = vec3(0.555, 0.625, 0.785);",
            "vec3 iceShdDusk = vec3(0.240, 0.330, 0.500);",
            "vec3 iceCol = mix(mix(iceShdDay, iceShdDusk, uDusk), mix(iceDay, iceDusk, uDusk), sunSt);",
            // Diagonal hand-drawn Ligne Claire white reflection bands across mirror ice
            "float diag = vIceWorld.x * 0.52 + vIceWorld.z * 0.36;",
            "float sheenA = smoothstep(0.86, 0.94, sin(diag));",
            "float sheenB = smoothstep(0.95, 0.985, sin(diag * 2.3 + 1.4));",
            "iceCol = mix(iceCol, mix(vec3(0.93, 0.96, 0.99), vec3(0.76, 0.80, 0.92), uDusk), clamp(sheenA * 0.42 + sheenB * 0.55, 0.0, 0.75) * sunSt);",
            "outgoingLight = iceCol;",
            "#include <output_fragment>",
          ].join("\n")
        );
    };
    mat.customProgramCacheKey = function () {
      return "snow-tracks-mirror-ice-v1";
    };
    return mat;
  }

  // Ligne Claire Flowing Winter Creek Water Material (West Birch Creek)
  function createCreekWaterMaterial() {
    var mat = new T.MeshBasicMaterial({ color: 0x46718a });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uDusk = LC.uniforms.uDusk;
      shader.uniforms.uTime = LC.uniforms.uTime;
      shader.vertexShader =
        "varying vec2 vCreekUv;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvCreekUv = uv;"
        );
      shader.fragmentShader =
        "uniform float uDusk;\nuniform float uTime;\nvarying vec2 vCreekUv;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          [
            "vec3 brookDay = vec3(0.275, 0.455, 0.565);",
            "vec3 brookDusk = vec3(0.180, 0.285, 0.420);",
            "vec3 col = mix(brookDay, brookDusk, uDusk);",
            // Flowing comic-ink white water current ribbons & bank foam
            "float flowZ = vCreekUv.y * 26.0 - uTime * 1.45;",
            "float lane1 = smoothstep(0.06, 0.015, abs(vCreekUv.x - (0.34 + 0.03 * sin(flowZ * 0.7)))) * step(0.35, sin(flowZ * 1.9));",
            "float lane2 = smoothstep(0.055, 0.015, abs(vCreekUv.x - (0.66 + 0.03 * cos(flowZ * 0.8)))) * step(0.45, cos(flowZ * 2.2 + 1.2));",
            "float bankFoam = smoothstep(0.16, 0.03, min(vCreekUv.x, 1.0 - vCreekUv.x));",
            "vec3 foamCol = mix(vec3(0.88, 0.94, 0.98), vec3(0.68, 0.74, 0.88), uDusk);",
            "col = mix(col, foamCol, clamp((lane1 + lane2) * 0.65 + bankFoam * 0.50, 0.0, 0.82));",
            "outgoingLight = col;",
            "#include <output_fragment>",
          ].join("\n")
        );
    };
    mat.customProgramCacheKey = function () {
      return "snow-tracks-creek-water-v1";
    };
    return mat;
  }

  function buildCreekRibbonGeometry() {
    var segsZ = 96;
    var z0 = Terrain.CREEK.zMin;
    var z1 = Terrain.CREEK.zMax;
    var halfW = Terrain.CREEK.waterHalfW + 0.35;
    var positions = new Float32Array((segsZ + 1) * 2 * 3);
    var uvs = new Float32Array((segsZ + 1) * 2 * 2);
    var indices = [];

    for (var i = 0; i <= segsZ; i++) {
      var v = i / segsZ;
      var z = z0 + (z1 - z0) * v;
      var cx = Terrain.creekCenterX(z);
      var idxL = i * 2;
      var idxR = i * 2 + 1;
      positions[idxL * 3] = cx - halfW;
      positions[idxL * 3 + 1] = Terrain.WATER_Y;
      positions[idxL * 3 + 2] = z;
      uvs[idxL * 2] = 0;
      uvs[idxL * 2 + 1] = v;

      positions[idxR * 3] = cx + halfW;
      positions[idxR * 3 + 1] = Terrain.WATER_Y;
      positions[idxR * 3 + 2] = z;
      uvs[idxR * 2] = 1;
      uvs[idxR * 2 + 1] = v;

      if (i < segsZ) {
        var a = i * 2;
        var b = a + 1;
        var c = a + 2;
        var d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }
    var geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.BufferAttribute(positions, 3));
    geom.setAttribute("uv", new T.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }

  function loadAssets() {
    var Loader = T.GLTFLoader || root.FruitDriftGLTFLoader;
    var loader = new Loader();
    function loadOne(url) {
      return new Promise(function (resolve, reject) {
        loader.load(url, resolve, root.ClayLoad && root.ClayLoad.stream(), reject);
      });
    }
    return (root.ClayLoad || Promise)
      .all(
        [loadOne("art/snow-world.glb?v=4"), loadOne("art/characters.glb?v=3")],
        "正在铺展冬林雪谷"
      )
      .then(function (res) {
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
    var isLowPower =
      /iPad|iPhone|Android/i.test(navigator.userAgent || "") &&
      (navigator.hardwareConcurrency || 4) <= 4;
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

    // Orthographic 3/4 Isometric Camera: close view for crisp tracks, wide view for valley smoke & landmarks
    var zoomView = 11.0;
    var targetZoom = 11.0;
    var farMode = false;
    var camera = new T.OrthographicCamera(-12, 12, 12, -12, 1.0, 150.0);
    var camOffset = new T.Vector3(0, 26.0, 36.8);

    var ambient = new T.AmbientLight(0x7a93ad, 0.52);
    scene.add(ambient);

    var sun = new T.DirectionalLight(0xfff5e8, 1.15);
    sun.castShadow = true;
    var shadowRes = isLowPower ? 1024 : 2048;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 2.0;
    sun.shadow.camera.far = 110.0;
    var shSpan = 25.0;
    sun.shadow.camera.left = -shSpan;
    sun.shadow.camera.right = shSpan;
    sun.shadow.camera.top = shSpan;
    sun.shadow.camera.bottom = -shSpan;
    sun.shadow.bias = -0.0006;
    scene.add(sun);
    scene.add(sun.target);
    var sunOffset = new T.Vector3(-24.0, 14.5, -7.2);

    // 1. Sculpted Multi-Biome Snowfield Ground Mesh (164m x 164m, 180x180 grid)
    var groundGeom = new T.PlaneGeometry(164, 164, 180, 180);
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

    // 2. East Frozen Mirror Lake Sheet (masked organically by snow shoreline & islands via depth buffer!)
    var mirrorIceGeom = new T.PlaneGeometry(42, 48, 1, 1);
    mirrorIceGeom.rotateX(-Math.PI * 0.5);
    var mirrorIceMesh = new T.Mesh(mirrorIceGeom, createMirrorIceMaterial());
    mirrorIceMesh.position.set(Terrain.LAKE.cx, Terrain.ICE_Y, Terrain.LAKE.cz);
    mirrorIceMesh.receiveShadow = true;
    scene.add(mirrorIceMesh);

    // 3. West Flowing Birch Creek Water Ribbon
    var creekWaterMesh = new T.Mesh(buildCreekRibbonGeometry(), createCreekWaterMaterial());
    scene.add(creekWaterMesh);

    // Dynamic Valley Objects Container
    var levelGroup = new T.Group();
    scene.add(levelGroup);

    // 4. 3D North Ridge Wind-Gust Streak Pool (visual wind ribbons, zero text needed!)
    var windStreaks = [];
    var streakGeom = new T.BoxGeometry(2.8, 0.036, 0.07);
    var streakMat = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
    });
    for (var wsi = 0; wsi < 16; wsi++) {
      var sm = new T.Mesh(streakGeom, streakMat);
      sm.visible = false;
      scene.add(sm);
      windStreaks.push({
        mesh: sm,
        ox: (Math.random() - 0.5) * 28,
        oz: (Math.random() - 0.5) * 22,
        oy: 0.55 + Math.random() * 1.45,
        spd: 12.5 + Math.random() * 6.5,
      });
    }

    // 10 Ring-buffered 3D Footprint Instancers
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

    // Dynamic surface elevation (accounts for snow, mirror ice, stepping stones, and fallen log bridges!)
    function surfaceHeightAt(x, z) {
      for (var bi = 0; bi < state.bridges.length; bi++) {
        var br = state.bridges[bi];
        if (!br.bridged) continue;
        var dx = x - br.hx;
        var dz = z - br.hz;
        var along = dx * br.dirX + dz * br.dirZ;
        var lat = Math.abs(-dx * br.dirZ + dz * br.dirX);
        if (along >= -0.35 && along <= br.length + 0.35 && lat < 0.78) {
          return Math.max(groundHeight(x, z), br.baseY + 0.14);
        }
      }
      for (var si = 0; si < state.steppingStones.length; si++) {
        var st = state.steppingStones[si];
        if (Math.hypot(x - st.x, z - st.z) < 0.88) {
          return Terrain.WATER_Y + 0.14 + st.bobY;
        }
      }
      if (Terrain.isIceAt(x, z)) {
        return Terrain.ICE_Y;
      }
      return groundHeight(x, z);
    }

    function addFootprint(tName, x, z, yaw, scale, permanent, snowCover) {
      var pool = trackPools[tName];
      if (!pool) return;
      // Do not stamp footprints into flowing creek water
      if (Terrain.isCreekWaterAt(x, z)) {
        var onBridge = false;
        for (var bi = 0; bi < state.bridges.length; bi++) {
          var br = state.bridges[bi];
          if (!br.bridged) continue;
          var along = (x - br.hx) * br.dirX + (z - br.hz) * br.dirZ;
          var lat = Math.abs(-(x - br.hx) * br.dirZ + (z - br.hz) * br.dirX);
          if (along >= 0 && along <= br.length && lat < 0.55) onBridge = true;
        }
        if (!onBridge) return;
      }

      var onIce = Terrain.isIceAt(x, z);
      var effCover = onIce ? Math.max(snowCover || 0, 0.56) : (snowCover || 0.0);
      var effScale = (scale || 1.0) * (onIce ? 0.88 : 1.0);
      var py = surfaceHeightAt(x, z) + 0.014;

      var entry = {
        x: x,
        y: py,
        z: z,
        yaw: yaw,
        scale: effScale,
        life: 1.0,
        permanent: !!permanent,
        baseCover: effCover,
      };
      if (pool.entries.length < MAX_PRINTS_PER_TYPE) {
        pool.entries.push(entry);
      } else {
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
            // Permanent wild animal clue tracks never fade away in the open valley!
            if (e.permanent) continue;
            var rate = e.z < -15.0 ? fadeRate * 2.4 : fadeRate;
            for (var l = 0; l < lanterns.length; l++) {
              if (lanterns[l].lit && Math.hypot(e.x - lanterns[l].x, e.z - lanterns[l].z) < 5.0) {
                rate = 0;
                break;
              }
            }
            if (rate > 0) {
              var next = Math.max(0, e.life - dt * rate);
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

    // 3D Snow & Frost Burst Particles
    var burstPool = [];
    var puffGeom = new T.SphereGeometry(0.11, 7, 6);
    var puffMat = new T.MeshBasicMaterial({ color: 0xf7f8fa });
    for (var bi2 = 0; bi2 < 46; bi2++) {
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
        var spd = 0.7 + Math.random() * 2.0;
        b.mesh.position.set(
          x + (Math.random() - 0.5) * 0.4,
          y + Math.random() * 0.5,
          z + (Math.random() - 0.5) * 0.4
        );
        b.vx = Math.cos(ang) * spd;
        b.vy = 1.4 + Math.random() * 2.2;
        b.vz = Math.sin(ang) * spd;
        b.life = 0.001;
        b.maxLife = 0.55 + Math.random() * 0.35;
        b.mesh.visible = true;
      }
    }

    // 3D Falling Snowflakes System
    var snowPositions = new Float32Array(SNOW_FLAKES * 3);
    for (var si2 = 0; si2 < SNOW_FLAKES; si2++) {
      snowPositions[si2 * 3] = (Math.random() - 0.5) * 40;
      snowPositions[si2 * 3 + 1] = Math.random() * 15;
      snowPositions[si2 * 3 + 2] = (Math.random() - 0.5) * 40;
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

    // Hero Ranger + carried firewood stack on backpack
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

    var plotRingGeom = new T.RingGeometry(0.68, 0.84, 28);
    plotRingGeom.rotateX(-Math.PI * 0.5);
    var slotGhostGeom = new T.CylinderGeometry(0.08, 0.08, 0.42, 8);
    slotGhostGeom.rotateZ(Math.PI * 0.5);

    var dayBgColor = new T.Color(0xf4f5f8);
    var duskBgColor = new T.Color(0xd5d2e3);
    var workBgColor = new T.Color();

    var state = {
      level: null,
      time: 0,
      doorAngle: 0,
      targetDoorAngle: 0,
      doorHoldTimer: 0,
      hearthLevel: 1.1,
      woodStock: 0,
      currentDusk: 0.05,
      targetDusk: 0.05,
      solsticeActive: false,
      activeBiome: "courtyard",
      gustStrength: 0,
      gustSheltered: false,
      windVec: new T.Vector2(0.94, -0.18),
      camFocus: new T.Vector3(0, 0, 2.2),
      ranger: {
        x: doorFrontWorld.x + 0.3,
        z: doorFrontWorld.z + 0.9,
        vx: 0,
        vz: 0,
        onIce: false,
        hopTimer: 0,
        hopFromX: 0,
        hopFromZ: 0,
        hopToX: 0,
        hopToZ: 0,
        yaw: 0.15,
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
      breadcrumb: [],
      animals: [],
      woods: [],
      lanterns: [],
      oldSpots: [],
      yardPlots: [],
      homesteadBuilt: [],
      stakeProgress: {},
      stakeFeedCooldown: 0,
      steppingStones: [],
      bridges: [],
      thinIces: [],
      windShelters: [],
      obstacles: [],
      shakingTrees: [],
    };

    var treeBatches = {};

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
        var segSprint = sprintFromSeg >= 0 && i >= sprintFromSeg;
        var stride = segSprint ? baseStride * 1.82 : baseStride;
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

    // Visual 3D Courtyard Stake (shows filled vs empty 3D wood bundle pips right on the snow — zero buttons!)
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
        return;
      }

      if (assets.world.YardBuildStake) {
        var sm = LC.stylizeHierarchy(cloneAsset(assets.world.YardBuildStake), 0.024);
        plot.group.add(sm);
      }
      var ringMat = new T.MeshBasicMaterial({
        color: 0xd89643,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      var ringMesh = new T.Mesh(plotRingGeom, ringMat);
      ringMesh.position.y = 0.025;
      plot.group.add(ringMesh);
      plot.ring = ringMesh;

      // Render 3D wood slot pips (filled = real mini WoodBundle, unfilled = translucent amber slot!)
      var cost = plot.def.cost || 2;
      var prog = plot.progress || 0;
      for (var k = 0; k < cost; k++) {
        var ox = (k - (cost - 1) * 0.5) * 0.48;
        if (k < prog && assets.world.WoodBundle) {
          var wb = LC.stylizeHierarchy(cloneAsset(assets.world.WoodBundle), 0.020);
          wb.scale.setScalar(0.54);
          wb.position.set(ox, 0.03, 0.05);
          plot.group.add(wb);
        } else {
          var ghostMat = new T.MeshBasicMaterial({
            color: 0xd89643,
            transparent: true,
            opacity: 0.34,
          });
          var gm = new T.Mesh(slotGhostGeom, ghostMat);
          gm.position.set(ox, 0.11, 0.05);
          plot.group.add(gm);
        }
      }
    }

    function constructYardBuilding(buildingId, silent) {
      var plot = null;
      for (var i = 0; i < state.yardPlots.length; i++) {
        if (state.yardPlots[i].def.id === buildingId) {
          plot = state.yardPlots[i];
          break;
        }
      }
      if (!plot || plot.built) return false;

      plot.built = true;
      plot.progress = plot.def.cost;
      plot.popTimer = 0.48;
      if (state.homesteadBuilt.indexOf(buildingId) === -1) {
        state.homesteadBuilt.push(buildingId);
      }
      populateYardPlotVisual(plot, true);

      var px = plot.def.pos[0], pz = plot.def.pos[1];
      if (!silent) {
        spawnSnowBurst(px, groundHeight(px, pz) + 0.45, pz, 20);
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.spawnRing(chimneyWorldPos);
        if (plot.def.smokeBoost) {
          state.hearthLevel = Math.max(state.hearthLevel, 1.85);
          setTimeout(function () {
            smoke.spawnRing(chimneyWorldPos);
          }, 220);
        }
        if (Sound) {
          if (Sound.build) Sound.build();
          else Sound.cabinHome();
        }
      }

      // Anchor matching courtyard animal to its newly built home!
      if (plot.def.visitor) {
        state.animals.forEach(function (a) {
          if (a.meta.id === plot.def.visitor) {
            a.homeX = px;
            a.homeZ = pz + 1.15;
            if (a.state === "yard") {
              a.goalX = px;
              a.goalZ = pz + 1.15;
              a.wanderTimer = 4.5;
            }
          }
        });
      }

      if (!silent && callbacks && callbacks.onBuildingBuilt) {
        callbacks.onBuildingBuilt(plot.def);
      }
      return true;
    }

    function setSolsticeNight(forceActive, silent) {
      state.solsticeActive = typeof forceActive === "boolean" ? forceActive : !state.solsticeActive;
      if (state.solsticeActive) {
        state.targetDusk = 0.86;
        state.hearthLevel = 2.35;
        state.lanterns.forEach(function (ln) {
          ln.lit = true;
        });
        if (!silent) {
          chimneyTip.getWorldPosition(chimneyWorldPos);
          smoke.spawnRing(chimneyWorldPos);
          setTimeout(function () { smoke.spawnRing(chimneyWorldPos); }, 240);
          setTimeout(function () { smoke.spawnRing(chimneyWorldPos); }, 480);
          if (Sound) {
            if (Sound.festival) Sound.festival();
            else Sound.cabinHome();
          }
        }
      } else {
        state.targetDusk = 0.05;
        state.hearthLevel = state.homesteadBuilt.indexOf("woodshed") !== -1 ? 1.55 : 1.15;
        if (!silent && Sound) Sound.click();
      }
      return state.solsticeActive;
    }

    function triggerBridgePush(br) {
      if (!br || br.bridged || br.falling) return;
      br.falling = true;
      br.pitchVel = 0.75;
      if (br.ring) br.ring.visible = false;
      spawnSnowBurst(br.hx, br.baseY + 0.45, br.hz, 12);
      if (Sound) {
        Sound.wood();
        Sound.shake();
      }
    }

    function loadValley(valleyData, saveState) {
      while (levelGroup.children.length > 0) {
        levelGroup.remove(levelGroup.children[0]);
      }
      clearAllTracks();

      var sv = saveState || {};
      var metSet = Array.isArray(sv.metSpecies) ? sv.metSpecies : [];
      state.homesteadBuilt = Array.isArray(sv.builtStructures) ? sv.builtStructures.slice() : [];
      state.stakeProgress = Object.assign({}, sv.stakeProgress || {});
      state.woodStock = Math.max(0, Number(sv.woodStock) || 0);
      carriedWoodMesh.visible = state.woodStock > 0;

      var pushedIds = Array.isArray(sv.pushedBridges) ? sv.pushedBridges : [];
      var litIds = Array.isArray(sv.litLanterns) ? sv.litLanterns : [];
      var hasWoodshed = state.homesteadBuilt.indexOf("woodshed") !== -1;

      state.level = valleyData;
      state.solsticeActive = !!sv.solsticeActive;
      state.doorAngle = 0;
      state.targetDoorAngle = 0;
      state.doorHoldTimer = 0;
      state.hearthLevel = state.solsticeActive ? 2.35 : hasWoodshed ? 1.55 : 1.1 + metSet.length * 0.08;
      state.activeBiome = "courtyard";
      state.gustStrength = 0;
      state.gustSheltered = false;

      state.animals = [];
      state.woods = [];
      state.lanterns = [];
      state.oldSpots = [];
      state.yardPlots = [];
      state.steppingStones = [];
      state.bridges = [];
      state.thinIces = [];
      state.windShelters = [];
      state.shakingTrees = [];
      state.obstacles = [
        { x: -0.9, z: -0.5, r: 2.05 },
        { x: 0.9, z: 0.5, r: 2.05 },
      ];

      var wlen = Math.hypot(valleyData.wind[0], valleyData.wind[1]) || 1;
      state.windVec.set(valleyData.wind[0] / wlen, valleyData.wind[1] / wlen);
      var initDusk = state.solsticeActive ? 0.86 : valleyData.dusk;
      state.currentDusk = initDusk;
      state.targetDusk = initDusk;
      LC.uniforms.uDusk.value = initDusk;
      LC.uniforms.uHearthWarmth.value = state.hearthLevel;
      workBgColor.copy(dayBgColor).lerp(duskBgColor, initDusk);
      renderer.setClearColor(workBgColor, 1);

      // Place Ranger at Warm Cabin front path
      state.ranger.x = doorFrontWorld.x + 0.3;
      state.ranger.z = doorFrontWorld.z + 1.1;
      state.ranger.vx = 0;
      state.ranger.vz = 0;
      state.ranger.onIce = false;
      state.ranger.hopTimer = 0;
      state.ranger.yaw = 0.15;
      state.ranger.speed = 0;
      state.ranger.targetX = null;
      state.ranger.targetZ = null;
      state.ranger.dragging = false;
      state.breadcrumb = [];
      for (var bi = 0; bi < 110; bi++) {
        state.breadcrumb.push({ x: state.ranger.x, z: state.ranger.z, yaw: state.ranger.yaw });
      }
      rangerObj.position.set(state.ranger.x, surfaceHeightAt(state.ranger.x, state.ranger.z), state.ranger.z);
      rangerObj.rotation.y = state.ranger.yaw;
      state.camFocus.set(state.ranger.x * 0.6, 0, state.ranger.z * 0.6);

      // 1. Batch all 5 Tree Species (SnowPines + WhiteBirchTrees) via InstancedMesh!
      var groupedTrees = {
        SnowPineTall: [],
        SnowPineMid: [],
        SnowPineSmall: [],
        WhiteBirchTree: [],
        BirchSmall: [],
      };
      valleyData.trees.forEach(function (t) {
        if (groupedTrees[t.type]) groupedTrees[t.type].push(t);
        state.obstacles.push({ x: t.x, z: t.z, r: t.radius * 0.72, isTree: true });
      });

      Object.keys(groupedTrees).forEach(function (tType) {
        var list = groupedTrees[tType];
        if (!list.length || !assets.world[tType]) return;
        var batch = createMultiPrimitiveInstancer(assets.world[tType], list.length, 0.030, true, false);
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
        treeBatches[tType] = batch;
      });

      // 2. Rocks & North Ridge Windbreak Shelters
      valleyData.rocks.forEach(function (rk) {
        var rockMesh = LC.stylizeHierarchy(cloneAsset(assets.world[rk.type]), 0.032);
        rockMesh.position.set(rk.x, groundHeight(rk.x, rk.z) - 0.06, rk.z);
        rockMesh.rotation.y = rk.rot;
        rockMesh.scale.setScalar(rk.scale);
        levelGroup.add(rockMesh);
        var rad = rk.radius * 0.78;
        state.obstacles.push({ x: rk.x, z: rk.z, r: rad });
        if (rk.windShelter || rk.z < -15.0) {
          state.windShelters.push({ x: rk.x, z: rk.z, r: rk.radius });
        }
      });

      // 3. Environmental 3D Landmarks & Clues (Bird Feeder, Summit Cairn, Feathers, Wing-Sweep, Shells, Twigs)
      (valleyData.extraProps || []).forEach(function (ep) {
        if (!assets.world[ep.type]) return;
        var isFlat = !!ep.flatStamp || ep.type.indexOf("Track") === 0;
        var pm = LC.stylizeHierarchy(cloneAsset(assets.world[ep.type]), isFlat ? 0 : 0.026);
        pm.position.set(ep.x, groundHeight(ep.x, ep.z) + (isFlat ? 0.016 : 0), ep.z);
        pm.rotation.y = ep.rot || 0;
        if (ep.scale) pm.scale.setScalar(ep.scale);
        levelGroup.add(pm);
        if (ep.radius) {
          state.obstacles.push({ x: ep.x, z: ep.z, r: ep.radius });
        }
      });

      // 4. East Frozen Mirror Lake: Thin-Ice Patches & Lake Reed Bumpers
      (valleyData.thinIcePatches || []).forEach(function (tp) {
        if (!assets.world.ThinIcePatch) return;
        var pGroup = new T.Group();
        pGroup.position.set(tp.x, Terrain.ICE_Y + 0.008, tp.z);
        var slab = LC.stylizeHierarchy(cloneAsset(assets.world.ThinIcePatch), 0.018);
        pGroup.add(slab);
        var crack = assets.world.ThinIceCrack
          ? LC.stylizeHierarchy(cloneAsset(assets.world.ThinIceCrack), 0)
          : new T.Group();
        crack.position.y = 0.016;
        crack.visible = false;
        pGroup.add(crack);
        levelGroup.add(pGroup);

        state.thinIces.push({
          id: tp.id,
          x: tp.x,
          z: tp.z,
          r: tp.r || 1.85,
          safeX: tp.safeX,
          safeZ: tp.safeZ,
          group: pGroup,
          crackMesh: crack,
          cracked: false,
          standTimer: 0,
          brokenTimer: 0,
        });
      });

      (valleyData.lakeReeds || []).forEach(function (lr) {
        if (!assets.world.LakeReedDrift) return;
        var rm = LC.stylizeHierarchy(cloneAsset(assets.world.LakeReedDrift), 0.026);
        rm.position.set(lr.x, Terrain.ICE_Y - 0.02, lr.z);
        rm.rotation.y = lr.rot || 0;
        if (lr.scale) rm.scale.setScalar(lr.scale);
        levelGroup.add(rm);
        state.obstacles.push({ x: lr.x, z: lr.z, r: 0.72 * (lr.scale || 1), isBumper: true });
      });

      // 5. West Birch Creek: Stepping-Stone Fords & Pushable Cedar Log Bridges
      (valleyData.steppingStones || []).forEach(function (ss) {
        if (!assets.world.SteppingStone) return;
        var sm = LC.stylizeHierarchy(cloneAsset(assets.world.SteppingStone), 0.024);
        sm.position.set(ss.x, Terrain.WATER_Y + 0.02, ss.z);
        sm.rotation.y = ss.rot || 0;
        levelGroup.add(sm);
        state.steppingStones.push({
          x: ss.x,
          z: ss.z,
          mesh: sm,
          baseY: Terrain.WATER_Y + 0.02,
          bobY: 0,
          occupied: false,
        });
      });

      (valleyData.bridgeLogs || []).forEach(function (bl) {
        if (!assets.world.PushBridgeLog) return;
        var alreadyBridged = pushedIds.indexOf(bl.id) !== -1;
        var baseY = Math.max(Terrain.WATER_Y + 0.18, groundHeight(bl.hx, bl.hz) + 0.04);
        var hinge = new T.Group();
        hinge.position.set(bl.hx, baseY, bl.hz);
        hinge.rotation.y = bl.yaw;
        levelGroup.add(hinge);

        var pivot = new T.Group();
        var logMesh = LC.stylizeHierarchy(cloneAsset(assets.world.PushBridgeLog), 0.028);
        pivot.add(logMesh);
        pivot.rotation.x = alreadyBridged ? Math.PI * 0.5 : 0.24;
        hinge.add(pivot);

        var ringMesh = null;
        if (!alreadyBridged) {
          var rMat = new T.MeshBasicMaterial({
            color: 0xd89643,
            side: T.DoubleSide,
            transparent: true,
            opacity: 0.78,
          });
          ringMesh = new T.Mesh(plotRingGeom, rMat);
          ringMesh.position.set(bl.hx, groundHeight(bl.hx, bl.hz) + 0.03, bl.hz);
          levelGroup.add(ringMesh);
        }

        state.bridges.push({
          id: bl.id,
          hx: bl.hx,
          hz: bl.hz,
          baseY: baseY,
          dirX: bl.dirX,
          dirZ: bl.dirZ,
          length: bl.length || 4.5,
          pivot: pivot,
          ring: ringMesh,
          pitch: alreadyBridged ? Math.PI * 0.5 : 0.24,
          pitchVel: 0,
          falling: false,
          bridged: alreadyBridged,
        });
      });

      // 6. 4 In-World Cabin Courtyard Homestead Stakes / Buildings
      (Catalog.YARD_BUILDINGS || []).forEach(function (bDef) {
        var px = bDef.pos[0], pz = bDef.pos[1];
        var isBuilt = state.homesteadBuilt.indexOf(bDef.id) !== -1;
        var prog = isBuilt ? bDef.cost : Math.min(bDef.cost - 1, Number(state.stakeProgress[bDef.id]) || 0);
        var pGroup = new T.Group();
        pGroup.position.set(px, groundHeight(px, pz), pz);
        pGroup.rotation.y = bDef.rot || 0;
        levelGroup.add(pGroup);

        var plotObj = {
          def: bDef,
          group: pGroup,
          built: isBuilt,
          progress: prog,
          ring: null,
          popTimer: 0,
        };
        populateYardPlotVisual(plotObj, isBuilt);
        state.yardPlots.push(plotObj);
        state.obstacles.push({ x: px, z: pz, r: bDef.radius || 0.85 });
      });

      // 7. Renewable Firewood Bundles across all 4 biomes
      valleyData.woods.forEach(function (wp) {
        var wm = LC.stylizeHierarchy(cloneAsset(assets.world.WoodBundle), 0.026);
        wm.position.set(wp[0], surfaceHeightAt(wp[0], wp[1]), wp[1]);
        wm.rotation.y = (wp[0] * 1.7 + wp[1]) % Math.PI;
        levelGroup.add(wm);
        state.woods.push({ x: wp[0], z: wp[1], mesh: wm, collected: false, respawnTimer: 0 });
      });

      // 8. Courtyard & North Ridge Trail Lanterns
      valleyData.lanterns.forEach(function (lp, lIdx) {
        var lm = LC.stylizeHierarchy(cloneAsset(assets.world.TrailLantern), 0.026);
        lm.position.set(lp[0], groundHeight(lp[0], lp[1]), lp[1]);
        lm.rotation.y = Math.atan2(-lp[0], -lp[1]);
        levelGroup.add(lm);
        var isCourtyardLantern = Math.hypot(lp[0], lp[1] - 2.0) < 9.5;
        var isLit = state.solsticeActive || isCourtyardLantern || litIds.indexOf(lIdx) !== -1;
        state.lanterns.push({ idx: lIdx, x: lp[0], z: lp[1], mesh: lm, lit: isLit });
      });

      // 9. Snow-Dusted Pale Old Trails
      (valleyData.oldTrails || []).forEach(function (ot) {
        var oMeta = Catalog.byId(ot.species);
        stampTrailAlongWaypoints(oMeta.trackName, oMeta, ot.waypoints, {
          snowCover: typeof ot.snowCover === "number" ? ot.snowCover : 0.78,
          stopMargin: 0.55,
        });
        var ox = ot.end[0], oz = ot.end[1];
        var propName = ot.prop || "TreeStump";
        if (assets.world[propName]) {
          var om = LC.stylizeHierarchy(cloneAsset(assets.world[propName]), 0.026);
          om.position.set(ox, groundHeight(ox, oz), oz);
          om.rotation.y = 0.4;
          if (propName === "SnowMound") om.scale.set(0.95, 0.55, 0.95);
          levelGroup.add(om);
        }
      });

      // 10. All 9 Winter Animals: Rescued ones live in your Courtyard; Unrescued ones await at the end of their biome trails!
      valleyData.targets.forEach(function (tgt, idx) {
        var meta = Catalog.byId(tgt.species);
        var alreadyHome = metSet.indexOf(meta.id) !== -1;
        var homeB = meta.yardStructure ? Catalog.buildingById(meta.yardStructure) : null;
        var hasHomeB = homeB && state.homesteadBuilt.indexOf(homeB.id) !== -1;

        if (alreadyHome) {
          var ang = (idx / 9) * Math.PI * 2 + 0.4;
          var ax = hasHomeB ? homeB.pos[0] + 0.4 : Math.cos(ang) * 4.2;
          var az = hasHomeB ? homeB.pos[1] + 1.2 : Math.sin(ang) * 3.6 + 2.4;
          var aHome = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
          aHome.scale.setScalar(meta.scale);
          aHome.position.set(ax, surfaceHeightAt(ax, az), az);
          levelGroup.add(aHome);

          state.animals.push({
            index: idx,
            meta: meta,
            mesh: aHome,
            rig: bindCharacterRig(aHome),
            homeX: hasHomeB ? homeB.pos[0] : 0,
            homeZ: hasHomeB ? homeB.pos[1] + 1.15 : 2.5,
            spotX: ax,
            spotZ: az,
            x: ax,
            y: surfaceHeightAt(ax, az),
            z: az,
            yaw: ang + Math.PI,
            phase: idx * 1.4,
            stepDist: 0,
            state: "yard",
            timer: 0,
            wanderTimer: 1.2 + idx * 0.6,
            goalX: ax,
            goalZ: az,
            hideProp: null,
            orderInLine: -1,
          });
          return;
        }

        // Unrescued: stamp crisp 3D footprint trail & place hiding spot in its biome!
        stampTrailAlongWaypoints(meta.trackName, meta, tgt.waypoints, {
          sprintFromSeg: typeof tgt.sprintFromSeg === "number" ? tgt.sprintFromSeg : -1,
          strideMult: tgt.strideMult || 1.0,
        });

        var hx = tgt.pos[0];
        var hz = tgt.pos[1];
        var hy = groundHeight(hx, hz);
        var coverKind = tgt.coverKind || meta.hideType;
        var builtCover = buildCoverPropForAnimal(coverKind, hx, hy, hz);
        var animalOffset = builtCover.animalOffset;

        var aWild = LC.stylizeHierarchy(cloneAsset(assets.chars[meta.modelName]), 0.026);
        aWild.scale.setScalar(meta.scale);
        aWild.position.set(hx + animalOffset.x, hy + animalOffset.y, hz + animalOffset.z);
        aWild.rotation.y = animalOffset.yaw;
        levelGroup.add(aWild);

        state.animals.push({
          index: idx,
          meta: meta,
          coverKind: coverKind,
          mesh: aWild,
          rig: bindCharacterRig(aWild),
          homeX: hasHomeB ? homeB.pos[0] : 0,
          homeZ: hasHomeB ? homeB.pos[1] + 1.15 : 2.5,
          spotX: hx,
          spotZ: hz,
          x: hx + animalOffset.x,
          y: hy + animalOffset.y,
          z: hz + animalOffset.z,
          yaw: animalOffset.yaw,
          phase: idx * 1.9,
          stepDist: 0,
          state: "hiding",
          timer: 0,
          wanderTimer: 2.0,
          goalX: 0,
          goalZ: 2.5,
          hideProp: builtCover.hideProp,
          orderInLine: -1,
        });
      });
    }

    // Raycasting from screen pointer onto local terrain height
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
      hitPlane.constant = -surfaceHeightAt(state.ranger.x, state.ranger.z);
      var hit = raycaster.ray.intersectPlane(hitPlane, hitVec);
      return hit ? { x: hit.x, z: hit.z } : null;
    }

    function rescueAnimal(a) {
      if (a.state !== "hiding") return;
      a.state = "celebrate";
      a.mesh.visible = true;
      a.timer = 0.65;
      var rescuedParade = state.animals.filter(function (x) {
        return x.state === "following" || x.state === "celebrate";
      }).length;
      a.orderInLine = rescuedParade;

      spawnSnowBurst(a.spotX, surfaceHeightAt(a.spotX, a.spotZ) + 0.35, a.spotZ, 18);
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
        callbacks.onRescue(a.meta);
      }
    }

    function returnToCabin() {
      var r = state.ranger;
      r.x = doorFrontWorld.x + 0.3;
      r.z = doorFrontWorld.z + 1.1;
      r.vx = 0;
      r.vz = 0;
      r.targetX = null;
      r.targetZ = null;
      r.hopTimer = 0;
      for (var i = 0; i < state.breadcrumb.length; i++) {
        state.breadcrumb[i].x = r.x;
        state.breadcrumb[i].z = r.z;
      }
      state.animals.forEach(function (a, idx) {
        if (a.state === "following" || a.state === "celebrate") {
          a.x = r.x + (idx % 2 === 0 ? -0.9 : 0.9);
          a.z = r.z + 0.8;
        }
      });
      spawnSnowBurst(r.x, surfaceHeightAt(r.x, r.z) + 0.3, r.z, 14);
      if (Sound) Sound.puff();
    }

    function handleTapAt(wx, wz) {
      if (!state.level) return;

      // 1. Tapping Warm Cabin puffs smoke rings!
      if (Math.hypot(wx, wz) < 2.8) {
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.spawnRing(chimneyWorldPos);
        state.hearthLevel = Math.min(2.4, state.hearthLevel + 0.22);
        if (Sound) Sound.puff();
        return;
      }

      // 2. Tapping Bird Feeder scatters seeds & calls courtyard animals over!
      if (Math.hypot(wx - 2.85, wz - 2.35) < 1.35) {
        spawnSnowBurst(2.85, 1.15, 2.35, 10);
        state.animals.forEach(function (ya, idx) {
          if (ya.state === "yard") {
            var ang = (idx / Math.max(1, state.animals.length)) * Math.PI * 2;
            ya.goalX = 2.85 + Math.cos(ang) * 1.6;
            ya.goalZ = 2.35 + Math.sin(ang) * 1.6;
            ya.wanderTimer = 4.5;
          }
        });
        if (Sound) Sound.wood();
        return;
      }

      // 3. Tapping built Winter Solstice Lantern Shed toggles Winter Solstice Lantern Night!
      for (var pi = 0; pi < state.yardPlots.length; pi++) {
        var yp = state.yardPlots[pi];
        var px = yp.def.pos[0], pz = yp.def.pos[1];
        if (yp.built && Math.hypot(wx - px, wz - pz) < (yp.def.radius || 0.9) + 0.85) {
          spawnSnowBurst(px, 0.8, pz, 10);
          if (yp.def.unlocksSolstice) {
            if (callbacks && callbacks.onToggleSolstice) callbacks.onToggleSolstice();
            else setSolsticeNight();
            return;
          }
          if (yp.def.visitor) {
            state.animals.forEach(function (ya) {
              if (ya.meta.id === yp.def.visitor && ya.state === "yard") {
                ya.goalX = px + 0.3;
                ya.goalZ = pz + 1.1;
                ya.wanderTimer = 5.0;
                if (Sound) Sound.animal(ya.meta.soundType);
              }
            });
            return;
          }
        }
      }

      // 4. Tapping an unpushed PushBridgeLog when Ranger is nearby pushes it down!
      for (var bi = 0; bi < state.bridges.length; bi++) {
        var br = state.bridges[bi];
        if (!br.bridged && !br.falling && Math.hypot(wx - br.hx, wz - br.hz) < 1.85) {
          if (Math.hypot(state.ranger.x - br.hx, state.ranger.z - br.hz) < 3.6) {
            triggerBridgePush(br);
            return;
          }
        }
      }

      // 5. Tapping a hiding wild animal when close rescues it; tapping a courtyard animal invites it to follow!
      for (var ai = 0; ai < state.animals.length; ai++) {
        var a = state.animals[ai];
        if (a.state === "hiding" && Math.hypot(wx - a.spotX, wz - a.spotZ) < 1.9) {
          if (Math.hypot(state.ranger.x - a.spotX, state.ranger.z - a.spotZ) < 3.6) {
            rescueAnimal(a);
            return;
          }
        } else if ((a.state === "yard" || (a.state === "following" && Math.hypot(a.x, a.z - 2.0) < 12.0)) && Math.hypot(wx - a.x, wz - a.z) < 1.45) {
          if (a.state === "yard") {
            a.state = "following";
            a.orderInLine = 1;
          } else {
            a.state = "yard";
          }
          spawnSnowBurst(a.x, surfaceHeightAt(a.x, a.z) + 0.3, a.z, 10);
          if (Sound) Sound.animal(a.meta.soundType);
          return;
        }
      }

      // 6. Otherwise walk/glide toward tapped snow point
      var R = state.level.radius + 1.2;
      var d = Math.hypot(wx, wz);
      if (d > R) {
        wx = (wx / d) * R;
        wz = (wz / d) * R;
      }
      state.ranger.targetX = wx;
      state.ranger.targetZ = wz;
      tapMarker.position.set(wx, surfaceHeightAt(wx, wz) + 0.03, wz);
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
      var rect = canvas.parentElement
        ? canvas.parentElement.getBoundingClientRect()
        : { width: root.innerWidth, height: root.innerHeight };
      var w = Math.max(320, Math.floor(rect.width));
      var h = Math.max(240, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      var aspect = w / h;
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
      targetZoom = farMode ? 20.4 : 11.0;
      return farMode;
    }

    function canCrossCreekAt(nx, nz) {
      if (!Terrain.isCreekWaterAt(nx, nz)) return true;
      for (var si = 0; si < state.steppingStones.length; si++) {
        var st = state.steppingStones[si];
        if (Math.hypot(nx - st.x, nz - st.z) < 1.08) return true;
      }
      for (var bi = 0; bi < state.bridges.length; bi++) {
        var br = state.bridges[bi];
        if (!br.bridged) continue;
        var dx = nx - br.hx;
        var dz = nz - br.hz;
        var along = dx * br.dirX + dz * br.dirZ;
        var lat = Math.abs(-dx * br.dirZ + dz * br.dirX);
        if (along >= -0.45 && along <= br.length + 0.45 && lat < 0.88) return true;
      }
      return false;
    }

    function resolveCollisions(nx, nz) {
      var R = state.level ? state.level.radius + 0.8 : 54;
      var dist0 = Math.hypot(nx, nz);
      if (dist0 > R) {
        nx = (nx / dist0) * R;
        nz = (nz / dist0) * R;
      }

      // Keep character on dry creek bank unless stepping on stones or a fallen cedar log bridge!
      if (!canCrossCreekAt(nx, nz)) {
        var cx = Terrain.creekCenterX(nz);
        var side = nx >= cx ? 1 : -1;
        nx = cx + side * (Terrain.CREEK.waterHalfW + 0.05);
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
          if (ob.isBumper && state.ranger.onIce) {
            // Soft cushion bounce off lake reed drift bumpers!
            var nxNorm = dx / d, nzNorm = dz / d;
            var dot = state.ranger.vx * nxNorm + state.ranger.vz * nzNorm;
            if (dot < 0) {
              state.ranger.vx -= 1.35 * dot * nxNorm;
              state.ranger.vz -= 1.35 * dot * nzNorm;
            }
          }
        }
      }
      return { x: nx, z: nz };
    }

    function isShelteredFromGust(x, z) {
      // Wind gusts blow West -> East (+X); standing on the +X lee side of any CragRock shields you!
      for (var i = 0; i < state.windShelters.length; i++) {
        var sh = state.windShelters[i];
        var dx = x - sh.x;
        var dz = Math.abs(z - sh.z);
        if (dx > 0.2 && dx < sh.r + 3.4 && dz < sh.r + 0.95) {
          return true;
        }
      }
      return false;
    }

    function update(dt, keysVec) {
      if (!state.level) return;
      state.time += dt;
      LC.uniforms.uTime.value = state.time;

      var r = state.ranger;

      // Biome detection & subtle northern twilight atmosphere blend
      var curBiome = Terrain.biomeAt(r.x, r.z);
      if (curBiome !== state.activeBiome) {
        state.activeBiome = curBiome;
        if (callbacks && callbacks.onBiomeEnter) {
          callbacks.onBiomeEnter(curBiome);
        }
      }

      var ridgeTwilight = !state.solsticeActive && r.z < -16.0 ? clamp((-16.0 - r.z) / 34.0, 0, 1) * 0.42 : 0;
      var desiredDusk = state.solsticeActive ? 0.86 : 0.05 + ridgeTwilight;
      state.targetDusk = desiredDusk;

      if (Math.abs(state.currentDusk - state.targetDusk) > 0.002) {
        state.currentDusk += (state.targetDusk - state.currentDusk) * Math.min(1, dt * 2.2);
        LC.uniforms.uDusk.value = state.currentDusk;
        workBgColor.copy(dayBgColor).lerp(duskBgColor, state.currentDusk);
        renderer.setClearColor(workBgColor, 1);
      }

      // Courtyard Homestead Plot Ring Pulse & Pop-In
      for (var ypi = 0; ypi < state.yardPlots.length; ypi++) {
        var ypl = state.yardPlots[ypi];
        if (ypl.ring) {
          var rsc = 1.0 + 0.08 * Math.sin(state.time * 3.4 + ypi);
          ypl.ring.scale.set(rsc, 1, rsc);
        }
        if (ypl.popTimer > 0) {
          ypl.popTimer = Math.max(0, ypl.popTimer - dt);
          var pt = 1.0 - ypl.popTimer / 0.48;
          var popScale = pt < 0.7 ? 0.35 + (pt / 0.7) * 0.77 : 1.12 - ((pt - 0.7) / 0.3) * 0.12;
          ypl.group.scale.setScalar(popScale);
        } else {
          ypl.group.scale.setScalar(1.0);
        }
      }

      // Pushable Cedar Log Bridges gravity fall animation
      for (var bri = 0; bri < state.bridges.length; bri++) {
        var br = state.bridges[bri];
        if (br.ring && !br.bridged) {
          var bsc = 1.0 + 0.09 * Math.sin(state.time * 3.8 + bri);
          br.ring.scale.set(bsc, 1, bsc);
        }
        if (br.falling) {
          br.pitchVel += 5.4 * dt;
          br.pitch += br.pitchVel * dt;
          if (br.pitch >= Math.PI * 0.5) {
            br.pitch = Math.PI * 0.5;
            br.falling = false;
            br.bridged = true;
            var farX = br.hx + br.dirX * (br.length * 0.85);
            var farZ = br.hz + br.dirZ * (br.length * 0.85);
            spawnSnowBurst(farX, br.baseY + 0.25, farZ, 20);
            if (Sound) Sound.cabinHome();
            if (callbacks && callbacks.onBridgePushed) {
              callbacks.onBridgePushed(br.id);
            }
          }
          br.pivot.rotation.x = br.pitch;
        }
      }

      // Zoom & tap marker transitions
      if (Math.abs(zoomView - targetZoom) > 0.01) {
        zoomView += (targetZoom - zoomView) * Math.min(1, dt * 7.5);
        resize();
      }
      if (ringMarkerMat.opacity > 0.01) {
        ringMarkerMat.opacity = Math.max(0, ringMarkerMat.opacity - dt * 1.1);
        var ms = 1.0 + (0.72 - ringMarkerMat.opacity) * 0.6;
        tapMarker.scale.set(ms, 1, ms);
      }

      // Cabin door hinge & hearth warmth
      if (state.doorHoldTimer > 0) {
        state.doorHoldTimer = Math.max(0, state.doorHoldTimer - dt);
      }
      var anyParade = state.animals.some(function (a) {
        return a.state === "following" || a.state === "celebrate";
      });
      state.targetDoorAngle = state.doorHoldTimer > 0 ? 1.22 : anyParade ? 0.52 : 0.0;
      state.doorAngle += (state.targetDoorAngle - state.doorAngle) * Math.min(1, dt * 6.0);
      if (cabinDoorPivot) cabinDoorPivot.rotation.y = -state.doorAngle;

      LC.uniforms.uHearthWarmth.value = state.hearthLevel + 0.08 * Math.sin(state.time * 4.5);
      if (cabinWinGlow) {
        cabinWinGlow.traverse(function (m) {
          if (m.isMesh && m.material && m.material.color) {
            var pulse = 0.92 + 0.08 * Math.sin(state.time * 5.2);
            m.material.color.setRGB(0.98 * pulse, 0.71 * pulse, 0.28 * pulse);
          }
        });
      }

      // North Windy Ridge Gust Cycle & Visual 3D Wind Ribbons
      var inRidgeWindZone = r.z < -15.5;
      var gustCycle = state.time % 5.8;
      var rawGust =
        gustCycle > 3.2
          ? Math.sin(((gustCycle - 3.2) / 2.6) * Math.PI)
          : 0;
      state.gustStrength = inRidgeWindZone ? rawGust : 0;
      state.gustSheltered = inRidgeWindZone && isShelteredFromGust(r.x, r.z);

      var showStreaks = r.z < -11.5 && rawGust > 0.06;
      streakMat.opacity = showStreaks ? rawGust * 0.62 : 0;
      for (var wsi2 = 0; wsi2 < windStreaks.length; wsi2++) {
        var ws = windStreaks[wsi2];
        ws.mesh.visible = showStreaks;
        if (showStreaks) {
          ws.ox += ws.spd * dt * (0.5 + 0.8 * rawGust);
          if (ws.ox > 16) ws.ox -= 32;
          var wxp = state.camFocus.x + ws.ox;
          var wzp = Math.min(-13.0, state.camFocus.z + ws.oz);
          ws.mesh.position.set(wxp, groundHeight(wxp, wzp) + ws.oy, wzp);
        }
      }

      // 1. Move Winter Ranger (hop-recovery from cracked thin ice, ice-gliding momentum, or crisp snow walk)
      if (r.hopTimer > 0) {
        r.hopTimer = Math.max(0, r.hopTimer - dt);
        var ht = 1.0 - r.hopTimer / 0.46;
        r.x = r.hopFromX + (r.hopToX - r.hopFromX) * ht;
        r.z = r.hopFromZ + (r.hopToZ - r.hopFromZ) * ht;
        var hopArc = Math.sin(ht * Math.PI) * 0.95;
        rangerObj.position.set(r.x, surfaceHeightAt(r.x, r.z) + hopArc, r.z);
        animateRig(rangerRig, "ranger", state.time * 10, 0.8, state.time, "walk");
      } else {
        var moveX = 0, moveZ = 0;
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
          if (tdist < 0.28) {
            r.targetX = null;
            r.targetZ = null;
          } else {
            moveX = tdx / tdist;
            moveZ = tdz / tdist;
          }
        }

        var mag = Math.hypot(moveX, moveZ);
        if (mag > 1) {
          moveX /= mag;
          moveZ /= mag;
          mag = 1;
        }

        r.onIce = Terrain.isIceAt(r.x, r.z);
        var maxSpeed = r.onIce ? 5.85 : 4.45;
        var desiredVx = moveX * maxSpeed;
        var desiredVz = moveZ * maxSpeed;

        if (r.onIce) {
          // Smooth ice-skating inertia on East Frozen Mirror Lake!
          var accel = mag > 0.02 ? 3.2 : 0.75;
          r.vx += (desiredVx - r.vx) * Math.min(1, dt * accel);
          r.vz += (desiredVz - r.vz) * Math.min(1, dt * accel);
        } else {
          r.vx += (desiredVx - r.vx) * Math.min(1, dt * 16.0);
          r.vz += (desiredVz - r.vz) * Math.min(1, dt * 16.0);
        }

        // Apply North Windy Ridge lateral gust drift if exposed (unsheltered)!
        var gustDriftX = state.gustStrength > 0.15 && !state.gustSheltered ? state.gustStrength * 2.35 : 0;

        var stepDx = (r.vx + gustDriftX) * dt;
        var stepDz = r.vz * dt;
        if (Math.hypot(stepDx, stepDz) > 0.0004) {
          var prevX = r.x, prevZ = r.z;
          var nextPos = resolveCollisions(r.x + stepDx, r.z + stepDz);
          var actualDist = Math.hypot(nextPos.x - prevX, nextPos.z - prevZ);
          r.x = nextPos.x;
          r.z = nextPos.z;
          r.speed = actualDist / Math.max(0.001, dt);

          if (Math.hypot(r.vx, r.vz) > 0.22) {
            r.yaw = lerpAngle(r.yaw, Math.atan2(r.vx, r.vz), Math.min(1, dt * (r.onIce ? 8.5 : 13.0)));
          }
          r.phase += actualDist * 3.8;
          r.stepDist += actualDist;

          var stepInterval = r.onIce ? 0.92 : 0.62;
          if (r.stepDist >= stepInterval) {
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
              r.onIce ? 0.65 : 0.0
            );
            if (!r.onIce && Sound) Sound.step();
          }

          //Record breadcrumb trail for following animal parade
          var head = state.breadcrumb[0];
          if (!head || Math.hypot(r.x - head.x, r.z - head.z) > 0.28) {
            state.breadcrumb.unshift({ x: r.x, z: r.z, yaw: r.yaw });
            if (state.breadcrumb.length > 130) state.breadcrumb.pop();
          }
        } else {
          r.speed *= Math.max(0, 1 - dt * 12);
        }

        rangerObj.position.set(r.x, surfaceHeightAt(r.x, r.z), r.z);
        rangerObj.rotation.y = r.yaw;
        animateRig(rangerRig, "ranger", r.phase, r.speed / maxSpeed, state.time, r.onIce ? "glide" : "walk");
      }

      // 2. East Frozen Lake Thin-Ice Cracking & Playful Pop-Hop onto Safe Island Bank!
      for (var tii = 0; tii < state.thinIces.length; tii++) {
        var ti = state.thinIces[tii];
        if (ti.brokenTimer > 0) {
          ti.brokenTimer = Math.max(0, ti.brokenTimer - dt);
          ti.group.position.y = Terrain.ICE_Y - 0.05;
          if (ti.brokenTimer <= 0) {
            ti.cracked = false;
            ti.standTimer = 0;
            ti.crackMesh.visible = false;
            ti.group.position.y = Terrain.ICE_Y + 0.008;
          }
          continue;
        }
        var dIce = Math.hypot(r.x - ti.x, r.z - ti.z);
        if (r.hopTimer <= 0 && dIce < ti.r - 0.12) {
          if (!ti.cracked) {
            ti.cracked = true;
            ti.crackMesh.visible = true;
            spawnSnowBurst(ti.x, Terrain.ICE_Y + 0.12, ti.z, 8);
            if (Sound) Sound.wood();
          }
          // Gliding fast (> 3.6 m/s) lets you skim safely across; lingering cracks through!
          var lingerRate = r.speed > 3.6 ? 0.32 : 1.0;
          ti.standTimer += dt * lingerRate;
          ti.group.position.y = Terrain.ICE_Y + 0.008 + Math.sin(state.time * 36.0) * 0.012;
          if (ti.standTimer > 0.78) {
            ti.brokenTimer = 4.5;
            spawnSnowBurst(r.x, Terrain.ICE_Y + 0.25, r.z, 22);
            if (Sound) Sound.shake();
            r.vx = 0;
            r.vz = 0;
            r.targetX = null;
            r.targetZ = null;
            r.hopFromX = r.x;
            r.hopFromZ = r.z;
            r.hopToX = ti.safeX;
            r.hopToZ = ti.safeZ;
            r.hopTimer = 0.46;
          }
        } else if (ti.standTimer > 0) {
          ti.standTimer = Math.max(0, ti.standTimer - dt * 0.8);
          ti.group.position.y = Terrain.ICE_Y + 0.008;
        }
      }

      // 3. West Birch Creek: Stepping-Stone Bobbing & Automatic Proximity Push on Cedar Log Bridges
      for (var ssi = 0; ssi < state.steppingStones.length; ssi++) {
        var stn = state.steppingStones[ssi];
        var onStone = Math.hypot(r.x - stn.x, r.z - stn.z) < 0.86;
        if (!onStone) {
          for (var sai = 0; sai < state.animals.length; sai++) {
            var sa = state.animals[sai];
            if (sa.state === "following" && Math.hypot(sa.x - stn.x, sa.z - stn.z) < 0.82) {
              onStone = true;
              break;
            }
          }
        }
        if (onStone && !stn.occupied) {
          stn.occupied = true;
          spawnSnowBurst(stn.x, Terrain.WATER_Y + 0.16, stn.z, 4);
          if (Sound) Sound.step();
        } else if (!onStone) {
          stn.occupied = false;
        }
        var targetBob = onStone ? -0.055 : 0.0;
        stn.bobY += (targetBob - stn.bobY) * Math.min(1, dt * 14.0);
        stn.mesh.position.y = stn.baseY + stn.bobY;
      }

      for (var bpi = 0; bpi < state.bridges.length; bpi++) {
        var brp = state.bridges[bpi];
        if (!brp.bridged && !brp.falling && Math.hypot(r.x - brp.hx, r.z - brp.hz) < 1.85) {
          triggerBridgePush(brp);
        }
      }

      // 4. Firewood Bundle Pickups & Automatic In-World Courtyard Stake Building (Zero UI Buttons!)
      for (var wi = 0; wi < state.woods.length; wi++) {
        var wd = state.woods[wi];
        if (wd.collected && wd.respawnTimer > 0) {
          wd.respawnTimer -= dt;
          if (wd.respawnTimer <= 0) {
            wd.collected = false;
            wd.mesh.visible = true;
            spawnSnowBurst(wd.x, surfaceHeightAt(wd.x, wd.z) + 0.25, wd.z, 6);
          }
        }
        if (!wd.collected && Math.hypot(r.x - wd.x, r.z - wd.z) < 1.35) {
          wd.collected = true;
          wd.mesh.visible = false;
          wd.respawnTimer = 42.0;
          state.woodStock++;
          carriedWoodMesh.visible = true;
          spawnSnowBurst(wd.x, surfaceHeightAt(wd.x, wd.z) + 0.25, wd.z, 8);
          if (Sound) Sound.wood();
          if (callbacks && callbacks.onWoodChange) callbacks.onWoodChange(state.woodStock);
        }
      }

      if (state.stakeFeedCooldown > 0) {
        state.stakeFeedCooldown = Math.max(0, state.stakeFeedCooldown - dt);
      }
      if (state.woodStock > 0 && state.stakeFeedCooldown <= 0) {
        for (var ysi = 0; ysi < state.yardPlots.length; ysi++) {
          var plot = state.yardPlots[ysi];
          if (plot.built) continue;
          var px2 = plot.def.pos[0], pz2 = plot.def.pos[1];
          if (Math.hypot(r.x - px2, r.z - pz2) < (plot.def.radius || 0.85) + 1.45) {
            state.woodStock--;
            carriedWoodMesh.visible = state.woodStock > 0;
            plot.progress = (plot.progress || 0) + 1;
            state.stakeProgress[plot.def.id] = plot.progress;
            state.stakeFeedCooldown = 0.34;
            spawnSnowBurst(px2, groundHeight(px2, pz2) + 0.3, pz2, 10);
            if (Sound) Sound.wood();
            if (callbacks && callbacks.onWoodChange) callbacks.onWoodChange(state.woodStock);
            if (callbacks && callbacks.onStakeProgress) {
              callbacks.onStakeProgress(plot.def, plot.progress, plot.def.cost);
            }
            if (plot.progress >= plot.def.cost) {
              constructYardBuilding(plot.def.id, false);
            } else {
              populateYardPlotVisual(plot, false);
            }
            break;
          }
        }
      }

      // 5. Light Trail Lanterns on proximity
      for (var li = 0; li < state.lanterns.length; li++) {
        var ln = state.lanterns[li];
        if (!ln.lit && Math.hypot(r.x - ln.x, r.z - ln.z) < 2.4) {
          ln.lit = true;
          spawnSnowBurst(ln.x, groundHeight(ln.x, ln.z) + 1.1, ln.z, 6);
          if (Sound) Sound.wood();
          if (callbacks && callbacks.onLanternLit) callbacks.onLanternLit(ln.idx);
        }
      }

      // 6. Update All 9 Animals (Hiding -> Celebrate -> Following Parade -> Seamless Living Courtyard!)
      var newlyHomed = [];
      var nearCabinHome = Math.hypot(r.x - doorFrontWorld.x, r.z - doorFrontWorld.z) < 3.6 || Math.hypot(r.x, r.z - 2.2) < 4.1;

      for (var ai2 = 0; ai2 < state.animals.length; ai2++) {
        var a = state.animals[ai2];
        if (a.state === "hiding") {
          if (a.hideProp && (a.coverKind || a.meta.hideType) === "mound") {
            var br2 = 1.0 + 0.045 * Math.sin(state.time * 4.2 + ai2);
            a.hideProp.scale.set(1.0, br2, 1.0);
          }
          animateRig(a.rig, a.meta.id, a.phase, 0, state.time, "hiding");
          if (Math.hypot(r.x - a.spotX, r.z - a.spotZ) < 2.2) {
            rescueAnimal(a);
          }
        } else if (a.state === "celebrate") {
          a.timer -= dt;
          var jumpT = 1.0 - Math.max(0, a.timer) / 0.65;
          var arc = Math.sin(jumpT * Math.PI) * 0.55;
          a.x += (a.spotX - a.x) * Math.min(1, dt * 6);
          a.z += (a.spotZ + 0.7 - a.z) * Math.min(1, dt * 6);
          a.mesh.position.set(a.x, surfaceHeightAt(a.x, a.z) + arc, a.z);
          a.yaw = lerpAngle(a.yaw, Math.atan2(r.x - a.x, r.z - a.z), Math.min(1, dt * 10));
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, state.time * 12, 0.8, state.time, "celebrate");
          if (a.timer <= 0) {
            a.state = "following";
          }
        } else if (a.state === "following") {
          // Seamless Homecoming when bringing wild-rescued animal(s) back to the Cabin Courtyard!
          if (nearCabinHome && a.hideProp !== null) {
            a.hideProp = null; // marks it as permanently homed in courtyard!
            a.state = "yard";
            a.wanderTimer = 1.6;
            a.goalX = a.homeX || (Math.random() - 0.5) * 4.0;
            a.goalZ = a.homeZ || 3.2;
            newlyHomed.push(a.meta);
            spawnSnowBurst(a.x, surfaceHeightAt(a.x, a.z) + 0.35, a.z, 14);
            continue;
          }

          var crumbIdx = Math.min(state.breadcrumb.length - 1, Math.max(1, a.orderInLine) * 8);
          var goal = state.breadcrumb[crumbIdx] || { x: r.x, z: r.z };
          var fdx = goal.x - a.x;
          var fdz = goal.z - a.z;
          var fdist = Math.hypot(fdx, fdz);
          var fspd = 0;
          var aOnIce = Terrain.isIceAt(a.x, a.z);
          if (fdist > 0.22) {
            var stepMove = Math.min(fdist - 0.16, (aOnIce ? 5.6 : 4.6) * dt);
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
          a.mesh.position.set(a.x, surfaceHeightAt(a.x, a.z), a.z);
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, a.phase, fspd / 4.2, state.time, aOnIce && a.meta.id === "otter" ? "glide" : "following");
        } else if (a.state === "yard") {
          if (state.solsticeActive) {
            var yardResidents = state.animals.filter(function (x) { return x.state === "yard"; });
            var yIdx = Math.max(0, yardResidents.indexOf(a));
            var circleAng = (yIdx / Math.max(1, yardResidents.length)) * Math.PI * 2 + state.time * 0.34;
            a.goalX = Math.cos(circleAng) * 3.8;
            a.goalZ = 3.2 + Math.sin(circleAng) * 2.8;
          } else {
            a.wanderTimer -= dt;
            if (a.wanderTimer <= 0) {
              a.wanderTimer = 2.8 + Math.random() * 3.6;
              var wang = Math.random() * Math.PI * 2;
              var hrad = 1.4 + Math.random() * 3.2;
              a.goalX = (a.homeX || 0) + Math.cos(wang) * hrad;
              a.goalZ = (a.homeZ || 2.8) + Math.sin(wang) * hrad;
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
              addFootprint(a.meta.trackName, a.x, a.z, a.yaw + Math.PI, 0.94, false, 0.0);
            }
          }
          var festHop = state.solsticeActive ? Math.abs(Math.sin(state.time * 5.2 + ai2 * 1.1)) * 0.08 : 0;
          a.mesh.position.set(a.x, surfaceHeightAt(a.x, a.z) + festHop, a.z);
          a.mesh.rotation.y = a.yaw;
          animateRig(a.rig, a.meta.id, a.phase, yspd / 2.4, state.time, state.solsticeActive ? "following" : "yard");
        }
      }

      if (newlyHomed.length > 0) {
        state.doorHoldTimer = 2.8;
        state.hearthLevel = Math.min(2.35, state.hearthLevel + 0.25 * newlyHomed.length);
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.spawnRing(chimneyWorldPos);
        setTimeout(function () { smoke.spawnRing(chimneyWorldPos); }, 250);
        if (Sound) Sound.cabinHome();
        if (callbacks && callbacks.onAnimalsHome) {
          callbacks.onAnimalsHome(newlyHomed);
        }
      }

      // 7. Shaking Props elastic wiggle
      for (var si3 = state.shakingTrees.length - 1; si3 >= 0; si3--) {
        var st = state.shakingTrees[si3];
        st.timer -= dt;
        if (st.timer <= 0) {
          st.obj.rotation.z = st.baseRot;
          state.shakingTrees.splice(si3, 1);
        } else {
          st.obj.rotation.z = st.baseRot + Math.sin(st.timer * 38.0) * 0.11 * (st.timer / 0.55);
        }
      }

      // 8. Update 3D Snow Bursts
      for (var bi3 = 0; bi3 < burstPool.length; bi3++) {
        var bp = burstPool[bi3];
        if (bp.life <= 0) continue;
        bp.life += dt;
        if (bp.life >= bp.maxLife) {
          bp.life = 0;
          bp.mesh.visible = false;
          continue;
        }
        bp.vy -= 5.8 * dt;
        bp.mesh.position.x += bp.vx * dt;
        bp.mesh.position.y = Math.max(Terrain.WATER_Y, bp.mesh.position.y + bp.vy * dt);
        bp.mesh.position.z += bp.vz * dt;
        var bsc2 = 1.0 - bp.life / bp.maxLife;
        bp.mesh.scale.setScalar(0.5 + bsc2 * 0.9);
      }

      // 9. Update Tall 3D Chimney Smoke Ribbon & Rings
      if (chimneyTip) {
        chimneyTip.getWorldPosition(chimneyWorldPos);
        smoke.update(state.time, dt, chimneyWorldPos, state.windVec, (state.hearthLevel - 0.7) * 0.95);
      }

      // 10. Update Footprints & Falling Snow
      updateFootprints(dt, state.level.trackFade || 0.008, state.lanterns);

      var activeSnowRate = state.solsticeActive ? 0.65 : r.z < -16.0 ? 0.55 : state.level.snowRate || 0.2;
      snowFlakeMat.opacity = clamp(activeSnowRate * 0.82, 0, 0.85);
      if (snowFlakeMat.opacity > 0.02) {
        var sArr = snowFlakeGeom.attributes.position.array;
        for (var sf = 0; sf < SNOW_FLAKES; sf++) {
          var idx3 = sf * 3;
          sArr[idx3] += (state.windVec.x * 2.2 + state.gustStrength * 6.5) * dt + Math.sin(state.time * 1.8 + sf) * dt * 0.4;
          sArr[idx3 + 1] -= dt * (2.2 + (sf % 5) * 0.25);
          sArr[idx3 + 2] += state.windVec.y * dt * 2.2;
          if (sArr[idx3 + 1] < -0.2) {
            sArr[idx3] = state.camFocus.x + (Math.random() - 0.5) * 38;
            sArr[idx3 + 1] = 13 + Math.random() * 3;
            sArr[idx3 + 2] = state.camFocus.z + (Math.random() - 0.5) * 38;
          }
        }
        snowFlakeGeom.attributes.position.needsUpdate = true;
      }

      // 11. Smooth Camera Follow (slightly pulled toward Cabin when zoomed out so chimney smoke guides you!)
      var desiredX = farMode ? r.x * 0.82 : r.x;
      var desiredZ = farMode ? r.z * 0.82 : r.z;
      var desiredY = surfaceHeightAt(r.x, r.z) * 0.65;
      state.camFocus.x += (desiredX - state.camFocus.x) * Math.min(1, dt * 5.2);
      state.camFocus.y += (desiredY - state.camFocus.y) * Math.min(1, dt * 4.5);
      state.camFocus.z += (desiredZ - state.camFocus.z) * Math.min(1, dt * 5.2);

      camera.position.set(
        state.camFocus.x + camOffset.x,
        state.camFocus.y + camOffset.y,
        state.camFocus.z + camOffset.z
      );
      camera.lookAt(state.camFocus.x, state.camFocus.y + 0.35, state.camFocus.z);

      var snapX = Math.round(state.camFocus.x * 4) * 0.25;
      var snapZ = Math.round(state.camFocus.z * 4) * 0.25;
      sun.target.position.set(snapX, state.camFocus.y, snapZ);
      sun.position.set(snapX + sunOffset.x, state.camFocus.y + sunOffset.y, snapZ + sunOffset.z);
      sun.target.updateMatrixWorld();
    }

    function render() {
      renderer.render(scene, camera);
    }

    resize();

    return {
      loadValley: loadValley,
      loadLevel: loadValley,
      returnToCabin: returnToCabin,
      constructYardBuilding: constructYardBuilding,
      setSolsticeNight: setSolsticeNight,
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

    var baseGeom = LC.computeSmoothNormals(new T.CylinderGeometry(0.82, 0.86, 0.11, 28));
    var baseMat = new T.MeshBasicMaterial({ color: 0xf4f6f9 });
    var baseDisk = new T.Mesh(baseGeom, baseMat);
    baseDisk.position.y = -0.055;
    baseDisk.add(new T.Mesh(baseGeom, LC.makeInkOutlineMaterial(0.024)));
    turntable.add(baseDisk);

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

      var stampObj = LC.stylizeHierarchy(cloneAsset(assets.world[meta.trackName]), 0);
      stampObj.scale.setScalar(1.55);
      stampObj.position.set(0.46, 0.008, 0.18);
      stampObj.rotation.y = Math.PI;
      activeGroup.add(stampObj);
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(200, Math.floor(rect.width || 280));
      var h = Math.max(180, Math.floor(rect.height || 220));
      renderer.setSize(w, h, false);
      var aspect = w / h;
      var v = 0.96;
      camera.left = -v * aspect;
      camera.right = v * aspect;
      camera.top = v * 1.15;
      camera.bottom = -v * 0.85;
      camera.updateProjectionMatrix();
    }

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
