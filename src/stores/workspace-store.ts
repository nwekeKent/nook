import { create } from 'zustand';

import type { BlocksSlice } from './slices/blocks-slice';
import { createBlocksSlice } from './slices/blocks-slice';
import type { ViewportSlice } from './slices/viewport-slice';
import { createViewportSlice } from './slices/viewport-slice';

export type WorkspaceStore = ViewportSlice & BlocksSlice;

export const useWorkspaceStore = create<WorkspaceStore>()((...store) => ({
  ...createViewportSlice(...store),
  ...createBlocksSlice(...store),
}));
