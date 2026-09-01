import { create } from 'zustand';

import type { BlocksSlice } from './slices/blocks-slice';
import { createBlocksSlice } from './slices/blocks-slice';
import type { HistorySlice } from './slices/history-slice';
import { createHistorySlice } from './slices/history-slice';
import type { PersistenceSlice } from './slices/persistence-slice';
import { createPersistenceSlice } from './slices/persistence-slice';
import type { ViewportSlice } from './slices/viewport-slice';
import { createViewportSlice } from './slices/viewport-slice';

export type WorkspaceStore = ViewportSlice &
  BlocksSlice &
  HistorySlice &
  PersistenceSlice;

export const useWorkspaceStore = create<WorkspaceStore>()((...store) => ({
  ...createViewportSlice(...store),
  ...createHistorySlice(...store),
  ...createPersistenceSlice(...store),
  ...createBlocksSlice(...store),
}));
