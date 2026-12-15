import type { JSX } from 'react';

import { decodeHTML } from 'entities';
import { router, type RelativePathString } from 'expo-router';
import { Avatar, ListItem, SizableText, XStack } from 'tamagui';

import { MoreVertical as MoreVerticalIcon } from '@/icons';
import { formatClock } from '@/lib/format';

export type MediaListItemProps = {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  durationMs?: number;
  trackNumber?: number;
  /** 当前播放曲目：标题用强调色。 */
  active?: boolean;
  circle?: boolean;
  /** 点击整行的行为；缺省时按 href 跳转。 */
  onPress?: () => void;
  href?: string;
  /** 右侧更多按钮；不传则不渲染。 */
  onPressMore?: () => void;
  iconAfterOverride?: JSX.Element;
};

export function MediaListItem({
  title,
  subtitle,
  image,
  durationMs,
  trackNumber,
  active = false,
  circle,
  onPress,
  href,
  onPressMore,
  iconAfterOverride,
}: MediaListItemProps) {
  const handlePress = onPress ?? (href ? () => router.push(href as RelativePathString) : undefined);

  return (
    <ListItem
      w="100%"
      items="center"
      size="3"
      py="1-5"
      px="2"
      gap="2-5"
      bg="hover:color-3 press:color-4"
      scale="press:0.99"
      rounded="xl"
      cursor="pointer"
      onPress={handlePress}
      icon={
        <XStack items="center" gap="2">
          {trackNumber !== undefined ? (
            <SizableText fontSize={12} color="color-9" w={20} text="right" fontWeight="500">
              {trackNumber < 10 ? `0${trackNumber}` : trackNumber}
            </SizableText>
          ) : null}
          <Avatar size={46} circular={circle} rounded={circle ? undefined : 'lg'}>
            <Avatar.Image src={image ?? undefined} />
            <Avatar.Fallback bg="color-4" rounded={circle ? undefined : 'lg'} />
          </Avatar>
        </XStack>
      }
      title={
        <SizableText
          fontSize={15}
          fontWeight={active ? '700' : '600'}
          letterSpacing={-0.1}
          color={active ? 'accent-background' : 'color'}
          numberOfLines={1}>
          {decodeHTML(title)}
        </SizableText>
      }
      subTitle={
        subtitle ? (
          <SizableText fontSize={12} color="color-10" numberOfLines={1} mt="0-5">
            {decodeHTML(subtitle)}
          </SizableText>
        ) : undefined
      }
      iconAfter={
        <XStack items="center" gap="1-5">
          {iconAfterOverride !== undefined ? (
            iconAfterOverride
          ) : (
            <>
              {durationMs ? (
                <SizableText fontSize={12} color="color-9" fontWeight="500">
                  {formatClock(durationMs)}
                </SizableText>
              ) : null}
              {onPressMore ? (
                <XStack
                  p="1"
                  rounded="full"
                  cursor="pointer"
                  opacity="hover:0.8 press:0.6"
                  onPress={(event) => {
                    event.stopPropagation();
                    onPressMore();
                  }}>
                  <MoreVerticalIcon size={18} color="color-9" />
                </XStack>
              ) : null}
            </>
          )}
        </XStack>
      }
    />
  );
}
