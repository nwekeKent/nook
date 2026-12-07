import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useShallow } from 'zustand/react/shallow';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowUpRight01Icon,
  Cancel01Icon,
  FolderExportIcon,
} from '@hugeicons/core-free-icons';

import { blockRegistry } from '@/blocks/block-registry';
import { stickyPalette } from '@/blocks/sticky/sticky-colors';
import type { Block } from '@/blocks/types';
import { cardSurfaces } from '@/canvas/card-surfaces';
import { blockBodyText, blockDisplayTitle } from '@/canvas/search';
import { GRID_SIZE } from '@/canvas/viewport-constants';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

type FolderViewProps = {
  onTakeOut: (id: string, position?: { x: number; y: number }) => void;
  onUngroup: (id: string) => void;
};

type TileDrag = {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  // Where the pointer grabbed the tile, so the ghost doesn't jump.
  grabX: number;
  grabY: number;
  width: number;
  active: boolean;
  outside: boolean;
  // Where the tile would land if dropped inside the panel.
  overIndex: number | null;
};

const DRAG_SLOP_PX = 4;
// The dropped card's header lands under the pointer.
const DROP_GRAB = { x: 32, y: 18 };

function moveItem<T>(items: T[], from: number, to: number) {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function snap(value: number) {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

// Where a screen point lands on the canvas, in world coordinates.
function worldPointAt(clientX: number, clientY: number) {
  const canvas = document.querySelector<HTMLElement>('[data-canvas]');
  const rect = canvas?.getBoundingClientRect();
  const { viewport } = useWorkspaceStore.getState();
  return {
    x: (clientX - (rect?.left ?? 0) - viewport.x) / viewport.zoom,
    y: (clientY - (rect?.top ?? 0) - viewport.y) / viewport.zoom,
  };
}

function CardTile({ block }: { block: Block }) {
  const definition = blockRegistry[block.type];
  const style: CSSProperties =
    block.type === 'sticky'
      ? {
          backgroundColor: stickyPalette[block.content.color].paper,
          color: stickyPalette[block.content.color].ink,
        }
      : (cardSurfaces(block).surface as CSSProperties);
  const text = blockBodyText(block).trim();

  return (
    <div
      className={cn(
        'flex h-36 flex-col overflow-hidden border text-left',
        block.type === 'sticky'
          ? 'rounded-[6px] border-black/10'
          : 'rounded-xl border-(--card-border) bg-(--card) text-(--card-foreground)',
      )}
      style={style}
    >
      {block.type === 'sticky' ? null : (
        <div className="flex h-9 shrink-0 items-center gap-2 border-b border-(--card-border) bg-(--card-header) px-2.5">
          <span
            aria-hidden="true"
            className="flex size-5 shrink-0 items-center justify-center rounded"
            style={{
              backgroundColor: definition.accent.soft,
              color: definition.accent.fg,
            }}
          >
            <HugeiconsIcon icon={definition.icon} size={12} strokeWidth={2.2} />
          </span>
          <span className="truncate font-mono text-[12px] font-medium">
            {blockDisplayTitle(block)}
          </span>
        </div>
      )}
      <p
        className={cn(
          'line-clamp-4 px-2.5 py-2 text-[12px] leading-relaxed whitespace-pre-line',
          block.type === 'sticky' ? 'text-[13px] font-medium' : 'opacity-80',
          block.type === 'code' && 'font-mono text-[11px]',
        )}
      >
        {text || (block.type === 'sticky' ? '' : 'Empty')}
      </p>
    </div>
  );
}

// An opened folder: its cards in a grid. Dragging a card out of the panel
// drops it on the canvas where the pointer lands.
export function FolderView({ onTakeOut, onUngroup }: FolderViewProps) {
  const openFolderId = useCanvasToolStore((state) => state.openFolderId);
  const setOpenFolderId = useCanvasToolStore((state) => state.setOpenFolderId);
  const folder = useWorkspaceStore((state) =>
    openFolderId && state.blocks[openFolderId]?.type === 'folder'
      ? state.blocks[openFolderId]
      : undefined,
  );
  const members = useWorkspaceStore(
    useShallow((state) =>
      Object.values(state.blocks)
        .filter(
          (block) => openFolderId !== null && block.folderId === openFolderId,
        )
        .sort((a, b) => a.zIndex - b.zIndex),
    ),
  );
  const popupRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [drag, setDragState] = useState<TileDrag | null>(null);
  // Pointer handlers read the ref, so quick events never see a stale drag.
  const dragRef = useRef<TileDrag | null>(null);
  function setDrag(next: TileDrag | null) {
    dragRef.current = next;
    setDragState(next);
  }
  const draggedBlock = drag?.active
    ? members.find((block) => block.id === drag.id)
    : undefined;
  // While a tile is dragged inside the panel, the others make room for it.
  const dragIndex = drag
    ? members.findIndex((block) => block.id === drag.id)
    : -1;
  const shown =
    drag?.active && !drag.outside && drag.overIndex !== null && dragIndex >= 0
      ? moveItem(members, dragIndex, drag.overIndex)
      : members;

  // The tile under the pointer, as an index into the tiles as shown.
  function tileIndexAt(clientX: number, clientY: number) {
    const tiles =
      listRef.current?.querySelectorAll<HTMLElement>('[data-folder-tile]');
    if (!tiles) return null;
    for (const [index, tile] of [...tiles].entries()) {
      const rect = tile.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      )
        return index;
    }
    return null;
  }

  function reorder(ids: string[]) {
    if (folder) useWorkspaceStore.getState().reorderFolder(folder.id, ids);
  }

  // Alt+arrow moves the focused tile one place, keeping focus on it.
  function handleTileKeyDown(event: KeyboardEvent<HTMLElement>, id: string) {
    if (!event.altKey) return;
    const step =
      event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? -1
        : event.key === 'ArrowRight' || event.key === 'ArrowDown'
          ? 1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const from = members.findIndex((block) => block.id === id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= members.length) return;
    reorder(moveItem(members, from, to).map((block) => block.id));
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelector<HTMLElement>(`[data-folder-tile="${id}"]`)
        ?.focus();
    });
  }

  function isOutsidePanel(clientX: number, clientY: number) {
    const rect = popupRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>, id: string) {
    if (event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('button'))
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    // The list holds the capture: tiles move around in it while dragging.
    listRef.current?.setPointerCapture?.(event.pointerId);
    setDrag({
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      grabX: event.clientX - rect.left,
      grabY: event.clientY - rect.top,
      width: rect.width,
      active: false,
      outside: false,
      overIndex: null,
    });
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const moved =
      Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >
      DRAG_SLOP_PX;
    const outside = isOutsidePanel(event.clientX, event.clientY);
    const active = drag.active || moved;
    setDrag({
      ...drag,
      x: event.clientX,
      y: event.clientY,
      active,
      outside,
      overIndex:
        active && !outside
          ? (tileIndexAt(event.clientX, event.clientY) ?? drag.overIndex)
          : null,
    });
  }

  function handlePointerUp(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setDrag(null);
    if (!drag.active) return;
    if (!isOutsidePanel(event.clientX, event.clientY)) {
      const from = members.findIndex((block) => block.id === drag.id);
      if (drag.overIndex !== null && from >= 0 && drag.overIndex !== from) {
        reorder(
          moveItem(members, from, drag.overIndex).map((block) => block.id),
        );
      }
      return;
    }
    const point = worldPointAt(event.clientX, event.clientY);
    onTakeOut(drag.id, {
      x: snap(point.x - DROP_GRAB.x),
      y: snap(point.y - DROP_GRAB.y),
    });
  }

  const name = folder?.title ?? 'Folder';

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) setOpenFolderId(null);
      }}
      open={folder !== undefined}
    >
      <DialogContent
        className={cn(
          'flex max-h-[min(40rem,calc(100vh-4rem))] w-[min(52rem,calc(100vw-2rem))] flex-col p-0 transition-[scale,opacity,background-color]',
          drag?.outside && 'bg-transparent! shadow-none!',
        )}
        data-folder-view
        ref={popupRef}
      >
        <div
          className={cn(
            'flex items-center gap-2 border-b px-5 py-3.5 transition-opacity',
            drag?.outside && 'opacity-0',
          )}
        >
          <DialogTitle className="truncate">{name}</DialogTitle>
          <span className="bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-[11px] font-medium">
            {members.length}
          </span>
          <span className="ml-auto" />
          {folder ? (
            <Button
              onClick={() => onUngroup(folder.id)}
              size="sm"
              variant="ghost"
            >
              <HugeiconsIcon icon={FolderExportIcon} size={16} />
              Ungroup
            </Button>
          ) : null}
          <DialogClose
            render={
              <Button aria-label="Close folder" size="icon" variant="ghost" />
            }
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </DialogClose>
        </div>

        {members.length === 0 ? (
          <p
            className={cn(
              'text-muted-foreground px-5 py-10 text-center text-[13px] transition-opacity',
              drag?.outside && 'opacity-0',
            )}
          >
            This folder is empty. Select cards on the canvas and use Move to
            folder to add some.
          </p>
        ) : (
          <ul
            aria-label={`Cards in ${name}`}
            className="grid min-h-0 grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] gap-3 overflow-y-auto p-5"
            onLostPointerCapture={() => setDrag(null)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            ref={listRef}
          >
            {shown.map((block) => {
              const title = blockDisplayTitle(block);
              const dragged = drag?.active && drag.id === block.id;
              return (
                <li
                  aria-label={title}
                  className={cn(
                    'group focus-visible:ring-accent-brand relative cursor-grab touch-none rounded-xl transition-opacity outline-none select-none focus-visible:ring-2 focus-visible:ring-offset-2',
                    dragged && 'opacity-30',
                    drag?.outside && !dragged && 'opacity-0',
                  )}
                  data-folder-tile={block.id}
                  key={block.id}
                  onKeyDown={(event) => handleTileKeyDown(event, block.id)}
                  onPointerDown={(event) => handlePointerDown(event, block.id)}
                  tabIndex={0}
                >
                  <CardTile block={block} />
                  <Button
                    aria-label={`Take out ${title}`}
                    className="surface-floating absolute top-1.5 right-1.5 size-7 rounded-md opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={() => onTakeOut(block.id)}
                    size="icon"
                    title="Put back on the canvas"
                    variant="ghost"
                  >
                    <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <p
          className={cn(
            'text-muted-foreground border-t px-5 py-2.5 text-center text-[12px] transition-opacity',
            drag?.outside && 'opacity-0',
          )}
        >
          Drag to reorder, or out to put a card back on the canvas
        </p>
      </DialogContent>
      {drag && draggedBlock
        ? createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed z-[60] rotate-[1.5deg] shadow-[0_16px_32px_rgb(0_0_0/0.18)]"
              data-folder-ghost
              style={{
                left: drag.x - drag.grabX,
                top: drag.y - drag.grabY,
                width: drag.width,
              }}
            >
              <CardTile block={draggedBlock} />
            </div>,
            document.body,
          )
        : null}
    </Dialog>
  );
}
