import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Delete01Icon,
  FolderOpenIcon,
  PencilEdit01Icon,
} from '@hugeicons/core-free-icons';
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';

import {
  CardActionsMenu,
  type CardArrangeActions,
  type CardPress,
} from '@/canvas/card-actions-menu';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockResizeProps } from '@/canvas/hooks/use-block-resize';
import { CardTags, type CardTagsRuntime } from '@/canvas/card-tags';
import { SelectionFrame } from '@/canvas/selection-frame';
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
    tags?: string[];
  };
  icon: IconSvgElement;
  accent: { fg: string; soft: string };
  surface: Record<`--${string}`, string>;
  headerSurface?: Record<`--${string}`, string>;
  tags: CardTagsRuntime;
  dimmed?: boolean;
  label: string;
  selected?: boolean;
  inGroup?: boolean;
  // A dragged card is over this folder and would drop into it.
  dropTarget?: boolean;
  dragging?: boolean;
  onActivate?: (press: CardPress) => void;
  onEdit: () => void;
  // A folder's edit button opens it instead.
  opens?: boolean;
  // A folder looks like a small stack of cards and shows how many it holds.
  stacked?: boolean;
  count?: number;
  onDelete: () => void;
  arrange: CardArrangeActions;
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

export function CardShell({
  block,
  icon,
  accent,
  surface,
  headerSurface,
  tags,
  dimmed = false,
  label,
  selected = false,
  inGroup = false,
  dropTarget = false,
  dragging = false,
  onActivate,
  onEdit,
  opens = false,
  stacked = false,
  count,
  onDelete,
  arrange,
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
      className={cn(
        'absolute transition-opacity duration-200 ease-out',
        dragging && 'select-none',
        dimmed && 'opacity-30',
      )}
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
        onActivate?.({
          shiftKey: event.shiftKey,
          onHandle:
            event.target instanceof Element &&
            Boolean(event.target.closest('[data-card-header]')),
        });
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
      {stacked ? (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-0 transition-opacity duration-150',
            (dragging || dropTarget) && 'opacity-0',
          )}
        >
          <div className="absolute inset-x-3 -top-2.5 h-full rounded-[14px] border border-(--card-border) bg-[color-mix(in_oklab,var(--card-header)_75%,var(--card-border))]" />
          <div className="absolute inset-x-1.5 -top-[5px] h-full rounded-[14px] border border-(--card-border) bg-[color-mix(in_oklab,var(--card),var(--card-header))]" />
        </div>
      ) : null}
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
          'border-card-border bg-card text-card-foreground shadow-surface-sm relative flex h-full flex-col overflow-hidden rounded-[14px] border transition-[box-shadow,border-color,scale] duration-150 ease-out',
          (selected || inGroup) &&
            'ring-accent-brand ring-offset-canvas ring-2 ring-offset-2',
          resizing && 'ring-accent-brand ring-2 ring-offset-2',
          dropTarget &&
            'ring-accent-brand ring-offset-canvas ring-[3px] ring-offset-4',
          dropTarget && !reduceMotion && '[scale:1.03]',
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
          style={headerSurface as CSSProperties | undefined}
          onLostPointerCapture={onHeaderLostPointerCapture}
          onPointerCancel={onHeaderPointerCancel}
          onPointerDown={onHeaderPointerDown}
          onPointerMove={onHeaderPointerMove}
          onPointerUp={onHeaderPointerUp}
        >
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
                // Typing replaces the name, as in any rename.
                onFocus={(event) => event.currentTarget.select()}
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
            {count !== undefined ? (
              <span
                aria-label={`${count} ${count === 1 ? 'card' : 'cards'}`}
                className="shrink-0 self-center rounded-full border border-(--card-border) bg-white/80 px-2 py-px text-[11px] font-semibold text-(--card-foreground) tabular-nums"
                role="img"
              >
                {count}
              </span>
            ) : null}
          </div>
          <span data-card-menu className="flex shrink-0 items-center gap-0.5">
            <Button
              aria-label={opens ? 'Open folder' : 'Edit'}
              className="hover:text-card-foreground size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
              onClick={onEdit}
              size="icon"
              variant="ghost"
            >
              <HugeiconsIcon
                icon={opens ? FolderOpenIcon : PencilEdit01Icon}
                size={16}
              />
            </Button>
            <CardActionsMenu
              className="hover:text-card-foreground"
              {...arrange}
            />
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
        <CardTags
          className="px-3 pt-1 pb-2.5"
          tags={block.tags ?? []}
          {...tags}
        />
      </motion.div>

      {selected ? (
        <SelectionFrame getResizeHandleProps={getResizeHandleProps} />
      ) : null}
    </article>
  );
}
