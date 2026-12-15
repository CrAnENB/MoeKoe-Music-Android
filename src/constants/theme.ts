export const Palette = {
  light: {
    accent: '#2C6E8F',
    accentPressed: '#245B78',
    accentSoft: 'rgba(44, 110, 143, 0.10)',
    accentBorder: 'rgba(44, 110, 143, 0.24)',
    onAccent: '#FFFFFF',
    gradientStart: '#5A93AF',
    gradientEnd: '#2C6E8F',
    background: '#F4F6F8',
    card: '#FFFFFF',
    cardAlt: '#EDF0F3',
    border: 'rgba(20, 32, 48, 0.08)',
    text: '#131A22',
    textSecondary: '#5A6672',
    textTertiary: '#626D7A',
    placeholderStart: '#DCE6EC',
    placeholderEnd: '#E4E8F2',
    danger: '#D64545',
    dangerSoft: 'rgba(214, 69, 69, 0.10)',
    barSurface: 'rgba(255, 255, 255, 0.97)',
    dockShadow: '#0F172A',
    vip: '#A57626',
    vipSoft: 'rgba(199, 153, 75, 0.16)',
    playerTop: '#E7EDF1',
    playerBottom: '#F4F6F8',
  },
  dark: {
    accent: '#6FB3D2',
    accentPressed: '#8CC5DE',
    accentSoft: 'rgba(111, 179, 210, 0.14)',
    accentBorder: 'rgba(111, 179, 210, 0.32)',
    onAccent: '#14242D',
    gradientStart: '#8CC5DE',
    gradientEnd: '#2C6E8F',
    background: '#101419',
    card: '#191F26',
    cardAlt: '#222A33',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#E8EDF2',
    textSecondary: '#A0ABB6',
    textTertiary: '#7B8794',
    placeholderStart: '#25323B',
    placeholderEnd: '#232B38',
    danger: '#FF6B6B',
    dangerSoft: 'rgba(255, 107, 107, 0.14)',
    barSurface: 'rgba(20, 25, 31, 0.97)',
    dockShadow: '#000000',
    vip: '#E0B870',
    vipSoft: 'rgba(224, 184, 112, 0.14)',
    playerTop: '#1A2229',
    playerBottom: '#101419',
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
