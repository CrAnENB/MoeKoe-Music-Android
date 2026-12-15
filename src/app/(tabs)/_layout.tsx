import { Tabs } from 'expo-router';
import { BottomTabBar } from 'expo-router/js-tabs';
import { type ColorTokens, useTheme, YStack } from 'tamagui';

import { FloatingPlayer } from '@/components/sleek';
import { Home as HomeIcon, LayoutGrid as LayoutGridIcon, Library as LibraryIcon } from '@/icons';

export default function TabsLayout() {
  const theme = useTheme();

  return (
    <Tabs
      tabBar={(props) => (
        <YStack bg="background">
          <FloatingPlayer />
          <BottomTabBar {...props} />
        </YStack>
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.background?.val },
        tabBarActiveTintColor: theme['accent-background']?.val,
        tabBarInactiveTintColor: theme['color-10']?.val,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: theme.background?.val,
          borderTopColor: theme['border-color']?.val,
          borderTopWidth: 1,
          elevation: 0,
          height: 56,
          paddingBottom: 10,
          paddingTop: 6,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: '首页',
          tabBarIcon: ({ color }) => <HomeIcon color={color as ColorTokens} />,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: '发现',
          tabBarIcon: ({ color }) => <LayoutGridIcon color={color as ColorTokens} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: '我的',
          tabBarIcon: ({ color }) => <LibraryIcon color={color as ColorTokens} />,
        }}
      />
    </Tabs>
  );
}
