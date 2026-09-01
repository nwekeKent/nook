import type {
  ClipboardEventHandler,
  PointerEventHandler,
  RefObject,
} from 'react';
import { useShallow } from 'zustand/react/shallow';

import { BlockRenderer } from '@/canvas/block-renderer';
import type { useBlockActions } from '@/canvas/hooks/use-block-actions';
import type { useBlockDrag } from '@/canvas/hooks/use-block-drag';
import type { useBlockResize } from '@/canvas/hooks/use-block-resize';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores/workspace-store';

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
  const blockIds = useWorkspaceStore(
    useShallow((state) => Object.keys(state.blocks)),
  );
  const draggingBlockId = useWorkspaceStore((state) => state.draggingBlockId);
  const suppressSelection =
    isPanning ||
    draggingBlockId !== null ||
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
        {blockIds.map((blockId) => (
          <CanvasBlock
            key={blockId}
            blockActions={blockActions}
            blockDrag={blockDrag}
            blockId={blockId}
            blockResize={blockResize}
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

type CanvasBlockProps = Pick<
  CanvasViewProps,
  'blockActions' | 'blockDrag' | 'blockResize'
> & {
  blockId: string;
};

function CanvasBlock({
  blockActions,
  blockDrag,
  blockId,
  blockResize,
}: CanvasBlockProps) {
  const block = useWorkspaceStore((state) => state.blocks[blockId]);
  const selected = useWorkspaceStore((state) => state.selectedIds.has(blockId));
  const dragging = useWorkspaceStore(
    (state) => state.draggingBlockId === blockId,
  );
  const editing = useWorkspaceStore(
    (state) => state.editingBlockId === blockId,
  );
  const titleEditing = useWorkspaceStore(
    (state) => state.titleEditingBlockId === blockId,
  );

  if (!block) return null;

  return (
    <BlockRenderer
      autoFocus={editing}
      block={block}
      dragging={dragging}
      onDelete={() => blockActions.deleteBlock(block.id)}
      onEdit={() => blockActions.editBlock(block.id)}
      onTitleCancel={() => blockActions.cancelTitleEdit()}
      onTitleCommit={(title) => blockActions.commitTitle(block.id, title)}
      onTitleEdit={() => blockActions.editTitle(block.id)}
      onTitleSubmit={(title) => blockActions.submitTitle(block.id, title)}
      selected={selected}
      {...blockDrag.getBlockDragProps(block.id)}
      {...blockResize.getBlockResizeProps(block.id)}
      titleEditing={titleEditing}
    />
  );
}
