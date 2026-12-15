import { useLocalSearchParams, useRouter } from 'expo-router';
import { startTransition, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal, StyleSheet, View as RNView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Input,
  Sheet,
  SizableText,
  Spinner,
  TextArea,
  View,
  XStack,
  YStack,
} from 'tamagui';

import { BackButton, FloatingPlayer, HeroBanner, MediaListItem } from '@/components/sleek';
import { showToast } from '@/components/ui/toast';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { libraryActions, useLibrary } from '@/features/library/store';
import { fetchPlaylistTracks, type PlaylistInfo } from '@/features/playlist/playlist-api';
import { playCollection } from '@/features/player/play-collection';
import { useHasTrack, usePlayer } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import { MoreVertical as MoreVerticalIcon } from '@/icons';

type ScreenState = {
  info: PlaylistInfo | null;
  tracks: PlayerTrack[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
};

const FLOATING_PLAYER_HEIGHT = 76;

export default function PlaylistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const { track } = usePlayer();
  const params = useLocalSearchParams<{ id: string; name?: string; cover?: string }>();
  const playlistId = typeof params.id === 'string' ? params.id : '';
  const requestIdRef = useRef(0);

  const [state, setState] = useState<ScreenState>({
    info: null,
    tracks: [],
    page: 0,
    hasMore: true,
    loading: true,
    loadingMore: false,
    error: '',
  });
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [nameText, setNameText] = useState('');
  const [introText, setIntroText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  const library = useLibrary();
  // 自己的歌单(含"我喜欢")才允许移除歌曲;listid 是写操作专用 ID
  const ownPlaylist = library.playlists.find((item) => item.gid === playlistId && item.isMine);
  // 歌单级操作(改名/删除/取消收藏)需要 listid、type 与 total_ver
  const libraryPlaylist = library.playlists.find((item) => item.gid === playlistId);
  const canRename = Boolean(libraryPlaylist?.isMine) && !libraryPlaylist?.isLike;
  const canDelete = Boolean(libraryPlaylist) && !libraryPlaylist?.isLike;

  useEffect(() => {
    void libraryActions.ensure().catch(() => undefined);
  }, []);

  function handleTrackRemoved(removed: PlayerTrack) {
    setState((current) => ({
      ...current,
      tracks: current.tracks.filter((item) =>
        removed.fileid ? item.fileid !== removed.fileid : item.hash !== removed.hash
      ),
      info: current.info
        ? { ...current.info, count: Math.max(0, current.info.count - 1) }
        : current.info,
    }));
  }

  useEffect(() => {
    void loadPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlistId]);

  async function loadPage(page: number) {
    if (!playlistId) {
      return;
    }

    const requestId = ++requestIdRef.current;
    setState((current) => ({
      ...current,
      loading: page === 1,
      loadingMore: page > 1,
      error: '',
    }));

    try {
      const result = await fetchPlaylistTracks(playlistId, page);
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
            info: result.info ?? current.info,
            tracks: merged,
            page,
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
          error: error instanceof Error ? error.message : '歌单加载失败',
        }));
      });
    }
  }

  /** 从第 index 首开始播放整个歌单：先播已加载的，后台补齐剩余分页到队列。 */
  function playFrom(index: number) {
    void playCollection({
      tracks: state.tracks,
      startIndex: index,
      loadedPage: state.page,
      hasMore: state.hasMore,
      loadPage: (page) => fetchPlaylistTracks(playlistId, page),
    });
  }

  async function handleSaveInfo() {
    if (!libraryPlaylist) {
      return;
    }

    const name = nameText.trim();
    if (!name) {
      showToast('歌单名称不能为空');
      return;
    }

    setSavingInfo(true);
    try {
      await libraryActions.updatePlaylistInfo(libraryPlaylist, {
        name,
        intro: introText.trim(),
        tags: tagsText.trim(),
      });
      setState((current) =>
        current.info ? { ...current, info: { ...current.info, name } } : current
      );
      setEditorOpen(false);
      showToast('已保存');
    } catch (error) {
      showToast(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSavingInfo(false);
    }
  }

  function confirmDelete() {
    if (!libraryPlaylist) {
      return;
    }

    const target = libraryPlaylist;
    const deleting = target.isMine;
    setMenuOpen(false);
    Alert.alert(
      deleting ? '删除歌单' : '取消收藏',
      deleting
        ? `「${target.name}」将被删除，此操作不可撤销。`
        : `将「${target.name}」从收藏中移除。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: deleting ? '删除' : '取消收藏',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await libraryActions.deletePlaylist(target);
                showToast(deleting ? '歌单已删除' : '已取消收藏');
                router.back();
              } catch (error) {
                showToast(error instanceof Error ? error.message : '操作失败');
              }
            })();
          },
        },
      ]
    );
  }

  const fallbackName = typeof params.name === 'string' ? params.name : '';
  const fallbackCover = typeof params.cover === 'string' && params.cover ? params.cover : null;
  const title = state.info?.name || fallbackName || '歌单';
  const coverUrl = state.info?.coverUrl ?? fallbackCover;
  const activeHash = track?.hash;

  return (
    <View flex={1} bg="background">
      <FlatList
        data={state.tracks}
        keyExtractor={(item, index) => `${item.hash}-${index}`}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (state.hasMore && !state.loading && !state.loadingMore) {
            void loadPage(state.page + 1);
          }
        }}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + (hasTrack ? FLOATING_PLAYER_HEIGHT + 24 : 24),
        }}
        ListHeaderComponent={
          <YStack px="1">
            <XStack items="center" justify="space-between">
              <BackButton />
              {canRename || canDelete ? (
                <Button
                  icon={<MoreVerticalIcon size={20} color="color" />}
                  size="sm"
                  circular
                  variant="quiet"
                  scale="press:0.9"
                  w={40}
                  h={40}
                  accessibilityLabel="歌单更多操作"
                  onPress={() => setMenuOpen(true)}
                />
              ) : null}
            </XStack>

            <HeroBanner
              title={title}
              subtitle={state.info?.intro ? state.info.intro.replace(/\s+/g, ' ') : undefined}
              image={coverUrl}
              showImage={Boolean(coverUrl)}
              onPlay={state.tracks.length ? () => playFrom(0) : undefined}>
              {state.info?.count ? (
                <SizableText color="color-9" fontSize={12}>
                  共 {state.info.count} 首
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
                onPress={() => void loadPage(1)}>
                重试
              </Button>
            </YStack>
          ) : (
            <YStack items="center" py="10">
              <SizableText color="color-9" fontSize={13}>
                这个歌单还没有歌曲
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
            trackNumber={index + 1}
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
        removal={
          ownPlaylist
            ? { listid: ownPlaylist.listid, onRemoved: handleTrackRemoved }
            : undefined
        }
      />

      <Sheet
        modal
        open={menuOpen}
        onOpenChange={setMenuOpen}
        snapPoints={[35]}
        dismissOnSnapToBottom
        transition="medium"
        zIndex={100000}>
        <Sheet.Overlay transition="lazy" bg="shadow-6" opacity="enter:0 exit:0" />
        <Sheet.Container flex={1} p="4" gap="2-5">
          <Sheet.Handle bg="color-7" />
          <Sheet.Background
            borderTopLeftRadius="2xl"
            borderTopRightRadius="2xl"
            borderTopWidth={1}
            borderTopColor="border-color"
          />

          <SizableText color="color-9" fontSize={12} px="2" numberOfLines={1}>
            {title}
          </SizableText>

          {canRename ? (
            <Button
              size="lg"
              justify="flex-start"
              rounded="xl"
              bg="hover:color-3 press:color-4"
              color="color"
              fontWeight="500"
              onPress={() => {
                setMenuOpen(false);
                setNameText(libraryPlaylist?.name ?? title);
                setIntroText(libraryPlaylist?.intro ?? '');
                setTagsText(libraryPlaylist?.tags ?? '');
                setEditorOpen(true);
              }}>
              编辑歌单信息
            </Button>
          ) : null}
          {canDelete ? (
            <Button
              size="lg"
              justify="flex-start"
              rounded="xl"
              bg="hover:color-3 press:color-4"
              color="red-700"
              fontWeight="500"
              onPress={confirmDelete}>
              {libraryPlaylist?.isMine ? '删除歌单' : '取消收藏'}
            </Button>
          ) : null}
        </Sheet.Container>
      </Sheet>

      <Modal
        visible={editorOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditorOpen(false)}>
        <RNView style={styles.modalBackdrop}>
          <YStack style={styles.modalCard} bg="color-2" borderColor="border-color">
            <SizableText color="color" fontSize={16} fontWeight="700">
              编辑歌单信息
            </SizableText>
            <Input
              value={nameText}
              onChangeText={setNameText}
              autoFocus
              maxLength={40}
              placeholder="歌单名称"
              placeholderTextColor="placeholder-color"
              bg="color-3"
              color="color"
              rounded="xl"
              h={46}
            />
            <TextArea
              value={introText}
              onChangeText={setIntroText}
              maxLength={200}
              placeholder="简介（可留空）"
              placeholderTextColor="placeholder-color"
              bg="color-3"
              color="color"
              rounded="xl"
              h={76}
              verticalAlign="top"
            />
            <Input
              value={tagsText}
              onChangeText={setTagsText}
              maxLength={60}
              placeholder="标签，用逗号分隔（可留空）"
              placeholderTextColor="placeholder-color"
              bg="color-3"
              color="color"
              rounded="xl"
              h={46}
            />
            <XStack items="center" justify="flex-end" gap="3">
              <Button
                size="sm"
                variant="quiet"
                color="color-10"
                fontWeight="600"
                onPress={() => setEditorOpen(false)}>
                取消
              </Button>
              <Button
                size="sm"
                bg="accent-background"
                color="white"
                rounded="full"
                px="4"
                fontWeight="700"
                disabled={savingInfo}
                onPress={() => void handleSaveInfo()}>
                {savingInfo ? '保存中…' : '保存'}
              </Button>
            </XStack>
          </YStack>
        </RNView>
      </Modal>

      {hasTrack ? (
        <YStack position="absolute" left={0} right={0} bottom={insets.bottom + 8}>
          <FloatingPlayer />
        </YStack>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(8, 8, 14, 0.45)',
    paddingHorizontal: 28,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    gap: 14,
  },
});
