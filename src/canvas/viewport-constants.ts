import type { Viewport } from './viewport-types';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;
export const ZOOM_STEP = 0.1;
export const GRID_SIZE = 24;
export const AUTO_GROW_CAP = 560;

export const INITIAL_VIEWPORT: Viewport = {
  x: 0,
  y: 0,
  zoom: 1,
};
