const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const THREE = require("../games/fruit-ninja/vendor/three-0.149.0.min.js");
const Slicer = require("../games/fruit-ninja/slicer3d.js");
const Catalog = require("../games/fruit-ninja/catalog.js");

const GAME_DIR = path.join(__dirname, "..", "games", "fruit-ninja");

const REQUIRED_FILES = [
  "cover.jpg",
  "game.json",
  "artwork.json",
  "README.md",
  "index.html",
  "game.css",
  "slicer3d.js",
  "catalog.js",
  "sound.js",
  "game.js",
  "vendor/three-0.149.0.min.js",
  "vendor/THREE-LICENSE.txt",
  "assets/bg-board.jpg",
  "assets/peel-bomb.jpg",
  "assets/puff-bomb.png",
  "assets/ui-watermelon.png",
  "assets/ui-heart.png",
  "assets/ui-snowflake.png",
  "assets/splat-0.png",
  "assets/splat-1.png",
  "assets/splat-2.png",
  "assets/splat-3.png",
];

assert.equal(Slicer.NORMAL_FRUIT_KEYS.length, 16, "Expected 16 normal 3D fruits");
assert.equal(Catalog.ORDER.length, 16, "Expected 16 catalog entries");

for (const fk of Slicer.NORMAL_FRUIT_KEYS) {
  const entry = Catalog.ENTRIES[fk];
  assert.ok(entry, `Missing Catalog entry for ${fk}`);
  assert.ok(Array.isArray(entry.chars) && entry.chars.length >= 2, `Invalid chars for ${fk}`);
  assert.equal(entry.chars.length, entry.pinyin.length, `Chars/pinyin length mismatch for ${fk}`);
  assert.ok(typeof entry.en === "string" && entry.en.length >= 4, `Invalid English word for ${fk}`);
  assert.ok(Array.isArray(entry.rhyme) && entry.rhyme.length === 4, `Expected 4-line rhyme for ${fk}`);
}

for (const fk of Object.keys(Slicer.FRUITS)) {
  REQUIRED_FILES.push(`assets/peel-${fk}.jpg`);
  REQUIRED_FILES.push(`assets/flesh-${fk}.jpg`);
}

for (const rel of REQUIRED_FILES) {
  const full = path.join(GAME_DIR, rel);
  assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
  assert.ok(fs.statSync(full).size > 200, `Unexpectedly tiny file: ${rel}`);
}

// Verify iPad 2018 (iOS 12+ Safari) JS syntax compatibility
for (const jsFile of ["slicer3d.js", "catalog.js", "sound.js", "game.js"]) {
  const src = fs.readFileSync(path.join(GAME_DIR, jsFile), "utf8");
  assert.ok(!/catch\s*\{/.test(src), `${jsFile} contains bare catch {} unsupported in iOS 12.0`);
  assert.ok(!/\?\./.test(src), `${jsFile} contains optional chaining unsupported in iOS 12`);
  new vm.Script(src, { filename: jsFile });
}

// Verify real-time 3D arbitrary-plane mesh slicing across all 18 Soft-Clay fruits (16 normal + ice + frenzy)
const planeNormals = [
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0.707, 0.707, 0).normalize(),
  new THREE.Vector3(-0.55, 0.62, 0.56).normalize(),
];

for (const fk of Object.keys(Slicer.FRUITS)) {
  const baseGeo = Slicer.getWholeFruitGeometry(fk);
  assert.ok(baseGeo.attributes.position.count >= 900, `${fk} base mesh should have smooth organic vertex count`);
  const stem = Slicer.createFruitStemGroup(fk);
  assert.ok(stem.children.length >= 1, `${fk} stem group should contain sculpted clay children`);

  for (const n of planeNormals) {
    for (const p0 of [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.02, 0)]) {
      const res = Slicer.sliceFruitGeometry(baseGeo, p0, n);
      assert.ok(res && res.posGeo && res.negGeo, `Failed cleaving ${fk}`);
      for (const halfGeo of [res.posGeo, res.negGeo]) {
        assert.equal(halfGeo.groups.length, 2, `${fk} cleaved half must have peel + jelly flesh groups`);
        assert.ok(halfGeo.groups[0].count > 0 && halfGeo.groups[1].count >= 9, `${fk} cleaved half has empty group`);
        const posArr = halfGeo.attributes.position.array;
        const uvArr = halfGeo.attributes.uv.array;
        for (let i = 0; i < posArr.length; i++) {
          assert.ok(Number.isFinite(posArr[i]), `Non-finite vertex in cleaved ${fk}`);
        }
        for (let i = 0; i < uvArr.length; i++) {
          assert.ok(uvArr[i] >= 0 && uvArr[i] <= 1, `UV out of [0,1] in cleaved ${fk}: ${uvArr[i]}`);
        }
        // Verify closed-loop cap boundary (oriented rim edge vectors sum to zero -> no missing wedge/seam crack!)
        const gs = halfGeo.groups[1].start;
        const gc = halfGeo.groups[1].count;
        let sx = 0, sy = 0, sz = 0;
        for (let v = gs; v < gs + gc; v += 3) {
          const fIdx = (v + 1) * 3;
          const sIdx = (v + 2) * 3;
          sx += posArr[sIdx] - posArr[fIdx];
          sy += posArr[sIdx + 1] - posArr[fIdx + 1];
          sz += posArr[sIdx + 2] - posArr[fIdx + 2];
        }
        assert.ok(Math.hypot(sx, sy, sz) < 1e-4, `Open cap seam on ${fk} for normal ${n.toArray()}`);
        halfGeo.dispose();
      }
    }
  }
}

// Also verify off-center chunk shaving for the Giant 10-Slice Boss Watermelon!
const wmGeo = Slicer.getWholeFruitGeometry("watermelon");
const shaveRes = Slicer.sliceFruitGeometry(wmGeo, new THREE.Vector3(0, 0.38, 0), new THREE.Vector3(0, 1, 0));
assert.ok(shaveRes && shaveRes.posGeo, "Giant watermelon chunk shave failed");
shaveRes.posGeo.dispose();
shaveRes.negGeo.dispose();

console.log("✓ All 18 3D Clay Fruit Ninja meshes, 16 Tianzige Literacy Encyclopedia cards, and iOS 12 syntax checks verified!");
