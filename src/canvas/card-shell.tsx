import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Delete01Icon, PencilEdit01Icon } from '@hugeicons/core-free-icons';
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';

import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type {
  BlockResizeProps,
  ResizeDirection,
} from '@/canvas/hooks/use-block-resize';
import { Button } from '@/components/ui/button';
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
  icon: IconSvgElement;
  accent: { fg: string; soft: string };
  surface: Record<`--${string}`, string>;
  label: string;
  selected?: boolean;
  dragging?: boolean;
  onActivate?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  titleEditing?: boolean;
  onTitleEdit: () => void;
  onTitleCommit: (title: string) => void;
  onTitleSubmit: (title: string) => void;
  onTitleCancel: () => void;
  onHeaderLostPointerCapture: BlockDragProps['onHeaderLostPointerCapture'];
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
  icon,
  accent,
  surface,
  label,
  selected = false,
  dragging = false,
  onActivate,
  onEdit,
  onDelete,
  titleEditing = false,
  onTitleEdit,
  onTitleCommit,
  onTitleSubmit,
  onTitleCancel,
  onHeaderLostPointerCapture,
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
  const reduceMotion = useReducedMotion();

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
      onPointerDownCapture={(event) => {
        if (event.button !== 0) return;
        // Resizing manages its own gesture and leaves the store alone until it ends.
        if (
          event.target instanceof Element &&
          event.target.closest('[data-resize-handle]')
        )
          return;
        onActivate?.();
      }}
      tabIndex={-1}
      style={
        {
          ...surface,
          '--card-accent': accent.fg,
          '--card-accent-soft': accent.soft,
          left: block.x,
          top: block.y,
          width: block.width,
          height: block.height,
          zIndex: block.zIndex,
        } as CSSProperties
      }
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
          'border-card-border bg-card shadow-surface-sm flex h-full flex-col overflow-hidden rounded-[14px] border transition-[box-shadow,border-color,scale] duration-150 ease-out',
          selected &&
            'ring-accent-brand ring-offset-canvas ring-2 ring-offset-2',
          resizing && 'ring-accent-brand ring-2 ring-offset-2',
          dragging && 'shadow-surface-lg',
          dragging && !reduceMotion && '[scale:1.02]',
        )}
      >
        <div
          className={cn(
            'border-card-border bg-card-header text-card-foreground relative flex h-10 shrink-0 touch-none items-center gap-2 border-b px-3 select-none',
            dragging ? 'cursor-grabbing' : 'cursor-grab',
          )}
          data-card-header
          onLostPointerCapture={onHeaderLostPointerCapture}
          onPointerCancel={onHeaderPointerCancel}
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerUp}
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute inset-x-0 top-0 h-0.5 transition-opacity duration-150',
              dragging ? 'opacity-100' : 'opacity-70',
            )}
            style={{ backgroundColor: 'var(--card-accent)' }}
          />
          <span
            className="flex size-6 items-center justify-center rounded-md"
            style={{
              backgroundColor: 'var(--card-accent-soft)',
              color: 'var(--card-accent)',
            }}
          >
            <HugeiconsIcon icon={icon} size={15} strokeWidth={2.5} />
          </span>
          <div className="flex min-w-0 flex-1 items-baseline gap-2">
            {titleEditing ? (
              <input
                autoFocus
                aria-label="Block title"
                className="text-card-foreground min-w-0 flex-1 bg-transparent font-mono text-[12.5px] font-medium outline-none"
                onBlur={commitTitle}
                onChange={(event) => setTitleDraft(event.target.value)}
                onKeyDown={handleTitleKeyDown}
                onPointerDown={(event) => event.stopPropagation()}
                placeholder={`Untitled ${label.toLowerCase()}`}
                value={titleDraft}
              />
            ) : (
              <button
                className="text-card-foreground min-w-0 flex-1 truncate text-left font-mono text-[12.5px] font-medium outline-none hover:underline hover:underline-offset-2 focus-visible:underline focus-visible:underline-offset-2"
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
          <span data-card-menu className="flex shrink-0 items-center gap-0.5">
            <Button
              aria-label="Edit"
              className="hover:text-card-foreground size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
              onClick={onEdit}
              size="icon"
              variant="ghost"
            >
              <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
            </Button>
            <Button
              aria-label="Delete"
              className="text-destructive hover:text-destructive size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
              onClick={onDelete}
              size="icon"
              variant="ghost"
            >
              <HugeiconsIcon icon={Delete01Icon} size={16} />
            </Button>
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
                  data-resize-handle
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
          <span className="border-accent-brand bg-card absolute -top-1.5 -left-1.5 size-2 rounded-[2px] border-[1.5px]" />
          <span className="border-accent-brand bg-card absolute -top-1.5 -right-1.5 size-2 rounded-[2px] border-[1.5px]" />
          <span className="border-accent-brand bg-card absolute -bottom-1.5 -left-1.5 size-2 rounded-[2px] border-[1.5px]" />
          <span className="border-accent-brand bg-card absolute -right-1.5 -bottom-1.5 size-2 rounded-[2px] border-[1.5px]" />
        </>
      ) : null}
    </article>
  );
}
