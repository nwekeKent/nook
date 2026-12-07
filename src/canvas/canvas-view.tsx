import type {
  ClipboardEventHandler,
  PointerEventHandler,
  RefObject,
} from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';

import { ConnectedBlock } from '@/canvas/connected-block';
import { SearchFlash } from '@/canvas/search-flash';
import { GroupSelectionFrame, MarqueeBox } from '@/canvas/selection-overlays';
import { SnapGuides } from '@/canvas/snap-guides';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { cn } from '@/lib/utils';

export type CanvasViewProps = {
  canvasRef: RefObject<HTMLElement | null>;
  worldRef: RefObject<HTMLDivElement | null>;
  isPanning: boolean;
  handActive: boolean;
  onLostPointerCapture: PointerEventHandler<HTMLElement>;
  onPointerCancel: PointerEventHandler<HTMLElement>;
  onPointerDown: PointerEventHandler<HTMLElement>;
  onPointerMove: PointerEventHandler<HTMLElement>;
  onPointerUp: PointerEventHandler<HTMLElement>;
  onPaste: ClipboardEventHandler<HTMLElement>;
  blockIds: string[];
  draggingBlockId: string | null;
  blockDrag: ReturnType<typeof useBlockDrag>;
  blockResize: ReturnType<typeof useBlockResize>;
  blockActions: ReturnType<typeof useBlockActions>;
};

export function CanvasView({
  canvasRef,
  worldRef,
  isPanning,
  handActive,
  onLostPointerCapture,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPaste,
  blockIds,
  draggingBlockId,
  blockDrag,
  blockResize,
  blockActions,
}: CanvasViewProps) {
  const suppressSelection =
    isPanning ||
    draggingBlockId !== null ||
    blockResize.resizingBlockId !== null;

  return (
    <section
      aria-label="Workspace canvas"
      className={cn(
        'canvas-grid bg-canvas relative h-full touch-none overflow-hidden',
        suppressSelection && 'select-none',
      )}
      data-panning={isPanning}
      data-tool={handActive ? 'hand' : 'select'}
      data-canvas
      onLostPointerCapture={onLostPointerCapture}
      onPointerCancel={onPointerCancel}
      onPaste={onPaste}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      ref={canvasRef}
      tabIndex={0}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,var(--canvas-edge)_100%)]"
      />

      <div
        aria-label="Workspace blocks"
        className="absolute inset-0 origin-top-left"
        data-canvas-world
        ref={worldRef}
      >
        <MotionConfig reducedMotion="user">
          <AnimatePresence initial={false}>
            {blockIds.map((blockId) => (
              <ConnectedBlock
                key={blockId}
                blockActions={blockActions}
                blockDrag={blockDrag}
                blockId={blockId}
                blockResize={blockResize}
              />
            ))}
          </AnimatePresence>
        </MotionConfig>
        <SnapGuides />
        <GroupSelectionFrame />
        <MotionConfig reducedMotion="user">
          <SearchFlash />
        </MotionConfig>
      </div>

      <MarqueeBox />

      {handActive ? (
        // Covers the cards so any press pans, the way Figma's hand tool does.
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0',
            isPanning ? 'cursor-grabbing' : 'cursor-grab',
          )}
          data-hand-overlay
        />
      ) : null}

      <div className="surface-floating text-muted-foreground pointer-events-none absolute bottom-4 left-4 z-10 hidden px-2.5 py-1.5 text-[10px] font-medium lg:block">
        Scroll to pan <span aria-hidden="true">·</span> Ctrl/Cmd + scroll to
        zoom
      </div>
      <span aria-atomic="true" aria-live="polite" className="sr-only">
        {blockActions.announcement}
      </span>
    </section>
  );
}
