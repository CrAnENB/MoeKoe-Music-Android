import { useColorScheme } from 'react-native';

import { Palette, type AppPalette, type SchemeName } from '@/constants/theme';
import { useThemeMode } from '@/features/settings/store';

export function useEffectiveScheme(): SchemeName {
  const systemScheme = useColorScheme();
  const themeMode = useThemeMode();
  if (themeMode === 'system') {
    return systemScheme === 'dark' ? 'dark' : 'light';
  }
  return themeMode;
}

export function usePalette(): AppPalette {
  return Palette[useEffectiveScheme()];
}

export function useIsDark(): boolean {
  return useEffectiveScheme() === 'dark';
}
