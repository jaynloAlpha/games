(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ClayFruitCatalog = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // 「我的 3D 软陶水果图鉴」识字卡数据：汉字 + 声调拼音 + 英文 + 外皮/果肉特征 + 儿歌
  var ORDER = [
    "watermelon",
    "orange",
    "kiwi",
    "strawberry",
    "apple",
    "mango",
    "dragon",
    "berry",
    "peach",
    "lemon",
    "pear",
    "pineapple",
    "coconut",
    "pomegranate",
    "avocado",
    "melon",
  ];

  var ENTRIES = {
    watermelon: {
      chars: ["西", "瓜"],
      pinyin: ["xī", "guā"],
      en: "Watermelon",
      color: "#2f9e44",
      outer: "绿皮 · 深浅条纹",
      inner: "红果肉 · 黑籽籽",
      rhyme: ["圆圆西瓜绿衣裳，", "深深浅浅花条纹，", "切开一看红肚皮，", "黑黑籽儿藏里面。"],
    },
    orange: {
      chars: ["橙", "子"],
      pinyin: ["chéng", "zi"],
      en: "Orange",
      color: "#f76707",
      outer: "橙色 · 小坑坑",
      inner: "一瓣瓣 · 像太阳",
      rhyme: ["橙子穿件橙衣裳，", "小小坑坑满身上，", "切开像个小太阳，", "一瓣一瓣甜又香。"],
    },
    kiwi: {
      chars: ["猕", "猴", "桃"],
      pinyin: ["mí", "hóu", "táo"],
      en: "Kiwi",
      color: "#5c940d",
      outer: "棕色 · 毛茸茸",
      inner: "绿果肉 · 黑籽圈",
      rhyme: ["猕猴桃，毛茸茸，", "棕色外衣像小熊，", "切开绿色亮晶晶，", "黑籽围成一圈圈。"],
    },
    strawberry: {
      chars: ["草", "莓"],
      pinyin: ["cǎo", "méi"],
      en: "Strawberry",
      color: "#e03131",
      outer: "红色 · 小芝麻点",
      inner: "爱心形 · 白芯芯",
      rhyme: ["草莓红红像爱心，", "身上点点小芝麻，", "头戴一顶绿帽子，", "切开里面白又红。"],
    },
    apple: {
      chars: ["苹", "果"],
      pinyin: ["píng", "guǒ"],
      en: "Apple",
      color: "#c92a2a",
      outer: "红皮 · 小果柄",
      inner: "白果肉 · 星星籽",
      rhyme: ["红红苹果圆溜溜，", "一根小柄头上留，", "切开藏着小星星，", "每天一个身体好。"],
    },
    mango: {
      chars: ["芒", "果"],
      pinyin: ["máng", "guǒ"],
      en: "Mango",
      color: "#f08c00",
      outer: "金黄 · 胖腰身",
      inner: "黄果肉 · 丝丝甜",
      rhyme: ["芒果芒果金灿灿，", "胖胖身子弯又弯，", "切开果肉黄澄澄，", "又香又甜真好看。"],
    },
    dragon: {
      chars: ["火", "龙", "果"],
      pinyin: ["huǒ", "lóng", "guǒ"],
      en: "Dragon Fruit",
      color: "#d6336c",
      outer: "粉红皮 · 绿叶片",
      inner: "白果肉 · 黑芝麻",
      rhyme: ["火龙果，粉红衣，", "绿色叶片像火苗，", "切开白白软果肉，", "黑色芝麻满身跑。"],
    },
    berry: {
      chars: ["蓝", "莓"],
      pinyin: ["lán", "méi"],
      en: "Blueberry",
      color: "#5f3dc4",
      outer: "蓝紫色 · 小星花",
      inner: "紫果肉 · 星星芯",
      rhyme: ["蓝莓小小圆又圆，", "蓝紫外衣白霜沾，", "头顶一朵小星花，", "一口一颗酸又甜。"],
    },
    peach: {
      chars: ["水", "蜜", "桃"],
      pinyin: ["shuǐ", "mì", "táo"],
      en: "Peach",
      color: "#f06595",
      outer: "粉色 · 细绒毛",
      inner: "黄果肉 · 硬桃核",
      rhyme: ["水蜜桃，粉嘟嘟，", "细细绒毛软乎乎，", "切开果肉甜汁多，", "中间藏着硬核核。"],
    },
    lemon: {
      chars: ["柠", "檬"],
      pinyin: ["níng", "méng"],
      en: "Lemon",
      color: "#e6b400",
      outer: "黄色 · 两头尖",
      inner: "车轮瓣 · 酸溜溜",
      rhyme: ["黄黄柠檬椭圆形，", "两头尖尖小鼻头，", "切开好像车轮子，", "酸得眯眼皱眉头。"],
    },
    pear: {
      chars: ["香", "梨"],
      pinyin: ["xiāng", "lí"],
      en: "Pear",
      color: "#82a516",
      outer: "黄绿 · 上小下大",
      inner: "白果肉 · 星形芯",
      rhyme: ["香梨香梨黄绿皮，", "上面小来下面大，", "切开果肉白又嫩，", "咬一口来水汪汪。"],
    },
    pineapple: {
      chars: ["菠", "萝"],
      pinyin: ["bō", "luó"],
      en: "Pineapple",
      color: "#e8a200",
      outer: "鳞片铠甲 · 绿叶冠",
      inner: "黄果肉 · 圆圆芯",
      rhyme: ["菠萝穿着铠甲衣，", "头上绿叶尖又齐，", "切开果肉黄灿灿，", "酸酸甜甜真欢喜。"],
    },
    coconut: {
      chars: ["椰", "子"],
      pinyin: ["yē", "zi"],
      en: "Coconut",
      color: "#8b5a2b",
      outer: "棕色 · 硬壳毛",
      inner: "白椰肉 · 椰子汁",
      rhyme: ["椰子椰子棕毛衣，", "硬硬外壳敲不动，", "打开里面白果肉，", "还有椰汁甜丝丝。"],
    },
    pomegranate: {
      chars: ["石", "榴"],
      pinyin: ["shí", "liu"],
      en: "Pomegranate",
      color: "#c2255c",
      outer: "红皮 · 小皇冠",
      inner: "红宝石籽 · 一格格",
      rhyme: ["石榴头戴小皇冠，", "红红外衣亮闪闪，", "切开满屋红宝石，", "一颗一颗挤成团。"],
    },
    avocado: {
      chars: ["牛", "油", "果"],
      pinyin: ["niú", "yóu", "guǒ"],
      en: "Avocado",
      color: "#2b8a3e",
      outer: "深绿 · 疙瘩皮",
      inner: "黄绿肉 · 大圆核",
      rhyme: ["牛油果像小葫芦，", "疙瘩外衣绿乎乎，", "切开果肉黄绿色，", "中间圆核大肚肚。"],
    },
    melon: {
      chars: ["哈", "密", "瓜"],
      pinyin: ["hā", "mì", "guā"],
      en: "Cantaloupe",
      color: "#e8590c",
      outer: "米色 · 网格纹",
      inner: "橙果肉 · 籽儿排排",
      rhyme: ["哈密瓜，网格衣，", "浅浅花纹织满身，", "切开果肉橙又甜，", "中间籽儿排排站。"],
    },
  };

  function nameOf(key) {
    var e = ENTRIES[key];
    return e ? e.chars.join("") : "";
  }

  return {
    ORDER: ORDER,
    ENTRIES: ENTRIES,
    nameOf: nameOf,
  };
});
