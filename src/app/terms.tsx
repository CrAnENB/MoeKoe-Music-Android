import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, View, XStack, YStack } from 'tamagui';

import { SegmentedControl } from '@/components/ui/segmented-control';
import { MaxContentWidth } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type DocType = 'user' | 'privacy';

const DOC_OPTIONS = [
  { value: 'user', label: '用户协议' },
  { value: 'privacy', label: '隐私政策' },
] as const satisfies readonly { value: DocType; label: string }[];

const UPDATED_AT = '2026-12-06';

const USER_TERMS: { heading: string; body: string }[] = [
  {
    heading: '一、服务说明',
    body: 'MoeKoe Music 是一款第三方音乐播放客户端，与酷狗音乐官方无隶属关系，不代表官方立场。本客户端仅提供界面与播放能力，音乐内容、账号体系与版权均归酷狗音乐及相应权利人所有。',
  },
  {
    heading: '二、账号与凭证',
    body: '你使用本人酷狗账号登录，登录凭证仅保存在本机安全存储中，不会上传至本应用作者的服务器。因账号共享、借用或交由他人使用设备造成的风险由你自行承担。',
  },
  {
    heading: '三、使用规范',
    body: '你承诺仅将本客户端用于个人正常收听，不进行批量抓取、商业分发、二次售卖或任何侵犯著作权的行为。不得利用本客户端从事违反法律法规的活动。',
  },
  {
    heading: '四、内容与版权',
    body: '应用内展示的歌曲、封面、歌词、MV 等内容的著作权归原权利人所有。本客户端不提供下载、破解或绕过付费的能力；如需更完整的功能与正版权益保障，请使用官方客户端。',
  },
  {
    heading: '五、免责声明',
    body: '本客户端按“现状”提供，不对可用性、连续性或数据准确性作任何明示或默示担保。因网络、第三方接口变更、设备环境等原因导致的服务中断或数据丢失，作者不承担责任。',
  },
  {
    heading: '六、协议变更',
    body: `本协议可能随功能调整更新，更新后在应用内公布即生效。更新日期：${UPDATED_AT}。若你不同意变更内容，应停止使用本客户端。`,
  },
];

const PRIVACY_POLICY: { heading: string; body: string }[] = [
  {
    heading: '一、我们处理哪些信息',
    body: '1. 酷狗账号信息：登录时由酷狗接口返回的 userid、token、昵称与头像，仅用于请求你的歌单、收藏与播放数据。\n2. 本机设备标识：为通过酷狗接口的设备校验，本机生成并保存一个设备标识与设备型号等基础参数。\n3. 播放与偏好数据：播放历史、音质偏好、主题设置等，用于在本机还原使用状态。',
  },
  {
    heading: '二、信息存放在哪里',
    body: '上述信息中的登录凭证与偏好设置保存在本机安全存储（iOS Keychain / Android Keystore 加密存储），不经过本应用作者的服务器。歌曲、歌单、播放历史等请求直接发往酷狗音乐接口。',
  },
  {
    heading: '三、信息用于什么目的',
    body: '仅用于实现播放、搜索、收藏、歌单管理、登录状态保持与界面偏好还原。不用于广告投放、用户画像或任何形式的对外销售。',
  },
  {
    heading: '四、权限使用说明',
    body: '麦克风：仅在“听歌识曲”功能中录音并提取音频特征用于识别，录音不保存、不上传原始音频文件。\n网络：用于访问酷狗音乐接口与加载封面、歌词。\n存储：仅在保存应用自身缓存与设置时使用。',
  },
  {
    heading: '五、第三方服务',
    body: '本客户端的音乐数据与账号能力由酷狗音乐提供，其数据处理受酷狗音乐自身隐私政策约束。使用本客户端即表示你同时知晓并接受该等第三方条款。',
  },
  {
    heading: '六、你的权利',
    body: '你可以随时在设置页退出登录，退出将清除本机保存的登录凭证。你也可以在系统设置中清除应用数据，以删除全部本机保存的信息。',
  },
  {
    heading: '七、未成年人保护',
    body: '若你是未成年人，应在监护人指导下阅读本政策并使用本客户端。本客户端不主动收集年龄、住址、联系方式等与收听无关的个人信息。',
  },
  {
    heading: '八、政策更新与联系',
    body: `本政策更新后在应用内公布即生效，更新日期：${UPDATED_AT}。如对隐私处理有疑问，可通过项目的公开仓库提交反馈。`,
  },
];

export default function TermsScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: string }>();
  const [doc, setDoc] = useState<DocType>(params.type === 'privacy' ? 'privacy' : 'user');

  const sections = doc === 'privacy' ? PRIVACY_POLICY : USER_TERMS;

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
          gap={16}>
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
            <Text color={palette.text} fontSize={22} fontWeight="800" letterSpacing={0.3}>
              {doc === 'privacy' ? '隐私政策' : '用户协议'}
            </Text>
          </XStack>

          <SegmentedControl
            options={DOC_OPTIONS}
            value={doc}
            onChange={(value) => setDoc(value === 'privacy' ? 'privacy' : 'user')}
          />

          <YStack
            backgroundColor={palette.card}
            borderRadius={20}
            borderWidth={StyleSheet.hairlineWidth}
            borderColor={palette.border}
            padding={16}
            gap={18}>
            {sections.map((section) => (
              <YStack key={section.heading} gap={8}>
                <Text color={palette.text} fontSize={15} fontWeight="700">
                  {section.heading}
                </Text>
                <Text color={palette.textSecondary} fontSize={13.5} lineHeight={22}>
                  {section.body}
                </Text>
              </YStack>
            ))}
          </YStack>

          <Text color={palette.textTertiary} fontSize={11.5} textAlign="center">
            更新日期 {UPDATED_AT} · MoeKoe Music 第三方客户端
          </Text>
        </YStack>
      </ScrollView>
    </View>
  );
}
