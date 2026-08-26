import type { StateCreator } from 'zustand';

import { demoBlocks } from '@/blocks/seed';
import type { Block } from '@/blocks/types';
import type { WorkspaceStore } from '../workspace-store';

export type BlocksSlice = {
  blocks: Record<string, Block>;
  selectedIds: Set<string>;
  draggingBlockId: string | null;
  addBlock: (block: Block) => void;
  moveBlock: (id: string, x: number, y: number) => void;
  bringToFront: (id: string) => void;
  selectBlock: (id: string) => void;
  clearSelection: () => void;
  setDraggingBlockId: (id: string | null) => void;
};

export const createBlocksSlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  BlocksSlice
> = (set, get) => ({
  blocks: Object.fromEntries(demoBlocks.map((block) => [block.id, block])),
  selectedIds: new Set<string>(),
  draggingBlockId: null,

  addBlock: (block) =>
    set((state) => ({ blocks: { ...state.blocks, [block.id]: block } })),

  moveBlock: (id, x, y) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    set({
      blocks: { ...state.blocks, [id]: { ...block, x, y } },
    });
  },

  bringToFront: (id) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    const maxZIndex = Object.values(state.blocks).reduce(
      (max, candidate) => Math.max(max, candidate.zIndex),
      0,
    );
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, zIndex: maxZIndex + 1 },
      },
    });
  },

  selectBlock: (id) => set({ selectedIds: new Set([id]) }),

  clearSelection: () => set({ selectedIds: new Set<string>() }),

  setDraggingBlockId: (id) => set({ draggingBlockId: id }),
});
