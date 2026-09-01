import { useCallback } from 'react';

import { useWorkspaceStore } from '@/stores/workspace-store';

export function useBlockActions() {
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
    useWorkspaceStore.getState().deleteBlock(id);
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
