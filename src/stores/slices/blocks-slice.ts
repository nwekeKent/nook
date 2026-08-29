import type { StateCreator } from 'zustand';

import { demoBlocks } from '@/blocks/seed';
import type { Block, BlockContent } from '@/blocks/types';
import type { WorkspaceStore } from '../workspace-store';

export type BlocksSlice = {
  blocks: Record<string, Block>;
  selectedIds: Set<string>;
  draggingBlockId: string | null;
  editingBlockId: string | null;
  addBlock: (block: Block) => void;
  moveBlock: (id: string, x: number, y: number) => void;
  resizeBlock: (
    id: string,
    size: Partial<Pick<Block, 'x' | 'y' | 'width' | 'height'>>,
  ) => void;
  updateBlockContent: (id: string, content: BlockContent) => void;
  deleteBlock: (id: string) => void;
  bringToFront: (id: string) => void;
  selectBlock: (id: string) => void;
  clearSelection: () => void;
  setDraggingBlockId: (id: string | null) => void;
  setEditingBlockId: (id: string | null) => void;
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
  editingBlockId: null,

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

  resizeBlock: (id, size) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    set({
      blocks: { ...state.blocks, [id]: { ...block, ...size } },
    });
  },

  updateBlockContent: (id, content) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, content } as Block,
      },
    });
  },

  deleteBlock: (id) => {
    const state = get();
    if (!state.blocks[id]) return;
    const blocks = { ...state.blocks };
    delete blocks[id];
    const selectedIds = new Set(state.selectedIds);
    selectedIds.delete(id);
    set({
      blocks,
      selectedIds,
      draggingBlockId:
        state.draggingBlockId === id ? null : state.draggingBlockId,
      editingBlockId: state.editingBlockId === id ? null : state.editingBlockId,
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

  setEditingBlockId: (id) => set({ editingBlockId: id }),
});
