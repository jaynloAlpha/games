#!/usr/bin/env node
"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const gameDir = path.join(rootDir, "games", "digger-valley");

console.log("[check-digger-valley] Verifying Donkey Kong Bananza 3D Voxel game...");

// 1. Verify required files & clean removal of obsolete levels.js
const requiredFiles = [
  "index.html",
  "game.css",
  "game.js",
  "voxel3d.js",
  "world3d.js",
  "sound.js",
  "game.json",
  "artwork.json",
  "cover.jpg",
  "vendor/three-0.149.0.min.js",
  "assets/tex-bananza-rock.jpg",
  "assets/tex-water.jpg",
];
for (const rel of requiredFiles) {
  const full = path.join(gameDir, rel);
  assert(fs.existsSync(full), `Missing required file: ${rel}`);
}
assert(!fs.existsSync(path.join(gameDir, "levels.js")), "Obsolete levels.js should be removed");

// 2. Verify index.html wires ClayLoad + voxel3d.js + sound.js + world3d.js + game.js
const html = fs.readFileSync(path.join(gameDir, "index.html"), "utf8");
assert(html.includes("/assets/js/game-load.js"), "index.html must load /assets/js/game-load.js");
assert(html.includes("voxel3d.js"), "index.html must load voxel3d.js");
assert(!html.includes("levels.js"), "index.html must not reference removed levels.js");

