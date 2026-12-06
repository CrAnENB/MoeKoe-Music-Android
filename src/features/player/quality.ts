/**
 * 音质选项取自官方客户端的 settings.quality（v1.7.2）：
 * 取值、名称、顺序、默认值全部与官方一致，不再自行裁剪档位。
 */
export type AudioQuality =
  | '128'
  | '320'
  | 'flac'
  | 'high'
  | 'viper_atmos'
  | 'viper_clear'
  | 'viper_tape';

/** 官方档位顺序：由低到高，降级时按此数组反向回退。 */
export const QUALITY_ORDER: readonly AudioQuality[] = [
  '128',
  '320',
  'flac',
  'high',
  'viper_atmos',
  'viper_clear',
  'viper_tape',
];

/** 官方默认音质（electron/defaultSettings.json 的 quality）。 */
export const DEFAULT_QUALITY: AudioQuality = '128';

export type QualityOption = {
  value: AudioQuality;
  /** 官方设置项显示文案。 */
  label: string;
  /** 官方播放器/设置项右侧的短标签。 */
  tag: string;
};

export const QUALITY_OPTIONS: readonly QualityOption[] = [
  { value: '128', label: '标准音质 - 128Kbps', tag: '标准' },
  { value: '320', label: '高品音质 - 320Kbps', tag: '高品' },
  { value: 'flac', label: 'FLAC 无损', tag: 'FLAC' },
  { value: 'high', label: 'Hi-Res 无损', tag: 'Hi-Res' },
  { value: 'viper_atmos', label: '蝰蛇全景', tag: '全景声' },
  { value: 'viper_clear', label: '蝰蛇超清', tag: '超清' },
  { value: 'viper_tape', label: '蝰蛇母带', tag: '母带' },
];

/** 官方 Pw：非法值一律回落到 128，避免坏数据把播放打挂。 */
export function isAudioQuality(value: unknown): value is AudioQuality {
  return typeof value === 'string' && (QUALITY_ORDER as readonly string[]).includes(value);
}

export function getQualityLabel(value: AudioQuality): string {
  return QUALITY_OPTIONS.find((item) => item.value === value)?.label ?? '标准音质 - 128Kbps';
}

export function getQualityTag(value: AudioQuality): string {
  return QUALITY_OPTIONS.find((item) => item.value === value)?.tag ?? '标准';
}

/** 官方 Fw：从当前档位逐级下探到 128 的降级链。 */
export function qualityChain(value: AudioQuality): AudioQuality[] {
  const index = QUALITY_ORDER.indexOf(value);
  return QUALITY_ORDER.slice(0, (index < 0 ? 0 : index) + 1).reverse();
}
