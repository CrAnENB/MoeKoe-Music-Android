import { startTransition, useEffect, useRef, useState } from 'react';
import { FlatList, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, H1, ScrollView, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { MediaCard, MediaListItem } from '@/components/sleek';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import {
  fetchCategoryPlaylists,
  fetchNewAlbums,
  fetchNewSongs,
  fetchPlaylistCategories,
  fetchRankGroups,
  type AlbumRegion,
  type DiscoverAlbum,
  type DiscoverCategory,
  type DiscoverPlaylist,
  type RankGroup,
} from '@/features/discover/discover-api';
import { playCollection } from '@/features/player/play-collection';
import type { PlayerTrack } from '@/features/player/types';
import { Play as PlayIcon } from '@/icons';

const DISCOVER_TABS = [
  { value: 'playlist', label: '歌单' },
  { value: 'ranking', label: '榜单' },
  { value: 'album', label: '新碟' },
  { value: 'song', label: '新歌' },
] as const;

type DiscoverTab = (typeof DISCOVER_TABS)[number]['value'];

const ALBUM_REGIONS: { value: AlbumRegion | 'all'; label: string }[] = [
  { value: 'all', label: '推荐' },
  { value: 'chn', label: '华语' },
  { value: 'eur', label: '欧美' },
  { value: 'jpn', label: '日本' },
  { value: 'kor', label: '韩国' },
];

const CARD_WIDTH = 142;
const CARD_GAP = 12;

function useGridColumns() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 720) - 24;
  return Math.max(2, Math.min(4, Math.floor((contentWidth + CARD_GAP) / (CARD_WIDTH + CARD_GAP))));
}

function PaneStatus({
  loading,
  error,
  emptyText,
  onRetry,
}: {
  loading: boolean;
  error: string;
  emptyText: string;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <YStack items="center" py="10">
        <Spinner size="large" color="accent-background" />
      </YStack>
    );
  }

  if (error) {
    return (
      <YStack items="center" py="10" gap="3" px="5">
        <SizableText color="color-9" fontSize={13} text="center">
          {error}
        </SizableText>
        <Button
          size="sm"
          rounded="full"
          px="4"
          bg="color-3"
          color="accent-background"
          fontWeight="600"
          scale="press:0.96"
          onPress={onRetry}>
          重试
        </Button>
      </YStack>
    );
  }

  return (
    <YStack items="center" py="10">
      <SizableText color="color-9" fontSize={13}>
        {emptyText}
      </SizableText>
    </YStack>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      size="sm"
      rounded="full"
      h={32}
      px="3"
      bg={active ? 'accent-background' : 'color-3'}
      borderColor={active ? 'accent-background' : 'border-color'}
      borderWidth={1}
      scale="press:0.97"
      onPress={onPress}>
      <SizableText size="1" fontWeight={active ? '700' : '500'} color={active ? 'white' : 'color-9'}>
        {label}
      </SizableText>
    </Button>
  );
}

function PlayAllButton({ onPress }: { onPress: () => void }) {
  return (
    <Button
      size="sm"
      color="accent-background"
      fontSize={13}
      fontWeight="600"
      opacity="hover:0.85 press:0.75"
      scale="press:0.96"
      variant="quiet"
      px="2"
      h={28}
      icon={<PlayIcon size={13} color="accent-background" fill="accent-background" />}
      onPress={onPress}>
      播放全部
    </Button>
  );
}

/* ---------------- 歌单 ---------------- */

