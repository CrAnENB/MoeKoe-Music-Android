import { useSyncExternalStore } from 'react';

import { isLoggedIn } from '@/features/account/user-api';
import type { PlayerTrack } from '@/features/player/types';
import { bootstrapMobileApi } from '@/lib/kugou-api';
import {
  addTracksToPlaylist,
  createPlaylist,
  deletePlaylist as deletePlaylistApi,
  fetchLibraryPlaylists,
  fetchPlaylistTrackRefs,
  removeTracksFromPlaylist,
  renamePlaylist as renamePlaylistApi,
  updatePlaylistInfo as updatePlaylistInfoApi,
  type LibraryPlaylist,
  type PlaylistInfoPatch,
} from './library-api';

export type LibraryStatus = 'idle' | 'loading' | 'ready' | 'error';

export type LibraryState = {
  status: LibraryStatus;
  playlists: LibraryPlaylist[];
  /** 已喜欢歌曲 hash -> 在"我喜欢"歌单里的 fileid('' 表示刚加入、fileid 待后台刷新)。 */
  liked: Record<string, string>;
  likedReady: boolean;
  error: string;
};

const INITIAL_STATE: LibraryState = {
  status: 'idle',
  playlists: [],
  liked: {},
  likedReady: false,
  error: '',
};

let state = INITIAL_STATE;
const listeners = new Set<() => void>();

function setState(partial: Partial<LibraryState>) {
  state = { ...state, ...partial };
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getLikePlaylist(): LibraryPlaylist | null {
  return state.playlists.find((item) => item.isLike) ?? null;
}

function bumpCount(listid: string, delta: number) {
  setState({
    playlists: state.playlists.map((item) =>
      item.listid === listid ? { ...item, count: Math.max(0, item.count + delta) } : item
    ),
  });
}

let refreshPromise: Promise<void> | null = null;
let likedPromise: Promise<void> | null = null;

/**
 * 本地已点红、但服务端还没建好索引的 hash。
 * 加入歌单接口带 slow_upload=1，索引异步建立；这时全量刷新拿不到该歌，
 * 不保留就会把刚变红的心形刷回灰色。
 */
const pendingLiked = new Set<string>();

async function refreshLikedMap(): Promise<void> {
  if (!likedPromise) {
    likedPromise = (async () => {
      const like = getLikePlaylist();
      if (!like) {
        setState({ liked: {}, likedReady: true });
        return;
      }

      const refs = await fetchPlaylistTrackRefs(like.gid);
      const liked: Record<string, string> = {};
      for (const ref of refs) {
        liked[ref.hash] = ref.fileid;
        pendingLiked.delete(ref.hash);
      }
      // 服务端索引尚未建好的歌，保留本地乐观红心
      for (const hash of pendingLiked) {
        if (liked[hash] === undefined) {
          liked[hash] = '';
        }
      }
      setState({ liked, likedReady: true });
    })().finally(() => {
      likedPromise = null;
    });
  }

  return likedPromise;
}

async function refreshLibrary(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      // 登录态存在 session 里,读取前先确保水合完成
      await bootstrapMobileApi();
      if (!isLoggedIn()) {
        setState({ ...INITIAL_STATE });
        return;
      }

      setState({ status: state.status === 'ready' ? 'ready' : 'loading', error: '' });
      try {
        const playlists = await fetchLibraryPlaylists();
        setState({ status: 'ready', playlists, error: '' });
        void refreshLikedMap().catch(() => undefined);
      } catch (error) {
        setState({
          status: state.status === 'ready' ? 'ready' : 'error',
          error: error instanceof Error ? error.message : '歌单加载失败',
        });
        throw error;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function ensureLibrary(): Promise<void> {
  if (state.status === 'ready') {
    return;
  }
  await refreshLibrary();
}

async function ensureLikedReady(): Promise<void> {
  await ensureLibrary();
  if (!state.likedReady) {
    await refreshLikedMap();
  }
}

/**
 * 取某首歌在"我喜欢"里的 fileid。
 * 加入接口是慢上传，索引异步建立，所以短等重试几次；
 * 拿不到就返回空串，由调用方决定是提示还是保留乐观红心。
 */
async function waitLikedFileid(hash: string): Promise<string> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (attempt > 0) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 600);
      });
    }

    await refreshLikedMap();
    const fileid = state.liked[hash] ?? '';
    if (fileid) {
      return fileid;
    }
  }

  return '';
}

