export type PluginPermissionKey =
  | 'networkAccess'
  | 'fileAccess'
  | 'binaryContent'
  | 'storageAccess';

export type MarketPlugin = {
  /** 插件唯一 ID，对应官方 plugins.json 的 id 字段。 */
  id: string;
  name: string;
  description: string;
  /** 图标直链，加载失败时用首字母兜底。 */
  iconUrl: string;
  version: string;
  /** 插件要求的最低客户端版本，空串表示未声明。 */
  minVersion: string;
  author: string;
  repositoryUrl: string;
  /** 审核快照地址（对应源码那一次提交）。 */
  snapshotUrl: string;
  /** 上架报告 issue，官方市场"作者"链到这里。 */
  issueUrl: string;
  downloadUrl: string;
  permissions: PluginPermissionKey[];
};

/** 官方市场每页条数。 */
export const PLUGIN_PAGE_SIZE = 8;

/** 权限徽章文案，与官方市场一致。 */
export const PERMISSION_LABELS: Record<PluginPermissionKey, string> = {
  networkAccess: '联网访问',
  fileAccess: '文件访问',
  binaryContent: '含二进制',
  storageAccess: '存储权限',
};

/** 官方插件市场页；手机端只做浏览与下载，插件本身运行在桌面客户端。 */
export const MARKET_HOME_URL = 'https://music.moekoe.cn/plugins.html';
export const MARKET_REPO_URL = 'https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins';

/**
 * 内置静态清单：取自官方 plugins.json（MoeKoeMusic-Plugins@main），
 * 与官方市场同字段、同权限口径，随包发布，不发网络请求。
 */
