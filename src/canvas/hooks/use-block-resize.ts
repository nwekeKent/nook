import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { resizeRect, screenDeltaToWorld } from '@/canvas/geometry';
import { snapResize, type SnapRect } from '@/canvas/snapping';
import { GRID_SIZE } from '@/canvas/viewport-constants';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { isOnCanvas } from '@/stores/slices/blocks-slice';
import {
  exceedsSlop,
  HOLD_TO_DRAG_MS,
  isPrimaryButtonHeld,
} from '@/canvas/hooks/pointer';
import { blockRegistry } from '@/blocks/block-registry';
import type { Block } from '@/blocks/types';
import type { Point } from '@/canvas/viewport-types';
import type { Viewport } from '@/canvas/viewport-types';
import { useWorkspaceStore } from '@/stores/workspace-store';

export type ResizeDirection = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

type ResizeHandleProps = {
  'aria-label': string;
  className: string;
  onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void;
  onLostPointerCapture: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void;
};

type ResizeGesture = {
  pointerId: number;
  blockId: string;
  direction: ResizeDirection;
  startPointer: Point;
  startBlock: Pick<Block, 'x' | 'y' | 'width' | 'height'>;
  minSize: { width: number; height: number };
  zoom: number;
  // Cards the moving edges can line up with.
  others: SnapRect[];
  element: HTMLElement;
  nextBlock: Pick<Block, 'x' | 'y' | 'width' | 'height'>;
  previousUserSelect: string;
  // A press only resizes once it has been held (see pointer.ts).
  active: boolean;
  holdTimer: ReturnType<typeof setTimeout>;
};

export type BlockResizeProps = {
  resizing: boolean;
  getResizeHandleProps: (direction: ResizeDirection) => ResizeHandleProps;
};

// Edges this close on screen line up while resizing, as when dragging.
const SNAP_THRESHOLD_PX = 6;

function movingEdges(direction: ResizeDirection) {
  return {
    x: direction.includes('w')
      ? ('start' as const)
      : direction.includes('e')
        ? ('end' as const)
        : undefined,
    y: direction.includes('n')
      ? ('start' as const)
      : direction.includes('s')
        ? ('end' as const)
        : undefined,
  };
}

const directionLabels: Record<ResizeDirection, string> = {
  n: 'Resize top edge',
  e: 'Resize right edge',
  s: 'Resize bottom edge',
  w: 'Resize left edge',
  ne: 'Resize top-right corner',
  nw: 'Resize top-left corner',
  se: 'Resize bottom-right corner',
  sw: 'Resize bottom-left corner',
};

const directionCursors: Record<ResizeDirection, string> = {
  n: 'cursor-n-resize',
  e: 'cursor-e-resize',
  s: 'cursor-s-resize',
  w: 'cursor-w-resize',
  ne: 'cursor-ne-resize',
  nw: 'cursor-nw-resize',
  se: 'cursor-se-resize',
  sw: 'cursor-sw-resize',
};

