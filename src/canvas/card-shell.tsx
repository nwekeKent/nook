import type { Icon } from '@phosphor-icons/react/dist/lib/types';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';

import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type {
  BlockResizeProps,
  ResizeDirection,
} from '@/canvas/hooks/use-block-resize';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  onEdit: () => void;
  onDelete: () => void;
  titleEditing?: boolean;
  onTitleEdit: () => void;
  onTitleCommit: (title: string) => void;
  onTitleSubmit: (title: string) => void;
  onTitleCancel: () => void;
  onHeaderPointerCancel: BlockDragProps['onHeaderPointerCancel'];
  onHeaderPointerDown: BlockDragProps['onHeaderPointerDown'];
  onHeaderPointerMove: BlockDragProps['onHeaderPointerMove'];
  onHeaderPointerUp: BlockDragProps['onHeaderPointerUp'];
  resizing?: boolean;
  getResizeHandleProps?: BlockResizeProps['getResizeHandleProps'];
  children: ReactNode;
};

const resizeDirections: ResizeDirection[] = [
  'n',
  'e',
  's',
  'w',
  'ne',
  'nw',
  'se',
  'sw',
];

export function CardShell({
  block,
  icon: IconComponent,
  label,
  selected = false,
  dragging = false,
  onEdit,
  onDelete,
  titleEditing = false,
  onTitleEdit,
  onTitleCommit,
  onTitleSubmit,
  onTitleCancel,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
  getResizeHandleProps,
  resizing = false,
  children,
}: CardShellProps) {
  const [titleDraft, setTitleDraft] = useState(block.title ?? '');
  const cancelTitleRef = useRef(false);

  function commitTitle() {
    if (cancelTitleRef.current) {
      cancelTitleRef.current = false;
      return;
    }
    onTitleCommit(titleDraft);
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      onTitleSubmit(titleDraft);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelTitleRef.current = true;
      setTitleDraft(block.title ?? '');
      onTitleCancel();
    }
  }

  return (
    <article
      aria-label={`${label} block: ${block.title ?? label}`}
      className={cn('absolute', dragging && 'select-none')}
      data-block
      data-block-id={block.id}
      tabIndex={-1}
      style={{
        left: block.x,
        top: block.y,
        width: block.width,
        height: block.height,
        zIndex: block.zIndex,
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{
          opacity: 0,
          scale: 0.94,
          y: 4,
          transition: { duration: 0.15, ease: 'easeIn' },
        }}
        transition={{ type: 'spring', visualDuration: 0.25, bounce: 0 }}
        className={cn(
          'border-card-border bg-card flex h-full flex-col overflow-hidden rounded-[14px] border shadow-[0_12px_34px_rgb(31_35_31/0.09),0_2px_6px_rgb(31_35_31/0.04)] transition-[box-shadow,border-color,scale] duration-150 ease-out',
          selected &&
            'border-foreground/35 ring-foreground/10 ring-offset-canvas ring-2 ring-offset-2',
          dragging && '[scale:1.02] shadow-[0_20px_48px_rgb(31_35_31/0.16)]',
          resizing && 'ring-foreground/15 ring-2 ring-offset-2',
        )}
      >
        <div
          className="border-card-border bg-card-header flex h-10 shrink-0 cursor-grab touch-none items-center gap-2 border-b px-3 select-none"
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
            {titleEditing ? (
              <input
                autoFocus
                aria-label="Block title"
                className="text-card-foreground min-w-0 flex-1 bg-transparent text-[13px] font-semibold tracking-[-0.01em] outline-none"
                onBlur={commitTitle}
                onChange={(event) => setTitleDraft(event.target.value)}
                onKeyDown={handleTitleKeyDown}
                onPointerDown={(event) => event.stopPropagation()}
                placeholder={`Untitled ${label.toLowerCase()}`}
                value={titleDraft}
              />
            ) : (
              <button
                className="text-card-foreground min-w-0 flex-1 truncate text-left text-[13px] font-semibold tracking-[-0.01em] outline-none hover:underline hover:underline-offset-2 focus-visible:underline focus-visible:underline-offset-2"
                onClick={(event) => {
                  event.stopPropagation();
                  cancelTitleRef.current = false;
                  setTitleDraft(block.title ?? '');
                  onTitleEdit();
                }}
                onPointerDown={(event) => event.stopPropagation()}
                type="button"
              >
                {block.title ?? label}
              </button>
            )}
          </div>
          <span data-card-menu className="flex shrink-0 items-center">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label="Block actions"
                    className="size-7 rounded-md"
                    size="icon"
                    variant="ghost"
                  />
                }
              >
                <DotsThreeIcon size={16} weight="bold" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="bottom" sideOffset={6}>
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={onEdit}>
                    <PencilSimpleIcon />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onDelete}>
                    <TrashIcon />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        </div>
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto',
            dragging && 'select-none',
          )}
          data-card-scroll
        >
          {children}
        </div>
      </motion.div>

      {selected && getResizeHandleProps
        ? resizeDirections.map((direction) =>
            (() => {
              const handle = getResizeHandleProps(direction);
              return (
                <button
                  key={direction}
                  type="button"
                  {...handle}
                  className={cn(
                    handle.className,
                    'absolute z-10 block border-0 bg-transparent p-0 opacity-0 transition-opacity focus-visible:opacity-100',
                    'hover:opacity-100',
                    direction === 'n' && 'inset-x-4 -top-2 h-4',
                    direction === 'e' && 'inset-y-4 -right-2 w-4',
                    direction === 's' && 'inset-x-4 -bottom-2 h-4',
                    direction === 'w' && 'inset-y-4 -left-2 w-4',
                    direction === 'ne' && '-top-3 -right-3 size-6',
                    direction === 'nw' && '-top-3 -left-3 size-6',
                    direction === 'se' && '-right-3 -bottom-3 size-6',
                    direction === 'sw' && '-bottom-3 -left-3 size-6',
                  )}
                />
              );
            })(),
          )
        : null}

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
