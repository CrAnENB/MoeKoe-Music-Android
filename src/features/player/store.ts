import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioLockScreenOptions,
  type AudioMetadata,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import { useSyncExternalStore } from 'react';
import NetInfo from '@react-native-community/netinfo';

import { isLoggedIn } from '@/features/account/user-api';
import { recordPlayed } from '@/features/history/local';
import { getSettings } from '@/features/settings/store';
import { sizedImage } from '@/lib/format';
import { bootstrapMobileApi, mobileApi } from '@/lib/kugou-api';

import { loadLyricLines } from './lyrics';
import { resolveSongSource } from './song-url';
import type { LyricLine, LyricsStatus, PlayMode, PlayerTrack } from './types';

export type PlayerState = {
  queue: PlayerTrack[];
  index: number;
  track: PlayerTrack | null;
  playing: boolean;
  buffering: boolean;
  loading: boolean;
  mode: PlayMode;
  /** 播放倍速,换曲后保持当前设定。 */
  rate: number;
  error: string;
  /** 被"仅 Wi-Fi 播放"拦下的说明;空串表示未被拦。 */
  blockedReason: string;
  lyrics: LyricLine[];
  lyricsStatus: LyricsStatus;
};

export type ProgressState = {
  positionMs: number;
  durationMs: number;
};

export type SleepState = {
  /** 定时关闭的绝对时间戳(ms),null 表示未启用。 */
  deadlineMs: number | null;
  /** 剩余毫秒,约每秒刷新,0 表示未启用。 */
  remainingMs: number;
};

const INITIAL_PLAYER_STATE: PlayerState = {
  queue: [],
  index: -1,
  track: null,
  playing: false,
  buffering: false,
  loading: false,
  mode: 'sequence',
  rate: 1,
  error: '',
  blockedReason: '',
  lyrics: [],
  lyricsStatus: 'idle',
};

const INITIAL_PROGRESS_STATE: ProgressState = {
  positionMs: 0,
  durationMs: 0,
};

const INITIAL_SLEEP_STATE: SleepState = {
  deadlineMs: null,
  remainingMs: 0,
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

const playerStore = createStore(INITIAL_PLAYER_STATE);
const progressStore = createStore(INITIAL_PROGRESS_STATE);
const sleepStore = createStore(INITIAL_SLEEP_STATE);

let audioPlayer: AudioPlayer | null = null;
let loadSequence = 0;
let failStreak = 0;
let advanceTimer: ReturnType<typeof setTimeout> | null = null;
let sleepOffTimer: ReturnType<typeof setTimeout> | null = null;
let sleepTickTimer: ReturnType<typeof setInterval> | null = null;
// 每次“建立新队列”都会自增；后台补齐歌单剩余曲目时靠它判断队列是否已被替换。
let queueGeneration = 0;

// expo-audio 57 单 player 的锁屏/通知栏没有上一首/下一首命令(原生侧明确移除),
// 只有播放暂停+进度条+±10 秒。AudioPlaylist 在 57 里也没有锁屏 API,迁移会丢掉
// 现有锁屏控制;要补切歌需升到 expo-audio 58 或另写原生模块,暂不做。
const LOCK_SCREEN_OPTIONS: AudioLockScreenOptions = {
  showSeekForward: true,
  showSeekBackward: true,
};

function lockScreenMetadataFor(track: PlayerTrack): AudioMetadata {
  return {
    title: track.title,
    artist: track.artist,
    albumTitle: track.album,
    artworkUrl: sizedImage(track.coverUrl, 480) ?? undefined,
  };
}

function ensureAudioPlayer(): AudioPlayer {
  if (audioPlayer) {
    return audioPlayer;
  }

  audioPlayer = createAudioPlayer(null, { updateInterval: 500 });
  audioPlayer.addListener('playbackStatusUpdate', handlePlaybackStatus);
  void setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'mixWithOthers',
  });

  return audioPlayer;
}

function handlePlaybackStatus(status: AudioStatus) {
  const current = progressStore.getState();
  progressStore.setState({
    positionMs: Math.max(0, Math.round(status.currentTime * 1000)),
    durationMs: status.duration > 0 ? Math.round(status.duration * 1000) : current.durationMs,
  });

  const state = playerStore.getState();
  const playing = status.playing;
  const buffering = status.isBuffering && !status.playing;
  if (state.playing !== playing || state.buffering !== buffering) {
    playerStore.setState({ playing, buffering });
  }

  if (status.didJustFinish) {
    handleTrackFinished();
  }
}

