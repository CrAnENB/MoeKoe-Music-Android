import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, Text, XStack, YStack } from 'tamagui';

import { QUALITY_OPTIONS, getQualityLabel, type AudioQuality } from '@/features/player/quality';
import { usePalette } from '@/hooks/use-palette';

type QualitySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: AudioQuality;
  onSelect: (value: AudioQuality) => void;
};

export function QualitySheet({ open, onOpenChange, value, onSelect }: QualitySheetProps) {
  const palette = usePalette();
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
            音质选择
          </Text>
          <Text color={palette.textTertiary} fontSize={12}>
            当前：{getQualityLabel(value)}
          </Text>
        </YStack>

        <YStack paddingHorizontal={12} paddingBottom={16} gap={2}>
          {QUALITY_OPTIONS.map((option) => {
            const active = option.value === value;
            return (
              <XStack
                key={option.value}
                height={50}
                alignItems="center"
                gap={12}
                paddingHorizontal={12}
                borderRadius={14}
                backgroundColor={active ? palette.accentSoft : 'transparent'}
                transition="quickest"
                pressStyle={{ opacity: 0.65 }}
                onPress={() => onSelect(option.value)}>
                <Text
                  flex={1}
                  color={active ? palette.accent : palette.text}
                  fontSize={14.5}
                  fontWeight={active ? '700' : '500'}
                  numberOfLines={1}>
                  {option.label}
                </Text>
                {active ? (
                  <Ionicons name="checkmark-circle" size={20} color={palette.accent} />
                ) : null}
              </XStack>
            );
          })}
        </YStack>
      </Sheet.Frame>
    </Sheet>
  );
}
