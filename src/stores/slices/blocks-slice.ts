import type { StateCreator } from 'zustand';

import type {
  Block,
  BlockContent,
  BlockContentByType,
  BlockType,
  CardColor,
} from '@/blocks/types';
import { GRID_SIZE } from '@/canvas/viewport-constants';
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
  setBlockColor: (id: string, color?: CardColor) => void;
  setBlockTags: (id: string, tags: string[]) => void;
  deleteBlock: (id: string) => void;
  bringToFront: (id: string, options?: MutationOptions) => void;
  sendToBack: (id: string) => void;
  // Copies a card one grid step down and right, on top. Returns the copy's id.
  duplicateBlock: (id: string) => string | null;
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

const DUPLICATE_OFFSET = GRID_SIZE;

function copyContent(block: Block): Block {
  const content = structuredClone(block.content);
  if (block.type === 'task' && 'items' in content) {
    for (const item of content.items) item.id = crypto.randomUUID();
  }
  const copy = { ...block, content } as Block;
  if (block.tags) copy.tags = [...block.tags];
  return copy;
}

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

  setBlockColor: (id, color) => {
    const state = get();
    const block = state.blocks[id];
    if (!block || block.color === color) return;
    state.recordHistory(`color:${id}`);
    const next = { ...block, updatedAt: Date.now() };
    if (color) next.color = color;
    else delete next.color;
    set({ blocks: { ...state.blocks, [id]: next } });
    get().schedulePersist();
  },

  setBlockTags: (id, tags) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    const current = block.tags ?? [];
    if (
      current.length === tags.length &&
      current.every((tag, index) => tag === tags[index])
    )
      return;
    state.recordHistory(`tags:${id}`);
    const next = { ...block, updatedAt: Date.now() };
    if (tags.length) next.tags = [...tags];
    else delete next.tags;
    set({ blocks: { ...state.blocks, [id]: next } });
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

  sendToBack: (id) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return;
    const others = Object.values(state.blocks).filter(
      (candidate) => candidate.id !== id,
    );
    const minZIndex = others.reduce(
      (min, candidate) => Math.min(min, candidate.zIndex),
      Infinity,
    );
    if (others.length === 0 || block.zIndex < minZIndex) return;
    state.recordHistory(`back:${id}`);
    set({
      blocks: {
        ...state.blocks,
        [id]: { ...block, zIndex: minZIndex - 1, updatedAt: Date.now() },
      },
    });
    get().schedulePersist();
  },

  duplicateBlock: (id) => {
    const state = get();
    const block = state.blocks[id];
    if (!block) return null;
    const blocks = Object.values(state.blocks);
    // Step past earlier copies so repeated duplicates fan out.
    let x = block.x + DUPLICATE_OFFSET;
    let y = block.y + DUPLICATE_OFFSET;
    while (blocks.some((candidate) => candidate.x === x && candidate.y === y)) {
      x += DUPLICATE_OFFSET;
      y += DUPLICATE_OFFSET;
    }
    const now = Date.now();
    const copy: Block = {
      ...copyContent(block),
      id: crypto.randomUUID(),
      x,
      y,
      zIndex:
        blocks.reduce((max, candidate) => Math.max(max, candidate.zIndex), 0) +
        1,
      createdAt: now,
      updatedAt: now,
    };
    state.addBlock(copy);
    return copy.id;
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
