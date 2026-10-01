import { useLayoutEffect, useRef, type RefObject } from 'react';

import { AUTO_GROW_CAP } from '@/canvas/viewport-constants';
import { useWorkspaceStore } from '@/stores/workspace-store';

export function useAutoGrow(
  blockId: string,
  ref: RefObject<HTMLElement | null>,
  growWhenNotEditing = false,
) {
  const lastScrollHeightRef = useRef<number | null>(null);
  const isEditing = useWorkspaceStore(
    (state) => state.editingBlockId === blockId,
  );

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const scrollHeight = element.scrollHeight;
      const previousScrollHeight = lastScrollHeightRef.current;
      lastScrollHeightRef.current = scrollHeight;

      const store = useWorkspaceStore.getState();
      const block = store.blocks[blockId];
      if (!block) return;
      if (!growWhenNotEditing && store.editingBlockId !== blockId) return;
      if (element.closest('[data-resizing="true"]')) return;
      if (previousScrollHeight !== null && scrollHeight <= previousScrollHeight)
        return;

      const desired = scrollHeight + (block.height - element.clientHeight);
      const target = Math.min(desired, AUTO_GROW_CAP);
      if (target > block.height + 1) {
        store.resizeBlock(blockId, { height: target }, { history: false });
      }
    };

    measure();
    element.addEventListener('input', measure);
    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    resizeObserver?.observe(element);
    const mutationObserver =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(measure);
    mutationObserver?.observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });

    return () => {
      element.removeEventListener('input', measure);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [blockId, growWhenNotEditing, isEditing, ref]);
}
