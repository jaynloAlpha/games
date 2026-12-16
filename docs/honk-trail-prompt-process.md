# 《嘎嘎山道》提示词与实现过程

[打开图文开发手记](honk-trail-prompt-process.html) · 可离线阅读。按提示编号回看当时的备选方案、实际选择和试玩画面，拖动分隔线对比改动前后。

最初，玩家可以把旅人的帽子丢进几步外的石泉。后来，这顶帽子多了一个去处。鹅可以趁旅人没看见，叼着帽子跑过木桥，给农庄的稻草人戴上。要是旅人追来，鹅还能钻进花丛，等他走开。

**同一顶帽子，串起了这个项目的几次转变。** 先让鹅能捣蛋，再让居民发现失物、追赶大鹅，接着给玩家留出逃跑的岔路和藏身的花丛。最后才有了一个更具体的画面要求——隔着屏幕，玩家能不能一眼看出帽子在哪、桥怎么走、哪丛花能藏身？

| 石泉站经典版 · 整座小岛尽收眼底 | 山谷第五版 · 同一座石泉成了旅途起点 |
| --- | --- |
| ![经典版的小岛、四项任务和物品气泡](../art-source/honk-trail/preview-play.jpg) | ![第五版开场，鹅、旅人、喷泉与左侧木桥](../art-source/honk-trail/preview-town.jpg) |

这份记录按时间保留了 **27 条用户开发提示和 1 次路线选择**。引用框内是用户原话，保留了简短的“做”“继续”和原有笔误。其余文字根据会话与项目文件整理，解释每次接着做什么、怎么实现、试玩后又发现了什么。两张概念图的完整英文提示词单独放在文末，读正文不需要懂代码。

## 版本速览

| 版本 | 用户提示 | 当时要解决的问题 | 这一轮能玩到什么 |
| --- | --- | --- | --- |
| 石泉站经典版 | 01–12 | 一张山野插画能做成什么游戏？ | 大鹅能走、叼、放、叫，完成 4 项任务，拿到明信片 |
| 山谷第一版 | 13–17 | 鹅变好看了，世界能不能也有反应？ | 广场和农庄之间能连续跑，居民会追、会找，能完成 12 项任务 |
| 山谷第二版 | 18 | 地图变大后，为什么要去别的地方？ | 七区连通，物品能跨区使用，43 项任务可以在同一局完成 |
| 山谷第三版 | 19–21 | 房子穿地、文字挡路、鹅的动作少 | 建筑有地基，目标回到场景里，鹅能展翅威慑 |
| 山谷第四版 | 22–23 | 能展翅了，可翅膀为什么看着不对？ | 重做整片翅膀、灌木与草叶，重新检查动作和遮挡 |
| 山谷第五版 | 24–27 | 参考图和游戏画面还差在哪？ | 用两张概念图对照农庄、木桥和广场，反复调整实机画面 |

“阶段”和“版本”是两种计数。最初的世界重构分七个阶段，前 3 个做成山谷第一版，后 4 个做成第二版。后来每次提出新方案，阶段就重新编号。**最后的“三个区域”指一段连续路程**，木桥连接农庄和广场，地图仍有七个正式区域。

## 一、先让一只鹅在石泉边捣蛋

**2026 年 12 月 14 日至 15 日 · DeepSeek Harness · 提示 01–12**

### 01–07　从插画到第一次试玩

> **01**　拉取这个项目https://github.com/jaynloAlpha/games.git

项目所在的 Clay Play 是一个小游戏平台，已经能加载各自独立的游戏。助手沿用平台的目录规则，把游戏放进 [games/honk-trail](../games/honk-trail/)，平台本身不需要改动。

接下来，用户给了一张水粉和墨线风格的阿尔卑斯山野插画。画里有旅人、石泉、草甸、雪山和积云。

> **02**　用这种风格做一个游戏，你有什么想法吗？

> **03**　继续

第一次回复中断后，用户让助手接着讨论，随后两问把主角和视角定了下来。

> **04**　如果做一个大鹅的游戏呢？

> **05**　感觉可以，然后有点类似45度的俯视角的3D如何？用blender，风格化？

> **06**　可以，你做下试试

助手把插画中原本静止的东西变成了能互动的对象。旅人的帽子可以叼走，石泉成了放帽子的地方，蓝鸟会等着吃面包。先把这些都放在一块小岛上，玩家就能在同一屏里看到物品和目的地。

| 小任务 | 玩家怎么做 | 游戏需要处理什么 |
| --- | --- | --- |
| 帽子进泉 | 点旅人的帽子，再点石泉 | 帽子从旅人头上移到鹅嘴里，最后落进水里 |
| 信藏花丛 | 从信箱取信，送进花丛 | 判断嘴里叼着什么、到了哪个目标旁边 |
| 面包喂鸟 | 叼面包去找蓝鸟 | 让小鸟对送来的食物有反应 |
| 吓散云羊 | 走近羊群，嘎叫一声 | 判断距离，让声音也能完成任务 |

