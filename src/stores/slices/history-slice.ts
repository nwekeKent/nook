import type { StateCreator } from 'zustand';

import type { Block } from '@/blocks/types';
import type { WorkspaceStore } from '../workspace-store';

const HISTORY_LIMIT = 50;
const COALESCE_MS = 600;

// Blocks are immutable: every mutation replaces the changed record and the
// map. A snapshot is therefore just the previous map reference, which shares
// every unchanged block with its neighbours instead of deep-copying them.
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
      past: [...state.past, state.blocks].slice(-HISTORY_LIMIT),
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
      blocks: previous,
      past: state.past.slice(0, -1),
      future: [state.blocks, ...state.future].slice(0, HISTORY_LIMIT),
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
      blocks: next,
      past: [...state.past, state.blocks].slice(-HISTORY_LIMIT),
      future: state.future.slice(1),
      selectedIds: new Set(),
      editingBlockId: null,
      titleEditingBlockId: null,
      historyKey: null,
    });
    get().schedulePersist(true);
  },
});
