// Zone order is shared by the atlas, journal, discoveries and saved world.
(function(T){
  'use strict';
  T.areas=[
    ['石泉广场',8,4,'泉','钟楼、信箱和旅人'],['苹果农庄',-14.36,2.08,'果','菜园与会关门的农夫'],
    ['面包街',-19,17,'麦','烤炉、后厨与小吃摊'],['邮局小巷',19,18,'信','送错的包裹与秘密花园'],
    ['风车牧场',-15,-15,'风','羊圈和牧羊犬'],['森林营地',19,-14,'林','松鼠、帐篷与树洞'],
    ['湖畔码头',5,20.5,'湖','小船、鸭群与芦苇鹅窝']
  ];
  T.area=p=>p.z>=16.9&&p.x>=-12.7&&p.x<10?6:p.z>11?(p.x<0?2:3):p.z< -10?(p.x<0?4:5):p.x<0?1:0;
  T.people=[
    ['Baker','面包师可可',[[-18.51,15.46,.57,'和面'],[-21.55,16.22,-2.43,'看炉火'],[-18.29,18.21,1.65,'摆盘']]],
    ['Gardener','园丁小葵',[[17.1,18.7,1.5,'修花圃'],[20,15.6,3.12,'整理包裹'],[22,19,0,'浇花']]],
    ['Shepherd','牧羊人阿牧',[[-15,-16,-2.8,'数羊'],[-19,-14.2,-1.2,'照看羊群'],[-12,-13,.4,'检查围栏']]],
    ['Ranger','护林员青禾',[[18,-16,2.2,'搭帐篷'],[20,-13,1.3,'看松鼠'],[15,-14,-1.5,'巡林']]],
    ['Fisher','渔夫川叔',[[5.5,21,-1.6,'垂钓'],[7,19,2.2,'收鱼篓'],[6.6,23,-1.5,'收线']]],
    ['Gran','林奶奶',[[14.7,18.1,2.1,'织围巾'],[13,16.7,0,'喂鸟'],[16,19,1.8,'晒太阳']]],
    ['Kid','小满',[[-15,18.2,.6,'踢球'],[-12.7,16,-1.2,'追蝴蝶'],[-17,20,-1.3,'吹泡泡']]]
  ];
  // id, name, instructions, item (optional), destination, journal page
  T.moreJobs=[
    ['toast','早起的面包','把街口的可颂塞进烤炉','roll','oven',2],
    ['flour','白色脚印','踩一脚面粉，再走出一串白脚印',null,'flourBag',2],
    ['crash','叮铃哐啷','展翅掀翻露天餐桌上的碟子',null,'plates',2],
    ['cafeBirds','小鸟包场','把可颂放在餐桌上招来小鸟','roll','plates',2],
    ['ball','传球给小满','把皮球推给小满',null,'football',2],
    ['kitchen','后厨探险','低头钻进烤炉旁的备餐棚',null,'awning',2],
    ['mail','投错门牌','把蓝色包裹送进红信箱','parcel','redbox',3],
    ['unlock','钥匙转一转','用铜钥匙打开花园门','key','lock',3],
    ['wash','泡泡大作战','把肥皂丢进洗衣盆','soap','tub',3],
    ['bloom','奶奶的花篮','把广场的花束插进藤篮','bouquet','basket',3],
    ['pull','彩旗飘飘','拖动晾衣绳上的布到花园旗杆','sheet','pole',3],
    ['specs','找回眼镜','把眼镜送到奶奶的椅子','glasses','chair',3],
    ['pen','放羊啦','拉开羊圈门，等羊群跑出来',null,'fold',4],
    ['whistle','牧羊犬集合','摇响牧铃，召回狗和羊',null,'chime',4],
    ['wool','蓬松快递','把羊毛送进风车下的木箱','fleece','millBox',4],
    ['grazing','苹果领队','把农庄苹果放进牧场食槽','apple','trough',4],
    ['gust','风车加速','在风车下展翅带动叶片',null,'sail',4],
    ['slide','干草滑梯','推一下草捆，让它滚下山坡',null,'bale',4],
    ['nuts','松鼠仓库','给树洞送去一颗榛子','nut','hollow',5],
    ['tent','帐篷里有谁','在帐篷前嘎叫惊起小兔',null,'tent',5],
    ['trail','林中小径','低头钻过树根下的密道',null,'tunnel',5],
    ['fire','晚餐开锅','把蘑菇送进营地炖锅','cap','pot',5],
    ['echo','空谷回声','对着山谷的木喇叭嘎叫',null,'horn',5],
    ['kite','起飞吧','把风筝从森林带到风车脚下','kite','sail',5],
    ['catch','偷鱼的鹅','把鱼送到岸边猫碗','fish','bowl',6],
    ['boot','今天钓到靴子','把旧靴子挂到钓竿上','shoe','rod',6],
    ['boat','湖心兜风','坐上小木船漂一圈',null,'boat',6],
    ['watch','水下金光','到湖心的金光处潜水寻表',null,'glint',6],
    ['ducks','小鸭过码头','把面包送到荷叶边引来鸭群','bread','lily',6],
    ['nest','我的秘密基地','在芦苇里的鹅窝摆一件收藏品',null,'nest',6],
    ['picnic','全镇最丰盛的野餐','把野餐布、可颂、苹果、奶酪、鱼和花束送到湖边','cloth','picnic',6]
  ];
  T.feast=['cloth','roll','apple','cheese','fish','bouquet'];
  T.secrets=[
    ['roam','七区旅行家','走遍七个区域'],['shade','草丛里的声音','在花丛中嘎叫'],['spy','无声无息','轻步偷走没人看见的东西'],
    ['bathe','带货游泳','叼着东西游泳'],['diver','水下逃脱','被追赶时潜水'],['choir','大合唱','一次叫来两位居民'],
    ['rain','雨中曲','在小雨里嘎叫'],['bow','追虹者','彩虹出现时展翅'],['owl','夜猫子','夜晚来到森林'],
    ['bridge','桥上歌手','在三座桥上分别嘎叫'],['chef','苹果派','把苹果送进烤炉'],['soap','泡泡泉','把肥皂丢进石泉'],
    ['express','千里送信','把广场的信交到邮局'],['wet','漂流瓶','让漂浮物顺流漂走'],['dinner','鱼群开饭','在水中放下面包'],
    ['key','钥匙开花','将钥匙藏进广场的花丛'],['friend','动物朋友','喂过四种动物'],['flock','牧场大乱','放羊后立刻推草捆'],
    ['loot','寻宝小能手','收集十件纪念品'],['gallery','鹅窝博物馆','摆满六个位置'],['mischief','头号麻烦','被五个不同居民发现'],
    ['dip','冒泡的帽子','叼着帽子潜水'],['echo','山谷应答','在山顶听见回声'],['sunrise','一日之计','经历一次日出']
  ];
  // An object can have multiple uses. Defaults are the first entry in each row.
  T.cargo=[
    ['roll','可颂','Croissant',-18,16.3,3,'oven plates picnic bowl lily'],
    ['sheet','晾衣布','Cloth',22,17,4,'pole tub'],['soap','肥皂','Soap',19.05,20.3,4,'tub spring'],
    ['parcel','蓝包裹','Parcel',20.32,16.6,4,'redbox chair'],['key','铜钥匙','Key',20.99,16.68,4,'lock flowers'],
    ['glasses','眼镜','Specs',14.49,17.84,8,'chair redbox'],['bouquet','花束','Posy',11.4,6.8,1,'basket picnic'],
    ['cloth','野餐布','Rug',13,18.5,8,'picnic pole'],['fleece','羊毛','Fleece',-20.3,-14.4,5,'millBox basket'],
    ['cheese','奶酪','Cheese',-15.32,-14.17,5,'picnic bowl'],['nut','榛子','Nut',17.1,-12,6,'hollow trough'],
    ['cap','蘑菇','Mushroom',21.4,-15.6,6,'pot oven'],['kite','风筝','Kite',16,-17,6,'sail pole'],
    ['fish','鲜鱼','Trout',6.5,20.65,7,'bowl picnic pot'],['shoe','旧靴','Boot',8.2,23,7,'rod tub'],
    ['jar','蜂蜜','Honey',-23,19,3,'oven pot'],['tea','茶杯','Cup',-16,19.9,9,'plates chair'],
    ['pear','青梨','Pear',-23,2.4,2,'crate trough'],['ribbon','发带','Ribbon',23.51,17,8,'pole basket'],
    ['acorn','橡果','Nut',22.6,-12.6,6,'hollow pot'],['milk','牛奶','Milk',-14.67,-14.2,5,'bowl plates'],
    ['rose','野花','Posy',-7,-13,5,'basket flowers'],['bag','旅行包','Parcel',3,-1.25,0,'redbox chair'],
    ['sock','袜子','Sock',22.85,17,4,'tub pole'],['berry','野莓','Apple',12,-13.2,6,'pot trough'],
    ['pie','果派','Pie',-21,20,3,'plates basket'],['melon','甜瓜','Pear',-19,3.6,2,'crate trough'],
    ['float','软木浮子','Float',5.9,24,7,'rod lily'],['pine','松果','Nut',22,-19,6,'hollow millBox']
  ];
  // Top of the actual board or tray in the Blender kit, in metres.
  T.foodStands={roll:['PastryCase',.836,1.15,.72],pie:['TeaStand',.48,.52,.52],
    jar:['TeaStand',.48,.52,.52],tea:['TeaStand',.48,.52,.52]};
  // Source furniture stays behind after a theft. Items dropped later use
  // the actual floor, even when dropped beside the original piece.
  T.racks=[
    ['Laundry',22.77,17,0,0],['Table',20.59,16.6,1.13,.91],['TeaStand',19.05,20.3,.54,.54],
    ['Table',-15,-14.2,1.13,.91],['Crate',6.5,20.65,.64,.84],
    ['Basket',-20.3,-14.4,.68,.65],['Basket',13,18.5,.68,.65]
  ];
  T.resting={sheet:1.23,sock:1.025,ribbon:1.35,soap:.46,parcel:.91,key:.97,
    glasses:.625,cheese:.91,milk:.91,fish:.63,fleece:.29,cloth:.38};
  T.stations=[
    ['oven','烤炉',-22.4,15,'Oven'],['flourBag','踩面粉',-20.1,17,'Flour','step'],
    ['plates','餐桌',-17,18.1,'Table','flap'],['football','推球',-14.4,19.4,'Ball','push'],
    ['awning','钻后厨',-24.22,17.13,'Awning','duck'],['redbox','红信箱',22.04,15.3,'MailboxRoot'],
    ['lock','花园门',23,18.8,'Arch'],['tub','洗衣盆',19.9,20.7,'Tub'],
    ['basket','藤篮',16.1,20.1,'Basket'],['pole','旗杆',24,22,'Pole'],['chair','藤椅',14.1,17.8,'Bench'],
    ['fold','羊圈门',-20,-16.2,'Rail','open'],['chime','摇牧铃',-17.7,-13.1,'Chime','ring'],
    ['millBox','风车箱',-15.4,-16.8,'Crate'],['trough','食槽',-12.5,-13.8,'Tub'],
    ['sail','风车',-17,-17.1,'Directions','flap'],['bale','推草捆',-12.8,-18.3,'Hay','push'],
    ['hollow','树洞',20.7,-17.2,'Hollow'],['tent','帐篷',17.6,-18,'Tent','call'],
    ['tunnel','树根密道',22.2,-14,'Arch','duck'],['pot','炖锅',17.8,-13.7,'Pot'],
    ['horn','木喇叭',12.6,-17.5,'Horn','call'],['bowl','猫碗',7.9,21.6,'Bowl'],
    ['rod','钓竿',4.9,23.3,'Rod'],['boat','上船',.95,21.25,'Boat','ride'],
    ['glint','潜水找表',-4.1,22.5,'Watch','dive'],['lily','荷叶',-1.92,21.6,'Lily'],
    ['nest','鹅窝',-12.1,22,'Nest','base'],['picnic','野餐地',7,17.4,'Picnic']
  ];
  T.treasures=[['纽扣','Button'],['海螺','Shell'],['小铃铛','Bell'],['宝石','Gem'],['金星','Star'],['小船','Boat'],['花冠','Wreath']];
})(globalThis.Trail);
