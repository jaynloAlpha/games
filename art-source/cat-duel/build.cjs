// Run with node art-source/cat-duel/build.cjs to export both standalone HTML files.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const input = path.join(root, 'games', 'cat-duel');
const output = path.join(root, 'target');
fs.mkdirSync(output, { recursive: true });
function read(name) {
  return fs.readFileSync(path.join(input, name), 'utf8');
}
function bundle(name, html) {
  const packed = html.replace('  <script src="/assets/js/game-load.js?v=1"></script>', '')
    .replace('<base href="../../games/cat-duel/">', '')
    .replace('<link rel="stylesheet" href="duel.css">', () =>
      '<style>' + read('duel.css').replace(' url(terrace.webp) center / 100% 100% no-repeat', '') + '</style>')
    .replace(/<script src="([a-z]+\.js)"><\/script>/g, (_, file) => '<script>' + read(file) + '</script>')
    .replace('studio.webp?v=2','studio.webp')
    .replace(/(terrace|title|roll|studio|tide|mist|snow)\.webp/g, asset =>
      'data:image/webp;base64,' + fs.readFileSync(path.join(input, asset)).toString('base64'));
  fs.writeFileSync(path.join(output, name), packed);
}
bundle('cat-duel.html', read('index.html'));
bundle('cat-duel-visuals.html', fs.readFileSync(path.join(__dirname, 'visual-review.html'), 'utf8'));