function PlaylistPane() {
  const columns = useGridColumns();
  const requestIdRef = useRef(0);

  const [categories, setCategories] = useState<DiscoverCategory[]>([]);
  const [mainTag, setMainTag] = useState(0);
  const [sonTag, setSonTag] = useState<number | null>(null);
  const [playlists, setPlaylists] = useState<DiscoverPlaylist[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const activeTag = sonTag ?? mainTag;
  const activeMain = categories.find((item) => item.tagId === mainTag);

  useEffect(() => {
    fetchPlaylistCategories()
      .then((items) => startTransition(() => setCategories(items)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    void loadPage(activeTag, 1);
  }, [activeTag]);

  async function loadPage(tagId: number, nextPage: number) {
    const requestId = ++requestIdRef.current;
    if (nextPage === 1) {
      setLoading(true);
      setError('');
    } else {
      setLoadingMore(true);
    }

    try {
      const result = await fetchCategoryPlaylists(tagId, nextPage);
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setPlaylists((current) => {
          if (nextPage === 1) {
            return result.playlists;
          }

          const seen = new Set(current.map((item) => item.id));
          return [...current, ...result.playlists.filter((item) => !seen.has(item.id))];
        });
        setPage(nextPage);
        setHasMore(result.hasMore);
        setLoading(false);
        setLoadingMore(false);
      });
    } catch (caught) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setLoading(false);
        setLoadingMore(false);
        if (nextPage === 1) {
          setPlaylists([]);
          setError(caught instanceof Error ? caught.message : '歌单加载失败');
        } else {
          setHasMore(false);
        }
      });
    }
  }

  return (
    <FlatList
      data={loading || error ? [] : playlists}
      keyExtractor={(item) => item.id}
      numColumns={columns}
      key={`columns-${columns}`}
      showsVerticalScrollIndicator={false}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (hasMore && !loading && !loadingMore) {
          void loadPage(activeTag, page + 1);
        }
      }}
      columnWrapperStyle={{ gap: CARD_GAP, justifyContent: 'center' }}
      contentContainerStyle={{ gap: 16, paddingBottom: 24, paddingHorizontal: 12 }}
      ListHeaderComponent={
        <YStack gap="2">
          {categories.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <XStack gap="2" px="1">
                {categories.map((item) => (
                  <Chip
                    key={item.tagId}
                    label={item.name}
                    active={item.tagId === mainTag}
                    onPress={() => {
                      setMainTag(item.tagId);
                      // 父分类本身查不到歌单，切换后默认选中第一个子分类
                      setSonTag(item.sons.length ? item.sons[0].tagId : null);
                    }}
                  />
                ))}
              </XStack>
            </ScrollView>
          ) : null}
          {activeMain && activeMain.sons.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <XStack gap="2" px="1">
                {activeMain.sons.map((son) => (
                  <Chip
                    key={son.tagId}
                    label={son.name}
                    active={son.tagId === sonTag}
                    onPress={() => setSonTag(son.tagId)}
                  />
                ))}
              </XStack>
            </ScrollView>
          ) : null}
        </YStack>
      }
      ListEmptyComponent={
        <PaneStatus
          loading={loading}
          error={error}
          emptyText="这个分类暂时没有歌单"
          onRetry={() => void loadPage(activeTag, 1)}
        />
      }
      ListFooterComponent={
        loadingMore ? (
          <XStack justify="center" py="4">
            <Spinner color="accent-background" />
          </XStack>
        ) : null
      }
      renderItem={({ item }) => (
        <MediaCard
          title={item.title}
          subtitle={item.playCountText}
          image={item.coverUrl}
          href={`/playlist/${encodeURIComponent(item.id)}?name=${encodeURIComponent(
            item.title
          )}&cover=${encodeURIComponent(item.coverUrl ?? '')}`}
        />
      )}
    />
  );
}

/* ---------------- 榜单 ---------------- */

function RankingPane() {
  const [ranks, setRanks] = useState<RankGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const items = await fetchRankGroups();
      startTransition(() => {
        setRanks(items);
        setLoading(false);
      });
    } catch (caught) {
      startTransition(() => {
        setLoading(false);
        setError(caught instanceof Error ? caught.message : '榜单加载失败');
      });
    }
  }

  return (
    <FlatList
      data={loading || error ? [] : ranks}
      keyExtractor={(item) => item.id}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 12 }}
      ListEmptyComponent={
        <PaneStatus
          loading={loading}
          error={error}
          emptyText="暂时没有可用的榜单"
          onRetry={() => void load()}
        />
      }
      renderItem={({ item }) => (
        <MediaListItem
          title={item.name}
          subtitle={item.intro}
          image={item.coverUrl}
          href={`/rank/${encodeURIComponent(item.id)}?name=${encodeURIComponent(
            item.name
          )}&cover=${encodeURIComponent(item.coverUrl ?? '')}`}
        />
      )}
    />
  );
}

/* ---------------- 新碟 ---------------- */

function AlbumPane() {
  const columns = useGridColumns();
  const [albums, setAlbums] = useState<DiscoverAlbum[]>([]);
  const [region, setRegion] = useState<AlbumRegion | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');

    try {
      const items = await fetchNewAlbums();
      startTransition(() => {
        setAlbums(items);
        setLoading(false);
      });
    } catch (caught) {
      startTransition(() => {
        setLoading(false);
        setError(caught instanceof Error ? caught.message : '新碟加载失败');
      });
    }
  }

  const visible = region === 'all' ? albums : albums.filter((item) => item.region === region);

  return (
    <FlatList
      data={loading || error ? [] : visible}
      keyExtractor={(item) => `${item.region}-${item.id}`}
      numColumns={columns}
      key={`columns-${columns}`}
      showsVerticalScrollIndicator={false}
      columnWrapperStyle={{ gap: CARD_GAP, justifyContent: 'center' }}
      contentContainerStyle={{ gap: 16, paddingBottom: 24, paddingHorizontal: 12 }}
      ListHeaderComponent={
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <XStack gap="2" px="1">
            {ALBUM_REGIONS.map((item) => (
              <Chip
                key={item.value}
                label={item.label}
                active={item.value === region}
                onPress={() => setRegion(item.value)}
              />
            ))}
          </XStack>
        </ScrollView>
      }
      ListEmptyComponent={
        <PaneStatus
          loading={loading}
          error={error}
          emptyText="这个地区暂时没有新专辑"
          onRetry={() => void load()}
        />
      }
      renderItem={({ item }) => (
        <MediaCard
          title={item.name}
          subtitle={item.artist}
          image={item.coverUrl}
          href={`/album/${encodeURIComponent(item.id)}?name=${encodeURIComponent(
            item.name
          )}&cover=${encodeURIComponent(item.coverUrl ?? '')}&artist=${encodeURIComponent(
            item.artist
          )}&date=${encodeURIComponent(item.publishDate)}`}
        />
      )}
    />
  );
}