/** 清空定时关闭的全部计时器与状态,不影响播放。 */
function clearSleepTimer() {
  if (sleepOffTimer) {
    clearTimeout(sleepOffTimer);
    sleepOffTimer = null;
  }

  if (sleepTickTimer) {
    clearInterval(sleepTickTimer);
    sleepTickTimer = null;
  }

  const { deadlineMs } = sleepStore.getState();
  if (deadlineMs !== null) {
    sleepStore.setState(INITIAL_SLEEP_STATE);
  }
}
function handleTrackFinished() {
  const { mode, queue } = playerStore.getState();

  if (!getSettings().autoNext) {
    // 关闭自动续播:停在当前曲目末尾,不切歌、不循环
    const player = ensureAudioPlayer();
    void player.seekTo(0);
    player.pause();
    return;
  }

  if (mode === 'single' || queue.length <= 1) {
    const player = ensureAudioPlayer();
    void player.seekTo(0);
    player.play();
    return;
  }

  void skip(1, true);
}

function pickNextIndex(step: 1 | -1, auto: boolean): number {
  const { queue, index, mode } = playerStore.getState();
  if (!queue.length) {
    return -1;
  }

  if (mode === 'shuffle' && queue.length > 1 && (auto || step === 1)) {
    let candidate = index;
    while (candidate === index) {
      candidate = Math.floor(Math.random() * queue.length);
    }
    return candidate;
  }

  return (index + step + queue.length) % queue.length;
}

/** 上报听歌历史(mxid 即 album_audio_id),未登录或失败静默,不影响播放。 */
function reportPlayHistory(track: PlayerTrack) {
  const mxid = track.albumAudioId;
  if (!mxid || !isLoggedIn()) {
    return;
  }

  void (async () => {
    await bootstrapMobileApi();
    await mobileApi.playhistory_upload({ mxid });
  })().catch(() => undefined);
}

async function loadTrackAt(
  index: number,
  options?: { autoplay?: boolean; resumeAtMs?: number }
) {
  const { queue } = playerStore.getState();
  const track = queue[index];
  if (!track) {
    return;
  }

  if (advanceTimer) {
    clearTimeout(advanceTimer);
    advanceTimer = null;
  }

  const sequence = ++loadSequence;
  playerStore.setState({
    index,
    track,
    loading: true,
    error: '',
    blockedReason: '',
    lyrics: [],
    lyricsStatus: 'idle',
  });
  progressStore.setState({ positionMs: options?.resumeAtMs ?? 0, durationMs: track.durationMs ?? 0 });

  // "仅 Wi-Fi 播放":移动流量下不自动起播,只把曲目载入队列等用户确认。
  let allowAutoplay = options?.autoplay !== false;
  if (allowAutoplay && getSettings().wifiOnly) {
    const network = await NetInfo.fetch();
    if (network.type !== 'wifi') {
      allowAutoplay = false;
      if (sequence === loadSequence) {
        playerStore.setState({ blockedReason: '仅 Wi-Fi 播放已开启，当前为移动网络' });
      }
    }
  }

  try {
    const source = await resolveSongSource(track);
    if (sequence !== loadSequence) {
      return;
    }

    const player = ensureAudioPlayer();
    player.replace({ uri: source.uri });
    // 换源会重置倍速,按用户当前设定恢复
    const { rate } = playerStore.getState();
    if (rate !== 1) {
      player.setPlaybackRate(rate);
    }
    // 每次换曲重新激活即可同步刷新锁屏元数据;Android 侧同时启动前台服务,
    // 保证息屏后台连续播放不受系统 3 分钟限制。
    player.setActiveForLockScreen(true, lockScreenMetadataFor(track), LOCK_SCREEN_OPTIONS);
    if (options?.resumeAtMs) {
      // 换源后回到原进度;必须在 replace 之后、play 之前设定
      void player.seekTo(options.resumeAtMs / 1000);
    }
    if (allowAutoplay) {
      player.play();
    }

    failStreak = 0;
    playerStore.setState({ loading: false });
    void recordPlayed(track).catch(() => undefined);
    reportPlayHistory(track);
    if (source.durationMs > 0) {
      progressStore.setState({ durationMs: source.durationMs });
    }

  } catch (error) {
    if (sequence !== loadSequence) {
      return;
    }

    failStreak += 1;
    playerStore.setState({
      loading: false,
      playing: false,
      buffering: false,
      lyricsStatus: 'empty',
      error: error instanceof Error ? error.message : '播放失败，请稍后重试',
    });

    const { queue: currentQueue } = playerStore.getState();
    const maxStreak = Math.min(currentQueue.length, 6);
    if (currentQueue.length > 1 && failStreak < maxStreak) {
      advanceTimer = setTimeout(() => {
        advanceTimer = null;
        void skip(1, true);
      }, 1400);
    }
  }
}

async function loadLyricsFor(track: PlayerTrack, sequence: number) {
  try {
    const lines = await loadLyricLines(track);
    if (sequence !== loadSequence) {
      return;
    }

    playerStore.setState({
      lyrics: lines,
      lyricsStatus: lines.length ? 'ready' : 'empty',
    });
  } catch {
    if (sequence === loadSequence) {
      playerStore.setState({ lyrics: [], lyricsStatus: 'error' });
    }
  }
}

