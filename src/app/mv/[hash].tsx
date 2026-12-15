import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { fetchMvUrl } from '@/features/mv/mv-api';
import { playerActions } from '@/features/player/store';
import { ChevronDown as ChevronDownIcon, CloudOff as CloudOffIcon } from '@/icons';

export default function MvScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ hash: string; title?: string }>();
  const hash = typeof params.hash === 'string' ? params.hash : '';
  const title = typeof params.title === 'string' && params.title ? params.title : '视频播放';

  const [result, setResult] = useState<{
    hash: string;
    videoUrl: string | null;
    error: string;
  } | null>(null);

  useEffect(() => {
    // 打开 MV 时暂停后台音频，避免声音叠加。
    playerActions.pause();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!hash) {
      return;
    }

    fetchMvUrl(hash)
      .then((url) => {
        if (cancelled) {
          return;
        }
        if (url) {
          setResult({ hash, videoUrl: url, error: '' });
        } else {
          setResult({ hash, videoUrl: null, error: '获取视频播放地址失败' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResult({ hash, videoUrl: null, error: '加载视频失败，请稍后重试' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hash]);

  const currentResult = result?.hash === hash ? result : null;
  const videoUrl = currentResult?.videoUrl ?? null;
  const loading = Boolean(hash) && !currentResult;
  const error = hash ? (currentResult?.error ?? '') : '缺少视频参数';

  const player = useVideoPlayer(videoUrl, (instance) => {
    instance.play();
  });

  return (
    <View flex={1} backgroundColor="#000000">
      <StatusBar barStyle="light-content" />

      <XStack
        position="absolute"
        top={insets.top + 8}
        left={12}
        right={12}
        zIndex={10}
        items="center"
        gap="2-5">
        <Button
          size="sm"
          circular
          variant="quiet"
          w={40}
          h={40}
          bg="rgba(0,0,0,0.45)"
          scale="press:0.9"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <View rotate="90deg">
            <ChevronDownIcon size={22} color="#FFFFFF" />
          </View>
        </Button>
        <SizableText flex={1} color="#FFFFFF" fontSize={16} fontWeight="600" numberOfLines={1}>
          {title}
        </SizableText>
      </XStack>

      {loading ? (
        <YStack flex={1} items="center" justify="center">
          <Spinner size="large" color="#FFFFFF" />
        </YStack>
      ) : error ? (
        <YStack flex={1} items="center" justify="center" gap="3-5" px="8">
          <CloudOffIcon size={40} color="rgba(255,255,255,0.7)" />
          <SizableText color="rgba(255,255,255,0.7)" fontSize={14} text="center">
            {error}
          </SizableText>
        </YStack>
      ) : videoUrl ? (
        <VideoView
          style={styles.video}
          player={player}
          allowsPictureInPicture
          contentFit="contain"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  video: {
    flex: 1,
    width: '100%',
  },
});
