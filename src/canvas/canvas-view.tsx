import type {
  ClipboardEventHandler,
  PointerEventHandler,
  RefObject,
} from 'react';

import { BlockRenderer } from '@/canvas/block-renderer';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { cn } from '@/lib/utils';

export type CanvasViewProps = {
  canvasRef: RefObject<HTMLElement | null>;
  worldRef: RefObject<HTMLDivElement | null>;
  isPanning: boolean;
  onPointerCancel: PointerEventHandler<HTMLElement>;
  onPointerDown: PointerEventHandler<HTMLElement>;
  onPointerMove: PointerEventHandler<HTMLElement>;
  onPointerUp: PointerEventHandler<HTMLElement>;
  onPaste: ClipboardEventHandler<HTMLElement>;
  blockDrag: ReturnType<typeof useBlockDrag>;
  blockResize: ReturnType<typeof useBlockResize>;
  blockActions: ReturnType<typeof useBlockActions>;
};

export function CanvasView({
  canvasRef,
  worldRef,
  isPanning,
  onPointerCancel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPaste,
  blockDrag,
  blockResize,
  blockActions,
}: CanvasViewProps) {
  const suppressSelection =
    isPanning ||
    blockDrag.draggingBlockId !== null ||
    blockResize.resizingBlockId !== null;

  return (
    <section
      aria-label="Infinite canvas preview"
      className={cn(
        'canvas-grid bg-canvas relative h-full touch-none overflow-hidden',
        isPanning ? 'cursor-grabbing' : 'cursor-grab',
        suppressSelection && 'select-none',
      )}
      data-panning={isPanning}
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
        aria-label="Example blocks"
        className="absolute inset-0 origin-top-left"
        data-canvas-world
        ref={worldRef}
      >
        {blockDrag.blocksList.map((block) => (
          <BlockRenderer
            key={block.id}
            autoFocus={blockActions.editingBlockId === block.id}
            block={block}
            onDelete={() => blockActions.deleteBlock(block.id)}
            onEdit={() => blockActions.editBlock(block.id)}
            onTitleCancel={() => blockActions.cancelTitleEdit()}
            onTitleCommit={(title) => blockActions.commitTitle(block.id, title)}
            onTitleEdit={() => blockActions.editTitle(block.id)}
            onTitleSubmit={(title) => blockActions.submitTitle(block.id, title)}
            {...blockDrag.getBlockDragProps(block.id)}
            {...blockResize.getBlockResizeProps(block.id)}
            titleEditing={blockActions.titleEditingBlockId === block.id}
          />
        ))}
      </div>

      <div className="bg-popover/75 text-muted-foreground ring-foreground/8 pointer-events-none absolute bottom-4 left-4 z-10 hidden rounded-lg px-2.5 py-1.5 text-[10px] font-medium ring-1 backdrop-blur-sm lg:block">
        Scroll to pan <span aria-hidden="true">·</span> Ctrl/Cmd + scroll to
        zoom
      </div>
    </section>
  );
}
