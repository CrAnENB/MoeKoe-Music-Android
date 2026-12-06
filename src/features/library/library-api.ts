import type { PlayerTrack } from '@/features/player/types';
import { pickNumber, pickStringLike, pickText, toRecord, toRecords } from '@/lib/api-parse';
import { sizedImage } from '@/lib/format';
import { bootstrapMobileApi, getApiSession, mobileApi } from '@/lib/kugou-api';

export type LibraryPlaylist = {
  /** 写操作(加歌/删歌/删歌单)用的 ID。 */
  listid: string;
  /** 读操作(拉曲目/路由跳转)用的全局 ID。 */
  gid: string;
  name: string;
  coverUrl: string | null;
  count: number;
  isMine: boolean;
  isLike: boolean;
  /** 歌单总版本号,改名/删除等写操作需要回传;接口未返回时为 0。 */
  totalVer: number;
  /** 歌单简介。修改歌单时需回传,否则服务端会按空值覆盖。 */
  intro: string;
  /** 歌单标签,逗号分隔。 */
  tags: string;
  /** 歌单排序号。 */
  sort: number;
  /** 封面原始值(接口 pic 字段),自定义封面格式为 custom/<FileName>。 */
  pic: string;
};

export const LIKE_PLAYLIST_NAME = '我喜欢';

function ensureOk(body: unknown, fallbackMessage: string): Record<string, unknown> {
  const record = toRecord(body);
  if (pickNumber(record.status) !== 1) {
    throw new Error(pickText(record.error_msg, record.error) || fallbackMessage);
  }
  return record;
}

export async function fetchLibraryPlaylists(): Promise<LibraryPlaylist[]> {
  await bootstrapMobileApi();
  const response = await mobileApi.user_playlist({ page: 1, pagesize: 200 });
  const data = toRecord(toRecord(response.body).data);
  const myUserid = String(getApiSession().userid ?? '');
  const totalVer = pickNumber(data.total_ver);

  return toRecords(data.info)
    .map<LibraryPlaylist | null>((item) => {
      const listid = pickStringLike(item.listid);
      const gid = pickStringLike(item.list_create_gid);
      const name = pickText(item.name);
      // authors 字段存在说明是收藏的专辑，不算歌单
      if (!listid || !gid || !name || item.authors) {
        return null;
      }

      const pic = pickText(item.pic);

      return {
        listid,
        gid,
        name,
        coverUrl: sizedImage(pic, 240),
        count: pickNumber(item.count),
        isMine: pickStringLike(item.list_create_userid) === myUserid,
        isLike: name === LIKE_PLAYLIST_NAME,
        totalVer,
        intro: pickText(item.intro),
        tags: pickText(item.tags),
        sort: pickNumber(item.sort),
        pic,
      };
    })
    .filter((item): item is LibraryPlaylist => Boolean(item));
}

/** 创建歌单，返回新歌单的 listid。 */
export async function createPlaylist(name: string): Promise<string> {
  await bootstrapMobileApi();
  const response = await mobileApi.playlist_add({
    name,
    list_create_userid: getApiSession().userid,
  });
  const body = ensureOk(response.body, '创建歌单失败');
  return pickStringLike(toRecord(toRecord(body.data).info).listid);
}

/**
 * 删除或取消收藏歌单。自建歌单传 type 0,收藏歌单传 type 1。
 * 上游 playlist_del 的 type 默认按收藏处理,这里仍显式回传,便于服务端区分。
 */
export async function deletePlaylist(
  listid: string,
  type: number,
  totalVer: number
): Promise<void> {
  await bootstrapMobileApi();
  const response = await mobileApi.playlist_del({ listid, type, total_ver: totalVer });
  ensureOk(response.body, '删除歌单失败');
}

/** 可修改的歌单字段，未提供的字段保持服务端原值。 */
export type PlaylistInfoPatch = {
  name?: string;
  intro?: string;
  tags?: string;
  /** 自定义封面标识，格式 custom/<FileName>。 */
  pic?: string;
  sort?: number;
};

