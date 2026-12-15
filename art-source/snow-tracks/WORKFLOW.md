# 踏雪寻踪：暖屋守林人 · Blender 3D 清线美术工作流

本项目采用 **欧漫清线风（Ligne Claire）+ 大留白微缩雪原** 的三维渲染架构：在 Blender 4.0 中以程序化几何与清线墨槽构建木屋、雪院家园建筑、层叠雪松、冬日道具、十一种雪地脚印与痕迹印章以及十个可动角色，并在运行时通过 Three.js 自定义阶梯冰蓝阴影与背面墨线壳（Inverted-Hull Smooth Normal Outline）实现零全屏后处理开销的 60fps 绘本画面。

## 重新生成 Blender 源文件与运行时 GLB

在仓库根目录执行以下命令，可从同一套 Python 脚本完整重建 `.blend` 源文件、游戏运行期 `.glb` 模型及高清清线封面：

```bash
# 1. 生成暖木屋、五种雪院营造建筑、三档雪松、岩石、雪包、物证与十一种 3D 脚印/羽痕印章
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/build-world.py

# 2. 生成小守林人与九种冬日动物（幼鹿、赤狐、雪兔、红松鼠、小野猪、雪松鸡、白雪鸮、小猞猁、小水獭）
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/build-characters.py

# 3. 使用 Cycles 零噪点阶梯光 + Freestyle 书法墨线渲染 16:9 封面
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/render-cover.py
```

## 节点命名与导出约定

- **[snow-world.blend](snow-world.blend)** → **[snow-world.glb](../../games/snow-tracks/art/snow-world.glb)**：
  - `WarmCabin`：包含原木横板墙体（内嵌 `MatInk` 板缝墨槽）、积雪厚屋顶、石烟囱、柴火堆、木桶与门廊积雪长凳；子节点 `CabinDoorPivot` 控制归家推门动画，`CabinWindowGlow` 控制炉火窗光亮度，`ChimneyTip` 为实时三维炊烟带与烟圈的生成锚点。
  - `YardBuildStake`、`YardBirdhouse`、`YardHaystack`、`YardFeedTable`、`YardWoodShed`：暖屋雪院四处家园营造地块木桩与建成后的三维建筑（松木高栖鸟屋、暖暖干草垛、带迷你冰滑道的原木喂食滑台、储柴棚与冬至暖灯架）。
  - `SnowPineTall` / `SnowPineMid` / `SnowPineSmall`：三档波浪裙边层叠雪松，供运行时 `THREE.InstancedMesh` 合批绘制及单棵互动摇雪。
  - `CragRockA` / `CragRockB`、`SnowMound`、`FallenLog`、`TreeStump`、`WoodBundle`、`PineConeProp`、`TrailLantern`、`WoodBirdFeeder`：雪原遮挡地形、动物藏身处、木屋喂鸟台与可拾取柴火/路灯。
  - `ClueFeather`、`ClueShellHeap`、`ClueGnawedTwig`：雪地剧场与雪地小侦探案件的三维现场物证（斑纹飞羽、红松鼠剥开的松果鳞片壳堆、白雪兔 45° 斜切啃痕灌木枝）。
  - `TrackBoot` / `TrackFawn` / `TrackFox` / `TrackHare` / `TrackSquirrel` / `TrackBoar` / `TrackBird` / `TrackOwl` / `TrackLynx` / `TrackOtter` / `TrackWingSweep`：十一种双层（冰蓝凹沿 `MatTrackRim` + 深墨印心 `MatTrackInk`，支持运行时 `aSnowCover` 新旧积雪覆盖度着色）立体足迹与翅膀扫雪印章。
- **[characters.blend](characters.blend)** → **[characters.glb](../../games/snow-tracks/art/characters.glb)**：
  - `WinterRanger`（含 `Body`、`Head`、`ArmL`、`ArmR`、`LegL`、`LegR` 及背包挂柴锚点 `WoodCarry`）。
  - `Fawn`、`RedFox`、`SnowHare`、`RedSquirrel`、`LittleBoar`、`SnowPtarmigan`、`SnowyOwl`、`BabyLynx`、`RiverOtter`（均朝向 Blender `-Y`，对应 Three.js `+Z`，带四肢/双翼、头耳与尾巴独立旋转枢轴）。
