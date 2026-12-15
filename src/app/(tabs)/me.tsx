import { useFocusEffect, useRouter } from 'expo-router';
import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  Button,
  H1,
  H3,
  Image,
  ScrollView,
  SizableText,
  Spinner,
  View,
  XStack,
  YStack,
} from 'tamagui';

import { LoadingView, MediaListItem } from '@/components/sleek';
import { showToast } from '@/components/ui/toast';
import { CreatePlaylistSheet } from '@/components/ui/track-actions-sheet';
import {
  fetchUserProfile,
  isLoggedIn,
  type UserProfile,
} from '@/features/account/user-api';
import { signInDailyVip, upgradeDailyVip } from '@/features/account/vip-api';
import { libraryActions, useLibrary, type LibraryPlaylist } from '@/features/library/store';
import {
  ChevronDown as ChevronDownIcon,
  Disc as DiscIcon,
  Heart as HeartIcon,
  LayoutGrid as LayoutGridIcon,
  Settings as SettingsIcon,
  Timer as TimerIcon,
} from '@/icons';
import { bootstrapMobileApi } from '@/lib/kugou-api';

type ScreenState = {
  checking: boolean;
  refreshing: boolean;
  loggedIn: boolean;
  profile: UserProfile | null;
  error: string;
};

function formatListenTime(minutes: number): string {
  if (minutes >= 60) {
    return `${Math.floor(minutes / 60)} 小时`;
  }

  return minutes > 0 ? `${minutes} 分钟` : '—';
}

function QuickEntryCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: typeof HeartIcon;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const Icon = icon;

  return (
    <XStack
      flex={1}
      items="center"
      gap="2-5"
      p="3"
      rounded="2xl"
      bg="color-2"
      borderWidth={1}
      borderColor="border-color"
      cursor="pointer"
      opacity="hover:0.9 press:0.8"
      scale="press:0.98"
      onPress={onPress}>
      <XStack
        w={42}
        h={42}
        rounded="xl"
        items="center"
        justify="center"
        bg="accent-background">
        <Icon size={20} color="white" />
      </XStack>
      <YStack flex={1} gap="0-5">
        <SizableText color="color" fontSize={14.5} fontWeight="700" numberOfLines={1}>
          {title}
        </SizableText>
        <SizableText color="color-9" fontSize={11.5} numberOfLines={1}>
          {subtitle}
        </SizableText>
      </YStack>
    </XStack>
  );
}

