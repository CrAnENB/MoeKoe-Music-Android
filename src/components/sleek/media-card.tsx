import { decodeHTML } from 'entities';
import { Link, type RelativePathString } from 'expo-router';
import { Avatar, Card, H3, Paragraph } from 'tamagui';

export type MediaCardProps = {
  title: string;
  subtitle?: string | null;
  image?: string | null;
  /** 目标路由，如 `/playlist/123`；与 onPress 二选一。 */
  href?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  circle?: boolean;
  /** 卡片边长，默认 142；窄屏多列时传更小的值。 */
  width?: number;
};

export function MediaCard({
  title,
  subtitle,
  image,
  href,
  onPress,
  onLongPress,
  circle,
  width = 142,
}: MediaCardProps) {
  const card = (
    <Card
      group
      w={width}
      rounded="xl"
      items="center"
      opacity="hover:0.88 press:0.8"
      scale="press:0.96"
      bg="transparent"
      p="0"
      cursor="pointer"
      onPress={onPress}
      onLongPress={onLongPress}>
        <Card.Header items="center" p="0" pb="1">
          <Avatar
            circular={circle}
            rounded={circle ? undefined : 12}
            size={width - 4}
            borderWidth={0.5}
            borderColor="border-color">
            <Avatar.Image src={image ?? undefined} />
            <Avatar.Fallback bg="color-4" rounded={circle ? undefined : 12} />
          </Avatar>
        </Card.Header>

        <Card.Footer flexDirection="column" items="center" p="0" w="100%" gap="0-5" pt="1">
          <H3
            fontSize={14}
            fontWeight="600"
            letterSpacing={-0.1}
            text="center"
            numberOfLines={1}
            px="0-5"
            w="100%"
            color="color">
            {decodeHTML(title)}
          </H3>

          {subtitle ? (
            <Paragraph
              text="center"
              numberOfLines={1}
              px="0-5"
              w="100%"
              fontSize={12}
              color="color-10"
              fontWeight="400">
              {decodeHTML(subtitle)}
            </Paragraph>
          ) : null}
        </Card.Footer>
      </Card>
  );

  if (!href) {
    return card;
  }

  return (
    <Link href={href as RelativePathString} asChild>
      {card}
    </Link>
  );
}
