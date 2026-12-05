(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TideLevels = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const chapters = [
    { id: 0, title: "晴日金沙滩", subtitle: "挖沙引水 · 浮木与分流", scene: "sunny" },
    { id: 1, title: "珊瑚礁浅湾", subtitle: "胖海星弹跳 · 海螺喷流", scene: "coral" },
    { id: 2, title: "暖霞潮汐池", subtitle: "珍珠小蟹 · 泡泡海葵泉", scene: "sunset" },
  ];

  const levels = [
    // ==================== CHAPTER 1: 晴日金沙滩 (1 - 10) ====================
    {
      id: 1,
      chapter: 0,
      scene: "sunny",
      title: "第一道潮沟",
      hint: "用手指从扇贝水闸往下划过小丑鱼一直挖到大海，再点扇贝放水！",
      guide: [
        [640, 155],
        [640, 390],
        [640, 686],
      ],
      gates: [{ id: "g1", x: 640, y: 120 }],
      fishes: [{ id: "f1", species: "clown", x: 640, y: 390 }],
      stars: [
        { x: 640, y: 265 },
        { x: 640, y: 515 },
        { x: 640, y: 615 },
      ],
      solids: [
        { kind: "rock1", x: 380, y: 310, w: 105, h: 84 },
        { kind: "rock1", x: 900, y: 470, w: 105, h: 84 },
      ],
      demo: [
        { type: "dig", pts: [[640, 150], [640, 390], [640, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 2,
      chapter: 0,
      scene: "sunny",
      title: "弯弯绕礁石",
      hint: "大礁石挖不动哦，画一条弯弯的小溪绕过它吧！",
      gates: [{ id: "g1", x: 600, y: 120 }],
      fishes: [{ id: "f1", species: "tang", x: 760, y: 470 }],
      solids: [
        { kind: "rock2", x: 600, y: 330, w: 220, h: 86 },
      ],
      stars: [
        { x: 790, y: 255 },
        { x: 825, y: 365 },
        { x: 730, y: 590 },
      ],
      demo: [
        {
          type: "dig",
          pts: [[600, 150], [790, 250], [830, 365], [760, 470], [720, 690]],
        },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 3,
      chapter: 0,
      scene: "sunny",
      title: "顺路叫醒好朋友",
      hint: "把两处浅水洼连成一条斜坡小溪，带两条小鱼一起回家。",
      gates: [{ id: "g1", x: 420, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 470, y: 295 },
        { id: "f2", species: "puffer", x: 790, y: 485 },
      ],
      solids: [
        { kind: "rock1", x: 650, y: 250, w: 104, h: 82 },
        { kind: "rock1", x: 520, y: 510, w: 110, h: 86 },
      ],
      stars: [
        { x: 445, y: 215 },
        { x: 630, y: 390 },
        { x: 820, y: 605 },
      ],
      demo: [
        {
          type: "dig",
          pts: [[420, 150], [470, 295], [630, 390], [790, 485], [830, 690]],
        },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 4,
      chapter: 0,
      scene: "sunny",
      title: "浮木滑滑梯",
      hint: "把海水引到倾斜的浮木上，小鱼就能顺着木板滑向右边！",
      gates: [{ id: "g1", x: 390, y: 120 }],
      fishes: [{ id: "f1", species: "gold", x: 410, y: 250 }],
      solids: [
        { kind: "driftwood", x: 545, y: 385, w: 310, h: 34, angle: 0.24 },
        { kind: "rock2", x: 430, y: 525, w: 220, h: 82 },
      ],
      carves: [
        [440, 325, 34],
        [545, 350, 36],
        [665, 380, 36],
        [735, 415, 38],
      ],
      stars: [
        { x: 545, y: 342 },
        { x: 735, y: 420 },
        { x: 760, y: 575 },
      ],
      demo: [
        { type: "dig", pts: [[390, 150], [410, 250], [435, 325]] },
        { type: "dig", pts: [[720, 415], [765, 560], [765, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 5,
      chapter: 0,
      scene: "sunny",
      title: "小小分水岭",
      hint: "在礁石上方挖出左右两条岔路，让一汪海水救出两边的小鱼！",
      gates: [{ id: "g1", x: 640, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 430, y: 435 },
        { id: "f2", species: "tang", x: 850, y: 435 },
      ],
      solids: [
        { kind: "rock1", x: 640, y: 350, w: 108, h: 86 },
        { kind: "rock1", x: 640, y: 525, w: 112, h: 88 },
      ],
      stars: [
        { x: 640, y: 215 },
        { x: 430, y: 575 },
        { x: 850, y: 575 },
      ],
      demo: [
        { type: "dig", pts: [[640, 150], [640, 240]] },
        { type: "dig", pts: [[640, 240], [460, 320], [430, 435], [430, 690]] },
        { type: "dig", pts: [[640, 240], [820, 320], [850, 435], [850, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 6,
      chapter: 0,
      scene: "sunny",
      title: "双贝齐放",
      hint: "左右两座扇贝水闸都要点开，一起汇入中央水湾吧！",
      gates: [
        { id: "g1", x: 360, y: 120 },
        { id: "g2", x: 920, y: 120 },
      ],
      fishes: [
        { id: "f1", species: "puffer", x: 420, y: 330 },
        { id: "f2", species: "gold", x: 860, y: 330 },
        { id: "f3", species: "clown", x: 640, y: 515 },
      ],
      solids: [
        { kind: "rock2", x: 360, y: 485, w: 200, h: 80 },
        { kind: "rock2", x: 920, y: 485, w: 200, h: 80 },
      ],
      stars: [
        { x: 520, y: 420 },
        { x: 760, y: 420 },
        { x: 640, y: 615 },
      ],
      demo: [
        { type: "dig", pts: [[360, 150], [420, 330], [520, 420], [640, 515]] },
        { type: "dig", pts: [[920, 150], [860, 330], [760, 420], [640, 515]] },
        { type: "dig", pts: [[640, 515], [640, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 10 },
      ],
    },

    {
      id: 7,
      chapter: 0,
      scene: "sunny",
      title: "避开干海绵",
      hint: "黄色的多孔海绵会把海水喝光光，记得挖弯道绕开它！",
      gates: [{ id: "g1", x: 560, y: 120 }],
      fishes: [{ id: "f1", species: "tang", x: 580, y: 520 }],
      sponges: [
        { id: "sp1", x: 555, y: 325, r: 36, absorbChance: 0.55 },
        { id: "sp2", x: 625, y: 355, r: 34, absorbChance: 0.55 },
      ],
      solids: [
        { kind: "rock1", x: 835, y: 340, w: 104, h: 82 },
      ],
      stars: [
        { x: 390, y: 265 },
        { x: 380, y: 405 },
        { x: 580, y: 615 },
      ],
      demo: [
        {
          type: "dig",
          pts: [[560, 150], [395, 255], [375, 405], [580, 520], [580, 690]],
        },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 8,
      chapter: 0,
      scene: "sunny",
      title: "双折浮木桥",
      hint: "两根浮木搭成了之字滑梯，只要把头尾和中间缺口挖通就行啦。",
      gates: [{ id: "g1", x: 370, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 745, y: 345 },
        { id: "f2", species: "puffer", x: 475, y: 545 },
      ],
      solids: [
        { kind: "driftwood", x: 530, y: 285, w: 290, h: 32, angle: 0.22 },
        { kind: "driftwood", x: 630, y: 470, w: 290, h: 32, angle: -0.22 },
      ],
      carves: [
        [420, 232, 34],
        [535, 255, 36],
        [655, 285, 36],
        [735, 398, 34],
        [625, 435, 36],
        [515, 465, 36],
      ],
      stars: [
        { x: 540, y: 248 },
        { x: 625, y: 428 },
        { x: 475, y: 625 },
      ],
      demo: [
        { type: "dig", pts: [[370, 150], [415, 235]] },
        { type: "dig", pts: [[670, 290], [745, 345], [740, 402]] },
        { type: "dig", pts: [[465, 480], [455, 515], [475, 545], [475, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 9,
      chapter: 0,
      scene: "sunny",
      title: "三鱼串串乐",
      hint: "绕过海绵和礁石，用一条长长的海岸水道把三条小鱼都接走！",
      gates: [{ id: "g1", x: 330, y: 120 }],
      fishes: [
        { id: "f1", species: "gold", x: 360, y: 265 },
        { id: "f2", species: "tang", x: 640, y: 410 },
        { id: "f3", species: "clown", x: 900, y: 545 },
      ],
      sponges: [
        { id: "sp1", x: 380, y: 435, r: 36, absorbChance: 0.55 },
        { id: "sp2", x: 865, y: 345, r: 36, absorbChance: 0.55 },
      ],
      solids: [
        { kind: "rock2", x: 620, y: 255, w: 190, h: 74 },
        { kind: "rock2", x: 620, y: 565, w: 190, h: 74 },
      ],
      stars: [
        { x: 495, y: 345 },
        { x: 775, y: 475 },
        { x: 910, y: 625 },
      ],
      demo: [
        {
          type: "dig",
          pts: [
            [330, 150],
            [360, 265],
            [495, 345],
            [640, 410],
            [775, 475],
            [900, 545],
            [915, 690],
          ],
        },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 10,
      chapter: 0,
      scene: "sunny",
      title: "晴日沙滩大合流",
      hint: "两路清泉顺着浮木避开海绵，带着三条小鱼一起冲向海浪！",
      gates: [
        { id: "g1", x: 340, y: 120 },
        { id: "g2", x: 940, y: 120 },
      ],
      fishes: [
        { id: "f1", species: "clown", x: 540, y: 355 },
        { id: "f2", species: "puffer", x: 740, y: 355 },
        { id: "f3", species: "tang", x: 640, y: 545 },
      ],
      solids: [
        { kind: "driftwood", x: 425, y: 275, w: 230, h: 30, angle: 0.24 },
        { kind: "driftwood", x: 855, y: 275, w: 230, h: 30, angle: -0.24 },
        { kind: "rock1", x: 430, y: 515, w: 104, h: 82 },
        { kind: "rock1", x: 850, y: 515, w: 104, h: 82 },
      ],
      sponges: [{ id: "sp1", x: 640, y: 245, r: 34, absorbChance: 0.5 }],
      carves: [
        [345, 215, 34],
        [435, 240, 34],
        [520, 270, 34],
        [935, 215, 34],
        [845, 240, 34],
        [760, 270, 34],
      ],
      stars: [
        { x: 540, y: 445 },
        { x: 740, y: 445 },
        { x: 640, y: 625 },
      ],
      demo: [
        { type: "dig", pts: [[340, 150], [345, 215]] },
        { type: "dig", pts: [[525, 275], [540, 355], [540, 445], [640, 545]] },
        { type: "dig", pts: [[940, 150], [935, 215]] },
        { type: "dig", pts: [[755, 275], [740, 355], [740, 445], [640, 545]] },
        { type: "dig", pts: [[640, 545], [640, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 8 },
      ],
    },

    // ==================== CHAPTER 2: 珊瑚礁浅湾 (11 - 20) ====================
    {
      id: 11,
      chapter: 1,
      scene: "coral",
      title: "胖海星弹一弹",
      hint: "长石墙挡住了去路！把水和小鱼引向胖海星，嗖地飞过去吧！",
      gates: [{ id: "g1", x: 380, y: 120 }],
      fishes: [{ id: "f1", species: "clown", x: 380, y: 265 }],
      starfishes: [
        {
          id: "sf1",
          x: 410,
          y: 395,
          launchVx: 7.4,
          launchVy: -2.4,
          airFrames: 38,
          landX: 695,
          landY: 420,
        },
      ],
      solids: [
        { kind: "rock2", x: 555, y: 340, w: 120, h: 250, angle: 0 },
        { kind: "rock2", x: 555, y: 545, w: 120, h: 230, angle: 0 },
      ],
      stars: [
        { x: 555, y: 365 },
        { x: 695, y: 425, carve: true },
        { x: 720, y: 575 },
      ],
      demo: [
        { type: "dig", pts: [[380, 150], [380, 265], [410, 395]] },
        { type: "dig", pts: [[695, 420], [725, 575], [725, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 12,
      chapter: 1,
      scene: "coral",
      title: "两级跳跳乐",
      hint: "两只胖海星接力弹跳，连续越过两道珊瑚石坝！",
      gates: [{ id: "g1", x: 260, y: 120 }],
      fishes: [
        { id: "f1", species: "tang", x: 260, y: 255 },
        { id: "f2", species: "gold", x: 925, y: 535 },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 280,
          y: 385,
          launchVx: 7.2,
          launchVy: -2.3,
          airFrames: 36,
          landX: 540,
          landY: 405,
        },
        {
          id: "sf2",
          x: 595,
          y: 495,
          launchVx: 7.4,
          launchVy: -2.5,
          airFrames: 38,
          landX: 880,
          landY: 515,
        },
      ],
      solids: [
        { kind: "rock2", x: 415, y: 430, w: 96, h: 420 },
        { kind: "rock2", x: 740, y: 470, w: 96, h: 390 },
      ],
      stars: [
        { x: 415, y: 355 },
        { x: 740, y: 445 },
        { x: 930, y: 620 },
      ],
      demo: [
        { type: "dig", pts: [[260, 150], [260, 255], [280, 385]] },
        { type: "dig", pts: [[540, 405], [595, 495]] },
        { type: "dig", pts: [[880, 515], [925, 535], [930, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 13,
      chapter: 1,
      scene: "coral",
      title: "空中摘星汇合",
      hint: "左边的小河豚坐胖海星飞过礁石，和右边的蓝小鲷一起冲浪！",
      gates: [{ id: "g1", x: 350, y: 120 }],
      fishes: [
        { id: "f1", species: "puffer", x: 360, y: 270 },
        { id: "f2", species: "tang", x: 775, y: 495 },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 420,
          y: 415,
          launchVx: 8.1,
          launchVy: -2.8,
          airFrames: 40,
          landX: 745,
          landY: 430,
        },
      ],
      solids: [
        { kind: "rock2", x: 585, y: 465, w: 120, h: 390 },
      ],
      sponges: [{ id: "sp1", x: 260, y: 430, r: 34, absorbChance: 0.55 }],
      stars: [
        { x: 585, y: 375 },
        { x: 760, y: 445, carve: true },
        { x: 790, y: 605 },
      ],
      demo: [
        { type: "dig", pts: [[350, 150], [360, 270], [420, 415]] },
        { type: "dig", pts: [[745, 430], [775, 495], [795, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 14,
      chapter: 1,
      scene: "coral",
      title: "海螺呜呜吹",
      hint: "把海水引到绿色螺旋海螺里，高速水柱会飞越沙脊喷进远方水潭！",
      gates: [{ id: "g1", x: 320, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 320, y: 240 },
        { id: "f2", species: "gold", x: 785, y: 445 },
      ],
      conches: [
        {
          id: "c1",
          x: 350,
          y: 355,
          angles: [0.02],
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 580,
          landY: 370,
        },
      ],
      solids: [
        { kind: "rock2", x: 465, y: 465, w: 110, h: 240 },
      ],
      stars: [
        { x: 465, y: 362 },
        { x: 685, y: 405 },
        { x: 805, y: 585 },
      ],
      demo: [
        { type: "dig", pts: [[320, 150], [320, 240], [350, 355]] },
        { type: "dig", pts: [[580, 370], [685, 405], [785, 445], [810, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 15,
      chapter: 1,
      scene: "coral",
      title: "转转海螺口",
      hint: "点带圆环的海螺转向右侧水潭，避开下方的干海绵！",
      gates: [{ id: "g1", x: 360, y: 120 }],
      fishes: [{ id: "f1", species: "puffer", x: 810, y: 455 }],
      conches: [
        {
          id: "c1",
          x: 375,
          y: 320,
          angles: [1.57, 0.04],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 605,
          landY: 340,
        },
      ],
      sponges: [
        { id: "sp1", x: 375, y: 520, r: 42, absorbChance: 0.8 },
      ],
      solids: [{ kind: "rock2", x: 495, y: 465, w: 100, h: 260 }],
      stars: [
        { x: 495, y: 330 },
        { x: 710, y: 395 },
        { x: 820, y: 590 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[360, 150], [375, 320]] },
        { type: "dig", pts: [[605, 340], [710, 395], [810, 455], [825, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 16,
      chapter: 1,
      scene: "coral",
      title: "海螺配海星",
      hint: "先用海螺把小鱼横向喷送到胖海星上，再腾空飞过大石墙！",
      gates: [{ id: "g1", x: 270, y: 120 }],
      fishes: [{ id: "f1", species: "clown", x: 270, y: 245 }],
      conches: [
        {
          id: "c1",
          x: 295,
          y: 365,
          angles: [0.02],
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 525,
          landY: 380,
        },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 650,
          y: 445,
          launchVx: 7.4,
          launchVy: -2.2,
          airFrames: 38,
          landX: 930,
          landY: 475,
        },
      ],
      solids: [
        { kind: "rock2", x: 415, y: 505, w: 110, h: 230 },
        { kind: "rock2", x: 785, y: 485, w: 108, h: 360 },
      ],
      stars: [
        { x: 415, y: 372 },
        { x: 785, y: 415 },
        { x: 940, y: 595 },
      ],
      demo: [
        { type: "dig", pts: [[270, 150], [270, 245], [295, 365]] },
        { type: "dig", pts: [[525, 380], [650, 445]] },
        { type: "dig", pts: [[930, 475], [945, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 17,
      chapter: 1,
      scene: "coral",
      title: "双螺折返赛",
      hint: "两只可转向海螺一右一左，把水流折返送进下层的小鱼湾！",
      gates: [{ id: "g1", x: 320, y: 120 }],
      fishes: [
        { id: "f1", species: "tang", x: 760, y: 315 },
        { id: "f2", species: "gold", x: 420, y: 555 },
      ],
      conches: [
        {
          id: "c1",
          x: 340,
          y: 265,
          angles: [2.4, 0.04],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 570,
          landY: 285,
        },
        {
          id: "c2",
          x: 845,
          y: 425,
          angles: [0.2, 3.06],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 615,
          landY: 455,
        },
      ],
      solids: [
        { kind: "rock2", x: 455, y: 365, w: 100, h: 190 },
        { kind: "rock2", x: 730, y: 525, w: 100, h: 190 },
      ],
      stars: [
        { x: 455, y: 275 },
        { x: 730, y: 440 },
        { x: 420, y: 625 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "conch", id: "c2", clicks: 1 },
        { type: "dig", pts: [[320, 150], [340, 265]] },
        { type: "dig", pts: [[570, 285], [760, 315], [845, 425]] },
        { type: "dig", pts: [[615, 455], [420, 555], [420, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 18,
      chapter: 1,
      scene: "coral",
      title: "分流弹射双鱼",
      hint: "左路坐胖海星跳过石墙，右路转好海螺飞越礁石，双路会师！",
      gates: [
        { id: "g1", x: 280, y: 120 },
        { id: "g2", x: 650, y: 120 },
      ],
      fishes: [
        { id: "f1", species: "clown", x: 280, y: 255 },
        { id: "f2", species: "puffer", x: 995, y: 435 },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 310,
          y: 410,
          launchVx: 6.8,
          launchVy: -2.2,
          airFrames: 36,
          landX: 555,
          landY: 440,
        },
      ],
      conches: [
        {
          id: "c1",
          x: 665,
          y: 295,
          angles: [2.7, 0.08],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 895,
          landY: 325,
        },
      ],
      solids: [
        { kind: "rock2", x: 435, y: 475, w: 96, h: 370 },
        { kind: "rock2", x: 780, y: 425, w: 96, h: 250 },
      ],
      stars: [
        { x: 435, y: 370 },
        { x: 780, y: 312 },
        { x: 575, y: 585 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[280, 150], [280, 255], [310, 410]] },
        { type: "dig", pts: [[555, 440], [580, 690]] },
        { type: "dig", pts: [[650, 150], [665, 295]] },
        { type: "dig", pts: [[895, 325], [995, 435], [995, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 8 },
      ],
    },

    {
      id: 19,
      chapter: 1,
      scene: "coral",
      title: "掠过海绵滩",
      hint: "转准海螺角度，让高速水柱从三团干海绵正上方飞跃过去！",
      gates: [{ id: "g1", x: 290, y: 120 }],
      fishes: [
        { id: "f1", species: "tang", x: 675, y: 365 },
        { id: "f2", species: "gold", x: 895, y: 525 },
      ],
      conches: [
        {
          id: "c1",
          x: 310,
          y: 295,
          angles: [1.5, 0.04],
          angleIndex: 0,
          power: 10.2,
          jetFrames: 26,
          airFrames: 24,
          landX: 565,
          landY: 320,
        },
      ],
      sponges: [
        { id: "sp1", x: 390, y: 415, r: 38, absorbChance: 0.78 },
        { id: "sp2", x: 465, y: 415, r: 38, absorbChance: 0.78 },
        { id: "sp3", x: 310, y: 475, r: 40, absorbChance: 0.78 },
      ],
      solids: [{ kind: "rock1", x: 660, y: 565, w: 112, h: 86 }],
      stars: [
        { x: 440, y: 308 },
        { x: 785, y: 445 },
        { x: 905, y: 620 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[290, 150], [310, 295]] },
        { type: "dig", pts: [[565, 320], [675, 365], [785, 445], [895, 525], [910, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 20,
      chapter: 1,
      scene: "coral",
      title: "珊瑚湾狂欢节",
      hint: "转好海螺飞越左礁石，再坐胖海星跳过右石坝，三条小鱼齐入海！",
      gates: [{ id: "g1", x: 250, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 250, y: 240 },
        { id: "f2", species: "puffer", x: 605, y: 405 },
        { id: "f3", species: "tang", x: 965, y: 525 },
      ],
      conches: [
        {
          id: "c1",
          x: 275,
          y: 350,
          angles: [2.2, 0.04],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 505,
          landY: 370,
        },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 650,
          y: 485,
          launchVx: 7.4,
          launchVy: -2.3,
          airFrames: 38,
          landX: 930,
          landY: 505,
        },
      ],
      solids: [
        { kind: "rock2", x: 395, y: 485, w: 100, h: 270 },
        { kind: "rock2", x: 790, y: 495, w: 96, h: 360 },
      ],
      stars: [
        { x: 395, y: 360 },
        { x: 790, y: 420 },
        { x: 970, y: 620 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[250, 150], [250, 240], [275, 350]] },
        { type: "dig", pts: [[505, 370], [605, 405], [650, 485]] },
        { type: "dig", pts: [[930, 505], [965, 525], [975, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    // ==================== CHAPTER 3: 暖霞潮汐池 (21 - 30) ====================
    {
      id: 21,
      chapter: 2,
      scene: "sunset",
      title: "送颗珍珠给小蟹",
      hint: "红小蟹挡在峡谷口啦！先把白珍珠冲给它，它就会抱着珍珠让路哦。",
      gates: [
        { id: "g1", x: 430, y: 120 },
        { id: "g2", x: 790, y: 120 },
      ],
      pearls: [{ id: "p1", x: 450, y: 285 }],
      crabs: [{ id: "cr1", x: 660, y: 505, asideDx: -56, asideDy: -12 }],
      fishes: [{ id: "f1", species: "clown", x: 780, y: 315 }],
      solids: [
        { kind: "rock2", x: 470, y: 515, w: 280, h: 92 },
        { kind: "rock2", x: 850, y: 515, w: 280, h: 92 },
      ],
      stars: [
        { x: 535, y: 395 },
        { x: 740, y: 415 },
        { x: 660, y: 610 },
      ],
      demo: [
        { type: "dig", pts: [[430, 150], [450, 285], [535, 395], [660, 505]] },
        { type: "dig", pts: [[790, 150], [780, 315], [740, 415], [660, 505], [660, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 45 },
      ],
    },

    {
      id: 22,
      chapter: 2,
      scene: "sunset",
      title: "海星投递员",
      hint: "让胖海星把白珍珠空投过石墙送给红小蟹，再接小鱼入海！",
      gates: [
        { id: "g1", x: 290, y: 120 },
        { id: "g2", x: 820, y: 120 },
      ],
      pearls: [{ id: "p1", x: 295, y: 255 }],
      starfishes: [
        {
          id: "sf1",
          x: 330,
          y: 395,
          launchVx: 7.4,
          launchVy: -2.3,
          airFrames: 38,
          landX: 615,
          landY: 420,
        },
      ],
      crabs: [{ id: "cr1", x: 745, y: 525, asideDx: -56, asideDy: -10 }],
      fishes: [
        { id: "f1", species: "tang", x: 820, y: 285 },
        { id: "f2", species: "puffer", x: 800, y: 415 },
      ],
      solids: [
        { kind: "rock2", x: 475, y: 470, w: 100, h: 390 },
        { kind: "rock2", x: 585, y: 545, w: 220, h: 86 },
        { kind: "rock2", x: 935, y: 545, w: 260, h: 86 },
      ],
      stars: [
        { x: 475, y: 365 },
        { x: 810, y: 350 },
        { x: 745, y: 620 },
      ],
      demo: [
        { type: "dig", pts: [[290, 150], [295, 255], [330, 395]] },
        { type: "dig", pts: [[615, 420], [745, 525]] },
        { type: "dig", pts: [[820, 150], [820, 285], [800, 415], [745, 525], [745, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 55 },
      ],
    },

    {
      id: 23,
      chapter: 2,
      scene: "sunset",
      title: "一水双送巧开门",
      hint: "一汪潮水分成两支：左支送珍珠哄小蟹，右支带小鱼去峡谷汇合！",
      gates: [{ id: "g1", x: 600, y: 120 }],
      pearls: [{ id: "p1", x: 430, y: 300 }],
      crabs: [{ id: "cr1", x: 620, y: 535, asideDx: -56, asideDy: -10 }],
      fishes: [{ id: "f1", species: "gold", x: 815, y: 365 }],
      solids: [
        { kind: "rock1", x: 610, y: 335, w: 110, h: 86 },
        { kind: "rock2", x: 425, y: 545, w: 280, h: 88 },
        { kind: "rock2", x: 815, y: 545, w: 280, h: 88 },
      ],
      stars: [
        { x: 495, y: 415 },
        { x: 745, y: 455 },
        { x: 620, y: 620 },
      ],
      demo: [
        { type: "dig", pts: [[600, 150], [600, 225]] },
        { type: "dig", pts: [[600, 225], [430, 300], [495, 415], [620, 535]] },
        { type: "dig", pts: [[600, 225], [785, 290], [815, 365], [745, 455], [620, 535], [620, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 24,
      chapter: 2,
      scene: "sunset",
      title: "泡泡海葵升空啦",
      hint: "在蓝色海葵正上方往上挖出烟囱，泡泡会把小鱼托过右侧高高的石脊！",
      gates: [{ id: "g1", x: 340, y: 120 }],
      fishes: [{ id: "f1", species: "clown", x: 380, y: 475 }],
      anemones: [
        { id: "an1", x: 545, y: 520, liftH: 230, pushX: 2.5 },
      ],
      solids: [
        { kind: "rock2", x: 390, y: 595, w: 320, h: 84 },
        { kind: "rock2", x: 685, y: 525, w: 104, h: 270 },
      ],
      stars: [
        { x: 545, y: 405 },
        { x: 685, y: 335, carve: true },
        { x: 825, y: 535 },
      ],
      demo: [
        { type: "dig", pts: [[340, 150], [380, 475], [545, 520]] },
        { type: "dig", pts: [[545, 520], [545, 325], [690, 330], [825, 470], [835, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 25,
      chapter: 2,
      scene: "sunset",
      title: "泡泡托珍珠",
      hint: "用泡泡海葵把谷底的白珍珠托上石脊，滚给守门的红小蟹吧！",
      gates: [
        { id: "g1", x: 300, y: 120 },
        { id: "g2", x: 920, y: 120 },
      ],
      pearls: [{ id: "p1", x: 330, y: 455 }],
      anemones: [{ id: "an1", x: 485, y: 515, liftH: 225, pushX: 2.5 }],
      crabs: [{ id: "cr1", x: 815, y: 515, asideDx: 56, asideDy: -10 }],
      fishes: [
        { id: "f1", species: "puffer", x: 920, y: 285 },
        { id: "f2", species: "tang", x: 900, y: 405 },
      ],
      solids: [
        { kind: "rock2", x: 350, y: 590, w: 290, h: 82 },
        { kind: "rock2", x: 625, y: 520, w: 100, h: 275 },
        { kind: "rock2", x: 1005, y: 525, w: 250, h: 86 },
      ],
      stars: [
        { x: 485, y: 385 },
        { x: 635, y: 330, carve: true },
        { x: 815, y: 615 },
      ],
      demo: [
        { type: "dig", pts: [[300, 150], [330, 455], [485, 515]] },
        { type: "dig", pts: [[485, 515], [485, 320], [640, 325], [755, 420], [815, 515]] },
        { type: "dig", pts: [[920, 150], [920, 285], [900, 405], [815, 515], [815, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 65 },
      ],
    },

    {
      id: 26,
      chapter: 2,
      scene: "sunset",
      title: "双泉翻山越岭",
      hint: "连续两座晚霞石峰！搭两座泡泡电梯带小鱼翻山越岭回家。",
      gates: [{ id: "g1", x: 230, y: 120 }],
      fishes: [
        { id: "f1", species: "clown", x: 245, y: 385 },
        { id: "f2", species: "gold", x: 615, y: 425 },
      ],
      anemones: [
        { id: "an1", x: 380, y: 505, liftH: 225, pushX: 2.6 },
        { id: "an2", x: 755, y: 515, liftH: 225, pushX: 2.6 },
      ],
      solids: [
        { kind: "rock2", x: 260, y: 590, w: 240, h: 80 },
        { kind: "rock2", x: 500, y: 520, w: 92, h: 275 },
        { kind: "rock2", x: 655, y: 605, w: 210, h: 76 },
        { kind: "rock2", x: 885, y: 520, w: 92, h: 275 },
      ],
      stars: [
        { x: 500, y: 325, carve: true },
        { x: 885, y: 325, carve: true },
        { x: 1015, y: 565 },
      ],
      demo: [
        { type: "dig", pts: [[230, 150], [245, 385], [380, 505]] },
        { type: "dig", pts: [[380, 505], [380, 320], [505, 325], [615, 425], [755, 515]] },
        { type: "dig", pts: [[755, 515], [755, 320], [890, 325], [1015, 490], [1020, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 27,
      chapter: 2,
      scene: "sunset",
      title: "海螺吹进泡泡泉",
      hint: "转好海螺把水流射过石脊送进泡泡海葵，升空后再踩胖海星入海！",
      gates: [{ id: "g1", x: 240, y: 120 }],
      fishes: [{ id: "f1", species: "tang", x: 240, y: 250 }],
      conches: [
        {
          id: "c1",
          x: 260,
          y: 380,
          angles: [-1.85, 0.08],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 490,
          landY: 410,
        },
      ],
      anemones: [{ id: "an1", x: 575, y: 475, liftH: 225, pushX: 2.5 }],
      starfishes: [
        {
          id: "sf1",
          x: 785,
          y: 365,
          launchVx: 7.2,
          launchVy: -2.0,
          airFrames: 36,
          landX: 1035,
          landY: 415,
        },
      ],
      sponges: [{ id: "sp1", x: 895, y: 515, r: 42, absorbChance: 0.75 }],
      solids: [
        { kind: "rock2", x: 205, y: 555, w: 280, h: 86 },
        { kind: "rock2", x: 375, y: 505, w: 96, h: 250 },
        { kind: "rock2", x: 700, y: 505, w: 92, h: 280 },
      ],
      stars: [
        { x: 375, y: 392 },
        { x: 700, y: 295, carve: true },
        { x: 1045, y: 575 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[240, 150], [240, 250], [260, 380]] },
        { type: "dig", pts: [[490, 410], [575, 475]] },
        { type: "dig", pts: [[575, 475], [575, 290], [705, 295], [785, 365]] },
        { type: "dig", pts: [[1035, 415], [1045, 690]] },
        { type: "gate", id: "g1", tick: 5 },
      ],
    },

    {
      id: 28,
      chapter: 2,
      scene: "sunset",
      title: "双蟹守双门",
      hint: "左右两只红小蟹都在等珍珠礼物呢，分两路送出珍珠为三条鱼开门！",
      gates: [
        { id: "g1", x: 350, y: 120 },
        { id: "g2", x: 930, y: 120 },
      ],
      pearls: [
        { id: "p1", x: 250, y: 290 },
        { id: "p2", x: 1030, y: 290 },
      ],
      crabs: [
        { id: "cr1", x: 430, y: 535, asideDx: -54, asideDy: -10 },
        { id: "cr2", x: 850, y: 535, asideDx: 54, asideDy: -10 },
      ],
      fishes: [
        { id: "f1", species: "clown", x: 475, y: 315 },
        { id: "f2", species: "puffer", x: 805, y: 315 },
        { id: "f3", species: "gold", x: 525, y: 415 },
      ],
      solids: [
        { kind: "rock2", x: 245, y: 555, w: 240, h: 86 },
        { kind: "rock2", x: 640, y: 565, w: 265, h: 84 },
        { kind: "rock2", x: 1035, y: 555, w: 240, h: 86 },
      ],
      stars: [
        { x: 330, y: 425 },
        { x: 950, y: 425 },
        { x: 430, y: 620 },
      ],
      demo: [
        { type: "dig", pts: [[350, 150], [350, 215]] },
        { type: "dig", pts: [[350, 215], [250, 290], [330, 425], [430, 535]] },
        { type: "dig", pts: [[350, 215], [475, 315], [525, 415], [430, 535], [430, 690]] },
        { type: "dig", pts: [[930, 150], [930, 215]] },
        { type: "dig", pts: [[930, 215], [1030, 290], [950, 425], [850, 535]] },
        { type: "dig", pts: [[930, 215], [805, 315], [850, 535], [850, 690]] },
        { type: "gate", id: "g1", tick: 5 },
        { type: "gate", id: "g2", tick: 8 },
      ],
    },

    {
      id: 29,
      chapter: 2,
      scene: "sunset",
      title: "晚霞机关交响曲",
      hint: "浮木导流送珍珠开蟹门，再坐胖海星越过礁石和伙伴团聚！",
      gates: [
        { id: "g1", x: 310, y: 120 },
        { id: "g2", x: 610, y: 120 },
      ],
      pearls: [{ id: "p1", x: 565, y: 245 }],
      crabs: [{ id: "cr1", x: 885, y: 535, asideDx: 56, asideDy: -10 }],
      fishes: [
        { id: "f1", species: "clown", x: 310, y: 245 },
        { id: "f2", species: "tang", x: 775, y: 285 },
        { id: "f3", species: "puffer", x: 865, y: 415 },
      ],
      starfishes: [
        {
          id: "sf1",
          x: 340,
          y: 415,
          launchVx: 7.5,
          launchVy: -2.2,
          airFrames: 38,
          landX: 625,
          landY: 445,
        },
      ],
      solids: [
        { kind: "driftwood", x: 665, y: 350, w: 220, h: 30, angle: 0.22 },
        { kind: "rock2", x: 480, y: 495, w: 96, h: 330 },
        { kind: "rock2", x: 695, y: 555, w: 265, h: 86 },
        { kind: "rock2", x: 1075, y: 555, w: 265, h: 86 },
      ],
      stars: [
        { x: 480, y: 375 },
        { x: 745, y: 465 },
        { x: 885, y: 620 },
      ],
      demo: [
        { type: "dig", pts: [[310, 150], [310, 245], [340, 415]] },
        { type: "dig", pts: [[610, 150], [565, 245], [575, 295]] },
        { type: "dig", pts: [[610, 190], [775, 285], [865, 415], [885, 535]] },
        { type: "dig", pts: [[760, 355], [865, 415]] },
        { type: "dig", pts: [[625, 445], [745, 465], [885, 535], [885, 690]] },
        { type: "gate", id: "g2", tick: 5 },
        { type: "gate", id: "g1", tick: 35 },
      ],
    },

    {
      id: 30,
      chapter: 2,
      scene: "sunset",
      title: "潮汐大团圆",
      hint: "转海螺、升泡泡、送珍珠开蟹门，护送四条小鱼回家！",
      gates: [
        { id: "g1", x: 215, y: 120 },
        { id: "g2", x: 920, y: 120 },
      ],
      fishes: [
        { id: "f1", species: "clown", x: 215, y: 245 },
        { id: "f2", species: "tang", x: 525, y: 445 },
        { id: "f3", species: "puffer", x: 920, y: 265 },
        { id: "f4", species: "gold", x: 955, y: 415 },
      ],
      pearls: [{ id: "p1", x: 825, y: 350 }],
      crabs: [{ id: "cr1", x: 925, y: 540, asideDx: 56, asideDy: -10 }],
      conches: [
        {
          id: "c1",
          x: 235,
          y: 375,
          angles: [2.2, 0.08],
          angleIndex: 0,
          power: 9.6,
          jetFrames: 24,
          airFrames: 22,
          landX: 465,
          landY: 405,
        },
      ],
      anemones: [{ id: "an1", x: 545, y: 495, liftH: 225, pushX: 2.5 }],
      starfishes: [
        {
          id: "sf1",
          x: 735,
          y: 375,
          launchVx: 6.4,
          launchVy: -1.9,
          airFrames: 34,
          landX: 940,
          landY: 425,
        },
      ],
      solids: [
        { kind: "rock2", x: 350, y: 505, w: 92, h: 250 },
        { kind: "rock2", x: 665, y: 505, w: 88, h: 280 },
        { kind: "rock2", x: 775, y: 555, w: 205, h: 84 },
        { kind: "rock2", x: 1110, y: 555, w: 245, h: 84 },
      ],
      stars: [
        { x: 350, y: 390 },
        { x: 665, y: 295, carve: true },
        { x: 925, y: 625 },
      ],
      demo: [
        { type: "conch", id: "c1", clicks: 1 },
        { type: "dig", pts: [[920, 150], [920, 265]] },
        { type: "dig", pts: [[920, 265], [825, 350], [925, 540]] },
        { type: "dig", pts: [[920, 265], [955, 415], [925, 540], [925, 690]] },
        { type: "dig", pts: [[215, 150], [215, 245], [235, 375]] },
        { type: "dig", pts: [[465, 405], [525, 445], [545, 495]] },
        { type: "dig", pts: [[545, 495], [545, 290], [670, 295], [735, 375]] },
        { type: "gate", id: "g2", tick: 5 },
        { type: "gate", id: "g1", tick: 25 },
      ],
    },
  ];

  return { chapters, levels };
});
