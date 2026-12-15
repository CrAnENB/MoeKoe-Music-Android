import { useEffect, useState } from 'react';
import { Alert, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, H2, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { BackButton, FloatingPlayer, MediaListItem } from '@/components/sleek';
import { showToast } from '@/components/ui/toast';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { clearPlayHistory, readPlayHistory } from '@/features/history/local';
import { playerActions, useHasTrack, usePlayer } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import { Play as PlayIcon, Trash2 as TrashIcon } from '@/icons';

const FLOATING_PLAYER_HEIGHT = 76;

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const { track } = usePlayer();
  const [tracks, setTracks] = useState<PlayerTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);

  useEffect(() => {
    void readPlayHistory()
      .then(setTracks)
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  function playFrom(index: number) {
    void playerActions.playTracks(tracks, index);
  }

  function confirmClear() {
    Alert.alert('清空最近播放', '将清除本机记录的播放历史，不影响账号内的听歌数据。', [
      { text: '取消', style: 'cancel' },
      {
        text: '清空',
        style: 'destructive',
        onPress: () => {
          void clearPlayHistory()
            .then(() => {
              setTracks([]);
              showToast('已清空最近播放');
            })
            .catch(() => showToast('清空失败，请稍后再试'));
        },
      },
    ]);
  }

  const activeHash = track?.hash;

  return (
    <View flex={1} bg="background">
      <FlatList
        data={tracks}
        keyExtractor={(item, index) => `${item.hash}-${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + (hasTrack ? FLOATING_PLAYER_HEIGHT + 24 : 24),
        }}
        ListHeaderComponent={
          <YStack px="1" gap="4" pb="2">
            <BackButton />
            <YStack gap="1">
              <H2 fontSize={26} fontWeight="800" letterSpacing={-0.4}>
                最近播放
              </H2>
              <SizableText color="color-9" fontSize={12.5}>
                {tracks.length ? `本机记录 ${tracks.length} 首` : '播放过的歌曲会记录在这里'}
              </SizableText>
            </YStack>
            {tracks.length ? (
              <XStack items="center" gap="2">
                <Button
                  size="sm"
                  rounded="full"
                  px="4"
                  h={38}
                  bg="accent-background"
                  color="white"
                  fontWeight="700"
                  icon={<PlayIcon size={15} color="white" />}
                  scale="press:0.96"
                  onPress={() => playFrom(0)}>
                  播放全部
                </Button>
                <Button
                  size="sm"
                  rounded="full"
                  px="3-5"
                  h={38}
                  bg="color-3"
                  color="color-10"
                  fontWeight="600"
                  icon={<TrashIcon size={15} color="color-10" />}
                  scale="press:0.96"
                  onPress={confirmClear}>
                  清空
                </Button>
              </XStack>
            ) : null}
          </YStack>
        }
        ListEmptyComponent={
          loading ? (
            <YStack items="center" py="10">
              <Spinner size="large" color="accent-background" />
            </YStack>
          ) : (
            <YStack items="center" py="10">
              <SizableText color="color-9" fontSize={13}>
                还没有播放记录
              </SizableText>
            </YStack>
          )
        }
        renderItem={({ item, index }) => (
          <MediaListItem
            title={item.title}
            subtitle={item.artist || '未知歌手'}
            image={item.coverUrl}
            durationMs={item.durationMs}
            active={item.hash === activeHash}
            onPress={() => playFrom(index)}
            onPressMore={() => setActionTrack(item)}
          />
        )}
      />

      <TrackActionsSheet
        open={Boolean(actionTrack)}
        onOpenChange={(open) => {
          if (!open) {
            setActionTrack(null);
          }
        }}
        track={actionTrack}
      />

      {hasTrack ? (
        <YStack position="absolute" left={0} right={0} bottom={insets.bottom + 8}>
          <FloatingPlayer />
        </YStack>
      ) : null}
    </View>
  );
}
