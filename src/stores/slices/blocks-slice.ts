import type { StateCreator } from 'zustand';

import type {
  Block,
  BlockContent,
  BlockContentByType,
  BlockType,
} from '@/blocks/types';
import type { WorkspaceStore } from '../workspace-store';

export type BlocksSlice = {
  blocks: Record<string, Block>;
  selectedIds: Set<string>;
  draggingBlockId: string | null;
  editingBlockId: string | null;
  titleEditingBlockId: string | null;
  addBlock: (block: Block) => void;
  moveBlock: (
    id: string,
    x: number,
    y: number,
    options?: MutationOptions,
  ) => void;
  resizeBlock: (
    id: string,
    size: Partial<Pick<Block, 'x' | 'y' | 'width' | 'height'>>,
    options?: MutationOptions,
  ) => void;
  updateBlockContent: <TType extends BlockType>(
    id: string,
    type: TType,
    content: BlockContentByType[TType],
  ) => void;
  updateBlockTitle: (id: string, title?: string) => void;
  deleteBlock: (id: string) => void;
  bringToFront: (id: string, options?: MutationOptions) => void;
  selectBlock: (id: string) => void;
  clearSelection: () => void;
  setDraggingBlockId: (id: string | null) => void;
  setEditingBlockId: (id: string | null) => void;
  setTitleEditingBlockId: (id: string | null) => void;
};

type MutationOptions = {
  history?: boolean;
  persist?: boolean;
};

function contentForBlock(block: Block, content: BlockContent): Block | null {
  const updatedAt = Date.now();
  if (block.type === 'note' && 'text' in content) {
    return { ...block, content, updatedAt };
  }
  if (block.type === 'code' && 'language' in content && 'code' in content) {
    return { ...block, content, updatedAt };
  }
  if (block.type === 'link' && 'url' in content) {
    return { ...block, content, updatedAt };
  }
  if (block.type === 'task' && 'items' in content) {
    return { ...block, content, updatedAt };
  }
  if (block.type === 'sticky' && 'text' in content && 'color' in content) {
    return { ...block, content, updatedAt };
  }
  return null;
}

export const createBlocksSlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  BlocksSlice
> = (set, get) => ({
  blocks: {},
  selectedIds: new Set<string>(),
  draggingBlockId: null,
  editingBlockId: null,
  titleEditingBlockId: null,

  addBlock: (block) => {
    get().recordHistory(`add:${block.id}`);
    set((state) => ({ blocks: { ...state.blocks, [block.id]: block } }));
    get().schedulePersist(true);
  },

  moveBlock: (id, x, y, options = {}) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    if (block.x === x && block.y === y) return;
    if (options.history !== false) state.recordHistory(`move:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, x, y, updatedAt: Date.now() },
      },
    });
    if (options.persist !== false) get().schedulePersist();
  },

  resizeBlock: (id, size, options = {}) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    if (options.history !== false) state.recordHistory(`resize:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, ...size, updatedAt: Date.now() },
      },
    });
    if (options.persist !== false) get().schedulePersist();
  },

  updateBlockContent: (id, type, content) => {
    const state = get();
    const block = state.blocks[id];
    if (!block || block.type !== type) return;
    const nextBlock = contentForBlock(block, content);
    if (!nextBlock) return;
    state.recordHistory(`content:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: nextBlock,
      },
    });
    get().schedulePersist();
  },

  updateBlockTitle: (id, title) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    const normalizedTitle = title?.trim() || undefined;
    if (block.title === normalizedTitle) return;
    state.recordHistory(`title:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, title: normalizedTitle, updatedAt: Date.now() },
      },
    });
    get().schedulePersist();
  },

  deleteBlock: (id) => {
    const state = get();
    if (!state.blocks[id]) return;
    state.recordHistory(`delete:${id}`);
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
      titleEditingBlockId:
        state.titleEditingBlockId === id ? null : state.titleEditingBlockId,
    });
    get().schedulePersist(true);
  },

  bringToFront: (id, options = {}) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    const maxZIndex = Object.values(state.blocks).reduce(
      (max, candidate) => Math.max(max, candidate.zIndex),
      0,
    );
    if (block.zIndex === maxZIndex) return;
    if (options.history !== false) state.recordHistory(`front:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, zIndex: maxZIndex + 1, updatedAt: Date.now() },
      },
    });
    if (options.persist !== false) get().schedulePersist();
  },

  selectBlock: (id) => set({ selectedIds: new Set([id]) }),

  clearSelection: () => set({ selectedIds: new Set<string>() }),

  setDraggingBlockId: (id) => set({ draggingBlockId: id }),

  setEditingBlockId: (id) =>
    set({
      editingBlockId: id,
      ...(id ? { titleEditingBlockId: null } : {}),
    }),

  setTitleEditingBlockId: (id) =>
    set({
      titleEditingBlockId: id,
      ...(id ? { editingBlockId: null } : {}),
    }),
});
