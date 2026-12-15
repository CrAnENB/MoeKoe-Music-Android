# Surface: MoeKoe 全端界面（RN + Web 宽屏）

Mode: Operate · Audience: 移动端听歌用户 + Web 宽屏浏览者

## Direction contract

THESIS: 音乐播放器的界面是一套安静的操作台——内容（封面/歌名/歌手/进度）是主体，控件只在需要时出现；拒绝以大面积品牌色、渐变和投影把界面变成宣传页。

OWN-WORLD: 中性冷灰基底（light 近白偏冷、dark 石墨蓝灰），单一冷色强调（默认青蓝，保留 6 预设切换）；字重与字号拉开层级而非颜色堆叠；1px 描边与低对比分隔线代替阴影；圆角克制（卡片 12–16，胶囊全圆）；图标统一 Ionicons 线性、单一字重。

STORY: 用户 2 秒内看到在播什么、能立即播放/切歌；列表里歌名歌手始终可读；设置状态（定时/仅 Wi-Fi/音质）以中性标签呈现，不抢主内容。

FIRST VIEWPORT: 移动端首页 = 顶部搜索胶囊 → 推荐歌单横滑 → 每日歌曲分区；底部固定 3 Tab + 悬浮迷你播放器（封面方角小图、标题、播放、下一首、2px 进度）。宽屏 = 同样内容但最大宽 800 居中，歌单 3 列、搜索胶囊置顶居中。

FORM: code-led；采纳主流音乐 App 的标准导航模型（底部 Tab + 迷你播放条 + 全屏播放页），不从视觉世界推导布局。

seed: none (pinned) — 用户明确指定「换中性冷色系 / 参考主流音乐软件布局 / 简约干净克制 / 结构+token / 业务逻辑不变」。

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## 影响文件（直接对回请求）

- token: `src/constants/theme.ts`、`src/constants/accents.ts`
- 导航/播放: `src/app/(tabs)/_layout.tsx`、`src/components/ui/mini-player.tsx`、`src/app/player.tsx`
- 列表/卡片/分区: `src/components/ui/song-list-item.tsx`、`section-header.tsx`、`playlist-card.tsx`、`rank-card.tsx`、`artwork.tsx`
- 页面: `src/app/(tabs)/index.tsx`、`discover.tsx`、`me.tsx`、`src/app/settings.tsx`
- 文档: `DESIGN.md`、`PRODUCT.md`

## 明确不做

- 不动 API / store / 路由 / 业务逻辑 / 上游数据。
- 不做桌面端 v1.7.2（无源码）。
- 不加新功能、不加动画库、不引入新图标字体。
