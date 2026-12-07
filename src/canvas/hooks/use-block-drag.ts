import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import type { Block } from '@/blocks/types';
import { screenDeltaToWorld, screenToWorld } from '@/canvas/geometry';
import {
  exceedsSlop,
  HOLD_TO_DRAG_MS,
  isPrimaryButtonHeld,
} from '@/canvas/hooks/pointer';
import { snapRect, type SnapRect } from '@/canvas/snapping';
import { GRID_SIZE } from '@/canvas/viewport-constants';
import type { Point } from '@/canvas/viewport-types';
import type { Viewport } from '@/canvas/viewport-types';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

type DragGesture = {
  pointerId: number;
  blockId: string;
  startX: number;
  startY: number;
  startPointer: Point;
  zoom: number;
  width: number;
  height: number;
  // The other cards, captured once so each move only does the maths.
  others: SnapRect[];
  element: HTMLElement;
  // Other selected cards, which follow the dragged one.
  followers: Array<{
    id: string;
    startX: number;
    startY: number;
    element: HTMLElement | null;
  }>;
  nextX: number;
  nextY: number;
  // Where the pointer grabbed the card, in world units, and the folder cards
  // the dragged cards could drop into (topmost first).
  grabWorld: Point;
  folders: Block[];
  previousUserSelect: string;
  historyRecorded: boolean;
  // A press only moves the card once it has been held (see pointer.ts).
  active: boolean;
  holdTimer: ReturnType<typeof setTimeout>;
};

// Edges and centres this close on screen line up while dragging.
const SNAP_THRESHOLD_PX = 6;

const INTERACTIVE_SELECTOR =
  'button,input,textarea,select,a,[contenteditable="true"],[role="button"],[data-card-menu]';

export type BlockDragProps = {
  onHeaderPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onHeaderLostPointerCapture: (event: ReactPointerEvent<HTMLElement>) => void;
};

