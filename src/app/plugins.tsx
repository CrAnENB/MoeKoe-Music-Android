import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View, XStack, YStack } from 'tamagui';

import { showToast } from '@/components/ui/toast';
import { MaxContentWidth } from '@/constants/theme';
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

function openUrl(target: string) {
  if (!target) {
    return;
  }

  void Linking.openURL(target).catch(() => showToast('无法打开链接，请稍后再试'));
}

/** 单条插件卡片，字段与顺序对齐官方市场。 */
function PluginCard({ plugin }: { plugin: MarketPlugin }) {
  const palette = usePalette();
  const [iconFailed, setIconFailed] = useState(false);
  const showIcon = Boolean(plugin.iconUrl) && !iconFailed;
  const sourceUrl = plugin.snapshotUrl || plugin.repositoryUrl;

  return (
    <YStack
      gap={12}
      padding={14}
      borderRadius={12}
      borderWidth={StyleSheet.hairlineWidth}
      borderColor={palette.border}
      backgroundColor={palette.card}>
      <XStack gap={12} alignItems="flex-start">
        <YStack
          width={44}
          height={44}
          borderRadius={12}
          overflow="hidden"
          alignItems="center"
          justifyContent="center"
          backgroundColor={palette.cardAlt}>
          {showIcon ? (
            <Image
              source={{ uri: plugin.iconUrl }}
              style={styles.icon}
              onError={() => setIconFailed(true)}
            />
          ) : (
            <Text color={palette.textSecondary} fontSize={17} fontWeight="800">
              {plugin.name.slice(0, 1).toUpperCase()}
            </Text>
          )}
        </YStack>

        <YStack flex={1} gap={5}>
          <XStack alignItems="center" gap={8}>
            <Text
              flex={1}
              color={palette.text}
              fontSize={15}
              fontWeight="700"
              numberOfLines={1}
              pressStyle={{ opacity: 0.6 }}
              onPress={() => openUrl(sourceUrl)}>
              {plugin.name}
            </Text>
            {plugin.minVersion ? (
              <XStack
                paddingHorizontal={7}
                paddingVertical={2}
                borderRadius={6}
                backgroundColor={palette.accentSoft}>
                <Text color={palette.accent} fontSize={10.5} fontWeight="700">
                  需 V{plugin.minVersion}+
                </Text>
              </XStack>
            ) : null}
          </XStack>
          <Text color={palette.textSecondary} fontSize={12.5} lineHeight={18} numberOfLines={3}>
            {plugin.description || '暂无描述'}
          </Text>
        </YStack>
      </XStack>

      <XStack alignItems="center" gap={4} flexWrap="wrap">
        <Text color={palette.textTertiary} fontSize={11.5}>
          版本 {plugin.version || '未知'}
        </Text>
        <Text color={palette.textTertiary} fontSize={11.5}>
          ·
        </Text>
        <Text
          color={palette.textTertiary}
          fontSize={11.5}
          pressStyle={{ opacity: 0.6 }}
          onPress={() => openUrl(plugin.issueUrl)}>
          作者 {plugin.author}
        </Text>
      </XStack>

      {plugin.permissions.length ? (
        <XStack gap={6} flexWrap="wrap">
          {plugin.permissions.map((key) => (
            <XStack
              key={key}
              alignItems="center"
              gap={3}
              paddingHorizontal={7}
              paddingVertical={3}
              borderRadius={6}
              backgroundColor={palette.cardAlt}>
              <Ionicons name="shield-outline" size={10} color={palette.textTertiary} />
              <Text color={palette.textSecondary} fontSize={10.5} fontWeight="600">
                {PERMISSION_LABELS[key]}
              </Text>
            </XStack>
          ))}
        </XStack>
      ) : null}

      <XStack alignItems="center" gap={10}>
        <Text flex={1} color={palette.textTertiary} fontSize={11.5}>
          {plugin.downloadUrl ? '可下载' : '缺少下载地址'}
        </Text>
        <XStack
          alignItems="center"
          justifyContent="center"
          minHeight={34}
          paddingHorizontal={16}
          borderRadius={9}
          backgroundColor={plugin.downloadUrl ? palette.accent : palette.cardAlt}
          transition="quickest"
          pressStyle={{ opacity: 0.72, scale: 0.97 }}
          onPress={() => {
            if (!plugin.downloadUrl) {
              showToast('该插件缺少下载地址');
              return;
            }
            openUrl(plugin.downloadUrl);
          }}>
          <Text
            color={plugin.downloadUrl ? palette.onAccent : palette.textTertiary}
            fontSize={13}
            fontWeight="700">
            下载插件
          </Text>
        </XStack>
      </XStack>
    </YStack>
  );
}

