# 踏雪寻踪：暖屋守林人 · Blender 3D 清线美术工作流

本项目采用 **欧漫清线风（Ligne Claire）+ 大留白微缩雪谷** 的三维渲染架构：在 Blender 4.0 中以程序化几何与清线墨槽构建暖木屋、庭院营造木作、松林与白桦林、溪流跳石与可推倒独木桥、镜湖薄冰与冰裂纹、十一种雪地脚印/羽痕印章以及十个可动角色，并在运行时通过 Three.js 自定义阶梯冰蓝阴影与背面墨线壳（Inverted-Hull Smooth Normal Outline）实现零全屏后处理开销的 60fps 无缝绘本雪谷。

## 重新生成 Blender 源文件与运行时 GLB

在仓库根目录执行以下命令，可从同一套 Python 脚本完整重建 `.blend` 源文件、游戏运行期 `.glb` 模型及高清清线封面：

```bash
# 1. 生成暖木屋、庭院建筑、雪松与白桦树、跳石、推木独木桥、薄冰裂纹与十一种 3D 脚印印章
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/build-world.py

# 2. 生成小守林人与九种冬日动物（幼鹿、赤狐、雪兔、红松鼠、小野猪、雪松鸡、白雪鸮、小猞猁、小水獭）
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/build-characters.py

# 3. 使用 Cycles 零噪点阶梯光 + Freestyle 书法墨线渲染 16:9 封面
blender --background --factory-startup --python-exit-code 1 --python art-source/snow-tracks/render-cover.py
```

## 节点命名与导出约定

- **[snow-world.blend](snow-world.blend)** → **[snow-world.glb](../../games/snow-tracks/art/snow-world.glb)**：
  - `WarmCabin`：原木横板墙体（内嵌 `MatInk` 板缝墨槽）、积雪厚屋顶、石烟囱、柴火堆、木桶与门廊长凳；子节点 `CabinDoorPivot` 控制归家推门动画，`CabinWindowGlow` 控制炉火窗光亮度，`ChimneyTip` 为实时三维炊烟带与烟圈锚点。
  - `YardBuildStake`、`YardBirdhouse`、`YardHaystack`、`YardFeedTable`、`YardWoodShed`：庭院四处木桩地标与背柴靠近自动建成的三维家园建筑。
  - `SnowPineTall` / `SnowPineMid` / `SnowPineSmall`、`WhiteBirchTree` / `BirchSmall`：三档波浪裙边层叠雪松与两档水墨树皮白桦树，供运行时 `THREE.InstancedMesh` 合批绘制。
  - `SteppingStone`、`PushBridgeLog`、`ThinIcePatch`、`ThinIceCrack`、`LakeReedDrift`、`RidgeStoneCairn`：西涧白桦溪下沉跳石、可推倒横跨溪流的雪松独木桥、东湾冰封镜湖薄冰板与冰裂墨纹、冰湖芦苇雪墩以及北岭山顶石砌风标台。
  - `CragRockA` / `CragRockB`、`SnowMound`、`FallenLog`、`TreeStump`、`WoodBundle`、`PineConeProp`、`TrailLantern`、`WoodBirdFeeder`、`ClueFeather`、`ClueShellHeap`、`ClueGnawedTwig`：地形掩体、动物藏身处与雪地环境叙事细节。
  - `TrackBoot` / `TrackFawn` / `TrackFox` / `TrackHare` / `TrackSquirrel` / `TrackBoar` / `TrackBird` / `TrackOwl` / `TrackLynx` / `TrackOtter` / `TrackWingSweep`：十一种双层（冰蓝凹沿 `MatTrackRim` + 深墨印心 `MatTrackInk`，支持运行时 `aSnowCover` 新旧与冰面擦痕着色）立体足迹与翅膀扫雪印章。
- **[characters.blend](characters.blend)** → **[characters.glb](../../games/snow-tracks/art/characters.glb)**：
  - `WinterRanger`（含 `Body`、`Head`、`ArmL`、`ArmR`、`LegL`、`LegR` 及背包挂柴锚点 `WoodCarry`，支持踏雪行走与冰湖溜冰姿态）。
  - `Fawn`、`RedFox`、`SnowHare`、`RedSquirrel`、`LittleBoar`、`SnowPtarmigan`、`SnowyOwl`、`BabyLynx`、`RiverOtter`（带四肢/双翼、头耳与尾巴独立旋转枢轴，其中 `RiverOtter` 支持冰面肚皮滑行姿态）。