模型由 Blender 制作，浏览器里的 Three.js 负责把它们画出来。鹅的头、脚和翅膀可以分别活动。点地面时游戏计算路线，点物品时鹅走过去叼起，点目的地时再放下。键盘也能操作。完成任务后会生成明信片，关掉页面再回来可以继续。

> **07**　给我个链接让我玩

助手启动本地服务，交付了能直接玩的链接。由此，下一轮反馈有了具体对象。今天仍能从 [经典版入口](../games/honk-trail/classic.html) 找到这条玩法路线，启动方法见 [游戏说明](../games/honk-trail/README.md)。

### 08–10　为什么第一次调色后还要重画云

> **08**　视觉感受着实一般，如果让你精进优化，你会如何做？

> **09**　做

第一轮主要调整明暗和轮廓。草地有了笔触和花点，石头添了苔藓，土路有了磨损。近处物件的变化很多，远处占了大片画面的云却仍由几个简单形状拼成。

> **10**　你这真的优化了吗，背景的云我3岁外甥女都能画吧

这条反馈把问题定位到了背景。助手先算出云团的体积，分出向阳的暖面、背光的冷面和云团相互遮住的地方，再叠上笔触和断续的墨线。山、树、草坡分层绘制，最后和天空合成一张[经典版背景图](../games/honk-trail/backdrop.jpg)。这样，画云的细节不用在游戏每一帧里重新计算。

### 11–12　“2 分”之后，决定保留实时 3D

> **11**　感觉还是差，10分我只能给到2分，你能想办法先达到6分吗

> **12**　整体的视觉感受上

助手提出过三条路。可以改成以手绘图层为主的 2.5D 场景，可以继续重做实时 3D，也可以只改界面和构图。用户在选项里选择了 **“坚持实时 3D”**。这次选择单独记录，不计入 27 条文字提示。

这个选择决定了后面怎么改。玩家拉近镜头、鹅转身时，羽毛要有厚度，石泉要看得出一圈圈砌石，树冠也要经得起从不同角度看。助手重新制作了鹅、旅人、喷泉和树木，给木头、石材、布料和羽毛加上不同的表面细节。镜头从约 45° 调到约 38°，让角色的侧面露得更多。助手还用手绘图标替换了按钮里的表情符号，给标题和正文配了不同的中文字体，重新排了任务栏和明信片。

这一轮检查了四项任务、重开、存档、竖屏和平台入口。**6 分是用户提出的目标，记录中没有用户给出的达标评分。** 当时助手仍觉得山体和树冠的几何形状太明显。一次外部生成背景与贴图的尝试也因水印和风格不稳定被放弃。

## 二、从重做一只鹅，到让整个山谷有反应

**12 月 15 日 19:29–20:26 · Codex · 提示 13–17 · 山谷第一版**

### 13–15　做好主角之后，用户把范围扩大了

> **13**　看下嘎嘎山道这个游戏，比较简陋，如果让你精进视觉感受和玩法，你会如何做？

> **14**　视觉上主要应该是建模不行，可以用blender重构一下

Codex 接手后，先试玩石泉站，重做了大鹅，并交付[当时的小岛全景](../art-source/honk-trail/preview-scene.jpg)和试玩版。下一条提示既确认了这一步，也重新定义了项目要做多大。

> **15**　我看你改了鹅的模型，确实改得不错。但我要的其实是世界的大重构，包括把活动区域放得很大，并且人有自己的AI系统能够觉察鹅的行为并进行反制，内容量要大一些，里边的所有模型也都要进行重构，还有一些其他我没想到的你也可以补充设计。先给我个方案

助手提出七区山谷方案。要让人有自己的生活，得先给居民安排去处和日程。要让鹅能逃跑，地图上就得有岔路、遮挡和藏身处。要让玩家愿意来回跑，同一件东西还得有不同用途。第一批先用石泉广场和苹果农庄验证这些关系。

### 16–17　用一个农夫验证居民会不会反制

> **16**　可以，按照方案开始吧，直接开始123阶段一起

这批工作先把地图、居民和任务接在一起。比如“借顶帽子”同时用到了旅人的行动路线、过河的桥和农庄的稻草人。等这条路线能跑通，用户又给画面加了一条限制。

> **17**　看你的建模感觉还是差点意思，你参考下Tiny Delivery的画风试试，而且建筑密度不要太大，会感觉单个画面信息量很多

地图要大，玩家眼前的东西又不能太多。地图边界扩到约 **76 × 52 米**，按当时的边界面积估算约为原来的 47 倍。镜头改成跟着鹅移动，玩家每次只看见附近一段路。建筑分散到各处，路口留出视线，远处用薄雾分出前后。

![山谷第一版石泉广场，鹅、旅人和邮差已经在同一片可行走的场地里](honk-trail-prompt-process/village-square.jpg)

**居民的 AI 在游戏里是什么样？** 以农夫老林为例，他会浇水、除草、查看蔬菜、整理果箱。游戏按照他所在的位置、脸朝的方向和中间有没有障碍来判断他能不能看见鹅。听见响声，他会转向声源。亲眼看见鹅叼走自己的东西，他才有了明确的追赶目标。