/* ---------------- 新歌 ---------------- */

function NewSongPane() {
  const requestIdRef = useRef(0);
  const [tracks, setTracks] = useState<PlayerTrack[]>([]);
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    void loadPage(1);
  }, []);

  async function loadPage(nextPage: number) {
    const requestId = ++requestIdRef.current;
    if (nextPage === 1) {
      setLoading(true);
      setError('');
    } else {
      setLoadingMore(true);
    }

    try {
      const result = await fetchNewSongs(nextPage);
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setTracks((current) => {
          if (nextPage === 1) {
            return result.tracks;
          }

          const seen = new Set(current.map((item) => item.hash));
          return [...current, ...result.tracks.filter((item) => !seen.has(item.hash))];
        });
        setPage(nextPage);
        setHasMore(result.hasMore);
        setLoading(false);
        setLoadingMore(false);
      });
    } catch (caught) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setLoading(false);
        setLoadingMore(false);
        if (nextPage === 1) {
          setError(caught instanceof Error ? caught.message : '新歌加载失败');
        } else {
          setHasMore(false);
        }
      });
    }
  }

  /** 从第 index 首开始播放整个新歌列表：先播已加载的，后台补齐剩余分页。 */
  function playFrom(index: number) {
    void playCollection({
      tracks,
      startIndex: index,
      loadedPage: page,
      hasMore,
      loadPage: fetchNewSongs,
    });
  }

  return (
    <>
      <FlatList
        data={loading || error ? [] : tracks}
        keyExtractor={(item, index) => `${item.hash}-${index}`}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (hasMore && !loading && !loadingMore) {
            void loadPage(page + 1);
          }
        }}
        contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 12 }}
        ListHeaderComponent={
          tracks.length ? (
            <XStack px="2" pb="2">
              <PlayAllButton onPress={() => playFrom(0)} />
            </XStack>
          ) : null
        }
        ListEmptyComponent={
          <PaneStatus
            loading={loading}
            error={error}
            emptyText="暂时没有新歌"
            onRetry={() => void loadPage(1)}
          />
        }
        ListFooterComponent={
          loadingMore ? (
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
    </>
  );
}

/* ---------------- 页面 ---------------- */

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<DiscoverTab>('playlist');
  const [mounted, setMounted] = useState<DiscoverTab[]>(['playlist']);

  function switchTab(next: DiscoverTab) {
    setTab(next);
    setMounted((current) => (current.includes(next) ? current : [...current, next]));
  }

  return (
    <View flex={1} bg="background">
      <YStack flex={1} pt={insets.top + 8} gap="3">
        <YStack px="4" gap="3">
          <H1 fontSize={28} fontWeight="800" letterSpacing={-0.5}>
            发现
          </H1>
          <XStack gap="2">
            {DISCOVER_TABS.map((item) => (
              <Chip
                key={item.value}
                label={item.label}
                active={item.value === tab}
                onPress={() => switchTab(item.value)}
              />
            ))}
          </XStack>
        </YStack>

        {mounted.includes('playlist') ? (
          <View flex={1} display={tab === 'playlist' ? 'flex' : 'none'}>
            <PlaylistPane />
          </View>
        ) : null}
        {mounted.includes('ranking') ? (
          <View flex={1} display={tab === 'ranking' ? 'flex' : 'none'}>
            <RankingPane />
          </View>
        ) : null}
        {mounted.includes('album') ? (
          <View flex={1} display={tab === 'album' ? 'flex' : 'none'}>
            <AlbumPane />
          </View>
        ) : null}
        {mounted.includes('song') ? (
          <View flex={1} display={tab === 'song' ? 'flex' : 'none'}>
            <NewSongPane />
          </View>
        ) : null}
      </YStack>
    </View>
  );
}
