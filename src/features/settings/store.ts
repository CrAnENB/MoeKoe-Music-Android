import { useSyncExternalStore } from 'react';

import { DEFAULT_ACCENT_ID, isAccentPresetId, type AccentPresetId } from '@/constants/accents';
import {
  DEFAULT_QUALITY,
  isAudioQuality,
  type AudioQuality,
} from '@/features/player/quality';

import { readStoredAppearance, writeStoredAppearance } from './storage';

export type ThemeMode = 'system' | 'light' | 'dark';

export type SettingsState = {
  hydrated: boolean;
  themeMode: ThemeMode;
  accentId: AccentPresetId;
  quality: AudioQuality;
  /** 仅在 Wi-Fi 下自动起播；移动流量下点播会被拦下。 */
  wifiOnly: boolean;
  /** 单曲播完后是否自动播下一首。 */
  autoNext: boolean;
};

const INITIAL_SETTINGS_STATE: SettingsState = {
  hydrated: false,
  themeMode: 'system',
  accentId: DEFAULT_ACCENT_ID,
  quality: DEFAULT_QUALITY,
  wifiOnly: false,
  autoNext: true,
};

function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    getInitialState: () => initial,
    setState(partial: Partial<T>) {
      let changed = false;
      for (const key of Object.keys(partial) as (keyof T)[]) {
        if (!Object.is(state[key], partial[key])) {
          changed = true;
          break;
        }
      }

      if (!changed) {
        return;
      }

      state = { ...state, ...partial };
      for (const listener of listeners) {
        listener();
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const settingsStore = createStore(INITIAL_SETTINGS_STATE);

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

let hydrationPromise: Promise<void> | null = null;

/** 在根布局模块作用域调用一次;UI 由 hydrated 门控,不存在与用户操作的竞态。 */
export function hydrateSettings(): Promise<void> {
  if (!hydrationPromise) {
    hydrationPromise = (async () => {
      const stored = await readStoredAppearance();
      settingsStore.setState({
        themeMode: stored && isThemeMode(stored.themeMode) ? stored.themeMode : 'system',
        accentId: stored && isAccentPresetId(stored.accentId) ? stored.accentId : DEFAULT_ACCENT_ID,
        quality: stored && isAudioQuality(stored.quality) ? stored.quality : DEFAULT_QUALITY,
        wifiOnly: stored?.wifiOnly === true,
        autoNext: stored?.autoNext !== false,
        hydrated: true,
      });
    })().catch(() => {
      settingsStore.setState({ hydrated: true });
    });
  }
  return hydrationPromise;
}

function persist() {
  const { themeMode, accentId, quality, wifiOnly, autoNext } = settingsStore.getState();
  void writeStoredAppearance({ themeMode, accentId, quality, wifiOnly, autoNext });
}

export const settingsActions = {
  setThemeMode(themeMode: ThemeMode) {
    settingsStore.setState({ themeMode });
    persist();
  },
  setAccentId(accentId: AccentPresetId) {
    settingsStore.setState({ accentId });
    persist();
  },
  setQuality(quality: AudioQuality) {
    settingsStore.setState({ quality });
    persist();
  },
  setWifiOnly(wifiOnly: boolean) {
    settingsStore.setState({ wifiOnly });
    persist();
  },
  setAutoNext(autoNext: boolean) {
    settingsStore.setState({ autoNext });
    persist();
  },
};

/** 非组件场景（取歌地址）读取当前设置。 */
export function getSettings(): SettingsState {
  return settingsStore.getState();
}

export function useSettings(): SettingsState {
  return useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getState,
    settingsStore.getInitialState
  );
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(
    settingsStore.subscribe,
    () => settingsStore.getState().themeMode,
    () => INITIAL_SETTINGS_STATE.themeMode
  );
}

export function useAccentId(): AccentPresetId {
  return useSyncExternalStore(
    settingsStore.subscribe,
    () => settingsStore.getState().accentId,
    () => INITIAL_SETTINGS_STATE.accentId
  );
}

export function useQuality(): AudioQuality {
  return useSyncExternalStore(
    settingsStore.subscribe,
    () => settingsStore.getState().quality,
    () => INITIAL_SETTINGS_STATE.quality
  );
}

export function useSettingsHydrated(): boolean {
  return useSyncExternalStore(
    settingsStore.subscribe,
    () => settingsStore.getState().hydrated,
    () => INITIAL_SETTINGS_STATE.hydrated
  );
}
