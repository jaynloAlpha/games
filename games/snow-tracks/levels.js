(function (root) {
  "use strict";

  // ============================================================================
  // Seamless 4-Biome Winter Valley ("冬林雪谷") Terrain & World Layout
  //
  // Instead of fragmented isolated mini-levels or separate mode menus, the entire
  // game takes place in ONE expansive, handcrafted + organically dressed 3D valley
  // centered on the Warm Cabin Courtyard (0, 0):
  //   - Center (0, 0) : 暖屋庭院 (Warm Cabin, Chimney Smoke, 4 Firewood Stakes)
  //   - South  (+Z)   : 南麓松林 (Whispering Pine Woods — Fawn, Hare, Squirrel)
  //   - East   (+X)   : 冰封镜湖 (Frozen Mirror Lake — Ice gliding, Thin Ice, Ptarmigan, Otter)
  //   - West   (-X)   : 白桦冰溪 (White Birch Creek — Stepping Stones, Pushable Log Bridges, Boar, Fox)
  //   - North  (-Z)   : 风口雪脊 (Windy Ridge — Wind gusts, Rock shelters, Lantern trail, Lynx, Owl)
  // ============================================================================

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
  }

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

  var VALLEY_RADIUS = 54.0;
  var ICE_Y = -0.12;
  var WATER_Y = -0.20;

  // East Frozen Mirror Lake geometry
  var LAKE = {
    cx: 30.5,
    cz: 3.0,
    rx: 16.5,
    rz: 19.5,
    islands: [
      { x: 22.0, z: -4.2, r: 3.4, h: 0.22 },
      { x: 32.0, z: 3.5, r: 4.0, h: 0.26 },
      { x: 28.5, z: 15.2, r: 3.8, h: 0.24 },
    ],
  };

  // West White Birch Creek geometry
  var CREEK = {
    zMin: -25.0,
    zMax: 35.0,
    waterHalfW: 1.82,
    bankHalfW: 3.25,
  };

  function creekCenterX(z) {
    return -22.5 + 3.8 * Math.sin(z * 0.105);
  }

  function creekTaper(z) {
    if (z < CREEK.zMin || z > CREEK.zMax) return 0;
    var nIn = smoothstep(CREEK.zMin, CREEK.zMin + 3.5, z);
    var sOut = 1.0 - smoothstep(CREEK.zMax - 3.5, CREEK.zMax, z);
    return nIn * sOut;
  }

  function inLakeBounds(x, z) {
    return Math.abs(x - LAKE.cx) < 20.5 && Math.abs(z - LAKE.cz) < 23.5;
  }

  // Exact shared 3D snow ground heightfield evaluated by both mesh vertices and character physics
  function valleyHeight(x, z) {
    var dCabin = Math.hypot(x, z - 1.2);
    // Gentle rolling micro-undulation outside cabin front porch
    var flatCabin = smoothstep(4.2, 11.5, dCabin);
    var h =
      (Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.11 +
        Math.sin(x * 0.06 + z * 0.08) * 0.14) *
      flatCabin;

    // 1. North Windy Ridge rise (z < -12.5 rises smoothly up to +2.55m at summit z ~ -46)
    if (z < -12.0) {
      var rz = clamp((-12.0 - z) / 34.5, 0, 1);
      var rxBell = Math.exp(-(x * x) / (29.0 * 29.0));
      var terrace = rz * rz * (3 - 2 * rz) * 2.45 + 0.14 * Math.sin(rz * Math.PI * 3.0);
      h += terrace * (0.42 + 0.58 * rxBell);
    }

    // 2. South Pine Woods gentle knolls
    if (z > 12.0 && x > -17.0 && x < 24.0) {
      var sz = smoothstep(12.0, 26.0, z);
      h += sz * 0.22 * (0.5 + 0.5 * Math.cos(x * 0.16 + z * 0.11));
    }

    // 3. East Frozen Mirror Lake basin + emerging snow islands
    if (inLakeBounds(x, z)) {
      var ldx = (x - LAKE.cx) / LAKE.rx;
      var ldz = (z - LAKE.cz) / LAKE.rz;
      var lang = Math.atan2(ldz, ldx);
      var wobble = 1.0 + 0.07 * Math.sin(lang * 3.0 + 0.6) + 0.05 * Math.cos(lang * 5.0 - 0.3);
      var lnd = Math.hypot(ldx, ldz) / wobble;
      if (lnd < 1.08) {
        var lakeDip = 1.0 - smoothstep(0.84, 1.06, lnd);
        var targetLakeY = -0.44;
        h = h * (1.0 - lakeDip) + targetLakeY * lakeDip;

        for (var i = 0; i < LAKE.islands.length; i++) {
          var isl = LAKE.islands[i];
          var idist = Math.hypot(x - isl.x, z - isl.z);
          if (idist < isl.r + 1.9) {
            var iMask = 1.0 - smoothstep(isl.r - 0.7, isl.r + 1.6, idist);
            h = h * (1.0 - iMask) + isl.h * iMask;
          }
        }
      }
    }

    // 4. West Birch Creek channel
    var ct = creekTaper(z);
    if (ct > 0.001) {
      var cx = creekCenterX(z);
      var cdx = Math.abs(x - cx);
      if (cdx < CREEK.bankHalfW) {
        var cDip = (1.0 - smoothstep(CREEK.waterHalfW * 0.78, CREEK.bankHalfW, cdx)) * ct;
        h = h * (1.0 - cDip) + -0.52 * cDip;
      }
    }

    return h;
  }

  function isIceAt(x, z) {
    return inLakeBounds(x, z) && valleyHeight(x, z) < ICE_Y - 0.006;
  }

  function isCreekWaterAt(x, z) {
    var ct = creekTaper(z);
    if (ct < 0.35) return false;
    return Math.abs(x - creekCenterX(z)) < CREEK.waterHalfW && valleyHeight(x, z) < WATER_Y + 0.04;
  }

  function biomeAt(x, z) {
    if (Math.hypot(x, z - 1.5) < 11.5) return "courtyard";
    if (x > 13.0 && z > -20.0 && z < 25.0) return "east";
    if (x < -13.5 && z > -23.0 && z < 34.0) return "west";
    if (z < -13.5) return "north";
    return "south";
  }

  var TERRAIN_API = {
    VALLEY_RADIUS: VALLEY_RADIUS,
    ICE_Y: ICE_Y,
    WATER_Y: WATER_Y,
    LAKE: LAKE,
    CREEK: CREEK,
    creekCenterX: creekCenterX,
    creekTaper: creekTaper,
    valleyHeight: valleyHeight,
    isIceAt: isIceAt,
    isCreekWaterAt: isCreekWaterAt,
    biomeAt: biomeAt,
  };

  function nearPolyline(x, z, wps, minDist) {
    for (var k = 0; k < wps.length - 1; k++) {
      var ax = wps[k][0], az = wps[k][1];
      var bx = wps[k + 1][0], bz = wps[k + 1][1];
      var vx = bx - ax, vz = bz - az;
      var l2 = vx * vx + vz * vz || 1;
      var u = clamp(((x - ax) * vx + (z - az) * vz) / l2, 0, 1);
      if (Math.hypot(x - (ax + vx * u), z - (az + vz * u)) < minDist) return true;
    }
    return false;
  }

  function buildSeamlessValley() {
    var rng = mulberry32(20261215);
    var R = VALLEY_RADIUS;

    // 1. Stepping-Stone Fords across West Birch Creek
    var cxFordA = creekCenterX(-6.0);
    var cxFordB = creekCenterX(24.0);
    var steppingStones = [
      // North-West Ford A (leads to Red Fox in the White Birch Grove)
      { x: cxFordA + 1.18, z: -6.08, rot: 0.3 },
      { x: cxFordA, z: -5.88, rot: 1.4 },
      { x: cxFordA - 1.18, z: -6.06, rot: 2.5 },
      // South-West Ford B (loop connecting South Pines & West Creek)
      { x: cxFordB + 1.18, z: 23.92, rot: 0.8 },
      { x: cxFordB, z: 24.10, rot: 2.1 },
      { x: cxFordB - 1.18, z: 23.94, rot: 0.2 },
    ];

    // 2. Pushable Notched Cedar Log Bridges across West Birch Creek
    var cxBridgeSouth = creekCenterX(12.5);
    var cxBridgeNorth = creekCenterX(2.2);
    var bridgeLogs = [
      {
        id: "bridge_south",
        // Hinged on East (Cabin-side) Bank -> pushes West (-X) to reach Little Boar!
        hx: cxBridgeSouth + 2.22,
        hz: 12.5,
        dirX: -1,
        dirZ: 0,
        yaw: -Math.PI * 0.5,
        length: 4.50,
      },
      {
        id: "bridge_north",
        // Hinged on West (Far Birch) Bank -> push East (+X) from far side as a permanent shortcut home!
        hx: cxBridgeNorth - 2.22,
        hz: 2.2,
        dirX: 1,
        dirZ: 0,
        yaw: Math.PI * 0.5,
        length: 4.50,
      },
    ];

    // 3. Thin-Ice Slabs & Lake Reed Bumpers on East Frozen Mirror Lake
    var thinIcePatches = [
      { id: "ice_1", x: 19.8, z: 3.0, r: 1.85, safeX: 22.0, safeZ: -3.2 },
      { id: "ice_2", x: 26.8, z: -9.4, r: 1.85, safeX: 22.4, safeZ: -4.6 },
      { id: "ice_3", x: 37.6, z: -3.6, r: 1.85, safeX: 32.8, safeZ: 2.6 },
      { id: "ice_4", x: 38.6, z: 9.8, r: 1.85, safeX: 32.6, safeZ: 4.6 },
      { id: "ice_5", x: 23.2, z: 10.6, r: 1.85, safeX: 27.8, safeZ: 14.2 },
    ];

    var lakeReeds = [
      { x: 18.2, z: -1.4, rot: 0.4, scale: 1.0 },
      { x: 27.2, z: -0.8, rot: -0.5, scale: 1.08 },
      { x: 35.8, z: -10.8, rot: 0.9, scale: 0.96 },
      { x: 41.8, z: 3.4, rot: -0.3, scale: 1.12 },
      { x: 35.4, z: 15.0, rot: 0.6, scale: 1.04 },
      { x: 20.6, z: 15.2, rot: -0.8, scale: 1.0 },
    ];

    // 4. All 9 Winter Animals across the 4 Biomes
    var targets = [
      // --- SOUTH PINE WOODS (Starter & Forest Track Craft) ---
      {
        species: "fawn",
        biome: "south",
        waypoints: [[0.9, 5.0], [3.2, 8.8], [6.0, 12.6], [8.6, 16.4]],
        pos: [8.6, 16.4],
      },
      {
        species: "hare",
        biome: "south",
        waypoints: [[-2.6, 9.2], [-4.8, 14.8], [-6.4, 20.2], [-9.2, 26.8], [-11.8, 33.4]],
        pos: [-11.8, 33.4],
        sprintFromSeg: 2,
      },
      {
        species: "squirrel",
        biome: "south",
        waypoints: [[3.6, 8.2], [7.4, 14.2], [11.4, 20.6], [14.6, 27.4], [17.4, 34.2]],
        pos: [17.4, 34.2],
      },
      // --- EAST FROZEN MIRROR LAKE ---
      {
        species: "bird",
        biome: "east",
        waypoints: [[11.8, 5.4], [15.8, 8.4], [21.6, 11.8], [28.5, 15.2]],
        pos: [28.5, 15.2],
      },
      {
        species: "otter",
        biome: "east",
        waypoints: [[12.6, -2.2], [22.0, -4.2], [32.0, 3.2], [40.4, -1.4], [47.4, -5.0]],
        pos: [47.4, -5.0],
        sprintFromSeg: 1,
      },
      // --- WEST WHITE BIRCH CREEK ---
      {
        species: "boar",
        biome: "west",
        waypoints: [[-8.6, 7.8], [-12.8, 10.4], [-16.2, 12.5], [-21.6, 12.8], [-29.0, 16.8], [-36.8, 20.8]],
        pos: [-36.8, 20.8],
      },
      {
        species: "fox",
        biome: "west",
        waypoints: [[-9.4, -1.6], [-16.0, -3.8], [-22.4, -5.9], [-27.4, -6.1], [-34.6, -8.6], [-41.8, -11.4]],
        pos: [-41.8, -11.4],
      },
      // --- NORTH WINDY RIDGE ---
      {
        species: "lynx",
        biome: "north",
        waypoints: [[-5.2, -11.6], [-9.8, -18.2], [-14.4, -25.0], [-18.2, -30.2], [-21.6, -35.2]],
        pos: [-21.6, -35.2],
      },
      {
        species: "owl",
        biome: "north",
        waypoints: [[2.2, -13.8], [4.0, -21.8], [1.8, -29.8], [4.4, -37.8], [6.6, -45.4]],
        pos: [6.6, -45.4],
      },
    ];

    // Snow-dusted pale OLD trails (visual track-age contrast without text popups!)
    var oldTrails = [
      {
        species: "hare",
        waypoints: [[-2.6, 9.2], [-6.8, 12.6], [-10.8, 15.2]],
        end: [-10.8, 15.2],
        prop: "SnowMound",
        snowCover: 0.78,
      },
      {
        species: "bird",
        waypoints: [[11.8, 5.4], [12.8, 11.2], [13.4, 16.4]],
        end: [13.4, 16.4],
        prop: "TreeStump",
        snowCover: 0.78,
      },
    ];

    // Environmental 3D Storytelling Props placed right along trails (zero pop-up modals!)
    var extraProps = [
      { type: "WoodBirdFeeder", x: 2.85, z: 2.35, rot: -0.45, scale: 1.0, radius: 0.48 },
      { type: "ClueGnawedTwig", x: -6.1, z: 19.8, rot: 0.5, scale: 1.25, radius: 0 },
      { type: "PineConeProp", x: -6.7, z: 20.5, rot: 0.2, scale: 1.5, radius: 0 },
      { type: "ClueShellHeap", x: 11.4, z: 20.6, rot: 0.3, scale: 1.3, radius: 0 },
      { type: "TrackWingSweep", x: 4.1, z: -37.2, rot: 0.35, scale: 1.5, radius: 0, flatStamp: true },
      { type: "ClueFeather", x: 5.0, z: -38.4, rot: -0.4, scale: 1.2, radius: 0 },
      { type: "RidgeStoneCairn", x: 3.2, z: -45.6, rot: 0.12, scale: 1.15, radius: 0.85 },
      // Cut stump bases right under the two leaning PushBridgeLogs
      { type: "TreeStump", x: cxBridgeSouth + 2.22, z: 12.5, rot: 0.2, scale: 0.95, radius: 0 },
      { type: "TreeStump", x: cxBridgeNorth - 2.22, z: 2.2, rot: 1.1, scale: 0.95, radius: 0 },
    ];

    // 14 Renewable Firewood Bundles across the 4 Biomes (8 total needed to build all 4 courtyard structures!)
    var woods = [
      // Near Cabin & South Pine Woods
      [-3.8, 11.8],
      [7.4, 11.2],
      [2.2, 24.5],
      [-15.2, 25.0],
      // East Frozen Mirror Lake (Central Island & Shore)
      [13.4, 1.4],
      [32.4, 4.4],
      [43.6, -8.8],
      // West Birch Creek (East & West Banks)
      [-14.6, 4.6],
      [-31.2, -2.4],
      [-29.6, 11.6],
      [-33.5, 25.4],
      // North Windy Ridge Shelters
      [-3.6, -17.2],
      [6.4, -24.4],
      [-1.4, -38.0],
    ];

    // Courtyard Lanterns + North Windy Ridge Lantern Trail + Biome Gateway Lanterns
    var lanterns = [
      // Cabin Courtyard Ring (6)
      [-4.2, 2.4],
      [4.5, 2.2],
      [-2.2, 7.8],
      [2.4, 7.8],
      [-6.8, -2.4],
      [6.8, -2.2],
      // East Lakeshore & West Creek Ford Lanterns (2)
      [13.2, 3.6],
      [cxFordA + 3.0, -5.2],
      // North Windy Ridge Lantern Trail (7)
      [0.8, -12.6],
      [-2.6, -18.6],
      [3.2, -24.2],
      [-1.8, -30.2],
      [2.8, -36.4],
      [-1.6, -41.6],
      [4.4, -44.2],
    ];

    // Rocks: Signature Cabin Rock + North Windy Ridge Windbreak Crag Shelters + Valley Landmarks
    var rocks = [
      { type: "CragRockA", x: -3.9, z: -1.1, rot: 0.35, scale: 1.02, radius: 1.15 },
      { type: "CragRockB", x: -2.8, z: -2.1, rot: 0.14, scale: 1.12, radius: 1.10 },
      // North Windy Ridge Windbreak Shelters (stand on +X downwind side to block gusts!)
      { type: "CragRockA", x: -4.8, z: -18.5, rot: 1.45, scale: 1.45, radius: 1.55, windShelter: true },
      { type: "CragRockB", x: 2.2, z: -23.2, rot: 0.25, scale: 1.42, radius: 1.48, windShelter: true },
      { type: "CragRockA", x: -9.2, z: -26.8, rot: 1.62, scale: 1.50, radius: 1.60, windShelter: true },
      { type: "CragRockB", x: -0.8, z: -31.2, rot: 0.42, scale: 1.48, radius: 1.52, windShelter: true },
      { type: "CragRockA", x: -16.2, z: -31.8, rot: 1.38, scale: 1.46, radius: 1.55, windShelter: true },
      { type: "CragRockB", x: 3.0, z: -37.6, rot: 0.18, scale: 1.45, radius: 1.50, windShelter: true },
      { type: "CragRockA", x: -2.4, z: -42.4, rot: 1.52, scale: 1.42, radius: 1.50, windShelter: true },
      // Scenic Valley Boulders
      { type: "CragRockB", x: 14.5, z: -12.5, rot: 0.9, scale: 1.3, radius: 1.35 },
      { type: "CragRockA", x: -15.5, z: -13.5, rot: 2.1, scale: 1.25, radius: 1.35 },
      { type: "CragRockB", x: 2.4, z: 31.0, rot: 0.5, scale: 1.3, radius: 1.35 },
    ];

    // Protected corridors so procedural forest trees never block trails, bridges, fords, plots, or lake ice!
    var protectedPolylines = [
      // Courtyard Homestead Plots
      [[-6.0, 2.0], [6.2, 2.6]],
      [[-4.4, 6.6], [4.2, 6.4]],
      // Bridge & Ford approaches
      [[cxFordA - 4.0, -6.0], [cxFordA + 4.0, -6.0]],
      [[cxFordB - 4.0, 24.0], [cxFordB + 4.0, 24.0]],
      [[cxBridgeSouth - 4.0, 12.5], [cxBridgeSouth + 4.0, 12.5]],
      [[cxBridgeNorth - 4.0, 2.2], [cxBridgeNorth + 4.0, 2.2]],
      // North Ridge Main Ascent Corridor
      [[0.5, -10.0], [-2.0, -20.0], [2.0, -32.0], [4.5, -45.5]],
    ];

    var trees = [];

    function nearProtected(x, z, minDist) {
      // Keep Cabin Courtyard clear
      if (Math.hypot(x, z - 2.2) < 9.2) return true;
      // Never spawn background trees in the lake water/ice or creek channel!
      if (valleyHeight(x, z) < 0.015) return true;
      if (creekTaper(z) > 0.05 && Math.abs(x - creekCenterX(z)) < CREEK.bankHalfW + 0.9) return true;

      for (var pp = 0; pp < protectedPolylines.length; pp++) {
        if (nearPolyline(x, z, protectedPolylines[pp], minDist + 0.6)) return true;
      }
      for (var i = 0; i < targets.length; i++) {
        var tp = targets[i].pos;
        if (Math.hypot(x - tp[0], z - tp[1]) < 3.1) return true;
        if (nearPolyline(x, z, targets[i].waypoints, minDist)) return true;
      }
      for (var o = 0; o < oldTrails.length; o++) {
        if (Math.hypot(x - oldTrails[o].end[0], z - oldTrails[o].end[1]) < 2.3) return true;
        if (nearPolyline(x, z, oldTrails[o].waypoints, minDist * 0.85)) return true;
      }
      for (var ep = 0; ep < extraProps.length; ep++) {
        if (Math.hypot(x - extraProps[ep].x, z - extraProps[ep].z) < 2.4) return true;
      }
      for (var w = 0; w < woods.length; w++) {
        if (Math.hypot(x - woods[w][0], z - woods[w][1]) < 2.0) return true;
      }
      for (var l = 0; l < lanterns.length; l++) {
        if (Math.hypot(x - lanterns[l][0], z - lanterns[l][1]) < 2.0) return true;
      }
      for (var r = 0; r < rocks.length; r++) {
        if (Math.hypot(x - rocks[r].x, z - rocks[r].z) < rocks[r].radius + 1.3) return true;
      }
      for (var t2 = 0; t2 < trees.length; t2++) {
        if (Math.hypot(x - trees[t2].x, z - trees[t2].z) < 2.35) return true;
      }
      return false;
    }

    // Classic framing pines right behind the cabin + a picturesque pine on Central Lake Island
    var landmarkTrees = [
      { type: "SnowPineTall", x: 3.4, z: -2.4, scale: 1.04 },
      { type: "SnowPineMid", x: 5.2, z: -1.1, scale: 1.02 },
      { type: "SnowPineTall", x: -5.6, z: -4.6, scale: 1.05 },
      { type: "SnowPineMid", x: 31.2, z: 2.4, scale: 1.02 },
      { type: "WhiteBirchTree", x: -16.8, z: -2.2, scale: 1.05 },
      { type: "WhiteBirchTree", x: -29.8, z: -8.6, scale: 1.08 },
      { type: "BirchSmall", x: -20.2, z: 7.4, scale: 1.0 },
    ];
    landmarkTrees.forEach(function (lt) {
      trees.push({
        type: lt.type,
        x: lt.x,
        z: lt.z,
        rot: rng() * Math.PI * 2,
        scale: lt.scale,
        radius: lt.type.indexOf("Small") !== -1 ? 0.62 : 0.86,
      });
    });

    // Populate ~250 biome-matched trees across the entire 110m x 110m valley + soft outer forest rim
    var desiredTrees = 255;
    var attempts = 0;
    while (trees.length < desiredTrees && attempts < 3400) {
      attempts++;
      var ang = rng() * Math.PI * 2;
      var dist = 9.5 + Math.pow(rng(), 0.72) * (R + 4.0 - 9.5);
      var tx = Math.cos(ang) * dist;
      var tz = Math.sin(ang) * dist;
      if (nearProtected(tx, tz, 1.75)) continue;

      var zone = biomeAt(tx, tz);
      // Keep the high North Windy Ridge sparse and windswept so gusts & lanterns read clearly!
      if (zone === "north" && tz < -20.0 && Math.abs(tx) < 20.0 && rng() < 0.68) continue;

      var roll = rng();
      var ttype;
      if (zone === "west") {
        // West Birch Creek: predominantly White Paper Birches with occasional dark snow pines!
        ttype = roll < 0.56 ? "WhiteBirchTree" : roll < 0.84 ? "BirchSmall" : "SnowPineMid";
      } else if (zone === "north") {
        ttype = roll < 0.55 ? "SnowPineSmall" : "SnowPineMid";
      } else {
        ttype = roll < 0.36 ? "SnowPineTall" : roll < 0.74 ? "SnowPineMid" : "SnowPineSmall";
      }

      var sc = 0.88 + rng() * 0.28;
      var baseRad = ttype === "SnowPineSmall" || ttype === "BirchSmall" ? 0.58 : ttype === "WhiteBirchTree" ? 0.68 : 0.86;
      trees.push({
        type: ttype,
        x: tx,
        z: tz,
        rot: rng() * Math.PI * 2,
        scale: sc,
        radius: baseRad * sc,
      });
    }

    return {
      id: 1,
      isSeamlessValley: true,
      title: "冬林雪谷",
      radius: R,
      dusk: 0.05,
      snowRate: 0.20,
      trackFade: 0.008,
      wind: [0.94, -0.18],
      targets: targets,
      oldTrails: oldTrails,
      decoys: [],
      clues: [],
      extraProps: extraProps,
      steppingStones: steppingStones,
      bridgeLogs: bridgeLogs,
      thinIcePatches: thinIcePatches,
      lakeReeds: lakeReeds,
      woods: woods,
      lanterns: lanterns,
      trees: trees,
      rocks: rocks,
    };
  }

  var cachedValley = null;

  root.SnowTracksLevels = {
    COUNT: 1,
    terrain: TERRAIN_API,
    buildValley: function () {
      if (!cachedValley) cachedValley = buildSeamlessValley();
      return cachedValley;
    },
    build: function () {
      if (!cachedValley) cachedValley = buildSeamlessValley();
      return cachedValley;
    },
  };
})(window);
