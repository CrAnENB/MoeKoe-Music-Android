import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, View, XStack, YStack } from 'tamagui';

import { BackButton } from '@/components/sleek';
import { TrackCollectionScreen } from '@/components/ui/track-collection-screen';
import { isLoggedIn } from '@/features/account/user-api';
import {
  fetchCloudTracks,
  formatStorageSize,
  type CloudStorage,
} from '@/features/cloud/cloud-api';
import { CloudOff as CloudOffIcon } from '@/icons';

export default function CloudScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [storage, setStorage] = useState<CloudStorage | null>(null);
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());

  // 从登录页返回时重新读登录态，否则未登录页会一直停在原状态
  useFocusEffect(
    useCallback(() => {
      setLoggedIn(isLoggedIn());
    }, [])
  );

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
      <View flex={1} bg="background" pt={insets.top + 4}>
        <XStack items="center" px="3" gap="2">
          <BackButton />
          <SizableText fontSize={17} fontWeight="700">
            我的云盘
          </SizableText>
        </XStack>

        <YStack flex={1} items="center" justify="center" gap="2-5" px="10">
          <CloudOffIcon size={46} color="color-9" />
          <SizableText fontSize={15} fontWeight="600">
            请先登录
          </SizableText>
          <SizableText color="color-9" fontSize={12.5} text="center">
            登录后可查看酷狗云盘里的歌曲与剩余空间
          </SizableText>
          <Button
            size="sm"
            rounded="full"
            px="6"
            h={42}
            mt="2-5"
            bg="color-3"
            color="accent-background"
            fontSize={14}
            fontWeight="700"
            scale="press:0.97"
            onPress={() => router.push('/login')}>
            去登录
          </Button>
        </YStack>
      </View>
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
      emptyText="云盘里还没有歌曲"
      loadPage={loadPage}
    />
  );
}
