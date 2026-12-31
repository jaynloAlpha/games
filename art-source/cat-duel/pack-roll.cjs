const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../..');
const frames = Array.from({ length: 16 }, (_, i) => ({
  input: path.join(root, 'target', 'cat-roll', 'wheel-' + String(i + 1).padStart(4, '0') + '.png'),
  left: (i % 4) * 352, top: Math.floor(i / 4) * 352
}));
sharp({ create: { width: 1408, height: 1408, channels: 4, background: '#00000000' } })
  .composite(frames)
  .webp({ quality: 90 })
  .toFile(path.join(root, 'games', 'cat-duel', 'roll.webp'));
