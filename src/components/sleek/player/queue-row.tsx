import { decodeHTML } from 'entities';
import { Avatar, SizableText, XStack, YStack, ZStack } from 'tamagui';

import type { PlayerTrack } from '@/features/player/types';
import { AudioWaveform as AudioWaveformIcon, X as XIcon } from '@/icons';
import { formatClock } from '@/lib/format';

export type QueueRowData = {
  track: PlayerTrack;
  originalIndex: number;
  key: string;
};

export function QueueRow({
  item,
  isCurrentTrack,
  onPlay,
  onRemove,
}: {
  item: QueueRowData;
  isCurrentTrack: boolean;
  onPlay: () => void;
  onRemove: () => void;
}) {
  const { track } = item;

  return (
    <XStack
      items="center"
      justify="space-between"
      w="100%"
      h={58}
      py="1-5"
      px="2-5"
      rounded="xl"
      bg={isCurrentTrack ? 'color-3' : 'color-1'}
      scale="press:0.99"
      cursor="pointer"
      onPress={onPlay}>
      <XStack items="center" gap="2-5" flex={1} overflow="hidden" pr="2">
        <ZStack w={46} h={46} items="center" justify="center">
          <Avatar size={46} rounded="lg">
            <Avatar.Image src={track.coverUrl ?? undefined} />
            <Avatar.Fallback bg="color-4" rounded="lg" />
          </Avatar>
          {isCurrentTrack ? (
            <YStack
              position="absolute"
              inset={0}
              bg="rgba(0, 0, 0, 0.55)"
              rounded="lg"
              items="center"
              justify="center"
              pointerEvents="none">
              <AudioWaveformIcon size={18} color="accent-background" />
            </YStack>
          ) : null}
        </ZStack>

        <YStack flex={1} overflow="hidden">
          <SizableText
            fontSize={15}
            fontWeight={isCurrentTrack ? '700' : '600'}
            letterSpacing={-0.1}
            color={isCurrentTrack ? 'accent-background' : 'color'}
            numberOfLines={1}>
            {decodeHTML(track.title || '')}
          </SizableText>
          <SizableText fontSize={12} color="color-9" numberOfLines={1}>
            {decodeHTML(track.artist || '')}
          </SizableText>
        </YStack>
      </XStack>

      <XStack items="center" gap="2">
        <SizableText fontSize={12} color="color-9" fontWeight="500">
          {formatClock(track.durationMs ?? 0)}
        </SizableText>
        <XStack
          p="1-5"
          rounded="full"
          cursor="pointer"
          opacity="hover:0.8 press:0.6"
          onPress={(event) => {
            event.stopPropagation();
            onRemove();
          }}>
          <XIcon size={16} color="color-9" />
        </XStack>
      </XStack>
    </XStack>
  );
}
