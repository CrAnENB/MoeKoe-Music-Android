import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { View } from 'tamagui';

type ArtworkProps = {
  uri: string | null | undefined;
  /** 固定边长；不传则铺满父容器（正方形）。 */
  size?: number;
  radius?: number;
  circle?: boolean;
};

export function Artwork({ uri, size, radius = 14, circle = false }: ArtworkProps) {
  const frameStyle = size
    ? { width: size, height: size, borderRadius: circle ? size / 2 : radius }
    : { width: '100%' as const, aspectRatio: 1, borderRadius: radius };

  return (
    <View style={[styles.frame, frameStyle]} bg="color-3" overflow="hidden">
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
  },
});