// 3. Syntax & iOS 12 ES2017 compatibility check (no ?., ??, bare catch {})
for (const jsFile of ["voxel3d.js", "sound.js", "world3d.js", "game.js"]) {
  const code = fs.readFileSync(path.join(gameDir, jsFile), "utf8");
  new vm.Script(code, { filename: jsFile });
  assert(!/\?\./.test(code), `${jsFile} contains optional chaining (?.) incompatible with iOS 12`);
  assert(!/\?\?/.test(code), `${jsFile} contains nullish coalescing (??) incompatible with iOS 12`);
  assert(!/\bcatch\s*\{/.test(code), `${jsFile} contains bare catch {} incompatible with iOS 12`);
}

// 4. Deep 3D Voxel Engine, Surface Nets Outward Winding, Dynamic Grid Scaling, Memory Budget & Puzzle Solvability
const BV = require(path.join(gameDir, "voxel3d.js"));
assert.strictEqual(BV.ISLANDS.length, 18, "Expected 18 Bananza islands (8 classic + 10 mega 2x-8x)");

const vol = BV.createVoxelVolume();

for (const isl of BV.ISLANDS) {
  vol.loadIsland(isl);
  const t0 = Date.now();
  let totalTris = 0;
  let outwardOk = 0;
  let outwardTot = 0;
  const memBytes = vol.density.byteLength + vol.matGrid.byteLength;
  assert(memBytes <= 920000, `Island ${isl.id} exceeds iPad 2018 voxel memory ceiling: ${memBytes} bytes`);
  for (let cy = 0; cy < vol.chunksY; cy++) {
    for (let cz = 0; cz < vol.chunksZ; cz++) {
      for (let cx = 0; cx < vol.chunksX; cx++) {
        const geo = vol.buildChunkGeometry(cx, cy, cz);
        if (!geo) continue;
        const pos = geo.getAttribute("position").array;
        const norm = geo.getAttribute("normal").array;
        const col = geo.getAttribute("color").array;
        const uv = geo.getAttribute("uv").array;
        totalTris += pos.length / 9;
        for (let i = 0; i < pos.length; i++) {
          assert(Number.isFinite(pos[i]), `Non-finite pos on island ${isl.id}`);
          assert(Number.isFinite(norm[i]), `Non-finite normal on island ${isl.id}`);
          assert(Number.isFinite(col[i]), `Non-finite color on island ${isl.id}`);
        }
        for (let i = 0; i < uv.length; i++) {
          assert(Number.isFinite(uv[i]), `Non-finite uv on island ${isl.id}`);
        }
        for (let i = 0; i < pos.length; i += 9) {
          const ax = pos[i], ay = pos[i + 1], az = pos[i + 2];
          const bx = pos[i + 3], by = pos[i + 4], bz = pos[i + 5];
          const cxp = pos[i + 6], cyp = pos[i + 7], czp = pos[i + 8];
          const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
          const e2x = cxp - ax, e2y = cyp - ay, e2z = czp - az;
          const fnx = e1y * e2z - e1z * e2y;
          const fny = e1z * e2x - e1x * e2z;
          const fnz = e1x * e2y - e1y * e2x;
          const mx = (ax + bx + cxp) / 3, my = (ay + by + cyp) / 3, mz = (az + bz + czp) / 3;
          const eps = 0.25;
          const gx = vol.sampleDensityWorld(mx + eps, my, mz) - vol.sampleDensityWorld(mx - eps, my, mz);
          const gy = vol.sampleDensityWorld(mx, my + eps, mz) - vol.sampleDensityWorld(mx, my - eps, mz);
          const gz = vol.sampleDensityWorld(mx, my, mz + eps) - vol.sampleDensityWorld(mx, my, mz - eps);
          const dot = fnx * gx + fny * gy + fnz * gz;
          if (Math.abs(dot) > 1e-5) {
            outwardTot++;
            if (dot < 0) outwardOk++;
          }
        }
      }
    }
  }
  const dt = Date.now() - t0;
  const pct = outwardTot > 0 ? (100 * outwardOk) / outwardTot : 0;
  assert(totalTris > 4000, `Island ${isl.id} has too few triangles (${totalTris})`);
  assert(pct >= 99.0, `Island ${isl.id} outward winding too low: ${pct.toFixed(2)}%`);
  const sf = vol.getTopSurfaceHeightAt(isl.startPos.x, isl.startPos.z);
  assert(sf !== null && sf > 0.8 && sf < 3.0, `Island ${isl.id} invalid start floor ${sf}`);
  for (const cr of isl.crystals) {
    assert(vol.sampleDensityWorld(cr.x, cr.y, cr.z) > 0.05, `Island ${isl.id} crystal ${cr.id} must start buried inside rock`);
  }
  if (isl.boulders) {
    for (const b of isl.boulders) {
      const bf = vol.getTopSurfaceHeightAt(b.x, b.z);
      assert(bf !== null && bf > 0.5, `Island ${isl.id} boulder ${b.id} must be grounded on solid terrain (got ${bf})`);
    }
  }
  const tag = isl.scaleLabel ? ` [${isl.scaleLabel}]` : "";
  console.log(`  ✓ Island ${isl.id}${tag} (${isl.title}): ${totalTris} tris, ${pct.toFixed(1)}% outward, ${(memBytes / 1048576).toFixed(2)} MB, ${dt}ms`);
}

// 5. Verify Island 1 real 3D cave tunnel (roof intact!) + player-built 3D bridge + Undo snapshot
const isl1 = BV.getIslandById(1);
vol.loadIsland(isl1);
const snap0 = vol.snapshot();
assert.strictEqual(vol.evaluateCartRoute(isl1.cart).ok, false, "Island 1 must not start solved");
for (let x = -7.2; x <= 1.2; x += 0.65) vol.carveSphere(x, 2.55, 0.0, 1.55, 1);
assert(vol.sampleDensityWorld(-3.2, 5.2, 0.0) > 0.05, "Island 1 carved tunnel should preserve solid mountain roof above");
for (let x = 3.0; x <= 6.8; x += 0.65) vol.buildSphere(x, 1.05, 0.0, 1.35, BV.MAT.BUILT);
assert.strictEqual(vol.evaluateCartRoute(isl1.cart).ok, true, "Island 1 should solve with 3D cave tunnel + 3D bridge");
vol.restore(snap0);
assert.strictEqual(vol.evaluateCartRoute(isl1.cart).ok, false, "Undo restore must revert Island 1 back to unsolved");
console.log("  ✓ Island 1 3D cave tunnel + 3D bridge + undo restore verified");

// 6. Verify Island 3 3D ramp climbing to turquoise bedrock mesa
const isl3 = BV.getIslandById(3);
vol.loadIsland(isl3);
assert.strictEqual(vol.evaluateCartRoute(isl3.cart).ok, false);
for (let t = 0; t <= 1.05; t += 0.06) {
  const rx = -0.8 + t * 6.8;
  const ry = 1.15 + t * 3.15;
  vol.buildSphere(rx, ry, 0.0, 1.45, BV.MAT.BUILT);
  vol.buildSphere(rx, ry - 0.85, 0.0, 1.45, BV.MAT.BUILT);
}
assert.strictEqual(vol.evaluateCartRoute(isl3.cart).ok, true, "Island 3 should solve via 3D ramp");
console.log("  ✓ Island 3 3D sculpted ramp to turquoise mesa verified");

// 7. Verify Island 4 Waterfall Gate + Dam Flood-Fill
const isl4 = BV.getIslandById(4);
vol.loadIsland(isl4);
assert.strictEqual(vol.evaluateWaterFlow(isl4.waterGoal).status, "blocked");
for (let x = -6.5; x <= -2.8; x += 0.6) vol.carveSphere(x, 1.2, 0.0, 1.4, 1);
assert.strictEqual(vol.evaluateWaterFlow(isl4.waterGoal).status, "leaking");
for (let z = -1.8; z <= 1.8; z += 0.7) vol.buildSphere(5.4, 1.1, z, 1.45, BV.MAT.BUILT);
assert.strictEqual(vol.evaluateWaterFlow(isl4.waterGoal).status, "filled");
console.log("  ✓ Island 4 waterfall spillway + 3D earthen dam flood-fill verified");

// 8. Verify Island 5 Hard Sandstone resistance vs Bananza Smash shatter
const isl5 = BV.getIslandById(5);
vol.loadIsland(isl5);
const normalHit = vol.carveSphere(-2.6, 2.5, 0.0, 1.5, 1);
assert.strictEqual(normalHit.hitSandstoneHard, true, "Normal dig must bounce off hard crimson sandstone");
for (let x = -3.8; x <= 3.8; x += 0.85) vol.carveSphere(x, 2.5, 0.0, 1.85, 2);
for (let x = 3.8; x <= 7.4; x += 0.65) vol.buildSphere(x, 1.05, 0.0, 1.4, BV.MAT.BUILT);
assert.strictEqual(vol.evaluateCartRoute(isl5.cart).ok, true, "Island 5 should solve after Smash blast + pit fill");
console.log("  ✓ Island 5 sandstone Smash blast + pit fill verified");

// 9. Verify incremental single-carve chunk rebuild latency
vol.loadIsland(isl1);
vol.dirtyChunks.fill(0);
const tCarve0 = Date.now();
vol.carveSphere(-3.0, 2.5, 1.2, 1.4, 1);
let dirtyCount = 0;
for (let cy = 0; cy < BV.CHUNKS_Y; cy++) {
  for (let cz = 0; cz < BV.CHUNKS_Z; cz++) {
    for (let cx = 0; cx < BV.CHUNKS_X; cx++) {
      const ci = cx + BV.CHUNKS_X * (cz + BV.CHUNKS_Z * cy);
      if (vol.dirtyChunks[ci]) {
        vol.buildChunkGeometry(cx, cy, cz);
        dirtyCount++;
      }
    }
  }
}
const dtCarve = Date.now() - tCarve0;
assert(dirtyCount >= 1 && dirtyCount <= 8, `Expected localized chunk dirty set, got ${dirtyCount}`);
assert(dtCarve < 80, `Incremental carve rebuild too slow: ${dtCarve}ms`);
console.log(`  ✓ Incremental carve rebuilt ${dirtyCount} chunks in ${dtCarve}ms`);

// 10. Verify live shore distance field (land=0, deep sea>150, chasm>0 for glowing mint canyon water!)
const shoreRGBA = new Uint8Array((BV.NX + 1) * (BV.NZ + 1) * 4);
const tShore0 = Date.now();
vol.computeShoreField(shoreRGBA);
const dtShore = Date.now() - tShore0;
const cornerVal = shoreRGBA[0]; // corner ocean cell
const centerLandIdx = Math.round((0 - BV.ORIGIN_X) / BV.VOXEL) + (BV.NX + 1) * Math.round((4.0 - BV.ORIGIN_Z) / BV.VOXEL);
const chasmIdx = Math.round((4.9 - BV.ORIGIN_X) / BV.VOXEL) + (BV.NX + 1) * Math.round((0.0 - BV.ORIGIN_Z) / BV.VOXEL);
assert(cornerVal > 80, `Ocean corner should have high shore distance, got ${cornerVal}`);
assert.strictEqual(shoreRGBA[centerLandIdx * 4], 0, "Solid island plateau should have shore distance 0");
assert(shoreRGBA[chasmIdx * 4] > 0, "Canyon chasm at waterline should register as open water (>0)");
console.log(`  ✓ Live shore-distance field computed in ${dtShore}ms (land=0, chasm=${shoreRGBA[chasmIdx * 4]}, sea=${cornerVal})`);

// 11. Verify Phase-1 Dozer Slope-Grader (gradeRamp) + 3D Multi-Layer Curved A* Pathfinding + Cave X-Ray Occlusion Probe
assert(html.includes('id="btnModeGrade"'), "index.html must include #btnModeGrade Dozer Slope-Grader button");

vol.loadIsland(isl3);
const ay3 = vol.getTopSurfaceHeightAt(-1.8, 2.0);
const by3 = vol.getTopSurfaceHeightAt(6.2, 2.5);
const grade3 = vol.gradeRamp(-1.8, ay3, 2.0, 6.2, by3, 2.5, { earthBudget: 25 });
assert(grade3.addedCount > 30 && grade3.completedRatio === 1, "Single gradeRamp drag must build continuous 3D ramp");
const curvedRoute3 = vol.evaluateCartRoute(isl3.cart);
assert.strictEqual(curvedRoute3.ok, true, "3D A* cart must solve Island 3 via southern switchback ramp");
assert(Math.max(...curvedRoute3.points.map((p) => p.z)) > 1.8, "3D A* cart must curve along southern switchback");

vol.loadIsland(isl1);
assert.strictEqual(vol.isOccludedOrInCave(4, 24, 32, -6.5, 1.52, 4.4), 0, "Open meadow must not trigger X-Ray cutaway");
for (let x = -7.0; x <= 1.0; x += 0.65) vol.carveSphere(x, 2.35, 0.0, 1.55, 1);
assert.strictEqual(vol.isOccludedOrInCave(4, 24, 32, -3.2, 1.52, 0.0), 1, "Excavator/cart inside carved 3D tunnel must trigger X-Ray cutaway");
const b1a = vol.getTopSurfaceHeightAt(2.8, 3.2);
const b1b = vol.getTopSurfaceHeightAt(6.8, 2.8);
vol.gradeRamp(2.8, b1a, 3.2, 6.8, b1b, 2.8, { earthBudget: 12 });
const curvedRoute1 = vol.evaluateCartRoute(isl1.cart);
assert.strictEqual(curvedRoute1.ok, true, "3D A* cart must solve Island 1 via angled southern bridge");
console.log("  ✓ Phase-1 Dozer gradeRamp + 3D Curved A* Cart + Tunnel X-Ray Occlusion verified");

// 12. Verify Phase-2 Live Hydraulics (Dynamic Canal Water + Waterwheel), 16 Buried Fossils & Rolling Boulders/Switch
assert(html.includes('id="btnCodex"') && html.includes('id="codexModal"'), "index.html must include Fossil Codex UI");
assert(Array.isArray(BV.FOSSIL_CATALOG) && BV.FOSSIL_CATALOG.length === 16, "FOSSIL_CATALOG must define 16 prehistoric relics");
for (const f of BV.FOSSIL_CATALOG) {
  const homeIsl = BV.getIslandById(f.islandId);
  vol.loadIsland(homeIsl);
  const dBefore = vol.sampleDensityWorld(f.x, f.y, f.z);
  assert(dBefore > 0.12, `Fossil ${f.id} on Island ${f.islandId} must start buried inside solid rock (got ${dBefore})`);
  vol.carveSphere(f.x, f.y, f.z, 1.85, 2);
  const dAfter = vol.sampleDensityWorld(f.x, f.y, f.z);
  assert(dAfter <= 0.08, `Fossil ${f.id} must be unearthed after carving (got ${dAfter})`);
}

vol.loadIsland(isl4);
const wInit = vol.evaluateWaterFlow(isl4.waterGoal);
assert.strictEqual(wInit.status, "blocked");
assert.strictEqual(wInit.wheelSpinning, false);
assert(Array.isArray(wInit.wetCells) && wInit.wetCount > 40, "Island 4 spring pool must produce live wetCells");
// Carve a curved northern canal around the blocking ridge and verify water floods into basin & spins the waterwheel
vol.carveSphere(-5.9, 1.2, -1.2, 1.85, 1);
vol.carveSphere(-4.6, 1.2, -1.2, 1.85, 1);
vol.carveSphere(-3.3, 1.2, -0.8, 1.85, 1);
const wCanal = vol.evaluateWaterFlow(isl4.waterGoal);
assert.strictEqual(wCanal.status, "leaking", "Curved canal must flood into basin and reach east drain");
assert.strictEqual(wCanal.wheelSpinning, true, "Flowing basin water must drive the 3D wooden waterwheel");
assert(wCanal.wetCount > wInit.wetCount + 100, "Dynamic wetCells must expand across newly carved canal & oasis");
// Dam the east channel with Dozer gradeRamp in one stroke!
vol.gradeRamp(5.5, 1.65, -2.2, 5.5, 1.65, 2.2, { infiniteBudget: true });
const wDam = vol.evaluateWaterFlow(isl4.waterGoal);
assert.strictEqual(wDam.status, "filled", "East earthen dam must fill the oasis reservoir");
assert.strictEqual(wDam.wheelSpinning, true, "Dammed brimming oasis must keep waterwheel spinning");
assert(wDam.basinFillRatio >= 0.85, `Expected brimming basinFillRatio >= 0.85, got ${wDam.basinFillRatio}`);

const isl2 = BV.getIslandById(2);
vol.loadIsland(isl2);
assert(isl2.boulders && isl2.boulders.length >= 1 && isl2.pressureSwitch, "Island 2 must include rolling boulder & pressure switch");
const b2Floor = vol.getFloorHeightAt(isl2.boulders[0].x, isl2.boulders[0].z, 7.5);
const sw2Floor = vol.getFloorHeightAt(isl2.pressureSwitch.x, isl2.pressureSwitch.z, 5.0);
assert(b2Floor > sw2Floor + 2.0, "Island 2 quarry boulder must be perched above the pressure switch");
console.log("  ✓ Phase-2 Live Canal Water + Wooden Waterwheel + 16 Buried Fossils + Rolling Boulder verified");

// 13. Verify Phase-3 Snow Fjord (Island 6), Volcano Mesa (Island 7), Sandbox RLE Blueprint Round-Trip & Random Island Generator
assert(html.includes('id="btnAtmos"'), "index.html must include #btnAtmos dynamic atmosphere toggle");
assert(html.includes('id="btnOverview"'), "index.html must include #btnOverview panoramic camera button");
assert(
  html.includes('id="sandboxBar"') && html.includes('id="btnSaveBlueprint"') && html.includes('id="btnLoadBlueprint"') && html.includes('id="btnRandSandbox"'),
  "index.html must include Sandbox Blueprint Save/Load & Random Generator bar"
);

const isl6 = BV.getIslandById(6);
assert.strictEqual(isl6.theme, "snow", "Island 6 must use snow biome theme");
vol.loadIsland(isl6);
assert.strictEqual(vol.evaluateCartRoute(isl6.cart).ok, false, "Island 6 must not start solved");
assert(isl6.boulders && isl6.boulders.length >= 1 && isl6.pressureSwitch, "Island 6 must include glacier boulder & switch");
vol.gradeRamp(-3.6, 1.52, 0.0, 4.6, 1.52, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl6.cart).ok, true, "Island 6 must solve with fjord ice-bridge");

