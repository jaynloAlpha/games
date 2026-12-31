# 猫爪对决美术源文件

## 运行和导出

在仓库根目录执行 `node art-source/cat-duel/build.cjs`，导出 `target/cat-duel.html` 和 `target/cat-duel-visuals.html`。前者是离线游戏，后者可以逐帧检查站姿、移动、格挡、庆祝动作和攻击。游戏目录内已包含预渲染美术，运行游戏不需要安装 Blender。

## 局域网对战

运行 `cargo build --release --bin cat-lan`，Windows 生成的 `target/release/cat-lan.exe` 已包含游戏、二维码和房间服务。使用方法见[局域网对战](局域网对战.md)。开发时可用 `cargo run --bin cat-lan -- --no-open` 只启动服务。在另一终端用已安装 Playwright 和 Chrome 的 Node 环境执行 `node scripts/check-cat-lan.cjs`。如默认端口被占用，可以在脚本后附加窗口显示的地址并去掉 `#host`。

Clay Play 主程序也支持联机，需要使用可访问的局域网 IPv4 地址和 HTTP 端口。邀请链接、游戏和 WebSocket 在同一个服务上。房间服务按 60 Hz 分发双方按键，浏览器各自运行相同的战斗模拟。修改角色数量时同步调整 `src/lan.rs` 的角色编号上限。

## 擂台与镜头

在选猫画面用 Q、E 或场地名两侧的箭头切换场景。单机和练习场记住本地选项，联机由房主选择。场景顺序见 `scenery.js` 中的 `Scenery.names`，新增时要同步更新 `src/lan.rs` 的范围和 `build.cjs` 内嵌资源清单。

`Duel.bounds` 给出世界边界 −60 到 1340，开局角色位于 345 和 935。场景分层与镜头均不参与碰撞。地板和脚掌使用相同的水平位移和缩放。远景、中景护栏和环境粒子使用不同视差。地板和边角的近景只绘制一次，按场景缓存。触屏不绘制虚化近景，系统偏好减少动态效果时暂停环境动画。

导出后运行 `node scripts/check-cat-stages.cjs` 检查选场和六种取景。用 `node art-source/cat-duel/capture-stages.cjs` 导出实机视频，需要 Playwright、Chrome 和 FFmpeg。

## 角色结构

- 在 `games/cat-duel/stances.js` 中调整髋部、肩部、头、背部厚度、胸腹体积和四个爪子的落点。坐标为面向右侧的局部坐标，地面为零，向上为负值。
- `games/cat-duel/cats.js` 根据战斗状态计算关节位置、蓄力、出招和受击。游戏使用二维实时关节驱动躯干、四肢、尾巴和衣饰。头和爪使用 Blender 的正交渲染图集。花卷翻滚时切换为独立的全身序列。
- `games/cat-duel/roster.js` 记录角色顺序、配色、性能和招式参数。调整角色顺序后应重做图集。姿势和呼吸频率按格斗可读性设计。角色共用主要受击范围，修改外形后检查近身、最远命中和挥空距离。

## 投技、必杀与方向防御

- `roster.js` 的 `throws` 为每只猫设置独立的双人关键帧。各列依次为帧号、出招者相对位移、出招者高度、对手相对出招者的水平偏移、对手高度和旋转弧度。以面向右为正，靠墙时整体平移，保持两个角色的相对距离。动作在 `cats.js` 的 `clinchPose` 和 `combat.js` 的 `throwFrame` 中同步。
- 投技起手 6 帧，有效距离 342，抓住后允许 8 帧拆投。防御方向按当帧朝向判定，按后站防，斜后下蹲防。下蹲加快爪扫腿，跳攻走上段。重招、绝技和必杀根据角色的 `band` 区分。网络输入编号 3 现为下蹲，7 是投技。更新服务端后两名玩家都应刷新页面。
- `cinema.js` 保存角色配色、运镜参数、起手面板和各角色的图形特效。镜头只读取模拟状态。必杀起手冻结 20 帧，末击命中冻结 27 帧。判定使用模拟时钟，特效使用独立的表现时钟。命中、未命中和格挡的效果分开处理。
- 动作回放提供每只猫的 13 组操作，投技从近身开始，必杀以满能量开始。演示由游戏代码生成，实战依然需要积攒能量。视频演示按 0.8 倍速播放。

## 轮廓和关节检查

