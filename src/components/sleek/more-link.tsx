import { Link, type RelativePathString } from 'expo-router';
import { Button } from 'tamagui';

import { ArrowRight as ArrowRightIcon } from '@/icons';

export function MoreLink({ path, label = '查看全部' }: { path: string; label?: string }) {
  return (
    <Link href={path as RelativePathString} asChild>
      <Button
        size="sm"
        color="accent-background"
        fontSize={13}
        fontWeight="600"
        opacity="hover:0.85 press:0.75"
        scale="press:0.96"
        variant="quiet"
        px="2"
        h={28}
        iconAfter={<ArrowRightIcon size={14} color="accent-background" />}>
        {label}
      </Button>
    </Link>
  );
}
