---
name: MoeKoe Music
description: 中性冷色系的三端音乐客户端界面系统（Operate）
colors:
  primary: "#2C6E8F"
  primary-dark: "#6FB3D2"
  primary-on: "#FFFFFF"
  bg-light: "#F4F6F8"
  card-light: "#FFFFFF"
  text-light: "#131A22"
  text-secondary-light: "#5A6672"
  text-tertiary-light: "#626D7A"
  bg-dark: "#101419"
  card-dark: "#191F26"
  text-dark: "#E8EDF2"
  text-secondary-dark: "#A0ABB6"
  text-tertiary-dark: "#7B8794"
  border-light: "rgba(20, 32, 48, 0.08)"
  border-dark: "rgba(255, 255, 255, 0.08)"
  danger-light: "#D64545"
  danger-dark: "#FF6B6B"
  vip-light: "#A57626"
  vip-dark: "#E0B870"
typography:
  title:
    fontFamily: "system sans"
    fontSize: "18px"
    fontWeight: "700"
    letterSpacing: "0em"
  track-title:
    fontFamily: "system sans"
    fontSize: "15px"
    fontWeight: "600"
  body:
    fontFamily: "system sans"
    fontSize: "13px"
    fontWeight: "400"
  caption:
    fontFamily: "system sans"
    fontSize: "11.5px"
    fontWeight: "400"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "999px"
spacing:
  half: "2px"
  one: "4px"
  two: "8px"
  three: "16px"
  four: "24px"
  five: "32px"
  six: "64px"
components:
  tab-bar:
    backgroundColor: "{colors.card-light}"
    rounded: "0px"
  mini-player:
    backgroundColor: "{colors.bg-light}"
    rounded: "14px"
  song-row:
    backgroundColor: "transparent"
    rounded: "{rounded.md}"
---

## Overview

MoeKoe Music 是酷狗数据源的第三方音乐客户端。界面属 Operate 模式：用户来听歌、找歌、控制播放，视觉退居服务位置。2026-12 起视觉世界从品牌粉改为中性冷灰 + 单一冷色强调（默认石墨蓝），保留 6 种强调色可切换。

## Colors

主色为单一冷色强调。默认 preset `slate`（light `#2C6E8F` / dark `#6FB3D2`）；其余 5 预设（蓝/紫/绿/青/橙）仅在用户主动切换时生效。

基底为中性冷灰：light 背景 `#F4F6F8`、卡片 `#FFFFFF`；dark 背景 `#101419`、卡片 `#191F26`。全部正文/次要/三级文字对比度实测 ≥4.5:1。状态色仅两处：danger（错误）、vip（音质/会员），不参与装饰。

`src/constants/theme.ts` 是基底与字阶/圆角/间距的单一来源；`src/constants/accents.ts` 负责按 preset 派生强调色覆写，`getPalette()` 按 (accentId, scheme) 缓存引用。UI 组件一律通过 `usePalette()` 取色，禁止硬编码品牌色。

## Typography

统一系统 sans（RN 平台默认）。Hierarchy 靠字号与字重拉开，不靠颜色或字距：

- 分区标题 18 / 700（SectionHeader）
- 曲目名 15 / 600（SongListItem）
- 正文 13 / 400
- 副文与时长 11.5–12 / 400，用 textSecondary 或达标 textTertiary

字重仅 400/600/700 三档。字距默认 0，仅极少数标签用 tracking。

## Layout

移动端：底部固定 3 Tab（首页/发现/我的）+ 悬浮迷你播放条（封面 42×42 方角、歌名歌手、播放/下一首、2px 进度）。全屏播放页为封面/歌词双页 + 进度控制三段式。

宽屏（≥680px）：内容最大宽 800px 居中，歌单 3 列，Tab bar 与 mini player 保持居中约束。所有主要页面（首页/发现/我的/历史/歌单/设置）均接 `MaxContentWidth`。

## Elevation & Depth

去掉 nav/mini-player 的大范围投影，改用 1px 描边（hairline）+ 底色差表达层级。仅全屏播放页封面保留一组带 offset 的柔和投影（offset 0,10 / blur 20 / opacity 0.12–0.32）。不再使用高亮彩色 halo。

## Shapes

圆角四档：8 / 12 / 16 / 999。卡片与列表行 12，大容器 16，胶囊全圆。封面小图 9–12，与卡片对齐。禁止每屏自造圆角数值。

## Components

- **TabItem**：Ionicons 线性/实心切换（focused 用实心 + accent），下方 10px 标签，字重 600/700 区分状态。
- **MiniPlayer**：方形封面替掉旋转黑胶，42px，`borderRadius 14`，hairline 描边，无投影；播放键保留 accentSoft 底作为唯一焦点。
- **SongListItem**：圆角 12，激活行用 accentSoft + accent 标题；音质/VIP 为中性描边小标签；右侧时长用 tabular-nums。
- **SectionHeader**：标题 18/700，副标题 12/regular，右侧操作文字 accent/600。
- **播放器**：封面/歌词双页，顶栏「定时/倍速/音质」为紧凑文字 chip（中性态，激活时 accent），进度与控制居中限宽 620px。

图标统一 Ionicons（个别播放列表图标 MaterialCommunityIcons 保持既有），不混用其他图标字体。

## Do's and Don'ts

- 用 `usePalette()` 取色，不要写死 hex。
- 层级用字号/字重/底色差，不用彩色光晕和大投影。
- 改默认视觉走 `Palette` + `DEFAULT_ACCENT_ID`，不逐个组件改色。
- 不在标题上方加 kicker/eyebrow，不用渐变文字。
- 不新增 emoji/Unicode 图形当图标。
- 预设色切换能力必须保留；不要因换默认而删除其他 preset。
