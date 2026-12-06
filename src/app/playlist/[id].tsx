import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { startTransition, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal, StyleSheet, TextInput, View as RNView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, Spinner, Text, View, XStack, YStack } from 'tamagui';

import { Artwork } from '@/components/ui/artwork';
import { MiniPlayer, MINI_PLAYER_HEIGHT } from '@/components/ui/mini-player';
import { SongListItem } from '@/components/ui/song-list-item';
import { showToast } from '@/components/ui/toast';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { MaxContentWidth } from '@/constants/theme';
import { libraryActions, useLibrary } from '@/features/library/store';
import { fetchPlaylistTracks, type PlaylistInfo } from '@/features/playlist/playlist-api';
import { playCollection } from '@/features/player/play-collection';
import { useHasTrack, usePlayer } from '@/features/player/store';
import { useIsDark, usePalette } from '@/hooks/use-palette';
import type { PlayerTrack } from '@/features/player/types';

type ScreenState = {
  info: PlaylistInfo | null;
  tracks: PlayerTrack[];
  page: number;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string;
};

export default function PlaylistScreen() {
  const palette = usePalette();
  const isDark = useIsDark();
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
  const listBottomInset = insets.bottom + (hasTrack ? MINI_PLAYER_HEIGHT + 26 : 16) + 16;

  return (
    <View flex={1} backgroundColor={palette.background}>
      <LinearGradient
        colors={[isDark ? 'rgba(255, 126, 182, 0.16)' : 'rgba(255, 92, 158, 0.14)', 'transparent']}
        style={styles.headerGlow}
      />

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
          alignSelf: 'center',
          width: '100%',
          maxWidth: MaxContentWidth,
          paddingHorizontal: 12,
          paddingTop: insets.top + 8,
          paddingBottom: listBottomInset,
        }}
        ListHeaderComponent={
          <YStack gap={18} paddingHorizontal={4} paddingBottom={16}>
            <XStack alignItems="center" justifyContent="space-between">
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
              {canRename || canDelete ? (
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
                  accessibilityLabel="歌单更多操作"
                  onPress={() => setMenuOpen(true)}>
                  <Ionicons name="ellipsis-horizontal" size={19} color={palette.text} />
                </XStack>
              ) : null}
            </XStack>

            <XStack gap={16} alignItems="center">
              <Artwork uri={coverUrl} size={112} radius={20} />
              <YStack flex={1} gap={7}>
                <Text color={palette.text} fontSize={20} fontWeight="800" numberOfLines={2}>
                  {title}
                </Text>
                {state.info?.intro ? (
                  <Text color={palette.textTertiary} fontSize={12.5} lineHeight={18} numberOfLines={2}>
                    {state.info.intro.replace(/\s+/g, ' ')}
                  </Text>
                ) : null}
                <Text color={palette.textTertiary} fontSize={12}>
                  {state.info?.count ? `共 ${state.info.count} 首` : ''}
                </Text>
              </YStack>
            </XStack>

            {state.tracks.length ? (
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
          state.loading ? (
            <YStack alignItems="center" paddingVertical={70}>
              <Spinner size="large" color={palette.accent} />
            </YStack>
          ) : state.error ? (
            <YStack alignItems="center" paddingVertical={60} gap={12} paddingHorizontal={28}>
              <Ionicons name="cloud-offline-outline" size={36} color={palette.textTertiary} />
              <Text color={palette.textTertiary} fontSize={13} textAlign="center">
                {state.error}
              </Text>
              <Text
                color={palette.accent}
                fontSize={14}
                fontWeight="600"
                pressStyle={{ opacity: 0.6 }}
                onPress={() => void loadPage(1)}
                suppressHighlighting>
                重试
              </Text>
            </YStack>
          ) : (
            <YStack alignItems="center" paddingVertical={60} gap={8}>
              <Ionicons name="musical-note" size={34} color={palette.textTertiary} />
              <Text color={palette.textTertiary} fontSize={13}>
                这个歌单还没有歌曲
              </Text>
            </YStack>
          )
        }
        ListFooterComponent={
          state.loadingMore ? (
            <XStack justifyContent="center" paddingVertical={16}>
              <Spinner color={palette.accent} />
            </XStack>
          ) : null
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
        removal={
          ownPlaylist
            ? { listid: ownPlaylist.listid, onRemoved: handleTrackRemoved }
            : undefined
        }
      />

      <Sheet
        modal={false}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        snapPointsMode="fit"
        dismissOnSnapToBottom
        transition="medium"
        zIndex={100000}>
        <Sheet.Overlay
          transition="quick"
          backgroundColor="rgba(8, 8, 14, 0.42)"
          enterStyle={{ opacity: 0 }}
          exitStyle={{ opacity: 0 }}
        />
        <Sheet.Handle backgroundColor={palette.cardAlt} width={40} alignSelf="center" />
        <Sheet.Frame
          backgroundColor={palette.card}
          borderTopLeftRadius={26}
          borderTopRightRadius={26}
          paddingTop="$3"
          paddingBottom={Math.max(insets.bottom, 16) + 6}>
          <YStack paddingHorizontal={16} gap={4}>
            <Text
              color={palette.textTertiary}
              fontSize={12}
              paddingBottom={4}
              paddingHorizontal={12}
              numberOfLines={1}>
              {title}
            </Text>
            {canRename ? (
              <XStack
                height={52}
                alignItems="center"
                gap={12}
                borderRadius={14}
                paddingHorizontal={12}
                transition="quickest"
                pressStyle={{ opacity: 0.6 }}
                onPress={() => {
                  setMenuOpen(false);
                  setNameText(libraryPlaylist?.name ?? title);
                  setIntroText(libraryPlaylist?.intro ?? '');
                  setTagsText(libraryPlaylist?.tags ?? '');
                  setEditorOpen(true);
                }}>
                <Ionicons name="create-outline" size={19} color={palette.text} />
                <Text color={palette.text} fontSize={15} fontWeight="500">
                  编辑歌单信息
                </Text>
              </XStack>
            ) : null}
            {canDelete ? (
              <XStack
                height={52}
                alignItems="center"
                gap={12}
                borderRadius={14}
                paddingHorizontal={12}
                transition="quickest"
                pressStyle={{ opacity: 0.6 }}
                onPress={confirmDelete}>
                <Ionicons name="trash-outline" size={19} color={palette.danger} />
                <Text color={palette.danger} fontSize={15} fontWeight="500">
                  {libraryPlaylist?.isMine ? '删除歌单' : '取消收藏'}
                </Text>
              </XStack>
            ) : null}
          </YStack>
        </Sheet.Frame>
      </Sheet>

      <Modal
        visible={editorOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditorOpen(false)}>
        <RNView style={styles.modalBackdrop}>
          <YStack
            style={styles.modalCard}
            backgroundColor={palette.card}
            borderColor={palette.border}>
            <Text color={palette.text} fontSize={16} fontWeight="700">
              编辑歌单信息
            </Text>
            <TextInput
              value={nameText}
              onChangeText={setNameText}
              autoFocus
              maxLength={40}
              placeholder="歌单名称"
              placeholderTextColor={palette.textTertiary}
              style={[styles.modalInput, { color: palette.text, backgroundColor: palette.cardAlt }]}
            />
            <TextInput
              value={introText}
              onChangeText={setIntroText}
              maxLength={200}
              multiline
              placeholder="简介（可留空）"
              placeholderTextColor={palette.textTertiary}
              style={[
                styles.modalInput,
                styles.modalInputMulti,
                { color: palette.text, backgroundColor: palette.cardAlt },
              ]}
            />
            <TextInput
              value={tagsText}
              onChangeText={setTagsText}
              maxLength={60}
              placeholder="标签，用逗号分隔（可留空）"
              placeholderTextColor={palette.textTertiary}
              style={[styles.modalInput, { color: palette.text, backgroundColor: palette.cardAlt }]}
            />
            <XStack alignItems="center" justifyContent="flex-end" gap={18}>
              <Text
                color={palette.textSecondary}
                fontSize={14}
                fontWeight="600"
                pressStyle={{ opacity: 0.6 }}
                onPress={() => setEditorOpen(false)}>
                取消
              </Text>
              <Text
                color={savingInfo ? palette.textTertiary : palette.accent}
                fontSize={14}
                fontWeight="700"
                pressStyle={{ opacity: 0.6 }}
                onPress={() => void handleSaveInfo()}>
                {savingInfo ? '保存中…' : '保存'}
              </Text>
            </XStack>
          </YStack>
        </RNView>
      </Modal>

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
  headerGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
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
  modalInput: {
    height: 46,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  modalInputMulti: {
    height: 76,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
});
