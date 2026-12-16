# 嘎嘎山道 · 美术工作流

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
- 最终地图由 Three.js 组装。改建筑时一并核对 world.js 中的位置和碰撞体、simulation.js 中的站点和作息、landscape.js 中的道路以及 village-view.js 中的动态附件。静态植被复用同一份几何体。近处高物遮住玩家时隐藏上部，保留阴影。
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
