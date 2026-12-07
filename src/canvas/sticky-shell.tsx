import { HugeiconsIcon } from '@hugeicons/react';
import { Delete01Icon, PencilEdit01Icon } from '@hugeicons/core-free-icons';
import type { CSSProperties, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

import { STICKY_COLORS, stickyPalette } from '@/blocks/sticky/sticky-colors';
import type { StickyBlockData, StickyColor } from '@/blocks/types';
import type { BlockDragProps } from '@/canvas/hooks/use-block-drag';
import type { BlockResizeProps } from '@/canvas/hooks/use-block-resize';
import {
  CardActionsMenu,
  type CardArrangeActions,
  type CardPress,
} from '@/canvas/card-actions-menu';
import { CardTags, type CardTagsRuntime } from '@/canvas/card-tags';
import { SelectionFrame } from '@/canvas/selection-frame';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type StickyShellProps = BlockDragProps & {
  block: StickyBlockData;
  selected?: boolean;
  inGroup?: boolean;
  dragging?: boolean;
  resizing?: boolean;
  editing?: boolean;
  onActivate?: (press: CardPress) => void;
  onEdit: () => void;
  onDelete: () => void;
  onRecolor: (color: StickyColor) => void;
  arrange: CardArrangeActions;
  tags: CardTagsRuntime;
  dimmed?: boolean;
  getResizeHandleProps?: BlockResizeProps['getResizeHandleProps'];
  children: ReactNode;
};

function stickyName(text: string) {
  const firstLine = text.trim().split('\n')[0] ?? '';
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine;
}

// A sticky has no header: the whole paper is the drag handle, and its
// actions float above it while it is selected.
export function StickyShell({
  block,
  selected = false,
  inGroup = false,
  dragging = false,
  resizing = false,
  editing = false,
  onActivate,
  onEdit,
  onDelete,
  onRecolor,
  arrange,
  tags,
  dimmed = false,
  onHeaderLostPointerCapture,
  onHeaderPointerCancel,
  onHeaderPointerDown,
  onHeaderPointerMove,
  onHeaderPointerUp,
  getResizeHandleProps,
  children,
}: StickyShellProps) {
  const reduceMotion = useReducedMotion();
  const palette = stickyPalette[block.content.color];

  return (
    <article
      aria-label={`Sticky block: ${stickyName(block.content.text) || 'Empty'}`}
      className={cn(
        'absolute transition-opacity duration-200 ease-out',
        dragging && 'select-none',
        dimmed && 'opacity-30',
      )}
      data-block
      data-block-id={block.id}
      onPointerDownCapture={(event) => {
        if (event.button !== 0) return;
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
          'flex h-full touch-none flex-col overflow-hidden rounded-[6px] shadow-[0_1px_2px_rgb(0_0_0/0.08),0_6px_16px_rgb(0_0_0/0.1)] transition-[box-shadow,scale] duration-150 ease-out',
          !editing && (dragging ? 'cursor-grabbing' : 'cursor-grab'),
          (selected || inGroup || resizing) &&
            'ring-accent-brand ring-offset-canvas ring-2 ring-offset-2',
          dragging &&
            'shadow-[0_2px_6px_rgb(0_0_0/0.1),0_16px_32px_rgb(0_0_0/0.16)]',
          dragging && !reduceMotion && '[scale:1.02]',
        )}
        data-card-header
        onDoubleClick={() => {
          if (!editing) onEdit();
        }}
        onLostPointerCapture={onHeaderLostPointerCapture}
        onPointerCancel={onHeaderPointerCancel}
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={onHeaderPointerUp}
        style={{ backgroundColor: palette.paper, color: palette.ink }}
      >
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto',
            !editing && 'select-none',
          )}
          data-card-scroll
        >
          {children}
        </div>
        <CardTags
          className="px-3.5 pt-1 pb-3 [--card-border:rgb(0_0_0/0.12)]"
          tags={block.tags ?? []}
          {...tags}
        />
      </motion.div>

      {selected && !dragging ? (
        <div
          className="surface-floating absolute -top-12 left-0 flex h-9 items-center gap-1 px-1.5"
          data-card-menu
          onPointerDown={(event) => event.stopPropagation()}
        >
          {STICKY_COLORS.map((color) => (
            <button
              key={color}
              aria-label={stickyPalette[color].label}
              aria-pressed={color === block.content.color}
              className="border-foreground/15 aria-pressed:ring-accent-brand ring-offset-popover size-5 rounded-full border transition-transform duration-150 ease-out hover:scale-110 active:scale-95 aria-pressed:ring-2 aria-pressed:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:scale-100"
              onClick={() => onRecolor(color)}
              style={{ backgroundColor: stickyPalette[color].paper }}
              type="button"
            />
          ))}
          <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />
          <Button
            aria-label="Edit"
            className="size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
            onClick={onEdit}
            size="icon"
            variant="ghost"
          >
            <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
          </Button>
          <CardActionsMenu {...arrange} />
          <Button
            aria-label="Delete"
            className="text-destructive hover:text-destructive size-7 rounded-md transition-transform duration-150 ease-out hover:scale-110 hover:bg-transparent active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100"
            onClick={onDelete}
            size="icon"
            variant="ghost"
          >
            <HugeiconsIcon icon={Delete01Icon} size={16} />
          </Button>
        </div>
      ) : null}

      {selected ? (
        <SelectionFrame getResizeHandleProps={getResizeHandleProps} />
      ) : null}
    </article>
  );
}
