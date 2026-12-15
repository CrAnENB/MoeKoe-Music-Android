import { startTransition, useEffect, useRef, useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { BackButton, FloatingPlayer, HeroBanner, MediaListItem } from '@/components/sleek';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { playCollection } from '@/features/player/play-collection';
import { useHasTrack, usePlayer } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';

type TrackPage = {
  tracks: PlayerTrack[];
  hasMore: boolean;
  total?: number;
};

type TrackCollectionScreenProps = {
  collectionKey: string;
  title: string;
  subtitle?: string;
  coverUrl: string | null;
  circleCover?: boolean;
  showRank?: boolean;
  emptyText: string;
  loadPage: (page: number) => Promise<TrackPage>;
};

type ScreenState = {
  tracks: PlayerTrack[];
  page: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
};

const FLOATING_PLAYER_HEIGHT = 76;

/** 榜单/专辑等“封面 + 分页曲目列表”页面的共享骨架。 */
export function TrackCollectionScreen({
  collectionKey,
  title,
  subtitle,
  coverUrl,
  circleCover = false,
  showRank = false,
  emptyText,
  loadPage,
}: TrackCollectionScreenProps) {
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const { track } = usePlayer();
  const requestIdRef = useRef(0);

  const [state, setState] = useState<ScreenState>({
    tracks: [],
    page: 0,
    total: 0,
    hasMore: true,
    loading: true,
    loadingMore: false,
    error: '',
  });
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void loadTracks(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectionKey]);

  async function loadTracks(page: number) {
    const requestId = ++requestIdRef.current;
    setState((current) => ({
      ...current,
      loading: page === 1,
      loadingMore: page > 1,
      error: '',
    }));

    try {
      const result = await loadPage(page);
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setState((current) => {
          const seen = new Set(current.tracks.map((item) => item.hash));
          const merged =
            page === 1
              ? result.tracks
              : [...current.tracks, ...result.tracks.filter((item) => !seen.has(item.hash))];

          return {
            tracks: merged,
            page,
            total: result.total ?? current.total,
            hasMore: result.hasMore,
            loading: false,
            loadingMore: false,
            error: '',
          };
        });
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setState((current) => ({
          ...current,
          loading: false,
          loadingMore: false,
          hasMore: page === 1 ? current.hasMore : false,
          error: error instanceof Error ? error.message : '内容加载失败',
        }));
      });
    }
  }

  /** 下拉刷新:重置到第 1 页并替换列表。 */
  async function handleRefresh() {
    setRefreshing(true);
    try {
      await loadTracks(1);
    } finally {
      setRefreshing(false);
    }
  }

  const activeHash = track?.hash;
  const countText =
    state.total > 0 ? `共 ${state.total} 首` : state.tracks.length ? `${state.tracks.length} 首` : '';

  /** 从第 index 首开始播放整个集合：先播已加载的，后台补齐剩余分页到队列。 */
  function playFrom(index: number) {
    void playCollection({
      tracks: state.tracks,
      startIndex: index,
      loadedPage: state.page,
      hasMore: state.hasMore,
      loadPage,
    });
  }

  return (
    <View flex={1} bg="background">
      <FlatList
        data={state.tracks}
        keyExtractor={(item, index) => `${item.hash}-${index}`}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (state.hasMore && !state.loading && !state.loadingMore) {
            void loadTracks(state.page + 1);
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#3690F7"
            colors={['#3690F7']}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + (hasTrack ? FLOATING_PLAYER_HEIGHT + 24 : 24),
        }}
        ListHeaderComponent={
          <YStack px="1">
            <BackButton />
            <HeroBanner
              title={title}
              subtitle={subtitle}
              image={coverUrl}
              circle={circleCover}
              showImage={Boolean(coverUrl)}
              onPlay={state.tracks.length ? () => playFrom(0) : undefined}
              onAddToQueue={
                state.tracks.length
                  ? () => {
                      void playCollection({
                        tracks: state.tracks,
                        startIndex: -1,
                        loadedPage: state.page,
                        hasMore: state.hasMore,
                        loadPage,
                      });
                    }
                  : undefined
              }>
              {countText ? (
                <SizableText color="color-9" fontSize={12}>
                  {countText}
                </SizableText>
              ) : null}
            </HeroBanner>
          </YStack>
        }
        ListEmptyComponent={
          state.loading ? (
            <YStack items="center" py="10">
              <Spinner size="large" color="accent-background" />
            </YStack>
          ) : state.error ? (
            <YStack items="center" py="10" gap="3" px="5">
              <SizableText color="color-9" fontSize={13} text="center">
                {state.error}
              </SizableText>
              <Button
                size="sm"
                rounded="full"
                px="4"
                bg="color-3"
                color="accent-background"
                fontWeight="600"
                scale="press:0.96"
                onPress={() => void loadTracks(1)}>
                重试
              </Button>
            </YStack>
          ) : (
            <YStack items="center" py="10">
              <SizableText color="color-9" fontSize={13}>
                {emptyText}
              </SizableText>
            </YStack>
          )
        }
        ListFooterComponent={
          state.loadingMore ? (
            <XStack justify="center" py="4">
              <Spinner color="accent-background" />
            </XStack>
          ) : null
        }
        renderItem={({ item, index }) => (
          <MediaListItem
            title={item.title}
            subtitle={item.artist || '未知歌手'}
            image={item.coverUrl}
            durationMs={item.durationMs}
            trackNumber={showRank ? index + 1 : undefined}
            onPress={() => playFrom(index)}
            onPressMore={() => setActionTrack(item)}
            active={item.hash === activeHash}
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
