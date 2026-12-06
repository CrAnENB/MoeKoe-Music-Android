import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'moekoe.settings.appearance';

/** 旧版本把音质单独存一个键，首次读取时迁移到统一设置结构。 */
const LEGACY_QUALITY_KEY = 'moekoe.player.quality';

export type StoredAppearance = {
  themeMode?: unknown;
  accentId?: unknown;
  quality?: unknown;
  wifiOnly?: unknown;
  autoNext?: unknown;
};

async function readRaw(): Promise<StoredAppearance | null> {
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StoredAppearance) : null;
  } catch {
    return null;
  }
}

export async function readStoredAppearance(): Promise<StoredAppearance | null> {
  const stored = await readRaw();
  if (stored && stored.quality !== undefined) {
    return stored;
  }

  let legacy: string | null = null;
  try {
    legacy = await SecureStore.getItemAsync(LEGACY_QUALITY_KEY);
  } catch {
    legacy = null;
  }

  if (!legacy) return stored;

  return { ...(stored ?? {}), quality: legacy };
}

export async function writeStoredAppearance(value: {
  themeMode: string;
  accentId: string;
  quality: string;
  wifiOnly: boolean;
  autoNext: boolean;
}): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignore storage write failures and keep runtime state usable.
  }
}