function renderResizePreview(resize: ResizeGesture) {
  const { x, y, width, height } = resize.nextBlock;
  Object.assign(resize.element.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
}

function restoreResizeStyle(
  resize: ResizeGesture,
  rect: Pick<Block, 'x' | 'y' | 'width' | 'height'>,
) {
  Object.assign(resize.element.style, {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
}

export function useBlockResize(beginCanvasInteraction: () => Viewport) {
  const resizeRef = useRef<ResizeGesture | null>(null);
  const [resizingBlockId, setResizingBlockId] = useState<string | null>(null);

  useEffect(
    () => () => {
      const resize = resizeRef.current;
      if (!resize) return;
      clearTimeout(resize.holdTimer);
      restoreResizeStyle(resize, resize.startBlock);
      delete resize.element.dataset.resizing;
      document.body.style.userSelect = resize.previousUserSelect;
      resizeRef.current = null;
      useCanvasToolStore.getState().setGuides([]);
    },
    [],
  );

  function startResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    blockId: string,
    direction: ResizeDirection,
  ) {
    if (event.button !== 0) return;

    const block = useWorkspaceStore.getState().blocks[blockId];
    if (!block) return;
    const element = event.currentTarget.closest<HTMLElement>('[data-block]');
    if (!element) return;
    const viewport = beginCanvasInteraction();

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    useWorkspaceStore.getState().selectBlock(blockId);
    const resize: ResizeGesture = {
      pointerId: event.pointerId,
      blockId,
      direction,
      startPointer: { x: event.clientX, y: event.clientY },
      startBlock: {
        x: block.x,
        y: block.y,
        width: block.width,
        height: block.height,
      },
      minSize: blockRegistry[block.type].minSize,
      zoom: viewport.zoom,
      others: Object.values(useWorkspaceStore.getState().blocks).filter(
        (candidate) => isOnCanvas(candidate) && candidate.id !== blockId,
      ),
      element,
      nextBlock: {
        x: block.x,
        y: block.y,
        width: block.width,
        height: block.height,
      },
      previousUserSelect: document.body.style.userSelect,
      active: false,
      holdTimer: setTimeout(() => {
        if (resizeRef.current !== resize) return;
        resize.active = true;
        element.dataset.resizing = 'true';
        setResizingBlockId(blockId);
      }, HOLD_TO_DRAG_MS),
    };
    resizeRef.current = resize;
    document.body.style.userSelect = 'none';
  }

  function moveResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== event.pointerId) return;

    event.preventDefault();
    // The release was missed (context menu, another window): stop resizing.
    if (!isPrimaryButtonHeld(event)) {
      endResize(event);
      return;
    }
    if (!resize.active) {
      // Moving away before the hold registers means this was a click.
      if (exceedsSlop(resize.startPointer, event.clientX, event.clientY)) {
        endResize(event);
      }
      return;
    }
    const delta = screenDeltaToWorld(
      {
        x: event.clientX - resize.startPointer.x,
        y: event.clientY - resize.startPointer.y,
      },
      resize.zoom,
    );
    const free = resizeRect(
      resize.startBlock,
      resize.direction,
      delta,
      resize.minSize,
    );
    // Alt resizes freely, and so does turning snapping off.
    if (event.altKey || !useCanvasToolStore.getState().snapping) {
      resize.nextBlock = free;
      useCanvasToolStore.getState().setGuides([]);
    } else {
      const snapped = snapResize(
        free,
        movingEdges(resize.direction),
        resize.others,
        { threshold: SNAP_THRESHOLD_PX / resize.zoom, gridSize: GRID_SIZE },
        resize.minSize,
      );
      resize.nextBlock = snapped.rect;
      useCanvasToolStore.getState().setGuides(snapped.guides);
    }
    renderResizePreview(resize);
  }

  function endResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resizeRef.current = null;
    clearTimeout(resize.holdTimer);
    useCanvasToolStore.getState().setGuides([]);
    if (resize.active) {
      useWorkspaceStore
        .getState()
        .resizeBlock(resize.blockId, resize.nextBlock);
      restoreResizeStyle(resize, resize.nextBlock);
    }
    delete resize.element.dataset.resizing;
    document.body.style.userSelect = resize.previousUserSelect;
    setResizingBlockId(null);
  }

  function resizeWithKeyboard(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    blockId: string,
    direction: ResizeDirection,
  ) {
    const step = event.shiftKey ? 10 : 1;
    const delta =
      event.key === 'ArrowLeft'
        ? { x: -step, y: 0 }
        : event.key === 'ArrowRight'
          ? { x: step, y: 0 }
          : event.key === 'ArrowUp'
            ? { x: 0, y: -step }
            : event.key === 'ArrowDown'
              ? { x: 0, y: step }
              : null;
    if (!delta) return;
    event.preventDefault();
    event.stopPropagation();
    beginCanvasInteraction();
    const store = useWorkspaceStore.getState();
    const block = store.blocks[blockId];
    if (!block) return;
    store.resizeBlock(
      blockId,
      resizeRect(block, direction, delta, blockRegistry[block.type].minSize),
    );
  }

  function getResizeHandleProps(
    blockId: string,
    direction: ResizeDirection,
  ): ResizeHandleProps {
    return {
      'aria-label': directionLabels[direction],
      className: directionCursors[direction],
      onKeyDown: (event) => resizeWithKeyboard(event, blockId, direction),
      onLostPointerCapture: endResize,
      onPointerCancel: endResize,
      onPointerDown: (event) => startResize(event, blockId, direction),
      onPointerMove: moveResize,
      onPointerUp: endResize,
    };
  }

  function getBlockResizeProps(blockId: string): BlockResizeProps {
    return {
      resizing: resizingBlockId === blockId,
      getResizeHandleProps: (direction) =>
        getResizeHandleProps(blockId, direction),
    };
  }

  return {
    getBlockResizeProps,
    resizingBlockId,
  };
}
