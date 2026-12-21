# 嘎嘎山道 · 美术工作流

## 第二十二版 · 山谷的回应

- 在玩法确认成功时调用 `send('reward', kind, level, meta)`。物体接触、失败和重试保留现场声音。第 1 到 5 档依次是轻触、发现、突破、重奖、圆满，对应 0.24、0.72、1.44、2.26、3.48 秒。可用 `at` 指定演出位置，`zone` 选择地方主题，`priority` 只用于同档取舍。
- [simulation.js](../../games/honk-trail/simulation.js) 负责同一时刻的优先级、切场、照片和鱼谱。进度在玩法里结算。读档时根据收藏重建花环，避免重播领奖演出。明信片单独保存，容量不足时优先保进度。
- [gander.js](../../games/honk-trail/gander.js) 把身体、颈部、尾羽和翅膀的反应叠加到原有步态。野外和洞窟共用 [village-view.js](../../games/honk-trail/village-view.js) 的光效。检查玩家接管镜头时手感，竖屏检查远处开门后大鹅是否仍在画面内。
- [sound.js](../../games/honk-trail/sound.js) 随游戏时钟推进乐句，预排 60 毫秒。对比三种开门、普通鱼和纪录鱼，检查音乐压低与恢复、动作静音、切换后台、快速连续拾取。
- 运行 `node art-source/honk-trail/test-feedback.cjs pose.csv` 检查分级、合影、存档和动作曲线。最后一个参数可省。运行 `node art-source/honk-trail/test-art.cjs wings.csv gait.csv glide.csv catch.csv` 检查实际骨架并导出含翼展的轨迹。洞窟和音频另见 `test-caves.cjs` 与 `test-audio.cjs`。
- 发布前运行 `python art-source/honk-trail/release.py`，再运行 `python art-source/honk-trail/release.py --check` 和 `node art-source/honk-trail/test-cache.cjs`。分发用 `python art-source/honk-trail/bundle.py honk-valley-22.html`。

## 第二十一版 · 三座洞窟

用 Blender 后台运行 `blender --background --factory-startup --python-exit-code 1 --python art-source/honk-trail/grotto.py`。脚本从空场景导出 `games/honk-trail/art/grotto.glb`，包含 14 个建筑、机关与植物部件，12 件鹅窝藏品和 3 件主宝物。保留轮轴、钟冠、花瓣根和箱盖后沿的局部原点。鹅窝、收藏册与开箱共用同名网格。

- [caves.js](../../games/honk-trail/caves.js) 记录厅室、高度、连接和机关状态。每个平面位置对应一个行走高度，斜坡连续连接高低平台。水位影响水面和坡端。穿过风井时单独计算飞行高度，步行和点地图都不能穿过空气。
- [cave-view.js](../../games/honk-trail/cave-view.js) 首次进入时组装洞窟，回访时复用。重复的石层和蕨叶按网格实例化，静止的栏杆和墙体合并。移动的箱盖、船、吊桥和乐器保持独立。改动模型时检查机关两端的支点、遮挡和大鹅落脚处。
- [test-caves.cjs](test-caves.cjs) 从大地图进入，覆盖三洞五条路线、错误尝试、旧档、开箱和途中读档。[test-grotto.cjs](test-grotto.cjs) 用项目自带的 Three.js 解码 GLB，检查宽窄相机、模型尺寸、变换和场景规模。该测试不创建 WebGL 上下文。[test-art.cjs](test-art.cjs) 的三个可选参数依次输出振翅、步态、风井滑翔的逐帧 CSV。
- 人工试玩时分别测试静音辨认钟声顺序、低水位时的船底、花萼两种授粉路线以及开箱后的陈列。用手机竖屏和平板横屏检查点地、捏合、转镜头、离洞后重新进入。真机记录首次进入与回访帧耗时。
- 在仓库根目录运行 `python art-source/honk-trail/release.py` 更新缓存标记，再运行 `python art-source/honk-trail/release.py --check`。分发命令为 `python art-source/honk-trail/bundle.py honk-valley-21.html`。

## 第二十版 · 界面和输入

- [field-ui.js](../../games/honk-trail/field-ui.js) 管理双指手势，以及主动作和鹅嘴动作的先后次序。增加玩法时同步检查 `simulation.use()`、`nip()` 和场景里的提示，避免同一件事出现两次。运行 `node art-source/honk-trail/test-ui.cjs` 检查输入和提示。
- [atlas-art.js](../../games/honk-trail/atlas-art.js) 直接用村落数据画道路、树木、桥和房屋。改动村落后，对照地图上的鹅、居民和任务标记，分别点地名和空地核对实际落点。
- 试玩时用同一地址从上版读档，检查任务标记、收藏和音量。分别在窄屏、横屏和平板尺寸下开地图、翻手册、切换珍藏、旋转屏幕。找一个既能叼东西又能轻啄的位置检查五个触屏按钮。真机另测 Safari 长按、地址栏收起、双指松手和切到后台。

## 第十九版 · 场景配乐

