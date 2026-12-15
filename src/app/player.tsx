import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, View, XStack, YStack } from 'tamagui';

import {
  PlayerControls,
  PlayerLyricsView,
  PlayerMainView,
  PlayerQueueView,
  type ViewMode,
} from '@/components/sleek';
import { QualitySheet } from '@/components/ui/quality-sheet';
import { showToast, ToastHost } from '@/components/ui/toast';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { isLoggedIn } from '@/features/account/user-api';
import { libraryActions, useIsLiked } from '@/features/library/store';
import { getQualityTag, type AudioQuality } from '@/features/player/quality';
import {
  playerActions,
  usePlayer,
  usePlayerProgressSelector,
} from '@/features/player/store';
import { settingsActions, useQuality } from '@/features/settings/store';
import { ChevronDown as ChevronDownIcon, MoreVertical as MoreVerticalIcon } from '@/icons';
import { shareTrack } from '@/lib/share';

export default function PlayerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { track, queue, index, playing, error, blockedReason, lyrics, lyricsStatus } = usePlayer();
  // 切音质要回到原进度,只订阅进度值避免整页高频重渲染
  const positionMs = usePlayerProgressSelector((state) => state.positionMs);

  const [viewMode, setViewMode] = useState<ViewMode>('player');
  const [actionsOpen, setActionsOpen] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const quality = useQuality();
  const liked = useIsLiked(track?.hash);

  useEffect(() => {
    // 提前加载歌单库,让心形按钮反映真实喜欢状态
    void libraryActions.ensure().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (viewMode === 'lyrics') {
      void playerActions.loadLyrics();
    }
  }, [viewMode, track?.hash]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      router.dismiss();
      return true;
    });
    return () => subscription.remove();
  }, [router]);

  function handleQualitySelect(next: AudioQuality) {
    setQualityOpen(false);
    if (next === quality) {
      return;
    }

    // 换源会重建播放器实例:保留当前进度与播放状态,避免打断收听
    const resumeAtMs = positionMs;
    const wasPlaying = playing;
    settingsActions.setQuality(next);
    // 官方行为:未登录也能选高档位,只提示需要登录
    showToast(
      isLoggedIn() ? `音质已切换：${getQualityTag(next)}` : '高品质音乐需要登录后才能播放哦~'
    );

    if (track) {
      void playerActions.jumpTo(index, { autoplay: wasPlaying, resumeAtMs });
    }
  }

  function handleToggleLike() {
    if (!track || likeBusy) {
      return;
    }
    setLikeBusy(true);
    libraryActions
      .toggleLike(track)
      .then((result) => {
        showToast(result === 'liked' ? '已加入「我喜欢」' : '已移出「我喜欢」');
      })
      .catch((cause) => {
        showToast(cause instanceof Error ? cause.message : '操作失败');
      })
      .finally(() => setLikeBusy(false));
  }

  const handleShare = useCallback(() => {
    if (track) {
      void shareTrack(track);
    }
  }, [track]);

  const handleSeekLine = useCallback((line: { timeMs: number }) => {
    playerActions.seekToMs(line.timeMs);
  }, []);

  if (!track) {
    return (
      <YStack flex={1} bg="background" items="center" justify="center" gap="3" pt={insets.top}>
        <SizableText color="color-9" fontSize={14}>
          还没有正在播放的歌曲
        </SizableText>
        <Button
          rounded="full"
          px="5"
          bg="color-3"
          color="accent-background"
          fontWeight="600"
          scale="press:0.96"
          onPress={() => router.back()}>
          返回
        </Button>
      </YStack>
    );
  }

  return (
    <View flex={1} bg="background" pt={insets.top} pb={Math.max(insets.bottom, 12)}>
      <XStack items="center" justify="space-between" px="3" py="2">
        <Button
          icon={<ChevronDownIcon size={24} color="color-10" />}
          size="sm"
          circular
          variant="quiet"
          scale="press:0.9"
          onPress={() => router.dismiss()}
        />

        <XStack items="center" gap="1">
          <Button
            size="sm"
            circular
            variant="quiet"
            scale="press:0.9"
            onPress={() => setQualityOpen(true)}>
            <SizableText color="color-10" fontSize={12} fontWeight="700">
              {getQualityTag(quality)}
            </SizableText>
          </Button>
          <Button
            icon={<MoreVerticalIcon size={20} color="color-10" />}
            size="sm"
            circular
            variant="quiet"
            scale="press:0.9"
            onPress={() => setActionsOpen(true)}
          />
        </XStack>
      </XStack>

      <YStack flex={1} px="5" pb="3" gap="2">
        <YStack flex={1}>
          {viewMode === 'player' ? (
            <PlayerMainView
              track={track}
              isLiked={liked}
              onToggleLike={handleToggleLike}
              onShare={handleShare}
            />
          ) : null}
          {viewMode === 'lyrics' ? (
            <PlayerLyricsView
              track={track}
              lines={lyrics}
              status={lyricsStatus}
              onSeekLine={handleSeekLine}
              onRetry={() => void playerActions.loadLyrics()}
              onShare={handleShare}
            />
          ) : null}
          {viewMode === 'queue' ? <PlayerQueueView onShare={handleShare} /> : null}
        </YStack>

        {error || blockedReason ? (
          <XStack
            items="center"
            justify="center"
            px="3"
            py="1-5"
            rounded="full"
            bg={error ? 'red-600' : 'color-3'}>
            <SizableText color={error ? 'white' : 'color-10'} fontSize={12}>
              {error || blockedReason}
            </SizableText>
          </XStack>
        ) : null}

        <PlayerControls
          viewMode={viewMode}
          tracksCount={queue.length}
          onSelectMode={setViewMode}
        />
      </YStack>

      <QualitySheet
        open={qualityOpen}
        onOpenChange={setQualityOpen}
        value={quality}
        onSelect={handleQualitySelect}
      />
      <TrackActionsSheet
        open={actionsOpen}
        onOpenChange={setActionsOpen}
        track={track}
        initialView="pick"
      />
      <ToastHost />
    </View>
  );
}
