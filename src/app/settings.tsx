import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { H2, SizableText, View, XStack, YStack } from 'tamagui';

import { BackButton } from '@/components/sleek';
import { DisclaimerSheet } from '@/components/ui/disclaimer-sheet';
import { QualitySheet } from '@/components/ui/quality-sheet';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { showToast } from '@/components/ui/toast';
import { isLoggedIn } from '@/features/account/user-api';
import { resetVipClaim } from '@/features/account/vip-claim';
import { libraryActions } from '@/features/library/store';
import { getQualityTag, type AudioQuality } from '@/features/player/quality';
import { settingsActions, useSettings, type ThemeMode } from '@/features/settings/store';
import { usePalette } from '@/hooks/use-palette';
import { ArrowRight as ArrowRightIcon } from '@/icons';
import { clearApiSession } from '@/lib/kugou-api';

const THEME_MODE_OPTIONS = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
] as const satisfies readonly { value: ThemeMode; label: string }[];

function SettingsRow({
  label,
  value,
  danger,
  arrow,
  onPress,
  switchValue,
  onSwitchChange,
}: {
  label: string;
  value?: string;
  danger?: boolean;
  arrow?: boolean;
  onPress?: () => void;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
}) {
  const palette = usePalette();
  const interactive = Boolean(onPress) || Boolean(onSwitchChange);

  return (
    <XStack
      items="center"
      h={50}
      px="3-5"
      gap="2-5"
      rounded="xl"
      bg={interactive ? 'hover:color-3 press:color-4' : undefined}
      cursor={interactive ? 'pointer' : undefined}
      onPress={onPress}>
      <SizableText
        flex={1}
        color={danger ? palette.danger : 'color'}
        fontSize={14.5}
        fontWeight={danger ? '600' : '500'}>
        {label}
      </SizableText>
      {value ? (
        <SizableText color="color-9" fontSize={13}>
          {value}
        </SizableText>
      ) : null}
      {onSwitchChange ? (
        <Switch
          value={switchValue === true}
          onValueChange={onSwitchChange}
          trackColor={{ false: palette.cardAlt, true: palette.accentSoft }}
          thumbColor={switchValue ? palette.accent : palette.textTertiary}
        />
      ) : null}
      {arrow ? <ArrowRightIcon size={16} color="color-9" /> : null}
    </XStack>
  );
}