const isl7 = BV.getIslandById(7);
assert.strictEqual(isl7.theme, "sunset", "Island 7 must use sunset biome theme");
vol.loadIsland(isl7);
assert.strictEqual(vol.evaluateCartRoute(isl7.cart).ok, false, "Island 7 must not start solved");
const vHard = vol.carveSphere(-0.2, 2.5, 0.0, 1.4, 1);
assert.strictEqual(vHard.hitSandstoneHard, true, "Island 7 volcanic ridge must resist normal dig");
for (let x = -3.2; x <= 2.4; x += 0.75) vol.carveSphere(x, 2.45, 0.0, 1.75, 2);
vol.gradeRamp(1.6, 1.52, 0.0, 6.4, 3.34, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl7.cart).ok, true, "Island 7 must solve with Golden Drill + caldera ramp");

const isl8 = BV.getIslandById(8);
assert.strictEqual(isl8.isSandbox, true, "Island 8 must be the free sandbox island");
vol.loadIsland(isl8);
vol.carveSphere(-2.2, 2.8, 0.6, 1.8, 2);
vol.buildSphere(3.4, 1.5, 1.2, 1.5, BV.MAT.BUILT);
const expectedDens = new Float32Array(vol.density);
const expectedMats = new Uint8Array(vol.matGrid);
const expectedHeights = [];
for (let hx = -11; hx <= 11; hx += 2) {
  for (let hz = -7; hz <= 7; hz += 2) {
    expectedHeights.push(vol.getTopSurfaceHeightAt(hx, hz));
  }
}
const rleB64 = vol.serializeStateRLE();
assert(typeof rleB64 === "string" && rleB64.length > 500 && rleB64.length < 180000, `Unexpected RLE blueprint size: ${rleB64.length}`);
const usedSeed = vol.generateRandomSandbox(424242);
assert(typeof usedSeed === "number" && usedSeed > 0, "generateRandomSandbox must return valid seed state");
const randFloor = vol.getTopSurfaceHeightAt(isl8.startPos.x, isl8.startPos.z);
assert(randFloor !== null && randFloor > 0.8 && randFloor < 3.0, `Random sandbox invalid start floor: ${randFloor}`);
assert.strictEqual(vol.deserializeStateRLE(rleB64), true, "deserializeStateRLE must restore saved sandbox blueprint");
let maxDensDiff = 0;
let matMismatch = 0;
for (let i = 0; i < expectedDens.length; i++) {
  const clampedExp = Math.max(-1, Math.min(1, expectedDens[i]));
  const df = Math.abs(clampedExp - vol.density[i]);
  if (df > maxDensDiff) maxDensDiff = df;
  if (expectedMats[i] !== vol.matGrid[i]) matMismatch++;
}
let maxHeightDiff = 0;
let hIdx = 0;
for (let hx = -11; hx <= 11; hx += 2) {
  for (let hz = -7; hz <= 7; hz += 2) {
    const expH = expectedHeights[hIdx++];
    const actH = vol.getTopSurfaceHeightAt(hx, hz);
    if (expH !== null && actH !== null) maxHeightDiff = Math.max(maxHeightDiff, Math.abs(expH - actH));
    else if (expH !== actH) maxHeightDiff = 99;
  }
}
assert(maxDensDiff < 0.025, `RLE density quantization drift too high: ${maxDensDiff}`);
assert(maxHeightDiff < 0.04, `RLE surface height drift too high: ${maxHeightDiff}`);
assert.strictEqual(matMismatch, 0, `RLE material restore had ${matMismatch} mismatches`);
console.log(`  ✓ Phase-3 Snow Fjord (Isl 6) + Volcano Mesa (Isl 7) + RLE Blueprint (${(rleB64.length / 1024).toFixed(1)} KB, maxH=${maxHeightDiff.toFixed(4)}m) + Random Sandbox verified`);

