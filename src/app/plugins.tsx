import { useEffect, useMemo, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, H2, SizableText, View, XStack, YStack } from 'tamagui';

import { BackButton } from '@/components/sleek';
import { showToast } from '@/components/ui/toast';
import {
  fetchMarketPlugins,
  filterPlugins,
  MARKET_HOME_URL,
  MARKET_PLUGINS,
  MARKET_REPO_URL,
  PERMISSION_LABELS,
  PLUGIN_PAGE_SIZE,
  type MarketPlugin,
} from '@/features/plugins/catalog';
import { usePalette } from '@/hooks/use-palette';
import {
  Download as DownloadIcon,
  ExternalLink as ExternalLinkIcon,
  Search as SearchIcon,
  Shield as ShieldIcon,
  X as XIcon,
} from '@/icons';

function openUrl(target: string) {
  // 清单来自远程 JSON，只放行 http(s) 链接，避免被填进 intent://、javascript: 等 scheme
  if (!/^https?:\/\//i.test(target)) {
    if (target) {
      showToast('链接无效，无法打开');
    }
    return;
  }

  void Linking.openURL(target).catch(() => showToast('无法打开链接，请稍后再试'));
}

/** 单条插件卡片，字段与顺序对齐官方市场。 */
function PluginCard({ plugin }: { plugin: MarketPlugin }) {
  const [iconFailed, setIconFailed] = useState(false);
  const showIcon = Boolean(plugin.iconUrl) && !iconFailed;
  const sourceUrl = plugin.snapshotUrl || plugin.repositoryUrl;

  return (
    <YStack gap="3" p="3-5" rounded="2xl" bg="color-2">
      <XStack gap="3" items="flex-start">
        <YStack w={44} h={44} rounded="xl" overflow="hidden" items="center" justify="center" bg="color-3">
          {showIcon ? (
            <Image
              source={{ uri: plugin.iconUrl }}
              style={styles.icon}
              onError={() => setIconFailed(true)}
            />
          ) : (
            <SizableText color="color-10" fontSize={17} fontWeight="800">
              {plugin.name.slice(0, 1).toUpperCase()}
            </SizableText>
          )}
        </YStack>

        <YStack flex={1} gap="1">
          <XStack items="center" gap="2">
            <SizableText
              flex={1}
              fontSize={15}
              fontWeight="700"
              numberOfLines={1}
              cursor="pointer"
              opacity="press:0.6"
              onPress={() => openUrl(sourceUrl)}>
              {plugin.name}
            </SizableText>
            {plugin.minVersion ? (
              <XStack px="1-5" py="0-5" rounded="sm" bg="color-3">
                <SizableText color="accent-background" fontSize={10.5} fontWeight="700">
                  需 V{plugin.minVersion}+
                </SizableText>
              </XStack>
            ) : null}
          </XStack>
          <SizableText color="color-10" fontSize={12.5} numberOfLines={3}>
            {plugin.description || '暂无描述'}
          </SizableText>
        </YStack>
      </XStack>

      <XStack items="center" gap="1" flexWrap="wrap">
        <SizableText color="color-9" fontSize={11.5}>
          版本 {plugin.version || '未知'}
        </SizableText>
        <SizableText color="color-9" fontSize={11.5}>
          ·
        </SizableText>
        <SizableText
          color="color-9"
          fontSize={11.5}
          cursor="pointer"
          opacity="press:0.6"
          onPress={() => openUrl(plugin.issueUrl)}>
          作者 {plugin.author}
        </SizableText>
      </XStack>

      {plugin.permissions.length ? (
        <XStack gap="1-5" flexWrap="wrap">
          {plugin.permissions.map((key) => (
            <XStack key={key} items="center" gap="1" px="1-5" py="1" rounded="sm" bg="color-3">
              <ShieldIcon size={10} color="color-9" />
              <SizableText color="color-10" fontSize={10.5} fontWeight="600">
                {PERMISSION_LABELS[key]}
              </SizableText>
            </XStack>
          ))}
        </XStack>
      ) : null}

      <XStack items="center" gap="2-5">
        <SizableText flex={1} color="color-9" fontSize={11.5}>
          {plugin.downloadUrl ? '可下载' : '缺少下载地址'}
        </SizableText>
        <Button
          size="sm"
          h={34}
          px="4"
          rounded="lg"
          bg={plugin.downloadUrl ? 'accent-background' : 'color-3'}
          color={plugin.downloadUrl ? 'white' : 'color-9'}
          fontSize={13}
          fontWeight="700"
          icon={<DownloadIcon size={15} color={plugin.downloadUrl ? 'white' : 'color-9'} />}
          scale="press:0.97"
          onPress={() => {
            if (!plugin.downloadUrl) {
              showToast('该插件缺少下载地址');
              return;
            }
            openUrl(plugin.downloadUrl);
          }}>
          下载插件
        </Button>
      </XStack>
    </YStack>
  );
}