function SettingsGroup({ children }: { children: React.ReactNode }) {
  return (
    <YStack bg="color-2" rounded="2xl" p="1" gap="0">
      {children}
    </YStack>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { themeMode, quality, wifiOnly, autoNext } = useSettings();
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());
  // 从登录页返回后刷新登录态，保证「退出登录」行及时出现
  useFocusEffect(
    useCallback(() => {
      setLoggedIn(isLoggedIn());
    }, [])
  );
  const [aboutVisible, setAboutVisible] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const version = Constants.expoConfig?.version ?? '';

  function handleQualityChange(value: AudioQuality) {
    setQualityOpen(false);
    if (value === quality) {
      return;
    }

    settingsActions.setQuality(value);
    showToast(
      isLoggedIn() ? `默认音质：${getQualityTag(value)}` : '高品质音乐需要登录后才能播放哦~'
    );
  }

  async function handleClearCache() {
    try {
      await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()]);
      showToast('缓存已清除');
    } catch {
      showToast('清除失败，请稍后再试');
    }
  }

  async function handleCheckUpdate() {
    if (checking) {
      return;
    }

    if (!Updates.isEnabled) {
      showToast('当前为本地构建，无法检查更新');
      return;
    }

    setChecking(true);
    try {
      const result = await Updates.checkForUpdateAsync();
      if (!result.isAvailable) {
        showToast('已是最新版本');
        return;
      }

      await Updates.fetchUpdateAsync();
      Alert.alert('发现新版本', '更新已下载完成，重启应用后生效。', [
        { text: '稍后', style: 'cancel' },
        { text: '立即重启', onPress: () => void Updates.reloadAsync() },
      ]);
    } catch (error) {
      showToast(error instanceof Error ? error.message : '检查更新失败');
    } finally {
      setChecking(false);
    }
  }

  function confirmLogout() {
    Alert.alert('退出登录', '将清除本机保存的登录信息', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await clearApiSession();
            } catch {
              showToast('退出登录失败，请稍后再试');
              return;
            }
            resetVipClaim();
            libraryActions.reset();
            setLoggedIn(false);
          })();
        },
      },
    ]);
  }

  return (
    <View flex={1} bg="background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <YStack
          self="center"
          width="100%"
          maxWidth={800}
          px="4"
          pt={insets.top + 4}
          gap="4">
          <BackButton />
          <H2 fontSize={26} fontWeight="800" letterSpacing={-0.4}>
            设置
          </H2>

          <YStack gap="2-5">
            <SectionHeader title="外观" />
            <YStack bg="color-2" rounded="2xl" p="3-5" gap="2-5">
              <SizableText color="color-10" fontSize={13} fontWeight="600">
                深色模式
              </SizableText>
              <SegmentedControl
                options={THEME_MODE_OPTIONS}
                value={themeMode}
                onChange={settingsActions.setThemeMode}
              />
            </YStack>
          </YStack>

          <YStack gap="2-5">
            <SectionHeader title="播放设置" />
            <SettingsGroup>
              <SettingsRow
                label="默认音质"
                value={getQualityTag(quality)}
                arrow
                onPress={() => setQualityOpen(true)}
              />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow
                label="仅 Wi-Fi 播放"
                switchValue={wifiOnly}
                onSwitchChange={(next) => settingsActions.setWifiOnly(next)}
              />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow
                label="自动播放下一首"
                switchValue={autoNext}
                onSwitchChange={(next) => settingsActions.setAutoNext(next)}
              />
            </SettingsGroup>
            <SizableText color="color-9" fontSize={11.5} px="1">
              无损及以上音质占用流量更多，部分歌曲受账号权限限制；不可用时自动降级。
              开启「仅 Wi-Fi 播放」后，移动网络下点歌不会自动起播。
            </SizableText>
          </YStack>

          <YStack gap="2-5">
            <SectionHeader title="通用" />
            <SettingsGroup>
              <SettingsRow label="版本" value={version ? `v${version}` : '—'} />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow
                label="检查更新"
                value={checking ? '检查中…' : undefined}
                arrow
                onPress={() => void handleCheckUpdate()}
              />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow
                label="用户协议"
                arrow
                onPress={() => router.push('/terms?type=user')}
              />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow
                label="隐私政策"
                arrow
                onPress={() => router.push('/terms?type=privacy')}
              />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow label="插件市场" arrow onPress={() => router.push('/plugins')} />
              <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
              <SettingsRow label="关于" arrow onPress={() => setAboutVisible(true)} />
              {loggedIn ? (
                <>
                  <View h={StyleSheet.hairlineWidth} bg="border-color" mx="3-5" />
                  <SettingsRow label="退出登录" danger onPress={confirmLogout} />
                </>
              ) : null}
            </SettingsGroup>
          </YStack>

          <YStack gap="2-5">
            <SectionHeader title="存储与缓存" />
            <SettingsGroup>
              <SettingsRow label="清除图片缓存" arrow onPress={() => void handleClearCache()} />
            </SettingsGroup>
          </YStack>

          {version ? (
            <SizableText color="color-9" fontSize={11} text="center" pt="1-5">
              MoeKoe Music v{version}
            </SizableText>
          ) : null}
        </YStack>
      </ScrollView>

      <QualitySheet
        open={qualityOpen}
        onOpenChange={setQualityOpen}
        value={quality}
        onSelect={handleQualityChange}
      />

      <DisclaimerSheet
        visible={aboutVisible}
        footer={`© MoeKoe Music${version ? ` V${version}` : ''}`}
        onClose={() => setAboutVisible(false)}
      />
    </View>
  );
}
