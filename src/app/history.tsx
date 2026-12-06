import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, View as RNView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spinner, Text, View, XStack, YStack } from 'tamagui';

import { MiniPlayer, MINI_PLAYER_HEIGHT } from '@/components/ui/mini-player';
import { SongListItem } from '@/components/ui/song-list-item';
import { showToast } from '@/components/ui/toast';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { MaxContentWidth } from '@/constants/theme';
import { clearPlayHistory, readPlayHistory } from '@/features/history/local';
import { playerActions, useHasTrack, usePlayer } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import { usePalette } from '@/hooks/use-palette';

export default function HistoryScreen() {
  const palette = usePalette();
  const router = useRouter();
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
  const listBottomInset = insets.bottom + (hasTrack ? MINI_PLAYER_HEIGHT + 26 : 16) + 16;

  return (
    <View flex={1} backgroundColor={palette.background}>
      <FlatList
        data={tracks}
        keyExtractor={(item, index) => `${item.hash}-${index}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: MaxContentWidth,
          paddingHorizontal: 12,
          paddingTop: insets.top + 8,
          paddingBottom: listBottomInset,
        }}
        ListHeaderComponent={
          <YStack gap={16} paddingHorizontal={4} paddingBottom={14}>
            <XStack alignItems="center" gap={12}>
              <XStack
                width={38}
                height={38}
                borderRadius={19}
                alignItems="center"
                justifyContent="center"
                backgroundColor={palette.card}
                borderWidth={StyleSheet.hairlineWidth}
                borderColor={palette.border}
                transition="quickest"
                pressStyle={{ opacity: 0.6, scale: 0.94 }}
                onPress={() => router.back()}>
                <Ionicons name="chevron-back" size={20} color={palette.text} />
              </XStack>
              <YStack flex={1} gap={2}>
                <Text color={palette.text} fontSize={22} fontWeight="800" letterSpacing={0.3}>
                  最近播放
                </Text>
                <Text color={palette.textTertiary} fontSize={12}>
                  {tracks.length ? `本机记录 ${tracks.length} 首` : '播放过的歌曲会记录在这里'}
                </Text>
              </YStack>
              {tracks.length ? (
                <XStack
                  alignItems="center"
                  gap={5}
                  paddingHorizontal={12}
                  paddingVertical={7}
                  borderRadius={999}
                  backgroundColor={palette.cardAlt}
                  transition="quickest"
                  pressStyle={{ opacity: 0.6 }}
                  onPress={confirmClear}>
                  <Ionicons name="trash-outline" size={14} color={palette.textSecondary} />
                  <Text color={palette.textSecondary} fontSize={12.5} fontWeight="600">
                    清空
                  </Text>
                </XStack>
              ) : null}
            </XStack>

            {tracks.length ? (
              <XStack
                alignSelf="flex-start"
                alignItems="center"
                gap={7}
                height={44}
                paddingHorizontal={22}
                borderRadius={22}
                backgroundColor={palette.accent}
                transition="quickest"
                pressStyle={{ opacity: 0.85, scale: 0.97 }}
                onPress={() => playFrom(0)}>
                <Ionicons name="play" size={16} color={palette.onAccent} />
                <Text color={palette.onAccent} fontSize={14.5} fontWeight="700">
                  播放全部
                </Text>
              </XStack>
            ) : null}
          </YStack>
        }
        ListEmptyComponent={
          loading ? (
            <YStack alignItems="center" paddingVertical={70}>
              <Spinner size="large" color={palette.accent} />
            </YStack>
          ) : (
            <YStack alignItems="center" paddingVertical={60} gap={8}>
              <Ionicons name="time-outline" size={34} color={palette.textTertiary} />
              <Text color={palette.textTertiary} fontSize={13}>
                还没有播放记录
              </Text>
            </YStack>
          )
        }
        renderItem={({ item, index }) => (
          <SongListItem
            track={item}
            rank={index + 1}
            active={item.hash === activeHash}
            onPress={() => playFrom(index)}
            onMore={() => setActionTrack(item)}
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

      <RNView
        pointerEvents="box-none"
        style={[styles.miniDock, { bottom: Math.max(insets.bottom, 12) }]}>
        <RNView pointerEvents="box-none" style={styles.miniDockInner}>
          <MiniPlayer />
        </RNView>
      </RNView>
    </View>
  );
}

const styles = StyleSheet.create({
  miniDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  miniDockInner: {
    width: '100%',
    maxWidth: 680,
  },
});
