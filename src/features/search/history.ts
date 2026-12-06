import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'moekoe.search.history';
const MAX_ITEMS = 10;

/** 读取搜索历史，坏数据一律当作空，不让存储异常影响搜索。 */
export async function readSearchHistory(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

async function writeSearchHistory(keywords: string[]): Promise<void> {
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(keywords));
  } catch {
    // 存储失败不影响本次搜索
  }
}

/** 记录一次搜索：去重后置顶，最多保留 MAX_ITEMS 条。 */
export async function addSearchHistory(keyword: string): Promise<string[]> {
  const trimmed = keyword.trim();
  if (!trimmed) {
    return readSearchHistory();
  }

  const current = await readSearchHistory();
  const next = [trimmed, ...current.filter((item) => item !== trimmed)].slice(0, MAX_ITEMS);
  await writeSearchHistory(next);
  return next;
}

export async function removeSearchHistory(keyword: string): Promise<string[]> {
  const current = await readSearchHistory();
  const next = current.filter((item) => item !== keyword);
  await writeSearchHistory(next);
  return next;
}

export async function clearSearchHistory(): Promise<string[]> {
  await writeSearchHistory([]);
  return [];
}
