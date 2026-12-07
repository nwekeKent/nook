import { create } from 'zustand';

import type { SnapGuide } from '@/canvas/snapping';

export type CanvasTool = 'select' | 'hand';

type CanvasToolStore = {
  tool: CanvasTool;
  // Holding Space borrows the hand without changing the chosen tool.
  spaceHeld: boolean;
  // Alignment guides for the card being dragged, in world coordinates.
  guides: SnapGuide[];
  searchOpen: boolean;
  // A card that search just jumped to, ringed for a moment. The key restarts
  // the ring when the same card is picked twice.
  flash: { id: string; key: number } | null;
  // Cards without this tag are dimmed.
  tagFilter: string | null;
  tagEditingBlockId: string | null;
  // The Shift+drag selection box, in canvas (screen) pixels.
  marquee: { x: number; y: number; width: number; height: number } | null;
  setTool: (tool: CanvasTool) => void;
  setSpaceHeld: (held: boolean) => void;
  setGuides: (guides: SnapGuide[]) => void;
  setSearchOpen: (open: boolean) => void;
  flashBlock: (id: string) => void;
  clearFlash: () => void;
  setTagFilter: (tag: string | null) => void;
  setTagEditingBlockId: (id: string | null) => void;
  setMarquee: (marquee: CanvasToolStore['marquee']) => void;
};

function sameGuides(left: SnapGuide[], right: SnapGuide[]) {
  return (
    left.length === right.length &&
    left.every(
      (guide, index) =>
        guide.axis === right[index].axis &&
        guide.position === right[index].position &&
        guide.start === right[index].start &&
        guide.end === right[index].end,
    )
  );
}

// Session-only canvas UI state. None of it is saved.
export const useCanvasToolStore = create<CanvasToolStore>()((set, get) => ({
  tool: 'select',
  spaceHeld: false,
  guides: [],
  searchOpen: false,
  flash: null,
  tagFilter: null,
  tagEditingBlockId: null,
  marquee: null,
  setTool: (tool) => set({ tool }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  flashBlock: (id) => set({ flash: { id, key: (get().flash?.key ?? 0) + 1 } }),
  clearFlash: () => set({ flash: null }),
  setTagFilter: (tagFilter) => set({ tagFilter }),
  setTagEditingBlockId: (tagEditingBlockId) => set({ tagEditingBlockId }),
  setMarquee: (marquee) => set({ marquee }),
  setSpaceHeld: (spaceHeld) => {
    if (get().spaceHeld !== spaceHeld) set({ spaceHeld });
  },
  setGuides: (guides) => {
    if (!sameGuides(get().guides, guides)) set({ guides });
  },
}));

export function selectActiveTool(state: CanvasToolStore): CanvasTool {
  return state.spaceHeld ? 'hand' : state.tool;
}
