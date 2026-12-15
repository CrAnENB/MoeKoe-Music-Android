import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import { Button, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { BackButton } from '@/components/sleek';
import { showToast } from '@/components/ui/toast';
import { usePalette } from '@/hooks/use-palette';
import { ExternalLink as ExternalLinkIcon, Shield as ShieldIcon } from '@/icons';

/**
 * 允许在应用内打开的域名前缀。
 * 这个容器会被自定义链接 moekoe://web?url= 唤起，若不设白名单，
 * 任何人都能构造一条链接在你的 App 里打开钓鱼页面。
 */
const TRUSTED_HOST_SUFFIXES = ['.kugou.com', '.kgimg.com', '.qq.com', '.kugou.com.cn', '.qcloud.com'];

function readHost(target: string): string {
  const matched = /^https:\/\/([^/?#]+)/i.exec(target);
  if (!matched) {
    return '';
  }

  return matched[1].toLowerCase().split(':')[0];
}

function isTrustedUrl(target: string): boolean {
  const host = readHost(target);
  if (!host) {
    return false;
  }

  return TRUSTED_HOST_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  );
}

/** 应用内网页容器 */
export default function WebScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ url?: string; title?: string }>();
  const rawUrl =
    typeof params.url === 'string' && /^https?:\/\//.test(params.url) ? params.url : '';
  const url = isTrustedUrl(rawUrl) ? rawUrl : '';
  const [pageTitle, setPageTitle] = useState(
    typeof params.title === 'string' ? params.title : ''
  );
  const [loading, setLoading] = useState(true);
  const [currentUrl, setCurrentUrl] = useState(url);

  return (
    <YStack flex={1} bg="background" pt={insets.top + 4}>
      <XStack items="center" gap="3" px="3" pb="2-5">
        <BackButton />
        <SizableText flex={1} fontSize={17} fontWeight="700" numberOfLines={1} letterSpacing={-0.2}>
          {pageTitle || '网页'}
        </SizableText>
        {loading ? <Spinner size="small" color="accent-background" /> : null}
        {rawUrl ? (
          <Button
            accessibilityLabel="用系统浏览器打开"
            size="sm"
            circular
            variant="quiet"
            w={40}
            h={40}
            scale="press:0.9"
            icon={<ExternalLinkIcon size={20} color="color" />}
            onPress={() => void Linking.openURL(currentUrl || rawUrl)}
          />
        ) : null}
      </XStack>

      {url ? (
        <WebView
          source={{ uri: url }}
          style={{ flex: 1, backgroundColor: palette.background }}
          domStorageEnabled
          setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={(request) => {
            // 只放行白名单域名：入口已校验，但页面内部还能点链接跳走，
            // 不拦这一层，白名单等于只挡了第一跳。
            if (request.url.startsWith('about:')) {
              return true;
            }

            if (isTrustedUrl(request.url)) {
              return true;
            }

            showToast('已拦截站外跳转');
            return false;
          }}
          onLoadEnd={() => setLoading(false)}
          onNavigationStateChange={(navState) => {
            setCurrentUrl(navState.url);
            // 没传标题时跟随网页自身标题
            if (!params.title && navState.title) {
              setPageTitle(navState.title);
            }
          }}
        />
      ) : (
        <View flex={1} items="center" justify="center" gap="2-5" px="6">
          <ShieldIcon size={40} color="color-9" />
          <SizableText color="color-9" fontSize={13.5} text="center">
            {rawUrl ? '该链接不在允许范围内，已阻止在应用内打开' : '链接无效或已失效'}
          </SizableText>
          {rawUrl ? (
            <Button
              size="sm"
              rounded="full"
              px="4"
              mt="1-5"
              bg="color-3"
              color="color"
              fontWeight="600"
              scale="press:0.96"
              onPress={() => void Linking.openURL(rawUrl)}>
              用系统浏览器打开
            </Button>
          ) : null}
        </View>
      )}
    </YStack>
  );
}
