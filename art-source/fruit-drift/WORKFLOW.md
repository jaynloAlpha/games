# 水果漂流的角色美术

[桶桶队长的漂流设定](bucket-captain-skiff.md)沿用[桶桶队长原图](../../games/bucket-captain/assets/hero.png)中的桶帽、刘海和星星衫。船壳和桨沿用[早期船型](canoe-beaver-design.jpg)。入水、躯干转动和出水回桨参考了 [Paddle Canada 的前划说明](https://manuals.paddlecanada.com/en/canoe/canoe-strokes-resource-document/)。角色尺寸、动作幅度和相位按游戏镜头调整。

## 河面访客与小果园

[build-landmarks.py](build-landmarks.py) 生成小鸭和水獭，和地标共用材质。颈部、肩部和尾根是独立旋转轴。鱼沿用 [riverbank.blend](riverbank.blend) 中的 Minnow。修改后先更新两个场景对应的 GLB，再运行 Blender 4.5 的后台脚本 [render-visitors.py](render-visitors.py)，从两个场景输出二维模式的三张透明素材。

运行时由 [fair.js](../../games/fruit-drift/fair.js) 控制出场距离、水獭领先量和跟随轨迹。[visitors.js](../../games/fruit-drift/visitors.js) 根据游戏时间更新姿态，暂停时保持相位。小鸭起伏约 1.37 Hz，水獭前爪划动约 1.75 Hz，尾巴每两次划动摆一个周期。这些是按跟船视角调出的卡通节奏。可用 `node scripts/check-fruit-fair.cjs` 测试连续两圈的订单、比赛和生长逻辑。

果园背景用 1536 × 1024 的水粉河谷插画。透明植物图集 `garden-plants.png` 为三列三行，每格 320 像素，依次为土堆、幼苗、小树、成树、草莓、葡萄架、花、水壶、篮子。订单图集 `garden-market.png` 为三列两行，每格 168 像素，依次为兔、熊、猴、浣熊、果汁和搅拌机。两张图集都从生成的独立透明插画按格打包，挂果和配方复用认水果的图片。

## 在 Blender 中修改

打开 [canoe-captain.blend](canoe-captain.blend)。`Playable asset` 包含船壳、船舷、甲板、篮筐、桶桶队长和双桨。模型与动作以可编辑的对象、网格、曲线和关键帧保存，材质贴图已打包。切换到 `Model review` 中的相机可以预览游戏常见角度。

划桨循环在 30 fps 下使用第 1 至 49 帧，首尾姿势一致。两臂用各自的肩肘骨链。圆头上臂和前臂在肘部重叠，每圈顶点只跟随一根骨骼。手腕和握把共用轴心，翻桨时握拳造型绕桨轴反向补偿 88% 的翻转角度。运行时从第一个关键帧开始采样，跳过 GLB 开头的空白时间。左右手和桨各自共用握点，双桨交替够桨、入水、推水和翻桨抬回。`BladeL`、`BladeR` 穿过实时波面时触发水花和划水声。`Harvest` 下的水果在拾取后显示。

## 导出和检查

把 `Playable asset` 导出到 [canoe-captain.glb](../../games/fruit-drift/art/canoe-captain.glb)。导出时保留 `RiderLean`、`GripL/R`、`WristL/R`、`Head`、`PigtailL/R`、`FlyingScarf`、`SecondRibbon`、`BrowL/R`、`BlinkL/R`、`BasketFlex`、`Harvest`、`BladeL` 和 `BladeR`，把双桨、前臂和上半身的轨道导入同一个循环动画。编辑源文件时可另存一份导出副本，按父级和材质合并静态网格以减少绘制次数。

这版的 Blender 源文件和游戏模型可以从同一份脚本重新生成。运行下方命令会重建两个文件，并把预览渲染到 `target/captain-review.png`、`target/captain-portrait.png` 和 `target/captain-close.png`。

```powershell
blender --background --factory-startup --python-exit-code 1 --python art-source/fruit-drift/build-hero.py -- --preview --atlas
```

加上 `--atlas` 后会输出 12 张透明的 384 × 320 划桨帧，文件名从 `target/captain-row-0.png` 到 `target/captain-row-11.png`。按帧序从左至右排成四列三行，保存成 [captain-row.png](../../games/fruit-drift/art/captain-row.png)。二维模式用同一划桨相位选帧。调整船尾篮位置时，同步修改 `game.js` 里的 `basketY`。

在水果漂流里检查移动和暂停、桨叶入水，以及篮筐拾取水果后的显示。在窄屏布局下确认船和桨叶仍在可见范围内。

[河狸与小船的材质原图](fur-canvas-cedar.jpg)分为毛束、帆布、船漆和桤木。导出脚本将这些贴图的色彩与模型的材质配色合并，打包到 GLB 里。

## 近景材质和水面联调

在 Blender 4.5 中执行上述脚本时，`relief()` 按原始材质纹理的明度梯度生成 256 × 256 的切线空间细节法线。12 种材质共享 6 张法线贴图，强度在各材质的 Normal Map 节点上调整。这些贴图只描述局部表面起伏，模型轮廓和接触遮蔽由网格和顶点色负责。

船边的 [波纹模拟](../../games/fruit-drift/wave-field.js) 覆盖 16 × 12 米。桌面使用 160 × 120 网格和 60 Hz 固定步长，轻量档使用 96 × 72 和 30 Hz。纹理 RG 存坡度，B 存泡沫，A 存高度。波纹随水流漂移，船前进和转弯时按整格搬移数据，剩余的位移由着色器采样坐标补足。修改范围、流速或编码时请同步检查 [水面着色器](../../games/fruit-drift/water.js) 和 [入水反馈](../../games/fruit-drift/water-effects.js)。

执行 `node scripts/check-fruit-waves.cjs` 可离线检查两档模拟的腾空、落水、暂停、转弯、重开、单桨入水、衰减和障碍物扰流。在游戏中还需确认桨叶离水后泡沫留在水中，左右水花随航向分离，靠近浮木时浮木随波倾斜且礁石静止。

## 两岸模型与绘画材质

[场景设定图](riverbank-design.jpg)确立了果树和垂柳的不同剪影、岸石的断层、浮木的分杈以及木箱的漆带。[riverbank.blend](riverbank.blend) 里按道具分开保存。工作文件将道具放开供编辑。游戏用的 [riverbank.glb](../../games/fruit-drift/art/riverbank.glb) 把每个道具合并为一个网格并归回各自的原点。

```powershell
blender --background --factory-startup --python-exit-code 1 --python art-source/fruit-drift/build-riverbank.py
```

沿岸栽种、物件位置和碰撞由游戏控制。树木与岸石共享贴图，以实例方式绘制。岸岩、峡谷断岩与两种水中礁石有独立的岩块轮廓和裂缝。修改障碍时按原有碰撞宽度检查可见外缘。悬挂水果用独立网格，预览时检查果梗和枝梢是否相接。

蕨类小叶沿弯曲的叶轴成对排列，花丛底部使用有厚度的圆叶。岸边植被的根部按地形高度放置。摘果用的树枝通过 `branchReach` 对齐河岸和水果，沿枝分布的 `BranchFoliage` 保持原比例。检查叶片时从俯视和贴近水面的角度各看一次。

树木、草丛和岸石的 `Far` 网格在 GLB 导出时由正式模型生成。远景和倒影使用这些网格，靠近船的位置会切回正式网格。

绘制岩石、树皮、叶冠和木箱使用 [场景材质原图](fractures-bark-leaves.jpg)。水纹底图保存在 [河面材质原图](river-gouache-original.jpg)。运行时贴图位于 [游戏素材目录](../../games/fruit-drift/art)，光照分层和轮廓在 [illustration.js](../../games/fruit-drift/illustration.js) 中调整。

### ImageGen 提示词

使用内置 ImageGen 生成，自左至右检查树、岩石、浮木和箱子在游戏镜头里的识别性。

- 场景设定图用 “Original production design sheet for a third-person 3D family game about a little beaver canoeing through an orchard gorge. Upper half a richly staged two-bank game view. Lower half clear turnaround designs for a gnarled apple tree, a riverside willow, layered river shale, forked driftwood and a washed apple crate. Hand-painted gouache, broad stylized planes, selective weathered details, deep petrol teal, warm cedar, russet, olive and slate. Open center channel and asymmetrical banks.”
- 材质底图用 “A strictly exact two-by-two game texture atlas without borders. Top left vertical cedar grain, top right river slate, bottom left overlapping olive moss brushwork, bottom right elongated horizontal aqua gouache flecks over blue-green water. Flat, low-contrast, seamless-looking textures.”
- [暮色远景](../../games/fruit-drift/art/ink-dusk-panorama.jpg)用 “An original ultrawide hand-painted background skybox. Empty distant orchard mountains with a gorge opening at the center. Dark teal and ultramarine silhouette, receding violet hills, burnt peach and copper sunset. Ink-dark planes, cool indigo shadows, graphic brushwork and broad cloud swaths. Horizon glow at roughly 75% down. No foreground, water, characters or interface.”
- 场景材质用 “Hand-inked gouache texture plate in a two-by-two grid. Rough cedar bark with uneven ink channels, fractured slate with branching indigo fissures and warm worn edges, overlapping olive and jade leaf silhouettes, and copper-orange dry-brushed wood.”
- 角色和小船材质用 “Two-by-two diffuse texture plate with tapered copper beaver fur locks, weathered rust-orange woven canvas, distressed petrol-blue canoe paint, and golden alder wood with visible knife marks. Coherent hand-inked gouache and cool shadows.”
- 河狸转面用 “Original model sheet for a North American beaver in a teal cedar canoe. Front three-quarter, profile, and elevated rear silhouette, plus reach, catch, draw and lifted return thumbnails. Squat shape, small round ears, wide continuous nape, broad near-flat muzzle, paired warm incisors, long broad paddle-shaped tail, wraparound paws, rust canvas vest and teal scarf.”
- [果园交篮码头](../../games/fruit-drift/art/orchard-dock.png)用 “Isolated short L-shaped orchard delivery dock with oiled cedar planks, jade-painted edges, hitching posts with cream ropes, a low landing basket and cobblestone steps. Elevated aft three-quarter view in hand-painted gouache. Transparent background, no people or text.” 三维码头和水果浮标保存在河岸 Blender 文件中。
- [飞跃斜木](../../games/fruit-drift/art/rapid-ramp.png)用 “Isolated short, low cedar slipway from an overhead rear three-quarter view. Rounded toe at the waterline rising to a rounded lip braced by two smooth stones, weathered timber, soft jade-painted edge strips, matte gouache. Transparent background, no water, arrows or text.” 三维版本为河岸 Blender 文件中的 `RapidRamp`。
- 辨认水果的 [红苹果](../../games/fruit-drift/art/apple-red.png)、[青苹果](../../games/fruit-drift/art/apple-green.png)、[青梨](../../games/fruit-drift/art/pear-green.png)和[黄梨](../../games/fruit-drift/art/pear-yellow.png)共用原画 “Four isolated fruit illustrations in an evenly spaced two-by-two layout on transparent alpha. Red apple, green apple, green European pear, yellow European pear. Clear contrasting apple and pear silhouettes, front three-quarter view, matte gouache and dusk light, no labels or ground.”
- [橙子切面](../../games/fruit-drift/art/orange-cut.png)用 “One sweet orange cut across its equator, almost head-on with a little thickness visible. Orange peel, pale pith, eight or nine juicy segments, matte warm gouache, genuine transparent background.”
- [岸边小浣熊](../../games/fruit-drift/art/lesson-raccoon.png)用 “Original North American raccoon orchard keeper with gray-brown fur, rust scarf and striped tail. Elevated front three-quarter full body, one paw raised, empty wicker basket in the other, soft cool shadows and peach light, matte gouache, genuine transparent background.”

采摘的三维果枝绕树干弯下再回弹，`BasketFlex` 是篮筐的落果反馈节点，`Harvest` 保留篮内果实的定位。采摘树使用独立的 `PickingTree`，果枝只挂本次要摘的果实。辨认路线使用预先录好的普通话提示，切面出现时先问水果名称，作出选择后再读出名称。

## 二十种新增水果

用内置 ImageGen 生成五张双排果实图，第一排是完整果实，第二排按相同顺序展示切面。“Four evenly spaced columns and two rows on transparent alpha, whole fruit above, matching authentic cut flesh and seeds below, front three-quarter hand-painted gouache, generous gutters, no text or shadows.” 每组四种，顺序从香蕉、草莓、西瓜、葡萄起，按 [水果目录](../../games/fruit-drift/fruit-catalog.js) 排列。游戏使用裁切后重新排成五列的 [整果图集](../../games/fruit-drift/art/orchard-whole.png)和[切面图集](../../games/fruit-drift/art/orchard-cut.png)。

[果皮图集](../../games/fruit-drift/art/orchard-peel.png)保留各自的表面特征。提示词用 “Fresh removed fruit peels with visible inner surface, including a striped watermelon rind, pineapple skin with hexagonal eyes, fuzzy kiwifruit skin, pink dragon fruit scales, thick spongy pomelo pith, bumpy lychee shell and porous orange peel.” [果核与籽图集](../../games/fruit-drift/art/orchard-pit.png)用 “Fruit-specific pits or seeds as the dominant shape with a little recognizable flesh, including a craggy peach stone, flattish fibrous mango stone, smooth cherry pit, narrow plum pit, glossy lychee and longan seeds, papaya's black seed cavity and pomegranate arils.”

[岸边果篮](../../games/fruit-drift/art/market-pier.png)用 “Isolated short golden cedar landing with a shallow wicker produce tray, left end by the river, narrow walkway anchored to the right, painterly warm gouache, transparent alpha, no fruit or lettering.” 三维版本为河岸 Blender 文件里的 `MarketPier`。图集保留给认果提示、界面和二维兼容模式。

每趟设置两处认果点，按已作答次数逐步引入切面、果皮和果核或籽。题目用图和[普通话语音](../../games/fruit-drift/art/voice-field-guide.wav)提示。看到题目才记入近期记录，左右位置每趟重新分配。选错或滑过时，游戏继续运行。

## 山谷与立体果园

[落日山谷](../../games/fruit-drift/art/orchard-valley.jpg)用内置 ImageGen 生成。画面要点为 “Painterly gouache sunset over a river valley, glowing apricot sky, layered blue mountains, forest silhouettes, a distant central opening with the sun reflected on water, no text.” 天幕和远水在 [water.js](../../games/fruit-drift/water.js) 中共用投影，调整日落位置时也要检查河面高光和弯道两端。

`riverbank.blend` 里的 23 种水果共用 25 个独立网格，苹果和梨各有两种配色。每个整果从果枝或托盘到小船、码头沿用同一模型。托盘按果实包围盒底部摆放。枝头水果的旋转支点放在果梗顶端。小浣熊 `OrchardKeeper`、岸边托盘、终点藤篮使用闭合截面的藤圈。重新导出后应检查藤圈接缝和提篮底部。

服装沿用原照片中的浅黄短袖、五颗彩星和深色短裤，保留漂流设定的橙色背心与青色围巾。`tee_rows` 和 `vest_rows` 分别控制衣身和背心轮廓。`print_point()` 把正面的五颗星和背后的绣星贴合到对应曲面。改动后同时检查正面握桨、背面回桨和低配模式的 12 帧图集。

船和桶桶队长共 71,302 个三角面。`Head`、`FlyingScarf`、`OarL` 和 `OarR` 在采样划桨动作后叠加转头、迎风和靠岸抬桨。`PigtailL`、`PigtailR`、`BrowL` 和 `BrowR` 分别控制双辫和眉毛。以 1.6 秒的双桨循环为基准，辫子每 0.8 秒轻摆一次。运行时随速度和转向变化。船体取样船首、船尾和两舷的实时波高。试航时在 91 米和 265 米分别贴近两岸检查船桨间距，在 352 米观察从船尾交果。开启减少动态效果时保持固定跟随镜头。

## 第三阶段 · 沿岸地标

在 Blender 4.5 中打开 [landmarks.blend](landmarks.blend) 查看六处地标。[构建脚本](build-landmarks.py) 使用河岸原有的水粉材质图集和顶点遮蔽。需要从脚本重建源文件与游戏用的 [landmarks.glb](../../games/fruit-drift/art/landmarks.glb) 时，运行以下命令。

```powershell
blender --background --factory-startup --python-exit-code 1 --python art-source/fruit-drift/build-landmarks.py
node scripts/check-fruit-landmarks.cjs
node scripts/check-fruit-waves.cjs
```

| 河段 | 地标里程 | 建议观察位置 |
| --- | --- | --- |
| 晨光果园 | 34 米 | 11 米和 24 米看轮板入水，靠右行船检查桨叶间距 |
| 林间溪谷 | 135 米 | 105 米看桥下两条航线 |
| 瀑布峡谷 | 233 米 | 203 米看拱洞中的彩虹 |
| 秋日枫林 | 356 米 | 330 米看市集，352 米看果篮交接 |
| 萤火森林 | 450 米 | 414 米和 432 米看灯笼和倒影 |
| 雪山湖 | 551 米 | 531 米看左岸木屋 |

[地标布局](../../games/fruit-drift/landmarks.js) 控制沿岸留空、轮轴和灯笼位置。磨坊在后续每圈提前 55 米选址，避开右岸采摘点。调整河湾时同步修改 [地形](../../games/fruit-drift/world3d.js) 和 [水边泡沫](../../games/fruit-drift/water.js) 的岸线偏移。改变灯距或悬垂高度时同步检查纸罩、光晕和水面虚像。地标只用于三维渲染，二维模式仍使用原河道。

## 航行、分岔与连摘

[航行参数](../../games/fruit-drift/voyage.js) 使用米和秒。横坐标为船道比例，三维渲染时乘以 5.3 米。地形、障碍、镜头、波浪和浅滩共用弯道中心线。调整中心线时同步更新 `water.js` 的 `riverCenter` 和扰流斜率。每圈 229 至 233 米下降 1.38 米，顶点着色器、岸线、船的离水运动都按同一高度差计算。

[关卡生成](../../games/fruit-drift/river.js) 先布置两个认果点和 352 米的交篮码头，再按河段生成后续路线。118 米选择航道，岛头前的水流将小船带向选择的一边。左侧采梨，右侧摘橙子。遇到岩石和水帘时靠最右侧收集金梨。夜间水果和萤火虫使用同一个 `firefly` 函数定位。雪山段转向保留更久的惯性。

每个正常水果落篮时计一次连摘，碰撞或 6.5 秒没有正常落果后重新计数。五连摘提供冲刺，八连摘触发 5 秒丰收冲浪。额外果实计入收获总量，不能递归触发下一轮奖励。认果题前预留反应时间。三维场景由 [ride3d.js](../../games/fruit-drift/ride3d.js) 组合小岛、萤火虫、冰块、果架和篮筐特效，新增道具由同一份地标脚本导出。

执行 `node scripts/check-fruit-voyage.cjs`，检查左右选路、飞跃和落水、连摘、擦边、碰撞、认果区间和夜间采摘。浏览器复查 112、164、188、199、231、358、423 和 551 米，以及关闭 WebGL 后的二维航行。

## 六段河道

[journey.js](../../games/fruit-drift/journey.js) 将 612 米分为六段，依次为晨光果园、林间溪谷、瀑布峡谷、秋日枫林、萤火森林和雪山湖。每段结束前的 38 米让天空、水色和日照渐变，按前方 17 米处选色。原来的单幅落日背景保留作色彩参考。检查新效果可分别在 11、124、234、314、435 和 535 米截图。

重建时保留同目录的 [occlusion.py](occlusion.py)。脚本在导出阶段按活动关节分组，将局部环境遮蔽烘焙到顶点色。船和桶桶队长使用 `Contact`，岸边模型使用 `Paint`。树叶用曲面网格贴合各簇树冠。叶簇、蝴蝶和枫叶共用一张打包进 GLB 的透明图集。更新图集后重新运行河岸导出脚本。

桌面模式使用实时阴影与屏幕空间柔光。触屏模式保留烘焙遮蔽，减少近景范围、倒影和水下折射更新频率。场景对象由 [habitat.js](../../games/fruit-drift/habitat.js) 控制。开发时可用浏览器的 `#river-3d` 元素检查 `data-quality` 属性，`high` 和 `light` 分别对应两档。两档都应测试暂停、重新开始和 612 米处的循环衔接。

以下两张素材均由内置 ImageGen 生成。保存前将天空转为 JPEG，将透明素材压缩为 768 × 704 PNG。

### [天空图集](../../games/fruit-drift/art/river-skies.jpg)

```text
A production sky texture atlas for an original animated children's 3D rafting adventure game. One square sheet, exactly 2 equal columns by 3 equal rows of landscape paintings touching at straight seams, no gutters frames writing or margins. Each of the six rectangles is a distinct beautiful hand painted distant panorama, designed to dissolve into the next. All have identical composition, low eye level from a wide river looking forward, distant shoreline horizon 75 percent down each panel, still water in bottom quarter, V shaped valley opening at horizontal center. Focus on dramatic skies and distinct iconic landmarks centered just above the horizon. Distant mountains, no close foreground, no people, no boats. Lush animated feature art direction, graphic gouache brushwork, soft atmosphere, vivid luminous colour, bold value shapes, painterly, cinematic.
Top left: sunny spring morning, peach pink cumulus, buttery sun just left of center, apple-green rolling hills and a charming tiny red roofed windmill on a hill.
Top right: secret towering spruce forest river, turquoise jade mossy mountains with natural stone arch over distant river and warm sun shafts breaking through canopy.
Middle left: dramatic tall silver waterfalls tumbling into a misty blue lagoon among tall flat-topped cliffs, bright misty sun and a delicate small rainbow.
Middle right: rich autumn red maple hills with dreamy violet layered distant mountains at golden sunset, glowing orange sun.
Bottom left: enchanted night, deep indigo violet pines beside a lake, pale soft glowing crescent moon low above center, stars and blue aurora.
Bottom right: stunning snowcapped alpine peaks and fluffy white billowing clouds around a deep clear blue mountain lake in sparkling light.
Exactly SIX equal independent panoramic rectangles. No text, labels, UI, dividing lines or figures.
```

### [树叶与蝴蝶图集](../../games/fruit-drift/art/woodland.png)

```text
Game asset sprite atlas on fully transparent alpha. A clean 2 by 2 grid, FOUR separate isolated elements with 10% clear space around each and no overlap. Original children's adventure game painterly gouache, crisp expressive chunky shapes and rich hand-painted highlights with deep emerald shadows and backlit golden edges, no outlines. Top left: one dense round spray of 18 individual overlapping bright spring green oval apple leaves with a small curved twig, front view. Top right: lush irregular thick bushy tuft of weeping willow leaves curving downward, blue-green and jade, sunny tips, no stem sticking out. Bottom left: one large isolated scarlet maple leaf with golden edges, veins and short stem, top view. Bottom right: one small yellow and orange butterfly, top view wings wide open fully symmetric, head facing up, no shadow, no additional decorations. Absolutely no background or square tiles or text.
```
