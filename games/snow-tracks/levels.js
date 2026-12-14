(function (root) {
  "use strict";

  // Deterministic pseudo-random helper so every level's pine forest & rock layout
  // is rich, organic, collision-safe, and 100% reproducible.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildTrailWaypoints(start, end, bend, seed) {
    var rng = mulberry32(seed);
    var pts = [start];
    var steps = 5;
    var dx = end[0] - start[0];
    var dz = end[1] - start[1];
    var len = Math.hypot(dx, dz) || 1;
    var px = -dz / len;
    var pz = dx / len;
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      var arc = Math.sin(t * Math.PI) * bend + (rng() - 0.5) * 1.4;
      pts.push([
        start[0] + dx * t + px * arc,
        start[1] + dz * t + pz * arc,
      ]);
    }
    pts.push(end);
    return pts;
  }

  var RAW_LEVELS = [
    // ==================== CHAPTER 1: 晴日初雪 (1 - 6) ====================
    {
      id: 1,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "门前的小蹄印",
      subtitle: "顺着雪地上的两瓣尖蹄印，去岩壁后找小梅花鹿吧",
      radius: 17,
      dusk: 0.0,
      snowRate: 0.0,
      trackFade: 0.0,
      wind: [0.88, -0.25],
      targets: [
        { species: "fawn", trackStart: [-1.8, 4.2], pos: [-8.8, 7.6], bend: 2.2 },
      ],
      decoys: [],
      woods: [[-4.8, 5.4]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 2,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "松林红尾巴",
      subtitle: "排成直线的梅花爪印，通向哪根空心倒木呢？",
      radius: 18,
      dusk: 0.0,
      snowRate: 0.0,
      trackFade: 0.0,
      wind: [0.92, -0.18],
      targets: [
        { species: "fox", trackStart: [2.2, 3.8], pos: [9.6, 5.8], bend: -2.4 },
      ],
      decoys: [],
      woods: [[5.5, 2.2]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 3,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "会呼吸的圆雪包",
      subtitle: "前二大、后二小的跳跳印，钻进了松软的圆雪包里",
      radius: 18,
      dusk: 0.0,
      snowRate: 0.0,
      trackFade: 0.0,
      wind: [0.85, 0.30],
      targets: [
        { species: "hare", trackStart: [1.2, 4.6], pos: [7.8, -7.2], bend: 3.1 },
      ],
      decoys: [],
      woods: [[4.8, -1.6]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 4,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "树顶掉下的松果",
      subtitle: "并排四颗小爪印停在大雪松下，走近摇晃松树试试！",
      radius: 19,
      dusk: 0.0,
      snowRate: 0.1,
      trackFade: 0.0,
      wind: [0.78, -0.42],
      targets: [
        { species: "squirrel", trackStart: [-2.4, 3.4], pos: [-7.4, -8.2], bend: -2.8 },
      ],
      decoys: [],
      woods: [[-5.6, -2.5]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 5,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "四颗点的小拱坑",
      subtitle: "双蹄后方多出两颗小悬蹄墨点，小野猪崽正在拱雪呢",
      radius: 19,
      dusk: 0.0,
      snowRate: 0.15,
      trackFade: 0.0,
      wind: [0.90, 0.15],
      targets: [
        { species: "boar", trackStart: [-1.4, 4.8], pos: [-10.6, 2.2], bend: 2.6 },
      ],
      decoys: [
        { kind: "cone", start: [1.5, 5.2], end: [6.5, 8.8], bend: 1.4 },
      ],
      woods: [[-6.2, 4.4]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 6,
      chapter: 1,
      chapterName: "第一章 · 晴日初雪",
      title: "竹叶小雪鞋",
      subtitle: "像小树杈一样的三趾竹叶印，通往积雪老树桩",
      radius: 20,
      dusk: 0.05,
      snowRate: 0.2,
      trackFade: 0.0,
      wind: [0.82, -0.36],
      targets: [
        { species: "bird", trackStart: [2.0, 2.8], pos: [9.2, -9.0], bend: -2.6 },
      ],
      decoys: [
        { kind: "cone", start: [-2.0, 4.5], end: [-7.2, 8.0], bend: -1.6 },
      ],
      woods: [[5.2, -4.0]],
      lanterns: [],
      barriers: [],
    },

    // ==================== CHAPTER 2: 起风松林 (7 - 12) ====================
    {
      id: 7,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "分岔的两串脚印",
      subtitle: "小梅花鹿和白雪兔的脚印交叉啦，把两只都领回暖屋吧",
      radius: 22,
      dusk: 0.20,
      snowRate: 0.35,
      trackFade: 0.005,
      wind: [0.94, 0.22],
      targets: [
        { species: "fawn", trackStart: [-2.6, 5.2], pos: [10.4, 8.8], bend: 2.4 },
        { species: "hare", trackStart: [2.8, 5.0], pos: [-10.2, 8.4], bend: -2.4 },
      ],
      decoys: [],
      woods: [[0.2, 7.6], [-5.8, 3.2]],
      lanterns: [],
      barriers: [[0.0, 11.2, 1.3]],
    },
    {
      id: 8,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "树上与倒木边",
      subtitle: "起风了！找齐红松鼠和赤狐，看高空炊烟飘来的方向回家",
      radius: 23,
      dusk: 0.24,
      snowRate: 0.40,
      trackFade: 0.006,
      wind: [0.86, -0.48],
      targets: [
        { species: "squirrel", trackStart: [-2.0, 3.6], pos: [-11.8, -7.4], bend: -3.2 },
        { species: "fox", trackStart: [2.4, 3.8], pos: [11.6, -6.8], bend: 3.0 },
      ],
      decoys: [],
      woods: [[-6.5, -2.0], [6.8, -1.5]],
      lanterns: [],
      barriers: [[-4.8, -5.2, 1.2], [5.0, -4.8, 1.2]],
    },
    {
      id: 9,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "真假雪地印",
      subtitle: "别被滚落的松果痕骗到，认准小野猪和雪松鸡的真脚印！",
      radius: 23,
      dusk: 0.26,
      snowRate: 0.42,
      trackFade: 0.007,
      wind: [-0.88, 0.35],
      targets: [
        { species: "boar", trackStart: [-1.8, 4.4], pos: [-12.2, 5.8], bend: 3.0 },
        { species: "bird", trackStart: [1.8, 4.2], pos: [4.8, -12.4], bend: -2.8 },
      ],
      decoys: [
        { kind: "cone", start: [0.4, 4.8], end: [9.8, 8.6], bend: 2.0 },
        { kind: "cone", start: [-2.8, 2.4], end: [-8.6, -9.2], bend: -1.8 },
      ],
      woods: [[-7.2, 2.8], [2.8, -7.2]],
      lanterns: [],
      barriers: [[-6.2, 7.6, 1.25]],
    },
    {
      id: 10,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "绕过灰岩山脊",
      subtitle: "山岩挡住了视线，顺着脚印绕过去找小鹿和红松鼠",
      radius: 24,
      dusk: 0.28,
      snowRate: 0.45,
      trackFade: 0.008,
      wind: [0.76, 0.58],
      targets: [
        { species: "fawn", trackStart: [-3.2, 2.2], pos: [-11.4, -10.6], bend: -3.8 },
        { species: "squirrel", trackStart: [3.0, 2.8], pos: [12.4, 3.6], bend: 3.4 },
      ],
      decoys: [],
      woods: [[-8.2, -4.4], [7.6, 4.2]],
      lanterns: [[-5.6, -5.6]],
      barriers: [
        [-4.5, -3.4, 1.35],
        [-2.8, -4.4, 1.25],
        [5.6, 0.5, 1.3],
      ],
    },
    {
      id: 11,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "雪包捉迷藏",
      subtitle: "林间有好几个圆雪包，跟着跳跳印和四点蹄印找对藏身处",
      radius: 24,
      dusk: 0.32,
      snowRate: 0.48,
      trackFade: 0.009,
      wind: [-0.82, -0.52],
      targets: [
        { species: "hare", trackStart: [1.6, 4.8], pos: [11.8, 9.6], bend: -2.8 },
        { species: "boar", trackStart: [-2.2, 4.6], pos: [-3.6, 13.4], bend: 2.6 },
      ],
      decoys: [
        { kind: "mound", start: [2.2, 3.0], end: [9.4, -5.4], bend: 1.6 },
      ],
      woods: [[6.4, 7.2], [-2.8, 8.8]],
      lanterns: [[3.6, 6.8]],
      barriers: [[3.8, 10.2, 1.3]],
    },
    {
      id: 12,
      chapter: 2,
      chapterName: "第二章 · 起风松林",
      title: "松林三伙伴",
      subtitle: "一次找齐赤狐、白雪兔和雪松鸡，排成热闹小尾巴回家！",
      radius: 25,
      dusk: 0.36,
      snowRate: 0.52,
      trackFade: 0.010,
      wind: [0.92, -0.32],
      targets: [
        { species: "fox", trackStart: [-2.6, 4.4], pos: [-13.2, 7.4], bend: 2.8 },
        { species: "hare", trackStart: [2.4, 4.6], pos: [12.6, 8.2], bend: -2.8 },
        { species: "bird", trackStart: [0.8, -3.6], pos: [2.6, -13.6], bend: 2.6 },
      ],
      decoys: [],
      woods: [[-7.6, 5.2], [7.4, 5.8], [1.4, -8.4]],
      lanterns: [[0.0, 6.4]],
      barriers: [[-6.0, 9.2, 1.25], [6.2, 9.4, 1.25]],
    },

    // ==================== CHAPTER 3: 暮色归途 (13 - 18) ====================
    {
      id: 13,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "点亮雪原小路灯",
      subtitle: "暮色飘雪会慢慢盖住旧脚印，路过木路灯点亮暖光护路吧",
      radius: 25,
      dusk: 0.82,
      snowRate: 0.78,
      trackFade: 0.015,
      wind: [0.88, 0.42],
      targets: [
        { species: "fawn", trackStart: [-2.4, 4.6], pos: [-13.4, 9.2], bend: 2.8 },
        { species: "hare", trackStart: [2.6, 4.2], pos: [13.0, -5.8], bend: 3.2 },
      ],
      decoys: [],
      woods: [[-8.6, 6.8], [8.2, -2.4]],
      lanterns: [[-6.4, 6.2], [6.6, -1.8]],
      barriers: [[-5.2, 9.8, 1.3]],
    },
    {
      id: 14,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "逆着炊烟找木屋",
      subtitle: "北风把炊烟长长吹向南方，接上松鼠和赤狐逆风找暖窗！",
      radius: 26,
      dusk: 0.86,
      snowRate: 0.82,
      trackFade: 0.016,
      wind: [0.22, 0.96],
      targets: [
        { species: "squirrel", trackStart: [-2.8, -2.8], pos: [-12.6, -12.2], bend: -3.4 },
        { species: "fox", trackStart: [2.8, -2.6], pos: [12.8, -11.4], bend: 3.4 },
      ],
      decoys: [
        { kind: "cone", start: [0.0, 5.0], end: [1.6, 12.6], bend: 2.2 },
      ],
      woods: [[-7.6, -7.8], [7.8, -7.4]],
      lanterns: [[-5.4, -6.2], [5.6, -5.8]],
      barriers: [[-8.2, -4.6, 1.3], [8.2, -4.2, 1.3]],
    },
    {
      id: 15,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "风雪里的柴火队",
      subtitle: "拾起三捆木柴让炉火更旺，把小野猪和雪松鸡接回家烤火",
      radius: 26,
      dusk: 0.88,
      snowRate: 0.85,
      trackFade: 0.017,
      wind: [-0.90, 0.38],
      targets: [
        { species: "boar", trackStart: [-3.0, 3.8], pos: [-14.2, 2.4], bend: 3.4 },
        { species: "bird", trackStart: [2.6, 4.4], pos: [9.8, 13.2], bend: -3.2 },
      ],
      decoys: [],
      woods: [[-6.8, 3.6], [4.6, 7.6], [-2.2, -6.4]],
      lanterns: [[-8.4, 2.8], [5.8, 8.8]],
      barriers: [[-8.6, 6.2, 1.3], [3.6, 11.4, 1.25]],
    },
    {
      id: 16,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "深林三重奏",
      subtitle: "暮色雪谷里交织着三条长足迹：小鹿、赤狐与小野猪崽",
      radius: 27,
      dusk: 0.90,
      snowRate: 0.88,
      trackFade: 0.018,
      wind: [0.85, -0.48],
      targets: [
        { species: "fawn", trackStart: [-2.8, 4.6], pos: [-14.4, 10.4], bend: 3.2 },
        { species: "fox", trackStart: [2.8, 4.4], pos: [14.6, 7.8], bend: -3.2 },
        { species: "boar", trackStart: [-1.4, -3.6], pos: [-8.6, -14.2], bend: -2.8 },
      ],
      decoys: [
        { kind: "cone", start: [2.4, -3.2], end: [10.4, -10.8], bend: 2.2 },
      ],
      woods: [[-9.2, 7.6], [9.4, 5.8], [-5.2, -9.2]],
      lanterns: [[-6.8, 6.8], [7.2, 5.2], [-4.4, -7.8]],
      barriers: [[-7.2, 11.4, 1.35], [7.8, 10.2, 1.35]],
    },
    {
      id: 17,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "风雪渐紧前",
      subtitle: "大雪纷飞，用右上角远景眺望炊烟，接回雪兔、松鼠和雪松鸡",
      radius: 28,
      dusk: 0.93,
      snowRate: 0.94,
      trackFade: 0.020,
      wind: [-0.74, -0.64],
      targets: [
        { species: "hare", trackStart: [2.8, 4.8], pos: [13.8, 11.4], bend: 3.4 },
        { species: "squirrel", trackStart: [-3.2, 3.2], pos: [-14.8, -5.6], bend: -3.6 },
        { species: "bird", trackStart: [2.2, -3.6], pos: [8.8, -14.6], bend: 3.0 },
      ],
      decoys: [
        { kind: "mound", start: [-2.0, 5.0], end: [-8.8, 12.2], bend: 2.0 },
      ],
      woods: [[8.6, 8.2], [-9.4, -2.4], [5.8, -9.4]],
      lanterns: [[6.8, 7.4], [-7.8, -1.8], [4.8, -8.2]],
      barriers: [[8.2, 4.2, 1.3], [-8.8, -8.6, 1.3]],
    },
    {
      id: 18,
      chapter: 3,
      chapterName: "第三章 · 暮色归途",
      title: "暖冬大团圆",
      subtitle: "终章：把小鹿、赤狐、白雪兔和红松鼠全部接回灯火通明的暖木屋！",
      radius: 29,
      dusk: 0.95,
      snowRate: 1.0,
      trackFade: 0.018,
      wind: [0.90, -0.35],
      targets: [
        { species: "fawn", trackStart: [-2.8, 4.8], pos: [-14.8, 11.6], bend: 3.4 },
        { species: "fox", trackStart: [2.8, 4.8], pos: [15.2, 10.6], bend: -3.4 },
        { species: "hare", trackStart: [3.0, -2.8], pos: [14.4, -12.4], bend: 3.2 },
        { species: "squirrel", trackStart: [-3.0, -2.8], pos: [-13.8, -12.8], bend: -3.2 },
      ],
      decoys: [],
      woods: [[-8.6, 8.2], [8.8, 7.8], [8.4, -7.8], [-8.4, -8.2]],
      lanterns: [[-6.4, 6.4], [6.6, 6.2], [6.4, -6.2], [-6.4, -6.4]],
      barriers: [[0.0, 12.4, 1.4], [0.0, -11.8, 1.4], [-11.8, 0.0, 1.35], [12.0, 0.0, 1.35]],
    },
  ];

  function generateForestLayout(lvl) {
    var rng = mulberry32(lvl.id * 977 + 1337);
    var R = lvl.radius;
    var trees = [];
    var rocks = [
      // Classic crag ridge behind the cabin's left-rear wall (matching reference artwork!)
      { type: "CragRockA", x: -3.9, z: -1.1, rot: 0.35, scale: 1.02, radius: 1.15 },
      { type: "CragRockB", x: -2.8, z: -2.1, rot: 0.14, scale: 1.12, radius: 1.10 },
    ];

    (lvl.barriers || []).forEach(function (b, idx) {
      rocks.push({
        type: idx % 2 === 0 ? "CragRockA" : "CragRockB",
        x: b[0],
        z: b[1],
        rot: rng() * Math.PI * 2,
        scale: b[2] || 1.2,
        radius: 1.15 * (b[2] || 1.2),
      });
    });

    // Build waypoints for every target trail & decoy trail first so trees never block trails!
    var builtTargets = lvl.targets.map(function (t, idx) {
      var wps = buildTrailWaypoints(t.trackStart, t.pos, t.bend || 2.0, lvl.id * 100 + idx * 17);
      return {
        species: t.species,
        pos: t.pos,
        waypoints: wps,
      };
    });

    var builtDecoys = (lvl.decoys || []).map(function (d, idx) {
      return {
        kind: d.kind,
        end: d.end,
        waypoints: buildTrailWaypoints(d.start, d.end, d.bend || 1.5, lvl.id * 200 + idx * 31),
      };
    });

    function nearProtected(x, z, minDist) {
      // Keep cabin yard & front porch clear
      if (Math.hypot(x - 0.0, z - 0.6) < 4.9) return true;
      for (var i = 0; i < builtTargets.length; i++) {
        var tp = builtTargets[i].pos;
        if (Math.hypot(x - tp[0], z - tp[1]) < 2.8) return true;
        var wps = builtTargets[i].waypoints;
        for (var k = 0; k < wps.length - 1; k++) {
          var ax = wps[k][0], az = wps[k][1];
          var bx = wps[k + 1][0], bz = wps[k + 1][1];
          var vx = bx - ax, vz = bz - az;
          var l2 = vx * vx + vz * vz || 1;
          var u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
          if (Math.hypot(x - (ax + vx * u), z - (az + vz * u)) < minDist) return true;
        }
      }
      for (var w = 0; w < (lvl.woods || []).length; w++) {
        if (Math.hypot(x - lvl.woods[w][0], z - lvl.woods[w][1]) < 1.9) return true;
      }
      for (var l = 0; l < (lvl.lanterns || []).length; l++) {
        if (Math.hypot(x - lvl.lanterns[l][0], z - lvl.lanterns[l][1]) < 2.0) return true;
      }
      for (var r = 0; r < rocks.length; r++) {
        if (Math.hypot(x - rocks[r].x, z - rocks[r].z) < rocks[r].radius + 1.1) return true;
      }
      for (var t2 = 0; t2 < trees.length; t2++) {
        if (Math.hypot(x - trees[t2].x, z - trees[t2].z) < 2.15) return true;
      }
      return false;
    }

    // Signature pine cluster to the right & upper-left of the cabin (matching reference painting!)
    var signaturePines = [
      { type: "SnowPineTall", x: 3.2, z: -1.8, scale: 1.02 },
      { type: "SnowPineMid", x: 4.8, z: 0.4, scale: 1.04 },
      { type: "SnowPineSmall", x: 6.3, z: -0.9, scale: 1.0 },
      { type: "SnowPineTall", x: -5.4, z: -4.8, scale: 1.05 },
      { type: "SnowPineSmall", x: -3.7, z: -3.9, scale: 0.96 },
    ];
    signaturePines.forEach(function (sp) {
      if (!nearProtected(sp.x, sp.z, 1.35)) {
        trees.push({
          type: sp.type,
          x: sp.x,
          z: sp.z,
          rot: rng() * Math.PI * 2,
          scale: sp.scale,
          radius: sp.type === "SnowPineSmall" ? 0.65 : 0.92,
        });
      }
    });

    // Scatter clustered natural pine groves across the snowfield + soft boundary ring
    var desiredTrees = Math.round(R * 2.5);
    var attempts = 0;
    while (trees.length < desiredTrees && attempts < 900) {
      attempts++;
      var ang = rng() * Math.PI * 2;
      var dist = 5.2 + Math.pow(rng(), 0.72) * (R + 2.5 - 5.2);
      var tx = Math.cos(ang) * dist;
      var tz = Math.sin(ang) * dist;
      if (nearProtected(tx, tz, 1.55)) continue;
      var roll = rng();
      var ptype = roll < 0.34 ? "SnowPineTall" : roll < 0.72 ? "SnowPineMid" : "SnowPineSmall";
      var sc = 0.88 + rng() * 0.28;
      trees.push({
        type: ptype,
        x: tx,
        z: tz,
        rot: rng() * Math.PI * 2,
        scale: sc,
        radius: (ptype === "SnowPineSmall" ? 0.62 : 0.88) * sc,
      });
    }

    return {
      id: lvl.id,
      chapter: lvl.chapter,
      chapterName: lvl.chapterName,
      title: lvl.title,
      subtitle: lvl.subtitle,
      radius: R,
      dusk: lvl.dusk,
      snowRate: lvl.snowRate,
      trackFade: lvl.trackFade,
      wind: lvl.wind,
      targets: builtTargets,
      decoys: builtDecoys,
      woods: (lvl.woods || []).slice(),
      lanterns: (lvl.lanterns || []).slice(),
      trees: trees,
      rocks: rocks,
    };
  }

  function createFreeYardLevel() {
    var base = {
      id: 0,
      chapter: 0,
      chapterName: "自由漫步 · 暖屋雪院",
      title: "暖屋雪院",
      subtitle: "和救回来的小动物们一起在雪地里踩脚印、摇松雪、添柴看烟圈吧！",
      radius: 19,
      dusk: 0.12,
      snowRate: 0.30,
      trackFade: 0.012,
      wind: [0.88, -0.30],
      targets: [],
      decoys: [],
      woods: [[-4.8, 3.8], [5.4, 3.6], [-3.2, -5.8]],
      lanterns: [[-4.2, 2.2], [4.4, 2.2]],
      barriers: [],
    };
    return generateForestLayout(base);
  }

  root.SnowTracksLevels = {
    COUNT: RAW_LEVELS.length,
    ALL: RAW_LEVELS,
    build: function (levelNumber) {
      if (levelNumber === 0) return createFreeYardLevel();
      var idx = Math.max(0, Math.min(RAW_LEVELS.length - 1, (levelNumber || 1) - 1));
      return generateForestLayout(RAW_LEVELS[idx]);
    },
  };
})(window);
