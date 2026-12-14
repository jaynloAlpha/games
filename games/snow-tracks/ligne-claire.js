(function (root) {
  "use strict";

  var T = root.THREE;
  if (!T) return;

  var sharedUniforms = {
    uDusk: { value: 0.0 },
    uTime: { value: 0.0 },
    uCabinPos: { value: new T.Vector3(0, 0, 0) },
    uHearthWarmth: { value: 1.0 },
  };

  var celCache = new Map();

  function computeSmoothNormals(geometry) {
    if (geometry.attributes.aSmoothNormal) return geometry;
    var pos = geometry.attributes.position;
    if (!pos) return geometry;
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    var norm = geometry.attributes.normal;
    var count = pos.count;
    var buckets = new Map();

    for (var i = 0; i < count; i++) {
      var kx = Math.round(pos.getX(i) * 2000);
      var ky = Math.round(pos.getY(i) * 2000);
      var kz = Math.round(pos.getZ(i) * 2000);
      var key = kx + "," + ky + "," + kz;
      var acc = buckets.get(key);
      if (!acc) {
        acc = [0, 0, 0];
        buckets.set(key, acc);
      }
      acc[0] += norm.getX(i);
      acc[1] += norm.getY(i);
      acc[2] += norm.getZ(i);
    }

    var smooth = new Float32Array(count * 3);
    for (var j = 0; j < count; j++) {
      var qx = Math.round(pos.getX(j) * 2000);
      var qy = Math.round(pos.getY(j) * 2000);
      var qz = Math.round(pos.getZ(j) * 2000);
      var s = buckets.get(qx + "," + qy + "," + qz);
      var len = Math.hypot(s[0], s[1], s[2]) || 1;
      smooth[j * 3] = s[0] / len;
      smooth[j * 3 + 1] = s[1] / len;
      smooth[j * 3 + 2] = s[2] / len;
    }
    geometry.setAttribute("aSmoothNormal", new T.BufferAttribute(smooth, 3));
    return geometry;
  }

  function makeInkOutlineMaterial(width, opacity) {
    var mat = new T.MeshBasicMaterial({
      color: 0x11161d,
      side: T.BackSide,
      transparent: !!opacity && opacity < 1,
      opacity: opacity || 1,
    });
    var w = width || 0.032;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uInkWidth = { value: w };
      shader.vertexShader =
        "attribute vec3 aSmoothNormal;\nuniform float uInkWidth;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          [
            "float handWobble = 0.88 + 0.24 * sin(position.x * 17.0 + position.y * 23.0 + position.z * 19.0);",
            "vec3 transformed = position + normalize(aSmoothNormal) * (uInkWidth * handWobble);",
          ].join("\n")
        );
    };
    mat.customProgramCacheKey = function () {
      return "snow-ink-hull-" + w.toFixed(4);
    };
    return mat;
  }

  function createSnowGroundMaterial() {
    var mat = new T.MeshLambertMaterial({
      color: 0xffffff,
    });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uDusk = sharedUniforms.uDusk;
      shader.uniforms.uCabinPos = sharedUniforms.uCabinPos;
      shader.uniforms.uHearthWarmth = sharedUniforms.uHearthWarmth;

      shader.vertexShader =
        "varying vec3 vSnowWorld;\n" +
        shader.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvSnowWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
        );

      shader.fragmentShader =
        [
          "uniform float uDusk;",
          "uniform vec3 uCabinPos;",
          "uniform float uHearthWarmth;",
          "varying vec3 vSnowWorld;",
          "float stHash(vec2 p) {",
          "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);",
          "}",
          "float stNoise(vec2 p) {",
          "  vec2 i = floor(p);",
          "  vec2 f = fract(p);",
          "  f = f * f * (3.0 - 2.0 * f);",
          "  float a = stHash(i);",
          "  float b = stHash(i + vec2(1.0, 0.0));",
          "  float c = stHash(i + vec2(0.0, 1.0));",
          "  float d = stHash(i + vec2(1.0, 1.0));",
          "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);",
          "}",
        ].join("\n") +
        "\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          [
            "float sunSignal = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));",
            "float sunStep = smoothstep(0.04, 0.17, sunSignal);",
            "vec3 paperDay = vec3(0.916, 0.925, 0.942);",
            "vec3 shadowDay = vec3(0.194, 0.292, 0.420);",
            "vec3 paperDusk = vec3(0.790, 0.775, 0.865);",
            "vec3 shadowDusk = vec3(0.105, 0.168, 0.305);",
            "vec3 litCol = mix(paperDay, paperDusk, uDusk);",
            "vec3 shdCol = mix(shadowDay, shadowDusk, uDusk);",
            "vec3 snowCol = mix(shdCol, litCol, sunStep);",
            // Sparse clustered comic pen-stipple specks in world coordinates
            "vec2 cellUv = vSnowWorld.xz * vec2(2.6, 3.3);",
            "vec2 cellId = floor(cellUv);",
            "vec2 cellLocal = fract(cellUv) - vec2(0.22 + 0.56 * stHash(cellId + 3.7), 0.22 + 0.56 * stHash(cellId + 9.1));",
            "float driftBand = stNoise(vSnowWorld.xz * vec2(0.26, 0.42));",
            "float pick = stHash(cellId * 1.37);",
            "float dotDist = length(cellLocal);",
            "float isDot = step(0.60, driftBand) * step(0.74, pick) * (1.0 - smoothstep(0.055, 0.095, dotDist));",
            "snowCol = mix(snowCol, vec3(0.018, 0.025, 0.036), isDot * 0.85);",
            // Warm cabin window & hearth light spill onto nearby snow
            "float cabDist = length(vSnowWorld.xz - uCabinPos.xz);",
            "float hearthPool = (1.0 - smoothstep(1.8, 6.4, cabDist)) * uHearthWarmth;",
            "snowCol += vec3(0.32, 0.18, 0.05) * hearthPool * (0.16 + 0.48 * uDusk);",
            "outgoingLight = snowCol;",
            "#include <output_fragment>",
          ].join("\n")
        );
    };
    mat.customProgramCacheKey = function () {
      return "snow-tracks-paper-ground-v1";
    };
    return mat;
  }

  function toCelMaterial(srcMat) {
    if (!srcMat) return new T.MeshBasicMaterial({ color: 0xffffff });
    var name = srcMat.name || "";
    var key = name + "_" + (srcMat.color ? srcMat.color.getHexString() : "fff");

    // Do not cache MatWindowWarm across distinct cabins if we pulse intensity, or share intentionally
    if (celCache.has(key) && name.indexOf("Window") === -1) {
      return celCache.get(key);
    }

    if (name.indexOf("TrackInk") !== -1) {
      var trackInkMat = new T.MeshBasicMaterial({
        color: 0x1e2631,
      });
      trackInkMat.userData.isInk = true;
      trackInkMat.userData.isTrack = true;
      trackInkMat.onBeforeCompile = function (shader) {
        shader.uniforms.uDusk = sharedUniforms.uDusk;
        shader.vertexShader =
          "attribute float aSnowCover;\nvarying float vSnowCover;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvSnowCover = aSnowCover;"
          );
        shader.fragmentShader =
          "uniform float uDusk;\nvarying float vSnowCover;\n" +
          shader.fragmentShader.replace(
            "#include <output_fragment>",
            [
              "vec3 dustDay = vec3(0.56, 0.65, 0.77);",
              "vec3 dustDusk = vec3(0.40, 0.44, 0.60);",
              "vec3 dustCol = mix(dustDay, dustDusk, uDusk);",
              "outgoingLight = mix(outgoingLight, dustCol, clamp(vSnowCover, 0.0, 0.94));",
              "#include <output_fragment>",
            ].join("\n")
          );
      };
      trackInkMat.customProgramCacheKey = function () {
        return "snow-track-ink-v2";
      };
      celCache.set(key, trackInkMat);
      return trackInkMat;
    }

    if (name.indexOf("Ink") !== -1) {
      var inkMat = new T.MeshBasicMaterial({
        color: 0x12161d,
      });
      inkMat.userData.isInk = true;
      celCache.set(key, inkMat);
      return inkMat;
    }

    if (name.indexOf("TrackRim") !== -1) {
      var rimMat = new T.MeshBasicMaterial({
        color: 0x7a94b0,
      });
      rimMat.userData.isInk = true;
      rimMat.userData.isTrack = true;
      rimMat.onBeforeCompile = function (shader) {
        shader.uniforms.uDusk = sharedUniforms.uDusk;
        shader.vertexShader =
          "attribute float aSnowCover;\nvarying float vSnowCover;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvSnowCover = aSnowCover;"
          );
        shader.fragmentShader =
          "uniform float uDusk;\nvarying float vSnowCover;\n" +
          shader.fragmentShader.replace(
            "#include <output_fragment>",
            [
              "vec3 rimDustDay = vec3(0.84, 0.87, 0.91);",
              "vec3 rimDustDusk = vec3(0.68, 0.68, 0.80);",
              "vec3 rimDustCol = mix(rimDustDay, rimDustDusk, uDusk);",
              "outgoingLight = mix(rimDustCol, outgoingLight, 1.0 - clamp(vSnowCover, 0.0, 0.96));",
              "#include <output_fragment>",
            ].join("\n")
          );
      };
      rimMat.customProgramCacheKey = function () {
        return "snow-track-rim-v2";
      };
      celCache.set(key, rimMat);
      return rimMat;
    }

    if (name.indexOf("WindowWarm") !== -1) {
      var glowMat = new T.MeshBasicMaterial({
        color: 0xfab94b,
      });
      glowMat.userData.isInk = true;
      glowMat.userData.isWindowGlow = true;
      return glowMat;
    }

    var baseCol = srcMat.color ? srcMat.color.clone() : new T.Color(0xffffff);
    var cel = new T.MeshLambertMaterial({
      color: baseCol,
    });
    cel.onBeforeCompile = function (shader) {
      shader.uniforms.uDusk = sharedUniforms.uDusk;
      shader.fragmentShader =
        "uniform float uDusk;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          [
            "float sig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));",
            "float stepLit = smoothstep(0.03, 0.18, sig);",
            "vec3 base = diffuseColor.rgb;",
            "vec3 coolShade = base * mix(vec3(0.32, 0.45, 0.64), vec3(0.22, 0.31, 0.50), uDusk) + vec3(0.008, 0.014, 0.026);",
            "vec3 warmSun = base * mix(vec3(1.03, 1.01, 0.99), vec3(0.96, 0.88, 0.95), uDusk);",
            "vec3 celCol = mix(coolShade, warmSun, stepLit);",
            // Subtle grazing ink accent like hand-inked gouache
            "float viewDot = abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)));",
            "float rimLine = 1.0 - smoothstep(0.04, 0.14, viewDot);",
            "celCol = mix(celCol, celCol * 0.22, rimLine * 0.42);",
            "outgoingLight = celCol + totalEmissiveRadiance;",
            "#include <output_fragment>",
          ].join("\n")
        );
    };
    cel.customProgramCacheKey = function () {
      return "snow-tracks-cel-v1";
    };
    celCache.set(key, cel);
    return cel;
  }

  function stylizeHierarchy(rootObj, outlineWidth) {
    var meshes = [];
    rootObj.traverse(function (node) {
      if (!node.isMesh) return;
      meshes.push(node);
    });

    var w = outlineWidth || 0.030;
    meshes.forEach(function (mesh) {
      var isMulti = Array.isArray(mesh.material);
      if (isMulti) {
        mesh.material = mesh.material.map(toCelMaterial);
      } else {
        mesh.material = toCelMaterial(mesh.material);
      }

      var allInk = isMulti
        ? mesh.material.every(function (m) {
            return m.userData && m.userData.isInk;
          })
        : mesh.material.userData && mesh.material.userData.isInk;

      mesh.castShadow = !allInk;
      mesh.receiveShadow = !allInk;

      if (!allInk && w > 0 && !mesh.userData.hasInkHull) {
        computeSmoothNormals(mesh.geometry);
        var hull = new T.Mesh(mesh.geometry, makeInkOutlineMaterial(w));
        hull.name = mesh.name + "_InkHull";
        hull.castShadow = false;
        hull.receiveShadow = false;
        hull.userData.isInkHull = true;
        mesh.add(hull);
        mesh.userData.hasInkHull = true;
      }
    });
    return rootObj;
  }

  function createInstancedWithInk(templateMesh, capacity, outlineWidth) {
    var srcMat = Array.isArray(templateMesh.material)
      ? templateMesh.material.map(toCelMaterial)
      : toCelMaterial(templateMesh.material);
    var geom = computeSmoothNormals(templateMesh.geometry);

    var inst = new T.InstancedMesh(geom, srcMat, capacity);
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.frustumCulled = false;

    var hull = null;
    if (outlineWidth > 0) {
      hull = new T.InstancedMesh(geom, makeInkOutlineMaterial(outlineWidth), capacity);
      hull.castShadow = false;
      hull.receiveShadow = false;
      hull.frustumCulled = false;
    }
    return { mesh: inst, hull: hull };
  }

  function createSmokeSystem() {
    var group = new T.Group();
    var segs = 26;
    var geom = new T.BufferGeometry();
    var positions = new Float32Array(segs * 2 * 3);
    var normals = new Float32Array(segs * 2 * 3);
    var indices = [];
    for (var i = 0; i < segs - 1; i++) {
      var a = i * 2;
      var b = a + 1;
      var c = a + 2;
      var d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    geom.setAttribute("position", new T.BufferAttribute(positions, 3));
    geom.setAttribute("normal", new T.BufferAttribute(normals, 3));
    geom.setIndex(indices);

    var fillMat = new T.MeshBasicMaterial({
      color: 0xe3e7ec,
      side: T.DoubleSide,
    });

    var ribbon = new T.Mesh(geom, fillMat);
    group.add(ribbon);

    // Crisp black ink border strokes along upper & lower edges of the 3D smoke ribbon!
    var topPts = new Float32Array(segs * 3);
    var botPts = new Float32Array(segs * 3);
    var topGeom = new T.BufferGeometry();
    var botGeom = new T.BufferGeometry();
    topGeom.setAttribute("position", new T.BufferAttribute(topPts, 3));
    botGeom.setAttribute("position", new T.BufferAttribute(botPts, 3));
    var lineMat = new T.LineBasicMaterial({ color: 0x141920, linewidth: 2 });
    var topLine = new T.Line(topGeom, lineMat);
    var botLine = new T.Line(botGeom, lineMat);
    group.add(topLine);
    group.add(botLine);

    // Buoyant celebratory smoke rings when firewood is added or animals come home
    var rings = [];
    var ringGeom = computeSmoothNormals(new T.TorusGeometry(0.32, 0.085, 8, 18));
    var ringFillMat = new T.MeshBasicMaterial({ color: 0xe9edf2, transparent: true, opacity: 0.95 });
    var ringInkMat = makeInkOutlineMaterial(0.026, 0.9);

    function spawnRing(origin) {
      var rg = new T.Group();
      var m1 = new T.Mesh(ringGeom, ringFillMat.clone());
      var m2 = new T.Mesh(ringGeom, ringInkMat);
      rg.add(m1);
      rg.add(m2);
      rg.position.copy(origin);
      rg.rotation.x = Math.PI * 0.5;
      rg.userData = { age: 0, maxAge: 3.0 };
      group.add(rg);
      rings.push(rg);
    }

    function update(time, dt, origin, windVec, vigor) {
      var wx = windVec.x;
      var wz = windVec.y;
      var reach = (5.2 + 3.4 * vigor);
      var height = (3.8 + 1.3 * vigor);
      var posAttr = geom.attributes.position;
      var tAttr = topGeom.attributes.position;
      var bAttr = botGeom.attributes.position;

      for (var i = 0; i < segs; i++) {
        var u = i / (segs - 1);
        var wave = Math.sin(u * 6.5 - time * 2.3) * 0.22 * u;
        var sway = Math.cos(u * 4.2 - time * 1.7) * 0.16 * u;
        var cx = origin.x + wx * reach * Math.pow(u, 1.35) + (-wz) * sway;
        var cy = origin.y + height * (1.0 - Math.pow(1.0 - u, 1.65)) + wave * 0.45;
        var cz = origin.z + wz * reach * Math.pow(u, 1.35) + wx * sway;

        var env = Math.pow(Math.sin(u * Math.PI * 0.90), 0.78);
        var hw = (0.08 + (0.85 + 0.35 * vigor) * env * (0.65 + 0.35 * u)) * (1.0 + 0.08 * Math.sin(u * 12.0 - time * 3.1));

        // Tilt ribbon face toward isometric camera (+Z & +Y) so it reads wide like comic smoke!
        var lx = cx - hw * 0.32;
        var ly = cy + hw * 0.62;
        var lz = cz - hw * 0.22;
        var rx = cx + hw * 0.38;
        var ry = cy - hw * 0.52;
        var rz = cz + hw * 0.28;

        posAttr.setXYZ(i * 2, lx, ly, lz);
        posAttr.setXYZ(i * 2 + 1, rx, ry, rz);
        normals[i * 6 + 2] = 1;
        normals[i * 6 + 5] = 1;
        tAttr.setXYZ(i, lx, ly, lz);
        bAttr.setXYZ(i, rx, ry, rz);
      }
      posAttr.needsUpdate = true;
      tAttr.needsUpdate = true;
      bAttr.needsUpdate = true;

      for (var r = rings.length - 1; r >= 0; r--) {
        var ring = rings[r];
        ring.userData.age += dt;
        var p = ring.userData.age / ring.userData.maxAge;
        if (p >= 1) {
          group.remove(ring);
          rings.splice(r, 1);
          continue;
        }
        ring.position.y += dt * (1.35 - 0.35 * p);
        ring.position.x += wx * dt * 1.1;
        ring.position.z += wz * dt * 1.1;
        var sc = 0.65 + p * 1.85;
        ring.scale.set(sc, sc, sc);
        ring.children[0].material.opacity = 1.0 - p * p;
      }
    }

    return {
      group: group,
      update: update,
      spawnRing: spawnRing,
    };
  }

  root.SnowTracksLigneClaire = {
    uniforms: sharedUniforms,
    computeSmoothNormals: computeSmoothNormals,
    makeInkOutlineMaterial: makeInkOutlineMaterial,
    createSnowGroundMaterial: createSnowGroundMaterial,
    toCelMaterial: toCelMaterial,
    stylizeHierarchy: stylizeHierarchy,
    createInstancedWithInk: createInstancedWithInk,
    createSmokeSystem: createSmokeSystem,
  };
})(window);
