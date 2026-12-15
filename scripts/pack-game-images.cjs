// Run with Node and sharp after updating the two large transparent sprite sets.
// Keep originals for browsers which do not advertise WebP.
const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

async function pack(game, names) {
  const dir = path.join(__dirname, "..", "games", game, "assets");
  let before = 0, after = 0;
  for (const name of names) {
    const file = path.join(dir, name + ".png");
    const bytes = (await fs.stat(file)).size;
    const result = await sharp(file).webp({quality: 91, alphaQuality: 100, effort: 5}).toBuffer();
    if (result.length < bytes * .85) {
      await fs.writeFile(file + ".webp", result);
      before += bytes;
      after += result.length;
    }
  }
  console.log(game, before, "->", after, "bytes");
}
(async () => {
  await pack("whack-a-mole", ["heroes", "monsters", "props", "town", "forest", "harbor",
    "screen-glass", "front-blast", "ui-heart", "ui-pause", "ui-sound", "ui-panel-v3", "ui-play-v3", "ui-sign", "ui-sun", "ui-star"]);
  await pack("rolling-lab", ["ball-red", "ball-blue", "bell-goal", "basket-goal", "flag",
    "surface-wood", "surface-felt", "surface-grass", "next-button", "pause-button",
    "cushion", "height-handle", "reward-star", "bear-cheer", "bear", "fan", "domino",
    "captain", "captain-cheer", "launch-button", "replay-button", "paw-print", "hand-guide"]);
})().catch(err => { console.error(err); process.exitCode = 1; });
