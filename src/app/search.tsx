import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { startTransition, useEffect, useRef, useState } from 'react';
import { FlatList, Keyboard, ScrollView, StyleSheet, TextInput, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { BackButton, FloatingPlayer, MediaCard, MediaListItem } from '@/components/sleek';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { isLoggedIn } from '@/features/account/user-api';
import { playCollection } from '@/features/player/play-collection';
import { playerActions, useHasTrack, usePlayer } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import {
  addSearchHistory,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistory,
} from '@/features/search/history';
import {
  fetchHotKeywords,
  fetchSuggestions,
  searchAlbums,
  searchArtists,
  searchComplex,
  searchMvs,
  searchPlaylists,
  searchSongs,
  type ComplexSearchResult,
  type SearchAlbum,
  type SearchArtist,
  type SearchKeyword,
  type SearchMv,
  type SearchPlaylist,
  type SearchTab,
} from '@/features/search/search-api';
import { usePalette } from '@/hooks/use-palette';
import {
  ArrowRight as ArrowRightIcon,
  ArrowUpRight as ArrowUpRightIcon,
  Clock as ClockIcon,
  CloudOff as CloudOffIcon,
  Flame as FlameIcon,
  Lock as LockIcon,
  Mic as MicIcon,
  Play as PlayIcon,
  Search as SearchIcon,
  X as XIcon,
} from '@/icons';
import { formatClock } from '@/lib/format';

const SEARCH_TABS: { value: SearchTab; label: string }[] = [
  { value: 'complex', label: '综合' },
  { value: 'song', label: '单曲' },
  { value: 'special', label: '歌单' },
  { value: 'album', label: '专辑' },
  { value: 'mv', label: 'MV' },
  { value: 'author', label: '歌手' },
];

/** 各标签的网格列数。 */
const TAB_COLUMNS: Record<SearchTab, number> = {
  complex: 1,
  song: 1,
  special: 2,
  album: 2,
  mv: 2,
  author: 3,
};

const FLOATING_PLAYER_HEIGHT = 76;
const GRID_GAP = 14;

type ListItem = PlayerTrack | SearchPlaylist | SearchAlbum | SearchArtist | SearchMv;

type ResultsState = {
  keyword: string;
  tab: SearchTab;
  items: ListItem[];
  complex: ComplexSearchResult | null;
  page: number;
  total: number;
  hasMore: boolean;
  searching: boolean;
  loadingMore: boolean;
  error: string;
};

const EMPTY_RESULTS: ResultsState = {
  keyword: '',
  tab: 'complex',
  items: [],
  complex: null,
  page: 0,
  total: 0,
  hasMore: false,
  searching: false,
  loadingMore: false,
  error: '',
};

type FetchPage = {
  items: ListItem[];
  total: number;
  hasMore: boolean;
};

async function fetchTabPage(
  tab: Exclude<SearchTab, 'complex'>,
  keyword: string,
  page: number
): Promise<FetchPage> {
  if (tab === 'song') {
    const result = await searchSongs(keyword, page);
    return { items: result.tracks, total: result.total, hasMore: result.hasMore };
  }
  if (tab === 'special') {
    return searchPlaylists(keyword, page);
  }
  if (tab === 'album') {
    return searchAlbums(keyword, page);
  }
  if (tab === 'mv') {
    return searchMvs(keyword, page);
  }
  return searchArtists(keyword, page);
}

function itemKey(item: ListItem): string {
  if ('hash' in item) {
    return item.hash;
  }
  return item.id;
}

/** 联合类型收窄：单曲结果才有 title 字段（MV 是 name/singer）。 */
function isPlayerTrack(item: ListItem): item is PlayerTrack {
  return 'title' in item && 'hash' in item;
}

/** MV 卡片：16:9 封面 + 时长角标 + 标题 + 歌手。 */
function MvCard({ item, width, onPress }: { item: SearchMv; width: number; onPress: () => void }) {
  return (
    <YStack
      w={width}
      gap="1-5"
      cursor="pointer"
      opacity="hover:0.9 press:0.8"
      scale="press:0.98"
      onPress={onPress}>
      <View w={width} aspectRatio={16 / 9} rounded="xl" overflow="hidden" bg="color-3">
        {item.coverUrl ? (
          <Image source={{ uri: item.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : null}
        <View
          position="absolute"
          right={6}
          bottom={6}
          px="1-5"
          py="0-5"
          rounded="sm"
          bg="rgba(0,0,0,0.6)">
          <SizableText color="#FFFFFF" fontSize={10} fontWeight="600">
            {item.durationMs > 0 ? formatClock(item.durationMs) : 'MV'}
          </SizableText>
        </View>
      </View>
      <YStack gap="0-5" px="0-5">
        <SizableText fontSize={12.5} fontWeight="600" numberOfLines={2}>
          {item.name}
        </SizableText>
        <SizableText color="color-9" fontSize={11} numberOfLines={1}>
          {item.singer}
        </SizableText>
      </YStack>
    </YStack>
  );
}

export default function SearchScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const { track } = usePlayer();
  const { width: windowWidth } = useWindowDimensions();
  const inputRef = useRef<TextInput>(null);
  const searchIdRef = useRef(0);
  const suggestSeqRef = useRef(0);
  const params = useLocalSearchParams<{ q?: string }>();
  const initialQuery = typeof params.q === 'string' ? params.q.trim() : '';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>('complex');
  const [hotKeywords, setHotKeywords] = useState<SearchKeyword[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [results, setResults] = useState<ResultsState>(EMPTY_RESULTS);
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);

  useEffect(() => {
    void readSearchHistory()
      .then(setHistory)
      .catch(() => undefined);
  }, []);

  // 识曲等入口带初始关键词跳转进来时，直接执行一次搜索
  useEffect(() => {
    if (initialQuery) {
      void commitSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  useEffect(() => {
    let cancelled = false;
    fetchHotKeywords()
      .then((keywords) => {
        if (!cancelled) {
          setHotKeywords(keywords);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    // 每次输入变化都作废进行中的联想请求，避免旧响应把已清空/已搜索的联想列表又写回来
    const seq = ++suggestSeqRef.current;
    if (!trimmed || trimmed === results.keyword) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      fetchSuggestions(trimmed)
        .then((items) => {
          if (seq !== suggestSeqRef.current) {
            return;
          }
          startTransition(() => setSuggestions(items));
        })
        .catch(() => {});
    }, 280);

    return () => clearTimeout(timer);
  }, [query, results.keyword]);

  async function runSearch(keyword: string, tab: SearchTab) {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return;
    }

    if (!isLoggedIn()) {
      searchIdRef.current += 1;
      setResults({ ...EMPTY_RESULTS, keyword: trimmed, tab });
      return;
    }

    const searchId = ++searchIdRef.current;
    setResults({ ...EMPTY_RESULTS, keyword: trimmed, tab, searching: true });

    try {
      if (tab === 'complex') {
        const complex = await searchComplex(trimmed);
        if (searchId !== searchIdRef.current) {
          return;
        }
        startTransition(() => {
          setResults({
            ...EMPTY_RESULTS,
            keyword: trimmed,
            tab,
            complex,
            searching: false,
          });
        });
        return;
      }

      const page = await fetchTabPage(tab, trimmed, 1);
      if (searchId !== searchIdRef.current) {
        return;
      }

      startTransition(() => {
        setResults({
          ...EMPTY_RESULTS,
          keyword: trimmed,
          tab,
          items: page.items,
          page: 1,
          total: page.total,
          hasMore: page.hasMore,
          searching: false,
        });
      });
    } catch (error) {
      if (searchId !== searchIdRef.current) {
        return;
      }

      startTransition(() => {
        setResults({
          ...EMPTY_RESULTS,
          keyword: trimmed,
          tab,
          error: error instanceof Error ? error.message : '搜索失败，请稍后重试',
        });
      });
    }
  }

  async function commitSearch(keyword: string) {
    const trimmed = keyword.trim();
    if (!trimmed) {
      return;
    }

    Keyboard.dismiss();
    setQuery(trimmed);
    setSuggestions([]);
    // 记录搜索历史（去重置顶），失败不影响搜索本身
    void addSearchHistory(trimmed)
      .then(setHistory)
      .catch(() => undefined);
    await runSearch(trimmed, activeTab);
  }

  function handleRemoveHistory(keyword: string) {
    void removeSearchHistory(keyword)
      .then(setHistory)
      .catch(() => undefined);
  }

  function handleClearHistory() {
    void clearSearchHistory()
      .then(setHistory)
      .catch(() => undefined);
  }

  function changeTab(tab: SearchTab) {
    if (tab === activeTab) {
      return;
    }
    setActiveTab(tab);
    if (results.keyword) {
      void runSearch(results.keyword, tab);
    }
  }

  async function loadMore() {
    if (
      results.tab === 'complex' ||
      !results.hasMore ||
      results.loadingMore ||
      results.searching
    ) {
      return;
    }

    const searchId = searchIdRef.current;
    const { keyword, tab } = results;
    setResults((current) => ({ ...current, loadingMore: true }));

    try {
      const nextPage = results.page + 1;
      const page = await fetchTabPage(tab, keyword, nextPage);
      if (searchId !== searchIdRef.current) {
        return;
      }

      startTransition(() => {
        setResults((current) => {
          const seen = new Set(current.items.map(itemKey));
          const fresh = page.items.filter((item) => !seen.has(itemKey(item)));
          return {
            ...current,
            items: [...current.items, ...fresh],
            page: nextPage,
            hasMore: page.hasMore,
            loadingMore: false,
          };
        });
      });
    } catch {
      if (searchId === searchIdRef.current) {
        // 单次失败允许再次触底重试：只清 loadingMore，不把 hasMore 永久置 false
        setResults((current) => ({ ...current, loadingMore: false }));
      }
    }
  }

  function resetSearch() {
    searchIdRef.current += 1;
    setQuery('');
    setSuggestions([]);
    setResults(EMPTY_RESULTS);
    inputRef.current?.focus();
  }

  /* ---------- 导航 ---------- */

  function openPlaylist(playlist: SearchPlaylist) {
    router.push({
      pathname: '/playlist/[id]',
      params: { id: playlist.id, name: playlist.name, cover: playlist.coverUrl ?? '' },
    });
  }

  function openAlbum(album: SearchAlbum) {
    router.push({
      pathname: '/album/[id]',
      params: {
        id: album.id,
        name: album.name,
        cover: album.coverUrl ?? '',
        artist: album.artist,
        date: album.publishDate,
      },
    });
  }

  function openArtist(artist: SearchArtist) {
    router.push({
      pathname: '/artist/[id]',
      params: { id: artist.id, name: artist.name, avatar: artist.avatarUrl ?? '' },
    });
  }

  function openMv(mv: SearchMv) {
    router.push({
      pathname: '/mv/[hash]',
      params: { hash: mv.hash, title: mv.name },
    });
  }

  const showResults = Boolean(results.keyword) && !suggestions.length;
  const showSuggestions = suggestions.length > 0;
  const activeHash = track?.hash;
  const listBottomInset = insets.bottom + (hasTrack ? FLOATING_PLAYER_HEIGHT + 24 : 16);
  const columns = TAB_COLUMNS[results.tab];
  const contentWidth = Math.min(windowWidth, 800) - 32;
  const gridCardWidth = Math.floor((contentWidth - GRID_GAP * (columns - 1)) / columns);

  const hasComplexContent = Boolean(
    results.complex &&
      (results.complex.artists.length ||
        results.complex.songs.length ||
        results.complex.albums.length ||
        results.complex.playlists.length ||
        results.complex.mvs.length)
  );
  const hasContent = results.tab === 'complex' ? hasComplexContent : results.items.length > 0;

  /** 从第 index 首开始播放整个“单曲”搜索结果：先播已加载的，后台补齐剩余分页。 */
  function playSongsFrom(index: number) {
    if (results.tab !== 'song') {
      return;
    }
    const tracks = results.items.filter(isPlayerTrack);
    void playCollection({
      tracks,
      startIndex: index,
      loadedPage: results.page,
      hasMore: results.hasMore,
      loadPage: async (page) => {
        const result = await searchSongs(results.keyword, page);
        return { tracks: result.tracks, hasMore: result.hasMore };
      },
    });
  }

  /* ---------- 综合页的分区标题 ---------- */

  function RailHeader({
    title,
    total,
    moreTab,
  }: {
    title: string;
    total?: number;
    moreTab?: SearchTab;
  }) {
    return (
      <XStack items="center" justify="space-between" px="1">
        <SizableText fontSize={17} fontWeight="700" letterSpacing={-0.2}>
          {title}
        </SizableText>
        {moreTab ? (
          <XStack
            items="center"
            gap="1"
            cursor="pointer"
            opacity="press:0.6"
            onPress={() => changeTab(moreTab)}>
            <SizableText color="color-9" fontSize={12.5}>
              查看更多{total ? `(${total})` : ''}
            </SizableText>
            <ArrowRightIcon size={13} color="color-9" />
          </XStack>
        ) : null}
      </XStack>
    );
  }

  function renderComplex(complex: ComplexSearchResult) {
    const songs = complex.songs.slice(0, 5);
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={Keyboard.dismiss}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: listBottomInset, gap: 22 }}>
        {complex.artists.length ? (
          <YStack gap="2-5">
            <RailHeader title="歌手" moreTab="author" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}>
              {complex.artists.map((artist) => (
                <MediaCard
                  key={artist.id}
                  title={artist.name}
                  subtitle={[
                    artist.albumCount ? `专辑 ${artist.albumCount}` : '',
                    artist.songCount ? `单曲 ${artist.songCount}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  image={artist.avatarUrl}
                  circle
                  width={104}
                  onPress={() => openArtist(artist)}
                />
              ))}
            </ScrollView>
          </YStack>
        ) : null}

        {songs.length ? (
          <YStack gap="1-5">
            <RailHeader title="单曲" total={complex.songsTotal} moreTab="song" />
            <YStack>
              {songs.map((song, index) => (
                <MediaListItem
                  key={`${song.hash}-${index}`}
                  title={song.title}
                  subtitle={song.artist || '未知歌手'}
                  image={song.coverUrl}
                  durationMs={song.durationMs}
                  active={song.hash === activeHash}
                  onPress={() => void playerActions.playTracks(songs, index)}
                  onPressMore={() => setActionTrack(song)}
                />
              ))}
            </YStack>
          </YStack>
        ) : null}

        {complex.playlists.length ? (
          <YStack gap="2-5">
            <RailHeader title="歌单" total={complex.playlistsTotal} moreTab="special" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}>
              {complex.playlists.map((playlist) => (
                <MediaCard
                  key={playlist.id}
                  title={playlist.name}
                  subtitle={[
                    playlist.creator,
                    playlist.songCount ? `${playlist.songCount} 首` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  image={playlist.coverUrl}
                  width={136}
                  onPress={() => openPlaylist(playlist)}
                />
              ))}
            </ScrollView>
          </YStack>
        ) : null}

        {complex.albums.length ? (
          <YStack gap="2-5">
            <RailHeader title="专辑" total={complex.albumsTotal} moreTab="album" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}>
              {complex.albums.map((album) => (
                <MediaCard
                  key={album.id}
                  title={album.name}
                  subtitle={[album.artist, album.publishDate].filter(Boolean).join(' · ')}
                  image={album.coverUrl}
                  width={136}
                  onPress={() => openAlbum(album)}
                />
              ))}
            </ScrollView>
          </YStack>
        ) : null}

        {complex.mvs.length ? (
          <YStack gap="2-5">
            <RailHeader title="MV" total={complex.mvsTotal} moreTab="mv" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}>
              {complex.mvs.map((mv) => (
                <MvCard key={mv.hash} item={mv} width={210} onPress={() => openMv(mv)} />
              ))}
            </ScrollView>
          </YStack>
        ) : null}
      </ScrollView>
    );
  }

  function renderGridItem(item: ListItem, index: number) {
    if (results.tab === 'song') {
      if (!isPlayerTrack(item)) {
        return null;
      }
      const song = item;
      return (
        <MediaListItem
          title={song.title}
          subtitle={song.artist || '未知歌手'}
          image={song.coverUrl}
          durationMs={song.durationMs}
          active={song.hash === activeHash}
          onPress={() => playSongsFrom(index)}
          onPressMore={() => setActionTrack(song)}
        />
      );
    }
    if (results.tab === 'special') {
      const playlist = item as SearchPlaylist;
      return (
        <MediaCard
          title={playlist.name}
          subtitle={[playlist.creator, playlist.songCount ? `${playlist.songCount} 首` : '']
            .filter(Boolean)
            .join(' · ')}
          image={playlist.coverUrl}
          width={gridCardWidth}
          onPress={() => openPlaylist(playlist)}
        />
      );
    }
    if (results.tab === 'album') {
      const album = item as SearchAlbum;
      return (
        <MediaCard
          title={album.name}
          subtitle={[album.artist, album.publishDate].filter(Boolean).join(' · ')}
          image={album.coverUrl}
          width={gridCardWidth}
          onPress={() => openAlbum(album)}
        />
      );
    }
    if (results.tab === 'mv') {
      const mv = item as SearchMv;
      return <MvCard item={mv} width={gridCardWidth} onPress={() => openMv(mv)} />;
    }
    const artist = item as SearchArtist;
    return (
      <MediaCard
        title={artist.name}
        subtitle={[
          artist.albumCount ? `专辑 ${artist.albumCount}` : '',
          artist.songCount ? `单曲 ${artist.songCount}` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
        image={artist.avatarUrl}
        circle
        width={gridCardWidth}
        onPress={() => openArtist(artist)}
      />
    );
  }

  return (
    <View flex={1} bg="background">
      <YStack self="center" width="100%" maxWidth={800} flex={1} pt={insets.top + 4} gap="3">
        <XStack items="center" gap="2-5" px="3">
          <BackButton />

          <XStack
            flex={1}
            items="center"
            gap="2"
            h={44}
            px="3-5"
            rounded="full"
            bg="color-2">
            <SearchIcon size={17} color="color-9" />
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void commitSearch(query)}
              placeholder="歌曲、歌手、专辑"
              placeholderTextColor={palette.textTertiary}
              returnKeyType="search"
              autoCorrect={false}
              autoFocus={!initialQuery}
              style={[styles.input, { color: palette.text }]}
            />
            {query ? (
              <Button
                size="sm"
                circular
                variant="quiet"
                w={22}
                h={22}
                bg="color-4"
                scale="press:0.9"
                icon={<XIcon size={13} color="color-10" />}
                onPress={resetSearch}
              />
            ) : (
              <Button
                size="sm"
                circular
                variant="quiet"
                w={28}
                h={28}
                scale="press:0.92"
                icon={<MicIcon size={19} color="accent-background" />}
                onPress={() => router.push('/recognize')}
              />
            )}
          </XStack>
        </XStack>

        {showResults ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {SEARCH_TABS.map((tab) => {
              const active = tab.value === activeTab;
              return (
                <XStack
                  key={tab.value}
                  px="3-5"
                  py="1-5"
                  rounded="full"
                  bg={active ? 'accent-background' : 'color-2'}
                  cursor="pointer"
                  opacity="hover:0.9 press:0.7"
                  scale="press:0.97"
                  onPress={() => changeTab(tab.value)}>
                  <SizableText
                    color={active ? 'white' : 'color-10'}
                    fontSize={13}
                    fontWeight={active ? '700' : '500'}>
                    {tab.label}
                  </SizableText>
                </XStack>
              );
            })}
          </ScrollView>
        ) : null}

        {showSuggestions ? (
          <YStack px="4" gap="0-5">
            {suggestions.map((suggestion) => (
              <XStack
                key={suggestion}
                items="center"
                gap="2-5"
                py="3"
                px="2-5"
                rounded="xl"
                bg="hover:color-2 press:color-3"
                cursor="pointer"
                opacity="press:0.6"
                onPress={() => void commitSearch(suggestion)}>
                <SearchIcon size={15} color="color-9" />
                <SizableText flex={1} fontSize={14.5} numberOfLines={1}>
                  {suggestion}
                </SizableText>
                <ArrowUpRightIcon size={15} color="color-9" />
              </XStack>
            ))}
          </YStack>
        ) : showResults ? (
          results.searching ? (
            <YStack flex={1} items="center" justify="center">
              <Spinner size="large" color="accent-background" />
            </YStack>
          ) : results.error ? (
            <YStack flex={1} items="center" justify="center" gap="3-5" px="8">
              <CloudOffIcon size={38} color="color-9" />
              <SizableText color="color-9" fontSize={13.5} text="center">
                {results.error}
              </SizableText>
              <SizableText
                color="accent-background"
                fontSize={14}
                fontWeight="600"
                cursor="pointer"
                opacity="press:0.6"
                onPress={() => void runSearch(results.keyword, results.tab)}
                suppressHighlighting>
                重试
              </SizableText>
            </YStack>
          ) : !hasContent ? (
            isLoggedIn() ? (
              <YStack flex={1} items="center" justify="center" gap="2-5">
                <SearchIcon size={38} color="color-9" />
                <SizableText color="color-9" fontSize={13.5}>
                  没有找到相关内容
                </SizableText>
              </YStack>
            ) : (
              <YStack flex={1} items="center" justify="center" gap="3-5" px="8">
                <LockIcon size={38} color="color-9" />
                <SizableText color="color-9" fontSize={13.5} text="center">
                  酷狗概念版的搜索需要登录后才能获取结果，请先登录
                </SizableText>
                <Button
                  size="sm"
                  rounded="full"
                  px="5"
                  h={40}
                  bg="accent-background"
                  color="white"
                  fontWeight="700"
                  scale="press:0.97"
                  onPress={() => router.push('/login')}>
                  去登录
                </Button>
              </YStack>
            )
          ) : results.tab === 'complex' && results.complex ? (
            renderComplex(results.complex)
          ) : (
            <FlatList
              key={results.tab}
              data={results.items}
              numColumns={columns}
              columnWrapperStyle={columns > 1 ? { gap: GRID_GAP } : undefined}
              keyExtractor={(item, index) => `${itemKey(item)}-${index}`}
              keyboardShouldPersistTaps="handled"
              onScrollBeginDrag={Keyboard.dismiss}
              showsVerticalScrollIndicator={false}
              onEndReachedThreshold={0.4}
              onEndReached={() => void loadMore()}
              contentContainerStyle={{
                paddingHorizontal: 16,
                paddingBottom: listBottomInset,
                gap: columns > 1 ? 18 : 0,
              }}
              ListHeaderComponent={
                <XStack
                  items="center"
                  justify="space-between"
                  px={columns > 1 ? '0' : '1'}
                  pb="2">
                  <SizableText color="color-9" fontSize={12.5}>
                    {results.total > 0 ? `共 ${results.total} 条` : `${results.items.length} 条`}
                  </SizableText>
                  {results.tab === 'song' ? (
                    <XStack
                      items="center"
                      gap="1"
                      cursor="pointer"
                      opacity="press:0.6"
                      onPress={() => playSongsFrom(0)}>
                      <PlayIcon size={15} color="accent-background" />
                      <SizableText color="accent-background" fontSize={13.5} fontWeight="600">
                        播放全部
                      </SizableText>
                    </XStack>
                  ) : null}
                </XStack>
              }
              ListFooterComponent={
                results.loadingMore ? (
                  <XStack justify="center" py="4">
                    <Spinner color="accent-background" />
                  </XStack>
                ) : null
              }
              renderItem={({ item, index }) => renderGridItem(item, index)}
            />
          )
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, gap: 14, paddingBottom: listBottomInset }}>
            {history.length ? (
              <YStack gap="2-5">
                <XStack items="center" justify="space-between">
                  <XStack items="center" gap="1-5">
                    <ClockIcon size={16} color="color-10" />
                    <SizableText fontSize={16} fontWeight="700">
                      最近搜索
                    </SizableText>
                  </XStack>
                  <SizableText
                    color="color-9"
                    fontSize={12}
                    cursor="pointer"
                    opacity="press:0.6"
                    onPress={handleClearHistory}>
                    清空
                  </SizableText>
                </XStack>
                <XStack flexWrap="wrap" gap="2-5">
                  {history.map((keyword) => (
                    <XStack
                      key={keyword}
                      items="center"
                      gap="2"
                      pl="3"
                      pr="2"
                      py="2"
                      rounded="full"
                      bg="color-2"
                      cursor="pointer"
                      opacity="hover:0.9 press:0.65"
                      scale="press:0.97"
                      onPress={() => void commitSearch(keyword)}>
                      <SizableText fontSize={13.5} fontWeight="500">
                        {keyword}
                      </SizableText>
                      <XStack
                        w={18}
                        h={18}
                        items="center"
                        justify="center"
                        cursor="pointer"
                        opacity="press:0.5"
                        onPress={(event) => {
                          event.stopPropagation();
                          handleRemoveHistory(keyword);
                        }}>
                        <XIcon size={13} color="color-9" />
                      </XStack>
                    </XStack>
                  ))}
                </XStack>
              </YStack>
            ) : null}

            {hotKeywords.length ? (
              <YStack gap="2-5">
                <XStack items="center" gap="1-5">
                  <FlameIcon size={16} color="accent-background" />
                  <SizableText fontSize={16} fontWeight="700">
                    热搜榜
                  </SizableText>
                </XStack>
                <XStack flexWrap="wrap" gap="2-5">
                  {hotKeywords.map((item, index) => (
                    <XStack
                      key={item.keyword}
                      items="center"
                      gap="1-5"
                      px="3"
                      py="2"
                      rounded="full"
                      bg="color-2"
                      cursor="pointer"
                      opacity="hover:0.9 press:0.65"
                      scale="press:0.97"
                      onPress={() => void commitSearch(item.keyword)}>
                      <SizableText
                        color={index < 3 ? 'accent-background' : 'color-9'}
                        fontSize={12.5}
                        fontWeight="800">
                        {index + 1}
                      </SizableText>
                      <SizableText fontSize={13.5} fontWeight="500">
                        {item.keyword}
                      </SizableText>
                    </XStack>
                  ))}
                </XStack>
              </YStack>
            ) : null}
          </ScrollView>
        )}
      </YStack>

      {hasTrack ? (
        <YStack position="absolute" left={0} right={0} bottom={insets.bottom + 8}>
          <FloatingPlayer />
        </YStack>
      ) : null}

      <TrackActionsSheet
        open={Boolean(actionTrack)}
        onOpenChange={(open) => {
          if (!open) {
            setActionTrack(null);
          }
        }}
        track={actionTrack}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    fontWeight: '500',
    paddingTop: 2,
    paddingBottom: 0,
    textAlignVertical: 'center',
  },
});
