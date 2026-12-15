import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioStream,
} from 'expo-audio';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  View as RNView,
  useWindowDimensions,
} from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, SizableText, Spinner, View, XStack, YStack } from 'tamagui';

import { BackButton, FloatingPlayer } from '@/components/sleek';
import { Artwork } from '@/components/ui/artwork';
import { TrackActionsSheet } from '@/components/ui/track-actions-sheet';
import { playerActions, useHasTrack } from '@/features/player/store';
import type { PlayerTrack } from '@/features/player/types';
import {
  buildRecognizePcm,
  recognizeAudio,
  RECOGNIZE_MAX_SECONDS,
  RECOGNIZE_SAMPLE_RATE,
  type PcmChunk,
  type RecognizeMatch,
} from '@/features/recognize/recognize-api';
import { usePalette } from '@/hooks/use-palette';
import {
  Mic as MicIcon,
  Play as PlayIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
} from '@/icons';

type Status = 'idle' | 'recording' | 'recognizing' | 'success' | 'failed';

/** 与 player/store 的全局播放配置保持一致，录音结束后恢复。 */
const PLAYBACK_AUDIO_MODE = {
  allowsRecording: false,
  playsInSilentMode: true,
  shouldPlayInBackground: true,
  interruptionMode: 'mixWithOthers',
} as const;

const RECORDING_AUDIO_MODE = {
  ...PLAYBACK_AUDIO_MODE,
  allowsRecording: true,
} as const;

const CARD_GAP = 14;
const FLOATING_PLAYER_HEIGHT = 76;