使用项目提供的五个 MP3 原文件，保留在 [art/music](../../games/honk-trail/art/music/)。编号对应场景表，24 用于飞行，25 用于追逐。[music.js](../../games/honk-trail/music.js) 中的每项都有独立的第一拍时间、速度、循环小节数、过渡长度和音量。换录音时先试听首尾，再重新测量这些参数。不能沿用旧曲的循环点。

- 先在相同节拍位置找两段接近的乐句。把开头一小段逐渐混入尾部，再从这段开头之后接着播放。两段越相似，叠加时越容易突然变响，矿坊曲尤其明显。只改内存中的样本。湖边和追逐曲的吉他段单独调整响度，第一次追逐从第 13 小节进入。
- [village.js](../../games/honk-trail/village.js) 传入位置、飞行和追赶状态。新曲解码完才开始交接，期间保留旧曲。两个声部按音频时钟交替，保留原速度和音高。只保留当前和相邻录音的解码数据。音乐接入原有音量通道，嘎叫时随环境声让位。洞穴的声音另由行动和机关触发。
- 用 `node art-source/honk-trail/test-music.cjs` 检查切换和异步加载，用 `node art-source/honk-trail/test-cache.cjs` 验证五首录音可离线读取。实听时在湖边短暂折返、持续飞行、落到矿坊、甩掉追兵，然后进出洞穴。检查一轮以上的循环和设备切后台再返回。
- [release.py](release.py) 根据 MP3 内容生成版本标记。[bundle.py](bundle.py) 将五首音频直接放进单文件网页。发布时两种形式使用同一套循环点。

## 第十八版 · 洞穴、屋顶和生灵

- [caves.js](../../games/honk-trail/caves.js) 定义三张独立的房间图。通道的开关同时决定碰撞、点按寻路、地图和 [洞内模型](../../games/honk-trail/cave-view.js)。水宫要两次改变分水方向，石窟要记住两段乐句，花窖要将种子与花粉分两条路送回。进洞冻结地表时间。机关进度和洞内位置跟随原存档保存，重载时吊篮和花粉会完成已发出的行程。
- [roofs.js](../../games/honk-trail/roofs.js) 在模型合批之前读取建筑三角形。按实际朝向、缩放和地基换算到屋面，脚掌中心和周围四个采样点共同决定高度。空中净高、收翅、斜坡、离檐和读档共用这份数据。新增建筑时要核对建筑根节点、局部坐标和装饰件，风车旋翼不作落脚面。
- [ecology.js](../../games/honk-trail/ecology.js) 用当地可观察的事情安排临时工作。分开处理选目标、到达和实际做事，避免居民还在半路，花就已经浇好。任务追逐、搬运及剧情优先。初始村十名居民按职业和处境决策，八个聚落的沿街居民、剧情居民和动物由 [districts.js](../../games/honk-trail/districts.js) 接入。新行为先决定它改变什么，再根据行动安排弯腰、举手或休息动作。
- [野生动物](../../games/honk-trail/wildlife.js) 依据食物、天色、天气和危险位置调整行动。桌边鸟会保留受惊记忆，广场鸟群分批飞离，危险未解除时不会立即折返。野外按附近区块模拟，远处活动不会全地图逐帧更新。花圃保存水分、损伤、授粉、结籽和播种进度。普通装饰花草不单独存档。
- 验证脚本包括 [test-caves.cjs](test-caves.cjs)、[test-roofs.cjs](test-roofs.cjs)、[test-ecology.cjs](test-ecology.cjs)。实机检查 [竖屏乐谱](preview-v18-portrait.jpg)、[主厅](preview-v18-chimes.jpg)、[聚落屋面](preview-v18-town.jpg)。场景图固定了相机和机关进度，交互和存档另用模拟路线验证。

## 第十七版 · 动作、声音和离线更新

