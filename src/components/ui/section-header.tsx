import { SizableText, XStack, YStack } from 'tamagui';

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeader({ title, subtitle, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <XStack items="flex-end" justify="space-between" gap="3">
      <YStack flex={1} gap="0-5">
        <SizableText fontSize={18} fontWeight="700" letterSpacing={-0.2}>
          {title}
        </SizableText>
        {subtitle ? (
          <SizableText color="color-9" fontSize={12}>
            {subtitle}
          </SizableText>
        ) : null}
      </YStack>
      {actionLabel && onAction ? (
        <SizableText
          color="accent-background"
          fontSize={13.5}
          fontWeight="600"
          py="1"
          cursor="pointer"
          opacity="hover:0.85 press:0.6"
          onPress={onAction}
          suppressHighlighting>
          {actionLabel}
        </SizableText>
      ) : null}
    </XStack>
  );
}