`cats.js` 的 `build` 表按角色调整腰长、收腹、颈部前伸与上抬、四肢粗细。`articulate` 取当帧的肩、胯和爪，计算腰部、胸腔、后颈、肘腕和膝踝。朝向翻转、花卷翻滚以及赤豆踢击的额外旋转仍在绘制层处理。头部和卷身的 Blender 图集沿用原版。

- `node scripts/check-cat-anatomy.cjs` 检查落脚、关节数值、重复采样和双向快爪。输出 `target/cat-anatomy.csv`，坐标为面向右侧的角色局部坐标，尚未乘角色缩放或施加镜头变换。
- 导出回放网页后，用装有 Playwright 和 Chrome 的环境执行 `node art-source/cat-duel/rig-review.cjs`。查看 `target/rig-*.png`，对比各角色待机、走步、站防、蹲防、受击和连续出招的轮廓。
- 若保留了上一版回放网页，可执行 `node art-source/cat-duel/rig-compare.cjs target/rig-before.html`。用同一份对局快照驱动两套造型，输出同帧对比图和半速视频。可用环境变量 `FFMPEG` 指定编码器，或传 `--still` 只导出图片。
- 单独打开回放网页，镜头菜单可选择实战、角色特写或对手特写。特写按整段动作预留高度，隐藏特效并跟随角色根节点。

## 重建图集

以下命令从仓库根目录执行。生成脚本使用 Blender 5.2，图集打包脚本需要 Node 能加载 sharp。使用单独启动的 Blender 后台进程，避免改动手头已打开的文件。

```text
node art-source/cat-duel/sample.cjs
blender --background --factory-startup --python-exit-code 1 --python art-source/cat-duel/studio.py
node art-source/cat-duel/pack-studio.cjs
blender --background --factory-startup --python-exit-code 1 --python art-source/cat-duel/roll.py
node art-source/cat-duel/pack-roll.cjs
node art-source/cat-duel/build.cjs
```

`target/cat-studio/v2/Fighters.blend` 中的 Moon terrace 场景包含 12 个模型和头尾待机关键帧，使用父子节点组织部件。每只猫导出待机、攻击、受击、获胜、闭眼、蓄力、侧转出手、格挡八个头部状态和两种爪部视角。主图集为 `studio.webp`，花卷的独立图集为 `roll.webp`。重新生成会刷新 v2 目录中的工程，手工编辑时请另存。

## 检查动作和平衡

重爪、突进、绝技、必杀的水平路程和离地轨迹由 `combat.js` 的 `drive` 按招式帧驱动，命中停顿期间不推进。每帧只累加该段曲线的位移增量，贴墙会损失部分行程。碰撞使用实际离地高度。选猫时会把行程压缩在各自半边，逐帧回放页保留实战位移。

方向＋重爪以按键按下时的朝向为准，下蹲组合键优先。普通与突进重爪命中后可在起手判定起的 12 帧内用快爪追击，停顿期间也可输入。只在乌龙、花卷的必杀首击有效且目标背后留有落位空间时允许穿身。切换朝向不改变输入所属席位。

`rush-motion.csv` 记录每只猫的重招、突进、追击、必杀和投技。包含停顿的累计采样时间为秒，位置使用擂台坐标，`lift` 向上为正。动作幅度按实战可读性调节，测试起点与对手的位置固定。每一招的水平路程按逐帧水平位移绝对值累计，会计入后撤和换边。

`sample.cjs` 还会将引擎的 60 Hz 输入回放写入 `target/cat-studio/motion.csv`。每只猫占 11 秒，前 6 秒为待机，之后为前进、后退、停步和防御。drift 列检查稳定支撑期靠近镜头的后爪相邻帧的水平滑移。时间与动作按游戏设计设定，未使用实拍动作捕捉。

`target/cat-studio/art-motion.csv` 以每只猫 100 个时间步采样下蹲加重击的完整招式。root 坐标记录角色的世界位置和离地高度，头、胯、腕、后爪记录绘制变换前的局部坐标，Y 轴朝下。beat 为从 0 开始的段数编号，active 表示判定生效，freeze 为剩余命中停顿帧数。

执行 `node scripts/check-cat-duel.cjs 200` 检查连段、格挡、绝技能量与各段命中帧、反击、后撤、回合切换和 66 组换边对局。报告中的胜率是一次测试快照，修改战斗参数后需重新核对。
