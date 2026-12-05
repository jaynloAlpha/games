const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const P = require("../games/tide-creek/physics.js");
const { chapters, levels } = require("../games/tide-creek/levels.js");

const GAME_DIR = path.join(__dirname, "..", "games", "tide-creek");
const REQUIRED_ASSETS = [
  "cover.jpg",
  "assets/bg-sunny.jpg",
  "assets/bg-coral.jpg",
  "assets/bg-sunset.jpg",
  "assets/sand-dry.jpg",
  "assets/sand-wet.jpg",
  "assets/water-tex.jpg",
  "assets/fish-clown.png",
  "assets/fish-tang.png",
  "assets/fish-puffer.png",
  "assets/fish-gold.png",
  "assets/gate-closed.png",
  "assets/gate-open.png",
  "assets/crab-block.png",
  "assets/crab-happy.png",
  "assets/starfish.png",
  "assets/conch.png",
  "assets/anemone.png",
  "assets/sponge.png",
  "assets/rock-1.png",
  "assets/rock-2.png",
  "assets/driftwood.png",
  "assets/pearl.png",
  "assets/seaglass-star.png",
  "assets/shovel-cursor.png",
  "assets/btn-wood.png",
  "assets/badge-shell-on.png",
  "assets/badge-shell-off.png",
  "assets/foam-puff.png",
];

for (const rel of REQUIRED_ASSETS) {
  const full = path.join(GAME_DIR, rel);
  assert.ok(fs.existsSync(full), `Missing asset: ${rel}`);
  assert.ok(fs.statSync(full).size > 500, `Asset unexpectedly empty: ${rel}`);
}

assert.equal(chapters.length, 3, "Expected 3 chapters");
assert.equal(levels.length, 30, "Expected 30 levels");

function runDemo(level, opts = {}) {
  const { dx = 0, dy = 0, skipDig = false, skipConch = false, maxFrames = 1150 } = opts;
  const world = P.createWorld(level);
  const timedGates = [];

  for (const act of level.demo) {
    if (act.type === "conch" && !skipConch) {
      const clicks = act.clicks || 1;
      for (let c = 0; c < clicks; c++) {
        assert.ok(world.rotateConch(act.id), `Level ${level.id}: failed rotating conch ${act.id}`);
      }
    } else if (act.type === "dig" && !skipDig) {
      const pts = act.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        world.digSegment(
          pts[i][0] + dx,
          pts[i][1] + dy,
          pts[i + 1][0] + dx,
          pts[i + 1][1] + dy,
          act.r || P.DIG_RADIUS
        );
      }
    } else if (act.type === "gate") {
      timedGates.push({ id: act.id, tick: act.tick || 1 });
    }
  }

  for (let frame = 1; frame <= maxFrames && world.state !== "won"; frame++) {
    for (const tg of timedGates) {
      if (tg.tick === frame) world.openGate(tg.id);
    }
    world.step();
  }
  return world;
}

let failures = 0;

for (let i = 0; i < levels.length; i++) {
  const lv = levels[i];
  assert.equal(lv.id, i + 1, `Level index mismatch at ${i}`);
  assert.equal(lv.chapter, Math.floor(i / 10), `Level ${lv.id} chapter mismatch`);
  assert.equal((lv.stars || []).length, 3, `Level ${lv.id} should have 3 sea-glass stars`);
  assert.ok((lv.fishes || []).length >= 1, `Level ${lv.id} must have at least 1 fish`);

  // Check initial clearance of fishes & pearls against solid rocks
  const initWorld = P.createWorld(lv);
  for (const ent of [...initWorld.fishes, ...initWorld.pearls]) {
    assert.ok(ent.x >= 70 && ent.x <= P.W - 70 && ent.y >= 170 && ent.y <= P.OCEAN_Y - 35, `Level ${lv.id} entity ${ent.id} out of bounds`);
    for (const s of initWorld.solids) {
      const sd = P.sdOrientedBox(ent.x, ent.y, s.x, s.y, s.w * 0.5, s.h * 0.5, s.angle, s.cornerR);
      assert.ok(sd.dist > ent.r + 2, `Level ${lv.id}: ${ent.id} overlaps solid ${s.id} (dist=${sd.dist.toFixed(1)})`);
    }
  }

  // 1. Planned demo solution
  const solved = runDemo(lv);
  if (solved.state !== "won" || solved.starsCollected < 3) {
    console.error(
      `[FAIL L${lv.id} "${lv.title}"] state=${solved.state} rescued=${solved.rescuedCount}/${lv.fishes.length} stars=${solved.starsCollected}/3` +
        ` fishes=${JSON.stringify(solved.fishes.map((f) => ({ id: f.id, x: Math.round(f.x), y: Math.round(f.y), awake: f.awake, rescued: f.rescued })))}` +
        (solved.crabs.length ? ` crabs=${JSON.stringify(solved.crabs.map((c) => ({ id: c.id, happy: c.happy })))}` : "") +
        ` starsState=${JSON.stringify(solved.stars.map((s, idx) => ({ idx, c: s.collected, w: s.wetness })))}`
    );
    failures++;
    continue;
  }

  // 2. Child hand-jitter tolerance
  for (const [jx, jy] of [
    [6, 5],
    [-6, -5],
  ]) {
    const jittered = runDemo(lv, { dx: jx, dy: jy, maxFrames: 1300 });
    if (jittered.state !== "won") {
      console.error(
        `[JITTER FAIL L${lv.id} (${jx},${jy})] rescued=${jittered.rescuedCount}/${lv.fishes.length} fishes=${JSON.stringify(
          jittered.fishes.map((f) => ({ id: f.id, x: Math.round(f.x), y: Math.round(f.y), rescued: f.rescued }))
        )}`
      );
      failures++;
      break;
    }
  }

  // 3. Opening gates without digging must NOT win
  const noDig = runDemo(lv, { skipDig: true, maxFrames: 700 });
  if (noDig.state === "won") {
    console.error(`[TRIVIAL FAIL L${lv.id}] Won without digging!`);
    failures++;
  }

  // 4. Rotatable conch check: skipping conch rotation must NOT win
  if ((lv.conches || []).some((c) => Array.isArray(c.angles) && c.angles.length > 1)) {
    const noRotate = runDemo(lv, { skipConch: true, maxFrames: 900 });
    if (noRotate.state === "won") {
      console.error(`[CONCH TRIVIAL L${lv.id}] Won without rotating rotatable conch!`);
      failures++;
    }
  }
}

if (failures > 0) {
  console.error(`\nTotal level check failures: ${failures}`);
  process.exit(1);
} else {
  console.log(`✓ All 30 Tide Creek levels verified (solvability + 3/3 stars + jitter tolerance + puzzle integrity)!`);
}
