import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View, XStack, YStack } from 'tamagui';

import { DisclaimerSheet } from '@/components/ui/disclaimer-sheet';
import { QualitySheet } from '@/components/ui/quality-sheet';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { showToast } from '@/components/ui/toast';
import { ACCENT_PRESETS, getPalette, type AccentPreset } from '@/constants/accents';
import { MaxContentWidth, type SchemeName } from '@/constants/theme';
import { isLoggedIn } from '@/features/account/user-api';
import { resetVipClaim } from '@/features/account/vip-claim';
import { libraryActions } from '@/features/library/store';
import { getQualityTag, type AudioQuality } from '@/features/player/quality';
import { settingsActions, useSettings, type ThemeMode } from '@/features/settings/store';
import { useEffectiveScheme, usePalette } from '@/hooks/use-palette';
import { clearApiSession } from '@/lib/kugou-api';

const THEME_MODE_OPTIONS = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
] as const satisfies readonly { value: ThemeMode; label: string }[];

function AccentSwatch({
  preset,
  scheme,
  active,
  onPress,
}: {
  preset: AccentPreset;
  scheme: SchemeName;
  active: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  const presetPalette = getPalette(preset.id, scheme);

  return (
    <YStack
      alignItems="center"
      gap={6}
      transition="quickest"
      pressStyle={{ opacity: 0.7 }}
      onPress={onPress}>
      <View
        width={44}
        height={44}
        borderRadius={22}
        borderWidth={2}
        borderColor={active ? presetPalette.accent : 'transparent'}
        alignItems="center"
        justifyContent="center">
        <View
          width={34}
          height={34}
          borderRadius={17}
          backgroundColor={presetPalette.accent}
          alignItems="center"
          justifyContent="center">
          {active ? (
            <Ionicons name="checkmark" size={18} color={presetPalette.onAccent} />
          ) : null}
        </View>
      </View>
      <Text
        color={active ? palette.text : palette.textTertiary}
        fontSize={10.5}
        fontWeight={active ? '700' : '500'}>
        {preset.label}
      </Text>
    </YStack>
  );
}

function SettingsRow({
  label,
  value,
  danger,
  icon,
  onPress,
  switchValue,
  onSwitchChange,
}: {
  label: string;
  value?: string;
  danger?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
}) {
  const palette = usePalette();

  return (
    <XStack
      alignItems="center"
      height={48}
      paddingHorizontal={14}
      gap={10}
      transition="quickest"
      pressStyle={onPress ? { opacity: 0.65, backgroundColor: palette.cardAlt } : undefined}
      onPress={onPress}>
      <Text
        flex={1}
        color={danger ? palette.danger : palette.text}
        fontSize={14.5}
        fontWeight={danger ? '600' : '500'}
        textAlign={danger && !value && !icon ? 'center' : undefined}>
        {label}
      </Text>
      {value ? (
        <Text color={palette.textTertiary} fontSize={13}>
          {value}
        </Text>
      ) : null}
      {onSwitchChange ? (
        <Switch
          value={switchValue === true}
          onValueChange={onSwitchChange}
          trackColor={{ false: palette.cardAlt, true: palette.accentSoft }}
          thumbColor={switchValue ? palette.accent : palette.textTertiary}
        />
      ) : null}
      {icon ? (
        <Ionicons name={icon} size={18} color={palette.textTertiary} />
      ) : null}
    </XStack>
  );
}

export default function SettingsScreen() {
  const palette = usePalette();
  const scheme = useEffectiveScheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { themeMode, accentId, quality, wifiOnly, autoNext } = useSettings();
  const [loggedIn, setLoggedIn] = useState(() => isLoggedIn());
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
            await clearApiSession();
            resetVipClaim();
            libraryActions.reset();
            setLoggedIn(false);
          })();
        },
      },
    ]);
  }

  return (
    <View flex={1} backgroundColor={palette.background}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <YStack
          alignSelf="center"
          width="100%"
          maxWidth={MaxContentWidth}
          paddingHorizontal={16}
          paddingTop={insets.top + 10}
          gap={18}>
          <XStack alignItems="center" gap={12}>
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
              pressStyle={{ opacity: 0.7, scale: 0.96 }}
              onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={20} color={palette.text} />
            </XStack>
            <Text color={palette.text} fontSize={26} fontWeight="800" letterSpacing={0.3}>
              设置
            </Text>
          </XStack>

          <YStack gap={10}>
            <SectionHeader title="外观" />
            <YStack
              backgroundColor={palette.card}
              borderRadius={20}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              padding={14}
              gap={14}>
              <YStack gap={10}>
                <Text color={palette.textSecondary} fontSize={13} fontWeight="600">
                  深色模式
                </Text>
                <SegmentedControl
                  options={THEME_MODE_OPTIONS}
                  value={themeMode}
                  onChange={settingsActions.setThemeMode}
                />
              </YStack>
              <View height={StyleSheet.hairlineWidth} backgroundColor={palette.border} />
              <YStack gap={12}>
                <Text color={palette.textSecondary} fontSize={13} fontWeight="600">
                  主题色
                </Text>
                <XStack flexWrap="wrap" gap={14} justifyContent="flex-start">
                  {ACCENT_PRESETS.map((preset) => (
                    <AccentSwatch
                      key={preset.id}
                      preset={preset}
                      scheme={scheme}
                      active={preset.id === accentId}
                      onPress={() => settingsActions.setAccentId(preset.id)}
                    />
                  ))}
                </XStack>
              </YStack>
            </YStack>
          </YStack>

          <YStack gap={10}>
            <SectionHeader title="播放设置" />
            <YStack
              backgroundColor={palette.card}
              borderRadius={20}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              paddingVertical={4}
              overflow="hidden">
              <SettingsRow
                label="默认音质"
                value={getQualityTag(quality)}
                icon="chevron-forward"
                onPress={() => setQualityOpen(true)}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="仅 Wi-Fi 播放"
                switchValue={wifiOnly}
                onSwitchChange={(next) => settingsActions.setWifiOnly(next)}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="自动播放下一首"
                switchValue={autoNext}
                onSwitchChange={(next) => settingsActions.setAutoNext(next)}
              />
            </YStack>
            <Text color={palette.textTertiary} fontSize={11.5} lineHeight={17} paddingHorizontal={4}>
              无损及以上音质占用流量更多，部分歌曲受账号权限限制；不可用时自动降级。
              开启「仅 Wi-Fi 播放」后，移动网络下点歌不会自动起播。
            </Text>
          </YStack>

          <YStack gap={10}>
            <SectionHeader title="通用" />
            <YStack
              backgroundColor={palette.card}
              borderRadius={20}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              paddingVertical={4}
              overflow="hidden">
              <SettingsRow label="版本" value={version ? `v${version}` : '—'} />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="检查更新"
                value={checking ? '检查中…' : undefined}
                icon="cloud-download-outline"
                onPress={() => void handleCheckUpdate()}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="用户协议"
                icon="document-text-outline"
                onPress={() => router.push('/terms?type=user')}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="隐私政策"
                icon="shield-checkmark-outline"
                onPress={() => router.push('/terms?type=privacy')}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="插件市场"
                icon="extension-puzzle-outline"
                onPress={() => router.push('/plugins')}
              />
              <View
                height={StyleSheet.hairlineWidth}
                backgroundColor={palette.border}
                marginHorizontal={14}
              />
              <SettingsRow
                label="关于"
                icon="information-circle-outline"
                onPress={() => setAboutVisible(true)}
              />
              {loggedIn ? (
                <>
                  <View
                    height={StyleSheet.hairlineWidth}
                    backgroundColor={palette.border}
                    marginHorizontal={14}
                  />
                  <SettingsRow label="退出登录" danger onPress={confirmLogout} />
                </>
              ) : null}
            </YStack>
          </YStack>

          <YStack gap={10}>
            <SectionHeader title="存储与缓存" />
            <YStack
              backgroundColor={palette.card}
              borderRadius={20}
              borderWidth={StyleSheet.hairlineWidth}
              borderColor={palette.border}
              paddingVertical={4}
              overflow="hidden">
              <SettingsRow
                label="清除图片缓存"
                icon="trash-outline"
                onPress={() => void handleClearCache()}
              />
            </YStack>
          </YStack>

          {version ? (
            <Text color={palette.textTertiary} fontSize={11} textAlign="center" paddingTop={6}>
              MoeKoe Music v{version}
            </Text>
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
