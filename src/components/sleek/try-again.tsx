import { Button, H2, Paragraph, YStack } from 'tamagui';

export function TryAgain({ refresh }: { refresh: () => void }) {
  return (
    <YStack bg="background" flex={1} items="center" justify="center" gap="3" p="4">
      <H2 fontSize={20} fontWeight="700" letterSpacing={-0.3} text="center">
        数据加载失败
      </H2>
      <Paragraph fontSize={14} color="color-9" text="center">
        请检查网络连接后重试
      </Paragraph>
      <Button
        size="sm"
        bg="accent-background"
        color="white"
        rounded="full"
        px="5"
        fontWeight="600"
        scale="press:0.96"
        onPress={refresh}>
        重试
      </Button>
    </YStack>
  );
}
