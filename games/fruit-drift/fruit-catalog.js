(function (root,factory) {
 'use strict';
 if (typeof module==='object' && module.exports) module.exports=factory();
 else root.FruitDriftCatalog=factory();
}(typeof window==='undefined'?this:window,function () {
 'use strict';

 var names={apple:'苹果',pear:'梨',orange:'橙子',banana:'香蕉',strawberry:'草莓',watermelon:'西瓜',
  grape:'葡萄',pineapple:'菠萝',mango:'芒果',kiwi:'猕猴桃',peach:'桃子',cherry:'樱桃',blueberry:'蓝莓',
  dragonfruit:'火龙果',pomelo:'柚子',cantaloupe:'哈密瓜',papaya:'木瓜',lychee:'荔枝',longan:'龙眼',
  plum:'李子',persimmon:'柿子',pomegranate:'石榴',coconut:'椰子'};
 var varieties={'apple-green':'apple','pear-yellow':'pear'};
 var alternates={apple:'apple-green',pear:'pear-yellow'};
 var whole=Object.keys(names).slice(3);
 var peels=['banana','watermelon','pineapple','kiwi','dragonfruit','pomelo','lychee','orange'];
 var stones=['peach','mango','cherry','plum','lychee','longan','papaya','pomegranate'];
 var pictures={pear:'pear-green',apple:'apple-red'};
 var groups={
  shape:Object.keys(names),
  cut:whole.concat('orange'),
  peel:peels,
  pit:stones
 };
 function clues(ids,suffix) {
  return ids.map(function (id) { return id+suffix; });
 }
 var atlases={whole:whole,cut:clues(whole,'-cut'),peel:clues(peels,'-peel'),pit:clues(stones,'-pit')};

 function image(id) { return pictures[id] || id; }
 function base(id) { return varieties[id] || id; }
 function question(kind,id) {
  return {
   key:kind+'/'+id, answer:id,
   model:kind==='shape'?(alternates[id] || id):id,
   clue:kind==='shape'?image(id):id+'-'+kind,
   voice:kind==='pit' && (id==='papaya'||id==='pomegranate')?'seed':kind
  };
 }

 return {names:names,whole:whole,atlases:atlases,groups:groups,image:image,base:base,question:question};
}));
