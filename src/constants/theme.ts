/**
 * 配色直接取自 sleek-music 的 tamagui.theme.ts（hsla 色阶换算为 hex），
 * 与 tamagui.config.ts 里的 light / dark 主题同源，保证组件与页面观感一致。
 */
export const Palette = {
  light: {
    accent: '#3690F7',
    accentPressed: '#0860C4',
    accentSoft: 'rgba(54, 144, 247, 0.12)',
    accentBorder: 'rgba(54, 144, 247, 0.28)',
    onAccent: '#FFFFFF',
    gradientStart: '#6FB0FA',
    gradientEnd: '#3690F7',
    background: '#FCFCFD',
    card: '#EBECF0',
    cardAlt: '#D9DCE2',
    border: '#D9DCE2',
    text: '#020203',
    textSecondary: '#606876',
    textTertiary: '#7E8695',
    placeholderStart: '#C8CCD5',
    placeholderEnd: '#D9DCE2',
    danger: '#E5484D',
    dangerSoft: 'rgba(229, 72, 77, 0.12)',
    barSurface: 'rgba(252, 252, 253, 0.97)',
    dockShadow: '#000000',
    vip: '#A57626',
    vipSoft: 'rgba(199, 153, 75, 0.16)',
    playerTop: '#EBECF0',
    playerBottom: '#FCFCFD',
  },
  dark: {
    accent: '#0F7AF5',
    accentPressed: '#CEE4FD',
    accentSoft: 'rgba(15, 122, 245, 0.16)',
    accentBorder: 'rgba(15, 122, 245, 0.34)',
    onAccent: '#FFFFFF',
    gradientStart: '#4C9BF8',
    gradientEnd: '#0F7AF5',
    background: '#040506',
    card: '#121317',
    cardAlt: '#1F2229',
    border: '#1F2229',
    text: '#FCFCFD',
    textSecondary: '#9AA0AC',
    textTertiary: '#6E7687',
    placeholderStart: '#2C313A',
    placeholderEnd: '#1F2229',
    danger: '#FF6B6B',
    dangerSoft: 'rgba(255, 107, 107, 0.14)',
    barSurface: 'rgba(4, 5, 6, 0.97)',
    dockShadow: '#000000',
    vip: '#E0B870',
    vipSoft: 'rgba(224, 184, 112, 0.14)',
    playerTop: '#121317',
    playerBottom: '#040506',
  },
} as const;

export type SchemeName = 'light' | 'dark';

/** Tamagui 严格样式值只接受 hex/rgba 模板字面量,不接受宽泛 string。 */
export type PaletteColor = `#${string}` | `rgba(${string})`;

export type AppPalette = { [K in keyof (typeof Palette)['light']]: PaletteColor };

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** 圆角收敛到四档:卡片 12/16,容器 20,胶囊全圆。 */
export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const MaxContentWidth = 800;
export const WideBreakpoint = 680;