export default function RecognizeScreen() {
  const palette = usePalette();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hasTrack = useHasTrack();
  const { width: windowWidth } = useWindowDimensions();

  const [status, setStatus] = useState<Status>('idle');
  const [seconds, setSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [matches, setMatches] = useState<RecognizeMatch[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [actionTrack, setActionTrack] = useState<PlayerTrack | null>(null);

  const chunksRef = useRef<PcmChunk[]>([]);
  const capturingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);
  // 权限请求是异步的，期间 status 仍为 idle/failed，用同步锁防止连点重复 start
  const startingRef = useRef(false);
  // 每次开始识别自增；reset 也自增使晚到的旧结果失效
  const recognizeSeqRef = useRef(0);

  const { stream } = useAudioStream({
    sampleRate: RECOGNIZE_SAMPLE_RATE,
    channels: 1,
    encoding: 'int16',
    onBuffer: (buffer) => {
      if (capturingRef.current) {
        chunksRef.current.push({
          data: buffer.data,
          sampleRate: buffer.sampleRate,
          channels: buffer.channels,
        });
      }
    },
  });
  const streamRef = useRef(stream);
  useEffect(() => {
    streamRef.current = stream;
  }, [stream]);

  const [pulse] = useState(() => new Animated.Value(0));
  const [ripple] = useState(() => new Animated.Value(0));

  const recording = status === 'recording';
  const busy = status === 'recording' || status === 'recognizing';

  useEffect(() => {
    if (!recording) {
      pulse.setValue(0);
      ripple.setValue(0);
      return;
    }

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    const rippleLoop = Animated.loop(
      Animated.timing(ripple, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      })
    );
    pulseLoop.start();
    rippleLoop.start();
    return () => {
      pulseLoop.stop();
      rippleLoop.stop();
    };
  }, [recording, pulse, ripple]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      capturingRef.current = false;
      try {
        streamRef.current.stop();
      } catch {
        // 未开始录音时 stop 可能抛错，忽略
      }
      void setAudioModeAsync(PLAYBACK_AUDIO_MODE).catch(() => undefined);
    };
  }, []);

  function clearTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startRecording() {
    if (busy || startingRef.current) {
      return;
    }
    startingRef.current = true;
    try {
      try {
        let permission = await getRecordingPermissionsAsync();
        if (!permission.granted) {
          permission = await requestRecordingPermissionsAsync();
        }
        if (!permission.granted) {
          setStatus('failed');
          setErrorMsg('需要麦克风权限才能识曲，请在系统设置中允许');
          return;
        }
      } catch {
        setStatus('failed');
        setErrorMsg('无法获取麦克风权限');
        return;
      }

      // 录音时暂停自家播放，避免识别到正在播的歌
      playerActions.pause();

      chunksRef.current = [];
      setMatches([]);
      setSelectedIndex(0);
      setErrorMsg('');
      setSeconds(0);

      try {
        await setAudioModeAsync(RECORDING_AUDIO_MODE);
        await stream.start();
      } catch (error) {
        void setAudioModeAsync(PLAYBACK_AUDIO_MODE).catch(() => undefined);
        setStatus('failed');
        setErrorMsg(error instanceof Error ? error.message : '无法启动录音');
        return;
      }

      capturingRef.current = true;
      setStatus('recording');
      clearTimer();
      secondsRef.current = 0;
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= RECOGNIZE_MAX_SECONDS) {
          stopRecording();
        }
      }, 1000);
    } finally {
      startingRef.current = false;
    }
  }

  function stopRecording() {
    if (!capturingRef.current) {
      return;
    }

    clearTimer();
    capturingRef.current = false;
    try {
      stream.stop();
    } catch {
      // 忽略重复 stop
    }
    void setAudioModeAsync(PLAYBACK_AUDIO_MODE).catch(() => undefined);
    void runRecognize();
  }

  async function runRecognize() {
    const pcm = buildRecognizePcm(chunksRef.current);
    const seq = ++recognizeSeqRef.current;

    // 少于 1 秒的样本基本识别不出来
    if (pcm.byteLength < RECOGNIZE_SAMPLE_RATE * 2) {
      setStatus('failed');
      setErrorMsg('没有录到足够的声音，请靠近音源重试');
      return;
    }

    setStatus('recognizing');
    try {
      const result = await recognizeAudio(pcm);
      if (seq !== recognizeSeqRef.current) {
        return;
      }

      if (result.length) {
        setMatches(result);
        setSelectedIndex(0);
        setStatus('success');
      } else {
        setStatus('failed');
        setErrorMsg('未识别到歌曲，请靠近音源重试');
      }
    } catch {
      if (seq !== recognizeSeqRef.current) {
        return;
      }
      setStatus('failed');
      setErrorMsg('识别过程出错，请检查网络后重试');
    }
  }

  function toggleRecording() {
    if (status === 'recording') {
      stopRecording();
    } else {
      void startRecording();
    }
  }

  function reset() {
    clearTimer();
    capturingRef.current = false;
    secondsRef.current = 0;
    recognizeSeqRef.current += 1;
    setStatus('idle');
    setMatches([]);
    setSelectedIndex(0);
    setErrorMsg('');
    setSeconds(0);
  }

  function searchMatch(track: PlayerTrack) {
    router.push({ pathname: '/search', params: { q: `${track.title} ${track.artist}` } });
  }

  const statusText =
    status === 'recording'
      ? `正在聆听 ${seconds}s`
      : status === 'recognizing'
        ? '识别中，请稍候…'
        : status === 'failed'
          ? errorMsg || '未识别到歌曲'
          : '靠近音源，点击按钮开始识别';

  const contentWidth = Math.min(windowWidth, 800);
  const cardWidth = Math.min(contentWidth - 104, 300);
  const sidePadding = Math.max(0, (windowWidth - cardWidth) / 2);
  const bottomInset = insets.bottom + (hasTrack ? FLOATING_PLAYER_HEIGHT + 24 : 0);

  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.85] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.35, 0] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });

  function handleCarouselScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (cardWidth + CARD_GAP));
    setSelectedIndex(Math.max(0, Math.min(matches.length - 1, index)));
  }

  return (
    <View flex={1} bg="background">
      <YStack flex={1} pt={insets.top + 4}>
        <XStack self="center" width="100%" maxWidth={800} items="center" gap="3" px="3">
          <BackButton />
          <SizableText fontSize={19} fontWeight="800" letterSpacing={-0.3}>
            听歌识曲
          </SizableText>
        </XStack>

        {status === 'success' && matches.length ? (
          <YStack flex={1} justify="center" gap="5" pb={bottomInset + 40}>
            <YStack items="center" gap="1">
              <SizableText fontSize={16} fontWeight="700">
                为你找到 {matches.length} 个结果
              </SizableText>
              <SizableText color="color-9" fontSize={12.5}>
                左右滑动查看其他匹配
              </SizableText>
            </YStack>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + CARD_GAP}
              decelerationRate="fast"
              onMomentumScrollEnd={handleCarouselScroll}
              contentContainerStyle={{
                paddingHorizontal: sidePadding,
                gap: CARD_GAP,
                alignItems: 'center',
              }}
              style={{ flexGrow: 0 }}>
              {matches.map((match, index) => (
                <YStack
                  key={`${match.track.hash}-${index}`}
                  width={cardWidth}
                  rounded="2xl"
                  overflow="hidden"
                  bg="color-2">
                  <RNView>
                    <Artwork uri={match.track.coverUrl} radius={0} />
                    {match.confidence > 0 ? (
                      <XStack
                        position="absolute"
                        top={10}
                        right={10}
                        px="2"
                        py="1"
                        rounded="full"
                        bg="rgba(0, 0, 0, 0.45)">
                        <SizableText color="#FFFFFF" fontSize={11} fontWeight="700">
                          匹配度 {Math.round(match.confidence * 100)}%
                        </SizableText>
                      </XStack>
                    ) : null}
                  </RNView>

                  <YStack px="4" py="3-5" gap="0-5" items="center">
                    <SizableText
                      fontSize={16.5}
                      fontWeight="800"
                      numberOfLines={1}
                      text="center">
                      {match.track.title}
                    </SizableText>
                    <SizableText color="color-10" fontSize={13} numberOfLines={1}>
                      {match.track.artist}
                    </SizableText>
                    {match.track.album ? (
                      <SizableText color="color-9" fontSize={12} numberOfLines={1}>
                        {match.track.album}
                      </SizableText>
                    ) : null}

                    <XStack mt="3" items="center" gap="2-5" self="stretch">
                      <Button
                        flex={1}
                        h={40}
                        rounded="full"
                        bg="accent-background"
                        color="white"
                        fontSize={13.5}
                        fontWeight="700"
                        icon={<PlayIcon size={14} color="white" />}
                        scale="press:0.97"
                        onPress={() => void playerActions.playTrackNow(match.track)}>
                        播放
                      </Button>
                      <Button
                        w={40}
                        h={40}
                        circular
                        variant="quiet"
                        bg="color-3"
                        scale="press:0.94"
                        icon={<PlusIcon size={19} color="color" />}
                        onPress={() => setActionTrack(match.track)}
                      />
                      <Button
                        w={40}
                        h={40}
                        circular
                        variant="quiet"
                        bg="color-3"
                        scale="press:0.94"
                        icon={<SearchIcon size={17} color="color" />}
                        onPress={() => searchMatch(match.track)}
                      />
                    </XStack>
                  </YStack>
                </YStack>
              ))}
            </ScrollView>

            {matches.length > 1 ? (
              <XStack justify="center" gap="1-5">
                {matches.map((match, index) => (
                  <View
                    key={`${match.track.hash}-dot-${index}`}
                    width={index === selectedIndex ? 16 : 6}
                    height={6}
                    rounded="full"
                    bg={index === selectedIndex ? 'accent-background' : 'color-4'}
                  />
                ))}
              </XStack>
            ) : null}

            <XStack justify="center" items="center" gap="1">
              <SizableText color="color-9" fontSize={13}>
                没有找到满意的结果？
              </SizableText>
              <SizableText
                color="accent-background"
                fontSize={13.5}
                fontWeight="700"
                cursor="pointer"
                opacity="press:0.6"
                onPress={reset}
                suppressHighlighting>
                重新识别
              </SizableText>
            </XStack>
          </YStack>
        ) : (
          <YStack flex={1} items="center" justify="center" gap="8" px="8" pb={bottomInset + 60}>
            <SizableText
              color={status === 'failed' ? palette.danger : 'color-10'}
              fontSize={14.5}
              text="center">
              {statusText}
            </SizableText>

            <RNView style={styles.buttonStage}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.ripple,
                  { backgroundColor: palette.accent, opacity: rippleOpacity, transform: [{ scale: rippleScale }] },
                ]}
              />
              <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
                <XStack
                  w={136}
                  h={136}
                  rounded="full"
                  overflow="hidden"
                  items="center"
                  justify="center"
                  bg={recording ? '#F0424B' : 'accent-background'}
                  cursor="pointer"
                  opacity={`${status === 'recognizing' ? 0.65 : 1} press:0.92`}
                  scale="press:0.96"
                  onPress={status === 'recognizing' ? undefined : toggleRecording}>
                  {status === 'recognizing' ? (
                    <Spinner size="large" color="#FFFFFF" />
                  ) : recording ? (
                    <View w={40} h={40} rounded="lg" bg="#FFFFFF" />
                  ) : (
                    <MicIcon size={46} color="#FFFFFF" />
                  )}
                </XStack>
              </Animated.View>
            </RNView>

            <YStack items="center" gap="2-5">
              {status === 'failed' ? (
                <SizableText
                  color="accent-background"
                  fontSize={14}
                  fontWeight="700"
                  cursor="pointer"
                  opacity="press:0.6"
                  onPress={() => void startRecording()}
                  suppressHighlighting>
                  重新识别
                </SizableText>
              ) : (
                <SizableText color="color-9" fontSize={12.5} text="center">
                  {recording
                    ? `最长录制 ${RECOGNIZE_MAX_SECONDS} 秒，可点击提前结束`
                    : '识别外放中的歌曲，人声哼唱可能无法识别'}
                </SizableText>
              )}
            </YStack>
          </YStack>
        )}
      </YStack>

      <TrackActionsSheet
        open={Boolean(actionTrack)}
        onOpenChange={(open) => {
          if (!open) {
            setActionTrack(null);
          }
        }}
        track={actionTrack}
      />

      {hasTrack ? (
        <YStack position="absolute" left={0} right={0} bottom={insets.bottom + 8}>
          <FloatingPlayer />
        </YStack>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  buttonStage: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ripple: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
  },
});