export function useBlockDrag(
  beginCanvasInteraction: () => Viewport,
  // Called when cards are dropped onto a folder card instead of moved.
  onDropInFolder?: (ids: string[], folderId: string) => void,
) {
  const dragRef = useRef<DragGesture | null>(null);

  useEffect(
    () => () => {
      const drag = dragRef.current;
      if (!drag) return;
      clearTimeout(drag.holdTimer);
      drag.element.style.removeProperty('transform');
      for (const follower of drag.followers) {
        follower.element?.style.removeProperty('transform');
      }
      document.body.style.userSelect = drag.previousUserSelect;
      dragRef.current = null;
      useCanvasToolStore.getState().setGuides([]);
      useCanvasToolStore.getState().setDropFolderId(null);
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
    // Shift+press only adds or removes the card from the selection.
    if (event.shiftKey) return;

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
    // Pressing a card in a group drags the whole group.
    const group =
      store.selectedIds.size > 1 && store.selectedIds.has(blockId)
        ? new Set(store.selectedIds)
        : new Set([blockId]);
    if (group.size === 1) store.selectBlock(blockId);
    store.bringToFront(blockId, { history: false, persist: false });
    const blockElements = new Map(
      Array.from(
        document.querySelectorAll<HTMLElement>('[data-block-id]'),
        (candidate) => [candidate.dataset.blockId, candidate] as const,
      ),
    );
    const followers = [...group]
      .filter((id) => id !== blockId && store.blocks[id])
      .map((id) => ({
        id,
        startX: store.blocks[id].x,
        startY: store.blocks[id].y,
        element: blockElements.get(id) ?? null,
      }));

    const canvasRect = document
      .querySelector('[data-canvas]')
      ?.getBoundingClientRect();
    const grabWorld = screenToWorld(
      {
        x: event.clientX - (canvasRect?.left ?? 0),
        y: event.clientY - (canvasRect?.top ?? 0),
      },
      viewport,
    );
    const carriesCards = [...group].some(
      (id) => store.blocks[id] && store.blocks[id].type !== 'folder',
    );
    const folders = carriesCards
      ? Object.values(store.blocks)
          .filter(
            (candidate) =>
              candidate.type === 'folder' &&
              isOnCanvas(candidate) &&
              !group.has(candidate.id),
          )
          .sort((a, b) => b.zIndex - a.zIndex)
      : [];

    const drag: DragGesture = {
      pointerId: event.pointerId,
      blockId,
      startX: block.x,
      startY: block.y,
      startPointer: { x: event.clientX, y: event.clientY },
      zoom: viewport.zoom,
      width: block.width,
      height: block.height,
      others: Object.values(store.blocks).filter(
        (candidate) => isOnCanvas(candidate) && !group.has(candidate.id),
      ),
      element,
      followers,
      nextX: block.x,
      nextY: block.y,
      grabWorld,
      folders,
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
    let nextX = drag.startX + delta.x;
    let nextY = drag.startY + delta.y;
    // Over a folder card, the drop goes into the folder.
    const pointer = {
      x: drag.grabWorld.x + delta.x,
      y: drag.grabWorld.y + delta.y,
    };
    const folder = drag.folders.find(
      (candidate) =>
        pointer.x >= candidate.x &&
        pointer.x <= candidate.x + candidate.width &&
        pointer.y >= candidate.y &&
        pointer.y <= candidate.y + candidate.height,
    );
    useCanvasToolStore.getState().setDropFolderId(folder?.id ?? null);
    // Holding Alt drags freely, without the grid or alignment, and so does
    // turning snapping off.
    if (folder || event.altKey || !useCanvasToolStore.getState().snapping) {
      useCanvasToolStore.getState().setGuides([]);
    } else {
      const snapped = snapRect(
        { x: nextX, y: nextY, width: drag.width, height: drag.height },
        drag.others,
        { threshold: SNAP_THRESHOLD_PX / drag.zoom, gridSize: GRID_SIZE },
      );
      nextX = snapped.x;
      nextY = snapped.y;
      useCanvasToolStore.getState().setGuides(snapped.guides);
    }
    drag.nextX = nextX;
    drag.nextY = nextY;
    const transform = `translate3d(${nextX - drag.startX}px, ${nextY - drag.startY}px, 0)`;
    drag.element.style.transform = transform;
    for (const follower of drag.followers) {
      if (follower.element) follower.element.style.transform = transform;
    }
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
    useCanvasToolStore.getState().setGuides([]);
    const dropFolderId = useCanvasToolStore.getState().dropFolderId;
    useCanvasToolStore.getState().setDropFolderId(null);
    const store = useWorkspaceStore.getState();
    if (drag.active && dropFolderId && onDropInFolder) {
      drag.element.style.removeProperty('transform');
      for (const follower of drag.followers) {
        follower.element?.style.removeProperty('transform');
      }
      store.setDraggingBlockId(null);
      document.body.style.userSelect = drag.previousUserSelect;
      onDropInFolder(
        [drag.blockId, ...drag.followers.map((follower) => follower.id)],
        dropFolderId,
      );
      return;
    }
    const moved =
      drag.active && (drag.nextX !== drag.startX || drag.nextY !== drag.startY);
    if (moved && !drag.historyRecorded) {
      store.recordHistory(`drag:${drag.blockId}`);
    }
    if (moved) {
      const dx = drag.nextX - drag.startX;
      const dy = drag.nextY - drag.startY;
      store.moveBlocks(
        {
          [drag.blockId]: { x: drag.nextX, y: drag.nextY },
          ...Object.fromEntries(
            drag.followers.map((follower) => [
              follower.id,
              { x: follower.startX + dx, y: follower.startY + dy },
            ]),
          ),
        },
        { history: false, persist: false },
      );
    } else if (!drag.active && drag.followers.length > 0) {
      // A click on one card of a group picks just that card.
      store.selectBlock(drag.blockId);
    }
    if (moved || drag.historyRecorded) store.schedulePersist();
    drag.element.style.removeProperty('transform');
    for (const follower of drag.followers) {
      follower.element?.style.removeProperty('transform');
    }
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
