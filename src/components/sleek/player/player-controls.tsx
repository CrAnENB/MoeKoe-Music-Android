import { useState } from 'react';
import { Button, SizableText, Slider, Spinner, XStack, YStack } from 'tamagui';

import {
  playerActions,
  usePlayer,
  usePlayerProgress,
  usePlayerSleep,
} from '@/features/player/store';
import {
  Disc as DiscIcon,
  LetterText as LetterTextIcon,
  ListMusic as ListMusicIcon,
  Pause as PauseIcon,
  Play as PlayIcon,
  SkipBack as SkipBackIcon,
  SkipForward as SkipForwardIcon,
  Timer as TimerIcon,
} from '@/icons';
import { formatClock } from '@/lib/format';

import { SleepTimerSheet } from './sleep-timer-sheet';

export type ViewMode = 'lyrics' | 'player' | 'queue';

const NAV_CONFIG: { mode: ViewMode; label: string; icon: typeof LetterTextIcon }[] = [
  { mode: 'lyrics', label: '歌词', icon: LetterTextIcon },
  { mode: 'player', label: '播放器', icon: DiscIcon },
  { mode: 'queue', label: '队列', icon: ListMusicIcon },
];

export function PlayerControls({
  viewMode,
  tracksCount,
  onSelectMode,
}: {
  viewMode: ViewMode;
  tracksCount: number;
  onSelectMode: (mode: ViewMode) => void;
}) {
  const { playing, buffering, loading, rate } = usePlayer();
  const { positionMs, durationMs } = usePlayerProgress();
  const sleep = usePlayerSleep();
  const [isSliding, setIsSliding] = useState(false);
  const [slidingValue, setSlidingValue] = useState(0);
  const [sleepTimerSheetOpen, setSleepTimerSheetOpen] = useState(false);

  const totalDuration = Math.max(durationMs, 1);
  const currentPosition = isSliding ? slidingValue : positionMs;
  const busy = loading || buffering;

  return (
    <YStack w="100%" gap="4" pt="1">
      <XStack items="center" gap="2" w="100%">
        <SizableText fontSize={12} color="color-9" fontWeight="600" minW={40} text="right">
          {formatClock(currentPosition)}
        </SizableText>

        <Slider
          flex={1}
          orientation="horizontal"
          value={[Math.min(currentPosition, totalDuration)]}
          max={totalDuration}
          step={250}
          disabled={!durationMs}
          onSlideStart={() => {
            setIsSliding(true);
            setSlidingValue(positionMs);
          }}
          onValueChange={(values) => {
            setIsSliding(true);
            setSlidingValue(values[0]);
          }}
          onSlideEnd={(_, endValue) => {
            const seekTarget = typeof endValue === 'number' ? endValue : slidingValue;
            setIsSliding(false);
            playerActions.seekToMs(seekTarget);
          }}>
          <Slider.Track bg="color-4" h={4} rounded="full">
            <Slider.TrackActive bg="accent-background" rounded="full" />
          </Slider.Track>
          <Slider.Thumb size="sm" index={0} circular bg="accent-background" />
        </Slider>

        <SizableText fontSize={12} color="color-9" fontWeight="600" minW={44}>
          -{formatClock(Math.max(0, durationMs - currentPosition))}
        </SizableText>
      </XStack>

      <XStack justify="space-between" items="center" w="100%" px="1">
        <Button
          size="sm"
          circular
          variant="quiet"
          color="color-9"
          scale="press:0.88"
          scaleIcon={1.2}
          onPress={() => playerActions.cycleRate()}
          w={44}
          h={44}>
          <SizableText fontSize={13} fontWeight="700" color="color-9">
            {rate}x
          </SizableText>
        </Button>

        <Button
          icon={SkipBackIcon}
          size="lg"
          variant="quiet"
          circular
          color="color"
          scale="press:0.88"
          scaleIcon={1.3}
          onPress={() => playerActions.previous()}
        />

        <Button
          icon={
            busy ? (
              <Spinner size="large" color="white" />
            ) : playing ? (
              PauseIcon
            ) : (
              PlayIcon
            )
          }
          size="xl"
          circular
          bg="accent-background hover:accent-background"
          color="white"
          scale="press:0.92"
          scaleIcon={1.5}
          boxShadow="0 4px 16px rgba(0, 100, 255, 0.4)"
          disabled={busy}
          onPress={() => playerActions.toggle()}
        />

        <Button
          icon={SkipForwardIcon}
          size="lg"
          variant="quiet"
          circular
          color="color"
          scale="press:0.88"
          scaleIcon={1.3}
          onPress={() => playerActions.next()}
        />

        <Button
          icon={
            <TimerIcon
              size={20}
              color={sleep.deadlineMs ? 'accent-background' : 'color-9'}
            />
          }
          size="sm"
          variant="quiet"
          circular
          scaleIcon={1.3}
          onPress={() => setSleepTimerSheetOpen(true)}
          w={44}
          h={44}>
          {sleep.deadlineMs ? (
            <SizableText fontSize={11} fontWeight="700" color="accent-background" ml="0-5">
              {Math.max(1, Math.ceil(sleep.remainingMs / 60_000))}分
            </SizableText>
          ) : null}
        </Button>
      </XStack>

      <XStack justify="space-between" items="center" w="100%" gap="2">
        {NAV_CONFIG.map(({ mode, label, icon: Icon }) => {
          const isActive = viewMode === mode;
          const displayLabel = mode === 'queue' ? `${label} (${tracksCount})` : label;

          return (
            <Button
              key={mode}
              icon={<Icon size={15} color={isActive ? 'white' : 'color-10'} />}
              size="sm"
              scale="press:0.92"
              variant={isActive ? undefined : 'quiet'}
              bg={isActive ? 'accent-background hover:accent-background' : 'color-3 hover:color-4'}
              borderColor={isActive ? 'accent-background' : 'transparent'}
              borderWidth={1}
              color={isActive ? 'white' : 'color-9'}
              rounded="full"
              px="3"
              h={36}
              flex={1}
              onPress={() => onSelectMode(mode)}>
              <SizableText fontSize={13} fontWeight="600" color={isActive ? 'white' : 'color-10'}>
                {displayLabel}
              </SizableText>
            </Button>
          );
        })}
      </XStack>

      <SleepTimerSheet
        open={sleepTimerSheetOpen}
        onOpenChange={setSleepTimerSheetOpen}
        deadlineMs={sleep.deadlineMs}
        remainingMs={sleep.remainingMs}
        onSelect={(minutes) => playerActions.setSleepTimer(minutes)}
      />
    </YStack>
  );
}
