import { useCallback } from 'react';

import { useWorkspaceStore } from '@/stores/workspace-store';

export function useBlockActions() {
  const editingBlockId = useWorkspaceStore((state) => state.editingBlockId);

  const editBlock = useCallback((id: string) => {
    const store = useWorkspaceStore.getState();
    store.selectBlock(id);
    store.bringToFront(id);
    store.setEditingBlockId(id);
  }, []);

  const deleteBlock = useCallback((id: string) => {
    useWorkspaceStore.getState().deleteBlock(id);
  }, []);

  return { editingBlockId, editBlock, deleteBlock };
}
