import { animationPresets } from '@tamagui/animation-helpers';
import { createAnimations } from '@tamagui/animations-reanimated';
import { createV6Config } from '@tamagui/config/v6';
import { createTamagui } from 'tamagui';

import { themes, tokens } from './tamagui.theme';

const base = createV6Config({ themes, colorTokens: tokens.color });

export const config = createTamagui({
  ...base,
  settings: { ...base.settings, onlyAllowShorthands: false },
  animations: createAnimations(animationPresets),
});

export default config;

export type Conf = typeof config;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}
