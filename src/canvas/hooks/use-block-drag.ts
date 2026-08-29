import { useRef, type PointerEvent as ReactPointerEvent } from 'react';

import { screenDeltaToWorld } from '@/canvas/geometry';
import type { Block } from '@/blocks/types';
import type { Point } from '@/canvas/viewport-types';
import { useWorkspaceStore } from '@/stores/workspace-store';

type DragGesture = {
  pointerId: number;
  blockId: string;
  startX: number;
  startY: number;
  startPointer: Point;
};

export type BlockDragProps = {
  selected: boolean;
  dragging: boolean;
  onHeaderPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
};

export function useBlockDrag() {
  const dragRef = useRef<DragGesture | null>(null);
  const blocks = useWorkspaceStore((state) => state.blocks);
  const selectedIds = useWorkspaceStore((state) => state.selectedIds);
  const draggingBlockId = useWorkspaceStore((state) => state.draggingBlockId);

  function startDrag(event: ReactPointerEvent<HTMLElement>, blockId: string) {
    if (event.button !== 0) return;
    if (!event.currentTarget.contains(event.target as Node)) return;

    const store = useWorkspaceStore.getState();
    const block = store.blocks[blockId];
    if (!block) return;

    event.stopPropagation();
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    store.selectBlock(blockId);
    store.bringToFront(blockId);
    store.setDraggingBlockId(blockId);

    dragRef.current = {
      pointerId: event.pointerId,
      blockId,
      startX: block.x,
      startY: block.y,
      startPointer: { x: event.clientX, y: event.clientY },
    };

    document.body.style.userSelect = 'none';
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const zoom = useWorkspaceStore.getState().viewport.zoom;
    const delta = screenDeltaToWorld(
      {
        x: event.clientX - drag.startPointer.x,
        y: event.clientY - drag.startPointer.y,
      },
      zoom,
    );

    useWorkspaceStore
      .getState()
      .moveBlock(drag.blockId, drag.startX + delta.x, drag.startY + delta.y);
  }

  function endDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const currentTarget = event.currentTarget;
    if (
      typeof currentTarget.hasPointerCapture === 'function' &&
      currentTarget.hasPointerCapture(event.pointerId)
    ) {
      currentTarget.releasePointerCapture(event.pointerId);
    }

    dragRef.current = null;
    useWorkspaceStore.getState().setDraggingBlockId(null);
    document.body.style.userSelect = '';
  }

  function getBlockDragProps(blockId: string): BlockDragProps {
    return {
      selected: selectedIds.has(blockId),
      dragging: draggingBlockId === blockId,
      onHeaderPointerDown: (event) => startDrag(event, blockId),
      onHeaderPointerMove: moveDrag,
      onHeaderPointerUp: endDrag,
      onHeaderPointerCancel: endDrag,
    };
  }

  return {
    blocks,
    blocksList: Object.values(blocks) as Block[],
    draggingBlockId,
    getBlockDragProps,
  };
}