| 玩家做了什么 | 农夫怎么回应 | 留给玩家的机会 |
| --- | --- | --- |
| 趁农夫背对菜畦时叼走胡萝卜 | 没看见鹅时，可能先去查看响声 | 用轻步减少动静，趁他转身绕开 |
| 叼着胡萝卜进入他的视野 | 先吃惊，然后追赶，追上会把胡萝卜拿回去 | 利用他反应的时间跑开 |
| 逃到遮挡后面，钻进开花的矮树丛 | 丢失视线后，去最后看见鹅的地方搜索 | 等他离开，或换个方向溜走 |
| 再次被农夫发现拿东西 | 门口没人挡着时，他会暂时关上木门 | 靠近门闩自己开门，再穿过门口 |

这段过程也写进了[行为测试](../art-source/honk-trail/test-world.cjs)。整理本文时重放了一次测试，鹅在第 5.35 秒叼到胡萝卜，农夫到第 11.03 秒才发现，约第 13.10 秒开始追。拿回胡萝卜后，第二次发现失窃，木门关上了。脚本再让鹅开门通过。**这些秒数只描述这一次测试**，玩家从另一侧接近，结果就可能不同。

这一版已经能连续完成 12 项任务。石泉广场和苹果农庄各有 6 项，原来的“帽子进泉”和新加的“借顶帽子”都保留了下来。

## 三、七个区域怎样连成一局游戏

**12 月 15 日 20:28–20:47 · 提示 18 · 山谷第二版**

> **18**　先继续接下来的四个阶段一起做，等昨晚我们再回过头来优化画面

用户把画面精修留到下一轮，先做完世界方案剩下的四个阶段。石泉广场、苹果农庄之外，又接入面包街、邮局小巷、风车牧场、森林营地和湖畔码头。玩家一路走过去，中间不用切换场景。

| 世界方案的阶段 | 做了什么 | 玩家能感受到的变化 |
| --- | --- | --- |
| 第 4 阶段 | 为物品设置重量、能否漂浮、可送达的地方和触发效果 | 鹅能叼着苹果跑，遇到野餐布则要拖着走 |
| 第 5 阶段 | 把七区的道路、任务和 10 位居民的日程接起来 | 旅人去拍石泉，面包师在和面、看炉火和摆盘之间走动 |
| 第 6 阶段 | 加入 10 种动物、昼夜天气、纪念品和湖边鹅窝 | 能乘船、喂动物，还能挑六件收藏品摆进鹅窝 |
| 第 7 阶段 | 补齐动作、音效、任务指引、触控和自动存档 | 可以中途停下，回来接着完成跨区任务 |

### 一只苹果有四个去处

第一版的任务“苹果搬家”只需要把落果叼进木箱。扩展玩法时，助手给苹果加了三个去处。玩家每次捡起苹果，都可以选其中一条路线。

| 带去哪里 | 会发生什么 |
| --- | --- |
| 农庄木箱 | 完成“苹果搬家” |
| 风车牧场的食槽 | 完成“苹果领队” |
| 面包街的烤炉 | 触发隐藏印章“苹果派” |
| 湖畔的野餐地 | 凑齐六样野餐用品中的一样，还要带去野餐布、可颂、奶酪、鱼和花束 |

同样的做法也用在可颂上。送到餐桌会引来小鸟，放进烤炉则完成另一项任务。想增加一段玩法，有时只需让已有物品在另一个地点产生不同结果。

第二版共有 **43 项任务、24 枚秘密印章、35 件能叼起或拖动的物品和 49 件纪念品**。这里要验证的是，同一只鹅按不同顺序拿走物品、被追回、再次取得后，后面的任务还能不能完成。测试脚本在同一局里跑完了 43 项任务，另外逐项检查了秘密条件和收藏。

[查看第二版湖畔码头的乘船实景](../art-source/honk-trail/preview-dock.jpg)

## 四、把提示放回场景，让鹅自己表达意图

**12 月 15 日 20:47 至 16 日 10:24 · 提示 19–21 · 山谷第三版**

> **19**　总结一下美术视觉感受的精进优化方向，另外一是房子有时候会与地面穿模的问题，二是不要太web操作，比如过量UI和文本有时候会中断游戏心流以及遮挡游戏内容，应当让操作、目标等尽量直接在游戏可视，三是大鹅的动作要生动一些，比如现实中大鹅是会张开翅膀挑衅的，你可以参考一下大鹅的行动模式。先给个方案。

这次用户一次点出了三种会打断游玩的情况。助手将方案拆成造型、画面密度、区域特色、界面、动作和验证六个方向。接下来的“前四个阶段”指这套新方案。

> **20**　先前四个阶段一起做

> **21**　继续

### 房子为什么会穿进山坡

以前只要把房子中心放到地面高度，正中间就能对齐。可房子有宽度，坡上那一角可能埋进土里，坡下那一角又会悬空。即使把整栋屋子抬高，门口也可能多出一道跨不过去的坎。

这次助手先按每栋建筑的占地、朝向和台阶深度，在地形上整出一小块平地。石基向下延伸，院子外缘再慢慢接回原来的坡度。检查时沿整块地基取样，还单独让鹅从外面找路到门前。七块地基一共检查了 **30,492 个地形采样点**。同时把主建筑从 14 栋减到 7 栋，给道路和院子留出位置。

