# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

Expo SDK 57 / React Native 0.86 / expo-router / Tamagui v4 / Hermes。移动主目标 Android（versionCode 3 / 1.2.0），Web 为 expo web 导出，共享同一套 TSX。桌面端 v1.7.2 为独立历史产物（仅安装包，源码不在本树）。

## Users

在手机上听流媒体音乐、管理个人歌单与云端曲库的中文用户。典型场景：通勤/办公时后台播放，随时切歌、看歌词、收藏、按网络与续播偏好控制。次要场景：Web 宽屏浏览。

## Product Purpose

提供酷狗曲库接入的第三方音乐客户端：搜索、推荐、歌单、排行、登录、云盘、歌词、音质、插件市场。成功 = 找歌快、播放稳、控制顺手。

## Positioning

以酷狗开放接口为数据源、以本地可控设置（音质/仅 Wi-Fi/自动续播/定时关闭/插件）为差异的轻量客户端；不复制官方客户端的功能堆叠。

## Operating Context

后台播放 + 锁屏控制 + 蓝牙设备为真实使用场景；移动端优先，Web 为同一包的适配视图。数据来自上游 API，未登录时搜索等能力受限。

## Capabilities and Constraints

- 已在树内：三 Tab（首页/发现/我的）、搜索、播放器全屏、歌单详情、排行、歌手/专辑、云盘、历史、登录、插件市场、设置。
- 约束：expo-audio 57 原生不提供锁屏切歌指令；OTA 未配置（本地构建提示）；上游搜索需登录；主题色预设 6 种可切换；默认视觉由本轮设计契约接管。
- 未决：桌面端 v1.7.2 源码未提供，本轮不覆盖。

## Brand Commitments

应用名 MoeKoe Music / 墨柯音乐（用户界面沿用既有命名）。用户本轮明确绑定：视觉改为中性冷色系，参考主流音乐软件，简约/干净/克制，减少多余装饰，统一配色/字体/间距/图标/组件；保留业务逻辑与核心功能不变。

## Evidence on Hand

- 源码：`C:/dev/fork-src/src`，UI 约 10k 行；主题 `src/constants/theme.ts` + `src/constants/accents.ts`。
- 实测基线：雷电模拟器 Android 9，1.2.0 冒烟 25 PASS / 0 FAIL（报告 `G:/项目/MoeKoe-Music-三端/1.2.0-模拟器冒烟结果.md`）。
- 无品牌视觉规范文件、无原始设计稿、无真实用户研究数据；不得臆造。

## Product Principles

1. 播放优先：任何视觉改动不得增加到达播放控制的步数。
2. 信息密度服从可扫描性：列表与卡片先让歌名/歌手可读，再谈装饰。
3. 系统一致：同一 token 驱动明暗两套主题与 6 种强调色。
4. 约束透明：上游/登录/网络限制以明确状态呈现，不伪造结果。
5. 改动可回退：每阶段 git 提交，UI 改动与业务逻辑分离。
