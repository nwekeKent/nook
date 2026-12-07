import { HugeiconsIcon } from '@hugeicons/react';

import type { BlockBodyProps } from '@/blocks/types';

// A folder card lists the cards inside it. Double-clicking opens the folder.
export function FolderBlockBody({ runtime }: BlockBodyProps) {
  const items = runtime.folder?.items ?? [];

  return (
    <div
      className="flex h-full flex-col gap-1 px-3 py-2.5"
      data-folder-body
      onDoubleClick={() => runtime.folder?.open()}
    >
      <p className="text-muted-foreground px-1 text-[11px] font-medium">
        {items.length === 0
          ? 'Empty folder'
          : `${items.length} ${items.length === 1 ? 'card' : 'cards'}`}
      </p>
      {items.length === 0 ? (
        <p className="text-muted-foreground px-1 text-[12px] leading-relaxed">
          Select cards and use Move to folder in the selection bar.
        </p>
      ) : (
        <ul aria-label="Cards in this folder" className="flex flex-col gap-1">
          {items.map((item) => (
            <li
              className="flex h-7 min-w-0 items-center gap-2 rounded-md bg-white/60 px-1.5 text-[12px]"
              key={item.id}
            >
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded"
                style={{
                  backgroundColor: item.accent.soft,
                  color: item.accent.fg,
                }}
              >
                <HugeiconsIcon icon={item.icon} size={12} strokeWidth={2.2} />
              </span>
              <span className="truncate font-mono">{item.title}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
