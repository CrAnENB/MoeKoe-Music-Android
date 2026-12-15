import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, SizableText, XStack, YStack } from 'tamagui';

import { QUALITY_OPTIONS, getQualityLabel, type AudioQuality } from '@/features/player/quality';
import { Check as CheckIcon } from '@/icons';

type QualitySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: AudioQuality;
  onSelect: (value: AudioQuality) => void;
};

export function QualitySheet({ open, onOpenChange, value, onSelect }: QualitySheetProps) {
  const insets = useSafeAreaInsets();
  const frameBottomPadding = Math.max(insets.bottom, 16) + 6;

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
        opacity="enter:0 exit:0"
      />
      <Sheet.Handle bg="color-4" w={40} self="center" />
      <Sheet.Container
        bg="color-2"
        borderTopLeftRadius={26}
        borderTopRightRadius={26}
        paddingTop="3"
        paddingBottom={frameBottomPadding}>
        <YStack gap="0-5" px="4" pb="3">
          <SizableText fontSize={17} fontWeight="700">
            音质选择
          </SizableText>
          <SizableText color="color-9" fontSize={12}>
            当前：{getQualityLabel(value)}
          </SizableText>
        </YStack>

        <YStack px="3" pb="4" gap="0-5">
          {QUALITY_OPTIONS.map((option) => {
            const active = option.value === value;
            return (
              <XStack
                key={option.value}
                h={50}
                items="center"
                gap="3"
                px="3"
                rounded="xl"
                bg={active ? 'color-3' : 'transparent'}
                cursor="pointer"
                opacity="hover:0.9 press:0.65"
                onPress={() => onSelect(option.value)}>
                <SizableText
                  flex={1}
                  color={active ? 'accent-background' : 'color'}
                  fontSize={14.5}
                  fontWeight={active ? '700' : '500'}
                  numberOfLines={1}>
                  {option.label}
                </SizableText>
                {active ? <CheckIcon size={18} color="accent-background" /> : null}
              </XStack>
            );
          })}
        </YStack>
      </Sheet.Container>
    </Sheet>
  );
}
