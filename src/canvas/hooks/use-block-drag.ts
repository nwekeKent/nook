import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { screenDeltaToWorld } from '@/canvas/geometry';
import {
  exceedsSlop,
  HOLD_TO_DRAG_MS,
  isPrimaryButtonHeld,
} from '@/canvas/hooks/pointer';
import type { Point } from '@/canvas/viewport-types';
import type { Viewport } from '@/canvas/viewport-types';
import { useWorkspaceStore } from '@/stores/workspace-store';

type DragGesture = {
  pointerId: number;
  blockId: string;
  startX: number;
  startY: number;
  startPointer: Point;
  zoom: number;
  element: HTMLElement;
  nextX: number;
  nextY: number;
  previousUserSelect: string;
  historyRecorded: boolean;
  // A press only moves the card once it has been held (see pointer.ts).
  active: boolean;
  holdTimer: ReturnType<typeof setTimeout>;
};

const INTERACTIVE_SELECTOR =
  'button,input,textarea,select,a,[contenteditable="true"],[role="button"],[data-card-menu]';

export type BlockDragProps = {
  onHeaderPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => void;
};

export function useBlockDrag(beginCanvasInteraction: () => Viewport) {
  const dragRef = useRef<DragGesture | null>(null);

  useEffect(
    () => () => {
      const drag = dragRef.current;
      if (!drag) return;
      clearTimeout(drag.holdTimer);
      drag.element.style.removeProperty('transform');
      document.body.style.userSelect = drag.previousUserSelect;
      dragRef.current = null;
      if (useWorkspaceStore.getState().draggingBlockId === drag.blockId) {
        useWorkspaceStore.getState().setDraggingBlockId(null);
      }
    },
    [],
  );

  function startDrag(event: ReactPointerEvent<HTMLElement>, blockId: string) {
    if (event.button !== 0) return;
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (
      event.target instanceof Element &&
      event.target.closest(INTERACTIVE_SELECTOR)
    )
      return;

    const store = useWorkspaceStore.getState();
    const block = store.blocks[blockId];
    if (!block) return;
    const element = event.currentTarget.closest<HTMLElement>('[data-block]');
    if (!element) return;
    const viewport = beginCanvasInteraction();

    event.stopPropagation();
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const maxZIndex = Object.values(store.blocks).reduce(
      (max, candidate) => Math.max(max, candidate.zIndex),
      0,
    );
    const historyRecorded = block.zIndex !== maxZIndex;
    if (historyRecorded) store.recordHistory(`drag:${blockId}`);
    store.selectBlock(blockId);
    store.bringToFront(blockId, { history: false, persist: false });

    const drag: DragGesture = {
      pointerId: event.pointerId,
      blockId,
      startX: block.x,
      startY: block.y,
      startPointer: { x: event.clientX, y: event.clientY },
      zoom: viewport.zoom,
      element,
      nextX: block.x,
      nextY: block.y,
      previousUserSelect: document.body.style.userSelect,
      historyRecorded,
      active: false,
      holdTimer: setTimeout(() => {
        if (dragRef.current !== drag) return;
        drag.active = true;
        useWorkspaceStore.getState().setDraggingBlockId(blockId);
      }, HOLD_TO_DRAG_MS),
    };
    dragRef.current = drag;

    document.body.style.userSelect = 'none';
  }

  function moveDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    // The release was missed (context menu, another window): stop following.
    if (!isPrimaryButtonHeld(event)) {
      endDrag(event);
      return;
    }
    if (!drag.active) {
      // Moving away before the hold registers means this was a click.
      if (exceedsSlop(drag.startPointer, event.clientX, event.clientY)) {
        endDrag(event);
      }
      return;
    }

    const delta = screenDeltaToWorld(
      {
        x: event.clientX - drag.startPointer.x,
        y: event.clientY - drag.startPointer.y,
      },
      drag.zoom,
    );
    drag.nextX = drag.startX + delta.x;
    drag.nextY = drag.startY + delta.y;
    drag.element.style.transform = `translate3d(${delta.x}px, ${delta.y}px, 0)`;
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
    clearTimeout(drag.holdTimer);
    const store = useWorkspaceStore.getState();
    const moved =
      drag.active && (drag.nextX !== drag.startX || drag.nextY !== drag.startY);
    if (moved && !drag.historyRecorded) {
      store.recordHistory(`drag:${drag.blockId}`);
    }
    if (moved) {
      store.moveBlock(drag.blockId, drag.nextX, drag.nextY, {
        history: false,
        persist: false,
      });
    }
    if (moved || drag.historyRecorded) store.schedulePersist();
    drag.element.style.removeProperty('transform');
    store.setDraggingBlockId(null);
    document.body.style.userSelect = drag.previousUserSelect;
  }

  function getBlockDragProps(blockId: string): BlockDragProps {
    return {
      onHeaderPointerDown: (event) => startDrag(event, blockId),
      onHeaderPointerMove: moveDrag,
      onHeaderPointerUp: endDrag,
      onHeaderPointerCancel: endDrag,
      onHeaderLostPointerCapture: endDrag,
    };
  }

  return {
    getBlockDragProps,
  };
}