export default function PluginsScreen() {
  const palette = usePalette();
  const router = useRouter();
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
    <View flex={1} backgroundColor={palette.background}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: MaxContentWidth,
          paddingHorizontal: 16,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 28,
        }}>
        <XStack alignItems="center" gap={12} paddingBottom={14}>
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
          <YStack flex={1} gap={2}>
            <Text color={palette.text} fontSize={22} fontWeight="800" letterSpacing={0.3}>
              插件市场
            </Text>
            <Text color={palette.textTertiary} fontSize={12}>
              浏览 MoeKoe Music 社区插件
            </Text>
          </YStack>
          <XStack
            alignItems="center"
            gap={5}
            paddingHorizontal={12}
            paddingVertical={7}
            borderRadius={999}
            backgroundColor={palette.cardAlt}
            transition="quickest"
            pressStyle={{ opacity: 0.6 }}
            onPress={() => openUrl(MARKET_REPO_URL)}>
            <Ionicons name="megaphone-outline" size={14} color={palette.textSecondary} />
            <Text color={palette.textSecondary} fontSize={12.5} fontWeight="600">
              上架&举报
            </Text>
          </XStack>
        </XStack>

        <XStack
          alignItems="center"
          gap={8}
          height={42}
          paddingHorizontal={12}
          marginBottom={12}
          borderRadius={10}
          borderWidth={StyleSheet.hairlineWidth}
          borderColor={palette.border}
          backgroundColor={palette.card}>
          <Ionicons name="search" size={16} color={palette.textTertiary} />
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
              width={20}
              height={20}
              alignItems="center"
              justifyContent="center"
              pressStyle={{ opacity: 0.6 }}
              onPress={() => {
                setKeyword('');
                setPage(1);
              }}>
              <Ionicons name="close-circle" size={16} color={palette.textTertiary} />
            </XStack>
          ) : null}
        </XStack>

        <XStack alignItems="center" gap={6} paddingBottom={4}>
          <Text color={palette.accent} fontSize={14} fontWeight="800">
            {filtered.length}
          </Text>
          <Text color={palette.textSecondary} fontSize={14}>
            个可用插件
          </Text>
          <View flex={1} />
          <Text
            color={palette.textTertiary}
            fontSize={11.5}
            pressStyle={{ opacity: 0.6 }}
            onPress={() => openUrl(MARKET_HOME_URL)}>
            官网市场
          </Text>
        </XStack>
        <Text color={palette.textTertiary} fontSize={11.5} lineHeight={17} paddingBottom={12}>
          插件运行在桌面客户端；手机端提供浏览与下载，下载后请在电脑端安装。
        </Text>

        <YStack gap={14}>
          {visible.length ? (
            visible.map((plugin) => <PluginCard key={plugin.id} plugin={plugin} />)
          ) : (
            <YStack
              alignItems="center"
              gap={10}
              paddingVertical={48}
              paddingHorizontal={18}
              borderRadius={12}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              backgroundColor={palette.card}>
              <Ionicons name="search-outline" size={30} color={palette.textTertiary} />
              <Text color={palette.text} fontSize={14.5} fontWeight="700">
                没有匹配的插件
              </Text>
              <Text color={palette.textTertiary} fontSize={12.5}>
                换个关键词试试。
              </Text>
            </YStack>
          )}
        </YStack>

        {totalPages > 1 ? (
          <XStack alignItems="center" justifyContent="center" gap={12} paddingTop={18}>
            <XStack
              paddingHorizontal={14}
              paddingVertical={8}
              borderRadius={9}
              backgroundColor={currentPage === 1 ? palette.cardAlt : palette.card}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              opacity={currentPage === 1 ? 0.5 : 1}
              pressStyle={{ opacity: 0.65 }}
              onPress={() => {
                if (currentPage > 1) {
                  setPage(currentPage - 1);
                }
              }}>
              <Text color={palette.textSecondary} fontSize={13} fontWeight="600">
                上一页
              </Text>
            </XStack>
            <Text color={palette.textSecondary} fontSize={13}>
              第 {currentPage} / {totalPages} 页
            </Text>
            <XStack
              paddingHorizontal={14}
              paddingVertical={8}
              borderRadius={9}
              backgroundColor={currentPage === totalPages ? palette.cardAlt : palette.card}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              opacity={currentPage === totalPages ? 0.5 : 1}
              pressStyle={{ opacity: 0.65 }}
              onPress={() => {
                if (currentPage < totalPages) {
                  setPage(currentPage + 1);
                }
              }}>
              <Text color={palette.textSecondary} fontSize={13} fontWeight="600">
                下一页
              </Text>
            </XStack>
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