export default function PluginsScreen() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [plugins, setPlugins] = useState(MARKET_PLUGINS);

  // 先显示内置快照,拉到官方最新清单后替换;断网或格式异常保持快照不动。
  useEffect(() => {
    let cancelled = false;
    void fetchMarketPlugins()
      .then((latest) => {
        if (!cancelled) {
          setPlugins(latest);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => filterPlugins(keyword, plugins), [keyword, plugins]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PLUGIN_PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PLUGIN_PAGE_SIZE, currentPage * PLUGIN_PAGE_SIZE);

  return (
    <View flex={1} bg="background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: 800,
          paddingHorizontal: 16,
          paddingTop: insets.top + 4,
          paddingBottom: insets.bottom + 28,
        }}>
        <BackButton />

        <XStack items="center" gap="3" pt="2" pb="3-5">
          <YStack flex={1} gap="0-5">
            <H2 fontSize={26} fontWeight="800" letterSpacing={-0.4}>
              插件市场
            </H2>
            <SizableText color="color-9" fontSize={12}>
              浏览 MoeKoe Music 社区插件
            </SizableText>
          </YStack>
          <Button
            size="sm"
            rounded="full"
            px="3"
            h={34}
            bg="color-3"
            color="color-10"
            fontSize={12.5}
            fontWeight="600"
            icon={<ExternalLinkIcon size={14} color="color-10" />}
            scale="press:0.96"
            onPress={() => openUrl(MARKET_REPO_URL)}>
            上架&举报
          </Button>
        </XStack>

        <XStack items="center" gap="2" h={44} px="3-5" mb="3" rounded="xl" bg="color-2">
          <SearchIcon size={16} color="color-9" />
          <TextInput
            value={keyword}
            onChangeText={(value) => {
              setKeyword(value);
              setPage(1);
            }}
            placeholder="搜索插件名称、作者、标签或描述"
            placeholderTextColor={palette.textTertiary}
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.input, { color: palette.text }]}
          />
          {keyword ? (
            <XStack
              w={20}
              h={20}
              items="center"
              justify="center"
              cursor="pointer"
              opacity="press:0.6"
              onPress={() => {
                setKeyword('');
                setPage(1);
              }}>
              <XIcon size={16} color="color-9" />
            </XStack>
          ) : null}
        </XStack>

        <XStack items="center" gap="1-5" pb="1">
          <SizableText color="accent-background" fontSize={14} fontWeight="800">
            {filtered.length}
          </SizableText>
          <SizableText color="color-10" fontSize={14}>
            个可用插件
          </SizableText>
          <View flex={1} />
          <SizableText
            color="color-9"
            fontSize={11.5}
            cursor="pointer"
            opacity="press:0.6"
            onPress={() => openUrl(MARKET_HOME_URL)}>
            官网市场
          </SizableText>
        </XStack>
        <SizableText color="color-9" fontSize={11.5} pb="3">
          插件运行在桌面客户端；手机端提供浏览与下载，下载后请在电脑端安装。
        </SizableText>

        <YStack gap="3-5">
          {visible.length ? (
            visible.map((plugin) => <PluginCard key={plugin.id} plugin={plugin} />)
          ) : (
            <YStack items="center" gap="2-5" py="12" px="4" rounded="2xl" bg="color-2">
              <SearchIcon size={30} color="color-9" />
              <SizableText fontSize={14.5} fontWeight="700">
                没有匹配的插件
              </SizableText>
              <SizableText color="color-9" fontSize={12.5}>
                换个关键词试试。
              </SizableText>
            </YStack>
          )}
        </YStack>

        {totalPages > 1 ? (
          <XStack items="center" justify="center" gap="3" pt="4">
            <Button
              size="sm"
              h={36}
              px="3-5"
              rounded="lg"
              bg="color-2"
              color="color-10"
              fontSize={13}
              fontWeight="600"
              disabled={currentPage === 1}
              opacity={`${currentPage === 1 ? 0.5 : 1} press:0.65`}
              onPress={() => {
                if (currentPage > 1) {
                  setPage(currentPage - 1);
                }
              }}>
              上一页
            </Button>
            <SizableText color="color-10" fontSize={13}>
              第 {currentPage} / {totalPages} 页
            </SizableText>
            <Button
              size="sm"
              h={36}
              px="3-5"
              rounded="lg"
              bg="color-2"
              color="color-10"
              fontSize={13}
              fontWeight="600"
              disabled={currentPage === totalPages}
              opacity={`${currentPage === totalPages ? 0.5 : 1} press:0.65`}
              onPress={() => {
                if (currentPage < totalPages) {
                  setPage(currentPage + 1);
                }
              }}>
              下一页
            </Button>
          </XStack>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    padding: 0,
    fontSize: 13.5,
  },
  icon: {
    width: 44,
    height: 44,
  },
});
