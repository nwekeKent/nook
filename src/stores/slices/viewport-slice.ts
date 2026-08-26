import type { StateCreator } from 'zustand';

import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import type { Viewport } from '@/canvas/viewport-types';
import type { WorkspaceStore } from '../workspace-store';

export type ViewportSlice = {
  viewport: Viewport;
  setViewport: (viewport: Viewport) => void;
  resetViewport: () => void;
};

export const createViewportSlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  ViewportSlice
> = (set) => ({
  viewport: INITIAL_VIEWPORT,
  setViewport: (viewport) => set({ viewport }),
  resetViewport: () => set({ viewport: INITIAL_VIEWPORT }),
});
