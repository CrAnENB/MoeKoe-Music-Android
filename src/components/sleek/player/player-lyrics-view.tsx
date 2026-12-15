import { decodeHTML } from 'entities';
import { Avatar, Button, H4, Paragraph, Separator, XStack, YStack } from 'tamagui';

import { LyricsView } from '@/components/ui/lyrics-view';
import type { LyricLine, LyricsStatus, PlayerTrack } from '@/features/player/types';
import { Share2 as ShareIcon } from '@/icons';

export function PlayerLyricsView({
  track,
  lines,
  status,
  onSeekLine,
  onRetry,
  onShare,
}: {
  track: PlayerTrack;
  lines: LyricLine[];
  status: LyricsStatus;
  onSeekLine: (line: LyricLine) => void;
  onRetry: () => void;
  onShare: () => void;
}) {
  return (
    <YStack flex={1} w="100%" gap="2">
      <XStack justify="space-between" items="center" w="100%" px="1" pb="1">
        <XStack items="center" gap="2-5" flex={1} overflow="hidden" pr="2">
          <Avatar size={46} rounded="lg">
            <Avatar.Image src={track.coverUrl ?? undefined} />
            <Avatar.Fallback bg="color-4" rounded="lg" />
          </Avatar>
          <YStack flex={1} overflow="hidden">
            <H4 fontSize={16} fontWeight="700" letterSpacing={-0.2} numberOfLines={1}>
              {decodeHTML(track.title || '')}
            </H4>
            <Paragraph color="color-10" fontSize={13} numberOfLines={1} mt="0-5">
              {decodeHTML(track.artist || '')}
            </Paragraph>
          </YStack>
        </XStack>

        <Button
          icon={<ShareIcon size={22} color="color-9" />}
          size="sm"
          scale="press:0.88"
          scaleIcon={1.2}
          variant="quiet"
          circular
          onPress={onShare}
        />
      </XStack>

      <Separator borderColor="border-color" />

      <YStack flex={1}>
        <LyricsView lines={lines} status={status} onSeekLine={onSeekLine} onRetry={onRetry} />
      </YStack>
    </YStack>
  );
}