### 从“看任务栏”变成“看手里的东西”

| 以前 | 这一轮改完后 |
| --- | --- |
| 顶部常驻任务文字，要读提示再找目标 | 靠近物品能看到光点，需要时再打开配有实物小图的手册 |
| 一直显示操作说明，容易挡住路面 | 点物品叼起，点目的地送达。想知道还能送去哪，点手里的物品或按 C |
| 对白、天气文字和奖励弹窗抢走注意力 | 减少常驻文字，天气直接画在场景里，奖励不强制打断行动 |
| 手机上一直占着一块摇杆区域 | 手指在左半屏拖动时才出现摇杆 |

### 让玩家从姿势看出鹅要做什么

轻点 F，鹅扑腾一下。按住 F，鹅压低脖子、展开翅膀。面向附近居民再按空格嘎叫，对方会短暂退让。同一位居民有一段适应时间，玩家需要抓住空当离开。下水以后，F 改为潜水。

为此，鹅的颈部、眼睛、翅膀和脚掌都能单独动。脚步跟着走过的距离变化，低头、奔跑和威慑也有不同姿势。[第三版的威慑画面](../art-source/honk-trail/preview-pose.jpg)已经能看出鹅在压颈，但把拍翅动作停在另一个角度，问题就露出来了。

## 五、两张局部截图让翅膀和草丛返工

**12 月 16 日 10:34–10:58 · 提示 22–23 · 山谷第四版**

> **22**　哪有大鹅的翅膀是这样的。。另外整体的建模都很粗糙，比如这个是草丛？还有地面上尖尖的草，你再想一下如何进行视觉优化

| 用户截下的展翅瞬间 | 用户截下的灌木和地面 |
| --- | --- |
| ![翅膀中段折起，外侧羽毛直立](honk-trail-prompt-process/feedback-wing.png) | ![圆团上插着尖叶，后方地面散布三角形草尖](honk-trail-prompt-process/feedback-hedge.png) |

从背面看，翅膀中间出现了一个硬折角，末端像两只竖起来的手。右图中，灌木主体是几个圆团，叶片零散地插在上面，地上的小草又像一排排三角钉。两张图把“粗糙”具体到了**外轮廓、弯曲方向和叶片怎么长**。

助手先做了一个能旋转、缩放、暂停动作的三维样板，把新旧模型放在一起看。确认要改哪些形状后，再提出五阶段方案。

> **23**　你五个阶段一起做吧

这一轮的工作可以按下面五个问题理解。

1. **翼尖为什么像手指？** 先做出从肩部连到翼尖的一整片展开翅膀，再铺上短羽和外侧长羽。拍动时肩部先动，翼尖稍后跟上。收翅时羽片沿身体向后叠。
2. **草丛为什么像一块石头？** 先做出高低不同的叶丛，再让宽叶从里向外搭下来。白花长在灌木上，能叼走的花束用橙红色区分。
3. **草地为什么扎眼？** 去掉散落在路面的尖锥，把低矮圆叶、花和水草分组放在路边与岸边，留出鹅走动的地方。
4. **居民为什么像木偶？** 补上眨眼、转头、寻找和惊退，让拿着的东西跟着手走。建筑也补了屋檐、窗台和门饰。
5. **跑动时还能看清鹅吗？** 调整镜头跟随、光影和前景遮挡。树或建筑挡住鹅时，临时隐去挡视线的上半部，保留地面上的影子。

| 第四版实机 · 从背面检查整片翅膀 | 第四版实机 · 靠近花丛看叶片 |
| --- | --- |
| ![第四版的鹅展开连续翼面](honk-trail-prompt-process/valley4-flap.jpg) | ![第四版的鹅、白花灌木和可拾取花束](honk-trail-prompt-process/valley4-hedge.jpg) |

动作测试会读取模型上的翼尖位置，检查展翅幅度、收翅、威慑时的低头动作和落脚时脚掌有没有滑动。它能发现翅膀没展开、脚掌打滑等错误。至于翅膀看起来像不像鹅，仍要把动作停下来，从玩家实际看到的方向看。

## 六、对着两张概念图，重做一段能走通的路

**12 月 16 日 11:10–20:16 · 提示 24–27 · 山谷第五版**