export const libraryActions = {
  refresh: refreshLibrary,
  ensure: ensureLibrary,

  reset() {
    pendingLiked.clear();
    setState({ ...INITIAL_STATE });
  },

  /** 加入/移出"我喜欢"。未登录或没有"我喜欢"歌单时抛错。 */
  async toggleLike(track: PlayerTrack): Promise<'liked' | 'unliked'> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    await ensureLikedReady();
    const like = getLikePlaylist();
    if (!like) {
      throw new Error('没有找到"我喜欢"歌单');
    }

    const existing = state.liked[track.hash];
    if (existing !== undefined) {
      // 曲目自带 fileid（来自歌单）时直接用，避免依赖尚未刷新的映射
      let fileid = existing || track.fileid || '';
      if (!fileid) {
        fileid = await waitLikedFileid(track.hash);
      }
      if (!fileid) {
        // 索引还没建好：保持红心不动，等下次再点
        throw new Error('收藏同步中，请稍后再试');
      }

      pendingLiked.delete(track.hash);
      await removeTracksFromPlaylist(like.listid, [fileid]);
      const liked = { ...state.liked };
      delete liked[track.hash];
      setState({ liked });
      bumpCount(like.listid, -1);
      return 'unliked';
    }

    pendingLiked.add(track.hash);
    try {
      await addTracksToPlaylist(like.listid, [track]);
    } catch (error) {
      pendingLiked.delete(track.hash);
      throw error;
    }
    setState({ liked: { ...state.liked, [track.hash]: track.fileid ?? '' } });
    bumpCount(like.listid, 1);
    // 后台补拉真实 fileid，供后续"取消喜欢"使用
    void waitLikedFileid(track.hash).catch(() => undefined);
    return 'liked';
  },

  /** 收藏歌曲到指定歌单。 */
  async addToPlaylist(playlist: LibraryPlaylist, tracks: PlayerTrack[]): Promise<void> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    await addTracksToPlaylist(playlist.listid, tracks);
    bumpCount(playlist.listid, tracks.length);
    if (playlist.isLike) {
      const liked = { ...state.liked };
      for (const track of tracks) {
        if (liked[track.hash] === undefined) {
          liked[track.hash] = track.fileid ?? '';
        }
        pendingLiked.add(track.hash);
      }
      setState({ liked });
      for (const track of tracks) {
        void waitLikedFileid(track.hash).catch(() => undefined);
      }
    }
  },

  /** 从歌单移除歌曲(需要 track.fileid)。 */
  async removeFromPlaylist(listid: string, tracks: PlayerTrack[]): Promise<void> {
    const fileids = tracks
      .map((track) => track.fileid)
      .filter((fileid): fileid is string => Boolean(fileid));
    if (!fileids.length) {
      throw new Error('缺少歌曲信息，无法移除');
    }

    await removeTracksFromPlaylist(listid, fileids);
    bumpCount(listid, -fileids.length);

    const like = getLikePlaylist();
    if (like?.listid === listid) {
      const liked = { ...state.liked };
      for (const track of tracks) {
        delete liked[track.hash];
        pendingLiked.delete(track.hash);
      }
      setState({ liked });
    }
  },

  /** 创建歌单并刷新列表，返回新歌单 listid。 */
  async createPlaylist(name: string): Promise<string> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    const listid = await createPlaylist(name);
    await refreshLibrary();
    return listid;
  },

  /** 删除自建歌单 / 取消收藏歌单,成功后同步本地列表。 */
  async deletePlaylist(playlist: LibraryPlaylist): Promise<void> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    await deletePlaylistApi(playlist.listid, playlist.isMine ? 0 : 1, playlist.totalVer);
    setState({
      playlists: state.playlists.filter((item) => item.listid !== playlist.listid),
    });

    if (playlist.isLike) {
      setState({ liked: {}, likedReady: true });
    }
  },

  /** 重命名歌单,成功后同步本地列表。 */
  async renamePlaylist(playlist: LibraryPlaylist, name: string): Promise<void> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    const trimmed = name.trim();
    if (!trimmed) {
      throw new Error('歌单名称不能为空');
    }

    await renamePlaylistApi(playlist, trimmed);
    setState({
      playlists: state.playlists.map((item) =>
        item.listid === playlist.listid ? { ...item, name: trimmed } : item
      ),
    });
  },

  /** 修改歌单简介/标签/名称,成功后同步本地列表。 */
  async updatePlaylistInfo(playlist: LibraryPlaylist, patch: PlaylistInfoPatch): Promise<void> {
    if (!isLoggedIn()) {
      throw new Error('请先登录');
    }

    const nextName = patch.name === undefined ? undefined : patch.name.trim();
    if (nextName !== undefined && !nextName) {
      throw new Error('歌单名称不能为空');
    }

    const applied: PlaylistInfoPatch = { ...patch, name: nextName };
    const { totalVer: nextVer } = await updatePlaylistInfoApi(playlist, applied);
    setState({
      playlists: state.playlists.map((item) =>
        item.listid === playlist.listid
          ? {
              ...item,
              name: nextName ?? item.name,
              intro: applied.intro ?? item.intro,
              tags: applied.tags ?? item.tags,
              sort: applied.sort ?? item.sort,
              // 服务端回了新版本号就立刻换上，保证连续编辑不会被乐观锁拒掉
              totalVer: nextVer ?? item.totalVer,
            }
          : item
      ),
    });
  },
};

export function useLibrary(): LibraryState {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL_STATE);
}

export function useIsLiked(hash: string | undefined): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (hash ? state.liked[hash] !== undefined : false),
    () => false
  );
}

export type { LibraryPlaylist };
