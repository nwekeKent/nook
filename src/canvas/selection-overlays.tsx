import { useShallow } from 'zustand/react/shallow';

import { useCanvasToolStore } from '@/stores/canvas-tool-store';
import { useWorkspaceStore } from '@/stores/workspace-store';

const GROUP_OUTSET = 14;

// A dashed outline around a group selection, drawn in the canvas world so it
// pans and zooms with the cards. Hidden while the group is being dragged,
// since the cards move by transform and the outline would lag behind.
export function GroupSelectionFrame() {
  const bounds = useWorkspaceStore(
    useShallow((state) => {
      if (state.selectedIds.size < 2 || state.draggingBlockId) return null;
      let left = Infinity;
      let top = Infinity;
      let right = -Infinity;
      let bottom = -Infinity;
      for (const id of state.selectedIds) {
        const block = state.blocks[id];
        if (!block) continue;
        left = Math.min(left, block.x);
        top = Math.min(top, block.y);
        right = Math.max(right, block.x + block.width);
        bottom = Math.max(bottom, block.y + block.height);
      }
      if (left === Infinity) return null;
      return { left, top, right, bottom };
    }),
  );
  if (!bounds) return null;

  return (
    <div
      aria-hidden="true"
      className="border-accent-brand pointer-events-none absolute rounded-md border border-dashed"
      data-group-frame
      style={{
        left: bounds.left - GROUP_OUTSET,
        top: bounds.top - GROUP_OUTSET,
        width: bounds.right - bounds.left + GROUP_OUTSET * 2,
        height: bounds.bottom - bounds.top + GROUP_OUTSET * 2,
        zIndex: 2147483645,
      }}
    />
  );
}

// The Shift+drag selection box, in screen pixels over the canvas.
export function MarqueeBox() {
  const marquee = useCanvasToolStore((state) => state.marquee);
  if (!marquee || (marquee.width < 2 && marquee.height < 2)) return null;

  return (
    <div
      aria-hidden="true"
      className="border-accent-brand bg-accent-brand/8 pointer-events-none absolute z-10 rounded-[3px] border"
      data-marquee
      style={{
        left: marquee.x,
        top: marquee.y,
        width: marquee.width,
        height: marquee.height,
      }}
    />
  );
}