export const MARKET_PLUGINS: MarketPlugin[] = [
  {
    id: "com.moekoe.search-suggest",
    name: "搜索建议",
    description: "在搜索框中输入关键词时，实时显示搜索建议和热度",
    iconUrl: "https://raw.githubusercontent.com/AZLightXwX/MoeKoe-Music-SearchTips/1.4.0/public/icons/icon.png",
    version: "1.4.0",
    minVersion: "1.7.2",
    author: "AZLightXwX",
    repositoryUrl: "https://github.com/AZLightXwX/MoeKoe-Music-SearchTips",
    snapshotUrl: "https://github.com/AZLightXwX/MoeKoe-Music-SearchTips/tree/1.4.0",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/283",
    downloadUrl: "https://github.com/AZLightXwX/MoeKoe-Music-SearchTips/releases/download/1.4.0/MoeKoe-Music-SearchTips-v1.4.0.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "convenient-theme",
    name: "convenient主题",
    description: "仿 EchoMusic 、MoeKoeMusic Lite风格",
    iconUrl: "https://raw.githubusercontent.com/Yngu196/convenient-theme/3841ccc7b27621ff5fcba4ecdaebbb9b101c5a9e/logo.png",
    version: "1.0.0",
    minVersion: "1.7.2",
    author: "Yngu196",
    repositoryUrl: "https://github.com/Yngu196/convenient-theme",
    snapshotUrl: "https://github.com/Yngu196/convenient-theme/tree/3841ccc7b27621ff5fcba4ecdaebbb9b101c5a9e",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/284",
    downloadUrl: "https://github.com/Yngu196/convenient-theme/archive/3841ccc7b27621ff5fcba4ecdaebbb9b101c5a9e.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-pixelbar-lyrics",
    name: "PixelBar 歌词",
    description: "把 MoeKoe Music 的歌词实时推送到漫步者花再 Halo PixelBar 像素屏，支持原文+翻译双行",
    iconUrl: "https://raw.githubusercontent.com/ncbldl0/moekoe-pixelbar-lyrics/5ba715f2d2387a93f08f5ef67b2737dd0d797aba/icons/icon16.png",
    version: "1.3.1",
    minVersion: "1.7.2",
    author: "ncbldl0",
    repositoryUrl: "https://github.com/ncbldl0/moekoe-pixelbar-lyrics",
    snapshotUrl: "https://github.com/ncbldl0/moekoe-pixelbar-lyrics/tree/5ba715f2d2387a93f08f5ef67b2737dd0d797aba",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/280",
    downloadUrl: "https://github.com/ncbldl0/moekoe-pixelbar-lyrics/archive/5ba715f2d2387a93f08f5ef67b2737dd0d797aba.zip",
    permissions: ['networkAccess', 'fileAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "moekoe-multi-playlist",
    name: "多播放列表",
    description: "在 MoeKoe Music 1.7.2 中保留五个播放列表：右键添加到指定列表、浏览与点播、记住每个列表上次播放的歌曲。",
    iconUrl: "https://raw.githubusercontent.com/Cyxlover/moekoe-music-multi-playlist/v1.0.8/public/icon.png",
    version: "1.0.8",
    minVersion: "1.7.2",
    author: "Cyxlover",
    repositoryUrl: "https://github.com/Cyxlover/moekoe-music-multi-playlist",
    snapshotUrl: "https://github.com/Cyxlover/moekoe-music-multi-playlist/tree/v1.0.8",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/279",
    downloadUrl: "https://github.com/Cyxlover/moekoe-music-multi-playlist/releases/download/v1.0.8/moekoe-multi-playlist-1.0.8.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "Taskbar-Lyrics",
    name: "Windows任务栏歌词插件",
    description: "在 Windows 任务栏上显示歌词，支持x64，原生arm64处于测试阶段",
    iconUrl: "https://raw.githubusercontent.com/Yngu196/TaskbarLyrics/v1.0.10/public/icons/icon256.png",
    version: "1.0.10",
    minVersion: "1.7.2",
    author: "Yngu196",
    repositoryUrl: "https://github.com/Yngu196/TaskbarLyrics",
    snapshotUrl: "https://github.com/Yngu196/TaskbarLyrics/tree/v1.0.10",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/272",
    downloadUrl: "https://github.com/Yngu196/TaskbarLyrics/releases/download/v1.0.10/moeKoe-taskbar-lyrics.zip",
    permissions: ['networkAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "moekoe-playerbar-heart",
    name: "MoeKoe 播放栏红心收藏",
    description: "在播放栏和全屏歌词页点击红心即可添加或取消收藏，并实时高亮显示红心颜色",
    iconUrl: "https://raw.githubusercontent.com/tangtao-6/MoeKoeMusic-moekoe-heart-plugin/336d8f89a130f047b7792567570cc86eb1837776/icons/icon16.png",
    version: "1.0.0",
    minVersion: "1.6.0",
    author: "tangtao-6",
    repositoryUrl: "https://github.com/tangtao-6/MoeKoeMusic-moekoe-heart-plugin",
    snapshotUrl: "https://github.com/tangtao-6/MoeKoeMusic-moekoe-heart-plugin/tree/336d8f89a130f047b7792567570cc86eb1837776",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/264",
    downloadUrl: "https://github.com/tangtao-6/MoeKoeMusic-moekoe-heart-plugin/archive/336d8f89a130f047b7792567570cc86eb1837776.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "sonic-scape",
    name: "声境音效 SonicScape",
    description: "全屏调音台：31 套预设、可拖点 10 段 EQ、三层动态低音、双段亮度、齿音保护、压缩、卷积混响、耳机 crossfeed、R128 响度、AutoEQ 导入。",
    iconUrl: "https://raw.githubusercontent.com/gaozil996/MoeKoeMusic-SonicScape/5e056206e92fac2d734680034aaf0ecd3a86fff8/icons/icon48.png",
    version: "1.1.0",
    minVersion: "1.7.0",
    author: "gaozil996",
    repositoryUrl: "https://github.com/gaozil996/MoeKoeMusic-SonicScape",
    snapshotUrl: "https://github.com/gaozil996/MoeKoeMusic-SonicScape/tree/5e056206e92fac2d734680034aaf0ecd3a86fff8",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/261",
    downloadUrl: "https://github.com/gaozil996/MoeKoeMusic-SonicScape/archive/5e056206e92fac2d734680034aaf0ecd3a86fff8.zip",
    permissions: ['networkAccess', 'fileAccess', 'storageAccess'],
  },
  {
    id: "offline-downloader-mac",
    name: "离线下载器（macOS / Windows）",
    description: "离线下载器：单曲 + 歌单批量下载；四档音质；直接写盘不弹保存框，保存目录可在弹窗内改为任意磁盘（含外接盘 / U 盘）。",
    iconUrl: "https://raw.githubusercontent.com/3884634611-cloud/MoeKoeMusic-OfflineDownloader-Mac/594fda36a87eef7c35c3c53f44cd5f623c2d7f0e/icons/icon48.png",
    version: "1.2.2",
    minVersion: "1.7.0",
    author: "3884634611-cloud",
    repositoryUrl: "https://github.com/3884634611-cloud/MoeKoeMusic-OfflineDownloader-Mac",
    snapshotUrl: "https://github.com/3884634611-cloud/MoeKoeMusic-OfflineDownloader-Mac/tree/594fda36a87eef7c35c3c53f44cd5f623c2d7f0e",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/259",
    downloadUrl: "https://github.com/3884634611-cloud/MoeKoeMusic-OfflineDownloader-Mac/archive/594fda36a87eef7c35c3c53f44cd5f623c2d7f0e.zip",
    permissions: ['networkAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "apple-music-theme",
    name: "Apple Music 主题",
    description: "将 MoeKoe Music 调整为 Apple Music 风格的侧边栏、毛玻璃内容区与悬浮播放器布局主题。",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/apple-music-theme/7d376cd04353b6eb804061e59e9d9121c80cce07/logo.png",
    version: "1.1.9",
    minVersion: "1.6.6",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/apple-music-theme",
    snapshotUrl: "https://github.com/MoeKoeMusic/apple-music-theme/tree/7d376cd04353b6eb804061e59e9d9121c80cce07",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/252",
    downloadUrl: "https://github.com/MoeKoeMusic/apple-music-theme/archive/7d376cd04353b6eb804061e59e9d9121c80cce07.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "artist-plugin",
    name: "歌手写真轮播",
    description: "为播放器添加歌手写真轮播功能，在全屏歌词界面展示歌手写真背景图并自动轮播，支持右键菜单选择写真、保存写真与自定义轮播间隔",
    iconUrl: "https://raw.githubusercontent.com/chenyang137/MoeKoeMusic-artist-plugin/d2566378b82c96d13d47f19f5ad9d3e778ced425/icon-48.png",
    version: "1.2.0",
    minVersion: "",
    author: "chenyang137",
    repositoryUrl: "https://github.com/chenyang137/MoeKoeMusic-artist-plugin",
    snapshotUrl: "https://github.com/chenyang137/MoeKoeMusic-artist-plugin/tree/d2566378b82c96d13d47f19f5ad9d3e778ced425",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/241",
    downloadUrl: "https://github.com/chenyang137/MoeKoeMusic-artist-plugin/archive/d2566378b82c96d13d47f19f5ad9d3e778ced425.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "moekoe-mpris",
    name: "MoeKoe MPRIS (Linux)",
    description: "在 Linux 上为 MoeKoe Music 注册 MPRIS2 D-Bus 播放器接口（org.mpris.MediaPlayer2.MoeKoeMusic），把当前曲目与播放状态暴露给桌面组件，并桥接播放控制指令。",
    iconUrl: "https://raw.githubusercontent.com/aura-deak/MoeKoe-MPRIS-Lyrics/5a8e8eccc7b0e23626d94e9f14d1dc6322dac3fb/icons/icon128.png",
    version: "3.0.0",
    minVersion: "1.6.6",
    author: "aura-deak",
    repositoryUrl: "https://github.com/aura-deak/MoeKoe-MPRIS-Lyrics",
    snapshotUrl: "https://github.com/aura-deak/MoeKoe-MPRIS-Lyrics/tree/5a8e8eccc7b0e23626d94e9f14d1dc6322dac3fb",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/234",
    downloadUrl: "https://github.com/aura-deak/MoeKoe-MPRIS-Lyrics/archive/5a8e8eccc7b0e23626d94e9f14d1dc6322dac3fb.zip",
    permissions: ['networkAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "local-playlist-manager",
    name: "本地音乐歌单管理",
    description: "将本地音乐添加到「我喜欢」和自建歌单，在当前客户端中与在线歌曲一起显示和播放。",
    iconUrl: "https://raw.githubusercontent.com/alksv1/moekoe-local-playlist-manager/3a32f8237b7118e5b8512d0345524fc170d68588/icons/icon16.png",
    version: "1.0.4",
    minVersion: "1.6.0",
    author: "alksv1",
    repositoryUrl: "https://github.com/alksv1/moekoe-local-playlist-manager",
    snapshotUrl: "https://github.com/alksv1/moekoe-local-playlist-manager/tree/3a32f8237b7118e5b8512d0345524fc170d68588",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/232",
    downloadUrl: "https://github.com/alksv1/moekoe-local-playlist-manager/archive/3a32f8237b7118e5b8512d0345524fc170d68588.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "audio-viz",
    name: "音乐频谱",
    description: "全屏歌词页的真实音频频谱。WASAPI 环回、分频段多分辨率 FFT、打包立体声逐声道分析，64 个对数频段；设备按数据新鲜度选择，约 4ms 一帧。歌词设置面板支持屏幕内滚动。",
    iconUrl: "https://raw.githubusercontent.com/gaozil996/MoeKoeMusic-AudioSpectrum/27cdd0d2eace840766ea7a972a6ab52ef0b766e0/icons/icon48.png",
    version: "1.5.0",
    minVersion: "1.7.0",
    author: "gaozil996",
    repositoryUrl: "https://github.com/gaozil996/MoeKoeMusic-AudioSpectrum",
    snapshotUrl: "https://github.com/gaozil996/MoeKoeMusic-AudioSpectrum/tree/27cdd0d2eace840766ea7a972a6ab52ef0b766e0",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/227",
    downloadUrl: "https://github.com/gaozil996/MoeKoeMusic-AudioSpectrum/archive/27cdd0d2eace840766ea7a972a6ab52ef0b766e0.zip",
    permissions: ['binaryContent', 'storageAccess'],
  },
  {
    id: "lyric-floating-panel",
    name: "歌词悬浮面板",
    description: "全屏歌词页原样搬入完整播放栏；播放列表弹层正常显示，队列歌曲改为紧凑单行并把时长放在歌名后。",
    iconUrl: "https://raw.githubusercontent.com/gaozil996/MoeKoeMusic-LyricPanel/b042dd537fc187dfa6ee7fd303ec2be5e28c75e3/icons/icon48.png",
    version: "1.1.3",
    minVersion: "1.7.0",
    author: "gaozil996",
    repositoryUrl: "https://github.com/gaozil996/MoeKoeMusic-LyricPanel",
    snapshotUrl: "https://github.com/gaozil996/MoeKoeMusic-LyricPanel/tree/b042dd537fc187dfa6ee7fd303ec2be5e28c75e3",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/226",
    downloadUrl: "https://github.com/gaozil996/MoeKoeMusic-LyricPanel/archive/b042dd537fc187dfa6ee7fd303ec2be5e28c75e3.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-island",
    name: "MoeKoeIsland 灵动岛",
    description: "MoeKoe Music 灵动岛 + 任务栏歌词组件（v1.7.24）。本版修复「灵动岛拖到屏幕右侧时右边直接陷进屏幕」——根因：锚定态（CFG['x'] 有值）胶囊贴窗口左缘、向右生长，而 v1.7.20 起换句动画期间窗口「只重绘、绝不动」（零抖动的结构性前提），于是岛停在屏幕右侧、下一句歌词更长时，胶囊右缘直接长出屏幕外且永不回夹（实测溢出 406px，上限约 600px = TEXT_W_MAX − 旧槽宽）。修法（v1.7.24「空帧预夹」）：在收缩→展开的交界帧（槽宽=0、透明度=0，屏幕上没有胶囊）按**目标宽度**把窗口一次性移到放得下的位置（`_reclamp_for_slot`），锚定态同步修正 CFG['x']；一次性移动发生在空帧上肉眼不可见，其后的展开窗口照旧纹丝不动 —— 右缘溢出清零且**不回退** v1.7.20 换句零抖动。顺带修复「松手弹一下」：CFG['x'] 写入后胶囊锚定从「窗口内居中」切到「贴左」，旧版 stay 落位走 200ms 动画会先左跳 (cw_win−cw)/2 再滑回（实测 231px）；现 stay 分支改瞬时 move + 同步 repaint，胶囊原地不动（snap_top 吸附顶栏仍走动画）。验收（probe_edge.py，anchor/drag 双场景 × 逐帧几何）：anchor 换句后最大溢出 0px（基线 406px）；drag 拖到右缘全程不出屏、松手 CFG['x'] == 胶囊左缘（误差 0.0px）、换句后溢出 0px、展开全程窗口 x 恒定。回归：verify_v1712_island 6/6、verify_v1718_island 13/13、edge_island 9/9、verify_v1716_scroll 11/11、verify_v1720_jitter 9/9、probe_pause 全 PASS、probe_songsync 6/6+6/6、probe_drag 6/6。回退：删去 `_advance_swap`/`_settle_swap`/`_apply_metrics` 三处 `_reclamp_for_slot` 调用并把 `_snap_now` stay 分支改回 `animate_to_target()` 即还原 v1.7.23 行为。",
    iconUrl: "https://raw.githubusercontent.com/xy-0233/Moekoeisland/1d5b1380d9bddf9016def8d711855efd7117a430/icons/icon48.png",
    version: "1.7.24",
    minVersion: "1.6.6",
    author: "xy-0233",
    repositoryUrl: "https://github.com/xy-0233/Moekoeisland",
    snapshotUrl: "https://github.com/xy-0233/Moekoeisland/tree/1d5b1380d9bddf9016def8d711855efd7117a430",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/216",
    downloadUrl: "https://github.com/xy-0233/Moekoeisland/archive/1d5b1380d9bddf9016def8d711855efd7117a430.zip",
    permissions: ['binaryContent', 'storageAccess'],
  },
  {
    id: "offline-downloader",
    name: "离线下载器",
    description: "离线下载器：单曲下载 + 歌单批量下载。走本地 API 取流，支持 标准/高品/无损/Hi-Res 四档音质；通过插件自带本地程序直接写入 D:\\MoeKoeMusic，不弹保存框，存完离线可播。",
    iconUrl: "https://raw.githubusercontent.com/gaozil996/MoeKoeMusic-OfflineDownloader/5f4c62ff709bf06f56b4d71974aad31f1c0c1e41/icons/icon48.png",
    version: "1.1.0",
    minVersion: "1.7.0",
    author: "gaozil996",
    repositoryUrl: "https://github.com/gaozil996/MoeKoeMusic-OfflineDownloader",
    snapshotUrl: "https://github.com/gaozil996/MoeKoeMusic-OfflineDownloader/tree/5f4c62ff709bf06f56b4d71974aad31f1c0c1e41",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/211",
    downloadUrl: "https://github.com/gaozil996/MoeKoeMusic-OfflineDownloader/archive/5f4c62ff709bf06f56b4d71974aad31f1c0c1e41.zip",
    permissions: ['networkAccess', 'fileAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "desktop-lyrics-hover-controls",
    name: "桌面歌词悬浮控制",
    description: "鼠标悬浮桌面歌词时显示上一曲、播放/暂停、下一曲和红心按钮，智能识别我喜欢收藏状态，点击红心收藏或取消收藏。",
    iconUrl: "https://raw.githubusercontent.com/silex030/MoeKoeMusic-Desktop-Lyrics-Controls/705f5cbb65f1a7ccef25c94643e5462425616fd2/icons/icon16.png",
    version: "1.1.1",
    minVersion: "1.7.0",
    author: "silex030",
    repositoryUrl: "https://github.com/silex030/MoeKoeMusic-Desktop-Lyrics-Controls",
    snapshotUrl: "https://github.com/silex030/MoeKoeMusic-Desktop-Lyrics-Controls/tree/705f5cbb65f1a7ccef25c94643e5462425616fd2",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/209",
    downloadUrl: "https://github.com/silex030/MoeKoeMusic-Desktop-Lyrics-Controls/archive/705f5cbb65f1a7ccef25c94643e5462425616fd2.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "word-by-word-lyric",
    name: "逐字歌词",
    description: "逐字歌词：一个字填满颜色后才进下一个字，速度取自歌词文件的逐字时间轴。快慢可按歌曲单独微调（0.1 秒一步）。",
    iconUrl: "https://raw.githubusercontent.com/gaozil996/MoeKoeMusic-WordLyric/7a26df09ed434a4f166ae172fa04ad7ae8374949/icons/icon48.png",
    version: "1.3.0",
    minVersion: "1.7.0",
    author: "gaozil996",
    repositoryUrl: "https://github.com/gaozil996/MoeKoeMusic-WordLyric",
    snapshotUrl: "https://github.com/gaozil996/MoeKoeMusic-WordLyric/tree/7a26df09ed434a4f166ae172fa04ad7ae8374949",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/208",
    downloadUrl: "https://github.com/gaozil996/MoeKoeMusic-WordLyric/archive/7a26df09ed434a4f166ae172fa04ad7ae8374949.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "moekoe-artist-albums",
    name: "歌手专辑",
    description: "在 MoeKoe Music 歌手主页查看专辑，支持最新、热门排序与分页。",
    iconUrl: "",
    version: "1.1.0",
    minVersion: "1.6.9",
    author: "shenzh21",
    repositoryUrl: "https://github.com/shenzh21/moekoe-artist-albums",
    snapshotUrl: "https://github.com/shenzh21/moekoe-artist-albums/tree/c0425ab51fac44de6d6d171da96e64c416a9cdf7",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/192",
    downloadUrl: "https://github.com/shenzh21/moekoe-artist-albums/archive/c0425ab51fac44de6d6d171da96e64c416a9cdf7.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "blue_archive-theme",
    name: "蔚蓝档案主题",
    description: "The sky blue archive✨",
    iconUrl: "https://raw.githubusercontent.com/LateDreamXD/moekoe-blue_archive-theme/v0.5.0/public/assets/icon.png",
    version: "0.5.0",
    minVersion: "1.6.8",
    author: "LateDreamXD",
    repositoryUrl: "https://github.com/LateDreamXD/moekoe-blue_archive-theme",
    snapshotUrl: "https://github.com/LateDreamXD/moekoe-blue_archive-theme/tree/v0.5.0",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/186",
    downloadUrl: "https://github.com/LateDreamXD/moekoe-blue_archive-theme/releases/download/v0.5.0/ba-theme-v0.5.0.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-hide-default-playlists",
    name: "MoeKoe 隐藏默认歌单",
    description: "隐藏音乐库与侧边栏中软件自带的的默认歌单及入口（我的云盘、本地音乐、创建歌单、我喜欢、默认收藏），支持隐藏筛选配置。",
    iconUrl: "",
    version: "1.0.2",
    minVersion: "",
    author: "jeffernn",
    repositoryUrl: "https://github.com/jeffernn/moekoe-hide-default-playlists",
    snapshotUrl: "https://github.com/jeffernn/moekoe-hide-default-playlists/tree/33732321996451a0d5eb07da5a5e05021f8b8e0b",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/180",
    downloadUrl: "https://github.com/jeffernn/moekoe-hide-default-playlists/archive/33732321996451a0d5eb07da5a5e05021f8b8e0b.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-theme-customizer",
    name: "MoeKoe Theme Customizer",
    description: "个性化主题定制：自定义主色调 RGB、背景图与透明度、界面阴影增强",
    iconUrl: "https://raw.githubusercontent.com/z2oop/moekoe-theme-customizer/961a60b2043436c8885ee9d8e9554f5749b4a510/icons/icon.png",
    version: "1.0.0",
    minVersion: "1.6.6",
    author: "z2oop",
    repositoryUrl: "https://github.com/z2oop/moekoe-theme-customizer",
    snapshotUrl: "https://github.com/z2oop/moekoe-theme-customizer/tree/961a60b2043436c8885ee9d8e9554f5749b4a510",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/170",
    downloadUrl: "https://github.com/z2oop/moekoe-theme-customizer/archive/961a60b2043436c8885ee9d8e9554f5749b4a510.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-lyrics-sync",
    name: "MoeKoe 歌词同步调节",
    description: "实时调整歌词显示延迟，实现音画同步。正值让歌词延后，负值让歌词提前。",
    iconUrl: "https://raw.githubusercontent.com/z2oop/MoeKoeMusic_mod_lyspeed/b6b2f7dc2308b496a3c2d0ed3b6fb8d038df5f5e/icons/icon16.png",
    version: "1.1.0",
    minVersion: "1.6.6",
    author: "z2oop",
    repositoryUrl: "https://github.com/z2oop/MoeKoeMusic_mod_lyspeed",
    snapshotUrl: "https://github.com/z2oop/MoeKoeMusic_mod_lyspeed/tree/b6b2f7dc2308b496a3c2d0ed3b6fb8d038df5f5e",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/166",
    downloadUrl: "https://github.com/z2oop/MoeKoeMusic_mod_lyspeed/archive/b6b2f7dc2308b496a3c2d0ed3b6fb8d038df5f5e.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-click-particle-effect",
    name: "全局鼠标点击特效",
    description: "为MoeKoeMusic提供全局鼠标点击粒子特效插件，支持渐变紫粒子、粉白蝴蝶结、水滴、不同颜色音符、小柑橘、水花、渐变橙粒子、小鱼干、糖果发卡、泡泡十种点击动画，可自由开关切换效果",
    iconUrl: "https://raw.githubusercontent.com/qiuyue123-star/moekoe-click-particle-effect/3959d28db72f25bf259ff7a837950f2a049084ad/icons/icon16.png",
    version: "1.1.3",
    minVersion: "",
    author: "qiuyue123-star",
    repositoryUrl: "https://github.com/qiuyue123-star/moekoe-click-particle-effect",
    snapshotUrl: "https://github.com/qiuyue123-star/moekoe-click-particle-effect/tree/3959d28db72f25bf259ff7a837950f2a049084ad",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/161",
    downloadUrl: "https://github.com/qiuyue123-star/moekoe-click-particle-effect/archive/3959d28db72f25bf259ff7a837950f2a049084ad.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "global-video-bg-plugin",
    name: "全局自定义动态背景",
    description: "为MoeKoeMusic提供独立全局视频动态背景，无需其他背景插件打底，最大支持300MB视频永久存储，支持透明度调节，与其他背景类插件互斥不可同时运行，自带可拖动悬浮球沉浸式预览！(注：低配电脑可能用起来略微卡顿)！",
    iconUrl: "https://raw.githubusercontent.com/qiuyue123-star/global-video-bg-plugin/82aff6d348cea7e0292213442958ea0f20f35aa7/icons/icon16.png",
    version: "1.1.3",
    minVersion: "",
    author: "qiuyue123-star",
    repositoryUrl: "https://github.com/qiuyue123-star/global-video-bg-plugin",
    snapshotUrl: "https://github.com/qiuyue123-star/global-video-bg-plugin/tree/82aff6d348cea7e0292213442958ea0f20f35aa7",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/157",
    downloadUrl: "https://github.com/qiuyue123-star/global-video-bg-plugin/archive/82aff6d348cea7e0292213442958ea0f20f35aa7.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-smart-artist-search",
    name: "MoeKoe Smart Artist Search",
    description: "点击歌手名时，自动按顿号分割多位歌手并弹出列表选择，解决联合搜索不精确的问题。",
    iconUrl: "",
    version: "1.0.0",
    minVersion: "",
    author: "7832782",
    repositoryUrl: "https://github.com/7832782/moekoe-smart-artist-search",
    snapshotUrl: "https://github.com/7832782/moekoe-smart-artist-search/tree/7d4b12d5044b302d644eb256c9b895ceef2b7574",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/154",
    downloadUrl: "https://github.com/7832782/moekoe-smart-artist-search/archive/7d4b12d5044b302d644eb256c9b895ceef2b7574.zip",
    permissions: ['networkAccess', 'fileAccess'],
  },
  {
    id: "custom-app-background",
    name: "自定义背景图",
    description: "为MoeKoe Music提供自定义背景图能力，支持透明度调节。",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/custom-app-background-plugin/3760b27c32856c1a14b39bec6086e0ffe717faff/icons/icon16.png",
    version: "1.0.1",
    minVersion: "1.6.1",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/custom-app-background-plugin",
    snapshotUrl: "https://github.com/MoeKoeMusic/custom-app-background-plugin/tree/3760b27c32856c1a14b39bec6086e0ffe717faff",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/125",
    downloadUrl: "https://github.com/MoeKoeMusic/custom-app-background-plugin/archive/3760b27c32856c1a14b39bec6086e0ffe717faff.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "late-lib",
    name: "LateLib",
    description: "LateDream's library for moekoe music plugins",
    iconUrl: "https://raw.githubusercontent.com/LateDreamXD/moekoe-latelib/v0.1.0/public/icon.png",
    version: "0.1.0",
    minVersion: "",
    author: "LateDreamXD",
    repositoryUrl: "https://github.com/LateDreamXD/moekoe-latelib",
    snapshotUrl: "https://github.com/LateDreamXD/moekoe-latelib/tree/v0.1.0",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/123",
    downloadUrl: "https://github.com/LateDreamXD/moekoe-latelib/releases/download/v0.1.0/latelib-v0.1.0.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-equalizer",
    name: "31段均衡器音效插件",
    description: "31段均衡器插件-为MoeKoeMusic提供音频处理-（首次安装-请点击托盘-MoeKoeMusic-再点击重启应用-重启完成之后即可正常使用）",
    iconUrl: "https://raw.githubusercontent.com/RTuioi/MoeKoe-EQ-Plugin/d3e67d3ea8cc1add48d6081f86d913f2402ab3fb/icons/icon16.png",
    version: "2.1.1",
    minVersion: "1.6.0",
    author: "RTuioi",
    repositoryUrl: "https://github.com/RTuioi/MoeKoe-EQ-Plugin",
    snapshotUrl: "https://github.com/RTuioi/MoeKoe-EQ-Plugin/tree/d3e67d3ea8cc1add48d6081f86d913f2402ab3fb",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/120",
    downloadUrl: "https://github.com/RTuioi/MoeKoe-EQ-Plugin/archive/d3e67d3ea8cc1add48d6081f86d913f2402ab3fb.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "like-indicator-plugin",
    name: "歌曲收藏状态指示器",
    description: "为底部播放栏和全屏歌词界面,添加已收藏歌曲的,收藏红心状态反馈，让已收藏的歌曲红心状态不再是灰色。其他说明：刚搓出来只测试了,我的歌单、收藏歌单、首页推荐的歌单、搜索界面、排行榜、歌手页，私人推荐暂时无法测试。如使用插件出现问题，欢迎反馈，请说明是哪首歌曲且需带上日志。",
    iconUrl: "https://raw.githubusercontent.com/RTuioi/MoeKoeMusic-like-indicator-plugin/1547067e44e5cfc93648b778b1d7def23354b1ee/icons/icon16.png",
    version: "1.0.0",
    minVersion: "1.6.7",
    author: "RTuioi",
    repositoryUrl: "https://github.com/RTuioi/MoeKoeMusic-like-indicator-plugin",
    snapshotUrl: "https://github.com/RTuioi/MoeKoeMusic-like-indicator-plugin/tree/1547067e44e5cfc93648b778b1d7def23354b1ee",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/119",
    downloadUrl: "https://github.com/RTuioi/MoeKoeMusic-like-indicator-plugin/archive/1547067e44e5cfc93648b778b1d7def23354b1ee.zip",
    permissions: ['networkAccess', 'fileAccess', 'storageAccess'],
  },
  {
    id: "Small-Audio-Info",
    name: "MoeKoe Music 音乐信息显示插件",
    description: "在播放器右侧显示当前歌曲的文件大小和音频采样率",
    iconUrl: "https://raw.githubusercontent.com/BB-CHICKEN/Small-Audio-Info/ee130c7dec99dfc38739a4ea6fa05b9f5a996d06/icons.jpg",
    version: "1.5.0",
    minVersion: "",
    author: "BB-CHICKEN",
    repositoryUrl: "https://github.com/BB-CHICKEN/Small-Audio-Info",
    snapshotUrl: "https://github.com/BB-CHICKEN/Small-Audio-Info/tree/ee130c7dec99dfc38739a4ea6fa05b9f5a996d06",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/114",
    downloadUrl: "https://github.com/BB-CHICKEN/Small-Audio-Info/archive/ee130c7dec99dfc38739a4ea6fa05b9f5a996d06.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "Total-Play-time",
    name: "MoeKoe Music 累计听歌时长插件",
    description: "在你的个人主页右下角显示累计听歌时长",
    iconUrl: "https://raw.githubusercontent.com/BB-CHICKEN/MoeKoe-Music-Total-Play-Time/2e41d8cab09385b2e8650d012935938a86f097f1/icons.jpg",
    version: "2.3.0",
    minVersion: "",
    author: "BB-CHICKEN",
    repositoryUrl: "https://github.com/BB-CHICKEN/MoeKoe-Music-Total-Play-Time",
    snapshotUrl: "https://github.com/BB-CHICKEN/MoeKoe-Music-Total-Play-Time/tree/2e41d8cab09385b2e8650d012935938a86f097f1",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/113",
    downloadUrl: "https://github.com/BB-CHICKEN/MoeKoe-Music-Total-Play-Time/archive/2e41d8cab09385b2e8650d012935938a86f097f1.zip",
    permissions: ['storageAccess'],
  },
  {
    id: "moekoe-comments-panel",
    name: "MoeKoe 评论面板",
    description: "为 MoeKoe Music 增加歌单/专辑评论区。",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/moekoe-comments-panel/aef8c14d81163fc7370177e58abea8d09317ff4f/icons/icon128.png",
    version: "1.1.0",
    minVersion: "1.6.5",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/moekoe-comments-panel",
    snapshotUrl: "https://github.com/MoeKoeMusic/moekoe-comments-panel/tree/aef8c14d81163fc7370177e58abea8d09317ff4f",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/109",
    downloadUrl: "https://github.com/MoeKoeMusic/moekoe-comments-panel/archive/aef8c14d81163fc7370177e58abea8d09317ff4f.zip",
    permissions: ['networkAccess', 'storageAccess'],
  },
  {
    id: "moekoe-desktop-carousel",
    name: "MoeKoe 桌面封面轮播",
    description: "一个 MoeKoe Music Windows桌面封面轮播插件。",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/moekoe-desktop-carousel/d8cdeda8ed8b9290c50697f78f95006c5731882b/icons/icon128.png",
    version: "1.0.1",
    minVersion: "1.6.6",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/moekoe-desktop-carousel",
    snapshotUrl: "https://github.com/MoeKoeMusic/moekoe-desktop-carousel/tree/d8cdeda8ed8b9290c50697f78f95006c5731882b",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/107",
    downloadUrl: "https://github.com/MoeKoeMusic/moekoe-desktop-carousel/archive/d8cdeda8ed8b9290c50697f78f95006c5731882b.zip",
    permissions: ['networkAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "moekoe-lyric-desktop",
    name: "MoeKoe 桌面歌词(Windows)",
    description: "一个MoeKoe Music的Windows第三方桌面歌词程序插件.",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/moekoe-lyric-desktop/f4b755b034e3797efa901d3e459909a6093b918b/icons/icon128.png",
    version: "1.0.0",
    minVersion: "1.6.6",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/moekoe-lyric-desktop",
    snapshotUrl: "https://github.com/MoeKoeMusic/moekoe-lyric-desktop/tree/f4b755b034e3797efa901d3e459909a6093b918b",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/92",
    downloadUrl: "https://github.com/MoeKoeMusic/moekoe-lyric-desktop/archive/f4b755b034e3797efa901d3e459909a6093b918b.zip",
    permissions: ['networkAccess', 'binaryContent', 'storageAccess'],
  },
  {
    id: "audio-effect-plugin",
    name: "在线音效插件",
    description: "为播放器添加在线音效功能-音效- |钢琴 | 乐器 | 尤克里里 | 唢呐 | DJ | 伴奏 | - 其他设置-高潮模式（只播放原曲高潮部分）",
    iconUrl: "https://raw.githubusercontent.com/RTuioi/MoeKoeMusic-audio-effect-plugin/526f2aac7912d18242446d2e19f3ae03cd74f122/icon-48.png",
    version: "1.0.2",
    minVersion: "1.6.0",
    author: "RTuioi",
    repositoryUrl: "https://github.com/RTuioi/MoeKoeMusic-audio-effect-plugin",
    snapshotUrl: "https://github.com/RTuioi/MoeKoeMusic-audio-effect-plugin/tree/526f2aac7912d18242446d2e19f3ae03cd74f122",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/73",
    downloadUrl: "https://github.com/RTuioi/MoeKoeMusic-audio-effect-plugin/archive/526f2aac7912d18242446d2e19f3ae03cd74f122.zip",
    permissions: [],
  },
  {
    id: "custom-background",
    name: "MoeKoe自定义背景插件V2",
    description: "为 MoeKoe Music自定义个人主页背景和歌单封面插件。",
    iconUrl: "https://raw.githubusercontent.com/MoeKoeMusic/custom-background/b33565501f855b56bcb2b8dba034e6eaa4bda3d5/icons/icon16.png",
    version: "2.0.0",
    minVersion: "1.6.4",
    author: "iAJue",
    repositoryUrl: "https://github.com/MoeKoeMusic/custom-background",
    snapshotUrl: "https://github.com/MoeKoeMusic/custom-background/tree/b33565501f855b56bcb2b8dba034e6eaa4bda3d5",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/56",
    downloadUrl: "https://github.com/MoeKoeMusic/custom-background/archive/b33565501f855b56bcb2b8dba034e6eaa4bda3d5.zip",
    permissions: [],
  },
  {
    id: "disable-single-song-display",
    name: "阻止“我喜欢听”下出现神秘单曲",
    description: "阻止“我喜欢听”下出现奇奇怪怪的单曲，如果你不想看见它们的话，试试这个吧！",
    iconUrl: "https://raw.githubusercontent.com/Elysium1314/MoeKoe-Music-Disable-Single-Song-Display/5bbb8996f468dbff3593e36d19e6593b012274f7/icons.jpg",
    version: "1.0.0",
    minVersion: "",
    author: "Elysium1314",
    repositoryUrl: "https://github.com/Elysium1314/MoeKoe-Music-Disable-Single-Song-Display",
    snapshotUrl: "https://github.com/Elysium1314/MoeKoe-Music-Disable-Single-Song-Display/tree/5bbb8996f468dbff3593e36d19e6593b012274f7",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/39",
    downloadUrl: "https://github.com/Elysium1314/MoeKoe-Music-Disable-Single-Song-Display/archive/5bbb8996f468dbff3593e36d19e6593b012274f7.zip",
    permissions: [],
  },
  {
    id: "moekoe-lyrics-extractor",
    name: "歌词提取器",
    description: "提取当前播放歌曲的歌词并保存为 TXT 文件，支持翻译歌词和时间戳",
    iconUrl: "https://raw.githubusercontent.com/zc217888/moekoe-lyrics-extractor/6d515519e481408673651605827a22ed2f93469e/icons/icon16.svg",
    version: "1.0.0",
    minVersion: "1.5.0",
    author: "zc217888",
    repositoryUrl: "https://github.com/zc217888/moekoe-lyrics-extractor",
    snapshotUrl: "https://github.com/zc217888/moekoe-lyrics-extractor/tree/6d515519e481408673651605827a22ed2f93469e",
    issueUrl: "https://github.com/MoeKoeMusic/MoeKoeMusic-Plugins/issues/33",
    downloadUrl: "https://github.com/zc217888/moekoe-lyrics-extractor/archive/6d515519e481408673651605827a22ed2f93469e.zip",
    permissions: ['fileAccess'],
  },
];

/** 官方市场口径：在名称、描述、作者、ID 中做不分大小写的子串匹配。 */
export function filterPlugins(
  keyword: string,
  source: MarketPlugin[] = MARKET_PLUGINS
): MarketPlugin[] {
  const needle = keyword.trim().toLowerCase();
  if (!needle) {
    return source;
  }

  return source.filter((plugin) =>
    [plugin.name, plugin.description, plugin.author, plugin.id]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  );
}

/** 官方插件清单直链；与内置快照同源，用于跟随上游上新。 */
export const MARKET_DATA_URL =
  'https://raw.githubusercontent.com/MoeKoeMusic/MoeKoeMusic-Plugins/main/plugins.json';

const PERMISSION_KEYS: PluginPermissionKey[] = [
  'networkAccess',
  'fileAccess',
  'binaryContent',
  'storageAccess',
];

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** 把官方 plugins.json 的单条记录规范成 MarketPlugin，缺 id/name 的条目丢弃。 */
function normalizeMarketPlugin(raw: unknown): MarketPlugin | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const item = raw as Record<string, unknown>;
  const id = text(item.id);
  const name = text(item.name);
  if (!id || !name) {
    return null;
  }

  const permissions = PERMISSION_KEYS.filter((key) => item[key] === true);
  const version = text(item.version);
  const author = text(item.author);
  // 官方清单把审核快照放在 snapshot 对象里，顶层没有 snapshotUrl
  const snapshot =
    item.snapshot && typeof item.snapshot === 'object'
      ? (item.snapshot as Record<string, unknown>)
      : null;

  return {
    id,
    name,
    description: text(item.description),
    iconUrl: text(item.iconUrl),
    version,
    minVersion: text(item.minversion) || text(item.minVersion),
    author,
    repositoryUrl: text(item.repositoryUrl),
    snapshotUrl: text(item.snapshotUrl) || (snapshot ? text(snapshot.snapshotUrl) : ''),
    issueUrl: text(item.approvedIssueUrl) || text(item.issueUrl),
    downloadUrl: text(item.downloadUrl),
    permissions,
  };
}

/** 解析官方清单；任何解析异常都抛错，由调用方回落到内置快照。 */
export function parseMarketPlugins(raw: unknown): MarketPlugin[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).plugins)
      ? ((raw as Record<string, unknown>).plugins as unknown[])
      : [];

  const parsed = list
    .map(normalizeMarketPlugin)
    .filter((item): item is MarketPlugin => item !== null);

  if (!parsed.length) {
    throw new Error('插件清单为空');
  }

  // 去重：同一 id 只保留第一条
  const seen = new Set<string>();
  return parsed.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/** 拉取官方清单，超时或内容异常都会抛错。 */
export async function fetchMarketPlugins(timeoutMs = 8000): Promise<MarketPlugin[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(MARKET_DATA_URL, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`插件清单请求失败：${response.status}`);
    }
    return parseMarketPlugins(await response.json());
  } finally {
    clearTimeout(timer);
  }
}
