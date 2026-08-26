import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';

import type { BlockBodyProps } from '@/blocks/types';
import { cn } from '@/lib/utils';

export function TaskBlockBody({ block }: BlockBodyProps) {
  if (block.type !== 'task') return null;

  return (
    <ul className="flex min-h-40 flex-col gap-1 px-3 py-3">
      {block.content.items.map((item) => (
        <li
          className="flex items-center gap-2.5 rounded-lg px-1.5 py-2 text-[13px]"
          key={item.id}
        >
          <span
            className={cn(
              'size-4 shrink-0 rounded-[5px]',
              item.done
                ? 'bg-foreground text-background flex items-center justify-center'
                : 'border-card-border bg-card border',
            )}
          >
            {item.done ? <CheckIcon size={11} weight="bold" /> : null}
          </span>
          <span
            className={cn(
              item.done
                ? 'text-muted-foreground decoration-foreground/25 line-through'
                : 'text-card-foreground',
            )}
          >
            {item.text}
          </span>
        </li>
      ))}
    </ul>
  );
}
