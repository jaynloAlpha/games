// All distances are in world units. Beats are [contact frame, damage] at 60 Hz.
const Roster = (() => {
  const looks = {
    cream: ['fff8df','ffe6bc','dc9c76','693f36','462b30','ab7157','834e39','fff3cd','20c4ff','bcffff','00bcee','16529b','7dffff'],
    shadow:['494561','2b293d','1a192b','292539','161323','1b1829','1c1a2a','5a5163','ffbc19','ffff91','ff4025','a5162a','ffae47'],
    tiger: ['ffce66','f8932f','cb5527','823728','49222a','a14226','b74421','ffe7b8','72ee7e','d7ff83','ff6221','9b2529','ffdc52'],
    baby:  ['fff9ea','fff1cb','eeb68d','f59541','b96338','d08a62','ffe2ad','fff7df','57a363','d7ff9e','ff619e','9e2051','fff49c'],
    snow:  ['ffffff','e5f7ff','a5c9ee','769ccf','49588f','8da6dd','b7cff6','ffffff','6588ff','85ffff','5894ff','4748c2','d7ffff'],
    tank:  ['9eb1ca','7287a1','425673','354360','24314d','324466','596a87','c7d0d6','ff8226','ffff96','ffb31d','b64a1e','fff58a'],
    calico:['fffcf0','fff4d8','dba887','342438','251829','da824d','f19844','fff8e2','77ca55','e3ffae','ff5792','b91753','ffcde7'],
    tux:   ['584659','352638','211e30','1e1c2f','fff5d9','242035','24192e','fff3d3','46efae','a2fffe','10d4ac','0a746d','87ffcb'],
    sand:  ['ffd47b','de8948','bd5836','753329','522332','91442d','9c4229','fff1c0','14dcda','afffe2','19ccc5','186186','ffea62'],
    bamboo:['adc4b0','779b96','47636d','283843','18253b','3b5060','314956','cee0c5','e5ff52','fdffad','72dc49','208563','d4ff72'],
    box:   ['ffe3ed','d8a6c2','b075a6','89477b','674472','915586','bd729b','ffe3de','8b45fb','f2aeff','ff3751','a91046','ffd25c'],
    volt:  ['fff17a','ffca29','f39724','5a3940','342538','bd621f','623339','ffeb93','a14cff','fff1ff','aa47ff','5932a2','fff149']
  };
  const fields = ['top','fur','shade','dark','foot','far','mask','cheek','iris','gleam','ribbon','fold','trim'];
  // Guard + heavy spends half a bar. Each beat defines the frame, damage and paw height.
  function art(name, tip, reach, travel, recovery, ...beats) {
    return {name, tip, beats, reach, travel, start:beats[0][0], end:beats.at(-1)[0]+recovery,
      active:4, stun:16, push:3, stop:4, cost:50};
  }
  // A grounded double quarter-turn. Beats also carry the local strike height.
  // Travel is integrated by drive(). Launch and push apply only to the last beat.
  function skill(name,tip,band,reach,travel,recovery,launch,shove,...beats) {
    return {...art(name,tip,reach,travel,recovery,...beats),band,launch,shove,cost:0};
  }
  const skills = {
    cream:  skill('潮汐回刃','两爪交错，退回安全距离','普通',237,211,24,9,14,[13,7,126],[23,9,76]),
    shadow: skill('穿影折返','滑铲命中穿身，再向上回切','下段',230,236,21,11,16,[9,6,51],[25,12,125,'普通']),
    tiger:  skill('裂地虎落','蓄力跃起，双掌砸穿蹲防','上段',237,216,32,7,24,[23,21,60]),
    baby:   skill('弹簧糖','空中踩两脚，反弹后跳','上段',198,240,31,8,13,[16,6,52],[27,8,47]),
    snow:   skill('霜棱绽','后仰蓄势，冰棱逐级升空','普通',229,182,31,15,14,[14,5,58],[21,5,92],[29,8,114]),
    tank:   skill('铁轨冲车','扛一次轻击，沉肩撞墙','普通',204,285,32,11,39,[19,19,92]),
    calico: skill('花轮碾','贴地滚动三连，弹开收招','下段',184,241,25,8,18,[14,5,50],[22,5,52],[30,7,53]),
    tux:    skill('夜幕飞签','后撤甩出飞牌，可跳过','普通',624,-63,42,7,13,[16,13,100]),
    sand:   skill('剪风腿','跃起避扫，双腿交剪下劈','上段',220,227,33,10,20,[17,6,63],[26,10,54]),
    bamboo: skill('青藤锁','尾尖扫腿，卷回身前甩落','下段',334,109,29,6,-16,[17,7,48],[29,9,46]),
    box:    skill('钟摆乱拳','摇闪切入，左右四连拳','普通',199,190,26,12,23,[12,4,74],[18,4,117],[24,4,67],[31,6,121]),
    volt:   skill('雷走','低身疾驰，延迟引爆电痕','下段',213,301,31,12,21,[12,5,44],[26,10,44])
  };
  skills.shadow.active=6;
  skills.shadow.stun=18;
  // The card travels from the paw out to max range over its active frames.
  skills.tux.active=16;
  // Paths in facing space. Each row defines one attack, including its own
  // contact schedule, not a damage multiplier on the long command.
  function dart(name,band,reach,travel,hop,exit,...beats) {
    return {...skill(name,'快爪命中后可接这招',band,reach,travel,17,0,10,...beats),
      form:'dart',hop,exit,stun:13,finishStun:15,stop:3};
  }
  function riposte(name,reach,travel,slip,hop,shove,...beats) {
    return {...skill(name,'先后撤，再打对手收招','普通',reach,travel,23,6,shove,...beats),
      form:'riposte',slip,hop,exit:-Math.round(slip*.4),finishStun:19};
  }
  function upper(name,reach,travel,hop,launch,...beats) {
    return {...skill(name,'短距离上挑，拦截跳攻','普通',reach,travel,28,launch,15,...beats),
      form:'upper',hop,exit:Math.round(travel*.34),active:6,finishStun:21};
  }
  function pounce(name,reach,travel,hop,exit,...beats) {
    return {...skill(name,'跳过扫腿，打穿蹲防','上段',reach,travel,31,8,24,...beats),
      form:'pounce',hop,exit,finishStun:23};
  }
  const forms={
    cream:[
      dart('掠潮爪','普通',222,181,27,-22,[8,10,97]),
      riposte('汐转弧',239,104,131,40,17,[16,6,78],[23,6,113]),
      upper('月牙升',201,75,128,14,[9,13,119]),
      pounce('浪尖坠',224,246,154,-54,[21,16,73])
    ],
    shadow:[
      {...dart('夜行刃','下段',222,198,0,18,[7,10,48]),active:6},
      {...riposte('藏锋',228,145,155,0,21,[14,13,85]),tip:'潜身躲快爪，反向切入'},
      upper('黑羽翻',214,90,135,14,[8,6,103],[15,8,91]),
      {...pounce('暗鸦落',214,269,118,31,[17,16,71]),end:42}
    ],
    tiger:[
      dart('探山掌','普通',233,174,0,29,[11,12,103]),
      riposte('返山震',236,113,82,0,27,[18,15,98]),
      upper('虎啸挑',218,73,80,16,[12,15,135]),
      pounce('断桥锤',231,228,197,41,[24,20,59])
    ],
    baby:[
      dart('跳豆','普通',192,183,58,-71,[8,4,72],[14,5,83]),
      riposte('躲猫猫',211,142,163,76,12,[16,11,77]),
      upper('蹿天铃',187,85,163,13,[8,11,114]),
      pounce('蹦蹦踩',201,258,168,-115,[22,7,54],[30,8,55])
    ],
    snow:[
      dart('冰面滑','下段',220,168,0,3,[10,10,47]),
      riposte('折霜',238,106,108,23,13,[16,13,92]),
      upper('雪柱冲',216,69,151,15,[10,6,100],[17,8,81]),
      pounce('冰瀑落',231,235,173,-27,[22,18,68])
    ],
    tank:[
      dart('铆钉撞','普通',198,203,0,39,[11,12,89]),
      riposte('回炉顶',205,132,75,0,33,[19,15,93]),
      upper('铁砧升',206,84,74,16,[12,15,121]),
      pounce('千斤坠',209,261,137,55,[23,19,62])
    ],
    calico:[
      dart('滚花球','下段',186,199,21,-43,[10,10,58]),
      riposte('倒卷花',193,137,149,55,19,[16,12,91]),
      upper('樱轮升',192,82,144,14,[10,6,107],[16,7,82]),
      pounce('花毯压',192,245,179,-96,[21,17,71])
    ],
    tux:[
      dart('袖口刺','普通',264,148,0,-31,[8,11,112]),
      riposte('虚礼刺',266,77,185,51,20,[17,15,107]),
      upper('挑礼帽',231,48,88,14,[10,13,137]),
      pounce('燕尾劈',249,209,144,-73,[20,17,88])
    ],
    sand:[
      dart('剪踝踢','下段',213,181,12,13,[10,9,44]),
      riposte('回沙踢',225,124,132,69,20,[17,13,90]),
      upper('风车蹴',205,89,155,14,[10,13,124]),
      pounce('飞砂斧',212,254,194,15,[24,17,64])
    ],
    bamboo:[
      {...dart('拂叶尾','下段',306,93,0,-4,[10,10,47]),active:8},
      {...riposte('回藤鞭',330,19,110,0,-13,[16,13,86]),tip:'退步抽尾，卷近对手'},
      upper('竹梢挑',273,33,63,13,[10,14,134]),
      pounce('落竹鞭',295,164,126,-29,[21,18,80])
    ],
    box:[
      dart('刺拳步','普通',198,179,0,26,[7,4,95],[13,5,109]),
      riposte('摆身拳',211,121,121,0,16,[15,6,76],[21,7,115]),
      upper('顶心拳',195,87,124,15,[9,13,119]),
      pounce('越顶摆',203,253,129,34,[21,17,93])
    ],
    volt:[
      dart('闪电贴','下段',203,224,0,6,[9,9,43]),
      riposte('电光返',221,137,144,34,24,[16,12,82]),
      upper('雷针升',209,81,138,14,[11,14,128]),
      pounce('霹雳压',229,247,206,0,[24,11,48],[31,7,57])
    ]
  };
  const arts = {
    cream:  art('燕返双弧','交叉二连，回爪挑飞',248,237,21,[10,8,78],[19,11,126]),
    shadow: art('贴地穿云','潜身躲快爪再突进',238,281,25,[11,16,52]),
    tiger:  art('碎门掌','推掌接下砸破防',251,199,26,[14,6,116],[26,15,72]),
    baby:   art('蹦床三拍','三连扑后借力跳回',213,232,24,[9,5,78],[17,5,87],[25,7,72]),
    snow:   art('霜刃升空','上挑拦截跳攻',246,221,24,[10,19,137]),
    tank:   art('铜墙靠','扛一次轻击再撞退',222,286,25,[14,20,92]),
    calico: art('回旋花球','弹起后落地追击',216,253,22,[11,8,78],[23,10,76]),
    tux:    art('谢幕刺','后撤再折返刺击',272,239,21,[17,21,104]),
    sand:   art('飞燕劈','腾空避扫再下劈',249,255,25,[16,19,84]),
    bamboo: art('钩月尾','长尾贴地钩回对手',322,118,27,[14,16,51]),
    box:    art('三拍勾拳','左右击腹接上勾拳',219,218,23,[8,4,79],[14,5,89],[21,10,129]),
    volt:   art('余震','两次震地，跳起可避',283,195,24,[13,7,53],[26,10,44])
  };
  // A forward heavy reaches farther but gives the defender six more frames to react.
  const runs = {
    cream:343, shadow:392, tiger:312, baby:352, snow:314, tank:375,
    calico:381, tux:362, sand:364, bamboo:294, box:348, volt:285
  };
  // Throw keyframes: frame, owner's advance and elevation, victim offset and elevation,
  // victim roll in facing space. Both actors share this clock until the release.
  function toss(name, tip, damage, push, launch, ...path) {
    return {name,tip,damage,push,launch,path:[[0,0,0,0,0,0],...path],end:path.at(-1)[0]};
  }
  const throws={
    cream:toss('月牙背投','背身挑起，过肩换边',15,23,9,
      [8,39,0,181,26,-.18],[16,81,0,102,172,-1.14],[24,121,12,-55,217,-2.76],[34,142,0,-283,8,-5.93]),
    shadow:toss('潜影绊','伏地绊脚，穿身反摔',14,25,6,
      [7,68,0,168,0,.18],[13,160,0,67,65,.96],[21,273,0,-82,95,2.34],[29,352,0,-282,12,5.79]),
    tiger:toss('断梁摔','举过头顶，原地重砸',17,16,12,
      [9,46,0,172,30,-.12],[20,71,0,89,226,-1.34],[28,65,30,88,257,-1.65],[37,119,0,278,0,.46]),
    baby:toss('蹦蹦跷板','缩身垫脚，蹬飞对手',13,25,16,
      [8,42,0,169,0,.2],[17,61,0,57,99,-1.39],[23,68,0,81,72,-1.61],[31,-36,53,287,95,-.58]),
    snow:toss('霜花空摔','抱起同跃，空中反扣',15,19,10,
      [8,43,0,161,13,-.17],[17,91,122,145,194,-.72],[25,125,189,128,249,-1.81],[32,165,124,211,107,-3.74],[38,209,29,280,0,-5.92]),
    tank:toss('铁桶搬运','抱腰冲锋，顶向墙角',16,38,12,
      [7,43,0,173,19,-.3],[16,122,15,148,67,-1.04],[25,280,0,148,67,-1.04],[34,387,0,279,42,-.72]),
    calico:toss('樱桃风车','抱成一团，翻滚抛出',14,26,10,
      [8,54,0,164,21,-.22],[15,100,88,55,4,1.1],[22,165,109,-125,103,3.16],[30,235,0,0,195,4.56],[38,288,0,280,17,6.51]),
    tux:toss('谢幕换位','让开半步，引向身后',15,26,8,
      [8,-39,0,218,14,-.32],[17,-71,0,127,116,-1.01],[27,12,0,-62,156,-2.34],[36,66,0,-284,23,-5.62]),
    sand:toss('踏云剪','腾空夹肩，倒翻换边',15,19,11,
      [7,54,35,176,5,.03],[15,133,147,93,0,-.32],[23,257,135,-69,97,-1.68],[31,324,57,-183,138,-3.78],[39,354,0,-283,0,-5.85]),
    bamboo:toss('卷叶索','长尾缠踝，拉倒甩回',14,30,9,
      [8,1,0,249,0,.08],[17,-42,0,139,19,.98],[24,-65,0,143,114,1.79],[34,2,0,288,7,.58]),
    box:toss('贴身双响','压腹蓄势，上勾送飞',15,18,17,
      [7,49,0,184,0,.12],[14,84,0,143,25,-.59],[20,92,0,166,7,.48],[28,141,42,279,75,-.91]),
    volt:toss('雷落螺旋','旋升带起，垂直落雷',16,21,13,
      [7,42,0,170,16,-.4],[16,122,87,123,139,-1.7],[26,169,199,89,215,-3.18],[32,186,136,157,73,-5.12],[38,202,0,281,0,-6.22])
  };
  const bands={cream:'普通',shadow:'下段',tiger:'上段',baby:'上段',snow:'普通',tank:'普通',
    calico:'普通',tux:'普通',sand:'上段',bamboo:'下段',box:'普通',volt:'下段'};
  const finishers = {
    cream:'双弧坠', shadow:'影袭爪', tiger:'虎爪重坠', baby:'弹弓扑',
    snow:'霜刃落', tank:'陨铁头槌', calico:'樱轮坠', tux:'谢幕俯冲',
    sand:'踏风劈', bamboo:'落叶鞭', box:'流星摆拳', volt:'落雷扑'
  };
  function define(kind, name, role, trait, shape, speed, jump, heavy, ultimate) {
    const coat = { name, ink: '#211528', glint: '#fff2c5', ear: '#f08b88' };
    fields.forEach((field, i) => coat[field] = '#' + looks[kind][i]);
    if (kind === 'shadow' || kind === 'tux') Object.assign(coat,{ ink:'#100f20', glint:'#ffb488', ear:'#ba6674' });
    const [width, height, head, tail, arch, tempo] = shape;
    // The long tail remains extended as jumpers land. Recovery still ends on the same frame.
    if(kind==='bamboo')heavy.active=9;
    const rush = { ...heavy, name:'突进·'+heavy.name, start:heavy.start+6, end:heavy.end+12,
      damage:heavy.damage-2, travel:runs[kind] };
    const [dart,riposte,upper,pounce]=forms[kind];
    return { kind, rush, commands:{dart,riposte,upper,pounce,skill:skills[kind]}, toss:throws[kind], band:bands[kind], chaseName:finishers[kind], name, role, trait, width, height, head, tail, arch, tempo, speed, jump, heavy, ultimate, coat, skill:skills[kind], art:arts[kind] };
  }
  function power(name, start, damage, reach, travel, recovery, level = 98) {
    return { name, start, damage, reach, travel, level, active: 6, end: start + recovery, stun: 30, push: 18, stop: 9 };
  }
  function special(name, beats, reach, travel) {
    return { name, beats, reach, travel, start: beats[0][0], end: beats.at(-1)[0] + 19,
      active: 4, stun: 17, push: 3, stop: 3 };
  }
  return [
    define('cream', '奶盖', '均衡', '左右交替，末爪击飞', [1,1,1,1,0,1], 6.4,18.5,
      power('弧光爪',17,15,260,151,30), special('旋风连爪',[[13,4],[20,4],[27,4],[34,4],[41,12]],253,270)),
    define('shadow','乌龙','突袭','穿身换边，折返三闪', [1.03,.91,.97,1.07,-15,1.17], 6.85,19,
      power('潜影滑步',15,16,244,219,25,64), special('夜行三闪',[[12,7],[24,8],[35,12]],250,307)),
    define('tiger','刀疤','重击','双掌蓄力，一击破防', [1.09,1.06,1.05,.73,9,.74], 5.95,17.4,
      power('虎落掌',18,18,268,158,29,111), special('裂岩重压',[[20,29]],269,253)),
    define('baby','米粒','灵巧','连跳四次，贴脸快打', [.81,.75,1.28,.69,-6,1.48], 7.25,19.8,
      power('弹簧扑',16,13,221,183,29,86), special('跳跳糖',[[10,5],[19,5],[28,6],[37,10]],225,280)),
    define('snow','雪团','对空','自下挑起，空中追击', [1,1.03,1.10,1.01,4,.85], 6.25,19.4,
      power('霜月挑',12,19,265,218,22,132), special('冰川双升',[[14,11],[26,17]],253,236)),
    define('tank','铁豆','强攻','低头蓄力，顶住轻击', [1.10,.94,1.15,.63,23,.69], 5.9,16.9,
      power('铁头槌',18,16,232,205,31,86), special('铁壁冲车',[[16,10],[30,18]],244,300)),
    define('calico','花卷','翻滚','弹起越身，再滚压追击', [.95,.93,1.06,.58,1,1.09], 6.55,18.9,
      power('樱花滚',15,17,231,222,24,78), special('樱轮舞',[[14,8],[24,8],[34,11]],234,298)),
    define('tux','墨点','诱敌','退步躲闪，折返两击', [.98,1.05,1,1.07,-8,.95], 6.5,18.3,
      power('回身礼',14,20,267,203,21), special('礼帽戏法',[[18,12],[28,16]],262,261)),
    define('sand','赤豆','跳攻','斜跃飞踢，压低落点', [1.04,1.03,.94,1.06,-15,1.21], 6.65,20,
      power('踏风踢',19,14,236,188,30,80), special('落日飞踢',[[16,10],[28,18]],255,272)),
    define('bamboo','竹影','远攻','长尾横扫，跳跃可避', [1.01,.96,.96,1.19,-9,.88], 6.18,18.6,
      power('扫叶尾',13,17,309,136,24,65), special('翠竹双扫',[[15,12],[30,17]],309,214)),
    define('box','桃酥','连拳','六拳步步紧逼，勾拳收尾', [.93,.89,1.13,.76,4,1.23], 6.7,18.6,
      power('爆裂勾拳',13,18,242,207,23,107), special('流星拳',[[10,3],[16,3],[22,3],[28,4],[34,4],[40,10]],231,269)),
    define('volt','霹雳','震地','高跃雷坠，落地冲击', [1.01,1.01,.98,.96,7,1.08], 6.35,18.8,
      power('落雷震',20,15,271,121,28,65), special('天雷坠',[[22,27]],332,213))
  ];
})();
