import type { SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { decodeHTML } from 'entities';
import { useMemo, useRef, useState } from 'react';
import ReorderableList, {
  type ReorderableListRenderItemInfo,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';
import {
  Avatar,
  Button,
  H3,
  H4,
  Input,
  Paragraph,
  Separator,
  SizableText,
  View,
  XStack,
  YStack,
} from 'tamagui';

import { playerActions, usePlayer } from '@/features/player/store';
import { settingsActions, useSettings } from '@/features/settings/store';
import {
  Infinity as InfinityIcon,
  ListMusic as ListMusicIcon,
  Repeat1 as RepeatOneIcon,
  Repeat as RepeatIcon,
  Search as SearchIcon,
  Share2 as ShareIcon,
  Shuffle as ShuffleIcon,
  Trash2 as TrashIcon,
  X as XIcon,
} from '@/icons';

import { QueueRow, type QueueRowData } from './queue-row';

const ITEM_LAYOUT = (_: unknown, index: number) => ({
  length: 58,
  offset: 58 * index,
  index,
});

export function PlayerQueueView({ onShare }: { onShare: () => void }) {
  const { queue, index, mode, track } = usePlayer();
  const { autoNext } = useSettings();
  const [queueSearch, setQueueSearch] = useState('');
  const openRowRef = useRef<SwipeableMethods | null>(null);

  const filteredTracks = useMemo(() => {
    const keyword = queueSearch.trim().toLowerCase();
    const rows = queue.map((item, originalIndex) => ({ track: item, originalIndex }));
    if (!keyword) {
      return rows;
    }

    return rows.filter(
      ({ track: item }) =>
        item.title.toLowerCase().includes(keyword) || item.artist.toLowerCase().includes(keyword)
    );
  }, [queue, queueSearch]);

  const handleOpenRow = (ref: SwipeableMethods) => {
    if (openRowRef.current && openRowRef.current !== ref) {
      openRowRef.current.close();
    }
    openRowRef.current = ref;
  };

  const handleCloseRow = (ref: SwipeableMethods) => {
    if (openRowRef.current === ref) {
      openRowRef.current = null;
    }
  };

  const queueData: QueueRowData[] = filteredTracks.map((item) => ({
    ...item,
    key: item.track.hash || `track-${item.originalIndex}`,
  }));

  const renderItem = ({ item }: ReorderableListRenderItemInfo<QueueRowData>) => (
    <QueueRow
      item={item}
      isCurrentTrack={item.originalIndex === index}
      onOpenRow={handleOpenRow}
      onCloseRow={handleCloseRow}
    />
  );

  const shuffleOn = mode === 'shuffle';
  const repeatOn = mode === 'single';
  const searching = queueSearch.trim().length > 0;

  function clearExceptCurrent() {
    for (let i = queue.length - 1; i >= 0; i -= 1) {
      if (i !== index) {
        playerActions.removeAt(i);
      }
    }
  }

  return (
    <YStack flex={1} w="100%" gap="2">
      {track ? (
        <>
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
        </>
      ) : null}

      <XStack items="center" justify="space-between" gap="2" w="100%">
        <Button
          flex={1}
          size="sm"
          rounded="xl"
          bg={shuffleOn ? 'accent-background' : 'color-3'}
          color={shuffleOn ? 'white' : 'color-10'}
          scale="press:0.95"
          variant={shuffleOn ? undefined : 'quiet'}
          icon={<ShuffleIcon size={14} color={shuffleOn ? 'white' : 'color-10'} />}
          onPress={() => playerActions.setMode(shuffleOn ? 'sequence' : 'shuffle')}>
          <SizableText size="1" fontWeight="600" color={shuffleOn ? 'white' : 'color-10'}>
            随机
          </SizableText>
        </Button>

        <Button
          flex={1}
          size="sm"
          rounded="xl"
          bg={repeatOn ? 'accent-background' : 'color-3'}
          color={repeatOn ? 'white' : 'color-10'}
          scale="press:0.95"
          variant={repeatOn ? undefined : 'quiet'}
          icon={
            repeatOn ? (
              <RepeatOneIcon size={14} color="white" />
            ) : (
              <RepeatIcon size={14} color="color-10" />
            )
          }
          onPress={() => playerActions.setMode(repeatOn ? 'sequence' : 'single')}>
          <SizableText size="1" fontWeight="600" color={repeatOn ? 'white' : 'color-10'}>
            单曲循环
          </SizableText>
        </Button>

        <Button
          flex={1}
          size="sm"
          rounded="xl"
          bg={autoNext ? 'accent-background' : 'color-3'}
          color={autoNext ? 'white' : 'color-10'}
          scale="press:0.95"
          variant={autoNext ? undefined : 'quiet'}
          icon={<InfinityIcon size={14} color={autoNext ? 'white' : 'color-10'} />}
          onPress={() => settingsActions.setAutoNext(!autoNext)}>
          <SizableText size="1" fontWeight="600" color={autoNext ? 'white' : 'color-10'}>
            自动连播
          </SizableText>
        </Button>
      </XStack>

      <XStack justify="space-between" items="center" w="100%" px="1">
        <XStack items="center" gap="2">
          <H3 fontSize={20} fontWeight="700" letterSpacing={-0.3}>
            队列
          </H3>
          <View bg="color-4" px="2" py="0-5" rounded="full">
            <SizableText size="1" fontWeight="700" color="color-10">
              {queue.length}
            </SizableText>
          </View>
        </XStack>

        <Button
          size="xs"
          rounded="xl"
          px="2-5"
          bg="red-600"
          scale="press:0.94"
          variant="quiet"
          color="color-11"
          icon={<TrashIcon size={13} color="color-11" />}
          onPress={clearExceptCurrent}>
          清空
        </Button>
      </XStack>

      <XStack items="center" bg="color-3" rounded="xl" px="2-5" py="1" gap="2">
        <SearchIcon size={15} color="color-9" />
        <Input
          flex={1}
          placeholderTextColor="placeholder-color"
          size="sm"
          borderWidth={0}
          bg="transparent"
          color="color"
          placeholder="搜索队列..."
          value={queueSearch}
          onChangeText={setQueueSearch}
        />
        {queueSearch.length > 0 ? (
          <Button
            size="xs"
            variant="quiet"
            circular
            icon={<XIcon size={14} color="color-9" />}
            onPress={() => setQueueSearch('')}
          />
        ) : null}
      </XStack>

      {queueData.length > 0 ? (
        <ReorderableList<QueueRowData>
          data={queueData}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          getItemLayout={ITEM_LAYOUT}
          initialNumToRender={12}
          maxToRenderPerBatch={8}
          windowSize={5}
          updateCellsBatchingPeriod={50}
          shouldUpdateActiveItem
          onReorder={({ from, to }: ReorderableListReorderEvent) => {
            // 搜索过滤后的索引与真实队列不一致，过滤期间不落库。
            if (searching || from === to) {
              return;
            }
            const fromRow = queueData[from];
            const toRow = queueData[to];
            if (fromRow && toRow) {
              playerActions.moveAt(fromRow.originalIndex, toRow.originalIndex);
            }
          }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <Separator h={6} />}
          contentContainerStyle={{ paddingBottom: 16 }}
        />
      ) : (
        <YStack py="10" items="center" justify="center" gap="2">
          <ListMusicIcon size={36} color="color-9" />
          <Paragraph color="color-10" fontSize={15}>
            {searching ? '队列中没有匹配的歌曲' : '队列为空'}
          </Paragraph>
        </YStack>
      )}
    </YStack>
  );
}