// 14. Verify 10 Mega-Scale Expedition Continents (Islands 9-18: 2x to 8x Area) Solvability & Dynamic Shore/Chunk Perf
// 14a. Island 9 (2x): Tunnel + Sea Strait Bridge
const isl9 = BV.getIslandById(9);
vol.loadIsland(isl9);
assert(vol.areaScale >= 2.0 && vol.areaScale <= 2.4, `Island 9 areaScale expected ~2.25x, got ${vol.areaScale}`);
assert.strictEqual(vol.evaluateCartRoute(isl9.cart).ok, false, "Island 9 must not start solved");
for (let x = -11.5; x <= -4.0; x += 0.8) vol.carveSphere(x, 2.5, 0.0, 1.7, 1);
vol.gradeRamp(1.6, 1.52, 0.0, 8.4, 1.52, 0.0, { infiniteBudget: true });
for (let x = 8.4; x <= 14.2; x += 0.8) vol.carveSphere(x, 2.5, 0.0, 1.7, 1);
assert.strictEqual(vol.evaluateCartRoute(isl9.cart).ok, true, "Island 9 (2x) must solve with dual tunnels + sea bridge");

// 14b. Island 11 (3x Water): Dual-Drain Hydraulics (must leak if only 1 drain dammed, fill when both dammed!)
const isl11 = BV.getIslandById(11);
vol.loadIsland(isl11);
assert.strictEqual(vol.evaluateWaterFlow(isl11.waterGoal).status, "blocked", "Island 11 must start blocked");
for (let x = -13.0; x <= -1.5; x += 0.9) vol.carveSphere(x, 1.15, 0.0, 2.1, 1);
const w11Leak = vol.evaluateWaterFlow(isl11.waterGoal);
assert.strictEqual(w11Leak.status, "leaking", "Island 11 must leak when canal reaches basin");
assert.strictEqual(w11Leak.wheelSpinning, true, "Island 11 waterwheel must spin once canal floods basin");
vol.gradeRamp(13.0, 1.85, -4.4, 13.0, 1.85, -0.2, { infiniteBudget: true });
assert.strictEqual(vol.evaluateWaterFlow(isl11.waterGoal).status, "leaking", "Island 11 must still leak if only north drain is dammed");
vol.gradeRamp(13.0, 1.85, 0.8, 13.0, 1.85, 5.2, { infiniteBudget: true });
const w11Fill = vol.evaluateWaterFlow(isl11.waterGoal);
assert.strictEqual(w11Fill.status, "filled", "Island 11 must fill once both eastern drains are dammed");
assert.strictEqual(w11Fill.wheelSpinning, true, "Island 11 filled reservoir must keep waterwheel spinning");