/**
 * 修改歌单信息(名称/简介/标签/封面/排序)，云歌单协议，需回传 total_ver。
 * 未在 patch 中出现的字段一律回传歌单当前值，
 * 否则 playlist_update 会按空值覆盖，把简介和标签清掉。
 *
 * 返回值带回服务端给的新 total_ver：本地必须回写，否则同一歌单连续编辑两次时，
 * 第二次会带着陈旧的 total_ver 上去，被服务端乐观锁拒掉。
 */
export async function updatePlaylistInfo(
  playlist: Pick<LibraryPlaylist, 'listid' | 'isMine' | 'totalVer' | 'intro' | 'tags' | 'sort'>,
  patch: PlaylistInfoPatch
): Promise<{ totalVer?: number }> {
  await bootstrapMobileApi();
  const response = await mobileApi.playlist_update({
    listid: playlist.listid,
    type: playlist.isMine ? 0 : 1,
    total_ver: playlist.totalVer,
    intro: patch.intro ?? playlist.intro,
    tags: patch.tags ?? playlist.tags,
    sort: patch.sort ?? playlist.sort,
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.pic !== undefined ? { pic: patch.pic } : {}),
  });
  const body = ensureOk(response.body, '保存歌单信息失败');
  const data = toRecord(body.data);
  const nextVer = pickNumber(data.total_ver, body.total_ver);
  return nextVer > 0 ? { totalVer: nextVer } : {};
}

/** 修改歌单名称（只改名，其余字段回传原值）。 */
export async function renamePlaylist(playlist: LibraryPlaylist, name: string): Promise<void> {
  await updatePlaylistInfo(playlist, { name });
}

/**
 * 收藏歌曲到歌单。data 串按 `,`/`|` 拆分，
 * 所以歌名里的这两个分隔符必须剔除；直调模块不要再 URL 编码。
 */
export async function addTracksToPlaylist(listid: string, tracks: PlayerTrack[]): Promise<void> {
  await bootstrapMobileApi();
  const data = tracks
    .map((track) => {
      const name = `${track.artist} - ${track.title}`.replace(/[,|]/g, ' ');
      return [name, track.hash, track.albumId ?? '', track.albumAudioId ?? ''].join('|');
    })
    .join(',');

  const response = await mobileApi.playlist_tracks_add({ listid, data });
  ensureOk(response.body, '收藏失败');
}

/** 从歌单移除歌曲；fileid 来自歌单曲目接口，与 hash 不是一回事。 */
export async function removeTracksFromPlaylist(listid: string, fileids: string[]): Promise<void> {
  await bootstrapMobileApi();
  const response = await mobileApi.playlist_tracks_del({ listid, fileids: fileids.join(',') });
  ensureOk(response.body, '移除失败');
}

export type PlaylistTrackRef = {
  hash: string;
  fileid: string;
};

const TRACK_REF_PAGE_SIZE = 300;
const TRACK_REF_MAX_PAGES = 4;

/**
 * 拉取歌单全部曲目的 hash/fileid 轻量映射(用于"我喜欢"状态判定与取消喜欢)。
 * 上限 TRACK_REF_MAX_PAGES 页，超大歌单尾部不保证覆盖。
 */
export async function fetchPlaylistTrackRefs(gid: string): Promise<PlaylistTrackRef[]> {
  await bootstrapMobileApi();
  const refs: PlaylistTrackRef[] = [];

  for (let page = 1; page <= TRACK_REF_MAX_PAGES; page += 1) {
    const response = await mobileApi.playlist_track_all({
      id: gid,
      page,
      pagesize: TRACK_REF_PAGE_SIZE,
    });
    const data = toRecord(toRecord(response.body).data);
    const songs = toRecords(data.songs);

    for (const item of songs) {
      const hash = pickText(item.hash);
      const fileid = pickStringLike(item.fileid);
      if (hash && fileid) {
        refs.push({ hash, fileid });
      }
    }

    const total = pickNumber(toRecord(data.list_info).count);
    const fetched = page * TRACK_REF_PAGE_SIZE;
    if (songs.length < TRACK_REF_PAGE_SIZE || (total > 0 && fetched >= total)) {
      break;
    }
  }

  return refs;
}
