import * as SecureStore from 'expo-secure-store';

import type { PlayerTrack } from '@/features/player/types';

const STORAGE_KEY = 'moekoe.play.history';
const MAX_ITEMS = 50;

function sanitize(item: unknown): PlayerTrack | null {
  if (!item || typeof item !== 'object') {
    return null;
  }

  const record = item as Record<string, unknown>;
  const hash = typeof record.hash === 'string' ? record.hash : '';
  const title = typeof record.title === 'string' ? record.title : '';
  if (!hash || !title) {
    return null;
  }

  return {
    hash,
    title,
    artist: typeof record.artist === 'string' ? record.artist : '',
    album: typeof record.album === 'string' ? record.album : undefined,
    coverUrl: typeof record.coverUrl === 'string' ? record.coverUrl : null,
    albumId: typeof record.albumId === 'string' ? record.albumId : undefined,
    albumAudioId: typeof record.albumAudioId === 'string' ? record.albumAudioId : undefined,
    durationMs: typeof record.durationMs === 'number' ? record.durationMs : undefined,
    vip: typeof record.vip === 'boolean' ? record.vip : undefined,
    quality:
      record.quality === 'sq' || record.quality === 'hq' ? record.quality : undefined,
    source: record.source === 'cloud' ? 'cloud' : undefined,
  };
}

/** 读取本机最近播放,坏数据当作空列表。 */
export async function readPlayHistory(): Promise<PlayerTrack[]> {
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map(sanitize)
      .filter((item): item is PlayerTrack => Boolean(item));
  } catch {
    return [];
  }
}

/** 记录一次成功播放:同 hash 去重置顶,最多保留 MAX_ITEMS 条。 */
export async function recordPlayed(track: PlayerTrack): Promise<void> {
  if (!track.hash || !track.title) {
    return;
  }

  const current = await readPlayHistory();
  const next = [track, ...current.filter((item) => item.hash !== track.hash)].slice(0, MAX_ITEMS);

  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 存储失败不影响播放
  }
}

export async function clearPlayHistory(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // 忽略
  }
}
