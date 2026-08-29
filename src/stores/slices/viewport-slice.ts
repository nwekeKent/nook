import type { StateCreator } from 'zustand';

import { INITIAL_VIEWPORT } from '@/canvas/viewport-constants';
import type { Viewport } from '@/canvas/viewport-types';
import type { WorkspaceStore } from '../workspace-store';

export type CanvasSize = {
  width: number;
  height: number;
};

export type ViewportSlice = {
  viewport: Viewport;
  canvasSize: CanvasSize;
  setViewport: (viewport: Viewport) => void;
  setCanvasSize: (size: CanvasSize) => void;
  resetViewport: () => void;
};

export const createViewportSlice: StateCreator<
  WorkspaceStore,
  [],
  [],
  ViewportSlice
> = (set) => ({
  viewport: INITIAL_VIEWPORT,
  canvasSize: { width: 0, height: 0 },
  setViewport: (viewport) => set({ viewport }),
  setCanvasSize: (size) => set({ canvasSize: size }),
  resetViewport: () => set({ viewport: INITIAL_VIEWPORT }),
});
