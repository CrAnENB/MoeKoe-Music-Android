import { useEffect, useState } from 'react';
import { Modal, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, SizableText, Spinner, XStack, YStack } from 'tamagui';

import { Artwork } from '@/components/ui/artwork';
import { showToast } from '@/components/ui/toast';
import { isLoggedIn } from '@/features/account/user-api';
import { libraryActions, useIsLiked, useLibrary, type LibraryPlaylist } from '@/features/library/store';
import { playerActions } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import {
  Heart as HeartIcon,
  ListPlus as ListPlusIcon,
  Share2 as ShareIcon,
  SkipForward as SkipForwardIcon,
  Trash2 as TrashIcon,
} from '@/icons';
import { shareTrack } from '@/lib/share';
import { usePalette } from '@/hooks/use-palette';

type SheetBaseProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ActionRow({
  icon,
  label,
  danger = false,
  active = false,
  busy = false,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  active?: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  const color = danger ? palette.danger : active ? 'accent-background' : 'color';

  return (
    <XStack
      items="center"
      gap="3-5"
      py="3"
      px="3-5"
      rounded="xl"
      bg="hover:color-3 press:color-4"
      cursor="pointer"
      opacity={`${busy ? 0.55 : 1} press:0.6`}
      onPress={busy ? undefined : onPress}>
      <XStack w={26} items="center" justify="center">
        {busy ? <Spinner size="small" color="accent-background" /> : icon}
      </XStack>
      <SizableText flex={1} color={color} fontSize={15} fontWeight="600">
        {label}
      </SizableText>
    </XStack>
  );
}

/** 新建歌单弹窗;创建成功后回调新歌单 listid。 */
export function CreatePlaylistSheet({
  open,
  onOpenChange,
  onCreated,
}: SheetBaseProps & {
  onCreated?: (listid: string, name: string) => void;
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName('');
      setBusy(false);
    }
  }

  async function handleCreate() {
    const trimmed = name.trim();
    if (!trimmed || busy) {
      return;
    }

    setBusy(true);
    try {
      const listid = await libraryActions.createPlaylist(trimmed);
      showToast(`歌单「${trimmed}」已创建`);
      onOpenChange(false);
      onCreated?.(listid, trimmed);
    } catch (error) {
      showToast(error instanceof Error ? error.message : '创建歌单失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      visible={open}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={() => onOpenChange(false)}>
      <Sheet
        modal={false}
        open={open}
        onOpenChange={onOpenChange}
        snapPointsMode="fit"
        dismissOnSnapToBottom
        moveOnKeyboardChange
        transition="medium"
        zIndex={110000}>
        <Sheet.Overlay
          transition="quick"
          backgroundColor="rgba(8, 8, 14, 0.42)"
          opacity="enter:0 exit:0"
        />
        <Sheet.Handle bg="color-4" w={40} self="center" />
        <Sheet.Container
          bg="color-2"
          borderTopLeftRadius={26}
          borderTopRightRadius={26}
          paddingTop="3"
          paddingHorizontal="4"
          paddingBottom={Math.max(insets.bottom, 16) + 8}>
          <YStack gap="4">
            <SizableText fontSize={17} fontWeight="700">
              新建歌单
            </SizableText>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="歌单名称"
              placeholderTextColor={palette.textTertiary}
              autoFocus
              maxLength={40}
              returnKeyType="done"
              onSubmitEditing={() => void handleCreate()}
              style={[
                styles.input,
                { color: palette.text, backgroundColor: palette.cardAlt, borderColor: palette.border },
              ]}
            />
            <XStack gap="3">
              <XStack
                flex={1}
                h={44}
                items="center"
                justify="center"
                rounded="full"
                bg="color-3"
                cursor="pointer"
                opacity="hover:0.9 press:0.7"
                onPress={() => onOpenChange(false)}>
                <SizableText color="color-10" fontSize={14.5} fontWeight="600">
                  取消
                </SizableText>
              </XStack>
              <XStack
                flex={1}
                h={44}
                items="center"
                justify="center"
                gap="2"
                rounded="full"
                bg="accent-background"
                cursor="pointer"
                opacity={`${name.trim() && !busy ? 1 : 0.5} press:0.85`}
                onPress={() => void handleCreate()}>
                {busy ? <Spinner size="small" color="white" /> : null}
                <SizableText color="white" fontSize={14.5} fontWeight="700">
                  创建
                </SizableText>
              </XStack>
            </XStack>
          </YStack>
        </Sheet.Container>
      </Sheet>
    </Modal>
  );
}

export type TrackRemovalContext = {
  /** 所在歌单的 listid(写操作用)。 */
  listid: string;
  /** 移除成功后由页面同步本地列表。 */
  onRemoved: (track: PlayerTrack) => void;
};

/**
 * 歌曲操作面板:喜欢 / 收藏到歌单 / 分享,在自己歌单上下文里额外提供"从歌单移除"。
 * 原生 Modal 承载 Sheet，避免被 TabBar / 浮动播放条这类页面浮层盖住。
 */
export function TrackActionsSheet({
  open,
  onOpenChange,
  track,
  removal,
  initialView = 'actions',
}: SheetBaseProps & {
  track: PlayerTrack | null;
  removal?: TrackRemovalContext;
  initialView?: 'actions' | 'pick';
}) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const library = useLibrary();
  const liked = useIsLiked(track?.hash);
  const [view, setView] = useState<'actions' | 'pick'>(initialView);
  const [busyKey, setBusyKey] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [resetState, setResetState] = useState({ open, initialView });

  if (open !== resetState.open || (open && initialView !== resetState.initialView)) {
    setResetState({ open, initialView });
    if (open) {
      setView(initialView);
      setBusyKey('');
    }
  }

  useEffect(() => {
    if (open && isLoggedIn()) {
      void libraryActions.ensure().catch(() => undefined);
    }
  }, [open]);

  const myPlaylists = library.playlists.filter((item) => item.isMine);

  async function run(key: string, action: () => Promise<void>) {
    if (busyKey) {
      return;
    }
    setBusyKey(key);
    try {
      await action();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '操作失败');
    } finally {
      setBusyKey('');
    }
  }

  function handleToggleLike(current: PlayerTrack) {
    void run('like', async () => {
      const result = await libraryActions.toggleLike(current);
      showToast(result === 'liked' ? '已加入「我喜欢」' : '已移出「我喜欢」');
      onOpenChange(false);
    });
  }

  function handleAddTo(playlist: LibraryPlaylist, current: PlayerTrack) {
    void run(`add-${playlist.listid}`, async () => {
      await libraryActions.addToPlaylist(playlist, [current]);
      showToast(`已收藏到「${playlist.name}」`);
      onOpenChange(false);
    });
  }

  function handleRemove(current: PlayerTrack, context: TrackRemovalContext) {
    void run('remove', async () => {
      await libraryActions.removeFromPlaylist(context.listid, [current]);
      context.onRemoved(current);
      showToast('已从歌单移除');
      onOpenChange(false);
    });
  }

  function handleShare(current: PlayerTrack) {
    onOpenChange(false);
    void shareTrack(current);
  }

  return (
    <>
      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="none"
        onRequestClose={() => onOpenChange(false)}>
        <Sheet
          modal={false}
          open={open}
          onOpenChange={onOpenChange}
          snapPointsMode="fit"
          dismissOnSnapToBottom
          transition="medium"
          zIndex={100000}>
          <Sheet.Overlay
            transition="quick"
            backgroundColor="rgba(8, 8, 14, 0.42)"
            opacity="enter:0 exit:0"
          />
          <Sheet.Handle bg="color-4" w={40} self="center" />
          <Sheet.Container
            bg="color-2"
            borderTopLeftRadius={26}
            borderTopRightRadius={26}
            paddingTop="3"
            paddingBottom={Math.max(insets.bottom, 16) + 6}>
            {track ? (
              <YStack px="3">
                <XStack
                  items="center"
                  gap="3"
                  px="3-5"
                  pb="3"
                  borderBottomWidth={StyleSheet.hairlineWidth}
                  borderBottomColor="border-color">
                  <Artwork uri={track.coverUrl} size={44} radius={10} />
                  <YStack flex={1} gap="0-5">
                    <SizableText fontSize={15} fontWeight="700" numberOfLines={1}>
                      {track.title}
                    </SizableText>
                    <SizableText color="color-9" fontSize={12} numberOfLines={1}>
                      {track.artist || '未知歌手'}
                    </SizableText>
                  </YStack>
                  {view === 'pick' ? (
                    <SizableText
                      color="accent-background"
                      fontSize={13}
                      fontWeight="600"
                      cursor="pointer"
                      opacity="press:0.6"
                      onPress={() => setView('actions')}
                      suppressHighlighting>
                      返回
                    </SizableText>
                  ) : null}
                </XStack>

                {view === 'actions' ? (
                  <YStack pt="1-5">
                    <ActionRow
                      icon={
                        <HeartIcon size={20} color={liked ? 'accent-background' : 'color'} />
                      }
                      label={liked ? '从「我喜欢」移除' : '加入「我喜欢」'}
                      active={liked}
                      busy={busyKey === 'like'}
                      onPress={() => handleToggleLike(track)}
                    />
                    <ActionRow
                      icon={<ListPlusIcon size={20} color="color" />}
                      label="收藏到歌单"
                      onPress={() => {
                        if (!isLoggedIn()) {
                          showToast('请先登录');
                          return;
                        }
                        setView('pick');
                      }}
                    />
                    <ActionRow
                      icon={<SkipForwardIcon size={20} color="color" />}
                      label="下一首播放"
                      onPress={() => {
                        playerActions.insertNext(track);
                        showToast('已加入下一首播放');
                        onOpenChange(false);
                      }}
                    />
                    <ActionRow
                      icon={<ShareIcon size={19} color="color" />}
                      label="分享"
                      onPress={() => handleShare(track)}
                    />
                    {removal ? (
                      <ActionRow
                        icon={<TrashIcon size={19} color={palette.danger} />}
                        label="从歌单移除"
                        danger
                        busy={busyKey === 'remove'}
                        onPress={() => handleRemove(track, removal)}
                      />
                    ) : null}
                  </YStack>
                ) : (
                  <YStack pt="1-5">
                    <ActionRow
                      icon={<ListPlusIcon size={20} color="accent-background" />}
                      label="新建歌单"
                      active
                      onPress={() => setCreateOpen(true)}
                    />
                    <Sheet.ScrollView showsVerticalScrollIndicator={false} style={styles.pickList}>
                      {library.status === 'loading' && !myPlaylists.length ? (
                        <YStack items="center" py="6">
                          <Spinner color="accent-background" />
                        </YStack>
                      ) : myPlaylists.length ? (
                        myPlaylists.map((playlist) => (
                          <XStack
                            key={playlist.listid}
                            items="center"
                            gap="3"
                            py="2"
                            px="3-5"
                            rounded="xl"
                            bg="hover:color-3 press:color-4"
                            cursor="pointer"
                            opacity={`${busyKey === `add-${playlist.listid}` ? 0.55 : 1} press:0.6`}
                            onPress={() => handleAddTo(playlist, track)}>
                            <Artwork uri={playlist.coverUrl} size={40} radius={10} />
                            <YStack flex={1} gap="0-5">
                              <SizableText fontSize={14.5} fontWeight="600" numberOfLines={1}>
                                {playlist.name}
                              </SizableText>
                              <SizableText color="color-9" fontSize={11.5}>
                                {playlist.count} 首
                              </SizableText>
                            </YStack>
                            {busyKey === `add-${playlist.listid}` ? (
                              <Spinner size="small" color="accent-background" />
                            ) : null}
                          </XStack>
                        ))
                      ) : (
                        <YStack items="center" py="6" gap="1-5">
                          <SizableText color="color-9" fontSize={13}>
                            还没有自己的歌单
                          </SizableText>
                        </YStack>
                      )}
                    </Sheet.ScrollView>
                  </YStack>
                )}
              </YStack>
            ) : null}
          </Sheet.Container>
        </Sheet>
      </Modal>

      <CreatePlaylistSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(listid, name) => {
          if (!track) {
            return;
          }
          const created: LibraryPlaylist = {
            listid,
            gid: '',
            name,
            coverUrl: null,
            count: 0,
            isMine: true,
            isLike: false,
            totalVer: 0,
            intro: '',
            tags: '',
            sort: 0,
            pic: '',
          };
          void run(`add-${listid}`, async () => {
            await libraryActions.addToPlaylist(created, [track]);
            showToast(`已收藏到「${name}」`);
            onOpenChange(false);
          });
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  pickList: {
    maxHeight: 320,
  },
});
