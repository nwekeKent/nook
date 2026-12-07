import type { CSSProperties } from 'react';

import type { BlockBodyProps } from '@/blocks/types';

// Chips that fit a default-sized folder; the rest are counted.
const MAX_CHIPS = 6;

// A folder card shows the cards inside it as chips, each in its own colours.
// Double-clicking opens the folder.
export function FolderBlockBody({ runtime }: BlockBodyProps) {
  const items = runtime.folder?.items ?? [];
  const overflow = items.length > MAX_CHIPS;
  const shown = overflow ? items.slice(0, MAX_CHIPS - 1) : items;

  return (
    <div
      className="h-full p-3"
      data-folder-body
      onDoubleClick={() => runtime.folder?.open()}
    >
      {items.length === 0 ? (
        <p className="text-muted-foreground px-1 text-[12px] leading-relaxed">
          Empty folder. Drop cards here, or use Move to folder in a card's menu.
        </p>
      ) : (
        <ul
          aria-label="Cards in this folder"
          className="grid grid-cols-2 gap-2"
        >
          {shown.map((item) => (
            <li
              className="flex h-[30px] min-w-0 items-center gap-1.5 rounded-lg border border-(--card-border) bg-(--card) px-2 text-[11px] font-medium text-(--card-foreground)"
              key={item.id}
              style={item.surface as CSSProperties}
            >
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: item.accent.fg }}
              />
              <span className="truncate">{item.title}</span>
            </li>
          ))}
          {overflow ? (
            <li className="text-muted-foreground flex h-[30px] items-center rounded-lg px-2 text-[11px] font-medium">
              +{items.length - shown.length} more
            </li>
          ) : null}
        </ul>
      )}
    </div>
  );
}
