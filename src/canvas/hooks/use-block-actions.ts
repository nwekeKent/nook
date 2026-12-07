import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { BlockType, CardColor } from '@/blocks/types';
import { nearestVisibleRect } from '@/canvas/geometry';
import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { folderMembers, isOnCanvas } from '@/stores/slices/blocks-slice';
import { useWorkspaceStore } from '@/stores/workspace-store';

type CreateBlock = (type: BlockType) => string;

function isEditableTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest('input,textarea,select,[contenteditable="true"]'))
  );
}

function cardCount(count: number) {
  return `${count} ${count === 1 ? 'card' : 'cards'}`;
}

export const creationShortcuts: Partial<Record<string, BlockType>> = {
  n: 'note',
  c: 'code',
  l: 'link',
  t: 'task',
  s: 'sticky',
};

// Menus use letter keys for typeahead, so single-key shortcuts stay out.
function isMenuTarget(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest('[role="menu"],[role="dialog"]'))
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
      const restoredIds = Object.keys(nextStore.blocks).filter(
        (id) => !beforeIds.has(id),
      );
      const focusId = restoredIds[0] ?? selectedId;

      // Undoing a group delete brings the whole group back selected.
      if (restoredIds.length > 1) {
        nextStore.selectBlocks(restoredIds);
        focusWorkspaceTarget();
      } else if (focusId && nextStore.blocks[focusId]) {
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
      // A folder with cards asks what should happen to them first.
      if (
        block.type === 'folder' &&
        folderMembers(store.blocks, id).length > 0
      ) {
        useCanvasToolStore.getState().setPendingDelete([id]);
        return;
      }
      store.deleteBlock(id);
      const next = useWorkspaceStore.getState();
      const focusId = nearestVisibleRect(
        block,
        Object.values(next.blocks).filter(isOnCanvas),
        next.viewport,
        next.canvasSize,
      )?.id;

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

  const duplicateBlock = useCallback(
    (id: string) => {
      const store = useWorkspaceStore.getState();
      const block = store.blocks[id];
      const copyId = store.duplicateBlock(id);
      if (!block || !copyId) return;
      store.setEditingBlockId(null);
      store.setTitleEditingBlockId(null);
      store.selectBlock(copyId);
      focusWorkspaceTarget(copyId);
      announce(`${block.title ?? block.type} duplicated`);
    },
    [announce],
  );

  const bringToFront = useCallback(
    (id: string) => {
      const store = useWorkspaceStore.getState();
      const block = store.blocks[id];
      if (!block) return;
      store.bringToFront(id);
      announce(`${block.title ?? block.type} brought to front`);
    },
    [announce],
  );

  const sendToBack = useCallback(
    (id: string) => {
      const store = useWorkspaceStore.getState();
      const block = store.blocks[id];
      if (!block) return;
      store.sendToBack(id);
      announce(`${block.title ?? block.type} sent to back`);
    },
    [announce],
  );

  // Group actions take the current selection; each is one undo step.
  const deleteSelection = useCallback(() => {
    const store = useWorkspaceStore.getState();
    const ids = [...store.selectedIds].filter((id) => store.blocks[id]);
    if (ids.length === 0) return;
    if (ids.length === 1) {
      deleteBlock(ids[0]);
      return;
    }
    if (
      ids.some(
        (id) =>
          store.blocks[id].type === 'folder' &&
          folderMembers(store.blocks, id).length > 0,
      )
    ) {
      useCanvasToolStore.getState().setPendingDelete(ids);
      return;
    }
    store.deleteBlocks(ids);
    useWorkspaceStore.getState().clearSelection();
    focusWorkspaceTarget();
    const message = `${cardCount(ids.length)} deleted`;
    announce(message);
    toast(message, {
      action: { label: 'Undo', onClick: () => runHistory('undo') },
    });
  }, [announce, deleteBlock, runHistory]);

  const duplicateSelection = useCallback(() => {
    const store = useWorkspaceStore.getState();
    const ids = [...store.selectedIds].filter((id) => store.blocks[id]);
    if (ids.length === 0) return;
    if (ids.length === 1) {
      duplicateBlock(ids[0]);
      return;
    }
    const copies = store.duplicateBlocks(ids);
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(null);
    store.selectBlocks(copies);
    announce(`${cardCount(copies.length)} duplicated`);
  }, [announce, duplicateBlock]);

  const restackSelection = useCallback(
    (to: 'front' | 'back') => {
      const store = useWorkspaceStore.getState();
      const ids = [...store.selectedIds];
      if (ids.length === 0) return;
      if (ids.length === 1) {
        (to === 'front' ? bringToFront : sendToBack)(ids[0]);
        return;
      }
      store.restackBlocks(ids, to);
      announce(
        `${cardCount(ids.length)} ${to === 'front' ? 'brought to front' : 'sent to back'}`,
      );
    },
    [announce, bringToFront, sendToBack],
  );

  const colorSelection = useCallback((color: CardColor | undefined) => {
    const store = useWorkspaceStore.getState();
    store.setBlocksColor(store.selectedIds, color);
  }, []);

  const tidySelection = useCallback(() => {
    const store = useWorkspaceStore.getState();
    if (store.selectedIds.size < 2) return;
    store.tidyBlocks(store.selectedIds);
    announce(`${cardCount(store.selectedIds.size)} tidied`);
  }, [announce]);

  const selectAll = useCallback(() => {
    const store = useWorkspaceStore.getState();
    const ids = Object.values(store.blocks)
      .filter(isOnCanvas)
      .map((block) => block.id);
    if (ids.length === 0) return;
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(null);
    store.selectBlocks(ids);
    announce(`${cardCount(ids.length)} selected`);
  }, [announce]);

  // Answers the folder question: keep the folders' cards on the canvas, or
  // delete them along with the folders.
  const confirmDelete = useCallback(
    (folderContents: 'keep' | 'delete') => {
      const tools = useCanvasToolStore.getState();
      const ids = tools.pendingDelete;
      tools.setPendingDelete(null);
      if (!ids) return;
      const store = useWorkspaceStore.getState();
      const folders = ids.filter((id) => store.blocks[id]?.type === 'folder');
      const contents = folders.flatMap((id) => folderMembers(store.blocks, id));
      store.deleteBlocks(ids, { folderContents });
      const next = useWorkspaceStore.getState();
      if (folderContents === 'keep') {
        next.selectBlocks(contents.map((block) => block.id));
      } else {
        next.clearSelection();
      }
      focusWorkspaceTarget();
      const deleted =
        folderContents === 'delete' ? ids.length + contents.length : ids.length;
      const message =
        folderContents === 'keep'
          ? `${folders.length === 1 ? 'Folder' : `${folders.length} folders`} deleted, ${cardCount(contents.length)} kept`
          : `${cardCount(deleted)} deleted`;
      announce(message);
      toast(message, {
        action: { label: 'Undo', onClick: () => runHistory('undo') },
      });
    },
    [announce, runHistory],
  );

  const cancelDelete = useCallback(() => {
    useCanvasToolStore.getState().setPendingDelete(null);
  }, []);

  const openFolder = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    if (store.blocks[id]?.type !== 'folder') return;
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(null);
    store.selectBlock(id);
    useCanvasToolStore.getState().setOpenFolderId(id);
  }, []);

  const moveCardsToFolder = useCallback(
    (
      ids: Iterable<string>,
      target: { folderId: string } | { name: string },
      // Start typing the folder's name instead of focusing the folder card.
      options: { editName?: boolean } = {},
    ) => {
      const store = useWorkspaceStore.getState();
      const list = [...ids];
      const count = list.filter(
        (id) => store.blocks[id] && store.blocks[id].type !== 'folder',
      ).length;
      const folderId = store.moveToFolder(list, target);
      if (!folderId) return;
      const next = useWorkspaceStore.getState();
      next.selectBlock(folderId);
      if (options.editName) next.setTitleEditingBlockId(folderId);
      else focusWorkspaceTarget(folderId);
      const name = next.blocks[folderId].title ?? 'folder';
      const message = `${cardCount(count)} moved to ${name}`;
      announce(message);
      toast(message, {
        action: { label: 'Undo', onClick: () => runHistory('undo') },
      });
      return folderId;
    },
    [announce, runHistory],
  );

  const moveSelectionToFolder = useCallback(
    (target: { folderId: string } | { name: string }) =>
      moveCardsToFolder(useWorkspaceStore.getState().selectedIds, target),
    [moveCardsToFolder],
  );

  const takeOutOfFolder = useCallback(
    (id: string, position?: { x: number; y: number }) => {
      const store = useWorkspaceStore.getState();
      const block = store.blocks[id];
      if (!block?.folderId) return;
      store.takeOutOfFolder(id, position);
      announce(`${block.title ?? block.type} taken out of the folder`);
    },
    [announce],
  );

  const ungroupFolder = useCallback(
    (id: string) => {
      const store = useWorkspaceStore.getState();
      if (store.blocks[id]?.type !== 'folder') return;
      const contents = folderMembers(store.blocks, id);
      store.deleteBlocks([id], { folderContents: 'keep' });
      useCanvasToolStore.getState().setOpenFolderId(null);
      useWorkspaceStore
        .getState()
        .selectBlocks(contents.map((block) => block.id));
      focusWorkspaceTarget();
      const message = `Folder ungrouped, ${cardCount(contents.length)} back on the canvas`;
      announce(message);
      toast(message, {
        action: { label: 'Undo', onClick: () => runHistory('undo') },
      });
    },
    [announce, runHistory],
  );

  const editTags = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(id);
    store.setEditingBlockId(null);
    store.setTitleEditingBlockId(null);
    useCanvasToolStore.getState().setTagEditingBlockId(id);
  }, []);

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

      // Mod+D duplicates, Mod+] / Mod+[ restack, like Figma. Text fields keep
      // these keys.
      // Brackets go by key position too, for layouts where they need AltGr.
      const arrangeKey =
        event.code === 'BracketLeft'
          ? '['
          : event.code === 'BracketRight'
            ? ']'
            : event.key.toLowerCase();
      const arrange =
        modifier && !event.altKey && !event.shiftKey
          ? {
              d: duplicateSelection,
              ']': () => restackSelection('front'),
              '[': () => restackSelection('back'),
            }[arrangeKey]
          : undefined;
      if (arrange) {
        if (isEditableTarget(event.target) || isMenuTarget(event.target))
          return;
        if (store.selectedIds.size === 0) return;
        event.preventDefault();
        if (!event.repeat) arrange();
        return;
      }

      if (
        modifier &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'a'
      ) {
        if (isEditableTarget(event.target) || isMenuTarget(event.target))
          return;
        event.preventDefault();
        selectAll();
        return;
      }

      // Single-key creation, like Figma and tldraw. Mod+Shift+N/T/C are
      // reserved by browsers (incognito, reopen tab, inspect) and can't be
      // reliably intercepted.
      if (
        createBlock &&
        !modifier &&
        !event.altKey &&
        !event.shiftKey &&
        !event.repeat &&
        !isEditableTarget(event.target) &&
        !isMenuTarget(event.target)
      ) {
        const type = creationShortcuts[event.key.toLowerCase()];
        if (type) {
          event.preventDefault();
          createBlock(type);
          return;
        }
      }

      if (event.key === 'Escape') {
        // Escape in a menu or dialog only closes it.
        if (isMenuTarget(event.target)) return;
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
        const step = event.shiftKey ? 10 : 1;
        if (store.selectedIds.size > 1) {
          event.preventDefault();
          const positions: Record<string, { x: number; y: number }> = {};
          for (const id of store.selectedIds) {
            const block = store.blocks[id];
            if (!block) continue;
            positions[id] = {
              x: block.x + arrowDelta.x * step,
              y: block.y + arrowDelta.y * step,
            };
          }
          store.moveBlocks(positions);
          announce(`${cardCount(store.selectedIds.size)} moved`);
          return;
        }
        const selectedId = store.selectedIds.values().next().value;
        const block = selectedId ? store.blocks[selectedId] : undefined;
        if (!block) return;
        event.preventDefault();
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
        if (store.selectedIds.size === 0) return;
        event.preventDefault();
        deleteSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    announce,
    createBlock,
    deleteSelection,
    duplicateSelection,
    restackSelection,
    runHistory,
    selectAll,
  ]);

  return {
    editBlock,
    editTitle,
    commitTitle,
    submitTitle,
    cancelTitleEdit,
    deleteBlock,
    duplicateBlock,
    bringToFront,
    sendToBack,
    editTags,
    deleteSelection,
    duplicateSelection,
    restackSelection,
    colorSelection,
    tidySelection,
    selectAll,
    confirmDelete,
    cancelDelete,
    openFolder,
    moveCardsToFolder,
    moveSelectionToFolder,
    takeOutOfFolder,
    ungroupFolder,
    announcement,
  };
}