async function skip(step: 1 | -1, auto = false) {
  const nextIndex = pickNextIndex(step, auto);
  if (nextIndex < 0) {
    return;
  }

  await loadTrackAt(nextIndex);
}

/** 当前队列的 generation 是否仍是 expected（供后台补齐判断队列是否已被替换/清空）。 */
export function isCurrentQueueGeneration(expected: number): boolean {
  return expected === queueGeneration;
}

export const playerActions = {
  async loadLyrics() {
    const { track, lyricsStatus } = playerStore.getState();
    if (!track || (lyricsStatus !== 'idle' && lyricsStatus !== 'error')) {
      return;
    }

    const sequence = loadSequence;
    playerStore.setState({ lyricsStatus: 'loading' });
    await loadLyricsFor(track, sequence);
  },

  /**
   * 用一批曲目建立新队列并从 startIndex 开始播放。
   * 返回本次队列的 generation，供 appendTracks 后台补齐时校验队列未被替换；
   * 无可播曲目时返回 null。
   */
  async playTracks(tracks: PlayerTrack[], startIndex = 0): Promise<number | null> {
    const playable = tracks.filter((track) => track.hash);
    if (!playable.length) {
      return null;
    }

    const targetHash = tracks[startIndex]?.hash;
    const index = Math.max(
      0,
      playable.findIndex((track) => track.hash === targetHash)
    );

    failStreak = 0;
    const generation = ++queueGeneration;
    playerStore.setState({ queue: playable });
    await loadTrackAt(index);
    return generation;
  },

  /**
   * 把后续分页的曲目追加到当前队列末尾（按 hash 去重）。
   * generation 与当前队列不一致（队列已被替换/清空）时不追加并返回 false。
   */
  appendTracks(tracks: PlayerTrack[], generation: number): boolean {
    if (generation !== queueGeneration) {
      return false;
    }

    const { queue } = playerStore.getState();
    if (!queue.length) {
      return false;
    }

    const seen = new Set(queue.map((track) => track.hash));
    const fresh = tracks.filter((track) => track.hash && !seen.has(track.hash));
    if (fresh.length) {
      playerStore.setState({ queue: [...queue, ...fresh] });
    }

    return true;
  },

  async playTrackNow(track: PlayerTrack) {
    if (!track.hash) {
      return;
    }

    const { queue, index } = playerStore.getState();
    const existing = queue.findIndex((item) => item.hash === track.hash);
    if (existing >= 0) {
      await loadTrackAt(existing);
      return;
    }

    // 插播只是把歌插到当前曲目之后，不改变队列归属：
    // 歌单的后台补齐继续追加到队尾，顺序仍与歌单一致。
    const nextQueue = [...queue];
    nextQueue.splice(index + 1, 0, track);
    failStreak = 0;
    playerStore.setState({ queue: nextQueue });
    await loadTrackAt(index + 1);
  },

  /** 插入到当前曲目之后(不打断当前播放);已在队列中时先移出再插入。 */
  insertNext(track: PlayerTrack) {
    if (!track.hash) {
      return;
    }

    const { queue, index } = playerStore.getState();
    if (!queue.length) {
      playerStore.setState({ queue: [track], index: 0 });
      return;
    }

    const currentHash = queue[index]?.hash;
    const rest = queue.filter((item) => item.hash !== track.hash);
    const anchor = currentHash ? rest.findIndex((item) => item.hash === currentHash) : -1;
    const insertAt = anchor >= 0 ? anchor + 1 : Math.min(index + 1, rest.length);
    const nextQueue = [...rest];
    nextQueue.splice(insertAt, 0, track);
    const nextIndex = currentHash
      ? nextQueue.findIndex((item) => item.hash === currentHash)
      : index;
    playerStore.setState({ queue: nextQueue, index: nextIndex >= 0 ? nextIndex : index });
  },

  /** 调整队列内位置,当前播放曲目的索引跟随移动。 */
  moveAt(from: number, to: number) {
    const { queue, index } = playerStore.getState();
    if (from === to || from < 0 || to < 0 || from >= queue.length || to >= queue.length) {
      return;
    }

    const nextQueue = [...queue];
    const [moved] = nextQueue.splice(from, 1);
    nextQueue.splice(to, 0, moved);
    const currentHash = queue[index]?.hash;
    const nextIndex = currentHash
      ? nextQueue.findIndex((item) => item.hash === currentHash)
      : index;
    playerStore.setState({ queue: nextQueue, index: nextIndex >= 0 ? nextIndex : index });
  },

  pause() {
    playerStore.getState().track && audioPlayer?.pause();
  },

  toggle() {
    const { track, playing, loading, error } = playerStore.getState();
    if (!track || loading) {
      return;
    }

    if (error) {
      void loadTrackAt(playerStore.getState().index);
      return;
    }

    const player = ensureAudioPlayer();
    if (playing) {
      player.pause();
      return;
    }

    const { positionMs, durationMs } = progressStore.getState();
    if (durationMs > 0 && positionMs >= durationMs - 300) {
      void player.seekTo(0);
    }
    player.play();
  },

  next() {
    void skip(1);
  },

  previous() {
    void skip(-1);
  },

  seekToMs(positionMs: number) {
    const { track } = playerStore.getState();
    if (!track || !audioPlayer) {
      return;
    }

    const { durationMs } = progressStore.getState();
    const clamped = Math.max(0, durationMs > 0 ? Math.min(positionMs, durationMs) : positionMs);
    progressStore.setState({ positionMs: clamped });
    void audioPlayer.seekTo(clamped / 1000);
  },

  setMode(mode: PlayMode) {
    playerStore.setState({ mode });
  },

  cycleMode() {
    const { mode } = playerStore.getState();
    const order: PlayMode[] = ['sequence', 'shuffle', 'single'];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    playerStore.setState({ mode: next });
    return next;
  },

  /** 在常用倍速间循环,返回切换后的倍速。 */
  cycleRate() {
    const rates = [1, 1.25, 1.5, 2, 0.75, 0.5];
    const { rate } = playerStore.getState();
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    playerStore.setState({ rate: next });
    audioPlayer?.setPlaybackRate(next);
    return next;
  },

  /**
   * 定时关闭。minutes 为 null 或 <=0 时取消。
   * 到点仅暂停,不清队列、不改播放模式,便于下次直接继续。
   */
  setSleepTimer(minutes: number | null) {
    clearSleepTimer();

    if (!minutes || minutes <= 0) {
      return;
    }

    const totalMs = Math.round(minutes * 60_000);
    const deadlineMs = Date.now() + totalMs;
    sleepStore.setState({ deadlineMs, remainingMs: totalMs });

    sleepOffTimer = setTimeout(() => {
      clearSleepTimer();
      playerActions.pause();
    }, totalMs);

    sleepTickTimer = setInterval(() => {
      sleepStore.setState({ remainingMs: Math.max(0, deadlineMs - Date.now()) });
    }, 1000);
  },

  async jumpTo(index: number, options?: { autoplay?: boolean; resumeAtMs?: number }) {
    const { queue } = playerStore.getState();
    if (index < 0 || index >= queue.length) {
      return;
    }

    await loadTrackAt(index, options);
  },

  removeAt(index: number) {
    const { queue, index: currentIndex } = playerStore.getState();
    if (index < 0 || index >= queue.length) {
      return;
    }

    const nextQueue = queue.filter((_, itemIndex) => itemIndex !== index);

    if (!nextQueue.length) {
      playerActions.clearQueue();
      return;
    }

    if (index === currentIndex) {
      playerStore.setState({ queue: nextQueue });
      void loadTrackAt(Math.min(index, nextQueue.length - 1));
      return;
    }

    playerStore.setState({
      queue: nextQueue,
      index: index < currentIndex ? currentIndex - 1 : currentIndex,
    });
  },

  clearQueue() {
    loadSequence += 1;
    queueGeneration += 1;
    clearSleepTimer();
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }

    audioPlayer?.pause();
    audioPlayer?.clearLockScreenControls();
    playerStore.setState({
      ...INITIAL_PLAYER_STATE,
      mode: playerStore.getState().mode,
    });
    progressStore.setState(INITIAL_PROGRESS_STATE);
  },
};

export function usePlayer(): PlayerState {
  return useSyncExternalStore(
    playerStore.subscribe,
    playerStore.getState,
    playerStore.getInitialState
  );
}

/** 仅订阅“是否有曲目”这一布尔值，供布局类组件使用，避免高频重渲染。 */
export function useHasTrack(): boolean {
  return useSyncExternalStore(
    playerStore.subscribe,
    () => Boolean(playerStore.getState().track),
    () => false
  );
}

export function usePlayerProgress(): ProgressState {
  return useSyncExternalStore(
    progressStore.subscribe,
    progressStore.getState,
    progressStore.getInitialState
  );
}

export function usePlayerSleep(): SleepState {
  return useSyncExternalStore(
    sleepStore.subscribe,
    sleepStore.getState,
    sleepStore.getInitialState
  );
}

type ProgressSelection = string | number | boolean | null | undefined;

export function usePlayerProgressSelector<T extends ProgressSelection>(
  selector: (state: ProgressState) => T
): T {
  return useSyncExternalStore(
    progressStore.subscribe,
    () => selector(progressStore.getState()),
    () => selector(progressStore.getInitialState())
  );
}