function CollapsibleSectionHeader({
  title,
  count,
  open,
  onToggle,
  actionLabel,
  onAction,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <XStack items="center" gap="2">
      <XStack
        flex={1}
        items="center"
        gap="2"
        cursor="pointer"
        opacity="press:0.7"
        onPress={onToggle}>
        <H3 fontSize={18} fontWeight="700" letterSpacing={-0.2}>
          {title}
        </H3>
        <SizableText color="color-9" fontSize={12.5}>
          {count > 0 ? `${count} 个` : ''}
        </SizableText>
        <View rotate={open ? '180deg' : '0deg'}>
          <ChevronDownIcon size={16} color="color-9" />
        </View>
      </XStack>

      {actionLabel && onAction ? (
        <Button
          size="sm"
          variant="quiet"
          color="accent-background"
          fontSize={13}
          fontWeight="600"
          px="2"
          h={28}
          scale="press:0.96"
          onPress={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </XStack>
  );
}

export default function MeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const requestIdRef = useRef(0);
  const [state, setState] = useState<ScreenState>({
    checking: true,
    refreshing: false,
    loggedIn: false,
    profile: null,
    error: '',
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  // 创建的歌单默认展开，收藏的歌单默认收起
  const [createdOpen, setCreatedOpen] = useState(true);
  const [collectedOpen, setCollectedOpen] = useState(false);
  const library = useLibrary();

  const handleUpgrade = useCallback(async () => {
    setSigningIn(true);
    try {
      const result = await upgradeDailyVip();
      showToast(result.message);
      if (!result.alreadyDone) {
        void load('refresh');
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : '升级失败，请稍后重试');
    } finally {
      setSigningIn(false);
    }
    // load 在下方定义，用 ref 稳定引用即可。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = useCallback(async () => {
    if (signingIn) {
      return;
    }
    setSigningIn(true);
    try {
      const result = await signInDailyVip();
      if (!result.alreadyDone) {
        void load('refresh');
      }
      if (result.canUpgrade) {
        // 与桌面端一致：签到完成后询问是否升级概念版 VIP（更高音质），一天仅限一次
        Alert.alert(result.message, '是否继续升级至概念版 VIP，享受更高音质？', [
          { text: '暂不', style: 'cancel' },
          { text: '升级', onPress: () => void handleUpgrade() },
        ]);
      } else {
        showToast(result.message);
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : '签到失败，请稍后重试');
    } finally {
      setSigningIn(false);
    }
    // load 在下方定义，用 ref 稳定引用即可；此处依赖 signingIn 足够。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signingIn, handleUpgrade]);

  const load = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    const requestId = ++requestIdRef.current;

    startTransition(() => {
      setState((current) => ({
        ...current,
        checking: mode === 'initial' && !current.profile,
        refreshing: mode === 'refresh',
        error: '',
      }));
    });

    try {
      await bootstrapMobileApi();

      if (!isLoggedIn()) {
        libraryActions.reset();
        if (requestId !== requestIdRef.current) return;
        startTransition(() => {
          setState({
            checking: false,
            refreshing: false,
            loggedIn: false,
            profile: null,
            error: '',
          });
        });
        return;
      }

      const [profileResult] = await Promise.allSettled([
        fetchUserProfile(),
        libraryActions.refresh(),
      ]);

      if (requestId !== requestIdRef.current) return;

      if (profileResult.status === 'rejected') {
        throw profileResult.reason;
      }

      startTransition(() => {
        setState({
          checking: false,
          refreshing: false,
          loggedIn: true,
          profile: profileResult.value,
          error: '',
        });
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      startTransition(() => {
        setState((current) => ({
          ...current,
          checking: false,
          refreshing: false,
          error: error instanceof Error ? error.message : '加载失败',
        }));
      });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load('initial');
    }, [load])
  );

  // "我喜欢"独立成顶部卡片入口，不再混在创建的歌单列表里
  const likePlaylist = library.playlists.find((item) => item.isLike) ?? null;
  const createdPlaylists = library.playlists.filter((item) => item.isMine && !item.isLike);
  const collectedPlaylists = library.playlists.filter((item) => !item.isMine);

  function openPlaylist(item: LibraryPlaylist) {
    router.push({
      pathname: '/playlist/[id]',
      params: { id: item.gid, name: item.name, cover: item.coverUrl ?? '' },
    });
  }

  const profile = state.loggedIn && state.profile ? state.profile : null;

  useEffect(() => {
    setCreatedOpen(true);
  }, [profile?.userid]);

  if (state.checking && !profile) {
    return <LoadingView />;
  }

  return (
    <View flex={1} bg="background">
      <ScrollView
        px="3"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={state.refreshing}
            onRefresh={() => void load('refresh')}
            tintColor="#3690F7"
            colors={['#3690F7']}
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingBottom: 24, paddingTop: insets.top + 8 }}>
        <XStack items="center" justify="space-between" mb="3">
          <H1 fontSize={28} fontWeight="800" letterSpacing={-0.5}>
            我的
          </H1>
          <Button
            icon={<SettingsIcon size={20} color="color-10" />}
            size="sm"
            circular
            variant="quiet"
            scale="press:0.9"
            w={40}
            h={40}
            accessibilityLabel="设置"
            onPress={() => router.push('/settings')}
          />
        </XStack>

        {profile ? (
          <YStack gap="4">
            <YStack p="4" gap="3" rounded="2xl" bg="color-2" borderWidth={1} borderColor="border-color">
              <XStack items="center" gap="3">
                <Avatar circular size={68} borderWidth={1} borderColor="border-color">
                  <Avatar.Image src={profile.avatarUrl ?? undefined} />
                  <Avatar.Fallback bg="color-4" />
                </Avatar>

                <YStack flex={1} gap="1">
                  <XStack items="center" gap="2">
                    <SizableText
                      flexShrink={1}
                      color="color"
                      fontSize={20}
                      fontWeight="800"
                      numberOfLines={1}>
                      {profile.nickname}
                    </SizableText>
                    {profile.isVip ? (
                      <SizableText
                        color="accent-background"
                        bg="color-3"
                        fontSize={10}
                        fontWeight="800"
                        px="1-5"
                        py="0-5"
                        rounded="lg">
                        {profile.vipLabel}
                      </SizableText>
                    ) : null}
                  </XStack>
                  <SizableText color="color-9" fontSize={12}>
                    ID {profile.userid}
                  </SizableText>
                  {profile.signature ? (
                    <SizableText color="color-10" fontSize={12.5} numberOfLines={2}>
                      {profile.signature}
                    </SizableText>
                  ) : null}
                </YStack>
              </XStack>

              <XStack gap="2">
                {[
                  { label: '关注', value: String(profile.follows) },
                  { label: '粉丝', value: String(profile.fans) },
                  { label: '听歌时长', value: formatListenTime(profile.listenMinutes) },
                ].map((stat) => (
                  <YStack
                    key={stat.label}
                    flex={1}
                    items="center"
                    gap="0-5"
                    py="2-5"
                    rounded="xl"
                    bg="color-3">
                    <SizableText color="color" fontSize={15} fontWeight="700">
                      {stat.value}
                    </SizableText>
                    <SizableText color="color-9" fontSize={11.5}>
                      {stat.label}
                    </SizableText>
                  </YStack>
                ))}
              </XStack>

              <Button
                h={44}
                rounded="xl"
                bg="color-3"
                borderWidth={1}
                borderColor="border-color"
                color="accent-background"
                fontSize={14}
                fontWeight="700"
                scale="press:0.98"
                opacity={`${signingIn ? 0.6 : 1} press:0.8`}
                icon={signingIn ? <Spinner size="small" color="accent-background" /> : undefined}
                onPress={() => void handleSignIn()}>
                {signingIn ? '签到中…' : '签到领取 VIP'}
              </Button>
            </YStack>

            <XStack gap="2-5">
              <QuickEntryCard
                icon={HeartIcon}
                title="我喜欢"
                subtitle={likePlaylist ? `${likePlaylist.count} 首` : '收藏喜欢的歌曲'}
                onPress={() => {
                  if (likePlaylist) {
                    openPlaylist(likePlaylist);
                  } else {
                    showToast('还没有"我喜欢"歌单');
                  }
                }}
              />
              <QuickEntryCard
                icon={DiscIcon}
                title="我的云盘"
                subtitle="上传的音乐"
                onPress={() => router.push('/cloud')}
              />
            </XStack>

            <XStack gap="2-5">
              <QuickEntryCard
                icon={TimerIcon}
                title="最近播放"
                subtitle="最近听过的歌曲"
                onPress={() => router.push('/history')}
              />
              <QuickEntryCard
                icon={LayoutGridIcon}
                title="插件市场"
                subtitle="浏览社区插件"
                onPress={() => router.push('/plugins')}
              />
            </XStack>

            {state.error ? (
              <XStack items="center" px="3" py="2" rounded="xl" bg="red-600">
                <SizableText flex={1} color="white" fontSize={12.5}>
                  {state.error}
                </SizableText>
              </XStack>
            ) : null}

            <YStack gap="2">
              <CollapsibleSectionHeader
                title="我创建的歌单"
                count={createdPlaylists.length}
                open={createdOpen}
                onToggle={() => setCreatedOpen((open) => !open)}
                actionLabel="新建"
                onAction={() => setCreateOpen(true)}
              />
              {createdOpen ? (
                createdPlaylists.length ? (
                  <YStack>
                    {createdPlaylists.map((item) => (
                      <MediaListItem
                        key={item.gid}
                        title={item.name}
                        subtitle={`${item.count} 首`}
                        image={item.coverUrl}
                        onPress={() => openPlaylist(item)}
                      />
                    ))}
                  </YStack>
                ) : (
                  <YStack items="center" py="6" rounded="2xl" bg="color-2">
                    <SizableText color="color-9" fontSize={12.5}>
                      还没有自己的歌单，点右上角“新建”
                    </SizableText>
                  </YStack>
                )
              ) : null}
            </YStack>

            {collectedPlaylists.length ? (
              <YStack gap="2">
                <CollapsibleSectionHeader
                  title="收藏的歌单"
                  count={collectedPlaylists.length}
                  open={collectedOpen}
                  onToggle={() => setCollectedOpen((open) => !open)}
                />
                {collectedOpen ? (
                  <YStack>
                    {collectedPlaylists.map((item) => (
                      <MediaListItem
                        key={item.gid}
                        title={item.name}
                        subtitle={`${item.count} 首`}
                        image={item.coverUrl}
                        onPress={() => openPlaylist(item)}
                      />
                    ))}
                  </YStack>
                ) : null}
              </YStack>
            ) : null}
          </YStack>
        ) : (
          <YStack items="center" gap="4" py="10" px="5" rounded="2xl" bg="color-2" borderWidth={1} borderColor="border-color">
            <Image
              source={require('@/assets/images/icon.png')}
              style={{ width: 66, height: 66, borderRadius: 20 }}
              resizeMode="cover"
            />
            <YStack items="center" gap="1-5">
              <SizableText color="color" fontSize={19} fontWeight="800">
                登录酷狗账号
              </SizableText>
              <SizableText color="color-9" fontSize={13} text="center">
                同步你的歌单与收藏，获得完整的听歌体验
              </SizableText>
            </YStack>
            <Button
              h={46}
              px="6"
              rounded="full"
              bg="accent-background"
              color="white"
              fontSize={14.5}
              fontWeight="700"
              scale="press:0.96"
              onPress={() => router.push('/login')}>
              立即登录
            </Button>
            {state.error ? (
              <SizableText color="red-700" fontSize={12}>
                {state.error}
              </SizableText>
            ) : null}
          </YStack>
        )}
      </ScrollView>

      <CreatePlaylistSheet open={createOpen} onOpenChange={setCreateOpen} />
    </View>
  );
}
