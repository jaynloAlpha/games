(function (root) {
  "use strict";

  var SPECIES = {
    fawn: {
      id: "fawn",
      order: 1,
      modelName: "Fawn",
      trackName: "TrackFawn",
      name: "小梅花鹿",
      pinyin: "xiǎo méi huā lù",
      enName: "Spotted Fawn",
      trackTitle: "双瓣尖蹄印",
      clueShort: "两瓣尖尖小蹄印",
      hideType: "rock",
      hideHint: "背风的灰岩壁与雪松后",
      actionLabel: "轻唤小鹿",
      stride: 0.72,
      gait: "alternating",
      lateral: 0.08,
      scale: 1.06,
      soundType: "fawn",
      accentColor: "#c97d42",
      fact: "小梅花鹿踩在雪地上会留下两瓣像瓜子一样尖尖的分趾蹄印。冬天它会换上厚实的褐毛，躲在背风的山岩和松树后避寒。",
      gaitTip: "步幅轻盈均匀，左右交替成优雅的弧线。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="25" cy="34" rx="7.5" ry="19" transform="rotate(-8 25 34)" fill="#7a93ad" opacity="0.55"/>' +
        '<ellipse cx="41" cy="34" rx="7.5" ry="19" transform="rotate(8 41 34)" fill="#7a93ad" opacity="0.55"/>' +
        '<path d="M24 14 C17 20 16 37 22 48 C25 48 27 38 27 16 Z" fill="#182028"/>' +
        '<path d="M40 14 C47 20 48 37 42 48 C39 48 37 38 37 16 Z" fill="#182028"/>' +
        "</svg>",
    },
    fox: {
      id: "fox",
      order: 2,
      modelName: "RedFox",
      trackName: "TrackFox",
      name: "红毛赤狐",
      pinyin: "hóng máo chì hú",
      enName: "Red Fox",
      trackTitle: "一字梅花爪印",
      clueShort: "排成直线的梅花印",
      hideType: "log",
      hideHint: "覆雪的空心倒木旁",
      actionLabel: "呼唤小狐狸",
      stride: 0.64,
      gait: "single_line",
      lateral: 0.02,
      scale: 1.12,
      soundType: "fox",
      accentColor: "#df5e26",
      fact: "赤狐在厚雪里走路非常省力，后脚会精准踩在前脚留下的脚印里，留下一串像用尺子量过一样笔直的四趾梅花印！",
      gaitTip: "四个椭圆趾垫围着掌心，脚印几乎排成笔直一条线。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="33" cy="36" r="19" fill="#7a93ad" opacity="0.42"/>' +
        '<ellipse cx="32" cy="43" rx="9.5" ry="7.2" fill="#182028"/>' +
        '<ellipse cx="25" cy="23" rx="4.6" ry="7.2" transform="rotate(-10 25 23)" fill="#182028"/>' +
        '<ellipse cx="39" cy="23" rx="4.6" ry="7.2" transform="rotate(10 39 23)" fill="#182028"/>' +
        '<ellipse cx="16" cy="33" rx="4.4" ry="6.8" transform="rotate(-26 16 33)" fill="#182028"/>' +
        '<ellipse cx="48" cy="33" rx="4.4" ry="6.8" transform="rotate(26 48 33)" fill="#182028"/>' +
        "</svg>",
    },
    hare: {
      id: "hare",
      order: 3,
      modelName: "SnowHare",
      trackName: "TrackHare",
      name: "白雪兔",
      pinyin: "bái xuě tù",
      enName: "Snowshoe Hare",
      trackTitle: "Y 字大脚跳跳印",
      clueShort: "前二大、后二小跳跳印",
      hideType: "mound",
      hideHint: "微微起伏的圆雪包下",
      actionLabel: "拨开浮雪",
      stride: 0.92,
      gait: "bound",
      lateral: 0.0,
      scale: 1.14,
      soundType: "hare",
      accentColor: "#8ca3ba",
      fact: "白雪兔冬天浑身雪白，只有长耳朵尖带一点黑墨色。它跳跃时，两只宽大的后脚会越过前爪落在最前面，踩出有趣的 Y 字脚印！",
      gaitTip: "前面并排两个长长的大后脚印，后面跟着一前一后两个小前爪印。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="22" cy="23" rx="7" ry="13.5" transform="rotate(-8 22 23)" fill="#7a93ad" opacity="0.5"/>' +
        '<ellipse cx="44" cy="23" rx="7" ry="13.5" transform="rotate(8 44 23)" fill="#7a93ad" opacity="0.5"/>' +
        '<ellipse cx="21" cy="22" rx="5.2" ry="11.5" transform="rotate(-8 21 22)" fill="#182028"/>' +
        '<ellipse cx="43" cy="22" rx="5.2" ry="11.5" transform="rotate(8 43 22)" fill="#182028"/>' +
        '<circle cx="31" cy="41" r="4.6" fill="#182028"/>' +
        '<circle cx="33" cy="53" r="4.4" fill="#182028"/>' +
        "</svg>",
    },
    squirrel: {
      id: "squirrel",
      order: 4,
      modelName: "RedSquirrel",
      trackName: "TrackSquirrel",
      name: "欧亚红松鼠",
      pinyin: "ōu yà hóng sōng shǔ",
      enName: "Red Squirrel",
      trackTitle: "并排四爪抱果印",
      clueShort: "四颗小爪印配松果",
      hideType: "pine",
      hideHint: "挂满厚雪的大松树枝上",
      actionLabel: "摇晃雪松",
      stride: 0.62,
      gait: "paired",
      lateral: 0.0,
      scale: 1.18,
      soundType: "squirrel",
      accentColor: "#b84a24",
      fact: "冬天红松鼠的耳朵尖会长出神气的小毛簇！它在树与树之间蹦跳找埋藏的松果，四个小爪印总是像小方框一样整齐并排，最后突然在树干下消失。",
      gaitTip: "四个精致小爪印成对并排，脚印尽头常常停在大松树下。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<rect x="14" y="15" width="36" height="34" rx="14" fill="#7a93ad" opacity="0.38"/>' +
        '<ellipse cx="21" cy="24" rx="4.5" ry="8.5" transform="rotate(-10 21 24)" fill="#182028"/>' +
        '<ellipse cx="43" cy="24" rx="4.5" ry="8.5" transform="rotate(10 43 24)" fill="#182028"/>' +
        '<ellipse cx="26" cy="41" rx="4.2" ry="5.8" fill="#182028"/>' +
        '<ellipse cx="38" cy="41" rx="4.2" ry="5.8" fill="#182028"/>' +
        "</svg>",
    },
    boar: {
      id: "boar",
      order: 5,
      modelName: "LittleBoar",
      trackName: "TrackBoar",
      name: "小野猪崽",
      pinyin: "xiǎo yě zhū zǎi",
      enName: "Striped Boarlet",
      trackTitle: "四点悬蹄拱雪印",
      clueShort: "圆双蹄加两侧小墨点",
      hideType: "mound_root",
      hideHint: "拱开浮雪的厚雪垄边",
      actionLabel: "推开厚雪",
      stride: 0.56,
      gait: "alternating",
      lateral: 0.09,
      scale: 1.10,
      soundType: "boar",
      accentColor: "#7c5338",
      fact: "小野猪背上有浅色瓜皮条纹。它和梅花鹿虽然都是分瓣蹄，但小野猪踩进软雪时，脚后跟两侧的『悬蹄』也会印在雪上，多出两个可爱的小圆点！",
      gaitTip: "宽圆的两瓣主蹄印后方两侧，多出两颗向外展开的小悬蹄墨点。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="33" cy="34" r="20" fill="#7a93ad" opacity="0.42"/>' +
        '<path d="M25 15 C18 20 18 33 24 40 C27 40 29 32 29 17 Z" fill="#182028"/>' +
        '<path d="M39 15 C46 20 46 33 40 40 C37 40 35 32 35 17 Z" fill="#182028"/>' +
        '<circle cx="15" cy="46" r="4.3" fill="#182028"/>' +
        '<circle cx="49" cy="46" r="4.3" fill="#182028"/>' +
        "</svg>",
    },
    bird: {
      id: "bird",
      order: 6,
      modelName: "SnowPtarmigan",
      trackName: "TrackBird",
      name: "冬羽雪松鸡",
      pinyin: "dōng yǔ xuě sōng jī",
      enName: "Willow Ptarmigan",
      trackTitle: "三趾竹叶杈印",
      clueShort: "像小树杈的三趾竹叶印",
      hideType: "stump",
      hideHint: "积雪树桩或矮山岩旁",
      actionLabel: "招呼小雪鸟",
      stride: 0.48,
      gait: "alternating",
      lateral: 0.06,
      scale: 1.18,
      soundType: "bird",
      accentColor: "#d94836",
      fact: "雪松鸡连脚趾上都长满了白色羽毛，像穿了天然雪鞋！它在雪地上迈着小碎步，留下一串像竹叶又像小树杈的三趾印，眼眉上还有两道醒目的红冠。",
      gaitTip: "三根前趾呈扇形叉开像竹叶，步伐细密灵巧。",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="33" cy="33" r="18" fill="#7a93ad" opacity="0.40"/>' +
        '<rect x="29.5" y="14" width="5" height="26" rx="2.5" fill="#182028"/>' +
        '<rect x="29.5" y="18" width="5" height="23" rx="2.5" transform="rotate(-36 32 38)" fill="#182028"/>' +
        '<rect x="29.5" y="18" width="5" height="23" rx="2.5" transform="rotate(36 32 38)" fill="#182028"/>' +
        '<circle cx="32" cy="48" r="3.4" fill="#182028"/>' +
        "</svg>",
    },
    owl: {
      id: "owl",
      order: 7,
      modelName: "SnowyOwl",
      trackName: "TrackOwl",
      name: "北极白雪鸮",
      pinyin: "běi jí bái xuě xiāo",
      enName: "Snowy Owl",
      trackTitle: "X 字对生猛禽爪印",
      clueShort: "前后对称的 X 字鸟爪印",
      hideType: "stump",
      hideHint: "视野开阔的老树桩或高栖架旁",
      actionLabel: "轻声问好",
      stride: 0.54,
      gait: "alternating",
      lateral: 0.07,
      scale: 1.16,
      soundType: "owl",
      accentColor: "#d89643",
      yardStructure: "birdhouse",
      fact: "白雪鸮有一双金琥珀色的大眼睛，洁白羽毛上点缀着水墨月牙斑。它的外侧脚趾能灵活向后转，在雪地上踩出前后各两趾对称张开的 X 字爪印！",
      gaitTip: "两趾朝前、两趾朝后呈对称 X 字十字交叉，和雪松鸡的三趾向前完全不同。在雪院建造「松木高栖鸟屋」即可引来它！",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="33" cy="33" r="19" fill="#7a93ad" opacity="0.42"/>' +
        '<circle cx="32" cy="32" r="5.5" fill="#182028"/>' +
        '<rect x="29.5" y="11" width="5" height="20" rx="2.5" transform="rotate(-34 32 32)" fill="#182028"/>' +
        '<rect x="29.5" y="11" width="5" height="20" rx="2.5" transform="rotate(34 32 32)" fill="#182028"/>' +
        '<rect x="29.5" y="33" width="5" height="19" rx="2.5" transform="rotate(-36 32 32)" fill="#182028"/>' +
        '<rect x="29.5" y="33" width="5" height="19" rx="2.5" transform="rotate(36 32 32)" fill="#182028"/>' +
        "</svg>",
    },
    lynx: {
      id: "lynx",
      order: 8,
      modelName: "BabyLynx",
      trackName: "TrackLynx",
      name: "耳簇小猞猁",
      pinyin: "ěr cù xiǎo shē lì",
      enName: "Eurasian Lynx Kit",
      trackTitle: "无爪圆雪鞋猫掌印",
      clueShort: "不露爪尖的大圆梅花掌",
      hideType: "rock",
      hideHint: "向阳山岩与暖暖干草垛边",
      actionLabel: "招手呼唤",
      stride: 0.68,
      gait: "alternating",
      lateral: 0.05,
      scale: 1.12,
      soundType: "lynx",
      accentColor: "#c88d48",
      yardStructure: "haystack",
      fact: "小猞猁耳朵尖立着两撮黑墨毛笔尖一样的耳簇毛，短尾巴尖也像蘸了墨汁！它是猫科动物，走路时会把指甲收进厚肉垫里，留下的圆大雪鞋掌印完全没有爪尖小点。",
      gaitTip: "掌垫宽阔圆润，四颗圆趾呈微不对称弧线排列且不露爪尖。在雪院搭起「暖暖干草垛」就能引它来晒太阳！",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<circle cx="33" cy="35" r="21" fill="#7a93ad" opacity="0.45"/>' +
        '<path d="M20 44 C19 36 26 33 32 33 C38 33 45 36 44 44 C43 50 21 50 20 44 Z" fill="#182028"/>' +
        '<circle cx="15" cy="31" r="5.3" fill="#182028"/>' +
        '<circle cx="25" cy="20" r="5.6" fill="#182028"/>' +
        '<circle cx="38" cy="21" r="5.6" fill="#182028"/>' +
        '<circle cx="48" cy="32" r="5.3" fill="#182028"/>' +
        "</svg>",
    },
    otter: {
      id: "otter",
      order: 9,
      modelName: "RiverOtter",
      trackName: "TrackOtter",
      name: "溪谷小水獭",
      pinyin: "xī gǔ xiǎo shuǐ tǎ",
      enName: "Eurasian River Otter",
      trackTitle: "五趾扇蹼滑雪印",
      clueShort: "五颗扇形趾印带肚皮滑槽",
      hideType: "log",
      hideHint: "覆雪空心木或雪坡滑道旁",
      actionLabel: "邀请滑雪",
      stride: 0.66,
      gait: "bound",
      lateral: 0.03,
      scale: 1.14,
      soundType: "otter",
      accentColor: "#6d4831",
      yardStructure: "feedtable",
      fact: "小水獭最爱冬天啦！它脚上有五根带蹼的小圆趾，在雪地上跑两步就会收起小短腿，用圆滚滚的肚皮『哧溜』滑出老远，在脚印中间留下一道长长的滑雪槽！",
      gaitTip: "五颗小圆趾像小扇子一样张开，身后紧跟着一道圆润的肚皮与尾巴滑行槽。在雪院搭起「原木喂食滑台」即可引来它！",
      svgTrack:
        '<svg viewBox="0 0 64 64" aria-hidden="true">' +
        '<ellipse cx="33" cy="34" rx="19" ry="22" fill="#7a93ad" opacity="0.42"/>' +
        '<ellipse cx="32" cy="29" rx="11" ry="7.5" fill="#182028"/>' +
        '<circle cx="16" cy="23" r="3.5" fill="#182028"/>' +
        '<circle cx="23" cy="15" r="3.7" fill="#182028"/>' +
        '<circle cx="32" cy="13" r="3.8" fill="#182028"/>' +
        '<circle cx="41" cy="15" r="3.7" fill="#182028"/>' +
        '<circle cx="48" cy="23" r="3.5" fill="#182028"/>' +
        '<rect x="28.5" y="38" width="7" height="17" rx="3.5" fill="#182028"/>' +
        "</svg>",
    },
  };

  var SPECIES_LIST = [
    SPECIES.fawn,
    SPECIES.fox,
    SPECIES.hare,
    SPECIES.squirrel,
    SPECIES.boar,
    SPECIES.bird,
    SPECIES.owl,
    SPECIES.lynx,
    SPECIES.otter,
  ];

  var BIOMES = {
    south: { id: "south", name: "南麓松林", icon: "🌲" },
    east: { id: "east", name: "冰封镜湖", icon: "🧊" },
    west: { id: "west", name: "白桦冰溪", icon: "🌊" },
    north: { id: "north", name: "风口雪脊", icon: "🌬️" },
  };

  var SPECIES_BIOME_MAP = {
    fawn: { region: "south", compassPos: [136, 156] },
    hare: { region: "south", compassPos: [94, 198] },
    squirrel: { region: "south", compassPos: [154, 198] },
    bird: { region: "east", compassPos: [184, 152] },
    otter: { region: "east", compassPos: [210, 108] },
    boar: { region: "west", compassPos: [48, 164] },
    fox: { region: "west", compassPos: [36, 98] },
    lynx: { region: "north", compassPos: [74, 48] },
    owl: { region: "north", compassPos: [132, 34] },
  };

  Object.keys(SPECIES_BIOME_MAP).forEach(function (k) {
    if (SPECIES[k]) {
      var info = SPECIES_BIOME_MAP[k];
      SPECIES[k].region = info.region;
      SPECIES[k].regionName = BIOMES[info.region].name;
      SPECIES[k].compassPos = info.compassPos;
    }
  });

  // In-world diegetic Homestead Structures around the Warm Cabin Courtyard (built by walking up with firewood!)
  var YARD_BUILDINGS = [
    {
      id: "birdhouse",
      order: 1,
      name: "松木高栖鸟屋",
      icon: "🏠",
      cost: 2,
      modelName: "YardBirdhouse",
      pos: [-6.0, 2.0],
      rot: 0.42,
      radius: 0.72,
      visitor: "owl",
    },
    {
      id: "haystack",
      order: 2,
      name: "暖暖干草垛",
      icon: "🌾",
      cost: 2,
      modelName: "YardHaystack",
      pos: [6.2, 2.6],
      rot: -0.35,
      radius: 1.05,
      visitor: "lynx",
    },
    {
      id: "feedtable",
      order: 3,
      name: "原木冰滑喂食台",
      icon: "🐟",
      cost: 2,
      modelName: "YardFeedTable",
      pos: [-4.4, 6.6],
      rot: 0.25,
      radius: 1.05,
      visitor: "otter",
    },
    {
      id: "woodshed",
      order: 4,
      name: "冬至灯架储柴棚",
      icon: "🏮",
      cost: 2,
      modelName: "YardWoodShed",
      pos: [4.2, 6.4],
      rot: -0.32,
      radius: 1.15,
      visitor: null,
      smokeBoost: true,
      unlocksSolstice: true,
    },
  ];

  root.SnowTracksCatalog = {
    SPECIES: SPECIES,
    LIST: SPECIES_LIST,
    BIOMES: BIOMES,
    YARD_BUILDINGS: YARD_BUILDINGS,
    byId: function (id) {
      return SPECIES[id] || SPECIES.fawn;
    },
    buildingById: function (id) {
      for (var i = 0; i < YARD_BUILDINGS.length; i++) {
        if (YARD_BUILDINGS[i].id === id) return YARD_BUILDINGS[i];
      }
      return null;
    },
  };
})(window);
