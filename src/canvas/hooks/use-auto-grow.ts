import { useLayoutEffect, type RefObject } from 'react';

import { AUTO_GROW_CAP } from '@/canvas/viewport-constants';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function useAutoGrow(
  blockId: string,
  ref: RefObject<HTMLElement | null>,
  growWhenNotEditing = false,
) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const store = useWorkspaceStore.getState();
    const block = store.blocks[blockId];
    if (!block) return;
    if (!growWhenNotEditing && store.editingBlockId !== blockId) return;

    const desired =
      element.scrollHeight + (block.height - element.clientHeight);
    const target = Math.min(desired, AUTO_GROW_CAP);
    if (target > block.height + 1) {
      store.resizeBlock(blockId, { height: target });
    }
  });
}
