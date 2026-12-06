import { create } from 'zustand';

import type { SnapGuide } from '@/canvas/snapping';

export type CanvasTool = 'select' | 'hand';

type CanvasToolStore = {
  tool: CanvasTool;
  // Holding Space borrows the hand without changing the chosen tool.
  spaceHeld: boolean;
  // Alignment guides for the card being dragged, in world coordinates.
  guides: SnapGuide[];
  setTool: (tool: CanvasTool) => void;
  setSpaceHeld: (held: boolean) => void;
  setGuides: (guides: SnapGuide[]) => void;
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
  setTool: (tool) => set({ tool }),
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
