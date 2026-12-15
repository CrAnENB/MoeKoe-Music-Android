import { decodeHTML } from 'entities';
import { useWindowDimensions } from 'react-native';
import { Button, H2, Image, Paragraph, XStack, YStack } from 'tamagui';

import type { PlayerTrack } from '@/features/player/types';
import { Heart as HeartIcon, Share2 as ShareIcon } from '@/icons';

export function PlayerMainView({
  track,
  isLiked,
  onToggleLike,
  onShare,
}: {
  track: PlayerTrack;
  isLiked: boolean;
  onToggleLike: () => void;
  onShare: () => void;
}) {
  const { width } = useWindowDimensions();
  const coverSize = Math.min(320, width - 96);

  return (
    <YStack flex={1} justify="space-evenly" items="center" w="100%" py="2">
      <YStack
        rounded="2xl"
        overflow="hidden"
        boxShadow="0 8px 32px shadow-color"
        borderWidth={1}
        borderColor="border-color">
        <Image src={track.coverUrl ?? undefined} w={coverSize} h={coverSize} />
      </YStack>

      <XStack justify="space-between" items="center" w="100%" px="1" pt="1">
        <YStack flex={1} overflow="hidden" pr="2">
          <H2 fontSize={26} fontWeight="800" letterSpacing={-0.6} numberOfLines={1}>
            {decodeHTML(track.title || '')}
          </H2>
          <Paragraph color="color-10" fontSize={15} numberOfLines={1} pt="1" fontWeight="500">
            {decodeHTML(track.artist || '')}
          </Paragraph>
        </YStack>

        <XStack items="center" gap="0-5">
          <Button
            icon={
              <HeartIcon
                size={22}
                color={isLiked ? 'accent-background' : 'color-9'}
                fill={isLiked ? 'accent-background' : 'transparent'}
              />
            }
            color={isLiked ? 'accent-background' : 'color-9'}
            size="md"
            scale="press:0.88"
            scaleIcon={1.2}
            variant="quiet"
            circular
            onPress={onToggleLike}
          />
          <Button
            icon={<ShareIcon size={22} color="color-9" />}
            size="md"
            scale="press:0.88"
            scaleIcon={1.2}
            variant="quiet"
            circular
            onPress={onShare}
          />
        </XStack>
      </XStack>
    </YStack>
  );
}