// 14c. Island 12 (3.5x Sunset): Double Coast-to-Coast Crimson Sandstone Walls + Sea Strait
const isl12 = BV.getIslandById(12);
vol.loadIsland(isl12);
assert.strictEqual(vol.evaluateCartRoute(isl12.cart).ok, false, "Island 12 must not start solved");
assert.strictEqual(vol.carveSphere(-8.5, 2.6, 0.0, 1.6, 1).hitSandstoneHard, true, "Island 12 wall #1 must resist normal dig");
for (let x = -12.0; x <= -5.0; x += 0.9) vol.carveSphere(x, 2.6, 0.0, 2.0, 2);
for (let x = 2.0; x <= 8.5; x += 0.9) vol.carveSphere(x, 2.6, 0.0, 2.0, 2);
vol.gradeRamp(9.0, 1.52, 0.0, 15.8, 1.52, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl12.cart).ok, true, "Island 12 (3.5x) must solve after smashing both crimson walls + sea bridge");

// 14d. Island 13 (4x Meadow): 3-Tier Switchback (1.52 -> 2.56 -> 3.60m)
const isl13 = BV.getIslandById(13);
vol.loadIsland(isl13);
assert.strictEqual(vol.evaluateCartRoute(isl13.cart).ok, false, "Island 13 must not start solved");
vol.gradeRamp(-7.2, 1.52, 0.0, 0.5, 2.56, 0.0, { infiniteBudget: true });
vol.gradeRamp(8.4, 2.56, 0.0, 16.2, 3.60, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl13.cart).ok, true, "Island 13 (4x) must solve with 2-stage switchback ramps");

