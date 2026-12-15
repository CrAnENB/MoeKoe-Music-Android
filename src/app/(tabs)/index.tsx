import { useRouter } from 'expo-router';
import { startTransition, useEffect, useRef, useState } from 'react';
import { RefreshControl, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, ScrollView, SizableText, XStack, YStack } from 'tamagui';

import { ContentRails, LoadingView, TryAgain, type RailData } from '@/components/sleek';
import { BannerCarousel } from '@/components/ui/banner-carousel';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { loadHomeData, type HomeData } from '@/features/home/load-home-data';
import { playerActions } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import {
  AudioWaveform as AudioWaveformIcon,
  Play as PlayIcon,
  Search as SearchIcon,
} from '@/icons';
import { formatApiError } from '@/lib/api-parse';

type ScreenState = {
  homeData: HomeData | null;
  initialLoading: boolean;
  refreshing: boolean;
  errorMessage: string;
};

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

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const requestIdRef = useRef(0);
  const [state, setState] = useState<ScreenState>({
    homeData: null,
    initialLoading: true,
    refreshing: false,
    errorMessage: '',
  });
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);

  const contentWidth = Math.min(width, 720) - 24;
  const bannerWidth = Math.min(contentWidth, 560);
  const bannerHeight = Math.round(bannerWidth * 0.44);

  async function refreshHome(mode: 'initial' | 'refresh' = 'initial') {
    const requestId = ++requestIdRef.current;

    startTransition(() => {
      setState((current) => ({
        ...current,
        initialLoading: !current.homeData,
        refreshing: Boolean(current.homeData),
        errorMessage: '',
      }));
    });

    try {
      const homeData = await loadHomeData();
      if (requestId !== requestIdRef.current) {
        return;
      }

      startTransition(() => {
        setState({
          homeData,
          initialLoading: false,
          refreshing: false,
          errorMessage: '',
        });
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      const message = formatApiError(error);
      startTransition(() => {
        setState((current) => ({
          homeData: current.homeData,
          initialLoading: false,
          refreshing: false,
          errorMessage: message,
        }));
      });
    }
  }

  useEffect(() => {
    void refreshHome('initial');
  }, []);

  if (!state.homeData && state.initialLoading) {
    return <LoadingView />;
  }

  if (!state.homeData) {
    return <TryAgain refresh={() => void refreshHome('initial')} />;
  }

  const { homeData } = state;

  const rails: RailData[] = [
    {
      id: 'daily',
      heading: '每日推荐',
      more: <PlayAllButton onPress={() => void playerActions.playTracks(homeData.dailySongs, 0)} />,
      items: homeData.dailySongs.map((song, index) => ({
        id: song.hash,
        title: song.title,
        subtitle: song.artist || '未知歌手',
        image: song.coverUrl,
        onPress: () => void playerActions.playTracks(homeData.dailySongs, index),
        onLongPress: () => setActionTrack(song),
      })),
    },
    {
      id: 'playlists',
      heading: '推荐歌单',
      items: homeData.playlists.map((playlist) => ({
        id: playlist.gid,
        title: playlist.title,
        subtitle: playlist.playCountText,
        image: playlist.coverUrl,
        href: `/playlist/${encodeURIComponent(playlist.gid)}?name=${encodeURIComponent(
          playlist.title
        )}&cover=${encodeURIComponent(playlist.coverUrl ?? '')}`,
      })),
    },
    {
      id: 'ranks',
      heading: '排行榜',
      items: homeData.rankCards.map((card) => ({
        id: card.id,
        title: card.title,
        subtitle: card.songs[0]?.title,
        image: card.coverUrl,
        href: `/rank/${encodeURIComponent(card.id)}?name=${encodeURIComponent(
          card.title
        )}&cover=${encodeURIComponent(card.coverUrl ?? '')}`,
      })),
    },
    {
      id: 'new-songs',
      heading: '新歌速递',
      more: <PlayAllButton onPress={() => void playerActions.playTracks(homeData.newSongs, 0)} />,
      items: homeData.newSongs.map((song, index) => ({
        id: song.hash,
        title: song.title,
        subtitle: song.artist || '未知歌手',
        image: song.coverUrl,
        onPress: () => void playerActions.playTracks(homeData.newSongs, index),
        onLongPress: () => setActionTrack(song),
      })),
    },
  ];

  return (
    <YStack flex={1} bg="background">
      <ScrollView
        px="3"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={state.refreshing}
            onRefresh={() => void refreshHome('refresh')}
            tintColor="#3690F7"
            colors={['#3690F7']}
            progressViewOffset={insets.top}
          />
        }
        contentContainerStyle={{ paddingBottom: 24, paddingTop: insets.top + 4 }}>
        <XStack
          items="center"
          gap="2-5"
          h={46}
          px="3"
          mb="2"
          rounded="xl"
          bg="color-3"
          borderWidth={1}
          borderColor="border-color"
          cursor="pointer"
          opacity="press:0.8"
          onPress={() => router.push('/search')}>
          <SearchIcon size={17} color="color-9" />
          <SizableText flex={1} color="color-9" fontSize={14}>
            搜索歌曲、歌手、歌单
          </SizableText>
          <XStack
            w={32}
            h={32}
            items="center"
            justify="center"
            rounded="full"
            opacity="press:0.6"
            onPress={(event) => {
              event.stopPropagation();
              router.push('/recognize');
            }}>
            <AudioWaveformIcon size={19} color="accent-background" />
          </XStack>
        </XStack>

        {state.errorMessage ? (
          <XStack items="center" px="3" py="2" mb="2" rounded="xl" bg="red-600">
            <SizableText flex={1} color="white" fontSize={12.5}>
              部分内容刷新失败，正在展示上次内容
            </SizableText>
          </XStack>
        ) : null}

        {homeData.banners.length ? (
          <YStack items="center" py="2">
            <BannerCarousel
              banners={homeData.banners}
              bannerWidth={bannerWidth}
              bannerHeight={bannerHeight}
              onPressBanner={(banner) => {
                if (banner.playlistGid) {
                  router.push({
                    pathname: '/playlist/[id]',
                    params: {
                      id: banner.playlistGid,
                      name: banner.title,
                      cover: banner.imageUrl ? String(banner.imageUrl) : '',
                    },
                  });
                  return;
                }

                if (banner.linkUrl) {
                  router.push({
                    pathname: '/web',
                    params: { url: banner.linkUrl, title: banner.title },
                  });
                }
              }}
            />
          </YStack>
        ) : null}

        <ContentRails data={rails} />
      </ScrollView>

      <TrackActionsSheet
        open={Boolean(actionTrack)}
        onOpenChange={(open) => {
          if (!open) {
            setActionTrack(null);
          }
        }}
        track={actionTrack}
      />
    </YStack>
  );
}