> **24**　感觉还是差好多，给你看下动森和[Tiny Delivery](https://store.steampowered.com/app/3812830/Tiny_Delivery/)  的实际图，你想下优化方案

> **25**　继续

用户这次附上了两张实际游戏截图。《Tiny Delivery》的乡间路上，细节主要聚在篱笆、树下和水岸，中间有一条清楚的行进路线。《动物森友会》的广场里，树叶一层压一层，木桶、铺石和衣服能看出不同的质感。把两张图和第四版并排看，就能把问题拆开。

- **看农庄时，先看路。** 把前景路灯让开，让一条磨旧的小路从树下斜着通到桥头。鹅展开白翅膀时，下面留一块安静的草地。
- **看广场时，先看谁最醒目。** 鹅还是画面里最亮的白色。喷泉、黄铜雕像、布篷和石板要能分辨材质，又不能让每一样东西都抢眼。

助手以第四版截图为底，保留游戏镜头、鹅的位置和主要物件的相对大小，生成了农庄和广场两张概念图。第二张还参考了第一张的光色，让两处像在同一个山谷里。完整出图提示词收在文末。

> **26**　可以，就按这个方案来，先把这三个区域的六个阶段一起做了，尽量还原你给的两张概念图。

助手先按场景分工，重做树木和灌木、广场建筑与道具、溪流和桥，再把它们合到同一张可玩的地图里。中途已经有第一批实机截图，但贴地阴影、树冠层次和河床纹理仍要调整。

> **27**　继续

### 为什么有两张图，却做三个地方

从石泉广场出发，往左走过溪谷木桥，沿土路就到苹果农庄。桥头同时能看到水、石头、木栏、树荫和草坡。把桥也纳入这一轮，就能在连续走动中检查两端的画面能不能接上。

### 六个阶段分别改了什么

| 阶段 | 具体做法 | 到游戏里看什么 |
| --- | --- | --- |
| 1　材质 | 给木板顺着长边排木纹，石头保留细小色差，布篷加织纹，黄铜随光线出现亮边 | 同样是暖色，摊车的木轮、布篷和鹅雕像能否一眼分清 |
| 2　地表与植被 | 用短笔触铺草坪，路缘逐渐露土。把树叶做成弯曲的叠层，叶根暗、叶尖亮 | 走到篱笆边，能否看到树根、落果和脚边被拨开的草 |
| 3　建筑与道具 | 重建菜畦、木栏、石泉、面包摊车和长椅，给钟楼和谷仓补门框、门槛与台阶 | 拉近看，铺石有厚度，摊车有车辐，门口能走近 |
| 4　水与光影 | 沿桥桩和石块画出水纹，压暗桥底，给脚掌和车轮接触地面的地方补软阴影 | 水面亮斑会动，石头边有细涟漪，鹅站在地上有重量感 |
| 5　角色 | 重做旅人、邮差和农夫的衣帽，给鹅的围巾留出能摆动的尾端 | 跑动、转弯和急停时，围巾跟着动作摆，居民的道具跟着手动 |
| 6　构图与性能 | 挪开挡路的灯和路牌，减少远处纪念品的视觉干扰，把地形分块绘制 | 走过桥再回头，鹅和路仍然清楚。竖屏也能腾出中间的活动空间 |

### 第一次合进游戏后，又改了什么

第一轮画面里，树冠背光处像一整块，河底能看出规则网格，鹅脚和车轮也有点浮。于是把树冠下层调冷加深，给叶片加弯曲和叶脉，打散水底纹理，再给物体贴地的位置补一层阴影。

第二轮解决了悬浮感，却在羽毛边缘、草尖和石缝里留下了黑色颗粒。助手把阴影单独拿出来柔化，让远近差不多的表面共享阴影，尽量保留羽毛之间的分层。雨天复查时，原来的伞又像一顶平帽子，于是增加了弧形伞面、包边和随步伐轻摆的动作。

最后还改了一个直接影响玩法的细节。农庄苹果原来在篱笆后面，从镜头里看像悬在半空。把它挪到篱笆前的树下后，又重新跑了一遍拾取和送达任务，确认鹅真能走到它旁边。

### 同一机位看三张图

左边是改动前的游戏画面，中间是用来定方向的概念图，右边是修改后的游戏画面。**中间一列没有作为背景或模型贴进游戏。** 点击图片可以放大看细节。

| 第四版实机 | 目标概念图 | 第五版实机 |
| --- | --- | --- |
| [![农庄改动前](honk-trail-prompt-process/valley4-flap.jpg)](honk-trail-prompt-process/valley4-flap.jpg) | [![农庄概念图](honk-trail-prompt-process/direction-farm.png)](honk-trail-prompt-process/direction-farm.png) | [![农庄第五版实机](../art-source/honk-trail/preview-flap.jpg)](../art-source/honk-trail/preview-flap.jpg) |
| [![广场改动前](honk-trail-prompt-process/valley4-town.jpg)](honk-trail-prompt-process/valley4-town.jpg) | [![广场概念图](honk-trail-prompt-process/direction-town.png)](honk-trail-prompt-process/direction-town.png) | [![广场第五版实机](../art-source/honk-trail/preview-town.jpg)](../art-source/honk-trail/preview-town.jpg) |

对照农庄这排图，可以沿着鹅左边的土路一直看到桥头。对照广场这排图，可以看喷泉池壁的石缝、面包摊车的轮子和左下角灌木。概念图省略了散落的纪念品，实机保留了这些能收集的东西，只在远处缩小它们，走近后再突出显示。

| 第五版木桥 · 白天看桥面和水岸 | 第五版木桥 · 夜里看灯下的路 |
| --- | --- |
| ![白天的桥板、桥钉和沿岸水纹](../art-source/honk-trail/preview-bridge.jpg) | ![夜间的桥头灯光与萤火虫](honk-trail-prompt-process/valley5-night.jpg) |

**这一轮的范围和差距。** 第五版集中精修了这段路。其他区域沿用部分新模型、地表和光照，还没有逐一按概念图重做。对照目标图，树冠的自然层次、透过叶片的阳光、近处材质和居民表情仍有差距。

## 七、回头看，哪些提示真正改变了做法

**把“看着差”指给对方看。** 第 08 条只说视觉一般，第一轮便把精力分散到颜色、轮廓和地面。第 10 条点出云，第 22 条截下折起的翼尖和扎眼的草，下一步就具体到了重画背景、改变羽毛弯曲方式和重排草叶。

**说清楚要保留什么。** 第 15 条先肯定大鹅，再把范围扩到整个世界。第 17 条又限定建筑密度。合起来，地图要足够大，单个画面仍要让玩家找到鹅和路。第五版保留纪念品、降低它们在远处的存在感，也体现了同样的取舍。

**“继续”能有用，是因为前面已有明确的工作。** 第 03 条接上被中断的创意讨论，第 21 条接着做地基、界面和动作，第 25 条推进参考图分析与概念图，第 27 条补完第五版实机调整、复查和交付。单独把“继续”交给一个新会话，很难复现当时的决定。

### 如果要把这段经验用在下一个项目

下面是根据本项目整理的两个示例，方便换成自己的场景。它们不属于前面的 27 条原话。

**先请助手判断问题**

```text
请先看这两张游戏截图，暂时不要改代码。
第一张是现在的农庄，第二张是我希望接近的画面。
保留鹅的大小、观察角度和木桥位置。现在灯挡住了河岸，草尖抢眼，
鹅展开翅膀时，翼尖看着像两只手。
请分别说说哪些问题要改模型，哪些可以靠摆放或光线解决。
给一份分阶段方案，并写明每一步用什么角度、什么动作检查。
```

**确认范围后再执行**

```text
按刚才的方案，先做广场、木桥和农庄这一段。
保留原有任务、自动寻路和存档。不要新增常驻文字。
用同一机位拍改动前后的画面，标清概念图和实际游戏截图。
再从广场走到农庄，捡起苹果、交给木箱，试一次展翅和躲藏。
请说明哪些已经测过，哪些还没测，以及离目标图还差在哪里。
```

## 八、怎样核对这些结果

### 玩一遍就能看到的变化

1. 从石泉广场出发，看看旅人会不会转头、走动。试试轻点 F，再按住 F，观察两种展翅动作。
2. 往左走过木桥。沿着土路找到篱笆旁的落果，送进木箱。想试其他用途，可以在叼起苹果后按 C。
3. 被居民追赶时钻进白花灌木，观察叶丛压低和居民寻找的动作。[查看躲藏画面](../art-source/honk-trail/preview-hide.jpg)。
4. 打开手册选面包街的“小鸟包场”，按场景里的指引把可颂送到餐桌。退出再回来，检查任务进度是否保留。

### 测试能说明什么

| 检查方式 | 已经验证的内容 | 结果的边界 |
| --- | --- | --- |
| [居民与路线测试](../art-source/honk-trail/test-world.cjs) | 原有 12 项任务、视线遮挡、寻路、失物追回和农夫关门 | 覆盖设定好的场景，玩家还可能走出别的路线 |
| [七区玩法测试](../art-source/honk-trail/test-valley.cjs) | 同一局完成 43 项任务，另测 49 件纪念品、24 个隐藏条件、天气和存档恢复 | 任务通关、秘密和收藏分开检查，不能据此说一局就收齐了所有东西 |
| [模型与动作测试](../art-source/honk-trail/test-art.cjs) | 七块地基、入口、翼展、脚掌落地、潜水和模型部件。测试中收翅与展翅的宽度约为 1.05 米和 3.44 米 | 这些数值来自游戏模型，不能用来判断自然界大鹅的实际尺寸 |
| 浏览器试玩与截图 | 桌面开场、移动、展翅、晴雨、昼夜及 390 × 844 竖屏下的续玩和手册 | 当时桌面广场的一组采样中，帧时间中位数约为 16.7 毫秒。手机仅模拟了屏幕尺寸，尚未测真机性能 |

<details>
<summary>想看代码时展开 · 从模型到可玩的网页</summary>

项目用 Blender 5.2.3 LTS 负责造型，导出的 GLB 文件可以理解成一箱可重复使用的模型。浏览器用 Three.js r149 把它们摆到地图上，游戏规则决定居民去哪里、物品归谁，动作代码再让手、脚、翅膀跟着动。

| 想了解的问题 | 从哪些文件开始看 |
| --- | --- |
| 经典版的小岛和背景怎么做 | [build-scene.py](../art-source/honk-trail/build-scene.py) 生成石泉站模型，[render-backdrop.py](../art-source/honk-trail/render-backdrop.py) 画背景，[make-brush-texture.py](../art-source/honk-trail/make-brush-texture.py) 生成笔触。运行逻辑在 [game.js](../games/honk-trail/game.js) |
| 山谷的模型怎么进入游戏 | [build-world.py](../art-source/honk-trail/build-world.py) 组合树木、居民、建筑和道具，保存可编辑的 [village.blend](../art-source/honk-trail/village.blend)，导出 [village.glb](../games/honk-trail/art/village.glb)。具体分工见[美术工作流](../art-source/honk-trail/WORKFLOW.md) |
| 鹅怎么找路，居民怎么发现它 | [world.js](../games/honk-trail/world.js) 处理地形、遮挡和寻路，[simulation.js](../games/honk-trail/simulation.js) 处理视听、追逐和失物追回 |
| 一只苹果为什么有四个去处 | [chapter.js](../games/honk-trail/chapter.js) 列出区域、任务与秘密，[life.js](../games/honk-trail/life.js) 把物品、机关、动物和存档联系起来 |
| 翅膀为什么能弯，围巾怎么跟着动 | [flight.py](../art-source/honk-trail/flight.py) 建出展开的翅膀，[wardrobe.py](../art-source/honk-trail/wardrobe.py) 制作衣物与围巾，[gander.js](../games/honk-trail/gander.js) 按动作驱动它们 |
| 怎么画出路、草、桥和影子 | [landscape.js](../games/honk-trail/landscape.js) 拼装场景，[turf.js](../games/honk-trail/turf.js) 与 [meadow.js](../games/honk-trail/meadow.js) 生成地表和草叶，[brook.js](../games/honk-trail/brook.js) 处理溪桥，[finishes.js](../games/honk-trail/finishes.js) 与 [light.js](../games/honk-trail/light.js) 处理材质和光影 |
| 手册、镜头、天气和声音怎么配合 | [village.js](../games/honk-trail/village.js) 处理操作与界面，[village-view.js](../games/honk-trail/village-view.js) 和 [valley-view.js](../games/honk-trail/valley-view.js) 更新镜头、居民与天气，[sound.js](../games/honk-trail/sound.js) 合成音效 |

在仓库根目录执行以下命令即可重跑检查。想查看本文中农夫追赶的逐步记录，可给第一条命令加上 `--trace`。最后一条用 [bundle.py](../art-source/honk-trail/bundle.py) 把模型、脚本、字体和许可打包为一个可独立打开的网页。

```bash
node art-source/honk-trail/test-world.cjs
node art-source/honk-trail/test-valley.cjs
node art-source/honk-trail/test-art.cjs
python art-source/honk-trail/bundle.py honk-valley-5.html
```

</details>

## 记录来源与范围

- 本文沿用初稿整理的两段会话。时间均为北京时间，覆盖 2026 年 12 月 14 日 20:26 至 12 月 16 日 20:16 的游戏开发。12 月 16 日 20:37 提出的“把这个项目的提示词过程总结为一个文档，要能看出这个项目实现过程”和后续修订要求不计入开发提示。
- 提示 01–12 来自 DeepSeek Harness 会话 `session-267755b0-fc9e-49d3-a016-dd0f54245415`，截至 12 月 15 日 12:35。路线选择“坚持实时 3D”通过选项完成。
- 提示 13–27 来自 Codex 会话 `01a27976-456b-7530-934e-5c3b93dd37c3`，从 12 月 15 日 19:29 开始。版本按山谷试玩包的交付顺序排列，经典版单列。
- 使用说明见[游戏 README](../games/honk-trail/README.md)，重建模型和复核机位见[美术工作流](../art-source/honk-trail/WORKFLOW.md)。平台上的[山谷版](../games/honk-trail/index.html)与[石泉站经典版](../games/honk-trail/classic.html)有各自的入口。
- 用户提供了初始插画参考、翅膀与草丛的问题截图，以及《动物森友会》和《Tiny Delivery》的实机参考。文中的问题截图来自用户，概念图由助手根据第四版画面生成，其余游戏画面来自本项目各阶段的实机预览。部分预览只截取游戏画布，游玩时仍有必要的操作按钮。

## 附录　两张概念图的完整出图提示词

以下两段英文由助手撰写，用于内置 image_gen 工具。第一张输入图决定保留哪些位置和角色，后面的参考图分别用来说明光线、材质和色彩。想借鉴写法，可以先看每段开头如何限定镜头，再看末尾如何约束画面里不要出现的东西。

<details>
<summary>苹果农庄 · 完整提示词</summary>

输入顺序为第四版展翅画面、用户提供的 Tiny Delivery 截图、用户提供的动森截图。

```text
Use case: style-transfer. Create ONE landscape 16:9 full-bleed target frame of a polished original playable 3D cozy goose game, a concept paintover for environment art direction.
Image 1 is the EDIT TARGET, the game's existing apple farm by the brook. Preserve its overhead three-quarter gameplay camera looking down, the spatial relationships, and the little white goose from behind with spread wings, bright red scarf and two orange webbed feet on the ground in lower center. Preserve its charming round silhouette, feather overlaps, clean planes, and scale. Preserve the orchard on upper left with a straw-hatted little farmer in a yellow shirt, vegetable beds, low brown wooden rail fence, apple tree just left of center and an arched wooden bridge crossing a clear stream on upper right. Remove the distracting giant foreground lamp and floating markers. Keep the horizon out of frame. The goose is the unmistakable sharp bright focal point. 
Image 2 is reference for only the luminous countryside light, painterly color-grouped grass variation, soft glades and brook-edge richness. Image 3 is reference for only the finish of the tactile stylized 3D materials, designed canopy silhouettes, overlapping individually shaped leafy sprays, cohesive scale and warm bounce. Do not use either reference's characters, props, exact designs or composition.
Transform the plain floor and very basic toy spheres of image 1 into high-quality art-directed 3D game environment. A low warm, worn ochre earth track leads obliquely across a lush clearing to the right-hand bridge, fading through patches of clover and trampled short grass. Keep the center third very quiet and open for gameplay and clean contrast under the goose's wings. Group detail at margins. Long, coherent painterly sweeps of green short meadow turf, low clover, grass heads and only a few drifts of tiny ivory and cornflower-blue flowers around posts and the creek. Mounded uneven tree crown built of overlapping gently downward curving broad stylized leaf clusters, dark cool interior to thin translucent chartreuse sunlit tips. Bark grooves and splayed roots partly buried. Small ripe apples nestled in branches with stems. A single red apple resting under the tree beside the fence, attached to its contact shadow. The fence has slightly rounded worn plank edges, faint carved grain, irregular post heights. Right bank with flat moss-topped lavender slate stepping into the river, dark damp band and pale tiny eddies tracing the stones, shallow mint to deeper jade water with a few animated-looking glints and soft reflections. 
Warm late-afternoon light from upper left, leaf-shaped dappled pools of golden light on grass, cool blue-green shadow masses, subtle occlusion at every meeting surface, dimensional rounded edges, sculpted forms and restrained hand-painted textures. Clean high-production real-time 3D, no outlines. Keep foreground corners slightly soft and cooler with just a suggestion of out-of-focus leaf clusters framing the action. Clean readable center and playable negative space. No UI, captions, lettering, logos, arrows, watermark, borders, comparisons, additional buildings, extra geese or paths. Avoid flat plastic, repetitive standalone tufts, clutter, hyperrealism, painterly 2D brush illustration, overexposure or heavy lens effects.
```

</details>

<details>
<summary>石泉广场 · 完整提示词</summary>

输入顺序为第四版广场画面、苹果农庄概念图、用户提供的动森截图。

```text
Use case: style-transfer. Produce ONE 16:9 landscape art-direction paintover for the PLAZA of an original playable 3D goose game. 
Image 1 is the EDIT TARGET. Carefully keep the same 3/4 overhead game camera and preserve the screen positions, sizes and identities of this little white goose with red scarf standing in right-facing profile just below the center, two tiny round villagers to its upper left (the mint-shirted photographer with brown hat holds a camera, the navy postal worker faces away), its gold goose fountain on a ring of paving stones, birds just beyond the fountain, the cream-canopy bread cart to the right, the simple wooden bench, first two thirds of the cropped tiny building and trees at the top, and in front left a white-flowering bush behind a glimpse of woolly sheep. Keep it roomy, cheerful, quiet, and playable. No extra people, paths, buildings or set dressing. Make the fountain slightly less bright than the white player goose.
Image 2 is the color, design & render continuity REFERENCE for the SAME game, a nearby orchard. The goose should perfectly match that character, here resting its wings against its body. Image 3 is reference for richness and readability of leaf cluster shapes, wood, masonry, fabric finish only. Never copy characters, architecture, props, UI, text or composition of 3.
Upgrade image 1 to a polished art-directed real-time 3D look. The plaza is a warmly lit groomed village clearing. Unify grass into finely textured short turf, deeper green in shade with a quiet broad sunlit patch under the goose. Keep the open central lawn clear. Restrained little drifts of clover, wildflowers and soft grass around the base of the trees, shrubs, wall and posts. Rebuild both bushes from overlapping curved downturned leafy sprays with dark cool hollow centers, light catching on leaf tips, clusters of just a few vanilla daisies flowing along the outer edges, some soil and little ground leaves at their bases. Layered tree leaves near upper corners frame the scene with dappled shade. Paving is real subtly varied warm peach limestone with bevels, pale worn edges, radial seams, tiny grass tufts ONLY at the edge. The fountain has dimensional warm stone blocks, subtle wet rim, a small satin brass goose sculpture, understated lily pads, delicate falling streams of clear water with tiny ripples. The cart has cream-and-honey striped woven linen awning with piped scalloped edge, carved wood grain and warm brown real spoked wheels, wicker bread basket containing honey-colored baguettes. The clothes have matte fabric, rolled edges, stitched seams, soft shaded folds. Remove loose game tokens and false floating objects while retaining one small orange-red pickup bouquet lying on ground at right near bush. A warm soft keylight from upper left, a few sun patches with leafy edges, deep but lifting teal shadow in corners and good bounce in shadow, tight contact shadows where paws and objects meet ground. Make soft feather shading on the white goose even in light. Keep the same pleasantly chunky, simple silhouettes, low contrast texture and readable gameplay at all distances. Do not overdecorate. No menus, text, captions, watermark, borders, screenshot overlay, bokeh over characters, bloom, photographic realism or 2D brush strokes.
```

</details>
