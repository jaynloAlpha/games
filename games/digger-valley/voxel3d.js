(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./vendor/three-0.149.0.min.js"));
  } else {
    root.BananzaVoxel3D = factory(root.THREE);
  }
})(typeof self !== "undefined" ? self : this, function (THREE) {
  "use strict";

  // High-detail 3D Volumetric Grid: 52 x 20 x 40 voxels (4 x 2 x 4 = 32 fast chunks)
  var NX = 52;
  var NY = 20;
  var NZ = 40;
  var CX = 13;
  var CY = 10;
  var CZ = 10;
  var CHUNKS_X = NX / CX;
  var CHUNKS_Y = NY / CY;
  var CHUNKS_Z = NZ / CZ;
  var VOXEL = 0.52;
  var ORIGIN_X = -NX * VOXEL * 0.5;
  var ORIGIN_Y = -1.6;
  var ORIGIN_Z = -NZ * VOXEL * 0.5;

  // Material IDs
  var MAT = {
    AIR: 0,
    TURF: 1,       // Pristine sunlit golden-marigold meadow topsoil + scalloped coastal rock rim
    SAND: 2,       // Warm sunlit cream-gold cove sand
    SANDSTONE: 3,  // Tough layered brick-terracotta rock (scratches on normal dig, shatters on Smash!)
    GOLD: 4,       // Luminous amber-gold crystal vein (rapidly charges Smash gauge!)
    BEDROCK: 5,    // Unbreakable deep slate-viridian sea-stone bedrock
    BUILT: 6,      // Player-sculpted compacted warm pebble-cobble causeway & earthen ramp
    SUBROCK: 7,    // Freshly chiseled honey-sandstone & ochre interior rock core (never grows grass in craters!)
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function srgbChannelToLinear(c) {
    var v = clamp(c, 0, 1);
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function idx(x, y, z) {
    return x + (NX + 1) * (z + (NZ + 1) * y);
  }

  function worldToGridX(wx) { return (wx - ORIGIN_X) / VOXEL; }
  function worldToGridY(wy) { return (wy - ORIGIN_Y) / VOXEL; }
  function worldToGridZ(wz) { return (wz - ORIGIN_Z) / VOXEL; }
  function gridToWorldX(gx) { return ORIGIN_X + gx * VOXEL; }
  function gridToWorldY(gy) { return ORIGIN_Y + gy * VOXEL; }
  function gridToWorldZ(gz) { return ORIGIN_Z + gz * VOXEL; }

  // ==================== 8 STORYBOOK PREHISTORIC FOSSILS & GEOLOGICAL RELICS ====================
  var FOSSIL_CATALOG = [
    {
      id: "ammonite",
      islandId: 1,
      name: "黄金菊石化石",
      icon: "🐚",
      era: "侏罗纪 · 2亿年前",
      stratum: "海岸砂岩层",
      color: 0xe6a84c,
      accent: 0xfff0c2,
      x: -3.5, y: 2.55, z: 1.05,
      fact: "两亿年前游弋在远古海洋里的螺旋贝壳小伙伴，它的硬壳就像大自然画出的完美数学螺线！",
      hint: "藏在 第1岛 · 穿山通车峡谷 左侧金脉山崖的向阳岩层里",
    },
    {
      id: "trex_tooth",
      islandId: 2,
      name: "霸王龙锯齿牙",
      icon: "🦖",
      era: "白垩纪 · 6800万年前",
      stratum: "高山金矿层",
      color: 0xf4ecd8,
      accent: 0xc27a38,
      x: -2.6, y: 3.35, z: -3.15,
      fact: "霸王龙的牙齿像弯弯的大香蕉，边缘长着锋利锯齿，而且断掉以后还能不断长出新牙！",
      hint: "藏在 第2岛 · 黄金晶石秘窟 北侧最高山峰的深处",
    },
    {
      id: "trilobite",
      islandId: 2,
      name: "三叶虫铠甲石",
      icon: "🪲",
      era: "寒武纪 · 5亿年前",
      stratum: "远古海沙层",
      color: 0x7e8a7d,
      accent: 0xd9c28c,
      x: 5.9, y: 2.45, z: 1.95,
      fact: "比恐龙还要古老得多的远古海底铠甲虫，身体清晰分成左中右三叶，遇险还会卷成小圆球！",
      hint: "藏在 第2岛 · 黄金晶石秘窟 东南侧暖黄沙丘之下",
    },
    {
      id: "fern_fossil",
      islandId: 3,
      name: "远古蕨叶印痕",
      icon: "🌿",
      era: "石炭纪 · 3亿年前",
      stratum: "盘山沉积层",
      color: 0x5b8e3e,
      accent: 0xcfe294,
      x: 1.2, y: 2.45, z: 4.85,
      fact: "三亿年前温暖森林里的巨型蕨类叶片被泥沙覆盖压成岩石，就像给远古森林拍了一张照片！",
      hint: "藏在 第3岛 · 青岩高台盘山路 南侧沙丘里（推平造坡时顺手就能挖到）",
    },
    {
      id: "amethyst_geode",
      islandId: 3,
      name: "火山紫晶晶洞",
      icon: "🔮",
      era: "地质矿物 · 千万年结晶",
      stratum: "玄武晶洞层",
      color: 0x8e52d8,
      accent: 0xe7c6ff,
      x: -0.6, y: 3.15, z: -4.35,
      fact: "火山岩石气泡里渗入富含矿物质的地下水，历经上万年悄悄长出了闪闪发光的六棱紫水晶！",
      hint: "藏在 第3岛 · 青岩高台盘山路 北侧高崖的岩石深处",
    },
    {
      id: "ancient_turtle",
      islandId: 4,
      name: "远古海龟背甲",
      icon: "🐢",
      era: "白垩纪 · 1亿年前",
      stratum: "河谷冲积层",
      color: 0x4f947c,
      accent: 0xead49c,
      x: -4.45, y: 2.75, z: -4.95,
      fact: "远古江河与浅海里的海龟已经拥有拼图般的六边形硬背甲，是最结实的随身小房子！",
      hint: "藏在 第4岛 · 飞瀑绿洲蓄水坝 西北瀑布上方的河谷岩崖中",
    },
    {
      id: "amber_gem",
      islandId: 5,
      name: "熔岩琥珀飞虫",
      icon: "🍯",
      era: "始新世 · 4500万年前",
      stratum: "陶红硬砂岩层",
      color: 0xf28b1d,
      accent: 0xffe484,
      x: 0.0, y: 2.65, z: -1.65,
      fact: "松树滴落的粘稠树脂把远古小飞虫完整封存，埋在地下千万年后化作金灿灿的透明琥珀！",
      hint: "封存在 第5岛 · 红岩崩裂大营救 的陶红硬岩山腹内，用黄金钻头冲刺轰穿它！",
    },
    {
      id: "mammoth_tusk",
      islandId: 6,
      name: "猛犸象弯曲长牙",
      icon: "🦣",
      era: "更新世 · 2万年前",
      stratum: "冻土冰碛层",
      color: 0xf4ecd9,
      accent: 0x9cd8e8,
      x: -4.2, y: 2.95, z: -2.4,
      fact: "冰河时代毛茸茸的猛犸象长着弯曲的巨型长牙，冬天能帮它们拨开厚厚积雪寻找食物！",
      hint: "藏在 第6岛 · 极光雪峰冰桥峡 西北雪峰的冰碛岩层深处",
    },
    {
      id: "archaeopteryx",
      islandId: 7,
      name: "始祖鸟羽翼石",
      icon: "🪶",
      era: "侏罗纪 · 1.5亿年前",
      stratum: "火山灰页岩层",
      color: 0xd9c298,
      accent: 0xeb8c3b,
      x: -0.2, y: 2.85, z: -2.2,
      fact: "既有恐龙的小利爪和牙齿、又披着羽毛能够滑翔的远古小伙伴，揭开了鸟类起源的秘密！",
      hint: "封存在 第7岛 · 琥珀火山熔岩峡 中央火山岩脊的红岩深处",
    },
    {
      id: "dino_egg",
      islandId: 8,
      name: "腕龙恐龙蛋窝",
      icon: "🥚",
      era: "侏罗纪 · 1.5亿年前",
      stratum: "石拱火山岩层",
      color: 0xe9dbc0,
      accent: 0xb97a52,
      x: 0.0, y: 4.15, z: -3.2,
      fact: "成窝保存下来的椭圆恐龙蛋化石，让科学家知道了恐龙妈妈也会细心挑选温暖沙坡筑巢！",
      hint: "藏在 第8岛 · 远征自由沙盘 壮观天然红岩拱桥的桥顶正中",
    },
    {
      id: "stegosaurus_plate",
      islandId: 9,
      name: "剑龙菱形骨板",
      icon: "🦕",
      era: "侏罗纪 · 1.5亿年前",
      stratum: "双峡砂砾层",
      color: 0xc2d67c,
      accent: 0x6f8c38,
      x: -7.6, y: 2.95, z: -2.4,
      fact: "剑龙背上立着两排高大的菱形骨板，既像太阳能散热板，也能在遇到大恐龙时变身威风铠甲！",
      hint: "藏在 第9岛 · 双峡回廊大桥 (2×) 西侧主山脉的北坡岩腹内",
    },
    {
      id: "triceratops_horn",
      islandId: 10,
      name: "三角龙三叉巨角",
      icon: "🦏",
      era: "白垩纪 · 6600万年前",
      stratum: "冰原冻岩层",
      color: 0xf4eee0,
      accent: 0x7cb9cc,
      x: 1.0, y: 3.35, z: -6.2,
      fact: "三角龙额头上长着两根超长弯角和厚实头盾，是白垩纪草原上最勇敢的植食守护勇士！",
      hint: "深埋在 第10岛 · 冰原巨象寻宝谷 (2.5×) 北方最高雪峰的冰岩中央",
    },
    {
      id: "pterosaur_wing",
      islandId: 12,
      name: "翼龙展翼化石",
      icon: "🦅",
      era: "白垩纪 · 1亿年前",
      stratum: "赤壁熔岩层",
      color: 0xe6be8a,
      accent: 0xc45a28,
      x: -8.5, y: 2.95, z: -3.2,
      fact: "远古天空霸主翼龙的骨头是空心的，超轻却结实，展开双翼能乘着火山海风滑翔数十公里！",
      hint: "封存在 第12岛 · 赤壁双关钻头道 (3.5×) 西侧第一道陶红硬岩墙里",
    },
    {
      id: "meteorite_core",
      islandId: 14,
      name: "星陨铁镍天石",
      icon: "☄️",
      era: "太古宙 · 45亿年前",
      stratum: "深空星陨层",
      color: 0x7a96cc,
      accent: 0xffe478,
      x: 0.0, y: 3.35, z: -2.0,
      fact: "从遥远星空落到海岛上的铁镍陨石，比地球上最老的石头还古老，在夜空下闪着神秘蓝金光泽！",
      hint: "沉睡在 第14岛 · 萤火星空古矿脉 (4.5×) 岛屿最中央的星陨红岩堡垒内",
    },
    {
      id: "giant_clam",
      islandId: 16,
      name: "远古巨砗磲贝",
      icon: "🦪",
      era: "中新世 · 2000万年前",
      stratum: "河口贝壳层",
      color: 0xf7f1e6,
      accent: 0x5cc9b2,
      x: -10.5, y: 2.85, z: -9.0,
      fact: "古代温暖浅海里长着比小汽车轮子还大的巨型波浪贝壳，沧海桑田后被抬升成了河谷山崖！",
      hint: "埋在 第16岛 · 大河三角洲水车港 (6×) 西北河谷山丘的沙岩中",
    },
    {
      id: "coral_crown",
      islandId: 18,
      name: "远古海底珊瑚冠",
      icon: "🪸",
      era: "泥盆纪 · 3.8亿年前",
      stratum: "巨陆礁岩层",
      color: 0xf28b78,
      accent: 0xffe296,
      x: 5.5, y: 3.25, z: -5.5,
      fact: "三亿多年前无数小珊瑚虫筑起绚丽海底花园，历经地质变迁化作 8 倍巨陆最珍贵的自然皇冠！",
      hint: "深藏在 第18岛 · 蕉力巨陆终极大远征 (8×) 中央赤龙硬岩山脊的秘室里",
    },
  ];

  // ==================== 18 STORYBOOK ARCHIPELAGO & MEGA-CONTINENT ISLANDS (1x TO 8x SCALE!) ====================
  var ISLANDS = [
    {
      id: 1,
      chapter: 1,
      title: "穿山通车峡谷",
      concept: "穿山隧道 · 移土搭桥",
      hint: "点击或拖过左侧山崖挖穿 3D 隧道，再用「🚜 推平」或「🧱 堆筑」跨海搭桥通车！",
      discovery: "既可以挖穿山洞，也可以绕道开山——挖下的每一铲岩土都能推平变成跨海陆桥！",
      mode: "cart",
      startPos: { x: -6.5, z: 4.4 },
      cart: { startX: -10.6, endX: 10.4, z: 0.0, startY: 1.52, endY: 1.52 },
      crystals: [
        { id: "c1", x: -3.2, y: 2.8, z: -0.4 },
        { id: "c2", x: -2.0, y: 2.4, z: -3.2 },
        { id: "c3", x: -4.6, y: 2.3, z: -2.8 },
      ],
      build: function (v) {
        // Base sunlit meadow island plateau (y = 1.52 -> gy = 6)
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.6, 9.0, 1.1);
        // Sculpted flat-topped chiseled rock ridge blocking the mine-cart on left-center
        v.addEllipsoid(-3.2, 3.25, -0.4, 3.05, 3.15, 3.55, MAT.TURF);
        v.addEllipsoid(-1.9, 2.55, -3.3, 2.75, 2.45, 2.65, MAT.TURF);
        v.addEllipsoid(-4.8, 2.35, -2.9, 2.25, 2.15, 2.35, MAT.TURF);
        // Gleaming amber-gold veins peeking from the chiseled cliff face
        v.paintMaterialSphere(-3.0, 2.45, 1.85, 1.4, MAT.GOLD);
        v.paintMaterialSphere(-2.6, 2.8, -0.4, 1.55, MAT.GOLD);
        // Emerald-jade sea inlet chasm cutting across the right route (x = 3.4..6.3)
        v.carveBox(3.4, -0.6, -4.2, 6.3, 4.5, 5.1);
        // Natural coastal bluffs framing north & south lagoon necks (can be bridged across OR carved through!)
        v.addEllipsoid(4.85, 2.55, -6.05, 1.95, 2.15, 2.15, MAT.TURF);
        v.addEllipsoid(4.85, 2.35, 5.85, 1.75, 1.95, 1.65, MAT.TURF);
        // Compact stepped coastal rock outcrop in back-right
        v.addEllipsoid(8.5, 2.55, -5.6, 2.35, 2.35, 2.05, MAT.TURF);
        v.flattenPad(-10.6, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(10.4, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(-6.5, 4.4, 2.1, 1.52, MAT.TURF);
      },
    },
    {
      id: 2,
      chapter: 1,
      title: "黄金晶石秘窟",
      concept: "地质矿脉 · 声呐寻宝",
      hint: "5 颗黄金晶石深藏在岛上岩层中！顺着崖壁露出的金色矿脉与声呐波纹挖洞寻宝吧！",
      discovery: "观察岩层表面露出的矿脉走向并结合声呐线索推理方位，就像真正的地质学家！",
      mode: "crystals",
      startPos: { x: 0.0, z: 5.2 },
      cart: null,
      boulders: [
        { id: "b2_1", x: -4.4, z: 2.0, radius: 0.68 },
      ],
      pressureSwitch: { x: -2.3, z: 3.7, radius: 1.18, rewardLabel: "滚石机关触发！黄金能量瞬间充满！" },
      crystals: [
        { id: "c1", x: -6.0, y: 2.6, z: 0.2 },
        { id: "c2", x: -3.0, y: 3.7, z: -3.4 },
        { id: "c3", x: 0.5, y: 2.2, z: -1.4 },
        { id: "c4", x: 5.3, y: 3.1, z: -2.0 },
        { id: "c5", x: 6.2, y: 2.3, z: 2.1 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.9, 9.3, 2.3);
        v.addEllipsoid(-5.8, 3.2, -0.2, 3.6, 3.2, 3.8, MAT.TURF);
        v.addEllipsoid(-2.6, 4.1, -3.5, 3.4, 3.8, 3.3, MAT.TURF);
        v.addEllipsoid(0.6, 2.8, -1.6, 3.0, 2.6, 3.2, MAT.TURF);
        v.addEllipsoid(5.5, 3.6, -1.8, 3.7, 3.4, 3.6, MAT.TURF);
        v.addEllipsoid(6.1, 2.7, 2.0, 2.7, 2.3, 2.7, MAT.SAND);
        v.paintMaterialSphere(-5.1, 2.8, 2.5, 1.45, MAT.GOLD);
        v.paintMaterialSphere(-2.6, 3.9, -0.7, 1.6, MAT.GOLD);
        v.paintMaterialSphere(0.5, 2.3, 0.9, 1.4, MAT.GOLD);
        v.paintMaterialSphere(4.6, 3.2, 1.1, 1.5, MAT.GOLD);
        v.paintMaterialSphere(5.9, 2.4, 4.0, 1.35, MAT.GOLD);
        v.flattenPad(0.0, 5.2, 2.5, 1.52, MAT.TURF);
        v.flattenPad(-2.3, 3.7, 1.6, 1.52, MAT.TURF);
      },
    },
    {
      id: 3,
      chapter: 2,
      title: "青岩高台盘山路",
      concept: "坡度工程 · 立体造坡",
      hint: "终点站在青石高台顶上！切「🚜 推平」从草地按住拖向高台边缘，一键推平出盘山斜坡！",
      discovery: "垂直悬崖爬不上去，把土由低到高推成平缓长斜坡——不管直坡还是盘山弯道都能轻松登顶！",
      mode: "cart",
      startPos: { x: -4.2, z: 4.8 },
      cart: { startX: -10.2, endX: 9.0, z: 0.0, startY: 1.52, endY: 4.12 },
      boulders: [
        { id: "b3_1", x: -5.6, z: -2.0, radius: 0.66 },
      ],
      crystals: [
        { id: "c1", x: -6.6, y: 2.7, z: -4.0 },
        { id: "c2", x: -0.5, y: 2.9, z: -4.4 },
        { id: "c3", x: 1.2, y: 2.5, z: 4.8 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.8, 9.2, 3.7);
        // Unbreakable slate-jade mesa on the right (x = 5.4..12.0, top y = 4.12 -> gy = 11)
        v.fillBox(Math.round(worldToGridX(5.4)), 2, Math.round(worldToGridZ(-4.4)), NX - 3, 11, Math.round(worldToGridZ(4.4)), MAT.BEDROCK);
        v.fillBox(Math.round(worldToGridX(5.6)), 10, Math.round(worldToGridZ(-4.1)), NX - 4, 11, Math.round(worldToGridZ(4.1)), MAT.TURF);
        v.addEllipsoid(-6.5, 3.2, -3.9, 3.2, 3.0, 3.0, MAT.TURF);
        v.addEllipsoid(-0.6, 3.4, -4.5, 3.4, 3.2, 3.0, MAT.TURF);
        v.addEllipsoid(1.2, 2.9, 4.9, 3.2, 2.6, 2.7, MAT.SAND);
        v.paintMaterialSphere(-6.3, 2.8, -2.0, 1.5, MAT.GOLD);
        v.paintMaterialSphere(-0.4, 3.0, -2.5, 1.5, MAT.GOLD);
        v.flattenPad(-10.2, 0.0, 2.1, 1.52, MAT.TURF);
        v.flattenPad(9.0, 0.0, 2.3, 4.12, MAT.TURF);
        v.flattenPad(-4.2, 4.8, 2.1, 1.52, MAT.TURF);
      },
    },
    {
      id: 4,
      chapter: 2,
      title: "飞瀑绿洲蓄水坝",
      concept: "凿渠引水 · 筑坝水车",
      hint: "凿开左侧山脊引入清泉驱动木水车，再切「🧱 堆筑」或「🚜 推平」筑坝堵住右侧缺口蓄满绿洲！",
      discovery: "水往低处流，挖通引水渠能推动木水车旋转，再筑起拦水坝截流，就能蓄出清澈的绿洲池塘！",
      mode: "water",
      startPos: { x: 0.0, z: 5.5 },
      cart: null,
      waterGoal: {
        waterY: 1.15,
        spring: { x: -8.6, z: 0.0 },
        basin: { x: 0.0, z: 0.0 },
        drain: { x: 9.2, z: 0.0 },
        wheel: { x: 2.85, y: 1.05, z: -2.05 },
        gateRegion: { x0: -6.2, x1: -3.2, z0: -2.2, z1: 2.2 },
        damRegion: { x0: 4.0, x1: 7.2, z0: -2.4, z1: 2.4 },
      },
      crystals: [
        { id: "c1", x: -4.8, y: 2.5, z: 0.0 },
        { id: "c2", x: -4.4, y: 2.6, z: -4.8 },
        { id: "c3", x: 5.4, y: 2.7, z: -4.8 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.8, 9.2, 4.9);
        v.carveBox(-11.0, -0.2, -3.3, -6.2, 4.0, 3.3);
        v.addEllipsoid(-4.8, 2.6, 0.0, 1.9, 2.6, 3.6, MAT.TURF);
        v.paintMaterialSphere(-4.8, 2.4, 0.0, 1.4, MAT.GOLD);
        v.carveBox(-3.2, -0.2, -3.3, 4.0, 4.0, 3.3);
        v.carveBox(4.0, -0.2, -1.6, 12.0, 4.0, 1.6);
        v.addEllipsoid(-4.4, 3.0, -5.0, 3.0, 2.7, 2.3, MAT.TURF);
        v.addEllipsoid(5.4, 3.1, -4.9, 3.0, 2.8, 2.5, MAT.TURF);
        v.flattenPad(0.0, 5.5, 2.4, 1.52, MAT.TURF);
      },
    },
    {
      id: 5,
      chapter: 3,
      title: "红岩崩裂大营救",
      concept: "黄金充能 · 钻头破岩",
      hint: "陶红硬岩封住了全岛！先挖西侧金矿充满「💥蕉力大砸」，发动黄金钻头冲刺轰穿红岩并铺桥！",
      discovery: "普通铲斗挖不动坚硬红岩时，先收集黄金矿脉积蓄能量，化身黄金钻头车就能一举轰穿山腹！",
      mode: "cart",
      startPos: { x: -6.8, z: 4.8 },
      cart: { startX: -10.6, endX: 10.4, z: 0.0, startY: 1.52, endY: 1.52 },
      crystals: [
        { id: "c1", x: -4.3, y: 2.6, z: -4.0 },
        { id: "c2", x: 0.0, y: 2.8, z: 0.0 },
        { id: "c3", x: 5.5, y: 2.9, z: -4.0 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.8, 9.2, 5.5);
        // Full-span sea-to-sea twin-stepped crimson hard sandstone ridge (breachable anywhere with Golden Drill-Dash!)
        v.addEllipsoid(0.0, 3.05, -3.35, 2.45, 3.15, 5.45, MAT.SANDSTONE);
        v.addEllipsoid(0.15, 2.95, 3.65, 2.35, 2.95, 4.95, MAT.SANDSTONE);
        v.addEllipsoid(-4.3, 2.8, -3.9, 2.7, 2.5, 2.7, MAT.GOLD);
        v.addEllipsoid(-3.6, 2.4, 4.4, 2.3, 2.0, 2.3, MAT.GOLD);
        v.addEllipsoid(5.5, 3.2, -4.1, 2.9, 2.9, 2.7, MAT.TURF);
        v.paintMaterialSphere(5.3, 2.8, -2.5, 1.4, MAT.GOLD);
        v.carveBox(4.2, -0.4, -3.2, 6.9, 4.0, 4.2);
        v.addEllipsoid(5.55, 2.4, 5.75, 1.75, 1.9, 1.7, MAT.TURF);
        v.flattenPad(-10.6, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(10.4, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(-6.8, 4.8, 2.1, 1.52, MAT.TURF);
      },
    },
    {
      id: 6,
      chapter: 3,
      title: "极光雪峰冰桥峡",
      concept: "冰峡搭桥 · 滚石机关",
      hint: "挖松西峰底部的冰岩让雪岭滚石压下机关，再用「🚜 推平」跨过蔚蓝冰峡修出极光陆桥！",
      discovery: "冰川峡湾像天然鸿沟，利用滚石机关补足土方，再拖出平直坚固的跨海石桥就能飞跃冰峡！",
      theme: "snow",
      mode: "cart",
      startPos: { x: -6.4, z: 4.5 },
      cart: { startX: -10.5, endX: 10.2, z: 0.0, startY: 1.52, endY: 1.52 },
      boulders: [
        { id: "b6s_1", x: -3.2, z: 0.5, radius: 0.70 },
      ],
      pressureSwitch: { x: -1.4, z: 3.4, radius: 1.18, rewardLabel: "冰川机关触发！土方补给 + 黄金能量爆满！" },
      crystals: [
        { id: "c1", x: -4.2, y: 3.0, z: -2.4 },
        { id: "c2", x: -5.4, y: 2.5, z: -4.0 },
        { id: "c3", x: 7.5, y: 2.7, z: -4.2 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.8, 9.2, 6.8);
        // Sculpted twin snowy mountain bluffs on the west
        v.addEllipsoid(-4.2, 3.3, -2.5, 3.1, 3.2, 3.2, MAT.TURF);
        v.addEllipsoid(-3.4, 2.7, 0.3, 2.2, 2.3, 2.1, MAT.TURF);
        v.paintMaterialSphere(-3.6, 2.6, 0.4, 1.45, MAT.GOLD);
        v.paintMaterialSphere(-4.8, 2.8, -1.6, 1.4, MAT.GOLD);
        // Deep glacial fjord splitting west & east snow headlands (x = 1.6..5.0)
        v.carveBox(1.6, -0.6, -5.0, 5.0, 4.4, 5.1);
        v.addEllipsoid(3.3, 2.65, -6.35, 2.05, 2.25, 2.15, MAT.TURF);
        v.addEllipsoid(3.3, 2.45, 6.25, 1.95, 2.05, 1.90, MAT.TURF);
        // Scenic snowy cliff peak on the east headland
        v.addEllipsoid(7.5, 3.0, -4.3, 2.8, 2.8, 2.5, MAT.TURF);
        v.flattenPad(-10.5, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(10.2, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(-6.4, 4.5, 2.1, 1.52, MAT.TURF);
        v.flattenPad(-1.4, 3.4, 1.6, 1.52, MAT.TURF);
      },
    },
    {
      id: 7,
      chapter: 3,
      title: "琥珀火山熔岩峡",
      concept: "钻头破岩 · 登顶火山台",
      hint: "终极远征！先挖金矿充满「💥 蕉力钻头」轰穿红岩火山墙，再用「🚜 推平」修出登顶玄武高台的盘山斜坡！",
      discovery: "把挖矿充能、钻头穿山与推土造坡融会贯通，再险峻的火山峡谷也难不倒小小总工程师！",
      theme: "sunset",
      mode: "cart",
      startPos: { x: -6.8, z: 4.7 },
      cart: { startX: -10.5, endX: 9.2, z: 0.0, startY: 1.52, endY: 3.34 },
      crystals: [
        { id: "c1", x: -5.3, y: 2.7, z: -3.3 },
        { id: "c2", x: -0.2, y: 2.8, z: 0.2 },
        { id: "c3", x: 3.4, y: 2.5, z: -4.4 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(12.8, 9.2, 7.9);
        // West amber-gold ore outcrops to charge Golden Drill-Dash
        v.addEllipsoid(-5.4, 2.8, -3.4, 2.7, 2.6, 2.7, MAT.GOLD);
        v.addEllipsoid(-4.6, 2.35, 3.9, 2.2, 2.0, 2.2, MAT.GOLD);
        // Full-span crimson volcanic caldera ridge (breachable with Golden Drill-Dash!)
        v.addEllipsoid(-0.2, 3.15, -3.35, 2.35, 3.25, 5.45, MAT.SANDSTONE);
        v.addEllipsoid(-0.1, 2.95, 3.60, 2.25, 2.95, 5.0, MAT.SANDSTONE);
        // Sandy hill on east slope providing extra earth for mesa grading
        v.addEllipsoid(3.4, 2.75, -4.4, 2.4, 2.3, 2.3, MAT.SAND);
        // Elevated volcanic basalt caldera mesa on the east (x = 6.0..12.0, top y = 3.34 -> gy = 9)
        v.fillBox(Math.round(worldToGridX(6.0)), 2, Math.round(worldToGridZ(-4.4)), NX - 3, 9, Math.round(worldToGridZ(4.4)), MAT.BEDROCK);
        v.fillBox(Math.round(worldToGridX(6.2)), 8, Math.round(worldToGridZ(-4.1)), NX - 4, 9, Math.round(worldToGridZ(4.1)), MAT.TURF);
        v.flattenPad(-10.5, 0.0, 2.2, 1.52, MAT.TURF);
        v.flattenPad(9.2, 0.0, 2.3, 3.34, MAT.TURF);
        v.flattenPad(-6.8, 4.7, 2.1, 1.52, MAT.TURF);
      },
    },
    {
      id: 8,
      chapter: 4,
      title: "远征自由沙盘",
      concept: "无限破坏 · 蓝图存档",
      hint: "整座绘本海岛任你自由掏洞、推滚石、切天气、随机造岛，还能随时保存和读取你的 3D 海岛蓝图！",
      discovery: "你就是这片微缩远征群岛的总建筑师！",
      theme: "meadow",
      mode: "sandbox",
      isSandbox: true,
      startPos: { x: 0.0, z: 5.0 },
      cart: { startX: -10.6, endX: 10.4, z: 0.0, startY: 1.52, endY: 1.52 },
      boulders: [
        { id: "b8_1", x: -5.2, z: -0.2, radius: 0.72 },
        { id: "b8_2", x: 5.4, z: -0.1, radius: 0.72 },
      ],
      crystals: [
        { id: "c1", x: -5.3, y: 3.5, z: -2.4 },
        { id: "c2", x: 0.0, y: 4.2, z: -3.2 },
        { id: "c3", x: 5.6, y: 3.4, z: -2.2 },
        { id: "c4", x: -4.2, y: 2.2, z: 3.3 },
        { id: "c5", x: 4.7, y: 2.3, z: 3.5 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
        v.fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
        v.carveIslandRim(13.0, 9.3, 6.2);
        // Dramatic natural 3D stone arch & twin stepped peaks
        v.addEllipsoid(-5.3, 3.7, -2.4, 3.4, 3.7, 3.5, MAT.TURF);
        v.addEllipsoid(5.6, 3.6, -2.2, 3.4, 3.6, 3.5, MAT.TURF);
        v.addEllipsoid(0.0, 4.4, -3.2, 4.2, 2.3, 2.6, MAT.SANDSTONE);
        v.carveSphere(0.0, 2.1, -3.2, 2.45, 3);
        v.addEllipsoid(-4.2, 2.4, 3.3, 2.5, 2.1, 2.4, MAT.SAND);
        v.addEllipsoid(4.7, 2.5, 3.5, 2.6, 2.2, 2.4, MAT.TURF);
        v.paintMaterialSphere(-5.1, 3.3, 0.3, 1.65, MAT.GOLD);
        v.paintMaterialSphere(0.0, 4.1, -1.3, 1.65, MAT.GOLD);
        v.paintMaterialSphere(5.4, 3.2, 0.3, 1.65, MAT.GOLD);
        v.carveBox(1.9, -0.4, -1.8, 4.2, 3.0, 1.8);
        v.flattenPad(-10.6, 0.0, 2.1, 1.52, MAT.TURF);
        v.flattenPad(10.4, 0.0, 2.1, 1.52, MAT.TURF);
        v.flattenPad(0.0, 5.0, 2.1, 1.52, MAT.TURF);
      },
    },
    // ==================== CHAPTER 5–7: 10 GIANT EXPEDITION CONTINENTS (2× TO 8× AREA!) ====================
    {
      id: 9,
      chapter: 5,
      scaleLabel: "2×",
      areaScale: 2.25,
      grid: { nx: 78, ny: 20, nz: 60, voxel: 0.52 },
      title: "双峡回廊大桥",
      concept: "2× 巨岛 · 双山穿隧 + 跨海桥",
      hint: "2 倍巨岛登场！先挖穿西山或推滚石压机关，再用「🚜 推平」修跨海大桥、穿东山直通终点（右上「🔭」可切全景）！",
      discovery: "把穿山隧道、滚石机关与跨海石桥首尾相连，就能在双倍大岛上建出气势恢宏的穿山铁路！",
      theme: "meadow",
      mode: "cart",
      startPos: { x: -12.6, z: 6.4 },
      cart: { startX: -16.2, endX: 16.0, z: 0.0, startY: 1.52, endY: 1.52 },
      boulders: [
        { id: "b9_1", x: -0.6, z: -2.4, radius: 0.72 },
      ],
      pressureSwitch: { x: -0.6, z: 4.4, radius: 1.22, rewardLabel: "双峡机关启动！获得大量土方补给与黄金能量！" },
      crystals: [
        { id: "c1", x: -7.6, y: 2.8, z: 1.5 },
        { id: "c2", x: -0.6, y: 2.7, z: -4.8 },
        { id: "c3", x: 11.4, y: 2.8, z: -2.4 },
        { id: "c4", x: 11.4, y: 2.6, z: 3.4 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(18.8, 13.8, 9.1);
        // West soft mountain range spanning full valley
        v.addEllipsoid(-7.6, 3.25, -8.6, 2.9, 3.3, 6.2, MAT.TURF);
        v.addEllipsoid(-7.6, 3.20, 0.4, 2.8, 3.1, 5.8, MAT.TURF);
        v.addEllipsoid(-7.6, 2.95, 9.2, 2.6, 2.7, 5.8, MAT.TURF);
        v.paintMaterialSphere(-7.4, 2.8, 1.4, 1.9, MAT.GOLD);
        // Central peninsula bluff holding rolling boulder
        v.addEllipsoid(-0.6, 3.0, -3.5, 3.0, 2.8, 3.2, MAT.TURF);
        v.paintMaterialSphere(-0.6, 2.8, -1.6, 1.4, MAT.GOLD);
        // Wide emerald sea strait splitting west & east islands cleanly from coast to coast (x = 2.6 .. 7.4)
        v.carveBox(2.6, -0.6, -15.5, 7.4, 4.6, 15.5);
        // East mountain ridge before destination depot
        v.addEllipsoid(11.4, 3.1, -3.6, 2.6, 3.0, 4.8, MAT.TURF);
        v.addEllipsoid(11.4, 2.9, 3.8, 2.5, 2.7, 4.8, MAT.SAND);
        v.paintMaterialSphere(11.2, 2.8, -1.0, 1.6, MAT.GOLD);
        v.flattenPad(-16.2, 0.0, 2.3, 1.52, MAT.TURF);
        v.flattenPad(16.0, 0.0, 2.3, 1.52, MAT.TURF);
        v.flattenPad(-12.6, 6.4, 2.2, 1.52, MAT.TURF);
        v.flattenPad(-0.6, 4.4, 1.9, 1.52, MAT.TURF);
      },
    },
    {
      id: 10,
      chapter: 5,
      scaleLabel: "2.5×",
      areaScale: 2.61,
      grid: { nx: 78, ny: 20, nz: 60, voxel: 0.56 },
      title: "冰原巨象寻宝谷",
      concept: "2.5× 雪原 · 6 晶石大寻宝",
      hint: "辽阔的极地冰原藏着 6 颗黄金晶石与三角龙巨角！点左上「💎」可发射全岛声呐，用滚石机关补满能量吧！",
      discovery: "在广袤的 3D 雪峰与冰拱间规划探险路线，按需使用声呐扫描，就能高效找齐每一处宝藏！",
      theme: "snow",
      mode: "crystals",
      startPos: { x: -11.5, z: 8.5 },
      cart: null,
      boulders: [
        { id: "b10_1", x: -8.6, z: 1.6, radius: 0.72 },
        { id: "b10_2", x: 9.0, z: 1.4, radius: 0.72 },
      ],
      pressureSwitch: { x: 0.0, z: 2.0, radius: 1.30, rewardLabel: "冰原共振机关触发！钻头能量爆满！" },
      crystals: [
        { id: "c1", x: -10.5, y: 3.1, z: -5.4 },
        { id: "c2", x: 1.0, y: 3.4, z: -7.0 },
        { id: "c3", x: 11.4, y: 3.1, z: -4.8 },
        { id: "c4", x: -11.2, y: 2.5, z: 4.4 },
        { id: "c5", x: 0.5, y: 4.2, z: 6.4 },
        { id: "c6", x: 11.8, y: 2.7, z: 5.2 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(20.2, 14.8, 10.4);
        // Three grand northern snow peaks
        v.addEllipsoid(-10.5, 3.5, -5.4, 4.2, 3.8, 4.2, MAT.TURF);
        v.addEllipsoid(1.0, 3.9, -6.6, 4.8, 4.2, 4.5, MAT.TURF);
        v.addEllipsoid(11.4, 3.5, -4.8, 4.1, 3.7, 4.1, MAT.TURF);
        // Twin flanking boulder bluffs
        v.addEllipsoid(-8.8, 2.8, 1.4, 2.8, 2.6, 2.8, MAT.TURF);
        v.addEllipsoid(9.2, 2.8, 1.2, 2.8, 2.6, 2.8, MAT.TURF);
        // Southern snow mounds + carved glacial arch
        v.addEllipsoid(-11.2, 2.7, 4.4, 3.1, 2.4, 3.0, MAT.SAND);
        v.addEllipsoid(11.8, 2.9, 5.2, 3.2, 2.6, 3.1, MAT.TURF);
        v.addEllipsoid(0.5, 4.5, 6.4, 4.8, 2.4, 2.9, MAT.SANDSTONE);
        v.carveSphere(0.5, 2.0, 6.4, 2.5, 3);
        // Rich gold veins throughout the peaks
        v.paintMaterialSphere(-10.0, 3.1, -3.5, 1.9, MAT.GOLD);
        v.paintMaterialSphere(1.0, 3.3, -4.2, 2.1, MAT.GOLD);
        v.paintMaterialSphere(11.0, 3.0, -2.8, 1.9, MAT.GOLD);
        v.paintMaterialSphere(0.5, 4.2, 4.8, 1.7, MAT.GOLD);
        v.flattenPad(-11.5, 8.5, 2.5, 1.52, MAT.TURF);
        v.flattenPad(0.0, 2.0, 2.4, 1.52, MAT.TURF);
      },
    },
    {
      id: 11,
      chapter: 5,
      scaleLabel: "3×",
      areaScale: 3.0,
      grid: { nx: 78, ny: 20, nz: 60, voxel: 0.60 },
      title: "千里清泉梯田坝",
      concept: "3× 活水 · 超长引渠 + 双闸蓄水",
      hint: "3 倍大河谷！挖开西侧两道山梁把远方瀑布引入中央巨湖驱动木水车，再筑坝封住东边双泄水口！",
      discovery: "长距离引水渠要顺着低洼地形连续凿通，堵住每一处下游漏口，清泉才能蓄满整片大绿洲！",
      theme: "meadow",
      mode: "water",
      startPos: { x: -4.0, z: 9.8 },
      cart: null,
      waterGoal: {
        waterY: 1.15,
        spring: { x: -15.5, z: 0.0 },
        basin: { x: 2.5, z: 0.0 },
        drain: { x: 16.2, z: -2.2 },
        drains: [
          { x: 16.2, z: -2.2 },
          { x: 16.2, z: 2.9 },
        ],
        wheel: { x: 4.5, y: 1.05, z: -4.6 },
        waterfall: { x: -19.2, yTop: 5.5, yBot: 0.4, z: 0.0, w: 3.2 },
        bounds: { x0: -19.6, x1: 18.2, z0: -11.0, z1: 11.0 },
        basinBox: { x0: -2.8, x1: 8.4, z0: -5.5, z1: 5.5 },
        basinTargetCells: 165,
        springZoneX: -11.0,
        duckStart: { x: 2.4, z: 0.0 },
        lilypads: [
          { x: -0.6, z: -2.4, r: 0.56, phase: 0.4 },
          { x: 5.2, z: 2.2, r: 0.50, phase: 1.9 },
          { x: -0.8, z: 2.6, r: 0.44, phase: 3.5 },
          { x: 3.6, z: -1.8, r: 0.46, phase: 5.0 },
        ],
      },
      crystals: [
        { id: "c1", x: -10.2, y: 2.8, z: -5.2 },
        { id: "c2", x: -4.4, y: 2.6, z: 4.6 },
        { id: "c3", x: 10.6, y: 2.8, z: -7.5 },
        { id: "c4", x: 10.2, y: 2.7, z: 8.0 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(21.6, 15.8, 11.2);
        // Tall waterfall cliff behind west headwater pool
        v.addEllipsoid(-18.8, 4.4, -4.5, 3.6, 3.9, 5.8, MAT.TURF);
        v.addEllipsoid(-18.8, 4.2, 4.5, 3.6, 3.7, 5.8, MAT.TURF);
        // West spring pool
        v.carveBox(-18.8, 0.2, -4.0, -12.4, 3.8, 4.0);
        // Two blocking earth ridges between spring and huge central basin
        v.addEllipsoid(-10.2, 3.0, -4.8, 2.7, 2.9, 4.6, MAT.TURF);
        v.addEllipsoid(-10.2, 2.6, 1.5, 2.2, 2.2, 3.8, MAT.SAND);
        v.addEllipsoid(-4.6, 2.6, -1.0, 2.1, 2.1, 4.4, MAT.TURF);
        v.addEllipsoid(-4.4, 2.9, 4.8, 2.8, 2.7, 3.4, MAT.TURF);
        v.paintMaterialSphere(-10.0, 2.6, 0.5, 1.6, MAT.GOLD);
        v.paintMaterialSphere(-4.6, 2.5, -0.5, 1.5, MAT.GOLD);
        // Giant central oasis basin
        v.carveBox(-2.4, 0.1, -5.0, 8.2, 3.8, 5.0);
        // Twin eastern drainage channels split by a rock island
        v.carveBox(8.2, 0.1, -3.6, 18.2, 3.8, -0.8);
        v.carveBox(8.2, 0.1, 1.6, 18.2, 3.8, 4.2);
        v.addEllipsoid(12.2, 2.5, 0.4, 2.2, 2.0, 1.2, MAT.TURF);
        // Scenic rim peaks north & south
        v.addEllipsoid(10.6, 3.2, -7.8, 3.6, 3.1, 3.4, MAT.TURF);
        v.addEllipsoid(10.2, 3.1, 8.2, 3.5, 2.9, 3.3, MAT.TURF);
        v.flattenPad(-4.0, 9.8, 2.8, 1.52, MAT.TURF);
      },
    },
    {
      id: 12,
      chapter: 5,
      scaleLabel: "3.5×",
      areaScale: 3.56,
      grid: { nx: 91, ny: 20, nz: 70, voxel: 0.56 },
      title: "赤壁双关钻头道",
      concept: "3.5× 火山 · 双重红岩 + 跨湾桥",
      hint: "两座巨型陶红硬岩城墙横亘日落峡谷！先挖西金矿用「💥 黄金钻头」破第一关，再在中谷充能破第二关并搭东海大桥！",
      discovery: "面对连环硬岩关隘，每突破一道防线就顺路采集谷底金矿再充能，就能势如破竹连破双关！",
      theme: "sunset",
      mode: "cart",
      startPos: { x: -16.4, z: 7.4 },
      cart: { startX: -20.4, endX: 20.2, z: 0.0, startY: 1.52, endY: 1.52 },
      crystals: [
        { id: "c1", x: -14.8, y: 2.8, z: -5.2 },
        { id: "c2", x: -8.5, y: 2.9, z: 1.2 },
        { id: "c3", x: -1.8, y: 2.8, z: -4.8 },
        { id: "c4", x: 5.2, y: 2.9, z: 1.0 },
        { id: "c5", x: 16.5, y: 2.9, z: -5.4 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(23.6, 17.4, 12.6);
        // West amber gold outcrops
        v.addEllipsoid(-14.8, 3.0, -5.2, 3.4, 3.0, 3.5, MAT.GOLD);
        v.addEllipsoid(-13.6, 2.5, 5.4, 2.8, 2.3, 2.8, MAT.GOLD);
        // Full-span Hard Sandstone Wall #1 at x = -8.5 (coast-to-coast)
        v.addEllipsoid(-8.5, 3.2, -12.0, 2.5, 3.3, 7.6, MAT.SANDSTONE);
        v.addEllipsoid(-8.5, 3.2, 0.0, 2.5, 3.3, 7.2, MAT.SANDSTONE);
        v.addEllipsoid(-8.5, 3.1, 12.0, 2.5, 3.1, 7.6, MAT.SANDSTONE);
        // Central gold-veined crater valley between Wall #1 & Wall #2
        v.addEllipsoid(-1.8, 3.0, -5.0, 3.2, 2.9, 3.4, MAT.GOLD);
        v.addEllipsoid(-1.6, 2.6, 5.6, 2.9, 2.4, 3.0, MAT.GOLD);
        // Full-span Hard Sandstone Wall #2 at x = +5.2 (coast-to-coast)
        v.addEllipsoid(5.2, 3.2, -12.0, 2.5, 3.3, 7.6, MAT.SANDSTONE);
        v.addEllipsoid(5.2, 3.2, 0.0, 2.5, 3.3, 7.2, MAT.SANDSTONE);
        v.addEllipsoid(5.2, 3.1, 12.0, 2.5, 3.1, 7.6, MAT.SANDSTONE);
        // Eastern deep volcanic sea strait (x = 10.0 .. 14.6, coast-to-coast!)
        v.carveBox(10.0, -0.6, -19.5, 14.6, 4.6, 19.5);
        // East headland peak
        v.addEllipsoid(16.8, 3.2, -5.8, 3.3, 3.1, 3.2, MAT.TURF);
        v.flattenPad(-20.4, 0.0, 2.4, 1.52, MAT.TURF);
        v.flattenPad(20.2, 0.0, 2.4, 1.52, MAT.TURF);
        v.flattenPad(-16.4, 7.4, 2.3, 1.52, MAT.TURF);
      },
    },
    {
      id: 13,
      chapter: 6,
      scaleLabel: "4×",
      areaScale: 4.08,
      grid: { nx: 91, ny: 20, nz: 70, voxel: 0.60 },
      title: "云阶三层盘山岛",
      concept: "4× 梯田 · 三级盘山公路",
      hint: "4 倍超大梯田岛！用「🚜 推平」先从西岸草地修斜坡登上中层青石台，再修第二段盘山坡登顶东侧云巅高台！",
      discovery: "超级高山一步登不上去时，像真实盘山公路那样分级设平台、逐级爬坡，就能平稳送矿车上云端！",
      theme: "meadow",
      mode: "cart",
      startPos: { x: -17.0, z: 8.0 },
      cart: { startX: -21.6, endX: 20.2, z: 0.0, startY: 1.52, endY: 3.60 },
      boulders: [
        { id: "b13_1", x: -11.5, z: -2.4, radius: 0.74 },
      ],
      pressureSwitch: { x: -8.5, z: 5.5, radius: 1.30, rewardLabel: "梯田土方补给站开启！装满筑路岩土！" },
      crystals: [
        { id: "c1", x: -12.5, y: 3.1, z: -6.2 },
        { id: "c2", x: -11.0, y: 2.7, z: 8.6 },
        { id: "c3", x: 3.8, y: 3.6, z: -7.5 },
        { id: "c4", x: 4.2, y: 3.5, z: 7.8 },
        { id: "c5", x: 18.8, y: 4.5, z: -6.4 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(25.4, 18.6, 13.3);
        // West quarry hills providing plenty of earth for giant switchback ramps
        v.addEllipsoid(-12.4, 3.3, -6.2, 4.0, 3.4, 4.0, MAT.TURF);
        v.addEllipsoid(-11.5, 2.8, -1.8, 2.6, 2.5, 2.6, MAT.TURF);
        v.addEllipsoid(-11.0, 2.9, 8.6, 3.6, 2.6, 3.4, MAT.SAND);
        v.paintMaterialSphere(-11.8, 3.0, -4.0, 2.0, MAT.GOLD);
        // Tier 2 Middle Turquoise Bedrock Terrace (x = -1.5 .. 9.6, bedrock to 2.04m + turf cap to 2.56m)
        v.fillWorldBox(-1.5, -0.6, -12.6, 9.6, 2.04, 12.6, MAT.BEDROCK);
        v.fillWorldBox(-1.5, 2.04, -12.6, 9.6, 2.56, 12.6, MAT.TURF);
        v.addEllipsoid(3.8, 3.8, -7.8, 3.4, 2.6, 3.2, MAT.TURF);
        v.addEllipsoid(4.2, 3.7, 8.0, 3.4, 2.5, 3.2, MAT.SAND);
        v.paintMaterialSphere(3.8, 3.6, -5.6, 1.7, MAT.GOLD);
        // Tier 3 East Grand Cloud Citadel Mesa (x = 14.2 .. 25.0, bedrock to 3.08m + turf cap to 3.60m)
        v.fillWorldBox(14.2, -0.6, -9.8, 25.0, 3.08, 9.8, MAT.BEDROCK);
        v.fillWorldBox(14.2, 3.08, -9.8, 25.0, 3.60, 9.8, MAT.TURF);
        v.addEllipsoid(18.8, 4.7, -6.5, 2.8, 2.3, 2.6, MAT.TURF);
        v.flattenPad(-21.6, 0.0, 2.6, 1.52, MAT.TURF);
        v.flattenPad(20.2, 0.0, 2.8, 3.60, MAT.TURF);
        v.flattenPad(-17.0, 8.0, 2.4, 1.52, MAT.TURF);
        v.flattenPad(-8.5, 5.5, 2.0, 1.52, MAT.TURF);
      },
    },
    {
      id: 14,
      chapter: 6,
      scaleLabel: "4.5×",
      areaScale: 4.64,
      grid: { nx: 91, ny: 20, nz: 70, voxel: 0.64 },
      title: "萤火星空古矿脉",
      concept: "4.5× 夜航 · 7 晶石星陨探险",
      hint: "4.5 倍星夜大岛！灯塔光束与萤火虫为你引路，开着大灯寻遍四方峰谷发掘全部 7 颗晶石与神秘星陨天石！",
      discovery: "在夜晚利用车灯、灯塔光束和点击左上「💎」触发的声呐脉冲，再庞大的星空群岛也能精准寻宝！",
      theme: "night",
      mode: "crystals",
      startPos: { x: -14.5, z: 10.5 },
      cart: null,
      boulders: [
        { id: "b14_1", x: -10.5, z: 2.2, radius: 0.76 },
      ],
      pressureSwitch: { x: -6.5, z: 6.5, radius: 1.35, rewardLabel: "星夜矿灯机关亮起！黄金钻头随时待命！" },
      crystals: [
        { id: "c1", x: -15.5, y: 3.1, z: -8.5 },
        { id: "c2", x: 0.0, y: 3.5, z: -10.2 },
        { id: "c3", x: 15.8, y: 3.1, z: -8.2 },
        { id: "c4", x: 0.0, y: 3.4, z: 0.4 },
        { id: "c5", x: -15.2, y: 2.8, z: 7.4 },
        { id: "c6", x: 1.8, y: 2.9, z: 10.4 },
        { id: "c7", x: 16.0, y: 2.9, z: 7.6 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(27.0, 19.8, 14.7);
        // Central Crimson Meteorite Fortress holding meteorite_core & c4
        v.addEllipsoid(0.0, 3.7, -1.2, 4.8, 4.0, 4.6, MAT.SANDSTONE);
        v.paintMaterialSphere(0.0, 3.4, 2.2, 2.4, MAT.GOLD);
        // Four corner mountain massifs + north peak + south canyon hill
        v.addEllipsoid(-15.5, 3.5, -8.5, 4.6, 3.8, 4.4, MAT.TURF);
        v.addEllipsoid(0.0, 3.9, -10.4, 5.2, 4.2, 4.6, MAT.TURF);
        v.addEllipsoid(15.8, 3.5, -8.2, 4.6, 3.8, 4.4, MAT.TURF);
        v.addEllipsoid(-15.2, 3.0, 7.4, 4.2, 2.9, 4.0, MAT.SAND);
        v.addEllipsoid(1.8, 3.2, 10.6, 4.4, 3.1, 3.8, MAT.TURF);
        v.addEllipsoid(16.0, 3.2, 7.6, 4.2, 3.1, 4.0, MAT.TURF);
        // Perched boulder ridge
        v.addEllipsoid(-10.8, 3.0, 1.8, 3.0, 2.7, 3.0, MAT.TURF);
        // Glowing gold veins across all sectors for dramatic night illumination
        v.paintMaterialSphere(-14.2, 3.1, -5.8, 2.3, MAT.GOLD);
        v.paintMaterialSphere(0.0, 3.4, -7.2, 2.5, MAT.GOLD);
        v.paintMaterialSphere(14.5, 3.1, -5.5, 2.3, MAT.GOLD);
        v.paintMaterialSphere(14.6, 2.8, 5.4, 2.1, MAT.GOLD);
        v.paintMaterialSphere(-13.8, 2.7, 5.2, 2.0, MAT.GOLD);
        v.flattenPad(-14.5, 10.5, 2.8, 1.52, MAT.TURF);
        v.flattenPad(-6.5, 6.5, 2.3, 1.52, MAT.TURF);
      },
    },
    {
      id: 15,
      chapter: 6,
      scaleLabel: "5×",
      areaScale: 5.33,
      grid: { nx: 104, ny: 20, nz: 80, voxel: 0.60 },
      title: "极光冰川三海峡",
      concept: "5× 极地 · 连环三跨海大桥",
      hint: "5 倍极地群岛被三道冰川海峡截断！开挖雪峰采土并触发滚石机关，用「🚜 推平」修出横跨三海湾的极光大铁路！",
      discovery: "长途跨海大工程最考验岩土统筹：一边推平山坡回收岩土，一边跨海铺桥，三道冰峡迎刃而解！",
      theme: "snow",
      mode: "cart",
      startPos: { x: -20.5, z: 8.5 },
      cart: { startX: -25.4, endX: 25.0, z: 0.0, startY: 1.52, endY: 1.52 },
      boulders: [
        { id: "b15_1", x: -6.2, z: -2.5, radius: 0.76 },
        { id: "b15_2", x: 6.4, z: -2.5, radius: 0.76 },
      ],
      pressureSwitch: { x: -6.2, z: 5.8, radius: 1.35, rewardLabel: "极光补给机关启动！装满冰桥筑路岩土！" },
      crystals: [
        { id: "c1", x: -19.2, y: 3.1, z: -6.8 },
        { id: "c2", x: -6.4, y: 3.2, z: -7.5 },
        { id: "c3", x: 6.4, y: 3.2, z: -7.2 },
        { id: "c4", x: 19.6, y: 3.1, z: -6.6 },
        { id: "c5", x: 6.2, y: 2.8, z: 7.4 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(29.2, 21.2, 15.8);
        // Three sweeping arctic fjords dividing 4 snowy islands cleanly coast-to-coast!
        var fjords = [[-14.6, -10.4], [-2.2, 2.2], [10.4, 14.6]];
        for (var fi = 0; fi < fjords.length; fi++) {
          var fx0 = fjords[fi][0], fx1 = fjords[fi][1];
          v.carveBox(fx0, -0.6, -23.5, fx1, 4.6, 23.5);
        }
        // Scenic snow peaks & boulder bluffs across the 4 headlands
        v.addEllipsoid(-19.2, 3.5, -6.8, 4.0, 3.7, 4.2, MAT.TURF);
        v.addEllipsoid(-6.4, 3.6, -7.5, 4.0, 3.8, 4.2, MAT.TURF);
        v.addEllipsoid(-6.2, 3.0, -2.2, 2.7, 2.7, 2.7, MAT.TURF);
        v.addEllipsoid(6.4, 3.6, -7.2, 4.0, 3.8, 4.2, MAT.TURF);
        v.addEllipsoid(6.4, 3.0, -2.2, 2.7, 2.7, 2.7, MAT.TURF);
        v.addEllipsoid(6.2, 3.0, 7.4, 3.8, 2.9, 3.6, MAT.SAND);
        v.addEllipsoid(19.6, 3.5, -6.6, 4.0, 3.7, 4.2, MAT.TURF);
        v.paintMaterialSphere(-18.6, 3.1, -4.4, 2.1, MAT.GOLD);
        v.paintMaterialSphere(-6.2, 3.1, -5.0, 2.1, MAT.GOLD);
        v.paintMaterialSphere(6.4, 3.1, -4.8, 2.1, MAT.GOLD);
        v.flattenPad(-25.4, 0.0, 2.6, 1.52, MAT.TURF);
        v.flattenPad(25.0, 0.0, 2.6, 1.52, MAT.TURF);
        v.flattenPad(-20.5, 8.5, 2.6, 1.52, MAT.TURF);
        v.flattenPad(-6.2, 5.8, 2.3, 1.52, MAT.TURF);
      },
    },
    {
      id: 16,
      chapter: 7,
      scaleLabel: "6×",
      areaScale: 6.07,
      grid: { nx: 104, ny: 20, nz: 80, voxel: 0.64 },
      title: "大河三角洲水车港",
      concept: "6× 水利 · 巨河引水大坝工程",
      hint: "6 倍超级三角洲！挖通西峡谷把滔滔山泉引入万顷中心湖推动大水车，再筑起东海宏伟大坝锁住整片大湖！",
      discovery: "超级水利枢纽讲究「上游深挖引流、下游宽坝蓄水」，大水车与小黄鸭在你的巨湖里畅快旋转起舞！",
      theme: "meadow",
      mode: "water",
      startPos: { x: -6.0, z: 13.5 },
      cart: null,
      waterGoal: {
        waterY: 1.15,
        spring: { x: -23.0, z: 0.0 },
        basin: { x: 0.0, z: 0.0 },
        drain: { x: 22.5, z: 0.0 },
        wheel: { x: 5.5, y: 1.05, z: -6.6 },
        waterfall: { x: -27.6, yTop: 6.0, yBot: 0.4, z: 0.0, w: 3.8 },
        bounds: { x0: -28.0, x1: 25.5, z0: -14.5, z1: 14.5 },
        basinBox: { x0: -9.5, x1: 10.5, z0: -7.5, z1: 7.5 },
        basinTargetCells: 340,
        springZoneX: -17.5,
        duckStart: { x: 0.0, z: 0.0 },
        lilypads: [
          { x: -4.2, z: -3.2, r: 0.62, phase: 0.3 },
          { x: 4.8, z: 3.6, r: 0.58, phase: 1.4 },
          { x: -5.4, z: 3.8, r: 0.52, phase: 2.8 },
          { x: 2.6, z: -3.0, r: 0.54, phase: 4.1 },
          { x: 6.8, z: -1.2, r: 0.48, phase: 5.2 },
        ],
      },
      crystals: [
        { id: "c1", x: -15.0, y: 2.8, z: -7.2 },
        { id: "c2", x: -14.6, y: 2.7, z: 7.8 },
        { id: "c3", x: 1.5, y: 3.2, z: -12.8 },
        { id: "c4", x: 14.8, y: 3.0, z: -10.4 },
        { id: "c5", x: 15.2, y: 2.9, z: 10.8 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(31.0, 22.8, 16.5);
        // Monumental western waterfall mountains
        v.addEllipsoid(-26.8, 4.8, -6.5, 4.4, 4.3, 7.2, MAT.TURF);
        v.addEllipsoid(-26.8, 4.6, 6.5, 4.4, 4.1, 7.2, MAT.TURF);
        // West headwater pool
        v.carveBox(-27.2, 0.2, -5.2, -18.6, 4.0, 5.2);
        // Blocking earth ridges between headwater & vast central delta lake
        v.addEllipsoid(-15.0, 3.2, -7.2, 3.8, 3.3, 5.0, MAT.TURF);
        v.addEllipsoid(-14.6, 2.7, 0.0, 3.0, 2.3, 5.2, MAT.SAND);
        v.addEllipsoid(-14.6, 3.1, 7.8, 3.8, 3.1, 4.8, MAT.TURF);
        v.paintMaterialSphere(-14.4, 2.6, 0.2, 2.1, MAT.GOLD);
        // Northwest bluff holding giant_clam fossil
        v.addEllipsoid(-10.5, 3.2, -9.2, 3.6, 3.1, 3.6, MAT.SAND);
        // Vast central delta lagoon
        v.carveBox(-9.2, 0.1, -7.0, 10.4, 4.0, 7.0);
        // Wide eastern delta outlet channel
        v.carveBox(10.4, 0.1, -3.6, 25.5, 4.0, 3.6);
        // North & East rim hills
        v.addEllipsoid(1.5, 3.6, -13.0, 5.0, 3.4, 4.0, MAT.TURF);
        v.addEllipsoid(14.8, 3.4, -10.4, 4.2, 3.2, 4.0, MAT.TURF);
        v.addEllipsoid(15.2, 3.3, 10.8, 4.2, 3.1, 4.0, MAT.TURF);
        v.flattenPad(-6.0, 13.5, 3.0, 1.52, MAT.TURF);
      },
    },
    {
      id: 17,
      chapter: 7,
      scaleLabel: "7×",
      areaScale: 7.25,
      grid: { nx: 104, ny: 20, nz: 80, voxel: 0.70 },
      title: "烈焰巨峰大横断",
      concept: "7× 巨岛 · 穿山+钻红岩+搭桥+登顶",
      hint: "7 倍烈焰巨岛大横断！依次挖穿西山、借金矿发动黄金钻头破中央红岩、架东湾大桥并推平登顶火山圣台！",
      discovery: "穿山隧道、黄金钻头、跨海石桥与盘山高台四大绝技合而为一，你已经掌握全套超级土木工程！",
      theme: "sunset",
      mode: "cart",
      startPos: { x: -24.0, z: 10.5 },
      cart: { startX: -29.5, endX: 28.0, z: 0.0, startY: 1.52, endY: 3.60 },
      boulders: [
        { id: "b17_1", x: -9.5, z: -2.6, radius: 0.78 },
      ],
      pressureSwitch: { x: -9.5, z: 7.8, radius: 1.40, rewardLabel: "火山补给机关触发！钻头与岩土双双爆满！" },
      crystals: [
        { id: "c1", x: -18.2, y: 3.1, z: -4.0 },
        { id: "c2", x: -9.5, y: 3.2, z: -8.8 },
        { id: "c3", x: 0.0, y: 3.1, z: 0.8 },
        { id: "c4", x: 16.5, y: 3.0, z: -9.5 },
        { id: "c5", x: 24.5, y: 4.5, z: -7.5 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(34.0, 24.8, 17.4);
        // Zone 1: West soft volcanic range (x = -18.0)
        v.addEllipsoid(-18.2, 3.5, -9.0, 3.6, 3.6, 7.2, MAT.TURF);
        v.addEllipsoid(-18.2, 3.4, 1.5, 3.5, 3.4, 6.2, MAT.TURF);
        v.addEllipsoid(-18.2, 3.2, 11.5, 3.4, 3.1, 6.4, MAT.SAND);
        v.paintMaterialSphere(-17.8, 3.0, -2.5, 2.4, MAT.GOLD);
        // Zone 2: Central gold caldera & boulder bluff (x = -9.5)
        v.addEllipsoid(-9.5, 3.5, -8.8, 4.4, 3.6, 4.4, MAT.GOLD);
        v.addEllipsoid(-9.5, 3.1, -2.4, 3.1, 2.9, 3.1, MAT.TURF);
        v.addEllipsoid(-8.5, 2.9, 13.0, 3.8, 2.8, 3.6, MAT.GOLD);
        // Zone 3: Full-span Crimson Hard Sandstone Caldera Wall (x = 0.0, coast-to-coast!)
        v.addEllipsoid(0.0, 3.4, -16.4, 2.9, 3.6, 10.6, MAT.SANDSTONE);
        v.addEllipsoid(0.0, 3.4, 0.0, 2.9, 3.6, 9.6, MAT.SANDSTONE);
        v.addEllipsoid(0.0, 3.3, 16.4, 2.9, 3.4, 10.6, MAT.SANDSTONE);
        // Zone 4: Volcanic sea strait (x = 8.4 .. 13.6, coast-to-coast!)
        v.carveBox(8.4, -0.6, -26.5, 13.6, 4.8, 26.5);
        // East slope sandy quarry hill
        v.addEllipsoid(16.6, 3.3, -9.8, 3.8, 3.2, 3.8, MAT.SAND);
        // Zone 5: Elevated Basalt Citadel Mesa (x = 20.6 .. 33.5, bedrock to 3.08m + turf cap to 3.60m)
        v.fillWorldBox(20.6, -0.6, -11.6, 33.5, 3.08, 11.6, MAT.BEDROCK);
        v.fillWorldBox(20.6, 3.08, -11.6, 33.5, 3.60, 11.6, MAT.TURF);
        v.addEllipsoid(24.5, 4.8, -7.6, 3.2, 2.4, 3.0, MAT.TURF);
        v.flattenPad(-29.5, 0.0, 3.0, 1.52, MAT.TURF);
        v.flattenPad(28.0, 0.0, 3.2, 3.60, MAT.TURF);
        v.flattenPad(-24.0, 10.5, 2.8, 1.52, MAT.TURF);
        v.flattenPad(-9.5, 7.8, 2.4, 1.52, MAT.TURF);
      },
    },
    {
      id: 18,
      chapter: 7,
      scaleLabel: "8×",
      areaScale: 8.11,
      grid: { nx: 104, ny: 20, nz: 80, voxel: 0.74 },
      title: "蕉力巨陆终极大远征",
      concept: "8× 超级大陆 · 全能工程总试炼",
      hint: "终极 8 倍超级大陆！点右上「🔭」纵览四大地貌奇观：穿西山、架碧海大桥、黄金钻头破赤龙岩脊、推坡登顶云巅圣台！",
      discovery: "你亲手打通了 8 倍超级大陆的 60 米万里大铁路，是当之无愧的「蕉力群岛传奇总工程师」！",
      theme: "meadow",
      mode: "cart",
      startPos: { x: -26.0, z: 11.5 },
      cart: { startX: -31.4, endX: 30.2, z: 0.0, startY: 1.52, endY: 3.60 },
      boulders: [
        { id: "b18_1", x: -1.0, z: -3.2, radius: 0.80 },
        { id: "b18_2", x: 14.5, z: -4.2, radius: 0.80 },
      ],
      pressureSwitch: { x: -1.0, z: 9.2, radius: 1.48, rewardLabel: "巨陆补给站全面启动！岩土与黄金能量瞬间满格！" },
      crystals: [
        { id: "c1", x: -20.8, y: 3.2, z: -4.5 },
        { id: "c2", x: -1.2, y: 3.4, z: -10.2 },
        { id: "c3", x: 5.5, y: 3.2, z: 1.2 },
        { id: "c4", x: 14.8, y: 3.1, z: 9.6 },
        { id: "c5", x: 25.5, y: 4.6, z: -8.2 },
        { id: "c6", x: -20.5, y: 2.9, z: 9.8 },
      ],
      build: function (v) {
        v.fillBox(0, 0, 0, v.nx, 6, v.nz, MAT.TURF);
        v.fillBox(0, 0, 0, v.nx, 2, v.nz, MAT.BEDROCK);
        v.carveIslandRim(36.0, 26.4, 18.9);
        // Zone 1: West Sunlit Emerald Foothills (x = -20.8)
        v.addEllipsoid(-20.8, 3.6, -11.5, 4.0, 3.8, 9.2, MAT.TURF);
        v.addEllipsoid(-20.8, 3.5, 1.5, 3.8, 3.5, 8.2, MAT.TURF);
        v.addEllipsoid(-20.6, 3.2, 13.5, 3.8, 3.2, 8.8, MAT.SAND);
        v.paintMaterialSphere(-20.4, 3.1, -3.0, 2.6, MAT.GOLD);
        // Zone 2: Central Emerald Great Lagoon Strait (x = -11.4 .. -5.6, coast-to-coast!)
        v.carveBox(-11.4, -0.6, -28.0, -5.6, 4.8, 28.0);
        // Central Gold Valley & Perched Boulder Peninsula (x = -1.2)
        v.addEllipsoid(-1.2, 3.7, -10.5, 4.8, 3.8, 4.8, MAT.GOLD);
        v.addEllipsoid(-1.0, 3.2, -3.0, 3.3, 3.0, 3.3, MAT.TURF);
        v.addEllipsoid(-0.8, 3.0, 15.2, 4.2, 2.9, 3.8, MAT.GOLD);
        // Zone 3: Crimson Dragon Hard Sandstone Ridge (x = +5.5, coast-to-coast, holds coral_crown fossil!)
        v.addEllipsoid(5.5, 3.4, -15.4, 3.0, 3.6, 10.0, MAT.SANDSTONE);
        v.addEllipsoid(5.5, 3.5, 0.0, 3.0, 3.8, 10.4, MAT.SANDSTONE);
        v.addEllipsoid(5.5, 3.4, 15.4, 3.0, 3.5, 10.0, MAT.SANDSTONE);
        // East foothills quarry & boulder
        v.addEllipsoid(14.5, 3.2, -4.4, 3.4, 3.0, 3.4, MAT.TURF);
        v.addEllipsoid(14.8, 3.3, 9.8, 4.4, 3.3, 4.2, MAT.SAND);
        v.paintMaterialSphere(14.4, 3.0, 6.2, 2.2, MAT.GOLD);
        // Zone 4: East Grand Cloud Citadel Bedrock Mesa (x = 22.0 .. 35.6, bedrock to 3.08m + turf cap to 3.60m)
        v.fillWorldBox(22.0, -0.6, -12.8, 35.6, 3.08, 12.8, MAT.BEDROCK);
        v.fillWorldBox(22.0, 3.08, -12.8, 35.6, 3.60, 12.8, MAT.TURF);
        v.addEllipsoid(25.5, 4.9, -8.4, 3.4, 2.5, 3.2, MAT.TURF);
        v.flattenPad(-31.4, 0.0, 3.2, 1.52, MAT.TURF);
        v.flattenPad(30.2, 0.0, 3.4, 3.60, MAT.TURF);
        v.flattenPad(-26.0, 11.5, 3.0, 1.52, MAT.TURF);
        v.flattenPad(-1.0, 9.2, 2.6, 1.52, MAT.TURF);
      },
    },
  ];

  // ==================== VOLUMETRIC VOXEL WORLD CLASS ====================
  function createVoxelVolume() {
    var NX = 52;
    var NY = 20;
    var NZ = 40;
    var CHUNKS_X = NX / CX;
    var CHUNKS_Y = NY / CY;
    var CHUNKS_Z = NZ / CZ;
    var VOXEL = 0.52;
    var VOXEL_Y = 0.52;
    var ORIGIN_X = -NX * VOXEL * 0.5;
    var ORIGIN_Y = -1.6;
    var ORIGIN_Z = -NZ * VOXEL * 0.5;
    var areaScale = 1.0;

    function idx(x, y, z) {
      return x + (NX + 1) * (z + (NZ + 1) * y);
    }

    function worldToGridX(wx) { return (wx - ORIGIN_X) / VOXEL; }
    function worldToGridY(wy) { return (wy - ORIGIN_Y) / VOXEL_Y; }
    function worldToGridZ(wz) { return (wz - ORIGIN_Z) / VOXEL; }
    function gridToWorldX(gx) { return ORIGIN_X + gx * VOXEL; }
    function gridToWorldY(gy) { return ORIGIN_Y + gy * VOXEL_Y; }
    function gridToWorldZ(gz) { return ORIGIN_Z + gz * VOXEL; }

    var totalNodes = (NX + 1) * (NY + 1) * (NZ + 1);
    var density = new Float32Array(totalNodes);
    var matGrid = new Uint8Array(totalNodes);
    var dirtyChunks = new Uint8Array(CHUNKS_X * CHUNKS_Y * CHUNKS_Z);
    var shoreW = NX + 1;
    var shoreH = NZ + 1;
    var shoreDistBuf = new Float32Array(shoreW * shoreH);
    var api = null;

    function syncApiMeta() {
      if (!api) return;
      api.nx = NX;
      api.ny = NY;
      api.nz = NZ;
      api.cx = CX;
      api.cy = CY;
      api.cz = CZ;
      api.chunksX = CHUNKS_X;
      api.chunksY = CHUNKS_Y;
      api.chunksZ = CHUNKS_Z;
      api.voxel = VOXEL;
      api.voxelY = VOXEL_Y;
      api.originX = ORIGIN_X;
      api.originY = ORIGIN_Y;
      api.originZ = ORIGIN_Z;
      api.areaScale = areaScale;
      api.density = density;
      api.matGrid = matGrid;
      api.dirtyChunks = dirtyChunks;
    }

    function configureGrid(spec, scaleVal) {
      var nextNX = (spec && spec.nx) || 52;
      var nextNY = (spec && spec.ny) || 20;
      var nextNZ = (spec && spec.nz) || 40;
      var nextVoxel = (spec && spec.voxel) || 0.52;
      var nextVoxelY = (spec && spec.voxelY) || 0.52;
      var baseArea = 52 * 0.52 * 40 * 0.52;
      var nextScale = typeof scaleVal === "number" && scaleVal > 0
        ? scaleVal
        : ((nextNX * nextVoxel * nextNZ * nextVoxel) / baseArea);

      var sizeChanged = nextNX !== NX || nextNY !== NY || nextNZ !== NZ;
      NX = nextNX;
      NY = nextNY;
      NZ = nextNZ;
      CHUNKS_X = Math.ceil(NX / CX);
      CHUNKS_Y = Math.ceil(NY / CY);
      CHUNKS_Z = Math.ceil(NZ / CZ);
      VOXEL = nextVoxel;
      VOXEL_Y = nextVoxelY;
      ORIGIN_X = -NX * VOXEL * 0.5;
      ORIGIN_Y = -1.6;
      ORIGIN_Z = -NZ * VOXEL * 0.5;
      areaScale = nextScale;

      if (sizeChanged) {
        totalNodes = (NX + 1) * (NY + 1) * (NZ + 1);
        density = new Float32Array(totalNodes);
        matGrid = new Uint8Array(totalNodes);
        dirtyChunks = new Uint8Array(CHUNKS_X * CHUNKS_Y * CHUNKS_Z);
        shoreW = NX + 1;
        shoreH = NZ + 1;
        shoreDistBuf = new Float32Array(shoreW * shoreH);
      }
      syncApiMeta();
    }

    function markAllDirty() {
      for (var i = 0; i < dirtyChunks.length; i++) dirtyChunks[i] = 1;
    }

    function markRegionDirty(gx0, gy0, gz0, gx1, gy1, gz1) {
      var cx0 = clamp(Math.floor((gx0 - 1) / CX), 0, CHUNKS_X - 1);
      var cx1 = clamp(Math.floor((gx1 + 1) / CX), 0, CHUNKS_X - 1);
      var cy0 = clamp(Math.floor((gy0 - 1) / CY), 0, CHUNKS_Y - 1);
      var cy1 = clamp(Math.floor((gy1 + 1) / CY), 0, CHUNKS_Y - 1);
      var cz0 = clamp(Math.floor((gz0 - 1) / CZ), 0, CHUNKS_Z - 1);
      var cz1 = clamp(Math.floor((gz1 + 1) / CZ), 0, CHUNKS_Z - 1);
      for (var cy = cy0; cy <= cy1; cy++) {
        for (var cz = cz0; cz <= cz1; cz++) {
          for (var cx = cx0; cx <= cx1; cx++) {
            dirtyChunks[cx + CHUNKS_X * (cz + CHUNKS_Z * cy)] = 1;
          }
        }
      }
    }

    function clearAir() {
      density.fill(-1.0);
      matGrid.fill(MAT.AIR);
      markAllDirty();
    }

    function getD(x, y, z) {
      if (x < 0 || x > NX || y < 0 || y > NY || z < 0 || z > NZ) return -1.0;
      return density[idx(x, y, z)];
    }

    function getM(x, y, z) {
      if (x < 0 || x > NX || y < 0 || y > NY || z < 0 || z > NZ) return MAT.AIR;
      return matGrid[idx(x, y, z)];
    }

    function sampleDensityWorld(wx, wy, wz) {
      var fx = worldToGridX(wx);
      var fy = worldToGridY(wy);
      var fz = worldToGridZ(wz);
      var x0 = Math.floor(fx);
      var y0 = Math.floor(fy);
      var z0 = Math.floor(fz);
      var tx = fx - x0;
      var ty = fy - y0;
      var tz = fz - z0;
      var c000 = getD(x0, y0, z0);
      var c100 = getD(x0 + 1, y0, z0);
      var c010 = getD(x0, y0 + 1, z0);
      var c110 = getD(x0 + 1, y0 + 1, z0);
      var c001 = getD(x0, y0, z0 + 1);
      var c101 = getD(x0 + 1, y0, z0 + 1);
      var c011 = getD(x0, y0 + 1, z0 + 1);
      var c111 = getD(x0 + 1, y0 + 1, z0 + 1);
      var x00 = c000 + (c100 - c000) * tx;
      var x10 = c010 + (c110 - c010) * tx;
      var x01 = c001 + (c101 - c001) * tx;
      var x11 = c011 + (c111 - c011) * tx;
      var y0v = x00 + (x10 - x00) * ty;
      var y1v = x01 + (x11 - x01) * ty;
      return y0v + (y1v - y0v) * tz;
    }

    function fillBox(x0, y0, z0, x1, y1, z1, mat) {
      var ix0 = clamp(Math.floor(x0), 1, NX - 1);
      var ix1 = clamp(Math.ceil(x1), 1, NX - 1);
      var iy0 = clamp(Math.floor(y0), 1, NY - 1);
      var iy1 = clamp(Math.ceil(y1), 1, NY - 1);
      var iz0 = clamp(Math.floor(z0), 1, NZ - 1);
      var iz1 = clamp(Math.ceil(z1), 1, NZ - 1);
      for (var y = iy0; y <= iy1; y++) {
        for (var z = iz0; z <= iz1; z++) {
          for (var x = ix0; x <= ix1; x++) {
            var ii = idx(x, y, z);
            density[ii] = 1.0;
            matGrid[ii] = mat;
          }
        }
      }
    }

    function fillWorldBox(x0, y0, z0, x1, y1, z1, mat) {
      var gx0 = clamp(Math.round(worldToGridX(Math.min(x0, x1))), 1, NX - 1);
      var gx1 = clamp(Math.round(worldToGridX(Math.max(x0, x1))), 1, NX - 1);
      var gy0 = clamp(Math.round(worldToGridY(Math.min(y0, y1))), 1, NY - 1);
      var gy1 = clamp(Math.round(worldToGridY(Math.max(y0, y1))), 1, NY - 1);
      var gz0 = clamp(Math.round(worldToGridZ(Math.min(z0, z1))), 1, NZ - 1);
      var gz1 = clamp(Math.round(worldToGridZ(Math.max(z0, z1))), 1, NZ - 1);
      fillBox(gx0, gy0, gz0, gx1, gy1, gz1, mat);
    }

    // Sculpt authentic A Monster's Expedition interlocking polygonal rock slabs, notched coves & stepped coastal shelves!
    function carveIslandRim(rxWorld, rzWorld, phaseSeed) {
      var ph = phaseSeed || 1.0;
      var coastFreq = 1.0 / Math.sqrt(Math.max(1.0, areaScale));
      var railDenom = Math.max(9.0, rzWorld * 0.98);
      var notchDenom = Math.max(6.2, rzWorld * 0.69);
      for (var y = 0; y <= NY; y++) {
        var wy = gridToWorldY(y);
        // Stepped coastal reef shelf: lower rock slabs jut out into the surf foam!
        var shelfExpand = wy < 0.52 ? 0.072 : (wy < 1.06 ? 0.030 : 0.0);
        for (var z = 0; z <= NZ; z++) {
          var wz = gridToWorldZ(z);
          for (var x = 0; x <= NX; x++) {
            var wx = gridToWorldX(x);
            var nx = wx / rxWorld;
            var nz = wz / rzWorld;
            // Squarish tabletop super-ellipse + quantized polygonal rock-block steps
            var railKeep = Math.exp(-(wz * wz) / railDenom) * 0.115;
            var superEll = Math.pow(Math.pow(Math.abs(nx), 2.75) + Math.pow(Math.abs(nz), 2.75), 1 / 2.75);
            var ang = Math.atan2(nz, nx);
            // Quantized angular stone-block sectors for crisp puzzle-island rock facets!
            var secA = Math.floor((ang + Math.PI) * 3.4 + ph * 1.7);
            var secB = Math.floor((ang + Math.PI) * 6.2 - ph * 0.9);
            var blockStep = ((Math.sin(secA * 12.9898 + ph) * 43758.5453) % 1) * 0.056 +
                            ((Math.cos(secB * 78.233 - ph) * 19341.123) % 1) * 0.032;
            var coveA = 0.055 * Math.sin(wx * 0.56 * coastFreq + ph) * Math.cos(wz * 0.52 * coastFreq - ph * 0.7);
            var notch = 0.055 * Math.max(0, Math.sin(wx * 0.74 * coastFreq + ph * 2.0)) * (1.0 - Math.exp(-(wz * wz) / notchDenom));
            var ell = superEll + blockStep + coveA + notch - shelfExpand - railKeep;
            if (ell > 0.885) {
              var ii = idx(x, y, z);
              density[ii] = Math.min(density[ii], (0.935 - ell) * 11.2);
              if (density[ii] < 0) matGrid[ii] = MAT.AIR;
            }
          }
        }
      }
    }

    // Chiseled flat-topped polygonal rock bluff / mesa (crisp facets, never smooth melted pudding!)
    function addEllipsoid(cx, cy, cz, rx, ry, rz, mat) {
      var gx0 = clamp(Math.floor(worldToGridX(cx - rx * 1.18)) - 1, 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(cx + rx * 1.18)) + 1, 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(cy - ry)) - 1, 2, NY - 1);
      var gy1 = clamp(Math.ceil(worldToGridY(cy + ry * 1.05)) + 1, 2, NY - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(cz - rz * 1.18)) - 1, 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(cz + rz * 1.18)) + 1, 1, NZ - 1);
      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        var dyNorm = (wy - cy) / ry;
        // Subtle stepped rock shelf halfway up the bluff, without zebra-striping
        var ledgeStep = wy < cy - ry * 0.12 ? -0.045 : 0.0;
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            var dxn = (wx - cx) / rx;
            var dzn = (wz - cz) / rz;
            var ang = Math.atan2(dzn, dxn);
            // Multi-faceted octagonal/heptagonal stone planes
            var facet = 0.085 * Math.cos(ang * 5.0 + cx * 0.8) +
                        0.055 * Math.cos(ang * 8.0 - cz * 0.6) +
                        ledgeStep;
            var hr = Math.pow(Math.pow(Math.abs(dxn), 2.5) + Math.pow(Math.abs(dzn), 2.5), 1 / 2.5) + facet;
            var pDist = Math.pow(Math.pow(Math.max(0, hr), 3.8) + Math.pow(Math.abs(dyNorm), 5.2), 1 / 4.0);
            var d = 1.0 - pDist;
            if (d > -0.35) {
              var ii = idx(x, y, z);
              var nd = clamp(d * 2.8, -1.0, 1.0);
              if (nd > density[ii]) {
                density[ii] = nd;
                if (nd >= 0 && matGrid[ii] !== MAT.BEDROCK) matGrid[ii] = mat;
              }
            }
          }
        }
      }
    }

    function paintMaterialSphere(cx, cy, cz, rad, mat) {
      var gx0 = clamp(Math.floor(worldToGridX(cx - rad)), 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(cx + rad)), 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(cy - rad)), 2, NY - 1);
      var gy1 = clamp(Math.ceil(worldToGridY(cy + rad)), 2, NY - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(cz - rad)), 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(cz + rad)), 1, NZ - 1);
      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            if (Math.hypot(wx - cx, wy - cy, wz - cz) <= rad) {
              var ii = idx(x, y, z);
              if (density[ii] > -0.15 && matGrid[ii] !== MAT.BEDROCK) {
                matGrid[ii] = mat;
              }
            }
          }
        }
      }
    }

    function carveBox(x0, y0, z0, x1, y1, z1) {
      var minGy = y0 < -0.2 ? 2 : 3;
      var gx0 = clamp(Math.floor(worldToGridX(x0 - 1.1)), 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(x1 + 1.1)), 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(y0)), minGy, NY - 1);
      var gy1 = clamp(Math.ceil(worldToGridY(y1)), minGy, NY - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(z0 - 1.1)), 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(z1 + 1.1)), 1, NZ - 1);
      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          var meanderX = 0.42 * Math.sin(wz * 0.62 + 0.35) + 0.18 * Math.cos(wz * 1.35 + wy * 0.3);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            var meanderZ = 0.36 * Math.sin(wx * 0.82 + 0.5) + 0.16 * Math.cos(wy * 0.55);
            if (wx < x0 + meanderX || wx > x1 + meanderX) continue;
            if (wz < z0 + meanderZ || wz > z1 - meanderZ) continue;
            var ii = idx(x, y, z);
            if (y <= 1) continue;
            density[ii] = -1.0;
            matGrid[ii] = MAT.AIR;
          }
        }
      }
    }

    function flattenPad(cx, cz, rad, targetY, mat) {
      var gx0 = clamp(Math.floor(worldToGridX(cx - rad)), 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(cx + rad)), 1, NX - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(cz - rad)), 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(cz + rad)), 1, NZ - 1);
      for (var z = gz0; z <= gz1; z++) {
        var wz = gridToWorldZ(z);
        for (var x = gx0; x <= gx1; x++) {
          var wx = gridToWorldX(x);
          if (Math.hypot(wx - cx, wz - cz) > rad) continue;
          for (var y = 2; y < NY; y++) {
            var wy = gridToWorldY(y);
            var ii = idx(x, y, z);
            if (matGrid[ii] === MAT.BEDROCK && wy <= targetY) continue;
            var sd = clamp((targetY - wy) / VOXEL_Y, -1.0, 1.0);
            density[ii] = sd;
            if (sd >= 0) matGrid[ii] = mat;
            else matGrid[ii] = MAT.AIR;
          }
        }
      }
    }

    // ==================== REAL-TIME FREEFORM 3D CARVE, BUILD & DOZER GRADE ====================
    function carveSphere(cx, cy, cz, radius, power) {
      var pwr = power || 1;
      // Gentle Roman-arch headroom assist when tunneling under rock overburden
      var hasOverburden = pwr === 1 && sampleDensityWorld(cx, cy + radius + 0.52, cz) > 0.05;
      var archY = hasOverburden ? 1.13 : 1.0;
      var shellRad = radius + Math.max(VOXEL, VOXEL_Y) * 0.62;
      var rGrid = shellRad / VOXEL;
      var rGridY = (shellRad * archY) / VOXEL_Y;
      var gx0 = clamp(Math.floor(worldToGridX(cx) - rGrid) - 1, 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(cx) + rGrid) + 1, 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(cy) - rGridY) - 1, 2, NY - 1);
      var gy1 = clamp(Math.ceil(worldToGridY(cy) + rGridY) + 1, 2, NY - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(cz) - rGrid) - 1, 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(cz) + rGrid) + 1, 1, NZ - 1);

      var carvedCount = 0;
      var goldCount = 0;
      var hitSandstoneHard = false;
      var hitBedrockOnly = true;
      var dominantMat = MAT.SUBROCK;

      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        var dy = wy - cy;
        var dyAdj = dy > 0 ? dy / archY : dy;
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            var dist = Math.hypot(wx - cx, dyAdj, wz - cz);
            if (dist > shellRad) continue;
            var ii = idx(x, y, z);
            var oldD = density[ii];
            if (oldD <= -0.95) continue;
            var m = matGrid[ii];
            if (m === MAT.BEDROCK) continue;

            // Outer fracture shell: expose subsurface stone on crater walls & floor so grass NEVER grows inside dug holes!
            if (dist > radius) {
              if (m === MAT.TURF && oldD >= -0.05 && wy <= cy + radius * archY * 0.58) {
                matGrid[ii] = MAT.SUBROCK;
              }
              continue;
            }

            hitBedrockOnly = false;

            if (m === MAT.SANDSTONE && pwr < 2) {
              hitSandstoneHard = true;
              var scratch = (1 - dist / radius) * 0.22;
              if (oldD > 0) density[ii] = Math.max(0.05, oldD - scratch);
              continue;
            }

            var falloff = (1.0 - dist / radius) * (pwr >= 2 ? 2.4 : 1.78);
            var nextD = Math.max(-1.0, oldD - falloff);
            if (oldD >= 0 && nextD < 0) {
              carvedCount++;
              if (m === MAT.GOLD) goldCount++;
              dominantMat = m === MAT.TURF ? MAT.SUBROCK : m;
            }
            density[ii] = nextD;
            if (nextD < -0.25) {
              matGrid[ii] = MAT.AIR;
            } else if (m === MAT.TURF) {
              matGrid[ii] = MAT.SUBROCK;
            }
          }
        }
      }

      if (carvedCount > 0 || hitSandstoneHard) {
        markRegionDirty(gx0, gy0, gz0, gx1, gy1, gz1);
      }

      return {
        carvedCount: carvedCount,
        goldCount: goldCount,
        hitSandstoneHard: hitSandstoneHard && carvedCount < 3,
        hitBedrockOnly: hitBedrockOnly && carvedCount === 0,
        dominantMat: dominantMat,
      };
    }

    function buildSphere(cx, cy, cz, radius, matType) {
      var mId = matType || MAT.BUILT;
      var rGrid = radius / VOXEL;
      var rGridY = radius / VOXEL_Y;
      var gx0 = clamp(Math.floor(worldToGridX(cx) - rGrid) - 1, 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(cx) + rGrid) + 1, 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(cy) - rGridY) - 1, 2, NY - 2);
      var gy1 = clamp(Math.ceil(worldToGridY(cy) + rGridY) + 1, 2, NY - 2);
      var gz0 = clamp(Math.floor(worldToGridZ(cz) - rGrid) - 1, 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(cz) + rGrid) + 1, 1, NZ - 1);

      var addedCount = 0;
      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            var dist = Math.hypot(wx - cx, wy - cy, wz - cz);
            if (dist > radius) continue;
            var ii = idx(x, y, z);
            if (matGrid[ii] === MAT.BEDROCK) continue;
            var oldD = density[ii];
            var addVal = (1.0 - dist / radius) * 1.9;
            var nextD = Math.min(1.0, oldD + addVal);
            if (oldD < 0 && nextD >= 0) addedCount++;
            density[ii] = nextD;
            if (nextD >= -0.05) matGrid[ii] = mId;
          }
        }
      }

      if (addedCount > 0) {
        markRegionDirty(gx0, gy0, gz0, gx1, gy1, gz1);
      }
      return { addedCount: addedCount };
    }

    // True 3D Cut-and-Fill Dozer Slope & Causeway Grader ("削峰填谷 · 推土找平铲")
    function gradeRamp(ax, ay, az, bx, by, bz, opts) {
      var o = opts || {};
      var halfW = o.halfWidth || (1.28 * Math.sqrt(VOXEL / 0.52));
      var endCap = 0.65;
      var headH = 2.10;
      var pierDepth = 5.6;
      var infinite = Boolean(o.infiniteBudget);
      var availUnits = typeof o.earthBudget === "number" ? o.earthBudget : 999;
      var VOXELS_PER_UNIT = 15;

      var dx = bx - ax;
      var dz = bz - az;
      var segLenSq = dx * dx + dz * dz;
      var segLen = Math.sqrt(segLenSq);

      var minX = Math.min(ax, bx) - halfW - endCap - VOXEL;
      var maxX = Math.max(ax, bx) + halfW + endCap + VOXEL;
      var minZ = Math.min(az, bz) - halfW - endCap - VOXEL;
      var maxZ = Math.max(az, bz) + halfW + endCap + VOXEL;
      var minY = Math.min(ay, by) - pierDepth - VOXEL_Y;
      var maxY = Math.max(ay, by) + headH + VOXEL_Y;

      var gx0 = clamp(Math.floor(worldToGridX(minX)), 1, NX - 1);
      var gx1 = clamp(Math.ceil(worldToGridX(maxX)), 1, NX - 1);
      var gy0 = clamp(Math.floor(worldToGridY(minY)), 2, NY - 2);
      var gy1 = clamp(Math.ceil(worldToGridY(maxY)), 2, NY - 1);
      var gz0 = clamp(Math.floor(worldToGridZ(minZ)), 1, NZ - 1);
      var gz1 = clamp(Math.ceil(worldToGridZ(maxZ)), 1, NZ - 1);

      var carvedCount = 0;
      var goldCount = 0;
      var hitSandstoneHard = false;
      var fillOps = [];

      for (var y = gy0; y <= gy1; y++) {
        var wy = gridToWorldY(y);
        for (var z = gz0; z <= gz1; z++) {
          var wz = gridToWorldZ(z);
          for (var x = gx0; x <= gx1; x++) {
            var wx = gridToWorldX(x);
            var rawT = segLen > 0.08 ? ((wx - ax) * dx + (wz - az) * dz) / segLenSq : 0.0;
            var tClamp = clamp(rawT, 0.0, 1.0);
            var px = ax + dx * tClamp;
            var pz = az + dz * tClamp;
            var latDist = Math.hypot(wx - px, wz - pz);

            var effHalfW = halfW;
            if (rawT < 0 || rawT > 1) {
              var over = rawT < 0 ? -rawT * segLen : (rawT - 1) * segLen;
              if (over > endCap) continue;
              effHalfW = halfW * Math.sqrt(Math.max(0, 1 - (over / endCap) * (over / endCap)));
            }
            if (latDist > effHalfW + VOXEL * 0.45) continue;

            var ii = idx(x, y, z);
            var m = matGrid[ii];
            if (m === MAT.BEDROCK) continue;

            var roadY = clamp(ay + (by - ay) * tClamp, 0.15, gridToWorldY(NY - 3));
            var oldD = density[ii];

            // 1. CUT ZONE above target grade plane: shave bumps/hillsides & recover earth!
            if (wy > roadY + VOXEL_Y * 0.15 && wy <= roadY + headH && latDist <= effHalfW) {
              if (oldD <= -0.9) continue;
              if (m === MAT.SANDSTONE) {
                if (oldD > 0) hitSandstoneHard = true;
                continue;
              }
              var edgeSoft = clamp((effHalfW - latDist) / (VOXEL * 0.75), 0.25, 1.0);
              var topSoft = clamp((roadY + headH - wy) / (VOXEL_Y * 0.8), 0.2, 1.0);
              var cutTarget = clamp((roadY - wy) / (VOXEL_Y * 0.70), -1.0, 0.0);
              var nextCutD = oldD + (cutTarget - oldD) * Math.min(1.0, edgeSoft * topSoft * 1.15);
              if (nextCutD < oldD) {
                if (oldD >= 0 && nextCutD < 0) {
                  carvedCount++;
                  if (m === MAT.GOLD) goldCount++;
                }
                density[ii] = nextCutD;
                if (nextCutD < -0.25) matGrid[ii] = MAT.AIR;
                else if (m === MAT.TURF) matGrid[ii] = MAT.SUBROCK;
              } else if (m === MAT.TURF && oldD >= -0.05 && wy <= roadY + headH * 0.7) {
                matGrid[ii] = MAT.SUBROCK;
              }
            } else if (wy <= roadY + VOXEL_Y * 0.82 && wy >= roadY - pierDepth && latDist <= effHalfW + VOXEL * 0.25) {
              // 2. FILL ZONE below & along target grade plane: queue sorted by progress tClamp along A -> B!
              var sideTaper = clamp((effHalfW + VOXEL * 0.25 - latDist) / (VOXEL * 0.75), 0.0, 1.0);
              var roadSdf = clamp((roadY + 0.10 - wy) / (VOXEL_Y * 0.68), -1.0, 1.0);
              var wantD = roadSdf >= 0 ? roadSdf * sideTaper - (1.0 - sideTaper) * 0.32 : roadSdf;
              if (wantD > oldD + 0.02 && y <= NY - 2) {
                fillOps.push({
                  t: tClamp,
                  ii: ii,
                  oldD: oldD,
                  wantD: wantD,
                });
              }
            }
          }
        }
      }

      fillOps.sort(function (u, v) { return u.t - v.t; });

      var maxFillVoxels = infinite ? 999999 : Math.max(0, availUnits * VOXELS_PER_UNIT + carvedCount);
      var addedCount = 0;
      var stopT = 1.0;
      var exhausted = false;

      for (var fi = 0; fi < fillOps.length; fi++) {
        var op = fillOps[fi];
        var crossesSolid = op.oldD < 0 && op.wantD >= 0;
        if (!infinite && crossesSolid && addedCount >= maxFillVoxels) {
          if (!exhausted) {
            exhausted = true;
            stopT = op.t;
          }
        }
        if (exhausted && op.t > stopT + 0.04) break;
        var blend = exhausted ? clamp(1.0 - (op.t - stopT) / 0.04, 0, 1) : 1.0;
        var appliedD = op.oldD + (op.wantD - op.oldD) * blend;
        if (op.oldD < 0 && appliedD >= 0) addedCount++;
        density[op.ii] = appliedD;
        if (appliedD >= -0.05) matGrid[op.ii] = MAT.BUILT;
      }

      if (carvedCount > 0 || addedCount > 0) {
        markRegionDirty(gx0, gy0, gz0, gx1, gy1, gz1);
      }

      var completedRatio = exhausted ? clamp(stopT, 0, 1) : 1.0;
      var netUnits = Math.floor(carvedCount / VOXELS_PER_UNIT) - Math.ceil(addedCount / VOXELS_PER_UNIT);
      return {
        carvedCount: carvedCount,
        addedCount: addedCount,
        goldCount: goldCount,
        netEarthDelta: netUnits,
        completedRatio: completedRatio,
        hitSandstoneHard: hitSandstoneHard,
        endReached: {
          x: ax + dx * completedRatio,
          y: ay + (by - ay) * completedRatio,
          z: az + dz * completedRatio,
        },
      };
    }

    // ==================== 3D CAVE-AWARE FLOOR, OCCLUSION & A* ROUTE QUERIES ====================
    function getFloorHeightAt(wx, wz, refY) {
      var topY = refY !== undefined ? Math.min(gridToWorldY(NY - 1), refY + 2.2) : gridToWorldY(NY - 1);
      var botY = refY !== undefined ? Math.max(ORIGIN_Y + 0.4, refY - 3.6) : ORIGIN_Y + 0.4;
      var step = 0.14;
      var prevD = sampleDensityWorld(wx, topY, wz);
      for (var y = topY - step; y >= botY; y -= step) {
        var d = sampleDensityWorld(wx, y, wz);
        if (prevD < 0 && d >= 0) {
          var t = prevD / (prevD - d);
          return y + step * (1 - t);
        }
        prevD = d;
      }
      return null;
    }

    function getTopSurfaceHeightAt(wx, wz) {
      return getFloorHeightAt(wx, wz);
    }

    function hasHeadroomAt(wx, floorY, wz, clearance) {
      var clr = clearance || 1.45;
      for (var dy = 0.52; dy <= clr; dy += 0.28) {
        if (sampleDensityWorld(wx, floorY + dy, wz) > 0.08) return false;
      }
      return true;
    }

    // Detects if target (excavator or mine-cart) is under a 3D cave roof or occluded from camera by a cliff wall
    function isOccludedOrInCave(camX, camY, camZ, tx, ty, tz) {
      var roofHits = 0;
      if (sampleDensityWorld(tx, ty + 1.55, tz) > 0.06) roofHits++;
      if (sampleDensityWorld(tx, ty + 2.35, tz) > 0.06) roofHits++;
      if (sampleDensityWorld(tx, ty + 3.15, tz) > 0.06) roofHits++;
      if (sampleDensityWorld(tx, ty + 3.95, tz) > 0.06) roofHits++;
      if (sampleDensityWorld(tx, ty + 4.75, tz) > 0.06) roofHits++;
      if (roofHits > 0) return 1.0;

      var focusY = ty + 0.85;
      var rx = camX - tx;
      var ry = camY - focusY;
      var rz = camZ - tz;
      var rLen = Math.hypot(rx, ry, rz) || 1;
      rx /= rLen; ry /= rLen; rz /= rLen;

      var rayHits = 0;
      for (var d = 1.15; d <= 6.8; d += 0.92) {
        if (d >= rLen - 1.0) break;
        if (sampleDensityWorld(tx + rx * d, focusY + ry * d, tz + rz * d) > 0.12) {
          rayHits++;
          if (rayHits >= 2) return 1.0;
        }
      }
      return rayHits === 1 ? 0.65 : 0.0;
    }

    function getSurfaceNormalWorld(wx, wy, wz) {
      var epsXZ = VOXEL * 0.45;
      var epsY = VOXEL_Y * 0.45;
      var nx = sampleDensityWorld(wx - epsXZ, wy, wz) - sampleDensityWorld(wx + epsXZ, wy, wz);
      var ny = sampleDensityWorld(wx, wy - epsY, wz) - sampleDensityWorld(wx, wy + epsY, wz);
      var nz = sampleDensityWorld(wx, wy, wz - epsXZ) - sampleDensityWorld(wx, wy, wz + epsXZ);
      var l = Math.hypot(nx, ny, nz) || 1;
      return { x: nx / l, y: ny / l, z: nz / l };
    }

    function getMaterialAtWorld(wx, wy, wz) {
      var gx = clamp(Math.round(worldToGridX(wx)), 0, NX);
      var gy = clamp(Math.round(worldToGridY(wy)), 0, NY);
      var gz = clamp(Math.round(worldToGridZ(wz)), 0, NZ);
      return getM(gx, gy, gz);
    }

    // Full 3D Multi-Layer Walkable Surface & Tunnel A* Pathfinder!
    // Supports straight tunnels, winding S-curve mountain switchbacks, coastal detours & bridges (< 8ms even at 8x!).
    function evaluateCartRoute(cartSpec) {
      if (!cartSpec) return { ok: false, points: [] };

      var colsW = NX + 1;
      var colsH = NZ + 1;
      var colHeads = new Int32Array(colsW * colsH);
      for (var ci = 0; ci < colHeads.length; ci++) colHeads[ci] = -1;

      var nodesX = [];
      var nodesY = [];
      var nodesZ = [];
      var nodesGX = [];
      var nodesGZ = [];
      var nodesNext = [];
      var nodesClear = [];

      // 1. Extract all 3D solid-to-air walkable floor layers (both outdoor plateaus & indoor cave tunnels!)
      for (var gz = 2; gz <= NZ - 2; gz++) {
        var wz = gridToWorldZ(gz);
        for (var gx = 2; gx <= NX - 2; gx++) {
          var wx = gridToWorldX(gx);
          var cKey = gx + colsW * gz;
          var lastFloorY = -999;
          for (var gy = 2; gy <= NY - 2; gy++) {
            var d0 = getD(gx, gy, gz);
            var d1 = getD(gx, gy + 1, gz);
            if (d0 >= 0 && d1 < 0) {
              var frac = d0 / (d0 - d1);
              var wy = gridToWorldY(gy + frac);
              if (wy < 0.08 || wy - lastFloorY < 0.85) continue;
              lastFloorY = wy;
              var clearHead = hasHeadroomAt(wx, wy, wz, 1.26);
              var nid = nodesY.length;
              nodesX.push(wx);
              nodesY.push(wy);
              nodesZ.push(wz);
              nodesGX.push(gx);
              nodesGZ.push(gz);
              nodesClear.push(clearHead ? 1 : 0);
              nodesNext.push(colHeads[cKey]);
              colHeads[cKey] = nid;
            }
          }
        }
      }

      var nCount = nodesY.length;
      if (nCount === 0) {
        return {
          ok: false,
          points: [{ x: cartSpec.startX, y: cartSpec.startY, z: cartSpec.z }],
          issue: { kind: "gap", x: cartSpec.startX, y: cartSpec.startY, z: cartSpec.z, msg: "起点附近还没有可通行的地面哦！" },
        };
      }

      function findNearestWalkable(tx, ty, tz, maxXZ, maxY) {
        var best = -1;
        var bestD = 1e9;
        for (var i = 0; i < nCount; i++) {
          if (!nodesClear[i]) continue;
          var dxz = Math.hypot(nodesX[i] - tx, nodesZ[i] - tz);
          var dy = Math.abs(nodesY[i] - ty);
          if (dxz <= maxXZ && dy <= maxY) {
            var sc = dxz + dy * 1.4;
            if (sc < bestD) {
              bestD = sc;
              best = i;
            }
          }
        }
        return best;
      }

      var snapXZ = Math.max(1.45, VOXEL * 2.8);
      var startId = findNearestWalkable(cartSpec.startX, cartSpec.startY, cartSpec.z, snapXZ, 0.95);
      var goalId = findNearestWalkable(cartSpec.endX, cartSpec.endY, cartSpec.z, snapXZ, 0.95);
      if (startId < 0) {
        return {
          ok: false,
          points: [{ x: cartSpec.startX, y: cartSpec.startY, z: cartSpec.z }],
          issue: { kind: "wall", x: cartSpec.startX + 0.8, y: cartSpec.startY, z: cartSpec.z, msg: "起点站门口被堵住啦！把站台前清出空间吧！" },
        };
      }

      var slopeScale = VOXEL / 0.52;
      // Compute slight edge-margin penalty so the cart centers itself safely away from drops/walls
      var edgePenalty = new Float32Array(nCount);
      var cardDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var ni = 0; ni < nCount; ni++) {
        if (!nodesClear[ni]) continue;
        var pen = 0;
        var ngx0 = nodesGX[ni], ngz0 = nodesGZ[ni], ny0 = nodesY[ni];
        for (var cd = 0; cd < 4; cd++) {
          var adjX = ngx0 + cardDirs[cd][0];
          var adjZ = ngz0 + cardDirs[cd][1];
          var hasSafeAdj = false;
          for (var p = colHeads[adjX + colsW * adjZ]; p !== -1; p = nodesNext[p]) {
            if (nodesClear[p] && Math.abs(nodesY[p] - ny0) <= 0.48 * slopeScale) {
              hasSafeAdj = true;
              break;
            }
          }
          if (!hasSafeAdj) pen += 0.14;
        }
        edgePenalty[ni] = pen;
      }

      // 2. Binary Min-Heap 8-Directional A* Search
      var gCost = new Float32Array(nCount);
      var fCost = new Float32Array(nCount);
      var parent = new Int32Array(nCount);
      var closed = new Uint8Array(nCount);
      for (var k = 0; k < nCount; k++) {
        gCost[k] = 1e9;
        fCost[k] = 1e9;
        parent[k] = -1;
      }

      var heap = [];
      function heapPush(id) {
        heap.push(id);
        var idxH = heap.length - 1;
        while (idxH > 0) {
          var par = (idxH - 1) >> 1;
          if (fCost[heap[par]] <= fCost[heap[idxH]]) break;
          var tmp = heap[par]; heap[par] = heap[idxH]; heap[idxH] = tmp;
          idxH = par;
        }
      }
      function heapPop() {
        var top = heap[0];
        var last = heap.pop();
        if (heap.length > 0) {
          heap[0] = last;
          var idxH = 0;
          var len = heap.length;
          while (true) {
            var l = idxH * 2 + 1, r = l + 1, sm = idxH;
            if (l < len && fCost[heap[l]] < fCost[heap[sm]]) sm = l;
            if (r < len && fCost[heap[r]] < fCost[heap[sm]]) sm = r;
            if (sm === idxH) break;
            var tmp = heap[idxH]; heap[idxH] = heap[sm]; heap[sm] = tmp;
            idxH = sm;
          }
        }
        return top;
      }

      function heuristic(id) {
        return Math.hypot(nodesX[id] - cartSpec.endX, nodesZ[id] - cartSpec.z) + Math.abs(nodesY[id] - cartSpec.endY) * 1.65;
      }

      gCost[startId] = 0;
      fCost[startId] = heuristic(startId);
      heapPush(startId);

      var maxCardStep = 0.45 * slopeScale;
      var maxDiagStep = 0.52 * slopeScale;
      var dirs8 = [
        [1, 0, VOXEL, maxCardStep],
        [-1, 0, VOXEL, maxCardStep],
        [0, 1, VOXEL, maxCardStep],
        [0, -1, VOXEL, maxCardStep],
        [1, 1, VOXEL * 1.4142, maxDiagStep],
        [1, -1, VOXEL * 1.4142, maxDiagStep],
        [-1, 1, VOXEL * 1.4142, maxDiagStep],
        [-1, -1, VOXEL * 1.4142, maxDiagStep],
      ];

      var goalSnapXZ = Math.max(0.78, VOXEL * 1.5);
      var reachedGoal = -1;
      var bestFrontier = startId;
      var bestFrontierDist = heuristic(startId);

      while (heap.length > 0) {
        var u = heapPop();
        if (closed[u]) continue;
        closed[u] = 1;

        var hDist = heuristic(u);
        if (hDist < bestFrontierDist) {
          bestFrontierDist = hDist;
          bestFrontier = u;
        }

        if (u === goalId || (Math.hypot(nodesX[u] - cartSpec.endX, nodesZ[u] - cartSpec.z) <= goalSnapXZ && Math.abs(nodesY[u] - cartSpec.endY) <= 0.62)) {
          reachedGoal = u;
          break;
        }

        var ugx = nodesGX[u];
        var ugz = nodesGZ[u];
        var uy = nodesY[u];

        for (var di = 0; di < 8; di++) {
          var dSpec = dirs8[di];
          var vgx = ugx + dSpec[0];
          var vgz = ugz + dSpec[1];
          if (vgx < 2 || vgx > NX - 2 || vgz < 2 || vgz > NZ - 2) continue;

          // Diagonal move requires both flanking cardinal cells not to be solid rock walls at wheel+cab height
          if (di >= 4) {
            var wxFlank1 = gridToWorldX(ugx + dSpec[0]);
            var wzFlank1 = gridToWorldZ(ugz);
            var wxFlank2 = gridToWorldX(ugx);
            var wzFlank2 = gridToWorldZ(ugz + dSpec[1]);
            if (sampleDensityWorld(wxFlank1, uy + 0.65, wzFlank1) > 0.12 ||
                sampleDensityWorld(wxFlank2, uy + 0.65, wzFlank2) > 0.12) {
              continue;
            }
          }

          for (var v = colHeads[vgx + colsW * vgz]; v !== -1; v = nodesNext[v]) {
            if (!nodesClear[v] || closed[v]) continue;
            var dyStep = Math.abs(nodesY[v] - uy);
            if (dyStep > dSpec[3]) continue;

            var stepCost = dSpec[2] * (1.0 + dyStep * 1.85) + edgePenalty[v] + Math.abs(nodesZ[v] - cartSpec.z) * 0.004;
            var candG = gCost[u] + stepCost;
            if (candG < gCost[v]) {
              gCost[v] = candG;
              fCost[v] = candG + heuristic(v);
              parent[v] = u;
              heapPush(v);
            }
          }
        }
      }

      function buildSmoothPath(endNodeId, includeExactGoal) {
        var raw = [];
        var cur = endNodeId;
        while (cur !== -1) {
          raw.push({ x: nodesX[cur], y: nodesY[cur], z: nodesZ[cur] });
          cur = parent[cur];
        }
        raw.reverse();
        raw[0] = { x: cartSpec.startX, y: cartSpec.startY, z: cartSpec.z };
        if (includeExactGoal) {
          raw.push({ x: cartSpec.endX, y: cartSpec.endY, z: cartSpec.z });
        }
        if (raw.length <= 2) return raw;

        // 2 passes of corner-rounding smoothing while keeping y pinned to true 3D floor surface
        var sm = raw;
        for (var pass = 0; pass < 2; pass++) {
          var next = [sm[0]];
          for (var i = 1; i < sm.length - 1; i++) {
            var mx = sm[i - 1].x * 0.25 + sm[i].x * 0.5 + sm[i + 1].x * 0.25;
            var my = sm[i - 1].y * 0.25 + sm[i].y * 0.5 + sm[i + 1].y * 0.25;
            var mz = sm[i - 1].z * 0.25 + sm[i].z * 0.5 + sm[i + 1].z * 0.25;
            var snappedY = getFloorHeightAt(mx, mz, my + 0.35);
            next.push({ x: mx, y: snappedY !== null ? snappedY : my, z: mz });
          }
          next.push(sm[sm.length - 1]);
          sm = next;
        }

        // Resample to uniform ~0.44m spacing so cart driving speed & wheel cadence are silky smooth
        var uni = [sm[0]];
        var stepLen = 0.44;
        var carry = 0;
        for (var s = 1; s < sm.length; s++) {
          var a = sm[s - 1], b = sm[s];
          var seg = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
          if (seg < 1e-4) continue;
          var distAlong = stepLen - carry;
          while (distAlong <= seg) {
            var t = distAlong / seg;
            uni.push({
              x: a.x + (b.x - a.x) * t,
              y: a.y + (b.y - a.y) * t,
              z: a.z + (b.z - a.z) * t,
            });
            distAlong += stepLen;
          }
          carry = seg - (distAlong - stepLen);
        }
        var tail = uni[uni.length - 1];
        var goalPt = sm[sm.length - 1];
        if (Math.hypot(tail.x - goalPt.x, tail.z - goalPt.z) > 0.08) {
          uni.push(goalPt);
        }
        return uni;
      }

      if (reachedGoal !== -1) {
        return {
          ok: true,
          points: buildSmoothPath(reachedGoal, true),
          issue: null,
        };
      }

      // 3. Partial path + smart kid-friendly diagnosis right at the frontier obstacle!
      var partialPts = buildSmoothPath(bestFrontier, false);
      var fx = nodesX[bestFrontier];
      var fy = nodesY[bestFrontier];
      var fz = nodesZ[bestFrontier];
      var toGoalX = cartSpec.endX - fx;
      var toGoalZ = cartSpec.z - fz;
      var toGoalLen = Math.hypot(toGoalX, toGoalZ) || 1;
      var probeX = fx + (toGoalX / toGoalLen) * 0.82;
      var probeZ = fz + (toGoalZ / toGoalLen) * 0.82;
      var probeFloor = getFloorHeightAt(probeX, probeZ, fy + 0.55);

      var kind = "wall";
      var issueY = fy + 0.5;
      var msg = "前面岩壁挡路啦！挖穿山洞、绕道开路，或用「🚜 推平」削出缓坡吧！";

      if (Math.hypot(cartSpec.endX - fx, cartSpec.z - fz) < 3.4 && cartSpec.endY - fy > 0.9) {
        kind = "height";
        issueY = cartSpec.endY;
        msg = "终点在高台上！切「🚜 推平」从草地按住拖向高台边缘修出盘山斜坡吧！";
      } else if (probeFloor === null || probeFloor < 0.05) {
        if (sampleDensityWorld(probeX, fy + 0.72, probeZ) > 0.08) {
          kind = "wall";
          issueY = fy + 0.75;
        } else {
          kind = "gap";
          issueY = fy;
          msg = "前面是深海湾！切「🚜 推平」或「🧱 堆筑」用岩土搭出 3D 陆桥吧！";
        }
      } else if (!hasHeadroomAt(probeX, probeFloor, probeZ, 1.26)) {
        kind = "ceiling";
        issueY = probeFloor + 1.05;
        msg = "山洞顶太矮卡住矿车啦！再把洞顶往上挖高一点！";
      } else if (fy - probeFloor > 0.62) {
        kind = "drop";
        issueY = fy;
        msg = "前面落差太陡啦！用「🚜 推平」拖出一条平缓斜坡吧！";
      } else if (probeFloor - fy > 0.52) {
        kind = "wall";
        issueY = probeFloor;
      }

      return {
        ok: false,
        points: partialPts,
        issue: { kind: kind, x: probeX, y: issueY, z: probeZ, msg: msg },
      };
    }

    function evaluateWaterFlow(waterGoal) {
      if (!waterGoal) return null;
      var waterY = typeof waterGoal.waterY === "number" ? waterGoal.waterY : 1.15;
      var gyWater = Math.round(worldToGridY(waterY));
      var cols = NX + 1;
      var visited = new Uint8Array(cols * (NZ + 1));
      var distGrid = new Int16Array(cols * (NZ + 1));
      var sx = clamp(Math.round(worldToGridX(waterGoal.spring.x)), 1, NX - 1);
      var sz = clamp(Math.round(worldToGridZ(waterGoal.spring.z)), 1, NZ - 1);
      var bx = clamp(Math.round(worldToGridX(waterGoal.basin.x)), 1, NX - 1);
      var bz = clamp(Math.round(worldToGridZ(waterGoal.basin.z)), 1, NZ - 1);

      var drainList = (waterGoal.drains && waterGoal.drains.length) ? waterGoal.drains : [waterGoal.drain];
      var drainGrid = [];
      for (var drI = 0; drI < drainList.length; drI++) {
        if (!drainList[drI]) continue;
        drainGrid.push({
          gx: clamp(Math.round(worldToGridX(drainList[drI].x)), 1, NX - 1),
          gz: clamp(Math.round(worldToGridZ(drainList[drI].z)), 1, NZ - 1),
        });
      }

      var bounds = waterGoal.bounds || { x0: -10.8, x1: 11.1, z0: -6.6, z1: 6.6 };
      var basinBox = waterGoal.basinBox || { x0: -3.4, x1: 4.1, z0: -3.4, z1: 3.4 };
      var basinTarget = waterGoal.basinTargetCells || 95;
      var wheel = waterGoal.wheel || null;
      var wheelReach = Math.max(1.85, VOXEL * 3.5);

      function isWaterPassable(x, z) {
        return getD(x, gyWater, z) < 0.08;
      }

      var queue = [sx, sz];
      var sKey = sx + cols * sz;
      visited[sKey] = 1;
      distGrid[sKey] = 0;
      var head = 0;
      var reachedBasin = false;
      var reachedDrain = false;
      var wheelSpinning = false;
      var basinCells = 0;
      var wetCells = [];
      var maxDist = 0;
      var frontX = waterGoal.spring.x;
      var frontZ = waterGoal.spring.z;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

      while (head < queue.length) {
        var cx = queue[head++];
        var cz = queue[head++];
        var cKey = cx + cols * cz;
        var cDist = distGrid[cKey];
        var wx = gridToWorldX(cx);
        var wz = gridToWorldZ(cz);

        // Keep water mesh strictly within the island gorge/basin envelope (avoid flooding open outer ocean!)
        var inIslandBox = wx >= bounds.x0 && wx <= bounds.x1 && wz >= bounds.z0 && wz <= bounds.z1;
        if (inIslandBox) {
          wetCells.push(cx, cz, cDist);
          if (cDist > maxDist) {
            maxDist = cDist;
            frontX = wx;
            frontZ = wz;
          }
          if (wx >= basinBox.x0 && wx <= basinBox.x1 && wz >= basinBox.z0 && wz <= basinBox.z1) {
            basinCells++;
          }
          if (wheel && Math.hypot(wx - wheel.x, wz - wheel.z) <= wheelReach) {
            wheelSpinning = true;
          }
        }

        if (Math.abs(cx - bx) <= 1 && Math.abs(cz - bz) <= 1) reachedBasin = true;
        for (var drJ = 0; drJ < drainGrid.length; drJ++) {
          if (Math.abs(cx - drainGrid[drJ].gx) <= 1 && Math.abs(cz - drainGrid[drJ].gz) <= 1) {
            reachedDrain = true;
          }
        }

        // Don't spread further out into open ocean beyond island cliffs
        if (!inIslandBox) continue;

        for (var i = 0; i < 4; i++) {
          var nx = cx + dirs[i][0];
          var nz = cz + dirs[i][1];
          if (nx < 1 || nx >= NX || nz < 1 || nz >= NZ) continue;
          var k = nx + cols * nz;
          if (visited[k]) continue;
          if (!isWaterPassable(nx, nz)) continue;
          visited[k] = 1;
          distGrid[k] = cDist + 1;
          queue.push(nx, nz);
        }
      }

      var status = "blocked";
      if (reachedBasin && !reachedDrain) status = "filled";
      else if (reachedBasin && reachedDrain) status = "leaking";
      var basinFillRatio = clamp(basinCells / basinTarget, 0, 1);

      return {
        status: status,
        reachedBasin: reachedBasin,
        reachedDrain: reachedDrain,
        wheelSpinning: wheelSpinning,
        basinFillRatio: basinFillRatio,
        wetCount: wetCells.length / 3,
        wetCells: wetCells,
        maxDist: maxDist,
        flowFront: { x: frontX, z: frontZ },
      };
    }

    // ==================== CHUNKED PAINTERLY SURFACE NETS MESHER ====================
    var CUBE_EDGES = [
      [0, 1], [1, 3], [3, 2], [2, 0],
      [4, 5], [5, 7], [7, 6], [6, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    var CORNER_OFF = [
      [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
      [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
    ];

    function pickCellMaterial(x, y, z) {
      var bestMat = MAT.TURF;
      var bestD = -99;
      var hasSubrock = false;
      var hasBuilt = false;
      for (var c = 0; c < 8; c++) {
        var cx = x + CORNER_OFF[c][0];
        var cy = y + CORNER_OFF[c][1];
        var cz = z + CORNER_OFF[c][2];
        var d = getD(cx, cy, cz);
        var m = getM(cx, cy, cz);
        if (m === MAT.GOLD && d > -0.2) return MAT.GOLD;
        if (m === MAT.BEDROCK && d > 0.15) return MAT.BEDROCK;
        if (m === MAT.SUBROCK && d > -0.05) hasSubrock = true;
        if (m === MAT.BUILT && d > 0.0) hasBuilt = true;
        if (d > bestD && m !== MAT.AIR) {
          bestD = d;
          bestMat = m;
        }
      }
      if (hasBuilt && bestMat !== MAT.SANDSTONE) return MAT.BUILT;
      if (hasSubrock && bestMat === MAT.TURF) return MAT.SUBROCK;
      return bestMat;
    }

    function isSunlitOpenAbove(gx, gy, gz) {
      var ix = clamp(Math.round(gx), 0, NX);
      var iz = clamp(Math.round(gz), 0, NZ);
      var iy0 = clamp(Math.ceil(gy + 0.65), 0, NY);
      var iy1 = Math.min(NY, iy0 + 5);
      for (var y = iy0; y <= iy1; y++) {
        if (getD(ix, y, iz) > 0.1) return false;
      }
      return true;
    }

    // Computes LINEAR-space vertex colors + grass/rim surface weights for the painterly gouache shader!
    function computeVertexAttributes(mat, wx, wy, wz, gx, gy, gz, nx, ny, nz) {
      // 1. Volumetric 3D Voxel Ambient Occlusion
      var occ = 0;
      var tx = Math.abs(ny) < 0.8 ? -nz : 0;
      var ty = Math.abs(ny) < 0.8 ? 0 : -nz;
      var tz = Math.abs(ny) < 0.8 ? nx : ny;
      var tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      var bx = ny * tz - nz * ty;
      var by = nz * tx - nx * tz;
      var bz = nx * ty - ny * tx;

      var probes = [
        [nx * 0.9, ny * 0.9, nz * 0.9],
        [nx * 0.75 + tx * 0.65, ny * 0.75 + ty * 0.65, nz * 0.75 + tz * 0.65],
        [nx * 0.75 - tx * 0.65, ny * 0.75 - ty * 0.65, nz * 0.75 - tz * 0.65],
        [nx * 0.75 + bx * 0.65, ny * 0.75 + by * 0.65, nz * 0.75 + bz * 0.65],
        [nx * 0.75 - bx * 0.65, ny * 0.75 - by * 0.65, nz * 0.75 - bz * 0.65],
      ];
      for (var p = 0; p < probes.length; p++) {
        var sd = sampleDensityWorld(
          wx + probes[p][0] * VOXEL,
          wy + probes[p][1] * VOXEL,
          wz + probes[p][2] * VOXEL
        );
        if (sd > -0.05) occ += clamp((sd + 0.05) * 0.9, 0, 1);
      }
      var aoStrength = mat === MAT.SUBROCK ? 0.155 : 0.13;
      var ao = clamp(1.0 - occ * aoStrength, mat === MAT.SUBROCK ? 0.38 : 0.46, 1.0);

      // 2. Painterly sRGB Palette (A Monster's Expedition warm marigold meadow + chiseled amber-ochre stone!)
      var blockVar = 0.5 * Math.sin(wx * 0.85 + wy * 1.1) * Math.cos(wz * 0.82 - wy * 0.9);
      var r = 0.74, g = 0.48, b = 0.20;
      var grassWeight = 0.0;

      if (mat === MAT.TURF) {
        if (ny > 0.58 && wy > 0.35 && isSunlitOpenAbove(gx, gy, gz)) {
          // Detect cliff-rim drop-off to paint crisp warm golden-ochre rocky border around every plateau & coastline!
          var rimStep = 0.74;
          var minRimD = Math.min(
            sampleDensityWorld(wx + rimStep, wy - 0.32, wz),
            sampleDensityWorld(wx - rimStep, wy - 0.32, wz),
            sampleDensityWorld(wx, wy - 0.32, wz + rimStep),
            sampleDensityWorld(wx, wy - 0.32, wz - rimStep)
          );
          var rimBlend = clamp((0.22 - minRimD) * 2.35, 0, 1);
          var slopeRim = clamp((0.77 - ny) * 4.6, 0, 1);
          rimBlend = Math.max(rimBlend, slopeRim);
          grassWeight = 1.0 - rimBlend;

          // Radiant sunlit golden-marigold & warm sage-olive base
          var patch = 0.5 + 0.5 * Math.sin(wx * 0.46 + Math.sin(wz * 0.36) * 0.8) * Math.cos(wz * 0.50);
          var grassR = 0.74 + patch * 0.17;
          var grassG = 0.68 + patch * 0.11;
          var grassB = 0.19 + patch * 0.04;

          // Crisp sunlit honey-ochre rock rim (#cc842f)
          var rimR = 0.80;
          var rimG = 0.52;
          var rimB = 0.19;

          r = grassR + (rimR - grassR) * rimBlend;
          g = grassG + (rimG - grassG) * rimBlend;
          b = grassB + (rimB - grassB) * rimBlend;
        } else {
          // Chiseled honey-ochre & warm sienna cliff slabs (darkened by seawater near waterline)
          var wetFade = clamp((wy + 0.25) / 0.92, 0, 1);
          r = (0.48 + wetFade * 0.27) + blockVar * 0.045;
          g = (0.30 + wetFade * 0.18) + blockVar * 0.032;
          b = (0.14 + wetFade * 0.05) + blockVar * 0.015;
        }
      } else if (mat === MAT.SUBROCK) {
        // Freshly excavated inner sandstone rock: bright warm ochre-biscuit fractured faces + deep crevice contrast!
        var upLift = clamp(ny, 0, 1) * 0.07;
        r = 0.78 + upLift + blockVar * 0.05;
        g = 0.51 + upLift * 0.8 + blockVar * 0.035;
        b = 0.22 + upLift * 0.5 + blockVar * 0.02;
      } else if (mat === MAT.SAND) {
        r = 0.89 + blockVar * 0.025;
        g = 0.75 + blockVar * 0.03;
        b = 0.39 + blockVar * 0.025;
      } else if (mat === MAT.SANDSTONE) {
        // Bold brick-terracotta hard canyon rock (#ad4329)
        r = 0.69 + blockVar * 0.055;
        g = 0.28 + blockVar * 0.04;
        b = 0.17 + blockVar * 0.025;
      } else if (mat === MAT.GOLD) {
        // Warm bronze-ochre ore matrix (laced with crisp golden mineral seams in fragment shader!)
        r = 0.78 + blockVar * 0.04;
        g = 0.54 + blockVar * 0.04;
        b = 0.20 + blockVar * 0.02;
        ao = Math.max(0.66, ao);
      } else if (mat === MAT.BEDROCK) {
        // Deep slate-viridian sea stone (#376866)
        r = 0.23 + blockVar * 0.035;
        g = 0.43 + blockVar * 0.045;
        b = 0.42 + blockVar * 0.04;
      } else if (mat === MAT.BUILT) {
        // Player-built compacted cobble-earth causeway: warm sandy-pebble top roadbed + biscuit-stone sides!
        if (ny > 0.58) {
          r = 0.85 + blockVar * 0.03;
          g = 0.68 + blockVar * 0.03;
          b = 0.39 + blockVar * 0.02;
        } else {
          r = 0.73 + blockVar * 0.04;
          g = 0.47 + blockVar * 0.035;
          b = 0.22 + blockVar * 0.02;
        }
      }

      // Cool viridian-umber shadow tint in crevices & caves (before sRGB -> Linear conversion!)
      var shadowMix = 1.0 - ao;
      var sr = clamp(r * ao + shadowMix * 0.07, 0, 1);
      var sg = clamp(g * ao + shadowMix * 0.13, 0, 1);
      var sb = clamp(b * ao + shadowMix * 0.13, 0, 1);

      return {
        r: srgbChannelToLinear(sr),
        g: srgbChannelToLinear(sg),
        b: srgbChannelToLinear(sb),
        grass: grassWeight,
        matNorm: mat / 8.0,
      };
    }

    // Fast 2-pass Chamfer Euclidean Distance Field from island coastline -> RGBA Uint8Array for live GLSL water shader!
    function computeShoreField(outRGBA) {
      if (shoreW !== NX + 1 || shoreH !== NZ + 1 || shoreDistBuf.length !== (NX + 1) * (NZ + 1)) {
        shoreW = NX + 1;
        shoreH = NZ + 1;
        shoreDistBuf = new Float32Array(shoreW * shoreH);
      }
      var INF = 999.0;
      var i, x, z;
      // Waterline is y = -0.25 -> gy = (-0.25 - (-1.6)) / 0.52 = 2.6 -> check gy = 3..6
      for (z = 0; z < shoreH; z++) {
        for (x = 0; x < shoreW; x++) {
          var isLand = false;
          for (var y = 3; y <= 6; y++) {
            if (density[idx(x, y, z)] >= -0.02) {
              isLand = true;
              break;
            }
          }
          shoreDistBuf[x + shoreW * z] = isLand ? 0.0 : INF;
        }
      }
      for (z = 0; z < shoreH; z++) {
        for (x = 0; x < shoreW; x++) {
          var k = x + shoreW * z;
          var v = shoreDistBuf[k];
          if (v === 0) continue;
          if (x > 0) v = Math.min(v, shoreDistBuf[k - 1] + 1.0);
          if (z > 0) v = Math.min(v, shoreDistBuf[k - shoreW] + 1.0);
          if (x > 0 && z > 0) v = Math.min(v, shoreDistBuf[k - shoreW - 1] + 1.414);
          if (x < shoreW - 1 && z > 0) v = Math.min(v, shoreDistBuf[k - shoreW + 1] + 1.414);
          shoreDistBuf[k] = v;
        }
      }
      for (z = shoreH - 1; z >= 0; z--) {
        for (x = shoreW - 1; x >= 0; x--) {
          var k2 = x + shoreW * z;
          var v2 = shoreDistBuf[k2];
          if (v2 === 0) continue;
          if (x < shoreW - 1) v2 = Math.min(v2, shoreDistBuf[k2 + 1] + 1.0);
          if (z < shoreH - 1) v2 = Math.min(v2, shoreDistBuf[k2 + shoreW] + 1.0);
          if (x < shoreW - 1 && z < shoreH - 1) v2 = Math.min(v2, shoreDistBuf[k2 + shoreW + 1] + 1.414);
          if (x > 0 && z < shoreH - 1) v2 = Math.min(v2, shoreDistBuf[k2 + shoreW - 1] + 1.414);
          shoreDistBuf[k2] = v2;
        }
      }
      // Normalize over ~5.72m in world space (11.0 voxels at 0.52m pitch) so coastal reef halo stays crisp on 1x-8x islands!
      var normVoxels = 5.72 / VOXEL;
      for (i = 0; i < shoreDistBuf.length; i++) {
        var norm = clamp(shoreDistBuf[i] / normVoxels, 0, 1);
        var byteVal = Math.round(norm * 255);
        outRGBA[i * 4] = byteVal;
        outRGBA[i * 4 + 1] = byteVal;
        outRGBA[i * 4 + 2] = byteVal;
        outRGBA[i * 4 + 3] = 255;
      }
      return outRGBA;
    }

    function buildChunkGeometry(cxIdx, cyIdx, czIdx) {
      var x0 = cxIdx * CX;
      var y0 = cyIdx * CY;
      var z0 = czIdx * CZ;
      var x1 = x0 + CX;
      var y1 = y0 + CY;
      var z1 = z0 + CZ;

      var hx0 = Math.max(0, x0 - 1);
      var hy0 = Math.max(0, y0 - 1);
      var hz0 = Math.max(0, z0 - 1);
      var hx1 = Math.min(NX - 1, x1);
      var hy1 = Math.min(NY - 1, y1);
      var hz1 = Math.min(NZ - 1, z1);

      var sx = hx1 - hx0 + 1;
      var sy = hy1 - hy0 + 1;
      var sz = hz1 - hz0 + 1;
      var cellVerts = new Array(sx * sy * sz);

      function cIndex(x, y, z) {
        return (x - hx0) + sx * ((z - hz0) + sz * (y - hy0));
      }

      for (var y = hy0; y <= hy1; y++) {
        for (var z = hz0; z <= hz1; z++) {
          for (var x = hx0; x <= hx1; x++) {
            var ds = [
              getD(x, y, z),
              getD(x + 1, y, z),
              getD(x, y + 1, z),
              getD(x + 1, y + 1, z),
              getD(x, y, z + 1),
              getD(x + 1, y, z + 1),
              getD(x, y + 1, z + 1),
              getD(x + 1, y + 1, z + 1),
            ];
            var mask = 0;
            for (var c = 0; c < 8; c++) {
              if (ds[c] >= 0) mask |= (1 << c);
            }
            if (mask === 0 || mask === 255) continue;

            var avgX = 0, avgY = 0, avgZ = 0, eCnt = 0;
            var bestGrad = -1, sharpX = 0.5, sharpY = 0.5, sharpZ = 0.5;
            for (var e = 0; e < 12; e++) {
              var a = CUBE_EDGES[e][0];
              var b = CUBE_EDGES[e][1];
              var da = ds[a];
              var db = ds[b];
              if ((da >= 0) === (db >= 0)) continue;
              var t = da / (da - db);
              var px = CORNER_OFF[a][0] + (CORNER_OFF[b][0] - CORNER_OFF[a][0]) * t;
              var py = CORNER_OFF[a][1] + (CORNER_OFF[b][1] - CORNER_OFF[a][1]) * t;
              var pz = CORNER_OFF[a][2] + (CORNER_OFF[b][2] - CORNER_OFF[a][2]) * t;
              avgX += px;
              avgY += py;
              avgZ += pz;
              eCnt++;
              var grad = Math.abs(da - db);
              if (grad > bestGrad) {
                bestGrad = grad;
                sharpX = px;
                sharpY = py;
                sharpZ = pz;
              }
            }
            if (eCnt === 0) continue;

            var mat = pickCellMaterial(x, y, z);
            var cellX = avgX / eCnt;
            var cellY = avgY / eCnt;
            var cellZ = avgZ / eCnt;
            // Feature-edge snap on rock cliffs & craters for crisp blocky stone facets (stays strictly inside unit cell!)
            if (mat !== MAT.TURF && mat !== MAT.SAND) {
              cellX = cellX * 0.76 + sharpX * 0.24;
              cellY = cellY * 0.76 + sharpY * 0.24;
              cellZ = cellZ * 0.76 + sharpZ * 0.24;
            }

            var gx = x + cellX;
            var gy = y + cellY;
            var gz = z + cellZ;
            var wx = gridToWorldX(gx);
            var wy = gridToWorldY(gy);
            var wz = gridToWorldZ(gz);

            var epsXZ = VOXEL * 0.48;
            var epsY = VOXEL_Y * 0.48;
            var gnx = sampleDensityWorld(wx - epsXZ, wy, wz) - sampleDensityWorld(wx + epsXZ, wy, wz);
            var gny = sampleDensityWorld(wx, wy - epsY, wz) - sampleDensityWorld(wx, wy + epsY, wz);
            var gnz = sampleDensityWorld(wx, wy, wz - epsXZ) - sampleDensityWorld(wx, wy, wz + epsXZ);
            var gl = Math.hypot(gnx, gny, gnz) || 1;
            gnx /= gl; gny /= gl; gnz /= gl;

            // Also sharpen cliff rim vertices on TURF walls when normal is steep
            if (mat === MAT.TURF && gny < 0.58) {
              gx = x + (cellX * 0.78 + sharpX * 0.22);
              gy = y + (cellY * 0.78 + sharpY * 0.22);
              gz = z + (cellZ * 0.78 + sharpZ * 0.22);
              wx = gridToWorldX(gx);
              wy = gridToWorldY(gy);
              wz = gridToWorldZ(gz);
            }

            var attr = computeVertexAttributes(mat, wx, wy, wz, gx, gy, gz, gnx, gny, gnz);

            cellVerts[cIndex(x, y, z)] = {
              x: wx, y: wy, z: wz,
              nx: gnx, ny: gny, nz: gnz,
              r: attr.r, g: attr.g, b: attr.b,
              grass: attr.grass,
              matNorm: attr.matNorm,
            };
          }
        }
      }

      var positions = [];
      var normals = [];
      var colors = [];
      var uvs = [];
      var matInfos = [];
      var uvScale = 0.36;

      function emitTri(va, vb, vc) {
        var ux = vb.x - va.x, uy = vb.y - va.y, uz = vb.z - va.z;
        var vx = vc.x - va.x, vy = vc.y - va.y, vz = vc.z - va.z;
        var fnx = uy * vz - uz * vy;
        var fny = uz * vx - ux * vz;
        var fnz = ux * vy - uy * vx;
        var fl = Math.hypot(fnx, fny, fnz);
        if (fl < 1e-6) return;
        fnx /= fl; fny /= fl; fnz /= fl;

        var anx = Math.abs(fnx), any = Math.abs(fny), anz = Math.abs(fnz);
        var proj = any >= anx && any >= anz ? 1 : anx >= anz ? 0 : 2;

        var verts = [va, vb, vc];
        var mGold = MAT.GOLD / 8.0;
        var mBuilt = MAT.BUILT / 8.0;
        var mHard = MAT.SANDSTONE / 8.0;
        var mSub = MAT.SUBROCK / 8.0;
        var triMatNorm = va.matNorm;
        if (Math.abs(va.matNorm - mGold) < 0.02 || Math.abs(vb.matNorm - mGold) < 0.02 || Math.abs(vc.matNorm - mGold) < 0.02) {
          triMatNorm = mGold;
        } else if (Math.abs(va.matNorm - mBuilt) < 0.02 || Math.abs(vb.matNorm - mBuilt) < 0.02 || Math.abs(vc.matNorm - mBuilt) < 0.02) {
          triMatNorm = mBuilt;
        } else if (Math.abs(va.matNorm - mHard) < 0.02 || Math.abs(vb.matNorm - mHard) < 0.02 || Math.abs(vc.matNorm - mHard) < 0.02) {
          triMatNorm = mHard;
        } else {
          var subCnt =
            (Math.abs(va.matNorm - mSub) < 0.02 ? 1 : 0) +
            (Math.abs(vb.matNorm - mSub) < 0.02 ? 1 : 0) +
            (Math.abs(vc.matNorm - mSub) < 0.02 ? 1 : 0);
          if (subCnt >= 2) triMatNorm = mSub;
        }
        for (var k = 0; k < 3; k++) {
          var v = verts[k];
          positions.push(v.x, v.y, v.z);
          // Silky smooth normals on golden grass meadow tops (92%); razor-crisp chiseled stone planes on cliffs & craters (96% face)!
          var smoothW = v.grass > 0.35 ? 0.92 : 0.04;
          var faceW = 1.0 - smoothW;
          var bnx = v.nx * smoothW + fnx * faceW;
          var bny = v.ny * smoothW + fny * faceW;
          var bnz = v.nz * smoothW + fnz * faceW;
          var bl = Math.hypot(bnx, bny, bnz) || 1;
          normals.push(bnx / bl, bny / bl, bnz / bl);
          colors.push(v.r, v.g, v.b);
          matInfos.push(v.grass, triMatNorm);
          if (proj === 1) uvs.push(v.x * uvScale, v.z * uvScale);
          else if (proj === 0) uvs.push(v.z * uvScale, v.y * uvScale);
          else uvs.push(v.x * uvScale, v.y * uvScale);
        }
      }

      function emitQuad(va, vb, vc, vd, flip) {
        if (!va || !vb || !vc || !vd) return;
        if (!flip) {
          emitTri(va, vb, vc);
          emitTri(va, vc, vd);
        } else {
          emitTri(va, vd, vc);
          emitTri(va, vc, vb);
        }
      }

      var exEnd = Math.min(NX - 1, x1 - 1);
      var eyEnd = Math.min(NY - 1, y1 - 1);
      var ezEnd = Math.min(NZ - 1, z1 - 1);

      for (var y2 = y0; y2 <= eyEnd; y2++) {
        for (var z2 = z0; z2 <= ezEnd; z2++) {
          for (var x2 = x0; x2 <= exEnd; x2++) {
            var d0 = getD(x2, y2, z2) >= 0;

            if (y2 > 0 && z2 > 0) {
              var dxPos = getD(x2 + 1, y2, z2) >= 0;
              if (d0 !== dxPos) {
                emitQuad(
                  cellVerts[cIndex(x2, y2 - 1, z2 - 1)],
                  cellVerts[cIndex(x2, y2, z2 - 1)],
                  cellVerts[cIndex(x2, y2, z2)],
                  cellVerts[cIndex(x2, y2 - 1, z2)],
                  !d0
                );
              }
            }

            if (x2 > 0 && z2 > 0) {
              var dyPos = getD(x2, y2 + 1, z2) >= 0;
              if (d0 !== dyPos) {
                emitQuad(
                  cellVerts[cIndex(x2 - 1, y2, z2 - 1)],
                  cellVerts[cIndex(x2 - 1, y2, z2)],
                  cellVerts[cIndex(x2, y2, z2)],
                  cellVerts[cIndex(x2, y2, z2 - 1)],
                  !d0
                );
              }
            }

            if (x2 > 0 && y2 > 0) {
              var dzPos = getD(x2, y2, z2 + 1) >= 0;
              if (d0 !== dzPos) {
                emitQuad(
                  cellVerts[cIndex(x2 - 1, y2 - 1, z2)],
                  cellVerts[cIndex(x2, y2 - 1, z2)],
                  cellVerts[cIndex(x2, y2, z2)],
                  cellVerts[cIndex(x2 - 1, y2, z2)],
                  !d0
                );
              }
            }
          }
        }
      }

      if (positions.length === 0) return null;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute("aMatInfo", new THREE.Float32BufferAttribute(matInfos, 2));
      return geo;
    }

    function snapshot() {
      return {
        density: new Float32Array(density),
        matGrid: new Uint8Array(matGrid),
      };
    }

    function restore(snap) {
      density.set(snap.density);
      matGrid.set(snap.matGrid);
      markAllDirty();
    }

    // Compact RLE-compressed 3D Voxel Blueprint serializer (~12-20KB base64, localStorage & iOS 12 safe!)
    function serializeStateRLE() {
      var len = density.length;
      var out = [];
      var i = 0;
      while (i < len) {
        var qd = clamp(Math.round(density[i] * 100) + 100, 0, 200);
        var mt = matGrid[i] & 15;
        var run = 1;
        while (i + run < len && run < 255) {
          var qd2 = clamp(Math.round(density[i + run] * 100) + 100, 0, 200);
          var mt2 = matGrid[i + run] & 15;
          if (qd2 !== qd || mt2 !== mt) break;
          run++;
        }
        out.push(run, qd, mt);
        i += run;
      }
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      var b64 = "";
      for (var j = 0; j < out.length; j += 3) {
        var b0 = out[j];
        var b1 = j + 1 < out.length ? out[j + 1] : 0;
        var b2 = j + 2 < out.length ? out[j + 2] : 0;
        var trip = (b0 << 16) | (b1 << 8) | b2;
        b64 += chars[(trip >> 18) & 63];
        b64 += chars[(trip >> 12) & 63];
        b64 += j + 1 < out.length ? chars[(trip >> 6) & 63] : "=";
        b64 += j + 2 < out.length ? chars[trip & 63] : "=";
      }
      return b64;
    }

    function deserializeStateRLE(b64) {
      if (typeof b64 !== "string" || b64.length < 4) return false;
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      var rev = new Int16Array(128);
      for (var r = 0; r < 128; r++) rev[r] = -1;
      for (var c = 0; c < chars.length; c++) rev[chars.charCodeAt(c)] = c;

      var bytes = [];
      for (var j = 0; j < b64.length; j += 4) {
        var c0 = rev[b64.charCodeAt(j) & 127];
        var c1 = rev[b64.charCodeAt(j + 1) & 127];
        var c2 = b64.charAt(j + 2) === "=" ? -2 : rev[b64.charCodeAt(j + 2) & 127];
        var c3 = b64.charAt(j + 3) === "=" ? -2 : rev[b64.charCodeAt(j + 3) & 127];
        if (c0 < 0 || c1 < 0) return false;
        var trip = (c0 << 18) | (c1 << 12) | ((c2 > 0 ? c2 : 0) << 6) | (c3 > 0 ? c3 : 0);
        bytes.push((trip >> 16) & 255);
        if (c2 >= 0) bytes.push((trip >> 8) & 255);
        if (c3 >= 0) bytes.push(trip & 255);
      }

      var pos = 0;
      var len = density.length;
      for (var k = 0; k + 2 < bytes.length && pos < len; k += 3) {
        var run = bytes[k];
        var dVal = (bytes[k + 1] - 100) / 100;
        var mVal = bytes[k + 2];
        var end = Math.min(len, pos + run);
        while (pos < end) {
          density[pos] = dVal;
          matGrid[pos] = mVal;
          pos++;
        }
      }
      if (pos < len * 0.95) return false;
      markAllDirty();
      return true;
    }

    // Procedural Random Sandbox Archipelago Sculptor (infinite replayable 3D islands!)
    function generateRandomSandbox(seed) {
      configureGrid(null, 1.0);
      var s = ((seed || Math.floor(Math.random() * 99999)) >>> 0) || 1337;
      function rnd() {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      }
      clearAir();
      fillBox(0, 0, 0, NX, 6, NZ, MAT.TURF);
      fillBox(0, 0, 0, NX, 2, NZ, MAT.BEDROCK);
      carveIslandRim(12.8, 9.2, 1.5 + rnd() * 20);

      // 3-4 varied scenic peaks & sandstone arches
      var peakCount = 3 + Math.floor(rnd() * 2);
      for (var p = 0; p < peakCount; p++) {
        var px = -6.8 + (p / Math.max(1, peakCount - 1)) * 13.6 + (rnd() - 0.5) * 1.8;
        var pz = -3.8 + rnd() * 5.2;
        if (Math.hypot(px, pz - 5.0) < 3.2) pz -= 3.2;
        var matChoice = rnd() < 0.28 ? MAT.SANDSTONE : (rnd() < 0.35 ? MAT.SAND : MAT.TURF);
        addEllipsoid(px, 2.7 + rnd() * 1.3, pz, 2.3 + rnd() * 1.3, 2.3 + rnd() * 1.4, 2.3 + rnd() * 1.3, matChoice);
        if (rnd() < 0.72) {
          paintMaterialSphere(px + (rnd() - 0.5) * 1.2, 2.5 + rnd() * 0.9, pz + 1.4, 1.35 + rnd() * 0.45, MAT.GOLD);
        }
      }

      // Signature dramatic carved natural stone arch across north ridge
      var archX = (rnd() - 0.5) * 4.5;
      addEllipsoid(archX, 4.3, -3.2, 3.8, 2.2, 2.5, rnd() < 0.5 ? MAT.SANDSTONE : MAT.TURF);
      carveSphere(archX, 2.1, -3.2, 2.35, 3);

      // Coastal inlet lagoon on random east/west half
      var lagX = rnd() < 0.5 ? 2.4 + rnd() * 2.4 : -5.4 + rnd() * 2.0;
      carveBox(lagX, -0.5, -2.4, lagX + 2.8, 3.8, 2.8);

      flattenPad(-10.6, 0.0, 2.2, 1.52, MAT.TURF);
      flattenPad(10.4, 0.0, 2.2, 1.52, MAT.TURF);
      flattenPad(0.0, 5.0, 2.2, 1.52, MAT.TURF);
      sealPristineTopsoil();
      markAllDirty();
      return s;
    }

    // Keep MAT.TURF strictly as a 1-voxel pristine topsoil skin; convert deep hill/cliff cores to MAT.SUBROCK!
    function sealPristineTopsoil() {
      for (var z = 1; z < NZ; z++) {
        for (var x = 1; x < NX; x++) {
          for (var y = 2; y < NY - 2; y++) {
            var ii = idx(x, y, z);
            if (matGrid[ii] === MAT.TURF && density[ii] >= 0) {
              if (getD(x, y + 1, z) >= 0.12 && getD(x, y + 2, z) >= 0.0) {
                matGrid[ii] = MAT.SUBROCK;
              }
            }
          }
        }
      }
    }

    function loadIsland(island) {
      configureGrid(island ? island.grid : null, island ? island.areaScale : 1.0);
      clearAir();
      if (island && typeof island.build === "function") {
        island.build(api);
      }
      sealPristineTopsoil();
      markAllDirty();
    }

    api = {
      nx: NX,
      ny: NY,
      nz: NZ,
      cx: CX,
      cy: CY,
      cz: CZ,
      chunksX: CHUNKS_X,
      chunksY: CHUNKS_Y,
      chunksZ: CHUNKS_Z,
      voxel: VOXEL,
      voxelY: VOXEL_Y,
      originX: ORIGIN_X,
      originY: ORIGIN_Y,
      originZ: ORIGIN_Z,
      areaScale: areaScale,
      density: density,
      matGrid: matGrid,
      dirtyChunks: dirtyChunks,
      configureGrid: configureGrid,
      worldToGridX: worldToGridX,
      worldToGridY: worldToGridY,
      worldToGridZ: worldToGridZ,
      gridToWorldX: gridToWorldX,
      gridToWorldY: gridToWorldY,
      gridToWorldZ: gridToWorldZ,
      clearAir: clearAir,
      loadIsland: loadIsland,
      generateRandomSandbox: generateRandomSandbox,
      markAllDirty: markAllDirty,
      getD: getD,
      getM: getM,
      sampleDensityWorld: sampleDensityWorld,
      getSurfaceNormalWorld: getSurfaceNormalWorld,
      getMaterialAtWorld: getMaterialAtWorld,
      fillBox: fillBox,
      fillWorldBox: fillWorldBox,
      carveIslandRim: carveIslandRim,
      addEllipsoid: addEllipsoid,
      paintMaterialSphere: paintMaterialSphere,
      carveBox: carveBox,
      flattenPad: flattenPad,
      carveSphere: carveSphere,
      buildSphere: buildSphere,
      gradeRamp: gradeRamp,
      getFloorHeightAt: getFloorHeightAt,
      getTopSurfaceHeightAt: getTopSurfaceHeightAt,
      hasHeadroomAt: hasHeadroomAt,
      isOccludedOrInCave: isOccludedOrInCave,
      evaluateCartRoute: evaluateCartRoute,
      evaluateWaterFlow: evaluateWaterFlow,
      computeShoreField: computeShoreField,
      buildChunkGeometry: buildChunkGeometry,
      snapshot: snapshot,
      restore: restore,
      serializeStateRLE: serializeStateRLE,
      deserializeStateRLE: deserializeStateRLE,
    };
    syncApiMeta();
    return api;
  }

  // Helper to build a genuine sculpted Surface-Nets miniature neighboring islet (no cheap octagon cylinders!)
  function buildDecorativeIsletGeometry(rx, rz, seed) {
    var nx = 20, ny = 8, nz = 16, vox = 0.52;
    var ox = -nx * vox * 0.5, oy = -1.1, oz = -nz * vox * 0.5;
    var dens = new Float32Array((nx + 1) * (ny + 1) * (nz + 1));
    function dIdx(x, y, z) { return x + (nx + 1) * (z + (nz + 1) * y); }
    for (var y = 0; y <= ny; y++) {
      var wy = oy + y * vox;
      var shelf = wy < 0.35 ? 0.09 : 0.0;
      for (var z = 0; z <= nz; z++) {
        var wz = oz + z * vox;
        for (var x = 0; x <= nx; x++) {
          var wx = ox + x * vox;
          var ex = wx / rx, ez = wz / rz;
          var rad = Math.pow(Math.pow(Math.abs(ex), 2.7) + Math.pow(Math.abs(ez), 2.7), 1 / 2.7);
          var ang = Math.atan2(ez, ex);
          var sec = Math.floor((ang + Math.PI) * 3.1 + seed);
          var blk = ((Math.sin(sec * 12.9898 + seed) * 43758.5453) % 1) * 0.065;
          var wob = blk + 0.08 * Math.sin(wx * 0.8 + seed) * Math.cos(wz * 0.75 - seed) - shelf;
          var topD = (1.18 - wy) / vox;
          var botD = (wy - (-0.85)) / vox;
          var sideD = (0.92 - (rad + wob)) * 5.8;
          dens[dIdx(x, y, z)] = clamp(Math.min(topD, botD, sideD), -1, 1);
        }
      }
    }
    function gD(x, y, z) {
      if (x < 0 || x > nx || y < 0 || y > ny || z < 0 || z > nz) return -1;
      return dens[dIdx(x, y, z)];
    }
    var C_EDGES = [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]];
    var C_OFF = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    var verts = new Array(nx * ny * nz);
    function cI(x, y, z) { return x + nx * (z + nz * y); }
    for (var cy = 0; cy < ny; cy++) {
      for (var cz = 0; cz < nz; cz++) {
        for (var cx = 0; cx < nx; cx++) {
          var ds = [], m = 0;
          for (var c = 0; c < 8; c++) {
            var d = gD(cx + C_OFF[c][0], cy + C_OFF[c][1], cz + C_OFF[c][2]);
            ds.push(d);
            if (d >= 0) m |= (1 << c);
          }
          if (m === 0 || m === 255) continue;
          var ax = 0, ay = 0, az = 0, cnt = 0;
          for (var e = 0; e < 12; e++) {
            var ea = C_EDGES[e][0], eb = C_EDGES[e][1];
            if ((ds[ea] >= 0) === (ds[eb] >= 0)) continue;
            var t = ds[ea] / (ds[ea] - ds[eb]);
            ax += C_OFF[ea][0] + (C_OFF[eb][0] - C_OFF[ea][0]) * t;
            ay += C_OFF[ea][1] + (C_OFF[eb][1] - C_OFF[ea][1]) * t;
            az += C_OFF[ea][2] + (C_OFF[eb][2] - C_OFF[ea][2]) * t;
            cnt++;
          }
          var wx2 = ox + (cx + ax / cnt) * vox;
          var wy2 = oy + (cy + ay / cnt) * vox;
          var wz2 = oz + (cz + az / cnt) * vox;
          var gnx = gD(cx - 1, cy, cz) - gD(cx + 1, cy, cz);
          var gny = gD(cx, cy - 1, cz) - gD(cx, cy + 1, cz);
          var gnz = gD(cx, cy, cz - 1) - gD(cx, cy, cz + 1);
          var gl = Math.hypot(gnx, gny, gnz) || 1;
          gnx /= gl; gny /= gl; gnz /= gl;
          var isGrass = gny > 0.62 && wy2 > 0.72 ? 1.0 : 0.0;
          var rimT = isGrass > 0.5 ? clamp((Math.hypot(wx2 / rx, wz2 / rz) - 0.64) * 4.5, 0, 1) : 1.0;
          var sr = isGrass > 0.5 ? (0.78 + 0.02 * rimT) : 0.69;
          var sg = isGrass > 0.5 ? (0.70 - 0.20 * rimT) : 0.44;
          var sb = isGrass > 0.5 ? (0.20 - 0.02 * rimT) : 0.17;
          verts[cI(cx, cy, cz)] = {
            x: wx2, y: wy2, z: wz2, nx: gnx, ny: gny, nz: gnz,
            r: srgbChannelToLinear(sr), g: srgbChannelToLinear(sg), b: srgbChannelToLinear(sb),
            grass: isGrass * (1.0 - rimT),
          };
        }
      }
    }
    var pos = [], nrm = [], col = [], uvs = [], mi = [];
    function tri(a, b, c) {
      var ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
      var vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
      var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      var fl = Math.hypot(fx, fy, fz);
      if (fl < 1e-6) return;
      fx /= fl; fy /= fl; fz /= fl;
      var vs = [a, b, c];
      for (var k = 0; k < 3; k++) {
        var v = vs[k];
        pos.push(v.x, v.y, v.z);
        var sw = v.grass > 0.35 ? 0.88 : 0.06;
        var bx = v.nx * sw + fx * (1 - sw), by = v.ny * sw + fy * (1 - sw), bz = v.nz * sw + fz * (1 - sw);
        var bl = Math.hypot(bx, by, bz) || 1;
        nrm.push(bx / bl, by / bl, bz / bl);
        col.push(v.r, v.g, v.b);
        uvs.push(v.x * 0.36, v.z * 0.36);
        mi.push(v.grass, 1 / 8);
      }
    }
    function quad(a, b, c, d, flip) {
      if (!a || !b || !c || !d) return;
      if (!flip) { tri(a, b, c); tri(a, c, d); } else { tri(a, d, c); tri(a, c, b); }
    }
    for (var y2 = 1; y2 < ny; y2++) {
      for (var z2 = 1; z2 < nz; z2++) {
        for (var x2 = 1; x2 < nx; x2++) {
          var d0 = gD(x2, y2, z2) >= 0;
          if (d0 !== (gD(x2 + 1, y2, z2) >= 0)) quad(verts[cI(x2, y2-1, z2-1)], verts[cI(x2, y2, z2-1)], verts[cI(x2, y2, z2)], verts[cI(x2, y2-1, z2)], !d0);
          if (d0 !== (gD(x2, y2 + 1, z2) >= 0)) quad(verts[cI(x2-1, y2, z2-1)], verts[cI(x2-1, y2, z2)], verts[cI(x2, y2, z2)], verts[cI(x2, y2, z2-1)], !d0);
          if (d0 !== (gD(x2, y2, z2 + 1) >= 0)) quad(verts[cI(x2-1, y2-1, z2)], verts[cI(x2, y2-1, z2)], verts[cI(x2, y2, z2)], verts[cI(x2-1, y2, z2)], !d0);
        }
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setAttribute("aMatInfo", new THREE.Float32BufferAttribute(mi, 2));
    return g;
  }

  function getIslandById(id) {
    for (var i = 0; i < ISLANDS.length; i++) {
      if (ISLANDS[i].id === id) return ISLANDS[i];
    }
    return ISLANDS[0];
  }

  function getFossilsForIsland(islandId) {
    var out = [];
    for (var i = 0; i < FOSSIL_CATALOG.length; i++) {
      if (FOSSIL_CATALOG[i].islandId === islandId) out.push(FOSSIL_CATALOG[i]);
    }
    return out;
  }

  return {
    NX: NX,
    NY: NY,
    NZ: NZ,
    CX: CX,
    CY: CY,
    CZ: CZ,
    CHUNKS_X: CHUNKS_X,
    CHUNKS_Y: CHUNKS_Y,
    CHUNKS_Z: CHUNKS_Z,
    VOXEL: VOXEL,
    ORIGIN_X: ORIGIN_X,
    ORIGIN_Y: ORIGIN_Y,
    ORIGIN_Z: ORIGIN_Z,
    MAT: MAT,
    ISLANDS: ISLANDS,
    FOSSIL_CATALOG: FOSSIL_CATALOG,
    getIslandById: getIslandById,
    getFossilsForIsland: getFossilsForIsland,
    createVoxelVolume: createVoxelVolume,
    buildDecorativeIsletGeometry: buildDecorativeIsletGeometry,
  };
});
