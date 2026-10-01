import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { BlockType } from '@/blocks/types';
import { useWorkspaceStore } from '@/stores/workspace-store';

type CreateBlock = (type: BlockType) => string;

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest('input,textarea,select,[contenteditable="true"]'))
  );
}

function focusWorkspaceTarget(blockId?: string) {
  requestAnimationFrame(() => {
    const target = blockId
      ? Array.from(
          document.querySelectorAll<HTMLElement>('[data-block-id]'),
        ).find((element) => element.dataset.blockId === blockId)
      : document.querySelector<HTMLElement>('[data-canvas]');
    target?.focus();
  });
}

export function useBlockActions(createBlock?: CreateBlock) {
  const [announcement, setAnnouncement] = useState('');

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(message));
  }, []);

  const runHistory = useCallback(
    (direction: 'undo' | 'redo') => {
      const store = useWorkspaceStore.getState();
      const selectedId = store.selectedIds.values().next().value;
      const beforeIds = new Set(Object.keys(store.blocks));
      store[direction]();
      const nextStore = useWorkspaceStore.getState();
      const restoredId = Object.keys(nextStore.blocks).find(
        (id) => !beforeIds.has(id),
      );
      const focusId = restoredId ?? selectedId;

      if (focusId && nextStore.blocks[focusId]) {
        nextStore.selectBlock(focusId);
        focusWorkspaceTarget(focusId);
      } else {
        focusWorkspaceTarget();
      }
      announce(direction === 'undo' ? 'Undo complete' : 'Redo complete');
    },
    [announce],
  );

  const editBlock = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(id);
    store.bringToFront(id);
    store.setTitleEditingBlockId(null);
    store.setEditingBlockId(id);
  }, []);

  const deleteBlock = useCallback(
    (id: string) => {
      const store = useWorkspaceStore.getState();
      const block = store.blocks[id];
      if (!block) return;
      const ids = Object.keys(store.blocks);
      const deletedIndex = ids.indexOf(id);
      store.deleteBlock(id);
      const remainingIds = Object.keys(useWorkspaceStore.getState().blocks);
      const focusId =
        remainingIds[Math.min(deletedIndex, remainingIds.length - 1)];

      if (focusId) {
        useWorkspaceStore.getState().selectBlock(focusId);
        focusWorkspaceTarget(focusId);
      } else {
        focusWorkspaceTarget();
      }
      announce(`${block.title ?? block.type} deleted`);
      toast(`${block.title ?? block.type} deleted`, {
        action: { label: 'Undo', onClick: () => runHistory('undo') },
      });
    },
    [announce, runHistory],
  );

  const editTitle = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(id);
    store.bringToFront(id);
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(id);
  }, []);

  const commitTitle = useCallback((id: string, title: string) => {
    const store = useWorkspaceStore.getState();
    store.updateBlockTitle(id, title);
    if (store.titleEditingBlockId === id) store.setTitleEditingBlockId(null);
  }, []);

  const submitTitle = useCallback((id: string, title: string) => {
    const store = useWorkspaceStore.getState();
    store.updateBlockTitle(id, title);
    store.setTitleEditingBlockId(null);
    store.setEditingBlockId(id);
  }, []);

  const cancelTitleEdit = useCallback(() => {
    useWorkspaceStore.getState().setTitleEditingBlockId(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const store = useWorkspaceStore.getState();
      const modifier = event.metaKey || event.ctrlKey;

      if (modifier && event.key.toLowerCase() === 'z') {
        if (isEditableTarget(event.target)) return;
        event.preventDefault();
        runHistory(event.shiftKey ? 'redo' : 'undo');
        return;
      }

      if (modifier && event.shiftKey && createBlock) {
        const shortcuts: Partial<Record<string, BlockType>> = {
          n: 'note',
          c: 'code',
          l: 'link',
          t: 'task',
        };
        const type = shortcuts[event.key.toLowerCase()];
        if (type) {
          event.preventDefault();
          createBlock(type);
          return;
        }
      }

      if (event.key === 'Escape') {
        store.setEditingBlockId(null);
        store.setTitleEditingBlockId(null);
        store.clearSelection();
        focusWorkspaceTarget();
        return;
      }

      const arrowDelta =
        event.key === 'ArrowLeft'
          ? { x: -1, y: 0 }
          : event.key === 'ArrowRight'
            ? { x: 1, y: 0 }
            : event.key === 'ArrowUp'
              ? { x: 0, y: -1 }
              : event.key === 'ArrowDown'
                ? { x: 0, y: 1 }
                : null;

      if (
        arrowDelta &&
        event.altKey &&
        !modifier &&
        !isEditableTarget(event.target)
      ) {
        const selectedId = store.selectedIds.values().next().value;
        const block = selectedId ? store.blocks[selectedId] : undefined;
        if (!block) return;
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const x = block.x + arrowDelta.x * step;
        const y = block.y + arrowDelta.y * step;
        store.moveBlock(block.id, x, y);
        announce(
          `${block.title ?? block.type} moved to ${Math.round(x)}, ${Math.round(y)}`,
        );
        return;
      }

      if (
        arrowDelta &&
        !event.altKey &&
        !modifier &&
        event.target instanceof HTMLElement &&
        event.target.matches('[data-canvas]')
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 120 : 40;
        store.setViewport({
          ...store.viewport,
          x: store.viewport.x - arrowDelta.x * step,
          y: store.viewport.y - arrowDelta.y * step,
        });
        announce('Canvas panned');
        return;
      }

      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        !isEditableTarget(event.target)
      ) {
        const selectedId = store.selectedIds.values().next().value;
        if (!selectedId) return;
        event.preventDefault();
        deleteBlock(selectedId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [announce, createBlock, deleteBlock, runHistory]);

  return {
    editBlock,
    editTitle,
    commitTitle,
    submitTitle,
    cancelTitleEdit,
    deleteBlock,
    announcement,
  };
}
