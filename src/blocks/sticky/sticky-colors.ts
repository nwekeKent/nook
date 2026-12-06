import type { StickyColor } from '@/blocks/types';

export const STICKY_COLORS = [
  'yellow',
  'pink',
  'green',
  'blue',
  'purple',
] as const satisfies readonly StickyColor[];

// Stickies keep the same paper colours in both themes, like the pastel cards,
// so the ink is pinned dark for contrast.
export const stickyPalette: Record<
  StickyColor,
  { label: string; paper: string; ink: string }
> = {
  yellow: { label: 'Yellow', paper: '#fbe38e', ink: '#3d3200' },
  pink: { label: 'Pink', paper: '#f9cdd7', ink: '#4a1724' },
  green: { label: 'Green', paper: '#cdeec5', ink: '#173d17' },
  blue: { label: 'Blue', paper: '#c8e0f7', ink: '#12324d' },
  purple: { label: 'Purple', paper: '#ddd2f6', ink: '#2d1f4f' },
};
