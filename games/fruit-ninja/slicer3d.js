(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./vendor/three-0.149.0.min.js"));
  } else {
    root.ClayFruitSlicer3D = factory(root.THREE);
  }
})(typeof self !== "undefined" ? self : this, function (THREE) {
  "use strict";

  var NORMAL_FRUIT_KEYS = [
    "watermelon",
    "orange",
    "kiwi",
    "strawberry",
    "apple",
    "mango",
    "dragon",
    "berry",
    "peach",
    "lemon",
    "pear",
    "pineapple",
    "coconut",
    "pomegranate",
    "avocado",
    "melon",
  ];

  var FRUITS = {
    watermelon: {
      name: "大西瓜",
      radius: 0.92,
      scaleY: 1.08,
      juiceColor: 0xff3654,
      splatColor: 0xf42c49,
      profile: "oval",
      stem: "vine",
      points: 1,
    },
    orange: {
      name: "阳光甜橙",
      radius: 0.78,
      scaleY: 0.95,
      juiceColor: 0xff9419,
      splatColor: 0xf98412,
      profile: "citrus",
      stem: "leaf",
      points: 1,
    },
    kiwi: {
      name: "奇异果",
      radius: 0.72,
      scaleY: 1.12,
      juiceColor: 0x67cc32,
      splatColor: 0x5ab828,
      profile: "oval",
      stem: "button",
      points: 1,
    },
    strawberry: {
      name: "红草莓",
      radius: 0.74,
      scaleY: 1.08,
      juiceColor: 0xff2e4c,
      splatColor: 0xeb2442,
      profile: "strawberry",
      stem: "calyx",
      points: 1,
    },
    apple: {
      name: "红苹果",
      radius: 0.79,
      scaleY: 0.98,
      juiceColor: 0xff5a52,
      splatColor: 0xf04842,
      profile: "apple",
      stem: "appleStem",
      points: 1,
    },
    mango: {
      name: "黄金芒",
      radius: 0.80,
      scaleY: 1.14,
      juiceColor: 0xffbe1e,
      splatColor: 0xf5ab12,
      profile: "mango",
      stem: "leaf",
      points: 1,
    },
    dragon: {
      name: "火龙果",
      radius: 0.82,
      scaleY: 1.14,
      juiceColor: 0xff3b94,
      splatColor: 0xeb2c84,
      profile: "oval",
      stem: "tuft",
      points: 2,
    },
    berry: {
      name: "蓝莓果",
      radius: 0.68,
      scaleY: 0.90,
      juiceColor: 0x7a5cf6,
      splatColor: 0x684be2,
      profile: "citrus",
      stem: "blossom",
      points: 1,
    },
    peach: {
      name: "水蜜桃",
      radius: 0.78,
      scaleY: 1.0,
      juiceColor: 0xffa070,
      splatColor: 0xf98a62,
      profile: "peach",
      stem: "peachLeaf",
      points: 1,
    },
    lemon: {
      name: "柠檬",
      radius: 0.66,
      scaleY: 1.3,
      juiceColor: 0xffe03a,
      splatColor: 0xf2cf1e,
      profile: "lemon",
      stem: "tinyNub",
      points: 1,
    },
    pear: {
      name: "香梨",
      radius: 0.74,
      scaleY: 1.28,
      juiceColor: 0xe8f08a,
      splatColor: 0xcfdc5a,
      profile: "pear",
      stem: "appleStem",
      points: 1,
    },
    pineapple: {
      name: "菠萝",
      radius: 0.74,
      scaleY: 1.3,
      juiceColor: 0xffd021,
      splatColor: 0xf5bf12,
      profile: "pineapple",
      stem: "pineappleCrown",
      points: 2,
    },
    coconut: {
      name: "椰子",
      radius: 0.8,
      scaleY: 1.02,
      juiceColor: 0xf4f1e8,
      splatColor: 0xe8e2d0,
      profile: "citrus",
      stem: "coconutEyes",
      points: 2,
    },
    pomegranate: {
      name: "石榴",
      radius: 0.78,
      scaleY: 0.96,
      juiceColor: 0xe0123a,
      splatColor: 0xc80c30,
      profile: "apple",
      stem: "pomCrown",
      points: 1,
    },
    avocado: {
      name: "牛油果",
      radius: 0.7,
      scaleY: 1.28,
      juiceColor: 0xa6d24a,
      splatColor: 0x8fc13a,
      profile: "pear",
      stem: "button",
      points: 1,
    },
    melon: {
      name: "哈密瓜",
      radius: 0.88,
      scaleY: 1.1,
      juiceColor: 0xffa23c,
      splatColor: 0xf58e2a,
      profile: "oval",
      stem: "melonVine",
      points: 1,
    },
    ice: {
      name: "冰冻雪花果",
      radius: 0.84,
      scaleY: 0.96,
      juiceColor: 0x56dcff,
      splatColor: 0x42c8f5,
      profile: "citrus",
      stem: "crystal",
      points: 3,
      special: "ice",
    },
    frenzy: {
      name: "彩虹喷泉果",
      radius: 0.88,
      scaleY: 1.04,
      juiceColor: 0xff70a6,
      splatColor: 0xff5c97,
      profile: "apple",
      stem: "starCrown",
      points: 3,
      special: "frenzy",
    },
  };

  function evalFruitProfile(profile, t) {
    var theta = t * Math.PI;
    var base = Math.sin(theta);
    if (profile === "strawberry") {
      return base * (0.54 + 0.56 * Math.pow(t, 0.72));
    }
    if (profile === "apple") {
      return base * (1.0 + 0.11 * Math.sin((t - 0.35) * Math.PI));
    }
    if (profile === "citrus") {
      return Math.pow(base, 0.91);
    }
    if (profile === "mango") {
      return base * (0.95 + 0.09 * Math.sin(t * Math.PI * 2));
    }
    if (profile === "pear") {
      // plump lower belly tapering into a slender upper neck
      return base * (1.08 - 0.5 * Math.pow(t, 1.6));
    }
    if (profile === "lemon") {
      return Math.pow(base, 0.82) * (0.96 + 0.04 * base);
    }
    if (profile === "peach") {
      return base * (1.02 + 0.05 * Math.sin((t - 0.3) * Math.PI)) * (1 - 0.12 * Math.pow(t, 4));
    }
    if (profile === "pineapple") {
      return Math.pow(base, 0.62);
    }
    return base;
  }

  function evalFruitHeight(profile, t, scaleY) {
    var y = -Math.cos(t * Math.PI) * scaleY;
    if (profile === "apple") {
      var topDimple = Math.exp(-Math.pow((1 - t) * 9, 2)) * 0.15;
      var botDimple = Math.exp(-Math.pow(t * 10, 2)) * 0.09;
      y = y - topDimple + botDimple;
    } else if (profile === "lemon") {
      // little pointed nubs on both poles
      y += Math.exp(-Math.pow((1 - t) * 7, 2)) * 0.13 * scaleY;
      y -= Math.exp(-Math.pow(t * 7, 2)) * 0.13 * scaleY;
    } else if (profile === "peach") {
      y += Math.exp(-Math.pow((1 - t) * 6, 2)) * 0.1 * scaleY;
    } else if (profile === "pineapple") {
      y -= Math.exp(-Math.pow((1 - t) * 8, 2)) * 0.05 * scaleY;
    }
    return y;
  }

  // Peach gets a soft vertical cleft groove along one side
  function radialFactor(profile, ang) {
    if (profile !== "peach") return 1;
    var c = Math.cos(ang);
    return c > 0 ? 1 - 0.075 * Math.pow(c, 8) : 1;
  }

  var cachedBaseGeos = {};

  function getWholeFruitGeometry(fruitKey) {
    if (cachedBaseGeos[fruitKey]) return cachedBaseGeos[fruitKey];
    var spec = FRUITS[fruitKey] || FRUITS.watermelon;
    var R = spec.radius;
    var sy = spec.scaleY;
    var segU = 36;
    var segV = 24;

    var ringPts = [];
    for (var iv = 0; iv <= segV; iv++) {
      var t = iv / segV;
      var rr = evalFruitProfile(spec.profile, t) * R;
      var yy = evalFruitHeight(spec.profile, t, R * sy);
      if (iv === 0 || iv === segV) rr = 0;
      ringPts.push({ r: rr, y: yy, v: t });
    }

    // Compute smooth analytic profile slope (nr, ny) per ring so clay shading is buttery-smooth without flat facets
    for (var k = 0; k <= segV; k++) {
      if (k === 0) {
        ringPts[k].nr = 0;
        ringPts[k].ny = -1;
      } else if (k === segV) {
        ringPts[k].nr = 0;
        ringPts[k].ny = 1;
      } else {
        var dr = ringPts[k + 1].r - ringPts[k - 1].r;
        var dy = ringPts[k + 1].y - ringPts[k - 1].y;
        var nLen = Math.hypot(dy, -dr) || 1;
        ringPts[k].nr = dy / nLen;
        ringPts[k].ny = -dr / nLen;
      }
    }

    // Precompute exact wrapped trig table so u=0 and u=1 share bit-identical 3D seam positions (prevents z=0 seam leaks!)
    var cosTab = [];
    var sinTab = [];
    var radTab = [];
    for (var iu = 0; iu < segU; iu++) {
      var ang = (iu / segU) * Math.PI * 2;
      var ca = iu === 0 ? 1 : iu * 2 === segU ? -1 : Math.cos(ang);
      var sa = iu === 0 || iu * 2 === segU ? 0 : Math.sin(ang);
      cosTab.push(ca);
      sinTab.push(sa);
      radTab.push(radialFactor(spec.profile, ang));
    }

    var positions = [];
    var normals = [];
    var uvs = [];

    function pushRingVert(ring, idxU, uCoord) {
      var m = idxU % segU;
      var ca = cosTab[m];
      var sa = sinTab[m];
      var rf = radTab[m];
      var px = ca * ring.r * rf;
      var py = ring.y;
      var pz = sa * ring.r * rf;
      positions.push(px, py, pz);

      var nx = ca * ring.nr;
      var ny = ring.ny;
      var nz = sa * ring.nr;
      var nl = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / nl, ny / nl, nz / nl);
      uvs.push(uCoord, ring.v);
    }

    for (var j = 0; j < segV; j++) {
      var r0 = ringPts[j];
      var r1 = ringPts[j + 1];
      for (var i = 0; i < segU; i++) {
        var u0 = i / segU;
        var u1 = (i + 1) / segU;

        if (j > 0) {
          pushRingVert(r0, i, u0);
          pushRingVert(r1, i, u0);
          pushRingVert(r0, i + 1, u1);
        }
        if (j < segV - 1) {
          pushRingVert(r0, i + 1, u1);
          pushRingVert(r1, i, u0);
          pushRingVert(r1, i + 1, u1);
        }
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    cachedBaseGeos[fruitKey] = geo;
    return geo;
  }

  // Shared chubby soft-clay stem materials & cached geometries (zero per-spawn GPU allocation on iPad 2018!)
  var sharedClayGreen = null;
  var sharedClayWood = null;
  var sharedClayIce = null;
  var sharedClayGold = null;
  var sharedClayIndigo = null;
  var sharedClayLeafDark = null;
  var sharedClayCrimson = null;
  var sharedClayCocoa = null;
  var stemGeos = null;

  function ensureStemResources() {
    if (sharedClayGreen) return;
    sharedClayGreen = new THREE.MeshStandardMaterial({ color: 0x45b649, roughness: 0.52, metalness: 0.02 });
    sharedClayWood = new THREE.MeshStandardMaterial({ color: 0x7c4e29, roughness: 0.68, metalness: 0.02 });
    sharedClayIce = new THREE.MeshStandardMaterial({
      color: 0x9ef0ff,
      emissive: 0x2ec4f5,
      emissiveIntensity: 0.35,
      roughness: 0.22,
    });
    sharedClayGold = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    });
    sharedClayIndigo = new THREE.MeshStandardMaterial({ color: 0x353c6e, roughness: 0.58 });
    sharedClayLeafDark = new THREE.MeshStandardMaterial({ color: 0x2f8a46, roughness: 0.5, metalness: 0.02 });
    sharedClayCrimson = new THREE.MeshStandardMaterial({ color: 0xb3122e, roughness: 0.42, metalness: 0.02 });
    sharedClayCocoa = new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: 0.7, metalness: 0.02 });

    stemGeos = {
      petal: new THREE.SphereGeometry(0.15, 10, 8),
      nub: new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8),
      stalk: new THREE.CylinderGeometry(0.045, 0.06, 0.28, 8),
      leaf: new THREE.SphereGeometry(0.16, 10, 8),
      vine: new THREE.TorusGeometry(0.11, 0.042, 8, 14, Math.PI * 1.4),
      fin: new THREE.SphereGeometry(0.12, 8, 8),
      iceRing: new THREE.TorusGeometry(1.06, 0.045, 8, 28),
      goldRing: new THREE.TorusGeometry(1.1, 0.045, 8, 28),
      gem: new THREE.OctahedronGeometry(0.18, 0),
      blossom: new THREE.TorusGeometry(0.13, 0.04, 7, 12),
      button: new THREE.CylinderGeometry(0.12, 0.14, 0.06, 10),
      spike: new THREE.ConeGeometry(0.075, 0.58, 6),
      crownTooth: new THREE.ConeGeometry(0.045, 0.15, 6),
      crownBase: new THREE.CylinderGeometry(0.1, 0.13, 0.08, 10),
      eye: new THREE.SphereGeometry(0.06, 8, 6),
      tinyNub: new THREE.SphereGeometry(0.05, 8, 6),
    };
  }

  function stemTopFactor(profile) {
    if (profile === "apple") return 0.84;
    if (profile === "lemon") return 1.08;
    if (profile === "peach") return 1.02;
    if (profile === "pineapple") return 0.92;
    return 0.96;
  }

  // Hand-pinched rounded soft-clay stems & leaves
  function createFruitStemGroup(fruitKey) {
    ensureStemResources();
    var spec = FRUITS[fruitKey] || FRUITS.watermelon;
    var topY = spec.radius * spec.scaleY * stemTopFactor(spec.profile);
    var group = new THREE.Group();
    group.position.y = topY;

    if (spec.stem === "pineappleCrown") {
      // Two layered rosettes of spiky clay leaves
      for (var pl = 0; pl < 9; pl++) {
        var inner = pl >= 6;
        var spike = new THREE.Mesh(stemGeos.spike, inner ? sharedClayGreen : sharedClayLeafDark);
        var pa = (pl / (inner ? 3 : 6)) * Math.PI * 2 + (inner ? 0.5 : 0);
        var tilt = inner ? 0.18 : 0.62;
        var len = inner ? 1.15 : 0.95;
        spike.scale.set(1, len, 0.55);
        spike.position.set(Math.cos(pa) * 0.07, 0.24 * len, Math.sin(pa) * 0.07);
        spike.rotation.set(Math.sin(pa) * tilt, 0, -Math.cos(pa) * tilt);
        group.add(spike);
      }
      return group;
    }
    if (spec.stem === "pomCrown") {
      var cb = new THREE.Mesh(stemGeos.crownBase, sharedClayCrimson);
      cb.position.y = 0.03;
      group.add(cb);
      for (var ct = 0; ct < 6; ct++) {
        var tooth = new THREE.Mesh(stemGeos.crownTooth, sharedClayCrimson);
        var ca = (ct / 6) * Math.PI * 2;
        tooth.position.set(Math.cos(ca) * 0.1, 0.13, Math.sin(ca) * 0.1);
        tooth.rotation.set(Math.sin(ca) * 0.35, 0, -Math.cos(ca) * 0.35);
        group.add(tooth);
      }
      return group;
    }
    if (spec.stem === "coconutEyes") {
      for (var ce = 0; ce < 3; ce++) {
        var eye = new THREE.Mesh(stemGeos.eye, sharedClayCocoa);
        var ea = (ce / 3) * Math.PI * 2;
        eye.scale.set(1, 0.45, 1);
        eye.position.set(Math.cos(ea) * 0.1, -0.005, Math.sin(ea) * 0.1);
        group.add(eye);
      }
      return group;
    }
    if (spec.stem === "peachLeaf") {
      var pStalk = new THREE.Mesh(stemGeos.nub, sharedClayWood);
      pStalk.position.y = 0.04;
      group.add(pStalk);
      for (var lf2 = 0; lf2 < 2; lf2++) {
        var pLeaf = new THREE.Mesh(stemGeos.leaf, sharedClayGreen);
        var side = lf2 === 0 ? 1 : -1;
        pLeaf.scale.set(1.5, 0.3, 0.78);
        pLeaf.position.set(0.2 * side, 0.09, lf2 === 0 ? 0.03 : -0.05);
        pLeaf.rotation.set(0, lf2 === 0 ? 0.3 : -0.5, 0.35 * side);
        group.add(pLeaf);
      }
      return group;
    }
    if (spec.stem === "melonVine") {
      var mStalk = new THREE.Mesh(stemGeos.nub, sharedClayGreen);
      mStalk.position.y = 0.06;
      group.add(mStalk);
      var mVine = new THREE.Mesh(stemGeos.vine, sharedClayGreen);
      mVine.scale.setScalar(0.8);
      mVine.position.set(0.1, 0.15, 0);
      mVine.rotation.y = 0.6;
      group.add(mVine);
      return group;
    }
    if (spec.stem === "tinyNub") {
      var tn = new THREE.Mesh(stemGeos.tinyNub, sharedClayWood);
      tn.scale.set(1, 0.7, 1);
      group.add(tn);
      return group;
    }
    if (spec.stem === "calyx") {
      for (var i = 0; i < 5; i++) {
        var petal = new THREE.Mesh(stemGeos.petal, sharedClayGreen);
        petal.scale.set(1.55, 0.32, 0.72);
        var ang = (i / 5) * Math.PI * 2;
        petal.position.set(Math.cos(ang) * 0.18, 0.03, Math.sin(ang) * 0.18);
        petal.rotation.y = -ang;
        petal.rotation.z = -0.24;
        group.add(petal);
      }
      var nub = new THREE.Mesh(stemGeos.nub, sharedClayGreen);
      nub.position.y = 0.09;
      group.add(nub);
    } else if (spec.stem === "appleStem" || spec.stem === "leaf") {
      var stalk = new THREE.Mesh(stemGeos.stalk, sharedClayWood);
      stalk.position.y = 0.11;
      stalk.rotation.z = 0.18;
      group.add(stalk);

      var lf = new THREE.Mesh(stemGeos.leaf, sharedClayGreen);
      lf.scale.set(1.55, 0.32, 0.82);
      lf.position.set(0.18, 0.17, 0);
      lf.rotation.z = 0.32;
      group.add(lf);
    } else if (spec.stem === "vine") {
      var vStalk = new THREE.Mesh(stemGeos.vine, sharedClayGreen);
      vStalk.position.set(0.04, 0.09, 0);
      group.add(vStalk);
    } else if (spec.stem === "tuft") {
      for (var k = 0; k < 4; k++) {
        var fin = new THREE.Mesh(stemGeos.fin, sharedClayGreen);
        fin.scale.set(0.65, 1.7, 0.45);
        var a = (k / 4) * Math.PI * 2;
        fin.position.set(Math.cos(a) * 0.09, 0.11, Math.sin(a) * 0.09);
        fin.rotation.z = -Math.cos(a) * 0.45;
        fin.rotation.x = Math.sin(a) * 0.45;
        group.add(fin);
      }
    } else if (spec.stem === "crystal") {
      var ring = new THREE.Mesh(stemGeos.iceRing, sharedClayIce);
      ring.position.y = -topY;
      ring.rotation.x = Math.PI * 0.32;
      group.add(ring);
      var gem = new THREE.Mesh(stemGeos.gem, sharedClayIce);
      gem.position.y = 0.14;
      group.add(gem);
    } else if (spec.stem === "starCrown") {
      var halo = new THREE.Mesh(stemGeos.goldRing, sharedClayGold);
      halo.position.y = -topY;
      halo.rotation.x = -Math.PI * 0.28;
      group.add(halo);
      var crown = new THREE.Mesh(stemGeos.gem, sharedClayGold);
      crown.position.y = 0.15;
      group.add(crown);
    } else if (spec.stem === "blossom") {
      var rim = new THREE.Mesh(stemGeos.blossom, sharedClayIndigo);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 0.02;
      group.add(rim);
    } else {
      var button = new THREE.Mesh(stemGeos.button, sharedClayWood);
      button.position.y = 0.01;
      group.add(button);
    }
    return group;
  }

  // Real-time arbitrary-plane 3D mesh clipper producing two watertight multi-material BufferGeometries
  // Group 0 = Soft-Clay Peel material, Group 1 = Glossy Jelly Cross-Section material
  function sliceFruitGeometry(baseGeo, planePoint, planeNormal) {
    var n = planeNormal.clone().normalize();
    var p0 = planePoint;

    var posAttr = baseGeo.attributes.position.array;
    var normAttr = baseGeo.attributes.normal.array;
    var uvAttr = baseGeo.attributes.uv.array;
    var vertCount = posAttr.length / 3;

    var posSide = { p: [], n: [], uv: [] };
    var negSide = { p: [], n: [], uv: [] };
    var capSegments = [];

    function signedDist(ix) {
      var vx = posAttr[ix * 3] - p0.x;
      var vy = posAttr[ix * 3 + 1] - p0.y;
      var vz = posAttr[ix * 3 + 2] - p0.z;
      var d = vx * n.x + vy * n.y + vz * n.z;
      // Nudge exact on-plane vertices consistently so plane-mesh intersection never degenerates at poles or meridians
      return Math.abs(d) < 1e-5 ? 1e-5 : d;
    }

    function readVert(ix) {
      return {
        px: posAttr[ix * 3],
        py: posAttr[ix * 3 + 1],
        pz: posAttr[ix * 3 + 2],
        nx: normAttr[ix * 3],
        ny: normAttr[ix * 3 + 1],
        nz: normAttr[ix * 3 + 2],
        u: uvAttr[ix * 2],
        v: uvAttr[ix * 2 + 1],
      };
    }

    function lerpVert(va, vb, da, db) {
      var denom = da - db;
      var t = Math.abs(denom) < 1e-8 ? 0.5 : da / denom;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      var nx = va.nx + (vb.nx - va.nx) * t;
      var ny = va.ny + (vb.ny - va.ny) * t;
      var nz = va.nz + (vb.nz - va.nz) * t;
      var nl = Math.hypot(nx, ny, nz) || 1;
      return {
        px: va.px + (vb.px - va.px) * t,
        py: va.py + (vb.py - va.py) * t,
        pz: va.pz + (vb.pz - va.pz) * t,
        nx: nx / nl,
        ny: ny / nl,
        nz: nz / nl,
        u: va.u + (vb.u - va.u) * t,
        v: va.v + (vb.v - va.v) * t,
      };
    }

    function pushTri(buf, v0, v1, v2) {
      buf.p.push(v0.px, v0.py, v0.pz, v1.px, v1.py, v1.pz, v2.px, v2.py, v2.pz);
      buf.n.push(v0.nx, v0.ny, v0.nz, v1.nx, v1.ny, v1.nz, v2.nx, v2.ny, v2.nz);
      buf.uv.push(v0.u, v0.v, v1.u, v1.v, v2.u, v2.v);
    }

    for (var tIdx = 0; tIdx < vertCount; tIdx += 3) {
      var d0 = signedDist(tIdx);
      var d1 = signedDist(tIdx + 1);
      var d2 = signedDist(tIdx + 2);

      var b0 = d0 >= 0;
      var b1 = d1 >= 0;
      var b2 = d2 >= 0;

      var v0 = readVert(tIdx);
      var v1 = readVert(tIdx + 1);
      var v2 = readVert(tIdx + 2);

      if (b0 && b1 && b2) {
        pushTri(posSide, v0, v1, v2);
        continue;
      }
      if (!b0 && !b1 && !b2) {
        pushTri(negSide, v0, v1, v2);
        continue;
      }

      var va, vb, vc, da, db, dc, aIsPos;
      if (b0 !== b1 && b0 !== b2) {
        va = v0; vb = v1; vc = v2; da = d0; db = d1; dc = d2; aIsPos = b0;
      } else if (b1 !== b0 && b1 !== b2) {
        va = v1; vb = v2; vc = v0; da = d1; db = d2; dc = d0; aIsPos = b1;
      } else {
        va = v2; vb = v0; vc = v1; da = d2; db = d0; dc = d1; aIsPos = b2;
      }

      var iAB = lerpVert(va, vb, da, db);
      var iAC = lerpVert(va, vc, da, dc);

      var singleBuf = aIsPos ? posSide : negSide;
      var pairBuf = aIsPos ? negSide : posSide;

      pushTri(singleBuf, va, iAB, iAC);
      pushTri(pairBuf, iAB, vb, vc);
      pushTri(pairBuf, iAB, vc, iAC);

      capSegments.push([iAB, iAC]);
    }

    if (posSide.p.length === 0 || negSide.p.length === 0 || capSegments.length < 3) {
      return null;
    }

    var ref = Math.abs(n.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    var uAxis = new THREE.Vector3().crossVectors(ref, n).normalize();
    var vAxis = new THREE.Vector3().crossVectors(n, uAxis).normalize();

    var cx = 0;
    var cy = 0;
    var cz = 0;
    var ptCount = capSegments.length * 2;
    for (var s = 0; s < capSegments.length; s++) {
      cx += capSegments[s][0].px + capSegments[s][1].px;
      cy += capSegments[s][0].py + capSegments[s][1].py;
      cz += capSegments[s][0].pz + capSegments[s][1].pz;
    }
    cx /= ptCount;
    cy /= ptCount;
    cz /= ptCount;

    var maxU = 0.05;
    var maxV = 0.05;
    for (var s2 = 0; s2 < capSegments.length; s2++) {
      for (var end = 0; end < 2; end++) {
        var pt = capSegments[s2][end];
        var dx = pt.px - cx;
        var dy = pt.py - cy;
        var dz = pt.pz - cz;
        var su = Math.abs(dx * uAxis.x + dy * uAxis.y + dz * uAxis.z);
        var sv = Math.abs(dx * vAxis.x + dy * vAxis.y + dz * vAxis.z);
        if (su > maxU) maxU = su;
        if (sv > maxV) maxV = sv;
      }
    }

    // Map every rim point directly onto the circular flesh texture's outer rind ring (radius 0.482)
    // so pear necks, strawberry tips, and oval cuts all align rind-to-peel with zero background bleed!
    function capRimUV(px, py, pz, flipU) {
      var dx = px - cx;
      var dy = py - cy;
      var dz = pz - cz;
      var ru = (dx * uAxis.x + dy * uAxis.y + dz * uAxis.z) / maxU;
      var rv = (dx * vAxis.x + dy * vAxis.y + dz * vAxis.z) / maxV;
      var rLen = Math.hypot(ru, rv) || 1;
      ru /= rLen;
      rv /= rLen;
      var signU = flipU ? -1 : 1;
      return [
        Math.max(0.015, Math.min(0.985, 0.5 + signU * 0.48 * ru)),
        Math.max(0.015, Math.min(0.985, 0.5 + 0.48 * rv)),
      ];
    }

    function finalizeHalf(peelBuf, capNormalSign) {
      var peelVertCount = peelBuf.p.length / 3;
      var cnx = n.x * capNormalSign;
      var cny = n.y * capNormalSign;
      var cnz = n.z * capNormalSign;
      var flipU = capNormalSign < 0;

      for (var k = 0; k < capSegments.length; k++) {
        var p1 = capSegments[k][0];
        var p2 = capSegments[k][1];

        var ax = p1.px - cx, ay = p1.py - cy, az = p1.pz - cz;
        var bx = p2.px - cx, by = p2.py - cy, bz = p2.pz - cz;
        var crx = ay * bz - az * by;
        var cry = az * bx - ax * bz;
        var crz = ax * by - ay * bx;
        var dot = crx * cnx + cry * cny + crz * cnz;

        var first = dot >= 0 ? p1 : p2;
        var second = dot >= 0 ? p2 : p1;

        var uv1 = capRimUV(first.px, first.py, first.pz, flipU);
        var uv2 = capRimUV(second.px, second.py, second.pz, flipU);

        peelBuf.p.push(cx, cy, cz, first.px, first.py, first.pz, second.px, second.py, second.pz);
        peelBuf.n.push(cnx, cny, cnz, cnx, cny, cnz, cnx, cny, cnz);
        peelBuf.uv.push(0.5, 0.5, uv1[0], uv1[1], uv2[0], uv2[1]);
      }

      var capVertCount = capSegments.length * 3;
      var outGeo = new THREE.BufferGeometry();
      outGeo.setAttribute("position", new THREE.Float32BufferAttribute(peelBuf.p, 3));
      outGeo.setAttribute("normal", new THREE.Float32BufferAttribute(peelBuf.n, 3));
      outGeo.setAttribute("uv", new THREE.Float32BufferAttribute(peelBuf.uv, 2));
      outGeo.addGroup(0, peelVertCount, 0);
      outGeo.addGroup(peelVertCount, capVertCount, 1);
      return outGeo;
    }

    return {
      posGeo: finalizeHalf(posSide, -1),
      negGeo: finalizeHalf(negSide, 1),
      centroid: new THREE.Vector3(cx, cy, cz),
    };
  }

  return {
    NORMAL_FRUIT_KEYS: NORMAL_FRUIT_KEYS,
    FRUITS: FRUITS,
    getWholeFruitGeometry: getWholeFruitGeometry,
    createFruitStemGroup: createFruitStemGroup,
    sliceFruitGeometry: sliceFruitGeometry,
  };
});
