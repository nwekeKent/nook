import { useLayoutEffect, useRef, type RefObject } from 'react';

import { AUTO_GROW_CAP } from '@/canvas/viewport-constants';

export function useAutoGrow(
  ref: RefObject<HTMLElement | null>,
  blockHeight: number,
  isEditing: boolean,
  resizeHeight: (height: number) => void,
  growWhenNotEditing = false,
) {
  const lastScrollHeightRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const scrollHeight = element.scrollHeight;
      const previousScrollHeight = lastScrollHeightRef.current;
      lastScrollHeightRef.current = scrollHeight;

      if (!growWhenNotEditing && !isEditing) return;
      if (element.closest('[data-resizing="true"]')) return;
      if (previousScrollHeight !== null && scrollHeight <= previousScrollHeight)
        return;

      const desired = scrollHeight + (blockHeight - element.clientHeight);
      const target = Math.min(desired, AUTO_GROW_CAP);
      if (target > blockHeight + 1) {
        resizeHeight(target);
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
  }, [blockHeight, growWhenNotEditing, isEditing, ref, resizeHeight]);
}
