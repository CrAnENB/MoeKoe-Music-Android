import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text as RNText, View as RNView } from 'react-native';
import { TamaguiProvider } from 'tamagui';

import { hydrateSettings, useSettingsHydrated } from '@/features/settings/store';
import { FirstLaunchNotice } from '@/components/ui/first-launch-notice';
import { ToastHost } from '@/components/ui/toast';
import { useEffectiveScheme, usePalette } from '@/hooks/use-palette';
import { config as tamaguiConfig } from '../../tamagui.config';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
void hydrateSettings();

/**
 * 根级错误边界:渲染异常时给出可读原因与重试入口,
 * 不依赖主题 Provider(此时可能尚未挂载),固定深色中性配色。
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <RNView style={errorStyles.container}>
      <RNText style={errorStyles.title}>页面出错了</RNText>
      <RNText style={errorStyles.message}>{error.message || '渲染过程中出现异常'}</RNText>
      <Pressable style={errorStyles.button} onPress={retry}>
        <RNText style={errorStyles.buttonText}>重试</RNText>
      </Pressable>
      <Pressable style={errorStyles.ghostButton} onPress={() => router.replace('/')}>
        <RNText style={errorStyles.ghostText}>返回首页</RNText>
      </Pressable>
      <RNText style={errorStyles.hint}>若反复出现，请退出后重新打开应用</RNText>
    </RNView>
  );
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101419',
    paddingHorizontal: 28,
    gap: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    color: '#A0ABB6',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  button: {
    minWidth: 132,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6FB3D2',
  },
  buttonText: {
    color: '#14242D',
    fontSize: 14.5,
    fontWeight: '700',
  },
  ghostButton: {
    minWidth: 132,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    color: '#A0ABB6',
    fontSize: 13.5,
    fontWeight: '600',
  },
  hint: {
    marginTop: 6,
    color: '#5E6070',
    fontSize: 11.5,
  },
});

export default function RootLayout() {
  const hydrated = useSettingsHydrated();
  const palette = usePalette();
  const isDark = useEffectiveScheme() === 'dark';

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.accent,
        background: palette.background,
        card: palette.card,
        text: palette.text,
        border: 'transparent',
      },
    };
  }, [isDark, palette]);

  useEffect(() => {
    if (hydrated) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hydrated]);

  if (!hydrated) {
    // 原生 splash 覆盖期间完成偏好读取,首帧即正确主题。
    return null;
  }

  return (
    <TamaguiProvider config={tamaguiConfig} defaultTheme={isDark ? 'dark' : 'light'}>
      <ThemeProvider value={navTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="player"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              gestureEnabled: true,
              gestureDirection: 'vertical',
            }}
          />
          <Stack.Screen
            name="playlist/[id]"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="rank/[id]"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="album/[id]"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="search"
            options={{
              animation: 'fade_from_bottom',
              animationDuration: 220,
            }}
          />
          <Stack.Screen
            name="recognize"
            options={{
              animation: 'fade_from_bottom',
              animationDuration: 220,
            }}
          />
          <Stack.Screen
            name="cloud"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="login"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="web"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="terms"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="plugins"
            options={{
              animation: 'slide_from_right',
            }}
          />
          <Stack.Screen
            name="history"
            options={{
              animation: 'slide_from_right',
            }}
          />
        </Stack>
        <FirstLaunchNotice />
        <ToastHost />
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </ThemeProvider>
    </TamaguiProvider>
  );
}
