import { useRouter } from 'expo-router';
import { Button, View } from 'tamagui';

import { ChevronDown as ChevronDownIcon } from '@/icons';

export function BackButton() {
  const router = useRouter();

  return (
    <Button
      size="sm"
      circular
      variant="quiet"
      scale="press:0.9"
      w={40}
      h={40}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <View rotate="90deg">
        <ChevronDownIcon size={22} color="color" />
      </View>
    </Button>
  );
}
