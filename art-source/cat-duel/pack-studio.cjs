// Requires sharp. Bake the orthographic faces, foot and paw pads without changing pivots.
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '../..');
const layers = [];
const models=JSON.parse(require('node:fs').readFileSync(path.join(root,'target','cat-studio','models.json'),'utf8'));
for(const [row,kind] of Object.keys(models).entries()){
  for(const [column,suffix] of ['0','1','2','3','4','5','6','7','-paw','-beans'].entries()){
    const index = row*8 + column;
    layers.push({
      input: path.join(root,'target','cat-studio','v2',kind+suffix+'.png'),
      left: column < 8 ? (index%10)*360 : 3600,
      top: column < 8 ? Math.floor(index/10)*360 : row*288+(column-8)*144
    });
  }
}
sharp({create:{width:3744,height:3600,channels:4,background:'#00000000'}})
  .composite(layers).webp({quality:93,alphaQuality:94})
  .toFile(path.join(root,'games','cat-duel','studio.webp')).then(info=>console.log(info.size));
