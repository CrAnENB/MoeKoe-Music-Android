import { SizableText, XStack } from 'tamagui';

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** 胶囊分段切换。 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <XStack p="1" rounded="xl" bg="color-3">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <XStack
            key={option.value}
            flex={1}
            h={36}
            items="center"
            justify="center"
            rounded="lg"
            bg={active ? 'color-1' : 'transparent'}
            cursor="pointer"
            opacity="hover:0.9 press:0.7"
            onPress={() => onChange(option.value)}>
            <SizableText
              color={active ? 'color' : 'color-9'}
              fontSize={13.5}
              fontWeight={active ? '700' : '500'}>
              {option.label}
            </SizableText>
          </XStack>
        );
      })}
    </XStack>
  );
}
