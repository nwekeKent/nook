import type { Icon } from '@phosphor-icons/react/dist/lib/types';
import type { ReactNode } from 'react';
import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree';

import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import { cn } from '@/lib/utils';

type CardShellProps = {
  block: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    zIndex: number;
    title?: string;
  };
  icon: Icon;
  label: string;
  selected?: boolean;
  dragging?: boolean;
  onHeaderPointerCancel: BlockDragProps['onHeaderPointerCancel'];
  onHeaderPointerDown: BlockDragProps['onHeaderPointerDown'];
  onHeaderPointerMove: BlockDragProps['onHeaderPointerMove'];
  onHeaderPointerUp: BlockDragProps['onHeaderPointerUp'];
  children: ReactNode;
};

export function CardShell({
  block,
  icon: IconComponent,
  label,
  selected = false,
  dragging = false,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
  children,
}: CardShellProps) {
  return (
    <article
      aria-label={`${label} block: ${block.title ?? label}`}
      className={cn('absolute', dragging && 'select-none')}
      data-block
      data-block-id={block.id}
      style={{
        left: block.x,
        top: block.y,
        width: block.width,
        height: block.height,
        zIndex: block.zIndex,
      }}
    >
      <div
        className={cn(
          'border-card-border bg-card overflow-hidden rounded-[14px] border shadow-[0_12px_34px_rgb(31_35_31/0.09),0_2px_6px_rgb(31_35_31/0.04)]',
          selected &&
            'border-foreground/35 ring-foreground/10 ring-offset-canvas ring-2 ring-offset-2',
          dragging && 'shadow-[0_20px_48px_rgb(31_35_31/0.16)]',
        )}
      >
        <div
          className="border-card-border bg-card-header flex h-10 cursor-grab touch-none items-center gap-2 border-b px-3 select-none"
          data-card-header
          onPointerCancel={onHeaderPointerCancel}
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerUp}
        >
          <span className="bg-card text-muted-foreground ring-card-border flex size-6 items-center justify-center rounded-md ring-1">
            <IconComponent size={15} weight="bold" />
          </span>
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            <span className="text-muted-foreground shrink-0 text-[11px] font-medium">
              {label}
            </span>
            <h2 className="text-card-foreground truncate text-[13px] font-semibold tracking-[-0.01em]">
              {block.title ?? label}
            </h2>
          </div>
          <DotsThreeIcon
            aria-hidden="true"
            className="text-muted-foreground"
            size={18}
            weight="bold"
          />
        </div>
        <div
          className={cn(
            'h-[calc(100%-2.5rem)] overflow-y-auto',
            dragging && 'select-none',
          )}
        >
          {children}
        </div>
      </div>

      {selected ? (
        <>
          <span className="border-foreground/40 bg-card absolute -top-1.5 -left-1.5 size-2.5 rounded-[3px] border shadow-sm" />
          <span className="border-foreground/40 bg-card absolute -top-1.5 -right-1.5 size-2.5 rounded-[3px] border shadow-sm" />
          <span className="border-foreground/40 bg-card absolute -bottom-1.5 -left-1.5 size-2.5 rounded-[3px] border shadow-sm" />
          <span className="border-foreground/40 bg-card absolute -right-1.5 -bottom-1.5 size-2.5 rounded-[3px] border shadow-sm" />
        </>
      ) : null}
    </article>
  );
}
