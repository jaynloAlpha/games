# 水果漂流的角色美术

[小船和河狸的设定图](canoe-beaver-design.jpg)确定了船体配色、围巾和夹克的材质。[河狸新转面与动作设定](beaver-turnaround.jpg)补充了头颈轮廓、背影和宽扁尾巴。体态参考了[史密森尼国家动物园](https://nationalzoo.si.edu/animals/beaver)。入水、躯干转动和出水回桨参考了 [Paddle Canada 的前划说明](https://manuals.paddlecanada.com/en/canoe/canoe-strokes-resource-document/)。

## 在 Blender 中修改

打开 [canoe-beaver.blend](canoe-beaver.blend)。`Playable asset` 包含船壳、船舷、甲板、篮筐、河狸和双桨。模型与动作以可编辑的对象、网格、曲线和关键帧保存，材质贴图已打包。切换到 `Model review` 中的相机可以预览游戏常见角度。

划桨循环在 30 fps 下使用第 1 至 49 帧，首尾姿势一致。两臂用各自的肩肘骨链，蒙皮权重在肘部混合。手和桨共用握点，双桨交替够桨、入水、推水和翻桨抬回。`BladeL`、`BladeR` 穿过实时波面时触发水花和划水声。`Harvest` 下的水果在拾取后显示。

## 导出和检查

把 `Playable asset` 导出到 [canoe-beaver.glb](../../games/fruit-drift/art/canoe-beaver.glb)。导出时保留 `RiderLean`、`Harvest`、`BladeL` 和 `BladeR`，把双桨、前臂和上半身的轨道导入同一个循环动画。编辑源文件时可另存一份导出副本，按父级和材质合并静态网格以减少绘制次数。

这版的 Blender 源文件和游戏模型可以从同一份脚本重新生成。运行下方命令会重建两个文件，并把预览渲染到 `target/drift-hero-review.png`、`target/drift-hero-portrait.png` 和 `target/fruit-drift-beaver-close.png`。

```powershell
blender --background --factory-startup --python-exit-code 1 --python art-source/fruit-drift/build-hero.py -- --preview
```

在水果漂流里检查移动和暂停、桨叶入水，以及篮筐拾取水果后的显示。在窄屏布局下确认船和桨叶仍在可见范围内。

[河狸与小船的材质原图](fur-canvas-cedar.jpg)分为毛束、帆布、船漆和桤木。导出脚本将这些贴图的色彩与模型的材质配色合并，打包到 GLB 里。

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

[岸边果篮](../../games/fruit-drift/art/market-pier.png)用 “Isolated short golden cedar landing with a shallow wicker produce tray, left end by the river, narrow walkway anchored to the right, painterly warm gouache, transparent alpha, no fruit or lettering.” 三维版本为河岸 Blender 文件里的 `MarketPier`。新增水果使用生成的立体风格图像，在场景中随果篮和小船移动。

每趟设置两处认果点，按已作答次数逐步引入切面、果皮和果核或籽。题目用图和[普通话语音](../../games/fruit-drift/art/voice-field-guide.wav)提示。看到题目才记入近期记录，左右位置每趟重新分配。选错或滑过时，游戏继续运行。
