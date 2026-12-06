import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, Text, XStack, YStack } from 'tamagui';

import { usePalette } from '@/hooks/use-palette';

type SleepTimerSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 已启用的截止时间戳,null 表示未启用。 */
  deadlineMs: number | null;
  /** 剩余毫秒,由状态层每秒刷新。 */
  remainingMs: number;
  onSelect: (minutes: number | null) => void;
};

/** 可选时长(分钟),与桌面端常见档位一致。 */
const SLEEP_OPTIONS = [15, 30, 45, 60, 90];

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function SleepTimerSheet({
  open,
  onOpenChange,
  deadlineMs,
  remainingMs,
  onSelect,
}: SleepTimerSheetProps) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const frameBottomPadding = Math.max(insets.bottom, 16) + 6;
  const enabled = deadlineMs !== null;

  return (
    <Sheet
      modal={false}
      open={open}
      onOpenChange={onOpenChange}
      snapPointsMode="fit"
      dismissOnSnapToBottom
      transition="medium"
      zIndex={100000}>
      <Sheet.Overlay
        transition="quick"
        backgroundColor="rgba(8, 8, 14, 0.42)"
        enterStyle={{ opacity: 0 }}
        exitStyle={{ opacity: 0 }}
      />
      <Sheet.Handle backgroundColor={palette.cardAlt} width={40} alignSelf="center" />
      <Sheet.Frame
        backgroundColor={palette.card}
        borderTopLeftRadius={26}
        borderTopRightRadius={26}
        paddingTop="$3"
        paddingBottom={frameBottomPadding}>
        <YStack gap={2} paddingHorizontal="$4" paddingBottom="$3">
          <Text color={palette.text} fontSize={17} fontWeight="700">
            定时关闭
          </Text>
          <Text color={palette.textTertiary} fontSize={12}>
            {enabled ? `当前：还剩 ${formatRemaining(remainingMs)}` : '到点后自动暂停播放'}
          </Text>
        </YStack>

        <YStack paddingHorizontal={12} paddingBottom={16} gap={2}>
          {SLEEP_OPTIONS.map((minutes) => (
            <XStack
              key={minutes}
              height={50}
              alignItems="center"
              gap={12}
              paddingHorizontal={12}
              borderRadius={14}
              transition="quickest"
              pressStyle={{ opacity: 0.65 }}
              onPress={() => {
                onSelect(minutes);
                onOpenChange(false);
              }}>
              <Text flex={1} color={palette.text} fontSize={14.5} fontWeight="500">
                {minutes} 分钟
              </Text>
            </XStack>
          ))}

          {enabled ? (
            <XStack
              height={50}
              alignItems="center"
              gap={12}
              paddingHorizontal={12}
              borderRadius={14}
              transition="quickest"
              pressStyle={{ opacity: 0.65 }}
              onPress={() => {
                onSelect(null);
                onOpenChange(false);
              }}>
              <Text flex={1} color={palette.danger} fontSize={14.5} fontWeight="600">
                关闭定时
              </Text>
            </XStack>
          ) : null}
        </YStack>
      </Sheet.Frame>
    </Sheet>
  );
}
