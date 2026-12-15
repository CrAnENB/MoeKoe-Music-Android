import type { ReactNode } from 'react';

import { decodeHTML } from 'entities';
import {
  Button,
  type ButtonProps,
  type ColorTokens,
  H1,
  Image,
  Paragraph,
  XStack,
  YStack,
} from 'tamagui';

import {
  Heart as HeartIcon,
  ListPlus as ListPlusIcon,
  Play as PlayIcon,
  Share2 as ShareIcon,
} from '@/icons';

const ActionButton = ({
  icon,
  onPress,
  bg = 'color-3',
}: {
  icon: ButtonProps['icon'];
  onPress: () => void;
  bg?: ColorTokens;
}) => (
  <Button
    icon={icon}
    circular
    size="md"
    bg={`${bg} hover:color-4`}
    borderWidth={1}
    borderColor="border-color"
    opacity="hover:0.9 press:0.8"
    scale="press:0.92"
    onPress={onPress}
  />
);

export type HeroBannerProps = {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  circle?: boolean;
  showImage?: boolean;
  /** 统计信息等附加内容，渲染在标题下方。 */
  children?: ReactNode;
  onPlay?: () => void;
  onAddToQueue?: () => void;
  isLiked?: boolean;
  onToggleLike?: () => void;
  onShare?: () => void;
};

export function HeroBanner({
  title,
  subtitle,
  image,
  circle,
  showImage = true,
  children: stats,
  onPlay,
  onAddToQueue,
  isLiked = false,
  onToggleLike,
  onShare,
}: HeroBannerProps) {
  return (
    <YStack
      mt="1-5"
      mb="2"
      p="4"
      bg="color-2"
      borderWidth={1}
      borderColor="border-color"
      rounded="2xl"
      boxShadow="0 1px 4px shadow-color"
      gap="3">
      {showImage ? (
        <YStack position="relative" items="center" justify="center" my="1">
          <YStack
            position="absolute"
            w={200}
            h={200}
            rounded={circle ? 'full' : '2xl'}
            bg="accent-background"
            opacity={0.12}
            boxShadow="0 8px 32px rgba(0, 100, 255, 0.35)"
          />
          <YStack
            boxShadow="0 4px 16px shadow-color"
            rounded={circle ? 'full' : '2xl'}
            overflow="hidden"
            borderWidth={1}
            borderColor="border-color">
            <Image src={image ?? undefined} w={210} h={210} rounded={circle ? 'full' : '2xl'} />
          </YStack>
        </YStack>
      ) : null}

      <YStack gap="1">
        <H1 fontSize={28} fontWeight="800" letterSpacing={-0.5}>
          {decodeHTML(title)}
        </H1>
        {subtitle ? (
          <Paragraph color="color-10" fontSize={14} fontWeight="500">
            {decodeHTML(subtitle)}
          </Paragraph>
        ) : null}
      </YStack>

      {stats}

      <XStack gap="2-5" pt="0-5" items="center">
        {onPlay ? (
          <Button
            icon={<PlayIcon size={15} color="white" fill="white" />}
            bg="accent-background hover:accent-background"
            color="white"
            rounded="full"
            size="md"
            px="5"
            fontWeight="700"
            fontSize={15}
            scale="press:0.95"
            opacity="press:0.9"
            boxShadow="0 2px 8px rgba(0, 100, 255, 0.4)"
            onPress={onPlay}>
            播放
          </Button>
        ) : null}
        {onAddToQueue ? (
          <ActionButton icon={ListPlusIcon} onPress={onAddToQueue} />
        ) : null}
        {onToggleLike ? (
          <ActionButton
            icon={
              <HeartIcon
                color={isLiked ? 'accent-background' : 'color-10'}
                fill={isLiked ? 'accent-background' : 'transparent'}
              />
            }
            onPress={onToggleLike}
          />
        ) : null}
        {onShare ? <ActionButton icon={ShareIcon} onPress={onShare} /> : null}
      </XStack>
    </YStack>
  );
}