- [beak.js](../../games/honk-trail/beak.js) 按距离、朝向和遮挡选择目标。动作入口共用 `snap()`。加新动物时先定义它能做什么、受惊持续多久、何时回家，再加动作和声音。模型的装饰零件不参与独立判定。
- [抓鱼](preview-v17-v3.jpg) 用鱼影本身的位置做判定。湖面由 `brook.js` 画鱼影，野外水域由 `highlands.js` 画鱼影。抓住后隐藏原鱼影，在头部矩阵下挂一条会摆尾的鱼。叼着的活鱼是临时状态，村民看守的任务鱼仍沿用物品存档。[咬裤脚](preview-v17-v2.jpg) 会触发后仰和短暂躲避，工作道具在举手时收起。
- [sound.js](../../games/honk-trail/sound.js) 实践了三个原则。第一，玩家主动发出的声音优先，嘎叫短暂压低背景，提示音与动作共用一组。第二，让声音说明环境，近水才有水滴，雨天才有雨声，乐句有停顿，追逐使用短节奏。第三，控制疲劳和开销，首次点击后启用音频，三组音量可记忆，短噪声复用一个缓冲区，脚步限频，输出压缩，页面隐藏时暂停。设计参考 [MDN 网页游戏音频指南](https://developer.mozilla.org/en-US/docs/Games/Techniques/Audio_for_Web_Games) 和 [Web Audio 最佳实践](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)。
- 主叫、短叫和回声来自 Kinoton 的 [Canada Geese Honks](https://freesound.org/people/Kinoton/sounds/423346/)（CC0）。[剪辑说明](../../games/honk-trail/art/honk-credits.txt) 记录原始片段与处理方式。单声道 WAV 每段占 0.4 秒，动作音和配乐由 Web Audio 生成。检查时听一次单叫、三次连叫、雨中追逐和靠水脚步，确认安静时没有持续底噪。

### 发布和缓存

在仓库根目录执行 `python art-source/honk-trail/release.py`。版本号在脚本开头，后缀根据实际内容生成。按依赖顺序更新素材、加载脚本、样式和入口，再由 [worker.js](worker.js) 生成游戏目录的 `sw.js`。不要手改生成结果。新增独立加载的素材时同时更新 `release.py` 和 `bundle.py`。

部署前用 `python art-source/honk-trail/release.py --check` 检查清单是否过期。站点只长期缓存带内容指纹的静态文件。入口和更新脚本允许复核。浏览器后台安装时逐个校验 SHA-256，缺少文件或校验失败都保留旧版本，等旧页面关闭后才激活新版本并清理本游戏的旧缓存。小游戏的存档在独立的本机存储中。

### 性能回归

`node art-source/honk-trail/bench.cjs` 可在末尾指定另一份游戏目录。每组预热一轮，随后取五次中位数。一次本机对照中，重复巡逻 175 次从 13.25 ms 到 0.37 ms，村内 1800 步从 74.62 ms 到 66.37 ms，野外从 95.65 ms 到 62.01 ms。巡逻缓存包含门、羊圈和锁的状态，移动路径返回副本。

同一浏览器在 960 × 540 广场和林地各预热 6 帧、采样 16 帧。按画面累计所有绘制通道，广场调用从 742 次降至 601 次，林地从 193 次降至 135 次。林地三角形从 289024 降至 182562。两个版本的帧间隔中位数都约 16.7 ms。重复寻路的加速不能外推到整帧。

## 第十六版 · 山谷生灵

[物种表和栖息地](../../games/honk-trail/wildlife.js) 管理 24 种生灵、群飞、受惊与应答。[模型和动作](../../games/honk-trail/wildlife-view.js) 分开控制头颈、上下喙、肩翅、翼尖、尾羽和足。图鉴用原始模型，场景用一只动物一次绘制的蒙皮模型。每个顶点随原关节运动，实例共享几何但保留独立姿态。[静止](preview-v16-d0.jpg) 和 [展翅](preview-v16-d1.jpg) 需要同时检查轮廓。用 `test-wildlife.cjs` 验证两套模型的姿态，以及轻步观察、天气、存档和合唱。

## 第十五版 · 遗迹寻珍

- [explore.js](../../games/honk-trail/explore.js) 定义四处近村遗迹、山脊、八面登高旗和每区六种物藏。新遗迹前的道路和机关周围都要留出鹅能走过的空隙。移动建筑时一起调整 `plot` 里的墙、`ruinWall` 里的支柱和 `reserve` 的留白。宝箱使用同一组位置做碰撞和交互。
- [explore-view.js](../../games/honk-trail/explore-view.js) 复用九类建筑组合。水轮、衣绳、铜钟、浮标和箱盖需要单独运动。近村四处有专属机关，十二处旧谜题沿用各自的完成条件。野外重复出现的断墙和塔楼提供参照，只有珍藏册中的十六处有宝箱。山顶远眺才显示三层雾中远山，山脚依实际地表高度淡出。
- [gander.js](../../games/honk-trail/gander.js) 和箱盖共用 `T.unlatch` 的时间。先看喙向搭扣探出的瞬间，再看抬头时箱盖能否让开，最后检查佩戴在围巾上的胸针。[开箱](preview-v15-c1.jpg) · [钟寺竖屏](preview-v15-p2.jpg) · [山顶](preview-v15-t6.jpg)。
- 从仓库根目录运行 `node art-source/honk-trail/test-explore.cjs`。需要核对开箱曲线时加一个 CSV 输出路径。测试中的步行计时从出生点算到遗迹入口，后续解谜、开箱和读档另作断言。检查图鉴时按 B，另测触屏横竖屏切换、面板滚动、左手移动时右手按键，以及 Safari 长按游玩区域。

## 第十四版 · 山野奇遇

- [wild.js](../../games/honk-trail/wild.js) 负责地面起伏、树种分布和草层密度。植被和躲藏判定共用 `cover`，正值是草，负值是湿地芦苇。调整坡地时保留聚落地基、主路和泉眼的游泳深度。树冠覆雪分五档，撞树掉雪按同一气候权重判断。
- [roads.js](../../games/honk-trail/roads.js) 的 `create` 设置物件和动作，[road-view.js](../../games/honk-trail/road-view.js) 的 `surroundings` 把它们放进可读的环境。邮所台面、泉潭、羊圈、冷却渠和林间铜钟各自保留一条开阔的进场路线。静态布景合批，活物、手持物和水流单独更新。移动摊台、风车或炉膛时要同步修改碰撞范围和接触点。
- [valley-view.js](../../games/honk-trail/valley-view.js) 按屏幕坐标绘制远处雨雪。起飞、降落和雨势变化只改变显示数量与亮度，每个粒子的起点保持稳定。[light.js](../../games/honk-trail/light.js) 用高精度深度采样并避开屏幕以外的遮蔽样本。竖屏截图来自浏览器模拟，仍需在出现横纹的手机上确认。
- [test-wild.cjs](test-wild.cjs) 按实际路线和动作走通十二处谜题。[test-townships.cjs](test-townships.cjs) 将横屏、竖屏和超宽屏各划为十六格，检查步行、飞行和雨雪混合的覆盖及粒子位置稳定性。[test-reactions.cjs](test-reactions.cjs) 检查火、水、雪树、密草、另一种消声解法，并在每秒 30、40、60 帧下分别追踪 16 名聚落居民 32.5 秒。居民离目标超过 0.53 米才起步，进入 0.075 米停下，防止目标轻微移动造成连续启停。这些距离是游戏手感参数。

[查看试玩路线与画面](../../games/honk-trail/README.md#第十四版--山野奇遇)

## 第十三版 · 山居百景

- [regional.py](regional.py) 在 [build-world.py](build-world.py) 里先于纹理步骤执行。Blender 中 Z 轴朝上，正门朝负 Y。每区的 Hall 是主体，Crown 管烟囱、塔帽或旗杆，Shop、Goods、Crest 分别是店面、货架陈列和招牌。矿坊把炉子做入了店面。地区名和 [townships.js](../../games/honk-trail/townships.js) 的 styles 顺序对应，木漆使用 WoodPaint 前缀，避免覆盖已有木料。
- 先看 [蜂园](preview-v13-shopA.jpg) 与 [牧场](preview-v13-shopD.jpg) 的屋顶转折，再从 [街面](preview-v13-homeC.jpg) 和 [空中](preview-v13-flightB.jpg) 检查侧窗、木梁、门前平台和树冠净空。街巷按模板交替放置花窗、遮阳棚和木廊，钟楼和风车之间预留视距。主作坊的展示柜在左，门中心向右偏 1.59 米，再按模型比例换算。
- [highlands.js](../../games/honk-trail/highlands.js) 拼合街屋和作坊，房屋复用同一份几何。主作坊在 [district-view.js](../../games/honk-trail/district-view.js) 里增加门前摆设和炊烟。修改烟囱位置时同步改 hearth 的起点。夜间玻璃使用 [finishes.js](../../games/honk-trail/finishes.js) 的 Pane、PaneHigh 和 PaneLow 三档，效果见 [冰湖暖屋](preview-v13-nightG.jpg)。
- 主作坊和沿街屋共用建筑占地、地基和通行检查。footing 单独算门阶高度，镜头仍跟随原地面。运行下方导出命令后用 `node art-source/honk-trail/test-art.cjs` 验证模型，再用 `node art-source/honk-trail/test-townships.cjs` 验证 152 个门口、31,920 次铺地采样和 24 个沿街地点。移动主作坊还要用 `node art-source/honk-trail/test-districts.cjs` 走完 16 段事件。

## 第十二版 · 聚落、溪岸和天气

- [townships.js](../../games/honk-trail/townships.js) 给出八张路网。节点坐标相对原工坊，连线按十六进制节点编号读取。街巷、支路、门前位置和居民巡逻使用同一套坐标。建筑物周围留出平坦地基和坡度过渡，附近的原有野外活动、入口和水塘需留空。
- [turf.js](../../games/honk-trail/turf.js) 把八张道路遮罩画进同一张纹理，游戏地形和街区地图都读取同一张路网。[highlands.js](../../games/honk-trail/highlands.js) 按距离复用原建筑，保留木料和砖石，按地区调整屋顶颜色。聚落外围的动物和居民只在附近更新。
- [valley-view.js](../../games/honk-trail/valley-view.js) 进入彩虹天气时确定落点，持续期间保持世界坐标不变。雨丝按屏幕面积分配，萤火虫混合贴地和近景两层。对照 [竖屏](preview-v12-port.jpg)、[宽屏降雨](preview-v12-rain.jpg) 和 [夜间](preview-v12-dusk.jpg)。
- [world.js](../../games/honk-trail/world.js) 和 [brook.js](../../games/honk-trail/brook.js) 共享泉潭岸线。南侧保留原湖航道，地形从溪边向村外缓慢升高。修改水岸后运行 `node art-source/honk-trail/test-valley.cjs` 检查船体边缘。
- `node art-source/honk-trail/test-townships.cjs` 验证面积、144 栋建筑的地基、24 个沿街地点的实际移动和互动、存档回访、彩虹的世界坐标以及三个画幅下的粒子分布。

## 第十一版 · 八方人家

- [wild.js](../../games/honk-trail/wild.js) 记录聚落、地基和房屋碰撞，居民活动场地在抵达点以北约 3.7 米。程序生成的灌木和草需避开这里。浅滩用真实水深，冰湖的滑行范围与模型共用椭圆尺寸。
- [districts.js](../../games/honk-trail/districts.js) 更新附近居民、动物和道具。[district-view.js](../../games/honk-trail/district-view.js) 复用 Blender 人物骨架和部分动物模型，补充矿灯帽、毛线帽、蜂群、白鹭和岩蜥，首次靠近时合并静态几何。步态跟随实际位移，回头、扇翅、摆尾和吃草单独控制。松针保留树冠配色，避开阔叶专用的叶脉 UV 区间。
- [八区画面与玩法对照](../../games/honk-trail/README.md#第十一版--八方人家) 和 [竖屏取景](preview-v11-port.jpg) 来自游戏渲染。检查时从出生点落地，确认蜜蜂不会被装饰花丛混淆、只有两只可呼唤的小鸭、冰面无草、矿筐与轨道相连、松鼠藏身时仍能看见尾巴。
- 在仓库根目录运行 `node art-source/honk-trail/test-districts.cjs`。用移动、嘎叫、轻步、潜水和互动逐段完成事件，再查错投、惊扰、读档、伙伴切换、居民引路和旧版远行进度。自动测试覆盖逻辑，动作和遮挡仍要看实机。

## 第十版 · 从村口到八方灯火

- [村口](preview-v10-east.jpg) 的热气球以旋转曲面拼出十二片布，吊篮和系绳分开建模。驿站用各地的主色。地表、树木复用已有材质和 Blender 模型，地标和互动道具在 [highlands.js](../../games/honk-trail/highlands.js) 中组合。
- [红枫坞](preview-v10-maple.jpg)、[雪绒峰](preview-v10-snow.jpg) 和 [蓝花谷](preview-v10-star.jpg) 的树叶共用各自的顶点颜色，保留原模型的树干和明暗。用附近的飘叶、雪花和屋顶轮廓区分区域。靠近大灯时镜头拉开，让大鹅、入口和顶部标志同时入画。
- 每块地形 32 米见方。村庄沿用 0.25 米网格，边界对齐野外 1 米采样。驿灯、推果区和大灯分别预留平整地面，检查时沿坡绕行一圈，留意拱门柱脚和花环。移动时回收远处地块，装饰物从对象池复用。
- 在仓库根目录运行 `node art-source/honk-trail/test-wild.cjs` 检查远行。实机另查一次从村口点灯、飞往雪峰、按 F 激活风眼、点灯后回村和读档回访。竖屏看 [东坡驿](preview-v10-port.jpg)。

## 第九版 · 桥下的水纹与步态

[查看湖面实机图](preview-v9-inlet.jpg)

- 在 `(-2.5, 22.67)` 面向木桥，比较存档第 0、342、1432 和 16205 秒。[brook.js](../../games/honk-trail/brook.js) 分别采样溪流与湖面的波纹、细浪和反光，最后按位置混色。两种流速若先混合再乘累计时间，会把桥下纹理拉成长条。
- [simulation.js](../../games/honk-trail/simulation.js) 和 [gander.js](../../games/honk-trail/gander.js) 共用步长。腿按实际路程摆动，鹅颈略向身体侧摆的反方向倾斜。镜头按地面位移跟随。小鸭用速度和转弯幅度带动头部及划水，不再切换陆地动物的站立和行走姿势。动作参数按当前游戏镜头调整。
- 在仓库根目录运行 `node art-source/honk-trail/test-art.cjs wings.csv motion.csv` 可导出每秒 60 帧的轨迹。检查第二个文件中第 0.36 至 1.74 秒的鹅头侧移、落脚和镜头位置，第 1 至 12 秒的小鸭速度与头部转角。另用地图走到码头，检查直行、停步、上下栈桥以及鸭群靠近面包、避开船头的过程。

## 第八版 · 树下和湖畔

![栈桥与渔夫](preview-v8-dusk.jpg)

[树后展翅](preview-v8-tree.jpg) · [屋顶遮挡](preview-v8-cafe.jpg) · [灌木里探头](preview-v8-hide.jpg) · [船尾水纹](preview-v8-sail.jpg) · [芦苇鹅窝](preview-v8-nest.jpg)

- [landscape.js](../../games/honk-trail/landscape.js) 把树、房屋、钟楼和路灯放在第 2 层。主相机同时看第 0 和第 2 层。新增高物时，记得让整个模型及其子节点使用同一层，保留原来的投影和碰撞。
- [light.js](../../games/honk-trail/light.js) 用同一帧的姿势在第 1 层单独画鹅和叼着的物品。对比它们和主画面的深度，只在被遮挡的轮廓上描边。高物靠近时再画一小块第 0 层的地面，让脚下的路隐约可见。缺少深度纹理的旧设备只显示浅色剪影。
- 横屏和竖屏各检查一次树后展翅和叼苹果，鹅的位置为 `(2.16, -6.34)`。在面包店后方 `(-19.52, 9.32)` 对照浅色屋檐。检查走出树荫后描边消失、灌木外的鹅头保持原色、潜入水中的部分没有描边。
- [lakeside.py](lakeside.py) 随 [build-world.py](build-world.py) 构建。小船的原点在水线，船头朝 Blender 的负 Y 轴。调整座板时同步核对 [gander.js](../../games/honk-trail/gander.js) 的脚底高度。船和鹅共用 [world.js](../../games/honk-trail/world.js) 的起伏函数。栈桥顶高 0.14 米，移动桥桩后同步调整 [brook.js](../../games/honk-trail/brook.js) 的水纹位置。
- [test-valley.cjs](test-valley.cjs) 沿航线逐帧取样船舷，检查船体和岸线、睡莲之间的间距，并验证完整乘船和中途下船两种结果。

## 第七版 · 面包街

![面包街](preview-v7-loaf.jpg)

[烤炉和出炉托盘](preview-v7-oven.jpg) · [餐桌和展翅](preview-v7-plates.jpg)

- [bakery.py](bakery.py) 由 [build-world.py](build-world.py) 在店面和材质库就绪后执行。它把门窗、灯和陈列架合入 Cafe，单独导出炉火、托盘、棚布和餐盘，供游戏做动画。更改柜台或木桶高度后，同步检查 [chapter.js](../../games/honk-trail/chapter.js) 的 `foodStands` 和 [life.js](../../games/honk-trail/life.js) 的高架取物高度。
- 到面包街核对炉口、橱窗、石铺地接缝和柜台。先试叼可颂，再烤苹果，检查果派从货架转移到托盘时只出现一份。展翅时留意盘子先越过桌缘再落地，蓝鸟落地后能继续走动。
- 用 [test-valley.cjs](test-valley.cjs) 回归取派和脚印。渲染预览由游戏画布导出，固定鹅的位置和动作时刻，隐藏界面。全景机位在 `(-19.68, 18.33)`，烤炉在 `(-21.5, 16.57)`，展翅在 `(-18.52, 18.41)`。两个近景均用 0.71 倍视野。

## 第六版 · 树影和居民表情

![广场](preview-v6-town.jpg)
![农庄](preview-v6-flap.jpg)
![木桥](preview-v6-bridge.jpg)

- 继续使用第五版的三个机位，保留第五版的预览文件。拍翅的相位和人物动作会随采样时刻变化。
- [botany.py](botany.py) 对较长的叶片增加横向弧度，用独立随机序列生成外围新叶。[orchard.py](orchard.py) 增加树根旁的草叶和花。
- [finishes.js](../../games/honk-trail/finishes.js) 将树冠各层投影到同一张透光遮罩。阳光方向和阴影相机的范围需与 [village-view.js](../../games/honk-trail/village-view.js) 一致。桌面阴影采样针对 Three.js r149，触控和窄屏设备使用内置过滤。树冠靠近镜头时的调整只影响可见模型，不改变树的碰撞范围。
- [build-world.py](build-world.py) 给十位居民增加眉毛和嘴型。[village-view.js](../../games/honk-trail/village-view.js) 读取原有行为状态控制姿势。用同一机位检查[侧耳](preview-v6-hear.jpg)、[受惊](preview-v6-shock.jpg)和[追赶](preview-v6-chase.jpg)时，留意帽檐和眼睛的间距。
- [landscape.js](../../games/honk-trail/landscape.js) 复用一组可飘落的叶片。靠近树木叫一声，检查枝叶和落地位置。再从钟楼旁的树下走向镜头，确认头部和喙没有被低枝遮住。

## 第五版 · 农庄、溪桥与石泉

![开场](preview-town.jpg)
![木桥](preview-bridge.jpg)

- [orchard.py](orchard.py) 和 [botany.py](botany.py) 共用叶片曲面。每片叶子有独立叶脉坐标和顶点色，苹果树和可拾取的落果共用果实轮廓。叶片的 U 坐标范围为 3 到 5，中心线为 4。
- [plaza.py](plaza.py) 重建喷泉、摊车、篱笆和菜畦。[fronts.py](fronts.py) 把门槛与门板合进原建筑网格。[wardrobe.py](wardrobe.py) 保留村民旧关节，并把围巾尾挂在 GooseNeck 下。[textures.py](textures.py) 为木料各自生成沿长边的纹理坐标。
- 使用下方 Blender 命令导出时保留活动顶点色和 UV。[finishes.js](../../games/honk-trail/finishes.js) 按材质名区分木、石、布、金属、羽毛、树叶、果实、水花和灯罩，再按可动部件合批。改材质名时请核对 family 函数。
- [turf.js](../../games/honk-trail/turf.js) 用同一张地图记录道路、接触阴影和树下遮蔽，再加近处草叶和石板。[brook.js](../../games/honk-trail/brook.js) 沿 world.js 的水道、桥心和弧面铺设桥板，石岸和桥桩共同决定水面涟漪。
- [light.js](../../games/honk-trail/light.js) 在 WebGL 2 下根据深度估算接触阴影，缩小采样缓冲并按深度滤波。WebGL 1 走直接绘制。桌面和竖屏共用游戏相机，日记图标仍走单独的正交相机。
- 复核构图时用 1280 × 720，晴天上午，广场用初始机位。木桥在 x = −3、z = 2。农庄展翅在 x = −9.4、z = 10.73，朝向 2.91 弧度，缩放 0.71。预览仅截取游戏画布，不含触控按钮。

## 翼面和躲藏

![展翅实景](preview-flap.jpg)

![花丛躲藏](preview-hide.jpg)

- [flight.py](flight.py) 生成左右展开的完整翼面。Blender 中以身体为原点，X 表示翼展，负 Y 朝前，Z 表示翼面厚度和弯度。修改翼长时同步更新 [gander.js](../../games/honk-trail/gander.js) 的跨度归一化参数。游戏从这组原始顶点计算收翅、伸展和翼尖的滞后。
- [botany.py](botany.py) 生成白花灌木、路边花和橙红色可拾取花束。[meadow.js](../../games/honk-trail/meadow.js) 提供按区块绘制的圆叶草芽、花、岸边水草和圆角木料。躲藏判定仍在 world.js，灌木压低的幅度与回弹在 landscape.js。
- [flock.py](flock.py) 建造可低头吃草的羊和啄食的蓝鸟。其他动物的头和四肢见 [residents.py](residents.py)。居民视线沿用 simulation.js 的可见性判定，镜头、手持物和眉眼动作见 village-view.js。
- 执行 `node art-source/honk-trail/test-art.cjs trace.csv` 可按 60 Hz 输出游戏动作轨迹，包括真实顶点测得的翼展、翼尖高度和躯干起伏。拍翅频率和姿态参数按游戏镜头的可读性调整，未用实拍数据标定。
- 模型导出和打包沿用下方流程。静态模型以 Blender 文件为准，地形、手持物、草地和动作在实际游戏中验收。

## 地基、乡村建筑和大鹅动作

![面包街](preview-loaf.jpg)

- [cottages.py](cottages.py) 建造带石砌基座的住宅、谷仓和面包房。[landmarks.py](landmarks.py) 生成烤炉、面粉袋、树洞和帐篷。树冠、冷杉、钟楼和风车见 [build-world.py](build-world.py)。统一使用下方山谷版命令导出。
- 建筑的地面占地和台阶深度见 [world.js](../../games/honk-trail/world.js) 的 pads。按模型基座填写尺寸，旋转与比例单独传入。地基四周留出地形网格对角线的余量，院落和物件共享地形高度。
- [gander.py](gander.py) 和 [build-scene.py](build-scene.py) 生成可编辑的关节层级。颈部、眼睛和脚掌均有独立枢轴，飞羽由连续翼面带动。[gander.js](../../games/honk-trail/gander.js) 按移动距离、速度、转向和动作状态驱动，角度及节奏为游戏表现调校值。
- 从仓库根目录执行 `node art-source/honk-trail/test-art.cjs`，读取实际 GLB 节点进行地形、入口、展翅、威慑、落脚与潜水检查。

## 七区山谷游记

![湖畔码头乘船实景](preview-dock.jpg)

- [build-world.py](build-world.py) 在导出前载入 [residents.py](residents.py)，新增七位居民与动物的可动部件。重建仍使用下方山谷版命令。导出后同步检查 [village.blend](village.blend) 和游戏目录中的 [village.glb](../../games/honk-trail/art/village.glb)。
- 七区的任务点和物品位置见 [chapter.js](../../games/honk-trail/chapter.js)。[valley-view.js](../../games/honk-trail/valley-view.js) 还会在运行时生成和合并部分道具几何体，完整场景需要在游戏中查看。新增区域沿用分散的建筑布局，码头预览取自乘船时的游戏画面。
- 修改导出、脚本或样式时检查对应资源的缓存版本。两组回归测试和单文件打包命令见 [开发与验证](../../games/honk-trail/README.md#开发与验证)。

## 山谷版

![石泉广场](../../games/honk-trail/cover.jpg)

![苹果农庄](preview-farm.jpg)

在仓库根目录执行以下命令。脚本会重建模型库并覆盖同名导出，手工修改的模型请先另存。

```bash
blender --background --factory-startup --python-exit-code 1 --python art-source/honk-trail/build-world.py
node art-source/honk-trail/test-world.cjs
```

- [build-world.py](build-world.py) 沿用 [build-scene.py](build-scene.py) 的几何工具，以及大鹅躯干、信箱和信。不运行旧场景的总装。
- [village.blend](village.blend) 以模型库的形式排列可编辑部件，导出到 [village.glb](../../games/honk-trail/art/village.glb)。组件使用米制尺寸，Blender 中 Z 向上、正面朝负 Y，导出后正面朝正 Z。居民的手脚和头部有独立枢轴。
- 最终地图由 Three.js 组装。改建筑时一并核对 world.js 中的位置和碰撞体、simulation.js 中的站点和作息、landscape.js 中的道路以及 village-view.js 中的动态附件。静态植被复用同一份几何体。第八版起，遮挡玩家的高物保留完整外形和投影，详见页首。
- 开放的路面和草地用来衬托角色。默认视野避免连续店面，围墙、树和农具在路边成小组。完整建筑分散到外圈。镜头有轻微水平偏角，透视视野 36°，键盘和摇杆按相机方向换算。
- 封面使用 `/games/honk-trail/index.html?cover=1` 的 1280 × 720 游戏画面。农庄预览使用谷仓门外的常规镜头。预览只导出 WebGL 层。
- 经典版保留下面的独立工作流。山谷版的开发说明和按键见 [README](../../games/honk-trail/README.md)。

# 经典版 · 石泉站

场景在 Blender 5.2.3 LTS 中程序化建模，导出静态 GLB；所有动作（大鹅伸脖、拍翅、迈步，旅人举手，羊跑跳，鸟扑腾，花草摇动，泉水与粒子）由 Three.js 运行时按部件名驱动。

## 重建 Blender 场景与 GLB

在仓库根目录执行：

```bash
blender --background --factory-startup --python-exit-code 1 --python art-source/honk-trail/build-scene.py
```

输出：

- `art-source/honk-trail/honk-trail.blend`（157 个对象，120,272 个三角面）
- `games/honk-trail/art/scene.glb`

运行时另有程序化草地：`game.js` 的 `addMeadowGrass()` 生成约 2350 片草叶（低性能设备约 1250 片），避开道路、石泉、花圃与道具区。

## 材质与贴图

- `honk-style.js`：三阶水粉 Toon + 墨线反壳描边；顶点着色局部三向笔触、木纹 / 石纹 / 布料 / 羽毛程序化细节、暖边光与冷补光、草地流云影
- `make-brush-texture.py`：生成无缝灰阶水粉笔触图 `games/honk-trail/art/brush-detail.png`（numpy、Pillow）：

```bash
python art-source/honk-trail/make-brush-texture.py
```

- 图标：`games/honk-trail/icons.js`（手写 SVG 墨线图标）
- 字体：`games/honk-trail/assets/fonts/`（OFL，按游戏文案子集化；授权文件同目录）

## 部件命名

- 大鹅：`GooseRoot → GooseBody → GooseNeck → GooseHead → GooseBeakTop/Bottom`；`GooseBody` 下还有 `GooseTail`、`GooseWingL/R`；`GooseLegL/R` 挂在根下
- 旅人：`HikerRoot → HikerBody → HikerHead、HikerArmL/R`；`HikerLegL/R`、`HikerStaff` 挂在根下
- 可移动道具：`PropHat`、`PropLetter`、`PropBread`
- 石泉：`FountainRoot → Fountain、FountainWater、SpringGoose、SpringJets、WaterLilies`
- 会摇动的草木：`SwayGrass*`、`SwayFlower*`、`SwayTree*Canopy`
- 其余：`Terrain`、`PathTop`、`Fountain`、`MailboxRoot`、`PicnicRoot`、`SheepA/B/C`、`BirdA/B/C`、`Tree0Root…Tree6Root`、`Hills`、`RocksCliff`、`TrailStairs` 等

## 背景

最终背景由 `render-backdrop.py` 合成：程序化水粉天空与积云（体积光照、笔触、断续墨线）叠加 `landscape.png`（雪山、松树与前景草坡）。

`landscape.svg` 是山体与前景草坡原稿，`landscape.html` 是 1600×1000 透明底渲染页：

```bash
chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1600,1000 --default-background-color=00000000 \
  --screenshot="art-source/honk-trail/landscape.png" \
  "file:///绝对路径/art-source/honk-trail/landscape.html"
```

再合成最终背景（需要 Python：numpy、Pillow、scipy、scikit-image）：

```bash
python art-source/honk-trail/render-backdrop.py
```

输出 `games/honk-trail/backdrop.jpg`。

## 封面

启动本项目后打开 `/games/honk-trail/classic.html?cover=1`（隐藏全部 UI 并自动摆好「叼帽」姿势），按 1280×720 截图，另存为 `games/honk-trail/classic-cover.jpg`。

## 相机

运行时正交相机约 38° 俯角（`game.js` 的 `updateCamera`），play 模式比 start 模式更近；封面模式为叼帽近景。通关时用独立的正交相机拍摄当前一局的场景，不带界面。浏览器本地只记录收集数量。


## 石泉站模型与交互

![石泉站游戏场景](preview-scene.jpg)

- 大鹅由椭圆截面放样生成身体、脖子和上喙。移动和碰撞由根节点控制。围巾随鹅颈运动，叼起的物品使用头部局部坐标。偷帽会仰头，地面取物会低头。
- 石泉水面高度为 0.82。更改上层水盘尺寸后，同步修改 `build_fountain` 的水柱和 `initEffects` 的水滴轨迹。花丛、喷泉与小鸟在完成各自任务后仍可响应鹅叫。
- 修改 `MAILBOX`、`PATH_DEFS` 或树木时，同时核对 `game.js` 的碰撞体、草叶避让范围与云羊落点。步道下方的台阶属于景观，可行走区域仍为椭圆形平台。
- 检查横屏和竖屏时，先取帽、叫一声、丢进泉，再走到信箱取信，藏信后在花丛叫一声，最后喂鸟。收下明信片后继续探索，再按重开确认道具归位。
