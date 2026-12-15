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

    // ==================== CHAPTER 4: 雪地剧场 (19 - 24 · 新旧足迹、步距与侦探推理) ====================
    {
      id: 19,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "新雪与旧脚印",
      subtitle: "浅白模糊的是旧脚印，墨黑清晰的是新脚印！先找线索再接小鹿和雪兔回家",
      radius: 22,
      dusk: 0.06,
      snowRate: 0.18,
      trackFade: 0.0,
      wind: [0.88, -0.25],
      oldTrails: [
        {
          species: "fawn",
          start: [-1.4, 4.2],
          end: [-8.6, 4.8],
          bend: 1.5,
          prop: "TreeStump",
          hint: "这串蹄印已经被新雪盖得浅浅发白啦，小梅花鹿早就离开旧树桩咯！去找墨色深的新脚印吧！",
        },
        {
          species: "hare",
          start: [1.6, 4.4],
          end: [8.4, 3.6],
          bend: -1.3,
          prop: "SnowMound",
          hint: "这个扁扁的旧雪包和浅白跳印是更早留下的，快去追墨色清晰的新跳跳印吧！",
        },
      ],
      targets: [
        {
          species: "fawn",
          waypoints: [[-1.4, 4.2], [-3.8, 7.6], [-6.8, 10.4], [-10.8, 12.2]],
          pos: [-10.8, 12.2],
        },
        {
          species: "hare",
          waypoints: [[1.6, 4.4], [4.4, 7.4], [7.8, 9.8], [11.4, 11.6]],
          pos: [11.4, 11.6],
        },
      ],
      clues: [
        {
          id: "c19_old",
          pos: [-4.6, 4.7],
          title: "被雪半盖的浅白旧印",
          detail: "脚印泛白浅淡，说明下雪前就已经踩下，动物早已离开旧歇脚处啦。",
        },
        {
          id: "c19_fresh",
          pos: [-3.8, 7.6],
          title: "墨色锐利的新蹄印",
          detail: "印心墨黑、冰蓝凹边分明，这才是小梅花鹿刚刚走过的新路线！",
        },
      ],
      decoys: [],
      woods: [[0.2, 8.6]],
      lanterns: [],
      barriers: [],
    },
    {
      id: 20,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "突然加快的脚步",
      subtitle: "白雪兔的脚印间距为什么突然拉大两倍？顺着线索还原雪地小故事！",
      radius: 23,
      dusk: 0.10,
      snowRate: 0.24,
      trackFade: 0.0,
      wind: [0.82, -0.45],
      targets: [
        {
          species: "hare",
          waypoints: [[0.8, 4.4], [3.2, 6.2], [5.8, 7.6], [10.4, 10.6], [14.8, 12.8]],
          pos: [14.8, 12.8],
          sprintFromSeg: 2,
        },
        {
          species: "boar",
          trackStart: [-2.2, 4.2],
          pos: [-10.8, 8.8],
          bend: 2.4,
        },
      ],
      clues: [
        {
          id: "c20_calm",
          pos: [3.2, 6.2],
          title: "紧密均匀的慢跳印",
          detail: "起初脚印一步挨着一步，说明白雪兔正在悠闲地散步觅食。",
        },
        {
          id: "c20_cone",
          pos: [5.8, 7.6],
          prop: "PineConeProp",
          scale: 1.55,
          title: "树顶砸落的大松果",
          detail: "啪嗒！沉甸甸的松果带着积雪掉在脚边，把小雪兔吓了一大跳！",
        },
        {
          id: "c20_sprint",
          pos: [9.4, 9.9],
          title: "步距拉宽两倍的飞奔印",
          detail: "脚印间距突然拉大近两倍——小雪兔正朝东北方的圆雪包飞奔躲藏！",
        },
      ],
      decoys: [],
      woods: [[-6.2, 6.6], [7.6, 5.2]],
      lanterns: [],
      barriers: [[8.2, 12.6, 1.25]],
    },
    {
      id: 21,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "雪地上的翅膀印",
      subtitle: "赤狐脚印紧跟着雪兔印，林间空地却出现一对巨大的扇形翅膀压痕！",
      radius: 24,
      dusk: 0.22,
      snowRate: 0.34,
      trackFade: 0.005,
      wind: [-0.85, 0.38],
      targets: [
        {
          species: "hare",
          waypoints: [[-1.4, 4.2], [-3.8, 6.8], [-6.2, 9.4], [-10.6, 10.8], [-14.2, 11.6]],
          pos: [-14.2, 11.6],
          sprintFromSeg: 2,
        },
        {
          species: "fox",
          waypoints: [[0.8, 4.4], [-2.6, 6.8], [-5.6, 9.1], [-4.8, 12.8], [-3.4, 16.0]],
          pos: [-3.4, 16.0],
          sprintFromSeg: 2,
        },
      ],
      clues: [
        {
          id: "c21_follow",
          pos: [-3.2, 6.8],
          title: "一前一后的两串足迹",
          detail: "一字梅花狐狸印悄悄跟在 Y 字雪兔跳印后面，一齐走向林间空地。",
        },
        {
          id: "c21_wings",
          pos: [-6.0, 9.4],
          prop: "TrackWingSweep",
          scale: 1.45,
          rot: 0.55,
          title: "扇形展开的翅膀雪印",
          detail: "宽大的飞羽在雪面上扫出对称扇印——一只大猫头鹰刚刚从头顶俯冲掠过！",
        },
        {
          id: "c21_feather",
          pos: [-7.4, 10.2],
          prop: "ClueFeather",
          scale: 1.15,
          rot: -0.4,
          title: "掉落的斑纹飞羽",
          detail: "猫头鹰留下一根斑纹飞羽，赤狐和白雪兔都被吓得迈开大步分头藏起来啦！",
        },
      ],
      decoys: [],
      woods: [[-8.6, 6.8], [2.4, 9.4]],
      lanterns: [[-5.0, 5.4]],
      barriers: [[-8.6, 13.8, 1.25]],
    },
    {
      id: 22,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "谁偷吃了喂鸟台？",
      subtitle: "侦探案①：木屋喂鸟台空啦！找齐三处现场线索，指认贪吃的小访客",
      radius: 24,
      dusk: 0.16,
      snowRate: 0.28,
      trackFade: 0.004,
      wind: [0.88, -0.32],
      extraProps: [
        { type: "WoodBirdFeeder", x: 2.8, z: 2.4, rot: -0.45, scale: 1.05, radius: 0.48 },
      ],
      oldTrails: [
        {
          species: "bird",
          waypoints: [[2.6, 2.9], [1.4, 5.4], [-0.4, 8.2]],
          end: [-0.4, 8.2],
          prop: "TreeStump",
          hint: "这串三趾竹叶印已经被雪盖得发白，说明雪松鸡是昨天来喂鸟台的哦！",
        },
      ],
      targets: [
        {
          species: "squirrel",
          waypoints: [[3.1, 2.3], [5.8, 1.0], [8.8, -1.6], [12.4, -4.8]],
          pos: [12.4, -4.8],
        },
      ],
      clues: [
        {
          id: "c22_feeder",
          pos: [2.4, 3.2],
          title: "空喂鸟台与浅白旧鸟印",
          detail: "喂鸟台里的松子不见了！台下的雪松鸡三趾印泛白模糊，是昨天留下的旧印。",
        },
        {
          id: "c22_shells",
          pos: [5.8, 1.0],
          prop: "ClueShellHeap",
          scale: 1.25,
          rot: 0.3,
          title: "新鲜的松果鳞片壳堆",
          detail: "雪面上散落着刚剥开的红褐色松果鳞片壳，小馋猫边跑边剥果子吃！",
        },
        {
          id: "c22_paws",
          pos: [8.6, -1.4],
          title: "墨黑清晰的并排四爪印",
          detail: "新鲜的四颗小爪印成对并排，一路通向东北方的大雪松！",
        },
      ],
      decoys: [
        { kind: "mound", start: [3.2, 3.6], end: [9.2, 7.6], bend: 1.6 },
      ],
      woods: [[6.4, -3.6], [-4.2, 5.6]],
      lanterns: [],
      barriers: [[9.2, -5.6, 1.2]],
    },
    {
      id: 23,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "啃树皮的夜访客",
      subtitle: "侦探案②：小灌木被谁啃出整齐的斜切口？集齐三条线索揭晓答案",
      radius: 25,
      dusk: 0.34,
      snowRate: 0.42,
      trackFade: 0.007,
      wind: [-0.78, -0.55],
      oldTrails: [
        {
          species: "fawn",
          waypoints: [[-2.4, 3.8], [-5.2, 5.0], [-8.8, 3.8]],
          end: [-8.8, 3.8],
          prop: "TreeStump",
          hint: "小梅花鹿的尖蹄印已经发白陈旧，而且小鹿啃树皮不会留下整齐切口哦。",
        },
      ],
      targets: [
        {
          species: "hare",
          waypoints: [[-3.8, 5.6], [-6.8, 8.0], [-10.8, 10.6], [-14.0, 12.4]],
          pos: [-14.0, 12.4],
          sprintFromSeg: 1,
        },
        {
          species: "boar",
          trackStart: [2.4, 4.2],
          pos: [11.6, 8.2],
          bend: -2.6,
        },
      ],
      clues: [
        {
          id: "c23_twig",
          pos: [-3.8, 5.5],
          prop: "ClueGnawedTwig",
          scale: 1.25,
          rot: 0.5,
          title: "整齐的 45° 斜切啃痕",
          detail: "嫩树枝像被小剪刀一样斜斜切断，雪地上掉着亮黄色的新鲜木屑！",
        },
        {
          id: "c23_oldfawn",
          pos: [-5.4, 4.9],
          title: "泛白陈旧的幼鹿蹄印",
          detail: "旁边虽然有小鹿蹄印，但已被新雪盖得浅浅发白，并不是刚来的访客。",
        },
        {
          id: "c23_sprint",
          pos: [-7.0, 8.1],
          title: "大步跳开的新鲜 Y 字印",
          detail: "前二大、后二小的深墨色跳跳印从灌木旁大步蹦向西北方的圆雪包！",
        },
      ],
      decoys: [],
      woods: [[-8.6, 9.2], [6.6, 6.2]],
      lanterns: [[-4.8, 6.6]],
      barriers: [[-10.2, 7.2, 1.25]],
    },
    {
      id: 24,
      chapter: 4,
      chapterName: "第四章 · 雪地剧场",
      title: "风雪前的集合哨",
      subtitle: "终章剧场：分辨浅白旧印与加速新足迹，在风雪前接小鹿、赤狐和雪松鸡回家！",
      radius: 27,
      dusk: 0.86,
      snowRate: 0.84,
      trackFade: 0.015,
      wind: [0.88, 0.42],
      oldTrails: [
        {
          species: "fox",
          start: [1.8, 4.2],
          end: [9.4, 10.2],
          bend: 2.0,
          prop: "FallenLog",
          hint: "南坡这串狐狸印已经发白变旧啦，赤狐傍晚换去北边林子避风咯！",
        },
      ],
      targets: [
        { species: "fawn", trackStart: [-2.6, 4.6], pos: [-13.6, 10.2], bend: 3.0 },
        {
          species: "fox",
          waypoints: [[2.2, -2.6], [5.8, -5.8], [10.4, -9.2], [14.2, -11.4]],
          pos: [14.2, -11.4],
          sprintFromSeg: 1,
        },
        { species: "bird", trackStart: [-2.2, -3.2], pos: [-10.8, -12.6], bend: -2.6 },
      ],
      clues: [
        {
          id: "c24_old",
          pos: [5.2, 7.0],
          title: "南坡发白的白天旧狐印",
          detail: "往南的梅花印早已被暮雪盖得发白，去木屋北边找新鲜墨黑的狐狸脚印吧！",
        },
        {
          id: "c24_wing",
          pos: [5.8, -5.8],
          prop: "TrackWingSweep",
          scale: 1.4,
          rot: -0.6,
          title: "北林翅膀印与加速狐步",
          detail: "北林雪地上有大鸟掠过的扇形翅膀印，赤狐正迈开大步朝东北倒木奔去！",
        },
      ],
      decoys: [],
      woods: [[-7.8, 7.4], [8.2, -7.2], [-6.2, -7.8]],
      lanterns: [[-6.2, 6.2], [6.4, -6.0], [-5.4, -6.4]],
      barriers: [[-7.2, 11.0, 1.3], [8.6, -4.4, 1.3]],
    },

    // ==================== CHAPTER 5: 雪院新访客 (25 - 27 · 白雪鸮、小猞猁、小水獭) ====================
    {
      id: 25,
      chapter: 5,
      chapterName: "第五章 · 雪院新访客",
      title: "高桩上的白雪鸮",
      subtitle: "分辨前后对称的 X 字猛禽爪印与浅白旧松鸡印，去老树桩迎接北极白雪鸮！",
      radius: 23,
      dusk: 0.14,
      snowRate: 0.26,
      trackFade: 0.0,
      wind: [0.86, -0.32],
      oldTrails: [
        {
          species: "bird",
          start: [1.6, 4.2],
          end: [9.2, 6.8],
          bend: -1.6,
          prop: "TreeStump",
          hint: "这是三趾朝前的浅白旧雪松鸡脚印；白雪鸮的脚印是前后各两趾对称的 X 字印哦！",
        },
      ],
      targets: [
        {
          species: "owl",
          waypoints: [[-1.6, 4.2], [-4.8, 6.6], [-8.6, 9.2], [-12.4, 11.4]],
          pos: [-12.4, 11.4],
        },
      ],
      clues: [
        {
          id: "c25_xtalon",
          pos: [-4.8, 6.6],
          title: "对称的 X 字对生爪印",
          detail: "两趾朝前、两趾朝后呈对称十字张开，这是猫头鹰家族特有的猛禽足迹！",
        },
        {
          id: "c25_feather",
          pos: [-8.6, 9.2],
          prop: "ClueFeather",
          scale: 1.2,
          rot: 0.4,
          title: "水墨月牙斑白飞羽",
          detail: "洁白绒羽上点缀着乌墨斑纹，北极白雪鸮就在前方的积雪老树桩上歇脚呢！",
        },
      ],
      decoys: [],
      woods: [[-6.8, 5.2], [5.4, 4.6]],
      lanterns: [],
      barriers: [[-7.2, 12.2, 1.2]],
    },
    {
      id: 26,
      chapter: 5,
      chapterName: "第五章 · 雪院新访客",
      title: "穿雪鞋的小猞猁",
      subtitle: "猫科动物走路不露爪尖！顺着圆滚滚的大雪鞋猫掌印找到耳簇小猞猁",
      radius: 24,
      dusk: 0.24,
      snowRate: 0.36,
      trackFade: 0.005,
      wind: [-0.82, 0.42],
      oldTrails: [
        {
          species: "fox",
          start: [-1.8, 4.4],
          end: [-10.2, 7.6],
          bend: 1.8,
          prop: "FallenLog",
          hint: "这串偏窄的一字旧印是赤狐留下的；去另一边找又圆又宽的大猫掌印吧！",
        },
      ],
      targets: [
        {
          species: "lynx",
          waypoints: [[1.8, 4.4], [5.4, 6.8], [9.6, 8.8], [13.8, 10.6]],
          pos: [13.8, 10.6],
        },
        {
          species: "hare",
          trackStart: [2.2, -2.6],
          pos: [10.8, -10.4],
          bend: 2.4,
        },
      ],
      clues: [
        {
          id: "c26_paw",
          pos: [5.4, 6.8],
          title: "不露爪尖的圆雪鞋猫掌印",
          detail: "掌垫宽圆厚实，四颗圆趾前完全没有指甲尖点——小猞猁正把爪子收在肉垫里走路呢！",
        },
        {
          id: "c26_rock",
          pos: [9.6, 8.8],
          title: "向阳岩边的蓬松绒毛印",
          detail: "脚印边缘毛茸茸的，像穿了天然大雪鞋，正朝东南方的背风山岩走去！",
        },
      ],
      decoys: [],
      woods: [[7.4, 4.8], [6.4, -6.6]],
      lanterns: [[4.6, 5.4]],
      barriers: [[8.8, 12.2, 1.25]],
    },
    {
      id: 27,
      chapter: 5,
      chapterName: "第五章 · 雪院新访客",
      title: "肚皮滑雪的小水獭",
      subtitle: "五趾扇形蹼印中间还拖着一条肚皮滑道！接齐三位新访客回暖屋迎冬至",
      radius: 26,
      dusk: 0.78,
      snowRate: 0.72,
      trackFade: 0.012,
      wind: [0.88, 0.36],
      targets: [
        {
          species: "otter",
          waypoints: [[-1.6, 4.6], [-4.8, 8.2], [-8.8, 11.4], [-13.2, 13.6]],
          pos: [-13.2, 13.6],
          sprintFromSeg: 1,
        },
        {
          species: "owl",
          trackStart: [-2.4, -2.8],
          pos: [-12.2, -11.4],
          bend: -2.8,
        },
        {
          species: "lynx",
          trackStart: [2.6, -2.6],
          pos: [13.0, -10.8],
          bend: 2.8,
        },
      ],
      clues: [
        {
          id: "c27_web",
          pos: [-4.8, 8.2],
          title: "五趾小扇子蹼掌印",
          detail: "五颗圆趾像小扇子一样张开，中间连着浅浅的冰蓝脚蹼印！",
        },
        {
          id: "c27_slide",
          pos: [-8.8, 11.4],
          title: "哧溜！圆肚皮滑雪槽",
          detail: "步距突然拉长并留下一道顺滑凹槽——小水獭正用肚皮当雪橇滑向空心倒木呢！",
        },
      ],
      decoys: [],
      woods: [[-7.4, 9.6], [-7.6, -7.4], [7.8, -7.2]],
      lanterns: [[-5.8, 6.8], [-6.0, -6.2], [6.2, -6.0]],
      barriers: [[-9.2, 7.0, 1.25], [8.2, -4.2, 1.25]],
    },
  ];

  function nearPolyline(x, z, wps, minDist) {
    for (var k = 0; k < wps.length - 1; k++) {
      var ax = wps[k][0], az = wps[k][1];
      var bx = wps[k + 1][0], bz = wps[k + 1][1];
      var vx = bx - ax, vz = bz - az;
      var l2 = vx * vx + vz * vz || 1;
      var u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
      if (Math.hypot(x - (ax + vx * u), z - (az + vz * u)) < minDist) return true;
    }
    return false;
  }

  function generateForestLayout(lvl) {
    var seedNum = typeof lvl.customSeed === "number" ? lvl.customSeed : (lvl.id * 977 + 1337);
    var rng = mulberry32(seedNum);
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

    // Build waypoints for every target trail, decoy trail & old trail first so trees never block trails!
    var builtTargets = (lvl.targets || []).map(function (t, idx) {
      var wps = Array.isArray(t.waypoints) && t.waypoints.length >= 2
        ? t.waypoints.map(function (p) { return p.slice(); })
        : buildTrailWaypoints(t.trackStart, t.pos, t.bend || 2.0, lvl.id * 100 + idx * 17);
      return {
        species: t.species,
        pos: t.pos,
        waypoints: wps,
        sprintFromSeg: typeof t.sprintFromSeg === "number" ? t.sprintFromSeg : -1,
        strideMult: t.strideMult || 1.0,
        coverKind: t.coverKind || null,
      };
    });

    var builtDecoys = (lvl.decoys || []).map(function (d, idx) {
      var wps = Array.isArray(d.waypoints) && d.waypoints.length >= 2
        ? d.waypoints.map(function (p) { return p.slice(); })
        : buildTrailWaypoints(d.start, d.end, d.bend || 1.5, lvl.id * 200 + idx * 31);
      return {
        kind: d.kind,
        end: d.end,
        waypoints: wps,
      };
    });

    var builtOldTrails = (lvl.oldTrails || []).map(function (ot, idx) {
      var wps = Array.isArray(ot.waypoints) && ot.waypoints.length >= 2
        ? ot.waypoints.map(function (p) { return p.slice(); })
        : buildTrailWaypoints(ot.start, ot.end, ot.bend || 1.5, lvl.id * 300 + idx * 43);
      return {
        species: ot.species,
        end: ot.end,
        prop: ot.prop || "TreeStump",
        hint: ot.hint || "",
        snowCover: typeof ot.snowCover === "number" ? ot.snowCover : 0.78,
        waypoints: wps,
      };
    });

    var builtClues = (lvl.clues || []).map(function (c) {
      return Object.assign({}, c);
    });

    var builtExtraProps = (lvl.extraProps || []).map(function (p) {
      return Object.assign({}, p);
    });

    var protectedPolylines = lvl.protectedPolylines || [];

    function nearProtected(x, z, minDist) {
      // Keep cabin yard & front porch clear
      if (Math.hypot(x - 0.0, z - 0.6) < 4.9) return true;
      for (var pp = 0; pp < protectedPolylines.length; pp++) {
        var poly = protectedPolylines[pp];
        var lastP = poly[poly.length - 1];
        if (Math.hypot(x - poly[0][0], z - poly[0][1]) < 2.5) return true;
        if (Math.hypot(x - lastP[0], z - lastP[1]) < 2.8) return true;
        if (nearPolyline(x, z, poly, minDist)) return true;
      }
      for (var i = 0; i < builtTargets.length; i++) {
        var tp = builtTargets[i].pos;
        if (Math.hypot(x - tp[0], z - tp[1]) < 2.8) return true;
        if (nearPolyline(x, z, builtTargets[i].waypoints, minDist)) return true;
      }
      for (var d = 0; d < builtDecoys.length; d++) {
        if (Math.hypot(x - builtDecoys[d].end[0], z - builtDecoys[d].end[1]) < 2.1) return true;
        if (nearPolyline(x, z, builtDecoys[d].waypoints, minDist * 0.85)) return true;
      }
      for (var o = 0; o < builtOldTrails.length; o++) {
        if (Math.hypot(x - builtOldTrails[o].end[0], z - builtOldTrails[o].end[1]) < 2.2) return true;
        if (nearPolyline(x, z, builtOldTrails[o].waypoints, minDist * 0.85)) return true;
      }
      for (var c = 0; c < builtClues.length; c++) {
        if (Math.hypot(x - builtClues[c].pos[0], z - builtClues[c].pos[1]) < 2.2) return true;
      }
      for (var ep = 0; ep < builtExtraProps.length; ep++) {
        if (Math.hypot(x - builtExtraProps[ep].x, z - builtExtraProps[ep].z) < 2.2) return true;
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
    var desiredTrees = Math.round(R * (lvl.treeDensity || 2.5));
    var attempts = 0;
    while (trees.length < desiredTrees && attempts < 900) {
      attempts++;
      var ang = rng() * Math.PI * 2;
      var dist = 5.4 + Math.pow(rng(), 0.72) * (R + 2.5 - 5.4);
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
      hideSeed: lvl.hideSeed || 0,
      hideWeather: lvl.hideWeather || 0,
      targets: builtTargets,
      decoys: builtDecoys,
      oldTrails: builtOldTrails,
      clues: builtClues,
      extraProps: builtExtraProps,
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
      chapterName: "家园建造 · 暖屋雪院",
      title: "暖屋雪院",
      subtitle: "拾柴火搭起鸟屋、干草垛、喂食滑台与储柴灯棚，引来三位神秘新访客，点亮冬至灯笼夜！",
      radius: 23,
      treeDensity: 2.2,
      dusk: 0.10,
      snowRate: 0.28,
      trackFade: 0.010,
      wind: [0.88, -0.30],
      targets: [],
      decoys: [],
      // Keep all 4 yard building plots & 3 visitor trails completely clear of background pines!
      protectedPolylines: [
        [[-5.8, 1.8], [-8.8, -1.2], [-11.6, -4.2], [-14.2, -6.8]],
        [[6.0, 2.8], [9.2, 5.0], [12.2, 7.2], [15.0, 9.2]],
        [[-3.8, 6.2], [-6.8, 9.0], [-9.8, 11.8], [-12.6, 14.2]],
        [[3.2, 6.0], [0.5, 4.8]],
      ],
      woods: [[-7.6, 5.2], [8.2, -3.4], [-3.4, -7.2], [8.6, 7.8], [-9.4, -1.8], [0.6, 10.6]],
      lanterns: [[-4.2, 2.4], [4.5, 2.2], [-2.2, 7.6], [2.4, 7.6], [-6.8, -2.4], [6.8, -2.2]],
      barriers: [],
    };
    return generateForestLayout(base);
  }

  function createHideArenaLevel(seed, weather) {
    var s = (Number(seed) || 2026) & 0xffff;
    var w = Math.max(0, Math.min(2, Number(weather) || 0));
    var presets = [
      { dusk: 0.04, snowRate: 0.12, trackFade: 0.0, wind: [0.88, -0.28], lanterns: [] },
      { dusk: 0.26, snowRate: 0.45, trackFade: 0.005, wind: [-0.84, 0.42], lanterns: [[-5.6, 5.6], [5.8, -4.8]] },
      { dusk: 0.84, snowRate: 0.78, trackFade: 0.010, wind: [0.86, 0.44], lanterns: [[-5.8, 5.8], [6.0, 5.6], [5.8, -5.8], [-5.8, -5.6]] },
    ];
    var p = presets[w];
    var base = {
      id: -1,
      customSeed: s * 131 + 7919,
      hideSeed: s,
      hideWeather: w,
      treeDensity: 2.15,
      chapter: 0,
      chapterName: "亲子藏踪 · 双人同乐",
      title: "亲子雪原藏踪",
      subtitle: "仔细分辨地上的真实动物脚印与假脚印岔路，找出藏起来的小动物并领回暖木屋！",
      radius: 22,
      dusk: p.dusk,
      snowRate: p.snowRate,
      trackFade: p.trackFade,
      wind: p.wind,
      targets: [],
      decoys: [],
      woods: [[-6.2, 4.8], [6.4, -3.8]],
      lanterns: p.lanterns,
      barriers: [[-7.6, 8.6, 1.25], [8.2, -7.4, 1.25], [7.8, 7.6, 1.2]],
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
    buildHideArena: createHideArenaLevel,
  };
})(window);
