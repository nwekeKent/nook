import { create } from 'zustand';

import type { SnapGuide } from '@/canvas/snapping';

export type CanvasTool = 'select' | 'hand';

const SNAPPING_KEY = 'nook-snapping';

// Snapping is a preference that outlives the session, so it is kept in
// localStorage like the theme.
function readSnapping() {
  try {
    return localStorage.getItem(SNAPPING_KEY) !== 'off';
  } catch {
    return true;
  }
}

export type TagMatch = 'any' | 'all';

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
  // Cards without these tags are dimmed: any of them, or all of them.
  tagFilters: string[];
  tagMatch: TagMatch;
  tagEditingBlockId: string | null;
  // The Shift+drag selection box, in canvas (screen) pixels.
  marquee: { x: number; y: number; width: number; height: number } | null;
  // Drags and resizes line up with cards and the grid. Alt still frees one.
  snapping: boolean;
  // The folder card a dragged card would drop into on release.
  dropFolderId: string | null;
  // The folder whose cards are shown in the open-folder view.
  openFolderId: string | null;
  // Cards waiting on the "what about the folder's cards?" question.
  pendingDelete: string[] | null;
  setTool: (tool: CanvasTool) => void;
  setSpaceHeld: (held: boolean) => void;
  setGuides: (guides: SnapGuide[]) => void;
  setSearchOpen: (open: boolean) => void;
  flashBlock: (id: string) => void;
  clearFlash: () => void;
  // Adds the tag to the filter, or takes it off if it's there.
  toggleTagFilter: (tag: string) => void;
  setTagFilters: (tags: string[]) => void;
  setTagMatch: (match: TagMatch) => void;
  setTagEditingBlockId: (id: string | null) => void;
  setMarquee: (marquee: CanvasToolStore['marquee']) => void;
  setSnapping: (snapping: boolean) => void;
  setDropFolderId: (id: string | null) => void;
  setOpenFolderId: (id: string | null) => void;
  setPendingDelete: (ids: string[] | null) => void;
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
  tagFilters: [],
  tagMatch: 'any',
  tagEditingBlockId: null,
  marquee: null,
  snapping: readSnapping(),
  dropFolderId: null,
  openFolderId: null,
  pendingDelete: null,
  setTool: (tool) => set({ tool }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  flashBlock: (id) => set({ flash: { id, key: (get().flash?.key ?? 0) + 1 } }),
  clearFlash: () => set({ flash: null }),
  toggleTagFilter: (tag) => {
    const current = get().tagFilters;
    set({
      tagFilters: current.includes(tag)
        ? current.filter((candidate) => candidate !== tag)
        : [...current, tag],
    });
  },
  setTagFilters: (tagFilters) => set({ tagFilters }),
  setTagMatch: (tagMatch) => set({ tagMatch }),
  setTagEditingBlockId: (tagEditingBlockId) => set({ tagEditingBlockId }),
  setMarquee: (marquee) => set({ marquee }),
  setSnapping: (snapping) => {
    try {
      localStorage.setItem(SNAPPING_KEY, snapping ? 'on' : 'off');
    } catch {
      // Private mode or full storage: the choice lasts for this session.
    }
    set({ snapping });
  },
  setDropFolderId: (dropFolderId) => {
    if (get().dropFolderId !== dropFolderId) set({ dropFolderId });
  },
  setOpenFolderId: (openFolderId) => set({ openFolderId }),
  setPendingDelete: (pendingDelete) => set({ pendingDelete }),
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