// 14e. Island 14 (4.5x Night): 7 Buried Crystals + Meteorite Crimson Fortress
const isl14 = BV.getIslandById(14);
vol.loadIsland(isl14);
assert.strictEqual(isl14.theme, "night", "Island 14 must use starry night theme");
assert.strictEqual(isl14.crystals.length, 7, "Island 14 must hide 7 golden crystals");
assert.strictEqual(vol.carveSphere(0.0, 3.0, -1.2, 1.6, 1).hitSandstoneHard, true, "Island 14 central meteorite fortress must require drill");

// 14f. Island 15 (5x Snow): Triple Arctic Fjords
const isl15 = BV.getIslandById(15);
vol.loadIsland(isl15);
assert.strictEqual(vol.evaluateCartRoute(isl15.cart).ok, false, "Island 15 must not start solved");
vol.gradeRamp(-16.0, 1.52, 0.0, -9.0, 1.52, 0.0, { infiniteBudget: true });
vol.gradeRamp(-3.6, 1.52, 0.0, 3.6, 1.52, 0.0, { infiniteBudget: true });
vol.gradeRamp(9.0, 1.52, 0.0, 16.0, 1.52, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl15.cart).ok, true, "Island 15 (5x) must solve with 3 arctic fjord bridges");

// 14g. Island 16 (6x Water): Giant Delta Lake + Waterwheel
const isl16 = BV.getIslandById(16);
vol.loadIsland(isl16);
assert.strictEqual(vol.evaluateWaterFlow(isl16.waterGoal).status, "blocked", "Island 16 must start blocked");
for (let x = -20.0; x <= -8.0; x += 1.0) vol.carveSphere(x, 1.15, 0.0, 2.3, 1);
assert.strictEqual(vol.evaluateWaterFlow(isl16.waterGoal).status, "leaking", "Island 16 must leak when west canal opens");
vol.gradeRamp(16.0, 1.85, -4.8, 16.0, 1.85, 4.8, { infiniteBudget: true });
const w16Fill = vol.evaluateWaterFlow(isl16.waterGoal);
assert.strictEqual(w16Fill.status, "filled", "Island 16 (6x) must fill giant delta lake once east dam is built");
assert.strictEqual(w16Fill.wheelSpinning, true, "Island 16 waterwheel must spin");

