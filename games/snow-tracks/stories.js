(function (root) {
  "use strict";

  var SPECIES_KEYS = ["fawn", "fox", "hare", "squirrel", "boar", "bird", "owl", "lynx", "otter"];
  var COVER_KEYS = ["mound", "log", "stump"];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Hand-inked Ligne Claire SVG helpers (paper #faf8f3, blue shadow #9db4cb, crisp ink #141920, ochre #d89643, rust #c84f2e)
  function wrapSvg(inner) {
    return (
      '<svg viewBox="0 0 280 148" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="2" y="2" width="276" height="144" rx="14" fill="#f7f8fb" stroke="#141920" stroke-width="2.5"/>' +
      '<path d="M4 106 Q75 94 146 104 T276 98 L276 144 L4 144 Z" fill="#e6eef7"/>' +
      inner +
      "</svg>"
    );
  }

  // ==================== Chapter 4: Snow Story Theater & Detective Cases (Levels 19 - 24) ====================
  var STORIES = {
    19: {
      id: 19,
      badge: "新旧足迹推理",
      title: "新雪与旧脚印",
      summary: "学会分辨被新雪半盖的浅白旧印与墨色深邃的新脚印。",
      frames: [
        {
          step: "第一幕 · 清晨飘过一场薄雪",
          caption: "昨天小梅花鹿去老树桩旁歇脚，夜里飘下一层薄雪，把旧蹄印盖得浅浅发白。",
          svg: wrapSvg(
            '<ellipse cx="78" cy="118" rx="34" ry="9" fill="#9db4cb" opacity="0.55"/>' +
            '<rect x="64" y="92" width="28" height="24" rx="4" fill="#8b5a2b" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M62 93 Q78 84 94 93" fill="#ffffff" stroke="#141920" stroke-width="2"/>' +
            '<g opacity="0.45" fill="#7a93ad">' +
            '<ellipse cx="128" cy="118" rx="5" ry="9"/><ellipse cx="136" cy="118" rx="5" ry="9"/>' +
            '<ellipse cx="168" cy="112" rx="5" ry="9"/><ellipse cx="176" cy="112" rx="5" ry="9"/>' +
            '<ellipse cx="208" cy="108" rx="5" ry="9"/><ellipse cx="216" cy="108" rx="5" ry="9"/>' +
            "</g>" +
            '<circle cx="110" cy="40" r="3" fill="#9db4cb"/><circle cx="155" cy="52" r="3.5" fill="#9db4cb"/><circle cx="202" cy="36" r="3" fill="#9db4cb"/>'
          ),
        },
        {
          step: "第二幕 · 刚刚踩下的深色新印",
          caption: "太阳出来后，小梅花鹿重新出发去背风的岩石后，踩出了墨色清晰、冰蓝凹边分明的新蹄印！",
          svg: wrapSvg(
            '<g fill="#7a93ad" opacity="0.55">' +
            '<ellipse cx="64" cy="122" rx="7" ry="12"/><ellipse cx="118" cy="114" rx="7" ry="12"/><ellipse cx="174" cy="108" rx="7" ry="12"/>' +
            "</g>" +
            '<g fill="#141920">' +
            '<ellipse cx="60" cy="121" rx="3.2" ry="9"/><ellipse cx="67" cy="121" rx="3.2" ry="9"/>' +
            '<ellipse cx="114" cy="113" rx="3.2" ry="9"/><ellipse cx="121" cy="113" rx="3.2" ry="9"/>' +
            '<ellipse cx="170" cy="107" rx="3.2" ry="9"/><ellipse cx="177" cy="107" rx="3.2" ry="9"/>' +
            "</g>" +
            '<polygon points="214,114 236,62 262,114" fill="#7a93ad" stroke="#141920" stroke-width="2.3"/>' +
            '<circle cx="205" cy="96" r="11" fill="#c97d42" stroke="#141920" stroke-width="2.2"/>'
          ),
        },
        {
          step: "第三幕 · 守林人读印秘诀",
          caption: "记住啦：发白模糊的是旧脚印，墨黑锐利的是刚留下的新脚印！快去接小鹿和雪兔回家吧。",
          svg: wrapSvg(
            '<rect x="38" y="34" width="90" height="76" rx="12" fill="#faf8f3" stroke="#141920" stroke-width="2.2"/>' +
            '<ellipse cx="83" cy="66" rx="6" ry="14" fill="#aebfd1"/><text x="83" y="100" text-anchor="middle" font-size="12" font-weight="800" fill="#5c7692">旧印 · 浅白</text>' +
            '<rect x="152" y="34" width="90" height="76" rx="12" fill="#fde5bd" stroke="#141920" stroke-width="2.2"/>' +
            '<ellipse cx="192" cy="66" rx="4.5" ry="14" fill="#141920"/><ellipse cx="203" cy="66" rx="4.5" ry="14" fill="#141920"/>' +
            '<text x="197" y="100" text-anchor="middle" font-size="12" font-weight="800" fill="#141920">新印 · 深墨 ✓</text>'
          ),
        },
      ],
    },

    20: {
      id: 20,
      badge: "步距与奔跑推理",
      title: "突然加快的脚步",
      summary: "脚印之间的距离会说话：慢走步距密，受惊奔跑时步距会突然拉大近两倍！",
      frames: [
        {
          step: "第一幕 · 悠闲散步的小雪兔",
          caption: "起初，白雪兔在松林里慢悠悠地蹦跳觅食，Y 字脚印一串接一串，间距均匀又紧凑。",
          svg: wrapSvg(
            '<g fill="#141920">' +
            '<circle cx="46" cy="116" r="3.5"/><circle cx="55" cy="112" r="4.5"/>' +
            '<circle cx="76" cy="114" r="3.5"/><circle cx="85" cy="110" r="4.5"/>' +
            '<circle cx="106" cy="112" r="3.5"/><circle cx="115" cy="108" r="4.5"/>' +
            "</g>" +
            '<ellipse cx="164" cy="102" rx="18" ry="13" fill="#ffffff" stroke="#141920" stroke-width="2.3"/>' +
            '<ellipse cx="158" cy="82" rx="4" ry="11" fill="#ffffff" stroke="#141920" stroke-width="2"/>' +
            '<ellipse cx="168" cy="82" rx="4" ry="11" fill="#ffffff" stroke="#141920" stroke-width="2"/>'
          ),
        },
        {
          step: "第二幕 · 啪嗒！树顶掉下大松果",
          caption: "走到大雪松下时，几颗沉甸甸的松果带着积雪砸落下来，把小雪兔吓了一大跳！",
          svg: wrapSvg(
            '<polygon points="106,22 68,78 144,78" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>' +
            '<line x1="106" y1="78" x2="106" y2="112" stroke="#5a3921" stroke-width="8"/>' +
            '<ellipse cx="136" cy="106" rx="9" ry="12" fill="#7c4b27" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M136 78 L136 90 M124 98 L116 92 M148 98 L158 92" stroke="#c84f2e" stroke-width="2.5" stroke-linecap="round"/>'
          ),
        },
        {
          step: "第三幕 · 大步飞奔钻进圆雪包",
          caption: "小雪兔蹬开长长的后腿飞奔起来，脚印步距一下拉宽了两倍，一头钻进远处的圆雪包里喘气呢！",
          svg: wrapSvg(
            '<g fill="#141920">' +
            '<ellipse cx="44" cy="116" rx="4" ry="8"/><ellipse cx="118" cy="108" rx="4.5" ry="9"/><ellipse cx="196" cy="102" rx="4.5" ry="9"/>' +
            "</g>" +
            '<path d="M52 98 Q82 78 110 94 M126 92 Q158 72 188 88" fill="none" stroke="#d89643" stroke-width="2.4" stroke-dasharray="5 4"/>' +
            '<path d="M212 116 Q238 82 264 116 Z" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>'
          ),
        },
      ],
    },

    21: {
      id: 21,
      badge: "三幕雪地剧场",
      title: "雪地上的翅膀印",
      summary: "把赤狐脚印、雪兔跳印与雪地上的扇形翅膀压痕连起来，还原林间惊险一刻！",
      frames: [
        {
          step: "第一幕 · 一前一后的两串脚印",
          caption: "白雪兔蹦蹦跳跳穿过松林，红毛赤狐迈着笔直的一字梅花步，悄悄跟在后面看热闹。",
          svg: wrapSvg(
            '<g fill="#141920">' +
            '<circle cx="48" cy="122" r="4"/><circle cx="78" cy="118" r="4"/><circle cx="108" cy="114" r="4"/>' +
            '<ellipse cx="144" cy="106" rx="4" ry="8"/><ellipse cx="182" cy="102" rx="4" ry="8"/>' +
            "</g>" +
            '<circle cx="90" cy="92" r="11" fill="#df5e26" stroke="#141920" stroke-width="2.2"/>' +
            '<circle cx="196" cy="84" r="10" fill="#ffffff" stroke="#141920" stroke-width="2.2"/>'
          ),
        },
        {
          step: "第二幕 · 猫头鹰掠过雪面！",
          caption: "突然，一只夜巡的大猫头鹰从树冠俯冲掠过，宽大的飞羽在雪地上扫出一对扇形翅膀印，还落下一根斑纹飞羽！",
          svg: wrapSvg(
            '<path d="M88 94 C56 68 42 48 34 34 C58 42 78 58 104 82" fill="#9db4cb" stroke="#141920" stroke-width="2.3"/>' +
            '<path d="M192 94 C224 68 238 48 246 34 C222 42 202 58 176 82" fill="#9db4cb" stroke="#141920" stroke-width="2.3"/>' +
            '<ellipse cx="140" cy="86" rx="18" ry="22" fill="#8b6b4c" stroke="#141920" stroke-width="2.4"/>' +
            '<circle cx="133" cy="80" r="4" fill="#fab94b" stroke="#141920" stroke-width="1.8"/>' +
            '<circle cx="147" cy="80" r="4" fill="#fab94b" stroke="#141920" stroke-width="1.8"/>' +
            '<path d="M100 118 C118 104 162 104 180 118" fill="none" stroke="#5c7692" stroke-width="3"/>'
          ),
        },
        {
          step: "第三幕 · 分头躲藏等守林人",
          caption: "赤狐和白雪兔都被大翅膀吓了一跳，分头大步跑向两侧的倒木和圆雪包。快去把两只小家伙都接回暖屋吧！",
          svg: wrapSvg(
            '<path d="M140 108 L76 88 M140 108 L208 88" stroke="#d89643" stroke-width="2.6" stroke-dasharray="5 4"/>' +
            '<rect x="34" y="76" width="46" height="18" rx="8" fill="#6b4423" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M196 102 Q220 72 244 102 Z" fill="#ffffff" stroke="#141920" stroke-width="2.2"/>'
          ),
        },
      ],
    },

    22: {
      id: 22,
      badge: "雪地小侦探 · 案件一",
      title: "谁偷吃了喂鸟台？",
      summary: "木屋外的喂鸟台空空如也！根据现场三条线索，从三位嫌疑小访客里找出真正的小馋猫。",
      detective: {
        question: "木屋喂鸟台里的松子被谁抱走吃光啦？对照刚才发现的三条雪地线索指认看看：",
        answer: "squirrel",
        solvedHint: "破案啦！就是欧亚红松鼠干的——快顺着东北方那串新鲜的四爪并排印，去大雪松下摇出小松鼠吧！",
        suspects: [
          {
            species: "bird",
            reasonWrong: "喂鸟台下的三趾竹叶印已经被雪盖得浅浅发白，说明雪松鸡是昨天来的，不是今天的小馋猫哦！",
          },
          {
            species: "squirrel",
            reasonRight: "答对啦！树根旁有刚剥开的松果鳞片壳堆，还有墨色清晰的新鲜并排四爪印直通大雪松，正是红松鼠！",
          },
          {
            species: "hare",
            reasonWrong: "白雪兔爱啃嫩树皮，而且现场的新鲜脚印是四颗并排小爪印，不是前二大后二小的 Y 字跳印哦。",
          },
        ],
      },
      frames: [
        {
          step: "第一幕 · 清晨空空的喂鸟台",
          caption: "守林人一早推开门，发现木屋旁喂鸟台里的松子全不见了！台下有一串浅白色的雪松鸡旧脚印。",
          svg: wrapSvg(
            '<rect x="74" y="58" width="46" height="10" rx="3" fill="#d89643" stroke="#141920" stroke-width="2.2"/>' +
            '<line x1="97" y1="68" x2="97" y2="122" stroke="#5a3921" stroke-width="6"/>' +
            '<polygon points="68,58 97,36 126,58" fill="#ffffff" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M150 116 L158 108 M158 118 L158 106 M166 116 L158 108" stroke="#9db4cb" stroke-width="2.5" stroke-linecap="round"/>'
          ),
        },
        {
          step: "第二幕 · 树根下新鲜的松果壳堆",
          caption: "再往旁边看，雪地上散落着一撮刚剥开的红褐色松果鳞片壳，旁边留着深墨色的并排四颗小爪印！",
          svg: wrapSvg(
            '<ellipse cx="104" cy="112" rx="32" ry="11" fill="#9db4cb" opacity="0.45"/>' +
            '<g fill="#8b4c24" stroke="#141920" stroke-width="1.8">' +
            '<ellipse cx="94" cy="110" rx="8" ry="5"/><ellipse cx="110" cy="106" rx="9" ry="5"/><ellipse cx="104" cy="115" rx="8" ry="4.5"/>' +
            "</g>" +
            '<g fill="#141920">' +
            '<circle cx="174" cy="104" r="3.5"/><circle cx="186" cy="104" r="3.5"/><circle cx="177" cy="114" r="3"/><circle cx="183" cy="114" r="3"/>' +
            "</g>"
          ),
        },
        {
          step: "第三幕 · 抱着松果上树的小松鼠",
          caption: "原来红松鼠一早溜来抱走松子，吃饱后顺着大雪松爬回树冠睡回笼觉啦！",
          svg: wrapSvg(
            '<polygon points="186,24 142,96 230,96" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>' +
            '<circle cx="164" cy="82" r="11" fill="#d95b26" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M150 84 Q134 64 152 56" fill="none" stroke="#d95b26" stroke-width="8" stroke-linecap="round"/>'
          ),
        },
      ],
    },

    23: {
      id: 23,
      badge: "雪地小侦探 · 案件二",
      title: "啃树皮的夜访客",
      summary: "松林边的小灌木枝被啃出整齐的斜切口！收集三条线索，揭开夜访客的身份。",
      detective: {
        question: "是谁在夜里把小树枝啃出了整齐的 45° 斜切口？对照三条线索指认看看：",
        answer: "hare",
        solvedHint: "好眼力！只有白雪兔的大门牙能啃出这么整齐的斜切口！快顺着大步飞奔的新脚印去接白雪兔和小野猪吧！",
        suspects: [
          {
            species: "fawn",
            reasonWrong: "小梅花鹿没有上排门牙，啃树枝会留下毛糙的撕痕；而且旁边的小鹿蹄印已经发白变旧啦。",
          },
          {
            species: "hare",
            reasonRight: "完全正确！白雪兔锋利的双排门牙就像小剪刀，啃完树枝后还迈开大步留下一串新鲜的 Y 字跳跳印！",
          },
          {
            species: "boar",
            reasonWrong: "小野猪喜欢用鼻子在雪垄下拱泥土根茎，它的四点悬蹄印在另一边呢。",
          },
        ],
      },
      frames: [
        {
          step: "第一幕 · 像小剪刀剪过的嫩树枝",
          caption: "灌木丛露出亮黄色的整齐 45° 斜切口，雪地上还掉着几片新鲜小木屑。",
          svg: wrapSvg(
            '<line x1="92" y1="124" x2="128" y2="62" stroke="#5a3921" stroke-width="9" stroke-linecap="round"/>' +
            '<ellipse cx="130" cy="60" rx="8" ry="5" transform="rotate(-35 130 60)" fill="#f3bc6c" stroke="#141920" stroke-width="2"/>' +
            '<rect x="144" y="112" width="9" height="5" rx="2" fill="#f3bc6c" stroke="#141920" stroke-width="1.5"/>' +
            '<rect x="160" y="116" width="8" height="5" rx="2" fill="#f3bc6c" stroke="#141920" stroke-width="1.5"/>'
          ),
        },
        {
          step: "第二幕 · 旧鹿印与新跳印",
          caption: "灌木旁虽然有小鹿蹄印，但早已被雪盖得发白；真正新鲜墨黑的是一串步距拉大的 Y 字跳跳印！",
          svg: wrapSvg(
            '<g opacity="0.4" fill="#7a93ad"><ellipse cx="72" cy="112" rx="5" ry="11"/><ellipse cx="81" cy="112" rx="5" ry="11"/></g>' +
            '<g fill="#141920">' +
            '<ellipse cx="142" cy="108" rx="4.5" ry="9"/><ellipse cx="152" cy="108" rx="4.5" ry="9"/><circle cx="147" cy="120" r="3.5"/>' +
            '<ellipse cx="216" cy="102" rx="4.5" ry="9"/><ellipse cx="226" cy="102" rx="4.5" ry="9"/><circle cx="221" cy="114" r="3.5"/>' +
            "</g>"
          ),
        },
        {
          step: "第三幕 · 磨完门牙躲风去",
          caption: "白雪兔磨完门牙，听到风声便大步跳进圆雪包避寒啦！顺便把另一边拱雪的小野猪也接回暖屋吧。",
          svg: wrapSvg(
            '<path d="M100 116 Q140 76 180 116 Z" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>' +
            '<ellipse cx="136" cy="80" rx="4" ry="11" fill="#ffffff" stroke="#141920" stroke-width="2"/>' +
            '<ellipse cx="146" cy="80" rx="4" ry="11" fill="#ffffff" stroke="#141920" stroke-width="2"/>'
          ),
        },
      ],
    },

    24: {
      id: 24,
      badge: "冬林推理终章",
      title: "风雪前的集合哨",
      summary: "暮色风雪渐起，综合运用新旧足迹、奔跑步距、翅膀印与炊烟方向，接三位伙伴归家！",
      frames: [
        {
          step: "第一幕 · 暮色里的纷繁雪印",
          caption: "傍晚大雪将至，林间交织着白天留下的浅白旧脚印与傍晚刚踩出的深色新足迹。",
          svg: wrapSvg(
            '<rect x="2" y="2" width="276" height="98" rx="12" fill="#dcd8ea"/>' +
            '<g opacity="0.42" fill="#7a93ad"><circle cx="66" cy="118" r="5"/><circle cx="96" cy="114" r="5"/></g>' +
            '<g fill="#141920"><circle cx="154" cy="118" r="4.5"/><circle cx="192" cy="112" r="4.5"/><circle cx="232" cy="106" r="4.5"/></g>'
          ),
        },
        {
          step: "第二幕 · 路灯暖光与高空炊烟",
          caption: "点亮沿途的木路灯守护新脚印，拾起干木柴让暖屋烟囱升起高高的墨线炊烟带。",
          svg: wrapSvg(
            '<line x1="88" y1="54" x2="88" y2="118" stroke="#4a2f18" stroke-width="5"/>' +
            '<circle cx="100" cy="64" r="10" fill="#fab94b" stroke="#141920" stroke-width="2"/>' +
            '<path d="M188 92 C192 68 214 54 246 42" fill="none" stroke="#141920" stroke-width="10" stroke-linecap="round"/>' +
            '<path d="M188 92 C192 68 214 54 246 42" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>'
          ),
        },
        {
          step: "第三幕 · 炉火边的故事会",
          caption: "小梅花鹿、赤狐和雪松鸡排成一串温暖的小尾巴，跟着真正的雪原小侦探平安回屋烤火咯！",
          svg: wrapSvg(
            '<rect x="96" y="54" width="88" height="58" rx="6" fill="#c9883e" stroke="#141920" stroke-width="2.4"/>' +
            '<polygon points="86,56 140,24 194,56" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>' +
            '<rect x="130" y="72" width="20" height="20" rx="3" fill="#fab94b" stroke="#141920" stroke-width="2"/>'
          ),
        },
      ],
    },

    // ==================== Chapter 5: New Homestead Visitors (Levels 25 - 27) ====================
    25: {
      id: 25,
      badge: "新访客图鉴 · 白雪鸮",
      title: "高桩上的白雪鸮",
      summary: "认识猛禽独特的 X 字对生爪印，迎接金琥珀眼睛的北极白雪鸮！",
      frames: [
        {
          step: "第一幕 · 和竹叶印不同的 X 字爪印",
          caption: "雪松鸡的三根脚趾都朝前，而这串新脚印前后各伸出两根脚趾，像一个个对称的小 X 字！",
          svg: wrapSvg(
            '<rect x="38" y="34" width="90" height="76" rx="12" fill="#faf8f3" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M83 52 L83 78 M83 74 L70 58 M83 74 L96 58" stroke="#7a93ad" stroke-width="4" stroke-linecap="round"/>' +
            '<text x="83" y="100" text-anchor="middle" font-size="11.5" font-weight="800" fill="#5c7692">松鸡 · 三趾朝前</text>' +
            '<rect x="152" y="34" width="90" height="76" rx="12" fill="#fde5bd" stroke="#141920" stroke-width="2.2"/>' +
            '<path d="M185 52 L209 78 M209 52 L185 78" stroke="#141920" stroke-width="4.5" stroke-linecap="round"/>' +
            '<text x="197" y="100" text-anchor="middle" font-size="11.5" font-weight="800" fill="#141920">白雪鸮 · X 字印 ✓</text>'
          ),
        },
        {
          step: "第二幕 · 树桩旁的斑纹飞羽",
          caption: "白雪鸮喜欢站在视野开阔的高桩或老树桩上眺望雪原，脚边还落着洁白带墨斑的飞羽。",
          svg: wrapSvg(
            '<rect x="116" y="78" width="44" height="36" rx="5" fill="#7c4b27" stroke="#141920" stroke-width="2.3"/>' +
            '<ellipse cx="138" cy="58" rx="19" ry="22" fill="#ffffff" stroke="#141920" stroke-width="2.4"/>' +
            '<circle cx="131" cy="52" r="4" fill="#fab94b" stroke="#141920" stroke-width="1.8"/>' +
            '<circle cx="145" cy="52" r="4" fill="#fab94b" stroke="#141920" stroke-width="1.8"/>'
          ),
        },
        {
          step: "第三幕 · 飞回暖屋高栖鸟屋",
          caption: "只要在暖屋雪院里搭起「松木高栖鸟屋」，白雪鸮就会常驻在院子里陪大家过冬啦！",
          svg: wrapSvg(
            '<line x1="140" y1="54" x2="140" y2="126" stroke="#5a3921" stroke-width="7"/>' +
            '<rect x="116" y="34" width="48" height="32" rx="5" fill="#d89643" stroke="#141920" stroke-width="2.2"/>' +
            '<polygon points="108,36 140,16 172,36" fill="#ffffff" stroke="#141920" stroke-width="2.2"/>' +
            '<circle cx="140" cy="50" r="7" fill="#141920"/>'
          ),
        },
      ],
    },

    26: {
      id: 26,
      badge: "新访客图鉴 · 小猞猁",
      title: "穿雪鞋的小猞猁",
      summary: "对比狐狸与猫科脚印：小猞猁走路会把指甲收起来，留下一串圆滚滚的无爪雪鞋掌印！",
      frames: [
        {
          step: "第一幕 · 没有爪尖点的大圆梅花印",
          caption: "狐狸是犬科动物，脚印偏窄；而猫科的小猞猁走路时把爪尖收进厚肉垫，脚印又大又圆，像天然大雪鞋！",
          svg: wrapSvg(
            '<g fill="#141920">' +
            '<ellipse cx="98" cy="96" rx="14" ry="10"/><circle cx="80" cy="80" r="5.5"/><circle cx="92" cy="70" r="5.5"/><circle cx="105" cy="70" r="5.5"/><circle cx="116" cy="81" r="5.5"/>' +
            "</g>" +
            '<ellipse cx="192" cy="84" rx="22" ry="20" fill="#e5bd7b" stroke="#141920" stroke-width="2.3"/>' +
            '<line x1="176" y1="66" x2="172" y2="48" stroke="#141920" stroke-width="3.5" stroke-linecap="round"/>' +
            '<line x1="208" y1="66" x2="212" y2="48" stroke="#141920" stroke-width="3.5" stroke-linecap="round"/>'
          ),
        },
        {
          step: "第二幕 · 两撮神气的黑墨耳簇毛",
          caption: "小猞猁耳朵尖立着两撮黑墨笔尖一样的毛簇，帮它听清雪层下的细微声音，短尾巴尖也像蘸了黑墨水。",
          svg: wrapSvg(
            '<polygon points="118,72 128,44 138,72" fill="#e5bd7b" stroke="#141920" stroke-width="2.2"/>' +
            '<polygon points="142,72 152,44 162,72" fill="#e5bd7b" stroke="#141920" stroke-width="2.2"/>' +
            '<line x1="128" y1="44" x2="128" y2="28" stroke="#141920" stroke-width="3.5" stroke-linecap="round"/>' +
            '<line x1="152" y1="44" x2="152" y2="28" stroke="#141920" stroke-width="3.5" stroke-linecap="round"/>' +
            '<circle cx="140" cy="86" r="22" fill="#e5bd7b" stroke="#141920" stroke-width="2.3"/>'
          ),
        },
        {
          step: "第三幕 · 干草垛边的暖阳午睡",
          caption: "在暖屋雪院里堆起金黄松软的「暖暖干草垛」，小猞猁就会蜷在草垫边晒太阳打呼噜啦！",
          svg: wrapSvg(
            '<path d="M92 118 Q140 42 188 118 Z" fill="#e5bd5b" stroke="#141920" stroke-width="2.4"/>' +
            '<path d="M112 76 Q140 48 168 76 Z" fill="#ffffff" stroke="#141920" stroke-width="2.2"/>'
          ),
        },
      ],
    },

    27: {
      id: 27,
      badge: "新访客图鉴 · 小水獭",
      title: "肚皮滑雪的小水獭",
      summary: "追踪五趾扇形蹼印与有趣的肚皮滑雪槽，邀请三位新朋友共赴冬至灯笼夜！",
      frames: [
        {
          step: "第一幕 · 脚印中间怎么有一条滑道？",
          caption: "雪地上除了五颗像小扇子一样张开的圆趾蹼印，中间还拖着一条圆润光滑的冰蓝凹槽！",
          svg: wrapSvg(
            '<path d="M46 112 Q136 96 232 108" fill="none" stroke="#9db4cb" stroke-width="12" stroke-linecap="round"/>' +
            '<g fill="#141920">' +
            '<circle cx="72" cy="96" r="4"/><circle cx="78" cy="92" r="4"/><circle cx="84" cy="96" r="4"/>' +
            '<circle cx="164" cy="88" r="4"/><circle cx="170" cy="84" r="4"/><circle cx="176" cy="88" r="4"/>' +
            "</g>"
          ),
        },
        {
          step: "第二幕 · 哧溜！用圆肚皮当雪橇",
          caption: "原来溪谷小水獭最爱玩雪啦——助跑两步就收起小短腿，用滑溜溜的圆肚皮在雪坡上『哧溜』滑出老远！",
          svg: wrapSvg(
            '<ellipse cx="146" cy="96" rx="34" ry="15" fill="#6b442a" stroke="#141920" stroke-width="2.3"/>' +
            '<circle cx="180" cy="90" r="13" fill="#6b442a" stroke="#141920" stroke-width="2.3"/>' +
            '<path d="M74 106 L108 102 M64 96 L98 94" stroke="#7a93ad" stroke-width="3" stroke-linecap="round"/>'
          ),
        },
        {
          step: "第三幕 · 冬至灯笼夜大团圆",
          caption: "接齐白雪鸮、小猞猁和小水獭，去「暖屋雪院」搭好四座建筑、点亮冬至灯笼夜，九位伙伴一起围炉过冬至！",
          svg: wrapSvg(
            '<rect x="2" y="2" width="276" height="104" rx="12" fill="#d8d4e8"/>' +
            '<circle cx="78" cy="56" r="9" fill="#fab94b" stroke="#141920" stroke-width="2"/>' +
            '<circle cx="140" cy="48" r="10" fill="#fab94b" stroke="#141920" stroke-width="2"/>' +
            '<circle cx="202" cy="56" r="9" fill="#fab94b" stroke="#141920" stroke-width="2"/>' +
            '<path d="M56 44 Q140 66 224 44" fill="none" stroke="#141920" stroke-width="2"/>'
          ),
        },
      ],
    },
  };

  // ==================== Hide & Seek Compact Share-Code Codec (SNOW-...) ====================
  function qCoord(v) {
    return clamp(Math.round((v + 24.0) / 0.38), 0, 127);
  }

  function uqCoord(b) {
    return Number(((b & 0x7f) * 0.38 - 24.0).toFixed(2));
  }

  function toBase64Url(bytes) {
    var bin = "";
    for (var i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromBase64Url(str) {
    var b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function resamplePoints(pts, maxPts) {
    if (pts.length <= maxPts) return pts;
    var out = [pts[0]];
    var inner = maxPts - 2;
    for (var i = 1; i <= inner; i++) {
      var idx = Math.round((i / (inner + 1)) * (pts.length - 1));
      out.push(pts[idx]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function encodeHidePuzzle(puzzle) {
    var spIdx = Math.max(0, SPECIES_KEYS.indexOf(puzzle.species));
    var cvIdx = Math.max(0, COVER_KEYS.indexOf(puzzle.coverKind || "mound"));
    var weather = clamp(puzzle.weather || 0, 0, 2);
    var seed = (puzzle.seed || 2026) & 0xffff;
    var pts = resamplePoints(puzzle.points || [], 42);
    var decs = (puzzle.decoys || []).slice(0, 3);

    var buf = new Uint8Array(8 + decs.length * 4 + pts.length * 2);
    var o = 0;
    buf[o++] = 1; // codec version 1 (bit 7 of flags carries spIdx bit 3 for 9+ species!)
    buf[o++] = (weather & 0x03) | ((spIdx & 0x07) << 2) | ((cvIdx & 0x03) << 5) | ((spIdx & 0x08) << 4);
    buf[o++] = seed & 0xff;
    buf[o++] = (seed >> 8) & 0xff;
    buf[o++] = qCoord(puzzle.hideX);
    buf[o++] = qCoord(puzzle.hideZ);
    buf[o++] = decs.length;
    for (var d = 0; d < decs.length; d++) {
      buf[o++] = qCoord(decs[d].x);
      buf[o++] = qCoord(decs[d].z) | ((decs[d].kind ? 1 : 0) << 7);
      buf[o++] = qCoord(decs[d].endX);
      buf[o++] = qCoord(decs[d].endZ);
    }
    buf[o++] = pts.length;
    for (var p = 0; p < pts.length; p++) {
      buf[o++] = qCoord(pts[p][0]) | (pts[p][2] ? 0x80 : 0);
      buf[o++] = qCoord(pts[p][1]);
    }
    return "SNOW-" + toBase64Url(buf);
  }

  function decodeHidePuzzle(rawCode) {
    if (!rawCode || typeof rawCode !== "string") return null;
    var clean = rawCode.trim();
    var m = clean.match(/SNOW-([A-Za-z0-9_-]{10,})/);
    var payload = m ? m[1] : clean.replace(/^SNOW-/i, "");
    try {
      var buf = fromBase64Url(payload);
      if (buf.length < 10 || buf[0] !== 1) return null;
      var o = 1;
      var flags = buf[o++];
      var weather = flags & 0x03;
      var spIdx = ((flags >> 2) & 0x07) | ((flags >> 4) & 0x08);
      var cvIdx = (flags >> 5) & 0x03;
      var seed = buf[o++] | (buf[o++] << 8);
      var hideX = uqCoord(buf[o++]);
      var hideZ = uqCoord(buf[o++]);
      var nDec = buf[o++];
      if (nDec > 4 || o + nDec * 4 >= buf.length) return null;
      var decoys = [];
      for (var d = 0; d < nDec; d++) {
        var dx = uqCoord(buf[o++]);
        var dzByte = buf[o++];
        var dz = uqCoord(dzByte);
        var kind = (dzByte & 0x80) ? 1 : 0;
        var ex = uqCoord(buf[o++]);
        var ez = uqCoord(buf[o++]);
        decoys.push({ x: dx, z: dz, endX: ex, endZ: ez, kind: kind });
      }
      var nPts = buf[o++];
      if (nPts < 2 || nPts > 64 || o + nPts * 2 > buf.length) return null;
      var points = [];
      for (var p = 0; p < nPts; p++) {
        var bx = buf[o++];
        var bz = buf[o++];
        points.push([uqCoord(bx), uqCoord(bz), (bx & 0x80) ? 1 : 0]);
      }
      return {
        seed: seed,
        weather: clamp(weather, 0, 2),
        species: SPECIES_KEYS[clamp(spIdx, 0, SPECIES_KEYS.length - 1)],
        coverKind: COVER_KEYS[clamp(cvIdx, 0, COVER_KEYS.length - 1)],
        hideX: hideX,
        hideZ: hideZ,
        points: points,
        decoys: decoys,
      };
    } catch (e) {
      return null;
    }
  }

  // Built-in Grandpa Ranger Challenge Puzzles so solo kids/parents can try Seek Mode right away!
  var PRESET_PUZZLES = [
    {
      title: "守林人爷爷的谜题 ① · 真假岔路寻狐踪",
      puzzle: {
        seed: 2026,
        weather: 0,
        species: "fox",
        coverKind: "log",
        hideX: 11.4,
        hideZ: -8.2,
        points: [
          [-1.0, 3.2, 0], [1.4, 5.0, 0], [4.6, 4.4, 0], [7.2, 1.8, 0],
          [9.4, -1.6, 1], [10.8, -5.2, 1], [11.4, -8.2, 1],
        ],
        decoys: [
          { x: 4.6, z: 4.4, endX: 5.2, endZ: 10.6, kind: 0 },
          { x: 7.2, z: 1.8, endX: 13.0, endZ: 3.4, kind: 1 },
        ],
      },
    },
    {
      title: "守林人爷爷的谜题 ② · 暮色雪包捉迷藏",
      puzzle: {
        seed: 3188,
        weather: 2,
        species: "hare",
        coverKind: "mound",
        hideX: -12.0,
        hideZ: 7.8,
        points: [
          [-1.0, 3.2, 0], [-3.8, 2.2, 0], [-6.6, -0.4, 0], [-9.2, 1.8, 1],
          [-11.2, 4.8, 1], [-12.0, 7.8, 1],
        ],
        decoys: [
          { x: -6.6, z: -0.4, endX: -8.8, endZ: -6.8, kind: 0 },
          { x: -9.2, z: 1.8, endX: -15.0, endZ: 0.6, kind: 1 },
        ],
      },
    },
  ];

  root.SnowTracksStories = {
    byLevel: function (lvlId) {
      return STORIES[lvlId] || null;
    },
    encodeHidePuzzle: encodeHidePuzzle,
    decodeHidePuzzle: decodeHidePuzzle,
    PRESETS: PRESET_PUZZLES,
  };
})(window);
