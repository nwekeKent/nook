import type { StateCreator } from 'zustand';

import type { Block } from '@/blocks/types';
import type { WorkspaceStore } from '../workspace-store';

const HISTORY_LIMIT = 50;
const COALESCE_MS = 600;

type BlockSnapshot = Record<string, Block>;

export type HistorySlice = {
  past: BlockSnapshot[];
  future: BlockSnapshot[];
  historyKey: string | null;
  historyTimestamp: number;
  recordHistory: (key: string) => void;
  resetHistory: () => void;
  undo: () => void;
  redo: () => void;
};

function cloneBlocks(blocks: BlockSnapshot): BlockSnapshot {
  return structuredClone(blocks);
}

export const createHistorySlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  HistorySlice
> = (set, get) => ({
  past: [],
  future: [],
  historyKey: null,
  historyTimestamp: 0,

  recordHistory: (key) => {
    const state = get();
    const now = Date.now();
    if (
      state.historyKey === key &&
      now - state.historyTimestamp < COALESCE_MS
    ) {
      set({ historyTimestamp: now });
      return;
    }

    set({
      past: [...state.past, cloneBlocks(state.blocks)].slice(-HISTORY_LIMIT),
      future: [],
      historyKey: key,
      historyTimestamp: now,
    });
  },

  resetHistory: () =>
    set({ past: [], future: [], historyKey: null, historyTimestamp: 0 }),

  undo: () => {
    const state = get();
    const previous = state.past.at(-1);
    if (!previous) return;

    set({
      blocks: cloneBlocks(previous),
      past: state.past.slice(0, -1),
      future: [cloneBlocks(state.blocks), ...state.future].slice(
        0,
        HISTORY_LIMIT,
      ),
      selectedIds: new Set(),
      editingBlockId: null,
      titleEditingBlockId: null,
      historyKey: null,
    });
    get().schedulePersist(true);
  },

  redo: () => {
    const state = get();
    const next = state.future[0];
    if (!next) return;

    set({
      blocks: cloneBlocks(next),
      past: [...state.past, cloneBlocks(state.blocks)].slice(-HISTORY_LIMIT),
      future: state.future.slice(1),
      selectedIds: new Set(),
      editingBlockId: null,
      titleEditingBlockId: null,
      historyKey: null,
    });
    get().schedulePersist(true);
  },
});
