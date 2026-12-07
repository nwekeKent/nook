import type { StateCreator } from 'zustand';

import type {
  Block,
  BlockContent,
  BlockContentByType,
  BlockType,
  CardColor,
} from '@/blocks/types';
import { tidyLayout } from '@/canvas/arrange';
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
  selectBlocks: (ids: Iterable<string>) => void;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  // Group versions of the above. Each is a single undo step.
  moveBlocks: (
    positions: Record<string, { x: number; y: number }>,
    options?: MutationOptions,
  ) => void;
  deleteBlocks: (ids: Iterable<string>) => void;
  duplicateBlocks: (ids: Iterable<string>) => string[];
  setBlocksColor: (ids: Iterable<string>, color?: CardColor) => void;
  restackBlocks: (ids: Iterable<string>, to: 'front' | 'back') => void;
  tidyBlocks: (ids: Iterable<string>) => void;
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

  selectBlocks: (ids) => {
    const { blocks } = get();
    set({ selectedIds: new Set([...ids].filter((id) => blocks[id])) });
  },

  toggleSelection: (id) => {
    const selectedIds = new Set(get().selectedIds);
    if (selectedIds.has(id)) selectedIds.delete(id);
    else selectedIds.add(id);
    set({ selectedIds });
  },

  moveBlocks: (positions, options = {}) => {
    const state = get();
    const changed = Object.entries(positions).filter(([id, { x, y }]) => {
      const block = state.blocks[id];
      return block && (block.x !== x || block.y !== y);
    });
    if (changed.length === 0) return;
    if (options.history !== false) state.recordHistory('move:group');
    const blocks = { ...state.blocks };
    const now = Date.now();
    for (const [id, { x, y }] of changed) {
      blocks[id] = { ...blocks[id], x, y, updatedAt: now };
    }
    set({ blocks });
    if (options.persist !== false) get().schedulePersist();
  },

  deleteBlocks: (ids) => {
    const state = get();
    const doomed = [...ids].filter((id) => state.blocks[id]);
    if (doomed.length === 0) return;
    state.recordHistory(`delete:${doomed.join(',')}`);
    const blocks = { ...state.blocks };
    const selectedIds = new Set(state.selectedIds);
    for (const id of doomed) {
      delete blocks[id];
      selectedIds.delete(id);
    }
    const gone = (id: string | null) => (id && !blocks[id] ? null : id);
    set({
      blocks,
      selectedIds,
      draggingBlockId: gone(state.draggingBlockId),
      editingBlockId: gone(state.editingBlockId),
      titleEditingBlockId: gone(state.titleEditingBlockId),
    });
    get().schedulePersist(true);
  },

  duplicateBlocks: (ids) => {
    const state = get();
    const originals = [...ids]
      .map((id) => state.blocks[id])
      .filter((block) => block !== undefined)
      // Copies keep the originals' stacking order.
      .sort((a, b) => a.zIndex - b.zIndex);
    if (originals.length === 0) return [];
    const existing = Object.values(state.blocks);
    // Step the whole group until no copy lands exactly on another card.
    let offset = DUPLICATE_OFFSET;
    while (
      originals.some((block) =>
        existing.some(
          (other) =>
            other.x === block.x + offset && other.y === block.y + offset,
        ),
      )
    ) {
      offset += DUPLICATE_OFFSET;
    }
    let zIndex = existing.reduce(
      (max, block) => Math.max(max, block.zIndex),
      0,
    );
    const now = Date.now();
    const copies = originals.map((block) => ({
      ...copyContent(block),
      id: crypto.randomUUID(),
      x: block.x + offset,
      y: block.y + offset,
      zIndex: (zIndex += 1),
      createdAt: now,
      updatedAt: now,
    }));
    state.recordHistory(`add:${copies.map((copy) => copy.id).join(',')}`);
    const blocks = { ...state.blocks };
    for (const copy of copies) blocks[copy.id] = copy;
    set({ blocks });
    get().schedulePersist(true);
    return copies.map((copy) => copy.id);
  },

  setBlocksColor: (ids, color) => {
    const state = get();
    const targets = [...ids].filter(
      (id) => state.blocks[id] && state.blocks[id].type !== 'sticky',
    );
    if (targets.every((id) => state.blocks[id].color === color)) return;
    state.recordHistory(`color:${targets.join(',')}`);
    const blocks = { ...state.blocks };
    const now = Date.now();
    for (const id of targets) {
      const next = { ...blocks[id], updatedAt: now };
      if (color) next.color = color;
      else delete next.color;
      blocks[id] = next;
    }
    set({ blocks });
    get().schedulePersist();
  },

  restackBlocks: (ids, to) => {
    const state = get();
    const group = new Set([...ids].filter((id) => state.blocks[id]));
    if (group.size === 0) return;
    // Renumber everything so the group keeps its own order at the new end.
    const ordered = Object.values(state.blocks).sort(
      (a, b) => a.zIndex - b.zIndex,
    );
    const inGroup = ordered.filter((block) => group.has(block.id));
    const rest = ordered.filter((block) => !group.has(block.id));
    const next = to === 'front' ? [...rest, ...inGroup] : [...inGroup, ...rest];
    if (next.every((block, index) => block === ordered[index])) return;
    state.recordHistory(`${to}:${[...group].join(',')}`);
    const blocks = { ...state.blocks };
    next.forEach((block, index) => {
      if (block.zIndex !== index + 1) {
        blocks[block.id] = { ...block, zIndex: index + 1 };
      }
    });
    set({ blocks });
    get().schedulePersist();
  },

  tidyBlocks: (ids) => {
    const state = get();
    const rects = [...ids]
      .map((id) => state.blocks[id])
      .filter((block) => block !== undefined);
    if (rects.length < 2) return;
    get().moveBlocks(tidyLayout(rects));
  },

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
