import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';

import { screenDeltaToWorld } from '@/canvas/geometry';
import type { Block } from '@/blocks/types';
import type { Point } from '@/canvas/viewport-types';
import { useWorkspaceStore } from '@/stores/workspace-store';

export type ResizeDirection = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

type ResizeHandleProps = {
  'aria-label': string;
  className: string;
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
};

export type BlockResizeProps = {
  resizing: boolean;
  getResizeHandleProps: (direction: ResizeDirection) => ResizeHandleProps;
};

const MIN_WIDTH = 180;
const MIN_HEIGHT = 96;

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

function hasDirection(direction: ResizeDirection, axis: 'x' | 'y') {
  return (
    direction.includes(axis === 'x' ? 'e' : 's') ||
    direction.includes(axis === 'x' ? 'w' : 'n')
  );
}

export function useBlockResize() {
  const resizeRef = useRef<ResizeGesture | null>(null);
  const [resizingBlockId, setResizingBlockId] = useState<string | null>(null);
  const blocks = useWorkspaceStore((state) => state.blocks);

  function startResize(
    event: ReactPointerEvent<HTMLButtonElement>,
    blockId: string,
    direction: ResizeDirection,
  ) {
    if (event.button !== 0) return;

    const block = useWorkspaceStore.getState().blocks[blockId];
    if (!block) return;

    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    useWorkspaceStore.getState().selectBlock(blockId);
    resizeRef.current = {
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
    };
    document.body.style.userSelect = 'none';
    setResizingBlockId(blockId);
  }

  function moveResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== event.pointerId) return;

    event.preventDefault();
    const zoom = useWorkspaceStore.getState().viewport.zoom;
    const delta = screenDeltaToWorld(
      {
        x: event.clientX - resize.startPointer.x,
        y: event.clientY - resize.startPointer.y,
      },
      zoom,
    );
    const { direction, startBlock } = resize;
    const horizontal = hasDirection(direction, 'x');
    const vertical = hasDirection(direction, 'y');
    const fromLeft = direction.includes('w');
    const fromTop = direction.includes('n');

    const rawWidth = startBlock.width + (fromLeft ? -delta.x : delta.x);
    const rawHeight = startBlock.height + (fromTop ? -delta.y : delta.y);
    const width = Math.max(MIN_WIDTH, rawWidth);
    const height = Math.max(MIN_HEIGHT, rawHeight);
    const next = {
      width: horizontal ? width : startBlock.width,
      height: vertical ? height : startBlock.height,
      ...(horizontal && fromLeft
        ? { x: startBlock.x + startBlock.width - width }
        : {}),
      ...(vertical && fromTop
        ? { y: startBlock.y + startBlock.height - height }
        : {}),
    };

    useWorkspaceStore.getState().resizeBlock(resize.blockId, next);
  }

  function endResize(event: ReactPointerEvent<HTMLButtonElement>) {
    const resize = resizeRef.current;
    if (!resize || resize.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resizeRef.current = null;
    document.body.style.userSelect = '';
    setResizingBlockId(null);
  }

  function getResizeHandleProps(
    blockId: string,
    direction: ResizeDirection,
  ): ResizeHandleProps {
    return {
      'aria-label': directionLabels[direction],
      className: directionCursors[direction],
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
    blocks,
    getBlockResizeProps,
    resizingBlockId,
  };
}
