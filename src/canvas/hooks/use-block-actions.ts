import { useCallback, useEffect } from 'react';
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

export function useBlockActions(createBlock?: CreateBlock) {
  const editingBlockId = useWorkspaceStore((state) => state.editingBlockId);
  const titleEditingBlockId = useWorkspaceStore(
    (state) => state.titleEditingBlockId,
  );

  const editBlock = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(id);
    store.bringToFront(id);
    store.setTitleEditingBlockId(null);
    store.setEditingBlockId(id);
  }, []);

  const deleteBlock = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    const block = store.blocks[id];
    if (!block) return;
    store.deleteBlock(id);
    toast(`${block.title ?? block.type} deleted`, {
      action: { label: 'Undo', onClick: () => store.undo() },
    });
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
        if (event.shiftKey) store.redo();
        else store.undo();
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
  }, [createBlock, deleteBlock]);

  return {
    editingBlockId,
    titleEditingBlockId,
    editBlock,
    editTitle,
    commitTitle,
    submitTitle,
    cancelTitleEdit,
    deleteBlock,
  };
}
