import {
  Button,
  ListItem,
  Paragraph,
  Separator,
  Sheet,
  SizableText,
  XStack,
  YStack,
} from 'tamagui';

import { formatClock } from '@/lib/format';
/** 可选时长(分钟),与桌面端常见档位一致。 */
const TIMER_OPTIONS = [15, 30, 45, 60, 90];

export function SleepTimerSheet({
  open,
  onOpenChange,
  deadlineMs,
  remainingMs,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deadlineMs: number | null;
  remainingMs: number;
  onSelect: (minutes: number | null) => void;
}) {
  const enabled = deadlineMs !== null;

  return (
    <Sheet
      modal
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={[45]}
      dismissOnSnapToBottom
      zIndex={100_000}
      transition="medium">
      <Sheet.Overlay transition="lazy" bg="shadow-6" opacity="enter:0 exit:0" />

      <Sheet.Container flex={1} p="4" gap="2-5">
        <Sheet.Handle bg="color-7" />
        <Sheet.Background
          borderTopLeftRadius="2xl"
          borderTopRightRadius="2xl"
          borderTopWidth={1}
          borderTopColor="border-color"
        />

        <YStack items="center" gap="1" mb="1-5">
          <SizableText fontSize={18} fontWeight="700" letterSpacing={-0.3}>
            定时关闭
          </SizableText>
          {enabled ? (
            <XStack items="center" columnGap="2">
              <Paragraph fontSize={13} color="accent-background" fontWeight="500">
                {formatClock(remainingMs)} 后暂停播放
              </Paragraph>
              <Button
                size="sm"
                rounded="full"
                bg="hover:color-3 press:color-4"
                color="red-700"
                scale="press:0.99"
                onPress={() => {
                  onSelect(null);
                  onOpenChange(false);
                }}>
                清除
              </Button>
            </XStack>
          ) : null}
        </YStack>

        <Separator borderColor="border-color" />

        <YStack w="100%" gap="1">
          {TIMER_OPTIONS.map((minutes) => (
            <ListItem
              key={minutes}
              items="center"
              size="sm"
              py="2-5"
              px="2"
              rounded="xl"
              bg="hover:color-3 press:color-4"
              scale="press:0.99"
              title={
                <SizableText fontSize={15} fontWeight="500" color="color">
                  {minutes} 分钟
                </SizableText>
              }
              onPress={() => {
                onSelect(minutes);
                onOpenChange(false);
              }}
            />
          ))}
        </YStack>
      </Sheet.Container>
    </Sheet>
  );
}
