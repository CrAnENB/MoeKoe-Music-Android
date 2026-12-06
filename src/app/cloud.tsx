import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, XStack, YStack } from 'tamagui';

import { TrackCollectionScreen } from '@/components/ui/track-collection-screen';
import { isLoggedIn } from '@/features/account/user-api';
import {
  fetchCloudTracks,
  formatStorageSize,
  type CloudStorage,
} from '@/features/cloud/cloud-api';
import { usePalette } from '@/hooks/use-palette';

export default function CloudScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [storage, setStorage] = useState<CloudStorage | null>(null);
  const [loggedIn] = useState(() => isLoggedIn());

  const loadPage = useCallback(async (page: number) => {
    const result = await fetchCloudTracks(page);
    if (result.storage) {
      setStorage(result.storage);
    }
    return {
      tracks: result.tracks,
      hasMore: result.hasMore,
      total: result.total,
    };
  }, []);

  // 入口前移或深链直达时也必须先登录,否则会拿空 cookie 请求云盘接口
  if (!loggedIn) {
    return (
      <YStack flex={1} backgroundColor={palette.background} paddingTop={insets.top}>
        <XStack height={52} alignItems="center" paddingHorizontal={10} gap={4}>
          <XStack
            width={40}
            height={40}
            alignItems="center"
            justifyContent="center"
            borderRadius={20}
            pressStyle={{ opacity: 0.6 }}
            onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={palette.text} />
          </XStack>
          <Text color={palette.text} fontSize={17} fontWeight="700">
            我的云盘
          </Text>
        </XStack>

        <YStack flex={1} alignItems="center" justifyContent="center" gap={10} paddingHorizontal={40}>
          <Ionicons name="cloud-outline" size={46} color={palette.textTertiary} />
          <Text color={palette.text} fontSize={15} fontWeight="600">
            请先登录
          </Text>
          <Text color={palette.textTertiary} fontSize={12.5} textAlign="center" lineHeight={19}>
            登录后可查看酷狗云盘里的歌曲与剩余空间
          </Text>
          <XStack
            marginTop={10}
            paddingHorizontal={26}
            height={42}
            alignItems="center"
            justifyContent="center"
            borderRadius={999}
            backgroundColor={palette.accentSoft}
            pressStyle={{ opacity: 0.7 }}
            onPress={() => router.push('/login')}>
            <Text color={palette.accent} fontSize={14} fontWeight="700">
              去登录
            </Text>
          </XStack>
        </YStack>
      </YStack>
    );
  }

  const subtitle = storage
    ? `已用 ${formatStorageSize(storage.usedBytes)} / ${formatStorageSize(storage.maxBytes)}`
    : '上传到酷狗云盘的音乐';

  return (
    <TrackCollectionScreen
      collectionKey="cloud"
      title="我的云盘"
      subtitle={subtitle}
      coverUrl={null}
      coverIcon="cloud"
      emptyText="云盘里还没有歌曲"
      loadPage={loadPage}
    />
  );
}
