(function (root) {
  "use strict";

  var T = root.THREE;
  if (!T) return;

  var blankDetail = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, T.RGBAFormat);
  blankDetail.needsUpdate = true;
  var sharedUniforms = {
    uTime: { value: 0.0 },
    uDetail: { value: blankDetail },
  };

  function setDetailTexture(texture) {
    if (!texture) return;
    texture.wrapS = T.RepeatWrapping;
    texture.wrapT = T.RepeatWrapping;
    sharedUniforms.uDetail.value = texture;
  }

  var matCache = new Map();

  function srgbColor(hex) {
    return new T.Color(hex).convertSRGBToLinear();
  }

  function computeSmoothNormals(geometry) {
    if (geometry.attributes.aSmoothNormal) return geometry;
    var pos = geometry.attributes.position;
    if (!pos) return geometry;
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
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
      color: srgbColor(0x1d2b37),
      side: T.BackSide,
      transparent: !!opacity && opacity < 1,
      opacity: opacity || 1,
    });
    var w = width || 0.026;
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uInkWidth = { value: w };
      shader.vertexShader =
        "attribute vec3 aSmoothNormal;\nuniform float uInkWidth;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          [
            "float handWobble = 0.86 + 0.28 * sin(position.x * 19.0 + position.y * 27.0 + position.z * 23.0);",
            "vec3 transformed = position + normalize(aSmoothNormal) * (uInkWidth * handWobble);",
          ].join("\n")
        );
    };
    mat.customProgramCacheKey = function () {
      return "honk-ink-hull-" + w.toFixed(4);
    };
    mat.userData.isInk = true;
    return mat;
  }

  function makeToonMaterial(srcMat) {
    var name = srcMat.name || "";
    if (name === "MatLamp") {
      var lampMat = new T.MeshBasicMaterial({ color: srcMat.color ? srcMat.color.clone() : new T.Color(0xffe3a0) });
      lampMat.userData.isInk = true;
      return lampMat;
    }
    if (name.indexOf("Ink") !== -1) {
      var inkMat = new T.MeshBasicMaterial({ color: srcMat.color ? srcMat.color.clone() : new T.Color(0x18212a) });
      inkMat.userData.isInk = true;
      return inkMat;
    }
    var baseCol = srcMat.color ? srcMat.color.clone() : new T.Color(0xffffff);
    var key = name + "_" + baseCol.getHexString();
    if (matCache.has(key)) return matCache.get(key);

    var mat = new T.MeshLambertMaterial({
      color: baseCol,
      side: T.DoubleSide,
    });
    var foliage = /^Mat(Grass|Leaf|Moss|Stem)/.test(name);
    var grassMat = /^MatGrass/.test(name);
    var terrainGrass = name === "MatGrass";
    var leafMat = /^MatLeaf/.test(name);
    var pathLike = /^Mat(Path|Seed)/.test(name);
    var stoneLike = /^Mat(Stone|Rock)/.test(name);
    var soilRock = /^Mat(Soil|RockSide)/.test(name);
    var crisp = name === "MatGooseWhite" || name === "MatWool" || name === "MatFlowerWhite" || name === "MatEyeWhite";
    var featherMat = /^Mat(Goose|Wool)/.test(name);
    var clothMat = /^Mat(Cloak|Shirt|Scarf|Pants)/.test(name);
    var leatherMat = /^Mat(Leather|Hat|HatBand|HatFeather|Boot)/.test(name);
    var paperMat = /^Mat(Letter|Bread|BreadDark|Flower)/.test(name);
    var woodMat = /^MatWood/.test(name);
    var metalMat = name === "MatMetal";
    var skinMat = name === "MatSkin" || name === "MatSkinDark" || name === "MatBlush";
    var detailScale = 1.25;
    if (terrainGrass || pathLike || soilRock) detailScale = 0.8;
    else if (featherMat || clothMat || leatherMat || paperMat || skinMat) detailScale = 2.6;

    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = sharedUniforms.uTime;
      shader.uniforms.uDetail = sharedUniforms.uDetail;
      shader.vertexShader =
        "varying vec3 vHonkWorld;\nvarying vec3 vHonkLocal;\nvarying vec3 vHonkLocalNormal;\nvarying vec3 vHonkWorldNormal;\n" +
        shader.vertexShader
          .replace(
            "#include <beginnormal_vertex>",
            "#include <beginnormal_vertex>\nvHonkLocalNormal = normalize(objectNormal);\nvHonkWorldNormal = normalize(mat3(modelMatrix) * objectNormal);"
          )
          .replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nvHonkLocal = position;"
          )
          .replace(
            "#include <worldpos_vertex>",
            "#include <worldpos_vertex>\nvHonkWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;"
          );
      var frag =
        "uniform float uTime;\nuniform sampler2D uDetail;\nvarying vec3 vHonkWorld;\nvarying vec3 vHonkLocal;\nvarying vec3 vHonkLocalNormal;\nvarying vec3 vHonkWorldNormal;\n" +
        [
          "float hkHash(vec2 p) {",
          "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);",
          "}",
          "float hkNoise(vec2 p) {",
          "  vec2 i = floor(p);",
          "  vec2 f = fract(p);",
          "  f = f * f * (3.0 - 2.0 * f);",
          "  float a = hkHash(i);",
          "  float b = hkHash(i + vec2(1.0, 0.0));",
          "  float c = hkHash(i + vec2(0.0, 1.0));",
          "  float d = hkHash(i + vec2(1.0, 1.0));",
          "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);",
          "}",
          "float hkWoodPat(vec2 p) {",
          "  return hkNoise(vec2(p.x * 2.3, p.y * 17.0)) * 0.62 + hkNoise(vec2(p.x * 5.1 + 2.0, p.y * 39.0)) * 0.38;",
          "}",
          "float hkStonePat(vec2 p) {",
          "  float n = hkNoise(p * 2.2 + 1.0) * 0.5 + hkNoise(p * 5.4 + 4.0) * 0.3 + hkNoise(p * 11.0 + 8.0) * 0.2;",
          "  float cr = 1.0 - smoothstep(0.015, 0.07, abs(hkNoise(p * 1.25 + 3.7) - 0.5));",
          "  return mix(n, 0.3, cr * 0.45);",
          "}",
          "float hkClothPat(vec2 p) {",
          "  float wx = sin(p.x * 42.0 + hkNoise(p * 5.0) * 3.0);",
          "  float wy = sin(p.y * 42.0 + hkNoise(p * 4.0 + 2.0) * 2.5);",
          "  return 0.5 + 0.18 * wx * wy + 0.22 * (hkNoise(p * 7.0) - 0.5);",
          "}",
          "float hkFeatherPat(vec2 p) {",
          "  float r = hkNoise(vec2(p.x * 5.0, p.y * 11.0));",
          "  float f = hkNoise(vec2(p.x * 12.0 + 2.0, p.y * 4.5));",
          "  return 0.5 + 0.30 * (r - 0.5) + 0.22 * (f - 0.5);",
          "}",
          "float hkPebblePat(vec2 p) {",
          "  vec2 c = floor(p);",
          "  vec2 f = fract(p) - 0.5;",
          "  f.x += hkHash(c + 3.0) * 0.35;",
          "  f.y += hkHash(c + 7.0) * 0.35;",
          "  return 1.0 - smoothstep(0.22, 0.38, length(f));",
          "}",
        ].join("\n") +
        "\n" +
        shader.fragmentShader;
      var tintLines = [
        "float sig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));",
        "sig /= max(0.22, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)));",
        "float lit = smoothstep(0.03, 0.13, sig);",
        "float lit2 = smoothstep(0.15, 0.42, sig);",
        "vec3 base = diffuseColor.rgb;",
        "vec3 coolShade = base * vec3(0.36, 0.49, 0.69) + vec3(0.004, 0.008, 0.014);",
        "vec3 midTone = base * vec3(0.72, 0.82, 0.86);",
        "vec3 warmSun = base * vec3(1.10, 1.03, 0.90);",
        "vec3 celCol = mix(coolShade, midTone, lit);",
        "celCol = mix(celCol, warmSun, lit2);",
        "float mott = hkNoise(vHonkWorld.xz * 1.35) * 0.62 + hkNoise(vHonkWorld.xz * 4.9 + 3.1) * 0.38;",
        "celCol *= 0.925 + 0.155 * mott;",
        "vec3 hkLN = normalize(vHonkLocalNormal);",
        "vec3 hkTW = pow(abs(hkLN), vec3(4.0));",
        "hkTW /= (hkTW.x + hkTW.y + hkTW.z + 0.0001);",
        "vec3 hkLP = vHonkLocal;",
        "float hkDTri = texture2D(uDetail, hkLP.zy * " + detailScale.toFixed(2) + ").r * hkTW.x + texture2D(uDetail, hkLP.xz * " + detailScale.toFixed(2) + ").r * hkTW.y + texture2D(uDetail, hkLP.xy * " + detailScale.toFixed(2) + ").r * hkTW.z;",
        "float hkDFine = texture2D(uDetail, hkLP.xz * " + (detailScale * 2.4).toFixed(2) + " + 0.37).r;",
        "celCol *= 0.82 + 0.32 * hkDTri;",
        "celCol *= 0.95 + 0.10 * hkDFine;",
      ];
      if (crisp) {
        tintLines.push("celCol *= 0.982 + 0.055 * mott;");
      }
      if (leafMat) {
        tintLines.push(
          "float leafPatch = hkNoise(hkLP.xz * 1.7 + hkLP.y * 1.1 + 5.0);",
          "celCol = mix(celCol, celCol * vec3(1.14, 1.06, 0.78), smoothstep(0.52, 0.76, leafPatch) * 0.55);",
          "celCol = mix(celCol, celCol * vec3(0.64, 0.80, 0.74), smoothstep(0.54, 0.80, hkNoise(hkLP.xz * 3.4 + hkLP.y * 2.0 + 17.0)) * 0.5);",
          "celCol *= 0.90 + 0.20 * hkNoise(hkLP.xz * 8.0 + hkLP.y * 5.0 + 4.0);",
          "vec2 lq = hkLP.xz * 5.2 + vec2(hkLP.y * 4.1, hkLP.y * 2.8);",
          "vec2 lcell = floor(lq);",
          "vec2 lf = fract(lq) - 0.5;",
          "float lr = hkHash(lcell + 5.0);",
          "float la = lr * 6.2832;",
          "lf = vec2(lf.x * cos(la) - lf.y * sin(la), lf.x * sin(la) + lf.y * cos(la));",
          "lf.x += (hkHash(lcell + 7.0) - 0.5) * 0.45;",
          "lf.y += (hkHash(lcell + 3.0) - 0.5) * 0.45;",
          "float leafDab = 1.0 - smoothstep(0.10, 0.20, length(vec2(lf.x * 1.4, lf.y * 3.0)));",
          "float leafOn = step(0.52, hkHash(lcell + 9.0));",
          "vec3 leafTone = hkHash(lcell + 2.0) > 0.5 ? vec3(1.20, 1.12, 0.82) : vec3(0.66, 0.82, 0.74);",
          "celCol = mix(celCol, celCol * leafTone, leafDab * leafOn * 0.42);"
        );
      }
      if (grassMat) {
        tintLines.push(
          "celCol *= 0.90 + 0.20 * hkNoise(vHonkWorld.xz * 3.1 + 8.0);"
        );
      }
      if (terrainGrass) {
        tintLines.push(
          "float swathA = hkNoise(vHonkWorld.xz * 0.27 + vec2(3.0, 7.0));",
          "float swathB = hkNoise(vHonkWorld.xz * 0.52 + vec2(13.0, 21.0));",
          "celCol = mix(celCol, celCol * vec3(1.34, 1.17, 0.72), smoothstep(0.43, 0.69, swathA) * 0.9);",
          "celCol = mix(celCol, celCol * vec3(0.46, 0.69, 0.62), smoothstep(0.47, 0.78, swathB) * 0.85);",
          "celCol *= 0.84 + 0.30 * hkNoise(vHonkWorld.xz * 2.0 + 9.0);",
          // short directional brush strokes
          "vec2 sc = vHonkWorld.xz * 7.2;",
          "vec2 scell = floor(sc);",
          "vec2 sf = fract(sc) - 0.5;",
          "sf.x += (hkHash(scell + 1.7) - 0.5) * 0.55;",
          "sf.y += (hkHash(scell + 4.1) - 0.5) * 0.55;",
          "float stroke = 1.0 - smoothstep(0.09, 0.17, abs(sf.y) * 1.6 + abs(sf.x) * 0.45);",
          "float sOn = step(0.34, hkHash(scell + 11.0));",
          "vec3 sTone = hkHash(scell + 9.7) > 0.55 ? vec3(1.16, 1.08, 0.80) : vec3(0.70, 0.85, 0.77);",
          "celCol = mix(celCol, celCol * sTone, stroke * sOn * 0.30);",
          "float cloudShadow = smoothstep(0.57, 0.80, hkNoise(vHonkWorld.xz * 0.16 + vec2(uTime * 0.018, uTime * 0.010)));",
          "celCol *= 1.0 - 0.16 * cloudShadow;",
          // tiny painted wildflower dots
          "vec2 fc = vHonkWorld.xz * 6.4;",
          "vec2 fcell = floor(fc);",
          "vec2 ff = fract(fc) - 0.5;",
          "ff.x += (hkHash(fcell + 2.3) - 0.5) * 0.42;",
          "ff.y += (hkHash(fcell + 6.1) - 0.5) * 0.42;",
          "float fdot = 1.0 - smoothstep(0.06, 0.14, length(ff));",
          "float fPick = hkHash(fcell + 3.1);",
          "float fOn = step(0.965, fPick) * smoothstep(0.42, 0.64, hkNoise(vHonkWorld.xz * 0.45 + vec2(1.0, 2.0)));",
          "vec3 fCol = fPick > 0.992 ? vec3(0.38, 0.50, 0.78) : (fPick > 0.978 ? vec3(0.92, 0.90, 0.80) : vec3(0.92, 0.80, 0.36));",
          "celCol = mix(celCol, fCol, fdot * fOn * 0.75);"
        );
      }
      if (foliage && !grassMat && !leafMat) {
        tintLines.push("celCol *= 0.93 + 0.14 * hkNoise(vHonkWorld.xz * 3.1 + 8.0);");
      }
      if (stoneLike) {
        tintLines.push(
          "float hkStone = hkStonePat(hkLP.zy * 2.0 + 1.0) * hkTW.x + hkStonePat(hkLP.xz * 2.0 + 1.0) * hkTW.y + hkStonePat(hkLP.xy * 2.0 + 1.0) * hkTW.z;",
          "celCol *= 0.80 + 0.36 * hkStone;",
          "float mossy = smoothstep(0.60, 0.84, hkNoise(hkLP.xz * 0.9 + hkLP.y * 0.5 + vec2(4.0, 11.0)));",
          "celCol = mix(celCol, celCol * vec3(0.62, 0.82, 0.58), mossy * 0.5);",
          "float hkSpeck = step(0.965, hkHash(floor(hkLP.xz * 26.0) + 7.0)) * hkTW.y;",
          "celCol = mix(celCol, celCol * vec3(0.74, 0.72, 0.64), hkSpeck * 0.5);"
        );
      }
      if (soilRock) {
        tintLines.push(
          "float strata = sin(hkLP.y * 24.0 + hkNoise(hkLP.xz * 1.1) * 3.0);",
          "celCol *= 0.86 + 0.17 * smoothstep(-0.25, 0.35, strata);",
          "celCol *= 0.88 + 0.22 * hkNoise(hkLP.xz * 2.4 + 2.0);",
          "float hkRock = step(0.955, hkHash(floor(hkLP.xz * 18.0) + 2.0));",
          "celCol = mix(celCol, celCol * vec3(0.68, 0.68, 0.64), hkRock * 0.4);"
        );
      }
      if (pathLike) {
        tintLines.push(
          "float peb = hkPebblePat(hkLP.xz * 7.0);",
          "celCol = mix(celCol, celCol * vec3(0.74, 0.70, 0.60), peb * 0.32);",
          "float grit = step(0.975, hkHash(floor(hkLP.xz * 14.0)));",
          "celCol = mix(celCol, celCol * vec3(0.62, 0.56, 0.46), grit * 0.55);",
          "celCol *= 0.90 + 0.19 * hkNoise(hkLP.xz * 2.2 + 9.0);"
        );
      }
      if (woodMat) {
        tintLines.push(
          "float hkWood = hkWoodPat(hkLP.zy) * hkTW.x + hkWoodPat(hkLP.xz) * hkTW.y + hkWoodPat(hkLP.xy) * hkTW.z;",
          "celCol *= 0.78 + 0.38 * hkWood;",
          "celCol = mix(celCol, celCol * vec3(0.70, 0.61, 0.46), (1.0 - smoothstep(0.22, 0.46, hkWood)) * 0.22);"
        );
      }
      if (clothMat) {
        tintLines.push(
          "float hkCloth = hkClothPat(hkLP.zy * 1.25) * hkTW.x + hkClothPat(hkLP.xz * 1.25) * hkTW.y + hkClothPat(hkLP.xy * 1.25) * hkTW.z;",
          "celCol *= 0.92 + 0.14 * hkCloth;"
        );
      }
      if (leatherMat) {
        tintLines.push(
          "float hkLeather = hkStonePat(hkLP.zy * 4.0 + 2.0) * hkTW.x + hkStonePat(hkLP.xz * 4.0 + 2.0) * hkTW.y + hkStonePat(hkLP.xy * 4.0 + 2.0) * hkTW.z;",
          "celCol *= 0.90 + 0.18 * hkLeather;"
        );
      }
      if (paperMat) {
        tintLines.push(
          "float hkPaper = hkNoise(hkLP.xz * 15.0 + vec2(2.0, 5.0)) * 0.6 + hkNoise(hkLP.xy * 8.0 + 4.0) * 0.4;",
          "celCol *= 0.94 + 0.10 * hkPaper;"
        );
      }
      if (featherMat) {
        tintLines.push(
          "float hkFeather = hkFeatherPat(hkLP.zy * 2.6) * hkTW.x + hkFeatherPat(hkLP.xz * 2.6) * hkTW.y + hkFeatherPat(hkLP.xy * 2.6) * hkTW.z;",
          "celCol *= 0.93 + 0.11 * hkFeather;",
          "float hkFeatherShade = smoothstep(0.64, 0.88, hkNoise(hkLP.xy * 1.7 + vec2(1.0, 4.0)));",
          "celCol = mix(celCol, celCol * vec3(0.86, 0.89, 0.92), hkFeatherShade * 0.24);"
        );
      }
      if (metalMat) {
        tintLines.push(
          "float hkMetal = hkNoise(hkLP.xy * 12.0 + hkLP.z * 6.0);",
          "celCol *= 0.86 + 0.22 * hkMetal;"
        );
      }
      // soft warm rim and cool fill
      tintLines.push(
        "vec3 hkWN = normalize(vHonkWorldNormal);",
        "float hkRim = pow(1.0 - clamp(dot(hkWN, normalize(cameraPosition - vHonkWorld)), 0.0, 1.0), 2.2);",
        "float hkSunFace = clamp(dot(hkWN, normalize(vec3(-0.46, 0.68, 0.56))), 0.0, 1.0);",
        "celCol += vec3(1.0, 0.84, 0.58) * hkRim * hkSunFace * 0.10;",
        "float hkFill = clamp(dot(hkWN, normalize(vec3(0.55, 0.10, -0.82))), 0.0, 1.0);",
        "celCol += base * hkFill * vec3(0.12, 0.18, 0.26) * 0.22;"
      );
      // Wind sway is handled for flowers/grass in JS by object rotation; ground stays still.
      tintLines.push("outgoingLight = celCol + totalEmissiveRadiance;");
      frag = frag.replace(
        "#include <output_fragment>",
        tintLines.join("\n") + "\n#include <output_fragment>"
      );
      shader.fragmentShader = frag;
    };
    mat.customProgramCacheKey = function () {
      return "honk-toon-v9-" + name;
    };
    matCache.set(key, mat);
    return mat;
  }

  function stylizeHierarchy(rootObj, widthFn) {
    var meshes = [];
    rootObj.traverse(function (node) {
      if (node.isMesh) meshes.push(node);
    });
    meshes.forEach(function (mesh) {
      var isMulti = Array.isArray(mesh.material);
      var src = isMulti ? mesh.material : [mesh.material];
      var converted = src.map(function (m) {
        var nm = (m && m.name) || "";
        if (nm === "MatWater") return m;
        return makeToonMaterial(m || new T.MeshBasicMaterial({ color: 0xffffff }));
      });
      mesh.material = isMulti ? converted : converted[0];
      var allInk = converted.every(function (m) { return m.userData && m.userData.isInk; });
      var allWater = converted.every(function (m) { return m.name === "MatWater"; });
      var waterMesh = mesh.name === "FountainWater" || (converted[0] && converted[0].name === "MatWater");
      mesh.userData.isWater = !!waterMesh;
      mesh.castShadow = !allInk && !waterMesh;
      mesh.receiveShadow = !allInk && !waterMesh;
      // Small flowers and grass tufts don't need to bloat the shadow pass.
      if (/^Sway(?!Tree)/.test(mesh.name || "")) mesh.castShadow = false;
      var w = typeof widthFn === "function" ? widthFn(mesh) : widthFn;
      if (w === undefined) w = 0.024;
      if (w > 0 && !allInk && !allWater && !waterMesh && !mesh.userData.hasInkHull) {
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

  function createWaterMaterial() {
    return new T.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uDeep: { value: srgbColor(0x096383) },
        uShallow: { value: srgbColor(0x34ced0) },
        uFoam: { value: srgbColor(0xe9f6f2) },
      },
      vertexShader: [
        "varying vec2 vWaterXZ;",
        "void main() {",
        "  vWaterXZ = position.xz;",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}",
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "uniform vec3 uDeep;",
        "uniform vec3 uShallow;",
        "uniform vec3 uFoam;",
        "varying vec2 vWaterXZ;",
        "float whHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }",
        "float whNoise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);",
        "  return mix(mix(whHash(i), whHash(i+vec2(1.0,0.0)), f.x), mix(whHash(i+vec2(0.0,1.0)), whHash(i+vec2(1.0,1.0)), f.x), f.y); }",
        "float whFbm(vec2 p){ float v=0.0; float a=0.55; for(int k=0;k<3;k++){ v+=a*whNoise(p); p=p*2.07+vec2(11.3, 7.1); a*=0.5; } return v; }",
        "void main(){",
        "  vec2 p = vWaterXZ;",
        "  float r = length(p);",
        "  float t = uTime;",
        "  float swirl = whFbm(p * 2.4 + vec2(t * 0.22, -t * 0.17));",
        "  float bands = whFbm(p * 5.4 + vec2(-t * 0.30, t * 0.24) + swirl * 1.4);",
        "  vec3 col = mix(uDeep, uShallow, 0.35 + 0.5 * swirl);",
        "  float ripple = smoothstep(0.60, 0.72, bands) * 0.55;",
        "  col = mix(col, uFoam, ripple);",
        "  float edge = smoothstep(1.04, 1.16, r);",
        "  col = mix(col, uDeep * 0.86, edge * 0.6);",
        "  float spark = step(0.965, whHash(floor(p * 10.0) + floor(t * 1.5))) * (1.0 - smoothstep(0.88, 1.0, r));",
        "  col = mix(col, uFoam, spark * 0.7);",
        "  float rim = smoothstep(1.11, 1.18, r);",
        "  col = mix(col, uFoam, rim * 0.55);",
        "  gl_FragColor = vec4(col, 1.0);",
        "  #include <encodings_fragment>",
        "}",
      ].join("\n"),
      side: T.DoubleSide,
    });
  }

  function createBladeMaterial() {
    var mat = new T.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      side: T.DoubleSide,
    });
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uTime = sharedUniforms.uTime;
      shader.vertexShader =
        "uniform float uTime;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          [
            "#include <begin_vertex>",
            "float honkH = smoothstep(0.0, 0.30, position.y);",
            "float honkPh = position.x * 1.6 + position.z * 2.0;",
            "transformed.x += sin(honkPh + uTime * 1.6) * 0.060 * honkH;",
            "transformed.z += cos(honkPh * 0.77 + uTime * 1.3) * 0.040 * honkH;",
          ].join("\n")
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <output_fragment>",
        [
          "float hbSig = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));",
          "float hbLit = smoothstep(0.04, 0.20, hbSig);",
          "vec3 hbBase = diffuseColor.rgb;",
          "vec3 hbCool = hbBase * vec3(0.44, 0.58, 0.66) + vec3(0.004, 0.008, 0.008);",
          "vec3 hbWarm = hbBase * vec3(1.12, 1.05, 0.90);",
          "vec3 hbCol = mix(hbCool, hbWarm, hbLit);",
          "hbCol += hbBase * vec3(0.05, 0.08, 0.10) * (1.0 - hbLit);",
          "outgoingLight = hbCol + totalEmissiveRadiance;",
          "#include <output_fragment>",
        ].join("\n")
      );
    };
    mat.customProgramCacheKey = function () {
      return "honk-blade-v1";
    };
    return mat;
  }

  function createRingMaterial(color, opacity) {
    return new T.MeshBasicMaterial({
      color: color || 0xfff0c2,
      transparent: true,
      opacity: opacity === undefined ? 0.5 : opacity,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
  }

  root.HonkStyle = {
    uniforms: sharedUniforms,
    computeSmoothNormals: computeSmoothNormals,
    makeInkOutlineMaterial: makeInkOutlineMaterial,
    makeToonMaterial: makeToonMaterial,
    stylizeHierarchy: stylizeHierarchy,
    createWaterMaterial: createWaterMaterial,
    createBladeMaterial: createBladeMaterial,
    setDetailTexture: setDetailTexture,
    createRingMaterial: createRingMaterial,
    srgbColor: srgbColor,
  };
})(window);