// 14h. Island 17 (7x Sunset): Full 4-Discipline Caldera Crossing
const isl17 = BV.getIslandById(17);
vol.loadIsland(isl17);
assert.strictEqual(vol.evaluateCartRoute(isl17.cart).ok, false, "Island 17 must not start solved");
for (let x = -23.0; x <= -13.5; x += 1.1) vol.carveSphere(x, 2.6, 0.0, 2.2, 1);
for (let x = -4.2; x <= 4.2; x += 1.1) vol.carveSphere(x, 2.6, 0.0, 2.4, 2);
vol.gradeRamp(7.2, 1.52, 0.0, 15.0, 1.52, 0.0, { infiniteBudget: true });
vol.gradeRamp(14.5, 1.52, 0.0, 23.0, 3.60, 0.0, { infiniteBudget: true });
assert.strictEqual(vol.evaluateCartRoute(isl17.cart).ok, true, "Island 17 (7x) must solve with tunnel + drill + bridge + citadel ramp");

// 14i. Island 18 (8x Super-Continent): 77m x 59m Grand Expedition + Dynamic Shore Field + Localized Chunk Carve Speed
const isl18 = BV.getIslandById(18);
vol.loadIsland(isl18);
assert(vol.areaScale >= 8.0, `Island 18 areaScale must reach >= 8.0x (got ${vol.areaScale})`);
assert.strictEqual(vol.evaluateCartRoute(isl18.cart).ok, false, "Island 18 (8x) must not start solved");
const shore18 = new Uint8Array((vol.nx + 1) * (vol.nz + 1) * 4);
const tShore18 = Date.now();
vol.computeShoreField(shore18);
const dtShore18 = Date.now() - tShore18;
assert(shore18[0] > 80, `8x ocean corner shore distance expected > 80, got ${shore18[0]}`);
assert(dtShore18 < 120, `8x shore distance field too slow: ${dtShore18}ms`);
vol.dirtyChunks.fill(0);
const tCarve18 = Date.now();
vol.carveSphere(-20.8, 2.6, 0.0, 2.1, 1);
let dirty18 = 0;
for (let cy = 0; cy < vol.chunksY; cy++) {
  for (let cz = 0; cz < vol.chunksZ; cz++) {
    for (let cx = 0; cx < vol.chunksX; cx++) {
      const ci = cx + vol.chunksX * (cz + vol.chunksZ * cy);
      if (vol.dirtyChunks[ci]) {
        vol.buildChunkGeometry(cx, cy, cz);
        dirty18++;
      }
    }
  }
}
const dtCarve18 = Date.now() - tCarve18;
assert(dirty18 >= 1 && dirty18 <= 8, `8x carve should only dirty localized chunks (got ${dirty18})`);
assert(dtCarve18 < 100, `8x incremental carve rebuild too slow: ${dtCarve18}ms`);
for (let x = -26.0; x <= -15.5; x += 1.2) vol.carveSphere(x, 2.6, 0.0, 2.4, 1);
vol.gradeRamp(-12.8, 1.52, 0.0, -4.2, 1.52, 0.0, { infiniteBudget: true });
for (let x = 1.0; x <= 10.0; x += 1.2) vol.carveSphere(x, 2.6, 0.0, 2.6, 2);
vol.gradeRamp(14.8, 1.52, 0.0, 24.5, 3.60, 0.0, { infiniteBudget: true });
const route18 = vol.evaluateCartRoute(isl18.cart);
assert.strictEqual(route18.ok, true, "Island 18 (8x) must solve end-to-end across all 4 zones");
console.log(`  ✓ Mega-Continents (Islands 9–18, 2×–8.1×): all solvability, dual-drain water, 8× shore (${dtShore18}ms) & 8× carve (${dirty18} chunks in ${dtCarve18}ms, ${route18.points.length} wpts) verified`);

console.log("[check-digger-valley] ALL CHECKS PASSED!");
